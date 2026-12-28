// Branduolio sienos, sujungtos sąramomis virš durų: standumas tarp atskirų sienų ir vientiso branduolio.
// Tolydinis sujungtų sienų metodas (Stafford Smith, Coull „Tall Building Structures“, 10 sk.): α² = Σ 12·Ie·l²/(b³·h·ΣI), k² = Iv/(Iv − ΣI).
import { ikiAtkarpos } from './geom.js';
const greta = (v, w, r) => Math.min(ikiAtkarpos(v.P1, w.P1, w.P2), ikiAtkarpos(v.P2, w.P1, w.P2), ikiAtkarpos(w.P1, v.P1, v.P2), ikiAtkarpos(w.P2, v.P1, v.P2)) < r;
/** Susiliečiančių sienų grupės. */
export function grupuok(S, r = 0.8) { const gr = []; for (const v of S) { const t = gr.filter((g) => g.some((w) => greta(v, w, r))), n = [v, ...t.flat()]; for (const g of t) gr.splice(gr.indexOf(g), 1); gr.push(n); } return gr; }
const centras = (g) => { let A = 0, x = 0, y = 0; for (const v of g) { const a = v.L * v.t; A += a; x += a * (v.P1[0] + v.P2[0]) / 2; y += a * (v.P1[1] + v.P2[1]) / 2; } return [x / A, y / A]; };
/** Σ(I + A·d²) kiekvienai grupei apie jos centrą; [x, y] – lenkimas ta kryptimi. */
export function inercija(gr) { const I = [0, 0]; for (const g of gr) { const [cx, cy] = centras(g); for (const v of g) { const c = (v.P2[0] - v.P1[0]) / v.L, s = (v.P2[1] - v.P1[1]) / v.L, Is = v.t * v.L ** 3 / 12, Iw = v.L * v.t ** 3 / 12, A = v.L * v.t; I[0] += Is * c * c + Iw * s * s + A * ((v.P1[0] + v.P2[0]) / 2 - cx) ** 2; I[1] += Is * s * s + Iw * c * c + A * ((v.P1[1] + v.P2[1]) / 2 - cy) ** 2; } } return I; }
/** Viršaus poslinkio daugiklis palyginti su atskiromis sienomis (tolygi vėjo apkrova): 1 – sąramos neveikia, ΣI/Iv – vientisas branduolys. */
export const sujungimoDaugiklis = (k2, x) => { if (!(x > 0.05)) return 1; const sech = 1 / Math.cosh(Math.min(x, 300)); return 1 - (1 / k2) * (1 - 4 / x ** 2 + (8 / x ** 4) * (sech + x * Math.tanh(x) - 1)); };
/** S – sienos ties durų aukščiu, L – sąramos (P1, P2, t, L, d – aukštis), h – aukšto aukštis, H – pastato. Grąžina { I, atskiru, vientiso, saramu }. */
export function branduolioStandumas(S, L, h, H) {
  const gr = grupuok(S), I0 = inercija(gr), kur = (q) => gr.findIndex((g) => g.some((w) => ikiAtkarpos(q, w.P1, w.P2) < 0.45)), rys = [];
  for (const s of L) { const a = kur(s.P1), b = kur(s.P2); if (a >= 0 && b >= 0 && a !== b) rys.push({ s, a, b }); }
  if (!rys.length) return { I: I0, atskiru: I0, vientiso: I0, saramu: 0 };
  // sąramos sujungtos grupės – vienas kūnas (plotas – tik sienų: sąrama per aukštį netęsiasi)
  const tev = gr.map((_, i) => i), sak = (i) => (tev[i] === i ? i : (tev[i] = sak(tev[i]))); for (const r of rys) tev[sak(r.a)] = sak(r.b);
  const kun = new Map(); gr.forEach((g, i) => { const k = sak(i); kun.set(k, [...(kun.get(k) || []), ...g]); }); const I1 = inercija([...kun.values()]), C = gr.map(centras);
  const I = [0, 1].map((ax) => { if (I1[ax] - I0[ax] < 1e-6 * I1[ax]) return I0[ax]; let a2 = 0; for (const { s, a, b } of rys) { const c = Math.abs(s.P2[ax] - s.P1[ax]) / s.L, Ie = 0.5 * s.t * s.d ** 3 / 12 / (1 + 2.88 * (s.d / s.L) ** 2) /* plyšiai 0,5 ir šlytis */; a2 += 12 * Ie * (C[a][ax] - C[b][ax]) ** 2 * c * c / (s.L ** 3 * h * I0[ax]); } const k2 = I1[ax] / (I1[ax] - I0[ax]); return I0[ax] / sujungimoDaugiklis(k2, Math.sqrt(k2 * a2) * H); });
  return { I, atskiru: I0, vientiso: I1, saramu: rys.length };
}
