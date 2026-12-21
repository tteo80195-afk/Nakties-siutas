#!/usr/bin/env node
/* GRAFIKA-L: orų ir paros laiko kadrai (1600 × 900): dviaukstis-180, liepa / gruodis, kampai – 3/4 iš viršaus ir sodo takas akių aukštyje.
   Būsenos: giedra diena, saulėlydis, apsiniaukę, lietus, žiema (sniegas). Kiekvienam kadrui – draw calls / trikampiai → orai<SUF>.json.
   Naudojimas: KOKYBE=med|low node tests/grafika-laukas-orai.js [žyma=po] → docs/reports/kadrai/grafika-laukas/<žyma>/orai-*.jpg */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const GOFF = !!process.env.GOLD_OFF; // prieš: be auksinės valandos pataisų (N.GL_GOLD_OFF)
const tag = process.argv[2] || 'po', Q = process.env.KOKYBE || 'med', SUF = Q === 'med' ? '' : '-' + Q, ONLY = process.env.BUSENA || '';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const STATES = [
  ['giedra', { sky: 'giedra', snow: false }, { hour: 14, month: 7 }],
  ['saulelydis', { sky: 'giedra', snow: false }, 'sunset'],
  ['auksine', { sky: 'giedra', snow: false }, 'golden'], // nuotraukos „Auksinė valanda“: P bestHour('golden', 7) pagal kamerą
  ['debesuota', { sky: 'debesuota', snow: false }, { hour: 14, month: 7 }],
  ['lietus', { sky: 'lietus', snow: false }, { hour: 14, month: 9 }],
  ['ziema', { sky: 'debesuota', snow: true }, { hour: 13, month: 12 }],
  ['ziema-vakaras', { sky: 'giedra', snow: true }, { hour: 16.4, month: 12 }],
];
const CAMS = [['orbita', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }], ['takas', { eye: 'takas' }], ['i-saule', { sun: true }], ['vidus', { walk: true }]];
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg, out = {};
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => N.App.v3.setQuality(q), Q);
  await pg.waitForTimeout(1500);
  for (const [name, w, day] of STATES.filter((s) => !ONLY || s[0] === ONLY)) {
    for (const [cn, cam] of CAMS) {
      const r = await pg.evaluate(async ([w, day, cam, goff]) => {
        const v = N.App.v3, raf = () => new Promise((res) => requestAnimationFrame(res));
        N.GL_GOLD_OFF = goff;
        if (N.GL.weather) N.GL.weather.set(w);
        if (day === 'golden') v.setDaylight({ hour: 14, month: 7 });
        else if (day === 'sunset') { v.setDaylight({ hour: 14, month: 7 }); N.GL.weather && N.GL.weather.sunset(); } else v.setDaylight(day);
        if (!cam.walk) N.App.setCamType('top');
        if (cam.walk) { // svetainė pirmu asmeniu, žiūrint į langą (lašai / šerkšnas)
          const A = N.App; A.setCamType('first', [80, 980]); const w = v.walk; w.x = 80; w.y = 980; w.level = 0; w.path = null; const f = v._floorAt(w.x, w.y, 0); w.fy = f.y; w.tfy = f.y; w.yaw = Math.atan2(507 - 980, 367 - 80); w.pitch = -0.05; v._applyWalkCam();
        } else if (cam.eye) {
          const p = N.App.p, F = N.Terrain.streetFrame(p), ei = N.Terrain.entranceInfo(p), at = (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d];
          const C = [ei.door[0] + ei.n[0] * 260 - F.u[0] * 160, ei.door[1] + ei.n[1] * 260 - F.u[1] * 160], T2 = at(F.tg, -150);
          const g = (N.Terrain.ground(p, C[0], C[1]) || 0) / 100 + 0.35, cy = g + 1.6, qy = cy - 0.6, rr = Math.hypot((T2[0] - C[0]) / 100, qy - cy, (T2[1] - C[1]) / 100);
          v.orbit.target.set(T2[0] / 100, qy, T2[1] / 100); v.orbit.radius = rr; v.orbit.phi = Math.min(1.52, Math.acos((cy - qy) / rr)); v.orbit.theta = Math.atan2((C[0] - T2[0]) / 100, (C[1] - T2[1]) / 100);
        } else if (cam.sun) { // akių aukštis sklype, žiūrint į saulę (horizontas, ilgi šešėliai link kameros)
          const S = N.Terrain.siteOf(N.App.p), cx = (S.x + S.w / 2) / 100, cz = (S.y + S.d / 2) / 100, d = v.sunDir, L = Math.hypot(d.x, d.z) || 1;
          const R0 = Math.min(S.w, S.d) / 200 - 2.5, ex = cx + d.x / L * R0, ez = cz + d.z / L * R0, tx = ex + d.x / L * 30, tz = ez + d.z / L * 30, g = (N.Terrain.ground(N.App.p, ex * 100, ez * 100) || 0) / 100 + 0.35;
          const rr = Math.hypot(tx - ex, 0.6, tz - ez); v.orbit.target.set(tx, g + 2.3, tz); v.orbit.radius = rr; v.orbit.phi = 1.52; v.orbit.theta = Math.atan2(ex - tx, ez - tz);
        } else { v.orbit.target.set(cam.t[0], cam.t[1], cam.t[2]); v.orbit.theta = cam.th; v.orbit.phi = cam.ph; v.orbit.radius = cam.r; }
        if (!cam.walk) v._applyOrbit(); else v._applyWalkCam();
        if (day === 'golden') v.setDaylight({ hour: v.bestHour('golden', 7), month: 7 });
        for (let i = 0; i < 8; i++) { v.dirty = true; await raf(); }
        await new Promise((res) => setTimeout(res, 600)); for (let i = 0; i < 4; i++) { v.dirty = true; await raf(); }
        const R = v.renderer, W = 1600, H = 900, old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
        R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        try { for (let i = 0; i < 3; i++) { v._renderMain(); } c.getContext('2d').drawImage(R.domElement, 0, 0); }
        finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
        const st = v._gfxStats || {};
        return { url: c.toDataURL('image/jpeg', 0.86), calls: st.calls, tris: st.tris };
      }, [w, day, cam, GOFF]);
      fs.writeFileSync(path.join(DIR, `orai-${name}-${cn}${SUF}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
      out[`${name}-${cn}`] = { calls: r.calls, tris: r.tris };
      console.log(name, cn, JSON.stringify(out[`${name}-${cn}`]));
    }
  }
  await pg.evaluate(() => N.GL.weather && N.GL.weather.set({ sky: 'giedra', snow: false }));
  out.errors = A.log.err.slice(0, 10);
  const jf = path.join(DIR, 'orai' + SUF + '.json'), prev = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : {};
  fs.writeFileSync(jf, JSON.stringify(Object.assign(prev, out), null, 1));
  await A.close();
  console.log(`ORAI: ${tag} (${Q}) – ${out.errors.length} konsolės klaidų`);
})().catch((e) => { console.log('ORAI: lūžo – ' + e.message); process.exit(1); });
