"use client";
import { useEffect, useState } from "react";
import { toast } from "@/lib/progress";

/** Mendaftarkan service worker (mode offline) dan memberi tahu saat koneksi putus atau kembali. */
export function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    const off = () => toast("Kamu sedang offline. Halaman yang sudah disimpan tetap bisa dibuka.");
    const on = () => toast("Kembali online.");
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => { window.removeEventListener("offline", off); window.removeEventListener("online", on); };
  }, []);
  return null;
}

/** Tombol menyimpan semua pelajaran satu jalur ke perangkat agar bisa dibuka tanpa internet. */
export function OfflineSave({ urls, name }: { urls: string[]; name: string }) {
  const [st, setSt] = useState<"cek" | "belum" | "simpan" | "siap" | "tidak">("cek");
  const [p, setP] = useState({ done: 0, total: urls.length, fail: 0 });

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) { setSt("tidak"); return; }
    (async () => {
      try {
        const c = await caches.open("rk-pages");
        const hits = await Promise.all(urls.map((u) => c.match(u)));
        setSt(hits.every(Boolean) ? "siap" : "belum");
      } catch { setSt("tidak"); }
    })();
  }, [urls]);

  const save = async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!reg.active) return;
    setSt("simpan");
    setP({ done: 0, total: urls.length, fail: 0 });
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => {
      const d = e.data;
      setP({ done: d.done, total: d.total, fail: d.fail });
      if (d.end) {
        setSt(d.fail ? "belum" : "siap");
        toast(d.fail ? `${d.fail} halaman gagal disimpan. Coba lagi saat koneksi stabil.` : `${name} tersimpan. Bisa dibuka tanpa internet.`);
      }
    };
    reg.active.postMessage({ type: "rk-save", urls }, [ch.port2]);
  };

  if (st === "tidak") return null;
  const pct = Math.round((p.done / Math.max(1, p.total)) * 100);
  return (
    <div className="offline-save" aria-live="polite">
      {st === "siap" ? (
        <span className="chip mint">✓ Tersimpan untuk offline</span>
      ) : st === "simpan" ? (
        <div className="stack-sm" style={{ minWidth: 220 }}>
          <span className="small">Menyimpan {p.done} dari {p.total} halaman…</span>
          <div className="bar" role="progressbar" aria-label="Progres menyimpan untuk offline" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ ["--p" as string]: pct }}><i /></div>
        </div>
      ) : (
        <button type="button" className="btn sm" onClick={save} disabled={st === "cek"}>⤓ Simpan jalur untuk offline</button>
      )}
    </div>
  );
}

/* ---------- Unduh otomatis semua materi untuk offline ---------- */
const AUTO_KEY = "rk-offline-auto"; // "0" = dimatikan pengguna
const BATCH = 20;
type AutoSt = { done: number; total: number; on: boolean };

export function autoOfflineEnabled() {
  try { return localStorage.getItem(AUTO_KEY) !== "0"; } catch { return false; }
}

/** Koneksi hemat data (Save-Data) atau 2G: jangan unduh otomatis, pengguna masih bisa menyalakannya. */
function slowNet() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType ?? ""));
}

async function allUrls(): Promise<string[]> {
  const r = await fetch("/sitemap.xml", { cache: "no-cache" });
  const xml = await r.text();
  const out = new Set<string>(["/offline"]);
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    try { out.add(new URL(m[1]).pathname.replace(/(.)\/$/, "$1")); } catch {}
  }
  return [...out];
}

function saveBatch(sw: ServiceWorker, urls: string[]) {
  return new Promise<number>((resolve) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(urls.length), 120000);
    ch.port1.onmessage = (e) => { if (e.data?.end) { clearTimeout(t); resolve(e.data.fail ?? 0); } };
    sw.postMessage({ type: "rk-save", urls }, [ch.port2]);
  });
}

/**
 * Saat situs dibuka, semua materi diunduh pelan-pelan di latar belakang (20 halaman sekali kirim) agar bisa
 * dibuka tanpa internet. Halaman yang sudah tersimpan dilewati, jadi kunjungan berikutnya melanjutkan sisanya.
 */
export function AutoOffline() {
  const [st, setSt] = useState<AutoSt | null>(null);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;
    let stop = false;
    const onStop = () => { stop = true; setSt(null); };
    window.addEventListener("rk-offline-stop", onStop);
    const begin = async () => {
      if (!autoOfflineEnabled() || (slowNet() && localStorage.getItem(AUTO_KEY) !== "1") || !navigator.onLine) return;
      const reg = await navigator.serviceWorker.ready;
      if (!reg.active || stop) return;
      try { await navigator.storage?.persist?.(); } catch {}
      const urls = await allUrls().catch(() => [] as string[]);
      const c = await caches.open("rk-pages");
      const have = await Promise.all(urls.map((u) => c.match(u)));
      const todo = urls.filter((_, k) => !have[k]);
      if (!todo.length || stop) return;
      const total = urls.length;
      let done = total - todo.length;
      setSt({ done, total, on: true });
      for (let k = 0; k < todo.length && !stop; k += BATCH) {
        if (!navigator.onLine) break;
        const part = todo.slice(k, k + BATCH);
        const fail = await saveBatch(reg.active, part);
        done += part.length - fail;
        if (!stop) setSt({ done, total, on: true });
        await new Promise((r) => setTimeout(r, 300)); // beri jeda agar halaman yang sedang dibaca tetap ringan
      }
      if (!stop) {
        setSt({ done, total, on: false });
        if (done >= total) toast("Semua materi tersimpan. Ruang Kode bisa dibuka tanpa internet.");
      }
    };
    // mulai setelah halaman selesai dimuat dan browser senggang, agar tidak memperlambat kunjungan pertama
    const t = setTimeout(() => {
      const ric = (window as Window & { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
      if (ric) ric(() => void begin()); else void begin();
    }, 4000);
    return () => { stop = true; clearTimeout(t); window.removeEventListener("rk-offline-stop", onStop); };
  }, []);

  if (!st || !st.on || hide) return null;
  const pct = Math.round((st.done / Math.max(1, st.total)) * 100);
  return (
    <div className="auto-off" role="status" aria-live="polite">
      <span className="small">⤓ Menyimpan materi untuk offline · {pct}%</span>
      <div className="bar" role="progressbar" aria-label="Progres menyimpan materi untuk offline" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ ["--p" as string]: pct }}><i /></div>
      <div className="auto-off-act">
        <button type="button" className="btn sm" onClick={() => setHide(true)}>Sembunyikan</button>
        <button type="button" className="btn sm" onClick={() => { try { localStorage.setItem(AUTO_KEY, "0"); } catch {} window.dispatchEvent(new Event("rk-offline-stop")); toast("Unduhan otomatis dihentikan. Bisa dinyalakan lagi di halaman Progres."); }}>Hentikan</button>
      </div>
    </div>
  );
}

/** Pengaturan di halaman Progres: nyalakan/matikan unduh otomatis dan lihat berapa halaman yang tersimpan. */
export function AutoOfflineSetting() {
  const [on, setOn] = useState<boolean | null>(null);
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    setOn(autoOfflineEnabled());
    if ("caches" in window) caches.open("rk-pages").then((c) => c.keys()).then((k) => setN(k.length)).catch(() => {});
  }, []);
  if (on === null) return null;
  return (
    <div className="card">
      <h2>Materi offline</h2>
      <p className="muted">Saat kamu membuka Ruang Kode, semua materi diunduh pelan-pelan di latar belakang (sekitar 40 MB) agar tetap bisa dibuka tanpa internet. Bila mode hemat data aktif, unduhan otomatis tidak berjalan kecuali kamu menyalakannya di sini.{n != null && ` Saat ini ${n.toLocaleString("id-ID")} halaman tersimpan di perangkat ini.`}</p>
      <label className="row-btn" style={{ alignItems: "center" }}>
        <input type="checkbox" checked={on} onChange={(e) => {
          const v = e.target.checked;
          setOn(v);
          try { localStorage.setItem(AUTO_KEY, v ? "1" : "0"); } catch {}
          if (!v) window.dispatchEvent(new Event("rk-offline-stop"));
          toast(v ? "Unduh otomatis menyala. Materi mulai disimpan saat halaman berikutnya dibuka." : "Unduh otomatis dimatikan.");
        }} /> Unduh semua materi otomatis untuk offline
      </label>
    </div>
  );
}
