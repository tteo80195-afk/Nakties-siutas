// Vienas įėjimo taškas: modelis → kiekiai, konstrukcija, inžinerija, kaina, trukmė. Rezultatas įsimenamas tam pačiam modeliui.
// Konstrukcijos ir normų patikra – sunkiausia dalis, todėl skaičiuojama tik tada, kai jos paprašo skydelis, dokumentas ar patikra.
import { apimtys } from './apimtys.js'; import { inzinerija } from './inzinerija.js'; import { kiekiai } from './kiekiai.js';
import { konstrukcija } from './konstrukcija.js';
import { kaina } from '../kainos/kaina.js'; import { trukme } from '../kainos/trukme.js';
import { normos } from '../normos/taisykles.js';
const kes = new WeakMap();
export const lygisIs = (m) => m.vartotojo?.kainosLygis || m.param?.kainosLygis || m.param?.lygis || 'optimalus';
/** Savybė, kuri apskaičiuojama pirmą kartą ją perskaičius. */
export function tingi(o, vardas, fn) { Object.defineProperty(o, vardas, { enumerable: true, configurable: true, get() { const v = fn(); Object.defineProperty(o, vardas, { value: v, enumerable: true, configurable: true, writable: true }); return v; }, set(v) { Object.defineProperty(o, vardas, { value: v, enumerable: true, configurable: true, writable: true }); } }); }
export function skaiciuok(m, D) {
  let r = kes.get(m); const L = lygisIs(m), pl = D?.plotai?.bendras;
  if (!r) { const ap = apimtys(m), inz = inzinerija(m, ap), k = kiekiai(m, ap, inz); r = { ap, inzinerija: inz, kiekiai: k.eilutes, trukme: trukme(k.eilutes, ap), kainos: {} };
    tingi(r, 'konstrukcija', () => konstrukcija(m, ap)); tingi(r, 'normos', () => normos(m, ap, inz, r.konstrukcija)); tingi(r, 'radiniai', () => [...k.radiniai, ...inz.radiniai, ...r.konstrukcija.ispejimai]); kes.set(m, r); }
  const kk = L + '|' + (pl ?? ''); r.kaina = r.kainos[kk] || (r.kainos[kk] = kaina(r.kiekiai, { bendras: pl > 0 ? pl : r.ap.bendras, aukstu: r.ap.nVirs, lygis: L, ap: r.ap, vietos: r.inzinerija.rodikliai.vietos })); return r;
}
/** D dalis, skaičiuojama paprašius; klaida užrašoma į D.triktys, o ne nutylima. */
export const tingiD = (D, dalis, fn) => tingi(D, dalis, () => { try { return fn(); } catch (e) { D.triktys?.push({ dalis, klaida: String((e && e.message) || e) }); return null; } });
