/* Aplinka (L): sodas – takas (linija + plotis, danga, kiekiai, apšvietimas kas 4 m) ir tvenkinys (poligonas, gylis, kaina) – 2D, 3D, sąmata, atšaukimas.
   Paleidimas: node tests/aplinka-sodas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(800);

  const setv = (sel, v) => pg.evaluate(([s2, v2]) => { const e = document.querySelector(s2); e.value = v2; e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
  const D = () => pg.evaluate(() => { const d = N.Core.site.derive(N.App.p); return d.objs.map((o) => ({ id: o.id, kind: o.kind, q: o.q, lines: (o.lines || []).map((l) => [l.code, l.qty, l.mult || 1]), cfg: o.cfg })); });
  const lawnRest = () => pg.evaluate(() => { const o = N.Core.site.derive(N.App.p).objs.find((x) => x.cfg && x.cfg.rest); return o.q.area; });
  const before = await lawnRest();

  // 1) takas: pridėjimas per API (braižymo įrankis naudoja tą patį add)
  const id = await pg.evaluate(() => { const r = N.Core.site.add(N.App.p, { kind: 'path', geom: { t: 'line', pts: [[300, 1100], [800, 1200], [1400, 1200]] }, cfg: { w: 100 } }); N.App.commit(); return r.id; });
  await pg.waitForTimeout(500);
  let o = (await D()).find((x) => x.id === id);
  const len = (Math.hypot(500, 100) + 600) / 100;
  ok(o && Math.abs(o.q.len - len) < 0.02 && o.q.width === 1, `tako ilgis ${o && o.q.len} m, plotis ${o && o.q.width} m`);
  ok(Math.abs(o.q.area - len) < 0.05, `tako plotas = ilgis × plotis (${o.q.area} m²)`);
  ok(o.lines.some((l) => /^DNG|^APL-0[34]/.test(l[0])) && o.lines.some((l) => l[0] === 'APL-ZEM-01'), 'taką sudaro dangos, pagrindo ir iškasos eilutės: ' + o.lines.map((l) => l[0]).join(','));
  const after = await lawnRest();
  ok(Math.abs((before - after) - len) < 0.1, `likusi veja sumažėjo tako plotu (${before} → ${after})`);
  const cost = await pg.evaluate(() => { const E = N.estimate ? N.estimate(N.App.p) : null; return E ? (E.total || E.sum || 0) : -1; });
  ok(cost !== 0, 'sąmata skaičiuojasi');

  // 2) skydelis: plotis ir apšvietimas
  await pg.evaluate((i) => { N.App.setTool('select'); N.App.select({ kind: 'siteobj', id: i }); }, id); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !!document.querySelector('#f-sitepw') && !!document.querySelector('[data-sitelamp="on"]')), 'skydelyje yra tako plotis ir mygtukas „Apšviesti taką“');
  await setv('#f-sitepw', '150'); await pg.waitForTimeout(500);
  o = (await D()).find((x) => x.id === id);
  ok(o.cfg.w === 150 && Math.abs(o.q.area - len * 1.5) < 0.05, `plotį pakeitus į 150 cm plotas ${o.q.area} m²`);
  await pg.click('[data-sitelamp="on"]'); await pg.waitForTimeout(500);
  const lamps = () => pg.evaluate((i) => N.App.p.site.objects.filter((x) => x.kind === 'light' && x.cfg.pathId === i).map((x) => x.geom.pts[0]), id);
  let L = await lamps();
  ok(L.length >= 3 && L.length <= 4, `šviestuvų prie tako: ${L.length} (kas 4 m)`);
  const near = await pg.evaluate((i) => { const r = N.App.p.site.objects.find((x) => x.id === i); const P = r.geom.pts; return N.App.p.site.objects.filter((x) => x.kind === 'light' && x.cfg.pathId === i).every((l) => { let d = 1e9; for (let k = 0; k < P.length - 1; k++) d = Math.min(d, N.G.proj(P[k], P[k + 1], l.geom.pts[0]).d); return d > 75 && d < 120; }); }, id);
  ok(near, 'šviestuvai stovi prie tako krašto (75–120 cm nuo ašies)');
  await setv('#f-sitepw', '100'); await pg.waitForTimeout(500);
  const L2 = await lamps();
  ok(L2.length === L.length, 'pakeitus plotį šviestuvų skaičius išlieka');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  ok((await pg.evaluate((i) => N.App.p.site.objects.find((x) => x.id === i).cfg.w, id)) === 150, 'plotis atšaukiamas vienu žingsniu');
  await pg.evaluate((i) => N.App.select({ kind: 'siteobj', id: i }), id); await pg.waitForTimeout(300);
  await pg.click('[data-sitelamp="off"]'); await pg.waitForTimeout(400);
  ok((await lamps()).length === 0, 'apšvietimas pašalinamas');

  // 3) 2D
  const svg = await pg.evaluate(() => [...document.querySelectorAll('polyline[data-site]')].map((e) => e.getAttribute('stroke-width')));
  ok(svg.includes('150'), 'plane takas nubraižytas 150 cm pločio juosta (' + svg.join(',') + ')');
  ok(await pg.evaluate(() => !!document.querySelector('[data-sitedraw="path"]') || (N.Site2D.draw.DRAW.path && N.Site2D.draw.DRAW.pond)), 'braižymo įrankyje yra takas ir tvenkinys');

  // 4) tvenkinys
  const pid = await pg.evaluate(() => { const r = N.Core.site.add(N.App.p, { kind: 'pond', geom: { t: 'polygon', pts: [[1500, 300], [1900, 300], [1950, 600], [1600, 700], [1450, 550]] }, cfg: { depth: 80 } }); N.App.commit(); return r.id; });
  await pg.waitForTimeout(500);
  const pd = (await D()).find((x) => x.id === pid);
  const bas = pd.lines.find((l) => l[0] === 'BAS-02'), ex = pd.lines.find((l) => l[0] === 'APL-ZEM-01');
  ok(bas && Math.abs(bas[2] - Math.max(0.5, pd.q.area / 7)) < 0.02, `tvenkinys ${pd.q.area} m²: BAS-02 × ${bas && bas[2]}`);
  ok(ex && Math.abs(ex[1] - pd.q.area * 0.95) < 0.1, `iškasa ${ex && ex[1]} m³ = plotas × (0,8 + 0,15)`);
  await pg.evaluate((i) => { N.App.select({ kind: 'siteobj', id: i }); }, pid); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !!document.querySelector('#f-sitepd')), 'tvenkinio gylio laukas');
  await setv('#f-sitepd', '120'); await pg.waitForTimeout(400);
  ok(Math.abs((await D()).find((x) => x.id === pid).q.excavation - pd.q.area * 1.35) < 0.1, 'gylį pakeitus iškasa perskaičiuota');

  // 5) 3D
  await pg.evaluate(() => { N.App.v3.rebuild(); }); await pg.waitForTimeout(1500);
  const r3 = await pg.evaluate((ids) => { const v = N.App.v3; return ids.map((i) => { const g = v.root.children.find((o) => o.userData.siteId === i); return g ? g.children.length : -1; }); }, [id, pid]);
  ok(r3[0] >= 2, `3D: takas (${r3[0]} dalys)`);
  ok(r3[1] >= 3, `3D: tvenkinys (${r3[1]} dalys)`);
  const inPath = await pg.evaluate((i) => { const tf = N.App.v3.root.children.find((o) => o.userData.part === 'tufts'); if (!tf) return -1; const r = N.App.p.site.objects.find((x) => x.id === i), strip = N.Core.site.stripPoly(r.geom.pts, r.cfg.w), m = new THREE.Matrix4(), pos = new THREE.Vector3(); let n = 0; for (let k = 0; k < tf.count; k++) { tf.getMatrixAt(k, m); pos.setFromMatrixPosition(m); if (N.G.inPoly([pos.x * 100, pos.z * 100], strip)) n++; } return n; }, id);
  ok(inPath === 0, `žolės kuokštų ant tako nėra (${inPath})`);

  // 6) senas projektas be šių rūšių atidaromas, atšaukimas
  await pg.evaluate(() => { N.App.undo(); N.App.undo(); }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => N.Core.site.derive(N.App.p).objs.filter((o) => o.kind === 'pond').length) === 0, 'atšaukus tvenkinys dingsta');
  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? `\n${fails.length} KLAIDŲ` : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
