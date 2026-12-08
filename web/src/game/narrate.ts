import type { Step, Val } from "./types";

const v = (x?: Val) => (x ? x[0] : "?");
const TIPE: Record<string, string> = { int: "bilangan bulat", float: "pecahan", str: "teks", bool: "boolean", NoneType: "kosong (None)", list: "list", tuple: "tuple", dict: "dict", set: "set", function: "fungsi", type: "tipe" };
export const tipe = (t: string) => TIPE[t] ?? t;

/** Kalimat penjelasan satu langkah, dalam bahasa sehari-hari. */
export function narrate(s: Step, prev: Step | undefined, code: string): string {
  const line = (code.split("\n")[s.ln - 1] ?? "").trim();
  const at = `Baris ${s.ln}`;
  const scope = s.fn ? s.l ?? {} : s.g;
  const before = prev ? (s.fn && prev.fn === s.fn ? prev.l ?? {} : prev.g) : {};
  const changed = Object.keys(scope).filter((k) => !before[k] || before[k][0] !== scope[k][0]);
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
    return `${at}: ` + changed.map((k) => (before[k] ? `isi kotak ${k} berubah dari ${before[k][0]} menjadi ${scope[k][0]}` : `kotak baru ${k} berisi ${scope[k][0]} (${tipe(scope[k][1])})`)).join(", ") + ".";
  }
  if (newOut) return `${at} menampilkan ${JSON.stringify(newOut.replace(/\n$/, ""))} di layar.`;
  return `${at} dijalankan.`;
}
