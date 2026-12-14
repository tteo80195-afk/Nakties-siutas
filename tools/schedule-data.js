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
