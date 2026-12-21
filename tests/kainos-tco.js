/* K, 2026-12-21: namo kaina per 30 metų – N.Tco(p, { metai: 30 }) (core/price-summary.js; duomenys data/orders/tco.json → N.TCO_DATA): metai po metų, suma = statyba + eksploatacija,
   skirtingi šilumos šaltiniai / rekuperacija duoda skirtingas sumas, priežiūros ciklai ir keitimai su metais, eilutės be šaltinio pažymėtos „patikrinta: ne“, kainos be infliacijos (pastaba),
   escalation parametras didina sumą, EN tekstai. Be naršyklės. */
const fs = require('fs');
const { load } = require('./kainos-load.js');
const EN = ['js/i18n-en.js'].concat(['interjeras', 'apdaila', 'isore', 'aplinka', 'kainos'].map((a) => 'js/i18n-en-' + a + '.js'));
const { N, failed } = load(EN);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const mk = (id, u) => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === id).build()); if (u) p.utilities = Object.assign({}, p.utilities, u); return p; };
const D = N.TCO_DATA;
chk(D && /BE INFLIACIJOS/.test(D.note) && D.maintenance.length >= 8 && D.replacement.length >= 3, 'duomenys: prielaidos, priežiūros ciklai, keitimai, pastaba „kainos be infliacijos“');
chk(D.maintenance.every((m) => (m.source && /^https?:/.test(m.source)) || m.verified === 'ne'), 'kiekviena priežiūros eilutė – su šaltiniu arba „patikrinta: ne“');
const r = N.Tco(mk('seimos-100'), { metai: 30 });
chk(r.years.length === 31 && r.years[0].y === 0 && r.years[30].y === 30, '31 eilutė: 0 (statyba) … 30 metų');
chk(Math.abs(r.years[0].total - r.invest) < 1 && r.invest > 100000, `0 metai = statyba ${Math.round(r.invest)} €`);
const sum = r.years.reduce((a, y) => a + y.total, 0); chk(Math.abs(sum - r.total) < 1 && Math.abs(r.years[30].cum - r.total) < 1, `suma ${Math.round(r.total)} € = statyba + 30 m. eksploatacija (${Math.round(r.running)} €, ${Math.round(r.perYear)} €/m.)`);
chk(r.years.slice(1).every((y) => y.heat >= 0 && y.water > 0 && y.elec > 0), 'kasmet: šildymas, buitinė elektra, vanduo');
const ev = r.events; chk(ev.some((e) => /Heat pump|Šilumos siurblio metinė/.test(e.name) && e.y === 1) && ev.some((e) => e.kind === 'replace' && e.y === 18), `priežiūra nuo 1 m. ir šilumos siurblio keitimas 18 m. (${ev.filter((e) => e.kind === 'replace').map((e) => e.y + ' m.').join(', ')})`);
chk(r.years[18].replace > 5000 && r.years[17].replace === 0, `18 m.: įrangos keitimas ${Math.round(r.years[18].replace)} €`);
chk(r.unverified.length > 3 && r.assumptions.length >= 5 && /infliacij/i.test(r.note), `${r.unverified.length} eilučių su „patikrinta: ne“; ${r.assumptions.length} prielaidų; pastaba apie infliaciją`);
// variantai
const hp = N.Tco(mk('seimos-100', { heat: 'INZ-02' })), el = N.Tco(mk('seimos-100', { heat: 'INZ-34' })), gas = N.Tco(mk('seimos-100', { heat: 'INZ-22' }));
chk(el.total !== hp.total && gas.total !== hp.total && el.perYear > hp.perYear, `šildymo šaltinis keičia sumą: elektrinis ${Math.round(el.total)} > oras–vanduo ${Math.round(hp.total)} €; dujinis ${Math.round(gas.total)} €`);
const nr = N.Tco(mk('seimos-100', { recup: false }));
chk(nr.invest < r.invest && nr.total !== r.total, `be rekuperacijos pigesnė statyba (${Math.round(nr.invest)} < ${Math.round(r.invest)} €), kita bendra suma (${Math.round(nr.total)} €)`);
const c = N.Tco.compare(mk('seimos-100')); chk(c.rows.length >= 7 && c.rows.every((x) => x.total > 0), `compare: ${c.rows.length} variantų (šilumos šaltiniai + vėdinimas)`);
const pv0 = N.Tco(mk('seimos-100', { solar: 0 })), pv6 = N.Tco(mk('seimos-100', { solar: 8 }));
chk(pv6.parts.pvSale <= 0 && pv6.parts.elec < pv0.parts.elec, `didesnė saulės elektrinė mažina buitinės elektros sąskaitą (${Math.round(pv0.parts.elec)} → ${Math.round(pv6.parts.elec)} €) ir parduoda perteklių (${Math.round(pv6.parts.pvSale)} €)`);
const es = N.Tco(mk('seimos-100'), { escalation: { el: 0.03, gas: 0.03, water: 0.03 } }); chk(es.total > r.total * 1.0 && es.running > r.running * 1.2, `su 3 %/m. realiu energijos kainų augimu eksploatacija ${Math.round(es.running)} > ${Math.round(r.running)} €`);
const one = N.Tco(mk('seimos-100'), { metai: 10 }); chk(one.years.length === 11 && one.total < r.total, 'metai parametras: 10 metų < 30 metų');
N.LANG = 'en'; const re = N.Tco(mk('seimos-100')); chk(/PRICES WITHOUT INFLATION/.test(re.note) && re.events.some((e) => /Heat pump annual service/.test(e.name)) && !/[ąčęėįšųūž]/.test(re.assumptions.slice(0, 4).join(' ')), 'EN: pastaba, įvykių ir prielaidų pavadinimai angliškai', re.assumptions.slice(0, 2));
chk(failed.length === 0, 'failai įsikelia', failed);
console.log(`KAINOS TCO: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
