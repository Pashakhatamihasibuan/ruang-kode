/* Service worker Ruang Kode (dibuat oleh build.py). Inti aplikasi dan semua materi
   disimpan saat dipasang, jadi situs tetap bisa dibuka tanpa internet. */
const V='rk-90d7a53291',EXT='rk-ext',PRE=["/", "/c/rt.9012c8e5f9.js", "/c/book.34e885cb84.js", "/c/t-java.312ce1eaca.js", "/c/t-python.e44c4ed67a.js", "/c/t-sql.b2941e8fd9.js", "/c/t-html.c788c05cc4.js", "/c/t-css.aaff6cd301.js", "/c/t-fe0.fed70f3ff6.js", "/c/t-fe.51707cb06c.js", "/c/t-react.f2ce3dc4ff.js", "/c/t-ts.ad083f47ea.js", "/c/t-git.d872643d0e.js", "/c/t-pda.f483601d90.js", "/c/t-da.181a7cb527.js", "/c/t-bi.ee97c7534d.js", "/c/t-de.c60c2e24af.js", "/c/t-ux.b058de4d25.js", "/c/t-ds.bce063f098.js", "/c/t-msi.84d0cec0e4.js", "/c/t-sim.912668f4ff.js", "/c/t-pseudo.4875648bfc.js", "/c/t-flowg.847ea283df.js", "/c/t-dart.7472be6000.js", "/c/t-flutter.5b16dfcf67.js", "/c/t-kotlin.168fcd46ba.js", "/c/t-compose.657ede66f8.js", "/c/t-kmp.be1c734138.js", "/c/t-tw.bce1883b9d.js", "/c/t-bs.86fc633321.js", "/c/t-ui.d8c56dbdb4.js", "/c/t-slw.4ddca1e7ba.js", "/c/t-slm.939f3a20f9.js", "/c/t-dsa.6aaba7084d.js", "/c/t-pgdba.f1dbbb3955.js", "/c/t-qa.b60dd8fc33.js", "/c/t-django.ea2d1ec61a.js", "/c/t-nextjs.28faf16a45.js", "/c/t-vue.a724425989.js", "/c/t-dsci.75ac11a205.js", "/c/t-proj.d397adafb3.js", "/c/t-js.064aa3fefa.js", "/c/t-c.fa74ed410d.js", "/c/t-cpp.5dbb6d7d89.js", "/c/t-csharp.688d6cfb20.js", "/c/t-go.2fe16fbf95.js", "/c/t-rust.fd0ca027de.js", "/c/t-ruby.d2fec2b374.js", "/c/t-php.3184d80249.js", "/c/t-r.cc256b195c.js", "/c/t-laravel.f7884dc010.js", "/c/t-angular.e25a306aaa.js", "/c/t-svelte.09a4a42ee0.js", "/c/t-jquery.71e7beb69f.js", "/c/t-xl.624bd904af.js", "/c/t-figma.540e3c669f.js", "/c/t-framer.d22e0f3a56.js", "/c/t-word.fdddcc6540.js", "/manifest.webmanifest", "/icons/icon-192.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('rk-')&&k!==V&&k!==EXT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(name,req,res)=>{if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(name).then(x=>x.put(req,c))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    if(r.mode==='navigate'){ /* halaman: jaringan dulu, salinan tersimpan bila offline */
      e.respondWith(fetch(r).then(res=>put(V,u.pathname==='/'||u.pathname==='/index.html'?'/':r,res)).catch(()=>caches.match(r).then(m=>m||caches.match('/'))));return}
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(V,r,res))));return}
  /* font dan pustaka CDN berversi tetap (React, Babel, Pyodide): ambil dari cache dulu */
  if(/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.hostname))
    e.respondWith(caches.open(EXT).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>put(EXT,r,res)))));
});
