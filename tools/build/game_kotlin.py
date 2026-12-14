"""Game interaktif untuk jalur Kotlin.

Memakai pelacak JDI yang sama dengan Java (tools/build/java/JTrace.java, mode -Djtrace.kt=true): kode dikompilasi
dengan kotlinc, lalu dijalankan di bawah debugger sehingga setiap langkah, variabel, dan keluaran adalah rekaman
sungguhan. Setiap program ditaruh di package sendiri (satu baris tersembunyi di atas kode) supaya semua bisa
dikompilasi sekali jalan. Kode yang memanggil kode inline Kotlin (repeat, forEach, map, ...) hanya mencatat baris
yang ada di berkas pelajar.

Butuh kotlinc (variabel lingkungan KOTLINC, bawaan /tmp/kotlinc/bin/kotlinc) hanya saat ada program baru;
hasil disimpan di tools/build/.cache/kotlin. src/game/kotlin.json berisi "_kind": "kotlin".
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
CACHE = HERE / ".cache" / "kotlin"
KOTLINC = os.environ.get("KOTLINC", "/tmp/kotlinc/bin/kotlinc")
VER = "kt2"
TYPES = {"int": "Int", "long": "Long", "double": "Double", "float": "Float", "boolean": "Boolean", "char": "Char",
         "byte": "Byte", "short": "Short", "Integer": "Int", "Character": "Char", "ArrayList": "MutableList",
         "LinkedHashMap": "MutableMap", "HashMap": "MutableMap", "LinkedHashSet": "MutableSet", "HashSet": "MutableSet",
         "int[]": "IntArray", "double[]": "DoubleArray", "String[]": "Array<String>", "boolean[]": "BooleanArray",
         "char[]": "CharArray", "long[]": "LongArray"}


def _libs():
    lib = Path(KOTLINC).resolve().parent.parent / "lib"
    jars = [lib / "kotlin-stdlib.jar"]
    extra = HERE / ".cache" / "kjar"
    if extra.exists():
        jars += sorted(extra.glob("*.jar"))
    return [str(j) for j in jars]


def _kt_types(x):
    if isinstance(x, list):
        if len(x) >= 2 and isinstance(x[0], str) and isinstance(x[1], str):
            x[1] = TYPES.get(x[1], x[1])
            if len(x) == 3 and isinstance(x[2], str):
                x[2] = TYPES.get(x[2], x[2])
        for y in x:
            _kt_types(y)
    elif isinstance(x, dict):
        for v in x.values():
            _kt_types(v)
    return x


def _compile(items, out):
    """items: [(key, path .kt)] -> {key: pesan error}. Berkas yang gagal dibuang lalu sisanya dikompilasi ulang."""
    errs = {}
    todo = list(items)
    cp = os.pathsep.join(_libs()[1:])
    while todo:
        cmd = [KOTLINC, "-d", str(out), "-nowarn", "-jvm-target", "21"] + (["-cp", cp] if cp else []) + [str(p) for _, p in todo]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
        if r.returncode == 0:
            break
        bad = {}
        for m in re.finditer(r"([^\s:]+\.kt):(\d+):(\d+): error: (.*)", r.stderr):
            k = Path(m.group(1)).parent.parent.name
            bad.setdefault(k, f"baris {int(m.group(2)) - 1}: {m.group(4)}")
        if not bad:
            raise SystemExit("kotlinc gagal:\n" + r.stderr[-3000:])
        left = [(k, p) for k, p in todo if k not in bad]
        if len(left) == len(todo):
            raise SystemExit("kotlinc gagal:\n" + r.stderr[-3000:])
        errs.update(bad)
        todo = left
    return errs


def trace(codes):
    jbin, th = gj._tracer()
    CACHE.mkdir(parents=True, exist_ok=True)
    keys = [hashlib.sha256((VER + th + "\0" + c).encode()).hexdigest()[:24] for c in codes]
    todo = sorted({k: c for k, c in zip(keys, codes) if not (CACHE / f"{k}.json").exists()}.items())
    if todo:
        tmp = Path(tempfile.mkdtemp(prefix="kttrace-"))
        try:
            out = tmp / "bin"
            items = []
            for k, c in todo:
                d = tmp / f"k{k}"
                (d / "src").mkdir(parents=True)
                f = d / "src" / "Main.kt"
                f.write_text(f"package k{k}\n{c}\n")
                items.append((f"k{k}", f))
            print(f"  kotlin: mengompilasi {len(items)} program baru…", flush=True)
            errs = _compile([(k, p) for k, p in items], out)
            dirs = []
            for k, c in todo:
                d = tmp / f"k{k}"
                (d / "main").write_text(f"k{k}.MainKt")
                (d / "off").write_text("1")
                (d / "file").write_text("Main.kt")
                (d / "pre").write_text("")
                if f"k{k}" in errs:
                    (d / "cerr").write_text(errs[f"k{k}"])
                (d / "bin").symlink_to(out)
                dirs.append(str(d))
            n = gj.WORKERS
            chunks = [dirs[i::n] for i in range(n) if dirs[i::n]]
            cp = "".join(os.pathsep + j for j in _libs())

            def run(ch):
                p = subprocess.run(["java", "-cp", str(jbin), f"-Djtrace.home={jbin}", "-Djtrace.kt=true", f"-Djtrace.cp={cp}",
                                    "JTrace", *ch], capture_output=True, text=True, timeout=60 + 25 * len(ch))
                rows = [json.loads(x) for x in p.stdout.splitlines() if x.startswith("{")]
                if len(rows) != len(ch):
                    raise SystemExit("JTrace (kotlin) gagal:\n" + p.stderr[-3000:])
                return rows

            print(f"  kotlin: melacak {len(dirs)} program ({len(chunks)} proses)…", flush=True)
            with ThreadPoolExecutor(len(chunks)) as ex:
                for rows in ex.map(run, chunks):
                    for r in rows:
                        k = Path(r.pop("dir")).name[1:]
                        txt = gj._stabil(json.dumps(_kt_types(r), ensure_ascii=False)).replace(f"k{k}.", "")
                        (CACHE / f"{k}.json").write_text(txt)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    return [json.loads((CACHE / f"{k}.json").read_text()) for k in keys]


def terapkan(root, track, src, bodies):
    byid = {b["id"]: b for b in bodies.values()}
    return gj.build_all(src, byid, lang="kotlin", tracer=trace,
                        is_main=lambda b: b.get("lang") == "kotlin" and re.search(r"^fun main\(", b.get("code") or "", re.M))
