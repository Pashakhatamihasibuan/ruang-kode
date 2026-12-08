"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/progress";

/* ---------- bintang misi, disimpan di rk-lms.game agar ikut cadangan progres ---------- */
type Stars = Record<string, Record<string, number>>;
export function readStars(lid: string): Record<string, number> {
  const g = (load() as { game?: Stars }).game;
  return (g && typeof g === "object" && g[lid]) || {};
}
export function writeStars(lid: string, i: number, n: number) {
  const s = load() as ReturnType<typeof load> & { game?: Stars };
  const g: Stars = s.game && typeof s.game === "object" ? s.game : {};
  const cur = g[lid] ?? {};
  if ((cur[i] ?? 0) >= n) return false;
  g[lid] = { ...cur, [i]: n };
  s.game = g;
  save(s);
  return true;
}

export const SPEEDS = [{ l: "Lambat", ms: 1500 }, { l: "Sedang", ms: 900 }, { l: "Cepat", ms: 450 }];

export function useTheme() {
  const [t, setT] = useState<"light" | "dark">("light");
  useEffect(() => {
    const f = () => {
      const d = document.documentElement.dataset.theme;
      setT(d === "dark" || (d !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light");
    };
    f();
    const mo = new MutationObserver(f);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", f);
    return () => { mo.disconnect(); mq.removeEventListener("change", f); };
  }, []);
  return t;
}

/** Perangkat lemah atau tanpa WebGL memakai panggung 2D. */
export function prefer3D() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.deviceMemory ?? 8) <= 2) return false;
  if ((navigator.hardwareConcurrency ?? 8) <= 2) return false;
  try { if (localStorage.getItem("rk-game-view") === "2d") return false; } catch {}
  return true;
}

