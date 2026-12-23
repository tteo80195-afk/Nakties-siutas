#!/usr/bin/env node
/* GRAFIKA-L: medžių lajų kadrai 1600 × 900 (dviaukstis-180, liepa): sklypo medis iš arti, miško kraštas, prieš saulę (prašvietimas),
   pristatymo „tolis“. Kiekvienam – draw calls / trikampiai ir piešimo trukmė (SwiftShader – tik santykiui „prieš / po“).
   Naudojimas: [KOKYBE=med|low|high] [APP_ROOT=… – „prieš“] node tests/grafika-laukas-medziai.js <žyma> */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po', Q = process.env.KOKYBE || 'med', SUF = Q === 'med' ? '' : '-' + Q;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const SHOTS = ['medis', 'miskas', 'pries-saule', 'tolis'];
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg, out = {};
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => N.App.v3.setQuality(q), Q);
  await pg.waitForTimeout(1200);
  for (const name of SHOTS) {
    const r = await pg.evaluate(async (name) => {
      const v = N.App.v3, p = N.App.p, raf = () => new Promise((res) => requestAnimationFrame(res));
      N.App.setCamType('top');
      const it = (p.items || []).find((i) => i.cat === 'tree') || { x: -500, y: -600 };
      const gr = (x, z) => (N.Terrain.ground(p, x * 100, z * 100) || 0) / 100;
      const set = (cx, cy, cz, tx, ty, tz) => { const dx = cx - tx, dy = cy - ty, dz = cz - tz, rr = Math.hypot(dx, dy, dz); v.orbit.target.set(tx, ty, tz); v.orbit.radius = rr; v.orbit.phi = Math.acos(dy / rr); v.orbit.theta = Math.atan2(dx, dz); v._applyOrbit(); };
      const S = N.Terrain.siteOf(p), cx = (S.x + S.w / 2) / 100, cz = (S.y + S.d / 2) / 100;
      if (name === 'medis') { v.setDaylight({ hour: 16, month: 7 }); const tx = it.x / 100, tz = it.y / 100, g = gr(tx, tz); set(tx - 7.5, g + 2.0, tz - 6.0, tx, g + 3.4, tz); }
      else if (name === 'miskas') { v.setDaylight({ hour: 15, month: 7 }); const ex = cx - S.w / 200 + 3, g = gr(ex, cz); set(ex + 4, g + 1.7, cz + 3, ex - 30, g + 4, cz - 8); }
      else if (name === 'pries-saule') {
        v.setDaylight({ hour: 19.6, month: 7 }); const d = v.sunDir, Lh = Math.hypot(d.x, d.z) || 1, tx = it.x / 100, tz = it.y / 100, g = gr(tx, tz);
        set(tx - d.x / Lh * 9, g + 1.8, tz - d.z / Lh * 9, tx + d.x / Lh * 2, g + 4.5, tz + d.z / Lh * 2);
      } else { v.setDaylight({ hour: 19.6, month: 7 }); set(cx + 30, gr(cx, cz) + 22, cz + 34, cx, gr(cx, cz) + 2, cz); }
      for (let i = 0; i < 8; i++) { v.dirty = true; await raf(); }
      const R = v.renderer, W = 1600, H = 900, old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
      R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
      const c = document.createElement('canvas'); c.width = W; c.height = H; let ms = 0;
      try {
        v.sky.position.copy(v.cam.position); v._renderMain(); v._renderMain();
        c.getContext('2d').drawImage(R.domElement, 0, 0);
        const gl = R.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < 4; i++) { v._renderMain(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } ms = (performance.now() - t0) / 4;
      } finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
      const st = v._gfxStats || {};
      return { url: c.toDataURL('image/jpeg', 0.86), calls: st.calls, tris: st.tris, ms: Math.round(ms) };
    }, name);
    fs.writeFileSync(path.join(DIR, `medziai-${name}${SUF}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
    out[name] = { calls: r.calls, tris: r.tris, ms: r.ms };
    console.log(name, JSON.stringify(out[name]));
  }
  out.errors = A.log.err.slice(0, 10);
  fs.writeFileSync(path.join(DIR, 'medziai' + SUF + '.json'), JSON.stringify(out, null, 1));
  await A.close();
  console.log(`MEDŽIAI: ${tag} (${Q}) – ${out.errors.length} konsolės klaidų`);
})().catch((e) => { console.log('MEDŽIAI: lūžo – ' + e.message); process.exit(1); });
