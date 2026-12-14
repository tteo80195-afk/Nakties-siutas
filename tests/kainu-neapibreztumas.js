/* GRK-06 Kainos neapibrėžtumas ir rezervas (agentas B2).
   1) lentelė data/rules/prices/lt-kainu-neapibreztumas.json = N.PRICE_UNC; eilučių būsena – iš kainų katalogo (status „Užpildyta“ = patikrinta);
   2) sąmatos viršuje „Patikrintos kainos: X % sumos“, intervalas min–tikėtina–max ir siūlomas rezervas; nepatikrintos eilutės pažymėtos;
   3) visos eilutės patikrintos → rezervas = bazinis (5 %), intervalas ±5 %; mišrios → rezervas > bazinio;
   4) statybininko PDF – lapas „Prielaidų ir nepatikrintų kainų sąrašas“ su nepatikrintomis eilutėmis; XLSX – kainos būsena.
   Paleidimas: node tests/kainu-neapibreztumas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const REP = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.PriceUnc, null, { timeout: 30000 });
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rules', 'prices', 'lt-kainu-neapibreztumas.json'), 'utf8'));
  chk(JSON.stringify(json) === JSON.stringify(await pg.evaluate(() => N.PRICE_UNC)), 'data/rules/prices/lt-kainu-neapibreztumas.json = N.PRICE_UNC');
  await pg.evaluate(async () => { const A = N.App; A.newFromTemplate('su-garazu-120'); await new Promise((r) => setTimeout(r, 500)); A.setStep('cost'); A.normsOpen = false; A.openStage = 'mep'; A.renderPanel(); });
  await pg.waitForTimeout(400);
  const r = await pg.evaluate(() => {
    const A = N.App, e = N.estimate(A.p), S = N.PriceUnc.summary(e), pb = document.querySelector('#pb');
    const st = {}; e.lines.forEach((l) => { const k = N.PriceUnc.status(l); st[k] = (st[k] || 0) + 1; });
    // V2-E8: kainų lentelės lapai – „Katalogas“ (SHEET_PRICES), „Aplinka“ (SHEET_SITE_PRICES) ir „Augalų augimas“ (SHEET_PLANTS); būsena – iš to lapo, kuriame eilutė
    const rowOf = (id) => [window.SHEET_PRICES, window.SHEET_SITE_PRICES, window.SHEET_PLANTS].map((L) => (L || []).find((x) => x.id === id)).find(Boolean) || {};
    const sheetOk = e.lines.filter((l) => N.PriceUnc.status(l) === 'checked').every((l) => N.PRICES[l.id].checked === true && rowOf(l.id).status === 'Užpildyta');
    return { top: (pb.querySelector('.punc') || {}).textContent || '', marks: pb.querySelectorAll('.lines .est').length, share: S.checkedShare, reserve: S.reserve, lo: S.lo, hi: S.hi, total: S.total, st, sheetOk, un: S.unchecked.length };
  });
  await pg.screenshot({ path: path.join(REP, 'kainu-neapibreztumas.png'), clip: { x: 1070, y: 60, width: 370, height: 520 } });
  chk(/Patikrintos kainos: \d+ % sumos/.test(r.top) && /Intervalas/.test(r.top) && /Siūlomas rezervas\s*\d+ %/.test(r.top), 'sąmatos viršuje – „Patikrintos kainos: X % sumos“, intervalas ir rezervas', r.top.replace(/\s+/g, ' ').slice(0, 200));
  chk(r.sheetOk && r.st.checked > 0 && (r.st.sheet || 0) + (r.st.est || 0) > 0, 'eilučių būsena paveldima iš kainų katalogo (Užpildyta = patikrinta)', r.st);
  chk(r.marks >= 1, 'nepatikrintos eilutės pažymėtos sąmatos sąraše', r.marks);
  chk(r.lo < r.total && r.total < r.hi && r.reserve > 0.05, `mišrios kainos: intervalas ${Math.round(r.lo)}–${Math.round(r.total)}–${Math.round(r.hi)} T, rezervas ${Math.round(r.reserve * 100)} % (> bazinio)`, { share: +r.share.toFixed(3) });
  // visos patikrintos
  const all = await pg.evaluate(() => {
    const save = {}; Object.keys(N.PRICES).forEach((k) => { save[k] = [N.PRICES[k].checked, N.PRICES[k].src]; N.PRICES[k].checked = true; N.PRICES[k].src = 'sheet'; });
    const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'su-garazu-120').build());
    const S = N.PriceUnc.summary(N.estimate(p, { extras: false })); // katalogo kainų būsenos; priedai pagal grafiką (T33, prielaidos) – be jų
    Object.keys(save).forEach((k) => { N.PRICES[k].checked = save[k][0]; N.PRICES[k].src = save[k][1]; });
    return { reserve: S.reserve, share: S.checkedShare, lo: S.lo / S.total, hi: S.hi / S.total, un: S.unchecked.length };
  });
  chk(Math.abs(all.reserve - 0.05) < 1e-9 && all.share === 1 && all.un === 0 && Math.abs(all.lo - 0.95) < 1e-9 && Math.abs(all.hi - 1.05) < 1e-9, 'visos eilutės patikrintos → rezervas lygus baziniam 5 %, intervalas ±5 %', all);
  // PDF ir XLSX
  const ex = await pg.evaluate(async () => {
    const p = N.App.p, b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
    N._pdfFast = true;
    let pdf;
    try { pdf = await b64(await N.exportPDF(p, null, { kind: 'full', planai: false, samata: true, normos: false, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false })); } catch (e) { pdf = 'ERR ' + e.message; } finally { N._pdfFast = false; }
    const xl = new TextDecoder().decode(N.XLSX.build(p));
    return { pdf, xl: /rinkos kaina – patikrinta/.test(xl) && /rinkos kaina – reikia patikrinti|įvertinimas/.test(xl), un: N.PriceUnc.summary(N.estimate(p)).unchecked.length };
  });
  let txt = '';
  if (!/^ERR/.test(ex.pdf)) { const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pu-')); fs.writeFileSync(path.join(TMP, 'a.pdf'), Buffer.from(ex.pdf, 'base64')); txt = execFileSync('pdftotext', ['-layout', path.join(TMP, 'a.pdf'), '-'], { encoding: 'utf8' }); }
  const sec = txt.slice(txt.indexOf('Prielaidų ir nepatikrintų kainų sąrašas'));
  const rowsN = (sec.match(/\b[A-Z]{3}-\d{2}\b/g) || []).length;
  chk(sec.length > 0 && /Siūlomas rezervas|rezervas \d+ %/.test(sec) && rowsN >= Math.min(ex.un, 20), 'statybininko PDF – „Prielaidų ir nepatikrintų kainų sąrašas“ su nepatikrintomis eilutėmis', { eil: rowsN, nepatikrintu: ex.un, err: /^ERR/.test(ex.pdf) ? ex.pdf : undefined });
  chk(ex.xl, 'XLSX sąmatoje – kainos būsena (patikrinta / reikia patikrinti)');
  chk(!/TODO/.test(r.top + sec), 'vartotojui nerodoma „TODO-patikrinti“');
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `KAINŲ NEAPIBRĖŽTUMAS: OK ${out.length}/${out.length}` : `KAINŲ NEAPIBRĖŽTUMAS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
