/* Interpreter Java untuk visualisasi di browser.
   Menjalankan AST dari parse.ts dan merekam langkah dengan format yang sama seperti pelacak JDI saat build
   (tools/build/java/JTrace.java): langkah per baris, masuk/keluar method, nilai variabel lokal dan field statis. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { parseJava, CompileError, type ClassDecl, type MethodDecl, type TypeRef, type Expr, type Stmt, type FieldDecl } from "./parse";
import { Dbl, Flt, Chr, RClass, JObj, JArr, LibObj, ClassRef, JFunc, JThrow, T, PRIMS, BOX, UNBOX, isNum, nextId, resetIds } from "./values";
import { jDouble, jFloat, strHash, jFormat, FormatError, type FmtArg } from "./fmt";
import * as L from "./lib";
import { analyse, post, type LineInfo } from "./lines";

export const MAX_STEPS = 400;
const BOXED = T("Object");
const MAX_OPS = 3_000_000;

type Val = any[];
interface Slot { v: any; t: TypeRef | null; vis: boolean; ref?: any }
export class Scope {
  vars = new Map<string, Slot>();
  classes: Map<string, RClass> | null = null;
  constructor(public parent: Scope | null) {}
  find(n: string): Slot | undefined {
    for (let s: Scope | null = this; s; s = s.parent) { const v = s.vars.get(n); if (v) return v; }
    return undefined;
  }
  findClass(n: string): RClass | undefined {
    for (let s: Scope | null = this; s; s = s.parent) { const c = s.classes?.get(n); if (c) return c; }
    return undefined;
  }
}

export interface Frame {
  fn: string; scope: Scope; root: Scope; self: JObj | null; cls: RClass; m: MethodDecl | null;
  ln: number; isMain: boolean; depth: number; lambda: boolean; hidden: boolean; retT: TypeRef | null;
}

interface StepRec {
  ln: number; fn: string; g: Record<string, Val>; o: string; k: string; l?: Record<string, Val>; ret?: Val; err?: [string, string];
  cond?: string; c?: boolean; it?: number; var?: string; depth: number;
}

class PkgRef { constructor(public n: string) {} }
class Halt extends Error { constructor(public why: "cut" | "exit" | "error") { super(why); } }

const sig = { brk: (lab: string | null) => ({ t: "brk", lab }), cont: (lab: string | null) => ({ t: "cont", lab }) };

export interface RunResult { s: any[]; o: string; err: [string, string] | null; cut: boolean; fin: Record<string, Val>; slow?: boolean }

export class Interp {
  out: string[] = [];
  outLen = 0;
  steps: StepRec[] = [];
  stack: (Frame | "lib")[] = [];
  pushed = 0;
  ops = 0;
  silent = 0;
  quiet = 0;
  off = 0;
  lines!: LineInfo;
  mainCls!: RClass;
  mainFrame: Frame | null = null;
  lastMainG: Record<string, Val> = {};
  top = new Map<string, RClass>();
  handlers: RClass[][] = [];
  pendingRef: any = undefined;
  err: [string, string] | null = null;
  cut = false;
  slow = false;
  stdin: string;
  stdinPos = 0;
  B!: ReturnType<typeof L.builtins>;

  constructor(stdin = "") { this.stdin = stdin; }

  /* ================= output ================= */
  print(s: string) { if (this.silent) return; this.out.push(s); this.outLen += s.length; if (this.outLen > 200_000) throw new Halt("cut"); }
  outStr() { return this.out.join(""); }

  /* ================= kelas ================= */
  declare(d: ClassDecl, outer: RClass | null, env: Scope | null, localOwner?: RClass): RClass {
    const c = new RClass(d.name, d.kind, d);
    c.outer = outer;
    c.env = env;
    c.tparams = d.tparams;
    c.isAbstract = d.mods.has("abstract") || d.kind === "interface";
    c.isStaticNested = !outer || d.mods.has("static") || d.kind !== "class" || (outer.kind === "interface");
    if (d.anon || d.local) {
      const owner = localOwner || outer;
      const top = owner ? topOf(owner) : null;
      if (top) { top.$local = (top.$local || 0) + 1; c.bin = top.bin + "$" + top.$local + (d.anon ? "" : d.name); }
      c.isStaticNested = false;
    } else if (outer) c.bin = outer.bin + "$" + d.name;
    for (const m of d.methods) {
      m.cls = d;
      const arr = c.methods.get(m.name) || [];
      arr.push(m);
      c.methods.set(m.name, arr);
    }
    for (const f of d.fields) { if (f.isStatic) c.sfields.set(f.name, { v: defaultOf(f.type), t: f.type }); else c.ifields.push(f); }
    if (d.kind === "record") {
      for (const p of d.comps!) c.ifields.push({ name: p.name, type: p.type, init: null, isStatic: false, mods: new Set(["private", "final"]), ln: d.ln });
      for (const p of d.comps!) {
        if (!(c.methods.get(p.name) || []).some((m) => m.params.length === 0)) {
          const acc: MethodDecl = { name: p.name, params: [], ret: p.type, body: { k: "block", body: [{ k: "ret", e: { k: "fld", o: { k: "this", ln: d.ln }, n: p.name, ln: d.ln }, ln: d.ln }], ln: d.ln, endLn: d.ln }, isStatic: false, isAbstract: false, ctor: false, ln: d.ln, endLn: d.ln, mods: new Set(["public"]), cls: d };
          c.methods.set(p.name, [acc]);
        }
      }
    }
    c.hasClinit = d.kind === "enum" || d.fields.some((f) => f.isStatic && f.init && !(f.mods.has("final") && f.init.k === "lit")) || d.inits.some((i) => i.isStatic);
    for (const ic of d.inner) { const r = this.declare(ic, c, null); c.inner.set(ic.name, r); }
    return c;
  }

  link(c: RClass, scope: Scope | null) {
    const d = c.decl!;
    const ctx = { cls: c, scope };
    if (d.kind === "enum") c.sup = this.libClass("Enum");
    else if (d.kind === "record") c.sup = this.libClass("Record");
    else if (d.ext) c.sup = this.resolveType(d.ext.n, ctx) || this.compileErr(d.ext.ln, `cannot find symbol\n  symbol: class ${d.ext.n}`);
    else if (d.kind !== "interface") c.sup = this.B.Object;
    for (const t of d.impls) {
      const r = this.resolveType(t.n, ctx);
      if (r) c.ifaces.push(r);
    }
    for (const ic of c.inner.values()) this.link(ic, scope);
  }

  libClass(n: string): RClass { return this.B.classes.get(n)!; }

  compileErr(ln: number, msg: string): never { throw new CompileError(ln, msg); }

  /** Cari kelas dari nama sederhana pada konteks (kelas dalam, kelas lokal, kelas tingkat atas, kelas pustaka bawaan). */
  resolveType(n: string, ctx: { cls: RClass | null; scope: Scope | null }): RClass | null {
    if (ctx.scope) { const lc = ctx.scope.findClass(n); if (lc) return lc; }
    for (let c: RClass | null = ctx.cls; c; c = c.outer) {
      if (c.name === n && !c.decl?.anon) return c;
      for (let s: RClass | null = c; s; s = s.sup) { const ic = s.inner.get(n); if (ic) return ic; for (const i of s.ifaces) { const x = i.inner.get(n); if (x) return x; } }
      if (c.env) { const lc = (c.env as Scope).findClass(n); if (lc) return lc; }
    }
    const t = this.top.get(n);
    if (t) return t;
    return this.B.classes.get(n) || null;
  }

  /* ================= jalankan ================= */
  run(src: string, mainName: string, off: number): RunResult {
    resetIds();
    this.off = off;
    this.B = L.builtins(this);
    let decls: ClassDecl[];
    try {
      decls = parseJava(src);
      this.lines = analyse(src.split("\n"));
      for (const d of decls) this.top.set(d.name, this.declare(d, null, null));
      for (const c of this.top.values()) this.link(c, null);
      const mc = this.top.get(mainName);
      if (!mc) throw new CompileError(1, `class ${mainName} not found`);
      this.mainCls = mc;
      const main = (mc.methods.get("main") || []).find((m) => m.isStatic);
      if (!main || !main.body) throw new CompileError(1, "main method not found");
      L.check(this, decls);
      this.execMain(mc, main);
    } catch (e: any) {
      if (e instanceof CompileError) {
        return { s: [], o: "", err: ["CompileError", `baris ${Math.max(1, e.ln - off)}: ${e.message}`], cut: false, fin: {} };
      }
      throw e;
    }
    // langkah terakhir mencerminkan keluaran akhir
    const o = this.outStr();
    if (!this.cut && !this.err && this.steps.length) {
      const last = this.steps[this.steps.length - 1];
      if (last.o !== o) this.steps.push({ ln: last.ln, fn: "", g: this.lastMainG, o, k: "stmt", depth: 1 });
    }
    post(this.steps, this.lines, this.off);
    const s = this.steps.map((x) => {
      const r: any = { ln: x.ln, fn: x.fn, g: x.g, o: x.o, k: x.k };
      if (x.l) r.l = x.l;
      if (x.ret !== undefined && x.ret !== null) r.ret = x.ret;
      if (x.err) r.err = x.err;
      if (x.cond !== undefined) r.cond = x.cond;
      if (x.c !== undefined) r.c = x.c;
      if (x.it !== undefined) r.it = x.it;
      if (x.var !== undefined) r.var = x.var;
      return r;
    });
    return { s, o, err: this.err, cut: this.cut, fin: this.lastMainG, slow: this.slow };
  }

  execMain(mc: RClass, main: MethodDecl) {
    // kelas utama diinisialisasi sebelum main (tidak direkam, seperti JDI yang mulai di baris pertama main)
    this.quiet++;
    try { this.initClass(mc); } catch (e: any) {
      this.quiet--;
      if (e instanceof JThrow) { this.err = [e.exc.cls.name, e.exc.f.message == null ? "" : String(e.exc.f.message)]; return; }
      throw e;
    }
    this.quiet--;
    const root = new Scope(null);
    const fr: Frame = { fn: "", scope: root, root, self: null, cls: mc, m: main, ln: -1, isMain: true, depth: 1, lambda: false, hidden: false, retT: null };
    this.mainFrame = fr;
    this.stack.push(fr);
    try {
      // variabel di tingkat teratas main tetap terlihat di kurung kurawal penutup, seperti di JDI
      this.execStmts(main.body.body, fr);
      this.lp(main.endLn);
    } catch (e: any) {
      if (e instanceof Halt) { if (e.why === "cut") this.cut = true; return; }
      if (e instanceof L.ExitSignal) return;
      if (e instanceof JThrow) { this.uncaught(e); return; }
      if (e instanceof CompileError) throw e;
      if (e instanceof RangeError && /call stack/i.test(e.message)) {
        this.cut = true; return;
      }
      throw e;
    }
  }

  uncaught(e: JThrow) {
    if (e.uncaughtRecorded) return;
    const ex = e.exc;
    const name = ex.cls.name;
    const msg = ex.f.message;
    this.err = [name, msg == null ? "" : String(msg)];
    const last = this.steps[this.steps.length - 1];
    this.steps.push({ ln: e.ln ? e.ln - this.off : last ? last.ln : 1, fn: last ? last.fn : "", g: last ? last.g : {}, l: last?.l, o: this.outStr(), k: "error", err: this.err, depth: 99 });
    e.uncaughtRecorded = true;
  }

  /* ================= perekaman ================= */
  topFrame(): Frame | null {
    for (let i = this.stack.length - 1; i >= 0; i--) { const f = this.stack[i]; if (f !== "lib") return f; }
    return null;
  }
  curFrame(): Frame { return this.topFrame()!; }

  /** Titik baris: rekam langkah bila baris berubah di bingkai yang sedang berjalan. */
  lp(ln: number) {
    if (++this.ops > MAX_OPS) { this.slow = true; throw new Halt("cut"); }
    if (this.silent || this.quiet) return;
    const fr = this.stack[this.stack.length - 1];
    if (fr === "lib" || !fr) return;
    if (fr.ln === ln) return;
    fr.ln = ln;
    this.record(fr, null);
  }

  record(fr: Frame, kind: string | null, ret?: { v: any; t: TypeRef | null } | null) {
    if (this.silent || this.quiet) return;
    if (this.steps.length >= MAX_STEPS) { this.cut = true; throw new Halt("cut"); }
    const g: Record<string, Val> = {};
    this.silent++;
    try {
      for (const [n, s] of this.staticFieldsOf(this.mainCls)) g[n] = this.val(s.v, s.t, 0);
      if (this.mainFrame) for (const [n, s] of visible(this.mainFrame)) g[n] = this.val(s.v, s.t, 0);
      let l: Record<string, Val> | undefined;
      if (!fr.isMain) {
        l = {};
        if (fr.self && !fr.lambda) l.this = this.val(fr.self, null, 0);
        for (const [n, s] of visible(fr)) l[n] = this.val(s.v, s.t, 0);
      }
      const st: StepRec = { ln: fr.ln - this.off, fn: fr.fn, g, o: this.outStr(), k: kind || "stmt", depth: fr.depth };
      if (l) st.l = l;
      if (kind === "leave") st.ret = ret && fr.retT && fr.retT.n !== "void" ? this.val(ret.v, ret.t, 0) : undefined;
      if (!kind) {
        const L2 = fr.ln;
        st.k = this.lines.kind[L2] || "stmt";
        if (this.lines.cond[L2] != null) st.cond = this.lines.cond[L2]!;
        if (this.lines.vr[L2] != null) st.var = this.lines.vr[L2]!;
      }
      if (fr.isMain) this.lastMainG = g;
      this.steps.push(st);
    } finally { this.silent--; }
  }

  staticFieldsOf(c: RClass): [string, { v: any; t: TypeRef }][] {
    const out: [string, { v: any; t: TypeRef }][] = [];
    for (let k: RClass | null = c; k && !k.builtin; k = k.sup) for (const [n, s] of k.sfields) if (!out.some((x) => x[0] === n)) out.push([n, s]);
    return out;
  }

  /* ================= nilai untuk rekaman ================= */
  val(v: any, t: TypeRef | null, depth: number): Val {
    try { return this.val0(v, t, depth); } catch (e) { if (e instanceof Halt) throw e; return ["?", "object"]; }
  }

  val0(v: any, t: TypeRef | null, depth: number): Val {
    const tn = t && t.dims === 0 ? t.n : null;
    if (v === null || v === undefined) return ["null", "null"];
    if (typeof v === "boolean") return [String(v), tn === "boolean" ? "boolean" : tn && !PRIMS.has(tn) ? "Boolean" : "boolean"];
    if (typeof v === "number") {
      if (tn && PRIMS.has(tn) && tn !== "char" && tn !== "boolean") return [tn === "double" || tn === "float" ? jDouble(v) : String(v), tn];
      if (tn === "Short" || tn === "Byte") return [String(v), tn];
      return [String(v), tn && !PRIMS.has(tn) ? "Integer" : "int"];
    }
    if (typeof v === "bigint") return [v.toString(), tn && !PRIMS.has(tn) ? "Long" : "long"];
    if (v instanceof Dbl) return [jDouble(v.v), tn && !PRIMS.has(tn) ? "Double" : "double"];
    if (v instanceof Flt) return [jFloat(v.v), tn && !PRIMS.has(tn) ? "Float" : "float"];
    if (v instanceof Chr) return tn && !PRIMS.has(tn) ? [String.fromCharCode(v.c), "Character"] : ["'" + String.fromCharCode(v.c) + "'", "char"];
    if (typeof v === "string") return [quote(v), "String"];
    if (v instanceof JArr) {
      const n = v.a.length;
      const items: Val[] = [];
      for (let i = 0; i < Math.min(n, 12); i++) items.push(depth < 1 ? this.val(v.a[i], v.et, depth + 1) : ["…", "object"]);
      const r = "[" + items.map((x) => x[0]).join(", ") + (n > 12 ? ", …" : "") + "]";
      return [r, typeStr(v.et) + "[]", { items, n, id: this.oid(v) }];
    }
    if (v instanceof JFunc) return ["λ", "function"];
    if (v instanceof JObj) {
      const c = v.cls;
      if (c.kind === "enum" || (c.sup && c.sup.kind === "enum" && c.decl?.anon)) return [v.enumName!, (c.decl?.anon ? c.sup! : c).name];
      if (isBuiltinObj(v)) return [cut(this.jstr(v), 60), c.name];
      const attrs: [string, string, string][] = [];
      const parts: string[] = [];
      for (const [n, ft] of this.allFields(c)) {
        const one = depth < 1 ? this.val(v.f[n], ft, depth + 1) : ["…", "object"];
        parts.push(n + "=" + one[0]);
        attrs.push([n, one[0], one[1]]);
      }
      return [cut(c.name + "{" + parts.join(", ") + "}", 60), "obj", { cls: c.name, attrs, id: this.oid(v) }];
    }
    if (v instanceof ClassRef) return ["class " + (v.cls ? v.cls.name : v.lib), "Class"];
    if (v instanceof LibObj) {
      // seperti JTrace: toString-nya memuat waktu atau alamat memori, jadi cukup nama kelasnya
      if (v instanceof L.JScanner || v instanceof L.JExec || v instanceof L.JFuture) { const sn = L.simpleName(v); return [sn, sn]; }
      if (v instanceof L.JThread) return ["Thread " + v.name, "Thread"];
      const s = cut(this.jstr(v), 60);
      const extra: any = {};
      if (depth < 1) {
        const items = L.itemsOf(v);
        if (items) { extra.items = items.slice(0, 12).map((x) => this.val(x, BOXED, depth + 1)); extra.n = items.length; }
        const pairs = L.pairsOf(v);
        if (pairs) {
          extra.pairs = pairs.slice(0, 8).map(([k, x]) => { const kk = this.val(k, BOXED, 1), vv = this.val(x, BOXED, 1); return [kk[0], vv[0], vv[1]]; });
          extra.n = pairs.length;
        }
      }
      if (Object.keys(extra).length) { extra.id = this.oid(v); return [s, L.simpleName(v), extra]; }
      return [s, L.simpleName(v)];
    }
    return [String(v), "object"];
  }

  oid(v: { id: number }) { if (!v.id) v.id = nextId(); return v.id; }

  allFields(c: RClass): [string, TypeRef][] {
    const out: [string, TypeRef][] = [];
    for (let k: RClass | null = c; k && !k.builtin; k = k.sup) for (const f of k.ifields) out.push([f.name, f.type]);
    if (c.isSub(this.B.Throwable) && !c.builtin) out.push(["detailMessage", T("String")]);
    return out;
  }

  /* ================= String.valueOf / toString ================= */
  jstr(v: any): string {
    if (v === null || v === undefined) return "null";
    if (typeof v === "string") return v;
    if (typeof v === "number") return String(v);
    if (typeof v === "bigint") return v.toString();
    if (typeof v === "boolean") return String(v);
    if (v instanceof Dbl) return jDouble(v.v);
    if (v instanceof Flt) return jFloat(v.v);
    if (v instanceof Chr) return String.fromCharCode(v.c);
    if (v instanceof JObj) {
      const r = this.callVirtual(v, "toString", [], null);
      return r === null ? "null" : this.jstr(r);
    }
    if (v instanceof JArr) return arrTypeCode(v.et) + "@" + hex8(this.idHash(v));
    if (v instanceof JFunc) return "Main$$Lambda@" + hex8(this.idHash(v));
    if (v instanceof ClassRef) return v.cls ? (v.cls.kind === "interface" ? "interface " : "class ") + v.cls.fqn() : "class java.lang." + v.lib;
    if (v instanceof LibObj) return L.toStr(this, v);
    return String(v);
  }

  idHash(v: any): number { const id = this.oid(v); return (Math.imul(id, 0x9E3779B1) >>> 0) & 0x7fffffff; }

  /* ================= kelas: inisialisasi & objek ================= */
  initClass(c: RClass) {
    if (c.builtin || c.inited) return;
    c.inited = 1;
    if (c.sup) this.initClass(c.sup);
    const d = c.decl!;
    if (!c.hasClinit) return;
    const run = () => {
      if (d.kind === "enum") {
        d.consts!.forEach((k, i) => {
          this.lp(k.ln);
          let kc = c;
          if (k.body) {
            kc = this.declare(k.body, c.outer, c.env, c);
            kc.sup = c;
            kc.name = c.name;
            kc.inited = 1;
          }
          const o = new JObj(kc);
          o.enumName = k.name;
          o.ordinal = i;
          const args = k.args.map((a: Expr) => this.eval(a));
          this.construct(o, kc === c ? c : kc, args, k.ln, null);
          c.enumConsts.push(o);
          c.sfields.set(k.name, { v: o, t: T(c.name) });
        });
      }
      const items: { ln: number; f?: FieldDecl; b?: Stmt }[] = [];
      for (const f of d.fields) if (f.isStatic && f.init) items.push({ ln: f.ln, f });
      for (const b of d.inits) if (b.isStatic) items.push({ ln: b.ln, b: b.body });
      items.sort((a, b) => a.ln - b.ln);
      for (const it of items) {
        if (it.f) { this.lp(it.ln); const s = c.sfields.get(it.f.name)!; s.v = this.coerce(this.evalInit(it.f.init, it.f.type), it.f.type, it.f.init); }
        else this.execBlockBody(it.b, this.curFrame());
      }
    };
    if (this.silent || this.quiet || this.stack.length === 0) {
      const fr = this.mkFrame("<clinit>", c, null, null, true);
      this.stack.push(fr);
      try { run(); } finally { this.stack.pop(); }
      return;
    }
    const fr = this.mkFrame("<clinit>", c, null, null, false);
    fr.ln = c.decl!.ln;
    const first = d.kind === "enum" ? d.consts![0]?.ln : Math.min(...d.fields.filter((f) => f.isStatic && f.init).map((f) => f.ln), ...d.inits.filter((i) => i.isStatic).map((i) => i.ln));
    this.callFrame(fr, first || d.ln, () => { run(); return { v: undefined, t: null }; });
  }

  evalInit(e: Expr, t: TypeRef) { return e.k === "arrlit" ? this.arrLit(e, t) : this.eval(e); }

  mkFrame(fn: string, cls: RClass, self: JObj | null, m: MethodDecl | null, hidden: boolean, parent: Scope | null = null): Frame {
    const root = new Scope(parent);
    const caller = this.topFrame();
    return { fn, scope: root, root, self, cls, m, ln: -1, isMain: false, depth: (caller ? caller.depth : 0) + (this.stack[this.stack.length - 1] === "lib" ? 2 : 1), lambda: false, hidden, retT: m ? m.ret : null };
  }

  /** Jalankan bingkai baru: rekam enter, isi, leave, lalu langkah kembali di pemanggil. */
  callFrame(fr: Frame, firstLn: number, body: () => { v: any; t: TypeRef | null }): any {
    this.stack.push(fr);
    this.pushed++;
    const callerIdx = this.stack.length - 2;
    if (this.stack.length > 2600) this.throwJ("StackOverflowError", null);
    let res: { v: any; t: TypeRef | null };
    try {
      if (!fr.hidden && !this.silent) { fr.ln = firstLn; this.record(fr, "enter"); fr.ln = -1; }
      res = body();
      if (!fr.hidden && !this.silent) this.record(fr, "leave", res);
    } finally {
      this.stack.pop();
    }
    const caller = this.stack[callerIdx];
    if (caller && caller !== "lib" && !this.silent) { this.record(caller, null); }
    return res.v;
  }

  /** Bungkus pemanggilan pustaka yang mungkin menjalankan kode pelajar (lambda, toString, compareTo...). */
  lib<R>(f: () => R): R {
    const top = this.stack[this.stack.length - 1];
    if (top === "lib" || this.silent) return f();
    const n0 = this.pushed;
    this.stack.push("lib");
    let r: R;
    try { r = f(); } finally { this.stack.pop(); }
    if (this.pushed !== n0 && top) this.record(top, null);
    return r;
  }

  /** Panggil method pelajar (non-statis bila self ada). */
  invoke(m: MethodDecl, cls: RClass, self: JObj | null, args: any[]): any {
    if (!m.body) throw this.mkThrow("AbstractMethodError", null);
    const fr = this.mkFrame(m.ctor ? "new " + cls.name : m.name, cls, self, m, false);
    if (cls.decl?.anon && m.ctor) fr.fn = "new " + cls.bin.split("$").pop();
    const ps = m.params;
    ps.forEach((p, i) => fr.root.vars.set(p.name, { v: this.coerce(args[i], p.type, null), t: p.type, vis: true }));
    const first = m.body.body.length ? firstLine(m.body.body) : m.endLn;
    return this.callFrame(fr, first, () => {
      const r = this.execStmts(m.body.body, fr);
      if (r && r.t === "ret") return { v: r.v, t: m.ret };
      this.lp(m.endLn);
      return { v: undefined, t: null };
    });
  }

  /** Buat objek: new C(args). */
  newObj(c: RClass, args: any[], ln: number, outer: JObj | null, env: Scope | null): JObj {
    if (c.isAbstract) this.compileErr(ln, `${c.name} is abstract; cannot be instantiated`);
    this.initClass(c);
    const o = new JObj(c);
    void env;
    if (!c.isStaticNested) o.outer = outer;
    this.construct(o, c, args, ln, null);
    return o;
  }

  initFields(o: JObj, c: RClass) {
    for (const f of c.ifields) { o.f[f.name] = defaultOf(f.type); o.ft[f.name] = f.type; }
  }

  /** Jalankan konstruktor kelas c (dan rantai super) untuk objek o. */
  construct(o: JObj, c: RClass, args: any[], ln: number, _callNode: any) {
    if (c.builtin) { this.B.ctorBuiltin(o, c, args); return; }
    this.initFields(o, c);
    const ctors = c.methods.get("<init>") || [];
    let m: MethodDecl | null = null;
    if (ctors.length) {
      m = this.pick(ctors.filter((x) => x.synthetic !== "compact"), args, ln, c.name, true) || (c.kind === "record" ? null : null);
      if (!m && c.kind === "record") m = null;
      if (!m && c.kind !== "record") this.compileErr(ln, `constructor ${c.name} in class ${c.name} cannot be applied to given types;`);
    } else if (c.kind !== "record" && args.length && !(c.decl?.anon)) {
      this.compileErr(ln, `constructor ${c.name} in class ${c.name} cannot be applied to given types;`);
    }
    const d = c.decl!;
    if (c.kind === "record" && !m) {
      // konstruktor kanonik (implisit atau ringkas)
      const compact = ctors.find((x) => x.synthetic === "compact");
      if (args.length !== d.comps!.length) this.compileErr(ln, `constructor ${c.name} in record ${c.name} cannot be applied to given types;`);
      const fr = this.mkFrame("new " + c.name, c, o, compact || null, false);
      d.comps!.forEach((p, i) => fr.root.vars.set(p.name, { v: this.coerce(args[i], p.type, null), t: p.type, vis: true }));
      this.callFrame(fr, d.ln, () => {
        fr.ln = d.ln;
        if (!this.silent) this.record(fr, null);
        if (compact) this.execBlockBody(compact.body, fr);
        for (const p of d.comps!) o.f[p.name] = fr.root.find(p.name)!.v;
        this.lp(compact ? compact.endLn : d.ln);
        return { v: undefined, t: null };
      });
      return;
    }
    const anonEnvFr = c.decl?.anon ? null : null;
    void anonEnvFr;
    const fn = "new " + (c.decl?.anon ? c.bin.split("$").pop() : c.name);
    const fr = this.mkFrame(fn, c, o, m, false);
    if (m) m.params.forEach((p, i) => fr.root.vars.set(p.name, { v: this.coerce(args[i], p.type, null), t: p.type, vis: true }));
    const body: Stmt[] = m ? m.body.body : [];
    const explicit = body.length && body[0].k === "expr" && body[0].e.k === "ctorcall" ? body[0] : null;
    const declLn = m ? (explicit ? explicit.ln : m.ln) : d.ln;
    this.callFrame(fr, declLn, () => {
      fr.ln = declLn;
      if (!this.silent) this.record(fr, null);
      let rest = body;
      if (explicit) {
        rest = body.slice(1);
        const ce = explicit.e;
        const a = ce.args.map((x: Expr) => this.eval(x));
        if (ce.sup) this.superCtor(o, c, a, explicit.ln);
        else {
          // this(...): konstruktor lain di kelas yang sama (tanpa inisialisasi field ulang)
          const m2 = this.pick(ctors, a, explicit.ln, c.name, true);
          if (!m2) this.compileErr(explicit.ln, "constructor not found");
          const fr2 = this.mkFrame("new " + c.name, c, o, m2, false);
          m2.params.forEach((p, i) => fr2.root.vars.set(p.name, { v: this.coerce(a[i], p.type, null), t: p.type, vis: true }));
          const b2: Stmt[] = m2.body.body;
          const ex2 = b2.length && b2[0].k === "expr" && b2[0].e.k === "ctorcall" ? b2[0] : null;
          this.callFrame(fr2, ex2 ? ex2.ln : m2.ln, () => {
            fr2.ln = ex2 ? ex2.ln : m2.ln;
            if (!this.silent) this.record(fr2, null);
            let r2 = b2;
            if (ex2) { r2 = b2.slice(1); const a2 = ex2.e.args.map((x: Expr) => this.eval(x)); if (ex2.e.sup) this.superCtor(o, c, a2, ex2.ln); }
            else this.superCtor(o, c, [], m2.ln);
            if (!ex2 || ex2.e.sup) this.fieldInits(o, c);
            this.execStmts(r2, fr2);
            this.lp(m2.endLn);
            return { v: undefined, t: null };
          });
          this.execStmts(rest, fr);
          this.lp(m ? m.endLn : d.ln);
          return { v: undefined, t: null };
        }
      } else this.superCtor(o, c, [], declLn);
      this.fieldInits(o, c);
      this.execStmts(rest, fr);
      this.lp(m ? m.endLn : d.ln);
      return { v: undefined, t: null };
    });
  }

  superCtor(o: JObj, c: RClass, args: any[], ln: number) {
    const s = c.sup;
    if (!s || s === this.B.Object) return;
    if (s.builtin) { this.B.ctorBuiltin(o, s, args); return; }
    this.construct(o, s, args, ln, null);
  }

  fieldInits(o: JObj, c: RClass) {
    const d = c.decl!;
    const items: { ln: number; f?: FieldDecl; b?: Stmt }[] = [];
    for (const f of d.fields) if (!f.isStatic && f.init) items.push({ ln: f.ln, f });
    for (const b of d.inits) if (!b.isStatic) items.push({ ln: b.ln, b: b.body });
    items.sort((a, b) => a.ln - b.ln);
    const fr = this.curFrame();
    for (const it of items) {
      if (it.f) { this.lp(it.ln); o.f[it.f.name] = this.coerce(this.evalInit(it.f.init, it.f.type), it.f.type, it.f.init); }
      else this.execBlockBody(it.b, fr);
    }
  }

  /* ================= pemilihan overload ================= */
  pick(ms: MethodDecl[], args: any[], ln: number, name: string, quiet = false): MethodDecl | null {
    let best: MethodDecl | null = null, bs = -Infinity;
    for (const m of ms) {
      const ps = m.params;
      const va = ps.length && ps[ps.length - 1].varargs;
      let score = 0;
      if (ps.length === args.length) {
        for (let i = 0; i < ps.length; i++) {
          const s = this.fits(args[i], ps[i].type, m.cls ? this.top.get(m.cls.name) || null : null);
          if (s < 0 && !(va && i === ps.length - 1)) { score = -Infinity; break; }
          score += s < 0 ? 0 : s;
        }
        if (va && score > -Infinity) {
          const last = args[args.length - 1];
          if (!(last instanceof JArr) && last !== null) score -= 0.5;
        }
      } else if (va && args.length >= ps.length - 1) {
        for (let i = 0; i < ps.length - 1; i++) { const s = this.fits(args[i], ps[i].type, null); if (s < 0) { score = -Infinity; break; } score += s; }
        const et = { ...ps[ps.length - 1].type, dims: ps[ps.length - 1].type.dims - 1 };
        for (let i = ps.length - 1; i < args.length && score > -Infinity; i++) { const s = this.fits(args[i], et, null); if (s < 0) score = -Infinity; }
        score -= 1;
      } else continue;
      if (score > bs) { bs = score; best = m; }
    }
    if (!best && !quiet) this.compileErr(ln, `method ${name} cannot be applied to given types;`);
    if (best && best.params.length && best.params[best.params.length - 1].varargs) {
      const ps = best.params;
      const k = ps.length - 1;
      if (!(args.length === ps.length && (args[k] instanceof JArr || args[k] === null))) {
        const et = { ...ps[k].type, dims: ps[k].type.dims - 1 };
        const rest = args.splice(k).map((x) => this.coerce(x, et, null));
        args.push(new JArr(et, rest));
      }
    }
    return best;
  }

  /** Skor kecocokan nilai v dengan tipe parameter t (-1 = tidak cocok). */
  fits(v: any, t: TypeRef, _c: RClass | null): number {
    if (t.dims > 0) return v === null ? 1 : v instanceof JArr ? (v.et.dims === t.dims - 1 && (v.et.n === t.n || !PRIMS.has(t.n)) ? 3 : PRIMS.has(t.n) || PRIMS.has(v.et.n) ? -1 : 2) : -1;
    const n = t.n;
    switch (n) {
      case "int": case "short": case "byte": return typeof v === "number" ? 4 : v instanceof Chr ? 2 : -1;
      case "long": return typeof v === "bigint" ? 4 : typeof v === "number" || v instanceof Chr ? 2 : -1;
      case "float": return v instanceof Flt ? 4 : typeof v === "number" || typeof v === "bigint" || v instanceof Chr ? 1.5 : -1;
      case "double": return v instanceof Dbl ? 4 : isNum(v) ? 1 : -1;
      case "char": return v instanceof Chr ? 4 : -1;
      case "boolean": return typeof v === "boolean" ? 4 : -1;
      case "Integer": return typeof v === "number" ? 3 : v === null ? 1 : -1;
      case "Long": return typeof v === "bigint" ? 3 : v === null ? 1 : -1;
      case "Double": return v instanceof Dbl ? 3 : v === null ? 1 : -1;
      case "Float": return v instanceof Flt ? 3 : v === null ? 1 : -1;
      case "Character": return v instanceof Chr ? 3 : v === null ? 1 : -1;
      case "Boolean": return typeof v === "boolean" ? 3 : v === null ? 1 : -1;
      case "String": return typeof v === "string" ? 3 : v === null ? 1 : -1;
      case "CharSequence": return typeof v === "string" || (v instanceof LibObj && v.jname === "StringBuilder") ? 2 : v === null ? 1 : -1;
      case "Object": return 0.5;
      case "Number": return typeof v === "number" || typeof v === "bigint" || v instanceof Dbl || v instanceof Flt ? 1 : v === null ? 1 : -1;
    }
    if (v === null) return 1;
    const rc = this.top.get(n) || null;
    if (v instanceof JObj) {
      if (rc) return v.cls === rc ? 3 : v.cls.isSub(rc) ? 2 : -1;
      const bc = this.B.classes.get(n);
      if (bc) return v.cls.isSub(bc) ? 2 : -1;
      return 0.8;
    }
    if (rc && !rc.builtin) {
      if (v instanceof JFunc) return rc.kind === "interface" ? 2 : -1;
      if (isNum(v) || typeof v === "string" || typeof v === "boolean") return -1;
      if (v instanceof LibObj) return -1;
    }
    if (L.LIBTYPES[n]) return L.LIBTYPES[n](v) ? 2 : -1;
    return 0.8;
  }

  /* ================= konversi tipe ================= */
  coerce(v: any, t: TypeRef | null, node: any): any {
    if (!t || t.dims > 0) return v;
    const n = t.n;
    if (v === null || v === undefined) {
      if (PRIMS.has(n)) throw this.mkThrow("NullPointerException", `Cannot invoke "java.lang.${BOX[n]}.${n}Value()" because ${node ? this.describe(node) : "value"} is null`);
      return null;
    }
    switch (n) {
      case "int": return v instanceof Chr ? v.c : typeof v === "number" ? v : v instanceof Dbl || v instanceof Flt || typeof v === "bigint" ? this.castNum(v, "int") : v;
      case "short": case "byte": return v instanceof Chr ? v.c : typeof v === "number" ? this.castNum(v, n) : v;
      case "long": return typeof v === "bigint" ? v : typeof v === "number" ? BigInt(v) : v instanceof Chr ? BigInt(v.c) : v;
      case "double": return v instanceof Dbl ? v : typeof v === "number" ? new Dbl(v) : typeof v === "bigint" ? new Dbl(Number(v)) : v instanceof Flt ? new Dbl(v.v) : v instanceof Chr ? new Dbl(v.c) : v;
      case "float": return v instanceof Flt ? v : typeof v === "number" ? new Flt(Math.fround(v)) : typeof v === "bigint" ? new Flt(Math.fround(Number(v))) : v instanceof Chr ? new Flt(v.c) : v instanceof Dbl ? new Flt(Math.fround(v.v)) : v;
      case "char": return typeof v === "number" ? new Chr(v & 0xffff) : v;
      case "Double": return typeof v === "number" ? new Dbl(v) : v;
      case "Long": return typeof v === "number" ? BigInt(v) : v;
      case "Character": return typeof v === "number" ? new Chr(v) : v;
      case "Float": return typeof v === "number" ? new Flt(v) : v;
    }
    if (v instanceof JFunc && !v.ifn) v.ifn = n;
    if (v instanceof JFunc && !v.iface) {
      const rc = this.top.get(n);
      if (rc && rc.kind === "interface") v.iface = rc;
    }
    return v;
  }

  castNum(v: any, n: string): any {
    let x: number | bigint;
    if (v instanceof Chr) x = v.c;
    else if (v instanceof Dbl || v instanceof Flt) x = v.v;
    else x = v;
    switch (n) {
      case "int": case "short": case "byte": case "char": {
        let i: number;
        if (typeof x === "bigint") i = Number(BigInt.asIntN(32, x));
        else if (Number.isNaN(x)) i = 0;
        else if (!Number.isInteger(x) || Math.abs(x) > 2147483647) i = x >= 2147483647 ? 2147483647 : x <= -2147483648 ? -2147483648 : Math.trunc(x);
        else i = x | 0;
        if (n === "short") return (i << 16) >> 16;
        if (n === "byte") return (i << 24) >> 24;
        if (n === "char") return new Chr(i & 0xffff);
        return i;
      }
      case "long": {
        if (typeof x === "bigint") return x;
        if (Number.isNaN(x)) return 0n;
        if (x >= 9223372036854775807) return 9223372036854775807n;
        if (x <= -9223372036854775808) return -9223372036854775808n;
        return BigInt(Math.trunc(x));
      }
      case "double": return new Dbl(typeof x === "bigint" ? Number(x) : x);
      case "float": return new Flt(Math.fround(typeof x === "bigint" ? Number(x) : x));
    }
    return v;
  }

  cast(v: any, t: TypeRef, ln: number): any {
    if (t.dims === 0 && PRIMS.has(t.n)) {
      if (t.n === "boolean") return v;
      if (v === null) throw this.mkThrow("NullPointerException", null);
      return this.castNum(v, t.n);
    }
    if (v === null || t.dims > 0) return v;
    const n = t.n;
    if (UNBOX[n]) {
      const ok = (n === "Integer" && typeof v === "number") || (n === "Long" && typeof v === "bigint") || (n === "Double" && v instanceof Dbl) || (n === "Character" && v instanceof Chr) || (n === "Boolean" && typeof v === "boolean") || (n === "Float" && v instanceof Flt) || ((n === "Short" || n === "Byte") && typeof v === "number");
      if (!ok) throw this.mkThrow("ClassCastException", `class ${this.className(v, true)} cannot be cast to class java.lang.${n}`);
      return v;
    }
    if (n === "String" && typeof v !== "string") throw this.mkThrow("ClassCastException", `class ${this.className(v, true)} cannot be cast to class java.lang.String`);
    const rc = this.resolveType(n, { cls: this.curFrame().cls, scope: this.curFrame().scope });
    if (rc && v instanceof JObj && !v.cls.isSub(rc)) throw this.mkThrow("ClassCastException", `class ${v.cls.fqn()} cannot be cast to class ${rc.fqn()}`);
    if (rc && !rc.builtin && !(v instanceof JObj) && !(v instanceof JFunc)) throw this.mkThrow("ClassCastException", `class ${this.className(v, true)} cannot be cast to class ${rc.fqn()}`);
    void ln;
    return this.coerce(v, t, null);
  }

  className(v: any, fq: boolean): string {
    if (typeof v === "string") return fq ? "java.lang.String" : "String";
    if (typeof v === "number") return fq ? "java.lang.Integer" : "Integer";
    if (typeof v === "bigint") return fq ? "java.lang.Long" : "Long";
    if (v instanceof Dbl) return fq ? "java.lang.Double" : "Double";
    if (v instanceof Flt) return fq ? "java.lang.Float" : "Float";
    if (v instanceof Chr) return fq ? "java.lang.Character" : "Character";
    if (typeof v === "boolean") return fq ? "java.lang.Boolean" : "Boolean";
    if (v instanceof JObj) return fq ? v.cls.fqn() : v.cls.name;
    if (v instanceof LibObj) return fq ? L.fqName(v) : L.simpleName(v);
    if (v instanceof JArr) return arrTypeCode(v.et);
    return "Object";
  }

  /* ================= pengecualian ================= */
  mkThrow(name: string, msg: string | null): JThrow {
    const c = this.B.classes.get(name) || this.B.RuntimeException;
    const o = new JObj(c);
    o.f.message = msg;
    o.f.cause = null;
    return this.prepThrow(new JThrow(o));
  }
  throwJ(name: string, msg: string | null): never { throw this.mkThrow(name, msg); }

  prepThrow(e: JThrow): JThrow {
    const fr = this.topFrame();
    e.ln = fr ? fr.ln : 0;
    if (!this.caught(e.exc.cls)) {
      // tidak akan ditangkap: rekam sekarang (sebelum finally berjalan), seperti JDI
      if (!this.silent) { this.uncaught(e); throw new Halt("error"); }
    }
    return e;
  }

  caught(c: RClass): boolean {
    for (let i = this.handlers.length - 1; i >= 0; i--) if (this.handlers[i].some((h) => c.isSub(h))) return true;
    return false;
  }

  /* ================= eksekusi pernyataan ================= */
  execBlockBody(b: Stmt, fr: Frame): any {
    if (b.k !== "block") return this.exec(b, fr);
    const saved = fr.scope;
    fr.scope = new Scope(saved);
    try { return this.execStmts(b.body, fr); } finally { fr.scope = saved; }
  }

  execStmts(list: Stmt[], fr: Frame): any {
    for (const s of list) {
      const r = this.exec(s, fr);
      if (r) return r;
    }
    return undefined;
  }

  exec(s: Stmt, fr: Frame): any {
    if (++this.ops > MAX_OPS) { this.slow = true; throw new Halt("cut"); }
    switch (s.k) {
      case "block": return this.execBlockBody(s, fr);
      case "empty": return undefined;
      case "lclass": {
        const sc = fr.scope;
        if (!sc.classes) sc.classes = new Map();
        const c = this.declare(s.c, fr.cls, sc, fr.cls);
        sc.classes.set(s.c.name, c);
        this.link(c, sc);
        return undefined;
      }
      case "local": {
        for (const d of s.decls) {
          const t: TypeRef = d.dims ? { ...s.type, dims: s.type.dims + d.dims } : s.type;
          if (fr.scope.vars.has(d.name) || (fr.scope.find(d.name) && !fr.lambda && fr.scope.find(d.name) !== undefined && isLocalIn(fr, d.name))) this.compileErr(d.ln, `variable ${d.name} is already defined in method`);
          if (!d.init) { fr.scope.vars.set(d.name, { v: undefined, t: t.n === "var" ? null : t, vis: false }); continue; }
          this.lp(d.ln);
          let v = this.evalInit(d.init, t);
          const tt = t.n === "var" ? null : t;
          if (tt) { this.checkAssign(v, tt, d.ln, d.init); v = this.coerce(v, tt, d.init); }
          fr.scope.vars.set(d.name, { v, t: tt || inferT(v), vis: true, ref: typeof v === "string" ? this.strRef(d.init) : undefined });
        }
        return undefined;
      }
      case "expr": this.lp(s.ln); this.eval(s.e); return undefined;
      case "if": {
        this.lp(s.ln);
        const c = this.evalBool(s.c);
        if (c) return this.execSub(s.a, fr);
        if (s.b) return this.execSub(s.b, fr);
        return undefined;
      }
      case "while": {
        for (;;) {
          this.lp(s.c.ln);
          if (!this.evalBool(s.c)) break;
          const r = this.execSub(s.body, fr);
          if (r) { if (r.t === "brk" && (!r.lab || r.lab === s.$lab)) break; if (r.t === "cont" && (!r.lab || r.lab === s.$lab)) continue; return r; }
        }
        return undefined;
      }
      case "do": {
        for (;;) {
          const r = this.execSub(s.body, fr);
          if (r) { if (r.t === "brk" && (!r.lab || r.lab === s.$lab)) break; if (!(r.t === "cont" && (!r.lab || r.lab === s.$lab))) return r; }
          this.lp(s.wl);
          if (!this.evalBool(s.c)) break;
        }
        return undefined;
      }
      case "for": {
        const saved = fr.scope;
        fr.scope = new Scope(saved);
        try {
          this.lp(s.ln);
          for (const i of s.init) this.exec(i, fr);
          for (;;) {
            if (s.c) { this.lp(s.c.ln); if (!this.evalBool(s.c)) break; }
            const r = this.execSub(s.body, fr);
            if (r) {
              if (r.t === "brk" && (!r.lab || r.lab === s.$lab)) break;
              if (!(r.t === "cont" && (!r.lab || r.lab === s.$lab))) return r;
            }
            for (const u of s.upd) { this.lp(u.ln); this.eval(u); }
          }
        } finally { fr.scope = saved; }
        return undefined;
      }
      case "foreach": {
        this.lp(s.ln);
        const src = this.eval(s.e);
        if (src === null) this.throwJ("NullPointerException", `Cannot read the array length because ${this.describe(s.e)} is null`);
        const saved = fr.scope;
        const t = s.type.n === "var" ? null : s.type;
        const step = (v: any): any => {
          fr.scope = new Scope(saved);
          fr.scope.vars.set(s.name, { v: this.coerce(v, t, null), t: t || inferT(v), vis: true });
          try { return this.execSub(s.body, fr); } finally { fr.scope = saved; }
        };
        if (src instanceof JArr) {
          const a = src.a;
          for (let i = 0; ; i++) {
            if (i > 0) this.lp(s.ln);
            if (i >= a.length) break;
            const r = step(a[i]);
            if (r) { if (r.t === "brk" && (!r.lab || r.lab === s.$lab)) break; if (!(r.t === "cont" && (!r.lab || r.lab === s.$lab))) return r; }
          }
          return undefined;
        }
        const it = this.lib(() => L.iterator(this, src, s.e));
        let first = true;
        for (;;) {
          if (!first) this.lp(s.ln);
          first = false;
          if (!this.lib(() => it.hasNext())) break;
          const v = this.lib(() => it.next());
          const r = step(v);
          if (r) { if (r.t === "brk" && (!r.lab || r.lab === s.$lab)) break; if (!(r.t === "cont" && (!r.lab || r.lab === s.$lab))) return r; }
        }
        return undefined;
      }
      case "label": {
        s.body.$lab = s.name;
        const r = this.exec(s.body, fr);
        if (r && r.t === "brk" && r.lab === s.name) return undefined;
        return r;
      }
      case "ret": {
        this.lp(s.ln);
        if (!s.e) return { t: "ret", v: undefined };
        let v = this.evalInit(s.e, fr.retT || T("Object"));
        if (fr.retT) v = this.coerce(v, fr.retT, s.e);
        return { t: "ret", v };
      }
      case "brk": this.lp(s.ln); return sig.brk(s.lab);
      case "cont": this.lp(s.ln); return sig.cont(s.lab);
      case "yield": this.lp(s.ln); return { t: "yield", v: this.eval(s.e) };
      case "throw": {
        this.lp(s.ln);
        const v = this.eval(s.e);
        if (v === null) this.throwJ("NullPointerException", "Cannot throw exception because \"null\" is null");
        throw this.prepThrow(new JThrow(v));
      }
      case "try": return this.execTry(s, fr);
      case "switch": {
        this.lp(s.ln);
        const r = this.execSwitch(s, fr, false);
        if (r && r.t === "brk" && !r.lab) return undefined;
        return r;
      }
      case "sync": this.lp(s.ln); this.eval(s.e); return this.execBlockBody(s.body, fr);
      case "assert": this.lp(s.ln); return undefined;
      default: throw new CompileError(s.ln, "unsupported statement " + s.k);
    }
  }

  /** Badan if/while tanpa kurung kurawal tetap punya scope sendiri. */
  execSub(s: Stmt, fr: Frame): any {
    if (s.k === "block") return this.execBlockBody(s, fr);
    const saved = fr.scope;
    fr.scope = new Scope(saved);
    try { return this.exec(s, fr); } finally { fr.scope = saved; }
  }

  execTry(s: Stmt, fr: Frame): any {
    const saved = fr.scope;
    const types: RClass[] = s.catches.flatMap((c: any) => c.types.map((t: TypeRef) => this.resolveType(t.n, { cls: fr.cls, scope: fr.scope }) || this.compileErr(c.ln, `cannot find symbol\n  symbol:   class ${t.n}`)));
    let result: any;
    let pending: any = null;
    const resources: any[] = [];
    if (s.catches.length) this.handlers.push(types);
    let popped = false;
    const pop = () => { if (s.catches.length && !popped) { this.handlers.pop(); popped = true; } };
    fr.scope = new Scope(saved);
    try {
      for (const r of s.res) {
        if (r.k === "local") { this.exec(r, fr); for (const d of r.decls) resources.push(fr.scope.find(d.name)!.v); }
        else { this.lp(r.ln); resources.push(this.eval(r.e)); }
      }
      result = this.execBlockBody(s.block, fr);
      for (let i = resources.length - 1; i >= 0; i--) if (resources[i] !== null) this.callMethod(resources[i], "close", [], null);
      pop();
    } catch (e: any) {
      pop();
      fr.scope = saved;
      for (let i = resources.length - 1; i >= 0; i--) { try { if (resources[i] !== null) this.callMethod(resources[i], "close", [], null); } catch { /* abaikan */ } }
      if (!(e instanceof JThrow)) throw e;
      const ec = e.exc.cls;
      const c = s.catches.find((c: any) => c.types.some((t: TypeRef) => { const rc = this.resolveType(t.n, { cls: fr.cls, scope: fr.scope }); return rc && ec.isSub(rc); }));
      if (!c) pending = e;
      else {
        fr.scope = new Scope(saved);
        try {
          this.lp(c.ln);
          fr.scope.vars.set(c.name, { v: e.exc, t: c.types.length === 1 ? c.types[0] : T("Exception"), vis: true });
          result = this.execBlockBody(c.body, fr);
        } catch (e2) {
          pending = e2;
        }
      }
    } finally {
      fr.scope = saved;
    }
    if (s.fin) {
      const r = this.execBlockBody(s.fin, fr);
      if (r) return r;
    }
    if (pending) throw pending;
    return result;
  }

  execSwitch(s: any, fr: Frame, isExpr: boolean): any {
    const v = this.eval(s.e);
    if (v === null && !s.cases.some((c: any) => c.labels && c.labels.some((l: any) => l.k === "lit" && l.v === null))) this.throwJ("NullPointerException", null);
    let start = -1;
    const saved = fr.scope;
    fr.scope = new Scope(saved);
    try {
      for (let i = 0; i < s.cases.length && start < 0; i++) {
        const c = s.cases[i];
        if (c.pats) {
          for (const p of c.pats) {
            const rc = this.resolveType(p.type.n, { cls: fr.cls, scope: fr.scope });
            if (this.instOf(v, p.type, rc)) {
              if (p.name) fr.scope.vars.set(p.name, { v, t: p.type, vis: true });
              if (p.rec && v instanceof JObj) { const comps = v.cls.decl!.comps!; p.rec.forEach((n: string, k: number) => fr.scope.vars.set(n, { v: v.f[comps[k].name], t: comps[k].type, vis: true })); }
              if (!c.guard || this.evalBool(c.guard)) { start = i; break; }
            }
          }
          continue;
        }
        if (!c.labels) continue;
        for (const l of c.labels) {
          if (this.caseMatch(v, l, fr)) { start = i; break; }
        }
      }
      if (start < 0) start = s.cases.findIndex((c: any) => !c.labels);
      if (start < 0) {
        if (isExpr) this.throwJ("MatchException", null);
        return undefined;
      }
      for (let i = start; i < s.cases.length; i++) {
        const c = s.cases[i];
        const r = this.execStmts(c.body, fr);
        if (r) return r;
        if (c.arrow) return undefined;
      }
    } finally { fr.scope = saved; }
    return undefined;
  }

  caseMatch(v: any, l: Expr, fr: Frame): boolean {
    if (l.k === "name" && v instanceof JObj && v.enumName !== undefined) return v.enumName === l.n;
    if (l.k === "fld" && v instanceof JObj && v.enumName !== undefined) return v.enumName === l.n;
    const c = this.eval(l);
    void fr;
    return this.equalsVal(v, c);
  }

  /* ================= ekspresi ================= */
  evalBool(e: Expr): boolean {
    const v = this.eval(e);
    if (typeof v !== "boolean") {
      if (v === null) this.throwJ("NullPointerException", null);
      this.compileErr(e.ln, `incompatible types: ${this.className(v, false) === "Integer" ? "int" : this.className(v, false)} cannot be converted to boolean`);
    }
    return v;
  }

  eval(e: Expr): any {
    switch (e.k) {
      case "lit": return litVal(e);
      case "paren": return this.eval(e.e);
      case "name": return this.evalName(e);
      case "this": {
        const fr = this.curFrame();
        if (e.q) { // Outer.this
          let o: JObj | null = fr.self;
          while (o && o.cls.name !== e.q.n) o = o.outer;
          return o || this.compileErr(e.ln, "not an enclosing class");
        }
        if (!fr.self) this.compileErr(e.ln, "non-static variable this cannot be referenced from a static context");
        return fr.self;
      }
      case "fld": return this.evalField(e);
      case "idx": {
        const a = this.eval(e.a);
        const i = this.toInt(this.eval(e.i));
        if (a === null) this.throwJ("NullPointerException", `Cannot load from ${a === null ? "object" : ""} array because ${this.describe(e.a)} is null`.replace("from  array", "from object array"));
        if (!(a instanceof JArr)) this.compileErr(e.ln, "array required, but " + this.className(a, false) + " found");
        if (i < 0 || i >= a.a.length) this.throwJ("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${a.a.length}`);
        return a.a[i];
      }
      case "call": return this.evalCall(e);
      case "new": return this.evalNew(e);
      case "newarr": {
        const dims = e.dims.map((d: Expr) => this.toInt(this.eval(d)));
        for (const d of dims) if (d < 0) this.throwJ("NegativeArraySizeException", String(d));
        const mk = (k: number): JArr => {
          const et: TypeRef = { ...e.et, dims: e.total - k - 1 };
          const n = dims[k];
          const a = new Array(n);
          for (let i = 0; i < n; i++) a[i] = k + 1 < dims.length ? mk(k + 1) : defaultOf(et);
          return new JArr(et, a);
        };
        return mk(0);
      }
      case "arrlit": return this.arrLit(e, e.type);
      case "un": {
        const v = this.eval(e.e);
        switch (e.op) {
          case "!": return !v;
          case "-": return this.arith("-", 0, v, e);
          case "+": return v instanceof Chr ? v.c : v;
          case "~": return typeof v === "bigint" ? BigInt.asIntN(64, ~v) : ~this.toInt(v);
        }
        return v;
      }
      case "inc": {
        const old = this.eval(e.e);
        const nv = this.incVal(old, e.op === "++" ? 1 : -1);
        this.assignTo(e.e, nv);
        return e.pre ? nv : old;
      }
      case "bin": return this.evalBin(e);
      case "asg": {
        if (e.op === "=") {
          const t = this.targetType(e.t);
          let v = e.v.k === "arrlit" ? this.arrLit(e.v, t || T("Object", 1)) : this.eval(e.v);
          if (t) { this.checkAssign(v, t, e.ln, e.v); v = this.coerce(v, t, e.v); }
          this.pendingRef = typeof v === "string" ? this.strRef(e.v) : undefined;
          this.assignTo(e.t, v);
          this.pendingRef = undefined;
          return v;
        }
        const op = e.op.slice(0, -1);
        const cur = this.eval(e.t);
        const rhs = this.eval(e.v);
        let r = this.binop(op, cur, rhs, e);
        const t = this.targetType(e.t) || inferT(cur);
        if (t && PRIMS.has(t.n) && t.dims === 0) r = this.castNum(r, t.n);
        this.pendingRef = typeof r === "string" ? {} : undefined;
        this.assignTo(e.t, r);
        this.pendingRef = undefined;
        return r;
      }
      case "cond": return this.evalBool(e.c) ? this.eval(e.a) : this.eval(e.b);
      case "cast": {
        if (e.e.k === "lam" || e.e.k === "mref") { const f = this.eval(e.e); return this.coerce(f, e.type, null); }
        return this.cast(this.eval(e.e), e.type, e.ln);
      }
      case "inst": {
        const v = this.eval(e.e);
        const fr = this.curFrame();
        const rc = this.resolveType(e.type.n, { cls: fr.cls, scope: fr.scope });
        const ok = this.instOf(v, e.type, rc);
        if (ok && e.bind) fr.scope.vars.set(e.bind, { v, t: e.type, vis: true });
        if (ok && e.rec && v instanceof JObj) { const comps = v.cls.decl!.comps!; e.rec.forEach((n: string, k: number) => fr.scope.vars.set(n, { v: v.f[comps[k].name], t: comps[k].type, vis: true })); }
        return ok;
      }
      case "lam": return this.mkLambda(e);
      case "mref": return this.mkMref(e);
      case "swx": {
        this.lp(e.ln);
        const fr = this.curFrame();
        const r = this.execSwitch(e, fr, true);
        if (r && r.t === "yield") return r.v;
        if (r && r.t === "ret") this.compileErr(e.ln, "return outside of enclosing switch expression");
        return undefined;
      }
      case "classlit": return new ClassRef(this.resolveType(e.e.n, { cls: this.curFrame().cls, scope: this.curFrame().scope }), e.e.n);
      case "ctorcall": this.compileErr(e.ln, "call to super must be first statement in constructor"); break;
      case "super": return this.curFrame().self;
      case "arrtype": return new ClassRef(null, e.e.n + "[]");
    }
    throw new CompileError(e.ln, "unsupported expression " + e.k);
  }

  instOf(v: any, t: TypeRef, rc: RClass | null): boolean {
    if (v === null || v === undefined) return false;
    if (t.dims > 0) return v instanceof JArr;
    const n = t.n;
    if (n === "Object") return true;
    if (rc && !rc.builtin) return v instanceof JObj ? v.cls.isSub(rc) : v instanceof JFunc ? rc.kind === "interface" : false;
    if (rc && rc.builtin && v instanceof JObj) return v.cls.isSub(rc);
    switch (n) {
      case "String": return typeof v === "string";
      case "Integer": return typeof v === "number";
      case "Long": return typeof v === "bigint";
      case "Double": return v instanceof Dbl;
      case "Float": return v instanceof Flt;
      case "Character": return v instanceof Chr;
      case "Boolean": return typeof v === "boolean";
      case "Number": return typeof v === "number" || typeof v === "bigint" || v instanceof Dbl || v instanceof Flt;
      case "Comparable": return typeof v === "string" || isNum(v) || (v instanceof JObj && !!this.findMethod(v.cls, "compareTo"));
      case "CharSequence": return typeof v === "string" || (v instanceof LibObj && v.jname === "StringBuilder");
    }
    if (L.LIBTYPES[n]) return L.LIBTYPES[n](v);
    return false;
  }

  arrLit(e: Expr, t: TypeRef): JArr {
    const et: TypeRef = { ...t, dims: t.dims - 1 };
    return new JArr(et, e.items.map((x: Expr) => {
      if (x.k === "arrlit") return this.arrLit(x, et);
      const v = this.eval(x);
      this.checkAssign(v, et, x.ln, x);
      return this.coerce(v, et, x);
    }));
  }

  toInt(v: any): number {
    if (typeof v === "number") return v;
    if (v instanceof Chr) return v.c;
    if (v === null) this.throwJ("NullPointerException", null);
    throw new CompileError(this.curFrame().ln, `incompatible types: possible lossy conversion from ${this.className(v, false).toLowerCase()} to int`);
  }

  incVal(v: any, d: number): any {
    if (typeof v === "number") return (v + d) | 0;
    if (typeof v === "bigint") return BigInt.asIntN(64, v + BigInt(d));
    if (v instanceof Dbl) return new Dbl(v.v + d);
    if (v instanceof Flt) return new Flt(Math.fround(v.v + d));
    if (v instanceof Chr) return new Chr((v.c + d) & 0xffff);
    if (v === null) this.throwJ("NullPointerException", null);
    return v;
  }

  targetType(t: Expr): TypeRef | null {
    const fr = this.curFrame();
    if (t.k === "name") {
      const s = fr.scope.find(t.n);
      if (s) return s.t;
      const f = this.fieldSlot(t.n, fr);
      return f ? f.t : null;
    }
    if (t.k === "fld") {
      const o = this.eval(t.o);
      if (o instanceof JObj) return o.ft[t.n] || null;
      if (o instanceof ClassRef && o.cls) { const s = this.staticSlot(o.cls, t.n); return s ? s.t : null; }
      return null;
    }
    if (t.k === "idx") {
      const a = this.eval(t.a);
      return a instanceof JArr ? a.et : null;
    }
    return null;
  }

  assignTo(t: Expr, v: any): any {
    const fr = this.curFrame();
    if (t.k === "name") {
      const s = fr.scope.find(t.n);
      if (s) {
        if (!isLocalIn(fr, t.n) && fr.lambda) this.compileErr(t.ln, "local variables referenced from a lambda expression must be final or effectively final");
        s.v = v; s.vis = true;
        if (typeof v === "string") s.ref = this.pendingRef;
        return;
      }
      const f = this.fieldSlot(t.n, fr);
      if (f) { f.set(v); return; }
      this.compileErr(t.ln, `cannot find symbol\n  symbol:   variable ${t.n}`);
    }
    if (t.k === "fld") {
      const o = this.eval(t.o);
      if (o === null) this.throwJ("NullPointerException", `Cannot assign field "${t.n}" because ${this.describe(t.o)} is null`);
      if (o instanceof JObj) {
        if (!(t.n in o.f)) this.compileErr(t.ln, `cannot find symbol\n  symbol:   variable ${t.n}`);
        o.f[t.n] = v; return;
      }
      if (o instanceof ClassRef && o.cls) { this.initClass(o.cls); const s = this.staticSlot(o.cls, t.n); if (s) { s.v = v; return; } }
      if (o instanceof JArr && t.n === "length") this.compileErr(t.ln, "cannot assign a value to final variable length");
      this.compileErr(t.ln, `cannot find symbol\n  symbol:   variable ${t.n}`);
    }
    if (t.k === "idx") {
      const a = this.eval(t.a);
      const i = this.toInt(this.eval(t.i));
      if (a === null) this.throwJ("NullPointerException", `Cannot store to object array because ${this.describe(t.a)} is null`);
      if (i < 0 || i >= a.a.length) this.throwJ("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${a.a.length}`);
      a.a[i] = this.coerce(v, a.et, null);
      return;
    }
    if (t.k === "paren") return this.assignTo(t.e, v);
    this.compileErr(t.ln, "unexpected type");
  }

  /** Ringkasan ekspresi untuk pesan NullPointerException yang membantu ("a", "this.x", "a.b"). */
  describe(e: Expr): string {
    const d = (x: Expr): string | null => {
      switch (x.k) {
        case "name": {
          const fr = this.curFrame();
          if (fr.scope.find(x.n)) return x.n;
          if (fr.self && this.fieldOwner(fr.self, x.n)) return "this." + x.n;
          const sc = this.staticOwner(fr.cls, x.n);
          if (sc) return sc.bin.replace(/\$/g, ".") + "." + x.n;
          return x.n;
        }
        case "fld": { const o = d(x.o); return o ? o + "." + x.n : null; }
        case "this": return "this";
        case "paren": return d(x.e);
        case "idx": { const a = d(x.a); return a ? a + "[...]" : null; }
        default: return null;
      }
    };
    if (e.k === "call") return `the return value of "${this.methodDesc(e)}"`;
    const r = d(e);
    return r ? `"${r}"` : "\"<unknown>\"";
  }

  methodDesc(e: Expr): string {
    return L.methodDesc(this, e);
  }

  fieldOwner(o: JObj, n: string): boolean { return n in o.f; }
  staticOwner(c: RClass, n: string): RClass | null {
    for (let k: RClass | null = c; k; k = k.outer) for (let s: RClass | null = k; s && !s.builtin; s = s.sup) if (s.sfields.has(n)) return s;
    return null;
  }
  staticSlot(c: RClass, n: string): { v: any; t: TypeRef } | null {
    for (let s: RClass | null = c; s && !s.builtin; s = s.sup) {
      const x = s.sfields.get(n);
      if (x) { this.initClass(s); return x; }
      for (const i of s.ifaces) { const y = this.staticSlot(i, n); if (y) return y; }
    }
    return null;
  }

  /** Field yang terlihat dari bingkai: field objek ini, field statis, lalu kelas/objek luar. */
  fieldSlot(n: string, fr: Frame): { v: any; t: TypeRef | null; set: (v: any) => void } | null {
    for (let o: JObj | null = fr.self, c: RClass | null = fr.cls; c; c = c.outer, o = o ? o.outer : null) {
      if (o && n in o.f) { const oo = o; return { v: oo.f[n], t: oo.ft[n] || null, set: (v) => { oo.f[n] = v; } }; }
      const s = this.staticSlot(c, n);
      if (s) return { v: s.v, t: s.t, set: (v) => { s.v = v; } };
      if (c.env) {
        const sl = (c.env as Scope).find(n);
        if (sl) return { v: sl.v, t: sl.t, set: (v) => { sl.v = v; } };
      }
      if (c.decl?.anon && !o) break;
    }
    return null;
  }

  evalName(e: Expr): any {
    const fr = this.curFrame();
    const s = fr.scope.find(e.n);
    if (s) {
      if (!s.vis && s.v === undefined) this.compileErr(e.ln, `variable ${e.n} might not have been initialized`);
      return s.v;
    }
    const f = this.fieldSlot(e.n, fr);
    if (f) {
      if (fr.self === null && fr.m && fr.m.isStatic) {
        // field instance dari konteks statis
        if (!this.staticOwner(fr.cls, e.n) && !(fr.cls.env && (fr.cls.env as Scope).find(e.n))) this.compileErr(e.ln, `non-static variable ${e.n} cannot be referenced from a static context`);
      }
      return f.v;
    }
    const rc = this.resolveType(e.n, { cls: fr.cls, scope: fr.scope });
    if (rc) return new ClassRef(rc, rc.builtin ? rc.name : null);
    if (L.isLibClass(e.n)) return new ClassRef(null, e.n);
    if (e.n === "java" || e.n === "javax") return new PkgRef(e.n);
    if (fr.self === null && fr.m && fr.m.isStatic && this.instanceFieldExists(fr.cls, e.n)) this.compileErr(e.ln, `non-static variable ${e.n} cannot be referenced from a static context`);
    this.compileErr(e.ln, `cannot find symbol\n  symbol:   variable ${e.n}`);
  }

  instanceFieldExists(c: RClass, n: string): boolean {
    for (let s: RClass | null = c; s && !s.builtin; s = s.sup) if (s.ifields.some((f) => f.name === n)) return true;
    return false;
  }

  evalField(e: Expr): any {
    const o = this.eval(e.o);
    const n = e.n;
    if (o instanceof PkgRef) return /^[A-Z]/.test(n) ? (this.B.classes.get(n) ? new ClassRef(this.B.classes.get(n)!, n) : new ClassRef(null, n)) : new PkgRef(o.n + "." + n);
    if (o === null) this.throwJ("NullPointerException", `Cannot read field "${n}" because ${this.describe(e.o)} is null`);
    if (o instanceof JObj) {
      if (n in o.f) {
        this.checkPrivate(o.cls, n, e.ln);
        return o.f[n];
      }
      const s = this.staticSlot(o.cls, n);
      if (s) return s.v;
      if (o.cls.isSub(this.B.Throwable) && n === "message") return o.f.message;
      this.compileErr(e.ln, `cannot find symbol\n  symbol:   variable ${n}`);
    }
    if (o instanceof JArr) { if (n === "length") return o.a.length; this.compileErr(e.ln, `cannot find symbol\n  symbol:   variable ${n}`); }
    if (o instanceof ClassRef) {
      if (o.cls && !o.cls.builtin) {
        if (n === "length") this.compileErr(e.ln, "cannot find symbol");
        const ic = o.cls.inner.get(n);
        if (ic) return new ClassRef(ic, null);
        this.initClass(o.cls);
        const s = this.staticSlot(o.cls, n);
        if (s) return s.v;
        if (this.instanceFieldExists(o.cls, n)) this.compileErr(e.ln, `non-static variable ${n} cannot be referenced from a static context`);
        this.compileErr(e.ln, `cannot find symbol\n  symbol:   variable ${n}\n  location: class ${o.cls.name}`);
      }
      return L.staticField(this, o.lib || o.cls!.name, n, e);
    }
    this.compileErr(e.ln, `cannot find symbol\n  symbol:   variable ${n}`);
  }

  checkPrivate(c: RClass, n: string, ln: number) {
    let owner: RClass | null = null;
    let f: FieldDecl | undefined;
    for (let s: RClass | null = c; s && !s.builtin; s = s.sup) { f = s.ifields.find((x) => x.name === n); if (f) { owner = s; break; } }
    if (!f || !owner || !f.mods.has("private")) return;
    const here = topOf(this.curFrame().cls);
    if (topOf(owner) !== here) this.compileErr(ln, `${n} has private access in ${owner.name}`);
  }

  /* ---------- operator biner ---------- */
  evalBin(e: Expr): any {
    const op = e.op;
    if (op === "&&") return this.evalBool(e.l) && this.evalBool(e.r);
    if (op === "||") return this.evalBool(e.l) || this.evalBool(e.r);
    const a = this.eval(e.l);
    const b = this.eval(e.r);
    return this.binop(op, a, b, e);
  }

  binop(op: string, a: any, b: any, e: Expr): any {
    if (a === undefined || b === undefined) this.compileErr(e.ln, "'void' type not allowed here");
    if (op === "+" && (typeof a === "string" || typeof b === "string")) {
      if (typeof a !== "string" && typeof b !== "string") return this.arith(op, a, b, e);
      return this.lib(() => this.jstr(a) + this.jstr(b));
    }
    switch (op) {
      case "==": return this.refEq(a, b, e);
      case "!=": return !this.refEq(a, b, e);
      case "<": case ">": case "<=": case ">=": {
        const [x, y] = this.numPair(a, b, e);
        if (op === "<") return x < y;
        if (op === ">") return x > y;
        if (op === "<=") return x <= y;
        return x >= y;
      }
      case "&": case "|": case "^":
        if (typeof a === "boolean" && typeof b === "boolean") return op === "&" ? a && b : op === "|" ? a || b : a !== b;
        return this.arith(op, a, b, e);
      default: return this.arith(op, a, b, e);
    }
  }

  refEq(a: any, b: any, e: Expr): boolean {
    if (a === null || b === null || a === undefined || b === undefined) return (a ?? null) === (b ?? null);
    if (isNum(a) && isNum(b)) { const [x, y] = this.numPair(a, b, e); return x === y; }
    if (typeof a === "string" && typeof b === "string") {
      if (a !== b) return false;
      const ra = this.strRef(e.l), rb = this.strRef(e.r);
      return ra === rb || (typeof ra === "string" && typeof rb === "string");
    }
    return a === b;
  }

  /** Identitas objek String: literal (dan konstanta) di-intern; new String(...) dan hasil operasi runtime adalah objek baru. */
  strRef(x: Expr): any {
    if (!x) return "lit";
    switch (x.k) {
      case "lit": return "lit";
      case "paren": return this.strRef(x.e);
      case "name": { const s = this.curFrame().scope.find(x.n); return s && s.ref !== undefined ? s.ref : "lit"; }
      case "bin": return this.strRef(x.l) === "lit" && this.strRef(x.r) === "lit" && (x.l.k === "lit" || x.l.k === "bin") && (x.r.k === "lit" || x.r.k === "bin") ? "lit" : {};
      case "call": return x.n === "intern" ? "lit" : {};
      case "new": return {};
      default: return "lit";
    }
  }

  numPair(a: any, b: any, e: Expr): [number | bigint, number | bigint] {
    const na = numOf(a), nb = numOf(b);
    if (na === null || nb === null) {
      if (a === null || b === null) this.throwJ("NullPointerException", null);
      this.compileErr(e.ln, `bad operand types for binary operator '${e.op}'`);
    }
    if (typeof na === "bigint" && typeof nb === "bigint") return [na, nb];
    if (typeof na === "bigint" && typeof nb === "number") return Number.isInteger(nb) && !(b instanceof Dbl || b instanceof Flt) ? [na, BigInt(nb)] : [Number(na), nb];
    if (typeof nb === "bigint" && typeof na === "number") return Number.isInteger(na) && !(a instanceof Dbl || a instanceof Flt) ? [BigInt(na), nb] : [na, Number(nb)];
    return [na as number, nb as number];
  }

  arith(op: string, a: any, b: any, e: Expr): any {
    const k = promo(a, b);
    if (!k) {
      if (a === null || b === null) this.throwJ("NullPointerException", null);
      this.compileErr(e.ln, `bad operand types for binary operator '${op}'\n  first type:  ${this.className(a, false)}\n  second type: ${this.className(b, false)}`);
    }
    if (op === "<<" || op === ">>" || op === ">>>") {
      const lk = promo(a, a);
      if (lk === "J") {
        const x = toBig(a), s = BigInt(Number(toBig(b)) & 63);
        if (op === "<<") return BigInt.asIntN(64, x << s);
        if (op === ">>") return x >> s;
        return BigInt.asIntN(64, BigInt.asUintN(64, x) >> s);
      }
      const x = numOf(a) as number, s = Number(numOf(b)) & 31;
      if (op === "<<") return x << s;
      if (op === ">>") return x >> s;
      return (x >>> s) | 0;
    }
    if (k === "I") {
      const x = numOf(a) as number, y = numOf(b) as number;
      switch (op) {
        case "+": return (x + y) | 0;
        case "-": return (x - y) | 0;
        case "*": return Math.imul(x, y);
        case "/": if (y === 0) this.throwJ("ArithmeticException", "/ by zero"); return (x / y) | 0;
        case "%": if (y === 0) this.throwJ("ArithmeticException", "/ by zero"); return (x % y) | 0;
        case "&": return x & y;
        case "|": return x | y;
        case "^": return x ^ y;
      }
    }
    if (k === "J") {
      const x = toBig(a), y = toBig(b);
      switch (op) {
        case "+": return BigInt.asIntN(64, x + y);
        case "-": return BigInt.asIntN(64, x - y);
        case "*": return BigInt.asIntN(64, x * y);
        case "/": if (y === 0n) this.throwJ("ArithmeticException", "/ by zero"); return BigInt.asIntN(64, x / y);
        case "%": if (y === 0n) this.throwJ("ArithmeticException", "/ by zero"); return x % y;
        case "&": return x & y;
        case "|": return x | y;
        case "^": return x ^ y;
      }
    }
    const x = Number(numOf(a)), y = Number(numOf(b));
    let r: number;
    switch (op) {
      case "+": r = x + y; break;
      case "-": r = x - y; break;
      case "*": r = x * y; break;
      case "/": r = x / y; break;
      case "%": r = x % y; break;
      default: this.compileErr(e.ln, `bad operand types for binary operator '${op}'`);
    }
    return k === "F" ? new Flt(Math.fround(r)) : new Dbl(r);
  }

  equalsVal(a: any, b: any): boolean {
    if (a === null || b === null) return a === b;
    if (typeof a === "string") return a === b;
    if (isNum(a) && isNum(b)) {
      // Integer.equals(Long) = false
      if (a.constructor !== b.constructor && typeof a !== typeof b) return false;
      return numOf(a) === numOf(b);
    }
    if (a instanceof JObj) return !!this.callVirtual(a, "equals", [b], null);
    if (a instanceof LibObj) return L.libEquals(this, a, b);
    return a === b;
  }

  /* ---------- check sederhana saat kompilasi ---------- */
  checkAssign(v: any, t: TypeRef, ln: number, node: Expr) {
    if (t.dims > 0 || v === undefined) return;
    const n = t.n;
    const lit = node && node.k === "lit";
    if (typeof v === "string" && (PRIMS.has(n) || UNBOX[n])) this.compileErr(ln, `incompatible types: String cannot be converted to ${n}`);
    if (n === "String" && v !== null && typeof v !== "string") {
      const vt = typeof v === "number" ? "int" : typeof v === "boolean" ? "boolean" : v instanceof Dbl ? "double" : v instanceof Chr ? "char" : typeof v === "bigint" ? "long" : null;
      if (vt) this.compileErr(ln, `incompatible types: ${vt} cannot be converted to String`);
    }
    if ((n === "int" || n === "long" || n === "short" || n === "byte" || n === "char") && (v instanceof Dbl || v instanceof Flt)) this.compileErr(ln, `incompatible types: possible lossy conversion from ${v instanceof Dbl ? "double" : "float"} to ${n}`);
    if (n === "int" && typeof v === "bigint" && !lit) this.compileErr(ln, "incompatible types: possible lossy conversion from long to int");
    if (n === "boolean" && v !== null && typeof v !== "boolean") this.compileErr(ln, `incompatible types: ${this.className(v, false) === "Integer" ? "int" : this.className(v, false)} cannot be converted to boolean`);
    if ((PRIMS.has(n) && n !== "boolean") && typeof v === "boolean") this.compileErr(ln, `incompatible types: boolean cannot be converted to ${n}`);
  }

  /* ================= pemanggilan ================= */
  findMethod(c: RClass, name: string): MethodDecl[] | null {
    const out: MethodDecl[] = [];
    const seen = new Set<RClass>();
    const walk = (k: RClass | null) => {
      if (!k || seen.has(k)) return;
      seen.add(k);
      const ms = k.methods.get(name);
      if (ms) for (const m of ms) if (!out.some((x) => sameSig(x, m))) out.push(m);
      walk(k.sup);
      for (const i of k.ifaces) walk(i);
    };
    walk(c);
    return out.length ? out : null;
  }

  /** Cari kelas pemilik method m mulai dari c. */
  ownerOf(c: RClass, m: MethodDecl): RClass {
    const seen = new Set<RClass>();
    const walk = (k: RClass | null): RClass | null => {
      if (!k || seen.has(k)) return null;
      seen.add(k);
      if ((k.methods.get(m.name) || []).includes(m)) return k;
      return walk(k.sup) || k.ifaces.map(walk).find(Boolean) || null;
    };
    return walk(c) || c;
  }

  /** Pemanggilan virtual pada objek pelajar (atau objek bawaan seperti exception). */
  callVirtual(o: JObj, name: string, args: any[], node: Expr | null): any {
    const ms = this.findMethod(o.cls, name);
    if (ms) {
      const concrete = ms.filter((m) => m.body);
      const m = this.pick(concrete.length ? concrete : ms, args, node ? node.ln : 0, name, true);
      if (m && m.body && !m.isStatic) {
        const owner = this.ownerOf(o.cls, m);
        if (node) return this.invoke(m, owner, o, args);
        return this.lib(() => this.invoke(m, owner, o, args));
      }
      if (m && m.body && m.isStatic) return this.invoke(m, this.ownerOf(o.cls, m), null, args);
    }
    return this.B.objMethod(o, name, args, node);
  }

  callMethod(o: any, name: string, args: any[], node: Expr | null): any {
    if (o instanceof JObj) return this.callVirtual(o, name, args, node);
    if (o instanceof JFunc) return this.lib(() => L.funcCall(this, o, name, args, node));
    return this.lib(() => L.call(this, o, name, args, node));
  }

  evalCall(e: Expr): any {
    const fr = this.curFrame();
    const name = e.n;
    if (e.ln !== fr.ln && !this.silent) this.lp(e.ln);
    // panggilan tanpa penerima: method di kelas ini atau kelas luar
    if (!e.o) {
      for (let c: RClass | null = fr.cls, self: JObj | null = fr.self; c; c = c.outer, self = self ? self.outer : null) {
        const ms = this.findMethod(c, name);
        if (ms) {
          const args = this.evalArgs(e.args);
          const m = this.pick(ms, args, e.ln, name);
          if (!m) continue;
          if (m.isStatic) { const owner = this.ownerOf(c, m); this.initClass(owner); return this.invoke(m, owner, null, args); }
          let target = self;
          if (!target) {
            if (fr.self === null && !(fr.cls.env)) this.compileErr(e.ln, `non-static method ${name}(${m.params.map((p) => typeStr(p.type)).join(",")}) cannot be referenced from a static context`);
            target = fr.self;
          }
          if (!target) this.compileErr(e.ln, `non-static method ${name}() cannot be referenced from a static context`);
          return this.callVirtual(target, name, args, e);
        }
        if (c.env && !self) {
          // kelas lokal di method statis: lanjut ke kelas pemilik method
        }
      }
      if (fr.self && fr.self.cls.isSub(this.B.Throwable)) return this.B.objMethod(fr.self, name, this.evalArgs(e.args), e);
      const lambdaSlot = fr.scope.find(name);
      void lambdaSlot;
      this.compileErr(e.ln, `cannot find symbol\n  symbol:   method ${name}(${e.args.map(() => "").join(",")})`);
    }
    if (e.o.k === "super") {
      const sup = (fr.cls.decl?.anon && fr.cls.sup) ? fr.cls.sup : fr.cls.sup;
      const args = this.evalArgs(e.args);
      if (sup && !sup.builtin) {
        const ms = this.findMethod(sup, name);
        if (ms) { const m = this.pick(ms.filter((x) => x.body), args, e.ln, name)!; return this.invoke(m, this.ownerOf(sup, m), fr.self, args); }
      }
      for (const i of fr.cls.ifaces) {
        const ms = this.findMethod(i, name);
        if (ms) { const m = this.pick(ms.filter((x) => x.body), args, e.ln, name)!; return this.invoke(m, i, fr.self, args); }
      }
      return this.B.objMethod(fr.self!, name, args, e, true);
    }
    // Interface.super.method()
    if (e.o.k === "fld" && e.o.n === "super") {
      const ic = this.resolveType(e.o.o.n, { cls: fr.cls, scope: fr.scope })!;
      const args = this.evalArgs(e.args);
      const m = this.pick(this.findMethod(ic, name)!.filter((x) => x.body), args, e.ln, name)!;
      return this.invoke(m, ic, fr.self, args);
    }
    const o = this.eval(e.o);
    if (o instanceof ClassRef) {
      const args = this.evalArgs(e.args);
      if (o.cls && !o.cls.builtin) {
        const ms = this.findMethod(o.cls, name);
        if (ms) {
          const m = this.pick(ms, args, e.ln, name)!;
          if (!m.isStatic) this.compileErr(e.ln, `non-static method ${name}(${m.params.map((p) => typeStr(p.type)).join(",")}) cannot be referenced from a static context`);
          const owner = this.ownerOf(o.cls, m);
          this.initClass(owner);
          return this.invoke(m, owner, null, args);
        }
        if (o.cls.kind === "enum") return this.lib(() => this.B.enumStatic(o.cls!, name, args, e));
        this.compileErr(e.ln, `cannot find symbol\n  symbol:   method ${name}\n  location: class ${o.cls.name}`);
      }
      return this.lib(() => L.callStatic(this, o.lib || o.cls!.name, name, args, e));
    }
    const args = this.evalArgs(e.args);
    if (o === null || o === undefined) this.throwJ("NullPointerException", `Cannot invoke "${L.npeDesc(this, e)}" because ${this.describe(e.o)} is null`);
    if (o instanceof JObj) {
      const ms = this.findMethod(o.cls, name);
      if (!ms && !o.cls.builtin && !this.B.hasObjMethod(o, name)) this.compileErr(e.ln, `cannot find symbol\n  symbol:   method ${name}()\n  location: variable ${e.o.k === "name" ? e.o.n : "obj"} of type ${o.cls.name}`);
      if (ms) {
        const m0 = ms.find((m) => m.params.length === args.length);
        if (m0 && m0.mods.has("private") && topOf(this.ownerOf(o.cls, m0)) !== topOf(fr.cls)) this.compileErr(e.ln, `${name}(${m0.params.map((p) => typeStr(p.type)).join(",")}) has private access in ${this.ownerOf(o.cls, m0).name}`);
      }
      return this.callVirtual(o, name, args, e);
    }
    if (o instanceof JFunc) return this.lib(() => L.funcCall(this, o, name, args, e));
    return this.lib(() => L.call(this, o, name, args, e));
  }

  evalArgs(args: Expr[]): any[] { return args.map((a) => this.eval(a)); }

  evalNew(e: Expr): any {
    const fr = this.curFrame();
    if (e.ln !== fr.ln && !this.silent) this.lp(e.ln);
    const tn = e.type.n;
    let rc = this.resolveType(tn, { cls: fr.cls, scope: fr.scope });
    const args = this.evalArgs(e.args);
    if (e.body) {
      // kelas anonim
      const base = rc;
      const ac = this.declare(e.body, fr.cls, fr.scope, fr.cls);
      if (base && base.kind === "interface") { ac.sup = this.B.Object; ac.ifaces = [base]; }
      else if (base) ac.sup = base;
      else {
        const lc = L.libInterface(tn);
        ac.sup = this.B.Object;
        if (lc) ac.ifaces = [lc(this)];
      }
      ac.isStaticNested = false;
      this.link2(ac, fr.scope);
      const o = new JObj(ac);
      o.outer = fr.self;
      this.initClass(ac);
      // konstruktor anonim meneruskan argumen ke super
      this.initFields(o, ac);
      const fnName = "new " + ac.bin.split("$").pop();
      const f2 = this.mkFrame(fnName, ac, o, null, false);
      this.callFrame(f2, e.ln, () => {
        f2.ln = e.ln;
        if (!this.silent) this.record(f2, null);
        if (ac.sup && !ac.sup.builtin && ac.sup !== this.B.Object) this.construct(o, ac.sup, args, e.ln, null);
        else if (ac.sup && ac.sup.builtin) this.B.ctorBuiltin(o, ac.sup, args);
        this.fieldInits(o, ac);
        return { v: undefined, t: null };
      });
      return o;
    }
    if (e.outer) {
      const outerObj = this.eval(e.outer);
      if (outerObj instanceof JObj) rc = outerObj.cls.inner.get(tn) || rc;
      if (rc && !rc.builtin) { const o = this.newObj(rc, args, e.ln, outerObj, null); return o; }
    }
    if (rc && !rc.builtin) {
      if (rc.kind === "interface") this.compileErr(e.ln, `${rc.name} is abstract; cannot be instantiated`);
      if (rc.kind === "enum") this.compileErr(e.ln, "enum classes may not be instantiated");
      let outer: JObj | null = null;
      if (!rc.isStaticNested) {
        for (let o: JObj | null = fr.self; o; o = o.outer) if (o.cls === rc.outer || o.cls.isSub(rc.outer!)) { outer = o; break; }
        if (!outer && rc.outer && !rc.decl?.local && fr.self === null) this.compileErr(e.ln, "non-static variable this cannot be referenced from a static context");
        if (!outer) outer = fr.self;
      }
      return this.newObj(rc, args, e.ln, outer, null);
    }
    if (rc && rc.builtin && rc.isSub(this.B.Throwable)) {
      const o = new JObj(rc);
      this.B.ctorBuiltin(o, rc, args);
      return o;
    }
    return this.lib(() => L.newLib(this, tn, args, e));
  }

  link2(c: RClass, scope: Scope) {
    for (const ic of c.inner.values()) this.link(ic, scope);
  }

  /* ---------- lambda & referensi method ---------- */
  mkLambda(e: Expr): JFunc {
    const fr = this.curFrame();
    const cap = fr.scope;
    const self = fr.self, cls = fr.cls;
    const f = new JFunc(e.params.length, (args: any[]) => {
      const lf: Frame = { fn: "lambda", scope: new Scope(cap), root: null as any, self, cls, m: fr.m, ln: -1, isMain: false, depth: 0, lambda: true, hidden: true, retT: null };
      lf.root = lf.scope;
      const caller = this.topFrame();
      lf.depth = (caller ? caller.depth : 0) + 2;
      // parameter lambda tanpa tipe pada antarmuka generik (Function, Predicate, ...) berisi nilai boxed
      const prim = /^(Int|Long|Double)/.test(f.ifn);
      e.params.forEach((p: string, i: number) => lf.scope.vars.set(p, { v: args[i], t: prim || !(isNum(args[i]) || typeof args[i] === "boolean") ? inferT(args[i]) : BOXED, vis: true }));
      this.stack.push(lf);
      this.pushed++;
      try {
        if (e.body.k === "block") {
          const r = this.execBlockBody(e.body, lf);
          if (r && r.t === "ret") return r.v;
          this.lp(e.body.endLn);
          return undefined;
        }
        this.lp(e.body.ln);
        return this.eval(e.body);
      } finally {
        this.stack.pop();
        const top = this.stack[this.stack.length - 1];
        if (top && top !== "lib" && !this.silent) this.record(top, null);
      }
    });
    return f;
  }

  mkMref(e: Expr): JFunc {
    const fr = this.curFrame();
    const n = e.n;
    if (e.o.k === "arrtype" && n === "new") return new JFunc(1, (a) => new JArr(T(e.o.e.n, e.o.dims - 1), new Array(this.toInt(a[0])).fill(defaultOf(T(e.o.e.n, e.o.dims - 1)))));
    let target: any;
    if (e.o.k === "name" || e.o.k === "fld") {
      try { target = this.eval(e.o); } catch (x) { if (x instanceof CompileError && (e.o.k === "name") && PRIMS.has(e.o.n)) target = new ClassRef(null, e.o.n); else throw x; }
    } else if (e.o.k === "super") {
      const self = fr.self!;
      const sup = fr.cls.sup!;
      return new JFunc(-1, (a) => { const ms = this.findMethod(sup, n)!; const m = this.pick(ms, a, e.ln, n)!; return this.invoke(m, this.ownerOf(sup, m), self, a); });
    } else target = this.eval(e.o);
    if (target instanceof ClassRef) {
      const tc = target;
      if (n === "new") {
        return new JFunc(-1, (a) => {
          if (tc.cls && !tc.cls.builtin) return this.newObj(tc.cls, a, e.ln, fr.self, null);
          return L.newLib(this, tc.lib || tc.cls!.name, a, e);
        });
      }
      return new JFunc(-1, (a) => {
        if (tc.cls && !tc.cls.builtin) {
          const ms = this.findMethod(tc.cls, n) || [];
          const st = ms.filter((m) => m.isStatic);
          const stM = st.length ? this.pick(st, a.slice(), e.ln, n, true) : null;
          if (stM) { const args = a.slice(); this.pick([stM], args, e.ln, n, true); return this.invoke(stM, this.ownerOf(tc.cls, stM), null, args); }
          // Kelas::methodInstance -> argumen pertama sebagai penerima
          const [recv, ...rest] = a;
          return this.callMethod(recv, n, rest, null);
        }
        const ln = tc.lib || tc.cls!.name;
        if (L.hasStatic(ln, n, a.length)) return L.callStatic(this, ln, n, a, e);
        const [recv, ...rest] = a;
        if (recv === null) this.throwJ("NullPointerException", null);
        return this.callMethod(recv, n, rest, null);
      });
    }
    if (target === null) this.throwJ("NullPointerException", null);
    const recv = target;
    return new JFunc(-1, (a) => this.callMethod(recv, n, a, null));
  }

  /** Panggil fungsi (lambda, referensi method, atau objek pelajar yang mengimplementasikan interface fungsional). */
  callFn(f: any, args: any[], mname?: string): any {
    if (f instanceof JFunc) return f.fn(args);
    if (f instanceof JObj) {
      const names = mname ? [mname] : ["apply", "accept", "test", "get", "run", "compare", "call", "applyAsInt", "applyAsDouble", "applyAsLong"];
      for (const nm of names) if (this.findMethod(f.cls, nm)) return this.callVirtual(f, nm, args, null);
      // interface fungsional milik pelajar: satu-satunya method abstrak
      for (const i of [f.cls, ...f.cls.ifaces]) for (const [nm, ms] of i.methods) if (ms.some((m) => m.isAbstract)) return this.callVirtual(f, nm, args, null);
    }
    if (f === null) this.throwJ("NullPointerException", null);
    throw new CompileError(this.curFrame().ln, "not a functional interface");
  }
}

/* ================= helper ================= */
function topOf(c: RClass): RClass { let k = c; while (k.outer) k = k.outer; return k; }
declare module "./values" { interface RClass { $local?: number } }

function firstLine(body: Stmt[]): number {
  for (const s of body) {
    if (s.k === "local" && s.decls.every((d: any) => !d.init)) continue;
    if (s.k === "empty" || s.k === "lclass") continue;
    if (s.k === "block") { if (s.body.length) return firstLine(s.body); continue; }
    if (s.k === "try" && s.res.length === 0) return firstLine(s.block.body) || s.ln;
    if (s.k === "label") return s.body.ln;
    if (s.k === "do") return firstLine([s.body]) || s.ln;
    return s.ln;
  }
  return 0;
}

function sameSig(a: MethodDecl, b: MethodDecl) {
  return a.params.length === b.params.length && a.params.every((p, i) => p.type.n === b.params[i].type.n && p.type.dims === b.params[i].type.dims);
}

function visible(fr: Frame): [string, Slot][] {
  const chain: Scope[] = [];
  for (let s: Scope | null = fr.scope; s; s = s.parent) { chain.push(s); if (s === fr.root) break; }
  const out: [string, Slot][] = [];
  for (let i = chain.length - 1; i >= 0; i--) for (const [n, s] of chain[i].vars) if (s.vis && s.v !== undefined) {
    const k = out.findIndex((x) => x[0] === n);
    if (k >= 0) out.splice(k, 1);
    out.push([n, s]);
  }
  return out;
}

function isLocalIn(fr: Frame, n: string): boolean {
  for (let s: Scope | null = fr.scope; s; s = s.parent) { if (s.vars.has(n)) return true; if (s === fr.root) break; }
  return false;
}

export function defaultOf(t: TypeRef): any {
  if (t.dims > 0) return null;
  switch (t.n) {
    case "int": case "short": case "byte": return 0;
    case "long": return 0n;
    case "double": return new Dbl(0);
    case "float": return new Flt(0);
    case "char": return new Chr(0);
    case "boolean": return false;
  }
  return null;
}

function litVal(e: Expr): any {
  switch (e.ty) {
    case "double": return new Dbl(e.v);
    case "float": return new Flt(e.v);
    case "char": return new Chr(e.v.charCodeAt(0));
    default: return e.v;
  }
}

export function inferT(v: any): TypeRef | null {
  if (typeof v === "number") return T("int");
  if (typeof v === "bigint") return T("long");
  if (typeof v === "boolean") return T("boolean");
  if (v instanceof Dbl) return T("double");
  if (v instanceof Flt) return T("float");
  if (v instanceof Chr) return T("char");
  if (typeof v === "string") return T("String");
  return null;
}

function numOf(v: any): number | bigint | null {
  if (typeof v === "number" || typeof v === "bigint") return v;
  if (v instanceof Dbl || v instanceof Flt) return v.v;
  if (v instanceof Chr) return v.c;
  return null;
}
function toBig(v: any): bigint { const n = numOf(v); return typeof n === "bigint" ? n : BigInt(Math.trunc(n as number)); }
function promo(a: any, b: any): "I" | "J" | "F" | "D" | null {
  const k = (v: any) => typeof v === "number" || v instanceof Chr ? 1 : typeof v === "bigint" ? 2 : v instanceof Flt ? 3 : v instanceof Dbl ? 4 : 0;
  const x = k(a), y = k(b);
  if (!x || !y) return null;
  return (["", "I", "J", "F", "D"] as const)[Math.max(x, y)] as "I" | "J" | "F" | "D";
}

function quote(s: string) { return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\t/g, "\\t") + '"'; }
function cut(s: string, n: number) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
export function typeStr(t: TypeRef): string { return t.n + "[]".repeat(t.dims); }
function hex8(n: number) { return n.toString(16); }
function arrTypeCode(et: TypeRef): string {
  const codes: Record<string, string> = { int: "I", long: "J", double: "D", float: "F", char: "C", boolean: "Z", byte: "B", short: "S" };
  const pre = "[".repeat(et.dims + 1);
  return pre + (codes[et.n] || "L" + (et.n === "String" ? "java.lang.String" : et.n) + ";");
}
function isBuiltinObj(o: JObj) { return o.cls.builtin; }

export { jFormat, FormatError, strHash };
export type { FmtArg };
