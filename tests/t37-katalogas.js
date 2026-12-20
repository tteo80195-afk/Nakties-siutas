/* T37 (testuotojo radinys, B): katalogo „1 186 įrašai“ pūtė sugeneruoti dydžio variantai su proporcinga kaina (Kėdė 30×45 47 T, 40×45 59 T…),
   paieška „kėdė“ rodė 41 variantą, kortelėse nebuvo šaltinio, datos ir nuorodos, ikonos – kontūrai be 3D miniatiūros.
   Patikra:
   1) skaičiai sutampa su duomenimis: tikros prekės (KAT eilutė su šaltiniu, data ir kaina) · variantai (kitos tos prekės eilutės su šaltiniu) ·
      parametriniai baldai (mūsų modeliai ir KAT eilutės be šaltinio) – perskaičiuojama tiesiai iš KAT_DATA ir N.ITEMS; ta pati eilutė rodoma kataloge;
   2) nė viena tikra prekė neturi sugeneruotos proporcingos kainos (kaina = KAT eilutės kaina, be dydžių daugiklio);
   3) kiekvienos tikros prekės kortelė rodo šaltinį ir datą (ir nuorodą), kitos – kainų lentelę su data arba „šaltinio nėra“;
   4) paieška „kėdė“: pirma tikros prekės, jokių sugeneruotų dydžių; parametriniai dydžiai rodomi tik su skaičiumi („lova 140“) ir pažymėti „apytikslė kaina“;
   5) kortelėse – 3D miniatiūros (mūsų atvaizdavimas, tingiai), nuoroda kortelėje nepradeda baldo dėjimo.
   Paleidimas: node tests/t37-katalogas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const DATE = /\b20\d\d-\d\d-\d\d\b/;

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // 1. Skaičiai – nepriklausomai perskaičiuoti iš duomenų
  const d = await pg.evaluate(() => {
    const DATE_RE = /\b20\d\d-\d\d-\d\d\b/;
    const C = window.KAT_DATA.cols, row = (a) => { const o = {}; C.forEach((k, i) => (o[k] = a[i])); return o; };
    const byId = {}; window.KAT_DATA.rows.forEach((a) => { const r = row(a); byId[r.id] = r; });
    // S5: papildymas (lapai „Produktų šeimos“ ir „Apdaila“, data/catalog/kat-papildymas.json → kat-data-extra.js)
    const XD = window.KAT_DATA_EXTRA; if (XD) XD.rows.forEach((a) => { const o = {}; XD.cols.forEach((k, i) => (o[k] = a[i])); if (!byId[o.id]) byId[o.id] = o; });
    Object.assign(byId, N.KAT.byId); // + interjeras-katalogo (N.IK) tikros prekės
    const real = (r) => !!(r && r.src && r.src.trim() && r.date && r.date.trim() && r.price > 0);
    const vis = Object.values(N.ITEMS).filter((it) => !it.hidden);
    let products = 0, variants = 0, generic = 0;
    vis.forEach((it) => {
      if (it.kat) { const n = it.kat.vars.filter((v) => real(byId[v.id])).length; if (n) { products++; variants += n - 1; } else generic++; } else generic++;
    });
    const S = N.catalogStats(), E = N.catalogEntries();
    // 2. tikros prekės – kaina iš KAT eilutės, be dydžio daugiklio
    const badReal = E.filter((e) => e.real).filter((e) => { const it = N.ITEMS[e.cat], r = byId[e.kat], q = it.perM ? it.w / 100 : it.perM2 ? (it.w * it.d) / 1e4 : 1; return !r || !real(r) || e.approx || e.size || it.autoSizes || it.sizes || Math.abs(e.price - r.price * q * N.Core.PriceBook.market.price) > 0.01 /* 2026-12-20: kortelės kaina = sąmatos kaina = lapo kaina × rinka +10 % */ || !e.source.real || !DATE_RE.test(e.source.date) || !e.source.label; }).map((e) => e.key);
    const approxNotSize = E.filter((e) => e.approx && e.kind !== 'size').map((e) => e.key);
    const realNoLink = E.filter((e) => e.real && !(e.source.links && e.source.links.length && /^https:\/\//.test(e.source.links[0].url))).map((e) => e.key + ' ' + e.source.full);
    return { want: { products, variants, generic }, S, line: N.catalogCountLine(), badReal, approxNotSize, realNoLink, autoSizedItems: vis.filter((it) => it.autoSizes).length };
  }).catch((e) => ({ err: e.message }));
  if (d.err) { ok(false, 'skaičiavimas: ' + d.err); }
  ok(!d.err && d.S.products === d.want.products && d.S.variants === d.want.variants && d.S.generic === d.want.generic,
    `skaičiai pagal duomenis: ${d.line} (perskaičiuota iš KAT_DATA ir N.ITEMS: ${JSON.stringify(d.want)})`);
  ok(!d.err && d.S.products >= 90 && d.S.products + d.S.variants + d.S.sizes <= d.S.entries && d.S.sizes > 0, `prekių skaičius be sugeneruotų dydžių: ${d.S.products} prekės + ${d.S.variants} variantai; ${d.S.sizes} parametrinių dydžių (iš jų ${d.S.sizesApprox} su apytiksle kaina) į prekes neįskaičiuoti (buvo „1 186 įrašai“)`);
  ok(!d.err && d.badReal.length === 0 && d.approxNotSize.length === 0, `nė viena tikra prekė neturi proporcingos (sugeneruotos) kainos; apytikslė kaina – tik parametriniams dydžiams${d.badReal && d.badReal.length ? ': ' + d.badReal.slice(0, 5).join(', ') : ''}${d.approxNotSize && d.approxNotSize.length ? ' | ' + d.approxNotSize.slice(0, 5).join(', ') : ''}`);
  ok(!d.err && d.realNoLink.length === 0, `kiekviena tikra prekė turi parduotuvės nuorodą (paieška parduotuvėje)${d.realNoLink && d.realNoLink.length ? ': ' + d.realNoLink.slice(0, 4).join('; ') : ''}`);

  // UI: katalogo skydelis
  await pg.click('#start [data-act="newblank"]'); await pg.waitForTimeout(600);
  await pg.click('#dock [data-tool="furniture"]'); await pg.waitForTimeout(400);
  const note = await pg.evaluate(() => (document.querySelector('#pb .cu-count') || {}).textContent || '');
  ok(note.includes(d.line) && !/1\s?186|\d+ variant(ų|ai) \(dydžiai ir spalvos\)/.test(note), `katalogo skydelyje: „${note.trim()}“`);

  // 3. Visos grupės: kiekviena kortelė rodo šaltinį; tikros prekės – parduotuvę, datą ir nuorodą
  const groups = await pg.$$eval('#pb [data-cg]', (bs) => bs.map((x) => x.dataset.cg));
  const cards = [];
  for (const g of groups) {
    await pg.click(`#pb [data-cg="${g}"]`); await pg.waitForTimeout(120);
    cards.push(...(await pg.$$eval('#pb .cat [data-cat]', (bs) => bs.map((x) => { const s = x.querySelector('.cu-src'), a = s && s.querySelector('a[href]'); const S = N.priceSource(N.ITEMS[x.dataset.cat]); return { cat: x.dataset.cat, txt: s ? s.textContent.trim() : '', real: S.real, cls: s ? s.className : '', href: a ? a.href : '', price: (x.querySelector('em') || {}).textContent || '' }; }))));
  }
  const uniq = [...new Map(cards.map((c) => [c.cat, c])).values()];
  const realCards = uniq.filter((c) => c.real);
  const badRealCard = realCards.filter((c) => !DATE.test(c.txt) || !/real/.test(c.cls) || !/^https:\/\//.test(c.href));
  const badOther = uniq.filter((c) => !c.real && !/orientacinė kaina/.test(c.txt) && !/šaltinio nėra|be kainos/.test(c.txt));
  const nuo = uniq.filter((c) => /nuo/.test(c.price));
  ok(realCards.length >= 40 && badRealCard.length === 0, `${realCards.length} kortelių su tikra preke grupėse: visos rodo šaltinį, datą ir nuorodą (pvz., „${(realCards[0] || {}).txt}“)${badRealCard.length ? ': ' + badRealCard.slice(0, 4).map((c) => c.cat + ' „' + c.txt + '“').join('; ') : ''}`);
  ok(uniq.length >= 300 && badOther.length === 0 && nuo.length === 0, `kitos ${uniq.length - realCards.length} kortelių: „orientacinė kaina“ (be lentelių kodų) arba „šaltinio nėra“; kainos be proporcingos „nuo …“${badOther.length ? ': ' + badOther.slice(0, 4).map((c) => c.cat + ' „' + c.txt + '“').join('; ') : ''}${nuo.length ? ' | nuo: ' + nuo.slice(0, 3).map((c) => c.cat).join(', ') : ''}`);

  // 3b. Kortelės kaina = sąmatos kaina (ARCHITEKTURA-v2 E1): kiekvienas grupių kortelės daiktas vienas tuščiame projekte → baldų / aplinkos eilučių suma
  const est = await pg.evaluate((cards) => {
    const base = JSON.parse(JSON.stringify(N.App.p)); base.items = [];
    // daikto eilutė (kodas = daikto kainos kodas); V2-E8: lauko daiktams sąmata dar prideda aplinkos darbų komponentus (mulčias, kabelis) – jie ne kortelės kaina
    let code = null;
    const sum = (p) => N.estimate(p).lines.filter((l) => (l.stage === 'furniture' || l.stage === 'landscape') && (!code || l.id === code)).reduce((s, l) => s + l.t, 0);
    const s0 = 0, bad = [];
    let n = 0;
    cards.forEach((c) => {
      const it = N.ITEMS[c.cat];
      if (!it || !it.price || it.stairs || ['recup', 'heatpump-in'].includes(c.cat) || ['ELE-02', 'ELE-03', 'ELE-04'].includes(it.price)) return;
      code = it.price; const p = JSON.parse(JSON.stringify(base)); p.items = [{ id: 'q1', level: 0, cat: c.cat, x: 0, y: 0, rot: 0 }];
      const e = sum(p) - s0, q = N.catalogQuote(c.cat), shown = +String(c.price).replace(/[^\d,]/g, '').replace(',', '.');
      n++;
      if (Math.abs(e - q) > 0.01 || Math.abs(shown - Math.round(q)) > 1) bad.push(`${c.cat}: kortelė ${c.price}, catalogQuote ${q.toFixed(2)}, sąmata ${e.toFixed(2)}`);
    });
    return { n, bad, core: !!(N.Core && N.Core.itemQuote) };
  }, uniq);
  ok(est.n >= 250 && est.bad.length === 0, `kortelės kaina = sąmatos kaina: ${est.n} daiktų (${est.core ? 'N.Core.itemQuote' : 'laikinas tempQuote – laukia S2 N.Core.itemQuote'})${est.bad.length ? ': ' + est.bad.slice(0, 4).join('; ') : ''}`);

  // 4. Paieška
  const search = async (q) => {
    await pg.evaluate(() => { const c = document.querySelector('#pb .cat'); if (c) c.dataset.old = '1'; });
    await pg.fill('#f-cq', q);
    await pg.waitForFunction((q) => { const c = document.querySelector('#pb .cat'), m = document.querySelector('#pb p.mu'); return N.App.catQuery === q && c && !c.dataset.old && m && /^Rasta:/.test(m.textContent.trim()); }, q, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(250);
    return pg.evaluate(() => ({ txt: (document.querySelector('#pb p.mu') || {}).textContent || '', cards: [...document.querySelectorAll('#pb .cat [data-cat]')].map((x) => { const s = x.querySelector('.cu-src'), a = s && s.querySelector('a[href]'); return { kind: x.dataset.kind, name: x.title.split(' · ')[0], src: s ? s.textContent.trim() : '', href: a ? a.href : '', price: (x.querySelector('em') || {}).textContent || '', approx: !!x.querySelector('.cu-approx'), img: !!x.querySelector('img[data-thumb]') }; }) })); };
  const k = await search('kėdė');
  const kinds = k.cards.map((c) => c.kind);
  const firstNonReal = kinds.findIndex((x) => x !== 'product' && x !== 'variant');
  const realAfter = firstNonReal < 0 ? [] : kinds.slice(firstNonReal).filter((x) => x === 'product' || x === 'variant');
  const synth = k.cards.filter((c) => c.kind === 'size' || /–\s*\d{2,3}(×\d{2,3})?\s*cm/.test(c.name));
  ok(k.cards.length > 0 && (kinds[0] === 'product') && realAfter.length === 0 && synth.length === 0 && k.cards.length <= 120,
    `paieška „kėdė“: ${k.txt.trim()}; pirmos – tikros prekės (${k.cards.slice(0, 3).map((c) => c.name + ' – ' + c.src).join('; ')}); sugeneruotų dydžių ${synth.length}`);
  const kReal = k.cards.filter((c) => c.kind === 'product' || c.kind === 'variant');
  ok(kReal.length >= 4 && kReal.every((c) => DATE.test(c.src) && /^https:\/\//.test(c.href)), `„kėdė“: ${kReal.length} tikrų prekių kortelių – visos su šaltiniu, data ir nuoroda`);
  const l = await search('lova 140');
  const lSizes = l.cards.filter((c) => c.kind === 'size');
  const lFirstSize = l.cards.findIndex((c) => c.kind === 'size'), lLastReal = l.cards.map((c) => c.kind).lastIndexOf('product');
  ok(l.cards[0] && l.cards[0].kind === 'product' && lSizes.length > 0 && lSizes.every((c) => c.approx || !/≈/.test(c.price)) && lSizes.some((c) => c.approx && /^≈/.test(c.price)) && (lLastReal < lFirstSize), `paieška „lova 140“: ${l.txt.trim()}; parametriniai dydžiai po prekių, pažymėti „≈ … apytikslė kaina“ (${lSizes.slice(0, 2).map((c) => c.name + ' ' + c.price).join('; ')})`);

  // 5. 3D miniatiūros (tingiai) ir nuoroda kortelėje
  await search('kėdė');
  await pg.waitForFunction(() => document.querySelectorAll('#pb .cu-pic.has3d').length >= 6, null, { timeout: 20000 }).catch(() => {});
  const th = await pg.evaluate(() => ({ imgs: document.querySelectorAll('#pb .cat img[data-thumb]').length, done: document.querySelectorAll('#pb .cu-pic.has3d').length, cards: document.querySelectorAll('#pb .cat [data-cat]').length, colored: document.querySelectorAll('#pb .cat img[data-tcol]').length }));
  ok(th.imgs === th.cards && th.done >= Math.min(6, th.cards) && th.colored > 0, `paieškos kortelėse 3D miniatiūros: ${th.done}/${th.cards} nupieštos (matomos – tingiai), ${th.colored} su KAT spalva`);
  await pg.screenshot({ path: path.join(OUT, 't37-katalogas.png') });
  const linkClick = await pg.evaluate(() => {
    const a = document.querySelector('#pb .ci a[data-ext]');
    if (!a) return null;
    const stop = (e) => e.preventDefault(); // testui – neatidaryti parduotuvės
    document.addEventListener('click', stop, true);
    const before = N.App.plan.toolOpt.cat || null;
    a.click();
    document.removeEventListener('click', stop, true);
    return { before, after: N.App.plan.toolOpt.cat || null, href: a.href };
  });
  ok(linkClick && linkClick.before === linkClick.after, `nuoroda kortelėje (${linkClick && linkClick.href}) nepradeda baldo dėjimo`);

  // parametrinis dydis daikto skydelyje: „≈“ ir paaiškinimas; parametrinio baldo šaltinis
  const panel = await pg.evaluate(() => {
    const A = N.App;
    const it = { id: 't37', level: 0, cat: 'chair', x: 100, y: 100, rot: 0 };
    A.setTool('select'); A.catMode = null; A.p.items.push(it); A.p._rev++; A.select({ kind: 'item', id: 't37' });
    const pb = document.querySelector('#pb');
    return { chips: [...pb.querySelectorAll('[data-isize]')].map((x) => x.textContent), note: /apytikslė/.test(pb.textContent), src: (pb.querySelector('.cu-srcblk') || {}).textContent || '' };
  });
  ok(panel.chips.length >= 2 && panel.chips.some((t) => /≈/.test(t)) && panel.note && /apytikslė/.test(panel.src) && !/BAL-25|rev \d|lentel/i.test(panel.src), `daikto „Kėdė“ skydelis: parametriniai dydžiai „${panel.chips.slice(0, 2).join('“, „')}“…, šaltinis „${panel.src.trim()}“`);

  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `T37 KATALOGAS: ${fails.length} KLAIDOS` : `T37 KATALOGAS: OK (${d.line}; ${d.S.sizes} parametrinių dydžių ne prekės)`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
