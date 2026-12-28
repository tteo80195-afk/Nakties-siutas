/* R46 (VIDUS): „Kiemas“ katalogo kortelėse matomas paveikslas (Dangos; Baseinai – ir kubilai, pirtys). node tests/ekranas-r46.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-r46');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  for (const tab of ['paving', 'pools']) {
    await A.pg.evaluate((k) => N.Kiemas.open(k), tab);
    await A.pg.waitForSelector('#ekKiemas .ek-kcat', { timeout: 30000 });
    await A.pg.evaluate(() => { const b = document.querySelector('#ekKiemas [data-kmore]'); if (b) b.click(); });
    await A.pg.waitForTimeout(1200);
    const r = await A.pg.evaluate(() => {
      const cards = [...document.querySelectorAll('#ekKiemas .ek-kcat')];
      const blank = cards.filter((c) => {
        const box = c.querySelector('.ek-kpv').getBoundingClientRect();
        return ![...c.querySelectorAll('.ek-kpv > svg, .ek-kpv > canvas:not([hidden])')].some((e) => { const b = e.getBoundingClientRect(); return b.height > 40 && b.top < box.top + 4 && b.bottom > box.bottom - 4; });
      });
      return { n: cards.length, blank: blank.length, ex: blank.slice(0, 3).map((c) => c.querySelector('b').textContent) };
    });
    R.chk(r.n > 0 && !r.blank, `${tab}: katalogo kortelės be paveikslo ${r.blank} iš ${r.n}`, 'EKRANAS', r.ex.join(' | '));
    if (tab === 'paving') {
      await A.pg.evaluate(() => document.querySelector('#ekKiemas .ek-kcat').scrollIntoView({ block: 'start' }));
      await A.pg.screenshot({ path: process.env.KADRAS || require('path').join(require('os').tmpdir(), 'r46.png') });
    }
    await A.pg.evaluate(() => N.Kiemas.close());
  }
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-R46: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
