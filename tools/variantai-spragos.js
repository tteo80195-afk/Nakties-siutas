#!/usr/bin/env node
/* VARIANTAI: ataskaita informatoriams – kiek kiekvienoje kategorijoje yra TIKRŲ produktų programoje ir kodėl kiti atmesti.
   node tools/variantai-spragos.js > docs/katalogas-spragos.md */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), D = path.join(R, 'data/katalogas');
const G = require('./variantai-gen.js'), L = require('./variantai-lib.js');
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
out.push('', '## Kur „matmenų“ nereikalaujama', '', 'Šioms kategorijoms „nėra matmenų“ netrukdo būti tikru gaminiu (3D atitikmuo nuo matmenų nepriklauso): **' + L.MATMENYS_NEBUTINI.join(', ') + '** (sąrašas – `MATMENYS_NEBUTINI`, `tools/variantai-lib.js`). Visoms kitoms kategorijoms reikalaujama: gamintojas, modelis, matmenys, kaina €, nuoroda, data ≤ 90 d., patikrinta „taip“.', '', '## Tipiniai variantai (ne konkretūs gaminiai)', '', 'Kategorijose, kur tikrų gaminių < 10 (stogai, fasadai, tvoros, turėklai, langai, laiptai), programoje rodomi tipiniai variantai su ženkleliu „Tipinis variantas“: 3D ir kaina – pagal programos modelį ir kainyną. Skirtingų 3D rezultatų: žr. `tests/variantai-programoje.js` lentelę; tvorų – tik ' + new Set(G.visi.filter((r) => r.taikymas && r.taikymas.objektas === 'tvora').map((r) => r.taikymas.laukai.fence)).size + ' (programos modelyje tiek tvorų rūšių – `N.FENCES`; daugiau rūšių reikia X / Aplinkos srityje, katalogas jas pasiims automatiškai).');
/* ---------- 3D įvairovė pagal kategoriją ir tipą (tai, ką mato vartotojas programoje, įskaitant FABLE) ---------- */
(function ivairove() {
  const AD = path.join(R, 'app/data/katalogas'), by = {};
  fs.readdirSync(AD).filter((f) => f.endsWith('.json') && !/indeksas|schema|saltinis/.test(f)).forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(AD, f), 'utf8')); if (!j.irasai || !j.kategorija) return;
    (by[j.kategorija] = by[j.kategorija] || []).push(...j.irasai);
  });
  const key = (r) => JSON.stringify(r.taikymas.laukai);
  out.push('', '## 3D įvairovė programoje (skirtingi 3D rezultatai, įskaitant FABLE)', '', 'Skirtingas 3D rezultatas = skirtingi `taikymas.laukai` (medžiaga, forma, tipas, spalva). ⚠ – kategorijoje arba tipe < 10. Tikrų – informatorių gaminių su 3D atitikmeniu.', '',
    '| Kategorija | Rodoma | Skirtingų 3D | Tikrų | Tipai, kuriuose < 10 skirtingų 3D |', '|---|---|---|---|---|');
  Object.keys(by).sort().forEach((k) => {
    const a = by[k].filter((r) => r.taikymas), d = new Set(a.map(key)), tip = {};
    a.forEach((r) => { const t = r.tipas || '–'; (tip[t] = tip[t] || new Set()).add(key(r)); });
    const maz = Object.keys(tip).filter((t) => tip[t].size < 10).sort().map((t) => t + ' (' + tip[t].size + ')');
    const real = by[k].filter((r) => r.saltinis && r.saltinis.tipas === 'informatorius').length;
    out.push('| ' + k + ' | ' + a.length + ' | **' + d.size + '**' + (d.size < 10 ? ' ⚠' : '') + ' | ' + real + ' | ' + (maz.length ? maz.slice(0, 8).join('; ') + (maz.length > 8 ? '; … (+' + (maz.length - 8) + ')' : '') : '–') + ' |');
  });
  /* kategorijos, kurių informatorių įrašai programoje nerodomi (visi „patikrinta: ne“ / be atitikmens) */
  out.push('', '## Informatorių kategorijos, kurių programoje nėra arba visi įrašai nepatikrinti', '', '| Kategorija | Įrašų | Tikrų | „patikrinta: ne“ | Pagrindinė priežastis |', '|---|---|---|---|---|');
  fs.readdirSync(D).filter((f) => f.endsWith('.json') && !/variantai|schema|indeksas|ataskaita|papildomos/.test(f)).sort().forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')), k = j.kategorija, a = j.irasai || [], real = a.filter((r) => r.tikras).length, ne = a.filter((r) => r.ispejimai.includes('nepatikrinta')).length;
    const shown = (by[k] || []).filter((r) => r.saltinis && r.saltinis.tipas === 'informatorius').length;
    if (shown >= 10 && ne < a.length) return;
    const c = {}; a.filter((r) => !r.tikras).forEach((r) => r.ispejimai.forEach((w) => { if (PRIEZ[w]) c[PRIEZ[w]] = (c[PRIEZ[w]] || 0) + 1; }));
    out.push('| ' + k + ' | ' + a.length + ' | ' + real + ' (programoje ' + shown + ') | ' + ne + (ne === a.length && a.length ? ' – **visi**' : '') + ' | ' + (Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([x, y]) => x + ' ' + y).join('; ') || '–') + ' |');
  });
})();
out.push('', '## Ko trūksta ir kur įrašyti', '', 'Stogai, fasadai ir laiptai (+ turėklai): informatoriai užpildo šabloną `data/katalogas/sablonai/stogai-fasadai-laiptai.csv` (stulpeliai, žodynas ir taisyklės – `docs/KATALOGAS-FORMATAS.md`, skyrius „Šablonas stogams, fasadams, laiptams“). Reikia ≥ 10 pilnų eilučių kiekvienoje kategorijoje, įvairių tipų (stogai – betoninės / keraminės / bituminės / plieninės čerpės, falcuota ir profiliuota skarda, skalūnas; fasadai – tinkas, klinkeris, dailylentė, fibrocementas, kasetės, akmuo; laiptai – sraigtiniai, tiesūs, L, U, plaukiojantys). Pasenę (> 90 d.) įrašai pažymimi „patikrinta: pasenę“ ir nerodomi kaip tikri.');
console.log(out.join('\n'));
