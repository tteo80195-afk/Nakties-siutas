// FABLE-B: bendras naršyklės testų karkasas (Aruodo namų kopijavimo spragos). Naudojimas: require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => { … }, 'PAVADINIMAS')
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
module.exports = function run(body, title) {
  const root = path.join(__dirname, '..', '..', 'app');
  const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(d); }); }).listen(0);
  let okN = 0, failN = 0;
  const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra !== undefined && (!c || process.env.FB_V) ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
  (async () => {
    const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
    const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(1500);
    const wait = (ms) => pg.waitForTimeout(ms);
    // tuščias projektas, didelis sklypas (60 × 60 m)
    const blank = () => pg.evaluate(() => { N.App.setProject(N.newProject(), true); N.App.showStart(false); Object.assign(N.App.p.site, { x: -1000, y: -1000, w: 6000, d: 6000 }); delete N.App.p.site.poly; N.App.setLevel(0); N.App.commit(); });
    try { await body({ pg, chk, wait, blank, errs }); } catch (e) { chk(false, 'testas nulūžo', e.stack || e.message); }
    chk(!errs.length, 'konsolėje 0 klaidų', errs.slice(0, 5).join(' | '));
    console.log(`${title}: ${failN ? 'KRITO' : 'OK'} ${okN}/${okN + failN}`);
    await b.close(); srv.close(); process.exit(failN ? 1 : 0);
  })();
};
