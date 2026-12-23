/* Kritiko testas: iš katalogo padėtas priestatas (balkonas, stogelis, terasa…) stovi savo aukšte, o ne danguje – aukštis neimamas iš plano koordinatės.
   node tests/kritika-priestatas-aukstis.js – kiekvieno tipo pirmas variantas padedamas prie pietinės sienos ir išmatuojamas 3D */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-PRIESTATAS-AUKSTIS'), A = await L.open({}), pg = A.pg;
  await L.openTpl(pg, 'inf-1a-0r-3m-04', 25000);
  const tipai = await pg.evaluate(() => { const s = {}; Object.keys(N.ITEMS).forEach((c) => { const a = N.ITEMS[c].arch; if (a && !s[a.type]) s[a.type] = c; }); return s; });
  let n = 0; const bad = [];
  for (const [tipas, cat] of Object.entries(tipai)) {
    const r = await pg.evaluate(async (cat) => {
      const p = N.App.p, T = window.THREE, v = N.App.v3; const g = N.levelGeom(p, 0); let yMax = -1e9, xs = [];
      g.walls.forEach((w) => [w.a, w.b].forEach((q) => { yMax = Math.max(yMax, q[1]); xs.push(q[0]); })); const x = (Math.min(...xs) + Math.max(...xs)) / 2;
      const it = { id: 'kritika1', level: 0, cat, x, y: yMax + 60, rot: 0 }; p.items.push(it); p._rev = (p._rev || 0) + 1;
      const rec = N.IsoreArch.list(p).find((q) => q.itemId === 'kritika1'); const o = rec ? { y: rec.y == null ? null : rec.y, plane: it.y } : null;
      p.items = p.items.filter((i) => i.id !== 'kritika1'); p._rev++; return o; }, cat);
    if (!r) continue; n++;
    if (r.y != null && Math.abs(r.y - r.plane) < 1) bad.push(tipas + ' ' + Math.round(r.y) + ' cm');
  }
  R.chk(n >= 5, 'priestatų tipų patikrinta ≥ 5', 'KOKYBĖ', String(n));
  R.chk(!bad.length, `priestato aukštis nepaimtas iš plano koordinatės (${n} tipų)`, 'IŠORĖ', bad.join(', '));
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
