"""Jalur Excel, modul 3-5: teks dan tanggal, lookup, merapikan data."""
from xl_lib import L, M, T, lab, ex, tab

SKU = [['Kode SKU', 'Kategori', 'Ukuran', 'Nomor', 'Panjang'],
       ['MNM-KOPI-250-0012', '', '', '', ''], ['CML-KRPK-100-0105', '', '', '', ''], ['SMB-BRAS-5000-0007', '', '', '', ''],
       ['MNM-TEH-050-0031', '', '', '', ''], ['KSH-MADU-500-0002', '', '', '', '']]

KOTOR = [['Nama (mentah)', 'Kota (mentah)', 'HP (mentah)', 'Harga (teks)', 'Nama rapi', 'Kota rapi', 'HP rapi', 'Harga angka'],
         ['  budi   santoso', 'medan ', '0812-3456-7890', 'Rp 85.000', '', '', '', ''], ['SITI AMINAH ', ' JAKARTA', '0813 2222 1111', 'Rp 120.500', '', '', '', ''],
         ['rizky  pratama', 'Bandung', '0857-1111-2222', 'Rp 9.900', '', '', '', ''], ['dewi lestari', 'surabaya  ', '0821 3333 4444', 'Rp 1.250.000', '', '', '', ''],
         ['  ahmad fauzi ', 'MAKASSAR', '0811-5555-6666', 'Rp 47.000', '', '', '', '']]

TGL = [['Karyawan', 'Tgl masuk', 'Tahun', 'Bulan', 'Nama bulan', 'Masa kerja (th)'],
       ['Ani', '2019-03-15', '', '', '', ''], ['Bayu', '2021-07-01', '', '', '', ''], ['Citra', '2016-11-20', '', '', '', ''],
       ['Dodi', '2024-02-05', '', '', '', ''], ['Eko', '2012-09-10', '', '', '', '']]

M3 = M('Mengolah teks dan tanggal', 'Menengah',
       'Memotong, merapikan, dan menggabungkan teks; memahami tanggal sebagai angka; menghitung umur, masa kerja, jatuh tempo, dan hari kerja.',
       [
L('Memotong teks: LEFT, RIGHT, MID, LEN, dan FIND', [
  'Banyak kode di dunia kerja menyimpan informasi di dalamnya: kode SKU <code>MNM-KOPI-250-0012</code> berarti kategori minuman, produk kopi, ukuran 250 gram, nomor urut 12. Fungsi teks memotongnya menjadi kolom-kolom terpisah agar bisa dianalisis.',
  '<code>LEFT(teks; n)</code> mengambil n karakter dari kiri, <code>RIGHT(teks; n)</code> dari kanan, <code>MID(teks; mulai; n)</code> dari tengah. <code>LEN(teks)</code> memberi panjang teks. Jika panjang bagian di tengah tidak tetap, cari posisi pemisahnya dengan <code>FIND("-"; teks)</code>.',
  'Di Excel 365 ada cara yang lebih mudah: <code>TEXTBEFORE(teks; "-")</code> dan <code>TEXTAFTER(teks; "-")</code>. Untuk memecah satu kolom menjadi banyak kolom sekaligus tanpa rumus, pakai <b>Data &gt; Text to Columns</b> atau <b>Flash Fill</b> (Ctrl+E): ketik contoh hasil di sel pertama, lalu tekan Ctrl+E.',
  'Hasil LEFT, RIGHT, dan MID selalu berupa <b>teks</b>, walaupun isinya angka. Ubah ke angka dengan <code>VALUE()</code> atau kalikan 1 jika ingin dijumlah.'],
  ex(SKU, [('=LEFT(A2;3)', None, None), ('=RIGHT(A2;4)', None, None), ('=VALUE(RIGHT(A2;4))', 'menjadi angka', None), ('=LEN(A2)', None, None), ('=FIND("-";A2)', 'posisi tanda - pertama', None), ('=TEXTBEFORE(TEXTAFTER(A2;"-");"-")', 'bagian kedua', None)]),
  xl=lab(SKU, [
    T('Di <code>B2</code>, ambil 3 huruf kategori dari kiri. Isi ke bawah sampai B6.', 'B2', '=LEFT(A2;3)', fill='B2:B6', need=['LEFT']),
    T('Di <code>D2</code>, ambil 4 digit nomor dari kanan dan ubah menjadi angka dengan VALUE. Isi ke bawah.', 'D2', '=VALUE(RIGHT(A2;4))', fill='D2:D6', need=['RIGHT', 'VALUE'], h='=VALUE(RIGHT(A2;4))'),
    T('Di <code>E2</code>, hitung panjang kode dengan LEN. Isi ke bawah.', 'E2', '=LEN(A2)', fill='E2:E6', need=['LEN']),
    T('Tantangan: di <code>C2</code>, ambil ukuran (angka di antara tanda - kedua dan ketiga). Pakai TEXTBEFORE dan TEXTAFTER, lalu VALUE. Isi ke bawah.', 'C2', '=VALUE(TEXTBEFORE(TEXTAFTER(TEXTAFTER(A2;"-");"-");"-"))', fill='C2:C6', need=['TEXTAFTER'],
      h='TEXTAFTER(A2;"-") membuang bagian pertama. Ulangi sekali lagi untuk membuang bagian kedua, lalu TEXTBEFORE(…;"-") mengambil ukurannya.')],
    n='master-sku.xlsx', w={'A': 170}),
  pts=['LEFT, RIGHT, MID memotong; LEN menghitung panjang; FIND mencari posisi.', 'TEXTBEFORE dan TEXTAFTER untuk teks berpemisah (Excel 365).', 'Hasil potongan berupa teks; pakai VALUE untuk angka.'],
  q=[['=MID("INV-2026-001";5;4) menghasilkan?', ['2026', '-202', 'INV-'], 0, 'Mulai karakter ke-5, ambil 4.'],
     ['Hasil =RIGHT("A-0012";4) dijumlah dengan SUM tetapi tidak terhitung. Kenapa?', ['Hasilnya teks, bukan angka', 'RIGHT salah ketik', 'SUM tidak bisa membaca nol'], 0, 'Bungkus dengan VALUE.']],
  so=[('Email pelanggan di A2 (misalnya rani@tokoku.id). Ambil nama pengguna sebelum @.', 'TEXTBEFORE atau LEFT + FIND.', '=TEXTBEFORE(A2;"@")\natau =LEFT(A2;FIND("@";A2)-1)')],
  an='Fungsi teks itu seperti gunting kertas: LEFT memotong dari kiri, RIGHT dari kanan, MID mengambil bagian tengah, dan FIND menandai di mana harus menggunting.',
  ist=[('Parsing', 'Memecah teks gabungan menjadi bagian-bagian bermakna.'), ('Flash Fill', 'Fitur Ctrl+E yang meniru pola dari contoh yang kamu ketik.'), ('Delimiter', 'Karakter pemisah seperti -, koma, atau titik koma.')]),

L('Merapikan teks: TRIM, PROPER, UPPER, SUBSTITUTE, dan VALUE', [
  'Data yang diketik manusia atau diekspor dari sistem lama hampir selalu kotor: spasi berlebih, huruf besar-kecil tidak seragam, harga tersimpan sebagai teks "Rp 85.000". Akibatnya "Medan" dan "medan " dihitung sebagai dua kota berbeda di PivotTable, dan harga tidak bisa dijumlah.',
  '<code>TRIM</code> membuang spasi di awal dan akhir serta spasi ganda di tengah. <code>PROPER</code> membuat Huruf Awal Kapital, <code>UPPER</code> HURUF BESAR, <code>LOWER</code> huruf kecil. Gabungkan: <code>=PROPER(TRIM(A2))</code>.',
  '<code>SUBSTITUTE(teks; lama; baru)</code> mengganti potongan teks, misalnya membuang "Rp " dan titik ribuan. Lalu <code>VALUE</code> mengubah teks angka menjadi angka. Untuk nomor HP, buang tanda hubung dan spasi dengan dua SUBSTITUTE bertumpuk.',
  'Kebiasaan profesional: <b>jangan menimpa data mentah</b>. Buat kolom baru yang bersih di sebelahnya (atau di Power Query), sehingga kamu selalu bisa memeriksa asal-usul angka.'],
  ex(KOTOR, [('=PROPER(TRIM(A2))', None, None), ('=UPPER(TRIM(B3))', None, None), ('=SUBSTITUTE(SUBSTITUTE(C2;"-";"");" ";"")', None, None), ('=VALUE(SUBSTITUTE(SUBSTITUTE(D4;"Rp ";"");".";""))', 'teks menjadi angka', 'rp')], w=52),
  xl=lab(KOTOR, [
    T('Di <code>E2</code>, rapikan nama: buang spasi berlebih dan jadikan Huruf Awal Kapital. Isi ke bawah sampai E6.', 'E2', '=PROPER(TRIM(A2))', fill='E2:E6', need=['TRIM', 'PROPER']),
    T('Di <code>F2</code>, rapikan kota dengan cara yang sama. Isi ke bawah.', 'F2', '=PROPER(TRIM(B2))', fill='F2:F6', need=['TRIM']),
    T('Di <code>G2</code>, buang tanda hubung dan spasi dari nomor HP dengan dua SUBSTITUTE. Isi ke bawah.', 'G2', '=SUBSTITUTE(SUBSTITUTE(C2;"-";"");" ";"")', fill='G2:G6', need=['SUBSTITUTE']),
    T('Di <code>H2</code>, ubah harga teks menjadi angka: buang "Rp " dan titik, lalu VALUE. Isi ke bawah.', 'H2', '=VALUE(SUBSTITUTE(SUBSTITUTE(D2;"Rp ";"");".";""))', fill='H2:H6', need=['VALUE', 'SUBSTITUTE'])],
    f={'H': 'rp'}, n='data-pelanggan-mentah.xlsx', w={'A': 140, 'C': 130, 'D': 110, 'E': 130, 'G': 120}),
  pts=['TRIM + PROPER untuk nama dan kota.', 'SUBSTITUTE untuk membuang karakter; VALUE untuk teks angka.', 'Buat kolom bersih baru, jangan timpa data mentah.'],
  q=[['Kenapa "Medan" dan "Medan " (ada spasi) muncul sebagai dua baris di PivotTable?', ['Spasi membuat teksnya berbeda', 'PivotTable rusak', 'Huruf M berbeda'], 0, 'Bersihkan dengan TRIM sebelum membuat pivot.'],
     ['Hasil =PROPER("bUDI sANTOSO")?', ['Budi Santoso', 'BUDI SANTOSO', 'budi santoso'], 0, 'PROPER menyeragamkan huruf awal kapital.']],
  an='Merapikan data itu seperti mencuci sayur sebelum dimasak: tidak terlihat hebat, tetapi tanpa itu masakannya tidak layak disajikan.',
  ist=[('Data cleaning', 'Membersihkan data dari spasi, salah ketik, duplikat, dan format yang salah sebelum dianalisis.'), ('Raw data', 'Data mentah dari sumber, disimpan apa adanya sebagai arsip.'), ('CLEAN', 'Fungsi untuk membuang karakter tak terlihat dari hasil salin web atau sistem.')]),

L('Menggabungkan teks: &, CONCAT, TEXTJOIN, dan TEXT', [
  'Operator <code>&amp;</code> menempelkan teks: <code>=A2&amp;" "&amp;B2</code>. <code>CONCAT</code> melakukan hal yang sama untuk banyak sel atau rentang. <code>TEXTJOIN(pemisah; TRUE; rentang)</code> menggabungkan isi rentang dengan pemisah dan bisa melewati sel kosong, cocok untuk membuat daftar seperti "Kopi, Teh, Roti".',
  'Saat angka atau tanggal digabung dengan teks, formatnya hilang: <code>="Total: "&amp;B2</code> menjadi "Total: 1250000". Bungkus dengan <code>TEXT(nilai; "format")</code>: <code>TEXT(B2;"#,##0")</code> untuk ribuan dan <code>TEXT(A2;"dd mmmm yyyy")</code> untuk tanggal.',
  'Kode format umum: <code>0</code> angka bulat, <code>0.00</code> dua desimal, <code>#,##0</code> pemisah ribuan, <code>0%</code> persen, <code>dd/mm/yyyy</code>, <code>mmm</code> (nama bulan singkat), <code>mmmm</code> (nama bulan), <code>dddd</code> (nama hari). <b>Catatan regional:</b> di Excel dengan pengaturan Indonesia, kode ribuan ditulis <code>#.##0</code> dan nama bulan keluar dalam bahasa Indonesia. Lab ini menerima kedua gaya dan menampilkan hasil gaya Indonesia.',
  'Pemakaian nyata: kalimat otomatis di dashboard ("Omzet Desember naik 12%"), nomor faktur <code>="INV-"&amp;TEXT(A2;"0000")</code>, dan pesan WhatsApp tagihan yang disusun dari kolom nama, nominal, dan tanggal jatuh tempo.'],
  ex([['Nama', 'Tagihan', 'Jatuh tempo', 'No'], ['Budi', 1250000, '2026-12-28', 7], ['Siti', 480000, '2026-12-30', 12]],
     [('=A2&" - "&B2', 'format ribuan hilang', None), ('="Total: Rp"&TEXT(B2;"#,##0")', None, None), ('="INV-"&TEXT(D2;"0000")', None, None), ('=TEXT(C2;"dddd, dd mmmm yyyy")', None, None), ('=TEXTJOIN(", ";TRUE;A2:A3)', None, None)], w=40),
  xl=lab([['Nama', 'Tagihan', 'Jatuh tempo', 'No', 'No faktur', 'Pesan WhatsApp'],
          ['Budi', 1250000, '2026-12-28', 7, '', ''], ['Siti', 480000, '2026-12-30', 12, '', ''], ['Rizky', 2150000, '2027-01-05', 15, '', ''], ['Dewi', 99000, '2027-01-07', 21, '', '']], [
    T('Di <code>E2</code>, buat nomor faktur <code>INV-0007</code> dari nomor di D2 dengan TEXT. Isi ke bawah sampai E5.', 'E2', '="INV-"&TEXT(D2;"0000")', fill='E2:E5', need=['TEXT']),
    T('Di <code>F2</code>, susun pesan: <code>Halo Budi, tagihan INV-0007 sebesar Rp1.250.000 jatuh tempo 28/12/2026.</code> Gunakan &amp;, TEXT(B2;"#,##0"), dan TEXT(C2;"dd/mm/yyyy"). Isi ke bawah.', 'F2',
      '="Halo "&A2&", tagihan "&E2&" sebesar Rp"&TEXT(B2;"#,##0")&" jatuh tempo "&TEXT(C2;"dd/mm/yyyy")&"."', fill='F2:F5', need=['TEXT'],
      h='Susun bagian demi bagian: "Halo "&A2&", tagihan "&E2&" sebesar Rp"&TEXT(B2;"#,##0")&" jatuh tempo "&TEXT(C2;"dd/mm/yyyy")&"."')],
    f={'B': 'rp', 'C': 'date'}, n='tagihan-pelanggan.xlsx', w={'F': 420}),
  pts=['& dan CONCAT menempel teks; TEXTJOIN dengan pemisah.', 'TEXT(nilai; "format") menjaga format angka dan tanggal saat digabung.', 'Kode format bisa berbeda di pengaturan regional Indonesia (#.##0).'],
  q=[['="Rp"&1250000 menghasilkan?', ['Rp1250000', 'Rp1.250.000', 'Error'], 0, 'Format ribuan hilang saat digabung; pakai TEXT.'],
     ['Fungsi untuk menggabungkan A2:A10 dengan koma dan melewati sel kosong?', ['TEXTJOIN', 'CONCAT', 'SUBSTITUTE'], 0, 'TEXTJOIN(", ";TRUE;A2:A10).']],
  an='TEXT itu seperti bingkai foto: angka dan tanggal tetap sama, tetapi dipajang dengan rapi saat ditempel ke kalimat.'),

L('Tanggal di Excel: DATE, YEAR, MONTH, DAY, dan TODAY', [
  'Excel menyimpan tanggal sebagai <b>nomor hari</b>: 1 berarti 1 Januari 1900, dan 17 Desember 2026 adalah 46373. Itulah sebabnya tanggal bisa dikurangi untuk mendapatkan jumlah hari, dan diurutkan dengan benar.',
  '<code>DATE(tahun; bulan; hari)</code> membuat tanggal dari tiga angka; ini cara paling aman karena tidak tergantung pengaturan regional. Kebalikannya, <code>YEAR</code>, <code>MONTH</code>, dan <code>DAY</code> mengambil bagian tanggal. <code>TODAY()</code> memberi tanggal hari ini dan ikut berubah setiap file dibuka.',
  'Untuk laporan, kamu sering butuh kolom bantu: tahun, bulan, nama bulan (<code>TEXT(A2;"mmmm")</code>), kuartal (<code>="K"&amp;ROUNDUP(MONTH(A2)/3;0)</code>), dan nama hari (<code>TEXT(A2;"dddd")</code>). Kolom ini memudahkan SUMIFS dan PivotTable per periode.',
  'Masalah klasik: tanggal hasil impor tersimpan sebagai teks (rata kiri). Perbaiki dengan <b>Text to Columns</b> (pilih format DMY) atau susun ulang dengan DATE dan fungsi teks.'],
  ex(TGL, [('=YEAR(B2)', None, None), ('=MONTH(B2)', None, None), ('=TEXT(B2;"mmmm")', None, None), ('="K"&ROUNDUP(MONTH(B3)/3;0)', 'kuartal', None), ('=DATE(2026;12;17)-B2', 'selisih hari', 'int'), ('=TEXT(DATE(2026;12;17);"dddd")', None, None)]),
  xl=lab(TGL, [
    T('Di <code>C2</code>, ambil tahun masuk dengan YEAR. Isi ke bawah sampai C6.', 'C2', '=YEAR(B2)', fill='C2:C6', need=['YEAR']),
    T('Di <code>D2</code>, ambil nomor bulan dengan MONTH. Isi ke bawah.', 'D2', '=MONTH(B2)', fill='D2:D6', need=['MONTH']),
    T('Di <code>E2</code>, tampilkan nama bulan dengan TEXT(B2;"mmmm"). Isi ke bawah.', 'E2', '=TEXT(B2;"mmmm")', fill='E2:E6', need=['TEXT']),
    T('Di <code>F2</code>, hitung masa kerja kasar dalam tahun per tanggal di <code>I1</code>: (I1 − tanggal masuk) ÷ 365, dibulatkan ke bawah dengan INT. Kunci I1, isi ke bawah.', 'F2', '=INT(($I$1-B2)/365)', fill='F2:F6', abs=True, need=['INT'], h='Cara lebih tepat memakai DATEDIF dibahas di pelajaran berikutnya.')],
    f={'B': 'date'}, x={'H1': 'Per tanggal', 'I1': '2026-12-17'}, cf={'I1': 'date'}, n='data-karyawan.xlsx'),
  pts=['Tanggal = nomor hari; bisa dihitung.', 'DATE(y;m;d) aman dari masalah regional.', 'YEAR, MONTH, TEXT(…;"mmmm") untuk kolom bantu laporan.'],
  q=[['Kenapa =B3-B2 dengan dua tanggal menghasilkan angka?', ['Tanggal disimpan sebagai nomor hari', 'Excel salah', 'Karena format teks'], 0, 'Selisihnya adalah jumlah hari.'],
     ['Rumus kuartal dari tanggal di A2?', ['=ROUNDUP(MONTH(A2)/3;0)', '=MONTH(A2)/4', '=YEAR(A2)/3'], 0, 'Bulan 1-3 → 1, 4-6 → 2, dst.']],
  an='Tanggal di Excel itu seperti nomor kursi di gedung bioskop raksasa yang dimulai dari tahun 1900: setiap hari punya nomor kursi sendiri, jadi jarak antara dua tanggal tinggal dihitung selisih nomornya.',
  ist=[('Serial number', 'Nomor hari yang dipakai Excel untuk menyimpan tanggal.'), ('Volatile function', 'Fungsi seperti TODAY() yang dihitung ulang setiap kali file berubah atau dibuka.')]),

L('Selisih tanggal: DATEDIF, EOMONTH, EDATE, dan NETWORKDAYS', [
  '<code>DATEDIF(awal; akhir; satuan)</code> menghitung selisih dalam tahun penuh (<code>"Y"</code>), bulan penuh (<code>"M"</code>), hari (<code>"D"</code>), atau sisa bulan setelah tahun penuh (<code>"YM"</code>). Fungsi ini tersembunyi: tidak muncul di daftar saran Excel, tetapi berfungsi. Dipakai untuk umur, masa kerja, dan lama berlangganan.',
  '<code>EOMONTH(tanggal; n)</code> memberi tanggal akhir bulan n bulan dari tanggal itu (0 = bulan yang sama). <code>EDATE(tanggal; n)</code> memberi tanggal yang sama n bulan kemudian, cocok untuk jadwal cicilan dan masa kontrak.',
  '<code>NETWORKDAYS(awal; akhir; [libur])</code> menghitung hari kerja Senin sampai Jumat, dikurangi daftar tanggal libur. <code>WORKDAY(awal; n; [libur])</code> memberi tanggal setelah n hari kerja, cocok untuk SLA pengiriman atau tenggat proses klaim.',
  'Simpan daftar tanggal merah dan cuti bersama di sheet terpisah, lalu rujuk rentangnya sebagai argumen libur, karena daftar libur nasional berubah setiap tahun.'],
  ex([['Mulai', 'Akhir'], ['2020-03-15', '2026-12-17']], [('=DATEDIF(A2;B2;"Y")', 'tahun penuh', None), ('=DATEDIF(A2;B2;"YM")', 'sisa bulan', None), ('=DATEDIF(A2;B2;"Y")&" th "&DATEDIF(A2;B2;"YM")&" bln"', None, None), ('=EOMONTH(B2;0)', 'akhir bulan', 'date'), ('=EDATE(A2;6)', '6 bulan kemudian', 'date'), ('=NETWORKDAYS(DATE(2026;12;1);DATE(2026;12;31))', 'hari kerja Desember', None), ('=WORKDAY(B2;3)', '3 hari kerja kemudian', 'date')], w=52),
  xl=lab([['Pelanggan', 'Tgl faktur', 'Tempo (bln)', 'Jatuh tempo', 'Tgl bayar', 'Telat (hari kerja)', 'Usia piutang'],
          ['PT Sinar', '2026-08-20', 1, '', '2026-10-02', '', ''], ['CV Maju', '2026-09-05', 2, '', '2026-11-03', '', ''], ['Toko Rina', '2026-10-12', 1, '', '2026-11-30', '', ''],
          ['UD Berkah', '2026-11-01', 1, '', '2026-12-01', '', ''], ['PT Laut', '2026-06-30', 3, '', '2026-12-15', '', '']], [
    T('Di <code>D2</code>, hitung jatuh tempo = tanggal faktur + tempo bulan dengan EDATE. Isi ke bawah sampai D6.', 'D2', '=EDATE(B2;C2)', fill='D2:D6', need=['EDATE']),
    T('Di <code>F2</code>, hitung jumlah hari kerja antara jatuh tempo dan tanggal bayar dengan NETWORKDAYS, dikurangi 1 agar hari jatuh tempo tidak dihitung. Isi ke bawah.', 'F2', '=NETWORKDAYS(D2;E2)-1', fill='F2:F6', need=['NETWORKDAYS'], h='=NETWORKDAYS(D2;E2)-1. Hasil negatif berarti dibayar sebelum jatuh tempo.'),
    T('Di <code>G2</code>, tampilkan usia piutang dalam bulan penuh dari tanggal faktur sampai tanggal bayar dengan DATEDIF "M". Isi ke bawah.', 'G2', '=DATEDIF(B2;E2;"M")', fill='G2:G6', need=['DATEDIF'])],
    f={'B': 'date', 'D': 'date', 'E': 'date'}, n='piutang-jatuh-tempo.xlsx'),
  pts=['DATEDIF untuk umur dan masa kerja ("Y", "M", "YM").', 'EDATE untuk n bulan kemudian; EOMONTH untuk akhir bulan.', 'NETWORKDAYS dan WORKDAY untuk hari kerja dan SLA.'],
  q=[['Fungsi untuk tanggal jatuh tempo cicilan setiap bulan pada tanggal yang sama?', ['EDATE', 'EOMONTH', 'NETWORKDAYS'], 0, 'EDATE(mulai; n).'],
     ['=EOMONTH(DATE(2026;2;10);0) menghasilkan?', ['28 Februari 2026', '10 Maret 2026', '1 Februari 2026'], 0, 'Akhir bulan yang sama.']],
  so=[('Tanggal lahir di B2. Tulis rumus umur dalam tahun per hari ini.', 'DATEDIF dengan TODAY.', '=DATEDIF(B2;TODAY();"Y")')],
  an='EDATE itu seperti kalender cicilan motor: setiap bulan tanggalnya sama; EOMONTH seperti hari gajian di akhir bulan.',
  ist=[('Aging', 'Pengelompokan piutang atau stok berdasarkan umurnya (0-30, 31-60, >60 hari).'), ('SLA', 'Service level agreement: janji batas waktu layanan, biasanya dalam hari kerja.')]),
       ])

PROD = [['Kode', 'Produk', 'Kategori', 'Harga'],
        ['KP-01', 'Kopi Gayo 250g', 'Minuman', 68000], ['KP-02', 'Kopi Toraja 250g', 'Minuman', 72000], ['TH-01', 'Teh Melati', 'Minuman', 15000],
        ['SN-01', 'Keripik Singkong', 'Camilan', 18000], ['SN-02', 'Kacang Mete', 'Camilan', 45000], ['MD-01', 'Madu Hutan 500ml', 'Kesehatan', 95000]]


def _order_lab(tasks, extra=None, n='pesanan.xlsx'):
    d = [['No', 'Kode', 'Qty', 'Produk', 'Harga', 'Total', '', 'Kode', 'Produk', 'Kategori', 'Harga'],
         [1, 'SN-01', 5], [2, 'KP-02', 2], [3, 'MD-01', 1], [4, 'TH-01', 12], [5, 'KP-99', 3], [6, 'SN-02', 4]]
    for i, r in enumerate(PROD[1:], 1):
        while len(d) <= i:
            d.append([])
        row = d[i] + [''] * (7 - len(d[i]))
        d[i] = row + r
    return lab(d, tasks, f={'E': 'rp', 'F': 'rp', 'K': 'rp'}, x=extra, n=n, w={'I': 140, 'D': 140})


M4 = M('Lookup: mengambil data dari tabel lain', 'Menengah',
       'VLOOKUP persis dan perkiraan, INDEX + MATCH, XLOOKUP, dan menangani data yang tidak ditemukan dengan IFERROR dan IFNA.',
       [
L('VLOOKUP: mencari data dengan pencocokan persis', [
  'Data di kantor biasanya tersebar di beberapa tabel: tabel pesanan hanya berisi kode produk, sedangkan nama dan harganya ada di tabel master produk. <b>Lookup</b> mengambil data dari tabel master berdasarkan kunci yang sama, persis seperti JOIN di SQL.',
  '<code>VLOOKUP(nilai_dicari; tabel; kolom_ke; FALSE)</code> mencari <code>nilai_dicari</code> di <b>kolom pertama</b> tabel, lalu mengambil isi kolom ke-n di baris yang sama. Argumen terakhir <code>FALSE</code> (atau 0) berarti harus cocok persis. Selalu tulis FALSE untuk kode, nama, dan ID; jika dibiarkan kosong, VLOOKUP memakai pencocokan perkiraan dan bisa memberi hasil salah tanpa peringatan.',
  'Kunci tabel dengan <code>$</code> (<code>$H$2:$K$7</code>) agar tidak bergeser saat rumus disalin ke bawah. Hasil <code>#N/A</code> berarti nilainya tidak ditemukan; periksa salah ketik, spasi berlebih, atau kode angka yang tersimpan sebagai teks.',
  'Keterbatasan VLOOKUP: hanya bisa mencari di kolom paling kiri dan mengambil ke kanan, dan nomor kolomnya ikut salah jika ada kolom yang disisipkan. Karena itu INDEX + MATCH dan XLOOKUP sering lebih disukai.'],
  ex(_order_lab([])['d'], [('=VLOOKUP("SN-01";H2:K7;2;FALSE)', 'nama produk', None), ('=VLOOKUP("SN-01";H2:K7;4;FALSE)', 'harga', 'rp'), ('=VLOOKUP("KP-99";H2:K7;2;FALSE)', 'kode tidak ada di master', None)], w=36),
  xl=_order_lab([
    T('Di <code>D2</code>, ambil nama produk dari tabel master (H1:K7) dengan VLOOKUP pencocokan persis. Kunci tabelnya, isi ke bawah sampai D7.', 'D2', '=VLOOKUP(B2;$H$2:$K$7;2;FALSE)', fill='D2:D7', need=['VLOOKUP'], abs=True, err=True,
      h='=VLOOKUP(B2;$H$2:$K$7;2;FALSE). Baris kode KP-99 akan #N/A karena tidak ada di master; itu wajar.'),
    T('Di <code>E2</code>, ambil harga (kolom ke-4 tabel master). Isi ke bawah.', 'E2', '=VLOOKUP(B2;$H$2:$K$7;4;FALSE)', fill='E2:E7', need=['VLOOKUP'], abs=True, err=True),
    T('Di <code>F2</code>, hitung total = qty × harga. Isi ke bawah.', 'F2', '=C2*E2', fill='F2:F7', err=True)]),
  pts=['VLOOKUP mencari di kolom pertama dan mengambil kolom ke-n ke kanan.', 'Selalu FALSE untuk pencocokan persis; kunci tabel dengan $.', '#N/A = tidak ketemu: cek ejaan, spasi, angka vs teks.'],
  q=[['Pada =VLOOKUP(B2;$H$2:$K$7;3;FALSE), angka 3 berarti?', ['Ambil kolom ketiga dari tabel H:K (kolom J)', 'Kolom C lembar kerja', 'Baris ketiga'], 0, 'Dihitung dari kolom pertama tabel.'],
     ['Kenapa argumen terakhir sebaiknya FALSE?', ['Agar pencocokan persis', 'Agar lebih cepat', 'Agar bisa mencari ke kiri'], 0, 'Tanpa FALSE, VLOOKUP memakai perkiraan.']],
  an='VLOOKUP itu seperti mencari nama di buku telepon: kamu menelusuri kolom nama paling kiri, lalu membaca nomor di kolom kanan pada baris yang sama.',
  v3='join',
  ist=[('Lookup table / master data', 'Tabel acuan berisi data tetap seperti produk, karyawan, atau cabang.'), ('Primary key', 'Kolom unik yang menjadi kunci pencarian, misalnya kode produk.')]),

L('VLOOKUP perkiraan untuk tabel bertingkat', [
  'Pencocokan <b>perkiraan</b> (argumen terakhir TRUE atau dikosongkan) berguna untuk tabel bertingkat: komisi berdasarkan omzet, diskon berdasarkan jumlah beli, predikat nilai, atau tarif ongkir per berat. VLOOKUP mencari baris dengan nilai <b>terbesar yang masih ≤</b> nilai yang dicari.',
  'Syaratnya: kolom pertama tabel acuan harus berisi <b>batas bawah</b> dan <b>terurut naik</b>. Contoh tabel komisi: 0 → 0%, 10.000.000 → 2%, 25.000.000 → 3,5%, 50.000.000 → 5%. Omzet 32 juta jatuh di baris 25 juta, jadi komisinya 3,5%.',
  'Dibanding IFS bertingkat, tabel acuan lebih mudah diubah: jika manajemen mengganti tarif, kamu cukup mengubah tabel, tidak perlu mengedit ratusan rumus.'],
  ex([['Omzet', '', '', 'Batas', 'Komisi'], [32000000, '', '', 0, 0], [8500000, '', '', 10000000, 0.02], [61000000, '', '', 25000000, 0.035], ['', '', '', 50000000, 0.05]],
     [('=VLOOKUP(A2;$D$2:$E$5;2;TRUE)', '32 juta → baris 25 juta', 'pct'), ('=VLOOKUP(A3;$D$2:$E$5;2;TRUE)', '8,5 juta → baris 0', 'pct'), ('=A4*VLOOKUP(A4;$D$2:$E$5;2;TRUE)', 'nominal komisi', 'rp')]),
  xl=lab([['Sales', 'Omzet', 'Tarif komisi', 'Komisi', '', 'Batas omzet', 'Tarif'],
          ['Rina', 32000000, '', '', '', 0, 0], ['Joko', 8500000, '', '', '', 10000000, 0.02], ['Sari', 61000000, '', '', '', 25000000, 0.035],
          ['Tono', 25000000, '', '', '', 50000000, 0.05], ['Wulan', 49999000]], [
    T('Di <code>C2</code>, ambil tarif komisi dari tabel F1:G5 dengan VLOOKUP perkiraan (TRUE). Kunci tabel, isi ke bawah sampai C6.', 'C2', '=VLOOKUP(B2;$F$2:$G$5;2;TRUE)', fill='C2:C6', need=['VLOOKUP'], abs=True),
    T('Di <code>D2</code>, hitung nominal komisi = omzet × tarif. Isi ke bawah.', 'D2', '=B2*C2', fill='D2:D6')],
    f={'B': 'rp', 'C': 'pct', 'D': 'rp', 'F': 'rp', 'G': 'pct'}, n='komisi-sales.xlsx'),
  pts=['TRUE/perkiraan: mencari batas terbesar yang ≤ nilai.', 'Kolom pertama tabel acuan = batas bawah, terurut naik.', 'Tabel acuan lebih mudah dirawat daripada IF bertingkat.'],
  q=[['Omzet 25.000.000 dengan batas 0 / 10 jt / 25 jt / 50 jt. Baris yang dipakai?', ['25 jt', '10 jt', '50 jt'], 0, 'Nilai sama dengan batas termasuk baris itu.'],
     ['Apa syarat pencocokan perkiraan?', ['Kolom pertama terurut naik', 'Tabel harus berwarna', 'Kolom terakhir berisi angka'], 0, 'Tanpa urutan, hasilnya bisa salah.']],
  an='Pencocokan perkiraan itu seperti tangga tarif tol: kamu dikenai tarif golongan yang batas bawahnya sudah kamu lewati.'),

L('INDEX dan MATCH: lookup yang fleksibel', [
  '<code>MATCH(nilai; rentang; 0)</code> memberi <b>posisi</b> nilai di rentang (urutan ke-berapa). <code>INDEX(rentang; nomor)</code> mengambil isi pada posisi itu. Digabung: <code>=INDEX(kolom_hasil; MATCH(nilai; kolom_cari; 0))</code>.',
  'Keunggulannya dibanding VLOOKUP: bisa mengambil kolom di <b>kiri</b> kolom pencarian, tidak rusak saat kolom disisipkan, dan bisa dipakai dua arah: <code>INDEX(tabel; MATCH(baris); MATCH(kolom))</code> untuk mengambil nilai di persilangan baris dan kolom, misalnya harga per kota dan per ukuran.',
  'INDEX + MATCH bekerja di semua versi Excel, termasuk Excel 2010 yang masih dipakai banyak kantor pemerintahan dan sekolah, sehingga penting dikuasai walaupun sudah ada XLOOKUP.'],
  ex(PROD, [('=MATCH("TH-01";A2:A7;0)', 'posisi ke-3', None), ('=INDEX(B2:B7;3)', None, None), ('=INDEX(B2:B7;MATCH("SN-02";A2:A7;0))', None, None), ('=INDEX(A2:A7;MATCH("Madu Hutan 500ml";B2:B7;0))', 'mencari ke kiri', None)], w=44),
  xl=lab([['Kota \\ Berat (kg)', 1, 3, 5, 10, '', 'Kota', 'Berat', 'Ongkir'],
          ['Medan', 18000, 32000, 45000, 78000, '', 'Bandung', 5, ''], ['Jakarta', 12000, 22000, 31000, 55000, '', 'Medan', 10, ''],
          ['Bandung', 14000, 25000, 36000, 62000, '', 'Makassar', 1, ''], ['Surabaya', 15000, 27000, 38000, 66000, '', 'Jakarta', 3, ''],
          ['Makassar', 24000, 41000, 58000, 99000]], [
    T('Di <code>I2</code>, ambil ongkir dari tabel B2:E6 berdasarkan kota (G2) dan berat (H2) dengan INDEX dan dua MATCH. Kunci rentang tabel, isi ke bawah sampai I5.', 'I2', '=INDEX($B$2:$E$6;MATCH(G2;$A$2:$A$6;0);MATCH(H2;$B$1:$E$1;0))', fill='I2:I5', need=['INDEX', 'MATCH'], abs=True,
      h='MATCH pertama mencari kota di A2:A6 (baris), MATCH kedua mencari berat di B1:E1 (kolom).')],
    f={'B': 'rp', 'C': 'rp', 'D': 'rp', 'E': 'rp', 'I': 'rp'}, cf={'B1': 'int', 'C1': 'int', 'D1': 'int', 'E1': 'int'}, n='tabel-ongkir.xlsx', w={'A': 140}),
  pts=['MATCH memberi posisi; INDEX mengambil isi pada posisi.', 'Bisa mencari ke kiri dan tahan sisip kolom.', 'Dua MATCH untuk lookup dua arah (baris dan kolom).'],
  q=[['=MATCH("C";{"A","B","C"};0) bernilai?', ['3', 'C', 'TRUE'], 0, 'Posisi ketiga.'],
     ['Kelebihan INDEX+MATCH dibanding VLOOKUP?', ['Bisa mengambil kolom di sebelah kiri kolom pencarian', 'Selalu lebih pendek', 'Tidak butuh tanda $'], 0, 'VLOOKUP hanya bisa ke kanan.']],
  an='MATCH itu seperti menanyakan "kamu di kursi nomor berapa?", lalu INDEX pergi ke kursi nomor itu dan mengambil barangnya.',
  v3='matrix'),

L('XLOOKUP: lookup modern di Excel 365', [
  '<code>XLOOKUP(nilai; kolom_cari; kolom_hasil; [jika_tidak_ada]; [mode_cocok]; [mode_cari])</code> menggantikan VLOOKUP, HLOOKUP, dan INDEX+MATCH sekaligus. Pencocokan persis sudah menjadi bawaan, bisa mencari ke kiri atau ke kanan, dan argumen keempat langsung memberi nilai pengganti jika tidak ditemukan.',
  '<b>Mode cocok</b>: 0 persis (bawaan), -1 persis atau nilai lebih kecil berikutnya (untuk tabel bertingkat tanpa harus urut), 1 persis atau lebih besar berikutnya, 2 wildcard. <b>Mode cari</b>: 1 dari atas, -1 dari bawah, berguna untuk mengambil transaksi <i>terakhir</i> seorang pelanggan.',
  'Jika kolom hasil berisi beberapa kolom (misalnya C2:D7), XLOOKUP mengembalikan beberapa nilai sekaligus yang <b>tumpah</b> (spill) ke sel di sebelahnya. XLOOKUP tersedia di Excel 365, Excel 2021 ke atas, dan Google Sheets; di Excel 2019 ke bawah, pakai INDEX+MATCH.'],
  ex(PROD, [('=XLOOKUP("SN-02";A2:A7;D2:D7)', None, 'rp'), ('=XLOOKUP("KP-99";A2:A7;B2:B7;"Tidak terdaftar")', None, None), ('=XLOOKUP("Teh Melati";B2:B7;A2:A7)', 'ke kiri', None), ('=XLOOKUP("Kopi*";B2:B7;B2:B7;;2)', 'wildcard', None), ('=XLOOKUP("Minuman";C2:C7;B2:B7;;0;-1)', 'minuman terakhir di daftar', None)], w=46),
  xl=_order_lab([
    T('Di <code>D2</code>, ambil nama produk dengan XLOOKUP dan tulis <code>"Tidak terdaftar"</code> jika kodenya tidak ada. Isi ke bawah sampai D7.', 'D2', '=XLOOKUP(B2;$H$2:$H$7;$I$2:$I$7;"Tidak terdaftar")', fill='D2:D7', need=['XLOOKUP'], abs=True),
    T('Di <code>E2</code>, ambil harga dengan XLOOKUP, beri 0 jika tidak ada. Isi ke bawah.', 'E2', '=XLOOKUP(B2;$H$2:$H$7;$K$2:$K$7;0)', fill='E2:E7', need=['XLOOKUP'], abs=True),
    T('Di <code>F2</code>, hitung total qty × harga. Isi ke bawah.', 'F2', '=C2*E2', fill='F2:F7')], n='pesanan-xlookup.xlsx'),
  pts=['XLOOKUP: cari, hasil, dan nilai jika tidak ada dalam satu fungsi.', 'Mode cari -1 mengambil kecocokan terakhir.', 'Kolom hasil ganda menghasilkan spill.'],
  q=[['Argumen keempat XLOOKUP dipakai untuk?', ['Nilai jika tidak ditemukan', 'Nomor kolom', 'Urutan data'], 0, 'Tidak perlu IFERROR lagi.'],
     ['Untuk mengambil transaksi terakhir pelanggan, mode cari yang dipakai?', ['-1', '1', '2'], 0, '-1 mencari dari bawah.']],
  an='XLOOKUP itu seperti aplikasi peta modern: kamu cukup bilang tujuan dan jalur cadangan, tidak perlu menghitung belokan seperti peta kertas (VLOOKUP).',
  v3='join'),

L('IFERROR, IFNA, dan menangani data yang tidak ketemu', [
  'Error di lembar kerja merusak total: satu sel <code>#N/A</code> membuat <code>SUM</code> seluruh kolom ikut <code>#N/A</code>. <code>IFERROR(rumus; pengganti)</code> mengganti error apa pun dengan nilai lain, misalnya 0 atau teks "Cek kode".',
  '<code>IFNA</code> hanya mengganti <code>#N/A</code> dan membiarkan error lain tetap terlihat. Ini lebih aman: jika ada <code>#DIV/0!</code> atau <code>#VALUE!</code>, kamu tetap tahu ada masalah lain yang harus diperbaiki, bukan disembunyikan.',
  'Prinsip profesional: jangan menyembunyikan error demi tampilan rapi. Ganti dengan penanda yang jelas ("Tidak ada di master"), lalu hitung jumlahnya dengan COUNTIF agar data yang bermasalah bisa ditindaklanjuti oleh pemilik data.'],
  ex([['Omzet', 'Transaksi'], [1500000, 0], [900000, 12]], [('=A2/B2', None, None), ('=IFERROR(A2/B2;0)', None, 'rp'), ('=IFERROR(A3/B3;0)', None, 'rp'), ('=IFNA(VLOOKUP("X";A2:B3;2;FALSE);"Tidak ada")', None, None)]),
  xl=_order_lab([
    T('Di <code>D2</code>, ambil nama produk dengan VLOOKUP, dan jika tidak ada tulis <code>"Cek kode"</code> memakai IFNA. Isi ke bawah sampai D7.', 'D2', '=IFNA(VLOOKUP(B2;$H$2:$K$7;2;FALSE);"Cek kode")', fill='D2:D7', need=['IFNA', 'VLOOKUP'], abs=True),
    T('Di <code>E2</code>, ambil harga dan ganti error dengan 0 memakai IFERROR. Isi ke bawah.', 'E2', '=IFERROR(VLOOKUP(B2;$H$2:$K$7;4;FALSE);0)', fill='E2:E7', need=['IFERROR'], abs=True),
    T('Di <code>F2</code>, hitung total. Isi ke bawah.', 'F2', '=C2*E2', fill='F2:F7'),
    T('Di <code>D9</code>, hitung berapa pesanan yang kodenya bermasalah dengan COUNTIF pada kolom D.', 'D9', '=COUNTIF(D2:D7;"Cek kode")', need=['COUNTIF'])],
    extra={'C9': 'Kode bermasalah'}, n='pesanan-iferror.xlsx'),
  pts=['IFERROR mengganti semua error; IFNA hanya #N/A.', 'Error di satu sel membuat SUM ikut error.', 'Tandai dan hitung data bermasalah, jangan disembunyikan.'],
  q=[['Kenapa IFNA kadang lebih baik daripada IFERROR?', ['Error selain #N/A tetap terlihat', 'IFNA lebih cepat', 'IFERROR tidak bisa dipakai di VLOOKUP'], 0, 'Kesalahan rumus lain tidak tersembunyi.'],
     ['=SUM(A1:A5) dengan A3 berisi #N/A menghasilkan?', ['#N/A', 'Jumlah tanpa A3', '0'], 0, 'Error menular.']],
  an='IFERROR itu seperti catatan "barang habis" di rak yang kosong: pembeli tidak bingung melihat rak kosong, dan petugas tetap tahu harus mengisi ulang.',
  ist=[('Error handling', 'Cara menangani hasil error agar laporan tetap terbaca dan masalah tetap terlacak.')]),
       ])

DUP = [['Tanggal', 'No Faktur', 'Pelanggan', 'Kota', 'Nilai', 'Duplikat?', 'Nilai valid?'],
       ['2026-12-01', 'INV-001', 'Budi', 'Medan', 250000, '', ''], ['2026-12-01', 'INV-002', 'Siti', 'Jakarta', 480000, '', ''],
       ['2026-12-02', 'INV-002', 'Siti', 'Jakarta', 480000, '', ''], ['2026-12-02', 'INV-003', 'Rizky', 'Bandung', '', '', ''],
       ['2026-12-03', 'INV-004', 'Dewi', 'Surabaya', -150000, '', ''], ['2026-12-03', 'INV-005', 'Ahmad', 'Makassar', 910000, '', ''],
       ['2026-12-04', 'INV-006', 'Budi', 'Medan', 'tiga ratus ribu', '', ''], ['2026-12-04', 'INV-007', 'Lina', 'Medan', 320000, '', '']]

M5 = M('Merapikan data sebelum dianalisis', 'Menengah',
       'Excel Table, sort dan filter, menghapus duplikat, validasi data, conditional formatting, checklist kualitas data dengan rumus, dan Power Query.',
       [
L('Excel Table (Ctrl+T) dan structured reference', [
  'Sebelum menganalisis, ubah rentang data menjadi <b>Excel Table</b>: klik salah satu sel data, tekan <b>Ctrl+T</b>, centang "My table has headers", lalu beri nama di tab Table Design (misalnya <code>tblJual</code>). Syarat data yang baik: satu baris judul, satu baris per transaksi, tidak ada baris atau kolom kosong, tidak ada sel gabungan (merge).',
  'Keuntungan Table: (1) rumus otomatis terisi ke baris baru, (2) PivotTable dan grafik yang memakai Table otomatis mencakup data baru saat di-refresh, (3) baris berwarna selang-seling dan tombol filter muncul otomatis, (4) rumus memakai <b>structured reference</b> yang mudah dibaca: <code>=[@Qty]*[@Harga]</code> dan <code>=SUM(tblJual[Omzet])</code>.',
  'Structured reference tidak perlu tanda $ karena nama kolom tidak bergeser. Ini salah satu tanda file Excel yang dibuat secara profesional, dan sangat disarankan untuk proyek portofolio.'],
  '=[@Qty]*[@Harga]                         → omzet baris ini (kolom terhitung di dalam Table)\n=SUM(tblJual[Omzet])                     → total semua omzet, ikut bertambah saat ada baris baru\n=SUMIFS(tblJual[Omzet];tblJual[Kota];"Medan")\n=COUNTA(tblJual[No Faktur])              → jumlah transaksi\n=tblJual[@[Qty]:[Harga]]                 → rentang dua kolom pada baris ini',
  tb=[tab('Rentang biasa vs Excel Table', ['Aspek', 'Rentang biasa', 'Excel Table'], [
      ['Data baru', 'Rumus dan pivot harus diubah rentangnya', 'Otomatis ikut'], ['Rumus', '=SUM($E$2:$E$500)', '=SUM(tblJual[Omzet])'],
      ['Kolom rumus', 'Ditarik manual ke bawah', 'Terisi otomatis untuk seluruh kolom'], ['Filter dan gaya', 'Dibuat manual', 'Langsung ada'], ['Total baris', 'Rumus manual', 'Centang Total Row']])],
  pts=['Ctrl+T, beri nama tabel (tblJual).', 'Satu baris judul, satu baris per transaksi, tanpa sel merge.', 'Structured reference: [@Kolom] dan tblJual[Kolom].'],
  q=[['Keuntungan utama memakai Excel Table sebagai sumber PivotTable?', ['Data baru ikut masuk saat refresh', 'File menjadi read-only', 'Rumus tidak bisa dipakai'], 0, 'Rentang Table tumbuh otomatis.'],
     ['Arti [@Qty] di rumus Table?', ['Nilai kolom Qty pada baris yang sama', 'Seluruh kolom Qty', 'Sel Q1'], 0, '@ berarti baris ini.']],
  an='Excel Table itu seperti lemari arsip berlabel dengan laci yang bisa memanjang sendiri: setiap dokumen baru langsung masuk ke tempat yang benar.',
  ist=[('Tidy data', 'Data rapi: satu variabel per kolom, satu pengamatan per baris, satu nilai per sel.'), ('Structured reference', 'Rujukan rumus dengan nama tabel dan kolom, bukan alamat sel.')]),

L('Sort, filter, hapus duplikat, dan menandai duplikat dengan rumus', [
  '<b>Sort</b> (Data &gt; Sort) mengurutkan berdasarkan satu atau beberapa kolom, misalnya kota A-Z lalu omzet terbesar. Pastikan seluruh tabel ikut terpilih agar baris tidak tercampur. <b>Filter</b> (Ctrl+Shift+L) menyembunyikan baris yang tidak memenuhi syarat tanpa menghapusnya.',
  '<b>Remove Duplicates</b> (Data &gt; Remove Duplicates) menghapus baris kembar berdasarkan kolom yang dipilih. Hati-hati: fitur ini menghapus permanen. Praktik aman: tandai dulu duplikatnya dengan rumus, periksa, baru hapus.',
  'Rumus penanda duplikat: <code>=IF(COUNTIF($B$2:B2;B2)&gt;1;"Duplikat";"")</code>. Rentang <code>$B$2:B2</code> bertambah panjang saat disalin ke bawah (awal dikunci, akhir relatif), sehingga kemunculan pertama tidak ditandai, hanya kemunculan berikutnya. Teknik <b>rentang yang membesar</b> ini juga dipakai untuk nomor urut per kelompok dan total berjalan.'],
  ex(DUP, [('=COUNTIF($B$2:B2;B2)', 'di baris 2: kemunculan ke-1', None), ('=COUNTIF($B$2:B4;B4)', 'di baris 4: INV-002 kemunculan ke-2', None), ('=SUM($E$2:E3)', 'total berjalan sampai baris 3', 'rp')], w=40),
  xl=lab(DUP, [
    T('Di <code>F2</code>, tandai <code>"Duplikat"</code> jika nomor faktur sudah muncul di baris sebelumnya, selain itu kosong (""). Pakai rentang yang membesar $B$2:B2, isi ke bawah sampai F9.', 'F2', '=IF(COUNTIF($B$2:B2;B2)>1;"Duplikat";"")', fill='F2:F9', need=['COUNTIF'], abs=True),
    T('Di <code>G2</code>, tulis TRUE jika nilai berupa angka <b>dan</b> lebih dari 0, memakai AND dan ISNUMBER. Isi ke bawah dan lihat tiga baris yang bermasalah.', 'G2', '=AND(ISNUMBER(E2);E2>0)', fill='G2:G9', need=['ISNUMBER', 'AND'])],
    f={'A': 'date', 'E': 'rp'}, n='transaksi-kotor.xlsx'),
  pts=['Sort seluruh tabel, filter untuk menyembunyikan sementara.', 'Tandai duplikat dulu dengan COUNTIF rentang membesar, baru hapus.', 'Rentang $B$2:B2 juga dipakai untuk total berjalan dan nomor urut.'],
  q=[['Kenapa memakai $B$2:B2, bukan $B$2:$B$9, untuk menandai duplikat?', ['Agar kemunculan pertama tidak ikut ditandai', 'Agar lebih cepat', 'Karena $B$9 tidak boleh dipakai'], 0, 'Rentang hanya sampai baris saat ini.'],
     ['Fitur yang menyembunyikan baris tanpa menghapusnya?', ['Filter', 'Remove Duplicates', 'Delete'], 0, 'Filter hanya menyembunyikan.']],
  an='Menandai duplikat dengan rentang yang membesar itu seperti absensi: saat namamu dipanggil kedua kalinya, guru tahu ada yang menitip absen.'),

L('Data validation dan conditional formatting', [
  '<b>Data Validation</b> (Data &gt; Data Validation) mencegah salah ketik sejak awal: daftar pilihan dropdown (List: Medan, Jakarta, Bandung), angka dalam rentang tertentu (qty 1-1000), tanggal dalam periode, atau panjang teks tertentu (kode 6 karakter). Isi <i>Input Message</i> sebagai petunjuk dan <i>Error Alert</i> sebagai peringatan.',
  'Untuk dropdown yang mudah diperbarui, ambil daftar pilihan dari kolom di sheet referensi atau dari Table, bukan diketik manual. Di Excel 365, sumber dropdown bisa berupa rumus spill seperti <code>=UNIQUE(tblJual[Kota])</code> yang disimpan di sheet bantu.',
  '<b>Conditional Formatting</b> (Home &gt; Conditional Formatting) mewarnai sel berdasarkan nilainya: <i>Highlight Cells Rules</i> (lebih besar dari, duplikat), <i>Top/Bottom</i> (10 teratas), <i>Data Bars</i> (batang di dalam sel), <i>Color Scales</i> (gradasi warna, heatmap), dan <i>Icon Sets</i> (panah naik-turun). Pilihan <b>Use a formula</b> paling fleksibel: <code>=$E2&lt;0</code> mewarnai seluruh baris jika nilai negatif.',
  'Prinsip desain: warna untuk menarik perhatian ke hal penting (stok habis, target tidak tercapai), bukan dekorasi. Dua atau tiga aturan sudah cukup; terlalu banyak warna justru membuat pembaca bingung.'],
  'Data Validation\n  Allow: List          Source: =$H$2:$H$6               → dropdown kota\n  Allow: Whole number  Between 1 and 1000               → qty masuk akal\n  Allow: Custom        =COUNTIF($B:$B;B2)=1             → menolak no faktur ganda\n\nConditional Formatting > New Rule > Use a formula\n  =$E2<0                → seluruh baris merah jika nilai negatif\n  =$D2<$G$1             → stok di bawah batas minimum\n  =$C2=MAX($C$2:$C$50)  → sorot penjualan tertinggi',
  xlp=dict(n='Nilai per kota', d=[['Kota', 'Bulan', 'Omzet'], *[[k, b, v] for k, row in zip(['Medan', 'Jakarta', 'Bandung', 'Surabaya', 'Makassar'], [[42, 45, 51, 49], [88, 91, 85, 97], [37, 33, 30, 28], [40, 44, 47, 52], [18, 21, 25, 29]]) for b, v in zip(['1 Sep', '2 Okt', '3 Nov', '4 Des'], [x * 1000000 for x in row])]],
           f={'Omzet': 'rp'}, start=dict(r='Kota', c='Bulan', v='Omzet', agg='sum', heat=True, chart=''),
           tasks=[dict(q='Nyalakan dan matikan <b>Skala warna</b> untuk melihat efek heatmap. Kota mana yang omzetnya terus turun dari September ke Desember?', want=dict(heat=False), h='Bandung: warnanya makin pucat setiap bulan.'),
                  dict(q='Nyalakan lagi skala warna agar tabel siap dipresentasikan.', want=dict(heat=True))]),
  pts=['Data Validation mencegah salah input: list, angka, tanggal, custom.', 'Conditional formatting: highlight, data bars, color scales, icon sets, formula.', 'Warna untuk menarik perhatian ke hal penting, maksimal 2-3 aturan.'],
  q=[['Rumus conditional formatting untuk mewarnai seluruh baris jika kolom E negatif?', ['=$E2<0', '=E$2<0', '=$E$2<0'], 0, 'Kunci kolom, biarkan baris relatif.'],
     ['Fitur untuk membuat dropdown pilihan kota?', ['Data Validation > List', 'Sort', 'Text to Columns'], 0, 'List mengambil daftar dari rentang.']],
  an='Data validation itu seperti palang pintu parkir yang hanya menerima kartu yang benar; conditional formatting seperti lampu indikator di dasbor mobil.'),

L('Checklist kualitas data dengan rumus', [
  'Sebelum membuat laporan, analis profesional selalu menjalankan pemeriksaan kualitas data. Enam pertanyaan dasar: (1) berapa baris dan apakah sesuai sumber, (2) apakah ada sel kosong di kolom wajib, (3) apakah ada duplikat kunci, (4) apakah kolom angka benar-benar angka, (5) apakah ada nilai di luar akal (negatif, terlalu besar), (6) apakah rentang tanggal sesuai periode.',
  'Semuanya bisa dihitung dengan rumus yang sudah kamu pelajari: <code>COUNTA</code>, <code>COUNTBLANK</code>, <code>SUMPRODUCT((COUNTIF(rentang;rentang)&gt;1)*1)</code> untuk jumlah baris yang kuncinya kembar, <code>COUNT</code> dibanding <code>COUNTA</code> untuk angka yang tersimpan sebagai teks, <code>COUNTIF(rentang;"&lt;0")</code>, serta <code>MIN</code> dan <code>MAX</code> tanggal.',
  'Simpan hasil pemeriksaan di sheet <b>"Cek Data"</b> di dalam workbook. Perekrut yang membuka proyek portofoliomu akan melihat bahwa kamu tidak langsung percaya pada data mentah, kebiasaan yang membedakan analis junior dari yang matang.'],
  ex(DUP, [('=COUNTA(B2:B9)', 'jumlah baris', None), ('=COUNTBLANK(E2:E9)', 'nilai kosong', None), ('=SUMPRODUCT((COUNTIF(B2:B9;B2:B9)>1)*1)', 'baris dengan faktur kembar', None), ('=COUNTA(E2:E9)-COUNT(E2:E9)', 'nilai berupa teks', None), ('=COUNTIF(E2:E9;"<0")', 'nilai negatif', None), ('=MAX(A2:A9)-MIN(A2:A9)+1', 'jumlah hari dalam data', None)], w=44),
  xl=lab(DUP, [
    T('Di <code>J2</code>, hitung jumlah baris data dari kolom No Faktur dengan COUNTA.', 'J2', '=COUNTA(B2:B9)', need=['COUNTA']),
    T('Di <code>J3</code>, hitung nilai yang kosong dengan COUNTBLANK.', 'J3', '=COUNTBLANK(E2:E9)', need=['COUNTBLANK']),
    T('Di <code>J4</code>, hitung baris yang nomor fakturnya kembar dengan SUMPRODUCT dan COUNTIF.', 'J4', '=SUMPRODUCT((COUNTIF(B2:B9;B2:B9)>1)*1)', need=['SUMPRODUCT', 'COUNTIF'], h='COUNTIF(B2:B9;B2:B9) menghitung setiap faktur muncul berapa kali; >1 menandai yang kembar; *1 mengubah TRUE menjadi 1.'),
    T('Di <code>J5</code>, hitung nilai yang tersimpan sebagai teks: COUNTA dikurangi COUNT pada kolom E.', 'J5', '=COUNTA(E2:E9)-COUNT(E2:E9)'),
    T('Di <code>J6</code>, hitung nilai negatif dengan COUNTIF.', 'J6', '=COUNTIF(E2:E9;"<0")', need=['COUNTIF'])],
    f={'A': 'date', 'E': 'rp'}, x={'I1': 'Pemeriksaan', 'J1': 'Hasil', 'I2': 'Jumlah baris', 'I3': 'Nilai kosong', 'I4': 'Faktur kembar', 'I5': 'Nilai berupa teks', 'I6': 'Nilai negatif'},
    n='cek-kualitas-data.xlsx', w={'I': 150}),
  pts=['Enam cek: jumlah baris, kosong, duplikat, tipe, nilai aneh, rentang tanggal.', 'COUNTA − COUNT = angka yang tersimpan sebagai teks.', 'Simpan hasil cek di sheet "Cek Data".'],
  q=[['COUNTA(E2:E9)=7 dan COUNT(E2:E9)=6. Artinya?', ['Satu nilai berupa teks', 'Satu sel kosong', 'Tidak ada masalah'], 0, 'COUNTA menghitung teks, COUNT tidak.'],
     ['Kenapa pemeriksaan kualitas data dilakukan sebelum analisis?', ['Agar kesimpulan tidak salah karena data kotor', 'Agar file lebih besar', 'Karena PivotTable mewajibkannya'], 0, 'Garbage in, garbage out.']],
  an='Cek kualitas data itu seperti memeriksa bahan sebelum memasak: telur yang busuk akan merusak seluruh kue, sehebat apa pun resepnya.',
  ist=[('Garbage in, garbage out', 'Data buruk menghasilkan kesimpulan buruk, seakurat apa pun rumusnya.'), ('Data profiling', 'Meringkas isi data (jumlah, kosong, unik, min, max) untuk memahami kualitasnya.')]),

L('Power Query: membersihkan data tanpa rumus', [
  '<b>Power Query</b> (Data &gt; Get &amp; Transform) adalah alat untuk mengambil dan membersihkan data secara berulang. Kamu merekam langkah-langkah pembersihan sekali, misalnya hapus kolom, trim, ubah tipe, pisah kolom, gabung tabel, lalu setiap bulan cukup tekan <b>Refresh</b> untuk data baru. Tidak ada rumus yang harus disalin ulang.',
  'Alur kerjanya: <b>Get Data</b> dari file CSV, Excel, folder, database, atau web → editor Power Query terbuka → setiap klik menjadi satu <i>Applied Step</i> di panel kanan → <b>Close &amp; Load</b> ke sheet atau ke Data Model. Langkah-langkah itu disimpan dalam bahasa <b>M</b> yang bisa dilihat di Advanced Editor.',
  'Fitur yang paling sering dipakai: <i>Remove Columns</i>, <i>Change Type</i>, <i>Trim/Clean/Capitalize</i>, <i>Split Column by Delimiter</i>, <i>Replace Values</i>, <i>Remove Duplicates</i>, <i>Unpivot Columns</i> (mengubah tabel lebar menjadi panjang), <i>Merge Queries</i> (seperti VLOOKUP/JOIN), dan <i>Append Queries</i> (menumpuk data beberapa bulan). <b>From Folder</b> menggabungkan semua file di satu folder, misalnya 12 file laporan bulanan, dalam satu langkah.',
  'Kapan rumus, kapan Power Query? Rumus untuk perhitungan yang perlu terlihat dan mudah diubah. Power Query untuk pembersihan berulang dan data besar (ratusan ribu baris). Di lowongan Data Analyst, "Power Query" sering muncul bersama "Power BI" karena editornya sama.'],
  'let\n    Sumber   = Csv.Document(File.Contents("C:\\data\\penjualan_des.csv"), [Delimiter=";", Encoding=65001]),\n    Judul    = Table.PromoteHeaders(Sumber),\n    Tipe     = Table.TransformColumnTypes(Judul, {{"Tanggal", type date}, {"Qty", Int64.Type}, {"Harga", Currency.Type}}),\n    Rapi     = Table.TransformColumns(Tipe, {{"Kota", each Text.Proper(Text.Trim(_)), type text}}),\n    TanpaDup = Table.Distinct(Rapi, {"No Faktur"}),\n    Omzet    = Table.AddColumn(TanpaDup, "Omzet", each [Qty] * [Harga], Currency.Type)\nin\n    Omzet',
  tb=[tab('Langkah Power Query yang sering dipakai', ['Langkah (menu)', 'Gunanya', 'Setara di rumus'], [
      ['Transform > Format > Trim / Capitalize Each Word', 'Merapikan teks', 'TRIM, PROPER'], ['Split Column > By Delimiter', 'Memecah kode atau nama', 'TEXTBEFORE, TEXTAFTER'],
      ['Data Type', 'Mengubah teks menjadi angka atau tanggal', 'VALUE, DATE'], ['Remove Duplicates', 'Membuang baris kembar', 'COUNTIF penanda'],
      ['Merge Queries', 'Mengambil kolom dari tabel lain', 'XLOOKUP / VLOOKUP'], ['Append Queries / From Folder', 'Menumpuk data banyak bulan', 'salin-tempel manual'],
      ['Unpivot Columns', 'Tabel lebar (Jan, Feb, …) menjadi panjang (Bulan, Nilai)', 'tidak praktis dengan rumus'], ['Group By', 'Meringkas per kelompok', 'SUMIFS / PivotTable']])],
  pts=['Power Query merekam langkah pembersihan; data baru cukup di-Refresh.', 'Applied Steps disimpan dalam bahasa M.', 'From Folder, Merge, Append, dan Unpivot adalah fitur andalan.'],
  q=[['Keunggulan utama Power Query dibanding membersihkan manual dengan rumus?', ['Langkahnya bisa diulang dengan sekali Refresh', 'Selalu lebih berwarna', 'Tidak butuh data'], 0, 'Proses berulang menjadi otomatis.'],
     ['Langkah untuk mengubah kolom Jan, Feb, Mar menjadi dua kolom Bulan dan Nilai?', ['Unpivot Columns', 'Merge Queries', 'Remove Duplicates'], 0, 'Unpivot memanjangkan tabel lebar.']],
  an='Power Query itu seperti resep tetap di dapur restoran: koki menulis langkahnya sekali, lalu setiap hari bahan baru diolah dengan cara yang persis sama.',
  ist=[('ETL', 'Extract, Transform, Load: ambil, bersihkan, muat data. Power Query adalah alat ETL di Excel.'), ('Applied Steps', 'Daftar langkah transformasi yang terekam di Power Query.'), ('M language', 'Bahasa di balik Power Query.')]),
       ])
