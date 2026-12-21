// ĖJIMAS 33: kadrai kritikui / Kokybei (docs/reports/ejimas33/), „pries-“ (e2-figura.js dalys) ir „po-“ (vientisa oda, e4-ejimas-oda.js):
// stovint, iš arti, bėgimas (rankos, pasvirimas), sustojimas, lipimas laiptais su ranka ant turėklo. Paleidimas: node tests/ejimas-kadrai.js („EJIMAS-KADRAI: OK n“).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(1), null, { timeout: 30000 });
  let n = 0;
  /** keys – laikomi klavišai, frames – kadrai (1/60 s), cam – [šonas, atgal, aukštis] (m) figūros atžvilgiu. */
  const shot = async (name, place, keys, frames, cam) => {
    await pg.evaluate(([place, keys, frames, cam]) => {
      const v = N.App.v3, w = v.walk; v._hold = true; N.Ejimas.quality = 'high';
      if (place) { v.walkStart(place[0], place[1], place[2] || 0); w.yaw = w.body = place[3]; w.vx = w.vy = 0; v._figS = null; }
      w.keys.clear(); keys.forEach((k) => w.keys.add(k));
      for (let i = 0; i < frames; i++) { v._walkStep(1 / 60); v._applyWalkCam(); v._doorsTick(1 / 60); const f = v._figPre(1 / 60); if (f) v.scene.remove(f); }
      const bd = v.figState().body, x = w.x / 100, z = w.y / 100, fx = Math.cos(bd), fz = Math.sin(bd);
      v.cam.position.set(x - fz * cam[0] - fx * cam[1], w.fy + cam[2], z + fx * cam[0] - fz * cam[1]); v.cam.lookAt(x + fx * 0.1, w.fy + 0.9, z + fz * 0.1); v.cam.updateMatrixWorld();
      const f = v._fig; v.scene.add(f); v.renderer.render(v.scene, v.cam); v.scene.remove(f); // ciklas sulaikytas iki nuotraukos
    }, [place, keys, frames, cam]);
    await pg.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
    await pg.evaluate(() => { N.App.v3._hold = false; });
    n++;
  };
  const P = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, it = p.items.find((i) => i.level === 0 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs === 'straight');
    const pa = N.stairWorldPath(it), A = pa[0], B = pa[pa.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const rs = p.rooms.filter((x) => x.level === 0 && !N.isOutdoor(x)); const bb = rs.reduce((a, q) => { const k = G.bbox(q.pts); return { x0: Math.min(a.x0, k.x0), x1: Math.max(a.x1, k.x1), y1: Math.max(a.y1, k.y1) }; }, { x0: 1e9, x1: -1e9, y1: -1e9 });
    return { st: [A[0] - d[0] * 100, A[1] - d[1] * 100, 0, Math.atan2(d[1], d[0])], out: [(bb.x0 + bb.x1) / 2 - 300, bb.y1 + 400, 0, 0] };
  });
  await pg.evaluate((o) => N.App.setCamType('third', [o[0], o[1]]), P.out);
  await pg.waitForTimeout(6000); // pranešimai (toast) dingsta
  for (const [mode, pre] of [['old', 'pries-'], [true, 'po-']]) {
    await pg.evaluate((mode) => { const v = N.App.v3; N.Ejimas.skin = mode; if (v._fig) { v.scene.remove(v._fig); v._fig = null; } v._figS = null; }, mode);
    await shot(pre + '1-stovint', P.out, [], 60, [1.0, -2.8, 1.0]);
    await shot(pre + '2-arti', null, [], 2, [0.5, -1.5, 1.3]);
    await shot(pre + '3-begimas', P.out, ['KeyW', 'ShiftLeft'], 50, [3.0, 0, 1.0]);
    await shot(pre + '4-sustojimas', null, [], 9, [3.0, 0, 1.0]);
    await shot(pre + '5-laiptai-tureklas', P.st, ['KeyW'], 110, [0.4, 2.2, 1.0]);
  }
  await pg.evaluate(() => { N.Ejimas.skin = true; });
  console.log('EJIMAS-KADRAI: OK ' + n + ' (' + OUT + ')');
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
