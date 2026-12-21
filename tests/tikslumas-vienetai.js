// TIKSLUMAS: vienetų, PVM, pinigų formato ir pakuočių apvalinimo regresija (TK-401…TK-406, docs/reports/tikslumas-vienetai.md).
// node tests/tikslumas-vienetai.js
//   A dalis – grynas node (vm): N.Packs.count / ceilTo (pakuotės ir medžiagų kiekiai aukštyn su epsilon), N.Core.money / money2 / num2.
//   B dalis – Playwright (listen(0)): dokumentai visuose šablonuose – PVM žymos, eilučių suma = „Iš viso“ (2 skaitmenys po kablelio),
//   medžiagų žiniaraščio ir užsakymų pakuočių invariantai, statybininko XLSX eilutės centais.
// Rankiniai atsakymai (A dalis) – iš anksto apskaičiuoti, ne iš programos.
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const ROOT = path.join(__dirname, '..', 'app');
let ok = 0, bad = 0;
const chk = (c, msg, det) => { if (c) ok++; else bad++; console.log(`  ${c ? '✓' : '✗'} ${msg}${!c && det !== undefined ? ' – ' + JSON.stringify(det) : ''}`); };

/* ---------- A. Grynos funkcijos ---------- */
console.log('A. Pakuotės, kiekių apvalinimas, pinigų formatas (node)');
const ctx = { window: {}, console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
for (const f of ['js/core/format.js', 'js/grk-data.js', 'js/quantities.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const N = ctx.window.N;
N.LOCALE = 'lt-LT';
const P = N.Packs, pk = (size) => ({ size, unit: 'm²', name: 'pak.' });
// TK-404: pakuotės – visada aukštyn, bet slankiojo kablelio paklaida papildomos pakuotės neprideda
chk(P.count(2.0000001 * 2.2, pk(2.2)) === 2, 'TK-404: 2,0000001 pakuotės → 2 (buvo 3)', P.count(2.0000001 * 2.2, pk(2.2)));
chk(P.count(4.4, pk(2.2)) === 2, 'tikslus kartotinis 4,4 m² ÷ 2,2 → 2', P.count(4.4, pk(2.2)));
chk(P.count(0.1 + 0.2, pk(0.1)) === 3, '(0,1 + 0,2) ÷ 0,1 = 3,0000000000000004 → 3', P.count(0.1 + 0.2, pk(0.1)));
chk(P.count(37.2, pk(0.15)) === 248, 'EPS 37,2 m³ ÷ 0,15 = 248,00000000000003 → 248 (dvibutis)', P.count(37.2, pk(0.15)));
chk(P.count(4.41, pk(2.2)) === 3, '4,41 m² ÷ 2,2 = 2,0045 → 3 (aukštyn)', P.count(4.41, pk(2.2)));
chk(P.count(2.2 * 2.00001, pk(2.2)) === 3, '2,00001 pakuotės (virš tolerancijos) → 3', P.count(2.2 * 2.00001, pk(2.2)));
chk(P.count(0, pk(2.2)) === 0 && P.count(-3, pk(2.2)) === 0 && P.count(1e-12, pk(2.2)) === 0, '0, neigiamas ir 1e-12 kiekis → 0 pakuočių');
chk(P.count(1e-7, pk(2.2)) === 1 && P.count(0.01, pk(10)) === 1, 'labai mažas teigiamas kiekis (1e-7, 0,01) → 1 pakuotė');
chk(P.count(5, null) === 0 && P.count(5, { size: 0 }) === 0, 'be pakuotės ar su nuliniu dydžiu → 0 (ne Infinity)');
// TK-405: medžiagų žiniaraščio kiekiai aukštyn iki 0,1 / 1 su epsilon
chk(P.ceilTo(24.200000000000003, 0.1) === 24.2, 'TK-405: 24,200000000000003 m² → 24,2 (buvo 24,3)', P.ceilTo(24.200000000000003, 0.1));
chk(P.ceilTo(1656.0000000000002, 1) === 1656, 'TK-405: 1656,0000000000002 vnt → 1656 (buvo 1657)', P.ceilTo(1656.0000000000002, 1));
chk(P.ceilTo(7540.000000000001, 1) === 7540, '7540,000000000001 plytų → 7540 (buvo 7541)', P.ceilTo(7540.000000000001, 1));
chk(P.ceilTo(24.21, 0.1) === 24.3 && P.ceilTo(3.3000000000000003, 0.1) === 3.3 && P.ceilTo(10.01, 1) === 11, '24,21 → 24,3; 3,3000000000000003 → 3,3; 10,01 → 11');
// TK-403: pinigai – santraukos sveikais eurais (T33), dokumentų eilutės – 2 skaitmenys po kablelio
const sp = (s) => s.replace(/[  ]/g, ' ');
chk(sp(N.Core.money(1234567.4)) === '1 234 567 €', 'N.Core.money – sveiki eurai, tarpas tūkstančiams (T33 nepakeista)', N.Core.money(1234567.4));
chk(sp(N.Core.money2(1234.5)) === '1 234,50 €', 'N.Core.money2(1234,5) = „1 234,50 €“ (kablelis, 2 skaitmenys)', N.Core.money2(1234.5));
chk(sp(N.Core.num2(12.5)) === '12,50' && sp(N.Core.num2(0.004)) === '0,00' && sp(N.Core.num2(-0.004)) === '0,00', 'N.Core.num2: 12,5 → „12,50“, ±0,004 → „0,00“ (ne „-0,00“)');
chk(sp(N.Core.money(100, { markup: 15, dec: 2 })) === '115,00 €' && sp(N.Core.money(100, { markup: 15 })) === '115 €', 'antkainis su dec: 2 → „115,00 €“, be dec – „115 €“');

/* ---------- B. Dokumentai programoje ---------- */
const { chromium } = require('playwright');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);

(async () => {
  console.log('B. Dokumentai (Playwright, visi šablonai)');
  // statinė apsauga: programos kainos – su PVM (prices.js, glossary.js N.VAT_RATE); „be PVM“ dokumentuose – klaida (TK-401)
  const bePVM = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && f !== 'i18n-en.js' && f !== 'view3d.js')
    // kainų duomenų šaltinių citatos ("src": "… 25 € be PVM") – šaltinio kaina, ne dokumento tekstas (įkainis jau su PVM: 25 × 1,21 ≈ 30 €)
    // 2026-12-21: ir "col" – apdailos katalogo (apdaila-papildymai.js stairKits) šaltinio pastaba „kaina be PVM“, vartotojui nerodoma (skydelis rodo tik n, eur, g);
    // pačios be PVM kainos perskaičiuotos su PVM (A, e147449)
    .filter((f) => /be PVM/.test(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').replace(/"(src|col)":\s*"[^"]*"/g, '').replace(/šaltinio kainos be PVM perskaičiuotos × 1,21/g, ''))); // A (2026-12-21): užrašas „visos su 21 % PVM (šaltinio kainos be PVM perskaičiuotos × 1,21)“ – paaiškinimas, ne kaina be PVM
  chk(!bePVM.length, 'TK-401: jokiame dokumente nerašoma „be PVM“ (visos kainos su PVM)', bePVM);
  chk(/T\(t\('Statybos kaina'\)\.toUpperCase\(\) \+ ' · ' \+ t\('su PVM'\)/.test(fs.readFileSync(path.join(ROOT, 'js/pdf-client.js'), 'utf8')), 'TK-402: kliento PDF kainos bloke „su PVM“ – visada, ne tik statybininko režime');

  const exS = fs.readFileSync(path.join(ROOT, 'js/export.js'), 'utf8').match(/'[^'\n]*Kain[^'\n]*eur[^'\n]*'/g) || [];
  chk(exS.length >= 3 && exS.every((x) => /su PVM/.test(x)), `TK-402: pilno PDF tekstai apie kainas (${exS.length}) – visi „su PVM“, ir savikainos pasiūlyme`, exS.filter((x) => !/su PVM/.test(x)));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Trades && N.Orders && N.OpenSched && N.XLSX, null, { timeout: 60000 });
  const R = await pg.evaluate(async () => {
    const num = (s) => +String(s).replace(/[\s  ]/g, '').replace(',', '.');
    const out = [];
    for (const tp of N.TEMPLATES) {
      N.App.newFromTemplate(tp.id);
      const A = N.App, p = A.p, est = N.estimate(p);
      const r = { id: tp.id, n: est.lines.length };
      // medžiagų žiniaraštis: kiekis ≥ poreikis ir < poreikis + žingsnis; pakuotės aukštyn
      const bom = N.BOM(p, est);
      r.bomBad = bom.filter((x) => { const st = x.unit === 'vnt' || x.raw >= 100 ? 1 : 0.1; return x.qty < x.raw - 1e-6 * st || x.qty - x.raw >= st - 1e-9; }).map((x) => [x.name, x.raw, x.qty]);
      r.bomPackBad = bom.filter((x) => x.packs != null).filter((x) => { const k = N.Packs.of(x.name, x.unit); return x.packs * k.size < x.raw - 1e-6 * k.size || (x.packs - 1) * k.size >= x.raw - 1e-9; }).map((x) => [x.name, x.raw, x.packs]);
      // TK-407: atsarginė norma išlaiko eilutės vienetą – metrais matuojami stogo elementai (STD-18/20/21/22) žiniaraštyje – metrais
      r.fbN = 0; r.fbBad = [];
      est.lines.filter((l) => /^STD-(18|2\d)$/.test(l.id) && l.unit === 'm').forEach((l) => {
        const q = est.lines.filter((x) => x.name === l.name && x.unit === 'm').reduce((a, x) => a + x.qty, 0);
        const x = bom.find((y) => y.name === l.name && y.unit === 'm'), sq = bom.find((y) => y.name === l.name && y.unit !== 'm'); r.fbN++;
        // „Parapeto skarda“ dar ateina iš STO-04 normos (0,15 m / m²) – todėl ≥, ne =
        if (!x || sq || x.raw < q * 1.05 - 1e-6 || (l.id !== 'STD-18' && Math.abs(x.raw - q * 1.05) > 1e-6)) r.fbBad.push([l.id, l.name, l.qty, x && x.unit, x && x.raw, sq && sq.unit]);
      });
      // užsakymai: pakuotės aukštyn, suma = sąmatos medžiagos
      const O = N.Orders.orders(A);
      r.ordSum = O.list.reduce((a, o) => a + o.sum, 0); r.ordMat = O.materials;
      r.ordPackBad = []; O.list.forEach((o) => o.lines.forEach((l) => { if (l.packs != null && !(l.packs >= 1 && l.roundedQty >= l.qty - 0.006)) r.ordPackBad.push([l.code, l.qty, l.packs, l.roundedQty]); }));
      r.ordCsvPVM = /Kainos su PVM/.test(N.Orders.csv(A));
      // langų ir durų žiniaraštis: eilučių sumos (2 skaitmenys) = „Iš viso“; žymė „su PVM“
      const M = N.OpenSched.marks(p), rows = N.OpenSched.rows(p);
      r.osRowsSum = rows.reduce((a, x) => a + num(x[9]), 0); r.osTotal = M.total; r.osRows = rows.length;
      r.osFmt = rows.every((x) => /^\d[\d\s  ]*,\d{2}$/.test(x[8]) && /^\d[\d\s  ]*,\d{2}$/.test(x[9]));
      // rangovų paketai: CSV eilutės ir „Iš viso (su PVM)“ (be PDF – tik CSV iš tų pačių eilučių)
      r.tr = N.Trades.LIST.map((T) => {
        const f = T.filter || ((l) => T.stages.includes(l.stage)); const LS = est.lines.filter(f);
        return { id: T.id, n: LS.length, sum2: LS.reduce((a, l) => a + Math.round(l.t * 100) / 100, 0), tot: LS.reduce((a, l) => a + l.t, 0) };
      });
      // sąmatos CSV: „Iš viso, € (su PVM)“ = eilučių suma centais
      const csv = N.estimateCSV(p), m = /Iš viso, € \(su PVM\);(-?[\d,]+)/.exec(csv);
      r.csvTot = m ? num(m[1]) : null; r.estTot = est.total; r.csvPVM = /Kainos su PVM/.test(csv);
      out.push(r);
    }
    // rangovo paketo CSV (vienas šablonas – PDF kūrimas lėtas): eilutės centais, suma = Σ eilučių, „su PVM“
    N.App.newFromTemplate('seimos-100');
    let trCsv = null;
    try { N._pdfFast = true; const t = await N.Trades.build(N.App, 'openings'); trCsv = t.info.csv; } catch (e) { trCsv = 'ERR ' + e.message; } finally { N._pdfFast = false; }
    // statybininko XLSX: eilutės „Kaina užsakovui“ centais (ROUND(…;2)), Σ = „Kaina užsakovui“ santraukoje ± 0,005 × eil.
    const P = N.Pro, save = JSON.stringify(P.s);
    P.s.on = true; P.s.markup = 15; N.App.p._rev++;
    const xl = new TextDecoder().decode(N.XLSX.build(N.App.p));
    P.s = JSON.parse(save); N.App.p._rev++;
    const est = N.estimate(N.App.p);
    const sumK = est.lines.reduce((a, l) => a + Math.round(l.t * 1.15 * 100) / 100, 0);
    const wsched = N.Drawings && N.Drawings.kinds && N.Drawings.kinds.wsched ? N.Drawings.kinds.wsched.list(N.App.p) : [];
    let wsTxt = ''; try { wsTxt = wsched.length ? N.Drawings.sheetSVG(N.App.p, 'wsched', wsched[0]).svg : ''; } catch (e) { wsTxt = 'ERR ' + e.message; }
    return { out, trCsv, xlRound2: /ROUND\(H2\*\(1\+Santrauka!\$B\$8\),2\)/.test(xl), xlRound0: /,0\)<\/f>/.test(xl), xlFmt: /formatCode="#,##0\.00\\ &quot;€&quot;"/.test(xl), sumK, cl: est.total * 1.15, nL: est.lines.length, wsPVM: /su PVM/.test(wsTxt), wsBe: /be PVM/.test(wsTxt), wsN: wsched.length };
  });
  const L = R.out;
  chk(L.every((r) => !r.bomBad.length), `TK-405: medžiagų žiniaraštis ${L.length} šablonuose – kiekis aukštyn, bet < poreikis + žingsnis (0,1 / 1 vnt)`, L.filter((r) => r.bomBad.length).map((r) => [r.id, r.bomBad.slice(0, 3)]));
  chk(L.every((r) => !r.bomPackBad.length), 'TK-404: žiniaraščio pakuotės – mažiausias pakankamas skaičius (n × dydis ≥ poreikis > (n−1) × dydis)', L.filter((r) => r.bomPackBad.length).map((r) => [r.id, r.bomPackBad.slice(0, 3)]));
  chk(L.reduce((a, r) => a + r.fbN, 0) > 0 && L.every((r) => !r.fbBad.length), `TK-407: kraigai, slėniai, vėjalentės, parapeto skarda (STD-18/20/21/22, m) žiniaraštyje – „m“ × 1,05, ne „m²“ × 1,12 (${L.reduce((a, r) => a + r.fbN, 0)} eil.)`, L.filter((r) => r.fbBad.length).map((r) => [r.id, r.fbBad.slice(0, 2)]));
  chk(L.every((r) => !r.ordPackBad.length && Math.abs(r.ordSum - r.ordMat) < 0.01), 'užsakymai: pakuotės ≥ 1, kiekis su pakuotėmis ≥ kiekis; užsakymų suma = sąmatos medžiagos', L.filter((r) => r.ordPackBad.length).map((r) => [r.id, r.ordPackBad.slice(0, 2)]));
  chk(L.every((r) => r.ordCsvPVM && r.csvPVM), 'TK-402: užsakymų ir sąmatos CSV – „Kainos su PVM, eurais.“');
  chk(L.every((r) => r.osFmt && Math.abs(r.osRowsSum - r.osTotal) <= 0.005 * r.osRows + 1e-9), `TK-403: langų ir durų žiniaraštis – vnt. kaina ir suma su 2 skaitmenimis, Σ eilučių = „Iš viso“ (± 0,005 € × eil.; buvo iki 7 €)`, L.filter((r) => !(r.osFmt && Math.abs(r.osRowsSum - r.osTotal) <= 0.005 * r.osRows + 1e-9)).map((r) => [r.id, r.osRowsSum, r.osTotal]));
  chk(L.every((r) => r.tr.every((x) => Math.abs(x.sum2 - x.tot) <= 0.005 * x.n + 1e-9)), 'TK-403: rangovų paketai – Σ eilučių centais = „Iš viso“ (± 0,005 € × eil.; su sveikais eurais buvo iki 7 €)');
  chk(L.every((r) => r.csvTot != null && Math.abs(r.csvTot - r.estTot) <= 0.005), 'TK-403: sąmatos CSV „Iš viso, € (su PVM)“ = sąmatos suma centais (buvo suapvalinta iki euro)', L.filter((r) => !(r.csvTot != null && Math.abs(r.csvTot - r.estTot) <= 0.005)).map((r) => [r.id, r.csvTot, r.estTot]));
  // rangovo paketo CSV
  const rows = String(R.trCsv || '').split('\r\n').map((x) => x.split(';'));
  const data = rows.filter((x) => x.length === 9 && /^[A-Z]{3}-|^KAT/.test(x[1]));
  const totRow = rows.find((x) => x[2] === 'Iš viso (su PVM)');
  const n2 = (s) => +String(s).replace(',', '.');
  const sumT = data.reduce((a, x) => a + n2(x[7]), 0);
  chk(/Kainos su PVM, eurais/.test(R.trCsv) && !/be PVM/.test(R.trCsv), 'TK-401: rangovo paketo CSV – „su PVM“, ne „be PVM“', String(R.trCsv).slice(0, 120));
  chk(data.length > 0 && data.every((x) => /^-?\d+,\d{2}$/.test(x[5]) && /^-?\d+,\d{2}$/.test(x[7])) && totRow && Math.abs(n2(totRow[7]) - sumT) <= 0.005 * data.length + 1e-9, `TK-403: rangovo paketo CSV – sumos „1234,50“ (be tūkstančių tarpų), Σ eilučių ${sumT.toFixed(2)} = „Iš viso“ ${totRow ? totRow[7] : '?'}`, data.slice(0, 2));
  // XLSX
  chk(R.xlRound2 && !R.xlRound0 && R.xlFmt, 'TK-406: statybininko XLSX – „Kaina užsakovui“ eilutėse ROUND(…;2), santraukoje ROUND(…;2), pinigų formatas #,##0.00 €');
  chk(Math.abs(R.sumK - R.cl) <= 0.005 * R.nL, `TK-406: Σ eilučių „Kaina užsakovui“ ${R.sumK.toFixed(2)} ≈ suma × 1,15 ${R.cl.toFixed(2)} (± 0,005 € × ${R.nL}; su sveikais eurais buvo iki 19 €)`);
  chk(!R.wsN || (R.wsPVM && !R.wsBe), 'TK-401: langų ir durų žiniaraščio lape – „su PVM“', { n: R.wsN, pvm: R.wsPVM, be: R.wsBe });
  chk(!errs.length, 'be JS klaidų puslapyje', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(`TIKSLUMAS VIENETAI: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
