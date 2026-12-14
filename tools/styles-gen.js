#!/usr/bin/env node
/* Interjero stiliaus paketai (STY-01): data/styles/*.json → app/js/style-data.js (N.STYLE_DATA).
   Paketo failuose – tik katalogo ID (KAT-…) ir kiekiai; kainos imamos programoje iš katalogo (app/js/kat-data.js).
   Peržiūrų miniatiūros (data/styles/previews/<id>-mini.jpg, programos renderis – tools/style-previews.js) įterpiamos kaip data URI,
   kad programa veiktų ir be serverio. Naudojimas: node tools/styles-gen.js  (tests/stiliaus-paketai.js tikrina, kad kopija sutampa). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/styles');
const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
const packs = {}, thumbs = {};
for (const id of idx.order) {
  packs[id] = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
  const mini = path.join(dir, 'previews', id + '-mini.jpg');
  if (fs.existsSync(mini)) thumbs[id] = 'data:image/jpeg;base64,' + fs.readFileSync(mini).toString('base64');
}
const data = { order: idx.order, source: idx.source, packs };
const js = `/* Sugeneruota iš data/styles/*.json (node tools/styles-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.STYLE_DATA = ${JSON.stringify(data)};
  N.STYLE_THUMBS = ${JSON.stringify(thumbs)};
})();
`;
const out = path.join(root, 'app/js/style-data.js');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  console.log(cur === js ? 'style-data.js atnaujintas' : 'style-data.js PASENĘS – paleiskite node tools/styles-gen.js');
  process.exit(cur === js ? 0 : 1);
}
fs.writeFileSync(out, js);
console.log('Įrašyta', path.relative(root, out), (js.length / 1024).toFixed(1) + ' KB,', Object.keys(packs).length, 'paketai,', Object.keys(thumbs).length, 'miniatiūros');
