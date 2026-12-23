/* Augalų formų galerija (agentas L): node tools/aplinka-augalai-kadrai.js <pries|po> [APP_ROOT env]. Eilėmis pastato rūšis pagal grupę ir fotografuoja 1600×900. */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = process.env.APP_ROOT || path.join(ROOT, 'app'), OUT = path.join(ROOT, 'docs', 'reports', 'kadrai', 'aplinka');
const tag = process.argv[2] || 'po';
const SETS = {
  'gelynai': { ids: ['AUG-N001', 'AUG-N002', 'AUG-N003', 'AUG-N004', 'AUG-N005', 'AUG-N006', 'AUG-N007', 'AUG-N009', 'AUG-N010', 'AUG-N013', 'AUG-N015', 'AUG-N017'], cols: 6, gap: 130, cam: [0.5, 1.05, 7.5] },
  'zoles': { ids: ['AUG-N020', 'AUG-N021', 'AUG-N022', 'AUG-N023', 'AUG-N024', 'AUG-N025', 'AUG-N026', 'AUG-N027'], cols: 4, gap: 160, cam: [0.5, 1.05, 8] },
  'krumai': { ids: ['AUG-K01', 'AUG-K02', 'AUG-K03', 'AUG-K05', 'AUG-K10', 'AUG-V01', 'AUG-V02', 'AUG-S05', 'AUG-S09', 'AUG-S06'], cols: 5, gap: 230, cam: [0.5, 1.0, 12] },
  'vaismedziai': { ids: ['AUG-T06', 'AUG-T07'], extra: true, cols: 3, gap: 420, cam: [0.5, 1.0, 14] },
  'dekoratyviniai': { ids: ['AUG-K06', 'AUG-K09', 'AUG-K11'], extra: 'dek', cols: 5, gap: 200, cam: [0.5, 1.0, 11] },
  'medziai': { ids: ['AUG-T01'], extra: 'med', cols: 4, gap: 800, cam: [0.5, 0.95, 42] },
  'vijokliai': { ids: ['AUG-V03'], extra: 'vij', cols: 4, gap: 160, cam: [0.5, 1.05, 7] },
};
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
  const only = process.argv[3];
  for (const [name, S] of Object.entries(SETS)) {
    if (only && only !== name) continue;
    const ids = await pg.evaluate(async ([S]) => {
      N.App.v3.setQuality('high'); N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 600));
      const p = N.App.p; p.items = p.items.filter((i) => !(N.ITEMS[i.cat] || {}).outdoor);
      let ids = S.ids.slice();
      if (S.extra === true) ids = ids.concat(window.SHEET_PLANTS.filter((r) => /^Vaismedis/.test(r.group)).slice(0, 6).map((r) => r.id)).slice(0, 8);
      if (S.extra === 'med') ids = window.SHEET_PLANTS.filter((r) => /^(Lapuotis medis$|Spygliuotis medis|Spygliuotis gyvatvorei)/.test(r.group)).map((r) => r.id).filter((r, i) => [0, 2, 3, 5, 7, 11, 12, 13, 16, 19, 20, 21, 26, 27].includes(i)).slice(0, 12);
      if (S.extra === 'dek') ids = window.SHEET_PLANTS.filter((r) => /^(Dekoratyvinis|Visžalis)/.test(r.group)).map((r) => r.id);
      if (S.extra === 'vij') ids = window.SHEET_PLANTS.filter((r) => /^Vijoklis/.test(r.group)).map((r) => r.id);
      const hr = N.Terrain.houseRect(p), site = p.site || {}; const cx = site.cx != null ? site.cx : (hr.x0 + hr.x1) / 2, cy = (site.y1 != null ? site.y1 : hr.y1 + 1200) - 700;
      const rows = Math.ceil(ids.length / S.cols);
      ids.forEach((id, i) => { const c = i % S.cols, r = (i / S.cols) | 0; p.items.push({ id: N.uid('i'), level: 0, cat: id, x: cx + (c - (S.cols - 1) / 2) * S.gap, y: cy + (r - (rows - 1) / 2) * S.gap, rot: 0 }); });
      N.App.v3.setQuality('high'); N.App.v3.rebuild(p); await new Promise((r) => setTimeout(r, 900));
      window.__c = { x: cx, y: cy }; return ids.map((id) => id + ':' + (N.ITEMS[id] || {}).model);
    }, [S]);
    console.log(name, ids.join(' '));
    for (const [k, shot] of ['diena', 'vakaras', 'stambiai'].entries()) {
      const url = await pg.evaluate(async ([cam, k, night]) => {
        const v = N.App.v3, p = N.App.p; N.App.select && N.App.select(null); v.setMode('orbit'); v.cam.userData.noLod = true; v.setQuality('high');
        v.setDaylight(night ? { hour: 21.5, month: 7 } : { hour: 14, month: 6 }); v._setNight(night ? 1 : 0); v._nightMats && v._nightMats();
        const c = window.__c; v.orbit.target.set(c.x / 100, N.Terrain.ground(p, c.x, c.y) / 100 + 0.5, c.y / 100); v.orbit.radius = cam[2] * (k === 2 ? 0.45 : 1); v.orbit.phi = cam[1] + (k === 2 ? 0.2 : 0); v.orbit.theta = cam[0]; v._applyOrbit && v._applyOrbit();
        const R = v.renderer; R.setPixelRatio(1); R.setSize(1600, 900, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); v.dirty = true;
        for (let i = 0; i < 4; i++) { R.render(v.scene, v.cam); await new Promise((r) => setTimeout(r, 120)); } R.render(v.scene, v.cam); return R.domElement.toDataURL('image/jpeg', 0.9);
      }, [S.cam, k, shot === 'vakaras']);
      fs.writeFileSync(path.join(OUT, `augalai-${name}-${tag}-${shot}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  await b.close(); srv.close();
})();
