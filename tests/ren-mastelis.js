// REN-04: tikras tekstūrų mastelis – 60×120 plytelė 3D vaizde yra 600×1200 mm ±1 % (procedūrinė ir skenuota ambientCG tekstūra).
// Matuojama atvaizduotame kadre: plokštuma 4,8 × 4,8 m iš viršaus (ortografinė kamera, 960 px → 5 mm/px), siūlių periodas
// randamas iš eilučių / stulpelių šviesumo autokoreliacijos. Taip pat tikrinama, kad skenuotos medžiagos įkeliamos tik prireikus.
// E7 (agentas MM): plytelė MAT-FLR-TILE-60 – 60 ± 1 cm, lenta MAT-FLR-OAK-1S – 180 ± 3 mm (taip pat laminatas 190, terasa 140);
// laukiami dydžiai imami iš medžiagų įrašų (N.Core.materials.pbr(id).pattern), N.MAT id – iš legacyId. Eglutė MAT-FLR-OAK-HB 110×660 mm
// (±3 / ±7 mm), siūlė – 2 mm iš įrašo (tikrinama tekstūros kūrimo parametras: 2 mm 1K tekstūroje yra mažiau nei tekselis).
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
  // E7 (agentas MM): lentos plotis – tas pats kadras, bet plokštuma 2,4 m (2,5 mm/px); lentos eina išilgai u, todėl matuojamas eilučių
  // šviesumo pokyčio |ΔL| (siūlės) periodas: pirmas maksimumas 100–300 mm intervale, patikslintas 3-iuoju periodu (parabolė).
  const boards = (ids, scan) => pg.evaluate(async ([ids, scan]) => {
    const T = THREE, v = window.V, r = v.renderer, N = window.N;
    if (scan) await N.scanPBR(); else N._pbrFlush();
    const PX = 960, SZ = 2.4, mmpx = (SZ * 1000) / PX, out = {};
    for (const id of ids) {
      const mat = N._matOf(id);
      const g = new T.PlaneGeometry(SZ, SZ, 1, 1), pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 10, pos.getY(i) + 10);
      const sc = new T.Scene(); sc.add(new T.Mesh(g, mat)); sc.add(new T.AmbientLight(0xffffff, 1.5));
      const dl = new T.DirectionalLight(0xffffff, 2.5); dl.position.set(0, 1, 0.35); sc.add(dl); // žema šviesa – matosi normalių siūlės
      const cam = new T.OrthographicCamera(-SZ / 2, SZ / 2, SZ / 2, -SZ / 2, 0.1, 10); cam.position.z = 5;
      const rt = new T.WebGLRenderTarget(PX, PX);
      r.setRenderTarget(rt); r.render(sc, cam);
      const px = new Uint8Array(PX * PX * 4); r.readRenderTargetPixels(rt, 0, 0, PX, PX, px);
      r.setRenderTarget(null); rt.dispose(); g.dispose();
      const row = new Float64Array(PX);
      for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const i = (y * PX + x) * 4; row[y] += px[i] + px[i + 1] + px[i + 2]; }
      const a = Array.from({ length: PX - 1 }, (_, i) => Math.abs(row[i + 1] - row[i]));
      const n = a.length, m = a.reduce((s, x) => s + x, 0) / n, d = a.map((x) => x - m);
      const A = []; for (let k = 0; k < 400; k++) { let s = 0; for (let i = 0; i + k < n; i++) s += d[i] * d[i + k]; A.push(s / (n - k)); }
      const lo = Math.round(100 / mmpx), hi = Math.round(300 / mmpx);
      let k1 = lo; for (let k = lo; k <= hi; k++) if (A[k] > A[k1]) k1 = k;
      let k3 = 3 * k1 - 4; for (let k = 3 * k1 - 4; k <= 3 * k1 + 4; k++) if (A[k] > A[k3]) k3 = k;
      const y0 = A[k3 - 1], y1 = A[k3], y2 = A[k3 + 1], sub = k3 + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2);
      out[id] = { name: N.MAT[id].name, w: +((sub / 3) * mmpx).toFixed(1), q: +(A[k1] / A[0]).toFixed(2), scan: !!(mat.map && mat.map.userData.scan) };
    }
    return out;
  }, [ids, scan]);
  // E7: eglutė – 2,4 m plokštuma (2,5 mm/px), vaizdo autokoreliacija įstrižainėmis (1, ±1): lentos plotis W – pirmas maksimumas
  // 75–250 mm intervale (tinklelio vektorius W·(1,1)), ilgis L – didžiausias maksimumas tarp 2,5·W ir 820 mm (vektorius L·(1,±1)).
  const herring = (ids) => pg.evaluate(async (ids) => {
    const T = THREE, v = window.V, r = v.renderer, N = window.N;
    N._pbrFlush();
    const PX = 960, SZ = 2.4, mmpx = (SZ * 1000) / PX, out = {};
    for (const id of ids) {
      const mat = N._matOf(id);
      N._pbrFlush();
      const g = new T.PlaneGeometry(SZ, SZ, 1, 1), pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 10, pos.getY(i) + 10);
      const sc = new T.Scene(); sc.add(new T.Mesh(g, mat)); sc.add(new T.AmbientLight(0xffffff, 3));
      const cam = new T.OrthographicCamera(-SZ / 2, SZ / 2, SZ / 2, -SZ / 2, 0.1, 10); cam.position.z = 5;
      const rt = new T.WebGLRenderTarget(PX, PX);
      r.setRenderTarget(rt); r.render(sc, cam);
      const px = new Uint8Array(PX * PX * 4); r.readRenderTargetPixels(rt, 0, 0, PX, PX, px);
      r.setRenderTarget(null); rt.dispose(); g.dispose();
      const L = new Float32Array(PX * PX); let m = 0;
      for (let i = 0; i < PX * PX; i++) { L[i] = px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]; m += L[i]; }
      m /= PX * PX;
      const ac = (k, sg) => { let s = 0, n = 0; for (let y = 0; y < PX; y += 2) { const yy = y + sg * k; if (yy < 0 || yy >= PX) continue; for (let x = 0; x + k < PX; x += 2) { s += (L[y * PX + x] - m) * (L[yy * PX + x + k] - m); n++; } } return s / n; };
      const K = Math.round(820 / mmpx) + 2, D = [1, -1].map((sg) => { const a = []; for (let k = 0; k <= K; k++) a.push(ac(k, sg)); return a; });
      const A = D[0].map((x, k) => Math.max(x, D[1][k]));
      const peak = (lo, hi) => { let b = -1; for (let k = Math.max(2, lo); k <= Math.min(hi, K - 1); k++) if (A[k] > A[k - 1] && A[k] >= A[k + 1] && (b < 0 || A[k] > A[b])) b = k; if (b < 0) return 0; const y0 = A[b - 1], y1 = A[b], y2 = A[b + 1]; return b + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2); };
      const w = peak(Math.round(75 / mmpx), Math.round(250 / mmpx)) * mmpx;
      const l = peak(Math.round((2.5 * w) / mmpx), Math.round(820 / mmpx)) * mmpx;
      out[id] = { name: N.MAT[id].name, w: +w.toFixed(1), l: +l.toFixed(1) };
    }
    return out;
  }, ids);
  // E7: plytelių siūlių periodas abiem kryptimis iš |ΔL| (siūlės), kai plytelių atspalviai skiriasi (didelio formato): 2,4 m, 2,5 mm/px;
  // periodas – mažiausias vietinis maksimumas ≥ 0,6 × didžiausio 100–1500 mm intervale, patikslintas parabole
  const joints = (id, scan) => pg.evaluate(async ([id, scan]) => {
    const T = THREE, v = window.V, r = v.renderer, N = window.N;
    const mat = N._matOf(id);
    if (scan) await N.scanPBR(); else N._pbrFlush();
    const PX = 960, SZ = 2.4, mmpx = (SZ * 1000) / PX;
    const g = new T.PlaneGeometry(SZ, SZ, 1, 1), pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 10, pos.getY(i) + 10);
    const sc = new T.Scene(); sc.add(new T.Mesh(g, mat)); sc.add(new T.AmbientLight(0xffffff, 3));
    const cam = new T.OrthographicCamera(-SZ / 2, SZ / 2, SZ / 2, -SZ / 2, 0.1, 10); cam.position.z = 5;
    const rt = new T.WebGLRenderTarget(PX, PX);
    r.setRenderTarget(rt); r.render(sc, cam);
    const px = new Uint8Array(PX * PX * 4); r.readRenderTargetPixels(rt, 0, 0, PX, PX, px);
    r.setRenderTarget(null); rt.dispose(); g.dispose();
    const col = new Float64Array(PX), row = new Float64Array(PX);
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const i = (y * PX + x) * 4, L = px[i] + px[i + 1] + px[i + 2]; col[x] += L; row[y] += L; }
    const per = (p) => {
      const a = Array.from({ length: PX - 1 }, (_, i) => Math.abs(p[i + 1] - p[i])), n = a.length, m = a.reduce((s, x) => s + x, 0) / n, d = a.map((x) => x - m);
      const K = Math.round(1500 / mmpx) + 2, A = []; for (let k = 0; k <= K; k++) { let s = 0; for (let i = 0; i + k < n; i++) s += d[i] * d[i + k]; A.push(s / (n - k)); }
      const lo = Math.round(100 / mmpx); let mx = -Infinity; for (let k = lo; k < K; k++) mx = Math.max(mx, A[k]);
      for (let k = lo; k < K; k++) if (A[k] > A[k - 1] && A[k] >= A[k + 1] && A[k] >= 0.6 * mx) { const y0 = A[k - 1], y1 = A[k], y2 = A[k + 1]; return (k + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2)) * mmpx; }
      return 0;
    };
    return { u: +per(col).toFixed(1), v: +per(row).toFixed(1), scan: !!(mat.map && mat.map.userData.scan) };
  }, [id, scan]);
  // medžiagų įrašai (core/materials.js): N.MAT id ir laukiamas dydis – iš rašto, ne iš testo
  const E7 = await pg.evaluate(() => {
    const M = N.Core && N.Core.materials;
    if (!M) return null;
    const o = {};
    for (const id of ['MAT-FLR-TILE-60', 'MAT-FLR-OAK-1S', 'MAT-FLR-LAM-OAK', 'MAT-DECK-COMP', 'MAT-FLR-OAK-HB', 'MAT-TILE-WALL-30x60', 'MAT-APD-P02', 'MAT-APD-G01']) { const p = M.pbr(id); o[id] = { legacy: M.legacyOf(id), pattern: p && p.pattern }; }
    return o;
  });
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
  // E7: plytelė 60×60 – 60 ± 1 cm, lenta 180 mm – 180 ± 3 mm (procedūrinė ir skenuota); dydžiai iš data/materials
  let e7 = '';
  if (!E7) fails.push('E7: N.Core.materials neįkeltas (core/materials.js)');
  else {
    const t60 = E7['MAT-FLR-TILE-60'], b180 = E7['MAT-FLR-OAK-1S'];
    if (!(t60.pattern && t60.pattern.w === 600 && t60.pattern.h === 600)) fails.push('E7: MAT-FLR-TILE-60 raštas ≠ 600×600');
    if (!(b180.pattern && b180.pattern.w === 180)) fails.push('E7: MAT-FLR-OAK-1S lentos plotis ≠ 180');
    for (const [k, res] of [['procedūrinė', proc], ['skenuota', scan]]) {
      const m = res[t60.legacy];
      if (!m || Math.abs(m.u - 600) > 10 || Math.abs(m.v - 600) > 10) fails.push(`E7 ${k} MAT-FLR-TILE-60 (${t60.legacy}): ${m && m.u}×${m && m.v} mm ≠ 600×600 ± 10`);
    }
    const bIds = ['MAT-FLR-OAK-1S', 'MAT-FLR-LAM-OAK', 'MAT-DECK-COMP'].map((id) => [id, E7[id].legacy, E7[id].pattern.w]);
    const bp = await boards(bIds.map((x) => x[1]), false), bs = await boards(bIds.map((x) => x[1]), true);
    for (const [k, res] of [['procedūrinė', bp], ['skenuota', bs]]) for (const [id, leg, w] of bIds) {
      const m = res[leg];
      if (!m || Math.abs(m.w - w) > 3) fails.push(`E7 ${k} ${id} (${leg}): lenta ${m && m.w} mm ≠ ${w} ± 3`);
      if (k === 'skenuota' && !m.scan) fails.push(`E7 ${id}: skenuota tekstūra nepritaikyta`);
    }
    // siūlė: 2 mm iš įrašo (1K tekstūroje 2,4 m plote – mažiau nei vienas tekselis, todėl tikrinama, su kokia siūle tekstūra sukurta:
    // procedūrinė – pbrSpec, skenuota – userData.groutMM); be įrašo – numatytoji 3 mm
    const G = await pg.evaluate(async (ids) => { ids.forEach((id) => N._matOf(id)); await N.scanPBR(); return ids.map((id) => { const m = N.MAT[id], t = N._matOf(id).map; return [id, N._pbrSpec(m).groutMM, t.userData.groutMM, N._pbrSpec(Object.assign({}, m, { id: 'be-iraso' })).groutMM]; }); }, [t60.legacy, E7['MAT-TILE-WALL-30x60'].legacy]);
    for (const [leg, gp, gs, g0] of G) {
      const want = leg === t60.legacy ? t60.pattern.joint : E7['MAT-TILE-WALL-30x60'].pattern.joint;
      if (gp !== want || gs !== want) fails.push(`E7 siūlė ${leg}: procedūrinė ${gp}, skenuota ${gs} mm ≠ ${want} (įrašas)`);
      if (g0 !== 3) fails.push(`E7 siūlė be įrašo ${g0} ≠ 3`);
    }
    // eglutė 110×660 (MAT-FLR-OAK-HB)
    const hbRec = E7['MAT-FLR-OAK-HB'], hb = await herring([hbRec.legacy]);
    const hm = hb[hbRec.legacy];
    if (Math.abs(hm.w - hbRec.pattern.w) > 3 || Math.abs(hm.l - hbRec.pattern.h) > 7) fails.push(`E7 eglutė ${hbRec.legacy}: ${hm.w}×${hm.l} mm ≠ ${hbRec.pattern.w}×${hbRec.pattern.h} (±3 / ±7)`);
    // parduotuvės apdaila (lapas „Apdaila“): plytelė 1198×598 (±1 %), laminatas 188 mm (±3 mm) – dydžiai iš lentelės
    const ap = E7['MAT-APD-P02'], ag = E7['MAT-APD-G01'];
    // test3d.html katalogo (kat-import.js) neįkelia – N.MAT įrašas sudaromas iš medžiagos įrašo (tas pats id, tex, spalva)
    await pg.evaluate((ids) => { const M = N.Core.materials; for (const id of ids) { const r = M.get(id); if (!N.MAT[r.legacyId]) N.MAT[r.legacyId] = { id: r.legacyId, group: r.group, tex: r.pbr.tex, color: r.color, name: r.name, short: r.short }; } }, ['MAT-APD-P02', 'MAT-APD-G01']);
    const apP = await joints(ap.legacy, false), apS = await joints(ap.legacy, true);
    for (const [k, mm] of [['procedūrinė', apP], ['skenuota', apS]]) {
      const g = [mm.u, mm.v].sort((a, b) => a - b), w = [ap.pattern.h, ap.pattern.w];
      if (!(Math.abs(g[0] - w[0]) / w[0] <= 0.01 && Math.abs(g[1] - w[1]) / w[1] <= 0.01)) fails.push(`E7 ${k} MAT-APD-P02: ${mm.u}×${mm.v} mm ≠ ${ap.pattern.w}×${ap.pattern.h}`);
    }
    const agP = (await boards([ag.legacy], false))[ag.legacy], agS = (await boards([ag.legacy], true))[ag.legacy];
    if (Math.abs(agP.w - ag.pattern.w) > 3 || Math.abs(agS.w - ag.pattern.w) > 3 || !agS.scan) fails.push(`E7 MAT-APD-G01: lenta ${agP.w} / ${agS.w} mm ≠ ${ag.pattern.w} ± 3`);
    e7 = ` · E7 plytelė 60×60: ${proc[t60.legacy].u}×${proc[t60.legacy].v} / ${scan[t60.legacy].u}×${scan[t60.legacy].v} mm; lentos (proc. / skenuota): ` +
      bIds.map(([id, leg, w]) => `${id} ${w}: ${bp[leg].w} / ${bs[leg].w} mm`).join(', ') +
      `; eglutė MAT-FLR-OAK-HB 110×660: ${hm.w}×${hm.l} mm; siūlė iš įrašo ${G.map((g) => g[0] + ' ' + g[1] + '/' + g[2] + ' mm').join(', ')}; parduotuvės MAT-APD-P02 ${ap.pattern.w}×${ap.pattern.h}: ${apP.u}×${apP.v} / ${apS.u}×${apS.v} mm, MAT-APD-G01 ${ag.pattern.w}: ${agP.w} / ${agS.w} mm`;
  }
  if (errs.length) fails.push(...errs.slice(0, 3));
  const fmt = (res) => ids.map((id) => `${res[id].name}: ${res[id].u}×${res[id].v} mm`).join(', ');
  console.log(fails.length ? 'REN-04 NEPAVYKO: ' + fails.join('; ') : `REN-04 OK – procedūrinė: ${fmt(proc)} · skenuota (ambientCG): ${fmt(scan)} · iki nuotraukos įkelta 0 skenuotų failų${e7}`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
