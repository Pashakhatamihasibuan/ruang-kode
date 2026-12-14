"use client";
/* Popup "Cara main" untuk dunia 3D.
   Muncul sendiri saat siswa pertama kali masuk ke satu jenis dunia (diingat di localStorage),
   dan bisa dibuka lagi kapan saja lewat tombol "?". Memakai <dialog> bawaan browser:
   fokus terkunci di dalam popup, Esc menutup, dan tidak menambah pustaka apa pun. */
import { useEffect, useRef, useState, type ReactNode } from "react";

export type TutStep = { t: string; body: ReactNode };

const KEY = "rk-tut3d";

function seen(id: string): boolean {
  try { return (JSON.parse(localStorage.getItem(KEY) || "[]") as string[]).includes(id); } catch { return true; }
}
function remember(id: string) {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || "[]") as string[];
    if (!a.includes(id)) localStorage.setItem(KEY, JSON.stringify([...a, id]));
  } catch { /* mode privat: abaikan */ }
}

/** Langkah baku: cara menggerakkan kamera di semua dunia 3D. */
export const CAMERA_STEP: TutStep = {
  t: "Lihat dari sudut mana saja",
  body: (
    <ul className="tut-list">
      <li><span className="tut-ic" aria-hidden="true">🖱️</span><span><b>Seret</b> ruangan untuk memutar 360°.</span></li>
      <li><span className="tut-ic" aria-hidden="true">✋</span><span><b>Klik kanan</b> lalu seret, atau geser dengan <b>dua jari</b>, untuk menggeser ruangan.</span></li>
      <li><span className="tut-ic" aria-hidden="true">🔍</span><span><b>Gulir</b> mouse atau <b>cubit</b> layar untuk mendekat dan menjauh.</span></li>
      <li><span className="tut-ic" aria-hidden="true">⟲</span><span>Tombol di pojok kanan atas: <b>⟲ ⟳</b> putar, <b>＋ －</b> zoom, <b>Pusat</b> kembali ke awal.</span></li>
      <li><span className="tut-ic" aria-hidden="true">⌨️</span><span>Keyboard (klik ruangan dulu): <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> geser, <kbd>Q</kbd>/<kbd>E</kbd> putar, <kbd>+</kbd>/<kbd>−</kbd> zoom, <kbd>R</kbd> kembali ke pusat.</span></li>
    </ul>
  ),
};

/** Langkah baku: tombol pemutar langkah di bawah ruangan. */
export function playStep(unit = "langkah"): TutStep {
  return {
    t: "Jalankan pelan-pelan",
    body: (
      <ul className="tut-list">
        <li><span className="tut-ic" aria-hidden="true">▶</span><span><b>Putar</b> menjalankan semuanya otomatis. Tekan lagi untuk berhenti.</span></li>
        <li><span className="tut-ic" aria-hidden="true">⏭</span><span>Tombol <b>◀</b> dan <b>▶</b> kecil maju atau mundur satu {unit}. <b>⏮ ⏭</b> lompat ke awal atau akhir.</span></li>
        <li><span className="tut-ic" aria-hidden="true">🐢</span><span><b>Kecepatan</b> mengatur seberapa cepat pemutaran. Pilih <b>Pelan</b> kalau baru belajar.</span></li>
        <li><span className="tut-ic" aria-hidden="true">💬</span><span>Kotak kuning di bawah ruangan menjelaskan apa yang sedang terjadi dengan bahasa sehari-hari.</span></li>
        <li><span className="tut-ic" aria-hidden="true">🗂️</span><span>Laptop terasa berat? Tekan <b>Tampilan 2D</b>. Isinya sama, hanya tanpa 3D.</span></li>
      </ul>
    ),
  };
}

export function Tutorial3D({ id, world, steps, auto, label }: { id: string; world: string; steps: TutStep[]; auto: boolean; label?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(0);

  const open = () => { setN(0); const d = dlg.current; if (d && !d.open) d.showModal(); };
  const close = () => { remember(id); dlg.current?.close(); };

  useEffect(() => {
    if (!auto || seen(id)) return;
    const t = window.setTimeout(open, 400);
    return () => window.clearTimeout(t);
  }, [auto, id]);

  const last = n === steps.length - 1;
  const s = steps[n];
  return (
    <>
      <button type="button" className="btn sm" onClick={open} aria-haspopup="dialog" aria-label={label ? undefined : "Cara main di dunia 3D"} title="Cara main">{label ?? "?"}</button>
      <dialog ref={dlg} className="tut" aria-labelledby={`tut-${id}-h`} onClose={() => remember(id)} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="tut-in">
          <p className="tut-eyebrow">Cara main · {world}</p>
          <h3 id={`tut-${id}-h`}>{s.t}</h3>
          <div className="tut-body" aria-live="polite">{s.body}</div>
          <div className="tut-foot">
            <span className="tut-dots" aria-label={`Langkah ${n + 1} dari ${steps.length}`}>
              {steps.map((_, k) => <span key={k} className={k === n ? "on" : ""} />)}
            </span>
            <span className="tut-btns">
              {n > 0 ? <button type="button" className="btn sm" onClick={() => setN(n - 1)}>Kembali</button>
                     : <button type="button" className="btn sm" onClick={close}>Lewati</button>}
              <button type="button" className="btn sm primary" autoFocus onClick={() => (last ? close() : setN(n + 1))}>{last ? "Mulai main" : "Lanjut"}</button>
            </span>
          </div>
          <button type="button" className="tut-x" onClick={close} aria-label="Tutup">×</button>
        </div>
      </dialog>
    </>
  );
}

const V3D_STEPS: TutStep[] = [
  {
    t: "Putar panggungnya",
    body: (
      <ul className="tut-list">
        <li><span className="tut-ic" aria-hidden="true">🖱️</span><span><b>Seret</b> panggung untuk melihat dari sudut lain.</span></li>
        <li><span className="tut-ic" aria-hidden="true">⌨️</span><span>Atau klik panggung lalu tekan tombol panah <kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd>.</span></li>
        <li><span className="tut-ic" aria-hidden="true">⟲</span><span><b>Sudut awal</b> mengembalikan posisi kamera.</span></li>
      </ul>
    ),
  },
  {
    t: "Ikuti langkahnya satu per satu",
    body: (
      <ul className="tut-list">
        <li><span className="tut-ic" aria-hidden="true">▶</span><span>Tekan tombol biru di samping panggung untuk maju satu langkah, dan <b>← Kembali</b> untuk mundur.</span></li>
        <li><span className="tut-ic" aria-hidden="true">💬</span><span>Baca keterangan di setiap langkah. Isinya menjelaskan apa yang sedang terjadi.</span></li>
        <li><span className="tut-ic" aria-hidden="true">↻</span><span><b>Ulangi</b> (tombol <kbd>R</kbd>) memutar dari awal.</span></li>
      </ul>
    ),
  },
  {
    t: "Ubah angkanya",
    body: <p>Kalau ada pengatur nilai di bawah panggung, geser atau ubah angkanya lalu lihat hasilnya berubah. <b>Kembalikan nilai awal</b> mengembalikan contoh semula.</p>,
  },
];

/** Tombol "Cara main" untuk visual 3D ringan (iframe /lab/v3d). */
export function V3dHelp() {
  return <Tutorial3D id="v3d" world="Visual 3D" steps={V3D_STEPS} auto={false} label="Cara main 3D" />;
}
