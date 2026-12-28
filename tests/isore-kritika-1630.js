/* X (kritika galutinė 1630): K3 – 02: kraigas „skersai“ pailgo sparno su kitu stogu elgiasi kaip „išilgai“ (be 3 m per aukšto atviro frontono);
   37: plokščio stogo (šiuolaikinio) kubo termomedienos fasadas be savaime baltų apvadų ir kampinių lentų; šlaitinio stogo mediniam namui – lieka.
   node tests/isore-kritika-1630.js */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
(async () => {
  const R = L.checker('ISORE-KRITIKA-1630'), A = await L.open({});
  await L.openTpl(A.pg, 'seimos-100'); await A.pg.evaluate(() => N.Isore.load());
  const dir = path.join(__dirname, '..', 'docs', 'aruodas', 'namai'), H = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((x) => x.startsWith('02-'))), 'utf8'));
  const r = await A.pg.evaluate((H) => {
    const p = N.App.p; delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = H.levels.map((l) => Object.assign({}, l)); delete p.roof.lowerKind; delete p.roof.lowerOff;
    H.rooms.forEach((r, i) => p.rooms.push({ id: 'r' + i, type: r.type || 'living', level: r.level, name: r.name, pts: (r.pts || r.contour).map((q) => q.slice()) }));
    Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 60 });
    p.roofs = [{ id: 'sp', type: 'gable', pitch: 35, overhang: 60, rooms: p.rooms.filter((r) => ['Koridorius', 'Miegamasis 1', 'Vonia', 'Miegamasis 2', 'Vaikų kambarys'].includes(r.name)).map((r) => r.id) }]; p._rev++; N.App.commit();
    const top = () => { p._rev++; const m = N.RoofGeo.model(p), q = m.roofs.find((x) => x.id === 'main'); return Math.max(...((q.lines || {}).ridge || []).map((k) => Math.max(k.a[2], k.b[2]))); };
    const o = {}; delete p.roof.ridge; o.auto = top(); p.roof.ridge = 'across'; o.across = top(); p.roof.ridge = 'along'; o.along = top();
    // 37 tipo: termomediena, plokščias stogas / šlaitinis
    delete p.roof.ridge; p.exterior.facade = 'fac-thermowood'; delete p.exterior.winTrim; delete p.exterior.cornerBoards; p.roof.type = 'flat'; p._rev++; N.Core.derive && N.Core.derive.invalidate && N.Core.derive.invalidate(p);
    o.flatTrim = !!N.Core.facade.trimOf(p); o.flatCb = N.Core.facade.cornerBoards(p).length;
    p.roof.type = 'gable'; p._rev++; N.Core.derive && N.Core.derive.invalidate && N.Core.derive.invalidate(p); o.gTrim = !!N.Core.facade.trimOf(p);
    return o; }, H);
  R.chk(Math.abs(r.across - r.auto) < 2 && Math.abs(r.along - r.auto) < 2, `02: kraigo aukštis auto ${Math.round(r.auto)} / išilgai ${Math.round(r.along)} / skersai ${Math.round(r.across)} cm – skersai be per aukšto frontono`, 'X');
  R.chk(!r.flatTrim && r.flatCb === 0, `plokščias stogas + termomediena: savaime apvadų ${r.flatTrim ? 'yra' : 'nėra'}, kampinių lentų ${r.flatCb}`, 'X');
  R.chk(r.gTrim, 'šlaitinis stogas + medinis fasadas: balti apvadai lieka', 'X');
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
