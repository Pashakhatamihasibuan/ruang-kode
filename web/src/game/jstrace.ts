/* Merekam ulang kode JavaScript/TypeScript yang diedit pelajar, langsung di browser.
   Inti pelacak yang sama dengan saat build (tools/build/jstrace-core.js) dijalankan di iframe sandbox /lab/js,
   sehingga format langkah, antrean event loop, dan keluaran konsolnya sama dengan rekaman bawaan. */
import type { Run } from "./types";

let frame: HTMLIFrameElement | null = null;
let ready: Promise<void> | null = null;
let seq = 0;

function ensure() {
  if (frame && document.body.contains(frame)) return ready!;
  const ifr = document.createElement("iframe");
  ifr.src = "/lab/js";
  ifr.setAttribute("sandbox", "allow-scripts");
  ifr.title = "Mesin JavaScript untuk game";
  ifr.hidden = true;
  document.body.appendChild(ifr);
  frame = ifr;
  ready = new Promise((res) => {
    const h = (e: MessageEvent) => { if (e.source === ifr.contentWindow && e.data?.rkJs && e.data.ready) { window.removeEventListener("message", h); res(); } };
    window.addEventListener("message", h);
  });
  return ready;
}

function reset() { frame?.remove(); frame = null; ready = null; }

export async function traceJs(code: string, lang: "js" | "ts", api: unknown, onStatus?: (s: string) => void, timeoutMs = 45000): Promise<Run> {
  await ensure();
  const id = `js-${++seq}`;
  return new Promise<Run>((resolve, reject) => {
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = window.setTimeout(() => { done(); reset(); reject(new Error("Program berjalan terlalu lama, jadi dihentikan. Periksa perulangan yang tidak pernah selesai.")); }, timeoutMs); };
    // iframe dibuang setelah setiap program agar global yang diubah kode siswa tidak terbawa
    const done = () => { clearTimeout(timer); window.removeEventListener("message", h); reset(); };
    const h = (e: MessageEvent) => {
      if (!frame || e.source !== frame.contentWindow || !e.data?.rkJs || e.data.id !== id) return;
      const d = e.data;
      if (d.status) { onStatus?.(d.status); arm(); }
      if (!d.done) return;
      done();
      if (d.fail) { reject(new Error(d.fail)); return; }
      let r: Run;
      try { r = JSON.parse(d.trace) as Run; } catch { reject(new Error("Rekaman tidak bisa dibaca.")); return; }
      // kesalahan sintaks atau tipe: tidak ada langkah yang dijalankan, tandai barisnya di editor
      const s0 = r.s[0] as { k?: string; ln?: number } | undefined;
      if (r.err && r.s.length === 1 && s0?.k === "error" && (r.err[0] === "SyntaxError" || /^TS\d/.test(r.err[0]))) {
        reject(Object.assign(new Error(`${r.err[0]}: ${r.err[1]}`), { ln: typeof s0.ln === "number" ? s0.ln : null }));
        return;
      }
      resolve(r);
    };
    window.addEventListener("message", h);
    arm();
    frame!.contentWindow!.postMessage({ rkJsTrace: 1, id, code, lang, api: api ?? null }, "*");
  });
}
