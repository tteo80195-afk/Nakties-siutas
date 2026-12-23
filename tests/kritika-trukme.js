/* Kritiko testas: ta pati statybos trukmė viršutinėje juostoje ir atidarytame Sąmatos / Statybos stalčiuje. node tests/kritika-trukme.js [šablonai] */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-TRUKME'), A = await L.open({ viewport: { width: 1600, height: 900 } }), pg = A.pg;
  for (const id of (process.argv[2] || 'g-1-0-4-3,inf-1a-0r-2m-01,g-15-0-3-5').split(',')) {
    await L.openTpl(pg, id, 25000); await pg.waitForTimeout(3000);
    for (const n of ['Sąmata', 'Statyba']) { await pg.locator('li', { hasText: n }).first().click({ timeout: 5000 }); await pg.waitForTimeout(2000);
      const v = await pg.evaluate(() => [...new Set([...document.body.innerText.matchAll(/≈ (\d+,\d) mėn\./g)].map((m) => m[1]))]);
      R.chk(v.length === 1, `${id} · ${n}: viena trukmė`, 'EKRANAS', v.join(' ir ') || 'nerasta'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); } }
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
