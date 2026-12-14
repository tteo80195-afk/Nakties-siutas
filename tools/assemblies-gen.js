#!/usr/bin/env node
/* V2-E3: sluoksnių rinkinių biblioteka data/assemblies/*.json → app/js/core/assemblies-data.js (N.Core.ASSEMBLIES).
   Programa veikia ir be serverio (failai atidaromi tiesiogiai, artefaktas), todėl JSON įterpiamas į JS.
   Naudojimas: node tools/assemblies-gen.js   (tests/v2-schema.js tikrina, kad abi kopijos sutampa) */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/assemblies');
const out = path.join(root, 'app/js/core/assemblies-data.js');
const all = {};
fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
  const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (a.id + '.json' !== f) throw new Error(f + ': id „' + a.id + '“ nesutampa su failo vardu');
  all[a.id] = a;
});
const js = `/* Sugeneruota iš data/assemblies/*.json (node tools/assemblies-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.Core = N.Core || {};
  N.Core.ASSEMBLIES = ${JSON.stringify(all, null, 1).replace(/\n/g, '\n  ')};
})();
`;
fs.writeFileSync(out, js);
console.log('Įrašyta', path.relative(root, out), Object.keys(all).length + ' rinkiniai', (js.length / 1024).toFixed(1) + ' KB');
