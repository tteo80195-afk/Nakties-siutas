// APDAILA (A): parametrinė fasado / stogo medžiaga (a-pbr.js N.apParamMat; naudoja VARIANTAI): spalva / RAL, plytų dydis, siūlė, šiurkštumas, reljefas.
// Tikrina: registracija į N.MAT, skirtingi parametrai → skirtingos tekstūros (repeat / šiurkštumo žemėlapis), plytų dydis keičia raštą, 3D be klaidų; kadrai → docs/reports/kadrai/apdaila/param/.
// Paleidimas: node tests/apdaila-param.js  (paskutinė eilutė „APDAILA PARAM: OK n/n“)
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('apdaila-param');
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'param');
const ORBIT = (o) => { N.App.setCamType('top'); const v = N.App.v3; v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; v._applyOrbit(); };
const SHOT = async () => { const v = N.App.v3, r = v.renderer; v.dirty = true; for (let i = 0; i < 4; i++) await new Promise((q) => requestAnimationFrame(q)); const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect; r.setPixelRatio(1); r.setSize(1280, 720, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; try { v._applyOrbit(); v._renderMain(); v._renderMain(); c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); } return c.toDataURL('image/jpeg', 0.88); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1280, height: 720 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { N.App.v3.setQuality('high'); N.App.v3.setDaylight({ hour: 12 }); });
  const reg = await pg.evaluate(() => {
    N.apParamMat({ id: 'pm-brick-a', group: 'facade', kind: 'brick', ral: 3016, joint: '#cfc9bd', brick: [250, 65], jointMM: 10, rough: 0.9, normal: 1 });
    N.apParamMat({ id: 'pm-brick-b', group: 'facade', kind: 'brick', ral: 7035, joint: '#f1ede1', brick: [215, 102], jointMM: 14, rough: 0.7, normal: 2 });
    N.apParamMat({ id: 'pm-plaster', group: 'facade', kind: 'plaster', ral: 1013, rough: 0.95, normal: 2.5 });
    N.apParamMat({ id: 'pm-roof-a', group: 'roof', kind: 'rooftile', ral: 7016, rough: 0.45, normal: 1 });
    N.apParamMat({ id: 'pm-roof-b', group: 'roof', kind: 'rooftile', ral: 8004, rough: 0.9, normal: 1.6 });
    const ids = ['pm-brick-a', 'pm-brick-b', 'pm-plaster', 'pm-roof-a', 'pm-roof-b'];
    const o = {}; for (const id of ids) { const m = N.MAT[id]; const x = N._matOf(m); o[id] = { color: m.color, rep: x.map ? [+x.map.repeat.x.toFixed(3), +x.map.repeat.y.toFixed(3)] : null, hasN: !!x.normalMap, hasR: !!x.roughnessMap, wet: !!(x.userData && x.userData.apWet) }; }
    return o;
  });
  R.chk(reg['pm-brick-a'].color === '#a63d2f' && reg['pm-roof-a'].color === '#383e42', 'RAL → spalva', 'APDAILA', reg);
  R.chk(reg['pm-brick-a'].hasN && reg['pm-brick-a'].hasR && reg['pm-roof-b'].hasN, 'PBR: normalė + šiurkštumas', 'APDAILA', reg);
  R.chk(JSON.stringify(reg['pm-brick-a'].rep) !== JSON.stringify(reg['pm-brick-b'].rep), 'plytų dydis / siūlė keičia tekstūros mastelį', 'APDAILA', [reg['pm-brick-a'].rep, reg['pm-brick-b'].rep]);
  R.chk(reg['pm-brick-a'].wet && reg['pm-roof-b'].wet, 'lietaus profilis taikomas parametrinėms medžiagoms', 'APDAILA', reg);
  const SETS = [['plytos-a', { facade: 'pm-brick-a', roof: 'pm-roof-a' }], ['plytos-b', { facade: 'pm-brick-b', roof: 'pm-roof-b' }], ['tinkas', { facade: 'pm-plaster', roof: 'pm-roof-a' }]];
  const cam = await pg.evaluate(() => { const p = N.App.p, all = p.rooms.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts); const cx = all.reduce((a, q) => a + q[0], 0) / all.length, cy = all.reduce((a, q) => a + q[1], 0) / all.length; return { t: [cx / 100, 1.6, cy / 100], th: 0.7, ph: 1.2, r: 9 }; });
  for (const [name, s] of SETS) {
    await pg.evaluate((s) => { const p = N.App.p, v = N.App.v3; p.exterior.facade = s.facade; p.exterior.upper = null; if (p.roof) p.roof.mat = s.roof; p.exterior.roof = s.roof; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); }, s);
    await pg.evaluate(`(${ORBIT.toString()})(${JSON.stringify(cam)})`);
    await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500);
    const img = await pg.evaluate(SHOT); fs.writeFileSync(path.join(DIR, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64'));
  }
  R.chk(!A.log.err.length, 'be konsolės klaidų', 'APDAILA', A.log.err.slice(0, 2));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA-PARAM: KRENTA – ' + e.stack); process.exit(1); });
