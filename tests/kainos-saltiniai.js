/* K: kainų pataisos su šaltiniais (prices.js N.PRICE_REV, 2026-12-19): (1) lapo spragos užpildytos – PAX stalčiai ir stumdomos durys, ENHET / VENTO dalys neberodo „Trūksta kainos“;
   (2) įrengtos lauko dangos nuosekliai: APL-03 = DNG-01 + DNG-02, APL-06 ≈ TER-02 + poliai; (3) kiekviena pataisyta kaina turi šaltinį ir datą, prielaidos – src 'est'. Be naršyklės (vm). */
const { load } = require('./kainos-load.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m); } };
chk(!failed.length, 'failai įsikelia ' + failed.join(' | '));
const P = N.PRICES, R = N.PRICE_REV;
// 1) spragos
const pax = N.Core.resolve('ikea-pax', { L: 300, door: 'sliding', fill: 'drawers', ceil: 260 });
chk(pax.lines.every((l) => l.src !== 'missing'), 'PAX su stumdomomis durimis ir stalčiais – visos eilutės su kaina (' + pax.lines.filter((l) => l.src === 'missing').map((l) => l.code).join(',') + ')');
chk(pax.lines.some((l) => l.code === 'PF-PAX-SLIDE' && l.t > 0), 'PF-PAX-SLIDE kainuoja > 0');
const dr = N.Core.resolve('ikea-pax', { L: 200, door: 'open', fill: 'drawers', ceil: 260 });
chk(dr.lines.every((l) => l.src !== 'missing'), 'PAX su stalčiais (be durų) – be „Trūksta kainos“');
for (const [id, c] of [['ikea-enhet', { L: 330, wall: true, tall: true }], ['ikea-enhet', { L: 260, wall: true }], ['vietine-vento', { L: 330, wall: true, tall: true }], ['vietine-vento', { L: 280, wall: true }]]) {
  const r = N.Core.resolve(id, c);
  chk(r.lines.length > 0 && r.lines.every((l) => l.src !== 'missing'), `${id} ${JSON.stringify(c)}: visos eilutės su kaina (${r.lines.filter((l) => l.src === 'missing').map((l) => l.code).join(',')})`);
}
chk(P['STD-25'].d >= 10 && P['STD-25'].d <= 13 && /paslaugos\.lt/.test(P['STD-25'].source), 'STD-25 sniego užtvarai: darbas 10–13 €/m su šaltiniu');
// 2) dangos
const inst = (a) => (P[a].m || 0) + (P[a].d || 0);
chk(Math.abs(inst('APL-03') - (inst('DNG-01') + inst('DNG-02'))) < 0.5, `APL-03 ${inst('APL-03')} = DNG-01 ${inst('DNG-01')} + DNG-02 ${inst('DNG-02')} €/m²`);
const pil = inst('TER-04') / 2.25; // polis kas 1,5 × 1,5 m
chk(Math.abs(inst('APL-06') - (inst('TER-02') + pil)) / inst('APL-06') < 0.05, `APL-06 ${inst('APL-06')} ≈ TER-02 ${inst('TER-02')} + poliai ${pil.toFixed(1)} €/m²`);
chk(inst('TER-01') + pil < inst('APL-06'), 'pušies terasa (TER-01 + poliai) pigesnė už maumedžio / WPC klasės APL-06');
// 3) šaltiniai
chk(R && R.rows.length >= 15, 'pataisų lentelė: ' + (R && R.rows.length) + ' eilučių');
const noSrc = R.rows.filter((r) => !(r.source && r.source.length > 20));
chk(!noSrc.length, 'kiekviena pataisa turi šaltinį (' + noSrc.map((r) => r.id).join(',') + ')');
chk(R.rows.every((r) => P[r.id] && P[r.id].date === (r.date || R.date) && P[r.id].source === r.source), 'N.PRICES saugo šaltinį ir datą');
chk(R.rows.filter((r) => r.est).every((r) => P[r.id].src === 'est' && !P[r.id].checked), 'prielaidos – src „est“, nepatikrinta');
// 4) APLINKA / IŠORĖ prašymai: atskiri žemės darbų kodai, trinkelių ir priedų kainos
const tot = (id) => (P[id] ? P[id].m + P[id].d : 0);
chk(['APL-ZEM-02', 'APL-ZEM-03', 'APL-LYG-01', 'APL-COK-01', 'DNG-02B', 'TVR-01B', 'TVR-01C', 'TVR-PAM', 'TVR-MED'].every((c) => P[c] && tot(c) > 0 && P[c].src === 'est' && P[c].source), 'nauji kodai (žemės darbai, tvoros) su kaina, šaltiniu ir žyma „prielaida“');
chk(Math.abs(tot('APL-ZEM-02') + tot('APL-ZEM-03') - tot('APL-ZEM-01')) < 0.5, 'kasimas + išvežimas = APL-ZEM-01 (' + (tot('APL-ZEM-02') + tot('APL-ZEM-03')) + ' €/m³)');
chk(P['DNG-01'].m === 16 && tot('DNG-01') + tot('DNG-02') === 56, 'trinkelės: medžiaga 16, įrengta su pagrindu 56 €/m²');
chk(tot('TVR-01') < tot('TVR-01B') && tot('TVR-01B') < tot('TVR-01C'), 'tvoros: 3D < 2D < 2DS');
// 4) VISKAS NAMUOSE (2026-12-21): kiekviena eilutė – 3 lygiai E < O < P, šaltinis, data, vienetas, medžiaga + darbas su PVM
{ const codes = [...new Set(Object.keys(P).filter((k) => /^(NAM|ARCH|POOL|KIE|EPO|LAU|FAS)-.+-[EOP]$/.test(k)).map((k) => k.replace(/-[EOP]$/, '')))];
  const t3 = (c) => ['E', 'O', 'P'].map((l) => P[c + '-' + l]);
  const okAll = codes.every((c) => { const r = t3(c); return r.every((x) => x && x.src === 'est' && x.u && x.date === '2026-12-21' && x.source && x.source.length > 40 && x.m > 0 && x.d >= 0) && tot(c + '-E') < tot(c + '-O') && tot(c + '-O') < tot(c + '-P'); });
  chk(codes.length >= 25 && okAll, 'VISKAS NAMUOSE: ' + codes.length + ' eilučių × 3 lygiai (E < O < P), su šaltiniu, data 2026-12-21, vienetu'); }
console.log(bad ? `KAINŲ ŠALTINIAI: KLAIDA ${bad}` : `KAINŲ ŠALTINIAI: OK ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
