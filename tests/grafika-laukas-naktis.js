#!/usr/bin/env node
/* GRAFIKA-L: naktinis kvartalas – kadrai 1600 × 900 (dviaukstis-180, rugsėjis 23:20, mėnulis): kaimynų langai (įvairi šviesa, TV),
   prieangių šviestuvai, gatvės šviestuvų dėmės ant asfalto, žvaigždės / Paukščių Takas / mėnulis. Kiekvienam kadrui – draw calls → naktis.json.
   Naudojimas: [KOKYBE=med|low|high] [APP_ROOT=… – kita programos kopija „prieš“] node tests/grafika-laukas-naktis.js <žyma> */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po', Q = process.env.KOKYBE || 'med', SUF = Q === 'med' ? '' : '-' + Q;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const SHOTS = [
  ['kvartalas', { c: [-1800, -900, 6.5], t: [1400, 900, 2.2] }], // virš gatvės: kaimynai abipus, šviestuvai, langai
  ['gatve', { c: [250, -250, 1.7], t: [-2600, 2600, 2.7] }], // akių aukštis prie vartų
  ['kaimynas', { c: [-2600, -700, 1.7], t: [-2600, 1500, 2.4] }], // kaimyno fasadas iš gatvės: langai, prieangis
  ['dangus', { sky: true }], // mėnulis ir žvaigždės virš namo
];
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-09-10T12:00:00+03:00' });
  const pg = A.pg, out = {};
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => N.App.v3.setQuality(q), Q);
  await pg.waitForTimeout(1200);
  for (const [name, cam] of SHOTS) {
    const r = await pg.evaluate(async (cam) => {
      const v = N.App.v3, raf = () => new Promise((res) => requestAnimationFrame(res));
      v.setDaylight({ hour: 23.3, month: 9 });
      N.App.setCamType('top');
      const p = N.App.p, F = N.Terrain.streetFrame(p), at = (t, d) => [F.o[0] + F.u[0] * (F.tg + t) + F.n[0] * d, F.o[1] + F.u[1] * (F.tg + t) + F.n[1] * d];
      let look = null;
      if (cam.sky) {
        const d = v.sunDir, n = Math.hypot(d.x, d.z) || 1, S = N.Terrain.siteOf(p), cx = (S.x + S.w / 2) / 100, cz = (S.y + S.d / 2) / 100;
        const ex = cx - d.x / n * 22, ez = cz - d.z / n * 22, g = (N.Terrain.ground(p, ex * 100, ez * 100) || 0) / 100 + 1.7;
        v.orbit.target.set(ex + d.x / n, g, ez + d.z / n); v.orbit.radius = 1; v.orbit.phi = 1.5; v.orbit.theta = Math.atan2(-d.x, -d.z); v._applyOrbit();
        look = () => { const tp = v.cam.position.clone().add(new THREE.Vector3(d.x / n, 0, d.z / n).multiplyScalar(10)); tp.y += Math.tan(Math.asin(d.y) * 0.62) * 10; v.cam.lookAt(tp); v.cam.updateMatrixWorld(); };
      } else {
        const C = at(cam.c[0], cam.c[1]), T2 = at(cam.t[0], cam.t[1]);
        const g = (N.Terrain.ground(p, C[0], C[1]) || 0) / 100, cy = g + cam.c[2], qy = g + cam.t[2], rr = Math.hypot((T2[0] - C[0]) / 100, qy - cy, (T2[1] - C[1]) / 100);
        v.orbit.target.set(T2[0] / 100, qy, T2[1] / 100); v.orbit.radius = rr; v.orbit.phi = Math.min(1.56, Math.acos((cy - qy) / rr)); v.orbit.theta = Math.atan2((C[0] - T2[0]) / 100, (C[1] - T2[1]) / 100); v._applyOrbit();
      }
      for (let i = 0; i < 8; i++) { if (look) look(); v.dirty = true; await raf(); }
      const R = v.renderer, W = 1600, H = 900, old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
      R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      try { for (let i = 0; i < 3; i++) { if (look) look(); v._renderMain(); } c.getContext('2d').drawImage(R.domElement, 0, 0); }
      finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
      const st = v._gfxStats || {};
      return { url: c.toDataURL('image/jpeg', 0.86), calls: st.calls, tris: st.tris };
    }, cam);
    fs.writeFileSync(path.join(DIR, `naktis-${name}${SUF}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
    out[name] = { calls: r.calls, tris: r.tris };
    console.log(name, JSON.stringify(out[name]));
  }
  out.errors = A.log.err.slice(0, 10);
  fs.writeFileSync(path.join(DIR, 'naktis' + SUF + '.json'), JSON.stringify(out, null, 1));
  await A.close();
  console.log(`NAKTIS: ${tag} (${Q}) – ${out.errors.length} konsolės klaidų`);
})().catch((e) => { console.log('NAKTIS: lūžo – ' + e.message); process.exit(1); });
