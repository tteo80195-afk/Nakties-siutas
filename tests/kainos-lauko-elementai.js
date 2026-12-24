/* K: lauko elementai įkainoti komponentais ir pagal lygį (core/pricebook.js N.Core.KItems): baseinas (POOL-*), kubilas, pergolė, skėtis, šviestuvas.
   Įjungus (pridėjus į p.items) sąmata pasikeičia TEISINGA suma (lygiai komponentų Σ, ×1,1 rinka), išjungus – grįžta; lygiai E < O < P; kiemo dangų, epoksido, gultų, pavėsinės kodai su šaltiniu. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.ITEMS && N.ITEMS['sk-baseinas'] && N.Core.KItems, null, { timeout: 60000 });
  const R = await pg.evaluate(() => {
    const A = N.App; A.newFromTemplate('seimos-100'); const p = A.p, K = 1.1, P = N.PRICES;
    const tot = () => { p._rev = (p._rev || 0) + 1; return N.estimate(p, { extras: false }).total; };
    const unit = (c) => (P[c].m + P[c].d) * K, base = tot(), out = { base, lv: {} };
    const add = (o) => { const it = Object.assign({ id: 'k' + Math.random().toString(36).slice(2, 7), x: 500, y: 2400, level: 0, rot: 0 }, o); p.items.push(it); return it; };
    const del = (it) => { p.items.splice(p.items.indexOf(it), 1); };
    ['eco', 'opt', 'prem'].forEach((lv) => {
      p.ui = Object.assign({}, p.ui, { quality: lv }); const S = { eco: 'E', opt: 'O', prem: 'P' }[lv];
      const b0 = tot(), it = add({ cat: 'sk-baseinas', w: 800, d: 400 }), b1 = tot();
      const apw = 0.14 * 4, ix = 4 - apw - 0.3, iz = 2 - apw - 0.3, Aq = 4 * ix * iz, apron = 32 - (8 - 2 * apw) * (4 - 2 * apw), vol = Aq * 1.65, exp = Aq * (unit('POOL-01-' + S) + unit('POOL-11-' + S) + unit('POOL-13-' + S)) + unit('POOL-12-' + S) + unit('APL-ZEM-01') * vol + apron * unit('KIE-01-' + S) + 2 * unit('LAU-GUL-01-' + S) + unit('LAU-SKE-01-' + S) + unit('DET-BAS-01'); // + Aplinkos baseino techninė dėžė (DET-BAS-01)
      const inf = add({ cat: 'sk-baseinas', w: 800, d: 400, color: '#4db5dc' }); inf.id = 'inf'; const b2 = tot(); del(inf);
      const dp = add({ cat: 'sk-baseinas', w: 800, d: 400, depth: 210 }); const b3 = tot(); del(dp); del(it); const b4 = tot();
      const kb = add({ cat: 'sk-kubilas', w: 200, d: 200 }), b5 = tot(); del(kb); const pg_ = add({ cat: 'sk-pergola', w: 400, d: 300 }), b6 = tot(); del(pg_);
      out.lv[lv] = { pool: b1 - b0, exp, infDelta: b2 - b1, infExp: Aq * unit('POOL-02-' + S) + apron * (unit('KIE-03-' + S) - unit('KIE-01-' + S)), back: b4 - b0, kub: b5 - b0, perg: b6 - b0, pergExp: 12 * unit('NAM-PER-01-' + S), kubExp: 4 * unit('POOL-03-' + S) + unit('POOL-14-' + S) + unit('POOL-15-' + S) + unit('POOL-16-' + S), deep: b3 - (b0), deepExp: 2 * (b1 - b0) + Aq * 4.8 * unit('POOL-10-' + S) + unit('APL-ZEM-01') * Aq * 0.75 };
    });
    N.ITEMS['t-gultas'] = { id: 't-gultas', name: 'Gultas', grp: 'Aplinka', w: 70, d: 200, h: 35, outdoor: true, mult: 1, price: 'LAU-GUL-01' };
    p.ui = Object.assign({}, p.ui, { quality: 'opt' }); const g0 = tot(), gi = add({ cat: 't-gultas' }), g1 = tot(); out.gul = [g1 - g0, unit('LAU-GUL-01-O')]; del(gi); out.gulBack = tot() - g0;
    // kiti kodai
    out.codes = ['KIE-01', 'KIE-02', 'KIE-03', 'KIE-04', 'EPO-01', 'EPO-02', 'EPO-03', 'LAU-GUL-01', 'LAU-SKE-01', 'LAU-LSV-01', 'LAU-PAV-01'].map((c) => ['E', 'O', 'P'].map((l) => { const x = P[c + '-' + l]; return x ? [Math.round(x.m + x.d), x.src, !!x.source, x.u] : null; }));
    out.ranges = Object.values(N.Core.KItems.CODES).flatMap((g) => Object.values(g)).map((c) => N.Core.KItems.range(c)); out.rangeNull = out.ranges.some((r) => !r || !(r.lo < r.mid && r.mid < r.hi && r.prelim));
    out.floors = { lam: P['GRI-03'] && P['GRI-03'].m + P['GRI-03'].d, par: P['GRI-05'] && P['GRI-05'].m + P['GRI-05'].d, oak: P['GRI-06'] && P['GRI-06'].m + P['GRI-06'].d, epo: ['EPO-01', 'EPO-02', 'EPO-03'].map((c) => P[c + '-O'].m + P[c + '-O'].d) };
    return out;
  });
  const near = (a, b) => Math.abs(a - b) <= 0.02 * Math.max(1, Math.abs(b));
  ['eco', 'opt', 'prem'].forEach((lv) => { const x = R.lv[lv]; chk(near(x.pool, x.exp), `įjungus baseiną (${lv}) sąmata pasikeičia teisinga suma: ${Math.round(x.pool)} € = ${Math.round(x.exp)} €`, x); chk(Math.abs(x.back) < 0.01, `išjungus baseiną (${lv}) sąmata grįžta (Δ ${x.back.toFixed(2)} €)`); });
  chk(R.lv.eco.pool < R.lv.opt.pool && R.lv.opt.pool < R.lv.prem.pool, 'baseino kaina: Ekonomiškai < Optimaliai < Premium', [R.lv.eco.pool, R.lv.opt.pool, R.lv.prem.pool].map(Math.round));
  chk(near(R.lv.opt.infDelta - R.lv.opt.pool, R.lv.opt.infExp), 'begalybės kraštas (variantas su terasine lenta) = įprastas baseinas + POOL-02 × m² + aikštelės kainų skirtumas (+' + Math.round(R.lv.opt.infDelta - R.lv.opt.pool) + ' €)', R.lv.opt);
  chk(near(R.lv.opt.deep, R.lv.opt.deepExp), 'gilesnis baseinas (2,1 m): gylio priedas POOL-10 + papildomas kasimas', R.lv.opt);
  chk(near(R.lv.opt.kub, R.lv.opt.kubExp), 'kubilas įkainotas komponentais (' + Math.round(R.lv.opt.kub) + ' €)', R.lv.opt);
  chk(near(R.lv.opt.perg, R.lv.opt.pergExp), 'pergolė – m² × lygio kaina (' + Math.round(R.lv.opt.perg) + ' €)', R.lv.opt);
  chk(R.codes.every((r) => r.every((x) => x && x[1] === 'est' && x[2])), 'kiemo dangos, epoksidas, gultai, skėtis, šviestuvai, pavėsinė: kiekvienas kodas 3 lygiai, prielaida (preliminari) su šaltiniu', R.codes);
  chk(R.codes.every((r) => r[0][0] < r[1][0] && r[1][0] < r[2][0]), 'visų šių kodų lygiai E < O < P');
  chk(R.floors.epo[0] > R.floors.lam, 'epoksidas (' + R.floors.epo.map(Math.round).join(' / ') + ' €/m²) palyginti su laminatu ' + Math.round(R.floors.lam) + ', parketlente ' + Math.round(R.floors.par) + ', ąžuoliniu parketu ' + Math.round(R.floors.oak), R.floors);
  chk(near(R.gul[0], R.gul[1]) && Math.abs(R.gulBack) < 0.01, 'daiktas su K lygių kodu (gultas LAU-GUL-01): įjungus +' + Math.round(R.gul[0]) + ' €, išjungus grįžta', R);
  chk(!R.rangeNull && R.ranges.length === 11, 'kiekvienas kiemo dangos / epoksido / lauko daikto tipas turi kainų intervalą (lo < tikėtina < hi, preliminari): ' + R.ranges.length, R.ranges.slice(0, 2));
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `LAUKO ELEMENTAI: KLAIDA ${bad}` : `LAUKO ELEMENTAI: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
})();
