#!/usr/bin/env node
/* K: sprendimų lygių lentelė dokumentui docs/komanda/kainos-lygiai.md (etaloninis projektas seimos-100). Naudojimas: node data/schedule/lygiai-lentele.js > docs/komanda/kainos-lygiai.md */
const path = require('path'), vm = require('vm'), fs = require('fs');
const root = path.join(__dirname, '..', '..');
const { load, projects } = require(path.join(root, 'tests', 'kainos-load.js'));
const { N } = load(['js/sprendimu-lygiai.js']);
const id = process.argv[2] || 'seimos-100';
const p = projects(N).find((x) => x.id === id).p;
const T = N.Levels.table(p);
const eur = (v) => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('lt-LT').replace(/\s/g, ' ') + ' €');
const out = [];
out.push(`# K – statybos sprendimų lygiai (duomenys ir skaičiavimas)\n`);
out.push(`Kodas: \`app/js/sprendimu-lygiai.js\` (\`N.Levels\`), testas \`tests/kainos-lygiai.js\`. Skydelį jungia P (žr. prašymus \`docs/komanda/kainos.md\`). Kaina – \`N.estimate\` (be priedų pagal grafiką), trukmė – \`N.Schedule.simulate\` (darbo dienos, be netikėtumų), energija – \`N.Norms.energy(p).costYear\`. Pokytis – palyginti su dabartiniu projektu; „Optimaliai“ = A++ standartas. Lentelė sugeneruota \`node data/schedule/lygiai-lentele.js\` projektui **${id}** (${Math.round(T.base.cost).toLocaleString('lt-LT')} €, ${T.base.days} d. d., energija ${Math.round(T.base.energy)} €/m., klasė ${T.base.cls}).\n`);
out.push('Skaičiai kinta pagal projektą (kiekiai, rūsys, plotas). Neįmanomi deriniai (pvz. poliniai pamatai su rūsiu) – `ok:false` su paaiškinimu; `apply` jų nekeičia.\n');
for (const n of T.nodes) {
  out.push(`## ${n.name}\n`);
  out.push('| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |');
  out.push('|---|---|---:|---:|---:|---|---|');
  for (const l of n.levels) out.push(`| ${l.label} | ${l.choice}${l.assumption ? ' *' : ''} | ${l.ok ? eur(l.dCost) : 'netinka: ' + l.why} | ${l.ok && l.dDays != null ? (l.dDays > 0 ? '+' : l.dDays < 0 ? '−' : '') + Math.abs(Math.round(l.dDays)) + ' d. d.' : '–'} | ${l.ok && l.energy != null ? Math.round(l.energy) + (l.cls && l.cls !== 'A++' ? ' (' + l.cls + ')' : '') : '–'} | ${l.pros.join('; ')} | ${l.cons.join('; ')} |`);
  out.push('');
}
out.push('\\* priedas – prielaida, tikslinama.\n');
out.push('## Informatorių siūlomos alternatyvos (data/informatoriai/lygiai.csv, dalinai patikrinta)\n');
out.push('Šios parinktys NĖRA N.Levels lygiuose (kainyne nėra atitinkamų eilučių arba kaina nepatikrinta); pridėti, kai bus kainos: sienos – ekonomiškai keramzitbetonio blokeliai (Fibo), premium – plytų / klinkerio mūras; stogas – optimaliai modulinė metalo čerpė (nuo 14,7 €/m² + dengimas nuo 27 €/m²), premium – keramikinės čerpės; vidaus apdaila (glaistymas ir dažymas, plytelės) ir fasado apdaila (tinkas / klinkeris) – trijų lygių rinkiniai.\n');
console.log(out.join('\n'));
