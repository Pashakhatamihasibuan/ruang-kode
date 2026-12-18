"""Isi jalur Figma: dari antarmuka sampai design system, prototipe, Dev Mode, AI, dan portofolio."""
from alat_lib import M, P, q

FIGMA = [
M('Mengenal Figma', 'Pemula',
  'Antarmuka Figma, frame dan layer, warna dan gaya teks, serta gambar, ikon, dan ekspor aset.',
  ['Figma', 'Frame', 'Layer', 'Styles', 'Export'], [
P('Antarmuka Figma dan file pertama',
  ['**Figma** adalah alat desain antarmuka berbasis browser: satu file bisa dibuka bersamaan oleh desainer, developer, dan klien tanpa mengirim berkas bolak-balik. Selain Figma Design, ada **FigJam** (papan tulis), **Dev Mode** (untuk developer), **Figma Slides**, **Figma Make** (prototipe dari prompt), **Figma Sites**, dan **Figma Buzz** untuk aset marketing.',
   'Layar Figma Design terbagi empat: **toolbar** di bawah (Move, Frame, Shape, Pen, Text), panel **Layers** di kiri, **kanvas** di tengah, dan panel **Properties** di kanan untuk mengatur ukuran, warna, dan efek objek yang dipilih.'],
  '''Langkah membuat file pertama
1. Buka figma.com, masuk dengan Google atau email (paket Starter gratis)
2. Klik "+ New" > Design file, beri nama "Latihan Aplikasi Kopi"
3. Tekan F (Frame), pilih preset iPhone 16 di panel kanan
4. Tekan T (Text), klik di dalam frame, ketik "Selamat pagi, Sari"
5. Ubah ukuran huruf di panel kanan menjadi 24, ketebalan Semi Bold
6. File tersimpan otomatis; bagikan lewat tombol Share''', 'text',
  ('Figma adalah alat desain UI di browser yang bisa dipakai bersama secara real time.',
   'Figma seperti Google Docs untuk desain: semua orang melihat versi yang sama dan bisa mengedit atau berkomentar bersamaan.',
   'Startup, bank digital, dan agensi di Indonesia memakai Figma sebagai sumber kebenaran desain yang dibaca langsung oleh developer.'),
  ['Figma berjalan di browser dan aplikasi desktop, file tersimpan di cloud.', 'Toolbar, Layers, kanvas, dan Properties adalah empat area utama.', 'Gunakan shortcut: F frame, T teks, R persegi, V pindah.'],
  [q('Shortcut untuk membuat frame di Figma?', ['F', 'R', 'K'], 0, 'F untuk Frame; R untuk Rectangle.'),
   q('Produk Figma untuk papan tulis kolaboratif?', ['FigJam', 'Dev Mode', 'Figma Slides'], 0, 'FigJam dipakai untuk brainstorming dan diagram.')],
  [('Kanvas', 'Area kerja tanpa batas tempat semua frame diletakkan.'),
   ('Panel Properties', 'Panel kanan untuk mengatur posisi, ukuran, isi, garis, dan efek objek terpilih.'),
   ('Multiplayer', 'Beberapa orang mengedit satu file bersamaan; kursor mereka terlihat di kanvas.')],
  ('Menata file proyek agar mudah dicari tim', 'Pisahkan halaman sesuai tahap kerja sejak awal.',
   '''Halaman di file "Aplikasi Kopi Nusantara"
📄 Cover           ringkasan proyek, status, tanggal update
📄 Riset           hasil wawancara, alur pengguna
📄 Wireframe       sketsa abu-abu
📄 Desain UI       layar final yang disetujui
📄 Komponen        tombol, kartu, input lokal
📄 Arsip           versi lama, jangan dihapus''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Figma menyimpan setiap file di server, bukan di laptopmu. Saat kamu menggeser objek, perubahan kecil itu dikirim ke server dan diteruskan ke semua orang yang membuka file yang sama dalam hitungan milidetik; inilah yang disebut **multiplayer**. Kanvasnya digambar oleh mesin grafis yang berjalan di browser (WebAssembly dan WebGPU), sehingga file berisi ratusan layar tetap lancar. Riwayat versi tersimpan otomatis dan bisa dipulihkan lewat **File > Show version history**.',
   '# Praktik terbaik di industri',
   'Atur file per proyek dengan halaman (*pages*) sesuai tahap: riset, wireframe, desain final, komponen, dan arsip. Beri nama frame sesuai layar (`Beranda`, `Detail Produk`), bukan `Frame 23`. Undang developer dengan akses **can view** atau Dev Mode, dan klien hanya ke halaman final agar tidak bingung melihat eksplorasi yang belum jadi.',
   '# Kesalahan umum dan cara men-debug',
   'Mendesain di luar frame sehingga ukuran layar tidak jelas, atau memakai frame berukuran acak yang tidak sesuai perangkat. Jika panel kanan kosong, artinya tidak ada objek yang dipilih; klik objeknya dulu. Jika kanvas terasa berat, cek gambar berukuran raksasa dan kurangi dengan **Downsample** atau kompres sebelum diunggah.',
   '# Catatan mentor',
   'Kuasai shortcut sejak hari pertama, karena perekrut sering melihat kecepatan kerja saat tes desain langsung. Pertanyaan wawancara: **"Kenapa banyak tim pindah ke Figma?"** Jawab: kolaborasi real time di satu file, berjalan di browser tanpa instalasi, komponen dan library yang dipakai bersama, serta Dev Mode yang memudahkan serah terima ke developer.'],
  [('Mengenal empat area utama', 'Arahkan kursor ke setiap area dan perhatikan namanya.', '''┌───────────────────────────────────────────────┐
│ Layers / Assets │      KANVAS        │ Design │
│ (kiri)          │  frame dan objek   │ Proto. │
│                 │                    │ (kanan)│
└─────────────── toolbar (bawah) ───────────────┘
toolbar: Move V · Frame F · Shape R/O · Pen P · Text T · Comment C''', 'text'),
   ('Shortcut harian', 'Hafalkan sepuluh ini lebih dulu.', '''V  pindah/pilih          F  frame
R  persegi panjang       O  elips
T  teks                  P  pen
Shift+A  auto layout     Ctrl/Cmd+D  duplikat
Ctrl/Cmd+G  kelompokkan  Shift+1  zoom ke semua objek''', 'text'),
   ('Membagikan file dengan hak akses tepat', None, '''Share > Invite
- Developer       : can view (otomatis bisa Dev Mode jika punya kursi Dev)
- Desainer tim    : can edit
- Klien           : can view, kirim tautan ke halaman "Desain UI"
- Publik/portofolio: Anyone with the link > can view''', 'text')],
  ('Produk dalam keluarga Figma', ['Produk', 'Dipakai untuk'], [
      ['Figma Design', 'Mendesain layar, komponen, prototipe'],
      ['FigJam', 'Brainstorming, user flow, diagram'],
      ['Dev Mode', 'Developer membaca ukuran, CSS, dan aset'],
      ['Figma Slides', 'Presentasi desain'],
      ['Figma Make', 'Prototipe fungsional dari prompt'],
      ['Figma Sites', 'Menerbitkan desain menjadi situs web']]),
  nodes=['Figma', 'Interface']),

P('Frame, shape, teks, dan layer',
  ['**Frame** adalah wadah utama: satu layar aplikasi, satu kartu, atau satu tombol. Frame bisa bersarang di dalam frame lain, memotong isi yang keluar (*clip content*), dan punya isian, sudut membulat, serta auto layout. **Group** hanya mengelompokkan objek tanpa sifat tersebut.',
   'Setiap objek muncul sebagai **layer** di panel kiri, tersusun seperti pohon. Urutan layer menentukan mana yang berada di atas. Beri nama layer yang bermakna agar developer dan rekan desainer mudah menemukan elemen.'],
  '''Pohon layer kartu produk
▾ # Kartu Produk           (frame, radius 16, isi putih)
    ▣ Foto                  (persegi 328×180, isi gambar)
    ▾ # Info                (frame)
        T Nama Produk       "Kopi Gayo 250g"
        T Harga             "Rp85.000"
    ▾ # Tombol Beli         (frame, radius 8, isi coklat)
        T Label             "Tambah ke keranjang"''', 'text',
  ('Frame adalah wadah layar dan komponen; layer tersusun bertingkat di panel kiri.',
   'Frame seperti kotak kardus yang bisa berisi kotak-kotak lebih kecil, sedangkan group hanya karet gelang yang mengikat beberapa barang.',
   'Developer membaca struktur frame untuk menerjemahkannya menjadi div, Row, atau Column di kode.'),
  ['Pakai frame, bukan group, untuk elemen yang punya latar atau padding.', 'Nama layer yang jelas memudahkan handoff.', 'Urutan layer menentukan tumpukan.'],
  [q('Perbedaan frame dan group?', ['Frame bisa punya isi, radius, clip, auto layout; group tidak', 'Tidak ada bedanya', 'Group bisa auto layout'], 0, 'Group hanya mengelompokkan objek.')],
  [('Frame', 'Wadah dengan ukuran sendiri, isian, radius, clip content, dan bisa auto layout.'),
   ('Group', 'Pengelompokan objek tanpa ukuran dan gaya sendiri.'),
   ('Clip content', 'Isi frame yang keluar batas disembunyikan.')],
  ('Merapikan layer warisan sebelum handoff', 'File dari freelancer berisi ratusan layer "Rectangle 12".',
   '''Sebelum                    Sesudah
Group 4                    # Kartu Produk
  Rectangle 12               ▣ Foto
  Text                       T Nama Produk
  Text                       T Harga
  Group 2                    # Tombol Beli
    Rectangle 3                T Label
    Text
Langkah: pilih semua > Ctrl/Cmd+Alt+G (frame selection) > ganti nama dengan Ctrl/Cmd+R''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Figma menyimpan desain sebagai pohon *node*: dokumen, halaman, frame, lalu objek di dalamnya. Posisi setiap anak dihitung relatif terhadap frame induknya, sehingga memindahkan frame ikut memindahkan seluruh isinya. Pohon inilah yang dibaca Dev Mode, plugin, dan API Figma, dan bentuknya sangat mirip pohon elemen HTML atau widget Flutter.',
   '# Praktik terbaik di industri',
   'Bungkus elemen yang punya latar atau padding dengan frame, beri nama layer sesuai fungsinya (`Tombol Beli`, bukan `Rectangle 3`), dan gunakan **Ctrl/Cmd+R** untuk mengganti nama berurutan. Hindari layer tersembunyi yang tidak terpakai; hapus atau pindahkan ke halaman Arsip agar file tetap ringan.',
   '# Kesalahan umum dan cara men-debug',
   'Teks menempel di luar kartu karena diletakkan di atas frame tetapi bukan di dalamnya; seret layer teks ke dalam frame di panel Layers. Objek "hilang" biasanya tertutup layer lain atau terpotong *clip content*; pilih dari panel Layers atau tahan Ctrl/Cmd saat mengeklik untuk memilih objek di dalam frame.',
   '# Catatan mentor',
   'Struktur layer yang rapi adalah tanda profesionalisme yang langsung terlihat saat file portofoliomu dibuka. Pertanyaan wawancara: **"Bagaimana kamu menyiapkan file agar mudah dipakai developer?"** Jawab: frame bernama sesuai layar, layer bernama sesuai fungsi, auto layout untuk tata letak, komponen untuk elemen berulang, dan styles atau variables untuk warna serta teks.'],
  [('Membuat kartu dari frame', None, '''1. F > gambar frame 360×240, ganti nama "Kartu Produk"
2. Panel kanan: Fill putih, Corner radius 16, Drop shadow y=4 blur=16 8%
3. R > persegi 328×140 di dalam frame, ganti nama "Foto"
4. T > "Kopi Gayo 250g" (16, Semi Bold) dan "Rp85.000" (14)
5. Centang Clip content agar foto mengikuti radius kartu''', 'text'),
   ('Memilih objek bersarang', None, '''Klik sekali        : memilih frame paling luar
Klik dua kali      : masuk satu tingkat ke dalam
Ctrl/Cmd + klik    : langsung memilih objek terdalam
Enter / Shift+Enter: turun / naik satu tingkat di pohon layer''', 'text'),
   ('Mengubah group menjadi frame', 'Agar bisa diberi padding dan auto layout.', '''Pilih group > klik kanan > Frame selection (Ctrl/Cmd+Alt+G)
atau pilih group > panel kanan > ubah tipe "Group" menjadi "Frame"''', 'text')],
  ('Jenis layer', ['Ikon', 'Jenis', 'Kegunaan'], [
      ['#', 'Frame', 'Layar, kartu, tombol'],
      ['▣', 'Rectangle / shape', 'Latar, foto, garis'],
      ['T', 'Text', 'Judul, label, isi'],
      ['◇', 'Component', 'Elemen yang dipakai ulang'],
      ['⬚', 'Group', 'Mengikat beberapa objek sementara']]),
  nodes=['Frame', 'Layer']),

P('Warna, gaya teks, dan styles',
  ['**Styles** menyimpan nilai visual yang dipakai berulang: warna, gaya teks, efek bayangan, dan grid. Saat satu style diubah, semua objek yang memakainya ikut berubah, sehingga warna merek tidak perlu diganti satu per satu.',
   'Gaya teks berisi font, ukuran, ketebalan, tinggi baris, dan jarak huruf. Buat skala yang konsisten, misalnya `Display 32`, `Judul 24`, `Subjudul 18`, `Isi 16`, `Keterangan 12`, dan periksa kontras warna teks terhadap latar sesuai **WCAG** (minimal 4.5:1 untuk teks biasa).'],
  '''Daftar style aplikasi kopi
Warna
  Brand/Primer      #6F4E37
  Brand/Sekunder    #C8A27A
  Teks/Utama        #1F1A17
  Teks/Redup        #6B625C
  Latar/Halaman     #FAF7F2
  Status/Berhasil   #2E7D32
Teks (font Plus Jakarta Sans)
  Judul/24          24 / 32, Bold
  Isi/16            16 / 24, Regular
  Keterangan/12     12 / 16, Medium''', 'text',
  ('Styles menyimpan warna dan gaya teks yang dipakai ulang agar desain konsisten.',
   'Styles seperti seragam sekolah: cukup ganti aturan seragam sekali, semua siswa otomatis memakai yang baru.',
   'Tim produk memakai styles agar puluhan layar memakai warna merek dan ukuran huruf yang persis sama.'),
  ['Buat style untuk setiap warna dan gaya teks yang berulang.', 'Beri nama bertingkat dengan garis miring.', 'Periksa kontras minimal 4.5:1.'],
  [q('Apa keuntungan utama styles?', ['Mengubah satu style memperbarui semua objek yang memakainya', 'File menjadi lebih kecil', 'Warna jadi lebih cerah'], 0, 'Styles adalah sumber tunggal nilai visual.')],
  [('Color style', 'Warna bernama yang bisa dipakai ulang.'),
   ('Text style', 'Gabungan font, ukuran, tinggi baris, dan jarak huruf.'),
   ('Kontras WCAG', 'Rasio terang teks dan latar; 4.5:1 untuk teks biasa, 3:1 untuk teks besar.')],
  ('Mengganti warna merek di 40 layar dalam 1 menit', 'Klien mengganti coklat menjadi hijau.',
   '''Tanpa style : cari dan ganti #6F4E37 di setiap layer, ada yang terlewat
Dengan style: Assets > Local styles > Brand/Primer > ganti #6F4E37 ke #2F6B4F
              semua tombol, ikon, dan teks yang memakai Brand/Primer langsung berubah''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Objek yang memakai style tidak menyimpan nilai warnanya sendiri, melainkan **referensi** ke style. Itulah sebabnya perubahan di satu tempat menyebar ke semua objek. Sejak ada **variables**, warna juga bisa disimpan sebagai variabel yang punya mode (terang dan gelap); styles tetap berguna untuk gabungan nilai seperti gaya teks dan bayangan.',
   '# Praktik terbaik di industri',
   'Beri nama bertingkat (`Brand/Primer`, `Teks/Redup`) agar style tersusun dalam folder. Pakai nama berdasarkan **peran**, bukan nama warna (`Teks/Utama`, bukan `Hitam`), karena di mode gelap teks utama justru terang. Batasi skala teks 6 sampai 8 gaya; terlalu banyak variasi membuat desain terlihat tidak rapi.',
   '# Kesalahan umum dan cara men-debug',
   'Warna yang mirip tetapi berbeda sedikit (`#6F4E37` dan `#6E4D36`) karena diambil dengan pipet dari tangkapan layar. Gunakan **Selection colors** di panel kanan saat memilih satu frame untuk melihat semua warna yang dipakai; warna tanpa nama style adalah tanda nilai lepas yang perlu dirapikan.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana kamu memastikan desain aksesibel dari sisi warna?"** Jawab: memeriksa kontras teks dan latar dengan standar WCAG memakai plugin seperti Stark atau fitur kontras bawaan, tidak mengandalkan warna saja untuk menyampaikan status, dan menyiapkan versi mode gelap dengan kontras yang tetap memenuhi standar.'],
  [('Membuat color style', None, '''1. Pilih persegi berwarna #6F4E37
2. Panel Fill > ikon empat titik (Style) > tombol +
3. Nama: Brand/Primer > Create style
4. Terapkan ke objek lain: pilih objek > Fill > pilih Brand/Primer''', 'text'),
   ('Membuat text style', None, '''1. Pilih teks judul (Plus Jakarta Sans Bold 24, line height 32)
2. Panel Typography > ikon empat titik > +
3. Nama: Judul/24 > Create style
4. Ulangi untuk Isi/16 dan Keterangan/12''', 'text'),
   ('Memeriksa kontras', 'Contoh hasil pemeriksaan.', '''Teks/Utama #1F1A17 di Latar #FAF7F2  → 16.2:1  ✓ AA dan AAA
Teks/Redup #6B625C di Latar #FAF7F2  →  5.6:1  ✓ AA
Brand/Sekunder #C8A27A di putih      →  2.2:1  ✗ jangan untuk teks''', 'text')],
  ('Skala tipografi yang umum', ['Style', 'Ukuran / tinggi baris', 'Dipakai untuk'], [
      ['Display', '32 / 40', 'Judul halaman besar'],
      ['Judul', '24 / 32', 'Judul layar'],
      ['Subjudul', '18 / 26', 'Judul bagian'],
      ['Isi', '16 / 24', 'Paragraf, isi kartu'],
      ['Keterangan', '12 / 16', 'Label kecil, metadata']]),
  nodes=['Styles', 'Typography', 'Color']),

P('Gambar, ikon, dan ekspor aset',
  ['Gambar di Figma dipasang sebagai **isian** (fill) pada shape atau frame, dengan mode *Fill*, *Fit*, *Crop*, atau *Tile*. Ikon sebaiknya berupa **vektor** (dari set seperti Material Symbols, Lucide, atau Phosphor) agar tetap tajam di ukuran apa pun dan warnanya bisa diubah.',
   'Aset diekspor lewat panel **Export**: PNG atau JPG untuk foto, **SVG** untuk ikon dan ilustrasi vektor, PDF untuk dokumen cetak, dan skala `1x`, `2x`, `3x` untuk layar beresolusi tinggi.'],
  '''Pengaturan ekspor
Ikon keranjang (24×24)  → SVG                    → ic_keranjang.svg
Logo                    → SVG + PNG 2x           → logo.svg, logo@2x.png
Foto produk (328×180)   → JPG 2x, kualitas 80    → kopi-gayo@2x.jpg
Ikon aplikasi Android   → PNG 1x, 2x, 3x, 4x     → mipmap-mdpi ... xxxhdpi''', 'text',
  ('Gambar dipasang sebagai fill, ikon memakai vektor, dan aset diekspor dengan format serta skala yang tepat.',
   'Vektor seperti resep kue yang bisa dibuat ukuran berapa pun, sedangkan PNG seperti foto kue yang pecah jika diperbesar.',
   'Developer meminta ikon SVG dan gambar 2x/3x agar aplikasi tetap tajam di ponsel kelas atas.'),
  ['Foto: JPG/WebP; ikon: SVG.', 'Ekspor 2x dan 3x untuk layar padat piksel.', 'Beri nama berkas huruf kecil dengan tanda hubung.'],
  [q('Format terbaik untuk ikon?', ['SVG', 'JPG', 'GIF'], 0, 'SVG adalah vektor, tajam di semua ukuran.')],
  [('Fill gambar', 'Gambar sebagai isian shape dengan mode Fill, Fit, Crop, atau Tile.'),
   ('Vektor', 'Bentuk yang disusun dari titik dan kurva matematis, tajam di ukuran apa pun.'),
   ('Skala ekspor', 'Kelipatan ukuran (1x, 2x, 3x) untuk layar beresolusi berbeda.')],
  ('Menyiapkan paket aset untuk developer', 'Semua aset diberi pengaturan ekspor di file, bukan dikirim lewat chat.',
   '''aset/
  ikon/      ic_home.svg  ic_keranjang.svg  ic_profil.svg
  gambar/    banner-promo@2x.webp  banner-promo@3x.webp
  logo/      logo.svg  logo-putih.svg
Developer cukup membuka Dev Mode > pilih layer > Download''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Figma menyimpan gambar yang diunggah sekali dan mereferensikannya di setiap fill, jadi menduplikasi kartu tidak menggandakan ukuran file. Saat ekspor, Figma merender ulang layer pada skala yang diminta; vektor dirender tajam di skala berapa pun, sedangkan gambar raster tidak bisa melebihi resolusi aslinya.',
   '# Praktik terbaik di industri',
   'Pasang pengaturan ekspor langsung di layer agar developer bisa mengunduh sendiri dari Dev Mode. Gunakan satu set ikon dengan gaya garis dan ukuran yang sama (biasanya grid 24 px). Kompres foto sebelum diunggah dan gunakan format modern seperti WebP atau AVIF di produk akhir untuk mempercepat situs.',
   '# Kesalahan umum dan cara men-debug',
   'Ikon terlihat buram karena diekspor sebagai PNG 1x; ekspor sebagai SVG. Garis ikon menebal atau menipis saat diubah ukurannya; atur **Scale** (K) agar ketebalan ikut berskala, atau sebaliknya. SVG berisi gambar raster tersembunyi membuat berkas besar; pastikan ikon murni vektor.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Kapan memakai SVG, PNG, dan JPG?"** Jawab: SVG untuk ikon, logo, dan ilustrasi vektor; PNG untuk gambar yang butuh transparansi atau detail tajam; JPG atau WebP untuk foto karena ukurannya jauh lebih kecil.'],
  [('Memasang foto dengan crop', None, '''1. Seret foto dari folder ke dalam persegi "Foto"
2. Panel Fill > klik thumbnail gambar > mode Crop
3. Geser dan perbesar sampai produk berada di tengah
4. Atur Corner radius 12 agar sudut foto membulat''', 'text'),
   ('Memasang ikon dari plugin', None, '''1. Actions (Ctrl/Cmd+K) > ketik "Iconify" atau "Material Symbols"
2. Cari "shopping cart", klik untuk memasukkan ke kanvas
3. Ubah ukuran 24×24, warna Teks/Utama
4. Ganti nama layer menjadi ic_keranjang''', 'text'),
   ('Mengekspor dalam beberapa skala', None, '''Pilih layer > panel Export > +
  1x  PNG  akhiran ""
  2x  PNG  akhiran "@2x"
  3x  PNG  akhiran "@3x"
Klik "Export ..." > tiga berkas terunduh sekaligus''', 'text')],
  ('Memilih format ekspor', ['Format', 'Cocok untuk', 'Catatan'], [
      ['SVG', 'Ikon, logo, ilustrasi', 'Vektor, bisa diwarnai lewat kode'],
      ['PNG', 'Gambar dengan transparansi', 'Ekspor 2x/3x'],
      ['JPG / WebP', 'Foto', 'Ukuran kecil'],
      ['PDF', 'Dokumen cetak, presentasi', 'Vektor tetap tajam']]),
  nodes=['Images', 'Icons', 'Export']),
]),

M('Layout dan komponen', 'Menengah',
  'Auto layout dan grid, constraints dan layout responsif, komponen, varian, properti, serta variables dan mode.',
  ['Auto Layout', 'Constraints', 'Components', 'Variants', 'Variables'], [
P('Auto layout',
  ['**Auto layout** membuat frame menyusun isinya secara otomatis: berjajar ke kanan (horizontal), ke bawah (vertical), atau dalam **grid**. Kamu mengatur jarak antar elemen (*gap*), jarak ke tepi (*padding*), dan perataan, lalu frame membesar atau mengecil sendiri saat isinya berubah.',
   'Setiap elemen di dalamnya punya aturan ukuran: **Fixed** (tetap), **Hug** (selebar isinya), atau **Fill** (mengisi sisa ruang). Konsep ini sama dengan Flexbox dan Grid di CSS, serta Row dan Column di Flutter atau Compose.'],
  '''Tombol dengan auto layout
# Tombol Beli          auto layout horizontal
  padding 12 / 20      gap 8      rata tengah
  lebar: Hug           tinggi: Hug
    ◇ ic_keranjang     24×24 Fixed
    T Label            "Tambah ke keranjang"
Ubah label menjadi "Beli" → tombol menyusut otomatis''', 'text',
  ('Auto layout menyusun isi frame otomatis dengan gap dan padding, seperti Flexbox.',
   'Auto layout seperti rak buku yang menyesuaikan sendiri: tambah buku, raknya memanjang; ambil buku, raknya merapat.',
   'Dengan auto layout, developer bisa membaca gap dan padding persis lalu menulisnya sebagai Flexbox atau Row/Column.'),
  ['Shift+A menambahkan auto layout.', 'Hug, Fill, Fixed menentukan ukuran.', 'Gap dan padding menggantikan geser manual.'],
  [q('Aturan ukuran agar elemen mengisi sisa ruang?', ['Fill', 'Hug', 'Fixed'], 0, 'Fill sama dengan flex: 1 di CSS.'),
   q('Padanan auto layout di CSS?', ['Flexbox dan Grid', 'float', 'position: absolute'], 0, 'Auto layout memetakan ke display: flex atau grid.')],
  [('Hug contents', 'Ukuran frame mengikuti isinya.'),
   ('Fill container', 'Elemen mengisi sisa ruang di frame induk.'),
   ('Gap', 'Jarak tetap di antara elemen dalam auto layout.')],
  ('Daftar produk yang tidak rusak saat data berubah', 'Nama produk panjang tidak lagi menabrak harga.',
   '''# Baris Produk       horizontal, padding 16, gap 12, lebar Fill
  ▣ Foto            56×56 Fixed
  # Info            vertical, gap 4, lebar Fill
     T Nama         "Kopi Arabika Gayo Wine Process 250g" (wrap)
     T Harga        "Rp125.000"
  ◇ ic_tambah       24×24 Fixed
CSS yang setara: display:flex; padding:16px; gap:12px; .info{flex:1}''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Setiap kali isi berubah, Figma menghitung ulang ukuran frame dari dalam ke luar: anak berukuran Hug atau Fixed dihitung lebih dulu, lalu sisa ruang dibagi untuk anak berukuran Fill. Algoritma ini sangat mirip dengan cara browser menghitung Flexbox, sehingga nilai di Figma bisa diterjemahkan langsung menjadi `display: flex`, `gap`, dan `padding`.',
   '# Praktik terbaik di industri',
   'Pakai auto layout untuk hampir semua komponen dan layar; desain tanpa auto layout akan rusak saat teks diterjemahkan atau datanya lebih panjang. Gunakan nilai kelipatan 4 atau 8 untuk gap dan padding (grid 8 poin). Sarangkan auto layout bertingkat: layar vertikal berisi bagian-bagian, setiap bagian berisi baris horizontal.',
   '# Kesalahan umum dan cara men-debug',
   'Elemen tidak mau melebar karena masih Fixed; ubah menjadi Fill. Frame membesar tak terkendali karena anak berukuran Fill di dalam induk yang Hug; tentukan salah satunya Fixed atau Fill dari induk yang lebih luar. Untuk menempatkan lencana di pojok kartu tanpa ikut tersusun, aktifkan **Ignore auto layout** (absolute position) pada lencana itu.',
   '# Catatan mentor',
   'Auto layout adalah keterampilan Figma yang paling sering diuji dalam tes desain. Pertanyaan wawancara: **"Jelaskan beda Hug, Fill, dan Fixed."** Jawab: Hug membuat ukuran mengikuti isi, Fill mengisi sisa ruang induk, dan Fixed menjaga ukuran tetap; kombinasinya menentukan bagaimana komponen bereaksi saat konten atau layar berubah.'],
  [('Membuat tombol dengan auto layout', None, '''1. T > ketik "Tambah ke keranjang"
2. Tambahkan ikon 24×24 di kirinya, pilih keduanya
3. Shift+A → auto layout horizontal
4. Padding 12 atas-bawah, 20 kiri-kanan; gap 8; rata tengah
5. Fill Brand/Primer, radius 8, teks putih''', 'text'),
   ('Mengubah susunan menjadi grid', 'Grid tersedia di auto layout untuk galeri produk.', '''Pilih frame "Galeri" > Auto layout > pilih ikon Grid
Kolom 2, baris otomatis, gap kolom 12, gap baris 16
Setiap kartu: lebar Fill → kartu membagi lebar sama rata''', 'text'),
   ('Terjemahannya di CSS', 'Nilai ini dibaca developer di Dev Mode.', '''.tombol-beli {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 8px;
}
.galeri {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px 12px;
}''', 'css')],
  ('Pengaturan auto layout', ['Pengaturan', 'Figma', 'CSS'], [
      ['Arah', 'Horizontal / Vertical / Grid', '`flex-direction` / `display: grid`'],
      ['Jarak antar elemen', 'Gap', '`gap`'],
      ['Jarak ke tepi', 'Padding', '`padding`'],
      ['Mengisi ruang', 'Fill container', '`flex: 1`'],
      ['Ikut isi', 'Hug contents', '`width: fit-content`']]),
  nodes=['Auto Layout', 'Grid']),

P('Constraints dan layout responsif',
  ['**Constraints** mengatur bagaimana elemen bereaksi saat frame induk diubah ukurannya: menempel ke kiri, kanan, atas, bawah, tengah, atau melebar mengikuti (*Left & Right*, *Scale*). Constraints berlaku untuk elemen di frame tanpa auto layout atau elemen yang diberi *absolute position*.',
   '**Layout grid** (kolom, baris, atau grid kotak) membantu menyelaraskan elemen. Pola umum: 4 kolom untuk ponsel, 8 untuk tablet, dan 12 kolom untuk desktop, dengan margin dan gutter yang konsisten.'],
  '''Header aplikasi saat lebar layar berubah
Elemen          Constraint horizontal
Logo            Left
Ikon notifikasi Right
Judul           Center
Garis bawah     Left & Right (ikut melebar)
Layar 375 → 430 px: logo tetap kiri, ikon tetap kanan, garis memanjang''', 'text',
  ('Constraints menentukan perilaku elemen saat frame berubah ukuran; layout grid menyelaraskan kolom.',
   'Constraints seperti tali pengikat tenda: bagian yang diikat ke tiang kiri tetap di kiri walau tendanya diperlebar.',
   'Desainer menguji desain di beberapa ukuran ponsel agar tidak ada elemen yang tumpang tindih di layar kecil.'),
  ['Constraints untuk elemen tanpa auto layout.', 'Grid 4/8/12 kolom untuk ponsel/tablet/desktop.', 'Uji dengan menarik tepi frame.'],
  [q('Constraint agar garis ikut melebar dengan frame?', ['Left & Right', 'Left', 'Center'], 0, 'Left & Right menjaga jarak ke kedua tepi.')],
  [('Constraints', 'Aturan posisi elemen terhadap tepi frame induk saat diubah ukurannya.'),
   ('Layout grid', 'Panduan kolom atau baris untuk menyelaraskan elemen.'),
   ('Gutter', 'Jarak antar kolom di layout grid.')],
  ('Satu desain untuk tiga ukuran layar', 'Kartu promo diuji di ponsel kecil, ponsel besar, dan tablet.',
   '''Frame       Lebar   Grid                    Kartu promo
Ponsel S    360     4 kolom, margin 16      lebar Fill, 1 per baris
Ponsel L    430     4 kolom, margin 16      lebar Fill, 1 per baris
Tablet      834     8 kolom, margin 32      grid 2 kolom''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Saat ukuran frame induk berubah, Figma menghitung ulang posisi setiap anak berdasarkan constraint-nya: *Left* menjaga jarak ke tepi kiri, *Right* ke tepi kanan, *Left & Right* menjaga keduanya sehingga lebar berubah, dan *Scale* mengubah posisi dan ukuran secara proporsional. Di dalam auto layout, peran ini diambil alih oleh pengaturan Hug, Fill, dan Fixed.',
   '# Praktik terbaik di industri',
   'Desain dimulai dari ukuran ponsel paling umum (sekitar 360 sampai 393 px lebarnya untuk Android dan iPhone), lalu diuji ke ukuran lain. Gunakan auto layout sebagai alat utama dan constraints untuk elemen yang mengambang seperti tombol aksi atau lencana. Dokumentasikan perilaku responsif di catatan untuk developer, misalnya "kartu menjadi 2 kolom di atas 600 px".',
   '# Kesalahan umum dan cara men-debug',
   'Elemen bergeser aneh saat frame diubah ukurannya karena constraint masih bawaan (*Left, Top*). Grid tidak muncul karena tersembunyi; tekan Ctrl+Shift+4 (Windows) atau Ctrl+G (Mac) untuk menampilkan layout grid. Tarik tepi frame sambil menahan Ctrl/Cmd untuk mengubah ukuran tanpa menerapkan constraint jika hanya ingin merapikan.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana kamu memastikan desain bekerja di berbagai ukuran layar?"** Jawab: memakai auto layout dan constraints sejak awal, menguji di beberapa ukuran perangkat, menetapkan grid dan breakpoint, serta menuliskan perilaku responsif di catatan handoff.'],
  [('Memasang layout grid ponsel', None, '''Pilih frame 375 > panel Layout grid > +
Columns: 4, Type: Stretch, Margin 16, Gutter 16
Tambahkan juga Rows atau Grid 8 px untuk ritme vertikal''', 'text'),
   ('Mengatur constraints header', None, '''Logo          : Horizontal Left,   Vertical Top
Ikon lonceng  : Horizontal Right,  Vertical Top
Judul         : Horizontal Center, Vertical Top
Tarik tepi kanan frame dari 375 ke 430 dan amati hasilnya''', 'text'),
   ('Catatan perilaku responsif untuk developer', None, '''Bagian Promo
- < 600 px  : kartu 1 kolom, lebar penuh dikurangi margin 16
- 600-1023  : grid 2 kolom, gap 16
- >= 1024   : grid 3 kolom, lebar maksimum konten 1200 px, rata tengah''', 'text')],
  ('Grid yang umum dipakai', ['Perangkat', 'Kolom', 'Margin', 'Gutter'], [
      ['Ponsel', '4', '16', '16'],
      ['Tablet', '8', '32', '24'],
      ['Desktop', '12', '80 atau auto', '24']]),
  nodes=['Constraints', 'Layout Grid', 'Responsive']),

P('Komponen, instance, varian, dan properti',
  ['**Komponen** (*main component*) adalah elemen induk yang bisa dipakai berulang; salinannya disebut **instance**. Mengubah komponen induk memperbarui semua instance, sementara setiap instance tetap bisa diganti teks atau ikonnya (*override*).',
   '**Varian** mengelompokkan versi komponen dalam satu set, misalnya tombol dengan `Jenis=Primer|Sekunder` dan `Status=Normal|Ditekan|Nonaktif`. **Properti komponen** (teks, boolean, instance swap) membuat pengguna komponen bisa mengubah label, menampilkan ikon, atau menukar ikon langsung dari panel kanan.'],
  '''Set komponen "Tombol"
Properti varian : Jenis = Primer | Sekunder | Teks
                  Ukuran = Besar | Kecil
                  Status = Normal | Ditekan | Nonaktif
Properti lain   : Label (teks)        "Beli sekarang"
                  Ikon kiri (boolean) true / false
                  Ikon (instance swap) ic_keranjang
Total varian    : 3 × 2 × 3 = 18''', 'text',
  ('Komponen adalah elemen induk yang dipakai ulang; varian dan properti membuat satu komponen fleksibel.',
   'Komponen seperti cetakan kue: semua kue (instance) mengikuti cetakannya, tetapi topingnya boleh berbeda.',
   'Design system perusahaan berisi ratusan komponen yang dipakai seluruh tim agar aplikasi terlihat seragam.'),
  ['Ctrl/Cmd+Alt+K membuat komponen.', 'Varian untuk versi, properti untuk isi yang bisa diubah.', 'Override di instance, jangan detach.'],
  [q('Apa itu instance?', ['Salinan komponen yang ikut berubah saat komponen induk diubah', 'Komponen baru yang terpisah', 'Gambar hasil ekspor'], 0, 'Instance tetap terhubung ke komponen induk.'),
   q('Properti untuk menampilkan atau menyembunyikan ikon?', ['Boolean', 'Variant', 'Text'], 0, 'Boolean mengatur tampil/tidaknya layer.')],
  [('Main component', 'Komponen induk yang menjadi sumber semua instance.'),
   ('Override', 'Perubahan pada instance (teks, warna, ikon) yang tidak memutus hubungan dengan induk.'),
   ('Detach instance', 'Memutus instance dari induknya; hindari karena pembaruan tidak lagi ikut.')],
  ('Mengurangi 18 varian menjadi lebih sedikit', 'Ikon cukup jadi properti, bukan varian tersendiri.',
   '''Sebelum: Jenis(3) × Ukuran(2) × Status(3) × Ikon(2: ada/tidak) = 36 varian
Sesudah: Ikon dijadikan properti boolean + instance swap
         Jenis(3) × Ukuran(2) × Status(3)                     = 18 varian
         lebih mudah dirawat, perilaku sama''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Instance menyimpan referensi ke komponen induk ditambah daftar *override* (misalnya teks label yang diganti). Saat induk berubah, Figma menerapkan perubahan itu ke setiap instance, kecuali pada properti yang sudah di-override. Varian sebenarnya adalah beberapa komponen yang dikelompokkan dalam satu **component set** dengan nama berpola `Properti=Nilai`.',
   '# Praktik terbaik di industri',
   'Nama properti dan nilainya sebaiknya sama dengan nama prop di kode (`variant="primary"`, `size="sm"`) agar desainer dan developer berbicara bahasa yang sama; hubungkan keduanya dengan **Code Connect** jika timnya memakai. Pakai properti boolean dan instance swap untuk ikon dan elemen opsional, sehingga jumlah varian tidak meledak. Simpan komponen di halaman khusus dan beri deskripsi pemakaian.',
   '# Kesalahan umum dan cara men-debug',
   '*Detach instance* untuk sedikit perubahan memutus hubungan dengan induk, sehingga perbaikan berikutnya tidak ikut. Jika override hilang setelah induk diubah, biasanya karena struktur layer induk berubah (layer diganti nama atau dihapus); jaga nama layer di induk tetap stabil.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana kamu merancang komponen tombol untuk design system?"** Jawab: menentukan varian berdasarkan jenis, ukuran, dan status (normal, hover, ditekan, fokus, nonaktif), menjadikan label dan ikon sebagai properti, memakai auto layout dan variables, serta menyelaraskan nama properti dengan komponen di kode.'],
  [('Membuat komponen dan varian', None, '''1. Pilih tombol yang sudah memakai auto layout
2. Ctrl/Cmd+Alt+K → menjadi komponen "Tombol"
3. Panel kanan > Add variant (+) → muncul set komponen
4. Ganti nama properti: Jenis = Primer, tambah varian Sekunder
5. Tambah properti Status: Normal, Ditekan, Nonaktif''', 'text'),
   ('Menambah properti teks, boolean, dan instance swap', None, '''Pilih teks label di komponen induk > panel kanan > ikon properti > Create property "Label"
Pilih layer ikon > Layer > ikon properti > Boolean "Ikon kiri"
Pilih ikon > Create instance swap property "Ikon", nilai awal ic_keranjang''', 'text'),
   ('Nama properti selaras dengan kode', 'Developer membaca properti ini di Dev Mode.', '''Figma                         React
Jenis = Primer                <Tombol jenis="primer"
Ukuran = Kecil                        ukuran="kecil"
Label = "Beli sekarang"               label="Beli sekarang"
Ikon kiri = true                      ikonKiri={<IcKeranjang />} />''', 'text')],
  ('Jenis properti komponen', ['Properti', 'Mengatur', 'Contoh'], [
      ['Variant', 'Versi komponen', '`Status=Ditekan`'],
      ['Text', 'Isi teks', 'Label tombol'],
      ['Boolean', 'Tampil/sembunyi layer', 'Ikon kiri'],
      ['Instance swap', 'Menukar komponen di dalamnya', 'Ikon keranjang ↔ hati'],
      ['Slot', 'Area isi bebas di dalam komponen', 'Isi kartu']]),
  nodes=['Components', 'Variants', 'Component Properties']),

P('Variables dan mode',
  ['**Variables** menyimpan nilai yang bisa dipakai ulang dan diganti per **mode**: warna, angka (jarak, radius), teks, dan boolean. Satu variabel `teks/utama` bisa bernilai hitam di mode *Terang* dan putih di mode *Gelap*; mengganti mode frame langsung mengubah seluruh tampilan.',
   'Variables disusun bertingkat: **primitif** (`coklat/600 = #6F4E37`) dan **semantik** yang mereferensikannya (`aksi/primer → coklat/600`). Struktur ini adalah dasar **design token** yang juga dipakai developer di kode.'],
  '''Koleksi "Warna"           Mode Terang     Mode Gelap
primitif/coklat/600        #6F4E37         #6F4E37
primitif/krem/50           #FAF7F2         #FAF7F2
latar/halaman              → krem/50       #1A1613
teks/utama                 #1F1A17         #F2ECE6
aksi/primer                → coklat/600    #C8A27A
Koleksi "Jarak"            Mode Ponsel     Mode Tablet
jarak/halaman              16              32''', 'text',
  ('Variables menyimpan nilai bernama yang bisa berganti per mode, misalnya terang dan gelap.',
   'Variables seperti saklar lampu ruangan: satu saklar mengganti suasana seluruh ruangan dari siang ke malam.',
   'Aplikasi dengan mode gelap dan beberapa merek (white label) memakai variables agar satu desain melayani semua versi.'),
  ['Primitif untuk nilai mentah, semantik untuk peran.', 'Mode untuk terang/gelap atau ukuran perangkat.', 'Variables bisa diekspor menjadi design token.'],
  [q('Apa fungsi mode pada variables?', ['Memberi nilai berbeda untuk konteks berbeda seperti terang dan gelap', 'Mengunci layer', 'Mengekspor gambar'], 0, 'Satu variabel, beberapa nilai per mode.')],
  [('Variable', 'Nilai bernama (warna, angka, teks, boolean) yang dipakai ulang.'),
   ('Mode', 'Kumpulan nilai alternatif dalam satu koleksi, misalnya Terang/Gelap.'),
   ('Alias', 'Variabel yang menunjuk ke variabel lain, dasar token semantik.')],
  ('Mode gelap dalam satu klik', 'Semua layar memakai token semantik, bukan warna mentah.',
   '''Frame "Beranda" > panel kanan > Layer > ikon mode > Warna: Gelap
latar/halaman  #FAF7F2 → #1A1613
teks/utama     #1F1A17 → #F2ECE6
aksi/primer    #6F4E37 → #C8A27A
Tidak ada satu layer pun yang diubah manual''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Layer yang memakai variabel menyimpan referensi ke variabel, dan variabel menyimpan satu nilai untuk setiap mode di koleksinya. Saat frame diberi mode tertentu, Figma menyelesaikan rantai referensi (semantik ke primitif) dengan nilai mode itu. Variabel angka juga bisa dipakai untuk gap, padding, radius, dan ukuran, sehingga jarak ikut berubah per mode perangkat.',
   '# Praktik terbaik di industri',
   'Pisahkan koleksi primitif (palet lengkap, disembunyikan dari pemakaian langsung) dan koleksi semantik (yang dipakai desainer). Beri nama berdasarkan peran: `latar/kartu`, `teks/redup`, `garis/fokus`. Ekspor variables menjadi token JSON atau CSS custom properties lewat plugin atau REST API agar desain dan kode memakai sumber nilai yang sama.',
   '# Kesalahan umum dan cara men-debug',
   'Memakai variabel primitif langsung di layar, sehingga mode gelap tidak berubah karena primitif sengaja sama di kedua mode. Lupa memberi nilai mode gelap pada variabel baru, sehingga muncul warna aneh. Gunakan **Selection colors** untuk menemukan layer yang masih memakai warna mentah tanpa variabel.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Apa bedanya token primitif dan semantik?"** Jawab: primitif berisi nilai mentah seperti `coklat/600 = #6F4E37`, sedangkan semantik menamai peran seperti `aksi/primer` yang menunjuk ke primitif; tema dan mode gelap cukup mengganti ke mana token semantik menunjuk.'],
  [('Membuat koleksi dan mode', None, '''1. Klik kanvas kosong > panel kanan > Local variables > Open variables
2. Create collection "Warna" > ganti nama mode pertama "Terang"
3. + Add mode → "Gelap"
4. Create variable > Color: teks/utama, isi nilai Terang dan Gelap''', 'text'),
   ('Membuat alias semantik', None, '''Variabel aksi/primer > nilai Terang > klik > pilih tab Libraries/Variables
> pilih primitif/coklat/600 (bukan mengetik kode warna)
Hasil: aksi/primer menampilkan ikon tautan → coklat/600''', 'text'),
   ('Ekspor ke CSS custom properties', 'Contoh hasil ekspor token untuk developer.', ''':root {
  --latar-halaman: #FAF7F2;
  --teks-utama: #1F1A17;
  --aksi-primer: #6F4E37;
  --jarak-halaman: 16px;
}
[data-tema="gelap"] {
  --latar-halaman: #1A1613;
  --teks-utama: #F2ECE6;
  --aksi-primer: #C8A27A;
}''', 'css')],
  ('Tipe variables', ['Tipe', 'Contoh', 'Dipakai di'], [
      ['Color', '`teks/utama`', 'Fill, stroke, teks'],
      ['Number', '`jarak/halaman = 16`', 'Gap, padding, radius, ukuran'],
      ['String', '`label/beli = "Beli"`', 'Teks multi-bahasa'],
      ['Boolean', '`tampil/promo = true`', 'Menampilkan layer']]),
  nodes=['Variables', 'Design Tokens', 'Modes']),
]),

M('Prototipe dan kolaborasi', 'Lanjutan',
  'Prototipe interaktif dan Figma Motion, kolaborasi dan branching, Dev Mode dan handoff, serta design system dan library.',
  ['Prototyping', 'Collaboration', 'Dev Mode', 'Design System'], [
P('Prototipe interaktif dan animasi',
  ['Tab **Prototype** menghubungkan frame dengan **interaksi**: pemicu (*On tap*, *While hovering*, *After delay*), aksi (*Navigate to*, *Open overlay*, *Scroll to*, *Back*), dan animasi transisi. **Smart animate** menganimasikan layer bernama sama di dua frame, misalnya kartu yang membesar menjadi halaman detail.',
   'Prototipe lanjutan memakai **variables** dan **kondisi** (misalnya menambah jumlah keranjang lalu menampilkan angka di ikon), dan **Figma Motion** (diumumkan di Config 2026) menambahkan timeline dengan keyframe untuk animasi yang lebih kaya, yang bisa dibaca developer di Dev Mode sebagai CSS, JSON, atau React.'],
  '''Alur prototipe pembelian
Beranda      --On tap kartu Kopi Gayo--> Detail Produk  (Smart animate, 300 ms, ease out)
Detail       --On tap Tambah-->           set jumlah_keranjang = jumlah_keranjang + 1
                                          Open overlay "Toast Berhasil" (After delay 2000 ms: Close)
Detail       --On tap ikon keranjang-->   Keranjang (Slide in dari kanan)
Keranjang    --On tap kembali-->          Back''', 'text',
  ('Prototipe menghubungkan layar dengan interaksi agar desain bisa dicoba seperti aplikasi sungguhan.',
   'Prototipe seperti gladi resik pertunjukan: semua alur dicoba sebelum panggung sungguhan dibangun.',
   'Tim riset menguji prototipe ke pengguna untuk menemukan masalah sebelum developer menulis kode.'),
  ['Pemicu, aksi, dan animasi membentuk satu interaksi.', 'Smart animate butuh nama layer yang sama.', 'Variables membuat prototipe punya state.'],
  [q('Syarat smart animate berjalan mulus?', ['Layer di kedua frame bernama sama', 'Frame berwarna sama', 'Memakai plugin'], 0, 'Figma mencocokkan layer berdasarkan nama.')],
  [('Trigger', 'Peristiwa yang memulai interaksi: tap, hover, drag, delay, tombol keyboard.'),
   ('Overlay', 'Frame yang muncul di atas layar saat ini, misalnya modal atau toast.'),
   ('Smart animate', 'Transisi yang menganimasikan perubahan layer bernama sama antar frame.')],
  ('Prototipe untuk usability test lima pengguna', 'Hanya alur yang diuji yang dibuat interaktif.',
   '''Tugas uji: "Beli Kopi Gayo 2 bungkus dan bayar dengan e-wallet"
Frame interaktif: Beranda → Detail → Keranjang → Checkout → Berhasil
Titik awal (flow starting point): "Uji Pembelian"
Bagikan: Present > Share prototype > link untuk peserta''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Setiap interaksi disimpan sebagai aturan pada layer sumber: saat pemicu terjadi, jalankan aksi menuju frame tujuan dengan animasi tertentu. Smart animate membandingkan pohon layer dua frame, mencocokkan layer bernama sama, lalu menginterpolasi posisi, ukuran, rotasi, warna, dan opasitasnya. Variables di prototipe menyimpan *state* selama sesi uji, sehingga keranjang bisa "mengingat" jumlah barang.',
   '# Praktik terbaik di industri',
   'Buat **flow starting point** terpisah untuk setiap skenario uji, gunakan durasi animasi 200 sampai 400 ms dengan easing *ease out* untuk elemen yang masuk, dan prototipekan hanya alur yang perlu diuji. Gunakan perangkat asli lewat aplikasi Figma di ponsel untuk merasakan ukuran sentuh dan scroll yang sebenarnya.',
   '# Kesalahan umum dan cara men-debug',
   'Smart animate melompat tanpa animasi karena nama layer berbeda di dua frame; samakan nama. Konten tidak bisa di-scroll karena frame tidak diatur *Overflow scrolling* dan isinya tidak melebihi tinggi frame. Overlay muncul di posisi salah; atur posisi overlay (tengah, bawah, manual) di pengaturan interaksi.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Kenapa membuat prototipe sebelum development?"** Jawab: prototipe jauh lebih murah diubah daripada kode, memungkinkan usability test lebih awal, membantu pemangku kepentingan merasakan alurnya, dan menjadi referensi animasi yang jelas bagi developer.'],
  [('Menghubungkan dua layar', None, '''1. Tab Prototype > pilih kartu "Kopi Gayo" di Beranda
2. Seret titik biru ke frame "Detail Produk"
3. Trigger: On tap · Action: Navigate to · Animation: Smart animate · 300 ms · Ease out
4. Tekan Shift+Space (Present) untuk mencoba''', 'text'),
   ('Keranjang dengan variables', None, '''Variabel number jumlah_keranjang = 0
Tombol "Tambah" > interaction On tap > Set variable
  jumlah_keranjang = jumlah_keranjang + 1
Teks lencana di ikon keranjang > Apply variable jumlah_keranjang
Kondisi: if jumlah_keranjang > 0 → tampilkan lencana''', 'text'),
   ('Membaca animasi di Dev Mode', 'Developer menyalin nilai transisi alih-alih menebak.', '''.detail-masuk {
  transition: transform 300ms cubic-bezier(0, 0, 0.2, 1),
              opacity 300ms cubic-bezier(0, 0, 0.2, 1);
}''', 'css')],
  ('Animasi transisi', ['Animasi', 'Kapan dipakai'], [
      ['Instant', 'Pergantian tab'],
      ['Dissolve', 'Pergantian konten lembut'],
      ['Move in / Slide in', 'Halaman baru dari samping, sheet dari bawah'],
      ['Smart animate', 'Elemen berubah bentuk antar layar'],
      ['Figma Motion (timeline)', 'Animasi berlapis dengan keyframe']]),
  nodes=['Prototyping', 'Smart Animate', 'Motion']),

P('Kolaborasi: komentar, versi, dan branching',
  ['Figma dibuat untuk bekerja bersama: **komentar** (C) bisa ditempel di titik tertentu dan menyebut rekan dengan `@nama`, **version history** menyimpan riwayat yang bisa diberi nama, dan **observation mode** membuatmu mengikuti layar presenter saat rapat.',
   'Pada paket Organization dan Enterprise, **branching** membuat salinan file untuk eksplorasi besar; setelah ditinjau, perubahan digabung kembali ke file utama (*merge*), mirip alur branch dan pull request di Git.'],
  '''Alur review desain mingguan
Senin  : desainer membuat branch "Redesign checkout" dari file utama
Selasa : eksplorasi 3 alternatif di branch
Rabu   : PM dan developer berkomentar, @sari "tombol bayar terlalu jauh dari total"
Kamis  : perbaikan, minta review (Request review)
Jumat  : lead designer menyetujui > Merge ke file utama, simpan versi "Checkout v2"''', 'text',
  ('Komentar, riwayat versi, dan branching membuat tim bisa meninjau desain tanpa saling menimpa.',
   'Branching seperti fotokopi naskah untuk dicoret-coret; naskah asli aman sampai revisinya disetujui.',
   'Tim produk meninjau desain lewat komentar Figma sebelum developer mulai mengerjakan sprint.'),
  ['Komentar di titik tertentu, sebut rekan dengan @.', 'Beri nama versi penting.', 'Branch untuk perubahan besar, merge setelah review.'],
  [q('Fitur untuk eksplorasi besar tanpa mengganggu file utama?', ['Branching', 'Komentar', 'Export'], 0, 'Branch lalu merge setelah disetujui.')],
  [('Version history', 'Riwayat otomatis dan versi bernama yang bisa dipulihkan.'),
   ('Branch', 'Salinan file untuk eksplorasi yang bisa digabung kembali.'),
   ('Observation mode', 'Mengikuti tampilan kolaborator lain secara langsung.')],
  ('Menulis komentar review yang bisa ditindaklanjuti', 'Komentar spesifik mempercepat revisi.',
   '''Kurang membantu : "Kurang bagus."
Membantu        : "@sari Kontras teks harga 3.1:1, di bawah WCAG AA. Coba Teks/Utama?"
Membantu        : "@dimas Untuk state kosong keranjang belum ada desainnya, perlu satu layar."''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Figma mencatat setiap perubahan sebagai operasi kecil di server, dan riwayat otomatis disimpan secara berkala; versi bernama hanyalah penanda pada riwayat itu. Branch menyimpan salinan pohon dokumen beserta hubungannya ke file utama, sehingga saat merge Figma bisa menunjukkan perbedaan per halaman dan menandai konflik jika bagian yang sama diubah di kedua tempat.',
   '# Praktik terbaik di industri',
   'Selesaikan (*resolve*) komentar yang sudah dikerjakan agar daftar tetap bersih. Simpan versi bernama di setiap tonggak (selesai riset, disetujui klien, siap dev). Tandai bagian yang siap dikerjakan developer dengan status **Ready for dev** agar tidak ada yang mengerjakan desain yang masih berubah.',
   '# Kesalahan umum dan cara men-debug',
   'Mengedit file utama langsung saat eksplorasi sehingga developer melihat desain setengah jadi. Komentar umum tanpa konteks membuat revisi lama. Jika ada perubahan yang tidak sengaja, buka **Version history**, cari titik sebelum perubahan, lalu *Restore* atau salin bagian yang dibutuhkan.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana kamu menerima kritik desain?"** Jawab: memisahkan diri dari karya, menanyakan masalah pengguna di balik masukan, menimbangnya dengan data dan tujuan produk, lalu mencatat keputusan beserta alasannya di file agar tim punya konteks yang sama.'],
  [('Menulis komentar dan menyebut rekan', None, '''Tekan C > klik di tombol "Bayar"
Ketik: @dimas tombol ini perlu state loading saat menunggu bank
Kirim > Dimas mendapat notifikasi email dan di aplikasi''', 'text'),
   ('Menyimpan versi bernama', None, '''File > Save to version history (Ctrl/Cmd+Alt+S)
Judul: Checkout v2 disetujui klien
Deskripsi: tombol bayar dipindah ke bawah, ringkasan total dibuat tetap''', 'text'),
   ('Branch dan merge', 'Tersedia di paket Organization/Enterprise.', '''Nama file > Create branch > "Redesign checkout"
Kerjakan perubahan di branch
Request review > pilih reviewer
Reviewer: Approve > Merge branch → perubahan masuk ke file utama''', 'text')],
  ('Alat kolaborasi', ['Fitur', 'Gunanya'], [
      ['Komentar dan @mention', 'Masukan di titik tertentu'],
      ['Version history', 'Memulihkan dan menandai tonggak'],
      ['Branching', 'Eksplorasi besar dengan review'],
      ['Ready for dev', 'Menandai desain siap dikerjakan'],
      ['Observation mode', 'Presentasi dan pendampingan']]),
  nodes=['Collaboration', 'Version History', 'Branching']),

P('Dev Mode dan handoff ke developer',
  ['**Dev Mode** adalah tampilan Figma untuk developer (Shift+D): memilih layer langsung menampilkan ukuran, jarak, warna, variabel, dan potongan kode CSS, iOS (SwiftUI), atau Android (Compose). Desain yang ditandai **Ready for dev** muncul di daftar khusus, dan perbedaan sejak versi terakhir bisa dibandingkan.',
   'Dev Mode juga menyediakan **MCP server** sehingga asisten coding AI bisa membaca desain langsung, serta **Code Connect** yang menampilkan komponen dari kode tim (misalnya `<Button variant="primary">`) alih-alih CSS mentah.'],
  '''Yang dibaca developer saat memilih tombol "Beli"
Ukuran     : 328 × 48 (Fill × Hug)
Auto layout: horizontal, padding 12 20, gap 8
Warna      : aksi/primer (#6F4E37)
Teks       : Isi/16 Semi Bold, warna teks/di-atas-primer
Radius     : radius/md = 8
Komponen   : Tombol, Jenis=Primer, Ukuran=Besar
Code Connect: <Tombol jenis="primer" ukuran="besar">Beli</Tombol>''', 'text',
  ('Dev Mode menampilkan spesifikasi dan kode dari desain agar developer membangunnya dengan tepat.',
   'Dev Mode seperti gambar kerja arsitek untuk tukang: ukuran dan bahan tertulis jelas, tidak perlu menebak dari foto rumah.',
   'Developer frontend dan mobile membaca Dev Mode setiap hari untuk menerjemahkan desain menjadi kode.'),
  ['Shift+D untuk Dev Mode.', 'Tandai bagian siap dengan Ready for dev.', 'Code Connect dan MCP menghubungkan desain ke kode.'],
  [q('Status untuk menandai desain siap dikerjakan developer?', ['Ready for dev', 'Draft', 'Archived'], 0, 'Ready for dev muncul di daftar Dev Mode.')],
  [('Dev Mode', 'Tampilan inspeksi untuk developer: ukuran, variabel, kode, aset.'),
   ('Code Connect', 'Menghubungkan komponen Figma dengan komponen di repositori kode.'),
   ('MCP server', 'Antarmuka agar asisten AI coding bisa membaca konteks desain.')],
  ('Catatan handoff yang mencegah salah paham', 'Spesifikasi visual tidak cukup; perilaku juga perlu ditulis.',
   '''Layar Checkout — Ready for dev
Perilaku:
- Tombol Bayar nonaktif sampai metode pembayaran dipilih
- Saat ditekan: tampilkan spinner, cegah tekan ganda
- Gagal: toast merah "Pembayaran gagal, coba lagi", tombol aktif kembali
Data: total diformat Rp dengan pemisah titik
Responsif: ringkasan total menempel di bawah layar (sticky)''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Dev Mode membaca pohon layer yang sama dengan desainer, lalu menerjemahkan properti setiap node: auto layout menjadi Flexbox atau Row/Column, variabel menjadi nama token, efek menjadi `box-shadow`. Karena itu kualitas kode yang ditampilkan sangat bergantung pada kerapian desain: auto layout dan variabel menghasilkan spesifikasi yang bersih, sedangkan layer yang diposisikan manual hanya menghasilkan koordinat absolut.',
   '# Praktik terbaik di industri',
   'Siapkan desain untuk handoff: semua komponen memakai auto layout dan variabel, aset diberi pengaturan ekspor, semua status (kosong, memuat, error, sukses) didesain, dan anotasi perilaku ditulis di samping layar. Libatkan developer sejak wireframe agar batasan teknis ketahuan lebih awal, dan gunakan perbandingan versi di Dev Mode untuk melihat apa yang berubah sejak terakhir dikerjakan.',
   '# Kesalahan umum dan cara men-debug',
   'Developer menyalin nilai `left: 237px` karena desain memakai posisi manual; perbaiki desain dengan auto layout. Warna di aplikasi berbeda karena developer menyalin hex, bukan token; pastikan desain memakai variabel dan developer memakai nama tokennya. Status error lupa didesain sehingga developer mengarang sendiri.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Apa yang kamu siapkan sebelum menyerahkan desain ke developer?"** Jawab: komponen dan token yang konsisten, auto layout, semua status layar, aset siap ekspor, anotasi interaksi dan aturan responsif, lalu sesi walkthrough singkat dengan developer untuk menjawab pertanyaan.'],
  [('Masuk Dev Mode dan membaca spesifikasi', None, '''Shift+D (atau toggle </> di toolbar)
Pilih tombol "Beli" > panel kanan menampilkan:
  Layout, Typography, Colors (dengan nama variabel), Code (CSS / SwiftUI / Compose)
Tahan Alt dan arahkan kursor ke elemen lain untuk melihat jaraknya''', 'text'),
   ('Potongan kode yang ditampilkan', 'Contoh CSS dari Dev Mode untuk tombol.', '''/* Tombol Beli */
display: flex;
padding: 12px 20px;
justify-content: center;
align-items: center;
gap: 8px;
border-radius: var(--radius-md, 8px);
background: var(--aksi-primer, #6F4E37);''', 'css'),
   ('Menandai siap dikerjakan', None, '''Pilih section "Checkout" > klik kanan > Mark as ready for dev
Developer membuka Dev Mode > daftar "Ready for dev" > Checkout
Jika desain berubah: Compare changes menampilkan perbedaan''', 'text')],
  ('Daftar periksa handoff', ['Aspek', 'Pertanyaan'], [
      ['Layout', 'Semua memakai auto layout?'],
      ['Token', 'Warna dan jarak memakai variabel?'],
      ['Status', 'Kosong, memuat, error, sukses sudah ada?'],
      ['Aset', 'Ikon dan gambar punya pengaturan ekspor?'],
      ['Perilaku', 'Interaksi dan responsif dianotasi?']]),
  nodes=['Dev Mode', 'Handoff', 'Code Connect']),

P('Design system dan library',
  ['**Design system** adalah kumpulan aturan, token, komponen, dan dokumentasi yang dipakai seluruh tim agar produk konsisten. Di Figma, design system diterbitkan sebagai **library**: file berisi variables, styles, dan komponen yang bisa diaktifkan di file lain dan menerima pembaruan saat library di-*publish* ulang.',
   'Banyak tim memulai dari kit terbuka seperti **Material 3 Design Kit**, **Apple iOS UI Kit**, atau **Simple Design System** dari Figma, lalu menyesuaikannya dengan merek sendiri, alih-alih membuat semuanya dari nol.'],
  '''Struktur library "Kopi Nusantara DS"
📄 Mulai di sini     prinsip, cara pakai, changelog
📄 Token             variables warna, jarak, radius, tipografi
📄 Ikon              48 ikon 24 px
📄 Komponen dasar    Tombol, Input, Checkbox, Lencana, Avatar
📄 Komponen pola     Kartu Produk, Baris Keranjang, Bottom Nav
📄 Contoh layar      Beranda, Detail, Checkout memakai komponen di atas
Publish > versi 1.4.0: "Tombol varian Teks, perbaikan kontras Lencana"''', 'text',
  ('Design system adalah token, komponen, dan aturan bersama; di Figma diterbitkan sebagai library.',
   'Design system seperti katalog bahan bangunan standar: semua tukang memakai bata dan cat yang sama sehingga rumah-rumah terlihat satu kompleks.',
   'Perusahaan seperti Gojek (Asphalt), Tokopedia (Unify), dan Google (Material) punya design system yang dipakai ratusan desainer dan developer.'),
  ['Library berisi variables, styles, dan komponen.', 'Publish ulang untuk menyebarkan pembaruan.', 'Dokumentasi dan changelog sama pentingnya dengan komponen.'],
  [q('Cara membagikan komponen ke file lain di Figma?', ['Publish sebagai library', 'Ekspor PNG', 'Kirim lewat chat'], 0, 'Library bisa diaktifkan di file lain.')],
  [('Library', 'File berisi komponen, styles, dan variables yang diterbitkan untuk dipakai file lain.'),
   ('Publish', 'Menerbitkan perubahan library agar bisa diterima file pemakai.'),
   ('Changelog', 'Catatan perubahan setiap versi design system.')],
  ('Mengukur adopsi design system', 'Library Analytics menunjukkan komponen mana yang dipakai dan di-detach.',
   '''Komponen        Instance   Detach   Tindakan
Tombol          4.812      12       sehat
Kartu Produk    1.230      310      terlalu kaku, tambah properti/slot
Input           2.004      8        sehat
Tooltip         35         0        jarang dipakai, cek kebutuhan''', 'text'),
  ['# Cara kerjanya di balik layar',
   'File pemakai menyimpan salinan komponen library beserta penanda versinya. Saat library di-publish, Figma memberi tahu file pemakai bahwa ada pembaruan, dan pemakai memilih kapan menerimanya (*Accept updates*). Variables dan styles dari library diperlakukan sama, sehingga satu perubahan token di library bisa menyebar ke puluhan file produk.',
   '# Praktik terbaik di industri',
   'Perlakukan design system sebagai produk: punya pemilik, roadmap, versi semantik, changelog, dan saluran untuk permintaan komponen baru. Sinkronkan dengan library komponen kode (misalnya Storybook) dan Code Connect agar desain dan kode tidak menyimpang. Mulai kecil dari token dan komponen yang paling sering dipakai, lalu tumbuh berdasarkan kebutuhan nyata.',
   '# Kesalahan umum dan cara men-debug',
   'Membuat design system raksasa sebelum ada produk yang memakainya, sehingga banyak komponen tidak relevan. Banyak instance yang di-detach adalah tanda komponen kurang fleksibel; periksa Library Analytics dan tambahkan properti atau slot. Perubahan besar tanpa changelog membuat tim kaget saat menerima pembaruan.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana kamu memulai design system di startup kecil?"** Jawab: audit layar yang ada untuk menemukan pola berulang, tetapkan token warna, tipografi, dan jarak, buat komponen inti seperti tombol, input, dan kartu, dokumentasikan cara pakainya, lalu kembangkan bertahap bersama developer.'],
  [('Menerbitkan library', None, '''Buka file "Kopi Nusantara DS"
Assets > ikon buku (Libraries) > Publish
Isi deskripsi perubahan > Publish
File lain: Assets > Libraries > aktifkan "Kopi Nusantara DS"''', 'text'),
   ('Menerima pembaruan di file produk', None, '''Notifikasi "Library updates available" di pojok kanan bawah
Review > lihat komponen yang berubah sebelum dan sesudah
Accept all atau pilih satu per satu''', 'text'),
   ('Dokumentasi komponen singkat', 'Tulis di deskripsi komponen agar muncul saat dipakai.', '''Tombol / Primer
Pakai untuk: satu aksi utama per layar (Beli, Bayar, Simpan)
Jangan untuk: aksi sekunder atau berbahaya (pakai Sekunder / Bahaya)
Label: kata kerja, maksimal 3 kata
Kode: <Tombol jenis="primer">''', 'text')],
  ('Lapisan design system', ['Lapisan', 'Isi'], [
      ['Prinsip', 'Nilai dan arah desain'],
      ['Token', 'Warna, tipografi, jarak, radius, bayangan'],
      ['Komponen dasar', 'Tombol, input, checkbox, ikon'],
      ['Pola', 'Kartu, form, navigasi, tabel'],
      ['Dokumentasi', 'Cara pakai, aksesibilitas, changelog']]),
  nodes=['Design System', 'Library']),
]),

M('Figma profesional', 'Profesional',
  'Plugin dan otomatisasi, AI di Figma, proyek desain aplikasi lengkap, serta portofolio dan wawancara desainer.',
  ['Plugins', 'AI', 'Portfolio Projects'], [
P('Plugin dan otomatisasi',
  ['**Plugin** menambah kemampuan Figma: memeriksa kontras (Stark), mengisi data contoh (Content Reel), memasang ikon (Iconify), atau mengekspor token. Plugin dibuka lewat **Actions** (Ctrl/Cmd+K) dan dikelola di tab Plugins.',
   'Plugin sendiri ditulis dengan **TypeScript/JavaScript** memakai Plugin API: kode bisa membaca dan mengubah layer, misalnya mengganti nama semua layer teks atau mencari warna tanpa variabel. Sejak Config 2026 tersedia juga **generative plugins** yang bisa dibuat dari prompt lewat Figma agent.'],
  '''// code.ts — plugin kecil: cari layer yang masih memakai warna mentah
const lepas: string[] = [];
for (const node of figma.currentPage.findAll(n => "fills" in n)) {
  const fills = (node as GeometryMixin).fills;
  if (Array.isArray(fills) && fills.some(f => f.type === "SOLID" && !f.boundVariables?.color)) {
    lepas.push(node.name);
  }
}
figma.notify(`${lepas.length} layer belum memakai variabel warna`);
figma.closePlugin();''', 'ts',
  ('Plugin menambah fitur Figma; plugin sendiri ditulis dengan TypeScript memakai Plugin API.',
   'Plugin seperti aksesori pisau lipat: badan Figma sama, tetapi kamu bisa memasang alat khusus untuk pekerjaan tertentu.',
   'Tim design system menulis plugin internal untuk mengaudit konsistensi dan mengotomatiskan pekerjaan berulang.'),
  ['Ctrl/Cmd+K membuka Actions dan plugin.', 'Plugin API memakai TypeScript.', 'Otomatiskan audit dan pekerjaan berulang.'],
  [q('Bahasa untuk menulis plugin Figma?', ['TypeScript/JavaScript', 'Python', 'Swift'], 0, 'Plugin API berbasis JavaScript.')],
  [('Plugin API', 'Antarmuka JavaScript untuk membaca dan mengubah dokumen Figma.'),
   ('manifest.json', 'Berkas yang mendeskripsikan nama, id, dan berkas kode plugin.'),
   ('REST API', 'Antarmuka web untuk membaca file Figma dari luar, misalnya untuk ekspor token di CI.')],
  ('Plugin untuk mengganti nama layer teks massal', 'Layer "Text" diganti dengan isi teksnya.',
   '''// code.ts
const teks = figma.currentPage.selection.flatMap(n =>
  "findAll" in n ? n.findAll(c => c.type === "TEXT") : []) as TextNode[];
for (const t of teks) t.name = t.characters.slice(0, 30);
figma.notify(`${teks.length} layer teks diganti nama`);
figma.closePlugin();''', 'ts'),
  ['# Cara kerjanya di balik layar',
   'Plugin berjalan di *sandbox* JavaScript yang punya akses ke dokumen lewat objek global `figma`, sedangkan antarmukanya (jika ada) berjalan di iframe terpisah dan berkomunikasi lewat pesan. Pemisahan ini menjaga keamanan: plugin tidak bisa mengakses data lain di browser tanpa izin. **REST API** Figma melengkapi plugin untuk otomatisasi dari luar, misalnya skrip CI yang mengambil variabel lalu membuat file token.',
   '# Praktik terbaik di industri',
   'Pakai plugin populer yang terawat dan periksa izinnya, terutama di file berisi data rahasia. Untuk plugin internal, mulai dari template resmi (`npm create figma-plugin` atau menu Plugins > Development > New plugin), tulis dengan TypeScript agar mendapat pelengkapan otomatis tipe Figma, dan batasi kerja ke seleksi agar cepat di file besar.',
   '# Kesalahan umum dan cara men-debug',
   'Plugin lambat atau membuat Figma macet karena `findAll` di seluruh dokumen besar; batasi ke halaman atau seleksi. Lupa `figma.closePlugin()` membuat plugin terus berjalan. Error tampil di konsol: buka **Plugins > Development > Show/Hide console** untuk melihat pesan dan `console.log`.',
   '# Catatan mentor',
   'Desainer yang bisa menulis plugin sederhana sangat dihargai di tim design system. Pertanyaan wawancara: **"Pekerjaan berulang apa yang pernah kamu otomatiskan?"** Jawab dengan contoh konkret, misalnya plugin audit warna tanpa variabel yang memangkas waktu review dari satu jam menjadi satu menit.'],
  [('Memakai plugin dari komunitas', None, '''Ctrl/Cmd+K > ketik "Stark" > Run
Pilih frame Checkout > Contrast > lihat pasangan teks yang gagal AA
Ctrl/Cmd+K > "Content Reel" > isi nama dan foto contoh ke daftar produk''', 'text'),
   ('Membuat plugin pertama', None, '''Plugins > Development > New plugin > Figma design > "Run once"
Pilih folder > terbentuk manifest.json, code.ts, package.json
npm install && npm run watch   (mengompilasi code.ts → code.js)
Plugins > Development > nama plugin → jalankan''', 'text'),
   ('manifest.json', None, '''{
  "name": "Audit Warna",
  "id": "audit-warna-lokal",
  "api": "1.0.0",
  "main": "code.js",
  "editorType": ["figma"]
}''', 'json')],
  ('Plugin yang sering dipakai', ['Plugin', 'Gunanya'], [
      ['Stark', 'Kontras, simulasi buta warna'],
      ['Iconify', 'Ribuan set ikon'],
      ['Content Reel', 'Data contoh: nama, foto, alamat'],
      ['Tokens Studio', 'Mengelola dan mengekspor design token'],
      ['Autoflow', 'Panah alur antar layar']]),
  nodes=['Plugins', 'Plugin API', 'Automation']),

P('AI di Figma: Make, agent, dan code layers',
  ['Figma kini punya beberapa fitur AI: **Figma Make** membuat prototipe fungsional dari prompt atau desain yang ada, **First Draft** membuat rancangan awal layar, **Figma agent** bisa diminta membuat plugin, shader, atau animasi, dan fitur **Make Designs**, penulisan ulang teks, serta penamaan layer otomatis menghemat pekerjaan kecil.',
   'Di Config 2026 Figma memperkenalkan **code layers**: layer desain bisa diubah menjadi layer kode interaktif di kanvas, diduplikasi untuk mengeksplorasi beberapa arah, lalu diekstrak kembali menjadi layer desain yang bisa diedit. AI mempercepat titik awal; penilaian desain, riset pengguna, dan konsistensi tetap tanggung jawab desainer.'],
  '''Prompt Figma Make yang baik
Konteks : aplikasi pemesanan kopi untuk pekerja kantor di Jakarta
Tugas   : layar keranjang dengan daftar item, ubah jumlah, catatan untuk barista,
          ringkasan subtotal, ongkir, dan total, tombol "Bayar" menempel di bawah
Gaya    : pakai library "Kopi Nusantara DS" (tombol, kartu, variabel warna)
Batasan : bahasa Indonesia, format Rp dengan titik, ukuran sentuh minimal 44 px
Uji     : jumlah item bisa ditambah dan total ikut berubah''', 'text',
  ('Figma Make, agent, dan code layers mempercepat pembuatan awal; desainer tetap menilai dan menyempurnakan.',
   'AI seperti asisten dapur yang memotong bahan dengan cepat; koki tetap yang menentukan rasa dan penyajian.',
   'Tim produk memakai Figma Make untuk menguji ide dalam hitungan jam, lalu desainer merapikan hasil terbaik dengan design system.'),
  ['Prompt berisi konteks, tugas, gaya, batasan, dan uji.', 'Arahkan AI ke design system sendiri.', 'Selalu tinjau aksesibilitas dan konsistensi hasil AI.'],
  [q('Fitur Figma untuk membuat prototipe fungsional dari prompt?', ['Figma Make', 'FigJam', 'Version history'], 0, 'Figma Make menghasilkan prototipe berbasis kode.')],
  [('Figma Make', 'Alat prompt-ke-aplikasi untuk prototipe fungsional.'),
   ('Code layers', 'Layer kode interaktif di kanvas Figma Design (Config 2026).'),
   ('Figma agent', 'Asisten AI di kanvas yang bisa membuat plugin, shader, dan animasi.')],
  ('Memeriksa hasil AI sebelum dipakai', 'Hasil cepat belum tentu sesuai standar produk.',
   '''Daftar periksa hasil Figma Make
[ ] memakai komponen dan variabel dari library, bukan warna acak
[ ] teks bahasa Indonesia natural dan konsisten
[ ] kontras memenuhi WCAG AA, ukuran sentuh >= 44 px
[ ] status kosong, memuat, dan error ada
[ ] tidak ada data atau logo pihak lain yang tidak berizin''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Fitur AI Figma memakai model bahasa besar yang diberi konteks dari file: komponen, variabel, dan struktur layer. Figma Make menghasilkan kode aplikasi (React) di balik prototipe sehingga interaksinya nyata, bukan sekadar sambungan antar frame. Code layers menyimpan kode sebagai bagian kanvas sehingga bisa dikomentari dan diiterasi bersama, lalu diubah kembali menjadi layer desain.',
   '# Praktik terbaik di industri',
   'Gunakan AI untuk eksplorasi cepat, variasi, data contoh, dan pekerjaan berulang, lalu rapikan hasil terbaik dengan komponen design system. Beri konteks sejelas mungkin (pengguna, tujuan, batasan, gaya) dan iterasi dengan instruksi spesifik. Periksa kebijakan perusahaan sebelum memasukkan data rahasia klien ke fitur AI.',
   '# Kesalahan umum dan cara men-debug',
   'Menerima hasil AI apa adanya sehingga muncul warna, jarak, dan komponen di luar design system. Prompt terlalu umum ("buat aplikasi kopi") menghasilkan desain generik. Jika hasil tidak sesuai, pecah permintaan menjadi langkah kecil dan sebutkan komponen serta variabel yang wajib dipakai.',
   '# Catatan mentor',
   'Pertanyaan wawancara: **"Bagaimana AI mengubah pekerjaan desainer?"** Jawab: AI mempercepat pembuatan awal dan pekerjaan berulang, sehingga nilai desainer bergeser ke pemahaman masalah pengguna, pengambilan keputusan, sistem desain yang konsisten, dan memastikan kualitas serta etika hasil akhir.'],
  [('Membuat prototipe dengan Figma Make', None, '''figma.com > + New > Make
Lampirkan frame "Keranjang" dari file desain (opsional) atau library
Tulis prompt dengan konteks, tugas, gaya, batasan, dan uji
Coba hasilnya > minta perubahan spesifik: "ringkasan total menempel di bawah"''', 'text'),
   ('Iterasi dengan instruksi spesifik', 'Ganti instruksi umum dengan yang terukur.', '''Umum      : "buat lebih bagus"
Spesifik  : "jarak antar kartu 12 px, pakai variabel latar/kartu,
             judul bagian Subjudul/18, tombol pakai komponen Tombol Primer Besar"''', 'text'),
   ('Mengubah layer menjadi code layer', 'Fitur Config 2026, digulirkan bertahap.', '''Pilih frame "Kartu Promo" > klik kanan > Convert to code layer (atau minta lewat prompt)
Duplikasi code layer untuk mencoba dua arah animasi berdampingan
Extract to design layers untuk kembali mengedit secara visual''', 'text')],
  ('Fitur AI di Figma', ['Fitur', 'Hasil'], [
      ['Figma Make', 'Prototipe fungsional berbasis kode'],
      ['First Draft', 'Rancangan awal layar dari prompt'],
      ['Figma agent', 'Plugin, shader, animasi dari prompt'],
      ['Code layers', 'Layer kode interaktif di kanvas'],
      ['Rename layers / rewrite text', 'Merapikan nama layer dan teks']]),
  nodes=['AI', 'Figma Make', 'Code Layers']),

P('Proyek: desain aplikasi kedai kopi dari nol',
  ['Proyek ini menggabungkan semua materi: riset singkat, user flow, wireframe, design system kecil, layar final dengan auto layout dan variables, prototipe, dan handoff. Targetnya aplikasi pemesanan **Kopi Nusantara** dengan 6 layar inti: Beranda, Detail Produk, Keranjang, Checkout, Pembayaran Berhasil, dan Riwayat Pesanan.',
   'Kerjakan bertahap dan simpan versi bernama di setiap tahap. Hasil akhirnya adalah file Figma yang rapi ditambah studi kasus untuk portofolio yang menjelaskan masalah, proses, keputusan, dan hasil uji.'],
  '''Rencana kerja 2 minggu
Hari 1-2   Riset: 5 wawancara singkat, rangkum masalah utama
Hari 3     User flow pemesanan di FigJam
Hari 4-5   Wireframe 6 layar, uji cepat ke 2 orang
Hari 6-7   Token (warna, teks, jarak) dan komponen inti
Hari 8-10  Layar final + mode gelap + semua status
Hari 11    Prototipe alur pembelian
Hari 12    Usability test 5 orang, catat temuan
Hari 13    Revisi, tandai Ready for dev
Hari 14    Tulis studi kasus portofolio''', 'text',
  ('Proyek akhir: aplikasi kopi 6 layar dari riset sampai handoff dan studi kasus.',
   'Proyek ini seperti membangun rumah contoh lengkap: dari survei lahan, denah, bahan standar, sampai rumah siap dikunjungi calon pembeli.',
   'Perekrut ingin melihat proses dan alasan keputusan, bukan hanya layar yang cantik.'),
  ['Riset → flow → wireframe → sistem → UI → prototipe → uji → handoff.', 'Simpan versi di setiap tahap.', 'Tulis studi kasus dengan masalah, proses, dan hasil.'],
  [q('Apa yang paling dicari perekrut dari studi kasus?', ['Proses dan alasan keputusan', 'Jumlah layar sebanyak mungkin', 'Efek visual paling rumit'], 0, 'Perekrut menilai cara berpikir.')],
  [('User flow', 'Urutan langkah pengguna mencapai tujuan.'),
   ('Wireframe', 'Rancangan tata letak sederhana tanpa detail visual.'),
   ('Studi kasus', 'Cerita proyek: masalah, proses, keputusan, hasil.')],
  ('Temuan usability test yang mengubah desain', 'Data dari 5 peserta menentukan revisi.',
   '''Temuan                                      Peserta   Perbaikan
Tidak menemukan cara mengubah jumlah        3/5       tombol − dan + lebih besar di setiap item
Ragu total sudah termasuk ongkir            4/5       ringkasan total merinci ongkir dan diskon
Tombol Bayar tertutup keyboard              2/5       ringkasan menempel di atas keyboard
Waktu rata-rata checkout: 94 detik → 51 detik setelah revisi''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Proyek desain yang baik bergerak dari ketidakpastian ke kepastian: riset mempersempit masalah, wireframe menguji struktur dengan murah, design system menjaga konsistensi saat layar bertambah, dan prototipe menguji alur sebelum ada biaya development. Setiap tahap menghasilkan artefak yang bisa ditinjau, sehingga kesalahan ditemukan saat masih murah diperbaiki.',
   '# Praktik terbaik di industri',
   'Tetapkan metrik sukses sejak awal (misalnya waktu checkout dan tingkat keberhasilan tugas). Desain semua status, termasuk keranjang kosong, gagal memuat, dan pembayaran gagal. Jaga file tetap rapi agar bisa dibagikan ke perekrut: halaman Cover, nama layer bermakna, komponen dan variabel terpakai.',
   '# Kesalahan umum dan cara men-debug',
   'Melompat langsung ke UI final tanpa wireframe dan uji, lalu harus membongkar banyak layar. Studi kasus yang hanya memamerkan gambar tanpa cerita. Jika bingung harus memperbaiki apa setelah uji, urutkan temuan berdasarkan jumlah peserta yang mengalaminya dan dampaknya terhadap tujuan pengguna.',
   '# Catatan mentor',
   'Satu proyek lengkap dengan proses yang jelas lebih berharga daripada sepuluh desain *dribbble shot*. Pertanyaan wawancara: **"Ceritakan satu keputusan desain yang kamu ubah karena data."** Jawab dengan temuan usability test spesifik, perubahan yang kamu buat, dan dampaknya yang terukur.'],
  [('Langkah 1: user flow di FigJam', None, '''[Buka aplikasi] → [Beranda] → [Cari / pilih kopi] → [Detail]
   → [Pilih ukuran & gula] → [Tambah ke keranjang] → [Keranjang]
   → [Checkout: alamat/ambil di toko] → [Pilih pembayaran] → [Berhasil]
Cabang: keranjang kosong · pembayaran gagal · produk habis''', 'text'),
   ('Langkah 2: token dan komponen minimum', None, '''Variables: latar/*, teks/*, aksi/*, status/*, jarak/4..32, radius/sm md lg
Komponen : Tombol (Primer, Sekunder, Teks), Input, Kartu Produk,
           Baris Keranjang (dengan stepper), Bottom Nav, Toast, Lencana''', 'text'),
   ('Langkah 3: kerangka studi kasus', None, '''1. Ringkasan: peran, durasi, alat, hasil utama (checkout 94s → 51s)
2. Masalah: pekerja kantor antre lama dan salah pesanan
3. Riset: 5 wawancara, kutipan kunci
4. Proses: flow, wireframe, uji, design system
5. Solusi: layar final dengan alasan setiap keputusan
6. Hasil dan pelajaran: metrik, apa yang akan dilakukan berikutnya''', 'text')],
  ('Hasil akhir proyek', ['Artefak', 'Isi'], [
      ['File FigJam', 'Rangkuman riset dan user flow'],
      ['File Figma', '6 layar, mode gelap, semua status'],
      ['Library mini', 'Token dan 8 komponen'],
      ['Prototipe', 'Alur beli sampai berhasil'],
      ['Studi kasus', 'Halaman portofolio dengan metrik']]),
  nodes=['Portfolio Projects', 'Case Study']),

P('Portofolio dan wawancara desainer',
  ['Portofolio UI/UX yang dilirik perekrut berisi **2 sampai 4 studi kasus** mendalam, bukan puluhan gambar. Setiap studi kasus menunjukkan peranmu, masalah pengguna dan bisnis, proses (riset, iterasi, uji), keputusan beserta alasannya, dan hasil yang terukur.',
   'Selain portofolio, siapkan profil LinkedIn, file Figma yang rapi untuk dibagikan, dan latihan **tes desain** (*design challenge*) serta **presentasi portofolio** 30 sampai 45 menit, karena hampir semua proses rekrutmen desainer di Indonesia memakai keduanya.'],
  '''Struktur presentasi portofolio 30 menit
0-3    Perkenalan: siapa kamu, fokus dan nilai yang kamu bawa
3-18   Studi kasus 1 (terdalam): masalah → proses → keputusan → hasil
18-25  Studi kasus 2 (singkat): fokus pada satu tantangan menarik
25-30  Tanya jawab: siapkan cerita konflik, kegagalan, dan kerja dengan developer''', 'text',
  ('Portofolio berisi sedikit studi kasus yang mendalam, dilengkapi presentasi dan latihan tes desain.',
   'Portofolio seperti menu andalan restoran: tiga hidangan terbaik yang dijelaskan dengan baik lebih menarik daripada daftar seratus menu.',
   'Perekrut di startup dan agensi menyaring kandidat dari studi kasus, lalu menguji lewat tes desain dan presentasi.'),
  ['2-4 studi kasus mendalam.', 'Tunjukkan proses, keputusan, dan hasil.', 'Latih presentasi dan tes desain.'],
  [q('Jumlah studi kasus yang disarankan di portofolio?', ['2 sampai 4 yang mendalam', '20 gambar layar', '1 gambar saja'], 0, 'Kedalaman lebih penting dari jumlah.')],
  [('Design challenge', 'Tes desain dengan waktu terbatas dari perusahaan.'),
   ('Portfolio review', 'Sesi presentasi studi kasus kepada tim.'),
   ('Impact', 'Hasil terukur dari desain, misalnya konversi naik atau waktu tugas turun.')],
  ('Menjawab tes desain 3 jam', 'Bagi waktu agar proses tetap terlihat.',
   '''Soal: "Rancang fitur jadwal ambil pesanan di aplikasi kopi"
0:00-0:30  pahami masalah, tulis asumsi dan pertanyaan
0:30-1:00  user flow dan sketsa cepat 2-3 alternatif
1:00-2:15  layar utama dengan komponen yang ada
2:15-2:45  status penting (slot penuh, toko tutup)
2:45-3:00  ringkasan keputusan dan apa yang akan diuji berikutnya''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Perekrut biasanya melihat portofolio kurang dari dua menit pada penyaringan pertama. Mereka mencari sinyal: apakah kandidat memahami masalah, bisa menjelaskan alasan keputusan, bekerja dengan data dan tim, serta menghasilkan desain yang rapi. Ringkasan di awal setiap studi kasus (peran, durasi, hasil) membantu mereka menangkap sinyal itu dengan cepat.',
   '# Praktik terbaik di industri',
   'Tulis studi kasus dengan bahasa sederhana dan visual yang menjelaskan proses: foto sketsa, potongan riset, versi sebelum dan sesudah. Sertakan metrik meski dari uji kecil. Hormati kerahasiaan klien: samarkan data dan minta izin sebelum menampilkan proyek kantor. Situs portofolio bisa dibuat dengan Framer, Figma Sites, atau Notion, asalkan cepat dan mudah dibaca di ponsel.',
   '# Kesalahan umum dan cara men-debug',
   'Memamerkan proyek redesign aplikasi terkenal tanpa riset dan tanpa memahami batasan bisnisnya. Studi kasus yang terlalu panjang tanpa ringkasan. Jika tidak mendapat panggilan, minta umpan balik dari desainer senior atau komunitas (misalnya ADPList) dan perbaiki bagian ringkasan serta hasil terlebih dahulu.',
   '# Catatan mentor',
   'Pertanyaan wawancara yang hampir selalu muncul: **"Bagaimana kamu bekerja dengan developer dan product manager?"** Jawab dengan contoh nyata: melibatkan developer sejak wireframe untuk batasan teknis, menyepakati prioritas dengan PM berdasarkan tujuan bisnis dan masalah pengguna, serta menjaga dokumentasi keputusan di file Figma.'],
  [('Kerangka satu studi kasus', None, '''Judul    : Memangkas waktu checkout aplikasi kopi 46%
Ringkasan: UI/UX Designer · 2 minggu · Figma, FigJam · checkout 94s → 51s
Masalah  : ...
Proses   : riset → flow → wireframe → uji → design system → UI
Keputusan: 3 keputusan utama, masing-masing dengan alasan dan data
Hasil    : metrik, kutipan peserta, apa yang dipelajari''', 'text'),
   ('Daftar periksa sebelum melamar', None, '''[ ] 2-4 studi kasus dengan ringkasan di atas
[ ] tautan Figma "can view" yang rapi (halaman Cover)
[ ] situs portofolio cepat dan nyaman di ponsel
[ ] LinkedIn: judul jelas, tautan portofolio
[ ] CV satu halaman, format ATS-friendly
[ ] latihan presentasi 30 menit dengan timer''', 'text'),
   ('Pertanyaan balik untuk perusahaan', 'Menunjukkan kamu peduli pada cara kerja tim.', '''- Bagaimana desainer terlibat sejak penentuan masalah?
- Apakah ada design system dan siapa pemiliknya?
- Bagaimana keberhasilan desain diukur setelah rilis?
- Seperti apa 90 hari pertama untuk posisi ini?''', 'text')],
  ('Isi portofolio UI/UX', ['Bagian', 'Isi'], [
      ['Beranda', 'Nama, fokus, 2-4 studi kasus unggulan'],
      ['Studi kasus', 'Masalah, proses, keputusan, hasil'],
      ['Tentang', 'Latar belakang, keahlian, alat'],
      ['Kontak', 'Email, LinkedIn, CV']]),
  nodes=['Portfolio', 'Interview']),
]),
]
