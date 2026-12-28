/* R47: suskleidus 2D langelį lieka pavadinimas „2D planas“ (ne tuščia juosta su dviem ženkliukais). */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open(), pg = A.pg, c = L.checker('ekranas-r47');
  await L.openTpl(pg, 'mansarda-130');
  for (const w of [1440, 1280, 900]) {
    await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(500);
    await pg.click('#inFold'); await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => { const e = document.getElementById('inTitle'), b = e.getBoundingClientRect(), bar = document.getElementById('inbar').getBoundingClientRect(), f = document.getElementById('inFold').getBoundingClientRect();
      return { off: document.getElementById('main').classList.contains('inoff'), tx: e.textContent, w: Math.round(b.width), clip: e.scrollWidth > e.clientWidth + 1, inside: f.right <= bar.right + 1 }; });
    c.chk(r.off && r.w > 40 && !r.clip && r.inside && /2D/.test(r.tx), w + ' px: suskleistame langelyje matomas pavadinimas ' + JSON.stringify(r));
    await pg.click('#inFold'); await pg.waitForTimeout(400);
  }
  await A.b.close(); c.summary(); process.exit(c.fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
