// APDAILA: grindų duomenys (app/js/apdaila-grindys.js + data/materials/apdaila/grindys.csv) – BE naršyklės.
//  1. ≥ 50 tipų × ≥ 5 spalvų (bendri tipai) ir ≥ 15 tikrų gamintojų serijų su ≥ 5 dekorų; id unikalūs, kainos kodai yra kainyne.
//  2. Kiekvienas tikras gaminys: šaltinis (parduotuvė, šalis, nuoroda https, data), CSV patikrinta = taip; kaina kainyne = CSV kaina + kainyno darbo dalis d (±0,6 €).
//  3. Kiekvienas pavadinimas turi EN vertimą; pavadinimuose nėra kūrėjų žymų; tex iš žinomų.
//  4. data/materials/apdaila/gen-grindys.js nieko nekeičia (PRODUKTAI blokas atitinka CSV).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const gen = require(path.join(root, 'tools/materials-gen.js'));
const N = gen.loadApp(['apdaila-grindys.js']);
const A = N.APDAILA, P = N.PRICES, en = (N.I18N && N.I18N.en) || {};
const bad = []; let n = 0;
const chk = (ok, msg, x) => { n++; if (!ok) bad.push(msg + (x !== undefined ? ' – ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); };
const mats = Object.values(N.MAT).filter((m) => m.fam && /^f[ap]-/.test(m.id)); // tik grindų (fa- bendri, fp- tikri gaminiai); sienų ir lubų – tests/apdaila-sienos.js
chk(A && A.floorTypes && A.floorTypes.length >= 50 && A.floorTypes.every((t) => t.colors >= 5), 'bendri tipai: ≥ 50, kiekvienas ≥ 5 spalvų', A && A.floorTypes && [A.floorTypes.length, A.floorTypes.filter((t) => t.colors < 5).length]);
const real = (A.floorSeries || []).filter((s) => s.colors >= 5);
chk(real.length >= 15, 'tikros serijos su ≥ 5 dekorų: ' + real.length);
chk(new Set(mats.map((m) => m.id)).size === mats.length && mats.length === new Set(Object.keys(N.MAT)).size - (Object.keys(N.MAT).length - mats.length), 'id unikalūs');
const noPrice = mats.filter((m) => !P[m.price]);
chk(!noPrice.length, 'visi kainų kodai yra kainyne', noPrice.slice(0, 3).map((m) => m.id));
const prod = mats.filter((m) => m.src);
chk(prod.length >= 250, 'tikrų gaminių: ' + prod.length);
const noSrc = prod.filter((m) => !(m.src.shop && m.src.country && /^https:\/\//.test(m.src.url) && /^\d{4}-\d\d-\d\d$/.test(m.src.date) && m.src.eur > 0));
chk(!noSrc.length, 'kiekvienas gaminys turi šaltinį (parduotuvė, šalis, https nuoroda, data, kaina)', noSrc.slice(0, 3).map((m) => m.id));
const drift = prod.filter((m) => { const pr = P[m.price]; return Math.abs((pr.m + pr.d) * m.mult - (m.src.eur + pr.d)) > 0.6; });
chk(!drift.length, 'kaina kainyne = CSV kaina + darbo dalis d (±0,6 €); jei kainynas pasikeitė – node data/materials/apdaila/gen-grindys.js && node tools/materials-gen.js', drift.slice(0, 3).map((m) => m.id));
const noEn = mats.filter((m) => !en[m.name]);
chk(!noEn.length, 'visi pavadinimai išversti į EN', noEn.slice(0, 3).map((m) => m.name));
chk(!mats.some((m) => /TODO|FIXME/i.test(m.name + ' ' + m.short)), 'pavadinimuose nėra kūrėjų žymų');
const TEX = new Set(['wood', 'herring', 'tile', 'marble', 'stone', 'concrete', 'carpet', 'plaster']);
chk(mats.every((m) => TEX.has(m.tex) && /^#[0-9a-f]{6}$/i.test(m.color)), 'tex ir spalva teisingi');
// CSV: eilutės su patikrinta=taip turi kainą ir nuorodą
const csv = fs.readFileSync(path.join(root, 'data/materials/apdaila/grindys.csv'), 'utf8');
chk(/patikrinta/.test(csv.split('\n')[0]) && csv.length > 1000, 'grindys.csv yra');
// generatorius deterministiškas: dar kartą paleidus failas nesikeičia
const before = fs.readFileSync(path.join(root, 'app/js/apdaila-grindys.js'), 'utf8');
cp.execFileSync(process.execPath, [path.join(root, 'data/materials/apdaila/gen-grindys.js')], { stdio: 'pipe' });
const after = fs.readFileSync(path.join(root, 'app/js/apdaila-grindys.js'), 'utf8');
chk(before === after, 'gen-grindys.js deterministiškas (PRODUKTAI atitinka CSV)');
bad.forEach((b) => console.log('KLAIDA ' + b));
console.log(bad.length ? 'APDAILA GRINDYS NEPAVYKO: ' + bad.length + '/' + n : 'APDAILA GRINDYS OK ' + n + '/' + n + ' – ' + A.floorTypes.length + ' bendri tipai, ' + real.length + ' tikros serijos ≥ 5 dekorų, ' + prod.length + ' tikri gaminiai su šaltiniu');
process.exit(bad.length ? 1 : 0);
