/* Katalogo grafika: dažų ir parametrinių šablonų (santechnika, durys, baldai, tekstilė, dekoras, sodas) generatorių testas.
   Tikrina: dažų kortelės spalva centre ±3 nuo HEX; NCS „S 2030-Y90R“ → rausvai geltona; blizgumo žymos; kambario peržiūra
   (dienos / vakaro variantai, šešėlinė siena tamsesnė, vakaras šiltesnis, dispose išvalo); ≥ 30 šablonų variantų be klaidų ir ne tušti;
   plačios durys (1000 mm) platesnės už siauras (700 mm); determinizmas; greitis (vid. ms / miniatiūra 128 px). Playwright, listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><meta charset="utf-8"><body></body>'); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/plain' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: ok ? '' : JSON.stringify(info).slice(0, 900) });

const VARIANTS = [
  // santechnika
  ['sanitary', 'unitazai pakabinami', 'Pakabinamas unitazas', '360×350×520', 'balta', 'keramika'],
  ['sanitary', 'unitazai pastatomi', 'Pastatomas unitazas su bakeliu', '360×780×650', '', 'keramika'],
  ['sanitary', 'praustuvai ant spintelės', 'Praustuvas su spintele', '800×850×460', 'ąžuolas', 'mediena'],
  ['sanitary', 'praustuvai pakabinami', 'Pakabinamas praustuvas', '600×160×450', '', 'keramika'],
  ['sanitary', 'praustuvai ant stalviršio', 'Apvalus praustuvas ant stalviršio', 'Ø420×140', '', 'keramika'],
  ['sanitary', 'vonios', 'Stačiakampė vonia', '1700×560×750', '', 'akrilas'],
  ['sanitary', 'vonios laisvai pastatomos', 'Ovali laisvai pastatoma vonia', '1650×600×750', '', 'akmens masė'],
  ['sanitary', 'dušo kabinos', 'Dušo kabina 90', '900×2000×900', '', 'stiklas, chromas'],
  ['sanitary', 'dušo padėklai', 'Dušo padėklas', '900×900×40', '', 'akrilas'],
  ['sanitary', 'dušo sienelės', 'Stiklo sienelė walk-in', '1000×2000', '', 'stiklas, juoda'],
  ['sanitary', 'maišytuvai', 'Praustuvo maišytuvas', '150×170', '', 'chromas'],
  ['sanitary', 'maišytuvai', 'Virtuvės maišytuvas aukštu snapu', '220×380', '', 'juoda matinė'],
  ['sanitary', 'maišytuvai', 'Dušo maišytuvas sieninis', '300×220', '', 'žalvaris'],
  ['sanitary', 'rankšluosčių džiovintuvai', 'Rankšluosčių džiovintuvas', '500×800', '', 'chromas'],
  ['sanitary', 'veidrodžiai', 'Veidrodis su LED', '800×700', '', 'stiklas'],
  // durys
  ['doors', 'vidaus durys', 'Durys baltos 2 plokštės', '800×2000', 'balta', 'dažyta MDF'],
  ['doors', 'vidaus durys', 'Durys 4 plokštės', '800×2000', '', 'ąžuolo lukštas'],
  ['doors', 'vidaus durys', 'Durys su stiklu, rozetė', '800×2000', 'S 0502-Y', 'dažyta'],
  ['doors', 'stumdomos durys', 'Stumdomos durys minimalistinė rankena', '900×2100', '', 'mediena'],
  ['doors', 'vidaus durys', 'Stiklinės durys', '800×2000', '', 'grūdintas stiklas'],
  ['doors', 'lauko durys', 'Lauko durys šarvuotos', '900×2100', '#3a3d42', 'plienas'],
  // baldai
  ['furniture', 'sofos', 'Sofa trivietė', '2200×950×850', '#7b8790', 'audinys'],
  ['furniture', 'foteliai', 'Fotelis', '800×850×900', '#7a4b32', 'oda'],
  ['furniture', 'kėdės', 'Valgomojo kėdė', '450×520×850', '', 'ąžuolas'],
  ['furniture', 'stalai', 'Valgomojo stalas', '1800×900×750', '', 'ąžuolas'],
  ['furniture', 'stalai', 'Apvalus stalas', 'Ø1100×1100×750', '#f0efea', 'laminatas'],
  ['furniture', 'spintos', 'Drabužių spinta su veidrodžiu', '1500×600×2200', 'balta', 'LMDP'],
  ['furniture', 'komodos', 'Komoda 4 stalčiai', '800×450×900', '', 'riešutas'],
  ['furniture', 'lovos', 'Dvigulė lova', '1600×2100×1000', '#9a8f84', 'audinys'],
  ['furniture', 'lentynos', 'Knygų lentyna', '800×300×1800', '', 'mediena'],
  ['furniture', 'tv spintelės', 'TV spintelė', '1600×400×500', '#333336', 'matinė'],
  ['furniture', 'rašomieji stalai', 'Rašomasis stalas', '1200×600×750', 'balta', 'metalas'],
  // tekstilė
  ['textile', 'kilimai', 'Kilimas vienspalvis', '160×230', 'smėlio', 'vilna'],
  ['textile', 'kilimai', 'Kilimas juostos', '1600×2300', '#5a6b7a', 'medvilnė'],
  ['textile', 'kilimai', 'Kilimas geometrinis', '2000×3000', '#c9a77a', 'poliesteris'],
  ['textile', 'kilimai', 'Berberų kilimas rombai', '1700×2400', '#efe8da', 'vilna'],
  ['textile', 'kilimai apvalūs', 'Apvalus kilimas', 'Ø1500', '#8a9a7a', 'džiutas'],
  ['textile', 'užuolaidos', 'Lininės užuolaidos', '1400×2600', '#d8d0c0', 'linas'],
  ['textile', 'pagalvėlės', 'Dekoratyvinė pagalvėlė', '450×450', '#6d4e7a', 'aksomas'],
  ['textile', 'patalynė', 'Patalynės komplektas', '2000×2200', '#c7d1d9', 'medvilnė'],
  ['textile', 'rankšluosčiai', 'Rankšluosčių rinkinys', '500×900', '#e9e4dc', 'medvilnė'],
  // dekoras
  ['decor', 'vazos', 'Keraminė vaza', '160×300', '#6f8a8a', 'keramika blizgi'],
  ['decor', 'vazos', 'Aukšta stiklinė vaza', '120×450', '#a8c4c8', 'stiklas'],
  ['decor', 'žvakidės', 'Žvakidė', '100×250', '', 'žalvaris'],
  ['decor', 'veidrodžiai', 'Apvalus veidrodis su rėmu', 'Ø600', '#b8924a', 'metalas'],
  ['decor', 'laikrodžiai', 'Sieninis laikrodis', 'Ø400', '', 'ąžuolas'],
  ['decor', 'augalai', 'Monstera vazone', '350×900', '', 'keramika'],
  ['decor', 'krepšiai', 'Pintas krepšys', '400×350', '', 'jūrų žolė'],
  ['decor', 'pagalvės', 'Pagalvė dryžiai', '500×500', '#2f4f6f', 'linas'],
  ['decor', 'veidrodžiai', 'Apvalus veidrodis', 'Ø800×25', '', ''], // apvalus: antrasis skaičius – storis, ne aukštis
  ['decor', 'laikrodžiai', 'Laikrodis', 'Ø300×40', '', 'metalas'],
  ['textile', 'kilimai apvalūs', 'Apvalus kilimas', 'Ø2000×12', '#b0a080', 'vilna'],
  // sodas
  ['garden', 'lauko baldai', 'Lauko kėdė', '550×600×850', '', 'tikmedis'],
  ['garden', 'lauko baldai', 'Lauko stalas', '1600×900×740', '#3a3c3f', 'aliuminis'],
  ['garden', 'lauko baldai', 'Gultas', '700×1950×350', '#8a7a64', 'ratanas'],
  ['garden', 'vazonai', 'Betoninis vazonas', '500×450', '', 'betonas'],
  ['garden', 'lauko šviestuvai', 'Stulpelio šviestuvas', '160×700', '', 'aliuminis'],
  ['garden', 'grilis', 'Anglių grilis', '570×950', '', 'emaliuotas plienas'],
  ['garden', 'šiltnamiai', 'Šiltnamis', '3000×2000×2200', '', 'polikarbonatas, aliuminis'],
  ['garden', 'trinkelės', 'Trinkelės eglutė', '200×100×60', '#9a948a', 'betonas'],
  ['garden', 'trinkelės', 'Trinkelės pusplytė', '200×100×60', '#7a6a5a', 'betonas'],
  ['garden', 'tvoros', 'Tvoros segmentas 3D', '2500×1530', '#3c4a3c', 'cinkuotas plienas'],
  ['garden', 'tvoros', 'Tvora horizontalios lamelės', '1800×1500', '', 'mediena'],
  ['garden', 'augalai', 'Tuja', '800×2000', '', ''],
  ['garden', 'augalai', 'Medis', '2500×4000', '', ''],
  ['garden', 'augalai', 'Žydintis krūmas hortenzija', '1000×1000', '', ''],
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  for (const f of ['core.js', 'draw.js', 'paint-templates.js']) await pg.addScriptTag({ url: '/js/katgfx/' + f });
  const r = await pg.evaluate((VARIANTS) => {
    const K = N.KatGfx, errors = [];
    const reportErr = N.reportError; N.reportError = (m, e) => errors.push(m + ': ' + (e && e.message)); void reportErr;
    const mk = (o) => K.normalize(o);
    const canvas = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });
    const draw = (it, size = 128) => K.drawThumb(it, size, canvas(size));
    const hashOf = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) | 0; return h; };
    const avg = (c, x, y, w, h) => { const d = c.getContext('2d').getImageData(x, y, w, h).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } const n = d.length / 4; return s.map((v) => v / n); };
    const stats = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let mn = 765, mx = 0; const set = new Set(); for (let i = 0; i < d.length; i += 4 * 3) { const v = d[i] + d[i + 1] + d[i + 2]; mn = Math.min(mn, v); mx = Math.max(mx, v); set.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)); } return { range: mx - mn, colors: set.size }; };
    const res = { reg: K.registered() };

    // ---- Dažai: kortelė
    const paints = [
      mk({ id: 'D1', cat: 'Dažai', sub: 'interjero dažai', name: 'Sienų dažai', color: '#4a7a9c', material: 'matiniai' }),
      mk({ id: 'D2', cat: 'Dažai', sub: 'interjero dažai', name: 'Lubų dažai', color: '#f2efe6', material: 'visiškai matiniai' }),
      mk({ id: 'D3', cat: 'Dažai', sub: 'dažai', name: 'Medžio dažai', color: '#a8403a', material: 'blizgūs' }),
      mk({ id: 'D4', cat: 'Dažai', sub: 'dažai', name: 'Virtuvės dažai', color: 'S 2030-Y90R', material: 'pusiau matiniai' }),
      mk({ id: 'D5', cat: 'Dažai', sub: 'dažai', name: 'Durų emalė', color: '#1d2b3a', material: 'pusiau blizgūs' }),
    ];
    res.card = paints.map((it) => { const c = draw(it, 128); const a = avg(c, 60, 60, 8, 8); const e = K.hexToRgb(it.hex); return { id: it.id, hex: it.hex, avg: a.map(Math.round), d: Math.max(...a.map((v, i) => Math.abs(v - e[i]))) }; });
    const ncs = paints[3]; res.ncs = { hex: ncs.hex, rgb: K.hexToRgb(ncs.hex) };
    // blizgumo lygis matomas kortelėje: blizgaus kortelės viršutinis kairys kampas šviesesnis už spalvą, matinio – ne
    const g3 = draw(paints[2]), m1 = draw(paints[0]);
    const corner = (c, it) => { const a = avg(c, 21, 15, 6, 6), e = K.hexToRgb(it.hex); return a.reduce((s, v, i) => s + v - e[i], 0) / 3; };
    res.glossCorner = { blizgus: corner(g3, paints[2]), matinis: corner(m1, paints[0]) };
    const tinkas = mk({ id: 'T1', cat: 'tinkas', sub: 'dekoratyvinis tinkas', name: 'Dekoratyvinis tinkas', color: '#d8c7a6', material: 'struktūrinis' });
    res.tinkas = { cat: tinkas.cat, avg: avg(draw(tinkas), 50, 40, 28, 28).map(Math.round), hex: K.hexToRgb(tinkas.hex) };

    // ---- Dažai: kambario peržiūra
    const host = document.createElement('div'); document.body.appendChild(host);
    const t0 = performance.now(); const det = K.generator(paints[0]).detail(host, paints[0]); res.detailMs = performance.now() - t0;
    const cv = host.querySelectorAll('canvas'); res.detailN = cv.length; res.detailSize = cv.length ? [cv[0].width, cv[0].height] : null;
    res.captions = [...host.querySelectorAll('figcaption')].map((x) => x.textContent);
    if (cv.length === 2) {
      const day = cv[0], eve = cv[1];
      // kairė siena (su langu, šešėlinė) prie kampo vs dešinė siena (apšviesta)
      const L = avg(day, 230, 300, 30, 40), Rr = avg(day, 380, 300, 30, 40), cornerA = avg(day, 292, 300, 8, 40);
      res.room = { left: L.map(Math.round), right: Rr.map(Math.round), corner: cornerA.map(Math.round) };
      const sumL = L[0] + L[1] + L[2], sumR = Rr[0] + Rr[1] + Rr[2]; res.room.shadowDarker = sumL < sumR;
      res.room.cornerDarker = cornerA.reduce((a, v) => a + v, 0) < sumR;
      const eR = avg(eve, 380, 260, 40, 40), dR = Rr; res.room.warmEve = eR[0] / Math.max(1, eR[2]) > dR[0] / Math.max(1, dR[2]);
      res.room.hue = (() => { const e = K.hexToRgb(paints[0].hex); return dR[2] > dR[0] && e[2] > e[0]; })(); // mėlyna siena lieka mėlyna
      // blizgumas keičia atspindį: blizgios sienos maksimalus šviesumas dešinėje sienoje didesnis
      const peak = (hex, gi) => { const c = K.paintRoom(hex, gi, 'day', 256); const d = c.getContext('2d').getImageData(160, 90, 80, 80).data; let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i] + d[i + 1] + d[i + 2]); return m; };
      res.room.peakMatt = peak('#4a7a9c', 0); res.room.peakGloss = peak('#4a7a9c', 3);
    }
    det.dispose(); res.afterDispose = host.querySelectorAll('canvas').length + host.children.length;

    // ---- Šablonai
    const items = VARIANTS.map((v, i) => mk({ id: 'V' + i, cat: v[0], sub: v[1], name: v[2], dims: v[3], color: v[4], material: v[5] }));
    res.variants = items.map((it) => { const before = errors.length; let ok = true, st = null; try { const c = draw(it, 128); st = stats(c); } catch (e) { ok = false; errors.push(it.name + ': ' + e.message); } return { name: it.name, cat: it.cat, ok: ok && errors.length === before, st }; });
    res.catsCovered = [...new Set(items.map((i) => i.cat))];
    // kraštiniai matmenys (tušti, nuliniai, labai maži / dideli, apvalūs su storiu) – visiems variantams, 64 ir 128 px
    const EDGE = ['', '0', '1×1', '1×1×1', 'Ø800×25', 'Ø10', '5×90000×3', '90000×5', '100000×100000×100000', 'Ø1500×1×1'];
    const before = errors.length; let fuzzN = 0;
    for (const v of VARIANTS) for (const dm of EDGE) for (const sz of [64, 128]) { try { draw(mk({ id: 'F' + fuzzN, cat: v[0], sub: v[1], name: v[2], dims: dm, color: v[4], material: v[5] }), sz); } catch (e) { errors.push('fuzz ' + v[2] + ' ' + dm + ': ' + e.message); } fuzzN++; }
    res.fuzz = { n: fuzzN, errs: errors.slice(before, before + 10), cnt: errors.length - before };
    errors.length = before;
    const mir = mk({ id: 'M800', cat: 'Dekoras', sub: 'veidrodžiai', name: 'Veidrodis', dims: 'Ø800×25' }), mc = draw(mir, 128); const md = mc.getContext('2d').getImageData(0, 0, 128, 128).data;
    let x0 = 128, x1 = 0, y0 = 128, y1 = 0; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4; if (md[i + 2] - md[i] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    res.mirror = { w: x1 - x0, h: y1 - y0, dims: mir.dims };
    // detail (512 px) ir dispose kiekvienai kategorijai
    res.details = ['sanitary', 'doors', 'furniture', 'textile', 'decor', 'garden'].map((cat) => { const it = items.find((x) => x.cat === cat), h = document.createElement('div'); document.body.appendChild(h); const before = errors.length; const d = K.generator(it).detail(h, it); const n = h.querySelectorAll('canvas').length, w = h.querySelector('canvas').width; d.dispose(); const left = h.children.length; h.remove(); return { cat, n, w, left, ok: errors.length === before }; });

    // ---- Durys: plotis miniatiūroje
    const doorW = (w) => { const it = mk({ id: 'DW', cat: 'Durys', sub: 'vidaus durys', name: 'Durys', dims: w + '×2000', color: '#2a2a2a', material: 'dažyta' }); const c = draw(it, 128); const d = c.getContext('2d').getImageData(0, 64, 128, 1).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 80 && d[i + 1] < 80 && d[i + 2] < 80) n++; return n; };
    res.door700 = doorW(700); res.door1000 = doorW(1000);

    // ---- Determinizmas
    const pick = [items[0], items[16], items[21], items[33], items[41], items[57], paints[3]];
    res.det = pick.map((it) => { const a = hashOf(draw(it)), b2 = hashOf(draw(it)); const other = Object.assign({}, it, { id: it.id + 'z' }); const c2 = hashOf(draw(other)); const col2 = mk(Object.assign({}, it, { cat: it.catRaw, dims: it.dimsRaw, color: '#20a050' })); const c3 = hashOf(draw(col2)); return { name: it.name, same: a === b2, diffColor: a !== c3, diffId: a !== c2 }; });

    // ---- Greitis
    const all = items.concat(paints), c128 = canvas(128); for (let i = 0; i < all.length; i++) K.drawThumb(all[i], 128, c128); // įšilimas
    const per = {}; const rounds = 6, t1 = performance.now();
    for (let rr = 0; rr < rounds; rr++) for (const it of all) { const s0 = performance.now(); K.drawThumb(Object.assign({}, it, { id: it.id + '-' + rr }), 128, c128); const dt = performance.now() - s0; (per[it.cat] = per[it.cat] || []).push(dt); }
    c128.getContext('2d').getImageData(0, 0, 1, 1);
    res.ms = (performance.now() - t1) / (rounds * all.length);
    res.perCat = Object.fromEntries(Object.entries(per).map(([k, v]) => [k, +(v.reduce((a, x) => a + x, 0) / v.length).toFixed(2)]));
    // ---- Vizualinė patikra (pavyzdinio katalogo prekės)
    const L8 = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const px = (it, S = 128) => draw(it, S).getContext('2d').getImageData(0, 0, S, S).data;
    { // praustuvas su anga maišytuvui: matomas ne tik maišytuvas – plataus kontūro / šešėlio linija su kontrastu fonui
      const it = mk({ id: 'SAN-005', cat: 'Santechnika', sub: 'praustuvas', name: 'Praustuvas 600 su anga maišytuvui', dims: '600×170×460', color: '#f4f4f1', material: 'keramika, balta' });
      const d = px(it); let ext = 0, minD = 0;
      for (let y = 8; y < 77; y++) { const bg = L8(d, (y * 128 + 2) * 4); let x0 = 999, x1 = -1; for (let x = 4; x < 124; x++) { const dl = bg - L8(d, (y * 128 + x) * 4); if (dl > 25) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } minD = Math.max(minD, dl); } if (x1 > x0) ext = Math.max(ext, x1 - x0); }
      res.basin = { ext, minD: Math.round(minD) };
    }
    { // virtuvinė plautuvė: metalo spalvos (neutralūs vidutinio šviesumo) pikseliai, ne balta keramika
      const it = mk({ id: 'SAN-020', cat: 'Santechnika', sub: 'plautuvė', name: 'Virtuvinė plautuvė 780×500 nerūdijantis plienas', dims: '780×200×500', color: '#c9ccd1', material: 'nerūdijantis plienas, šlifuotas' });
      const d = px(it); let met = 0; for (let i = 0; i < d.length; i += 4) { const l = L8(d, i), sat = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); if (l > 70 && l < 200 && sat < 18) met++; }
      const wall = mk(Object.assign({}, { id: 'SAN-020', cat: 'Santechnika', sub: 'praustuvas', name: 'Praustuvas', dims: '780×200×500', color: '#c9ccd1', material: 'nerūdijantis plienas, šlifuotas' }));
      res.sink = { metalFrac: +(met / (128 * 128)).toFixed(3), differsFromBasin: hashOf(draw(it)) !== hashOf(draw(wall)) };
    }
    { // chromuotas žalvaris – chromo (neutrali) spalva, ne žalvario geltona
      const it = mk({ id: 'SAN-012', cat: 'Santechnika', sub: 'maišytuvas', name: 'Praustuvo maišytuvas chromas', dims: '50×160×120', color: '#c9ccd1', material: 'žalvaris, chromuotas' });
      const d = px(it); let rb = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (L8(d, i) < 190) { rb += d[i] - d[i + 2]; n++; } res.chrome = { rMinusB: +(rb / Math.max(1, n)).toFixed(1), n };
    }
    // baldai: matmenys P×A×G (kaip pavyzdiniame kataloge) – aukšta spinta / lentyna / kėdė stovi, o ne guli
    const bbox = (it) => { const d = px(it), bg = (y) => L8(d, (y * 128 + 1) * 4); let x0 = 128, x1 = 0, y0 = 128, y1 = 0; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4; if (Math.abs(L8(d, i) - bg(y)) > 45) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return { w: x1 - x0, h: y1 - y0 }; };
    res.furn = [
      ['BAL-017', 'lentyna', 'Lentyna „Kopėčios“ 5 lentynos', '800×1800×350', '#1d1d1f', 'metalas, juodas'],
      ['BAL-007', 'kėdė', 'Valgomojo kėdė minkšta „Aksomas“ terakota', '500×830×560', '#b5653f', 'aksomas, metalinės kojos'],
      ['BAL-008', 'kėdė', 'Baro kėdė „Aukšta“ juoda', '420×1000×450', '#1d1d1f', 'metalas, juodas matinis'],
      ['T-SP', 'spintos', 'Spinta', '1000×600×2100', '#5a4a3a', 'MDF'], // P×G×A tvarka taip pat atpažįstama
    ].map(([id, sub, name, dims, color, material]) => Object.assign({ id }, bbox(mk({ id, cat: 'Baldai', sub, name, dims, color, material }))));
    { // sodas: pavėsinė – ne vazonas (be augalo žalumos); terasos lentos – visas laukas lentų spalvos
      const pg2 = mk({ id: 'SOD-006', cat: 'Sodas', sub: 'pavėsinė', name: 'Pavėsinė „Pergolė“ 3000×3000', dims: '3000×2400×3000', color: '#383e42', material: 'aliuminis, antracitas, lamelės' });
      const d = px(pg2); let green = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 25 && d[i + 1] > d[i + 2] + 10) green++;
      const dk = mk({ id: 'SOD-007', cat: 'Sodas', sub: 'terasos lentos', name: 'Kompozitinės terasos lentos 145×22', dims: '4000×145×22', color: '#7d5b3e', material: 'kompozitas, ruda, rievėta' });
      const a = avg(draw(dk), 0, 0, 128, 128), e = K.hexToRgb(dk.hex);
      res.garden = { pergolaGreen: green, deck: a.map(Math.round), deckD: Math.max(...a.map((v, i) => Math.abs(v - e[i]))) };
    }
    res.errors = errors;
    return res;
  }, VARIANTS);

  chk(['paint', 'sanitary', 'doors', 'furniture', 'textile', 'decor', 'garden'].every((c) => r.reg.includes(c)), 'Registruoti 7 generatoriai (paint, sanitary, doors, furniture, textile, decor, garden)', r.reg);
  chk(r.card.every((c) => c.d <= 3), 'Dažų kortelė: spalva centre ±3 nuo HEX', r.card);
  const [nr, ng, nb] = r.ncs.rgb;
  const hue = (() => { const mx = Math.max(nr, ng, nb), mn = Math.min(nr, ng, nb); return mx === nr ? (60 * (ng - nb)) / Math.max(1, mx - mn) : -1; })();
  chk(nr > ng && ng >= nb && nr - nb > 40 && hue >= 0 && hue < 60, `NCS „S 2030-Y90R“ → rausvai geltona (R > G ≥ B, atspalvis ${hue.toFixed(0)}° tarp raudonos ir geltonos)`, r.ncs);
  chk(r.card.find((c) => c.id === 'D4').d <= 3, 'NCS kortelės spalva centre ±3', r.card[3]);
  chk(r.glossCorner.blizgus > 15 && Math.abs(r.glossCorner.matinis) < 3, 'Blizgumas matomas kortelėje (blizgūs – atspindys, matiniai – ne)', r.glossCorner);
  chk(r.tinkas.cat === 'paint' && r.tinkas.avg.every((v, i) => Math.abs(v - r.tinkas.hex[i]) <= 8), 'Tinkas: kategorija „paint“, reljefas nekeičia vidutinės spalvos (±8)', r.tinkas);
  chk(r.detailN === 2 && r.detailSize[0] === 512 && r.captions.length === 2 && /5500/.test(r.captions[0]) && /2700/.test(r.captions[1]), 'Kambario peržiūra: 2 variantai po 512 px (diena ~5500 K, vakaras 2700 K)', { n: r.detailN, s: r.detailSize, c: r.captions });
  chk(r.room && r.room.shadowDarker && r.room.cornerDarker, 'Šešėlinė siena tamsesnė, kampe sutemimas', r.room);
  chk(r.room && r.room.warmEve && r.room.hue, 'Vakaro šviesa šiltesnė, sienos atspalvis išlieka', r.room);
  chk(r.room && r.room.peakGloss > r.room.peakMatt + 20, 'Blizgumas didina atspindžio ryškumą', r.room);
  chk(r.afterDispose === 0, 'Peržiūra: dispose() išvalo DOM', r.afterDispose);
  chk(r.variants.length >= 30 && r.catsCovered.length === 6, `Šablonų variantų: ${r.variants.length} per ${r.catsCovered.length} kategorijas`, r.catsCovered);
  const bad = r.variants.filter((v) => !v.ok || !v.st || v.st.range < 60 || v.st.colors < 6);
  chk(bad.length === 0, 'Visi šablonai piešia be klaidų ir ne tušti', bad);
  chk(r.details.every((d) => d.ok && d.n === 1 && d.w === 512 && d.left === 0), 'Didesnė peržiūra 512 px kiekvienai kategorijai, dispose išvalo', r.details);
  chk(r.fuzz.cnt === 0, `Kraštiniai matmenys (${r.fuzz.n} piešimų, tarp jų „Ø800×25“) be klaidų`, r.fuzz);
  chk(r.mirror.w > 40 && Math.abs(r.mirror.w - r.mirror.h) <= 6, `Apvalus veidrodis „Ø800×25“ – apskritimas (${r.mirror.w}×${r.mirror.h} px)`, r.mirror);
  chk(r.door1000 > r.door700 * 1.2, `Durys 1000 mm (${r.door1000} px) platesnės už 700 mm (${r.door700} px)`, [r.door700, r.door1000]);
  chk(r.det.every((d) => d.same), 'Determinizmas: tas pats ID → tas pats vaizdas', r.det);
  chk(r.det.every((d) => d.diffColor), 'Kita spalva → kitas vaizdas', r.det);
  chk(r.det.filter((d) => d.diffId).length >= 3, 'Kitas ID → kitokia variacija (bent dalyje šablonų)', r.det);
  chk(r.ms <= 4, `Greitis: ${r.ms.toFixed(2)} ms / miniatiūra 128 px (≤ 4)`, r.perCat);
  chk(r.basin.ext >= 40 && r.basin.minD >= 40, `Praustuvas „su anga maišytuvui“ – matomas praustuvo kontūras (plotis ${r.basin.ext} px, kontrastas ${r.basin.minD})`, r.basin);
  chk(r.sink.metalFrac >= 0.06 && r.sink.differsFromBasin, `Virtuvinė plautuvė – metalo spalvos dubuo stalviršyje (${(r.sink.metalFrac * 100).toFixed(1)} % metalo pikselių)`, r.sink);
  chk(r.chrome.n > 30 && r.chrome.rMinusB < 12, `Chromuotas maišytuvas – chromo, ne žalvario spalvos (R−B ${r.chrome.rMinusB})`, r.chrome);
  chk(r.furn.every((f) => f.h > f.w * 0.95), 'Lentyna, kėdės, spinta – aukštesnės nei platesnės (matmenys P×A×G ir P×G×A)', r.furn);
  chk(r.garden.pergolaGreen < 20 && r.garden.deckD <= 40, `Pavėsinė be vazono augalo (${r.garden.pergolaGreen} žalių px); terasos lentos – lentų spalva (±${r.garden.deckD.toFixed(0)})`, r.garden);
  chk(r.errors.length === 0 && errs.length === 0, 'Be klaidų konsolėje', { e: r.errors, p: errs });
  console.log('Kategorijų vid. ms:', JSON.stringify(r.perCat), '· kambario peržiūra:', r.detailMs.toFixed(0), 'ms');
  for (const o of out) console.log((o.ok ? '  ✓ ' : '  ✗ KLAIDA: ') + o.name + (o.ok ? '' : ' ' + o.info));
  const nb2 = out.filter((o) => !o.ok).length; console.log(`\n${out.length - nb2}/${out.length}`);
  if (process.env.KG_SHOTS) { await pg.evaluate((V) => { const K = N.KatGfx; const wrap = document.createElement('div'); wrap.id = 'shots'; wrap.style.cssText = 'display:flex;flex-wrap:wrap;width:1300px;background:#fff'; V.forEach((v, i) => { const it = K.normalize({ id: 'V' + i, cat: v[0], sub: v[1], name: v[2], dims: v[3], color: v[4], material: v[5] }); const c = K.drawThumb(it, 128, Object.assign(document.createElement('canvas'), { width: 128, height: 128 })); wrap.appendChild(c); }); ['#4a7a9c', 'S 2030-Y90R'].forEach((col, i) => { const it = K.normalize({ id: 'P' + i, cat: 'Dažai', name: 'Dažai', color: col, material: i ? 'blizgūs' : 'matiniai' }); wrap.appendChild(K.drawThumb(it, 128, Object.assign(document.createElement('canvas'), { width: 128, height: 128 }))); K.generator(it).detail(wrap, it); }); document.body.innerHTML = ''; document.body.appendChild(wrap); }, VARIANTS); await pg.setViewportSize({ width: 1300, height: 1400 }); await pg.screenshot({ path: process.env.KG_SHOTS, fullPage: true }); }
  await b.close(); srv.close(); process.exit(nb2 ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
