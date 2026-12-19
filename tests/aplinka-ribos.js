/* Aplinka (L): sklypo ribų įvedimas be kadastro – kraštinės ilgiais ir kampais arba taškais (N.SiteEdit, siteplan.js).
   Paleidimas: node tests/aplinka-ribos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(700);

  const T = await pg.evaluate(() => {
    const E = N.SiteEdit, r = {};
    r.rect = E.fromEdges('30 90\n20 90\n30 90\n20');
    r.rectC = E.fromEdges('30,0  90\n20,0  90\n30,0  90\n20,0');
    r.open = E.fromEdges('30 90\n20 80\n30 90\n20');
    r.small = E.fromEdges('30 90\n20 90\n30.2 90\n20');
    r.tri = E.fromEdges('40 60\n40 60\n40');
    r.few = E.fromEdges('30 90\n20');
    r.noAng = E.fromEdges('30\n20 90\n30 90\n20');
    r.pts = E.fromPoints('0 0\n30 0\n30 20\n0 20');
    r.bow = E.fromPoints('0 0\n30 20\n30 0\n0 20');
    r.pent = E.fromEdges('25 108\n25 108\n25 108\n25 108\n25');
    return r;
  });
  ok(T.rect.ok && Math.abs(T.rect.area - 600) < 0.5 && T.rect.n === 4 && Math.abs(T.rect.per - 100) < 0.1, `30×20 m stačiakampis: ${T.rect.area} m², ${T.rect.per} m`);
  ok(T.rectC.ok && Math.abs(T.rectC.area - 600) < 0.5, 'kablelis kaip dešimtainis skyriklis („30,0“)');
  ok(!T.open.ok && /neužsidaro/.test(T.open.msg), 'neužsidarantis kontūras atmetamas: ' + T.open.msg);
  ok(T.small.ok && T.small.gap > 0.1 && T.small.gap < 0.3 && Math.abs(T.small.area - 603) < 6, `mažas neužsidarymas (${T.small.gap && T.small.gap.toFixed(2)} m) išskirstomas, plotas ${T.small.area} m²`);
  ok(T.tri.ok && Math.abs(T.tri.area - 693) < 3, `lygiakraštis trikampis 40 m: ${T.tri.area} m²`);
  ok(!T.few.ok && !T.noAng.ok, 'per mažai kraštinių / trūksta kampo – klaida');
  ok(T.pts.ok && T.pts.area === 600, 'taškai x y (m): 600 m²');
  ok(!T.bow.ok && /kertasi/.test(T.bow.msg), 'savaime besikertantis kontūras atmetamas');
  ok(T.pent.ok && Math.abs(T.pent.area - 1075) < 25, `taisyklingas penkiakampis: ${T.pent.area} m²`);

  // UI: Aplinka → Sklypas → „Įvesti ribas ilgiais ir kampais“
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(700);
  const btn = await pg.evaluate(() => !!document.querySelector('[data-sedit]'));
  ok(btn, 'sklypo skydelyje yra mygtukas „Įvesti ribas ilgiais ir kampais“');
  const a0 = await pg.evaluate(() => N.siteArea(N.App.p));
  await pg.click('[data-sedit]'); await pg.waitForTimeout(400);
  await pg.fill('#se-t', '40 90\n25 90\n40 90\n25'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /Plotas 1000/.test(document.getElementById('se-r').textContent) && !document.getElementById('se-ok').disabled), 'dialoge rodomas plotas 1000 m² ir „Taikyti“ aktyvus');
  await pg.fill('#se-t', '40 90\n25 80\n40 90\n25'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.getElementById('se-ok').disabled && /neužsidaro/.test(document.getElementById('se-r').textContent)), 'blogi duomenys – „Taikyti“ išjungtas');
  await pg.click('[data-sem="p"]'); await pg.fill('#se-t', '0 0\n40 0\n40 25\n0 25'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /Plotas 1000/.test(document.getElementById('se-r').textContent)), 'taškų režimas');
  await pg.click('#se-ok'); await pg.waitForTimeout(700);
  const r1 = await pg.evaluate(() => { const p = N.App.p, b = N.G.bbox(N.sitePolygon(p)); return { poly: N.siteIsPoly(p), area: N.siteArea(p), w: b.x1 - b.x0, d: b.y1 - b.y0, sx: p.site.w, sd: p.site.d }; });
  ok(r1.poly && Math.abs(r1.area - 1000) < 1 && Math.abs(r1.w - 4000) < 2 && Math.abs(r1.d - 2500) < 2 && r1.sx === 4000 && r1.sd === 2500, `riba pritaikyta: ${r1.area} m², ${r1.w / 100}×${r1.d / 100} m, x/y/w/d suderinti`);
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(500);
  const a1 = await pg.evaluate(() => N.siteArea(N.App.p));
  ok(Math.abs(a1 - a0) < 0.5, `atšaukus plotas grįžta (${a0.toFixed(0)} m²)`);
  ok(await pg.evaluate(() => { N.App.v3.rebuild(); return true; }), '3D perstatomas be klaidų');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
