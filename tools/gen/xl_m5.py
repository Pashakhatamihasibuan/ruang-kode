"""Jalur Excel, modul 11: proyek portofolio Excel untuk melamar kerja, beserta berkas data latihan .xlsx
(BERKAS) yang ditulis tools/gen/excel.py ke unduh/excel/. Semua data buatan dan deterministik."""
import random
from datetime import date, timedelta
from xl_lib import L, M, T, lab, ex, tab, penjualan, rekam_pivot, iso, KOTA

PV = rekam_pivot(penjualan())
PVF = {'Tanggal': 'date', 'Omzet': 'rp', 'Laba': 'rp'}
UNDUH = '/unduh/excel/'


def _pelanggan(n=80, seed=5):
    rnd = random.Random(seed)
    depan = ['budi', 'siti', 'ahmad', 'dewi', 'rizky', 'putri', 'agus', 'maya', 'hendra', 'nur', 'yusuf', 'intan', 'fajar', 'lestari', 'andi', 'wulan']
    belakang = ['santoso', 'rahma', 'hidayat', 'lubis', 'pratama', 'siregar', 'wijaya', 'nasution', 'saputra', 'hasibuan', 'putra', 'sari']
    kota = {'Medan': ['Medan', 'medan', 'MEDAN ', 'Kota Medan'], 'Jakarta': ['Jakarta', 'jakarta', 'DKI Jakarta', ' Jakarta'],
            'Bandung': ['Bandung', 'bandung', 'Kota Bandung'], 'Surabaya': ['Surabaya', 'surabaya ', 'SBY'], 'Makassar': ['Makassar', 'makassar']}
    rows = [['ID', 'Nama', 'Kota', 'No HP', 'Email', 'Tanggal daftar', 'Total belanja']]
    seen = []
    for i in range(n):
        if seen and rnd.random() < 0.08:
            r = list(rnd.choice(seen))
            r[0] = f'C{i + 1:03d}'
            rows.append(r)
            continue
        nm = f'{rnd.choice(depan)} {rnd.choice(belakang)}'
        nm = rnd.choice([nm, nm.title(), nm.upper(), '  ' + nm.title(), nm.title() + '  '])
        k = rnd.choice(list(kota))
        hp = f'812{rnd.randrange(10000000, 99999999)}'
        hp = rnd.choice(['0' + hp, '+62 ' + hp[:3] + ' ' + hp[3:7] + ' ' + hp[7:], '0' + hp[:3] + '-' + hp[3:7] + '-' + hp[7:], '62' + hp])
        em = nm.strip().lower().replace(' ', '.') + rnd.choice(['@gmail.com', '@yahoo.co.id', '@mail.com'])
        if rnd.random() < 0.1:
            em = em.replace('@', '')
        if rnd.random() < 0.05:
            em = ''
        tg = date(2025, 1, 1) + timedelta(days=rnd.randrange(700))
        bel = rnd.choice([0, 0, 1]) * 0 + rnd.randrange(50, 4000) * 1000
        r = [f'C{i + 1:03d}', nm, rnd.choice(kota[k]), hp, em, iso(tg), bel]
        seen.append(r)
        rows.append(r)
    return rows


def _karyawan(n=60, seed=9):
    rnd = random.Random(seed)
    div = ['Gudang', 'Sales', 'Keuangan', 'IT', 'Produksi', 'HR']
    rows = [['NIK', 'Divisi', 'Jabatan', 'Tgl masuk', 'Tgl keluar', 'Alasan keluar', 'Gaji pokok', 'Hari hadir (Nov)', 'Skor kinerja']]
    for i in range(n):
        d = rnd.choices(div, [5, 5, 2, 2, 6, 1])[0]
        masuk = date(2018, 1, 1) + timedelta(days=rnd.randrange(2700))
        keluar, alasan = '', ''
        if rnd.random() < 0.22:
            k = masuk + timedelta(days=rnd.randrange(120, 900))
            if k <= date(2026, 11, 30):
                keluar, alasan = iso(k), rnd.choice(['Gaji', 'Karier', 'Pindah kota', 'Lingkungan kerja', 'Studi lanjut'])
        gaji = {'Gudang': 4.8, 'Sales': 5.6, 'Keuangan': 6.9, 'IT': 10.5, 'Produksi': 4.9, 'HR': 6.4}[d]
        rows.append([f'K{i + 1:03d}', d, rnd.choice(['Staf', 'Staf', 'Staf', 'Senior', 'Supervisor']), iso(masuk), keluar, alasan,
                     int(round(gaji * rnd.uniform(0.9, 1.35), 2) * 1000000), rnd.randrange(15, 23), round(rnd.uniform(2.4, 4.9), 1)])
    return rows


KANAL_IKLAN = [('Meta Ads', 0.014, 0.030, 140000), ('Google Search', 0.060, 0.040, 160000), ('TikTok Ads', 0.013, 0.018, 110000), ('Marketplace Ads', 0.023, 0.060, 120000)]


def _kampanye(seed=3):
    rnd = random.Random(seed)
    rows = [['Tanggal', 'Kanal', 'Kampanye', 'Biaya', 'Impresi', 'Klik', 'Order', 'Omzet']]
    tg = date(2026, 7, 6)
    for w in range(26):
        for kn, ctr, cvr, aov in KANAL_IKLAN:
            biaya = rnd.randrange(8, 20) * 100000
            imp = int(biaya / rnd.uniform(9, 16))
            klik = int(imp * ctr * rnd.uniform(0.8, 1.2))
            order = max(1, int(klik * cvr * rnd.uniform(0.7, 1.3)))
            rows.append([iso(tg + timedelta(days=7 * w)), kn, rnd.choice(['Promo Gajian', 'Produk Baru', 'Harbolnas', 'Retargeting']), biaya, imp, klik, order, order * int(aov * rnd.uniform(0.85, 1.15) / 1000) * 1000])
    return rows


KAMP = _kampanye()
KAMPF = {'Tanggal': 'date', 'Biaya': 'rp', 'Omzet': 'rp'}

BERKAS = {
    'penjualan-toko-oleh-oleh-2026.xlsx': ('Penjualan', penjualan(n=600, seed=11, mulai=date(2026, 1, 1), hari=365), {'Tanggal': 'date', 'Harga': 'rp', 'HPP': 'rp', 'Qty': 'int'}),
    'data-pelanggan-kotor.xlsx': ('Pelanggan', _pelanggan(), {'Tanggal daftar': 'date', 'Total belanja': 'rp'}),
    'hr-karyawan-2026.xlsx': ('Karyawan', _karyawan(), {'Tgl masuk': 'date', 'Tgl keluar': 'date', 'Gaji pokok': 'rp'}),
    'kampanye-marketing-2026.xlsx': ('Kampanye', KAMP, {'Tanggal': 'date', 'Biaya': 'rp', 'Omzet': 'rp', 'Impresi': 'int', 'Klik': 'int'}),
}


def unduh(*nama):
    return ' '.join(f'<a href="{UNDUH}{n}" download>{n}</a>' for n in nama)


# ---------- data lab kecil ----------
UMKM = [['Tanggal', 'Produk', 'Qty', 'Omzet', 'Bulan'],
        ['2026-09-02', 'Bolu Pandan', 12, 600000, ''], ['2026-09-09', 'Brownies', 8, 640000, ''], ['2026-09-17', 'Bolu Pandan', 20, 1000000, ''],
        ['2026-09-26', 'Kue Lapis', 5, 450000, ''], ['2026-10-03', 'Brownies', 15, 1200000, ''], ['2026-10-11', 'Bolu Pandan', 18, 900000, ''],
        ['2026-10-19', 'Kue Lapis', 9, 810000, ''], ['2026-10-28', 'Brownies', 11, 880000, ''], ['2026-11-04', 'Bolu Pandan', 25, 1250000, ''],
        ['2026-11-13', 'Kue Lapis', 14, 1260000, ''], ['2026-11-21', 'Brownies', 19, 1520000, ''], ['2026-11-29', 'Bolu Pandan', 22, 1100000, '']]

KOTOR = [['Nama mentah', 'Kota mentah', 'HP mentah', 'Email', 'Nama', 'Kota', 'No HP', 'Email OK?', 'Duplikat?'],
         ['  budi santoso', 'medan', '0812-3456-7801', 'budi.santoso@gmail.com'], ['SITI RAHMA', 'Kota Medan', '+62 812 3456 7802', 'siti.rahmagmail.com'],
         ['Ahmad hidayat ', 'JAKARTA', '0812 3456 7803', 'ahmad.h@mail.com'], ['dewi lubis', ' Bandung', '0812-3456-7804', ''],
         ['Budi Santoso', 'Medan ', '+62 812 3456 7801', 'budi.santoso@gmail.com'], ['rizky pratama', 'kota bandung', '0812 3456 7806', 'rizky.p@yahoo.co.id'],
         ['PUTRI SIREGAR', 'Surabaya', '0812-3456-7807', 'putri.s@mail.com'], ['siti rahma', 'medan', '0812 3456 7802', 'siti.rahma@gmail.com']]

TURN = [['NIK', 'Divisi', 'Tgl masuk', 'Tgl keluar', 'Status', 'Masa kerja (bln)', '', 'Divisi', 'Karyawan', 'Keluar', 'Turnover'],
        ['K01', 'Gudang', '2021-02-01', '', '', '', '', 'Gudang', '', '', ''], ['K02', 'Gudang', '2024-05-13', '2026-03-31', '', '', '', 'Sales', '', '', ''],
        ['K03', 'Sales', '2020-08-03', '', '', '', '', 'IT', '', '', ''], ['K04', 'Sales', '2025-01-06', '2026-06-30', '', ''],
        ['K05', 'Sales', '2025-09-15', '2026-10-31', '', ''], ['K06', 'IT', '2019-11-11', '', '', ''], ['K07', 'Gudang', '2023-03-20', '', '', ''],
        ['K08', 'IT', '2024-07-01', '2026-08-15', '', ''], ['K09', 'Gudang', '2022-10-10', '2026-01-31', '', ''], ['K10', 'Sales', '2018-04-02', '', '', '']]

FUNNEL = [['Kanal', 'Biaya', 'Impresi', 'Klik', 'Order', 'Omzet', 'CTR', 'CVR', 'ROAS', 'Laba setelah iklan']] + [
    [kn, sum(r[3] for r in KAMP[1:] if r[1] == kn), sum(r[4] for r in KAMP[1:] if r[1] == kn), sum(r[5] for r in KAMP[1:] if r[1] == kn),
     sum(r[6] for r in KAMP[1:] if r[1] == kn), sum(r[7] for r in KAMP[1:] if r[1] == kn), '', '', '', ''] for kn, *_ in KANAL_IKLAN]

PROYEKSI = [['Bulan', 'Omzet', 'HPP', 'Biaya tetap', 'Laba', 'Kas kumulatif', '', 'Asumsi', 'Nilai'],
            [1, '', '', '', '', '', '', 'Omzet bulan 1', 40000000], [2, '', '', '', '', '', '', 'Pertumbuhan/bulan', 0.08],
            [3, '', '', '', '', '', '', 'HPP % omzet', 0.58], [4, '', '', '', '', '', '', 'Biaya tetap/bulan', 14500000],
            [5, '', '', '', '', '', '', 'Modal awal', -30000000], [6, '', '', '', '', '', '', '', ''], [7], [8], [9], [10], [11], [12]]


M11 = M('Proyek portofolio Excel untuk melamar kerja', 'Portofolio',
        'Standar portofolio yang dilirik perekrut, tiga proyek mini dan tiga proyek besar dengan data latihan yang bisa diunduh, cara memajang di GitHub, Google Drive, dan LinkedIn, serta menulisnya di CV dan menceritakannya saat wawancara.',
        [
L('Standar portofolio Excel yang dilirik perekrut', [
  'Lowongan admin, staf keuangan, data analyst, business analyst, supply chain, dan HR hampir selalu menulis "mahir Excel". Semua pelamar menulis hal yang sama di CV, jadi <b>portofolio</b> adalah cara membuktikannya. Perekrut atau user biasanya hanya meluangkan 1-3 menit per portofolio, sehingga yang dicari adalah: masalah bisnis yang jelas, data yang dirapikan, analisis yang benar, dashboard yang mudah dibaca, dan kesimpulan yang bisa ditindaklanjuti.',
  'Struktur workbook yang profesional: sheet <b>README</b> (tujuan, pertanyaan bisnis, sumber data, cara memakai, tanggal pembaruan), <b>Data_Mentah</b> (tidak diubah), <b>Data_Bersih</b> (hasil Power Query atau rumus), <b>Analisis</b> (pivot dan rumus), <b>Dashboard</b> (yang dilihat pembaca), dan <b>Temuan</b> (3-5 insight dan rekomendasi). Beri warna tab yang konsisten dan sembunyikan sheet bantu.',
  'Pilih proyek sesuai posisi yang dilamar: <i>keuangan</i> → anggaran vs realisasi, model proyeksi; <i>data analyst</i> → dashboard penjualan, analisis kampanye; <i>HR</i> → turnover dan absensi; <i>supply chain</i> → stok dan reorder point; <i>admin</i> → pembersihan data dan rekap otomatis. Dua sampai tiga proyek yang dalam lebih baik daripada sepuluh yang dangkal.',
  'Modul ini berisi 6 proyek dengan data latihan buatan. Kerjakan di Excel sungguhan, lalu ubah sudut pandangnya agar menjadi milikmu sendiri (pertanyaan berbeda, metrik tambahan, desain sendiri). Jangan memakai data kantor tempatmu bekerja tanpa izin, karena itu melanggar kerahasiaan.'],
  'Struktur workbook portofolio\n  README       → Judul · Pertanyaan bisnis · Sumber data · Cara pakai · Tanggal\n  Data_Mentah  → hasil unduhan, tidak diubah\n  Data_Bersih  → tabel tblData (Power Query / rumus), kolom turunan\n  Analisis     → PivotTable, ringkasan SUMIFS, cek total\n  Dashboard    → KPI, grafik, slicer, satu layar tanpa scroll\n  Temuan       → 3-5 insight + rekomendasi + keterbatasan data\n\nNama file  : 2026-Dashboard-Penjualan-Retail-NamaKamu.xlsx\nLampiran   : PDF 1 halaman dashboard + tautan file + GIF interaksi slicer',
  tb=[tab('Rubrik penilaian portofolio Excel (pakai untuk menilai proyekmu sendiri)', ['Aspek', 'Kurang', 'Baik', 'Sangat baik'], [
      ['Masalah bisnis', 'Tidak disebut', 'Ada judul topik', 'Pertanyaan bisnis spesifik dan pembacanya jelas'],
      ['Data', 'Langsung dipakai', 'Dirapikan manual', 'Pembersihan terdokumentasi (Power Query/rumus), ada cek kualitas'],
      ['Rumus', 'Angka diketik manual', 'SUMIFS/XLOOKUP benar', 'Rumus dinamis, tabel terstruktur, sel cek, tanpa hardcode'],
      ['Analisis', 'Hanya total', 'Perbandingan dan tren', 'Segmentasi, persentase, Top N, penjelasan penyebab'],
      ['Visualisasi', 'Grafik bawaan ramai', 'Grafik tepat jenisnya', 'Dashboard interaktif, rapi, warna konsisten, judul berupa kesimpulan'],
      ['Komunikasi', 'Tidak ada kesimpulan', 'Ada ringkasan', '3-5 insight dengan angka + rekomendasi + keterbatasan'],
      ['Penyajian', 'File saja', 'File + screenshot', 'README, PDF 1 halaman, GIF/video singkat, tautan di CV dan LinkedIn']])],
  pts=['Portofolio membuktikan klaim "mahir Excel".', 'Struktur: README, data mentah, data bersih, analisis, dashboard, temuan.', 'Pilih 2-3 proyek dalam yang sesuai posisi; pakai data buatan atau publik.'],
  q=[['Sheet apa yang menjelaskan tujuan, sumber data, dan cara memakai workbook?', ['README', 'Pivot', 'Data_Mentah'], 0, 'Pembaca membuka README lebih dulu.'],
     ['Data apa yang aman dipakai untuk portofolio?', ['Data buatan atau data publik', 'Data penjualan kantor saat ini', 'Data pelanggan dari teman'], 0, 'Data perusahaan bersifat rahasia.']],
  an='Portofolio itu seperti etalase toko kue: pembeli tidak perlu mencicipi semuanya, cukup melihat dua atau tiga kue terbaik yang ditata rapi dengan label yang jelas.',
  ist=[('Portfolio', 'Kumpulan karya yang membuktikan kemampuan.'), ('Business question', 'Pertanyaan bisnis spesifik yang dijawab analisis.'), ('Insight', 'Temuan bermakna yang didukung angka.'), ('Actionable', 'Bisa langsung ditindaklanjuti.')]),

L('Proyek mini 1: rekap penjualan bulanan UMKM kue', [
  '<b>Kasus:</b> Bu Rina menjual kue rumahan lewat WhatsApp dan mencatat setiap pesanan di buku. Ia ingin tahu omzet per bulan, produk terlaris, dan apakah usahanya tumbuh. Kamu diminta membuat rekap otomatis yang cukup diisi transaksinya saja.',
  '<b>Langkah:</b> (1) Ubah catatan menjadi tabel (Ctrl+T). (2) Tambahkan kolom Bulan dengan <code>MONTH</code>. (3) Buat tabel rekap per bulan dengan SUMIFS, dan pertumbuhan bulan ke bulan. (4) Buat rekap per produk dan cari produk terlaris. (5) Tambahkan grafik kolom omzet bulanan dan tulis 3 kalimat temuan.',
  '<b>Yang ditunjukkan ke perekrut:</b> kemampuan dasar yang rapi (tabel, SUMIFS, persentase, grafik) dan cara berpikir bisnis sederhana. Proyek ini cocok untuk lamaran admin, staf penjualan, dan magang.',
  '<b>Kembangkan sendiri:</b> tambahkan kolom HPP per produk untuk menghitung laba, kolom kanal (WhatsApp, Instagram, titip toko), atau perkiraan bulan depan dengan FORECAST.LINEAR.'],
  ex(UMKM, [('=MONTH(A2)', 'bulan transaksi pertama', None), ('=SUMIFS(D2:D13;E2:E13;9)', 'omzet September (setelah kolom Bulan diisi)', 'rp')], x={'E2': 9, 'E3': 9, 'E4': 9, 'E5': 9}, w=30),
  xl=lab(UMKM, [
    T('Di <code>E2</code>, ambil nomor bulan dari tanggal dengan MONTH. Isi ke bawah sampai E13.', 'E2', '=MONTH(A2)', fill='E2:E13', need=['MONTH']),
    T('Di <code>H2</code>, hitung omzet bulan di <code>G2</code> dengan SUMIFS (kunci rentang data). Isi ke bawah sampai H4.', 'H2', '=SUMIFS($D$2:$D$13;$E$2:$E$13;G2)', fill='H2:H4', need=['SUMIFS'], abs=True),
    T('Di <code>I3</code>, hitung pertumbuhan dibanding bulan sebelumnya. Isi ke bawah sampai I4.', 'I3', '=H3/H2-1', fill='I3:I4'),
    T('Di <code>H7</code>, hitung omzet produk di <code>G7</code> dengan SUMIFS (kunci rentang). Isi ke bawah sampai H9.', 'H7', '=SUMIFS($D$2:$D$13;$B$2:$B$13;G7)', fill='H7:H9', need=['SUMIFS'], abs=True),
    T('Di <code>H11</code>, tampilkan produk terlaris (omzet tertinggi) dengan XLOOKUP dan MAX.', 'H11', '=XLOOKUP(MAX(H7:H9);H7:H9;G7:G9)', need=['MAX'])],
    f={'A': 'date', 'D': 'rp', 'H': 'rp', 'I': 'pct'}, cf={'H11': 'txt'},
    x={'G1': 'Bulan', 'H1': 'Omzet', 'I1': 'Tumbuh', 'G2': 9, 'G3': 10, 'G4': 11, 'G6': 'Produk', 'H6': 'Omzet', 'G7': 'Bolu Pandan', 'G8': 'Brownies', 'G9': 'Kue Lapis', 'G11': 'Terlaris'},
    n='rekap-umkm-kue.xlsx', w={'B': 110, 'G': 110}),
  pts=['Tabel + kolom Bulan + SUMIFS = rekap otomatis.', 'Pertumbuhan MoM dan produk terlaris.', 'Tutup dengan grafik dan 3 kalimat temuan.'],
  q=[['Omzet Oktober 3.790.000 dan November 5.130.000. Pertumbuhan?', ['35,4%', '1,35%', '26,1%'], 0, '5.130.000 ÷ 3.790.000 − 1.'],
     ['Kenapa rentang SUMIFS dikunci dengan $?', ['Agar tidak bergeser saat rumus diisi ke bawah', 'Agar hasilnya bulat', 'Agar bisa dicetak'], 0, 'Kriteria bergeser, rentang data tetap.']],
  an='Rekap otomatis itu seperti celengan bening bersekat: setiap koin yang masuk langsung terlihat di sekat bulannya.'),

L('Proyek mini 2: membersihkan data pelanggan', [
  '<b>Kasus:</b> tim marketing akan mengirim promo lewat WhatsApp dan email, tetapi data pelanggan dari beberapa cabang berantakan: nama huruf besar-kecil campur dengan spasi berlebih, kota ditulis "medan", "Kota Medan", dan "MEDAN ", nomor HP berformat +62, 0812-…, atau dengan spasi, sebagian email tanpa tanda @, dan ada pelanggan tercatat dua kali.',
  '<b>Langkah:</b> (1) Simpan data mentah di sheet terpisah. (2) Buat kolom bersih dengan TRIM, PROPER, SUBSTITUTE. (3) Tandai email yang tidak valid dengan SEARCH("@"). (4) Tandai duplikat dengan COUNTIF berjangkar (<code>$E$2:E2</code>) yang menghitung kemunculan sampai baris itu. (5) Buat ringkasan kualitas data: jumlah baris, duplikat, email tidak valid, HP kosong. (6) Ulangi seluruh langkah dengan Power Query agar bisa di-refresh untuk data bulan depan.',
  '<b>Yang ditunjukkan ke perekrut:</b> ketelitian dan kemampuan menyiapkan data, pekerjaan yang menyita 60-80% waktu analis. Tulis di README berapa baris yang diperbaiki dan aturan yang dipakai.',
  'Berkas lengkap 80 baris untuk latihan: ' + unduh('data-pelanggan-kotor.xlsx') + '.'],
  ex(KOTOR, [('=PROPER(TRIM(A2))', None, None), ('=PROPER(TRIM(SUBSTITUTE(LOWER(B3);"kota ";"")))', None, None), ('=SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(C3;"+62";"0");"-";"");" ";"")', None, None), ('=IF(ISNUMBER(SEARCH("@";D3));"Valid";"Cek")', None, None)], w=56),
  xl=lab(KOTOR, [
    T('Di <code>E2</code>, rapikan nama: hapus spasi berlebih dan jadikan huruf kapital di awal kata. Isi ke bawah sampai E9.', 'E2', '=PROPER(TRIM(A2))', fill='E2:E9', need=['PROPER', 'TRIM']),
    T('Di <code>F2</code>, rapikan kota: huruf kecil semua, hapus kata "kota ", hapus spasi berlebih, lalu PROPER. Isi ke bawah.', 'F2', '=PROPER(TRIM(SUBSTITUTE(LOWER(B2);"kota ";"")))', fill='F2:F9', need=['SUBSTITUTE']),
    T('Di <code>G2</code>, seragamkan nomor HP: ganti "+62" dengan "0", lalu hapus "-" dan spasi. Isi ke bawah.', 'G2', '=SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(C2;"+62";"0");"-";"");" ";"")', fill='G2:G9', need=['SUBSTITUTE']),
    T('Di <code>H2</code>, tulis <code>"Valid"</code> jika email mengandung "@", selain itu <code>"Cek"</code>. Isi ke bawah.', 'H2', '=IF(ISNUMBER(SEARCH("@";D2));"Valid";"Cek")', fill='H2:H9', need=['SEARCH']),
    T('Di <code>I2</code>, tandai <code>"Duplikat"</code> jika nomor HP bersih sudah muncul di baris sebelumnya: COUNTIF dari <code>$G$2:G2</code> lebih dari 1. Isi ke bawah.', 'I2', '=IF(COUNTIF($G$2:G2;G2)>1;"Duplikat";"")', fill='I2:I9', need=['COUNTIF'], h='Jangkar $G$2 tetap, ujung G2 ikut turun: rentangnya memanjang sampai baris itu.'),
    T('Di <code>L2</code>, hitung jumlah baris duplikat. Di Excel, langkah berikutnya adalah memfilter dan menghapusnya (atau Remove Duplicates di Power Query).', 'L2', '=COUNTIF(I2:I9;"Duplikat")', need=['COUNTIF'])],
    x={'K2': 'Duplikat', 'K3': 'Email cek'}, n='bersihkan-pelanggan.xlsx', w={'A': 120, 'B': 100, 'C': 130, 'D': 170, 'E': 120, 'G': 120}),
  pts=['Kolom bersih dengan TRIM, PROPER, LOWER, SUBSTITUTE; data mentah tidak diubah.', 'Validasi email dengan SEARCH("@"); duplikat dengan COUNTIF($G$2:G2;G2).', 'Dokumentasikan aturan dan jumlah perbaikan; ulangi di Power Query.'],
  q=[['Rentang COUNTIF($G$2:G2;G2) saat diisi ke baris 5 menjadi?', ['$G$2:G5', '$G$5:G5', 'G2:G2'], 0, 'Ujung relatif ikut turun.'],
     ['Duplikat sebaiknya dicek berdasarkan?', ['Kunci yang stabil seperti nomor HP atau email yang sudah dibersihkan', 'Nama mentah', 'Nomor baris'], 0, 'Nama mentah berbeda tulisan walau orangnya sama.']],
  an='Membersihkan data itu seperti mencuci sayur sebelum dimasak: tidak terlihat di piring, tetapi menentukan apakah masakannya layak disajikan.'),

L('Proyek mini 3: turnover karyawan per divisi', [
  '<b>Kasus:</b> manajer HR melihat banyak karyawan baru di divisi Sales yang keluar. Ia meminta laporan: status setiap karyawan, masa kerja, jumlah yang keluar, dan <b>turnover rate</b> per divisi tahun 2026.',
  '<b>Langkah:</b> (1) Kolom Status dengan IF (Tgl keluar kosong → Aktif). (2) Masa kerja dalam bulan dengan DATEDIF sampai tanggal keluar atau tanggal laporan. (3) Rekap per divisi dengan COUNTIF dan COUNTIFS. (4) Turnover = keluar ÷ jumlah karyawan divisi (versi sederhana; versi resmi memakai rata-rata jumlah karyawan dalam periode). (5) Dengan berkas lengkap 60 karyawan, buat PivotTable alasan keluar dan rata-rata skor kinerja per divisi.',
  '<b>Yang ditunjukkan ke perekrut:</b> logika tanggal, COUNTIFS bertingkat, dan kemampuan mengubah data HR menjadi rekomendasi (misalnya program onboarding untuk Sales). Cocok untuk posisi HR generalist, HR analyst, dan people analytics.',
  'Berkas lengkap: ' + unduh('hr-karyawan-2026.xlsx') + ' (data buatan, tidak ada data pribadi asli).'],
  None,
  xl=lab(TURN, [
    T('Di <code>E2</code>, tulis <code>"Aktif"</code> jika Tgl keluar kosong, selain itu <code>"Keluar"</code>. Isi ke bawah sampai E11.', 'E2', '=IF(D2="";"Aktif";"Keluar")', fill='E2:E11'),
    T('Di <code>F2</code>, hitung masa kerja dalam bulan: dari Tgl masuk sampai Tgl keluar, atau sampai tanggal laporan <code>N1</code> jika masih aktif. Kunci N1, isi ke bawah.', 'F2', '=DATEDIF(C2;IF(D2="";$N$1;D2);"M")', fill='F2:F11', need=['DATEDIF'], abs=True),
    T('Di <code>I2</code>, hitung jumlah karyawan divisi di H2 dengan COUNTIF (kunci rentang). Isi ke bawah sampai I4.', 'I2', '=COUNTIF($B$2:$B$11;H2)', fill='I2:I4', need=['COUNTIF'], abs=True),
    T('Di <code>J2</code>, hitung yang keluar di divisi itu dengan COUNTIFS (Divisi = H2, Status = "Keluar"). Isi ke bawah.', 'J2', '=COUNTIFS($B$2:$B$11;H2;$E$2:$E$11;"Keluar")', fill='J2:J4', need=['COUNTIFS'], abs=True),
    T('Di <code>K2</code>, hitung turnover = keluar ÷ karyawan. Isi ke bawah.', 'K2', '=J2/I2', fill='K2:K4'),
    T('Di <code>N3</code>, hitung rata-rata masa kerja (bulan) karyawan yang keluar dengan AVERAGEIF.', 'N3', '=AVERAGEIF(E2:E11;"Keluar";F2:F11)', need=['AVERAGEIF'])],
    f={'C': 'date', 'D': 'date', 'K': 'pct'}, cf={'N1': 'date', 'N3': 'dec2'}, x={'M1': 'Tanggal laporan', 'N1': '2026-12-31', 'M3': 'Rata masa kerja keluar'}, n='turnover-hr.xlsx', w={'M': 150}),
  pts=['Status dengan IF tanggal kosong; masa kerja dengan DATEDIF + IF.', 'COUNTIF untuk jumlah, COUNTIFS untuk jumlah bersyarat ganda.', 'Turnover = keluar ÷ karyawan; lanjutkan dengan pivot alasan keluar.'],
  q=[['Sales punya 4 karyawan, 2 keluar. Turnover?', ['50%', '2%', '200%'], 0, '2 ÷ 4.'],
     ['Rumus masa kerja untuk karyawan yang masih aktif memakai tanggal akhir?', ['Tanggal laporan', 'Tanggal masuk', 'Tanggal lahir'], 0, 'IF(D2="";$N$1;D2).']],
  an='Turnover itu seperti menghitung penumpang yang turun dari setiap gerbong kereta: gerbong dengan penumpang turun terbanyak perlu diperiksa kenyamanannya.'),

L('Proyek besar 1: dashboard penjualan retail interaktif', [
  '<b>Kasus:</b> direktur jaringan toko oleh-oleh di lima kota ingin satu halaman untuk rapat bulanan: berapa omzet dan laba, bagaimana trennya, produk dan kota mana yang mendorong pertumbuhan, dan kanal mana yang perlu diperkuat. Data: 600 transaksi tahun 2026, ' + unduh('penjualan-toko-oleh-oleh-2026.xlsx') + '.',
  '<b>Langkah:</b> (1) Power Query: impor, cek tipe, tambah kolom Omzet = Qty × Harga dan Laba = Qty × (Harga − HPP), muat ke tabel <code>tblJual</code>. (2) Sheet Analisis: pivot omzet per bulan, per produk (Top 5), per kota, per kanal, dan margin per kategori. (3) Sheet Dashboard: 4-5 kartu KPI dengan GETPIVOTDATA, PivotChart, slicer Kota/Kategori/Kanal, timeline Tanggal, semua terhubung lewat Report Connections. (4) Sheet Temuan.',
  '<b>Contoh temuan</b> dari berkas 600 transaksi (periksa sendiri dengan pivotmu): "Minuman menyumbang 44% omzet sekaligus margin tertinggi (±41%) → jaga stok kopi dan teh tetap aman"; "Sembako menyumbang 23% omzet tetapi marginnya hanya ±23% → tinjau harga beli atau jadikan produk pancingan"; "Omzet kanal WhatsApp naik ±31% dari semester 1 ke semester 2, tercepat dibanding Toko dan Marketplace → buat katalog dan pesan siaran rutin".',
  'Dashboard di bawah adalah contoh hasil dengan sampel 120 transaksi. Coba slicer dan tema warnanya, lalu buat versimu sendiri dengan desain dan pertanyaan yang berbeda. Video layar 20 detik saat mengklik slicer sangat efektif di LinkedIn.'],
  'Kartu KPI di sheet Dashboard\n  Omzet        =GETPIVOTDATA("Omzet";Analisis!$A$3)\n  Laba kotor   =GETPIVOTDATA("Laba";Analisis!$A$3)\n  Margin       =B5/B4\n  Transaksi    =GETPIVOTDATA("No Faktur";Analisis!$E$3)\n  Kalimat      ="Omzet "&TEXT(B4/1000000;"#.##0")&" jt, margin "&TEXT(B6;"0,0%")\n\nTemuan (sheet Temuan)\n  1. [angka] → [arti bisnis] → [rekomendasi]\n  2. …\n  Keterbatasan: data buatan, tanpa biaya operasional per toko',
  xld=dict(k='Contoh hasil proyek', n='Toko Oleh-oleh Nusantara · Dashboard Penjualan 2026', d=PV, f=PVF, sl=['Kota', 'Kategori', 'Kanal'],
           kpi=[dict(t='Omzet', v='Omzet', f='rp'), dict(t='Laba kotor', v='Laba', f='rp'), dict(t='Margin', ratio=['Laba', 'Omzet'], f='pct'), dict(t='Transaksi', f='int'), dict(t='Nilai per transaksi', v='Omzet', agg='avg', f='rp')],
           ch=[dict(t='Tren omzet bulanan', type='line', r='Tanggal', grp='m', v='Omzet', wide=True), dict(t='Top 5 produk', type='bar', r='Produk', v='Omzet', sort='desc', top=5, hi=True),
               dict(t='Laba per kategori', type='col', r='Kategori', v='Laba', sort='desc'), dict(t='Bauran kanal', type='pie', r='Kanal', v='Omzet')]),
  pts=['Pertanyaan direktur → KPI → grafik → slicer → temuan.', 'Power Query + tblJual + pivot + GETPIVOTDATA + Report Connections.', 'Temuan berbentuk angka → arti → rekomendasi; sebutkan keterbatasan data.'],
  q=[['Urutan temuan yang baik?', ['Angka → arti bisnis → rekomendasi', 'Rekomendasi tanpa angka', 'Hanya grafik'], 0, 'Pembaca butuh bukti dan tindakan.'],
     ['Agar satu slicer menyaring semua pivot dashboard?', ['Report Connections', 'Freeze Panes', 'Protect Sheet'], 0, 'Hubungkan slicer ke semua pivot.']],
  an='Dashboard proyek besar itu seperti kokpit pesawat: banyak data di belakangnya, tetapi pilot hanya melihat instrumen yang ia perlukan untuk terbang aman.'),

L('Proyek besar 2: analisis kampanye marketing dan funnel', [
  '<b>Kasus:</b> brand camilan menghabiskan anggaran iklan di empat kanal selama 26 minggu (Juli-Desember 2026). Manajer marketing bertanya: kanal mana yang paling efisien, berapa laba setelah iklan jika margin kotor 40%, dan bagaimana membagi anggaran semester depan. Data mingguan: ' + unduh('kampanye-marketing-2026.xlsx') + '.',
  '<b>Langkah:</b> (1) Rekap per kanal dengan SUMIFS (atau pivot) untuk biaya, impresi, klik, order, omzet. (2) Hitung CTR, CVR, CPA, ROAS, dan laba setelah iklan = omzet × margin − biaya. (3) Bandingkan dengan ROAS impas = 1 ÷ margin. (4) Grafik funnel (batang mendatar impresi → klik → order) dan tren ROAS mingguan per kanal. (5) Rekomendasi realokasi anggaran, misalnya pindahkan 20% anggaran dari kanal dengan laba negatif ke kanal dengan ROAS tertinggi, dan hitung dampak perkiraannya.',
  '<b>Yang ditunjukkan ke perekrut:</b> pemahaman metrik digital marketing dan keberanian memberi rekomendasi berbasis angka. Cocok untuk digital marketing analyst, e-commerce analyst, dan growth.',
  'Lab berisi rekap 26 minggu per kanal dari berkas yang sama. Dashboard di bawahnya memakai data mingguan lengkap.'],
  None,
  xl=lab(FUNNEL, [
    T('Di <code>G2</code>, hitung CTR = klik ÷ impresi. Isi ke bawah sampai G5.', 'G2', '=D2/C2', fill='G2:G5'),
    T('Di <code>H2</code>, hitung CVR = order ÷ klik. Isi ke bawah.', 'H2', '=E2/D2', fill='H2:H5'),
    T('Di <code>I2</code>, hitung ROAS = omzet ÷ biaya. Isi ke bawah.', 'I2', '=F2/B2', fill='I2:I5'),
    T('Di <code>J2</code>, hitung laba setelah iklan = omzet × margin (<code>M1</code>, kunci) − biaya. Isi ke bawah.', 'J2', '=F2*$M$1-B2', fill='J2:J5', abs=True),
    T('Di <code>M2</code>, hitung ROAS impas = 1 ÷ margin.', 'M2', '=1/M1'),
    T('Di <code>M3</code>, hitung jumlah kanal yang ROAS-nya di bawah ROAS impas.', 'M3', '=COUNTIF(I2:I5;"<"&M2)', need=['COUNTIF'], h='Kriteria gabungan operator dan sel: "<"&M2.')],
    f={'B': 'rp', 'C': 'int', 'D': 'int', 'F': 'rp', 'G': 'pct2', 'H': 'pct2', 'I': 'dec2', 'J': 'rp'}, cf={'M1': 'pct', 'M2': 'dec2', 'M3': 'int'}, x={'L1': 'Margin kotor', 'M1': 0.4, 'L2': 'ROAS impas', 'L3': 'Kanal rugi'}, n='funnel-kampanye.xlsx', w={'A': 120, 'L': 100}),
  pts=['Rekap per kanal → CTR, CVR, CPA, ROAS.', 'Laba setelah iklan = omzet × margin − biaya; ROAS impas = 1 ÷ margin.', 'Rekomendasi realokasi anggaran dengan dampak perkiraan.'],
  q=[['Margin kotor 40%. ROAS impas?', ['2,5', '0,4', '4'], 0, '1 ÷ 0,4.'],
     ['Kanal dengan ROAS 2,1 saat margin 40% berarti?', ['Merugi setelah biaya iklan', 'Untung besar', 'Impas tepat'], 0, '2,1 < 2,5.']],
  an='Mengevaluasi kanal iklan itu seperti memilih kolam pancing: bukan kolam yang paling ramai, tetapi yang paling banyak ikan per umpan.'),

L('Proyek besar 2 lanjutan: dashboard kinerja iklan mingguan', [
  'Lanjutan proyek kampanye: ubah analisis menjadi dashboard yang bisa dipakai manajer marketing setiap minggu. Pakai slicer Kanal dan Kampanye, kartu KPI biaya, omzet, ROAS, dan CVR, serta grafik tren mingguan.',
  'KPI rasio seperti ROAS dan CVR harus dihitung dari <b>total</b> (total omzet ÷ total biaya), bukan rata-rata rasio per baris. Di PivotTable gunakan calculated field atau measure DAX <code>ROAS := DIVIDE(SUM(tblIklan[Omzet]); SUM(tblIklan[Biaya]))</code>.',
  'Tulis satu kalimat kesimpulan di atas dashboard yang berubah mengikuti slicer: <code>="ROAS "&amp;TEXT(B5;"0,00")&amp;IF(B5&gt;=2,5;" · di atas impas";" · di bawah impas")</code>.'],
  None,
  xld=dict(k='Contoh dashboard marketing', n='Kinerja Iklan Juli-Desember 2026', d=KAMP, f=KAMPF, sl=['Kanal', 'Kampanye'],
           kpi=[dict(t='Biaya iklan', v='Biaya', f='rp'), dict(t='Omzet', v='Omzet', f='rp'), dict(t='ROAS', ratio=['Omzet', 'Biaya'], f='dec2', s='omzet ÷ biaya'), dict(t='CVR', ratio=['Order', 'Klik'], f='pct2', s='order ÷ klik'), dict(t='Order', v='Order', f='int')],
           ch=[dict(t='Omzet per bulan', type='col', r='Tanggal', grp='m', v='Omzet', wide=True), dict(t='Order per kanal', type='bar', r='Kanal', v='Order', sort='desc', hi=True), dict(t='Porsi biaya per kanal', type='pie', r='Kanal', v='Biaya'), dict(t='Omzet per kampanye', type='bar', r='Kampanye', v='Omzet', sort='desc')]),
  pts=['Slicer kanal dan kampanye; KPI biaya, omzet, ROAS, CVR.', 'Rasio dari total, bukan rata-rata rasio.', 'Kalimat kesimpulan dinamis dengan TEXT dan IF.'],
  q=[['ROAS untuk dashboard dihitung dengan?', ['Total omzet ÷ total biaya', 'Rata-rata kolom ROAS', 'Maksimum ROAS'], 0, 'Rasio dari total.'],
     ['Kalimat kesimpulan yang berubah mengikuti slicer dibuat dengan?', ['Rumus teks yang merujuk sel KPI', 'Text box yang diketik manual', 'Komentar sel'], 0, 'Gabungkan teks dan TEXT(…).']],
  an='Dashboard mingguan itu seperti timbangan badan di kamar mandi: dilihat sebentar setiap minggu, cukup untuk tahu apakah perlu mengubah kebiasaan.'),

L('Proyek besar 3: model proyeksi keuangan usaha 12 bulan', [
  '<b>Kasus:</b> temanmu akan membuka kedai kopi dan butuh proyeksi 12 bulan untuk diajukan ke investor atau bank: omzet, HPP, biaya tetap, laba bulanan, kas kumulatif, dan kapan modal awal kembali (payback). Investor pasti bertanya "bagaimana jika pertumbuhannya hanya setengah?".',
  '<b>Langkah:</b> (1) Sheet Asumsi berisi semua input berwarna (omzet awal, pertumbuhan, HPP %, biaya tetap, modal awal). (2) Sheet Proyeksi: setiap baris satu bulan, semua sel rumus yang merujuk asumsi terkunci. (3) Kas kumulatif dimulai dari modal awal (negatif). (4) Bulan payback = bulan pertama kas kumulatif positif. (5) Skenario pesimis/normal/optimis dengan Scenario Manager atau Data Table, dan grafik garis kas kumulatif.',
  '<b>Yang ditunjukkan ke perekrut:</b> pemodelan keuangan yang transparan, konsep yang dipakai di FP&amp;A, perbankan, konsultan, dan startup. Tambahkan sheet <i>Sensitivitas</i>: tabel laba bulan 12 untuk berbagai pertumbuhan dan HPP %.',
  'Di lab, ubah asumsi pertumbuhan di I3 dari 8% menjadi 4% setelah semua misi selesai, dan lihat bulan payback bergeser.'],
  None,
  xl=lab(PROYEKSI, [
    T('Di <code>B2</code>, omzet bulan 1 = asumsi di I2 (kunci).', 'B2', '=$I$2', abs=True),
    T('Di <code>B3</code>, omzet = bulan sebelumnya × (1 + pertumbuhan I3 terkunci). Isi ke bawah sampai B13.', 'B3', '=B2*(1+$I$3)', fill='B3:B13', abs=True),
    T('Di <code>C2</code>, HPP = omzet × HPP % (I4 terkunci). Isi ke bawah sampai C13.', 'C2', '=B2*$I$4', fill='C2:C13', abs=True),
    T('Di <code>D2</code>, biaya tetap = I5 terkunci. Isi ke bawah sampai D13.', 'D2', '=$I$5', fill='D2:D13', abs=True),
    T('Di <code>E2</code>, laba = omzet − HPP − biaya tetap. Isi ke bawah sampai E13.', 'E2', '=B2-C2-D2', fill='E2:E13'),
    T('Di <code>F2</code>, kas kumulatif bulan 1 = modal awal (I6, negatif) + laba bulan 1.', 'F2', '=$I$6+E2', abs=True),
    T('Di <code>F3</code>, kas kumulatif = kas bulan sebelumnya + laba bulan ini. Isi ke bawah sampai F13.', 'F3', '=F2+E3', fill='F3:F13'),
    T('Di <code>I8</code>, hitung bulan payback = jumlah bulan dengan kas kumulatif negatif + 1.', 'I8', '=COUNTIF(F2:F13;"<0")+1', need=['COUNTIF'])],
    f={'B': 'rp', 'C': 'rp', 'D': 'rp', 'E': 'rp', 'F': 'rp', 'I': 'rp'}, cf={'I3': 'pct', 'I4': 'pct', 'I8': 'int'}, x={'H8': 'Bulan payback'}, n='proyeksi-kedai-kopi.xlsx', w={'H': 140}),
  pts=['Asumsi terpisah dan terkunci; semua sel proyeksi berupa rumus.', 'Kas kumulatif mulai dari modal awal; payback = bulan pertama kas positif.', 'Skenario dan sensitivitas menjawab "bagaimana jika".'],
  q=[['Kenapa modal awal ditulis negatif di kas kumulatif?', ['Uang keluar di awal yang harus ditutup laba', 'Agar grafik bagus', 'Excel tidak menerima angka positif'], 0, 'Payback terjadi saat kas kumulatif kembali positif.'],
     ['Investor bertanya "bagaimana jika pertumbuhan hanya 4%?". Fitur yang tepat?', ['Scenario Manager atau Data Table', 'Remove Duplicates', 'Text to Columns'], 0, 'What-if analysis.']],
  an='Model proyeksi itu seperti peta perjalanan dengan beberapa rute: kamu tidak tahu pasti kemacetan di depan, tetapi tahu kapan kira-kira sampai di setiap rute.',
  ist=[('Payback period', 'Waktu sampai modal awal kembali.'), ('Assumption sheet', 'Sheet berisi semua input model.'), ('Sensitivity table', 'Tabel hasil untuk berbagai nilai input.'), ('Run rate', 'Proyeksi tahunan dari kinerja bulan terakhir.')]),

L('Menyajikan portofolio Excel: GitHub, Drive, LinkedIn, CV, dan wawancara', [
  '<b>Tempat memajang:</b> (1) <b>Google Drive/OneDrive</b> dengan akses "siapa saja yang punya tautan dapat melihat", simpan .xlsx dan PDF dashboard; (2) <b>GitHub</b> satu repositori per proyek berisi file .xlsx, folder <code>gambar/</code>, dan README berisi tangkapan layar; (3) <b>LinkedIn</b> bagian Featured dengan gambar dashboard dan tautan, plus satu posting yang menceritakan prosesnya; (4) halaman portofolio pribadi jika ada.',
  '<b>README proyek</b> yang baik memuat: judul dan satu kalimat ringkasan, pertanyaan bisnis, data (sumber, jumlah baris, periode), langkah (bersihkan → analisis → visualisasi), fitur Excel yang dipakai (Power Query, PivotTable, XLOOKUP, slicer), 3 temuan dengan angka, tangkapan layar dashboard, dan cara membuka file.',
  '<b>Di CV</b>, tulis proyek dengan pola <i>kata kerja + apa + alat + hasil terukur</i>: "Membangun dashboard penjualan interaktif (Power Query, PivotTable, slicer) dari 600 transaksi; menemukan kategori dengan margin tertinggi dan mengusulkan realokasi rak." Tulis nama fitur Excel secara eksplisit karena sistem ATS mencocokkan kata kunci dari lowongan.',
  '<b>Saat wawancara dan tes:</b> siapkan cerita STAR (Situation, Task, Action, Result) 2 menit untuk setiap proyek, dan berlatih tes Excel yang umum: VLOOKUP/XLOOKUP, SUMIFS, PivotTable, IF bertingkat, membersihkan data, dan membuat grafik dalam 30-60 menit. Jelaskan alasan setiap pilihan, bukan hanya langkah klik.'],
  '# Dashboard Penjualan Toko Oleh-oleh 2026\nRingkasan: dashboard interaktif untuk rapat bulanan direksi.\n\n## Pertanyaan bisnis\n1. Bagaimana tren omzet dan laba per bulan?\n2. Produk, kota, dan kanal mana pendorong pertumbuhan?\n\n## Data\n600 transaksi (data latihan), Jan-Des 2026, 9 kolom.\n\n## Proses\nPower Query (tipe data, kolom Omzet & Laba) → PivotTable → PivotChart → slicer + timeline.\n\n## Temuan\n1. …  2. …  3. …\n\n![Dashboard](gambar/dashboard.png)\n\nCV:\n• Membangun dashboard penjualan interaktif di Excel (Power Query, PivotTable, XLOOKUP, slicer)\n  dari 600 transaksi; menyusun 3 rekomendasi yang dipresentasikan dalam 1 halaman.',
  so=[('Tulis satu bullet CV untuk proyek turnover karyawan.', 'Kata kerja + apa + alat + hasil terukur, dengan nama fitur Excel.', 'Menganalisis turnover 60 karyawan per divisi di Excel (DATEDIF, COUNTIFS, PivotTable);\nmenemukan turnover Sales tertinggi dan mengusulkan program onboarding 90 hari.')],
  tb=[tab('Checklist sebelum mengirim lamaran', ['Bagian', 'Sudah?'], [
      ['File dibuka di laptop lain tanpa error, tanpa tautan eksternal rusak', '☐'], ['Sheet README dan Temuan ada', '☐'],
      ['PDF 1 halaman dashboard', '☐'], ['Tautan Drive/GitHub bisa dibuka tanpa login', '☐'],
      ['Bullet proyek di CV memuat nama fitur Excel dan hasil', '☐'], ['Featured LinkedIn berisi gambar dashboard', '☐'],
      ['Cerita STAR 2 menit untuk setiap proyek', '☐']])],
  pts=['Pajang di Drive/GitHub/LinkedIn dengan README dan tangkapan layar.', 'Bullet CV: kata kerja + apa + alat + hasil; nama fitur Excel eksplisit.', 'Siapkan STAR dan latihan tes Excel 30-60 menit.'],
  q=[['Kenapa nama fitur Excel (PivotTable, Power Query) ditulis eksplisit di CV?', ['Agar cocok dengan kata kunci ATS dan lowongan', 'Agar CV lebih panjang', 'Karena wajib'], 0, 'ATS mencocokkan kata kunci.'],
     ['Akses tautan Google Drive portofolio yang tepat?', ['Siapa saja yang punya tautan dapat melihat', 'Hanya saya', 'Siapa saja dapat mengedit'], 0, 'Perekrut bisa membuka tanpa meminta akses, tetapi tidak bisa mengubah.']],
  an='Menyajikan portofolio itu seperti menata rumah sebelum tamu datang: isinya sama, tetapi pintu yang terbuka, lampu yang menyala, dan papan petunjuk membuat tamu betah.'),
{'k': 'see', 'ref': 'proj:Profil GitHub dan LinkedIn yang meyakinkan'},
{'k': 'see', 'ref': 'proj:Menulis proyek di CV (lolos ATS)'},
{'k': 'see', 'ref': 'proj:Menceritakan proyek saat wawancara (STAR)'},
{'k': 'see', 'ref': 'proj:Take-home test dan live coding'},
        ])
