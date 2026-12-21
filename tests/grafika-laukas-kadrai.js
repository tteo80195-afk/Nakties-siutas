#!/usr/bin/env node
/* GRAFIKA-L: lauko kadrai „prieš / po“ 1600 × 900 (pikselio santykis 1, kaip tests/kokybe/kadrai.js): dviaukstis-180, 2026-06-21,
   kokybė „Vidutinė“ (arba KOKYBE=low|med|high). Kampai: 1 diena (3/4 iš viršaus), 2 vakaras (tas pats, 21:40), 3 stambus (akių aukštis
   prie vartų į gatvę ir kaimynus), 4 stambus-sodas (akių aukštis sode į mišką), 5 vakaras akių aukštyje (gatvės šviesos).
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
  if (o.eye) {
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
  const shots = [['1-diena', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, 13], ['2-vakaras', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, 21.7], ['3-stambus-gatve', { eye: 'gatve' }, 13], ['4-stambus-sodas', { eye: 'sodas' }, 13], ['5-vakaras-gatve', { eye: 'gatve' }, 22.6]];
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
