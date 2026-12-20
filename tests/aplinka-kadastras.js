/* Aplinka (L): sklypo riba pagal kadastro numerį (INSPIRE WFS, CC BY 4.0): numerio formatas, GeoJSON analizė, taikymas (poly, lks, geo, šiaurė, šaltinis),
   dialogas (įklijavimas), šaltinio nuoroda 2D plane, atšaukimas. Tinklo nereikia (WFS užklausa blokuojama – tikrinamas atsarginis kelias).
   Paleidimas: node tests/aplinka-kadastras.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
// sintetinis kontūras (LKS-94, EPSG:3346: [Y rytai, X šiaurė]): 30 × 20 m su nupjautu kampu
const E = 495000, Nn = 6121000;
const ring = [[E, Nn], [E + 30, Nn], [E + 30, Nn + 12], [E + 22, Nn + 20], [E, Nn + 20], [E, Nn]];
const FC = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { label: '5350/0005:0163', areavalue: 568, versionid: '2026-12-01 00:00:00.0', description: 'Use purpose: Agricultural, 610' } }] };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.route('**/inspire-geoportal.lt/**', (r) => r.abort());
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const r1 = await pg.evaluate((fc) => {
    const C = N.Cadastre, o = {};
    o.n1 = C.normalize('5350/0005:0163'); o.n2 = C.normalize(' 5350 / 0005 : 163 '); o.n3 = C.normalize('abc'); o.n4 = C.normalize('5350/0005');
    o.url = C.url('5350/0005:0163');
    o.bad1 = C.parse('ne json').ok; o.bad2 = C.parse(JSON.stringify({ type: 'FeatureCollection', features: [] })).ok;
    o.wgs = C.parse(JSON.stringify({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[24, 55], [24.1, 55], [24.1, 55.1], [24, 55]]] }, properties: {} })).msg;
    const R = C.parse(JSON.stringify(fc)); o.ok = R.ok; o.nr = R.parcels && R.parcels[0].nr; o.ring = R.parcels && R.parcels[0].ring.length;
    const T = C.toPlan(R.parcels[0]); o.area = T.area; o.geo = T.geo;
    return o;
  }, FC);
  ok(r1.n1 === '5350/0005:0163' && r1.n2 === '5350/0005:0163', 'numerio normalizavimas (tarpai, 163 → 0163)');
  ok(r1.n3 === null && r1.n4 === null, 'blogas numeris atmetamas');
  ok(/cql_filter=label%3D'5350%2F0005%3A0163'|cql_filter=label%3D%275350/.test(r1.url) || r1.url.includes('EPSG:3346'), 'WFS nuoroda (EPSG:3346, label filtras)');
  ok(!r1.bad1 && !r1.bad2, 'ne JSON ir tuščias atsakymas atmetami');
  ok(/EPSG:3346/.test(r1.wgs || ''), 'WGS84 koordinatės atmetamos su paaiškinimu');
  ok(r1.ok && r1.nr === '5350/0005:0163' && r1.ring === 5, `GeoJSON: sklypas ${r1.nr}, ${r1.ring} kampai (uždarymo taškas išmestas)`);
  ok(Math.abs(r1.area - 568) < 1, `kontūro plotas ${r1.area} m² ≈ 568`);
  ok(r1.geo && r1.geo.lat > 54 && r1.geo.lat < 56 && r1.geo.lon > 20 && r1.geo.lon < 27, `platuma/ilguma iš LKS-94: ${r1.geo && r1.geo.lat.toFixed(3)}, ${r1.geo && r1.geo.lon.toFixed(3)}`);

  // dialogas: mygtukas plano skydelyje, įklijavimas, taikymas
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.setStep && N.App.setStep('ext'); });
  await pg.waitForTimeout(600);
  await pg.evaluate(() => { N.App.sel = { kind: 'site' }; N.App.renderPanel(); });
  await pg.waitForTimeout(300);
  const btn = await pg.evaluate(() => !!document.querySelector('[data-cad]'));
  ok(btn, 'skydelyje yra „Sklypo riba pagal kadastro Nr.“');
  await pg.evaluate(() => document.querySelector('[data-cad]').click()); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !!document.getElementById('cd-nr')), 'dialogas atsidarė');
  await pg.evaluate(() => { const i = document.getElementById('cd-nr'); i.value = '5350/0005:0163'; });
  await pg.evaluate(() => document.getElementById('cd-go').click());
  await pg.waitForFunction(() => document.getElementById('cd-paste').style.display !== 'none', null, { timeout: 15000 }).catch(() => {});
  const man = await pg.evaluate(() => ({ paste: document.getElementById('cd-paste').style.display !== 'none', href: document.getElementById('cd-open').href, msg: document.getElementById('cd-r').textContent }));
  ok(man.paste && /inspire-geoportal\.lt\/geoserver\/cp\/wfs/.test(man.href), 'tiesioginis kreipimasis nepavyko → nuoroda ir įklijavimo laukas');
  await pg.evaluate((fc) => { const t = document.getElementById('cd-t'); t.value = JSON.stringify(fc); t.dispatchEvent(new Event('input', { bubbles: true })); }, FC);
  await pg.waitForTimeout(200);
  const pv = await pg.evaluate(() => ({ msg: document.getElementById('cd-r').textContent, dis: document.getElementById('cd-ok').disabled }));
  ok(!pv.dis && /5350\/0005:0163/.test(pv.msg) && /568/.test(pv.msg), 'peržiūra: ' + pv.msg.slice(0, 90));
  const before = await pg.evaluate(() => JSON.stringify((N.App.p.site || {}).poly || null));
  await pg.evaluate(() => document.getElementById('cd-ok').click()); await pg.waitForTimeout(600);
  const r2 = await pg.evaluate(() => { const p = N.App.p, s = p.site; return { n: s.poly && s.poly.length, north: s.north, geo: s.geo, lks: s.lks && s.lks.pts.length, X: s.lks && s.lks.pts[0].X, Y: s.lks && s.lks.pts[0].Y, cd: s.cadastre, area: N.siteArea(p), src: s.ntrSrc }; });
  ok(r2.n === 5 && r2.lks === 5, 'sklypo kontūras 5 kampų, LKS taškai įrašyti');
  ok(Math.abs(r2.area - 568) < 2, `sklypo plotas ${r2.area.toFixed(1)} m²`);
  ok(r2.north === 0 && r2.geo && r2.geo.lat > 54, 'šiaurė 0° (plano viršus), platuma/ilguma įrašyta');
  ok(r2.X > 6e6 && r2.Y > 4e5 && r2.cd && r2.cd.nr === '5350/0005:0163' && /CC BY 4\.0/.test(r2.cd.att), 'LKS X/Y ir šaltinio žyma (CC BY 4.0) įrašyta');
  // šaltinio nuoroda plane
  await pg.waitForFunction(() => [...document.querySelectorAll('text.sp-attr')].length > 0, null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => !![...document.querySelectorAll('text.sp-attr')].find((t) => /CC BY 4\.0/.test(t.textContent))), 'šaltinio nuoroda (CC BY 4.0) matoma 2D plane');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  ok(await pg.evaluate((b) => JSON.stringify((N.App.p.site || {}).poly || null) === b && !(N.App.p.site || {}).cadastre, before), 'atšaukimas – vienas žingsnis grąžina buvusį sklypą');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
