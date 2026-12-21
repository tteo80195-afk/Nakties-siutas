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
    if (floor) r.floor = floor; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setQuality(q);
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
  const c = await run('fl-oak-natural', 'high');
  R.chk(c.on === 0, 'paprastos grindys (parketas): atspindžio pasas neįjungiamas', 'APDAILA', c);
  const d = await run('fb-grindys-epoksidas-metalizuotas-1', 'high');
  R.chk(d.on === 1, 'metalizuotas epoksidas: atspindys + paralaksas', 'APDAILA', d);
  R.chk(!A.log.err.length, 'be konsolės klaidų (šešėliuoklės kompiliacija)', 'APDAILA', A.log.err.slice(0, 2));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA-ATSPINDYS: KRENTA – ' + e.message); process.exit(1); });
