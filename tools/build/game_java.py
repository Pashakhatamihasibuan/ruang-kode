"""Game interaktif untuk jalur Java.

Sama seperti game_js.py, tetapi setiap program dikompilasi dengan javac lalu dijalankan di bawah debugger JDI
(tools/build/java/JTrace.java) sehingga setiap langkah, variabel, objek, dan keluaran adalah rekaman sungguhan.
src/game/java.json berisi "_kind": "java".

Kode misi boleh berupa kelas lengkap (`public class Nama { public static void main ... }`) atau potongan
pernyataan. Potongan dibungkus pada satu baris di atasnya menjadi `public class Main { main(...) {` sehingga nomor
baris yang dilihat pelajar tetap sama dengan kode yang ditampilkan.
Hasil disimpan di tools/build/.cache/java (kunci: hash kode + hash pelacak) agar build berikutnya cepat.
"""
import hashlib
import itertools
import json
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from .game_js import _fill, _ok

HERE = Path(__file__).resolve().parent
JSRC = HERE / "java"
CACHE = HERE / ".cache" / "java"
WRAP = ("import java.util.*; import java.util.function.*; import java.util.stream.*; "
        "public class Main { public static void main(String[] args) throws Exception {")
WORKERS = 4


def _tracer():
    """Kompilasi JTrace bila perlu; kembalikan (folder kelas, hash sumber pelacak)."""
    files = sorted([JSRC / "JTrace.java", JSRC / "jtr" / "Run.java"])
    h = hashlib.sha256(b"".join(f.read_bytes() for f in files)).hexdigest()[:16]
    out = HERE / ".cache" / f"jbin-{h}"
    if not (out / "JTrace.class").exists():
        out.mkdir(parents=True, exist_ok=True)
        p = subprocess.run(["javac", "-d", str(out)] + [str(f) for f in files], capture_output=True, text=True)
        if p.returncode != 0:
            raise SystemExit("javac JTrace gagal:\n" + p.stderr[-3000:])
    return out, h


def program(code):
    """-> (nama kelas utama, isi berkas, offset baris)."""
    m = re.search(r"public\s+(?:final\s+)?class\s+(\w+)", code)
    if m and "static void main" in code:
        return m.group(1), code, 0
    if re.search(r"^\s*(?:public\s+)?(?:final\s+)?class\s+\w+", code, re.M) and "static void main" in code:
        m = re.search(r"class\s+(\w+)[^{]*\{[^}]*?static void main", code, re.S)
        return m.group(1), code, 0
    return "Main", WRAP + "\n" + code + "\n}}\n", 1


def _stabil(t):
    """Buang bagian keluaran yang berubah tiap run: alamat memori, nama kelas lambda, nama berkas sementara."""
    t = re.sub(r"[\w$.]*\$\$Lambda(?:/0x[0-9a-f]+)?@[0-9a-f]+", "λ", t)
    t = re.sub(r"@[0-9a-f]{5,8}\b", "", t)
    t = re.sub(r"([A-Za-z]+)\d{8,}(\.txt)", r"\1\2", t)
    return t


def trace(codes):
    """codes: [kode] -> [hasil JTrace] (dengan cache)."""
    jbin, th = _tracer()
    CACHE.mkdir(parents=True, exist_ok=True)
    keys = [hashlib.sha256((th + "\0" + c).encode()).hexdigest()[:24] for c in codes]
    todo = sorted({k: c for k, c in zip(keys, codes) if not (CACHE / f"{k}.json").exists()}.items())
    if todo:
        tmp = Path(tempfile.mkdtemp(prefix="jtrace-"))
        try:
            dirs = []
            for k, c in todo:
                cls, text, off = program(c)
                d = tmp / k
                (d / "src").mkdir(parents=True)
                (d / "src" / f"{cls}.java").write_text(text)
                (d / "main").write_text(cls)
                (d / "off").write_text(str(off))
                (d / "file").write_text(f"{cls}.java")
                dirs.append(str(d))
            chunks = [dirs[i::WORKERS] for i in range(WORKERS) if dirs[i::WORKERS]]

            def run(ch):
                p = subprocess.run(["java", "-cp", str(jbin), f"-Djtrace.home={jbin}", "JTrace", *ch],
                                   capture_output=True, text=True, timeout=60 + 25 * len(ch))
                rows = [json.loads(x) for x in p.stdout.splitlines() if x.startswith("{")]
                if len(rows) != len(ch):
                    raise SystemExit("JTrace gagal:\n" + p.stderr[-3000:])
                return rows

            print(f"  java: melacak {len(dirs)} program baru ({len(chunks)} proses)…", flush=True)
            with ThreadPoolExecutor(len(chunks)) as ex:
                for rows in ex.map(run, chunks):
                    for r in rows:
                        k = Path(r.pop("dir")).name
                        (CACHE / f"{k}.json").write_text(_stabil(json.dumps(r, ensure_ascii=False)))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    return [json.loads((CACHE / f"{k}.json").read_text()) for k in keys]


def build_all(src, byid, lang="java", tracer=None, is_main=None):
    tracer = tracer or trace
    is_main = is_main or (lambda b: b.get("lang") == "java" and "static void main" in (b.get("code") or ""))
    jobs, plan = [], []
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"game {lang}: id pelajaran tidak dikenal: {lid}")
        mcode = s.get("main") or (b.get("code") if is_main(b) else None)
        main_i = None
        if mcode:
            main_i = len(jobs)
            jobs.append(mcode)
        ms = []
        for i, m in enumerate(s.get("missions") or []):
            if not m.get("t") or not m.get("code") or not m.get("brief"):
                raise SystemExit(f"game {lid} misi {i + 1}: butuh t, brief, code")
            if m.get("choices"):
                ms.append(("tebak", m, len(jobs)))
                jobs.append(m["code"])
                continue
            names = sorted(m.get("blanks") or {})
            for n in names:
                if "{" + n + "}" not in m["code"]:
                    raise SystemExit(f"game {lid} misi {i + 1}: isian {n} tidak ada di kode")
            combos = []
            for vals in itertools.product(*(m["blanks"][n] for n in names)):
                combos.append(("|".join(vals), len(jobs)))
                jobs.append(_fill(m["code"], dict(zip(names, vals))))
            ms.append(("isi", m, combos))
        plan.append((lid, s, b, mcode, main_i, ms))

    res = tracer(jobs)
    for lid, s, b, mcode, main_i, ms in plan:
        g = {"intro": s.get("intro") or "", "parts": s.get("parts") or [], "lang": lang}
        if main_i is not None:
            main = res[main_i]
            if main["err"] and not s.get("main_err"):
                raise SystemExit(f"game {lid}: contoh utama error {main['err']}")
            if main["cut"]:
                raise SystemExit(f"game {lid}: contoh utama terpotong (lebih dari 400 langkah)")
            g["main"] = {"code": mcode, **main}
        out = []
        for i, (typ, m, ref) in enumerate(ms):
            if typ == "tebak":
                r = res[ref]
                if r["err"] and not m.get("err_ok"):
                    raise SystemExit(f"game {lid} misi {i + 1}: kode tebak error {r['err']}")
                ans = r["o"].rstrip("\n")
                if ans not in m["choices"]:
                    raise SystemExit(f"game {lid} misi {i + 1}: jawaban sungguhan {ans!r} tidak ada di pilihan")
                if len(set(m["choices"])) != len(m["choices"]):
                    raise SystemExit(f"game {lid} misi {i + 1}: pilihan kembar")
                out.append({"type": "tebak", "t": m["t"], "brief": m["brief"], "code": m["code"], "choices": m["choices"],
                            "a": m["choices"].index(ans), "run": r, "hint": m.get("hint", ""), "why": m.get("why", "")})
                continue
            runs, n_ok = {}, 0
            for key, j in ref:
                r = dict(res[j])
                r["ok"] = _ok(r, m.get("goal") or {})
                n_ok += r["ok"]
                runs[key] = r
            if n_ok == 0:
                raise SystemExit(f"game {lid} misi {i + 1}: tidak ada kombinasi yang benar " + json.dumps({k: [v['o'][-80:], v['err']] for k, v in runs.items()}, ensure_ascii=False)[:600])
            if n_ok == len(runs):
                raise SystemExit(f"game {lid} misi {i + 1}: semua kombinasi benar, misi terlalu mudah")
            names = sorted(m["blanks"])
            out.append({"type": "isi", "t": m["t"], "brief": m["brief"], "code": m["code"], "blanks": [[n, m["blanks"][n]] for n in names],
                        "goal": m.get("goal") or {}, "runs": runs, "hint": m.get("hint", ""), "why": m.get("why", "")})
        g["missions"] = out
        b["game"] = g
    return len(plan)


def terapkan(root, track, src, bodies):
    byid = {b["id"]: b for b in bodies.values()}
    return build_all(src, byid)
