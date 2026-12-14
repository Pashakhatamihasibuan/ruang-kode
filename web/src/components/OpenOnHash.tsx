"use client";
import { useEffect } from "react";

/** Membuka <details id="m-N"> saat tautan peta jejak atau tahapan menuju modul itu. */
export function OpenOnHash() {
  useEffect(() => {
    const f = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (el instanceof HTMLDetailsElement && !el.open) { el.open = true; el.scrollIntoView(); }
    };
    f();
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return null;
}
