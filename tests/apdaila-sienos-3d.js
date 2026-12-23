// APDAILA (A): sienų apdailos įvairė 3D (a-pbr.js): šešiakampės plytelės, „metro“ glazūra, akmens lukštas, techniniai epoksidai paslėpti sąraše.
// Paleidimas: node tests/apdaila-sienos-3d.js  (paskutinė eilutė „APDAILA SIENOS 3D: OK n/n“)
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-sienos-3d');
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 560 } });
  await L.openTpl(A.pg, 'dviaukstis-180');
  const o = await A.pg.evaluate(async () => {
    const hex = N._pbrSpec(N.MAT['tile-black-hex']), metro = N._pbrSpec(N.MAT['tile-sage-metro']), big = N._pbrSpec(N.MAT['tile-white-big']);
    const x = N._matOf(N.MAT['tile-black-hex'], { overlay: true }); const y = N._matOf(N.MAT['fb-sienos-lankstus-akmuo-1']);
    if (N._pbrFlush) N._pbrFlush(); await new Promise((r) => setTimeout(r, 1500));
    const img = (m) => { const im = m.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 16) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } return [im.width, hi - lo]; };
    return {
      hex: [hex.gen, hex.Wmm], metro: [metro.gen, metro.rough, !!metro.glaze], big: big.gen,
      hexRep: [+x.map.repeat.x.toFixed(2), +x.map.repeat.y.toFixed(2)], stone: img(y), stoneNormal: !!y.normalMap,
      techFlag: !!N.MAT['fl-epoxy-grey'].tech && !!N.MAT['fl-epoxy-beige'].tech,
      inList: N.matsOf('floor').some((m) => m.id === 'fl-epoxy-grey' || m.id === 'fl-epoxy-beige'), stillThere: !!N.MAT['fl-epoxy-grey'], fableInList: N.matsOf('floor').some((m) => /epoksidas/.test(m.id)),
    };
  });
  R.chk(o.hex[0] === 'hexTiles' && o.big === 'tiles', 'šešiakampės plytelės – hexTiles, įprastos – tiles', 'APDAILA', o);
  R.chk(o.hexRep[0] > 2 && o.hexRep[0] < 3 && o.hexRep[1] > 2.5 && o.hexRep[1] < 3.2, 'šešiakampės plytelės: raštas ir mastelis (2 plytelės × 2 eilės)', 'APDAILA', o.hexRep);
  R.chk(o.metro[0] === 'bricks' && o.metro[1] <= 0.25 && o.metro[2], '„metro“ plytelės – glazūruotos (šiurkštumas ≤ 0,25)', 'APDAILA', o.metro);
  R.chk(o.stone[1] > 60 && o.stoneNormal, 'akmens lukštas: raštas su kontrastu ir normalė', 'APDAILA', o.stone);
  R.chk(o.techFlag && !o.inList && o.stillThere && o.fableInList, 'senieji epoksidai – techniniai: paslėpti sąraše, N.MAT lieka, nauji matomi', 'APDAILA', o);
  const j = await A.pg.evaluate(() => {
    const id = N.MatPicker.jointId('tile-white-big', '#2d2e30'), ok = N.MatPicker.ensureId(id), m = N.MAT[id], base = N.MAT['tile-white-big'];
    const p = N.App.p, r = p.rooms.find((q) => q.type === 'bath' && q.level === 1), t0 = N.Core.derive(p).cost.total, old = r.tile;
    r.tile = { mat: id, h: 'full' }; p._rev = (p._rev || 0) + 1; const t1 = N.Core.derive(p).cost.total; r.tile = old; p._rev++;
    const sp = N._pbrSpec(N.MAT['fa-sm-120x120-1']), sp2 = N._pbrSpec(base);
    return { id, ok: !!ok, joint: m && m.joint, price: m && m.price === base.price, delta: Math.abs(t1 - t0), grout120: sp.groutMM, grout60: sp2.groutMM, panel: !!N.MAT['fb-sienos-vandens-plokstes-1'], water: N.apWetGlass && !!N.apWetGlass().userData.apWetGlass };
  });
  R.chk(j.ok && j.joint === '#2d2e30' && j.price, 'siūlių spalva: id „plytelė^rrggbb“, ta pati plytelė ir kainos kodas', 'APDAILA', j);
  R.chk(j.grout120 <= 1.5 && j.grout60 <= 3 && j.panel && j.water, 'didelio formato siūlė ≤ 1,5 mm, vandens plokštės ir šlapias stiklas yra', 'APDAILA', j);
  R.chk(!A.log.err.length, 'be konsolės klaidų', 'APDAILA', A.log.err.slice(0, 2));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA-SIENOS-3D: KRENTA – ' + e.message); process.exit(1); });
