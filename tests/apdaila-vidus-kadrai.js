#!/usr/bin/env node
/* APDAILA: vidaus kadrai 1600×900 5 namams (Aukšta): laiptai (pakopų danga), langas iš arti (angokraštis), bendras kambario vaizdas.
   node tests/apdaila-vidus-kadrai.js [žyma=po] [šablonai kableliais]   (APP_ROOT=<kita programos kopija> – „prieš“) → docs/reports/kadrai/apdaila/vidus-<žyma>/<šablonas>-<laiptai|langas|kambarys>.jpg */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-VIDUS-KADRAI: OK (generatorius, rinkinyje praleistas)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const TPLS = (process.argv[3] || 'dviaukstis-180,seimos-100,barn-90,inf-2a-0r-4m-11,g-15-0-2-2').split(',');
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'vidus-' + tag);
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-vidus-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' }), pg = A.pg;
  for (const id of TPLS) {
    await L.openTpl(pg, id, 60000).catch(() => {});
    const ok = await pg.evaluate(() => !!(N.App.p && N.App.v3)); if (!ok) { console.log('  praleista', id); continue; }
    await pg.evaluate(() => { N.App.v3.setQuality('high'); N.App.v3.setDaylight({ hour: 12 }); });
    const cams = await pg.evaluate(() => {
      const p = N.App.p, G = N.G, out = {};
      const st = (p.items || []).find((i) => (N.ITEMS[i.cat] || {}).stairs && (i.level || 0) === 0);
      const near = (x, y, li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).find((r) => G.inPoly([x, y], r.pts));
      if (st) { const r = near(st.x, st.y, 0) || p.rooms.find((r) => r.level === 0 && !N.isOutdoor(r)), bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, dx = cx - st.x, dy = cy - st.y, dl = Math.hypot(dx, dy) || 1; let x = st.x + dx / dl * 260, y = st.y + dy / dl * 260; if (!G.inPoly([x, y], r.pts)) { x = cx; y = cy; } out.laiptai = { li: 0, x, y, yaw: Math.atan2(st.y - y, st.x - x), pitch: -0.2 }; }
      const wins = (p.openings || []).filter((o) => o.kind === 'window' && (o.level || 0) === 0 && o.x != null);
      for (const w of wins) { const r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && G.dist2 === undefined && G.inPoly([w.x, w.y], G.bbox(q.pts) ? q.pts : q.pts) ) ; }
      const w0 = wins[0]; if (w0) { const r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && (G.inPoly([w0.x + 30, w0.y], q.pts) || G.inPoly([w0.x - 30, w0.y], q.pts) || G.inPoly([w0.x, w0.y + 30], q.pts) || G.inPoly([w0.x, w0.y - 30], q.pts))); if (r) { const bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, dx = cx - w0.x, dy = cy - w0.y, dl = Math.hypot(dx, dy) || 1, nx = dx / dl, ny = dy / dl; let x = w0.x + nx * 130 + -ny * 70, y = w0.y + ny * 130 + nx * 70; if (!G.inPoly([x, y], r.pts)) { x = w0.x + nx * 100; y = w0.y + ny * 100; } out.langas = { li: 0, x, y, yaw: Math.atan2(w0.y - y, w0.x - x), pitch: -0.05 }; out.kambarys = { li: 0, x: cx - nx * 120, y: cy - ny * 120, yaw: Math.atan2(w0.y - (cy - ny * 120), w0.x - (cx - nx * 120)), pitch: -0.12 }; } }
      return out;
    });
    for (const [k, o] of Object.entries(cams)) {
      await pg.evaluate((o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType('first', [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); v.dirty = true; }, o);
      await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { if (N._pbrFlush) N._pbrFlush(); }); await pg.waitForTimeout(2200);
      const img = await pg.evaluate(async () => { const v = N.App.v3, r = v.renderer; v.dirty = true; for (let i = 0; i < 4; i++) await new Promise((q) => requestAnimationFrame(q)); const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect; r.setPixelRatio(1); r.setSize(1600, 900, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); v._applyWalkCam(); const c = document.createElement('canvas'); c.width = 1600; c.height = 900; try { v._renderMain(); v._renderMain(); c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); } return c.toDataURL('image/jpeg', 0.9); });
      fs.writeFileSync(path.join(DIR, `${id}-${k}.jpg`), Buffer.from(img.split(',')[1], 'base64')); console.log('  ', id, k);
    }
  }
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA vidus: lūžo – ' + e.stack); process.exit(1); });
