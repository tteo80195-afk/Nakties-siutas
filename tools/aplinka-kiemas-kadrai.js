/* Kiemas pagal matmenis (agentas L): node tools/aplinka-kiemas-kadrai.js <pries|po>. Pritaiko spec (m) ir fotografuoja 3D (diena/vakaras/stambiai) 1600×900. */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = process.env.APP_ROOT || path.join(ROOT, 'app'), OUT = path.join(ROOT, 'docs', 'reports', 'kadrai', 'aplinka');
const tag = process.argv[2] || 'po';
const SPEC = { street: 'S', fence: { family: 'fence-panel', h: 1.8, step: 2.5 }, gate: { at: 5, w: 4.5 }, wicket: { at: 1.5, w: 1 }, parking: { at: 7.2, setback: 0.4, w: 5, d: 6, spots: 2 }, paths: [{ name: 'Takas nuo vartų', from: 'gate', to: 'door', w: 1.2 }, { name: 'Takas nuo vartelių', from: 'wicket', to: 'door', w: 1.0 }] };
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(async ([spec, apply]) => { N.App.v3.setQuality('high'); N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 600)); N.App.p.site.street = 'S'; if (apply) { N.Core.site.yardApply(N.App.p, spec); } N.App.v3.rebuild(N.App.p); await new Promise((r) => setTimeout(r, 1000)); }, [SPEC, tag !== 'pries']);
  const cams = { diena: [0.2, 0.95, 24], vakaras: [0.35, 1.0, 20], stambiai: [0.5, 1.15, 9] };
  for (const [shot, cam] of Object.entries(cams)) {
    const url = await pg.evaluate(async ([cam, night]) => {
      const v = N.App.v3, p = N.App.p, F = N.Core.site.streetFrame(p, 'S'), c = F.at(8, 5); N.App.select && N.App.select(null); v.setMode('orbit'); v.cam.userData.noLod = true; v.setQuality('high');
      v.setDaylight(night ? { hour: 21.5, month: 7 } : { hour: 14, month: 6 }); v._setNight(night ? 1 : 0); v._nightMats && v._nightMats();
      v.orbit.target.set(c[0] / 100, 0, c[1] / 100); v.orbit.radius = cam[2]; v.orbit.phi = cam[1]; v.orbit.theta = cam[0]; v._applyOrbit && v._applyOrbit();
      const R = v.renderer; R.setPixelRatio(1); R.setSize(1600, 900, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); v.dirty = true;
      for (let i = 0; i < 4; i++) { R.render(v.scene, v.cam); await new Promise((r) => setTimeout(r, 120)); } R.render(v.scene, v.cam); return R.domElement.toDataURL('image/jpeg', 0.9);
    }, [cam, shot === 'vakaras']);
    fs.writeFileSync(path.join(OUT, `kiemas-skaiciais-${tag}-${shot}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  // 2D planas
  await pg.evaluate(() => { N.App.setTab && N.App.setTab('plan'); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, `kiemas-skaiciais-${tag}-planas.png`) });
  await b.close(); srv.close(); console.log('OK kiemas', tag);
})();
