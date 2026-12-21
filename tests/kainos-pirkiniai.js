// K: pirkinių sąrašas (BOM) – app/js/pirkiniai.js. 29 šablonai: Σ pirkinių = sąmatos medžiagos (m), + darbai = sąmatos suma; tikros prekės turi
// parduotuvę ir nuorodą; CSV / XLSX / PDF eksportas; dialogas. Naudojimas: node tests/kainos-pirkiniai.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 700)); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Orders, null, { timeout: 60000 });
  if (!(await pg.evaluate(() => !!window.N.Shopping))) await pg.addScriptTag({ url: '/js/pirkiniai.js' }); // P įtraukia į index.html (→ P)
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  const R = await pg.evaluate(() => {
    const out = [];
    N.TEMPLATES.forEach((t) => {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, est = N.App.est(), B = N.Shopping.build(p, est);
      const m = est.lines.reduce((a, l) => a + l.m, 0), d = est.lines.reduce((a, l) => a + l.d, 0);
      out.push({ id: t.id, n: B.rows.length, dm: Math.abs(B.total - m), dd: Math.abs(B.labour - d), dt: Math.abs(B.total + B.labour - est.lines.reduce((a, l) => a + l.t, 0)),
        bad: B.rows.filter((r) => !(r.qty >= 0) || !isFinite(r.sum) || !isFinite(r.unitPrice) || !r.name || !r.unit && r.qty > 0).map((r) => r.code),
        badUrl: B.rows.filter((r) => r.url && !/^https?:\/\//.test(r.url)).map((r) => r.code), shopNoUrl: B.rows.filter((r) => r.kind === 'prekė' && (!r.shop || !r.url)).map((r) => r.code),
        secs: B.sections.map((s) => s.rows.length), link: B.withLink });
    });
    return out;
  });
  const worst = (k) => Math.max(...R.map((x) => x[k]));
  chk(R.length >= 29, `šablonų: ${R.length}`);
  chk(worst('dm') < 0.06, `Σ pirkinių = sąmatos medžiagos (didžiausias skirtumas ${worst('dm').toFixed(3)} €)`, R.filter((x) => x.dm >= 0.06).map((x) => x.id + ' ' + x.dm));
  chk(worst('dd') < 0.06 && worst('dt') < 0.06, `darbai atskirai: pirkiniai + darbai = sąmata (skirtumas ${worst('dt').toFixed(3)} €)`);
  chk(R.every((x) => x.n > 40 && x.secs[1] > 20), 'kiekviename šablone yra pirkinių (medžiagos ir gaminiai > 20 eil.)', R.filter((x) => !(x.n > 40)).map((x) => x.id));
  chk(R.every((x) => !x.bad.length && !x.badUrl.length && !x.shopNoUrl.length), 'eilutės be NaN / tuščių pavadinimų; nuorodos – tik http(s); „prekė“ visada su parduotuve', R.filter((x) => x.bad.length || x.badUrl.length || x.shopNoUrl.length));
  chk(R.every((x) => x.link / x.n > 0.6), `daugumai eilučių (>60 %) yra parduotuvė / šaltinis / paieška (mažiausia dalis ${Math.round(Math.min(...R.map((x) => x.link / x.n)) * 100)} %)`);

  // tikra prekė su katalogo nuoroda
  const P = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p;
    const def = Object.values(N.ITEMS).find((x) => x.ik && x.ik.real && x.kat && x.kat.vars.some((v) => N.KAT.byId[v.id] && N.KAT.byId[v.id].url) && x.price && !/^ELE/.test(x.price) && !x.stairs);
    const lvl = p.levels && p.levels[0] ? p.levels[0].id || 0 : 0;
    const before = N.Shopping.build(p);
    p.items.push({ id: 'T-' + Date.now(), cat: def.id, x: 300, y: 300, rot: 0, level: lvl });
    p._rev = (p._rev || 0) + 1; N.Core.derive.invalidate && N.Core.derive.invalidate(p);
    const B = N.Shopping.build(p, N.estimate(p));
    const row = B.rows.find((r) => r.cat === def.id);
    const est = N.estimate(p);
    const m = est.lines.reduce((a, l) => a + l.m, 0);
    return { row: row && { name: row.name, brand: row.brand, sku: row.sku, shop: row.shop, url: row.url, kind: row.kind, sum: row.sum, qty: row.qty }, dm: Math.abs(B.total - m), grew: B.total - before.total, sec: row && row.sec };
  });
  chk(P.row && P.row.kind === 'prekė' && /^https:\/\/www\.ikea\.com\//.test(P.row.url) && P.row.brand === 'IKEA' && P.row.shop && P.row.qty === 1, 'katalogo prekė: gamintojas, parduotuvė ir nuoroda į prekę', P);
  chk(P.dm < 0.06 && P.grew > 1, `pridėjus prekę sąrašas ir sąmata auga kartu (+${(P.grew || 0).toFixed(2)} €)`, P);

  // pasirinkta apdailos prekė (grindys su tikra nuoroda)
  const F = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p;
    const mid = Object.keys(N.MAT).find((k) => N.MAT[k].group === 'floor' && N.MAT[k].src && N.MAT[k].src.url && N.MAT[k].price);
    p.rooms.forEach((r) => { r.floor = mid; });
    p._rev = (p._rev || 0) + 1; N.Core.derive.invalidate && N.Core.derive.invalidate(p);
    const B = N.Shopping.build(p, N.estimate(p));
    const row = B.rows.find((r) => r.code === N.MAT[mid].price && r.sec === 'Medžiagos ir gaminiai');
    return { mid, row: row && { code: row.code, product: row.product, shop: row.shop, url: row.url, kind: row.kind }, want: N.MAT[mid].src.url };
  });
  chk(F.row && F.row.kind === 'prekė' && F.row.url === F.want && F.row.product, 'pasirinktos grindys: eilutėje – konkreti prekė ir nuoroda', F);

  // eksportas
  const X = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100');
    const app = N.App, B = N.Shopping.build(app.p);
    const csv = N.Shopping.csv(app);
    const lines = csv.split('\r\n');
    const hi = lines.findIndex((l) => /^Skyrius;Kodas/.test(l));
    const cnt = (l) => { let q = false, c = 0; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ';' && !q) c++; } return c; };
    const dataLines = lines.slice(hi + 1).filter((l) => l && !/^;;/.test(l));
    const x = N.Shopping.xlsx(app), xb = new Uint8Array(await x.arrayBuffer());
    const xt = new TextDecoder('latin1').decode(xb);
    let pdfInfo = null;
    try { const pb = await N.Shopping.pdf(app); const pbytes = new Uint8Array(await pb.arrayBuffer()); pdfInfo = { size: pb.size, head: String.fromCharCode(...pbytes.slice(0, 5)) }; } catch (e) { pdfInfo = { err: String(e).slice(0, 160) }; }
    return { rows: B.rows.length, hi, headCols: cnt(lines[hi]), dataLines: dataLines.length, colsOk: dataLines.every((l) => cnt(l) === cnt(lines[hi])), bom: csv.charCodeAt(0) === 0xFEFF, xsize: xb.length, xsig: String.fromCharCode(xb[0], xb[1]), xhas: ['xl/worksheets/sheet1.xml', 'HYPERLINK', 'SUM(I'].map((s) => xt.includes(s)), pdfInfo };
  });
  chk(X.hi >= 0 && X.bom && X.dataLines >= X.rows && X.colsOk, 'CSV: antraštė, BOM, visos eilutės su ta pačia stulpelių skaičiumi', { hi: X.hi, rows: X.rows, data: X.dataLines, colsOk: X.colsOk });
  chk(X.xsig === 'PK' && X.xsize > 3000 && X.xhas.every(Boolean), `XLSX: zip, lapas, nuorodos HYPERLINK ir suma (${X.xsize} B)`, X);
  chk(X.pdfInfo && X.pdfInfo.head === '%PDF-' && X.pdfInfo.size > 3000, `PDF: ${X.pdfInfo && (X.pdfInfo.size || X.pdfInfo.err)} B`, X.pdfInfo);

  // kaminai (X / Išorė p.roof.chimneys) – kaina sąmatoje (KAM-01…03, 2026-12-20) ir pirkinių sąraše su gaminio nuoroda; turėklų stilius
  const CH = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100'); const p = N.App.p;
    const e0 = N.estimate(p).total, R = N.RoofGeo.model(p), f = R.roofs[0].faces[0];
    const c = f.pts.reduce((a, q) => [a[0] + q[0] / f.pts.length, a[1] + q[1] / f.pts.length], [0, 0]);
    ['brick', 'steel', 'vent'].forEach((k, i) => N.Isore.chimneys.add(p, { x: c[0] + i * 40, y: c[1], kind: k }));
    p._rev++;
    const est = N.estimate(p), B = N.Shopping.build(p, est), K = est.lines.filter((l) => /^KAM-/.test(l.id));
    const rows = B.rows.filter((r) => /^KAM-/.test(r.code));
    return { n: K.length, d: est.total - e0, sumK: K.reduce((a, l) => a + l.m, 0), sumB: rows.reduce((a, r) => a + r.sum, 0), basis: K.every((l) => l.b && l.b.f), urls: rows.every((r) => /^https?:\/\/[^/]+\/.{12,}/.test(r.url)), srcPrice: ['KAM-01', 'KAM-02', 'KAM-03'].every((id) => N.PRICES[id] && N.PRICES[id].src === 'est') };
  });
  chk(CH.n === 3 && CH.d > 1500 && CH.basis && Math.abs(CH.sumK - CH.sumB) < 0.5 && CH.urls && CH.srcPrice, `kaminai: 3 sąmatos eilutės (KAM-01…03, +${Math.round(CH.d)} €), kiekio pagrindimas, pirkinių sąraše – gaminio nuoroda ir ta pati medžiagų suma`, CH);
  // dialogas
  const D = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100');
    const saved = []; const orig = N.App.saveBlob; N.App.saveBlob = async (bl, name) => { saved.push([name, bl.size]); return true; };
    N.Shopping.open(N.App);
    await new Promise((r) => setTimeout(r, 200));
    const f = document.getElementById('dlgf');
    const info = { rows: f.querySelectorAll('.sh-t tbody tr').length, btns: [...f.querySelectorAll('[data-shop]')].map((x) => x.dataset.shop), links: f.querySelectorAll('.sh-t a[href^="http"]').length, h2: (f.querySelector('h2') || {}).textContent };
    f.querySelector('[data-shop="csv"]').click(); await new Promise((r) => setTimeout(r, 300));
    f.querySelector('[data-shop="xlsx"]').click(); await new Promise((r) => setTimeout(r, 300));
    N.App.saveBlob = orig; document.getElementById('dlg').close();
    return Object.assign(info, { saved });
  });
  chk(D.rows > 50 && D.btns.join() === 'csv,xlsx,pdf' && D.links > 20 && D.saved.length === 2 && /\.csv$/.test(D.saved[0][0]) && /\.xlsx$/.test(D.saved[1][0]), 'dialogas: lentelė, nuorodos, CSV / XLSX / PDF mygtukai išsaugo failus', D);
  await pg.screenshot({ path: path.join(__dirname, '..', 'docs/reports/pirkiniai.png') }).catch(() => {});
  chk(errs.length === 0, 'be klaidų konsolėje ' + errs.slice(0, 2).join(' | '));
  await b.close(); srv.close();
  console.log(`PIRKINIAI: ${bad ? 'KLAIDA ' + ok + '/' + (ok + bad) : 'OK ' + ok + '/' + (ok + bad)}`);
  process.exit(bad ? 1 : 0);
})();
