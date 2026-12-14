"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { SqlGame, SqlMission, SqlRun, SqlStage } from "@/game/types";
import type { SqlWorld } from "@/game/sqlworld";
import { CAMERA_STEP, Tutorial3D, playStep, type TutStep } from "@/components/Tutorial3D";
import { SPEEDS, prefer3D, readStars, useTheme, writeStars } from "@/game/shared";
import { award, markDone, toast } from "@/lib/progress";
import { CodeEditor } from "@/components/CodeEditor";

type Tab = "ringkas" | "tabel" | "langkah" | "misi";
const PIPE = [["from", "FROM"], ["where", "WHERE"], ["group", "GROUP BY"], ["having", "HAVING"], ["select", "SELECT"], ["order", "ORDER BY"], ["limit", "LIMIT"]] as const;
const PIPE_OF: Record<string, string> = { join: "from", agg: "select", distinct: "select" };

function Table({ st, cap }: { st: SqlStage | null; cap?: string }) {
  if (!st || !st.cols.length) return <p className="small muted" style={{ margin: 0 }}>{st?.note ?? "Belum ada tabel."}</p>;
  const drop = new Set(st.drop ?? []);
  const hl = new Set(st.hl ?? []);
  return (
    <div className="sqa-tw">
      <table className="sqa-t">
        {cap && <caption>{cap}</caption>}
        <thead><tr>{st.cols.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {st.rows.map((r) => (
            <tr key={r.id} className={hl.has(r.id) ? "hl" : r.g != null && (st.k === "group" || st.k === "agg" || st.k === "having") ? `g${r.g % 8}` : ""}>
              {r.v.map((v, i) => <td key={i} className={v === "NULL" ? "null" : ""}>{v}</td>)}
            </tr>
          ))}
          {!st.rows.length && <tr><td colSpan={st.cols.length} className="muted">(tidak ada baris)</td></tr>}
        </tbody>
      </table>
      {st.more > 0 && <p className="small muted" style={{ margin: "4px 0 0" }}>+{st.more} baris lagi tidak ditampilkan.</p>}
      {drop.size > 0 && <p className="small muted" style={{ margin: "4px 0 0" }}>{drop.size} baris dibuang pada tahap ini.</p>}
    </div>
  );
}

export function SqlArena({ game, lid, track, title, nextHref, nextTitle }: { game: SqlGame; lid: string; track: string; title: string; nextHref?: string; nextTitle?: string }) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const world = useRef<SqlWorld | null>(null);
  const [vis, setVis] = useState(false);
  const [want, setWant] = useState(false);
  const [use3d, setUse3d] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("rk-game-auto") === "1") setWant(true); } catch {} }, []);
  const enter3d = useCallback(() => { setWant(true); try { localStorage.setItem("rk-game-auto", "1"); } catch {} }, []);

  const [run, setRun] = useState<SqlRun | null>(game.main);
  const [code, setCode] = useState(game.main.code);
  const [label, setLabel] = useState("Contoh utama");
  const [base, setBase] = useState(game.main.code);
  const [draft, setDraft] = useState(game.main.code);
  const [busy, setBusy] = useState(false);
  const [edMsg, setEdMsg] = useState<string | null>(null);
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [tab, setTab] = useState<Tab>("ringkas");
  const steps = run?.s ?? [];
  const st: SqlStage | null = i >= 0 ? steps[i] ?? null : null;
  const prev: SqlStage | null = i > 0 ? steps[i - 1] : null;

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

  // ukuran panggung tetap selama satu run: kolom dan baris terbanyak
  const dims = useMemo(() => {
    let c = 1, r = 1;
    for (const s of steps) { c = Math.max(c, s.cols.length); r = Math.max(r, s.rows.length); }
    return [c, r] as const;
  }, [steps]);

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
    let w: SqlWorld | null = null;
    import("@/game/sqlworld").then((m) => {
      if (!alive || !cv.current) return;
      if (!m.webglOk()) { setFailed(true); return; }
      try { w = new m.SqlWorld(cv.current, theme); world.current = w; w.start(); setReady(true); } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { alive = false; setReady(false); world.current = null; w?.dispose(); };
  }, [vis, want, use3d, theme]);

  useEffect(() => { if (ready) world.current?.layout(dims[0], dims[1]); }, [ready, dims]);
  useEffect(() => { if (ready) world.current?.show(st, prev); }, [ready, st, prev]);

  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), i < 0 ? 300 : SPEEDS[speed].ms * 1.5);
    return () => clearTimeout(t);
  }, [playing, i, steps.length, speed]);

  const load_ = useCallback((r: SqlRun, c: string, lbl: string, autoplay: boolean) => {
    if (autoplay) enter3d();
    setRun(r); setCode(c); setBase(c); setDraft(c); setEdMsg(null); setLabel(lbl); setI(-1); setPlaying(autoplay);
  }, [enter3d]);

  /** Jalankan query di editor dengan SQLite di browser, lalu putar tahapnya di gudang 3D. */
  async function runDraft() {
    if (busy) return;
    if (draft === code && run) { setI(-1); setPlaying(true); enter3d(); return; }
    setBusy(true); setEdMsg("Menyiapkan SQLite…");
    try {
      const { tracePy } = await import("@/game/pytrace");
      const r = await tracePy<SqlRun>(draft, (s) => setEdMsg(s), { mod: "sql", db: game.db });
      enter3d();
      setRun(r); setCode(draft); setLabel("Query-mu"); setI(-1); setPlaying(true);
      setEdMsg(r.err ? `Query error: ${r.err[1]}.` : `Query-mu sedang diputar. Hasilnya ${r.n ?? 0} baris, lihat di tab Tabel.`);
    } catch (e) { setEdMsg(e instanceof Error ? e.message : "Query tidak bisa dijalankan."); }
    finally { setBusy(false); }
  }

  const finished = steps.length > 0 && i >= steps.length - 1;
  const M: SqlMission | undefined = game.missions[mi];
  const total = game.missions.length;
  const doneCount = game.missions.filter((_, k) => (stars[k] ?? 0) > 0).length;
  const starSum = game.missions.reduce((a, _, k) => a + (stars[k] ?? 0), 0);

  function filled(m: SqlMission) {
    if (m.type !== "isi") return m.code;
    let c = m.code;
    for (const [n] of m.blanks) c = c.replaceAll(`{${n}}`, pick[n] ?? `▢${n}`);
    return c;
  }

  function finishMission(ok: boolean, msg: string) {
    setResult({ ok, msg });
    if (!ok) { setTries((t) => ({ ...t, [mi]: (t[mi] ?? 0) + 1 })); return; }
    const wrong = tries[mi] ?? 0;
    const n = wrong === 0 ? 3 : wrong === 1 ? 2 : 1;
    if (writeStars(lid, mi, n)) { award(`game:${lid}:${mi}`, 5 * n); toast(`${"★".repeat(n)} Misi selesai · +${5 * n} XP`); }
    const all = readStars(lid);
    if (game.missions.every((_, k) => (all[k] ?? 0) > 0) && markDone(lid, track)) toast("+10 XP · Semua misi selesai, sub materi tuntas");
  }

  function runMission() {
    if (!M) return;
    if (M.type === "isi") {
      if (M.blanks.some(([n]) => pick[n] === undefined)) return;
      const r = M.runs[M.blanks.map(([n]) => pick[n]).join("|")];
      load_(r, filled(M), `Misi ${mi + 1}`, true);
      finishMission(!!r.ok, r.err ? `Query error: ${r.err[1]}.` : r.ok ? `Hasilnya sesuai target (${r.n} baris).` : `Hasilmu ${r.n ?? 0} baris, target ${M.goal.n} baris dengan isi yang berbeda. Bandingkan di tab Tabel.`);
    } else {
      if (choice == null) return;
      load_(M.run, M.code, `Misi ${mi + 1}`, true);
      const ok = choice === M.a;
      finishMission(ok, ok ? "Tebakanmu benar. Putar tahapnya untuk melihat kenapa." : "Belum tepat. Putar tahapnya dan perhatikan baris yang lolos dan dibuang.");
    }
  }

  function openMission(k: number) {
    setMi(k); setPick({}); setChoice(null); setResult(null); setTab("misi");
    setRun(null); setCode(game.missions[k].code); setBase(game.missions[k].code); setDraft(game.missions[k].code); setEdMsg(null); setLabel(`Misi ${k + 1}`); setI(-1); setPlaying(false);
  }

  const narr = st ? st.note : run ? "Tekan Putar untuk menjalankan query tahap demi tahap." : "Pilih isian lalu tekan Jalankan.";
  const pipeOn = st ? PIPE_OF[st.k] ?? st.k : "";
  const show3d = use3d && !failed;
  function setView(v3: boolean) { try { localStorage.setItem("rk-game-view", v3 ? "3d" : "2d"); } catch {} setUse3d(v3); setFailed(false); }

  const tutSteps: TutStep[] = [
    { t: "Apa yang ada di ruangan ini", body: <p>Setiap baris tabel menjadi ubin di lantai gudang. Papan di belakang menyala sesuai <b>urutan eksekusi</b> query: FROM dulu, lalu WHERE, GROUP BY, HAVING, SELECT, ORDER BY, dan LIMIT. Baris yang tersaring jatuh ke bak <b>Dibuang</b>, baris satu kelompok diberi warna yang sama lalu dilebur menjadi satu baris ringkasan. Database contohnya adalah Toko Nusantara.</p> },
    CAMERA_STEP,
    playStep("baris"),
    { t: "Coba ubah query-nya", body: <p>Buka tab <b>Query</b>. Query-nya bisa kamu ubah seperti di VS Code. Tekan <b>Jalankan</b> (Ctrl+Enter), lalu lihat baris-baris di gudang ikut bergerak sesuai query-mu. Tombol <b>Asli</b> mengembalikan contoh semula.</p> },
  ];
  return (
    <div className="arena" ref={box}>
      <div className="arena-top">
        <div>
          <span className="eyebrow">Main &amp; pahami · {title}</span>
          <p className="small muted" style={{ margin: 0 }}>{label ? `${label} · ` : ""}{steps.length ? `tahap ${Math.max(i + 1, 0)} dari ${steps.length}` : "belum dijalankan"}</p>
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
          <ol className="sqa-pipe" aria-label="Urutan eksekusi query">
            {PIPE.map(([k, l]) => <li key={k} className={pipeOn === k ? "on" : ""} aria-current={pipeOn === k ? "step" : undefined}>{l}</li>)}
          </ol>
          {show3d ? (
            <div className="arena-canvas">
              <canvas ref={cv} aria-label={`Gudang tabel 3D: ${narr}`} role="img" />
              {!want ? (
                <div className="arena-poster">
                  <svg viewBox="0 0 240 150" aria-hidden="true" className="arena-poster-art">
                    <path d="M120 20 230 75 120 130 10 75Z" fill="var(--bg-2)" stroke="var(--edge)" strokeWidth="2" />
                    {[0, 1, 2, 3].map((k) => <path key={k} d={`M${70 + k * 12} ${62 + k * 9}l70 35-10 5-70-35z`} fill={k === 0 ? "var(--yellow)" : k === 2 ? "#f7c0b5" : "var(--surface)"} stroke="var(--edge)" strokeWidth="1.5" />)}
                    <path d="M176 62l22 11-22 11-22-11z M176 84v10l-22-11V73z M176 84v10l22-11V73z" fill="#9a948a" stroke="var(--edge)" strokeWidth="1.5" />
                  </svg>
                  <button type="button" className="btn primary" onClick={enter3d}>▶ Masuk gudang 3D</button>
                  <p className="small muted" style={{ margin: 0 }}>Sekitar 600 KB, dimuat sekali lalu tersimpan.</p>
                </div>
              ) : !ready && <p className="arena-loading">Menyiapkan gudang 3D…</p>}
              {want && <div className="arena-cam" role="group" aria-label="Kamera">
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(-Math.PI / 8)} aria-label="Putar kamera ke kiri">⟲</button>
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(Math.PI / 8)} aria-label="Putar kamera ke kanan">⟳</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1.2)} aria-label="Perbesar">＋</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1 / 1.2)} aria-label="Perkecil">－</button>
                <button type="button" className="btn sm" onClick={() => world.current?.resetView()}>Pusat</button>
                <Tutorial3D id="sql" world="Gudang SQL" steps={tutSteps} auto={ready} />
              </div>}
            </div>
          ) : (
            <div className="arena-2d sqa-2d" aria-label="Panggung 2D"><Table st={st} cap={st ? st.t || "Hasil" : undefined} /></div>
          )}
          <div className="arena-bar">
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(-1); }} disabled={!run} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.max(x - 1, -1)); }} disabled={!run || i < 0} aria-label="Mundur satu tahap">◀</button>
            <button type="button" className="btn sm primary" onClick={() => { if (finished) setI(-1); else if (!playing) enter3d(); setPlaying((p) => !p); }} disabled={!run}>
              {playing ? "❚❚ Jeda" : finished ? "↻ Ulang" : "▶ Putar"}
            </button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.min(x + 1, steps.length - 1)); }} disabled={!run || finished} aria-label="Maju satu tahap">▶</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(steps.length - 1); }} disabled={!run} aria-label="Ke akhir">⏭</button>
            <label className="small arena-speed">Kecepatan
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{SPEEDS.map((s, k) => <option key={k} value={k}>{s.l}</option>)}</select>
            </label>
            <button type="button" className="btn sm" style={{ marginLeft: "auto" }} onClick={() => setView(!show3d)}>{show3d ? "Tampilan 2D" : "Tampilan 3D"}</button>
          </div>
          <p className="arena-narr" aria-live="polite">{narr}</p>
          {failed && use3d && <p className="small muted">Perangkat ini tidak mendukung 3D, jadi ditampilkan versi 2D.</p>}
        </div>

        <div className="arena-panel">
          <div className="arena-tabs" role="tablist" aria-label="Panel pelajaran">
            {([["ringkas", "Ringkasan"], ["tabel", "Tabel"], ["langkah", "Query"], ["misi", `Misi (${total})`]] as [Tab, string][]).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`arena-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === "ringkas" && (
            <div className="arena-pane" role="tabpanel">
              {game.intro && <p>{game.intro}</p>}
              {game.parts.length > 0 && <ul className="arena-parts">{game.parts.map(([a, b], k) => <li key={k}><b>{a}</b>: {b}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn primary" onClick={() => { load_(game.main, game.main.code, "Contoh utama", true); setTab("langkah"); }}>▶ Putar contoh utama</button>
                {total > 0 && <button type="button" className="btn" onClick={() => openMission(0)}>Mulai misi →</button>}
              </div>
              <p className="small muted" style={{ marginBottom: 0 }}>Ingin mencoba sendiri? Buka tab Query, ubah query-nya di editor, lalu tekan Jalankan.</p>
            </div>
          )}
          {tab === "tabel" && (
            <div className="arena-pane" role="tabpanel">
              <Table st={st} cap={st ? `Tahap ${i + 1}: ${st.t || "Hasil"}` : undefined} />
              {M?.type === "isi" && label.startsWith("Misi") && M.goal.cols && (
                <details><summary className="small">Lihat tabel target misi</summary><Table st={{ k: "result", ln: 0, note: "", t: "Target", cols: M.goal.cols, rows: (M.goal.rows ?? []).map((v, k) => ({ id: `t${k}`, v })), more: Math.max(0, (M.goal.n ?? 0) - (M.goal.rows?.length ?? 0)) }} cap="Target" /></details>
              )}
            </div>
          )}
          {tab === "langkah" && (
            <div className="arena-pane" role="tabpanel">
              <p className="small muted" style={{ marginTop: 0 }}>{label || "Belum ada query"} · baris yang menyala sedang diproses. Ubah query-nya lalu tekan <b>Jalankan</b> (Ctrl+Enter) untuk mencoba sendiri.</p>
              <CodeEditor value={draft} onChange={setDraft} lang="sql" ariaLabel={`Query ${label}`} line={draft === code ? st?.ln ?? null : null}
                dirty={draft !== base} busy={busy} onRun={runDraft} onReset={() => { setDraft(base); setEdMsg(null); }}
                runLabel={draft === code ? "▶ Putar" : "▶ Jalankan"} note={busy ? edMsg ?? undefined : undefined} />
              {edMsg && !busy && <p className="small" role="status" style={{ margin: "8px 0" }}>{edMsg}</p>}
              {steps.length > 0 && (
                <ol className="sqa-steps">
                  {steps.map((s, k) => <li key={k}><button type="button" className={`chip-btn wide ${k === i ? "on" : ""}`} onClick={() => { setPlaying(false); setI(k); }}>{k + 1}. {s.note}</button></li>)}
                </ol>
              )}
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
                  <pre className="arena-mcode"><code>{filled(M)}</code></pre>
                  {M.type === "isi" ? (
                    <div className="arena-blanks">
                      {M.blanks.map(([n, opts]) => (
                        <div key={n} className="arena-blank" role="radiogroup" aria-label={`Isian ${n}`}>
                          <span className="small"><b>▢{n}</b></span>
                          {opts.map((o) => <button key={o} type="button" role="radio" aria-checked={pick[n] === o} className={`chip-btn ${pick[n] === o ? "on" : ""}`} onClick={() => { setPick((p) => ({ ...p, [n]: o })); setResult(null); }}><code>{o}</code></button>)}
                        </div>
                      ))}
                      {M.goal.n != null && <p className="small" style={{ margin: 0 }}>Target: {M.goal.n} baris{M.goal.cols ? ` dengan kolom ${M.goal.cols.join(", ")}` : ""}.</p>}
                    </div>
                  ) : (
                    <div className="arena-blanks" role="radiogroup" aria-label="Pilihan jawaban">
                      {M.choices.map((c, k) => <button key={k} type="button" role="radio" aria-checked={choice === k} className={`chip-btn wide ${choice === k ? "on" : ""}`} onClick={() => { setChoice(k); setResult(null); }}><code>{c}</code></button>)}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    <button type="button" className="btn primary" onClick={runMission} disabled={M.type === "isi" ? M.blanks.some(([n]) => pick[n] === undefined) : choice == null}>{M.type === "isi" ? "▶ Jalankan" : "Kunci jawaban"}</button>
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
