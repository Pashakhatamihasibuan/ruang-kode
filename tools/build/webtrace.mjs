/* Perender halaman untuk game web (HTML, CSS, Tailwind, Bootstrap, Slicing).

   Masukan (stdin): [{ html, css, js?, fw?: "tw" | "bs", vw?, test?, ask?, sel? }]
   Keluaran (stdout): [{ els, W, H, ok?, ans?, f?, err? }]
     els: elemen di dalam body menurut urutan dokumen (maks 60), masing-masing
          { t, id?, c?, p, d, x, y, w, h, bg?, fg?, bd?, bc?, pd?, mg?, ds, tx?, fs? }
     ok:  hasil ekspresi test (boolean), ans: hasil ekspresi ask (string), f: indeks elemen sel.

   Halaman dirender Chromium (Playwright) tanpa jaringan. Tailwind dikompilasi dengan paket tailwindcss 3.4
   dan Bootstrap memakai bootstrap.min.css 5.3 dari folder RK_WEBENV (bawaan: tools/build/.webenv), dipasang dengan
   npm i --prefix tools/build/.webenv tailwindcss@3.4.17 postcss@8 bootstrap@5.3.3 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = process.env.RK_WEBENV || path.join(HERE, ".webenv");
const req = createRequire(path.join(ENV, "package.json"));
const reqHere = createRequire(import.meta.url);
const { chromium } = (() => { try { return reqHere("playwright"); } catch { return req("playwright"); } })();

let twCache = null;
/* Meniru Tailwind Play CDN: <script>tailwind.config = {...}</script> menjadi konfigurasi,
   dan isi <style type="text/tailwindcss"> (misalnya @apply) ikut dikompilasi. */
async function twCss(html) {
  twCache ??= { postcss: req("postcss"), tw: req("tailwindcss") };
  let theme = {};
  const m = /tailwind\.config\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/.exec(html);
  if (m) theme = (new Function(`return (${m[1]});`)().theme) || {};
  const extra = [...html.matchAll(/<style[^>]*type=["']text\/tailwindcss["'][^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
  const r = await twCache.postcss([twCache.tw({ content: [{ raw: html, extension: "html" }], theme, corePlugins: {} })])
    .process("@tailwind base;@tailwind components;@tailwind utilities;\n" + extra, { from: undefined });
  return r.css;
}
let bsCss = null;
/* Pembantu untuk ekspresi test/ask: q dan qa (querySelector/All), W/H/X/Y (ukuran dan posisi dibulatkan),
   cs(selector, properti) = nilai computed style, n(selector) = jumlah elemen. */
const HELP = `const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)], n = (s) => qa(s).length;
const R = (s) => q(s).getBoundingClientRect(), W = (s) => Math.round(R(s).width), H = (s) => Math.round(R(s).height);
const X = (s) => Math.round(R(s).left + scrollX), Y = (s) => Math.round(R(s).top + scrollY);
const cs = (s, p) => getComputedStyle(q(s)).getPropertyValue(p);`;

const EXTRACT = (sel) => {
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

async function main() {
  let input = "";
  for await (const c of process.stdin) input += c;
  const jobs = JSON.parse(input);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ javaScriptEnabled: true, offline: true });
  await ctx.route("**/*", (r) => (r.request().url().startsWith("data:") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  const res = [];
  for (const j of jobs) {
    try {
      await page.setViewportSize({ width: j.vw || 640, height: j.vh || 480 });
      let fw = "";
      if (j.fw === "tw") fw = `<style>${await twCss(j.html + "\n" + (j.js || ""))}</style>`;
      else if (j.fw === "bs") fw = `<style>${(bsCss ??= readFileSync(req.resolve("bootstrap/dist/css/bootstrap.min.css"), "utf8"))}</style>`;
      const errs = [];
      const onErr = (e) => errs.push(String(e.message || e));
      page.on("pageerror", onErr);
      const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${fw}${j.fw === "tw" ? "<script>window.tailwind = {};</script>" : ""}<style>${(j.css || "").replace(/<\/style/gi, "<\\/style")}</style></head><body>${j.html || ""}${j.js ? `<script>${j.js.replace(/<\/script/gi, "<\\/script")}</script>` : ""}</body></html>`;
      await page.goto("about:blank"); // dokumen baru agar const/let dari tugas sebelumnya tidak tersisa
      await page.setContent(doc, { waitUntil: "load" });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      const r = await page.evaluate(EXTRACT, j.sel || null);
      if (j.test) r.ok = await page.evaluate(`(() => { ${HELP} try { return !!(${j.test}); } catch { return false; } })()`);
      if (j.ask) r.ans = await page.evaluate(`(() => { ${HELP} try { return String(${j.ask}); } catch (e) { return "ERROR " + e.message; } })()`);
      page.off("pageerror", onErr);
      if (errs.length) r.err = ["Error", errs[0]];
      res.push(r);
    } catch (e) {
      res.push({ els: [], W: 640, H: 480, err: ["InternalError", String(e && e.message || e)] });
    }
  }
  await browser.close();
  process.stdout.write(JSON.stringify(res));
}
main().catch((e) => { process.stderr.write(String(e && e.stack || e)); process.exit(1); });
