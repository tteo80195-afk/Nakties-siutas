// ĖJIMAS 33: „gyvas namas“ – kadrai: guli lovoje, sėdi ant sofos / fotelio, vakare šviesa įjungta ir išjungta jungikliu
// (docs/reports/ejimas33/po-9-*.jpg). Paleidimas: node tests/ejimas-kadrai-namas.js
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
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(5000);
  const snap = async (name) => { await pg.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };
  /** Figūra prieš baldą (re – modelis), E, kamera iš šono. */
  const act = (re, cam) => pg.evaluate(([re, cam]) => {
    const v = N.App.v3, w = v.walk, p = N.App.p, rx = new RegExp(re);
    for (const it of p.items.filter((q) => rx.test((N.ITEMS[q.cat] || {}).model || '') && !/dining/.test((N.ITEMS[q.cat] || {}).model || ''))) {
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
      for (const sd of [1, -1]) for (const ax of [0, 1]) {
        const lx = ax ? sd * (dd.w / 2 + 70) : 0, ly = ax ? 0 : sd * (dd.d / 2 + 70), x = it.x + lx * Math.cos(a) - ly * Math.sin(a), y = it.y + lx * Math.sin(a) + ly * Math.cos(a);
        const c = v._collide(x, y, it.level || 0); if (Math.hypot(c[0] - x, c[1] - y) > 2 || !v._insideAt(x, y, it.level || 0)) continue;
        v.walkStart(x, y, it.level || 0); w.yaw = w.body = Math.atan2(it.y - y, it.x - x); v._ejAct = null; v._hold = true; N.Ejimas.quality = 'high';
        for (let i = 0; i < 12; i++) { v._walkStep(1 / 30); const f = v._figPre(1 / 30); if (f) v.scene.remove(f); }
        if (!v._ejCand || v._ejCand.kind !== 'sit') continue;
        v.doorToggle();
        for (let i = 0; i < 30; i++) { v._walkStep(1 / 30); const f = v._figPre(1 / 30); if (f) v.scene.remove(f); }
        const bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100;
        v.cam.position.set(X - fz * cam[0] + fx * cam[1], w.fy + cam[2], Z + fx * cam[0] + fz * cam[1]); v.cam.lookAt(X, w.fy + 0.5, Z); v.cam.updateMatrixWorld();
        const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f);
        return it.cat;
      }
    }
    return null;
  }, [re, cam]);
  console.log('lova', await act('^bed$', [1.8, 1.0, 1.7])); await snap('po-9-lova');
  await pg.evaluate(() => { const v = N.App.v3; v._ejAct = null; });
  console.log('sofa', await act('sofa|armchair', [1.7, 0.3, 1.5])); await snap('po-9-sofa');
  await pg.evaluate(() => { const v = N.App.v3; v._ejAct = null; });
  // vakaras: šviesa įjungta / išjungta (jungiklis kambaryje)
  for (const off of [false, true]) {
    await pg.evaluate((off) => {
      const v = N.App.v3, w = v.walk, p = N.App.p, G = N.G, r = p.rooms.filter((q) => (q.level || 0) === 0 && /living/.test(q.type))[0];
      v.setDaylight({ hour: 21, month: 12 }); v._ejLampOff = new Set();
      if (off) (v.lamps || []).filter((l) => l.level === 0 && G.inPoly([l.x * 100, l.z * 100], r.pts)).forEach((l) => v._ejLampOff.add(N.Ejimas.lampKey(l)));
      if (v._assignLamps && v.lampLights.length) { v._assignLamps(); v.lampLights.forEach((L) => { L.intensity = L.userData.tgt || 0; }); }
      const c = v._collide(...G.centroid(r.pts), 0); v.walkStart(c[0], c[1], 0); v._hold = true;
      const f0 = v._figPre(1 / 30); if (f0) v.scene.remove(f0);
      v.cam.position.set(c[0] / 100 - 2.5, w.fy + 2.2, c[1] / 100 + 2.5); v.cam.lookAt(c[0] / 100, w.fy + 0.6, c[1] / 100); v.cam.updateMatrixWorld();
      const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f);
    }, off);
    await snap(off ? 'po-9-vakaras-isjungta' : 'po-9-vakaras-ijungta');
  }
  console.log('EJIMAS-KADRAI-NAMAS: OK');
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
