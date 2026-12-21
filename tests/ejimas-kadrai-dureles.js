// ĖJIMAS 33: kadrai – atidarytos virtuvės spintos su šaldytuvu ir apatinės spintelės durelės (docs/reports/ejimas33/po-6-*.jpg).
// Paleidimas: node tests/ejimas-kadrai-dureles.js docs/reports/ejimas33
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 } });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const tid = await pg.evaluate(() => { for (const t of N.TEMPLATES) { try { const p = t.build(); if (p.items.some((it) => (N.ITEMS[it.cat] || {}).model === 'kitchenTall') && p.items.some((it) => (N.ITEMS[it.cat] || {}).model === 'kitchenLow')) return t.id; } catch (e) {} } });
  await pg.evaluate((id) => N.App.newFromTemplate(id), tid);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(5000);
  for (const model of ['kitchenTall', 'kitchenLow']) {
    await pg.evaluate((model) => {
      const v = N.App.v3, w = v.walk, it = N.App.p.items.find((q) => (N.ITEMS[q.cat] || {}).model === model);
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ly = dd.d / 2 + 70, x = it.x - ly * Math.sin(a), y = it.y + ly * Math.cos(a);
      v.walkStart(x, y, it.level || 0); w.yaw = w.body = Math.atan2(it.y - y, it.x - x); v._hold = true; N.Ejimas.quality = 'high';
      for (let i = 0; i < 25; i++) { if (i === 8) v.doorToggle(); v._walkStep(1 / 30); const f = v._figPre(1 / 30); if (f) v.scene.remove(f); }
      const bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100;
      v.cam.position.set(X - fz * 0.5 - fx * 2.0, w.fy + 1.9, Z + fx * 0.5 - fz * 2.0); v.cam.lookAt(X + fx * 0.9, w.fy + 0.9, Z + fz * 0.9); v.cam.updateMatrixWorld();
      const f = v._fig; v.scene.add(f); v.renderer.render(v.scene, v.cam); v.scene.remove(f);
    }, model);
    await pg.screenshot({ path: path.join(process.argv[2] || path.join(__dirname, '..', 'docs', 'reports', 'ejimas33'), 'po-6-' + model + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
    await pg.evaluate(() => { const v = N.App.v3; v.doorToggle(); for (let i = 0; i < 30; i++) v._walkStep(1 / 30); v._hold = false; });
  }
  await b.close(); srv.close();
})();
