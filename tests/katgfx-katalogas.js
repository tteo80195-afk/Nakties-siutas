/* Katalogo grafika: peržiūros puslapis app/katalogas-grafika.html ir pavyzdinis rinkinys data/katalogas/pavyzdys.csv.
   1) pavyzdys.csv – 200 ± 20 eilučių, visos išsiparsuoja (ID, kategorija atpažinta, HEX galiojantis, ID unikalūs);
   2) visos miniatiūros nupiešiamos be klaidų (N.errors ir konsolės klaidų nėra), vidutinis laikas 128 px;
   3) 100 000 prekių: generavimas ≤ 300 ms, filtravimas (kategorija + kaina + paieška) ≤ 300 ms, DOM'e < 400 langelių;
   4) ritinimas į vidurį ir galą – matomos miniatiūros ≤ 1,5 s; greitas ritinimas – spalvų blokai (LOD), sustojus – pilnos;
   5) talpykla neviršija K.cache.max; detali kortelė su nuoroda „Parduotuvėje“;
   6) determinizmas: perkrovus tas pats ID → tas pats vaizdas (ir pavyzdžio, ir sintetinėms prekėms).
   Paleidimas: node tests/katgfx-katalogas.js   (serveris listen(0), šaknis – repozitorija) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { s.writeHead(403); return s.end(); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  // 1) failas
  const csv = fs.readFileSync(path.join(root, 'data/katalogas/pavyzdys.csv'), 'utf8');
  const lines = csv.split('\n').filter((l) => l.trim());
  const head = lines[0].split(';');
  chk(head.join(';') === 'ID;kategorija;subkategorija;pavadinimas;gamintojas;parduotuvė;kaina €;vnt.;matmenys mm;spalva HEX/NCS;medžiaga/paviršius;nuoroda;data', 'antraštė – 13 stulpelių kaip formate');
  const rows = lines.slice(1);
  chk(Math.abs(rows.length - 200) <= 20, `pavyzdys.csv: ${rows.length} eilučių (200 ± 20)`);
  chk(rows.every((l) => l.split(';').length === 13), 'kiekvienoje eilutėje 13 laukų');
  chk(rows.every((l) => /^https:\/\/example\.com\//.test(l.split(';')[11])), 'nuorodos – tik example.com (be realių parduotuvių)');

  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const url = 'http://localhost:' + srv.address().port + '/app/katalogas-grafika.html';
  const boot = async () => { await pg.goto(url); await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.grid && N.KatGfx.grid.ready, null, { timeout: 30000 }); };
  await boot();
  console.log('  generatoriai:', await pg.evaluate(() => N.KatGfx.registered().join(', ')));

  // parsavimas naršyklėje
  const P = await pg.evaluate(async () => {
    const K = N.KatGfx, txt = await (await fetch('../data/katalogas/pavyzdys.csv')).text(), items = K.parseCSV(txt);
    const known = (raw) => Object.entries(K.CATS).some(([k, c]) => k === String(raw).trim().toLowerCase() || c.alias.includes(String(raw).trim().toLowerCase()));
    const cats = {}; items.forEach((it) => (cats[it.cat] = (cats[it.cat] || 0) + 1));
    return { n: items.length, grid: N.KatGfx.grid.items.length, badId: items.filter((it) => !/^[A-Z]{3}-\d{3}$/.test(it.id)).map((it) => it.id), dup: items.length - new Set(items.map((it) => it.id)).size,
      badCat: items.filter((it) => !known(it.catRaw)).map((it) => it.id + ':' + it.catRaw), badHex: items.filter((it) => !/^#[0-9a-f]{6}$/.test(it.hex)).map((it) => it.id + ':' + it.hex),
      badPrice: items.filter((it) => !(it.price > 0)).map((it) => it.id), noDims: items.filter((it) => !(it.dims.w > 0)).map((it) => it.id), cats,
      lightsK: items.filter((it) => it.cat === 'lights').every((it) => /\d{4}\s?K/.test(it.name + ' ' + it.material) && /\d+\s?°/.test(it.name + ' ' + it.material)),
      paintNcs: items.filter((it) => it.cat === 'paint' && /S \d{4}-/.test(it.color)).length, paintHex: items.filter((it) => it.cat === 'paint' && /#[0-9a-f]{6}/i.test(it.color)).length };
  });
  chk(P.n === rows.length && P.grid === rows.length, `išsiparsavo visos ${P.n} eilučių (tinklelyje ${P.grid})`);
  chk(!P.badId.length && !P.dup, 'ID galiojantys ir unikalūs', P.badId);
  chk(!P.badCat.length, 'kategorija atpažinta visoms eilutėms', P.badCat);
  chk(Object.keys(P.cats).length === 11, `visos 11 kategorijų: ${JSON.stringify(P.cats)}`);
  chk(!P.badHex.length, 'HEX galiojantis visoms (HEX / NCS → HEX)', P.badHex);
  chk(!P.badPrice.length && !P.noDims.length, 'kaina > 0 ir matmenys atpažinti', { p: P.badPrice, d: P.noDims });
  chk(P.lightsK && P.paintNcs >= 10 && P.paintHex >= 8, `šviestuvai su K ir kampu; dažai: NCS ${P.paintNcs}, HEX ${P.paintHex}`);

  // 2) visos miniatiūros be klaidų
  const T = await pg.evaluate(() => {
    const K = N.KatGfx, it = N.KatGfx.grid.items, e0 = N.errors.length, c = document.createElement('canvas');
    const t0 = performance.now(); let blank = [];
    for (const x of it) { K.drawThumb(x, 128, c); const d = c.getContext('2d').getImageData(0, 0, 128, 128).data; let a = 0; for (let i = 3; i < d.length; i += 64) a += d[i]; if (!a) blank.push(x.id); }
    const ms = (performance.now() - t0) / it.length;
    for (const x of it) K.thumb(x, 128);
    return { n: it.length, ms, errs: N.errors.slice(e0), blank };
  });
  chk(!T.errs.length && !errs.length, `visos ${T.n} miniatiūrų nupieštos be klaidų (vid. ${T.ms.toFixed(2)} ms / 128 px)`, T.errs.concat(errs));
  chk(!T.blank.length, 'nė viena miniatiūra netuščia', T.blank);

  const waitFull = (lbl) => pg.evaluate(async () => {
    const t0 = performance.now(), s = document.getElementById('kg-scroll'), r = s.getBoundingClientRect();
    const vis = () => [...document.querySelectorAll('.kg-cell')].filter((e) => e.style.display !== 'none' && e.dataset.id && (() => { const b = e.getBoundingClientRect(); return b.bottom > r.top && b.top < r.bottom; })());
    for (;;) { const v = vis(); if (v.length && v.every((e) => e.dataset.lod === 'full')) return { ms: performance.now() - t0, n: v.length }; if (performance.now() - t0 > 5000) return { ms: Infinity, n: v.length, lods: v.map((e) => e.dataset.lod).join('') }; await new Promise((f) => setTimeout(f, 16)); }
  });
  let W = await waitFull();
  chk(W.ms <= 1500, `pavyzdys: matomos ${W.n} miniatiūros pilnos per ${W.ms.toFixed(0)} ms`, W);

  // detali kortelė
  await pg.click('.kg-cell[data-i="0"]');
  const Dt = await pg.evaluate(() => ({ vis: !document.getElementById('kg-detail').hidden, rows: document.querySelectorAll('#kg-dparams tr').length, href: document.getElementById('kg-dlink').href, txt: document.getElementById('kg-dlink').textContent, view: document.getElementById('kg-dview').children.length }));
  chk(Dt.vis && Dt.rows >= 10 && /^https:\/\/example\.com\//.test(Dt.href) && Dt.txt === 'Parduotuvėje' && Dt.view >= 1, `detali kortelė: ${Dt.rows} parametrų, vaizdas, nuoroda „${Dt.txt}“`, Dt);
  await pg.keyboard.press('Escape');
  chk(await pg.evaluate(() => document.getElementById('kg-detail').hidden && !document.getElementById('kg-dview').children.length), 'kortelė uždaroma (Escape), vaizdas išvalomas');

  // determinizmas (pavyzdys)
  const HASH = (ids) => pg.evaluate((ids) => {
    const K = N.KatGfx, G = K.grid, c = document.createElement('canvas'), h = (d) => { let x = 2166136261; for (let i = 0; i < d.length; i += 3) { x ^= d[i]; x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
    const out = {}; ids.forEach((id) => { const it = G.items.find((x) => x.id === id); if (!it) return; K.drawThumb(it, 128, c); out[id] = h(c.getContext('2d').getImageData(0, 0, 128, 128).data); });
    const cell = document.querySelector('.kg-cell[data-i="0"] canvas'); out.cell0 = h(cell.getContext('2d').getImageData(0, 0, 128, 128).data);
    return out;
  }, ids);
  const ids = await pg.evaluate(() => { const seen = {}; N.KatGfx.grid.items.forEach((it) => { if (!seen[it.cat]) seen[it.cat] = it.id; }); return Object.values(seen).concat(['PLY-021', 'SVI-009', 'DAZ-005']); });
  const h1 = await HASH(ids);

  // 3) 100 000 prekių
  const Gn = await pg.evaluate(() => { const t0 = performance.now(); N.KatGfx.grid.generate(100000); return { wall: performance.now() - t0, gen: N.KatGfx.grid.timing.generate, n: N.KatGfx.grid.items.length, view: N.KatGfx.grid.view.length }; });
  chk(Gn.n === 100000 && Gn.view === 100000, `sugeneruota ${Gn.n.toLocaleString('lt-LT')} prekių`);
  chk(Gn.gen <= 300, `generavimas ${Gn.gen.toFixed(0)} ms ≤ 300 (su tinklelio atnaujinimu ${Gn.wall.toFixed(0)} ms)`);
  const Fl = await pg.evaluate(() => {
    const G = N.KatGfx.grid, t0 = performance.now(); const n = G.set({ cat: 'tiles', pmin: 15, pmax: 45, q: 'aura' }); const wall = performance.now() - t0;
    const okAll = G.view.every((it) => it.cat === 'tiles' && it.price >= 15 && it.price <= 45 && /aura/i.test(it.name + ' ' + it.maker));
    const ref = G.items.filter((it) => it.cat === 'tiles' && it.price >= 15 && it.price <= 45 && /aura/i.test(it.name + ' ' + it.maker)).length;
    return { n, wall, filter: G.timing.filter, okAll, ref, cnt: document.getElementById('kg-count').textContent };
  });
  chk(Fl.n > 0 && Fl.okAll && Fl.n === Fl.ref, `filtras plytelės + 15–45 € + „aura“: ${Fl.cnt}`, Fl);
  chk(Fl.wall <= 300, `filtravimas ${Fl.filter.toFixed(1)} ms, su tinkleliu ${Fl.wall.toFixed(1)} ms ≤ 300`);
  const F2 = await pg.evaluate(() => { const G = N.KatGfx.grid, t0 = performance.now(); G.set({ cat: '', pmin: null, pmax: null, q: '', colorOn: true, color: '#b8925c', dist: 40, sort: 'price-asc' }); const w = performance.now() - t0; const n = G.view.length; const sorted = G.view.every((x, i, a) => !i || a[i - 1].price <= x.price); G.set({ colorOn: false, sort: '' }); return { w, n, sorted }; });
  chk(F2.n > 0 && F2.n < 100000 && F2.sorted, `spalvos artumas (#b8925c ± 40) + rūšiavimas pagal kainą: ${F2.n} prekių per ${F2.w.toFixed(0)} ms`, F2);
  const cells = await pg.evaluate(() => document.querySelectorAll('.kg-cell').length);
  chk(cells < 400, `DOM'e ${cells} langelių (< 400) iš 100 000`);
  W = await waitFull();
  chk(W.ms <= 1500, `100k pradžia: matomos ${W.n} miniatiūros per ${W.ms.toFixed(0)} ms`, W);

  // 4) greitas ritinimas → spalvų blokai, sustojus → pilnos
  const Fs = await pg.evaluate(async () => {
    const s = document.getElementById('kg-scroll'); let blocks = 0;
    for (let k = 0; k < 12; k++) { s.scrollTop += 1800; await new Promise((f) => requestAnimationFrame(f)); }
    blocks = [...document.querySelectorAll('.kg-cell')].filter((e) => e.dataset.lod === 'block').length;
    return { blocks, top: s.scrollTop };
  });
  chk(Fs.blocks > 0, `greitas ritinimas: ${Fs.blocks} langelių rodo tik spalvų blokus (LOD)`);
  W = await waitFull();
  chk(W.ms <= 1500, `sustojus po greito ritinimo: pilnos per ${W.ms.toFixed(0)} ms`, W);
  for (const [nm, frac] of [['vidurį', 0.5], ['galą', 1]]) {
    await pg.evaluate((frac) => { const s = document.getElementById('kg-scroll'); s.scrollTop = (s.scrollHeight - s.clientHeight) * frac; }, frac);
    W = await waitFull();
    const lastOk = frac === 1 ? await pg.evaluate(() => !!document.querySelector('.kg-cell[data-i="99999"]')) : true;
    chk(W.ms <= 1500 && lastOk, `ritinimas į ${nm}: matomos ${W.n} miniatiūros per ${W.ms.toFixed(0)} ms${frac === 1 ? ', paskutinė prekė (#100 000) matoma' : ''}`, W);
  }
  // 5) talpykla
  const C = await pg.evaluate(async () => {
    const K = N.KatGfx, s = document.getElementById('kg-scroll'), max = K.cache.max;
    for (let k = 0; k < 40; k++) { s.scrollTop = (s.scrollHeight - s.clientHeight) * (k / 40); await new Promise((f) => setTimeout(f, 150)); }
    for (let i = 0; i < 2600; i++) K.thumb(K.grid.items[i * 37], 128);
    return Object.assign(K.grid.stats(), { max });
  });
  chk(C.size <= C.max && C.size > 0, `talpykla ${C.size} ≤ K.cache.max ${C.max} (pataikymai ${C.hits}, nepataikymai ${C.miss})`, C);
  const stx = await pg.evaluate(() => new Promise((f) => setTimeout(() => f(document.getElementById('kg-stats').textContent), 500)));
  chk(/Talpykla: \d+ \/ \d+/.test(stx) && /pataikymai/.test(stx), `statistikos juosta: „${stx}“`);
  const synth = await pg.evaluate(() => { const K = N.KatGfx, it = K.grid.items[49999], c = document.createElement('canvas'); K.drawThumb(it, 128, c); const d = c.getContext('2d').getImageData(0, 0, 128, 128).data; let x = 2166136261; for (let i = 0; i < d.length; i += 3) { x ^= d[i]; x = Math.imul(x, 16777619); } return { id: it.id, hex: it.hex, price: it.price, h: (x >>> 0).toString(16) }; });

  // 6) determinizmas po perkrovimo
  await boot();
  W = await waitFull();
  const h2 = await HASH(ids);
  const diff = Object.keys(h1).filter((k) => h1[k] !== h2[k]);
  chk(!diff.length && Object.keys(h1).length >= 12, `perkrovus: ${Object.keys(h1).length} vaizdų (po vieną kategorijai + tinklelio langelis) – tie patys`, { diff, h1, h2 });
  chk(new Set(Object.values(h1)).size >= Object.keys(h1).length - 2, 'skirtingos prekės → skirtingi vaizdai');
  const synth2 = await pg.evaluate(() => { const K = N.KatGfx; K.grid.generate(100000); const it = K.grid.items[49999], c = document.createElement('canvas'); K.drawThumb(it, 128, c); const d = c.getContext('2d').getImageData(0, 0, 128, 128).data; let x = 2166136261; for (let i = 0; i < d.length; i += 3) { x ^= d[i]; x = Math.imul(x, 16777619); } return { id: it.id, hex: it.hex, price: it.price, h: (x >>> 0).toString(16) }; });
  chk(JSON.stringify(synth) === JSON.stringify(synth2), `sintetinė prekė ${synth.id}: tas pats vaizdas, spalva ir kaina po perkrovimo`, [synth, synth2]);

  const nErr = await pg.evaluate(() => N.errors.length);
  chk(!errs.length && !nErr, 'konsolėje ir N.errors klaidų nėra', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`KATALOGO GRAFIKA: ${ok} ✓, ${bad} ✗ (miniatiūra ${T.ms.toFixed(2)} ms; 100k: generavimas ${Gn.gen.toFixed(0)} ms, filtras ${Fl.wall.toFixed(0)} ms; DOM ${cells} langelių)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
