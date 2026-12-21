// Kokybė / K3 (regresija po 79b4e92 – laiptų šonai tapo kliūtimi): „laiptai neužstoja durų“. Visi šablonai (29 baziniai + rodomi
// papildomi, N.TplPlus.all()) atidaromi kaip vartotojo (N.App.newFromTemplate). Kiekvienoms durims (vidaus ir lauko, vidaus pusė) iš abiejų
// pusių – laisvas ≥ 90 × 90 cm plotas ir varčios mostas (plotis × plotis), kuris nesikerta su laiptų pėdsaku (N.stairHoleParts) tame
// aukšte ir su laiptų anga iš žemesnio aukšto (N.TplPlus.doorBlock). Radęs – krenta ir išvardina šabloną, aukštą, duris ir laiptus.
// Taip pat (regresija): laiptų pėdsakas ir anga nekerta sienų, laiptų viršus – viršutinio aukšto patalpoje (N.TplPlus.stairWallHit).
// Paleidimas: node tests/p-laiptai-durys.js [--only=id1,id2]   (paskutinė eilutė „LAIPTAI IR DURYS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(d); }); }).listen(0);
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 2000) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1300, height: 850 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.doorBlock && N.TEMPLATES, null, { timeout: 90000 });
  const ids = (await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).concat(N.TplPlus.all().map((t) => t.id)))).filter((id) => !ONLY.length || ONLY.includes(id));
  const bad = [], wall = [];
  let doors = 0, withStairs = 0;
  for (const id of ids) {
    const r = await pg.evaluate((id) => {
      N.App.newFromTemplate(id);
      const p = N.App.p, B = N.TplPlus.doorBlock(p);
      const nd = p.openings.filter((o) => o.kind === 'door').length, ns = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs).length;
      const rn = (x, li) => N.TplPlus.doorSides(p, li, x).map((q) => (q ? q.name : 'lauke')).join(' / ');
      const SW = N.TplPlus.stairWallHit(p).map((q) => `${N.levelName(q.li)}: ${q.why} (${N.ITEMS[q.it.cat].name || q.it.cat})`);
      return { nd, ns, sw: [...new Set(SW)], b: [...new Set(B.map((q) => `${N.levelName(q.li)}: durys ${rn(q.x, q.li)} (${q.x.o.w} cm) – ${N.ITEMS[q.it.cat].name || q.it.cat}`))] };
    }, id);
    doors += r.nd; if (r.ns) withStairs++;
    if (r.b.length) bad.push(id + ': ' + r.b.join(' | '));
    if (r.sw.length) wall.push(id + ': ' + r.sw.join(' | '));
  }
  console.log(`Šablonų ${ids.length} (su laiptais ${withStairs}), durų ${doors}`);
  bad.forEach((l) => console.log('  UŽSTOJA ' + l.slice(0, 400)));
  wall.forEach((l) => console.log('  LAIPTAI-SIENA ' + l.slice(0, 300)));
  chk(!wall.length, `Laiptai nekerta sienų (pėdsakas ir anga, ±5 cm), viršus – patalpoje: ${ids.length - wall.length}/${ids.length} šablonų`, wall.map((l) => l.split(':')[0]).join(', '));
  chk(!bad.length, `Laiptai neužstoja durų (≥ 90 × 90 cm laisva abiejose pusėse): ${ids.length - bad.length}/${ids.length} šablonų`, bad.map((l) => l.split(':')[0]).join(', '));
  chk(!errs.length, 'Be pageerror', errs.slice(0, 3).join(' | '));
  console.log(`LAIPTAI IR DURYS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
