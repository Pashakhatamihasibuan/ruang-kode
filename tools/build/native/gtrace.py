"""Pelacak langkah untuk C, C++, Go, dan Rust. Dijalankan DI DALAM gdb (gdb -batch -x gtrace.py).

Program dikompilasi dengan info debug tanpa optimasi, lalu gdb menjalankannya baris demi baris di berkas pelajar
saja (pustaka standar dilewati). Di setiap baris dicatat: nomor baris, fungsi, variabel yang sudah dideklarasikan,
dan keluaran sejauh ini. Masuk dan keluar fungsi dicatat lewat perubahan tumpukan bingkai; nilai kembali diambil
dengan FinishBreakpoint. Hasil mentah ditulis ke RK_RES sebagai JSON; klasifikasi baris (if, for, print, ...)
dikerjakan di luar gdb oleh tools/build/game_native.py.

Lingkungan: RK_SRC (nama berkas sumber), RK_DIR (folder kerja), RK_LANG (c|cpp|go|rust), RK_MAIN (baris fungsi
main), RK_MAX (batas langkah), RK_INP (berkas masukan atau kosong).
"""
import json
import os
import re

import gdb

SRC = os.environ["RK_SRC"]
DIR = os.environ["RK_DIR"]
LANG = os.environ["RK_LANG"]
MAX = int(os.environ.get("RK_MAX", "400"))
OUT = os.path.join(DIR, "stdout.txt")
ERR = os.path.join(DIR, "stderr.txt")
TEXT = open(os.path.join(DIR, SRC), encoding="utf-8").read()
IDENT = set(re.findall(r"[A-Za-z_]\w*", TEXT))
LINES = TEXT.split("\n")

for c in ["set pagination off", "set confirm off", "set width 0", "set height 0", "set print pretty off",
          "set print elements 40", "set print repeats unlimited", "set print object on", "set step-mode off",
          "set print frame-info short-location", "set debuginfod enabled off"]:
    try:
        gdb.execute(c, to_string=True)
    except gdb.error:
        pass
for c in ["skip -gfi /usr/include/*", "skip -gfi /usr/lib/*", "skip -gfi /rustc/*", "skip -gfi */go/src/*",
          "skip -gfi */.cargo/*", "skip -rfu ^std::", "skip -rfu ^__gnu_cxx::", "skip -rfu ^core::", "skip -rfu ^alloc::",
          "skip -rfu ^runtime\\.", "skip -rfu ^fmt\\."]:
    try:
        gdb.execute(c, to_string=True)
    except gdb.error:
        pass
if LANG == "rust":
    try:
        import subprocess
        root = subprocess.run(["rustc", "--print", "sysroot"], capture_output=True, text=True).stdout.strip()
        import sys
        sys.path.insert(0, f"{root}/lib/rustlib/etc")
        gdb.execute(f"source {root}/lib/rustlib/etc/gdb_load_rust_pretty_printers.py", to_string=True)
    except Exception:
        pass
if LANG == "go":
    try:
        import subprocess
        root = subprocess.run(["go", "env", "GOROOT"], capture_output=True, text=True).stdout.strip()
        gdb.execute(f"skip -gfi {os.path.realpath(root)}/src/*", to_string=True)
        gdb.execute(f"skip -gfi {root}/src/*", to_string=True)
        gdb.execute(f"source {root}/src/runtime/runtime-gdb.py", to_string=True)
    except Exception:
        pass


def ours(sal):
    return sal is not None and sal.symtab is not None and os.path.basename(sal.symtab.filename) == SRC and sal.line > 0


def fname(fr):
    f = fr.function()
    n = f.name if f else (fr.name() or "?")
    if LANG == "go":
        n = re.sub(r"^main\.", "", n)
        n = re.sub(r"^\(\*?(\w+)\)\.", r"\1.", n)
        n = re.sub(r"\.func(\d+)$", r" (fungsi anonim \1)", n)
    elif LANG == "rust":
        n = re.sub(r"<[^<>]*>", "", re.sub(r"<[^<>]*>", "", n))
        parts = [p for p in n.split("::") if p and not p.startswith("{")]
        if "{closure" in n:
            return (parts[-1] if parts else "") + " (closure)"
        n = "::".join(parts[1:]) if len(parts) > 1 else (parts[0] if parts else n)
    elif LANG == "cpp":
        n = re.sub(r"\(.*\)$", "", n)
        n = re.sub(r"^std::", "", n)
    return n


def is_main(fr):
    n = fname(fr)
    return n in ("main", "main.main")


INT = {gdb.TYPE_CODE_INT, gdb.TYPE_CODE_CHAR, gdb.TYPE_CODE_BOOL, gdb.TYPE_CODE_FLT, gdb.TYPE_CODE_ENUM}
RUST_INT = {"i8", "i16", "i32", "i64", "i128", "isize", "u8", "u16", "u32", "u64", "u128", "usize", "f32", "f64", "bool", "char"}


def _drop_args(s, names):
    out = s
    for nm in names:
        while True:
            i = out.find(", " + nm + "<")
            if i < 0:
                break
            j = i + len(nm) + 3
            d = 1
            while j < len(out) and d:
                d += {"<": 1, ">": -1}.get(out[j], 0)
                j += 1
            out = out[:i] + out[j:]
    return out


def tname(t):
    s = str(t)
    if "::type" in s or len(s) > 60:
        s = str(t.strip_typedefs())
    if LANG == "cpp":
        s = _drop_args(s.replace("std::__cxx11::", "std::"), ["std::less", "std::allocator", "std::char_traits", "std::hash", "std::equal_to", "std::default_delete"])
        s = s.replace("std::basic_string<char>", "std::string").replace(" >", ">")
        s = s.replace("std::__cxx11::", "std::").replace("std::basic_string<char, std::char_traits<char>, std::allocator<char> >", "std::string")
        s = re.sub(r", std::allocator<[^<>]*(<[^<>]*>)?[^<>]*>", "", s)
    if LANG == "rust":
        s = re.sub(r"\b(alloc|core|std)::(\w+::)*", "", s)
        s = s.replace(", Global>", ">").replace("main::", "")
    if LANG == "go":
        s = re.sub(r"\b[\w.]+/(\w+\.)", r"\1", s).replace("main.", "")
    return s


def qstr(s):
    return json.dumps(s, ensure_ascii=False)


def scalar(v, t):
    code = t.code
    if code == gdb.TYPE_CODE_BOOL:
        return "true" if int(v) else "false"
    if code == gdb.TYPE_CODE_FLT:
        f = float(v)
        r = repr(f)
        if t.sizeof == 4:
            r = ("%.6g" % f)
        return r[:-2] if r.endswith(".0") and LANG in ("go",) else r
    if code == gdb.TYPE_CODE_CHAR or (LANG in ("c", "cpp") and code == gdb.TYPE_CODE_INT and str(t.unqualified()) in ("char", "signed char", "unsigned char") ):
        n = int(v)
        if LANG == "rust" or str(t) == "char" and LANG == "rust":
            return "'" + chr(n) + "'"
        return "'" + (chr(n) if 32 <= n < 127 else ("\\0" if n == 0 else "\\x%02x" % (n & 255))) + "'"
    if code == gdb.TYPE_CODE_ENUM:
        return str(v).split("::")[-1]
    return str(int(v))


def children(v):
    viz = gdb.default_visualizer(v)
    if viz is None or not hasattr(viz, "children"):
        return None, viz
    out = []
    try:
        for i, c in enumerate(viz.children()):
            if i >= 2 * 24:
                break
            out.append(c)
    except Exception:
        return None, viz
    return out, viz


def go_string(v):
    try:
        n = int(v["len"])
        if n == 0:
            return ""
        p = v["str"]
        return bytes(gdb.selected_inferior().read_memory(int(p), min(n, 200))).decode("utf-8", "replace")
    except Exception:
        return None


def val(v, d=0):
    """gdb.Value -> [repr, tipe] atau [repr, tipe, {items|pairs|cls/attrs, n}]"""
    try:
        t0 = v.type
        t = t0.strip_typedefs()
        tn = tname(t0)
        code = t.code
        if code in (gdb.TYPE_CODE_REF, gdb.TYPE_CODE_RVALUE_REF):
            return val(v.referenced_value(), d)
        if code in INT:
            return [scalar(v, t), tn]
        if LANG == "go" and code == gdb.TYPE_CODE_STRUCT and tn == "string":
            s = go_string(v)
            return [qstr(s) if s is not None else "?", "string"]
        if LANG == "go" and code == gdb.TYPE_CODE_STRUCT and tn.startswith("[]"):
            n = int(v["len"])
            p = v["array"]
            items = []
            for i in range(min(n, 24)):
                items.append(val((p + i).dereference(), d + 1) if d < 2 else ["…", "object"])
            return seq(items, n, tn)
        if code == gdb.TYPE_CODE_ARRAY:
            et = t.target().strip_typedefs()
            lo, hi = t.range()
            n = hi - lo + 1
            if LANG in ("c", "cpp") and et.code in (gdb.TYPE_CODE_INT, gdb.TYPE_CODE_CHAR) and et.sizeof == 1:
                try:
                    s = v.string(length=n).split("\0")[0]
                    return [qstr(s), "char[]"]
                except Exception:
                    pass
            items = [val(v[lo + i], d + 1) if d < 2 else ["…", "object"] for i in range(min(n, 24))]
            return seq(items, n, (tname(t.target()) + "[]") if LANG in ("c", "cpp") else tn)
        if code == gdb.TYPE_CODE_PTR:
            et = t.target().strip_typedefs()
            if int(v) == 0:
                return ["NULL" if LANG in ("c",) else "nullptr" if LANG == "cpp" else "nil" if LANG == "go" else "null", tn]
            if LANG in ("c", "cpp") and et.code in (gdb.TYPE_CODE_INT, gdb.TYPE_CODE_CHAR) and et.sizeof == 1:
                try:
                    return [qstr(v.string(length=200).split("\0")[0]), tn]
                except Exception:
                    return ["?", tn]
            if et.code == gdb.TYPE_CODE_FUNC:
                return ["fungsi", tn]
            if d >= 2:
                return ["→ …", tn]
            if LANG == "rust" and str(t0).startswith("&str"):
                pass
            try:
                inner = val(v.dereference(), d + 1)
            except Exception:
                return ["alamat", tn]
            return ["→ " + inner[0], tn] if len(inner) < 3 else ["→ " + inner[0], tn, inner[2]]
        kids, viz = children(v)
        if viz is not None:
            try:
                head = viz.to_string()
                head = head if isinstance(head, str) else (str(head) if head is not None else "")
            except Exception:
                head = ""
            hint = viz.display_hint() if hasattr(viz, "display_hint") else None
            if kids is None:
                if hint == "string" or isinstance(head, str) and head.startswith('"'):
                    return [head if head.startswith('"') else qstr(head), tn]
                return [head or str(v), tn]
            if hint == "map":
                pairs = []
                for i in range(0, len(kids) - 1, 2):
                    k = val(kids[i][1], d + 1) if isinstance(kids[i][1], gdb.Value) else [str(kids[i][1]), "?"]
                    x = val(kids[i + 1][1], d + 1) if isinstance(kids[i + 1][1], gdb.Value) else [str(kids[i + 1][1]), "?"]
                    pairs.append([k[0], x[0], x[1]])
                n = len(pairs)
                m = re.search(r"(\d+)", head or "")
                if m:
                    n = max(n, int(m.group(1)))
                return [("{" + ", ".join(f"{a}: {b}" for a, b, _ in pairs[:6]) + (", …" if n > 6 else "") + "}"), short(tn), {"pairs": pairs, "n": n}]
            if hint == "array" or re.search(r"(vector|Vec|VecDeque|deque|list|set|array|HashSet|BTreeSet|\[\])", tn):
                items = []
                for _, c in kids[:24]:
                    items.append(val(c, d + 1) if isinstance(c, gdb.Value) and d < 2 else [str(c), "?"])
                m = re.search(r"(?:length|size|len)\s*=?\s*(\d+)", head or "")
                n = int(m.group(1)) if m else len(kids)
                return seq(items, n, short(tn))
            if head and not kids:
                return [head, short(tn)]
            if re.match(r"^(Option|Result|Some|None|Ok|Err)\b", tn) or tn.startswith(("Option<", "Result<")):
                inner = val(kids[0][1], d + 1) if kids and isinstance(kids[0][1], gdb.Value) else None
                return [(head or tn.split("<")[0]) + ("(" + inner[0] + ")" if inner else ""), short(tn)]
        if LANG == "rust" and code == gdb.TYPE_CODE_STRUCT:
            try:
                if re.match(r"^(Arc|Rc)<", tn):
                    inner = val(v["ptr"]["pointer"].dereference()["data"], d)
                    return [inner[0], tn.split("<")[0] + "<" + inner[1] + ">"] + inner[2:]
                if re.match(r"^(Mutex|RwLock)<", tn):
                    inner = val(v["data"]["value"], d)
                    return [inner[0], tn.split("<")[0] + "<" + inner[1] + ">"] + inner[2:]
                if re.match(r"^(Cell|RefCell)<", tn):
                    inner = val(v["value"]["value"], d)
                    return [inner[0], tn.split("<")[0] + "<" + inner[1] + ">"] + inner[2:]
            except Exception:
                pass
            fs = [f.name for f in t.fields()]
            if fs and all(re.match(r"^__\d+$", f or "") for f in fs):
                items = [val(v[f], d + 1) if d < 2 else ["…", "object"] for f in fs]
                return ["(" + ", ".join(x[0] for x in items) + ")", tn]
        if code == gdb.TYPE_CODE_STRUCT or code == gdb.TYPE_CODE_UNION:
            if LANG == "rust" and tn in ("String", "&str") or tn.startswith("&str"):
                try:
                    return [qstr(v.format_string()), tn]
                except Exception:
                    pass
            attrs = []
            for f in t.fields():
                if f.is_base_class or not f.name or f.name.startswith(("_", "$")) or f.artificial:
                    continue
                x = val(v[f.name], d + 1) if d < 2 else ["…", "object"]
                attrs.append([f.name, x[0], x[1]])
            cls = short(tn)
            body = ", ".join(f"{a}={b}" for a, b, _ in attrs[:6])
            return [f"{cls}{{{body}}}", "obj", {"cls": cls, "attrs": attrs}]
        try:
            return [v.format_string(max_elements=20), tn]
        except Exception:
            return [str(v), tn]
    except Exception as e:  # nilai yang belum siap (memori belum diisi) dsb.
        return ["?", "?"]


def short(tn):
    return re.sub(r"<.*>", lambda m: m.group(0) if len(m.group(0)) < 24 else "<…>", tn)


def seq(items, n, tn):
    show = ", ".join(x[0] for x in items[:12]) + (", …" if n > 12 else "")
    return [f"[{show}]", tn, {"items": [x[:3] if len(x) > 2 else x for x in items], "n": n}]


def frame_vars(fr, line, args_only=False, seen_line=False):
    out = []
    seen = set()
    try:
        b = fr.block()
    except RuntimeError:
        return {}
    while b is not None and not b.is_global and not b.is_static:
        for sym in b:
            if not (sym.is_variable or sym.is_argument) or sym.name in seen:
                continue
            nm = sym.name
            if nm not in IDENT or nm.startswith(("~", "_", "$")) or nm in ("self",) and LANG != "rust":
                continue
            if args_only and not sym.is_argument:
                continue
            if not sym.is_argument and (sym.line > line or sym.line == line and not seen_line):
                continue
            seen.add(nm)
            try:
                out.append((sym.line, nm, val(sym.value(fr))))
            except Exception:
                pass
        if b.function is not None:
            break
        b = b.superblock
    out.sort(key=lambda x: x[0])
    return {nm: v for _, nm, v in out}


def globals_of(fr):
    out = {}
    try:
        st = fr.block().static_block
    except Exception:
        return out
    for blk in (st, st.global_block if st else None):
        if blk is None:
            continue
        for sym in blk:
            if sym.is_variable and sym.symtab and os.path.basename(sym.symtab.filename) == SRC and sym.name in IDENT:
                try:
                    out[sym.name] = val(sym.value())
                except Exception:
                    pass
    return out


def read(p):
    try:
        with open(p, encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


steps = []
rets = {}
visits = {}


class Fin(gdb.FinishBreakpoint):
    def __init__(self, fr, key):
        super().__init__(fr, internal=True)
        self.key = key

    def stop(self):
        try:
            rv = self.return_value
            rets[self.key] = val(rv) if rv is not None else None
        except Exception:
            rets[self.key] = None
        return False

    def out_of_scope(self):
        pass


def our_stack():
    """Bingkai milik berkas pelajar dari luar ke dalam: [(id, frame)]"""
    out = []
    fr = gdb.newest_frame()
    while fr is not None:
        try:
            sal = fr.find_sal()
        except Exception:
            sal = None
        if ours(sal):
            out.append(fr)
        fr = fr.older()
    out.reverse()
    return out


def fid(fr):
    try:
        return str(fr.read_register("rsp" if fr.older() is None else "rsp")) + ":" + fname(fr) + ":" + str(fr.older().read_register("rsp") if fr.older() else "")
    except Exception:
        return fname(fr)


def snapshot(stack, k=None, ln=None, extra=None):
    fr = stack[-1]
    sal = fr.find_sal()
    main_fr = next((f for f in stack if is_main(f)), None)
    g = dict(globals_of(fr))
    if main_fr is not None:
        ml = main_fr.find_sal().line
        g.update(frame_vars(main_fr, ml, seen_line=visits.get((0, ml), 0) > 1))
    s = {"ln": ln or sal.line, "fn": "" if is_main(fr) else fname(fr), "g": g, "o": read(OUT), "depth": len(stack)}
    if not is_main(fr):
        s["l"] = frame_vars(fr, sal.line, args_only=(k == "enter"), seen_line=visits.get((len(stack) - 1, sal.line), 0) > 1)
    if k:
        s["k"] = k
    if extra:
        s.update(extra)
    return s


def alive():
    try:
        return gdb.selected_inferior().pid != 0 and gdb.selected_thread() is not None
    except Exception:
        return False


gdb.execute(f"break {os.environ['RK_MAIN']}", to_string=True)
for b in (["rust_panic"] if LANG == "rust" else ["runtime.gopanic"] if LANG == "go" else []):
    try:
        gdb.execute(f"break {b}", to_string=True)
    except gdb.error:
        pass
if LANG == "go":
    gdb.execute("set environment GOMAXPROCS 1", to_string=True)
    gdb.execute("set environment GODEBUG asyncpreemptoff=1", to_string=True)
inp = os.environ.get("RK_INP") or "/dev/null"
gdb.execute(f"run < {inp} > {OUT} 2> {ERR}", to_string=True)
gdb.execute("delete 1", to_string=True)
if LANG in ("c", "cpp"):
    try:
        gdb.execute("call (int)setvbuf(stdout, 0, 2, 0)", to_string=True)
    except gdb.error:
        pass
STEP = "step"
if LANG == "go":
    # Go memindahkan stack goroutine saat tumbuh, sehingga step/finish (yang mengingat alamat bingkai) bisa
    # kehilangan jejak. Breakpoint di setiap baris berkas pelajar memakai alamat kode, jadi tetap aman.
    STEP = "continue"
    for n in range(1, len(LINES) + 1):
        if LINES[n - 1].strip() and not LINES[n - 1].strip().startswith("//"):
            try:
                gdb.execute(f"break {SRC}:{n}", to_string=True)
            except gdb.error:
                pass
try:
    gdb.execute("set scheduler-locking " + ("off" if LANG == "rust" else "step"), to_string=True)
except gdb.error:
    pass

cut = False
err = None
prev = []  # daftar kunci bingkai sebelumnya
prev_snap = None
last_key = None
guard = 0
while alive():
    guard += 1
    if guard > MAX * 30:
        cut = True
        break
    try:
        fr = gdb.newest_frame()
        nm = fr.name() or ""
    except gdb.error:
        break
    if nm in ("rust_panic", "runtime.gopanic") or nm.startswith(("std::panicking", "core::panicking")):
        stack = our_stack()
        if stack:
            s = snapshot(stack, "error")
            steps.append(s)
        err = "panic"
        break
    stack = our_stack()
    if not stack:
        # di luar kode pelajar (mis. setelah main selesai): biarkan program berakhir
        try:
            gdb.execute("continue", to_string=True)
        except gdb.error:
            pass
        continue
    top = stack[-1]
    sal = top.find_sal()
    if not ours(gdb.newest_frame().find_sal()):
        try:
            gdb.execute("finish" if STEP == "step" else STEP, to_string=True)
        except gdb.error:
            try:
                gdb.execute("step", to_string=True)
            except gdb.error:
                break
        continue
    keys = [f"{i}:{fname(f)}" for i, f in enumerate(stack)]
    cp = 0
    while cp < min(len(prev), len(keys)) and prev[cp] == keys[cp]:
        cp += 1
    while len(prev) > cp:
        k = prev.pop()
        if prev_snap is not None and len(steps) < MAX:
            s = dict(prev_snap)
            s["k"] = "leave"
            s["ret"] = rets.pop(k, None)
            steps.append(s)
    for j in range(cp, len(keys)):
        for vk in [x for x in visits if x[0] >= j]:
            del visits[vk]
        f = stack[j]
        if not is_main(f):
            try:
                Fin(f, keys[j])
            except Exception:
                pass
            fl = f.function().line if f.function() else f.find_sal().line
            if len(steps) < MAX:
                steps.append(snapshot(stack[: j + 1], "enter", fl))
    prev = keys
    if len(steps) >= MAX:
        cut = True
        break
    vk = (len(stack) - 1, sal.line)
    loopy = re.match(r"^\s*(\}\s*)?(for|while|loop|foreach)\b", LINES[sal.line - 1] if 0 < sal.line <= len(LINES) else "")
    same = STEP == "step" and bool(steps) and steps[-1].get("k") is None and steps[-1]["ln"] == sal.line and steps[-1]["depth"] == len(stack)
    if loopy or not same:
        visits[vk] = visits.get(vk, 0) + 1
    s = snapshot(stack)
    if same and not loopy:
        steps[-1] = s
    else:
        steps.append(s)
    prev_snap = s
    txt = LINES[sal.line - 1] if 0 < sal.line <= len(LINES) else ""
    if loopy and not txt.rstrip().endswith("{") and ";" in txt.split(")", 1)[-1] and len(steps) < MAX:
        # badan perulangan di baris yang sama: `step` akan menghabiskan semua putaran sekaligus.
        # Jalan per instruksi dan catat satu langkah setiap kali lompat balik (satu putaran).
        line = sal.line
        last = int(gdb.newest_frame().pc())
        n_i = 0
        try:
            while alive() and n_i < 200000 and len(steps) < MAX:
                gdb.execute("nexti", to_string=True)
                n_i += 1
                f2 = gdb.newest_frame()
                pc = int(f2.pc())
                sl = f2.find_sal()
                if not ours(sl) or sl.line != line or len(our_stack()) != len(stack):
                    break
                if pc < last:
                    visits[vk] = visits.get(vk, 0) + 1
                    steps.append(snapshot(stack))
                last = pc
        except gdb.error:
            pass
        continue
    try:
        gdb.execute(STEP, to_string=True)
    except gdb.error:
        break

exitcode = None
if alive():
    # sinyal (segfault, abort) atau terpotong
    try:
        sig = str(gdb.parse_and_eval("$_siginfo.si_signo"))
    except Exception:
        sig = None
    if not cut and err is None and sig:
        stack = our_stack()
        if stack:
            steps.append(snapshot(stack, "error"))
        err = "signal:" + sig
    try:
        gdb.execute("kill", to_string=True)
    except gdb.error:
        pass
else:
    try:
        exitcode = int(gdb.parse_and_eval("$_exitcode"))
    except Exception:
        exitcode = None
    if prev_snap is not None:
        while prev:
            k = prev.pop()
            if prev:
                s = dict(prev_snap)
                s["k"] = "leave"
                s["ret"] = rets.pop(k, None)
                steps.append(s)

json.dump({"steps": steps, "out": read(OUT), "stderr": read(ERR), "cut": cut, "err": err, "exit": exitcode},
          open(os.path.join(DIR, "res.json"), "w"), ensure_ascii=False)
