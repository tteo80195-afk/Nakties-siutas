const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const roots = { '/objs/': (process.env.OBJS || path.join(__dirname, 'objs')) + '/', '/': path.join(__dirname, '..', 'app') + '/' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const k = Object.keys(roots).find((r) => u.startsWith(r));
  let p = path.join(roots[k], u.slice(k.length)); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage(); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1200);
  const dirs = fs.readdirSync((process.env.OBJS || path.join(__dirname, 'objs')));
  let ok = 0;
  for (const d of dirs) {
    const files = fs.readdirSync(path.join(__dirname, 'objs', d));
    const r = await pg.evaluate(async ([d, files]) => {
      try {
        const F = await Promise.all(files.map(async (f) => new File([await (await fetch('/objs/' + d + '/' + f)).arrayBuffer()], f)));
        const t0 = performance.now(); const R = await N.UserModels.fromFiles(F);
        const s = R.md.bb.getSize(new THREE.Vector3());
        return { d, ok: R.md.meshes.length > 0 && [s.x, s.y, s.z].every((v) => isFinite(v) && v >= 0) && s.x + s.y + s.z > 0, meshes: R.md.meshes.length, tris: R.md.tris, tex: R.md.meshes.filter((m) => m.mat && m.mat.img).length, size: [s.x, s.y, s.z].map((v) => +v.toFixed(3)), kb: Math.round(R.u8.length / 1024), ms: Math.round(performance.now() - t0), colors: R.md.meshes.map((m) => m.mat && m.mat.color.map((c) => +c.toFixed(2)).join(',')).slice(0, 3) };
      } catch (e) { return { d, ok: false, err: String(e.message || e) }; }
    }, [d, files]);
    if (r.ok) ok++;
    console.log(JSON.stringify(r));
  }
  console.log('OK', ok, '/', dirs.length);
  await b.close(); srv.close();
})();
