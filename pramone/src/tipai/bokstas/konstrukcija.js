// Preliminari dangoraižio konstrukcija: apkrovos, kolonos, sijos, perdangos, branduolys, vėjas, poliai.
// NEPERŽIŪRĖTA KONSTRUKTORIAUS – tik pagalbinė priemonė. Vienetai: m, kN, MPa.
import { r3, riba } from './geom.js';

export const ZYMA = 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė';
export const NAUDINGOS = { biurai: 3, viesbutis: 2, butai: 2, vestibiulis: 5, prekyba: 5, apzvalga: 5, techninis: 7.5, parkingas: 2.5 }; // kN/m², EN 1991-1-1 kategorijų eilės dydis
export const SISTEMOS = [
  { v: 'auto', pav: 'Parinkti pagal aukštį' },
  { v: 'branduolys', pav: 'Gelžbetoninis branduolys ir kolonos' },
  { v: 'autrigeriai', pav: 'Branduolys su autrigeriais' },
  { v: 'vamzdis', pav: 'Vamzdis vamzdyje (tankios kolonos)' },
  { v: 'diagrid', pav: 'Įstrižinis fasado tinklas' },
];
// Fasado lenkiamojo standumo dalis, įtraukiama dirbti kartu su branduoliu (šlyties vėlavimas, autrigerių pasidavimas) – prielaida.
const FASADO_DALIS = { branduolys: 0.02, autrigeriai: 0.30, vamzdis: 0.42, diagrid: 0.65 };

// Plotai (cm²) ir plastiniai atsparumo momentai (cm³) – standartinių profilių lentelės.
const HEB = [['HEB200', 78.1], ['HEB240', 106], ['HEB300', 149], ['HEB360', 181], ['HEB400', 198], ['HEB500', 239], ['HEM300', 303]];
const IPE = [['IPE300', 628, 0.3], ['IPE360', 1019, 0.36], ['IPE400', 1307, 0.4], ['IPE450', 1702, 0.45], ['IPE500', 2194, 0.5], ['IPE550', 2787, 0.55], ['IPE600', 3512, 0.6], ['HEB600', 6425, 0.6], ['HEB700', 8327, 0.7], ['HEB800', 10230, 0.8], ['HEB900', 12580, 0.9], ['HEB1000', 14860, 1]];

/** Perdanga: storis pagal tarpatramį. */
export function perdanga(medziaga, L) {
  if (medziaga === 'plienas') return { rusis: 'Kompozitinė plokštė ant profiliuoto pakloto', t: 0.16, vid: 0.12, sija: true };
  // paprastai armuota: L/d ≤ 32 (LST EN 1992-1-1 7.4.2 su papildoma armatūra), d = t − 35 mm; virš 9 m – įtempta, ~L/34 (praktika)
  const ip = L > 9, t = riba(Math.ceil((ip ? L / 34 : L / 32 + 0.035) * 50 - 1e-6) / 50, ip ? 0.28 : 0.2, 0.36);
  return { rusis: ip ? 'Įtempta monolitinė plokštė' : 'Monolitinė plokštė', t, vid: t, sija: false };
}
const IPE_I = { IPE300: 8356, IPE360: 16270, IPE400: 23130, IPE450: 33740, IPE500: 48200, IPE550: 67120, IPE600: 92080, HEB600: 171000, HEB700: 256900, HEB800: 359100, HEB900: 494100, HEB1000: 644700 };   // cm⁴
/** Plienbetonio sija: lenkimas (bendras darbas su plokšte ×1,6) ir įlinkis L/250 (standumas ×1,9). q – skaičiuotinė apkrova kN/m². */
export function sija(L, zings, q) {
  const w = q * zings, M = (w * L * L) / 8, W = (M / (355e3 * 1.6)) * 1e6, I = ((5 * (w / 1.35) * L ** 3 * 250) / (384 * 210e6) / 1.9) * 1e8;
  const e = IPE.find((i) => i[1] >= W && IPE_I[i[0]] >= I) || IPE.at(-1);
  return { profilis: e[0], W: e[1], h: e[2], pakanka: W <= e[1] && I <= IPE_I[e[0]], M: Math.round(M) };
}
/** Kolonos skerspjūvis ašinei jėgai N (kN, ULS). */
const HEB_I = { HEB200: 5.07, HEB240: 6.08, HEB300: 7.58, HEB360: 7.49, HEB400: 7.4, HEB500: 7.27, HEM300: 8 };   // silpnosios ašies inercijos spindulys, cm
/** Klupdymo koeficientas χ, S355, kreivė c (LST EN 1993-1-1 6.3.1). */
const chi = (L, i) => { const l = L / i / 76.4, f = 0.5 * (1 + 0.49 * (l - 0.2) + l * l); return l <= 0.2 ? 1 : Math.min(1, 1 / (f + Math.sqrt(f * f - l * l))); };
/** @param {number} L klupdymo ilgis – aukščiausias tos kolonos aukštas, m */
export function kolona(N, medziaga, aukstu, L = 3.6) {
  if (medziaga === 'plienas') {
    const u = (A, i) => N / (A * 355e3 * 0.9 * chi(L, i)), eil = HEB.map(([p, A]) => ({ p, A: A / 1e4, i: HEB_I[p] / 100 })).find((q) => u(q.A, q.i) <= 1);   // 10 % atsarga lenkimui
    if (eil) return { profilis: eil.p, a: Number(eil.p.slice(3)) / 1000 > 0.3 ? 0.4 : 0.3, medz: 'plienas-S355', A: eil.A, panaud: r3(u(eil.A, eil.i)) };
    for (let b = 0.4; b <= 1.6001; b += 0.1) for (let t = 0.02; t <= Math.min(0.1, b / 8) + 1e-9; t += 0.005) { const A = 4 * (b - t) * t, i = (b - t) / Math.sqrt(6); if (u(A, i) <= 1) return { profilis: `SHS${Math.round(b * 1000)}x${Math.round(t * 1000)}`, a: r3(b), medz: 'plienas-S355', A: r3(A), panaud: r3(u(A, i)) }; }
    return { profilis: 'SHS1600x100', a: 1.6, medz: 'plienas-S355', A: 0.6, panaud: r3(u(0.6, 0.61)) };
  }
  // gelžbetonis: Φ pagal LST EN 1992-1-1 12.6.5.2, armavimas 2,5 %, 8 % atsarga
  const fck = aukstu > 45 ? 60 : aukstu > 18 ? 50 : 35, sig = (fck / 1.5) * 0.975 + 0.025 * 435;
  for (let a = 0.35; ; a = r3(a + 0.05)) { const ek = 1 - (2 * Math.max(0.02, L / 400)) / a, Fi = Math.min(ek, 1.14 * ek - (0.02 * L) / a), R = Math.max(0.05, Fi) * a * a * sig * 1000 * 0.92; if (R >= N || a > 2.6) return { a, medz: `gelzbetonis-C${fck}`, A: r3(a * a), panaud: r3(N / R) }; }
}

/** Vėjas pagal EN 1991-1-4: qp(z). vb – m/s, vietovė 0–IV. */
const VIETOVES = { I: [0.01, 1], II: [0.05, 2], III: [0.3, 5], IV: [1, 10] };
export function qp(z, vb = 24, vietove = 'III') {
  const [z0, zmin] = VIETOVES[vietove], kr = 0.19 * (z0 / 0.05) ** 0.07, zz = Math.max(z, zmin), ln = Math.log(zz / z0), vm = kr * ln * vb;
  return ((1 + 7 / ln) * 0.5 * 1.25 * vm * vm) / 1000;            // kN/m²
}
/** Pagrindo jėgos: aukštai [{z,h,B}] – B plotis statmenai vėjui. */
export function vejas(aukstai, { vb, vietove, cf = 1.3 }) {
  let V = 0, M = 0; const jegos = [];
  for (const a of aukstai) { const F = cf * qp(a.z + a.h / 2, vb, vietove) * a.B * a.h; V += F; M += F * (a.z + a.h / 2); jegos.push(F); }
  return { V, M, jegos };
}
/** Viršaus poslinkis gembei su kintamu EI (integruojama kreivė); jegos – per aukštą. */
export function poslinkis(aukstai, jegos, EI) {
  let Q = 0, M = 0; const m = new Array(aukstai.length);
  for (let i = aukstai.length - 1; i >= 0; i--) { m[i] = M + Q * aukstai[i].h + (jegos[i] * aukstai[i].h) / 2; Q += jegos[i]; M = m[i]; }
  let f = 0, d = 0, dmax = 0;
  aukstai.forEach((a, i) => { const f1 = f + (m[i] / EI(i)) * a.h; const dd = ((f + f1) / 2) * a.h; d += dd; dmax = Math.max(dmax, dd / a.h); f = f1; });
  return { virsuje: d, aukste: dmax };
}
/** Branduolio inercija abiem kryptimis: išorinės sienos t, vidinės 0,25, durų ir koridorių angų nuostolis 0,6 (prielaida – tikslinama erdviniu modeliu). */
export function branduolioInercija(br, t) {
  const W = br.w + t, G = br.g + t, sk = br.moduliai.length;
  const Ix = (W * G ** 3 - (W - 2 * t) * (G - 2 * t) ** 3) / 12 + Math.max(2, sk - 2) * 0.25 * (br.eilG ** 3 / 12 + br.eilG * ((br.g - br.eilG) / 2) ** 2) * 0.6;
  const Iy = (G * W ** 3 - (G - 2 * t) * (W - 2 * t) ** 3) / 12 + 2 * 0.25 * (W ** 3 / 12) * 0.6;
  return { x: Ix * 0.6, y: Iy * 0.6, A: 2 * t * (W + G - 2 * t) + (sk * br.eilG + 2 * br.w) * 0.25 * 0.8 };
}

/**
 * Bendras skaičiavimas. d = { aukstai:[{nr,z,h,B:{x,y},plotas,paskirtis}], br, kolonos:[{x,y,…}], medziaga, sistema, vb, vietove, svoris:N kN }
 */
/**
 * Bendras stabilumas FV,Ed / FV,B, padalytas iš 0,33 (LST EN 1992-1-1 5.8.3.3 principas), kryptims [y, x]: ≤ 1 – pakanka.
 * I – išorinės branduolio sienos ir vidinės sienos (jų dalis ∝ W·G³, suderinta su sudėtų sienų skaičiavimu ±10 %); gelžbetonio perimetro rėmas prideda standumo ∝ gylis·H².
 * Svoris × 1,47 (1,27 – plieno karkasas iki 60 aukštų): tikrasis svoris su kolonomis ir branduolio sienomis, palyginti su preliminariu.
 */
function stabilumoSantykis(d, H, t) {
  const n = d.aukstai.length, W = d.br.w, G = d.br.g, O = (b, h) => (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12, c = n > 50 ? 0.0115 : 0.0055, a = d.aukstai[Math.floor(n * 0.25)];
  const rem = (D) => (d.sistema === 'vamzdis' && d.medziaga !== 'plienas' ? REMO * D * H * H : 0), F = d.svoris * (d.medziaga === 'plienas' && n <= 60 ? 1.27 : 1.47) * 1.33;
  return [[O(W, G) + c * G ** 3 * W, a.By], [O(G, W) + c * W ** 3 * G, a.Bx]].map(([I, D]) => r3((F * H * H) / (0.33 * 3.1 * (n / (n + 1.6)) * 30e6 * (I + rem(D)))));
}
const REMO = 0.0013, STAB_RIBA = 0.87;   // 13 % atsarga įverčio netikslumui
export function stabilumas(d) {
  const H = d.aukstai.at(-1).z + d.aukstai.at(-1).h, E = 18.5e6;    // supleišėjusio C50 branduolio modulis 0,5·Ecm, kN/m² (Ecm – LST EN 1992-1-1 3.1 lentelė; 0,5 – projektavimo praktika)
  const Ax = vejas(d.aukstai.map((a) => ({ ...a, B: a.Bx })), d), Ay = vejas(d.aukstai.map((a) => ({ ...a, B: a.By })), d);
  // Ax: vėjas išilgai y (plotis x) – lenkia apie x ašį; Ay: vėjas išilgai x
  const fas = (kr) => d.krastoKolonos.reduce((s, k) => s + k.A * k[kr] ** 2, 0) * (d.medziaga === 'plienas' ? 210e6 * 0.3 : 26e6) * FASADO_DALIS[d.sistema];
  const n = d.aukstai.length; let t = 0.3, rez;
  for (; t <= 1.2001; t += 0.05) {
    const I = branduolioInercija(d.br, t), Iv = branduolioInercija(d.br, Math.max(0.3, t * 0.5));
    const maz = (i) => 1 - 0.75 * (i / n);
    const EIx = (i) => E * (I.x + (Iv.x - I.x) * (i / n)) + fas('y') * maz(i), EIy = (i) => E * (I.y + (Iv.y - I.y) * (i / n)) + fas('x') * maz(i);
    const px = poslinkis(d.aukstai, Ax.jegos, EIx), py = poslinkis(d.aukstai, Ay.jegos, EIy);
    // šlytis branduolio sienelėse ir antros eilės poveikis (svoris ant išlinkusio bokšto; Ncr ≈ 7,84·EI/H² tolygiai apkrautai gembei)
    for (const [q, A, b, EI] of [[px, Ax, d.br.g, EIx], [py, Ay, d.br.w, EIy]]) { let Q = 0, sl = 0; for (let i = n - 1; i >= 0; i--) { Q += A.jegos[i]; sl += ((Q - A.jegos[i] / 2) * d.aukstai[i].h) / ((E / 2.4) * 2 * b * t * 0.7); } const k = 1 / (1 - Math.min(0.75, (d.svoris * H * H) / (7.84 * EI(n * 0.3)))); q.virsuje = (q.virsuje + sl * (1 - 0.5 * (FASADO_DALIS[d.sistema] || 0))) * k; q.aukste *= k; q.k2 = r3(k); }
    const Nbr = d.svoris * 0.45, sig = (Nbr * 1.35) / I.A / 1000;   // MPa
    const daliaB = (E * I.x) / (E * I.x + fas('y')), e = (Ax.M * daliaB) / Nbr, ribaE = I.x / (I.A * ((d.br.g + t) / 2));
    rez = { t: r3(t), tVirs: r3(Math.max(0.3, Math.ceil(t * 10) / 20)), posl: { y: px.virsuje, x: py.virsuje }, posA: Math.max(px.aukste, py.aukste), k2: Math.max(px.k2, py.k2), sig, e, ribaE, I };
    rez.stab = stabilumoSantykis(d, H, t);
    if (Math.max(px.virsuje, py.virsuje) <= H / 500 && rez.posA <= 1 / 400 && sig <= 0.45 * (50 / 1.5) + 4 && Math.max(...rez.stab) <= STAB_RIBA) break;
  }
  const dmax = Math.max(rez.posl.x, rez.posl.y), f1 = 46 / H;      // EN 1991-1-4 F priedo apytikslė formulė
  const slankumas = H / Math.min(Math.min(...d.aukstai.slice(0, Math.ceil(n / 2)).map((a) => Math.min(a.Bx, a.By))), 1e9);
  return { ...rez, t: Math.min(rez.t, 1.2), H: r3(H), sistema: d.sistema, vejas: { Vx: Math.round(Ax.V), Mx: Math.round(Ax.M), Vy: Math.round(Ay.V), My: Math.round(Ay.M), qpVirs: r3(qp(H, d.vb, d.vietove)) },
    poslinkis: r3(dmax), riba: r3(H / 500), santykis: Math.round(H / dmax), pakanka: dmax <= H / 500 && rez.posA <= 1 / 400, stabilu: Math.max(...rez.stab) <= STAB_RIBA, kilnojimas: rez.e > rez.ribaE * 1.6, f1: r3(f1), slankumas: r3(slankumas) };
}
export function parinkSistema(p, aukstu) {
  if (p.sistema && p.sistema !== 'auto') return p.sistema;
  return aukstu <= 30 ? 'branduolys' : aukstu <= 60 ? 'autrigeriai' : 'vamzdis';
}

// Gręžtinių polių laikomosios galios prielaidos (kPa); tikslias duoda geologiniai tyrimai.
export const GRUNTAI = { silpnas: { qb: 1800, qs: 45, pav: 'Silpnas (dumblas, purus smėlis)' }, vidutinis: { qb: 3500, qs: 75, pav: 'Vidutinis (smėlis, priemolis)' }, stiprus: { qb: 6000, qs: 110, pav: 'Stiprus (tankus smėlis, moreninis priemolis)' } };
/** Atsargios prielaidos, kol nėra geologinių tyrimų (kPa). */
export const ATSARGUS = { qb: 2500, qs: 70 };
/** Poliai: N kN (charakteristinė), plotas – rostverko stačiakampis. NEd kN – skaičiuotinė apkrova pagal tikrą konstrukcijų svorį. Grąžina skersmenį, ilgį, tinklelį. */
export function poliai(N, bounds, grunt, M = 0, NEd = 0) {
  const g = GRUNTAI[grunt] || GRUNTAI.vidutinis; let ger = null;
  const W = bounds.x1 - bounds.x0, G = bounds.y1 - bounds.y0;
  // žemiems – trumpi poliai, aukštiems – ilgi: mažiau polių, sluoksniai gilesni
  const Dmin = N > 6e5 ? 1.2 : N > 2.5e5 ? 0.9 : 0.6, Lmin = N > 3.5e6 ? 40 : N > 6e5 ? 28 : N > 2.5e5 ? 20 : 12;
  for (const D of [0.6, 0.75, 0.9, 1.2, 1.5, 1.8]) if (D >= Dmin) for (let L = Lmin; L <= 68; L += 4) {
    const R = ((Math.PI * D * D) / 4 * g.qb + Math.PI * D * L * g.qs) / 1.9;
    // kol nėra geologinių tyrimų, polių skaičius negali būti mažesnis, nei reikėtų su atsargiomis bendromis prielaidomis (qb 2500, qs 70 kPa, γ 1,2): „stiprus“ gruntas leidžia taupyti tik iki šios ribos
    const Rats = ((Math.PI * D * D) / 4 * ATSARGUS.qb + Math.PI * D * L * ATSARGUS.qs) / 1.2;
    const reikia = Math.max(Math.ceil((N * (N > 3.5e6 ? 1.3 : 1.12) + (M * 6) / Math.min(W, G) * 0.35) / R), Math.ceil((NEd * 1.06) / Rats)), zi = 2.75 * D;
    const nx = Math.floor((W - 2 * D) / zi) + 1, ny = Math.floor((G - 2 * D) / zi) + 1; if (nx < 2 || ny < 2 || nx * ny < reikia) continue;
    const turis = (reikia * Math.PI * D * D * L) / 4 + reikia * 1.5; if (!ger || turis < ger.turis) ger = { D, L, R: Math.round(R), reikia, nx, ny, turis };
  }
  if (!ger) { const D = 1.8, L = 68, R = ((Math.PI * D * D) / 4 * g.qb + Math.PI * D * L * g.qs) / 1.9, nx = Math.max(2, Math.floor((W - 2 * D) / 4.95) + 1), ny = Math.max(2, Math.floor((G - 2 * D) / 4.95) + 1); ger = { D, L, R: Math.round(R), reikia: Math.ceil((N * 1.12) / R), nx, ny, nepakanka: nx * ny < Math.ceil((N * 1.12) / R) }; }
  // tinklelis kuo arčiau reikiamo skaičiaus
  let best = null;
  for (let a = 2; a <= ger.nx; a++) for (let b = 2; b <= ger.ny; b++) if (a * b >= Math.min(ger.reikia, ger.nx * ger.ny)) { const s = a * b * 1000 + Math.abs(a / b - W / G); if (!best || s < best.s) best = { s, a, b }; }
  const t = []; for (let i = 0; i < best.a; i++) for (let j = 0; j < best.b; j++) t.push([r3(bounds.x0 + ger.D + ((W - 2 * ger.D) * i) / (best.a - 1)), r3(bounds.y0 + ger.D + ((G - 2 * ger.D) * j) / (best.b - 1))]);
  return { ...ger, taskai: t, skaicius: t.length, pakanka: !ger.nepakanka };
}
