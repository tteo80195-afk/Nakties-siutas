/* K (SĄŽININGUMAS, 2026-12-21): kiekviena prielaida (kaina „est“, tarp jų visi NAM-* ir ARCH-*) rodoma kaip PRELIMINARI su intervalu nuo–iki; sąmatos apačioje – kiek % sumos sudaro preliminarios kainos.
   Dalis 1 (node): visi kainyno kodai su src „est“ → būsena „est“ ir ženklelis su intervalu; patikrintos / savos kainos ženklelio neturi; prelimHtml % = estimate.estShare visuose šablonuose.
   Dalis 2 (naršyklė): sąmatos skydelyje – blokas „Preliminarios kainos“, statybininko žiniaraštyje ir pirkimuose – ženkleliai prie VISŲ preliminarių eilučių. listen(0). */
const { load, projects } = require('./kainos-load.js');
const { N } = load(); const U = N.PriceUnc;
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const ests = Object.keys(N.PRICES).filter((k) => N.PRICES[k].src === 'est');
const nam = ests.filter((k) => /^(NAM|ARCH)-/.test(k));
chk(nam.length >= 400, 'prielaidų kodai kainyne: ' + ests.length + ', iš jų NAM / ARCH ' + nam.length);
const wrong = ests.filter((k) => { const l = { id: k, src: 'est', t: 1000 }; const b = U.badge(l, 1000); return U.status(l) !== 'est' || !U.isPrelim(l) || !/preliminari/.test(b) || !/prl/.test(b); });
chk(!wrong.length, 'kiekviena prielaida (src est) – būsena „est“ ir ženklelis „preliminari“ su intervalu', wrong.slice(0, 5));
const r = U.rangeOf(1000, 'est'); chk(r.lo < 1000 && r.hi > 1000 && U.badge({ id: ests[0], src: 'est' }, 1000).includes('–'), 'intervalas nuo–iki apie kainą: ' + Math.round(r.lo) + '–' + Math.round(r.hi));
const exact = Object.keys(N.PRICES).filter((k) => N.PRICES[k].src === 'sheet' && N.PRICES[k].checked).slice(0, 200);
chk(exact.every((k) => !U.isPrelim({ id: k, src: 'sheet' }) && U.badge({ id: k, src: 'sheet' }, 100) === ''), 'patikrintos katalogo kainos ženklelio neturi (' + exact.length + ')');
chk(U.badge({ id: 'X', src: 'own' }, 100) === '' && U.badge({ id: ests[0], src: 'own' }, 100) === '', 'savas įkainis – ne preliminarus');
const bad2 = [];
projects(N).forEach(({ id, p }) => {
  const e = N.estimate(p), html = U.prelimHtml(e);
  const sum = e.lines.filter((l) => U.isPrelim(l)).reduce((a, l) => a + l.t, 0), share = e.total ? sum / e.total : 0;
  const m = /Preliminarios kainos: ([\d,.]+) % sumos/.exec(html.replace(/\u00a0/g, ' '));
  if (Math.abs(share - e.estShare) > 0.0005) bad2.push(id + ' estShare ' + e.estShare.toFixed(4) + ' ≠ ' + share.toFixed(4));
  if (share > 0.0005 && (!m || Math.abs(parseFloat(m[1].replace(',', '.')) - share * 100) > 0.06)) bad2.push(id + ' procentas ' + (m && m[1]) + ' vs ' + (share * 100).toFixed(2));
  e.lines.filter((l) => U.isPrelim(l) && l.t > 0).forEach((l) => { if (!html.includes(l.id)) bad2.push(id + ' trūksta ' + l.id); });
});
chk(!bad2.length, 'visuose šablonuose preliminarių eilučių % sutampa su estimate.estShare, kiekviena preliminari eilutė išvardyta sąmatos apačioje', bad2.slice(0, 4));
// naršyklė
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Builder, null, { timeout: 60000 });
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.p.ui = Object.assign({}, N.App.p.ui, { version: 'builder' }); document.body.classList.remove('v-simple'); }); await pg.waitForTimeout(800);
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(700);
  const cost = await pg.evaluate(() => { const e = N.App.est(), U = N.PriceUnc, ids = new Set(e.lines.filter((l) => U.isPrelim(l) && l.t > 0).map((l) => l.id)); const bx = document.querySelector('#panel .prlbox'); return { box: !!bx, pct: bx && /([\d,]+) % sumos/.exec(bx.textContent)[1], share: e.estShare, rows: bx ? bx.querySelectorAll('tbody tr').length : 0, ids: ids.size, badges: bx ? bx.querySelectorAll('.prl').length : 0 }; });
  chk(cost.box && cost.rows === cost.ids && cost.badges === cost.rows, 'sąmatos skydelyje – blokas „Preliminarios kainos“, ' + cost.rows + ' eilučių, kiekviena su ženkleliu ir intervalu', cost);
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(700);
  const ex = await pg.evaluate(async () => {
    const out = {}; const U = N.PriceUnc;
    const e0 = N.App.est(), byId = new Map(); e0.lines.forEach((l) => { const o = byId.get(l.id) || { all: true, any: false }; const pr = U.isPrelim(l); o.all = o.all && pr; o.any = o.any || pr; byId.set(l.id, o); });
    for (const k of ['mat', 'buy']) { const d = document.querySelector(`details[data-bp="${k}"]`); d.open = true; d.dispatchEvent(new Event('toggle')); await new Promise((r) => setTimeout(r, 400)); const rows = [...document.querySelectorAll(`[data-bpb="${k}"] tbody tr`)]; out[k] = { n: rows.length, prelim: rows.filter((r) => r.querySelector('.prl')).length, fake: rows.filter((r) => { const o = byId.get(r.cells[0].textContent); return r.querySelector('.prl') && o && !o.any; }).length, missing: rows.filter((r) => { const o = byId.get(r.cells[0].textContent); return !r.querySelector('.prl') && o && o.all; }).length }; }
    const e = N.App.est(); const estIds = new Set(e.lines.filter((l) => U.isPrelim(l) && l.m > 0 && l.tag !== 'extras').map((l) => l.id)); out.expect = estIds.size; return out;
  });
  chk(ex.mat.prelim > 0 && ex.buy.prelim > 0 && ex.mat.fake === 0 && ex.buy.fake === 0 && ex.mat.missing === 0 && ex.buy.missing === 0, 'statybininko žiniaraštyje (' + ex.mat.prelim + ') ir pirkimuose (' + ex.buy.prelim + ') preliminarios eilutės pažymėtos, tikslių nežymima', ex);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `PRELIMINARIOS KAINOS: KLAIDA ${bad}` : `PRELIMINARIOS KAINOS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
})();
