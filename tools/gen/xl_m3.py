"""Jalur Excel, modul 6-8: analisis data dengan rumus, PivotTable, visualisasi dan dashboard."""
from xl_lib import L, M, T, lab, ex, tab, penjualan, rekam_pivot

PV = rekam_pivot(penjualan())          # 120 transaksi Jan-Jun 2026 untuk lab PivotTable
PVF = {'Tanggal': 'date', 'Omzet': 'rp', 'Laba': 'rp'}

GAJI = [['Karyawan', 'Divisi', 'Gaji (juta)'],
        ['A01', 'Gudang', 5.2], ['A02', 'Gudang', 5.5], ['A03', 'Gudang', 4.9], ['A04', 'Sales', 6.8], ['A05', 'Sales', 7.4], ['A06', 'Sales', 6.1],
        ['A07', 'Keuangan', 8.3], ['A08', 'Keuangan', 7.9], ['A09', 'IT', 11.5], ['A10', 'IT', 12.8], ['A11', 'Direksi', 45], ['A12', 'Gudang', 5.0]]

TOKO = [['Toko', 'Kota', 'Omzet', 'Peringkat', 'Top 3?'],
        ['Toko Pusat', 'Medan', 412000000, '', ''], ['Ringroad', 'Medan', 268000000, '', ''], ['Kemang', 'Jakarta', 389000000, '', ''], ['Cikini', 'Jakarta', 301000000, '', ''],
        ['Dago', 'Bandung', 244000000, '', ''], ['Buah Batu', 'Bandung', 198000000, '', ''], ['Darmo', 'Surabaya', 276000000, '', ''], ['Panakkukang', 'Makassar', 152000000, '', '']]

BULAN = [['Bulan', 'Iklan (juta)', 'Omzet (juta)', 'Pertumbuhan'],
         ['2026-01-01', 12, 310], ['2026-02-01', 10, 296], ['2026-03-01', 15, 352], ['2026-04-01', 18, 371], ['2026-05-01', 14, 340], ['2026-06-01', 20, 402],
         ['2026-07-01', 22, 418], ['2026-08-01', 19, 395], ['2026-09-01', 25, 446], ['2026-10-01', 27, 470], ['2026-11-01', 30, 501], ['2026-12-01', 34, '']]

M6 = M('Analisis data dengan rumus', 'Lanjutan',
       'Statistik deskriptif, peringkat dan Top N, array dinamis (UNIQUE, SORT, FILTER), ringkasan otomatis, tren dan prediksi, serta what-if analysis.',
       [
L('Statistik deskriptif: MEDIAN, STDEV, QUARTILE, dan PERCENTILE', [
  'Rata-rata saja bisa menyesatkan. Di data gaji contoh, satu gaji direksi 45 juta membuat rata-rata melonjak jauh di atas gaji kebanyakan karyawan. <code>MEDIAN</code> memberi nilai tengah setelah data diurutkan dan tidak terpengaruh nilai ekstrem, karena itu BPS dan laporan gaji memakai median.',
  '<code>STDEV.S</code> (simpangan baku sampel) mengukur seberapa menyebar data dari rata-ratanya. <code>QUARTILE.INC(rentang; 1)</code> dan <code>QUARTILE.INC(rentang; 3)</code> memberi kuartil bawah (Q1) dan atas (Q3); selisihnya disebut <b>IQR</b>. <code>PERCENTILE.INC(rentang; 0,9)</code> memberi nilai yang dilampaui hanya oleh 10% data.',
  'Aturan praktis mendeteksi <b>pencilan</b> (outlier): nilai di atas Q3 + 1,5 × IQR atau di bawah Q1 − 1,5 × IQR. Pencilan bukan selalu salah data; bisa jadi transaksi grosir yang memang besar. Tugas analis adalah memeriksa dan menjelaskannya, bukan langsung menghapusnya.',
  'Untuk ringkasan cepat tanpa rumus, aktifkan <b>Analysis ToolPak</b> (File &gt; Options &gt; Add-ins), lalu Data &gt; Data Analysis &gt; Descriptive Statistics.'],
  ex(GAJI, [('=AVERAGE(C2:C13)', 'tertarik gaji direksi', 'dec2'), ('=MEDIAN(C2:C13)', 'lebih mewakili', 'dec2'), ('=STDEV.S(C2:C13)', None, 'dec2'), ('=QUARTILE.INC(C2:C13;1)', 'Q1', 'dec2'), ('=QUARTILE.INC(C2:C13;3)', 'Q3', 'dec2'), ('=PERCENTILE.INC(C2:C13;0.9)', 'persentil 90', 'dec2')], w=34),
  xl=lab(GAJI, [
    T('Di <code>F2</code>, hitung rata-rata gaji.', 'F2', '=AVERAGE(C2:C13)', need=['AVERAGE']),
    T('Di <code>F3</code>, hitung median gaji. Bandingkan dengan rata-ratanya.', 'F3', '=MEDIAN(C2:C13)', need=['MEDIAN']),
    T('Di <code>F4</code> dan seterusnya mulai dari F4: kuartil 1 dengan QUARTILE.INC.', 'F4', '=QUARTILE.INC(C2:C13;1)', need=['QUARTILE.INC']),
    T('Di <code>F5</code>, kuartil 3.', 'F5', '=QUARTILE.INC(C2:C13;3)', need=['QUARTILE.INC']),
    T('Di <code>F6</code>, hitung batas atas pencilan = Q3 + 1,5 × (Q3 − Q1).', 'F6', '=F5+1.5*(F5-F4)'),
    T('Di <code>D2</code>, tandai <code>"Pencilan"</code> jika gaji di atas batas F6, selain itu kosong. Kunci F6, isi ke bawah sampai D13.', 'D2', '=IF(C2>$F$6;"Pencilan";"")', fill='D2:D13', abs=True)],
    f={'F': 'dec2'}, x={'D1': 'Cek', 'E1': 'Ukuran', 'F1': 'Nilai', 'E2': 'Rata-rata', 'E3': 'Median', 'E4': 'Q1', 'E5': 'Q3', 'E6': 'Batas atas'}, n='sebaran-gaji.xlsx'),
  pts=['Median tahan terhadap nilai ekstrem; rata-rata tidak.', 'STDEV.S untuk sebaran; QUARTILE dan PERCENTILE untuk posisi.', 'Pencilan: di luar Q1 − 1,5×IQR atau Q3 + 1,5×IQR; periksa, jangan langsung hapus.'],
  q=[['Data gaji punya satu nilai sangat tinggi. Ukuran pusat yang lebih mewakili?', ['Median', 'Rata-rata', 'Maksimum'], 0, 'Median tidak terpengaruh nilai ekstrem.'],
     ['PERCENTILE.INC(x;0,9) artinya?', ['Nilai yang hanya dilampaui 10% data', 'Rata-rata 90% data', '90% dari nilai maksimum'], 0, 'Persentil ke-90.']],
  an='Rata-rata gaji di satu ruangan langsung melonjak saat direktur masuk, padahal gaji karyawan lain tidak berubah; median tetap jujur.',
  v3='group',
  ist=[('Outlier', 'Nilai yang jauh berbeda dari kebanyakan data.'), ('IQR', 'Interquartile range: Q3 − Q1, rentang 50% data di tengah.'), ('Descriptive statistics', 'Ringkasan data: pusat, sebaran, dan bentuk distribusi.')]),

L('Peringkat dan Top N: RANK.EQ, LARGE, dan SMALL', [
  '<code>RANK.EQ(nilai; rentang; [urutan])</code> memberi peringkat: 0 atau kosong berarti terbesar = 1 (untuk omzet), 1 berarti terkecil = 1 (untuk waktu tunggu atau biaya). Kunci rentangnya dengan $ agar peringkat dihitung terhadap seluruh data.',
  '<code>LARGE(rentang; k)</code> memberi nilai terbesar ke-k dan <code>SMALL(rentang; k)</code> terkecil ke-k. Gabungkan dengan INDEX+MATCH atau XLOOKUP untuk mengambil namanya: toko dengan omzet tertinggi kedua adalah <code>=XLOOKUP(LARGE(C2:C9;2);C2:C9;A2:A9)</code>.',
  'Di Excel 365, daftar Top N lengkap bisa dibuat sekali jadi dengan <code>=TAKE(SORT(A2:C9;3;-1);3)</code>: urutkan berdasarkan kolom ke-3 menurun, ambil 3 baris teratas. Hasilnya tumpah ke sel di bawah dan kanan.'],
  ex(TOKO, [('=RANK.EQ(C2;$C$2:$C$9)', 'Toko Pusat', None), ('=LARGE(C2:C9;2)', 'omzet tertinggi kedua', 'rp'), ('=XLOOKUP(LARGE(C2:C9;2);C2:C9;A2:A9)', None, None), ('=SMALL(C2:C9;1)', 'terendah', 'rp')], w=40),
  xl=lab(TOKO, [
    T('Di <code>D2</code>, beri peringkat omzet setiap toko (terbesar = 1) dengan RANK.EQ. Kunci rentangnya, isi ke bawah sampai D9.', 'D2', '=RANK.EQ(C2;$C$2:$C$9)', fill='D2:D9', need=[['RANK.EQ', 'RANK']], abs=True),
    T('Di <code>E2</code>, tulis "Ya" jika peringkat ≤ 3, selain itu kosong. Isi ke bawah.', 'E2', '=IF(D2<=3;"Ya";"")', fill='E2:E9'),
    T('Di <code>H2</code>, tampilkan nama toko dengan omzet tertinggi ketiga memakai LARGE dan XLOOKUP (atau INDEX+MATCH).', 'H2', '=XLOOKUP(LARGE(C2:C9;3);C2:C9;A2:A9)', need=['LARGE'])],
    f={'C': 'rp'}, x={'G2': 'Peringkat 3'}, n='peringkat-toko.xlsx', w={'A': 120}),
  pts=['RANK.EQ: 0 terbesar = 1, 1 terkecil = 1.', 'LARGE/SMALL untuk nilai ke-k; gabung XLOOKUP untuk namanya.', 'TAKE(SORT(…)) untuk tabel Top N sekali jadi di Excel 365.'],
  q=[['Untuk peringkat waktu pengiriman (makin cepat makin baik), argumen urutan RANK.EQ?', ['1', '0', '-1'], 0, 'Nilai terkecil mendapat peringkat 1.'],
     ['=LARGE(A1:A10;1) sama dengan?', ['MAX(A1:A10)', 'MIN(A1:A10)', 'MEDIAN(A1:A10)'], 0, 'Terbesar pertama = maksimum.']],
  an='RANK.EQ itu seperti papan klasemen liga: setiap tim tahu posisinya dibanding semua tim lain, bukan hanya angkanya sendiri.',
  v3='sort'),

L('Array dinamis: UNIQUE, SORT, FILTER, dan SORTBY', [
  'Excel 365 punya <b>array dinamis</b>: satu rumus bisa menghasilkan banyak nilai yang otomatis <b>tumpah</b> (spill) ke sel di bawah atau kanannya. Area tumpahan diberi bingkai biru. Jika ada sel yang menghalangi, hasilnya <code>#SPILL!</code>; kosongkan selnya.',
  '<code>UNIQUE(rentang)</code> memberi daftar nilai tanpa duplikat. <code>SORT(rentang; [kolom_ke]; [1 naik / -1 turun])</code> mengurutkan. <code>FILTER(rentang; kondisi; [jika_kosong])</code> mengambil baris yang memenuhi kondisi, misalnya <code>=FILTER(A2:E13;B2:B13="Medan")</code>. Kondisi ganda: kalikan untuk DAN <code>(B2:B13="Medan")*(E2:E13&gt;500000)</code>, jumlahkan untuk ATAU.',
  'Rujuk seluruh hasil tumpahan dengan tanda <code>#</code> setelah sel pertamanya: jika <code>H2</code> berisi <code>=UNIQUE(B2:B13)</code>, maka <code>=COUNTA(H2#)</code> menghitung jumlah cabang unik, dan rumus lain yang memakai <code>H2#</code> ikut memanjang saat cabang baru muncul.',
  'Array dinamis hanya ada di Excel 365, Excel 2021 ke atas, dan Excel untuk web. Jika file dibuka di Excel lama, rumusnya berubah menjadi rumus array biasa atau error, jadi tanyakan versi Excel yang dipakai tim sebelum mengandalkannya.'],
  ex([['Tanggal', 'Cabang', 'Kategori', 'Qty', 'Omzet'], ['2026-11-02', 'Medan', 'Minuman', 12, 816000], ['2026-11-03', 'Bandung', 'Camilan', 30, 540000], ['2026-11-05', 'Medan', 'Camilan', 18, 324000], ['2026-11-08', 'Jakarta', 'Minuman', 25, 1700000]],
     [('=UNIQUE(B2:B5)', 'tumpah ke 3 sel', {'spill': 5}), ('=SORT(UNIQUE(C2:C5))', None, {'spill': 5}), ('=FILTER(E2:E5;B2:B5="Medan")', None, {'spill': 5, 'fmt': 'rp'}), ('=COUNTA(UNIQUE(B2:B5))', 'jumlah cabang unik', None)], w=34),
  xl=lab([['Tanggal', 'Cabang', 'Kategori', 'Qty', 'Omzet'],
          ['2026-11-02', 'Medan', 'Minuman', 12, 816000], ['2026-11-03', 'Bandung', 'Camilan', 30, 540000], ['2026-11-05', 'Medan', 'Camilan', 18, 324000],
          ['2026-11-08', 'Jakarta', 'Minuman', 25, 1700000], ['2026-11-11', 'Bandung', 'Minuman', 9, 612000], ['2026-11-12', 'Jakarta', 'Sembako', 14, 1372000],
          ['2026-11-15', 'Medan', 'Sembako', 6, 588000], ['2026-11-18', 'Jakarta', 'Camilan', 40, 720000], ['2026-11-21', 'Bandung', 'Sembako', 11, 1078000]], [
    T('Di <code>G2</code>, buat daftar cabang unik yang terurut A-Z dengan SORT dan UNIQUE. Lihat hasilnya tumpah ke bawah.', 'G2', '=SORT(UNIQUE(B2:B10))', need=['UNIQUE', 'SORT']),
    T('Di <code>H2</code>, hitung omzet setiap cabang hasil tumpahan memakai SUMIFS dengan kriteria <code>G2#</code>.', 'H2', '=SUMIFS(E2:E10;B2:B10;G2#)', need=['SUMIFS'], h='=SUMIFS(E2:E10;B2:B10;G2#). Karena kriterianya array, hasilnya juga tumpah.'),
    T('Di <code>J2</code>, ambil semua omzet transaksi Jakarta dengan FILTER.', 'J2', '=FILTER(E2:E10;B2:B10="Jakarta")', need=['FILTER'])],
    f={'A': 'date', 'E': 'rp', 'H': 'rp', 'J': 'rp'}, x={'G1': 'Cabang', 'H1': 'Omzet', 'J1': 'Omzet Jakarta'}, n='array-dinamis.xlsx'),
  pts=['Satu rumus, banyak hasil yang tumpah (spill).', 'UNIQUE, SORT, FILTER, SORTBY; #SPILL! jika terhalang.', 'H2# merujuk seluruh tumpahan.'],
  q=[['Hasil #SPILL! berarti?', ['Sel tujuan tumpahan tidak kosong', 'Rumus salah ketik', 'Data terlalu besar'], 0, 'Kosongkan sel yang menghalangi.'],
     ['Kondisi FILTER untuk cabang Medan DAN omzet > 500.000?', ['(B2:B10="Medan")*(E2:E10>500000)', '(B2:B10="Medan")+(E2:E10>500000)', 'AND(B2:B10="Medan";E2:E10>500000)'], 0, 'Perkalian = DAN; AND tidak bekerja per baris.']],
  an='Array dinamis itu seperti dispenser air yang mengisi gelas berjajar sekaligus: kamu hanya menekan satu tombol, hasilnya mengalir ke semua gelas di bawahnya.'),

L('Ringkasan otomatis: laporan yang memanjang sendiri', [
  'Dengan array dinamis, kamu bisa membuat tabel ringkasan yang <b>tidak perlu diubah</b> saat data bertambah: kolom pertama <code>=SORT(UNIQUE(tblJual[Kategori]))</code>, kolom kedua <code>=SUMIFS(tblJual[Omzet];tblJual[Kategori];A2#)</code>, kolom ketiga persentase <code>=B2#/SUM(B2#)</code>. Kategori baru otomatis muncul.',
  'Ini adalah alternatif PivotTable yang hasilnya selalu mutakhir tanpa tombol Refresh, dan bisa diberi format sesukamu. Kekurangannya: lebih sulit diubah-ubah sudut pandangnya. Analis biasanya memakai PivotTable untuk eksplorasi, lalu rumus ringkasan seperti ini untuk laporan tetap.',
  '<code>LET</code> memberi nama hasil antara agar rumus panjang lebih mudah dibaca dan tidak menghitung ulang bagian yang sama: <code>=LET(k;UNIQUE(C2:C13);o;SUMIFS(E2:E13;C2:C13;k);SORTBY(HSTACK(k;o);o;-1))</code> menghasilkan tabel kategori dan omzet, diurutkan dari terbesar.'],
  ex([['Tanggal', 'Cabang', 'Kategori', 'Qty', 'Omzet'], ['2026-11-02', 'Medan', 'Minuman', 12, 816000], ['2026-11-03', 'Bandung', 'Camilan', 30, 540000], ['2026-11-05', 'Medan', 'Camilan', 18, 324000], ['2026-11-08', 'Jakarta', 'Minuman', 25, 1700000], ['2026-11-12', 'Jakarta', 'Sembako', 14, 1372000]],
     [('=SORT(UNIQUE(C2:C6))', None, {'spill': 5}), ('=SUMIFS(E2:E6;C2:C6;SORT(UNIQUE(C2:C6)))', None, {'spill': 5, 'fmt': 'rp'}), ('=LET(o;SUMIFS(E2:E6;C2:C6;"Minuman");o/SUM(E2:E6))', 'porsi minuman', 'pct')], w=46),
  xl=lab([['Tanggal', 'Cabang', 'Kategori', 'Qty', 'Omzet'],
          ['2026-11-02', 'Medan', 'Minuman', 12, 816000], ['2026-11-03', 'Bandung', 'Camilan', 30, 540000], ['2026-11-05', 'Medan', 'Camilan', 18, 324000],
          ['2026-11-08', 'Jakarta', 'Minuman', 25, 1700000], ['2026-11-11', 'Bandung', 'Minuman', 9, 612000], ['2026-11-12', 'Jakarta', 'Sembako', 14, 1372000],
          ['2026-11-15', 'Medan', 'Sembako', 6, 588000], ['2026-11-18', 'Jakarta', 'Camilan', 40, 720000], ['2026-11-21', 'Bandung', 'Sembako', 11, 1078000],
          ['2026-11-24', 'Medan', 'Kesehatan', 3, 285000]], [
    T('Di <code>G2</code>, buat daftar kategori unik terurut.', 'G2', '=SORT(UNIQUE(C2:C11))', need=['UNIQUE']),
    T('Di <code>H2</code>, hitung omzet per kategori dengan SUMIFS dan <code>G2#</code>.', 'H2', '=SUMIFS(E2:E11;C2:C11;G2#)', need=['SUMIFS']),
    T('Di <code>I2</code>, hitung porsi setiap kategori: <code>H2#</code> dibagi total omzet.', 'I2', '=H2#/SUM(E2:E11)', h='=H2#/SUM(E2:E11). Hasilnya ikut tumpah sepanjang daftar kategori.'),
    T('Ubah kategori di <code>C11</code> dari Kesehatan menjadi <b>Minuman</b>, lalu perhatikan ringkasan memendek sendiri. Kemudian di <code>G9</code> hitung jumlah kategori dengan <code>COUNTA(G2#)</code>.', 'G9', '=COUNTA(G2#)', need=['COUNTA'])],
    f={'A': 'date', 'E': 'rp', 'H': 'rp', 'I': 'pct'}, x={'G1': 'Kategori', 'H1': 'Omzet', 'I1': 'Porsi', 'F9': 'Jumlah kategori'}, n='ringkasan-otomatis.xlsx'),
  pts=['UNIQUE + SUMIFS(…;A2#) = ringkasan yang memanjang sendiri.', 'PivotTable untuk eksplorasi; rumus ringkasan untuk laporan tetap.', 'LET memberi nama hasil antara.'],
  q=[['Apa yang terjadi pada =SUMIFS(…;…;A2#) saat kategori baru muncul di data?', ['Baris baru otomatis ikut dihitung', 'Harus diubah manual', 'Muncul #REF!'], 0, 'A2# ikut memanjang.'],
     ['Kegunaan LET?', ['Memberi nama hasil antara di dalam rumus', 'Mengunci sel', 'Membuat grafik'], 0, 'Rumus lebih mudah dibaca.']],
  an='Ringkasan berbasis UNIQUE itu seperti daftar hadir yang menulis nama tamu baru sendiri saat mereka datang.'),

L('Tren dan prediksi: pertumbuhan, CORREL, dan FORECAST.LINEAR', [
  '<b>Pertumbuhan bulan ke bulan</b> (MoM) = (nilai bulan ini ÷ bulan lalu) − 1. <b>Year over year</b> (YoY) membandingkan dengan bulan yang sama tahun lalu, lebih adil untuk bisnis musiman seperti ritel menjelang Lebaran atau akhir tahun.',
  '<code>CORREL(x; y)</code> mengukur kekuatan hubungan linear dua variabel, dari −1 sampai 1. Nilai 0,9 berarti saat iklan naik, omzet cenderung ikut naik. Ingat: korelasi bukan sebab-akibat; bisa saja keduanya naik karena musim liburan.',
  '<code>FORECAST.LINEAR(x; y_diketahui; x_diketahui)</code> memprediksi nilai dengan garis lurus terbaik, misalnya omzet Desember jika anggaran iklan 34 juta. <code>SLOPE</code> memberi tambahan omzet untuk setiap tambahan 1 juta iklan. Untuk data bermusim, Excel punya <code>FORECAST.ETS</code> dan tombol <b>Data &gt; Forecast Sheet</b> yang membuat grafik prediksi beserta rentang ketidakpastiannya.',
  'Sampaikan prediksi sebagai perkiraan dengan asumsi yang jelas ("jika pola 11 bulan terakhir berlanjut"), bukan angka pasti.'],
  ex(BULAN, [('=C3/C2-1', 'pertumbuhan Februari', 'pct'), ('=CORREL(B2:B12;C2:C12)', 'iklan vs omzet', 'dec2'), ('=SLOPE(C2:C12;B2:B12)', 'tambahan omzet per 1 juta iklan', 'dec2'), ('=FORECAST.LINEAR(34;C2:C12;B2:B12)', 'prediksi omzet Desember', 'dec2')], w=40),
  xl=lab(BULAN, [
    T('Di <code>D3</code>, hitung pertumbuhan omzet dibanding bulan sebelumnya. Isi ke bawah sampai D12.', 'D3', '=C3/C2-1', fill='D3:D12'),
    T('Di <code>G2</code>, hitung korelasi iklan dan omzet (baris 2-12) dengan CORREL.', 'G2', '=CORREL(B2:B12;C2:C12)', need=['CORREL']),
    T('Di <code>C13</code>, prediksi omzet Desember dengan FORECAST.LINEAR memakai iklan Desember di B13.', 'C13', '=FORECAST.LINEAR(B13;C2:C12;B2:B12)', need=[['FORECAST.LINEAR', 'FORECAST']])],
    f={'A': 'mon', 'D': 'pct', 'G': 'dec2', 'C': 'dec2'}, x={'F2': 'Korelasi'}, cf={'C1': 'txt'}, n='iklan-dan-omzet.xlsx'),
  pts=['MoM = ini ÷ lalu − 1; YoY untuk bisnis musiman.', 'CORREL −1..1, bukan bukti sebab-akibat.', 'FORECAST.LINEAR dan SLOPE untuk prediksi garis lurus; sebutkan asumsinya.'],
  q=[['CORREL = 0,92 antara suhu dan penjualan es. Kesimpulan yang tepat?', ['Hubungan positif kuat, belum tentu sebab-akibat', 'Suhu pasti menyebabkan penjualan', 'Tidak ada hubungan'], 0, 'Korelasi mengukur hubungan, bukan sebab.'],
     ['Omzet Juni 402, Mei 340. Pertumbuhan MoM?', ['18,2%', '62%', '15,4%'], 0, '402/340 − 1.']],
  an='FORECAST.LINEAR itu seperti menarik penggaris lurus melewati titik-titik data sedekat mungkin, lalu memakai penggaris itu untuk menebak titik berikutnya.',
  ist=[('MoM / YoY', 'Month over month / year over year: pembanding pertumbuhan.'), ('CAGR', 'Compound annual growth rate: pertumbuhan tahunan majemuk, =(akhir/awal)^(1/tahun)-1.'), ('Seasonality', 'Pola musiman yang berulang, misalnya lonjakan menjelang Lebaran.')]),

L('What-if analysis: Goal Seek, Scenario Manager, dan Data Table', [
  'What-if analysis menjawab pertanyaan "bagaimana jika": berapa harga jual agar laba 10 juta, apa yang terjadi jika biaya bahan naik 15%. Kuncinya adalah memisahkan <b>sel input</b> (asumsi: harga, volume, biaya) dari <b>sel hasil</b> (rumus laba) sehingga asumsi bisa diubah tanpa menyentuh rumus.',
  '<b>Goal Seek</b> (Data &gt; What-If Analysis &gt; Goal Seek): tentukan sel hasil, nilai yang diinginkan, dan sel input yang boleh diubah; Excel mencari nilai inputnya. <b>Scenario Manager</b> menyimpan beberapa set asumsi (pesimis, normal, optimis) lalu membuat ringkasan perbandingan. <b>Data Table</b> menghitung hasil untuk banyak kombinasi satu atau dua input sekaligus, misalnya tabel laba untuk berbagai harga dan volume.',
  'Contoh di lab adalah model titik impas (break-even) sebuah kedai: biaya tetap per bulan, harga per cangkir, dan biaya variabel per cangkir. Titik impas = biaya tetap ÷ (harga − biaya variabel). Ubah harga di lab dan lihat titik impasnya berubah, itulah inti what-if.'],
  'Model kedai kopi (sel input berwarna, sel hasil berisi rumus)\n  B2 Biaya tetap/bulan   15.000.000\n  B3 Harga/cangkir           22.000\n  B4 Biaya variabel/cgk       9.000\n  B5 Volume/bulan             1.500\n  B7 Laba  =B5*(B3-B4)-B2            → 4.500.000\n  B8 Impas =B2/(B3-B4)               → 1.154 cangkir\n\nGoal Seek: Set cell B7, To value 10000000, By changing B3   → harga ≈ 25.667\nData Table: baris = harga 20.000 … 28.000, kolom = volume 1.000 … 2.000, rumus = B7',
  xl=lab([['Asumsi', 'Nilai', '', 'Skenario harga', 'Laba'],
          ['Biaya tetap/bulan', 15000000, '', 20000, ''], ['Harga/cangkir', 22000, '', 22000, ''], ['Biaya variabel/cangkir', 9000, '', 24000, ''], ['Volume/bulan', 1500, '', 26000, ''],
          [], ['Laba/bulan', ''], ['Titik impas (cangkir)', ''], ['Harga untuk laba 10 jt', '']], [
    T('Di <code>B7</code>, hitung laba = volume × (harga − biaya variabel) − biaya tetap.', 'B7', '=B5*(B3-B4)-B2'),
    T('Di <code>B8</code>, hitung titik impas dalam cangkir, dibulatkan ke atas dengan ROUNDUP.', 'B8', '=ROUNDUP(B2/(B3-B4);0)', need=['ROUNDUP']),
    T('Seperti Goal Seek, di <code>B9</code> hitung harga yang dibutuhkan agar laba 10 juta: (10.000.000 + biaya tetap) ÷ volume + biaya variabel.', 'B9', '=(10000000+B2)/B5+B4'),
    T('Tabel skenario: di <code>E2</code>, hitung laba jika harga = D2 (volume dan biaya tetap dari kolom B, dikunci). Isi ke bawah sampai E5.', 'E2', '=$B$5*(D2-$B$4)-$B$2', fill='E2:E5', abs=True)],
    f={'B': 'rp', 'D': 'rp', 'E': 'rp'}, cf={'B5': 'int', 'B8': 'int'}, n='model-kedai-kopi.xlsx', w={'A': 190}),
  pts=['Pisahkan sel input (asumsi) dari sel hasil (rumus).', 'Goal Seek mencari input untuk target; Scenario Manager membandingkan set asumsi; Data Table untuk banyak kombinasi.', 'Titik impas = biaya tetap ÷ (harga − biaya variabel).'],
  q=[['Fitur untuk mencari harga jual agar laba tepat 10 juta?', ['Goal Seek', 'Remove Duplicates', 'Flash Fill'], 0, 'Goal Seek mengubah satu input untuk mencapai target.'],
     ['Kenapa asumsi disimpan di sel terpisah, bukan diketik di dalam rumus?', ['Agar bisa diubah tanpa mengedit rumus', 'Agar rumus lebih panjang', 'Karena Excel mewajibkan'], 0, 'Model menjadi transparan dan mudah diuji.']],
  an='Model what-if itu seperti simulator mengemudi: kamu bisa mencoba berbagai kecepatan dan jalur tanpa risiko menabrak di jalan sungguhan.',
  ist=[('Break-even point', 'Titik impas: volume saat pendapatan sama dengan total biaya.'), ('Sensitivity analysis', 'Melihat seberapa besar hasil berubah saat satu asumsi diubah.'), ('Input vs output cells', 'Konvensi pemodelan: input berwarna biru/kuning, rumus hitam, tidak dicampur.')]),
       ])


def P(q, want, h=None):
    d = dict(q=q, want=want)
    if h:
        d['h'] = h
    return d


def piv(tasks, start=None, n='penjualan-jan-jun-2026'):
    return dict(n=n, d=PV, f=PVF, tasks=tasks, start=start or {})


M7 = M('PivotTable dari nol sampai mahir', 'Lanjutan',
       'Membuat PivotTable, mengatur baris, kolom, nilai, dan filter, mengubah ringkasan dan persentase, mengelompokkan tanggal, Top N, calculated field, slicer, dan refresh.',
       [
L('PivotTable pertama: Baris dan Nilai', [
  '<b>PivotTable</b> meringkas ribuan baris data dalam hitungan detik, cukup dengan menyeret bidang (kolom data) ke area. Ini fitur Excel yang paling sering diuji dalam tes kerja admin, staf keuangan, dan data analyst. Hasilnya sama dengan SUMIFS atau GROUP BY di SQL, tetapi tanpa menulis rumus satu per satu.',
  'Cara membuat di Excel: klik salah satu sel data (sebaiknya Excel Table) → <b>Insert &gt; PivotTable</b> → pilih <i>New Worksheet</i> → OK. Di panel <i>PivotTable Fields</i>, seret bidang kategori (misalnya Kota) ke <b>Rows</b> dan bidang angka (Omzet) ke <b>Values</b>. Bidang angka otomatis dijumlah (Sum), bidang teks dihitung (Count).',
  'Lab di bawah berisi 120 transaksi Januari-Juni 2026 dari toko oleh-oleh di lima kota. Seret bidang dari daftar kiri ke area, atau klik bidang lalu pilih areanya. Buka <i>Rumus yang setara</i> untuk melihat SUMIFS yang dihitung PivotTable di balik layar.',
  'Aturan data sumber PivotTable sama dengan Excel Table: satu baris judul, tanpa baris kosong, tanpa sel merge, satu jenis data per kolom.'],
  None,
  xlp=piv([P('Tampilkan <b>total omzet per kota</b>: Kota ke Baris, Omzet ke Nilai (Jumlah).', dict(r='Kota', v='Omzet', agg='sum', c=''), 'Klik bidang Kota → Baris, lalu Omzet → Nilai.'),
           P('Ganti barisnya menjadi <b>Kategori</b> untuk melihat omzet per kategori.', dict(r='Kategori', v='Omzet', agg='sum', c='')),
           P('Ganti nilainya menjadi <b>Laba</b>: kategori mana yang paling menguntungkan?', dict(r='Kategori', v='Laba', agg='sum'), 'Minuman menyumbang laba terbesar karena porsi transaksinya tinggi.')]),
  pts=['Insert > PivotTable, lalu seret bidang ke Rows dan Values.', 'Angka otomatis Sum, teks otomatis Count.', 'PivotTable = SUMIFS/GROUP BY tanpa menulis rumus.'],
  q=[['Bidang Kota ditaruh di area mana untuk menampilkan satu baris per kota?', ['Rows', 'Values', 'Filters'], 0, 'Rows membuat label baris.'],
     ['Bidang teks yang diseret ke Values otomatis diringkas dengan?', ['Count', 'Sum', 'Average'], 0, 'Teks tidak bisa dijumlah.']],
  an='PivotTable itu seperti memilah tumpukan struk ke dalam keranjang per kota lalu menjumlahkan isi setiap keranjang, tetapi dilakukan dalam satu detik.',
  v3='group',
  ist=[('Field', 'Bidang: satu kolom data sumber yang bisa diseret ke area pivot.'), ('Values area', 'Area angka yang diringkas (Sum, Count, Average…).'), ('Grand Total', 'Total keseluruhan di bawah atau kanan pivot.')]),

L('Kolom, Filter, dan mengubah cara meringkas', [
  'Seret bidang kedua ke <b>Columns</b> untuk membuat tabel silang (cross-tab): kota di baris, kanal penjualan di kolom. Setiap sel menjadi jumlah untuk kombinasi itu, dan pivot otomatis menambahkan total baris dan total kolom.',
  'Area <b>Filters</b> menyaring seluruh pivot berdasarkan satu bidang, misalnya hanya kategori Minuman, tanpa menampilkannya sebagai baris atau kolom. Di Excel, dropdown filter muncul di atas pivot.',
  'Klik kanan angka → <b>Summarize Values By</b> untuk mengganti Sum menjadi Count (jumlah transaksi), Average (rata-rata nilai transaksi), Max, atau Min. Pilihan <b>Distinct Count</b> (hitung unik, misalnya jumlah pelanggan unik) tersedia jika saat membuat pivot kamu mencentang <i>Add this data to the Data Model</i>.',
  'Klik kanan → <b>Value Field Settings &gt; Number Format</b> untuk memberi format Rupiah pada seluruh angka pivot. Jangan memformat sel satu per satu, karena format itu hilang saat pivot di-refresh.'],
  None,
  xlp=piv([P('Buat tabel silang: <b>Kota</b> di Baris, <b>Kanal</b> di Kolom, <b>Omzet</b> di Nilai.', dict(r='Kota', c='Kanal', v='Omzet', agg='sum')),
           P('Tambahkan <b>Kategori</b> ke Filter dan pilih <b>Minuman</b>.', dict(r='Kota', c='Kanal', v='Omzet', flt=['Kategori', 'Minuman']), 'Setelah Kategori masuk ke Filter, pilih nilainya di "Nilai filter".'),
           P('Kosongkan filternya (pilih Semua), lalu ubah ringkasan menjadi <b>Rata-rata</b> untuk melihat rata-rata nilai transaksi per kota dan kanal.', dict(r='Kota', c='Kanal', v='Omzet', agg='avg', flt=['Kategori', ''])),
           P('Ubah menjadi <b>Hitung</b> untuk melihat jumlah transaksi.', dict(r='Kota', c='Kanal', agg='count'))],
          start=dict(r='Kota', v='Omzet', agg='sum')),
  pts=['Columns membuat tabel silang; Filters menyaring seluruh pivot.', 'Summarize Values By: Sum, Count, Average, Max, Min, Distinct Count.', 'Format angka lewat Value Field Settings agar tidak hilang saat refresh.'],
  q=[['Untuk menghitung jumlah transaksi per kota, ringkasan yang dipakai?', ['Count', 'Sum', 'Max'], 0, 'Count menghitung baris.'],
     ['Area untuk menyaring seluruh pivot tanpa menampilkan bidangnya sebagai baris?', ['Filters', 'Rows', 'Values'], 0, 'Filter di atas pivot.']],
  an='Tabel silang itu seperti jadwal pelajaran: hari di kolom, jam di baris, dan setiap kotak berisi pertemuan keduanya.'),

L('Show Values As: persentase, peringkat, dan selisih', [
  'Angka mentah sering kurang bermakna. Atasan biasanya bertanya "berapa persen kontribusi Jakarta?" atau "kanal mana yang porsinya naik?". Klik kanan angka pivot → <b>Show Values As</b> untuk menampilkannya sebagai:',
  '<b>% of Grand Total</b> (porsi terhadap total keseluruhan), <b>% of Column Total</b> (porsi di dalam setiap kolom, misalnya komposisi kota per kanal), <b>% of Row Total</b> (porsi di dalam setiap baris, misalnya bauran kanal per kota), <b>Rank Largest to Smallest</b> (peringkat), dan <b>Difference From</b> atau <b>% Difference From</b> (selisih terhadap item sebelumnya, cocok untuk perubahan bulanan).',
  'Trik profesional: seret bidang Omzet <b>dua kali</b> ke Values. Yang pertama tetap angka Rupiah, yang kedua ditampilkan sebagai % of Grand Total. Pembaca mendapat angka dan porsinya berdampingan.'],
  None,
  xlp=piv([P('Tampilkan omzet per <b>Kota</b> sebagai <b>% dari total keseluruhan</b>.', dict(r='Kota', v='Omzet', show='pt', c='')),
           P('Buat Kota di Baris dan <b>Kanal</b> di Kolom, lalu tampilkan sebagai <b>% dari total baris</b> untuk melihat bauran kanal di setiap kota.', dict(r='Kota', c='Kanal', v='Omzet', show='pr')),
           P('Hapus Kanal dari Kolom, lalu tampilkan sebagai <b>Peringkat</b>.', dict(r='Kota', c='', v='Omzet', show='rk'))],
          start=dict(r='Kota', v='Omzet', agg='sum')),
  pts=['% of Grand Total untuk kontribusi; % of Row/Column Total untuk komposisi.', 'Rank dan Difference From untuk peringkat dan perubahan.', 'Seret nilai dua kali: angka dan persentase berdampingan.'],
  q=[['Pilihan untuk melihat bauran kanal (porsi Toko, Marketplace, WhatsApp) di setiap kota yang ada di baris?', ['% of Row Total', '% of Grand Total', 'Rank'], 0, 'Setiap baris berjumlah 100%.'],
     ['Cara menampilkan angka Rupiah dan persentasenya berdampingan?', ['Seret bidang nilai dua kali, ubah yang kedua menjadi persentase', 'Buat dua file', 'Pakai VLOOKUP'], 0, 'Satu bidang bisa dipakai beberapa kali di Values.']],
  an='Show Values As itu seperti mengubah satuan di timbangan: beratnya sama, tetapi kamu bisa melihatnya dalam kilogram atau dalam persen dari total muatan.'),

L('Mengelompokkan tanggal per bulan dan kuartal', [
  'Data transaksi tercatat per hari, tetapi laporan biasanya per bulan atau kuartal. Taruh bidang tanggal di Rows, lalu klik kanan salah satu tanggal → <b>Group</b> → pilih <i>Months</i>, <i>Quarters</i>, dan/atau <i>Years</i>. Excel 365 sering mengelompokkan otomatis menjadi tahun, kuartal, dan bulan.',
  'Pilih <i>Months</i> <b>bersama</b> <i>Years</i> jika data mencakup lebih dari satu tahun; jika hanya Months, Januari 2025 dan Januari 2026 akan tergabung menjadi satu baris "Jan".',
  'Tren bulanan paling enak dibaca sebagai <b>grafik garis</b>. Kombinasikan pengelompokan bulan dengan <i>Show Values As &gt; Difference From (previous)</i> untuk melihat kenaikan atau penurunan setiap bulan.',
  'Jika Group tidak bisa dipilih ("Cannot group that selection"), biasanya ada sel tanggal yang tersimpan sebagai teks atau sel kosong di kolom tanggal. Bersihkan datanya dulu.'],
  None,
  xlp=piv([P('Taruh <b>Tanggal</b> di Baris dan <b>Omzet</b> di Nilai, lalu kelompokkan per <b>Bulan</b>.', dict(r='Tanggal', v='Omzet', grp='m', c=''), 'Setelah Tanggal masuk ke Baris, muncul pilihan "Kelompokkan tanggal".'),
           P('Ubah grafiknya menjadi <b>Garis</b> untuk melihat tren.', dict(r='Tanggal', grp='m', chart='line')),
           P('Kelompokkan per <b>Kuartal</b> dan taruh <b>Kategori</b> di Kolom.', dict(r='Tanggal', grp='q', c='Kategori', v='Omzet')),
           P('Kembali ke per <b>Bulan</b> tanpa Kolom, lalu tampilkan sebagai <b>Selisih dari baris sebelumnya</b>.', dict(r='Tanggal', grp='m', c='', show='df'))]),
  pts=['Klik kanan tanggal > Group > Months/Quarters/Years.', 'Pilih Years juga jika data lebih dari satu tahun.', 'Grafik garis untuk tren; Difference From untuk perubahan bulanan.'],
  q=[['Data 2025-2026 dikelompokkan hanya Months. Masalahnya?', ['Januari 2025 dan 2026 tergabung', 'Data hilang', 'Tidak ada masalah'], 0, 'Tambahkan Years.'],
     ['"Cannot group that selection" biasanya karena?', ['Ada tanggal berupa teks atau sel kosong', 'Pivot terlalu besar', 'Format Rupiah'], 0, 'Semua sel harus tanggal asli.']],
  an='Mengelompokkan tanggal itu seperti merangkum buku harian menjadi catatan bulanan: detail harian tetap ada, tetapi ceritanya lebih mudah dibaca.'),

L('Sort, Top 10, calculated field, dan GETPIVOTDATA', [
  'Urutkan baris berdasarkan nilai: klik kanan angka → <b>Sort &gt; Largest to Smallest</b>. Untuk hanya menampilkan beberapa teratas: dropdown label baris → <b>Value Filters &gt; Top 10</b> → ubah menjadi Top 5 produk berdasarkan Sum of Omzet.',
  '<b>Calculated Field</b> (PivotTable Analyze &gt; Fields, Items &amp; Sets) membuat bidang baru dari bidang lain, misalnya <code>Margin = Laba / Omzet</code>. Pivot menghitungnya dari <i>jumlah</i> Laba dibagi <i>jumlah</i> Omzet per baris, yang benar untuk margin. Jangan menjumlahkan kolom margin per transaksi, karena persentase tidak boleh dijumlah.',
  '<b>GETPIVOTDATA</b> muncul otomatis saat kamu mengetik <code>=</code> lalu mengklik sel pivot. Rumus ini mengambil angka berdasarkan label, bukan alamat sel, sehingga tetap benar walaupun susunan pivot berubah: <code>=GETPIVOTDATA("Omzet";$A$3;"Kota";"Medan")</code>. Sangat berguna untuk kartu KPI di dashboard.',
  'Ingat: pivot <b>tidak otomatis</b> diperbarui saat data sumber berubah. Tekan <b>Refresh</b> (Alt+F5) atau <i>Refresh All</i> (Ctrl+Alt+F5), atau centang <i>Refresh data when opening the file</i> di PivotTable Options.'],
  '=GETPIVOTDATA("Omzet";$A$3;"Kota";"Medan")                  → omzet Medan dari pivot di A3\n=GETPIVOTDATA("Omzet";$A$3;"Kota";"Medan";"Kanal";"Toko")   → sel persilangan\n\nCalculated Field\n  Name : Margin\n  Formula : =Laba / Omzet          → format sebagai persen',
  xlp=piv([P('Tampilkan omzet per <b>Produk</b>, urutkan dari <b>nilai terbesar</b>.', dict(r='Produk', v='Omzet', sort='desc', c='')),
           P('Tampilkan hanya <b>5 teratas</b>.', dict(r='Produk', v='Omzet', sort='desc', top=5)),
           P('Ganti grafiknya menjadi <b>Batang mendatar</b>, bentuk terbaik untuk peringkat dengan nama panjang.', dict(r='Produk', sort='desc', top=5, chart='bar'))]),
  pts=['Sort Largest to Smallest dan Value Filters > Top 10.', 'Calculated Field untuk rasio seperti margin; persentase tidak dijumlah.', 'GETPIVOTDATA untuk mengambil angka pivot; Refresh setelah data berubah.'],
  q=[['Kenapa margin dihitung dengan calculated field, bukan menjumlahkan kolom margin per transaksi?', ['Persentase tidak boleh dijumlah; margin harus dari total laba ÷ total omzet', 'Agar pivot lebih kecil', 'Karena kolom margin tidak bisa dipakai'], 0, 'Menjumlah persen menghasilkan angka tak bermakna.'],
     ['Data sumber pivot ditambah 50 baris. Apa yang harus dilakukan?', ['Refresh pivot', 'Buat ulang pivot', 'Tidak perlu apa-apa'], 0, 'Pivot menyimpan cache data.']],
  an='GETPIVOTDATA itu seperti memanggil teman dengan namanya, bukan dengan "orang yang duduk di kursi ketiga": walaupun ia pindah tempat duduk, panggilanmu tetap sampai.',
  v3='sort'),

L('Slicer, Timeline, dan menghubungkan beberapa pivot', [
  '<b>Slicer</b> adalah tombol filter visual (PivotTable Analyze &gt; Insert Slicer). Pengguna cukup mengklik "Medan" atau "Marketplace" dan pivot langsung tersaring. Ctrl+klik untuk memilih beberapa tombol, dan ikon corong bersilang untuk menghapus filter.',
  '<b>Timeline</b> (Insert Timeline) adalah slicer khusus tanggal dengan penggeser per hari, bulan, kuartal, atau tahun. Cocok untuk dashboard bulanan.',
  'Satu slicer bisa mengendalikan banyak pivot sekaligus: klik kanan slicer → <b>Report Connections</b> → centang semua pivot yang memakai sumber data yang sama. Inilah rahasia dashboard Excel interaktif: beberapa pivot dan PivotChart, satu set slicer.',
  'Coba dashboard di bawah: klik tombol slicer kota atau kanal, dan semua kartu KPI serta grafik ikut berubah. Ganti tema warna di kanan atas untuk melihat pengaruh palet pada kesan dashboard.'],
  None,
  xld=dict(k='Lab slicer', n='Penjualan Januari-Juni 2026', d=PV, f=PVF, sl=['Kota', 'Kanal'],
           kpi=[dict(t='Total omzet', v='Omzet', f='rp'), dict(t='Total laba', v='Laba', f='rp'), dict(t='Transaksi', f='int'), dict(t='Margin', ratio=['Laba', 'Omzet'], f='pct', s='laba ÷ omzet')],
           ch=[dict(t='Omzet per bulan', type='line', r='Tanggal', grp='m', v='Omzet', wide=True), dict(t='Omzet per kategori', type='bar', r='Kategori', v='Omzet', sort='desc', hi=True), dict(t='Porsi kanal', type='pie', r='Kanal', v='Omzet')]),
  pts=['Slicer = filter visual; Ctrl+klik untuk banyak pilihan.', 'Timeline untuk tanggal.', 'Report Connections: satu slicer mengendalikan banyak pivot.'],
  q=[['Fitur agar satu slicer menyaring tiga pivot sekaligus?', ['Report Connections', 'Remove Duplicates', 'Goal Seek'], 0, 'Klik kanan slicer > Report Connections.'],
     ['Slicer khusus untuk bidang tanggal?', ['Timeline', 'Sparkline', 'Data bar'], 0, 'Timeline dengan penggeser periode.']],
  an='Slicer itu seperti remote TV: satu tombol mengganti saluran di semua layar yang tersambung.'),
       ])

TREN = [['Produk', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Total', 'Batang'],
        ['Kopi Gayo', 42, 45, 51, 49, 58, 63, '', ''], ['Teh Melati', 38, 36, 33, 31, 30, 27, '', ''], ['Keripik', 25, 29, 27, 34, 33, 38, '', ''],
        ['Kacang Mete', 12, 15, 14, 18, 22, 21, '', ''], ['Madu Hutan', 9, 8, 11, 10, 12, 15, '', '']]

M8 = M('Visualisasi dan dashboard yang menarik', 'Lanjutan',
       'Memilih grafik yang tepat, PivotChart, grafik kombinasi, sparkline, grafik di dalam sel, prinsip desain dashboard, dan membangun dashboard interaktif langkah demi langkah.',
       [
L('Memilih grafik yang tepat', [
  'Grafik yang baik menjawab satu pertanyaan dengan sekali lihat. Pilih jenisnya dari pertanyaan, bukan dari yang paling menarik: <b>perbandingan antar kategori</b> → kolom atau batang (batang mendatar untuk nama panjang dan peringkat); <b>tren waktu</b> → garis; <b>komposisi</b> → kolom bertumpuk 100% atau donat (maksimal 5 bagian); <b>hubungan dua angka</b> → scatter; <b>sebaran</b> → histogram atau box plot.',
  'Hindari grafik 3D, pai dengan belasan irisan, dan sumbu Y yang tidak mulai dari nol pada grafik kolom karena perbedaan terlihat lebih besar dari aslinya. Urutkan batang dari terbesar, beri judul yang berupa <b>kesimpulan</b> ("Kopi Gayo tumbuh 50% dalam 6 bulan"), bukan sekadar "Grafik penjualan".',
  '<b>PivotChart</b> (PivotTable Analyze &gt; PivotChart) mengikuti pivotnya: saat pivot difilter, grafiknya ikut. Untuk dua satuan berbeda (omzet Rupiah dan jumlah transaksi), pakai <b>Combo Chart</b>: kolom untuk omzet, garis di <i>secondary axis</i> untuk transaksi.',
  'Di lab, ganti jenis PivotChart dan rasakan sendiri mana yang paling cepat menjawab pertanyaannya.'],
  None,
  xlp=piv([P('Pertanyaan: <b>bagaimana tren omzet setiap bulan?</b> Tampilkan Tanggal per bulan di Baris dengan grafik yang paling tepat.', dict(r='Tanggal', grp='m', v='Omzet', chart='line', c='')),
           P('Pertanyaan: <b>kota mana yang omzetnya terbesar?</b> Kota di Baris, urutkan terbesar dulu, grafik batang mendatar.', dict(r='Kota', v='Omzet', sort='desc', chart='bar', grp='')),
           P('Pertanyaan: <b>berapa porsi setiap kanal?</b> Kanal di Baris dengan grafik donat.', dict(r='Kanal', v='Omzet', chart='pie'))]),
  tb=[tab('Pertanyaan → jenis grafik', ['Pertanyaan', 'Grafik', 'Hindari'], [
      ['Siapa terbesar / terkecil?', 'Batang mendatar terurut', 'Pai banyak irisan'], ['Bagaimana trennya?', 'Garis', 'Kolom untuk 24+ titik'],
      ['Berapa porsinya?', 'Donat (≤5 bagian) atau kolom 100%', '3D pie'], ['Apakah dua hal berhubungan?', 'Scatter', 'Garis dua sumbu tanpa alasan'],
      ['Bagaimana sebarannya?', 'Histogram / box & whisker', 'Rata-rata saja'], ['Target vs realisasi', 'Kolom + garis target (combo)', 'Gauge besar']])],
  pts=['Pilih grafik dari pertanyaan: banding, tren, komposisi, hubungan, sebaran.', 'Judul grafik berupa kesimpulan; urutkan batang.', 'Combo chart untuk dua satuan; PivotChart mengikuti pivot.'],
  q=[['Grafik terbaik untuk menunjukkan tren omzet 12 bulan?', ['Garis', 'Pai', 'Donat'], 0, 'Garis menunjukkan perubahan berurutan.'],
     ['Judul grafik yang paling informatif?', ['"Omzet Medan turun 18% sejak Maret"', '"Grafik 1"', '"Data penjualan"'], 0, 'Judul berupa kesimpulan.']],
  an='Memilih grafik itu seperti memilih alat makan: sup dengan sendok, steak dengan pisau; semuanya bisa dipakai, tetapi hanya satu yang tepat.'),

L('Conditional formatting, sparklines, dan grafik di dalam sel', [
  '<b>Sparkline</b> (Insert &gt; Sparklines) adalah grafik mini di dalam satu sel yang menunjukkan tren satu baris data. Cocok di tabel laporan: kolom terakhir berisi garis kecil tren 6 bulan setiap produk. Tandai titik tertinggi dan terendah lewat tab Sparkline.',
  '<b>Data Bars</b> dan <b>Color Scales</b> dari Conditional Formatting mengubah tabel angka menjadi grafik tanpa grafik. <b>Icon Sets</b> (panah hijau naik, merah turun) cocok untuk kolom pertumbuhan.',
  'Trik klasik tanpa fitur grafik: <code>REPT("█"; n)</code> mengulang karakter blok sebanyak n kali, sehingga terbentuk batang teks. <code>=REPT("█";ROUND(H2/MAX($H$2:$H$6)*20;0))</code> membuat batang sepanjang maksimal 20 blok yang sebanding dengan nilainya. Berguna saat file harus dibuka di aplikasi yang tidak mendukung grafik, atau untuk tampilan ringkas di laporan email.'],
  ex(TREN, [('=SUM(B2:G2)', 'total Kopi Gayo', None), ('=G2/B2-1', 'tumbuh Jan → Jun', 'pct'), ('=REPT("█";ROUND(63/63*20;0))', 'batang 20 blok', None), ('=REPT("█";ROUND(27/63*20;0))', 'batang 9 blok', None)], w=34),
  xl=lab(TREN, [
    T('Di <code>H2</code>, jumlahkan penjualan Jan-Jun. Isi ke bawah sampai H6.', 'H2', '=SUM(B2:G2)', fill='H2:H6', need=['SUM']),
    T('Di <code>I2</code>, buat batang teks dengan REPT yang panjangnya sebanding dengan total (maksimal 20 blok "█"). Kunci rentang MAX, isi ke bawah.', 'I2', '=REPT("█";ROUND(H2/MAX($H$2:$H$6)*20;0))', fill='I2:I6', need=['REPT'], abs=True)],
    n='tren-produk.xlsx', w={'I': 200}),
  pts=['Sparkline: tren mini di dalam sel.', 'Data bars, color scales, icon sets untuk tabel yang mudah dipindai.', 'REPT("█"; n) untuk batang teks sederhana.'],
  q=[['Fitur untuk grafik garis mini di setiap baris tabel?', ['Sparklines', 'PivotChart', 'Slicer'], 0, 'Insert > Sparklines.'],
     ['=REPT("*";3) menghasilkan?', ['***', '3*', '*3'], 0, 'Mengulang teks 3 kali.']],
  an='Sparkline itu seperti grafik detak jantung kecil di samping nama pasien: sekilas lihat sudah tahu kondisinya naik atau turun.'),

L('Prinsip desain dashboard untuk portofolio', [
  '<b>Dashboard</b> adalah satu halaman yang menjawab pertanyaan utama pembaca dalam 5 detik. Tentukan dulu <b>siapa pembacanya</b> (pemilik toko, manajer cabang, direksi) dan <b>3-5 pertanyaan</b> yang mereka ajukan setiap minggu. Semua yang tidak menjawab pertanyaan itu dibuang.',
  'Susunan yang terbukti efektif (pola huruf Z, mata membaca dari kiri atas): <b>judul dan periode</b> di atas, <b>slicer</b> di atas atau kiri, <b>kartu KPI</b> (3-5 angka utama) di baris pertama, <b>grafik tren</b> lebar di tengah, <b>grafik perbandingan</b> di bawah, dan tabel detail paling bawah atau di sheet lain.',
  'Aturan visual: satu warna utama + satu warna sorotan + abu-abu untuk sisanya; font konsisten (misalnya Segoe UI atau Aptos); sejajarkan semua objek ke grid sel (tahan Alt saat menggeser grafik); matikan gridlines (View &gt; Gridlines); hapus garis tepi grafik, legenda yang tidak perlu, dan label sumbu yang berulang; tulis angka besar dalam satuan juta atau miliar.',
  'Untuk portofolio, dashboard yang menarik perekrut bukan yang paling ramai, melainkan yang jelas pertanyaannya, akurat angkanya, interaktif (slicer), dan disertai 3 temuan serta rekomendasi. Bandingkan ketiga tema warna di lab: mana yang paling mudah dibaca?'],
  None,
  xld=dict(k='Contoh dashboard portofolio', n='Kinerja Toko Oleh-oleh Nusantara · Semester 1 2026', d=PV, f=PVF, sl=['Kota', 'Kategori', 'Kanal'],
           kpi=[dict(t='Omzet', v='Omzet', f='rp', s='Jan-Jun 2026'), dict(t='Laba kotor', v='Laba', f='rp'), dict(t='Margin kotor', ratio=['Laba', 'Omzet'], f='pct', s='laba ÷ omzet'), dict(t='Transaksi', f='int'), dict(t='Rata-rata per transaksi', v='Omzet', agg='avg', f='rp')],
           ch=[dict(t='Omzet bulanan menunjukkan tren', type='col', r='Tanggal', grp='m', v='Omzet', wide=True, h=220), dict(t='5 produk penyumbang omzet terbesar', type='bar', r='Produk', v='Omzet', sort='desc', top=5, hi=True),
               dict(t='Omzet per kota', type='bar', r='Kota', v='Omzet', sort='desc'), dict(t='Bauran kanal', type='pie', r='Kanal', v='Omzet')]),
  tb=[tab('Checklist dashboard sebelum dikirim atau dipajang di portofolio', ['Aspek', 'Pertanyaan pemeriksa'], [
      ['Tujuan', 'Apakah judul menyebut pembaca, periode, dan pertanyaan utamanya?'], ['KPI', 'Apakah 3-5 angka utama terlihat di baris pertama, dengan satuan dan periode?'],
      ['Grafik', 'Apakah setiap grafik menjawab satu pertanyaan dan jenisnya tepat?'], ['Warna', 'Apakah hanya 1 warna utama + 1 sorotan, kontras cukup, dan tidak bergantung pada merah-hijau saja?'],
      ['Interaksi', 'Apakah slicer terhubung ke semua pivot (Report Connections)?'], ['Akurasi', 'Apakah total di dashboard sama dengan total di data sumber?'],
      ['Kerapian', 'Gridlines mati, objek sejajar, tidak ada #N/A, angka dalam juta/miliar?'], ['Cerita', 'Apakah ada 3 temuan dan rekomendasi tertulis di samping atau di bawahnya?']])],
  pts=['Mulai dari pembaca dan 3-5 pertanyaan.', 'Tata letak Z: judul, slicer, KPI, tren, perbandingan, detail.', '1 warna utama + 1 sorotan; rapi, akurat, interaktif, dan ada kesimpulan.'],
  q=[['Hal pertama yang ditentukan sebelum membuat dashboard?', ['Pembaca dan pertanyaan yang ingin dijawab', 'Tema warna', 'Jenis font'], 0, 'Desain mengikuti tujuan.'],
     ['Berapa kartu KPI yang ideal di baris pertama?', ['3-5', '12', '1'], 0, 'Cukup angka utama, sisanya di grafik.']],
  an='Dashboard itu seperti dasbor mobil: pengemudi hanya butuh kecepatan, bensin, dan peringatan; ia tidak perlu melihat seluruh isi mesin saat menyetir.',
  ist=[('KPI card', 'Kotak berisi satu angka utama, satuan, dan pembanding.'), ('Data-ink ratio', 'Prinsip Edward Tufte: kurangi tinta yang tidak membawa informasi.'), ('Z-pattern', 'Pola mata membaca halaman dari kiri atas ke kanan, lalu menyilang ke bawah.')]),

L('Membangun dashboard penjualan langkah demi langkah', [
  'Ini resep yang bisa kamu ikuti di Excel sungguhan dengan data latihan (unduh CSV dari lab PivotTable di modul sebelumnya, atau berkas .xlsx di modul portofolio). Hasil akhirnya sama dengan dashboard di pelajaran sebelumnya.',
  '<b>Langkah 1 · Siapkan data.</b> Impor CSV (Data &gt; From Text/CSV), periksa tipe kolom, tambahkan kolom Omzet = Qty × Harga dan Laba = Qty × (Harga − HPP), lalu Ctrl+T dan beri nama <code>tblJual</code>. <b>Langkah 2 · Sheet terpisah.</b> Buat tiga sheet: <i>Data</i>, <i>Pivot</i> (tempat semua PivotTable), dan <i>Dashboard</i>. Pembaca hanya melihat sheet Dashboard.',
  '<b>Langkah 3 · Pivot.</b> Di sheet Pivot buat: (a) omzet per bulan (Tanggal di-group Months), (b) omzet per produk Top 5 terurut, (c) omzet per kota, (d) omzet per kanal. Beri nama setiap pivot (PivotTable Analyze &gt; PivotTable Name) seperti <code>pvBulan</code>. <b>Langkah 4 · KPI.</b> Di sheet Dashboard, ambil angka utama dengan <code>GETPIVOTDATA</code> atau <code>SUM(tblJual[Omzet])</code>, lalu buat kotak (Insert &gt; Shapes) yang teksnya dihubungkan ke sel (klik kotak, ketik <code>=</code> di bilah rumus, klik sel KPI).',
  '<b>Langkah 5 · PivotChart.</b> Buat grafik dari setiap pivot, pindahkan ke sheet Dashboard (klik kanan &gt; Move Chart), sembunyikan tombol bidang (PivotChart Analyze &gt; Field Buttons &gt; Hide All). <b>Langkah 6 · Slicer.</b> Sisipkan slicer Kota, Kategori, Kanal dan Timeline Tanggal, lalu Report Connections ke semua pivot. <b>Langkah 7 · Rapikan.</b> Matikan gridlines dan headings, samakan warna, sejajarkan ke grid, kunci posisi objek, lalu uji: klik setiap slicer dan pastikan semua angka berubah bersama dan total sama dengan data sumber.'],
  'Struktur workbook\n  Data       → tblJual (Tanggal, No Faktur, Kota, Kanal, Kategori, Produk, Qty, Omzet, Laba)\n  Pivot      → pvBulan, pvProduk, pvKota, pvKanal (sumber: tblJual)\n  Dashboard  → kartu KPI, 4 PivotChart, slicer Kota/Kategori/Kanal, timeline Tanggal\n  Catatan    → definisi metrik, sumber data, tanggal pembaruan\n\nKartu KPI\n  Omzet  =GETPIVOTDATA("Omzet";pvKota!$A$3)\n  Margin =GETPIVOTDATA("Laba";pvKota!$A$3)/GETPIVOTDATA("Omzet";pvKota!$A$3)\n  Teks   ="Omzet "&TEXT(B3/1000000;"#,##0")&" jt, margin "&TEXT(B4;"0%")',
  xld=dict(k='Hasil akhir yang ditiru', n='Dashboard Penjualan Semester 1 2026', d=PV, f=PVF, sl=['Kota', 'Kategori'],
           kpi=[dict(t='Omzet', v='Omzet', f='rp'), dict(t='Laba kotor', v='Laba', f='rp'), dict(t='Margin', ratio=['Laba', 'Omzet'], f='pct'), dict(t='Qty terjual', v='Qty', f='int')],
           ch=[dict(t='Omzet per bulan per kanal', type='col', r='Tanggal', grp='m', v='Omzet', c='Kanal', wide=True, h=240), dict(t='Top 5 produk', type='bar', r='Produk', v='Omzet', sort='desc', top=5, hi=True), dict(t='Laba per kota', type='bar', r='Kota', v='Laba', sort='desc')]),
  pts=['Sheet terpisah: Data, Pivot, Dashboard, Catatan.', 'Pivot bernama + PivotChart + slicer terhubung ke semua pivot.', 'Uji: klik setiap slicer, cocokkan total dengan data sumber.'],
  q=[['Kenapa PivotTable diletakkan di sheet terpisah dari Dashboard?', ['Agar pembaca hanya melihat hasil yang rapi', 'Karena Excel mewajibkannya', 'Agar file lebih kecil'], 0, 'Dashboard bersih, mesin hitung di belakang layar.'],
     ['Cara menampilkan angka sel di dalam kotak Shapes?', ['Pilih kotak, ketik = di bilah rumus, klik selnya', 'Salin-tempel angkanya', 'Tidak bisa'], 0, 'Teks shape bisa ditautkan ke sel.']],
  an='Membangun dashboard itu seperti menata etalase toko: gudang (sheet Data dan Pivot) boleh penuh kardus, tetapi etalase (sheet Dashboard) hanya memajang yang paling penting dengan rapi.'),
       ])
