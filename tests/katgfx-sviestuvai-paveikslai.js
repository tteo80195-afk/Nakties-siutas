/* KatGfx: šviestuvų ('lights') ir paveikslų ('art') generatoriai (app/js/katgfx/lights-art.js).
   Tikrina: 7 šviestuvų tipai ir 6 paveikslų stiliai piešiami be klaidų; šviesos temperatūra keičia švytėjimo spalvą
   (2700K šiltesnė už 4000K – R/B santykis); spindulio kampas plečia kūgį; paveikslo proporcija 1:2 – aukštesnis nei platus;
   determinizmas (tas pats ID → tas pats vaizdas, kitas ID / spalva → kitas); korpuso spalva atitinka hex;
   greitis ≤ 4 ms / 128 px miniatiūra; detail su WebGL (swiftshader) sukuria canvas, dispose atlaisvina.
   Paleidimas: node tests/katgfx-sviestuvai-paveikslai.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const HARNESS = '<!doctype html><meta charset="utf-8"><title>KatGfx</title><body style="margin:0;background:#fff">'
  + '<div id="host" style="width:320px;height:320px"></div>'
  + '<script src="/vendor/three.min.js"></script><script src="/js/katgfx/core.js"></script><script src="/js/katgfx/draw.js"></script><script src="/js/katgfx/lights-art.js"></script></body>';
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__katgfx.html') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(HARNESS); }
  const p = path.join(root, u);
  if (!p.startsWith(root)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); });
}).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m, info == null ? '' : JSON.stringify(info).slice(0, 300)); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/__katgfx.html');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.registered().includes('art'), null, { timeout: 20000 });
  await pg.evaluate(() => {
    const K = N.KatGfx; window.__errs = []; N.reportError = (m, e) => window.__errs.push(m + ': ' + (e && e.message));
    window.mk = (o) => K.normalize(Object.assign({ id: 'L1', cat: 'šviestuvai', sub: 'pakabinamas', name: '', dims: 'Ø300', color: '#2b2b2b', material: 'metalas' }, o));
    window.mkA = (o) => K.normalize(Object.assign({ id: 'A1', cat: 'paveikslai', sub: 'abstrakcija', name: '', dims: '500×700', color: '#c0603a', material: 'ąžuolo rėmas' }, o));
    window.px = (it, size = 128) => { const c = K.drawThumb(it, size, document.createElement('canvas')); return c.getContext('2d').getImageData(0, 0, size, size).data; };
    window.hashOf = (it, size = 128) => { const d = px(it, size); let h = 2166136261; for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
    window.avg = (d, size, x0, y0, x1, y1) => { let r = 0, g = 0, bl = 0, n = 0; for (let y = Math.round(y0 * size); y < Math.round(y1 * size); y++) for (let x = Math.round(x0 * size); x < Math.round(x1 * size); x++) { const i = (y * size + x) * 4; r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; } return [r / n, g / n, bl / n].map(Math.round); };
  });

  console.log('1) Registras ir šviestuvų tipai');
  const reg = await pg.evaluate(() => N.KatGfx.registered());
  chk(reg.includes('lights') && reg.includes('art'), 'užregistruoti generatoriai lights ir art', reg);
  const types = await pg.evaluate(() => {
    const K = N.KatGfx, cases = [
      ['pakabinamas', 'Pakabinamas šviestuvas kupolas', 'pendant'], ['pakabinamas', 'Industrial šviestuvas', 'pendant'], ['pakabinamas', 'Rutulys opalinis', 'pendant'],
      ['pakabinamas', 'Cilindras', 'pendant'], ['pakabinamas', 'Kūgis', 'pendant'], ['lubinis', 'Plafonas LED 24W', 'ceiling'], ['sieninis', 'Bra su laikikliu', 'wall'],
      ['stalinis', 'Stalinė lempa', 'table'], ['įleidžiamas', 'Taškinis šviestuvas apvalus 36°', 'recessed'], ['įleidžiamas', 'Taškinis kvadratinis', 'recessed'],
      ['led juosta', 'LED profilis 2 m', 'strip'], ['toršeras', 'Toršeras', 'floor'], ['', 'Neaiškus šviestuvas', 'pendant']];
    return cases.map(([sub, name, want], i) => { const it = mk({ id: 'T' + i, sub, name, material: ['metalas', 'stiklas', 'audinys', 'plastikas'][i % 4] }); window.__errs = []; px(it, 128); px(it, 64); px(it, 256);
      const L = K.lightInfo(it); return { name, want, got: L.type, shape: L.shape, sq: L.square, errs: window.__errs.slice() }; });
  });
  const allT = new Set(types.map((t) => t.got));
  chk(types.every((t) => t.got === t.want), 'tipas atpažįstamas iš subkategorijos / pavadinimo', types.filter((t) => t.got !== t.want));
  chk(['pendant', 'ceiling', 'wall', 'table', 'recessed', 'strip', 'floor'].every((t) => allT.has(t)), 'visi 7 šviestuvų tipai', [...allT]);
  chk(types.every((t) => !t.errs.length), 'visi šviestuvai piešiami be klaidų (64/128/256 px)', types.filter((t) => t.errs.length));
  const shapes = types.slice(0, 5).map((t) => t.shape);
  chk(JSON.stringify(shapes) === JSON.stringify(['dome', 'industrial', 'globe', 'cylinder', 'cone']), 'gaubto formos iš pavadinimo', shapes);
  chk(types[9].sq === true && types[8].sq === false, 'įleidžiamo rėmelis: kvadratinis / apskritas', [types[8].sq, types[9].sq]);

  console.log('2) Šviesos temperatūra ir kampas');
  const temp = await pg.evaluate(() => {
    const K = N.KatGfx, res = {};
    ['pakabinamas', 'įleidžiamas', 'lubinis', 'stalinis', 'toršeras', 'sieninis', 'led juosta'].forEach((sub) => {
      const box = sub === 'sieninis' ? [0.48, 0.05, 0.68, 0.3] : sub === 'led juosta' ? [0.3, 0.4, 0.7, 0.75] : sub === 'toršeras' ? [0.4, 0.0, 0.6, 0.07] : sub === 'stalinis' ? [0.42, 0.62, 0.58, 0.8] : [0.42, 0.6, 0.58, 0.85];
      const w = avg(px(mk({ id: 'K' + sub, sub, name: 'šviestuvas 2700K' })), 128, ...box), c = avg(px(mk({ id: 'K' + sub, sub, name: 'šviestuvas 4000K' })), 128, ...box);
      res[sub] = { warm: w, cool: c, rbW: +(w[0] / Math.max(1, w[2])).toFixed(2), rbC: +(c[0] / Math.max(1, c[2])).toFixed(2) };
    });
    const kw = K.lightInfo(mk({ name: 'šilta šviesa' })).kelvin, kn = K.lightInfo(mk({ name: 'neutrali šviesa' })).kelvin, kc = K.lightInfo(mk({ name: 'šalta šviesa' })).kelvin;
    const narrow = px(mk({ id: 'B', sub: 'įleidžiamas', name: '24°' })), wide = px(mk({ id: 'B', sub: 'įleidžiamas', name: '120°' }));
    const lit = (d) => avg(d, 128, 0.06, 0.7, 0.24, 0.8)[0]; // šviesumas kūgio šone
    return { res, kw, kn, kc, beamN: lit(narrow), beamW: lit(wide), b36: K.lightInfo(mk({ name: 'spot 36°' })).beam, rgb27: K.kelvinRgb(2700), rgb40: K.kelvinRgb(4000) };
  });
  chk(Object.values(temp.res).every((r) => r.rbW > r.rbC * 1.08), '2700K švytėjimas šiltesnis nei 4000K (R/B santykis) visiems 7 tipams', temp.res);
  chk(temp.kw === 2700 && temp.kn === 4000 && temp.kc > 5000, '„šilta / neutrali / šalta“ → K', [temp.kw, temp.kn, temp.kc]);
  chk(temp.b36 === 36 && temp.beamW > temp.beamN + 8, 'spindulio kampas: 120° kūgis platesnis nei 24°', { b36: temp.b36, šonas24: temp.beamN, šonas120: temp.beamW });

  console.log('3) Korpuso spalva ir medžiaga');
  const col = await pg.evaluate(() => {
    const r = avg(px(mk({ id: 'C1', name: 'Cilindras', color: '#b03028', material: 'plastikas matinis', dims: 'Ø400×300' })), 128, 0.42, 0.3, 0.58, 0.38);
    const g = avg(px(mk({ id: 'C1', name: 'Cilindras', color: '#2f8a3e', material: 'plastikas matinis', dims: 'Ø400×300' })), 128, 0.42, 0.3, 0.58, 0.38);
    const met = px(mk({ id: 'C2', name: 'Cilindras', color: '#808080', material: 'metalas', dims: 'Ø400×300' })), mat = px(mk({ id: 'C2', name: 'Cilindras', color: '#808080', material: 'audinys', dims: 'Ø400×300' }));
    const spread = (d) => { const y = Math.round(0.34 * 128); let mx = 0, mn = 255; for (let x = 44; x < 84; x++) { const v = d[(y * 128 + x) * 4]; mx = Math.max(mx, v); mn = Math.min(mn, v); } return mx - mn; };
    return { r, g, metal: spread(met), fabric: spread(mat) };
  });
  chk(col.r[0] > col.r[1] + 40 && col.g[1] > col.g[0] + 30, 'gaubto spalva atitinka hex (raudonas / žalias)', col);
  chk(col.metal > col.fabric + 30, 'metalas turi blizgesio juostą (didesnis šviesumo skirtumas nei audinio)', { metal: col.metal, fabric: col.fabric });

  console.log('4) Paveikslai');
  const art = await pg.evaluate(() => {
    const K = N.KatGfx, st = [['abstrakcija', 'abstract'], ['geometrinis', 'geometric'], ['peizažas', 'landscape'], ['botaninis', 'botanical'], ['fotografija', 'photo'], ['tipografija', 'typo']];
    const out = st.map(([sub, want], i) => { window.__errs = []; ['ąžuolo rėmas', 'juodas metalas', 'auksinis rėmas', 'drobė ant porėmio', 'balta, paspartas'].forEach((m, j) => { px(mkA({ id: 'S' + i + j, sub, material: m }), 128); px(mkA({ id: 'S' + i + j, sub, material: m }), 64); });
      return { sub, want, got: K.artInfo(mkA({ sub })).style, errs: window.__errs.slice() }; });
    const fr = ['ąžuolo rėmas', 'juodas metalas', 'aukso spalvos rėmas', 'drobė ant porėmio', 'balta mediena'].map((m) => K.artInfo(mkA({ material: m })).frame);
    const pp = [K.artInfo(mkA({ name: 'Plakatas su paspartu' })).mat, K.artInfo(mkA({})).mat];
    // proporcija 1:2 – rėmo ribos pagal pikselius, besiskiriančius nuo sienos
    const bbox = (it) => { const s = 128, d = px(it, s), bg = [d[0], d[1], d[2]]; let x0 = s, y0 = s, x1 = 0, y1 = 0;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
      return { w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
    const tall = bbox(mkA({ id: 'P1', dims: '500×1000', material: 'juodas metalas' })), wide = bbox(mkA({ id: 'P1', dims: '1000×500', material: 'juodas metalas' }));
    return { out, fr, pp, tall, wide };
  });
  chk(art.out.every((o) => o.got === o.want), 'stilius atpažįstamas iš subkategorijos', art.out.map((o) => o.got));
  chk(art.out.every((o) => !o.errs.length), 'visi 6 stiliai × 5 rėmai piešiami be klaidų', art.out.filter((o) => o.errs.length));
  chk(JSON.stringify(art.fr) === JSON.stringify(['wood', 'black', 'gold', 'none', 'white']), 'rėmo medžiaga: ąžuolas, juodas metalas, auksas, drobė, baltas', art.fr);
  chk(art.pp[0] === true && art.pp[1] === false, 'paspartas tik kai nurodytas', art.pp);
  chk(art.tall.h > art.tall.w * 1.6 && art.wide.w > art.wide.h * 1.4, 'proporcija 1:2 – paveikslas aukštesnis nei platus (2:1 – platesnis)', { tall: art.tall, wide: art.wide });

  console.log('5) Determinizmas');
  const det = await pg.evaluate(() => {
    const L = mk({ id: 'D1', sub: 'stalinis', name: 'Stalinė lempa 3000K' }), A = mkA({ id: 'D1', sub: 'botaninis' });
    return { l1: hashOf(L), l2: hashOf(L), l3: hashOf(mk({ id: 'D2', sub: 'stalinis', name: 'Stalinė lempa 3000K' })), l4: hashOf(mk({ id: 'D1', sub: 'stalinis', name: 'Stalinė lempa 3000K', color: '#d0b070' })),
      a1: hashOf(A), a2: hashOf(A), a3: hashOf(mkA({ id: 'D2', sub: 'botaninis' })), a4: hashOf(mkA({ id: 'D1', sub: 'botaninis', color: '#3060a0' })),
      p1: hashOf(mkA({ id: 'G', sub: 'fotografija' })), p2: hashOf(mkA({ id: 'G', sub: 'fotografija' })) };
  });
  chk(det.l1 === det.l2 && det.a1 === det.a2 && det.p1 === det.p2, 'tas pats ID → tas pats vaizdas (šviestuvas, paveikslas, fotografija su grūdėtumu)', det);
  chk(det.l1 !== det.l3 && det.l1 !== det.l4 && det.a1 !== det.a3 && det.a1 !== det.a4, 'kitas ID arba spalva → kitas vaizdas');

  console.log('6) Greitis');
  const speed = await pg.evaluate(() => {
    const K = N.KatGfx, c = document.createElement('canvas'), subsL = ['pakabinamas', 'lubinis', 'sieninis', 'stalinis', 'įleidžiamas', 'led juosta', 'toršeras'], subsA = ['abstrakcija', 'geometrinis', 'peizažas', 'botaninis', 'fotografija', 'tipografija'];
    const mats = ['metalas', 'stiklas', 'audinys', 'plastikas'], fr = ['ąžuolo rėmas', 'juodas metalas', 'auksas', 'drobė', 'balta, paspartas'];
    const L = [], A = []; for (let i = 0; i < 420; i++) { L.push(mk({ id: 'v' + i, sub: subsL[i % 7], name: ['Kupolas', 'Industrial', 'Rutulys', 'Kūgis'][i % 4] + ' ' + [2700, 3000, 4000][i % 3] + 'K', material: mats[i % 4], color: K.rgbToHex([i * 37 % 255, i * 71 % 255, i * 13 % 255]) }));
      A.push(mkA({ id: 'v' + i, sub: subsA[i % 6], material: fr[i % 5], dims: [[500, 700], [300, 400], [1000, 500], [500, 1000]][i % 4].join('×'), color: K.rgbToHex([i * 37 % 255, i * 71 % 255, i * 13 % 255]) })); }
    for (let i = 0; i < 30; i++) { K.drawThumb(L[i], 128, c); K.drawThumb(A[i], 128, c); } // apšilimas
    const run = (arr) => { const t0 = performance.now(); arr.forEach((it) => K.drawThumb(it, 128, c)); c.getContext('2d').getImageData(0, 0, 1, 1); return (performance.now() - t0) / arr.length; };
    const per = {}; subsL.forEach((s, j) => { per[s] = +run(L.filter((_, i) => i % 7 === j)).toFixed(2); }); subsA.forEach((s, j) => { per[s] = +run(A.filter((_, i) => i % 6 === j)).toFixed(2); });
    return { lights: +run(L).toFixed(3), art: +run(A).toFixed(3), per };
  });
  chk(speed.lights <= 4, 'šviestuvai: vid. ' + speed.lights + ' ms / 128 px miniatiūra (≤ 4)', speed.per);
  chk(speed.art <= 4, 'paveikslai: vid. ' + speed.art + ' ms / 128 px miniatiūra (≤ 4)');

  console.log('7) detail (three.js / WebGL)');
  const d3 = await pg.evaluate(async () => {
    const K = N.KatGfx, host = document.getElementById('host'), gen = K.generator(mk({})), out = [];
    for (const [sub, name] of [['pakabinamas', 'Kupolas 2700K 60°'], ['įleidžiamas', 'Taškinis 36° 4000K'], ['sieninis', 'Bra'], ['stalinis', 'Stalinė'], ['lubinis', 'Plafonas'], ['led juosta', 'LED profilis'], ['toršeras', 'Toršeras']]) {
      const it = mk({ id: 'X' + sub, sub, name, material: sub === 'stalinis' ? 'audinys' : 'metalas' });
      const R = Object.assign({ rng: K.rng(it.id), size: 320, hex: it.hex }, K.R);
      const h = gen.detail(host, it, R);
      await new Promise((r) => setTimeout(r, 350));
      const cv = host.querySelector('canvas'); let lit = 0, spread = 0;
      if (cv && h.webgl) { const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.drawImage(cv, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let mx = 0, mn = 255; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; mx = Math.max(mx, v); mn = Math.min(mn, v); } spread = mx - mn; lit = mx; }
      const geoBefore = h.renderer ? h.renderer.info.memory.geometries : 0;
      const r = h.dispose();
      out.push({ sub, canvas: !!cv, webgl: !!h.webgl, spread: Math.round(spread), lit: Math.round(lit), geoBefore, disposed: r, leftCanvas: host.querySelectorAll('canvas').length });
    }
    const A = mkA({ id: 'XA' }), ha = K.generator(A).detail(host, A, Object.assign({ rng: K.rng(A.id) }, K.R)); const ac = host.querySelector('canvas'), aw = ac ? ac.width : 0; ha.dispose();
    return { out, art: { w: aw, left: host.querySelectorAll('canvas').length } };
  });
  chk(d3.out.every((o) => o.canvas && o.webgl), 'detail sukuria WebGL canvas visiems 7 tipams', d3.out.map((o) => [o.sub, o.canvas, o.webgl]));
  chk(d3.out.every((o) => o.spread > 40 && o.lit > 120), '3D vaizdas nubraižytas (yra šviesi dėmė ir kontrastas)', d3.out.map((o) => [o.sub, o.spread, o.lit]));
  chk(d3.out.every((o) => o.leftCanvas === 0 && o.disposed && o.disposed.geometries > 0 && o.disposed.left.geometries === 0 && o.disposed.left.textures === 0), 'dispose pašalina canvas ir atlaisvina geometrijas, medžiagas, tekstūras', d3.out.map((o) => [o.sub, o.geoBefore, o.disposed]));
  chk(d3.art.w >= 256 && d3.art.left === 0, 'paveikslo detail – didelis 2D vaizdas, dispose pašalina', d3.art);

  const late = await pg.evaluate(() => window.__errs);
  chk(!errs.length && !late.length, 'be puslapio klaidų', errs.concat(late).slice(0, 5));

  if (process.env.KATGFX_SHOT) { // kontaktinis lapas peržiūrai
    await pg.evaluate(() => { const K = N.KatGfx; document.body.innerHTML = ''; const add = (it) => { const c = K.drawThumb(it, 160, document.createElement('canvas')); c.style.margin = '2px'; document.body.appendChild(c); };
      [['pakabinamas', 'Kupolas 2700K'], ['pakabinamas', 'Industrial 3000K'], ['pakabinamas', 'Rutulys 4000K'], ['pakabinamas', 'Kūgis šilta'], ['lubinis', 'Plafonas 4000K'], ['sieninis', 'Bra 2700K'], ['stalinis', 'Stalinė 2700K'], ['įleidžiamas', 'Taškinis 36° 3000K'], ['įleidžiamas', 'Kvadratinis 60° 4000K'], ['led juosta', 'LED profilis 4000K'], ['toršeras', 'Toršeras 2700K'], ['toršeras', 'Toršeras aukštyn']]
        .forEach(([sub, name], i) => add(mk({ id: 'S' + i, sub, name, color: ['#2b2b2b', '#c9ccd1', '#f0eee8', '#3c5f8f', '#e8e4dc', '#b5924c'][i % 6], material: ['metalas', 'stiklas', 'audinys', 'plastikas'][i % 4] })));
      ['abstrakcija', 'geometrinis', 'peizažas', 'botaninis', 'fotografija', 'tipografija'].forEach((sub, i) => ['ąžuolo rėmas', 'juodas metalas, paspartas', 'auksinis', 'drobė ant porėmio'].forEach((m, j) => add(mkA({ id: 'Q' + i + j, sub, material: m, dims: [[500, 700], [400, 400], [700, 500], [300, 600]][j].join('×'), color: ['#c0603a', '#3c5f8f', '#5f7f5a', '#e0c050'][(i + j) % 4] })))); });
    await pg.setViewportSize({ width: 680, height: 1300 }); await pg.screenshot({ path: process.env.KATGFX_SHOT, fullPage: true });
  }
  console.log(`\nKatGfx šviestuvai/paveikslai: ${ok} gerai, ${bad} klaidų`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
