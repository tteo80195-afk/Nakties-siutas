// Rampos ir manevravimo geometrija: tiesi, sraigtinė, pusaukščių; posūkio spinduliai. Gryna logika.
// Vienetai – m, nuolydis – %. Ribos pažymėtos lauku `saltinis`: be patvirtinto šaltinio – „tikslinama“.

export const RIBOS = {
  nuolydisTiesi: 15, nuolydisLauke: 12, nuolydisSraigtas: 12,      // %, projektinės ribos (tikslinama)
  perejimas: 2.4,                                                   // m, pusinio nuolydžio ruožas rampos galuose
  juosta: 3.0, juostaSraigte: 3.7, bortas: 0.25,
  vidinisSpindulys: 6.0,                                            // m, sraigtinės rampos vidinės juostos vidinis kraštas
  pravaziavimas: 2.2,                                               // m, laisvas aukštis lengviesiems
};

/** Tiesios rampos ilgis pakilti per dz: viduryje pilnas nuolydis, galuose pereinamieji ruožai pusiniu nuolydžiu. */
export function tiesiosIlgis(dz, nuolydis, perejimas = RIBOS.perejimas) {
  const i = nuolydis / 100, virs = i > 0.1 ? perejimas * i : 0;      // iki 10 % pereinamųjų ruožų nereikia
  return i > 0.1 ? 2 * perejimas + Math.max(0, dz - virs) / i : dz / i;
}
/** Tiesios rampos ašis: nuo taško a kryptimi (laipsniais) kyla dz. Grąžina { kelias, ilgis, nuolydis, taskai }. */
export function tiesiRampa(a, kampas, dz, nuolydis, perejimas = RIBOS.perejimas) {
  const L = tiesiosIlgis(dz, nuolydis, perejimas), c = Math.cos(kampas * Math.PI / 180), s = Math.sin(kampas * Math.PI / 180), i = nuolydis / 100;
  const p = i > 0.1 ? [[0, 0], [perejimas, perejimas * i / 2], [L - perejimas, dz - perejimas * i / 2], [L, dz]] : [[0, 0], [L, dz]];
  return { kelias: p.map(([u, z]) => [a[0] + c * u, a[1] + s * u, a[2] + z]), ilgis: L, nuolydis };
}
/** Didžiausias kelio nuolydis, %. */
export const maxNuolydis = (kelias) => { let m = 0; for (let i = 1; i < kelias.length; i++) { const a = kelias[i - 1], b = kelias[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-6) m = Math.max(m, Math.abs(b[2] - a[2]) / l * 100); } return m; };

/**
 * Sraigtinė rampa: viena apsuka – vienas lygis. juostos 1 arba 2 (vidinė ir išorinė).
 * Nuolydis tikrinamas ties vidinės juostos ašimi (ten jis didžiausias).
 */
export function sraigtineRampa({ centras, h, lygiai, pradzia = 0, juostos = 2, vidinis = RIBOS.vidinisSpindulys, plotis = RIBOS.juostaSraigte, z0 = 0, kryptis = 1, nuolydis = RIBOS.nuolydisSraigtas }) {
  let r0 = vidinis; const reikia = h / (nuolydis / 100) / (2 * Math.PI) - plotis / 2;
  if (reikia > r0) r0 = Math.ceil(reikia * 10) / 10;                 // per status – platinama
  const R = r0 + juostos * plotis + (juostos - 1) * RIBOS.bortas, rv = (r0 + R) / 2, zing = 5, kelias = [];
  for (let a = 0; a <= 360 * lygiai + 1e-6; a += zing) { const f = (pradzia + kryptis * a) * Math.PI / 180; kelias.push([centras[0] + rv * Math.cos(f), centras[1] + rv * Math.sin(f), z0 + h * a / 360]); }
  return { kelias, vidinis: r0, isorinis: R, vidurys: rv, plotis: R - r0, nuolydis: h / (2 * Math.PI * (r0 + plotis / 2)) * 100, nuolydisIsorej: h / (2 * Math.PI * (R - plotis / 2)) * 100, ilgis: 2 * Math.PI * rv * lygiai };
}

/* ───────────── Posūkiai ───────────── */
// Lengvasis automobilis skaičiavimui: spinduliai – priekinio išorinio kampo ir galinio vidinio rato.
export const AUTO = { ilgis: 4.9, plotis: 1.9, aukstis: 2.0, baze: 2.85, priekis: 0.95, isorinis: 5.85 };
export const FURA = { ilgis: 16.5, plotis: 2.55, aukstis: 4.0, isorinis: 12.5, vidinis: 5.3 };   // 96/53/EB žiedas 12,5 / 5,3 m
export function vidinisSpindulys(a = AUTO) { return Math.sqrt(a.isorinis ** 2 - (a.baze + a.priekis) ** 2) - a.plotis; }
/** Ar automobilis pasuka 90° iš a pločio juostos į b pločio juostą (užėmimas ta pačia lanko trajektorija). */
export function posukisTelpa(a, b, auto = AUTO, atsarga = 0.25) {
  // Lanko centras (cx,cy) nuo vidinio kampo; vidinis kampas turi likti už vidinio spindulio, išorinės sienos – už išorinio.
  const ri = vidinisSpindulys(auto) - atsarga, ro = auto.isorinis + atsarga;
  for (let cx = 0; cx <= ri; cx += 0.1) for (let cy = 0; cy <= ri; cy += 0.1) if (Math.hypot(cx, cy) <= ri && ro - cx <= a && ro - cy <= b) return true;
  return false;
}
/** Mažiausias pravažiavimo plotis statmenai įsukti į w pločio vietą (viena trajektorija). */
export function reikiamasPravaziavimas(w, auto = AUTO, atsarga = 0.3) {
  const ri = vidinisSpindulys(auto), ro = auto.isorinis, laisva = (w - auto.plotis) / 2;
  // įsukant automobilio šonas eina vietos ašimi: lanko centras nutolęs ri + plotis/2 nuo ašies
  const dx = ri + auto.plotis / 2, kampas = dx - w / 2;               // iki gretimo automobilio kampo (viduje)
  const gylis = kampas >= ri ? 0 : Math.sqrt(ri * ri - kampas * kampas);
  return Math.max(4.5, ro - gylis + atsarga - Math.min(0.5, laisva));
}
