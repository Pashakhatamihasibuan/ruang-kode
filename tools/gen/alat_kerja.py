"""Membuat jalur alat kerja: Figma, Framer, dan Microsoft Word.

Jalankan: python3 tools/gen/alat_kerja.py
Keluaran:
  src/js/track-alat.js          FIGMA_MODULES, FRAMER_MODULES, WORD_MODULES (kerangka, isi dasar, kuis)
  src/js/deep.json              istilah dan studi kasus per pelajaran (kunci figma, framer, word)
  src/materi/<jalur>.json       materi mentor: penjelasan mendalam, cara langkah demi langkah, tabel
Isi pelajaran ditulis di tools/gen/alat_figma.py, alat_framer.py, dan alat_word.py lewat P() di alat_lib.py.
"""
import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
root = here.parent.parent

from alat_figma import FIGMA  # noqa: E402
from alat_framer import FRAMER  # noqa: E402
from alat_word import WORD  # noqa: E402

OK = re.compile(r'<(?!/?(?:code|b|i|em|strong|br)\b)')


def aman(x):
    return OK.sub('&lt;', x)


JALUR = [('figma', 'FIGMA_MODULES', 'Figma', FIGMA), ('framer', 'FRAMER_MODULES', 'Framer', FRAMER),
         ('word', 'WORD_MODULES', 'Microsoft Word', WORD)]

deep_path = root / 'src/js/deep.json'
deep = json.loads(deep_path.read_text())
bagian = []
for k, const, nama, mods in JALUR:
    judul = [l['t'] for m in mods for l in m['lessons']]
    ganda = {t for t in judul if judul.count(t) > 1}
    assert not ganda, f'{nama}: judul ganda {ganda}'
    dk, materi = {}, {}
    for mi, m in enumerate(mods, 1):
        for li, l in enumerate(m['lessons'], 1):
            assert l['q'] and l['pts'] and l['b'], f'{nama}: {l["t"]} belum lengkap'
            l['b'] = [aman(x) for x in l['b']]
            l['pts'] = [aman(x) for x in l['pts']]
            l['q'] = [[aman(a), [aman(o) for o in b], c, aman(d)] for a, b, c, d in l['q']]
            dp = l.pop('_deep')
            assert dp['ist'] and dp['cx'], f'{nama}: {l["t"]}: deep.ist dan deep.cx wajib terisi'
            dk[l['t']] = dp
            mt = l.pop('_materi')
            mt['tambah'] = [aman(x) for x in mt['tambah']]
            for c in mt['cara']:
                if c['d']:
                    c['d'] = aman(c['d'])
                else:
                    del c['d']
            for tb in mt['tb']:
                tb['r'] = [[aman(v) for v in row] for row in tb['r']]
                assert all(len(r) == len(tb['h']) for r in tb['r']), f'{nama}: {l["t"]}: baris tabel tidak sepanjang kolom'
            assert len(mt['cara']) == 3 and len(mt['tb']) == 1
            materi[f'{k}-{mi}-{li}'] = mt
    deep[k] = dk
    (root / f'src/materi/{k}.json').write_text(json.dumps(materi, ensure_ascii=False, indent=1) + '\n')
    n = sum(len(m['lessons']) for m in mods)
    print(f'{nama}: {len(mods)} modul, {n} pelajaran')
    bagian.append(f'const {const}={json.dumps(mods, ensure_ascii=False)};\n')

deep_path.write_text(json.dumps(deep, ensure_ascii=False, separators=(',', ':')))
out = ('/* ===================== JALUR ALAT KERJA: FIGMA, FRAMER, MICROSOFT WORD =====================\n'
       '   Dibuat oleh tools/gen/alat_kerja.py. Jangan diedit langsung. */\n' + ''.join(bagian))
(root / 'src/js/track-alat.js').write_text(out)
print(f'src/js/track-alat.js {len(out):,} byte')
