#!/usr/bin/env node
/* KOKYBĖ: grafikos kadrai „prieš ir po“ – po kiekvieno suliejimo tie patys 6 kampai, kad matytųsi, ar artėjame prie GTA lygio
   (šešėliai viduje, žolės spalva, figūra su rankomis / kojomis, statybų animacija).
   Šablonas dviaukstis-180, laikas fiksuotas 2026-06-21 12:00, kameros pozicijos fiksuotos (CAM), kadras visada 1600 × 900.
   „Prieš“ iš kito commit'o: git worktree add /tmp/x <commit>; APP_ROOT=/tmp/x/app node tests/kokybe/kadrai.js pries
   Kadrai: 1 lauke-diena (3/4 iš pietryčių), 2 vidus-svetaine (pirmu asmeniu), 3 vonia-treciu (trečiu asmeniu vonioje),
   4 laiptai-is-virsaus (2 a., žiūrint žemyn į laiptus), 5 sklypas-is-virsaus, 6 statyba (~55 % statybų eigos).
   Naudojimas: node tests/kokybe/kadrai.js [žyma]  → docs/reports/kadrai/<data>-<commit>/*.jpg ir eilutė docs/reports/kadrai/README.md.
   Ne testas (nieko netikrina) – paleidžia KOKYBĖ po kiekvieno P suliejimo. */
const L = require('./lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const KD = path.join(L.ROOT, 'docs', 'reports', 'kadrai');
const sha = (() => { // programos bazė: naktis-cedreo commit (kokybės šakos testų commit'ai programos nekeičia)
  const cwd = process.env.APP_ROOT ? path.dirname(process.env.APP_ROOT) : L.ROOT;
  try { return execSync('git merge-base HEAD origin/naktis-cedreo', { cwd }).toString().trim().slice(0, 7); } catch (e) { try { return execSync('git rev-parse --short HEAD', { cwd }).toString().trim(); } catch (e2) { return 'nežinomas'; } }
})();
const day = new Date().toISOString().slice(0, 10);
const VAK = process.argv.includes('--vakaras'); // vakaro kadrai: v3.setDaylight({ hour: 20, month: 12 }) po kiekvienos kameros
const tag = (process.argv.slice(2).filter((a) => !a.startsWith('--')).join('-') || '') + (VAK ? (process.argv.slice(2).some((a) => !a.startsWith('--')) ? '-' : '') + 'vakaras' : '');
const DIR = path.join(KD, `${day}-${sha}${tag ? '-' + tag : ''}`);

// Visada 1600 × 900, pikselio santykis 1 – kadrai palyginami nepriklausomai nuo sąsajos išdėstymo (2D langelio, skydelių)
const SHOT = async () => {
  const v = N.App.v3, r = v.renderer, W = 1600, H = 900; v.dirty = true;
  for (let i = 0; i < 6; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
  if (v.mode === 'walk') v._applyWalkCam();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const fig = v._figPre ? v._figPre() : null;
  try { (v._renderMain ? v._renderMain() : v.renderer.render(v.scene, v.cam)); /* tikras kadro kelias su apdorojimu (SSAO, bloom, ACES, FXAA – e3-grafika.js _post) */ c.getContext('2d').drawImage(r.domElement, 0, 0); } finally { if (fig) v.scene.remove(fig); r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c.toDataURL('image/jpeg', 0.85);
};
// Fiksuotos kameros (dviaukstis-180; plano cm, aukščiai m): vienodos visoms versijoms
const ORBIT = (o) => { N.App.setCamType('top'); const v = N.App.v3; v.orbit.target.set(o.t[0], o.t[1], o.t[2]); v.orbit.theta = o.th; v.orbit.phi = o.ph; v.orbit.radius = o.r; v._applyOrbit(); };
const WALK = (o) => { const A = N.App, v = A.v3; if (A.setLevel) A.setLevel(o.li); A.setCamType(o.type, [o.x, o.y]); const w = v.walk; w.x = o.x; w.y = o.y; w.level = o.li; w.path = null; const f = v._floorAt(o.x, o.y, o.li); w.fy = f.y; w.tfy = f.y; w.yaw = o.yaw; w.pitch = o.pitch; if (v.third) v.third.cur = v.third.dist; v._applyWalkCam(); };
const CAM = {
  lauke: { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 },
  svetaine: { type: 'first', li: 0, x: 80, y: 980, yaw: Math.atan2(507 - 980, 367 - 80), pitch: -0.1 },
  vonia: { type: 'third', li: 1, x: 770, y: 300, yaw: -Math.PI / 2, pitch: -0.05 },
  laiptai: { type: 'first', li: 1, x: 1355, y: 478, yaw: Math.PI, pitch: -0.75 },
  sklypas: { t: [9, 0, 8.25], th: 0, ph: 0.12, r: 46 },
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); });
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => { const v = N.App.v3; if (v.setQuality) v.setQuality(q); }, 'high'); // fiksuotas grafikos lygis (ne „auto“ – programiniame GPU nukristų į „low“)
  await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
  const settle = async () => { await pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(900); };
  const save = async (n) => { if (VAK) { await pg.evaluate(() => N.App.v3.setDaylight({ hour: 20, month: 12 })); await pg.waitForTimeout(900); } await pg.evaluate(() => { const v = N.App.v3; if (v.mode === 'walk') v._applyWalkCam(); }); const img = await pg.evaluate(SHOT); fs.writeFileSync(path.join(DIR, n + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); console.log('  ' + n); };
  const orbit = (o) => pg.evaluate(`(${ORBIT.toString()})(${JSON.stringify(o)})`);
  const walk = (o) => pg.evaluate(`(${WALK.toString()})(${JSON.stringify(o)})`);
  await orbit(CAM.lauke); await settle(); await save('1-lauke-diena');
  await walk(CAM.svetaine); await settle(); await save('2-vidus-svetaine');
  await walk(CAM.vonia); await settle(); await save('3-vonia-treciu');
  await walk(CAM.laiptai); await settle(); await save('4-laiptai-is-virsaus');
  await pg.evaluate(() => { if (N.App.setLevel) N.App.setLevel(0); });
  await orbit(CAM.sklypas); await settle(); await save('5-sklypas-is-virsaus');
  // 6 statyba ~55 %
  await pg.evaluate(() => { const A = N.App; if (A.setStep) A.setStep('build'); A.simStart(); const s = A.p.sim, tot = s.stages.reduce((a, x) => a + x.days, 0); s.day = Math.round(tot * 0.55); s.status = 'paused'; A.applyStage(); if (A.v3.setBuildAnim && N.Schedule && N.Schedule.animPlan) { try { A.v3.setBuildAnim({ plan: N.Schedule.animPlan(s), day: s.day, speed: 0 }); } catch (e) { console.warn('animPlan', e.message); } } });
  await orbit(CAM.lauke); await settle(); await pg.waitForTimeout(1500); await save('6-statyba');
  const errs = A.log.err.slice();
  await A.close();
  // README eilutė
  const rd = path.join(KD, 'README.md');
  if (!fs.existsSync(rd)) fs.writeFileSync(rd, '# Grafikos kadrai „prieš ir po“\n\nPo kiekvieno suliejimo: `node tests/kokybe/kadrai.js` (KOKYBĖ). Tas pats šablonas (dviaukstis-180), laikas 2026-06-21 12:00, 6 kampai. Žiūrėti: šešėliai viduje, žolės spalva, figūra (rankos / kojos), statybų animacija.\n\n| Data | Commit | Lauke | Svetainė | Vonia 3-iu | Laiptai iš viršaus | Sklypas | Statyba | Pastabos |\n|---|---|---|---|---|---|---|---|---|\n');
  const rel = path.basename(DIR), cell = (n) => `[${n.split('-')[0]}](${rel}/${n}.jpg)`;
  fs.appendFileSync(rd, `| ${day} | ${sha}${tag ? ' ' + tag : ''} | ${cell('1-lauke-diena')} | ${cell('2-vidus-svetaine')} | ${cell('3-vonia-treciu')} | ${cell('4-laiptai-is-virsaus')} | ${cell('5-sklypas-is-virsaus')} | ${cell('6-statyba')} | ${errs.length ? errs.length + ' konsolės klaidų' : ''} |\n`);
  console.log(`kadrai: ${path.relative(L.ROOT, DIR)} (${errs.length} konsolės klaidų)`);
})().catch((e) => { console.log('KADRAI: lūžo – ' + e.message); process.exit(1); });
