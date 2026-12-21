/* K, 2026-12-21: saulės elektrinė ant stogo pagal kWp (NAM-SAE-02-E|O|P: moduliai, inverteris, konstrukcija, montavimas; be baterijos) – įjungus p.utilities.solar sąmata pasikeičia
   lygiai kW × kaina, E < O < P, kaina ≈ ENA 2026 II ketv. vidurkis 591 €/kW (O lygis su rinka ×1,1 ≤ ±25 %), parama – tik informacija (sąmatos suma nepasikeičia). Be naršyklės. */
const { load } = require('./kainos-load.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const mk = (kw, q) => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()); p.utilities = Object.assign({}, p.utilities, { solar: kw }); if (q) p.ui = Object.assign({}, p.ui, { quality: q }); return p; };
const est = (p) => N.estimate(p, { extras: false });
const e0 = est(mk(0)), t0 = e0.total, U = (c) => N.Core.PriceBook.unit(c, 1).t;
const r = {};
['eco', 'opt', 'prem'].forEach((q) => { const S = { eco: 'E', opt: 'O', prem: 'P' }[q], e = est(mk(6, q)), ln = e.lines.find((l) => l.id === 'NAM-SAE-02-' + S); r[S] = { d: e.total - est(mk(0, q)).total, ln, exp: 6 * U('NAM-SAE-02-' + S) }; });
['E', 'O', 'P'].forEach((S) => chk(r[S].ln && r[S].ln.qty === 6 && Math.abs(r[S].d - r[S].exp) < 1, `6 kW, ${S}: sąmatoje NAM-SAE-02-${S} × 6 kW = ${Math.round(r[S].exp)} €`, [r[S].d, r[S].exp]));
chk(r.E.d < r.O.d && r.O.d < r.P.d, `E < O < P (${Math.round(r.E.d)} < ${Math.round(r.O.d)} < ${Math.round(r.P.d)} €)`);
const perKw = U('NAM-SAE-02-O'); chk(perKw / 1.1 > 591 * 0.75 && perKw / 1.1 < 591 * 1.25, `O lygis ${Math.round(perKw / 1.1)} €/kW be rinkos priedo ≈ ENA 591 €/kW (±25 %)`, perKw);
const P2 = N.Core.PriceBook.get('NAM-SAE-02-O'); chk(P2.src === 'est' && /ena\.lt/.test(N.PRICES['NAM-SAE-02-O'].source) && N.PRICES['NAM-SAE-02-O'].date === '2026-12-21', 'preliminari, su šaltiniu (ENA) ir data');
const e6 = est(mk(6)); const note = N.PriceUnc.prelimHtml(e6);
chk(/data-pvnote/.test(note) && /apva\.lrv\.lt/.test(note) && /nemažina/.test(note), 'paramos pastaba rodoma (tik informacija, sąmatos nemažina)');
chk(!/data-pvnote/.test(N.PriceUnc.prelimHtml(e0)), 'be saulės elektrinės – paramos pastabos nėra');
chk(failed.length === 0, 'failai įsikelia', failed);
console.log(`KAINOS SAULĖ: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
