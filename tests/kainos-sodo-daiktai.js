/* K, 2026-12-21: Aplinkos sodo / kiemo daiktai (japonų sodas, gėlynas, žolės, fontanas, tvenkinys, laužavietė, lauko virtuvė, šiltnamis, pergolė, vaikų aikštelė, robotas, sporto aikštelės,
   ūkiniai pastatai ir kt.) įkainoti NAM-* / LAU-* kodais (core/pricebook.js KItems.MAP2): įjungus sąmata pasikeičia lygiai komponentų suma, E < O < P, kodas turi šaltinį ir datą, išjungus – grįžta. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.ITEMS && N.ITEMS['sk-fontanas'] && N.Core.KItems && N.Core.KItems.MAP2, null, { timeout: 60000 });
  const R = await pg.evaluate(() => {
    const A = N.App; A.newFromTemplate('seimos-100'); const p = A.p, P = N.PRICES, K = 1.1;
    const tot = () => { p._rev = (p._rev || 0) + 1; return N.estimate(p, { extras: false }).total; };
    const base = tot(), out = { rows: {} }, unit = (c) => (P[c].m + P[c].d) * K;
    const cats = Object.keys(N.Core.KItems.MAP2).concat(['sk-virtuve', 'sk-siltnamis', 'sk-pergola', 'sk-aikstele', 'sk-robotas', 'sk-lauzaviete']).filter((c) => N.ITEMS[c]);
    cats.forEach((cat) => {
      const r = out.rows[cat] = {};
      ['eco', 'opt', 'prem'].forEach((lv) => {
        p.ui = Object.assign({}, p.ui, { quality: lv }); const b0 = tot(), it = { id: 'q' + cat, cat, x: 600, y: 2400, level: 0, rot: 0 }; p.items.push(it);
        r[lv] = Math.round(tot() - b0); p.items.pop(); r.back = Math.round(tot() - b0);
      });
      const m = N.Core.KItems.MAP2[cat]; r.code = m ? m[0] : null; r.src = m ? ['E', 'O', 'P'].every((s) => P[m[0] + '-' + s] && P[m[0] + '-' + s].src === 'est' && /\d{4}-\d{2}-\d{2}/.test(P[m[0] + '-' + s].date || '')) : true;
    });
    // tikslus kiekis: japonų sodas 400×300 O = 12 m² × NAM-JAP-01-O; fontanas = NAM-FON-01-O
    p.ui = Object.assign({}, p.ui, { quality: 'opt' });
    const t1 = (cat, o) => { const b0 = tot(), it = Object.assign({ id: 'z' + cat, cat, x: 600, y: 2400, level: 0, rot: 0 }, o); p.items.push(it); const v = tot() - b0; p.items.pop(); return v; };
    out.jap = [t1('sk-japonu-sodas'), 12 * unit('NAM-JAP-01-O')]; out.fon = [t1('sk-fontanas'), unit('NAM-FON-01-O')]; out.gel = [t1('sk-gelynas'), 3.6 * unit('NAM-GEL-01-O')];
    out.fin = Math.round(tot() - base);
    return out;
  });
  console.log('Sodo / kiemo daiktai');
  Object.keys(R.rows).forEach((c) => { const r = R.rows[c]; chk(r.eco > 0 && r.eco < r.opt && r.opt < r.prem && r.back === 0, `${c}: E < O < P (${r.eco} < ${r.opt} < ${r.prem} €), išjungus grįžta`, r); chk(r.src, `${c}: kodas ${r.code} su šaltiniu ir data (preliminari)`, r); });
  chk(Math.abs(R.jap[0] - R.jap[1]) < 1, `japonų sodas 400×300 = 12 m² × NAM-JAP-01 (${Math.round(R.jap[0])} €)`, R.jap);
  chk(Math.abs(R.fon[0] - R.fon[1]) < 1, `fontanas = NAM-FON-01-O (${Math.round(R.fon[0])} €)`, R.fon);
  chk(Math.abs(R.gel[0] - R.gel[1]) < 1, `gėlynas 300×120 = 3,6 m² × NAM-GEL-01 (${Math.round(R.gel[0])} €)`, R.gel);
  chk(R.fin === 0, 'visi pašalinus sąmata nepakito', R.fin);
  chk(errs.length === 0, 'be JS klaidų', errs);
  console.log(`KAINOS SODO DAIKTAI: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
