// ĖJIMAS 33: E – atsisėsti prie valgomojo stalo (kėdė atsitraukia) ir ramybės animacijų kadras. Šablonas dviaukstis-180.
// Tikrinama: prie stalo – „E – atsisėsti prie stalo“; E – kėdė atitraukiama (~28 cm), originalus komplektas paslėptas, figūra sėdi
// (dubuo kėdės aukštyje); W – atsistojama, kėdė grąžinta, originalas vėl matomas. Kadrai: po-12-valgomasis.jpg, po-12-ramybe.jpg.
// Paleidimas: node tests/ejimas-valgomasis.js („EJIMAS-VALGOMASIS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sąveikos|ėjimo sluoksniai/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const tid = await pg.evaluate(() => { for (const id of ['dviaukstis-180', ...N.TEMPLATES.map((t) => t.id)]) { const t = N.TEMPLATES.find((q) => q.id === id); try { if (t && t.build().items.some((it) => (N.ITEMS[it.cat] || {}).model === 'dining')) return id; } catch (e) { /* kitas */ } } return null; });
  chk(!!tid, 'šablonas su valgomojo stalu', tid);
  await pg.evaluate((id) => N.App.newFromTemplate(id), tid);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(4000);
  const shot = async (name, cam) => {
    await pg.evaluate((cam) => { const v = N.App.v3, w = v.walk, bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100; v._hold = true;
      v.cam.position.set(X - fz * cam[0] - fx * cam[1], w.fy + cam[2], Z + fx * cam[0] - fz * cam[1]); v.cam.lookAt(X + fx * 0.3, w.fy + 0.7, Z + fz * 0.3); v.cam.updateMatrixWorld();
      const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); }, cam);
    await pg.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
    await pg.evaluate(() => { N.App.v3._hold = false; });
  };
  const r = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, p = N.App.p, dt = 1 / 30;
    const sim = (keys, sec, e) => { v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear(); keys.forEach((k) => w.keys.add(k)); for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 6) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); const f = v._figPre(dt); if (f) v.scene.remove(f); } w.keys.clear(); v._hold = false; return v.figState(); };
    const it = p.items.find((q) => (N.ITEMS[q.cat] || {}).model === 'dining');
    const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    // vieta prieš ilgąją pusę (vietinė −z): 1 m nuo stalo krašto, veidu į stalą
    for (const sg of [-1, 1]) {
      const lz = sg * (dd.d / 2 + 100), x = it.x - lz * Math.sin(a), y = it.y + lz * Math.cos(a), c = v._collide(x, y, it.level || 0);
      if (Math.hypot(c[0] - x, c[1] - y) > 3) continue;
      v.walkStart(x, y, it.level || 0); w.yaw = w.body = Math.atan2(it.y - y, it.x - x); v._ejAct = null;
      const s0 = sim([], 0.4); if (!/prie stalo/.test(s0.hint)) continue;
      const s1 = sim([], 1.0, true), ds = N.Ejimas.diningState(v), H = v.userHeight / 100, pel = +(v._fig.userData.parts.bones[0].position.y * H).toFixed(2);
      const hidden = (() => { let h = null; v.root.traverse((o) => { if (o.isInstancedMesh && o.userData.instIds) { const i = o.userData.instIds.indexOf(it.id); if (i >= 0) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); h = new THREE.Vector3().setFromMatrixScale(m).length() < 1e-6; } } }); if (h == null) { const g = v.ctx.pick.get(it.id); h = g ? !g.visible : null; } return h; })();
      return { hint: s0.hint, act: s1.act, ds, pel, hidden, it: it.id, sg };
    }
    return { none: true };
  });
  chk(!r.none && /^E – atsisėsti prie stalo/.test(r.hint), 'prie stalo – užuomina „E – atsisėsti prie stalo“', r.none ? r : r.hint);
  if (!r.none) {
    chk(r.act && r.act.kind === 'sit' && r.act.phase === 'hold' && r.pel > 0.38 && r.pel < 0.62, 'E – atsisėdama (dubuo kėdės aukštyje)', r);
    chk(r.ds && r.ds.off > 0.25 && r.hidden === true, 'kėdė atitraukta (~28 cm), originalus komplektas paslėptas', r);
    await shot('po-12-valgomasis', [1.9, 0.6, 1.5]);
    const r2 = await pg.evaluate((id) => {
      const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; w.keys.clear(); w.keys.add('KeyW');
      for (let i = 0; i < 45; i++) { v._walkStep(dt); v._tick && 0; const f = v._figPre(dt); if (f) v.scene.remove(f); }
      w.keys.clear(); v._hold = false; v._tick(); // _tick – persidengimo tvarkymas
      let shown = null; v.root.traverse((o) => { if (o.isInstancedMesh && o.userData.instIds) { const i = o.userData.instIds.indexOf(id); if (i >= 0) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); shown = new THREE.Vector3().setFromMatrixScale(m).length() > 0.5; } } });
      if (shown == null) { const g = v.ctx.pick.get(id); shown = g ? g.visible : null; }
      return { act: v.figState().act, ds: N.Ejimas.diningState(v), shown };
    }, r.it);
    chk(!r2.act && !r2.ds && r2.shown === true, 'W – atsistojama, kėdė grąžinta, originalas matomas', r2);
  }
  // ramybės animacija (pasitempia) – kadras
  await pg.evaluate(() => { const v = N.App.v3, w = v.walk, dt = 1 / 15; v._hold = true; N.Ejimas.quality = 'high'; for (let i = 0; i < Math.round(11.2 / dt); i++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); } v._hold = false; });
  const fd = await pg.evaluate(() => N.App.v3.figState().fidget);
  chk(fd === 'stretch', 'ramybėje po 10 s – pasitempia (kadras)', fd);
  await shot('po-12-ramybe', [1.6, -1.6, 1.3]);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-VALGOMASIS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
