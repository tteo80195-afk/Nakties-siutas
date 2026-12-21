/* Kambarių pavadinimų vieta 2D plane (N.labelSpot, autofurnish.js): stačiakampis etiketei turi būti kambario viduje ir nekirsti baldų.
   Tikrinama visuose 29 šablonuose po apstatymo (nepriklausomas patikrinimas – taškų tinklelis etiketės viduje prieš pasuktus baldų stačiakampius).
   Paleidimas: node tests/interjeras-etiketes.js */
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
  const res = await pg.evaluate(() => {
    const G = N.G, out = { rooms: 0, withSpot: 0, bigRooms: 0, bigWithSpot: 0, bad: [] };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id); N.furnishHouse(N.App.p, { userItems: 'replace', decor: true });
      const p = N.App.p;
      for (const r of p.rooms) {
        if (!N.canFurnish(r)) continue;
        const area = Math.abs(G.area(r.pts)) / 1e4, tw = 110, th = 34;
        out.rooms++; if (area >= 8) out.bigRooms++;
        const q = N.labelSpot(p, r, tw, th);
        if (!q) continue;
        out.withSpot++; if (area >= 8) out.bigWithSpot++;
        // nepriklausomas tikrinimas: taškai etiketės viduje
        const items = p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts)).filter((it) => { const d = N.ITEMS[it.cat]; return d && !d.ceiling && d.model !== 'rug' && d.model !== 'ikRug' && !(d.sym === 'thin' && N.itemDims(it).d < 8); });
        let bad = null;
        for (let i = 0; i <= 14 && !bad; i++) for (let j = 0; j <= 4 && !bad; j++) {
          const pt = [q[0] - tw / 2 + (tw * i) / 14, q[1] - th / 2 + (th * j) / 4];
          if (!G.inPoly(pt, r.pts)) { bad = 'už kambario ribų'; break; }
          for (const it of items) {
            const dm = N.itemDims(it), a = -((it.rot || 0) * Math.PI) / 180, dx = pt[0] - it.x, dy = pt[1] - it.y;
            const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
            if (Math.abs(lx) < dm.w / 2 && Math.abs(ly) < dm.d / 2) { bad = 'ant baldo ' + it.cat; break; }
          }
        }
        if (bad) out.bad.push(t.id + ' / ' + (r.name || r.type) + ': ' + bad);
      }
    }
    return out;
  });
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  ok(res.bad.length === 0, 'etiketė niekada neuždengia baldų ir neišlenda iš kambario' + (res.bad.length ? ': ' + res.bad.slice(0, 4).join('; ') : ''));
  ok(res.bigWithSpot >= res.bigRooms * 0.85, 'didelėse (≥ 8 m²) patalpose laisva vieta etiketei rasta ' + res.bigWithSpot + '/' + res.bigRooms);
  console.log('viso patalpų ' + res.rooms + ', su vieta ' + res.withSpot);
  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('FAIL: ' + fails.length); process.exit(1); }
  console.log('OK: etiketės');
})();
