// Penerjemah pseudocode (gaya Cambridge/AQA yang dipakai jalur Pseudocode) yang merekam setiap langkah.
// Pemakaian: node pstrace.mjs <folder>  -> membaca main.txt (+ stdin.txt bila ada), menulis res.json
// res.json: {steps:[{ln, fn, g, l?, o, k, cond?, c?, it?, var?, iter?, ret?}], out, err, cut, compile?:[baris, pesan]}
// Langkah dicatat SEBELUM baris dijalankan, sama seperti pelacak bahasa lain.
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const MAX = Number(process.env.RK_MAX || 400);
const src = fs.readFileSync(path.join(dir, "main.txt"), "utf8");
const stdinF = path.join(dir, "stdin.txt");
const stdin = fs.existsSync(stdinF) ? fs.readFileSync(stdinF, "utf8").split("\n").filter((x) => x.trim() !== "") : [];

class CompileErr extends Error { constructor(ln, msg) { super(msg); this.ln = ln; } }
class RunErr extends Error { constructor(name, msg) { super(msg); this.nm = name; } }
class Cut extends Error {}
class Brk {} class Cont {}
class Ret { constructor(v, ln) { this.v = v; this.ln = ln; } }

/* ---------- baris ---------- */
function stripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === "/" && s[i + 1] === "/") return s.slice(0, i);
  }
  return s;
}
/* Flowgorithm menampilkan flowchart sebagai teks (Declare Integer x, Assign x = ..., If/End If, Loop While).
   Teks itu diterjemahkan baris demi baris ke dialek di atas tanpa menggeser nomor baris. */
const FG = /^\s*(Declare|Assign|Output|Input|Main)\b/m.test(src);
function fromFlowgorithm(lines) {
  const TY = { Integer: "INTEGER", Real: "REAL", String: "STRING", Boolean: "BOOLEAN" };
  let fn = null;
  return lines.map((line) => {
    const ind = /^\s*/.exec(line)[0];
    const t = stripComment(line).trim();
    let m;
    const o = (x) => ind + x;
    if (!t) return line;
    if ((m = /^Declare\s+(Integer|Real|String|Boolean)\s+Array\s+(\w+)\s*\[\s*(.+?)\s*\]$/.exec(t))) return o(`DECLARE ${m[2]} : ARRAY[0:(${m[3]}) - 1] OF ${TY[m[1]]}`);
    if ((m = /^Declare\s+(Integer|Real|String|Boolean)\s+(.+)$/.exec(t))) return o(`DECLARE ${m[2]} : ${TY[m[1]]}`);
    if ((m = /^Assign\s+([^=]+?)\s*=\s*(.+)$/.exec(t))) return o(`${m[1]} ← ${m[2]}`);
    if ((m = /^Input\s+(.+)$/.exec(t))) return o(`INPUT ${m[1]}`);
    if ((m = /^Output\s+(.+)$/.exec(t))) return o(`OUTPUT ${m[1]}`);
    if ((m = /^If\s+(.+)$/.exec(t))) return o(`IF ${m[1]} THEN`);
    if (t === "Else") return o("ELSE");
    if (t === "End If") return o("ENDIF");
    if ((m = /^For\s+(\w+)\s*=\s*(.+?)\s+(to|down to)\s+(.+?)(?:\s+step\s+(.+))?$/.exec(t))) {
      const st = m[3] === "to" ? (m[5] ? ` STEP ${m[5]}` : "") : ` STEP -${m[5] || 1}`;
      return o(`FOR ${m[1]} ← ${m[2]} TO ${m[4]}${st}`);
    }
    if (t === "End For") return o("ENDFOR");
    if ((m = /^While\s+(.+)$/.exec(t))) return o(`WHILE ${m[1]}`);
    if (t === "End While") return o("ENDWHILE");
    if (t === "Do") return o("DO");
    if ((m = /^Loop\s+While\s+(.+)$/.exec(t))) return o(`WHILE ${m[1]}`);
    if ((m = /^Function\s+(\w+)\s*\((.*)\)\s*(?:→|->)\s*(\w+)$/.exec(t))) {
      const ps = m[2].trim() ? m[2].split(",").map((x) => { const q = x.trim().split(/\s+/); return `${q[q.length - 1]} : ${TY[q[0]] || q[0]}`; }).join(", ") : "";
      fn = m[3] === "None" ? "P" : "F";
      return o(fn === "P" ? `PROCEDURE ${m[1]}(${ps})` : `FUNCTION ${m[1]}(${ps}) RETURNS ${TY[m[3]] || m[3]}`);
    }
    if ((m = /^Return\b\s*(.*)$/.exec(t))) { const k = fn; fn = null; return o(k === "P" ? "ENDPROCEDURE" : `ENDFUNCTION RETURN ${m[1]}`); }
    if (t === "Main") return o("START");
    if (t === "End") return o("END");
    if ((m = /^Call\s+(.+)$/.exec(t))) return o(`CALL ${m[1]}`);
    return line;
  });
}
const LINES = [];
(FG ? fromFlowgorithm(src.split("\n")) : src.split("\n")).forEach((raw, i) => {
  const s = stripComment(raw.replace(/\t/g, "    ")).replace(/\s+$/, "");
  if (!s.trim()) return;
  LINES.push({ ln: i + 1, ind: s.length - s.trimStart().length, t: s.trim().replace(/<-/g, "←") });
});
const kw = (t, k) => new RegExp("^" + k.replace(/ /g, "\\s+") + "(?![\\w])").test(t);

/* ---------- ekspresi ---------- */
const KW = new Set(["AND", "OR", "NOT", "MOD", "DIV", "TRUE", "FALSE"]);
function tokenize(s, ln) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m;
    if ((m = /^\d+(\.\d+)?/.exec(s.slice(i)))) { out.push({ t: "num", v: Number(m[0]), int: !m[1] }); i += m[0].length; continue; }
    if (ch === '"' || ch === "'" || ch === "“" || ch === "”") {
      const close = ch === "“" ? "”" : ch;
      const j = s.indexOf(close, i + 1);
      if (j < 0) throw new CompileErr(ln, "tanda kutip teks belum ditutup");
      out.push({ t: "str", v: s.slice(i + 1, j) }); i = j + 1; continue;
    }
    if ((m = /^[A-Za-z_][\w]*/.exec(s.slice(i)))) {
      const w = /^(true|false|mod|div|and|or|not)$/.test(m[0]) || /^(True|False)$/.test(m[0]) ? m[0].toUpperCase() : m[0];
      out.push({ t: KW.has(w) ? "kw" : "id", v: w }); i += m[0].length; continue;
    }
    const two = s.slice(i, i + 2);
    if (["<=", ">=", "<>", "..", "!="].includes(two)) { out.push({ t: "op", v: two === "!=" ? "<>" : two }); i += 2; continue; }
    if ("+-*/^&=<>()[],.:←≤≥≠".includes(ch)) { out.push({ t: "op", v: ch === "≤" ? "<=" : ch === "≥" ? ">=" : ch === "≠" ? "<>" : ch }); i++; continue; }
    throw new CompileErr(ln, `karakter '${ch}' tidak dikenal`);
  }
  return out;
}
function parseExpr(text, ln) {
  const T = tokenize(text, ln);
  let p = 0;
  const peek = () => T[p];
  const isOp = (v) => T[p] && (T[p].t === "op" || T[p].t === "kw") && T[p].v === v;
  const eat = (v) => { if (!isOp(v)) throw new CompileErr(ln, `seharusnya ada '${v}'${T[p] ? ` sebelum '${T[p].v}'` : ""}`); p++; };
  const bin = (next, ops) => () => {
    let a = next();
    while (T[p] && (T[p].t === "op" || T[p].t === "kw") && ops.includes(T[p].v)) { const op = T[p++].v; a = { t: "bin", op, a, b: next() }; }
    return a;
  };
  const primary = () => {
    const x = T[p];
    if (!x) throw new CompileErr(ln, "ekspresi belum lengkap");
    p++;
    if (x.t === "num") return { t: "lit", v: x.int ? I(x.v) : R(x.v) };
    if (x.t === "str") return { t: "lit", v: S(x.v) };
    if (x.t === "kw" && (x.v === "TRUE" || x.v === "FALSE")) return { t: "lit", v: B(x.v === "TRUE") };
    if (x.t === "id") return { t: "var", name: x.v };
    if (x.t === "op" && x.v === "(") { const e = expr(); eat(")"); return e; }
    if (x.t === "op" && x.v === "[") {
      const items = [];
      if (!isOp("]")) { items.push(expr()); while (isOp(",")) { p++; items.push(expr()); } }
      eat("]");
      return { t: "arr", items };
    }
    throw new CompileErr(ln, `'${x.v}' tidak bisa dipakai di sini`);
  };
  const postfix = () => {
    let a = primary();
    for (;;) {
      if (isOp("(") && a.t === "var") {
        p++; const args = [];
        if (!isOp(")")) { args.push(expr()); while (isOp(",")) { p++; args.push(expr()); } }
        eat(")"); a = { t: "call", name: a.name, args };
      } else if (isOp("[")) {
        p++; const idx = [expr()];
        while (isOp(",")) { p++; idx.push(expr()); }
        eat("]"); a = { t: "idx", a, idx };
      } else if (isOp(".") && T[p + 1]?.t === "id") { p++; a = { t: "fld", a, name: T[p++].v }; }
      else return a;
    }
  };
  const power = () => { const a = postfix(); if (isOp("^")) { p++; return { t: "bin", op: "^", a, b: unary() }; } return a; };
  const unary = () => { if (isOp("-")) { p++; return { t: "un", op: "-", a: unary() }; } if (isOp("+")) { p++; return unary(); } return power(); };
  const mul = bin(unary, ["*", "/", "DIV", "MOD"]);
  const add = bin(mul, ["+", "-"]);
  const cat = bin(add, ["&"]);
  const cmp = () => { const a = cat(); if (T[p] && T[p].t === "op" && ["=", "<>", "<", ">", "<=", ">="].includes(T[p].v)) { const op = T[p++].v; return { t: "bin", op, a, b: cat() }; } return a; };
  const not = () => { if (isOp("NOT")) { p++; return { t: "un", op: "NOT", a: not() }; } return cmp(); };
  const and = bin(not, ["AND"]);
  const expr = bin(and, ["OR"]);
  const e = expr();
  if (p < T.length) throw new CompileErr(ln, `ada sisa '${T[p].v}' yang tidak dimengerti`);
  return e;
}
/** Pecah teks pada koma tingkat atas (di luar kurung dan teks). */
function splitTop(s, sep = ",") {
  const out = []; let d = 0, q = null, cur = "";
  for (const ch of s) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === "(" || ch === "[") d++;
    else if (ch === ")" || ch === "]") d--;
    if (ch === sep && d === 0) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}
function topIndex(s, sub) {
  let d = 0, q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === "(" || ch === "[") d++;
    else if (ch === ")" || ch === "]") d--;
    else if (d === 0 && s.startsWith(sub, i)) return i;
  }
  return -1;
}

/* ---------- tipe ---------- */
function parseType(s, ln) {
  s = s.trim();
  const m = /^ARRAY\s*\[(.*)\]\s*OF\s+(.+)$/.exec(s);
  if (m) {
    const dims = splitTop(m[1]).map((d) => {
      const k = topIndex(d, "..") >= 0 ? ".." : topIndex(d, ":") >= 0 ? ":" : null;
      if (!k) throw new CompileErr(ln, "batas array ditulis awal:akhir, misalnya ARRAY[1:5]");
      const [a, b] = [d.slice(0, topIndex(d, k)), d.slice(topIndex(d, k) + k.length)];
      return [parseExpr(a, ln), parseExpr(b, ln)];
    });
    return { arr: dims, of: parseType(m[2], ln) };
  }
  if (/^[A-Za-z_]\w*$/.test(s)) return { base: s === "CHAR" ? "STRING" : s };
  throw new CompileErr(ln, `tipe '${s}' tidak dikenal`);
}

/* ---------- pernyataan ---------- */
let P = 0;
const FUNCS = new Map(), TYPES = new Map();
function parseBlock(stop) {
  const body = [];
  while (P < LINES.length && !stop(LINES[P])) body.push(parseStmt());
  return body;
}
const until = (...ks) => (l) => ks.some((k) => kw(l.t, k));
function expectEnd(k, openLn, opener) {
  if (P >= LINES.length || !kw(LINES[P].t, k)) throw new CompileErr(openLn, `${opener} di baris ${openLn} belum ditutup dengan ${k}`);
  return LINES[P++];
}
function parseParams(s, ln) {
  if (!s.trim()) return [];
  return splitTop(s).map((x) => {
    const m = /^(BYREF\s+|BYVAL\s+)?([A-Za-z_]\w*)\s*(?::\s*(.+))?$/.exec(x);
    if (!m) throw new CompileErr(ln, `parameter '${x}' tidak bisa dibaca`);
    return { ref: !!m[1] && m[1].trim() === "BYREF", name: m[2], type: m[3] ? parseType(m[3], ln) : null };
  });
}
function parseSimple(t, ln) {
  let m;
  if (kw(t, "OUTPUT") || kw(t, "PRINT")) {
    const rest = t.replace(/^(OUTPUT|PRINT)\s*/, "");
    return { k: "output", ln, args: rest ? splitTop(rest).map((x) => parseExpr(x, ln)) : [] };
  }
  if (kw(t, "INPUT")) return { k: "input", ln, target: parseExpr(t.replace(/^INPUT\s+/, ""), ln) };
  if (kw(t, "BREAK")) return { k: "break", ln };
  if (kw(t, "CONTINUE")) return { k: "continue", ln };
  if (kw(t, "RETURN")) { const r = t.replace(/^RETURN\s*/, ""); return { k: "return", ln, e: r ? parseExpr(r, ln) : null }; }
  if (kw(t, "CALL")) {
    const e = parseExpr(t.replace(/^CALL\s+/, ""), ln);
    return { k: "call", ln, e: e.t === "var" ? { t: "call", name: e.name, args: [] } : e };
  }
  if (kw(t, "DECLARE")) {
    m = /^DECLARE\s+(.+?)\s*:\s*(.+)$/.exec(t);
    if (!m) throw new CompileErr(ln, "DECLARE ditulis DECLARE nama : TIPE");
    return { k: "declare", ln, names: splitTop(m[1]), type: parseType(m[2], ln) };
  }
  if (kw(t, "CONSTANT")) {
    m = /^CONSTANT\s+([A-Za-z_]\w*)\s*(?:←|=)\s*(.+)$/.exec(t);
    if (!m) throw new CompileErr(ln, "CONSTANT ditulis CONSTANT NAMA ← nilai");
    return { k: "const", ln, name: m[1], e: parseExpr(m[2], ln) };
  }
  const a = topIndex(t, "←");
  if (a >= 0) {
    const target = parseExpr(t.slice(0, a), ln);
    if (!["var", "idx", "fld"].includes(target.t)) throw new CompileErr(ln, "sisi kiri ← harus nama variabel");
    return { k: "assign", ln, target, e: parseExpr(t.slice(a + 1), ln) };
  }
  if (/^(IF|FOR|WHILE|REPEAT|CASE|FUNCTION|PROCEDURE|TYPE|DO)\b/.test(t)) throw new CompileErr(ln, `${t.split(/\s/)[0]} tidak bisa ditulis di sini`);
  if (/^(ENDIF|ENDFOR|ENDWHILE|ENDCASE|ENDFUNCTION|ENDPROCEDURE|ENDTYPE|UNTIL|ELSE|NEXT|OTHERWISE)\b/.test(t)) throw new CompileErr(ln, `${t.split(/\s/)[0]} tanpa pembuka`);
  const e = parseExpr(t, ln);
  if (e.t === "call") return { k: "call", ln, e };
  throw new CompileErr(ln, "baris ini tidak dimengerti. Gunakan ← untuk mengisi variabel");
}
function parseIfRest(t, ln) {
  // t: "IF kondisi THEN ..." atau "ELSE IF kondisi THEN ..."
  const head = t.replace(/^(ELSE\s+)?IF\s+/, "");
  const th = topIndex(head, " THEN");
  const condT = (th >= 0 ? head.slice(0, th) : head.replace(/\s+THEN$/, "")).trim();
  const after = th >= 0 ? head.slice(th + 5).trim() : "";
  const node = { k: "if", ln, condT, cond: parseExpr(condT, ln) };
  if (after) { // satu baris: IF x THEN BREAK [ELSE ...]
    const el = topIndex(after, " ELSE ");
    node.then = [parseSimple(el >= 0 ? after.slice(0, el).trim() : after, ln)];
    node.else = el >= 0 ? [parseSimple(after.slice(el + 6).trim(), ln)] : [];
    node.inline = true;
    return node;
  }
  node.then = parseBlock(until("ELSE", "ENDIF"));
  if (P >= LINES.length) throw new CompileErr(ln, `IF di baris ${ln} belum ditutup dengan ENDIF`);
  const l = LINES[P];
  if (kw(l.t, "ELSE IF")) { P++; node.else = [parseIfRest(l.t, l.ln)]; return node; }
  if (kw(l.t, "ELSE")) { P++; node.else = parseBlock(until("ENDIF")); }
  else node.else = [];
  expectEnd("ENDIF", ln, "IF");
  return node;
}
function parseStmt() {
  const L = LINES[P++];
  const { t, ln, ind } = L;
  let m;
  if (kw(t, "START")) { const body = parseBlock(until("END")); expectEnd("END", ln, "START"); return { k: "block", ln, body }; }
  if (kw(t, "IF")) return parseIfRest(t, ln);
  if (kw(t, "WHILE")) {
    const condT = t.replace(/^WHILE\s+/, "").replace(/\s+DO$/, "").trim();
    const node = { k: "while", ln, condT, cond: parseExpr(condT, ln) };
    node.body = parseBlock(until("ENDWHILE"));
    expectEnd("ENDWHILE", ln, "WHILE");
    return node;
  }
  if (kw(t, "REPEAT")) {
    const body = parseBlock(until("UNTIL"));
    const u = expectEnd("UNTIL", ln, "REPEAT");
    const condT = u.t.replace(/^UNTIL\s+/, "").trim();
    return { k: "repeat", ln, body, uln: u.ln, condT, cond: parseExpr(condT, u.ln) };
  }
  if (t === "DO") {
    const body = parseBlock((l) => l.ind <= ind && kw(l.t, "WHILE"));
    if (P >= LINES.length) throw new CompileErr(ln, `DO di baris ${ln} belum ditutup dengan WHILE kondisi`);
    const u = LINES[P++];
    const condT = u.t.replace(/^WHILE\s+/, "").trim();
    return { k: "dowhile", ln, body, uln: u.ln, condT, cond: parseExpr(condT, u.ln) };
  }
  if ((m = /^FOR\s+EACH\s+([A-Za-z_]\w*)\s+IN\s+(.+?)(\s+DO)?$/.exec(t))) {
    const node = { k: "foreach", ln, v: m[1], iterT: m[2].trim(), e: parseExpr(m[2], ln) };
    node.body = parseBlock(until("ENDFOR", "NEXT"));
    expectEnd(P < LINES.length && kw(LINES[P].t, "NEXT") ? "NEXT" : "ENDFOR", ln, "FOR");
    return node;
  }
  if (kw(t, "FOR")) {
    m = /^FOR\s+([A-Za-z_]\w*)\s*←\s*(.+?)\s+TO\s+(.+?)(?:\s+STEP\s+(.+?))?(\s+DO)?$/.exec(t);
    if (!m) throw new CompileErr(ln, "FOR ditulis FOR i ← awal TO akhir");
    const node = { k: "for", ln, v: m[1], a: parseExpr(m[2], ln), b: parseExpr(m[3], ln), st: m[4] ? parseExpr(m[4], ln) : null, iterT: `${m[2].trim()} TO ${m[3].trim()}` };
    node.body = parseBlock(until("ENDFOR", "NEXT"));
    expectEnd(P < LINES.length && kw(LINES[P].t, "NEXT") ? "NEXT" : "ENDFOR", ln, "FOR");
    return node;
  }
  if ((m = /^CASE\s+OF\s+(.+)$/.exec(t))) {
    const node = { k: "case", ln, condT: m[1].trim(), cond: parseExpr(m[1], ln), br: [] };
    if (P >= LINES.length) throw new CompileErr(ln, "CASE belum ditutup dengan ENDCASE");
    const bind = LINES[P].ind;
    while (P < LINES.length && !kw(LINES[P].t, "ENDCASE")) {
      const b = LINES[P++];
      if (b.ind !== bind) throw new CompileErr(b.ln, "setiap pilihan CASE harus sejajar");
      let label, rest;
      if (kw(b.t, "OTHERWISE")) { label = null; rest = b.t.replace(/^OTHERWISE\s*:?\s*/, ""); }
      else {
        const c = topIndex(b.t, ":");
        if (c < 0) throw new CompileErr(b.ln, "pilihan CASE ditulis nilai : perintah");
        label = splitTop(b.t.slice(0, c)).map((x) => {
          const to = topIndex(x, " TO ");
          return to >= 0 ? { lo: parseExpr(x.slice(0, to), b.ln), hi: parseExpr(x.slice(to + 4), b.ln) } : { eq: parseExpr(x, b.ln) };
        });
        rest = b.t.slice(c + 1).trim();
      }
      const body = rest ? [parseSimple(rest, b.ln)] : [];
      body.push(...parseBlock((l) => l.ind <= bind || kw(l.t, "ENDCASE")));
      node.br.push({ label, body, ln: b.ln });
    }
    expectEnd("ENDCASE", ln, "CASE");
    return node;
  }
  if ((m = /^(FUNCTION|PROCEDURE)\s+([A-Za-z_]\w*)\s*(?:\((.*)\))?\s*(?:RETURNS\s+(.+))?$/.exec(t))) {
    const isF = m[1] === "FUNCTION";
    const f = { ln, name: m[2], fn: isF, params: parseParams(m[3] || "", ln), rt: m[4] ? parseType(m[4], ln) : null };
    f.body = parseBlock(until(isF ? "ENDFUNCTION" : "ENDPROCEDURE"));
    const endL = expectEnd(isF ? "ENDFUNCTION" : "ENDPROCEDURE", ln, m[1]);
    f.eln = endL.ln;
    const rm = /^ENDFUNCTION\s+RETURN\s+(.+)$/.exec(endL.t);
    if (rm) f.retE = parseExpr(rm[1], endL.ln);
    FUNCS.set(f.name, f);
    return { k: "nop", ln };
  }
  if ((m = /^TYPE\s+([A-Za-z_]\w*)$/.exec(t))) {
    const fields = [];
    while (P < LINES.length && !kw(LINES[P].t, "ENDTYPE")) {
      const f = LINES[P++];
      const fm = /^(?:DECLARE\s+)?(.+?)\s*:\s*(.+)$/.exec(f.t);
      if (!fm) throw new CompileErr(f.ln, "isi TYPE ditulis nama : TIPE");
      for (const n of splitTop(fm[1])) fields.push([n, parseType(fm[2], f.ln)]);
    }
    expectEnd("ENDTYPE", ln, "TYPE");
    TYPES.set(m[1], fields);
    return { k: "nop", ln };
  }
  return parseSimple(t, ln);
}

/* ---------- nilai ---------- */
const I = (v) => ({ T: "INTEGER", v }), R = (v) => ({ T: "REAL", v }), S = (v) => ({ T: "STRING", v }), B = (v) => ({ T: "BOOLEAN", v });
const fmtNum = (x) => (Number.isInteger(x) ? String(x) : String(Number(x.toPrecision(12))));
function clone(x) {
  if (x.T === "ARRAY") return { ...x, items: x.items.map(clone) };
  if (x.T === "REC") return { ...x, f: x.f.map(([k, v]) => [k, clone(v)]) };
  return { ...x };
}
function repr(x) {
  switch (x.T) {
    case "STRING": return JSON.stringify(x.v);
    case "INTEGER": case "REAL": return fmtNum(x.v);
    case "BOOLEAN": return x.v ? "TRUE" : "FALSE";
    case "ARRAY": return "[" + x.items.map(repr).join(", ") + "]";
    case "REC": return `${x.cls}(${x.f.map(([k, v]) => `${k}=${repr(v)}`).join(", ")})`;
  }
  return "?";
}
const tname = (x) => (x.T === "REC" ? "obj" : x.T);
function val(x) {
  if (x.T === "ARRAY") return [repr(x), "ARRAY", { items: x.items.map((y) => [repr(y), tname(y)]), n: x.items.length }];
  if (x.T === "REC") return [repr(x), "obj", { cls: x.cls, attrs: x.f.map(([k, v]) => [k, repr(v), tname(v)]) }];
  return [repr(x), x.T];
}
function text(x) {
  if (x.T === "STRING") return x.v;
  return repr(x);
}

/* ---------- mesin ---------- */
const steps = [];
let out = "", cut = false, curLn = 0, inPos = 0;
const G = new Map(), GD = new Map();
const frames = [];
const top = () => frames[frames.length - 1];

function snap(o) {
  const g = {};
  for (const [k, c] of G) g[k] = val(c.v);
  o.g = g;
  const f = top();
  if (f) { const l = {}; for (const [k, c] of f.vars) l[k] = val(c.v); o.l = l; }
  return o;
}
function emit(ln, k, extra) {
  if (steps.length >= MAX) { cut = true; throw new Cut(); }
  curLn = ln;
  const s = snap({ ln, fn: top()?.name ?? "", o: out, k, ...(extra || {}) });
  steps.push(s);
  return s;
}
function defaultOf(spec, ln) {
  if (spec.arr) {
    const mk = (d) => {
      const [a, b] = spec.arr[d].map((e) => num(ev(e), ln));
      if (!Number.isInteger(a) || !Number.isInteger(b) || b < a) throw new RunErr("BatasArraySalah", `batas array ${a}..${b} tidak sah`);
      const items = [];
      for (let i = a; i <= b; i++) items.push(d + 1 < spec.arr.length ? mk(d + 1) : defaultOf(spec.of, ln));
      return { T: "ARRAY", lb: a, items };
    };
    return mk(0);
  }
  switch (spec.base) {
    case "INTEGER": return I(0);
    case "REAL": return R(0);
    case "STRING": return S("");
    case "BOOLEAN": return B(false);
  }
  const t = TYPES.get(spec.base);
  if (t) return { T: "REC", cls: spec.base, f: t.map(([k, s]) => [k, defaultOf(s, ln)]) };
  throw new RunErr("TipeTidakDikenal", `tipe ${spec.base} belum didefinisikan`);
}
function coerce(v, spec, name) {
  if (!spec || !spec.base) return v;
  const b = spec.base;
  if (b === "REAL" && v.T === "INTEGER") return R(v.v);
  if (b === "INTEGER" && v.T === "REAL") {
    if (Number.isInteger(v.v)) return I(v.v);
    throw new RunErr("TipeTidakCocok", `${fmtNum(v.v)} adalah REAL, tidak bisa disimpan di ${name} yang bertipe INTEGER`);
  }
  if (["INTEGER", "REAL", "STRING", "BOOLEAN"].includes(b) && v.T !== b) throw new RunErr("TipeTidakCocok", `${name} bertipe ${b}, tetapi diberi ${repr(v)} (${v.T})`);
  return v;
}
function findCell(name) {
  const f = top();
  if (f && f.vars.has(name)) return f.vars.get(name);
  if (f && f.decl.has(name)) return null; // DECLARE lokal menutupi variabel global bernama sama
  if (G.has(name)) return G.get(name);
  return null;
}
function declType(name) {
  const f = top();
  if (f && f.decl.has(name)) return f.decl.get(name);
  if (GD.has(name)) return GD.get(name);
  return null;
}
function readVar(name) {
  const c = findCell(name);
  if (c) return c.v;
  if (declType(name)) throw new RunErr("BelumDiisi", `${name} sudah dideklarasikan tetapi belum diberi nilai`);
  throw new RunErr("VariabelBelumAda", `${name} belum dibuat. Beri nilai dulu dengan ${name} ← ...`);
}
function setVar(name, v) {
  let c = findCell(name);
  if (c) {
    if (c.const) throw new RunErr("KonstantaTetap", `${name} adalah CONSTANT, nilainya tidak boleh diubah`);
    c.v = coerce(v, c.ty, name);
    return;
  }
  const f = top();
  const ty = declType(name);
  const local = f && (f.decl.has(name) || !GD.has(name));
  c = { v: coerce(v, ty, name), ty };
  (local ? f.vars : G).set(name, c);
}
const num = (x, ln) => {
  if (x.T === "INTEGER" || x.T === "REAL") return x.v;
  throw new RunErr("TipeTidakCocok", `${repr(x)} bukan angka`);
};
function element(arr, idx, name) {
  if (arr.T === "STRING") throw new RunErr("TipeTidakCocok", `${name} adalah STRING. Pakai SUBSTRING untuk mengambil hurufnya`);
  if (arr.T !== "ARRAY") throw new RunErr("TipeTidakCocok", `${name} bukan array`);
  const i = num(idx);
  const lb = arr.lb ?? 0, ub = lb + arr.items.length - 1;
  if (!Number.isInteger(i) || i < lb || i > ub) throw new RunErr("IndeksDiLuarBatas", `indeks ${fmtNum(i)} di luar batas ${name}[${lb}..${ub}]`);
  return [arr.items, i - lb];
}
const nameOf = (e) => (e.t === "var" ? e.name : e.t === "idx" ? nameOf(e.a) : e.t === "fld" ? `${nameOf(e.a)}.${e.name}` : "nilai");
/** Tempat di memori yang ditunjuk sebuah ekspresi: [baca, tulis]. */
function place(e) {
  if (e.t === "var") return [() => readVar(e.name), (v) => setVar(e.name, v)];
  if (e.t === "idx") {
    const [rd, wr] = place(e.a);
    const idx = e.idx.map(ev);
    const loc = () => {
      let cur = rd(), slot = null;
      for (const i of idx) {
        if (slot) cur = slot[0][slot[1]];
        slot = element(cur, i, nameOf(e.a));
      }
      return slot;
    };
    return [() => { const [a, k] = loc(); return a[k]; }, (v) => {
      const [a, k] = loc();
      const old = a[k];
      if (old.T === "REAL" && v.T === "INTEGER") v = R(v.v);
      else if (old.T === "INTEGER" && v.T === "REAL" && Number.isInteger(v.v)) v = I(v.v);
      a[k] = clone(v);
      wr(rd());
    }];
  }
  if (e.t === "fld") {
    const [rd, wr] = place(e.a);
    const get = () => {
      const r = rd();
      if (r.T !== "REC") throw new RunErr("TipeTidakCocok", `${nameOf(e.a)} bukan record`);
      const f = r.f.find(([k]) => k === e.name);
      if (!f) throw new RunErr("FieldTidakAda", `record ${r.cls} tidak punya field ${e.name}`);
      return f;
    };
    return [() => get()[1], (v) => { const f = get(); const spec = TYPES.get(rd().cls).find(([k]) => k === e.name)[1]; f[1] = coerce(clone(v), spec, `${nameOf(e.a)}.${e.name}`); wr(rd()); }];
  }
  throw new RunErr("TidakBisaDiisi", "sisi kiri ← harus nama variabel");
}
function arith(op, a, b) {
  const x = num(a), y = num(b);
  const ints = a.T === "INTEGER" && b.T === "INTEGER";
  switch (op) {
    case "+": return ints ? I(x + y) : R(x + y);
    case "-": return ints ? I(x - y) : R(x - y);
    case "*": return ints ? I(x * y) : R(x * y);
    case "/": if (y === 0) throw new RunErr("PembagianNol", "pembagian dengan nol"); return R(x / y);
    case "DIV": if (y === 0) throw new RunErr("PembagianNol", "pembagian dengan nol"); return I(Math.trunc(x / y));
    case "MOD": if (y === 0) throw new RunErr("PembagianNol", "pembagian dengan nol"); return ints ? I(x % y) : R(x % y);
    case "^": return ints && y >= 0 ? I(x ** y) : R(x ** y);
  }
}
function cmp(op, a, b) {
  let x, y;
  if ((a.T === "INTEGER" || a.T === "REAL") && (b.T === "INTEGER" || b.T === "REAL")) { x = a.v; y = b.v; }
  else if (a.T === b.T && (a.T === "STRING" || a.T === "BOOLEAN")) { x = a.v; y = b.v; }
  else if (op === "=" || op === "<>") return B(op === "<>");
  else throw new RunErr("TipeTidakCocok", `${repr(a)} dan ${repr(b)} tidak bisa dibandingkan`);
  return B({ "=": x === y, "<>": x !== y, "<": x < y, ">": x > y, "<=": x <= y, ">=": x >= y }[op]);
}
const bool = (x) => { if (x.T !== "BOOLEAN") throw new RunErr("TipeTidakCocok", `kondisi harus TRUE atau FALSE, bukan ${repr(x)}`); return x.v; };
function ev(e) {
  switch (e.t) {
    case "lit": return e.v;
    case "var": {
      if (!findCell(e.name) && !declType(e.name) && TYPES.has(e.name)) throw new RunErr("TipeBukanNilai", `${e.name} adalah nama TYPE`);
      return readVar(e.name);
    }
    case "arr": return { T: "ARRAY", lb: 0, items: e.items.map((x) => clone(ev(x))) };
    case "idx": case "fld": return place(e)[0]();
    case "un": {
      const a = ev(e.a);
      if (e.op === "NOT") return B(!bool(a));
      return a.T === "INTEGER" ? I(-a.v) : R(-num(a));
    }
    case "bin": {
      if (e.op === "AND") return B(bool(ev(e.a)) && bool(ev(e.b)));
      if (e.op === "OR") return B(bool(ev(e.a)) || bool(ev(e.b)));
      const a = ev(e.a), b = ev(e.b);
      if (e.op === "&") return S(text(a) + text(b));
      if (["=", "<>", "<", ">", "<=", ">="].includes(e.op)) return cmp(e.op, a, b);
      if (e.op === "+" && (a.T === "STRING" || b.T === "STRING")) throw new RunErr("TipeTidakCocok", "teks digabung dengan &, bukan +");
      return arith(e.op, a, b);
    }
    case "call": return callFn(e);
  }
}
const BUILTIN = {
  LEN: (a) => (a.T === "ARRAY" ? I(a.items.length) : I(str(a).length)),
  LENGTH: (a) => (a.T === "ARRAY" ? I(a.items.length) : I(str(a).length)),
  UCASE: (a) => S(str(a).toUpperCase()), LCASE: (a) => S(str(a).toLowerCase()),
  TO_UPPER: (a) => S(str(a).toUpperCase()), TO_LOWER: (a) => S(str(a).toLowerCase()),
  SUBSTRING: (s, a, n) => S(str(s).substr(num(a) - 1, num(n))), MID: (s, a, n) => S(str(s).substr(num(a) - 1, num(n))),
  LEFT: (s, n) => S(str(s).slice(0, num(n))), RIGHT: (s, n) => S(str(s).slice(-num(n))),
  ROUND: (x, d) => { const k = 10 ** (d ? num(d) : 0); const r = Math.round(num(x) * k) / k; return d && num(d) > 0 ? R(r) : I(r); },
  INT: (x) => I(Math.trunc(num(x))), ABS: (x) => (x.T === "INTEGER" ? I(Math.abs(x.v)) : R(Math.abs(num(x)))),
  SQRT: (x) => R(Math.sqrt(num(x))), MOD: (a, b) => arith("MOD", a, b), DIV: (a, b) => arith("DIV", a, b),
  NUM_TO_STR: (x) => S(text(x)), STR_TO_NUM: (s) => { const n = Number(str(s)); if (Number.isNaN(n)) throw new RunErr("BukanAngka", `${repr(s)} bukan angka`); return Number.isInteger(n) ? I(n) : R(n); },
};
const str = (x) => { if (x.T !== "STRING") throw new RunErr("TipeTidakCocok", `${repr(x)} bukan teks`); return x.v; };
function callFn(e, stmt = false) {
  const f = FUNCS.get(e.name);
  if (f && !f.fn && !stmt) throw new RunErr("ProsedurBukanNilai", `${e.name} adalah PROCEDURE, tidak mengembalikan nilai, jadi tidak bisa dipakai di dalam ekspresi. Panggil dengan CALL ${e.name}(...)`);
  if (!f) {
    if (TYPES.has(e.name)) {
      const fs_ = TYPES.get(e.name);
      if (e.args.length !== fs_.length) throw new RunErr("JumlahArgumen", `${e.name} punya ${fs_.length} field, tetapi diberi ${e.args.length} nilai`);
      return { T: "REC", cls: e.name, f: fs_.map(([k, s], i) => [k, coerce(clone(ev(e.args[i])), s, `${e.name}.${k}`)]) };
    }
    const b = BUILTIN[e.name.toUpperCase()];
    if (b) return b(...e.args.map(ev));
    throw new RunErr("FungsiTidakAda", `${e.name} belum didefinisikan`);
  }
  return invoke(f, e.args);
}
function invoke(f, args) {
  if (args.length !== f.params.length) throw new RunErr("JumlahArgumen", `${f.name} butuh ${f.params.length} argumen, tetapi diberi ${args.length}`);
  if (frames.length > 120) throw new RunErr("RekursiTerlaluDalam", "pemanggilan berulang terlalu dalam. Periksa base case");
  const callLn = curLn;
  const vars = new Map();
  f.params.forEach((p, i) => {
    if (p.ref) {
      if (args[i].t !== "var") throw new RunErr("BYREFButuhVariabel", `argumen untuk BYREF ${p.name} harus nama variabel`);
      if (!findCell(args[i].name)) readVar(args[i].name);
      vars.set(p.name, findCell(args[i].name));
    } else {
      const v = clone(ev(args[i]));
      vars.set(p.name, { v: coerce(v, p.type, p.name), ty: p.type });
    }
  });
  frames.push({ name: f.name, vars, decl: new Map() });
  let ret = null, rln = f.eln;
  try {
    emit(f.ln, "enter");
    execAll(f.body);
    if (f.retE) { emit(f.eln, "return"); ret = ev(f.retE); rln = f.eln; }
  } catch (x) {
    if (x instanceof Ret) { ret = x.v; rln = x.ln; }
    else if (x instanceof Brk || x instanceof Cont) throw new RunErr("BreakDiLuarLoop", "BREAK/CONTINUE dipakai di luar perulangan");
    else throw x;
  }
  if (f.fn && !ret) { curLn = rln; throw new RunErr("TanpaReturn", `FUNCTION ${f.name} selesai tanpa RETURN`); }
  if (!f.fn && ret) throw new RunErr("ProsedurReturnNilai", `PROCEDURE ${f.name} tidak boleh mengembalikan nilai`);
  if (ret && f.rt) ret = coerce(ret, f.rt, `nilai kembali ${f.name}`);
  emit(rln, "leave", ret ? { ret: val(ret) } : {});
  frames.pop();
  curLn = callLn;
  return ret;
}
function execAll(body) { for (const s of body) exec(s); }
function loopBody(body) {
  try { execAll(body); } catch (x) {
    if (x instanceof Cont) return "cont";
    if (x instanceof Brk) return "brk";
    throw x;
  }
  return null;
}
function exec(s) {
  switch (s.k) {
    case "nop": return;
    case "block": return execAll(s.body);
    case "declare": {
      emit(s.ln, "stmt");
      const f = top();
      for (const n of s.names) {
        (f ? f.decl : GD).set(n, s.type);
        if (s.type.arr || TYPES.has(s.type.base)) (f ? f.vars : G).set(n, { v: defaultOf(s.type, s.ln), ty: s.type });
      }
      return;
    }
    case "const": {
      emit(s.ln, "assign");
      const v = ev(s.e);
      (top() ? top().vars : G).set(s.name, { v, const: true });
      return;
    }
    case "assign": {
      emit(s.ln, "assign");
      const v = ev(s.e);
      place(s.target)[1](clone(v));
      return;
    }
    case "input": {
      emit(s.ln, "assign");
      if (inPos >= stdin.length) throw new RunErr("InputHabis", "tidak ada lagi data masukan untuk INPUT");
      const raw = stdin[inPos++].trim();
      const ty = s.target.t === "var" ? declType(s.target.name) : null;
      let v;
      if (ty?.base === "STRING") v = S(raw);
      else if (ty?.base === "BOOLEAN") v = B(raw.toUpperCase() === "TRUE");
      else if (/^-?\d+$/.test(raw)) v = I(Number(raw));
      else if (/^-?\d*\.\d+$/.test(raw)) v = R(Number(raw));
      else v = S(raw);
      place(s.target)[1](v);
      return;
    }
    case "output": {
      emit(s.ln, "print");
      out += s.args.map((a) => text(ev(a))).join("") + "\n";
      return;
    }
    case "call": { emit(s.ln, "stmt"); callFn(s.e, true); return; }
    case "break": emit(s.ln, "break"); throw new Brk();
    case "continue": emit(s.ln, "continue"); throw new Cont();
    case "return": {
      emit(s.ln, "return");
      if (!top()) throw new RunErr("ReturnDiLuarFungsi", "RETURN hanya boleh di dalam FUNCTION");
      throw new Ret(s.e ? ev(s.e) : null, s.ln);
    }
    case "if": {
      const st = emit(s.ln, "if", { cond: s.condT });
      const c = bool(ev(s.cond));
      st.c = c;
      return execAll(c ? s.then : s.else);
    }
    case "case": {
      emit(s.ln, "case", { cond: s.condT });
      const v = ev(s.cond);
      for (const b of s.br) {
        const hit = b.label === null || b.label.some((L) => (L.eq ? cmp("=", v, ev(L.eq)).v : cmp(">=", v, ev(L.lo)).v && cmp("<=", v, ev(L.hi)).v));
        if (hit) { if (!b.body.length) emit(b.ln, "stmt"); return execAll(b.body); }
      }
      return;
    }
    case "while": {
      for (let n = 0; ; ) {
        const st = emit(s.ln, "while", { cond: s.condT });
        const c = bool(ev(s.cond));
        st.c = c; st.it = c ? ++n : 0;
        if (!c) return;
        if (loopBody(s.body) === "brk") return;
      }
    }
    case "repeat": case "dowhile": {
      emit(s.ln, "stmt");
      for (let n = 1; ; n++) {
        if (loopBody(s.body) === "brk") return;
        const st = emit(s.uln, s.k === "repeat" ? "until" : "while", { cond: s.condT });
        const c = bool(ev(s.cond));
        st.c = c;
        const go = s.k === "repeat" ? !c : c;
        st.it = go ? n + 1 : 0;
        if (!go) return;
      }
    }
    case "for": {
      let i = ev(s.a);
      const end = ev(s.b), step = s.st ? ev(s.st) : I(1);
      num(i); num(end);
      if (num(step) === 0) throw new RunErr("StepNol", "STEP tidak boleh 0");
      for (let n = 1; ; n++) {
        const go = num(step) > 0 ? num(i) <= num(end) : num(i) >= num(end);
        if (!go) { emit(s.ln, "for", { var: s.v, iter: s.iterT, it: 0 }); return; }
        setVar(s.v, i);
        emit(s.ln, "for", { var: s.v, iter: s.iterT, it: n });
        if (loopBody(s.body) === "brk") return;
        i = arith("+", readVar(s.v), step);
      }
    }
    case "foreach": {
      const coll = ev(s.e);
      const items = coll.T === "ARRAY" ? coll.items.map(clone) : coll.T === "STRING" ? [...coll.v].map(S) : null;
      if (!items) throw new RunErr("TipeTidakCocok", `${s.iterT} bukan array`);
      for (let n = 1; ; n++) {
        if (n > items.length) { emit(s.ln, "for", { var: s.v, iter: s.iterT, it: 0 }); return; }
        setVar(s.v, items[n - 1]);
        emit(s.ln, "for", { var: s.v, iter: s.iterT, it: n });
        if (loopBody(s.body) === "brk") return;
      }
    }
  }
  throw new RunErr("Internal", "pernyataan tidak dikenal " + s.k);
}

/* ---------- jalankan ---------- */
const res = { steps, out: "", err: null, cut: false };
let prog;
try {
  prog = parseBlock(() => false);
} catch (x) {
  if (!(x instanceof CompileErr)) throw x;
  fs.writeFileSync(path.join(dir, "res.json"), JSON.stringify({ compile: [x.ln, x.message] }));
  process.exit(0);
}
try {
  execAll(prog);
} catch (x) {
  if (x instanceof Cut) { /* terpotong */ }
  else if (x instanceof RunErr) {
    res.err = [x.nm, x.message];
    const st = snap({ ln: curLn, fn: top()?.name ?? "", o: out, k: "error", err: res.err });
    steps.push(st);
  } else if (x instanceof Brk || x instanceof Cont) {
    res.err = ["BreakDiLuarLoop", "BREAK/CONTINUE dipakai di luar perulangan"];
    steps.push(snap({ ln: curLn, fn: "", o: out, k: "error", err: res.err }));
  } else if (x instanceof Ret) {
    res.err = ["ReturnDiLuarFungsi", "RETURN hanya boleh di dalam FUNCTION"];
    steps.push(snap({ ln: curLn, fn: "", o: out, k: "error", err: res.err }));
  } else throw x;
}
res.out = out;
res.cut = cut;
fs.writeFileSync(path.join(dir, "res.json"), JSON.stringify(res));
