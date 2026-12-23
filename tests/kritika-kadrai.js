#!/usr/bin/env node
/* KRITIKA: visų kambarių (po 2 kampus), fasadų, stogo ir kiemo kadrai 1600 × 900 vienam šablonui arba projekto JSON.
   Naudojimas: node tests/kritika-kadrai.js <šablonas | kelias.json> [katalogas] [vidus,laukas] [lygis=high] [valanda – saulės / vakaro valanda, pvz. 22]
   Nieko netikrina – kadrai kritikui. Numatytasis katalogas – laikinas (OS tmp), į repo dedami tik atrinkti kadrai. */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path'), os = require('os');
const [src = 'dviaukstis-180', dirA, grA = 'vidus,laukas', LV = 'high', HR = '12'] = process.argv.slice(2);
const name = path.basename(src, '.json'), DIR = dirA || path.join(os.tmpdir(), 'kritika-kadrai', name), GR = grA.split(',');
const SHOT = async () => {
  const v = N.App.v3, r = v.renderer, W = 1600, H = 900; v.dirty = true;
  for (let i = 0; i < 3; i++) await new Promise((q) => requestAnimationFrame(q));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  try { v._krR.call(v); v._krR.call(v); c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c.toDataURL('image/jpeg', 0.88);
};
const WALK = (o) => { const A = N.App, v = A.v3; if (A.level !== o.li && A.setLevel) A.setLevel(o.li); if (v.mode !== 'walk' || v.camType !== 'first') A.setCamType('first', [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; v._applyWalkCam(); };
const ORBIT = (o) => { N.App.setCamType('top'); const v = N.App.v3; v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; v._applyOrbit(); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: `2026-06-21T${HR.padStart(2, '0')}:00:00+03:00` }), pg = A.pg;
  if (/\.json$/.test(src)) { const pj = JSON.parse(fs.readFileSync(src, 'utf8')); await pg.evaluate((q) => N.App.setProject(q.project || q), pj); await pg.waitForTimeout(2500); } else await L.openTpl(pg, src);
  await pg.evaluate((q) => N.App.v3.setQuality(q), LV);
  const settle = async (ms = 250) => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(ms); };
  await settle(800);
  await pg.evaluate(() => { const v = N.App.v3; v._krR = v._renderMain; v._renderMain = () => {}; }); // tarp kadrų nepiešiam (programinis GPU lėtas)
  const save = async (n) => { if (process.argv[6]) { await pg.evaluate((h) => { const v = N.App.v3; if (Math.abs((v.daylight || {}).hour - h) > 0.05) v.setDaylight({ hour: h }); }, +HR); await settle(200); } const img = await pg.evaluate(SHOT); fs.writeFileSync(path.join(DIR, n + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  const info = await pg.evaluate(() => {
    const p = N.App.p, D = N.Core.derive(p); let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    const its = (p.items || []).map((i) => ({ x: i.x, y: i.y, l: i.level || 0, w: Math.max(i.w || 60, i.d || 60) / 2 }));
    const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const rooms = Object.values(D.rooms).map((r) => {
      const P = r.netPts; let cx = 0, cy = 0; P.forEach((q) => { X0 = Math.min(X0, q[0]); X1 = Math.max(X1, q[0]); Y0 = Math.min(Y0, q[1]); Y1 = Math.max(Y1, q[1]); cx += q[0] / P.length; cy += q[1] / P.length; });
      const c = [];
      P.forEach((q) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((s) => { const x = q[0] + s[0] * 38, y = q[1] + s[1] * 38; if (!inP(P, x, y)) return; let bad = 0; its.forEach((i) => { if (i.l === r.level) { const d = Math.hypot(i.x - x, i.y - y) - i.w; if (d < 25) bad += 25 - d; } }); c.push({ x, y, bad, d: Math.hypot(x - cx, y - cy) }); }));
      c.sort((a, b) => (a.bad - b.bad) || (b.d - a.d)); const a = c[0], b = a && c.slice().sort((m, n) => (n.bad * -3 + Math.hypot(n.x - a.x, n.y - a.y)) - (m.bad * -3 + Math.hypot(m.x - a.x, m.y - a.y)))[0];
      return { id: r.id, name: r.name, type: r.type, li: r.level, cx, cy, area: r.netArea, v: [a, b].filter(Boolean) };
    });
    return { rooms, X0, X1, Y0, Y1, n: p.levels.length };
  });
  const TF = process.env.TIPAI && new RegExp(process.env.TIPAI); // TIPAI=kitchen|bath – tik šie kambariai
  if (GR.includes('vidus')) for (const r of info.rooms) if (!TF || TF.test(r.type)) for (let k = 0; k < r.v.length; k++) {
    const q = r.v[k]; await pg.evaluate(`(${WALK})(${JSON.stringify({ li: r.li, x: q.x, y: q.y, yaw: 0, pitch: -0.12 })})`);
    // yaw – nustatom skaitydami tikrą kameros kryptį: bandome 24 kampus ir imame artimiausią centrui
    await pg.evaluate(([cx, cy]) => { const v = N.App.v3, w = v.walk, d = new THREE.Vector3(); let best = -9, by = 0; const tx = cx - w.x, ty = cy - w.y, n = Math.hypot(tx, ty) || 1; for (let i = 0; i < 48; i++) { w.yaw = i * Math.PI / 24; v._applyWalkCam(); v.cam.getWorldDirection(d); const s = (d.x * tx + d.z * ty) / n; if (s > best) { best = s; by = w.yaw; } } w.yaw = by; v._applyWalkCam(); }, [r.cx, r.cy]);
    await settle(k ? 150 : 350); await save(`v${r.li}-${String(info.rooms.indexOf(r)).padStart(2, '0')}-${r.type}-${k + 1}`);
  }
  if (GR.includes('laukas')) {
    const cx = (info.X0 + info.X1) / 200, cz = (info.Y0 + info.Y1) / 200, R = Math.max(info.X1 - info.X0, info.Y1 - info.Y0) / 100 * 1.15 + 6;
    for (const [n, th] of [['pietus', 0], ['rytai', Math.PI / 2], ['siaure', Math.PI], ['vakarai', -Math.PI / 2], ['kampas', 0.75]]) { await pg.evaluate(`(${ORBIT})(${JSON.stringify({ t: [cx, info.n * 1.4, cz], th, ph: 1.38, r: R })})`); await settle(300); await save('l-' + n); }
    for (const [n, th, ph, r] of [['stogas', 0.6, 0.62, R], ['stogas-2', 0.6 + Math.PI, 0.62, R], ['sklypas', 0, 0.15, R * 1.8], ['is-arti', 0.35, 1.45, R * 0.62]]) { await pg.evaluate(`(${ORBIT})(${JSON.stringify({ t: [cx, n === 'is-arti' ? 1.6 : info.n * 1.6, cz], th, ph, r })})`); await settle(300); await save('l-' + n); }
  }
  fs.writeFileSync(path.join(DIR, 'info.json'), JSON.stringify({ err: A.log.err, warn: A.log.warn.slice(0, 20), rooms: info.rooms.map((r) => [r.id, r.name, r.type, r.li, +r.area.toFixed(1)]) }));
  console.log(name, 'kadrai', fs.readdirSync(DIR).length, 'klaidos', A.log.err.length, DIR);
  await A.close();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
