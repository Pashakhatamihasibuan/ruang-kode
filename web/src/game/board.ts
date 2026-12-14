/* Papan data untuk jalur DSA: list angka digambar sebagai batang, lengkap dengan penunjuk indeks (i, j, lo, hi, mid, ...). */
import type { Step, Val } from "./types";

export interface Board { name: string; vals: number[]; n: number; changed: number[]; ptrs: [string, number][] }

const NUM = new Set(["i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64", "usize", "isize", "f32", "f64", "Integer", "Float", "unsigned int", "long long", "int", "float", "int64", "int32", "float64", "float32", "Integer", "Long", "Double", "Int", "long", "double", "short", "byte", "Short", "Float", "numeric", "integer", "INTEGER", "REAL"]);
const PTR = ["i", "j", "k", "lo", "hi", "mid", "kiri", "kanan", "left", "right", "l", "r", "low", "high", "awal", "akhir", "p", "q", "idx", "pos", "min_i", "maks_i", "pivot_i", "start", "end", "tengah", "mid_i", "cur"];

function nums(v: Val | undefined): number[] | null {
  const x = v?.[2];
  if (!v || !x?.items) return null;
  const seqT = /\[\]$|^\[\]|^\[\w+; \d+\]$|^(std::)?(vector|array|deque)<|^Vec(Deque)?<|^List<|^(numeric|integer)$/.test(v[1]) || v[1] === "Array" || v[1] === "ARRAY";
  if (!seqT && !["list", "deque", "array", "ndarray", "Series", "int[]", "long[]", "double[]", "ArrayList", "LinkedList", "ArrayDeque", "List", "PriorityQueue", "MutableList", "IntArray", "DoubleArray", "LongArray"].includes(v[1]) || x.items.length < 2) return null;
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

function candidates(vs: Record<string, Val>): Map<string, { a: number[]; n: number }> {
  const out = new Map<string, { a: number[]; n: number }>();
  for (const [k, v] of Object.entries(vs)) {
    const a = nums(v);
    if (a) out.set(k, { a, n: v[2]?.n ?? a.length });
  }
  // kolom angka di DataFrame juga bisa jadi batang: df['penjualan']
  for (const [k, v] of Object.entries(vs)) {
    const d = v[2]?.df;
    if (!d || d.rows.length < 2) continue;
    d.cols.forEach((c, j) => {
      if (!d.rows.every((r) => r[j] !== "True" && r[j] !== "False" && r[j] !== "")) return;
      const a = d.rows.map((r) => Number(r[j]));
      if (a.every((x) => Number.isFinite(x))) out.set(`${k}['${c}']`, { a, n: d.nr });
    });
  }
  return out;
}

/** Pilih deret angka yang ditampilkan: tetap pada nama sebelumnya bila masih ada, kecuali deret lain baru berubah; kalau tidak ada, yang terpanjang. */
export function pickBoard(s: Step | null, prev: Step | null, keep?: string): Board | null {
  const vs = allVars(s);
  const cur = candidates(vs), old = candidates(allVars(prev));
  if (!cur.size) return null;
  const same = (x?: number[], y?: number[]) => !!x && !!y && x.length === y.length && x.every((v, i) => v === y[i]);
  const changed = [...cur.keys()].filter((k) => !same(cur.get(k)!.a, old.get(k)?.a));
  let name = keep && cur.has(keep) ? keep : changed[0] ?? [...cur.entries()].sort((a, b) => b[1].a.length - a[1].a.length)[0][0];
  if (changed.length && !changed.includes(name)) name = changed[0];
  const { a: vals, n } = cur.get(name)!;
  const prevVals = old.get(name)?.a;
  const ch: number[] = [];
  if (prevVals) vals.forEach((x, i) => { if (prevVals[i] !== x) ch.push(i); });
  const ptrs: [string, number][] = [];
  for (const [k, pvv] of Object.entries(vs)) {
    if ((pvv[1] !== "int" && pvv[1] !== "INTEGER") || !(PTR.includes(k) || /^(i|j|idx|pos)_?\w{0,6}$/.test(k))) continue;
    const x = Number(pvv[0]);
    if (Number.isInteger(x) && x >= 0 && x < vals.length) ptrs.push([k, x]);
  }
  return { name, vals, n, changed: ch, ptrs };
}
