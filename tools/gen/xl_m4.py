"""Jalur Excel, modul 9-10: Excel di berbagai bidang industri, dan Excel tingkat lanjut di dunia kerja.
Angka di contoh adalah data latihan buatan. Aturan resmi (pajak, upah lembur, BPJS) selalu dicek ke
peraturan terbaru; di sini hanya dipakai sebagai contoh cara menghitung."""
from xl_lib import L, M, T, lab, ex, tab, penjualan, rekam_pivot

PV = rekam_pivot(penjualan())
PVF = {'Tanggal': 'date', 'Omzet': 'rp', 'Laba': 'rp'}

# ---------- Retail & FMCG ----------
RETAIL = [['SKU', 'Produk', 'Stok awal', 'Diterima', 'Terjual (30 hari)', 'Stok akhir', 'Sell-through', 'Hari stok', 'Status'],
          ['KP-01', 'Kopi Gayo 250g', 120, 60, 150, '', '', '', ''], ['TH-01', 'Teh Melati', 300, 0, 96, '', '', '', ''],
          ['SN-01', 'Keripik Singkong', 80, 120, 182, '', '', '', ''], ['SN-02', 'Kacang Mete', 60, 0, 12, '', '', '', ''],
          ['MD-01', 'Madu Hutan 500ml', 40, 24, 51, '', '', '', ''], ['BR-01', 'Beras Organik 5kg', 50, 50, 88, '', '', '', ''],
          ['MY-01', 'Minyak Kelapa 1L', 90, 30, 45, '', '', '', '']]

# ---------- F&B ----------
RESEP = [['Bahan', 'Pakai/porsi (gram)', 'Harga beli/kg', 'Biaya/porsi'],
         ['Nasi', 200, 14000, ''], ['Ayam fillet', 120, 52000, ''], ['Bumbu geprek', 25, 60000, ''], ['Minyak goreng', 30, 18000, ''],
         ['Lalapan', 40, 15000, ''], ['Kemasan', 1, 1500000, ''],
         [], ['HPP per porsi', ''], ['Harga jual', 22000], ['Food cost %', ''], ['Harga jual (target food cost 35%)', ''],
         ['Biaya tetap/bulan', 9000000], ['Porsi impas/bulan', '']]

# ---------- Keuangan ----------
ANGGARAN = [['Akun', 'Jenis', 'Anggaran', 'Realisasi', 'Selisih', 'Selisih %', 'Status'],
            ['Penjualan', 'Pendapatan', 850000000, 912000000, '', '', ''], ['HPP', 'Biaya', 510000000, 566000000, '', '', ''],
            ['Gaji', 'Biaya', 120000000, 118500000, '', '', ''], ['Sewa', 'Biaya', 45000000, 45000000, '', '', ''],
            ['Pemasaran', 'Biaya', 30000000, 41200000, '', '', ''], ['Listrik & air', 'Biaya', 12000000, 10900000, '', '', ''],
            ['Lain-lain', 'Biaya', 8000000, 9600000, '', '', '']]

# ---------- Perbankan ----------
KREDIT = [['Plafon', 50000000, '', 'Bulan', 'Angsuran', 'Bunga', 'Pokok', 'Sisa pokok'],
          ['Bunga/tahun', 0.12, '', 0, '', '', '', ''], ['Tenor (bulan)', 12, '', 1, '', '', '', ''], ['Angsuran/bulan', '', '', 2, '', '', '', ''],
          ['', '', '', 3, '', '', '', ''], ['', '', '', 4, '', '', '', ''], ['', '', '', 5, '', '', '', ''], ['', '', '', 6, '', '', '', '']]

PIUTANG = [['Pelanggan', 'No Faktur', 'Jatuh tempo', 'Sisa tagihan', 'Hari lewat', 'Umur piutang'],
           ['CV Sinar Jaya', 'INV-301', '2026-12-20', 12500000, '', ''], ['Toko Makmur', 'INV-288', '2026-11-28', 4800000, '', ''],
           ['PT Bumi Hijau', 'INV-270', '2026-11-05', 22000000, '', ''], ['UD Sentosa', 'INV-251', '2026-10-12', 7350000, '', ''],
           ['Koperasi Tani', 'INV-232', '2026-09-01', 15900000, '', ''], ['Toko Berkah', 'INV-305', '2026-12-28', 3100000, '', ''],
           ['CV Laut Biru', 'INV-219', '2026-08-15', 9800000, '', '']]

# ---------- HR ----------
HR = [['NIK', 'Nama', 'Divisi', 'Tgl masuk', 'Gaji pokok', 'Jam lembur', 'Hari hadir', 'Masa kerja (th)', 'Upah lembur', 'Kehadiran'],
      ['K001', 'Rina', 'Gudang', '2019-03-11', 5200000, 6, 22, '', '', ''], ['K002', 'Bayu', 'Gudang', '2023-07-01', 4900000, 12, 21, '', '', ''],
      ['K003', 'Sari', 'Sales', '2021-01-18', 6100000, 0, 19, '', '', ''], ['K004', 'Dimas', 'Sales', '2016-09-05', 7400000, 3, 22, '', '', ''],
      ['K005', 'Lia', 'Keuangan', '2024-02-12', 6800000, 4, 20, '', '', ''], ['K006', 'Fajar', 'IT', '2020-11-23', 11500000, 8, 17, '', '', ''],
      ['K007', 'Nanda', 'Gudang', '2025-06-02', 4800000, 15, 22, '', '', '']]

# ---------- Logistik ----------
GUDANG = [['SKU', 'Rata-rata keluar/hari', 'Std dev/hari', 'Lead time (hari)', 'Stok sekarang', 'Safety stock', 'Reorder point', 'Perlu pesan?'],
          ['KP-01', 5, 1.8, 7, 48, '', '', ''], ['TH-01', 3.2, 1.1, 5, 40, '', '', ''], ['SN-01', 6.1, 2.4, 4, 25, '', '', ''],
          ['SN-02', 0.4, 0.3, 10, 48, '', '', ''], ['MD-01', 1.7, 0.9, 14, 20, '', '', ''], ['BR-01', 2.9, 1.0, 3, 9, '', '', '']]

KIRIM = [['Resi', 'Kurir', 'Kota', 'Janji (hari)', 'Aktual (hari)', 'Tepat waktu'],
         ['RS-001', 'Kilat', 'Medan', 2, 2, ''], ['RS-002', 'Hemat', 'Jakarta', 4, 4, ''], ['RS-003', 'Kilat', 'Bandung', 2, 1, ''],
         ['RS-004', 'Kilat', 'Makassar', 3, 4, ''], ['RS-005', 'Hemat', 'Surabaya', 4, 4, ''], ['RS-006', 'Hemat', 'Medan', 4, 3, ''],
         ['RS-007', 'Kilat', 'Jakarta', 2, 2, ''], ['RS-008', 'Hemat', 'Bandung', 4, 6, ''], ['RS-009', 'Kilat', 'Surabaya', 2, 3, ''],
         ['RS-010', 'Hemat', 'Makassar', 5, 5, '']]

# ---------- Marketing ----------
IKLAN = [['Kanal', 'Biaya', 'Impresi', 'Klik', 'Order', 'Omzet', 'CTR', 'CVR', 'CPA', 'ROAS'],
         ['Meta Ads', 6500000, 420000, 6300, 189, 26460000, '', '', '', ''], ['Google Search', 8200000, 96000, 5760, 230, 36800000, '', '', '', ''],
         ['TikTok Ads', 4800000, 610000, 7930, 143, 15730000, '', '', '', ''], ['Marketplace Ads', 5600000, 180000, 4140, 248, 29760000, '', '', '', ''],
         ['Influencer', 7000000, 350000, 2450, 98, 13720000, '', '', '', '']]

# ---------- Manufaktur ----------
OEE = [['Mesin', 'Waktu rencana (menit)', 'Downtime (menit)', 'Kecepatan ideal (unit/menit)', 'Output total', 'Reject', 'Availability', 'Performance', 'Quality', 'OEE'],
       ['Mixer A', 480, 45, 12, 4650, 93, '', '', '', ''], ['Mixer B', 480, 110, 12, 3980, 60, '', '', '', ''],
       ['Oven 1', 480, 20, 8, 3400, 170, '', '', '', ''], ['Packing 1', 480, 35, 15, 6120, 31, '', '', '', '']]

# ---------- Pendidikan & kesehatan ----------
NILAI = [['Siswa', 'Tugas', 'UTS', 'UAS', 'Praktik', 'Nilai akhir', 'Predikat', 'Peringkat'],
         ['Ayu', 88, 79, 84, 90, '', '', ''], ['Bima', 72, 65, 70, 80, '', '', ''], ['Citra', 95, 91, 89, 93, '', '', ''],
         ['Deni', 60, 58, 66, 70, '', '', ''], ['Eka', 81, 85, 78, 75, '', '', ''], ['Fikri', 90, 70, 74, 88, '', '', ''],
         [], ['Bobot', 0.2, 0.25, 0.35, 0.2]]

RS = [['Bangsal', 'Tempat tidur', 'Hari rawat (bulan ini)', 'Pasien keluar', 'Hari dalam bulan', 'BOR', 'ALOS', 'Status'],
      ['Penyakit Dalam', 40, 1032, 196, 30, '', '', ''], ['Bedah', 30, 594, 132, 30, '', '', ''], ['Anak', 24, 418, 121, 30, '', '', ''],
      ['Kebidanan', 20, 512, 168, 30, '', '', ''], ['ICU', 8, 222, 31, 30, '', '', '']]


M9 = M('Excel di berbagai bidang industri', 'Profesional',
       'Kasus nyata per industri: retail dan FMCG, F&B dan UMKM, keuangan dan akuntansi, perbankan, HR dan payroll, logistik, marketing digital, manufaktur, kesehatan dan pendidikan. Setiap pelajaran memuat KPI yang dipakai di industri itu dan lab untuk mencobanya.',
       [
L('Retail dan FMCG: stok, sell-through, dan hari stok', [
  'Di perusahaan ritel (minimarket, toko modern, distributor FMCG seperti makanan dan minuman kemasan), Excel dipakai setiap hari oleh <b>merchandiser</b>, <b>admin stok</b>, dan <b>category analyst</b>. Pertanyaan utamanya: produk mana yang laku, mana yang menumpuk, dan kapan harus memesan lagi.',
  '<b>Stok akhir</b> = stok awal + barang diterima − terjual. <b>Sell-through rate</b> = terjual ÷ (stok awal + diterima): persentase barang yang berhasil dijual dari yang tersedia. Di fashion, sell-through di bawah 40% dalam sebulan biasanya tanda harus diskon. <b>Hari stok</b> (days of cover) = stok akhir ÷ rata-rata terjual per hari: berapa hari lagi stok habis jika penjualan tetap.',
  'Aturan status sederhana yang sering dipakai: hari stok di bawah 7 → <i>Pesan ulang</i>; di atas 60 → <i>Overstock</i> (modal tertahan, risiko kedaluwarsa); di antaranya → <i>Aman</i>. Ambang ini berbeda per perusahaan dan per kategori, jadi simpan di sel terpisah.',
  'Analisis lanjutan yang sering diminta: <b>analisis ABC</b> (20% produk yang menyumbang 80% omzet diberi kelas A dan dijaga stoknya), <b>GMROI</b> (laba kotor ÷ rata-rata nilai stok), dan perbandingan <b>like-for-like</b> antar toko yang sudah buka minimal setahun.'],
  ex(RETAIL, [('=C2+D2-E2', 'stok akhir Kopi Gayo', 'int'), ('=E2/(C2+D2)', 'sell-through', 'pct'), ('=(C2+D2-E2)/(E2/30)', 'hari stok', 'dec2'), ('=(C5+D5-E5)/(E5/30)', 'hari stok Kacang Mete', 'dec2')], w=34),
  xl=lab(RETAIL, [
    T('Di <code>F2</code>, hitung stok akhir = stok awal + diterima − terjual. Isi ke bawah sampai F8.', 'F2', '=C2+D2-E2', fill='F2:F8'),
    T('Di <code>G2</code>, hitung sell-through = terjual ÷ (stok awal + diterima). Isi ke bawah.', 'G2', '=E2/(C2+D2)', fill='G2:G8'),
    T('Di <code>H2</code>, hitung hari stok = stok akhir ÷ (terjual ÷ 30), bulatkan 0 desimal dengan ROUND. Isi ke bawah.', 'H2', '=ROUND(F2/(E2/30);0)', fill='H2:H8', need=['ROUND']),
    T('Di <code>I2</code>, beri status: <code>"Pesan ulang"</code> jika hari stok &lt; 7, <code>"Overstock"</code> jika &gt; 60, selain itu <code>"Aman"</code>. Pakai IFS. Isi ke bawah.', 'I2', '=IFS(H2<7;"Pesan ulang";H2>60;"Overstock";TRUE;"Aman")', fill='I2:I8', need=['IFS']),
    T('Di <code>L2</code>, hitung berapa SKU berstatus Overstock dengan COUNTIF.', 'L2', '=COUNTIF(I2:I8;"Overstock")', need=['COUNTIF'])],
    f={'G': 'pct', 'H': 'int'}, x={'K2': 'Overstock'}, n='stok-retail.xlsx', w={'B': 140}),
  pts=['Stok akhir = awal + terima − jual.', 'Sell-through = terjual ÷ tersedia; hari stok = stok ÷ penjualan harian.', 'Status Pesan ulang / Aman / Overstock dengan IFS; ambang di sel terpisah.'],
  q=[['Stok akhir 48, rata-rata terjual 6 per hari. Hari stok?', ['8 hari', '288 hari', '42 hari'], 0, '48 ÷ 6.'],
     ['Sell-through rendah dan hari stok 120 hari berarti?', ['Produk menumpuk, pertimbangkan promo atau stop pesan', 'Produk sangat laku', 'Harus pesan lebih banyak'], 0, 'Modal tertahan di stok.']],
  an='Hari stok itu seperti indikator bensin: bukan berapa liter yang tersisa, tetapi berapa kilometer lagi mobil bisa jalan dengan cara menyetir yang sama.',
  ist=[('Sell-through rate', 'Persentase unit terjual dari unit yang tersedia dalam satu periode.'), ('Days of cover', 'Hari stok: berapa hari stok cukup untuk penjualan rata-rata.'), ('ABC analysis', 'Klasifikasi produk berdasarkan kontribusi omzet (A terbesar).'), ('SKU', 'Stock keeping unit: kode unik setiap varian produk.'), ('GMROI', 'Gross margin return on inventory: laba kotor ÷ rata-rata nilai stok.')]),

L('F&B dan UMKM: HPP resep, food cost, dan titik impas', [
  'Pemilik kedai, katering, dan UMKM kuliner sering menentukan harga jual dengan perasaan. Excel membantu menghitung <b>HPP per porsi</b> (harga pokok penjualan) dari resep: untuk setiap bahan, biaya per porsi = pemakaian (gram) ÷ 1.000 × harga beli per kg.',
  '<b>Food cost %</b> = HPP per porsi ÷ harga jual. Banyak restoran menargetkan 28-35%. Jika targetnya 35%, harga jual minimal = HPP ÷ 35%, lalu dibulatkan ke atas ke kelipatan Rp500 atau Rp1.000 agar mudah dibayar: <code>=ROUNDUP(B9/0,35/500;0)*500</code> atau <code>=CEILING(B9/0,35;500)</code>.',
  '<b>Titik impas</b> (break-even) per bulan = biaya tetap (sewa, gaji, listrik) ÷ (harga jual − HPP per porsi). Bagi lagi dengan 26 hari kerja untuk target porsi harian. Model ini bisa dipakai untuk menguji: bagaimana jika harga ayam naik 10%? Cukup ubah satu sel harga beli.',
  'Catatan: kemasan dihitung per buah, jadi di lab pemakaiannya 1 "gram" dengan harga per 1.000 buah. Trik ini menjaga satu rumus tetap berlaku untuk semua baris.'],
  ex(RESEP, [('=B3/1000*C3', 'biaya ayam per porsi', 'rp'), ('=B2/1000*C2', 'biaya nasi per porsi', 'rp'), ('=CEILING(12000/0.35;500)', 'harga jual jika HPP 12.000', 'rp'), ('=9000000/(22000-12000)', 'porsi impas jika HPP 12.000', 'int')], w=30),
  xl=lab(RESEP, [
    T('Di <code>D2</code>, hitung biaya per porsi = pakai ÷ 1000 × harga beli per kg. Isi ke bawah sampai D7.', 'D2', '=B2/1000*C2', fill='D2:D7'),
    T('Di <code>B9</code>, jumlahkan HPP per porsi.', 'B9', '=SUM(D2:D7)', need=['SUM']),
    T('Di <code>B11</code>, hitung food cost % = HPP ÷ harga jual.', 'B11', '=B9/B10'),
    T('Di <code>B12</code>, hitung harga jual agar food cost 35%, dibulatkan ke atas ke kelipatan 500 dengan CEILING (atau ROUNDUP(…/500;0)*500).', 'B12', '=CEILING(B9/0.35;500)', need=[['CEILING', 'ROUNDUP']]),
    T('Di <code>B14</code>, hitung porsi impas per bulan = biaya tetap ÷ (harga jual − HPP), bulatkan ke atas.', 'B14', '=ROUNDUP(B13/(B10-B9);0)', need=['ROUNDUP'])],
    f={'C': 'rp', 'D': 'rp', 'B': 'rp'}, cf={'B2': 'int', 'B3': 'int', 'B4': 'int', 'B5': 'int', 'B6': 'int', 'B7': 'int', 'B11': 'pct', 'B14': 'int'}, n='hpp-ayam-geprek.xlsx', w={'A': 210}),
  pts=['Biaya per porsi = pemakaian ÷ 1000 × harga per kg.', 'Food cost % = HPP ÷ harga jual; harga minimal = HPP ÷ target.', 'Porsi impas = biaya tetap ÷ (harga − HPP).'],
  q=[['HPP Rp10.000, target food cost 40%. Harga jual minimal?', ['Rp25.000', 'Rp14.000', 'Rp4.000'], 0, '10.000 ÷ 0,4.'],
     ['=CEILING(23180;500) menghasilkan?', ['23.500', '23.000', '23.180'], 0, 'Dibulatkan ke atas ke kelipatan 500.']],
  an='Menghitung HPP resep itu seperti membaca struk belanja satu piring: setiap bahan punya harga, dan totalnya menentukan apakah piring itu menghasilkan untung.',
  ist=[('HPP / COGS', 'Harga pokok penjualan: biaya langsung untuk membuat produk.'), ('Food cost %', 'HPP makanan ÷ harga jual; umumnya 28-35%.'), ('Contribution margin', 'Harga jual − biaya variabel per unit; menutup biaya tetap.'), ('BEP', 'Break-even point: volume saat laba = 0.')]),

L('Keuangan dan akuntansi: laba rugi dan anggaran vs realisasi', [
  'Staf finance, accounting, dan FP&amp;A (financial planning &amp; analysis) setiap bulan menyusun <b>laporan anggaran vs realisasi</b> (budget vs actual): berapa yang direncanakan, berapa yang terjadi, selisihnya, dan penjelasannya. Laporan ini dibahas di rapat bulanan direksi.',
  '<b>Selisih</b> (variance) = realisasi − anggaran. <b>Selisih %</b> = selisih ÷ anggaran. Hati-hati menafsirkan tanda: untuk <i>pendapatan</i>, realisasi di atas anggaran itu baik (favorable); untuk <i>biaya</i>, realisasi di atas anggaran itu buruk (unfavorable). Karena itu status dihitung dengan IF yang melihat jenis akunnya.',
  'Dari data yang sama bisa disusun <b>laba rugi sederhana</b>: laba kotor = penjualan − HPP; <b>gross margin</b> = laba kotor ÷ penjualan; laba operasional = laba kotor − biaya operasional. Rasio lain yang sering diminta: <b>net profit margin</b>, <b>current ratio</b> (aset lancar ÷ liabilitas lancar), dan <b>DSO</b> (rata-rata hari piutang tertagih).',
  'Praktik baik di tim keuangan: satu sheet input dari sistem akuntansi (export), satu sheet mapping akun, satu sheet laporan yang semuanya rumus; tidak ada angka yang diketik manual di laporan; dan baris <b>cek</b> yang memastikan total laporan sama dengan total data (hasilnya harus TRUE atau selisih 0).'],
  ex(ANGGARAN, [('=D2-C2', 'selisih penjualan', 'rp'), ('=(D2-C2)/C2', 'selisih % penjualan', 'pct'), ('=D2-D3', 'laba kotor', 'rp'), ('=(D2-D3)/D2', 'gross margin', 'pct'), ('=D2-SUM(D3:D8)', 'laba operasional', 'rp')], w=26),
  xl=lab(ANGGARAN, [
    T('Di <code>E2</code>, hitung selisih = realisasi − anggaran. Isi ke bawah sampai E8.', 'E2', '=D2-C2', fill='E2:E8'),
    T('Di <code>F2</code>, hitung selisih % = selisih ÷ anggaran. Isi ke bawah.', 'F2', '=E2/C2', fill='F2:F8'),
    T('Di <code>G2</code>, tulis status: jika jenisnya "Pendapatan", <code>"Baik"</code> bila selisih ≥ 0; jika "Biaya", <code>"Baik"</code> bila selisih ≤ 0; selain itu <code>"Perlu dijelaskan"</code>. Isi ke bawah.', 'G2', '=IF(B2="Pendapatan";IF(E2>=0;"Baik";"Perlu dijelaskan");IF(E2<=0;"Baik";"Perlu dijelaskan"))', fill='G2:G8', need=['IF'], h='IF bertingkat: =IF(B2="Pendapatan";IF(E2>=0;…);IF(E2<=0;…))'),
    T('Di <code>J2</code>, hitung laba operasional realisasi = pendapatan − total biaya, dengan SUMIF berdasarkan kolom Jenis.', 'J2', '=SUMIF(B2:B8;"Pendapatan";D2:D8)-SUMIF(B2:B8;"Biaya";D2:D8)', need=['SUMIF']),
    T('Di <code>J3</code>, hitung gross margin realisasi = (penjualan − HPP) ÷ penjualan.', 'J3', '=(D2-D3)/D2'),
    T('Di <code>J4</code>, buat sel cek: apakah total selisih (E2:E8) sama dengan total realisasi − total anggaran? Hasilnya harus TRUE.', 'J4', '=SUM(E2:E8)=SUM(D2:D8)-SUM(C2:C8)', need=['SUM'])],
    f={'C': 'rp', 'D': 'rp', 'E': 'rp', 'F': 'pct', 'J': 'rp'}, cf={'J3': 'pct', 'J4': 'raw'}, x={'I2': 'Laba operasional', 'I3': 'Gross margin', 'I4': 'Cek selisih'}, n='anggaran-vs-realisasi.xlsx', w={'A': 110, 'G': 130, 'I': 130}),
  pts=['Variance = realisasi − anggaran; variance % = variance ÷ anggaran.', 'Pendapatan naik = baik; biaya naik = buruk, jadi status dengan IF menurut jenis.', 'Selalu ada sel cek yang membandingkan total laporan dengan data.'],
  q=[['Anggaran pemasaran 30 juta, realisasi 41,2 juta. Status yang tepat?', ['Unfavorable, perlu dijelaskan', 'Favorable', 'Tidak bisa ditentukan'], 0, 'Biaya melebihi anggaran.'],
     ['Gross margin dihitung dengan?', ['(Penjualan − HPP) ÷ penjualan', 'Penjualan ÷ HPP', 'Laba bersih ÷ aset'], 0, 'Laba kotor dibagi penjualan.']],
  an='Laporan anggaran vs realisasi itu seperti membandingkan daftar belanja dengan struk kasir: selisihnya tidak selalu salah, tetapi harus bisa dijelaskan.',
  ist=[('Variance analysis', 'Analisis selisih anggaran dan realisasi beserta penyebabnya.'), ('Favorable / unfavorable', 'Selisih yang menguntungkan / merugikan laba.'), ('FP&A', 'Financial planning & analysis: tim perencanaan dan analisis keuangan.'), ('Gross margin', 'Laba kotor ÷ penjualan.'), ('Reconciliation', 'Rekonsiliasi: mencocokkan dua sumber angka sampai selisihnya nol atau terjelaskan.')]),

L('Perbankan dan pembiayaan: angsuran, jadwal kredit, dan umur piutang', [
  'Analis kredit di bank, BPR, koperasi, leasing, dan fintech memakai Excel untuk simulasi pinjaman. <code>PMT(bunga_per_periode; jumlah_periode; pokok)</code> menghitung angsuran tetap (metode anuitas). Bunga tahunan dibagi 12 untuk angsuran bulanan. Hasil PMT negatif karena uang keluar dari peminjam, jadi tambahkan tanda minus di depan pokok atau di depan PMT.',
  '<b>Jadwal angsuran</b> (amortisasi) memecah setiap angsuran menjadi <i>bunga</i> (sisa pokok × bunga bulanan) dan <i>pokok</i> (angsuran − bunga). Sisa pokok berkurang setiap bulan. Di awal tenor porsi bunga besar, di akhir tenor porsi pokok yang besar.',
  'Di bagian penagihan (collection) dan finance perusahaan dagang, laporan <b>umur piutang</b> (aging) mengelompokkan tagihan menurut berapa hari sudah lewat jatuh tempo: <i>Belum jatuh tempo</i>, <i>1-30</i>, <i>31-60</i>, <i>61-90</i>, dan <i>&gt;90 hari</i>. Semakin tua, semakin besar risiko tidak tertagih dan biasanya dicadangkan (CKPN).',
  'Catatan: suku bunga dan biaya di contoh hanyalah angka latihan. Produk pinjaman sungguhan juga punya biaya provisi, administrasi, dan asuransi yang memengaruhi bunga efektif.'],
  ex(KREDIT, [('=PMT(B2/12;B3;-B1)', 'angsuran 50 jt, 12%/th, 12 bln', 'rp'), ('=B1*B2/12', 'bunga bulan pertama', 'rp'), ('=PMT(B2/12;B3;-B1)-B1*B2/12', 'pokok bulan pertama', 'rp'), ('=PMT(B2/12;B3;-B1)*B3-B1', 'total bunga setahun', 'rp')], w=34),
  xl=lab(KREDIT, [
    T('Di <code>B4</code>, hitung angsuran per bulan dengan PMT (bunga ÷ 12, tenor, plafon diberi minus).', 'B4', '=PMT(B2/12;B3;-B1)', need=['PMT']),
    T('Di <code>H2</code>, sisa pokok bulan 0 = plafon (rujuk B1 dengan sel terkunci).', 'H2', '=$B$1', abs=True),
    T('Di <code>E3</code>, angsuran bulan 1 = B4 terkunci. Isi ke bawah sampai E8.', 'E3', '=$B$4', fill='E3:E8', abs=True),
    T('Di <code>F3</code>, bunga = sisa pokok bulan sebelumnya × bunga ÷ 12. Kunci B2, isi ke bawah.', 'F3', '=H2*$B$2/12', fill='F3:F8', abs=True),
    T('Di <code>G3</code>, pokok = angsuran − bunga. Isi ke bawah.', 'G3', '=E3-F3', fill='G3:G8'),
    T('Di <code>H3</code>, sisa pokok = sisa sebelumnya − pokok. Isi ke bawah sampai H8 dan lihat sisa pokok menurun.', 'H3', '=H2-G3', fill='H3:H8')],
    f={'B': 'rp', 'E': 'rp', 'F': 'rp', 'G': 'rp', 'H': 'rp'}, cf={'B2': 'pct', 'B3': 'int'}, n='simulasi-kredit.xlsx', w={'A': 120}),
  so=[('Laporan umur piutang per 31 Desember 2026: hitung hari lewat jatuh tempo dan kelompoknya.',
       'Hari lewat = tanggal laporan − jatuh tempo (negatif berarti belum jatuh tempo). Kelompokkan dengan IFS dari batas terkecil.',
       'H1  2026-12-31                         (tanggal laporan)\nE2  =MAX(0;$H$1-C2)                   → hari lewat (0 jika belum jatuh tempo)\nF2  =IFS(E2=0;"Belum jatuh tempo";E2<=30;"1-30";E2<=60;"31-60";E2<=90;"61-90";TRUE;">90")\nRingkasan: =SUMIFS(D:D;F:F;"61-90")    → total piutang di kelompok 61-90 hari')],
  pts=['PMT(bunga/12; tenor; -pokok) untuk angsuran anuitas.', 'Bunga = sisa pokok × bunga bulanan; pokok = angsuran − bunga.', 'Aging piutang: hari lewat = tanggal laporan − jatuh tempo, kelompok dengan IFS.'],
  q=[['Bunga 12% per tahun untuk angsuran bulanan, argumen bunga PMT?', ['12%/12', '12%', '12%×12'], 0, 'Bunga per periode.'],
     ['Di awal tenor anuitas, porsi angsuran terbesar adalah?', ['Bunga', 'Pokok', 'Sama besar'], 0, 'Sisa pokok masih besar.']],
  an='Jadwal angsuran itu seperti menguras bak air sambil keran bunga masih menetes: awalnya air banyak sehingga tetesan bunga besar, makin lama makin kecil.',
  ist=[('Anuitas', 'Angsuran tetap setiap periode; komposisi bunga dan pokok berubah.'), ('Amortization schedule', 'Tabel rincian bunga, pokok, dan sisa pinjaman per periode.'), ('Aging report', 'Laporan umur piutang berdasarkan hari lewat jatuh tempo.'), ('NPL', 'Non-performing loan: kredit bermasalah (umumnya tunggakan > 90 hari).'), ('CKPN', 'Cadangan kerugian penurunan nilai piutang/kredit.')]),

L('HR dan payroll: masa kerja, lembur, dan kehadiran', [
  'Tim HR (human resources) dan payroll memakai Excel untuk data karyawan, rekap absensi, dan perhitungan gaji sebelum diunggah ke sistem. <code>DATEDIF(tgl_masuk; tgl_laporan; "Y")</code> menghitung masa kerja dalam tahun penuh, berguna untuk cuti tambahan, penghargaan masa kerja, atau perhitungan pesangon.',
  'Lembur dihitung dari upah per jam. Pada contoh ini upah per jam = gaji pokok ÷ 173, dan setiap jam lembur dibayar 1,5 kali upah per jam. Aturan sebenarnya di Indonesia lebih rinci (jam pertama dan jam berikutnya berbeda, hari libur berbeda) dan bisa berubah, jadi selalu cocokkan dengan peraturan terbaru dan kebijakan perusahaan sebelum dipakai.',
  '<b>Tingkat kehadiran</b> = hari hadir ÷ hari kerja. Metrik HR lain yang sering diminta di dashboard: <b>turnover rate</b> (karyawan keluar ÷ rata-rata jumlah karyawan), <b>absenteeism rate</b>, rata-rata masa kerja per divisi, dan <b>time to hire</b>.',
  'Data karyawan bersifat rahasia. Praktik baik: lindungi sheet gaji dengan password, pisahkan file gaji dari file absensi, dan jangan pernah mengunggah data asli karyawan ke portofolio; pakai data buatan seperti di lab ini.'],
  ex(HR, [('=DATEDIF(D2;DATE(2026;12;31);"Y")', 'masa kerja Rina', None), ('=E2/173', 'upah per jam Rina', 'rp'), ('=ROUND(F2*1.5*E2/173;0)', 'upah lembur 6 jam (contoh)', 'rp'), ('=G6/22', 'kehadiran Fajar', 'pct')], w=36),
  xl=lab(HR, [
    T('Di <code>H2</code>, hitung masa kerja dalam tahun penuh sampai tanggal laporan di <code>M1</code> dengan DATEDIF. Kunci M1, isi ke bawah sampai H8.', 'H2', '=DATEDIF(D2;$M$1;"Y")', fill='H2:H8', need=['DATEDIF'], abs=True),
    T('Di <code>I2</code>, hitung upah lembur = jam lembur × 1,5 × gaji pokok ÷ 173, dibulatkan 0 desimal. Isi ke bawah.', 'I2', '=ROUND(F2*1.5*E2/173;0)', fill='I2:I8', need=['ROUND']),
    T('Di <code>J2</code>, hitung kehadiran = hari hadir ÷ hari kerja di <code>M2</code> (kunci). Isi ke bawah.', 'J2', '=G2/$M$2', fill='J2:J8', abs=True),
    T('Di <code>M4</code>, hitung jumlah karyawan dengan kehadiran di bawah 90%.', 'M4', '=COUNTIF(J2:J8;"<0.9")', need=['COUNTIF']),
    T('Di <code>M5</code>, hitung rata-rata masa kerja karyawan divisi Gudang dengan AVERAGEIF.', 'M5', '=AVERAGEIF(C2:C8;"Gudang";H2:H8)', need=['AVERAGEIF'])],
    f={'D': 'date', 'E': 'rp', 'I': 'rp', 'J': 'pct'}, cf={'M1': 'date', 'M5': 'dec2'}, x={'L1': 'Tanggal laporan', 'M1': '2026-12-31', 'L2': 'Hari kerja', 'M2': 22, 'L4': 'Hadir < 90%', 'L5': 'Rata masa kerja Gudang'}, n='rekap-hr.xlsx', w={'L': 150}),
  pts=['DATEDIF(masuk; laporan; "Y") untuk masa kerja.', 'Lembur dari upah per jam; cocokkan dengan peraturan terbaru.', 'Kehadiran = hadir ÷ hari kerja; data karyawan wajib dirahasiakan.'],
  q=[['Fungsi untuk menghitung masa kerja dalam tahun penuh?', ['DATEDIF(…;…;"Y")', 'YEAR(…)', 'NETWORKDAYS'], 0, 'DATEDIF dengan satuan "Y".'],
     ['Data apa yang sebaiknya dipakai di portofolio HR?', ['Data buatan atau yang sudah dianonimkan', 'Data gaji asli kantor', 'Data karyawan teman'], 0, 'Data pribadi tidak boleh dibagikan.']],
  an='Rekap HR itu seperti buku absen kelas yang juga menghitung uang saku: satu salah ketik tanggal bisa membuat banyak angka ikut salah, jadi rumusnya harus rapi.',
  ist=[('Payroll', 'Proses perhitungan dan pembayaran gaji.'), ('Turnover rate', 'Persentase karyawan yang keluar dalam suatu periode.'), ('Headcount', 'Jumlah karyawan.'), ('Absenteeism', 'Tingkat ketidakhadiran.'), ('HRIS', 'Human resource information system: sistem data karyawan.')]),

L('Logistik dan gudang: safety stock, reorder point, dan ketepatan kirim', [
  'Di gudang, distribusi, dan supply chain, dua pertanyaan penting adalah <b>kapan memesan</b> dan <b>berapa cadangan</b>. <b>Safety stock</b> (stok pengaman) melindungi dari permintaan yang naik-turun. Rumus yang umum dipakai: Z × simpangan baku permintaan harian × akar lead time, dengan Z = 1,65 untuk tingkat layanan sekitar 95%.',
  '<b>Reorder point</b> (ROP) = rata-rata permintaan harian × lead time + safety stock. Saat stok menyentuh angka ini, pesanan harus dikirim ke pemasok. Fungsi <code>SQRT</code> menghitung akar, <code>ROUNDUP</code> membulatkan ke atas karena barang tidak bisa dipesan setengah.',
  'Untuk pengiriman, KPI utamanya <b>OTD</b> (on-time delivery): persentase kiriman yang tiba sesuai janji. Hitung dengan kolom bantu (aktual ≤ janji) lalu COUNTIFS per kurir. Metrik lain: <b>OTIF</b> (on time in full), <b>lead time</b> rata-rata, <b>fill rate</b>, dan biaya kirim per kg.',
  'Perbandingan per kurir atau per kota ini paling cepat dibaca dengan PivotTable atau grafik batang terurut.'],
  ex(GUDANG, [('=ROUNDUP(1.65*C2*SQRT(D2);0)', 'safety stock KP-01', 'int'), ('=ROUNDUP(B2*D2+1.65*C2*SQRT(D2);0)', 'reorder point KP-01', 'int'), ('=SQRT(16)', None, None)], w=40),
  xl=lab(GUDANG, [
    T('Di <code>F2</code>, hitung safety stock = Z (sel <code>K1</code>, kunci) × std dev × akar lead time, bulatkan ke atas. Isi ke bawah sampai F7.', 'F2', '=ROUNDUP($K$1*C2*SQRT(D2);0)', fill='F2:F7', need=['SQRT', 'ROUNDUP'], abs=True),
    T('Di <code>G2</code>, hitung reorder point = rata-rata × lead time + safety stock, bulatkan ke atas. Isi ke bawah.', 'G2', '=ROUNDUP(B2*D2+F2;0)', fill='G2:G7', need=['ROUNDUP']),
    T('Di <code>H2</code>, tulis <code>"Pesan"</code> jika stok sekarang ≤ reorder point, selain itu kosong. Isi ke bawah.', 'H2', '=IF(E2<=G2;"Pesan";"")', fill='H2:H7')],
    cf={'K1': 'dec2'}, x={'J1': 'Z (95%)', 'K1': 1.65}, n='reorder-point.xlsx', w={'B': 140}),
  so=[('Dari data pengiriman, hitung persentase tepat waktu (OTD) kurir Kilat.',
       'Kolom bantu F: =IF(E2<=D2;1;0). Lalu bagi jumlah tepat waktu dengan jumlah kiriman kurir itu.',
       'F2  =IF(E2<=D2;1;0)                         isi ke bawah\nOTD Kilat  =SUMIFS(F2:F11;B2:B11;"Kilat")/COUNTIF(B2:B11;"Kilat")   → 60%\nOTD Hemat  =SUMIFS(F2:F11;B2:B11;"Hemat")/COUNTIF(B2:B11;"Hemat")   → 80%\nTanpa kolom bantu (365): =SUMPRODUCT((B2:B11="Kilat")*(E2:E11<=D2:D11))/COUNTIF(B2:B11;"Kilat")')],
  pts=['Safety stock ≈ Z × std dev × √lead time.', 'Reorder point = permintaan harian × lead time + safety stock.', 'OTD = kiriman tepat waktu ÷ total kiriman.'],
  q=[['Permintaan 10/hari, lead time 5 hari, safety stock 20. Reorder point?', ['70', '50', '200'], 0, '10 × 5 + 20.'],
     ['Kenapa hasil reorder point dibulatkan ke atas?', ['Barang tidak bisa dipesan pecahan dan lebih aman berlebih sedikit', 'Agar angkanya bagus', 'Karena SQRT'], 0, 'Pembulatan ke bawah berisiko kehabisan stok.']],
  an='Reorder point itu seperti mengisi ulang galon saat tersisa seperempat, bukan saat sudah kosong, karena tukang galon butuh waktu untuk datang.',
  ist=[('Lead time', 'Waktu dari pesan ke pemasok sampai barang tiba.'), ('Safety stock', 'Stok cadangan untuk menahan lonjakan permintaan atau keterlambatan.'), ('OTD / OTIF', 'On-time delivery / on time in full.'), ('Fill rate', 'Persentase permintaan yang terpenuhi dari stok.'), ('FIFO / FEFO', 'First in first out / first expired first out: urutan pengeluaran barang.')]),

L('Marketing digital dan e-commerce: CTR, konversi, CPA, dan ROAS', [
  'Digital marketer dan analis e-commerce menarik data dari Meta Ads, Google Ads, TikTok Ads, dan dashboard marketplace ke Excel untuk membandingkan kanal. Metrik dasarnya berurutan seperti corong (<b>funnel</b>): impresi → klik → order.',
  '<b>CTR</b> (click-through rate) = klik ÷ impresi: seberapa menarik iklannya. <b>CVR</b> (conversion rate) = order ÷ klik: seberapa meyakinkan halaman produknya. <b>CPA</b> (cost per acquisition) = biaya ÷ order: biaya untuk satu pembeli. <b>ROAS</b> (return on ad spend) = omzet ÷ biaya iklan: ROAS 4 berarti setiap Rp1 iklan menghasilkan Rp4 omzet.',
  'ROAS tinggi belum tentu untung: jika margin kotor 30%, ROAS impas = 1 ÷ 30% ≈ 3,3. Di bawah angka itu iklan justru merugi. Metrik lanjutan: <b>CAC</b> (biaya akuisisi pelanggan baru, termasuk biaya non-iklan), <b>LTV</b> (nilai pelanggan sepanjang masa), <b>AOV</b> (rata-rata nilai order), dan <b>retention/repeat rate</b>.',
  'Laporan kanal yang baik memakai <b>format tabel kondisional</b> (color scale di kolom ROAS) dan satu kesimpulan: kanal mana yang dinaikkan anggarannya, mana yang dievaluasi.'],
  ex(IKLAN, [('=D2/C2', 'CTR Meta Ads', 'pct2'), ('=E2/D2', 'CVR Meta Ads', 'pct2'), ('=B2/E2', 'CPA Meta Ads', 'rp'), ('=F2/B2', 'ROAS Meta Ads', 'dec2'), ('=1/0.3', 'ROAS impas jika margin 30%', 'dec2')], w=26),
  xl=lab(IKLAN, [
    T('Di <code>G2</code>, hitung CTR = klik ÷ impresi. Isi ke bawah sampai G6.', 'G2', '=D2/C2', fill='G2:G6'),
    T('Di <code>H2</code>, hitung CVR = order ÷ klik. Isi ke bawah.', 'H2', '=E2/D2', fill='H2:H6'),
    T('Di <code>I2</code>, hitung CPA = biaya ÷ order. Isi ke bawah.', 'I2', '=B2/E2', fill='I2:I6'),
    T('Di <code>J2</code>, hitung ROAS = omzet ÷ biaya, bulatkan 2 desimal. Isi ke bawah.', 'J2', '=ROUND(F2/B2;2)', fill='J2:J6', need=['ROUND']),
    T('Di <code>M2</code>, tampilkan nama kanal dengan ROAS tertinggi memakai XLOOKUP dan MAX (atau INDEX+MATCH).', 'M2', '=XLOOKUP(MAX(J2:J6);J2:J6;A2:A6)', need=['MAX']),
    T('Di <code>M3</code>, hitung ROAS gabungan semua kanal = total omzet ÷ total biaya (bukan rata-rata ROAS).', 'M3', '=SUM(F2:F6)/SUM(B2:B6)', need=['SUM'])],
    f={'B': 'rp', 'C': 'int', 'D': 'int', 'F': 'rp', 'G': 'pct2', 'H': 'pct2', 'I': 'rp', 'J': 'dec2'}, cf={'M3': 'dec2'}, x={'L2': 'ROAS tertinggi', 'L3': 'ROAS gabungan'}, n='performa-iklan.xlsx', w={'A': 120, 'L': 110}),
  pts=['Funnel: impresi → klik (CTR) → order (CVR).', 'CPA = biaya ÷ order; ROAS = omzet ÷ biaya.', 'ROAS impas = 1 ÷ margin; rasio gabungan dari total, bukan rata-rata rasio.'],
  q=[['Biaya 5 juta, omzet 20 juta. ROAS?', ['4', '0,25', '15 juta'], 0, '20 ÷ 5.'],
     ['Kenapa ROAS gabungan dihitung dari total omzet ÷ total biaya, bukan AVERAGE kolom ROAS?', ['Rata-rata rasio mengabaikan besar anggaran tiap kanal', 'AVERAGE tidak bisa untuk desimal', 'Hasilnya pasti sama'], 0, 'Kanal kecil berbobot sama dengan kanal besar jika dirata-rata.']],
  an='Funnel marketing itu seperti corong minyak: banyak yang masuk di atas (impresi), sedikit yang keluar di bawah (order); tugas marketer adalah memperlebar lubang di setiap tingkat.',
  ist=[('CTR', 'Click-through rate: klik ÷ impresi.'), ('CVR', 'Conversion rate: konversi ÷ klik atau ÷ kunjungan.'), ('CPA / CAC', 'Biaya per akuisisi / biaya akuisisi pelanggan.'), ('ROAS', 'Return on ad spend: omzet ÷ biaya iklan.'), ('AOV', 'Average order value: omzet ÷ jumlah order.'), ('LTV', 'Lifetime value: total nilai seorang pelanggan selama berlangganan/berbelanja.')]),

L('Manufaktur: OEE, tingkat cacat, dan produktivitas', [
  'Di pabrik, supervisor produksi dan staf PPIC (production planning &amp; inventory control) memantau mesin dengan <b>OEE</b> (overall equipment effectiveness). OEE = <b>Availability</b> × <b>Performance</b> × <b>Quality</b>. OEE kelas dunia sering disebut sekitar 85%; banyak pabrik berada di 40-60%.',
  '<b>Availability</b> = (waktu rencana − downtime) ÷ waktu rencana: berapa persen waktu mesin benar-benar berjalan. <b>Performance</b> = output total ÷ (waktu berjalan × kecepatan ideal): seberapa cepat dibanding kemampuan idealnya. <b>Quality</b> = (output − reject) ÷ output: berapa persen produk yang lolos.',
  'Dengan memisahkan tiga faktor, terlihat sumber masalahnya: Mixer B rendah karena downtime (perawatan), Oven 1 rendah karena reject (kualitas). Laporan produksi juga sering memuat <b>defect rate</b> dalam PPM (parts per million), <b>yield</b>, dan <b>Pareto</b> penyebab cacat (grafik batang terurut + garis persentase kumulatif).'],
  ex(OEE, [('=(B2-C2)/B2', 'availability Mixer A', 'pct'), ('=E2/((B2-C2)*D2)', 'performance Mixer A', 'pct'), ('=(E2-F2)/E2', 'quality Mixer A', 'pct'), ('=(B2-C2)/B2*E2/((B2-C2)*D2)*(E2-F2)/E2', 'OEE Mixer A', 'pct')], w=44),
  xl=lab(OEE, [
    T('Di <code>G2</code>, hitung availability = (waktu rencana − downtime) ÷ waktu rencana. Isi ke bawah sampai G5.', 'G2', '=(B2-C2)/B2', fill='G2:G5'),
    T('Di <code>H2</code>, hitung performance = output ÷ ((waktu rencana − downtime) × kecepatan ideal). Isi ke bawah.', 'H2', '=E2/((B2-C2)*D2)', fill='H2:H5'),
    T('Di <code>I2</code>, hitung quality = (output − reject) ÷ output. Isi ke bawah.', 'I2', '=(E2-F2)/E2', fill='I2:I5'),
    T('Di <code>J2</code>, hitung OEE = availability × performance × quality. Isi ke bawah.', 'J2', '=G2*H2*I2', fill='J2:J5'),
    T('Di <code>M2</code>, tampilkan mesin dengan OEE terendah.', 'M2', '=XLOOKUP(MIN(J2:J5);J2:J5;A2:A5)', need=['MIN'])],
    f={'G': 'pct', 'H': 'pct', 'I': 'pct', 'J': 'pct', 'E': 'int'}, x={'L2': 'OEE terendah'}, n='oee-mesin.xlsx', w={'B': 120, 'D': 150}),
  pts=['OEE = availability × performance × quality.', 'Pisahkan faktor untuk menemukan sumber masalah.', 'Defect rate, yield, dan Pareto penyebab cacat.'],
  q=[['Availability 90%, performance 80%, quality 95%. OEE?', ['68,4%', '88,3%', '265%'], 0, '0,9 × 0,8 × 0,95.'],
     ['Mesin dengan banyak produk cacat paling terlihat rendah di faktor?', ['Quality', 'Availability', 'Performance'], 0, 'Quality = produk baik ÷ output.']],
  an='OEE itu seperti nilai rapor gabungan: kehadiran, kecepatan mengerjakan, dan ketelitian dikalikan; satu nilai yang jelek menurunkan semuanya.',
  ist=[('OEE', 'Overall equipment effectiveness.'), ('PPIC', 'Production planning and inventory control.'), ('Downtime', 'Waktu mesin berhenti di luar rencana.'), ('Yield', 'Persentase produk baik dari total input.'), ('Pareto 80/20', 'Sebagian kecil penyebab menimbulkan sebagian besar masalah.')]),

L('Kesehatan dan pendidikan: BOR rumah sakit dan nilai rapor berbobot', [
  'Di rumah sakit, bagian rekam medis dan manajemen memantau <b>BOR</b> (bed occupancy rate) = hari rawat ÷ (jumlah tempat tidur × hari dalam periode). BOR ideal yang sering dipakai sebagai acuan di Indonesia adalah 60-85%. <b>ALOS</b> (average length of stay) = hari rawat ÷ pasien keluar: rata-rata lama pasien dirawat. Angka acuan resmi bisa berbeda; cek pedoman Kemenkes terbaru.',
  'Di sekolah dan kampus, guru dan staf akademik menghitung <b>nilai akhir berbobot</b>. <code>SUMPRODUCT(nilai; bobot)</code> mengalikan setiap nilai dengan bobotnya lalu menjumlahkan, jadi tidak perlu menulis B2*0,2 + C2*0,25 + …. Bobot disimpan di satu baris terpisah dan dikunci, sehingga jika bobot berubah, semua nilai ikut berubah.',
  'Predikat dari nilai akhir memakai IFS (A ≥ 85, B ≥ 75, C ≥ 65, selain itu D) atau tabel batas dengan XLOOKUP perkiraan (match_mode −1). Peringkat kelas dengan RANK.EQ.'],
  ex(NILAI, [('=SUMPRODUCT(B2:E2;$B$9:$E$9)', 'nilai akhir Ayu', 'dec2'), ('=SUM(B9:E9)', 'total bobot harus 100%', 'pct'), ('=1032/(40*30)', 'BOR Penyakit Dalam', 'pct'), ('=1032/196', 'ALOS Penyakit Dalam (hari)', 'dec2')], w=34),
  xl=lab(NILAI, [
    T('Di <code>F2</code>, hitung nilai akhir dengan SUMPRODUCT nilai B2:E2 dan bobot B9:E9 (kunci bobot), bulatkan 1 desimal. Isi ke bawah sampai F7.', 'F2', '=ROUND(SUMPRODUCT(B2:E2;$B$9:$E$9);1)', fill='F2:F7', need=['SUMPRODUCT'], abs=True),
    T('Di <code>G2</code>, beri predikat dengan IFS: A jika ≥ 85, B jika ≥ 75, C jika ≥ 65, selain itu D. Isi ke bawah.', 'G2', '=IFS(F2>=85;"A";F2>=75;"B";F2>=65;"C";TRUE;"D")', fill='G2:G7', need=['IFS']),
    T('Di <code>H2</code>, beri peringkat kelas dengan RANK.EQ (kunci rentang). Isi ke bawah.', 'H2', '=RANK.EQ(F2;$F$2:$F$7)', fill='H2:H7', need=[['RANK.EQ', 'RANK']], abs=True),
    T('Di <code>F9</code>, buat sel cek bahwa total bobot = 1 (hasil TRUE).', 'F9', '=SUM(B9:E9)=1', need=['SUM'])],
    f={'F': 'dec2'}, cf={'B9': 'pct', 'C9': 'pct', 'D9': 'pct', 'E9': 'pct', 'F9': 'raw'}, n='nilai-rapor.xlsx'),
  so=[('Hitung BOR, ALOS, dan status setiap bangsal (BOR > 85% = "Padat", < 60% = "Rendah", selain itu "Ideal").',
       'BOR = hari rawat ÷ (tempat tidur × hari). ALOS = hari rawat ÷ pasien keluar. Status dengan IFS.',
       'F2  =C2/(B2*E2)                      → BOR (format persen)\nG2  =ROUND(C2/D2;1)                   → ALOS (hari)\nH2  =IFS(F2>0.85;"Padat";F2<0.6;"Rendah";TRUE;"Ideal")\nBOR rumah sakit =SUM(C2:C6)/SUMPRODUCT(B2:B6;E2:E6)')],
  pts=['BOR = hari rawat ÷ (TT × hari); ALOS = hari rawat ÷ pasien keluar.', 'SUMPRODUCT(nilai; bobot) untuk rata-rata berbobot.', 'Bobot di satu baris terkunci, dengan sel cek total 100%.'],
  q=[['Nilai 80 dan 90 dengan bobot 40% dan 60%. Nilai akhir?', ['86', '85', '170'], 0, '80×0,4 + 90×0,6.'],
     ['BOR 95% artinya?', ['Hampir semua tempat tidur terisi; bangsal padat', 'Pasien dirawat 95 hari', 'Tempat tidur banyak kosong'], 0, 'Tingkat hunian tempat tidur.']],
  an='SUMPRODUCT itu seperti kasir yang mengalikan jumlah setiap barang dengan harganya lalu menjumlahkan semuanya dalam satu gerakan.',
  ist=[('BOR', 'Bed occupancy rate: tingkat hunian tempat tidur.'), ('ALOS', 'Average length of stay: rata-rata lama rawat.'), ('Weighted average', 'Rata-rata berbobot: setiap nilai punya tingkat kepentingan berbeda.'), ('SIMRS', 'Sistem informasi manajemen rumah sakit.')]),
       ])


M10 = M('Excel tingkat lanjut di dunia kerja', 'Profesional',
        'Power Pivot dan Data Model, DAX, otomatisasi dengan Macro, VBA, dan Office Scripts, fitur modern (LAMBDA, Python in Excel, Copilot, kolaborasi), serta audit rumus dan proteksi file.',
        [
L('Power Pivot, Data Model, dan measure DAX', [
  'Saat data tersebar di beberapa tabel (transaksi, master produk, master toko, kalender), menggabungkannya dengan XLOOKUP menjadi lambat untuk ratusan ribu baris. <b>Data Model</b> (Power Pivot) menyimpan tabel-tabel itu secara terkompresi di dalam workbook dan menghubungkannya dengan <b>relasi</b>, seperti database. Satu workbook bisa memuat jutaan baris, melewati batas 1.048.576 baris per sheet.',
  'Cara memakai: muat tabel lewat Power Query dengan <i>Close &amp; Load To… &gt; Only Create Connection + Add this data to the Data Model</i>, lalu buka <b>Data &gt; Manage Data Model</b> (Power Pivot) → <i>Diagram View</i> → seret kolom kunci (misalnya KodeProduk) dari tabel transaksi ke tabel produk. Pola ini disebut <b>skema bintang</b>: satu tabel fakta (transaksi) di tengah, tabel dimensi (produk, toko, tanggal) di sekelilingnya.',
  '<b>Measure</b> ditulis dengan bahasa <b>DAX</b>, rumus yang menghitung berdasarkan konteks filter pivot. <code>Omzet := SUM(Jual[Omzet])</code>, <code>Margin := DIVIDE([Laba]; [Omzet])</code>, <code>Pelanggan Unik := DISTINCTCOUNT(Jual[IDPelanggan])</code>. Measure bisa dipakai di semua PivotTable dan otomatis benar di setiap kombinasi baris, kolom, dan slicer.',
  'DAX yang sama dipakai di <b>Power BI</b>. Jadi menguasai Power Pivot adalah jembatan langsung ke Power BI, alat yang sering diminta di lowongan data analyst. Jika suatu saat file Excel terasa terlalu berat, itu tanda modelnya siap dipindahkan ke Power BI.'],
  'Measure DAX di Power Pivot (Measures > New Measure)\n  Omzet          := SUM(tblJual[Omzet])\n  Laba           := SUM(tblJual[Laba])\n  Margin %       := DIVIDE([Laba]; [Omzet])\n  Transaksi      := COUNTROWS(tblJual)\n  Pelanggan Unik := DISTINCTCOUNT(tblJual[IDPelanggan])\n  Omzet Tahun Lalu := CALCULATE([Omzet]; SAMEPERIODLASTYEAR(tblKalender[Tanggal]))\n  Pertumbuhan YoY  := DIVIDE([Omzet] - [Omzet Tahun Lalu]; [Omzet Tahun Lalu])\n  Omzet Medan    := CALCULATE([Omzet]; tblToko[Kota] = "Medan")',
  xlp=dict(n='penjualan-jan-jun-2026', d=PV, f=PVF, start=dict(r='Kota', v='No Faktur', agg='count'), tasks=[
      dict(q='Di Data Model, <b>Distinct Count</b> tersedia. Tampilkan jumlah <b>produk berbeda</b> yang terjual di setiap kota: Kota di Baris, Produk di Nilai dengan ringkasan <b>Hitung unik</b>.', want=dict(r='Kota', v='Produk', agg='dc')),
      dict(q='Tampilkan jumlah <b>faktur unik</b> per <b>Kanal</b>.', want=dict(r='Kanal', v='No Faktur', agg='dc'))]),
  pts=['Data Model menyimpan banyak tabel berelasi, melewati batas baris sheet.', 'Skema bintang: tabel fakta + tabel dimensi.', 'Measure DAX (SUM, DIVIDE, DISTINCTCOUNT, CALCULATE) dipakai juga di Power BI.'],
  q=[['Kenapa memakai Data Model alih-alih XLOOKUP untuk 2 juta baris transaksi?', ['Lebih cepat, terkompresi, dan melewati batas baris sheet', 'XLOOKUP tidak bisa dipakai di tabel', 'Agar file tidak bisa dibuka orang lain'], 0, 'Data Model memakai mesin kolom terkompresi.'],
     ['Fungsi DAX untuk pembagian yang aman dari pembagian nol?', ['DIVIDE', 'IFERROR', 'QUOTIENT'], 0, 'DIVIDE(a; b) mengembalikan kosong jika b = 0.']],
  an='Data Model itu seperti lemari arsip dengan indeks: setiap map (tabel) disimpan terpisah, tetapi nomor indeksnya membuat semua map bisa dibuka bersamaan dalam sekejap.',
  v3='join',
  ist=[('Data Model', 'Basis data internal Excel (mesin VertiPaq) tempat tabel berelasi disimpan.'), ('Measure', 'Rumus DAX yang dihitung sesuai konteks filter.'), ('Star schema', 'Skema bintang: fakta di tengah, dimensi di sekeliling.'), ('Calculated column vs measure', 'Kolom dihitung per baris dan disimpan; measure dihitung saat dibutuhkan.')]),

L('Otomatisasi: Macro, VBA, dan Office Scripts', [
  'Pekerjaan yang diulang setiap hari dengan langkah sama (mengimpor file, merapikan, membuat laporan, menyimpan PDF) bisa diotomatiskan. Urutan pilihannya: (1) <b>Power Query</b> untuk merapikan data, tanpa kode; (2) <b>Macro recorder</b> untuk merekam langkah klik; (3) <b>VBA</b> untuk logika yang lebih rumit; (4) <b>Office Scripts</b> dan <b>Power Automate</b> untuk Excel di web dan alur antaraplikasi.',
  'Aktifkan tab <b>Developer</b> (File &gt; Options &gt; Customize Ribbon). Klik <b>Record Macro</b>, lakukan langkahnya, lalu <b>Stop Recording</b>. Excel menulis kode VBA-nya, yang bisa dilihat dengan Alt+F11. Simpan file sebagai <b>.xlsm</b> (macro-enabled), karena .xlsx membuang macro.',
  'VBA (Visual Basic for Applications) memakai objek <code>Workbook</code>, <code>Worksheet</code>, dan <code>Range</code>. Contoh di bawah mengulang setiap baris, memberi warna pada stok yang perlu dipesan, lalu mengekspor sheet laporan menjadi PDF bernama tanggal hari ini.',
  'Keamanan: macro dari sumber tak dikenal bisa berbahaya, sehingga Windows memblokir macro di file yang diunduh dari internet. Jangan mengaktifkan macro dari email yang tidak jelas. Di Excel untuk web, VBA tidak berjalan; gunakan Office Scripts (TypeScript).'],
  "' VBA: tandai stok yang perlu dipesan, lalu simpan laporan sebagai PDF\nSub TandaiDanEkspor()\n    Dim ws As Worksheet, r As Long, akhir As Long\n    Set ws = ThisWorkbook.Sheets(\"Stok\")\n    akhir = ws.Cells(ws.Rows.Count, \"A\").End(xlUp).Row\n    For r = 2 To akhir\n        If ws.Cells(r, \"E\").Value <= ws.Cells(r, \"G\").Value Then\n            ws.Range(\"A\" & r & \":H\" & r).Interior.Color = RGB(255, 235, 205)\n            ws.Cells(r, \"H\").Value = \"Pesan\"\n        End If\n    Next r\n    ThisWorkbook.Sheets(\"Laporan\").ExportAsFixedFormat Type:=xlTypePDF, _\n        Filename:=ThisWorkbook.Path & \"\\Laporan-\" & Format(Date, \"yyyy-mm-dd\") & \".pdf\"\n    MsgBox \"Selesai: \" & (akhir - 1) & \" baris diperiksa\"\nEnd Sub\n\n// Office Scripts (Excel untuk web): Automate > New Script\nfunction main(workbook: ExcelScript.Workbook) {\n  const ws = workbook.getWorksheet(\"Stok\");\n  const data = ws.getUsedRange().getValues();\n  data.slice(1).forEach((row, i) => {\n    if (Number(row[4]) <= Number(row[6])) ws.getCell(i + 1, 7).setValue(\"Pesan\");\n  });\n}",
  pts=['Urutan pilihan: Power Query → Macro recorder → VBA → Office Scripts/Power Automate.', 'Simpan sebagai .xlsm; Alt+F11 untuk editor VBA.', 'Jangan aktifkan macro dari sumber tak dikenal; VBA tidak berjalan di Excel web.'],
  q=[['Format file yang menyimpan macro?', ['.xlsm', '.xlsx', '.csv'], 0, '.xlsx membuang macro.'],
     ['Untuk otomatisasi di Excel untuk web, yang dipakai?', ['Office Scripts', 'VBA', 'Macro 4.0'], 0, 'Office Scripts berbasis TypeScript.']],
  an='Macro itu seperti merekam resep masakan sekali, lalu robot dapur mengulanginya persis setiap pagi.',
  ist=[('Macro', 'Rangkaian perintah yang direkam atau ditulis untuk dijalankan ulang.'), ('VBA', 'Visual Basic for Applications, bahasa macro Office desktop.'), ('Office Scripts', 'Otomatisasi Excel untuk web dengan TypeScript.'), ('Power Automate', 'Layanan alur kerja otomatis antaraplikasi Microsoft 365.')]),

L('Excel modern: LAMBDA, Python in Excel, Copilot, dan kolaborasi', [
  '<b>LAMBDA</b> membuat fungsi buatanmu sendiri tanpa VBA. Tulis rumusnya sekali, simpan lewat <b>Formulas &gt; Name Manager</b> dengan nama seperti <code>PPN</code> atau <code>MARGIN</code>, lalu pakai di seluruh workbook: <code>=MARGIN(B2;C2)</code>. Fungsi pendampingnya <code>MAP</code>, <code>REDUCE</code>, <code>SCAN</code>, <code>BYROW</code>, dan <code>BYCOL</code> mengolah array baris demi baris.',
  '<b>Python in Excel</b> (Formulas &gt; Insert Python, atau ketik <code>=PY(</code>) menjalankan Python dan pandas di cloud Microsoft langsung di sel, berguna untuk statistik lanjutan dan grafik seaborn/matplotlib. Fitur ini tersedia di Microsoft 365 tertentu dan butuh internet; cek ketersediaan di versi Excel kantormu.',
  '<b>Copilot</b> di Excel bisa membuat rumus, menyorot pola, dan membuat PivotTable dari perintah bahasa biasa. Tetap periksa hasilnya: kamu yang bertanggung jawab atas angka di laporan, jadi pahami rumus yang dibuatkan sebelum mengirimnya.',
  'Kolaborasi: simpan di <b>OneDrive/SharePoint</b> agar beberapa orang bisa mengedit bersamaan (co-authoring), gunakan <b>Comments</b> dengan @mention untuk bertanya, <b>Version History</b> untuk mengembalikan versi lama, dan <b>Sheet View</b> agar filter seseorang tidak mengganggu yang lain. Di Google Sheets, sebagian besar rumus di jalur ini juga berlaku.'],
  "LAMBDA di Name Manager\n  Nama   : MARGIN\n  Rumus  : =LAMBDA(laba;omzet;IF(omzet=0;0;laba/omzet))\n  Pakai  : =MARGIN(H2;G2)\n\n  Nama   : HARGA_PSIKOLOGIS        (bulatkan ke atas lalu kurangi 100, misal 24.900)\n  Rumus  : =LAMBDA(x;CEILING(x;1000)-100)\n\nBYROW: total setiap baris tanpa isi ke bawah\n  =BYROW(B2:G6;LAMBDA(baris;SUM(baris)))\n\nPython in Excel\n  =PY(\"df = xl('tblJual[#All]', headers=True); df.groupby('Kota')['Omzet'].sum()\")",
  pts=['LAMBDA + Name Manager = fungsi buatan sendiri.', 'Python in Excel dan Copilot: tetap pahami dan periksa hasilnya.', 'OneDrive/SharePoint untuk co-authoring, komentar, dan riwayat versi.'],
  q=[['Tempat menyimpan LAMBDA agar bisa dipanggil dengan nama?', ['Name Manager', 'Data Validation', 'Conditional Formatting'], 0, 'Formulas > Name Manager.'],
     ['Copilot membuatkan rumus untuk laporan. Sikap yang tepat?', ['Pahami dan uji rumusnya sebelum dipakai', 'Langsung kirim ke atasan', 'Hapus semua rumus lain'], 0, 'Tanggung jawab atas angka tetap padamu.']],
  an='LAMBDA itu seperti membuat stempel sendiri: desainnya sekali, lalu tinggal dicap di mana saja.'),

L('Audit rumus, mencegah kesalahan, dan melindungi file', [
  'Kesalahan spreadsheet pernah membuat perusahaan besar rugi miliaran. Biasakan memeriksa sebelum mengirim. Tab <b>Formulas &gt; Formula Auditing</b> punya <b>Trace Precedents</b> (panah ke sel yang dipakai rumus), <b>Trace Dependents</b> (sel yang memakai sel ini), <b>Evaluate Formula</b> (menghitung rumus selangkah demi selangkah), <b>Error Checking</b>, dan <b>Watch Window</b> (memantau sel penting saat mengedit di sheet lain). Ctrl+` (backtick) menampilkan semua rumus.',
  'Kebiasaan pencegah kesalahan: input dipisah dari rumus dan diberi warna; tidak ada angka "ajaib" di dalam rumus; satu rumus konsisten di satu kolom (tanpa sel yang di-hardcode diam-diam); baris <b>cek</b> (total = total, selisih = 0) yang menyala merah jika gagal; dan catatan asumsi di sheet terpisah.',
  'Proteksi: <b>Review &gt; Protect Sheet</b> mengunci sel (sebelumnya buka kunci sel input lewat Format Cells &gt; Protection &gt; hilangkan centang Locked) sehingga pengguna hanya bisa mengisi input. <b>Protect Workbook</b> mencegah sheet dihapus atau dipindah. <b>File &gt; Info &gt; Encrypt with Password</b> mengenkripsi seluruh file. Proteksi sheet bukan keamanan kuat; untuk data rahasia pakai enkripsi dan atur hak akses di OneDrive.',
  'Di lab, buat sel cek untuk laporan kecil: pastikan total per kota sama dengan total data, dan beri tanda jika ada data kosong.'],
  ex([['Kota', 'Omzet'], ['Medan', 412], ['Jakarta', 389], ['Bandung', ''], ['Surabaya', 276]], [('=SUM(B2:B5)', None, None), ('=COUNTBLANK(B2:B5)', 'sel kosong', None), ('=IF(COUNTBLANK(B2:B5)>0;"CEK: ada data kosong";"OK")', None, None)], w=46),
  xl=lab([['Kota', 'Kanal', 'Omzet', '', 'Ringkasan', 'Omzet'],
          ['Medan', 'Toko', 412000], ['Jakarta', 'Toko', 389000], ['Medan', 'Online', 268000], ['Bandung', 'Toko', ''], ['Jakarta', 'Online', 301000],
          ['Surabaya', 'Toko', 276000], ['Bandung', 'Online', 198000], ['', 'Toko', 152000]], [
    T('Di <code>F2</code>, hitung omzet Medan dengan SUMIF. Lanjutkan F3 Jakarta, F4 Bandung, F5 Surabaya dengan mengisi ke bawah (kunci rentang).', 'F2', '=SUMIF($A$2:$A$9;E2;$C$2:$C$9)', fill='F2:F5', need=['SUMIF'], abs=True),
    T('Di <code>F7</code>, buat sel cek: selisih total data (C2:C9) dikurangi total ringkasan (F2:F5). Seharusnya 0; jika tidak, ada baris tanpa kota.', 'F7', '=SUM(C2:C9)-SUM(F2:F5)', need=['SUM']),
    T('Di <code>F8</code>, hitung jumlah sel omzet yang kosong dengan COUNTBLANK.', 'F8', '=COUNTBLANK(C2:C9)', need=['COUNTBLANK']),
    T('Di <code>F9</code>, tulis <code>"OK"</code> jika selisih F7 = 0 dan tidak ada sel kosong, selain itu <code>"Periksa data"</code>.', 'F9', '=IF(AND(F7=0;F8=0);"OK";"Periksa data")', need=['AND'])],
    f={'C': 'rp', 'F': 'rp'}, cf={'F8': 'int', 'F9': 'txt'}, x={'E2': 'Medan', 'E3': 'Jakarta', 'E4': 'Bandung', 'E5': 'Surabaya', 'E7': 'Selisih cek', 'E8': 'Sel kosong', 'E9': 'Status'}, n='audit-laporan.xlsx', w={'E': 110}),
  pts=['Trace Precedents/Dependents, Evaluate Formula, Watch Window, Ctrl+`.', 'Input terpisah, rumus konsisten per kolom, baris cek.', 'Protect Sheet untuk mengunci rumus; enkripsi untuk kerahasiaan.'],
  q=[['Fitur untuk melihat langkah demi langkah cara rumus dihitung?', ['Evaluate Formula', 'Flash Fill', 'Goal Seek'], 0, 'Formulas > Evaluate Formula.'],
     ['Agar pengguna hanya bisa mengisi sel input, langkahnya?', ['Buka kunci sel input, lalu Protect Sheet', 'Sembunyikan semua sheet', 'Simpan sebagai CSV'], 0, 'Sel terkunci hanya berlaku setelah sheet diproteksi.']],
  an='Baris cek itu seperti timbangan di akhir jalur produksi: jika beratnya tidak sesuai, ada yang tercecer di tengah jalan.',
  ist=[('Precedents / dependents', 'Sel yang dipakai rumus / sel yang memakai sel ini.'), ('Hardcode', 'Angka yang diketik langsung menggantikan rumus; sumber kesalahan tersembunyi.'), ('Check row', 'Baris pemeriksa yang membandingkan dua total.'), ('Spreadsheet risk', 'Risiko keputusan salah karena kesalahan di spreadsheet.')]),
        ])
