const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || require('path').join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('response', (r) => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(2500);
  console.log(await pg.evaluate(() => ({ plan: !!(N.App && N.App.plan), tpl: document.querySelectorAll('[data-tpl]').length, start: !document.getElementById('start').hidden })));
  console.log(errs);
  await b.close(); srv.close();
})();
