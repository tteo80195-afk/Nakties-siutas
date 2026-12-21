#!/usr/bin/env node
/* VARIANTAI: informatorių CSV → data/katalogas/<kategorija>.json (su validacija pagal data/katalogas/schema.json).
   Naudojimas:
     node tools/variantai-import.js --git origin/duomenys/informatoriai   (CSV skaitomi tiesiai iš šakos, į savo šaką nekopijuojami)
     node tools/variantai-import.js --src data/informatoriai              (vietinis katalogas)
     papildomai: --out data/katalogas  --now YYYY-MM-DD  --check (tik tikrinti, nerašyti)  --strict (klaida, jei schema nepraeina)
   Importas periodiškas: tas pats įvedimas duoda tuos pačius id (maiša iš kategorijos, gamintojo, pavadinimo, matmenų, parduotuvės). */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const L = require('./variantai-lib.js');
const { validate } = require('./json-schema-lite.js');
const R = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };

function skaityk() {
  const git = arg('git'), src = arg('src', 'data/informatoriai');
  const out = {};
  if (git) {
    const ls = cp.spawnSync('git', ['ls-tree', '--name-only', git, 'data/informatoriai/'], { cwd: R, encoding: 'utf8' });
    if (ls.status !== 0) { console.error('! nėra ' + git + ':data/informatoriai/'); return out; }
    ls.stdout.split('\n').filter((f) => /\.csv$/i.test(f)).forEach((f) => { const r = cp.spawnSync('git', ['show', git + ':' + f], { cwd: R, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status === 0) out[path.basename(f)] = r.stdout; });
  } else {
    const d = path.resolve(R, src);
    fs.readdirSync(d).filter((f) => /\.csv$/i.test(f)).forEach((f) => (out[f] = fs.readFileSync(path.join(d, f), 'utf8')));
  }
  return out;
}

if (require.main === module) {
  const now = arg('now', new Date().toISOString().slice(0, 10));
  const outDir = path.resolve(R, arg('out', 'data/katalogas'));
  const failai = skaityk();
  if (!Object.keys(failai).length) { console.error('Nerasta CSV failų.'); process.exit(2); }
  const { kategorijos, ataskaita } = L.importuok(failai, { now });
  const schema = JSON.parse(fs.readFileSync(path.join(R, 'data/katalogas/schema.json'), 'utf8'));
  let klaidos = 0;
  Object.keys(kategorijos).sort().forEach((k) => {
    const doc = { versija: 1, kategorija: k, sugeneruota: now, irasai: kategorijos[k] };
    const e = validate(schema, doc);
    if (e.length) { klaidos += e.length; console.error(k + ': ' + e.length + ' schemos klaidų, pvz. ' + e.slice(0, 3).join(' | ')); }
    if (!arg('check')) fs.writeFileSync(path.join(outDir, k + '.json'), L.serializuok(doc));
  });
  ataskaita.schemosKlaidos = klaidos;
  if (!arg('check')) { fs.writeFileSync(path.join(outDir, 'import-ataskaita.json'), JSON.stringify(ataskaita, null, 1) + '\n'); L.rasykIndeksa(outDir); }
  const k = ataskaita.kategorijos;
  console.log('Importas ' + now + ': ' + Object.keys(k).map((x) => x + ' ' + k[x].irasai + (k[x].sena ? ' (senų ' + k[x].sena + ')' : '')).join(', '));
  console.log('Ne prekių CSV (praleisti): ' + ((ataskaita.praleistiFailai || []).join(', ') || '–'));
  if (ataskaita.nezinomiTipai) console.log('! Nežinomi šablono tipai (įrašyti, bet patikrinkite žodyną docs/KATALOGAS-FORMATAS.md): ' + ataskaita.nezinomiTipai.join(' | '));
  console.log('Dublikatų pašalinta ' + ataskaita.dublikatai + ', praleista ' + JSON.stringify(ataskaita.praleista) + ', schemos klaidų ' + klaidos);
  if (klaidos && arg('strict')) process.exit(1);
}
