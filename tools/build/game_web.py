"""Game interaktif untuk jalur web: HTML, CSS, Tailwind, Bootstrap, dan Slicing.

src/game/<jalur>.json berisi "_kind": "web". Setiap pelajaran:
  {"intro": "...", "parts": [[a, b]], "main": {"html", "css", "js"}?, "fw": "tw"|"bs"?, "vw": 640?,
   "missions": [
     {"t", "brief", "html", "css"?, "blanks": {"A": [...]}, "goal": {"test": "ekspresi JS", "desc": "teks target"},
      "sel": "selector yang disorot", "hint", "why"},
     {"t", "brief", "html", "css"?, "ask": "ekspresi JS", "choices": [...], "sel"?, "hint", "why"}]}
Contoh utama bawaan memakai html/css/js pelajaran itu sendiri.

Setiap halaman dirender Chromium lewat tools/build/webtrace.mjs. Karena butuh Playwright, hasilnya disimpan di
src/game/.cache/<jalur>.json (dikunci dengan hash sumbernya), jadi build ulang tanpa mengubah misi tidak perlu browser.
"""
import hashlib
import itertools
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
VERSI = "web-1"


def _fill(s, combo):
    for k, v in combo.items():
        s = s.replace("{" + k + "}", v)
    return s


def _fw(s, b):
    if s.get("fw"):
        return s["fw"]
    return "tw" if b.get("tw") else "bs" if b.get("bs") else "jq" if b.get("jq") else None


def codes(src):
    """(id, judul misi, kode) untuk pemeriksa urutan konsep."""
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        for m in s.get("missions") or []:
            both = (m.get("html") or "") + "\n" + (m.get("css") or "")
            if m.get("blanks"):
                for vals in itertools.product(*m["blanks"].values()):
                    yield lid, m["t"], _fill(both, dict(zip(m["blanks"], vals)))
            else:
                yield lid, m["t"], both


def render(jobs):
    if not jobs:
        return []
    p = subprocess.run(["node", str(HERE / "webtrace.mjs")], input=json.dumps(jobs), capture_output=True, text=True, timeout=1800)
    if p.returncode != 0:
        raise SystemExit("webtrace gagal (butuh Playwright dan paket di tools/build/.webenv, lihat webtrace.mjs):\n" + p.stderr[-2000:])
    return json.loads(p.stdout)


def _slim(r):
    return {k: r[k] for k in ("els", "W", "H", "f", "err") if r.get(k) is not None}


def plan_lesson(lid, s, b):
    """Kumpulkan pekerjaan render untuk satu pelajaran. Hasil: (jobs, rencana)."""
    fw = _fw(s, b)
    vw = s.get("vw")
    main_src = s.get("main") or {"html": b.get("html") or "", "css": b.get("css") or "", "js": b.get("js")}
    jobs, plan = [], []

    def add(html, css, js=None, **kw):
        jobs.append({"html": html, "css": css or "", "js": js, "fw": fw, "vw": kw.pop("vw", None) or vw, **kw})
        return len(jobs) - 1

    add(main_src.get("html") or "", main_src.get("css"), main_src.get("js"), act=main_src.get("act"))
    for i, m in enumerate(s.get("missions") or []):
        if not m.get("t") or not m.get("brief") or not (m.get("html") or m.get("css")):
            raise SystemExit(f"game {lid} misi {i + 1}: butuh t, brief, html/css")
        mv = m.get("vw")
        if m.get("choices"):
            if not m.get("ask"):
                raise SystemExit(f"game {lid} misi {i + 1}: misi tebak butuh ask")
            plan.append(("tebak", m, add(m.get("html") or "", m.get("css"), m.get("js"), ask=m["ask"], sel=m.get("sel"), vw=mv, act=m.get("act"))))
            continue
        names = sorted(m.get("blanks") or {})
        both = (m.get("html") or "") + (m.get("css") or "") + (m.get("js") or "")
        for n in names:
            if "{" + n + "}" not in both:
                raise SystemExit(f"game {lid} misi {i + 1}: isian {n} tidak ada di kode")
        if not (m.get("goal") or {}).get("test"):
            raise SystemExit(f"game {lid} misi {i + 1}: goal.test wajib")
        combos = []
        for vals in itertools.product(*(m["blanks"][n] for n in names)):
            c = dict(zip(names, vals))
            combos.append(("|".join(vals), add(_fill(m.get("html") or "", c), _fill(m.get("css") or "", c), _fill(m.get("js") or "", c) or None,
                                               test=m["goal"]["test"], sel=m.get("sel"), vw=mv, act=m.get("act"))))
        plan.append(("isi", m, combos))
    return jobs, (fw, main_src, plan)


def finish_lesson(lid, s, ctx, res):
    fw, main_src, plan = ctx
    main = res[0]
    if main.get("err") and not s.get("main_err"):
        raise SystemExit(f"game {lid}: contoh utama error {main['err']}")
    g = {"kind": "web", "intro": s.get("intro") or "", "parts": s.get("parts") or [], "fw": fw,
         "main": {"html": main_src.get("html") or "", "css": main_src.get("css") or "", **_slim(main)}, "missions": []}

    for i, (typ, m, ref) in enumerate(plan):
        base = {"t": m["t"], "brief": m["brief"], "html": m.get("html") or "", "css": m.get("css") or "", "hint": m.get("hint", ""), "why": m.get("why", "")}
        if typ == "tebak":
            r = res[ref]
            ans = r.get("ans")
            if r.get("err") or ans not in m["choices"]:
                raise SystemExit(f"game {lid} misi {i + 1}: jawaban sungguhan {ans!r} tidak ada di pilihan (err {r.get('err')})")
            if len(set(m["choices"])) != len(m["choices"]):
                raise SystemExit(f"game {lid} misi {i + 1}: pilihan kembar")
            g["missions"].append({"type": "tebak", **base, "choices": m["choices"], "a": m["choices"].index(ans), "run": _slim(r)})
            continue
        runs, n_ok = {}, 0
        for key, j in ref:
            r = res[j]
            ok = bool(r.get("ok")) and not r.get("err")
            n_ok += ok
            runs[key] = {**_slim(r), "ok": ok}
        if n_ok == 0:
            raise SystemExit(f"game {lid} misi {i + 1}: tidak ada kombinasi yang benar")
        if n_ok == len(runs):
            raise SystemExit(f"game {lid} misi {i + 1}: semua kombinasi benar, misi terlalu mudah")
        names = sorted(m["blanks"])
        g["missions"].append({"type": "isi", **base, "blanks": [[n, m["blanks"][n]] for n in names],
                              "goal": {"desc": m["goal"].get("desc", "")}, "runs": runs})
    return g


def lesson_key(s, b):
    return hashlib.sha256(json.dumps([VERSI, s, b.get("html"), b.get("css"), b.get("js"), b.get("tw"), b.get("bs")],
                                     sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]


def terapkan(root, track, src, bodies, force=False):
    byid = {b["id"]: b for b in bodies.values()}
    cache_f = Path(root) / "src" / "game" / ".cache" / f"{track}.json"
    cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
    out, keys, todo = {}, {}, []
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"src/game/{track}.json: id pelajaran tidak dikenal: {lid}")
        keys[lid] = lesson_key(s, b)
        if not force and cache.get(lid, {}).get("key") == keys[lid]:
            out[lid] = cache[lid]["game"]
        else:
            todo.append(lid)
    if todo:
        reqs, spans = [], {}
        for lid in todo:
            jobs, ctx = plan_lesson(lid, src[lid], byid[lid])
            spans[lid] = (len(reqs), len(reqs) + len(jobs), ctx)
            reqs.extend(jobs)
        res = render(reqs)
        for lid in todo:
            a, z, ctx = spans[lid]
            out[lid] = finish_lesson(lid, src[lid], ctx, res[a:z])
    new_cache = {lid: {"key": keys[lid], "game": out[lid]} for lid in keys}
    if new_cache != cache:
        cache_f.parent.mkdir(parents=True, exist_ok=True)
        cache_f.write_text(json.dumps(new_cache, ensure_ascii=False, separators=(",", ":")) + "\n")
    for lid, g in out.items():
        byid[lid]["game"] = _meta(g, src[lid], byid[lid])
    return len(out)


def _meta(g, s, b):
    """Lebar layar dan skrip halaman, agar kode yang diedit pelajar bisa dirender ulang di browser dengan kondisi yang sama."""
    g = dict(g)
    if s.get("vw"):
        g["vw"] = s["vw"]
    js = (s.get("main") or {"js": b.get("js")}).get("js")
    if js:
        g["main"] = {**g["main"], "js": js}
    act = (s.get("main") or {}).get("act")
    if act:
        g["main"] = {**g["main"], "act": act}
    ms = []
    for gm, m in zip(g["missions"], s.get("missions") or []):
        gm = dict(gm)
        if m.get("vw"):
            gm["vw"] = m["vw"]
        if m.get("js"):
            gm["js"] = m["js"]
        if m.get("act"):
            gm["act"] = m["act"]
        ms.append(gm)
    g["missions"] = ms
    return g
