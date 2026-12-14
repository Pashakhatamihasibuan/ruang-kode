/* Pelacak JavaScript/TypeScript untuk game Ruang Kode.
   Kode diberi instrumen lewat AST TypeScript (posisi asli dipertahankan), lalu dijalankan di vm
   dengan event loop virtual: setTimeout/setInterval memakai jam virtual sehingga hasilnya tetap sama
   di setiap build, dan microtask berjalan sungguhan (microtaskMode afterEvaluate).
   Masukan (stdin): [{code, lang}] . Keluaran (stdout): [{s, o, err, cut, fin}] dengan format langkah
   yang sama seperti tools/build/game.py, ditambah q (call stack dan antrean) untuk kode asinkron. */
import vm from "node:vm";
import util from "node:util";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Console } from "node:console";
import { Writable } from "node:stream";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, "../../web/package.json"));
const ts = require("typescript");

const RK_JSTRACE = require(path.join(here, "jstrace-core.js"));

/* ---------------- pemeriksa tipe TypeScript ---------------- */
const TS_OPTS = { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleDetection: ts.ModuleDetectionKind.Force,
  lib: ["lib.es2024.d.ts", "lib.dom.d.ts"], noEmit: true, types: [], skipLibCheck: true, noUnusedLocals: false };
const libCache = new Map();
let baseHost = null;
function typecheck(code) {
  if (!baseHost) baseHost = ts.createCompilerHost(TS_OPTS, true);
  const F = "/main.ts";
  const host = { ...baseHost,
    getSourceFile: (f, lv) => {
      if (f === F) return ts.createSourceFile(f, code, lv, true);
      if (!libCache.has(f)) libCache.set(f, baseHost.getSourceFile(f, lv));
      return libCache.get(f);
    },
    fileExists: (f) => f === F || baseHost.fileExists(f),
    readFile: (f) => (f === F ? code : baseHost.readFile(f)),
  };
  const prog = ts.createProgram([F], TS_OPTS, host);
  const d = [...prog.getSyntacticDiagnostics(), ...prog.getSemanticDiagnostics()].find((x) => x.file?.fileName === F && x.category === ts.DiagnosticCategory.Error);
  if (!d) return null;
  return { err: [`TS${d.code}`, ts.flattenDiagnosticMessageText(d.messageText, " ")], ln: d.file.getLineAndCharacterOfPosition(d.start).line + 1 };
}


/* ---------------- lingkungan Node ---------------- */
const REALMS = new Map();
const env = {
  ts,
  inspect: util.inspect,
  typecheck,
  pState: (p) => (/^Promise \{ <pending>/.test(util.inspect(p, { depth: 0 })) ? "pending" : "settled"),
  makeConsole(write) {
    const sink = new Writable({ write(c, _e, cb) { write(c.toString()); cb(); } });
    sink._writev = null;
    const con = new Console({ stdout: sink, stderr: sink, colorMode: false });
    // tulis langsung (Writable bisa menunda callback; keluaran harus segera terisi)
    sink.write = (c) => { write(String(c)); return true; };
    return con;
  },
  realm(rt, api) {
    const ctx = vm.createContext({
      ...rt, console: rt.console,
      URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, structuredClone, AbortController, AbortSignal,
      crypto: globalThis.crypto, DOMException, performance: { now: () => rt.__now() },
      EventTarget, Event, CustomEvent, __api: api,
    }, { microtaskMode: "afterEvaluate", codeGeneration: { strings: true, wasm: false } });
    return {
      exec: (src, ms) => new vm.Script(src, { filename: "game.js" }).runInContext(ctx, ms ? { timeout: ms } : undefined),
      compile: (src) => new vm.Script(src, { filename: "game.js" }),
      get Promise() { return vm.runInContext("Promise", ctx); },
    };
  },
  drain: () => Promise.resolve(),
};
const tracer = RK_JSTRACE(env);

process.on("unhandledRejection", (e, p) => {
  const h = REALMS.get(p && p.constructor);
  if (h) h(e);
});

/* ---------------- main ---------------- */
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", async () => {
  const jobs = JSON.parse(input);
  const res = [];
  for (const j of jobs) {
    try {
      const r = await tracer.run(j.code, j.lang || "js", j.api);
      if (r.realm) { try { REALMS.set(r.realm.Promise, r.unhandled); } catch { /* abaikan */ } }
      res.push(r.result);
    } catch (e) { res.push({ s: [], o: "", err: ["InternalError", String(e && e.stack || e)], cut: false, fin: {} }); }
  }
  setTimeout(() => process.stdout.write(JSON.stringify(res)), 20);
});
