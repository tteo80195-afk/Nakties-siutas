/* R20 (VIDUS): paprastoje versijoje „Dokumentai“ rodo vieną kainą ir trukmę – tokią pat kaip viršuje; „Statybininkams“ – intervalą.
   node tests/ekranas-r20.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-r20');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.setStep('docs'); });
  await A.pg.waitForTimeout(2500);
  // kaina viršuje apskaičiuojama atidėtai – apkrautoje mašinoje po 2,5 s dar būna „–“; laukiama, kol atsiras (sąlygos tos pačios)
  await A.pg.waitForFunction(() => /\d\s*€/.test((document.querySelector('#pstrip') || {}).innerText || ''), null, { timeout: 30000 }).catch(() => {});
  const read = () => A.pg.evaluate(() => ({ kpi: (document.querySelector('#pb .ek-kpi') || {}).innerText || '', top: (document.querySelector('#pstrip') || {}).innerText || '' }));
  const num = (s) => s.replace(/\s/g, '');
  const simple = await read();
  R.chk(simple.kpi && !/–\s*\d/.test(simple.kpi) && !/rizikomis/.test(simple.kpi), 'paprasta: be intervalų', 'EKRANAS', simple.kpi.replace(/\n/g, ' | '));
  const price = (simple.top.match(/([\d\s]+)€/) || [])[1];
  R.chk(price && num(simple.kpi).includes(num(price) + '€'), `paprasta: kaina santraukoje = viršuje (${price ? price.trim() : '?'} €)`, 'EKRANAS', simple.kpi.replace(/\n/g, ' | '));
  await A.pg.evaluate(() => { document.body.classList.remove('v-simple'); document.body.classList.add('v-builder'); });
  const pro = await read();
  R.chk(/€\s*–/.test(pro.kpi) && /rizikomis/.test(pro.kpi), '„Statybininkams“: intervalas lieka', 'EKRANAS', pro.kpi.replace(/\n/g, ' | '));
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-R20: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
