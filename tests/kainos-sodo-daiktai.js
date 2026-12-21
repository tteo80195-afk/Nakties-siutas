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
    // įleistas baseinas (Aplinka: item.depth cm, 90–250; vandens gylis = depth − 12 cm): kasimo tūris = vandens plotas × (depth + 0,3 m); POOL-10 tik kai vandens gylis > 1,5 m
    const pool = (depth) => { const it = { id: 'pl' + depth, cat: 'sk-baseinas', w: 800, d: 400, x: 600, y: 2400, level: 0, rot: 0 }; if (depth) it.depth = depth; p.items.push(it); const e = N.estimate(p, { extras: false }); const ex = e.lines.find((l) => l.id === 'APL-ZEM-01' && /kasimas/.test(l.name) && l.b && l.b.el.some((q) => q.id === it.id)), sur = e.lines.find((l) => l.id === 'POOL-10-O' && l.b && l.b.el.some((q) => q.id === it.id)), tt = e.total; p.items.pop(); p._rev = (p._rev || 0) + 1; return { vol: ex && ex.qty, sur: sur ? sur.qty : 0, tot: tt }; };
    const water = 4 * (4 - 0.56 - 0.3) * (2 - 0.56 - 0.3); out.pit = { water, d90: pool(90), d135: pool(135), d250: pool(250), def: pool(0) };
    // aikštelės danga pagal item.apron (Aplinka): pave → KIE-01, ceramic → KIE-02, deck → KIE-03 (€/m² aikštelės ploto, pagal pasirinkimą, o ne pagal varianto indeksą)
    const ap = (o) => { const it = Object.assign({ id: 'ap', cat: 'sk-baseinas', w: 800, d: 400, x: 600, y: 2400, level: 0, rot: 0 }, o); p.items.push(it); const e = N.estimate(p, { extras: false }), ln = e.lines.find((l) => /^KIE-0\d/.test(l.id) && l.b && l.b.el.some((q) => q.id === 'ap')); p.items.pop(); p._rev = (p._rev || 0) + 1; return ln ? { id: ln.id, qty: ln.qty, t: ln.t } : null; };
    out.apron = { pave: ap({ apron: 'pave' }), ceramic: ap({ apron: 'ceramic' }), deck: ap({ apron: 'deck' }), none: ap({}), v0: ap({ color: '#4fb3d8' }) };
    out.fin = Math.round(tot() - base);
    return out;
  });
  console.log('Sodo / kiemo daiktai');
  Object.keys(R.rows).forEach((c) => { const r = R.rows[c]; chk(r.eco > 0 && r.eco < r.opt && r.opt < r.prem && r.back === 0, `${c}: E < O < P (${r.eco} < ${r.opt} < ${r.prem} €), išjungus grįžta`, r); chk(r.src, `${c}: kodas ${r.code} su šaltiniu ir data (preliminari)`, r); });
  chk(Math.abs(R.jap[0] - R.jap[1]) < 1, `japonų sodas 400×300 = 12 m² × NAM-JAP-01 (${Math.round(R.jap[0])} €)`, R.jap);
  chk(Math.abs(R.fon[0] - R.fon[1]) < 1, `fontanas = NAM-FON-01-O (${Math.round(R.fon[0])} €)`, R.fon);
  chk(Math.abs(R.gel[0] - R.gel[1]) < 1, `gėlynas 300×120 = 3,6 m² × NAM-GEL-01 (${Math.round(R.gel[0])} €)`, R.gel);
  const P = R.pit; chk(Math.abs(P.d90.vol - P.water * 1.2) < 0.05 && Math.abs(P.d135.vol - P.water * 1.65) < 0.05 && Math.abs(P.d250.vol - P.water * 2.8) < 0.05, `kasimo tūris = vandens plotas ${P.water.toFixed(1)} m² × (gylis + 0,3): 0,9 → ${P.d90.vol} , 1,35 → ${P.d135.vol}, 2,5 → ${P.d250.vol} m³`, P);
  chk(P.d90.tot < P.d135.tot && P.d135.tot < P.d250.tot && P.def.vol === P.d135.vol && P.def.tot === P.d135.tot, `gilesnis baseinas brangesnis (${Math.round(P.d90.tot)} < ${Math.round(P.d135.tot)} < ${Math.round(P.d250.tot)} €), numatytasis = 135 cm`, P);
  chk(P.d90.sur === 0 && P.d135.sur === 0 && Math.abs(P.d250.sur - P.water * 8.8) < 0.05, `gylio priedas POOL-10 tik kai vandens gylis > 1,5 m (2,5 m ⇒ ${P.d250.sur} m²-žingsnių)`, P);
  const AP = R.apron; chk(AP.pave && AP.ceramic && AP.deck && AP.pave.id === 'KIE-01-O' && AP.ceramic.id === 'KIE-02-O' && AP.deck.id === 'KIE-03-O', 'baseino aikštelė pagal item.apron: pave → KIE-01, ceramic → KIE-02, deck → KIE-03', AP);
  chk(AP.pave && AP.ceramic && AP.deck && AP.pave.t / AP.pave.qty < AP.ceramic.t / AP.ceramic.qty && AP.ceramic.t / AP.ceramic.qty < AP.deck.t / AP.deck.qty && Math.abs(AP.pave.qty - AP.deck.qty) < 0.01, 'aikštelės plotas tas pats, €/m²: trinkelės < keramika < terasinė lenta', AP);
  chk(R.fin === 0, 'visi pašalinus sąmata nepakito', R.fin);
  chk(errs.length === 0, 'be JS klaidų', errs);
  console.log(`KAINOS SODO DAIKTAI: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
