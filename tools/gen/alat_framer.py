"""Isi jalur Framer: membangun dan menerbitkan situs web responsif tanpa menulis HTML, sampai komponen kode dan CMS."""
from alat_lib import M, P, q

FRAMER = [
M('Mengenal Framer', 'Pemula',
  'Antarmuka Framer, Stack dan Grid untuk tata letak, serta breakpoint untuk tampilan desktop, tablet, dan ponsel.',
  ['Framer', 'Stack', 'Grid', 'Breakpoint'], [
P('Antarmuka Framer dan situs pertama',
  ['**Framer** adalah pembuat situs web visual: kamu menata halaman seperti di alat desain, lalu menekan **Publish** dan situsnya langsung online dengan hosting, SSL, dan CDN bawaan. Tidak perlu menulis HTML, CSS, atau menyewa server.',
   'Layar Framer terdiri dari panel **Pages/Layers** di kiri, **kanvas** berisi breakpoint di tengah, dan panel **properti** di kanan. Di atas ada tombol **Insert** untuk menambah elemen dan section siap pakai, **Preview** untuk mencoba, dan **Publish** untuk menerbitkan.'],
  '''Langkah membuat situs pertama
1. Buka framer.com, daftar gratis dengan Google atau email
2. Klik "New Project", pilih "Blank" (atau template gratis)
3. Di kanvas sudah ada breakpoint Desktop 1200px
4. Tekan T, klik di kanvas, ketik "Kedai Kopi Senja"
5. Insert > Layout > Hero, ganti judul dan tombolnya
6. Klik Publish > dapat alamat gratis: nama-acak.framer.website
7. Buka alamat itu di ponsel; situsmu sudah online''', 'text',
  ('Framer adalah alat desain sekaligus pembuat dan hosting situs web.',
   'Framer seperti mencetak brosur yang langsung tertempel di internet: begitu desainnya selesai, orang lain sudah bisa membacanya.',
   'Startup dan agensi memakai Framer untuk landing page, situs perusahaan, dan portofolio karena tim marketing bisa mengubah isi sendiri tanpa menunggu developer.'),
  ['Framer menggabungkan desain, isi, dan hosting dalam satu alat.', 'Tombol Publish menerbitkan situs ke alamat framer.website atau domainmu sendiri.', 'Kanvas Framer menampilkan beberapa breakpoint berdampingan.'],
  [q('Apa yang terjadi saat menekan Publish di Framer?', ['Situs langsung online di internet', 'File diekspor menjadi PDF', 'Desain dikirim ke Figma'], 0, 'Framer menyertakan hosting, jadi Publish langsung menerbitkan situs.'),
   q('Alamat gratis bawaan situs Framer berakhiran?', ['.framer.website', '.vercel.app', '.github.io'], 0, 'Paket gratis memberi subdomain framer.website.')],
  [('Publish', 'Menerbitkan versi terbaru situs ke internet.'),
   ('Breakpoint', 'Lebar layar tempat tata letak berubah, misalnya desktop, tablet, ponsel.'),
   ('Insert menu', 'Pustaka elemen, section, dan komponen siap pakai di Framer.')],
  ('Menyusun halaman pertama dari section siap pakai', 'Mulai dari kerangka, baru poles detail.',
   '''Halaman Beranda "Kedai Kopi Senja"
1. Navbar      logo + menu (Beranda, Menu, Lokasi) + tombol "Pesan"
2. Hero        judul, subjudul, tombol, foto kopi
3. Fitur       3 kartu: Biji lokal, Sangrai harian, Antar cepat
4. Testimoni   3 kutipan pelanggan
5. Footer      alamat, jam buka, Instagram''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Saat kamu menekan Publish, Framer mengubah desainmu menjadi HTML, CSS, dan JavaScript (React) yang dioptimalkan, lalu menyimpannya di jaringan server di banyak negara (CDN). Pengunjung dari Jakarta akan dilayani server terdekat, sehingga halaman cepat terbuka. Halaman dibuat lebih dulu di server (*pre-rendered*), jadi mesin pencari bisa membaca teksnya.',
   '# Praktik terbaik di industri',
   'Rancang kerangka halaman (urutan section) sebelum memoles warna dan animasi. Beri nama layer dan halaman dengan jelas, gunakan **Preview** setiap kali selesai satu section, dan terbitkan ke alamat staging dulu sebelum menyambungkan domain klien.',
   '# Kesalahan umum dan cara men-debug',
   'Lupa menekan Publish lagi setelah mengedit, sehingga perubahan tidak terlihat online; perhatikan tanda titik di tombol Publish yang berarti ada perubahan belum terbit. Meletakkan elemen di luar breakpoint sehingga tidak ikut tampil. Jika tampilan di ponsel berantakan, cek breakpoint Phone, bukan hanya Desktop.',
   '# Catatan mentor',
   'Framer adalah pintu masuk tercepat bagi desainer untuk menjual jasa pembuatan website. Pertanyaan wawancara: **"Kapan memilih Framer dibanding membuat situs dengan kode?"** Jawab: untuk landing page dan situs pemasaran yang sering diubah tim non-teknis dan butuh cepat online; untuk aplikasi dengan login, database rumit, dan logika bisnis, lebih cocok dibuat dengan kode.'],
  [('Mengenal area kerja', None, '''┌ Pages / Layers ┬────────── KANVAS ───────────┬ Properti ┐
│ Home           │ [Desktop 1200] [Tablet 810] │ Position │
│ Menu           │ [Phone 390]                 │ Size     │
│ Lokasi         │                             │ Fill     │
└────────────────┴─────────────────────────────┴──────────┘
atas: Insert · Text · Frame · Preview ▶ · Publish''', 'text'),
   ('Shortcut harian', 'Sama banyak dengan alat desain lain.', '''F  frame              T  teks
Ctrl/Cmd+Enter  bungkus jadi stack
Ctrl/Cmd+D  duplikat   Ctrl/Cmd+K  pindah cepat ke halaman/elemen
Ctrl/Cmd+P  preview     Shift+A  stack (auto layout)''', 'text'),
   ('Menerbitkan dan memeriksa', None, '''1. Klik Publish > Update
2. Buka alamat .framer.website di tab penyamaran
3. Cek di ponsel sungguhan, bukan hanya mode preview
4. Bagikan tautan ke klien untuk diperiksa''', 'text')],
  ('Framer dibanding alat lain', ['Alat', 'Kekuatan utama'], [
      ['Framer', 'Desain bebas + animasi + hosting, cepat untuk landing page'],
      ['Webflow', 'Kontrol CSS detail, CMS besar, tim enterprise'],
      ['WordPress', 'Ekosistem plugin luas, perlu hosting sendiri'],
      ['Kode (Next.js, dll.)', 'Bebas penuh, cocok untuk aplikasi dengan login dan database']]),
  nodes=['Framer', 'Publish']),

P('Stack dan Grid untuk tata letak',
  ['**Stack** menyusun isi frame berurutan secara **vertikal** atau **horizontal** dengan jarak (*gap*) dan padding yang tetap; mirip auto layout di Figma atau flexbox di CSS. Saat teks bertambah panjang, stack ikut memanjang tanpa perlu menggeser elemen satu per satu.',
   '**Grid** menyusun isi dalam baris dan kolom, cocok untuk galeri produk atau kartu fitur. Kamu menentukan jumlah kolom, jarak, dan apakah kolom menyesuaikan lebar layar (*fit*) atau tetap.'],
  '''Section "Fitur" dengan Stack dan Grid
▾ Fitur            Stack vertikal, gap 32, padding 80/24, rata tengah
    T Judul        "Kenapa ngopi di Senja?"
    ▾ Daftar Kartu Grid 3 kolom, gap 24, lebar Fill
        ▾ Kartu    Stack vertikal, gap 12, padding 24, radius 16
            ◉ Ikon
            T Nama  "Biji lokal"
            T Isi   "Langsung dari petani Gayo dan Toraja."''', 'text',
  ('Stack menyusun isi berurutan dengan jarak tetap; Grid menyusun isi dalam baris dan kolom.',
   'Stack seperti antrean di kasir yang selalu berjarak sama; Grid seperti rak toko dengan petak-petak sama besar.',
   'Hampir semua section situs modern dibangun dari stack bersarang; desainer yang rapi memakai stack untuk segala hal agar responsif otomatis.'),
  ['Stack punya arah, gap, padding, dan perataan.', 'Lebar elemen bisa Fixed, Fill (memenuhi), atau Fit Content (sesuai isi).', 'Grid cocok untuk kartu yang jumlahnya bisa bertambah.'],
  [q('Pengaturan lebar yang membuat elemen memenuhi ruang induknya?', ['Fill', 'Fixed', 'Fit Content'], 0, 'Fill mengikuti lebar induk; Fit Content mengikuti isi.'),
   q('Susunan yang paling cocok untuk galeri 9 produk?', ['Grid', 'Stack horizontal tanpa wrap', 'Posisi absolut'], 0, 'Grid membagi produk ke baris dan kolom rapi.')],
  [('Gap', 'Jarak tetap antarelemen di dalam stack atau grid.'),
   ('Padding', 'Jarak antara tepi frame dan isinya.'),
   ('Fit Content', 'Ukuran mengikuti isi; makin panjang teks makin besar elemen.')],
  ('Navbar yang tidak rusak saat menu bertambah', 'Pakai stack horizontal dengan jarak otomatis.',
   '''Navbar         Stack horizontal, Distribute: Space Between, padding 16/24
  Logo         Fit Content
  Menu         Stack horizontal, gap 24
    Beranda · Menu · Lokasi · Promo   (menu baru tinggal ditambah)
  Tombol Pesan Fit Content''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Stack di Framer diterjemahkan menjadi CSS **flexbox**, dan Grid menjadi CSS **grid** saat situs diterbitkan. Artinya tata letak yang kamu atur di kanvas sama persis dengan yang dirender browser. Pengaturan Fill sama dengan `flex: 1` atau `width: 100%`, sedangkan Fit Content sama dengan `width: fit-content`.',
   '# Praktik terbaik di industri',
   'Gunakan kelipatan 8 untuk gap dan padding (8, 16, 24, 32, 80) agar ritme jarak konsisten. Batasi lebar maksimum konten (misalnya **Max Width 1200**) agar teks tidak terlalu melebar di layar besar. Hindari posisi absolut kecuali untuk dekorasi seperti lencana atau bentuk latar.',
   '# Kesalahan umum dan cara men-debug',
   'Elemen keluar dari layar di ponsel biasanya karena lebarnya **Fixed** 1200, bukan Fill. Teks yang terpotong biasanya karena tinggi frame Fixed; ubah ke Fit Content. Jika jarak tidak berubah saat gap diubah, kemungkinan elemen itu tidak berada di dalam stack; cek di panel Layers.',
   '# Catatan mentor',
   'Kalau kamu sudah paham auto layout Figma atau flexbox CSS, Stack hanyalah nama lain konsep yang sama. Pertanyaan wawancara: **"Bagaimana kamu memastikan section tetap rapi saat konten bertambah?"** Jawab: membangun dengan stack bersarang, lebar Fill atau Fit Content, tinggi Fit Content, dan max width pada wadah konten.'],
  [('Membuat stack dari elemen yang ada', None, '''1. Pilih judul, teks, dan tombol sekaligus
2. Tekan Ctrl/Cmd+Enter -> menjadi Stack
3. Panel kanan: Direction Vertical, Gap 16, Padding 24
4. Align: Center agar rata tengah''', 'text'),
   ('Mengubah daftar kartu menjadi grid', None, '''1. Pilih frame pembungkus kartu
2. Layout: Grid, Columns 3, Gap 24
3. Lebar kartu: Fill (mengikuti kolom)
4. Duplikat kartu (Ctrl/Cmd+D): kartu ke-4 otomatis turun ke baris baru''', 'text'),
   ('Padanan dengan CSS', 'Berguna saat berdiskusi dengan developer.', '''Stack vertikal gap 16  ->  display:flex; flex-direction:column; gap:16px
Grid 3 kolom gap 24    ->  display:grid; grid-template-columns:repeat(3,1fr); gap:24px
Fill                   ->  flex:1 / width:100%
Fit Content            ->  width:fit-content''', 'css')],
  ('Pengaturan ukuran', ['Pilihan', 'Artinya', 'Contoh pakai'], [
      ['Fixed', 'Ukuran tetap dalam piksel', 'Ikon 24×24, avatar'],
      ['Fill', 'Memenuhi ruang induk', 'Kartu di grid, tombol lebar penuh di ponsel'],
      ['Fit Content', 'Mengikuti isi', 'Tombol, label, tinggi section'],
      ['Relative (%)', 'Persentase dari induk', 'Gambar 50% lebar layar']]),
  nodes=['Stack', 'Grid']),

P('Breakpoint dan desain responsif',
  ['**Breakpoint** adalah versi tata letak untuk lebar layar tertentu. Proyek baru Framer biasanya memiliki **Desktop (1200)**, lalu kamu menambah **Tablet (810)** dan **Phone (390)**. Perubahan di Desktop otomatis menurun ke breakpoint lebih kecil, kecuali properti yang kamu ubah khusus di breakpoint itu.',
   'Di breakpoint ponsel biasanya grid 3 kolom diubah menjadi 1 kolom, stack horizontal menjadi vertikal, ukuran judul dikecilkan, dan menu diganti tombol hamburger.'],
  '''Perubahan per breakpoint pada section Fitur
                Desktop 1200   Tablet 810    Phone 390
Grid kolom      3              2             1
Padding         80 / 24        64 / 24       48 / 16
Judul           48 px          40 px         32 px
Navbar menu     tampil         tampil        disembunyikan, ganti ikon ☰''', 'text',
  ('Breakpoint menyimpan tata letak berbeda untuk lebar layar berbeda.',
   'Seperti satu baju yang punya ukuran S, M, L: modelnya sama, potongannya disesuaikan.',
   'Lebih dari separuh pengunjung situs di Indonesia memakai ponsel, jadi klien akan menilai situsmu dari tampilan ponsel lebih dulu.'),
  ['Perubahan di breakpoint terbesar menurun ke yang lebih kecil.', 'Properti yang diubah di breakpoint kecil ditandai dan tidak ditimpa lagi.', 'Elemen bisa disembunyikan per breakpoint dengan Visible off.'],
  [q('Jika ukuran judul diubah di Desktop, apa yang terjadi di Phone yang belum diubah?', ['Ikut berubah', 'Tidak berubah', 'Judul terhapus'], 0, 'Perubahan menurun ke breakpoint lebih kecil selama belum ditimpa.'),
   q('Cara terbaik menampilkan menu panjang di ponsel?', ['Sembunyikan dan ganti dengan tombol menu', 'Perkecil huruf jadi 8px', 'Biarkan keluar layar'], 0, 'Pola hamburger menjaga tampilan tetap bersih.')],
  [('Override breakpoint', 'Nilai properti yang diubah khusus di satu breakpoint.'),
   ('Visible', 'Saklar untuk menampilkan atau menyembunyikan elemen di breakpoint tertentu.'),
   ('Mobile first', 'Merancang dari layar kecil dulu lalu memperbesar.')],
  ('Hero yang nyaman dibaca di ponsel', 'Ubah arah stack dan urutan elemen.',
   '''Desktop: [Teks + tombol] [Foto]      Stack horizontal
Phone  : [Foto]                       Stack vertikal
         [Teks + tombol]              judul 32px, tombol lebar Fill''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Setiap breakpoint diterjemahkan menjadi **media query** CSS, misalnya `@media (max-width: 809px)`. Browser memilih aturan yang cocok dengan lebar layar saat itu. Karena semua breakpoint berada dalam satu halaman, mesin pencari hanya melihat satu URL, yang baik untuk SEO.',
   '# Praktik terbaik di industri',
   'Rancang isi untuk ponsel dulu (urutan dan teks yang paling penting), lalu tata ulang untuk desktop. Uji di ponsel sungguhan karena jarak jempol dan ukuran huruf terasa berbeda dari kanvas. Tombol minimal tinggi 44 px agar mudah disentuh.',
   '# Kesalahan umum dan cara men-debug',
   'Mengubah sesuatu di Phone lalu heran kenapa perubahan di Desktop tidak lagi menurun: itu karena properti sudah di-*override*. Klik kanan properti lalu **Reset** untuk kembali mengikuti Desktop. Scroll horizontal di ponsel biasanya berasal dari satu elemen berlebar Fixed; cari dengan memilih layer satu per satu.',
   '# Catatan mentor',
   'Klien jarang membuka situsnya di laptop; mereka membukanya di ponsel lalu mengirim tangkapan layar. Pertanyaan wawancara: **"Apa yang kamu ubah dari desktop ke mobile?"** Jawab: jumlah kolom, arah stack, ukuran tipografi, padding, navigasi, dan kadang urutan konten agar pesan utama tetap di atas.'],
  [('Menambah breakpoint', None, '''1. Klik ikon + di samping breakpoint Desktop
2. Pilih Tablet (810) lalu Phone (390)
3. Semua isi Desktop tersalin otomatis
4. Pilih breakpoint Phone sebelum mengubah apa pun''', 'text'),
   ('Mengubah susunan khusus ponsel', None, '''Di breakpoint Phone:
- Grid Fitur: Columns 1
- Hero: Direction Vertical, Align Center
- Judul: 32px
- Menu: Visible off, tampilkan komponen "Menu Ponsel"''', 'text'),
   ('Media query yang dihasilkan', 'Inilah kira-kira CSS yang dibuat Framer.', '''@media (min-width: 1200px) { /* Desktop */ }
@media (min-width: 810px) and (max-width: 1199px) { /* Tablet */ }
@media (max-width: 809px) {
  .fitur-grid { grid-template-columns: 1fr; }
  .judul { font-size: 32px; }
}''', 'css')],
  ('Ukuran breakpoint umum', ['Breakpoint', 'Lebar', 'Perangkat'], [
      ['Desktop', '1200 px ke atas', 'Laptop dan monitor'],
      ['Tablet', '810 sampai 1199 px', 'iPad, tablet Android'],
      ['Phone', 'di bawah 810 px (desain di 390)', 'Ponsel']]),
  nodes=['Breakpoint', 'Responsif']),
]),

M('Komponen dan interaksi', 'Menengah',
  'Komponen dan varian yang bisa dipakai ulang, efek dan animasi, serta CMS untuk blog dan katalog.',
  ['Component', 'Variant', 'Effects', 'CMS'], [
P('Komponen, varian, dan properti',
  ['**Komponen** adalah elemen yang dibuat sekali lalu dipakai di banyak tempat, misalnya tombol, kartu produk, atau navbar. Mengubah komponen utama akan memperbarui semua salinannya (*instance*) di seluruh situs.',
   '**Varian** adalah keadaan berbeda dari satu komponen, seperti tombol **Primary**, **Secondary**, dan **Hover**. **Properti** (variables) membuat isi komponen bisa diganti per salinan: teks label, gambar, tautan, atau saklar tampil.'],
  '''Komponen "Tombol"
Varian       Primary (isi coklat)  |  Secondary (garis)  |  Hover (lebih gelap)
Properti     Label  : teks   "Pesan sekarang"
             Link   : tautan /menu
             Ikon   : saklar tampil/tidak
Interaksi    Primary --(hover)--> Hover, transisi 0.2s''', 'text',
  ('Komponen dipakai ulang; varian menyimpan keadaan; properti mengganti isi per salinan.',
   'Komponen seperti cetakan kue: satu cetakan menghasilkan banyak kue, variannya rasa coklat atau keju, propertinya tulisan di atas kue.',
   'Situs perusahaan bisa punya ratusan tombol; dengan komponen, mengganti warna merek cukup satu kali.'),
  ['Buat komponen dengan Ctrl/Cmd+K atau klik kanan > Create Component.', 'Varian bisa dihubungkan dengan interaksi hover dan tap.', 'Properti membuat satu komponen dipakai dengan isi berbeda.'],
  [q('Apa yang terjadi pada salinan saat komponen utama diubah warnanya?', ['Semua salinan ikut berubah', 'Hanya salinan pertama berubah', 'Tidak ada yang berubah'], 0, 'Instance mengikuti komponen utama.'),
   q('Fitur untuk mengganti teks tombol per salinan tanpa memutus komponen?', ['Properti/variable', 'Detach', 'Group'], 0, 'Properti membuka isi tertentu untuk diubah.')],
  [('Instance', 'Salinan komponen yang mengikuti komponen utama.'),
   ('Variant', 'Keadaan lain dari komponen, misalnya hover atau aktif.'),
   ('Detach', 'Memutus salinan dari komponen sehingga tidak ikut diperbarui.')],
  ('Kartu menu yang isinya diambil dari properti', 'Satu komponen untuk 12 menu.',
   '''Komponen "Kartu Menu"
Properti: Foto (gambar), Nama (teks), Harga (teks), Label Baru (saklar)
Salinan 1: Es Kopi Susu   Rp25.000  Label Baru: on
Salinan 2: Kopi Tubruk    Rp15.000  Label Baru: off
Salinan 3: Matcha Latte   Rp28.000  Label Baru: on''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Setiap komponen Framer sebenarnya adalah **komponen React**. Varian menjadi nilai prop yang menentukan tampilan, dan perpindahan antarvarian dianimasikan otomatis karena Framer membandingkan properti setiap layer di dua varian lalu menghitung transisinya. Properti yang kamu buka muncul sebagai *prop* yang bisa diisi per salinan.',
   '# Praktik terbaik di industri',
   'Jadikan komponen setiap elemen yang muncul lebih dari dua kali. Beri nama varian yang bermakna (`Primary`, `Secondary`, `Disabled`), bukan `Variant 2`. Kumpulkan komponen di satu halaman khusus atau di **Assets** agar tim mudah menemukannya.',
   '# Kesalahan umum dan cara men-debug',
   'Mengedit salinan (*instance*) lalu berharap komponen utama berubah; edit komponen utamanya dengan klik dua kali atau **Edit Component**. Animasi hover tidak jalan biasanya karena interaksi belum ditambahkan di varian utama atau nama layer di dua varian berbeda, sehingga Framer tidak bisa mencocokkannya.',
   '# Catatan mentor',
   'Komponen yang rapi adalah tanda desainer profesional, dan cara berpikirnya sama dengan komponen React. Pertanyaan wawancara: **"Kapan kamu men-detach instance?"** Jawab: hampir tidak pernah; jika butuh bentuk berbeda, lebih baik menambah varian atau properti agar tetap terhubung dengan sistem.'],
  [('Membuat komponen tombol', None, '''1. Buat stack berisi teks "Pesan sekarang", padding 12/24, radius 8
2. Ctrl/Cmd+K atau klik kanan > Create Component
3. Beri nama "Tombol"''', 'text'),
   ('Menambah varian hover', None, '''1. Buka komponen, klik + di samping varian Primary
2. Pilih "Hover", ubah warna isi lebih gelap
3. Di varian Primary: Interactions > Hover > ke varian Hover
4. Transition: Ease, 0.2s''', 'text'),
   ('Membuka properti label', None, '''1. Pilih layer teks di dalam komponen
2. Panel kanan, ikon + di samping Text > Create Variable
3. Beri nama "Label"
4. Di setiap salinan, isi Label sesuai kebutuhan''', 'text')],
  ('Komponen di Framer dan Figma', ['Konsep', 'Framer', 'Figma'], [
      ['Salinan', 'Instance', 'Instance'],
      ['Keadaan', 'Variant + interaksi', 'Variant + prototype'],
      ['Isi yang bisa diganti', 'Variables/Properties', 'Component properties'],
      ['Hasil akhir', 'Komponen React di situs live', 'Desain, perlu dibuat ulang developer']]),
  nodes=['Component', 'Variant']),

P('Efek, animasi, dan interaksi',
  ['Framer terkenal dengan animasinya. **Appear effect** membuat elemen muncul halus saat halaman dibuka atau saat digulir ke layar. **Scroll effect** menggerakkan elemen mengikuti posisi gulir (parallax). **Hover** dan **Press** mengubah tampilan saat disentuh kursor atau jari.',
   'Animasi bisa memakai kurva **Ease** (durasi tetap) atau **Spring** (memantul seperti pegas). Animasi yang baik terasa cepat dan membantu pengguna memahami perubahan, bukan sekadar hiasan.'],
  '''Efek pada section Hero
Judul      Appear: dari opacity 0, y +24 -> 0, durasi 0.6s, delay 0
Subjudul   Appear: sama, delay 0.1s
Tombol     Appear: delay 0.2s; Hover: scale 1.04; Press: scale 0.96
Foto kopi  Scroll: saat digulir, y bergerak -60px (parallax)''', 'text',
  ('Efek di Framer: appear, scroll, hover, dan press, dengan kurva ease atau spring.',
   'Animasi seperti pelayan yang menyajikan menu satu per satu dengan senyum, bukan melempar semua piring sekaligus.',
   'Landing page produk teknologi memakai animasi halus untuk menahan perhatian; tapi animasi berlebihan membuat situs lambat dan melelahkan.'),
  ['Appear effect: muncul saat halaman terbuka atau elemen masuk layar.', 'Delay bertahap (stagger) membuat urutan muncul terasa rapi.', 'Durasi animasi antarmuka umumnya 0.2 sampai 0.6 detik.'],
  [q('Efek yang membuat elemen bergerak mengikuti posisi gulir?', ['Scroll effect', 'Hover effect', 'Press effect'], 0, 'Scroll effect mengikat gerak dengan posisi gulir.'),
   q('Durasi wajar untuk animasi hover tombol?', ['Sekitar 0.2 detik', '3 detik', '10 detik'], 0, 'Interaksi kecil harus terasa instan.')],
  [('Spring', 'Kurva animasi yang meniru pegas, terasa alami dan sedikit memantul.'),
   ('Stagger', 'Memberi jeda bertahap pada beberapa elemen agar muncul berurutan.'),
   ('Reduced motion', 'Pengaturan sistem pengguna untuk meminimalkan animasi.')],
  ('Animasi yang tetap ramah pengguna', 'Hormati pengaturan "kurangi gerakan".',
   '''Aturan tim untuk efek
- Durasi 0.2s untuk hover/press, 0.4–0.6s untuk appear
- Jarak gerak kecil: 16–32px, bukan 300px
- Maksimal 1 efek scroll per section
- Uji dengan "Reduce motion" aktif di ponsel''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Framer memakai pustaka animasi **Motion** (dulu Framer Motion), yang mengubah properti seperti `opacity` dan `transform`. Dua properti ini bisa dianimasikan oleh kartu grafis tanpa menghitung ulang tata letak halaman, sehingga gerakan tetap mulus 60 fps. Appear effect berjalan saat elemen masuk *viewport*, yang dideteksi browser lewat *Intersection Observer*.',
   '# Praktik terbaik di industri',
   'Animasikan `opacity`, posisi, skala, dan rotasi; hindari menganimasikan lebar atau tinggi pada elemen besar. Gunakan pola yang sama di seluruh situs (misalnya semua section muncul dari bawah 24 px) agar terasa satu kesatuan. Pastikan konten tetap terbaca bila animasi dimatikan.',
   '# Kesalahan umum dan cara men-debug',
   'Teks yang lama tidak muncul karena delay terlalu panjang membuat pengunjung mengira situs rusak. Halaman patah-patah di ponsel biasanya karena terlalu banyak efek scroll dan gambar besar sekaligus. Jika efek appear tidak terlihat di Preview, gulir ulang dari atas atau muat ulang halaman, karena efek hanya berjalan sekali.',
   '# Catatan mentor',
   'Animasi menjual, tapi kecepatan situs lebih menjual. Pertanyaan wawancara: **"Bagaimana menyeimbangkan animasi dan performa?"** Jawab: menganimasikan transform dan opacity saja, durasi pendek, jumlah efek terbatas, menghormati reduced motion, dan memeriksa skor performa setelah terbit.'],
  [('Menambah appear effect', None, '''1. Pilih judul Hero
2. Panel kanan > Effects > + Appear
3. Initial: Opacity 0, Offset Y 24
4. Transition: Ease Out, 0.6s
5. Ulangi untuk subjudul dengan delay 0.1s''', 'text'),
   ('Efek hover dan press tombol', None, '''Pilih komponen tombol:
Effects > Hover : Scale 1.04
Effects > Press : Scale 0.96
Transition      : Spring, Stiffness 400, Damping 30''', 'text'),
   ('Parallax dengan scroll effect', None, '''1. Pilih foto latar
2. Effects > + Scroll > Transform
3. Saat section masuk: Y 0 -> saat keluar: Y -60
4. Preview, gulir pelan untuk melihat efeknya''', 'text')],
  ('Jenis efek', ['Efek', 'Pemicu', 'Contoh'], [
      ['Appear', 'Halaman dibuka / elemen masuk layar', 'Judul muncul dari bawah'],
      ['Scroll', 'Posisi gulir', 'Parallax foto'],
      ['Hover', 'Kursor di atas elemen', 'Tombol membesar'],
      ['Press', 'Ditekan/diklik', 'Tombol mengecil sesaat'],
      ['Loop', 'Terus berulang', 'Ikon berputar, marquee logo']]),
  nodes=['Effects', 'Animation']),

P('CMS untuk blog dan katalog',
  ['**CMS** (*Content Management System*) menyimpan isi yang berulang, seperti artikel blog, menu, atau lowongan kerja, dalam sebuah **Collection** berbentuk tabel. Setiap baris adalah satu item, setiap kolom adalah *field*: judul, slug, gambar, tanggal, isi.',
   'Kamu merancang satu halaman **detail** dan satu **daftar** (*Collection List*), lalu Framer membuat halaman untuk setiap item secara otomatis. Tim marketing cukup menambah baris baru, tanpa menyentuh desain.'],
  '''Collection "Menu"
| Nama            | Slug            | Harga  | Kategori | Foto      | Deskripsi                |
| Es Kopi Susu    | es-kopi-susu    | 25000  | Kopi     | eks.jpg   | Espresso, susu, gula aren |
| Kopi Tubruk     | kopi-tubruk     | 15000  | Kopi     | tubruk.jpg| Robusta Lampung diseduh   |
| Matcha Latte    | matcha-latte    | 28000  | Non-kopi | matcha.jpg| Matcha Jepang dan susu    |
Halaman detail otomatis: /menu/es-kopi-susu, /menu/kopi-tubruk, ...''', 'text',
  ('CMS menyimpan isi berulang dalam collection; desain cukup dibuat sekali.',
   'CMS seperti buku menu dengan template halaman yang sama: menambah menu baru cukup mengisi formulir, tidak perlu mendesain halaman baru.',
   'Situs perusahaan yang punya blog, studi kasus, atau lowongan hampir selalu memakai CMS agar tim non-desainer bisa memperbarui isi.'),
  ['Collection berisi item; item berisi field.', 'Slug menjadi alamat halaman detail.', 'Collection List bisa difilter, diurutkan, dan dibatasi jumlahnya.'],
  [q('Field yang menentukan alamat halaman detail item CMS?', ['Slug', 'Judul', 'Gambar'], 0, 'Slug dipakai di URL, misalnya /blog/cara-seduh-v60.'),
   q('Komponen yang menampilkan banyak item CMS di satu halaman?', ['Collection List', 'Breakpoint', 'Appear effect'], 0, 'Collection List mengulang desain untuk setiap item.')],
  [('Collection', 'Kumpulan item sejenis, seperti tabel.'),
   ('Field', 'Satu jenis data dalam item: teks, gambar, tanggal, tautan.'),
   ('Slug', 'Bagian alamat URL yang unik dan ramah dibaca, tanpa spasi.')],
  ('Blog dengan filter kategori', 'Satu desain, banyak artikel.',
   '''Collection "Artikel": Judul, Slug, Tanggal, Kategori, Sampul, Isi (rich text)
Halaman /blog         Collection List, urut Tanggal terbaru, 9 item
Halaman /blog/:slug   detail: Sampul, Judul, Tanggal, Isi
Section "Terkait"     Collection List, filter Kategori = item ini, 3 item''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Saat diterbitkan, Framer membuat halaman HTML untuk setiap item CMS terlebih dahulu (*static generation*). Karena halaman sudah jadi sebelum diminta, pengunjung dan mesin pencari mendapat isi lengkap dengan cepat. Setiap perubahan isi CMS membutuhkan **Publish** ulang agar halaman dibangun kembali.',
   '# Praktik terbaik di industri',
   'Rancang field dulu sebelum mendesain: apa saja yang selalu ada di setiap item. Buat slug pendek dan bermakna, isi field **SEO title** dan **meta description** per item, dan beri teks alternatif untuk gambar. Gunakan plugin impor CSV atau Notion/Google Sheets bila data sudah ada di tempat lain.',
   '# Kesalahan umum dan cara men-debug',
   'Item baru tidak muncul online karena belum Publish ulang atau item masih berstatus **Draft**. Halaman detail kosong biasanya karena teks di desain tidak dihubungkan ke field (masih teks statis). Mengganti slug setelah situs diindeks Google memutus tautan lama; tambahkan **redirect** dari slug lama ke yang baru.',
   '# Catatan mentor',
   'Klien sangat menghargai situs yang bisa mereka isi sendiri, karena mereka tidak perlu membayar setiap kali menambah artikel. Pertanyaan wawancara: **"Bagaimana merancang struktur CMS untuk situs berita kecil?"** Jawab: collection Artikel dan Penulis, field judul, slug, ringkasan, sampul, isi, kategori, tanggal, dan penulis sebagai referensi ke collection Penulis.'],
  [('Membuat collection', None, '''1. Panel kiri > CMS > + New Collection "Menu"
2. Tambah field: Nama (Text), Harga (Number), Kategori (Option),
   Foto (Image), Deskripsi (Formatted Text)
3. Isi 6 item contoh''', 'text'),
   ('Menampilkan daftar', None, '''1. Insert > CMS > Collection List, pilih "Menu"
2. Desain satu kartu di dalamnya
3. Hubungkan teks Nama ke field Nama (klik + > Nama)
4. Filter: Kategori = Kopi, Sort: Harga naik, Limit: 6''', 'text'),
   ('Halaman detail per item', None, '''1. Pages > + > CMS Page, pilih collection "Menu"
2. Alamat otomatis /menu/:slug
3. Hubungkan judul, foto, harga, dan deskripsi
4. Pengaturan SEO: Title = Nama + " | Kedai Kopi Senja"''', 'text')],
  ('Tipe field CMS', ['Tipe', 'Dipakai untuk'], [
      ['Text', 'Judul, nama, slug'],
      ['Formatted Text', 'Isi artikel dengan heading dan daftar'],
      ['Image / File', 'Sampul, foto produk, PDF'],
      ['Number / Date', 'Harga, tanggal terbit'],
      ['Option', 'Kategori tetap'],
      ['Reference', 'Menghubungkan ke collection lain, misalnya Penulis']]),
  nodes=['CMS', 'Collection']),
]),

M('Framer lanjutan', 'Lanjutan',
  'Komponen kode React, code override, SEO, domain, dan alur kerja dari Figma ke Framer.',
  ['Code Component', 'Override', 'SEO', 'Domain'], [
P('Komponen kode dengan React',
  ['Ketika elemen bawaan tidak cukup, Framer mengizinkan **code component**: komponen React yang kamu tulis dengan TypeScript (TSX). Contohnya penghitung waktu promo, kalkulator ongkir, atau widget yang mengambil data dari API.',
   'Fungsi `addPropertyControls` membuat properti komponen muncul di panel kanan, sehingga desainer lain bisa mengubah teks, warna, atau angka tanpa membuka kode.'],
  '''import { addPropertyControls, ControlType } from "framer"

export default function Lencana(props) {
    const { teks, warna } = props
    return (
        <div style={{ padding: "4px 12px", borderRadius: 999,
                      background: warna, color: "white", fontWeight: 600 }}>
            {teks}
        </div>
    )
}

addPropertyControls(Lencana, {
    teks: { type: ControlType.String, defaultValue: "Baru" },
    warna: { type: ControlType.Color, defaultValue: "#8B5E3C" },
})''', 'tsx',
  ('Code component adalah komponen React di dalam Framer, dengan properti yang bisa diatur di panel.',
   'Seperti memesan perabot custom ke tukang kayu ketika toko tidak menjual bentuk yang kamu mau, lalu perabotnya tetap bisa dicat sesukamu.',
   'Agensi Framer sering punya satu developer yang menulis code component untuk kebutuhan khusus klien, sementara desainer menyusun halaman.'),
  ['Code component ditulis di Assets > Code > New Component.', 'Komponen diekspor sebagai export default function.', 'addPropertyControls menambah kontrol di panel kanan.'],
  [q('Fungsi yang membuat properti code component muncul di panel Framer?', ['addPropertyControls', 'useState', 'console.log'], 0, 'addPropertyControls mendaftarkan kontrol properti.'),
   q('Bahasa yang dipakai untuk code component Framer?', ['React dengan TypeScript/TSX', 'PHP', 'Python'], 0, 'Framer dibangun di atas React.')],
  [('TSX', 'TypeScript dengan sintaks JSX untuk menulis komponen React.'),
   ('ControlType', 'Jenis kontrol properti: String, Number, Color, Boolean, Image, Enum.'),
   ('Props', 'Data yang dikirim ke komponen dari luar.')],
  ('Hitung mundur promo', 'Komponen dengan state dan efek waktu.',
   '''import { useEffect, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

export default function HitungMundur({ berakhir }) {
    const [sisa, setSisa] = useState(0)
    useEffect(() => {
        const t = setInterval(() => setSisa(Math.max(0, new Date(berakhir).getTime() - Date.now())), 1000)
        return () => clearInterval(t)
    }, [berakhir])
    const jam = Math.floor(sisa / 3600000)
    const menit = Math.floor((sisa % 3600000) / 60000)
    return <div>Promo berakhir dalam {jam} jam {menit} menit</div>
}

addPropertyControls(HitungMundur, {
    berakhir: { type: ControlType.Date, defaultValue: "2026-12-31T23:59:00" },
})''', 'tsx'),
  ['# Cara kerjanya di balik layar',
   'Code component dikompilasi Framer di browser dan diperlakukan sama seperti komponen visual: bisa diletakkan di stack, diberi ukuran Fill, dan dipakai di varian. Saat diterbitkan, kodenya dibundel bersama situs dan dirender di server lebih dulu, lalu "dihidupkan" di browser (*hydration*) agar interaksinya berjalan.',
   '# Praktik terbaik di industri',
   'Buat komponen kecil dengan satu tugas, beri nilai bawaan (`defaultValue`) yang masuk akal, dan pakai properti untuk semua yang mungkin diubah desainer. Hindari mengakses `window` di luar `useEffect`, karena saat dirender di server objek itu belum ada. Simpan kunci API rahasia di server, bukan di code component.',
   '# Kesalahan umum dan cara men-debug',
   'Error **window is not defined** muncul karena kode browser berjalan saat render di server; pindahkan ke `useEffect`. Komponen tidak punya ukuran di kanvas karena belum diberi lebar atau tinggi; tambahkan anotasi ukuran bawaan atau atur Fill. Lihat pesan error di panel kode dan konsol browser saat Preview.',
   '# Catatan mentor',
   'Kemampuan menulis code component membuatmu jauh lebih bernilai dibanding desainer Framer biasa. Pertanyaan wawancara: **"Apa bedanya code component dan code override?"** Jawab: code component membuat elemen baru dari nol, sedangkan override mengubah perilaku elemen yang sudah ada di kanvas.'],
  [('Membuat code component baru', None, '''1. Panel Assets > Code > + New Code File
2. Pilih "New Component", beri nama Lencana.tsx
3. Tempel kode, simpan (Ctrl/Cmd+S)
4. Seret Lencana dari Assets ke kanvas''', 'text'),
   ('Jenis kontrol yang sering dipakai', None, '''addPropertyControls(Kartu, {
    judul:  { type: ControlType.String, defaultValue: "Judul" },
    jumlah: { type: ControlType.Number, defaultValue: 3, min: 1, max: 9 },
    aktif:  { type: ControlType.Boolean, defaultValue: true },
    gaya:   { type: ControlType.Enum, options: ["terang", "gelap"] },
    foto:   { type: ControlType.ResponsiveImage },
})''', 'tsx'),
   ('Mengambil data dari API dengan aman', 'fetch dijalankan di browser setelah komponen tampil.', '''useEffect(() => {
    fetch("https://api.example.com/menu")
        .then((r) => r.json())
        .then((data) => setMenu(data))
        .catch(() => setGagal(true))
}, [])''', 'tsx')],
  ('ControlType yang umum', ['ControlType', 'Tampil di panel sebagai'], [
      ['String', 'Kolom teks'],
      ['Number', 'Angka dengan slider'],
      ['Boolean', 'Saklar ya/tidak'],
      ['Color', 'Pemilih warna'],
      ['Enum', 'Daftar pilihan'],
      ['ResponsiveImage', 'Unggah gambar']]),
  nodes=['Code Component', 'React']),

P('Code override untuk perilaku khusus',
  ['**Code override** adalah fungsi kecil yang "membungkus" elemen di kanvas untuk menambah perilaku: misalnya tombol yang menambah angka keranjang, teks yang menampilkan tanggal hari ini, atau kartu yang berputar saat diklik.',
   'Override ditulis sebagai fungsi berawalan `with`, menerima komponen asli, lalu mengembalikan komponen yang sama dengan properti tambahan. Kamu memasangnya di panel kanan bagian **Code Overrides**.'],
  '''import type { ComponentType } from "react"
import { createStore } from "https://framer.com/m/framer/store.js@^1.0.0"

const useKeranjang = createStore({ jumlah: 0 })

export function withTambahKeranjang(Component): ComponentType {
    return (props) => {
        const [k, setK] = useKeranjang()
        return <Component {...props} onClick={() => setK({ jumlah: k.jumlah + 1 })} />
    }
}

export function withJumlahKeranjang(Component): ComponentType {
    return (props) => {
        const [k] = useKeranjang()
        return <Component {...props} text={`Keranjang (${k.jumlah})`} />
    }
}''', 'tsx',
  ('Code override menambah perilaku pada elemen yang sudah ada di kanvas.',
   'Override seperti memasang remote ke lampu yang sudah terpasang: lampunya tetap sama, hanya cara menyalakannya bertambah.',
   'Override dipakai untuk interaksi kecil yang tidak tersedia di panel, seperti berbagi data antar elemen atau mengirim event analitik.'),
  ['Nama override berawalan with.', 'Override menerima Component dan mengembalikan komponen baru.', 'createStore berbagi data antar beberapa override.'],
  [q('Apa yang dikembalikan sebuah code override?', ['Komponen yang sama dengan properti tambahan', 'Gambar PNG', 'Halaman baru'], 0, 'Override membungkus komponen asli.'),
   q('Bagaimana dua elemen berbeda berbagi angka keranjang?', ['Memakai store bersama (createStore)', 'Menyalin teks manual', 'Membuat dua halaman'], 0, 'Store menyimpan state yang dibaca kedua override.')],
  [('Override', 'Fungsi yang mengubah properti atau perilaku elemen kanvas.'),
   ('Store', 'Tempat menyimpan data bersama yang bisa dibaca beberapa override.'),
   ('Higher-order component', 'Fungsi yang menerima komponen dan mengembalikan komponen baru.')],
  ('Mengirim event analitik saat tombol diklik', 'Mengukur tombol mana yang paling sering dipakai.',
   '''import type { ComponentType } from "react"

export function withLacakKlik(Component): ComponentType {
    return (props) => (
        <Component {...props} onClick={(e) => {
            window.dataLayer?.push({ event: "klik_pesan", lokasi: "hero" })
            props.onClick?.(e)
        }} />
    )
}''', 'tsx'),
  ['# Cara kerjanya di balik layar',
   'Override adalah pola **higher-order component** di React. Framer memanggil fungsimu dengan komponen elemen yang dipilih, lalu merender komponen hasilnya. Karena kamu menyebarkan `{...props}`, semua pengaturan dari kanvas tetap ada, dan kamu hanya menambah atau menimpa properti tertentu seperti `onClick`, `text`, atau `animate`.',
   '# Praktik terbaik di industri',
   'Selalu teruskan `{...props}` agar desain asli tidak hilang, dan panggil `props.onClick` lama bila menimpanya. Kumpulkan override sejenis dalam satu file (misalnya `Keranjang.tsx`). Jika override mulai rumit, pertimbangkan membuat code component penuh.',
   '# Kesalahan umum dan cara men-debug',
   'Lupa menyebarkan `{...props}` sehingga elemen kehilangan ukuran dan gaya. Override tidak muncul di daftar karena nama fungsinya tidak diekspor atau tidak berawalan `with`. Override hanya berjalan di **Preview** dan situs terbit, bukan di kanvas, jadi uji di Preview.',
   '# Catatan mentor',
   'Override adalah jembatan pertama dari desain ke logika. Pertanyaan wawancara: **"Kenapa override harus meneruskan props?"** Jawab: karena props berisi semua pengaturan desain dari kanvas; tanpa itu elemen kehilangan tampilan aslinya.'],
  [('Membuat file override', None, '''1. Assets > Code > + New Code File > "New Override"
2. Beri nama Keranjang.tsx
3. Tulis fungsi withTambahKeranjang dan withJumlahKeranjang''', 'text'),
   ('Memasang override', None, '''1. Pilih tombol "Tambah ke keranjang"
2. Panel kanan > Code Overrides > File: Keranjang, Override: withTambahKeranjang
3. Pilih teks keranjang di navbar > withJumlahKeranjang
4. Preview, klik tombol: angka bertambah''', 'text'),
   ('Override sederhana: tanggal hari ini', None, '''import type { ComponentType } from "react"

export function withTanggalHariIni(Component): ComponentType {
    return (props) => {
        const t = new Date().toLocaleDateString("id-ID", { dateStyle: "long" })
        return <Component {...props} text={`Hari ini: ${t}`} />
    }
}''', 'tsx')],
  ('Override atau code component?', ['Kebutuhan', 'Pilih'], [
      ['Menambah klik/animasi pada elemen yang ada', 'Code override'],
      ['Mengganti teks secara dinamis', 'Code override'],
      ['Widget baru (peta, kalkulator, hitung mundur)', 'Code component'],
      ['Elemen yang dipakai ulang dengan properti di panel', 'Code component']]),
  nodes=['Override', 'React']),

P('SEO, domain, dan menerbitkan situs',
  ['Situs yang bagus tidak berguna bila tidak ditemukan. Di **Site Settings** dan pengaturan tiap halaman, Framer menyediakan **title**, **meta description**, gambar **Open Graph** untuk pratinjau di WhatsApp dan media sosial, favicon, serta pengaturan bahasa.',
   'Untuk memakai domain sendiri seperti `kedaisenja.id`, kamu perlu paket berbayar lalu menambahkan domain di **Settings > Domains** dan mengatur DNS sesuai petunjuk. Framer otomatis memasang SSL (https), membuat **sitemap.xml**, dan menyediakan pengaturan **redirect**.'],
  '''Checklist SEO per halaman
Title             Kedai Kopi Senja | Kopi Nusantara di Medan   (≤ 60 karakter)
Meta description  Kopi lokal disangrai harian, buka 08.00–22.00, pesan antar
                  se-Medan. Lihat menu dan promo minggu ini.   (≤ 160 karakter)
Open Graph image  1200 × 630 px, logo + foto kopi
URL               /menu   (pendek, huruf kecil, pakai tanda hubung)
Heading           satu H1 per halaman, lalu H2 untuk section
Gambar            alt text bermakna, ukuran wajar''', 'text',
  ('Atur title, meta description, gambar OG, dan domain agar situs ditemukan dan dipercaya.',
   'SEO seperti papan nama toko yang jelas: orang yang lewat langsung tahu apa yang dijual dan mau masuk.',
   'Klien bisnis lokal selalu bertanya "kenapa situs saya tidak muncul di Google?"; desainer Framer yang paham SEO dasar lebih mudah mendapat proyek.'),
  ['Setiap halaman butuh title dan meta description unik.', 'Gunakan satu H1 per halaman dengan tag heading yang benar.', 'Domain sendiri disambungkan lewat pengaturan DNS.'],
  [q('Ukuran gambar Open Graph yang umum?', ['1200 × 630 px', '100 × 100 px', '4000 × 4000 px'], 0, '1200×630 tampil baik di media sosial dan aplikasi chat.'),
   q('Panjang ideal meta description?', ['Sekitar 150–160 karakter', '10 karakter', '1000 karakter'], 0, 'Lebih panjang akan terpotong di hasil pencarian.')],
  [('Meta description', 'Ringkasan halaman yang sering tampil di hasil pencarian Google.'),
   ('DNS', 'Sistem yang menghubungkan nama domain ke server.'),
   ('Redirect 301', 'Pengalihan permanen dari alamat lama ke alamat baru.')],
  ('Memindahkan situs lama ke Framer tanpa kehilangan pengunjung', 'Pasang redirect untuk setiap alamat lama.',
   '''Settings > Redirects
/produk.html        ->  /menu          (301)
/blog/?p=12         ->  /blog/cara-seduh-v60
/tentang-kami.php   ->  /tentang''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Mesin pencari mengirim program perayap (*crawler*) yang membaca HTML halamanmu. Karena Framer merender halaman di server, crawler langsung mendapat teks, judul, dan tautan. Sitemap memberi daftar semua halaman agar tidak ada yang terlewat. Saat domain disambungkan, DNS mengarahkan nama domain ke server Framer, lalu sertifikat SSL dibuat otomatis.',
   '# Praktik terbaik di industri',
   'Tulis title dengan kata kunci utama dan nama merek, satu H1 per halaman, struktur heading berurutan, alt text pada gambar, dan alamat URL yang pendek. Daftarkan situs ke **Google Search Console** dan kirim sitemap. Untuk bisnis lokal, buat juga profil Google Business.',
   '# Kesalahan umum dan cara men-debug',
   'Semua halaman memakai title yang sama sehingga Google bingung. Judul besar dibuat dari teks biasa, bukan Heading 1. Domain belum aktif karena DNS belum menyebar; tunggu hingga beberapa jam dan periksa ulang rekamannya. Gambar raksasa membuat halaman lambat; Framer mengoptimalkan gambar, tapi tetap unggah ukuran wajar.',
   '# Catatan mentor',
   'Serahkan checklist SEO dan cara menambah artikel kepada klien saat serah terima; itu meningkatkan kepercayaan dan peluang proyek lanjutan. Pertanyaan wawancara: **"Apa tiga hal SEO yang selalu kamu cek sebelum situs terbit?"** Jawab: title dan meta description unik, struktur heading yang benar, dan kecepatan serta tampilan ponsel.'],
  [('Mengisi SEO halaman', None, '''1. Pilih halaman di panel Pages > ikon gerigi
2. Isi Title dan Description
3. Unggah Social Preview (1200×630)
4. Pastikan judul utama memakai Tag: Heading 1''', 'text'),
   ('Menyambungkan domain sendiri', 'Contoh rekaman DNS; ikuti angka yang ditampilkan Framer.', '''Settings > Domains > Add "kedaisenja.id"
Di pengelola domain (Niagahoster, Rumahweb, dll.):
Tipe  Nama  Nilai
A     @     (alamat IP dari Framer)
CNAME www   (target dari Framer)
Tunggu status "Connected", SSL aktif otomatis''', 'text'),
   ('Daftar periksa sebelum terbit', None, '''[ ] Title dan description semua halaman
[ ] Favicon dan gambar OG
[ ] Tampilan Phone dan Tablet
[ ] Semua tombol dan tautan berfungsi
[ ] Form terhubung ke email/Sheets
[ ] Redirect alamat lama
[ ] Google Search Console + sitemap''', 'text')],
  ('Pengaturan situs penting', ['Pengaturan', 'Fungsi'], [
      ['Title & Description', 'Tampil di hasil pencarian'],
      ['Social preview (OG)', 'Pratinjau saat tautan dibagikan'],
      ['Favicon', 'Ikon di tab browser'],
      ['Redirects', 'Mengalihkan alamat lama'],
      ['Custom code', 'Menyisipkan skrip analitik di head/body'],
      ['Localization', 'Versi situs dalam bahasa lain']]),
  nodes=['SEO', 'Domain']),
]),

M('Framer profesional', 'Profesional',
  'Dari desain Figma ke Framer, proyek landing page lengkap dengan AI, serta menjual template dan membangun portofolio.',
  ['Figma to Framer', 'AI', 'Proyek', 'Karier'], [
P('Alur kerja dari Figma ke Framer',
  ['Banyak tim merancang di **Figma** lalu membangun situs di **Framer**. Plugin resmi **Figma to Framer** menyalin frame Figma (lengkap dengan auto layout, teks, dan gambar) ke Framer sebagai stack yang bisa diedit. Setelah itu kamu menambahkan breakpoint, efek, CMS, dan komponen.',
   'Kunci keberhasilannya ada di file Figma yang rapi: auto layout di semua bagian, nama layer jelas, dan styles warna serta teks. File yang berantakan akan menghasilkan situs yang berantakan pula.'],
  '''Alur kerja tim
1. Figma: wireframe -> desain final -> disetujui klien
2. Figma: pastikan auto layout, styles, dan komponen rapi
3. Plugin "Figma to Framer" > Copy to Framer
4. Framer: tempel (Ctrl/Cmd+V) ke breakpoint Desktop
5. Framer: tambah breakpoint Tablet dan Phone
6. Framer: efek, CMS, SEO, lalu Publish''', 'text',
  ('Desain di Figma, salin ke Framer dengan plugin, lalu tambahkan responsif dan interaksi.',
   'Seperti arsitek yang menggambar denah (Figma) lalu kontraktor membangun rumahnya (Framer); denah yang jelas membuat pembangunan cepat.',
   'Agensi memakai pola ini karena klien terbiasa menyetujui desain di Figma, sementara situs live dikerjakan di Framer.'),
  ['File Figma harus memakai auto layout agar tersalin menjadi stack.', 'Styles warna dan teks dibuat ulang sebagai styles Framer.', 'Breakpoint dan efek ditambahkan setelah impor.'],
  [q('Fitur Figma yang membuat hasil impor ke Framer menjadi stack responsif?', ['Auto layout', 'Komentar', 'FigJam'], 0, 'Auto layout diterjemahkan menjadi stack.'),
   q('Apa yang biasanya ditambahkan setelah impor dari Figma?', ['Breakpoint, efek, CMS, SEO', 'Tidak ada, langsung terbit', 'Mengulang desain dari nol'], 0, 'Impor membawa tampilan; responsif dan fungsi ditambahkan di Framer.')],
  [('Plugin Figma to Framer', 'Plugin resmi untuk menyalin desain Figma ke Framer.'),
   ('Handoff', 'Serah terima desain ke tahap pembangunan.'),
   ('Design token', 'Nilai desain bernama (warna, ukuran huruf) yang dipakai konsisten.')],
  ('Menyamakan styles Figma dan Framer', 'Agar perubahan merek mudah dilakukan.',
   '''Figma Styles            ->  Framer Styles
Color/Primary #8B5E3C   ->  Color "Primary"
Color/Text    #1F1A17   ->  Color "Text"
Heading/H1 Fraunces 48  ->  Text style "H1" (Desktop 48, Phone 32)
Body/Regular 16         ->  Text style "Body"''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Plugin membaca struktur node Figma (frame, auto layout, teks, isi gambar) lalu menyalinnya ke clipboard dalam format yang dipahami Framer. Auto layout menjadi stack dengan gap dan padding yang sama, teks membawa huruf dan ukurannya, dan gambar diunggah ulang. Efek, prototipe, dan varian rumit biasanya perlu dibuat ulang.',
   '# Praktik terbaik di industri',
   'Sepakati dengan desainer bahwa semua frame memakai auto layout dan styles. Salin per section, bukan satu halaman raksasa, agar mudah diperiksa. Setelah impor, ubah elemen berulang menjadi komponen Framer dan tautkan warna ke styles Framer.',
   '# Kesalahan umum dan cara men-debug',
   'Elemen berposisi absolut di Figma tersalin sebagai posisi absolut juga, sehingga berantakan di ponsel; perbaiki menjadi stack. Font tidak tampil karena belum tersedia di Framer; unggah atau pilih Google Fonts yang sama. Gambar buram karena diekspor kecil; ganti dengan versi resolusi tinggi.',
   '# Catatan mentor',
   'Menguasai Figma dan Framer sekaligus membuatmu bisa menangani proyek dari desain sampai situs live sendirian. Pertanyaan wawancara: **"Apa yang kamu siapkan di Figma sebelum dipindah ke Framer?"** Jawab: auto layout di semua frame, styles warna dan teks, komponen untuk elemen berulang, nama layer jelas, dan aset gambar beresolusi cukup.'],
  [('Menyalin dari Figma', None, '''1. Figma: pilih frame section Hero
2. Plugins > Figma to Framer > Copy to Framer
3. Framer: pilih breakpoint Desktop, tekan Ctrl/Cmd+V
4. Ulangi per section''', 'text'),
   ('Merapikan setelah impor', None, '''- Ubah posisi absolut menjadi stack
- Tautkan warna ke Color Styles
- Jadikan tombol dan kartu komponen
- Atur lebar konten Max Width 1200, Fill''', 'text'),
   ('Membagi tanggung jawab di tim', None, '''Desainer UI   : Figma, styles, komponen
Desainer Web  : impor ke Framer, responsif, efek
Penulis/SEO   : isi CMS, title, description
Developer     : code component dan integrasi khusus''', 'text')],
  ('Yang tersalin dan yang dibuat ulang', ['Unsur Figma', 'Hasil di Framer'], [
      ['Auto layout', 'Stack (tersalin)'],
      ['Teks dan font', 'Teks (tersalin, font harus tersedia)'],
      ['Gambar', 'Gambar (tersalin)'],
      ['Styles', 'Perlu dibuat sebagai styles Framer'],
      ['Prototype/animasi', 'Dibuat ulang dengan effects'],
      ['Responsif', 'Dibuat dengan breakpoint']]),
  nodes=['Figma', 'Framer']),

P('Proyek: landing page kedai kopi dengan bantuan AI',
  ['Saatnya membangun proyek lengkap: landing page "Kedai Kopi Senja" dengan navbar, hero, menu dari CMS, testimoni, lokasi, dan formulir reservasi. Kamu boleh memakai fitur AI Framer seperti **Wireframer** untuk membuat kerangka dari prompt dan **Workshop** untuk membuat komponen interaktif dari deskripsi, tapi keputusan desain tetap di tanganmu.',
   'Proyek ini menggabungkan semua yang sudah dipelajari: stack, grid, breakpoint, komponen, efek, CMS, override, dan SEO.'],
  '''Rencana proyek "Kedai Kopi Senja"
Halaman      Beranda, Menu (CMS), Detail Menu, Tentang, Reservasi
Komponen     Navbar, Tombol (3 varian), Kartu Menu, Testimoni, Footer
CMS          Menu (12 item), Testimoni (6 item)
Efek         Appear bertahap di setiap section, hover tombol
Form         Reservasi: nama, WhatsApp, tanggal, jumlah orang
SEO          title/description per halaman, OG image, sitemap
Target       Lighthouse Performance ≥ 90 di ponsel''', 'text',
  ('Proyek akhir menggabungkan tata letak, komponen, CMS, efek, form, dan SEO dalam satu situs live.',
   'Seperti membuka kedai sungguhan: dekorasi, menu, kasir, dan papan nama harus siap di hari yang sama.',
   'Proyek seperti ini adalah isi portofolio terbaik karena bisa dibuka langsung oleh calon klien.'),
  ['Mulai dari rencana halaman dan komponen.', 'Gunakan AI untuk mempercepat kerangka, lalu sunting.', 'Uji di ponsel dan ukur kecepatan sebelum dibagikan.'],
  [q('Peran yang tepat untuk AI seperti Wireframer di proyek ini?', ['Mempercepat kerangka awal yang lalu disunting', 'Mengganti semua keputusan desain', 'Menghapus kebutuhan uji ponsel'], 0, 'AI membantu, desainer tetap bertanggung jawab atas hasil.'),
   q('Data apa yang paling cocok disimpan di CMS pada proyek ini?', ['Daftar menu dan testimoni', 'Logo', 'Warna merek'], 0, 'Isi berulang yang sering diperbarui masuk CMS.')],
  [('Wireframer', 'Fitur AI Framer yang membuat kerangka halaman dari prompt.'),
   ('Workshop', 'Fitur AI Framer untuk membuat komponen interaktif dari deskripsi.'),
   ('Lighthouse', 'Alat pengukur performa, aksesibilitas, dan SEO halaman web.')],
  ('Prompt AI yang terarah', 'Prompt spesifik menghasilkan kerangka yang lebih berguna.',
   '''Prompt Wireframer:
"Landing page kedai kopi lokal di Medan bernama Kedai Kopi Senja.
Section: navbar, hero dengan tombol Pesan via WhatsApp, 3 keunggulan,
menu unggulan 6 kartu, testimoni, peta lokasi, footer jam buka.
Nuansa hangat, warna coklat dan krem, huruf serif untuk judul."

Setelah jadi: ganti teks dengan isi asli, terapkan styles merek,
ubah kartu menu menjadi Collection List dari CMS.''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Fitur AI Framer menghasilkan layer biasa (stack, teks, gambar) di kanvas, bukan gambar mati, sehingga semuanya bisa diedit. Formulir bawaan Framer mengirim isian ke email atau layanan lain melalui integrasi. Saat terbit, semua halaman CMS dibangun, gambar dioptimalkan ke beberapa ukuran, dan situs disebar ke CDN.',
   '# Praktik terbaik di industri',
   'Bekerja per tahap: rencana, kerangka, gaya visual, isi, interaksi, responsif, SEO, uji. Simpan versi sebelum perubahan besar. Minta satu teman mencoba memesan lewat situsmu di ponsel dan catat di mana mereka bingung.',
   '# Kesalahan umum dan cara men-debug',
   'Langsung memoles animasi sebelum isi dan struktur selesai, sehingga harus diulang. Memakai teks hasil AI apa adanya tanpa disesuaikan dengan merek. Lupa menguji form, sehingga reservasi tidak pernah sampai; kirim satu isian uji dan pastikan email masuk.',
   '# Catatan mentor',
   'Perekrut dan klien lebih percaya pada situs live yang bisa diklik daripada tangkapan layar. Pertanyaan wawancara: **"Ceritakan proses proyek Framer terbaikmu."** Jawab dengan urutan: masalah klien, rencana halaman, keputusan desain, cara kamu memakai CMS dan AI, hasil uji, dan dampaknya (misalnya reservasi bertambah).'],
  [('Tahap 1: rencana dan kerangka', None, '''1. Tulis daftar halaman dan section
2. Wireframer atau susun manual dengan Insert > Layout
3. Tentukan styles: Primary #8B5E3C, Krem #F6EFE6, H1 Fraunces''', 'text'),
   ('Tahap 2: isi, komponen, dan CMS', None, '''1. Buat komponen Navbar, Tombol, Kartu Menu
2. CMS Menu: 12 item dengan foto, harga, kategori
3. Beranda: Collection List 6 menu unggulan
4. Form Reservasi: kirim ke email pemilik''', 'text'),
   ('Tahap 3: poles, uji, terbit', None, '''1. Appear effect bertahap, hover tombol
2. Breakpoint Tablet dan Phone
3. SEO setiap halaman + OG image
4. Publish, uji di ponsel, ukur dengan Lighthouse
5. Perbaiki gambar besar jika skor < 90''', 'text')],
  ('Rubrik penilaian proyek', ['Aspek', 'Ciri hasil yang baik'], [
      ['Tata letak', 'Semua section memakai stack/grid, rapi di 3 breakpoint'],
      ['Komponen', 'Elemen berulang adalah komponen dengan varian'],
      ['CMS', 'Menu dan testimoni bisa ditambah tanpa mendesain ulang'],
      ['Interaksi', 'Efek halus, cepat, tidak mengganggu'],
      ['SEO dan performa', 'Title unik, OG image, Lighthouse ≥ 90']]),
  nodes=['Proyek', 'AI']),

P('Menjual template, jasa, dan membangun portofolio',
  ['Ada tiga jalur penghasilan dengan Framer: **jasa pembuatan situs** untuk klien, **menjual template** di Framer Marketplace, dan bekerja sebagai **desainer web** di agensi atau startup. Ketiganya membutuhkan portofolio berupa situs live yang bisa dibuka.',
   'Portofolio terbaik dibuat dengan Framer itu sendiri: halaman utama singkat, 3 sampai 5 studi kasus, tentang kamu, dan cara menghubungi. Setiap studi kasus menjelaskan masalah, proses, dan hasil, bukan hanya gambar.'],
  '''Struktur situs portofolio
/                Halo, saya Sari, desainer web Framer di Medan
                 3 proyek unggulan + tombol "Diskusi proyek"
/proyek/:slug    (CMS) Masalah · Proses · Solusi · Hasil · Tautan live
/tentang         pengalaman, alat, sertifikat
/kontak          form + WhatsApp + email''', 'text',
  ('Portofolio berupa situs live dengan studi kasus adalah kunci mendapat klien dan pekerjaan.',
   'Portofolio seperti etalase toko: orang memutuskan masuk atau tidak hanya dari beberapa detik melihatnya.',
   'Desainer Framer di Indonesia banyak mendapat klien luar negeri lewat marketplace template, LinkedIn, dan platform freelance.'),
  ['Studi kasus menjelaskan masalah, proses, dan hasil.', 'Template di marketplace harus rapi, responsif, dan terdokumentasi.', 'Tentukan harga berdasarkan lingkup, bukan jam saja.'],
  [q('Isi studi kasus yang paling meyakinkan?', ['Masalah, proses, solusi, dan hasil terukur', 'Hanya satu gambar besar', 'Daftar alat yang dipakai'], 0, 'Klien ingin tahu cara kamu berpikir dan dampaknya.'),
   q('Syarat penting template yang dijual?', ['Responsif, rapi, memakai komponen dan styles', 'Hanya versi desktop', 'Memakai gambar berhak cipta orang lain'], 0, 'Pembeli harus bisa langsung menyesuaikan template.')],
  [('Studi kasus', 'Cerita proyek: masalah, proses, keputusan, dan hasil.'),
   ('Lingkup kerja', 'Daftar pekerjaan yang disepakati dalam proyek.'),
   ('Revisi', 'Putaran perubahan yang termasuk dalam harga.')],
  ('Contoh penawaran jasa untuk UMKM', 'Paket jelas memudahkan klien memilih.',
   '''Paket Landing Page
- 1 halaman, 6–8 section, responsif 3 breakpoint
- Form kontak/WhatsApp, SEO dasar, domain dibantu sambungkan
- 2 kali revisi, selesai 7 hari kerja
Paket Situs Bisnis
- hingga 5 halaman + blog CMS
- pelatihan 1 jam cara menambah artikel
- 3 kali revisi, selesai 14 hari kerja''', 'text'),
  ['# Cara kerjanya di balik layar',
   'Template yang dijual di Framer Marketplace adalah proyek Framer yang bisa disalin pembeli (*remix*). Karena itu, struktur proyekmu harus mudah dipahami orang lain: komponen bernama jelas, styles terpusat, CMS berisi contoh, dan halaman panduan singkat.',
   '# Praktik terbaik di industri',
   'Tulis kontrak sederhana berisi lingkup, jumlah revisi, jadwal, dan pembayaran (misalnya 50% di muka). Simpan semua komunikasi revisi tertulis. Di portofolio, tampilkan angka hasil bila ada, misalnya "reservasi online naik 30% dalam sebulan".',
   '# Kesalahan umum dan cara men-debug',
   'Portofolio berisi terlalu banyak proyek latihan yang mirip; pilih 3 sampai 5 terbaik. Tidak menulis lingkup kerja sehingga revisi tak ada habisnya. Menjual template dengan gambar atau font yang tidak boleh dipakai ulang secara komersial; gunakan aset berlisensi bebas.',
   '# Catatan mentor',
   'Mulailah dengan satu niche, misalnya situs kafe dan restoran, agar portofolio dan pesan pemasaranmu fokus. Pertanyaan wawancara: **"Bagaimana kamu menangani klien yang terus meminta revisi?"** Jawab: merujuk ke lingkup dan jumlah revisi yang disepakati, menawarkan revisi tambahan sebagai pekerjaan berbayar, dan menjaga komunikasi tetap sopan dan tertulis.'],
  [('Menyusun studi kasus', None, '''Judul    : Situs reservasi Kedai Kopi Senja
Masalah  : reservasi hanya lewat DM Instagram, sering terlewat
Proses   : wawancara pemilik, peta halaman, desain Figma, bangun Framer
Solusi   : form reservasi + menu CMS + tombol WhatsApp
Hasil    : 45 reservasi online bulan pertama
Tautan   : kedaisenja.framer.website''', 'text'),
   ('Menyiapkan template untuk dijual', None, '''[ ] 3 breakpoint rapi
[ ] Semua warna dan teks memakai styles
[ ] Komponen dengan varian dan properti
[ ] CMS berisi contoh isi
[ ] Halaman "Panduan" cara mengganti logo, warna, isi
[ ] Aset berlisensi bebas untuk komersial''', 'text'),
   ('Profil LinkedIn singkat', None, '''Headline : Web Designer · Framer & Figma · Situs cepat untuk UMKM
Tentang  : Saya membantu kafe dan UMKM punya situs yang mudah diisi sendiri.
Unggulan : tautan portofolio + 3 studi kasus''', 'text')],
  ('Jalur karier dengan Framer', ['Jalur', 'Yang dibutuhkan'], [
      ['Freelance jasa situs', 'Portofolio live, paket harga, kontrak sederhana'],
      ['Penjual template', 'Template rapi, dokumentasi, pembaruan rutin'],
      ['Web designer agensi', 'Figma + Framer, kerja tim, tenggat'],
      ['Design engineer', 'Framer + React untuk code component']]),
  nodes=['Portofolio', 'Karier']),
]),
]
