/* R51: paspaudus „Pridėti“ Kiemo kataloge pranešimas „Pridėta: …“ matomas virš katalogo lango (ne po juo). */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open(), pg = A.pg, c = L.checker('ekranas-r51');
  await L.openTpl(pg, 'mansarda-130');
  for (const w of [1440, 390]) {
    await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(500);
    await pg.evaluate(() => N.Kiemas.open('pools')); await pg.waitForSelector('#ekKiemas [data-kcat]', { timeout: 20000 });
    await pg.locator('#ekKiemas [data-kcat]').first().click(); await pg.waitForTimeout(600);
    const r = await pg.evaluate(() => { const t = document.getElementById('toast'), b = t.getBoundingClientRect(); t.style.pointerEvents = 'auto';
      const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); t.style.pointerEvents = '';
      return { on: t.classList.contains('on'), tx: t.textContent.slice(0, 40), seen: !!top && t.contains(top), open: !document.getElementById('ekKiemas').hidden }; });
    c.chk(r.open && r.on && r.seen && /Pridėta/.test(r.tx), w + ' px: pranešimas matomas virš katalogo ' + JSON.stringify(r));
    await pg.evaluate(() => N.Kiemas.close()); await pg.waitForTimeout(4500);
  }
  await A.close(); c.summary();
})().catch((e) => { console.error(e); process.exit(1); });
