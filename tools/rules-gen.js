#!/usr/bin/env node
/* Modulis A (agentas MA): taisyklių duomenys data/rules/interior/*.json → app/js/core/rules-data.js (N.RULES_DATA.interior).
   Taisyklė – JSON (ARCHITEKTURA-v2 c dalis): {id, level: block|warn|auto, scope, title, text, params, when?, each?, assert, msg, fix, assumption, source}.
   Patikra: unikalūs id, lygis, kiekviena warn / block / auto taisyklė turi fix.action. Naudojimas: node tools/rules-gen.js [--check] */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/rules/interior');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const rules = [];
const errs = [];
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  (j.rules || []).forEach((r) => {
    r.file = 'data/rules/interior/' + f;
    if (!/^R-[A-Z]+-[A-Z0-9-]+$/.test(r.id)) errs.push(f + ': blogas id ' + r.id);
    if (!['block', 'warn', 'auto'].includes(r.level)) errs.push(r.id + ': lygis ' + r.level);
    if (!r.assert) errs.push(r.id + ': nėra assert');
    if (!r.fix || !r.fix.action) errs.push(r.id + ': nėra fix.action');
    if (rules.some((x) => x.id === r.id)) errs.push(r.id + ': kartojasi');
    rules.push(r);
  });
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
const js = `/* Sugeneruota iš data/rules/interior/*.json (node tools/rules-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.RULES_DATA = N.RULES_DATA || {};
  N.RULES_DATA.interior = ${JSON.stringify(rules, null, 1)};
})();
`;
const out = path.join(root, 'app/js/core/rules-data.js');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  console.log(cur === js ? `rules-data.js atnaujintas (${rules.length} taisyklių)` : 'rules-data.js PASENĘS – paleiskite node tools/rules-gen.js');
  process.exit(cur === js ? 0 : 1);
}
fs.writeFileSync(out, js);
console.log(`app/js/core/rules-data.js: ${rules.length} taisyklių iš ${files.length} failų`);
