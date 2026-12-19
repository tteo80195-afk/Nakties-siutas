/* Aplinka (L): įkasta požeminio garažo nuovaža – N.Terrain.rampCut (kviečia P E3), žemė, sienutės, kiekiai, 3D, skydelis.
   Paleidimas: node tests/aplinka-nuovaza.js */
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

  const R = await pg.evaluate(() => {
    const A = N.App, p = A.p, T = N.Terrain, r = T.houseRect(p), cx = (r.x0 + r.x1) / 2, out = {};
    out.flat0 = T.isFlat(p); out.walls0 = T.retainingWalls(p).length;
    const y0 = r.y1 + 60 + 1700;
    const res = T.rampCut(p, { from: [cx, y0], dir: [0, -1], w: 300, floorZ: -300, wall: true });
    A.commit();
    out.res = { ok: res.ok, slope: res.info.slope, len: res.info.len, cut: res.info.cut, wallArea: res.info.wallArea, warn: res.info.warn, depth: res.info.depth, to: res.to };
    const g = (x, y) => Math.round(T.ground(p, x, y));
    out.start = g(cx, y0 - 5); out.mid = g(cx, y0 - 850); out.end = g(cx, r.y1 + 70); out.side = g(cx + 190, y0 - 850); out.sideIn = g(cx + 140, y0 - 850);
    out.flat1 = T.isFlat(p); out.walls1 = T.retainingWalls(p).length;
    out.houseUnder = g(cx, (r.y0 + r.y1) / 2);
    const D = N.Core.site.derive(p, { built: true }), o = D.objs.find((x) => x.id === res.id);
    out.lines = o.lines.map((l) => [l.code, l.qty]); out.q = o.q;
    A.v3.rebuild();
    let lo = 1e9; [A.v3.ctx.terrain, A.v3.ctx.terrainPlot].filter(Boolean).forEach((m) => { const a = m.geometry.getAttribute('position'); for (let i = 0; i < a.count; i++) lo = Math.min(lo, a.getY(i)); });
    out.minY = lo; out.id = res.id; out.ribbon = (() => { let n = 0; A.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.disposable && m.geometry && m.geometry.getAttribute('position') && m.geometry.getAttribute('position').count > 20) n++; }); return n; })();
    return out;
  });
  ok(R.flat0 === true && R.res.ok, 'nuovaža sukurta lygiame sklype (N.Terrain.rampCut)');
  ok(R.res.slope <= 15.01 && R.res.slope > 13, `ilgis parinktas pagal 15 % ribą: ${R.res.len} m, nuolydis ${R.res.slope} %`);
  ok(!R.res.warn, 'iki 15 % – įspėjimo nėra');
  ok(Math.abs(R.start + 45) < 6 && Math.abs(R.end + 300) < 12 && R.mid < -150 && R.mid > -200, `žemė koridoriuje: pradžia ${R.start}, vidurys ${R.mid}, galas ${R.end} cm`);
  ok(R.side > -50 && R.side < -40, `už koridoriaus (+190 cm) žemė natūrali (${R.side})`);
  ok(R.sideIn < -100, `koridoriaus viduje (+140 cm) – nuovaža (${R.sideIn})`);
  ok(R.flat1 === false, 'sklypas nebelaikomas lygiu');
  ok(R.walls1 - R.walls0 >= 2 * Math.floor(R.res.len * 100 / 40) - 8, `atsirado šoninės atraminės sienutės: +${R.walls1 - R.walls0}`);
  ok(R.res.cut > 60 && R.res.cut < 250 && R.res.wallArea > 40, `iškasa ${R.res.cut} m³, sienutės ${R.res.wallArea} m²`);
  const codes = R.lines.map((l) => l[0]);
  ok(['APL-ZEM-01', 'PAM-08', 'APL-SNT-02', 'DNG-01'].every((c) => codes.includes(c)), 'sąmata: ' + R.lines.map((l) => l[0] + '×' + l[1]).join(', '));
  ok(Math.abs(R.q.cut - R.res.cut) < 0.01 && R.q.slope === R.res.slope, 'kiekiai sutampa su N.Terrain.rampInfo');
  ok(R.minY < -2.5, `3D reljefas turi tranšėją (žemiausias taškas ${R.minY.toFixed(2)} m)`);
  ok(R.ribbon >= 2, '3D: nuovažos danga nubraižyta');

  // statesnė nuovaža – įspėjimas; šlaitai vietoj sienučių
  const S2 = await pg.evaluate(() => {
    const A = N.App, p = A.p, T = N.Terrain, S = N.Core.site, id = A.p.site.objects.find((o) => o.kind === 'ramp').id, rec = p.site.objects.find((o) => o.id === id);
    rec.cfg.z1 = -500; p._rev++; A.commit();
    const w = T.rampInfo(p, rec);
    rec.cfg.z1 = -300; rec.cfg.wall = false; p._rev++; A.commit();
    const t = T.rampInfo(p, rec), walls = T.retainingWalls(p).length;
    rec.cfg.wall = true; p._rev++; A.commit();
    const wl = T.rampInfo(p, rec);
    return { warn: w.warn, slope: w.slope, tCut: t.cut, tWall: t.wallArea, wCut: wl.cut, walls };
  });
  ok(S2.slope > 15 && /15 %/.test(S2.warn || ''), `−5,0 m gylis → nuolydis ${S2.slope} % ir įspėjimas`);
  ok(S2.tWall === 0 && S2.tCut > S2.wCut, `šlaitai vietoj sienučių: iškasa ${S2.tCut} m³ > ${S2.wCut} m³, sienučių 0`);

  // skydelis
  await pg.evaluate((id) => N.App.select({ kind: 'siteobj', id }), R.id); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!document.querySelector('#sp-rw') && !!document.querySelector('#sp-rz') && !!document.querySelector('#sp-rwall') && /nuolydis/.test(document.body.textContent)), 'skydelyje: plotis, gylis, sienutės, nuolydis');
  await pg.evaluate(() => { const el = document.querySelector('#sp-rz'); el.value = '-250'; el.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(500);
  ok(await pg.evaluate((id) => N.App.p.site.objects.find((o) => o.id === id).cfg.z1 === -250, R.id), 'gylis pakeistas per skydelį (−250 cm)');
  ok(await pg.evaluate(() => N.Site2D.svg(N.App.p, 1).includes('stroke-width="300"')), 'plane nuovaža nubraižyta 300 cm pločio juosta');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  ok(await pg.evaluate((id) => N.App.p.site.objects.find((o) => o.id === id).cfg.z1 === -300, R.id), 'atšaukimas – vienas žingsnis');

  // pašalinimas – žemė vėl lygi
  const back = await pg.evaluate((id) => { const p = N.App.p; N.Core.site.remove(p, id); p._rev++; N.App.commit(); const r = N.Terrain.houseRect(p); return { g: Math.round(N.Terrain.ground(p, (r.x0 + r.x1) / 2, r.y1 + 600)), flat: N.Terrain.isFlat(p) }; }, R.id);
  ok(back.g === -45 && back.flat, 'pašalinus nuovažą žemė vėl lygi (−45)');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
