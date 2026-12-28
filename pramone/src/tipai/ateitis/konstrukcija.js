// Preliminarūs skerspjūviai iš tarpatramio, žingsnio ir aukštų. Tik pagalbinis įvertinimas – „Neperžiūrėta konstruktoriaus“.
export const ZYMA = 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė';
const ap = (v, z) => Math.ceil(v / z - 1e-9) * z;
export const PRIELAIDOS = { naudojimo: 3.0, nuolatine: 1.5, vejas: 0.8, saltinis: 'EN 1991-1-1 (biurai, B kategorija) ir supaprastintas vėjo slėgis – prielaida, tikslinama pagal vietą' }; // kN/m²

export function perdangosStoris(l) { return Math.min(0.45, Math.max(0.22, ap(l / 32, 0.02))); }
export function kolona(plotas, aukstai, st, betonas = aukstai > 25 ? 'C60' : aukstai > 10 ? 'C50' : 'C40') {
  const g = 25 * st + PRIELAIDOS.nuolatine, q = PRIELAIDOS.naudojimo, N = plotas * aukstai * (1.35 * g + 1.5 * 0.7 * q) * 1.08; // kN, su kolonos svoriu
  const f = { C40: 22.7, C50: 28.3, C60: 34 }[betonas] + 8.7, A = N / (f * 1000 * 0.75), D = Math.max(0.4, ap(Math.sqrt(4 * A / Math.PI), 0.05)); // 2 % armatūros, 25 % atsarga ekscentricitetui
  return { N: Math.round(N), D: +D.toFixed(2), betonas, isnaudojimas: +(N / (f * 1000 * Math.PI * D * D / 4)).toFixed(2) };
}
export function branduolioSiena(aukstai) { return Math.max(0.25, ap(0.2 + aukstai * 0.0085, 0.05)); }
/** Vėjo įlinkis viršuje: gembė su branduolio ir (jei yra) santvarinės odos standumu. */
export function vejas({ H, plotis, branduolys: [bx, by], t, santvara, R }) {
  const E = 33e6, I = (a, b) => (a * b ** 3 - (a - 2 * t) * (b - 2 * t) ** 3) / 12, Ib = Math.min(I(bx, by), I(by, bx)) * 0.7;
  const Es = santvara ? 210e6 * santvara.A * santvara.n * R * R / 2 * 0.35 : 0, EI = E * Ib + Es, q = PRIELAIDOS.vejas * 1.4 * plotis, u = q * H ** 4 / (8 * EI);
  return { H, momentas: Math.round(q * H * H / 2), poslinkis: +u.toFixed(3), riba: +(H / 500).toFixed(3), tinka: u <= H / 500, liaunumas: +(H / plotis).toFixed(1) };
}
export function santvara(L, h, apkrova) { // gembinė arba dviejų atramų aukšto santvara; apkrova kN/m
  const M = apkrova * L * L / 2, N = M / h, A = N / (355e3 / 1.05 * 0.7), b = Math.max(0.25, ap(Math.sqrt(A / 0.22), 0.05)); return { M: Math.round(M), N: Math.round(N), b, profilis: `SHS${Math.round(b * 1000)}x${Math.max(10, Math.round(A / (4 * b) * 1000))}` };
}
export function strypas(N, l) { const A = N / (355e3 / 1.05 * 0.6), D = Math.max(0.219, l / 28, Math.sqrt(A / (Math.PI * 0.05))), t = Math.max(8, Math.ceil(A / (Math.PI * D) * 1000)); return { D: +ap(D, 0.02).toFixed(2), t, A: Math.PI * D * t / 1000, profilis: `CHS${Math.round(ap(D, 0.02) * 1000)}x${t}` }; }
