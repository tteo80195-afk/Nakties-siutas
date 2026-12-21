#!/usr/bin/env node
/* VARIANTAI: data/katalogas/*.json → app/js/variantai-data/<kategorija>.js (tingiai įkeliami skriptai: N.VariantaiData[kat] = { produktai, variantai }).
   Programa kraunasi be serverio duomenų katalogo (index.html gali būti atidarytas ir kaip failas), todėl naudojami <script>, ne fetch.
   node tools/variantai-bundle.js [--check]   (--check: kodas 1, jei sugeneruoti failai nesutampa su data/katalogas) */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), D = path.join(R, 'data/katalogas'), O = path.join(R, 'app/js/variantai-data');
const SKIP = ['schema.json', 'indeksas.json', 'import-ataskaita.json'];
function sukurk() {
  const kat = {};
  fs.readdirSync(D).filter((f) => f.endsWith('.json') && !SKIP.includes(f)).sort().forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
    (kat[j.kategorija] = kat[j.kategorija] || { produktai: [], variantai: [] })[/-variantai\.json$/.test(f) ? 'variantai' : 'produktai'] = j.irasai;
  });
  const out = {};
  Object.keys(kat).sort().forEach((k) => {
    out[k + '.js'] = '/* GENERUOTA: node tools/variantai-bundle.js (data/katalogas/' + k + '*.json) – neredaguoti */\n(window.N = window.N || {}).VariantaiData = Object.assign((window.N.VariantaiData || {}), { ' + JSON.stringify(k) + ': ' + JSON.stringify(kat[k]) + ' });\n';
  });
  return out;
}
module.exports = { sukurk };
if (require.main === module) {
  const out = sukurk(), check = process.argv.includes('--check');
  fs.mkdirSync(O, { recursive: true });
  let bad = 0;
  Object.keys(out).forEach((f) => { const p = path.join(O, f); if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== out[f]) { bad++; console.error('pasenęs: app/js/variantai-data/' + f); } } else fs.writeFileSync(p, out[f]); });
  if (check) fs.readdirSync(O).filter((f) => !out[f]).forEach((f) => { bad++; console.error('perteklinis: ' + f); });
  console.log((check ? 'tikrinta' : 'sugeneruota') + ': ' + Object.keys(out).length + ' failų, ' + (Object.values(out).reduce((a, b) => a + b.length, 0) / 1e6).toFixed(1) + ' MB' + (bad ? ', nesutampa ' + bad : ''));
  process.exit(bad ? 1 : 0);
}
