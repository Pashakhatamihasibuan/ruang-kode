/* Jenis setiap baris (if, for, print, assign...) dan pengisian hasil kondisi/iterasi setelah rekaman,
   disalin dari analyse() dan post() di tools/build/java/JTrace.java agar hasilnya sama dengan rekaman bawaan. */
/* eslint-disable @typescript-eslint/no-explicit-any */

export interface LineInfo { kind: (string | null)[]; cond: (string | null)[]; vr: (string | null)[]; blockEnd: number[]; inl: boolean[]; inlBody: (string | null)[] }

function stripStr(s: string) { return s.replace(/"([^"\\]|\\.)*"/g, '""').replace(/'([^'\\]|\\.)'/g, "''").replace(/\/\/.*$/, ""); }
function countOpen(t: string) { const s = stripStr(t); let d = 0; for (const ch of s) { if (ch === "{") d++; else if (ch === "}") d--; } return d; }
function paren(h: string): string | null {
  const a = h.indexOf("(");
  if (a < 0) return null;
  let d = 0;
  for (let i = a; i < h.length; i++) { const c = h[i]; if (c === "(") d++; else if (c === ")") { d--; if (d === 0) return h.slice(a + 1, i).trim(); } }
  return h.slice(a + 1).trim();
}

export function analyse(lines: string[]): LineInfo {
  const n = lines.length;
  const info: LineInfo = { kind: new Array(n + 2).fill(null), cond: new Array(n + 2).fill(null), vr: new Array(n + 2).fill(null), blockEnd: new Array(n + 2).fill(0), inl: new Array(n + 2).fill(false), inlBody: new Array(n + 2).fill(null) };
  for (let i = 0; i < n; i++) {
    const t = lines[i].trim();
    let k = "stmt";
    const head = t.startsWith("}") ? t.slice(1).trim() : t;
    if (head.startsWith("if ") || head.startsWith("if(") || head.startsWith("else if")) { k = "if"; info.cond[i + 1] = paren(head); }
    else if (head.startsWith("while ") || head.startsWith("while(")) { k = t.startsWith("}") ? "stmt" : "while"; info.cond[i + 1] = paren(head); }
    else if (head.startsWith("for ") || head.startsWith("for(")) {
      k = "for";
      const p = paren(head);
      if (p != null) {
        let first = p.includes(":") && !p.includes(";") ? p.slice(0, p.indexOf(":")) : p.includes(";") ? p.slice(0, p.indexOf(";")) : p;
        first = first.trim();
        const eq = first.indexOf("=");
        if (eq > 0) first = first.slice(0, eq).trim();
        const parts = first.split(/\s+/);
        info.vr[i + 1] = parts[parts.length - 1];
      }
    }
    else if (head.startsWith("return")) k = "return";
    else if (head.startsWith("System.out.print") || head.startsWith("IO.print")) k = "print";
    else if (/^[\w<>[\], .?]+\s+\w+\s*=[^=].*/.test(head) || /^[\w.[\]]+\s*([+\-*/%]?=|\+\+|--).*/.test(head)) k = "assign";
    info.kind[i + 1] = k;
    info.blockEnd[i + 1] = i + 1;
    if (k === "if" || k === "while") {
      const h2 = stripStr(head);
      const a = h2.indexOf("(");
      let d = 0, e = -1;
      for (let c = Math.max(a, 0); a >= 0 && c < h2.length; c++) { const ch = h2[c]; if (ch === "(") d++; else if (ch === ")") { d--; if (d === 0) { e = c; break; } } }
      const rest = e >= 0 ? h2.slice(e + 1).trim() : "";
      if (rest !== "" && !rest.startsWith("{")) { info.inl[i + 1] = true; info.inlBody[i + 1] = rest; }
    }
    const open = t.lastIndexOf("{");
    if (open >= 0 && countOpen(t) > 0) {
      let depth = 0;
      outer: for (let j = i; j < n; j++) {
        const s = stripStr(lines[j]);
        for (let c = 0; c < s.length; c++) {
          const ch = s[c];
          if (ch === "{") depth++;
          else if (ch === "}") { depth--; if (depth === 0 && j > i) { info.blockEnd[i + 1] = j + 1; break outer; } }
        }
        if (j === i && depth <= 0) break;
      }
    } else if (k === "if" || k === "for" || k === "while") info.blockEnd[i + 1] = i + 2;
  }
  return info;
}

/** Nilai mentah kunci tingkat atas (pembanding seperti JTrace). */
function field(o: any, key: string): string | undefined { return o && key in o ? JSON.stringify(o[key]) : undefined; }

export function post(steps: any[], L: LineInfo, off: number) {
  const iter = new Map<string, number>();
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!(s.k === "if" || s.k === "while" || s.k === "for")) continue;
    let nx: any = null;
    for (let j = i + 1; j < steps.length; j++) {
      const c = steps[j];
      if (c.depth === s.depth && c.k !== "enter" && c.k !== "leave") { nx = c; break; }
      if (c.depth < s.depth) break;
    }
    const Ln = s.ln + off, E = Ln < L.blockEnd.length ? L.blockEnd[Ln] : Ln;
    let inside = nx != null && nx.ln + off > Ln && nx.ln + off <= E;
    if (E === Ln) inside = false;
    const key = s.depth + ":" + s.fn + ":" + s.ln;
    if (Ln < L.inl.length && L.inl[Ln]) {
      const body = L.inlBody[Ln];
      if (s.k !== "if" || body == null || /^(break|continue)\b/.test(body)) continue;
      const n1 = i + 1 < steps.length ? steps[i + 1] : null;
      if (/^(return|throw)\b/.test(body)) {
        s.c = !!n1 && ((n1.k === "leave" && n1.depth === s.depth) || n1.k === "error");
      } else if (n1 && n1.k === "enter" && n1.depth > s.depth) s.c = true;
      else {
        const tm = /^(?:this\.)?(\w+)\s*(?:\[[^\]]*\]\s*)?(?:[+\-*/%]?=(?!=)|\+\+|--|\.)/.exec(body);
        let ch: boolean;
        if (nx == null) ch = false;
        else if (nx.o !== s.o) ch = true;
        else if (tm) {
          const v = tm[1];
          const a0 = s.fn === "" ? s.g : s.l, a1 = s.fn === "" ? nx.g : nx.l;
          ch = field(a0, v) !== field(a1, v);
          if (!ch && field(a0, "this") != null) ch = field(a0, "this") !== field(a1, "this");
        } else ch = false;
        if (nx == null && n1 && n1.k === "error") ch = true;
        s.c = ch;
      }
      continue;
    }
    if (s.k === "if") s.c = inside;
    else {
      if (s.k === "while") s.c = inside;
      if (inside) { const k = (iter.get(key) || 0) + 1; iter.set(key, k); s.it = k; }
      else { s.it = 0; iter.delete(key); }
    }
  }
}
