/* R29 (VIDUS): virtuvėje iš anksto siūloma prijuostė, vonioje – vonios sienos; pasirinkta zona išlieka. node tests/apdaila-zona-virtuve.js */
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-zona-virtuve');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await A.pg.waitForTimeout(2000);
  const zone = async (re) => {
    await A.pg.evaluate((s) => { const A = N.App; A.setStep('finish'); A.select({ kind: 'room', id: A.p.rooms.find((q) => new RegExp(s).test(q.name)).id }); }, re);
    await A.pg.waitForTimeout(1200);
    return A.pg.evaluate(() => { const e = document.querySelector('#pb select[data-ap="zone"]'); return e ? e.value : null; });
  };
  const k = await zone('Virtuv'), v = await zone('Vonia|Vonios|WC|San');
  R.chk(k === 'splash', `virtuvėje iš anksto: ${k} (turi būti splash – prijuostė)`, 'APDAILA');
  R.chk(v === 'surround', `vonioje iš anksto: ${v} (turi būti surround)`, 'APDAILA');
  await A.pg.evaluate(() => { const e = document.querySelector('#pb select[data-ap="zone"]'); e.value = 'full'; e.dispatchEvent(new Event('change', { bubbles: true })); });
  await A.pg.waitForTimeout(500);
  const k2 = await zone('Virtuv');
  R.chk(k2 === 'full', `pasirinkta zona išlieka kitame kambaryje: ${k2}`, 'APDAILA');
  R.summary();
  await A.close();
})().catch((e) => { console.log('APDAILA-ZONA-VIRTUVE: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
