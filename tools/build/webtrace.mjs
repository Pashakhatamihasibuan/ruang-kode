/* Perender halaman untuk game web (HTML, CSS, Tailwind, Bootstrap, Slicing).

   Masukan (stdin): [{ html, css, js?, fw?: "tw" | "bs", vw?, test?, ask?, sel? }]
   Keluaran (stdout): [{ els, W, H, ok?, ans?, f?, err? }]
     els: elemen di dalam body menurut urutan dokumen (maks 60), masing-masing
          { t, id?, c?, p, d, x, y, w, h, bg?, fg?, bd?, bc?, pd?, mg?, ds, tx?, fs? }
     ok:  hasil ekspresi test (boolean), ans: hasil ekspresi ask (string), f: indeks elemen sel.

   Halaman dirender Chromium (Playwright) tanpa jaringan. Tailwind dikompilasi dengan paket tailwindcss 3.4
   dan Bootstrap memakai bootstrap.min.css 5.3 dari folder RK_WEBENV (bawaan: tools/build/.webenv), dipasang dengan
   npm i --prefix tools/build/.webenv tailwindcss@3.4.17 postcss@8 bootstrap@5.3.3 jquery@4.1.0
   jQuery (fw "jq") dimuat dari folder yang sama. act: kode yang dijalankan setelah halaman dimuat, misalnya klik tiruan. */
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
let bsCss, jqJs = null;
/* Pembantu untuk ekspresi test/ask: q dan qa (querySelector/All), W/H/X/Y (ukuran dan posisi dibulatkan),
   cs(selector, properti) = nilai computed style, n(selector) = jumlah elemen. */
const HELP = `const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)], n = (s) => qa(s).length;
const R = (s) => q(s).getBoundingClientRect(), W = (s) => Math.round(R(s).width), H = (s) => Math.round(R(s).height);
const X = (s) => Math.round(R(s).left + scrollX), Y = (s) => Math.round(R(s).top + scrollY);
const cs = (s, p) => getComputedStyle(q(s)).getPropertyValue(p);`;

// EXTRACT dipakai bersama dengan browser (game web yang diedit pelajar), jadi disimpan di berkas sendiri.
const EXTRACT = new Function(readFileSync(path.join(HERE, "webextract.js"), "utf8") + "\nreturn RK_EXTRACT;")();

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
      const jq = j.fw === "jq" ? `<script>${(jqJs ??= readFileSync(path.join(path.dirname(req.resolve("jquery")), "jquery.min.js"), "utf8"))}</script>` : "";
      const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${fw}${j.fw === "tw" ? "<script>window.tailwind = {};</script>" : ""}<style>${(j.css || "").replace(/<\/style/gi, "<\\/style")}</style></head><body>${j.html || ""}${jq}${j.js ? `<script>${j.js.replace(/<\/script/gi, "<\\/script")}</script>` : ""}</body></html>`;
      await page.goto("about:blank"); // dokumen baru agar const/let dari tugas sebelumnya tidak tersisa
      await page.setContent(doc, { waitUntil: "load" });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      if (j.act) await page.evaluate(`(() => { ${j.act} })()`);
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
