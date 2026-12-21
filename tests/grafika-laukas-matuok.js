#!/usr/bin/env node
/* GRAFIKA-L: lauko grafikos matavimas „prieš / po“ – kiekvienam kokybės lygiui (Žema / Vidutinė / Aukšta) 3 kampai
   (orbita 3/4, akių aukštis į gatvę, akių aukštis į sodą): draw calls, trikampiai, vidutinis kadro laikas (ms, programinis WebGL –
   tik santykis), kadrai docs/reports/grafika-laukas/<žyma>/. Naudojimas: node tests/grafika-laukas-matuok.js <žyma>
   Paskutinė eilutė: „MATUOK: <žyma> …“ (JSON ataskaita – <žyma>/matai.json). */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'dabar';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'grafika-laukas', tag);
const CAMS = {
  orbita: { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 },
  gatve: { eye: 'gatve' }, // akių aukštis prie vartų, žiūrint įstrižai per gatvę (kaimynai, šviestuvai, dangus)
  sodas: { eye: 'sodas' }, // akių aukštis sklypo gale, žiūrint nuo gatvės (medžiai, miškas, žolė)
};
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1280, height: 720 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const out = {};
  for (const q of ['low', 'med', 'high']) {
    await pg.evaluate((q) => { N.App.v3.setQuality(q); }, q);
    await pg.waitForTimeout(800);
    for (const [k, o] of Object.entries(CAMS)) {
      const r = await pg.evaluate(async (o) => {
        N.App.setCamType('top'); const v = N.App.v3;
        if (o.eye) { // kamera C (plano cm) žiūri į tašką Q: orbitos taikinys Q, spindulys |CQ|
          const p = N.App.p, F = N.Terrain.streetFrame(p), S = N.Terrain.siteOf(p);
          const at = (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d];
          let dmin = 0; N.sitePolygon(p).forEach((q) => { dmin = Math.min(dmin, (q[0] - F.o[0]) * F.n[0] + (q[1] - F.o[1]) * F.n[1]); });
          const C = o.eye === 'gatve' ? at(F.tg + 250, -250) : at(F.tg - 400, dmin + 250), Q = o.eye === 'gatve' ? at(F.tg + 2600, 2600) : at(F.tg - 2400, dmin - 3500);
          const g = (q) => (N.Terrain.ground(p, q[0], q[1]) || 0) / 100;
          const cx = C[0] / 100, cz = C[1] / 100, cy = g(C) + 1.7, qx = Q[0] / 100, qz = Q[1] / 100, qy = cy + 1.2;
          const r = Math.hypot(qx - cx, qy - cy, qz - cz);
          v.orbit.target.set(qx, qy, qz); v.orbit.radius = r; v.orbit.phi = Math.acos((cy - qy) / r); v.orbit.theta = Math.atan2(cx - qx, cz - qz);
        } else { v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; }
        v._applyOrbit();
        const raf = () => new Promise((res) => requestAnimationFrame(res));
        for (let i = 0; i < 8; i++) { v.dirty = true; await raf(); }
        const t0 = performance.now(); let n = 0;
        while (performance.now() - t0 < 2500 && n < 40) { v.dirty = true; await raf(); n++; }
        const ms = (performance.now() - t0) / n;
        const st = v._gfxStats || { calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles };
        let objs = 0; v.scene.traverse((x) => { if (x.isMesh || x.isPoints || x.isLine) objs++; });
        return { calls: st.calls, tris: st.tris, ms: Math.round(ms), objs, geoms: v.renderer.info.memory.geometries, tex: v.renderer.info.memory.textures };
      }, o);
      const img = await pg.evaluate(() => { const v = N.App.v3; v.dirty = true; return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(v.renderer.domElement.toDataURL('image/jpeg', 0.82))))); });
      fs.writeFileSync(path.join(DIR, `${q}-${k}.jpg`), Buffer.from(img.split(',')[1], 'base64'));
      out[q + '-' + k] = r;
      console.log(q.padEnd(5), k.padEnd(7), JSON.stringify(r));
    }
  }
  out.errors = A.log.err.slice(0, 20);
  fs.writeFileSync(path.join(DIR, 'matai.json'), JSON.stringify(out, null, 1));
  await A.close();
  console.log(`MATUOK: ${tag} klaidų ${out.errors.length}` + (out.errors.length ? ' – ' + out.errors.join(' | ').slice(0, 600) : ''));
})().catch((e) => { console.log('MATUOK: lūžo – ' + e.message); process.exit(1); });
