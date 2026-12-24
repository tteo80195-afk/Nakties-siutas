#!/usr/bin/env node
/* GRAFIKA-L: kiemo kadrai su Aplinkos sklypo daiktais (jų API N.SkDaiktai.add, jų failai nekeičiami) – „prieš“ (be GRAFIKA-L sluoksnių:
   N.GL_*_OFF prieš įkeliant) / „po“. Šablonas seimos-100 (kaip tools/aplinka-kadrai.js), 1600 × 900, kokybė Vidutinė.
   Scenos: gėlynas, japonų sodas su bonsai, baseinas su aikštele; kiekvienai – diena (akių aukštis nuo namo pusės) ir vakaras.
   Naudojimas: node tests/grafika-laukas-kiemas.js <pries|po>  → docs/reports/kadrai/grafika-laukas/<žyma>/kiemas-*.jpg + kiemas.json (draw calls, trikampiai, ms). */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const Q = process.env.KOKYBE || 'med', SUF = Q === 'med' ? '' : '-' + Q;
const ONLY = process.env.SCENA || '';
const SCENES = [['gelynas', 'sk-gelynas', 0, 5.5], ['japonu-bonsai', 'sk-japonu-sodas', 9, 6.5], ['baseinas', 'sk-baseinas', 0, 9]];
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg;
  if (tag === 'pries') {
    await pg.evaluate(() => { localStorage.setItem('gl-off', '1'); });
    await pg.addInitScript(() => { if (localStorage.getItem('gl-off')) { window.N = window.N || {}; ['DANGUS', 'MEDZIAI', 'ZOLE', 'KAIMYNAI', 'AO', 'SVIESOS', 'DANGOS'].forEach((k) => { window.N['GL_' + k + '_OFF'] = true; }); } });
    await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TplPlus, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  }
  const out = {};
  for (const [name, cat, variant, dist] of SCENES.filter((x) => !ONLY || x[0] === ONLY)) {
    const ok = await pg.evaluate(async ([cat, variant, Q]) => {
      N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 800));
      if (!N.SkDaiktai || !N.SkDaiktai.add) return 'nėra N.SkDaiktai';
      try { N.SkDaiktai.add(N.App, cat, variant); } catch (e) { return 'ERR ' + e.message; }
      await new Promise((r) => setTimeout(r, 900)); N.App.v3.setQuality(Q); await new Promise((r) => setTimeout(r, 1800));
      return !!N.App.p.items.find((i) => i.cat === cat);
    }, [cat, variant, Q]);
    if (ok !== true) { console.log(name, 'nepavyko:', ok); continue; }
    for (const [shot, hour, rev] of [['diena', 14], ['vakaras', 23.2]].concat(cat === 'sk-baseinas' ? [['vakaras-namas', 23.2, 1]] : [])) {
      const r = await pg.evaluate(async ([cat, dist, hour, rev]) => {
        const v = N.App.v3, p = N.App.p, it = p.items.find((i) => i.cat === cat), hr = N.Terrain.houseRect(p);
        N.App.select && N.App.select(null); v.setMode && v.setMode('orbit'); N.App.setCamType && N.App.setCamType('top');
        v.setDaylight({ hour, month: 7 });
        // kamera namo pusėje, žvelgia nuo namo į daiktą (fone – tvora, kaimynai, miškas)
        const hc = [(hr.x0 + hr.x1) / 2, (hr.y0 + hr.y1) / 2], sgn = rev ? -1 : 1, dx = (it.x - hc[0]) * sgn, dy = (it.y - hc[1]) * sgn, dl = Math.hypot(dx, dy) || 1; // rev – iš priešingos pusės, į namą (langų atspindžiai)
        const dd = rev ? dist * 0.62 : dist, C = [it.x - dx / dl * dd * 100 + dy / dl * 120, it.y - dy / dl * dd * 100 - dx / dl * 120], g = N.Terrain.ground(p, it.x, it.y) / 100;
        const cy = g + 1.75, qy = g + 0.5, rr = Math.hypot((it.x - C[0]) / 100, cy - qy, (it.y - C[1]) / 100);
        v.orbit.target.set(it.x / 100, qy, it.y / 100); v.orbit.radius = rr; v.orbit.phi = Math.min(1.52, Math.acos((cy - qy) / rr)); v.orbit.theta = Math.atan2((C[0] - it.x) / 100, (C[1] - it.y) / 100); v._applyOrbit();
        const R = v.renderer, W = 1600, H = 900;
        for (let i = 0; i < 8; i++) { v.dirty = true; await new Promise((res) => requestAnimationFrame(res)); }
        await new Promise((res) => setTimeout(res, 400)); for (let i = 0; i < 4; i++) { v.dirty = true; await new Promise((res) => requestAnimationFrame(res)); }
        const old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
        R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        // SKAICIUOK=1: kvietimų suskirstymas pagal dalį (part) paskutiniame kadre
        const brk = {}, hooked = [];
        v.scene.traverse((o) => { if (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite) return; const ob = o.onBeforeRender; hooked.push([o, ob]); o.onBeforeRender = function () { if (window.__glBrkOn) { let q = this, pp = ''; while (q && !pp) { pp = (q.userData && q.userData.part) || ''; q = q.parent; } const k = (pp || '?') + (this.userData && this.userData.stage ? ':' + this.userData.stage : ''); brk[k] = (brk[k] || 0) + 1; } return ob && ob.apply(this, arguments); }; });
        const t0 = performance.now(); let n = 0;
        try { for (; n < 3; n++) { window.__glBrkOn = n === 2; if (v._renderMain) v._renderMain(); else R.render(v.scene, v.cam); } window.__glBrkOn = false; hooked.forEach(([o, ob]) => { o.onBeforeRender = ob; }); c.getContext('2d').drawImage(R.domElement, 0, 0); }
        finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
        const st = v._gfxStats || {};
        return { brk: Object.entries(brk).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, x]) => k + ' ' + x).join(', '), url: c.toDataURL('image/jpeg', 0.86), calls: st.calls, tris: st.tris, ms: Math.round((performance.now() - t0) / n), merged: v._glMergeInfo && v._glMergeInfo.sources, culled: (v._glCulled || []).length };
      }, [cat, dist, hour, rev]);
      fs.writeFileSync(path.join(DIR, `kiemas-${name}-${shot}${SUF}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
      out[`${name}-${shot}`] = { calls: r.calls, tris: r.tris, ms: r.ms, merged: r.merged, culled: r.culled };
      console.log(name, shot, JSON.stringify(out[`${name}-${shot}`])); if (process.env.SKAICIUOK) console.log('   ', r.brk);
    }
  }
  out.errors = A.log.err.slice(0, 10);
  fs.writeFileSync(path.join(DIR, 'kiemas' + SUF + '.json'), JSON.stringify(out, null, 1));
  await A.close();
  console.log(`KIEMAS: ${tag} – ${out.errors.length} konsolės klaidų`);
})().catch((e) => { console.log('KIEMAS: lūžo – ' + e.message); process.exit(1); });
