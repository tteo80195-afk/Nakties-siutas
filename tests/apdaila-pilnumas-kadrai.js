#!/usr/bin/env node
/* APDAILA: apdailos pilnumo kadrai 1600×900 (Aukšta kokybė; šablonas dviaukstis-180 be pakeitimų): svetainė (bendras, siena / kampas / grindjuostė iš arti), virtuvė, vonia (bendras, plytelių kampas / siūlės iš arti).
   Naudojimas: node tests/apdaila-pilnumas-kadrai.js [žyma=po] [šablonas]   (APP_ROOT=<kita programos kopija> – kadrams „prieš“) → docs/reports/kadrai/apdaila/pilnumas-<žyma>/ */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-PILNUMAS-KADRAI: OK (kadrų generatorius, testų rinkinyje praleistas)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po', TPL = process.argv[3] || 'dviaukstis-180';
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'pilnumas-' + tag);
const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix(); v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H; let ms = 0;
  try { v._renderMain(); const t0 = performance.now(); v._renderMain(); r.getContext().finish(); ms = performance.now() - t0; c.getContext('2d').drawImage(r.domElement, 0, 0); }
  finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return { img: c.toDataURL('image/jpeg', 0.9), ms };
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); v.dirty = true; };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-pilnumas-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg; await L.openTpl(pg, TPL);
  await pg.evaluate((k) => { window.__kok = k; N.App.v3.setQuality(window.__kok || 'high'); N.App.v3.setDaylight({ hour: 12 }); }, process.env.KOK || 'high');
  if (process.env.UNFIN) await pg.evaluate((tp) => { const p = N.App.p, v = N.App.v3; p.rooms.filter((r) => tp.includes(r.type)).forEach((r) => N.Apdaila.unfinished(r)); p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); }, process.env.UNFIN.split(','));
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { if (N._pbrFlush) N._pbrFlush(); }); await pg.waitForTimeout(2500); };
  // kameros: kambario tipas → ilgiausia siena, kamera ~2,2 m nuo jos (stambus: į kampą ir grindjuostę), bendras – iš priešingo kampo
  const cams = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, out = {};
    const pick = (types) => { const rs = p.rooms.filter((r) => types.includes(r.type) && !N.isOutdoor(r)).sort((a, b) => (b.level === 0) - (a.level === 0) || G.absArea(b.pts) - G.absArea(a.pts)); return rs[0]; };
    for (const [name, types] of [['svetaine', ['living']], ['virtuve', ['kitchen', 'dining']], ['vonia', ['bath']]]) {
      let r = pick(types);
      if (name === 'virtuve' && !r) { // atviras planas: kamera prie virtuvės baldų
        const ki = (p.items || []).find((i) => /^kit|kitchen/.test(i.cat) && (i.level || 0) === 0); r = ki && p.rooms.find((q) => q.level === 0 && G.inPoly([ki.x, ki.y], q.pts));
        if (r && ki) { const bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, dx = cx - ki.x, dy = cy - ki.y, dl = Math.hypot(dx, dy) || 1; const mk = (d) => { const q = { x: ki.x + (dx / dl) * d, y: ki.y + (dy / dl) * d }; return G.inPoly([q.x, q.y], r.pts) ? q : { x: cx, y: cy }; }; const f = mk(380), c2 = mk(180); out[name] = { bendras: { type: 'first', li: 0, x: f.x, y: f.y, yaw: Math.atan2(ki.y - f.y, ki.x - f.x), pitch: -0.12 }, stambus: { type: 'first', li: 0, x: c2.x, y: c2.y, yaw: Math.atan2(ki.y - c2.y, ki.x - c2.x) - 0.3, pitch: -0.3 } }; continue; }
      }
      if (!r) continue;
      const bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, n = r.pts.length;
      let best = null; for (let i = 0; i < n; i++) { const a = r.pts[i], b = r.pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!best || len > best.len) best = { a, b, len }; }
      // priešingas kampas (nuo ilgiausios sienos vidurio per kambario centrą) – bendram vaizdui
      const mx = (best.a[0] + best.b[0]) / 2, my = (best.a[1] + best.b[1]) / 2, dx = cx - mx, dy = cy - my, dl = Math.hypot(dx, dy) || 1;
      const far = { x: mx + (dx / dl) * Math.min(dl * 1.7, 520), y: my + (dy / dl) * Math.min(dl * 1.7, 520) };
      const inside = (q) => G.inPoly([q.x, q.y], r.pts) ? q : { x: cx, y: cy };
      const f = inside(far), c2 = inside({ x: mx + (dx / dl) * 170, y: my + (dy / dl) * 170 });
      out[name] = { li: r.level, bendras: { type: 'first', li: r.level, x: f.x, y: f.y, yaw: Math.atan2(my - f.y, mx - f.x), pitch: -0.12 }, stambus: { type: 'first', li: r.level, x: c2.x, y: c2.y, yaw: Math.atan2(my - c2.y, mx - c2.x) - 0.45, pitch: -0.32 } };
    }
    return out;
  });
  const meas = {};
  for (const [name, cs] of Object.entries(cams)) for (const k of ['bendras', 'stambus']) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
    await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(cs[k])})`); await settle();
    const s = await pg.evaluate(SHOT, [1600, 900]); fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); meas[`${name}-${k}`] = +s.ms.toFixed(1); console.log('  ', name, k, s.ms.toFixed(1) + ' ms');
  }
  { const o = cams.svetaine || cams.vonia; await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o.bendras)})`); await settle();
    meas.judant = +(await pg.evaluate(async () => { const v = N.App.v3, r = v.renderer, w = v.walk; let t = 0; for (let i = 0; i < 16; i++) { w.yaw += 0.02; v._applyWalkCam(); v.dirty = true; const t0 = performance.now(); v._renderMain(); r.getContext().finish(); t += performance.now() - t0; } return t / 16; })).toFixed(2); }
  fs.writeFileSync(path.join(DIR, 'matavimai.json'), JSON.stringify(meas, null, 1));
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA pilnumas: lūžo – ' + e.stack); process.exit(1); });
