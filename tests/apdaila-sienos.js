// APDAILA: sienų ir lubų gaminiai (app/js/apdaila-sienos.js ← data/materials/apdaila/sienos.csv, lubos.csv) – BE naršyklės.
//  1. ≥ 100 gaminių; kiekvienas turi šaltinį (hostas, https nuoroda, data, kaina > 0), unikalų id, EN vertimą, žinomą tex ir kainų kodą.
//  2. Kaina kainyne = CSV €/m² + kainyno darbo dalis d (±0,6 €). 3. Generatorius deterministiškas (failas nesikeičia).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const N = require(path.join(root, 'tools/materials-gen.js')).loadApp(['apdaila-sienos.js']);
const P = N.PRICES, en = (N.I18N && N.I18N.en) || {};
const bad = []; let n = 0;
const chk = (ok, msg, x) => { n++; if (!ok) bad.push(msg + (x !== undefined ? ' – ' + JSON.stringify(x) : '')); };
const L = Object.values(N.MAT).filter((m) => m.src && m.fam && /^sp-/.test(m.id));
chk(L.length >= 100, 'gaminių ≥ 100: ' + L.length);
chk(new Set(L.map((m) => m.id)).size === L.length, 'id unikalūs');
chk(L.every((m) => m.src.shop && /^https:\/\//.test(m.src.url) && /^\d{4}-\d\d-\d\d$/.test(m.src.date) && m.src.eur > 0), 'kiekvienas gaminys turi šaltinį', L.filter((m) => !(m.src.shop && /^https:\/\//.test(m.src.url))).slice(0, 2).map((m) => m.id));
chk(L.every((m) => P[m.price]), 'kainų kodai yra kainyne');
const drift = L.filter((m) => { const pr = P[m.price]; return Math.abs((pr.m + pr.d) * m.mult - (m.src.eur + pr.d)) > 0.6; });
chk(!drift.length, 'kaina = CSV kaina + d (±0,6 €)', drift.slice(0, 2).map((m) => m.id));
chk(L.every((m) => en[m.name]), 'EN vertimai');
chk(L.every((m) => ['plaster', 'tile'].includes(m.tex) && /^#[0-9a-f]{6}$/i.test(m.color) && ['wall', 'tile', 'ceil'].includes(m.group)), 'tex, spalva, grupė');
const C = Object.values(N.MAT).filter((m) => /^lb-/.test(m.id));
chk(C.length >= 4 && C.every((m) => m.src && /^https:\/\//.test(m.src.url) && m.src.eur > 0 && P[m.price] && en[m.name]), 'lubų priedai (niša / šešėlinė siūlė / LED): ' + C.length + ', šaltinis, EN');
const cd = C.filter((m) => Math.abs((P[m.price].m + P[m.price].d) * m.mult - ((P[m.price].m + P[m.price].d) + m.src.eur)) > 0.2);
chk(!cd.length, 'lubų priedų kaina = bazė + priedas €/m²', cd.map((m) => m.id));
const A = N.APDAILA || {};
chk((A.trims || []).length >= 8 && A.trims.every((t) => t.eurM > 0 && /^https:\/\//.test(t.u) && ['cornice', 'skirting'].includes(t.kind)), 'karnizai / grindjuostės: ≥ 8, €/m, šaltinis');
chk(A.trimLabour && A.trimLabour.skirting && A.trimLabour.skirting.eurM === 7 && A.trimCost(A.trims[0].id, 10) > 0, 'grindjuosčių montavimas 7 €/m; trimCost');
const a = fs.readFileSync(path.join(root, 'app/js/apdaila-sienos.js'), 'utf8');
cp.execFileSync(process.execPath, [path.join(root, 'data/materials/apdaila/gen-sienos-lubos.js')], { stdio: 'pipe' });
chk(a === fs.readFileSync(path.join(root, 'app/js/apdaila-sienos.js'), 'utf8'), 'generatorius deterministiškas');
bad.forEach((b) => console.log('KLAIDA ' + b));
console.log(bad.length ? 'APDAILA SIENOS NEPAVYKO: ' + bad.length + '/' + n : 'APDAILA SIENOS OK ' + n + '/' + n + ' – ' + L.length + ' sienų ir lubų gaminių su šaltiniu');
process.exit(bad.length ? 1 : 0);
