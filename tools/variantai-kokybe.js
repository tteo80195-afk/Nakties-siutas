#!/usr/bin/env node
/* VARIANTAI: katalogo duomenų kokybės ataskaita (dublikatai, įtartinos kainos, trūkstami matmenys, šviežumas) → docs/katalogo-kokybe.md.
   node tools/variantai-kokybe.js            (rašo docs/katalogo-kokybe.md ir spausdina santrauką)
   Tikrinami tik informatorių produktai (data/katalogas/<kat>.json); procedūriniai variantai kainas gauna iš kainyno. */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./variantai-lib.js'), norm = L.norm;
const R = path.join(__dirname, '..'), D = path.join(R, 'data/katalogas');

function skaityk() {
  const all = [];
  fs.readdirSync(D).filter((f) => f.endsWith('.json') && !/variantai|schema|indeksas|ataskaita|papildomos/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).irasai.forEach((r) => all.push(r)));
  return all;
}
const grupe = (r) => r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas;
function medianos(all) {
  const g = {};
  all.forEach((r) => { if (r.kaina.tipas === 'rinka' && r.kaina.eur > 0) (g[grupe(r)] = g[grupe(r)] || []).push(r.kaina.eur); });
  const m = {}; Object.keys(g).forEach((k) => { const a = g[k].sort((x, y) => x - y); m[k] = { med: a[Math.floor(a.length / 2)], n: a.length }; });
  return m;
}
/** Kokybės metrikos (naudoja ir testas tests/variantai-svarus.js). */
function analizuok(all, now) {
  now = now || new Date().toISOString().slice(0, 10);
  const med = medianos(all), rep = { viso: all.length, tikri: 0, kat: {}, problemos: [] };
  const raktas = (r) => [r.kategorija, norm(r.gamintojas), norm(r.pavadinimas).replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/g, ''), r.matmenys && r.matmenys.raw, (r.variantai.spalvos || [])[0]].map((x) => norm(x || '')).join('|');
  const dup = {};
  all.filter((r) => r.tikras && r.gamintojas).forEach((r) => (dup[raktas(r)] = dup[raktas(r)] || []).push(r));
  Object.values(dup).filter((a) => a.length > 1).forEach((a) => rep.problemos.push(['dublikatas', a[0].kategorija, a.map((r) => r.id).join(', ')]));
  all.forEach((r) => {
    const k = (rep.kat[r.kategorija] = rep.kat[r.kategorija] || { viso: 0, tikri: 0, pasene: 0, beDatos: 0, itartinaKaina: 0, beMatmenu: 0, tikriBeMatmenu: 0, pavyzdziai: [] });
    k.viso++; if (r.tikras) { k.tikri++; rep.tikri++; }
    const sena = r.saltinis.patikrintaBusena === 'pasene' || (r.saltinis.data && L.daysBetween(r.saltinis.data, now) > L.STALE_DAYS);
    if (sena) k.pasene++;
    if (r.saltinis.nuoroda && !r.saltinis.data) k.beDatos++;
    if (r.ispejimai.includes('nera-matmenu')) { k.beMatmenu++; if (r.tikras && !L.MATMENYS_NEBUTINI.includes(r.kategorija)) { k.tikriBeMatmenu++; rep.problemos.push(['tikras-be-matmenu', r.kategorija, r.id]); } }
    if (r.ispejimai.includes('kaina-itartina')) {
      k.itartinaKaina++;
      const m = med[grupe(r)]; if (k.pavyzdziai.length < 4 && m) k.pavyzdziai.push([r.id, r.pavadinimas.slice(0, 50), r.kaina.eur + ' ' + (r.kaina.vienetas || ''), 'mediana ' + Math.round(m.med * 100) / 100 + ' (n=' + m.n + ')']);
    }
    if (r.tikras) {
      if (sena) rep.problemos.push(['tikras-pasenes', r.kategorija, r.id]);
      if (!r.saltinis.data) rep.problemos.push(['tikras-be-datos', r.kategorija, r.id]);
      if (!/^https?:\/\//.test(r.saltinis.nuoroda || '')) rep.problemos.push(['tikras-be-nuorodos', r.kategorija, r.id]);
      const m = med[grupe(r)], patv = (r.variantai.kita || []).some((x) => /kaina patvirtinta/i.test(x));
      if (m && m.n >= 8 && !patv && (r.kaina.eur > 3 * m.med || r.kaina.eur < m.med / 3)) rep.problemos.push(['tikras-itartina-kaina', r.kategorija, r.id]);
    }
  });
  return rep;
}
function ataskaita(all, now) {
  const rep = analizuok(all, now);
  let imp = {}; try { imp = JSON.parse(fs.readFileSync(path.join(D, 'import-ataskaita.json'), 'utf8')); } catch (e) { /* nėra */ }
  const out = ['# Katalogo duomenų kokybė (generuota: `node tools/variantai-kokybe.js`)', '',
    'Tikrinami informatorių produktai (`data/katalogas/<kat>.json`). Taisyklės: **dublikatas** – tas pats gamintojas + pavadinimas (be kodų skliaustuose) + matmenys + spalva (net skirtingose parduotuvėse) → paliekamas naujausios datos; **įtartina kaina** – daugiau nei 3× arba mažiau nei ⅓ kategorijos | tipo | vieneto medianos (grupėse ≥ 8) → `kaina-itartina`, nebe „tikras gaminys“ (informatorius gali patvirtinti pastaba „kaina patvirtinta“); **matmenys** – privalomi, išskyrus `MATMENYS_NEBUTINI`; **šviežumas** – data ≤ 90 d.; nuoroda be datos arba senesnė → `patikrinta: pasenę` (nerodoma kaip tikras).', '',
    'Importo metu pašalinta dublikatų: **' + (imp.dublikatai == null ? '?' : imp.dublikatai) + '** (iš jų tas pats gaminys skirtingose parduotuvėse: ' + (imp.dublikataiPaGaminiui || 0) + '). Iš viso įrašų **' + rep.viso + '**, tikrų **' + rep.tikri + '**.', '',
    '| Kategorija | Įrašų | Tikrų | Įtartina kaina | Pasenę | Nuoroda be datos | Be matmenų (visi / tikri) |', '|---|---|---|---|---|---|---|'];
  Object.keys(rep.kat).sort().forEach((c) => { const k = rep.kat[c]; out.push('| ' + c + ' | ' + k.viso + ' | ' + k.tikri + ' | ' + k.itartinaKaina + ' | ' + k.pasene + ' | ' + k.beDatos + ' | ' + k.beMatmenu + ' / ' + k.tikriBeMatmenu + ' |'); });
  out.push('', '## Įtartinų kainų pavyzdžiai (patikrinti pas pardavėją; jei teisinga – pastaboje „kaina patvirtinta“ ir nauja data)', '');
  Object.keys(rep.kat).sort().forEach((c) => { const k = rep.kat[c]; if (!k.pavyzdziai.length) return; out.push('**' + c + '** (' + k.itartinaKaina + ')', ''); k.pavyzdziai.forEach((p) => out.push('- `' + p[0] + '` ' + p[1] + ' – ' + p[2] + '; ' + p[3])); out.push(''); });
  out.push('## Švarumo patikra tikriems gaminiams', '', rep.problemos.length ? rep.problemos.slice(0, 40).map((p) => '- ' + p.join(' · ')).join('\n') : 'Problemų nėra: tikri gaminiai be dublikatų, su matmenimis (kur reikia), nuoroda, data ≤ 90 d. ir kaina ne toliau kaip 3× nuo medianos.');
  return { rep, text: out.join('\n') + '\n' };
}
module.exports = { skaityk, analizuok, ataskaita, medianos };
if (require.main === module) {
  const { rep, text } = ataskaita(skaityk());
  fs.writeFileSync(path.join(R, 'docs/katalogo-kokybe.md'), text);
  const s = Object.values(rep.kat).reduce((a, k) => ({ it: a.it + k.itartinaKaina, ps: a.ps + k.pasene, bd: a.bd + k.beDatos }), { it: 0, ps: 0, bd: 0 });
  console.log('Kokybė: įrašų ' + rep.viso + ', tikrų ' + rep.tikri + ', įtartinų kainų ' + s.it + ', pasenusių ' + s.ps + ', nuorodų be datos ' + s.bd + ', problemų tikruose: ' + rep.problemos.length);
}
