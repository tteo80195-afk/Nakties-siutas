// Ekskursijos kameros matomumas: kiek kadrų kamera „žiūri į sieną“ (laisva kryptis prieš akis < 80 cm), 28 šablonai, visi aukštai.
// Naudojimas: node tests/vaiksciojimo-matomumas.js [view3d.js kelias – palyginimui su sena versija]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const alt = process.argv[2] ? fs.readFileSync(process.argv[2]) : null;
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  if (alt && p.endsWith('js/view3d.js')) { s.writeHead(200, { 'Content-Type': 'text/javascript' }); return s.end(alt); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const G = N.G, out = [];
    const ids = N.TEMPLATES.map((t) => t.id);
    for (const id of ids) {
      N.App.newFromTemplate(id);
      await new Promise((r) => setTimeout(r, 60));
      const p = N.App.p, v = N.App.v3 || { p };
      const W = Object.create(N.View3D.prototype); W.p = p; W.focus = 0;
      let bad = 0, n = 0, minF = 1e9; const rates = [];
      const lv = [...new Set(p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => r.level))];
      for (const li of lv) {
        const sh = W._walkShot(30, li);
        if (!sh) continue;
        const g = N.levelGeom(p, li);
        const gaps = new Map();
        for (const at of g.openings) if (at.wall && at.o && at.o.kind !== 'window') { const hw = (at.o.w || 90) / 2; (gaps.get(at.wall) || gaps.set(at.wall, []).get(at.wall)).push([at.along - hw, at.along + hw]); }
        const free = (q, dx, dy) => {
          let best = 1e9;
          for (const w of g.walls) {
            const L = G.dist(w.a, w.b); if (L < 1) continue;
            const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const wx = w.a[0] - q[0], wy = w.a[1] - q[1];
            const t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
            if (t <= 0 || u < 0 || u > 1) continue;
            const al = u * L;
            if ((gaps.get(w) || []).some(([a, c]) => al > a && al < c)) continue;
            best = Math.min(best, t - (w.t || 10) / 2);
          }
          return best;
        };
        const F = Math.round(sh.dur * 30);
        let pa = null;
        for (let i = 0; i <= F; i++) {
          const f = sh.at(i / F);
          const q = [f.pos.x * 100, f.pos.z * 100];
          let dx = f.look.x - f.pos.x, dy = f.look.z - f.pos.z; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
          const a = Math.atan2(dy, dx); if (pa != null) { let da = Math.abs(a - pa); if (da > Math.PI) da = 2 * Math.PI - da; rates.push(da * 180 / Math.PI * 30); } pa = a;
          const d = free(q, dx, dy);
          n++; if (d < 80) bad++; minF = Math.min(minF, d);
        }
      }
      rates.sort((x, y) => x - y);
      out.push({ id, n, bad, minF: Math.round(minF), p95: Math.round(rates[Math.floor(rates.length * 0.95)] || 0), max: Math.round(rates[rates.length - 1] || 0) });
    }
    return out;
  });
  const tot = r.reduce((s, x) => s + x.n, 0), bad = r.reduce((s, x) => s + x.bad, 0);
  for (const x of r) console.log(`${x.id.padEnd(22)} kadrų ${String(x.n).padStart(5)}  į sieną ${String(x.bad).padStart(4)} (${(100 * x.bad / Math.max(1, x.n)).toFixed(1)} %)  min ${x.minF} cm  sukimas p95 ${x.p95}°/s, max ${x.max}°/s`);
  console.log(`VAIKŠČIOJIMO MATOMUMAS: ${bad}/${tot} kadrų į sieną (${(100 * bad / tot).toFixed(2)} %), sukimas max ${Math.max(...r.map((x) => x.max))}°/s`, errs.length ? 'KLAIDOS: ' + errs.join('; ') : '');
  await b.close(); srv.close();
})();
