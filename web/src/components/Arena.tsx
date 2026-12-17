"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { GameData, Mission, Run, Step, Stations, Val } from "@/game/types";
import { isNative, PROF, prof } from "@/game/langs";
import { mergeStations, stationsFor } from "@/game/types";
import { fmt, frac, pickBoard, range } from "@/game/board";
import { narrate, tipe } from "@/game/narrate";
import { award, markDone, toast } from "@/lib/progress";
import type { World } from "@/game/world";
import { SPEEDS, prefer3D, readStars, useTheme, writeStars } from "@/game/shared";
import { CodeEditor, type EdLang } from "@/components/CodeEditor";
import dynamic from "next/dynamic";
import { CAMERA_STEP, Tutorial3D, playStep, type TutStep } from "@/components/Tutorial3D";

const MemViz = dynamic(() => import("@/components/MemViz"), { ssr: false });

type Tab = "ringkas" | "komponen" | "langkah" | "misi";


export function Arena({ game, lid, track, title, nextHref, nextTitle }: { game: GameData; lid: string; track: string; title: string; nextHref?: string; nextTitle?: string }) {
  const theme = useTheme();
  const js = game.lang === "js" || game.lang === "ts";
  const kt = game.lang === "kotlin";
  const java = game.lang === "java" || kt; // Kotlin memakai pelacak JVM yang sama
  const nat = isNative(game.lang) ? game.lang : null; // C, C++, Go, Rust, Ruby, PHP: direkam saat build
  const cee = js || java || !!nat; // true/false huruf kecil, keluaran di konsol
  const lang = nat ?? (js ? "js" : kt ? "kotlin" : java ? "java" : "py");
  const kind = nat ?? (js ? "js" : kt ? "kotlin" : java ? "java" : game.lang === "dsa" ? "dsa" : game.lang === "data" ? "data" : "py");
  const slang = kind === "dsa" || kind === "data" ? kind : lang;
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const [near, setNear] = useState(false);
  // three.js hanya diunduh setelah pelajar memilih masuk dunia 3D (sekali pilih, diingat di perangkat ini)
  const [want, setWant] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("rk-game-auto") === "1") setWant(true); } catch {} }, []);
  const enter3d = useCallback(() => { setWant(true); try { localStorage.setItem("rk-game-auto", "1"); } catch {} }, []);
  const [use3d, setUse3d] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [mem, setMem] = useState(false);

  const baseStations: Stations = useMemo(
    () => {
      const s = mergeStations(stationsFor(game.main?.code ?? "", slang), ...game.missions.map((m) => stationsFor(m.code, slang)));
      // stasiun untuk konsep yang belum diajarkan di pelajaran ini tidak ditampilkan
      const lv = game.lv ?? {};
      (Object.keys(lv) as (keyof Stations)[]).forEach((k) => { if (!lv[k]) s[k] = false; });
      return s;
    },
    [game, slang],
  );

  // stasiun tambahan yang dibutuhkan kode hasil editan pelajar
  const [liveSt, setLiveSt] = useState<Stations | null>(null);
  const stations: Stations = useMemo(() => (liveSt ? mergeStations(baseStations, liveSt) : baseStations), [baseStations, liveSt]);

  // apa yang sedang diputar: contoh utama atau salah satu misi
  const [run, setRun] = useState<Run | null>(game.main ?? null);
  const [code, setCode] = useState(game.main?.code ?? "");
  // editor: base = kode asli yang sedang dibuka, draft = isi editor
  const [base, setBase] = useState(game.main?.code ?? "");
  const [draft, setDraft] = useState(game.main?.code ?? "");
  const [busy, setBusy] = useState(false);
  const [edMsg, setEdMsg] = useState<string | null>(null);
  const [synLn, setSynLn] = useState<number | null>(null);
  const canTrace = lang === "py" || js;
  const apiRef = useRef<unknown>(game.api);
  const tutSteps: TutStep[] = [
    { t: "Apa yang ada di ruangan ini", body: <>{js
                ? <p>Di <b>{prof("js", track).title}</b> ini, robot koki <b>Jeka</b> menjalankan programmu baris demi baris. Setiap variabel menjadi kotak di rak <b>Memori</b>, dan setiap <code>console.log</code> muncul di <b>Konsol</b>.{stations.loop ? <> Kode asinkron punya <b>dapur event loop</b>: call stack, Web API, antrean macrotask, dan antrean microtask.</> : null}</p>
                : kt ? <p>Di <b>{prof("kotlin", track).title}</b> ini, robot <b>Kodi</b> menjalankan programmu baris demi baris, persis seperti yang direkam debugger. Setiap <code>val</code> dan <code>var</code> menjadi kotak di rak <b>Memori</b>{stations.board ? <>, list angka tampil sebagai batang di <b>papan list</b></> : null}{stations.machine ? <>, fungsi yang dipanggil menyalakan <b>mesin merah</b></> : null}, dan setiap <code>println</code> muncul di <b>Konsol</b>.</p>
                : java ? <p>Di <b>pabrik JVM</b> ini, robot <b>Kodi</b> menjalankan programmu baris demi baris, persis seperti yang direkam debugger Java. Setiap variabel menjadi kotak di rak <b>Memori</b>{stations.board ? <>, array angka tampil sebagai batang di <b>papan array</b></> : null}{stations.machine ? <>, method yang dipanggil menyalakan <b>mesin oranye</b></> : null}, dan setiap <code>System.out.println</code> muncul di <b>Konsol</b>.</p>
                : nat ? <p>Di <b>{prof(nat, track).title}</b> ini, robot <b>Kodi</b> menjalankan programmu baris demi baris, {nat === "pseudo" ? <>persis seperti trace table yang biasa kamu isi dengan tangan</> : <>persis seperti yang direkam {nat === "ruby" || nat === "php" || nat === "r" ? "pelacak" : "debugger"} saat program sungguhan dijalankan</>}. Setiap variabel menjadi kotak di rak <b>Memori</b>{stations.board ? <>, deret angka tampil sebagai batang di <b>{PROF[nat].board.toLowerCase()}</b></> : null}{stations.machine ? <>, fungsi yang dipanggil menyalakan <b>mesin</b> di tengah ruangan</> : null}, dan setiap <code>{PROF[nat].print}</code> muncul di <b>Terminal</b>.</p>
                : <p>Di dunia ini, robot <b>Kodi</b> menjalankan programmu baris demi baris. Setiap variabel menjadi kotak di rak <b>Memori</b>, dan setiap <code>print</code> muncul di <b>Layar</b>.</p>}<p>Buka tab <b>Komponen</b> kapan saja untuk melihat arti setiap benda.</p></> },
    CAMERA_STEP,
    playStep(),
    { t: "Coba ubah kodenya", body: canTrace
      ? <p>Buka tab <b>Langkah</b>. Kodenya bisa kamu ubah seperti di VS Code. Tekan <b>Jalankan</b> (Ctrl+Enter) dan robot akan mengikuti kodemu. Kalau ada yang salah, baris yang bermasalah diberi warna merah. Tombol <b>Asli</b> mengembalikan contoh semula.</p>
      : <p>Buka tab <b>Langkah</b>. Kodenya bisa kamu ubah untuk bereksperimen, dan tombol <b>Asli</b> mengembalikan contoh semula. Rekaman 3D tetap memakai contoh aslinya, jadi jalankan versimu sendiri di laptop.</p> },
  ];
  const edLang: EdLang = nat ?? (game.lang === "ts" ? "ts" : js ? "js" : kt ? "kotlin" : java ? "java" : "python");
  const [label, setLabel] = useState(game.main ? "Contoh utama" : "");
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<Tab>("ringkas");
  const steps = run?.s ?? [];
  const step: Step | null = i >= 0 ? steps[i] ?? null : null;
  const prev: Step | null = i > 0 ? steps[i - 1] : null;
  const boardName = useRef<string | undefined>(undefined);
  const board = stations.board ? pickBoard(step, prev, boardName.current) : null;
  boardName.current = board?.name;

  // misi
  const [mi, setMi] = useState(0);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState<number | null>(null);
  const [tries, setTries] = useState<Record<number, number>>({});
  const [result, setResult] = useState<null | { ok: boolean; run: Run; msg: string }>(null);
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => {
    const f = () => setStars(readStars(lid));
    f();
    window.addEventListener("rk-lms", f);
    return () => window.removeEventListener("rk-lms", f);
  }, [lid]);

  /* ---------- muat dunia 3D saat mendekati layar ---------- */
  useEffect(() => {
    setUse3d(prefer3D());
    const el = box.current;
    if (!el) return;
    // three.js (±590 KB) baru diunduh saat panggung benar-benar terlihat dan browser sedang senggang,
    // jadi tidak membebani muatan awal halaman.
    let idle = 0;
    const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const io = new IntersectionObserver((es) => {
      const vis = es.some((x) => x.isIntersecting);
      if (vis && !idle) idle = ric ? ric(() => setNear(true), { timeout: 1500 }) : window.setTimeout(() => setNear(true), 200);
      if (world.current) { if (vis) world.current.start(); else world.current.stop(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !want || !use3d || !cv.current) return;
    let alive = true;
    let w: World | null = null;
    import("@/game/world").then((m) => {
      if (!alive || !cv.current) return;
      if (!m.webglOk()) { setFailed(true); return; }
      try {
        w = new m.World(cv.current, theme, kind, track);
        w.setStations(baseStations);
        world.current = w;
        w.start();
        setReady(true);
      } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { alive = false; setReady(false); world.current = null; w?.dispose(); };
  }, [near, want, use3d, theme, baseStations, kind]);

  useEffect(() => { if (ready) world.current?.setStations(stations); }, [ready, stations]);

  useEffect(() => { if (ready) world.current?.show(step, prev); }, [ready, step, prev]);

  /* ---------- pemutar langkah ---------- */
  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), i < 0 ? 250 : SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, i, steps.length, speed]);

  const load_ = useCallback((r: Run, c: string, lbl: string, autoplay: boolean) => {
    if (autoplay) enter3d();
    if (lbl === "Contoh utama") apiRef.current = game.api;
    setRun(r); setCode(c); setBase(c); setDraft(c); setEdMsg(null); setLabel(lbl); setI(-1); setPlaying(autoplay);
  }, [enter3d, game.api]);

  /** Jalankan isi editor: rekam ulang di browser (Python), lalu robot 3D mengikuti kode pelajar. */
  async function runDraft() {
    if (busy) return;
    if (draft === code && run) { setTab("langkah"); setI(-1); setPlaying(true); enter3d(); return; }
    if (!canTrace) { setEdMsg("Kode bahasa ini direkam saat situs dibangun, jadi editanmu belum bisa diputar di 3D. Yang diputar tetap kode aslinya."); return; }
    setBusy(true); setSynLn(null); setEdMsg(js ? "Menyiapkan mesin JavaScript…" : "Menyiapkan Python…");
    try {
      const r = js
        ? await (await import("@/game/jstrace")).traceJs(draft, game.lang === "ts" ? "ts" : "js", apiRef.current, (st) => setEdMsg(st))
        : await (await import("@/game/pytrace")).tracePy(draft, (st) => setEdMsg(st));
      setLiveSt(stationsFor(draft, slang));
      enter3d();
      setRun(r); setCode(draft); setLabel("Kodemu"); setI(-1); setPlaying(true);
      setEdMsg(r.err ? `Program berhenti dengan ${r.err[0]}: ${r.err[1]}. Putar langkahnya untuk melihat di baris mana.` : r.cut ? "Langkahnya sangat banyak, jadi hanya 400 langkah pertama yang diputar." : "Kodemu sedang diputar di dunia 3D.");
    } catch (e) {
      setEdMsg(e instanceof Error ? e.message : "Kode tidak bisa dijalankan.");
      setSynLn((e as { ln?: number | null })?.ln ?? null);
    } finally { setBusy(false); }
  }

  const finished = steps.length > 0 && i >= steps.length - 1;
  /* ---------- misi ---------- */
  const M: Mission | undefined = game.missions[mi];
  const total = game.missions.length;
  const doneCount = game.missions.filter((_, k) => (stars[k] ?? 0) > 0).length;
  const starSum = game.missions.reduce((a, _, k) => a + (stars[k] ?? 0), 0);

  function filled(m: Mission) {
    if (m.type !== "isi") return m.code;
    let c = m.code;
    for (const [n] of m.blanks) c = c.replaceAll(`{${n}}`, pick[n] ?? `▢${n}`);
    return c;
  }

  function finishMission(ok: boolean, r: Run, msg: string) {
    setResult({ ok, run: r, msg });
    if (!ok) { setTries((t) => ({ ...t, [mi]: (t[mi] ?? 0) + 1 })); return; }
    const wrong = tries[mi] ?? 0;
    const n = wrong === 0 ? 3 : wrong === 1 ? 2 : 1;
    if (writeStars(lid, mi, n)) {
      award(`game:${lid}:${mi}`, 5 * n);
      toast(`${"★".repeat(n)} Misi selesai · +${5 * n} XP`);
    }
    const all = readStars(lid);
    if (game.missions.every((_, k) => (all[k] ?? 0) > 0) && markDone(lid, track)) toast("+10 XP · Semua misi selesai, sub materi tuntas");
  }

  function runMission() {
    if (!M) return;
    if (M.type === "isi") {
      if (M.blanks.some(([n]) => pick[n] === undefined)) return;
      const key = M.blanks.map(([n]) => pick[n]).join("|");
      const r = M.runs[key];
      load_(r, filled(M), `Misi ${mi + 1}`, true);
      const msg = r.err ? `Program berhenti dengan ${r.err[0]}.` : r.ok ? "Hasilnya sesuai target." : M.goal.out != null
        ? `Keluaran belum sesuai. Target: ${JSON.stringify(M.goal.out)}, hasilmu: ${JSON.stringify(r.o.replace(/\n$/, ""))}.`
        : `Isi kotak belum sesuai target (${Object.entries(M.goal.vars ?? {}).map(([k, v]) => `${k} = ${v}`).join(", ")}).`;
      finishMission(!!r.ok, r, msg);
    } else {
      if (choice == null) return;
      load_(M.run, M.code, `Misi ${mi + 1}`, true);
      const ok = choice === M.a;
      finishMission(ok, M.run, ok ? "Tebakanmu benar. Lihat bagaimana komputer sampai ke jawaban itu." : "Belum tepat. Putar langkahnya dan perhatikan setiap kotak berubah.");
    }
  }

  function openMission(k: number) {
    apiRef.current = game.missions[k]?.api ?? game.api;
    setMi(k); setPick({}); setChoice(null); setResult(null);
    const m = game.missions[k];
    setTab("misi");
    setRun(null); setCode(m.code); setBase(m.code); setDraft(m.code); setEdMsg(null); setLabel(`Misi ${k + 1}`); setI(-1); setPlaying(false);
  }

  /* ---------- tampilan ---------- */
  const narr = step ? narrate(step, prev ?? undefined, code, lang) : run ? "Tekan Putar untuk menjalankan program langkah demi langkah." : "Pilih isian lalu tekan Jalankan.";
  const vars2d: [string, Val][] = step ? Object.entries(step.g).filter(([, v]) => v[1] !== "function") : [];
  const tables2d = kind === "data" && step ? Object.entries({ ...step.g, ...(step.l ?? {}) }).filter(([, v]) => v[2]?.df) : [];
  const tableNow = tables2d.find(([k, v]) => JSON.stringify(prev?.g[k] ?? prev?.l?.[k]) !== JSON.stringify(v)) ?? tables2d[tables2d.length - 1];
  const locals2d: [string, Val][] = step?.fn ? Object.entries(step.l ?? {}) : [];

  function setView(v3: boolean) {
    try { localStorage.setItem("rk-game-view", v3 ? "3d" : "2d"); } catch {}
    setUse3d(v3);
    setFailed(false);
  }

  const show3d = use3d && !failed;

  return (
    <div className="arena" ref={box}>
      <div className="arena-top">
        <div>
          <span className="eyebrow">Main &amp; pahami · {title}</span>
          <p className="small muted" style={{ margin: 0 }}>{label ? `${label} · ` : ""}{steps.length ? `langkah ${Math.max(i + 1, 0)} dari ${steps.length}` : "belum dijalankan"}</p>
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
              <canvas ref={cv} aria-label={`Dunia 3D: ${narr}`} role="img" />
              {!want ? (
                <div className="arena-poster">
                  <svg viewBox="0 0 240 150" aria-hidden="true" className="arena-poster-art">
                    <path d="M120 20 230 75 120 130 10 75Z" fill="var(--bg-2)" stroke="var(--edge)" strokeWidth="2" />
                    <path d="M70 52l22 11-22 11-22-11z M70 74v12l-22-11V63z M70 74v12l22-11V63z" fill="var(--blue)" stroke="var(--edge)" strokeWidth="1.5" />
                    <path d="M150 50v34l36-18V32z" fill="#1d1d1d" stroke="var(--edge)" strokeWidth="2" />
                    <path d="M112 96l14 7-14 7-14-7z M112 103v10l-14-7v-10z M112 103v10l14-7v-10z" fill="var(--yellow)" stroke="var(--edge)" strokeWidth="1.5" />
                    <circle cx="112" cy="88" r="6" fill="#fff" stroke="var(--edge)" strokeWidth="1.5" />
                  </svg>
                  <button type="button" className="btn primary" onClick={enter3d}>{kind === "dsa" ? "▶ Masuk lab algoritma 3D" : kind === "data" ? "▶ Masuk gudang data 3D" : kt ? "▶ Masuk bengkel Kotlin 3D" : java ? "▶ Masuk pabrik JVM 3D" : "▶ Masuk dunia 3D"}</button>
                  <p className="small muted" style={{ margin: 0 }}>Sekitar 600 KB, dimuat sekali lalu tersimpan.</p>
                </div>
              ) : !ready && <p className="arena-loading">Menyiapkan dunia 3D…</p>}
              {want && <div className="arena-cam" role="group" aria-label="Kamera">
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(-Math.PI / 8)} aria-label="Putar kamera ke kiri">⟲</button>
                <button type="button" className="btn sm" onClick={() => world.current?.rotateBy(Math.PI / 8)} aria-label="Putar kamera ke kanan">⟳</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1.2)} aria-label="Perbesar">＋</button>
                <button type="button" className="btn sm" onClick={() => world.current?.zoomBy(1 / 1.2)} aria-label="Perkecil">－</button>
                <button type="button" className="btn sm" onClick={() => world.current?.resetView()}>Pusat</button>
                <Tutorial3D id={kind} world={prof(kind, track).title} steps={tutSteps} auto={ready} />
              </div>}
            </div>
          ) : (
            <div className="arena-2d" aria-label="Panggung 2D">
              <div className="a2-st">
                <b className="a2-h">Memori</b>
                <div className="a2-crates">
                  {vars2d.length ? vars2d.map(([k, v]) => <span key={k} className={`a2-crate t-${v[1]}`} title={tipe(v[1], lang)}><small>{k}</small><code>{v[0]}</code></span>) : <span className="muted small">kosong</span>}
                </div>
              </div>
              {stations.machine && (
                <div className={`a2-st ${step?.fn ? "on" : ""}`}>
                  <b className="a2-h">Fungsi {step?.fn ? (step.fn.includes(" ") ? step.fn : `${step.fn}()`) : ""}</b>
                  <div className="a2-crates">{locals2d.map(([k, v]) => <span key={k} className={`a2-crate t-${v[1]}`}><small>{k}</small><code>{v[0]}</code></span>)}
                    {step?.k === "leave" && <span className="a2-crate t-ret"><small>kembali</small><code>{step.ret?.[0]}</code></span>}</div>
                </div>
              )}
              {stations.gate && (
                <div className="a2-st">
                  <b className="a2-h">Gerbang</b>
                  {step?.cond != null ? <p className="small" style={{ margin: 0 }}><code>{step.cond}</code> → <b className={step.c ? "a2-t" : "a2-f"}>{nat && PROF[nat].up ? (step.c ? "TRUE" : "FALSE") : cee ? String(!!step.c) : step.c ? "True" : "False"}</b></p> : <span className="muted small">menunggu kondisi</span>}
                </div>
              )}
              {stations.belt && (
                <div className="a2-st">
                  <b className="a2-h">Perulangan</b>
                  <span className="small">{step && (step.k === "for" || step.k === "while") ? (step.it ? `putaran ke-${step.it}` : "selesai") : "–"}</span>
                </div>
              )}
              {stations.loop && (
                <div className="a2-st a2-loop">
                  <b className="a2-h">Event loop{step?.q ? ` · ${step.q.t} ms` : ""}</b>
                  <div className="a2-q"><small>Call stack</small>{(step?.q?.st ?? []).slice().reverse().map((x, k) => <span key={k} className="a2-chip st">{x}</span>)}</div>
                  <div className="a2-q"><small>Web API</small>{(step?.q?.api ?? []).map(([a, ms], k) => <span key={k} className="a2-chip">{a.split(" · ")[0]} · {ms == null ? "menunggu" : `${ms} ms lagi`}</span>)}</div>
                  <div className="a2-q"><small>Macrotask</small>{(step?.q?.mac ?? []).map((a, k) => <span key={k} className="a2-chip">{a.split(" · ")[0]}</span>)}</div>
                  <div className="a2-q"><small>Microtask</small>{(step?.q?.mic ?? []).map((a, k) => <span key={k} className="a2-chip mic">{a}</span>)}</div>
                </div>
              )}
              {stations.board && (
                <div className="a2-st a2-board">
                  <b className="a2-h">Papan data{board ? ` · ${board.name}` : ""}</b>
                  {board ? (() => {
                    const rg = range(board.vals);
                    return (
                      <ol className="a2-bars" aria-label={`${board.name}: ${board.vals.map(fmt).join(", ")}`}>
                        {board.vals.map((v, k) => {
                          const pt = board.ptrs.filter(([, x]) => x === k).map(([n]) => n);
                          return (
                            <li key={k} className={board.changed.includes(k) ? "ch" : pt.length ? "pt" : ""}>
                              <span className="a2-bar" style={{ height: `${12 + 88 * frac(v, rg)}%` }} />
                              <code>{fmt(v)}</code>
                              <small>[{k}]</small>
                              <small className="a2-ptr">{pt.length ? "▲ " + pt.join(",") : "\u00a0"}</small>
                            </li>
                          );
                        })}
                      </ol>
                    );
                  })() : <span className="muted small">list angka akan tampil di sini sebagai batang</span>}
                </div>
              )}
              {tableNow && (() => {
                const [nm, v] = tableNow, d = v[2]!.df!;
                return (
                  <div className="a2-st a2-board">
                    <b className="a2-h">Tabel · {nm} <span className="muted">({d.nr} baris × {d.nc} kolom)</span></b>
                    <div className="sqa-tw">
                      <table className="sqa-t">
                        <thead><tr><th scope="col"></th>{d.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                        <tbody>{d.rows.map((r, k) => <tr key={k}><td className="null">{d.idx[k]}</td>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
              <div className="a2-st a2-screen">
                <b className="a2-h">{cee ? "Konsol" : "Layar"}</b>
                <pre className={`out ${step?.err ? "err" : ""}`}>{(step?.o ?? "") + (step?.err ? `\n${step.err[0]}: ${step.err[1]}` : "") || "(belum ada keluaran)"}</pre>
              </div>
            </div>
          )}

          <div className="arena-bar">
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI(-1); }} disabled={!run} aria-label="Ke awal">⏮</button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.max(x - 1, -1)); }} disabled={!run || i < 0} aria-label="Mundur satu langkah">◀</button>
            <button type="button" className="btn sm primary" onClick={() => { if (finished) setI(-1); setPlaying((p) => !p); }} disabled={!run}>
              {playing ? "❚❚ Jeda" : finished ? "↻ Ulang" : "▶ Putar"}
            </button>
            <button type="button" className="btn sm" onClick={() => { setPlaying(false); setI((x) => Math.min(x + 1, steps.length - 1)); }} disabled={!run || finished} aria-label="Maju satu langkah">▶</button>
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
            {([["ringkas", "Ringkasan"], ["komponen", "Komponen"], ["langkah", "Langkah"], ["misi", `Misi (${total})`]] as [Tab, string][]).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`arena-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>

          {tab === "ringkas" && (
            <div className="arena-pane" role="tabpanel">
              {game.intro && <p>{game.intro}</p>}
              {game.main && <button type="button" className="btn primary" onClick={() => { load_(game.main!, game.main!.code, "Contoh utama", true); setTab("langkah"); }}>▶ Putar contoh utama</button>}
              {game.main && game.main.s.length > 0 && <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => { if (!run) load_(game.main!, game.main!.code, "Contoh utama", false); setMem(true); }}>🔍 Isi memori langkah demi langkah</button>}
              <p className="small muted" style={{ marginBottom: 0 }}>{canTrace ? "Ingin mencoba sendiri? Buka tab Langkah, ubah kodenya di editor, lalu tekan Jalankan. Robot akan mengikuti kodemu." : "Kode contoh bisa kamu ubah di tab Langkah untuk bereksperimen."}</p>
              {total > 0 && <button type="button" className="btn" style={{ marginLeft: 8 }} onClick={() => openMission(0)}>Mulai misi →</button>}
            </div>
          )}

          {tab === "komponen" && (
            <div className="arena-pane" role="tabpanel">
              <ul className="arena-parts">
                {js ? <>
                  <li><b>Rak Memori</b>: satu kotak untuk satu variabel. Warna kotak menunjukkan tipe: <span className="a2-crate t-number mini">number</span> <span className="a2-crate t-string mini">string</span> <span className="a2-crate t-boolean mini">boolean</span> <span className="a2-crate t-undefined mini">undefined</span> <span className="a2-crate t-array mini">array</span> <span className="a2-crate t-object mini">object</span>.</li>
                  <li><b>Konsol</b>: semua yang ditulis <code>console.log</code>. Berubah merah bila program error.</li>
                  {stations.gate && <li><b>Gerbang keputusan</b>: menguji kondisi <code>if</code>/<code>while</code>. Lampu hijau berarti true, merah berarti false.</li>}
                  {stations.loop && <li><b>Dapur event loop</b>: <b>call stack</b> menumpuk fungsi yang sedang berjalan. Timer menunggu di <b>Web API</b>, lalu pindah ke <b>antrean macrotask</b>. Callback <code>then</code> dan <code>await</code> masuk <b>antrean microtask</b>, yang selalu dikosongkan lebih dulu setiap call stack kosong.</li>}
                </> : kt ? <>
                  <li><b>Rak Memori</b>: satu kotak untuk satu variabel. Warna kotak menunjukkan tipe: <span className="a2-crate t-Int mini">Int</span> <span className="a2-crate t-Double mini">Double</span> <span className="a2-crate t-String mini">String</span> <span className="a2-crate t-Boolean mini">Boolean</span>. Objek dan koleksi tampil dengan isinya.</li>
                  <li><b>Konsol</b>: semua yang ditulis <code>println</code>. Berubah merah bila terjadi exception atau kode gagal dikompilasi.</li>
                  {stations.board && <li><b>Papan list</b>: list angka digambar sebagai batang setinggi nilainya. Batang <b>kuning</b> baru saja berubah, batang <b>biru</b> sedang ditunjuk indeks seperti <code>i</code> atau <code>j</code>.</li>}
                  {stations.gate && <li><b>Gerbang keputusan</b>: menguji kondisi <code>if</code>, <code>when</code>, atau <code>while</code>. Lampu hijau berarti true, merah berarti false.</li>}
                </> : java ? <>
                  <li><b>Rak Memori</b>: satu kotak untuk satu variabel. Warna kotak menunjukkan tipe: <span className="a2-crate t-int mini">int</span> <span className="a2-crate t-double mini">double</span> <span className="a2-crate t-char mini">char</span> <span className="a2-crate t-String mini">String</span> <span className="a2-crate t-boolean mini">boolean</span>. Objek dan koleksi tampil dengan isinya.</li>
                  <li><b>Konsol</b>: semua yang ditulis <code>System.out</code>. Berubah merah bila terjadi exception atau kode gagal dikompilasi.</li>
                  {stations.board && <li><b>Papan array</b>: array atau list angka digambar sebagai batang setinggi nilainya. Batang <b>kuning</b> baru saja berubah, batang <b>biru</b> sedang ditunjuk indeks seperti <code>i</code>, <code>j</code>, <code>lo</code>, atau <code>hi</code>.</li>}
                  {stations.gate && <li><b>Gerbang keputusan</b>: menguji kondisi <code>if</code>/<code>while</code>. Lampu hijau berarti true, merah berarti false.</li>}
                </> : <>
                <li><b>Rak Memori</b>: satu kotak untuk satu variabel. Namanya di atas, isinya di depan. Warna kotak menunjukkan tipe: <span className="a2-crate t-int mini">int</span> <span className="a2-crate t-float mini">float</span> <span className="a2-crate t-str mini">str</span> <span className="a2-crate t-bool mini">bool</span> <span className="a2-crate t-NoneType mini">None</span>.</li>
                <li><b>Layar</b>: semua yang ditampilkan <code>print</code>. Berubah merah bila program error.</li>
                {kind === "data" && <li><b>Tabel</b>: DataFrame tampil sebagai tabel kecil (paling banyak 6 baris dan 6 kolom) di kotak memori dan di tampilan 2D.</li>}
                {stations.board && <li><b>Papan data</b>: list angka digambar sebagai batang setinggi nilainya. Batang <b>kuning</b> baru saja berubah, batang <b>biru</b> sedang ditunjuk penunjuk indeks seperti <code>i</code>, <code>j</code>, <code>lo</code>, <code>hi</code>, atau <code>mid</code>.</li>}
                {stations.gate && <li><b>Gerbang keputusan</b>: menguji kondisi <code>if</code>/<code>while</code>. Lampu hijau berarti True, merah berarti False.</li>}
                </>}
                {stations.belt && <li><b>Ban berjalan</b>: setiap putaran perulangan menaruh satu barang di ban, lengkap dengan hitungan putarannya.</li>}
                {stations.machine && java && !kt && <li><b>Mesin method</b>: menyala saat method atau konstruktor dipanggil. Variabel lokal dan <code>this</code> ada di nampan sebelah mesin, dan nilai <code>return</code> keluar dari corong depan.</li>}
                {stations.machine && (!java || kt) && <li><b>Mesin fungsi</b>: menyala saat fungsi dipanggil. Variabel lokalnya ada di nampan sebelah mesin, dan nilai <code>return</code> keluar dari corong depan.</li>}
                <li><b>{js ? "Jeka" : "Kodi"}</b>: robot yang berjalan ke stasiun yang sedang dipakai baris saat ini.</li>
                {game.parts.map(([a, b], k) => <li key={k}><b>{a}</b>: {b}</li>)}
              </ul>
            </div>
          )}

          {tab === "langkah" && (
            <div className="arena-pane" role="tabpanel">
              <p className="small muted" style={{ marginTop: 0 }}>{label || "Belum ada program"} · baris yang menyala baru saja dijalankan. Ubah kodenya lalu tekan <b>Jalankan</b> (Ctrl+Enter) untuk mencoba sendiri.</p>
              <CodeEditor value={draft} onChange={(v) => { setDraft(v); setSynLn(null); }} lang={edLang} ariaLabel={`Kode ${label || "program"}`}
                line={draft === code ? step?.ln ?? null : null} errLine={draft === code && step?.k === "error" ? step.ln : synLn}
                dirty={draft !== base} busy={busy} onRun={runDraft} onReset={() => { setDraft(base); setEdMsg(null); }}
                runLabel={draft === code ? "▶ Putar" : "▶ Jalankan"} note={busy ? edMsg ?? undefined : undefined} />
              {edMsg && !busy && <p className="small" role="status" style={{ margin: "8px 0 0" }}>{edMsg}</p>}
              {!run && game.main && <button type="button" className="btn sm" onClick={() => load_(game.main!, game.main!.code, "Contoh utama", true)}>▶ Putar contoh utama</button>}
              {(run ?? game.main) && <button type="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => { if (!run) load_(game.main!, game.main!.code, "Contoh utama", false); setMem(true); }}>🔍 Lihat isi memori langkah demi langkah</button>}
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
                  <pre className="arena-mcode"><code>{M.type === "isi" ? filled(M) : M.code}</code></pre>
                  {M.type === "isi" ? (
                    <div className="arena-blanks">
                      {M.blanks.map(([n, opts]) => (
                        <div key={n} className="arena-blank" role="radiogroup" aria-label={`Isian ${n}`}>
                          <span className="small"><b>▢{n}</b></span>
                          {opts.map((o) => (
                            <button key={o} type="button" role="radio" aria-checked={pick[n] === o} className={`chip-btn ${pick[n] === o ? "on" : ""}`} onClick={() => { setPick((p) => ({ ...p, [n]: o })); setResult(null); }}>{o.trim() ? <code>{o}</code> : <i>(dikosongkan)</i>}</button>
                          ))}
                        </div>
                      ))}
                      {M.goal.out != null && <p className="small" style={{ margin: 0 }}>Target keluaran: <code>{M.goal.out}</code></p>}
                    </div>
                  ) : (
                    <div className="arena-blanks" role="radiogroup" aria-label="Pilihan jawaban">
                      {M.choices.map((c, k) => (
                        <button key={k} type="button" role="radio" aria-checked={choice === k} className={`chip-btn wide ${choice === k ? "on" : ""}`} onClick={() => { setChoice(k); setResult(null); }}><code>{c.split("\n").join(" ⏎ ")}</code></button>
                      ))}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    <button type="button" className="btn primary" onClick={runMission} disabled={M.type === "isi" ? M.blanks.some(([n]) => pick[n] === undefined) : choice == null}>
                      {M.type === "isi" ? "▶ Jalankan" : "Kunci jawaban"}
                    </button>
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
      {mem && run && <MemViz run={run} code={code} lang={lang} label={label || "Contoh utama"} live={kind === "py" || kind === "dsa" ? "python" : js ? (game.lang === "ts" ? "ts" : "js") : game.lang === "java" ? "java" : undefined} onClose={() => setMem(false)} />}
    </div>
  );
}
