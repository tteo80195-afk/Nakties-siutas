#!/usr/bin/env node
/* GRAFIKA-L: lauko kadrai „prieš / po“ 1600 × 900 (pikselio santykis 1, kaip tests/kokybe/kadrai.js): dviaukstis-180, 2026-06-21,
   kokybė „Vidutinė“ (arba KOKYBE=low|med|high). Kampai: 1 diena (3/4 iš viršaus), 2 vakaras (tas pats, 21:40), 3 stambus (akių aukštis
   prie vartų į gatvę ir kaimynus), 4 sodo takas (nuo durų link vartų), 5 vakaras gatvėje, 6 sodas iš arti (šviestuvas, tvora, augalai), 7 vakaras ant tako.
   Naudojimas: node tests/grafika-laukas-kadrai.js <žyma>  (APP_ROOT=… – kita programos kopija „prieš“) → docs/reports/kadrai/grafika-laukas/<žyma>/ */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po', Q = process.env.KOKYBE || 'med';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const SHOT = async () => {
  const v = N.App.v3, r = v.renderer, W = 1600, H = 900;
  for (let i = 0; i < 8; i++) { v.dirty = true; await new Promise((res) => requestAnimationFrame(res)); }
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  try { if (v._renderMain) v._renderMain(); else r.render(v.scene, v.cam); c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c.toDataURL('image/jpeg', 0.86);
};
const CAM = (o) => {
  N.App.setCamType('top'); const v = N.App.v3;
  if (o.eye === 'takas' || o.eye === 'tvora') {
    // kiemo stambūs planai: nuo lauko durų takeliu link vartų / iš arti prie sodo šviestuvo, tvoros ir augalų
    const p = N.App.p, F = N.Terrain.streetFrame(p), ei = N.Terrain.entranceInfo(p), at = (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d];
    let C, T2, h = 1.6, lift = 0;
    if (o.eye === 'takas') { C = [ei.door[0] + ei.n[0] * 260 - F.u[0] * 160, ei.door[1] + ei.n[1] * 260 - F.u[1] * 160]; T2 = at(F.tg, -150); lift = -0.6; }
    else {
      const lamp = v.root.children.find((x) => x.isInstancedMesh && x.userData.part === 'det-lamp'), m = new THREE.Matrix4(), ps = new THREE.Vector3();
      if (lamp) { lamp.getMatrixAt(0, m); ps.setFromMatrixPosition(m); } else ps.set(F.o[0] / 100, 0, F.o[1] / 100);
      const S = N.Terrain.siteOf(p), cx = S.x + S.w / 2, cy = S.y + S.d / 2, L0 = [ps.x * 100, ps.z * 100], dx = cx - L0[0], dy = cy - L0[1], dl = Math.hypot(dx, dy) || 1;
      C = [L0[0] + dx / dl * 420 + dy / dl * 150, L0[1] + dy / dl * 420 - dx / dl * 150]; T2 = [L0[0] - dx / dl * 200, L0[1] - dy / dl * 200]; h = 1.3; lift = -0.4;
    }
    const g = (N.Terrain.ground(p, C[0], C[1]) || 0) / 100 + 0.35, cy2 = g + h, qy = cy2 + lift, r = Math.hypot((T2[0] - C[0]) / 100, qy - cy2, (T2[1] - C[1]) / 100);
    v.orbit.target.set(T2[0] / 100, qy, T2[1] / 100); v.orbit.radius = r; v.orbit.phi = Math.min(1.52, Math.acos((cy2 - qy) / r)); v.orbit.theta = Math.atan2((C[0] - T2[0]) / 100, (C[1] - T2[1]) / 100);
  } else if (o.eye) {
    const p = N.App.p, F = N.Terrain.streetFrame(p), at = (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d];
    let dmin = 0; N.sitePolygon(p).forEach((q) => { dmin = Math.min(dmin, (q[0] - F.o[0]) * F.n[0] + (q[1] - F.o[1]) * F.n[1]); });
    const C = o.eye === 'gatve' ? at(F.tg + 250, -250) : at(F.tg - 400, dmin + 250), T2 = o.eye === 'gatve' ? at(F.tg - 2600, 2600) : at(F.tg - 2400, dmin - 3500);
    const g = (N.Terrain.ground(p, C[0], C[1]) || 0) / 100, cy = g + 1.7, qy = cy + 1.0, r = Math.hypot((T2[0] - C[0]) / 100, qy - cy, (T2[1] - C[1]) / 100);
    v.orbit.target.set(T2[0] / 100, qy, T2[1] / 100); v.orbit.radius = r; v.orbit.phi = Math.min(1.52, Math.acos((cy - qy) / r)); v.orbit.theta = Math.atan2((C[0] - T2[0]) / 100, (C[1] - T2[1]) / 100);
  } else { v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; }
  v._applyOrbit();
};
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => { N.App.v3.setQuality(q); }, Q);
  await pg.waitForTimeout(1500);
  const shots = [['1-diena', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, 13], ['2-vakaras', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, 21.7], ['3-stambus-gatve', { eye: 'gatve' }, 13], ['4-sodas-takas', { eye: 'takas' }, 13], ['5-vakaras-gatve', { eye: 'gatve' }, 22.6], ['6-sodas-tvora', { eye: 'tvora' }, 13], ['7-vakaras-takas', { eye: 'takas' }, 22.6]];
  for (const [n, cam, hour] of shots) {
    await pg.evaluate(`(${CAM.toString()})(${JSON.stringify(cam)})`);
    await pg.evaluate((h) => N.App.v3.setDaylight({ hour: h, month: 6 }), hour);
    await pg.waitForTimeout(700);
    const img = await pg.evaluate(SHOT);
    fs.writeFileSync(path.join(DIR, n + '.jpg'), Buffer.from(img.split(',')[1], 'base64'));
    console.log('  ' + n);
  }
  const st = await pg.evaluate(() => N.App.v3._gfxStats);
  console.log(`KADRAI: ${tag} (${Q}) – ${A.log.err.length} konsolės klaidų; paskutinio kadro ${JSON.stringify(st)}`);
  await A.close();
})().catch((e) => { console.log('KADRAI: lūžo – ' + e.message); process.exit(1); });
