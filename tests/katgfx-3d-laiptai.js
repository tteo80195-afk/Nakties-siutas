/* KatGfx: laiptai ir turėklai (app/js/katgfx/g3d-laiptai.js).
   Tikrina: H 2800 mm → n, h 150–190, 2h + b ∈ [600, 650]; per stati pakopa → atitiktis false; tipai (tiesūs, L, U, sraigtiniai);
   turėklų strypų tarpas ≤ 100 mm; turėklo aukštis ≥ 900 (laiptai) / 1000 (balkonas); build() be klaidų, Box3 aukštis ≈ H (±2 %),
   turėklo ilgis ≈ dims; WebGL renderis 256 px ne tuščias; 2D miniatiūros be klaidų, deterministinės, greitis.
   Paleidimas: node tests/katgfx-3d-laiptai.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const HARNESS = '<!doctype html><meta charset="utf-8"><body style="margin:8px;background:#fff"><div id="host"></div>' +
  ['vendor/three.min.js', 'js/katgfx/core.js', 'js/katgfx/draw.js', 'js/katgfx/g3d-laiptai.js'].map((s) => `<script src="/${s}"></script>`).join('') + '</body>';
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__katgfx') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(HARNESS); }
  const p = path.join(root, u);
  if (!p.startsWith(root)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); });
}).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/__katgfx');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.StairGfx, null, { timeout: 30000 });
  await pg.evaluate(() => {
    const K = N.KatGfx;
    window.mk = (o) => K.normalize(Object.assign({ id: 'L1', cat: 'laiptai', sub: '', name: 'Laiptai', dims: '900×2800', color: '', material: '' }, o));
    window.box = (it) => { const o = K.gen3d(it).build(it, THREE); const bb = new THREE.Box3().setFromObject(o, true); const s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      return { sx: s.x, sy: s.y, sz: s.z, cx: c.x, cz: c.z, miny: bb.min.y, meshes: (() => { let n = 0; o.traverse((m) => { if (m.isMesh) n++; }); return n; })() }; };
    window.hashOf = (d) => { let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
    window.pix = (it, size = 128) => K.drawThumb(it, size).getContext('2d').getImageData(0, 0, size, size).data;
  });

  console.log('Registras');
  const reg = await pg.evaluate(() => ({ d2: N.KatGfx.registered(), d3: N.KatGfx.registered3d() }));
  chk(['stairs', 'railings'].every((k) => reg.d2.includes(k) && reg.d3.includes(k)), '2D ir 3D generatoriai „stairs“ ir „railings“', reg);

  console.log('Laiptų parametrai');
  const P = await pg.evaluate(() => {
    const S = N.KatGfx.StairGfx.stairParams;
    return {
      base: S(mk({})), name: S(mk({ dims: '', name: 'Laiptai, aukštis 2800' })), h3000: S(mk({ dims: '1000×3000' })),
      steep: S(mk({ name: 'Laiptai 10 pakopų' })), shallow: S(mk({ name: 'Laiptai 22 pakopos' })),
      L: S(mk({ sub: 'l formos su aikštele' })), Lw: S(mk({ sub: 'ketvirtis su laipteliais' })), U: S(mk({ sub: 'u formos' })),
      sp: S(mk({ sub: 'sraigtiniai', dims: 'Ø1600×2700', material: 'metalas' })), conc: S(mk({ material: 'betonas' })),
    };
  });
  const B = P.base;
  // rankinis skaičiavimas: 2800/16 = 175 → b = 630 − 350 = 280 → 2h + b = 630
  chk(B.H === 2800 && B.n === 16 && Math.abs(B.h - 175) < 0.01 && Math.abs(B.b - 280) < 0.01, 'H 2800 → n 16, h 175, b 280', B);
  chk(B.rule >= 600 && B.rule <= 650 && B.ok === true, '2h + b ∈ [600, 650], atitiktis true', { rule: B.rule, ok: B.ok, reason: B.reason });
  chk(P.name.H === 2800 && P.name.n === 16, 'aukštis iš pavadinimo „aukštis 2800“', P.name);
  chk(P.h3000.h >= 150 && P.h3000.h <= 190 && P.h3000.rule >= 600 && P.h3000.rule <= 650 && P.h3000.width === 1000, 'H 3000: h 150–190, 2h + b normoje, plotis 1000', P.h3000);
  chk(P.steep.n === 10 && P.steep.ok === false && /per aukšta/.test(P.steep.reason), 'per stati pakopa (10 pakopų, h 280) → atitiktis false su priežastimi', P.steep);
  chk(P.shallow.ok === false && /per žema/.test(P.shallow.reason), 'per žema pakopa (22 pakopos, h 127) → false', P.shallow);
  chk(P.L.type === 'L' && !P.L.winders && P.Lw.type === 'L' && P.Lw.winders && P.U.type === 'U' && P.sp.type === 'spiral' && B.type === 'straight', 'tipai: tiesūs, L, L su laipteliais, U, sraigtiniai', [B.type, P.L.type, P.Lw.winders, P.U.type, P.sp.type]);
  chk(P.sp.diameter === 1600 && P.sp.H === 2700 && P.sp.material === 'metal' && P.conc.material === 'concrete' && B.material === 'wood', 'sraigtinių Ø 1600, H 2700; medžiagos', [P.sp.diameter, P.sp.H, P.sp.material, P.conc.material]);

  console.log('Turėklų parametrai');
  const T = await pg.evaluate(() => {
    const S = N.KatGfx.StairGfx.railParams, m = (o) => mk(Object.assign({ cat: 'turėklai', dims: '2000' }, o));
    return { v: S(m({ sub: 'vertikalūs strypai' })), h: S(m({ sub: 'horizontalūs strypai' })), w: S(m({ name: 'Mediniai turėklai' })), g: S(m({ name: 'Stikliniai turėklai' })),
      bal: S(m({ sub: 'balkono', name: 'Turėklai vertikalūs' })), low: S(m({ sub: 'balkono', dims: '2000×900' })), len: S(m({ dims: '3600×1000' })) };
  });
  chk(T.v.type === 'vertical' && T.h.type === 'horizontal' && T.w.type === 'wood' && T.g.type === 'glass', 'tipai: vertikalūs, horizontalūs, mediniai, stiklas', [T.v.type, T.h.type, T.w.type, T.g.type]);
  for (const k of ['v', 'h', 'w']) chk(T[k].gap > 0 && T[k].gap <= 100, `strypų tarpas ≤ 100 mm (${T[k].type}: ${T[k].gap.toFixed(1)} mm, ${T[k].bars} strypai)`, T[k]);
  // rankinis: L 2000, strypas 20 → n = ceil(1900/120) = 16, tarpas = (2000 − 320)/17 = 98.8
  chk(T.v.bars === 16 && Math.abs(T.v.gap - 1680 / 17) < 0.01, 'vertikalūs: 16 strypų, tarpas 98,8 mm (rankinis skaičiavimas)', T.v);
  chk(T.v.height >= 900 && T.v.minHeight === 900 && T.v.place === 'stairs', 'laiptų turėklas ≥ 900 mm', T.v);
  chk(T.bal.height >= 1000 && T.bal.minHeight === 1000 && T.bal.place === 'landing', 'balkono / aikštelės turėklas ≥ 1000 mm', T.bal);
  chk(T.low.ok === false && /900 mm < 1000/.test(T.low.reason), 'balkono turėklas 900 mm → atitiktis false', T.low);
  chk(T.len.length === 3600 && T.len.height === 1000 && T.len.posts >= 4, 'ilgis 3600 ir aukštis 1000 iš dims', T.len);

  console.log('3D build (Box3)');
  const G = await pg.evaluate(() => {
    const out = {};
    const cases = { straight: mk({}), L: mk({ sub: 'l formos su aikštele' }), Lw: mk({ sub: 'ketvirtis su laipteliais' }), U: mk({ sub: 'u formos' }),
      sp: mk({ sub: 'sraigtiniai', dims: 'Ø1600×2700', material: 'metalas' }), conc: mk({ material: 'betonas', dims: '1000×3000' }) };
    for (const [k, it] of Object.entries(cases)) out[k] = Object.assign(box(it), { H: N.KatGfx.StairGfx.stairParams(it).H, W: N.KatGfx.StairGfx.stairParams(it).width, n: N.KatGfx.StairGfx.stairParams(it).n, b: N.KatGfx.StairGfx.stairParams(it).b });
    const r = (o) => mk(Object.assign({ cat: 'turėklai', dims: '2000' }, o));
    out.rv = box(r({ sub: 'vertikalūs strypai' })); out.rg = box(r({ name: 'Stikliniai balkono turėklai' })); out.rw = box(r({ name: 'Mediniai turėklai', dims: '3600×1000' })); out.rh = box(r({ sub: 'horizontalūs strypai' }));
    return out;
  });
  const near = (a, e, tol = 0.02) => Math.abs(a - e) <= Math.abs(e) * tol;
  for (const k of ['straight', 'L', 'Lw', 'U', 'sp', 'conc']) {
    const g = G[k];
    chk(g.meshes > 3 && near(g.sy, g.H / 1000) && Math.abs(g.miny) < 1e-6 && Math.abs(g.cx) < 1e-6 && Math.abs(g.cz) < 1e-6, `${k}: Box3 aukštis ${g.sy.toFixed(3)} m ≈ H ${g.H / 1000} m, pagrindas 0, centras 0`, g);
  }
  chk(near(G.straight.sx, 0.9) && near(G.straight.sz, G.straight.n * G.straight.b / 1000), 'tiesūs: plotis 0,9 m, ilgis n·b', G.straight);
  chk(Math.max(G.sp.sx, G.sp.sz) <= 1.6 * 1.02 && Math.max(G.sp.sx, G.sp.sz) >= 1.6 * 0.95, 'sraigtiniai: plane ≈ Ø 1,6 m (−5 % … +2 %)', G.sp);
  chk(near(G.rv.sx, 2) && near(G.rv.sy, 0.9), 'turėklas vertikalūs: ilgis 2 m, aukštis 0,9 m', G.rv);
  chk(near(G.rg.sx, 2) && near(G.rg.sy, 1.0), 'turėklas stiklas balkonui: aukštis 1,0 m', G.rg);
  chk(near(G.rw.sx, 3.6) && near(G.rw.sy, 1.0) && near(G.rh.sy, 0.9), 'turėklas medinis 3,6 × 1,0 m; horizontalūs 0,9 m', [G.rw, G.rh]);

  console.log('WebGL renderis 256 px');
  const W = await pg.evaluate(() => {
    const res = {};
    for (const [k, it] of Object.entries({ laiptai: mk({ sub: 'u formos' }), turėklai: mk({ cat: 'turėklai', dims: '2000', name: 'Stikliniai turėklai' }) })) {
      const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(256, 256); r.setClearColor('#ffffff');
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#888888', 1.2)); const dl = new THREE.DirectionalLight('#ffffff', 1.5); dl.position.set(3, 5, 4); sc.add(dl);
      const o = N.KatGfx.gen3d(it).build(it, THREE); sc.add(o);
      const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 100); cam.position.set(4, 3.5, 5); cam.lookAt(0, 1, 0);
      r.render(sc, cam);
      const gl = r.getContext(), px = new Uint8Array(256 * 256 * 4); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let non = 0; for (let i = 0; i < px.length; i += 4) if (px[i] < 235 || px[i + 1] < 235 || px[i + 2] < 235) non++;
      res[k] = non / (256 * 256); r.dispose();
    }
    return res;
  });
  chk(W.laiptai > 0.02 && W.turėklai > 0.01, 'renderis ne tuščias (ne fono pikselių dalis)', W);

  console.log('2D miniatiūros');
  const D = await pg.evaluate(() => {
    const its = [mk({}), mk({ sub: 'sraigtiniai', dims: 'Ø1600×2700' }), mk({ material: 'betonas' }), mk({ sub: 'l formos' }), mk({ cat: 'turėklai', dims: '2000', sub: 'vertikalūs strypai' }),
      mk({ cat: 'turėklai', dims: '2000', name: 'Stikliniai' }), mk({ cat: 'turėklai', dims: '2000', sub: 'horizontalūs' }), mk({ cat: 'turėklai', dims: '2000', name: 'Mediniai' })];
    const hs = its.map((it) => hashOf(pix(it)));
    const same = hashOf(pix(mk({}))) === hs[0], diffColor = hashOf(pix(mk({ color: '#203040' }))) !== hs[0];
    const t0 = performance.now(); let k = 0; for (let r = 0; r < 25; r++) for (const it of its) { N.KatGfx.drawThumb(it, 128); k++; }
    return { uniq: new Set(hs).size, n: hs.length, same, diffColor, ms: (performance.now() - t0) / k };
  });
  chk(D.uniq === D.n, 'visi variantai skirtingi', D);
  chk(D.same && D.diffColor, 'determinizmas: tas pats → tas pats; kita spalva → kitas vaizdas', D);
  chk(D.ms <= 4, `greitis: ${D.ms.toFixed(2)} ms / miniatiūra 128 px (≤ 4)`, D);

  chk(!errs.length, 'be klaidų konsolėje', errs);
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
