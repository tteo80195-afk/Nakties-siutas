/* IŠORĖ (naujokas R4): „Šeimos namas“ → Išorė → kitas stogo tipas – sienų fasadas nepasikeičia; „Atšaukti“ grąžina pradinį.
   node tests/isore-fasadas-stogas.js [kadrų katalogas] */
const L = require('./kokybe/lib'), path = require('path');
const R = L.checker('isore-fasadas-stogas');
const SHOT = process.argv[2];
(async () => {
  const A = await L.open(), pg = A.pg;
  await L.openTpl(pg, 'seimos-100'); await pg.waitForTimeout(1000);
  await pg.click('#steps [data-step="out"]'); await pg.waitForTimeout(1500);
  const walls = () => pg.evaluate(() => {
    const p = N.App.p, g = N.levelGeom(p, 0);
    return g.walls.filter((w) => w.ext).map((w) => `${Math.round(w.a[0])},${Math.round(w.a[1])}-${Math.round(w.b[0])},${Math.round(w.b[1])}:${N.Core.facade.wallMat(p, 0, w).mat}`).sort().join(' ');
  });
  const w0 = await walls(), acc0 = await pg.evaluate(() => (N.App.p.exterior || {}).accentOn || 'auto');
  for (const t of ['hip', 'flat', 'gable']) {
    await pg.click(`button[data-roof="${t}"]`); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => N.App.p.roof.type), w = await walls();
    const diff = w.split(' ').filter((x) => !w0.split(' ').includes(x));
    R.chk(r === t && w === w0, `stogas „${r}“: pasikeitusių sienų ${diff.length}${diff.length ? ' (' + diff.slice(0, 3).join(' ') + ')' : ''}`, 'IŠORĖ');
    if (SHOT && t === 'hip') await pg.screenshot({ path: path.join(SHOT, 'r4-hip.png') });
  }
  for (let i = 0; i < 3; i++) { await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(600); }
  const b = await pg.evaluate(() => [N.App.p.roof.type, (N.App.p.exterior || {}).accentOn || 'auto']);
  R.chk(b[1] === acc0 && (await walls()) === w0, `po 3 × „Atšaukti“: stogas ${b[0]}, akcento vieta „${b[1]}“ (buvo „${acc0}“)`, 'IŠORĖ');
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
