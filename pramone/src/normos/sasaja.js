import { h, stilius, eilute, dydziai, saltinis, zyma, busena } from '../statybininkas/vaizdeliai.js'; import { TEMOS, BUKLES } from './taisykles.js';
const R = { atitinka: 'ger', neatitinka: 'blg', reikalavimas: 'pil', nepatikrinta: 'isp' };
function normos(el, k) {
  stilius(); const N = k.D.normos || [], n = (b) => N.filter((x) => x.bukle === b).length; el.append(h('h3', {}, 'Normų patikra'), h('p', { style: 'color:var(--tek2)' }, `Atitinka ${n('atitinka')}, neatitinka ${n('neatitinka')}, privaloma numatyti ${n('reikalavimas')}, nepatikrinta ${n('nepatikrinta')}.`));
  for (const t of TEMOS) { const L = N.filter((x) => x.tema === t); if (!L.length) continue; el.append(h('h3', {}, t), ...L.map((x, i) => eilute(`norm-${x.kodas}-${x.pav}-${i}`, x.pav, busena(BUKLES[x.bukle], R[x.bukle]), x.bukle === 'neatitinka' ? x.taisymas : null, () => [h('p', {}, `Formulė: ${x.formule}`), dydziai(x.dydziai), saltinis(x.saltinis, x.url), x.redakcija && h('p', {}, `Redakcija: ${x.redakcija}.`.replace('..', '.')), !x.sutikrinta && h('p', { style: 'color:var(--isp)' }, 'Šaltinio tekstas nepatikrintas.'), x.pastaba && h('p', {}, x.pastaba)]))); }
  el.append(h('p', { class: 'past' }, 'Nuorodos veda į viešai skelbiamas aktų redakcijas; prieš naudojant projekte tikrinkite TAR.'), zyma());
}
export default (B) => B.registruokSkydeli({ id: 'normos', pav: 'Normos', versija: 'statybininkams', eile: 50, piesk: normos });
