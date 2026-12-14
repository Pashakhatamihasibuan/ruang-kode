"""Membuat src/js/track-bahasa.js: jalur C, C++, C#, Go, Rust, Ruby, PHP, R, Laravel, Angular, Svelte, dan jQuery.

Jalankan: python3 tools/gen/bahasa.py
Contoh kode dijalankan dengan compiler/interpreter asli lewat bahasa_lib (hasilnya disimpan di bahasa_cache.json),
jadi generator ini tidak perlu menjalankan ulang jalur lain. Modul proyek portofolio di akhir jalur meminjam proyek
dari jalur Proyek Portofolio (PROJ_MODULES di track-rute.js), sama seperti jalur lain."""
import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
root = here.parent.parent

import bahasa_lib
from rb_c import C_, C_SO
from rb_cpp import CPP, CPP_SO
from rb_cs import CS, CS_SO
from rb_go import GO, GO_SO
from rb_rust import RUST, RUST_SO
from rb_ruby import RUBY, RUBY_SO
from rb_php import PHP, PHP_SO
from rb_r import R_, R_SO
from rb_laravel import LARAVEL, LARAVEL_SO
from rb_angular import ANGULAR, ANGULAR_SO
from rb_svelte import SVELTE, SVELTE_SO
from rb_jquery import JQUERY, JQUERY_SO
from portofolio_jalur import LAMAR

JALUR = [('C', C_, C_SO), ('CPP', CPP, CPP_SO), ('CS', CS, CS_SO), ('GO', GO, GO_SO), ('RUST', RUST, RUST_SO),
         ('RUBY', RUBY, RUBY_SO), ('PHP', PHP, PHP_SO), ('R', R_, R_SO), ('LARAVEL', LARAVEL, LARAVEL_SO),
         ('ANGULAR', ANGULAR, ANGULAR_SO), ('SVELTE', SVELTE, SVELTE_SO), ('JQUERY', JQUERY, JQUERY_SO)]

# jalur -> modul proyek di jalur Proyek Portofolio (jalur backend memakai proyek mandiri di modul Profesional-nya)
PORTO = {
    'C': 'Proyek Logika, Python & Algoritma: 6 mini + 4 besar',
    'CPP': 'Proyek Logika, Python & Algoritma: 6 mini + 4 besar',
    'RUST': 'Proyek Logika, Python & Algoritma: 6 mini + 4 besar',
    'R': 'Proyek Data Analyst & BI: 6 mini + 4 besar',
    'ANGULAR': 'Proyek Frontend: 6 mini + 4 besar',
    'SVELTE': 'Proyek Frontend: 6 mini + 4 besar',
    'JQUERY': 'Proyek Frontend: 6 mini + 4 besar',
}

OK = re.compile(r'<(?!/?(?:code|b|i|em|strong|br)\b)')
aman = lambda x: OK.sub('&lt;', x)


def proj_modules():
    for baris in (root / 'src/js/track-rute.js').read_text().splitlines():
        if baris.startswith('const PROJ_MODULES='):
            return json.loads(baris[len('const PROJ_MODULES='):].rstrip(';'))
    raise SystemExit('PROJ_MODULES tidak ditemukan di track-rute.js')


def portofolio(judul, proj):
    by = {m['t']: m for m in proj}
    nama = judul.split(':')[0].replace('Proyek ', '')
    return {
        't': 'Proyek portofolio: 6 mini + 4 besar', 'lvl': 'Profesional',
        'd': (f'Proyek berstandar industri untuk jalur {nama}: kerjakan proyek mini lalu proyek besar, '
              'bandingkan dengan kode final yang bisa dibuka setelah mencoba sendiri, lalu sajikan di CV dan wawancara. '
              'Progresnya tercatat juga di menu Proyek Portofolio.'),
        'nodes': ['Portfolio Projects'],
        'lessons': [{'k': 'see', 'ref': 'proj:' + l['t']} for l in by[judul]['lessons'] + by[LAMAR]['lessons']],
    }


def main():
    proj = proj_modules()
    out = []
    for nama, mods, so in JALUR:
        judul = {l['t']: l for m in mods for l in m['lessons']}
        assert len(judul) == sum(len(m['lessons']) for m in mods), nama + ': judul ganda'
        assert [m['lvl'] for m in mods] == ['Pemula', 'Menengah', 'Lanjutan', 'Profesional'], nama + ': urutan tahap'
        for t, isi in so.items():
            judul[t].setdefault('so', []).extend(isi)
        for m in mods:
            for l in m['lessons']:
                l['b'] = [aman(x) for x in l['b']]
                l['pts'] = [aman(x) for x in l['pts']]
                for x in l.get('so', []): x['q'], x['h'] = aman(x['q']), aman(x['h'])
                l['q'] = [[aman(a), [aman(o) for o in b], c, aman(d)] for a, b, c, d in l['q']]
                if 'task' in l: l['task']['q'] = aman(l['task']['q'])
        semua = mods + ([portofolio(PORTO[nama], proj)] if nama in PORTO else [])
        n = sum(len(m['lessons']) for m in mods)
        print(f'{nama}: {len(semua)} modul, {n} pelajaran')
        out.append(f'const {nama}_MODULES={json.dumps(semua, ensure_ascii=False)};\n')
    bahasa_lib.bersihkan()
    (root / 'src/js/track-bahasa.js').write_text(
        '/* ===================== JALUR BAHASA & FRAMEWORK =====================\n'
        '   C, C++, C#, Go, Rust, Ruby, PHP, R, Laravel, Angular, Svelte, jQuery.\n'
        '   Dibuat oleh tools/gen/bahasa.py. Jangan diedit langsung. */\n' + ''.join(out))


if __name__ == '__main__':
    main()
