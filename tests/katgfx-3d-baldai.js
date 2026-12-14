/* Katalogo grafika: baldų 3D generatoriaus testas (g3d-baldai.js) ir 3D peržiūros puslapis app/katalogas-3d.html.
   params() išparsuoja tipą, modulius, duris, stalčius; build() sukuria objektą; Box3 = prekės matmenys (±2 %); WebGL 256 px ne tuščias;
   puslapis atsidaro be klaidų ir nupiešia baldą. Playwright, listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.csv': 'text/plain; charset=utf-8' };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><meta charset="utf-8"><body></body>'); } const p = path.join(ROOT, u); if (!p.startsWith(ROOT)) { s.writeHead(403); return s.end(); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: ok ? '' : JSON.stringify(info) });
const ROWS = [
  // id, sub, pavadinimas, matmenys, spalva, medžiaga, laukiama: [W, H, D] mm, tikrinimas
  ['S2', 'sofa', 'Sofa dvivietė', '1700×820×900', '#2f5d4e', 'aksomas, žalias', [1700, 820, 900], (p) => p.type === 'sofa' && p.vietos === 2 && p.isdestymas === 'tiesi'],
  ['S3', 'sofa', 'Sofa trivietė „Oda“', '2200×800×950', '#7a5537', 'oda, ruda', [2200, 800, 950], (p) => p.vietos === 3 && p.medziaga === 'oda'],
  ['SL', 'sofa', 'Kampinė sofa L', '2900×850×1900', '#c9c3b8', 'audinys, boucle', [2900, 850, 1900], (p) => p.isdestymas === 'kampinė L' && p.moduliai.includes('kampinis')],
  ['SG', 'sofa', 'Sofa su gulimuoju moduliu', '2600×830×1000', '#8d9096', 'audinys', [2600, 830, 1000], (p) => p.isdestymas === 'su gulimuoju moduliu' && p.moduliai.includes('gulimasis')],
  ['B16', 'lova', 'Lova „Minkšta“ 1600×2000', '1760×1100×2150', '#a39e95', 'audinys', [1760, 1100, 2150], (p) => p.type === 'bed' && p.ciuzinys === '1600×2000' && p.galvugalis],
  ['B18', 'lova', 'Lova ąžuolas', '1960×900×2100', '#b8925c', 'ąžuolo masyvas', [1960, 900, 2100], (p) => p.ciuzinys === '1800×2000' && p.medziaga === 'mediena'],
  ['B14', 'lova', 'Lova viengulė plati', '1560×1000×2120', '#d9cfbf', 'ąžuolo faneruotė', [1560, 1000, 2120], (p) => p.ciuzinys === '1400×2000'],
  ['T1', 'valgomojo stalas', 'Valgomojo stalas 1800×900', '1800×750×900', '#b8925c', 'ąžuolo masyvas', [1800, 750, 900], (p) => p.type === 'table' && p.forma === 'stačiakampis' && p.kojos === '4 kojos'],
  ['T2', 'valgomojo stalas', 'Apvalus stalas Ø1200', 'Ø1200×750', '#f4f4f1', 'MDF, baltas', [1200, 750, 1200], (p) => p.forma === 'apvalus' && p.kojos === 'centrinė koja'],
  ['T3', 'rašomasis stalas', 'Rašomasis stalas reguliuojamo aukščio', '1400×1250×700', '#f4f4f1', 'MDP, metalinis rėmas', [1400, 1250, 700], (p) => p.type === 'desk' && p.kojos === 'metalinis rėmas'],
  ['C1', 'kėdė', 'Valgomojo kėdė', '460×800×520', '#b8925c', 'ąžuolo masyvas', [460, 800, 520], (p) => p.type === 'chair' && p.sedynesAukstis === 450],
  ['C2', 'kėdė', 'Baro kėdė', '420×1000×450', '#1d1d1f', 'metalas, juodas', [420, 1000, 450], (p) => p.sedynesAukstis === 750],
  ['W1', 'spinta', 'Spinta varstomomis durimis 1500', '1500×2200×600', '#efede8', 'MDP, baltas', [1500, 2200, 600], (p) => p.type === 'wardrobe' && p.durys === 3 && p.duruTipas === 'varstomos'],
  ['W2', 'spinta', 'Spinta su stumdomomis durimis 2000', '2000×2360×640', '#f4f4f1', 'MDP', [2000, 2360, 640], (p) => p.durys === 2 && p.stumdomos],
  ['D1', 'komoda', 'Komoda „Rievės“ 6 stalčiai', '1200×800×450', '#b8925c', 'ąžuolo faneruotė', [1200, 800, 450], (p) => p.type === 'dresser' && p.stalciai === 6 && p.stulpeliai === 2],
  ['D2', 'komoda', 'Komoda aukšta', '600×1200×450', '#b8925c', 'ąžuolo faneruotė', [600, 1200, 450], (p) => p.stalciai === 6 && p.stulpeliai === 1 && p.eilutes === 6],
  ['D3', 'komoda', 'Komoda žema plati', '1600×750×450', '#f4f4f1', 'MDF', [1600, 750, 450], (p) => p.stulpeliai === 2 && p.eilutes === 3],
  ['A1', 'fotelis', 'Fotelis „Kokonas“', '820×780×850', '#7a5537', 'oda', [820, 850, 780], (p) => p.type === 'armchair'],
  ['L1', 'lentyna', 'Lentyna 5 lentynos', '800×1800×350', '#1d1d1f', 'metalas, ąžuolo lentynos', [800, 1800, 350], (p) => p.type === 'shelf' && p.lentynos === 5],
];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const base = 'http://localhost:' + srv.address().port;
  await pg.goto(base + '/');
  for (const u of ['/app/vendor/three.min.js', '/app/js/katgfx/core.js', '/app/js/katgfx/draw.js', '/app/js/katgfx/g3d-baldai.js']) await pg.addScriptTag({ url: u });
  const rows = ROWS.map((r) => r.slice(0, 6));
  const r = await pg.evaluate((rows) => {
    const K = N.KatGfx, g = K.gen3d({ cat: 'furniture' });
    const ren = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); ren.setSize(256, 256);
    const res = rows.map(([id, sub, name, dims, color, mat]) => {
      const it = K.normalize({ id, cat: 'Baldai', sub, name, dims, color, material: mat });
      const o = { id, p: g.params(it), err: null };
      try {
        const obj = g.build(it, THREE); const bb = new THREE.Box3().setFromObject(obj), s = bb.getSize(new THREE.Vector3());
        o.size = [s.x * 1000, s.y * 1000, s.z * 1000].map(Math.round); o.minY = bb.min.y; o.cx = (bb.min.x + bb.max.x) / 2; o.cz = (bb.min.z + bb.max.z) / 2;
        let meshes = 0, pbr = true, rough = []; obj.traverse((m) => { if (m.isMesh) { meshes++; if (!m.material.isMeshStandardMaterial) pbr = false; rough.push(m.material.roughness); } });
        o.meshes = meshes; o.pbr = pbr; o.rough = [...new Set(rough.map((x) => +x.toFixed(2)))];
        const sc = new THREE.Scene(); sc.background = new THREE.Color('#ffffff'); sc.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1)); const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(2, 4, 3); sc.add(dl); sc.add(obj);
        const cam = new THREE.PerspectiveCamera(40, 1, 0.01, 50); const r0 = Math.max(s.x, s.y, s.z); cam.position.set(r0 * 1.4, r0 * 1.1, r0 * 1.8); cam.lookAt(0, s.y / 2, 0);
        ren.render(sc, cam); const gl = ren.getContext(), px = new Uint8Array(256 * 256 * 4); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let non = 0; for (let i = 0; i < px.length; i += 4) if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) non++; o.nonWhite = non / (256 * 256);
      } catch (e) { o.err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
      return o;
    });
    return { reg: K.registered3d(), res };
  }, rows);
  chk(r.reg.includes('furniture'), 'register3d: „furniture“ užregistruota', r.reg);
  r.res.forEach((o, i) => {
    const [id, , name, , , , exp, test] = ROWS[i];
    chk(!o.err && test(o.p), `${id} params(): ${name} → ${o.p.tipas}${o.p.moduliai ? ' ' + o.p.moduliai.join('+') : ''}${o.p.durys ? ' durys ' + o.p.durys : ''}${o.p.stalciai ? ' stalčiai ' + o.p.stalciai : ''}${o.p.ciuzinys ? ' ' + o.p.ciuzinys : ''}`, o.p);
    const okSize = o.size && o.size.every((v, k) => Math.abs(v - exp[k]) <= exp[k] * 0.02);
    chk(!o.err && okSize && Math.abs(o.minY) < 1e-3 && Math.abs(o.cx) < 1e-3 && Math.abs(o.cz) < 1e-3, `${id} build(): Box3 ${o.size && o.size.join('×')} ≈ ${exp.join('×')} (P×A×G), pagrindas y = 0, centras`, o.err || o);
    chk(o.pbr && o.meshes >= 3 && o.nonWhite > 0.02, `${id} PBR medžiagos, ${o.meshes} detalių, WebGL 256 px užpildyta ${(o.nonWhite * 100 | 0)} %`, o);
  });
  const rough = (id) => r.res.find((o) => o.id === id).rough;
  chk(rough('S2').includes(0.9) && rough('S3').includes(0.5), 'Audinio roughness 0,9, odos 0,5', { S2: rough('S2'), S3: rough('S3') });

  // puslapis
  const p2 = await b.newPage(); const errs2 = []; p2.on('pageerror', (e) => errs2.push(e.message)); p2.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs2.push(m.text()); });
  await p2.setViewportSize({ width: 1200, height: 800 });
  await p2.goto(base + '/app/katalogas-3d.html');
  const pr = await p2.evaluate(async () => { const n = await window.KAT3D.ready; await new Promise((r) => requestAnimationFrame(() => r()));
    const c = document.querySelector('#vaizdas canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); const w = c.width, h = c.height, px = new Uint8Array(4);
    let diff = 0; const bg = [233, 231, 226]; for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { gl.readPixels(w * i / 10 | 0, h * j / 10 | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (Math.abs(px[0] - bg[0]) + Math.abs(px[1] - bg[1]) + Math.abs(px[2] - bg[2]) > 30) diff++; }
    return { n, cat: window.KAT3D.sel && window.KAT3D.sel.cat, obj: !!window.KAT3D.obj, li: document.querySelectorAll('#sarasas li').length, params: document.querySelectorAll('#param td').length, labels: document.querySelectorAll('#etiketes span').length, diff, opts: document.querySelectorAll('#kategorija option').length }; });
  chk(pr.n >= 200 && pr.li === pr.n && pr.opts > 5, `Puslapis: ${pr.n} prekių (pavyzdys.csv + pavyzdys-3d.csv), sąrašas ir kategorijų filtras`, pr);
  chk(pr.cat === 'furniture' && pr.obj && pr.diff >= 3, `Puslapis nupiešė 3D baldą (${pr.diff}/81 taškų ne fono)`, pr);
  chk(pr.params >= 8 && pr.labels === 3, 'Puslapis: params() lentelė ir 3 matmenų etiketės', pr);
  // filtras ir sukimas pele
  await p2.fill('#paieska', 'spinta stumdomomis'); const nf = await p2.evaluate(() => document.querySelectorAll('#sarasas li').length);
  const yaw0 = await p2.evaluate(() => window.KAT3D.yaw); const box = await p2.locator('#vaizdas').boundingBox();
  await p2.mouse.move(box.x + 300, box.y + 200); await p2.mouse.down(); await p2.mouse.move(box.x + 400, box.y + 230, { steps: 4 }); await p2.mouse.up();
  const d0 = await p2.evaluate(() => window.KAT3D.dist); await p2.mouse.wheel(0, 300); await p2.waitForTimeout(50);
  const st = await p2.evaluate(() => ({ yaw: window.KAT3D.yaw, dist: window.KAT3D.dist }));
  chk(nf >= 1 && nf < 5, `Paieška filtruoja sąrašą (${nf})`, nf);
  chk(st.yaw !== yaw0 && st.dist > d0, 'Pelės tempimas suka vaizdą, ratukas tolina', { yaw0, d0, st });
  chk(!errs.length && !errs2.length, 'Puslapio klaidų nėra', errs.concat(errs2).slice(0, 4));
  await b.close(); srv.close();
  out.forEach((o) => console.log(`${o.ok ? 'OK ' : 'KLAIDA'} ${o.name}${o.ok ? '' : ' · ' + o.info}`));
  const bad = out.filter((o) => !o.ok).length;
  console.log(`\nKATGFX 3D BALDAI: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
