// X / Išorė: laužtinis (mansardinis) pagrindinis stogas – N.RoofGeo.model(p).main.legacyInfo { pitches, low, up, ridges } perskaitomas matuokliui (70° / 25° laukai).
const L = require('./kokybe/lib.js');
const R = L.checker('isore-mansarda-info');
(async () => {
  const A = await L.open(); await L.openTpl(A.pg, 'seimos-100'); await A.pg.evaluate(() => N.Isore.load());
  const r = await A.pg.evaluate(() => { const p = N.App.p; p.roof.type = 'mansard'; p.roof.mansard = { low: 70, up: 25 }; p._rev++; const q = N.RoofGeo.model(p).roofs.find((x) => x.id === 'main'); return q && q.legacyInfo; });
  R.chk(r && r.low === 70 && r.up === 25 && r.pitches.join() === '70,25', `legacyInfo nuolydžiai ${r && r.pitches}`, 'X');
  R.chk(r && r.ridges.length >= 1 && r.faces >= 8, `kraigų ${r && r.ridges.length}, šlaitų ${r && r.faces}`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų', 'X');
  R.summary(); await A.close();
})();
