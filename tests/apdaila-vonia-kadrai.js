#!/usr/bin/env node
/* APDAILA: vonios / šlapios patalpos kadrai 1600×900 (Aukšta kokybė; 1 aukšto vonia): bendras vaizdas, dušas iš arti, grindų / sienų stambus planas.
   Naudojimas: node tests/apdaila-vonia-kadrai.js [žyma=po] [atvejai,…]   (APP_ROOT=<kita programos kopija> – kadrams „prieš“) → docs/reports/kadrai/apdaila/vonia-<žyma>/
   Atvejai – CASES raktai: floor – grindų id, tile – sienų plytelė (iki lubų), wall – sienų medžiaga (be plytelių). Siūlių spalva: id su „^rrggbb“. FPS: judanti kamera, ms / kadrą (matavimai.json). */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-VONIA-KADRAI: OK (kadrų generatorius, testų rinkinyje praleistas – paleiskite ranka)'); process.exit(0); }
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'apdaila', 'vonia-' + tag);
const CASES = {
  'metro-baltos': { floor: 'fl-tile-hex', tile: 'tile-white-metro' },
  'teracas': { floor: 'fl-micro-grey', tile: 'tile-terrazzo' },
  'juodos': { floor: 'fl-tile-light', tile: 'tile-black' },
  'bazinis': { floor: 'fl-tile-grey', tile: 'tile-white-big' },
  'mozaika-sviesi-siule': { floor: 'fa-pt-mozaika-1', tile: 'tile-mosaic' },
  'mozaika-tamsi-siule': { floor: 'fa-pt-mozaika-1^2d2e30', tile: 'tile-mosaic^2d2e30' },
  'didelis-60x120': { floor: 'fl-tile-xl-light', tile: 'fa-sm-60x120-v-1' },
  'didelis-120x120': { floor: 'fl-tile-xl-light', tile: 'fa-sm-120x120-1' },
  'mikrocementas': { floor: 'fl-micro-grey', tile: null, wall: 'micro-wall' },
  'mikrocementas-fable': { floor: 'fb-grindys-mikrocementas-1', tile: null, wall: 'fb-sienos-mikrocementas-1' },
  'vandens-plokstes': { floor: 'fl-tile-grey', tile: null, wall: 'fb-sienos-vandens-plokstes-1' },
  'vandens-plokstes-akmuo': { floor: 'fl-tile-dark', tile: null, wall: 'fb-sienos-vandens-plokstes-4' },
};
const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H; let ms = 0;
  try { v._renderMain(); const t0 = performance.now(); v._renderMain(); r.getContext().finish(); ms = performance.now() - t0; c.getContext('2d').drawImage(r.domElement, 0, 0); }
  finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return { img: c.toDataURL('image/jpeg', 0.9), ms };
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); v.dirty = true; };
const CAMS = {
  vonia: { type: 'first', li: 1, x: 700, y: 390, yaw: Math.atan2(-260, 180), pitch: -0.12 },
  dusas: { type: 'first', li: 1, x: 770, y: 250, yaw: Math.atan2(-170, 99), pitch: -0.08 },
  grindys: { type: 'first', li: 1, x: 780, y: 300, yaw: Math.atan2(-120, 60), pitch: -0.75 },
};
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('apdaila-vonia-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg; await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { N.App.v3.setQuality('high'); });
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.evaluate(() => { if (N._pbrFlush) N._pbrFlush(); }); await pg.waitForTimeout(2500); };
  let meas = {};
  for (const [name, cs] of Object.entries(CASES)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const ok = await pg.evaluate((c) => [c.floor, c.tile, c.wall].every((id) => { if (!id) return true; if (N.MAT[id]) return true; return N.MatPicker && N.MatPicker.ensureId ? !!N.MatPicker.ensureId(id) : false; }), cs);
    if (!ok) { console.log('  praleista (nėra medžiagos):', name); continue; }
    await pg.evaluate((c) => { const p = N.App.p, v = N.App.v3, r = p.rooms.find((q) => q.type === 'bath' && q.level === 1); window.__w0 = window.__w0 || r.wall; r.floor = c.floor; r.wall = c.wall || window.__w0; r.tile = c.tile ? { mat: c.tile, h: 'full' } : null; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setDaylight({ hour: 12 }); }, cs);
    for (const [k, o] of Object.entries(CAMS)) {
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await settle();
      const s = await pg.evaluate(SHOT, [1600, 900]); fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); console.log('  ', name, k, s.ms.toFixed(1) + ' ms');
    }
    if (name === 'bazinis' || process.env.FPS) { // FPS judant: 16 kadrų su besisukančia kamera (ms / kadrą; programinis GL – tik santykiui)
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(CAMS.dusas)})`); await settle();
      const ms = await pg.evaluate(async () => { const v = N.App.v3, r = v.renderer, w = v.walk; let t = 0; for (let i = 0; i < 16; i++) { w.yaw += 0.02; v._applyWalkCam(); v.dirty = true; const t0 = performance.now(); v._renderMain(); r.getContext().finish(); t += performance.now() - t0; } return t / 16; });
      meas[name + '-judant'] = +ms.toFixed(1); console.log('  ', name, 'judant', ms.toFixed(1) + ' ms');
    }
  }
  let old = {}; try { old = JSON.parse(fs.readFileSync(path.join(DIR, 'matavimai.json'), 'utf8')); } catch (e) { /* nauja */ }
  fs.writeFileSync(path.join(DIR, 'matavimai.json'), JSON.stringify(Object.assign(old, meas), null, 1));
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'APDAILA', A.log.err.slice(0, 3));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA vonia: lūžo – ' + e.stack); process.exit(1); });
