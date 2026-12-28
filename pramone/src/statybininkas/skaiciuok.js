// Vienas įėjimo taškas: modelis → kiekiai, konstrukcija, inžinerija, kaina, trukmė. Rezultatas įsimenamas tam pačiam modeliui.
import { apimtys } from './apimtys.js'; import { inzinerija } from './inzinerija.js'; import { kiekiai } from './kiekiai.js';
import { konstrukcija } from './konstrukcija.js';
import { kaina } from '../kainos/kaina.js'; import { trukme } from '../kainos/trukme.js';
import { normos } from '../normos/taisykles.js';
const kes = new WeakMap();
export const lygisIs = (m) => m.vartotojo?.kainosLygis || m.param?.kainosLygis || m.param?.lygis || 'optimalus';
export function skaiciuok(m, D) {
  let r = kes.get(m); const L = lygisIs(m), pl = D?.plotai?.bendras; if (!r) { const ap = apimtys(m), inz = inzinerija(m, ap), k = kiekiai(m, ap, inz), kon = konstrukcija(m, ap); r = { ap, konstrukcija: kon, normos: normos(m, ap, inz, kon), inzinerija: inz, kiekiai: k.eilutes, radiniai: [...k.radiniai, ...inz.radiniai, ...kon.ispejimai], trukme: trukme(k.eilutes, ap), kainos: {} }; kes.set(m, r); }
  const kk = L + '|' + (pl ?? ''); r.kaina = r.kainos[kk] || (r.kainos[kk] = kaina(r.kiekiai, { bendras: pl > 0 ? pl : r.ap.bendras, aukstu: r.ap.nVirs, lygis: L, ap: r.ap, vietos: r.inzinerija.rodikliai.vietos })); return r;
}
