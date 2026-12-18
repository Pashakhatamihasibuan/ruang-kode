"""Isi jalur Microsoft Word: dari mengetik dan memformat sampai skripsi, mail merge, makro, Copilot, dan dokumen kantor."""
from alat_lib import M, P, q

WORD = [
M('Dasar Microsoft Word', 'Pemula',
  'Antarmuka Word, format karakter dan paragraf, styles dan heading, serta tabel dan gambar.',
  ['Word', 'Format', 'Styles', 'Tabel'], [
P('Antarmuka Word dan dokumen pertama',
  ['**Microsoft Word** adalah aplikasi pengolah kata untuk membuat surat, laporan, skripsi, CV, dan dokumen kantor. Word tersedia sebagai aplikasi desktop (Windows dan Mac), **Word untuk web** yang gratis di browser, dan aplikasi ponsel. File disimpan sebagai `.docx`.',
   'Bagian atas layar adalah **Ribbon** berisi tab Home, Insert, Layout, References, Review, dan View. Di bawahnya ada **penggaris**, lalu halaman dokumen, dan di paling bawah **status bar** yang menampilkan jumlah halaman, jumlah kata, bahasa, dan zoom.'],
  '''Langkah membuat dokumen pertama
1. Buka Word > Blank document (atau office.com > Word untuk web)
2. Ketik: "Undangan Rapat Pengurus Koperasi"
3. Tekan Enter, ketik isi undangan
4. Ctrl+S > pilih OneDrive atau folder Dokumen
5. Beri nama: 2026-12-20_Undangan-Rapat.docx
6. File > Export > Create PDF untuk dikirim''', 'text',
  ('Word adalah pengolah kata; Ribbon berisi semua perintah yang dikelompokkan per tab.',
   'Word seperti mesin tik yang sangat pintar: bisa menghapus tanpa tip-ex, menyalin halaman, dan merapikan tulisan otomatis.',
   'Hampir semua kantor, kampus, dan instansi pemerintah di Indonesia memakai dokumen Word; kemampuan Word yang rapi adalah syarat dasar di lowongan administrasi.'),
  ['File Word berformat .docx dan bisa diekspor ke PDF.', 'Ribbon berisi tab Home, Insert, Layout, References, Review, View.', 'Simpan di OneDrive agar tersimpan otomatis (AutoSave).'],
  [q('Format file bawaan Word modern?', ['.docx', '.xlsx', '.pptx'], 0, '.xlsx untuk Excel dan .pptx untuk PowerPoint.'),
   q('Tab Ribbon untuk daftar isi dan sitasi?', ['References', 'Insert', 'View'], 0, 'References berisi Table of Contents, Citations, dan Captions.')],
  [('Ribbon', 'Pita perintah di atas layar yang dibagi per tab.'),
   ('AutoSave', 'Penyimpanan otomatis untuk file di OneDrive atau SharePoint.'),
   ('Status bar', 'Baris bawah yang menampilkan halaman, jumlah kata, dan zoom.')],
  ('Penamaan file yang rapi di kantor', 'Mudah dicari dan diurutkan.',
   '''Pola: TAHUN-BULAN-TANGGAL_Jenis_Pokok_vVersi.docx
2026-12-20_Undangan_Rapat-Pengurus_v1.docx
2026-12-21_Notulen_Rapat-Pengurus_v1.docx
2026-12-22_Laporan_Keuangan-Q4_v3-final.pdf''', 'text'),
  ['# Cara kerjanya di balik layar',
   'File `.docx` sebenarnya adalah arsip ZIP berisi beberapa file XML: satu untuk isi (`document.xml`), satu untuk styles, satu untuk pengaturan, dan folder untuk gambar. Karena itu `.docx` lebih kecil dan lebih aman dibanding format lama `.doc`. Saat file disimpan di OneDrive, perubahan dikirim ke cloud setiap beberapa detik sehingga beberapa orang bisa mengedit bersamaan.',
   '# Praktik terbaik di industri',
   'Simpan dokumen kerja di OneDrive atau SharePoint kantor agar ada riwayat versi. Kirim dokumen final dalam PDF agar tata letak tidak berubah di komputer penerima. Gunakan nama file yang konsisten dan hindari nama seperti `final_final_revisi2.docx`.',
   '# Kesalahan umum dan cara men-debug',
   'Lupa menyimpan sehingga pekerjaan hilang saat listrik padam; aktifkan AutoSave atau cek **File > Info > Manage Document > Recover Unsaved Documents**. Tata letak berubah di komputer lain biasanya karena font tidak terpasang; kirim PDF atau sematkan font lewat **File > Options > Save > Embed fonts**.',
   '# Catatan mentor',
   'Banyak orang merasa "bisa Word", tetapi hanya sedikit yang memakai fitur yang membuat kerja cepat seperti styles, daftar isi otomatis, dan mail merge; jalur ini mengajarkan semuanya. Pertanyaan wawancara admin: **"Bagaimana memastikan dokumen tampil sama di komputer atasan?"** Jawab: kirim PDF, pakai font standar atau sematkan font, dan periksa dengan Print Preview.'],
  [('Mengenal tab Ribbon', None, '''Home       huruf, paragraf, styles, find & replace
Insert     tabel, gambar, header/footer, nomor halaman, simbol
Layout     margin, orientasi, ukuran kertas, kolom, section break
References daftar isi, footnote, sitasi, caption, cross-reference
Review     ejaan, komentar, track changes, bandingkan dokumen
View       mode baca, navigation pane, zoom, makro''', 'text'),
   ('Shortcut wajib', None, '''Ctrl+S simpan      Ctrl+Z batal      Ctrl+Y ulangi
Ctrl+B tebal       Ctrl+I miring     Ctrl+U garis bawah
Ctrl+C / Ctrl+V    salin / tempel
Ctrl+Shift+V       tempel hanya teks (tanpa format asal)
Ctrl+Enter         halaman baru      Ctrl+F cari''', 'text'),
   ('Menyimpan sebagai PDF', None, '''File > Save As > pilih folder
Save as type: PDF (*.pdf)
Options: centang "Create bookmarks using Headings"
Klik Save''', 'text')],
  ('Versi Word', ['Versi', 'Kelebihan', 'Keterbatasan'], [
      ['Word desktop (Microsoft 365)', 'Fitur terlengkap, makro, add-in', 'Berbayar'],
      ['Word untuk web', 'Gratis dengan akun Microsoft, kolaborasi', 'Sebagian fitur lanjutan tidak ada'],
      ['Word ponsel', 'Mengedit cepat di jalan', 'Layar kecil, fitur terbatas']]),
  nodes=['Word', 'Ribbon']),

P('Format karakter dan paragraf',
  ['**Format karakter** mengatur tampilan huruf: jenis font, ukuran, tebal, miring, garis bawah, warna, dan sorotan. **Format paragraf** mengatur blok teks: perataan (kiri, tengah, kanan, rata kiri kanan), spasi baris, spasi sebelum dan sesudah paragraf, serta indentasi.',
   'Kunci dokumen rapi adalah memakai **spasi paragraf** dan **indentasi**, bukan menekan Enter berkali-kali atau spasi berulang untuk menggeser teks. Tekan **Ctrl+Shift+8** untuk menampilkan tanda tersembunyi (¶) agar terlihat apa yang sebenarnya ada di dokumen.'],
  '''Format surat resmi yang umum dipakai
Font            : Times New Roman 12 atau Calibri 11
Spasi baris     : 1,15 (surat) atau 1,5 (laporan)
Spasi paragraf  : After 6 pt, Before 0 pt
Perataan isi    : Justify (rata kiri kanan)
Indentasi       : First line 1,25 cm (bila diminta)
Judul           : Center, Bold, 14 pt''', 'text',
  ('Format karakter mengubah huruf; format paragraf mengubah blok teks seperti spasi dan perataan.',
   'Format karakter seperti memilih baju untuk setiap orang, format paragraf seperti mengatur barisan dan jarak antar orang.',
   'Instansi biasanya punya aturan format surat resmi; mengikuti aturan itu dengan tepat menunjukkan profesionalisme.'),
  ['Spasi antarparagraf diatur dengan Spacing Before/After, bukan Enter ganda.', 'Indentasi diatur di penggaris atau Paragraph settings, bukan spasi berulang.', 'Tampilkan ¶ dengan Ctrl+Shift+8 untuk memeriksa format.'],
  [q('Cara yang benar memberi jarak antarparagraf?', ['Spacing After 6 pt', 'Tekan Enter dua kali', 'Tekan spasi berkali-kali'], 0, 'Spacing After konsisten dan mudah diubah sekaligus.'),
   q('Shortcut menampilkan tanda paragraf tersembunyi?', ['Ctrl+Shift+8', 'Ctrl+P', 'Alt+F4'], 0, 'Ctrl+Shift+8 menampilkan ¶, spasi, dan tab.')],
  [('Justify', 'Rata kiri dan kanan sehingga tepi teks lurus di kedua sisi.'),
   ('Hanging indent', 'Baris pertama menjorok keluar, baris berikutnya masuk; dipakai di daftar pustaka.'),
   ('Format Painter', 'Kuas untuk menyalin format dari satu teks ke teks lain.')],
  ('Merapikan teks hasil salin dari internet', 'Hapus format asal agar seragam.',
   '''1. Pilih teks hasil tempel yang berantakan
2. Ctrl+Space   hapus format karakter
3. Ctrl+Q       hapus format paragraf
4. Terapkan style Normal
Atau tempel sejak awal dengan Ctrl+Shift+V (Keep Text Only)''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Word menyimpan format di dua tingkat: pada paragraf (tanda ¶ menyimpan perataan, spasi, indentasi) dan pada potongan teks (*run*) yang menyimpan huruf, ukuran, dan warna. Itulah sebabnya menghapus tanda ¶ di akhir paragraf bisa membuat paragraf berikutnya ikut berubah format: format paragraf tersimpan di tanda itu.',
   '# Praktik terbaik di industri',
   'Pakai satu atau dua jenis font saja. Atur spasi dengan Spacing Before/After, indentasi dengan penggaris, dan perataan lewat tombol. Gunakan **Format Painter** (klik dua kali untuk mengunci) saat menyamakan format banyak bagian, dan lebih baik lagi gunakan styles (pelajaran berikutnya).',
   '# Kesalahan umum dan cara men-debug',
   'Teks rata kiri kanan dengan jarak antarkata sangat lebar biasanya karena baris diakhiri Shift+Enter (*line break*) di paragraf Justify; ganti dengan Enter biasa. Indentasi tidak seragam karena memakai spasi; tampilkan ¶ untuk melihat titik-titik spasi lalu ganti dengan indentasi.',
   '# Catatan mentor',
   'Atasan dan dosen langsung menilai dari kerapian. Pertanyaan tes admin: **"Kenapa tidak boleh menekan Enter berkali-kali untuk pindah halaman?"** Jawab: karena saat isi di atas bertambah atau berkurang, semua teks bergeser dan halaman berantakan; gunakan **Page Break (Ctrl+Enter)**.'],
  [('Mengatur paragraf lewat jendela Paragraph', None, '''Home > grup Paragraph > ikon panah kecil
Alignment       : Justified
Indentation     : Special First line 1,25 cm
Spacing Before  : 0 pt, After 6 pt
Line spacing    : 1.5 lines
Klik Set As Default bila ingin dipakai di dokumen baru''', 'text'),
   ('Memakai Format Painter', None, '''1. Klik teks yang formatnya sudah benar
2. Klik dua kali ikon kuas Format Painter
3. Sapukan ke beberapa teks lain
4. Tekan Esc untuk berhenti''', 'text'),
   ('Shortcut format', None, '''Ctrl+E tengah    Ctrl+L kiri     Ctrl+R kanan    Ctrl+J justify
Ctrl+1 spasi 1   Ctrl+5 spasi 1,5   Ctrl+2 spasi 2
Ctrl+] perbesar huruf   Ctrl+[ perkecil huruf
Ctrl+Space hapus format huruf   Ctrl+Q hapus format paragraf''', 'text')],
  ('Format karakter dan paragraf', ['Jenis', 'Contoh pengaturan', 'Disimpan di'], [
      ['Karakter', 'Font, ukuran, tebal, warna, sorotan', 'Potongan teks (run)'],
      ['Paragraf', 'Perataan, spasi, indentasi, tab', 'Tanda ¶'],
      ['Halaman', 'Margin, orientasi, ukuran kertas', 'Section']]),
  nodes=['Format', 'Paragraf']),

P('Styles dan heading',
  ['**Style** adalah kumpulan format bernama, misalnya **Heading 1** (judul bab), **Heading 2** (subbab), dan **Normal** (isi). Dengan styles, mengubah tampilan semua judul cukup sekali: ubah style-nya, maka seluruh dokumen ikut berubah.',
   'Heading juga memberi struktur: muncul di **Navigation Pane** (View > Navigation Pane) untuk melompat antarbagian, menjadi dasar **daftar isi otomatis**, dan menjadi bookmark saat diekspor ke PDF.'],
  '''Struktur laporan dengan styles
Heading 1   BAB I PENDAHULUAN
Heading 2     1.1 Latar Belakang
Normal          Koperasi Sejahtera berdiri sejak 2015...
Heading 2     1.2 Rumusan Masalah
Heading 1   BAB II TINJAUAN PUSTAKA
Heading 2     2.1 Sistem Informasi''', 'text',
  ('Style adalah format bernama; heading memberi struktur untuk navigasi dan daftar isi.',
   'Styles seperti seragam sekolah: cukup bilang "pakai seragam Senin", semua siswa langsung tampil sama tanpa diatur satu per satu.',
   'Dokumen kantor panjang seperti SOP, proposal, dan laporan tahunan wajib memakai styles agar bisa dirapikan cepat dan punya daftar isi otomatis.'),
  ['Gunakan Heading 1, 2, 3 untuk judul berjenjang.', 'Ubah style dengan klik kanan > Modify atau Update to Match Selection.', 'Navigation Pane menampilkan semua heading.'],
  [q('Cara tercepat mengubah ukuran semua judul bab sekaligus?', ['Modify style Heading 1', 'Ubah satu per satu', 'Ketik ulang judul'], 0, 'Semua teks ber-style Heading 1 ikut berubah.'),
   q('Daftar isi otomatis dibuat dari?', ['Teks yang memakai style Heading', 'Teks yang ditebalkan', 'Teks berukuran besar'], 0, 'Daftar isi membaca style Heading, bukan tampilan.')],
  [('Style', 'Kumpulan format bernama yang bisa dipakai berulang.'),
   ('Navigation Pane', 'Panel kiri yang menampilkan struktur heading dokumen.'),
   ('Multilevel list', 'Penomoran bertingkat yang bisa dihubungkan ke heading, misalnya 1, 1.1, 1.1.1.')],
  ('Penomoran bab otomatis', 'Hubungkan multilevel list dengan heading.',
   '''Home > Multilevel List > Define New Multilevel List > More
Level 1: Link to style Heading 1, format "BAB I", angka Romawi
Level 2: Link to style Heading 2, format "1.1"
Level 3: Link to style Heading 3, format "1.1.1"
Hasil: menambah subbab baru, nomor menyesuaikan sendiri''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Setiap paragraf menyimpan nama style-nya. Saat style diubah, Word menghitung ulang tampilan semua paragraf yang memakainya. Style juga punya **outline level** (level 1 untuk Heading 1, dan seterusnya) yang dibaca oleh Navigation Pane, daftar isi, dan pembaca layar untuk tunanetra.',
   '# Praktik terbaik di industri',
   'Atur semua styles di awal (Normal, Heading 1 sampai 3, Caption, Daftar Pustaka), lalu tulis isi. Jangan memformat judul secara manual dengan tebal dan besar. Simpan pengaturan ke **template** (.dotx) agar bisa dipakai lagi oleh tim.',
   '# Kesalahan umum dan cara men-debug',
   'Judul tidak muncul di daftar isi karena masih ber-style Normal yang hanya ditebalkan; terapkan style Heading. Style berubah sendiri karena opsi **Automatically update** aktif; matikan di Modify Style. Nomor bab melompat karena penomoran manual dicampur otomatis; gunakan multilevel list yang terhubung ke heading.',
   '# Catatan mentor',
   'Styles adalah fitur yang paling membedakan pengguna biasa dan pengguna mahir. Pertanyaan wawancara: **"Dokumen 80 halaman harus diganti font judulnya dalam 5 menit, apa yang kamu lakukan?"** Jawab: jika memakai styles, cukup Modify Heading 1 dan Heading 2; jika belum, terapkan styles dulu dengan Select All Text with Similar Formatting.'],
  [('Menerapkan heading', None, '''1. Klik di baris judul bab
2. Home > Styles > Heading 1 (atau Ctrl+Alt+1)
3. Subbab: Heading 2 (Ctrl+Alt+2)
4. View > Navigation Pane untuk melihat strukturnya''', 'text'),
   ('Mengubah tampilan style', None, '''Klik kanan Heading 1 > Modify
Font: Times New Roman 14, Bold, warna hitam
Paragraph: Center, Spacing Before 0, After 12
Centang "New documents based on this template" bila perlu
OK: semua judul bab berubah''', 'text'),
   ('Memilih semua teks berformat sama', 'Berguna untuk dokumen lama tanpa styles.', '''1. Klik satu judul yang diformat manual
2. Home > Select > Select All Text With Similar Formatting
3. Klik style Heading 1
Semua judul serupa langsung memakai style''', 'text')],
  ('Styles penting', ['Style', 'Dipakai untuk', 'Shortcut'], [
      ['Normal', 'Isi paragraf', 'Ctrl+Shift+N'],
      ['Heading 1', 'Judul bab', 'Ctrl+Alt+1'],
      ['Heading 2', 'Subbab', 'Ctrl+Alt+2'],
      ['Heading 3', 'Sub-subbab', 'Ctrl+Alt+3'],
      ['Caption', 'Keterangan gambar dan tabel', 'lewat Insert Caption']]),
  nodes=['Styles', 'Heading']),

P('Tabel, gambar, dan tata letak objek',
  ['**Tabel** dibuat lewat Insert > Table. Kamu bisa menggabungkan sel (*merge*), mengatur lebar kolom, memberi gaya tabel, dan membuat baris judul berulang di setiap halaman (**Repeat Header Rows**). Tabel juga bisa menghitung sederhana dengan **Formula** seperti `=SUM(ABOVE)`.',
   '**Gambar** disisipkan lewat Insert > Pictures. Cara gambar berinteraksi dengan teks diatur oleh **Wrap Text**: *In Line with Text* (seperti huruf besar, paling stabil), *Square*, *Tight*, *Behind Text*, dan *In Front of Text*.'],
  '''Tabel daftar hadir rapat
| No | Nama            | Jabatan     | Tanda tangan |
|----|-----------------|-------------|--------------|
| 1  | Budi Santoso    | Ketua       |              |
| 2  | Sari Lestari    | Sekretaris  |              |
| 3  | Andi Pratama    | Bendahara   |              |
Pengaturan: Header row berulang, lebar kolom No 1 cm,
            Table Design: Grid Table 1 Light, teks rata tengah vertikal''', 'text',
  ('Tabel menyusun data dalam baris dan kolom; Wrap Text mengatur posisi gambar terhadap teks.',
   'Tabel seperti lemari laci yang rapi; Wrap Text seperti aturan duduk: gambar duduk di barisan teks atau melayang di atasnya.',
   'Laporan kantor, proposal, dan skripsi penuh tabel dan gambar; tata letak yang tidak berantakan saat dicetak sangat dihargai.'),
  ['Repeat Header Rows membuat judul tabel muncul di setiap halaman.', 'In Line with Text adalah pilihan paling stabil untuk gambar di laporan.', 'Gunakan Insert Caption untuk keterangan tabel dan gambar.'],
  [q('Wrap Text yang paling stabil untuk gambar di laporan?', ['In Line with Text', 'In Front of Text', 'Behind Text'], 0, 'Gambar bergerak bersama teks seperti satu huruf besar.'),
   q('Fitur agar baris judul tabel muncul di setiap halaman?', ['Repeat Header Rows', 'Merge Cells', 'AutoFit'], 0, 'Ada di Table Layout > Repeat Header Rows.')],
  [('Merge cells', 'Menggabungkan beberapa sel menjadi satu.'),
   ('Wrap Text', 'Pengaturan bagaimana teks mengalir di sekitar gambar.'),
   ('Anchor', 'Jangkar yang mengikat gambar melayang ke paragraf tertentu.')],
  ('Tabel rekap penjualan dengan rumus', 'Word bisa menjumlah sederhana.',
   '''| Bulan    | Penjualan (Rp) |
| Oktober  | 12.500.000     |
| November | 14.200.000     |
| Desember | 16.800.000     |
| Total    | {=SUM(ABOVE)}  |  -> 43.500.000
Table Layout > Formula > =SUM(ABOVE), Number format #.##0
Ubah angka? klik kanan total > Update Field (F9)''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Gambar *In Line with Text* disimpan di dalam baris teks, sehingga ikut berpindah bila teks di atasnya bertambah. Gambar dengan wrap lain disimpan sebagai objek melayang yang diikat **anchor** ke sebuah paragraf; jika paragraf itu pindah halaman, gambarnya ikut pindah. Rumus tabel adalah **field** yang tidak menghitung ulang otomatis; tekan F9 untuk memperbarui.',
   '# Praktik terbaik di industri',
   'Untuk laporan, gunakan gambar In Line with Text di paragraf sendiri yang rata tengah, ditambah caption. Kompres gambar (**Picture Format > Compress Pictures**) agar file tidak membengkak. Untuk tabel lebar, ubah halaman tersebut menjadi landscape dengan section break, bukan memperkecil huruf menjadi 6 pt.',
   '# Kesalahan umum dan cara men-debug',
   'Gambar "lari" ke halaman lain saat mengetik: wrap-nya melayang dan anchor terikat ke paragraf yang bergeser; ubah ke In Line with Text. Tabel terpotong di tepi kanan: gunakan **AutoFit Window**. Total tabel tidak berubah setelah angka diganti karena field belum diperbarui; tekan F9.',
   '# Catatan mentor',
   'Untuk data dan perhitungan yang banyak, buat di Excel lalu tempel ke Word, karena Word bukan alat hitung. Pertanyaan tes: **"Bagaimana menempel tabel Excel agar ikut berubah bila Excel diubah?"** Jawab: Paste Special > **Paste Link** (Link & Keep Source Formatting), lalu perbarui dengan klik kanan > Update Link.'],
  [('Membuat tabel rapi', None, '''Insert > Table > 4 × 4
Table Design: pilih gaya, centang Header Row
Table Layout: Repeat Header Rows, AutoFit Window
Align Center untuk kolom No''', 'text'),
   ('Menyisipkan gambar dengan caption', None, '''1. Enter di baris kosong, Center
2. Insert > Pictures > This Device
3. Wrap Text: In Line with Text
4. Klik kanan gambar > Insert Caption > "Gambar 1. Struktur organisasi"''', 'text'),
   ('Mengubah teks menjadi tabel', 'Berguna untuk data yang dipisah tab atau koma.', '''Pilih baris-baris: Nama;Jabatan
                  Budi;Ketua
                  Sari;Sekretaris
Insert > Table > Convert Text to Table
Separate text at: Other ";"''', 'text')],
  ('Pilihan Wrap Text', ['Pilihan', 'Perilaku', 'Cocok untuk'], [
      ['In Line with Text', 'Seperti satu huruf di baris', 'Laporan, skripsi'],
      ['Square / Tight', 'Teks mengelilingi gambar', 'Brosur, buletin'],
      ['Behind Text', 'Gambar di belakang teks', 'Watermark, latar'],
      ['In Front of Text', 'Gambar di atas teks', 'Stempel, tanda tangan scan']]),
  nodes=['Tabel', 'Gambar']),
]),

M('Dokumen panjang', 'Menengah',
  'Section, header dan footer, nomor halaman, daftar isi, caption, cross-reference, sitasi, dan daftar pustaka.',
  ['Section', 'TOC', 'Caption', 'Citation'], [
P('Section break, header, footer, dan nomor halaman',
  ['**Section break** membagi dokumen menjadi bagian yang boleh punya pengaturan halaman berbeda: margin, orientasi, header, footer, dan format nomor halaman. Inilah rahasia skripsi yang halaman awalnya bernomor Romawi (i, ii, iii) sementara isinya bernomor Arab (1, 2, 3).',
   '**Header** dan **footer** adalah area atas dan bawah halaman yang berulang. Matikan **Link to Previous** agar header satu section tidak ikut berubah saat section lain diedit.'],
  '''Pembagian section skripsi
Section 1  Sampul               tanpa nomor
Section 2  Pengesahan s.d. Daftar Isi   nomor i, ii, iii (bawah tengah)
Section 3  BAB I s.d. Daftar Pustaka    nomor 1, 2, 3 (kanan atas)
           halaman awal bab: nomor bawah tengah (Different First Page)
Section 4  Lampiran (landscape)         nomor lanjut''', 'text',
  ('Section break memisahkan pengaturan halaman; Link to Previous menghubungkan header antar-section.',
   'Section seperti gerbong kereta: semuanya satu rangkaian, tapi setiap gerbong boleh punya kelas dan nomor kursi sendiri.',
   'Format skripsi, tesis, dan laporan resmi hampir selalu meminta nomor halaman berbeda per bagian; ini pertanyaan paling sering dari mahasiswa tingkat akhir.'),
  ['Gunakan Section Break (Next Page), bukan Page Break, untuk bagian berformat berbeda.', 'Matikan Link to Previous sebelum mengubah header atau nomor.', 'Format Page Numbers mengatur Romawi atau Arab dan mulai dari angka berapa.'],
  [q('Mengapa nomor Romawi di bagian awal ikut berubah menjadi Arab?', ['Link to Previous masih aktif', 'Font salah', 'Belum ada daftar isi'], 0, 'Section yang terhubung berbagi pengaturan header/footer.'),
   q('Jenis pemisah untuk memulai bagian baru di halaman baru dengan pengaturan berbeda?', ['Section Break (Next Page)', 'Page Break', 'Column Break'], 0, 'Page Break tidak membuat section baru.')],
  [('Section break', 'Pemisah yang membuat bagian dokumen dengan pengaturan halaman sendiri.'),
   ('Link to Previous', 'Opsi yang membuat header/footer section mengikuti section sebelumnya.'),
   ('Different First Page', 'Header/footer berbeda untuk halaman pertama section.')],
  ('Satu halaman landscape di tengah laporan', 'Untuk tabel lebar.',
   '''1. Letakkan kursor sebelum tabel > Layout > Breaks > Next Page
2. Letakkan kursor setelah tabel > Layout > Breaks > Next Page
3. Kursor di halaman tabel > Layout > Orientation > Landscape
Hanya halaman itu yang landscape, sisanya tetap portrait''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Pengaturan halaman disimpan di tanda section break, bukan di halaman. Setiap section punya tiga pasang header dan footer: halaman pertama, halaman ganjil, dan halaman genap. Nomor halaman adalah **field** `PAGE` yang dihitung saat dokumen ditampilkan, mengikuti format dan angka awal yang kamu atur di section itu.',
   '# Praktik terbaik di industri',
   'Rencanakan section sebelum menulis panjang. Tampilkan ¶ agar section break terlihat. Selalu matikan Link to Previous dulu, baru ubah header. Simpan sebagai template agar tidak mengulang pengaturan di dokumen berikutnya.',
   '# Kesalahan umum dan cara men-debug',
   'Nomor halaman mulai dari angka yang salah: buka **Format Page Numbers** dan pilih **Start at 1**. Header semua halaman berubah: Link to Previous masih aktif. Halaman kosong misterius: ada section break **Odd Page** atau page break ganda; tampilkan ¶ dan hapus pemisah yang tidak perlu.',
   '# Catatan mentor',
   'Kuasai section dan kamu akan menjadi orang yang dicari teman-teman saat musim skripsi. Pertanyaan tes: **"Jelaskan bedanya page break dan section break."** Jawab: page break hanya memindah teks ke halaman baru; section break membuat bagian baru yang boleh punya margin, orientasi, header, footer, dan penomoran sendiri.'],
  [('Menyisipkan section break', None, '''Kursor di akhir Daftar Isi
Layout > Breaks > Section Breaks: Next Page
Tampilkan ¶ (Ctrl+Shift+8): terlihat "Section Break (Next Page)"''', 'text'),
   ('Nomor Romawi lalu Arab', None, '''Section 2: Insert > Page Number > Bottom > Plain Number 2
           Format Page Numbers: i, ii, iii; Start at: i
Section 3: klik dua kali footer > matikan Link to Previous
           Format Page Numbers: 1, 2, 3; Start at: 1''', 'text'),
   ('Header berbeda di halaman awal bab', None, '''Klik dua kali header halaman BAB I
Centang Different First Page
Halaman pertama: nomor di bawah tengah
Halaman berikutnya: nomor di kanan atas''', 'text')],
  ('Jenis pemisah', ['Pemisah', 'Fungsi'], [
      ['Page Break (Ctrl+Enter)', 'Pindah ke halaman baru, section sama'],
      ['Section Break Next Page', 'Section baru di halaman baru'],
      ['Section Break Continuous', 'Section baru di halaman sama (misal ganti kolom)'],
      ['Section Break Odd/Even Page', 'Section baru di halaman ganjil/genap berikutnya'],
      ['Column Break', 'Pindah ke kolom berikutnya']]),
  nodes=['Section', 'Header']),

P('Daftar isi, caption, dan cross-reference',
  ['**Daftar isi otomatis** (References > Table of Contents) dibuat dari heading. Setiap kali judul atau nomor halaman berubah, cukup klik **Update Table**. Dengan cara yang sama, **Insert Caption** memberi nomor otomatis pada gambar dan tabel, lalu **Insert Table of Figures** membuat daftar gambar dan daftar tabel.',
   '**Cross-reference** membuat rujukan yang selalu benar, misalnya "lihat Tabel 3 pada halaman 12". Jika tabel baru disisipkan di depannya, rujukan berubah menjadi "Tabel 4" setelah diperbarui.'],
  '''Rujukan otomatis di dalam teks
"Data responden ditunjukkan pada [Tabel 4.2] di halaman [37]."
                                   ↑ cross-reference     ↑ cross-reference
Daftar isi, daftar tabel, daftar gambar:
References > Update Table  atau  Ctrl+A lalu F9 (memperbarui semua field)''', 'text',
  ('Daftar isi, daftar gambar, dan cross-reference otomatis selalu sinkron dengan isi dokumen.',
   'Seperti papan petunjuk di mal yang tersambung ke sistem: toko pindah lantai, papan langsung menunjukkan lantai baru.',
   'Dokumen tender, SOP, dan skripsi diperiksa ketat; nomor halaman daftar isi yang salah sering menjadi catatan revisi.'),
  ['Daftar isi dibuat dari style Heading.', 'Caption memberi nomor otomatis pada gambar dan tabel.', 'Perbarui semua field dengan Ctrl+A lalu F9 sebelum mencetak.'],
  [q('Apa yang dilakukan setelah judul bab diubah agar daftar isi ikut berubah?', ['Update Table', 'Ketik ulang daftar isi', 'Hapus daftar isi'], 0, 'Daftar isi adalah field yang perlu diperbarui.'),
   q('Fitur untuk menulis "lihat Gambar 3" yang nomornya ikut berubah?', ['Cross-reference', 'Hyperlink biasa', 'Footnote'], 0, 'Cross-reference merujuk caption atau heading.')],
  [('Table of Contents', 'Daftar isi otomatis dari heading.'),
   ('Caption', 'Label bernomor otomatis untuk gambar, tabel, atau persamaan.'),
   ('Cross-reference', 'Rujukan ke caption, heading, atau bookmark yang ikut diperbarui.')],
  ('Caption dengan nomor bab', 'Format "Tabel 4.2" untuk skripsi.',
   '''Syarat: Heading 1 memakai multilevel list bernomor
Insert Caption > Label: Tabel > Numbering
Centang Include chapter number, Chapter starts with style: Heading 1
Separator: . (period)
Hasil: Tabel 4.1, Tabel 4.2, ... di BAB IV''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Daftar isi, caption, dan cross-reference adalah **field**: kode tersembunyi seperti `{ TOC \\o "1-3" \\h }`, `{ SEQ Tabel }`, dan `{ REF _Ref123 \\h }`. Tekan **Alt+F9** untuk melihat kodenya. Field menghitung nilainya saat diperbarui, sehingga Word bisa menomori ulang 200 gambar dalam sekejap.',
   '# Praktik terbaik di industri',
   'Selalu gunakan caption, jangan mengetik nomor gambar sendiri. Letakkan caption tabel di atas tabel dan caption gambar di bawah gambar (aturan umum karya ilmiah). Perbarui semua field dan periksa daftar isi sebelum mengekspor PDF.',
   '# Kesalahan umum dan cara men-debug',
   'Muncul tulisan **Error! Reference source not found.**: caption atau heading yang dirujuk telah dihapus; buat ulang cross-reference. Daftar isi memuat baris aneh: ada paragraf isi yang tidak sengaja ber-style Heading. Nomor caption melompat: ada caption tersembunyi atau terhapus sebagian; tampilkan field codes untuk memeriksa.',
   '# Catatan mentor',
   'Membuat dokumen yang "memperbarui dirinya sendiri" menghemat berjam-jam saat revisi. Pertanyaan tes: **"Apa yang kamu lakukan sebelum mengirim dokumen panjang ke atasan?"** Jawab: Ctrl+A lalu F9 untuk memperbarui field, cek daftar isi dan rujukan, jalankan pemeriksa ejaan, lalu ekspor PDF dengan bookmark.'],
  [('Membuat daftar isi', None, '''1. Halaman kosong setelah kata pengantar
2. Ketik "DAFTAR ISI" (style khusus, bukan Heading 1)
3. References > Table of Contents > Custom Table of Contents
4. Show levels: 3, Tab leader: titik-titik''', 'text'),
   ('Caption dan daftar gambar', None, '''Klik gambar > References > Insert Caption
Label: Gambar, Position: Below selected item
Halaman Daftar Gambar: References > Insert Table of Figures
Caption label: Gambar''', 'text'),
   ('Menyisipkan cross-reference', None, '''Ketik "seperti pada "
References > Cross-reference
Reference type: Tabel, Insert reference to: Only label and number
Pilih "Tabel 4.2" > Insert
Tambahkan " di halaman " lalu cross-reference lagi: Page number''', 'text')],
  ('Field yang sering dipakai', ['Field', 'Fungsi'], [
      ['TOC', 'Daftar isi'],
      ['SEQ', 'Nomor urut caption'],
      ['REF / PAGEREF', 'Cross-reference teks / halaman'],
      ['PAGE / NUMPAGES', 'Nomor halaman / jumlah halaman'],
      ['DATE', 'Tanggal hari ini']]),
  nodes=['TOC', 'Caption']),

P('Sitasi, footnote, dan daftar pustaka',
  ['Word punya pengelola sumber di **References > Manage Sources**. Kamu memasukkan data buku, jurnal, atau situs, lalu menyisipkan **sitasi** di teks dan membuat **Bibliography** (daftar pustaka) otomatis dengan gaya seperti **APA**, **IEEE**, atau **Chicago**.',
   '**Footnote** (catatan kaki) dan **endnote** memberi penjelasan tambahan bernomor otomatis di bawah halaman atau di akhir dokumen. Untuk riset besar, banyak peneliti memakai **Mendeley** atau **Zotero** yang terhubung ke Word lewat add-in.'],
  '''Contoh hasil gaya APA 7
Di teks : ...koperasi meningkatkan kesejahteraan anggota (Hasibuan, 2024).
Daftar Pustaka:
Hasibuan, P. K. (2024). Sistem informasi koperasi simpan pinjam.
    Jurnal Sistem Informasi Nusantara, 8(2), 45–60.
Sommerville, I. (2016). Software engineering (10th ed.). Pearson.''', 'text',
  ('Manage Sources menyimpan referensi; sitasi dan daftar pustaka dibuat otomatis dengan gaya pilihan.',
   'Seperti buku kontak di ponsel: simpan nomor sekali, lalu panggil kapan pun tanpa mengetik ulang.',
   'Skripsi, artikel jurnal, dan laporan riset wajib mencantumkan sumber dengan gaya yang konsisten; kesalahan sitasi dianggap kurang teliti bahkan plagiat.'),
  ['Satu sumber dimasukkan sekali, dipakai berkali-kali.', 'Gaya sitasi bisa diganti sekaligus (APA ke IEEE).', 'Daftar pustaka memakai hanging indent.'],
  [q('Keuntungan sitasi otomatis dibanding mengetik manual?', ['Gaya bisa diganti sekaligus dan daftar pustaka selalu lengkap', 'File lebih kecil', 'Tidak perlu sumber'], 0, 'Word membangun daftar dari sumber yang disitasi.'),
   q('Format paragraf khas daftar pustaka?', ['Hanging indent', 'Rata tengah', 'Spasi 3'], 0, 'Baris kedua dan seterusnya menjorok ke dalam.')],
  [('Sitasi', 'Rujukan singkat di dalam teks ke sumber, misalnya (Hasibuan, 2024).'),
   ('Bibliography', 'Daftar pustaka berisi semua sumber yang disitasi.'),
   ('Reference manager', 'Aplikasi pengelola referensi seperti Mendeley dan Zotero.')],
  ('Mengganti gaya dari APA ke IEEE', 'Permintaan jurnal berbeda dengan kampus.',
   '''References > Style: IEEE
Teks berubah:  (Hasibuan, 2024)  ->  [1]
Daftar pustaka berubah menjadi bernomor:
[1] P. K. Hasibuan, "Sistem informasi koperasi simpan pinjam," ...
Klik kanan daftar pustaka > Update Field''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Sumber disimpan dalam XML di dalam dokumen dan di daftar induk (*Master List*) komputermu. Sitasi adalah field `CITATION` dan daftar pustaka adalah field `BIBLIOGRAPHY`. Saat gaya diganti, Word memformat ulang setiap field memakai aturan gaya itu. Mendeley dan Zotero bekerja mirip, tetapi menyimpan sumbernya di pustaka online.',
   '# Praktik terbaik di industri',
   'Pastikan gaya sesuai pedoman kampus atau jurnal sejak awal. Isi data sumber selengkap mungkin (DOI, volume, halaman). Gunakan reference manager bila sumber lebih dari 30, dan jangan mengedit daftar pustaka otomatis secara manual karena akan tertimpa saat diperbarui.',
   '# Kesalahan umum dan cara men-debug',
   'Daftar pustaka memuat sumber yang tidak disitasi atau kurang satu: periksa Manage Sources, sumber yang dipakai diberi tanda centang. Format nama penulis salah karena nama dimasukkan dalam satu kolom; gunakan tombol **Edit** untuk memisah nama depan dan belakang. Ubahan manual hilang setelah Update: lakukan perubahan di sumbernya.',
   '# Catatan mentor',
   'Kejujuran akademik dimulai dari sitasi yang benar. Pertanyaan saat sidang: **"Bagaimana kamu memastikan semua kutipan tercantum di daftar pustaka?"** Jawab: memakai sitasi otomatis atau reference manager sehingga daftar pustaka dibangun dari sitasi yang benar-benar dipakai.'],
  [('Menambah sumber dan sitasi', None, '''References > Style: APA
References > Insert Citation > Add New Source
Type: Journal Article, isi Author, Title, Journal, Year, Pages
OK: sitasi (Hasibuan, 2024) muncul di teks''', 'text'),
   ('Membuat daftar pustaka', None, '''Halaman baru setelah BAB V
References > Bibliography > Bibliography (tanpa judul bawaan)
Ketik judul "DAFTAR PUSTAKA" dengan style sesuai pedoman
Perbarui: klik kanan > Update Field''', 'text'),
   ('Menyisipkan footnote', None, '''Kursor setelah kata yang dijelaskan
References > Insert Footnote (Alt+Ctrl+F)
Ketik penjelasan di bawah halaman
Nomor footnote otomatis berurutan''', 'text')],
  ('Gaya sitasi umum', ['Gaya', 'Di teks', 'Dipakai di'], [
      ['APA 7', '(Hasibuan, 2024)', 'Psikologi, pendidikan, sosial, banyak kampus'],
      ['IEEE', '[1]', 'Teknik dan ilmu komputer'],
      ['Chicago', 'catatan kaki / (Hasibuan 2024)', 'Sejarah, humaniora'],
      ['Harvard', '(Hasibuan 2024)', 'Ekonomi, bisnis']]),
  nodes=['Citation', 'Bibliography']),

P('Mail merge untuk surat massal',
  ['**Mail merge** menggabungkan satu dokumen induk dengan daftar data (biasanya Excel) untuk membuat banyak dokumen sekaligus: undangan, sertifikat, surat tagihan, atau label amplop. Setiap baris data menghasilkan satu surat dengan nama dan isi yang berbeda.',
   'Prosesnya: siapkan data Excel dengan judul kolom yang jelas, tulis dokumen induk, sisipkan **Merge Field** di tempat yang berubah, pratinjau hasilnya, lalu **Finish & Merge** ke dokumen baru, printer, atau email.'],
  '''Data Excel (peserta.xlsx, sheet "Peserta")
| Nama          | Instansi           | Email              | Nilai |
| Sari Lestari  | SMK Negeri 1 Medan | sari@contoh.id     | 92    |
| Budi Santoso  | Koperasi Sejahtera | budi@contoh.id     | 85    |

Dokumen induk sertifikat
Diberikan kepada
«Nama»
dari «Instansi»
atas partisipasi dalam Pelatihan Word, nilai «Nilai»''', 'text',
  ('Mail merge membuat banyak dokumen personal dari satu dokumen induk dan satu daftar data.',
   'Seperti stempel dengan bagian kosong: setiap kali dicap, nama yang berbeda dimasukkan otomatis.',
   'Panitia acara, HRD, dan bagian keuangan memakai mail merge untuk ratusan sertifikat, surat panggilan, atau tagihan dalam hitungan menit.'),
  ['Data sebaiknya di Excel dengan satu baris judul kolom.', 'Merge Field ditandai «...» di dokumen induk.', 'Preview Results untuk memeriksa sebelum menggabungkan.'],
  [q('Sumber data yang paling umum untuk mail merge?', ['Tabel Excel', 'Gambar PNG', 'File musik'], 0, 'Setiap baris Excel menjadi satu dokumen.'),
   q('Tanda merge field di dokumen induk?', ['«Nama»', '{{Nama}}', '#Nama#'], 0, 'Word menampilkan merge field dengan tanda kutip sudut.')],
  [('Dokumen induk', 'Dokumen berisi teks tetap dan merge field.'),
   ('Merge field', 'Tempat yang diisi data dari kolom tertentu.'),
   ('Rules', 'Aturan seperti If...Then...Else untuk isi bersyarat.')],
  ('Isi bersyarat dengan rule', 'Predikat berbeda sesuai nilai.',
   '''Mailings > Rules > If...Then...Else
Field name: Nilai, Comparison: Greater than or equal, Compare to: 90
Insert this text: "dengan predikat Sangat Baik"
Otherwise: "dengan predikat Baik"''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Word membuka file Excel sebagai sumber data, lalu untuk setiap baris mengganti field `MERGEFIELD` dengan nilai kolom yang sesuai. Format angka dan tanggal kadang mengikuti format mentah Excel, sehingga perlu **switch** format pada field, misalnya `\\# "#.##0"` untuk angka dan `\\@ "d MMMM yyyy"` untuk tanggal.',
   '# Praktik terbaik di industri',
   'Bersihkan data dulu di Excel: tidak ada baris kosong, judul kolom tanpa spasi aneh, dan tidak ada sel gabungan. Uji dengan **Preview Results** dan **Check for Errors** sebelum mencetak ratusan lembar. Saat mengirim email, gunakan akun kantor dan uji ke diri sendiri dulu.',
   '# Kesalahan umum dan cara men-debug',
   'Angka muncul seperti `85000.000000001` atau tanggal terbalik: tambahkan switch format pada field (Alt+F9 untuk melihat kode). Surat kosong di tengah: ada baris kosong di Excel. Nama sheet tidak muncul: file Excel sedang terbuka atau terkunci; tutup dulu.',
   '# Catatan mentor',
   'Mail merge sering menjadi tugas tes praktik untuk posisi admin dan sekretaris. Pertanyaan tes: **"Bagaimana membuat 300 sertifikat bernama berbeda dalam 10 menit?"** Jawab: siapkan data di Excel, buat desain sertifikat sebagai dokumen induk, sisipkan merge field, pratinjau, lalu Finish & Merge ke PDF atau printer.'],
  [('Memulai mail merge', None, '''Mailings > Start Mail Merge > Letters
Select Recipients > Use an Existing List > peserta.xlsx
Pilih sheet "Peserta$", centang "First row of data contains column headers"''', 'text'),
   ('Menyisipkan field dan pratinjau', None, '''Kursor di tempat nama > Insert Merge Field > Nama
Kursor di tempat instansi > Insert Merge Field > Instansi
Preview Results: geser ◀ ▶ untuk melihat setiap peserta''', 'text'),
   ('Menyelesaikan', None, '''Finish & Merge > Edit Individual Documents > All
Hasil: satu dokumen berisi semua sertifikat
File > Export > PDF untuk dibagikan
Atau Send Email Messages: To = Email, Subject = "Sertifikat Pelatihan"''', 'text')],
  ('Jenis dokumen mail merge', ['Jenis', 'Contoh'], [
      ['Letters', 'Undangan, surat tagihan, sertifikat'],
      ['E-mail Messages', 'Email personal massal lewat Outlook'],
      ['Envelopes', 'Amplop beralamat'],
      ['Labels', 'Label undangan, label produk'],
      ['Directory', 'Katalog atau daftar dalam satu dokumen']]),
  nodes=['Mail Merge', 'Excel']),
]),

M('Kolaborasi dan otomatisasi', 'Lanjutan',
  'Track changes dan komentar, template dan content control, find and replace lanjutan, makro VBA, serta Copilot.',
  ['Review', 'Template', 'Makro', 'Copilot'], [
P('Track changes, komentar, dan membandingkan dokumen',
  ['**Track Changes** (Review > Track Changes) mencatat setiap penambahan, penghapusan, dan perubahan format beserta nama pengubahnya. Pemilik dokumen lalu memilih **Accept** atau **Reject** untuk setiap perubahan. **Comments** dipakai untuk bertanya atau memberi saran tanpa mengubah teks.',
   '**Compare** membandingkan dua versi dokumen yang tidak memakai track changes, lalu menampilkan perbedaannya seolah-olah dilacak. Fitur ini sangat berguna saat menerima kontrak revisi dari pihak lain.'],
  '''Alur review dokumen di kantor
1. Penulis   : menulis draf, kirim ke reviewer
2. Reviewer  : Track Changes ON, mengedit, memberi komentar
3. Penulis   : Review > Next > Accept/Reject satu per satu
               membalas komentar, Resolve bila selesai
4. Final     : tidak ada lagi tracked changes dan komentar
               File > Info > Inspect Document sebelum kirim''', 'text',
  ('Track changes mencatat perubahan untuk disetujui; komentar untuk diskusi; Compare membandingkan dua versi.',
   'Track changes seperti coretan pulpen merah guru di kertas ujian: tulisan asli masih terlihat, perbaikannya juga terlihat.',
   'Kontrak, kebijakan, dan proposal hampir selalu direview beberapa orang; tanpa track changes, perubahan bisa terlewat dan menimbulkan masalah hukum.'),
  ['Nyalakan Track Changes sebelum mengedit dokumen orang lain.', 'Accept/Reject satu per satu untuk dokumen penting.', 'Hapus metadata dan komentar sebelum mengirim ke pihak luar.'],
  [q('Fitur untuk melihat perbedaan dua file kontrak yang tidak memakai track changes?', ['Review > Compare', 'Mail Merge', 'Styles'], 0, 'Compare menghasilkan dokumen dengan perbedaan yang ditandai.'),
   q('Apa yang perlu dicek sebelum mengirim dokumen final ke klien?', ['Tidak ada tracked changes dan komentar tersisa', 'Font berwarna-warni', 'Ukuran file sebesar mungkin'], 0, 'Perubahan tersembunyi bisa membocorkan diskusi internal.')],
  [('Markup', 'Tanda perubahan dan komentar yang ditampilkan di dokumen.'),
   ('Accept/Reject', 'Menerima atau menolak satu perubahan yang dilacak.'),
   ('Inspect Document', 'Pemeriksa metadata, komentar, dan isi tersembunyi.')],
  ('Mengunci agar semua edit terlacak', 'Mencegah reviewer mematikan Track Changes.',
   '''Review > Track Changes > Lock Tracking
Masukkan kata sandi (opsional)
Sekarang semua edit reviewer pasti tercatat''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Perubahan yang dilacak disimpan di XML sebagai elemen penyisipan (`w:ins`) dan penghapusan (`w:del`) dengan nama penulis dan waktu. Teks yang "dihapus" sebenarnya masih ada di file sampai diterima. Itulah sebabnya dokumen dengan perubahan yang belum diterima bisa membocorkan teks lama bila dikirim ke pihak luar.',
   '# Praktik terbaik di industri',
   'Atur nama pengguna di **File > Options > General** agar nama yang tercatat benar. Gunakan tampilan **Simple Markup** saat membaca dan **All Markup** saat memeriksa detail. Bahas perubahan besar lewat komentar, dan gunakan @nama di komentar untuk memberi tahu rekan di Microsoft 365.',
   '# Kesalahan umum dan cara men-debug',
   'Mengira perubahan sudah hilang padahal hanya disembunyikan dengan tampilan **No Markup**; perubahan tetap ada di file. Nama pengubah tertulis "Author" karena pengaturan privasi atau nama pengguna kosong. Reviewer lupa menyalakan Track Changes; gunakan Compare dengan versi sebelumnya.',
   '# Catatan mentor',
   'Kebiasaan memeriksa Inspect Document sebelum mengirim file keluar akan menyelamatkanmu dari insiden memalukan. Pertanyaan wawancara legal atau admin: **"Bagaimana kamu mereview kontrak dari pihak lain?"** Jawab: Compare dengan versi terakhir kita, periksa setiap perubahan, beri komentar, lalu kirim dengan track changes agar mereka melihat posisi kita.'],
  [('Mereview dengan Track Changes', None, '''Review > Track Changes: On (Ctrl+Shift+E)
Edit teks seperti biasa: tambahan bergaris bawah, hapusan dicoret
Review > New Comment (Ctrl+Alt+M) untuk bertanya''', 'text'),
   ('Menerima atau menolak', None, '''Review > Next: lompat ke perubahan berikutnya
Accept and Move to Next / Reject and Move to Next
Setelah selesai: Accept All Changes (hanya jika semua sudah diperiksa)
Comments > Delete All Comments in Document''', 'text'),
   ('Membandingkan dua versi', None, '''Review > Compare > Compare
Original document : Kontrak_v1.docx
Revised document  : Kontrak_v2_dari_vendor.docx
Hasil: dokumen baru dengan semua perbedaan ditandai''', 'text')],
  ('Tampilan markup', ['Tampilan', 'Yang terlihat'], [
      ['Simple Markup', 'Teks bersih dengan garis merah di margin'],
      ['All Markup', 'Semua tambahan, hapusan, dan komentar'],
      ['No Markup', 'Hasil seolah semua diterima (perubahan tetap ada)'],
      ['Original', 'Teks sebelum perubahan']]),
  nodes=['Review', 'Track Changes']),

P('Template, content control, dan formulir',
  ['**Template** (`.dotx`) adalah dokumen cetakan: styles, kop surat, margin, dan teks baku sudah siap. Membuka template akan membuat dokumen baru tanpa mengubah template aslinya, sehingga semua orang di kantor membuat surat dengan format yang sama.',
   '**Content control** (tab Developer) adalah kotak isian di dalam dokumen: teks, daftar pilihan, kalender tanggal, dan kotak centang. Dengan **Restrict Editing**, pengguna hanya bisa mengisi kotak tersebut tanpa merusak format.'],
  '''Template surat keluar kantor (Surat-Keluar.dotx)
[Kop surat di header: logo, nama instansi, alamat]
Nomor   : [Teks: 001/KOP-SJ/XII/2026]
Tanggal : [Pemilih tanggal]
Perihal : [Daftar pilihan: Undangan | Pemberitahuan | Permohonan]
Kepada Yth. [Teks: nama penerima]
... isi surat ...
[Kotak centang] Lampiran disertakan''', 'text',
  ('Template menyeragamkan format; content control membuat isian yang terarah dan aman.',
   'Template seperti formulir cetak di kantor pos: kolomnya sudah ada, kamu hanya mengisi bagian kosong.',
   'Instansi dan perusahaan memakai template agar semua surat seragam dan sesuai tata naskah dinas.'),
  ['Simpan template sebagai .dotx.', 'Tab Developer diaktifkan di File > Options > Customize Ribbon.', 'Restrict Editing > Filling in forms mengunci selain isian.'],
  [q('Format file template Word?', ['.dotx', '.docx', '.pdf'], 0, '.dotm untuk template bermakro.'),
   q('Content control untuk memilih tanggal?', ['Date Picker', 'Check Box', 'Rich Text'], 0, 'Date Picker menampilkan kalender.')],
  [('Template', 'Dokumen cetakan untuk membuat dokumen baru dengan format sama.'),
   ('Content control', 'Kotak isian terstruktur di dalam dokumen.'),
   ('Restrict Editing', 'Pembatasan jenis pengeditan pada dokumen.')],
  ('Formulir cuti karyawan', 'Diisi di komputer, format tidak bisa dirusak.',
   '''Nama           : [Teks]
Divisi         : [Dropdown: Keuangan | HR | IT | Operasional]
Jenis cuti     : [Dropdown: Tahunan | Sakit | Melahirkan | Penting]
Mulai / Selesai: [Date Picker] / [Date Picker]
[ ] Pekerjaan sudah didelegasikan
Review > Restrict Editing > Filling in forms > Start Enforcing Protection''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Dokumen yang dibuat dari template menyimpan tautan ke template itu dan mewarisi styles serta makronya. Content control disimpan sebagai elemen XML bertanda (`w:sdt`) yang bisa diberi judul dan tag, sehingga isinya bisa dibaca program lain, misalnya untuk mengambil data dari ratusan formulir sekaligus.',
   '# Praktik terbaik di industri',
   'Simpan template resmi di lokasi bersama (SharePoint atau folder Workgroup templates) agar semua orang memakai versi terbaru. Beri judul pada setiap content control dan teks petunjuk yang jelas seperti "Ketik nama lengkap". Uji formulir dengan pengguna sebelum dibagikan.',
   '# Kesalahan umum dan cara men-debug',
   'Mengedit template dengan klik dua kali sehingga yang terbuka dokumen baru, bukan templatenya; untuk mengubah template, klik kanan > **Open**. Pengguna bisa menghapus kotak isian karena proteksi belum diaktifkan. Kop surat bergeser karena memakai spasi; letakkan logo dan teks dalam tabel tanpa garis di header.',
   '# Catatan mentor',
   'Template yang baik menghemat waktu seluruh kantor setiap hari, dan pembuatnya biasanya diingat atasan. Pertanyaan tes: **"Bagaimana membuat semua staf membuat surat dengan format yang sama?"** Jawab: buat template .dotx dengan styles, kop, dan content control, kunci bagian yang tetap, simpan di lokasi bersama, dan latih staf memakainya.'],
  [('Menampilkan tab Developer', None, '''File > Options > Customize Ribbon
Centang Developer di daftar kanan > OK''', 'text'),
   ('Menyisipkan content control', None, '''Developer > Controls:
Aa  Plain Text Content Control  -> nama
▦   Drop-Down List  > Properties > Add: Undangan, Pemberitahuan
📅  Date Picker  > Properties > format d MMMM yyyy, bahasa Indonesia
☑  Check Box''', 'text'),
   ('Menyimpan sebagai template', None, '''File > Save As > Save as type: Word Template (*.dotx)
Folder: Custom Office Templates
Dokumen baru: File > New > Personal > Surat-Keluar''', 'text')],
  ('Jenis file Word', ['Ekstensi', 'Isi'], [
      ['.docx', 'Dokumen biasa'],
      ['.docm', 'Dokumen dengan makro'],
      ['.dotx', 'Template'],
      ['.dotm', 'Template dengan makro'],
      ['.pdf', 'Hasil ekspor untuk dibagikan']]),
  nodes=['Template', 'Form']),

P('Find and Replace lanjutan dan wildcard',
  ['**Find and Replace** (Ctrl+H) bukan hanya mengganti kata. Klik **More** untuk mencari format (misalnya semua teks merah), karakter khusus seperti tanda paragraf `^p` dan tab `^t`, serta memakai **wildcards** untuk pola.',
   'Dengan wildcard, kamu bisa memperbaiki ratusan masalah sekaligus: menghapus spasi ganda, menukar urutan kata, atau menyeragamkan format tanggal.'],
  '''Karakter khusus (tanpa wildcard)
^p   tanda paragraf (Enter)       ^t  tab
^l   line break (Shift+Enter)     ^m  page break
^w   spasi putih

Menghapus Enter ganda:  Find: ^p^p   Replace: ^p
Mengganti tab dengan spasi:  Find: ^t   Replace: (spasi)''', 'text',
  ('Find and Replace bisa mencari format, karakter khusus, dan pola wildcard untuk perbaikan massal.',
   'Seperti petugas yang mencari semua orang berbaju merah di stadion lalu memberi mereka topi, dalam satu perintah.',
   'Editor, sekretaris, dan admin dokumen memakai Replace lanjutan untuk merapikan dokumen ratusan halaman hasil salin dari berbagai sumber.'),
  ['^p untuk paragraf, ^t untuk tab.', 'Centang Use wildcards untuk pola.', 'Replace bisa mengganti format, misalnya semua teks tebal menjadi style Strong.'],
  [q('Kode untuk tanda paragraf di Find and Replace (tanpa wildcard)?', ['^p', '\\n', '<br>'], 0, '^p mewakili Enter.'),
   q('Opsi yang harus dicentang untuk memakai pola seperti [0-9]{4}?', ['Use wildcards', 'Match case', 'Sounds like'], 0, 'Pola hanya bekerja bila wildcards aktif.')],
  [('Wildcard', 'Simbol pola pencarian, misalnya ? satu karakter dan * banyak karakter.'),
   ('Grup ( )', 'Bagian pola yang bisa dipakai ulang di Replace dengan \\1, \\2.'),
   ('Match case', 'Membedakan huruf besar dan kecil.')],
  ('Menukar format nama', 'Dari "Santoso, Budi" menjadi "Budi Santoso".',
   '''Use wildcards: ON
Find what   : ([A-Za-z]@), ([A-Za-z]@)
Replace with: \\2 \\1
"Santoso, Budi"  ->  "Budi Santoso"
"Lestari, Sari"  ->  "Sari Lestari"''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Wildcard Word mirip *regular expression*: `?` satu karakter, `*` deretan karakter apa saja, `[0-9]` satu digit, `{4}` tepat empat kali, `@` satu kali atau lebih, `<` dan `>` awal dan akhir kata, serta `( )` untuk grup yang dipakai ulang dengan `\\1`. Bedanya, sintaks Word tidak sama persis dengan regex di pemrograman, dan karakter khusus memakai kode seperti `^13` untuk paragraf.',
   '# Praktik terbaik di industri',
   'Simpan salinan dokumen sebelum Replace All besar. Uji pola dengan **Find Next** beberapa kali sebelum **Replace All**. Catat pola yang sering dipakai di catatan pribadi, atau rekam sebagai makro.',
   '# Kesalahan umum dan cara men-debug',
   '`^p` tidak dikenali saat wildcard aktif; gunakan `^13`. Pola tidak menemukan apa pun karena tanda khusus seperti `(` atau `-` perlu ditulis dengan garis miring terbalik (`\\(`). Replace All mengubah lebih banyak dari dugaan karena pola terlalu umum; persempit dengan `<` dan `>` agar hanya kata utuh.',
   '# Catatan mentor',
   'Satu pola wildcard yang tepat bisa menggantikan satu jam kerja manual. Pertanyaan tes: **"Bagaimana menghapus semua spasi ganda di dokumen 200 halaman?"** Jawab: Use wildcards, Find `( ){2,}` Replace dengan satu spasi, lalu Replace All dan ulangi sampai 0 penggantian.'],
  [('Menghapus spasi berlebih', None, '''Ctrl+H > More > Use wildcards: ON
Find what   : ( ){2,}
Replace with: (satu spasi)
Replace All''', 'text'),
   ('Menyeragamkan tanggal', '12/03/2026 menjadi 12-03-2026.', '''Use wildcards: ON
Find what   : ([0-9]{2})/([0-9]{2})/([0-9]{4})
Replace with: \\1-\\2-\\3''', 'text'),
   ('Mengganti format menjadi style', None, '''Find what: (kosong) > Format > Font > Bold
Replace with: (kosong) > Format > Style > Strong
Replace All: semua teks tebal manual kini memakai style Strong''', 'text')],
  ('Wildcard Word', ['Simbol', 'Arti', 'Contoh'], [
      ['?', 'Satu karakter', 'k?pi cocok dengan kopi, kapi'],
      ['*', 'Karakter apa saja', 'B*i cocok dengan Budi, Bandung Asri'],
      ['[0-9]', 'Satu digit', '[0-9]{4} cocok dengan 2026'],
      ['@', 'Satu kali atau lebih', 'lo@l cocok dengan lol, lool'],
      ['< >', 'Awal/akhir kata', '<kop> hanya kata "kop"'],
      ['( ) dan \\1', 'Grup dan pemakaian ulang', 'tukar urutan kata']]),
  nodes=['Find Replace', 'Wildcard']),

P('Makro dan VBA untuk tugas berulang',
  ['**Makro** merekam atau menjalankan serangkaian perintah secara otomatis. Kamu bisa **merekam** langkah (View > Macros > Record Macro) atau menulis kode **VBA** (*Visual Basic for Applications*) di editor (Alt+F11).',
   'Makro cocok untuk tugas yang diulang setiap hari: merapikan dokumen hasil salin, memasang format standar, atau mengekspor banyak file ke PDF. Dokumen bermakro disimpan sebagai `.docm`, dan Word memblokir makro dari internet demi keamanan.'],
  '''Sub RapikanDokumen()
    ' Hapus spasi ganda dan Enter ganda, lalu terapkan style Normal
    With ActiveDocument.Content.Find
        .ClearFormatting
        .Replacement.ClearFormatting
        .MatchWildcards = True
        .Text = "( ){2,}"
        .Replacement.Text = " "
        .Execute Replace:=wdReplaceAll
        .Text = "^13{2,}"
        .Replacement.Text = "^p"
        .Execute Replace:=wdReplaceAll
    End With
    MsgBox "Dokumen sudah dirapikan"
End Sub''', 'text',
  ('Makro mengotomatiskan langkah berulang; VBA adalah bahasa untuk menulis makro.',
   'Makro seperti tombol "resep favorit" di mesin kopi: sekali tekan, semua langkah dijalankan berurutan.',
   'Bagian administrasi yang mengolah puluhan dokumen per hari bisa menghemat berjam-jam dengan satu makro sederhana.'),
  ['Rekam makro untuk langkah sederhana, lalu lihat kodenya.', 'Simpan dokumen bermakro sebagai .docm.', 'Jangan menjalankan makro dari sumber yang tidak dipercaya.'],
  [q('Format file untuk dokumen Word yang berisi makro?', ['.docm', '.docx', '.txt'], 0, '.docx tidak bisa menyimpan makro.'),
   q('Shortcut membuka editor VBA?', ['Alt+F11', 'Ctrl+F11', 'F5'], 0, 'Alt+F11 membuka Visual Basic Editor.')],
  [('VBA', 'Visual Basic for Applications, bahasa makro di Office.'),
   ('Sub', 'Prosedur VBA yang bisa dijalankan sebagai makro.'),
   ('Macro security', 'Pengaturan yang memblokir makro dari sumber tidak dipercaya.')],
  ('Ekspor semua dokumen di folder menjadi PDF', 'Tugas akhir bulan selesai dalam semenit.',
   '''Sub EksporSemuaKePDF()
    Dim folder As String, f As String, doc As Document
    folder = "C:\\Laporan\\Desember\\"
    f = Dir(folder & "*.docx")
    Do While f <> ""
        Set doc = Documents.Open(folder & f, ReadOnly:=True)
        doc.ExportAsFixedFormat folder & Replace(f, ".docx", ".pdf"), wdExportFormatPDF
        doc.Close SaveChanges:=False
        f = Dir()
    Loop
    MsgBox "Selesai"
End Sub''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Word punya **object model**: dokumen (`Document`), isi (`Content`), paragraf (`Paragraphs`), pencarian (`Find`), dan seterusnya. Makro VBA memanggil objek-objek ini seperti kamu mengklik menu, tapi jauh lebih cepat. Saat merekam makro, Word menerjemahkan klikmu menjadi kode VBA yang bisa kamu baca dan edit.',
   '# Praktik terbaik di industri',
   'Mulai dengan merekam, lalu rapikan kodenya. Simpan makro pribadi di **Normal.dotm** agar tersedia di semua dokumen, atau di template `.dotm` khusus tim. Beri komentar di kode (baris berawalan tanda petik), uji pada salinan dokumen, dan jangan pernah mengaktifkan makro dari lampiran email yang tidak jelas karena makro sering dipakai untuk menyebar malware.',
   '# Kesalahan umum dan cara men-debug',
   'Makro hilang setelah disimpan karena file disimpan sebagai .docx; simpan sebagai .docm. Muncul pesan makro diblokir: file dari internet ditandai *Mark of the Web*; buka Properties file lalu centang **Unblock** hanya bila sumbernya tepercaya. Untuk mencari error, jalankan baris per baris dengan **F8** di editor VBA.',
   '# Catatan mentor',
   'Kamu tidak harus menjadi programmer untuk memakai makro; merekam dan mengubah sedikit kode sudah sangat berguna. Pertanyaan wawancara: **"Kenapa perusahaan sering memblokir makro?"** Jawab: karena makro bisa menjalankan perintah berbahaya; solusinya hanya mengizinkan makro bertanda tangan digital atau dari lokasi tepercaya.'],
  [('Merekam makro', None, '''View > Macros > Record Macro
Nama: FormatSuratStandar, Store in: All Documents (Normal.dotm)
Assign to: Keyboard > Alt+Shift+S
Lakukan langkah format > View > Macros > Stop Recording''', 'text'),
   ('Melihat dan mengedit kode', None, '''Alt+F11 > Normal > Modules > NewMacros
Ubah angka atau teks di kode
Jalankan: kursor di dalam Sub, tekan F5
Debug: F8 untuk menjalankan baris demi baris''', 'text'),
   ('Makro menyisipkan tanggal Indonesia', None, '''Sub SisipkanTanggal()
    Selection.TypeText Format(Date, "d mmmm yyyy")
End Sub
'Hasil bergantung pada pengaturan bahasa Windows, misalnya 18 Desember 2026''', 'text')],
  ('Merekam atau menulis VBA?', ['Kebutuhan', 'Cara'], [
      ['Format berulang yang sama', 'Rekam makro'],
      ['Perulangan ke banyak file', 'Tulis VBA (Do While, For Each)'],
      ['Keputusan bersyarat', 'Tulis VBA (If...Then)'],
      ['Dipakai seluruh tim', 'Simpan di template .dotm bersama']]),
  nodes=['Makro', 'VBA']),

P('Copilot dan AI di Word',
  ['**Microsoft 365 Copilot** di Word membantu menulis draf dari prompt, merangkum dokumen panjang, menulis ulang paragraf dengan nada berbeda, membuat tabel dari teks, dan menjawab pertanyaan tentang isi dokumen. Dengan **Agent Mode**, Copilot bisa mengerjakan tugas bertahap: menyusun struktur, menulis beberapa bagian, lalu memformatnya, sambil kamu memantau dan mengarahkan.',
   'Copilot dapat merujuk file lain milikmu di OneDrive atau SharePoint, misalnya "buat proposal berdasarkan /Notulen Rapat Desember". Namun AI bisa salah; semua fakta, angka, dan kutipan tetap harus kamu periksa.'],
  '''Prompt yang efektif untuk Copilot di Word
Peran   : "Kamu sekretaris koperasi."
Tugas   : "Buat draf surat undangan Rapat Anggota Tahunan."
Konteks : "Berdasarkan /Notulen Rapat Pengurus 15 Des 2026."
Detail  : "Tanggal 10 Januari 2027 pukul 09.00 di Aula Koperasi,
           agenda laporan pengurus dan pembagian SHU."
Format  : "Format surat dinas, bahasa Indonesia formal, satu halaman."''', 'text',
  ('Copilot membantu menulis, merangkum, dan memformat; hasilnya tetap harus diperiksa manusia.',
   'Copilot seperti asisten magang yang sangat cepat: membantu banyak, tetapi pekerjaannya tetap kamu periksa sebelum ditandatangani.',
   'Perusahaan yang memakai Microsoft 365 mulai menjadikan kemampuan memakai Copilot dengan aman sebagai keterampilan kerja sehari-hari.'),
  ['Prompt yang baik memuat peran, tugas, konteks, detail, dan format.', 'Rujuk file dengan / agar Copilot memakai sumber yang benar.', 'Periksa fakta, angka, dan nama sebelum dipakai.'],
  [q('Bagian prompt yang membuat Copilot memakai data rapat yang benar?', ['Konteks dengan rujukan file', 'Kata "tolong"', 'Huruf kapital semua'], 0, 'Rujukan file memberi sumber yang jelas.'),
   q('Sikap yang benar terhadap hasil Copilot?', ['Memeriksa dan menyunting sebelum dipakai', 'Langsung dikirim', 'Menghapus semua hasil AI'], 0, 'AI bisa keliru; tanggung jawab tetap pada penulis.')],
  [('Prompt', 'Instruksi yang diberikan kepada AI.'),
   ('Agent Mode', 'Mode Copilot yang mengerjakan tugas bertahap di dokumen sambil diarahkan pengguna.'),
   ('Grounding', 'Mendasarkan jawaban AI pada sumber tertentu, seperti file kerja.')],
  ('Merangkum laporan 40 halaman untuk atasan', 'Ringkas, lalu periksa.',
   '''Prompt: "Rangkum dokumen ini menjadi 5 poin utama untuk direktur,
sertakan angka penting dan risiko yang perlu diputuskan, maksimal 150 kata."
Lalu: "Buat tabel: risiko, dampak, rekomendasi."
Periksa: cocokkan setiap angka dengan halaman sumbernya.''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Copilot memakai model bahasa besar yang membaca isi dokumen dan file yang kamu rujuk, sesuai izin aksesmu di Microsoft 365. Data organisasi diproses di dalam batas layanan Microsoft 365 perusahaan, dan Copilot hanya bisa membuka file yang memang boleh kamu buka. Model memprediksi teks yang paling sesuai, sehingga bisa terdengar meyakinkan walaupun salah; inilah yang disebut **halusinasi**.',
   '# Praktik terbaik di industri',
   'Beri prompt spesifik dengan konteks dan format yang jelas, lakukan beberapa putaran perbaikan, dan selalu periksa fakta. Jangan memasukkan data rahasia ke alat AI yang tidak disetujui kantor. Tandai dokumen sesuai kebijakan perusahaan bila sebagian besar isinya dibuat AI.',
   '# Kesalahan umum dan cara men-debug',
   'Hasil terlalu umum karena prompt terlalu pendek; tambahkan siapa pembacanya, tujuan, dan contoh. Angka berbeda dari sumber; minta Copilot menyebut bagian sumbernya, lalu cek sendiri. Copilot tidak menemukan file karena kamu tidak punya akses atau file belum tersimpan di OneDrive/SharePoint.',
   '# Catatan mentor',
   'AI tidak menggantikan kemampuan Word yang kamu pelajari; justru kamu perlu paham styles, section, dan sitasi untuk menilai dan merapikan hasilnya. Pertanyaan wawancara: **"Bagaimana kamu memakai AI dengan bertanggung jawab di pekerjaan?"** Jawab: memakai alat yang disetujui kantor, tidak memasukkan data rahasia ke layanan publik, memeriksa fakta, dan tetap bertanggung jawab atas hasil akhir.'],
  [('Membuat draf dari prompt', None, '''Dokumen baru > ikon Copilot
Ketik prompt lengkap (peran, tugas, konteks, detail, format)
Generate > baca hasilnya > Keep it / Regenerate
Sunting manual bagian yang kurang tepat''', 'text'),
   ('Menulis ulang paragraf', None, '''Pilih paragraf > ikon Copilot di margin > Rewrite
Pilih nada: lebih formal / lebih ringkas
Bandingkan beberapa versi > Replace''', 'text'),
   ('Bertanya tentang dokumen', None, '''Panel Copilot (Home > Copilot):
"Apa tenggat yang disebut di dokumen ini?"
"Daftar semua keputusan rapat beserta penanggung jawabnya"
Klik rujukan untuk melompat ke bagian sumber''', 'text')],
  ('Tugas yang cocok dan perlu hati-hati', ['Tugas', 'Catatan'], [
      ['Draf awal surat/proposal', 'Cocok, lalu sunting'],
      ['Ringkasan dokumen panjang', 'Cocok, cek angka'],
      ['Mengubah nada tulisan', 'Cocok'],
      ['Kutipan dan referensi ilmiah', 'Hati-hati, verifikasi setiap sumber'],
      ['Data pribadi/rahasia', 'Hanya di alat yang disetujui kantor']]),
  nodes=['Copilot', 'AI']),
]),

M('Word profesional', 'Profesional',
  'Aksesibilitas dan PDF, proyek format skripsi, surat dinas, dan CV ramah ATS.',
  ['Aksesibilitas', 'Skripsi', 'Surat Dinas', 'CV'], [
P('Aksesibilitas, keamanan, dan PDF',
  ['Dokumen yang **aksesibel** bisa dibaca semua orang, termasuk tunanetra yang memakai pembaca layar. Kuncinya: memakai heading, memberi **alt text** pada gambar, membuat tabel dengan baris judul, kontras warna cukup, dan teks tautan yang bermakna. Gunakan **Review > Check Accessibility** untuk memeriksanya.',
   'Sebelum dikirim, dokumen final biasanya diekspor ke **PDF**, diperiksa dengan **Inspect Document** untuk menghapus metadata dan komentar, dan bila perlu diberi kata sandi atau dibatasi pengeditannya.'],
  '''Daftar periksa dokumen final
[ ] Check Accessibility: 0 errors
[ ] Semua gambar punya alt text (atau ditandai dekoratif)
[ ] Heading berurutan (H1 > H2 > H3)
[ ] Tabel punya header row, tanpa sel gabungan rumit
[ ] Inspect Document: hapus komentar, revisi, data pribadi
[ ] Export PDF dengan bookmark dari heading dan tag aksesibilitas
[ ] Properti: Title diisi, bahasa dokumen Indonesia''', 'text',
  ('Dokumen aksesibel bisa dibaca semua orang; dokumen final diperiksa lalu diekspor ke PDF.',
   'Aksesibilitas seperti membangun ramp di samping tangga: semua orang bisa masuk, termasuk yang memakai kursi roda.',
   'Instansi pemerintah dan perusahaan multinasional mulai mewajibkan dokumen publik yang aksesibel.'),
  ['Check Accessibility menemukan masalah dan memberi saran.', 'Alt text menjelaskan isi gambar secara singkat.', 'Inspect Document menghapus data tersembunyi.'],
  [q('Apa yang dibacakan pembaca layar untuk sebuah gambar?', ['Alt text', 'Nama file', 'Ukuran gambar'], 0, 'Tanpa alt text, pengguna tunanetra tidak tahu isi gambar.'),
   q('Fitur untuk menghapus komentar dan nama penulis tersembunyi?', ['Inspect Document', 'Spelling', 'Word Count'], 0, 'Ada di File > Info > Check for Issues.')],
  [('Alt text', 'Teks alternatif yang menjelaskan isi gambar.'),
   ('Tagged PDF', 'PDF yang menyimpan struktur dokumen untuk pembaca layar.'),
   ('Metadata', 'Data tentang dokumen: penulis, tanggal, revisi.')],
  ('Alt text yang baik dan buruk', 'Jelaskan fungsi, bukan sekadar wujud.',
   '''Buruk : "gambar1.png"
Buruk : "grafik"
Baik  : "Grafik batang penjualan 2026: naik dari Rp12 juta di Oktober
         menjadi Rp16,8 juta di Desember."
Dekoratif (garis hiasan): centang "Mark as decorative"''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Pembaca layar seperti NVDA dan JAWS membaca struktur dokumen: heading untuk navigasi, alt text untuk gambar, dan header tabel untuk menjelaskan setiap sel. Saat diekspor sebagai PDF bertag, struktur itu ikut tersimpan. Inspect Document memindai bagian XML tersembunyi seperti komentar, revisi, properti, dan teks tersembunyi.',
   '# Praktik terbaik di industri',
   'Bangun aksesibilitas sejak awal dengan styles dan caption, bukan di akhir. Gunakan kontras teks minimal 4,5:1, jangan menyampaikan informasi hanya dengan warna, dan tulis teks tautan yang jelas ("Unduh formulir pendaftaran") bukan "klik di sini". Simpan kata sandi dokumen di pengelola kata sandi.',
   '# Kesalahan umum dan cara men-debug',
   'Judul dibuat dengan teks besar biasa sehingga pembaca layar tidak mengenalinya sebagai heading. PDF tidak punya bookmark karena opsi **Create bookmarks using Headings** tidak dicentang. Lupa kata sandi dokumen terenkripsi tidak bisa dipulihkan; simpan dengan aman.',
   '# Catatan mentor',
   'Aksesibilitas adalah tanda profesionalisme dan kepedulian. Pertanyaan wawancara: **"Sebutkan tiga hal agar dokumen Word aksesibel."** Jawab: heading yang benar, alt text pada gambar, dan tabel dengan baris judul; lalu periksa dengan Check Accessibility.'],
  [('Memeriksa aksesibilitas', None, '''Review > Check Accessibility
Panel kanan: Errors, Warnings, Tips
Klik setiap temuan > ikuti Recommended Actions''', 'text'),
   ('Membersihkan dokumen', None, '''File > Info > Check for Issues > Inspect Document
Centang Comments, Revisions, Document Properties, Hidden Text
Inspect > Remove All pada temuan yang tidak perlu''', 'text'),
   ('Ekspor PDF yang rapi', None, '''File > Export > Create PDF/XPS > Options
[x] Create bookmarks using: Headings
[x] Document structure tags for accessibility
[x] Document properties
Publish''', 'text')],
  ('Perlindungan dokumen', ['Fitur', 'Fungsi'], [
      ['Encrypt with Password', 'Perlu kata sandi untuk membuka'],
      ['Restrict Editing', 'Membatasi jenis edit'],
      ['Mark as Final', 'Penanda selesai (mudah dibatalkan)'],
      ['Sensitivity label', 'Label kerahasiaan sesuai kebijakan kantor'],
      ['PDF', 'Tata letak tetap di semua perangkat']]),
  nodes=['Aksesibilitas', 'PDF']),

P('Proyek: format skripsi dari nol',
  ['Proyek ini menggabungkan semua materi: kamu menyusun **template skripsi** lengkap sesuai pedoman umum kampus di Indonesia. Hasilnya bisa dipakai ulang untuk menulis skripsi, tesis, atau laporan kerja praktik.',
   'Urutan kerjanya: atur halaman dan margin, buat styles, hubungkan penomoran bab, bagi section, pasang nomor halaman Romawi dan Arab, siapkan daftar isi, daftar tabel, daftar gambar, sitasi, dan daftar pustaka.'],
  '''Pedoman format (contoh umum; ikuti pedoman kampusmu)
Kertas    : A4, margin kiri 4 cm, atas 4 cm, kanan 3 cm, bawah 3 cm
Isi       : Times New Roman 12, spasi 1,5 (atau 2), Justify, first line 1,25 cm
Bab       : Heading 1 "BAB I" + enter + judul bab, 14 pt bold center, halaman baru
Subbab    : Heading 2 "1.1 Latar Belakang" 12 pt bold
Caption   : Tabel di atas, gambar di bawah, "Tabel 4.1"
Nomor     : i, ii, iii (bagian awal, bawah tengah); 1, 2, 3 (isi)
Sitasi    : APA 7''', 'text',
  ('Template skripsi lengkap menggabungkan styles, section, penomoran, daftar otomatis, dan sitasi.',
   'Seperti menyiapkan rangka rumah dan instalasi listrik dulu; setelah itu menempatkan perabot (menulis isi) menjadi mudah.',
   'Template skripsi yang rapi sering dibagikan antar angkatan dan menjadi portofolio nyata kemampuan Word-mu.'),
  ['Atur format sebelum menulis isi.', 'Gunakan template ini untuk semua bab.', 'Perbarui field dan periksa sebelum mencetak.'],
  [q('Kenapa format diatur sebelum menulis isi?', ['Agar isi langsung rapi dan tidak perlu dirapikan ulang', 'Agar file lebih besar', 'Karena Word mewajibkan'], 0, 'Merapikan 80 halaman di akhir jauh lebih lama.'),
   q('Bagian yang memakai nomor Romawi?', ['Halaman awal seperti kata pengantar dan daftar isi', 'BAB I', 'Daftar pustaka'], 0, 'Isi utama memakai angka Arab.')],
  [('Pedoman penulisan', 'Aturan format resmi dari kampus atau institusi.'),
   ('Margin', 'Jarak tepi kertas ke teks; margin kiri lebih lebar untuk penjilidan.'),
   ('Template skripsi', 'File berisi semua format yang siap diisi.')],
  ('Struktur dokumen template', 'Setiap baris adalah satu bagian.',
   '''Sampul                      section 1, tanpa nomor
Lembar Pengesahan           section 2, nomor ii
Pernyataan Orisinalitas     iii
Kata Pengantar              iv
Abstrak / Abstract          v, vi
Daftar Isi                  vii  (TOC otomatis)
Daftar Tabel / Gambar       ix, x (Table of Figures)
BAB I – BAB V               section 3, nomor 1, 2, 3 ...
Daftar Pustaka              Bibliography otomatis
Lampiran                    section 4''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Semua bagian template saling terhubung lewat styles dan field: Heading 1 yang terhubung ke multilevel list memberi nomor bab, caption memakai nomor bab itu, daftar isi dan daftar gambar membaca heading dan caption, dan nomor halaman mengikuti section. Karena itu, menambah satu bab di tengah akan memperbarui semuanya setelah Ctrl+A lalu F9.',
   '# Praktik terbaik di industri',
   'Selalu cek pedoman resmi kampus karena tiap kampus berbeda. Simpan template sebagai `.dotx`, lalu buat dokumen skripsi dari template itu. Simpan di OneDrive agar ada riwayat versi, dan buat cadangan tiap minggu. Tulis isi dengan style Normal saja; jangan memformat manual.',
   '# Kesalahan umum dan cara men-debug',
   'Judul "DAFTAR ISI" ikut masuk daftar isi karena memakai Heading 1; buat style khusus tanpa outline level. Nomor bab ganda seperti "BAB I BAB I" karena nomor diketik manual sekaligus otomatis. Halaman bab tidak mulai di halaman baru: aktifkan **Page break before** pada style Heading 1.',
   '# Catatan mentor',
   'Menyusun template sekali, dan kamu bisa menolong satu angkatan. Pertanyaan dosen pembimbing: **"Kenapa nomor halaman daftar isimu tidak sesuai?"** Jawab yang ingin kamu berikan: "Sudah saya perbarui otomatis, Pak/Bu"; caranya klik kanan daftar isi > Update Field > Update entire table.'],
  [('Tahap 1: halaman dan styles', None, '''Layout > Margins > Custom: Top 4, Left 4, Bottom 3, Right 3 cm, A4
Modify Normal: Times New Roman 12, spasi 1,5, Justify, first line 1,25
Modify Heading 1: 14 pt bold center, Page break before
Modify Heading 2: 12 pt bold, left
Buat style "Judul Tanpa Nomor" untuk DAFTAR ISI, KATA PENGANTAR''', 'text'),
   ('Tahap 2: penomoran dan section', None, '''Multilevel list: Heading 1 "BAB I", Heading 2 "1.1", Heading 3 "1.1.1"
Section break Next Page setelah sampul, setelah daftar gambar, sebelum lampiran
Section 2: nomor i, ii (bawah tengah)
Section 3: Link to Previous OFF, nomor 1, 2, 3 (Start at 1)''', 'text'),
   ('Tahap 3: daftar otomatis dan uji', None, '''Daftar Isi: Custom TOC, level 3, leader titik
Daftar Tabel/Gambar: Insert Table of Figures (label Tabel, Gambar)
References > Style: APA, Bibliography di akhir
Uji: tambah bab dummy, Ctrl+A > F9, semua nomor menyesuaikan
Simpan: Template-Skripsi.dotx''', 'text')],
  ('Rubrik penilaian proyek', ['Aspek', 'Hasil yang baik'], [
      ['Styles', 'Semua judul memakai Heading, isi memakai Normal'],
      ['Penomoran', 'Bab dan caption otomatis, termasuk nomor bab'],
      ['Section', 'Romawi dan Arab benar, landscape untuk tabel lebar'],
      ['Daftar otomatis', 'Daftar isi, tabel, gambar, dan pustaka bisa diperbarui'],
      ['Uji', 'Menambah bab tidak merusak format']]),
  nodes=['Skripsi', 'Template']),

P('Proyek: surat dinas dan CV ramah ATS',
  ['Dua dokumen yang paling sering dibuat di dunia kerja adalah **surat dinas** dan **CV**. Surat dinas mengikuti tata naskah dinas: kop, nomor, lampiran, perihal, alamat tujuan, isi, penutup, dan tanda tangan. Template surat membuat semua surat instansi seragam.',
   'CV yang dikirim lewat portal lowongan biasanya dibaca dulu oleh **ATS** (*Applicant Tracking System*), program yang menyaring CV. CV ramah ATS memakai satu kolom, heading standar, teks asli (bukan gambar), dan kata kunci yang sesuai lowongan.'],
  '''CV ramah ATS (satu kolom)
SARI LESTARI
Medan · 0812-xxxx-xxxx · sari.lestari@email.com · linkedin.com/in/sarilestari

RINGKASAN
Staf administrasi dengan 2 tahun pengalaman mengelola dokumen dan surat dinas.

PENGALAMAN KERJA
Staf Administrasi, Koperasi Sejahtera, Medan          Jan 2025 – sekarang
- Membuat template surat dinas yang dipakai 12 staf
- Mengotomatiskan 300 sertifikat pelatihan dengan mail merge

PENDIDIKAN
D3 Administrasi Perkantoran, Politeknik Negeri Medan, 2024

KEAHLIAN
Microsoft Word (styles, mail merge, makro), Excel, Copilot, tata naskah dinas''', 'text',
  ('Surat dinas mengikuti tata naskah dinas; CV ramah ATS sederhana, satu kolom, dan berkata kunci.',
   'ATS seperti satpam yang membaca daftar tamu: kalau namamu ditulis di dalam gambar atau tabel rumit, satpam tidak bisa membacanya.',
   'Banyak perusahaan besar di Indonesia menyaring lamaran dengan ATS; CV yang terlalu "desain" bisa gugur sebelum dibaca manusia.'),
  ['Surat dinas memuat kop, nomor, perihal, isi, dan tanda tangan.', 'CV ATS memakai satu kolom dan heading standar.', 'Kirim CV dalam .docx atau PDF teks, bukan PDF hasil scan.'],
  [q('Kenapa CV dua kolom dengan tabel dan text box berisiko?', ['ATS bisa salah membaca urutan atau melewatkan teks', 'Terlalu rapi', 'File terlalu kecil'], 0, 'Parser ATS paling andal membaca teks satu kolom.'),
   q('Bagian surat dinas yang menjelaskan inti surat secara singkat?', ['Perihal (Hal)', 'Tembusan', 'Kop'], 0, 'Perihal merangkum maksud surat.')],
  [('ATS', 'Sistem pelacak pelamar yang menyaring CV secara otomatis.'),
   ('Tata naskah dinas', 'Aturan baku pembuatan surat resmi instansi.'),
   ('Tembusan', 'Daftar pihak lain yang menerima salinan surat.')],
  ('Struktur surat dinas', 'Disusun dalam template agar seragam.',
   '''[KOP: logo · KOPERASI SEJAHTERA · alamat · telepon · email]
Nomor    : 045/KS/XII/2026                     Medan, 18 Desember 2026
Lampiran : 1 (satu) berkas
Hal      : Undangan Rapat Anggota Tahunan

Yth. Seluruh Anggota Koperasi Sejahtera
di Tempat

Dengan hormat, ...
Demikian undangan ini kami sampaikan. Atas perhatiannya kami ucapkan terima kasih.

                                       Ketua,
                                       (tanda tangan)
                                       Budi Santoso
Tembusan: 1. Dinas Koperasi Kota Medan''', 'text'),
  ['# Cara kerjanya di balik layar',
   'ATS mengubah CV menjadi teks biasa, lalu memecahnya menjadi bagian (pengalaman, pendidikan, keahlian) berdasarkan heading yang dikenalnya, dan mencocokkan kata kunci dengan lowongan. Teks di header, text box, gambar, atau tabel kolom ganda sering terlewat atau tercampur urutannya. Untuk surat dinas, tabel tanpa garis membantu menjajarkan Nomor, Lampiran, dan Hal tanpa spasi berulang.',
   '# Praktik terbaik di industri',
   'Sesuaikan CV dengan setiap lowongan: pakai kata kunci dari deskripsi pekerjaan, tulis pencapaian dengan angka, dan simpan maksimal dua halaman. Untuk surat dinas, gunakan template dengan content control, tab stop untuk tanggal di kanan, dan tabel tanpa garis untuk blok tanda tangan.',
   '# Kesalahan umum dan cara men-debug',
   'CV dengan foto dan ikon keahlian berbentuk bintang tidak bermakna bagi ATS; tulis tingkat keahlian dengan kata. Nama file CV seperti `cv baru(3).pdf`; ganti menjadi `CV_Sari-Lestari_Staf-Administrasi.pdf`. Di surat dinas, titik dua tidak lurus karena memakai spasi; gunakan tab stop atau tabel.',
   '# Catatan mentor',
   'Dua dokumen ini adalah wajahmu di dunia kerja. Pertanyaan wawancara: **"Ceritakan pencapaianmu dengan Microsoft Word."** Jawab dengan contoh terukur, misalnya membuat template surat yang dipakai 12 staf dan mengotomatiskan 300 sertifikat dengan mail merge sehingga pekerjaan dua hari selesai dalam satu jam.'],
  [('Menjajarkan kop dan tanggal', None, '''Kop: tabel 1 baris 2 kolom tanpa garis (logo | nama instansi)
Garis bawah kop: Borders > Bottom Border 2¼ pt
Tanggal di kanan: tab stop kanan di 16 cm, tekan Tab lalu ketik tanggal
Nomor/Lampiran/Hal: tab stop kiri di 2,5 cm sebelum titik dua''', 'text'),
   ('Membuat CV ramah ATS', None, '''Satu kolom, tanpa text box dan tabel tata letak
Heading standar: RINGKASAN, PENGALAMAN KERJA, PENDIDIKAN, KEAHLIAN
Font Calibri/Arial 11, margin 2 cm
Pengalaman: jabatan, perusahaan, kota, periode, 2–4 poin pencapaian berangka
Simpan .docx dan PDF (Export, bukan Print to image)''', 'text'),
   ('Menguji CV seperti ATS', 'Cara sederhana tanpa aplikasi tambahan.', '''1. Buka PDF CV, Ctrl+A lalu salin
2. Tempel ke Notepad
3. Periksa: urutan bagian benar? ada teks yang hilang?
4. Bila berantakan, sederhanakan tata letak''', 'text')],
  ('CV desain vs CV ATS', ['Unsur', 'CV ramah ATS', 'Berisiko untuk ATS'], [
      ['Tata letak', 'Satu kolom', 'Dua kolom dengan text box'],
      ['Kontak', 'Di badan dokumen', 'Hanya di header/footer'],
      ['Keahlian', 'Ditulis dengan kata', 'Ikon bintang atau bar'],
      ['Heading', 'Standar (PENGALAMAN KERJA)', 'Kreatif ("Perjalananku")'],
      ['Format file', '.docx atau PDF teks', 'PDF hasil scan atau gambar']]),
  nodes=['Surat Dinas', 'CV']),
]),
]
