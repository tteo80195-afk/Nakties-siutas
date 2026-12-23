#!/usr/bin/env node
/* Statybų simuliacijos duomenys: data/schedule/lt-vienbutis.json → app/js/schedule-data.js (N.SCHEDULE_DATA).
   Programa veikia ir be serverio (failai atidaromi tiesiogiai, artefaktas), todėl JSON įterpiamas į JS.
   Naudojimas: node tools/schedule-data.js   (tests/simuliacija.js tikrina, kad abi kopijos sutampa) */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'data/schedule/lt-vienbutis.json');
const out = path.join(root, 'app/js/schedule-data.js');
const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const js = `/* Sugeneruota iš data/schedule/lt-vienbutis.json (node tools/schedule-data.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.SCHEDULE_DATA = ${JSON.stringify(data, null, 1)};
})();
`;
fs.writeFileSync(out, js);
console.log('Įrašyta', path.relative(root, out), (js.length / 1024).toFixed(1) + ' KB');

// GRK-04, GRK-11, GRK-12 duomenys: eiliškumo taisyklės, kliento pasirinkimai, užsakymai → app/js/grk-data.js
const GRK = [
  ['N.SEQUENCE_RULES', 'data/rules/sequence/lt-eiliskumas.json'],
  ['N.SELECTIONS_DATA', 'data/selections/lt-pasirinkimai.json'],
  ['N.ORDERS_DATA', 'data/orders/lt-uzsakymai.json'],
  ['N.TCO_DATA', 'data/orders/tco.json'], // namo kaina per 30 metų (K, 2026-12-21)
  ['N.PAY_TERMS', 'data/orders/mokejimai.json'], // mokėjimų grafiko tipinė praktika (K, 2026-12-21)
];
const out2 = path.join(root, 'app/js/grk-data.js');
const js2 = `/* Sugeneruota iš ${GRK.map((g) => g[1]).join(', ')} (node tools/schedule-data.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
${GRK.map(([k, f]) => `  ${k} = ${JSON.stringify(JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), null, 1).replace(/\n/g, '\n  ')};`).join('\n')}
})();
`;
fs.writeFileSync(out2, js2);
console.log('Įrašyta', path.relative(root, out2), (js2.length / 1024).toFixed(1) + ' KB');
