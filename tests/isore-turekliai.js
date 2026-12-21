// X / Išorė (G3): turėklai lauke – balkono turėklai visiems stiliams (stiklas, plienas, mediena, trosai):
//  * rankena ištisinė ir lygi (stulpeliai neišlenda virš porankio, porankio galas nekybo ore – spindulys iš viršaus visur to paties aukščio);
//  * pakraščiuose po rankena yra atrama (stulpelis / stiklas);
//  * turėklo prie sienos nėra – tik atvirose kritimo pusėse;
//  * įėjimo laiptų turėklų stulpeliai baigiasi ties rankena (pasvirusi rankena).
// Naudojimas: node tests/isore-turekliai.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  for (const style of ['glass', 'steel', 'wood', 'cable']) {
    const R = await pg.evaluate(async (style) => {
      N.App.newFromTemplate('dviaukstis-180'); await new Promise((r) => setTimeout(r, 1200));
      const p = N.App.p; p.exterior = p.exterior || {}; p.exterior.railing = style; delete p.exterior.railColor;
      const add = N.Core.facade.attach.add(p, { kind: 'balcony', level: 1, side: 'S' });
      if (!add || add.error) return { err: JSON.stringify(add) };
      const a = (p.exterior.attach || [])[0];
      N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1500));
      const T = window.THREE, rc = new T.Raycaster(), meshes = []; N.App.v3.root.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
      const z0 = N.levelZ(p, a.level), A = a.a, u = a.u, n = a.n, w = a.w, d = a.d;
      const W = (s, h) => [(A[0] + u[0] * s + n[0] * h) / 100, (A[1] + u[1] * s + n[1] * h) / 100];
      const down = (s, h, dy) => { const q = W(s, h); rc.set(new T.Vector3(q[0], z0 / 100 + 1.4, q[1]), new T.Vector3(0, -1, 0)); rc.far = 3; const hit = rc.intersectObjects(meshes, false)[0]; return hit ? hit.point.y - z0 / 100 : null; };
      const side = (name, pts) => { const ys = pts.map(([s, h]) => down(s, h)); return { name, ys }; };
      const lin = (x0, h0, x1, h1, k) => Array.from({ length: k + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / k, h0 + ((h1 - h0) * i) / k]);
      const sides = [side('priekis', lin(4, d - 3, w - 4, d - 3, 60)), side('kairė', lin(3, 12, 3, d - 4, 25)), side('dešinė', lin(w - 3, 12, w - 3, d - 4, 25))];
      const wall = side('siena (≥12 cm nuo sienos – už langų apvadų)', lin(20, 12, w - 20, 12, 25));
      // horizontalus spindulys ties galais: po rankena yra atrama
      const horiz = (s, h, dir) => { const q = W(s, h), o = new T.Vector3(q[0], z0 / 100 + 0.5, q[1]); const dv = new T.Vector3(dir[0] * u[0] + dir[1] * n[0], 0, dir[0] * u[1] + dir[1] * n[1]).normalize(); rc.set(o.clone().addScaledVector(dv, -0.06), dv); rc.far = 0.12; return rc.intersectObjects(meshes, false).length > 0; };
      const ends = { fl: horiz(0.5, d - 3, [1, 0]), fr: horiz(w - 0.5, d - 3, [-1, 0]) };
      return { a: { w, d, level: a.level }, sides, wall, ends, bal: !!a };
    }, style);
    if (R.err) { chk(false, `${style}: balkonas nepridėtas ${R.err}`); continue; }
    for (const s of R.sides) {
      const ys = s.ys.filter((y) => y != null), mx = Math.max(...ys), mn = Math.min(...ys);
      chk(ys.length === s.ys.length, `${style}/${s.name}: rankena visame ilgyje (be skylių ore) – ${ys.length}/${s.ys.length}`);
      chk(mx - mn < 0.004, `${style}/${s.name}: rankena lygi, stulpeliai neišlenda (Δ ${((mx - mn) * 100).toFixed(2)} cm, aukštis ${(mx * 100).toFixed(1)} cm)`);
      chk(mn > 1.0 && mx < 1.2, `${style}/${s.name}: porankio aukštis 1,0–1,2 m`);
    }
    chk(R.wall.ys.every((y) => y != null && y < 0.03), `${style}: prie sienos turėklo nėra (tik atviros pusės)`);
    chk(R.ends.fl && R.ends.fr, `${style}: galuose po rankena yra atrama`);
  }
  // įėjimo laiptai: stulpelių viršus = rankenos linija
  const S = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 1200));
    const p = N.App.p; p.site = p.site || {}; p.site.points = [{ x: -2000, y: -2000, z: -170 }, { x: 4000, y: -2000, z: -170 }, { x: -2000, y: 4000, z: -170 }]; N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1200));
    const T = window.THREE, g = []; N.App.v3.root.traverse((o) => { if (o.userData && o.userData.stairs) g.push(o); });
    if (!g.length) return { none: true, steps: N.App.v3.stairsInfo };
    const posts = [], rails = [];
    g[0].traverse((o) => { if (!o.isMesh) return; const bb = new T.Box3().setFromObject(o), sz = bb.getSize(new T.Vector3()); if (sz.y > 0.3 && sz.x < 0.06 && sz.z < 0.06 && o.geometry.parameters && o.geometry.parameters.width === 0.04) posts.push({ top: bb.max.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2 }); else if (o.geometry.parameters && o.geometry.parameters.height === 0.04 && o.geometry.parameters.depth === 0.04) { o.updateMatrixWorld(true); const m = o.matrixWorld, L = o.geometry.parameters.width; const a = new T.Vector3(-L / 2, 0, 0).applyMatrix4(m), c = new T.Vector3(L / 2, 0, 0).applyMatrix4(m); rails.push({ a, c }); } });
    return { posts: posts.map((q) => ({ top: q.top, cx: q.cx, cz: q.cz })), rails: rails.map((r) => ({ a: [r.a.x, r.a.y, r.a.z], c: [r.c.x, r.c.y, r.c.z] })), has: !!(N.App.v3.stairsInfo && N.App.v3.stairsInfo.rail) };
  });
  if (S.none || !S.has) console.log('  ℹ šablone seimos-100 (žemė −170) įėjimo laiptų turėklų nėra – tikrinimas praleistas', JSON.stringify(S).slice(0, 80));
  else {
    let worst = 0;
    for (const q of S.posts) {
      let best = 1e9;
      for (const r of S.rails) {
        const dx = r.c[0] - r.a[0], dz = r.c[2] - r.a[2], l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue;
        const t = ((q.cx - r.a[0]) * dx + (q.cz - r.a[2]) * dz) / l2; if (t < -0.02 || t > 1.02) continue;
        const ry = r.a[1] + (r.c[1] - r.a[1]) * Math.max(0, Math.min(1, t)), px = r.a[0] + dx * t, pz = r.a[2] + dz * t;
        if (Math.hypot(q.cx - px, q.cz - pz) > 0.05) continue;
        best = Math.min(best, Math.abs(ry - q.top));
      }
      worst = Math.max(worst, best);
    }
    chk(S.posts.length >= 4 && worst < 0.05, `įėjimo laiptai: ${S.posts.length} stulpelių, viršus ≤ ${(worst * 100).toFixed(1)} cm nuo rankenos linijos`);
  }
  chk(!errs.length, 'be puslapio klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
