#!/usr/bin/env node
/* APDAILA: kambarių kadrai naujiems Aruodo namams (37, 38, 42, 44) iš docs/aruodas/projektai: svetainė, 2 vonios, miegamasis (1,5 m aukštyje, žvilgsnis į tolimiausią kampą).
   node tests/apdaila-namai-kadrai.js [žyma=pries] [37,38,42,44] → docs/reports/kadrai/apdaila/namai-<žyma>/<namas>-<kambarys>.jpg   (APP_ROOT=… – kita programos kopija; SET=1 – prieš kadrą pritaikyti N.Apdaila.roomSet) */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-NAMAI-KADRAI: OK (generatorius, rinkinyje praleistas)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'pries';
const ALL = ['37-kabantis-kubas', '38-dvaras-oficinos', '41-kubas-slaite', '42-pakopines-terasos', '44-vila-bokstelis'];
const sel = (process.argv[3] || '').split(',').filter(Boolean), IDS = ALL.filter((i) => !sel.length || sel.some((s) => i.startsWith(s)));
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'namai-' + tag);
const W = 1600, H = 900;
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-namai-kadrai');
  const A = await L.open({ viewport: { width: W, height: H }, fixedTime: '2026-06-21T12:00:00+03:00' }), pg = A.pg;
  for (const id of IDS) {
    const P = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'docs', 'aruodas', 'projektai', id + '.json'), 'utf8'));
    await L.openTpl(pg, 'seimos-100', 60000);
    await pg.evaluate((P) => { N.App.setProject(P, true); N.App.v3.setQuality('high'); N.App.v3.setDaylight({ hour: 12 }); }, P);
    await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 90000 }).catch(() => {});
    if (process.env.SET) { await pg.evaluate((sid) => { const p = N.App.p, r0 = p.rooms.find((r) => !N.isOutdoor(r)); N.Apdaila.roomSet(p, r0.id, sid, 'all'); N.App.v3.setProject(p); }, process.env.SET); await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 90000 }).catch(() => {}); }
    const cams = await pg.evaluate(() => {
      const p = N.App.p, G = N.G, out = {}, rs = p.rooms.filter((r) => !N.isOutdoor(r));
      const pick = [['svetaine', rs.filter((r) => r.type === 'living')[0]], ['vonia1', rs.filter((r) => (N.ROOM_TYPES[r.type] || {}).wet && r.type !== 'wc')[0]], ['vonia2', rs.filter((r) => (N.ROOM_TYPES[r.type] || {}).wet && r.type !== 'wc')[1]], ['miegamasis', rs.filter((r) => r.type === 'bedroom')[0]], ['virtuve', rs.filter((r) => r.type === 'kitchen')[0]], ['pirtis', rs.filter((r) => r.type === 'sauna')[0]], ['wc', rs.filter((r) => r.type === 'wc')[0]], ['prieskambaris2', rs.filter((r) => r.type === 'hall')[1] || rs.filter((r) => r.type === 'hall')[0]]];
      for (const [k, r] of pick) {
        if (!r) continue;
        const bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
        let best = null;
        for (const q of r.pts) for (const f of [0.55, 0.8]) { const x = cx + (cx - q[0]) * f * 0.9 - 0, y = cy + (cy - q[1]) * f * 0.9; if (!G.inPoly([x, y], r.pts)) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (!best || d > best.d) best = { d, x, y, tx: q[0], ty: q[1] }; }
        if (!best) best = { x: cx, y: cy, tx: r.pts[0][0], ty: r.pts[0][1] };
        out[k] = { li: r.level, x: best.x, y: best.y, yaw: Math.atan2(best.ty - best.y, best.tx - best.x), pitch: -0.1 };
      }
      return out;
    });
    if (process.env.CAM) { for (const c of process.env.CAM.split(';')) { const [h, nm, li, x, y, yawDeg, pitch] = c.split(','); if (id.startsWith(h)) cams[nm] = { li: +li, x: +x, y: +y, yaw: (+yawDeg * Math.PI) / 180, pitch: +(pitch || -0.05) }; } if (!process.env.CAM_ALL) for (const k of Object.keys(cams)) if (!process.env.CAM.split(';').some((c) => c.split(',')[1] === k)) delete cams[k]; } // CAM="44,nuoroda,0,200,402,180,-0.05;…"
    for (const [k, o] of Object.entries(cams)) {
      await pg.evaluate((o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType('first', [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); v.dirty = true; }, o);
      await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { if (N._pbrFlush) N._pbrFlush(); }); await pg.waitForTimeout(2200);
      const img = await pg.evaluate(async ([W, H]) => { const v = N.App.v3, r = v.renderer; v.dirty = true; for (let i = 0; i < 4; i++) await new Promise((q) => requestAnimationFrame(q)); const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect; r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix(); v._applyWalkCam(); const c = document.createElement('canvas'); c.width = W; c.height = H; try { v._renderMain(); v._renderMain(); c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); } return c.toDataURL('image/jpeg', 0.9); }, [W, H]);
      fs.writeFileSync(path.join(DIR, `${id.slice(0, 2)}-${k}.jpg`), Buffer.from(img.split(',')[1], 'base64')); console.log('  ', id, k);
    }
  }
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA namai: lūžo – ' + e.stack); process.exit(1); });
