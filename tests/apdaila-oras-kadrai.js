#!/usr/bin/env node
/* APDAILA: oro sąlygų kadrai 1600×900 (Aukšta kokybė): SAUSA (prieš) → LIETUS (šlapios dangos / stogas / fasadas) ir ŽIEMA (šerkšnas ant langų kraštų).
   Naudojimas: node tests/apdaila-oras-kadrai.js [žyma=oras]  → docs/reports/kadrai/apdaila/<žyma>/<kampas>-<sausa|lietus|serksnas>.jpg
   Oras nustatomas per N.apWeather.set({wet, frost}) (kai yra – N.GL.weather). */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-ORAS-KADRAI: OK (kadrų generatorius, testų rinkinyje praleistas – paleiskite ranka)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'oras';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', tag);
const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  try { v._applyOrbit(); v._renderMain(); v._renderMain(); r.getContext().finish(); c.getContext('2d').drawImage(r.domElement, 0, 0); }
  finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c.toDataURL('image/jpeg', 0.9);
};
const ORBIT = (o) => { N.App.setCamType('top'); const v = N.App.v3; v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; v._applyOrbit(); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-oras-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { N.App.v3.setQuality('high'); N.App.v3.setDaylight({ hour: 12 }); });
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500); };
  // kampai: namas 3/4 (stogas + fasadas + terasa), langas iš arti (šerkšnas)
  const CAMS = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, all = p.rooms.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts), cx = all.reduce((a, q) => a + q[0], 0) / all.length, cy = all.reduce((a, q) => a + q[1], 0) / all.length;
    const wins = p.openings.filter((o) => o.kind === 'window' && (o.level || 0) === 0 && o.x != null);
    let best = wins[0]; for (const o of wins) if (Math.hypot(o.x - cx, o.y - cy) > Math.hypot(best.x - cx, best.y - cy)) best = o;
    const dx = best.x - cx, dy = best.y - cy;
    const dk = (p.items || []).find((i) => /deck|terrace|terasa/i.test(i.id || '')); return { namas: { t: [cx / 100, 1.6, cy / 100], th: 0.7, ph: 1.15, r: 20 }, langas: { t: [best.x / 100, 1.4, best.y / 100], th: Math.atan2(dx, dy), ph: 1.42, r: 2.3 }, langasLaukas: { t: [best.x / 100, 1.4, best.y / 100], th: Math.atan2(dx, dy) + 0.5, ph: 1.3, r: 5 } };
  });
  const STATES = [['sausa', { wet: 0, frost: 0 }], ['lietus', { wet: 1, frost: 0 }], ['serksnas', { wet: 0, frost: 1 }]];
  for (const [k, o] of Object.entries(CAMS)) {
    for (const [sn, w] of STATES) {
      if (k.startsWith('langas') && sn === 'lietus') continue;
      await pg.evaluate((w) => N.apWeather.set(w), w);
      await pg.evaluate(`(${ORBIT.toString()})(${JSON.stringify(o)})`); await settle();
      const img = await pg.evaluate(SHOT, [1600, 900]);
      fs.writeFileSync(path.join(DIR, `${k}-${sn}.jpg`), Buffer.from(img.split(',')[1], 'base64')); console.log('  ', k, sn);
    }
  }
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA oras: lūžo – ' + e.stack); process.exit(1); });
