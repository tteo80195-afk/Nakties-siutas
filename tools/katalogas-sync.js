#!/usr/bin/env node
/* P: VARIANTAI katalogo duomenys programai → app/data/katalogas/ (artefaktas aptarnauja tik app/).
   Programai rašomi TIK procedūriniai variantai, sugeneruoti tools/variantai-gen.js (kainynas + data/materials, be parduotuvių
   aprašymų ir nuorodų); informatorių produktų failai (data/katalogas/<kategorija>.json) į programą kol kas nekeliami – juose trečiųjų
   šalių nuorodos ir aprašymai, prieš viešinant juos turi peržiūrėti koordinatorius.
   Paleidimas: node tools/katalogas-sync.js [--check]  (--check: nieko nerašo, išeina 1, jei kopija pasenusi) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DST = path.join(ROOT, 'app', 'data', 'katalogas');
const check = process.argv.includes('--check');
const out = require('./variantai-gen.js').sukurk(); // { kategorija: JSON tekstas }
const files = {};
const failai = Object.keys(out).sort().map((k) => { const f = k + '-variantai.json'; files[f] = out[k]; return { failas: f, kategorija: k, tipas: 'variantai', irasai: JSON.parse(out[k]).irasai.length }; });
files['indeksas.json'] = JSON.stringify({ versija: 1, pastaba: 'Programos kopija: tik procedūriniai variantai (tools/katalogas-sync.js)', failai }, null, 1) + '\n';
let stale = 0;
if (!check) fs.mkdirSync(DST, { recursive: true });
for (const f of Object.keys(files)) {
  const dp = path.join(DST, f), b = fs.existsSync(dp) ? fs.readFileSync(dp, 'utf8') : null;
  if (b === files[f]) continue;
  stale++;
  if (!check) fs.writeFileSync(dp, files[f]);
}
if (fs.existsSync(DST)) for (const f of fs.readdirSync(DST)) if (!files[f]) { stale++; if (!check) fs.unlinkSync(path.join(DST, f)); }
console.log((check ? 'pasenę: ' : 'atnaujinta: ') + stale + ' / ' + Object.keys(files).length + ' (' + failai.map((x) => x.kategorija + ' ' + x.irasai).join(', ') + ')');
process.exit(check && stale ? 1 : 0);
