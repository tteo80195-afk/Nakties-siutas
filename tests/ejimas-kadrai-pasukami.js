// ĖJIMAS 33: kadrai – figūra lipa kompaktiškais L / U laiptais su pasukamomis pakopomis (docs/reports/ejimas33/po-8-*.jpg).
// Figūra vedama ėjimo linija (N.stairWorldPath) iki pasukamų pakopų vidurio; kamera iš šono ir iš viršaus.
// Paleidimas: node tests/ejimas-kadrai-pasukami.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 } });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1200);
  let n = 0;
  for (const cat of ['stairs-l-winder', 'stairs-u-winder']) {
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
    await pg.evaluate((cat) => { N.App.p.items.filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs).forEach((i) => { i.cat = cat; }); N.App.commit(); }, cat);
    await pg.waitForTimeout(1500);
    await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(4000);
    for (const [frac, nm, side, back, up] of [[0.5, 'sonas', 2.2, 0.6, 1.2]]) {
      await pg.evaluate(([frac, side, back, up]) => {
        const v = N.App.v3, w = v.walk, p = N.App.p, it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
        const pa = N.stairWorldPath(it), segs = []; let tot = 0;
        for (let i = 0; i < pa.length - 1; i++) { const L = Math.hypot(pa[i + 1][0] - pa[i][0], pa[i + 1][1] - pa[i][1]); if (L > 1e-6) { segs.push([pa[i], pa[i + 1], L, tot]); tot += L; } }
        const at = (s) => { for (const g of segs) if (s <= g[3] + g[2]) { const k = (s - g[3]) / g[2]; return [g[0][0] + (g[1][0] - g[0][0]) * k, g[0][1] + (g[1][1] - g[0][1]) * k, Math.atan2(g[1][1] - g[0][1], g[1][0] - g[0][0])]; } return null; };
        v._hold = true; N.Ejimas.quality = 'high';
        let q = at(0); v.walkStart(q[0], q[1], it.level); w.fy = v._floorAt(q[0], q[1], it.level).y; v._figS = null;
        const dt = 1 / 30;
        for (let s = 0; s <= tot * frac; s += 140 * dt) { q = at(s); w.vx = Math.cos(q[2]) * 140; w.vy = Math.sin(q[2]) * 140; w.x = q[0]; w.y = q[1]; const fl = v._floorAt(q[0], q[1], w.level); w.level = fl.level; w.fy += (fl.y - w.fy) * Math.min(1, dt * 12); w.body = w.yaw = q[2]; const f = v._figPre(dt); if (f) v.scene.remove(f); }
        const bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100;
        v.cam.position.set(X - fz * side - fx * back, w.fy + up, Z + fx * side - fz * back); v.cam.lookAt(X, w.fy + 0.5, Z); v.cam.updateMatrixWorld();
        const f = v._figPre(dt); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f);
      }, [frac, side, back, up]);
      await pg.screenshot({ path: path.join(OUT, 'po-8-' + cat + '-' + nm + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
      await pg.evaluate(() => { const v = N.App.v3; v._hold = false; N.Ejimas.quality = null; });
      n++;
    }
  }
  console.log('EJIMAS-KADRAI-PASUKAMI: OK ' + n);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
