/* Naujokas 1 (VIDUS): paspaudus gaminio kortelę aprašas su „Pasirinkti šį variantą“ turi būti matomas, ne už tūkstančių px. node tests/variantai-detale-matoma.js */
const L = require('./kokybe/lib.js');
const R = L.checker('variantai-detale-matoma');
(async () => {
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 780 }]) {
    const A = await L.open({ viewport: vp, hasTouch: vp.width < 500, isMobile: vp.width < 500 });
    await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
    await A.pg.waitForTimeout(2000);
    await A.pg.evaluate(() => { const A = N.App; A.setStep('finish'); A.select({ kind: 'room', id: A.p.rooms.find((q) => /Virtuv/.test(q.name)).id }); });
    await A.pg.waitForTimeout(1200);
    await A.pg.evaluate(() => { const b = [...document.querySelectorAll('button[data-vk]')].find((x) => /^\s*Grindys/.test(x.textContent)); if (b) b.click(); });
    const opened = await A.pg.waitForSelector('.vk-grid > *', { timeout: 20000 }).then(() => true).catch(() => false);
    await A.pg.waitForTimeout(1500);
    R.chk(opened, `${vp.width}: katalogas atsidaro`, 'VARIANTAI');
    if (opened) {
      const y = await A.pg.evaluate(async () => { document.querySelector('.vk-grid > *').click(); await new Promise((f) => setTimeout(f, 1200)); const b = [...document.querySelectorAll('.vk-det .vk-btn')][0]; const h = document.querySelector('.vk-det h3').getBoundingClientRect(); return { top: Math.round(h.top), btn: Math.round(b.getBoundingClientRect().top), H: innerHeight }; });
      R.chk(y.top >= 0 && y.top < y.H, `${vp.width}: aprašo antraštė matoma (${y.top} px iš ${y.H}, mygtukas ${y.btn})`, 'VARIANTAI', JSON.stringify(y));
    }
    await A.close();
  }
  R.summary();
})().catch((e) => { console.log('VARIANTAI-DETALE-MATOMA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
