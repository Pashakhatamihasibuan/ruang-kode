/* Tautan ke /visualisasi dengan kode (dan isian input) di hash URL, dikodekan base64url agar aman di URL. */
export const enc64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const dec64 = (s: string) => {
  try { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))); } catch { return null; }
};
export type VizLang = "python" | "js" | "ts" | "java";
export function vizHash(code: string, inp?: string, lang: VizLang = "python") {
  return (lang !== "python" ? "bahasa=" + lang + "&" : "") + "kode=" + enc64(code) + (inp ? "&input=" + enc64(inp) : "");
}
export function vizHref(code: string, inp?: string, lang: VizLang = "python") {
  return "/visualisasi#" + vizHash(code, inp, lang);
}
