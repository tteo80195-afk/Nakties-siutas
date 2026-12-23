/* Kritiko testas: nubraižytą namą „Apstatyti visą namą“ paverčia gyvenamu – kiekviename kambaryje yra tai, be ko jis neveikia.
   node tests/kritika-kopija-apstatyta.js <projektas.json,…> [katalogas apstatytiems projektams] */
const fs = require('fs'), path = require('path'), L = require('./kokybe/lib.js');
const MUST = { living: [['sofa', /sofa/]], kitchen: [['viryklė', /kit|hob|stove|oven/], ['plautuvė', /kit|sink/], ['šaldytuvas', /fridge/]], bedroom: [['lova', /bed/], ['spinta', /wardrobe/]], kids: [['lova', /bed/]], bath: [['praustuvas', /sink|vanity|basin/], ['vonia / dušas', /shower|bath/]], wc: [['klozetas', /toilet/], ['praustuvas', /sink|vanity|basin/]], garage: [['automobilis', /^car/]], office: [['stalas', /desk/]], laundry: [['skalbyklė', /washer/]] };
(async () => {
  const R = L.checker('KRITIKA-KOPIJA-APSTATYTA'), A = await L.open({}), pg = A.pg, fl = (process.argv[2] || '').split(',').filter(Boolean), S = {}; let rooms = 0, bad = 0;
  R.chk(fl.length > 0, 'yra ką tikrinti', 'KOKYBĖ', 'nurodykite projektų failus');
  for (const f of fl) {
    const r = await pg.evaluate((q) => { const p = N.normalize(q); let e = null; try { N.furnishHouse(p, { decor: true }); } catch (x) { e = String(x); }
      return { e, p, rooms: p.rooms.filter((k) => !N.isOutdoor(k)).map((k) => ({ n: k.name, t: k.type, l: k.level, m2: +(Math.abs(N.G.area(k.pts)) / 1e4).toFixed(1), it: (p.items || []).filter((i) => (i.level || 0) === k.level && N.G.inPoly([i.x, i.y], k.pts)).map((i) => i.cat) })) }; }, JSON.parse(fs.readFileSync(f, 'utf8')));
    if (process.argv[3]) fs.writeFileSync(path.join(process.argv[3], path.basename(f)), JSON.stringify(r.p));
    const o = []; r.rooms.forEach((k) => { rooms++; const miss = (MUST[k.t] || []).filter((m) => !k.it.some((c) => m[1].test(c))).map((m) => m[0]); if (!/void|attic/.test(k.t) && !k.it.some((c) => /light|lamp|pendant|chandel|spot|^ik-l-/.test(c))) miss.push('šviestuvas'); if (miss.length) { bad++; o.push(`${k.n} ${k.m2} m²: ${miss.join(', ')}`); miss.forEach((m) => { S[k.t + ' ' + m] = (S[k.t + ' ' + m] || 0) + 1; }); } });
    R.chk(!r.e && !o.length, `${path.basename(f, '.json')}: visi ${r.rooms.length} kambariai naudojami`, 'INTERJERAS', (r.e || '') + o.join('; '));
  }
  console.log('Kambarių ' + rooms + ', nepilnų ' + bad + ' ' + JSON.stringify(S)); await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
