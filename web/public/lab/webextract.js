/* Ekstraktor tata letak halaman untuk game web. Dipakai webtrace.mjs saat build dan /lab/web-boot.js di browser.
   Mengembalikan { els, W, H, f } dengan format yang sama. */
var RK_EXTRACT = (sel) => {
  const hex = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return undefined;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (a < 0.08) return undefined;
    return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  };
  const n = (v) => Math.round(parseFloat(v) || 0);
  const four = (cs, p, s = "") => {
    const v = ["Top", "Right", "Bottom", "Left"].map((k) => n(cs[p + k + s]));
    return v.some((x) => x) ? v : undefined;
  };
  const out = [];
  const idx = new Map();
  const skip = new Set(["SCRIPT", "STYLE", "LINK", "META", "TEMPLATE", "NOSCRIPT"]);
  const walk = (el, d, p) => {
    if (out.length >= 60 || skip.has(el.tagName)) return;
    const cs = getComputedStyle(el);
    if (cs.display === "none" && el !== document.body) return;
    const r = el.getBoundingClientRect();
    const i = out.length;
    idx.set(el, i);
    const tx = [...el.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(" ").replace(/\s+/g, " ").trim();
    const o = {
      t: el.tagName.toLowerCase(), p, d,
      x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height),
      ds: cs.display,
    };
    if (el.id) o.id = el.id;
    const c = (el.getAttribute("class") || "").trim().replace(/\s+/g, " ");
    if (c) o.c = c.length > 70 ? c.slice(0, 69) + "…" : c;
    const bg = hex(cs.backgroundColor);
    if (bg) o.bg = bg;
    if (tx) { o.tx = tx.length > 40 ? tx.slice(0, 39) + "…" : tx; o.fg = hex(cs.color); o.fs = n(cs.fontSize); }
    const bd = four(cs, "border", "Width");
    if (bd) { o.bd = bd; o.bc = hex(cs.borderTopColor) || hex(cs.borderLeftColor); }
    const pd = four(cs, "padding");
    if (pd) o.pd = pd;
    const mg = four(cs, "margin");
    if (mg) o.mg = mg;
    if (cs.position !== "static") o.pos = cs.position;
    if (cs.borderTopLeftRadius !== "0px") o.rd = n(cs.borderTopLeftRadius);
    if (el.tagName === "IMG") o.tx = el.getAttribute("alt") || "gambar";
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") o.tx = el.value || el.getAttribute("placeholder") || el.type;
    out.push(o);
    for (const ch of el.children) walk(ch, d + 1, i);
  };
  walk(document.body, 0, -1);
  const de = document.documentElement;
  let f;
  if (sel) { const e = document.querySelector(sel); f = e && idx.has(e) ? idx.get(e) : undefined; }
  return { els: out, W: de.clientWidth, H: Math.max(de.scrollHeight, document.body.scrollHeight), f };
};
