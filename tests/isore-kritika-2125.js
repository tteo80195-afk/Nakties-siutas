// X / Išorė (KRITIKAS 21:25): K11 baltos kampų lentos nebelenda per mansardos / pastogės stogą; S2 saulės elektrinė (p.utilities.solar) matoma 3D ir nedubliuojama sąmatoje,
// stovo išvadai per stogą. Naudojimas: node tests/isore-kritika-2125.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-kritika-2125');
(async () => {
  const A = await L.open();
  // K11: mediniai mansardiniai namai
  for (const tpl of ['mansarda-130', 'klasika-mansarda']) {
    await L.openTpl(A.pg, tpl);
    const k = await A.pg.evaluate(() => {
      const p = N.App.p; p.exterior.facade = 'fac-wood-honey'; p.exterior.upper = 'fac-wood-honey'; p._rev++;
      const F = N.Core.facade, cb = F.cornerBoards(p), top = N.topLevel(p), kn = N.Attic.kneeOf(p, top), z0 = N.levelZ(p, top);
      const up = cb.filter((c) => c.li === top);
      return { n: cb.length, nUp: up.length, kn, maxTop: up.length ? Math.max(...up.map((c) => c.y1 - z0)) : 0, roof: p.roof.type, ground: cb.filter((c) => c.li === 0).length };
    });
    R.chk(k.n > 0 && k.ground > 0, `${tpl}: kampų lentos yra (${k.n})`, 'X');
    R.chk(k.kn > 0 ? k.nUp > 0 && k.maxTop <= k.kn + 10 : true, `${tpl}: pastogės aukšte lenta ${Math.round(k.maxTop)} cm ≤ pusaukštė sienelė ${k.kn} cm + 10 (K11)`, 'X');
  }
  // S2: elektrinė tik per p.utilities.solar
  await L.openTpl(A.pg, 'seimos-100');
  const s = await A.pg.evaluate(async () => {
    const p = N.App.p; delete p.exterior.solar; p.utilities = p.utilities || {}; p.utilities.solar = 3; p._rev++; N.App.commit();
    const F = N.Core.facade, m = F.solarModel(p), est = N.estimate(p), ids = est.lines.map((l) => l.id);
    const z = [];
    N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100));
    N.App.v3.scene.traverse((o) => { if (o.isMesh && o.userData && /solar|vent/.test(o.userData.zone || '')) z.push(o.userData.zone); });
    const st = N.Eng && N.Eng.view ? ((N.Eng.view(p).plumb || []).filter((q) => q.t === 'stack' && q.level === N.topLevel(p))) : [];
    const sf = st.map((q) => N.RoofGeo.surfaceAt(N.RoofGeo.model(p), q.x, q.y));
    return { on: m.on, implied: m.implied, n: m.n, kW: m.kW, dup: ids.filter((i) => /^NAM-SAE-01/.test(i)).length, zones: [...new Set(z)], stacks: st.length, surf: sf.filter((v) => v != null).length };
  });
  R.chk(s.on && s.implied && s.n >= 6 && s.n <= 8, `3 kW (p.utilities.solar) → ${s.n} modulių ant stogo (numanomas), ${s.kW} kW`, 'X');
  R.chk(s.dup === 0, 'numanomos elektrinės nekainojame dukart (NAM-SAE-01 eilučių nėra)', 'X');
  R.chk(s.zones.includes('solar'), '3D scenoje yra saulės modulių tinklelis', 'X');
  R.chk(s.stacks === 0 || (s.surf === s.stacks && s.zones.includes('vent')), `stovo išvadai per stogą: ${s.stacks} stovų, 3D vamzdžių zona ${s.zones.includes('vent') ? 'yra' : 'nėra'}`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})();
