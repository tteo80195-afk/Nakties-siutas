/* VARIANTAI: katalogo „švarumas“ – (1) taisyklių vienetų testai su sintetiniais CSV: dublikatai (ir skirtingose parduotuvėse), kainos išskirtys > 3× medianos, nuoroda be datos / > 90 d. = „pasenę“;
   (2) tikri gaminiai tikrame kataloge (data/katalogas): be dublikatų, su matmenimis (kur reikia), nuoroda, data ≤ 90 d., kaina ≤ 3× nuo medianos. Ataskaita: node tools/variantai-kokybe.js */
'use strict';
const L = require('../tools/variantai-lib.js'), Q = require('../tools/variantai-kokybe.js');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const H = 'sritis;kategorija;pavadinimas;gamintojas;serija;matmenys (mm);spalva/variantai;medžiaga;kaina €;vienetas;nuoroda;data;patikrinta (taip/ne)';
const eil = (pav, gam, dim, kaina, url, data, kat, pat, sp) => ['Baldai', kat || 'Kėdė', pav, gam, '', dim, sp || 'balta', 'mediena', kaina, '€/vnt.', url, data, pat || 'taip'].join(';');
const now = '2026-12-21';
const rows = [H];
for (let i = 0; i < 10; i++) rows.push(eil('Kėdė Testas ' + (i + 100), 'G' + i, '450×450×900', 50 + i, 'https://a.lt/k' + i, '2026-12-10'));       // mediana ≈ 55
rows.push(eil('Kėdė Brangi 1', 'GB', '450×450×900', 500, 'https://a.lt/b1', '2026-12-10'));                                              // > 3× medianos
rows.push(eil('Kėdė Pigi 1', 'GP', '450×450×900', 8, 'https://a.lt/p1', '2026-12-10'));                                                 // < ⅓ medianos
rows.push(eil('Kėdė Dublis (K1)', 'GD', '450×450×900', 60, 'https://a.lt/d1', '2026-12-10'));                                            // ta pati prekė, 2 parduotuvės
rows.push(eil('Kėdė Dublis (K2)', 'GD', '450×450×900', 58, 'https://b.lt/d1', '2026-12-12'));
rows.push(eil('Kėdė Be datos', 'GN', '450×450×900', 55, 'https://a.lt/n1', ''));
rows.push(eil('Kėdė Sena', 'GS', '450×450×900', 55, 'https://a.lt/s1', '2026-06-01'));
const { kategorijos: K, ataskaita: A } = L.importuok({ 'x.csv': rows.join('\n') }, { now });
const a = K.baldai || [], pav = (s) => a.find((r) => r.pavadinimas.includes(s));
ok(a.length === 15, 'importuota 15 (po dublikatų pašalinimo): ' + a.length);
ok(pav('Brangi') && !pav('Brangi').tikras && pav('Brangi').ispejimai.includes('kaina-itartina'), 'kaina > 3× medianos → kaina-itartina, ne tikras');
ok(pav('Pigi') && !pav('Pigi').tikras && pav('Pigi').ispejimai.includes('kaina-itartina'), 'kaina < ⅓ medianos → kaina-itartina, ne tikras');
ok(pav('Testas 100') && pav('Testas 100').tikras, 'normali kaina – tikras');
ok(a.filter((r) => /Dublis/.test(r.pavadinimas)).length === 1 && A.dublikataiPaGaminiui === 1, 'tas pats gaminys dviejose parduotuvėse → vienas įrašas (naujesnis)');
const nd = pav('Be datos'), se = pav('Sena');
ok(nd && !nd.tikras && nd.saltinis.patikrintaBusena === 'pasene' && nd.saltinis.patikrinta === false, 'nuoroda be datos → patikrinta: pasenę');
ok(se && !se.tikras && se.saltinis.patikrintaBusena === 'pasene', 'senesnė nei 90 d. → patikrinta: pasenę');
/* override: „kaina patvirtinta“ pastaboje (formatas P) */
const HP = 'kategorija;tipas;gamintojas;modelis;medziaga;spalva;matmenys;kaina_nuo;kaina_iki;vienetas;nuoroda;data;patikrinta;pastaba', pr = [HP];
for (let i = 0; i < 9; i++) pr.push(['laiptai', 'Sraigtiniai laiptai', 'G' + i, 'M' + i, 'metalas', 'balta', '1200×2800', 1000 + i, 1000 + i, 'kompl.', 'https://a.lt/l' + i, '2026-12-10', 'taip', ''].join(';'));
pr.push(['laiptai', 'Sraigtiniai laiptai', 'GX', 'MX', 'metalas', 'balta', '1200×2800', 5000, 5000, 'kompl.', 'https://a.lt/x1', '2026-12-10', 'taip', ''].join(';'));
pr.push(['laiptai', 'Sraigtiniai laiptai', 'GY', 'MY', 'metalas', 'balta', '1200×2800', 5000, 5000, 'kompl.', 'https://a.lt/y1', '2026-12-10', 'taip', 'kaina patvirtinta pas pardavėją'].join(';'));
const pl = (L.importuok({ 'p.csv': pr.join('\n') }, { now }).kategorijos.laiptai) || [];
ok(pl.length === 11 && !pl.find((r) => r.gamintojas === 'GX').tikras && pl.find((r) => r.gamintojas === 'GY').tikras, 'įtartina kaina: be patvirtinimo – ne tikras, su „kaina patvirtinta“ – tikras');
/* 2. tikras katalogas */
const all = Q.skaityk(), rep = Q.analizuok(all);
ok(all.length > 3000, 'katalogas įkeltas (' + all.length + ')');
rep.problemos.forEach((p) => ok(false, 'tikras gaminys nešvarus: ' + p.join(' · ')));
const ids = new Set(); all.forEach((r) => { ok(!ids.has(r.id), 'id nesikartoja ' + r.id); ids.add(r.id); });
all.filter((r) => r.saltinis.patikrintaBusena === 'pasene').forEach((r) => ok(!r.tikras && r.saltinis.patikrinta === false, 'pasenęs įrašas negali būti tikras: ' + r.id));
console.log(bad ? 'VARIANTAI švarumas: ' + bad + ' klaidų' : 'VARIANTAI švarumas: OK (tikrų ' + rep.tikri + ' iš ' + rep.viso + ', problemų 0)');
process.exit(bad ? 1 : 0);
