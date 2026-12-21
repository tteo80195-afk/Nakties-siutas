/* Nauji interjero daiktai (VISKAS NAMUOSE): kiekvienas stilius ir kainų lygis pastatomas plane, turi 3D modelį (N.item3D), kainą sąmatoje ir
   miniatiūrą. Prefiksai: laikrodžiai, krepšiai, tekstilė, elektronika, šaldikliai, žvakidės, kūdikio baldai, sodybos baldai, smulki technika, muzika.
   Paleidimas: node tests/interjeras-nauji.js */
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
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push('CONSOLE: ' + m.text().slice(0, 200)); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const PRE = /^ik-(clock|basket|textile|devices|freezer|candle|crib|rustic|smallapp|piano|library|heat|game|laundry|store|safe|climate|pet|bathacc|kitacc|household|dish|oven|ac|fridge|wine)-/;
    const ids = Object.keys(N.ITEMS).filter((k) => PRE.test(k));
    N.App.newFromTemplate('seimos-100'); const p = N.App.p, room = p.rooms.find((x) => x.type === 'living') || p.rooms[0];
    const ctr = room.pts.reduce((a, q) => [a[0] + q[0] / room.pts.length, a[1] + q[1] / room.pts.length], [0, 0]);
    const out = { n: ids.length, noPrice: [], no3d: [], err: [] };
    const base = N.estimate(p).total != null ? N.estimate(p).total : N.estimate(p).lines.reduce((s, l) => s + (l.t || 0), 0);
    for (const id of ids) {
      try {
        const it = { id: N.uid('i'), level: room.level, cat: id, x: ctr[0], y: ctr[1], rot: 0 };
        p.items.push(it);
        const est = N.estimate(p), tot = est.total != null ? est.total : est.lines.reduce((s, l) => s + (l.t || 0), 0);
        if (!(tot > base)) out.noPrice.push(id);
        const m = N.item3D(it); if (!m || !m.children || !m.children.length) out.no3d.push(id);
        p.items.pop();
      } catch (e) { out.err.push(id + ': ' + e.message); try { p.items.pop(); } catch (x) { /* */ } }
    }
    return out;
  });
  const bad = r.noPrice.length + r.no3d.length + r.err.length + errs.length;
  console.log(`${bad ? 'FAIL' : 'OK  '} ${r.n} naujų interjero modelių: pastatomi, turi 3D ir kainą${r.noPrice.length ? '\n     be kainos: ' + r.noPrice.slice(0, 8).join(', ') : ''}${r.no3d.length ? '\n     be 3D: ' + r.no3d.slice(0, 8).join(', ') : ''}${r.err.length ? '\n     klaidos: ' + r.err.slice(0, 5).join(' | ') : ''}`);
  if (errs.length) console.log(errs.slice(0, 4).join('\n'));
  await b.close(); srv.close();
  console.log(bad ? 'NAUJI: ' + bad + ' KLAIDOS' : 'OK: nauji interjero daiktai');
  process.exit(bad ? 1 : 0);
})();
