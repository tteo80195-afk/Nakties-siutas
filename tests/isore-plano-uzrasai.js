/* IŠORĖ (naujokas R34): 2D plane kiemo baseinas ir terasa – su pavadinimu ir plotu, ne tušti stačiakampiai.
   node tests/isore-plano-uzrasai.js [kadras.png] */
const L = require('./kokybe/lib');
const R = L.checker('isore-plano-uzrasai');
(async () => {
  const A = await L.open(), pg = A.pg;
  await L.openTpl(pg, 'seimos-100'); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="site"]').catch(() => {}); await pg.waitForTimeout(800);
  await pg.evaluate(() => {
    const p = N.App.p; p.site = p.site || {}; p.site.objects = p.site.objects || [];
    const rect = (x, y, w, h) => ({ t: 'polygon', pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
    p.site.objects.push({ id: 'st-pool', kind: 'pool', geom: rect(200, 1300, 600, 350), cfg: { depth: 150, type: 'concrete' }, by: 'kiemas' },
      { id: 'st-deck', kind: 'deck', geom: rect(900, 1300, 500, 400), cfg: { mat: 'out-deck' }, by: 'kiemas' });
    N.App.commit();
  });
  await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => [...document.querySelectorAll('.site-objs text.site-lbl')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => t.textContent));
  R.chk(r.includes('Baseinas') && r.includes('Terasa') && r.filter((x) => /m²$/.test(x)).length >= 2, `2D plano užrašai: ${r.join(' | ') || 'nėra'}`, 'IŠORĖ');
  if (process.argv[2]) await pg.screenshot({ path: process.argv[2] });
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
