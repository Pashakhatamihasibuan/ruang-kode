/* Mesin JavaScript/TypeScript untuk game Ruang Kode (iframe sandbox /lab/js).
   Memakai inti pelacak yang sama dengan build (jstrace-core.js), dengan lingkungan browser:
   kode siswa jalan di realm iframe ini (dibuang setelah setiap program), jam timer virtual, dan
   tiruan util.inspect / console Node agar keluarannya sama seperti rekaman bawaan.
   Kompiler TypeScript (±1,5 MB) baru dimuat saat siswa pertama kali menekan Jalankan. */
(() => {
  "use strict";
  // simpan fungsi asli sebelum kode siswa menggantinya (setTimeout virtual, Date.now, fetch tiruan)
  const native = { setTimeout: self.setTimeout.bind(self), post: parent.postMessage.bind(parent), MessageChannel: self.MessageChannel };
  const post = (m) => native.post(Object.assign({ rkJs: 1 }, m), "*");
  const load = (src) => new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error("Berkas mesin JavaScript gagal dimuat. Periksa koneksi lalu coba lagi."));
    document.head.appendChild(s);
  });

  /* ---------------- tiruan util.inspect (format Node) ---------------- */
  const tag = (v) => Object.prototype.toString.call(v).slice(8, -1);
  const IDENT = /^[a-zA-Z_][a-zA-Z_0-9]*$/;
  const promiseInfo = new WeakMap(); // p -> {s: "pending"|"fulfilled"|"rejected", v}

  function quote(s) {
    let q = "'";
    if (s.includes("'")) { if (!s.includes('"')) q = '"'; else if (!s.includes("`") && !s.includes("${")) q = "`"; }
    const esc = s.replace(/[\\\x00-\x1f\x7f]/g, (c) => ({ "\\": "\\\\", "\n": "\\n", "\t": "\\t", "\r": "\\r", "\b": "\\b", "\f": "\\f", "\v": "\\v" }[c] || "\\x" + c.charCodeAt(0).toString(16).padStart(2, "0")));
    return q + (q === "'" ? esc.replace(/'/g, "\\'") : esc) + q;
  }
  function fnName(v) {
    const src = Function.prototype.toString.call(v);
    if (/^class[\s{]/.test(src)) {
      const ext = Object.getPrototypeOf(v);
      return `[class ${v.name || "(anonymous)"}${ext && ext.name ? ` extends ${ext.name}` : ""}]`;
    }
    const t = tag(v);
    const kind = t === "AsyncFunction" ? "AsyncFunction" : t === "GeneratorFunction" ? "GeneratorFunction" : t === "AsyncGeneratorFunction" ? "AsyncGeneratorFunction" : "Function";
    return v.name ? `[${kind}: ${v.name}]` : `[${kind} (anonymous)]`;
  }
  /** Nama konstruktor seperti util.inspect: cari properti constructor (nilai, bukan getter) di rantai prototipe. */
  function ctorName(v) {
    let o = v;
    try {
      while (o !== null && o !== undefined) {
        const d = Object.getOwnPropertyDescriptor(o, "constructor");
        if (d && typeof d.value === "function" && d.value.name !== "" && v instanceof d.value) return d.value.name;
        o = Object.getPrototypeOf(o);
      }
    } catch { return ""; }
    return Object.getPrototypeOf(v) === null ? null : "";
  }
  function prefixOf(v, ctor, fallback) {
    let t = "";
    try { t = v[Symbol.toStringTag]; } catch { /* abaikan */ }
    const c = ctor === null ? `[${fallback}: null prototype]` : ctor || fallback;
    return typeof t === "string" && t !== "" && t !== (ctor || "") ? `${c} [${t}]` : c;
  }
  function isBelow(ctx, out, start, base) {
    let total = out.length + start;
    if (total + out.length > ctx.breakLength) return false;
    for (const o of out) { total += o.length; if (total > ctx.breakLength) return false; }
    return base === "" || !base.includes("\n");
  }
  function group(ctx, output, value) {
    let totalLength = 0, maxLength = 0, i = 0;
    let outputLength = output.length;
    if (ctx.extra) outputLength--;
    const sep = 2;
    const dataLen = new Array(outputLength);
    for (; i < outputLength; i++) { const len = output[i].length; dataLen[i] = len; totalLength += len + sep; if (maxLength < len) maxLength = len; }
    const actualMax = maxLength + sep;
    if (actualMax * 3 + ctx.ind < ctx.breakLength && (totalLength / actualMax > 5 || maxLength <= 6)) {
      const averageBias = Math.sqrt(actualMax - totalLength / output.length);
      const biasedMax = Math.max(actualMax - 3 - averageBias, 1);
      const columns = Math.min(Math.round(Math.sqrt(2.5 * biasedMax * outputLength) / biasedMax), Math.floor((ctx.breakLength - ctx.ind) / actualMax), ctx.compact * 4, 15);
      if (columns <= 1) return output;
      const tmp = [], maxLine = [];
      for (let c = 0; c < columns; c++) {
        let lineLength = 0;
        for (let j = c; j < output.length; j += columns) if (dataLen[j] > lineLength) lineLength = dataLen[j];
        maxLine.push(lineLength + sep);
      }
      let padStart = true;
      if (value !== undefined) for (let k = 0; k < output.length; k++) if (typeof value[k] !== "number" && typeof value[k] !== "bigint") { padStart = false; break; }
      for (let k = 0; k < outputLength; k += columns) {
        const max = Math.min(k + columns, outputLength);
        let str = "", j = k;
        for (; j < max - 1; j++) { const p = maxLine[j - k]; str += padStart ? `${output[j]}, `.padStart(p, " ") : `${output[j]}, `.padEnd(p, " "); }
        str += padStart ? output[j].padStart(maxLine[j - k] - sep, " ") : output[j];
        tmp.push(str);
      }
      if (ctx.extra) tmp.push(output[outputLength]);
      return tmp;
    }
    return output;
  }
  function reduce(ctx, output, base, braces, isArr, depth, value) {
    if (ctx.compact !== true) {
      const entries = output.length;
      if (isArr && entries > 6) output = group(ctx, output, value);
      if (ctx.cur - depth < ctx.compact && entries === output.length) {
        const start = output.length + ctx.ind + braces[0].length + base.length + 10;
        if (isBelow(ctx, output, start, base)) {
          const j = output.join(", ");
          if (!j.includes("\n")) return `${base ? `${base} ` : ""}${braces[0]} ${j} ${braces[1]}`;
        }
      }
      const ind = `\n${" ".repeat(ctx.ind)}`;
      return `${base ? `${base} ` : ""}${braces[0]}${ind}  ${output.join(`,${ind}  `)}${ind}${braces[1]}`;
    }
    if (isBelow(ctx, output, 0, base)) return `${braces[0]}${base ? ` ${base}` : ""} ${output.join(", ")} ${braces[1]}`;
    const ind = " ".repeat(ctx.ind);
    const ln = base === "" && braces[0].length === 1 ? " " : `${base ? ` ${base}` : ""}\n${ind}  `;
    return `${braces[0]}${ln}${output.join(`,\n${ind}  `)} ${braces[1]}`;
  }
  function key(k) { return typeof k === "symbol" ? `[${k.toString()}]` : IDENT.test(k) ? k : quote(k); }
  function prop(ctx, obj, k, depth) {
    const d = Object.getOwnPropertyDescriptor(obj, k);
    let val;
    if (d && "value" in d) { ctx.ind += 2; val = fmt(ctx, d.value, depth + 1); ctx.ind -= 2; }
    else if (d) val = d.get ? (d.set ? "[Getter/Setter]" : "[Getter]") : d.set ? "[Setter]" : "undefined";
    else val = "undefined";
    return `${key(k)}: ${val}`;
  }
  function fmt(ctx, v, depth) {
    if (v === null) return "null";
    const t = typeof v;
    if (t === "string") return depth === 0 && ctx.raw ? v : quote(ctx.maxStr < v.length ? v.slice(0, ctx.maxStr) : v) + (ctx.maxStr < v.length ? `... ${v.length - ctx.maxStr} more character${v.length - ctx.maxStr > 1 ? "s" : ""}` : "");
    if (t === "number") return Object.is(v, -0) ? "-0" : String(v);
    if (t === "bigint") return `${v}n`;
    if (t === "boolean" || t === "undefined") return String(v);
    if (t === "symbol") return v.toString();
    if (ctx.seen.includes(v)) { ctx.circ = true; return "[Circular *1]"; }
    const T = tag(v);
    if (t === "function") {
      const keys = Object.keys(v);
      const base = fnName(v);
      if (!keys.length || depth > ctx.depth) return base;
      return fmtObj(ctx, v, depth, keys, base, ["{", "}"]);
    }
    if (T === "Error" || v instanceof Error) {
      const s = `${v.name || "Error"}: ${v.message}`;
      return depth === 0 ? `${s}\n    at <anonymous>` : `[${s}]`;
    }
    if (T === "Date") return isNaN(v.getTime()) ? "Invalid Date" : v.toISOString();
    if (T === "RegExp") return RegExp.prototype.toString.call(v);
    if (T === "Promise") {
      const pi = promiseInfo.get(v);
      if (depth > ctx.depth) return "[Promise]";
      if (!pi || pi.s === "pending") return "Promise { <pending> }";
      ctx.seen.push(v); ctx.ind += 2;
      const inner = fmt(ctx, pi.v, depth + 1);
      ctx.ind -= 2; ctx.seen.pop();
      return pi.s === "rejected" ? `Promise { <rejected> ${inner} }` : `Promise { ${inner} }`;
    }
    if (T === "WeakMap" || T === "WeakSet") return `${T} { <items unknown> }`;
    if (T === "ArrayBuffer" || T === "SharedArrayBuffer") {
      if (depth > ctx.depth) return `[${T}]`;
      const u = new Uint8Array(v);
      const hex = [...u.slice(0, 50)].map((x) => x.toString(16).padStart(2, "0")).join(" ") + (u.length > 50 ? ` ... ${u.length - 50} more byte${u.length - 50 > 1 ? "s" : ""}` : "");
      return reduce(ctx, [`[Uint8Contents]: <${hex}>`, `byteLength: ${v.byteLength}`], "", [`${T} {`, "}"], false, depth, undefined);
    }
    const ctor = ctorName(v);
    if (Array.isArray(v) || (ArrayBuffer.isView(v) && T !== "DataView")) {
      const typed = !Array.isArray(v);
      const prefix = typed ? `${ctor || T}(${v.length}) ` : ctor !== "Array" ? `${prefixOf(v, ctor, "Array")}(${v.length}) ` : "";
      if (depth > ctx.depth) return typed ? `[${ctor || T}]` : "[Array]";
      if (!v.length && !Object.keys(v).length) return `${prefix}[]`;
      ctx.seen.push(v); ctx.cur = depth;
      const out = [];
      const n = Math.min(v.length, ctx.maxArr);
      ctx.ind += 2;
      let holes = 0;
      const flush = () => { if (holes) { out.push(`<${holes} empty item${holes > 1 ? "s" : ""}>`); holes = 0; } };
      for (let i = 0; i < n; i++) {
        if (!typed && !Object.prototype.hasOwnProperty.call(v, i)) { holes++; continue; }
        flush();
        out.push(fmt(ctx, v[i], depth + 1));
      }
      flush();
      ctx.ind -= 2;
      const extra = v.length > n;
      if (extra) out.push(`... ${v.length - n} more item${v.length - n > 1 ? "s" : ""}`);
      if (!typed) for (const k of Object.keys(v)) if (!/^\d+$/.test(k)) out.push(prop(ctx, v, k, depth));
      ctx.seen.pop();
      ctx.extra = extra;
      const r = reduce(ctx, out, "", [`${prefix}[`, "]"], true, depth, v);
      ctx.extra = false;
      return r;
    }
    if (T === "Map" || T === "Set") {
      const name = ctor && ctor !== T ? `${ctor} [${T}]` : T;
      const size = v.size;
      if (depth > ctx.depth) return `[${T}]`;
      if (!size) return `${name}(0) {}`;
      ctx.seen.push(v); ctx.cur = depth; ctx.ind += 2;
      const out = [];
      let c = 0;
      if (T === "Map") for (const [k, x] of v) { if (c++ >= ctx.maxArr) break; out.push(`${fmt(ctx, k, depth + 1)} => ${fmt(ctx, x, depth + 1)}`); }
      else for (const x of v) { if (c++ >= ctx.maxArr) break; out.push(fmt(ctx, x, depth + 1)); }
      ctx.ind -= 2; ctx.seen.pop();
      if (size > ctx.maxArr) out.push(`... ${size - ctx.maxArr} more item${size - ctx.maxArr > 1 ? "s" : ""}`);
      return reduce(ctx, out, "", [`${name}(${size}) {`, "}"], false, depth, undefined);
    }
    const keys = [...Object.keys(v), ...Object.getOwnPropertySymbols(v).filter((s) => Object.prototype.propertyIsEnumerable.call(v, s))];
    const pre = prefixOf(v, ctor, "Object");
    const base = pre === "Object" ? "" : pre;
    if (depth > ctx.depth) return `[${ctor === null ? "Object: null prototype" : ctor || T || "Object"}]`;
    if (!keys.length) return base ? `${base} {}` : "{}";
    return fmtObj(ctx, v, depth, keys, "", [base ? `${base} {` : "{", "}"]);
  }
  function fmtObj(ctx, v, depth, keys, base, braces) {
    ctx.seen.push(v); ctx.cur = depth;
    const out = keys.map((k) => prop(ctx, v, k, depth));
    ctx.seen.pop();
    return reduce(ctx, out, base, braces, false, depth, undefined);
  }
  function inspect(v, o = {}) {
    const ctx = {
      depth: o.depth === undefined ? 2 : o.depth === null ? Infinity : o.depth,
      breakLength: o.breakLength === undefined ? 80 : o.breakLength,
      compact: o.compact === undefined ? 3 : o.compact,
      maxArr: o.maxArrayLength === undefined ? 100 : o.maxArrayLength,
      maxStr: o.maxStringLength === undefined ? 10000 : o.maxStringLength,
      ind: 0, cur: 0, seen: [], circ: false, extra: false, raw: false,
    };
    const s = fmt(ctx, v, 0);
    return ctx.circ ? `<ref *1> ${s}` : s;
  }

  /* ---------------- tiruan console Node ---------------- */
  function format(args) {
    const parts = [];
    let i = 0;
    if (typeof args[0] === "string" && args.length > 1 && /%[sdifjoOc%]/.test(args[0])) {
      i = 1;
      parts.push(args[0].replace(/%([sdifjoOc%])/g, (m, c) => {
        if (c === "%") return "%";
        if (i >= args.length) return m;
        const a = args[i++];
        switch (c) {
          case "s": return typeof a === "string" ? a : typeof a === "bigint" ? `${a}n` : typeof a === "object" && a !== null ? inspect(a, { depth: 0 }) : String(a);
          case "d": case "i": { const n = typeof a === "bigint" ? a : c === "i" ? parseInt(a) : Number(a); return typeof n === "bigint" ? `${n}n` : String(n); }
          case "f": return String(parseFloat(a));
          case "j": try { return JSON.stringify(a); } catch { return "[Circular]"; }
          case "o": return inspect(a, { depth: 4 });
          case "O": return inspect(a);
          case "c": return "";
        }
        return m;
      }));
    }
    for (; i < args.length; i++) parts.push(typeof args[i] === "string" ? args[i] : inspect(args[i]));
    return parts.join(" ");
  }
  function makeConsole(write, now) {
    let indent = "";
    const counts = new Map(), timers = new Map();
    const line = (s) => write(indent ? s.split("\n").map((x) => indent + x).join("\n") + "\n" : s + "\n");
    const log = (...a) => line(format(a));
    const table = (data, cols) => {
      if (data === null || typeof data !== "object") return log(data);
      const rows = data instanceof Map ? [...data.entries()].map(([k, v]) => [inspect(k), v]) : Object.keys(data).map((k) => [k, data[k]]);
      const head = ["(index)"];
      const valCol = rows.some(([, v]) => v === null || typeof v !== "object");
      for (const [, v] of rows) if (v && typeof v === "object") for (const k of Object.keys(v)) if (!head.includes(k) && (!cols || cols.includes(k))) head.push(k);
      if (valCol) head.push("Values");
      const cell = (x) => inspect(x, { depth: 0, breakLength: Infinity });
      const body = rows.map(([k, v]) => head.map((h, j) => j === 0 ? String(k) : h === "Values" ? (v === null || typeof v !== "object" ? cell(v) : "") : v && typeof v === "object" && Object.prototype.hasOwnProperty.call(v, h) ? cell(v[h]) : ""));
      const w = head.map((h, j) => Math.max(h.length, ...body.map((r) => r[j].length)) + 2);
      const bar = (l, m, r) => l + w.map((n) => "─".repeat(n)).join(m) + r;
      const row = (r) => "│" + r.map((c, j) => " " + c.padEnd(w[j] - 1)).join("│") + "│";
      line([bar("┌", "┬", "┐"), row(head), bar("├", "┼", "┤"), ...body.map(row), bar("└", "┴", "┘")].join("\n"));
    };
    return {
      log, info: log, debug: log, warn: log, error: log, table,
      dir: (o, opt) => line(inspect(o, opt || {})),
      trace: (...a) => line(`Trace${a.length ? ": " + format(a) : ""}\n    at <anonymous>`),
      assert: (c, ...a) => { if (!c) line(a.length ? `Assertion failed: ${format(a)}` : "Assertion failed"); },
      group: (...a) => { if (a.length) log(...a); indent += "  "; },
      groupCollapsed: (...a) => { if (a.length) log(...a); indent += "  "; },
      groupEnd: () => { indent = indent.slice(0, -2); },
      count: (l = "default") => { const n = (counts.get(l) || 0) + 1; counts.set(l, n); line(`${l}: ${n}`); },
      countReset: (l = "default") => { counts.set(l, 0); },
      time: (l = "default") => { timers.set(l, now()); },
      timeLog: (l = "default", ...a) => { if (timers.has(l)) line(`${l}: ${(now() - timers.get(l)).toFixed(3)}ms${a.length ? " " + format(a) : ""}`); },
      timeEnd: (l = "default") => { if (timers.has(l)) { line(`${l}: ${(now() - timers.get(l)).toFixed(3)}ms`); timers.delete(l); } },
    };
  }

  /* ---------------- pemeriksa tipe TypeScript ---------------- */
  let libText = null;
  const libSf = new Map();
  async function libs() {
    if (libText) return libText;
    if (!self.RK_TSLIB) await load("/lab/ts/libs.js");
    libText = self.RK_TSLIB;
    return libText;
  }
  async function typecheck(code) {
    const ts = self.ts;
    const L = await libs();
    const opts = { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleDetection: ts.ModuleDetectionKind.Force,
      lib: ["lib.es2024.d.ts", "lib.dom.d.ts"], noEmit: true, types: [], skipLibCheck: true, noUnusedLocals: false };
    const F = "/main.ts";
    const base = (f) => f.split("/").pop();
    const host = {
      getSourceFile: (f, lv) => {
        if (f === F) return ts.createSourceFile(f, code, lv, true);
        const n = base(f);
        if (!(n in L)) return undefined;
        if (!libSf.has(n)) libSf.set(n, ts.createSourceFile(f, L[n], lv, true));
        return libSf.get(n);
      },
      getDefaultLibFileName: () => "/lib/lib.d.ts",
      getDefaultLibLocation: () => "/lib",
      writeFile: () => {},
      getCurrentDirectory: () => "/",
      getCanonicalFileName: (f) => f,
      useCaseSensitiveFileNames: () => true,
      getNewLine: () => "\n",
      fileExists: (f) => f === F || base(f) in L,
      readFile: (f) => (f === F ? code : L[base(f)]),
      directoryExists: () => true,
      getDirectories: () => [],
    };
    const prog = ts.createProgram([F], opts, host);
    const d = [...prog.getSyntacticDiagnostics(), ...prog.getSemanticDiagnostics()].find((x) => x.file && x.file.fileName === F && x.category === ts.DiagnosticCategory.Error);
    if (!d) return null;
    return { err: [`TS${d.code}`, ts.flattenDiagnosticMessageText(d.messageText, " ")], ln: d.file.getLineAndCharacterOfPosition(d.start).line + 1 };
  }

  /* ---------------- status Promise secara sinkron ----------------
     Node bisa membaca status Promise kapan saja (util.inspect). Browser tidak, jadi status dicatat saat
     resolve/reject dipanggil dan saat handler then selesai. Urutan microtask tidak berubah. */
  const thenable = (x) => x !== null && (typeof x === "object" || typeof x === "function") && typeof x.then === "function";
  function mark(p, s, v) {
    const i = promiseInfo.get(p);
    if (i && i.s !== "pending") return;
    if (i) { i.s = s; i.v = v; } else promiseInfo.set(p, { s, v });
  }
  function trackPromises(w) {
    const P = w.Promise;
    const rawThen = P.prototype.then;
    Object.defineProperty(P.prototype, "then", { configurable: true, writable: true, value: function then(a, b) {
      let derived = null;
      const wa = typeof a === "function" ? function (v) {
        let r;
        try { r = a.call(this, v); } catch (e) { if (derived) mark(derived, "rejected", e); throw e; }
        if (derived && !thenable(r)) mark(derived, "fulfilled", r);
        return r;
      } : function (v) { if (derived) mark(derived, "fulfilled", v); return v; };
      const wb = typeof b === "function" ? function (e) {
        let r;
        try { r = b.call(this, e); } catch (x) { if (derived) mark(derived, "rejected", x); throw x; }
        if (derived && !thenable(r)) mark(derived, "fulfilled", r);
        return r;
      } : function (e) { if (derived) mark(derived, "rejected", e); throw e; };
      derived = rawThen.call(this, wa, wb);
      return derived;
    } });
    const wrapStatic = (name, s) => {
      const f = P[name];
      Object.defineProperty(P, name, { configurable: true, writable: true, value: { [name](v) {
        const p = f.call(this, v);
        if (s === "rejected" || !thenable(v)) mark(p, s, v);
        return p;
      } }[name] });
    };
    wrapStatic("resolve", "fulfilled");
    wrapStatic("reject", "rejected");
    w.Promise = new Proxy(P, {
      construct(t, args, nt) {
        const ex = args[0];
        let p = null, early = null, done = false;
        const set = (s, v) => { if (done) return; done = true; if (p) mark(p, s, v); else early = [s, v]; };
        const wex = typeof ex === "function" ? function (res, rej) {
          return ex.call(this, (v) => { if (!thenable(v)) set("fulfilled", v); else done = true; return res(v); }, (e) => { set("rejected", e); return rej(e); });
        } : ex;
        p = Reflect.construct(t, [wex], nt === w.Promise ? t : nt);
        if (early) mark(p, early[0], early[1]);
        return p;
      },
    });
  }

  /* ---------------- realm ----------------
     Kode siswa jalan di realm iframe ini sendiri. Iframe dibuang setelah setiap program
     (lihat src/game/jstrace.ts), jadi tidak ada sisa global yang terbawa ke program berikutnya. */
  function realm(rt, api) {
    const w = self;
    for (const k of Object.keys(rt)) w[k] = rt[k];
    trackPromises(w);
    w.performance = { now: () => rt.__now() };
    w.__api = api;
    const st = { pending: [], handler: null };
    w.addEventListener("unhandledrejection", (ev) => {
      ev.preventDefault();
      if (st.handler) st.handler(ev.reason); else st.pending.push(ev.reason);
    });
    return {
      exec: (src) => (0, eval)(src),
      compile: (src) => new Function(src),
      get Promise() { return w.Promise; },
      win: w, st,
    };
  }
  const drain = () => new Promise((r) => { const c = new native.MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

  let tracer = null;
  let lastRealm = null;
  async function ensure(id, lang) {
    if (!self.ts) { post({ id, status: "Memuat mesin JavaScript (sekali saja, sekitar 1,5 MB)…" }); await load("/lab/ts/typescript.js"); }
    if (!self.RK_JSTRACE) await load("/lab/jstrace-core.js");
    if (lang === "ts" && !libText) { post({ id, status: "Memuat daftar tipe TypeScript…" }); await libs(); }
    if (!tracer) {
      tracer = self.RK_JSTRACE({
        ts: self.ts,
        inspect,
        typecheck,
        pState: (p) => { const i = promiseInfo.get(p); return i && i.s === "pending" ? "pending" : "settled"; },
        watch: (p) => {
          if (!p || tag(p) !== "Promise" || promiseInfo.has(p)) return;
          promiseInfo.set(p, { s: "pending" });
          const raw = lastRealm && lastRealm.win.__rawThen;
          try { (raw || p.then).call(p, (v) => mark(p, "fulfilled", v), (e) => mark(p, "rejected", e)); } catch { /* abaikan */ }
        },
        makeConsole: (write) => makeConsole(write, () => (lastRealm ? lastRealm.win.__now() : 0)),
        realm: (rt, api) => (lastRealm = realm(rt, api)),
        drain,
      });
    }
  }

  addEventListener("message", async (e) => {
    const d = e.data;
    if (e.source !== parent || !d || !d.rkJsTrace) return;
    const id = d.id;
    try {
      await ensure(id, d.lang);
      post({ id, status: "Menjalankan kodemu…" });
      const r = await tracer.run(d.code, d.lang === "ts" ? "ts" : "js", d.api || null);
      if (r.realm) {
        // Promise yang ditolak tanpa penanganan dicatat sebagai error, seperti di Node
        await drain(); await drain();
        r.realm.st.handler = r.unhandled;
        for (const x of r.realm.st.pending) r.unhandled(x);
        r.realm.st.pending = [];
        await new Promise((ok) => native.setTimeout(ok, 20));
      }
      post({ id, done: 1, trace: JSON.stringify(r.result) });
    } catch (err) {
      post({ id, done: 1, fail: (err && err.message) || String(err) });
    }
  });
  post({ ready: 1 });
})();
