// APDAILA: langų rėmų variantai ir durų gaminiai (apdaila-langai.js, apdaila-durys.js ← data/materials/apdaila/langai.csv, durys.csv) – BE naršyklės.
//  1. ≥ 15 rėmų variantų (PVC profiliai, medis–aliuminis pagal rūšį) su šaltiniu; daugiklis 0,5–2,5; kaina = N.Core.openingCost(rėmas) = bazinis rėmas × daugiklis (±0,01 €).
//  2. ≥ 100 durų gaminių su šaltiniu; kaina = CSV kaina + d; EN vertimai; durys įtraukiamos į N.Core.openingCost.
//  3. ≥ 200 patikrintų langų kainų taškų; generatoriai deterministiški.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const N = require(path.join(root, 'tools/materials-gen.js')).loadApp(['core/openings.js', 'apdaila-durys.js', 'apdaila-langai.js']);
const P = N.PRICES, A = N.APDAILA || {}, en = (N.I18N && N.I18N.en) || {};
const bad = []; let n = 0;
const chk = (ok, msg, x) => { n++; if (!ok) bad.push(msg + (x !== undefined ? ' – ' + JSON.stringify(x) : '')); };
const fk = A.windowFrames || [];
chk(fk.length >= 15, 'rėmų variantų ≥ 15: ' + fk.length);
chk(fk.every((k) => N.WIN_FRAMES[k].src && /^https:\/\//.test(N.WIN_FRAMES[k].src.url) && N.WIN_FRAMES[k].mult > 0.5 && N.WIN_FRAMES[k].mult < 2.5 && P[N.WIN_FRAMES[k].price]), 'variantai: šaltinis, daugiklis 0,5–2,5, kainų kodas');
const w = { kind: 'window', w: 120, h: 140, sill: 90, style: 'double', frame: 'pvc' };
const base = N.Core.openingCost(w), bad2 = [];
for (const k of fk) {
  const f = N.WIN_FRAMES[k], c = N.Core.openingCost(Object.assign({}, w, { frame: k }));
  const baseCode = f.price === 'LAN-01' ? 'pvc' : 'woodal';
  const c0 = N.Core.openingCost(Object.assign({}, w, { frame: baseCode })), pr = P[f.price], inst = c0 - (pr.m + pr.d) * 1.68 * N.Core.PriceBook.market.price; // LAN-06 montavimas ir palangė nesikeičia
  if (Math.abs(c - (inst + (pr.m + pr.d) * 1.68 * N.Core.PriceBook.market.price * f.mult)) > 0.02) bad2.push([k, c, inst + (pr.m + pr.d) * 1.68 * N.Core.PriceBook.market.price * f.mult]);
}
chk(!bad2.length, 'kaina = bazinis rėmas × daugiklis (montavimas nesikeičia)', bad2.slice(0, 2));
chk(N.Core.winU(Object.assign({}, w, { frame: fk[0] })) > 0, 'Uw apskaičiuojamas variantui');
chk(base === N.Core.openingCost(w), 'bazinis rėmas nepasikeitė');
const dk = A.doorProducts || [];
chk(dk.length >= 100, 'durų gaminių ≥ 100: ' + dk.length);
chk(dk.every((k) => { const d = N.DOOR_TYPES[k]; return d.src && /^https:\/\//.test(d.src.url) && d.src.eur > 0 && P[d.price] && en[d.name]; }), 'durys: šaltinis, kainų kodas, EN');
const drift = dk.filter((k) => { const d = N.DOOR_TYPES[k], pr = P[d.price]; return Math.abs((pr.m + pr.d) * d.mult - (d.src.eur + pr.d)) > 0.6; });
chk(!drift.length, 'durų kaina = CSV kaina + d (±0,6 €)', drift.slice(0, 2));
const k0 = dk[0], dc = N.Core.openingCost({ kind: 'door', type: k0, w: 80, h: 210, handle: 'lever' });
chk(dc > 0, 'durys įtraukiamos į openingCost: ' + Math.round(dc) + ' €');
chk((A.windowRef || []).length >= 200, 'langų kainų taškų ≥ 200: ' + (A.windowRef || []).length);
for (const g of ['gen-langai.js', 'gen-durys.js']) {
  const f = g === 'gen-langai.js' ? 'app/js/apdaila-langai.js' : 'app/js/apdaila-durys.js', before = fs.readFileSync(path.join(root, f), 'utf8');
  cp.execFileSync(process.execPath, [path.join(root, 'data/materials/apdaila', g)], { stdio: 'pipe' });
  chk(before === fs.readFileSync(path.join(root, f), 'utf8'), g + ' deterministiškas');
}
bad.forEach((b) => console.log('KLAIDA ' + b));
console.log(bad.length ? 'APDAILA LANGAI-DURYS NEPAVYKO: ' + bad.length + '/' + n : 'APDAILA LANGAI-DURYS OK ' + n + '/' + n + ' – ' + fk.length + ' rėmų variantai, ' + dk.length + ' durų gaminiai, ' + A.windowRef.length + ' langų kainų taškai');
process.exit(bad.length ? 1 : 0);
