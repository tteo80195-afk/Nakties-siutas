/* PRODUKTAS testų serveris: atiduoda app/ ir, kol index.html dar neprijungti pagalba-*.js / .css (→ PAGRINDINIS), įdeda juos pats. */
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const inject = (html) => {
  const list = (dir, ext) => fs.readdirSync(path.join(root, dir)).filter((f) => f.startsWith('pagalba-') && f.endsWith(ext)).sort();
  const css = list('css', '.css').filter((f) => !html.includes('css/' + f)).map((f) => `<link rel="stylesheet" href="css/${f}">`).join('');
  const js = list('js', '.js').filter((f) => !html.includes('js/' + f)).map((f) => `<script src="js/${f}"></script>`).join('');
  return html.replace('</body>', css + js + '</body>');
};
exports.serve = () => new Promise((ok) => {
  const srv = http.createServer((q, s) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (p.endsWith('/') || p === root) p = path.join(p, 'index.html');
    fs.readFile(p, (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      if (path.basename(p) === 'index.html') d = Buffer.from(inject(String(d)));
      s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
      s.end(d);
    });
  }).listen(0, () => ok({ url: 'http://localhost:' + srv.address().port + '/', close: () => srv.close() }));
});
