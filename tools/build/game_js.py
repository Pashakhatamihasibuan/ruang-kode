"""Game interaktif untuk jalur JavaScript dan TypeScript.

Sama seperti game.py (Python), tetapi kode dijalankan oleh tools/build/jstrace.mjs (Node + vm) dalam satu
proses untuk semua pelajaran sekaligus. src/game/<jalur>.json berisi "_kind": "js".
"""
import itertools
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent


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


def trace(jobs):
    """jobs: [(code, lang)] atau [(code, lang, api)] -> hasil jstrace untuk masing-masing.
    api: rute fetch tiruan, mis. {"GET /api/produk": [...], "POST /api/pesanan": [201, {...}]}."""
    if not jobs:
        return []
    p = subprocess.run(["node", str(HERE / "jstrace.mjs")], input=json.dumps([{"code": j[0], "lang": j[1], "api": j[2] if len(j) > 2 else None} for j in jobs]),
                       capture_output=True, text=True, timeout=600)
    if p.returncode != 0:
        raise SystemExit("jstrace gagal:\n" + p.stderr[-2000:])
    return json.loads(p.stdout)


def codes(src):
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        for m in s.get("missions") or []:
            if m.get("blanks"):
                for vals in itertools.product(*m["blanks"].values()):
                    yield lid, m["t"], _fill(m["code"], dict(zip(m["blanks"], vals)))
            else:
                yield lid, m["t"], m["code"]


def build_all(src, byid):
    """Bangun data game untuk semua pelajaran dalam satu panggilan Node."""
    jobs, plan = [], []
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"game js: id pelajaran tidak dikenal: {lid}")
        lang = "ts" if (s.get("lang") or b.get("lang")) == "ts" else "js"
        mcode = s.get("main") or (b.get("code") if b.get("lang") in ("js", "ts") else None)
        main_i = None
        if mcode:
            main_i = len(jobs)
            jobs.append((mcode, lang, s.get("api")))
        ms = []
        for i, m in enumerate(s.get("missions") or []):
            if not m.get("t") or not m.get("code") or not m.get("brief"):
                raise SystemExit(f"game {lid} misi {i + 1}: butuh t, brief, code")
            if m.get("choices"):
                ms.append(("tebak", m, len(jobs)))
                jobs.append((m["code"], lang, m.get("api") or s.get("api")))
                continue
            names = sorted(m.get("blanks") or {})
            for n in names:
                if "{" + n + "}" not in m["code"]:
                    raise SystemExit(f"game {lid} misi {i + 1}: isian {n} tidak ada di kode")
            combos = []
            for vals in itertools.product(*(m["blanks"][n] for n in names)):
                combos.append(("|".join(vals), len(jobs)))
                jobs.append((_fill(m["code"], dict(zip(names, vals))), lang, m.get("api") or s.get("api")))
            ms.append(("isi", m, combos))
        plan.append((lid, s, b, mcode, main_i, ms))

    res = trace(jobs)
    for lid, s, b, mcode, main_i, ms in plan:
        g = {"intro": s.get("intro") or "", "parts": s.get("parts") or [], "lang": "ts" if (s.get("lang") or b.get("lang")) == "ts" else "js"}
        if s.get("api"):
            g["api"] = s["api"]  # rute fetch tiruan, dipakai saat pelajar menjalankan ulang kodenya di browser
        if main_i is not None:
            main = res[main_i]
            if main["err"] and not s.get("main_err"):
                raise SystemExit(f"game {lid}: contoh utama error {main['err']}")
            g["main"] = {"code": mcode, **main}
        out = []
        for i, (typ, m, ref) in enumerate(ms):
            if typ == "tebak":
                r = res[ref]
                if r["err"]:
                    raise SystemExit(f"game {lid} misi {i + 1}: kode tebak error {r['err']}")
                ans = r["o"].rstrip("\n")
                if ans not in m["choices"]:
                    raise SystemExit(f"game {lid} misi {i + 1}: jawaban sungguhan {ans!r} tidak ada di pilihan")
                if len(set(m["choices"])) != len(m["choices"]):
                    raise SystemExit(f"game {lid} misi {i + 1}: pilihan kembar")
                out.append({"type": "tebak", "t": m["t"], "brief": m["brief"], "code": m["code"], "choices": m["choices"],
                            "a": m["choices"].index(ans), "run": r, "hint": m.get("hint", ""), "why": m.get("why", "")})
                if m.get("api"):
                    out[-1]["api"] = m["api"]
                continue
            runs, n_ok = {}, 0
            for key, j in ref:
                r = res[j]
                r["ok"] = _ok(r, m.get("goal") or {})
                n_ok += r["ok"]
                runs[key] = r
            if n_ok == 0:
                raise SystemExit(f"game {lid} misi {i + 1}: tidak ada kombinasi yang benar")
            if n_ok == len(runs):
                raise SystemExit(f"game {lid} misi {i + 1}: semua kombinasi benar, misi terlalu mudah")
            names = sorted(m["blanks"])
            out.append({"type": "isi", "t": m["t"], "brief": m["brief"], "code": m["code"], "blanks": [[n, m["blanks"][n]] for n in names],
                        "goal": m.get("goal") or {}, "runs": runs, "hint": m.get("hint", ""), "why": m.get("why", "")})
            if m.get("api"):
                out[-1]["api"] = m["api"]
        g["missions"] = out
        b["game"] = g
    return len(plan)


def terapkan(root, track, src, bodies):
    byid = {b["id"]: b for b in bodies.values()}
    return build_all(src, byid)
