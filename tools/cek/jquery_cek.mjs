// Memeriksa tantangan jQuery (web/src/data/t/jquery.json): kode awal harus GAGAL, kode jawaban harus LULUS.
// Pemakaian: npm i --no-save playwright jquery@4.1.0 lalu node tools/cek/jquery_cek.mjs
// (CHROME=/path/ke/chrome bila perlu; JQUERY=/path/ke/jquery.min.js bila tidak di node_modules)
import { chromium } from 'playwright';
import fs from 'fs';
const d = JSON.parse(fs.readFileSync(new URL('../../web/src/data/t/jquery.json', import.meta.url),'utf8'));
const jq = fs.readFileSync(process.env.JQUERY || new URL('../../node_modules/jquery/dist/jquery.min.js', import.meta.url),'utf8');
const SOL = {
 'selector-dan-mengubah-isi': s=>s.replace('$("h1").text("Toko Kopi");','$("h1").text("Toko Kopi Nusantara");$("li").first().addClass("aktif");'),
 'event-menanggapi-klik': s=>s.replace('// tambah angka 1 di sini','const n=Number($("#angka").text());$("#angka").text(n+1);'),
 'menambah-dan-menghapus-elemen': s=>s.replace('// 1. jika isi kosong, hentikan (return)','if(!isi)return;$("#daftar").append($("<li>").text(isi));$("#tugas").val("");'),
 'class-css-dan-efek': s=>s.replace('// tombol #tema: tambah/hapus kelas "gelap" pada body','$("#tema").on("click",function(){$("body").toggleClass("gelap")});'),
 'form-dan-validasi': s=>s.replace('// jika email tidak mengandung "@", tampilkan "Email tidak valid" dengan kelas error','if(!email.includes("@")){$("#pesan").text("Email tidak valid").removeClass("sukses").addClass("error")}else{$("#pesan").text("Terima kasih!").removeClass("error").addClass("sukses")}'),
 'event-delegation': s=>s.replace('$(".hapus").on("click", function () {','$("#daftar").on("click", ".hapus", function () {'),
 'data-attribute-dan-each': s=>s.replace('// gunakan .each pada #keranjang li, kalikan data harga dengan data qty','$("#keranjang li").each(function(){total+=$(this).data("harga")*$(this).data("qty")});'),
 'membuat-plugin-jquery': s=>s.replace('// ubah teks elemen menjadi awalan + angka berformat id-ID','$(this).text(o.awalan+n.toLocaleString("id-ID"));'),
};
let gagal = 0;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const doc=(l,js)=>`<!doctype html><html><head><meta charset="utf-8"><style>${l.css||''}</style></head><body>${l.html||''}<script>${jq}<\/script><script>${js}<\/script></body></html>`;
for (const [k,l] of Object.entries(d)) { if (l.k!=='w') continue;
  const res=[];
  for (const js of [l.js, SOL[k]?SOL[k](l.js):null]) { if(js==null){res.push('NO-SOL');continue}
    const p = await b.newPage({locale:'id-ID'}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.setContent(doc(l,js)); await p.waitForTimeout(300);
    const r = await p.evaluate(t=>{try{return !!eval(t)}catch(e){return 'ERR '+e.message}}, l.task.test);
    res.push(r + (errs.length?' errs:'+errs.join(';'):'')); await p.close(); }
  const ok = res[0] === 'false' && res[1] === 'true'; if (!ok) gagal++;
  console.log(ok ? 'OK   ' : 'GAGAL', k, 'awal:', res[0], 'jawaban:', res[1]);
}
await b.close();
if (gagal) process.exit(1);
