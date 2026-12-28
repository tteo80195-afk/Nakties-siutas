/* IŠORĖ (Aruodo 19): keturšlaitis „kraigas skersai“ sudėtingame kontūre nestato 74° „adatų“ – nė vienas šlaitas ne statesnis kaip 60°.
   node tests/isore-kraigas-adatos.js */
const L = require('./kokybe/lib'), path = require('path'), fs = require('fs');
const R = L.checker('isore-kraigas-adatos');
(async () => {
  const A = await L.open(), pg = A.pg;
  const pj = JSON.parse(fs.readFileSync(path.join(__dirname, 'isore-fixtures', '19-kraigas-skersai.json'), 'utf8'));
  await pg.evaluate((p) => { N.App.setProject(p); }, pj); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const m = N.RoofGeo.model(N.App.p), F = m.roofs.flatMap((q) => q.faces || []);
    return { n: F.length, max: Math.round(Math.max(...F.map((f) => f.pitch || 0))), ridge: N.App.p.roof.ridge };
  });
  R.chk(r.ridge === 'across' && r.n > 0, `fikstūra: keturšlaitis su „skersai“ (šlaitų ${r.n})`, 'IŠORĖ');
  R.chk(r.max <= 60, `stačiausias šlaitas ${r.max}° (≤ 60°)`, 'IŠORĖ');
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
