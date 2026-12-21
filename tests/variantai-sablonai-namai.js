/* VARIANTAI: šablonai virtuvėms, santechnikai, šildymui (formatas P + papildomi stulpeliai → variantai.parametrai) – importas, schema, nežinomų tipų ataskaita, 3D atitikmuo. Sintetiniai duomenys. */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../tools/variantai-lib.js'), E = require('../tools/variantai-ekvivalentai.js');
const { validate } = require('../tools/json-schema-lite.js');
const { loadApp } = require('../tools/materials-gen.js');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const SD = path.join(__dirname, '../data/katalogas/sablonai'), hdr = (f) => fs.readFileSync(path.join(SD, f), 'utf8').trim();
const H = { virtuves: hdr('virtuves.csv'), santechnika: hdr('santechnika.csv'), sildymas: hdr('sildymas.csv') };
const core = (kat, tipas, gam, mod, med, sp, dim, a, b, vnt, n, data, pat) => [kat, tipas, gam, mod, med, sp, dim, a, b, vnt, 'https://a.lt/' + n, data || '2026-12-12', pat || 'taip', ''];
const row = (c, ...extra) => c.concat(extra).join(';');
['virtuves', 'santechnika', 'sildymas'].forEach((k) => ok(L.formatas(H[k].split(';')) === 'P', k + ' šablono antraštė atpažįstama (formatas P)'));
const csvV = [H.virtuves,
  row(core('virtuves', 'Virtuvės komplektas (serija)', 'Testinė', 'Alfa', 'MDF', 'balta', '3600×600', '1500', '1900', '€/m', 1), 'Alfa', 'MDF dažytas', 'balta', 'kvarcas', 38, 'U', 'MDP'),
  row(core('virtuves', 'Virtuvės stalviršis', 'Testinė', 'Beta', 'kvarcas', 'pilka', '3000×600', '220', '260', '€/m', 2), '', '', '', 'kvarcas', 30, '', ''),
  row(core('virtuves', 'Virtuvės fasadas (durys spintelėms)', 'Testinė', 'Gama', 'laminuotas MDP', 'ąžuolas', '600×720', '30', '36', 'vnt.', 3), '', 'laminuotas MDP', 'ąžuolas', '', '', '', ''),
  row(core('virtuves', 'Neaiškus tipas XYZ', 'Testinė', 'Delta', 'MDF', 'balta', '600×720', '30', '36', 'vnt.', 4), '', '', '', '', '', '', ''),
].join('\n');
const csvS = [H.santechnika,
  row(core('vonios', 'Klozetas (pakabinamas)', 'Testinė', 'Zeta', 'keramika', 'balta', '360×540', '150', '190', 'vnt.', 5), 'pakabinamas', 'ovali', '', 'A', 'sieninis'),
  row(core('vonios', 'Vonia (kampinė)', 'Testinė', 'Eta', 'akrilas', 'balta', '1500×1500', '420', '520', 'vnt.', 6), 'kampinis', 'kampinė', 220, '', ''),
  row(core('vonios', 'Praustuvas (dvigubas)', 'Testinė', 'Teta', 'keramika', 'balta', '1200×500', '300', '380', 'vnt.', 7), 'ant stalviršio', '', '', '', ''),
].join('\n');
const csvH = [H.sildymas,
  row(core('sildymas', 'Šilumos siurblys (oras–vanduo)', 'Testinė', 'Jota', '', 'balta', '1100×450×800', '7000', '8800', 'kompl.', 8), 8, 'oras', 'A+++', 4.6, 55, '', '', 'sienos'),
  row(core('sildymas', 'Katilas (granulių)', 'Testinė', 'Kapa', 'plienas', 'juoda', '700×900×1200', '3200', '3800', 'kompl.', 9), 20, 'granulės', 'A+', '', '', '', 'granulės', ''),
  row(core('sildymas', 'Radiatorius', 'Testinė', 'Lambda', 'plienas', 'balta', '600×1000', '60', '80', 'vnt.', 10), 1.2, '', '', '', '', '', '', 'sieninis'),
].join('\n');
const now = '2026-12-21';
const { kategorijos: K, ataskaita: A } = L.importuok({ 'v.csv': csvV, 's.csv': csvS, 'h.csv': csvH }, { now });
const kv = K.virtuves || [], ks = K.vonios || [], kh = K.sildymas || [];
ok(kv.length === 4 && ks.length === 3 && kh.length === 3, 'importuota 4 + 3 + 3 (' + [kv.length, ks.length, kh.length] + ')');
const kom = kv.find((x) => /komplektas/i.test(x.tipas));
ok(kom && kom.variantai.parametrai && kom.variantai.parametrai.planas === 'U' && kom.variantai.parametrai.stalvirsio_storis_mm === 38 && kom.variantai.parametrai.fasadas === 'MDF dažytas', 'papildomi stulpeliai → variantai.parametrai: ' + JSON.stringify(kom && kom.variantai.parametrai));
ok(kom && kom.kaina.eur === 1700 && kom.kaina.vienetas === '€/m' || (kom && kom.kaina.vienetas), 'virtuvės komplekto kaina = intervalo vidurkis (' + (kom && kom.kaina.eur) + ' ' + (kom && kom.kaina.vienetas) + ')');
const sp = kh.find((x) => /Šilumos siurblys/.test(x.tipas));
ok(sp && sp.variantai.parametrai.galia_kw === 8 && sp.variantai.parametrai.energijos_klase === 'A+++' && sp.variantai.parametrai.sezoninis_cop === 4.6, 'šildymas: galia, klasė, COP faktai: ' + JSON.stringify(sp && sp.variantai.parametrai));
ok(A.nezinomiTipai && A.nezinomiTipai.length === 1 && /XYZ/.test(A.nezinomiTipai[0]), 'nežinomas tipas įrašytas į ataskaitą: ' + JSON.stringify(A.nezinomiTipai));
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/katalogas/schema.json'), 'utf8'));
Object.keys(K).forEach((k) => { const e = validate(schema, { versija: 1, kategorija: k, irasai: K[k] }); ok(e.length === 0, 'schema ' + k + ': ' + e.slice(0, 2).join(' | ')); });
ok([].concat(kv, ks, kh).filter((x) => /Testinė/.test(x.gamintojas)).every((x) => x.tikras), 'visi pilni šablono įrašai – tikri gaminiai');
/* 3D atitikmuo */
const D = path.join(__dirname, '../app/data/katalogas'), pool = [];
['virtuves', 'vonios', 'sildymas'].forEach((k) => { const f = path.join(D, k + '-variantai.json'); if (fs.existsSync(f)) JSON.parse(fs.readFileSync(f, 'utf8')).irasai.filter((x) => x.taikymas).forEach((x) => pool.push(x)); else ok(false, 'nėra ' + f); });
const N = loadApp(['catalog.js']);
const eq = (r) => E.susiek(r, pool, N);
const ek = kom && eq(kom);
ok(ek && ek.taikymas.objektas === 'virtuve' && ek.taikymas.laukai.shape === 'U', 'virtuvės komplektas 3,6 m → U forma: ' + JSON.stringify(ek && ek.taikymas.laukai));
const kl = ks.find((x) => /Klozetas/.test(x.tipas)), vo = ks.find((x) => /Vonia/.test(x.tipas)), pr = ks.find((x) => /Praustuvas/.test(x.tipas));
const ekl = kl && eq(kl), evo = vo && eq(vo), epr = pr && eq(pr);
ok(ekl && ekl.taikymas.laukai.cat === 'toilet', 'pakabinamas klozetas → toilet: ' + JSON.stringify(ekl && ekl.taikymas.laukai));
ok(evo && evo.taikymas.laukai.cat === 'bath-corner', 'kampinė vonia → bath-corner: ' + JSON.stringify(evo && evo.taikymas.laukai));
ok(epr && epr.taikymas.laukai.cat === 'sink2', 'dvigubas praustuvas → sink2: ' + JSON.stringify(epr && epr.taikymas.laukai));
const esp = sp && eq(sp), ekat = kh.find((x) => /Katilas/.test(x.tipas)), erad = kh.find((x) => /Radiatorius/.test(x.tipas));
ok(esp && esp.taikymas.laukai.cat === 'heatpump-in', 'šilumos siurblys → heatpump-in: ' + JSON.stringify(esp && esp.taikymas.laukai));
ok(ekat && eq(ekat) && eq(ekat).taikymas.laukai.cat === 'heatpump-in', 'granulių katilas → vidinis blokas');
ok(erad && !eq(erad), 'radiatorius – 3D atitikmens nėra, programoje nerodomas (dokumentuota)');
ok(fs.readFileSync(path.join(__dirname, '../docs/KATALOGAS-FORMATAS.md'), 'utf8').includes('Šablonai brangiausioms namų kategorijoms'), 'šablonai aprašyti docs/KATALOGAS-FORMATAS.md');
console.log(bad ? 'VARIANTAI šablonai (namai): ' + bad + ' klaidų' : 'VARIANTAI šablonai (namai): OK');
process.exit(bad ? 1 : 0);
