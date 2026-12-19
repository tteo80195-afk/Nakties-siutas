#!/usr/bin/env node
/* Išorės gaminių duomenys (X / Išorė): data/isore/*.json → app/js/isore-data.js (N.ISORE_DATA).
   Raktas = failo pavadinimas be plėtinio, kabliataškiai → camelCase (stogai-formos → stogaiFormos). Failai, prasidedantys „_“, praleidžiami.
   Naudojimas: node tools/isore-gen.js   (--check – tik patikrina, ar app/js/isore-data.js sutampa su JSON). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/isore');
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const data = {};
fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort().forEach((f) => {
  data[camel(f.replace(/\.json$/, ''))] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
});
const js = `/* Sugeneruota iš data/isore/*.json (node tools/isore-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.ISORE_DATA = ${JSON.stringify(data)};
})();
`;
const out = path.join(root, 'app/js/isore-data.js');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  console.log(cur === js ? 'isore-data.js atnaujintas' : 'isore-data.js PASENĘS – paleiskite node tools/isore-gen.js');
  process.exit(cur === js ? 0 : 1);
}
fs.writeFileSync(out, js);
console.log('isore-data.js: ' + Object.keys(data).join(', ') + ' (' + js.length + ' B)');
