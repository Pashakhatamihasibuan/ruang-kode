"""Pembantu jalur alat kerja kreatif dan perkantoran (Figma, Framer, Microsoft Word).

Setiap pelajaran ditulis sekali lewat P(), lalu alat_kerja.py memecahnya ke tiga tempat:
- kerangka dan isi dasar  -> src/js/track-alat.js  (b, contoh, poin, kuis, pm)
- pendalaman (istilah dan studi kasus) -> src/js/deep.json
- materi mentor (penjelasan mendalam, cara langkah demi langkah, tabel) -> src/materi/<jalur>.json
"""
import html as _h
import re

from mobile_lib import M, q  # noqa: F401  (dipakai berkas isi)


def fmt(s):
    """`kode` -> <code>, **tebal** -> <b>, *miring* -> <i> (sama dengan materi jalur lain)."""
    parts = re.split(r'(`[^`]+`)', s)
    r = []
    for p in parts:
        if p.startswith('`') and p.endswith('`') and len(p) > 1:
            r.append('<code>' + _h.escape(p[1:-1], quote=False) + '</code>')
        else:
            x = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', p)
            x = re.sub(r'(?<![\w*])\*(?![\s*])([^*]+?)(?<!\s)\*(?![\w*])', r'<i>\1</i>', x)
            r.append(x)
    return ''.join(r)


def P(t, b, code, lang, pm, pts, qs, ist, cx, mentor, cara, tb, nodes=None):
    """Satu pelajaran lengkap.
    b, pts: teks bergaya fmt; code/lang: contoh utama; pm: (intinya, bayangkan, di dunia kerja);
    ist: [(istilah, arti)]; cx: (judul, penjelasan, kode, lang) studi kasus;
    mentor: daftar paragraf, yang diawali '#' menjadi subjudul; cara: [(judul, keterangan|None, kode, lang)];
    tb: (judul, kolom, baris)."""
    d = {'k': 'c', 't': t, 'nodes': nodes or [], 'b': [fmt(x) for x in b], 'lang': lang, 'code': code,
         'pts': [fmt(x) for x in pts], 'q': qs}
    i, a, k = pm
    d['pm'] = [i, a, k]
    d['an'] = a
    ct, cb, cc, cl = cx
    d['_deep'] = {'ist': [list(x) for x in ist], 'cx': [{'t': ct, 'b': cb, 'code': cc, 'lang': cl}]}
    d['_materi'] = {
        'tambah': [('### ' + fmt(x[1:].strip())) if x.startswith('#') else fmt(x) for x in mentor],
        'cara': [{'t': c[0], 'd': fmt(c[1]) if c[1] else None, 'code': c[2].strip('\n'), 'lang': c[3]} for c in cara],
        'tb': [{'c': tb[0], 'h': tb[1], 'r': [[fmt(v) for v in row] for row in tb[2]]}],
    }
    return d
