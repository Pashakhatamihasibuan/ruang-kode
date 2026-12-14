"""Game interaktif untuk jalur C, C++, Go, Rust, Ruby, dan PHP.

Sama seperti game_java.py: setiap contoh dan misi dijalankan sungguhan saat build, langkah demi langkah.
- C, C++, Go, Rust: dikompilasi dengan info debug tanpa optimasi, lalu dijalankan di bawah gdb
  (tools/build/native/gtrace.py) yang berhenti di setiap baris berkas pelajar.
- Ruby: TracePoint (tools/build/native/rtrace.rb).
- PHP: kode diberi titik rekam sebelum setiap pernyataan dengan tokenizer PHP (tools/build/native/ptrace.php).
Semua pelacak menghasilkan langkah mentah (baris, fungsi, kedalaman, variabel, keluaran). Jenis baris (if, for,
print, ...) dan hasil kondisi ditentukan di sini dari teks sumber, dengan aturan yang sama seperti pelacak JVM.
src/game/<jalur>.json berisi "_kind": "native" dan "_lang": "c" | "cpp" | "go" | "rust" | "ruby" | "php".
Kode misi boleh berupa program lengkap atau potongan isi main; potongan dibungkus tanpa menggeser nomor baris.
Hasil disimpan di tools/build/.cache/native (kunci: hash bahasa + kode + pelacak).
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import game_java as gj

HERE = Path(__file__).resolve().parent
NAT = HERE / "native"
CACHE = HERE / ".cache" / "native"
MAX = 400
WORKERS = 4

EXT = {"c": "c", "cpp": "cpp", "go": "go", "rust": "rs", "ruby": "rb", "php": "php", "r": "R", "csharp": "cs", "dart": "dart"}
BRACE = {"c", "cpp", "go", "rust", "php", "r", "csharp", "dart"}

# Potongan kode dibungkus pada SATU baris di atasnya agar nomor baris pelajar tidak bergeser.
WRAP = {
    "c": ("#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <stdbool.h>\n#include <math.h>\nint main(void) {", "\nreturn 0;\n}\n"),
    "cpp": ("#include <bits/stdc++.h>\nusing namespace std;\nint main() {", "\nreturn 0;\n}\n"),
    "go": ("package main\nimport \"fmt\"\nvar _ = fmt.Sprint\nfunc main() {", "\n}\n"),
    "rust": ("#![allow(unused)]\nfn main() {", "\n}\n"),
}
PRINT = {
    "c": r"^(printf|puts|putchar|fprintf\s*\(\s*stdout)\b",
    "cpp": r"^(std::)?(cout|printf|puts|println|print)\b",
    "go": r"^fmt\.(Print|Println|Printf)\b",
    "rust": r"^(println!|print!|dbg!)",
    "ruby": r"^(puts|print|p|pp|printf)\b",
    "php": r"^(echo|print|printf|print_r|var_dump)\b",
    "r": r"^(print|cat|message|writeLines|str|summary)\s*\(",
    "csharp": r"^Console\.(Write|WriteLine)\b",
    "dart": r"^(print|stdout\.write(ln)?)\s*\(",
}

DART_BOOT = ("\nvoid main() { __a.runZoned(() => __rkMain(), zoneSpecification: __a.ZoneSpecification(print: (s, p, z, line) "
             "{ __io.File('out.txt').writeAsStringSync('$line\\n', mode: __io.FileMode.append); })); }\n")


def _src_hash():
    h = hashlib.sha256()
    for f in sorted(NAT.glob("*")):
        if f.is_file():
            h.update(f.read_bytes())
    h.update(Path(__file__).read_bytes())
    return h.hexdigest()[:16]


def program(lang, code):
    """-> (isi berkas, offset baris)"""
    if lang == "c" or lang == "cpp":
        if re.search(r"\bint\s+main\s*\(", code):
            return code, 0
    elif lang == "go":
        if re.search(r"^package\s+main", code, re.M):
            return code, 0
    elif lang == "rust":
        if re.search(r"^\s*fn\s+main\s*\(", code, re.M):
            return code, 0
    elif lang in ("ruby", "r", "csharp"):
        return code, 0
    elif lang == "dart":
        # main() diganti namanya di baris yang sama, impor pembungkus ditaruh di awal baris 1: nomor baris tidak bergeser
        body = code if re.search(r"^\s*(Future<void>|void)?\s*main\s*\(", code, re.M) else "void main() { " + code + "\n}"
        body = re.sub(r"^(\s*(?:Future<void>\s+|void\s+)?)main(\s*\()", r"\1__rkMain\2", body, count=1, flags=re.M)
        return "import 'dart:async' as __a; import 'dart:io' as __io; " + body + DART_BOOT, 0
    elif lang == "php":
        return (code, 0) if code.lstrip().startswith("<?php") else ("<?php " + code, 0)
    head, tail = WRAP[lang]
    head = head.replace("\n", " ") if lang != "go" else head
    if lang == "go":
        # package dan import harus di baris sendiri: simpan semuanya di baris pertama dengan titik koma
        head = 'package main; import "fmt"; var _ = fmt.Sprint; func main() {'
    if lang in ("c", "cpp"):
        # #include butuh baris sendiri: taruh di atas lalu kurangi offset dengan #line
        incs = head.split("int main")[0].strip().replace(" #", "\n#")
        head = incs + f"\nint main{head.split('int main')[1]}\n#line 1"
        return head + "\n" + code + tail, 0
    return head + "\n" + code + tail, 1


def main_line(lang, text):
    pat = {"c": r"\bint\s+main\s*\(", "cpp": r"\bint\s+main\s*\(", "go": r"\bfunc\s+main\s*\(", "rust": r"\bfn\s+main\s*\("}[lang]
    for i, l in enumerate(text.split("\n")):
        if re.search(pat, l):
            return i + 1
    raise SystemExit(f"{lang}: fungsi main tidak ditemukan")


def compile_(lang, d, fname):
    if lang == "c":
        cmd = ["gcc", "-g", "-O0", "-std=gnu17", "-o", "prog", fname, "-lm"]
    elif lang == "cpp":
        cmd = ["g++", "-g", "-O0", "-std=gnu++20", "-o", "prog", fname]
    elif lang == "rust":
        cmd = ["rustc", "-g", "-C", "opt-level=0", "--edition", "2021", "-A", "warnings", "-o", "prog", fname]
    elif lang == "go":
        (Path(d) / "go.mod").write_text("module rk\n\ngo 1.22\n")
        cmd = ["go", "build", "-gcflags=all=-N -l", "-o", "prog", "."]
    p = subprocess.run(cmd, cwd=d, capture_output=True, text=True, timeout=180,
                       env={**os.environ, "GOFLAGS": "-mod=mod", "GOCACHE": str(HERE / ".cache" / "gocache")})
    return p.returncode == 0, p.stderr


def _first_err(lang, msg, fname):
    for l in msg.splitlines():
        m = re.search(re.escape(fname) + r":(\d+)(?::\d+)?:\s*(?:fatal )?error:?\s*(.*)", l)
        if m:
            return int(m.group(1)), m.group(2)
        m = re.search(r"^error(\[E\d+\])?: (.*)", l)
        if m and lang == "rust":
            return None, m.group(2)
    return None, msg.strip().splitlines()[0] if msg.strip() else "kompilasi gagal"


def raw_gdb(lang, text, d, inp):
    fname = "main." + EXT[lang] if lang != "go" else "main.go"
    (Path(d) / fname).write_text(text)
    ok, msg = compile_(lang, d, fname)
    if not ok:
        ln, m = _first_err(lang, msg, fname)
        return {"compile": [ln, m]}
    env = {**os.environ, "RK_SRC": fname, "RK_DIR": str(d), "RK_LANG": lang, "RK_MAIN": {"c": "main", "cpp": "main", "go": "main.main", "rust": "main::main"}[lang],
           "RK_MAX": str(MAX), "RK_INP": inp or ""}
    try:
        subprocess.run(["gdb", "-q", "-batch", "-nx", "-x", str(NAT / "gtrace.py"), "./prog"], cwd=d, env=env,
                       capture_output=True, text=True, timeout=120)
    except subprocess.TimeoutExpired:
        return {"steps": [], "out": "", "stderr": "", "cut": True, "err": "timeout", "exit": None}
    f = Path(d) / "res.json"
    if not f.exists():
        raise SystemExit(f"gtrace gagal untuk:\n{text[:400]}")
    return json.loads(f.read_text())


def raw_ruby(text, d, inp):
    f = Path(d) / "main.rb"
    f.write_text(text)
    p = subprocess.run(["ruby", "-c", str(f)], capture_output=True, text=True)
    if p.returncode != 0:
        m = re.search(r":(\d+): (.*)", p.stderr)
        return {"compile": [int(m.group(1)), m.group(2)] if m else [None, p.stderr.strip()[:200]]}
    env = {**os.environ, "RK_MAX": str(MAX), "RK_DIR": str(d)}
    stdin = open(inp) if inp else subprocess.DEVNULL
    try:
        subprocess.run(["ruby", str(NAT / "rtrace.rb"), str(f)], cwd=d, env=env, stdin=stdin, capture_output=True, text=True, timeout=60)
    except subprocess.TimeoutExpired:
        return {"steps": [], "out": "", "stderr": "", "cut": True, "err": "timeout"}
    return json.loads((Path(d) / "res.json").read_text())


def raw_cs(text, d, inp):
    import importlib.util
    spec = importlib.util.spec_from_file_location("cstrace", NAT / "cstrace.py")
    cs = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(cs)
    e = cs.compile_(d, text)
    if e:
        return {"compile": e}
    return cs.run(d, inp, MAX)


def raw_dart(text, d, inp, nlines):
    (Path(d) / "main.dart").write_text(text)
    env = {**os.environ, "RK_MAX": str(MAX), "RK_USER_LINES": str(nlines),
           "RK_DART": os.environ.get("RK_DART") or shutil.which("dart") or "/tmp/tc/dart-sdk/bin/dart"}
    for _ in range(3):
        (Path(d) / "out.txt").unlink(missing_ok=True)  # keluaran program ditambahkan ke berkas ini; kosongkan tiap percobaan
        p = subprocess.run(["node", str(NAT / "dtrace.mjs"), str(d)], env=env, capture_output=True, text=True, timeout=120)
        rf = Path(d) / "res.json"
        if not rf.exists():
            raise SystemExit(f"dtrace gagal:\n{p.stderr[-1500:]}\n{text[:300]}")
        raw = json.loads(rf.read_text())
        # Kadang VM service berhenti mengirim jeda langkah di tengah jalan (program tetap selesai).
        # Tandanya: keluaran langkah terakhir tertinggal lebih dari satu baris dari keluaran akhir. Ulangi.
        st = raw.get("steps") or []
        last = (st[-1].get("o") or "") if st else ""
        # Terpotong padahal langkahnya belum mencapai batas juga tanda VM service macet di bawah beban.
        macet = raw.get("cut") and len(st) < MAX
        if not macet and (raw.get("cut") or raw.get("err") or not st or last.count("\n") >= (raw.get("out") or "").count("\n") - 1):
            break
        rf.unlink()
    return raw


def raw_r(text, d, inp):
    f = Path(d) / "main.R"
    f.write_text(text)
    env = {**os.environ, "RK_MAX": str(MAX), "RK_DIR": str(d)}
    stdin = open(inp) if inp else subprocess.DEVNULL
    try:
        p = subprocess.run(["Rscript", "--vanilla", str(NAT / "rtrace.R"), str(f)], cwd=d, env=env, stdin=stdin,
                           capture_output=True, text=True, timeout=90)
    except subprocess.TimeoutExpired:
        return {"steps": [], "out": "", "stderr": "", "cut": True, "err": "timeout"}
    rf = Path(d) / "res.json"
    if not rf.exists():
        raise SystemExit(f"rtrace gagal:\n{p.stderr[-1500:]}\n{text[:300]}")
    return json.loads(rf.read_text())


def raw_php(text, d, inp):
    f = Path(d) / "main.php"
    f.write_text(text)
    p = subprocess.run(["php", "-l", str(f)], capture_output=True, text=True)
    if p.returncode != 0:
        m = re.search(r"error:\s*(.*?) in .* on line (\d+)", p.stdout + p.stderr)
        return {"compile": [int(m.group(2)), m.group(1)] if m else [None, (p.stdout + p.stderr).strip()[:200]]}
    env = {**os.environ, "RK_MAX": str(MAX), "RK_DIR": str(d)}
    stdin = open(inp) if inp else subprocess.DEVNULL
    try:
        subprocess.run(["php", "-d", "display_errors=stderr", "-d", "output_buffering=0", str(NAT / "ptrace.php"), str(f)],
                       cwd=d, env=env, stdin=stdin, capture_output=True, text=True, timeout=60)
    except subprocess.TimeoutExpired:
        return {"steps": [], "out": "", "stderr": "", "cut": True, "err": "timeout"}
    return json.loads((Path(d) / "res.json").read_text())


# ---------- klasifikasi baris ----------

def strip_str(s, lang):
    s = re.sub(r'"([^"\\]|\\.)*"', '""', s)
    if lang != "rust":
        s = re.sub(r"'([^'\\]|\\.)*'", "''", s)
    else:
        s = re.sub(r"'([^'\\]|\\.)'", "''", s)
    s = re.sub(r"//.*$", "", s)
    if lang in ("ruby", "php", "r"):
        s = re.sub(r"(^|\s)#.*$", "", s)
    return s


def paren(h):
    a = h.find("(")
    if a < 0:
        return None
    d = 0
    for i in range(a, len(h)):
        if h[i] == "(":
            d += 1
        elif h[i] == ")":
            d -= 1
            if d == 0:
                return h[a + 1:i].strip()
    return h[a + 1:].strip()


def head_cond(head, kw):
    rest = head[len(kw):].strip()
    if rest.startswith("("):
        p = paren(rest)
        after = rest[len(p) + 2:].strip() if p is not None else ""
        if p is not None and (after.startswith("{") or after == "" or after.startswith(":")):
            return p
    rest = re.sub(r"\{\s*$", "", rest).strip()
    rest = re.sub(r"\s+(then|do)\s*$", "", rest)
    return rest or None


def analyse(lang, lines):
    n = len(lines)
    kind = [None] * (n + 2)
    cond = [None] * (n + 2)
    var = [None] * (n + 2)
    end = list(range(n + 2))
    inl = [False] * (n + 2)
    inl_body = [None] * (n + 2)
    for i in range(n):
        t = lines[i].strip()
        h = t[1:].strip() if t.startswith("}") else t
        h = re.sub(r"^else\s+", "else ", h)
        k = "stmt"
        if lang == "ruby":
            h2 = re.sub(r"^(\w+\s*=\s*)", "", h)
            if re.match(r"^(if|elsif|unless)\b", h2):
                k = "if"
                cond[i + 1] = head_cond(h2, re.match(r"^(if|elsif|unless)", h2).group(1))
            elif re.match(r"^(while|until)\b", h):
                k = "while"
                cond[i + 1] = head_cond(h, re.match(r"^(while|until)", h).group(1))
            elif re.match(r"^for\s+(\w+)", h):
                k = "for"
                var[i + 1] = re.match(r"^for\s+(\w+)", h).group(1)
            elif re.search(r"\.(each|each_with_index|times|upto|downto|step|each_char|each_pair|map|select|filter|reject|each_slice|reduce|sum|count|find|any\?|all\?)\b.*\b(do|\{)\s*\|([^|]*)\|", h):
                k = "for"
                var[i + 1] = re.search(r"\|([^|]*)\|", h).group(1).split(",")[0].strip().strip("()")
            elif re.match(r"^(case)\b", h2):
                k = "case"
                cond[i + 1] = h2[4:].strip() or None
            elif re.match(r"^return\b", h):
                k = "return"
            elif re.match(PRINT[lang], h):
                k = "print"
            elif re.match(r"^[@$]?[\w.\[\]\"':]+\s*([+\-*/%|&]{0,2}=|<<)(?!=)", h):
                k = "assign"
            kind[i + 1] = k
            continue
        if re.match(r"^(else\s+)?if\b", h) and not re.match(r"^if\s+let\b", h):
            k = "if"
            cond[i + 1] = head_cond(re.sub(r"^else\s+", "", h), "if")
            if lang == "r":
                cond[i + 1] = paren(re.sub(r"^else\s+", "", h)[2:]) or cond[i + 1]
            if lang == "go" and cond[i + 1] and ";" in cond[i + 1]:
                cond[i + 1] = cond[i + 1].split(";", 1)[1].strip()
        elif re.match(r"^(while)\b", h):
            k = "stmt" if t.startswith("}") else "while"
            cond[i + 1] = head_cond(h, "while")
        elif lang in ("rust", "r") and re.match(r"^(loop|repeat)\s*\{", h):
            k = "while"
            cond[i + 1] = "true"
        elif re.match(r"^(for|foreach)\b", h):
            kw = re.match(r"^(for|foreach)", h).group(1)
            p = head_cond(h, kw) or ""
            if lang == "go" and ";" not in p and " range " not in f" {p} " and ":=" not in p:
                k = "while"
                cond[i + 1] = p or "true"
            else:
                k = "for"
                if lang == "rust" or (lang == "cpp" and ":" in p and ";" not in p):
                    first = re.split(r"\s+in\s+|:", p)[0]
                elif lang == "r":
                    first = p.split(" in ")[0]
                elif lang in ("csharp", "dart"):
                    first = p.split(" in ")[0] if " in " in p else p.split(";")[0].split("=")[0]
                    if "(" in first:
                        first = first[first.index("(") + 1:].split(",")[0]
                elif lang == "php" and " as " in p:
                    first = p.split(" as ", 1)[1].split("=>")[-1]
                elif lang == "go" and "range" in p:
                    first = p.split(":=")[0].split(",")
                    first = next((x for x in first if x.strip() != "_"), first[0])
                else:
                    first = p.split(";")[0].split(":=")[0].split("=")[0]
                parts = re.findall(r"[$A-Za-z_]\w*", first.replace("&", " ").replace("mut ", " "))
                parts = [x for x in parts if x not in ("_", "mut", "const", "auto", "int", "var")]
                var[i + 1] = (parts[0] if lang in ("rust", "go") else parts[-1]) if parts else None
                if var[i + 1] and lang == "php":
                    var[i + 1] = var[i + 1].lstrip("$")
        elif re.match(r"^(switch|match)\b", h):
            k = "case"
            cond[i + 1] = head_cond(h, re.match(r"^(switch|match)", h).group(1))
        elif re.match(r"^return\b", h):
            k = "return"
        elif re.match(PRINT[lang], h):
            k = "print"
        elif lang == "r":
            if re.match(r"^[\w.$\[\]\"', ()]+?\s*(<<?-|=)(?!\s*function\b)(?!=)", h):
                k = "assign"
        elif re.match(r"^(let\s+(mut\s+)?\w+|var\s+\w+|[\w:<>,\s*&\[\]]+?\s+\*?\w+(\[\w*\])?\s*=[^=]|\$?[\w.\[\]>-]+\s*([+\-*/%]?=|:=|\+\+|--)(?!=)|\w+(\s*,\s*\w+)*\s*:=)", h):
            k = "assign"
        kind[i + 1] = k
        if k in ("if", "while", "for"):
            s2 = strip_str(h, lang)
            if s2.rstrip().endswith("{") or lang in ("go", "rust"):
                pass
            else:
                a = s2.find("(")
                d, e = 0, -1
                for c in range(max(a, 0), len(s2)):
                    if a < 0:
                        break
                    if s2[c] == "(":
                        d += 1
                    elif s2[c] == ")":
                        d -= 1
                        if d == 0:
                            e = c
                            break
                rest = s2[e + 1:].strip() if e >= 0 else ""
                if rest and not rest.startswith("{") and not rest.startswith(":"):
                    inl[i + 1] = True
                    inl_body[i + 1] = rest
        s = strip_str(t, lang)
        if s.count("{") - s.count("}") > 0:
            depth = 0
            done = False
            for j in range(i, n):
                for ch in strip_str(lines[j], lang):
                    if ch == "{":
                        depth += 1
                    elif ch == "}":
                        depth -= 1
                        if depth == 0 and j > i:
                            end[i + 1] = j + 1
                            done = True
                            break
                if done:
                    break
        elif k in ("if", "for", "while") and not inl[i + 1]:
            end[i + 1] = i + 2
    if lang == "ruby":
        _ruby_blocks(lines, kind, end)
    return kind, cond, var, end, inl, inl_body


def _ruby_blocks(lines, kind, end):
    """Ujung blok Ruby: pasangan kata kunci pembuka dengan `end` (atau elsif/else berikutnya untuk if)."""
    opener = re.compile(r"^(\w+\s*=\s*)?(if|unless|while|until|for|case|def|class|module|begin)\b|\bdo(\s*\|[^|]*\|)?\s*$")
    stack = []
    for i, raw in enumerate(lines):
        t = strip_str(raw, "ruby").strip()
        if not t:
            continue
        if re.match(r"^(elsif|else|when|in|rescue|ensure)\b", t):
            if stack and kind[stack[-1] + 1] == "if":
                end[stack[-1] + 1] = i
            if stack and re.match(r"^elsif\b", t):
                stack[-1] = i
            continue
        if re.match(r"^end\b", t) or t == "}":
            if stack:
                o = stack.pop()
                if end[o + 1] == o + 1:
                    end[o + 1] = i + 1
            continue
        if opener.search(t) and not re.search(r"\bend\s*$", t) and not re.match(r"^(\w+\s*=\s*)?(if|unless|while|until)\b.*\bthen\b.*\bend\b", t):
            stack.append(i)
        elif re.search(r"\{\s*(\|[^|]*\|)?\s*$", t):
            stack.append(i)


def derive_calls(steps, rets, lines):
    """PHP: titik rekam hanya ada di awal pernyataan; masuk/keluar fungsi diturunkan dari perubahan kedalaman."""
    rets = [list(r) for r in (rets or [])]

    def decl(fn, fb):
        name = re.split(r"->|::|\.", fn)[-1] if fn else ""
        for i, l in enumerate(lines):
            if name and re.search(r"\bfunction\s+&?" + re.escape(name) + r"\s*\(", l):
                return i + 1
        return fb

    def take(depth, i):
        for r in reversed(rets):
            if r[1] == depth and r[0] <= i:
                rets.remove(r)
                return r[2]
        return None

    out, cur = [], 1

    def leave(i):
        nonlocal cur
        last = out[-1]
        lv = dict(last)
        lv["k"] = "leave"
        lv["ret"] = take(cur, i)
        lv["depth"] = cur
        out.append(lv)
        cur -= 1

    for i, s in enumerate(steps):
        d = s["depth"]
        while d < cur:
            leave(i)
        if d == cur and d > 1 and any(r[1] == d and r[0] <= i for r in rets) and out and out[-1]["fn"] == s["fn"]:
            leave(i)
        while d > cur:
            cur += 1
            en = dict(s)
            en["k"] = "enter"
            en["ln"] = decl(s["fn"], s["ln"])
            en["depth"] = cur
            out.append(en)
        out.append(s)
    while cur > 1 and out:
        leave(len(steps))
    return out


def synth_loops(steps, kind, end, lines_n):
    """Go dilacak dengan breakpoint per baris: kepala perulangan hanya tersentuh sekali. Tambahkan kunjungan
    kepala di setiap lompatan balik (putaran baru) dan saat keluar dari blok, seperti yang dilihat bahasa lain."""
    heads = [h for h in range(1, lines_n + 1) if kind[h] in ("for", "while") and end[h] > h]
    out = []
    prev = None
    for s in steps:
        if prev is not None and s.get("k") is None and prev.get("k") is None and s["depth"] == prev["depth"] and s["fn"] == prev["fn"]:
            hs = sorted([h for h in heads if h < prev["ln"] <= end[h]], key=lambda h: end[h] - h)
            for h in hs:
                inside = h < s["ln"] <= end[h]
                if not inside:
                    x = dict(s)
                    x["ln"] = h
                    out.append(x)
                    continue
                if s["ln"] <= prev["ln"] and s["ln"] != h:
                    x = dict(s)
                    x["ln"] = h
                    out.append(x)
                break
        out.append(s)
        if s.get("k") is None:
            prev = s
        elif s.get("k") == "leave":
            prev = None
    return out


def _loop_var(s, nx):
    # nilai variabel putaran diambil dari langkah sesudahnya
    # (di kepala for, C/Go belum menjalankan i = 0 atau i++)
    var = s.get("var")
    sk = "l" if s["fn"] else "g"
    if s["k"] == "for" and var and nx is not None and isinstance(nx.get(sk), dict) and var in nx[sk]:
        s[sk] = dict(s.get(sk) or {})
        s[sk][var] = nx[sk][var]


def finish(lang, code, raw, off):
    lines = code.split("\n")
    if "compile" in raw:
        ln, msg = raw["compile"]
        if ln is not None:
            ln -= off
        return {"s": [], "o": "", "err": ["CompileError", (f"baris {ln}: " if ln else "") + msg], "cut": False, "fin": {}, "cerr": ln}
    alines = lines
    if lang in ("csharp", "dart"):
        # gaya Allman: kurung kurawal pembuka di baris sendiri dipindah ke baris kepala untuk analisis blok
        alines = list(lines)
        for i in range(len(alines) - 1):
            if alines[i + 1].strip() == "{" and alines[i].strip() and not alines[i].rstrip().endswith(("{", ";", ",")):
                alines[i] = alines[i].rstrip() + " {"
                alines[i + 1] = ""
    kind, cond, var, end, inl, inl_body = analyse(lang, alines)
    if lang == "php":
        raw["steps"] = derive_calls(raw["steps"], raw.get("rets"), lines)
    if lang == "go":
        for x in raw["steps"]:
            x["ln"] -= off
        raw["steps"] = synth_loops(raw["steps"], kind, end, len(lines))
        for x in raw["steps"]:
            x["ln"] += off
    steps = []
    for s in raw["steps"]:
        s = dict(s)
        s["ln"] = s["ln"] - off
        if s["ln"] < 1 or s["ln"] > len(lines):
            continue
        if s.get("blk"):
            m = re.search(r"\|([^|]*)\|", lines[s["ln"] - 1])
            if m:
                s["var"] = m.group(1).split(",")[0].strip().strip("()")
        if not s.get("k"):
            L = s["ln"]
            s["k"] = kind[L] or "stmt"
            if cond[L] is not None:
                s["cond"] = cond[L]
            if var[L]:
                s["var"] = var[L]
        if steps and steps[-1]["k"] == "enter" and steps[-1]["ln"] == s["ln"] and s["k"] in ("stmt", "assign") and s.get("depth") == steps[-1].get("depth"):
            continue  # berhenti di baris kepala fungsi tepat setelah masuk
        steps.append(s)
    # isi c (if/while) dan it (for/while) dari langkah berikutnya di bingkai yang sama
    it = {}
    for i, s in enumerate(steps):
        if s["k"] not in ("if", "while", "for") or s.pop("blk", None):
            continue
        nx = None
        for c in steps[i + 1:]:
            if c["depth"] == s["depth"] and c["k"] not in ("enter", "leave"):
                nx = c
                break
            if c["depth"] < s["depth"]:
                break
        L, E = s["ln"], end[s["ln"]]
        inside = nx is not None and L < nx["ln"] <= E and E != L
        key = (s["depth"], s["fn"], L)
        if inl[L] and s["k"] in ("for", "while"):
            again = nx is not None and nx["ln"] == L
            if s["k"] == "while":
                s["c"] = again
            if again:
                it[key] = it.get(key, 0) + 1
                s["it"] = it[key]
                _loop_var(s, nx)
            else:
                s["it"] = 0
                it.pop(key, None)
            continue
        if inl[L] and s["k"] == "if" and re.search(r"\belse\b", lines[L - 1]):
            continue  # if ... else ... satu baris: dua cabang sama-sama bisa mengubah keluaran, jadi c tidak bisa ditebak
        if inl[L]:
            n1 = steps[i + 1] if i + 1 < len(steps) else None
            body = inl_body[L] or ""
            if re.match(r"^(return|throw|break|continue)\b", body):
                if re.match(r"^return\b", body):
                    s["c"] = bool(n1 and ((n1["k"] == "leave" and n1["depth"] == s["depth"]) or n1["k"] == "error"))
                continue
            if n1 and n1["k"] == "enter" and n1["depth"] > s["depth"]:
                s["c"] = True
            elif nx is not None:
                s["c"] = nx["o"] != s["o"] or nx.get("g") != s.get("g") or nx.get("l") != s.get("l")
            continue
        if s["k"] == "if":
            s["c"] = inside
        else:
            if s["k"] == "while":
                s["c"] = inside
            if inside:
                it[key] = it.get(key, 0) + 1
                s["it"] = it[key]
                _loop_var(s, nx)
            else:
                s["it"] = 0
                it.pop(key, None)
    for s in steps:
        s.pop("depth", None)
    err = None
    e = raw.get("err")
    se = raw.get("stderr") or ""
    if e == "panic" or (raw.get("exit") not in (None, 0) and lang in ("rust", "go")):
        if lang == "rust":
            m = re.search(r"panicked at [^\n]*:\n(.*)", se) or re.search(r"panicked at '([^']*)'", se)
            err = ["panic", (m.group(1).strip() if m else se.strip().splitlines()[0] if se.strip() else "panic")]
        else:
            m = re.search(r"panic: (.*)", se)
            err = ["panic", m.group(1).strip() if m else (se.strip().splitlines()[0] if se.strip() else "panic")]
    elif isinstance(e, str) and e.startswith("signal:"):
        sig = e.split(":", 1)[1]
        m = re.search(r"terminate called after throwing an instance of '([^']*)'\s*\n\s*what\(\):\s*(.*)", se)
        if m:
            err = [m.group(1).replace("std::", ""), m.group(2).strip()]
        else:
            names = {"11": ["Segmentation fault", "program membaca/menulis memori yang bukan miliknya"],
                     "6": ["Aborted", se.strip().splitlines()[-1] if se.strip() else "program dihentikan (abort)"],
                     "8": ["Floating point exception", "pembagian dengan nol"]}
            err = names.get(sig, ["Signal " + sig, "program berhenti mendadak"])
    elif e == "timeout":
        err = None
    elif isinstance(e, list):
        err = e
    elif lang in ("ruby", "php") and e:
        err = e
    elif raw.get("exit") not in (None, 0) and lang in ("c", "cpp"):
        err = None  # exit(1) disengaja; keluaran tetap ditampilkan
    if err and steps and steps[-1]["k"] != "error":
        last = dict(steps[-1])
        last["k"] = "error"
        for k in ("cond", "c", "it", "var", "ret"):
            last.pop(k, None)
        steps.append(last)
    if err and steps:
        steps[-1]["err"] = err
    fin = {}
    for s in reversed(steps):
        if not s["fn"]:
            fin = s["g"]
            break
    out = raw.get("out", "")
    if steps and steps[-1]["o"] != out and not raw.get("cut"):
        last = dict(steps[-1])
        last["o"] = out
        last["k"] = "stmt"
        for k in ("cond", "c", "it", "var", "ret", "err"):
            last.pop(k, None)
        if err:
            last["k"] = "error"
            last["err"] = err
        steps.append(last)
    return {"s": steps[:MAX], "o": out, "err": err, "cut": bool(raw.get("cut")), "fin": fin}


def run_one(lang, code, inp=None):
    text, off = program(lang, code)
    d = tempfile.mkdtemp(prefix="rkn-")
    try:
        ip = None
        if inp:
            ip = str(Path(d) / "stdin.txt")
            Path(ip).write_text(inp)
        if lang in ("c", "cpp", "go", "rust"):
            raw = raw_gdb(lang, text, d, ip)
        elif lang == "ruby":
            raw = raw_ruby(text, d, ip)
        elif lang == "r":
            raw = raw_r(text, d, ip)
        elif lang == "csharp":
            raw = raw_cs(text, d, ip)
        elif lang == "dart":
            raw = raw_dart(text, d, ip, len(code.split("\n")))
        else:
            raw = raw_php(text, d, ip)
        return finish(lang, code, raw, off)
    finally:
        shutil.rmtree(d, ignore_errors=True)


def tracer_for(lang, inputs=None):
    def trace(codes):
        th = _src_hash()
        CACHE.mkdir(parents=True, exist_ok=True)
        keys = [hashlib.sha256((th + "\0" + lang + "\0" + c).encode()).hexdigest()[:24] for c in codes]
        todo = sorted({k: c for k, c in zip(keys, codes) if not (CACHE / f"{k}.json").exists()}.items())
        if todo:
            print(f"  {lang}: melacak {len(todo)} program baru…", flush=True)

            def one(kc):
                k, c = kc
                r = run_one(lang, c, (inputs or {}).get(c))
                (CACHE / f"{k}.json").write_text(json.dumps(r, ensure_ascii=False))

            with ThreadPoolExecutor(WORKERS) as ex:
                list(ex.map(one, todo))
        return [json.loads((CACHE / f"{k}.json").read_text()) for k in keys]
    return trace


def terapkan(root, track, src, bodies):
    lang = src["_lang"]
    byid = {b["id"]: b for b in bodies.values()}
    inputs = {}
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        for m in s.get("missions") or []:
            if m.get("inp"):
                inputs[m["code"]] = m["inp"]
    tr = tracer_for(lang, inputs)
    src2 = {k: v for k, v in src.items() if not k.startswith("_")}
    return gj.build_all(src2, byid, lang=lang, tracer=tr, is_main=lambda b: b.get("lang") == lang and bool(b.get("code")))
