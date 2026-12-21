// Statybininko režimas V2 (agentas B): kainoraščio importas (CSV, XLSX) ir projekto variantai su palyginimu PDF pasiūlyme.
// Naudojimas: node tests/rangovas.js [šablonas]; OUT=katalogas (numatyta /tmp/rangovas) – ten įrašomas pasiūlymo PDF ir ekrano kopijos.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { execSync } = require('child_process');
const root = path.join(__dirname, '../app'), OUT = process.env.OUT || '/tmp/rangovas', TPL = process.argv[2] || 'seimos-100';
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);

// Mažas XLSX (DEFLATE) – kaip iš Excel: sharedStrings, skaičiai, praleisti langeliai
function xlsx(rows) {
  const ss = [], si = (s) => { let i = ss.indexOf(s); if (i < 0) { i = ss.length; ss.push(s); } return i; };
  const col = (j) => String.fromCharCode(65 + j);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const sheet = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => (v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${col(j)}${i + 1}"><v>${v}</v></c>` : `<c r="${col(j)}${i + 1}" t="s"><v>${si(v)}</v></c>`)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Kainos" sheetId="1" r:id="rId7"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/></Relationships>',
    'xl/worksheets/sheet3.xml': sheet,
    'xl/sharedStrings.xml': `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${ss.map((s) => `<si><t>${esc(s)}</t></si>`).join('')}</sst>`,
  };
  const loc = [], cen = []; let off = 0;
  for (const [name, txt] of Object.entries(files)) {
    const raw = Buffer.from(txt), comp = zlib.deflateRawSync(raw), nm = Buffer.from(name), crc = zlib.crc32 ? zlib.crc32(raw) : 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc >>> 0, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc >>> 0, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, nm, comp); cen.push(c, nm); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(cen.length / 2, 8); e.writeUInt16LE(cen.length / 2, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – per „Pradėti nuo šablono“
  await (await pg.$(`[data-tpl="${TPL}"]`)).click(); await pg.waitForTimeout(2000);
  let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('KLAIDA:', m); } };

  // 1. CSV: antraštė, kabliataškis, kablelis, kabutės, pavadinimas be kodo, kitas mato vienetas, nežinoma eilutė
  const r1 = await pg.evaluate(async () => {
    const P = N.Pro; P.s.on = true; P.s.overrides = {}; P.s.markup = 10; P.apply();
    const e0 = N.estimate(N.App.p);
    const top = e0.lines.filter((l) => N.PRICES[l.id] && N.PRICES[l.id].u === 'm²').sort((a, b) => b.t - a.t)[0];
    const pr = N.PRICES[top.id], other = e0.lines.find((l) => l.id !== top.id && N.PRICES[l.id] && N.PRICES[l.id].u === 'vnt');
    const csv = `﻿Kodas;Pavadinimas;Mato vnt.;Medžiagos kaina, €;Darbo kaina, €\n${top.id};"${pr.name}";m2;"${(pr.m * 1.2).toFixed(2).replace('.', ',')}";${(pr.d * 0.9).toFixed(2).replace('.', ',')}\n;${N.PRICES[other.id].name};vnt.;1 234,50;100\nZZZ-99;Nežinoma pozicija;vnt;5;5\n${other.id};;m;1;1\n`;
    const rows = P.parseCSV(csv), g = P.guessMap(rows), list = P.matchRows(rows, g.map, g.header);
    const n = P.importRows(list.filter((r) => r.status === 'ok'), { file: 'test.csv' });
    P.apply();
    const e1 = N.estimate(N.App.p);
    const l1 = e1.lines.find((l) => l.id === top.id);
    return { g, st: list.map((r) => r.status + ':' + (r.id || '-') + ':' + r.how), n, own: e1.lines.filter((l) => l.src === 'own').length, m: N.PRICES[top.id].m, base: top.t, after: l1 && l1.t, other: N.PRICES[other.id].m, otherId: other.id, topId: top.id };
  });
  chk(r1.g.header === 0 && r1.g.map.id === 0 && r1.g.map.name === 1 && r1.g.map.u === 2 && r1.g.map.m === 3 && r1.g.map.d === 4, 'CSV stulpeliai atpažinti ' + JSON.stringify(r1.g));
  chk(r1.st[0].startsWith('ok:' + r1.topId + ':id'), 'eilutė pagal kodą ' + r1.st[0]);
  chk(r1.st[1].startsWith('ok:' + r1.otherId + ':name'), 'eilutė pagal pavadinimą ' + r1.st[1]);
  chk(r1.st[2].startsWith('none'), 'nežinoma eilutė ' + r1.st[2]);
  chk(r1.st[3].startsWith('unit:'), 'kitas mato vnt. ' + r1.st[3]);
  chk(r1.n === 2 && r1.own >= 2, 'importuota 2, sąmatoje savų eil. ' + r1.own);
  chk(Math.abs(r1.other - 1234.5) < 0.01, 'skaičius „1 234,50“ → ' + r1.other);
  chk(r1.after !== r1.base, 'sąmatos eilutė pasikeitė (savi įkainiai – be rinkos +10 %) ' + r1.base + ' → ' + r1.after);
  console.log('CSV:', r1.st.join(' | '));

  // 2. XLSX (DEFLATE, lapas ne sheet1, be antraštės) per tikrą failo įkėlimą ir peržiūros langą
  const xf = path.join(OUT, 'kainorastis.xlsx');
  const ids = await pg.evaluate(() => { const e = N.estimate(N.App.p); return [...new Set(e.lines.map((l) => l.id))].filter((id) => N.PRICES[id]).slice(0, 6).map((id) => [id, N.PRICES[id].name, N.PRICES[id].u, N.PRICES[id].m, N.PRICES[id].d]); });
  fs.writeFileSync(xf, xlsx([['Mano kainoraštis 2026', '', '', '', ''], ['ID', 'Pavadinimas', 'Vnt', 'Medžiagos €', 'Darbas €'], ...ids.map(([id, nm, u, m, d]) => [id, nm, u, Math.round(m * 1.1 * 100) / 100, Math.round(d * 1.05 * 100) / 100])]));
  await pg.evaluate(() => { N.App.setStep('cost'); });
  await pg.waitForTimeout(500);
  await pg.click('[data-act="pro-import"]');
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#d-pif')]);
  await fc.setFiles(xf);
  await pg.waitForSelector('#d-pitab tbody tr');
  const r2 = await pg.evaluate(() => ({ rows: document.querySelectorAll('#d-pitab tbody tr').length, sum: document.querySelector('#d-pisum').textContent, hdr: N.Pro._imp.header, map: N.Pro._imp.map }));
  await pg.screenshot({ path: path.join(OUT, 'importas.png') });
  chk(r2.rows === ids.length && r2.hdr === 1, 'XLSX peržiūra: ' + r2.rows + ' eil., antraštė ' + r2.hdr + ' ' + r2.sum);
  // stulpelio perskyrimas: medžiagos ← darbas ir atgal
  await pg.selectOption('select[data-map="m"]', '-1');
  const noM = await pg.evaluate(() => N.Pro._imp.list.every((r) => r.m == null));
  await pg.selectOption('select[data-map="m"]', '3');
  chk(noM, 'stulpelio susiejimą galima keisti');
  await pg.click('#d-piok'); await pg.waitForTimeout(400);
  const r3 = await pg.evaluate((ids) => ({ pl: N.Pro.s.priceList, ok: ids.every(([id, , , m]) => Math.abs(N.PRICES[id].m - Math.round(m * 1.1 * 100) / 100) < 0.011 || m === 0), saved: JSON.parse(localStorage.getItem('nk-pro') || '{}').priceList, block: (document.querySelector('#panel') || document.body).textContent.includes('Kainoraštis: kainorastis.xlsx') }), ids);
  chk(r3.ok && r3.pl && r3.pl.file === 'kainorastis.xlsx' && r3.saved && r3.saved.n === r3.pl.n, 'XLSX įkainiai pritaikyti ir išsaugoti Pro nustatymuose ' + JSON.stringify(r3.pl));
  chk(r3.block, 'sąmatoje rodomas kainoraščio įrašas');

  // 3. Variantai: A (dabartinis), B (karkasas + granulės), C (akytasis betonas, be rekuperacijos)
  const r4 = await pg.evaluate(async () => {
    const A = N.App, P = N.Pro;
    P.saveVariant(A, 'A – mūras, šilumos siurblys');
    A.p.exterior.structure = 'SIE-04'; A.p.utilities = Object.assign({}, A.p.utilities, { heat: 'INZ-33' }); A.commit();
    P.saveVariant(A, 'B – karkasas, granulės');
    A.p.exterior.structure = 'SIE-02'; A.p.utilities = Object.assign({}, A.p.utilities, { heat: 'INZ-02', recup: false }); A.commit();
    P.saveVariant(A, 'C – akytasis betonas');
    P.saveVariant(A, 'D – per daug');
    const rows = P.compare(A.p);
    const html = document.getElementById('panel') ? document.getElementById('panel').innerHTML : '';
    return { n: P.variants(A.p).length, rows: rows.map((r) => ({ name: r.name, total: Math.round(r.total), cls: r.cls, naud: r.naud, wall: r.pkg.wall, heat: r.pkg.heat })), ui: (html.match(/data-act="pro-vload"/g) || []).length };
  });
  chk(r4.n === 3, 'išsaugoti 3 variantai (4-as atmestas): ' + r4.n);
  chk(r4.rows.length === 4 && new Set(r4.rows.slice(1).map((r) => r.total)).size === 3, 'variantų kainos skiriasi');
  chk(r4.rows[2].wall === 'Medinis karkasas' && /Granulių/.test(r4.rows[2].heat), 'B paketas aprašytas: ' + r4.rows[2].wall + ' / ' + r4.rows[2].heat);
  chk(r4.rows.every((r) => r.cls && r.cls !== '—' && r.naud > 50), 'kiekvienam variantui klasė ir plotas');
  chk(r4.rows[3].cls !== 'A++', 'be rekuperacijos – ne A++ (' + r4.rows[3].cls + ')');
  chk(r4.ui === 3, 'skydelyje 3 variantų eilutės');
  r4.rows.forEach((r) => console.log('  ', r.name.padEnd(30), String(r.total).padStart(7), '€', r.cls.padEnd(4), r.naud.toFixed(1), 'm²', '|', r.wall, '|', r.heat));
  await pg.screenshot({ path: path.join(OUT, 'variantai.png'), fullPage: false });

  // 4. Atkūrimas ir „Atšaukti“
  const r5 = await pg.evaluate(() => {
    const A = N.App, P = N.Pro;
    const before = A.p.exterior.structure;
    P.loadVariant(A, 1);
    const loaded = A.p.exterior.structure, heat = A.p.utilities.heat, keep = P.variants(A.p).length;
    A.undo();
    return { before, loaded, heat, keep, back: A.p.exterior.structure, keep2: P.variants(A.p).length };
  });
  chk(r5.loaded === 'SIE-04' && r5.heat === 'INZ-33' && r5.keep === 3, 'variantas B atkurtas, variantai liko');
  chk(r5.back === r5.before && r5.keep2 === 3, 'atšaukus grįžta ankstesnė būsena');

  // 5. Komercinis PDF pasiūlymas su palyginimo puslapiu
  const r6 = await pg.evaluate(async () => {
    const P = N.Pro, orig = P.variantPage; let got = null;
    P.variantPage = function (c) { got = orig.call(this, c); return got; };
    const opts = Object.assign({}, N.pdfOptions(), { offer: 'client', format: 'a4', kind: 'full', galerija: false });
    N._pdfFast = true;
    const blob = await N.exportPDF(N.App.p, null, opts);
    P.variantPage = orig;
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
    return { b64: btoa(s), rows: got ? got.length : 0, client: got ? got.map((r) => Math.round(P.client(r.total))) : [] };
  });
  const pdf = path.join(OUT, 'pasiulymas.pdf'); fs.writeFileSync(pdf, Buffer.from(r6.b64, 'base64'));
  chk(r6.rows === 4, 'PDF palyginimo puslapis su 4 eilutėmis');
  let txt = ''; try { txt = execSync(`pdftotext -layout "${pdf}" -`).toString(); } catch (e) { txt = ''; }
  if (txt) {
    chk(/Variantų palyginimas/.test(txt) && /B – karkasas, granulės/.test(txt) && /Komercinis pasiūlymas/.test(txt), 'PDF tekste – palyginimas ir variantų pavadinimai');
    const pageTxt = txt.split('\f').find((t) => /Variantų palyginimas/.test(t) && /Klasė/.test(t)) || '';
    chk(/A\+\+|A\+|\bA\b|\bB\b/.test(pageTxt) && /m²/.test(pageTxt), 'PDF lentelėje – klasės ir plotai');
  }
  // tvarka: išvalyti, kad kiti testai nematytų savų įkainių
  await pg.evaluate(async () => { N.Pro.s.overrides = {}; N.Pro.s.priceList = null; N.Pro.s.on = false; await N.Pro.save(); });
  chk(!errs.length, 'konsolės klaidos: ' + errs.join(' | '));
  console.log(bad ? `RANGOVAS: ${bad} KLAIDŲ (${ok} gerai)` : `RANGOVAS OK (${ok}/${ok}) – importas CSV/XLSX, variantai, PDF palyginimas`);
  process.exitCode = bad ? 1 : 0;
  await b.close(); srv.close();
})();
