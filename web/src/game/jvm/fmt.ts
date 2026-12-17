/* Format angka dan teks persis seperti Java: Double.toString, Float.toString, String.format. */

/** Double.toString (JDK 19+: representasi desimal terpendek). */
export function jDouble(x: number): string {
  if (Number.isNaN(x)) return "NaN";
  if (x === Infinity) return "Infinity";
  if (x === -Infinity) return "-Infinity";
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e7) {
    let s = shortest(a, false);
    if (!s.includes(".")) s += ".0";
    return (x < 0 ? "-" : "") + s;
  }
  return (x < 0 ? "-" : "") + sci(a, false);
}

export function jFloat(x: number): string {
  if (Number.isNaN(x)) return "NaN";
  if (x === Infinity) return "Infinity";
  if (x === -Infinity) return "-Infinity";
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e7) {
    let s = shortest(a, true);
    if (!s.includes(".")) s += ".0";
    return (x < 0 ? "-" : "") + s;
  }
  return (x < 0 ? "-" : "") + sci(a, true);
}

/** Digit terpendek (sebagai desimal biasa) yang dibaca kembali menjadi nilai yang sama. */
function digits(a: number, f: boolean): [string, number] {
  // kembalikan [digit tanpa titik, eksponen desimal] dengan nilai = 0.d1d2... * 10^e
  let s: string;
  if (!f) s = a.toExponential();
  else {
    s = "";
    for (let p = 1; p <= 9; p++) { const t = a.toExponential(p - 1); if (Math.fround(parseFloat(t)) === a) { s = t; break; } }
    if (!s) s = a.toExponential(8);
  }
  const [m, e] = s.split("e");
  const ds = m.replace(".", "").replace(/0+$/, "") || "0";
  return [ds, parseInt(e, 10) + 1];
}

function shortest(a: number, f: boolean): string {
  const [ds, e] = digits(a, f);
  if (e <= 0) return "0." + "0".repeat(-e) + ds;
  if (e >= ds.length) return ds + "0".repeat(e - ds.length);
  return ds.slice(0, e) + "." + ds.slice(e);
}

function sci(a: number, f: boolean): string {
  const [ds, e] = digits(a, f);
  const mant = ds[0] + "." + (ds.slice(1) || "0");
  return mant + "E" + (e - 1);
}

/** String.hashCode */
export function strHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

export class FormatError extends Error {
  partial = "";
  constructor(public jname: string, msg: string) { super(msg); }
}

export interface FmtArg { kind: "int" | "long" | "double" | "float" | "char" | "bool" | "str" | "null" | "obj"; v: unknown; s: string; jtype: string }

function group(intPart: string): string { return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

/** String.format dengan Locale bahasa Inggris (seperti JVM pelacak). */
export function jFormat(fmt: string, args: FmtArg[]): string {
  let out = "";
  try { return jFormat0(fmt, args, (s) => { out = s; }); } catch (e) { if (e instanceof FormatError) e.partial = out; throw e; }
}

function jFormat0(fmt: string, args: FmtArg[], prog: (s: string) => void): string {
  let out = "";
  let ai = 0;
  const re = /%(\d+\$)?([-#+ 0,(<]*)?(\d+)?(\.\d+)?([a-zA-Z%])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fmt))) {
    out += fmt.slice(last, m.index);
    prog(out);
    last = re.lastIndex;
    const flags = m[2] || "";
    const width = m[3] ? parseInt(m[3], 10) : 0;
    const prec = m[4] ? parseInt(m[4].slice(1), 10) : -1;
    const conv = m[5];
    if (conv === "n") { out += "\n"; continue; }
    if (conv === "%") { out += pad("%", width, flags); continue; }
    let arg: FmtArg | undefined;
    if (m[1]) arg = args[parseInt(m[1], 10) - 1];
    else if (flags.includes("<")) arg = args[ai - 1];
    else arg = args[ai++];
    if (!arg) throw new FormatError("MissingFormatArgumentException", `Format specifier '${m[0]}'`);
    let s: string;
    const lc = conv.toLowerCase();
    switch (lc) {
      case "d": {
        if (arg.kind === "null") { s = "null"; break; }
        if (arg.kind !== "int" && arg.kind !== "long") throw new FormatError("IllegalFormatConversionException", `d != ${arg.jtype}`);
        let v = BigInt(arg.v as number | bigint);
        const neg = v < 0n;
        if (neg) v = -v;
        let body = v.toString();
        if (flags.includes(",")) body = group(body);
        s = sign(body, neg, flags, width);
        break;
      }
      case "x": case "o": {
        if (arg.kind !== "int" && arg.kind !== "long") throw new FormatError("IllegalFormatConversionException", `${conv} != ${arg.jtype}`);
        let v = BigInt(arg.v as number | bigint);
        if (v < 0n) v = arg.kind === "int" ? v + (1n << 32n) : v + (1n << 64n);
        s = v.toString(lc === "x" ? 16 : 8);
        if (flags.includes("0") && width) s = s.padStart(width, "0");
        break;
      }
      case "f": case "e": case "g": {
        if (arg.kind === "null") { s = "null"; break; }
        if (arg.kind !== "double" && arg.kind !== "float") throw new FormatError("IllegalFormatConversionException", `${conv} != ${arg.jtype}`);
        const x = arg.v as number;
        if (Number.isNaN(x)) { s = "NaN"; break; }
        if (!Number.isFinite(x)) { s = x > 0 ? (flags.includes("+") ? "+Infinity" : "Infinity") : "-Infinity"; break; }
        const p = prec < 0 ? 6 : prec;
        const neg = x < 0 || Object.is(x, -0);
        const a = Math.abs(x);
        let body: string;
        if (lc === "f") {
          body = toFixedExact(arg.kind === "float" ? parseFloat(jFloat(a)) : a, p);
          if (flags.includes(",")) { const [ip, fp] = body.split("."); body = group(ip) + (fp !== undefined ? "." + fp : ""); }
        } else if (lc === "e") {
          const t = a.toExponential(p);
          const [mm, ee] = t.split("e");
          const en = parseInt(ee, 10);
          body = mm + "e" + (en < 0 ? "-" : "+") + String(Math.abs(en)).padStart(2, "0");
        } else body = String(a);
        s = sign(body, neg, flags, width);
        break;
      }
      case "s": {
        s = arg.s;
        if (prec >= 0) s = s.slice(0, prec);
        break;
      }
      case "c": {
        if (arg.kind === "null") s = "null";
        else if (arg.kind === "char") s = arg.s;
        else if (arg.kind === "int") s = String.fromCodePoint(arg.v as number);
        else throw new FormatError("IllegalFormatConversionException", `c != ${arg.jtype}`);
        break;
      }
      case "b": s = arg.kind === "null" ? "false" : arg.kind === "bool" ? arg.s : "true"; break;
      case "h": s = arg.kind === "null" ? "null" : String(arg.v); break;
      default: throw new FormatError("UnknownFormatConversionException", `Conversion = '${conv}'`);
    }
    if (conv !== lc && conv !== "%") s = s.toUpperCase();
    out += pad(s, width, flags);
  }
  out += fmt.slice(last);
  return out;
}

function sign(body: string, neg: boolean, flags: string, width: number): string {
  let pre = neg ? "-" : flags.includes("+") ? "+" : flags.includes(" ") ? " " : "";
  let post = "";
  if (neg && flags.includes("(")) { pre = "("; post = ")"; }
  if (flags.includes("0") && width) {
    const need = width - pre.length - post.length - body.length;
    if (need > 0) body = "0".repeat(need) + body;
  }
  return pre + body + post;
}

function pad(s: string, width: number, flags: string): string {
  if (s.length >= width) return s;
  return flags.includes("-") ? s.padEnd(width) : s.padStart(width);
}

/** Pembulatan HALF_UP atas nilai desimal persis dari double (seperti Formatter Java). */
function toFixedExact(a: number, p: number): string {
  if (a >= 1e21) {
    const b = BigInt(Math.round(a));
    return b.toString() + (p ? "." + "0".repeat(p) : "");
  }
  // Java memakai nilai Double.toString lalu dibulatkan HALF_UP
  const ds = jDouble(a);
  if (/E/.test(ds)) return a.toFixed(p);
  const [ip, fp = ""] = ds.split(".");
  if (fp.length <= p) return ip + (p ? "." + fp.padEnd(p, "0") : "");
  const keep = fp.slice(0, p);
  const roundUp = fp.charCodeAt(p) >= 53;
  let digitsStr = ip + keep;
  if (roundUp) {
    const n = BigInt(digitsStr) + 1n;
    digitsStr = n.toString().padStart(digitsStr.length, "0");
  }
  const ipLen = digitsStr.length - p;
  return digitsStr.slice(0, ipLen) + (p ? "." + digitsStr.slice(ipLen) : "");
}
