/* KatGfx: plytelių ('tiles') ir grindų ('floor') generatoriai (app/js/katgfx/tiles.js).
   Tikrina: ≥ 12 plytelių variantų (4 raštai × 3 paviršiai) piešiami be klaidų ir skiriasi; determinizmas (tas pats id → tas pats vaizdas,
   kitas id / spalva → kitas); vidutinė spalva centre ≈ hex; siūlės plotis keičia vaizdą; didesnės plytelės → mažiau siūlių linijų;
   6+ grindų variantai; greitis (vid. ms / 128 px miniatiūra ≤ 4); detail() – 3 žemėlapiai 512 px, normalės ne vienspalvės, dispose išvalo.
   Paleidimas: node tests/katgfx-plyteles.js [--shot kelias.png]   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const HARNESS = '<!doctype html><meta charset="utf-8"><body style="margin:8px;background:#fff"><div id="host"></div>' +
  ['vendor/three.min.js', 'js/katgfx/core.js', 'js/katgfx/draw.js', 'js/katgfx/tiles.js'].map((s) => `<script src="/${s}"></script>`).join('') + '</body>';
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__katgfx') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(HARNESS); }
  const p = path.join(root, u);
  if (!p.startsWith(root)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); });
}).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };
const shotArg = process.argv.indexOf('--shot');

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/__katgfx');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.TileGfx, null, { timeout: 30000 });

  // pagalbinės funkcijos puslapyje
  await pg.evaluate(() => {
    const K = N.KatGfx;
    window.mk = (o) => K.normalize(Object.assign({ id: 'T1', cat: 'plytelės', sub: '', name: 'Plytelė', dims: '300×300×9', color: '#d8d4cc', material: '' }, o));
    window.pix = (it, size = 128) => { const c = K.drawThumb(it, size); const x = c.getContext('2d'); return x.getImageData(0, 0, size, size).data; };
    window.hashOf = (d) => { let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i += 1) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
    window.stats = (d) => { let s = 0, s2 = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; s2 += l * l; } const m = s / n; return { mean: m, std: Math.sqrt(Math.max(0, s2 / n - m * m)) }; };
    window.centerAvg = (d, size, frac = 0.3) => { const a = Math.round(size * (0.5 - frac / 2)), b = Math.round(size * (0.5 + frac / 2)); const acc = [0, 0, 0]; let n = 0; for (let y = a; y < b; y++) for (let x = a; x < b; x++) { const i = (y * size + x) * 4; acc[0] += d[i]; acc[1] += d[i + 1]; acc[2] += d[i + 2]; n++; } return acc.map((v) => Math.round(v / n)); };
    // siūlių linijų skaičius: tamsių atkarpų skaičius per kelias eilutes ir stulpelius (vidurkis)
    window.lines = (d, size) => { let tot = 0, cnt = 0; for (const f of [0.31, 0.5, 0.69]) { const r = Math.round(size * f);
      for (const horiz of [true, false]) { let n = 0, inDark = false; for (let t = 0; t < size; t++) { const i = horiz ? (r * size + t) * 4 : (t * size + r) * 4; const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; const dk = l < 110; if (dk && !inDark) n++; inDark = dk; } tot += n; cnt++; } } return tot / cnt; };
  });

  console.log('Registras');
  const reg = await pg.evaluate(() => N.KatGfx.registered());
  chk(reg.includes('tiles') && reg.includes('floor'), 'užregistruoti generatoriai „tiles“ ir „floor“', reg);

  console.log('Plytelių variantai (4 raštai × 3 paviršiai + papildomi)');
  const tv = await pg.evaluate(() => {
    const pats = [['tiesus', 'straight'], ['pusplytė', 'half'], ['eglutė', 'herring'], ['šachmatai', 'checker']];
    const surfs = [['matinė', 'matt', 'plain'], ['blizgi', 'gloss', 'plain'], ['marmuras poliruotas', 'gloss', 'marble']];
    const out = [];
    let n = 0;
    for (const [pw, pk] of pats) for (const [sw, fk, sk] of surfs) {
      const it = mk({ id: 'V' + n++, sub: pw, name: 'Plytelė ' + sw, dims: pk === 'herring' ? '75×300' : '300×600', material: sw, color: '#c9c2b6' });
      const P = N.KatGfx.TileGfx.params(it), d = pix(it);
      out.push({ pw, sw, pattern: P.pattern, finish: P.finish, surface: P.surface, hash: hashOf(d), std: stats(d).std });
    }
    const extra = [
      { sub: 'trečdalio poslinkis', dims: '200×600' }, { sub: 'vertikalus', dims: '75×300', name: 'Metro plytelė blizgi' }, { name: 'Terrazzo plytelė', dims: '600×600' },
      { name: 'Betono imitacijos plytelė', dims: '600×1200' }, { name: 'Zellige plytelė', dims: '100×100' }, { name: 'Stiklo mozaika 23×23', dims: '300×300', color: '#3b7f9a' },
      { name: 'Medžio imitacijos plytelė', dims: '200×1200', color: '#a37a52' }, { sub: 'šachmatai', name: 'Plytelė balta/juoda', dims: '200×200', color: '#f2f2f2/#1e1e1e' },
      { name: 'Plytelė pusiau blizgi, horizontalus klojimas', dims: '300×100' }, { name: 'Akmens masės plytelė granitas', dims: '600×600', color: '#5a5a5a' },
    ];
    extra.forEach((o, i) => { const it = mk(Object.assign({ id: 'E' + i }, o)); const P = N.KatGfx.TileGfx.params(it), d = pix(it); out.push({ pw: o.sub || o.name, pattern: P.pattern, finish: P.finish, surface: P.surface, mosaic: P.mosaic, hex2: P.hex2, hash: hashOf(d), std: stats(d).std }); });
    return out;
  });
  const main12 = tv.slice(0, 12);
  chk(main12.every((v, i) => v.pattern === ['straight', 'half', 'herring', 'checker'][Math.floor(i / 3)]), 'raštai atpažinti iš sub (tiesus, pusplytė, eglutė, šachmatai)', main12.map((v) => v.pattern));
  chk(main12.every((v, i) => v.finish === ['matt', 'gloss', 'gloss'][i % 3] && v.surface === ['plain', 'plain', 'marble'][i % 3]), 'paviršiai atpažinti (matinė, blizgi, marmuras)', main12.map((v) => v.finish + '/' + v.surface));
  chk(new Set(tv.map((v) => v.hash)).size === tv.length, `visi ${tv.length} plytelių variantų skirtingi (pikselių maiša)`);
  chk(tv.every((v) => v.std > 2), 'nė vienas variantas nėra vienspalvis', tv.map((v) => +v.std.toFixed(1)));
  const ex = tv.slice(12);
  chk(ex[0].pattern === 'third' && ex[1].pattern === 'straight' && ex[2].surface === 'terrazzo' && ex[3].surface === 'concrete' && ex[4].surface === 'zellige' && ex[5].mosaic && ex[6].surface === 'wood' && ex[7].pattern === 'checker' && ex[7].hex2 === '#1e1e1e' && ex[8].finish === 'satin' && ex[9].surface === 'stone',
    'papildomi: trečdalis, vertikalus, terrazzo, betonas, zellige, mozaika, medžio imitacija, dviejų spalvų šachmatai, pusiau blizgi, akmuo', ex.map((v) => [v.pattern, v.surface, v.finish, v.mosaic, v.hex2].join('/')));

  console.log('Determinizmas ir spalva');
  const det = await pg.evaluate(() => {
    const a = hashOf(pix(mk({ id: 'D1' }))), a2 = hashOf(pix(mk({ id: 'D1' }))), b2 = hashOf(pix(mk({ id: 'D2' }))), c = hashOf(pix(mk({ id: 'D1', color: '#7a9cc0' })));
    const f1 = hashOf(pix(mk({ id: 'F1', cat: 'grindys', name: 'Laminatas ąžuolas', dims: '1285×192×8', color: '#b8925c' }))), f2 = hashOf(pix(mk({ id: 'F1', cat: 'grindys', name: 'Laminatas ąžuolas', dims: '1285×192×8', color: '#b8925c' })));
    const hex = '#3c7fb0', d = pix(mk({ id: 'C1', name: 'Plytelė matinė', dims: '600×600', color: hex }), 128);
    return { a, a2, b2, c, f1, f2, avg: centerAvg(d, 128), rgb: N.KatGfx.hexToRgb(hex) };
  });
  chk(det.a === det.a2 && det.f1 === det.f2, 'tas pats id → tas pats vaizdas (plytelės ir grindys)');
  chk(det.a !== det.b2, 'kitas id → kitas vaizdas');
  chk(det.a !== det.c, 'kita spalva → kitas vaizdas');
  chk(det.avg.every((v, i) => Math.abs(v - det.rgb[i]) <= 22), `vidutinė spalva centre ${det.avg} ≈ hex ${det.rgb}`);

  console.log('Siūlės ir mastelis');
  const jt = await pg.evaluate(() => {
    const base = { id: 'J1', name: 'Plytelė balta matinė', dims: '200×200', color: '#f0f0f0' };
    const h2 = hashOf(pix(mk(Object.assign({}, base, { name: base.name + ' siūlė 2 mm' })))), h5 = hashOf(pix(mk(Object.assign({}, base, { name: base.name + ' siūlė 6 mm' }))));
    const m2 = stats(pix(mk(Object.assign({}, base, { name: base.name + ' siūlė 2 mm' })))).mean, m6 = stats(pix(mk(Object.assign({}, base, { name: base.name + ' siūlė 6 mm' })))).mean;
    const j2 = N.KatGfx.TileGfx.params(mk(Object.assign({}, base, { name: base.name + ' siūlė 2 mm' }))).joint, j6 = N.KatGfx.TileGfx.params(mk(Object.assign({}, base, { name: base.name + ' siūlė 6 mm' }))).joint;
    const gB = N.KatGfx.TileGfx.params(mk({ id: 'J2', name: 'Plytelė siūlė juoda' })).grout, gW = N.KatGfx.TileGfx.params(mk({ id: 'J3', name: 'Plytelė', color: '#202020' })).grout;
    const cnt = ['100×100', '300×300', '1200×600'].map((dm) => lines(pix(mk({ id: 'S' + dm, name: 'Plytelė balta matinė, siūlė juoda 3 mm', dims: dm, color: '#f2f2f2' }), 256), 256));
    return { h2, h5, m2, m6, j2, j6, gB, gW, cnt };
  });
  chk(jt.j2 === 2 && jt.j6 === 6, `siūlės plotis iš pavadinimo: 2 mm ir 6 mm (${jt.j2}, ${jt.j6})`);
  chk(jt.h2 !== jt.h5 && jt.m6 < jt.m2 - 0.5, `platesnė siūlė keičia vaizdą (vid. šviesumas ${jt.m2.toFixed(1)} → ${jt.m6.toFixed(1)})`);
  chk(jt.gB === '#2a2a2c' && N_lum(jt.gW) > N_lum('#202020'), `siūlės spalva iš pavadinimo („juoda“ → ${jt.gB}); tamsiai plytelei – šviesesnė (${jt.gW})`);
  chk(jt.cnt[0] > jt.cnt[1] && jt.cnt[1] > jt.cnt[2] && jt.cnt[2] >= 1, `didesnės plytelės → mažiau siūlių linijų 256 px miniatiūroje (100: ${jt.cnt[0]}, 300: ${jt.cnt[1]}, 1200×600: ${jt.cnt[2]})`);

  console.log('Grindys');
  const fv = await pg.evaluate(() => {
    const L = [
      { name: 'Laminatas ąžuolas', dims: '1285×192×8', color: '#b8925c' },
      { name: 'Parketlentės eglutė', dims: '600×100×14', color: '#a8794a' },
      { name: 'Parketas prancūziška eglutė', dims: '600×90×14', color: '#c09a68' },
      { sub: 'kvadratai', name: 'Parketas kvadratai', dims: '480×80', color: '#8a6040' },
      { name: 'Vinilinės grindys akmens imitacija', dims: '610×305', color: '#9c9890' },
      { name: 'Vinilinės lentos ąžuolas', dims: '1220×180', color: '#b39066' },
      { name: 'Kiliminė danga', dims: '4000', color: '#6a7480', material: 'poliamidas' },
      { name: 'Kiliminės plytelės', dims: '500×500', color: '#505a64' },
      { name: 'Akmens grindų plytelės travertinas', dims: '600×400', color: '#d9cbb0' },
    ];
    return L.map((o, i) => { const it = mk(Object.assign({ id: 'G' + i, cat: 'grindys' }, o)); const P = N.KatGfx.TileGfx.params(it), d = pix(it); return { name: o.name, type: P.type, kind: P.kind, pattern: P.pattern, surface: P.surface, hash: hashOf(d), std: stats(d).std }; });
  });
  chk(fv[0].type === 'laminate' && fv[0].kind === 'wood' && fv[1].pattern === 'herring' && fv[2].pattern === 'chevron' && fv[3].pattern === 'squares', 'laminatas (lentos), eglutė, prancūziška eglutė, kvadratai', fv.slice(0, 4).map((v) => v.type + '/' + v.pattern));
  chk(fv[4].type === 'vinyl' && fv[4].kind === 'tile' && fv[5].kind === 'wood' && fv[6].kind === 'carpet' && fv[7].kind === 'carpet' && fv[8].type === 'stone' && fv[8].surface === 'stone', 'vinilas (plytelės / lentos), kiliminė danga, akmuo', fv.slice(4).map((v) => v.type + '/' + v.kind + '/' + v.surface));
  chk(new Set(fv.map((v) => v.hash)).size === fv.length && fv.every((v) => v.std > 1.5), `visi ${fv.length} grindų variantai skirtingi ir ne vienspalviai`, fv.map((v) => +v.std.toFixed(1)));

  console.log('Greitis');
  const sp = await pg.evaluate(() => {
    const K = N.KatGfx, names = ['Plytelė matinė', 'Plytelė blizgi pusplytė', 'Marmuro plytelė poliruota', 'Plytelė eglutė', 'Plytelė šachmatai', 'Betono plytelė', 'Terrazzo', 'Zellige', 'Mozaika', 'Medžio imitacijos plytelė'];
    const fl = ['Laminatas ąžuolas', 'Parketas eglutė', 'Parketas prancūziška eglutė', 'Parketas kvadratai', 'Vinilas akmuo', 'Kiliminė danga', 'Akmuo granitas'];
    const dims = ['100×100', '200×200', '300×600', '600×600', '1200×600', '75×300', '1285×192', '600×100'];
    const items = [];
    for (let i = 0; i < 400; i++) { const fl1 = i % 3 === 0; items.push(K.normalize({ id: 'P' + i, cat: fl1 ? 'grindys' : 'plytelės', name: fl1 ? fl[i % fl.length] : names[i % names.length], dims: dims[(i * 7) % dims.length], color: K.rgbToHex([60 + ((i * 37) % 180), 60 + ((i * 53) % 180), 60 + ((i * 97) % 180)]) })); }
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const t0 = performance.now(); for (const it of items) K.drawThumb(it, 128, c); const all = (performance.now() - t0) / items.length;
    const t1 = performance.now(); for (const it of items) K.drawThumb(it, 128, c); const warm = (performance.now() - t1) / items.length;
    const byType = {}; for (const it of items) { const s = performance.now(); K.drawThumb(it, 128, c); const k = it.cat + ':' + it.name; (byType[k] = byType[k] || []).push(performance.now() - s); }
    const worst = Object.entries(byType).map(([k, v]) => [k, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { all, warm, worst };
  });
  chk(sp.all <= 4, `vid. ${sp.all.toFixed(2)} ms / 128 px miniatiūra (400 prekių, su tekstūrų kūrimu); pakartotinai ${sp.warm.toFixed(2)} ms`, sp.worst);
  console.log('    lėčiausi tipai:', sp.worst.map((w) => w[0] + ' ' + w[1] + ' ms').join('; '));

  console.log('Detail (PBR žemėlapiai + 3D)');
  const dt = await pg.evaluate(async () => {
    const res = [];
    for (const o of [{ id: 'X1', name: 'Zellige plytelė', dims: '100×100', color: '#2f6f73' }, { id: 'X2', cat: 'grindys', name: 'Parketas eglutė', dims: '600×100', color: '#a8794a' }, { id: 'X3', cat: 'grindys', name: 'Kiliminė danga', color: '#6a7480' }]) {
      const it = mk(o), host = document.createElement('div'), g = N.KatGfx.generator(it); document.body.append(host);
      const h = g.detail(host, it, N.KatGfx.R);
      await new Promise((r) => setTimeout(r, 300));
      const maps = [...host.querySelectorAll('canvas[data-map]')].map((c) => ({ role: c.dataset.map, w: c.width, h: c.height }));
      const nd = h.maps.normal.getContext('2d').getImageData(0, 0, 512, 512).data;
      const uniq = new Set(); for (let i = 0; i < nd.length; i += 4 * 97) uniq.add(nd[i] + ',' + nd[i + 1] + ',' + nd[i + 2]);
      const nStd = stats(nd).std, aStd = stats(h.maps.albedo.getContext('2d').getImageData(0, 0, 512, 512).data).std, rStd = stats(h.maps.roughness.getContext('2d').getImageData(0, 0, 512, 512).data).std;
      let glPix = null;
      if (h.webgl) { const c3 = host.querySelector('canvas[data-map="preview"]'); const t = document.createElement('canvas'); t.width = t.height = 64; const x = t.getContext('2d'); x.drawImage(c3, 0, 0, 64, 64); glPix = stats(x.getImageData(0, 0, 64, 64).data).std; }
      const shot = o.id === 'X1';
      if (!shot) h.dispose();
      res.push({ id: o.id, maps, uniq: uniq.size, nStd, aStd, rStd, webgl: h.webgl, glPix, left: shot ? -1 : host.querySelectorAll('canvas').length, h: shot ? h : null });
      if (shot) window._keep = h;
    }
    return res.map((r) => Object.assign(r, { h: undefined }));
  });
  for (const r of dt) {
    const roles = r.maps.map((m) => m.role).sort().join(',');
    chk(['albedo', 'normal', 'roughness'].every((k) => r.maps.some((m) => m.role === k && m.w === 512 && m.h === 512)), `${r.id}: trys 512 px žemėlapiai (${roles})`);
    chk(r.uniq > 20 && r.nStd > 1, `${r.id}: normalių žemėlapis ne vienspalvis (${r.uniq} skirtingų spalvų imtyje, σ ${r.nStd.toFixed(1)})`);
    chk(r.aStd > 1 && r.rStd > 0.5, `${r.id}: spalvos σ ${r.aStd.toFixed(1)}, šiurkštumo σ ${r.rStd.toFixed(1)}`);
    console.log(`    ${r.id}: WebGL ${r.webgl ? 'veikia (peržiūros σ ' + (r.glPix || 0).toFixed(1) + ')' : 'nepasiekiamas – rodomi tik žemėlapiai'}`);
    if (r.left >= 0) chk(r.left === 0, `${r.id}: dispose() pašalino visus canvas`);
  }
  if (shotArg > 0) {
    await pg.evaluate(() => { // kontaktinis lapas peržiūrai
      const K = N.KatGfx, host = document.createElement('div'); host.id = 'sheet'; host.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;width:1180px'; document.body.prepend(host);
      const L = ['Plytelė matinė|tiesus|300×600|#c9c2b6', 'Plytelė blizgi|pusplytė|300×600|#c9c2b6', 'Marmuras poliruotas|tiesus|600×1200|#efece6', 'Plytelė|eglutė|75×300|#6f8f7a', 'Plytelė balta/juoda|šachmatai|200×200|#f2f2f2/#1e1e1e', 'Plytelė|trečdalio poslinkis|200×600|#b0a898',
        'Metro plytelė blizgi|vertikalus|75×300|#e9ecea', 'Terrazzo plytelė||600×600|#e4ddd2', 'Betono imitacija||600×1200|#9a9894', 'Zellige plytelė||100×100|#2f6f73', 'Stiklo mozaika||300×300|#3b7f9a', 'Medžio imitacijos plytelė||200×1200|#a37a52',
        'Juodas marmuras||600×600|#1f1f22', 'Plytelė siūlė juoda 5 mm||200×200|#f2f2f2', 'Akmens masė granitas||600×600|#5a5a5a', 'Plytelė 1200×600||1200×600|#cfc8bd'];
      const F = ['Laminatas ąžuolas||1285×192|#b8925c', 'Parketlentės eglutė||600×100|#a8794a', 'Parketas prancūziška eglutė||600×90|#c09a68', 'Parketas|kvadratai|480×80|#8a6040', 'Vinilinės grindys akmuo||610×305|#9c9890', 'Vinilinės lentos ąžuolas||1220×180|#b39066', 'Kiliminė danga||4000|#6a7480', 'Kiliminės plytelės||500×500|#505a64', 'Akmens plytelės travertinas||600×400|#d9cbb0'];
      [...L.map((s) => ['plytelės', s]), ...F.map((s) => ['grindys', s])].forEach(([cat, s], i) => { const [name, sub, dims, color] = s.split('|'); const it = K.normalize({ id: 'Z' + i, cat, sub, name, dims, color }); const c = K.drawThumb(it, 128, document.createElement('canvas')); c.title = name; host.append(c); });
    });
    await pg.screenshot({ path: process.argv[shotArg + 1] || 'katgfx-plyteles.png', fullPage: true });
  }
  await pg.evaluate(() => window._keep && window._keep.dispose());

  // Vizualinė patikra (pavyzdinio katalogo prekės): laminato sandūros, „akmens masė“ su medžio imitacija, mikrocementas, kamštis, šešiakampės, penny
  const vq = await pg.evaluate(() => {
    const K = N.KatGfx, T = K.TileGfx, lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const it = (cat, sub, name, dims, color, material) => K.normalize({ id: 'VQ-' + name, cat, sub, name, dims, color, material });
    const lam = it('grindys', 'laminatas', 'Laminatas „Natūralus ąžuolas“ 8 mm AC4', '1380×193×8', '#b8925c', 'laminatas, ąžuolo imitacija, matinis');
    // kiekviena lentų eilės išilginė sandūra matoma: eilučių vid. šviesumo įdubos (≥ 3) ties kas 193 mm
    const S = 256, d = pix(lam, S), row = []; for (let y = 0; y < S; y++) { let m = 0; for (let x = 0; x < S; x++) m += lum(d, (y * S + x) * 4); row.push(m / S); }
    // sandūros eilutė: ≥ 60 % pločio pikselių tamsesni už pikselius 2 px aukščiau ir žemiau (gretimos eilutės sujungiamos)
    let dips = 0, prev = false; for (let y = 2; y < S - 2; y++) { let c = 0; for (let x = 0; x < S; x++) { const l = lum(d, (y * S + x) * 4); if (l < lum(d, ((y - 2) * S + x) * 4) - 5 && l < lum(d, ((y + 2) * S + x) * 4) - 5) c++; } const on = c / S >= 0.6; if (on && !prev) dips++; prev = on; }
    // galų sandūros ne tamsesnės už išilgines (nėra pavienių tamsių brūkšnių): tamsiausias pikselis viso vaizdo ≥ tamsiausio išilginės sandūros eilutėje − 25
    const expectRows = Math.floor(1200 / 193);
    const tiles = [it('plytelės', 'grindų plytelės', 'Plytelė „Ąžuolo lenta“ 20×120', '200×1200×9', '#b8925c', 'akmens masė, medžio imitacija, struktūrinė, siūlė 2 mm ruda'),
      it('grindys', 'mikrocementas', 'Mikrocemento grindų sistema „Šviesiai pilka“', '1000×1000×3', '#bdb8b0', 'mikrocementas, matinis, lakuotas'),
      it('grindys', 'kamštinė danga', 'Kamštinė grindų danga „Natūrali“', '905×295×10', '#c49a6c', 'kamštis, lakuotas'),
      it('plytelės', 'šešiakampės', 'Šešiakampė plytelė „Korys“ balta 20×23', '200×230×9', '#f0eee8', 'akmens masė, matinė, šešiakampis, siūlė 3 mm pilka'),
      it('plytelės', 'mozaika', 'Mozaika keraminė „Penny“ apskrita', '300×300×6', '#e8e3d8', 'keramika, matinė, mozaika apskritimai ø20, siūlė 2 mm pilka')].map((x) => { const P = T.params(x); return { name: x.name, kind: P.kind, surface: P.surface, pattern: P.pattern, joint: P.joint, type: P.type }; });
    // mikrocementas: nėra tiesių siūlių – stulpelių ir eilučių vid. šviesumo šuoliai maži
    const mc = pix(K.normalize({ id: 'VQ-mc', cat: 'grindys', sub: 'mikrocementas', name: 'Mikrocemento grindys', dims: '1000×1000×3', color: '#bdb8b0', material: 'mikrocementas' }), S);
    let jump = 0; const col = []; for (let x = 0; x < S; x++) { let m = 0; for (let y = 0; y < S; y++) m += lum(mc, (y * S + x) * 4); col.push(m / S); } for (let x = 1; x < S; x++) jump = Math.max(jump, Math.abs(col[x] - col[x - 1]));
    return { dips, expectRows, tiles, jump };
  });
  chk(vq.dips >= vq.expectRows - 1, `laminatas: matomos visos išilginės lentų sandūros (${vq.dips} įdubos, tikėtina ≈ ${vq.expectRows})`, vq);
  chk(vq.tiles[0].kind === 'wood' && vq.tiles[0].surface === 'wood', '„akmens masė, medžio imitacija“ – medžio paviršius (ne akmuo)', vq.tiles[0]);
  chk(vq.tiles[1].type === 'seamless' && vq.tiles[1].surface === 'concrete' && vq.tiles[1].joint === 0 && vq.jump < 4, `mikrocementas – vientisa danga be siūlių (didž. stulpelių šuolis ${vq.jump.toFixed(1)})`, vq.tiles[1]);
  chk(vq.tiles[2].type === 'cork' && vq.tiles[2].surface === 'cork' && vq.tiles[2].kind !== 'wood', 'kamštinė danga – kamščio tekstūra, ne medžio lentos', vq.tiles[2]);
  chk(vq.tiles[3].pattern === 'hex' && vq.tiles[4].pattern === 'penny', 'šešiakampės ir „penny“ mozaika – atitinkamas raštas', vq.tiles.slice(3));
  chk(errs.length === 0, 'naršyklės klaidų nėra', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`\nKatGfx plytelės ir grindys: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

function N_lum(h) { const n = parseInt(String(h).slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; }
