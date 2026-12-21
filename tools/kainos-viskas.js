#!/usr/bin/env node
/* K: data/informatoriai/viskas-namuose.js → viskas-namuose-kainos.csv + blokas app/js/prices.js (VISKAS-BEGIN … VISKAS-END). Naudojimas: node tools/kainos-viskas.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const T = require(path.join(root, 'data/informatoriai/viskas-namuose.js'));
const LV = { E: 'Ekonomiškai', O: 'Optimaliai', P: 'Premium' };
const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
const csv = ['kodas,pavadinimas,vienetas,lygis,kas_parenkama,medziaga_su_pvm,darbas_su_pvm,viso_su_pvm,saltinis,nuoroda,data,patikrinta'];
const rows = [];
T.items.forEach((it) => ['E', 'O', 'P'].forEach((k) => {
  const [what, [m, d]] = it.lv[k], code = it.c + '-' + k;
  csv.push([code, it.n, it.u, LV[k], what, m, d, m + d, it.s, it.url, T.date, 'prielaida'].map(q).join(','));
  rows.push(`    { id: '${code}', m: ${m}, d: ${d}, h: ${it.h}, u: '${it.u}', name: ${JSON.stringify(it.n + ' – ' + LV[k].toLowerCase() + ': ' + what)}, est: true, date: '${T.date}', source: ${JSON.stringify(it.s + ' (paieška ' + T.date + '; kainos su PVM, ' + LV[k] + ' pakopa – prielaida, tikslinama)')} },`);
}));
fs.writeFileSync(path.join(root, 'data/informatoriai/viskas-namuose-kainos.csv'), csv.join('\n') + '\n');
const f = path.join(root, 'app/js/prices.js');
let s = fs.readFileSync(f, 'utf8');
const block = '    // VISKAS-BEGIN (generuota: node tools/kainos-viskas.js iš data/informatoriai/viskas-namuose.js – ranka neredaguoti)\n' + rows.join('\n') + '\n    // VISKAS-END';
if (/\/\/ VISKAS-BEGIN/.test(s)) s = s.replace(/    \/\/ VISKAS-BEGIN[\s\S]*?\/\/ VISKAS-END/, () => block);
else s = s.replace(/(\n  \] \};\n  N\.applyPriceRev)/, (m, a) => '\n' + block + a);
s = s.replace("date: N.PRICE_REV.date, revK: true", "date: r.date || N.PRICE_REV.date, revK: true");
fs.writeFileSync(f, s);
console.log('eilučių:', rows.length);
