// TIKSLUMAS – klaidų registravimas (T76) ir plotų radinys T65.
// node tests/tikslumas-klaidos.js   (Playwright, serveris listen(0))
//  T76 statinis: app/js (be i18n-en.js) ir parts3d/ – nė vieno tuščio `catch (e) {}` / `.catch(() => {})` be komentaro;
//      view3d.js = cat parts3d/*.js (perkurtas).
//  T76 funkcinis: 29 šablonai – sąmata, plotai, normos, energija, konstrukcijos, PDF (pilnas, klientui, PP) – N.errors tuščias;
//      N.reportError kaupia įrašą.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const near = (a, b, tol = 0.011) => Number.isFinite(a) && Math.abs(a - b) <= tol;

/* ---------- T76 statinis ---------- */
function emptyCatches() {
  const out = [];
  const reTry = /catch\s*(\([^)]*\))?\s*\{\s*\}/g;
  const reProm = /\.catch\(\s*(function\s*)?\(\s*\w*\s*\)\s*(=>)?\s*\{\s*\}\s*\)/g;
  const walk = (d) => fs.readdirSync(d).forEach((f) => {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) return walk(p);
    if (!f.endsWith('.js') || f === 'i18n-en.js') return;
    const t = fs.readFileSync(p, 'utf8');
    for (const re of [reTry, reProm]) { re.lastIndex = 0; let m; while ((m = re.exec(t))) out.push(path.relative(ROOT, p) + ':' + t.slice(0, m.index).split('\n').length); }
  });
  walk(path.join(APP, 'js')); walk(path.join(ROOT, 'parts3d'));
  return out;
}

(async () => {
  console.log('T76 – tušti catch (statinis)');
  const ec = emptyCatches();
  chk(ec.length === 0, `tuščių catch be komentaro: ${ec.length} (laukta 0)${ec.length ? ' – ' + ec.slice(0, 10).join(', ') : ''}`);
  const v3 = fs.readFileSync(path.join(APP, 'js/view3d.js'), 'utf8');
  const parts = fs.readdirSync(path.join(ROOT, 'parts3d')).filter((f) => f.endsWith('.js')).sort().map((f) => fs.readFileSync(path.join(ROOT, 'parts3d', f), 'utf8')).join('');
  chk(v3 === parts, 'app/js/view3d.js = cat parts3d/*.js (perkurtas)');
  const i18n = fs.readFileSync(path.join(APP, 'js/i18n.js'), 'utf8');
  chk(/N\.reportError = /.test(i18n) && /N\.errors = /.test(i18n), 'bendra N.reportError(where, e) ir N.errors – i18n.js (įkeliamas pirmas)');

  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const perr = []; pg.on('pageerror', (e) => perr.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });

  console.log('T76 – funkcinis: šablonai, sąmata, normos, PDF');
  const reg = await pg.evaluate(() => {
    const n0 = N.errors.length;
    const ce = console.error; console.error = () => {}; // bandomasis įrašas – be triukšmo konsolėje
    try { N.reportError('testas.vieta', new Error('bandymas')); } finally { console.error = ce; }
    const last = N.errors[N.errors.length - 1];
    N.errors.splice(n0); // išvalome bandomąjį įrašą
    return { added: last && last.where === 'testas.vieta' && last.msg === 'bandymas', left: N.errors.length };
  });
  chk(reg.added, 'N.reportError įrašo {where, msg} į N.errors');
  chk(reg.left === 0, `po įkėlimo N.errors tuščias (${reg.left})`);

  const res = await pg.evaluate(async () => {
    const out = { n: 0, fails: [] };
    for (const t of N.TEMPLATES) {
      try {
        N.App.newFromTemplate(t.id);
        const p = N.App.p;
        const e = N.estimate(p);
        if (!(e.total > 0)) out.fails.push(t.id + ': sąmata ' + e.total);
        N.Core.areas(p); N.Norms.check(p); N.Norms.energy(p);
        if (N.Struct) N.Struct.check(p);
        if (N.App.projStats) N.App.projStats(p);
        out.n++;
      } catch (er) { out.fails.push(t.id + ': ' + er.message); }
    }
    // PDF be 3D vaizdų (greitas režimas) dviem šablonams: pilnas paketas, kliento pristatymas, PP aprašas
    N._pdfFast = true;
    for (const id of ['kompaktiskas-110', 'mansarda-130']) {
      try {
        if (!N.TEMPLATES.some((t) => t.id === id)) continue;
        N.App.newFromTemplate(id);
        const p = N.App.p;
        const f = await N.exportPDF(p, null, Object.assign(N.pdfOptions(), { kind: 'full', galerija: false }));
        const c = await N.exportClientPDF(p, null, {});
        const pp = N.exportPPPDF ? await N.exportPPPDF(p, null, {}) : { size: 1 };
        if (!(f && f.size > 1000 && c && c.size > 1000 && pp && pp.size > 0)) out.fails.push(id + ': PDF tuščias');
      } catch (er) { out.fails.push(id + ' PDF: ' + er.message); }
    }
    N._pdfFast = false;
    out.errors = N.errors.map((x) => x.where + ': ' + x.msg);
    return out;
  });
  chk(res.n === 29, `įkelta ir suskaičiuota šablonų: ${res.n} (laukta 29)`);
  chk(res.fails.length === 0, 'be išimčių / PDF sugeneruoti' + (res.fails.length ? ': ' + res.fails.slice(0, 5).join('; ') : ''));
  chk(res.errors.length === 0, `N.errors po 29 šablonų, sąmatos, normų ir PDF tuščias (${res.errors.length})${res.errors.length ? ': ' + res.errors.slice(0, 5).join('; ') : ''}`);

  /* T65_PLACEHOLDER */

  chk(perr.length === 0, `puslapio klaidų nėra (${perr.length})${perr.length ? ': ' + perr.slice(0, 3).join('; ') : ''}`);
  await b.close(); srv.close();
  console.log(`\nTIKSLUMAS – klaidos/T65: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
