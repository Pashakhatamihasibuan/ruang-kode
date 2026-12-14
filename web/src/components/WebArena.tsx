"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { elName, type WebEl, type WebGame, type WebMission, type WebRun } from "@/game/types";
import type { WebWorld } from "@/game/webworld";
import { CAMERA_STEP, Tutorial3D, playStep, type TutStep } from "@/components/Tutorial3D";
import { SPEEDS, prefer3D, readStars, useTheme, writeStars } from "@/game/shared";
import { award, markDone, toast } from "@/lib/progress";
import { CodeEditor } from "@/components/CodeEditor";

type Tab = "ringkas" | "elemen" | "kode" | "misi";
type Src = { html: string; css: string; js?: string };

const sum4 = (v?: number[]) => (v ? v.join(" ") : "0");

function note(run: WebRun | null, i: number) {
  if (!run) return "Pilih isian lalu tekan Jalankan.";
  if (i < 0) return "Tekan Putar untuk melihat browser memasang elemen satu per satu.";
  const e = run.els[i];
  if (!e) return "";
  if (i === 0) return `Browser membuat <body>, wadah seluruh halaman, selebar ${e.w}px.`;
  const p = run.els[e.p];
  const parts = [`Browser memasang <${elName(e)}> di dalam <${p ? elName(p) : "body"}>: ${e.w}×${e.h} px, display ${e.ds}.`];
  if (e.pd) parts.push(`Padding ${sum4(e.pd)}.`);
  if (e.mg) parts.push(`Margin ${sum4(e.mg)}.`);
  if (e.tx) parts.push(`Isi: “${e.tx}”.`);
  if (i === run.els.length - 1) parts.push("Halaman selesai disusun.");
  return parts.join(" ");
}

/** Denah 2D: kotak setiap elemen dari hasil render browser. */
function Plan({ run, k, focus }: { run: WebRun | null; k: number; focus?: number }) {
  if (!run || !run.els.length) return <p className="small muted" style={{ margin: 0 }}>Belum ada halaman.</p>;
  let W = Math.max(run.W || 320, 320), H = 60;
  for (const e of run.els) { W = Math.max(W, e.x + e.w); H = Math.max(H, e.y + e.h + 8); }
  H = Math.min(H, 2400);
  const cur = k >= 0 ? run.els[focus ?? k] : undefined;
  const box = (e: WebEl, key: string, inset: number[] | undefined, outset: number[] | undefined, cls: string) => {
    const [t, r, b, l] = inset ?? [0, 0, 0, 0];
    const [ot, or, ob, ol] = outset ?? [0, 0, 0, 0];
    return <rect key={key} className={cls} x={e.x + l - ol} y={e.y + t - ot} width={Math.max(0, e.w - l - r + ol + or)} height={Math.max(0, e.h - t - b + ot + ob)} />;
  };
  return (
    <svg className="wa-plan" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={cur ? `Denah halaman, elemen ${elName(cur)} disorot` : "Denah halaman"}>
      <rect x={0} y={0} width={W} height={H} className="wa-page" />
      {run.els.slice(0, k + 1).map((e, i) => (e.w < 1 || e.h < 1 ? null : (
        <g key={i}>
          <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={Math.min(e.rd ?? 0, 12)} fill={e.bg ?? "none"} stroke={e.bc ?? "var(--muted)"} strokeWidth={e.bd ? Math.max(1, e.bd[0]) : 1} strokeDasharray={e.bg || e.bd ? undefined : "4 3"} />
          {e.tx && <text x={e.x + (e.pd?.[3] ?? 0) + 4} y={e.y + e.h / 2} dominantBaseline="middle" fontSize={Math.min(e.fs ?? 14, e.h * 0.8)} fill={e.fg ?? "currentColor"}>{e.tx}</text>}
        </g>
      )))}
      {cur && cur.w > 0 && (
        <g>
          {cur.mg && box(cur, "m", undefined, cur.mg, "wa-mg")}
          {cur.pd && box(cur, "p", cur.bd, undefined, "wa-pd")}
          {box(cur, "c", [0, 1, 2, 3].map((j) => (cur.bd?.[j] ?? 0) + (cur.pd?.[j] ?? 0)), undefined, "wa-ct")}
          <rect x={cur.x} y={cur.y} width={cur.w} height={cur.h} className="wa-cur" />
        </g>
      )}
    </svg>
  );
}

export function WebArena({ game, lid, track, title, nextHref, nextTitle }: { game: WebGame; lid: string; track: string; title: string; nextHref?: string; nextTitle?: string }) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const world = useRef<WebWorld | null>(null);
  const [vis, setVis] = useState(false);
  const [want, setWant] = useState(false);
  const [use3d, setUse3d] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("rk-game-auto") === "1") setWant(true); } catch {} }, []);
  const enter3d = useCallback(() => { setWant(true); try { localStorage.setItem("rk-game-auto", "1"); } catch {} }, []);

  const [run, setRun] = useState<WebRun | null>(game.main);
  const jq = game.fw === "jq";
  /** kode halaman; jalur jQuery juga menyunting skripnya */
  const S = (html: string, css: string, js?: string): Src => (jq ? { html, css, js: js ?? "" } : { html, css });
  const [src, setSrc] = useState<Src>(S(game.main.html, game.main.css, game.main.js));
  // editor: base = kode asli yang dibuka, draft = isi editor, meta = skrip dan lebar layar halaman itu
  const [base, setBase] = useState<Src>(S(game.main.html, game.main.css, game.main.js));
  const [draft, setDraft] = useState<Src>(S(game.main.html, game.main.css, game.main.js));
  const [meta, setMeta] = useState<{ js?: string; vw?: number; act?: string }>({ js: game.main.js, vw: game.vw, act: game.main.act });
  const [ftab, setFtab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [edMsg, setEdMsg] = useState<string | null>(null);
  const [label, setLabel] = useState("Contoh utama");
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<Tab>("ringkas");
  const n = run?.els.length ?? 0;
  const finished = n > 0 && i >= n - 1;
  const focus = finished && run?.f != null ? run.f : undefined;

  const [mi, setMi] = useState(0);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState<number | null>(null);
  const [tries, setTries] = useState<Record<number, number>>({});
  const [result, setResult] = useState<null | { ok: boolean; msg: string }>(null);
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => {
    const f = () => setStars(readStars(lid));
    f();
    window.addEventListener("rk-lms", f);
    return () => window.removeEventListener("rk-lms", f);
  }, [lid]);

  useEffect(() => {
    setUse3d(prefer3D());
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      const v = es.some((x) => x.isIntersecting);
      if (v) setVis(true);
      if (world.current) { if (v) world.current.start(); else world.current.stop(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!vis || !want || !use3d || !cv.current) return;
    let alive = true;
    let w: WebWorld | null = null;
    import("@/game/webworld").then((m) => {
      if (!alive || !cv.current) return;
      if (!m.webglOk()) { setFailed(true); return; }
      try { w = new m.WebWorld(cv.current, theme); world.current = w; w.start(); setReady(true); } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { alive = false; setReady(false); world.current = null; w?.dispose(); };
  }, [vis, want, use3d, theme]);

  useEffect(() => { if (ready && run) world.current?.load(run); }, [ready, run]);
  useEffect(() => { if (ready) world.current?.show(i, focus); }, [ready, i, focus, run]);

  useEffect(() => {
    if (!playing) return;
    if (i >= n - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), i < 0 ? 300 : SPEEDS[speed].ms * 0.7);
    return () => clearTimeout(t);
  }, [playing, i, n, speed]);

  const load_ = useCallback((r: WebRun, s: { html: string; css: string }, lbl: string, autoplay: boolean) => {
    if (autoplay) enter3d();
    setRun(r); setSrc(s); setBase(s); setDraft(s); setEdMsg(null); setLabel(lbl); setI(autoplay ? -1 : r.els.length - 1); setPlaying(autoplay);
  }, [enter3d]);

  const same = draft.html === src.html && draft.css === src.css && draft.js === src.js;
  /** Render ulang HTML/CSS di editor, lalu maket 3D memasang elemen halaman buatan pelajar. */
  async function runDraft() {
    if (busy) return;
    if (same && run) { setI(-1); setPlaying(true); enter3d(); return; }
    setBusy(true); setEdMsg(game.fw ? "Merender halaman (memuat " + (game.fw === "tw" ? "Tailwind" : game.fw === "jq" ? "jQuery" : "Bootstrap") + ")…" : "Merender halaman…");
    try {
      const { traceWeb } = await import("@/game/webtrace");
      const r = await traceWeb({ html: draft.html, css: draft.css, js: jq ? draft.js : meta.js, fw: game.fw, vw: meta.vw, act: meta.act });
      enter3d();
      setRun(r); setSrc(draft); setLabel("Halamanmu"); setI(-1); setPlaying(true);
      setEdMsg(r.err ? `Halaman error: ${r.err[1]}.` : `Halamanmu dirender: ${r.els.length} elemen, lebar ${r.W}px. Lihat tab Elemen untuk ukurannya.`);
    } catch (e) { setEdMsg(e instanceof Error ? e.message : "Halaman tidak bisa dirender."); }
    finally { setBusy(false); }
  }

  const M: WebMission | undefined = game.missions[mi];
  const total = game.missions.length;
  const doneCount = game.missions.filter((_, k) => (stars[k] ?? 0) > 0).length;
  const starSum = game.missions.reduce((a, _, k) => a + (stars[k] ?? 0), 0);

  function filled(m: WebMission) {
    if (m.type !== "isi") return S(m.html, m.css, m.js);
    let h = m.html, c = m.css, s = m.js ?? "";
    for (const [k] of m.blanks) { const v = pick[k] ?? `▢${k}`; h = h.replaceAll(`{${k}}`, v); c = c.replaceAll(`{${k}}`, v); s = s.replaceAll(`{${k}}`, v); }
    return S(h, c, s);
  }

  function finishMission(ok: boolean, msg: string) {
    setResult({ ok, msg });
    if (!ok) { setTries((t) => ({ ...t, [mi]: (t[mi] ?? 0) + 1 })); return; }
    const wrong = tries[mi] ?? 0;
    const s = wrong === 0 ? 3 : wrong === 1 ? 2 : 1;
    if (writeStars(lid, mi, s)) { award(`game:${lid}:${mi}`, 5 * s); toast(`${"★".repeat(s)} Misi selesai · +${5 * s} XP`); }
    const all = readStars(lid);
    if (game.missions.every((_, k) => (all[k] ?? 0) > 0) && markDone(lid, track)) toast("+10 XP · Semua misi selesai, sub materi tuntas");
  }

  function runMission() {
    if (!M) return;
    if (M.type === "isi") {
      if (M.blanks.some(([k]) => pick[k] === undefined)) return;
      const r = M.runs[M.blanks.map(([k]) => pick[k]).join("|")];
      load_(r, filled(M), `Misi ${mi + 1}`, true); setMeta({ js: M.js, vw: M.vw ?? game.vw, act: M.act });
      finishMission(!!r.ok, r.err ? `Halaman error: ${r.err[1]}.` : r.ok ? "Halaman sesuai target." : `Belum sesuai target${M.goal.desc ? `: ${M.goal.desc}` : ""}. Lihat denah dan ukuran elemennya.`);
    } else {
      if (choice == null) return;
      load_(M.run, S(M.html, M.css, M.js), `Misi ${mi + 1}`, true); setMeta({ js: M.js, vw: M.vw ?? game.vw, act: M.act });
      const ok = choice === M.a;
      finishMission(ok, ok ? "Tebakanmu benar. Putar untuk melihat elemennya dipasang." : "Belum tepat. Putar dan perhatikan ukuran elemen yang disorot.");
    }
  }

  function openMission(k: number) {
    const m = game.missions[k];
    setMi(k); setPick({}); setChoice(null); setResult(null); setTab("misi");
    setRun(null); setSrc(S(m.html, m.css, m.js)); setBase(S(m.html, m.css, m.js)); setDraft(S(m.html, m.css, m.js)); setMeta({ js: m.js, vw: m.vw ?? game.vw, act: m.act }); setEdMsg(null); setLabel(`Misi ${k + 1}`); setI(-1); setPlaying(false);
  }

  const narr = note(run, i);
  const show3d = use3d && !failed;
  function setView(v3: boolean) { try { localStorage.setItem("rk-game-view", v3 ? "3d" : "2d"); } catch {} setUse3d(v3); setFailed(false); }
  const fwName = game.fw === "tw" ? " Kelas Tailwind CSS 3.4 ikut dihitung." : game.fw === "bs" ? " Memakai Bootstrap 5.3." : jq ? " Memakai jQuery 4.1: maket menampilkan halaman setelah kode jQuery dan klik pada contoh dijalankan." : "";
  const cur = run && i >= 0 ? run.els[focus ?? i] : undefined;
  const mf = M ? filled(M) : null;

  const tutSteps: TutStep[] = [
    { t: "Apa yang ada di ruangan ini", body: <p>Halaman dirender browser sungguhan lalu dibentangkan sebagai <b>maket</b>. Setiap elemen menjadi lempengan; makin dalam bersarang, makin tinggi lantainya. Elemen yang sedang dibahas diberi bingkai kuning dengan <b>margin</b> oranye, <b>padding</b> hijau, dan <b>konten</b> biru.{fwName}</p> },
    CAMERA_STEP,
    playStep("elemen"),
    { t: "Coba ubah halamannya", body: <p>Buka tab <b>Kode</b>. Ubah HTML di <b>index.html</b> atau gaya di <b>style.css</b>, lalu tekan <b>Jalankan</b> (Ctrl+Enter). Maket 3D akan menampilkan halamanmu sendiri. Tombol <b>Asli</b> mengembalikan contoh semula.</p> },
  ];
  return (
    <div className="arena" ref={box}>
      <div className="arena-top">
        <div>
          <span className="eyebrow">Main &amp; pahami · {title}</span>
          <p className="small muted" style={{ margin: 0 }}>{label ? `${label} · ` : ""}{n ? `elemen ${Math.max(i + 1, 0)} dari ${n}` : "belum dijalankan"}</p>
        </div>
        {total > 0 && (
          <div className="arena-score" aria-label={`${starSum} dari ${total * 3} bintang, ${doneCount} dari ${total} misi selesai`}>
            <span className="arena-stars" aria-hidden="true">{"★".repeat(starSum)}<span>{"☆".repeat(total * 3 - starSum)}</span></span>
            <span className="small">{doneCount}/{total} misi</span>
          </div>
        )}
      </div>
      <div className="arena-grid">
        <div className="arena-stage">
          {show3d ? (
            <div className="arena-canvas">
              <canvas ref={cv} aria-label={`Maket halaman 3D: ${narr}`} role="img" />
              {!want ? (
                <div className="arena-poster">
                  <svg viewBox="0 0 240 150" aria-hidden="true" className="arena-poster-art">
                    <path d="M120 20 230 75 120 130 10 75Z" fill="var(--surface)" stroke="var(--edge)" strokeWidth="2" />
                    <path d="M120 38 196 76 120 114 44 76Z" fill="var(--bg-2)" stroke="var(--edge)" strokeWidth="1.5" />
                    <path d="M108 50l40 20-12 6-40-20z" fill="var(--yellow)" stroke="var(--edge)" strokeWidth="1.5" />
                    <path d="M86 64l50 25-12 6-50-25z" fill="#bcd3ff" stroke="var(--edge)" strokeWidth="1.5" />
                    <path d="M140 70l30 15-12 6-30-15z" fill="#cfe6d5" stroke="var(--edge)" strokeWidth="1.5" />
                  </svg>
                  <button type="button" className="btn primary" onClick={enter3d}>▶ Masuk maket 3D</button>
                  <p className="small muted" style={{ margin: 0 }}>Sekitar 600 KB, dimuat sekali lalu tersimpan.</p>
                </div>
              ) : !ready && <p className="arena-loading">Menyiapkan maket 3D…</p>}
              {want && <div className="arena-cam" role="group" aria-label="Kamera">
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(-Math.PI / 8)} aria-label="Putar kamera ke kiri">⟲</button>
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(Math.PI / 8)} aria-label="Putar kamera ke kanan">⟳</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1.2)} aria-label="Perbesar">＋</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1 / 1.2)} aria-label="Perkecil">－</button>
                <button type="button" className="btn sm" onClick={() => world.current?.resetView()}>Pusat</button>
                <Tutorial3D id="web" world="Studio Web" steps={tutSteps} auto={ready} />
              </div>}
            </div>
          ) : (
            <div className="arena-2d wa-2d" aria-label="Panggung 2D"><Plan run={run} k={i} focus={focus} /></div>
          )}
          <div className="arena-bar">
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(-1); }} disabled={!run} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.max(x - 1, -1)); }} disabled={!run || i < 0} aria-label="Mundur satu elemen">◀</button>
            <button type="button" className="btn sm primary" onClick={() => { if (finished) setI(-1); else if (!playing) enter3d(); setPlaying((p) => !p); }} disabled={!run}>
              {playing ? "❚❚ Jeda" : finished ? "↻ Ulang" : "▶ Putar"}
            </button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.min(x + 1, n - 1)); }} disabled={!run || finished} aria-label="Maju satu elemen">▶</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(n - 1); }} disabled={!run} aria-label="Ke akhir">⏭</button>
            <label className="small arena-speed">Kecepatan
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{SPEEDS.map((s, k) => <option key={k} value={k}>{s.l}</option>)}</select>
            </label>
            <button type="button" className="btn sm" style={{ marginLeft: "auto" }} onClick={() => setView(!show3d)}>{show3d ? "Tampilan 2D" : "Tampilan 3D"}</button>
          </div>
          <p className="arena-narr" aria-live="polite">{narr}</p>
          {cur && (cur.mg || cur.pd) && <p className="small wa-legend"><span className="wa-k mg" /> margin <span className="wa-k pd" /> padding <span className="wa-k ct" /> konten</p>}
          {failed && use3d && <p className="small muted">Perangkat ini tidak mendukung 3D, jadi ditampilkan versi 2D.</p>}
        </div>

        <div className="arena-panel">
          <div className="arena-tabs" role="tablist" aria-label="Panel pelajaran">
            {([["ringkas", "Ringkasan"], ["elemen", "Elemen"], ["kode", "Kode"], ["misi", `Misi (${total})`]] as [Tab, string][]).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`arena-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === "ringkas" && (
            <div className="arena-pane" role="tabpanel">
              {game.intro && <p>{game.intro}</p>}
              {game.parts.length > 0 && <ul className="arena-parts">{game.parts.map(([a, b], k) => <li key={k}><b>{a}</b>: {b}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn primary" onClick={() => { load_(game.main, S(game.main.html, game.main.css, game.main.js), "Contoh utama", true); setMeta({ js: game.main.js, vw: game.vw, act: game.main.act }); setTab("elemen"); }}>▶ Putar contoh utama</button>
                {total > 0 && <button type="button" className="btn" onClick={() => openMission(0)}>Mulai misi →</button>}
              </div>
              <p className="small muted" style={{ marginBottom: 0 }}>Ingin mencoba sendiri? Buka tab Kode, ubah HTML atau CSS-nya, lalu tekan Jalankan.</p>
            </div>
          )}
          {tab === "elemen" && (
            <div className="arena-pane" role="tabpanel">
              {run && run.els.length ? (
                <ol className="wa-tree" aria-label="Pohon elemen">
                  {run.els.map((e, k) => (
                    <li key={k} style={{ paddingLeft: e.d * 12 }}>
                      <button type="button" className={`chip-btn wide ${k === (focus ?? i) ? "on" : ""}`} onClick={() => { setPlaying(false); setI(k); }}>
                        <code>&lt;{elName(e)}&gt;</code> <span className="muted">{e.w}×{e.h}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              ) : <p className="small muted">Belum ada halaman.</p>}
            </div>
          )}
          {tab === "kode" && (
            <div className="arena-pane" role="tabpanel">
              <p className="small muted" style={{ marginTop: 0 }}>{label || "Kode"} · ubah HTML{jq ? ", CSS, atau JavaScript" : " atau CSS"}-nya lalu tekan <b>Jalankan</b> (Ctrl+Enter) untuk melihat halamanmu di maket 3D.</p>
              <CodeEditor value={ftab === 0 ? draft.html : ftab === 1 ? draft.css : draft.js ?? ""} lang={ftab === 0 ? "html" : ftab === 1 ? "css" : "js"} ariaLabel={ftab === 0 ? "HTML" : ftab === 1 ? "CSS" : "JavaScript"}
                onChange={(v) => setDraft((d) => (ftab === 0 ? { ...d, html: v } : ftab === 1 ? { ...d, css: v } : { ...d, js: v }))}
                tabs={[{ lang: "html", dirty: draft.html !== base.html }, { lang: "css", dirty: draft.css !== base.css }, ...(jq ? [{ lang: "js" as const, dirty: draft.js !== base.js }] : [])]} active={ftab} onTab={setFtab}
                dirty={draft.html !== base.html || draft.css !== base.css || draft.js !== base.js} busy={busy} onRun={runDraft}
                onReset={() => { setDraft(base); setEdMsg(null); }} runLabel={same ? "▶ Putar" : "▶ Jalankan"} note={busy ? edMsg ?? undefined : undefined} />
              {edMsg && !busy && <p className="small" role="status" style={{ margin: "8px 0 0" }}>{edMsg}</p>}
            </div>
          )}
          {tab === "misi" && (
            <div className="arena-pane" role="tabpanel">
              <div className="arena-mlist" role="list">
                {game.missions.map((m, k) => (
                  <button key={k} type="button" role="listitem" className={`arena-m ${k === mi ? "on" : ""}`} onClick={() => openMission(k)} aria-current={k === mi ? "true" : undefined}>
                    <span>{k + 1}</span>{m.t}<b aria-label={`${stars[k] ?? 0} bintang`}>{"★".repeat(stars[k] ?? 0) || "·"}</b>
                  </button>
                ))}
              </div>
              {M && mf && (
                <div className="arena-mission">
                  <p style={{ marginTop: 0 }}><b>{M.brief}</b></p>
                  {mf.css && <pre className="arena-mcode" aria-label="CSS"><code>{mf.css}</code></pre>}
                  {mf.html && <pre className="arena-mcode" aria-label="HTML"><code>{mf.html}</code></pre>}
                  {jq && mf.js && <pre className="arena-mcode" aria-label="JavaScript"><code>{mf.js}</code></pre>}
                  {M.type === "isi" ? (
                    <div className="arena-blanks">
                      {M.blanks.map(([k, opts]) => (
                        <div key={k} className="arena-blank" role="radiogroup" aria-label={`Isian ${k}`}>
                          <span className="small"><b>▢{k}</b></span>
                          {opts.map((o) => <button key={o} type="button" role="radio" aria-checked={pick[k] === o} className={`chip-btn ${pick[k] === o ? "on" : ""}`} onClick={() => { setPick((p) => ({ ...p, [k]: o })); setResult(null); }}>{o.trim() ? <code>{o}</code> : <i>(dikosongkan)</i>}</button>)}
                        </div>
                      ))}
                      {M.goal.desc && <p className="small" style={{ margin: 0 }}>Target: {M.goal.desc}</p>}
                    </div>
                  ) : (
                    <div className="arena-blanks" role="radiogroup" aria-label="Pilihan jawaban">
                      {M.choices.map((c, k) => <button key={k} type="button" role="radio" aria-checked={choice === k} className={`chip-btn wide ${choice === k ? "on" : ""}`} onClick={() => { setChoice(k); setResult(null); }}><code>{c}</code></button>)}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    <button type="button" className="btn primary" onClick={runMission} disabled={M.type === "isi" ? M.blanks.some(([k]) => pick[k] === undefined) : choice == null}>{M.type === "isi" ? "▶ Jalankan" : "Kunci jawaban"}</button>
                    {M.hint && (tries[mi] ?? 0) > 0 && <span className="small muted" style={{ alignSelf: "center" }}>Petunjuk: {M.hint}</span>}
                  </div>
                  {result && (
                    <div className={`arena-result ${result.ok ? "ok" : "bad"}`} role="status">
                      <b>{result.ok ? `Berhasil ${"★".repeat(stars[mi] ?? 0)}` : "Belum berhasil"}</b> {result.msg}
                      {result.ok && M.why && <p className="small" style={{ margin: "6px 0 0" }}>{M.why}</p>}
                      {result.ok && mi < total - 1 && <div><button type="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => openMission(mi + 1)}>Misi berikutnya →</button></div>}
                      {result.ok && doneCount === total && nextHref && <div><Link className="btn sm ok" style={{ marginTop: 8 }} href={nextHref}>Lanjut: {nextTitle} →</Link></div>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
