import type { Step, Val } from "./types";
import { isNative, PROF } from "./langs";

const v = (x?: Val) => (x ? x[0] : "?");
const TIPE: Record<string, string> = { int: "bilangan bulat", float: "pecahan", str: "teks", bool: "boolean", NoneType: "kosong (None)", list: "list", tuple: "tuple", dict: "dict", set: "set", function: "fungsi", type: "kelas", obj: "objek", deque: "deque",
  long: "bilangan bulat 64-bit", short: "bilangan bulat kecil", byte: "byte", double: "pecahan", char: "karakter", String: "teks (String)", StringBuilder: "StringBuilder",
  Integer: "Integer (int dalam objek)", Long: "Long", Double: "Double", Boolean: "Boolean", Character: "Character",
  "int[]": "array int", "double[]": "array double", "String[]": "array String", "char[]": "array char", "boolean[]": "array boolean", "long[]": "array long",
  ArrayList: "ArrayList", HashMap: "HashMap", HashSet: "HashSet", TreeMap: "TreeMap", TreeSet: "TreeSet", LinkedList: "LinkedList", ArrayDeque: "ArrayDeque", List: "List", Optional: "Optional",
  number: "angka", string: "teks", boolean: "boolean", undefined: "undefined", null: "null", bigint: "bigint", symbol: "symbol", array: "array", object: "objek", Map: "Map", Set: "Set", Promise: "Promise", Error: "Error", class: "kelas", Date: "Date" };
const same = (a: Val, b: Val) => a[0] === b[0] && JSON.stringify(a[2] ?? null) === JSON.stringify(b[2] ?? null);
const show = (x: Val) => (x[1] === "obj" && x[2]?.cls ? `objek ${x[2].cls}(${(x[2].attrs ?? []).map(([k, y]) => `${k}=${y}`).join(", ")})` : x[0]);
const RUBY: Record<string, string> = { Integer: "bilangan bulat (Integer)", Float: "pecahan (Float)", String: "teks (String)", Symbol: "simbol", Array: "array", Hash: "hash", NilClass: "kosong (nil)", TrueClass: "boolean", FalseClass: "boolean", Range: "rentang" };
const NAT: Record<string, string> = { i32: "bilangan bulat 32-bit", i64: "bilangan bulat 64-bit", u8: "byte", u32: "bilangan bulat tanpa tanda", u64: "bilangan bulat tanpa tanda", usize: "ukuran/indeks (usize)", isize: "bilangan bulat", f32: "pecahan", f64: "pecahan 64-bit", "&str": "teks (&str)",
  float64: "pecahan 64-bit", int64: "bilangan bulat 64-bit", rune: "karakter (rune)", "std::string": "teks (std::string)", "char[]": "teks (array char)", "const char *": "teks (pointer char)", "char *": "teks (pointer char)", "unsigned int": "bilangan bulat tanpa tanda", "long long": "bilangan bulat 64-bit", enum: "enum" };
const RT: Record<string, string> = { numeric: "angka (numeric)", integer: "bilangan bulat (integer)", character: "teks (character)", logical: "logika (TRUE/FALSE)", list: "list", "data.frame": "data frame (tabel)", factor: "faktor (kategori)", function: "fungsi", NULL: "kosong (NULL)", matrix: "matriks" };
const PS: Record<string, string> = { INTEGER: "bilangan bulat (INTEGER)", REAL: "pecahan (REAL)", STRING: "teks (STRING)", BOOLEAN: "logika (BOOLEAN)", ARRAY: "array" };
export const tipe = (t: string, lang?: string) => (lang === "ruby" && RUBY[t]) || (lang === "r" && RT[t]) || (lang === "pseudo" && PS[t]) || NAT[t] || TIPE[t] || (/\*$/.test(t) ? `pointer ke ${t.replace(/\s*\*$/, "")}` : t);

/** Kalimat penjelasan satu langkah, dalam bahasa sehari-hari. */
export function narrate(s: Step, prev: Step | undefined, code: string, lang = "py"): string {
  if (lang !== "py") return narrateJs(s, prev, code, lang);
  const line = (code.split("\n")[s.ln - 1] ?? "").trim();
  const at = `Baris ${s.ln}`;
  const scope = s.fn ? s.l ?? {} : s.g;
  const before = prev ? (s.fn && prev.fn === s.fn ? prev.l ?? {} : prev.g) : {};
  const changed = Object.keys(scope).filter((k) => !before[k] || !same(before[k], scope[k]));
  const newOut = prev ? s.o.slice(prev.o.length) : s.o;
  switch (s.k) {
    case "error": return `${at} gagal: ${s.err?.[0]}. ${s.err?.[1]}. Program berhenti di sini.`;
    case "enter": return `Mesin fungsi ${s.fn}() mulai bekerja${Object.keys(s.l ?? {}).length ? " dengan " + Object.entries(s.l ?? {}).map(([k, x]) => `${k} = ${x[0]}`).join(", ") : ""}.`;
    case "leave": return `${s.fn}() selesai dan mengeluarkan ${s.ret && s.ret[1] !== "NoneType" ? "nilai " + v(s.ret) : "None (tidak ada nilai)"}. Kotak lokalnya dibuang.`;
    case "def": return `${at}: resep fungsi ${line.replace(/^def\s+/, "").replace(/\(.*$/, "")}() disimpan. Isinya belum dijalankan sampai fungsi dipanggil.`;
    case "if": case "case": return `${at}: kondisi ${s.cond ?? ""} bernilai ${s.c ? "True, jadi blok di bawahnya dijalankan" : "False, jadi blok di bawahnya dilewati"}.`;
    case "while": return s.c ? `${at}: ${s.cond} masih True, putaran ke-${s.it} dimulai.` : `${at}: ${s.cond} sudah False, perulangan berhenti.`;
    case "for": return s.it ? `${at}: putaran ke-${s.it}, ${s.var} = ${v(scope[s.var ?? ""])}.` : `${at}: semua isi ${s.iter} sudah dilewati, perulangan selesai.`;
    case "print": return newOut ? `${at} menampilkan ${JSON.stringify(newOut.replace(/\n$/, ""))} di layar.` : `${at}: print dijalankan.`;
    case "import": return `${at}: modul dimuat dan siap dipakai.`;
    case "break": return `${at}: break, keluar dari perulangan sekarang juga.`;
    case "continue": return `${at}: continue, lompat ke putaran berikutnya.`;
    case "return": return `${at}: return menyiapkan nilai yang dikembalikan.`;
  }
  if (changed.length) {
    return `${at}: ` + changed.map((k) => (before[k] ? `isi kotak ${k} berubah dari ${show(before[k])} menjadi ${show(scope[k])}` : scope[k][1] === "type" ? `cetak biru kelas ${k} disimpan` : `kotak baru ${k} berisi ${show(scope[k])} (${tipe(scope[k][1])})`)).join(", ") + ".";
  }
  if (newOut) return `${at} menampilkan ${JSON.stringify(newOut.replace(/\n$/, ""))} di layar.`;
  return `${at} dijalankan.`;
}

const call = (f: string) => (f.includes(" ") ? f : `${f}()`);

/** Narasi untuk JavaScript/TypeScript, termasuk event loop. */
function narrateJs(s: Step, prev: Step | undefined, code: string, lang = "js"): string {
  const java = lang === "java" || lang === "kotlin";
  const up = lang === "r" || lang === "pseudo";
  const T = up ? "TRUE" : "true", F = up ? "FALSE" : "false";
  const con = isNative(lang) ? PROF[lang].print : lang === "kotlin" ? "println" : java ? "System.out" : "console.log";
  const line = (code.split("\n")[s.ln - 1] ?? "").trim();
  const at = `Baris ${s.ln}`;
  const scope = s.fn ? s.l ?? {} : s.g;
  const before = prev ? (s.fn && prev.fn === s.fn ? prev.l ?? {} : prev.g) : {};
  const changed = Object.keys(scope).filter((k) => !before[k] || !same(before[k], scope[k]));
  const newOut = prev ? s.o.slice(prev.o.length) : s.o;
  const q = s.q, pq = prev?.q;
  switch (s.k) {
    case "error": return `${at} gagal: ${s.err?.[0]}: ${s.err?.[1]}. Program berhenti di sini.`;
    case "enter": {
      const args = Object.entries(s.l ?? {}).map(([k, x]) => `${k} = ${x[0]}`).join(", ");
      const lbl = call(s.fn);
      let src = "";
      if (q && q.st.length === 1 && pq && !pq.st.includes(lbl)) {
        if (pq.mic.includes(lbl)) src = "Call stack kosong, jadi event loop mengambil microtask berikutnya: ";
        else if (pq.mac.includes(lbl) || pq.api.some(([a]) => a.startsWith(lbl))) src = `Semua microtask sudah habis, jadi event loop mengambil tugas dari antrean macrotask (jam ${q.t} ms): `;
      }
      return `${src}${lbl} masuk call stack${args ? " dengan " + args : ""}.`;
    }
    case "leave":
      if (java && s.fn.startsWith("new ")) return `Konstruktor ${s.fn.slice(4)} selesai. Objek baru siap dipakai, alamatnya disimpan di variabel.`;
      return `${call(s.fn)} selesai${s.ret && s.ret[1] !== "undefined" && s.ret[1] !== "NilClass" && s.ret[1] !== "null" && s.ret[1] !== "NULL" ? " dan mengembalikan " + v(s.ret) : ""}, lalu keluar dari call stack.`;
    case "def": return /^(export\s+)?(abstract\s+)?class\b/.test(line)
      ? `${at}: kelas ${line.replace(/^(export\s+)?(abstract\s+)?class\s+/, "").split(/[\s{<]/)[0]} didefinisikan.`
      : `${at}: deklarasi fungsi ${line.replace(/^(export\s+)?(async\s+)?function\*?\s*/, "").split("(")[0]}() sudah di-hoist, jadi bisa dipanggil sebelum barisnya. Isinya belum dijalankan.`;
    case "if":
      if (s.c == null) return `${at}: kondisi ${s.cond ?? ""} diperiksa${line.startsWith("when") ? ", lalu cabang when yang cocok dijalankan" : ` dan perintah di baris yang sama dijalankan bila hasilnya ${T}`}.`;
      return `${at}: kondisi ${s.cond ?? ""} bernilai ${s.c ? `${T}, jadi blok if dijalankan` : `${F}, jadi blok if dilewati`}.`;
    case "while": return s.c ? `${at}: ${s.cond} masih ${T}, putaran ke-${s.it} dimulai.` : `${at}: ${s.cond} sudah ${F}, perulangan berhenti.`;
    case "until": return s.c ? `${at}: UNTIL ${s.cond} bernilai TRUE, jadi REPEAT berhenti.` : `${at}: ${s.cond} masih FALSE, jadi kembali ke REPEAT untuk putaran ke-${s.it}.`;
    case "for":
      if (lang === "pseudo" && s.var != null && !s.it && / TO /.test(s.iter ?? "")) return `${at}: ${s.var} sudah melewati batas ${s.iter}, perulangan FOR selesai.`;
      if (s.var != null) return s.it ? `${at}: putaran ke-${s.it}, ${s.var} = ${v(scope[s.var.replace(/[[\]{}\s]/g, "").split(",")[0]])}.` : `${at}: semua isi ${s.iter} sudah dilewati, perulangan selesai.`;
      if (s.cond != null) return s.c ? `${at}: ${s.cond} bernilai ${T}, putaran ke-${s.it} dimulai.` : `${at}: ${s.cond} bernilai ${F}, perulangan selesai.`;
      break;
    case "print": return newOut ? `${at}: ${con} menulis ${JSON.stringify(newOut.replace(/\n$/, ""))} ke konsol.` : `${at}: ${con} dijalankan.`;
    case "break": return `${at}: break, keluar dari perulangan sekarang juga.`;
    case "continue": return `${at}: continue, lompat ke putaran berikutnya.`;
    case "return": return `${at}: return menyiapkan nilai yang dikembalikan.`;
    case "throw": return `${at}: throw melempar ${java ? "exception" : "error"}. Eksekusi melompat ke catch terdekat.`;
    case "case": return `${at}: ${s.cond ? s.cond + " dicocokkan" : "nilai dicocokkan"} dengan setiap cabang, lalu cabang yang cocok dijalankan.`;
    case "switch": return java ? `${at}: switch mencari case yang cocok dengan nilainya.` : `${at}: switch mencari case yang sama persis (===) dengan nilainya.`;
  }
  const parts: string[] = [];
  if (prev?.k === "leave" && prev.fn !== s.fn) {
    parts.push(`${call(prev.fn)} sudah selesai, eksekusi kembali ke ${s.fn ? call(s.fn) : "program utama"}`);
    changed.length = 0;
  }
  if (q && pq) {
    const nApi = q.api.length - pq.api.length, nMac = q.mac.length - pq.mac.length, nMic = q.mic.length - pq.mic.length;
    if (nApi > 0) parts.push(`${q.api[q.api.length - 1][0]} diserahkan ke Web API dan menunggu di sana`);
    else if (nMac > 0) parts.push(`${q.mac[q.mac.length - 1]} langsung siap di antrean macrotask`);
    if (nMic > 0) parts.push(`${q.mic[q.mic.length - 1]} masuk antrean microtask`);
  }
  if (changed.length) parts.push(changed.map((k) => (before[k] ? `${k} berubah dari ${show(before[k])} menjadi ${show(scope[k])}` : `${k} dibuat berisi ${show(scope[k])} (${tipe(scope[k][1], lang)})`)).join(", "));
  if (newOut) parts.push(`konsol menampilkan “${newOut.replace(/\n$/, "").replace(/\n/g, " ↵ ")}”`);
  if (!parts.length && lang === "pseudo" && /^DECLARE\b/i.test(line)) return `${at}: DECLARE mencatat nama dan tipe variabel. Kotak variabel biasa baru terisi saat diberi nilai.`;
  return parts.length ? `${at}: ${parts.join("; ")}.` : `${at} dijalankan.`;
}
