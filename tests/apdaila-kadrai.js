#!/usr/bin/env node
/* APDAILA: grafikos kadrai 1600×900 (diena, vakaras, STAMBUS planas) paviršiams: epoksidas (vienspalvis / metalizuotas / su dribsniais), mikrocementas,
   poliruotas betonas, teracas, klinkeris, lubos. Šablonas dviaukstis-180, svetainė; viso apdorojimo grandinė (_renderMain), aukšta kokybė.
   Naudojimas: node tests/apdaila-kadrai.js [žyma=po] [bylos,…]   (APP_ROOT=<kita programos kopija> – kadrams „prieš“)
     → docs/reports/kadrai/apdaila/<žyma>/<byla>-<diena|vakaras|stambus>.jpg ir matavimai.json (kadro laikas ms). */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', tag);
const CASES = {
  'epoksidas-vienspalvis': { floor: 'fb-grindys-epoksidas-vienspalvis-1' },
  'epoksidas-grafitas': { floor: 'fb-grindys-epoksidas-vienspalvis-2' },
  'epoksidas-metalizuotas': { floor: 'fb-grindys-epoksidas-metalizuotas-1' },
  'epoksidas-metalizuotas-melyna': { floor: 'fb-grindys-epoksidas-metalizuotas-4' },
  'epoksidas-dribsniai': { floor: 'fb-grindys-epoksidas-dribsniai-1' },
  'mikrocementas': { floor: 'fb-grindys-mikrocementas-1' },
  'poliruotas-betonas': { floor: 'fb-grindys-poliruotas-betonas-1' },
  'teracas': { floor: 'fb-grindys-teracas-1' },
  'klinkeris-rudas': { floor: 'fb-grindys-klinkerio-plyteles-2' },
  'lubos-baltos': { floor: null },
};
const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  let ms = 0;
  try { v._renderMain(); const t0 = performance.now(); v._renderMain(); r.getContext().finish(); ms = performance.now() - t0; c.getContext('2d').drawImage(r.domElement, 0, 0); }
  finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return { img: c.toDataURL('image/jpeg', 0.88), ms: +ms.toFixed(1) };
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; if (v.third) v.third.cur = v.third.dist; v._applyWalkCam(); };
const CAM = {
  diena: { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: -0.28 },
  stambus: { type: 'first', li: 0, x: 470, y: 1080, yaw: Math.PI, pitch: -0.8 },
  lubos: { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: 0.55 },
};
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => N.App.v3.setQuality('high'));
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500); };
  const meas = {};
  for (const [name, cs] of Object.entries(CASES)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const has = await pg.evaluate((id) => !id || !!N.MAT[id], cs.floor);
    if (!has) { console.log('  praleista (nėra medžiagos programoje):', name); continue; }
    await pg.evaluate((id) => { const p = N.App.p, v = N.App.v3, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && N.G.inPoly([300, 800], q.pts)); if (r && id) r.floor = id; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setDaylight({ hour: 12 }); }, cs.floor);
    CAM.stambus = await pg.evaluate(() => { // laisviausia grindų vieta svetainėje + kamera 1,3 m nuo jos žiūri žemyn
      const p = N.App.p, G = N.G, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && G.inPoly([300, 800], q.pts)), bb = G.bbox(r.pts);
      const its = p.items.filter((i) => (i.level || 0) === 0).map((i) => { const d = N.itemDims(i); return { c: [i.x, i.y], r: Math.max(d.w, d.d) / 2 + 20 }; });
      let best = null;
      for (let x = bb.x0 + 60; x < bb.x1 - 60; x += 20) for (let y = bb.y0 + 60; y < bb.y1 - 60; y += 20) {
        if (!G.inPoly([x, y], r.pts)) continue;
        const d = Math.min(...its.map((o) => G.dist([x, y], o.c) - o.r), 400);
        if (!best || d > best.d) best = { d, x, y };
      }
      for (const a of [Math.PI, 0, Math.PI / 2, -Math.PI / 2]) { const cx = best.x - Math.cos(a) * 130, cy = best.y - Math.sin(a) * 130; if (G.inPoly([cx, cy], r.pts) && its.every((o) => G.dist([cx, cy], o.c) > o.r)) return { type: 'first', li: 0, x: cx, y: cy, yaw: a, pitch: -0.62 }; }
      return { type: 'first', li: 0, x: best.x, y: best.y + 130, yaw: -Math.PI / 2, pitch: -0.62 };
    });
    const views = name === 'lubos-baltos' ? [['diena', CAM.lubos]] : [['diena', CAM.diena], ['stambus', CAM.stambus]];
    for (const [k, o] of views) {
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await pg.evaluate((h) => N.App.v3.setUserHeight && N.App.v3.setUserHeight(h), k === 'stambus' ? 90 : 170); await settle();
      const s = await pg.evaluate(SHOT, [1600, 900]);
      fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); meas[`${name}-${k}`] = s.ms; console.log('  ', name, k, s.ms + ' ms');
    }
    if (name !== 'lubos-baltos') {
      await pg.evaluate(() => N.App.v3.setDaylight({ hour: 21.8 })); await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(CAM.diena)})`); await settle();
      const s = await pg.evaluate(SHOT, [1600, 900]);
      fs.writeFileSync(path.join(DIR, `${name}-vakaras.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); meas[`${name}-vakaras`] = s.ms; console.log('  ', name, 'vakaras', s.ms + ' ms');
    }
  }
  let old = {}; try { old = JSON.parse(fs.readFileSync(path.join(DIR, 'matavimai.json'), 'utf8')); } catch (e) { /* nauja žyma */ }
  fs.writeFileSync(path.join(DIR, 'matavimai.json'), JSON.stringify(Object.assign(old, meas), null, 1));
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA kadrai: lūžo – ' + e.stack); process.exit(1); });
