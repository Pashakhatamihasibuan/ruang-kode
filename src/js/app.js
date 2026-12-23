/* ===================== APLIKASI LMS: DATA & KEADAAN =====================
   Jalur belajar dalam beberapa bidang, mengikuti roadmap.sh (SIM dan MSI memakai kurikulum Ruang Kode). Rute:
   #beranda, #katalog, #saya, #ulang, #kuis[-tk], #glosarium,
   #<tk> (halaman jalur), #<tk>-M-L (pelajaran), #<tk>-tes (tes penempatan),
   #<tk>-ujian-M (ujian modul). */
const GROUPS=[
  ['logika','Logika & Algoritma','Mulai dari sini: melatih cara berpikir sebelum menulis kode.'],
  ['prog','Pemrograman','Bahasa untuk membangun aplikasi, backend, dan otomasi.'],
  ['web','Web & Frontend','Membangun situs dan aplikasi web yang cepat dan mudah dipakai.'],
  ['mob','Mobile & Multiplatform','Aplikasi Android dan iOS dengan Flutter, Jetpack Compose, dan Kotlin Multiplatform.'],
  ['sys','Sistem & Embedded','Bahasa dekat mesin untuk sistem operasi, IoT, game engine, dan perangkat lunak berkinerja tinggi.'],
  ['backend','Backend & Cloud','Membangun server, API, dan layanan cloud yang melayani jutaan pengguna.'],
  ['data','Data','Mengolah, menganalisis, dan mengalirkan data menjadi keputusan.'],
  ['des','Desain','Merancang pengalaman dan sistem visual yang konsisten.'],
  ['sis','Sistem Informasi','Mengelola sistem informasi agar organisasi bekerja lebih baik.'],
  ['tool','Alat kerja','Alat yang dipakai setiap tim pengembang.']];
const TRACKS=[
  {k:'pseudo',g:'logika',name:'Pseudocode',lang:'text',mods:PSEUDO_MODULES,road:'',mark:'PS',h:'Menulis algoritma sebelum menulis kode',d:'Enam modul: konstruksi logika inti, percabangan (IF, CASE, guard clause), perulangan (FOR, WHILE, DO-WHILE), desain modular dan rekursi, koleksi data (array, record, searching, sorting), serta verifikasi dan translasi ke Python dan bahasa bertipe kuat.'},
  {k:'flowg',g:'logika',name:'Flowgorithm',lang:'text',mods:FLOWG_MODULES,road:'',mark:'FG',h:'Flowchart yang bisa dijalankan',d:'Simbol flowchart, memakai aplikasi Flowgorithm, input-proses-output, If, For, While, Do, array, fungsi, dan proyek kasir.'},
  {k:'java',g:'prog',name:'Java',lang:'java',mods:JAVA_MODULES,road:'java',mark:'J',h:'Java dari nol sampai siap kerja',d:'Bahasa bertipe statis untuk Android, perbankan, dan backend skala besar. Dari variabel dan OOP sampai konkurensi, JDBC, dan Spring Boot.'},
  {k:'python',g:'prog',name:'Python',lang:'python',mods:PY_MODULES,road:'python',mark:'Py',h:'Python yang rapi dan idiomatik',d:'Bahasa ringkas untuk otomasi, data, AI, dan web. Dari sintaks dasar sampai type hints, testing, asyncio, dan framework web.'},
  {k:'js',g:'prog',name:'JavaScript',lang:'js',mods:JS_MODULES,road:'javascript',mark:'JS',h:'JavaScript lengkap dari dasar sampai mahir',d:'Variabel dan scope, tipe data, prototype, type casting, struktur data, equality, perulangan, exception, operator, fungsi dan closure, this, event loop, Promise dan async/await, Fetch API, class, generator, modul, manajemen memori, dan Chrome DevTools.'},
  {k:'ts',g:'prog',name:'TypeScript',lang:'ts',mods:TS_MODULES,road:'typescript',mark:'TS',h:'JavaScript yang lebih aman dengan tipe',d:'Tipe dasar, interface, generics, narrowing, utility types, sampai konfigurasi proyek nyata.'},
  {k:'dart',g:'prog',name:'Dart',lang:'dart',mods:DART_MODULES,road:'',mark:'Dt',h:'Bahasa di balik Flutter',d:'Variabel, null safety, format keluaran, algoritma, fungsi, koleksi, OOP, async, Stream, exception, generics, records, pattern matching, dan proyek kasir.'},
  {k:'kotlin',g:'prog',name:'Kotlin',lang:'kotlin',mods:KOTLIN_MODULES,road:'',mark:'Kt',h:'Bahasa resmi Android',d:'val dan var, null safety, format keluaran, when, algoritma, lambda, koleksi, data dan sealed class, coroutines, Flow, Result, generics, pewarisan dan interface, delegation, operator overloading, higher-order dan inline, DSL, pengujian dengan JUnit 5 dan MockK, serta proyek kasir.'},
  {k:'fe0',g:'web',name:'Frontend Pemula',lang:'js',mods:FE0_MODULES,road:'frontend-beginner',mark:'FE',h:'Langkah pertama menjadi frontend developer',d:'HTML, CSS, JavaScript, Git, npm, Tailwind, React dasar, pengujian, dan menerbitkan situs pertamamu.'},
  {k:'html',g:'web',name:'HTML',lang:'html',mods:HTML_MODULES,road:'html',mark:'&lt;/&gt;',h:'Struktur halaman web yang benar',d:'Elemen, teks, link, media, tabel, form, HTML semantik, aksesibilitas, dan SEO dasar.'},
  {k:'css',g:'web',name:'CSS',lang:'css',mods:CSS_MODULES,road:'css',mark:'{}',h:'Tampilan rapi di semua layar',d:'Selector, box model, flexbox, grid, responsif, variabel, animasi, dan arsitektur CSS.'},
  {k:'tw',g:'web',name:'Tailwind CSS',lang:'html',mods:TW_MODULES,road:'',mark:'tw',h:'Styling cepat dengan kelas utilitas',d:'Utility-first, jarak, warna, tipografi, flex, grid, responsif, hover dan dark mode, form, @apply, tema, animasi, dan Tailwind v4, dengan pratinjau langsung.'},
  {k:'bs',g:'web',name:'Bootstrap 5',lang:'html',mods:BS_MODULES,road:'',mark:'B5',h:'Komponen siap pakai dan grid responsif',d:'Grid 12 kolom, utilitas, tombol, kartu, navbar, form dan validasi, modal, dropdown, tab, offcanvas, toast, tabel, dan kustomisasi Sass, dengan pratinjau langsung.'},
  {k:'fe',g:'web',name:'Frontend',lang:'js',mods:FE_MODULES,road:'frontend',mark:'FD',h:'Frontend developer profesional',d:'Internet, JavaScript lanjutan, build tools, testing, keamanan, performa, PWA, SSR, sampai AI di frontend.'},
  {k:'react',g:'web',name:'React',lang:'jsx',mods:REACT_MODULES,road:'react',mark:'⚛',h:'Antarmuka modern dengan React',d:'Komponen, props, state, hooks, form, routing, data dari server, styling, dan pengujian.'},
  {k:'flutter',g:'mob',name:'Flutter',lang:'dart',mods:FLUTTER_MODULES,road:'flutter',mark:'Fl',h:'Satu kode untuk Android, iOS, web, dan desktop',d:'Widget, tata letak, form, go_router, Provider, Riverpod, BLoC, http dan dio, penyimpanan, Firebase, tema, animasi, library populer, arsitektur, pengujian, rilis, widget tree dan Key, Future dan Stream, isolate, platform channel, DevTools, notifikasi push, Crashlytics, flavor, dan CI/CD.'},
  {k:'compose',g:'mob',name:'Jetpack Compose',lang:'kotlin',mods:COMPOSE_MODULES,road:'android',mark:'JC',h:'UI Android modern dengan Kotlin',d:'Composable, Modifier, state, LazyColumn, Material 3, navigasi, ViewModel, StateFlow, animasi, side effect, Room, DataStore, library populer, pengujian, Activity lifecycle, Intent dan izin, WorkManager, Hilt, Retrofit offline-first, Paging 3, serta rilis ke Google Play.'},
  {k:'kmp',g:'mob',name:'Kotlin Multiplatform',lang:'kotlin',mods:KMP_MODULES,road:'',mark:'KMP',h:'Berbagi kode Kotlin ke Android dan iOS',d:'expect/actual, Ktor, kotlinx.serialization, Compose Multiplatform, Koin, SQLDelight, Swift interop, dan proyek aplikasi kurs.'},
  {k:'sql',g:'data',name:'SQL',lang:'sql',mods:SQL_MODULES,road:'sql',mark:'SQL',h:'SQL untuk aplikasi dan analisis data',d:'Jalankan query sungguhan di konsol bawaan, dari SELECT pertama sampai JOIN, transaksi, index, dan window function.'},
  {k:'pda',g:'data',name:'Python Analisis Data',lang:'python',mods:PDA_MODULES,road:'python-data-analysis',mark:'pd',h:'Analisis data dengan NumPy dan pandas',d:'Membaca, membersihkan, mengolah, dan memvisualisasikan data, lalu statistik dan data skala besar.'},
  {k:'da',g:'data',name:'Data Analyst',lang:'python',mods:DA_MODULES,road:'data-analyst',mark:'DA',h:'Menjadi data analyst',d:'Spreadsheet, SQL, Python, statistik, visualisasi, big data, dan dasar machine learning.'},
  {k:'bi',g:'data',name:'BI Analyst',lang:'sql',mods:BI_MODULES,road:'bi-analyst',mark:'BI',h:'Metrik, model data, dan dashboard',d:'KPI, skema bintang, statistik untuk bisnis, desain dashboard, Power BI/Tableau, dan etika data.'},
  {k:'de',g:'data',name:'Data Engineer',lang:'python',mods:DE_MODULES,road:'data-engineer',mark:'DE',h:'Membangun pipeline data yang andal',d:'Database, pemodelan, ETL/ELT, Airflow, Kafka, Spark, cloud, kualitas data, dan keamanan.'},
  {k:'ux',g:'des',name:'UX Design',lang:'text',mods:UX_MODULES,road:'ux-design',mark:'UX',h:'Merancang perilaku pengguna',d:'Psikologi keputusan, model Fogg dan Hook, strategi perubahan perilaku, riset, prototyping, A/B test, design system dunia nyata (Material 3, Apple HIG, Carbon, Polaris, pemakaian lewat CDN), dan portofolio UX.'},
  {k:'ds',g:'des',name:'Design System',lang:'css',mods:DS_MODULES,road:'design-system',mark:'DS',h:'Satu sumber kebenaran desain',d:'Bahasa desain, token, komponen dengan semua state, dokumentasi, versi, dan tata kelola.'},
  {k:'sim',g:'sis',name:'Sistem Informasi Manajemen',lang:'text',mods:SIM_MODULES,road:'',mark:'SIM',h:'Data transaksi menjadi laporan untuk keputusan',d:'Pengertian SIM, jenis laporan (terjadwal, pengecualian, drill-down), dasbor, data dan SQL di baliknya, SIM spreadsheet, dan mengukur keberhasilan SIM.'},
  {k:'msi',g:'sis',name:'Manajemen Sistem Informasi',lang:'text',mods:MSI_MODULES,road:'',mark:'MSI',h:'Mengelola sistem informasi organisasi',d:'Beda MSI dan SIM, jenis sistem (ERP, CRM, DSS), data, SDLC, keamanan, tata kelola TI, dengan contoh di perusahaan, startup, sekolah, dan organisasi.'},
  {k:'git',g:'tool',name:'Git & GitHub',lang:'bash',mods:GIT_MODULES,road:'git-github-beginner',mark:'git',h:'Version control dan kolaborasi',d:'Commit, branch, merge, remote, pull request, GitHub Pages, Actions, dan keamanan repositori.'},
  {k:'ui',g:'des',name:'UI Design',lang:'css',mods:UI_MODULES,road:'',mark:'UI',h:'Antarmuka yang jelas, konsisten, dan aksesibel',d:'Hierarki visual, Gestalt, grid 8 poin, sistem tipografi, warna dan kontras WCAG, dark mode, anatomi komponen, design token, layout responsif, redlining, handoff ke developer, proyek desain aplikasi step by step, dan portofolio UI designer.'},
  {k:'slw',g:'web',name:'Slicing Website',lang:'css',mods:SLW_MODULES,road:'',mark:'SW',h:'Dari desain Figma ke HTML dan CSS yang presisi',d:'Membaca file desain dan redline, memecah layout jadi komponen, slicing navbar, hero, kartu, form, dan footer, responsif mobile-first, pixel-perfect, aset dan ikon, serah terima proyek, dan studi kasus slicing landing page step by step dari papan desain.'},
  {k:'slm',g:'mob',name:'Slicing Mobile',lang:'dart',mods:SLM_MODULES,road:'',mark:'SM',h:'Dari desain Figma ke layar Flutter dan Compose',d:'Membaca spesifikasi layar mobile, dp dan sp, safe area, slicing layar login, daftar kartu, dan navigasi bawah di Flutter dan Jetpack Compose, layout adaptif, pixel-perfect, ekspor aset, dan studi kasus slicing layar Masuk step by step.'},
  {k:'dsa',g:'logika',name:'Struktur Data & Algoritma',lang:'python',mods:DSA_MODULES,road:'',mark:'DSA',h:'Big-O, struktur data, dan algoritma klasik',d:'Big-O, array, two pointers, sliding window, linked list, stack, queue, hash table, rekursi, binary search, sorting, tree, BST, heap, graph (BFS, DFS, Dijkstra, topological sort), dynamic programming, greedy, dan backtracking. Semua contoh Python bisa dijalankan.'},
  {k:'dsci',g:'data',name:'Data Science & AI',lang:'python',mods:DSCI_MODULES,road:'ai-data-scientist',mark:'AI',h:'Dari statistik sampai machine learning dan deep learning',d:'Python dan pandas untuk data, matematika untuk ML, statistik, uji hipotesis dan t-test, A/B test, regresi dan deret waktu, EDA dan visualisasi dengan pandas dan Matplotlib, algoritma ML dari dasar sampai lanjut (linear dan logistic regression, KNN, Naive Bayes, decision tree, SVM, ensemble, gradient boosting, K-Means, DBSCAN, PCA, t-SNE, deteksi anomali, sistem rekomendasi), pembersihan data dan feature engineering, data tidak seimbang, jaringan saraf, embedding dan attention, MLOps, metrik bisnis per industri, kasus churn dan kredit, empat studi kasus end-to-end, karier, dan 10 proyek portofolio. Semua contoh Python dan grafiknya bisa dijalankan.'},
  {k:'proj',g:'tool',name:'Proyek Portofolio',lang:'text',mods:PROJ_MODULES,road:'',mark:'PRJ',h:'Proyek berstandar industri untuk melamar kerja',d:'Standar proyek yang dicari perekrut, proyek full-stack langkah demi langkah (PostgreSQL, Django REST API, React), proyek mini dan proyek besar untuk setiap jalur karier, serta menyajikan portofolio, CV, dan wawancara.'},
  {k:'pgdba',g:'data',name:'PostgreSQL DBA',lang:'sql',mods:PGDBA_MODULES,road:'',mark:'PG',h:'Mengelola PostgreSQL agar aman, cepat, dan tidak kehilangan data',d:'Arsitektur proses dan WAL, psql, schema dan tipe data, JSONB, role dan pg_hba.conf, Row-Level Security, transaksi dan MVCC, VACUUM, EXPLAIN ANALYZE, jenis indeks, tuning memori, backup, PITR, replikasi, dan pemantauan.'},
  {k:'qa',g:'tool',name:'QA Engineer',lang:'python',mods:QA_MODULES,road:'',mark:'QA',h:'Menjamin kualitas perangkat lunak dari kebutuhan sampai rilis',d:'Dasar QA dan STLC, piramida testing, teknik desain test case (partisi, nilai batas, decision table, state transition), test case dan laporan bug, exploratory testing, pytest, mock, API testing, Playwright, tes flaky, k6, dan CI.'},
  {k:'django',g:'prog',name:'Django',lang:'python',mods:DJANGO_MODULES,road:'',mark:'DJ',h:'Framework web Python lengkap untuk backend dan API',d:'Pola MTV, proyek dan aplikasi, settings, model dan ORM, migrasi, QuerySet, admin, view, URL, template, form, autentikasi, Django REST Framework, keamanan, pengujian, cache, Celery, dan deploy dengan Gunicorn dan Docker.'},
  {k:'nextjs',g:'web',name:'Next.js',lang:'tsx',mods:NEXTJS_MODULES,road:'',mark:'NX',h:'Framework React untuk web cepat dan ramah SEO',d:'App Router, layout, route dinamis, Server dan Client Components, hydration, data fetching, caching dan revalidasi, streaming, Server Actions, Route Handlers, next/image, middleware, autentikasi, dan deploy ke Vercel.'},
  {k:'vue',g:'web',name:'Vue.js',lang:'html',mods:VUE_MODULES,road:'',mark:'VU',h:'Framework JavaScript progresif yang mudah dipelajari',d:'Single File Component, template dan direktif, v-model, ref, computed, watch, props, emit, slot, composable, Vue Router, Pinia, Vitest, Nuxt untuk SSR, dan deploy.'},
  {k:'c',g:'sys',name:'C',lang:'c',mods:C_MODULES,road:'',mark:'C',h:'Bahasa dasar di balik sistem operasi dan perangkat IoT',d:'Cara memasang GCC, variabel dan tipe data, percabangan, perulangan, fungsi, array, string, pointer, struct, memori dinamis, file, Makefile, debugging dengan GDB dan Valgrind, sampai pemrograman embedded dan karier sistem.'},
  {k:'cpp',g:'sys',name:'C++',lang:'cpp',mods:CPP_MODULES,road:'',mark:'C+',h:'C++ modern untuk game, aplikasi cepat, dan sistem',d:'Memasang compiler, sintaks dasar, fungsi, class dan OOP, referensi, STL (vector, map, algoritma), smart pointer, template, exception, move semantics, CMake, pengujian, dan karier di game, finansial, dan embedded.'},
  {k:'rust',g:'sys',name:'Rust',lang:'rust',mods:RUST_MODULES,road:'',mark:'RS',h:'Aman memori tanpa garbage collector',d:'Memasang rustup dan Cargo, variabel, tipe, fungsi, ownership dan borrowing, struct, enum, match, Option dan Result, trait, generik, koleksi, iterator, konkurensi aman, pengujian, dan CLI siap rilis.'},
  {k:'go',g:'backend',name:'Go',lang:'go',mods:GO_MODULES,road:'',mark:'GO',h:'Bahasa ringkas untuk backend dan cloud',d:'Memasang Go, modul, variabel, fungsi, slice, map, struct, method, interface, error, goroutine dan channel, REST API dengan net/http, pengujian, Docker, dan karier backend cloud.'},
  {k:'php',g:'backend',name:'PHP',lang:'php',mods:PHP_MODULES,road:'',mark:'PHP',h:'Bahasa web yang menggerakkan banyak situs di dunia',d:'Memasang PHP, sintaks dasar, array, fungsi, form dan validasi, OOP, namespace dan Composer, PDO dan keamanan SQL, sesi, REST API, pengujian dengan PHPUnit, dan jalan menuju Laravel.'},
  {k:'laravel',g:'backend',name:'Laravel',lang:'php',mods:LARAVEL_MODULES,road:'',mark:'LV',h:'Framework PHP terbaru untuk web dan API',d:'Laravel 13: instalasi, routing, controller, Blade, migrasi, Eloquent dan relasi, validasi, autentikasi dengan starter kit, API dengan Sanctum, queue, pengujian dengan Pest, dan deploy.'},
  {k:'ruby',g:'backend',name:'Ruby',lang:'ruby',mods:RUBY_MODULES,road:'',mark:'RB',h:'Bahasa yang ramah dibaca, rumah Ruby on Rails',d:'Memasang Ruby, variabel, string, array, hash, blok dan iterator, method, class, module, error, file, gem dan Bundler, pengujian dengan Minitest, dan gambaran Ruby on Rails.'},
  {k:'csharp',g:'backend',name:'C#',lang:'csharp',mods:CS_MODULES,road:'',mark:'C#',h:'Bahasa .NET untuk aplikasi bisnis, cloud, dan game Unity',d:'Memasang .NET SDK, sintaks dasar, tipe, method, class, record, koleksi, LINQ, exception, async dan await, ASP.NET Core Web API, pengujian dengan xUnit, dan karier .NET serta Unity.'},
  {k:'r',g:'data',name:'R',lang:'r',mods:R_MODULES,road:'',mark:'R',h:'Bahasa statistik untuk analisis dan riset data',d:'Memasang R dan RStudio, vektor, data frame, fungsi, impor data, dplyr, visualisasi ggplot2, statistik deskriptif, uji hipotesis, regresi, laporan Quarto, dan karier analis data dan peneliti.'},
  {k:'angular',g:'web',name:'Angular',lang:'ts',mods:ANGULAR_MODULES,road:'',mark:'NG',h:'Framework web lengkap untuk aplikasi skala perusahaan',d:'Angular terbaru: Angular CLI, komponen standalone, template, signal, input dan output, service dan dependency injection, routing, Signal Forms, HttpClient, resource, pengujian, SSR, dan deploy.'},
  {k:'svelte',g:'web',name:'Svelte',lang:'svelte',mods:SVELTE_MODULES,road:'',mark:'SV',h:'Framework web ringan dengan runes',d:'Svelte 5: membuat proyek dengan SvelteKit, komponen, runes ($state, $derived, $effect, $props), event, kondisi dan perulangan, binding, store, routing SvelteKit, load data, form action, pengujian, dan deploy.'},
  {k:'jquery',g:'web',name:'jQuery',lang:'js',mods:JQUERY_MODULES,road:'',mark:'JQ',h:'Pustaka JavaScript klasik yang masih banyak dipakai',d:'jQuery 4: memasang lewat CDN, selektor, mengubah teks dan kelas, event, animasi, form, AJAX, plugin, merawat kode lama, dan pindah ke JavaScript modern. Latihannya bisa langsung dijalankan di browser.'},
  {k:'xl',g:'data',name:'Excel',lang:'excel',mods:XL_MODULES,road:'',mark:'XL',h:'Dari pemula sampai analisis data, PivotTable, dashboard, dan portofolio kerja',d:'Excel dari nol: sel, rumus, dan referensi, fungsi dasar sampai XLOOKUP, teks dan tanggal, merapikan data dan Power Query, analisis statistik dan array dinamis, PivotTable, dashboard interaktif, kasus per industri (retail, F&B, keuangan, perbankan, HR, logistik, marketing, manufaktur, kesehatan, pendidikan), Power Pivot dan VBA, serta 6 proyek portofolio. Lab spreadsheet, PivotTable, dan dashboard bisa dicoba langsung di browser.'},
  {k:'figma',g:'des',name:'Figma',lang:'text',mods:FIGMA_MODULES,road:'',mark:'Fi',h:'Alat desain antarmuka standar industri',d:'Antarmuka Figma, frame dan layer, styles, auto layout, constraints, komponen dan varian, variables dan mode, prototipe interaktif, kolaborasi dan branching, Dev Mode, design system dan library, plugin, AI di Figma, proyek aplikasi kedai kopi, dan portofolio desainer.'},
  {k:'framer',g:'des',name:'Framer',lang:'text',mods:FRAMER_MODULES,road:'',mark:'Fr',h:'Membangun dan menerbitkan situs web tanpa menulis HTML',d:'Stack dan grid, breakpoint responsif, komponen dan varian, efek dan animasi, CMS untuk blog dan katalog, komponen kode React, code override, SEO dan domain, alur Figma ke Framer, proyek landing page dengan AI, serta menjual template dan jasa.'},
  {k:'word',g:'tool',name:'Microsoft Word',lang:'text',mods:WORD_MODULES,road:'',mark:'W',h:'Dokumen kantor dan akademik yang rapi dan cepat dibuat',d:'Format karakter dan paragraf, styles dan heading, tabel dan gambar, section dan nomor halaman, daftar isi otomatis, caption dan cross-reference, sitasi dan daftar pustaka, mail merge, track changes, template dan formulir, wildcard, makro VBA, Copilot, aksesibilitas, format skripsi, surat dinas, dan CV ramah ATS.'}];
const TK=Object.fromEntries(TRACKS.map(t=>[t.k,t]));
const PATHS=[
  {k:'pseudo',t:'Dasar Logika Pemrograman',d:'Melatih cara berpikir algoritma sebelum masuk ke bahasa pemrograman.',tr:['pseudo','flowg','python','dsa','java','proj']},
  {k:'fe',t:'Frontend Developer',d:'Membangun antarmuka web yang cepat dan mudah dipakai.',tr:['fe0','html','css','js','git','ts','react','nextjs','fe','proj']},
  {k:'da',t:'Data Analyst',d:'Menjawab pertanyaan bisnis dengan data.',tr:['sql','pda','da','bi','proj']},
  {k:'dsci',t:'Data Scientist',d:'Memprediksi dan bereksperimen dengan data, statistik, dan machine learning.',tr:['python','sql','pda','dsci','dsa','proj']},
  {k:'de',t:'Data Engineer',d:'Membangun jalur data dari sumber ke dashboard.',tr:['python','sql','git','pda','de','proj']},
  {k:'ux',t:'UI/UX Designer',d:'Merancang pengalaman dan sistem desain.',tr:['ux','ui','ds','html','css','slw','msi','proj']},
  {k:'msi',t:'Analis Sistem Informasi',d:'Menjembatani kebutuhan bisnis dengan teknologi.',tr:['sim','msi','ux','sql','bi','proj']},
  {k:'be',t:'Backend Java',d:'Membangun layanan dan API yang andal.',tr:['java','sql','git','proj']},
  {k:'flutterdev',t:'Mobile Developer (Flutter)',d:'Membangun aplikasi Android dan iOS dari satu kode.',tr:['pseudo','dart','flutter','slm','git','proj']},
  {k:'android',t:'Android Developer',d:'Membangun aplikasi Android native lalu berbagi kode ke iOS.',tr:['kotlin','compose','slm','kmp','git','proj']},
  {k:'pydev',t:'Backend Python (Django)',d:'Membangun aplikasi web dan API dengan Python.',tr:['python','sql','pgdba','django','git','proj']},
  {k:'vuedev',t:'Frontend Developer (Vue)',d:'Membangun antarmuka web dengan Vue dan Nuxt.',tr:['html','css','js','ts','vue','git','proj']},
  {k:'qae',t:'QA Engineer',d:'Menjamin kualitas aplikasi lewat pengujian manual dan otomatis.',tr:['pseudo','python','qa','git','proj']},
  {k:'dba',t:'Database Administrator',d:'Menjaga database tetap aman, cepat, dan bisa dipulihkan.',tr:['sql','pgdba','git','proj']},
  {k:'webui',t:'Web UI dengan Framework CSS',d:'Membangun tampilan web cepat dengan Tailwind dan Bootstrap.',tr:['html','css','tw','bs','slw','git','proj']},
  {k:'sysdev',t:'Systems & Embedded Engineer',d:'Menulis perangkat lunak dekat mesin: firmware, IoT, sistem operasi, dan program berkinerja tinggi.',tr:['pseudo','c','cpp','rust','dsa','git','proj']},
  {k:'godev',t:'Backend Go & Cloud',d:'Membangun API dan layanan cloud yang cepat dengan Go.',tr:['go','sql','pgdba','git','proj']},
  {k:'phpdev',t:'Backend PHP (Laravel)',d:'Membangun aplikasi web dan API dengan PHP dan Laravel.',tr:['html','css','php','sql','laravel','git','proj']},
  {k:'dotnet',t:'Developer .NET (C#)',d:'Membangun aplikasi bisnis, API, dan game dengan C# dan .NET.',tr:['pseudo','csharp','sql','git','proj']},
  {k:'rubydev',t:'Backend Ruby',d:'Menulis kode backend yang rapi dengan Ruby.',tr:['ruby','sql','git','proj']},
  {k:'ngdev',t:'Frontend Developer (Angular)',d:'Membangun aplikasi web skala perusahaan dengan Angular dan TypeScript.',tr:['html','css','js','ts','angular','git','proj']},
  {k:'svdev',t:'Frontend Developer (Svelte)',d:'Membangun web ringan dan cepat dengan Svelte dan SvelteKit.',tr:['html','css','js','svelte','git','proj']},
  {k:'rdata',t:'Analis Data dengan R',d:'Mengolah, menguji, dan melaporkan data dengan R.',tr:['sql','r','da','bi','proj']},
  {k:'xldata',t:'Analis Data dengan Excel',d:'Mulai dari Excel, lanjut ke SQL dan Power BI, lalu siapkan portofolio untuk melamar kerja.',tr:['xl','sql','da','bi','proj']},
  {k:'webdesign',t:'Web Designer (Figma & Framer)',d:'Merancang antarmuka di Figma lalu menerbitkannya sebagai situs dengan Framer.',tr:['ux','ui','figma','framer','ds','proj']},
  {k:'admin',t:'Administrasi Perkantoran',d:'Menguasai Word dan Excel untuk surat, laporan, dan data kantor.',tr:['word','xl','proj']}];
const LVL4=['Pemula','Menengah','Lanjutan','Profesional'];
const KIND={lab:'Konsep & lab',topic:'Topik 5 langkah',c:'Konsep & kode',s:'Praktik SQL',w:'Praktik langsung',proj:'Proyek akhir',mini:'Proyek mini'};
const MIN={lab:15,topic:12,c:8,s:10,w:12,proj:60};
const lid=(tk,mi,li)=>`${tk}-${mi+1}-${li+1}`;
function lessonTitle(l,lang){if(l._t)return l._t;if((l.k==='lab'||l.k==='topic')&&typeof lessonTitleIn==='function')return lessonTitleIn(l,lang);if(l.k==='lab')return CH[l.n-1].t;if(l.k==='topic'){const [n,i]=l.ref.split('.').map(Number);return TOPICS[n][i].t}return l.t}
const FLAT=Object.fromEntries(TRACKS.map(t=>[t.k,t.mods.flatMap((m,mi)=>m.lessons.map((l,li)=>({t,m,mi,l,li,id:lid(t.k,mi,li),title:l.k==='see'?'':lessonTitle(l,t.lang)})))]));
const BYID=Object.fromEntries(Object.values(FLAT).flat().map(x=>[x.id,x]));
/* pelajaran "see" meminjam pelajaran jalur lain; progresnya ikut pelajaran asal */
Object.values(FLAT).flat().filter(x=>x.l.k==='see').forEach(x=>{const i=x.l.ref.indexOf(':'),tk=x.l.ref.slice(0,i),ti=x.l.ref.slice(i+1);
  x.src=FLAT[tk].find(y=>y.title===ti&&y.l.k!=='see');x.title=x.src?x.src.title:ti});
const base=x=>x.src||x;
const kindOf=x=>{const y=base(x);return y.l.mini?'mini':y.l.k};
const minOf=x=>MIN[base(x).l.k]||10;
const hours=t=>Math.max(1,Math.round(FLAT[t.k].reduce((a,x)=>a+minOf(x),0)/60));
const nLessons=Object.values(FLAT).flat().length;

/* ---------- materi per bagian ----------
   Versi web memuat isi pelajaran per jalur saat dibutuhkan (RK_CHUNKS dari build.py).
   Versi satu file (Artifact) sudah memuat semuanya, jadi need() langsung selesai. */
const CHUNK=window.RK_CHUNKS||null,READY={},LOADING={};
function need(keys){
  if(!CHUNK)return Promise.resolve();
  return Promise.all(keys.filter(k=>CHUNK[k]&&!READY[k]).map(k=>LOADING[k]||(LOADING[k]=new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=CHUNK[k];s.onload=()=>{READY[k]=1;res()};s.onerror=()=>{delete LOADING[k];s.remove();rej(new Error(k))};document.head.appendChild(s)}))));
}
const ready=keys=>!CHUNK||keys.every(k=>READY[k]||!CHUNK[k]);
/* isi satu jalur: bagian yang dibutuhkan halaman jalur, ujian, dan pelajarannya */
function needsOf(tk){const s=new Set(['rt','t:'+tk]);FLAT[tk].forEach(x=>{if(x.src)s.add('t:'+x.src.t.k)});
  if([...s].some(k=>k==='t:java'||k==='t:python'))s.add('book');return [...s]}
function RKfill(tk,bodies){let i=0;TK[tk].mods.forEach(m=>m.lessons.forEach(l=>Object.assign(l,bodies[i++])))}
const bankN=(tk,mi)=>FLAT[tk].filter(x=>x.mi===mi).reduce((a,x)=>{const l=base(x).l;return a+(l.qn!=null?l.qn:l.k==='lab'?CH[l.n-1].quiz.length:(l.q||[]).length)},0);

/* ---------- progres ---------- */
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const LMS=store.get('rk-lms',null)||(()=>{const s={done:{},last:{}};
  const old=store.get('rk-done',[]);old.forEach(n=>['java','python'].forEach(tk=>{const x=FLAT[tk].find(y=>y.l.k==='lab'&&y.l.n===n);if(x)s.done[x.id]=1}));return s})();
for(const [k,v] of Object.entries({done:{},last:{},lastAt:{},wrong:{},exam:{},days:{},act:{},proj:{},task:{},qok:{},xp:0,name:'',goal:3}))if(LMS[k]==null)LMS[k]=v;
const saveLms=()=>{store.set('rk-lms',LMS);updateBadges()};
const isDone=x=>!!LMS.done[base(x).id];
function prog(tk){const F=FLAT[tk];const d=F.filter(isDone).length;return {d,n:F.length,p:F.length?d/F.length:0}}
function nextOf(tk){const F=FLAT[tk];return F.find(x=>!isDone(x))||F[0]}
/* belajar berurutan: pelajaran terbuka jika pelajaran pertama, sudah selesai, atau pelajaran sebelumnya sudah selesai */
/* semua materi terbuka: siswa bebas memilih urutan belajar */
function isOpen(x){return true}
const lockOf=x=>{const F=FLAT[x.t.k];return F[F.indexOf(x)-1]};
function modDone(tk,mi){const p=modProg(tk,mi);return p.d===p.n}
function resumeOf(tk){const l=BYID[LMS.last[tk]];return l&&!isDone(l)?l:nextOf(tk)}
function modProg(tk,mi){const F=FLAT[tk].filter(x=>x.mi===mi);return {d:F.filter(isDone).length,n:F.length}}
function touch(){LMS.act[today()]=1}
function streak(){let n=0;const d=new Date();const key=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
  if(!LMS.act[key(d)])d.setDate(d.getDate()-1);while(LMS.act[key(d)]){n++;d.setDate(d.getDate()-1)}return n}
function award(xp,msg){LMS.xp+=xp;touch();saveLms();toast(`<b>+${xp} XP</b> ${msg||''}`)}
function markDone(x,silent){const y=base(x);if(LMS.done[y.id])return false;LMS.done[y.id]=1;LMS.days[today()]=(LMS.days[today()]||0)+1;
  const p=prog(x.t.k);if(!silent)award(10,p.d===p.n?`· Jalur ${x.t.name} selesai! 🎉`:'· Pelajaran selesai');else saveLms();return true}
function toast(html){const t=$('#toast');if(!t)return;t.innerHTML=html;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600)}
function updateBadges(){const n=dueN();document.querySelectorAll('.wrongN').forEach(b=>{b.textContent=n||'';b.hidden=!n})}

/* ---------- komponen kecil ---------- */
const ring=(p,size=56)=>{const r=size/2-4,c=2*Math.PI*r;return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" class="rb"/><circle cx="${size/2}" cy="${size/2}" r="${r}" class="rf" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-p)}"/></svg>`};
const LANGLBL={dart:'DART',kotlin:'KOTLIN',java:'JAVA',python:'PYTHON',sql:'SQL',ts:'TYPESCRIPT',js:'JAVASCRIPT',jsx:'JSX',html:'HTML',css:'CSS',bash:'TERMINAL',yaml:'YAML',json:'JSON',markdown:'MARKDOWN',swift:'SWIFT',xml:'XML',toml:'TOML',excel:'SPREADSHEET',docker:'DOCKERFILE',hcl:'TERRAFORM',text:'CONTOH',tsx:'TSX',scss:'SCSS',graphql:'GRAPHQL',django:'TEMPLATE DJANGO',c:'C',cpp:'C++',csharp:'C#',go:'GO',rust:'RUST',ruby:'RUBY',php:'PHP',r:'R',blade:'BLADE',svelte:'SVELTE'};
function pane(lang,code,o={}){
  const lab=o.label||LANGLBL[lang]||'KODE';
  return `<div class="pane ${lang==='java'||lang==='python'?lang:'tx'}" data-lang="${lang}"><div class="pane-h"><span>${lab}</span>${o.copy!==false?'<button class="copy" data-copy>Salin</button>':''}</div><pre class="code">${hl(code,lang)}</pre>${o.out?`<pre class="out">${esc(o.out)}</pre>`:''}</div>`;
}
function copyText(txt,b,label='Salin'){
  const fail=()=>{b.textContent='Pilih teks lalu Ctrl+C'};
  try{navigator.clipboard.writeText(txt).then(()=>{b.textContent='Tersalin';setTimeout(()=>b.textContent=label,1400)},fail)}catch(e){fail()}}
function copyFrom(b){const pre=b.closest('.pane').querySelector('pre.code');
  try{navigator.clipboard.writeText(pre.textContent).then(()=>{b.textContent='Tersalin';setTimeout(()=>b.textContent='Salin',1400)},()=>{const r=document.createRange();r.selectNodeContents(pre);const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Tekan Ctrl+C'})}catch(e){}}
const nodesHTML=n=>n&&n.length?`<div class="l-nodes"><span>Topik roadmap</span>${n.map(x=>`<span class="rn">${esc(x)}</span>`).join('')}</div>`:'';
const qkey=s=>{let h=5381;for(const c of String(s))h=(h*33+c.charCodeAt(0))|0;return 'q'+(h>>>0).toString(36)};

/* kuis pilihan ganda: items = [{q,o,a,w}]; jawaban salah masuk daftar ulang */
function quizHTML(items,seed){
  return `<div class="quiz">${items.map((q,qi)=>{const ord=perm(q.o.length,seed*13+qi);return `<div class="q" data-q="${qi}"><b>${qi+1}. ${q.q}</b><div class="opts">${ord.map(oi=>`<button class="opt" data-o="${oi}">${q.o[oi]}</button>`).join('')}</div><p class="why" hidden></p></div>`}).join('')}</div>`;
}
/* daftar Ulang berjarak: jawaban benar menjadwalkan soal lagi 1, 3, lalu 7 hari kemudian;
   setelah benar di jadwal ketiga, soal dianggap dikuasai dan keluar dari daftar */
const GAPS=[1,3,7],DAY=864e5;
const isDue=w=>!w.due||w.due<=Date.now();
const dueN=()=>Object.values(LMS.wrong).filter(isDue).length;
function review(k,ok){const w=LMS.wrong[k];if(!w||!ok)return null;const b=(w.box||0)+1;
  if(b>GAPS.length){delete LMS.wrong[k];return 'done'}w.box=b;const d=new Date();d.setHours(4,0,0,0);w.due=d.getTime()+GAPS[b-1]*DAY;return GAPS[b-1]}
function wireQuiz(root,items,o={}){
  root.querySelectorAll('.quiz .q').forEach(qe=>qe.addEventListener('click',e=>{
    const b=e.target.closest('.opt');if(!b||b.disabled)return;const q=items[+qe.dataset.q],pick=+b.dataset.o,ok=pick===q.a,k=qkey(q.q);
    qe.querySelectorAll('.opt').forEach(x=>{x.disabled=true;const v=+x.dataset.o;if(v===q.a)x.classList.add('right');else if(v===pick)x.classList.add('wrong')});
    const w=$('.why',qe);w.hidden=false;w.innerHTML=(ok?'<b class="okc">Benar.</b> ':'<b class="badc">Belum tepat.</b> ')+q.w;
    qe.classList.add(ok?'is-ok':'is-bad');touch();
    let lv=null;
    if(ok){lv=review(k,true);if(!LMS.qok[k]){LMS.qok[k]=1;LMS.xp+=2}}else LMS.wrong[k]={q:q.q,o:q.o,a:q.a,w:q.w,ref:q.ref||(q.x&&q.x.id)||o.ref||location.hash.slice(1),t:Date.now(),box:0,due:Date.now()};
    saveLms();if(o.onAnswer)o.onAnswer(ok,+qe.dataset.q,lv);
  }));
}
function perm(n,seed){const a=[...Array(n).keys()];let s=(seed*7919+13)%233280;for(let i=n-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const normQ=([q,o,a,w])=>({q:esc(q),o:o.map(esc),a,w:esc(w)});
/* bank soal satu modul, dipakai ujian dan tes penempatan */
function bankOf(tk,mi){
  return FLAT[tk].filter(x=>x.mi===mi).flatMap(x=>{const y=base(x),l=y.l;
    if(l.k==='lab')return chFor(l.n,y.t.lang).quiz.map(q=>({...q,x}));
    return (l.q||[]).map(q=>({...normQ(q),x}))});
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
