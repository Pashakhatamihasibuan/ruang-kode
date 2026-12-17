/* Dipakai tools/gen/excel.py: menghitung contoh rumus dan memeriksa misi lab dengan mesin rumus yang sama
   dengan yang berjalan di browser (src/js/viz-xl.js). Masukan JSON lewat stdin, keluaran JSON. */
const X = require('../../src/js/viz-xl.js');
const inp = JSON.parse(require('fs').readFileSync(0, 'utf8'));
function sheet(L) {
  const s = new X.Sheet();
  (L.d || []).forEach((row, r) => row.forEach((v, c) => { if (v !== '' && v != null) s.set(X.addr(r, c), v); }));
  Object.entries(L.x || {}).forEach(([a, v]) => s.set(a, v));
  return s;
}
const out = inp.jobs.map(job => {
  if (job.k === 'ex') {
    return job.items.map(it => {
      const s = sheet(job);
      for (const [a, v] of Object.entries(it.pre || {})) s.set(a, v);
      const at = it.at || 'ZZ1'; s.set(at, it.f); const p = X.parseAddr(at); const v = s.val(p.r, p.c);
      let txt = X.show(v, it.fmt);
      if (X.isA && it.spill) { const rows = []; for (let i = 0; i < it.spill; i++) { const vv = s.val(p.r + i, p.c); if (vv == null) break; rows.push(X.show(vv, it.fmt)); } txt = rows.join(', '); }
      return { v: txt, err: X.isE(v) ? v.c : null, t: typeof v };
    });
  }
  if (job.k === 'tasks') {
    const s = sheet(job), errs = [];
    job.tasks.forEach((t, i) => {
      const p0 = X.parseAddr(t.at);
      for (const a of X.cells(t.fill || t.at)) { const p = X.parseAddr(a); s.set(a, X.shift(t.a, p.r - p0.r, p.c - p0.c)); }
      for (const a of X.cells(t.fill || t.at)) { const p = X.parseAddr(a); const v = s.val(p.r, p.c); if (X.isE(v) && !t.err) errs.push(`misi ${i + 1} ${a}: ${t.a} → ${v.c}`); }
    });
    const first = job.tasks.map(t => { const p = X.parseAddr(t.at); return X.show(s.val(p.r, p.c)); });
    return { errs, first };
  }
  return null;
});
process.stdout.write(JSON.stringify(out));
