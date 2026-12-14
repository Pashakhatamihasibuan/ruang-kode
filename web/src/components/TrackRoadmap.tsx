import type { Track, ModuleMeta } from "@/lib/data";
import s from "./TrackRoadmap.module.css";

/* Tahapan belajar (stepper) dan peta jejak modul untuk halaman jalur.
   Semuanya HTML statis: tidak ada JavaScript tambahan. Hitungan selesai per tahap dan per modul
   diisi oleh <DoneMarks /> lewat atribut data-ids, sama seperti daftar materi di sidebar. */

export const LEVELS = [
  { k: "Pemula", cls: s.l1, why: "Memasang alat, sintaks dasar, dan program pertama." },
  { k: "Menengah", cls: s.l2, why: "Menyusun program utuh dengan struktur yang rapi." },
  { k: "Lanjutan", cls: s.l3, why: "Pola, performa, pengujian, dan alat kerja tim." },
  { k: "Profesional", cls: s.l4, why: "Standar industri, portofolio, dan persiapan kerja." },
] as const;

/** Indeks tahap (0..3) tiap modul; modul tanpa label mengikuti modul sebelumnya. */
export function levelsOf(mods: ModuleMeta[]): number[] {
  let cur = 0;
  return mods.map((m) => {
    const i = LEVELS.findIndex((l) => l.k === m.lvl);
    if (i >= 0) cur = i;
    return cur;
  });
}

const idsOf = (m: ModuleMeta) => m.lessons.map((l) => (l.k === "see" ? l.srcId! : l.id));

export function LevelStepper({ t }: { t: Track }) {
  const lv = levelsOf(t.mods);
  const steps = LEVELS.map((L, i) => {
    const mi = lv.map((x, j) => (x === i ? j : -1)).filter((j) => j >= 0);
    return { ...L, i, mi, ids: mi.flatMap((j) => idsOf(t.mods[j])) };
  }).filter((x) => x.mi.length);
  return (
    <nav className={s.stepper} aria-label={`Tahapan belajar ${t.name}`}>
      <ol>
        {steps.map((st, n) => (
          <li key={st.k} className={st.cls}>
            <a href={`#m-${st.mi[0] + 1}`}>
              <span className={s.num} aria-hidden="true">{n + 1}</span>
              <span className={s.txt}>
                <b>{st.k}</b>
                <small>{st.why}</small>
                <small className={s.meta}>{st.mi.length} modul · {st.ids.length} pelajaran</small>
              </span>
              <span className={s.cnt} data-ids={st.ids.join(",")}>{st.ids.length}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function TrackRoadmap({ t }: { t: Track }) {
  const lv = levelsOf(t.mods);
  return (
    <section className={`card ${s.map}`} aria-labelledby="peta-h">
      <span className="eyebrow">Peta jejak</span>
      <h2 id="peta-h">Jalan dari pemula sampai profesional</h2>
      <p className="muted">Ikuti garis dari atas ke bawah. Kotak di tengah adalah modul, label di sampingnya adalah topik yang kamu kuasai di modul itu. Angka di pojok menunjukkan pelajaran yang sudah selesai.</p>
      <ol className={s.spine}>
        {t.mods.map((m, mi) => {
          const L = LEVELS[lv[mi]];
          const head = mi === 0 || lv[mi] !== lv[mi - 1];
          const nodes = m.nodes ?? [];
          const half = Math.ceil(nodes.length / 2);
          const ids = idsOf(m);
          return (
            <li key={mi} className={`${s.row} ${L.cls}`}>
              {head && <span className={s.band}>Tahap {lv[mi] + 1} · {L.k}</span>}
              {half ? (
                <ul className={`${s.side} ${s.left}`} aria-label={`Topik modul ${mi + 1}`}>
                  {nodes.slice(0, half).map((n) => <li key={n}>{n}</li>)}
                </ul>
              ) : <span className={s.side} aria-hidden="true" />}
              <a className={s.node} href={`#m-${mi + 1}`}>
                <span className={s.mi} aria-hidden="true">{mi + 1}</span>
                <span className={s.mt}>{m.t}</span>
                <span className={s.cnt} data-ids={ids.join(",")}>{ids.length}</span>
              </a>
              {nodes.length > half ? (
                <ul className={`${s.side} ${s.right}`} aria-label={`Topik lanjutan modul ${mi + 1}`}>
                  {nodes.slice(half).map((n) => <li key={n}>{n}</li>)}
                </ul>
              ) : <span className={s.side} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
