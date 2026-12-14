// Pelacak langkah untuk Dart (dan contoh Flutter yang ditulis sebagai Dart biasa).
// Program dijalankan dengan VM service Dart dalam keadaan berhenti di awal, lalu dijalankan langkah demi langkah
// (resume step: "Into"). Di setiap jeda di baris milik pelajar dicatat: baris, fungsi, variabel, dan keluaran.
// Keluaran print dialihkan oleh pembungkus (lihat game_native.program) ke berkas out.txt secara sinkron.
// Hasil mentahnya sama dengan gtrace.py: {steps, out, stderr, cut, err, exit}; klasifikasi baris dikerjakan
// oleh tools/build/game_native.py.
//
// Pemakaian: node dtrace.mjs <folder>   (folder berisi main.dart; RK_MAX, RK_USER_LINES, RK_DART)
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const DIR = process.argv[2];
const MAX = Number(process.env.RK_MAX || 400);
const NLINES = Number(process.env.RK_USER_LINES || 1e9);
const DART = process.env.RK_DART || "dart";
const OUT = path.join(DIR, "out.txt");
const TIMEOUT = 60000;

const readOut = () => (existsSync(OUT) ? readFileSync(OUT, "utf8") : "");
const res = { steps: [], out: "", stderr: "", cut: false, err: null, exit: null };
const done = (code) => {
  res.out = readOut();
  writeFileSync(path.join(DIR, "res.json"), JSON.stringify(res));
  process.exit(code);
};

const p = spawn(DART, ["--enable-vm-service=0", "--pause-isolates-on-start", "--disable-service-auth-codes", "--no-dds", "main.dart"], { cwd: DIR });
let so = "";
let se = "";
let cerrT = null;
p.stderr.on("data", (d) => {
  se += d;
  // galat kompilasi bisa muncul setelah VM service sudah mendengarkan; isolate tidak pernah mulai
  if (!cerrT && /main\.dart:\d+:\d+: Error: /.test(se)) {
    cerrT = setTimeout(() => {
      const m = se.match(/main\.dart:(\d+):\d+: Error: (.*)/);
      res.compile = [Number(m[1]), m[2]];
      res.steps = [];
      p.kill("SIGKILL");
      done(0);
    }, 300);
  }
});
const timer = setTimeout(() => { res.cut = true; res.stderr = se; p.kill("SIGKILL"); done(0); }, TIMEOUT);
const exited = new Promise((r) => p.on("exit", (c) => r(c)));
const url = await Promise.race([
  new Promise((r) => p.stdout.on("data", (d) => { so += d; const m = so.match(/listening on (http:\/\/\S+)/); if (m) r(m[1]); })),
  exited.then(() => null),
]);
if (!url) {
  // galat kompilasi: main.dart:3:5: Error: ...
  const m = se.match(/main\.dart:(\d+):\d+: Error: (.*)/);
  res.compile = m ? [Number(m[1]), m[2]] : [null, se.trim().slice(0, 200)];
  clearTimeout(timer);
  done(0);
}

const ws = new WebSocket(url.replace(/^http/, "ws") + "ws");
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0;
const pend = new Map();
const evq = [];
let evw = null;
ws.onmessage = (m) => {
  const j = JSON.parse(m.data);
  if (j.id && pend.has(j.id)) { pend.get(j.id)(j); pend.delete(j.id); }
  else if (j.method === "streamNotify") { evq.push(j.params.event); if (evw) { const w = evw; evw = null; w(); } }
};
const call = (method, params = {}) => new Promise((r) => { const i = String(++id); pend.set(i, r); ws.send(JSON.stringify({ jsonrpc: "2.0", id: i, method, params })); });
const R = async (method, params) => (await call(method, params)).result;
const nextEv = async () => { while (!evq.length) await new Promise((r) => (evw = r)); return evq.shift(); };

await call("streamListen", { streamId: "Debug" });
const vm = await R("getVM");
const iso = vm.isolates[0].id;
const info = await R("getIsolate", { isolateId: iso });
if (info.pauseEvent?.kind !== "PauseStart") {
  for (;;) { const e = await nextEv(); if (e.kind === "PauseStart") break; if (e.kind === "PauseExit") break; }
}
await call("setIsolatePauseMode", { isolateId: iso, exceptionPauseMode: "Unhandled" });

// ---------- nilai ----------
const q = (s) => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
const SIMPLE = { Null: "Null", Bool: "bool", Int: "int", Double: "double", String: "String" };
async function val(ref, depth = 0) {
  if (!ref) return ["?", "?"];
  const k = ref.kind;
  if (k === "Null") return ["null", "Null"];
  if (k === "Bool" || k === "Int") return [ref.valueAsString, SIMPLE[k]];
  if (k === "Double") return [ref.valueAsString, "double"];
  if (k === "String") return [q(ref.valueAsString + (ref.valueAsStringIsTruncated ? "…" : "")), "String"];
  if (k === "Closure") return ["fungsi", "Function"];
  if (depth >= 2) return ["…", ref.classRef?.name ?? k];
  let o;
  try { o = await R("getObject", { isolateId: iso, objectId: ref.id, count: 24 }); } catch { o = null; }
  if (!o) return [ref.valueAsString ?? k, ref.classRef?.name ?? k];
  if (/List$/.test(k) || k === "Set") {
    const items = [];
    for (const e of (o.elements || []).slice(0, 24)) items.push(await val(e, depth + 1));
    const n = o.length ?? items.length;
    const et = items.length && items.every((x) => x[1] === items[0][1]) ? items[0][1] : "dynamic";
    const set = k === "Set";
    const show = items.slice(0, 12).map((x) => x[0]).join(", ") + (n > 12 ? ", …" : "");
    return [set ? `{${show}}` : `[${show}]`, `${set ? "Set" : "List"}<${et}>`, { items: items.map((x) => x.slice(0, 3)), n }];
  }
  if (k === "Map") {
    const pairs = [];
    for (const a of (o.associations || []).slice(0, 24)) {
      const kk = await val(a.key, depth + 1);
      const vv = await val(a.value, depth + 1);
      pairs.push([kk[0], vv[0], vv[1]]);
    }
    const n = o.length ?? pairs.length;
    const show = pairs.slice(0, 6).map(([a, b]) => `${a}: ${b}`).join(", ") + (n > 6 ? ", …" : "");
    const vt = pairs.length && pairs.every((x) => x[2] === pairs[0][2]) ? pairs[0][2] : "dynamic";
    return [`{${show}}`, `Map<String, ${vt}>`, { pairs, n }];
  }
  if (k === "Record") {
    const fs = [];
    for (const f of o.fields || []) { const x = await val(f.value, depth + 1); fs.push(typeof f.name === "number" ? x[0] : `${f.name}: ${x[0]}`); }
    return [`(${fs.join(", ")})`, "Record"];
  }
  if (k === "PlainInstance") {
    const cls = o.class?.name ?? ref.classRef?.name ?? "Object";
    if (/^_/.test(cls)) return [ref.valueAsString ?? cls, cls];
    const attrs = [];
    for (const f of o.fields || []) {
      const nm = f.decl?.name ?? f.name;
      if (!nm || String(nm).startsWith("_")) continue;
      const x = await val(f.value, depth + 1);
      attrs.push([String(nm), x[0], x[1]]);
    }
    return [`${cls}(${attrs.slice(0, 6).map(([a, b]) => `${a}: ${b}`).join(", ")})`, "obj", { cls, attrs }];
  }
  return [ref.valueAsString ?? o.class?.name ?? k, o.class?.name ?? k];
}

// ---------- pelacak ----------
const MAINS = new Set(["__rkMain"]);
const userFrame = (f) => f.kind === "Regular" && /\/main\.dart$/.test(f.location?.script?.uri ?? "") && (f.location?.line ?? 1e9) <= NLINES;
const fname = (f) => {
  let n = (f.code?.name ?? f.function?.name ?? "?").replace(/^\[Unoptimized\] /, "");
  const owner = f.function?.owner;
  if (n.includes("<anonymous closure>")) return "fungsi anonim";
  const ctor = n.match(/^new (\w+)/) || n.match(/^(\w+)\.$/);
  if (ctor) return "new " + ctor[1];
  if (owner?.type === "@Class" && owner.name && !n.includes(".")) n = `${owner.name}.${n}`;
  return n;
};
const isMain = (f) => MAINS.has((f.code?.name ?? "").replace(/^\[Unoptimized\] /, ""));
async function frameVars(f, argsOnly = false, line = 0) {
  const out = {};
  for (const v of f.vars || []) {
    if (!v.name || v.name.startsWith(":") || v.name.startsWith("__")) continue;
    if (argsOnly && v.declarationTokenPos != null && f.location && v.declarationTokenPos > (f.location.tokenPos ?? 0) && v.name !== "this") continue;
    try { out[v.name] = await val(v.value); } catch { out[v.name] = ["?", "?"]; }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}
function headLine(lines, name, cur) {
  const nm = name.split(".").pop();
  if (name === "fungsi anonim") return cur;
  if (name.startsWith("new ")) {
    const c = name.slice(4);
    for (let i = 0; i < lines.length; i++) if (new RegExp(`^\\s*(const\\s+)?${c}\\s*\\(`).test(lines[i])) return i + 1;
    for (let i = 0; i < lines.length; i++) if (new RegExp(`\\bclass\\s+${c}\\b`).test(lines[i])) return i + 1;
    return cur;
  }
  for (let i = 0; i < lines.length; i++) {
    if (new RegExp(`^\\s*(?:(?:static|final|Future<[^>]*>|void|int|double|String|bool|num|dynamic|List<[^>]*>|Map<[^>]*>|[A-Z]\\w*(?:<[^>]*>)?\\??)\\s+)*${nm}\\s*\\(`).test(lines[i]) && !/;\s*$/.test(lines[i])) return i + 1;
  }
  return cur;
}
const SRC = readFileSync(path.join(DIR, "main.dart"), "utf8").split("\n");
let prev = [];
let prevSnap = null;
async function snapshot(st, k, ln) {
  const top = st[st.length - 1];
  const main = st.find(isMain) ?? st[0];
  const s = { ln: ln ?? top.location.line, fn: isMain(top) ? "" : fname(top), g: await frameVars(main), o: readOut(), depth: st.length };
  if (!isMain(top)) s.l = await frameVars(top, k === "enter");
  if (k) s.k = k;
  return s;
}
let guard = 0;
let step = "Into";
await call("resume", { isolateId: iso, step: "Into" });
try {
  for (;;) {
    if (++guard > MAX * 40) { res.cut = true; break; }
    const ev = await Promise.race([nextEv(), exited.then(() => ({ kind: "Exited" }))]);
    if (ev.kind === "PauseExit" || ev.kind === "Exited") break;
    if (!ev.kind.startsWith("Pause")) continue;
    const stack = await R("getStack", { isolateId: iso, limit: 40 });
    if (process.env.RK_DEBUG) console.error(ev.kind, (stack.frames || []).slice(0, 3).map((f) => `${f.kind}:${f.code?.name}@${f.location?.line}`).join(" < "));
    const ours = (stack.frames || []).filter(userFrame).reverse(); // luar -> dalam
    const top0 = (stack.frames || [])[0];
    if (ev.kind === "PauseException") {
      if (ours.length) res.steps.push(await snapshot(ours, "error"));
      let msg = ev.exception?.valueAsString ?? "";
      try {
        const r = await R("invoke", { isolateId: iso, targetId: ev.exception.id, selector: "toString", argumentIds: [] });
        msg = r?.valueAsString ?? msg;
      } catch {}
      const cls = ev.exception?.classRef?.name ?? "Exception";
      res.err = [cls.replace(/^_/, ""), String(msg).replace(new RegExp(`^${cls.replace(/^_/, "")}:\\s*`), "")];
      break;
    }
    if (top0 && userFrame(top0) && fname(top0) === "fungsi anonim" && stack.frames[1] && !userFrame(stack.frames[1])) {
      // fungsi anonim yang dipanggil pustaka (where, map, forEach di dart:core) dilewati, seperti lambda LINQ di C#
      await call("resume", { isolateId: iso, step: "Out" });
      continue;
    }
    if (!ours.length || !top0 || !userFrame(top0)) {
      // di dalam pembungkus print atau pustaka: lanjutkan sampai kembali ke kode pelajar
      await call("resume", { isolateId: iso, step: ours.length ? "Out" : "Into" });
      continue;
    }
    const keys = ours.map((f, i) => `${i}:${fname(f)}`);
    let cp = 0;
    while (cp < Math.min(prev.length, keys.length) && prev[cp] === keys[cp]) cp++;
    while (prev.length > cp) {
      const gone = prev.pop();
      if (/:__rkMain$/.test(gone)) continue; // main berlanjut setelah await di tumpukan baru: bukan keluar fungsi
      if (prevSnap && res.steps.length < MAX) res.steps.push({ ...prevSnap, k: "leave", ret: null });
    }
    for (let j = cp; j < keys.length; j++) {
      if (isMain(ours[j])) continue;
      const nm = fname(ours[j]);
      if (res.steps.length < MAX) res.steps.push(await snapshot(ours.slice(0, j + 1), "enter", headLine(SRC, nm, ours[j].location.line)));
    }
    prev = keys;
    if (res.steps.length >= MAX) { res.cut = true; break; }
    const top = ours[ours.length - 1];
    const line = top.location.line;
    const s = await snapshot(ours);
    const last = res.steps[res.steps.length - 1];
    if (last && last.k == null && last.ln === line && last.depth === ours.length) res.steps[res.steps.length - 1] = s;
    else res.steps.push(s);
    prevSnap = s;
    await call("resume", { isolateId: iso, step: "Into" });
  }
} catch (e) {
  res.stderr += String(e?.stack ?? e);
}
try { await Promise.race([call("resume", { isolateId: iso }), exited]); } catch {}
const code = await Promise.race([exited, new Promise((r) => setTimeout(() => { p.kill("SIGKILL"); r(null); }, 3000))]);
clearTimeout(timer);
res.exit = code;
res.stderr += se;
if (!res.err) {
  const m = se.match(/Unhandled exception:\n(.*)/);
  if (m) res.err = ["Exception", m[1].trim()];
}
done(0);
