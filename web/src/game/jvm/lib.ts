/* Pustaka standar Java untuk interpreter visualisasi: String, Math, pembungkus angka, koleksi (urutan HashMap
   sama dengan Java), stream, Optional, Comparator, Random (LCG Java), Scanner, dan kelas pengecualian bawaan. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { CompileError, type Expr, type ClassDecl, type TypeRef } from "./parse";
import { Dbl, Flt, Chr, RClass, JObj, JArr, LibObj, ClassRef, JFunc, JThrow, T, isNum } from "./values";
import { jDouble, jFloat, strHash, jFormat, FormatError, type FmtArg } from "./fmt";
import type { Interp } from "./interp";

type It = Interp;

/* ================= kelas bawaan (Object, pengecualian, Enum, Record) ================= */
const EXC: [string, string, string][] = [
  ["Throwable", "Object", "java.lang"], ["Exception", "Throwable", "java.lang"], ["Error", "Throwable", "java.lang"],
  ["RuntimeException", "Exception", "java.lang"], ["ArithmeticException", "RuntimeException", "java.lang"],
  ["IndexOutOfBoundsException", "RuntimeException", "java.lang"], ["ArrayIndexOutOfBoundsException", "IndexOutOfBoundsException", "java.lang"],
  ["StringIndexOutOfBoundsException", "IndexOutOfBoundsException", "java.lang"], ["NullPointerException", "RuntimeException", "java.lang"],
  ["IllegalArgumentException", "RuntimeException", "java.lang"], ["NumberFormatException", "IllegalArgumentException", "java.lang"],
  ["IllegalStateException", "RuntimeException", "java.lang"], ["ClassCastException", "RuntimeException", "java.lang"],
  ["UnsupportedOperationException", "RuntimeException", "java.lang"], ["NegativeArraySizeException", "RuntimeException", "java.lang"],
  ["ArrayStoreException", "RuntimeException", "java.lang"], ["CloneNotSupportedException", "Exception", "java.lang"],
  ["InterruptedException", "Exception", "java.lang"], ["IllegalThreadStateException", "IllegalArgumentException", "java.lang"],
  ["MatchException", "RuntimeException", "java.lang"], ["SecurityException", "RuntimeException", "java.lang"],
  ["StackOverflowError", "Error", "java.lang"], ["OutOfMemoryError", "Error", "java.lang"], ["AssertionError", "Error", "java.lang"], ["AbstractMethodError", "Error", "java.lang"],
  ["ConcurrentModificationException", "RuntimeException", "java.util"], ["NoSuchElementException", "RuntimeException", "java.util"],
  ["InputMismatchException", "NoSuchElementException", "java.util"], ["EmptyStackException", "RuntimeException", "java.util"],
  ["IllegalFormatException", "IllegalArgumentException", "java.util"], ["IllegalFormatConversionException", "IllegalFormatException", "java.util"],
  ["MissingFormatArgumentException", "IllegalFormatException", "java.util"], ["UnknownFormatConversionException", "IllegalFormatException", "java.util"],
  ["IOException", "Exception", "java.io"], ["FileNotFoundException", "IOException", "java.io"], ["UncheckedIOException", "RuntimeException", "java.io"],
  ["NoSuchFileException", "IOException", "java.nio.file"], ["DateTimeException", "RuntimeException", "java.time"],
  ["UnsupportedTemporalTypeException", "DateTimeException", "java.time.temporal"], ["DateTimeParseException", "DateTimeException", "java.time.format"],
  ["ExecutionException", "Exception", "java.util.concurrent"], ["TimeoutException", "Exception", "java.util.concurrent"],
];

export function builtins(it: It) {
  const classes = new Map<string, RClass>();
  const mk = (n: string, kind: RClass["kind"] = "class", pkg = "java.lang") => { const c = new RClass(n, kind, null); c.builtin = true; c.pkg = pkg; c.inited = 1; classes.set(n, c); return c; };
  const Object_ = mk("Object");
  for (const [n, s, p] of EXC) { const c = mk(n, "class", p); c.sup = classes.get(s)!; }
  const Enum = mk("Enum"); Enum.sup = Object_;
  const Record = mk("Record"); Record.sup = Object_;
  for (const n of ["Runnable", "Comparable", "Iterable", "AutoCloseable", "Closeable", "Cloneable", "Serializable"]) { const c = mk(n, "interface"); c.isAbstract = true; }
  for (const n of ["Function", "BiFunction", "Supplier", "Consumer", "BiConsumer", "Predicate", "BiPredicate", "UnaryOperator", "BinaryOperator", "Comparator", "Callable", "IntBinaryOperator", "IntUnaryOperator", "IntPredicate", "IntFunction", "ToIntFunction", "ToDoubleFunction", "IntConsumer"]) { const c = mk(n, "interface", "java.util.function"); c.isAbstract = true; }
  const Throwable = classes.get("Throwable")!;

  const ctorBuiltin = (o: JObj, c: RClass, args: any[]) => {
    if (c.isSub(Throwable)) {
      let msg: any = null, cause: any = null;
      if (args.length === 1 && args[0] instanceof JObj && args[0].cls.isSub(Throwable)) { cause = args[0]; msg = it.jstr(cause); }
      else if (args.length >= 1) { msg = args[0] === null ? null : it.jstr(args[0]); if (args.length >= 2) cause = args[1]; }
      o.f.message = msg;
      o.f.cause = cause;
    }
  };

  const objMethod = (o: JObj, name: string, args: any[], node: Expr | null, _sup = false): any => {
    const c = o.cls;
    if (c.isSub(Throwable)) {
      switch (name) {
        case "getMessage": case "getLocalizedMessage": return o.f.message ?? null;
        case "getCause": return o.f.cause ?? null;
        case "toString": { const m = o.f.message; return c.fqn() + (m != null ? ": " + m : ""); }
        case "printStackTrace": return undefined;
        case "getStackTrace": return new JArr(T("StackTraceElement"), []);
        case "addSuppressed": case "fillInStackTrace": case "initCause": if (name === "initCause") o.f.cause = args[0]; return o;
        case "getSuppressed": return new JArr(T("Throwable"), []);
      }
    }
    if (c.kind === "enum" || (c.sup && c.sup.kind === "enum")) {
      const ec = c.kind === "enum" ? c : c.sup!;
      switch (name) {
        case "name": case "toString": return o.enumName;
        case "ordinal": return o.ordinal;
        case "compareTo": return o.ordinal! - (args[0] as JObj).ordinal!;
        case "getDeclaringClass": return new ClassRef(ec, null);
        case "equals": return o === args[0];
        case "hashCode": return it.idHash(o);
      }
    }
    if (c.kind === "record") {
      const comps = c.decl!.comps!;
      switch (name) {
        case "toString": return c.name + "[" + comps.map((p) => p.name + "=" + it.jstr(o.f[p.name])).join(", ") + "]";
        case "equals": { const b = args[0]; return b instanceof JObj && b.cls === c && comps.every((p) => equalsV(it, o.f[p.name], b.f[p.name])); }
        case "hashCode": { let h = 0; for (const p of comps) h = (Math.imul(31, h) + hashOf(it, o.f[p.name])) | 0; return h; }
      }
    }
    switch (name) {
      case "toString": return c.bin + "@" + it.idHash(o).toString(16);
      case "equals": return o === args[0];
      case "hashCode": return it.idHash(o);
      case "getClass": return new ClassRef(c, null);
      case "compareTo": throw it.mkThrow("ClassCastException", `class ${c.fqn()} cannot be cast to class java.lang.Comparable`);
      case "clone": { const k = new JObj(c); Object.assign(k.f, o.f); Object.assign(k.ft, o.ft); return k; }
      case "wait": case "notify": case "notifyAll": return undefined;
    }
    const lc = node && node.ln;
    throw new CompileError(lc || it.curFrame().ln, `cannot find symbol\n  symbol:   method ${name}()\n  location: class ${c.name}`);
  };
  const hasObjMethod = (o: JObj, name: string) => ["toString", "equals", "hashCode", "getClass", "clone", "name", "ordinal", "compareTo", "getMessage", "getLocalizedMessage", "getCause", "printStackTrace", "getStackTrace", "addSuppressed", "getSuppressed", "initCause", "getDeclaringClass", "wait", "notify", "notifyAll"].includes(name) || (o.cls.kind === "record");

  const enumStatic = (c: RClass, name: string, args: any[], node: Expr) => {
    it.initClass(c);
    if (name === "values") return new JArr(T(c.name), c.enumConsts.slice());
    if (name === "valueOf") {
      const s = args[0];
      if (s === null) it.throwJ("NullPointerException", "Name is null");
      const k = c.enumConsts.find((x) => x.enumName === s);
      if (!k) it.throwJ("IllegalArgumentException", `No enum constant ${c.bin.replace(/\$/g, ".")}.${s}`);
      return k;
    }
    throw new CompileError(node.ln, `cannot find symbol\n  symbol:   method ${name}`);
  };

  return { classes, Object: Object_, Throwable, RuntimeException: classes.get("RuntimeException")!, ctorBuiltin, objMethod, hasObjMethod, enumStatic };
}

/* ================= pemeriksaan statis sederhana (pesan seperti javac) ================= */
export function check(it: It, decls: ClassDecl[]) {
  const all: ClassDecl[] = [];
  const walk = (d: ClassDecl) => { all.push(d); d.inner.forEach(walk); };
  decls.forEach(walk);
  for (const d of all) {
    if (d.kind !== "class" || d.mods.has("abstract")) continue;
    const c = findCls(it, d);
    if (!c) continue;
    const abstracts = new Map<string, RClass>();
    const concrete = new Set<string>();
    const seen = new Set<RClass>();
    const visit = (k: RClass | null) => {
      if (!k || seen.has(k) || k.builtin) return;
      seen.add(k);
      for (const [n, ms] of k.methods) for (const m of ms) {
        const key = n + "/" + m.params.length;
        if (m.body) concrete.add(key);
        else if (!abstracts.has(key) && !concrete.has(key)) abstracts.set(key, k);
      }
      visit(k.sup);
      k.ifaces.forEach(visit);
    };
    visit(c);
    for (const [key, owner] of abstracts) {
      if (concrete.has(key)) continue;
      const n = key.split("/")[0];
      throw new CompileError(d.ln, `${d.name} is not abstract and does not override abstract method ${n}(${(owner.methods.get(n) || [])[0]?.params.map((p) => p.type.n + "[]".repeat(p.type.dims)).join(",") ?? ""}) in ${owner.name}`);
    }
  }
  // variabel final yang diubah
  for (const d of all) {
    const finals = new Set(d.fields.filter((f) => f.mods.has("final")).map((f) => f.name));
    for (const m of d.methods) {
      if (!m.body) continue;
      const localFinal = new Set<string>();
      scanStmt(m.body, (s: any) => {
        if (s.k === "local" && s.final) for (const x of s.decls) if (x.init) localFinal.add(x.name);
      }, (e: any) => {
        if (e.k === "asg" || e.k === "inc") {
          const t = e.k === "asg" ? e.t : e.e;
          if (t.k === "name" && localFinal.has(t.n)) throw new CompileError(e.ln, `cannot assign a value to final variable ${t.n}`);
          const initd = (n: string) => d.fields.some((f) => f.name === n && f.init);
          if ((!m.ctor || initd(t.n)) && ((t.k === "name" && finals.has(t.n)) || (t.k === "fld" && t.o.k === "this" && finals.has(t.n)))) throw new CompileError(e.ln, `cannot assign a value to final variable ${t.n}`);
        }
        if (e.k === "call" && !e.o && e.n === "System") void 0;
      });
    }
  }
}

function findCls(it: It, d: ClassDecl): RClass | null {
  const path: ClassDecl[] = [];
  for (let k: ClassDecl | null | undefined = d; k; k = k.outer) path.unshift(k);
  let c = it.top.get(path[0].name) || null;
  for (let i = 1; c && i < path.length; i++) c = c.inner.get(path[i].name) || null;
  return c;
}

function scanStmt(s: any, fs: (s: any) => void, fe: (e: any) => void) {
  if (!s || typeof s !== "object") return;
  if (Array.isArray(s)) { s.forEach((x) => scanStmt(x, fs, fe)); return; }
  if (s.k === "lclass" || s.k === "lam") { if (s.k === "lam") scanStmt(s.body, fs, fe); return; }
  if (typeof s.k === "string") { fs(s); fe(s); }
  for (const k of Object.keys(s)) {
    if (k === "type" || k === "et" || k.startsWith("$")) continue;
    const v = s[k];
    if (v && typeof v === "object" && !(k === "body" && s.k === "new")) scanStmt(v, fs, fe);
  }
}

/* ================= util nilai ================= */
export function hashOf(it: It, v: any): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "string") return strHash(v);
  if (typeof v === "number") return v | 0;
  if (typeof v === "bigint") return Number(BigInt.asIntN(32, v ^ (BigInt.asUintN(64, v) >> 32n)));
  if (typeof v === "boolean") return v ? 1231 : 1237;
  if (v instanceof Chr) return v.c;
  if (v instanceof Dbl) { if (v.v === 0 && !Object.is(v.v, -0)) return 0; const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, Number.isNaN(v.v) ? NaN : v.v); return (b.getInt32(0) ^ b.getInt32(4)) | 0; }
  if (v instanceof Flt) { const b = new DataView(new ArrayBuffer(4)); b.setFloat32(0, v.v); return b.getInt32(0); }
  if (v instanceof JObj) return it.callVirtual(v, "hashCode", [], null) | 0;
  if (v instanceof JList) { let h = 1; for (const x of v.a) h = (Math.imul(31, h) + hashOf(it, x)) | 0; return h; }
  if (v instanceof JSet) { let h = 0; for (const e of v.m.ordered()) h = (h + hashOf(it, e.k)) | 0; return h; }
  if (v instanceof JMap) { let h = 0; for (const e of v.ordered()) h = (h + (hashOf(it, e.k) ^ hashOf(it, e.v))) | 0; return h; }
  if (v instanceof LibObj || v instanceof JArr || v instanceof JFunc) return it.idHash(v);
  return 0;
}

export function equalsV(it: It, a: any, b: any): boolean {
  if (a === b && !(a instanceof Dbl)) return true;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (typeof a === "string" || typeof b === "string") return a === b;
  if (isNum(a) || isNum(b)) {
    if (!isNum(a) || !isNum(b)) return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b) && typeof a !== typeof b) return false;
    if (typeof a === "number" || typeof a === "bigint") return a === b;
    if (a instanceof Chr) return a.c === b.c;
    return Object.is(a.v, b.v) || (a.v === b.v && a.v !== 0) || (a.v === 0 && b.v === 0 && Object.is(a.v, b.v));
  }
  if (typeof a === "boolean") return a === b;
  return it.equalsVal(a, b);
}

export function compareV(it: It, a: any, b: any, cmp?: any): number {
  if (cmp && cmp !== null) return toIntR(it, it.callFn(cmp, [a, b], "compare"));
  if (a === null || b === null) it.throwJ("NullPointerException", null);
  if (typeof a === "string" && typeof b === "string") return strCompare(a, b);
  if (isNum(a) && isNum(b)) { const x = numV(a), y = numV(b); return x < y ? -1 : x > y ? 1 : 0; }
  if (typeof a === "boolean") return a === b ? 0 : a ? 1 : -1;
  if (a instanceof JObj) {
    if (a.enumName !== undefined && b instanceof JObj) return a.ordinal! - b.ordinal!;
    return toIntR(it, it.callVirtual(a, "compareTo", [b], null));
  }
  if (a instanceof JOpt) return 0;
  it.throwJ("ClassCastException", `class ${it.className(a, true)} cannot be cast to class java.lang.Comparable`);
}
function toIntR(it: It, v: any): number { if (typeof v === "number") return v; if (v instanceof Chr) return v.c; if (v === null) it.throwJ("NullPointerException", null); return Number(v.v ?? v); }
function numV(v: any): number { return typeof v === "number" ? v : typeof v === "bigint" ? Number(v) : v instanceof Chr ? v.c : v.v; }
export function strCompare(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) { const d = a.charCodeAt(i) - b.charCodeAt(i); if (d) return d; }
  return a.length - b.length;
}

function cf(it: It, f: any) {
  return (...a: any[]) => it.callFn(f, a);
}

/* ================= kelas koleksi ================= */
export class JList extends LibObj {
  mod = 0;
  constructor(public jname: string, public a: any[] = [], public fixed: "" | "imm" | "size" = "") { super(); }
}

interface Ent { k: any; v: any; h: number; seq: number }
export class JMap extends LibObj {
  ents: Ent[] = [];
  seq = 0; cap = 16; mod = 0;
  cmp: any = null;
  imm = false;
  constructor(public jname: string, public mode: "hash" | "linked" | "tree" | "imm") { super(); }
  find(it: It, k: any): Ent | undefined {
    if (this.mode === "tree") {
      const i = this.bs(it, k);
      return i >= 0 ? this.ents[i] : undefined;
    }
    const h = hashOf(it, k);
    return this.ents.find((e) => e.h === h && equalsV(it, e.k, k));
  }
  bs(it: It, k: any): number {
    let lo = 0, hi = this.ents.length - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      const c = compareV(it, this.ents[m].k, k, this.cmp);
      if (c < 0) lo = m + 1; else if (c > 0) hi = m - 1; else return m;
    }
    return -(lo + 1);
  }
  put(it: It, k: any, v: any): any {
    if (this.imm) it.throwJ("UnsupportedOperationException", null);
    if (this.mode === "tree") {
      if (k === null && !this.cmp) it.throwJ("NullPointerException", null);
      if (this.ents.length === 0) compareV(it, k, k, this.cmp);
      const i = this.bs(it, k);
      if (i >= 0) { const old = this.ents[i].v; this.ents[i].v = v; return old; }
      this.ents.splice(-(i + 1), 0, { k, v, h: 0, seq: this.seq++ });
      this.mod++;
      return null;
    }
    const e = this.find(it, k);
    if (e) { const old = e.v; e.v = v; return old; }
    this.ents.push({ k, v, h: hashOf(it, k), seq: this.seq++ });
    this.mod++;
    if (this.ents.length > this.cap * 0.75) this.cap *= 2;
    return null;
  }
  remove(it: It, k: any): Ent | undefined {
    if (this.imm) it.throwJ("UnsupportedOperationException", null);
    const e = this.find(it, k);
    if (e) { this.ents.splice(this.ents.indexOf(e), 1); this.mod++; }
    return e;
  }
  ordered(): Ent[] {
    if (this.mode === "hash") {
      const m = this.cap - 1;
      return this.ents.slice().sort((a, b) => ((a.h ^ (a.h >>> 16)) & m) - ((b.h ^ (b.h >>> 16)) & m) || a.seq - b.seq);
    }
    return this.ents;
  }
}
export class JSet extends LibObj {
  m: JMap;
  constructor(public jname: string, mode: JMap["mode"]) { super(); this.m = new JMap(jname, mode); }
  add(it: It, v: any): boolean { if (this.m.find(it, v)) return false; this.m.put(it, v, true); return true; }
  keys(): any[] { return this.m.ordered().map((e) => e.k); }
}
export class JDeque extends LibObj {
  constructor(public jname: string, public a: any[] = []) { super(); }
}
export class JPQ extends LibObj {
  jname = "PriorityQueue";
  a: any[] = [];
  constructor(public cmp: any) { super(); }
}
export class JSB extends LibObj { jname = "StringBuilder"; constructor(public s = "") { super(); } }
export class JOpt extends LibObj { constructor(public jname: string, public v: any, public present: boolean) { super(); } }
export class JIter extends LibObj {
  jname = "Iterator";
  constructor(public hasNext: () => boolean, public next: () => any, public remove: () => void = () => { throw new Error("x"); }) { super(); }
}
export class JEntry extends LibObj { jname = "Entry"; constructor(public e: Ent, public owner: JMap | null) { super(); } }
export class JOut extends LibObj { constructor(public jname: string, public err: boolean) { super(); } }
export class JRandom extends LibObj {
  jname = "Random";
  seed: bigint;
  haveG = false; nextG = 0;
  constructor(seed: bigint) { super(); this.seed = (seed ^ 0x5DEECE66Dn) & ((1n << 48n) - 1n); }
  next(bits: number): number {
    this.seed = (this.seed * 0x5DEECE66Dn + 0xBn) & ((1n << 48n) - 1n);
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }
  nextInt(bound?: number): number {
    if (bound === undefined) return this.next(32);
    let r = this.next(31);
    const m = bound - 1;
    if ((bound & m) === 0) return Number((BigInt(bound) * BigInt(r)) >> 31n);
    for (let u = r; u - (r = u % bound) + m < 0 || u - r + m > 2147483647; u = this.next(31));
    return r;
  }
  nextDouble(): number { return (this.next(26) * 134217728 + this.next(27)) * 2 ** -53; }
  nextLong(): bigint { return BigInt.asIntN(64, (BigInt(this.next(32)) << 32n) + BigInt(this.next(32))); }
  nextBoolean(): boolean { return this.next(1) !== 0; }
}
export class JScanner extends LibObj { jname = "Scanner"; closed = false; constructor(public src: string | null = null, public pos = 0) { super(); } }
export class JAtomic extends LibObj { constructor(public jname: string, public v: any) { super(); } }
export class JThread extends LibObj {
  jname = "Thread"; started = false; done = false; name: string;
  constructor(public target: any, name: string) { super(); this.name = name; }
}
export class JExec extends LibObj { jname = "ExecutorService"; shut = false; }
export class JFuture extends LibObj { jname = "Future"; constructor(public v: any, public err: JThrow | null = null) { super(); } }
export class JMisc extends LibObj { constructor(public jname: string, public data: any = null) { super(); } }

/* ---------- stream (malas, berbasis generator agar urutan efek sama dengan Java) ---------- */
export class JStream extends LibObj {
  jname = "ReferencePipeline";
  used = false;
  constructor(public kind: "obj" | "int" | "long" | "double", public src: () => Iterator<any>) { super(); }
}
const IntStreamName: Record<string, string> = { obj: "ReferencePipeline", int: "IntPipeline", long: "LongPipeline", double: "DoublePipeline" };

export class JCollector extends LibObj { jname = "Collector"; constructor(public f: (xs: any[]) => any) { super(); } }

/* ================= nama & tampilan ================= */
export function simpleName(v: LibObj): string {
  if (v instanceof JList) return v.jname === "ImmutableList" || v.jname === "ArraysList" ? "List" : v.jname;
  if (v instanceof JMap) return v.mode === "imm" ? "Map" : v.jname;
  if (v instanceof JSet) return v.jname === "ImmutableSet" ? "Set" : v.jname;
  if (v instanceof JStream) return IntStreamName[v.kind];
  return v.jname;
}
export function fqName(v: LibObj): string {
  const n = simpleName(v);
  const util = ["ArrayList", "LinkedList", "HashMap", "TreeMap", "LinkedHashMap", "HashSet", "TreeSet", "LinkedHashSet", "ArrayDeque", "Stack", "PriorityQueue", "Optional", "Random", "Scanner"];
  if (util.includes(n)) return "java.util." + n;
  if (n === "StringBuilder") return "java.lang.StringBuilder";
  return "java.util." + n;
}

export function itemsOf(v: LibObj): any[] | null {
  if (v instanceof JList) return v.a;
  if (v instanceof JSet) return v.keys();
  if (v instanceof JDeque) return v.jname === "Stack" ? v.a : v.a;
  if (v instanceof JPQ) return v.a;
  return null;
}
export function pairsOf(v: LibObj): [any, any][] | null {
  if (v instanceof JMap) return v.ordered().map((e) => [e.k, e.v]);
  return null;
}

export function toStr(it: It, v: LibObj): string {
  const s = (x: any, self: any) => (x === self ? "(this Collection)" : it.jstr(x));
  if (v instanceof JList || v instanceof JDeque || v instanceof JPQ) return "[" + (v.a as any[]).map((x) => s(x, v)).join(", ") + "]";
  if (v instanceof JSet) return "[" + v.keys().map((x) => s(x, v)).join(", ") + "]";
  if (v instanceof JMap) return "{" + v.ordered().map((e) => (e.k === v ? "(this Map)" : it.jstr(e.k)) + "=" + (e.v === v ? "(this Map)" : it.jstr(e.v))).join(", ") + "}";
  if (v instanceof JSB) return v.s;
  if (v instanceof JOpt) {
    if (!v.present) return v.jname + ".empty";
    return v.jname + "[" + it.jstr(v.v) + "]";
  }
  if (v instanceof JEntry) return it.jstr(v.e.k) + "=" + it.jstr(v.e.v);
  if (v instanceof JAtomic) return it.jstr(v.v);
  if (v instanceof JThread) return `Thread[#${v.id || 21},${v.name},5,main]`;
  if (v instanceof JMisc) {
    if (v.jname === "LocalDate") { const d: Date = v.data; return `${String(d.getUTCFullYear()).padStart(4, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`; }
    if (v.jname === "DayOfWeek" || v.jname === "Month" || v.jname === "TimeUnit") return v.data;
    if (v.jname === "Duration") return "PT" + v.data + "S";
  }
  return fqName(v) + "@" + it.idHash(v).toString(16);
}

export function libEquals(it: It, a: LibObj, b: any): boolean {
  if (a === b) return true;
  if (a instanceof JList && b instanceof JList) return a.a.length === b.a.length && a.a.every((x, i) => equalsV(it, x, b.a[i]));
  if (a instanceof JSet && b instanceof JSet) { const ka = a.keys(); return ka.length === b.keys().length && ka.every((x) => !!b.m.find(it, x)); }
  if (a instanceof JMap && b instanceof JMap) return a.ents.length === b.ents.length && a.ents.every((e) => { const f = b.find(it, e.k); return !!f && equalsV(it, e.v, f.v); });
  if (a instanceof JOpt && b instanceof JOpt) return a.present === b.present && (!a.present || equalsV(it, a.v, b.v));
  if (a instanceof JEntry && b instanceof JEntry) return equalsV(it, a.e.k, b.e.k) && equalsV(it, a.e.v, b.e.v);
  return false;
}

/* ================= tipe pustaka untuk instanceof & overload ================= */
const isList = (v: any) => v instanceof JList;
export const LIBTYPES: Record<string, (v: any) => boolean> = {
  List: isList, ArrayList: (v) => v instanceof JList && v.jname === "ArrayList", LinkedList: (v) => v instanceof JList && v.jname === "LinkedList",
  Collection: (v) => v instanceof JList || v instanceof JSet || v instanceof JDeque || v instanceof JPQ,
  Iterable: (v) => v instanceof JList || v instanceof JSet || v instanceof JDeque || v instanceof JPQ,
  Map: (v) => v instanceof JMap, HashMap: (v) => v instanceof JMap && v.mode !== "tree", TreeMap: (v) => v instanceof JMap && v.mode === "tree", LinkedHashMap: (v) => v instanceof JMap && v.mode === "linked",
  Set: (v) => v instanceof JSet, HashSet: (v) => v instanceof JSet, TreeSet: (v) => v instanceof JSet && v.jname === "TreeSet",
  Queue: (v) => v instanceof JDeque || v instanceof JPQ || (v instanceof JList && v.jname === "LinkedList"), Deque: (v) => v instanceof JDeque || (v instanceof JList && v.jname === "LinkedList"),
  ArrayDeque: (v) => v instanceof JDeque, Stack: (v) => v instanceof JDeque && v.jname === "Stack", PriorityQueue: (v) => v instanceof JPQ,
  StringBuilder: (v) => v instanceof JSB, Optional: (v) => v instanceof JOpt, Random: (v) => v instanceof JRandom, Scanner: (v) => v instanceof JScanner,
  Runnable: (v) => v instanceof JFunc, Function: (v) => v instanceof JFunc, BiFunction: (v) => v instanceof JFunc, Supplier: (v) => v instanceof JFunc,
  Consumer: (v) => v instanceof JFunc, BiConsumer: (v) => v instanceof JFunc, Predicate: (v) => v instanceof JFunc, BiPredicate: (v) => v instanceof JFunc,
  UnaryOperator: (v) => v instanceof JFunc, BinaryOperator: (v) => v instanceof JFunc, Comparator: (v) => v instanceof JFunc || v instanceof JObj, Callable: (v) => v instanceof JFunc,
  IntBinaryOperator: (v) => v instanceof JFunc, IntUnaryOperator: (v) => v instanceof JFunc, IntPredicate: (v) => v instanceof JFunc, ToIntFunction: (v) => v instanceof JFunc,
  Stream: (v) => v instanceof JStream, IntStream: (v) => v instanceof JStream, Thread: (v) => v instanceof JThread, Iterator: (v) => v instanceof JIter,
};

const LIBCLASSES = new Set(["Math", "Integer", "Long", "Double", "Float", "Short", "Byte", "Character", "Boolean", "String", "System", "Arrays", "Collections", "List", "Set", "Map", "Objects", "Thread",
  "Stream", "IntStream", "LongStream", "DoubleStream", "Collectors", "Comparator", "Optional", "Function", "UnaryOperator", "Executors", "TimeUnit", "ThreadLocalRandom", "LocalDate", "ChronoUnit", "Duration", "Instant",
  "Character", "StringBuilder", "Entry", "BinaryOperator", "Predicate", "CompletableFuture", "Files", "Path", "Paths", "DayOfWeek", "Month", "Pattern", "IO", "Runtime", "StrictMath", "Number", "Object", "OptionalInt", "OptionalDouble"]);
export function isLibClass(n: string) { return LIBCLASSES.has(n); }

export function libInterface(n: string): ((it: It) => RClass) | null {
  const known = ["Runnable", "Comparable", "Comparator", "Function", "Supplier", "Consumer", "Predicate", "Callable", "Iterable", "AutoCloseable", "BiFunction", "UnaryOperator", "BinaryOperator"];
  if (!known.includes(n)) return null;
  return (it: It) => it.B.classes.get(n)!;
}

export function staticField(it: It, cls: string, n: string, e: Expr): any {
  switch (cls + "." + n) {
    case "System.out": return OUT;
    case "System.err": return ERR;
    case "System.in": return new JMisc("InputStream");
    case "Math.PI": case "StrictMath.PI": return new Dbl(Math.PI);
    case "Math.E": return new Dbl(Math.E);
    case "Integer.MAX_VALUE": return 2147483647;
    case "Integer.MIN_VALUE": return -2147483648;
    case "Long.MAX_VALUE": return 9223372036854775807n;
    case "Long.MIN_VALUE": return -9223372036854775808n;
    case "Double.MAX_VALUE": return new Dbl(Number.MAX_VALUE);
    case "Double.MIN_VALUE": return new Dbl(Number.MIN_VALUE);
    case "Double.POSITIVE_INFINITY": return new Dbl(Infinity);
    case "Double.NEGATIVE_INFINITY": return new Dbl(-Infinity);
    case "Double.NaN": return new Dbl(NaN);
    case "Float.MAX_VALUE": return new Flt(3.4028234663852886e38);
    case "Short.MAX_VALUE": return 32767;
    case "Short.MIN_VALUE": return -32768;
    case "Byte.MAX_VALUE": return 127;
    case "Byte.MIN_VALUE": return -128;
    case "Character.MAX_VALUE": return new Chr(0xffff);
    case "Character.MIN_VALUE": return new Chr(0);
    case "Boolean.TRUE": return true;
    case "Boolean.FALSE": return false;
    case "String.CASE_INSENSITIVE_ORDER": return new JFunc(2, ([a, b]) => strCompare(a.toLowerCase(), b.toLowerCase()));
    case "TimeUnit.SECONDS": case "TimeUnit.MILLISECONDS": case "TimeUnit.MINUTES": return new JMisc("TimeUnit", n);
    case "ChronoUnit.DAYS": case "ChronoUnit.MONTHS": case "ChronoUnit.YEARS": return new JMisc("ChronoUnit", n);
  }
  if (cls === "DayOfWeek" || cls === "Month") return new JMisc(cls, n);
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   variable ${n}\n  location: class ${cls}`);
}
const OUT = new JOut("PrintStream", false);
const ERR = new JOut("PrintStream", true);

/* ================= iterator ================= */
export function iterator(it: It, v: any, node: Expr | null): { hasNext: () => boolean; next: () => any } {
  if (v instanceof JList) {
    let cur = 0;
    const exp = { mod: v.mod };
    return {
      hasNext: () => cur !== v.a.length,
      next: () => {
        if (v.mod !== exp.mod) it.throwJ("ConcurrentModificationException", null);
        if (cur >= v.a.length) it.throwJ("NoSuchElementException", null);
        return v.a[cur++];
      },
    };
  }
  if (v instanceof JSet || v instanceof JMap) {
    const m = v instanceof JSet ? v.m : v;
    const snap = m.ordered().slice();
    let i = 0;
    const exp = m.mod;
    return { hasNext: () => i < snap.length, next: () => { if (m.mod !== exp) it.throwJ("ConcurrentModificationException", null); if (i >= snap.length) it.throwJ("NoSuchElementException", null); const e = snap[i++]; return v instanceof JSet ? e.k : new JEntry(e, m); } };
  }
  if (v instanceof JDeque) {
    const src = v.jname === "Stack" ? v.a : v.a;
    let i = 0;
    return { hasNext: () => i < src.length, next: () => src[i++] };
  }
  if (v instanceof JPQ) { let i = 0; return { hasNext: () => i < v.a.length, next: () => v.a[i++] }; }
  if (v instanceof JIter) return { hasNext: () => v.hasNext(), next: () => v.next() };
  if (v instanceof JStream) { const g = v.src(); let nx = g.next(); return { hasNext: () => !nx.done, next: () => { const r = nx.value; nx = g.next(); return r; } }; }
  if (v instanceof JArr) { let i = 0; return { hasNext: () => i < v.a.length, next: () => v.a[i++] }; }
  if (v instanceof JObj) {
    const itr = it.callVirtual(v, "iterator", [], null);
    return { hasNext: () => !!it.callMethod(itr, "hasNext", [], null), next: () => it.callMethod(itr, "next", [], null) };
  }
  throw new CompileError(node ? node.ln : 0, "for-each not applicable to expression type");
}

function toArr(it: It, v: any): any[] {
  if (v instanceof JArr) return v.a;
  const r: any[] = [];
  const i = iterator(it, v, null);
  while (i.hasNext()) r.push(i.next());
  return r;
}

/* ================= deskripsi untuk pesan NPE ================= */
export function npeDesc(it: It, e: Expr): string {
  const recvT = staticTypeOf(it, e.o);
  const argT = e.args.map((a: Expr) => argTypeName(it, a)).join(", ");
  return `${recvT}.${e.n}(${argT})`;
}
function argTypeName(it: It, a: Expr): string {
  try {
    if (a.k === "lit") return a.ty === "String" ? "String" : a.ty === "null" ? "Object" : a.ty;
    if (a.k === "name") { const s = it.curFrame().scope.find(a.n); if (s && s.t) return s.t.n === "String" ? "String" : s.t.n; }
  } catch { /* abaikan */ }
  return "Object";
}
function staticTypeOf(it: It, e: Expr): string {
  const fq = (n: string, args?: TypeRef[]) => {
    void args;
    if (["String", "Integer", "Long", "Double", "Boolean", "Character", "Object", "StringBuilder"].includes(n)) return n === "String" ? "String" : "java.lang." + n;
    if (["List", "Map", "Set", "ArrayList", "HashMap", "Iterator", "Optional", "Collection", "Deque", "Queue"].includes(n)) return "java.util." + n;
    const rc = it.resolveType(n, { cls: it.curFrame().cls, scope: it.curFrame().scope });
    return rc ? rc.bin : n;
  };
  if (e.k === "name") {
    const s = it.curFrame().scope.find(e.n);
    if (s && s.t) return fq(s.t.n);
    const f = it.fieldSlot(e.n, it.curFrame());
    if (f && f.t) return fq(f.t.n);
  }
  if (e.k === "fld") {
    try {
      const o = it.eval(e.o);
      if (o instanceof JObj && o.ft[e.n]) return fq(o.ft[e.n].n);
    } catch { /* abaikan */ }
  }
  if (e.k === "idx") {
    try { const a = it.eval(e.a); if (a instanceof JArr) return fq(a.et.n); } catch { /* abaikan */ }
  }
  if (e.k === "call") return "Object";
  return "Object";
}
export function methodDesc(it: It, e: Expr): string {
  let recv = "Object";
  try {
    const o = e.o ? it.eval(e.o) : null;
    if (o instanceof JMap) recv = "java.util.Map";
    else if (o instanceof JList) recv = "java.util.List";
    else if (o instanceof JObj) recv = o.cls.bin;
    else if (typeof o === "string") recv = "String";
    else if (o === null && e.o) recv = staticTypeOf(it, e.o);
  } catch { /* abaikan */ }
  const params: Record<string, string> = { get: "Object", remove: "Object", getOrDefault: "Object, Object" };
  const p = recv.startsWith("java.util") ? params[e.n] ?? e.args.map(() => "Object").join(", ") : e.args.map((a: Expr) => argTypeName(it, a)).join(", ");
  return `${recv}.${e.n}(${p})`;
}

/* ================= format argumen printf ================= */
function fmtArgs(it: It, args: any[]): FmtArg[] {
  return args.map((v) => {
    if (v === null) return { kind: "null", v, s: "null", jtype: "null" };
    if (typeof v === "number") return { kind: "int", v, s: String(v), jtype: "java.lang.Integer" };
    if (typeof v === "bigint") return { kind: "long", v, s: v.toString(), jtype: "java.lang.Long" };
    if (v instanceof Dbl) return { kind: "double", v: v.v, s: jDouble(v.v), jtype: "java.lang.Double" };
    if (v instanceof Flt) return { kind: "float", v: v.v, s: jFloat(v.v), jtype: "java.lang.Float" };
    if (v instanceof Chr) return { kind: "char", v: v.c, s: String.fromCharCode(v.c), jtype: "java.lang.Character" };
    if (typeof v === "boolean") return { kind: "bool", v, s: String(v), jtype: "java.lang.Boolean" };
    if (typeof v === "string") return { kind: "str", v, s: v, jtype: "java.lang.String" };
    return { kind: "obj", v: hashOf(it, v), s: it.jstr(v), jtype: it.className(v, true) };
  });
}
export function format(it: It, f: string, args: any[]): string {
  if (f === null) it.throwJ("NullPointerException", null);
  const flat = args.length === 1 && args[0] instanceof JArr && !["int", "double", "long", "char", "boolean"].includes(args[0].et.n) && args[0].et.dims === 0 ? args[0].a : args;
  try { return jFormat(f, fmtArgs(it, flat)); } catch (e) {
    if (e instanceof FormatError) {
      const partial = e.partial;
      try { it.throwJ(e.jname, e.message); } catch (x: any) { if (x instanceof JThrow) x.partial = partial; throw x; }
    }
    throw e;
  }
}

/* ================= String ================= */
function sioobe(it: It, msg: string): never { it.throwJ("StringIndexOutOfBoundsException", msg); }
function jre(src: string, flags = ""): RegExp {
  let s = src.replace(/\\p\{Alpha\}/g, "[A-Za-z]").replace(/\\p\{Punct\}/g, "[!-\\/:-@\\[-`{-~]").replace(/\\p\{Upper\}/g, "[A-Z]").replace(/\\p\{Lower\}/g, "[a-z]").replace(/\\p\{Digit\}/g, "[0-9]").replace(/\\p\{Alnum\}/g, "[A-Za-z0-9]").replace(/\\p\{L\}/g, "\\p{L}");
  s = s.replace(/\(\?i\)/g, () => { flags += "i"; return ""; });
  return new RegExp(s, flags + "u");
}
export function split(s: string, regex: string, limit = 0): string[] {
  const out: string[] = [];
  const re = jre(regex, "g");
  let idx = 0;
  let m: RegExpExecArray | null;
  if (s.length === 0) return [""];
  while ((m = re.exec(s))) {
    if (m[0].length === 0) {
      if (m.index === 0 || m.index >= s.length) { re.lastIndex++; if (m.index >= s.length) break; continue; }
    }
    if (limit > 0 && out.length === limit - 1) break;
    out.push(s.slice(idx, m.index));
    idx = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out.push(s.slice(idx));
  if (limit === 0) while (out.length > 1 && out[out.length - 1] === "") out.pop();
  if (limit === 0 && out.length === 1 && out[0] === "" && s.length > 0) return [];
  return out;
}
function jrepl(r: string) { return r.replace(/\$(\d)/g, "$$$1").replace(/\\\$/g, "$$$$"); }

function strCall(it: It, s: string, n: string, a: any[], e: Expr | null): any {
  const ci = (v: any) => (v instanceof Chr ? v.c : v);
  const len = s.length;
  switch (n) {
    case "length": return len;
    case "charAt": { const i = a[0]; if (i < 0 || i >= len) sioobe(it, `Index ${i} out of bounds for length ${len}`); return new Chr(s.charCodeAt(i)); }
    case "isEmpty": return len === 0;
    case "isBlank": return s.trim().length === 0;
    case "substring": {
      const b = a[0], en = a.length > 1 ? a[1] : len;
      if (b < 0 || en > len || b > en) sioobe(it, `begin ${b}, end ${en}, length ${len}`);
      return s.substring(b, en);
    }
    case "subSequence": return s.substring(a[0], a[1]);
    case "indexOf": { const x = a[0]; const from = a[1] ?? 0; return typeof x === "string" ? s.indexOf(x, from) : s.indexOf(String.fromCharCode(ci(x)), from); }
    case "lastIndexOf": { const x = a[0]; const t = typeof x === "string" ? x : String.fromCharCode(ci(x)); return a.length > 1 ? s.lastIndexOf(t, a[1]) : s.lastIndexOf(t); }
    case "contains": if (a[0] === null) it.throwJ("NullPointerException", null); return s.includes(it.jstr(a[0]));
    case "equals": return typeof a[0] === "string" && a[0] === s;
    case "equalsIgnoreCase": return typeof a[0] === "string" && a[0].toLowerCase() === s.toLowerCase();
    case "contentEquals": return it.jstr(a[0]) === s;
    case "compareTo": if (a[0] === null) it.throwJ("NullPointerException", null); return strCompare(s, a[0]);
    case "compareToIgnoreCase": return strCompare(s.toUpperCase().toLowerCase(), a[0].toUpperCase().toLowerCase());
    case "toUpperCase": return s.toUpperCase();
    case "toLowerCase": return s.toLowerCase();
    case "trim": return s.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, "");
    case "strip": return s.trim();
    case "stripLeading": return s.trimStart();
    case "stripTrailing": return s.trimEnd();
    case "startsWith": return a.length > 1 ? s.startsWith(a[0], a[1]) : s.startsWith(a[0]);
    case "endsWith": return s.endsWith(a[0]);
    case "concat": return s + a[0];
    case "repeat": if (a[0] < 0) it.throwJ("IllegalArgumentException", "count is negative: " + a[0]); return s.repeat(a[0]);
    case "replace": {
      const x = a[0], y = a[1];
      if (x instanceof Chr) return s.split(String.fromCharCode(x.c)).join(String.fromCharCode(y.c));
      return s.split(it.jstr(x)).join(it.jstr(y));
    }
    case "replaceAll": return s.replace(jre(a[0], "g"), jrepl(a[1]));
    case "replaceFirst": return s.replace(jre(a[0]), jrepl(a[1]));
    case "matches": return new RegExp("^(?:" + jre(a[0]).source + ")$", "u").test(s);
    case "split": return new JArr(T("String"), split(s, a[0], a[1] ?? 0));
    case "toCharArray": return new JArr(T("char"), Array.from(s, (c) => new Chr(c.charCodeAt(0))));
    case "chars": return streamOf("int", Array.from(s, (c) => c.charCodeAt(0)));
    case "hashCode": return strHash(s);
    case "toString": case "intern": case "strip\u200b": return s;
    case "formatted": return format(it, s, a);
    case "lines": return streamOf("obj", s.split(/\r?\n/).filter((x, i, arr) => !(i === arr.length - 1 && x === "")));
    case "codePointAt": return s.codePointAt(a[0]);
    case "getClass": return new ClassRef(null, "String");
    case "describeConstable": return new JOpt("Optional", s, true);
    case "indent": return s.split("\n").map((l) => " ".repeat(a[0]) + l).join("\n") + "\n";
    case "getBytes": return new JArr(T("byte"), Array.from(new TextEncoder().encode(s), (b) => (b << 24) >> 24));
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class String`);
}

/* ================= angka (Integer, Double, ...) sebagai objek ================= */
function boxCall(it: It, v: any, n: string, a: any[], e: Expr | null): any {
  switch (n) {
    case "equals": return equalsV(it, v, a[0]);
    case "hashCode": return hashOf(it, v);
    case "toString": return it.jstr(v);
    case "compareTo": case "compare": return compareV(it, v, a[0]);
    case "intValue": return it.castNum(v, "int");
    case "longValue": return it.castNum(v, "long");
    case "doubleValue": return it.castNum(v, "double");
    case "floatValue": return it.castNum(v, "float");
    case "shortValue": return it.castNum(v, "short");
    case "byteValue": return it.castNum(v, "byte");
    case "charValue": return v;
    case "booleanValue": return v;
    case "isNaN": return Number.isNaN(v.v);
    case "isInfinite": return !Number.isFinite(v.v) && !Number.isNaN(v.v);
    case "getClass": return new ClassRef(null, it.className(v, false));
  }
  throw new CompileError(e ? e.ln : 0, `${typeof v === "number" ? "int" : typeof v === "boolean" ? "boolean" : v instanceof Dbl ? "double" : v instanceof Chr ? "char" : "long"} cannot be dereferenced`);
}

/* ================= pemanggilan method pada objek pustaka ================= */
export function call(it: It, o: any, n: string, a: any[], e: Expr | null): any {
  if (typeof o === "string") return strCall(it, o, n, a, e);
  if (isNum(o) || typeof o === "boolean") return boxCall(it, o, n, a, e);
  if (o instanceof JArr) {
    if (n === "clone") return new JArr(o.et, o.a.slice());
    if (n === "length") throw new CompileError(e ? e.ln : 0, "cannot find symbol\n  symbol:   method length()");
    if (n === "getClass") return new ClassRef(null, o.et.n + "[]");
    if (n === "equals") return o === a[0];
    if (n === "hashCode") return it.idHash(o);
    if (n === "toString") return it.jstr(o);
    throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}`);
  }
  if (o instanceof ClassRef) {
    if (n === "getSimpleName") return o.cls ? (o.cls.decl?.anon ? "" : o.cls.name) : o.lib;
    if (n === "getName" || n === "getTypeName") return o.cls ? o.cls.fqn() : (["String", "Integer", "Double", "Long", "Object", "Character", "Boolean"].includes(o.lib!) ? "java.lang." + o.lib : o.lib);
    if (n === "toString") return it.jstr(o);
    if (n === "isInstance") return it.instOf(a[0], T(o.cls ? o.cls.name : o.lib!), o.cls);
    if (n === "getSuperclass") return o.cls && o.cls.sup ? new ClassRef(o.cls.sup, o.cls.sup.builtin ? o.cls.sup.name : null) : null;
    if (n === "getEnumConstants" && o.cls) return new JArr(T(o.cls.name), o.cls.enumConsts.slice());
    if (n === "isInterface") return !!o.cls && o.cls.kind === "interface";
    if (n === "equals") return a[0] instanceof ClassRef && a[0].cls === o.cls && a[0].lib === o.lib;
    if (n === "hashCode") return it.idHash(o);
    if (n === "getInterfaces") return new JArr(T("Class"), (o.cls?.ifaces || []).map((i) => new ClassRef(i, null)));
  }
  if (o instanceof LibObj) {
    switch (n) {
      case "toString": return toStr(it, o);
      case "equals": return libEquals(it, o, a[0]);
      case "hashCode": return hashOf(it, o);
      case "getClass": return new ClassRef(null, simpleName(o));
    }
  }
  if (o instanceof JOut) return outCall(it, o, n, a, e);
  if (o instanceof JList) return listCall(it, o, n, a, e);
  if (o instanceof JMap) return mapCall(it, o, n, a, e);
  if (o instanceof JSet) return setCall(it, o, n, a, e);
  if (o instanceof JDeque) return dequeCall(it, o, n, a, e);
  if (o instanceof JPQ) return pqCall(it, o, n, a, e);
  if (o instanceof JSB) return sbCall(it, o, n, a, e);
  if (o instanceof JStream) return streamCall(it, o, n, a, e);
  if (o instanceof JOpt) return optCall(it, o, n, a, e);
  if (o instanceof JEntry) {
    if (n === "getKey") return o.e.k;
    if (n === "getValue") return o.e.v;
    if (n === "setValue") { const old = o.e.v; o.e.v = a[0]; return old; }
  }
  if (o instanceof JIter) {
    if (n === "hasNext") return o.hasNext();
    if (n === "next") return o.next();
    if (n === "remove") return o.remove();
    if (n === "forEachRemaining") { while (o.hasNext()) it.callFn(a[0], [o.next()]); return undefined; }
  }
  if (o instanceof JRandom) {
    switch (n) {
      case "nextInt": if (a.length === 2) return a[0] + o.nextInt(a[1] - a[0]); if (a.length && a[0] <= 0) it.throwJ("IllegalArgumentException", "bound must be positive"); return o.nextInt(a[0]);
      case "nextDouble": return new Dbl(o.nextDouble());
      case "nextBoolean": return o.nextBoolean();
      case "nextLong": return o.nextLong();
      case "nextGaussian": return new Dbl(0);
      case "ints": return streamOf("int", Array.from({ length: Number(a[0]) }, () => (a.length === 3 ? a[1] + o.nextInt(a[2] - a[1]) : o.nextInt())));
    }
  }
  if (o instanceof JScanner) return scannerCall(it, o, n, a, e);
  if (o instanceof JAtomic) {
    const isL = o.jname === "AtomicLong";
    const add = (d: any) => (isL ? BigInt.asIntN(64, o.v + BigInt(d)) : (o.v + Number(d)) | 0);
    switch (n) {
      case "get": case "intValue": case "longValue": case "getPlain": return o.v;
      case "set": o.v = a[0]; return undefined;
      case "incrementAndGet": o.v = add(1); return o.v;
      case "decrementAndGet": o.v = add(-1); return o.v;
      case "getAndIncrement": { const old = o.v; o.v = add(1); return old; }
      case "getAndDecrement": { const old = o.v; o.v = add(-1); return old; }
      case "addAndGet": o.v = add(a[0]); return o.v;
      case "getAndAdd": { const old = o.v; o.v = add(a[0]); return old; }
      case "getAndSet": { const old = o.v; o.v = a[0]; return old; }
      case "compareAndSet": if (equalsV(it, o.v, a[0])) { o.v = a[1]; return true; } return false;
      case "updateAndGet": o.v = it.callFn(a[0], [o.v]); return o.v;
      case "accumulateAndGet": o.v = it.callFn(a[1], [o.v, a[0]]); return o.v;
    }
  }
  if (o instanceof JThread) {
    switch (n) {
      case "start": {
        if (o.started) it.throwJ("IllegalThreadStateException", null);
        o.started = true;
        runThread(it, o);
        return undefined;
      }
      case "run": if (o.target) it.callFn(o.target, [], "run"); return undefined;
      case "join": case "interrupt": case "setDaemon": case "setPriority": return undefined;
      case "getName": return o.name;
      case "setName": o.name = a[0]; return undefined;
      case "isAlive": return o.started && !o.done;
      case "isDaemon": return false;
      case "threadId": case "getId": return BigInt(o.id || 21);
    }
  }
  if (o instanceof JExec) {
    switch (n) {
      case "submit": case "execute": {
        let r: any = null, err: JThrow | null = null;
        try { r = it.callFn(a[0], []); } catch (x) { if (x instanceof JThrow) err = x; else throw x; }
        return n === "execute" ? undefined : new JFuture(r === undefined ? null : r, err);
      }
      case "shutdown": case "close": o.shut = true; return undefined;
      case "awaitTermination": return true;
      case "isShutdown": return o.shut;
      case "invokeAll": return new JList("ArrayList", toArr(it, a[0]).map((f) => new JFuture(it.callFn(f, []))));
      case "shutdownNow": o.shut = true; return new JList("ArrayList", []);
    }
  }
  if (o instanceof JFuture) {
    switch (n) {
      case "get": case "join": if (o.err) it.throwJ("ExecutionException", it.jstr(o.err.exc)); return o.v;
      case "isDone": return true;
      case "thenApply": return new JFuture(it.callFn(a[0], [o.v]));
      case "thenAccept": it.callFn(a[0], [o.v]); return new JFuture(null);
      case "thenCombine": return new JFuture(it.callFn(a[1], [o.v, (a[0] as JFuture).v]));
      case "cancel": return false;
    }
  }
  if (o instanceof JMisc) return miscCall(it, o, n, a, e);
  if (o instanceof JCollector) throw new CompileError(e ? e.ln : 0, "cannot find symbol");
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class ${o instanceof LibObj ? simpleName(o) : typeof o}`);
}

function runThread(it: It, t: JThread) {
  try {
    if (t.target) it.callFn(t.target, [], "run");
  } finally { t.done = true; }
}

function outCall(it: It, o: JOut, n: string, a: any[], e: Expr | null): any {
  const w = (s: string) => { if (!o.err) it.print(s); };
  const str = (v: any) => (v instanceof JArr && v.et.n === "char" && v.et.dims === 0 ? v.a.map((c: Chr) => String.fromCharCode(c.c)).join("") : it.jstr(v));
  if (a.some((x) => x === undefined)) throw new CompileError(e ? e.ln : 0, "'void' type not allowed here");
  switch (n) {
    case "println": w((a.length ? str(a[0]) : "") + "\n"); return undefined;
    case "print": if (!a.length) throw new CompileError(e ? e.ln : 0, "no suitable method found for print(no arguments)"); w(str(a[0])); return undefined;
    case "printf": case "format": {
      try { w(format(it, a[0], a.slice(1))); } catch (x: any) { if (x instanceof JThrow && x.partial) w(x.partial); throw x; }
      return o;
    }
    case "flush": case "close": return undefined;
    case "write": w(String.fromCharCode(a[0])); return undefined;
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}`);
}

function scannerCall(it: It, o: JScanner, n: string, a: any[], e: Expr | null): any {
  const rest = () => (o.src !== null ? o.src.slice(o.pos) : it.stdin.slice(it.stdinPos));
  const adv = (k: number) => { if (o.src !== null) o.pos += k; else it.stdinPos += k; };
  const tok = (): string | null => {
    const m = /^\s*(\S+)/.exec(rest());
    if (!m) return null;
    adv(m[0].length);
    return m[1];
  };
  const peekTok = () => { const m = /^\s*(\S+)/.exec(rest()); return m ? m[1] : null; };
  switch (n) {
    case "nextLine": {
      const r = rest();
      if (!r.length) it.throwJ("NoSuchElementException", "No line found");
      const i = r.indexOf("\n");
      const line = i < 0 ? r : r.slice(0, i);
      adv(i < 0 ? r.length : i + 1);
      return line.replace(/\r$/, "");
    }
    case "next": { const t = tok(); if (t === null) it.throwJ("NoSuchElementException", null); return t; }
    case "nextInt": case "nextLong": case "nextDouble": case "nextBoolean": {
      const t = peekTok();
      if (t === null) it.throwJ("NoSuchElementException", null);
      const ok = n === "nextInt" || n === "nextLong" ? /^[+-]?\d+$/.test(t) : n === "nextDouble" ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) : /^(true|false)$/i.test(t);
      if (!ok) it.throwJ("InputMismatchException", `For input string: "${t}"`);
      tok();
      return n === "nextInt" ? parseInt(t, 10) | 0 : n === "nextLong" ? BigInt(t) : n === "nextDouble" ? new Dbl(parseFloat(t)) : t.toLowerCase() === "true";
    }
    case "hasNextLine": return rest().length > 0;
    case "hasNext": return peekTok() !== null;
    case "hasNextInt": { const t = peekTok(); return t !== null && /^[+-]?\d+$/.test(t); }
    case "hasNextDouble": { const t = peekTok(); return t !== null && !Number.isNaN(parseFloat(t)); }
    case "close": o.closed = true; return undefined;
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}`);
}

function ioobe(it: It, i: number, n: number): never { it.throwJ("IndexOutOfBoundsException", `Index ${i} out of bounds for length ${n}`); }
function uoe(it: It): never { it.throwJ("UnsupportedOperationException", null); }

/** list.remove(x): indeks bila argumen int; objek bila Integer.valueOf / (Integer) / variabel bertipe Integer. */
function removeIsIndex(it: It, e: Expr | null, v: any): boolean {
  if (typeof v !== "number") return false;
  if (!e) return true;
  const x = e.args[0];
  if (x.k === "call" && x.n === "valueOf") return false;
  if (x.k === "cast" && x.type.n !== "int") return false;
  if (x.k === "name") { const s = it.curFrame().scope.find(x.n); if (s && s.t && s.t.n !== "int" && s.t.n !== "short" && s.t.n !== "byte") return false; }
  return true;
}

function listCall(it: It, o: JList, n: string, a: any[], e: Expr | null): any {
  const L = o.a;
  const mut = () => { if (o.fixed) uoe(it); };
  switch (n) {
    case "add":
      if (o.fixed) uoe(it);
      if (a.length === 2) { if (a[0] < 0 || a[0] > L.length) ioobe(it, a[0], L.length); L.splice(a[0], 0, a[1]); } else L.push(a[0]);
      o.mod++;
      return a.length === 2 ? undefined : true;
    case "addFirst": case "push": case "offerFirst": mut(); L.unshift(a[0]); o.mod++; return n === "offerFirst" ? true : undefined;
    case "addLast": case "offer": case "offerLast": mut(); L.push(a[0]); o.mod++; return n !== "addLast" ? true : undefined;
    case "get": { const i = a[0]; if (i < 0 || i >= L.length) ioobe(it, i, L.length); return L[i]; }
    case "getFirst": case "element": if (!L.length) it.throwJ("NoSuchElementException", null); return L[0];
    case "getLast": if (!L.length) it.throwJ("NoSuchElementException", null); return L[L.length - 1];
    case "peek": case "peekFirst": return L.length ? L[0] : null;
    case "peekLast": return L.length ? L[L.length - 1] : null;
    case "poll": case "pollFirst": if (!L.length) return null; mut(); o.mod++; return L.shift();
    case "pollLast": if (!L.length) return null; mut(); o.mod++; return L.pop();
    case "pop": case "removeFirst": if (!L.length) it.throwJ("NoSuchElementException", null); mut(); o.mod++; return L.shift();
    case "removeLast": if (!L.length) it.throwJ("NoSuchElementException", null); mut(); o.mod++; return L.pop();
    case "set": { if (o.fixed === "imm") uoe(it); const i = a[0]; if (i < 0 || i >= L.length) ioobe(it, i, L.length); const old = L[i]; L[i] = a[1]; return old; }
    case "size": return L.length;
    case "isEmpty": return L.length === 0;
    case "contains": return L.some((x) => equalsV(it, x, a[0]));
    case "indexOf": return L.findIndex((x) => equalsV(it, x, a[0]));
    case "lastIndexOf": { for (let i = L.length - 1; i >= 0; i--) if (equalsV(it, L[i], a[0])) return i; return -1; }
    case "remove": {
      if (!a.length) { if (!L.length) it.throwJ("NoSuchElementException", null); mut(); o.mod++; return L.shift(); }
      if (removeIsIndex(it, e, a[0])) {
        mut();
        const i = a[0];
        if (i < 0 || i >= L.length) ioobe(it, i, L.length);
        o.mod++;
        return L.splice(i, 1)[0];
      }
      const k = L.findIndex((x) => equalsV(it, x, a[0]));
      if (k < 0) return false;
      mut();
      L.splice(k, 1); o.mod++;
      return true;
    }
    case "removeIf": { mut(); const keep = L.filter((x) => !it.callFn(a[0], [x], "test")); const ch = keep.length !== L.length; if (ch) { o.a = keep; o.mod++; } return ch; }
    case "removeAll": { mut(); const other = toArr(it, a[0]); const keep = L.filter((x) => !other.some((y) => equalsV(it, x, y))); const ch = keep.length !== L.length; o.a = keep; o.mod++; return ch; }
    case "retainAll": { mut(); const other = toArr(it, a[0]); const keep = L.filter((x) => other.some((y) => equalsV(it, x, y))); const ch = keep.length !== L.length; o.a = keep; o.mod++; return ch; }
    case "clear": mut(); L.length = 0; o.mod++; return undefined;
    case "addAll": {
      if (o.fixed) uoe(it);
      if (a.length === 2) { const xs = toArr(it, a[1]); L.splice(a[0], 0, ...xs); o.mod++; return xs.length > 0; }
      const xs = toArr(it, a[0]); L.push(...xs); o.mod++; return xs.length > 0;
    }
    case "containsAll": return toArr(it, a[0]).every((y) => L.some((x) => equalsV(it, x, y)));
    case "forEach": { const m0 = o.mod; for (let i = 0; i < L.length; i++) { it.callFn(a[0], [L[i]], "accept"); if (o.mod !== m0) it.throwJ("ConcurrentModificationException", null); } return undefined; }
    case "iterator": case "listIterator": {
      let cur = 0, last = -1;
      let exp = o.mod;
      return new JIter(() => cur !== o.a.length, () => {
        if (o.mod !== exp) it.throwJ("ConcurrentModificationException", null);
        if (cur >= o.a.length) it.throwJ("NoSuchElementException", null);
        last = cur;
        return o.a[cur++];
      }, () => {
        if (last < 0) it.throwJ("IllegalStateException", null);
        if (o.fixed) uoe(it);
        o.a.splice(last, 1); cur = last; last = -1; o.mod++; exp = o.mod;
      });
    }
    case "sort": if (o.fixed === "imm") uoe(it); sortArr(it, L, a[0] ?? null); o.mod++; return undefined;
    case "replaceAll": if (o.fixed === "imm") uoe(it); for (let i = 0; i < L.length; i++) L[i] = it.callFn(a[0], [L[i]], "apply"); return undefined;
    case "subList": { if (a[0] < 0 || a[1] > L.length || a[0] > a[1]) it.throwJ("IndexOutOfBoundsException", `fromIndex: ${a[0]}, toIndex: ${a[1]}, size: ${L.length}`); return new JList("SubList", L.slice(a[0], a[1])); }
    case "stream": case "parallelStream": return streamOf("obj", L);
    case "toArray": return new JArr(T("Object"), L.slice());
    case "reversed": return new JList(o.jname, L.slice().reverse());
    case "descendingIterator": { const r = L.slice().reverse(); let i = 0; return new JIter(() => i < r.length, () => r[i++]); }
    case "toList": return new JList("ImmutableList", L.slice(), "imm");
    case "ensureCapacity": case "trimToSize": return undefined;
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: interface List`);
}

function sortArr(it: It, arr: any[], cmp: any) {
  const sorted = arr.slice().sort((x, y) => compareV(it, x, y, cmp));
  for (let i = 0; i < arr.length; i++) arr[i] = sorted[i];
}

function mapCall(it: It, o: JMap, n: string, a: any[], e: Expr | null): any {
  const ro = () => { if (o.imm) uoe(it); };
  switch (n) {
    case "put": return o.put(it, a[0], a[1]);
    case "get": { const x = o.find(it, a[0]); return x ? x.v : null; }
    case "getOrDefault": { const x = o.find(it, a[0]); return x ? x.v : a[1]; }
    case "containsKey": return !!o.find(it, a[0]);
    case "containsValue": return o.ents.some((x) => equalsV(it, x.v, a[0]));
    case "remove": { const x = o.remove(it, a[0]); return x ? x.v : null; }
    case "size": return o.ents.length;
    case "isEmpty": return o.ents.length === 0;
    case "clear": ro(); o.ents = []; o.mod++; return undefined;
    case "keySet": case "navigableKeySet": { const s = new JSet(o.mode === "tree" ? "TreeSet" : o.mode === "linked" ? "LinkedKeySet" : "KeySet", "linked"); for (const x of o.ordered()) s.m.put(it, x.k, true); s.m.mod = 0; (s as any).backing = o; return s; }
    case "values": return new JList("Values", o.ordered().map((x) => x.v), "imm");
    case "entrySet": { const s = new JSet("EntrySet", "linked"); s.m.ents = o.ordered().map((x, i) => ({ k: new JEntry(x, o), v: true, h: i, seq: i })); (s as any).backing = o; return s; }
    case "putIfAbsent": { const x = o.find(it, a[0]); if (x && x.v !== null) return x.v; o.put(it, a[0], a[1]); return null; }
    case "merge": {
      const x = o.find(it, a[0]);
      if (!x || x.v === null) { o.put(it, a[0], a[1]); return a[1]; }
      const nv = it.callFn(a[2], [x.v, a[1]], "apply");
      if (nv === null) o.remove(it, a[0]); else x.v = nv;
      return nv;
    }
    case "compute": { const x = o.find(it, a[0]); const nv = it.callFn(a[1], [a[0], x ? x.v : null], "apply"); if (nv === null) { if (x) o.remove(it, a[0]); } else if (x) x.v = nv; else o.put(it, a[0], nv); return nv; }
    case "computeIfAbsent": { const x = o.find(it, a[0]); if (x && x.v !== null) return x.v; const nv = it.callFn(a[1], [a[0]], "apply"); if (nv !== null) o.put(it, a[0], nv); return nv; }
    case "computeIfPresent": { const x = o.find(it, a[0]); if (!x || x.v === null) return null; const nv = it.callFn(a[1], [a[0], x.v], "apply"); if (nv === null) o.remove(it, a[0]); else x.v = nv; return nv; }
    case "replace": { const x = o.find(it, a[0]); if (!x) return null; const old = x.v; x.v = a[1]; return old; }
    case "replaceAll": for (const x of o.ordered()) x.v = it.callFn(a[0], [x.k, x.v], "apply"); return undefined;
    case "putAll": { ro(); const src = a[0] as JMap; for (const x of src.ordered()) o.put(it, x.k, x.v); return undefined; }
    case "forEach": { const m0 = o.mod; for (const x of o.ordered().slice()) { it.callFn(a[0], [x.k, x.v], "accept"); if (o.mod !== m0) it.throwJ("ConcurrentModificationException", null); } return undefined; }
    case "firstKey": if (!o.ents.length) it.throwJ("NoSuchElementException", null); return o.ents[0].k;
    case "lastKey": if (!o.ents.length) it.throwJ("NoSuchElementException", null); return o.ents[o.ents.length - 1].k;
    case "firstEntry": return o.ents.length ? new JEntry(o.ents[0], null) : null;
    case "lastEntry": return o.ents.length ? new JEntry(o.ents[o.ents.length - 1], null) : null;
    case "pollFirstEntry": { if (!o.ents.length) return null; const x = o.ents.shift()!; o.mod++; return new JEntry(x, null); }
    case "pollLastEntry": { if (!o.ents.length) return null; const x = o.ents.pop()!; o.mod++; return new JEntry(x, null); }
    case "ceilingKey": case "floorKey": case "higherKey": case "lowerKey": case "ceilingEntry": case "floorEntry": case "higherEntry": case "lowerEntry": {
      const ks = o.ents;
      let r: Ent | undefined;
      const c = (x: Ent) => compareV(it, x.k, a[0], o.cmp);
      if (n.startsWith("ceiling")) r = ks.find((x) => c(x) >= 0);
      else if (n.startsWith("higher")) r = ks.find((x) => c(x) > 0);
      else if (n.startsWith("floor")) r = [...ks].reverse().find((x) => c(x) <= 0);
      else r = [...ks].reverse().find((x) => c(x) < 0);
      if (!r) return null;
      return n.endsWith("Key") ? r.k : new JEntry(r, null);
    }
    case "headMap": case "tailMap": case "subMap": case "descendingMap": {
      const m = new JMap("TreeMap", n === "descendingMap" ? "linked" : "tree");
      m.cmp = o.cmp;
      let ents = o.ents;
      const c = (x: Ent, k: any) => compareV(it, x.k, k, o.cmp);
      if (n === "headMap") ents = ents.filter((x) => (a[1] ? c(x, a[0]) <= 0 : c(x, a[0]) < 0));
      if (n === "tailMap") ents = ents.filter((x) => (a.length > 1 && !a[1] ? c(x, a[0]) > 0 : c(x, a[0]) >= 0));
      if (n === "subMap") ents = ents.filter((x) => c(x, a[0]) >= 0 && c(x, a[a.length === 4 ? 2 : 1]) < 0);
      if (n === "descendingMap") ents = ents.slice().reverse();
      m.ents = ents.map((x) => ({ ...x }));
      return m;
    }
    case "entry": return new JEntry({ k: a[0], v: a[1], h: 0, seq: 0 }, null);
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: interface Map`);
}

function setCall(it: It, o: JSet, n: string, a: any[], e: Expr | null): any {
  const backing: JMap | undefined = (o as any).backing;
  switch (n) {
    case "add": if (o.m.imm || backing) uoe(it); if (o.jname === "TreeSet" && a[0] === null) it.throwJ("NullPointerException", null); return o.add(it, a[0]);
    case "contains": if (o.jname === "EntrySet") return o.keys().some((x) => equalsV(it, x, a[0])); return !!o.m.find(it, a[0]);
    case "remove": { const r = !!o.m.remove(it, a[0]); if (r && backing) backing.remove(it, a[0]); return r; }
    case "size": return o.m.ents.length;
    case "isEmpty": return o.m.ents.length === 0;
    case "clear": o.m.ents = []; o.m.mod++; if (backing) { backing.ents = []; backing.mod++; } return undefined;
    case "addAll": { let ch = false; for (const x of toArr(it, a[0])) ch = o.add(it, x) || ch; return ch; }
    case "retainAll": { const other = toArr(it, a[0]); let ch = false; for (const k of o.keys()) if (!other.some((y) => equalsV(it, k, y))) { o.m.remove(it, k); ch = true; } return ch; }
    case "removeAll": { let ch = false; for (const k of toArr(it, a[0])) ch = !!o.m.remove(it, k) || ch; return ch; }
    case "containsAll": return toArr(it, a[0]).every((y) => !!o.m.find(it, y));
    case "removeIf": { let ch = false; for (const k of o.keys()) if (it.callFn(a[0], [k], "test")) { o.m.remove(it, k); if (backing) backing.remove(it, k instanceof JEntry ? k.e.k : k); ch = true; } return ch; }
    case "forEach": for (const k of o.keys()) it.callFn(a[0], [k], "accept"); return undefined;
    case "iterator": {
      const ks = o.keys();
      let i = 0;
      const exp = o.m.mod;
      return new JIter(() => i < ks.length, () => { if (o.m.mod !== exp) it.throwJ("ConcurrentModificationException", null); return ks[i++]; }, () => { const k = ks[i - 1]; o.m.remove(it, k); if (backing) backing.remove(it, k instanceof JEntry ? k.e.k : k); });
    }
    case "stream": return streamOf("obj", o.keys());
    case "toArray": return new JArr(T("Object"), o.keys());
    case "first": if (!o.m.ents.length) it.throwJ("NoSuchElementException", null); return o.keys()[0];
    case "last": if (!o.m.ents.length) it.throwJ("NoSuchElementException", null); return o.keys()[o.m.ents.length - 1];
    case "pollFirst": { if (!o.m.ents.length) return null; const k = o.keys()[0]; o.m.remove(it, k); return k; }
    case "pollLast": { if (!o.m.ents.length) return null; const ks = o.keys(); const k = ks[ks.length - 1]; o.m.remove(it, k); return k; }
    case "ceiling": case "floor": case "higher": case "lower": {
      const ks = o.keys();
      const c = (x: any) => compareV(it, x, a[0], o.m.cmp);
      const r = n === "ceiling" ? ks.find((x) => c(x) >= 0) : n === "higher" ? ks.find((x) => c(x) > 0) : n === "floor" ? [...ks].reverse().find((x) => c(x) <= 0) : [...ks].reverse().find((x) => c(x) < 0);
      return r === undefined ? null : r;
    }
    case "headSet": case "tailSet": case "subSet": case "descendingSet": {
      const s = new JSet("TreeSet", n === "descendingSet" ? "linked" : "tree");
      s.m.cmp = o.m.cmp;
      let ks = o.keys();
      const c = (x: any, k: any) => compareV(it, x, k, o.m.cmp);
      if (n === "headSet") ks = ks.filter((x) => (a[1] ? c(x, a[0]) <= 0 : c(x, a[0]) < 0));
      if (n === "tailSet") ks = ks.filter((x) => (a.length > 1 && !a[1] ? c(x, a[0]) > 0 : c(x, a[0]) >= 0));
      if (n === "subSet") ks = ks.filter((x) => c(x, a[0]) >= 0 && c(x, a[a.length === 4 ? 2 : 1]) < 0);
      if (n === "descendingSet") ks = ks.reverse();
      for (const k of ks) s.add(it, k);
      return s;
    }
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: interface Set`);
}

function dequeCall(it: It, o: JDeque, n: string, a: any[], e: Expr | null): any {
  const L = o.a;
  const stack = o.jname === "Stack";
  const nse = () => it.throwJ(stack ? "EmptyStackException" : "NoSuchElementException", null);
  if (stack) {
    switch (n) {
      case "push": L.push(a[0]); return a[0];
      case "pop": if (!L.length) nse(); return L.pop();
      case "peek": if (!L.length) nse(); return L[L.length - 1];
      case "empty": case "isEmpty": return L.length === 0;
      case "size": return L.length;
      case "search": { for (let i = L.length - 1; i >= 0; i--) if (equalsV(it, L[i], a[0])) return L.length - i; return -1; }
      case "add": L.push(a[0]); return true;
      case "get": if (a[0] < 0 || a[0] >= L.length) it.throwJ("ArrayIndexOutOfBoundsException", `Array index out of range: ${a[0]}`); return L[a[0]];
      case "contains": return L.some((x) => equalsV(it, x, a[0]));
      case "clear": L.length = 0; return undefined;
      case "firstElement": if (!L.length) nse(); return L[0];
      case "lastElement": if (!L.length) nse(); return L[L.length - 1];
      case "stream": return streamOf("obj", L);
      case "forEach": for (const x of L.slice()) it.callFn(a[0], [x]); return undefined;
      case "iterator": { let i = 0; return new JIter(() => i < L.length, () => L[i++]); }
      case "indexOf": return L.findIndex((x) => equalsV(it, x, a[0]));
      case "remove": if (typeof a[0] === "number") return L.splice(a[0], 1)[0]; { const k = L.findIndex((x) => equalsV(it, x, a[0])); if (k >= 0) L.splice(k, 1); return k >= 0; }
      case "set": { const old = L[a[0]]; L[a[0]] = a[1]; return old; }
    }
  }
  const nn = (v: any) => { if (v === null) it.throwJ("NullPointerException", null); };
  switch (n) {
    case "push": case "addFirst": nn(a[0]); L.unshift(a[0]); return undefined;
    case "offerFirst": nn(a[0]); L.unshift(a[0]); return true;
    case "add": case "addLast": nn(a[0]); L.push(a[0]); return n === "add" ? true : undefined;
    case "offer": case "offerLast": nn(a[0]); L.push(a[0]); return true;
    case "pop": case "remove": case "removeFirst": if (n === "remove" && a.length) { const k = L.findIndex((x) => equalsV(it, x, a[0])); if (k >= 0) L.splice(k, 1); return k >= 0; } if (!L.length) nse(); return L.shift();
    case "removeLast": if (!L.length) nse(); return L.pop();
    case "poll": case "pollFirst": return L.length ? L.shift() : null;
    case "pollLast": return L.length ? L.pop() : null;
    case "peek": case "peekFirst": return L.length ? L[0] : null;
    case "peekLast": return L.length ? L[L.length - 1] : null;
    case "element": case "getFirst": if (!L.length) nse(); return L[0];
    case "getLast": if (!L.length) nse(); return L[L.length - 1];
    case "size": return L.length;
    case "isEmpty": return L.length === 0;
    case "contains": return L.some((x) => equalsV(it, x, a[0]));
    case "clear": L.length = 0; return undefined;
    case "iterator": { let i = 0; return new JIter(() => i < L.length, () => L[i++]); }
    case "descendingIterator": { const r = L.slice().reverse(); let i = 0; return new JIter(() => i < r.length, () => r[i++]); }
    case "stream": return streamOf("obj", L);
    case "forEach": for (const x of L.slice()) it.callFn(a[0], [x]); return undefined;
    case "addAll": for (const x of toArr(it, a[0])) L.push(x); return true;
    case "removeIf": { const keep = L.filter((x) => !it.callFn(a[0], [x], "test")); const ch = keep.length !== L.length; o.a = keep; return ch; }
    case "toArray": return new JArr(T("Object"), L.slice());
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class ${o.jname}`);
}

/* PriorityQueue: heap biner persis seperti java.util.PriorityQueue (agar toString sama). */
function pqCall(it: It, o: JPQ, n: string, a: any[], e: Expr | null): any {
  const q = o.a;
  const cmp = (x: any, y: any) => compareV(it, x, y, o.cmp);
  const siftUp = (k: number, x: any) => {
    while (k > 0) { const p = (k - 1) >>> 1; const ep = q[p]; if (cmp(x, ep) >= 0) break; q[k] = ep; k = p; }
    q[k] = x;
  };
  const siftDown = (k: number, x: any, size: number) => {
    const half = size >>> 1;
    while (k < half) {
      let child = 2 * k + 1;
      let c = q[child];
      const r = child + 1;
      if (r < size && cmp(c, q[r]) > 0) c = q[child = r];
      if (cmp(x, c) <= 0) break;
      q[k] = c;
      k = child;
    }
    q[k] = x;
  };
  const poll = () => {
    if (!q.length) return null;
    const res = q[0];
    const last = q.pop();
    if (q.length) siftDown(0, last, q.length);
    return res;
  };
  switch (n) {
    case "add": case "offer": if (a[0] === null) it.throwJ("NullPointerException", null); if (q.length === 0) cmp(a[0], a[0]); q.push(a[0]); siftUp(q.length - 1, a[0]); return true;
    case "poll": return poll();
    case "remove": {
      if (!a.length) { if (!q.length) it.throwJ("NoSuchElementException", null); return poll(); }
      const i = q.findIndex((x) => equalsV(it, x, a[0]));
      if (i < 0) return false;
      const s = q.length - 1;
      if (s === i) q.pop();
      else { const moved = q.pop(); siftDown(i, moved, q.length); if (q[i] === moved) siftUp(i, moved); }
      return true;
    }
    case "peek": return q.length ? q[0] : null;
    case "element": if (!q.length) it.throwJ("NoSuchElementException", null); return q[0];
    case "size": return q.length;
    case "isEmpty": return q.length === 0;
    case "clear": q.length = 0; return undefined;
    case "contains": return q.some((x) => equalsV(it, x, a[0]));
    case "addAll": for (const x of toArr(it, a[0])) pqCall(it, o, "add", [x], e); return true;
    case "iterator": { let i = 0; return new JIter(() => i < q.length, () => q[i++]); }
    case "stream": return streamOf("obj", q);
    case "toArray": return new JArr(T("Object"), q.slice());
    case "forEach": for (const x of q.slice()) it.callFn(a[0], [x]); return undefined;
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class PriorityQueue`);
}

function sbCall(it: It, o: JSB, n: string, a: any[], e: Expr | null): any {
  const sv = (v: any) => (v instanceof JArr && v.et.n === "char" ? v.a.map((c: Chr) => String.fromCharCode(c.c)).join("") : it.jstr(v));
  switch (n) {
    case "append": o.s += a.length === 3 ? sv(a[0]).slice(a[1], a[2]) : sv(a[0]); return o;
    case "insert": {
      if (a.length !== 2) throw new CompileError(e ? e.ln : 0, `no suitable method found for insert(${a.map((x) => it.className(x, true)).join(",")})`);
      if (a[0] < 0 || a[0] > o.s.length) it.throwJ("StringIndexOutOfBoundsException", `offset ${a[0]}, length ${o.s.length}`);
      o.s = o.s.slice(0, a[0]) + sv(a[1]) + o.s.slice(a[0]); return o;
    }
    case "reverse": o.s = Array.from(o.s).reverse().join(""); return o;
    case "toString": return o.s;
    case "length": return o.s.length;
    case "charAt": if (a[0] < 0 || a[0] >= o.s.length) it.throwJ("StringIndexOutOfBoundsException", `index ${a[0]},length ${o.s.length}`); return new Chr(o.s.charCodeAt(a[0]));
    case "setCharAt": if (a[0] < 0 || a[0] >= o.s.length) it.throwJ("StringIndexOutOfBoundsException", `index ${a[0]},length ${o.s.length}`); o.s = o.s.slice(0, a[0]) + String.fromCharCode(a[1].c) + o.s.slice(a[0] + 1); return undefined;
    case "deleteCharAt": if (a[0] < 0 || a[0] >= o.s.length) it.throwJ("StringIndexOutOfBoundsException", `index ${a[0]},length ${o.s.length}`); o.s = o.s.slice(0, a[0]) + o.s.slice(a[0] + 1); return o;
    case "delete": { const en = Math.min(a[1], o.s.length); if (a[0] < 0 || a[0] > en) it.throwJ("StringIndexOutOfBoundsException", `start ${a[0]}, end ${a[1]}, length ${o.s.length}`); o.s = o.s.slice(0, a[0]) + o.s.slice(en); return o; }
    case "replace": {
      if (a.length !== 3 || typeof a[2] !== "string") throw new CompileError(e ? e.ln : 0, `method replace in class java.lang.StringBuilder cannot be applied to given types;\n  required: int,int,java.lang.String\n  found:    ${a.map((x) => it.className(x, true)).join(",")}`);
      o.s = o.s.slice(0, a[0]) + a[2] + o.s.slice(Math.min(a[1], o.s.length)); return o;
    }
    case "indexOf": return o.s.indexOf(a[0], a[1] ?? 0);
    case "lastIndexOf": return o.s.lastIndexOf(a[0]);
    case "setLength": o.s = o.s.length > a[0] ? o.s.slice(0, a[0]) : o.s.padEnd(a[0], "\0"); return undefined;
    case "isEmpty": return o.s.length === 0;
    case "substring": return o.s.substring(a[0], a[1] ?? o.s.length);
    case "chars": return streamOf("int", Array.from(o.s, (c) => c.charCodeAt(0)));
    case "capacity": return Math.max(16, o.s.length);
    case "compareTo": return strCompare(o.s, a[0].s);
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class StringBuilder`);
}

function optCall(it: It, o: JOpt, n: string, a: any[], e: Expr | null): any {
  const none = () => it.throwJ("NoSuchElementException", "No value present");
  switch (n) {
    case "isPresent": return o.present;
    case "isEmpty": return !o.present;
    case "get": case "getAsInt": case "getAsDouble": case "getAsLong": case "orElseThrow":
      if (!o.present) { if (n === "orElseThrow" && a.length) { const ex = it.callFn(a[0], []); throw it.prepThrow(new JThrow(ex)); } none(); }
      return o.v;
    case "orElse": return o.present ? o.v : a[0];
    case "orElseGet": return o.present ? o.v : it.callFn(a[0], []);
    case "ifPresent": if (o.present) it.callFn(a[0], [o.v]); return undefined;
    case "ifPresentOrElse": if (o.present) it.callFn(a[0], [o.v]); else it.callFn(a[1], []); return undefined;
    case "map": if (!o.present) return o; { const r = it.callFn(a[0], [o.v]); return new JOpt("Optional", r, r !== null); }
    case "flatMap": return o.present ? it.callFn(a[0], [o.v]) : o;
    case "filter": return o.present && it.callFn(a[0], [o.v]) ? o : new JOpt(o.jname, null, false);
    case "or": return o.present ? o : it.callFn(a[0], []);
    case "stream": return streamOf("obj", o.present ? [o.v] : []);
  }
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class Optional`);
}

function miscCall(it: It, o: JMisc, n: string, a: any[], e: Expr | null): any {
  if (o.jname === "LocalDate") {
    const d: Date = o.data;
    const mk = (x: Date) => new JMisc("LocalDate", x);
    const add = (days: number) => mk(new Date(d.getTime() + days * 86400000));
    const addM = (m: number) => { const x = new Date(d.getTime()); const day = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + m); const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(); x.setUTCDate(Math.min(day, last)); return mk(x); };
    const DOW = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
    const MON = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    switch (n) {
      case "plusDays": return add(Number(a[0]));
      case "minusDays": return add(-Number(a[0]));
      case "plusWeeks": return add(7 * Number(a[0]));
      case "minusWeeks": return add(-7 * Number(a[0]));
      case "plusMonths": return addM(Number(a[0]));
      case "minusMonths": return addM(-Number(a[0]));
      case "plusYears": return addM(12 * Number(a[0]));
      case "minusYears": return addM(-12 * Number(a[0]));
      case "getYear": return d.getUTCFullYear();
      case "getMonthValue": return d.getUTCMonth() + 1;
      case "getDayOfMonth": return d.getUTCDate();
      case "getDayOfYear": return Math.round((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
      case "getDayOfWeek": return new JMisc("DayOfWeek", DOW[d.getUTCDay()]);
      case "getMonth": return new JMisc("Month", MON[d.getUTCMonth()]);
      case "isBefore": return d.getTime() < a[0].data.getTime();
      case "isAfter": return d.getTime() > a[0].data.getTime();
      case "isEqual": case "equals": return a[0] instanceof JMisc && d.getTime() === a[0].data.getTime();
      case "isLeapYear": { const y = d.getUTCFullYear(); return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
      case "lengthOfMonth": return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      case "toString": return toStr(it, o);
      case "compareTo": return Math.sign(d.getTime() - a[0].data.getTime());
      case "withDayOfMonth": { const x = new Date(d.getTime()); x.setUTCDate(a[0]); return mk(x); }
      case "get": it.throwJ("UnsupportedTemporalTypeException", "Unsupported field: " + it.jstr(a[0]));
    }
  }
  if (o.jname === "DayOfWeek" || o.jname === "Month") {
    const DOW = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const MON = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const L = o.jname === "DayOfWeek" ? DOW : MON;
    switch (n) {
      case "getValue": return L.indexOf(o.data) + 1;
      case "name": case "toString": return o.data;
      case "ordinal": return L.indexOf(o.data);
      case "plus": return new JMisc(o.jname, L[(L.indexOf(o.data) + Number(a[0])) % L.length]);
      case "equals": return a[0] instanceof JMisc && a[0].data === o.data;
    }
  }
  if (o.jname === "TimeUnit" && n === "sleep") return undefined;
  if (o.jname === "ChronoUnit" && n === "between") return BigInt(Math.round((a[1].data.getTime() - a[0].data.getTime()) / 86400000));
  if (o.jname === "InputStream" && n === "read") return -1;
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: class ${o.jname}`);
}

/* ================= fungsi (lambda / referensi method) ================= */
export function funcCall(it: It, f: JFunc, n: string, a: any[], e: Expr | null): any {
  const call = (...x: any[]) => it.callFn(f, x);
  switch (n) {
    case "andThen": { const g = a[0]; return new JFunc(-1, (x) => { const r = call(...x); return f.arity === 1 || x.length === 1 ? (r === undefined ? it.callFn(g, x) : it.callFn(g, [r])) : it.callFn(g, [r]); }); }
    case "compose": { const g = a[0]; return new JFunc(1, (x) => call(it.callFn(g, x))); }
    case "negate": return new JFunc(-1, (x) => !call(...x));
    case "and": { const g = a[0]; return new JFunc(-1, (x) => !!call(...x) && !!it.callFn(g, x)); }
    case "or": { const g = a[0]; return new JFunc(-1, (x) => !!call(...x) || !!it.callFn(g, x)); }
    case "reversed": return new JFunc(2, ([x, y]) => call(y, x));
    case "thenComparing": case "thenComparingInt": case "thenComparingDouble": case "thenComparingLong": {
      const g = a.length === 2 ? cmpComparing(it, a[0], a[1]) : n !== "thenComparing" || isKeyExtractor(a[0]) ? cmpComparing(it, a[0]) : a[0];
      return new JFunc(2, ([x, y]) => { const r = toIntR(it, call(x, y)); return r !== 0 ? r : toIntR(it, it.callFn(g, [x, y])); });
    }
    case "equals": return f === a[0];
    case "hashCode": return it.idHash(f);
    case "toString": return it.jstr(f);
    case "getClass": return new ClassRef(null, "Lambda");
    case "identity": return new JFunc(1, (x) => x[0]);
  }
  if (f.iface) {
    // method default di interface fungsional milik pelajar
    const ms = it.findMethod(f.iface, n);
    if (ms) {
      const m = ms.find((x) => x.body && !x.isStatic);
      if (m) {
        const proxy = new JObj(f.iface);
        (proxy as any).$fn = f;
        return it.invoke(m, f.iface, proxy, a);
      }
    }
  }
  return call(...a);
}
function isKeyExtractor(f: any): boolean { return f instanceof JFunc && f.arity === 1; }

function cmpComparing(it: It, key: any, cmp?: any): JFunc {
  return new JFunc(2, ([x, y]) => compareV(it, it.callFn(key, [x]), it.callFn(key, [y]), cmp));
}

/* ================= stream ================= */
export function streamOf(kind: JStream["kind"], xs: any[]): JStream {
  return new JStream(kind, function* () { yield* xs; });
}

function streamCall(it: It, s: JStream, n: string, a: any[], e: Expr | null): any {
  const src = s.src;
  if (s.used && n !== "iterator") it.throwJ("IllegalStateException", "stream has already been operated upon or closed");
  s.used = true;
  const fn = (f: any) => (x: any) => it.callFn(f, [x]);
  const wrap = (kind: JStream["kind"], g: () => Iterator<any>) => new JStream(kind, g);
  const all = (): any[] => { const r: any[] = []; const g = src(); for (let x = g.next(); !x.done; x = g.next()) r.push(x.value); return r; };
  const numOut = (v: number) => (s.kind === "double" ? new Dbl(v) : s.kind === "long" ? BigInt(v) : v);
  const nv = (x: any) => (typeof x === "number" ? x : typeof x === "bigint" ? Number(x) : x instanceof Chr ? x.c : x.v);
  const kindOf = (k: string): JStream["kind"] => (k === "mapToInt" || k === "asIntStream" ? "int" : k === "mapToDouble" || k === "asDoubleStream" ? "double" : k === "mapToLong" || k === "asLongStream" ? "long" : k === "mapToObj" || k === "boxed" ? "obj" : s.kind);
  const coerceK = (k: JStream["kind"], v: any) => (k === "double" ? (v instanceof Dbl ? v : new Dbl(nv(v))) : k === "long" ? (typeof v === "bigint" ? v : BigInt(nv(v))) : k === "int" ? (v instanceof Chr ? v.c : v) : v);
  switch (n) {
    case "filter": { const p = fn(a[0]); return wrap(s.kind, function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (p(x.value)) yield x.value; }); }
    case "map": case "mapToInt": case "mapToObj": case "mapToDouble": case "mapToLong": {
      const f = fn(a[0]); const k = kindOf(n);
      return wrap(k, function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) yield coerceK(k, f(x.value)); });
    }
    case "boxed": case "asDoubleStream": case "asLongStream": { const k = kindOf(n); return wrap(k, function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) yield coerceK(k, x.value); }); }
    case "flatMap": { const f = fn(a[0]); return wrap("obj", function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) { const sub = f(x.value) as JStream; sub.used = true; const g2 = sub.src(); for (let y = g2.next(); !y.done; y = g2.next()) yield y.value; } }); }
    case "peek": { const f = fn(a[0]); return wrap(s.kind, function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) { f(x.value); yield x.value; } }); }
    case "limit": { const k = Number(a[0]); return wrap(s.kind, function* () { if (k <= 0) return; let i = 0; const g = src(); for (let x = g.next(); !x.done; x = g.next()) { yield x.value; if (++i >= k) return; } }); }
    case "skip": { const k = Number(a[0]); return wrap(s.kind, function* () { let i = 0; const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (i++ >= k) yield x.value; }); }
    case "takeWhile": { const p = fn(a[0]); return wrap(s.kind, function* () { const g = src(); for (let x = g.next(); !x.done; x = g.next()) { if (!p(x.value)) return; yield x.value; } }); }
    case "dropWhile": { const p = fn(a[0]); return wrap(s.kind, function* () { let drop = true; const g = src(); for (let x = g.next(); !x.done; x = g.next()) { if (drop && p(x.value)) continue; drop = false; yield x.value; } }); }
    case "distinct": return wrap(s.kind, function* () { const seen: any[] = []; const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (!seen.some((y) => equalsV(it, y, x.value))) { seen.push(x.value); yield x.value; } });
    case "sorted": { const c = a[0] ?? null; return wrap(s.kind, function* () { const xs = all(); sortArr(it, xs, c); yield* xs; }); }
    case "parallel": case "sequential": case "unordered": case "onClose": s.used = false; return s;
    case "forEach": case "forEachOrdered": { const f = fn(a[0]); const g = src(); for (let x = g.next(); !x.done; x = g.next()) f(x.value); return undefined; }
    case "collect": {
      if (a.length === 3) { const box = it.callFn(a[0], []); const g = src(); for (let x = g.next(); !x.done; x = g.next()) it.callFn(a[1], [box, x.value]); return box; }
      return (a[0] as JCollector).f(all());
    }
    case "toList": return new JList("ImmutableList", all(), "imm");
    case "toArray": return new JArr(T(s.kind === "int" ? "int" : s.kind === "double" ? "double" : s.kind === "long" ? "long" : "Object"), all());
    case "count": return BigInt(all().length);
    case "sum": { const xs = all(); if (s.kind === "double") return new Dbl(xs.reduce((p, x) => p + nv(x), 0)); if (s.kind === "long") return xs.reduce((p, x) => BigInt.asIntN(64, p + BigInt(x)), 0n); return xs.reduce((p, x) => (p + nv(x)) | 0, 0); }
    case "average": { const xs = all(); return xs.length ? new JOpt("OptionalDouble", new Dbl(xs.reduce((p, x) => p + nv(x), 0) / xs.length), true) : new JOpt("OptionalDouble", null, false); }
    case "max": case "min": {
      const xs = all();
      const optN = s.kind === "int" ? "OptionalInt" : s.kind === "double" ? "OptionalDouble" : s.kind === "long" ? "OptionalLong" : "Optional";
      if (!xs.length) return new JOpt(optN, null, false);
      const c = a[0] ?? null;
      let best = xs[0];
      for (const x of xs.slice(1)) { const r = compareV(it, x, best, c); if (n === "max" ? r > 0 : r < 0) best = x; }
      return new JOpt(optN, best, true);
    }
    case "summaryStatistics": { const xs = all().map(nv); return new JMisc("IntSummaryStatistics", xs); }
    case "reduce": {
      const xs = all();
      if (a.length >= 2) { let acc = a[0]; for (const x of xs) acc = it.callFn(a[1], [acc, x]); return s.kind === "obj" ? acc : coerceK(s.kind, acc); }
      const optN = s.kind === "int" ? "OptionalInt" : s.kind === "double" ? "OptionalDouble" : s.kind === "long" ? "OptionalLong" : "Optional";
      if (!xs.length) return new JOpt(optN, null, false);
      let acc = xs[0];
      for (const x of xs.slice(1)) acc = it.callFn(a[0], [acc, x]);
      return new JOpt(optN, acc, true);
    }
    case "anyMatch": { const p = fn(a[0]); const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (p(x.value)) return true; return false; }
    case "allMatch": { const p = fn(a[0]); const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (!p(x.value)) return false; return true; }
    case "noneMatch": { const p = fn(a[0]); const g = src(); for (let x = g.next(); !x.done; x = g.next()) if (p(x.value)) return false; return true; }
    case "findFirst": case "findAny": { const g = src(); const x = g.next(); const optN = s.kind === "int" ? "OptionalInt" : s.kind === "double" ? "OptionalDouble" : "Optional"; return x.done ? new JOpt(optN, null, false) : new JOpt(optN, x.value, true); }
    case "iterator": { const g = src(); let nx = g.next(); return new JIter(() => !nx.done, () => { const r = nx.value; nx = g.next(); return r; }); }
    case "getAsInt": break;
  }
  void numOut;
  throw new CompileError(e ? e.ln : 0, `cannot find symbol\n  symbol:   method ${n}\n  location: interface Stream`);
}

/* ================= Collectors ================= */
function collectors(it: It, n: string, a: any[], e: Expr): JCollector {
  const fn = (f: any) => (x: any) => it.callFn(f, [x]);
  switch (n) {
    case "toList": case "toUnmodifiableList": return new JCollector((xs) => new JList("ArrayList", xs));
    case "toSet": case "toUnmodifiableSet": return new JCollector((xs) => { const s = new JSet("HashSet", "hash"); for (const x of xs) s.add(it, x); return s; });
    case "toCollection": return new JCollector((xs) => { const c = it.callFn(a[0], []); for (const x of xs) call(it, c, "add", [x], null); return c; });
    case "joining": return new JCollector((xs) => (a[1] ?? "") + xs.map((x) => it.jstr(x)).join(a[0] ?? "") + (a[2] ?? ""));
    case "counting": return new JCollector((xs) => BigInt(xs.length));
    case "summingInt": return new JCollector((xs) => xs.reduce((p, x) => (p + it.callFn(a[0], [x])) | 0, 0));
    case "summingLong": return new JCollector((xs) => xs.reduce((p, x) => p + BigInt(it.callFn(a[0], [x])), 0n));
    case "summingDouble": return new JCollector((xs) => new Dbl(xs.reduce((p, x) => p + numV(it.callFn(a[0], [x])), 0)));
    case "averagingInt": case "averagingDouble": case "averagingLong": return new JCollector((xs) => new Dbl(xs.length ? xs.reduce((p, x) => p + numV(it.callFn(a[0], [x])), 0) / xs.length : 0));
    case "minBy": case "maxBy": return new JCollector((xs) => { if (!xs.length) return new JOpt("Optional", null, false); let b = xs[0]; for (const x of xs.slice(1)) { const r = compareV(it, x, b, a[0]); if (n === "maxBy" ? r > 0 : r < 0) b = x; } return new JOpt("Optional", b, true); });
    case "mapping": { const f = fn(a[0]); return new JCollector((xs) => (a[1] as JCollector).f(xs.map(f))); }
    case "filtering": { const f = fn(a[0]); return new JCollector((xs) => (a[1] as JCollector).f(xs.filter(f))); }
    case "reducing": return new JCollector((xs) => xs.reduce((p, x) => it.callFn(a[1], [p, x]), a[0]));
    case "collectingAndThen": return new JCollector((xs) => it.callFn(a[1], [(a[0] as JCollector).f(xs)]));
    case "groupingBy": case "groupingByConcurrent": {
      const key = fn(a[0]);
      const down: JCollector = a.length === 3 ? a[2] : a.length === 2 ? a[1] : collectors(it, "toList", [], e);
      return new JCollector((xs) => {
        const m: JMap = a.length === 3 ? it.callFn(a[1], []) : new JMap("HashMap", "hash");
        const groups: [any, any[]][] = [];
        const tmp = new JMap("HashMap", "hash");
        for (const x of xs) {
          const k = key(x);
          if (k === null) it.throwJ("NullPointerException", "element cannot be mapped to a null key");
          const f = tmp.find(it, k);
          if (f) groups[f.v][1].push(x); else { tmp.put(it, k, groups.length); groups.push([k, [x]]); }
        }
        for (const [k, g] of groups) m.put(it, k, down.f(g));
        return m;
      });
    }
    case "partitioningBy": {
      const p = fn(a[0]);
      const down: JCollector = a[1] ?? collectors(it, "toList", [], e);
      return new JCollector((xs) => { const m = new JMap("Partition", "linked"); m.put(it, false, down.f(xs.filter((x) => !p(x)))); m.put(it, true, down.f(xs.filter((x) => p(x)))); m.jname = "Partition"; return m; });
    }
    case "toMap": {
      const kf = fn(a[0]), vf = fn(a[1]);
      return new JCollector((xs) => {
        const m: JMap = a.length === 4 ? it.callFn(a[3], []) : new JMap("HashMap", "hash");
        for (const x of xs) {
          const k = kf(x), v = vf(x);
          const f = m.find(it, k);
          if (f) {
            if (a.length < 3) it.throwJ("IllegalStateException", `Duplicate key ${it.jstr(k)} (attempted merging values ${it.jstr(f.v)} and ${it.jstr(v)})`);
            f.v = it.callFn(a[2], [f.v, v]);
          } else m.put(it, k, v);
        }
        return m;
      });
    }
  }
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   method ${n}\n  location: class Collectors`);
}

/* ================= pemanggilan statis kelas pustaka ================= */
const STATICS: Record<string, string[]> = {
  Math: ["abs", "max", "min", "pow", "sqrt", "cbrt", "round", "floor", "ceil", "random", "floorDiv", "floorMod", "hypot", "log", "log10", "exp", "signum", "toRadians", "toDegrees", "sin", "cos", "tan", "atan", "atan2", "asin", "acos", "addExact", "multiplyExact", "subtractExact", "incrementExact", "negateExact", "toIntExact", "rint", "clamp"],
  Integer: ["parseInt", "valueOf", "toString", "toBinaryString", "toHexString", "toOctalString", "compare", "sum", "max", "min", "bitCount", "signum", "reverse", "highestOneBit", "parseUnsignedInt", "hashCode"],
  String: ["valueOf", "join", "format", "copyValueOf"],
};
export function hasStatic(cls: string, n: string, _argc: number): boolean {
  if (STATICS[cls]) return STATICS[cls].includes(n);
  if (["Integer", "Long", "Double", "Character", "Boolean", "Float"].includes(cls)) return ["parseInt", "parseLong", "parseDouble", "valueOf", "toString", "compare", "sum", "max", "min", "isDigit", "isLetter", "isLetterOrDigit", "isUpperCase", "isLowerCase", "toUpperCase", "toLowerCase", "isWhitespace", "isAlphabetic", "getNumericValue", "parseBoolean", "isNaN", "hashCode", "toChars", "isSpaceChar"].includes(n) && !(n === "toString" && _argc === 1 && false);
  return ["Arrays", "Collections", "Objects", "List", "Set", "Map", "Stream", "IntStream", "Collectors", "Comparator", "Optional", "System", "Thread", "Executors", "LocalDate", "Files", "Paths", "Path", "Function", "CompletableFuture", "ThreadLocalRandom", "IO", "Duration", "Instant", "ChronoUnit", "Pattern", "Entry"].includes(cls);
}

function nfe(it: It, s: any, radix = 10): never {
  if (s === null) it.throwJ("NumberFormatException", "Cannot parse null string: null");
  it.throwJ("NumberFormatException", `For input string: "${s}"` + (radix !== 10 ? ` under radix ${radix}` : ""));
}
function parseIntJ(it: It, s: any, radix = 10, long = false): number | bigint {
  if (s === null) it.throwJ("NumberFormatException", "Cannot parse null string: null");
  const re = radix === 10 ? /^[+-]?\d+$/ : radix === 16 ? /^[+-]?[0-9a-fA-F]+$/ : radix === 2 ? /^[+-]?[01]+$/ : radix === 8 ? /^[+-]?[0-7]+$/ : /^[+-]?[0-9a-zA-Z]+$/;
  if (!re.test(s)) { if (s === "") it.throwJ("NumberFormatException", 'For input string: ""' + (radix !== 10 ? ` under radix ${radix}` : "")); nfe(it, s, radix); }
  const neg = s[0] === "-";
  const body = s.replace(/^[+-]/, "");
  let v = 0n;
  for (const ch of body.toLowerCase()) v = v * BigInt(radix) + BigInt(parseInt(ch, radix));
  if (neg) v = -v;
  if (long) { if (v > 9223372036854775807n || v < -9223372036854775808n) nfe(it, s, radix); return v; }
  if (v > 2147483647n || v < -2147483648n) nfe(it, s, radix);
  return Number(v);
}
function parseDoubleJ(it: It, s: any): number {
  if (s === null) it.throwJ("NullPointerException", null);
  const t = s.trim();
  if (t === "") it.throwJ("NumberFormatException", "empty String");
  if (!/^[+-]?(NaN|Infinity|((\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)[fFdD]?)$/.test(t)) it.throwJ("NumberFormatException", `For input string: "${s}"`);
  return parseFloat(t.replace(/[fFdD]$/, ""));
}

function isUpperJ(c: number) { const s = String.fromCharCode(c); return s !== s.toLowerCase() && s === s.toUpperCase(); }
function isLowerJ(c: number) { const s = String.fromCharCode(c); return s !== s.toUpperCase() && s === s.toLowerCase(); }

export function callStatic(it: It, cls: string, n: string, a: any[], e: Expr): any {
  const ci = (v: any) => (v instanceof Chr ? v.c : typeof v === "number" ? v : v);
  const nv = (v: any) => numV(v);
  const sameKind = (x: any, y: any) => (x instanceof Dbl || y instanceof Dbl ? "D" : x instanceof Flt || y instanceof Flt ? "F" : typeof x === "bigint" || typeof y === "bigint" ? "J" : "I");
  switch (cls) {
    case "Math": case "StrictMath":
      switch (n) {
        case "abs": { const x = a[0]; if (typeof x === "number") return x === -2147483648 ? x : Math.abs(x); if (typeof x === "bigint") return x < 0n ? BigInt.asIntN(64, -x) : x; if (x instanceof Chr) return x.c; return x instanceof Flt ? new Flt(Math.abs(x.v)) : new Dbl(Math.abs(x.v)); }
        case "max": case "min": {
          const k = sameKind(a[0], a[1]);
          if (k === "I") return Math[n](ci(a[0]), ci(a[1]));
          if (k === "J") { const x = BigInt(ci(a[0]) instanceof Object ? 0 : ci(a[0])), y = BigInt(ci(a[1]) instanceof Object ? 0 : ci(a[1])); return n === "max" ? (x > y ? x : y) : x < y ? x : y; }
          const r = Math[n](nv(a[0]), nv(a[1]));
          return k === "F" ? new Flt(r) : new Dbl(r);
        }
        case "pow": return new Dbl(Math.pow(nv(a[0]), nv(a[1])));
        case "sqrt": return new Dbl(Math.sqrt(nv(a[0])));
        case "cbrt": return new Dbl(Math.cbrt(nv(a[0])));
        case "round": { const x = a[0]; if (x instanceof Flt) return Math.floor(x.v + 0.5) | 0; const v = nv(x); if (Number.isNaN(v)) return 0n; return BigInt(Math.floor(v + 0.5)); }
        case "floor": return new Dbl(Math.floor(nv(a[0])));
        case "ceil": return new Dbl(Math.ceil(nv(a[0])));
        case "rint": { const v = nv(a[0]); const r = Math.round(v); return new Dbl(Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : r); }
        case "random": return new Dbl(Math.random());
        case "floorDiv": { if (typeof a[0] === "bigint" || typeof a[1] === "bigint") { const x = BigInt(a[0]), y = BigInt(a[1]); if (y === 0n) it.throwJ("ArithmeticException", "/ by zero"); const q = x / y; return (x % y !== 0n && (x < 0n) !== (y < 0n)) ? q - 1n : q; } if (a[1] === 0) it.throwJ("ArithmeticException", "/ by zero"); return Math.floor(a[0] / a[1]) | 0; }
        case "floorMod": { if (typeof a[0] === "bigint" || typeof a[1] === "bigint") { const x = BigInt(a[0]), y = BigInt(a[1]); if (y === 0n) it.throwJ("ArithmeticException", "/ by zero"); return ((x % y) + y) % y; } if (a[1] === 0) it.throwJ("ArithmeticException", "/ by zero"); return (((a[0] % a[1]) + a[1]) % a[1]) | 0; }
        case "hypot": return new Dbl(Math.hypot(nv(a[0]), nv(a[1])));
        case "log": return new Dbl(Math.log(nv(a[0])));
        case "log10": return new Dbl(Math.log10(nv(a[0])));
        case "exp": return new Dbl(Math.exp(nv(a[0])));
        case "signum": return a[0] instanceof Flt ? new Flt(Math.sign(a[0].v)) : new Dbl(Math.sign(nv(a[0])));
        case "toRadians": return new Dbl(nv(a[0]) / 180 * Math.PI);
        case "toDegrees": return new Dbl(nv(a[0]) * 180 / Math.PI);
        case "sin": case "cos": case "tan": case "atan": case "asin": case "acos": return new Dbl(Math[n](nv(a[0])));
        case "atan2": return new Dbl(Math.atan2(nv(a[0]), nv(a[1])));
        case "addExact": case "subtractExact": case "multiplyExact": {
          if (typeof a[0] === "bigint" || typeof a[1] === "bigint") {
            const x = BigInt(a[0]), y = BigInt(a[1]);
            const r = n === "addExact" ? x + y : n === "subtractExact" ? x - y : x * y;
            if (r !== BigInt.asIntN(64, r)) it.throwJ("ArithmeticException", "long overflow");
            return r;
          }
          const r = n === "addExact" ? a[0] + a[1] : n === "subtractExact" ? a[0] - a[1] : a[0] * a[1];
          if (r > 2147483647 || r < -2147483648 || !Number.isSafeInteger(r)) it.throwJ("ArithmeticException", "integer overflow");
          return r;
        }
        case "incrementExact": if (a[0] === 2147483647) it.throwJ("ArithmeticException", "integer overflow"); return a[0] + 1;
        case "negateExact": return -a[0] | 0;
        case "toIntExact": { const v = a[0] as bigint; if (v > 2147483647n || v < -2147483648n) it.throwJ("ArithmeticException", "integer overflow"); return Number(v); }
        case "clamp": { const v = nv(a[0]), lo = nv(a[1]), hi = nv(a[2]); const r = Math.min(Math.max(v, lo), hi); return a[1] instanceof Dbl ? new Dbl(r) : r; }
      }
      break;
    case "Integer": case "Long": case "Short": case "Byte": {
      const L = cls === "Long";
      switch (n) {
        case "parseInt": case "parseLong": case "parseShort": case "parseByte": return parseIntJ(it, a[0], a[1] ?? 10, L);
        case "valueOf": return typeof a[0] === "string" ? parseIntJ(it, a[0], a[1] ?? 10, L) : L ? BigInt(ci(a[0])) : ci(a[0]);
        case "toString": return a.length === 2 ? (BigInt(a[0])).toString(a[1]) : it.jstr(a[0]);
        case "toBinaryString": return (L ? BigInt.asUintN(64, a[0]) : a[0] >>> 0).toString(2);
        case "toHexString": return (L ? BigInt.asUintN(64, a[0]) : a[0] >>> 0).toString(16);
        case "toOctalString": return (L ? BigInt.asUintN(64, a[0]) : a[0] >>> 0).toString(8);
        case "compare": return a[0] < a[1] ? -1 : a[0] > a[1] ? 1 : 0;
        case "sum": return L ? BigInt.asIntN(64, a[0] + a[1]) : (a[0] + a[1]) | 0;
        case "max": return a[0] > a[1] ? a[0] : a[1];
        case "min": return a[0] < a[1] ? a[0] : a[1];
        case "bitCount": { let v = L ? BigInt.asUintN(64, a[0]) : BigInt(a[0] >>> 0); let c = 0; while (v) { c += Number(v & 1n); v >>= 1n; } return c; }
        case "signum": return Math.sign(Number(a[0]));
        case "hashCode": return hashOf(it, a[0]);
        case "reverse": { let v = a[0] >>> 0, r = 0; for (let i = 0; i < 32; i++) { r = (r << 1) | (v & 1); v >>>= 1; } return r | 0; }
        case "highestOneBit": return a[0] === 0 ? 0 : (1 << (31 - Math.clz32(a[0]))) | 0;
      }
      break;
    }
    case "Double": case "Float":
      switch (n) {
        case "parseDouble": case "valueOf": case "parseFloat": { const v = typeof a[0] === "string" ? parseDoubleJ(it, a[0]) : nv(a[0]); return cls === "Float" ? new Flt(Math.fround(v)) : new Dbl(v); }
        case "toString": return it.jstr(cls === "Float" ? new Flt(nv(a[0])) : new Dbl(nv(a[0])));
        case "compare": { const x = nv(a[0]), y = nv(a[1]); return x < y ? -1 : x > y ? 1 : 0; }
        case "isNaN": return Number.isNaN(nv(a[0]));
        case "isInfinite": return !Number.isFinite(nv(a[0])) && !Number.isNaN(nv(a[0]));
        case "isFinite": return Number.isFinite(nv(a[0]));
        case "sum": return new Dbl(nv(a[0]) + nv(a[1]));
        case "max": return new Dbl(Math.max(nv(a[0]), nv(a[1])));
        case "min": return new Dbl(Math.min(nv(a[0]), nv(a[1])));
        case "hashCode": return hashOf(it, new Dbl(nv(a[0])));
      }
      break;
    case "Boolean":
      switch (n) {
        case "parseBoolean": return typeof a[0] === "string" && a[0].toLowerCase() === "true";
        case "valueOf": return typeof a[0] === "string" ? a[0].toLowerCase() === "true" : a[0];
        case "toString": return String(a[0]);
        case "compare": return a[0] === a[1] ? 0 : a[0] ? 1 : -1;
        case "logicalAnd": return a[0] && a[1];
        case "logicalOr": return a[0] || a[1];
        case "logicalXor": return a[0] !== a[1];
      }
      break;
    case "Character": {
      const c = ci(a[0]);
      const ch = typeof c === "number" ? String.fromCharCode(c) : "";
      switch (n) {
        case "isDigit": return /\p{Nd}/u.test(ch);
        case "isLetter": return /\p{L}/u.test(ch);
        case "isLetterOrDigit": return /[\p{L}\p{Nd}]/u.test(ch);
        case "isAlphabetic": return /\p{Alphabetic}/u.test(ch);
        case "isUpperCase": return isUpperJ(c);
        case "isLowerCase": return isLowerJ(c);
        case "isWhitespace": return /[\t\n\u000B\f\r\u001C-\u001F]/.test(ch) || (/\s/.test(ch) && ch !== "\u00A0" && ch !== "\u2007" && ch !== "\u202F");
        case "isSpaceChar": return /\p{Zs}/u.test(ch);
        case "toUpperCase": { const u = ch.toUpperCase(); const r = u.length === 1 ? u.charCodeAt(0) : c; return a[0] instanceof Chr ? new Chr(r) : r; }
        case "toLowerCase": { const u = ch.toLowerCase(); const r = u.length === 1 ? u.charCodeAt(0) : c; return a[0] instanceof Chr ? new Chr(r) : r; }
        case "getNumericValue": { if (/[0-9]/.test(ch)) return c - 48; if (/[a-z]/i.test(ch)) return ch.toLowerCase().charCodeAt(0) - 87; return -1; }
        case "valueOf": return a[0];
        case "toString": return ch;
        case "compare": return ci(a[0]) - ci(a[1]);
        case "isAlphabeticc": return false;
        case "toChars": return new JArr(T("char"), [new Chr(c)]);
        case "hashCode": return c;
      }
      break;
    }
    case "String":
      switch (n) {
        case "valueOf": case "copyValueOf":
          if (a[0] instanceof JArr && a[0].et.n === "char") return a[0].a.slice(a[1] ?? 0, a.length > 2 ? a[1] + a[2] : undefined).map((x: Chr) => String.fromCharCode(x.c)).join("");
          return it.jstr(a[0]);
        case "join": {
          const sep = it.jstr(a[0]);
          const items = a.length === 2 && (a[1] instanceof LibObj || (a[1] instanceof JArr)) ? toArr(it, a[1]) : a.slice(1);
          return items.map((x) => it.jstr(x)).join(sep);
        }
        case "format": return format(it, a[0], a.slice(1));
      }
      break;
    case "System":
      switch (n) {
        case "currentTimeMillis": return BigInt(1765000000000 + it.steps.length);
        case "nanoTime": return BigInt(1000000 * (it.steps.length + 1));
        case "exit": throw new ExitSignal();
        case "arraycopy": {
          const [src, sp, dst, dp, len] = a;
          if (src === null || dst === null) it.throwJ("NullPointerException", null);
          if (sp < 0 || dp < 0 || len < 0 || sp + len > src.a.length || dp + len > dst.a.length) it.throwJ("ArrayIndexOutOfBoundsException", `arraycopy: last source index ${sp + len} out of bounds for length ${src.a.length}`);
          const tmp = src.a.slice(sp, sp + len);
          for (let i = 0; i < len; i++) dst.a[dp + i] = tmp[i];
          return undefined;
        }
        case "lineSeparator": return "\n";
        case "getProperty": return null;
        case "getenv": return null;
        case "identityHashCode": return it.idHash(a[0]);
        case "gc": return undefined;
      }
      break;
    case "IO":
      if (n === "println") { it.print((a.length ? it.jstr(a[0]) : "") + "\n"); return undefined; }
      if (n === "print") { it.print(it.jstr(a[0])); return undefined; }
      break;
    case "Objects":
      switch (n) {
        case "equals": return a[0] === null ? a[1] === null : equalsV(it, a[0], a[1]);
        case "hash": { const xs = a.length === 1 && a[0] instanceof JArr ? a[0].a : a; let h = 1; for (const x of xs) h = (Math.imul(31, h) + hashOf(it, x)) | 0; return h; }
        case "hashCode": return a[0] === null ? 0 : hashOf(it, a[0]);
        case "isNull": return a[0] === null;
        case "nonNull": return a[0] !== null;
        case "toString": return a[0] === null && a.length > 1 ? a[1] : it.jstr(a[0]);
        case "requireNonNull": if (a[0] === null) it.throwJ("NullPointerException", a.length > 1 ? (a[1] instanceof JFunc ? it.callFn(a[1], []) : a[1]) : null); return a[0];
        case "requireNonNullElse": return a[0] !== null ? a[0] : a[1];
        case "compare": return a[0] === a[1] ? 0 : compareV(it, a[0], a[1], a[2]);
        case "checkIndex": if (a[0] < 0 || a[0] >= a[1]) it.throwJ("IndexOutOfBoundsException", `Index ${a[0]} out of bounds for length ${a[1]}`); return a[0];
      }
      break;
    case "Arrays": return arraysCall(it, n, a, e);
    case "Collections": return collectionsCall(it, n, a, e);
    case "List":
      if (n === "of") { const xs = a.length === 1 && a[0] instanceof JArr ? a[0].a : a; if (xs.some((x: any) => x === null)) it.throwJ("NullPointerException", null); return new JList("ImmutableList", xs.slice(), "imm"); }
      if (n === "copyOf") return new JList("ImmutableList", toArr(it, a[0]), "imm");
      break;
    case "Set":
      if (n === "of" || n === "copyOf") {
        const xs = n === "copyOf" ? toArr(it, a[0]) : a.length === 1 && a[0] instanceof JArr ? a[0].a : a;
        const s = new JSet("ImmutableSet", "linked");
        for (const x of xs) { if (x === null) it.throwJ("NullPointerException", null); if (!s.add(it, x) && n === "of") it.throwJ("IllegalArgumentException", "duplicate element: " + it.jstr(x)); }
        s.m.imm = true;
        return s;
      }
      break;
    case "Map": case "Entry":
      if (n === "of") {
        const m = new JMap("ImmutableMap", "linked");
        for (let i = 0; i < a.length; i += 2) { if (m.find(it, a[i])) it.throwJ("IllegalArgumentException", "duplicate key: " + it.jstr(a[i])); m.put(it, a[i], a[i + 1]); }
        m.mode = "imm";
        m.imm = true;
        return m;
      }
      if (n === "entry") return new JEntry({ k: a[0], v: a[1], h: 0, seq: 0 }, null);
      if (n === "ofEntries") { const m = new JMap("ImmutableMap", "linked"); for (const x of (a.length === 1 && a[0] instanceof JArr ? a[0].a : a)) m.put(it, x.e.k, x.e.v); m.mode = "imm"; m.imm = true; return m; }
      if (n === "copyOf") { const m = new JMap("ImmutableMap", "linked"); for (const x of (a[0] as JMap).ordered()) m.put(it, x.k, x.v); m.mode = "imm"; m.imm = true; return m; }
      if (n === "comparingByKey") return new JFunc(2, ([x, y]) => compareV(it, x.e.k, y.e.k, a[0]));
      if (n === "comparingByValue") return new JFunc(2, ([x, y]) => compareV(it, x.e.v, y.e.v, a[0]));
      break;
    case "Stream":
      if (n === "of") return streamOf("obj", a.length === 1 && a[0] instanceof JArr ? a[0].a : a);
      if (n === "empty") return streamOf("obj", []);
      if (n === "iterate") {
        const seed = a[0];
        if (a.length === 3) return new JStream("obj", function* () { for (let x = seed; it.callFn(a[1], [x]); x = it.callFn(a[2], [x])) yield x; });
        return new JStream("obj", function* () { for (let x = seed; ; x = it.callFn(a[1], [x])) yield x; });
      }
      if (n === "generate") return new JStream("obj", function* () { for (;;) yield it.callFn(a[0], []); });
      if (n === "concat") { const s1 = a[0] as JStream, s2 = a[1] as JStream; return new JStream(s1.kind, function* () { yield* { [Symbol.iterator]: s1.src } as any; yield* { [Symbol.iterator]: s2.src } as any; }); }
      break;
    case "IntStream": case "LongStream": case "DoubleStream": {
      const k = cls === "IntStream" ? "int" : cls === "LongStream" ? "long" : "double";
      if (n === "range" || n === "rangeClosed") { const lo = Number(a[0]), hi = Number(a[1]) + (n === "rangeClosed" ? 1 : 0); return new JStream(k, function* () { for (let i = lo; i < hi; i++) yield k === "long" ? BigInt(i) : i; }); }
      if (n === "of") return streamOf(k, a.length === 1 && a[0] instanceof JArr ? a[0].a : a);
      if (n === "iterate") { const seed = a[0]; if (a.length === 3) return new JStream(k, function* () { for (let x = seed; it.callFn(a[1], [x]); x = it.callFn(a[2], [x])) yield x; }); return new JStream(k, function* () { for (let x = seed; ; x = it.callFn(a[1], [x])) yield x; }); }
      if (n === "empty") return streamOf(k, []);
      if (n === "generate") return new JStream(k, function* () { for (;;) yield it.callFn(a[0], []); });
      break;
    }
    case "Collectors": return collectors(it, n, a, e);
    case "Comparator":
      switch (n) {
        case "comparing": case "comparingInt": case "comparingDouble": case "comparingLong": return cmpComparing(it, a[0], a[1]);
        case "naturalOrder": return new JFunc(2, ([x, y]) => compareV(it, x, y));
        case "reverseOrder": return new JFunc(2, ([x, y]) => compareV(it, y, x));
        case "nullsFirst": case "nullsLast": return new JFunc(2, ([x, y]) => (x === null ? (y === null ? 0 : n === "nullsFirst" ? -1 : 1) : y === null ? (n === "nullsFirst" ? 1 : -1) : compareV(it, x, y, a[0])));
      }
      break;
    case "Function": case "UnaryOperator": if (n === "identity") return new JFunc(1, (x) => x[0]); break;
    case "BinaryOperator": if (n === "minBy" || n === "maxBy") return new JFunc(2, ([x, y]) => { const r = compareV(it, x, y, a[0]); return n === "minBy" ? (r <= 0 ? x : y) : r >= 0 ? x : y; }); break;
    case "Predicate": if (n === "not") return new JFunc(1, (x) => !it.callFn(a[0], x)); if (n === "isEqual") return new JFunc(1, (x) => equalsV(it, a[0], x[0])); break;
    case "Optional": case "OptionalInt": case "OptionalDouble":
      if (n === "of") { if (a[0] === null) it.throwJ("NullPointerException", null); return new JOpt(cls, a[0], true); }
      if (n === "ofNullable") return new JOpt("Optional", a[0], a[0] !== null);
      if (n === "empty") return new JOpt(cls, null, false);
      break;
    case "Thread":
      if (n === "sleep" || n === "onSpinWait" || n === "yield") return undefined;
      if (n === "currentThread") return currentThread;
      if (n === "ofVirtual" || n === "ofPlatform") return new JMisc("ThreadBuilder");
      if (n === "startVirtualThread") { const t = new JThread(a[0], ""); t.started = true; runThread(it, t); return t; }
      break;
    case "Executors": return new JExec();
    case "CompletableFuture":
      if (n === "supplyAsync") return new JFuture(it.callFn(a[0], []));
      if (n === "runAsync") { it.callFn(a[0], []); return new JFuture(null); }
      if (n === "completedFuture") return new JFuture(a[0]);
      if (n === "allOf") return new JFuture(null);
      break;
    case "ThreadLocalRandom": if (n === "current") return new JRandom(BigInt(Date.now())); break;
    case "LocalDate":
      if (n === "of") return new JMisc("LocalDate", new Date(Date.UTC(a[0], (a[1] instanceof JMisc ? ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].indexOf(a[1].data) + 1 : a[1]) - 1, a[2])));
      if (n === "parse") { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a[0]); if (!m) it.throwJ("DateTimeParseException", `Text '${a[0]}' could not be parsed at index 0`); return new JMisc("LocalDate", new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))); }
      if (n === "now") { const d = new Date(); return new JMisc("LocalDate", new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); }
      break;
    case "ChronoUnit": break;
    case "Duration": if (n === "ofSeconds") return new JMisc("Duration", a[0]); if (n === "ofMillis") return new JMisc("Duration", Number(a[0]) / 1000); break;
    case "TimeUnit": break;
  }
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   method ${n}(${a.map((x) => it.className(x, false)).join(",")})\n  location: class ${cls}`);
}
const currentThread = new JThread(null, "main");

export class ExitSignal extends Error { constructor() { super("exit"); } }

function arraysCall(it: It, n: string, a: any[], e: Expr): any {
  const arr = a[0] as JArr;
  const needArr = () => { if (arr === null) it.throwJ("NullPointerException", null); };
  switch (n) {
    case "toString": if (arr === null) return "null"; return "[" + arr.a.map((x) => it.jstr(x)).join(", ") + "]";
    case "deepToString": { const f = (v: any): string => (v instanceof JArr ? "[" + v.a.map(f).join(", ") + "]" : it.jstr(v)); return arr === null ? "null" : f(arr); }
    case "sort": {
      needArr();
      const from = typeof a[1] === "number" ? a[1] : 0, to = typeof a[2] === "number" ? a[2] : arr.a.length;
      const cmp = a.length === 2 && !(typeof a[1] === "number") ? a[1] : a.length === 4 ? a[3] : null;
      const part = arr.a.slice(from, to);
      if (!cmp && (arr.et.n === "double" || arr.et.n === "float")) part.sort((x: any, y: any) => x.v - y.v);
      else sortArr(it, part, cmp);
      arr.a.splice(from, part.length, ...part);
      return undefined;
    }
    case "fill": {
      if (a.length === 2) { needArr(); for (let i = 0; i < arr.a.length; i++) arr.a[i] = it.coerce(a[1], arr.et, null); return undefined; }
      if (a.length === 4) { for (let i = a[1]; i < a[2]; i++) arr.a[i] = it.coerce(a[3], arr.et, null); return undefined; }
      throw new CompileError(e.ln, `no suitable method found for fill(${a.map((x) => (x instanceof JArr ? x.et.n + "[]" : it.className(x, false))).join(",")})`);
    }
    case "copyOf": { needArr(); const n2 = a[1]; if (n2 < 0) it.throwJ("NegativeArraySizeException", String(n2)); const r = arr.a.slice(0, n2); while (r.length < n2) r.push(defaultOfT(arr.et)); return new JArr(arr.et, r); }
    case "copyOfRange": { const r = arr.a.slice(a[1], a[2]); while (r.length < a[2] - a[1]) r.push(defaultOfT(arr.et)); return new JArr(arr.et, r); }
    case "asList": { const xs = a.length === 1 && a[0] instanceof JArr && !["int", "double", "char", "long", "boolean"].includes(a[0].et.n) ? a[0].a : a; return new JList("ArraysList", xs, "size"); }
    case "equals": return a[0] === a[1] || (a[0] !== null && a[1] !== null && a[0].a.length === a[1].a.length && a[0].a.every((x: any, i: number) => equalsV(it, x, a[1].a[i])));
    case "deepEquals": { const f = (x: any, y: any): boolean => (x instanceof JArr && y instanceof JArr ? x.a.length === y.a.length && x.a.every((v, i) => f(v, y.a[i])) : equalsV(it, x, y)); return f(a[0], a[1]); }
    case "hashCode": { let h = 1; for (const x of arr.a) h = (Math.imul(31, h) + hashOf(it, x)) | 0; return h; }
    case "stream": { const k = arr.et.n === "int" ? "int" : arr.et.n === "double" ? "double" : arr.et.n === "long" ? "long" : "obj"; return streamOf(k, a.length === 3 ? arr.a.slice(a[1], a[2]) : arr.a.slice()); }
    case "binarySearch": { let lo = 0, hi = arr.a.length - 1; while (lo <= hi) { const m = (lo + hi) >>> 1; const c = compareV(it, arr.a[m], a[1]); if (c < 0) lo = m + 1; else if (c > 0) hi = m - 1; else return m; } return -(lo + 1); }
    case "setAll": for (let i = 0; i < arr.a.length; i++) arr.a[i] = it.coerce(it.callFn(a[1], [i]), arr.et, null); return undefined;
  }
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   method ${n}\n  location: class Arrays`);
}
function defaultOfT(t: TypeRef): any {
  if (t.dims > 0) return null;
  switch (t.n) { case "int": case "short": case "byte": return 0; case "long": return 0n; case "double": return new Dbl(0); case "float": return new Flt(0); case "char": return new Chr(0); case "boolean": return false; }
  return null;
}

function collectionsCall(it: It, n: string, a: any[], e: Expr): any {
  const l = a[0];
  switch (n) {
    case "sort": if (l.fixed === "imm") uoe(it); sortArr(it, l.a, a[1] ?? null); l.mod++; return undefined;
    case "reverse": l.a.reverse(); return undefined;
    case "shuffle": { const r = a[1] instanceof JRandom ? a[1] : new JRandom(BigInt(Date.now())); for (let i = l.a.length; i > 1; i--) { const j = r.nextInt(i); const t = l.a[i - 1]; l.a[i - 1] = l.a[j]; l.a[j] = t; } return undefined; }
    case "max": case "min": { const xs = toArr(it, l); if (!xs.length) it.throwJ("NoSuchElementException", null); let b = xs[0]; for (const x of xs.slice(1)) { const r = compareV(it, x, b, a[1]); if (n === "max" ? r > 0 : r < 0) b = x; } return b; }
    case "unmodifiableList": return new JList("UnmodifiableRandomAccessList", l.a, "imm");
    case "unmodifiableSet": { const s = new JSet("UnmodifiableSet", "linked"); s.m.ents = (l as JSet).m.ordered(); s.m.imm = true; return s; }
    case "unmodifiableMap": { const m = new JMap("UnmodifiableMap", "linked"); m.ents = (l as JMap).ordered(); m.imm = true; return m; }
    case "emptyList": return new JList("ImmutableList", [], "imm");
    case "emptyMap": { const m = new JMap("ImmutableMap", "imm"); m.imm = true; return m; }
    case "emptySet": return new JSet("ImmutableSet", "linked");
    case "singletonList": case "singleton": return new JList("ImmutableList", [a[0]], "imm");
    case "frequency": return toArr(it, l).filter((x) => equalsV(it, x, a[1])).length;
    case "swap": { const t = l.a[a[1]]; l.a[a[1]] = l.a[a[2]]; l.a[a[2]] = t; return undefined; }
    case "addAll": { for (const x of a.slice(1)) call(it, l, "add", [x], null); return true; }
    case "nCopies": return new JList("ImmutableList", new Array(a[0]).fill(a[1]), "imm");
    case "reverseOrder": return a.length ? new JFunc(2, ([x, y]) => compareV(it, y, x, a[0])) : new JFunc(2, ([x, y]) => compareV(it, y, x));
    case "synchronizedList": case "synchronizedMap": return l;
    case "binarySearch": { let lo = 0, hi = l.a.length - 1; while (lo <= hi) { const m = (lo + hi) >>> 1; const c = compareV(it, l.a[m], a[1]); if (c < 0) lo = m + 1; else if (c > 0) hi = m - 1; else return m; } return -(lo + 1); }
  }
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   method ${n}\n  location: class Collections`);
}

/* ================= new KelasPustaka(...) ================= */
export function newLib(it: It, tn: string, a: any[], e: Expr): any {
  const fromColl = (x: any) => (x instanceof LibObj || x instanceof JArr ? toArr(it, x) : null);
  switch (tn) {
    case "ArrayList": case "LinkedList": case "Vector": case "CopyOnWriteArrayList": {
      const l = new JList(tn === "Vector" || tn === "CopyOnWriteArrayList" ? tn : tn);
      if (a.length && typeof a[0] !== "number") l.a = fromColl(a[0]) || [];
      if (a.length && typeof a[0] === "number" && a[0] < 0) it.throwJ("IllegalArgumentException", "Illegal Capacity: " + a[0]);
      return l;
    }
    case "HashMap": case "LinkedHashMap": case "TreeMap": case "ConcurrentHashMap": case "Hashtable": case "EnumMap": {
      const m = new JMap(tn, tn === "LinkedHashMap" ? "linked" : tn === "TreeMap" ? "tree" : "hash");
      if (tn === "EnumMap") { m.mode = "tree"; m.cmp = null; }
      if (a.length && typeof a[0] === "number") { let c = 1; while (c < a[0]) c *= 2; m.cap = Math.max(1, c); }
      else if (a.length && a[0] instanceof JMap) { const src = a[0] as JMap; if (m.mode === "hash") { let c = 1; const need = Math.ceil(src.ents.length / 0.75) + 1; while (c < need) c *= 2; m.cap = Math.max(16, c); } for (const x of src.ordered()) m.put(it, x.k, x.v); }
      else if (a.length && (a[0] instanceof JFunc || a[0] instanceof JObj)) m.cmp = a[0];
      return m;
    }
    case "HashSet": case "LinkedHashSet": case "TreeSet": {
      const s = new JSet(tn, tn === "LinkedHashSet" ? "linked" : tn === "TreeSet" ? "tree" : "hash");
      if (a.length && typeof a[0] === "number") { let c = 1; while (c < a[0]) c *= 2; s.m.cap = Math.max(1, c); }
      else if (a.length && (a[0] instanceof JFunc || (a[0] instanceof JObj && !(a[0] instanceof LibObj)))) s.m.cmp = a[0];
      else if (a.length) { const xs = fromColl(a[0]) || []; if (s.m.mode === "hash") { let c = 1; const need = Math.max(Math.floor(xs.length / 0.75) + 1, 16); while (c < need) c *= 2; s.m.cap = c; } for (const x of xs) s.add(it, x); }
      return s;
    }
    case "ArrayDeque": case "Stack": { const d = new JDeque(tn); if (a.length && typeof a[0] !== "number") d.a = fromColl(a[0]) || []; return d; }
    case "PriorityQueue": {
      let cmp: any = null, init: any[] = [];
      for (const x of a) { if (x instanceof JFunc || x instanceof JObj) cmp = x; else if (x instanceof LibObj) init = toArr(it, x); }
      const q = new JPQ(cmp);
      for (const x of init) pqCall(it, q, "add", [x], e);
      return q;
    }
    case "StringBuilder": case "StringBuffer": { const sb = new JSB(a.length && typeof a[0] !== "number" ? it.jstr(a[0]) : ""); sb.jname = tn; return sb; }
    case "String": {
      if (!a.length) return "";
      if (a[0] instanceof JArr) return a[0].a.slice(a[1] ?? 0, a.length > 2 ? a[1] + a[2] : undefined).map((c: Chr) => String.fromCharCode(c.c)).join("");
      return it.jstr(a[0]);
    }
    case "Object": { const o = new JObj(it.B.Object); return o; }
    case "Random": return new JRandom(a.length ? BigInt(a[0]) : BigInt(Date.now()) ^ 0x5DEECE66Dn);
    case "Scanner": return new JScanner(typeof a[0] === "string" ? a[0] : null);
    case "AtomicInteger": return new JAtomic("AtomicInteger", a.length ? a[0] : 0);
    case "AtomicLong": return new JAtomic("AtomicLong", a.length ? BigInt(a[0]) : 0n);
    case "AtomicBoolean": return new JAtomic("AtomicBoolean", a.length ? a[0] : false);
    case "Thread": { const t = new JThread(a.find((x) => x instanceof JFunc || x instanceof JObj) ?? null, typeof a[a.length - 1] === "string" ? a[a.length - 1] : "Thread-" + threadN++); return t; }
    case "Integer": return typeof a[0] === "string" ? parseIntJ(it, a[0]) : a[0];
    case "Double": return new Dbl(typeof a[0] === "string" ? parseDoubleJ(it, a[0]) : numV(a[0]));
    case "ReentrantLock": case "Semaphore": case "CountDownLatch": case "Object\u200b": return new JMisc(tn);
    case "SimpleDateFormat": case "DecimalFormat": return new JMisc(tn, a[0]);
  }
  const rc = it.B.classes.get(tn);
  if (rc && rc.isSub(it.B.Throwable)) { const o = new JObj(rc); it.B.ctorBuiltin(o, rc, a); return o; }
  throw new CompileError(e.ln, `cannot find symbol\n  symbol:   class ${tn}`);
}
let threadN = 0;
export function resetLib() { threadN = 0; }
void cf;
