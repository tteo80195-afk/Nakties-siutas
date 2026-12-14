/* Katalogo grafika: 3D grindų (parketo) ir stogų dangų generatorių testas (app/js/katgfx/g3d-dangos.js).
   params() raštai/rūšys/tipai, lentelių skaičius pagal dydį, Box3 matmenys, kraigas/latakas/lietvamzdis objektų medyje,
   2D miniatiūra (determinizmas, greitis), WebGL renderis 256 px ne tuščias. Playwright, listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><meta charset="utf-8"><body></body>'); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/plain' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: ok ? '' : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  for (const f of ['/vendor/three.min.js', '/js/katgfx/core.js', '/js/katgfx/draw.js', '/js/katgfx/tiles.js', '/js/katgfx/g3d-dangos.js']) await pg.addScriptTag({ url: f });
  const r = await pg.evaluate(() => {
    const K = N.KatGfx;
    const mk = (id, cat, sub, name, dims, color, material) => K.normalize({ id, cat, sub, name, dims, color, material, price: 1 });
    const F = {
      egl: mk('F1', 'Grindys', 'parketas eglutė', 'Ąžuolo parketas eglutė', '600×100×14', '', 'ąžuolas, aliejus'),
      sev: mk('F2', 'Grindys', 'prancūziška eglutė', 'Uosio parketas ševronas', '500×90×15', '', 'uosis, lakas blizgus'),
      kv: mk('F3', 'Grindys', 'parketas kvadratai', 'Riešuto parketo moduliai', '400×80×10', '', 'riešutas'),
      tie: mk('F4', 'Grindys', 'parketlentės', 'Buko parketlentė', '1200×200×14', '', 'bukas, lakas matinis'),
      ber: mk('F5', 'Grindys', 'parketas', 'Beržo lentelės', '300×60×10', '', 'beržas'),
      tik: mk('F6', 'Grindys', 'eglutė', 'Tikmedžio parketas', '', '', 'tikmedis'),
    };
    const RF = {
      cer: mk('R1', 'Stogų dangos', 'keraminės čerpės', 'Keraminė čerpė', '330×420', '#9b3b25', 'keramika'),
      bet: mk('R2', 'Stogų dangos', 'betoninės čerpės', 'Betoninė čerpė', '330×420', '#4a4a4a', 'betonas'),
      mod: mk('R3', 'Stogų dangos', 'plieno moduliai', 'Plieno čerpių imitacija, laiptelis 350', '1150×700', '#3a3a3a', 'plienas'),
      klo: mk('R4', 'Stogų dangos', 'klotinė skarda', 'Klotinė stačiosios siūlės skarda, siūlė 525', '', '#5a6670', 'plienas'),
      klo2: mk('R5', 'Stogų dangos', 'klotinė', 'Klotinė skarda', '400×6000', '#2c3e50', 'plienas'),
      bit: mk('R6', 'Stogų dangos', 'bituminės čerpelės', 'Bituminės čerpelės stačiakampės', '1000×333', '#6b2b22', 'bitumas'),
      bh: mk('R7', 'Stogų dangos', 'bituminės čerpelės', 'Bituminės čerpelės šešiakampės', '1000×333', '#3d4a3a', 'bitumas'),
    };
    const g3f = K.gen3d(F.egl), g3r = K.gen3d(RF.cer);
    const box = (o) => { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), v = new THREE.Vector3(); bb.getSize(v); return { x: v.x, y: v.y, z: v.z, minY: bb.min.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2 }; };
    const fp = {}, fb = {};
    for (const [k, it] of Object.entries(F)) { fp[k] = g3f.params(it); const o = g3f.build(it, THREE); fb[k] = Object.assign(box(o), o.userData, { inst: o.children.filter((c) => c.name === 'lentelės').reduce((a, c) => a + c.count, 0) }); }
    const rp = {}, rb = {};
    for (const [k, it] of Object.entries(RF)) {
      rp[k] = g3r.params(it); const o = g3r.build(it, THREE);
      const names = []; o.traverse((c) => c.name && names.push(c.name));
      const lat = o.getObjectByName('latakas'), ridge = o.getObjectByName('kraigas');
      const mats = []; o.traverse((c) => c.isMesh && c.material && mats.push(c.material.metalness));
      const seams = o.getObjectByName('siūlės');
      rb[k] = Object.assign(box(o), { names: [...new Set(names)], ridgeY: ridge && box(ridge).minY, latY: lat && box(lat).minY, maxMetal: Math.max(...mats), seamCount: seams ? seams.children.length : 0 });
    }
    // 2D miniatiūros
    const hashOf = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 3) h = (h * 31 + d[i]) | 0; return h; };
    const th = {};
    for (const k of ['cer', 'mod', 'klo', 'bit', 'bh']) th[k] = hashOf(K.drawThumb(RF[k], 128));
    const thAgain = hashOf(K.drawThumb(RF.cer, 128));
    const t0 = performance.now(); for (let i = 0; i < 200; i++) K.drawThumb(Object.assign({}, RF.cer, { id: 'T' + i }), 128); const ms = (performance.now() - t0) / 200;
    // WebGL renderis
    const render = (obj) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); ren.localClippingEnabled = true;
      ren.setSize(256, 256, false); ren.setClearColor(0x000000, 1);
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(2, 4, 3); sc.add(dl); sc.add(obj);
      const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 50); cam.position.set(2.2, 3.2, 3.6); cam.lookAt(0, 0.4, 0);
      ren.render(sc, cam);
      const gl = ren.getContext(), px = new Uint8Array(256 * 256 * 4); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 30) lit++;
      ren.dispose(); return lit / (256 * 256);
    };
    const glF = render(g3f.build(F.egl, THREE)), glR = render(g3r.build(RF.klo, THREE)), glB = render(g3r.build(RF.bh, THREE));
    return { fp, fb, rp, rb, th, thAgain, ms, glF, glR, glB, reg: K.registered3d(), reg2: K.registered() };
  });
  const near = (a, b, tol = 0.02) => Math.abs(a - b) <= Math.abs(b) * tol;
  chk(r.reg.includes('floor') && r.reg.includes('roofing') && r.reg2.includes('roofing'), 'Užregistruota: 3D floor, roofing ir 2D roofing', { reg: r.reg, reg2: r.reg2 });
  // grindų params
  const p = r.fp;
  chk(p.egl.pattern === 'eglute' && p.sev.pattern === 'sevronas' && p.kv.pattern === 'kvadratai' && p.tie.pattern === 'tiesus' && p.tik.pattern === 'eglute', 'Raštai atpažinti: eglutė, ševronas (prancūziška eglutė), kvadratai, tiesus', Object.values(p).map((x) => x.pattern));
  chk(['egl', 'sev', 'kv', 'tie', 'ber', 'tik'].map((k) => p[k].species).join() === 'azuolas,uosis,riesutas,bukas,berzas,tikmedis', 'Medžio rūšys: ąžuolas, uosis, riešutas, bukas, beržas, tikmedis', Object.values(p).map((x) => x.species));
  chk(p.egl.L === 600 && p.egl.W === 100 && p.egl.T === 14 && p.egl.perM2 === 16.7 && p.tie.perM2 === 4.2 && p.ber.perM2 === 55.6, 'Lentelių dydis iš dims ir sk. 1 m² (600×100 → 16,7; 1200×200 → 4,2; 300×60 → 55,6)', { egl: p.egl, tie: p.tie.perM2, ber: p.ber.perM2 });
  chk(p.egl.roughness > 0.6 && p.sev.roughness < 0.3 && near(p.tie.roughness, 0.5, 0.01), 'Apdaila → roughness: aliejus matinis, lakas blizgus, lakas matinis', [p.egl.roughness, p.sev.roughness, p.tie.roughness]);
  // grindų build
  for (const [k, o] of Object.entries(r.fb)) {
    const exp = 4 * p[k].perM2;
    chk(o.instances === o.inst && o.count <= o.inst && o.count > exp * 0.8 && o.count < exp * 1.45 + (p[k].pattern === 'tiesus' ? o.rows : 0), `Grindys ${k}: lentelių skaičius pagal dydį (${o.count} ≈ 4 m² × ${p[k].perM2})`, { count: o.count, exp });
    chk(o.x >= 2 * 0.98 && o.z >= 2 * 0.98 && o.x <= 2 + p[k].L / 1000 * 1.1 && o.z <= 2 + p[k].L / 1000 * 1.1 && near(o.y, p[k].T / 1000) && Math.abs(o.minY) < 1e-6 && Math.abs(o.cx) < 0.15 && Math.abs(o.cz) < 0.15, `Grindys ${k}: Box3 ~2×2 m, aukštis = storis ${p[k].T} mm (±2 %)`, o);
  }
  chk(Math.abs(r.fb.tie.area - 4) < 0.04 && r.fb.tie.x <= 2.0001 && r.fb.tie.z <= 2.0001 + 0.2, 'Tiesus raštas nupjautas ties 2 m kraštu, lentelių plotas = 4 m²', r.fb.tie);
  // stogai
  const q = r.rp;
  chk(q.cer.type === 'cerpes' && q.bet.type === 'cerpes' && q.mod.type === 'moduliai' && q.klo.type === 'klotine' && q.bit.type === 'bitumines' && q.bh.type === 'bitumines', 'Stogų tipai atpažinti: čerpės, moduliai, klotinė, bituminės', Object.values(q).map((x) => x.type));
  chk(q.bit.shape === 'staciakampes' && q.bh.shape === 'sesiakampes', 'Bituminių čerpelių forma: stačiakampės / šešiakampės', [q.bit.shape, q.bh.shape]);
  chk(q.klo.seam === 525 && q.klo2.seam === 400 && q.klo.seams === 6 && q.klo2.seams === 8, 'Klotinės siūlių žingsnis: „siūlė 525“ → 525 (6 siūlės/3 m), dims 400 → 400 (8)', [q.klo.seam, q.klo.seams, q.klo2.seam, q.klo2.seams]);
  chk(q.cer.row === 336 && q.cer.rows === 4 && q.mod.row === 350 && q.mod.rows === 4 && q.bit.rows === 9, 'Eilių sk.: čerpė 420 → žingsnis 336, 4 eilės; modulis 350 → 4; čerpelės → 9', [q.cer.row, q.cer.rows, q.mod.rows, q.bit.rows]);
  for (const [k, o] of Object.entries(r.rb)) {
    chk(['kraigas', 'latakas', 'lietvamzdis', 'danga', 'šlaitas'].every((n) => o.names.includes(n)), `Stogas ${k}: kraigas, latakas, lietvamzdis, danga objektų medyje`, o.names);
    chk(o.x > 3 * 0.98 && o.x < 3.15 && o.z > 2.1 && o.z < 2.6 && Math.abs(o.minY) < 1e-6 && o.y > 1.1 && o.y < 1.6 && o.ridgeY > o.latY + 0.5, `Stogas ${k}: Box3 ~3×2 m, pagrindas y = 0, kraigas virš latako`, o);
  }
  chk(r.rb.klo.seamCount === 6 && r.rb.klo2.seamCount === 8, 'Klotinės siūlių objektų skaičius pagal žingsnį', [r.rb.klo.seamCount, r.rb.klo2.seamCount]);
  chk(r.rb.klo.maxMetal >= 0.6 && r.rb.mod.maxMetal >= 0.6 && r.rp.cer && r.rb.bit.maxMetal >= 0.6, 'Metalams metalness (skarda, moduliai, latakas)', [r.rb.klo.maxMetal, r.rb.mod.maxMetal]);
  // 2D
  chk(r.th.cer === r.thAgain, 'Stogų 2D miniatiūra deterministinė', r);
  chk(new Set(Object.values(r.th)).size === 5, 'Stogų 2D miniatiūros skiriasi pagal tipą/formą', r.th);
  chk(r.ms < 4, `Stogų 2D miniatiūros greitis ${r.ms.toFixed(2)} ms / 128 px (≤ 4)`, r.ms);
  chk(r.glF > 0.05 && r.glR > 0.05 && r.glB > 0.05, 'WebGL renderis 256 px ne tuščias (grindys, klotinė, bituminės)', [r.glF, r.glR, r.glB]);
  chk(!errs.length, 'Puslapio klaidų nėra', errs.slice(0, 3));
  await b.close(); srv.close();
  out.forEach((o) => console.log(`${o.ok ? 'OK ' : 'KLAIDA'} ${o.name}${o.ok ? '' : ' · ' + o.info}`));
  const bad = out.filter((o) => !o.ok).length;
  console.log(`\nKATGFX 3D DANGOS: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
