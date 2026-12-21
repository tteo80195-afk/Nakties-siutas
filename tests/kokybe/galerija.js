#!/usr/bin/env node
/* KOKYBĖ – SAVININKO GALERIJA po kiekvieno suliejimo: 8 kadrai 1600 × 900 tuo pačiu skriptu + automatiniai grafikos matai.
   Kadrai (dviaukstis-180, fiksuotos kameros): 1 lauke diena, 2 lauke vakaras, 3 kiemas su baseinu ir trinkelėmis (pridedami skripte),
   4 epoksidinės grindys stambiai (svetainės grindys fl-epoxy-grey), 5 svetainė diena, 6 svetainė vakaras, 7 vonia, 8 virtuvė.
   Matai (kiekvienam kadrui): vienspalvių paviršių dalis (20 × 20 px blokai, skaisčio σ < 0,008); interjero kadrams – lubų spalva
   (baltumas: min / max RGB ir skaistis) ir AO kampuose (sienos ir lubų sandūra: skaistis 3 px po kampu / 25 px po kampu, < 0,93 – tamsėja);
   scenai – augalų / medžių trikampiai (vidutiniškai ir daugiausia vienam augalui) ir lapų kortelės (medžiagos su alphaTest / permatoma tekstūra).
   Naudojimas: node tests/kokybe/galerija.js [žyma] → docs/reports/galerija/<data>-<commit>/NN-*.jpg, matai.json; eilutė README.md. */
const L = require('./lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const GD = path.join(L.ROOT, 'docs', 'reports', 'galerija');
const sha = (() => { const cwd = process.env.APP_ROOT ? path.dirname(process.env.APP_ROOT) : L.ROOT; try { return execSync('git log -1 --format=%h -- app parts3d', { cwd }).toString().trim().slice(0, 7); } catch (e) { return 'nezinomas'; } })(); // paskutinis programos (app, parts3d) commit'as
const day = new Date().toISOString().slice(0, 10), tag = process.argv[2] || '';
const DIR = path.join(GD, `${day}-${sha}${tag ? '-' + tag : ''}`);

const SHOT = async (o) => {
  const v = N.App.v3, r = v.renderer, W = 1600, H = 900; v.dirty = true;
  for (let i = 0; i < 6; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const fig = v._figPre ? v._figPre() : null;
  let m = {};
  try {
    (v._renderMain ? v._renderMain() : v.renderer.render(v.scene, v.cam)); /* tikras kadro kelias su apdorojimu (SSAO, bloom, ACES, FXAA – e3-grafika.js _post) */ x.drawImage(r.domElement, 0, 0);
    const px = x.getImageData(0, 0, W, H).data, lum = (i) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    // vienspalviai blokai
    let flat = 0, nb = 0;
    for (let by = 0; by + 20 <= H; by += 20) for (let bx = 0; bx + 20 <= W; bx += 20) { let s = 0, s2 = 0, n = 0; for (let y = by; y < by + 20; y += 2) for (let xx = bx; xx < bx + 20; xx += 2) { const l = lum((y * W + xx) * 4); s += l; s2 += l * l; n++; } const sd = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)); nb++; if (sd < 0.008) flat++; }
    m.vienspalviai = +(flat / nb).toFixed(3);
    if (o.interior) {
      // lubos ir kampai: spinduliai per stulpelius – pirmas ne lubų taškas iš viršaus = sienos ir lubų sandūra
      const T = THREE, rc = new T.Raycaster(), objs = v.root.children.filter((q) => q.visible), part = (h) => { for (let q = h.object; q && q !== v.root; q = q.parent) if (q.userData && (q.userData.part || q.userData.stage)) return (q.userData.stage || '') + '/' + (q.userData.part || ''); return ''; };
      const ceil = [], ao = [];
      for (let cx = 80; cx < W; cx += 80) {
        let prevCeil = false;
        for (let cy = 4; cy < H * 0.6; cy += 4) {
          rc.setFromCamera(new T.Vector2((cx / W) * 2 - 1, -((cy / H) * 2 - 1)), v.cam);
          const h = rc.intersectObjects(objs, true)[0]; if (!h) continue;
          const isC = /ceil/.test(part(h));
          if (isC) { const i = (cy * W + cx) * 4; ceil.push([px[i], px[i + 1], px[i + 2]]); prevCeil = true; }
          else if (prevCeil && /wall|shell|interior\/finish/.test(part(h))) { if (cy + 25 < H) ao.push(lum(((cy + 3) * W + cx) * 4) / Math.max(0.02, lum(((cy + 25) * W + cx) * 4))); break; }
          else if (!isC && prevCeil) break;
        }
      }
      if (ceil.length) { const a = [0, 1, 2].map((k) => ceil.reduce((s, q) => s + q[k], 0) / ceil.length); m.lubos = { rgb: a.map(Math.round), baltumas: +(Math.min(...a) / Math.max(...a)).toFixed(2), skaistis: +((0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255).toFixed(2) }; }
      if (ao.length) { ao.sort((p, q) => p - q); m.aoKampuose = +ao[Math.floor(ao.length / 2)].toFixed(3); m.aoTasku = ao.length; }
    }
  } finally { if (fig) v.scene.remove(fig); r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return { img: c.toDataURL('image/jpeg', 0.88), m };
};
const PLANTS = () => { // augalų / medžių trikampiai ir lapų kortelės
  const v = N.App.v3, p = N.App.p, byId = new Map(), cards = new Set();
  const isPlant = (cat) => /tree|conifer|bush|thuja|plant|hedge|flower|rož|krūm|medis|egl/i.test(cat || '');
  v.root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const ids = o.isInstancedMesh && o.userData.instIds ? o.userData.instIds : (() => { for (let q = o; q && q !== v.root; q = q.parent) { const pk = q.userData && q.userData.pick; if (pk && pk.kind === 'item') return [pk.id]; } return []; })();
    for (const id of new Set(ids)) { const it = p.items.find((i) => i.id === id); if (!it || !isPlant(it.cat)) continue; byId.set(id, (byId.get(id) || 0) + tris); if (mats.some((mt) => mt && (mt.alphaTest > 0 || (mt.transparent && mt.map)))) cards.add(id); }
    if (/landscape|ground|gl-|tree|veg/i.test((o.userData.stage || '') + (o.userData.part || '') + (o.name || '')) && mats.some((mt) => mt && mt.alphaTest > 0)) cards.add('scena:' + (o.name || o.uuid.slice(0, 6)));
  });
  const t = [...byId.values()];
  return { augalu: t.length, trikampiuVid: t.length ? Math.round(t.reduce((s, x) => s + x, 0) / t.length) : 0, trikampiuMax: t.length ? Math.max(...t) : 0, lapuKorteles: cards.size };
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); });
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => { const v = N.App.v3; if (v.setQuality) v.setQuality(q); }, 'high'); // fiksuotas grafikos lygis (ne „auto“ – programiniame GPU nukristų į „low“)
  // kiemas: baseinas 4 × 8 m su trinkelių aikštele į pietus nuo namo; svetainės grindys – epoksidinės
  await pg.evaluate(() => {
    const p = N.App.p, G = N.G, rooms0 = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)), bb = G.bbox(rooms0.flatMap((r) => r.pts));
    const y0 = bb.y1 + 450, x0 = bb.x0 + 100, R = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    p.rooms.push({ id: N.uid('r'), level: 0, type: 'pool', name: 'Baseinas', pts: R(x0, y0, 800, 400) });
    // trinkelės – žiedas aplink baseiną (be persidengimo)
    [[x0 - 150, y0 - 150, 1100, 150], [x0 - 150, y0 + 400, 1100, 150], [x0 - 150, y0, 150, 400], [x0 + 800, y0, 150, 400]].forEach((q, i) => p.rooms.push({ id: N.uid('r'), level: 0, type: 'patio', name: 'Trinkelės ' + (i + 1), pts: R(...q) }));
    const lv = p.rooms.find((r) => r.level === 0 && /living/.test(r.type)); if (lv) lv.floor = 'fl-epoxy-grey';
    N.App.commit(); window._kokPool = [(x0 + 400) / 100, (y0 + 200) / 100]; window._kokPoolOk = N.App.p.rooms.some((r) => r.type === 'pool');
  });
  await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1200); };
  const ORBIT = (o) => { N.App.setCamType('top'); const v = N.App.v3; v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; v._applyOrbit(); };
  const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; if (v.third) v.third.cur = v.third.dist; v._applyWalkCam(); };
  const kit = await pg.evaluate(() => { const p = N.App.p, G = N.G, its = p.items.filter((i) => i.level === 0 && /^kit-/.test(i.cat)); if (!its.length) return null; const c = [its.reduce((s, i) => s + i.x, 0) / its.length, its.reduce((s, i) => s + i.y, 0) / its.length]; const lv = p.rooms.find((r) => r.level === 0 && its.some((i) => G.inPoly([i.x, i.y], r.pts))) || p.rooms[0], m = G.centroid(lv.pts), v = N.App.v3; let q = v._collide(m[0], m[1], 0); const d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < 200) q = v._collide(c[0] + (q[0] - c[0]) / (d || 1) * 300, c[1] + (q[1] - c[1]) / (d || 1) * 300, 0); return { x: q[0], y: q[1], yaw: Math.atan2(c[1] - q[1], c[0] - q[0]) }; });
  const pool = await pg.evaluate(() => window._kokPool);
  const poolOk = await pg.evaluate(() => window._kokPoolOk); if (!poolOk) console.log('  ĮSPĖJIMAS: baseinas nepriimtas (atmestas)');
  const DAY = () => N.App.v3.setDaylight({ hour: 13, month: 6 }), EVE = () => N.App.v3.setDaylight({ hour: 20, month: 12 });
  const SHOTS = [
    ['01-lauke-diena', 'orbit', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, DAY, false],
    ['02-lauke-vakaras', 'orbit', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, EVE, false],
    ['03-kiemas-baseinas-trinkeles', 'orbit', { t: [pool[0], 0, pool[1]], th: 0.5, ph: 1.05, r: 14 }, DAY, false],
    ['04-epoksidines-grindys', 'walk', { type: 'first', li: 0, x: 120, y: 900, yaw: Math.atan2(500 - 900, 360 - 120), pitch: -0.95 }, DAY, true],
    ['05-svetaine-diena', 'walk', { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: -0.1 }, DAY, true],
    ['06-svetaine-vakaras', 'walk', { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: -0.1 }, EVE, true],
    ['07-vonia', 'walk', { type: 'third', li: 1, x: 770, y: 300, yaw: -Math.PI / 2, pitch: -0.05 }, DAY, true],
    ['08-virtuve', 'walk', { type: 'first', li: 0, x: kit ? kit.x : 300, y: kit ? kit.y : 300, yaw: kit ? kit.yaw : 0, pitch: -0.15 }, DAY, true],
  ];
  const out = { versija: sha, data: new Date().toISOString(), kadrai: {} };
  for (const [name, kind, cam, light, interior] of SHOTS) {
    if (kind === 'orbit') { await pg.evaluate(() => { if (N.App.setLevel) N.App.setLevel(0); }); await pg.evaluate(`(${ORBIT.toString()})(${JSON.stringify(cam)})`); }
    else await pg.evaluate(`(${WALK.toString()})(${JSON.stringify(cam)})`);
    await settle();
    await pg.evaluate(`(${light.toString()})()`); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(SHOT, { interior });
    fs.writeFileSync(path.join(DIR, name + '.jpg'), Buffer.from(r.img.split(',')[1], 'base64'));
    out.kadrai[name] = r.m; console.log(`  ${name}: ${JSON.stringify(r.m)}`);
  }
  out.augalai = await pg.evaluate(PLANTS);
  console.log('  augalai:', JSON.stringify(out.augalai));
  out.konsoles_klaidos = A.log.err.length;
  fs.writeFileSync(path.join(DIR, 'matai.json'), JSON.stringify(out, null, 1));
  await A.close();
  const rd = path.join(GD, 'README.md');
  if (!fs.existsSync(rd)) fs.writeFileSync(rd, '# Savininko galerija – grafikos kartelė\n\nPo kiekvieno suliejimo: `node tests/kokybe/galerija.js` (KOKYBĖ). 8 kadrai 1600 × 900, dviaukstis-180, fiksuotos kameros. Grafikos balą (riba 8 / 10) vertina kritikas; automatiniai matai – `matai.json`.\n\n| Data | Versija | Kadrai | Vienspalviai (svetainė diena) | Lubos (baltumas / skaistis) | AO kampuose | Augalo trikampiai (vid. / max) | Lapų kortelės | Grafikos balas (kritikas) |\n|---|---|---|---|---|---|---|---|---|\n');
  const sv = out.kadrai['05-svetaine-diena'] || {}, rel = path.basename(DIR);
  fs.appendFileSync(rd, `| ${day} | ${sha}${tag ? ' ' + tag : ''} | [8 kadrai](${rel}/) | ${sv.vienspalviai != null ? Math.round(sv.vienspalviai * 100) + ' %' : '–'} | ${sv.lubos ? sv.lubos.baltumas + ' / ' + sv.lubos.skaistis : '–'} | ${sv.aoKampuose != null ? sv.aoKampuose : '–'} | ${out.augalai.trikampiuVid} / ${out.augalai.trikampiuMax} | ${out.augalai.lapuKorteles} | (kritikas) |\n`);
  console.log(`galerija: ${path.relative(L.ROOT, DIR)}`);
})().catch((e) => { console.log('GALERIJA: lūžo – ' + e.message); process.exit(1); });
