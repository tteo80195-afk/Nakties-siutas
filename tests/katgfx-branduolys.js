/* Katalogo grafika: KatGfx branduolio testas – CSV ir eilučių normalizavimas, matmenys, NCS → HEX, spalvos, deterministinis rng,
   LRU talpykla (riba, atlaisvinimas), miniatiūrų talpykla (hit), tinginė eilė, atsarginis generatorius. Playwright, listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<!doctype html><meta charset="utf-8"><body></body>'); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/plain' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: ok ? '' : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.addScriptTag({ url: '/js/katgfx/core.js' }); await pg.addScriptTag({ url: '/js/katgfx/draw.js' });
  const r = await pg.evaluate(async () => {
    const K = N.KatGfx;
    const csv = 'ID;kategorija;subkategorija;pavadinimas;gamintojas;parduotuvė;kaina €;vnt.;matmenys mm;spalva HEX/NCS;medžiaga/paviršius;nuoroda;data\n' +
      'P1;Plytelės;eglutė;Plytelė „Test“, siūlė 2 mm;G;Parduotuvė A;24,90;m²;600×1200×10;#d8d2c4;matinė akmens masė;https://example.com/1;2026-12-14\n' +
      'D1;Dažai;interjero;Dažai;G;A;19,5;l;;S 2030-Y90R;matiniai;https://example.com/2;2026-12-14\n' +
      '"S;1";Šviestuvai;pakabinamas;"Šviestuvas ""Kupolas"" 2700K";G;A;89;vnt.;Ø300×250;juoda;metalas;https://example.com/3;2026-12-14\n' +
      'X1;nežinoma;;Kažkas;G;A;5;vnt.;100x100;;;https://example.com/4;2026-12-14';
    const it = K.parseCSV(csv);
    const ncsY90R = K.ncsToHex('S 2030-Y90R'), ncsN = K.ncsToHex('S 0500-N'), ncsB = K.ncsToHex('S 3050-B');
    const rgb = (h) => K.hexToRgb(h);
    // rng
    const a = K.rng('ABC'), a2 = K.rng('ABC'), c = K.rng('ABD');
    const seqA = [a(), a(), a()], seqA2 = [a2(), a2(), a2()], seqC = [c(), c(), c()];
    // LRU
    let closed = 0; const L = new K.LRU(3); for (let i = 0; i < 5; i++) L.set('k' + i, { close: () => closed++ }); L.get('k2'); L.set('k5', {});
    // miniatiūrų talpykla ir atsarginis generatorius
    K.cache.clear(); const x = it[3]; const t1 = K.thumb(x, 64), t2 = K.thumb(x, 64);
    const cv = K.drawThumb(x, 64); const ctx = cv.getContext('2d'); const px = ctx.getImageData(32, 32, 1, 1).data;
    const hashOf = (cvs) => { const d = cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d[i]) | 0; return h; };
    const h1 = hashOf(K.drawThumb(x, 64)), h2 = hashOf(K.drawThumb(x, 64));
    // eilė
    const done = await new Promise((res) => { let n = 0; for (let i = 0; i < 20; i++) K.queue.push(Object.assign({}, x, { id: 'Q' + i }), 32, () => { if (++n === 20) res(n); }); setTimeout(() => res(n), 3000); });
    return { n: it.length, cats: it.map((i) => i.cat), p1: it[0], d1hex: it[1].hex, s1: it[2], ncsY90R, ncsN, ncsB, rgbY90R: rgb(ncsY90R), rgbB: rgb(ncsB),
      seqEq: JSON.stringify(seqA) === JSON.stringify(seqA2), seqNe: JSON.stringify(seqA) !== JSON.stringify(seqC), lruSize: L.size, lruHas2: L.m.has('k2'), lruHas0: L.m.has('k0'), closed,
      hit: t1 === t2, hits: K.cache.hits, px: Array.from(px), xhex: x.hex, h1, h2, done, colOak: K.colorOf({ id: 'z', color: 'ąžuolas' }) };
  });
  chk(r.n === 4 && r.cats.join() === 'tiles,paint,lights,decor', 'CSV: 4 eilutės, kategorijos atpažintos (nežinoma → dekoras)', r.cats);
  chk(r.p1.price === 24.9 && r.p1.dims.w === 600 && r.p1.dims.h === 1200 && r.p1.dims.d === 10 && r.p1.hex === '#d8d2c4' && r.p1.sub === 'eglutė', 'Eilutė: kaina su kableliu, matmenys 600×1200×10, HEX, subkategorija', r.p1);
  chk(r.s1.id === 'S;1' && r.s1.name === 'Šviestuvas "Kupolas" 2700K' && r.s1.dims.round && r.s1.dims.w === 300 && r.s1.hex === '#1d1d1f', 'CSV kabutės ir skyriklis kabutėse; Ø300 → round; „juoda“ → #1d1d1f', r.s1);
  chk(r.rgbY90R[0] > r.rgbY90R[2] && r.rgbY90R[0] > 150 && r.d1hex === r.ncsY90R, 'NCS S 2030-Y90R → rausvai šilta spalva (R > B), naudojama kaip prekės spalva', { hex: r.ncsY90R, rgb: r.rgbY90R });
  chk(K_gray(r.ncsN), 'NCS S 0500-N → beveik balta, be atspalvio', r.ncsN);
  chk(r.rgbB[2] > r.rgbB[0], 'NCS S 3050-B → mėlyna (B > R)', r.rgbB);
  chk(r.colOak === '#b8925c', 'Spalvos pavadinimas „ąžuolas“ → #b8925c', r.colOak);
  chk(r.seqEq && r.seqNe, 'rng: tas pats ID → ta pati seka, kitas ID → kita', r);
  chk(r.lruSize === 3 && r.lruHas2 && !r.lruHas0 && r.closed >= 2, 'LRU: riba 3, naujai naudotas lieka, seniausias išmetamas ir atlaisvinamas (close)', r);
  chk(r.hit && r.hits >= 1, 'Miniatiūrų talpykla: antras kvietimas – iš talpyklos', r);
  chk(r.h1 === r.h2, 'Determinizmas: tas pats ID → tas pats vaizdas', { h1: r.h1, h2: r.h2 });
  chk(r.done === 20, 'Tinginė eilė: 20 miniatiūrų sukurta', r.done);
  chk(!errs.length, 'Puslapio klaidų nėra', errs.slice(0, 3));
  await b.close(); srv.close();
  out.forEach((o) => console.log(`${o.ok ? 'OK ' : 'KLAIDA'} ${o.name}${o.ok ? '' : ' · ' + o.info}`));
  const bad = out.filter((o) => !o.ok).length;
  console.log(`\nKATGFX BRANDUOLYS: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
function K_gray(h) { const n = parseInt(h.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return Math.max(r, g, b) - Math.min(r, g, b) < 6 && r > 225; }
