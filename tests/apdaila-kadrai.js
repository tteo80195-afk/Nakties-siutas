#!/usr/bin/env node
/* APDAILA: grafikos kadrai 1600×900 (diena, vakaras, STAMBUS planas) paviršiams: epoksidas (vienspalvis / metalizuotas / su dribsniais), mikrocementas,
   poliruotas betonas, teracas, klinkeris, lubos. Šablonas dviaukstis-180, svetainė; viso apdorojimo grandinė (_renderMain), aukšta kokybė.
   Naudojimas: node tests/apdaila-kadrai.js [žyma=po] [bylos,…]   (APP_ROOT=<kita programos kopija> – kadrams „prieš“)
     → docs/reports/kadrai/apdaila/<žyma>/<byla>-<diena|vakaras|stambus>.jpg ir matavimai.json (kadro laikas ms). */
if (/^test/.test(process.env.npm_lifecycle_event || '') && !process.argv[2]) { console.log('APDAILA-KADRAI: OK (kadrų generatorius, testų rinkinyje praleistas – paleiskite ranka)'); process.exit(0); }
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
  // senosios (ne FABLE) blizgios grindys – ta pati atspindžių sistema (a-pbr.js floorGloss)
  'sen-epoksidas-pilkas': { floor: 'fl-epoxy-grey' },
  'sen-parketas-azuolas': { floor: 'fl-oak-natural' },
  'sen-parketas-riesutmedis': { floor: 'fl-walnut' },
  'sen-mikrocementas': { floor: 'fl-micro-light' },
  'sen-plyteles-sviesios': { floor: 'fl-tile-light' },
  'sen-plyteles-tamsios': { floor: 'fl-tile-dark' },
  'sen-marmuras': { floor: 'fl-tile-marble' },
  // vonia (1 aukštas, plytelės sienose + grindyse) – derinama su GRAFIKA-V
  'vonia-plyteles-baltos': { room: 'bath', floor: 'fl-tile-grey', tile: 'tile-white-big' },
  'vonia-plyteles-tamsios': { room: 'bath', floor: 'fl-tile-dark', tile: 'tile-black' },
  'vonia-marmuras': { room: 'bath', floor: 'fl-tile-marble', tile: 'tile-marble' },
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
  await pg.evaluate((q) => { N.App.v3.setQuality(q); if (false) N.App.v3._apMirrorOff = true; }, process.env.KOK || 'high');
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500); };
  const meas = {};
  for (const [name, cs] of Object.entries(CASES)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const has = await pg.evaluate((ids) => ids.every((id) => !id || !!N.MAT[id]), [cs.floor, cs.tile]);
    if (!has) { console.log('  praleista (nėra medžiagos programoje):', name); continue; }
    if (cs.room === 'bath') {
      await pg.evaluate((c) => { const p = N.App.p, v = N.App.v3, r = p.rooms.find((q) => q.type === 'bath' && q.level === 1); r.floor = c.floor; r.tile = { mat: c.tile, h: 150 }; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setDaylight({ hour: 12 }); }, cs);
      for (const [k, o] of [['diena', { type: 'first', li: 1, x: 700, y: 390, yaw: Math.atan2(-260, 180), pitch: -0.12 }], ['stambus', { type: 'first', li: 1, x: 760, y: 300, yaw: Math.atan2(-240, -120), pitch: -0.45 }]]) {
        await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await settle();
        const s = await pg.evaluate(SHOT, [1600, 900]); fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); meas[`${name}-${k}`] = s.ms; console.log('  ', name, k, s.ms + ' ms');
      }
      continue;
    }
    await pg.evaluate((id) => { const p = N.App.p, v = N.App.v3, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && N.G.inPoly([300, 800], q.pts)); if (r && id) r.floor = id; p._rev = (p._rev || 0) + 1; v.setProject(p); v.rebuild(); v.setDaylight({ hour: 12 }); }, cs.floor);
    CAM.stambus = await pg.evaluate(() => { // laisviausia grindų vieta svetainėje + kamera 1,3 m nuo jos žiūri žemyn
      const p = N.App.p, G = N.G, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && G.inPoly([300, 800], q.pts)), bb = G.bbox(r.pts);
      const its = p.items.filter((i) => (i.level || 0) === 0).map((i) => { const d = N.itemDims(i); return { c: [i.x, i.y], r: Math.max(d.w, d.d) / 2 + 20 }; });
      // laisvos vietos kandidatai: ne arčiau kaip 70 cm nuo daiktų ir ≥ 90 cm nuo langų (saulės dėmė / augalo šešėlis kadre trukdo įvertinti dangą)
      const wins = p.openings.filter((o) => o.kind === 'window' && (o.level || 0) === 0).map((o) => [o.x, o.y]);
      let best = null;
      for (let x = bb.x0 + 60; x < bb.x1 - 60; x += 20) for (let y = bb.y0 + 60; y < bb.y1 - 60; y += 20) {
        if (!G.inPoly([x, y], r.pts)) continue;
        const d = Math.min(...its.map((o) => G.dist([x, y], o.c) - o.r), 400), dw = Math.min(...wins.map((q) => G.dist([x, y], q)), 900);
        if (dw < 300 || G.dist([x, y], [438, 253]) < 260) continue; // 438,253 – žinoma tamsi dėmė grindyse (žr. apdaila.md), kadruose vengiama
        if (!best || d > best.d) best = { d, x, y };
      }
      if (!best) best = { d: 0, x: 200, y: 900 };
      for (const a of [Math.PI, 0, Math.PI / 2, -Math.PI / 2]) { const cx = best.x - Math.cos(a) * 130, cy = best.y - Math.sin(a) * 130; if (G.inPoly([cx, cy], r.pts) && its.every((o) => G.dist([cx, cy], o.c) > o.r)) return { type: 'first', li: 0, x: cx, y: cy, yaw: a, pitch: -0.62 }; }
      return { type: 'first', li: 0, x: best.x, y: best.y + 130, yaw: -Math.PI / 2, pitch: -0.62 };
    });
    const views = name === 'lubos-baltos' ? [['diena', CAM.lubos]] : [['diena', CAM.diena], ['stambus', CAM.stambus]];
    if (process.env.NOSUN) await pg.evaluate((w) => { const v = N.App.v3; v.scene.traverse((l) => { if (l.isLight && l.castShadow && (w === 'all' || l === v.sun)) { l.castShadow = false; } }); v.renderer.shadowMap.needsUpdate = true; }, process.env.NOSUN);
    if (process.env.NOCAST) console.log('CAST', JSON.stringify(await pg.evaluate((w) => { const v = N.App.v3, o = {}; v.scene.traverse((m) => { if (!m.isMesh || !m.castShadow) return; const u = m.userData || {}, k = (m.isInstancedMesh ? 'inst:' : '') + (u.stage || '') + '/' + (u.part || '') + (u.fig ? '/fig' : ''); o[k] = (o[k] || 0) + 1; if (new RegExp(w).test(k)) m.castShadow = false; }); return o; }, process.env.NOCAST)));
    if (process.env.NOAO) await pg.evaluate(() => { N.GFX_LEVELS.high.ao = 0; N.App.v3.setQuality('high'); });
    if (process.env.NOOBL) await pg.evaluate(() => { window.__apNoObl = true; });
    if (process.env.HIDECEIL) await pg.evaluate(() => { window.__apHideCeilItems = true; });
    if (process.env.HIDEFIG) console.log('FIG', JSON.stringify(await pg.evaluate(() => { const v = N.App.v3, f = v._fig; if (!f) return 'none'; const o = { vis: f.visible, type: f.type, kids: f.children.length, pos: f.position.toArray().map((q) => +q.toFixed(2)) }; f.visible = false; f.traverse((m) => { if (m.isMesh) m.castShadow = false; }); v._figHidden = true; return o; })));
    if (process.env.APDBG) await pg.evaluate(() => { N.apRefl.dbg.value = 1; });
    if (process.env.APDBL) await pg.evaluate(() => { window.__apDbl = true; });
    if (process.env.NOMIRROR) await pg.evaluate(() => { N.App.v3._apMirrorOff = true; N.apRefl.on.value = 0; });
    if (process.env.NOLAMPSHADOW) await pg.evaluate(() => N.App.v3.lampLights.forEach((l) => { l.castShadow = false; }));
    if (process.env.NOFIGSHADOW) await pg.evaluate(() => { let n = 0; N.App.v3.scene.traverse((g) => { if (g.userData && g.userData.fig) g.traverse((m) => { if (m.isMesh) { m.castShadow = false; n++; } }); }); console.log('fig', n); });
    for (const [k, o] of views) {
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await pg.evaluate((h) => N.App.v3.setUserHeight && N.App.v3.setUserHeight(h), k === 'stambus' ? 90 : 170); await settle();
      if (process.env.DIAGOBJ && k === 'stambus') console.log('OBJ', JSON.stringify(await pg.evaluate(() => { const v = N.App.v3, T = window.THREE, rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((610 / 1600) * 2 - 1, -((740 / 900) * 2 - 1)), v.cam); const fl = rc.intersectObjects(v.scene.children, true).find((x) => x.object.material && x.object.material.userData && x.object.material.userData.apMirror); if (!fl) return { none: 1 }; const d = rc.ray.direction.clone(); d.y = -d.y; const rr = new T.Raycaster(fl.point.clone().add(new T.Vector3(0, 0.003, 0)), d.normalize()); const hits = rr.intersectObjects(v.scene.children, true).slice(0, 4).map((x) => { let p = x.object; while (p && !(p.userData && (p.userData.part || p.userData.stage))) p = p.parent; return [x.object.type, x.object.isInstancedMesh ? 'inst' : '', +x.distance.toFixed(2), x.point.toArray().map((q) => +q.toFixed(2)), p && p.userData && (p.userData.stage + '/' + p.userData.part), x.object.material && x.object.material.color && x.object.material.color.getHexString()]; }); return { floorPt: fl.point.toArray().map((q) => +q.toFixed(2)), hits }; })));
      const s = await pg.evaluate(SHOT, [1600, 900]);
      if (process.env.DUMPRT) { const u = await pg.evaluate(() => { const rt = N.apRefl.rt, r = N.App.v3.renderer, W = rt.width, H = rt.height, b = new Uint16Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, b); const h2f = (h) => { const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return e === 0 ? s * Math.pow(2, -14) * (m / 1024) : s * Math.pow(2, e - 15) * (1 + m / 1024); }; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = ((H - 1 - j) * W + i) * 4, o = (j * W + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = Math.min(255, Math.pow(Math.max(0, h2f(b[a + q])), 1 / 2.2) * 255); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); return c.toDataURL('image/png'); }); fs.writeFileSync(path.join(DIR, `${name}-${k}-RT.png`), Buffer.from(u.split(',')[1], 'base64')); }
      fs.writeFileSync(path.join(DIR, `${name}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64')); meas[`${name}-${k}`] = s.ms; console.log('  ', name, k, s.ms + ' ms');
    }
    if (name.startsWith('epoksidas') || name === 'sen-epoksidas-pilkas') { // FPS judant: 16 kadrų su besisukančia kamera (vidutinis kadro laikas, ms; programinis GL – tik santykiui)
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(CAM.diena)})`); await settle();
      const ms = await pg.evaluate(async () => { const v = N.App.v3, r = v.renderer, w = v.walk; let t = 0; for (let i = 0; i < 16; i++) { w.yaw += 0.012; v._applyWalkCam(); v.dirty = true; const t0 = performance.now(); v._renderMain(); r.getContext().finish(); t += performance.now() - t0; } return t / 16; });
      meas[`${name}-judant`] = +ms.toFixed(1); console.log('  ', name, 'judant', ms.toFixed(1) + ' ms');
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
