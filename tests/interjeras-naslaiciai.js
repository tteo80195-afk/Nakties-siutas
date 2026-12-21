/* Našlaičiai: ištrynus kambarį jo baldai ir šviestuvai nelieka kaboti lauke (kritika 31 a); „Apstatyti visą namą" tokius daiktus išvalo.
   Paleidimas: node tests/interjeras-naslaiciai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const out = { tests: 0, fail: [] };
    const orphans = (p) => p.items.filter((it) => { const c = N.ITEMS[it.cat]; return c && !c.stairs && !c.outdoor && !p.rooms.some((r) => r.level === it.level && r.pts.length >= 3 && N.G.inPoly([it.x, it.y], r.pts)); }).length;
    const ids = ['g-1-1-3-3', 'barn-90', 'seimos-100'].filter((id) => N.TEMPLATES.concat(N.TplPlus.all()).some((t) => t.id === id));
    const all = N.TEMPLATES.concat(N.TplPlus.all()); const use = ids.length ? ids : all.slice(0, 3).map((t) => t.id);
    for (const id of use) {
      N.App.newFromTemplate(id); const p = N.App.p; out.tests++;
      const room = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && N.roomItems(p, r).length >= 3).sort((a, b) => N.roomArea(b) - N.roomArea(a))[0];
      if (!room) continue;
      const nIn = N.roomItems(p, room).length;
      // 1) kambario trynimas per programos commit – daiktai turi dingti kartu
      p.rooms = p.rooms.filter((r) => r.id !== room.id); N.App.commit();
      const o1 = orphans(N.App.p);
      if (o1) out.fail.push(id + ': po kambario ištrynimo liko ' + o1 + ' našlaičių (kambaryje buvo ' + nIn + ' baldų)');
      // 2) „Apstatyti visą namą" – išvalo ir seną likutį
      N.App.newFromTemplate(id); const q = N.App.p;
      const rm = q.rooms.find((r) => r.id === room.id); q.rooms = q.rooms.filter((r) => r.id !== room.id);
      N.furnishHouse(q, {});
      const o2 = orphans(q); if (o2) out.fail.push(id + ': furnishHouse paliko ' + o2 + ' našlaičių');
    }
    return out;
  });
  console.log(r.fail.length ? 'FAIL ' + r.fail.join('\n     ') : 'OK   ' + r.tests + ' šablonai: daiktai be kambario išvalomi');
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const bad = r.fail.length + errs.length;
  console.log(bad ? 'NASLAICIAI: ' + bad + ' KLAIDOS' : 'OK: našlaičiai');
  process.exit(bad ? 1 : 0);
})();
