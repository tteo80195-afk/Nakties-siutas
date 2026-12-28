/* IŠORĖ (Aruodo 19): aštuonkampio bokštelio piramidė lieka vartotojo nuolydžio (40°) – nelėkštinama iki pagrindinio kraigo.
   node tests/isore-piramide.js */
const L = require('./kokybe/lib'), path = require('path'), fs = require('fs');
const R = L.checker('isore-piramide');
(async () => {
  const A = await L.open(), pg = A.pg;
  const pj = JSON.parse(fs.readFileSync(path.join(__dirname, 'isore-fixtures', '19-piramide.json'), 'utf8'));
  await pg.evaluate((p) => { N.App.setProject(p); }, pj); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const p = N.App.p, q = p.roofs.find((x) => x.type === 'pyramid'), m = N.RoofGeo.model(p).roofs.find((x) => x.id === q.id);
    return { want: q.pitch, got: [...new Set(m.faces.map((f) => Math.round(f.pitch)))] };
  });
  R.chk(r.got.length === 1 && r.got[0] === r.want, `piramidės šlaitai ${r.got.join('/')}° (nustatyta ${r.want}°)`, 'IŠORĖ');
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
