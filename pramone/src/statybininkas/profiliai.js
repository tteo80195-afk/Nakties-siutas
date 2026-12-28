// Plieno profiliai. Matmenys (h, b, tw, tf, r, mm) – EN 10365 (senasis EN 10034 / EN 53-62) sortimentas;
// plotas, inercija ir masė skaičiuojami iš geometrijos, todėl lentelių skaičių nenurašome. Testas lygina su skelbiama mase.
const IPE = { 80: [80, 46, 3.8, 5.2, 5], 100: [100, 55, 4.1, 5.7, 7], 120: [120, 64, 4.4, 6.3, 7], 140: [140, 73, 4.7, 6.9, 7], 160: [160, 82, 5, 7.4, 9], 180: [180, 91, 5.3, 8, 9], 200: [200, 100, 5.6, 8.5, 12], 220: [220, 110, 5.9, 9.2, 12], 240: [240, 120, 6.2, 9.8, 15], 270: [270, 135, 6.6, 10.2, 15], 300: [300, 150, 7.1, 10.7, 15], 330: [330, 160, 7.5, 11.5, 18], 360: [360, 170, 8, 12.7, 18], 400: [400, 180, 8.6, 13.5, 21], 450: [450, 190, 9.4, 14.6, 21], 500: [500, 200, 10.2, 16, 21], 550: [550, 210, 11.1, 17.2, 24], 600: [600, 220, 12, 19, 24] };
const HEA = { 100: [96, 100, 5, 8, 12], 120: [114, 120, 5, 8, 12], 140: [133, 140, 5.5, 8.5, 12], 160: [152, 160, 6, 9, 15], 180: [171, 180, 6, 9.5, 15], 200: [190, 200, 6.5, 10, 18], 220: [210, 220, 7, 11, 18], 240: [230, 240, 7.5, 12, 21], 260: [250, 260, 7.5, 12.5, 24], 280: [270, 280, 8, 13, 24], 300: [290, 300, 8.5, 14, 27], 320: [310, 300, 9, 15.5, 27], 340: [330, 300, 9.5, 16.5, 27], 360: [350, 300, 10, 17.5, 27], 400: [390, 300, 11, 19, 27], 450: [440, 300, 11.5, 21, 27], 500: [490, 300, 12, 23, 27], 550: [540, 300, 12.5, 24, 27], 600: [590, 300, 13, 25, 27], 650: [640, 300, 13.5, 26, 27], 700: [690, 300, 14.5, 27, 27], 800: [790, 300, 15, 28, 30], 900: [890, 300, 16, 30, 30], 1000: [990, 300, 16.5, 31, 30] };
const HEB = { 100: [100, 100, 6, 10, 12], 120: [120, 120, 6.5, 11, 12], 140: [140, 140, 7, 12, 12], 160: [160, 160, 8, 13, 15], 180: [180, 180, 8.5, 14, 15], 200: [200, 200, 9, 15, 18], 220: [220, 220, 9.5, 16, 18], 240: [240, 240, 10, 17, 21], 260: [260, 260, 10, 17.5, 24], 280: [280, 280, 10.5, 18, 24], 300: [300, 300, 11, 19, 27], 320: [320, 300, 11.5, 20.5, 27], 340: [340, 300, 12, 21.5, 27], 360: [360, 300, 12.5, 22.5, 27], 400: [400, 300, 13.5, 24, 27], 450: [450, 300, 14, 26, 27], 500: [500, 300, 14.5, 28, 27], 550: [550, 300, 15, 29, 27], 600: [600, 300, 15.5, 30, 27], 650: [650, 300, 16, 31, 27], 700: [700, 300, 17, 32, 27], 800: [800, 300, 17.5, 33, 30], 900: [900, 300, 18.5, 35, 30], 1000: [1000, 300, 19, 36, 30] };
const UPE = { 80: [80, 50, 4, 7, 10], 100: [100, 55, 4.5, 7.5, 10], 120: [120, 60, 5, 8, 12], 140: [140, 65, 5, 9, 12], 160: [160, 70, 5.5, 9.5, 12], 180: [180, 75, 5.5, 10.5, 12], 200: [200, 80, 6, 11, 13], 220: [220, 85, 6.5, 12, 13], 240: [240, 90, 7, 12.5, 15], 270: [270, 95, 7.5, 13.5, 15], 300: [300, 100, 9.5, 15, 15], 330: [330, 105, 11, 16, 18], 360: [360, 110, 12, 17, 18], 400: [400, 115, 13.5, 18, 18] };
export const RO_PLIENO = 7850; // kg/m³ (EN 1991-1-1, A.4 lent.)
export const SORTIMENTAS = { IPE, HEA, HEB, UPE };

const iTipo = (h, b, tw, tf, r, forma = 'I') => {
  const hw = h - 2 * tf, nr = forma === 'U' ? 2 : 4; // suapvalinimų skaičius
  const Ar = nr * (1 - Math.PI / 4) * r * r;
  const A = 2 * b * tf + hw * tw + Ar;
  const c = 0.2234 * r; // suapvalinimo svorio centro atstumas nuo kampo
  const Iy = (b * h ** 3 - (b - tw) * hw ** 3) / 12 + Ar * (hw / 2 - c) ** 2;
  let Iz;
  if (forma === 'I') Iz = (2 * tf * b ** 3 + hw * tw ** 3) / 12 + Ar * (tw / 2 + c) ** 2;
  else { const xs = (2 * b * tf * b / 2 + hw * tw * tw / 2) / (2 * b * tf + hw * tw); Iz = 2 * (tf * b ** 3 / 12 + b * tf * (b / 2 - xs) ** 2) + hw * tw ** 3 / 12 + hw * tw * (tw / 2 - xs) ** 2; }
  const Wpl = b * tf * (h - tf) + tw * hw * hw / 4 + Ar * (hw / 2 - c);
  return { A, Iy, Iz, Wy: Iy / (h / 2), Wpl, Wz: Iz / (b / 2), h, b, tw, tf, U: 2 * h + 4 * b - 2 * tw, Av: Math.max(A - 2 * b * tf + (tw + 2 * r) * tf, hw * tw) };
};
const deze = (h, b, t) => { const A = h * b - (h - 2 * t) * (b - 2 * t), Iy = (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12, Iz = (h * b ** 3 - (h - 2 * t) * (b - 2 * t) ** 3) / 12; return { A, Iy, Iz, Wy: Iy / (h / 2), Wz: Iz / (b / 2), Wpl: (b * h * h - (b - 2 * t) * (h - 2 * t) ** 2) / 4, h, b, tw: t, tf: t, U: 2 * (h + b), Av: A * h / (h + b) }; };
const vamzdis = (d, t) => { const di = d - 2 * t, A = Math.PI * (d * d - di * di) / 4, I = Math.PI * (d ** 4 - di ** 4) / 64; return { A, Iy: I, Iz: I, Wy: I / (d / 2), Wz: I / (d / 2), Wpl: (d ** 3 - di ** 3) / 6, h: d, b: d, tw: t, tf: t, U: Math.PI * d, Av: 2 * A / Math.PI }; };
const pilnas = (b, h) => ({ A: b * h, Iy: b * h ** 3 / 12, Iz: h * b ** 3 / 12, Wy: b * h * h / 6, Wz: h * b * b / 6, Wpl: b * h * h / 4, h, b, tw: b, tf: h, U: 2 * (b + h), Av: b * h });

const kesas = new Map();
/** Profilis → { rusis:'plienas'|'betonas', forma, A mm², Iy, Iz, Wy, Wpl, kgM, h, b, U } arba null, jei pavadinimo nesuprantame. */
export function profilis(pav) {
  if (!pav) return null;
  if (kesas.has(pav)) return kesas.get(pav);
  const s = String(pav).toUpperCase().replace(/[×Х]/g, 'X').replace(/,/g, '.').replace(/\s+/g, '');
  let m, g = null, forma = '', rusis = 'plienas';
  if ((m = s.match(/^(IPE|HEA|HEB|UPE)(\d+)$/)) && SORTIMENTAS[m[1]][m[2]]) { g = iTipo(...SORTIMENTAS[m[1]][m[2]], m[1] === 'UPE' ? 'U' : 'I'); forma = m[1] === 'UPE' ? 'U' : 'I'; }
  else if ((m = s.match(/^(?:I|WI|PL-?I)(\d+)X(\d+)X([\d.]+)X([\d.]+)$/))) { g = iTipo(+m[1], +m[2], +m[3], +m[4], 0); forma = 'I'; } // suvirinta: h x b x tw x tf
  else if ((m = s.match(/^SHS([\d.]+)X([\d.]+)$/))) { g = deze(+m[1], +m[1], +m[2]); forma = 'deze'; }
  else if ((m = s.match(/^SHS([\d.]+)X([\d.]+)X([\d.]+)$/)) || (m = s.match(/^RHS([\d.]+)X([\d.]+)X([\d.]+)$/))) { g = deze(+m[1], +m[2], +m[3]); forma = 'deze'; }
  else if ((m = s.match(/^CHS([\d.]+)X([\d.]+)$/))) { g = vamzdis(+m[1], +m[2]); forma = 'vamzdis'; }
  else if ((m = s.match(/^D([\d.]+)$/))) { const d = +m[1]; g = vamzdis(d, d / 2); forma = 'strypas'; }
  else if ((m = s.match(/^L([\d.]+)X([\d.]+)(?:X([\d.]+))?$/))) { const a = +m[1], b2 = m[3] ? +m[2] : a, t = m[3] ? +m[3] : +m[2]; const A = t * (a + b2 - t), I = A * (0.31 * Math.min(a, b2)) ** 2; g = { A, Iy: I, Iz: A * (0.195 * Math.min(a, b2)) ** 2, Wy: I / (0.7 * a), Wz: I / (0.7 * a), Wpl: I / (0.6 * a), h: a, b: b2, tw: t, tf: t, U: 2 * (a + b2), Av: a * t }; forma = 'L'; }
  else if ((m = s.match(/^R([\d.]+)$/))) { const d = +m[1]; g = vamzdis(d, d / 2); forma = 'apvalus'; rusis = 'betonas'; }
  else if ((m = s.match(/^(\d+)X(\d+)$/))) { g = pilnas(+m[1], +m[2]); forma = 'staciakampis'; rusis = 'betonas'; }
  const r = g ? { pav, rusis, forma, ...g, kgM: rusis === 'plienas' ? g.A * 1e-6 * RO_PLIENO : null, iy: Math.sqrt(g.Iy / g.A), iz: Math.sqrt(g.Iz / g.A) } : null;
  kesas.set(pav, r);
  return r;
}
