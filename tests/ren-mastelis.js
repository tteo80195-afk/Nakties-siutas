// REN-04: tikras tekstūrų mastelis – 60×120 plytelė 3D vaizde yra 600×1200 mm ±1 % (procedūrinė ir skenuota ambientCG tekstūra).
// Matuojama atvaizduotame kadre: plokštuma 4,8 × 4,8 m iš viršaus (ortografinė kamera, 960 px → 5 mm/px), siūlių periodas
// randamas iš eilučių / stulpelių šviesumo autokoreliacijos. Taip pat tikrinama, kad skenuotos medžiagos įkeliamos tik prireikus.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const got = [];
const srv = http.createServer((q, s) => { got.push(q.url); let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.jpg') ? 'image/jpeg' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/test3d.html?t=seimos-100');
  await pg.waitForFunction(() => window.ready, null, { timeout: 90000 });
  await pg.waitForTimeout(1500);
  const lazy = got.filter((u) => /assets\/pbr\//.test(u)).length; // iki nuotraukos / aukštos kokybės – 0
  const measure = (ids, scan) => pg.evaluate(async ([ids, scan]) => {
    const T = THREE, v = window.V, r = v.renderer, N = window.N;
    if (scan) await N.scanPBR(); else N._pbrFlush();
    const PX = 960, SZ = 4.8;
    const out = {};
    for (const id of ids) {
      const mat = N._matOf(id);
      const g = new T.PlaneGeometry(SZ, SZ, 1, 1);
      const pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 10, pos.getY(i) + 10); // pasaulio UV metrais, kaip b-build.js
      const sc = new T.Scene(); sc.add(new T.Mesh(g, mat)); sc.add(new T.AmbientLight(0xffffff, 3));
      const cam = new T.OrthographicCamera(-SZ / 2, SZ / 2, SZ / 2, -SZ / 2, 0.1, 10); cam.position.z = 5;
      const rt = new T.WebGLRenderTarget(PX, PX);
      r.setRenderTarget(rt); r.render(sc, cam);
      const px = new Uint8Array(PX * PX * 4); r.readRenderTargetPixels(rt, 0, 0, PX, PX, px);
      r.setRenderTarget(null); rt.dispose(); g.dispose();
      const col = new Float64Array(PX), row = new Float64Array(PX);
      for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const i = (y * PX + x) * 4, L = px[i] + px[i + 1] + px[i + 2]; col[x] += L; row[y] += L; }
      // periodas: pirmas aukštas autokoreliacijos maksimumas (siūlės), patikslintas parabole
      const period = (a) => {
        const n = a.length, m = a.reduce((s, x) => s + x, 0) / n, d = Array.from(a, (x) => x - m);
        const ac = (k) => { let s = 0; for (let i = 0; i + k < n; i++) s += d[i] * d[i + k]; return s / (n - k); };
        const A = []; for (let k = 0; k < 480; k++) A.push(ac(k));
        let best = -1, bk = 0;
        for (let k = 40; k < 478; k++) if (A[k] > A[k - 1] && A[k] >= A[k + 1] && A[k] > 0.5 * A[0]) { best = A[k]; bk = k; break; }
        if (!bk) return 0;
        const y0 = A[bk - 1], y1 = A[bk], y2 = A[bk + 1];
        return bk + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2);
      };
      const mmpx = (SZ * 1000) / PX;
      out[id] = { name: N.MAT[id].name, u: +(period(col) * mmpx).toFixed(1), v: +(period(row) * mmpx).toFixed(1), scan: !!(mat.map && mat.map.userData.scan) };
    }
    return out;
  }, [ids, scan]);
  const ids = ['fl-tile-beige', 'tile-anth-big', 'fl-tile-light'];
  const want = { 'fl-tile-beige': [600, 1200], 'tile-anth-big': [600, 1200], 'fl-tile-light': [600, 600] };
  const proc = await measure(ids, false);
  const scan = await measure(ids, true);
  const fails = [];
  if (lazy) fails.push(`skenuotos tekstūros įkeltos be reikalo (${lazy})`);
  for (const [k, res] of [['procedūrinė', proc], ['skenuota', scan]]) for (const id of ids) {
    const m = res[id], w = want[id], g = [m.u, m.v].sort((a, b) => a - b);
    if (!(Math.abs(g[0] - w[0]) / w[0] <= 0.01 && Math.abs(g[1] - w[1]) / w[1] <= 0.01)) fails.push(`${k} ${id}: ${m.u}×${m.v} mm ≠ ${w.join('×')}`);
    if (k === 'skenuota' && !m.scan) fails.push(`${id}: skenuota tekstūra nepritaikyta`);
  }
  if (errs.length) fails.push(...errs.slice(0, 3));
  const fmt = (res) => ids.map((id) => `${res[id].name}: ${res[id].u}×${res[id].v} mm`).join(', ');
  console.log(fails.length ? 'REN-04 NEPAVYKO: ' + fails.join('; ') : `REN-04 OK – procedūrinė: ${fmt(proc)} · skenuota (ambientCG): ${fmt(scan)} · iki nuotraukos įkelta 0 skenuotų failų`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
