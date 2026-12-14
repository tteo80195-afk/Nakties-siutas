/* S5: interjero katalogo paieška ir filtrai (vertinimo kriterijus V2 „Katalogo dydis … su paieška ir filtrais“).
   Tikras įvedimas ir pasirinkimai skydelyje „Baldai ir įranga“:
   1) teksto paieška: pavadinimas, gamintojas ir serija („IKEA“, „KIVIK“), be diakritikų („skalsta“);
   2) filtrai: kaina, plotis, gylis, spalvos tonas, rūšis (tikra prekė / parametrinis), parduotuvė, grupė (kategorija);
   3) rikiavimas: pigiausi, brangiausi, pavadinimas; rezultatų skaičius „Rasta: N“;
   4) greitis: ≥ 600 įrašų, filtravimas ir skydelio HTML ≤ 50 ms vienam klavišo paspaudimui.
   Paleidimas: node tests/katalogas-paieska.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(800);
  await pg.waitForFunction(() => window.N && N.App && N.CatUI && N.catalogEntries, null, { timeout: 60000 });
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.click('#start [data-act="newblank"]'); await pg.waitForTimeout(600);
  await pg.click('#dock [data-tool="furniture"]'); await pg.waitForTimeout(400);

  const cards = () => pg.evaluate(() => ({ txt: (document.querySelector('#pb p.mu') || {}).textContent || '', cards: [...document.querySelectorAll('#pb .cat [data-cat]')].map((x) => {
    const tt = x.title.split(' · '), m = /(\d+)×(\d+) cm/.exec(x.title) || [], pr = (x.querySelector('em') || {}).textContent || '';
    return { kind: x.dataset.kind || '', cat: x.dataset.cat, name: tt[0], w: +m[1], d: +m[2], price: +(pr.replace(/[^\d,]/g, '').replace(',', '.')) || 0, src: (x.querySelector('.cu-src') || {}).textContent || '', col: x.dataset.icol || '' };
  }) }));
  const search = async (q) => {
    await pg.evaluate(() => { const c = document.querySelector('#pb .cat'); if (c) c.dataset.old = '1'; });
    await pg.fill('#f-cq', q);
    await pg.waitForFunction((q) => { const c = document.querySelector('#pb .cat'), m = document.querySelector('#pb p.mu'); return N.App.catQuery === q && c && !c.dataset.old && m && /^Rasta:/.test(m.textContent.trim()); }, q, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(150);
    return cards();
  };
  const sel = async (k, v) => { await pg.evaluate(() => { const c = document.querySelector('#pb .cat'); if (c) c.dataset.old = '1'; }); await pg.selectOption(`#pb [data-cuf="${k}"]`, v); await pg.waitForFunction(() => { const c = document.querySelector('#pb .cat'); return c && !c.dataset.old; }, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(150); return cards(); };

  // 1) tekstas
  let r = await search('KIVIK');
  chk(r.cards.length >= 15 && r.cards.every((c) => /KIVIK/i.test(c.name)), `„KIVIK“: ${r.txt.trim().slice(0, 60)} – visos kortelės KIVIK`, r.cards.slice(0, 3));
  r = await search('ikea sofa');
  chk(r.cards.length >= 15 && r.cards.every((c) => /ikea/i.test(c.name + ' ' + c.src) || c.kind === 'generic'), `„ikea sofa“ (gamintojas + tipas): ${r.cards.length} kortelių`, r.cards.slice(0, 3));
  r = await search('skalsta');
  chk(r.cards.length >= 5 && r.cards.some((c) => /SKÅLSTA/.test(c.name)), `„skalsta“ be diakritikų randa SKÅLSTA (${r.cards.length})`);
  // 2) filtrai
  r = await search('sofa');
  r = await sel('kind', 'real');
  chk(r.cards.length >= 10 && r.cards.every((c) => c.kind === 'product' || c.kind === 'variant') && /^Rasta: \d+/.test(r.txt.trim()), `rūšis „tik tikros prekės“: ${r.cards.length}, visos tikros prekės`);
  r = await sel('tone', 'pilki');
  const tones = await pg.evaluate((cs) => cs.map((c) => (c.col ? N.toneOf(c.col) : null)), r.cards);
  chk(r.cards.length >= 1 && tones.every((t) => t === 'pilki'), `spalva „pilki“: ${r.cards.length} (tonai: ${[...new Set(tones)].join(', ')})`, r.cards.slice(0, 3));
  r = await sel('tone', '');
  const shops = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-cuf="shop"] option')].map((o) => o.value).filter(Boolean));
  r = await sel('shop', 'ikea.com/lt');
  chk(shops.length >= 3 && r.cards.length >= 5 && r.cards.every((c) => /ikea\.com\/lt/.test(c.src)), `parduotuvė „ikea.com/lt“ (iš ${shops.length}: ${shops.slice(0, 5).join(', ')}): ${r.cards.length}`, r.cards.slice(0, 3));
  r = await sel('shop', ''); r = await sel('kind', '');
  r = await search('kėdė');
  r = await sel('price', '0-300');
  chk(r.cards.length >= 5 && r.cards.every((c) => c.price <= 300), `„kėdė“ + kaina iki 300 €: ${r.cards.length}, didžiausia ${Math.max(...r.cards.map((c) => c.price))} €`);
  r = await sel('price', '');
  r = await search('sofa');
  r = await sel('depth', '70-100');
  chk(r.cards.length >= 5 && r.cards.every((c) => c.d >= 70 && c.d <= 100), `gylis 70–100 cm: ${r.cards.length}`, r.cards.filter((c) => !(c.d >= 70 && c.d <= 100)).slice(0, 3));
  r = await sel('depth', '');
  // 3) rikiavimas
  r = await sel('sort', 'pa');
  const asc = r.cards.map((c) => c.price).filter((v) => v > 0);
  chk(asc.length >= 10 && asc.every((v, i) => !i || v >= asc[i - 1]), `rikiavimas „pigiausi“: ${asc.slice(0, 4).join(' ≤ ')} …`);
  r = await sel('sort', 'pd');
  const desc = r.cards.map((c) => c.price).filter((v) => v > 0);
  chk(desc.length >= 10 && desc.every((v, i) => !i || v <= desc[i - 1]), `rikiavimas „brangiausi“: ${desc.slice(0, 4).join(' ≥ ')} …`);
  r = await sel('sort', 'name');
  const names = r.cards.map((c) => c.name);
  chk(names.length >= 10 && names.every((n, i) => !i || names[i - 1].localeCompare(n, 'lt') <= 0), `rikiavimas pagal pavadinimą: ${names.slice(0, 3).join(' · ')}`);
  r = await sel('sort', '');
  // grupė (kategorija) be užklausos + filtras
  await search('');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#pb [data-cg]')].find((x) => x.dataset.cg === 'Valgomasis'); if (b) b.click(); });
  await pg.waitForTimeout(400);
  r = await sel('kind', 'real');
  const grp = await pg.evaluate((cs) => cs.map((c) => (N.ITEMS[c.cat] || {}).grp), r.cards);
  chk(r.cards.length >= 10 && grp.every((g) => g === 'Valgomasis'), `kategorija „Valgomasis“ + tikros prekės: ${r.cards.length}`, [...new Set(grp)]);
  r = await sel('kind', '');
  // 4) greitis
  const sp = await pg.evaluate(() => {
    const A = N.App, n = N.catalogEntries().length, qs = ['k', 'ki', 'kiv', 'kivi', 'kivik', 'sofa', 'stalas', 'kėdė 45', 'lova 140', 'ikea'];
    A.catTone = 'pilki'; A.catSort = 'pa';
    const times = qs.map((q) => { A.catQuery = q; const t0 = performance.now(); N.CatUI.catalog(A); return performance.now() - t0; });
    A.catTone = ''; A.catSort = ''; A.catQuery = '';
    return { n, max: Math.max(...times), avg: times.reduce((a, v) => a + v, 0) / times.length, filt: N.CatUI.lastFilterMs };
  });
  chk(sp.n >= 600 && sp.max <= 50, `greitis: ${sp.n} įrašų, skydelio HTML su filtrais vidutiniškai ${sp.avg.toFixed(1)} ms, daugiausia ${sp.max.toFixed(1)} ms (≤ 50 ms)`, sp);
  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`KATALOGO PAIEŠKA IR FILTRAI: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
