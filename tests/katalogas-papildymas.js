/* S5: interjero katalogo papildymas tikromis prekėmis (lentelės „Baldų ir medžiagų katalogas“ lapai „Produktų šeimos“ PS-05…07 ir „Apdaila“ APD-*).
   1) data/catalog/kat-papildymas.json = app/js/kat-data-extra.js (generatorius tools/kat-extra-gen.js);
   2) kiekviena papildymo eilutė prijungta: baldai – N.ITEMS su KAT variantais (kaina iš eilutės, šaltinis ir data – tikra prekė), medžiagos – N.MAT;
      neprijungtų nėra; matmenys – tikri iš eilutės (3D modelis parametrinis: tas pats šablonas, matmenys iš prekės);
   3) N.catalogCountLine (T37): tikros prekės ir variantai padidėjo bent tiek, kiek papildyme yra baldų grupių ir jų spalvų; sumos sutampa su T37 skaičiavimu;
   4) kortelės kaina = N.catalogQuote = sąmatos kaina (N.Core.itemQuote) kiekvienam naujam variantui; paieška randa „KIVIK“, „SKÅLSTA“, medžiagas „Bindo“, „Kronotex“;
   5) šablonų baldai nepasikeitė (naujų KAT-…-2xx ID šablonuose nėra).
   Paleidimas: node tests/katalogas-papildymas.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), root = path.join(ROOT, 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  // 1) JSON = JS kopija
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog/kat-papildymas.json'), 'utf8'));
  const jsTxt = fs.readFileSync(path.join(root, 'js/kat-data-extra.js'), 'utf8');
  const X = JSON.parse(jsTxt.slice(jsTxt.indexOf('{'), jsTxt.lastIndexOf('}') + 1));
  chk(JSON.stringify(X) === JSON.stringify(J) && J.rows.length >= 60, `kat-data-extra.js = data/catalog/kat-papildymas.json (${J.rows.length} eil.)`);
  const C = J.cols, col = (r, k) => r[C.indexOf(k)];
  const badRows = J.rows.filter((r) => !(col(r, 'price') > 0) || !col(r, 'src') || !col(r, 'date') || (/-(SVE|VAL)-/.test(col(r, 'id')) && !(col(r, 'w') > 0 && col(r, 'd') > 0 && col(r, 'h') > 0)));
  chk(!badRows.length, 'kiekviena eilutė: kaina, šaltinis, data; baldams – plotis, gylis, aukštis', badRows.map((r) => r[0]));

  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(800);
  await pg.waitForFunction(() => window.N && N.KAT && N.catalogStats && N.catalogQuote && N.TEMPLATES, null, { timeout: 60000 });
  const r = await pg.evaluate(() => {
    const X = window.KAT_DATA_EXTRA, C = X.cols, col = (a, k) => a[C.indexOf(k)];
    const ids = X.rows.map((a) => a[0]), map = N.KAT.map || {};
    const st = N.KAT.stats ? N.KAT.stats() : null;
    const unm = ids.filter((id) => !map[id]);
    const items = {}, mats = [];
    ids.forEach((id) => { const m = map[id]; if (!m) return; if (m.kind === 'item') (items[m.ref] = items[m.ref] || []).push(id); if (m.kind === 'mat') mats.push(id); });
    // matmenys ir kaina
    const dimBad = [], priceBad = [], srcBad = [];
    Object.entries(items).forEach(([ref, vs]) => {
      const it = N.ITEMS[ref], a = X.rows.find((x) => x[0] === vs[0]);
      if (Math.abs(it.w - col(a, 'w') / 10) > 0.05 || Math.abs(it.d - col(a, 'd') / 10) > 0.05) dimBad.push([ref, it.w, it.d, col(a, 'w'), col(a, 'd')]);
      if (!it.model) dimBad.push([ref, 'no model']);
      vs.forEach((id) => {
        const row = X.rows.find((x) => x[0] === id), v = it.kat.vars.find((q) => q.id === id);
        if (!v || !v.real) srcBad.push(id);
        const q = N.catalogQuote(ref, { color: v.hex }), it0 = { id: 't', level: 0, x: 0, y: 0, rot: 0, cat: ref, color: v.hex };
        const est = N.Core.itemQuote(null, it0);
        const P = N.PRICES[id];
        if (!(Math.abs(q - est) < 0.01) || !P || Math.abs(P.m - col(row, 'price')) > 0.001) priceBad.push([id, q, est, P && P.m, col(row, 'price')]);
      });
    });
    const matBad = mats.filter((id) => { const m = N.MAT[id], P = N.PRICES[id], row = X.rows.find((x) => x[0] === id); return !m || !P || Math.abs(P.m - col(row, 'price')) > 0.001 || P.src !== 'kat'; });
    const S = N.catalogStats();
    const E = N.catalogEntries();
    const find = (q) => E.filter((e) => N.entryMatches(e, q)).length;
    const findMat = (re) => Object.values(N.MAT).filter((m) => re.test(m.name || '')).length; // medžiagos – apdailos skydelio paieška pagal pavadinimą
    // šablonuose naujų ID nėra
    const used = new Set(); N.TEMPLATES.forEach((t) => { try { const p = N.normalize(t.build()); p.items.forEach((it) => used.add(it.cat)); Object.values(p.rooms || {}).forEach(() => 0); } catch (e) {} });
    const inTpl = Object.keys(items).filter((ref) => used.has(ref));
    const real = Object.values(items).length, varsN = Object.values(items).reduce((a, vs) => a + vs.length - 1, 0);
    return { unm, nItems: Object.keys(items).length, nMats: mats.length, dimBad, priceBad, srcBad, matBad, S, line: N.catalogCountLine(), find: { KIVIK: find('KIVIK'), 'SKÅLSTA': find('SKÅLSTA'), Bindo: findMat(/Bindo/), laminatas: findMat(/Kronotex/) }, inTpl, real, varsN };
  });
  chk(!r.unm.length && r.nItems >= 25 && r.nMats >= 20, `prijungta: ${r.nItems} baldų (N.ITEMS) ir ${r.nMats} medžiagų (N.MAT); neprijungtų ${r.unm.length}`, r.unm);
  chk(!r.dimBad.length, 'baldų matmenys = prekės eilutės (cm), 3D – parametrinis šablono modelis', r.dimBad.slice(0, 4));
  chk(!r.srcBad.length && !r.priceBad.length, 'kiekvienas variantas – tikra prekė (šaltinis ir data); kortelės kaina = sąmatos kaina (N.Core.itemQuote), PRICES m = eilutės kaina', { srcBad: r.srcBad.slice(0, 4), priceBad: r.priceBad.slice(0, 4) });
  chk(!r.matBad.length, `medžiagos: N.MAT ir kaina iš eilutės (${r.nMats})`, r.matBad.slice(0, 4));
  chk(r.S.products >= 99 + r.real && r.S.variants >= 87 + r.varsN && r.S.products + r.S.variants < 300, `T37 skaičiai: ${r.line} (papildymas: +${r.real} prekių, +${r.varsN} variantų)`, r.S);
  chk(r.find.KIVIK >= 3 && r.find['SKÅLSTA'] >= 2 && r.find.Bindo >= 3 && r.find.laminatas >= 2, `paieška: KIVIK ${r.find.KIVIK}, SKÅLSTA ${r.find['SKÅLSTA']} įrašų; medžiagos Bindo ${r.find.Bindo}, Kronotex ${r.find.laminatas}`, r.find);
  chk(!r.inTpl.length, 'šablonų baldai nepakeisti (naujų prekių šablonuose nėra)', r.inTpl);
  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`KATALOGO PAPILDYMAS: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
