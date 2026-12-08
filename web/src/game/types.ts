/* Data pelajaran interaktif (dibuat tools/build/game.py dari eksekusi Python sungguhan). */
export type Val = [string, string];
export interface Step {
  ln: number; fn: string; k: string; o: string;
  g: Record<string, Val>; l?: Record<string, Val>;
  c?: boolean; cond?: string; it?: number; var?: string; iter?: string; ret?: Val; err?: [string, string];
}
export interface Run { s: Step[]; o: string; err: [string, string] | null; cut: boolean; fin: Record<string, Val>; ok?: boolean }
export interface MissionIsi { type: "isi"; t: string; brief: string; code: string; blanks: [string, string[]][]; goal: { out?: string; vars?: Record<string, string> }; runs: Record<string, Run>; hint: string; why: string }
export interface MissionTebak { type: "tebak"; t: string; brief: string; code: string; choices: string[]; a: number; run: Run; hint: string; why: string }
export type Mission = MissionIsi | MissionTebak;
export interface GameData { intro: string; parts: [string, string][]; main?: Run & { code: string }; missions: Mission[] }
export interface Stations { gate: boolean; belt: boolean; machine: boolean }

/** Stasiun yang dibutuhkan sebuah kode: gerbang untuk if/while/match, ban untuk perulangan, mesin untuk fungsi. */
export function stationsFor(code: string): Stations {
  return {
    gate: /^\s*(if|elif|while|match)\b/m.test(code),
    belt: /^\s*(for|while)\b/m.test(code),
    machine: /^\s*def\b/m.test(code),
  };
}
export function mergeStations(...s: Stations[]): Stations {
  return { gate: s.some((x) => x.gate), belt: s.some((x) => x.belt), machine: s.some((x) => x.machine) };
}
