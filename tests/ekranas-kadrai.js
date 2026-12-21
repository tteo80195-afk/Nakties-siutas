// EKRANAS: kadrai prieš / po (1440×900, 1920×1080, 390×844) – pradžia, 3D su 2D langeliu, sąmata, rezultatas (Dokumentai).
// Paleidimas: node tests/ekranas-kadrai.js pries|po   → docs/reports/kadrai/ekranas/<žymė>-<ekranas>-<vaizdas>.png
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const tag = process.argv[2] || 'po';
const outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas');
fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const only = process.argv[3] ? process.argv[3].split(',') : null;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1440, 900], [1920, 1080], [390, 844]]) {
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => console.log('PAGEERR', W, e.message));
    const shot = async (k) => { if (only && !only.includes(k)) return; await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(outDir, `${tag}-${W}x${H}-${k}.png`) }); console.log('kadras', tag, W, k); };
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(3500);
    await shot('pradzia');
    await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
    // scena pastatyta (Q: kokybe/lib.js) – ne fiksuotas laukimas
    const scene = () => pg.waitForFunction(() => N.App.p && N.App.v3 && N.App.v3.ctx && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 45000 }).catch(() => console.log('scena nepasiruošė per 45 s', W)).then(() => pg.waitForTimeout(1200));
    await scene();
    await pg.evaluate(() => { N.App.setStep('plan'); }); await pg.waitForTimeout(2500);
    await shot('3d-planas');
    await pg.evaluate(() => N.App.setStep('out')); await scene();
    await shot('3d-isore');
    if (W > 700 && (!only || only.includes('daugiau'))) { await pg.evaluate(() => document.querySelector('#ekMore').click()); await shot('daugiau'); await pg.evaluate(() => document.body.click()); }
    await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(2500);
    await shot('samata');
    await pg.evaluate(() => N.App.setStep('build')); await pg.waitForTimeout(2000);
    await shot('statyba');
    await pg.evaluate(() => N.App.setStep('docs')); await pg.waitForTimeout(2000);
    await shot('rezultatas');
    await pg.close();
  }
  await b.close(); srv.close();
})();
