/* Merekam ulang kode Python yang diedit pelajar, langsung di browser.
   Pelacak yang sama dengan saat build (tools/build/game.py, disalin ke /lab/gametrace.py) dijalankan di Pyodide
   di dalam iframe sandbox, sehingga format langkahnya persis sama dengan rekaman bawaan. */
import type { Run } from "./types";

let frame: HTMLIFrameElement | null = null;
let ready: Promise<void> | null = null;
let tracer: Promise<string> | null = null;
let seq = 0;

function ensure() {
  if (frame && document.body.contains(frame)) return ready!;
  const ifr = document.createElement("iframe");
  ifr.src = "/lab/py";
  ifr.setAttribute("sandbox", "allow-scripts");
  ifr.title = "Mesin Python untuk game";
  ifr.hidden = true;
  document.body.appendChild(ifr);
  frame = ifr;
  ready = new Promise((res) => {
    const h = (e: MessageEvent) => { if (e.source === ifr.contentWindow && e.data?.ready) { window.removeEventListener("message", h); res(); } };
    window.addEventListener("message", h);
  });
  return ready;
}

function reset() { frame?.remove(); frame = null; ready = null; }

export async function tracePy(code: string, onStatus?: (s: string) => void, timeoutMs = 45000): Promise<Run> {
  tracer ??= fetch("/lab/gametrace.py").then((r) => { if (!r.ok) throw new Error("pelacak tidak ditemukan"); return r.text(); });
  tracer.catch(() => { tracer = null; });
  const [src] = await Promise.all([tracer, ensure()]);
  const id = `trace-${++seq}`;
  return new Promise<Run>((resolve, reject) => {
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = window.setTimeout(() => { done(); reset(); reject(new Error("Program berjalan terlalu lama, jadi dihentikan. Periksa perulangan yang tidak pernah selesai.")); }, timeoutMs); };
    const done = () => { clearTimeout(timer); window.removeEventListener("message", h); };
    const h = (e: MessageEvent) => {
      if (!frame || e.source !== frame.contentWindow || !e.data?.rkPy || e.data.id !== id) return;
      const d = e.data;
      if (d.status) { onStatus?.(d.status); arm(); }
      if (!d.done) return;
      done();
      if (d.fail) { reject(Object.assign(new Error(d.fail), { ln: typeof d.ln === "number" ? d.ln : null })); return; }
      try { resolve(JSON.parse(d.trace) as Run); } catch { reject(new Error("Rekaman tidak bisa dibaca.")); }
    };
    window.addEventListener("message", h);
    arm();
    frame!.contentWindow!.postMessage({ trace: code, tracer: src, id }, "*");
  });
}
