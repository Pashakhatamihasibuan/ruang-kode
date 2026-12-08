"""Game jalur Git: "kebun commit 3D". Setiap baris perintah dijalankan dengan git sungguhan di folder sementara,
lalu keadaan repositori (direktori kerja, staging, commit, cabang, HEAD, stash) direkam per langkah.

Sumber src/game/git.json (dikunci dengan id pelajaran):
{
  "_kind": "git",
  "git-3-1": {
    "intro": "...", "parts": [["nama", "penjelasan"]],
    "pre": "baris persiapan (tidak dianimasikan)",
    "main": "git switch -c fitur\\necho x > a.txt\\n...",          # contoh utama, satu perintah per baris
    "missions": [
      {"t": "...", "brief": "...", "code": "git {A} fitur", "blanks": {"A": ["switch -c", "branch"]},
       "goal": {"test": "perintah shell, berhasil bila exit 0", "desc": "..."}, "pre": "...", "hint": "...", "why": "..."},
      {"t": "...", "brief": "...", "code": "...", "ask": "perintah shell; keluarannya = jawaban", "choices": ["..."]}
    ]
  }
}
Hash commit dibuat tetap (nama, email, dan tanggal penulis dikunci) sehingga build selalu menghasilkan data yang sama."""
import hashlib
import itertools
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

VERSI = "git-1"
MAX_OUT = 700
ENV_BASE = {
    "GIT_AUTHOR_NAME": "Sari", "GIT_AUTHOR_EMAIL": "sari@contoh.id",
    "GIT_COMMITTER_NAME": "Sari", "GIT_COMMITTER_EMAIL": "sari@contoh.id",
    "GIT_AUTHOR_DATE": "2026-03-02T09:00:00+07:00", "GIT_COMMITTER_DATE": "2026-03-02T09:00:00+07:00",
    "GIT_CONFIG_NOSYSTEM": "1", "GIT_PAGER": "cat", "PAGER": "cat", "GIT_EDITOR": "true", "EDITOR": "true",
    "LANG": "C", "LC_ALL": "C", "TERM": "dumb", "TZ": "Asia/Jakarta",
}
GITCONFIG = """[init]
\tdefaultBranch = main
[advice]
\tdetachedHead = false
\tstatusHints = true
[color]
\tui = false
[core]
\tpager = cat
[pull]
\trebase = false
[user]
\tname = Sari
\temail = sari@contoh.id
"""


def _fill(s, combo):
    for k, v in combo.items():
        s = s.replace("{" + k + "}", v)
    return s


def _sh(cmd, cwd, env):
    p = subprocess.run(["bash", "-c", cmd], cwd=cwd, env=env, capture_output=True, text=True, timeout=30)
    return p.returncode, (p.stdout + p.stderr)


def _q(cmd, cwd, env):
    code, out = _sh(cmd, cwd, env)
    return out.strip() if code == 0 else ""


def _state(work, env):
    """Keadaan repo: commit, ref, HEAD, berkas (dengan status), jumlah stash."""
    files = sorted(str(p.relative_to(work)) for p in Path(work).rglob("*") if p.is_file() and ".git" not in p.parts)
    if not (Path(work) / ".git").exists():
        return {"repo": False, "files": [[f, "  "] for f in files][:14]}
    commits = []
    raw = _q("git log --branches --tags --remotes HEAD --topo-order --reverse --format='%h%x09%p%x09%s' 2>/dev/null", work, env)
    for line in raw.splitlines():
        h, p, s = (line.split("\t") + ["", ""])[:3]
        commits.append([h, p.split() if p else [], s[:48]])
    refs = []
    for line in _q("git for-each-ref --format='%(refname)%09%(objectname:short)'", work, env).splitlines():
        r, h = line.split("\t")
        if r.startswith("refs/heads/"):
            refs.append(["b", r[11:], h])
        elif r.startswith("refs/tags/"):
            refs.append(["t", r[10:], _q(f"git rev-list -n1 --abbrev-commit {r}", work, env) or h])
        elif r.startswith("refs/remotes/") and not r.endswith("/HEAD"):
            refs.append(["r", r[13:], h])
    head_b = _q("git symbolic-ref -q --short HEAD", work, env)
    head_c = _q("git rev-parse --short HEAD 2>/dev/null", work, env)
    st = {}
    for line in _sh("git status --porcelain=v1 -uall", work, env)[1].splitlines():
        if len(line) < 4:
            continue
        xy, path = line[:2], line[3:]
        if " -> " in path:
            path = path.split(" -> ")[1]
        st[path] = xy
    fl = [[f, st.get(f, "  ")] for f in files]
    fl += [[f, xy] for f, xy in st.items() if f not in files]  # berkas terhapus
    stash = len(_q("git stash list", work, env).splitlines())
    op = ""
    gd = Path(work) / ".git"
    if (gd / "MERGE_HEAD").exists():
        op = "merge"
    elif (gd / "rebase-merge").exists() or (gd / "rebase-apply").exists():
        op = "rebase"
    elif (gd / "BISECT_LOG").exists():
        op = "bisect"
    out = {"repo": True, "c": commits[-24:], "r": refs, "h": head_b or None, "hc": head_c or None, "files": fl[:14]}
    if stash:
        out["stash"] = stash
    if op:
        out["op"] = op
    return out


def run_script(pre, code, test=None, ask=None):
    """Jalankan persiapan lalu setiap baris kode. Hasil: {steps:[{ln, cmd, out, code, s}], s0, ok?, ans?}."""
    root = tempfile.mkdtemp(prefix="rkgit-")
    try:
        home = Path(root) / "home"
        home.mkdir()
        (home / ".gitconfig").write_text(GITCONFIG)
        work = Path(root) / "proyek"
        work.mkdir()
        env = {**ENV_BASE, "HOME": str(home), "PATH": os.environ.get("PATH", "/usr/bin:/bin")}
        for line in (pre or "").splitlines():
            if line.strip() and not line.strip().startswith("#"):
                c, o = _sh(line, work, env)
                if c != 0:
                    raise SystemExit(f"persiapan gagal: {line}\n{o}")
        res = {"s0": _state(work, env), "steps": []}
        for ln, line in enumerate(code.split("\n")):
            if not line.strip() or line.strip().startswith("#"):
                continue
            c, o = _sh(line, work, env)
            o = re.sub(r"/tmp/rkgit-[^/\s]+/", "~/", o)
            res["steps"].append({"ln": ln, "cmd": line, "out": o.rstrip()[:MAX_OUT], "code": c, "s": _state(work, env)})
        # keluaran perintah terakhir tersedia untuk goal.test sebagai ../keluaran.txt
        (Path(root) / "keluaran.txt").write_text(res["steps"][-1]["out"] if res["steps"] else "")
        if test:
            res["ok"] = _sh(test, work, env)[0] == 0
        if ask:
            c, o = _sh(ask, work, env)
            res["ans"] = o.strip("\n").rstrip() if c == 0 else f"ERROR {o.strip()[:80]}"
        return res
    finally:
        shutil.rmtree(root, ignore_errors=True)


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


def build_lesson(lid, s):
    if not s.get("main"):
        raise SystemExit(f"game {lid}: contoh utama (main) wajib")
    main = run_script(s.get("pre"), s["main"])
    g = {"kind": "git", "intro": s.get("intro") or "", "parts": s.get("parts") or [], "main": {"code": s["main"], **main}, "missions": []}
    for i, m in enumerate(s.get("missions") or []):
        if not m.get("t") or not m.get("brief") or not m.get("code"):
            raise SystemExit(f"game {lid} misi {i + 1}: butuh t, brief, code")
        pre = m.get("pre", s.get("pre"))
        base = {"t": m["t"], "brief": m["brief"], "code": m["code"], "hint": m.get("hint", ""), "why": m.get("why", "")}
        if m.get("choices"):
            if not m.get("ask"):
                raise SystemExit(f"game {lid} misi {i + 1}: misi tebak butuh ask")
            r = run_script(pre, m["code"], ask=m["ask"])
            ans = r.pop("ans")
            if ans not in m["choices"]:
                raise SystemExit(f"game {lid} misi {i + 1}: jawaban sungguhan {ans!r} tidak ada di pilihan")
            if len(set(m["choices"])) != len(m["choices"]):
                raise SystemExit(f"game {lid} misi {i + 1}: pilihan kembar")
            g["missions"].append({"type": "tebak", **base, "choices": m["choices"], "a": m["choices"].index(ans), "run": r})
            continue
        names = sorted(m.get("blanks") or {})
        for n in names:
            if "{" + n + "}" not in m["code"]:
                raise SystemExit(f"game {lid} misi {i + 1}: isian {n} tidak ada di kode")
        if not (m.get("goal") or {}).get("test"):
            raise SystemExit(f"game {lid} misi {i + 1}: goal.test wajib")
        runs, n_ok = {}, 0
        for vals in itertools.product(*(m["blanks"][n] for n in names)):
            r = run_script(pre, _fill(m["code"], dict(zip(names, vals))), test=m["goal"]["test"])
            n_ok += bool(r["ok"])
            runs["|".join(vals)] = r
        if n_ok == 0:
            raise SystemExit(f"game {lid} misi {i + 1}: tidak ada kombinasi yang benar")
        if n_ok == len(runs):
            raise SystemExit(f"game {lid} misi {i + 1}: semua kombinasi benar, misi terlalu mudah")
        g["missions"].append({"type": "isi", **base, "blanks": [[n, m["blanks"][n]] for n in names],
                              "goal": {"desc": m["goal"].get("desc", "")}, "runs": runs})
    return g


def terapkan(root, track, src, bodies, force=False):
    byid = {b["id"]: b for b in bodies.values()}
    cache_f = Path(root) / "src" / "game" / ".cache" / f"{track}.json"
    cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
    ver = _q("git --version", root, os.environ.copy())
    out, keys = {}, {}
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        if lid not in byid:
            raise SystemExit(f"src/game/{track}.json: id pelajaran tidak dikenal: {lid}")
        keys[lid] = hashlib.sha256(json.dumps([VERSI, s], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
        if not force and cache.get(lid, {}).get("key") == keys[lid]:
            out[lid] = cache[lid]["game"]
        else:
            out[lid] = build_lesson(lid, s)
            out[lid]["gv"] = ver
    new_cache = {lid: {"key": keys[lid], "game": out[lid]} for lid in keys}
    if new_cache != cache:
        cache_f.parent.mkdir(parents=True, exist_ok=True)
        cache_f.write_text(json.dumps(new_cache, ensure_ascii=False, separators=(",", ":")) + "\n")
    for lid, g in out.items():
        byid[lid]["game"] = g
    return len(out)
