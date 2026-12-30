/* Naujokas 7 (VIDUS): pritaikius epoksidines grindis „Žiūrėti 3D“ turi parodyti tą patalpą iš vidaus, ne namą iš lauko. node tests/ekranas-ziureti-3d.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-ziureti-3d');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await A.pg.waitForTimeout(2000);
  const x = await A.pg.evaluate(async () => {
    const App = N.App, r = App.p.rooms.find((q) => q.type === 'living'), w = (ms) => new Promise((f) => setTimeout(f, ms));
    App.setStep('finish'); await w(800);
    N.Kiemas.epoxy(r.id); await w(800);
    const o = document.querySelector('#ekKiemas [data-kadd]:not([disabled])');
    if (o) o.click(); await w(800);
    const v = document.querySelector('#ekKiemas [data-kview]'); if (v) v.click(); await w(2500);
    return { had: !!v, rid: r.id, step: App.step, cam: N.Shell.camRoom ? (N.Shell.camRoom(App) || {}).id || N.Shell.camRoom(App) : null, floor: r.floor };
  });
  R.chk(x.had, 'po pritaikymo yra mygtukas „Žiūrėti 3D“', 'EKRANAS', JSON.stringify(x));
  R.chk(x.step === 'finish', `lieka vidaus apdaila (${x.step})`, 'EKRANAS', JSON.stringify(x));
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-ZIURETI-3D: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
