// Pastatų tipų registras. Prijungia branduolys: naršyklėje – surinkimas (scripts/surink.mjs),
// testuose – branduolys/pakrauk.js. Tvarka – kaip pradiniame ekrane.
export const TVARKA = ['bokstas', 'daugiabutis', 'parkingas', 'hangaras', 'pirtis', 'ateitis'];
const tipai = new Map();

export function registruokTipa(t) {
  for (const k of ['id', 'pav', 'parametrai', 'sablonai', 'sukurk']) if (!t || t[k] == null) throw new Error(`Tipui „${t && t.id}“ trūksta lauko „${k}“`);
  tipai.set(t.id, t);
  return t;
}
export const tipas = (id) => tipai.get(id);
// Pavyzdinis tipas skirtas tik branduolio testams: rodomas, kol nėra nė vieno tikro
export function visiTipai({ suPavyzdziu = false } = {}) {
  const vieta = (id) => { const i = TVARKA.indexOf(id); return i < 0 ? 99 : i; };
  const v = [...tipai.values()].sort((a, b) => vieta(a.id) - vieta(b.id));
  const tikri = v.filter((t) => !t.pavyzdys);
  return suPavyzdziu || !tikri.length ? v : tikri;
}
