/* Data pelajaran interaktif (dibuat tools/build/game.py dari eksekusi Python sungguhan). */
export interface ValX { items?: [string, string][]; pairs?: [string, string, string][]; n?: number; cls?: string; attrs?: [string, string, string][] }
export type Val = [string, string] | [string, string, ValX];
export interface Step {
  ln: number; fn: string; k: string; o: string;
  g: Record<string, Val>; l?: Record<string, Val>;
  c?: boolean; cond?: string; it?: number; var?: string; iter?: string; ret?: Val; err?: [string, string];
  /** JS: call stack, Web API (label, sisa ms), antrean macrotask dan microtask, jam virtual */
  q?: { st: string[]; api: [string, number | null][]; mac: string[]; mic: string[]; t: number };
}
export interface Run { s: Step[]; o: string; err: [string, string] | null; cut: boolean; fin: Record<string, Val>; ok?: boolean }
export interface MissionIsi { type: "isi"; t: string; brief: string; code: string; blanks: [string, string[]][]; goal: { out?: string; vars?: Record<string, string> }; runs: Record<string, Run>; hint: string; why: string }
export interface MissionTebak { type: "tebak"; t: string; brief: string; code: string; choices: string[]; a: number; run: Run; hint: string; why: string }
export type Mission = MissionIsi | MissionTebak;
export interface GameData { lang?: "js" | "ts"; intro: string; parts: [string, string][]; main?: Run & { code: string }; missions: Mission[] }
export interface Stations { gate: boolean; belt: boolean; machine: boolean; loop?: boolean }

/** Stasiun yang dibutuhkan sebuah kode: gerbang untuk if/while/match, ban untuk perulangan, mesin untuk fungsi. */
export function stationsFor(code: string, lang = "py"): Stations {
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
  return { gate: s.some((x) => x.gate), belt: s.some((x) => x.belt), machine: s.some((x) => x.machine), loop: s.some((x) => !!x.loop) };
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
export interface SqlGame { kind: "sql"; intro: string; parts: [string, string][]; main: SqlRun & { code: string }; missions: SqlMission[] }
