"use client";
/* Tampilan isi memori langkah demi langkah: kode dengan panah baris, frame beserta variabelnya,
   dan objek di memori dengan panah rujukan. Dipakai oleh halaman /visualisasi (Python dan JavaScript
   yang dijalankan langsung) dan oleh setiap pelajaran yang punya rekaman eksekusi (semua bahasa). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

export type Val = ["p", string, string] | ["r", number | string];
export interface DFx { cols: string[]; rows: string[][]; idx: string[]; nr: number; nc: number }
export interface Obj { t: "list" | "tuple" | "set" | "dict" | "obj" | "class" | "func" | "other" | "df"; items?: Val[]; pairs?: [Val, Val][]; attrs?: [string, Val][]; cls?: string; s?: string; more?: number; df?: DFx }
export interface Frame { fn: string; fid: number | string; vars: [string, Val][]; ret?: Val }
export interface Step { ln: number; ev: "line" | "call" | "return" | "exception" | "end" | "error"; stack: Frame[]; heap: Record<string, Obj | null>; o: string; exc?: string }
export interface Trace { steps: Step[]; cut: boolean; err?: { msg: string; ln: number } }

function explain(s: Step, prev: Step | undefined): string {
  const top = s.stack[s.stack.length - 1];
  if (s.ev === "call") return `Memanggil fungsi ${top?.fn}(). Frame baru dibuat untuk variabel lokalnya.`;
  if (s.ev === "return") return `Fungsi ${top?.fn}() selesai dan mengembalikan nilai. Frame-nya akan dihapus.`;
  if (s.ev === "exception") return `Terjadi error: ${s.exc}`;
  if (s.ev === "end") return "Program selesai. Ini keadaan akhir semua variabel.";
  if (s.ev === "error") return `Program berhenti karena error: ${s.exc}`;
  if (!prev) return `Program dimulai. Baris ${s.ln} akan dijalankan.`;
  return `Baris ${s.ln} akan dijalankan berikutnya.`;
}

/** Kelompok warna nilai sederhana, dari nama tipe bahasa apa pun. */
function cat(t: string): string {
  const x = t.toLowerCase();
  if (/^(none(type)?|null|nil|undefined|unit|void)$/.test(x)) return "none";
  if (/bool/.test(x)) return "bool";
  if (/str|char|text|varchar|&str/.test(x)) return "str";
  if (/^(u?int|i\d+|u\d+|f\d+|long|short|byte|float|double|decimal|number|numeric|real|integer|bigint|usize|isize|rune|num|complex|single)/.test(x)) return "num";
  return "x";
}

function Cell({ v }: { v: Val }) {
  if (v[0] === "p") return <span className={`cv-prim cv-${cat(v[2])}`} title={v[2] || undefined}>{v[1]}</span>;
  return <span className="cv-ptr" data-ptr={v[1]} aria-label="rujukan ke objek" />;
}

const TNAME: Record<string, string> = { list: "list", tuple: "tuple", set: "set", dict: "dict", obj: "objek", class: "kelas", func: "fungsi", other: "nilai", df: "tabel" };

function ObjBox({ id, o }: { id: string; o: Obj }) {
  const label = o.t === "obj" ? `objek ${o.cls}` : o.t === "class" ? `kelas ${o.cls}` : o.cls ? o.cls : TNAME[o.t];
  return (
    <div className="cv-obj" data-obj={id}>
      <span className="cv-olabel">{label}</span>
      {(o.t === "list" || o.t === "tuple" || o.t === "set") && (
        <div className={`cv-seq cv-${o.t}`}>
          {o.items!.length === 0 && <span className="cv-empty">kosong</span>}
          {o.items!.map((v, k) => (
            <div key={k} className="cv-slot">{o.t !== "set" && <i>{k}</i>}<Cell v={v} /></div>
          ))}
          {o.more ? <div className="cv-slot cv-more">+{o.more}</div> : null}
        </div>
      )}
      {o.t === "dict" && (
        <table className="cv-kv"><tbody>
          {o.pairs!.length === 0 && <tr><td className="cv-empty">kosong</td></tr>}
          {o.pairs!.map(([a, b], k) => <tr key={k}><th><Cell v={a} /></th><td><Cell v={b} /></td></tr>)}
          {o.more ? <tr><td className="cv-more" colSpan={2}>+{o.more} lagi</td></tr> : null}
        </tbody></table>
      )}
      {(o.t === "obj" || o.t === "class") && (
        <table className="cv-kv"><tbody>
          {o.attrs!.length === 0 && <tr><td className="cv-empty">belum ada atribut</td></tr>}
          {o.attrs!.map(([a, b]) => <tr key={a}><th>{a}</th><td><Cell v={b} /></td></tr>)}
        </tbody></table>
      )}
      {o.t === "df" && o.df && (
        <div className="cv-dfw">
          <table className="cv-df"><thead><tr><th />{o.df.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{o.df.rows.map((r, k) => <tr key={k}><th>{o.df!.idx[k]}</th>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
          {(o.df.nr > o.df.rows.length || o.df.nc > o.df.cols.length) && <span className="cv-more small">{o.df.nr} baris × {o.df.nc} kolom</span>}
        </div>
      )}
      {(o.t === "func" || o.t === "other") && <code className="cv-fn">{o.s}</code>}
    </div>
  );
}

function Arrows({ root, dep }: { root: React.RefObject<HTMLDivElement | null>; dep: unknown }) {
  const [paths, setPaths] = useState<{ d: string; k: string }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const draw = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const R = el.getBoundingClientRect();
    const out: { d: string; k: string }[] = [];
    el.querySelectorAll<HTMLElement>("[data-ptr]").forEach((p, i) => {
      const t = el.querySelector<HTMLElement>(`[data-obj="${CSS.escape(p.dataset.ptr ?? "")}"]`);
      if (!t) return;
      const a = p.getBoundingClientRect(), b = t.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - R.left, y1 = a.top + a.height / 2 - R.top;
      // Objek di bawah titik (tata letak satu kolom di layar sempit): panah turun ke tepi atas objek
      if (b.top > a.bottom + 4 && b.left < a.right) {
        const x2 = Math.min(Math.max(x1, b.left - R.left + 14), b.right - R.left - 14), y2 = b.top - R.top;
        const dy = Math.max(24, (y2 - y1) / 2);
        out.push({ k: `${i}`, d: `M${x1},${y1} C${x1 + 40},${y1 + dy / 2} ${x2},${y2 - dy} ${x2},${y2 - 2}` });
        return;
      }
      const back = b.left + 4 < a.left;
      const x2 = (back ? b.right : b.left) - R.left, y2 = Math.min(Math.max(y1, b.top + 10), b.top + 18) - R.top;
      const dx = Math.max(30, Math.abs(x2 - x1) / 2);
      out.push({ k: `${i}`, d: `M${x1},${y1} C${x1 + dx},${y1} ${back ? x2 + dx : x2 - dx},${y2} ${x2 + (back ? 2 : -2)},${y2}` });
    });
    setSize({ w: el.scrollWidth, h: el.scrollHeight });
    setPaths(out);
  }, [root]);
  useLayoutEffect(() => { draw(); }, [draw, dep]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw, root]);
  return (
    <svg className="cv-svg" width={size.w} height={size.h} aria-hidden="true">
      <defs><marker id="cv-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--primary)" /></marker></defs>
      {paths.map((p) => <path key={p.k} d={p.d} fill="none" stroke="var(--primary)" strokeWidth="1.8" markerEnd="url(#cv-ah)" />)}
    </svg>
  );
}

/**
 * after: ln setiap langkah adalah baris yang BARU SAJA dijalankan (rekaman pelajaran).
 * Tanpa after: ln adalah baris yang AKAN dijalankan (pelacak Python di /visualisasi).
 */
export function TraceView({ trace, code, after, say, onEdit, editLabel = "✎ Edit kode", limit = 1000 }: {
  trace: Trace; code: string; after?: boolean; say?: (i: number) => string | null; onEdit?: () => void; editLabel?: string; limit?: number;
}) {
  const [i, setI] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const order = useMemo(() => {
    const seen: string[] = [];
    trace.steps.forEach((s) => Object.keys(s.heap).forEach((k) => { if (!seen.includes(k)) seen.push(k); }));
    return seen;
  }, [trace]);
  useEffect(() => { setI(0); }, [trace]);

  const S = trace.steps, last = S.length - 1, s = S[Math.min(i, last)], prev = i > 0 ? S[i - 1] : undefined;
  const lines = code.split("\n");
  const doneLn = after ? (s.ev === "end" || s.ev === "error" ? prev?.ln ?? 0 : s.ln) : prev && prev.ln && s.ev !== "call" ? prev.ln : 0;
  const nextLn = after ? (s.ev === "end" || s.ev === "error" ? 0 : S[i + 1] && S[i + 1].ev !== "end" ? S[i + 1].ln : 0) : s.ln;
  const objs = order.filter((k) => s.heap[k]);
  // Gulung kotak kode (bukan halaman) agar baris yang aktif selalu terlihat
  useEffect(() => {
    const c = box.current, el = c?.querySelector<HTMLElement>(".nx") ?? c?.querySelector<HTMLElement>(".dn");
    if (!c || !el) return;
    const top = el.offsetTop;
    if (top < c.scrollTop + 24 || top > c.scrollTop + c.clientHeight - 48) c.scrollTop = Math.max(0, top - c.clientHeight / 3);
  }, [i, doneLn, nextLn]);
  const text = (after && say?.(i)) || explain(s, prev);
  return (
    <div className="cv" tabIndex={-1} onKeyDown={(e) => {
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, last));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
    }}>
      <div className="cv-grid">
        <div className="cv-left">
          <div className="clay-in cv-code" aria-label="Kode" ref={box}>
            {lines.map((l, k) => {
              const n = k + 1;
              const cls = n === nextLn ? "nx" : n === doneLn ? "dn" : undefined;
              return <div key={k} className={cls}><b aria-hidden="true">{cls ? "➜" : ""}</b><i>{n}</i>{l || " "}</div>;
            })}
          </div>
          <div className="cv-legend small"><span><b className="dn">➜</b> baris yang baru dijalankan</span><span><b className="nx">➜</b> baris berikutnya</span></div>
          <div className="cv-ctl">
            <button type="button" className="btn sm" onClick={() => setI(0)} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => setI(Math.max(i - 1, 0))}>◀ Mundur</button>
            <button type="button" className="btn sm primary" onClick={() => setI(Math.min(i + 1, last))}>Maju ▶</button>
            <button type="button" className="btn sm" onClick={() => setI(last)} aria-label="Ke akhir">⏭</button>
          </div>
          <input type="range" min={0} max={last} value={i} onChange={(e) => setI(+e.target.value)} aria-label="Pilih langkah" className="cv-range" />
          <p className="small" aria-live="polite" style={{ margin: "6px 0" }}><b>Langkah {i + 1} dari {S.length}.</b> {text}</p>
          {trace.cut && <p className="small muted">Program ini lebih dari {limit.toLocaleString("id-ID")} langkah, jadi rekaman dipotong. Periksa perulangan yang tidak berhenti.</p>}
          <div className="out-l">Keluaran</div>
          <pre className={`out${s.ev === "error" || s.ev === "exception" ? " err" : ""}`}>{(s.o || "") + (s.ev === "error" ? (s.o ? "\n" : "") + s.exc : "") || " "}</pre>
          {onEdit && <button type="button" className="btn" style={{ marginTop: 12 }} onClick={onEdit}>{editLabel}</button>}
        </div>
        <div className="cv-mem" ref={area}>
          <Arrows root={area} dep={`${i}-${objs.length}`} />
          <div className="cv-col">
            <span className="eyebrow">Frame</span>
            {s.stack.map((f, k) => (
              <div key={`${f.fid}-${k}`} className={`cv-frame${k === s.stack.length - 1 ? " on" : ""}`}>
                <span className="cv-fname">{f.fn === "Global" ? "Frame global" : `${f.fn}()`}</span>
                <table className="cv-kv"><tbody>
                  {f.vars.length === 0 && !f.ret && <tr><td className="cv-empty">belum ada variabel</td></tr>}
                  {f.vars.map(([n, v]) => <tr key={n}><th>{n}</th><td><Cell v={v} /></td></tr>)}
                  {f.ret && <tr className="cv-ret"><th>nilai kembali</th><td><Cell v={f.ret} /></td></tr>}
                </tbody></table>
              </div>
            ))}
          </div>
          <div className="cv-col">
            <span className="eyebrow">Objek</span>
            {objs.length === 0 && <p className="small muted">Belum ada objek. Angka, teks, dan nilai benar/salah ditulis langsung di dalam frame.</p>}
            {objs.map((k) => <ObjBox key={k} id={k} o={s.heap[k]!} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
