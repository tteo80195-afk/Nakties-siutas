/* Aplinka (L): D3-B – augalinis gruntas po namu šlaite (0,25 m): po namu iškasos tūris sumažintas augalinio sluoksnio tūriu, PAR-04 lieka.
   Paleidimas: node tests/aplinka-gruntas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const A = N.App, T = N.Terrain, out = {};
    A.newFromTemplate('seimos-100'); A.commit();
    const f = T.earthworks(A.p); out.flat = { top: f.house.topsoil, cut: f.cutAll };
    A.applySlope('slope', { dz: 250, dir: 180 }); A.commit();
    const e = T.earthworks(A.p), r = T.houseRect(A.p);
    out.slope = { top: e.house.topsoil, hc: e.house.cut, cutAll: e.cutAll, area: ((r.x1 - r.x0) * (r.y1 - r.y0)) / 1e4, T: T.TOPSOIL };
    const q = N.estimate(A.p), L = q.lines.filter((l) => l.id === 'APL-ZEM-01' && l.stage === 'prep').reduce((s, l) => s + l.qty, 0), P4 = q.lines.filter((l) => l.id === 'PAR-04').reduce((s, l) => s + l.qty, 0);
    out.est = { zem: L, par04: P4, cutAll: e.cutAll };
    return out;
  });
  ok(r.slope.T === 25, 'augalinio sluoksnio storis 25 cm (D3-B)');
  ok(r.flat.top === 0 && r.flat.cut === 0, 'lygiame sklype augalinio grunto atskaitos nėra (poveikis 0)');
  ok(r.slope.top > 0 && r.slope.top <= r.slope.area * 0.25 + 0.01, `šlaite atskaita ${r.slope.top.toFixed(1)} m³ ≤ pėdsakas ${r.slope.area.toFixed(1)} m² × 0,25 m`);
  ok(Math.abs(r.est.zem - Math.round(r.est.cutAll * 10) / 10) < 0.06 || Math.abs(r.est.zem - r.est.cutAll) < 0.1, `sąmatos APL-ZEM-01 ${r.est.zem} m³ = iškasa su atskaita ${r.est.cutAll.toFixed(1)} m³`);
  ok(r.est.par04 > 0, 'PAR-04 lieka sąmatoje (' + r.est.par04 + ' m²)');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
