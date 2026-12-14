// Mengompilasi setiap komponen .svelte di jalur Svelte (web/src/data/t/svelte.json) dengan compiler Svelte 5.
// Pemakaian: npm i --no-save svelte@5 lalu node tools/cek/svelte_cek.mjs (keluar dengan kode 1 bila ada yang gagal).
import { compile } from 'svelte/compiler';
import fs from 'fs';
const d = JSON.parse(fs.readFileSync(new URL('../../web/src/data/t/svelte.json', import.meta.url),'utf8'));
let n=0,bad=0;
const chk=(code,where)=>{ const parts=code.split(/(?=<!-- [^>]*\.svelte -->)/); if(parts.length>1){parts.forEach((p,i)=>chk1(p,where+'#'+i));return} chk1(code,where) };
const chk1=(code,where)=>{ if(!/<script|\{#|\$state|<[a-z]/.test(code)) return; n++;
  try{ compile(code,{generate:'client', filename:'X.svelte'}) }catch(e){bad++;console.log('GAGAL',where,e.message.split('\n')[0])} };
for (const [k,l] of Object.entries(d)) {
  if (l.lang==='svelte' && l.code) chk(l.code,k);
  for (const [i,e] of (l.exs||[]).entries()) if ((e.lang||l.lang)==='svelte') chk(e.code,k+' ex'+i);
  for (const [i,s] of (l.so||[]).entries()) if (s.lang==='svelte' && s.a) chk(s.a,k+' so'+i);
}
console.log('dicek',n,'gagal',bad);
if (bad) process.exit(1);
