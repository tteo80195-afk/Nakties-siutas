/* Aplinka (L), KRITIKA Nr. 3: K18 – po šlaito namu (garaže) žemė žemiau grindų; K23 – žemoje šlaito pusėje rūsio siena atidengta (žemė iki rūsio lygio pat prie sienos);
   kiemo daiktai (EV stotelė, lietaus talpa) stovi ant žemės (apatinis taškas ≤ 2 cm). Paleidimas: node tests/aplinka-kritika3.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const proj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'aruodas', 'namai', '08-slaitas-cokolis.json'), 'utf8'));
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async (proj) => {
    const A = N.App, T = N.Terrain, out = {}; const w = (ms) => new Promise((r) => setTimeout(r, ms));
    // K18
    A.newFromTemplate('inf-2a-1r-4m-02'); await w(700); { const p = A.p, hr = T.houseRect(p), I = T.info(p); const cx = (hr.x0 + hr.x1) / 2, cy = (hr.y0 + hr.y1) / 2; out.k18 = { slope: p.site.slope, inside: T.ground(p, cx, cy), zIn: I.zIn, floor: N.levelZ(p, 0) }; }
    // K23
    A.setProject(N.normalize(proj), true); await w(700); A.applySlope('slope', { dz: proj.site.slope.dz, dir: 180 }); A.p.site.walkout = true; A.p._rev++; await w(500);
    { const p = A.p, hr = T.houseRect(p), I = T.info(p), cx = (hr.x0 + hr.x1) / 2; out.k23 = { zb: I.zb, low: I.lowSide, wall: T.ground(p, cx, hr.y1 + 3), at30: T.ground(p, cx, hr.y1 + 30), inside: T.ground(p, cx, hr.y1 - 60), floorB: N.levelZ(p, -1) }; }
    // kiemo daiktai
    A.newFromTemplate('seimos-100'); await w(600); const SK = N.SkDaiktai, T3 = window.THREE; out.hang = [];
    for (const cat of ['sk-ev', 'sk-lietaus-talpa']) { const def = N.ITEMS[cat]; (def.colors || []).forEach((c, i) => { const g = new T3.Group(); N.FURN_EXT[def.model](g, def.w / 100, def.d / 100, def.h / 100, c[0], def, { id: 'x' }); const bb = new T3.Box3().setFromObject(g); if (bb.min.y > 0.02) out.hang.push(cat + ':' + i + ' +' + Math.round(bb.min.y * 100)); }); }
    return out;
  }, proj);
  console.log(JSON.stringify(R).slice(0, 700));
  ok(R.k18.slope === 'slope' && R.k18.inside <= R.k18.floor - 20, `K18: žemė po namu ${Math.round(R.k18.inside)} cm žemiau 1 a. grindų ${Math.round(R.k18.floor)} cm`);
  ok(R.k23.zb != null && R.k23.low === 'S' && Math.abs(R.k23.wall - R.k23.at30) <= 3 && R.k23.wall <= R.k23.zb + 3, `K23: žemė prie sienos ${Math.round(R.k23.wall)} = už 30 cm ${Math.round(R.k23.at30)} (rūsio lygis ${Math.round(R.k23.zb)}), be statinės „žolės sienos“`);
  ok(R.k23.inside <= R.k23.floorB, `K23: žemė po namu ${Math.round(R.k23.inside)} ≤ rūsio grindys ${Math.round(R.k23.floorB)} (žolė nematoma pro angas)`);
  ok(!R.hang.length, 'EV stotelė ir lietaus talpa stovi ant žemės' + (R.hang.length ? ' – kabo: ' + R.hang.join(', ') : ''));
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
