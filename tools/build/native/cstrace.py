"""Pelacak langkah untuk C#. Program dikompilasi dengan csc (info debug portabel, tanpa optimasi), lalu
netcoredbg menjalankannya lewat antarmuka MI dan berhenti di setiap titik urutan (sequence point) milik
Program.cs. Di setiap titik dicatat: baris, fungsi, variabel yang sudah dideklarasikan, dan keluaran sejauh ini.

Hasil mentahnya sama dengan gtrace.py (C, C++, Go, Rust): {steps, out, stderr, cut, err, exit}, sehingga
klasifikasi baris (if, for, print, ...) tetap dikerjakan oleh tools/build/game_native.py.
"""
import json
import os
import re
import subprocess
import time
from pathlib import Path

DBG = os.environ.get("RK_NETCOREDBG", "/tmp/tc/netcoredbg/netcoredbg")
SRC = "Program.cs"

USINGS = "global using System;\nglobal using System.Collections.Generic;\nglobal using System.Linq;\nglobal using System.Threading.Tasks;\n"
INIT = """static class RkInit
{
    [System.Runtime.CompilerServices.ModuleInitializer]
    internal static void Init()
    {
        var w = new System.IO.StreamWriter(System.Environment.GetEnvironmentVariable("RK_OUT") ?? "out.txt") { AutoFlush = true };
        System.Console.SetOut(w);
        var i = System.Environment.GetEnvironmentVariable("RK_IN");
        System.Console.SetIn(string.IsNullOrEmpty(i) ? new System.IO.StringReader("") : new System.IO.StreamReader(i));
        System.Globalization.CultureInfo.DefaultThreadCurrentCulture = System.Globalization.CultureInfo.GetCultureInfo("id-ID");
        System.Globalization.CultureInfo.CurrentCulture = System.Globalization.CultureInfo.GetCultureInfo("id-ID");
    }
}
"""
RUNTIME = '{"runtimeOptions":{"tfm":"net8.0","framework":{"name":"Microsoft.NETCore.App","version":"8.0.0"}}}'


def _sdk():
    base = Path("/usr/lib/dotnet")
    if not base.exists():
        base = Path(subprocess.run(["dotnet", "--list-sdks"], capture_output=True, text=True).stdout.split("[")[-1].strip(" ]\n")).parent
    csc = sorted(base.glob("sdk/*/Roslyn/bincore/csc.dll"))[-1]
    ref = sorted(base.glob("packs/Microsoft.NETCore.App.Ref/*/ref/net8.0"))[-1]
    return str(csc), [str(p) for p in sorted(ref.glob("*.dll"))]


def compile_(d, code):
    """Mengembalikan None jika berhasil, atau [baris, pesan] untuk galat kompilasi pertama."""
    d = Path(d)
    (d / SRC).write_text(code)
    (d / "RkInit.cs").write_text(INIT)
    (d / "Usings.cs").write_text(USINGS)
    (d / "prog.runtimeconfig.json").write_text(RUNTIME)
    csc, refs = _sdk()
    p = subprocess.run(["dotnet", csc, "-nologo", "-debug:portable", "-optimize-", "-nullable:disable", "-langversion:latest",
                        "-nowarn:CS0219,CS0168,CS8321,CS1998", "-out:prog.dll", *[f"-r:{r}" for r in refs], SRC, "RkInit.cs", "Usings.cs"],
                       cwd=d, capture_output=True, text=True)
    if p.returncode != 0:
        for ln in p.stdout.splitlines():
            m = re.match(r"Program\.cs\((\d+),\d+\): error (CS\d+): (.*)", ln)
            if m:
                return [int(m.group(1)), m.group(3)]
        return [None, (p.stdout + p.stderr).strip()[:200]]
    return None


# ---------- MI ----------

def _mi_value(s, i):
    """Parser kecil untuk nilai MI: "teks", {a=..}, [..]. Mengembalikan (nilai, posisi)."""
    c = s[i]
    if c == '"':
        j = i + 1
        out = []
        while s[j] != '"':
            if s[j] == "\\":
                nx = s[j + 1]
                out.append({"n": "\n", "t": "\t", '"': '"', "\\": "\\"}.get(nx, nx))
                j += 2
            else:
                out.append(s[j])
                j += 1
        return "".join(out), j + 1
    if c in "{[":
        close = "}" if c == "{" else "]"
        j = i + 1
        obj = {} if c == "{" else []
        while s[j] != close:
            m = re.match(r"([\w-]+)=", s[j:])
            if m:
                key = m.group(1)
                j += len(m.group(0))
                v, j = _mi_value(s, j)
                if isinstance(obj, dict):
                    obj[key] = v
                else:
                    obj.append(v)
            else:
                v, j = _mi_value(s, j)
                if isinstance(obj, list):
                    obj.append(v)
            if s[j] == ",":
                j += 1
        return obj, j + 1
    raise ValueError(s[i:i + 40])


def _mi_record(line):
    """'5^done,a="1",b={..}' -> ('done', {a:..})"""
    m = re.match(r"^(\d*)([\^*=])([\w-]+),?(.*)$", line)
    if not m:
        return None, {}
    rest = m.group(4)
    obj = {}
    i = 0
    while i < len(rest):
        km = re.match(r"([\w-]+)=", rest[i:])
        if not km:
            break
        i += len(km.group(0))
        v, i = _mi_value(rest, i)
        obj[km.group(1)] = v
        if i < len(rest) and rest[i] == ",":
            i += 1
    return m.group(3), obj


class Dbg:
    def __init__(self, d, inp):
        env = {**os.environ, "RK_OUT": str(Path(d) / "stdout.txt"), "RK_IN": inp or "", "DOTNET_CLI_TELEMETRY_OPTOUT": "1"}
        self.p = subprocess.Popen([DBG, "--interpreter=mi", "--", "dotnet", "prog.dll"], cwd=d, stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1, env=env)
        self.tok = 0
        self.pending = []
        self.stderr = []
        self.thread = "1"

    def cmd(self, c):
        self.tok += 1
        t = str(self.tok)
        self.p.stdin.write(f"{t}{c}\n")
        self.p.stdin.flush()
        while True:
            ln = self.p.stdout.readline()
            if not ln:
                raise EOFError
            ln = ln.rstrip("\n")
            if ln.startswith(t + "^"):
                return _mi_record(ln)
            if ln.startswith("*stopped"):
                self.pending.append(ln)
            elif ln.startswith("@"):
                self.stderr.append(_mi_value(ln, 1)[0])

    def wait(self, timeout=30):
        if self.pending:
            return _mi_record(self.pending.pop(0))[1]
        end = time.time() + timeout
        while time.time() < end:
            ln = self.p.stdout.readline()
            if not ln:
                return {"reason": "exited"}
            ln = ln.rstrip("\n")
            if ln.startswith("*stopped"):
                return _mi_record(ln)[1]
            if ln.startswith("@"):
                self.stderr.append(_mi_value(ln, 1)[0])
        return {"reason": "timeout"}

    def close(self):
        try:
            self.p.kill()
        except Exception:
            pass


# ---------- nilai ----------

PRIM = {"int", "long", "short", "byte", "sbyte", "uint", "ulong", "ushort", "double", "float", "decimal", "bool", "string", "char", "object"}
GEN = re.compile(r"System\.(Collections\.Generic|Collections\.Immutable|Threading\.Tasks|Text|Diagnostics)\.")


def tshort(t):
    t = GEN.sub("", t or "?")
    t = re.sub(r"System\.ValueTuple<([^<>]*)>", lambda m: "(" + m.group(1) + ")", t)
    t = re.sub(r"<>f__AnonymousType\d+<[^<>]*>", "anonim", t)
    return t


def qnum(v, t):
    if t == "char":
        m = re.match(r"^\d+ '(.*)'$", v)
        return f"'{m.group(1)}'" if m else v
    if t == "bool":
        return v.lower()
    return v


class Vals:
    def __init__(self, dbg):
        self.d = dbg
        self.made = []

    def create(self, expr, frame=None):
        self.frame = frame
        f = f" --thread {self.d.thread} --frame {frame}" if frame is not None else ""
        k, r = self.d.cmd(f'-var-create - * "{expr}"{f}')
        if k != "done":
            return None
        self.made.append(r["name"])
        return r

    def kids(self, name):
        f = f" --thread {self.d.thread} --frame {self.frame}" if getattr(self, "frame", None) is not None else ""
        k, r = self.d.cmd(f"-var-list-children --all-values {name}{f}")
        if k != "done":
            return []
        ch = r.get("children") or []
        return [c if "name" in c else c.get("child", c) for c in ch]

    def flush(self):
        # -var-delete membuat netcoredbg memakai ulang nama var, sehingga anak dari var lama bisa tertukar.
        # Programnya pendek, jadi var dibiarkan sampai debugger ditutup.
        self.made = []

    def conv(self, r, depth=0):
        v = r.get("value", "?")
        t = r.get("type", "?")
        ts = tshort(t)
        if v == "null":
            return ["null", ts]
        base = t.rstrip("?")
        if base in PRIM or r.get("numchild") in ("0", None):
            return [qnum(v, base), ts]
        if depth >= 2:
            return ["…", ts]
        if t.endswith("]") and "[" in t and not t.startswith("System.Collections"):
            items = [self.conv(c, depth + 1) for c in self.kids(r["name"])[:24]]
            m = re.search(r"\[(\d+)\]", v)
            return self.seq(items, int(m.group(1)) if m else len(items), ts)
        if re.match(r"System\.Collections\.Generic\.(List|Queue|Stack|HashSet|LinkedList|SortedSet)<", t):
            kids = {c["exp"]: c for c in self.kids(r["name"])}
            n = int(kids.get("_size", kids.get("_count", kids.get("Count", {}))).get("value", "0") or 0)
            if "_items" in kids:
                items = [self.conv(c, depth + 1) for c in self.kids(kids["_items"]["name"])[:min(n, 24)]]
                return self.seq(items, n, ts)
            if "_slots" in kids or "_entries" in kids:
                ents = self.kids((kids.get("_entries") or kids.get("_slots"))["name"])[:min(n, 24)]
                items = []
                for e in ents:
                    ek = {c["exp"]: c for c in self.kids(e["name"])}
                    if "Value" in ek:
                        items.append(self.conv(ek["Value"], depth + 1))
                return self.seq(items, n, ts)
            return [f"{ts} (Count = {n})", ts]
        if re.match(r"System\.Collections\.Generic\.(Dictionary|SortedDictionary)<", t):
            kids = {c["exp"]: c for c in self.kids(r["name"])}
            n = int(kids.get("_count", kids.get("Count", {})).get("value", "0") or 0)
            pairs = []
            if "_entries" in kids:
                for e in self.kids(kids["_entries"]["name"])[:n]:
                    ek = {c["exp"]: c for c in self.kids(e["name"])}
                    if "key" not in ek or "value" not in ek or int(ek.get("next", {}).get("value", "-1")) < -1:
                        continue  # entri yang sudah dihapus
                    key = self.conv(ek["key"], depth + 1)
                    x = self.conv(ek["value"], depth + 1)
                    pairs.append([key[0], x[0], x[1]])
            show = ", ".join(f"[{a}] = {b}" for a, b, _ in pairs[:6]) + (", …" if len(pairs) > 6 else "")
            return ["{ " + show + " }" if pairs else "{ }", ts, {"pairs": pairs, "n": len(pairs)}]
        if t.startswith("System.ValueTuple<"):
            kids = [c for c in self.kids(r["name"]) if re.match(r"^Item\d+$", c["exp"])]
            items = [self.conv(c, depth + 1) for c in kids]
            return ["(" + ", ".join(x[0] for x in items) + ")", ts]
        if t.startswith("System.") or "{System." in v:
            return [v.strip("{}"), ts]
        attrs = []
        for c in self.kids(r["name"]):
            nm = c.get("exp", "")
            if nm in ("EqualityContract",) or nm.startswith(("<", "_")) or "." in nm or "Raw View" in nm or "Static members" in nm:
                continue
            x = self.conv(c, depth + 1)
            attrs.append([nm, x[0], x[1]])
        cls = "anonim" if "AnonymousType" in t else ts
        body = ", ".join(f"{a} = {b}" for a, b, _ in attrs[:6])
        head = f"{{ {body} }}" if cls == "anonim" else f"{cls} {{ {body} }}"
        return [head, "obj", {"cls": cls, "attrs": attrs}]

    @staticmethod
    def seq(items, n, ts):
        show = ", ".join(x[0] for x in items[:12]) + (", …" if n > 12 else "")
        return [f"[{show}]", ts, {"items": [x[:3] if len(x) > 2 else x for x in items], "n": n}]


# ---------- pelacak ----------

def fname(func):
    """'Program.<<Main>$>g__Diskon|0_0()' -> 'Diskon'; 'Kasir.Tambah()' -> 'Kasir.Tambah'"""
    f = re.sub(r"\(\)$", "", func or "?")
    m = re.search(r"g__(\w+)\|", f)
    if m:
        return m.group(1)
    if re.search(r"b__\d", f):
        return "lambda"
    f = re.sub(r"^Program\.", "", f)
    if f.endswith(".ctor"):
        return "new " + f[:-6].split(".")[-1]
    return f


def decl_lines(lines):
    """nama variabel -> baris pertama deklarasinya (1-based)."""
    out = {}
    ty = r"(?:var|int|long|short|byte|double|float|decimal|string|bool|char|object|dynamic|[A-Z]\w*(?:<[^;=()]*?>)?(?:\[\])?\??|\([^()=;]*\)(?:\[\])?)"
    for i, t in enumerate(lines, 1):
        s = re.sub(r'"(?:\\.|[^"\\])*"', '""', t)
        for m in re.finditer(ty + r"\s+([a-z_]\w*)\s*(?==(?!=)|;|\bin\b|\))", s):
            out.setdefault(m.group(1), i)
        for m in re.finditer(r"\bout\s+(?:var|int|long|double|decimal|string|bool|\w+)\s+(\w+)", s):
            out.setdefault(m.group(1), i)
        for m in re.finditer(r"\bvar\s*\(([^()]*)\)", s):
            for nm in re.findall(r"\w+", m.group(1)):
                out.setdefault(nm, i)
        for m in re.finditer(r"\(\s*((?:(?:var|int|string|decimal|double|bool)\s+\w+\s*,?\s*)+)\)\s*(?:in\b|=)", s):
            for nm in re.findall(r"(?:var|int|string|decimal|double|bool)\s+(\w+)", m.group(1)):
                out.setdefault(nm, i)
        for m in re.finditer(r"\bcatch\s*\(\s*\w+\s+(\w+)\s*\)", s):
            out.setdefault(m.group(1), i)
    return out


def head_line(lines, name, cur):
    """Baris kepala method/fungsi lokal/konstruktor bernama name, atau cur jika tidak ketemu."""
    start = 0
    cls = name[4:] if name.startswith("new ") else (name.split(".")[0] if "." in name else None)
    if cls:
        for i, t in enumerate(lines):
            if re.search(rf"\b(class|record|struct)\s+{re.escape(cls)}\b", t):
                start = i
                break
    if name.startswith("new "):
        for i in range(start, len(lines)):
            if re.match(rf"^\s*(?:(?:public|private|protected|internal)\s+)?{re.escape(cls)}\s*\(", lines[i]):
                return i + 1
        return start + 1 if cls else cur
    nm = name.split(".")[-1]
    for i in range(start, len(lines)):
        t = lines[i]
        if t.rstrip().endswith(";") and "=>" not in t:
            continue  # deklarasi tanpa isi (interface/abstract)
        if re.match(rf"^\s*(?:(?:public|private|protected|internal|static|async|override|virtual|abstract)\s+)*[\w<>\[\]?,()\s]+?\s+{re.escape(nm)}\s*\(", t) and not re.match(r"^\s*(return|var|await)\b", t):
            return i + 1
    return cur


def run(d, inp=None, max_steps=400, timeout=60):
    lines = (Path(d) / SRC).read_text().split("\n")
    decl = decl_lines(lines)
    loopy = {i for i, t in enumerate(lines, 1) if re.match(r"^\s*(for|foreach|while)\b", t)}
    inline_body = {}
    for i in loopy:
        t = lines[i - 1]
        k = t.index("(") if "(" in t else -1
        depth = 0
        for j in range(k, len(t)):
            depth += t[j] == "("
            depth -= t[j] == ")"
            if depth == 0 and k >= 0:
                if t[j + 1:].strip() and not t[j + 1:].strip().startswith(("{", "//")):
                    inline_body[i] = j + 1  # kolom (1-based) tanda kurung tutup kepala perulangan
                break
    body_seen = set()
    out_f = Path(d) / "stdout.txt"
    dbg = Dbg(d, inp)
    vals = Vals(dbg)
    steps = []
    prev = []
    prev_snap = None
    cut = False
    err = None
    exitcode = None
    t0 = time.time()

    def frames():
        k, r = dbg.cmd(f"-stack-list-frames --thread {dbg.thread}")
        fr = []
        for f in r.get("stack", []):
            f = f.get("frame", f) if isinstance(f, dict) else f
            fr.append(f)
        return fr

    def visible(name, cur, top_line_kind):
        if re.match(r"^(args|A_\d+)$", name) or "<" in name or name.startswith(("CS$", "$")):
            return False
        dl = decl.get(name)
        if dl is None:
            return True
        return dl < cur or (dl == cur and cur in loopy)

    def frame_vars(level, cur, args_only=False):
        k, r = dbg.cmd(f"-stack-list-variables --thread {dbg.thread} --frame {level} --simple-values")
        res = {}
        for v in r.get("variables", []):
            v = v.get("variable", v) if "name" not in v else v
            nm = v.get("name", "")
            if "<>" in nm or nm.startswith("CS$"):
                obj = vals.create(nm, level)
                if obj:
                    for c in vals.kids(obj["name"]):
                        cn = c.get("exp", "")
                        if "<" in cn or cn.startswith("CS$"):
                            continue
                        if visible(cn, cur, None) or args_only:
                            res[cn] = vals.conv(c)
                continue
            if args_only:
                if decl.get(nm) is not None and decl[nm] >= cur:
                    continue
            elif not visible(nm, cur, None):
                continue
            x = vals.create(nm, level)
            if x:
                try:
                    res[nm] = vals.conv(x)
                except Exception:
                    res[nm] = [x.get("value", "?"), tshort(x.get("type", "?"))]
        return dict(sorted(res.items()))

    def read_out():
        try:
            return out_f.read_text()
        except Exception:
            return ""

    def snapshot(stack, k=None, ln=None):
        top = stack[-1]
        main_i = 0
        g = frame_vars(int(stack[main_i]["level"]), int(stack[main_i]["line"]))
        s = {"ln": ln or int(top["line"]), "fn": "" if len(stack) == 1 else fname(top["func"]), "g": g, "o": read_out(), "depth": len(stack)}
        if len(stack) > 1:
            s["l"] = frame_vars(int(top["level"]), int(top["line"]), args_only=(k == "enter"))
        if k:
            s["k"] = k
        vals.flush()
        return s

    try:
        dbg.cmd("-gdb-set just-my-code 1")
        dbg.cmd("-gdb-set enable-step-filtering 1")
        dbg.cmd("-break-exception-insert --mda user-unhandled *")
        dbg.cmd("-exec-run")
        guard = 0
        while True:
            guard += 1
            if time.time() - t0 > timeout or guard > max_steps * 20:
                cut = True
                break
            st = dbg.wait(timeout=max(1, timeout - (time.time() - t0)))
            reason = st.get("reason", "")
            dbg.thread = st.get("thread-id", dbg.thread)
            if reason in ("exited", "timeout"):
                if reason == "exited":
                    exitcode = int(st.get("exit-code", "0") or 0)
                else:
                    cut = True
                break
            fr = frames()
            if fr and os.path.basename(fr[0].get("file", "")) == SRC and fname(fr[0].get("func")) == "lambda":
                dbg.cmd("-exec-finish")  # lambda (mis. di LINQ) dilewati: dipanggil dari dalam pustaka, bukan baris demi baris
                continue
            ours = []
            gap = False
            for f in fr:
                if os.path.basename(f.get("file", "")) != SRC:
                    gap = True
                    continue
                if ours and gap and ours[-1].get("func") == f.get("func"):
                    continue  # blok catch/finally tampil sebagai bingkai tambahan dari method yang sama
                ours.append(f)
                gap = False
            for k in range(2, len(ours)):
                if ours[k].get("func") == ours[0].get("func"):
                    # blok catch berjalan sebagai bingkai di atas bingkai yang melempar: gabungkan ke method aslinya
                    top_f = dict(ours[k])
                    top_f["line"], top_f["col"] = ours[0]["line"], ours[0].get("col", "1")
                    top_f["level"] = ours[0]["level"]
                    ours = [top_f] + ours[k + 1:]
                    break
            if not ours:
                dbg.cmd("-exec-finish" if fr else "-exec-continue")
                continue
            stack = list(reversed(ours))  # luar -> dalam
            top = stack[-1]
            line = int(top["line"])
            txt = lines[line - 1].strip() if 0 < line <= len(lines) else ""
            if reason.startswith("exception"):
                s = snapshot(stack, "error")
                steps.append(s)
                m = st.get("exception-name") or ""
                msg = st.get("exception") or st.get("exception-message") or ""
                err = [m.split(".")[-1] or "Exception", msg]
                break
            keys = [f"{i}:{fname(f['func'])}" for i, f in enumerate(stack)]
            cp = 0
            while cp < min(len(prev), len(keys)) and prev[cp] == keys[cp]:
                cp += 1
            while len(prev) > cp:
                prev.pop()
                if prev_snap is not None and len(steps) < max_steps:
                    s = dict(prev_snap)
                    s["k"] = "leave"
                    s["ret"] = None
                    steps.append(s)
            for j in range(cp, len(keys)):
                if j == 0:
                    continue
                nm = fname(stack[j]["func"])
                hl = head_line(lines, nm, int(stack[j]["line"]))
                if len(steps) < max_steps:
                    steps.append(snapshot(stack[: j + 1], "enter", hl))
            prev = keys
            if len(steps) >= max_steps:
                cut = True
                break
            if txt in ("{", "}", "};") or not txt:
                dbg.cmd("-exec-step")
                continue
            col = int(top.get("col", "1") or 1)
            if line in inline_body and col > inline_body[line]:
                body_seen.add(line)  # badan perulangan satu baris: satu langkah per putaran dicatat di kepalanya
                dbg.cmd("-exec-step")
                continue
            s = snapshot(stack)
            last = steps[-1] if steps else None
            same = bool(last) and last.get("k") is None and last["ln"] == line and last["depth"] == len(stack)
            if same and line not in body_seen:
                steps[-1] = s  # beberapa titik urutan di baris yang sama: simpan keadaan terakhirnya
            else:
                steps.append(s)
            body_seen.discard(line)
            prev_snap = s
            dbg.cmd("-exec-step")
    except EOFError:
        pass
    finally:
        dbg.close()
    se = "\n".join(dbg.stderr)
    if err is None:
        m = re.search(r"Unhandled exception\. ([\w.]+): (.*)", se)
        if m:
            err = [m.group(1).split(".")[-1], m.group(2).strip()]
    return {"steps": steps, "out": read_out(), "stderr": se, "cut": cut, "err": err, "exit": exitcode}


if __name__ == "__main__":
    import sys
    d = sys.argv[1]
    print(json.dumps(run(d), ensure_ascii=False, indent=1)[:6000])
