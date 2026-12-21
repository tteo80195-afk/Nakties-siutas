/* K: bendras kokybės lygis (Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats): matomas jungiklis sąmatos ir Statybos skydelyje, perjungus kaina keičiasi E < O < P,
   „Rinksiuosi pats“ palieka pasirinkimus, kainos kodai NAM-*-E/O/P pagal lygį. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Levels, null, { timeout: 60000 });
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(800);
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(600);
  const vis = await pg.evaluate(() => [...document.querySelectorAll('#panel [data-lvq]')].map((x) => x.dataset.lvq + ':' + x.textContent.replace(/\s+/g, ' ').trim()));
  chk(vis.length === 4 && ['eco', 'opt', 'prem', 'own'].every((k) => vis.some((v) => v.startsWith(k + ':'))), 'sąmatos skydelyje matomas jungiklis (4 mygtukai su kainomis)', vis);
  const price = async () => pg.evaluate(() => ({ est: Math.round(N.App.est().total), strip: document.querySelector('#psum') && document.querySelector('#psum').textContent, mode: N.Levels.mode(N.App.p), foot: N.App.p.exterior && N.App.p.exterior.roofCover, rev: N.App.p._rev }));
  const R = {};
  const shown = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('#panel [data-lvq]')].map((x) => [x.dataset.lvq, +x.textContent.replace(/\D/g, '')])));
  for (const k of ['eco', 'opt', 'prem']) { await pg.click(`#panel [data-lvq="${k}"]`); await pg.waitForTimeout(900); R[k] = await price(); }
  chk(['eco', 'opt', 'prem'].every((k) => Math.abs(shown[k] - R[k].est) <= 1), 'mygtuke rodoma kaina = kaina, kuri gaunama paspaudus (su priedais pagal grafiką)', { shown, got: [R.eco.est, R.opt.est, R.prem.est] });
  chk(R.eco.est < R.opt.est && R.opt.est < R.prem.est, `perjungus kaina auga E < O < P: ${R.eco.est} < ${R.opt.est} < ${R.prem.est}`, R);
  chk(R.eco.mode === 'eco' && R.opt.mode === 'opt' && R.prem.mode === 'prem', 'p.ui.quality įrašomas');
  const strip = await pg.evaluate(() => document.querySelector('#psum').textContent.replace(/\D/g, ''));
  chk(Math.abs(+strip - R.prem.est) <= 1, 'kainos juosta perskaičiuota pagal Premium', { strip, est: R.prem.est });
  const act = await pg.evaluate(() => document.querySelector('#panel [data-lvq="prem"]').classList.contains('pri'));
  chk(act, 'aktyvus lygis paryškintas');
  const df = await pg.evaluate(async () => { const d = document.querySelector('#panel details[data-lvdiff]'); d.open = true; d.dispatchEvent(new Event('toggle')); await new Promise((r) => setTimeout(r, 1500)); const b = d.querySelector('.lvd'); return { rows: b.querySelectorAll('tbody tr').length, delta: (b.textContent.match(/[+−][\d  ]+ €/g) || []).length, head: [...b.querySelectorAll('th')].map((x) => x.textContent), cmp: b.querySelectorAll('table:nth-of-type(2) tbody tr').length, tco: b.querySelectorAll('table:nth-of-type(3) tbody tr').length }; });
  chk(df.rows === 24 && df.delta >= 10 && df.head.length === 14 && df.cmp === 8 && df.tco === 8, 'skiltis „Kas keičiasi“: 8 mazgai × 3 lygiai su kainos skirtumais + investicijos ir metinių sąnaudų palyginimas (6 šildymo šaltiniai, 2 vėdinimo variantai) + namo kaina per 30 metų', df);
  // Rinksiuosi pats – nieko nekeičia
  await pg.click('#panel [data-lvq="own"]'); await pg.waitForTimeout(500);
  const own = await price();
  chk(own.est === R.prem.est && own.mode === 'own', 'Rinksiuosi pats palieka pasirinkimus (kaina nesikeičia)', own);
  // vartotojo pakeitimas lieka po „own“; trukmė skiriasi tarp lygių
  const d = await pg.evaluate(() => { const A = N.App, out = {}; ['eco', 'prem'].forEach((k) => { N.Levels.set(A, k); out[k] = N.Levels.metrics(A.p).days; }); return out; });
  chk(d.eco != null && d.prem != null && d.eco !== d.prem, 'trukmė perskaičiuojama (E ≠ P)', d);
  // Statybos skydelis
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(600);
  chk(await pg.evaluate(() => document.querySelectorAll('#panel [data-lvq]').length === 4), 'jungiklis matomas ir Statybos skydelyje');
  const codes = await pg.evaluate(() => { const A = N.App; N.Levels.set(A, 'eco'); const e = N.Levels.pick(A.p, 'NAM-SAU-01'); N.Levels.set(A, 'prem'); const pr = N.Levels.pick(A.p, 'NAM-SAU-01-O'); return { e, pr, ok: N.PRICES[e].m + N.PRICES[e].d < N.PRICES[pr].m + N.PRICES[pr].d }; });
  chk(codes.e === 'NAM-SAU-01-E' && codes.pr === 'NAM-SAU-01-P' && codes.ok, 'N.Levels.pick: kainos kodai pagal lygį (E / P), E < P', codes);
  const sel = await pg.evaluate(() => { const s = document.getElementById('lvsel'); if (!s) return null; const A = N.App, r = {}; ['eco', 'prem'].forEach((k) => { s.value = k; s.dispatchEvent(new Event('change')); r[k] = Math.round(A.est().total); }); return { vis: !s.hidden && s.offsetWidth > 0, r }; });
  chk(sel && sel.vis && sel.r.eco < sel.r.prem, 'viršutinėje juostoje (visada matomas) lygio pasirinkimas keičia kainą E < P', sel);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 2));
  await b.close(); srv.close();
  console.log(bad ? `KOKYBĖS LYGIAI: KLAIDA ${bad}` : `KOKYBĖS LYGIAI: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
})();
