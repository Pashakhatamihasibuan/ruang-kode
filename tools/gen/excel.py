"""Membuat src/js/track-excel.js: jalur Excel dari pemula sampai advanced (analisis data, PivotTable,
dashboard, Excel di industri, dan proyek portofolio).

Jalankan: python3 tools/gen/excel.py
Semua hasil contoh rumus dihitung dengan mesin rumus yang sama dengan lab di browser (src/js/viz-xl.js,
lewat tools/gen/xl_eval.js), dan setiap misi lab diperiksa tidak menghasilkan error. Berkas data latihan
.xlsx untuk proyek portofolio ditulis ke unduh/excel/ (butuh openpyxl)."""
import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
root = here.parent.parent

import xl_lib
from xl_m1 import M1, M2
from xl_m2 import M3, M4, M5
from xl_m3 import M6, M7, M8
from xl_m4 import M9, M10
from xl_m5 import M11, BERKAS

OK = re.compile(r'<(?!/?(?:code|b|i|em|strong|br)\b)')
aman = lambda x: OK.sub('&lt;', x)

MODS = [M1, M2, M3, M4, M5, M6, M7, M8, M9, M10, M11]
xl_lib.resolve()
MODS = xl_lib.deref(MODS)

judul = [l['t'] for m in MODS for l in m['lessons'] if l['k'] != 'see']
ganda = {t for t in judul if judul.count(t) > 1}
assert not ganda, f'judul ganda: {ganda}'
for m in MODS:
    for l in m['lessons']:
        if l['k'] == 'see':
            continue
        l['b'] = [aman(x) for x in l['b']]
        l['pts'] = [aman(x) for x in l['pts']]
        l['q'] = [[aman(a), [aman(o) for o in b], c, aman(d)] for a, b, c, d in l['q']]
        for x in l.get('so', []):
            x['q'], x['h'] = aman(x['q']), aman(x['h'])
        assert l['q'], f'{l["t"]}: belum ada kuis'
        for t in (l.get('xl') or {}).get('tasks', []):
            t['q'] = aman(t['q'])
            if 'h' in t:
                t['h'] = aman(t['h'])

n = sum(len(m['lessons']) for m in MODS)
misi = sum(len((l.get('xl') or l.get('xlp') or {}).get('tasks', [])) for m in MODS for l in m['lessons'])
out = ('/* ===================== JALUR EXCEL =====================\n'
       '   Dibuat oleh tools/gen/excel.py. Jangan diedit langsung. */\n'
       f'const XL_MODULES={json.dumps(MODS, ensure_ascii=False)};\n')
(root / 'src/js/track-excel.js').write_text(out)
print(f'Excel: {len(MODS)} modul, {n} pelajaran, {misi} misi lab, {len(out):,} byte')

def _tetap(p):
    """Tulis ulang zip dengan cap waktu tetap agar berkas identik setiap kali dibuat (diff git bersih)."""
    import zipfile
    with zipfile.ZipFile(p) as z:
        isi = [(i.filename, z.read(i.filename)) for i in z.infolist()]
    with zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED) as z:
        for n, b in isi:
            if n == 'docProps/core.xml':
                b = re.sub(rb'(<dcterms:modified[^>]*>)[^<]*', rb'\g<1>2026-12-01T00:00:00Z', b)
            z.writestr(zipfile.ZipInfo(n, (2026, 12, 1, 0, 0, 0)), b, zipfile.ZIP_DEFLATED)


try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter
    from datetime import date, datetime
    d = root / 'unduh/excel'
    d.mkdir(parents=True, exist_ok=True)
    for nama, (sheet, rows, fmt) in BERKAS.items():
        wb = Workbook()
        ws = wb.active
        ws.title = sheet
        for r in rows:
            ws.append([date.fromisoformat(v) if isinstance(v, str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', v) else v for v in r])
        for c in ws[1]:
            c.font = Font(bold=True, color='FFFFFF')
            c.fill = PatternFill('solid', fgColor='1E7145')
            c.alignment = Alignment(horizontal='center')
        for i, h in enumerate(rows[0], 1):
            col = get_column_letter(i)
            f = fmt.get(h)
            if f:
                for c in ws[col][1:]:
                    c.number_format = {'rp': '"Rp"#,##0', 'date': 'dd/mm/yyyy', 'pct': '0.0%', 'int': '#,##0'}[f]
            ws.column_dimensions[col].width = max(10, min(28, max(len(str(r[i - 1])) for r in rows) + 2))
        ws.freeze_panes = 'A2'
        t = datetime(2026, 12, 1)
        wb.properties.created = t
        wb.properties.modified = t
        wb.properties.creator = 'Ruang Kode'
        wb.save(d / nama)
        _tetap(d / nama)
    print('unduh/excel:', len(BERKAS), 'berkas')
except ImportError:
    print('openpyxl tidak terpasang: berkas .xlsx tidak dibuat ulang')
