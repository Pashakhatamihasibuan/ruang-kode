"use client";
import { useEffect, useState } from "react";
import { load, markDone, unmark, visit, toast } from "@/lib/progress";

/** Jumlah soal kuis pelajaran ini yang sudah pernah dijawab benar (kunci qok "<lid>#q<i>"). */
const quizOk = (s: ReturnType<typeof load>, lid: string, qn: number) =>
  Array.from({ length: qn }, (_, i) => `${lid}#q${i}`).filter((k) => s.qok[k]).length;

export function DoneBar({ lid, track, last, qn = 0 }: { lid: string; track: string; last: boolean; qn?: number }) {
  const [done, setDone] = useState(false);
  const [ok, setOk] = useState(0);
  useEffect(() => {
    visit(lid, track);
    const f = () => { const s = load(); setDone(!!s.done[lid]); setOk(quizOk(s, lid, qn)); };
    f();
    window.addEventListener("rk-lms", f);
    return () => window.removeEventListener("rk-lms", f);
  }, [lid, track, qn]);
  const ready = ok >= qn;
  return (
    <div className="card donebar">
      <div>
        <b>{done ? "Pelajaran ini sudah selesai." : "Sudah paham materi ini?"}</b>
        <p className="small muted" style={{ margin: 0 }}>{done ? "Progresmu tersimpan di browser ini." : !ready ? `Jawab semua soal kuis dengan benar dulu (${ok} dari ${qn}). Sub materi berikutnya terbuka setelah ini selesai.` : last ? "Tandai selesai untuk menuntaskan modul ini." : "Tandai selesai, lalu lanjut ke pelajaran berikutnya."}</p>
      </div>
      {done
        ? <button type="button" className="btn" onClick={() => unmark(lid)}>Batalkan tanda selesai</button>
        : <button type="button" className="btn ok" disabled={!ready} aria-disabled={!ready} onClick={() => { if (markDone(lid, track)) toast("+10 XP · Pelajaran selesai"); }}>✓ Tandai selesai</button>}
    </div>
  );
}

export function SideToggle() {
  const [open, setOpen] = useState(false);
  useEffect(() => { document.getElementById("side")?.classList.toggle("open", open); }, [open]);
  useEffect(() => {
    // gulir daftar materi (bukan halaman) agar sub materi yang sedang dibuka terlihat
    const side = document.getElementById("side"), cur = side?.querySelector<HTMLElement>('[aria-current="page"]');
    if (side && cur && side.scrollHeight > side.clientHeight) side.scrollTop = cur.offsetTop - side.clientHeight / 3;
  }, []);
  return (
    <button type="button" className="btn sm side-toggle" aria-expanded={open} aria-controls="side" onClick={() => setOpen(!open)}>
      ☰ {open ? "Tutup daftar pelajaran" : "Daftar pelajaran"}
    </button>
  );
}

/** Mengunci sub materi sampai sub materi sebelumnya selesai, agar siswa belajar berurutan.
    Isi tetap ada di HTML (untuk mesin pencari); di browser isinya disembunyikan selama terkunci. */
export function LessonGate({ prevId, prevHref, prevTitle }: { prevId?: string; prevHref?: string; prevTitle?: string }) {
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (!prevId) return;
    const f = () => setLocked(!load().done[prevId]);
    f();
    window.addEventListener("rk-lms", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("rk-lms", f); window.removeEventListener("storage", f); };
  }, [prevId]);
  useEffect(() => {
    document.querySelector(".lmain")?.toggleAttribute("data-gated", locked);
  }, [locked]);
  if (!locked || !prevHref) return null;
  return (
    <div className="card gate" role="alert">
      <span className="gate-ic" aria-hidden="true">🔒</span>
      <div>
        <h2>Sub materi ini masih terkunci</h2>
        <p className="muted">Selesaikan dulu <b>{prevTitle}</b>: pelajari isinya, jawab kuisnya dengan benar, lalu tandai selesai. Materi dibuka berurutan supaya dasarnya kuat sebelum lanjut.</p>
        <a className="btn primary" href={prevHref}>← Buka {prevTitle}</a>
      </div>
    </div>
  );
}
