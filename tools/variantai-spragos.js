#!/usr/bin/env node
/* VARIANTAI: ataskaita informatoriams – kiek kiekvienoje kategorijoje yra TIKRŲ produktų programoje ir kodėl kiti atmesti.
   node tools/variantai-spragos.js > docs/katalogas-spragos.md */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), D = path.join(R, 'data/katalogas');
const G = require('./variantai-gen.js');
const rodomi = G.tikri().stat;
const PRIEZ = { 'nera-gamintojo': 'nėra gamintojo', 'nera-matmenu': 'nėra matmenų', 'nera-kainos': 'nėra kainos €', 'nera-nuorodos': 'nėra nuorodos', 'nera-datos': 'nėra datos', 'data-neaiski': 'data neaiški', 'kaina-sena': 'kaina > 90 d.', nepatikrinta: 'nepatikrinta', 'dublikatas-pasalintas': 'dublikatas', 'neprasta-kaina': 'neįprasta kaina', 'nera-modelio': 'nėra modelio' };
const out = ['# Katalogo spragos (generuota: `node tools/variantai-spragos.js`)', '', 'Tikras = gamintojas + modelis + matmenys + kaina € + nuoroda + data ≤ 90 d. + patikrinta + ne dublikatas + ne kainos išskirtis. Programoje rodoma ≥ 10 tikrų kiekvienoje kategorijoje – tikslas.', '', '| Kategorija | Įrašų | Tikrų | Rodoma programoje (su 3D atitikmeniu) | Dažniausios atmetimo priežastys |', '|---|---|---|---|---|'];
Object.keys(rodomi).concat(['fasadai', 'tvoros', 'turekliai', 'stogai', 'langai'].filter((k) => !rodomi[k])).forEach((k) => {
  const f = path.join(D, k + '.json'), j = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).irasai : [], c = {};
  j.filter((r) => !r.tikras).forEach((r) => r.ispejimai.forEach((w) => { if (PRIEZ[w]) c[PRIEZ[w]] = (c[PRIEZ[w]] || 0) + 1; }));
  const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, b]) => a + ' ' + b).join('; ') || (j.length ? '–' : 'informatorių duomenų nėra');
  const st = rodomi[k] || { tikri: 0, rodomi: 0 };
  out.push('| ' + k + ' | ' + j.length + ' | ' + st.tikri + ' | **' + st.rodomi + '**' + (st.rodomi < 10 ? ' ⚠' : '') + ' | ' + top + ' |');
});
console.log(out.join('\n'));
