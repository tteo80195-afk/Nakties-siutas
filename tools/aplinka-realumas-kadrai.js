/* Kiemo realumas (agentas L): node tools/aplinka-realumas-kadrai.js <tag> [kadras…]. Pritaiko kiemo matmenis ir fotografuoja 1600×900 detales:
   apzvalga, vakaras, stulpelis, konteineriai, nuogrinda, vartai, lietus. */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = process.env.APP_ROOT || path.join(ROOT, 'app'), OUT = path.join(ROOT, 'docs', 'reports', 'kadrai', 'aplinka');
const tag = process.argv[2] || 'po', only = process.argv.slice(3);
const SPEC = { street: 'S', fence: { family: 'fence-panel', h: 1.8, step: 2.5 }, gate: { at: 5, w: 4.5 }, wicket: { at: 1.5, w: 1 }, parking: { at: 7.8, setback: 0.4, w: 5, d: 6, spots: 2 }, paths: [{ name: 'Takas nuo vartų', from: 'gate', to: 'door', w: 1.2 }] };
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  if (process.env.TPL) await pg.evaluate((id) => { window.__TPL = id; }, process.env.TPL);
  if (process.env.LOD) await pg.evaluate(() => { window.__LOD = true; });
  const info = await pg.evaluate(async ([spec, apply]) => { N.App.v3.setQuality('high'); N.App.newFromTemplate(window.__TPL || 'seimos-100'); await new Promise((r) => setTimeout(r, 600)); if (!window.__TPL) { N.App.p.site.street = 'S'; if (apply) N.Core.site.yardApply(N.App.p, spec); } N.App.v3.rebuild(N.App.p); await new Promise((r) => setTimeout(r, 1200));
    const S = N.Core.site, p = N.App.p, fd = S.frontDetails(p) || { pillar: { at: [0, 0] }, bins: { at: [0, 0] } }, gd = S.garageDoors(p)[0], sg = S.blindSegs(p, 60), dp = N.Core.facade.downpipes(p);
    window.__T = { pillar: fd.pillar.at, bins: fd.bins.at, blind: sg.length ? sg[Math.floor(sg.length / 2)].a : null, door: (N.Terrain.entranceInfo(p) || {}).c || null, gate: p.site.gate ? [p.site.gate.x, p.site.gate.y] : [0, 0], garage: gd ? [gd.c[0] + gd.n[0] * 300, gd.c[1] + gd.n[1] * 300] : null, wicket: p.site.wicket ? [p.site.wicket.x, p.site.wicket.y] : null, rain: dp.length ? [dp[0].x, dp[0].y] : null };
    return { detail2: N.App.v3.detail2, T: window.__T }; }, [SPEC, tag !== 'pries']);
  console.log(JSON.stringify(info));
  const SHOTS = { apzvalga: ['gate', 0.25, 1.0, 22, 0], vakaras: ['gate', 0.3, 1.05, 16, 1], stulpelis: ['pillar', 0.35, 1.28, 3.2, 0], konteineriai: ['bins', 0.4, 1.15, 5, 0], nuogrinda: ['blind', 0.6, 1.2, 4.5, 0], vartai: ['gate', 0.5, 1.2, 8, 0], varteliai: ['wicket', 0.35, 1.2, 4, 0], durys: ['door', 0.2, 1.15, 5, 0], garazas: ['garage', 0.5, 1.1, 9, 0], lietus: ['rain', 2.4, 0.95, 7, 0] };
  for (const [name, [tg, th, ph, rr, night]] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const url = await pg.evaluate(async ([tg, th, ph, rr, night]) => {
      const v = N.App.v3, p = N.App.p, T = window.__T, c = T[tg]; if (!c) return null; N.App.select && N.App.select(null); v.setMode('orbit'); v.cam.userData.noLod = !window.__LOD; v.setQuality('high');
      v.setDaylight(night ? { hour: 21.5, month: 7 } : { hour: 14, month: 6 }); v._setNight(night ? 1 : 0); v._nightMats && v._nightMats();
      v.orbit.target.set(c[0] / 100, N.Terrain.ground(p, c[0], c[1]) / 100 + (tg === 'gate' ? 0.8 : 0.7), c[1] / 100); v.orbit.radius = rr; v.orbit.phi = ph; v.orbit.theta = th; v._applyOrbit && v._applyOrbit();
      const R = v.renderer; R.setPixelRatio(1); R.setSize(1600, 900, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); v.dirty = true;
      for (let i = 0; i < 4; i++) { R.render(v.scene, v.cam); await new Promise((r) => setTimeout(r, 120)); } R.render(v.scene, v.cam); return R.domElement.toDataURL('image/jpeg', 0.9);
    }, [tg, th, ph, rr, night]);
    if (url) fs.writeFileSync(path.join(OUT, `realumas-${tag}-${name}${process.env.LOD ? '-lod' : ''}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); console.log('OK realumas', tag);
})();
