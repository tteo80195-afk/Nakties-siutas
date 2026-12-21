#!/usr/bin/env node
/* KOKYBĖ: grafikos kadrai „prieš ir po“ – po kiekvieno suliejimo tie patys 6 kampai, kad matytųsi, ar artėjame prie GTA lygio
   (šešėliai viduje, žolės spalva, figūra su rankomis / kojomis, statybų animacija).
   Šablonas dviaukstis-180, laikas fiksuotas 2026-06-21 12:00, langas 1600 × 900, 3D – didysis langas.
   Kadrai: 1 lauke-diena (3/4 iš pietryčių), 2 vidus-svetaine (pirmu asmeniu), 3 vonia-treciu (trečiu asmeniu vonioje),
   4 laiptai-is-virsaus (2 a., žiūrint žemyn į laiptus), 5 sklypas-is-virsaus, 6 statyba (~55 % statybų eigos).
   Naudojimas: node tests/kokybe/kadrai.js [žyma]  → docs/reports/kadrai/<data>-<commit>/*.jpg ir eilutė docs/reports/kadrai/README.md.
   Ne testas (nieko netikrina) – paleidžia KOKYBĖ po kiekvieno P suliejimo. */
const L = require('./lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const KD = path.join(L.ROOT, 'docs', 'reports', 'kadrai');
const sha = (() => { try { return execSync('git rev-parse --short HEAD', { cwd: process.env.APP_ROOT ? path.dirname(process.env.APP_ROOT) : L.ROOT }).toString().trim(); } catch (e) { return 'nežinomas'; } })();
const day = new Date().toISOString().slice(0, 10);
const tag = process.argv[2] || '';
const DIR = path.join(KD, `${day}-${sha}${tag ? '-' + tag : ''}`);

const SHOT = async () => {
  const v = N.App.v3; v.dirty = true;
  for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
  const src = v.renderer.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const fig = v._figPre ? v._figPre() : null;
  try { v.renderer.render(v.scene, v.cam); c.getContext('2d').drawImage(src, 0, 0); } finally { if (fig) v.scene.remove(fig); }
  return c.toDataURL('image/jpeg', 0.85);
};
const ROOM_PT = (type) => { // laisvas taškas kambaryje (centras, nustumtas nuo sienų ir baldų)
  const p = N.App.p, G = N.G, rs = p.rooms.filter((r) => !N.isOutdoor(r) && (type.test(r.type) || type.test(r.name || ''))).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts));
  const r = rs[0] || p.rooms.find((x) => !N.isOutdoor(x)), bb = G.bbox(r.pts), v = N.App.v3;
  const clear = (q) => !p.items.some((i) => i.level === r.level && N.ITEMS[i.cat] && !N.ITEMS[i.cat].stairs && N.itemDims(i).h >= 30 && G.inPoly(q, G.itemPts(i, N.itemDims(i).w + 50, N.itemDims(i).d + 50)));
  let best = G.centroid(r.pts);
  for (let k = 0; k < 400; k++) { const q = [bb.x0 + 40 + Math.random() * (bb.w - 80), bb.y0 + 40 + Math.random() * (bb.h - 80)]; if (G.inPoly(q, r.pts) && clear(q)) { best = q; break; } }
  const c = v._collide ? v._collide(best[0], best[1], r.level) : best;
  return { q: c, li: r.level, bb, name: r.name || r.type };
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); });
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(900); };
  const save = async (n) => { const img = await pg.evaluate(SHOT); fs.writeFileSync(path.join(DIR, n + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); console.log('  ' + n); };
  // 1 lauke dieną
  await pg.evaluate(() => { N.App.setCamType('top'); const v = N.App.v3; v.fitView(); v.orbit.theta = 0.7; v.orbit.phi = 1.2; v.orbit.radius *= 0.8; v._applyOrbit(); });
  await settle(); await save('1-lauke-diena');
  // 2 vidus – svetainė pirmu asmeniu
  await pg.evaluate((src) => { const f = eval('(' + src + ')'); const r = f(/living|svetain/i); N.App.setCamType('first', r.q); const w = N.App.v3.walk; const c = [(r.bb.x0 + r.bb.x1) / 2, (r.bb.y0 + r.bb.y1) / 2]; w.yaw = Math.atan2(c[1] - r.q[1], c[0] - r.q[0]) || 0.3; w.pitch = -0.1; }, ROOM_PT.toString());
  await settle(); await pg.evaluate(() => N.App.v3._applyWalkCam()); await save('2-vidus-svetaine');
  // 3 vonia trečiu asmeniu
  await pg.evaluate((src) => { const f = eval('(' + src + ')'); const r = f(/bath|vonia/i); N.App.setLevel && N.App.setLevel(r.li); N.App.setCamType('third', r.q); const w = N.App.v3.walk; w.level = r.li; const c = [(r.bb.x0 + r.bb.x1) / 2, (r.bb.y0 + r.bb.y1) / 2]; w.yaw = Math.atan2(c[1] - r.q[1], c[0] - r.q[0]) || 0.3; w.pitch = -0.05; }, ROOM_PT.toString());
  await settle(); await pg.evaluate(() => N.App.v3._applyWalkCam()); await save('3-vonia-treciu');
  // 4 laiptai iš viršaus: 2 a., prie laiptų angos išėjimo, žiūrint žemyn
  await pg.evaluate(() => {
    const p = N.App.p, G = N.G, v = N.App.v3, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
    if (!it) return;
    const up = it.level + 1, z1 = N.levelZ(p, up) / 100, hole = (N.stairHoleOutline && N.stairHoleOutline(it)) || G.itemPts(it, N.itemDims(it).w, N.itemDims(it).d), c = G.centroid(hole);
    let pick = null;
    for (let i = 0; i < hole.length; i++) { const a = hole[i], b = hole[(i + 1) % hole.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = G.dist(m, c) || 1, n = [(c[0] - m[0]) / d, (c[1] - m[1]) / d]; const f = v._floorAt(m[0] + n[0] * 20, m[1] + n[1] * 20, up); if (f.level === up && f.y > z1 - 0.25) pick = { m, n }; }
    if (!pick) { const m = hole[0]; pick = { m, n: [(c[0] - m[0]) / (G.dist(m, c) || 1), (c[1] - m[1]) / (G.dist(m, c) || 1)] }; }
    const q = [pick.m[0] - pick.n[0] * 70, pick.m[1] - pick.n[1] * 70];
    N.App.setLevel && N.App.setLevel(up); N.App.setCamType('first', q);
    const w = v.walk; w.x = q[0]; w.y = q[1]; w.level = up; const f = v._floorAt(q[0], q[1], up); w.fy = f.y; w.tfy = f.y; w.yaw = Math.atan2(pick.n[1], pick.n[0]); w.pitch = -0.75;
  });
  await settle(); await pg.evaluate(() => N.App.v3._applyWalkCam()); await save('4-laiptai-is-virsaus');
  // 5 sklypas iš viršaus
  await pg.evaluate(() => { N.App.setLevel && N.App.setLevel(0); N.App.setCamType('top'); const v = N.App.v3, s = N.App.p.site; v.fitView(); if (s && s.w) { v.orbit.target.set((s.x + s.w / 2) / 100, 0, (s.y + s.d / 2) / 100); v.orbit.radius = Math.hypot(s.w, s.d) / 100 * 0.95; } v.orbit.theta = 0; v.orbit.phi = 0.12; v._applyOrbit(); });
  await settle(); await save('5-sklypas-is-virsaus');
  // 6 statyba ~55 %
  await pg.evaluate(() => { const A = N.App; if (A.setStep) A.setStep('build'); A.simStart(); const s = A.p.sim, tot = s.stages.reduce((a, x) => a + x.days, 0); s.day = Math.round(tot * 0.55); s.status = 'paused'; A.applyStage(); if (A.v3.setBuildAnim && N.Schedule && N.Schedule.animPlan) { try { A.v3.setBuildAnim({ plan: N.Schedule.animPlan(s), day: s.day, speed: 0 }); } catch (e) { console.warn('animPlan', e.message); } } A.setCamType('top'); const v = A.v3; v.fitView(); v.orbit.theta = 0.7; v.orbit.phi = 1.1; v._applyOrbit(); });
  await settle(); await pg.waitForTimeout(1500); await save('6-statyba');
  const errs = A.log.err.slice();
  await A.close();
  // README eilutė
  const rd = path.join(KD, 'README.md');
  if (!fs.existsSync(rd)) fs.writeFileSync(rd, '# Grafikos kadrai „prieš ir po“\n\nPo kiekvieno suliejimo: `node tests/kokybe/kadrai.js` (KOKYBĖ). Tas pats šablonas (dviaukstis-180), laikas 2026-06-21 12:00, 6 kampai. Žiūrėti: šešėliai viduje, žolės spalva, figūra (rankos / kojos), statybų animacija.\n\n| Data | Commit | Lauke | Svetainė | Vonia 3-iu | Laiptai iš viršaus | Sklypas | Statyba | Pastabos |\n|---|---|---|---|---|---|---|---|---|\n');
  const rel = path.basename(DIR), cell = (n) => `[${n.split('-')[0]}](${rel}/${n}.jpg)`;
  fs.appendFileSync(rd, `| ${day} | ${sha}${tag ? ' ' + tag : ''} | ${cell('1-lauke-diena')} | ${cell('2-vidus-svetaine')} | ${cell('3-vonia-treciu')} | ${cell('4-laiptai-is-virsaus')} | ${cell('5-sklypas-is-virsaus')} | ${cell('6-statyba')} | ${errs.length ? errs.length + ' konsolės klaidų' : ''} |\n`);
  console.log(`kadrai: ${path.relative(L.ROOT, DIR)} (${errs.length} konsolės klaidų)`);
})().catch((e) => { console.log('KADRAI: lūžo – ' + e.message); process.exit(1); });
