/* Naujokas 2 (VIDUS): plytelių zona ir grindjuostė dar neįeina į bendrą namo sumą – skydelis tai pasako, o ne rodo vien „Pokytis: 0 €“. node tests/apdaila-zona-suma.js */
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-zona-suma');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await A.pg.waitForTimeout(2000);
  const x = await A.pg.evaluate(async () => {
    const App = N.App, p = App.p, Z = N.Apdaila.zones, r = p.rooms.find((q) => q.type === 'bath');
    const mat = Object.keys(N.MAT).find((k) => N.MAT[k].group === 'tile' && N.MAT[k].price && N.MAT[k].src);
    const tot0 = Math.round(N.estimate(p).total);
    Z.apply(p, r.id, 'full', { mat });
    App.setStep('finish'); App.select({ kind: 'room', id: r.id });
    await new Promise((f) => setTimeout(f, 1500));
    const zona = Z.lines(p).filter((l) => l.room === r.id).reduce((s, l) => s + l.total, 0);
    return { tot0, tot1: Math.round(N.estimate(p).total), zona: Math.round(zona), txt: (document.querySelector('#pb .ap-neiskaiciuota') || {}).textContent || '' };
  });
  R.chk(x.zona > 0, 'zona turi kainą', 'APDAILA', JSON.stringify(x));
  R.chk(x.tot1 !== x.tot0 || (/neįskaičiuot/.test(x.txt) && x.txt.replace(/\D/g, '').includes(String(x.zona).slice(0, 2))), `zonos suma ${x.zona} € arba bendroje sumoje, arba aiškiai parašyta, kad neįskaičiuota: „${x.txt}“ (suma ${x.tot0} → ${x.tot1})`, 'APDAILA');
  R.summary();
  await A.close();
})().catch((e) => { console.log('APDAILA-ZONA-SUMA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
