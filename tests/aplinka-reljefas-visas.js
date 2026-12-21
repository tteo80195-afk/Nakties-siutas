/* Aplinka (L): reljefas matomas 3D visiems šablonams (Šlaitas 20 % / Šlaitas) + tvoros, gyvatvorės ir žemos sienelės seka šlaitą.
   Paleidimas: node tests/aplinka-reljefas-visas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // 1) visi šablonai: plokščias sklypas – lygus, „Šlaitas 20 %“ ir „Šlaitas“ – 3D tinklas turi aukščių skirtumą
  const res = await pg.evaluate(async () => {
    const A = N.App, out = [];
    const rng = () => { const v = A.v3, ms = [v.ctx.terrain, v.ctx.terrainPlot].filter((m) => m && m.visible !== false); let lo = 1e9, hi = -1e9; ms.forEach((m) => { const a = m.geometry.getAttribute('position'); for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; } }); return { n: ms.length, r: hi - lo }; };
    for (const t of N.TEMPLATES) {
      A.newFromTemplate(t.id); A.v3.rebuild();
      const f = rng();
      A.applySlope('slope20'); A.commit(); A.v3.rebuild(); const s20 = rng();
      A.applySlope('slope', { dz: 250, dir: 180 }); A.commit(); A.v3.rebuild(); const s = rng();
      out.push({ id: t.id, f, s20, s });
    }
    return out;
  });
  ok(res.length >= 29, `šablonų ${res.length}`);
  const badF = res.filter((r) => !(r.f.n >= 1 && r.f.r < 0.3)), bad20 = res.filter((r) => !(r.s20.n >= 1 && r.s20.r > 3)), badS = res.filter((r) => !(r.s.n >= 1 && r.s.r > 2));
  ok(!badF.length, 'plokščias sklypas lygus 3D visiems šablonams' + (badF.length ? ' – ' + badF.map((r) => r.id + ':' + r.f.r.toFixed(2)).join(',') : ''));
  ok(!bad20.length, '„Šlaitas 20 %“ matomas 3D (aukščių skirtumas > 3 m) visiems šablonams' + (bad20.length ? ' – ' + bad20.map((r) => r.id + ':' + r.s20.r.toFixed(2)).join(',') : ''));
  ok(!badS.length, '„Šlaitas“ (dz 2,5 m) matomas 3D visiems šablonams' + (badS.length ? ' – ' + badS.map((r) => r.id + ':' + r.s.r.toFixed(2)).join(',') : ''));

  // 2) sienelė, gyvatvorė, tvora seka šlaitą: kiekvieno viršūnės aukštis virš žemės = apačia arba viršus (±3 cm)
  await pg.evaluate(() => { N.App.newFromTemplate('kompaktiskas-110'); N.App.applySlope('slope', { dz: 250, dir: 180 }); N.App.commit(); });
  const r2 = await pg.evaluate(async () => {
    const A = N.App, S = N.Core.site, p = A.p, T = N.Terrain, out = {};
    const pl = N.sitePolygon(p), xs = pl.map((q) => q[0]), ys = pl.map((q) => q[1]);
    const x0 = Math.min(...xs) + 200, ya = Math.min(...ys) + 300, yb = Math.max(...ys) - 300;
    const add = (kind, pts, cfg) => S.add(p, { kind, geom: { t: 'line', pts }, cfg });
    add('wall', [[x0, ya], [x0 + 150, yb]], { h: 60 });
    add('hedge', [[x0 + 300, ya], [x0 + 450, yb]], { h: 160 });
    add('fence', [[x0 + 600, ya], [x0 + 750, yb]], { family: 'fence-panel', h: 150, step: 250, gates: [] });
    A.commit(); A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const dev = (grp) => { let n = 0, worst = 0, lo = 1e9, hi = -1e9; grp.traverse((m) => { if (!m.isMesh || !m.userData.followsGround || m.userData.part === 'env-gate' || (m.parent && m.parent.userData && m.parent.userData.part === 'env-gate')) return; const a = m.geometry.getAttribute('position'); n += a.count; for (let i = 0; i < a.count; i++) { const g = T.ground(p, a.getX(i) * 100, a.getZ(i) * 100) / 100, d = a.getY(i) - g; if (d < lo) lo = d; if (d > hi) hi = d; } }); return { n, lo, hi }; };
    const meshes = []; A.v3.root.traverse((m) => { if (m.isMesh && m.userData.followsGround && m.userData.part !== 'env-gate' && !(m.parent && m.parent.userData && m.parent.userData.part === 'env-gate')) meshes.push(m); });
    out.meshes = meshes.length;
    const all = dev(A.v3.root);
    out.all = all; out.dz = Math.abs(T.ground(p, x0, ya) - T.ground(p, x0 + 150, yb)) / 100;
    return out;
  });
  ok(r2.dz > 0.8, `eilutės žemė kyla ${r2.dz.toFixed(2)} m`);
  ok(r2.meshes >= 3, `sienelė, gyvatvorė ir tvora – po juostą, sekančią žemę (${r2.meshes})`);
  ok(r2.all.lo > -0.16 && r2.all.hi < 1.65, `juostų viršūnės žemės atžvilgiu ${r2.all.lo.toFixed(2)}…${r2.all.hi.toFixed(2)} m (sienelė −0,1…0,6; gyvatvorė 1,6; tvora 1,5)`);
  // viršus lygiagretus žemei: dviejų tolimų taškų aukščio skirtumas ≈ žemės skirtumas
  const r3 = await pg.evaluate(() => {
    const A = N.App, p = A.p, T = N.Terrain, res = [];
    A.v3.root.traverse((m) => { if (!m.isMesh || !m.userData.followsGround || m.userData.part === 'env-gate' || (m.parent && m.parent.userData && m.parent.userData.part === 'env-gate')) return; const a = m.geometry.getAttribute('position'); let top = []; for (let i = 0; i < a.count; i++) { const g = T.ground(p, a.getX(i) * 100, a.getZ(i) * 100) / 100, d = a.getY(i) - g; if (d > 0.5) top.push([a.getX(i), a.getY(i) - g]); } if (!top.length) return; const dd = top.map((t) => t[1]); res.push(Math.max(...dd) - Math.min(...dd)); });
    return res;
  });
  ok(r3.length >= 2 && r3.every((v) => v < 0.12), 'tvoros / gyvatvorės viršus lygiagretus žemei (aukščio nuokrypis < 12 cm): ' + r3.map((v) => v.toFixed(2)).join(', '));
  ok(!errs.length, 'be konsolės klaidų' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
