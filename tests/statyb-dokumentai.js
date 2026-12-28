/* STATYB: dokumentai – konstrukcijų sluoksnių lentelė ir inžinerijos kiekiai / schemos esamame PDF ir ZIP pakete (statyb-dokumentai.js).
   Tikrinama: tikras N.exportPDF statybininko versijoje turi 2 lapais daugiau nei paprastoje; lapų tekstai – sluoksniai ir U tokie patys kaip redaktoriuje;
   CSV ir DXF turinys; ZIP kabliukas (3 failai); paprastos versijos PDF nepasikeitęs. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.pdfPages && N.exportPDF, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('mansarda-130'); }); await pg.waitForTimeout(1500);
  // 1) PDF lapai: įrašomi visi doc.text kvietimai (tikras jsPDF dokumentas)
  const pdf = async () => pg.evaluate(async () => { const off = { galerija: false, planai: false, apdaila: false, fasadai: false, pjuviai: false, isklotines: false, mazgai: false, samata: false, normos: false, inzinerija: false };
    const blob = await N.exportPDF(N.App.p, null, off), buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192)); return { size: buf.length, pages: (s.match(/\/Type\s*\/Page\b(?!s)/g) || []).length }; });
  const rec = () => pg.evaluate(() => { const texts = []; let pages = 0; const doc = { addPage() { pages++; }, setFont() {}, fs: 8, setFontSize(z) { doc.fs = z; }, getFontSize() { return doc.fs; }, getTextWidth(t) { return String(t).length * doc.fs * 0.18; }, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() { doc.rects = (doc.rects || 0) + 1; }, text(t) { texts.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } };
    const n = N.Statyb.pdfPages(doc, N.App.p, (s) => s); return { n, pages, rects: doc.rects || 0, texts }; });
  await pg.evaluate(() => { const o = N.Statyb.pdfPages; N.Statyb.pdfPages = (...x) => (window.__n = o(...x)); }); const B = await pdf(), Bn = await pg.evaluate(() => window.__n), R = await rec();
  const Ssum = await pg.evaluate(() => N.Statyb.summary(N.App.p).map((k) => ({ name: k.name, U: k.U.toFixed(3).replace('.', ','), rows: k.rows.map((r) => r.name) })));
  chk(R.n === R.pages && R.n >= 4 && R.texts.includes('Pagrindiniai skaičiai') && R.texts.includes('Normų skaičiavimai') && R.texts.includes('Konstrukcijų sluoksniai') && R.texts.includes('Inžinerinių sistemų kiekiai'), 'statybininko PDF: lapai „Konstrukcijų sluoksniai“ ir „Inžinerinių sistemų kiekiai“', [R.n, R.pages]);
  chk(Ssum.every((k) => R.texts.some((t) => t.indexOf(k.name + ': U = ' + k.U) === 0) && k.rows.every((r, i) => R.texts.some((t) => t.indexOf(`${i + 1}. ${r}`) === 0))) && R.rects >= 15, `lape – visos ${Ssum.length} konstrukcijos su U ir kiekvienu sluoksniu (kaip redaktoriuje), pjūvio eskizai`, Ssum.map((k) => k.name + ' ' + k.U));
  chk(['Šildymas', 'Vėdinimas', 'Vandentiekis ir nuotekos', 'Elektra'].every((t) => R.texts.includes(t)) && R.texts.some((t) => /Rekuperatorius/.test(t)) && R.texts.some((t) => /ne darbo projektas/.test(t)), 'kiekių lape – 4 sistemos; pažymėta „ne darbo projektas“');
  // tas pats statybininko PDF be mano kabliuko – lygiai tiek trumpesnis, kiek lapų deda kabliukas (kiti statybininko lapai – ne mano)
  await pg.evaluate(() => { N.Statyb._pdfPages = N.Statyb.pdfPages; N.Statyb.pdfPages = null; }); const B0 = await pdf(); await pg.evaluate(() => { N.Statyb.pdfPages = N.Statyb._pdfPages; });
  chk(B.pages === B0.pages + Bn, `tikras eksportas (N.exportPDF): su kabliuku ${B.pages} lapai, be jo – ${B0.pages}`, [B, B0]);
  await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(500);
  const Sm = await pdf(), R0 = await rec();
  await pg.evaluate(() => { N.Statyb._pdfPages = N.Statyb.pdfPages; N.Statyb.pdfPages = null; }); const Sm0 = await pdf(); await pg.evaluate(() => { N.Statyb.pdfPages = N.Statyb._pdfPages; });
  chk(R0.n === 0 && R0.pages === 0 && Sm.pages === Sm0.pages && Sm.size === Sm0.size, `paprastos versijos PDF nepasikeitęs: ${Sm.pages} lapai su kabliuku ir be jo`, [Sm, Sm0, R0.n]);
  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(500);
  // 2) CSV
  const C = await pg.evaluate(() => { const a = N.Statyb.layersCSV(N.App.p).split('\r\n').filter(Boolean), m = N.Statyb.mepCSV(N.App.p).split('\r\n').filter(Boolean); const S = N.Statyb.summary(N.App.p); return { bom: N.Statyb.layersCSV(N.App.p).charCodeAt(0) === 0xfeff, rows: a.length, layers: S.reduce((s, k) => s + k.rows.length, 0), kinds: S.length, tot: a.filter((r) => /IŠ VISO/.test(r)).length, uWall: a.find((r) => /Išorinė siena.*IŠ VISO/.test(r)), u: S[0].U.toFixed(3).replace('.', ','), mep: m.length, mepSys: ['Šildymas', 'Vėdinimas', 'Vandentiekis ir nuotekos', 'Elektra'].every((t) => m.some((r) => r.indexOf('"' + t + '"') === 0)), rooms: m.some((r) => /"Patalpa";"Aukštas"/.test(r)) }; });
  chk(C.bom && C.rows >= 1 + C.layers + C.kinds + 1 && C.tot === C.kinds && C.uWall.includes('U = ' + C.u), // + stogo konstrukcijos eilutės (statyb-stogas.js)
    `sluoksnių CSV: ${C.layers} sluoksniai, ${C.kinds} konstrukcijos su U (sienos U = ${C.u})`, C);
  chk(C.mep > 30 && C.mepSys && C.rooms, `inžinerijos kiekių CSV: ${C.mep} eilutės – 4 sistemos ir suvestinė pagal patalpas`);
  // 3) DXF
  const D = await pg.evaluate(() => { const s = N.Statyb.dxf(N.App.p), L = s.split('\r\n'); const ent = {}; let inEnt = false, layers = new Set(), tbl = []; for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1]; if (c === '2' && v === 'ENTITIES') inEnt = true; if (c === '0' && inEnt && v !== 'ENDSEC' && v !== 'EOF') ent[v] = (ent[v] || 0) + 1; if (c === '8' && inEnt) layers.add(v); if (c === '2' && !inEnt && /^(INZ_|KONSTR_|SIENOS|PATALPOS|TEKSTAS)/.test(v)) tbl.push(v); }
    const bytes = N.DXF.toBytes(s); return { pairs: (L.length - 1) % 2 === 0, head: L.slice(0, 4).join('|'), eof: L[L.length - 3] + '|' + L[L.length - 2], ent, layers: [...layers], tbl: tbl.length, undeclared: [...layers].filter((x) => !tbl.includes(x)), last: N.Statyb.dxf.last, lam: /lambda 0,\d{3}/.test(s), uni: /[^\x00-\xff]/.test(String.fromCharCode.apply(null, bytes.subarray(0, 20000))), q: [...bytes].filter((x) => x === 0x3f).length }; });
  chk(D.pairs && D.head === '0|SECTION|2|HEADER' && D.eof === '0|EOF' && D.ent.LINE > 200 && D.ent.CIRCLE > 30 && D.ent.TEXT > 30 && !D.undeclared.length, `DXF struktūra tvarkinga: ${D.ent.LINE} linijos, ${D.ent.CIRCLE} apskritimai, ${D.ent.TEXT} tekstai; visi sluoksniai aprašyti lentelėje`, D);
  chk(['INZ_ELEKTRA', 'INZ_VANDUO_SALTAS', 'INZ_VANDUO_KARSTAS', 'INZ_NUOTEKOS', 'INZ_VED_TIEKIMAS', 'INZ_VED_SALINIMAS', 'INZ_SILDYMAS', 'INZ_SILDYMAS_GRINDINIS', 'KONSTR_SLUOKSNIAI', 'KONSTR_TEKSTAS', 'SIENOS', 'PATALPOS'].every((l) => D.layers.includes(l)) && D.last.levels === 2, 'DXF: kiekviena sistema atskirame sluoksnyje (INZ_…), abu aukštai, konstrukcijų pjūviai (KONSTR_…)', D.layers);
  chk(D.lam && D.q === 0, 'DXF tekstai: sluoksniai su lambda, lietuviškos raidės užkoduotos (be „?“)', [D.lam, D.q]);
  // 4) ZIP kabliukas ir langas
  const Z = await pg.evaluate(async () => { const f = N.Statyb.zipFiles(N.App.p); const src = await (await fetch('js/permit-zip.js')).text(), ex = await (await fetch('js/export.js')).text(); return { names: f.map((x) => x.name), sizes: f.map((x) => (typeof x.data === 'string' ? x.data.length : x.data.length)), desc: f.every((x) => x.desc), hookZip: /N\.Statyb\.zipFiles\(p\)\.forEach/.test(src), hookPdf: /N\.Statyb\.pdfPages\(doc, p, lt, MO\)/.test(ex) }; });
  chk(Z.names.length === 5 && /^08 /.test(Z.names[0]) && /^09 /.test(Z.names[1]) && Z.names.some((n) => /^10 .*\.dxf$/.test(n)) && Z.names.some((n) => /^11 Pagrindiniai/.test(n)) && Z.names.some((n) => /^12 Normų/.test(n)) && Z.sizes.every((s) => s > 500) && Z.desc && Z.hookZip && Z.hookPdf, `ZIP paketui – 5 failai (${Z.names.join('; ')}); kabliukai export.js ir permit-zip.js yra`, Z);
  await pg.evaluate(() => N.Statyb.open(N.App, 'docs')); await pg.waitForTimeout(400);
  await pg.click('.statyb [data-sx="csvL"]'); await pg.waitForTimeout(300);
  const U = await pg.evaluate(() => ({ btn: document.querySelectorAll('.statyb [data-docs] [data-sx]').length, prev: document.querySelectorAll('.statyb [data-docs-prev] tbody tr').length, dl: N.Statyb.download.last, open: document.getElementById('dlg').open }));
  chk(U.btn === 6 && U.prev >= 5 && U.dl && /sluoksniai\.csv$/.test(U.dl.name) && U.dl.size > 500 && U.open, 'lange „Dokumentai“: 6 atsisiuntimai ir sluoksnių lentelės peržiūra; CSV atsisiunčiamas', U);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB DOKUMENTAI: KLAIDA ${bad}` : `STATYB DOKUMENTAI: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
