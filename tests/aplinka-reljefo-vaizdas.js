/* Aplinka (L): reljefo matomumas 3D – aukščio spalvos ir horizontalės (įjungiamos), ryškesnis lengvas šlaitas (normalių sustiprinimas),
   kamera arčiau namo iš šono pasirinkus reljefą, „+X € žemės darbai“ prie reljefo pasirinkimo.
   Paleidimas: node tests/aplinka-reljefo-vaizdas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(700);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(600);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Reljefas'); b && b.click(); }); await pg.waitForTimeout(500);

  // lygus sklypas: bloko nėra
  ok(await pg.evaluate(() => !document.querySelector('#f-hviz')), 'lygiame sklype aukščio spalvų jungiklio nėra');
  const cam0 = await pg.evaluate(() => { const o = N.App.v3.orbit; return { r: o.radius, th: o.theta, ph: o.phi }; });

  // pasirenkame „Šlaitas“ (1,5 m): kamera, kainos eilutė, toast
  await pg.evaluate(() => { const b = document.querySelector('[data-sslope="slope"]'); b && b.click(); }); await pg.waitForTimeout(1200);
  const A = await pg.evaluate(() => {
    const A = N.App, p = A.p, o = A.v3.orbit, T = N.Terrain;
    const r = T.houseRect(p), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, k = 500;
    const gx = (T.ground(p, cx + k, cy) - T.ground(p, cx - k, cy)) / (2 * k), gy = (T.ground(p, cx, cy + k) - T.ground(p, cx, cy - k)) / (2 * k);
    const cam = { x: Math.sin(o.theta), z: Math.cos(o.theta) };
    return { slope: p.site.slope, dz: p.site.relief && p.site.relief.dz, r: o.radius, ph: o.phi, dot: Math.abs((cam.x * gx + cam.z * gy) / Math.hypot(gx, gy)), delta: T.reliefDelta(p), cost: !!document.querySelector('.rl-cost'), costTxt: (document.querySelector('.rl-cost') || {}).textContent || '', toast: (document.getElementById('toast') || {}).textContent || '', hviz: !!document.querySelector('#f-hviz') };
  });
  ok(A.slope === 'slope' && A.dz === 150, `pasirinktas „Šlaitas“ ${A.dz} cm`);
  ok(A.delta > 0, `reljefo kainos pokytis ${A.delta} € (palyginti su lygiu sklypu)`);
  ok(A.cost && /\+/.test(A.costTxt) && /žemės darbai/.test(A.costTxt), 'reljefo skydelyje eilutė: ' + A.costTxt.slice(0, 60));
  ok(/žemės darbai/.test(A.toast), 'pranešimas: ' + A.toast.slice(0, 70));
  ok(A.dot < 0.2 && A.ph >= 1.0 && A.ph < 1.4, `kamera iš šono (statmenai nuolydžiui, |cos| ${A.dot.toFixed(2)}), ${A.r.toFixed(1)} m nuo namo, žemai (φ ${A.ph})`);
  ok(A.hviz, 'yra jungiklis „aukščio spalvos ir horizontalės“');

  // lengvo šlaito normalės sustiprintos
  const N0 = await pg.evaluate(() => { const m = N.App.v3.ctx.terrainPlot || N.App.v3.ctx.terrain; const nn = m.geometry.getAttribute('normal'); let mx = 0; for (let i = 0; i < nn.count; i++) mx = Math.max(mx, Math.hypot(nn.getX(i), nn.getZ(i))); return { exag: !!m.geometry.userData.nExag, maxTilt: mx }; });
  ok(N0.exag && N0.maxTilt > 0.12, `apšvietimo normalės sustiprintos (didžiausias pasvirimas ${N0.maxTilt.toFixed(2)})`);

  // aukščio spalvos ir horizontalės
  const off = await pg.evaluate(() => ({ seg: N.App.v3.contourSegs, lines: N.App.v3.root.children.filter((o) => o.userData && o.userData.part === 'contours').length }));
  ok(!off.seg && !off.lines, 'be jungiklio horizontalių 3D nėra');
  const col0 = await pg.evaluate(() => { const a = (N.App.v3.ctx.terrainPlot || N.App.v3.ctx.terrain).geometry.getAttribute('color'); let lo = [9, 9, 9], hi = [0, 0, 0]; const pos = (N.App.v3.ctx.terrainPlot || N.App.v3.ctx.terrain).geometry.getAttribute('position'); let ymin = 1e9, ymax = -1e9, iy0 = 0, iy1 = 0; for (let i = 0; i < pos.count; i++) { if (pos.getY(i) < ymin) { ymin = pos.getY(i); iy0 = i; } if (pos.getY(i) > ymax) { ymax = pos.getY(i); iy1 = i; } } return { lo: [a.getX(iy0), a.getY(iy0), a.getZ(iy0)], hi: [a.getX(iy1), a.getY(iy1), a.getZ(iy1)] }; });
  await pg.click('#f-hviz'); await pg.waitForTimeout(1200);
  const on = await pg.evaluate(() => {
    const v = N.App.v3, m = v.ctx.terrainPlot || v.ctx.terrain, a = m.geometry.getAttribute('color'), pos = m.geometry.getAttribute('position');
    let ymin = 1e9, ymax = -1e9, i0 = 0, i1 = 0; for (let i = 0; i < pos.count; i++) { if (pos.getY(i) < ymin) { ymin = pos.getY(i); i0 = i; } if (pos.getY(i) > ymax) { ymax = pos.getY(i); i1 = i; } }
    const sprites = v.root.children.filter((o) => o.isSprite && o.userData && o.userData.part === "contours").length;
    return { hv: N.App.p.site.heightViz, seg: v.contourSegs, labels: v.contourLabels, sprites, lo: [a.getX(i0), a.getY(i0), a.getZ(i0)], hi: [a.getX(i1), a.getY(i1), a.getZ(i1)], range: ymax - ymin };
  });
  ok(on.hv === true && on.seg > 20 && on.labels >= 3 && on.sprites === on.labels, `horizontalės 3D: ${on.seg} atkarpų, ${on.labels} užrašų`);
  const d = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  ok(d(on.lo, on.hi) > 0.25 && d(on.lo, on.hi) > d(col0.lo, col0.hi) + 0.1, `žemiausias ir aukščiausias taškai skirtingų spalvų (skirtumas ${d(on.lo, on.hi).toFixed(2)})`);
  await pg.click('#f-hviz'); await pg.waitForTimeout(1000);
  ok(await pg.evaluate(() => !N.App.p.site.heightViz && !N.App.v3.contourSegs && !N.App.v3.root.children.some((o) => o.userData && o.userData.part === 'contours')), 'išjungus horizontalių ir spalvų nebelieka');

  // lygus sklypas – nėra eilutės
  await pg.evaluate(() => { const b = document.querySelector('[data-sslope="flat"]'); b && b.click(); }); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => !document.querySelector('.rl-cost') && N.Terrain.reliefDelta(N.App.p) === 0), 'grįžus į lygų sklypą eilutės nėra (0 €)');
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
