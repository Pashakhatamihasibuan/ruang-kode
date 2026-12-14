"use client";
/* Editor kode bergaya VS Code untuk game: tab nama file, nomor baris, warna sintaks, pencocokan kurung,
   lipat blok, cari (Ctrl+F), komentar (Ctrl+/), dan status bar. CodeMirror baru diunduh saat editor tampil,
   jadi tidak menambah muatan awal halaman. Sebelum siap, kode tampil sebagai teks biasa. */
import { useEffect, useRef, useState } from "react";

export type EdLang = "python" | "js" | "ts" | "java" | "kotlin" | "sql" | "html" | "css" | "shell" | "c" | "cpp" | "go" | "rust" | "ruby" | "php" | "r" | "csharp" | "dart" | "pseudo";

const FILE: Record<EdLang, [string, string]> = {
  python: ["main.py", "Python"], js: ["main.js", "JavaScript"], ts: ["main.ts", "TypeScript"], java: ["Main.java", "Java"],
  kotlin: ["Main.kt", "Kotlin"], sql: ["query.sql", "SQL"], html: ["index.html", "HTML"], css: ["style.css", "CSS"], shell: ["perintah.sh", "Shell"],
  c: ["main.c", "C"], cpp: ["main.cpp", "C++"], go: ["main.go", "Go"], rust: ["main.rs", "Rust"], ruby: ["main.rb", "Ruby"], php: ["index.php", "PHP"], r: ["analisis.R", "R"], csharp: ["Program.cs", "C#"], dart: ["main.dart", "Dart"], pseudo: ["algoritma.txt", "Pseudocode"],
};
const ICON: Record<EdLang, [string, string]> = {
  python: ["py", "#3572a5"], js: ["JS", "#e8c400"], ts: ["TS", "#3178c6"], java: ["J", "#e76f00"], kotlin: ["K", "#7f52ff"],
  sql: ["DB", "#c76b29"], html: ["<>", "#e44d26"], css: ["#", "#1d6fd8"], shell: ["$", "#4e9a06"],
  c: ["C", "#5c6bc0"], cpp: ["C++", "#00599c"], go: ["Go", "#00add8"], rust: ["RS", "#b7410e"], ruby: ["RB", "#cc342d"], php: ["PHP", "#777bb4"], r: ["R", "#276dc3"], csharp: ["C#", "#68217a"], dart: ["DT", "#0175c2"], pseudo: ["PS", "#2e7d6b"],
};

interface Props {
  value: string;
  onChange?: (v: string) => void;
  lang: EdLang;
  /** baris yang sedang dijalankan (1-based), disorot seperti debugger */
  line?: number | null;
  /** baris error (1-based) */
  errLine?: number | null;
  dirty?: boolean;
  onRun?: () => void;
  onReset?: () => void;
  runLabel?: string;
  busy?: boolean;
  note?: string;
  ariaLabel?: string;
  /** beberapa berkas (mis. index.html dan style.css); lang mengikuti berkas aktif */
  tabs?: { lang: EdLang; dirty?: boolean }[];
  active?: number;
  onTab?: (i: number) => void;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type CM = { view: any; setLine: (n: number | null, err: number | null) => void; setValue: (v: string) => void };

async function loadLang(lang: EdLang) {
  switch (lang) {
    case "python": return (await import("@codemirror/lang-python")).python();
    case "js": return (await import("@codemirror/lang-javascript")).javascript();
    case "ts": return (await import("@codemirror/lang-javascript")).javascript({ typescript: true });
    case "java": return (await import("@codemirror/lang-java")).java();
    case "sql": return (await import("@codemirror/lang-sql")).sql();
    case "html": return (await import("@codemirror/lang-html")).html();
    case "css": return (await import("@codemirror/lang-css")).css();
    case "kotlin": {
      const [{ StreamLanguage }, { kotlin }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/clike")]);
      return StreamLanguage.define(kotlin);
    }
    case "c": case "cpp": {
      const [{ StreamLanguage }, m] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/clike")]);
      return StreamLanguage.define(lang === "c" ? m.c : m.cpp);
    }
    case "go": {
      const [{ StreamLanguage }, { go }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/go")]);
      return StreamLanguage.define(go);
    }
    case "rust": {
      const [{ StreamLanguage }, { rust }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/rust")]);
      return StreamLanguage.define(rust);
    }
    case "ruby": {
      const [{ StreamLanguage }, { ruby }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/ruby")]);
      return StreamLanguage.define(ruby);
    }
    case "php": {
      // mode clike tanpa tag <?php: cukup untuk mewarnai kode PHP murni di game
      const [{ StreamLanguage }, m] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/clike")]);
      return StreamLanguage.define(m.clike({ name: "php", keywords: Object.fromEntries("abstract and array as break case catch class clone const continue declare default do echo else elseif enum extends final finally fn for foreach function global if implements include interface match namespace new or print private protected public readonly require return static switch throw trait try use var while yield".split(" ").map((w) => [w, true])), atoms: { true: true, false: true, null: true, TRUE: true, FALSE: true, NULL: true }, multiLineStrings: true }));
    }
    case "r": {
      const [{ StreamLanguage }, { r }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/r")]);
      return StreamLanguage.define(r);
    }
    case "csharp": case "dart": {
      const [{ StreamLanguage }, m] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/clike")]);
      return StreamLanguage.define(lang === "csharp" ? m.csharp : m.dart);
    }
    case "pseudo": {
      const { StreamLanguage } = await import("@codemirror/language");
      const KW = /^(DECLARE|CONSTANT|INPUT|OUTPUT|PRINT|IF|THEN|ELSE|ENDIF|CASE|OF|OTHERWISE|ENDCASE|FOR|EACH|IN|TO|STEP|DO|ENDFOR|NEXT|WHILE|ENDWHILE|REPEAT|UNTIL|BREAK|CONTINUE|FUNCTION|RETURNS|RETURN|ENDFUNCTION|PROCEDURE|ENDPROCEDURE|CALL|BYREF|BYVAL|TYPE|ENDTYPE|START|END|AND|OR|NOT|MOD|DIV|ARRAY|Declare|Assign|Input|Output|If|Else|End|For|to|down|step|While|Do|Loop|Function|Return|Main|Call|mod|and|or|not|Array)\b/;
      return StreamLanguage.define({
        name: "pseudocode",
        token(s: any) {
          if (s.eatSpace()) return null;
          if (s.match("//")) { s.skipToEnd(); return "comment"; }
          if (s.match(/^"[^"]*"?/)) return "string";
          if (s.match(/^\d+(\.\d+)?/)) return "number";
          if (s.match(/^(TRUE|FALSE)\b/)) return "atom";
          if (s.match(/^(INTEGER|REAL|STRING|BOOLEAN|CHAR|Integer|Real|String|Boolean|None)\b/)) return "type";
          if (s.match(KW)) return "keyword";
          if (s.match(/^[A-Za-z_]\w*/)) return "variable";
          if (s.match(/^(←|<-|<>|<=|>=|[-+*\/^&=<>])/)) return "operator";
          s.next();
          return null;
        },
      });
    }
    case "shell": {
      const [{ StreamLanguage }, { shell }] = await Promise.all([import("@codemirror/language"), import("@codemirror/legacy-modes/mode/shell")]);
      return StreamLanguage.define(shell);
    }
  }
}

export function CodeEditor({ value, onChange, lang, line, errLine, dirty, onRun, onReset, runLabel = "▶ Jalankan", busy, note, ariaLabel, tabs, active = 0, onTab }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const cm = useRef<CM | null>(null);
  const cbs = useRef({ onChange, onRun });
  cbs.current = { onChange, onRun };
  const [pos, setPos] = useState({ ln: 1, col: 1 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [S, V, C, L, A, Sr, H, lng] = await Promise.all([
        import("@codemirror/state"), import("@codemirror/view"), import("@codemirror/commands"), import("@codemirror/language"),
        import("@codemirror/autocomplete"), import("@codemirror/search"), import("@lezer/highlight"), loadLang(lang),
      ]);
      if (!alive || !host.current) return;
      const t = H.tags;
      // warna sintaks mengikuti tema Dark+/Light+ VS Code lewat variabel CSS
      const hl = L.HighlightStyle.define([
        { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], color: "var(--vs-kw)" },
        { tag: [t.definitionKeyword, t.modifier, t.self, t.bool, t.null, t.atom], color: "var(--vs-const)" },
        { tag: [t.string, t.special(t.string), t.regexp], color: "var(--vs-str)" },
        { tag: [t.number, t.integer, t.float], color: "var(--vs-num)" },
        { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--vs-com)", fontStyle: "italic" },
        { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: "var(--vs-fn)" },
        { tag: [t.typeName, t.className, t.namespace, t.standard(t.variableName)], color: "var(--vs-type)" },
        { tag: [t.variableName, t.propertyName, t.attributeName], color: "var(--vs-var)" },
        { tag: [t.tagName, t.angleBracket], color: "var(--vs-tag)" },
        { tag: [t.operator, t.punctuation, t.bracket], color: "var(--vs-fg)" },
      ]);
      const setL = S.StateEffect.define<{ n: number | null; err: number | null }>();
      const lineDeco = S.StateField.define({
        create: () => V.Decoration.none,
        update(d: any, tr: any) {
          for (const e of tr.effects) {
            if (!e.is(setL)) continue;
            const b = new S.RangeSetBuilder<any>();
            const doc = tr.state.doc;
            const marks: [number, string][] = [];
            if (e.value.n && e.value.n <= doc.lines) marks.push([e.value.n, "cm-step"]);
            if (e.value.err && e.value.err <= doc.lines) marks.push([e.value.err, "cm-errline"]);
            marks.sort((a, c) => a[0] - c[0]);
            for (const [n, cls] of marks) b.add(doc.line(n).from, doc.line(n).from, V.Decoration.line({ class: cls }));
            return b.finish();
          }
          return tr.docChanged ? d.map(tr.changes) : d;
        },
        provide: (f: any) => V.EditorView.decorations.from(f),
      });
      const view = new V.EditorView({
        parent: host.current,
        state: S.EditorState.create({
          doc: value,
          extensions: [
            V.lineNumbers(), V.highlightActiveLineGutter(), V.highlightSpecialChars(), C.history(), L.foldGutter(),
            V.drawSelection(), S.EditorState.allowMultipleSelections.of(true), L.indentOnInput(), L.bracketMatching(),
            A.closeBrackets(), A.autocompletion(), V.highlightActiveLine(), Sr.highlightSelectionMatches(),
            L.indentUnit.of(lang === "python" ? "    " : "  "),
            V.keymap.of([
              { key: "Mod-Enter", run: () => { cbs.current.onRun?.(); return true; } },
              ...A.closeBracketsKeymap, ...C.defaultKeymap, ...Sr.searchKeymap, ...C.historyKeymap, ...L.foldKeymap, ...A.completionKeymap, C.indentWithTab,
            ]),
            L.syntaxHighlighting(hl), lng, lineDeco,
            V.EditorView.contentAttributes.of({ "aria-label": ariaLabel ?? "Editor kode" }),
            V.EditorView.updateListener.of((u: any) => {
              if (u.docChanged) cbs.current.onChange?.(u.state.doc.toString());
              if (u.docChanged || u.selectionSet) {
                const h = u.state.selection.main.head, l = u.state.doc.lineAt(h);
                setPos({ ln: l.number, col: h - l.from + 1 });
              }
            }),
          ],
        }),
      });
      cm.current = {
        view,
        setLine: (n, err) => {
          view.dispatch({ effects: setL.of({ n, err }) });
          if (n && n <= view.state.doc.lines) view.dispatch({ effects: V.EditorView.scrollIntoView(view.state.doc.line(n).from, { y: "nearest" }) });
        },
        setValue: (v) => { if (v !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } }); },
      };
      setReady(true);
    })().catch(() => {});
    return () => { alive = false; cm.current?.view.destroy(); cm.current = null; setReady(false); };
    // editor dibuat sekali per bahasa; isi diperbarui lewat setValue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => { cm.current?.setValue(value); }, [value, ready]);
  useEffect(() => { cm.current?.setLine(line ?? null, errLine ?? null); }, [line, errLine, ready, value]);

  const [fname, lname] = FILE[lang];
  const [ic, icc] = ICON[lang];
  return (
    <div className="vsc">
      <div className="vsc-bar">
        {tabs ? (
          <span className="vsc-tabs" role="tablist" aria-label="Berkas">
            {tabs.map((t, k) => (
              <button key={k} type="button" role="tab" aria-selected={k === active} className={`vsc-tab ${k === active ? "" : "off"}`} onClick={() => onTab?.(k)}>
                <i style={{ color: ICON[t.lang][1] }} aria-hidden="true">{ICON[t.lang][0]}</i>{FILE[t.lang][0]}
                {t.dirty ? <b className="vsc-dot" aria-label="diubah">●</b> : null}
              </button>
            ))}
          </span>
        ) : (
          <span className="vsc-tab" title={fname}>
            <i style={{ color: icc }} aria-hidden="true">{ic}</i>{fname}
            {dirty ? <b className="vsc-dot" aria-label="diubah">●</b> : null}
          </span>
        )}
        <span className="vsc-acts">
          {onReset && dirty ? <button type="button" className="vsc-btn" onClick={onReset} title="Kembalikan kode asli">↺ Asli</button> : null}
          {onRun ? <button type="button" className="vsc-btn run" onClick={onRun} disabled={busy} title="Ctrl+Enter">{busy ? "Menjalankan…" : runLabel}</button> : null}
        </span>
      </div>
      <div className="vsc-body" ref={host}>
        {!ready && <pre className="vsc-pre"><code>{value}</code></pre>}
      </div>
      <div className="vsc-status">
        <span>{note ?? (dirty ? "Diubah · Ctrl+Enter untuk menjalankan" : "Kode asli · boleh diubah")}</span>
        <span>Ln {pos.ln}, Col {pos.col} · {lang === "python" ? "Spasi: 4" : "Spasi: 2"} · UTF-8 · {lname}</span>
      </div>
    </div>
  );
}
