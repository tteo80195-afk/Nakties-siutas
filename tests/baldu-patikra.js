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
  const r = await pg.evaluate(async () => {
    const out = [];
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id);
      const p = N.App.p;
      let iss = [], ms = 0;
      for (const L of p.levels) { const t0 = performance.now(); iss = iss.concat(N.FurnCheck.compute(p, L.idx)); ms = Math.max(ms, performance.now() - t0); }
      out.push({ id: t.id, n: p.items.length, iss: iss.map(x => x.kind + ': ' + x.msg), ms: Math.round(ms) });
    }
    return out;
  });
  for (const x of r) console.log(x.id, x.n, x.ms + 'ms', x.iss.length, '\n   ' + x.iss.slice(0, 8).join('\n   '));
  console.log(errs.filter(e=>!e.includes('GL Driver')&&!e.includes('deprecated')).join('\n'));
  await b.close(); srv.close();
})();
