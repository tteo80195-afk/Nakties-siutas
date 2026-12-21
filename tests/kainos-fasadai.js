/* K, 2026-12-21: fasadų sistemų bazinės kainos (€/m², su ×1,1 rinka ir šiltinimu) – tinko sistema su šiltinimu 60–100, klinkeris (FAS-03 + FAS-05) 120–160,
   medis / fibrocementas su šiltinimu 80–140; pakeitus pagrindinį fasadą iš tinko į klinkerį namas pabrangsta realiai (≈ 40–70 €/m² × fasado plotas). Be naršyklės. */
const { load } = require('./kainos-load.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const U = (c) => N.Core.PriceBook.unit(c, 1).t, pr = (c) => N.PRICES[c];
const sys = { 'tinkas su EPS (FAS-01)': [U('FAS-01'), 60, 100], 'tinkas su akmens vata (FAS-12)': [U('FAS-12'), 70, 110], 'klinkeris + šiltinimas (FAS-03 + FAS-05)': [U('FAS-03') + U('FAS-05'), 120, 160], 'medis + šiltinimas (FAS-02 + FAS-05)': [U('FAS-02') + U('FAS-05'), 70, 110], 'fibrocementas + šiltinimas (FAS-04 + FAS-05)': [U('FAS-04') + U('FAS-05'), 90, 140] };
Object.keys(sys).forEach((k) => { const [v, lo, hi] = sys[k]; chk(v >= lo && v <= hi, `${k}: ${v.toFixed(0)} €/m² ∈ ${lo}–${hi}`, v); });
['FAS-01', 'FAS-03', 'FAS-04', 'FAS-12'].forEach((c) => chk(pr(c).src === 'est' && /\d{4}-\d{2}-\d{2}/.test(pr(c).date || '') && (pr(c).source || '').length > 60, `${c}: preliminari, su šaltiniu ir data`));
// projektas: tinkas → klinkeris
const t = N.TEMPLATES.find((x) => x.id === 'seimos-100'), mk = (fac) => { const p = N.normalize(t.build()); if (N.Core.migrate) N.Core.migrate(p); p.exterior.facade = fac; p.exterior.accent = fac; p._rev = (p._rev || 0) + 1; const e = N.estimate(p); return { tot: e.total, A: e.lines.filter((l) => l.stage === 'facade' && /^FAS-0[1-4]|^FAS-12/.test(l.id)).reduce((a, l) => a + l.qty, 0), f: e.lines.filter((l) => l.stage === 'facade' && /^FAS/.test(l.id)).reduce((a, l) => a + l.t, 0) }; };
const a = mk('fac-plaster-cream'), b = mk('fac-brick-brown');
const d = b.tot - a.tot, per = d / Math.max(1, b.A);
chk(d > 4000 && d < 14000, `seimos-100: tinkas → klinkeris +${Math.round(d)} € (realu skirtumas ~ 4–14 tūkst. €)`, [a, b]);
chk(per > 35 && per < 85, `skirtumas ${per.toFixed(0)} €/m² fasado ploto (klinkeris 120–160 − tinkas 60–100)`, per);
console.log(`KAINOS FASADAI: ${bad || failed.length ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad || failed.length ? 1 : 0);
