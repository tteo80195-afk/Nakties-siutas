/* VIDUS: mažoje svetainėje „privalomų daiktų“ žingsnis lūždavo (sofa2 neturi dydžio „2“) ir likusiems kambariams jų nebepridėdavo. node tests/interjeras-dydis-nera.js */
const L = require('./kokybe/lib.js');
const R = L.checker('interjeras-dydis-nera');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  A.pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
  for (const id of ['inf-ma-0r-2m-01', 'inf-ma-0r-1m-02']) {
    errs.length = 0;
    const x = await A.pg.evaluate(async (i) => { N.App.newFromTemplate(i); await new Promise((f) => setTimeout(f, 2000)); const p = N.App.p; return { sofa: p.items.filter((q) => /^sofa/.test(q.cat)).length, kit: p.items.filter((q) => /^kit-/.test(q.cat)).length, items: p.items.length }; }, id);
    R.chk(!errs.length, `${id}: apstatymas be klaidų (${errs.length})`, 'INTERJERAS', errs[0] || '');
    if (id === 'inf-ma-0r-2m-01') R.chk(x.sofa > 0, `${id}: svetainėje yra sofa (${x.sofa}), daiktų ${x.items}`, 'INTERJERAS');
    R.chk(x.kit > 0, `${id}: virtuvės modulių ${x.kit} (patalpa „Virtuvė su svetaine“)`, 'INTERJERAS');
  }
  R.summary();
  await A.close();
})().catch((e) => { console.log('INTERJERAS-DYDIS-NERA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
