#!/usr/bin/env node
/* VARIANTAI: bet kokio katalogo failo patikra (FABLE ir kitų sričių įrašams): schema (data/katalogas/schema.json) + taisyklės.
   node tools/variantai-validate.js [failai…]      (numatyta: app/data/katalogas/fable-*.json, išskyrus fable-indeksas.json)
   Taisyklės: id unikalūs ir atitinka kategorijos kodą; rinkos kaina > 0 su vienetu; nuoroda http(s); data YYYY-MM-DD; „tikras“ įrašas turi gamintoją, modelį,
   matmenis, kainą, nuorodą ir datą ≤ 90 d. (tas pats skaičiavimas kaip importe – `tikras` neturi neatitikti); programoje rodomi tik `tikras` + `taikymas`. */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./variantai-lib.js');
const { validate } = require('./json-schema-lite.js');
const R = path.join(__dirname, '..');
function patikra(failai, now) {
  const schema = JSON.parse(fs.readFileSync(path.join(R, 'data/katalogas/schema.json'), 'utf8'));
  const klaidos = [], ids = new Set(); let n = 0;
  failai.forEach((f) => {
    let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { klaidos.push(f + ': ne JSON – ' + e.message); return; }
    validate(schema, j).slice(0, 8).forEach((e) => klaidos.push(path.basename(f) + ': ' + e));
    (j.irasai || []).forEach((r, i) => {
      n++;
      const w = path.basename(f) + '#' + i + (r && r.id ? ' ' + r.id : '');
      if (!r || !r.id) return;
      if (ids.has(r.id)) klaidos.push(w + ': pasikartoja id');
      ids.add(r.id);
      if (r.kategorija !== j.kategorija) klaidos.push(w + ': kategorija ≠ failo kategorija');
      if (r.kaina && r.kaina.tipas === 'rinka' && !(r.kaina.eur > 0 && r.kaina.vienetas)) klaidos.push(w + ': rinkos kaina turi būti > 0 su vienetu');
      if (r.saltinis && r.saltinis.nuoroda && !/^https?:\/\//.test(r.saltinis.nuoroda)) klaidos.push(w + ': nuoroda ne http(s)');
      if (r.tikras) {
        const sen = !r.saltinis.data || L.daysBetween(r.saltinis.data, now) > L.STALE_DAYS;
        if (!r.gamintojas || !(r.serija || (r.pavadinimas || '').length >= 8) || !(r.matmenys && r.matmenys.mm) || !(r.kaina.eur > 0) || !r.saltinis.nuoroda || sen) klaidos.push(w + ': „tikras“ be gamintojo / modelio / matmenų / kainos / nuorodos arba kaina senesnė nei 90 d.');
        if (!r.taikymas) klaidos.push(w + ': „tikras“ be taikymas (3D atitikmens) – programoje nebus rodomas');
      }
    });
  });
  return { klaidos, irasai: n };
}
module.exports = { patikra };
if (require.main === module) {
  const dir = path.join(R, 'app/data/katalogas');
  let failai = process.argv.slice(2);
  if (!failai.length) failai = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^fable-.*\.json$/.test(f) && !['fable-indeksas.json', 'fable-saltinis.json'].includes(f)).map((f) => path.join(dir, f)) : [];
  const r = patikra(failai, new Date().toISOString().slice(0, 10));
  r.klaidos.forEach((k) => console.log('KLAIDA: ' + k));
  console.log(r.klaidos.length ? 'Patikra: ' + r.klaidos.length + ' klaidų (' + failai.length + ' failų)' : 'Patikra OK: ' + failai.length + ' failų, ' + r.irasai + ' įrašų');
  process.exit(r.klaidos.length ? 1 : 0);
}
