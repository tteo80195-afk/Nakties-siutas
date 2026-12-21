#!/usr/bin/env node
/* APDAILA: sienų apdailos kadrai 1600×900 (Aukšta kokybė, svetainės ilgiausia siena iš ~2 m + bendras vaizdas): fototapetai, dekoratyvinis tinkas, betono imitacija, lentjuostės,
   akmuo, plytelės (metro, šešiakampės; prijuostė – plytelių zona h = 120 cm). Naudojimas: node tests/apdaila-sienos-kadrai.js [žyma=po] [atvejai,…]
   (APP_ROOT=<kita programos kopija> – kadrams „prieš“). Atvejai – CASES raktai; id, kurių programoje nėra, praleidžiami. */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-SIENOS-KADRAI: OK (kadrų generatorius, testų rinkinyje praleistas – paleiskite ranka)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'sienos-' + tag);
const CASES = {
  'fototapetas-kalnai': { wall: 'fb-sienos-fototapetai-1' },
  'fototapetas-miskas': { wall: 'fb-sienos-fototapetai-3' },
  'fototapetas-lapai': { wall: 'fb-sienos-fototapetai-9' },
  'tinkas-venecijinis': { wall: 'fb-sienos-dekoratyvinis-tinkas-1' },
  'tinkas-venecijinis-terakota': { wall: 'fb-sienos-dekoratyvinis-tinkas-3' },
  'betono-imitacija': { wall: 'fb-sienos-betono-imitacija-1' },
  'betono-klojinys': { wall: 'fb-sienos-betono-imitacija-5' },
  'mikrocementas-siena': { wall: 'fb-sienos-mikrocementas-1' },
  'lentjuostes-azuolas': { wall: 'fb-sienos-lentjuostes-1' },
  'lentjuostes-juodos': { wall: 'fb-sienos-lentjuostes-4' },
  'akmuo-skalunas': { wall: 'fb-sienos-lankstus-akmuo-1' },
  'akmuo-smiltainis': { wall: 'fb-sienos-lankstus-akmuo-3' },
  'prijuoste-metro-balta': { tile: 'fa-sm-metro-t-1' },
  'prijuoste-metro-zalia': { tile: 'tile-sage-metro' },
  'prijuoste-sesiakampes': { tile: 'tile-black-hex' },
  'prijuoste-sesiakampes-sviesios': { tile: 'tile-black-hex', color: '#d9d4c9' },
};
const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  try { v._renderMain(); v._renderMain(); r.getContext().finish(); c.getContext('2d').drawImage(r.domElement, 0, 0); }
  finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c.toDataURL('image/jpeg', 0.9);
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); v.dirty = true; };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-sienos-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { N.App.v3.setQuality('high'); });
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { if (N._pbrFlush) N._pbrFlush(); }); await pg.waitForTimeout(2500); };
  for (const [name, cs] of Object.entries(CASES)) {
    if (ONLY && !ONLY.includes(name)) continue;
    if (!(await pg.evaluate((ids) => ids.every((i) => !i || !!N.MAT[i]), [cs.wall, cs.tile]))) { console.log('  praleista (nėra medžiagos):', name); continue; }
    const cams = await pg.evaluate((cs) => {
      const p = N.App.p, G = N.G, v = N.App.v3, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && G.inPoly([300, 800], q.pts));
      if (cs.color) { const o = Object.assign({}, N.MAT[cs.tile]); o.id = cs.tile + '-c'; o.color = cs.color; N.MAT[o.id] = o; cs.tile = o.id; }
      window.__apW0 = window.__apW0 || r.wall; if (cs.wall) { r.wall = cs.wall; r.tile = null; } else { r.wall = window.__apW0 = window.__apW0 || r.wall; r.tile = { mat: cs.tile, h: 120 }; }
      p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setDaylight({ hour: 12 });
      // ilgiausia sienos atkarpa be angų: kamera ~2 m nuo vidurio, žiūri į sieną
      const bb = G.bbox(r.pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      const E = []; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); E.push({ a, b, len }); }
      const wins = p.openings.filter((o) => (o.level || 0) === 0);
      E.sort((x, y) => y.len - x.len); let best = null;
      for (const e of E) { const mx = (e.a[0] + e.b[0]) / 2, my = (e.a[1] + e.b[1]) / 2, near = Math.min(...wins.map((o) => Math.hypot(o.x - mx, o.y - my)), 999); if (!best || near > best.near + 60) best = Object.assign({ near, mx, my }, e); if (near > 150) break; }
      const dx = (best.b[0] - best.a[0]) / best.len, dy = (best.b[1] - best.a[1]) / best.len; let nx = -dy, ny = dx; if ((cx - best.mx) * nx + (cy - best.my) * ny < 0) { nx = -nx; ny = -ny; }
      const px = best.mx + nx * 210, py = best.my + ny * 210;
      return { close: { type: 'first', li: 0, x: px, y: py, yaw: Math.atan2(-ny, -nx), pitch: -0.05 }, wide: { type: 'first', li: 0, x: best.mx + nx * 380, y: best.my + ny * 380, yaw: Math.atan2(-ny, -nx), pitch: -0.1 } };
    }, cs);
    for (const [k, o] of [['stambus', cams.close], ['bendras', cams.wide]]) {
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await settle();
      if (process.env.DIAG) console.log('DIAG', JSON.stringify(await pg.evaluate(() => { const o = [], v = N.App.v3; const mo = N._matOf(N.MAT['tile-black-hex-c'], { overlay: true }); o.push('matOf repeat ' + mo.map.repeat.x.toFixed(2) + ' ' + mo.map.image.width, 'tile-white-big ' + N._matOf(N.MAT['tile-white-big'], { overlay: true }).map.repeat.x.toFixed(2), JSON.stringify(Object.assign({}, N.MAT['tile-black-hex-c'], {})).slice(0, 200)); o.push(v.mode + ' ' + v.gfxLevel + ' ' + JSON.stringify(N.App.p.rooms.filter((q) => q.tile).map((q) => q.tile))); v.root.traverse((m) => { if (m.isMesh && m.userData.part === 'finish' && m.material.map && m.material.map.repeat && m.visible) o.push([m.material.type, m.material.map.repeat.x.toFixed(2), m.material.map.repeat.y.toFixed(2), m.geometry.attributes.position.count].join(' ')); }); return o.slice(0, 40); })));
      const img = await pg.evaluate(SHOT, [1600, 900]); fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(img.split(',')[1], 'base64')); console.log('  ', name, k);
    }
  }
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close();
  R.summary();
})().catch((e) => { console.log('APDAILA sienos: lūžo – ' + e.stack); process.exit(1); });
