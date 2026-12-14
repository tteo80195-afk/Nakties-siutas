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
  const act = (what) => { actions++; log.push(what); };
  const scr = async (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  await pg.click('[data-act="newblank"]'); act('Naujas tuščias projektas');
  await pg.waitForTimeout(500);
  // fiksuojame mastelį, kad 15×10 m tilptų (vaizdo nustatymas, ne vartotojo veiksmas – vartotojas tiesiog priartintų ratuku)
  await pg.evaluate(() => { const pl = N.App.plan; pl.view.s = 0.26; pl.view.x = 215; pl.view.y = 260; pl.render(); });
  await pg.click('#dock [data-tool="room"]'); act('Įrankis: Kambarys');
  const rooms = [
    ['living', 0, 0, 600, 600], ['kitchen', 0, 600, 600, 1000], ['corridor', 600, 0, 800, 1000],
    ['bedroom', 800, 0, 1200, 500], ['kids', 800, 500, 1200, 1000], ['bath', 1200, 0, 1500, 500], ['bedroom', 1200, 500, 1500, 1000],
  ];
  for (const [t, x0, y0, x1, y1] of rooms) {
    const a = await scr([x0, y0]), b2 = await scr([x1, y1]);
    await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(b2[0], b2[1], { steps: 6 }); await pg.mouse.up(); act('Kambarys tempiant ' + t);
    await pg.waitForTimeout(120);
    const btn = await pg.$(`[data-settype="${t}"]`);
    if (btn && t !== 'living') { await btn.click(); act('Tipas ' + t); await pg.waitForTimeout(80); }
  }
  // langai išorinėse sienose
  await pg.click('#dock [data-tool="window"]'); act('Įrankis: Langas'); console.log('tool', await pg.evaluate(() => N.App.plan.tool));
  const wins = [[300, 0], [300, 1000], [0, 300], [0, 800], [1000, 0], [1000, 1000], [1500, 250], [1350, 1000]];
  for (const w of wins) { const q = await scr(w); await pg.mouse.click(q[0], q[1]); act('Langas'); await pg.waitForTimeout(80); }
  await pg.click('#dock [data-tool="door"]'); act('Įrankis: Durys');
  const doors = [[700, 1000], [600, 300], [600, 800], [800, 250], [800, 750], [1300, 500]];
  // pirmos – lauko durys koridoriaus gale (pietinė siena)
  for (const w of doors) { const q = await scr(w); await pg.mouse.click(q[0], q[1]); act('Durys'); await pg.waitForTimeout(80); }
  await pg.click('#dock [data-tool="select"]'); act('Įrankis: Žymėti');
  await pg.waitForTimeout(500);
  const st = await pg.evaluate(() => {
    const p = N.App.p, g = N.levelGeom(p, 0);
    const area = p.rooms.filter(r => r.level === 0 && !N.isOutdoor(r)).reduce((s, r) => s + N.G.absArea(r.pts), 0) / 1e4;
    return { rooms: p.rooms.map(r => r.type), walls: g.walls.length, windows: p.openings.filter(o => o.kind === 'window').length, doors: p.openings.filter(o => o.kind !== 'window').length, area, ext: p.openings.filter(o=>o.kind!=='window').map(o=>o.type) };
  });
  await pg.evaluate(() => N.App.plan.fit());
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: process.env.SHOT || '/tmp/e2e-planas.png' });
  console.log(JSON.stringify(st)); console.log('VEIKSMAI', actions); console.log(log.join(' | '));
  console.log(errs.filter(e=>!e.includes('GL Driver')&&!e.includes('deprecated')).join('\n'));
  await b.close(); srv.close();
})();
// Paleidimas: node tests/e2e-planas.js  (CED-05: 150 m² planas ≤ 60 veiksmų)
