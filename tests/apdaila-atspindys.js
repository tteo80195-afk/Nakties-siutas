// APDAILA (A): epoksidinių grindų planarinis atspindys (parts3d/apdaila-3d4.js + a-pbr.js apMirrorShader).
// Tikrina: aukštoje kokybėje su epoksidu matomas atspindžio pasas (N.apRefl.on = 1, tekstūra nepiešta tuščia – yra ne tamsūs taškai);
// žemoje – išjungtas; paprastose grindyse (parketas) – išjungtas; konsolė švari.
// Paleidimas: node tests/apdaila-atspindys.js  (paskutinė eilutė „APDAILA ATSPINDYS: OK n/n“)
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-atspindys');
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 560 } });
  await L.openTpl(A.pg, 'dviaukstis-180');
  const run = (floor, q) => A.pg.evaluate(async ([floor, q]) => {
    const p = N.App.p, v = N.App.v3, r = p.rooms.find((x) => x.level === 0 && !N.isOutdoor(x) && N.G.inPoly([300, 800], x.pts));
    if (floor) { r.floor = floor; if (floor === 'fl-carpet-grey') p.rooms.forEach((x) => { x.floor = floor; }); } p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setQuality(q);
    N.App.setCamType('first', [80, 980]); const w = v.walk; w.x = 80; w.y = 980; w.level = 0; w.path = null; w.yaw = Math.atan2(507 - 980, 367 - 80); w.pitch = -0.3; const f = v._floorAt(80, 980, 0); w.fy = f.y; w.tfy = f.y; v._applyWalkCam();
    await new Promise((z) => setTimeout(z, 2500)); N.apRefl.on.value = 0; v._renderMain(); v._renderMain();
    const rf = N.apRefl; let nz = 0;
    if (rf.on.value) { const rt = rf.tex.value; nz = rt ? 1 : 0; }
    return { on: rf.on.value, y: +rf.y.value.toFixed(3), tex: nz, mirrors: (v._apM || []).length };
  }, [floor, q]);
  const a = await run('fb-grindys-epoksidas-vienspalvis-2', 'high');
  R.chk(a.on === 1 && a.tex === 1 && a.mirrors >= 1, 'aukšta kokybė + epoksidas: atspindžio pasas veikia', 'APDAILA', a);
  const b = await run('fb-grindys-epoksidas-vienspalvis-2', 'low');
  R.chk(b.on === 0, 'žema kokybė: atspindžio pasas išjungtas (lieka specular dėmė)', 'APDAILA', b);
  const c = await run('fl-carpet-grey', 'high');
  R.chk(c.on === 0, 'matinės grindys (kilimas): atspindžio pasas neįjungiamas', 'APDAILA', c);
  const c2 = await run('fl-oak-natural', 'high');
  R.chk(c2.on === 1, 'lakuotas parketas: silpnas atspindys (ta pati sistema)', 'APDAILA', c2);
  const d = await run('fb-grindys-epoksidas-metalizuotas-1', 'high');
  R.chk(d.on === 1, 'metalizuotas epoksidas: atspindys + paralaksas', 'APDAILA', d);
  const g = await A.pg.evaluate(() => { const o = {}; for (const id of ['fl-epoxy-grey', 'fl-oak-natural', 'fl-micro-light', 'fl-tile-light', 'fl-tile-marble', 'fl-carpet-grey', 'tile-white-big', 'wt-quartz-white']) { const m = N.MAT[id]; const x = N.apFloorGloss(m); o[id] = x ? [x.kind, x.rough, x.la, x.K] : null; } const w = N.apWorktop('wt-quartz-white'); o.wt = w ? [w.type, w.clearcoat, +w.roughness.toFixed(2)] : null; const e = N.apFloorGloss(N.MAT['fl-epoxy-grey']); o.epRough = e.rough; return o; });
  R.chk(g['fl-epoxy-grey'] && g['fl-epoxy-grey'][1] <= 0.15 && g['fl-epoxy-grey'][2] === 1, 'senas fl-epoxy-grey blizgus (šiurkštumas ≤ 0,15, clearcoat 1)', 'APDAILA', g['fl-epoxy-grey']);
  R.chk(g['fl-oak-natural'] && g['fl-oak-natural'][0] === 'parquet' && g['fl-micro-light'][0] === 'microcement' && g['fl-tile-light'][0] === 'tile' && g['fl-tile-marble'][0] === 'marble' && !g['fl-carpet-grey'], 'kiekvienas grindų tipas turi savo profilį', 'APDAILA', g);
  R.chk(g['tile-white-big'] && g['tile-white-big'][0] === 'walltile' && g.wt && g.wt[0] === 'MeshPhysicalMaterial' && g.wt[2] <= 0.2, 'sienų plytelės ir kvarco stalviršis blizga', 'APDAILA', g);
  R.chk(!A.log.err.length, 'be konsolės klaidų (šešėliuoklės kompiliacija)', 'APDAILA', A.log.err.slice(0, 2));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA-ATSPINDYS: KRENTA – ' + e.message); process.exit(1); });
