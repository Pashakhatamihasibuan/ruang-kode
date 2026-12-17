"""Visualisasi eksekusi Python langkah demi langkah untuk halaman /visualisasi (dijalankan di Pyodide).

run(code, inputs) mengembalikan:
{
  "steps": [{
    "ln": baris yang AKAN dijalankan (atau baris tempat fungsi kembali / error),
    "ev": "line" | "call" | "return" | "exception",
    "stack": [{"fn": nama, "fid": nomor frame, "vars": [[nama, nilai]], "ret": nilai?}],   # frame global dulu
    "heap": {"id": objek},
    "o": keluaran sejauh ini,
    "exc": "TipeError: pesan"?
  }],
  "cut": True bila langkah dipotong, "err": {"msg", "ln"}?
}
nilai: ["p", teks, jenis] untuk angka/teks/bool/None, ["r", id] untuk rujukan ke objek di heap.
objek: {"t": "list"|"tuple"|"set"|"dict"|"obj"|"class"|"func"|"other", ...}."""
import io
import sys
import types

MAX_STEPS = 1000
MAX_ITEMS = 40
FILE = "<kode>"
PRIM = (int, float, complex, str, bool, type(None))
HIDE = {"__builtins__", "__name__", "__doc__", "__package__", "__loader__", "__spec__", "__annotations__", "__file__", "__cached__", "input"}


class _Stop(Exception):
    pass


def run(code, inputs=""):
    queue = [x for x in str(inputs or "").split("\n")] if inputs else []
    out = io.StringIO()

    def fake_input(prompt=""):
        out.write(str(prompt))
        v = queue.pop(0) if queue else ""
        out.write(v + "\n")
        return v

    g = {"__name__": "__main__", "__builtins__": __builtins__, "input": fake_input}
    ids = {}      # id(obj) -> nomor tampilan
    keep = []     # menahan objek agar id() tidak dipakai ulang selama rekaman
    fids = {}
    steps = []
    res = {"steps": steps, "cut": False}

    def ref(o):
        k = id(o)
        if k not in ids:
            ids[k] = len(ids) + 1
            keep.append(o)
        return ids[k]

    def enc(v, heap):
        if isinstance(v, PRIM):
            if isinstance(v, str):
                t = repr(v)
                if len(t) > 80:
                    t = t[:77] + "…'"
                return ["p", t, "str"]
            return ["p", repr(v), type(v).__name__]
        n = ref(v)
        if str(n) not in heap:
            heap[str(n)] = None  # tanda sedang diisi (untuk siklus)
            heap[str(n)] = obj(v, heap)
        return ["r", n]

    def obj(v, heap):
        t = type(v)
        if isinstance(v, (list, tuple)) or t.__name__ == "deque":
            items = list(v)
            d = {"t": "tuple" if isinstance(v, tuple) else "list", "items": [enc(x, heap) for x in items[:MAX_ITEMS]]}
            if t.__name__ == "deque":
                d["cls"] = "deque"
            if len(items) > MAX_ITEMS:
                d["more"] = len(items) - MAX_ITEMS
            return d
        if isinstance(v, (set, frozenset)):
            items = sorted(v, key=repr)
            d = {"t": "set", "items": [enc(x, heap) for x in items[:MAX_ITEMS]]}
            if len(items) > MAX_ITEMS:
                d["more"] = len(items) - MAX_ITEMS
            return d
        if isinstance(v, dict):
            items = list(v.items())
            d = {"t": "dict", "pairs": [[enc(a, heap), enc(b, heap)] for a, b in items[:MAX_ITEMS]]}
            if t is not dict:
                d["cls"] = t.__name__
            if len(items) > MAX_ITEMS:
                d["more"] = len(items) - MAX_ITEMS
            return d
        if isinstance(v, types.FunctionType):
            c = v.__code__
            params = list(c.co_varnames[: c.co_argcount + c.co_kwonlyargcount])
            if c.co_flags & 4:
                params.append("*" + c.co_varnames[c.co_argcount + c.co_kwonlyargcount])
            nm = "lambda" if v.__name__ == "<lambda>" else v.__name__
            return {"t": "func", "s": f"{nm}({', '.join(params)})"}
        if isinstance(v, type):
            attrs = [[k, enc(x, heap)] for k, x in vars(v).items() if not k.startswith("__") or k == "__init__"][:MAX_ITEMS]
            return {"t": "class", "cls": v.__name__, "attrs": attrs}
        if isinstance(v, types.ModuleType):
            return {"t": "other", "s": f"modul {v.__name__}"}
        if isinstance(v, (types.BuiltinFunctionType, types.MethodType, types.BuiltinMethodType)):
            return {"t": "other", "s": f"fungsi bawaan {getattr(v, '__name__', '')}"}
        dd = getattr(v, "__dict__", None)
        if isinstance(dd, dict) and getattr(t, "__module__", "") == "__main__":
            return {"t": "obj", "cls": t.__name__, "attrs": [[k, enc(x, heap)] for k, x in list(dd.items())[:MAX_ITEMS]]}
        r = repr(v)
        return {"t": "other", "cls": t.__name__, "s": r if len(r) <= 80 else r[:77] + "…"}

    def show(name, v):
        return name not in HIDE and not (name.startswith("__") and name.endswith("__"))

    def user_frames(frame):
        fs = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == FILE:
                fs.append(f)
            f = f.f_back
        return fs[::-1]

    def snap(frame, ev, extra=None):
        heap = {}
        stack = []
        for f in user_frames(frame):
            if f.f_code.co_name == "<module>":
                items = [(k, v) for k, v in g.items() if show(k, v)]
                fid = 0
                name = "Global"
            else:
                fid = fids.setdefault(id(f), len(fids) + 1)
                if len(keep) < 100000:
                    keep.append(f)
                items = [(k, v) for k, v in f.f_locals.items() if not (k.startswith("__") and k.endswith("__"))]
                name = f.f_code.co_name
            stack.append({"fn": name, "fid": fid, "vars": [[k, enc(v, heap)] for k, v in items]})
        s = {"ln": frame.f_lineno, "ev": ev, "stack": stack, "heap": heap, "o": out.getvalue()}
        if extra:
            if "ret" in extra and stack:
                stack[-1]["ret"] = enc(extra["ret"], heap)
            if "exc" in extra:
                s["exc"] = extra["exc"]
        steps.append(s)
        if len(steps) >= MAX_STEPS:
            res["cut"] = True
            raise _Stop

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILE:
            return None
        if event == "call":
            if frame.f_code.co_name != "<module>":
                snap(frame, "call")
            return tracer
        if event == "line":
            snap(frame, "line")
        elif event == "return":
            if frame.f_code.co_name != "<module>":
                snap(frame, "return", {"ret": arg})
        elif event == "exception":
            e = arg[1]
            snap(frame, "exception", {"exc": f"{type(e).__name__}: {e}"})
        return tracer

    try:
        comp = compile(code, FILE, "exec")
    except SyntaxError as e:
        res["err"] = {"msg": f"{type(e).__name__}: {e.msg}", "ln": e.lineno or 0}
        return res
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    sys.settrace(tracer)
    last = None
    try:
        exec(comp, g)
    except _Stop:
        pass
    except BaseException as e:  # noqa: BLE001
        tb = e.__traceback__
        ln = 0
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                ln = tb.tb_lineno
            tb = tb.tb_next
        last = {"msg": f"{type(e).__name__}: {e}", "ln": ln}
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr = old_out, old_err
    if last:
        res["err"] = last
    # langkah terakhir: keadaan setelah program selesai
    if not res["cut"]:
        heap = {}
        items = [(k, v) for k, v in g.items() if show(k, v)]
        steps.append({"ln": 0, "ev": "end" if not last else "error", "stack": [{"fn": "Global", "fid": 0, "vars": [[k, enc(v, heap)] for k, v in items]}],
                      "heap": heap, "o": out.getvalue(), **({"exc": last["msg"]} if last else {})})
    return res
