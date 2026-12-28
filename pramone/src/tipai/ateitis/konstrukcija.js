// Preliminarūs skerspjūviai iš tarpatramio, žingsnio ir aukštų. Tik pagalbinis įvertinimas – „Neperžiūrėta konstruktoriaus“.
export const ZYMA = 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė';
const ap = (v, z) => Math.ceil(v / z - 1e-9) * z;
/** Sustiprinimo koeficientai: 1 – parinkimas tik iš formulių. Nustato `index.js`, kai konstrukcijų patikra randa perkrautą dalį; statymas sinchroninis, todėl galioja tik vienam modeliui. */
export const PRADINIAI = Object.freeze({ kolona: 1, plienas: 1, siena: 1, vidSiena: 0.45, perdanga: 1, santvara: 1, sija: 1, polis: 1, plokste: 0, stogelis: 1 });
export let KF = PRADINIAI; export const nustatykKF = (k) => { KF = k || PRADINIAI; };
/** Vidinės branduolio sienos – iki 0,65 m, kad liftams liktų vietos. */
export const vidineSiena = (t) => Math.min(t, KF.vidSiena);
export const PRIELAIDOS = { naudojimo: 3.0, nuolatine: 1.5, vejas: 0.8, saltinis: 'EN 1991-1-1 (biurai, B kategorija) ir supaprastintas vėjo slėgis – prielaida, tikslinama pagal vietą' }; // kN/m²

/** Didžiausias atstumas nuo plokštės taško iki artimiausios atramos: kolonos taško arba branduolio kontūro. */
export function didziausiasNuotolis(kont, skyles, kolonos, branduoliai) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of kont) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const st = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0) / 900)), vid = (x, y, k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
  let m = 0; for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) { if (!vid(x, y, kont) || skyles.some((k) => vid(x, y, k)) || branduoliai.some((k) => vid(x, y, k))) continue; let d = 1e9; for (const q of kolonos) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y));
    for (const k of branduoliai) for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey)); } if (d < 1e8 && d > m) m = d; }
  return m + st * 0.35;
}
/** Įtemptosios monolitinės perdangos storis: L/d ≤ 40, L = √2 · didžiausias atstumas iki atramos (kaip konstrukcijų patikroje). */
export function perdangosStoris(nuotolis, riba = 40) { return +Math.min(KF.perdanga > 1 ? 0.64 : 0.5, Math.max(0.22, ap((nuotolis * Math.SQRT2 / riba + 0.035) * KF.perdanga, 0.02))).toFixed(2); }
/** Perdavimo santvara virš tarpo L: spyrio jėga N = V/sin θ, V – pusė visų aukštų apkrovos virš tarpo, tenkanti vienai santvarai; dėžinis profilis su 10 % storio sienele. */
export function perdavimoSantvara(L, gylis, h, zingsnis, aukstai) {
  const V = KF.santvara * L / 2 * gylis * 9.5 * 1.4 * aukstai, N = V * Math.hypot(h, zingsnis) / h, A = N / (355e3 / 1.05 * 0.62), b = Math.max(0.3, ap(Math.sqrt(A / 0.36), 0.05)), t = Math.ceil(b * 100); return { M: Math.round(V * L / 4), N: Math.round(N), b, profilis: `SHS${Math.round(b * 1000)}x${t}` };
}
export function kolona(plotas, aukstai, st, betonas = aukstai > 25 ? 'C60' : aukstai > 10 ? 'C50' : 'C40') {
  const g = 25 * st + PRIELAIDOS.nuolatine + 0.8, q = PRIELAIDOS.naudojimo, fcd = { C40: 26.7, C50: 33.3, C60: 40 }[betonas], N = KF.kolona * plotas * (aukstai + 0.6) * (1.35 * g + 1.3 * 0.72 * q) * 1.08; // kN, su kolonos svoriu; 0,6 – stogo danga ir sniegas
  let D = 0.4, R = 0; for (; D < 2.8; D += 0.05) { const e = Math.max(D / 30, 0.02), Fi = Math.max(0.05, Math.min(1.14 * (1 - 2 * e / D) - 0.08 / D, 1 - 2 * e / D)); R = Fi * Math.PI * D * D / 4 * (fcd + 0.02 * 435) * 1000; if (R >= N * 1.03) break; }
  return { N: Math.round(N), D: +D.toFixed(2), betonas, isnaudojimas: +(N / R).toFixed(2) };
}
/**
 * Branduolio sienos storis: didžiausias iš minimalaus, vėjo įlinkio H/500 ir bendro stabilumo FEd/FB ≤ 0,33 (EN 1992-1-1 5.8.3.3).
 * ca, cb – pusmatmenys, brS – branduolių skaičius, plotas – visų aukštų plotas, B – [plotis x kryptimi, y kryptimi], kuriuos spaudžia vėjas.
 */
export function branduolioSiena(n, o) {
  const min = +Math.min(1.1, Math.max(0.25, ap((0.22 + n * 0.0095) * KF.siena, 0.05))).toFixed(2); if (!o || (n < 25 && o.H / Math.max(1, Math.min(...o.B)) <= 4)) return min;
  const { ca, cb, gilus, H, plotas, B, brS = 1 } = o, E = 37e6, N = plotas * 19.5 * 1.33, q = 1.15 * 1.65;
  for (let t = min; t < 1.1; t = +(t + 0.05).toFixed(2)) { const tv = vidineSiena(t), h = (a, b) => (a * b ** 3 - (a - 2 * t) * (b - 2 * t) ** 3) / 12, Ix = h(2 * ca, 2 * cb) - t * 2.7 ** 3 / 12 + (gilus ? 2 * (2 * ca) * tv * (3.75 - tv / 2) ** 2 : 0), Iy = h(2 * cb, 2 * ca) - 2.7 * t * ca * ca + (gilus ? 2 * tv * (2 * ca) ** 3 / 12 : 0);
    const tinka = [[Iy, B[1]], [Ix, B[0]]].every(([I, b]) => { const EI = E * I * brS, u1 = q * b * H ** 4 * 0.85 / (8 * EI * 0.49) / (H / 500), u2 = N / (10 * 0.31 * n / (n + 1.6) * (EI / 1.2) / (H * H)) / 0.33; return u1 < 0.87 && u2 < 0.87; }); if (tinka) return t; }
  return 1.1;
}
/** Vėjo įlinkis viršuje: gembė su branduolio ir (jei yra) santvarinės odos standumu. */
export function vejas({ H, plotis, branduolys: [bx, by], t, santvara, R }) {
  const E = 33e6, I = (a, b) => (a * b ** 3 - (a - 2 * t) * (b - 2 * t) ** 3) / 12, Ib = Math.min(I(bx, by), I(by, bx)) * 0.7;
  const Es = santvara ? 210e6 * santvara.A * santvara.n * R * R / 2 * 0.35 : 0, EI = E * Ib + Es, q = PRIELAIDOS.vejas * 1.4 * plotis, u = q * H ** 4 / (8 * EI);
  return { H, momentas: Math.round(q * H * H / 2), poslinkis: +u.toFixed(3), riba: +(H / 500).toFixed(3), tinka: u <= H / 500, liaunumas: +(H / plotis).toFixed(1) };
}
export function santvara(L, h, apkrova) { // gembinė arba dviejų atramų aukšto santvara; apkrova kN/m
  const M = KF.santvara * apkrova * L * L / 2, N = M / h, A = N / (355e3 / 1.05 * 0.7), b = Math.max(0.25, ap(Math.sqrt(A / 0.22), 0.05)); return { M: Math.round(M), N: Math.round(N), b, profilis: `SHS${Math.round(b * 1000)}x${Math.max(10, Math.round(A / (4 * b) * 1000))}` };
}
export function strypas(N, l) { const A = KF.plienas * N / (355e3 / 1.05 * 0.6), D = Math.max(0.219, l / 28, Math.sqrt(A / (Math.PI * 0.05))), t = Math.max(8, Math.ceil(A / (Math.PI * D) * 1000)); return { D: +ap(D, 0.02).toFixed(2), t, A: Math.PI * D * t / 1000, profilis: `CHS${Math.round(ap(D, 0.02) * 1000)}x${t}` }; }
