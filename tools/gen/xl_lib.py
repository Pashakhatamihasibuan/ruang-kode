"""Alat bantu jalur Excel: membuat lab, misi, contoh rumus yang hasilnya dihitung mesin rumus Ruang Kode,
dan dataset contoh yang deterministik. Dipakai tools/gen/excel.py dan berkas xl_m*.py."""
import json
import random
import subprocess
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
_EVAL = ROOT / 'tools/gen/xl_eval.js'
_PENDING = []  # (job, callback) dikumpulkan lalu dihitung sekali jalan


def node(jobs):
    r = subprocess.run(['node', str(_EVAL)], input=json.dumps({'jobs': jobs}), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


class Lazy:
    """Teks contoh yang hasil rumusnya baru diisi setelah semua contoh dihitung bersama."""
    def __init__(self):
        self.s = None

    def __str__(self):
        return self.s


def T(q, at, a, fill=None, need=None, abs=False, h=None, val=False, ok=None, err=False):
    """Satu misi lab: q perintah, at sel jawaban pertama, a rumus jawaban, fill rentang yang harus terisi."""
    t = dict(q=q, at=at, a=a)
    if fill: t['fill'] = fill
    if need: t['need'] = need
    if abs: t['abs'] = 1
    if h: t['h'] = h
    if val: t['val'] = 1
    if ok: t['ok'] = ok
    if err: t['err'] = 1
    return t


def lab(d, tasks=(), f=None, x=None, n=None, w=None, sh=None, tabs=None, cf=None):
    L = dict(d=d, tasks=list(tasks))
    if cf: L['cf'] = cf
    if f: L['f'] = f
    if x: L['x'] = x
    if n: L['n'] = n
    if w: L['w'] = w
    if sh: L['sh'] = sh
    if tabs: L['tabs'] = tabs
    if tasks:
        _PENDING.append(({'k': 'tasks', 'd': d, 'x': x or {}, 'tasks': list(tasks)}, lambda r, n=n: _cek_misi(r, n)))
    return L


def _cek_misi(r, n):
    if r['errs']:
        raise SystemExit(f'Lab {n}: misi menghasilkan error\n' + '\n'.join(r['errs']))


def ex(d, rows, x=None, w=34):
    """rows: [(rumus, catatan, format)] → teks contoh '=RUMUS   → hasil   catatan'. Format: rp, pct, date, int, dec2, raw."""
    items = []
    for row in rows:
        f, note, fmt = (list(row) + [None, None])[:3]
        it = {'f': f}
        if isinstance(fmt, dict):
            it.update(fmt)
        elif fmt:
            it['fmt'] = fmt
        items.append((it, note))
    z = Lazy()

    def isi(res):
        out = []
        for (it, note), r in zip(items, res):
            v = r['v']
            if r['t'] == 'string' and not r['err'] and not it.get('spill'):
                v = f'"{v}"'
            line = f"{it['f']:<{w}} → {v}"
            if note:
                line += f'   ({note})'
            out.append(line)
        z.s = '\n'.join(out)
    _PENDING.append(({'k': 'ex', 'd': d, 'x': x or {}, 'items': [it for it, _ in items]}, isi))
    return z


def resolve():
    if not _PENDING:
        return
    res = node([j for j, _ in _PENDING])
    for (j, cb), r in zip(_PENDING, res):
        cb(r)
    _PENDING.clear()


def deref(o):
    """Ganti semua Lazy dengan teks hasil hitungan."""
    if isinstance(o, Lazy):
        return str(o)
    if isinstance(o, dict):
        return {k: deref(v) for k, v in o.items()}
    if isinstance(o, list):
        return [deref(v) for v in o]
    if isinstance(o, tuple):
        return [deref(v) for v in o]
    return o


def L(t, b, code=None, *, viz=None, xl=None, xlp=None, xld=None, pts=(), q=(), so=(), an=None, pm=None, ist=(), cx=(), tb=None, v3=None, nodes=()):
    """Satu pelajaran jenis 'c' (konsep + contoh) untuk jalur Excel."""
    l = dict(k='c', t=t, nodes=list(nodes), b=list(b), lang='excel', pts=list(pts), q=[list(x) for x in q])
    if code is not None:
        l['code'] = code
    if viz: l['viz'] = viz
    if xl: l['xl'] = xl; l.setdefault('viz', 'xlsheet')
    if xlp: l['xlp'] = xlp; l.setdefault('viz', 'xlpivot')
    if xld: l['xld'] = xld; l.setdefault('viz', 'xldash')
    if so: l['so'] = [dict(q=a, h=b_, a=c, lang='excel') for a, b_, c in so]
    if an: l['an'] = an
    if pm: l['pm'] = list(pm)
    if tb: l['tb'] = tb
    if v3 is not None: l['v3'] = v3
    if ist or cx:
        # web/ (Next.js) membaca deep.ist dan deep.cx sebagai array, jadi keduanya selalu ada
        l['deep'] = {'ist': [list(x) for x in ist], 'cx': [dict(t=a, b=b_, code=c, lang='excel', run=False) for a, b_, c in cx]}
    return l


def M(t, lvl, d, lessons, nodes=()):
    return dict(t=t, lvl=lvl, d=d, nodes=list(nodes), lessons=lessons)


def tab(c, h, r):
    return dict(c=c, h=list(h), r=[list(x) for x in r])


# ---------- dataset contoh (deterministik) ----------
KOTA = ['Medan', 'Jakarta', 'Bandung', 'Surabaya', 'Makassar']
PRODUK = [('KP-01', 'Kopi Gayo 250g', 'Minuman', 68000, 41000), ('KP-02', 'Kopi Toraja 250g', 'Minuman', 72000, 44000),
          ('TH-01', 'Teh Melati', 'Minuman', 15000, 8000), ('SN-01', 'Keripik Singkong', 'Camilan', 18000, 9500),
          ('SN-02', 'Kacang Mete', 'Camilan', 45000, 30000), ('MD-01', 'Madu Hutan 500ml', 'Kesehatan', 95000, 60000),
          ('BR-01', 'Beras Organik 5kg', 'Sembako', 98000, 76000), ('MY-01', 'Minyak Kelapa 1L', 'Sembako', 32000, 24000)]
KANAL = ['Toko', 'Marketplace', 'WhatsApp']


def iso(d):
    return d.isoformat()


def penjualan(n=120, seed=7, mulai=date(2026, 1, 3), hari=179):
    """Transaksi toko oleh-oleh dan sembako di lima kota."""
    rnd = random.Random(seed)
    rows = []
    for i in range(n):
        tg = mulai + timedelta(days=rnd.randrange(hari))
        kota = rnd.choices(KOTA, [3, 4, 3, 2, 1])[0]
        kode, nama, kat, harga, hpp = rnd.choices(PRODUK, [5, 3, 6, 6, 3, 2, 3, 4])[0]
        qty = rnd.choice([1, 1, 2, 2, 3, 4, 5, 6, 8, 10])
        kanal = rnd.choices(KANAL, [5, 4, 2])[0]
        rows.append([iso(tg), f'INV-{i + 1:04d}', kota, kanal, kat, nama, qty, harga, hpp])
    rows.sort(key=lambda r: r[0])
    for i, r in enumerate(rows):
        r[1] = f'INV-{i + 1:04d}'
    return [['Tanggal', 'No Faktur', 'Kota', 'Kanal', 'Kategori', 'Produk', 'Qty', 'Harga', 'HPP']] + rows


def rekam_pivot(rows):
    """Data pivot: kolom omzet dan laba dihitung dari qty × harga."""
    h = rows[0]
    out = [h[:7] + ['Omzet', 'Laba']]
    for r in rows[1:]:
        tg, inv, kota, kanal, kat, prod, qty, harga, hpp = r
        out.append([tg, inv, kota, kanal, kat, prod, qty, qty * harga, qty * (harga - hpp)])
    return out
