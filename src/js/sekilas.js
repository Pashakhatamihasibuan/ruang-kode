/* ===================== SEKILAS: PENGANTAR DI AWAL SETIAP PELAJARAN =====================
   Satu paragraf pembuka yang mudah dipahami sebelum materi inti. Disusun dari:
   1) perumpamaan sehari-hari untuk konsep yang dikenali dari judul pelajaran (atau judul modul),
   2) posisi pelajaran di dalam modul (apa tujuan modulnya),
   3) poin kunci pelajaran sebagai daftar "yang akan kamu kuasai". */
(function(){
/* [pola judul, perumpamaan]. Urutan penting: pola yang lebih spesifik ditaruh di atas. */
const ANALOGI=[
 [/random number|bilangan acak|angka acak/i,'Bilangan acak itu seperti melempar dadu atau mengambil undian dari toples: hasilnya tidak bisa ditebak, tetapi selalu berada di dalam batas yang kita tentukan. Komputer membuatnya dengan rumus, jadi disebut acak semu.'],
 [/boolean logic|logika boolean/i,'Logika boolean itu seperti saklar lampu yang hanya punya dua posisi: nyala (true) atau mati (false). AND menyala jika semua saklar nyala, OR menyala jika salah satu nyala, dan NOT membalik posisinya.'],
 [/token desain|design token|css variables|custom propert|design system/i,'Design token itu seperti daftar bumbu baku di dapur restoran: warna, jarak, dan ukuran huruf diberi nama, lalu dipakai di mana-mana agar rasa (tampilan) selalu konsisten.'],
 [/hello|program pertama|halo dunia|program kotlin pertama/i,'Program pertama itu seperti menyapa teman baru: kalimatnya pendek, tetapi membuktikan semua alat sudah siap dan komputer mau mendengarkan perintahmu.'],
 [/pseudocode/i,'Pseudocode itu seperti resep masakan yang ditulis dengan bahasa sehari-hari. Belum ada aturan ketat, yang penting langkahnya jelas dan urut sebelum benar-benar dimasak dalam bahasa pemrograman.'],
 [/flowchart|diagram alir|flowgorithm/i,'Flowchart itu seperti peta jalan bergambar. Kotak, belah ketupat, dan panah menunjukkan langkah, pilihan, dan arah, sehingga alur program bisa dilihat sebelum kodenya ditulis.'],
 [/algoritma|algorithm/i,'Algoritma itu seperti petunjuk merakit lemari: urutan langkah yang jelas dan pasti selesai. Komputer hanya bisa mengikuti petunjuk, jadi langkahnya harus tepat.'],
 [/big-?o|kompleksitas|complexity/i,'Big-O itu seperti memperkirakan lama perjalanan saat jumlah penumpang bertambah. Yang dilihat bukan detiknya, tetapi seberapa cepat waktunya membengkak ketika datanya makin banyak.'],
 [/rekursi|recursion/i,'Rekursi itu seperti boneka matryoshka: untuk membuka boneka besar, kamu membuka boneka yang sedikit lebih kecil, terus sampai boneka terkecil yang tidak bisa dibuka lagi (kasus dasar).'],
 [/sorting|pengurutan|\bsort\b|bubble|merge sort|quick ?sort|insertion/i,'Mengurutkan data itu seperti merapikan kartu remi di tangan. Ada banyak cara, dan setiap cara punya kecepatan yang berbeda ketika kartunya makin banyak.'],
 [/binary search|pencarian biner/i,'Binary search itu seperti mencari kata di kamus: buka di tengah, lalu buang separuh yang pasti salah. Dalam beberapa langkah saja kata itu sudah ketemu.'],
 [/pencarian|searching|linear search/i,'Mencari data itu seperti mencari nama di daftar hadir. Kita bisa memeriksa satu per satu, atau memakai cara yang lebih cerdas jika daftarnya sudah urut.'],
 [/graf|graph|bfs|dfs|dijkstra/i,'Graf itu seperti peta kota: titik-titiknya tempat, garisnya jalan. Banyak masalah, dari rute tercepat sampai pertemanan di media sosial, bisa digambarkan dengan cara ini.'],
 [/hash|\bmap\b|dictionary|\bdict\b|kamus/i,'Hash map atau dictionary itu seperti loker berlabel: kamu langsung membuka loker "Budi" tanpa memeriksa loker lain satu per satu.'],
 [/linked list/i,'Linked list itu seperti rangkaian gerbong kereta. Setiap gerbong tahu gerbong berikutnya, sehingga menyambung atau melepas gerbong di tengah jadi mudah.'],
 [/\bqueue|antrean|antrian|deque/i,'Queue itu seperti antrean kasir: yang datang pertama dilayani pertama, dan orang baru selalu masuk dari belakang.'],
 [/stack|tumpukan/i,'Stack itu seperti tumpukan piring: piring terakhir yang ditaruh di atas adalah yang pertama diambil.'],
 [/\btree\b|pohon|\bbst\b|\bheap\b/i,'Tree itu seperti silsilah keluarga atau susunan folder di komputer: satu akar di atas, lalu bercabang ke anak-anaknya.'],
 [/2d|dua dimensi|matriks|matrix|multidimensi/i,'Array dua dimensi itu seperti denah kursi bioskop: setiap kursi ditunjuk dengan nomor baris dan nomor kolom.'],
 [/array|larik|\blist\b|arraylist|koleksi|collection|tuple|\bset\b/i,'Array atau list itu seperti rak sepatu bernomor: banyak barang sejenis disimpan berurutan di satu tempat, dan setiap barang bisa diambil lewat nomor raknya.'],
 [/string|\bteks\b|\btext\b/i,'String itu seperti untaian manik-manik huruf. Setiap huruf punya urutan, sehingga bisa dipotong, digabung, dicari, atau diubah besar kecilnya.'],
 [/perulangan|\bloop|\bfor\b|while|iterasi|do-while/i,'Perulangan itu seperti menyuruh komputer naik tangga: "naiki satu anak tangga, ulangi sampai lantai atas". Satu perintah pendek bisa mengerjakan ratusan langkah.'],
 [/percabangan|\bif\b|kondisi|\bwhen\b|switch|keputusan|ternary/i,'Percabangan itu seperti persimpangan jalan: jika lampu hijau jalan terus, jika merah berhenti. Program memilih jalur berdasarkan kondisi yang sedang terjadi.'],
 [/operator|ekspresi|aritmetika|perbandingan|logika boolean|boolean/i,'Operator itu seperti tombol kalkulator: tambah, kurang, bandingkan, atau gabungkan nilai. Ekspresi adalah rangkaian tombol yang menghasilkan satu jawaban.'],
 [/tipe data|data type|casting|konversi tipe/i,'Tipe data itu seperti jenis wadah: gelas untuk air, kotak untuk sepatu. Komputer perlu tahu jenis nilainya (angka, teks, benar-salah) agar tahu cara menyimpan dan mengolahnya.'],
 [/variabel|variable|konstanta|val dan var|\bfinal\b/i,'Variabel itu seperti kotak berlabel di dalam lemari memori. Labelnya nama variabel, isinya nilai yang bisa dibaca, dipakai, atau diganti.'],
 [/\binput|masukan|scanner/i,'Input itu seperti telinga program: program berhenti sebentar, mendengarkan apa yang diketik pengguna, lalu memakai jawaban itu.'],
 [/output|keluaran|print|cetak|format/i,'Output itu seperti mulut program: cara program memberi tahu hasil kerjanya kepada kita, misalnya menampilkan teks di layar.'],
 [/lambda|higher-order|fungsi anonim|arrow function|callback/i,'Lambda atau callback itu seperti menitipkan pesan "kalau sudah selesai, kerjakan ini". Fungsi kecil dikirim ke fungsi lain untuk dijalankan nanti.'],
 [/fungsi|function|\bmethod|metode|prosedur|parameter|return/i,'Fungsi itu seperti mesin blender: kamu memasukkan bahan (parameter), mesin bekerja, lalu keluar hasilnya (nilai kembali). Mesin yang sama bisa dipakai berkali-kali.'],
 [/pewarisan|inheritance|extends|turunan/i,'Pewarisan itu seperti anak yang mewarisi sifat orang tuanya. Class anak otomatis punya kemampuan class induk, lalu bisa menambah atau mengubahnya.'],
 [/interface|abstrak|abstract|polimorf/i,'Interface itu seperti colokan listrik standar: alat apa pun yang mengikuti bentuk colokannya pasti bisa dipakai, walaupun cara kerjanya di dalam berbeda.'],
 [/enkapsulasi|encapsulation|private|getter|setter/i,'Enkapsulasi itu seperti mesin ATM: kamu cukup menekan tombol, isi brankas di dalamnya tersembunyi dan terlindungi dari tangan yang tidak berhak.'],
 [/class|kelas|\bobjek|\bobject|\boop\b|konstruktor|constructor|data class|sealed/i,'Class itu seperti cetak biru rumah, dan objek adalah rumah-rumah yang dibangun dari cetak biru itu. Bentuknya sama, tetapi isi tiap rumah bisa berbeda.'],
 [/exception|error|galat|try|catch|debug/i,'Menangani error itu seperti menyiapkan payung sebelum hujan. Program tetap tenang ketika sesuatu tidak berjalan sesuai rencana, lalu memberi tahu apa yang perlu diperbaiki.'],
 [/generic/i,'Generics itu seperti kotak bekal dengan label "isi: ___". Kotaknya sama, tetapi kamu menentukan jenis isinya, sehingga tidak tertukar.'],
 [/null|optional|nullable|null safety/i,'Null itu seperti kotak yang ternyata kosong. Null safety memaksa kita mengecek isinya dulu sebelum membuka, agar program tidak tersandung.'],
 [/async|await|coroutine|promise|future|thread|konkurensi|concurrency|\bflow\b/i,'Pemrograman asinkron itu seperti memesan kopi lalu duduk sambil menunggu dipanggil. Kamu tidak berdiri terpaku di kasir; pekerjaan lain tetap jalan.'],
 [/file|berkas|i\/o/i,'Membaca dan menulis file itu seperti membuka buku catatan: program bisa membaca isi lama dan menulis catatan baru yang tetap ada setelah program ditutup.'],
 [/modul|module|package|import|library|pustaka|dependensi|dependency/i,'Modul dan library itu seperti kotak perkakas siap pakai. Daripada membuat obeng sendiri, kita tinggal mengambil alat yang sudah dibuat dan teruji orang lain.'],
 [/test|pengujian|unit|qa\b|junit|pytest|mock/i,'Pengujian itu seperti mencicipi masakan sebelum disajikan. Kita memastikan hasilnya sesuai harapan sebelum pengguna yang merasakannya.'],
 [/html|semantik|tag|elemen/i,'HTML itu seperti kerangka dan dinding rumah: menentukan bagian apa saja yang ada di halaman, misalnya judul, paragraf, gambar, dan tombol.'],
 [/box model|margin|padding|border/i,'Box model itu seperti bingkai foto: ada fotonya (konten), ruang putih di dalam bingkai (padding), bingkainya (border), dan jarak ke bingkai lain di dinding (margin).'],
 [/flexbox|flex/i,'Flexbox itu seperti mengatur buku di satu rak: buku-buku bisa dirapatkan ke kiri, disebar merata, atau ditaruh di tengah dengan satu perintah.'],
 [/grid/i,'CSS Grid itu seperti kertas petak atau rak kotak-kotak: halaman dibagi menjadi baris dan kolom, lalu setiap elemen ditaruh di petak yang kita mau.'],
 [/responsif|responsive|media query|breakpoint|mobile-first/i,'Desain responsif itu seperti air yang mengikuti bentuk wadahnya: tampilan yang sama menyesuaikan diri di layar ponsel, tablet, dan laptop.'],
 [/selector|selektor|specificity|spesifisitas|cascade/i,'Selector CSS itu seperti alamat surat: menentukan elemen mana yang akan diberi gaya. Spesifisitas menentukan surat mana yang menang jika ada dua alamat untuk elemen yang sama.'],
 [/css|warna|tipografi|font|style|gaya/i,'CSS itu seperti cat, wallpaper, dan perabot rumah: HTML membangun ruangannya, CSS membuatnya enak dipandang.'],
 [/\bdom\b|\bevent\b|\bklik|interaksi|addeventlistener/i,'DOM dan event itu seperti saklar dan lampu: ketika pengguna menekan sesuatu (event), JavaScript menyalakan perubahan di halaman (DOM).'],
 [/javascript|\bjs\b/i,'JavaScript itu seperti listrik di dalam rumah: membuat halaman yang tadinya diam bisa bereaksi, menghitung, dan berubah.'],
 [/state|usestate|reaktif|reactive|ref\(|signal/i,'State itu seperti papan skor pertandingan: ketika angkanya berubah, tampilan ikut diperbarui otomatis tanpa kita menggambar ulang semuanya.'],
 [/props|komponen|component|widget|composable/i,'Komponen itu seperti balok LEGO: potongan tampilan kecil yang dirakit menjadi halaman utuh, dan bisa dipakai ulang di banyak tempat.'],
 [/routing|router|navigasi|navigation/i,'Routing itu seperti papan petunjuk di mal: alamat yang diketik pengguna diarahkan ke halaman atau toko yang tepat.'],
 [/api|fetch|http|rest|request|endpoint/i,'API itu seperti pelayan restoran: aplikasi menyampaikan pesanan, pelayan membawanya ke dapur (server), lalu kembali membawa hidangan (data).'],
 [/select|query|sql|where|order by/i,'SQL itu seperti bertanya kepada pustakawan yang sangat teliti: sebutkan buku apa yang kamu cari dan syaratnya, lalu ia mengambilkan tepat yang diminta dari rak (tabel).'],
 [/join|relasi|foreign key|kunci asing/i,'JOIN itu seperti mencocokkan nomor meja di struk pesanan dengan daftar tamu: dua tabel disatukan lewat kolom yang sama.'],
 [/group ?by|agregat|aggregate|sum|count|avg|ringkasan data/i,'Agregasi itu seperti merekap nota belanja sebulan: dari banyak baris kecil menjadi satu angka ringkas seperti total, rata-rata, atau jumlah.'],
 [/index|indeks|optimasi|explain|performa query/i,'Index database itu seperti daftar isi buku: tanpa membacanya halaman demi halaman, kita langsung melompat ke halaman yang dicari.'],
 [/transaksi|transaction|acid|lock/i,'Transaksi database itu seperti transfer uang di bank: debit dan kredit harus terjadi bersama, atau tidak sama sekali, supaya tidak ada uang yang hilang.'],
 [/backup|replika|replication|restore|vacuum/i,'Backup dan replikasi itu seperti menyimpan salinan kunci rumah di tempat lain: saat terjadi masalah, data bisa dipulihkan dengan cepat.'],
 [/tabel|table|database|basis data|skema|schema|normalisasi/i,'Database itu seperti lemari arsip yang tertata: setiap laci (tabel) berisi kartu-kartu (baris) dengan kolom isian yang sama.'],
 [/pandas|dataframe|numpy|spreadsheet|excel/i,'DataFrame itu seperti spreadsheet yang bisa diperintah dengan kode: menyaring, mengurutkan, dan menghitung ribuan baris dalam sekejap.'],
 [/visualisasi|chart|grafik|dashboard|plot/i,'Visualisasi data itu seperti menerjemahkan tabel angka menjadi gambar. Pola, naik-turun, dan perbandingan langsung terlihat oleh mata.'],
 [/statistik|rata-rata|median|distribusi|probabilitas/i,'Statistik itu seperti merangkum cerita panjang menjadi beberapa kalimat kunci: dari banyak angka, kita mendapat gambaran umum yang bisa dipercaya.'],
 [/pipeline|etl|elt|airflow|ingest|data warehouse|gudang data/i,'Pipeline data itu seperti jalur pabrik: bahan mentah (data) masuk, dibersihkan dan diolah di setiap stasiun, lalu keluar sebagai produk siap pakai.'],
 [/git|commit|branch|merge|repositori|repository|pull request|github/i,'Git itu seperti fitur "simpan permainan" yang sangat rapi: setiap perubahan disimpan sebagai titik, sehingga kita bisa kembali ke masa lalu atau bekerja bersama tanpa saling menimpa.'],
 [/terminal|command line|shell|bash|cli/i,'Terminal itu seperti berbicara langsung ke komputer lewat tulisan. Lebih cepat dari klik-klik menu setelah kamu hafal beberapa perintah dasarnya.'],
 [/docker|container|deploy|server|hosting|ci\/cd/i,'Container dan deployment itu seperti mengemas makanan dalam kotak bekal yang rapat: aplikasi dibawa lengkap dengan semua kebutuhannya, sehingga berjalan sama di mana pun.'],
 [/keamanan|security|\bauth|login|password|kata sandi|csrf/i,'Keamanan aplikasi itu seperti satpam dan kunci pintu: memastikan hanya orang yang berhak yang bisa masuk dan melihat data tertentu.'],
 [/figma|wireframe|prototipe|prototype|mockup|hi-fi/i,'Wireframe dan prototipe itu seperti sketsa denah sebelum membangun rumah: murah diubah, mudah didiskusikan, dan mencegah salah bangun.'],
 [/design system|token|komponen ui|style guide/i,'Design system itu seperti katalog bahan bangunan standar: warna, huruf, dan komponen yang sama dipakai di seluruh produk agar konsisten dan cepat dibuat.'],
 [/kontras|aksesib|accessib|wcag/i,'Aksesibilitas itu seperti membuat jalur landai di samping tangga: desain yang baik bisa dipakai semua orang, termasuk pengguna dengan keterbatasan penglihatan atau gerak.'],
 [/hierarki|gestalt|layout|tata letak|spacing|jarak/i,'Hierarki visual itu seperti papan pengumuman yang tertata: yang paling penting dibuat paling besar dan paling dulu terlihat, sisanya mengikuti.'],
 [/riset|research|wawancara|persona|empati|journey|usability/i,'Riset pengguna itu seperti dokter yang bertanya sebelum memberi resep: kita memahami masalah orang yang sebenarnya sebelum merancang solusinya.'],
 [/portofolio|portfolio|studi kasus|case study/i,'Portofolio itu seperti etalase toko: bukan sekadar memajang hasil, tetapi menceritakan proses berpikir yang membuat orang percaya pada kemampuanmu.'],
 [/slicing|redline|handoff|serah terima|pixel/i,'Slicing itu seperti tukang yang membangun rumah dari gambar arsitek: desain yang tadinya hanya gambar diubah menjadi halaman atau layar sungguhan yang bisa dipakai.'],
 [/sistem informasi|erp|crm|proses bisnis|bpmn|dfd|erd/i,'Sistem informasi itu seperti sistem saraf sebuah organisasi: data mengalir dari satu bagian ke bagian lain agar keputusan bisa diambil dengan tepat.'],
 [/tailwind|bootstrap|utility|framework css/i,'Framework CSS itu seperti set perabot siap rakit: tidak perlu memotong kayu sendiri, cukup memilih kelas yang sudah tersedia lalu menyusunnya.'],
 [/kotlin|dart|flutter|compose|android|mobile|layar/i,'Membangun aplikasi mobile itu seperti menata etalase kecil di saku pengguna: ruangnya terbatas, jadi setiap tombol dan teks harus jelas dan mudah dijangkau jempol.'],
 [/validasi|validation|zod|pydantic|form/i,'Validasi itu seperti petugas yang memeriksa formulir sebelum diproses: data yang salah format ditolak sejak awal dengan pesan yang jelas.'],
 [/nilai hilang|missing|kualitas data|cleaning|pembersihan|duplikat/i,'Membersihkan data itu seperti mencuci sayur sebelum dimasak: kotoran, data kosong, dan duplikat dibuang dulu agar hasil analisis tidak keliru.'],
 [/useeffect|siklus hidup|lifecycle/i,'Siklus hidup komponen itu seperti jam kerja toko: ada saat buka, saat melayani perubahan, dan saat tutup. Efek dijalankan pada momen yang tepat di siklus itu.'],
 [/rilis|release|play console|app store|publikasi/i,'Merilis aplikasi itu seperti membuka toko untuk umum: sebelum pintu dibuka, semuanya diperiksa, lalu setelah buka, kita terus memantau pengunjung dan keluhan.'],
 [/link|tautan|anchor/i,'Link itu seperti pintu antar ruangan: satu klik membawa pengguna ke halaman lain, bagian lain, atau situs lain.'],
 [/off-by-one|kesalahan logika|bug/i,'Bug logika itu seperti salah menghitung anak tangga dalam gelap: programnya jalan, tetapi hasilnya meleset sedikit. Kuncinya menelusuri langkah satu per satu.'],
 [/type guard|union|discriminated|typescript|tipe statis/i,'Sistem tipe itu seperti label isi pada kardus pindahan: sebelum dibuka pun kita tahu isinya, sehingga salah angkut bisa dicegah sejak awal.'],
 [/analitik|analytics|kpi|metrik|metric/i,'Analitik itu seperti dokter membaca hasil cek darah: dari angka-angka, kita memahami kondisi bisnis dan memutuskan tindakan berikutnya.'],
 [/kebutuhan|requirement|kelayakan|feasibility/i,'Menggali kebutuhan itu seperti arsitek yang mendengarkan keluarga sebelum menggambar rumah: salah paham di awal jauh lebih mahal diperbaiki di akhir.'],
 [/direktif|directive|template syntax|templat/i,'Template dan direktif itu seperti formulir dengan kolom isian: kerangka tampilan tetap, sedangkan isinya otomatis diisi dari data.'],
 [/proyek|project|studi kasus|capstone/i,'Proyek itu seperti ujian praktik memasak: semua bahan yang sudah dipelajari dipakai bersama untuk menghasilkan satu hidangan utuh.'],
];
const strip=s=>String(s||'').replace(/<[^>]+>/g,'').trim();
const kecil=s=>s?s.charAt(0).toLowerCase()+s.slice(1):s;
const titik=s=>/[.!?]$/.test(s)?s:s+'.';
function analogi(title,mod){if(/^(Mini|Besar) \d+:/.test(title))return '';for(const [rx,t] of ANALOGI)if(rx.test(title))return t;for(const [rx,t] of ANALOGI)if(rx.test(mod))return t;return ''}
/* penjelasan pemula yang ditulis per pelajaran (src/pemula/*.json): [intinya, bayangkan, di dunia kerja] */
function pemulaHTML(x,m,pm,points){
  const [i,a,k]=pm,pos=x.li===0?'Pelajaran pertama di modul':'Bagian dari modul';
  const row=(ic,h,v)=>v?`<div class="pm-r"><span class="pm-ic" aria-hidden="true">${ic}</span><div><b>${h}</b><p>${v}</p></div></div>`:'';
  const pts=(points||[]).map(v=>String(v||'').trim()).filter(Boolean).slice(0,4);
  return `<aside class="sekilas pemula" aria-label="Penjelasan sederhana pelajaran ini"><div class="sk-h"><span class="sk-ic" aria-hidden="true">✦</span><b>Penjelasan sederhana</b><span class="pm-mod">${pos} ${esc(strip(m.t))}</span></div>
   ${row('💡','Intinya',i)}${row('🧩','Bayangkan',a)}${row('💼','Di dunia kerja',k)}
   ${pts.length?`<div class="sk-pt"><span>Setelah pelajaran ini kamu akan paham:</span><ul>${pts.map(s=>`<li>${titik(s)}</li>`).join('')}</ul></div>`:''}</aside>`}
window.sekilasHTML=function(x,y,points){const l=y.l,m=y.m||x.m;if(!m)return '';
  const t=strip(x.title),md=strip(m.d),pm=l&&l.pm||window.PEMULA&&PEMULA[x.src?x.src.title:x.title]||window.PEMULA&&PEMULA[t];
  if(pm)return pemulaHTML(x,m,pm,points);
  const an=l&&l.an!=null?l.an:analogi(t,strip(m.t));
  const pos=x.li===0?'Pelajaran ini membuka modul':'Pelajaran ini bagian dari modul';
  let p=`${an?an+' ':`Pelajaran <b>${esc(t)}</b> dijelaskan dengan bahasa sederhana: apa maksudnya, kenapa penting, dan bagaimana menerapkannya. `}${pos} <b>${esc(strip(m.t))}</b>.${md?' '+esc(titik(md.charAt(0).toUpperCase()+md.slice(1))):''}`;
  const pts=(points||[]).map(v=>String(v||'').trim()).filter(Boolean).slice(0,4);
  return `<aside class="sekilas" aria-label="Sekilas tentang pelajaran ini"><div class="sk-h"><span class="sk-ic" aria-hidden="true">✦</span><b>Sekilas</b></div><p>${p}</p>${pts.length?`<div class="sk-pt"><span>Setelah pelajaran ini kamu akan paham:</span><ul>${pts.map(s=>`<li>${titik(s)}</li>`).join('')}</ul></div>`:''}</aside>`};
})();
