/* IŠORĖ: šlaito sklype garažo grindys ir vartai sutampa su žeme prieš vartus (±5 cm, kaip KOKYBĖS kokybe-garazas).
   Greitas matavimas per visus šablonus su garažu: N.Terrain.ground 80 cm prieš vartus prieš garažo grindų lygį. */
const L = require('./kokybe/lib.js');
const R = L.checker('isore-garazas-slaite');

(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg;
  pg.setDefaultTimeout(0);
  const ids = await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).filter((t) => { try { const p = t._p || (t._p = N.normalize(t.build())); return p.rooms.some((r) => r.type === 'garage' && r.level === 0); } catch (e) { return false; } }).map((t) => t.id));
  const bad = [];
  for (const id of ids) {
    const r = await pg.evaluate(async (id) => {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 150));
      const p = N.App.p, g = p.rooms.find((x) => x.type === 'garage' && x.level === 0), d = N.Core.site.garageDoors(p)[0];
      if (!g || !d) return null;
      return Math.round(N.Arch.floorOff(p, g) - N.Terrain.ground(p, d.c[0] + d.n[0] * 80, d.c[1] + d.n[1] * 80));
    }, id);
    if (r != null && Math.abs(r) > 5) bad.push(`${id}: ${r} cm`);
  }
  console.log(`šablonų su garažu ${ids.length}`);
  R.chk(ids.length > 50, 'šablonų su garažu rasta ' + ids.length, 'imtis');
  R.chk(!bad.length, `garažo grindys sutampa su žeme prieš vartus: blogai ${bad.length} ${bad.join(', ')}`, 'garažas');
  R.chk(!A.log.err.length, 'konsolės klaidų ' + A.log.err.length, 'konsolė');
  await A.close();
  R.summary();
})();
