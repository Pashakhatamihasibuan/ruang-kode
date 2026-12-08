/* Papan data untuk jalur DSA: list angka digambar sebagai batang, lengkap dengan penunjuk indeks (i, j, lo, hi, mid, ...). */
import type { Step, Val } from "./types";

export interface Board { name: string; vals: number[]; n: number; changed: number[]; ptrs: [string, number][] }

const NUM = new Set(["int", "float"]);
const PTR = ["i", "j", "k", "lo", "hi", "mid", "kiri", "kanan", "left", "right", "l", "r", "low", "high", "awal", "akhir", "p", "q", "idx", "pos", "min_i", "maks_i", "pivot_i", "start", "end", "tengah", "mid_i", "cur"];

function nums(v: Val | undefined): number[] | null {
  const x = v?.[2];
  if (!v || !x?.items || !["list", "deque", "array"].includes(v[1]) || x.items.length < 2) return null;
  if (!x.items.every(([, t]) => NUM.has(t))) return null;
  const a = x.items.map(([s]) => (s === "inf" ? Infinity : s === "-inf" ? -Infinity : Number(s)));
  return a.some((n) => Number.isNaN(n)) ? null : a;
}

/** Rentang nilai (tanpa tak hingga) untuk menghitung tinggi batang. */
export function range(vals: number[]): [number, number] {
  const f = vals.filter(Number.isFinite);
  return [Math.min(0, ...f), Math.max(1, ...f)];
}
/** Tinggi batang 0..1. Tak hingga digambar penuh. */
export function frac(v: number, [lo, hi]: [number, number]) {
  if (!Number.isFinite(v)) return v > 0 ? 1 : 0;
  return (v - lo) / (hi - lo || 1);
}
export function fmt(v: number) {
  return v === Infinity ? "∞" : v === -Infinity ? "-∞" : String(Number.isInteger(v) ? v : +v.toFixed(2));
}

function allVars(s: Step | null): Record<string, Val> {
  return s ? { ...s.g, ...(s.l ?? {}) } : {};
}

/** Pilih list angka yang ditampilkan: tetap pada nama sebelumnya bila masih ada, kalau tidak yang baru berubah, lalu yang terpanjang. */
export function pickBoard(s: Step | null, prev: Step | null, keep?: string): Board | null {
  const vs = allVars(s), pv = allVars(prev);
  const cands = Object.entries(vs).map(([k, v]) => [k, nums(v), v] as const).filter(([, a]) => a) as [string, number[], Val][];
  if (!cands.length) return null;
  const changed = cands.filter(([k, , v]) => JSON.stringify(pv[k]) !== JSON.stringify(v));
  let pick = (keep && cands.find(([k]) => k === keep)) || changed[0] || cands.slice().sort((a, b) => b[1].length - a[1].length)[0];
  if (keep && pick[0] === keep && changed.length && !changed.some(([k]) => k === keep)) {
    // list lain berubah sementara yang ditampilkan tidak: ikuti yang berubah
    pick = changed[0];
  }
  const [name, vals, v] = pick;
  const old = nums(pv[name]);
  const ch: number[] = [];
  vals.forEach((x, i) => { if (old && old[i] !== x) ch.push(i); });
  if (old && old.length !== vals.length) for (let i = old.length; i < vals.length; i++) ch.push(i);
  const ptrs: [string, number][] = [];
  for (const [k, pvv] of Object.entries(vs)) {
    if (pvv[1] !== "int" || !(PTR.includes(k) || /^(i|j|idx|pos)_?\w{0,6}$/.test(k))) continue;
    const n = Number(pvv[0]);
    if (Number.isInteger(n) && n >= 0 && n < vals.length) ptrs.push([k, n]);
  }
  return { name, vals, n: v[2]?.n ?? vals.length, changed: old ? ch : [], ptrs };
}
