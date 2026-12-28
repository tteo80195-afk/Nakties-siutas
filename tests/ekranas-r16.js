/* R16 (VIDUS): kai naujas baseinas telpa tik mažesnis, kortelėje parašytas dydis – kaina „staiga“ nesumažėja be paaiškinimo. node tests/ekranas-r16.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-r16');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await A.pg.waitForTimeout(2000);
  await A.pg.evaluate(() => N.Kiemas.open('pools'));
  await A.pg.waitForSelector('#ekKiemas [data-kadd]', { timeout: 30000 });
  await A.pg.waitForTimeout(1500);
  const card = () => A.pg.evaluate(() => { const c = [...document.querySelectorAll('#ekKiemas .ek-kc')].find((x) => /Stačiakampis/.test(x.querySelector('b').textContent)); return { price: c.querySelector('.ek-kp').textContent, note: (c.querySelector('.ek-ksm') || {}).textContent || '' }; });
  const add = async () => { await A.pg.evaluate(() => [...document.querySelectorAll('#ekKiemas .ek-kc')].find((x) => /Stačiakampis/.test(x.querySelector('b').textContent)).querySelector('[data-kadd]').click()); await A.pg.waitForTimeout(2000); };
  const a = await card();
  R.chk(!a.note, `pirmas baseinas pilno dydžio – pastabos nėra (${a.price})`, 'EKRANAS', a.note);
  await add();
  const b = await card();
  await add();
  const its = await A.pg.evaluate(() => N.App.p.items.filter((i) => /baseinas/.test(i.cat)).map((i) => [i.w, i.d]));
  const s = its[1] || [], full = its[0] || [];
  if (b.price === a.price) R.chk(!b.note, `kaina nepasikeitė (${b.price}) – pastabos nereikia`, 'EKRANAS');
  else {
    const m = (v) => (v / 100).toFixed(1).replace('.', ',').replace(/,0$/, '');
    R.chk(!!s[0] && b.note.includes(m(s[0])) && b.note.includes(m(s[1])), `kaina ${a.price} → ${b.price}: kortelėje dydis, kuris bus dedamas (${m(s[0])} × ${m(s[1])} m)`, 'EKRANAS', b.note || '(pastabos nėra)');
  }
  await A.pg.screenshot({ path: process.env.KADRAS || require('path').join(require('os').tmpdir(), 'r16.png') });
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-R16: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
