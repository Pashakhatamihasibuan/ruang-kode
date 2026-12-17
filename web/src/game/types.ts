/* Data pelajaran interaktif (dibuat tools/build/game.py dari eksekusi Python sungguhan). */
export interface DF { cols: string[]; rows: string[][]; idx: string[]; nr: number; nc: number }
export interface ValX { df?: DF; keys?: string[]; items?: [string, string][]; pairs?: [string, string, string][]; n?: number; cls?: string; attrs?: [string, string, string][]; id?: number }
export type Val = [string, string] | [string, string, ValX];
export interface Step {
  ln: number; fn: string; k: string; o: string;
  g: Record<string, Val>; l?: Record<string, Val>;
  c?: boolean; cond?: string; it?: number; var?: string; iter?: string; ret?: Val; err?: [string, string];
  /** JS: call stack, Web API (label, sisa ms), antrean macrotask dan microtask, jam virtual */
  q?: { st: string[]; api: [string, number | null][]; mac: string[]; mic: string[]; t: number };
}
export interface Run { s: Step[]; o: string; err: [string, string] | null; cut: boolean; fin: Record<string, Val>; ok?: boolean }
export interface MissionIsi { type: "isi"; t: string; brief: string; code: string; blanks: [string, string[]][]; goal: { out?: string; vars?: Record<string, string> }; runs: Record<string, Run>; hint: string; why: string; api?: unknown }
export interface MissionTebak { type: "tebak"; t: string; brief: string; code: string; choices: string[]; a: number; run: Run; hint: string; why: string; api?: unknown }
export type Mission = MissionIsi | MissionTebak;
export interface GameData { lang?: "js" | "ts" | "dsa" | "data" | "java" | "kotlin" | "c" | "cpp" | "go" | "rust" | "ruby" | "php" | "r" | "csharp" | "dart" | "pseudo"; lv?: Partial<Record<keyof Stations, boolean>>; intro: string; parts: [string, string][]; main?: Run & { code: string }; missions: Mission[]; api?: unknown }
export interface Stations { gate: boolean; belt: boolean; machine: boolean; loop?: boolean; board?: boolean }

const CF = /^\s*(?:static\s+|inline\s+|virtual\s+|const\s+)*[\w:<>,*&]+(?:\s*[*&])?\s+[*&]?(?!main\b)(?!if\b|for\b|while\b|switch\b|return\b)[\w:~]+\s*\([^;]*\)\s*(?:const\s*)?(?:override\s*)?\{/m;
/** C, C++, Go, Rust, Ruby, PHP: [gerbang, ban, mesin, papan] */
const NATIVE_ST: Record<string, [RegExp, RegExp, RegExp, RegExp]> = {
  c: [/\b(if|while|switch)\s*\(/, /\b(for|while)\s*\(|\bdo\s*\{/, CF, /\w\s*\[\w*\]\s*=\s*\{\s*-?\d/],
  cpp: [/\b(if|while|switch)\s*\(/, /\b(for|while)\s*\(|\bdo\s*\{/, new RegExp(CF.source + "|\\b(class|struct)\\s+\\w+[^;]*\\{", "m"), /vector<\s*(int|double|long|float)|\w\s*\[\w*\]\s*=\s*\{\s*-?\d|array<\s*(int|double)/],
  go: [/^\s*(\}\s*else\s+)?(if|switch)\b/m, /^\s*for\b/m, /^\s*func\s+(\([^)]*\)\s*)?(?!main\b)\w+|func\s*\(/m, /\[\d*\](int|float64|int64)\s*\{/],
  rust: [/\b(if|while|match)\b/, /\b(for|while|loop)\b/, /^\s*(pub\s+)?fn\s+(?!main\b)\w+|\|[\w\s,:&()]*\|\s*[^|]/m, /vec!\[\s*-?\d|=\s*\[\s*-?\d/],
  ruby: [/^\s*(if|elsif|unless|while|until|case)\b|\s(if|unless)\s/m, /\.(each|each_with_index|times|upto|downto|map|select|reject|reduce|sum|each_char)\b|^\s*(for|while|until)\b/m, /^\s*def\b/m, /\[\s*-?\d/],
  php: [/\b(if|while|switch|match)\s*\(/, /\b(for|foreach|while)\s*\(|\bdo\s*\{/, /\bfunction\b|\bfn\s*\(|\bclass\s+\w/, /\[\s*-?\d/],
  r: [/\b(if|while)\s*\(/, /\b(for|while)\s*\(|\brepeat\s*\{/, /\bfunction\s*\(/, /\bc\(\s*-?\d|\b\d+:\d+/],
  csharp: [/\b(if|while|switch)\s*\(/, /\b(for|foreach|while)\s*\(|\bdo\s*\{/, /^\s*(public\s+|private\s+|static\s+)*[\w<>\[\],]+\s+(?!Main\b)[A-Z]\w*\s*\([^;]*\)\s*(\{|=>)|\b(class|record|struct)\s+\w/m, /\{\s*-?\d[\d\s,.-]*\}|\[\s*-?\d/],
  pseudo: [/\b(IF|CASE OF|WHILE|UNTIL)\b|^\s*(If|While|Loop While)\b/m, /^\s*(FOR|WHILE|REPEAT|DO|For|While|Do)\b/m, /^\s*(FUNCTION|PROCEDURE|Function)\b/m, /←\s*\[\s*-?\d|ARRAY\s*\[[^\]]*\]\s*OF\s+(INTEGER|REAL)|(Integer|Real) Array/],
  dart: [/\b(if|while|switch)\s*\(/, /\b(for|while)\s*\(|\.forEach\(|\bdo\s*\{/, /^\s*(?!if\b|for\b|while\b|switch\b)[\w<>?]+\s+(?!main\b)\w+\s*\([^;]*\)\s*(\{|=>)|\bclass\s+\w/m, /\[\s*-?\d/],
};

/** Stasiun yang dibutuhkan sebuah kode: gerbang untuk if/while/match, ban untuk perulangan, mesin untuk fungsi. */
export function stationsFor(code: string, lang = "py"): Stations {
  if (lang === "dsa") return { ...stationsFor(code, "py"), board: /\[\s*-?\d/.test(code) };
  if (lang === "data") return { ...stationsFor(code, "py"), board: /\[\s*-?\d|np\.|pd\./.test(code) };
  if (lang === "kotlin") return {
    gate: /\b(if|while)\s*\(|\bwhen\b/.test(code),
    belt: /\b(for|while)\s*\(|\bdo\s*\{|\brepeat\s*\(|\.forEach\b/.test(code),
    machine: /^\s*(?:private\s+|inline\s+|suspend\s+)*fun\s+(?!main\b)|\bclass\s+\w/m.test(code),
    board: /\b(listOf|mutableListOf|arrayOf|intArrayOf|IntArray|arrayListOf)\b/.test(code),
  };
  const nat = NATIVE_ST[lang];
  if (nat) return { gate: nat[0].test(code), belt: nat[1].test(code), machine: nat[2].test(code), board: nat[3].test(code) };
  if (lang === "java") code = code.replace(/String\[\]\s+args/g, "");
  if (lang === "java") return {
    gate: /\b(if|while|switch)\s*\(/.test(code),
    belt: /\b(for|while)\s*\(|\bdo\s*\{/.test(code),
    machine: /->|\bclass\s+(?!Main\b)\w|\brecord\s+\w|\bstatic\s+(?!void\s+main)[\w<>\[\],\s]+\s\w+\s*\(/.test(code),
    board: /\[\]|\bnew\s+\w+\[|ArrayList|LinkedList|List\.of|Arrays\./.test(code),
  };
  if (lang !== "py") return {
    gate: /\b(if|while|switch)\s*\(/.test(code),
    belt: /\b(for|while)\s*\(|\bdo\s*\{/.test(code),
    machine: /=>|\bfunction\b|\bclass\s+\w/.test(code),
    loop: /setTimeout|setInterval|Promise|\basync\b|\bawait\b|queueMicrotask|fetch\(|\.then\(/.test(code),
  };
  return {
    gate: /^\s*(if|elif|while|match)\b/m.test(code),
    belt: /^\s*(for|while)\b/m.test(code),
    machine: /^\s*def\b/m.test(code),
  };
}
export function mergeStations(...s: Stations[]): Stations {
  return { gate: s.some((x) => x.gate), belt: s.some((x) => x.belt), machine: s.some((x) => x.machine), loop: s.some((x) => !!x.loop), board: s.some((x) => !!x.board) };
}

/* ---------- jalur SQL (dibuat tools/build/game_sql.py dari SQLite sungguhan) ---------- */
export interface SqlRow { id: string; v: string[]; src?: string[]; g?: number }
export interface SqlStage {
  k: "from" | "join" | "where" | "group" | "agg" | "having" | "select" | "distinct" | "order" | "limit" | "result" | "before" | "write" | "create" | "drop" | "tx" | "note" | "error";
  ln: number; note: string; t: string; cols: string[]; rows: SqlRow[]; more: number;
  drop?: string[]; hl?: string[]; final?: boolean; tx?: string; schema?: [string, string, string][];
}
export interface SqlRun { s: SqlStage[]; err: [string, string] | null; cols?: string[]; rows?: string[][]; n?: number; ok?: boolean }
export interface SqlIsi { type: "isi"; t: string; brief: string; code: string; blanks: [string, string[]][]; goal: { cols?: string[]; rows?: string[][]; n?: number }; runs: Record<string, SqlRun>; hint: string; why: string }
export interface SqlTebak { type: "tebak"; t: string; brief: string; code: string; choices: string[]; a: number; run: SqlRun; hint: string; why: string }
export type SqlMission = SqlIsi | SqlTebak;
export interface SqlGame { kind: "sql"; db?: string; intro: string; parts: [string, string][]; main: SqlRun & { code: string }; missions: SqlMission[] }

/* ---------- game web (HTML, CSS, Tailwind, Bootstrap, Slicing) ---------- */
export interface WebEl {
  t: string; p: number; d: number; x: number; y: number; w: number; h: number; ds: string;
  id?: string; c?: string; bg?: string; fg?: string; fs?: number; tx?: string;
  bd?: number[]; bc?: string; pd?: number[]; mg?: number[]; pos?: string; rd?: number;
}
export interface WebRun { els: WebEl[]; W: number; H: number; f?: number; err?: [string, string]; ok?: boolean }
interface WebBase { t: string; brief: string; html: string; css: string; js?: string; act?: string; vw?: number; hint: string; why: string }
export interface WebIsi extends WebBase { type: "isi"; blanks: [string, string[]][]; goal: { desc: string }; runs: Record<string, WebRun> }
export interface WebTebak extends WebBase { type: "tebak"; choices: string[]; a: number; run: WebRun }
export type WebMission = WebIsi | WebTebak;
export interface WebGame { kind: "web"; vw?: number; intro: string; parts: [string, string][]; fw: "tw" | "bs" | "jq" | null; main: WebRun & { html: string; css: string; js?: string; act?: string }; missions: WebMission[] }

/** Nama singkat elemen: tag#id.kelas-pertama */
export function elName(e: WebEl) {
  const cls = e.c ? "." + e.c.split(" ").slice(0, 2).join(".") : "";
  return `${e.t}${e.id ? "#" + e.id : ""}${cls}`;
}

/* ---------- game Git (kebun commit) ---------- */
/** Keadaan repositori: c = commit [hash, induk[], pesan], r = ref [jenis b/t/r, nama, hash], h = cabang aktif, hc = commit HEAD,
    files = [nama, status porcelain XY], op = operasi yang sedang berjalan (merge/rebase/bisect). */
export interface GitState {
  repo: boolean; c?: [string, string[], string][]; r?: [string, string, string][]; h?: string | null; hc?: string | null;
  files: [string, string][]; stash?: number; op?: string;
}
export interface GitStep { ln: number; cmd: string; out: string; code: number; s: GitState }
export interface GitRun { s0: GitState; steps: GitStep[]; ok?: boolean }
interface GitBase { t: string; brief: string; code: string; hint: string; why: string }
export interface GitIsi extends GitBase { type: "isi"; blanks: [string, string[]][]; goal: { desc: string }; runs: Record<string, GitRun> }
export interface GitTebak extends GitBase { type: "tebak"; choices: string[]; a: number; run: GitRun }
export type GitMission = GitIsi | GitTebak;
export interface GitGame { kind: "git"; intro: string; parts: [string, string][]; gv?: string; main: GitRun & { code: string }; missions: GitMission[] }

/** Status berkas dalam bahasa sehari-hari. area: kerja (direktori kerja), stage (staging), bersih. */
export function fileState(xy: string): { area: "kerja" | "stage" | "keduanya" | "bersih" | "konflik"; label: string } {
  if (xy === "??") return { area: "kerja", label: "baru, belum dilacak" };
  if (xy === "  ") return { area: "bersih", label: "tersimpan" };
  if (xy.includes("U") || xy === "AA" || xy === "DD") return { area: "konflik", label: "konflik" };
  const [x, y] = xy;
  const word = (c: string) => (c === "A" ? "ditambah" : c === "D" ? "dihapus" : c === "R" ? "diganti nama" : "diubah");
  if (x !== " " && y !== " ") return { area: "keduanya", label: `${word(x)} di staging, diubah lagi` };
  if (x !== " ") return { area: "stage", label: `${word(x)}, siap di-commit` };
  return { area: "kerja", label: `${word(y)}, belum di-stage` };
}
