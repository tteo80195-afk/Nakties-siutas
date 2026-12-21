/* VARIANTAI: šablonas stogams / fasadams / laiptams (formatas P) – importas, schema, 3D atitikmuo, pasenę įrašai. Sintetiniai duomenys, be tinklo. */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../tools/variantai-lib.js');
const { validate } = require('../tools/json-schema-lite.js');
const E = require('../tools/variantai-ekvivalentai.js');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const H = fs.readFileSync(path.join(__dirname, '../data/katalogas/sablonai/stogai-fasadai-laiptai.csv'), 'utf8').trim();
ok(L.formatas(H.split(';')) === 'P', 'šablono antraštė atpažįstama (formatas P)');
const r = (...a) => a.join(';');
const csv = [H,
  r('stogai', 'Betoninės čerpės', 'Testinė', 'Alfa', 'betonas', 'raudona', '1180×330', '9,5', '12', 'm²', 'https://a.lt/1', '2026-12-10', 'taip', ''),
  r('stogai', 'Falcuota skarda', 'Testinė', 'Beta', 'cinkuota plienas', 'grafito', '600×2000', '14', '14', 'm²', 'https://a.lt/2', '2026-12-10', 'taip', ''),
  r('fasadai', 'Klinkerio plytelės', 'Testinė', 'Gama', 'keramika', 'rudai pilka', '240×71', '38', '52', 'm²', 'https://a.lt/3', '2026-12-11', 'taip', ''),
  r('fasadai', 'Medinė dailylentė', 'Testinė', 'Delta', 'termomedis', 'ruda', '20×140×3000', '22', '26', 'm²', 'https://a.lt/4', '2026-12-11', 'taip', ''),
  r('fasadai', 'Silikoninis tinkas', 'Testinė', 'Epsilon', 'tinkas', 'balta', '25 kg', '1,8', '2,4', 'm²', 'https://a.lt/5', '2026-12-11', 'taip', ''),
  r('laiptai', 'L formos laiptai', 'Testinė', 'Zeta', 'medinė', 'ąžuolas', '1000×3000', '2100', '2600', 'kompl.', 'https://a.lt/6', '2026-12-12', 'taip', ''),
  r('laiptai', 'Plaukiojantys laiptai', 'Testinė', 'Eta', 'metalinė', 'juoda', '900×2800', '1800', '2200', 'kompl.', 'https://a.lt/7', '2026-12-12', 'taip', ''),
  r('laiptai', 'Sraigtiniai laiptai', 'Testinė', 'Teta', 'metalinė', 'balta', '1200×2800', '1200', '1400', 'kompl.', 'https://a.lt/8', '2026-12-12', 'taip', ''),
  r('stogai', 'Skalūnas', 'Testinė', 'Jota', 'skalūnas', 'pilka', '400×250', '40', '55', 'm²', 'https://a.lt/9', '2026-07-01', 'taip', 'pasenęs'),
  r('kiemas', 'Baseinas kompozitinis', 'Testinė', 'Lambda', 'stiklo pluoštas', 'mėlyna', '8000×4000', '9000', '11000', 'kompl.', 'https://a.lt/11', '2026-12-12', 'taip', ''),
  r('kiemas', 'Lauko kubilas / SPA', 'Testinė', 'Mi', 'termomedis', 'ruda', '2000×2000', '3500', '4200', 'kompl.', 'https://a.lt/12', '2026-12-12', 'taip', ''),
  r('kiemas', 'Augalai ir veja – vakarinė tuja, gyvatvorei', 'Testinė', 'Tuja Smaragd', 'augalas', 'žalia', '160-180 cm', '16', '16', 'vnt.', 'https://a.lt/13', '2026-12-12', 'taip', ''),
  r('kiemas', 'Stoginė automobiliui', 'Testinė', 'Carport 3', 'aliuminis', 'antracito', '3000×5500', '1800', '2400', 'kompl.', 'https://a.lt/14', '2026-12-12', 'taip', ''),
  r('stogai', 'Plieninės čerpės', 'Testinė', 'Kapa', 'plienas', 'ruda', '1100×350', '11', '13', 'm²', 'https://a.lt/10', '2026-12-12', 'ne', 'nepatikrinta'),
].join('\n');
const now = '2026-12-21';
const { kategorijos: K } = L.importuok({ 'sablonas.csv': csv }, { now });
ok(K.stogai && K.fasadai && K.laiptai, 'trys kategorijos įkeltos: ' + Object.keys(K).join(','));
const all = [].concat(K.stogai || [], K.fasadai || [], K.laiptai || []);
ok(all.length === 10, 'importuota 10 eilučių (' + all.length + ')');
const kie = K.kiemas || [];
ok(kie.length === 4 && kie.every((x) => x.tikras), 'kiemas: 2 tikri įrašai (' + kie.length + ')');
const sk = (kat, tikras) => (K[kat] || []).filter((x) => !tikras || x.tikras).length;
ok(sk('stogai', true) === 2 && sk('fasadai', true) === 3 && sk('laiptai', true) === 3, 'tikrų: stogai 2, fasadai 3, laiptai 3 (' + [sk('stogai', true), sk('fasadai', true), sk('laiptai', true)] + ')');
const sena = (K.stogai || []).find((x) => /Skal/.test(x.pavadinimas));
ok(sena && !sena.tikras && sena.saltinis.patikrintaBusena === 'pasene' && sena.saltinis.patikrinta === false && sena.ispejimai.includes('kaina-sena'), 'pasenęs įrašas: patikrinta „pasenę“, nėra tikras');
const nep = (K.stogai || []).find((x) => /Plienin/.test(x.pavadinimas));
ok(nep && !nep.tikras && nep.saltinis.patikrintaBusena === 'ne', 'nepatikrintas įrašas nėra tikras');
const b = (K.stogai || []).find((x) => /Betonin/.test(x.pavadinimas));
ok(b && b.kaina.eur === 10.75 && b.kaina.intervalas && b.kaina.intervalas.nuo === 9.5 && b.kaina.intervalas.iki === 12 && b.kaina.vienetas === 'm²', 'kainos intervalas → vidurkis + intervalas ' + JSON.stringify(b && b.kaina));
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/katalogas/schema.json'), 'utf8'));
['stogai', 'fasadai', 'laiptai', 'kiemas'].forEach((k) => { const e = validate(schema, { versija: 1, kategorija: k, irasai: K[k] || [] }); ok(e.length === 0, 'schema ' + k + ': ' + e.slice(0, 2).join(' | ')); });
/* 3D atitikmuo: iš programai sugeneruoto katalogo (procedūriniai variantai) */
const D = path.join(__dirname, '../app/data/katalogas');
const pool = []; ['stogai', 'fasadai', 'laiptai', 'kiemas'].forEach((k) => JSON.parse(fs.readFileSync(path.join(D, k + '-variantai.json'), 'utf8')).irasai.filter((x) => x.taikymas).forEach((x) => pool.push(x)));
const { loadApp } = require('../tools/materials-gen.js');
const N = loadApp(['catalog.js']);
const eq = {};
all.filter((x) => x.tikras).forEach((x) => { const c = E.susiek(x, pool, N); ok(!!c, 'yra 3D atitikmuo: ' + x.kategorija + ' ' + x.pavadinimas); if (c) eq[x.pavadinimas] = c; });
const par = (n) => (eq[n] && eq[n].vizualas.parametrai) || {};
ok(eq['Testinė Alfa Betoninės čerpės betonas'] && /concrete/.test((eq['Testinė Alfa Betoninės čerpės betonas'].taikymas.laukai || {}).cover || ''), 'betoninės čerpės → roof-concrete-*');
const f1 = Object.keys(eq).find((n) => /Klinker/.test(n)), f2 = Object.keys(eq).find((n) => /dailylent/.test(n)), f3 = Object.keys(eq).find((n) => /tinkas/i.test(n));
ok(f1 && /brick/.test(eq[f1].vizualas['paviršius']), 'klinkeris → plytų paviršius');
ok(f2 && eq[f2].vizualas['paviršius'] === 'siding', 'dailylentė → siding');
ok(f3 && eq[f3].vizualas['paviršius'] === 'plaster', 'tinkas → plaster');
const l1 = Object.keys(eq).find((n) => /L formos/.test(n)), l2 = Object.keys(eq).find((n) => /Plaukiojan/.test(n)), l3 = Object.keys(eq).find((n) => /Sraigt/.test(n));
ok(l1 && par(l1).type === 'L-landing' && l2 && par(l2).type === 'floating' && l3 && par(l3).type === 'spiral', 'laiptų tipai: L-landing / floating / spiral');
const bas = kie.find((x) => /Baseinas/.test(x.pavadinimas)), kub = kie.find((x) => /kubilas/.test(x.pavadinimas));
const cb = bas && E.susiek(bas, pool, N), ck = kub && E.susiek(kub, pool, N);
const aug = kie.find((x) => /tuja/i.test(x.pavadinimas)), sto = kie.find((x) => /Carport/.test(x.pavadinimas));
const ca = aug && E.susiek(aug, pool, N), cs = sto && E.susiek(sto, pool, N);
ok(ca && /^AUG-S07$/.test(ca.taikymas.laukai.cat), 'tuja Smaragd → Aplinkos augalas AUG-S07 (Vakarinė tuja Smaragd): ' + JSON.stringify(ca && ca.taikymas.laukai));
ok(cs && cs.taikymas.laukai.cat === 'carport', 'stoginė automobiliui → N.ITEMS carport: ' + JSON.stringify(cs && cs.taikymas.laukai));
ok(cb && cb.taikymas.laukai.how === 'pool' && cb.taikymas.laukai.size.join('x') === '800x400' && cb.taikymas.laukai.cfg.type === 'composite', 'baseinas 8×4 m kompozitinis → artimiausias baseino variantas ' + JSON.stringify(cb && cb.taikymas.laukai));
ok(ck && /kubil|tub/i.test(ck.tipas + JSON.stringify(ck.taikymas.laukai)), 'kubilas → kubilo variantas ' + (ck && ck.tipas));
ok(fs.readFileSync(path.join(__dirname, '../docs/KATALOGAS-FORMATAS.md'), 'utf8').includes('Šablonas stogams, fasadams, laiptams'), 'šablonas aprašytas docs/KATALOGAS-FORMATAS.md');
console.log(bad ? 'VARIANTAI šablonas: ' + bad + ' klaidų' : 'VARIANTAI šablonas: OK');
process.exit(bad ? 1 : 0);
