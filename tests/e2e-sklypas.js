const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + '\n' + e.stack));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1500);
  let actions = 0; const log = [];
  const act = (w) => { actions++; log.push(w); };
  const scr = async (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  const t0 = Date.now();
  await pg.click('[data-act="newblank"]'); act('Naujas projektas'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const pl = N.App.plan; pl.view.s = 0.3; pl.view.x = 260; pl.view.y = 300; pl.render(); });
  await pg.click('#dock [data-tool="room"]'); act('Kambarys');
  { const a = await scr([0, 0]), c = await scr([1200, 900]); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(c[0], c[1], { steps: 6 }); await pg.mouse.up(); act('Namo kontūras 12×9 m'); }
  await pg.click('#steps li[data-step="ext"]'); act('Žingsnis: Išorė ir aplinka'); await pg.waitForTimeout(500);
  await pg.click('[data-lks="1"]'); act('Ribų taškai LKS-94'); await pg.waitForTimeout(200);
  // NTR išrašo ribų taškai su aukščiais (Nr., X, Y, Z)
  const coords = '1 6061200.00 581200.00 101.20\n2 6061240.00 581202.00 101.65\n3 6061238.00 581232.00 102.40\n4 6061198.00 581230.00 101.90';
  await pg.fill('#lks-t', coords); act('Įklijuoti koordinates');
  await pg.click('#dlg button[value="ok"]'); act('Toliau'); await pg.waitForTimeout(400);
  const dlgTxt = await pg.$eval('#dlg', (d) => d.innerText.slice(0, 300)).catch(() => '');
  await pg.click('#dlg button[value="ok"]'); act('Importuoti'); await pg.waitForTimeout(500);
  const fence = await pg.$('button:has-text("Medinė tvora")'); if (fence) { await fence.click(); act('Tvora: medinė'); }
  await pg.waitForTimeout(200);
  // įvažiavimas: nuo sklypo krašto iki namo
  const site = await pg.evaluate(() => { const P = N.sitePolygon(N.App.p); return P; });
  await pg.click('#dock [data-tool="road"]'); act('Įrankis: Įvažiavimas');
  const ys = Math.max(...site.map((q) => q[1])), xs = (Math.min(...site.map(q=>q[0])) + Math.max(...site.map(q=>q[0]))) / 2;
  for (const w of [[600, ys - 20], [600, 960]]) { const q = await scr(w); await pg.mouse.click(q[0], q[1]); act('Kelio taškas'); await pg.waitForTimeout(100); }
  await pg.keyboard.press('Enter'); act('Baigti kelią (Enter)'); await pg.waitForTimeout(300);
  await pg.evaluate(() => N.App.plan.fit());
  await pg.waitForTimeout(400);
  const st = await pg.evaluate(() => { const p = N.App.p, s = p.site; const g = N.levelGeom(p, 0);
    const P = N.sitePolygon(p), H = p.rooms.filter(r => r.level === 0 && !N.isOutdoor(r)).flatMap(r => r.pts);
    return { area_a: +(N.siteArea(p) / 100).toFixed(1), poly: (s.poly || []).length, points: (s.points || []).length, slope: s.slope, fence: s.fence || s.fenceType || null, geo: s.geo, roads: (p.roads || p.site.roads || []).length, zones: p.rooms.filter(r => N.isOutdoor(r)).map(r => r.type), houseInside: H.every(q => N.G.inPoly(q, P)) };
  });
  await pg.screenshot({ path: process.env.SHOT || '/tmp/e2e-sklypas.png' });
  console.log('dialog:', dlgTxt.replace(/\n/g, ' | '));
  console.log(JSON.stringify(st)); console.log('VEIKSMAI', actions, 'laikas', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); console.log(log.join(' | '));
  console.log(errs.filter(e=>!e.includes('GL Driver')&&!e.includes('deprecated')).join('\n'));
  await b.close(); srv.close();
})();
// Paleidimas: node tests/e2e-sklypas.js  (CED-01: sklypas ≤ 40 veiksmų)
