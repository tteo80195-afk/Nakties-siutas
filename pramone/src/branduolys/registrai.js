// Logikos registrai (be three): išvestiniai duomenys, patikros, skydeliai.
const isvestys = new Map();
const patikros = [];
const skydeliai = [];

export function registruokIsvesti(dalis, fn) { if (!isvestys.has(dalis)) isvestys.set(dalis, []); isvestys.get(dalis).push(fn); }
export function registruokPatikra(fn) { patikros.push(fn); }
export function registruokSkydeli(s) {
  const i = skydeliai.findIndex((x) => x.id === s.id);
  if (i >= 0) skydeliai[i] = s; else skydeliai.push(s);
}
export const gaukIsvestis = () => isvestys;
export const gaukPatikras = () => patikros;
export const gaukSkydelius = () => skydeliai.slice().sort((a, b) => (a.eile ?? 50) - (b.eile ?? 50));
export const B_LOGIKA = { registruokIsvesti, registruokPatikra, registruokSkydeli };
