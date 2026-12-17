"use client";
/* Jendela "Isi memori langkah demi langkah" untuk rekaman pelajaran mana pun (semua bahasa).
   Dimuat hanya setelah tombolnya ditekan. */
import { useEffect, useMemo, useRef } from "react";
import type { Run } from "@/game/types";
import { narrate } from "@/game/narrate";
import { fromGame } from "@/lib/fromgame";
import { vizHref } from "@/lib/vizlink";
import { TraceView } from "./TraceView";

export default function MemViz({ run, code, lang, label, live, onClose }: {
  run: Run; code: string; lang: string; label: string; live?: "python" | "js" | "ts" | "java"; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const trace = useMemo(() => fromGame(run), [run]);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const h = () => onClose();
    d?.addEventListener("close", h);
    return () => d?.removeEventListener("close", h);
  }, [onClose]);
  return (
    <dialog ref={ref} className="cv-dlg" aria-labelledby="cv-dlg-h" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="cv-dlg-in">
        <div className="cv-dlg-top">
          <div>
            <span className="eyebrow">Isi memori · {label}</span>
            <h2 id="cv-dlg-h" style={{ margin: "2px 0 0" }}>Langkah demi langkah</h2>
          </div>
          <div className="cv-dlg-act">
            {live && <a className="btn sm" href={vizHref(code, undefined, live)}>✎ Edit di Visualisasi</a>}
            <button type="button" className="btn sm" onClick={() => ref.current?.close()} aria-label="Tutup">✕ Tutup</button>
          </div>
        </div>
        <TraceView trace={trace} code={code} after say={(k) => (run.s[k] ? narrate(run.s[k], run.s[k - 1], code, lang) : null)} limit={400} />
      </div>
    </dialog>
  );
}
