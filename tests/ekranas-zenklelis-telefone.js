/* Naujokas 5 (VIDUS): telefone bakstelėjimas į skirtuko apačią (ant „2 tikrinti“) turi atidaryti skirtuką, ne tik pabraukti ženklelį. node tests/ekranas-zenklelis-telefone.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-zenklelis-telefone');
(async () => {
  const A = await L.open({ viewport: { width: 390, height: 780 } });
  // lietimui reikia savo konteksto (L.open hasTouch neperduoda)
  const ctx = await A.b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  A.pg = await ctx.newPage();
  await A.pg.goto(A.url, { timeout: 120000 });
  await A.pg.evaluate(() => { localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await A.pg.reload({ timeout: 120000 });
  await A.pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.all, null, { timeout: 120000 });
  await A.pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.setStep('plan'); });
  await A.pg.waitForFunction(() => { const b = document.querySelector('#steps .zc'); return b && b.offsetParent && b.textContent.trim(); }, null, { timeout: 30000 }).catch(() => {});
  const b = await A.pg.evaluate(() => { const e = [...document.querySelectorAll('#steps .zc')].find((x) => x.offsetParent && x.textContent.trim()); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, zc: e.dataset.zc, txt: e.textContent, step: N.App.step }; });
  R.chk(!!b, 'skirtukas su ženkleliu matomas', 'EKRANAS');
  if (b) {
    await A.pg.touchscreen.tap(b.x, b.y);
    await A.pg.waitForTimeout(800);
    const step = await A.pg.evaluate(() => N.App.step);
    R.chk(step !== b.step, `bakstelėjus „${b.txt}“ atsidaro skirtukas (${b.step} → ${step})`, 'EKRANAS');
  }
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-ZENKLELIS-TELEFONE: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
