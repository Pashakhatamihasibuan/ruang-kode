"use client";
/* Visualisasi eksekusi kode: tulis atau tempel kode, lalu lihat langkah demi langkah baris yang dijalankan,
   frame fungsi beserta variabelnya, dan objek di memori dengan panah rujukan. Kode dijalankan di browser
   (Pyodide di iframe sandbox), tidak dikirim ke server. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CodeEditor } from "./CodeEditor";
import { dec64, enc64 } from "@/lib/vizlink";

type Val = ["p", string, string] | ["r", number];
interface Obj { t: "list" | "tuple" | "set" | "dict" | "obj" | "class" | "func" | "other"; items?: Val[]; pairs?: [Val, Val][]; attrs?: [string, Val][]; cls?: string; s?: string; more?: number }
interface Frame { fn: string; fid: number; vars: [string, Val][]; ret?: Val }
interface Step { ln: number; ev: "line" | "call" | "return" | "exception" | "end" | "error"; stack: Frame[]; heap: Record<string, Obj | null>; o: string; exc?: string }
interface Trace { steps: Step[]; cut: boolean; err?: { msg: string; ln: number } }

export const CONTOH: { t: string; code: string; inp?: string }[] = [
  { t: "Variabel dan list yang dipakai bersama", code: "harga = [12000, 8500]\nkeranjang = harga\nkeranjang.append(5000)\nsalinan = list(harga)\nsalinan.append(1)\nprint(harga)\nprint(salinan)\n" },
  { t: "Fungsi dan nilai kembali", code: "def total(daftar, diskon):\n    jumlah = 0\n    for h in daftar:\n        jumlah = jumlah + h\n    return jumlah - diskon\n\nbelanja = [25000, 15000, 10000]\nbayar = total(belanja, 5000)\nprint(\"Bayar:\", bayar)\n" },
  { t: "Rekursi: faktorial", code: "def faktorial(n):\n    if n <= 1:\n        return 1\n    return n * faktorial(n - 1)\n\nhasil = faktorial(4)\nprint(hasil)\n" },
  { t: "Dictionary dan perulangan", code: "stok = {\"kopi\": 12, \"teh\": 0, \"gula\": 5}\nhabis = []\nfor nama, jumlah in stok.items():\n    if jumlah == 0:\n        habis.append(nama)\nstok[\"teh\"] = 20\nprint(habis, stok)\n" },
  { t: "Kelas dan objek", code: "class Akun:\n    def __init__(self, pemilik, saldo):\n        self.pemilik = pemilik\n        self.saldo = saldo\n\n    def setor(self, jumlah):\n        self.saldo = self.saldo + jumlah\n\nsari = Akun(\"Sari\", 50000)\nsari.setor(25000)\nprint(sari.pemilik, sari.saldo)\n" },
  { t: "Linked list sederhana", code: "class Simpul:\n    def __init__(self, nilai, berikut=None):\n        self.nilai = nilai\n        self.berikut = berikut\n\nkepala = Simpul(3)\nkepala = Simpul(2, kepala)\nkepala = Simpul(1, kepala)\n\np = kepala\nwhile p is not None:\n    print(p.nilai)\n    p = p.berikut\n" },
  { t: "Input dari pengguna", code: "nama = input(\"Nama: \")\numur = int(input(\"Umur: \"))\nif umur >= 17:\n    print(nama, \"boleh membuat KTP\")\nelse:\n    print(nama, \"belum cukup umur\")\n", inp: "Budi\n19" },
];

function readHash(): { code?: string; inp?: string } {
  const h = new URLSearchParams(location.hash.slice(1));
  const code = h.get("kode"), inp = h.get("input");
  return { code: code ? dec64(code) ?? undefined : undefined, inp: inp ? dec64(inp) ?? undefined : undefined };
}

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

function Prim({ v }: { v: ["p", string, string] }) {
  return <span className={`cv-prim cv-${v[2]}`}>{v[1]}</span>;
}

function Cell({ v }: { v: Val }) {
  if (v[0] === "p") return <Prim v={v} />;
  return <span className="cv-ptr" data-ptr={v[1]} aria-label={`rujukan ke objek ${v[1]}`} />;
}

const TNAME: Record<string, string> = { list: "list", tuple: "tuple", set: "set", dict: "dict", obj: "objek", class: "kelas", func: "fungsi", other: "nilai" };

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
        </tbody></table>
      )}
      {(o.t === "obj" || o.t === "class") && (
        <table className="cv-kv"><tbody>
          {o.attrs!.length === 0 && <tr><td className="cv-empty">belum ada atribut</td></tr>}
          {o.attrs!.map(([a, b]) => <tr key={a}><th>{a}</th><td><Cell v={b} /></td></tr>)}
        </tbody></table>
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
      const t = el.querySelector<HTMLElement>(`[data-obj="${p.dataset.ptr}"]`);
      if (!t) return;
      const a = p.getBoundingClientRect(), b = t.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - R.left, y1 = a.top + a.height / 2 - R.top;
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

export function CodeViz() {
  const [code, setCode] = useState(CONTOH[0].code);
  const [inp, setInp] = useState("");
  const [tr, setTr] = useState<Trace | null>(null);
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState<{ msg: string; ln: number | null } | null>(null);
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = readHash();
    if (h.code) { setCode(h.code); setInp(h.inp ?? ""); }
  }, []);

  const order = useMemo(() => {
    const seen: string[] = [];
    tr?.steps.forEach((s) => Object.keys(s.heap).forEach((k) => { if (!seen.includes(k)) seen.push(k); }));
    return seen;
  }, [tr]);

  async function go() {
    setBusy(true); setErr(null); setMsg("Menyiapkan…");
    try {
      const { tracePy } = await import("@/game/pytrace");
      const r = await tracePy<Trace>(code, (s) => setMsg(s), { mod: "viz", inputs: inp }, 60000);
      if (!r.steps.length && r.err) { setErr({ msg: r.err.msg, ln: r.err.ln || null }); return; }
      setTr(r); setI(0);
      history.replaceState(null, "", "#kode=" + enc64(code) + (inp ? "&input=" + enc64(inp) : ""));
    } catch (e) {
      const x = e as Error & { ln?: number | null };
      setErr({ msg: x.message, ln: x.ln ?? null });
    } finally { setBusy(false); setMsg(""); }
  }

  if (!tr) {
    return (
      <div className="cv">
        <div className="cv-bar">
          <label className="small" htmlFor="cv-ex">Contoh</label>
          <select id="cv-ex" className="input" defaultValue="" onChange={(e) => { const c = CONTOH[+e.target.value]; if (c) { setCode(c.code); setInp(c.inp ?? ""); setErr(null); } }}>
            <option value="" disabled>Pilih contoh program…</option>
            {CONTOH.map((c, k) => <option key={k} value={k}>{c.t}</option>)}
          </select>
        </div>
        <CodeEditor value={code} onChange={setCode} lang="python" errLine={err?.ln ?? null} onRun={go} runLabel="▶ Visualisasikan eksekusi" busy={busy} note={msg || "Tulis atau tempel kode Python, lalu tekan Visualisasikan."} ariaLabel="Kode Python yang akan divisualisasikan" />
        <details className="cv-inp">
          <summary>Isian untuk input() (opsional)</summary>
          <textarea className="input" rows={3} value={inp} onChange={(e) => setInp(e.target.value)} placeholder={"Satu jawaban per baris, misalnya:\nBudi\n19"} aria-label="Isian input, satu per baris" />
        </details>
        {err && <pre className="out err" role="alert" style={{ marginTop: 12 }}>{err.msg}</pre>}
        <p className="small muted" style={{ marginTop: 10 }}>Kode dijalankan di browsermu sendiri dan tidak dikirim ke server. Pertama kali dibuka, mesin Python (sekitar 10 MB) diunduh sekali. Maksimal 1.000 langkah.</p>
      </div>
    );
  }

  const S = tr.steps, s = S[i], prev = i > 0 ? S[i - 1] : undefined;
  const lines = code.split("\n");
  const doneLn = prev && prev.ln && s.ev !== "call" ? prev.ln : 0;
  const nextLn = s.ln;
  const objs = order.filter((k) => s.heap[k]);
  const last = S.length - 1;
  return (
    <div className="cv" tabIndex={-1} onKeyDown={(e) => {
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, last));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
    }}>
      <div className="cv-grid">
        <div className="cv-left">
          <div className="clay-in cv-code" aria-label="Kode">
            {lines.map((l, k) => {
              const n = k + 1;
              const cls = n === nextLn ? "nx" : n === doneLn ? "dn" : undefined;
              return <div key={k} className={cls}><b aria-hidden="true">{n === nextLn ? "➜" : n === doneLn ? "➜" : ""}</b><i>{n}</i>{l || " "}</div>;
            })}
          </div>
          <div className="cv-legend small"><span><b className="dn">➜</b> baris yang baru dijalankan</span><span><b className="nx">➜</b> baris berikutnya</span></div>
          <div className="cv-ctl">
            <button type="button" className="btn sm" onClick={() => setI(0)} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => setI(Math.max(i - 1, 0))}>◀ Mundur</button>
            <button type="button" className="btn sm primary" onClick={() => setI(Math.min(i + 1, last))}>Maju ▶</button>
            <button type="button" className="btn sm" onClick={() => setI(last)} aria-label="Ke akhir">⏭</button>
          </div>
          <input type="range" min={0} max={last} value={i} onChange={(e) => setI(+e.target.value)} aria-label="Pilih langkah" style={{ width: "100%" }} />
          <p className="small" aria-live="polite" style={{ margin: "6px 0" }}><b>Langkah {i + 1} dari {S.length}.</b> {explain(s, prev)}</p>
          {tr.cut && <p className="small muted">Program ini lebih dari 1.000 langkah, jadi rekaman dipotong. Periksa perulangan yang tidak berhenti.</p>}
          <div className="out-l">Keluaran</div>
          <pre className={`out${s.ev === "error" || s.ev === "exception" ? " err" : ""}`}>{(s.o || "") + (s.ev === "error" ? (s.o ? "\n" : "") + s.exc : "") || " "}</pre>
          <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setTr(null)}>✎ Edit kode</button>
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
            {objs.length === 0 && <p className="small muted">Belum ada objek. Angka, teks, dan True/False ditulis langsung di dalam frame.</p>}
            {objs.map((k) => <ObjBox key={k} id={k} o={s.heap[k]!} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
