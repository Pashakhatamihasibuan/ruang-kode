/* Merender ulang HTML/CSS yang diedit pelajar di iframe sandbox (/lab/web), lalu membaca tata letaknya dengan
   ekstraktor yang sama seperti saat build, sehingga maket 3D bisa menampilkan halaman buatan pelajar. */
import type { WebRun } from "./types";

export function traceWeb(job: { html: string; css: string; js?: string; fw?: "tw" | "bs" | "jq" | null; vw?: number; sel?: string; act?: string }, timeoutMs = 20000): Promise<WebRun> {
  return new Promise((resolve, reject) => {
    const ifr = document.createElement("iframe");
    ifr.src = "/lab/web";
    ifr.setAttribute("sandbox", "allow-scripts");
    ifr.title = "Perender halaman untuk game";
    ifr.setAttribute("aria-hidden", "true");
    ifr.tabIndex = -1;
    const vw = job.vw || 640;
    ifr.style.cssText = `position:fixed;left:-30000px;top:0;width:${vw}px;height:480px;border:0;visibility:hidden;pointer-events:none`;
    let timer = 0;
    const end = () => { clearTimeout(timer); window.removeEventListener("message", h); ifr.remove(); };
    const h = (e: MessageEvent) => {
      if (e.source !== ifr.contentWindow || !e.data?.rkWeb) return;
      const d = e.data;
      if (d.ready) { ifr.contentWindow!.postMessage({ rkTrace: 1, html: job.html, css: job.css, js: job.js ?? "", fw: job.fw ?? null, sel: job.sel ?? null, act: job.act ?? "" }, "*"); return; }
      if (d.fail) { end(); reject(new Error("Halaman tidak bisa dibaca: " + d.fail)); return; }
      if (d.trace) { end(); resolve(d.trace as WebRun); }
    };
    window.addEventListener("message", h);
    timer = window.setTimeout(() => { end(); reject(new Error("Halaman terlalu lama dimuat. Periksa koneksi bila memakai Tailwind atau Bootstrap.")); }, timeoutMs);
    document.body.appendChild(ifr);
  });
}
