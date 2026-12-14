#!/usr/bin/env node
/* Baldų ir medžiagų katalogo papildymas: data/catalog/kat-papildymas.json → app/js/kat-data-extra.js (window.KAT_DATA_EXTRA).
   Eilutės (lapai „Produktų šeimos“ ir „Apdaila“) papildo kat-data.js (lapas „Katalogas“); kat-import.js jas sujungia.
   Programa veikia ir be serverio, todėl JSON įterpiamas į JS. Naudojimas: node tools/kat-extra-gen.js
   (tests/katalogas-papildymas.js tikrina, kad abi kopijos sutampa). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'data/catalog/kat-papildymas.json');
const out = path.join(root, 'app/js/kat-data-extra.js');
const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const js = `/* Sugeneruota iš data/catalog/kat-papildymas.json (node tools/kat-extra-gen.js) – rankomis neredaguoti. */
window.KAT_DATA_EXTRA = ${JSON.stringify(data, null, 1)};
`;
fs.writeFileSync(out, js);
console.log('Įrašyta', path.relative(root, out), data.rows.length + ' eil.', (js.length / 1024).toFixed(1) + ' KB');
