#!/usr/bin/env node
/* Stiliaus paketų peržiūros (STY-06): programos 3D renderis, ne nuotraukos iš interneto.
   Projektas – „Namas pagal norus – L formos“ (N.Gen, L forma, 1 aukštas), apstatytas autopilotu; kiekvienam paketui
   pritaikomas paketas ir padaromas kadras iš svetainės (vaikščiojimo kamera, N.App.v3.snapshot).
   Rezultatas: data/styles/previews/<id>.jpg (1280×720) ir <id>-mini.jpg (320×180, kortelei), po to – node tools/styles-gen.js.
   Naudojimas: node tools/style-previews.js [id,id…] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const appRoot = path.join(root, 'app');
const outDir = path.join(root, 'data/styles/previews');
fs.mkdirSync(outDir, { recursive: true });
const only = (process.argv[2] || '').split(',').filter(Boolean);
const srv = http.createServer((q, s) => {
  let p = path.join(appRoot, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 120000 });
  await pg.waitForFunction(() => window.N && N.App && N.App.v3, null, { timeout: 120000 });
  const info = await pg.evaluate(async () => {
    const q = N.Gen.norm({});
    const v = N.Gen._variant(q, 'L', 1, N.Gen._plotOf(q));
    const p = v.p;
    N.App.setProject(p, true);
    N.furnishHouse(N.App.p, { userItems: 'keep', decor: true });
    N.App.commit();
    window.__base = N.clone(N.App.p);
    const liv = N.App.p.rooms.filter((r) => r.type === 'living' && r.level === 0).sort((a, b) => Math.abs(N.G.area(b.pts)) - Math.abs(N.G.area(a.pts)))[0];
    return { name: N.App.p.name, living: liv && liv.name };
  });
  console.log('Projektas:', info.name, '· kadras iš:', info.living);
  const ids = await pg.evaluate(() => N.StylePacks.list());
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    const shot = await pg.evaluate(async (id) => {
      const p = N.clone(window.__base);
      N.App.setProject(p, true);
      N.StylePacks.apply(N.App.p, id, { override: true });
      N.App.commit();
      const v3 = N.App.v3;
      await new Promise((r) => setTimeout(r, 400));
      v3.setProject(N.App.p);
      // svetainė: kamera kambario kampe, žiūrint į priešingą kampą
      const liv = N.App.p.rooms.filter((r) => r.type === 'living' && r.level === 0).sort((a, b) => Math.abs(N.G.area(b.pts)) - Math.abs(N.G.area(a.pts)))[0];
      const bb = N.G.bbox(liv.pts);
      v3.walkStart(bb.x0 + 70, bb.y1 - 70, 0);
      const w = v3.walk; w.yaw = -Math.PI / 4; w.pitch = -0.12; // iš pietvakarių kampo į šiaurės rytus
      v3.dirty = true;
      await new Promise((r) => setTimeout(r, 1500));
      const png = v3.snapshot(1280, 720);
      const img = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = png; });
      const jpg = (W, H, qv) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, W, H); return c.toDataURL('image/jpeg', qv).split(',')[1]; };
      return { full: jpg(1280, 720, 0.86), mini: jpg(320, 180, 0.8) };
    }, id);
    fs.writeFileSync(path.join(outDir, id + '.jpg'), Buffer.from(shot.full, 'base64'));
    fs.writeFileSync(path.join(outDir, id + '-mini.jpg'), Buffer.from(shot.mini, 'base64'));
    console.log(id, Math.round(Buffer.from(shot.full, 'base64').length / 1024) + ' KB', Math.round(Buffer.from(shot.mini, 'base64').length / 1024) + ' KB');
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
