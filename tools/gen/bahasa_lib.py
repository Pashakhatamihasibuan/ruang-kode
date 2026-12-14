"""Pembantu jalur bahasa baru (C, C++, C#, Go, Rust, Ruby, PHP, R, Laravel, Angular, Svelte, jQuery).

L() membuat pelajaran "Konsep & kode". Jika kodenya bisa dijalankan, keluarannya didapat dengan menjalankan kode
itu memakai compiler/interpreter sungguhan (gcc, g++, dotnet, go, rustc, ruby, php, Rscript), jadi keluaran di
pelajaran selalu cocok dengan kodenya. Hasil disimpan di bahasa_cache.json agar generate ulang tidak butuh semua
compiler terpasang; jika kode berubah dan compiler-nya tidak ada, generate berhenti dengan pesan jelas.

Setiap pelajaran punya lapisan pemula pm = {i: intinya, a: bayangkan (analogi), k: di dunia kerja}.
Analogi juga dipakai sebagai "an" (kotak Sekilas)."""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from mobile_lib import M, q  # noqa: F401  (dipakai berkas jalur)

HERE = Path(__file__).resolve().parent
CACHE_F = HERE / 'bahasa_cache.json'
_cache = json.loads(CACHE_F.read_text()) if CACHE_F.exists() else {}
_used = set()


def _key(lang, code, stdin):
    tag = lang + {'csharp': ':id-ID', 'go': ':mod'}.get(lang, '')
    return hashlib.sha256(f'{tag}\0{code}\0{stdin or ""}'.encode()).hexdigest()[:20]


def _sh(cmd, cwd, stdin=None, timeout=120):
    r = subprocess.run(cmd, cwd=cwd, input=stdin, capture_output=True, text=True, timeout=timeout)
    return r


def _exec(lang, code, stdin):
    d = tempfile.mkdtemp(prefix='rk-')
    try:
        p = Path(d)
        if lang == 'c':
            (p / 'main.c').write_text(code)
            r = _sh(['gcc', '-std=c17', '-Wall', '-o', 'app', 'main.c', '-lm'], d)
            if r.returncode: raise SystemExit(f'gcc gagal:\n{code}\n{r.stderr}')
            r = _sh(['./app'], d, stdin)
        elif lang == 'cpp':
            (p / 'main.cpp').write_text(code)
            r = _sh(['g++', '-std=c++20', '-Wall', '-o', 'app', 'main.cpp'], d)
            if r.returncode: raise SystemExit(f'g++ gagal:\n{code}\n{r.stderr}')
            r = _sh(['./app'], d, stdin)
        elif lang == 'csharp':
            (p / 'app.csproj').write_text('<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType>'
                                          '<TargetFramework>net8.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings>'
                                          '<Nullable>enable</Nullable></PropertyGroup></Project>')
            (p / 'Program.cs').write_text(code)
            env = {**os.environ, 'DOTNET_CLI_TELEMETRY_OPTOUT': '1', 'DOTNET_NOLOGO': '1', 'LANG': 'id_ID.UTF-8'}  # format angka Indonesia, seperti di laptop siswa
            r = subprocess.run(['dotnet', 'build', '-nologo', '-v', 'q', '-o', 'bin'], cwd=d, capture_output=True, text=True, env=env, timeout=300)
            if r.returncode: raise SystemExit(f'dotnet gagal:\n{code}\n{r.stdout[-3000:]}')
            r = subprocess.run(['dotnet', 'bin/app.dll'], cwd=d, input=stdin, capture_output=True, text=True, env=env, timeout=120)
        elif lang == 'go':
            (p / 'main.go').write_text(code)
            (p / 'go.mod').write_text('module rk\n\ngo 1.24\n')
            env = {**os.environ, 'GOFLAGS': '-mod=mod'}
            r = subprocess.run(['go', 'run', '.'], cwd=d, input=stdin, capture_output=True, text=True, env=env, timeout=300)
        elif lang == 'rust':
            (p / 'main.rs').write_text(code)
            r = _sh(['rustc', '--edition', '2021', '-o', 'app', 'main.rs'], d)
            if r.returncode: raise SystemExit(f'rustc gagal:\n{code}\n{r.stderr}')
            r = _sh(['./app'], d, stdin)
        elif lang == 'ruby':
            (p / 'main.rb').write_text(code)
            r = _sh(['ruby', 'main.rb'], d, stdin)
        elif lang == 'php':
            (p / 'main.php').write_text(code)
            r = _sh(['php', 'main.php'], d, stdin)
        elif lang == 'r':
            (p / 'main.R').write_text(code)
            r = _sh(['Rscript', '--vanilla', 'main.R'], d, stdin)
        else:
            raise SystemExit(f'bahasa tidak dikenal: {lang}')
        out = r.stdout
        if r.returncode:
            # program yang sengaja gagal (contoh error) tetap dicatat bersama pesan error-nya
            out += r.stderr
        return out.rstrip('\n'), r.returncode
    finally:
        shutil.rmtree(d, ignore_errors=True)


def jalan(lang, code, stdin=None, gagal=False):
    k = _key(lang, code, stdin)
    _used.add(k)
    if k not in _cache:
        out, rc = _exec(lang, code, stdin)
        if rc and not gagal:
            raise SystemExit(f'program {lang} keluar dengan kode {rc}:\n{code}\n---\n{out}')
        _cache[k] = out
        simpan()
    return _cache[k]


def simpan():
    CACHE_F.write_text(json.dumps(dict(sorted(_cache.items())), ensure_ascii=False, indent=0) + '\n')


def bersihkan():
    """Buang hasil cache yang tidak dipakai lagi (dipanggil setelah semua jalur dibuat)."""
    for k in list(_cache):
        if k not in _used:
            del _cache[k]
    simpan()


def S(soal, petunjuk, jawab, lang, run=True, stdin=None):
    """Soal latihan; jawaban dijalankan untuk mendapatkan keluaran jika run=True."""
    d = {'q': soal, 'h': petunjuk, 'a': jawab, 'lang': lang}
    if run:
        d['out'] = jalan(lang, jawab, stdin)
    return d


def L(t, b, code, lang, pm, pts, qs, so=None, nodes=None, tb=None, run=True, out=None, exs=None, stdin=None, gagal=False, ambil=None):
    """Pelajaran konsep + kode.
    pm: (intinya, bayangkan, di dunia kerja). run=False untuk kode yang tidak bisa dijalankan di sini
    (proyek framework, perintah terminal); keluarannya boleh diberikan lewat out jika berasal dari dokumentasi resmi."""
    d = {'k': 'c', 't': t, 'nodes': nodes or [], 'b': b, 'lang': lang, 'code': code}
    if run:
        d['out'] = jalan(lang, code, stdin, gagal)
        if ambil:  # buang bagian keluaran yang berubah setiap dijalankan (waktu, seed acak)
            d['out'] = ambil(d['out'])
        d['run'] = False
    elif out is not None:
        d['out'] = out
        d['run'] = False
    if tb: d['tb'] = tb
    if so: d['so'] = so
    d['pts'] = pts
    d['q'] = qs
    i, a, k = pm
    d['pm'] = {'i': i, 'a': a, 'k': k}
    d['an'] = a
    if exs:
        d['exs'] = [{'t': et, 'code': ec, 'out': jalan(lang, ec) if run else None, 'd': ed} for et, ed, ec in exs]
    return d


def W(t, b, html, css, js, task, pm, pts, qs, nodes=None, jq=False, console=True):
    """Pelajaran praktik langsung (pratinjau di browser) untuk jQuery dan web."""
    d = {'k': 'w', 't': t, 'nodes': nodes or [], 'b': b, 'html': html, 'css': css, 'js': js, 'task': task,
         'pts': pts, 'q': qs, 'console': console}
    if jq: d['jq'] = True
    i, a, k = pm
    d['pm'] = {'i': i, 'a': a, 'k': k}
    d['an'] = a
    return d
