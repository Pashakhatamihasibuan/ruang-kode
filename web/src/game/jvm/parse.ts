/* Pengurai Java (subset yang dipakai di pelajaran) untuk interpreter visualisasi di browser.
   Menghasilkan AST sederhana; semua node membawa nomor baris (ln) agar langkah bisa direkam per baris. */
/* eslint-disable @typescript-eslint/no-explicit-any */

export class CompileError extends Error {
  constructor(public ln: number, msg: string) { super(msg); }
}

export interface Tok { t: "id" | "kw" | "num" | "str" | "chr" | "op" | "eof"; v: string; ln: number; pos: number; tb?: boolean }

const KW = new Set(("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null").split(" "));
const OPS = [">>>=", "<<=", ">>=", ">>>", "...", "->", "::", "++", "--", "&&", "||", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<",
  "(", ")", "{", "}", "[", "]", ";", ",", ".", "@", "=", ">", "<", "!", "~", "?", ":", "+", "-", "*", "/", "&", "|", "^", "%"];

export function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, ln = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "\n") { ln++; i++; continue; }
    if (c === " " || c === "\t" || c === "\r" || c === "\f") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") ln++; i++; }
      if (i >= n) throw new CompileError(ln, "unclosed comment");
      i += 2; continue;
    }
    const st = i, sl = ln;
    if (/[A-Za-z_$]/.test(c) || c.charCodeAt(0) > 127) {
      while (i < n && (/[\w$]/.test(src[i]) || src.charCodeAt(i) > 127)) i++;
      const w = src.slice(st, i);
      out.push({ t: KW.has(w) ? "kw" : "id", v: w, ln: sl, pos: st });
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
      if (c === "0" && /[xXbB]/.test(src[i + 1] || "")) {
        i += 2;
        while (i < n && /[0-9a-fA-F_]/.test(src[i])) i++;
        if (/[lL]/.test(src[i] || "")) i++;
      } else {
        while (i < n && /[0-9_]/.test(src[i])) i++;
        if (src[i] === "." && /[0-9]/.test(src[i + 1] || "")) { i++; while (i < n && /[0-9_]/.test(src[i])) i++; }
        else if (src[i] === "." && !/[A-Za-z_]/.test(src[i + 1] || "")) i++;
        if (/[eE]/.test(src[i] || "")) { i++; if (/[+-]/.test(src[i])) i++; while (i < n && /[0-9]/.test(src[i])) i++; }
        if (/[lLfFdD]/.test(src[i] || "")) i++;
      }
      out.push({ t: "num", v: src.slice(st, i), ln: sl, pos: st });
      continue;
    }
    if (c === '"') {
      if (src.startsWith('"""', i)) {
        i += 3;
        while (i < n && src[i] !== "\n") i++;
        i++; ln++;
        const bs = i;
        while (i < n && !src.startsWith('"""', i)) { if (src[i] === "\\") i++; if (src[i] === "\n") ln++; i++; }
        if (i >= n) throw new CompileError(sl, "unclosed text block");
        const raw = src.slice(bs, i);
        i += 3;
        out.push({ t: "str", v: textBlock(raw), ln: sl, pos: st, tb: true });
        continue;
      }
      i++;
      let s = "";
      while (i < n && src[i] !== '"') {
        if (src[i] === "\n") throw new CompileError(sl, "unclosed string literal");
        if (src[i] === "\\") { const [ch, k] = esc(src, i); s += ch; i = k; } else s += src[i++];
      }
      if (i >= n) throw new CompileError(sl, "unclosed string literal");
      i++;
      out.push({ t: "str", v: s, ln: sl, pos: st });
      continue;
    }
    if (c === "'") {
      i++;
      let s = "";
      if (src[i] === "\\") { const [ch, k] = esc(src, i); s = ch; i = k; } else s = src[i++];
      if (src[i] !== "'") throw new CompileError(sl, "unclosed character literal");
      i++;
      out.push({ t: "chr", v: s, ln: sl, pos: st });
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new CompileError(ln, `illegal character: '${c}'`);
    out.push({ t: "op", v: op, ln: sl, pos: st });
    i += op.length;
  }
  out.push({ t: "eof", v: "<EOF>", ln, pos: n });
  return out;
}

function esc(s: string, i: number): [string, number] {
  const c = s[i + 1];
  const m: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", s: " ", "0": "\0", "\\": "\\", "'": "'", '"': '"' };
  if (c === "u") { let k = i + 1; while (s[k] === "u") k++; return [String.fromCharCode(parseInt(s.slice(k, k + 4), 16)), k + 4]; }
  if (/[0-7]/.test(c) && /[0-7]/.test(s[i + 2] || "")) { let k = i + 1, v = ""; while (k < i + 4 && /[0-7]/.test(s[k])) v += s[k++]; return [String.fromCharCode(parseInt(v, 8)), k]; }
  if (c in m) return [m[c], i + 2];
  throw new CompileError(0, "illegal escape character");
}

function textBlock(raw: string): string {
  const lines = raw.split("\n");
  const last = lines[lines.length - 1];
  const closingOnOwn = last.trim() === "";
  const sig = lines.filter((l, k) => l.trim() !== "" || (k === lines.length - 1));
  const ind = Math.min(...sig.map((l) => (l.trim() === "" && l !== last ? Infinity : l.match(/^[ \t]*/)![0].length)));
  let out = lines.map((l) => l.slice(Math.min(ind, l.length)).replace(/[ \t]+$/, "")).join("\n");
  if (closingOnOwn) out = out.replace(/[^\n]*$/, "");
  return out.replace(/\\(.)/gs, (_m, ch) => esc("\\" + ch + "  ", 0)[0]);
}

/* ---------- AST ---------- */
export interface TypeRef { n: string; args?: TypeRef[]; dims: number; ln: number }
export type Expr = any;
export type Stmt = any;
export interface Param { type: TypeRef; name: string; varargs?: boolean; final?: boolean }
export interface MethodDecl {
  name: string; params: Param[]; ret: TypeRef | null; body: Stmt | null; isStatic: boolean; isAbstract: boolean; isDefault?: boolean;
  ctor: boolean; ln: number; endLn: number; mods: Set<string>; cls?: ClassDecl; synthetic?: string; firstLn?: number;
}
export interface FieldDecl { name: string; type: TypeRef; init: Expr | null; isStatic: boolean; mods: Set<string>; ln: number }
export interface ClassDecl {
  kind: "class" | "interface" | "enum" | "record"; name: string; ext: TypeRef | null; impls: TypeRef[]; tparams: string[];
  fields: FieldDecl[]; methods: MethodDecl[]; inits: { isStatic: boolean; body: Stmt; ln: number }[]; inner: ClassDecl[];
  consts?: { name: string; args: Expr[]; body: ClassDecl | null; ln: number }[]; comps?: Param[]; mods: Set<string>; ln: number; endLn: number;
  local?: boolean; anon?: boolean; outer?: ClassDecl | null; bin?: string;
}

const PRIM = new Set(["int", "long", "double", "float", "boolean", "char", "byte", "short", "void"]);
const ASSIGN_OPS = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);
const MODS = new Set(["public", "private", "protected", "static", "final", "abstract", "native", "synchronized", "transient", "volatile", "strictfp", "default", "sealed", "non-sealed"]);
const BIN_PREC: Record<string, number> = { "||": 1, "&&": 2, "|": 3, "^": 4, "&": 5, "==": 6, "!=": 6, "<": 7, ">": 7, "<=": 7, ">=": 7, instanceof: 7, "<<": 8, ">>": 8, ">>>": 8, "+": 9, "-": 9, "*": 10, "/": 10, "%": 10 };

export class Parser {
  p = 0;
  constructor(public toks: Tok[]) {}
  get cur() { return this.toks[this.p]; }
  peek(k = 1) { return this.toks[Math.min(this.p + k, this.toks.length - 1)]; }
  is(v: string, k = 0) { const t = this.peek(k); return (t.t === "op" || t.t === "kw" || (t.t === "id" && (v === "record" || v === "var" || v === "yield" || v === "sealed" || v === "permits"))) && t.v === v; }
  eat(v: string) { if (this.is(v)) { this.p++; return true; } return false; }
  expect(v: string): Tok {
    if (!this.is(v)) {
      const t = this.cur;
      const prev = this.toks[this.p - 1];
      const ln = v === ";" && prev ? prev.ln : t.ln;
      throw new CompileError(ln, `'${v}' expected`);
    }
    return this.toks[this.p++];
  }
  ident(): string {
    const t = this.cur;
    if (t.t !== "id") throw new CompileError(t.ln, "<identifier> expected");
    this.p++;
    return t.v;
  }

  /* ---------- unit ---------- */
  unit(): ClassDecl[] {
    const out: ClassDecl[] = [];
    if (this.is("package")) { while (!this.is(";")) this.p++; this.p++; }
    while (this.is("import")) { while (!this.is(";") && this.cur.t !== "eof") this.p++; this.expect(";"); }
    while (this.cur.t !== "eof") {
      if (this.eat(";")) continue;
      const mods = this.mods();
      out.push(this.typeDecl(mods, null));
    }
    return out;
  }

  mods(): Set<string> {
    const m = new Set<string>();
    for (;;) {
      const t = this.cur;
      if (t.t === "op" && t.v === "@" && !(this.peek().t === "kw" && this.peek().v === "interface")) { this.annotation(); continue; }
      if ((t.t === "kw" || t.t === "id") && MODS.has(t.v) && !(t.v === "default" && (this.is(":", 1) || this.is("->", 1)))) {
        if (t.t === "id" && t.v === "sealed" && !(this.peek().t === "kw" || this.peek().t === "id")) break;
        m.add(t.v); this.p++; continue;
      }
      if (t.t === "id" && t.v === "non" && this.is("-", 1)) { this.p += 3; continue; }
      break;
    }
    return m;
  }

  annotation() {
    this.expect("@");
    this.qualName();
    if (this.is("(")) { let d = 0; do { if (this.is("(")) d++; else if (this.is(")")) d--; this.p++; } while (d > 0 && this.cur.t !== "eof"); }
  }

  qualName(): string { let n = this.ident(); while (this.is(".") && this.peek().t === "id") { this.p++; n += "." + this.ident(); } return n; }

  typeDecl(mods: Set<string>, outer: ClassDecl | null): ClassDecl {
    const t = this.cur;
    let kind: ClassDecl["kind"];
    if (this.eat("class")) kind = "class";
    else if (this.is("@") && this.peek().v === "interface") { this.p += 2; return this.annoDecl(mods, outer, t.ln); }
    else if (this.eat("interface")) kind = "interface";
    else if (this.eat("enum")) kind = "enum";
    else if (t.t === "id" && t.v === "record") { this.p++; kind = "record"; }
    else throw new CompileError(t.ln, "class, interface, enum, or record expected");
    const name = this.ident();
    const c: ClassDecl = { kind, name, ext: null, impls: [], tparams: [], fields: [], methods: [], inits: [], inner: [], mods, ln: t.ln, endLn: t.ln, outer };
    if (this.is("<")) c.tparams = this.typeParams();
    if (kind === "record") {
      this.expect("(");
      c.comps = [];
      while (!this.is(")")) { this.mods(); const ty = this.type(); c.comps.push({ type: ty, name: this.ident() }); if (!this.eat(",")) break; }
      this.expect(")");
    }
    if (this.eat("extends")) {
      if (kind === "interface") { c.impls.push(this.type()); while (this.eat(",")) c.impls.push(this.type()); }
      else c.ext = this.type();
    }
    if (this.eat("implements")) { c.impls.push(this.type()); while (this.eat(",")) c.impls.push(this.type()); }
    if (this.cur.t === "id" && this.cur.v === "permits") { this.p++; this.type(); while (this.eat(",")) this.type(); }
    this.classBody(c);
    return c;
  }

  annoDecl(mods: Set<string>, outer: ClassDecl | null, ln: number): ClassDecl {
    const name = this.ident();
    const c: ClassDecl = { kind: "interface", name, ext: null, impls: [], tparams: [], fields: [], methods: [], inits: [], inner: [], mods, ln, endLn: ln, outer };
    this.expect("{");
    let d = 1;
    while (d > 0 && this.cur.t !== "eof") { if (this.is("{")) d++; else if (this.is("}")) d--; if (d > 0) this.p++; }
    c.endLn = this.expect("}").ln;
    return c;
  }

  typeParams(): string[] {
    const out: string[] = [];
    this.expect("<");
    let d = 1;
    let expectName = true;
    while (d > 0 && this.cur.t !== "eof") {
      if (this.is("<")) d++;
      else if (this.is(">")) d--;
      else if (this.is(">>")) d -= 2;
      else if (this.is(",") && d === 1) { expectName = true; this.p++; continue; }
      else if (expectName && d === 1 && this.cur.t === "id") { out.push(this.cur.v); expectName = false; }
      this.p++;
    }
    return out;
  }

  classBody(c: ClassDecl) {
    this.expect("{");
    if (c.kind === "enum") {
      c.consts = [];
      while (this.cur.t === "id") {
        this.mods();
        const ln = this.cur.ln;
        const name = this.ident();
        let args: Expr[] = [];
        if (this.is("(")) args = this.args();
        let body: ClassDecl | null = null;
        if (this.is("{")) {
          body = { kind: "class", name: "", ext: null, impls: [], tparams: [], fields: [], methods: [], inits: [], inner: [], mods: new Set(), ln, endLn: ln, outer: c, anon: true };
          this.classBody(body);
        }
        c.consts.push({ name, args, body, ln });
        if (!this.eat(",")) break;
      }
      this.eat(";");
    }
    while (!this.is("}")) {
      if (this.cur.t === "eof") throw new CompileError(this.cur.ln, "reached end of file while parsing");
      if (this.eat(";")) continue;
      this.member(c);
    }
    c.endLn = this.expect("}").ln;
  }

  member(c: ClassDecl) {
    const ln0 = this.cur.ln;
    if (this.is("{")) { c.inits.push({ isStatic: false, body: this.block(), ln: ln0 }); return; }
    if (this.is("static") && this.is("{", 1)) { this.p++; c.inits.push({ isStatic: true, body: this.block(), ln: ln0 }); return; }
    const mods = this.mods();
    if (c.kind === "interface") { if (!mods.has("default") && !mods.has("static") && !mods.has("private")) mods.add("abstract"); }
    if (this.is("class") || this.is("interface") || this.is("enum") || (this.cur.t === "id" && this.cur.v === "record" && this.peek().t === "id") || (this.is("@") && this.peek().v === "interface")) {
      const ic = this.typeDecl(mods, c);
      if (c.kind === "interface" || ic.kind !== "class") mods.add("static");
      c.inner.push(ic);
      return;
    }
    let tparams: string[] = [];
    if (this.is("<")) tparams = this.typeParams();
    const ln = this.cur.ln;
    // konstruktor
    if (this.cur.t === "id" && this.cur.v === c.name && this.is("(", 1)) {
      this.p++;
      const params = this.params();
      this.throwsClause();
      const body = this.block();
      c.methods.push({ name: "<init>", params, ret: null, body, isStatic: false, isAbstract: false, ctor: true, ln, endLn: body.endLn, mods });
      return;
    }
    // konstruktor ringkas record
    if (c.kind === "record" && this.cur.t === "id" && this.cur.v === c.name && this.is("{", 1)) {
      this.p++;
      const body = this.block();
      c.methods.push({ name: "<init>", params: [], ret: null, body, isStatic: false, isAbstract: false, ctor: true, ln, endLn: body.endLn, mods, synthetic: "compact" });
      return;
    }
    const ret = this.type();
    const name = this.ident();
    if (this.is("(")) {
      const params = this.params();
      let dims = 0;
      while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
      if (dims) ret.dims += dims;
      this.throwsClause();
      let body: Stmt | null = null;
      if (this.is("{")) body = this.block();
      else if (this.eat("default")) { this.expr(); this.expect(";"); }
      else this.expect(";");
      const isStatic = mods.has("static");
      c.methods.push({ name, params, ret, body, isStatic, isAbstract: !body, ctor: false, ln, endLn: body ? body.endLn : ln, mods, isDefault: mods.has("default") });
      void tparams;
      return;
    }
    // field
    let nm = name;
    for (;;) {
      const fl = this.toks[this.p - 1].ln;
      let dims = 0;
      while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
      const ty = dims ? { ...ret, dims: ret.dims + dims } : ret;
      let init: Expr | null = null;
      if (this.eat("=")) init = this.is("{") ? this.arrInit(ty) : this.expr();
      c.fields.push({ name: nm, type: ty, init, isStatic: mods.has("static") || c.kind === "interface", mods, ln: fl });
      if (!this.eat(",")) break;
      nm = this.ident();
    }
    this.expect(";");
  }

  throwsClause() { if (this.eat("throws")) { this.type(); while (this.eat(",")) this.type(); } }

  params(): Param[] {
    this.expect("(");
    const out: Param[] = [];
    while (!this.is(")")) {
      const m = this.mods();
      const type = this.type();
      let varargs = false;
      if (this.eat("...")) { varargs = true; type.dims++; }
      const name = this.ident();
      while (this.is("[") && this.is("]", 1)) { this.p += 2; type.dims++; }
      out.push({ type, name, varargs, final: m.has("final") });
      if (!this.eat(",")) break;
    }
    this.expect(")");
    return out;
  }

  /* ---------- tipe ---------- */
  type(): TypeRef {
    const t = this.cur;
    while (this.is("@")) this.annotation();
    let n: string;
    if (this.cur.t === "kw" && PRIM.has(this.cur.v)) { n = this.cur.v; this.p++; }
    else if (this.cur.t === "id" || this.is("?")) {
      if (this.is("?")) { this.p++; if (this.eat("extends") || this.eat("super")) return this.type(); return { n: "Object", dims: 0, ln: t.ln }; }
      n = this.ident();
      let args: TypeRef[] | undefined;
      for (;;) {
        if (this.is("<")) args = this.typeArgs();
        if (this.is(".") && this.peek().t === "id") { this.p++; n = this.ident(); continue; }
        break;
      }
      let dims = 0;
      while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
      return { n, args, dims, ln: t.ln };
    } else throw new CompileError(t.ln, "<identifier> expected");
    let dims = 0;
    while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
    return { n, dims, ln: t.ln };
  }

  typeArgs(): TypeRef[] {
    this.expect("<");
    const out: TypeRef[] = [];
    if (this.is(">")) { this.p++; return out; }
    for (;;) {
      out.push(this.type());
      if (this.eat(",")) continue;
      break;
    }
    this.closeAngle();
    return out;
  }

  closeAngle() {
    const t = this.cur;
    if (t.t === "op" && t.v === ">") { this.p++; return; }
    if (t.t === "op" && (t.v === ">>" || t.v === ">>>")) {
      // pecah token >> menjadi > >
      this.toks[this.p] = { ...t, v: t.v.slice(1), pos: t.pos + 1 };
      return;
    }
    if (t.t === "op" && (t.v === ">=" || t.v === ">>=")) { this.toks[this.p] = { ...t, v: t.v.slice(1), pos: t.pos + 1 }; return; }
    throw new CompileError(t.ln, "'>' expected");
  }

  /** Coba urai tipe tanpa melempar; kembalikan null bila bukan tipe. */
  tryType(): TypeRef | null {
    const save = this.p, saveToks = this.toks.slice(save, save + 40);
    try { return this.type(); } catch { this.p = save; for (let i = 0; i < saveToks.length; i++) this.toks[save + i] = saveToks[i]; return null; }
  }
  restore(save: number, saved: Tok[]) { this.p = save; for (let i = 0; i < saved.length; i++) this.toks[save + i] = saved[i]; }

  /** Apakah posisi sekarang awal deklarasi variabel lokal (Tipe nama ...)? */
  isLocalDecl(): boolean {
    const t = this.cur;
    if (t.t === "kw" && PRIM.has(t.v) && t.v !== "void") return true;
    if (t.t === "kw" && t.v === "final") return true;
    if (t.t === "op" && t.v === "@") return true;
    if (t.t !== "id") return false;
    const save = this.p, saved = this.toks.slice(save, save + 60);
    try {
      this.type();
      const ok = this.cur.t === "id" && (this.is("=", 1) || this.is(";", 1) || this.is(",", 1) || this.is(":", 1) || this.is("[", 1) || this.is(")", 1));
      return ok;
    } catch { return false; } finally { this.restore(save, saved); }
  }

  /* ---------- pernyataan ---------- */
  block(): Stmt {
    const ln = this.expect("{").ln;
    const body: Stmt[] = [];
    while (!this.is("}")) {
      if (this.cur.t === "eof") throw new CompileError(this.cur.ln, "reached end of file while parsing");
      body.push(this.stmt());
    }
    const endLn = this.expect("}").ln;
    return { k: "block", body, ln, endLn };
  }

  stmt(): Stmt {
    const t = this.cur;
    const ln = t.ln;
    if (t.t === "op" && t.v === "{") return this.block();
    if (t.t === "op" && t.v === ";") { this.p++; return { k: "empty", ln }; }
    if (t.t === "id" && this.is(":", 1) && !this.is("::", 1)) { this.p += 2; return { k: "label", name: t.v, body: this.stmt(), ln }; }
    if (t.t === "kw") {
      switch (t.v) {
        case "if": {
          this.p++; this.expect("(");
          const c = this.expr(); this.expect(")");
          const a = this.stmt();
          let b = null, elseLn = 0;
          if (this.is("else")) { elseLn = this.cur.ln; this.p++; b = this.stmt(); }
          return { k: "if", c, a, b, ln, elseLn };
        }
        case "while": {
          this.p++; this.expect("(");
          const c = this.expr(); this.expect(")");
          return { k: "while", c, body: this.stmt(), ln };
        }
        case "do": {
          this.p++;
          const body = this.stmt();
          const wl = this.cur.ln;
          this.expect("while"); this.expect("(");
          const c = this.expr(); this.expect(")"); this.expect(";");
          return { k: "do", c, body, ln, wl };
        }
        case "for": {
          this.p++; this.expect("(");
          if (this.isLocalDecl()) {
            const save = this.p, saved = this.toks.slice(save, save + 60);
            const m = this.mods();
            const ty = this.type();
            const name = this.ident();
            if (this.eat(":")) {
              const e = this.expr(); this.expect(")");
              return { k: "foreach", type: ty, name, e, body: this.stmt(), ln, final: m.has("final") };
            }
            this.restore(save, saved);
          }
          let init: Stmt[] = [];
          if (!this.is(";")) {
            if (this.isLocalDecl()) init = [this.localDecl()];
            else { init.push({ k: "expr", e: this.expr(), ln: this.cur.ln }); while (this.eat(",")) init.push({ k: "expr", e: this.expr(), ln: this.cur.ln }); }
          }
          this.expect(";");
          const c = this.is(";") ? null : this.expr();
          this.expect(";");
          const upd: Expr[] = [];
          if (!this.is(")")) { upd.push(this.expr()); while (this.eat(",")) upd.push(this.expr()); }
          this.expect(")");
          return { k: "for", init, c, upd, body: this.stmt(), ln };
        }
        case "return": {
          this.p++;
          const e = this.is(";") ? null : this.expr();
          this.expect(";");
          return { k: "ret", e, ln };
        }
        case "break": { this.p++; const lab = this.cur.t === "id" ? this.ident() : null; this.expect(";"); return { k: "brk", lab, ln }; }
        case "continue": { this.p++; const lab = this.cur.t === "id" ? this.ident() : null; this.expect(";"); return { k: "cont", lab, ln }; }
        case "throw": { this.p++; const e = this.expr(); this.expect(";"); return { k: "throw", e, ln }; }
        case "try": return this.tryStmt();
        case "switch": {
          const sw = this.switchBody(false);
          return { ...sw, k: "switch", ln };
        }
        case "synchronized": { this.p++; this.expect("("); const e = this.expr(); this.expect(")"); return { k: "sync", e, body: this.block(), ln }; }
        case "assert": { this.p++; const c = this.expr(); let m = null; if (this.eat(":")) m = this.expr(); this.expect(";"); return { k: "assert", c, m, ln }; }
        case "class": case "interface": case "enum": case "abstract": case "static": {
          if (t.v === "static" || t.v === "abstract") { if (!(this.is("class", 1) || this.is("interface", 1))) break; }
          const mods = this.mods();
          const c = this.typeDecl(mods, null);
          c.local = true;
          return { k: "lclass", c, ln };
        }
        case "final": {
          if (this.is("class", 1)) { const mods = this.mods(); const c = this.typeDecl(mods, null); c.local = true; return { k: "lclass", c, ln }; }
          break;
        }
        default: break;
      }
    }
    if (t.t === "id" && t.v === "record" && this.peek().t === "id" && (this.is("(", 2) || this.is("<", 2))) {
      const c = this.typeDecl(new Set(), null); c.local = true; return { k: "lclass", c, ln };
    }
    if (t.t === "id" && t.v === "yield" && !this.is("=", 1) && !this.is("(", 1) && !this.is(".", 1)) {
      this.p++; const e = this.expr(); this.expect(";"); return { k: "yield", e, ln };
    }
    if (this.isLocalDecl()) { const d = this.localDecl(); this.expect(";"); return d; }
    const e = this.expr();
    if (!isStmtExpr(e)) throw new CompileError(ln, "not a statement");
    this.expect(";");
    return { k: "expr", e, ln };
  }

  localDecl(): Stmt {
    const ln = this.cur.ln;
    const m = this.mods();
    const type = this.type();
    const decls: { name: string; dims: number; init: Expr | null; ln: number }[] = [];
    for (;;) {
      const dl = this.cur.ln;
      const name = this.ident();
      let dims = 0;
      while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
      let init: Expr | null = null;
      if (this.eat("=")) init = this.is("{") ? this.arrInit({ ...type, dims: type.dims + dims }) : this.expr();
      decls.push({ name, dims, init, ln: dl });
      if (!this.eat(",")) break;
    }
    return { k: "local", type, decls, ln, final: m.has("final") };
  }

  tryStmt(): Stmt {
    const ln = this.cur.ln;
    this.expect("try");
    const res: Stmt[] = [];
    if (this.eat("(")) {
      while (!this.is(")")) {
        if (this.isLocalDecl()) { const d = this.localDecl(); res.push(d); }
        else res.push({ k: "expr", e: this.expr(), ln: this.cur.ln });
        if (!this.eat(";")) break;
      }
      this.expect(")");
    }
    const block = this.block();
    const catches: { types: TypeRef[]; name: string; body: Stmt; ln: number }[] = [];
    while (this.is("catch")) {
      const cl = this.cur.ln;
      this.p++; this.expect("(");
      this.mods();
      const types = [this.type()];
      while (this.eat("|")) types.push(this.type());
      const name = this.ident();
      this.expect(")");
      catches.push({ types, name, body: this.block(), ln: cl });
    }
    let fin = null, finLn = 0;
    if (this.is("finally")) { finLn = this.cur.ln; this.p++; fin = this.block(); }
    if (!catches.length && !fin && !res.length) throw new CompileError(ln, "'try' without 'catch', 'finally' or resource declarations");
    return { k: "try", res, block, catches, fin, finLn, ln };
  }

  /** switch (pernyataan atau ekspresi). */
  switchBody(isExpr: boolean): any {
    const ln = this.cur.ln;
    this.expect("switch"); this.expect("(");
    const e = this.expr(); this.expect(")");
    this.expect("{");
    const cases: { labels: Expr[] | null; pats?: any[]; guard?: Expr; arrow: boolean; body: Stmt[]; ln: number }[] = [];
    while (!this.is("}")) {
      const cl = this.cur.ln;
      let labels: Expr[] | null = [];
      let pats: any[] | undefined;
      let guard: Expr | undefined;
      if (this.eat("default")) labels = null;
      else {
        this.expect("case");
        for (;;) {
          if (this.is("null")) { this.p++; labels!.push({ k: "lit", v: null, ln: cl }); }
          else if (this.is("default")) { this.p++; labels = null; break; }
          else if (this.cur.t === "id" && /^[A-Z]/.test(this.cur.v) && (this.peek().t === "id" || this.is("<", 1) || this.is("(", 1)) && !this.is("->", 1)) {
            // pola tipe: case Kucing k ->  atau record pattern
            const save = this.p, saved = this.toks.slice(save, save + 40);
            const ty = this.tryType();
            if (ty && this.cur.t === "id") { (pats ||= []).push({ type: ty, name: this.ident() }); }
            else if (ty && this.is("(")) { this.p++; const subs: string[] = []; while (!this.is(")")) { this.type(); subs.push(this.ident()); if (!this.eat(",")) break; } this.expect(")"); (pats ||= []).push({ type: ty, rec: subs }); }
            else { this.restore(save, saved); labels!.push(this.ternary()); }
          } else labels!.push(this.ternary());
          if (!this.eat(",")) break;
        }
        if (this.cur.t === "id" && this.cur.v === "when") { this.p++; guard = this.expr(); }
      }
      let arrow = false;
      const body: Stmt[] = [];
      if (this.eat("->")) {
        arrow = true;
        const bl = this.cur.ln;
        if (this.is("{")) body.push(this.block());
        else if (this.is("throw")) body.push(this.stmt());
        else { const x = this.expr(); this.expect(";"); body.push(isExpr ? { k: "yield", e: x, ln: bl, arrow: true } : { k: "expr", e: x, ln: bl }); }
      } else {
        this.expect(":");
        while (!this.is("case") && !this.is("default") && !this.is("}")) body.push(this.stmt());
        if (this.is("default") && (this.is("->", 1) || this.is(":", 1)) === false) body.push(this.stmt());
      }
      cases.push({ labels, pats, guard, arrow, body, ln: cl });
    }
    const endLn = this.expect("}").ln;
    return { e, cases, ln, endLn };
  }

  arrInit(type: TypeRef): Expr {
    const ln = this.expect("{").ln;
    const items: Expr[] = [];
    const et = { ...type, dims: type.dims - 1 };
    while (!this.is("}")) {
      items.push(this.is("{") ? this.arrInit(et) : this.expr());
      if (!this.eat(",")) break;
    }
    this.expect("}");
    return { k: "arrlit", type, items, ln };
  }

  /* ---------- ekspresi ---------- */
  expr(): Expr {
    const ln = this.cur.ln;
    const lhs = this.ternary();
    const t = this.cur;
    if (t.t === "op" && ASSIGN_OPS.has(t.v)) {
      this.p++;
      if (!(lhs.k === "name" || lhs.k === "fld" || lhs.k === "idx")) throw new CompileError(ln, "unexpected type\n  required: variable\n  found:    value");
      const v = this.expr();
      return { k: "asg", op: t.v, t: lhs, v, ln };
    }
    return lhs;
  }

  ternary(): Expr {
    const ln = this.cur.ln;
    const c = this.binary(1);
    if (this.eat("?")) {
      const a = this.is("(") && this.lambdaAhead() ? this.lambda() : this.ternary();
      this.expect(":");
      const b = this.lambdaStart() ? this.lambda() : this.ternary();
      return { k: "cond", c, a, b, ln };
    }
    return c;
  }

  binary(minP: number): Expr {
    let l = this.unary();
    for (;;) {
      const t = this.cur;
      const op = t.v;
      if (!(t.t === "op" || (t.t === "kw" && op === "instanceof"))) break;
      const p = BIN_PREC[op];
      if (!p || p < minP) break;
      this.p++;
      if (op === "instanceof") {
        const fin = this.eat("final");
        void fin;
        const type = this.type();
        let bind: string | null = null;
        let rec: string[] | null = null;
        if (this.cur.t === "id") bind = this.ident();
        else if (this.is("(")) { this.p++; rec = []; while (!this.is(")")) { this.type(); rec.push(this.ident()); if (!this.eat(",")) break; } this.expect(")"); }
        l = { k: "inst", e: l, type, bind, rec, ln: t.ln };
        continue;
      }
      const r = this.binary(p + 1);
      l = { k: "bin", op, l, r, ln: t.ln };
    }
    return l;
  }

  lambdaStart(): boolean {
    if (this.cur.t === "id" && this.is("->", 1)) return true;
    return this.is("(") && this.lambdaAhead();
  }
  lambdaAhead(): boolean {
    let d = 0, k = 0;
    for (;; k++) {
      const t = this.peek(k);
      if (t.t === "eof") return false;
      if (t.t === "op" && t.v === "(") d++;
      else if (t.t === "op" && t.v === ")") { d--; if (d === 0) break; }
    }
    return this.peek(k + 1).t === "op" && this.peek(k + 1).v === "->";
  }

  lambda(): Expr {
    const ln = this.cur.ln;
    const params: string[] = [];
    if (this.cur.t === "id") params.push(this.ident());
    else {
      this.expect("(");
      while (!this.is(")")) {
        this.mods();
        if ((this.cur.t as string) === "id" && (this.is(",", 1) || this.is(")", 1))) params.push(this.ident());
        else { this.type(); params.push(this.ident()); }
        if (!this.eat(",")) break;
      }
      this.expect(")");
    }
    this.expect("->");
    const body = this.is("{") ? this.block() : this.expr();
    return { k: "lam", params, body, ln };
  }

  unary(): Expr {
    const t = this.cur;
    const ln = t.ln;
    if (t.t === "op") {
      if (t.v === "++" || t.v === "--") { this.p++; const e = this.unary(); return { k: "inc", op: t.v, pre: true, e, ln }; }
      if (t.v === "+" || t.v === "-") {
        this.p++;
        // literal negatif (agar -2147483648 dan -9223372036854775808L sah)
        if (t.v === "-" && this.cur.t === "num") {
          const nt = this.cur;
          const save = this.p;
          this.p++;
          if (!(this.is(".") || this.is("["))) { const lit = numLit("-" + nt.v, nt.ln); return this.postfix(lit); }
          this.p = save;
        }
        const e = this.unary();
        return { k: "un", op: t.v, e, ln };
      }
      if (t.v === "!" || t.v === "~") { this.p++; const e = this.unary(); return { k: "un", op: t.v, e, ln }; }
      if (t.v === "(") {
        if (this.lambdaAhead()) return this.lambda();
        // cast?
        const save = this.p, saved = this.toks.slice(save, save + 60);
        this.p++;
        const prim = this.cur.t === "kw" && PRIM.has(this.cur.v);
        const ty = this.tryType();
        if (ty) {
          while (this.eat("&")) this.type();
          if (this.is(")")) {
            this.p++;
            const nx = this.cur;
            const startsOperand = nx.t === "id" || nx.t === "num" || nx.t === "str" || nx.t === "chr" || (nx.t === "kw" && ["this", "new", "super", "true", "false", "null", "switch"].includes(nx.v) || (nx.t === "kw" && PRIM.has(nx.v))) || (nx.t === "op" && (nx.v === "(" || nx.v === "!" || nx.v === "~"));
            const refCast = !prim && (/^[A-Z]/.test(ty.n) || ty.dims > 0 || !!ty.args) && startsOperand;
            if ((prim && (startsOperand || (nx.t === "op" && (nx.v === "+" || nx.v === "-" || nx.v === "++" || nx.v === "--")))) || refCast) {
              const e = this.lambdaStart() ? this.lambda() : this.unary();
              return { k: "cast", type: ty, e, ln };
            }
          }
        }
        this.restore(save, saved);
      }
    }
    if (t.t === "kw" && t.v === "switch") {
      const sw = this.switchBody(true);
      return this.postfix({ ...sw, k: "swx", ln });
    }
    if (t.t === "id" && this.is("->", 1)) return this.lambda();
    return this.postfix(this.primary());
  }

  postfix(e: Expr): Expr {
    for (;;) {
      const t = this.cur;
      if (t.t !== "op") break;
      if (t.v === ".") {
        this.p++;
        if (this.is("<")) this.typeArgs();
        if (this.is("new")) { // inner class creation: outer.new Inner()
          const ne = this.primary();
          ne.outer = e;
          e = ne;
          continue;
        }
        if (this.is("this")) { this.p++; e = { k: "this", q: e, ln: t.ln }; continue; }
        if (this.is("class")) { this.p++; e = { k: "classlit", e, ln: t.ln }; continue; }
        const nt = this.cur;
        const name = this.ident();
        if (this.is("(")) { const args = this.args(); e = { k: "call", o: e, n: name, args, ln: nt.ln }; }
        else e = { k: "fld", o: e, n: name, ln: nt.ln };
        continue;
      }
      if (t.v === "::") {
        this.p++;
        const n = this.is("new") ? (this.p++, "new") : this.ident();
        e = { k: "mref", o: e, n, ln: t.ln };
        continue;
      }
      if (t.v === "[") {
        if (this.is("]", 1)) { // Tipe[]::new atau int[].class
          const save = this.p;
          let dims = 0;
          while (this.is("[") && this.is("]", 1)) { this.p += 2; dims++; }
          if (this.is("::") || this.is(".")) { e = { k: "arrtype", e, dims, ln: t.ln }; continue; }
          this.p = save;
        }
        this.p++;
        const i = this.expr();
        this.expect("]");
        e = { k: "idx", a: e, i, ln: t.ln };
        continue;
      }
      if (t.v === "++" || t.v === "--") { this.p++; e = { k: "inc", op: t.v, pre: false, e, ln: t.ln }; continue; }
      break;
    }
    return e;
  }

  args(): Expr[] {
    this.expect("(");
    const out: Expr[] = [];
    while (!this.is(")")) {
      out.push(this.lambdaStart() ? this.lambda() : this.expr());
      if (!this.eat(",")) { if (!this.is(")")) throw new CompileError(this.cur.ln, "')' expected"); break; }
    }
    this.expect(")");
    return out;
  }

  primary(): Expr {
    const t = this.cur;
    const ln = t.ln;
    switch (t.t) {
      case "num": this.p++; return numLit(t.v, ln);
      case "str": this.p++; return { k: "lit", v: t.v, ty: "String", ln };
      case "chr": this.p++; return { k: "lit", v: t.v, ty: "char", ln };
      case "id": {
        this.p++;
        if (this.is("(")) { const args = this.args(); return { k: "call", o: null, n: t.v, args, ln }; }
        return { k: "name", n: t.v, ln };
      }
      case "kw":
        switch (t.v) {
          case "true": this.p++; return { k: "lit", v: true, ty: "boolean", ln };
          case "false": this.p++; return { k: "lit", v: false, ty: "boolean", ln };
          case "null": this.p++; return { k: "lit", v: null, ty: "null", ln };
          case "this":
            this.p++;
            if (this.is("(")) { const args = this.args(); return { k: "ctorcall", sup: false, args, ln }; }
            return { k: "this", ln };
          case "super":
            this.p++;
            if (this.is("(")) { const args = this.args(); return { k: "ctorcall", sup: true, args, ln }; }
            if (this.is("::")) return { k: "super", ln };
            this.expect(".");
            {
              const name = this.ident();
              if (this.is("(")) return { k: "call", o: { k: "super", ln }, n: name, args: this.args(), ln };
              return { k: "fld", o: { k: "super", ln }, n: name, ln };
            }
          case "new": {
            this.p++;
            if (this.is("<")) this.typeArgs();
            const tt = this.cur;
            let ty: TypeRef;
            if (tt.t === "kw" && PRIM.has(tt.v)) { this.p++; ty = { n: tt.v, dims: 0, ln }; }
            else {
              let n = this.ident();
              let args: TypeRef[] | undefined;
              for (;;) {
                if (this.is("<")) args = this.typeArgs();
                if (this.is(".") && this.peek().t === "id") { this.p++; n = this.ident(); continue; }
                break;
              }
              ty = { n, args, dims: 0, ln };
            }
            if (this.is("[")) {
              const dims: Expr[] = [];
              let extra = 0;
              while (this.is("[")) {
                this.p++;
                if (this.is("]")) { this.p++; extra++; continue; }
                if (extra) throw new CompileError(ln, "']' expected");
                dims.push(this.expr());
                this.expect("]");
              }
              const total = dims.length + extra;
              if (!dims.length) {
                if (!this.is("{")) throw new CompileError(ln, "array dimension missing");
                return this.arrInit({ ...ty, dims: total });
              }
              return { k: "newarr", et: ty, dims, total, ln };
            }
            const args = this.args();
            let body: ClassDecl | null = null;
            if (this.is("{")) {
              body = { kind: "class", name: "", ext: null, impls: [], tparams: [], fields: [], methods: [], inits: [], inner: [], mods: new Set(), ln, endLn: ln, outer: null, anon: true };
              this.classBody(body);
            }
            return { k: "new", type: ty, args, body, ln };
          }
          case "int": case "long": case "double": case "float": case "boolean": case "char": case "byte": case "short": case "void": {
            // int.class atau int[]::new
            this.p++;
            return { k: "name", n: t.v, ln };
          }
          case "switch": { const sw = this.switchBody(true); return { ...sw, k: "swx", ln }; }
          default: break;
        }
        break;
      case "op":
        if (t.v === "(") {
          this.p++;
          const e = this.lambdaStart() ? this.lambda() : this.expr();
          this.expect(")");
          return { k: "paren", e, ln };
        }
        break;
      default: break;
    }
    if (t.t === "eof") throw new CompileError(t.ln, "reached end of file while parsing");
    throw new CompileError(t.ln, "illegal start of expression");
  }
}

function isStmtExpr(e: Expr): boolean {
  return ["asg", "inc", "call", "new", "ctorcall"].includes(e.k);
}

export function numLit(s: string, ln: number): Expr {
  let t = s.replace(/_/g, "");
  const neg = t.startsWith("-");
  if (neg) t = t.slice(1);
  const last = t[t.length - 1];
  if (/^0[xX]/.test(t) || /^0[bB]/.test(t)) {
    const isLong = /[lL]$/.test(t);
    const body = isLong ? t.slice(0, -1) : t;
    let v = BigInt(body);
    if (neg) v = -v;
    if (isLong) return { k: "lit", v: BigInt.asIntN(64, v), ty: "long", ln };
    if (v > 0xffffffffn || v < -0x80000000n) throw new CompileError(ln, "integer number too large");
    return { k: "lit", v: Number(BigInt.asIntN(32, v)), ty: "int", ln };
  }
  if (/[lL]/.test(last)) {
    const v = BigInt((neg ? "-" : "") + t.slice(0, -1));
    if (v > 9223372036854775807n || v < -9223372036854775808n) throw new CompileError(ln, "integer number too large");
    return { k: "lit", v, ty: "long", ln };
  }
  if (/[fF]/.test(last)) return { k: "lit", v: Math.fround(parseFloat((neg ? "-" : "") + t.slice(0, -1))), ty: "float", ln };
  if (/[dD]/.test(last) || /[.eE]/.test(t)) return { k: "lit", v: parseFloat((neg ? "-" : "") + t.replace(/[dD]$/, "")), ty: "double", ln };
  if (/^0[0-7]+$/.test(t)) return { k: "lit", v: parseInt((neg ? "-" : "") + t, 8), ty: "int", ln };
  const v = Number((neg ? "-" : "") + t);
  if (v > 2147483647 || v < -2147483648) throw new CompileError(ln, "integer number too large");
  return { k: "lit", v, ty: "int", ln };
}

export function parseJava(src: string): ClassDecl[] {
  const p = new Parser(lex(src));
  return p.unit();
}
