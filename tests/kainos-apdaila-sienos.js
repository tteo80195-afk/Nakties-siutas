/* K, 2026-12-21: Apdailos sienų apdailos tipai ir vonios hidroizoliacija – bazinės kainos prieš LT rinką: sienų plytelės (klijavimas 25–35 €/m² darbas, medžiaga ~28), vonios hidroizoliacija
   (Ceresit CL 51 ≥ 1,4 kg/m² ⇒ 6–8,5 €/m² + gruntas / juosta + darbas) 18–30 €/m² su rinka; naujų sienų tipų (metro, šešiakampės, akmens imitacija, tinkas) daugikliai ≥ bazės ir su šaltiniu ar „patikrinta: ne“. Be naršyklės. */
const fs = require('fs'), path = require('path');
const { load } = require('./kainos-load.js');
const ex = fs.readdirSync(path.join(__dirname, '..', 'app', 'js')).filter((f) => /^apdaila.*\.js$/.test(f)).map((f) => 'js/' + f);
const { N, failed } = load(ex);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const U = (c, m) => N.Core.PriceBook.unit(c, m || 1).t, P = N.PRICES;
chk(U('VON-06') >= 18 && U('VON-06') <= 30, `vonios hidroizoliacija ${U('VON-06').toFixed(1)} €/m² su rinka ∈ 18–30 (medžiaga ≥ Ceresit CL 51 6–8,5 €/m²)`, U('VON-06'));
chk(P['VON-06'].src === 'est' && /senukai\.lt/.test(P['VON-06'].source) && /patikrinta: ne/.test(P['VON-06'].source), 'VON-06: šaltinis (senukai.lt) ir „patikrinta: ne“ darbui');
chk(U('SAP-04') >= 55 && U('SAP-04') <= 75, `sienų plytelės ${U('SAP-04').toFixed(1)} €/m² su rinka ∈ 55–75 (darbas 25–35 + medžiaga)`, U('SAP-04'));
chk(P['SAP-04'].src === 'est' && /paslaugos\.lt/.test(P['SAP-04'].source) && P['SAP-04'].date === '2026-12-21', 'SAP-04: šaltinis ir data');
const M = N.MAT || {}, fam = { 'metro (baltos, rožinės, šalavijų, Apdailos metro)': Object.keys(M).filter((k) => /metro/i.test(k + (M[k].name || '')) && M[k].price === 'SAP-04'), 'šešiakampės': Object.keys(M).filter((k) => /hex/i.test(k) && M[k].price === 'SAP-04'), 'akmens imitacijos plokštės': Object.keys(M).filter((k) => /^stone-panel/.test(k)) };
Object.keys(fam).forEach((k) => chk(fam[k].length > 0 && fam[k].every((id) => (M[id].mult || 1) >= 0.9 && (M[id].mult || 1) <= 1.6), `${k}: ${fam[k].length} medžiagų, daugiklis 0,9–1,6 × bazė`, fam[k].slice(0, 3)));
const hex = M['tile-black-hex'], metro = M['tile-white-metro'];
chk(hex && metro && U(hex.price, hex.mult) > U(metro.price, metro.mult), `šešiakampės (${hex && U(hex.price, hex.mult).toFixed(0)} €/m²) brangesnės už metro (${metro && U(metro.price, metro.mult).toFixed(0)} €/m²) – sudėtingesnis klijavimas`);
const bad2 = Object.keys(M).filter((k) => M[k].price && /^(SAP|VON|GRI|LUB)-/.test(M[k].price) && !P[M[k].price]);
chk(bad2.length === 0, 'visų apdailos medžiagų kainų kodai yra kainyne', bad2.slice(0, 5));
chk(failed.length === 0, 'failai įsikelia', failed);
console.log(`KAINOS APDAILA SIENOS: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
