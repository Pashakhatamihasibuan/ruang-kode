"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fileState, type GitGame, type GitMission, type GitRun, type GitState } from "@/game/types";
import type { GitWorld } from "@/game/gitworld";
import { CAMERA_STEP, Tutorial3D, playStep, type TutStep } from "@/components/Tutorial3D";
import { SPEEDS, prefer3D, readStars, useTheme, writeStars } from "@/game/shared";
import { award, markDone, toast } from "@/lib/progress";

type Tab = "ringkas" | "repo" | "kode" | "misi";

const stateAt = (run: GitRun | null, i: number): GitState | null => (!run ? null : i < 0 ? run.s0 : run.steps[i]?.s ?? null);

/** Kalimat perubahan antara dua keadaan repositori. */
function diffNote(a: GitState | null, b: GitState) {
  const parts: string[] = [];
  if (!a?.repo && b.repo) parts.push("Repositori Git baru dibuat (folder .git).");
  const old = new Set((a?.c ?? []).map((c) => c[0]));
  const fresh = (b.c ?? []).filter((c) => !old.has(c[0]));
  for (const [h, ps, m] of fresh.slice(-3)) parts.push(ps.length > 1 ? `Merge commit ${h} dibuat: “${m}”.` : `Commit baru ${h}: “${m}”.`);
  const gone = (a?.c ?? []).filter((c) => !(b.c ?? []).some((x) => x[0] === c[0]));
  if (gone.length) parts.push(`${gone.length} commit tidak lagi ditunjuk cabang mana pun.`);
  const refA = new Map((a?.r ?? []).map(([k, n, h]) => [k + n, h]));
  for (const [k, n, h] of b.r ?? []) {
    const was = refA.get(k + n);
    const what = k === "b" ? "Cabang" : k === "t" ? "Tag" : "Cabang remote";
    if (was === undefined) parts.push(`${what} ${n} dibuat di ${h}.`);
    else if (was !== h) parts.push(`${what} ${n} maju ke ${h}.`);
  }
  for (const [k, n] of a?.r ?? []) if (!(b.r ?? []).some(([k2, n2]) => k2 === k && n2 === n)) parts.push(`${k === "t" ? "Tag" : "Cabang"} ${n} dihapus.`);
  if (a?.h !== b.h && b.h) parts.push(`HEAD sekarang di ${b.h}.`);
  else if (b.repo && !b.h && b.hc && a?.hc !== b.hc) parts.push(`HEAD lepas (detached) di ${b.hc}.`);
  if ((a?.stash ?? 0) !== (b.stash ?? 0)) parts.push(`Laci stash berisi ${b.stash ?? 0}.`);
  return parts.join(" ");
}

function note(run: GitRun | null, i: number) {
  if (!run) return "Pilih isian lalu tekan Jalankan.";
  if (i < 0) return "Tekan Putar untuk menjalankan perintah satu per satu.";
  const st = run.steps[i];
  if (!st) return "";
  const prev = stateAt(run, i - 1);
  const head = st.code ? `Perintah berhenti dengan kode ${st.code}.` : "";
  const ch = diffNote(prev, st.s);
  const fl = st.s.files.filter(([, xy]) => xy !== "  ");
  const files = !ch && fl.length ? `Status: ${fl.slice(0, 3).map(([f, xy]) => `${f} ${fileState(xy).label}`).join(", ")}.` : "";
  return [head, ch, files].filter(Boolean).join(" ") || (st.out ? "Perintah hanya menampilkan informasi; repositori tidak berubah." : "Selesai tanpa keluaran.");
}

/** Tampilan 2D: graf commit dan dua meja berkas. */
function Garden({ s }: { s: GitState | null }) {
  if (!s) return <p className="small muted" style={{ margin: 0 }}>Belum dijalankan.</p>;
  const cs = s.c ?? [];
  const idx = new Map(cs.map((c, k) => [c[0], k]));
  // jalur: sama dengan kebun 3D, cabang yang bercabang turun ke baris berikutnya
  const lane = new Map<string, number>();
  const tips: (string | null)[] = [];
  for (const [h, ps] of cs) {
    let L = ps[0] != null ? tips.indexOf(ps[0]) : -1;
    if (L < 0) { L = tips.indexOf(null); if (L < 0) { L = tips.length; tips.push(null); } }
    tips[L] = h;
    lane.set(h, L);
    for (const q of ps.slice(1)) { const k = tips.indexOf(q); if (k >= 0 && k !== L) tips[k] = null; }
  }
  const nL = Math.max(0, ...lane.values()) + 1;
  const ROW = 78, TOP = 62;
  const X = (k: number) => 40 + k * 90, Y = (h: string) => TOP + (lane.get(h) ?? 0) * ROW;
  const W = Math.max(360, cs.length * 90 + 40), H = TOP + (nL - 1) * ROW + 52;
  const refs = new Map<string, string[]>();
  for (const [k, n, h] of s.r ?? []) refs.set(h, [...(refs.get(h) ?? []), (k === "t" ? "🏷 " : k === "r" ? "↯ " : "") + n]);
  return (
    <div className="ga-2d">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graf ${cs.length} commit`} className="ga-graph" style={{ minWidth: Math.min(W, 720) }}>
        {cs.map(([h, ps], k) => ps.map((p) => {
          if (!idx.has(p)) return null;
          const x1 = X(k), y1 = Y(h), x2 = X(idx.get(p)!), y2 = Y(p);
          return y1 === y2
            ? <line key={h + p} x1={x1} y1={y1} x2={x2} y2={y2} className="ga-edge" />
            : <path key={h + p} d={`M${x1} ${y1} C${x1 - 45} ${y1} ${x2 + 45} ${y2} ${x2} ${y2}`} className="ga-edge" fill="none" />;
        }))}
        {cs.map(([h, , m], k) => {
          const rs = refs.get(h) ?? [];
          return (
            <g key={h}>
              <circle cx={X(k)} cy={Y(h)} r={22} className={`ga-stone ${h === s.hc ? "on" : ""}`} />
              <text x={X(k)} y={Y(h) + 4} textAnchor="middle" className="ga-hash">{h.slice(0, 5)}</text>
              <text x={X(k)} y={Y(h) + 36} textAnchor="middle" className="ga-msg">{m.length > 14 ? m.slice(0, 13) + "…" : m}</text>
              {rs.length > 0 && <text x={X(k)} y={Y(h) - 28} textAnchor="middle" className="ga-ref">{rs.slice(0, 2).map((r) => r + (s.h && r === s.h ? " ◀ HEAD" : "")).join(" · ")}{rs.length > 2 ? ` +${rs.length - 2}` : ""}</text>}
            </g>
          );
        })}
        {!cs.length && <text x={20} y={40} className="ga-msg">{s.repo ? "Belum ada commit" : "Belum ada repositori"}</text>}
      </svg>
      <div className="ga-tables">
        {([["Direktori kerja", s.files.filter(([, xy]) => fileState(xy).area !== "stage")], ["Staging", s.files.filter(([, xy]) => ["stage", "keduanya"].includes(fileState(xy).area))]] as const).map(([t, fl]) => (
          <div key={t} className="ga-table"><b className="small">{t}</b>
            {fl.length ? fl.map(([f, xy]) => <span key={f} className={`ga-file ${fileState(xy).area}`} title={fileState(xy).label}><code>{f}</code> <small>{xy === "  " ? "bersih" : xy}</small></span>) : <span className="small muted">kosong</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GitArena({ game, lid, track, title, nextHref, nextTitle }: { game: GitGame; lid: string; track: string; title: string; nextHref?: string; nextTitle?: string }) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const world = useRef<GitWorld | null>(null);
  const [vis, setVis] = useState(false);
  const [want, setWant] = useState(false);
  const [use3d, setUse3d] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("rk-game-auto") === "1") setWant(true); } catch {} }, []);
  const enter3d = useCallback(() => { setWant(true); try { localStorage.setItem("rk-game-auto", "1"); } catch {} }, []);

  const [run, setRun] = useState<GitRun | null>(game.main);
  const [code, setCode] = useState(game.main.code);
  const [label, setLabel] = useState("Contoh utama");
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<Tab>("ringkas");
  const n = run?.steps.length ?? 0;
  const finished = n > 0 && i >= n - 1;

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
    let w: GitWorld | null = null;
    import("@/game/gitworld").then((m) => {
      if (!alive || !cv.current) return;
      if (!m.webglOk()) { setFailed(true); return; }
      try { w = new m.GitWorld(cv.current, theme); world.current = w; w.start(); setReady(true); } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { alive = false; setReady(false); world.current = null; w?.dispose(); };
  }, [vis, want, use3d, theme]);

  useEffect(() => { if (ready && run) world.current?.load(run); }, [ready, run]);
  useEffect(() => { if (ready && run) world.current?.show(stateAt(run, i), i >= 0 ? stateAt(run, i - 1) : null); }, [ready, i, run]);

  useEffect(() => {
    if (!playing) return;
    if (i >= n - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), i < 0 ? 300 : SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, i, n, speed]);

  const load_ = useCallback((r: GitRun, c: string, lbl: string, autoplay: boolean) => {
    if (autoplay) enter3d();
    setRun(r); setCode(c); setLabel(lbl); setI(autoplay ? -1 : r.steps.length - 1); setPlaying(autoplay);
  }, [enter3d]);

  const M: GitMission | undefined = game.missions[mi];
  const total = game.missions.length;
  const doneCount = game.missions.filter((_, k) => (stars[k] ?? 0) > 0).length;
  const starSum = game.missions.reduce((a, _, k) => a + (stars[k] ?? 0), 0);

  function filled(m: GitMission) {
    if (m.type !== "isi") return m.code;
    let c = m.code;
    for (const [k] of m.blanks) c = c.replaceAll(`{${k}}`, pick[k] ?? `▢${k}`);
    return c;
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
      load_(r, filled(M), `Misi ${mi + 1}`, true);
      const fail = r.steps.find((s) => s.code !== 0);
      finishMission(!!r.ok, r.ok ? "Repositori sesuai target." : fail ? `Perintah ke-${r.steps.indexOf(fail) + 1} “${fail.cmd}” gagal. Mundur ke perintah itu dengan ◀ lalu baca pesan Git di terminal.` : `Belum sesuai target${M.goal.desc ? `: ${M.goal.desc}` : ""}. Putar ulang dan perhatikan cabang serta berkasnya.`);
    } else {
      if (choice == null) return;
      load_(M.run, M.code, `Misi ${mi + 1}`, true);
      const ok = choice === M.a;
      finishMission(ok, ok ? "Tebakanmu benar. Putar untuk melihat perintahnya bekerja." : "Belum tepat. Putar dan perhatikan perubahan di kebun commit.");
    }
  }

  function openMission(k: number) {
    const m = game.missions[k];
    setMi(k); setPick({}); setChoice(null); setResult(null); setTab("misi");
    setRun(null); setCode(m.code); setLabel(`Misi ${k + 1}`); setI(-1); setPlaying(false);
  }

  const narr = note(run, i);
  const show3d = use3d && !failed;
  function setView(v3: boolean) { try { localStorage.setItem("rk-game-view", v3 ? "3d" : "2d"); } catch {} setUse3d(v3); setFailed(false); }
  const step = run && i >= 0 ? run.steps[i] : undefined;
  const cur = stateAt(run, i);
  const lines = code.split("\n");

  const tutSteps: TutStep[] = [
    { t: "Apa yang ada di ruangan ini", body: <p>Setiap perintah dijalankan dengan <b>git sungguhan</b>{game.gv ? ` (${game.gv.replace("git version ", "versi ")})` : ""} saat situs dibangun. Kebun memperlihatkan hasilnya: kartu berkas di meja <b>Direktori kerja</b> dan <b>Staging</b>, batu <b>commit</b> di jalur cabang, bendera cabang dan tag, serta kerucut kuning <b>HEAD</b>.</p> },
    CAMERA_STEP,
    playStep("perintah"),
    { t: "Ikuti setiap perintah", body: <p>Buka tab <b>Perintah</b> untuk melihat urutan perintah git dan keluarannya. Tab <b>Repo</b> menunjukkan isi repositori setelah langkah yang sedang diputar.</p> },
  ];
  return (
    <div className="arena" ref={box}>
      <div className="arena-top">
        <div>
          <span className="eyebrow">Main &amp; pahami · {title}</span>
          <p className="small muted" style={{ margin: 0 }}>{label ? `${label} · ` : ""}{n ? `perintah ${Math.max(i + 1, 0)} dari ${n}` : "belum dijalankan"}</p>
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
              <canvas ref={cv} aria-label={`Kebun commit 3D: ${narr}`} role="img" />
              {!want ? (
                <div className="arena-poster">
                  <svg viewBox="0 0 240 150" aria-hidden="true" className="arena-poster-art">
                    <path d="M120 20 230 75 120 130 10 75Z" fill="#dfe9d6" stroke="var(--edge)" strokeWidth="2" />
                    <path d="M60 80 120 52 180 80" fill="none" stroke="var(--edge)" strokeWidth="3" />
                    <path d="M120 52 150 96" fill="none" stroke="var(--edge)" strokeWidth="3" />
                    {[[60, 80], [120, 52], [180, 80], [150, 96]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="15" ry="9" fill="#cfd8dc" stroke="var(--edge)" strokeWidth="2" />)}
                    <path d="M120 22l8 14h-16z" fill="var(--yellow)" stroke="var(--edge)" strokeWidth="1.5" transform="rotate(180 120 29)" />
                    <rect x="182" y="46" width="36" height="14" fill="#1d4fc4" stroke="var(--edge)" strokeWidth="1.5" />
                  </svg>
                  <button type="button" className="btn primary" onClick={enter3d}>▶ Masuk kebun commit 3D</button>
                  <p className="small muted" style={{ margin: 0 }}>Sekitar 600 KB, dimuat sekali lalu tersimpan.</p>
                </div>
              ) : !ready && <p className="arena-loading">Menyiapkan kebun commit…</p>}
              {want && <div className="arena-cam" role="group" aria-label="Kamera">
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(-Math.PI / 8)} aria-label="Putar kamera ke kiri">⟲</button>
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(Math.PI / 8)} aria-label="Putar kamera ke kanan">⟳</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1.2)} aria-label="Perbesar">＋</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1 / 1.2)} aria-label="Perkecil">－</button>
                <button type="button" className="btn sm" onClick={() => world.current?.resetView()}>Pusat</button>
                <Tutorial3D id="git" world="Ruang Git" steps={tutSteps} auto={ready} />
              </div>}
            </div>
          ) : (
            <div className="arena-2d" aria-label="Panggung 2D"><Garden s={cur} /></div>
          )}
          <div className="arena-bar">
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(-1); }} disabled={!run} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.max(x - 1, -1)); }} disabled={!run || i < 0} aria-label="Mundur satu perintah">◀</button>
            <button type="button" className="btn sm primary" onClick={() => { if (finished) setI(-1); else if (!playing) enter3d(); setPlaying((p) => !p); }} disabled={!run}>
              {playing ? "❚❚ Jeda" : finished ? "↻ Ulang" : "▶ Putar"}
            </button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.min(x + 1, n - 1)); }} disabled={!run || finished} aria-label="Maju satu perintah">▶</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(n - 1); }} disabled={!run} aria-label="Ke akhir">⏭</button>
            <label className="small arena-speed">Kecepatan
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{SPEEDS.map((s, k) => <option key={k} value={k}>{s.l}</option>)}</select>
            </label>
            <button type="button" className="btn sm" style={{ marginLeft: "auto" }} onClick={() => setView(!show3d)}>{show3d ? "Tampilan 2D" : "Tampilan 3D"}</button>
          </div>
          {step && <pre className={`ga-term ${step.code ? "bad" : ""}`} aria-label="Terminal"><code><b>$ {step.cmd}</b>{step.out ? "\n" + step.out : ""}</code></pre>}
          <p className="arena-narr" aria-live="polite">{narr}</p>
          <p className="small wa-legend"><span className="ga-k kerja" /> berubah/baru <span className="ga-k stage" /> di staging <span className="ga-k konflik" /> konflik <span className="ga-k head" /> HEAD</p>
          {failed && use3d && <p className="small muted">Perangkat ini tidak mendukung 3D, jadi ditampilkan versi 2D.</p>}
        </div>

        <div className="arena-panel">
          <div className="arena-tabs" role="tablist" aria-label="Panel pelajaran">
            {([["ringkas", "Ringkasan"], ["repo", "Repo"], ["kode", "Perintah"], ["misi", `Misi (${total})`]] as [Tab, string][]).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`arena-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === "ringkas" && (
            <div className="arena-pane" role="tabpanel">
              {game.intro && <p>{game.intro}</p>}
              {game.parts.length > 0 && <ul className="arena-parts">{game.parts.map(([a, b], k) => <li key={k}><b>{a}</b>: {b}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn primary" onClick={() => { load_(game.main, game.main.code, "Contoh utama", true); setTab("kode"); }}>▶ Putar contoh utama</button>
                {total > 0 && <button type="button" className="btn" onClick={() => openMission(0)}>Mulai misi →</button>}
              </div>
            </div>
          )}
          {tab === "repo" && (
            <div className="arena-pane" role="tabpanel">
              {cur?.repo ? (
                <>
                  <p className="small" style={{ marginTop: 0 }}><b>HEAD:</b> {cur.h ?? `lepas di ${cur.hc ?? "-"}`}{cur.op ? ` · ${cur.op} sedang berjalan` : ""}{cur.stash ? ` · stash ${cur.stash}` : ""}</p>
                  <ul className="ga-list">{(cur.r ?? []).map(([k, nm, h]) => <li key={k + nm}><span className={`ga-tag ${k}`}>{k === "b" ? "cabang" : k === "t" ? "tag" : "remote"}</span> <code>{nm}</code> → <code>{h}</code></li>)}</ul>
                  <ul className="ga-list">{(cur.files ?? []).map(([f, xy]) => <li key={f}><span className={`ga-file ${fileState(xy).area}`}><code>{f}</code></span> <span className="small muted">{fileState(xy).label}</span></li>)}</ul>
                </>
              ) : <p className="small muted">Belum ada repositori Git di folder ini.</p>}
            </div>
          )}
          {tab === "kode" && (
            <div className="arena-pane" role="tabpanel">
              <p className="small muted" style={{ marginTop: 0 }}>{label}</p>
              <ol className="ga-cmds">
                {lines.map((l, k) => l.trim() ? <li key={k} className={step?.ln === k ? "on" : ""}><code>{l}</code></li> : null)}
              </ol>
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
              {M && (
                <div className="arena-mission">
                  <p style={{ marginTop: 0 }}><b>{M.brief}</b></p>
                  <pre className="arena-mcode" aria-label="Perintah"><code>{filled(M)}</code></pre>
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
                      {M.choices.map((c, k) => <button key={k} type="button" role="radio" aria-checked={choice === k} className={`chip-btn wide ${choice === k ? "on" : ""}`} onClick={() => { setChoice(k); setResult(null); }}><code style={{ whiteSpace: "pre" }}>{c}</code></button>)}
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
