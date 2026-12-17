/* Ubah rekaman eksekusi pelajaran (format permainan, semua bahasa) menjadi format tampilan isi memori:
   frame global + frame fungsi yang sedang berjalan, dan koleksi/objek sebagai kotak dengan panah rujukan. */
import type { Run, Val as GVal, Step as GStep } from "@/game/types";
import type { Frame, Obj, Step, Trace, Val } from "@/components/TraceView";

const prim = (repr: string, type: string): Val => ["p", repr, type];

function conv(v: GVal, id: string, heap: Record<string, Obj>): Val {
  const [repr, type, x] = v;
  if (!x) {
    if (type === "function") { heap[id] = { t: "func", s: repr }; return ["r", id]; }
    return prim(repr, type);
  }
  if (x.id != null) id = `o${x.id}`;
  const t = type.toLowerCase();
  const more = (shown: number) => (x.n && x.n > shown ? x.n - shown : undefined);
  if (x.df) heap[id] = { t: "df", df: x.df, cls: type };
  else if (x.items) heap[id] = { t: /tuple/.test(t) ? "tuple" : /set/.test(t) ? "set" : "list", items: x.items.map(([r, ty]) => prim(r, ty)), cls: type, more: more(x.items.length) };
  else if (x.pairs) heap[id] = { t: "dict", pairs: x.pairs.map(([k, r, ty]) => [prim(k, ""), prim(r, ty)] as [Val, Val]), cls: type, more: more(x.pairs.length) };
  else if (x.attrs && x.attrs.some(([n]) => n === "seed") && x.attrs.some(([n]) => n === "dirPtr")) {
    // Map Go: perekam hanya melihat struktur internal runtime, jadi tampilkan jumlah pasangannya saja
    const used = x.attrs.find(([n]) => n === "used")?.[1] ?? "?";
    heap[id] = { t: "other", cls: type, s: `${used} pasangan kunci-nilai` };
  }
  else if (x.attrs) heap[id] = { t: "obj", cls: x.cls || type, attrs: x.attrs.map(([n, r, ty]) => [n, prim(r, ty)] as [string, Val]) };
  else if (x.keys) heap[id] = { t: "list", items: x.keys.map((k) => prim(k, "str")), cls: type, more: more(x.keys.length) };
  else return prim(repr, type);
  return ["r", id];
}

function frame(fn: string, fid: string, vars: Record<string, GVal> | undefined, heap: Record<string, Obj>, ret?: GVal): Frame {
  return {
    fn, fid,
    vars: Object.entries(vars ?? {}).map(([n, v]) => [n, conv(v, `${fid}.${n}`, heap)] as [string, Val]),
    ret: ret ? conv(ret, `${fid}.#ret`, heap) : undefined,
  };
}

function one(s: GStep, prev: GStep | undefined): Step {
  const heap: Record<string, Obj> = {};
  const stack = [frame("Global", "g", s.g, heap)];
  if (s.fn) stack.push(frame(s.fn, `f:${s.fn}`, s.l, heap, s.ret));
  const ev: Step["ev"] = s.k === "error" ? "error" : s.ret ? "return" : s.fn && prev?.fn !== s.fn ? "call" : "line";
  return { ln: s.ln, ev, stack, heap, o: s.o, exc: s.err ? `${s.err[0]}: ${s.err[1]}` : undefined };
}

export function fromGame(run: Run): Trace {
  const steps = run.s.map((s, k) => one(s, run.s[k - 1]));
  const lastG = run.s[run.s.length - 1];
  const fin = Object.keys(run.fin ?? {}).length ? run.fin : lastG?.g;
  if (!steps.length || steps[steps.length - 1].ev !== "error") {
    const heap: Record<string, Obj> = {};
    steps.push({
      ln: 0, ev: run.err ? "error" : "end", heap, o: run.o,
      stack: [frame("Global", "g", fin, heap)],
      exc: run.err ? `${run.err[0]}: ${run.err[1]}` : undefined,
    });
  }
  return { steps, cut: run.cut };
}
