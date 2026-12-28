/* KOKYBĖ e1228: visi šablonai pasiekia privalomą A++ (normų patikroje nėra energijos klasės įspėjimo).
   Atskaita: naktis-cedreo 3ffdd13e – 0 iš 311. node tests/kokybe-aplusplus.js */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-aplusplus');
(async () => {
  const A = await L.open();
  const r = await A.pg.evaluate(() => {
    const all = () => N.TEMPLATES.concat(N.TplPlus.all()), ids = [...new Set(all().map((t) => t.id))], bad = [];
    if (N.App.v3) N.App.v3._kokPause = true;
    for (const id of ids) {
      const p = N.normalize(all().find((x) => x.id === id).build()); N.App.p = p;
      if (N.Norms.check(p).some((x) => x.code === 'energy' && x.severity !== 'info')) { const E = N.Core.derive(p).energy; bad.push(`${id} ${E.cls} (${(E.failA || []).join(',')}; U grindų ${E.uFloor.toFixed(3)})`); }
    }
    return { n: ids.length, bad };
  });
  R.chk(r.n >= 300, `šablonų: ${r.n}`, 'P');
  R.chk(!r.bad.length, `visi šablonai A++: nepasiekia ${r.bad.length} iš ${r.n}`, 'STATYB', r.bad.slice(0, 6).join(' | '));
  R.summary(); await A.close();
})().catch((e) => { console.log('KOKYBE-APLUSPLUS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
