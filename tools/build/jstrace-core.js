/* Inti pelacak JavaScript/TypeScript Ruang Kode, dipakai bersama oleh build (jstrace.mjs, Node + vm)
   dan browser (/lab/js-boot.js, iframe). Semua yang bergantung pada lingkungan datang lewat env:
     env.ts            kompiler TypeScript
     env.inspect       util.inspect atau tiruannya
     env.typecheck     (code) -> null | {err, ln} (boleh async)
     env.pState(p)     "pending" | "settled"
     env.watch(p)      opsional: mulai memantau status Promise
     env.makeConsole   (write) -> objek console
     env.realm(rt,api) -> {exec(src, ms), compile(src), Promise}
     env.drain()       Promise yang selesai setelah semua microtask di realm habis */
var RK_JSTRACE = function (env) {
const ts = env.ts;
const MAX_STEPS = 400;
const ASYNC_RX = /setTimeout|setInterval|Promise|async\b|await\b|queueMicrotask|fetch\(|\.then\(/;

/* ---------------- instrumen ---------------- */
function instrument(code, lang) {
  const sf = ts.createSourceFile(lang === "ts" ? "a.ts" : "a.js", code, ts.ScriptTarget.Latest, true, lang === "ts" ? ts.ScriptKind.TS : ts.ScriptKind.JS);
  if (sf.parseDiagnostics?.length) {
    const d = sf.parseDiagnostics[0];
    const ln = sf.getLineAndCharacterOfPosition(d.start).line + 1;
    return { syntax: ["SyntaxError", ts.flattenDiagnosticMessageText(d.messageText, " ")], ln };
  }
  const edits = [];
  let seq = 0;
  const ins = (pos, text, close = false) => edits.push({ pos, text, seq: seq++, close });
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const endLine = (n) => sf.getLineAndCharacterOfPosition(n.end).line + 1;
  const src = (n) => code.slice(n.getStart(sf), n.end);
  const info = {};

  const names = (b, out) => {
    if (!b) return;
    if (ts.isIdentifier(b)) out.add(b.text);
    else if (ts.isObjectBindingPattern(b) || ts.isArrayBindingPattern(b)) for (const e of b.elements) if (!ts.isOmittedExpression(e)) names(e.name, out);
  };
  const isFn = (n) => ts.isFunctionLike(n) && !!n.body;
  const typeOnly = (n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || (ts.isImportDeclaration(n) && n.importClause?.isTypeOnly) ||
    ts.isModuleDeclaration(n) || (n.modifiers || []).some((m) => m.kind === ts.SyntaxKind.DeclareKeyword) || (ts.isFunctionDeclaration(n) && !n.body);
  const declIn = (stmts, out) => {
    for (const s of stmts) {
      if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) names(d.name, out);
      else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s)) && s.name) out.add(s.name.text);
      else if (ts.isLabeledStatement(s)) declIn([s.statement], out);
    }
  };
  const varsDeep = (node, out) => {
    const walk = (n) => {
      if (n !== node && isFn(n)) return;
      if (ts.isVariableDeclarationList(n) && !(n.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const))) for (const d of n.declarations) names(d.name, out);
      ts.forEachChild(n, walk);
    };
    walk(node);
  };
  /** Nama yang terlihat di titik node: {loc: nama di fungsi terdekat, inFn} */
  const scopeAt = (node) => {
    const out = new Set();
    let n = node.parent, prev = node;
    while (n) {
      if (ts.isBlock(n) || ts.isSourceFile(n) || ts.isCaseClause(n) || ts.isDefaultClause(n) || ts.isModuleBlock(n)) declIn(n.statements, out);
      if ((ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n)) && n.initializer && ts.isVariableDeclarationList(n.initializer) && prev !== n.initializer)
        for (const d of n.initializer.declarations) names(d.name, out);
      if (ts.isCatchClause(n) && n.variableDeclaration) names(n.variableDeclaration.name, out);
      if (isFn(n)) {
        if (usesThis(n)) out.add("this");
        for (const p of n.parameters) if (!(ts.isIdentifier(p.name) && p.name.text === "this")) names(p.name, out);
        varsDeep(n.body, out);
        if ((ts.isFunctionExpression(n) || ts.isClassExpression?.(n)) && n.name) out.add(n.name.text);
        return { set: out, inFn: true };
      }
      if (ts.isSourceFile(n)) varsDeep(n, out);
      prev = n;
      n = n.parent;
    }
    return { set: out, inFn: false };
  };
  const usesThis = (fn) => !ts.isArrowFunction(fn) && /\bthis\b/.test(fn.body.getText(sf));
  const getter = (set) => `()=>__v({${[...set].filter((k) => !k.startsWith("__")).map((k) => `${JSON.stringify(k)}:()=>${k}`).join(",")}})`;
  const G = (node) => getter(scopeAt(node).set);

  const kindOf = (s) => {
    if (ts.isIfStatement(s)) return "if";
    if (ts.isWhileStatement(s) || ts.isDoStatement(s)) return "while";
    if (ts.isForStatement(s)) return "for";
    if (ts.isForOfStatement(s) || ts.isForInStatement(s)) return "for";
    if (ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) return "def";
    if (ts.isReturnStatement(s)) return "return";
    if (ts.isBreakStatement(s)) return "break";
    if (ts.isContinueStatement(s)) return "continue";
    if (ts.isSwitchStatement(s)) return "switch";
    if (ts.isThrowStatement(s)) return "throw";
    if (ts.isTryStatement(s)) return "try";
    if (ts.isImportDeclaration(s)) return "import";
    if (ts.isVariableStatement(s)) return "assign";
    if (ts.isExpressionStatement(s)) {
      let e = s.expression;
      if (ts.isAwaitExpression(e)) e = e.expression;
      if (ts.isCallExpression(e)) return /^console\.(log|info|warn|error|table)$/.test(e.expression.getText(sf)) ? "print" : "call";
      if (ts.isBinaryExpression(e) && e.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && e.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return "assign";
      if (ts.isPostfixUnaryExpression(e) || ts.isPrefixUnaryExpression(e)) return "assign";
    }
    return "stmt";
  };
  const setInfo = (ln, d) => { if (!info[ln]) info[ln] = d; };

  const loopTarget = (s) => (ts.isLabeledStatement(s) ? loopTarget(s.statement) : s);
  const isLoop = (s) => ts.isForStatement(s) || ts.isForOfStatement(s) || ts.isForInStatement(s) || ts.isWhileStatement(s) || ts.isDoStatement(s);

  /** Sisipkan penanda langkah sebelum statement s (yang berada di daftar statement). */
  const mark = (s) => {
    if (typeOnly(s) || ts.isEmptyStatement(s)) return;
    const t = loopTarget(s);
    const ln = line(t);
    const k = kindOf(t);
    const d = { k };
    if (k === "if") d.cond = src(t.expression);
    if (ts.isWhileStatement(t)) d.cond = src(t.expression);
    if (ts.isForStatement(t)) d.cond = t.condition ? src(t.condition) : "true";
    if (ts.isForOfStatement(t) || ts.isForInStatement(t)) { d.var = t.initializer.getText(sf).replace(/^(const|let|var)\s+/, ""); d.iter = src(t.expression); d.of = 1; }
    setInfo(ln, d);
    // statement header pada perulangan ditangani oleh __w / __fo, tetapi tetap beri penanda sebelum loop
    if (ts.isDoStatement(t)) return; // do...while: langkah pertama ada di badan
    if (ts.isForStatement(t) || ts.isWhileStatement(t)) return; // kondisi di-hook sebagai langkah
    ins(s.getStart(sf), `__s(${ln},${G(s)},${JSON.stringify(k)});`);
  };
  /** Bungkus statement tunggal (bukan blok) agar punya penanda langkah. */
  const wrapBody = (b) => {
    if (!b || ts.isBlock(b)) return;
    ins(b.getStart(sf), "{");
    mark(b);
    ins(b.end, "}", true);
  };

  const fnName = (n) => {
    if (n.name && (ts.isIdentifier(n.name) || ts.isPrivateIdentifier(n.name) || ts.isStringLiteral(n.name))) return n.name.text;
    if (ts.isConstructorDeclaration(n)) return "constructor";
    const p = n.parent;
    if (p && ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) return p.name.text;
    if (p && ts.isPropertyAssignment(p) && p.name && ts.isIdentifier(p.name)) return p.name.text;
    if (p && ts.isPropertyDeclaration(p) && p.name) return p.name.getText(sf);
    if (p && ts.isBinaryExpression(p) && p.right === n) return p.left.getText(sf).split(".").pop();
    return `anonim baris ${line(n)}`;
  };

  const visit = (n) => {
    // daftar statement
    if (ts.isSourceFile(n) || ts.isBlock(n) || ts.isCaseClause(n) || ts.isDefaultClause(n) || ts.isModuleBlock(n)) {
      for (const s of n.statements) {
        mark(s);
        const t = loopTarget(s);
        if (isLoop(t) && !ts.isDoStatement(t)) {
          // setelah perulangan selesai (termasuk break): langkah header dengan c = false
          const ln = line(t);
          if (ts.isForOfStatement(t) || ts.isForInStatement(t)) ins(s.end, `;__fe(${ln},${G(s)});`);
        }
      }
    }
    if (ts.isIfStatement(n)) {
      ins(n.expression.getStart(sf), `__c(${line(n)},`);
      ins(n.expression.end, ")", true);
      wrapBody(n.thenStatement);
      if (n.elseStatement) wrapBody(n.elseStatement);
    }
    if (ts.isWhileStatement(n)) {
      const ln = line(n);
      ins(n.expression.getStart(sf), `__w(${ln},${G(n)},`);
      ins(n.expression.end, ")", true);
      wrapBody(n.statement);
    }
    if (ts.isDoStatement(n)) {
      const ln = endLine(n);
      setInfo(ln, { k: "while", cond: src(n.expression) });
      ins(n.expression.getStart(sf), `__w(${ln},${G(n)},`);
      ins(n.expression.end, ")", true);
      wrapBody(n.statement);
    }
    if (ts.isForStatement(n)) {
      const ln = line(n);
      const g = getter(scopeAt(n.statement).set);
      if (n.condition) { ins(n.condition.getStart(sf), `__w(${ln},${g},`); ins(n.condition.end, ")", true); }
      else {
        // for (;;): sisipkan kondisi true yang dilacak
        const semi = code.indexOf(";", n.initializer ? n.initializer.end : code.indexOf("(", n.getStart(sf)) + 1);
        ins(semi + 1, `__w(${ln},${g},true)`);
      }
      wrapBody(n.statement);
    }
    if (ts.isForOfStatement(n) || ts.isForInStatement(n)) {
      const ln = line(n);
      const g = getter(scopeAt(n.statement).set);
      if (ts.isBlock(n.statement)) ins(n.statement.getStart(sf) + 1, `__fo(${ln},${g});`);
      else { ins(n.statement.getStart(sf), `{__fo(${ln},${g});`); mark(n.statement); ins(n.statement.end, "}", true); }
    }
    if (ts.isLabeledStatement(n) && !isLoop(n.statement) && !ts.isBlock(n.statement)) wrapBody(n.statement);

    // fungsi
    if (isFn(n) && !ts.isClassStaticBlockDeclaration?.(n)) {
      const name = fnName(n);
      const ln = line(n);
      const params = new Set();
      if (usesThis(n)) params.add("this");
      for (const p of n.parameters) if (!(ts.isIdentifier(p.name) && p.name.text === "this")) names(p.name, params);
      const gp = getter(params);
      const head = `const __f=__enter(${JSON.stringify(name)},${ln},${gp});try{`;
      if (ts.isBlock(n.body)) {
        // jangan sisipkan sebelum direktif 'use strict'
        const first = n.body.statements[0];
        const dir = first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) ? first : null;
        if (!n.body.statements.length) ins(n.body.getStart(sf) + 1, head + `}finally{__leave(__f)}`);
        else {
          ins(dir ? dir.end : n.body.getStart(sf) + 1, head);
          ins(n.body.end - 1, `}finally{__leave(__f)}`, true);
        }
      } else {
        ins(n.body.getStart(sf), `{${head}return __ret(__f,(`);
        ins(n.body.end, `))}finally{__leave(__f)}}`, true);
      }
    }
    if (ts.isReturnStatement(n) && n.expression) {
      ins(n.expression.getStart(sf), "__ret(__f,(");
      ins(n.expression.end, "))", true);
    }
    if (ts.isAwaitExpression(n)) {
      ins(n.getStart(sf), "__rs(__fx(),");
      ins(n.expression.getStart(sf), "__pp(__fx(),(");
      ins(n.expression.end, ")))", true);
    }
    if (ts.isYieldExpression(n) && n.expression && !n.asteriskToken) {
      ins(n.getStart(sf), "__rs(__fx(),");
      ins(n.expression.getStart(sf), "__pp(__fx(),(");
      ins(n.expression.end, ")))", true);
    } else if (ts.isYieldExpression(n) && !n.expression) {
      ins(n.getStart(sf), "__rs(__fx(),");
      ins(n.end, "(__pp(__fx(),undefined)))", true);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);

  // getter global (nama di tingkat atas)
  const top = new Set();
  declIn(sf.statements, top);
  varsDeep(sf, top);
  edits.sort((a, b) => b.pos - a.pos || (a.close - b.close) || (a.close ? a.seq - b.seq : b.seq - a.seq));
  let out = code;
  for (const e of edits) out = out.slice(0, e.pos) + e.text + out.slice(e.pos);
  const pre = `(async function __main(){"use strict";const __f=__enter("",0,null);try{__G(${getter(top)});`;
  const post = `\n}finally{__leave(__f)}}).call(undefined)`;
  let js = pre + out + post, helpers = "";
  if (lang === "ts") {
    const r = ts.transpileModule(js, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, removeComments: false, useDefineForClassFields: true }, reportDiagnostics: false });
    js = r.outputText.replace(/^"use strict";\s*/, "").replace(/\nexport \{\};\s*$/, "").replace(/;\s*$/, "");
    // helper hasil transpile (mis. __esDecorate untuk decorator) diletakkan sebelum ekspresi utama
    const at = js.indexOf("(async function __main(");
    if (at > 0) { helpers = js.slice(0, at); js = js.slice(at); }
  }
  return { js, info, helpers };
}

/* ---------------- nilai ---------------- */
const short = (s, n = 40) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const insp = (v, d = 0) => env.inspect(v, { depth: d, breakLength: Infinity, maxArrayLength: 8, maxStringLength: 30, compact: true });
const T = (v, tag) => Object.prototype.toString.call(v) === `[object ${tag}]`;
function typeName(v) {
  if (v === null) return "null";
  const t = typeof v;
  if (t !== "object" && t !== "function") return t;
  if (t === "function") return /^class[\s{]/.test(Function.prototype.toString.call(v)) ? "class" : "function";
  if (Array.isArray(v)) return "array";
  if (T(v, "Map")) return "Map";
  if (T(v, "Set")) return "Set";
  if (T(v, "Promise")) return "Promise";
  if (T(v, "Error") || v instanceof Error) return "Error";
  if (T(v, "Date")) return "Date";
  if (T(v, "WeakMap")) return "WeakMap";
  if (T(v, "WeakSet")) return "WeakSet";
  if ((ArrayBuffer.isView(v) && !T(v, "DataView"))) return v.constructor?.name ?? "TypedArray";
  const proto = Object.getPrototypeOf(v);
  if (proto === null || proto.constructor?.name === "Object") return "object";
  const c = proto.constructor;
  if (c && typeof c === "function" && Function.prototype.toString.call(c).includes("__enter")) return "obj";
  return c?.name || "object";
}
/* Nomor identitas objek: dua variabel yang menunjuk objek yang sama mendapat nomor yang sama. */
const OIDS = new WeakMap();
let oidN = 0;
function oid(v) { let n = OIDS.get(v); if (n == null) { n = ++oidN; OIDS.set(v, n); } return n; }
function val(v) {
  const t = typeName(v);
  if (t === "Error") return [short(`${v.name}: ${v.message}`), "Error"];
  let r;
  try { r = t === "string" ? insp(v) : t === "function" ? `ƒ ${v.name || "anonim"}` : t === "class" ? `class ${v.name}` : insp(v, 1); } catch { r = String(t); }
  r = short(r.replace(/\s+/g, " "));
  try {
    if (t === "array" || t === "Set") {
      const arr = t === "Set" ? [...v] : v;
      return [r, t, { items: arr.slice(0, 9).map((x) => [short(insp(x), 18), typeName(x)]), n: arr.length, id: oid(v) }];
    }
    if (t === "object" || t === "Map") {
      const ent = t === "Map" ? [...v.entries()].map(([k, x]) => [insp(k), x]) : Object.entries(v);
      return [r, t, { pairs: ent.slice(0, 6).map(([k, x]) => [short(String(k), 14), short(insp(x), 18), typeName(x)]), n: ent.length, id: oid(v) }];
    }
    if (t === "obj") {
      const cls = Object.getPrototypeOf(v).constructor.name;
      return [`${cls} {…}`, "obj", { cls, attrs: Object.entries(v).slice(0, 5).map(([k, x]) => [k, short(insp(x), 18), typeName(x)]), id: oid(v) }];
    }
  } catch { /* abaikan */ }
  return [r, t];
}

/* ---------------- runtime ---------------- */
class Stop extends Error {}

async function run(code, lang, api) {
  const inst = instrument(code, lang);
  if (inst.syntax) return { result: { s: [{ ln: inst.ln, fn: "", g: {}, o: "", k: "error", err: inst.syntax }], o: "", err: inst.syntax, cut: false, fin: {} } };
  if (lang === "ts") {
    const tc = env.typecheck ? await env.typecheck(code) : null;
    if (tc) return { result: { s: [{ ln: tc.ln, fn: "", g: {}, o: "", k: "error", err: tc.err, tc: 1 }], o: "", err: tc.err, cut: false, fin: {} } };
  }
  const { js, info } = inst;
  const isAsync = ASYNC_RX.test(code);
  let out = "";
  const steps = [];
  const stack = [];
  let G = () => ({});
  let lastLn = 1;
  let stopped = false;
  let errored = null;
  // event loop virtual
  let now = 0;
  let tid = 0;
  const timers = new Map();
  const micro = []; // {p, label, done}
  let task = null;

  const pState = (p) => {
    try { return env.pState(p); } catch { return "settled"; }
  };
  const labelOf = (fn) => {
    if (typeof fn !== "function") return "callback";
    const m = /__enter\("([^"]*)",(\d+)/.exec(Function.prototype.toString.call(fn));
    if (m) return m[1].includes(" ") ? m[1] : `${m[1]}()`;
    return fn.name ? `${fn.name}()` : "callback";
  };
  const queues = () => {
    const ready = [...timers.values()].filter((t) => t.due <= now).sort((a, b) => a.due - b.due || a.id - b.id);
    const wait = [...timers.values()].filter((t) => t.due > now).sort((a, b) => a.due - b.due || a.id - b.id);
    const live = micro.filter((m) => !m.done);
    return {
      st: stack.map((f) => (f.name === "" ? "main" : f.name.includes(" ") ? f.name : `${f.name}()`)),
      api: [...wait.map((t) => [t.label, t.due - now]), ...live.filter((m) => pState(m.p) === "pending").map((m) => [m.label, null])].slice(0, 6),
      mac: ready.map((t) => t.label).slice(0, 6),
      mic: live.filter((m) => pState(m.p) !== "pending").map((m) => m.label).slice(0, 6),
      t: now,
    };
  };
  const vars = (get) => {
    try { return get ? get() : {}; } catch { return {}; }
  };
  const snap = (f, ln, k, extra) => {
    const s = { ln, fn: f && f.name ? f.name : "", g: vars(G), o: out, k };
    if (f && f.name !== "" && f.get) s.l = vars(f.get);
    if (f && f.name === "" && f.get) Object.assign(s.g, vars(f.get));
    if (isAsync) s.q = queues();
    if (extra) Object.assign(s, extra);
    steps.push(s);
    if (steps.length > MAX_STEPS) { stopped = true; throw new Stop(); }
  };
  const finish = (f, nextLn) => {
    const ln = f.pending;
    if (ln == null) return;
    f.pending = null;
    const d = info[ln] || {};
    const extra = {};
    if (d.k === "if" && f.cv !== undefined) { extra.c = !!f.cv; extra.cond = d.cond; }
    if ((d.k === "while" || (d.k === "for" && !d.of)) && f.cv !== undefined) {
      extra.c = !!f.cv; extra.cond = d.cond;
      const key = ln;
      if (f.cv) { f.loops[key] = (f.loops[key] || 0) + 1; extra.it = f.loops[key]; } else { delete f.loops[key]; extra.it = 0; }
    }
    if (d.k === "for" && d.of) {
      extra.var = d.var; extra.iter = d.iter;
      if (f.fo) { f.loops[ln] = (f.loops[ln] || 0) + 1; extra.it = f.loops[ln]; } else { delete f.loops[ln]; extra.it = 0; }
    }
    const k = f.pk || d.k || "stmt";
    if (f.pk && f.pk !== d.k) { for (const x of ["c", "cond", "it", "var", "iter"]) delete extra[x]; }
    f.cv = undefined; f.fo = undefined; f.pk = undefined;
    snap(f, ln, k, extra);
    void nextLn;
  };
  const cur = () => stack[stack.length - 1];
  const rt = {
    __v(o) {
      const r = {};
      for (const k of Object.keys(o)) {
        try { const x = o[k](); r[k] = val(x); } catch { /* TDZ */ }
      }
      return r;
    },
    __G(get) { G = get; },
    __s(ln, get, k) {
      if (stopped) throw new Stop();
      const f = cur();
      if (!f) return;
      finish(f, ln);
      f.pending = ln; f.get = get; lastLn = ln; f.pk = k;
    },
    __c(ln, v) { const f = cur(); if (f && f.pending === ln) f.cv = v; lastLn = ln; return v; },
    __w(ln, get, v) {
      rt.__s(ln, get, (info[ln] || {}).k || "while");
      const f = cur();
      if (f) f.cv = v;
      return v;
    },
    __fo(ln, get) { rt.__s(ln, get, "for"); const f = cur(); if (f) f.fo = true; },
    __fe(ln, get) { rt.__s(ln, get, "for"); const f = cur(); if (f) f.fo = false; },
    __enter(name, ln, get) {
      if (stopped) throw new Stop();
      const f = { name, ln, get, pending: null, loops: {}, ret: undefined, hasRet: false, susp: false };
      stack.push(f);
      if (name !== "" || ln !== 0) snap(f, ln, "enter");
      return f;
    },
    __ret(f, v) { f.ret = v; f.hasRet = true; return v; },
    __leave(f) {
      const i = stack.lastIndexOf(f);
      if (i < 0) return;
      if (!stopped) {
        try {
          finish(f, null);
          if (f.name !== "" || f.ln !== 0) snap(f, f.ln, "leave", { ret: val(f.ret) });
        } catch (e) { if (!(e instanceof Stop)) throw e; }
      }
      stack.splice(i, 1);
    },
    __fx() { return cur(); },
    __pp(f, x) {
      // fungsi async/generator berhenti sejenak: keluarkan dari call stack
      const i = stack.lastIndexOf(f);
      if (i >= 0) stack.splice(i, 1);
      if (f && isAsync) {
        const p = x && typeof x.then === "function" ? x : null;
        const m = { p: p ?? Promise.resolve(), label: `lanjut ${f.name ? f.name + "()" : "main"}`, done: false };
        if (p) env.watch?.(p);
        if (!p) m.p = { __settled: true };
        f.wait = m;
        micro.push(m);
      }
      return x;
    },
    __rs(f, v) {
      if (f) {
        stack.push(f);
        if (f.wait) { f.wait.done = true; f.wait = null; }
      }
      return v;
    },
    __mreg(p, fn) { env.watch?.(p); const m = { p, label: labelOf(fn), done: false }; micro.push(m); return m; },
    __mdone(m) { m.done = true; },
    __qm(fn) { const m = { p: { __settled: true }, label: labelOf(fn), done: false }; micro.push(m); return m; },
    __now() { return now; },
    setTimeout(fn, ms = 0, ...args) { const id = ++tid; timers.set(id, { id, fn, args, due: now + Math.max(0, Number(ms) || 0), label: `${labelOf(fn)} · ${Number(ms) || 0}ms`, every: 0 }); return id; },
    setInterval(fn, ms = 0, ...args) { const id = ++tid; const m = Math.max(1, Number(ms) || 0); timers.set(id, { id, fn, args, due: now + m, label: `${labelOf(fn)} · tiap ${m}ms`, every: m }); return id; },
    clearTimeout(id) { timers.delete(id); },
    clearInterval(id) { timers.delete(id); },
    __task() {
      const t = task;
      try { t.fn(...t.args); } catch (e) { if (!(e instanceof Stop) && !(e?.constructor?.name === "Stop")) rt.__fail(e); }
    },
    __fail(e) {
      if (errored || stopped) return;
      if (e && e.__stop) return;
      const name = e?.name ?? "Error";
      const msg = e?.message ?? String(e);
      errored = [name, msg];
    },
    console: {},
  };
  rt.console = env.makeConsole((s) => { out += s; });
  const realm = env.realm(rt, api ? JSON.parse(JSON.stringify(api)) : {});
  const prelude = `
    (() => {
      const __then = Promise.prototype.then;
      globalThis.__rawThen = __then;
      const native = (f) => typeof f !== "function" || /\\[native code\\]\\s*\\}$/.test(Function.prototype.toString.call(f));
      Object.defineProperty(Promise.prototype, "then", { configurable: true, writable: true, value: function (a, b) {
        if (native(a) && native(b)) return __then.call(this, a, b);
        const m = __mreg(this, native(a) ? b : a);
        const a2 = typeof a === "function" ? (v) => { __mdone(m); return a(v); } : (v) => { __mdone(m); return v; };
        const b2 = typeof b === "function" ? (e) => { __mdone(m); return b(e); } : (e) => { __mdone(m); throw e; };
        return __then.call(this, a2, b2);
      } });
      const __fin = Promise.prototype.finally;
      Object.defineProperty(Promise.prototype, "finally", { configurable: true, writable: true, value: function (f) {
        if (typeof f !== "function") return __fin.call(this, f);
        const m = __mreg(this, f);
        return __fin.call(this, () => { __mdone(m); return f(); });
      } });
      globalThis.queueMicrotask = (fn) => { const m = __qm(fn); __then.call(Promise.resolve(), () => { __mdone(m); fn(); }); };
      const RD = Date;
      const base = RD.UTC(2026, 0, 1);
      RD.now = () => base + __now();
      globalThis.globalThis = globalThis;
      globalThis.structuredClone = (x) => {
        const seen = new Map();
        const c = (v) => {
          if (v === null || typeof v !== "object") return v;
          if (seen.has(v)) return seen.get(v);
          let r;
          if (v instanceof Date) r = new Date(v.getTime());
          else if (v instanceof Map) { r = new Map(); seen.set(v, r); for (const [k, y] of v) r.set(c(k), c(y)); return r; }
          else if (v instanceof Set) { r = new Set(); seen.set(v, r); for (const y of v) r.add(c(y)); return r; }
          else if (Array.isArray(v)) { r = []; seen.set(v, r); v.forEach((y, i) => (r[i] = c(y))); return r; }
          else if (typeof v === "function") throw new DOMException("could not be cloned", "DataCloneError");
          else { r = {}; seen.set(v, r); for (const k of Object.keys(v)) r[k] = c(v[k]); return r; }
          seen.set(v, r); return r;
        };
        return c(x);
      };
      class Response { constructor(body, init = {}) { this._b = body; this.status = init.status ?? 200; this.ok = this.status >= 200 && this.status < 300; this.statusText = init.statusText ?? (this.ok ? "OK" : "Not Found"); this.headers = new Map(Object.entries({ "content-type": "application/json", ...(init.headers || {}) })); }
        async json() { return JSON.parse(this._b); } async text() { return this._b; } }
      globalThis.Response = Response;
      // fetch tiruan: API kecil di memori dengan latensi virtual 100ms (tanpa jaringan sungguhan)
      globalThis.__api = globalThis.__api || {};
      for (const k of Object.keys(__api)) if (__api[k] && typeof __api[k].$fn === "string") __api[k] = (0, eval)(__api[k].$fn);
      globalThis.fetch = (url, opt = {}) => new Promise((resolve, reject) => {
        const ms = __api.latency ?? 100;
        const id = setTimeout(() => {
          let u = String(url); if (u.includes("://")) { const i = u.indexOf("/", u.indexOf("://") + 3); u = i < 0 ? "/" : u.slice(i); }
          const h = __api[(opt.method || "GET").toUpperCase() + " " + u.split("?")[0]] ?? __api[u.split("?")[0]];
          if (h === undefined) return reject(new TypeError("fetch failed"));
          const r = typeof h === "function" ? h(opt) : h;
          const [status, data] = Array.isArray(r) && typeof r[0] === "number" ? r : [200, r];
          resolve(new Response(JSON.stringify(data), { status }));
        }, ms);
        if (opt.signal) opt.signal.addEventListener?.("abort", () => { clearTimeout(id); reject(new DOMException("This operation was aborted", "AbortError")); });
      });
    })();`;
  try { realm.exec(prelude); } catch (e) { return { result: { s: [], o: "", err: ["InternalError", String(e)], cut: false, fin: {} } }; }

  let fin = {};
  const mainSrc = `${inst.helpers || ""}__rawThen.call(${js}, ()=>{}, (e)=>{ if (!e || e.constructor?.name !== "Stop") __fail(e); })`;
  try { realm.compile(mainSrc); } catch (e) {
    const err = [e.name || "SyntaxError", e.message];
    return { result: { s: [{ ln: 1, fn: "", g: {}, o: "", k: "error", err }], o: "", err, cut: false, fin: {} } };
  }
  const errStep = () => {
    steps.push({ ln: lastLn, fn: "", g: vars(G), o: out, k: "error", err: errored, ...(isAsync ? { q: queues() } : {}) });
  };
  try {
    realm.exec(mainSrc, 4000);
    await env.drain();
    let guard = 0;
    while (!stopped && !errored && timers.size && guard++ < 500) {
      const t = [...timers.values()].sort((a, b) => a.due - b.due || a.id - b.id)[0];
      now = Math.max(now, t.due);
      if (t.every) t.due += t.every; else timers.delete(t.id);
      task = t;
      realm.exec("__task()", 4000);
      await env.drain();
    }
  } catch (e) {
    if (!(e instanceof Stop)) errored = [e.name || "Error", e.message || String(e)];
  }
  if (errored && !stopped) errStep();
  fin = vars(G);
  const result = { s: steps, o: out, err: stopped ? null : errored, cut: stopped, fin };
  // Promise yang ditolak tanpa penanganan: Node menghentikan program, jadi dicatat sebagai error
  const unhandled = (e) => {
    if (result.err || result.cut) return;
    const err = [(e && e.name) || "Error", (e && e.message) || String(e)];
    const last = result.s[result.s.length - 1] || { g: {} };
    result.err = err;
    result.s.push({ ...last, ln: lastLn, k: "error", err, o: result.o });
  };
  return { result, realm, unhandled };
}

return { run, instrument, MAX_STEPS };
};
if (typeof module !== "undefined" && module.exports) module.exports = RK_JSTRACE;
