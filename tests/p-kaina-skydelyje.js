/* Koordinatorius 2026-12-28: ką tik atidarius šabloną, Plano skydelio „Kaina dabar“ = viršaus juostelė = N.App.est().total (vienas šaltinis).
   Visi šablonai; dalis – 1/4: node tests/p-kaina-skydelyje.js 0/4 ; konkretūs: node tests/p-kaina-skydelyje.js dviaukstis-180,seimos-100 */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg, R = L.checker('p-kaina-skydelyje'), a = process.argv[2] || '';
  let ids = await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id));
  if (/^\d+\/\d+$/.test(a)) { const [k, n] = a.split('/').map(Number); ids = ids.filter((_, i) => i % n === k); } else if (a) ids = a.split(',');
  const bad = [], none = [], temp = [];
  for (const id of ids) {
    await pg.evaluate((id) => N.App.newFromTemplate(id), id);
    await pg.waitForTimeout(400); // iš karto atidarius: laukiama, kol juostelė suskaičiuos ŠĮ projektą (id ir versija)
    await pg.waitForFunction(() => N.Shell._price.pid === N.App.p.id && document.querySelector('#pstrip').dataset.rev === String(N.App.p._rev || 0), null, { timeout: 20000 }).catch(() => {});
    const read = () => pg.evaluate(() => { const n = (s) => +String(s || '').replace(/[^\d]/g, ''), e = document.querySelector('#pb [data-estlive="total"]') || [...document.querySelectorAll('#pb h2')].filter((h) => h.textContent === 'Kaina dabar').map((h) => h.parentNode.querySelector('.big'))[0]; return { pb: e ? n(e.textContent) : null, top: n(document.querySelector('#psum').textContent), est: Math.round(N.App.est().total) }; });
    let r = await read();
    if (r.pb !== r.top || r.top !== r.est) { temp.push(id); await pg.waitForTimeout(3000); r = await read(); } // atidarymo pataisos (baldai, dangos) dar vyksta – klaida tik jei skirtumas lieka
    if (r.pb == null) none.push(id); else if (r.pb !== r.top || r.top !== r.est) { console.log('…', id, JSON.stringify(r)); bad.push(`${id}: skydelyje ${r.pb}, viršuje ${r.top}, sąmatoje ${r.est}`); }
  }
  R.chk(!none.length, `skydelyje yra „Kaina dabar“ (nėra ${none.length} iš ${ids.length})`, 'P', none.slice(0, 6).join(', '));
  R.chk(!bad.length, `skydelis = viršus = sąmata (skiriasi ${bad.length} iš ${ids.length})`, 'P', bad.slice(0, 8).join(' | '));
  console.log(`laikinai (< 3 s po atidarymo) skyrėsi: ${temp.length} iš ${ids.length}${temp.length ? ' – ' + temp.slice(0, 8).join(', ') : ''}`);
  R.summary(); await A.close(); process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
