const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const roots = { '/models/': (process.env.MODELS || path.join(__dirname, 'models')) + '/', '/': path.join(__dirname, '..', 'app') + '/' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const k = Object.keys(roots).find((r) => u.startsWith(r));
  let p = path.join(roots[k], u.slice(k.length)); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1200);
  const files = fs.readdirSync((process.env.MODELS || path.join(__dirname, 'models'))).filter((f) => /\.(glb|obj)$/i.test(f));
  const res = [];
  for (const f of files) {
    const r = await pg.evaluate(async (f) => {
      const t0 = performance.now();
      try {
        const buf = new Uint8Array(await (await fetch('/models/' + f)).arrayBuffer());
        const md = N.UserModels.parse ? N.UserModels.parse(buf, f) : N.UserModels.parseGLB(buf);
        const s = md.bb.getSize(new THREE.Vector3());
        const ok = md.meshes.length > 0 && [s.x, s.y, s.z].every((v) => isFinite(v) && v > 0);
        // pastatymas į sceną
        const g = new THREE.Group();
        if (N.UserModels.buildTest) N.UserModels.buildTest(g, md);
        return { f, ok, meshes: md.meshes.length, tris: md.tris, size: [s.x, s.y, s.z].map((v) => +v.toFixed(3)), ms: Math.round(performance.now() - t0), tex: md.meshes.filter((m) => m.mat && m.mat.img).length };
      } catch (e) { return { f, ok: false, err: String(e.message || e).slice(0, 140) }; }
    }, f);
    res.push(r);
  }
  const ok = res.filter((r) => r.ok).length;
  res.filter((r) => !r.ok).forEach((r) => console.log('FAIL', r.f, r.err || JSON.stringify(r)));
  console.log('OK', ok, '/', res.length);
  fs.writeFileSync(path.join(__dirname, 'umtest.json'), JSON.stringify(res, null, 1));
  await b.close(); srv.close();
})();
