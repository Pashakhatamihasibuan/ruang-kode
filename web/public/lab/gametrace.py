"""Pelajaran interaktif (game) untuk jalur Python: src/game/<jalur>.json dirangkai dengan rekaman eksekusi sungguhan.

Sumber (dikunci dengan id pelajaran):
{
  "python-1-3": {
    "intro": "ringkasan singkat",                    # opsional; bila kosong memakai paragraf pertama materi
    "parts": [["Nama komponen", "penjelasan"]],      # opsional; tab Komponen
    "inp": ["17"],                                    # opsional; isi input() untuk contoh utama
    "missions": [
      {"t": "judul misi", "brief": "perintah", "code": "harga = {A}\\nprint(harga * {B})",
       "blanks": {"A": ["5000", "3000"], "B": ["2", "3"]}, "goal": {"out": "15000"}, "hint": "petunjuk"},
      {"t": "tebak", "brief": "Apa keluarannya?", "code": "...", "choices": ["a", "b", "c"], "hint": "..."}
    ]
  }
}
goal: {"out": "keluaran persis"} atau {"vars": {"nama": "repr nilai"}}. Misi tebak: jawaban benar = keluaran program sungguhan.
Setiap kombinasi isian dijalankan saat build, sehingga adegan 3D memutar eksekusi yang benar-benar terjadi."""
import ast
import contextlib
import io
import itertools
import json
import random
import re
from pathlib import Path

MAX_STEPS = 400
SIMPLE = (int, float, str, bool, type(None))


class _Stop(Exception):
    pass


def _short(v, n=40):
    r = re.sub(r" at 0x[0-9a-fA-F]+", "", repr(v))  # alamat memori berubah tiap build
    return r if len(r) <= n else r[: n - 3] + "..."


def _val(v, depth=0):
    """[teks tampilan, jenis, rincian?] untuk satu nilai.
    Rincian untuk wadah: {"items": [[repr, jenis], ...]} atau {"pairs": [[kunci, nilai, jenis], ...]};
    untuk objek kelas buatan sendiri: {"cls": nama, "attrs": [[nama, repr, jenis], ...]}."""
    t = type(v).__name__
    if callable(v) and not isinstance(v, type):
        return ["fungsi", "function"]
    if isinstance(v, type):
        return [f"<class '{v.__name__}'>", "type"]
    if mod_of(v) in ("pandas", "numpy"):
        dv = _val_data(v, t)
        if dv:
            return dv
    r = _short(v, 60)
    if depth:
        return [_short(v, 24), t]
    if isinstance(v, dict):
        return [r, t, {"pairs": [[_short(k, 16), _short(x, 20), type(x).__name__] for k, x in list(v.items())[:6]], "n": len(v)}]
    if isinstance(v, (list, tuple, set, frozenset)) or t == "deque":
        items = list(v)[:9] if not isinstance(v, (set, frozenset)) else sorted(v, key=repr)[:9]
        return [r, t, {"items": [[_short(x, 14), type(x).__name__] for x in items], "n": len(v)}]
    mod = getattr(type(v), "__module__", "")
    if mod == "builtins" or not hasattr(v, "__dict__") or not isinstance(getattr(v, "__dict__", None), dict):
        return [r, t]
    if mod == "__main__":
        attrs = [[k, _short(x, 18), type(x).__name__] for k, x in list(vars(v).items())[:5] if not k.startswith("__")]
        return [r if not r.startswith("<__main__.") else f"<{t}>", "obj", {"cls": t, "attrs": attrs}]
    return [r, t]


def mod_of(v):
    return (getattr(type(v), "__module__", "") or "").split(".")[0]


def _cell(x):
    if mod_of(x) == "numpy" and hasattr(x, "item"):
        x = x.item()
    if isinstance(x, float):
        return f"{x:.4g}"
    if isinstance(x, str):
        return x if len(x) <= 14 else x[:13] + "…"
    return _short(x, 14)


def _val_data(v, t):
    """DataFrame, Series, dan ndarray untuk jalur data: tabel kecil atau deret angka."""
    try:
        if t == "DataFrame":
            cols = [str(c) for c in list(v.columns)[:6]]
            rows = [[_cell(x) for x in r[:6]] for r in v.head(6).itertuples(index=False, name=None)]
            idx = [_short(i, 10) for i in list(v.index[:6])]
            return [f"DataFrame {v.shape[0]}×{v.shape[1]}", t, {"df": {"cols": cols, "rows": rows, "idx": idx, "nr": int(v.shape[0]), "nc": int(v.shape[1])}}]
        if t == "Series":
            items = [[_cell(x), type(x).__name__] for x in list(v.values[:9])]
            return [_short(v.tolist()[:6], 60) + (f" ({v.name})" if v.name is not None else ""), t, {"items": items, "n": int(len(v)), "keys": [_short(i, 10) for i in list(v.index[:9])]}]
        if t == "ndarray" and v.ndim == 1:
            items = [[_cell(x), type(x).__name__] for x in list(v[:9])]
            return [_short(v.tolist(), 60), t, {"items": items, "n": int(v.shape[0])}]
        if t == "ndarray" and v.ndim == 2:
            return [f"array {v.shape[0]}×{v.shape[1]}", t, {"df": {"cols": [str(i) for i in range(min(v.shape[1], 6))], "rows": [[_cell(x) for x in r[:6]] for r in v[:6].tolist()], "idx": [str(i) for i in range(min(v.shape[0], 6))], "nr": int(v.shape[0]), "nc": int(v.shape[1])}}]
    except Exception:  # noqa: BLE001
        return None
    return None


def _vars(d):
    out = {}
    for k, v in d.items():
        if k.startswith("__") or k in ("input",) or type(v).__name__ == "module":
            continue
        out[k] = _val(v)
    return out


def _analyze(code):
    """Info per baris: jenis statement dan rentang badan (untuk menentukan kondisi benar/salah)."""
    tree = ast.parse(code)
    info = {}
    lines = code.split("\n")
    for n in ast.walk(tree):
        if not isinstance(n, ast.stmt):
            continue
        ln = n.lineno
        word = lines[ln - 1].strip().split("(")[0].split(" ")[0].rstrip(":")
        k = {"if": "if", "elif": "if", "while": "while", "for": "for", "def": "def", "return": "return",
             "match": "match", "print": "print", "break": "break", "continue": "continue", "import": "import"}.get(word)
        if k is None:
            if isinstance(n, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
                k = "assign"
            elif isinstance(n, ast.Expr) and isinstance(n.value, ast.Call):
                k = "call"
            else:
                k = "stmt"
        d = {"k": k}
        if isinstance(n, (ast.If, ast.While)):
            d["cond"] = ast.get_source_segment(code, n.test)
            d["body"] = [n.body[0].lineno, n.body[-1].end_lineno]
        if isinstance(n, ast.For):
            d["body"] = [n.body[0].lineno, n.body[-1].end_lineno]
            d["var"] = ast.get_source_segment(code, n.target)
            d["iter"] = ast.get_source_segment(code, n.iter)
        info.setdefault(ln, d)
        if isinstance(n, ast.Match):
            for c in n.cases:
                info[c.pattern.lineno] = {"k": "case", "cond": ast.get_source_segment(code, c.pattern),
                                          "body": [c.body[0].lineno, c.body[-1].end_lineno]}
    return info


def run(code, inp=None, seed=None):
    """Jalankan kode dan kembalikan langkah-langkah (state SESUDAH setiap baris selesai)."""
    info = _analyze(code)
    out = io.StringIO()
    queue = list(inp or [])

    def fake_input(prompt=""):
        out.write(str(prompt))
        v = queue.pop(0) if queue else ""
        out.write(v + "\n")
        return v

    g = {"__name__": "__main__", "input": fake_input}
    comp = compile(code, "<game>", "exec")
    import os
    import tempfile
    cwd = os.getcwd()
    tmp = tempfile.mkdtemp(prefix="rk-game-")
    os.chdir(tmp)  # kode materi file menulis ke folder sementara, bukan ke repo
    steps = []
    pending = {}   # id(frame) -> baris yang sedang berjalan
    loops = {}     # (id(frame), baris for/while) -> putaran
    import sys

    def snap(frame, ln, extra=None):
        fn = frame.f_code.co_name
        s = {"ln": ln, "fn": "" if fn == "<module>" else fn, "g": _vars(g), "o": out.getvalue(), "k": info.get(ln, {}).get("k", "stmt")}
        if fn != "<module>":
            s["l"] = _vars(frame.f_locals)
        if extra:
            s.update(extra)
        steps.append(s)
        if len(steps) > MAX_STEPS:
            raise _Stop

    def finish(frame, next_ln):
        """Baris yang tertunda di frame ini selesai; next_ln = baris berikutnya di frame yang sama (None bila keluar)."""
        key = id(frame)
        ln = pending.pop(key, None)
        if ln is None:
            return
        d = info.get(ln, {})
        extra = {}
        body = d.get("body")
        if d.get("k") in ("if", "while", "case"):
            extra["c"] = bool(next_ln and body and body[0] <= next_ln <= body[1])
            extra["cond"] = d.get("cond")
        if d.get("k") in ("for", "while"):
            inside = bool(next_ln and body and body[0] <= next_ln <= body[1])
            lk = (key, ln)
            if inside:
                loops[lk] = loops.get(lk, 0) + 1
                extra["it"] = loops[lk]
            else:
                loops.pop(lk, None)
                extra["it"] = 0
            if d.get("k") == "for":
                extra["var"] = d.get("var")
                extra["iter"] = d.get("iter")
        snap(frame, ln, extra)

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<game>":
            return None
        if event == "call" and frame.f_code.co_name != "<module>":
            steps.append({"ln": frame.f_code.co_firstlineno, "fn": frame.f_code.co_name, "g": _vars(g), "o": out.getvalue(),
                          "k": "enter", "l": _vars(frame.f_locals)})
        elif event == "line":
            finish(frame, frame.f_lineno)
            pending[id(frame)] = frame.f_lineno
        elif event == "return":
            finish(frame, None)
            if frame.f_code.co_name != "<module>":
                steps.append({"ln": frame.f_lineno, "fn": frame.f_code.co_name, "g": _vars(g), "o": out.getvalue(),
                              "k": "leave", "l": _vars(frame.f_locals), "ret": _val(arg)})
        elif event == "exception":
            pass
        if len(steps) > MAX_STEPS:
            raise _Stop
        return tracer

    err = None
    cut = False
    state = random.getstate()
    random.seed(seed if seed is not None else 7)
    old = sys.gettrace()
    sys.settrace(tracer)
    try:
        with contextlib.redirect_stdout(out):
            exec(comp, g)
    except _Stop:
        cut = True
    except Exception as e:  # noqa: BLE001 - kesalahan program siswa ikut ditampilkan
        err = [type(e).__name__, str(e)]
        line = e.__traceback__
        while line.tb_next:
            line = line.tb_next
        steps.append({"ln": line.tb_lineno, "fn": "", "g": _vars(g), "o": out.getvalue(), "k": "error", "err": err})
    finally:
        sys.settrace(old)
        random.setstate(state)
        os.chdir(cwd)
        import shutil
        shutil.rmtree(tmp, ignore_errors=True)
    # jangan sertakan langkah definisi fungsi kosong bila terlalu banyak? cukup kirim semua
    return {"s": steps, "o": out.getvalue(), "err": err, "cut": cut, "fin": _vars(g)}


def _fill(code, combo):
    for k, v in combo.items():
        code = code.replace("{" + k + "}", v)
    return code


def _ok(res, goal):
    if res["err"]:
        return False
    if "out" in goal and res["o"].rstrip("\n") != goal["out"].rstrip("\n"):
        return False
    for k, v in (goal.get("vars") or {}).items():
        if (res["fin"].get(k) or [None])[0] != v:
            return False
    return True


def build(src_lesson, body, lid):
    g = {"intro": src_lesson.get("intro") or "", "parts": src_lesson.get("parts") or []}
    mcode = src_lesson.get("main") or body.get("code")
    if mcode:
        main = run(mcode, src_lesson.get("inp"))
        if main["err"] and not src_lesson.get("main_err"):
            raise SystemExit(f"game {lid}: contoh utama error {main['err']}")
        g["main"] = {"code": mcode, **main}
    ms = []
    for i, m in enumerate(src_lesson.get("missions") or []):
        if not m.get("t") or not m.get("code") or not m.get("brief"):
            raise SystemExit(f"game {lid} misi {i + 1}: butuh t, brief, code")
        if m.get("choices"):
            res = run(m["code"], m.get("inp"))
            if res["err"]:
                raise SystemExit(f"game {lid} misi {i + 1}: kode tebak error {res['err']}")
            ans = res["o"].rstrip("\n")
            if ans not in m["choices"]:
                raise SystemExit(f"game {lid} misi {i + 1}: jawaban sungguhan {ans!r} tidak ada di pilihan")
            if len(set(m["choices"])) != len(m["choices"]):
                raise SystemExit(f"game {lid} misi {i + 1}: pilihan kembar")
            ms.append({"type": "tebak", "t": m["t"], "brief": m["brief"], "code": m["code"], "choices": m["choices"],
                       "a": m["choices"].index(ans), "run": res, "hint": m.get("hint", ""), "why": m.get("why", "")})
            continue
        blanks = m.get("blanks") or {}
        names = sorted(blanks)
        for n in names:
            if "{" + n + "}" not in m["code"]:
                raise SystemExit(f"game {lid} misi {i + 1}: isian {n} tidak ada di kode")
        runs = {}
        n_ok = 0
        for vals in itertools.product(*(blanks[n] for n in names)):
            combo = dict(zip(names, vals))
            res = run(_fill(m["code"], combo), m.get("inp"))
            res["ok"] = _ok(res, m.get("goal") or {})
            n_ok += res["ok"]
            runs["|".join(vals)] = res
        if n_ok == 0:
            raise SystemExit(f"game {lid} misi {i + 1}: tidak ada kombinasi yang benar")
        if n_ok == len(runs):
            raise SystemExit(f"game {lid} misi {i + 1}: semua kombinasi benar, misi terlalu mudah")
        ms.append({"type": "isi", "t": m["t"], "brief": m["brief"], "code": m["code"], "blanks": [[n, blanks[n]] for n in names],
                   "goal": m.get("goal") or {}, "runs": runs, "hint": m.get("hint", ""), "why": m.get("why", "")})
    g["missions"] = ms
    return g


def codes(src):
    """Semua kode misi (untuk pemeriksa urutan konsep)."""
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        if s.get("main"):
            yield lid, "contoh utama game", s["main"]
        for m in s.get("missions") or []:
            if m.get("blanks"):
                for vals in itertools.product(*m["blanks"].values()):
                    yield lid, m["t"], _fill(m["code"], dict(zip(m["blanks"], vals)))
            else:
                yield lid, m["t"], m["code"]


def terapkan(root, track, bodies):
    """Pasang game ke setiap pelajaran. Selain src/game/<jalur>.json, pelajaran konsep di jalur bukan-web
    (misalnya rumus spreadsheet di jalur Data Analyst) boleh punya game web di src/game/<jalur>.web.json."""
    n = 0
    fw = Path(root) / "src" / "game" / f"{track}.web.json"
    if fw.exists():
        from . import game_web
        n = game_web.terapkan(root, f"{track}-web", json.loads(fw.read_text()), bodies)
    return n + _terapkan_utama(root, track, bodies)


def _terapkan_utama(root, track, bodies):
    f = Path(root) / "src" / "game" / f"{track}.json"
    if not f.exists():
        return 0
    src = json.loads(f.read_text())
    if src.get("_kind") == "sql":
        from . import game_sql
        return game_sql.terapkan(root, track, src, bodies)
    if src.get("_kind") == "js":
        from . import game_js
        return game_js.terapkan(root, track, src, bodies)
    if src.get("_kind") == "web":
        from . import game_web
        return game_web.terapkan(root, track, src, bodies)
    if src.get("_kind") == "java":
        from . import game_java
        return game_java.terapkan(root, track, src, bodies)
    if src.get("_kind") == "kotlin":
        from . import game_kotlin
        return game_kotlin.terapkan(root, track, src, bodies)
    if src.get("_kind") == "native" and src.get("_lang") == "pseudo":
        from . import game_pseudo
        return game_pseudo.terapkan(root, track, src, bodies)
    if src.get("_kind") == "native":
        from . import game_native
        return game_native.terapkan(root, track, src, bodies)
    if src.get("_kind") == "git":
        from . import game_git
        return game_git.terapkan(root, track, src, bodies)
    byid = {b["id"]: b for b in bodies.values()}
    lang = src.get("_lang")  # "dsa": tampilan lab algoritma (papan data batang)
    src = {k: v for k, v in src.items() if not k.startswith("_")}
    for lid, s in src.items():
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"src/game/{track}.json: id pelajaran tidak dikenal: {lid}")
        b["game"] = build(s, b, lid)
        if lang:
            b["game"]["lang"] = lang
    return len(src)


# Stasiun dunia 3D hanya muncul bila konsepnya sudah diajarkan di jalur itu (atau memang prasyarat jalur).
# Nama konsep sama dengan tools/cek/aturan/<jalur>.json.
STASIUN = {
    "gate": ["when", "if/else", "if/else/switch", "switch", "while", "match-case", "if/when", "if"],
    "belt": ["repeat", "while/do-while", "for", "while", "do-while", "for-each", "for/while/do", "for...of/for...in", "perulangan"],
    "machine": ["fungsi sendiri", "fungsi (def)", "fungsi (function)", "method buatan sendiri", "arrow function", "class",
                "kelas buatan sendiri", "fungsi", "fungsi (fun)"],
    "board": ["list dasar", "list", "array", "ArrayList/List", "List"],
    "loop": ["timer (setTimeout/setInterval)", "Promise", "async/await", "async"],
}


def tahap(root, track, bodies):
    """Isi game.lv: stasiun mana yang boleh tampil di pelajaran ini menurut urutan materi."""
    import re
    f = Path(root) / "tools" / "cek" / "aturan" / f"{track}.json"
    if not f.exists():
        return
    rules = json.loads(f.read_text())["aturan"]
    names = {r[0] for r in rules}
    intro = {}
    for i, b in enumerate(bodies.values()):
        for name, _, title_rx in rules:
            if name not in intro and re.search(title_rx, b.get("title", ""), re.I):
                intro[name] = i
    for i, b in enumerate(bodies.values()):
        g = b.get("game")
        if not g or g.get("kind") in ("sql", "web", "git"):
            continue
        lv = {}
        for st, cs in STASIUN.items():
            known = [c for c in cs if c in names]
            if known:
                lv[st] = any(intro.get(c, 10**9) <= i for c in known)
        g["lv"] = lv
