/* Profil setiap dunia kode: judul, papan nama, warna mesin, dan kata kunci khas bahasanya. */
export type Kind = "py" | "js" | "dsa" | "data" | "java" | "kotlin" | "c" | "cpp" | "go" | "rust" | "ruby" | "php" | "r" | "csharp" | "dart" | "pseudo";
export const NATIVE = ["c", "cpp", "go", "rust", "ruby", "php", "r", "csharp", "dart", "pseudo"] as const;
export type NativeLang = (typeof NATIVE)[number];
export const isNative = (x: unknown): x is NativeLang => NATIVE.includes(x as NativeLang);

export interface Prof {
  title: string; sub: string;
  /** papan di atas layar keluaran */
  con: string;
  /** nama perintah cetak di narasi */
  print: string;
  /** kondisi ditulis di dalam kurung: if (x) */
  paren: boolean;
  /** true/false huruf kecil */
  lc: boolean;
  machine: number; gate: number; fnWord: string; board: string; boardEmpty: string; none: string;
  robot: string;
  /** TRUE/FALSE dan kata kunci gerbang ditulis huruf besar (R, pseudocode) */
  up?: boolean;
}
const P = (o: Partial<Prof> & Pick<Prof, "title" | "sub">): Prof => ({
  con: "KONSOL · keluaran", print: "print", paren: true, lc: true, machine: 0x1d4fc4, gate: 0xd8301f, fnWord: "FUNGSI",
  board: "PAPAN DATA", boardEmpty: "List angka akan tampil di sini sebagai batang", none: "None", robot: "Kodi", ...o,
});
export const PROF: Record<Kind, Prof> = {
  py: P({ title: "Lab Python", sub: "Variabel, keluaran, dan alur program", con: "LAYAR · keluaran", paren: false, lc: false }),
  js: P({ title: "Dapur JavaScript", sub: "Nilai, konsol, dan event loop", con: "KONSOL · console.log", print: "console.log", machine: 0xf5c400, gate: 0x1d4fc4, none: "undefined", robot: "Jeka" }),
  dsa: P({ title: "Lab Algoritma", sub: "Data, langkah, dan penunjuk", con: "LAYAR · keluaran", paren: false, lc: false, machine: 0x6a3fb5 }),
  data: P({ title: "Lab Data", sub: "Tabel, kolom, dan angka", con: "LAYAR · keluaran", paren: false, lc: false, machine: 0x2f7d5b }),
  java: P({ title: "Pabrik JVM", sub: "Variabel, method, dan array", con: "KONSOL · System.out", print: "System.out", machine: 0xe76f00, gate: 0x14306e, fnWord: "METHOD", board: "PAPAN ARRAY", boardEmpty: "Array angka akan tampil di sini sebagai batang", none: "void" }),
  kotlin: P({ title: "Bengkel Kotlin", sub: "val, var, fun, dan list", con: "KONSOL · println", print: "println", machine: 0xe44857, gate: 0x7f52ff, fnWord: "FUN", board: "PAPAN LIST", none: "Unit" }),
  c: P({ title: "Ruang Mesin C", sub: "Variabel, array, pointer, dan fungsi", con: "TERMINAL · printf", print: "printf", machine: 0x5c6bc0, gate: 0x283593, board: "PAPAN ARRAY", boardEmpty: "Array angka akan tampil di sini sebagai batang", none: "void" }),
  cpp: P({ title: "Bengkel C++", sub: "Variabel, vector, kelas, dan fungsi", con: "TERMINAL · std::cout", print: "std::cout", machine: 0x00599c, gate: 0x004482, board: "PAPAN VECTOR", boardEmpty: "Vector atau array angka akan tampil di sini sebagai batang", none: "void" }),
  go: P({ title: "Gudang Go", sub: "Variabel, slice, map, dan fungsi", con: "TERMINAL · fmt.Println", print: "fmt.Println", paren: false, machine: 0x00add8, gate: 0x00758f, fnWord: "FUNC", board: "PAPAN SLICE", boardEmpty: "Slice angka akan tampil di sini sebagai batang", none: "tanpa nilai" }),
  rust: P({ title: "Pandai Besi Rust", sub: "let, Vec, ownership, dan fn", con: "TERMINAL · println!", print: "println!", paren: false, machine: 0xb7410e, gate: 0x5a2d0c, fnWord: "FN", board: "PAPAN VEC", boardEmpty: "Vec atau array angka akan tampil di sini sebagai batang", none: "()" }),
  ruby: P({ title: "Taman Ruby", sub: "Variabel, array, hash, dan method", con: "KONSOL · puts", print: "puts", paren: false, machine: 0xcc342d, gate: 0x8b1e1a, fnWord: "METHOD", board: "PAPAN ARRAY", boardEmpty: "Array angka akan tampil di sini sebagai batang", none: "nil" }),
  php: P({ title: "Kantor PHP", sub: "Variabel, array, fungsi, dan objek", con: "HALAMAN · echo", print: "echo", machine: 0x777bb4, gate: 0x4f5b93, board: "PAPAN ARRAY", boardEmpty: "Array angka akan tampil di sini sebagai batang", none: "null" }),
  r: P({ title: "Lab Statistik R", sub: "Vektor, data frame, dan fungsi", con: "KONSOL · print", print: "print", lc: false, up: true, machine: 0x276dc3, gate: 0x165caa, board: "PAPAN VEKTOR", boardEmpty: "Vektor angka akan tampil di sini sebagai batang", none: "NULL" }),
  csharp: P({ title: "Studio C#", sub: "Variabel, List, method, dan kelas", con: "KONSOL · Console.WriteLine", print: "Console.WriteLine", machine: 0x68217a, gate: 0x239120, fnWord: "METHOD", board: "PAPAN LIST", boardEmpty: "Array atau List angka akan tampil di sini sebagai batang", none: "null" }),
  pseudo: P({ title: "Lab Pseudocode", sub: "Algoritma yang dibaca seperti kalimat", con: "LAYAR · OUTPUT", print: "OUTPUT", paren: false, lc: false, up: true, machine: 0x2e7d6b, gate: 0x6a3fb5, fnWord: "FUNCTION", board: "PAPAN ARRAY", boardEmpty: "Array angka akan tampil di sini sebagai batang", none: "tanpa nilai" }),
  dart: P({ title: "Hanggar Dart", sub: "Variabel, List, fungsi, dan kelas", con: "KONSOL · print", print: "print", machine: 0x0175c2, gate: 0x02569b, board: "PAPAN LIST", boardEmpty: "List angka akan tampil di sini sebagai batang", none: "null" }),
};

/** Jalur framework memakai mesin bahasa dasarnya, tetapi ruangannya diberi nama dan warna sendiri. */
const FLAVOR: Record<string, Partial<Prof> & Pick<Prof, "title" | "sub">> = {
  react: { title: "Studio React", sub: "Komponen, state, dan render ulang", machine: 0x61dafb, gate: 0x20232a },
  vue: { title: "Kebun Vue", sub: "Data reaktif, v-model, dan komponen", machine: 0x42b883, gate: 0x35495e },
  nextjs: { title: "Dapur Next.js", sub: "Halaman, server, dan data", machine: 0x111111, gate: 0x0070f3 },
  angular: { title: "Studio Angular", sub: "Komponen, signal, dan router", machine: 0xdd0031, gate: 0x7b1fa2 },
  svelte: { title: "Bengkel Svelte", sub: "Rune, state, dan komponen", machine: 0xff3e00, gate: 0x40b3ff },
  jquery: { title: "Meja jQuery", sub: "Selector, event, dan elemen", machine: 0x0769ad, gate: 0x7acef4 },
  laravel: { title: "Kantor Laravel", sub: "Rute, controller, dan Eloquent", machine: 0xff2d20, gate: 0x8f1d16 },
  compose: { title: "Studio Compose", sub: "Composable, state, dan rekomposisi", machine: 0x4285f4, gate: 0x34a853 },
  flutter: { title: "Studio Flutter", sub: "Widget, state, dan build ulang", machine: 0x02569b, gate: 0x13b9fd },
  kmp: { title: "Jembatan Multiplatform", sub: "Kode bersama untuk Android dan iOS", machine: 0x7f52ff, gate: 0xe44857 },
  flowg: { title: "Lab Flowchart", sub: "Simbol Flowgorithm dijalankan satu per satu", machine: 0x2f6fb5, gate: 0xe0a100, fnWord: "FUNCTION" },
  slm: { title: "Meja Slicing Mobile", sub: "Dari desain ke ukuran, tema, dan layout", machine: 0xf24e1e, gate: 0x02569b },
};
export function prof(kind: Kind, track?: string): Prof {
  const f = track ? FLAVOR[track] : undefined;
  return f ? { ...PROF[kind], ...f } : PROF[kind];
}
