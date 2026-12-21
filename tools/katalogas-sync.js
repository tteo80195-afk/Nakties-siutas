#!/usr/bin/env node
/* P: VARIANTAI katalogo duomenys programai – data/katalogas/*.json (VARIANTAI) → app/data/katalogas/ (artefaktas aptarnauja tik app/).
   Kopijuojami tik programai reikalingi failai: indeksas.json ir jame išvardyti. Paleidimas: node tools/katalogas-sync.js [--check]
   --check: nieko nerašo, išeina 1, jei kopija pasenusi (tests/check.sh). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'data', 'katalogas'), DST = path.join(ROOT, 'app', 'data', 'katalogas');
const check = process.argv.includes('--check');
const idx = JSON.parse(fs.readFileSync(path.join(SRC, 'indeksas.json'), 'utf8'));
const files = ['indeksas.json'].concat((idx.failai || []).map((x) => x.failas));
let stale = 0;
if (!check) fs.mkdirSync(DST, { recursive: true });
for (const f of files) {
  const a = fs.readFileSync(path.join(SRC, f)), dp = path.join(DST, f);
  const b = fs.existsSync(dp) ? fs.readFileSync(dp) : null;
  if (b && a.equals(b)) continue;
  stale++;
  if (!check) fs.writeFileSync(dp, a);
}
if (fs.existsSync(DST)) for (const f of fs.readdirSync(DST)) if (!files.includes(f)) { stale++; if (!check) fs.unlinkSync(path.join(DST, f)); }
console.log((check ? 'pasenę: ' : 'atnaujinta: ') + stale + ' / ' + files.length);
process.exit(check && stale ? 1 : 0);
