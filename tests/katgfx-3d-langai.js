/* KatGfx: langų ('windows') generatorius (app/js/katgfx/g3d-langai.js).
   Tikrina: params() išparsavimą (rėmas, profilis, varčios, atidarymas, stiklai, palangės, stogo langai); build() be klaidų;
   Box3 plotis/aukštis = dims ±2 % (stogo langui – lango plokštuma jos koordinatėse); varčių ir stiklų skaičių modelyje;
   rėmo gylis = profilio plotis; WebGL renderis 256 px ne tuščias; 2D thumb be klaidų, determinizmas, greitis.
   Paleidimas: node tests/katgfx-3d-langai.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const HARNESS = '<!doctype html><meta charset="utf-8"><body style="margin:8px;background:#fff"><div id="host"></div>' +
  ['vendor/three.min.js', 'js/katgfx/core.js', 'js/katgfx/draw.js', 'js/katgfx/g3d-langai.js'].map((s) => `<script src="/${s}"></script>`).join('') + '</body>';
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__katgfx') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(HARNESS); }
  const p = path.join(root, u);
  if (!p.startsWith(root)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); });
}).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

const CASES = [
  // [aprašas, prekė, laukiami parametrai]
  ['PVC 1 varčia, numatytasis', { name: 'PVC langas 1 varčia', dims: '900×1400' }, { frame: 'pvc', profile: 70, sashes: 1, glass: 2, opening: 'tiltturn' }],
  ['PVC 82 mm, 3 stiklų, 2 varčių', { name: 'PVC langas 2 varčių, 3 stiklų paketas, profilis 82 mm', dims: '1500×1500' }, { frame: 'pvc', profile: 82, sashes: 2, glass: 3 }],
  ['3 stiklų be profilio → 82', { name: 'Langas 3 stiklų', material: 'pvc', dims: '1200×1400' }, { profile: 82, glass: 3 }],
  ['Medinis 68 mm, varstomas', { name: 'Medinis langas varstomas 68 mm', material: 'ąžuolas', dims: '800×1200' }, { frame: 'wood', profile: 68, opening: 'turn', sashes: 1 }],
  ['Aliuminio fiksuotas', { name: 'Aliuminio langas fiksuotas', dims: '2000×2200' }, { frame: 'alu', opening: 'fixed', sashes: 1 }],
  ['Medis–aliuminis 3 dalių', { name: 'Medžio–aliuminio langas 3 dalių', dims: '2400×1500' }, { frame: 'woodalu', sashes: 3 }],
  ['Fiksuotas + varstomas', { name: 'PVC langas fiksuotas + varstomas', dims: '1800×1500' }, { sashes: 2, partTypes: ['fixed', 'tiltturn'] }],
  ['Su skersiniu, atverčiamas', { name: 'Langas atverčiamas su skersiniu', dims: '1000×2000' }, { transom: true, opening: 'tilt' }],
  ['Stumdomas', { name: 'Stumdomas aliuminio langas', dims: '2400×2100' }, { opening: 'slide', sashes: 2 }],
  ['HST', { name: 'HST pakeliamas-stumdomas langas 3 stiklų', dims: '3000×2300' }, { opening: 'hst', sashes: 2, glass: 3 }],
  ['Palangės abi', { name: 'PVC langas su vidine palange ir išorine palange', dims: '1200×1400' }, { sillIn: true, sillOut: true }],
  ['Stogo langas', { sub: 'stogo langai', name: 'Mansardinis langas 78×98', dims: '780×980' }, { roof: true, w: 780, h: 980 }],
  ['Stogo langas 3 stiklų', { sub: 'stogo', name: 'Stogo langas 3 stiklų 45°', dims: '660×1180', material: 'mediena' }, { roof: true, glass: 3, frame: 'wood', pitch: 45 }],
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/__katgfx');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.LangaiGfx, null, { timeout: 30000 });
  await pg.evaluate(() => {
    const K = N.KatGfx;
    window.mk = (o, i) => K.normalize(Object.assign({ id: 'L' + (i || 0), cat: 'langai', sub: '', name: 'Langas', dims: '1200×1400', color: '', material: '' }, o));
    window.hashOf = (d) => { let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  });

  console.log('Registras');
  const reg = await pg.evaluate(() => ({ r2: N.KatGfx.registered(), r3: N.KatGfx.registered3d() }));
  chk(reg.r2.includes('windows') && reg.r3.includes('windows'), '„windows“ užregistruotas 2D ir 3D', reg);

  console.log('params() ir build()');
  const res = await pg.evaluate((cases) => cases.map(([lbl, o, exp], i) => {
    const K = N.KatGfx, it = mk(o, i), g = K.gen3d(it), P = g.params(it);
    const out = { lbl, P, exp, err: null };
    try {
      const obj = g.build(it, THREE); obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj);
      out.box = { w: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y, minY: bb.min.y, cx: (bb.min.x + bb.max.x) / 2 };
      const win = obj.getObjectByName('langas');
      // lango plokštumos gabaritas jos koordinatėse (be apskardos)
      const local = new THREE.Box3(); const inv = new THREE.Matrix4().copy(win.matrixWorld).invert();
      win.traverse((m) => { if (!m.isMesh) return; let p = m, skip = false; while (p && p !== win) { if (p.name === 'apskarda') skip = true; p = p.parent; } if (skip) return;
        m.geometry.computeBoundingBox(); const bx = m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); local.union(bx); });
      out.local = { w: local.max.x - local.min.x, h: local.max.y - local.min.y };
      const rem = obj.getObjectByName('remas'), rb = new THREE.Box3(); rem.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); rb.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } });
      out.frameDepth = rb.max.z - rb.min.z;
      let sash = 0, glass = 0, flash = 0; obj.traverse((m) => { if (m.name === 'varcia') sash++; if (m.name === 'stiklas') glass++; if (m.name === 'apskarda') flash++; });
      out.sash = sash; out.glassN = glass; out.flash = flash;
      out.sills = { in: !!obj.getObjectByName('palange-vidine'), out: !!obj.getObjectByName('palange-isorine') };
      out.dims = it.dims;
      obj.userData.dispose();
    } catch (e) { out.err = String(e && e.stack || e); }
    return out;
  }), CASES);
  for (const r of res) {
    chk(!r.err, r.lbl + ': build() be klaidų', r.err);
    if (r.err) continue;
    const bad1 = Object.entries(r.exp).filter(([k, v]) => k === 'partTypes' ? JSON.stringify(r.P.parts.map((p) => p.type)) !== JSON.stringify(v) : r.P[k] !== v);
    chk(!bad1.length, r.lbl + ': params ' + JSON.stringify(r.exp), { gauta: r.P, neatitinka: bad1 });
    const tw = r.dims.w / 1000, th = r.dims.h / 1000;
    const near = (a, e) => Math.abs(a - e) <= e * 0.02;
    if (r.P.roof) {
      chk(near(r.local.w, tw) && near(r.local.h, th), r.lbl + ': lango plokštuma ' + r.local.w.toFixed(3) + '×' + r.local.h.toFixed(3) + ' ≈ dims ±2 %', r.local);
      const a = r.P.pitch * Math.PI / 180;
      chk(r.box.h < th * Math.sin(a) + 0.15 && r.box.h > th * Math.sin(a) * 0.8 && r.flash === 1 && Math.abs(r.box.minY) < 1e-6, r.lbl + ': pasvirusi plokštuma (aukštis ' + r.box.h.toFixed(3) + ' m) su apskarda, pagrindas y = 0', r.box);
    } else {
      chk(near(r.box.w, tw) && near(r.box.h, th) && Math.abs(r.box.minY) < 1e-6 && Math.abs(r.box.cx) < 1e-6, r.lbl + ': Box3 ' + r.box.w.toFixed(3) + '×' + r.box.h.toFixed(3) + ' ≈ dims ±2 %, pagrindas y = 0', r.box);
    }
    const expSash = r.P.sashes + (r.P.transom ? 1 : 0);
    chk(r.sash === expSash, r.lbl + ': varčių (dalių) modelyje ' + r.sash + ' = ' + expSash);
    chk(r.glassN === expSash * r.P.glass, r.lbl + ': stiklų modelyje ' + r.glassN + ' = ' + expSash + ' × ' + r.P.glass);
    chk(Math.abs(r.frameDepth - r.P.profile / 1000) < 0.0005, r.lbl + ': rėmo gylis ' + (r.frameDepth * 1000).toFixed(1) + ' mm = profilis ' + r.P.profile + ' mm');
    if (r.exp.sillIn) chk(r.sills.in && r.sills.out, r.lbl + ': palangės modelyje', r.sills);
  }

  console.log('WebGL renderis 256 px');
  const gl = await pg.evaluate(() => {
    const out = [];
    for (const o of [{ name: 'PVC langas 2 varčių', dims: '1500×1500' }, { sub: 'stogo langai', name: 'Mansardinis langas', dims: '780×980' }]) {
      const it = mk(o, 99), obj = N.KatGfx.gen3d(it).build(it, THREE);
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: false, preserveDrawingBuffer: true }); r.setSize(256, 256, false); r.setClearColor(0xffffff, 1);
      const sc = new THREE.Scene(); sc.add(obj); sc.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(2, 3, 4); sc.add(dl);
      const bb = new THREE.Box3().setFromObject(obj), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()).length();
      const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 50); cam.position.set(ctr.x + sz * 0.6, ctr.y + sz * 0.5, ctr.z + sz * 1.6); cam.lookAt(ctr);
      r.render(sc, cam);
      const g = r.getContext(), px = new Uint8Array(256 * 256 * 4); g.readPixels(0, 0, 256, 256, g.RGBA, g.UNSIGNED_BYTE, px);
      let non = 0; for (let i = 0; i < px.length; i += 4) if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) non++;
      out.push(non / (256 * 256)); obj.userData.dispose(); r.dispose();
    }
    return out;
  });
  chk(gl.every((f) => f > 0.03), 'renderis ne tuščias (užpildyta ' + gl.map((f) => (f * 100).toFixed(1) + ' %').join(', ') + ')', gl);

  console.log('2D miniatiūros');
  const th = await pg.evaluate((cases) => {
    const K = N.KatGfx, px = (it, s = 128) => K.drawThumb(it, s).getContext('2d').getImageData(0, 0, s, s).data;
    const hashes = cases.map(([, o], i) => hashOf(px(mk(o, i))));
    const a = hashOf(px(mk(cases[0][1], 0))), b = hashOf(px(mk(cases[0][1], 0)));
    const c = hashOf(px(mk(Object.assign({}, cases[0][1], { color: '#7a5537' }), 0)));
    const sizes = [64, 256, 512].map((s) => px(mk(cases[1][1], 1), s).length === s * s * 4);
    const its = cases.map(([, o], i) => mk(o, i)); for (const it of its) K.drawThumb(it, 128);
    const t0 = performance.now(); let n = 0; for (let k = 0; k < 20; k++) for (const it of its) { K.drawThumb(Object.assign({}, it, { id: it.id + 'g' + k }), 128); n++; }
    return { hashes, a, b, c, sizes, ms: (performance.now() - t0) / n };
  }, CASES);
  chk(new Set(th.hashes).size === th.hashes.length, 'visi ' + th.hashes.length + ' variantai piešiami ir skiriasi');
  chk(th.a === th.b && th.a !== th.c, 'determinizmas (tas pats id → tas pats; kita spalva → kitas)');
  chk(th.sizes.every(Boolean), 'dydžiai 64/256/512 px');
  chk(th.ms <= 4, 'greitis ' + th.ms.toFixed(2) + ' ms / 128 px miniatiūra (≤ 4)');
  chk(!errs.length, 'puslapyje nėra klaidų', errs);

  console.log(`\n${ok} ✓, ${bad} ✗`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
