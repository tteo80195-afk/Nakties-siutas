// APDAILA (A): „Apstatyti visą namą“ naujiems / sudėtingiems namams (kritika K2): miegamasis visada su lova (ir prie stiklinių sienų), virtuvėje šaldytuvas, mažame WC – praustuvas,
// 3 m² vaikų kambaryje – lova, prieškambaris be vonios plytelių; be „Netilpo“ pranešimų. Namai: docs/aruodas/projektai/37-kabantis-kubas, 02-L-istriza.
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('apdaila-apstatymas');
const IDS = ['37-kabantis-kubas', '02-L-istriza'].filter((i) => !process.argv[2] || i.startsWith(process.argv[2]));
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg;
  for (const id of IDS) {
    const P = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'docs', 'aruodas', 'projektai', id + '.json'), 'utf8'));
    await L.openTpl(pg, 'seimos-100', 30000); await pg.evaluate((P) => N.App.setProject(P, true), P);
    const o = await pg.evaluate(() => {
      const p = N.App.p; p.items = p.items.filter((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs);
      const res = N.furnishHouse(p, { userItems: 'keep', style: null, decor: false });
      const rs = p.rooms.filter((r) => !N.isOutdoor(r)), cats = (r) => p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts)).map((it) => it.cat);
      const bad = [];
      for (const r of rs) {
        const c = cats(r), has = (re) => c.some((x) => re.test(x));
        if (r.type === 'bedroom' && !has(/^bed/)) bad.push(r.name + ': nėra lovos');
        if (r.type === 'kids' && !has(/^(bed|bunk)/)) bad.push(r.name + ': nėra lovos');
        if (r.type === 'kitchen' && !has(/^(fridge|kit-tall)/)) bad.push(r.name + ': nėra šaldytuvo');
        if (r.type === 'kitchen' && !has(/^kit-/)) bad.push(r.name + ': nėra virtuvės baldų');
        if (r.type === 'wc' && !has(/^(sink|laundry-sink)/)) bad.push(r.name + ': nėra praustuvo');
        if (r.type === 'wc' && !has(/^toilet/)) bad.push(r.name + ': nėra unitazo');
        if (r.tile && !(N.ROOM_TYPES[r.type] || {}).wet && !['kitchen', 'sauna', 'garage', 'tech', 'storage', 'utility', 'laundry', 'boiler'].includes(r.type)) bad.push(r.name + ': sausas kambarys su plytelėmis');
      }
      let chk = null; try { chk = N.FurnCheck && N.FurnCheck.compute ? [0, 1, 2].flatMap((li) => N.FurnCheck.compute(p, li) || []).map((x) => x.kind || x.code || x.type || '?').reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {}) : null; } catch (e) { chk = 'klaida ' + e.message; }
      return { missing: res.missing, bad, chk };
    });
    R.chk(!o.bad.length, `${id}: kambariai su būtinais baldais, prieškambaris be plytelių`, 'APDAILA', o.bad.join('; '));
    R.chk(!o.missing.length, `${id}: apstatymas be „netilpo“ pranešimų`, 'APDAILA', o.missing.join('; '));
    console.log('  ' + id + ' baldų patikra: ' + JSON.stringify(o.chk));
  }
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA-APSTATYMAS: lūžo – ' + e.stack); process.exit(1); });
