"""Game interaktif untuk jalur Pseudocode.

Pseudocode tidak punya kompiler resmi, jadi tools/build/pseudo/pstrace.mjs menjadi penerjemahnya: membaca
pseudocode gaya Cambridge (DECLARE, ←, IF/CASE/FOR/WHILE/REPEAT, FUNCTION/PROCEDURE, TYPE, BYREF) lalu
menjalankannya sambil merekam setiap langkah dalam format yang sama dengan pelacak bahasa native.
Jenis baris, hasil kondisi, dan nomor putaran ditentukan langsung oleh penerjemah.
src/game/pseudo.json berisi "_kind": "native" dan "_lang": "pseudo". Setiap pelajaran memakai "main" sendiri;
"main_inp" dan "inp" pada misi berisi masukan untuk INPUT (satu nilai per baris).
Hasil disimpan di tools/build/.cache/pseudo (kunci: hash penerjemah + kode + masukan).
"""
import hashlib
import json
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import game_java as gj

HERE = Path(__file__).resolve().parent
PS = HERE / "pseudo" / "pstrace.mjs"
CACHE = HERE / ".cache" / "pseudo"
MAX = 400


def _src_hash():
    h = hashlib.sha256(PS.read_bytes())
    h.update(Path(__file__).read_bytes())
    return h.hexdigest()[:16]


def finish(raw):
    if "compile" in raw:
        ln, msg = raw["compile"]
        return {"s": [], "o": "", "err": ["CompileError", f"baris {ln}: {msg}"], "cut": False, "fin": {}, "cerr": ln}
    steps = raw["steps"]
    err = raw.get("err")
    out = raw.get("out", "")
    fin = steps[-1]["g"] if steps else {}
    if steps and not raw.get("cut") and not err and (steps[-1]["o"] != out or steps[-1]["fn"]):
        # langkah penutup: program utama selesai dengan keluaran lengkap
        ln = next((x["ln"] for x in reversed(steps) if not x["fn"]), steps[-1]["ln"])
        steps.append({"ln": ln, "fn": "", "g": fin, "o": out, "k": "stmt"})
    return {"s": steps[:MAX], "o": out, "err": err, "cut": bool(raw.get("cut")), "fin": fin}


def run_one(code, inp=None):
    d = tempfile.mkdtemp(prefix="rkp-")
    try:
        (Path(d) / "main.txt").write_text(code)
        if inp:
            (Path(d) / "stdin.txt").write_text(inp)
        p = subprocess.run(["node", str(PS), d], capture_output=True, text=True, timeout=60, env={"RK_MAX": str(MAX), "PATH": shutil.os.environ.get("PATH", "")})
        rf = Path(d) / "res.json"
        if not rf.exists():
            raise SystemExit(f"pstrace gagal:\n{p.stderr[-1500:]}\n{code[:300]}")
        return finish(json.loads(rf.read_text()))
    finally:
        shutil.rmtree(d, ignore_errors=True)


def tracer(inputs):
    def trace(codes):
        th = _src_hash()
        CACHE.mkdir(parents=True, exist_ok=True)
        keys = [hashlib.sha256((th + "\0" + c + "\0" + (inputs.get(c) or "")).encode()).hexdigest()[:24] for c in codes]
        todo = sorted({k: c for k, c in zip(keys, codes) if not (CACHE / f"{k}.json").exists()}.items())
        if todo:
            print(f"  pseudo: menjalankan {len(todo)} program baru…", flush=True)

            def one(kc):
                k, c = kc
                (CACHE / f"{k}.json").write_text(json.dumps(run_one(c, inputs.get(c)), ensure_ascii=False))

            with ThreadPoolExecutor(4) as ex:
                list(ex.map(one, todo))
        return [json.loads((CACHE / f"{k}.json").read_text()) for k in keys]
    return trace


def terapkan(root, track, src, bodies):
    byid = {b["id"]: b for b in bodies.values()}
    inputs = {}
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        if s.get("main") and s.get("main_inp"):
            inputs[s["main"]] = s["main_inp"]
        for m in s.get("missions") or []:
            if m.get("inp"):
                inputs[m["code"]] = m["inp"]
                for v in _variants(m):
                    inputs[v] = m["inp"]
    src2 = {k: v for k, v in src.items() if not k.startswith("_")}
    return gj.build_all(src2, byid, lang="pseudo", tracer=tracer(inputs), is_main=lambda b: False)


def _variants(m):
    import itertools
    names = sorted(m.get("blanks") or {})
    for vals in itertools.product(*(m["blanks"][n] for n in names)):
        c = m["code"]
        for n, v in zip(names, vals):
            c = c.replace("{" + n + "}", v)
        yield c
