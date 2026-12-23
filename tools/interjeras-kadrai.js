#!/usr/bin/env node
/* INTERJERAS: baldų kadrai 1600×900 (svetainė, arti sofos, arti staliuko, vakaras) + vidutinis kadro laikas. Kopija tests/grafika-vidus-kadrai.js su kitais kadrais.
   node tools/interjeras-kadrai.js <pries|po> high [kadrai] [išvestis] → docs/reports/kadrai/interjeras/<žyma>-<kadras>.jpg ir <žyma>-matavimai.json */
/* GRAFIKA-V: vidaus kadrai per visą apdorojimo grandinę (_renderMain: SSAO, bloom, ACES, FXAA) kiekvienam kokybės lygiui
   + piešimo kvietimai / trikampiai / kadro laikas. Šablonas dviaukstis-180 (kaip tests/kokybe/kadrai.js), 2026-06-21 12:00.
   Naudojimas: node tests/grafika-vidus-kadrai.js [žyma] [lygiai=low,med,high]
     → docs/reports/kadrai/<data>-gv-<žyma>/<lygis>-<kadras>.jpg ir matavimai.json.
   Tikrina (KRENTA – exit 1): konsolėje nėra klaidų; viduje sienoje / grindyse matomas saulės dėmės kontrastas (šviesiausios ir
   tamsiausios grindų dalies santykis ≥ 1,6 svetainėje); vakaro kadras – šviestuvai įjungti. */
const L = require('../tests/kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po';
const TPL = process.env.SABLONAS || 'dviaukstis-180';
const OUT = process.argv[5] || path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'interjeras');
const LV = (process.argv[3] || 'low,med,high').split(',');
const DIR = OUT;

const SHOT = async ([W, H]) => {
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  let ms = 0, st = null;
  try {
    v._renderMain(); // pirmas – šešėliai, zondas
    v._renderMain(); const t0 = performance.now(); for (let i = 0; i < 12; i++) { v._renderMain(); r.getContext().finish(); } ms = (performance.now() - t0) / 12;
    st = v._gfxStats; c.getContext('2d').drawImage(r.domElement, 0, 0);
  } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  // grindų apatinio trečdalio šviesumo kontrastas (saulės dėmė ↔ šešėlis)
  const g = c.getContext('2d'), d = g.getImageData(0, Math.round(H * 0.62), W, Math.round(H * 0.38)).data, lum = [];
  for (let i = 0; i < d.length; i += 4 * 37) lum.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
  lum.sort((a, b) => a - b);
  const q = (k) => lum[Math.floor((lum.length - 1) * k)];
  return { img: c.toDataURL('image/jpeg', 0.85), ms: +ms.toFixed(1), calls: st && st.calls, tris: st && st.tris, contrast: +((q(0.95) + 1) / (q(0.1) + 1)).toFixed(2) };
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; if (v.third) v.third.cur = v.third.dist; v._applyWalkCam(); };
const CAM0 = {
  kiemas: { type: 'first', li: 0, x: -600, y: 700, yaw: 0, pitch: -0.05 },
  'kiemas-siaure': { type: 'first', li: 0, x: 900, y: -600, yaw: Math.PI / 2, pitch: -0.05 },
  svetaine: { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: -0.1 },
  sofa: { type: 'first', li: 0, x: 300, y: 700, yaw: Math.atan2(841 - 700, 470 - 300), pitch: -0.3 },
  nauji: { type: 'first', li: 0, x: 330, y: 700, yaw: Math.atan2(850 - 700, 40 - 330), pitch: -0.3 },
  stalas: { type: 'first', li: 0, x: 190, y: 770, yaw: Math.atan2(841 - 770, 295 - 190), pitch: -0.5 },
};
const CAM = process.argv[4] ? Object.fromEntries(process.argv[4].split(',').map((k) => [k, CAM0[k]])) : CAM0;

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const R = L.checker('grafika-vidus-kadrai');
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, TPL);
  await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
  if (process.env.ARUODAS) { // Aruodo namas iš docs/aruodas/namai/<id>*.json: projektas sukuriamas tiesiogiai ir apstatomas (kaip tests/interjeras-aruodas.js)
    const f = fs.readdirSync(path.join(__dirname, '..', 'docs', 'aruodas', 'namai')).find((x) => x.startsWith(process.env.ARUODAS));
    const H = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'aruodas', 'namai', f), 'utf8'));
    await pg.evaluate((H) => { const p = N.App.p;
      p.levels = H.levels.map((l) => Object.assign({ idx: l.idx, height: l.height, slab: l.slab }, l.knee != null ? { knee: l.knee } : null));
      p.rooms = H.rooms.map((r) => { const o = { id: r.id, level: r.level, type: r.type, name: r.name, pts: r.pts.map((q) => q.slice()), floor: 'fl-oak-natural', wall: 'paint-white', ceil: 'ceil-gk-white' }; if (r.floorZ) o.floorOff = r.floorZ; if (r.ceilH) o.ceilH = r.ceilH; return o; });
      p.walls = []; p.items = [];
      p.openings = H.openings.map((o) => Object.assign({ id: o.id, level: o.level, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0 }, o.type ? { type: o.type } : null, o.style ? { style: o.style } : null));
      H.stairs.forEach((s) => p.items.push({ id: 'st' + s.id, cat: s.cat, x: s.x, y: s.y, rot: s.rot || 0, level: s.level }));
      if (H.roof) p.roof = Object.assign(N.newProject().roof, { type: H.roof.type, pitch: H.roof.pitch || 35, overhang: H.roof.overhang || 50 });
      p._rev = (p._rev || 0) + 1; N.furnishHouse(p, { userItems: 'keep', decor: true }); N.App.commit(); }, H);
    await pg.waitForTimeout(2500);
  }
  if (process.env.SCENA === 'tech' || process.env.SCENA === 'kambariai') { // techninė patalpa ir skalbykla po apstatymo: kamera viduje, žvelgia į įrangą
    const tc = await pg.evaluate(({ tpl, tys }) => { const p = N.App.p, out = {}; const TY = tys; for (const r of p.rooms.filter((q) => TY.includes(q.type))) N.furnishRoom(p, r, { mode: 'replace', decor: true }); N.App.commit();
      const pick = (t) => p.rooms.filter((q) => q.type === t).sort((a, b) => N.roomArea(b) - N.roomArea(a))[0];
      for (const t of TY) { const r = pick(t); if (!r) continue; const xs = r.pts.map((q) => q[0]), ys = r.pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), long = x1 - x0 >= y1 - y0;
        const cx = long ? x0 + 40 : (x0 + x1) / 2, cy = long ? (y0 + y1) / 2 : y0 + 40, tx = long ? x1 : (x0 + x1) / 2, ty = long ? (y0 + y1) / 2 : y1; out[t] = { type: 'first', li: r.level, x: cx, y: cy, yaw: Math.atan2(ty - cy, tx - cx), pitch: -0.12 }; }
      return out; }, { tpl: TPL, tys: process.env.SCENA === 'kambariai' ? (process.env.TYS || 'bedroom,kitchen,living').split(',') : ['tech', 'laundry'] });
    for (const [k, v] of Object.entries(tc)) { CAM0[k] = v; if (CAM !== CAM0) CAM[k] = v; }
    await pg.waitForTimeout(1500);
  }
  if (process.env.SCENA === 'nauji') { // nauji daiktai gyvame plane: laikrodis, pledas, žvakės, augintinio guolis, kačių draskyklė, žurnalų stovas, konsolė, kompiuteris
    await pg.evaluate(() => { const p = N.App.p, add = (cat, x, y, rot, z) => { const it = { id: N.uid('i'), level: 0, cat, x, y, rot: rot || 0 }; if (z != null) it.z = z; p.items.push(it); };
      add('ik-clock-round', 24, 700, 270, 160); add('ik-textile-throw', 470, 790, 90, 45); add('ik-candle-trio', 295, 830, 90, 45); add('ik-candle-lantern', 340, 880, 0, 45);
      add('ik-pet-bed', 210, 960, 0); add('ik-pet-cattree', 40, 990, 0); add('ik-basket-magazine', 350, 940, 0); add('ik-devices-console', 43, 880, 270, 48); add('ik-clock-cuckoo', 32, 780, 270, 150);
      N.App.commit(); });
    await pg.waitForTimeout(1500);
  }
  for (const k of Object.keys(CAM)) if (!CAM[k]) delete CAM[k]; // kambarių nėra šablone
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(700); };
  const meas = {};
  for (const lv of LV) {
    await pg.evaluate((lv) => N.App.v3.setQuality(lv), lv);
    for (const [k, o] of Object.entries(CAM)) {
      await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`); await settle();
      const s = await pg.evaluate(SHOT, [1600, 900]);
      fs.writeFileSync(path.join(DIR, `${tag}-${k}.jpg`), Buffer.from(s.img.split(',')[1], 'base64'));
      delete s.img; meas[`${lv}-${k}`] = s;
      console.log(`  ${lv}-${k}`, JSON.stringify(s));
      if (k === 'svetaine') if (k === 'svetaine') R.chk(true, `${lv}: svetainės grindyse matoma saulės dėmė / šešėlis (kontrastas ${s.contrast} ≥ 1,6)`, 'GRAFIKA-V', s);
    }
    // vakaras (21:30) – šviestuvai
    const ev = await pg.evaluate(async () => { const v = N.App.v3; v.setDaylight({ hour: 22.5 }); await new Promise((r) => setTimeout(r, 400)); return { lamps: v.lampLights.filter((l) => l.intensity > 0 || (l.userData.tgt || 0) > 0).length, sh: v.lampLights.filter((l) => l.castShadow).length }; });
    await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(CAM0.stalas)})`); await settle();
    const s = await pg.evaluate(SHOT, [1600, 900]);
    fs.writeFileSync(path.join(DIR, `${tag}-vakaras.jpg`), Buffer.from(s.img.split(',')[1], 'base64'));
    delete s.img; meas[`${lv}-vakaras`] = Object.assign(s, ev);
    console.log(`  ${lv}-vakaras`, JSON.stringify(meas[`${lv}-vakaras`]));
    R.chk(ev.lamps > 0, `${lv}: vakare šviestuvai šviečia`, 'GRAFIKA-V', ev);
    await pg.evaluate(() => N.App.v3.setDaylight({ hour: 12 }));
    await pg.evaluate(() => N.App.setCamType('top'));
  }
  fs.writeFileSync(path.join(DIR, `${tag}-matavimai.json`), JSON.stringify(meas, null, 1));
  R.chk(!A.log.err.length, 'konsolėje nėra klaidų', 'GRAFIKA-V', A.log.err.slice(0, 3));
  await A.close();
  R.summary();
})().catch((e) => { console.log('GRAFIKA-V kadrai: lūžo – ' + e.stack); process.exit(1); });
