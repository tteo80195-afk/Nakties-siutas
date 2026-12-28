// Plieno ir klijuotos medienos karkasai: profiliai, 2D rėmų skaičiuoklė (standumų metodas), preliminarus skerspjūvių parinkimas.
// Gryna logika – be DOM ir three. Vienetai: m, kN, kNm; profilių matmenys – mm.
// Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.

/* ───────────── Profiliai ───────────── */
// [h, b, tw, tf, r, nominali masė kg/m] – EN 10365 karštai valcuoti profiliai; masė naudojama kryžminei patikrai (testas).
const DVITEJAI = {
  IPE80: [80, 46, 3.8, 5.2, 5, 6], IPE100: [100, 55, 4.1, 5.7, 7, 8.1], IPE120: [120, 64, 4.4, 6.3, 7, 10.4], IPE140: [140, 73, 4.7, 6.9, 7, 12.9],
  IPE160: [160, 82, 5, 7.4, 9, 15.8], IPE180: [180, 91, 5.3, 8, 9, 18.8], IPE200: [200, 100, 5.6, 8.5, 12, 22.4], IPE220: [220, 110, 5.9, 9.2, 12, 26.2],
  IPE240: [240, 120, 6.2, 9.8, 15, 30.7], IPE270: [270, 135, 6.6, 10.2, 15, 36.1], IPE300: [300, 150, 7.1, 10.7, 15, 42.2], IPE330: [330, 160, 7.5, 11.5, 18, 49.1],
  IPE360: [360, 170, 8, 12.7, 18, 57.1], IPE400: [400, 180, 8.6, 13.5, 21, 66.3], IPE450: [450, 190, 9.4, 14.6, 21, 77.6], IPE500: [500, 200, 10.2, 16, 21, 90.7],
  IPE550: [550, 210, 11.1, 17.2, 24, 105.5], IPE600: [600, 220, 12, 19, 24, 122.4],
  HEA100: [96, 100, 5, 8, 12, 16.7], HEA120: [114, 120, 5, 8, 12, 19.9], HEA140: [133, 140, 5.5, 8.5, 12, 24.7], HEA160: [152, 160, 6, 9, 15, 30.4],
  HEA180: [171, 180, 6, 9.5, 15, 35.5], HEA200: [190, 200, 6.5, 10, 18, 42.3], HEA220: [210, 220, 7, 11, 18, 50.5], HEA240: [230, 240, 7.5, 12, 21, 60.3],
  HEA260: [250, 260, 7.5, 12.5, 24, 68.2], HEA280: [270, 280, 8, 13, 24, 76.4], HEA300: [290, 300, 8.5, 14, 27, 88.3], HEA320: [310, 300, 9, 15.5, 27, 97.6],
  HEA340: [330, 300, 9.5, 16.5, 27, 104.8], HEA360: [350, 300, 10, 17.5, 27, 112.1], HEA400: [390, 300, 11, 19, 27, 124.8], HEA450: [440, 300, 11.5, 21, 27, 139.8],
  HEA500: [490, 300, 12, 23, 27, 155.1], HEA550: [540, 300, 12.5, 24, 27, 166.2], HEA600: [590, 300, 13, 25, 27, 177.8], HEA650: [640, 300, 13.5, 26, 27, 189.7],
  HEA700: [690, 300, 14.5, 27, 27, 204.5], HEA800: [790, 300, 15, 28, 30, 224.4], HEA900: [890, 300, 16, 30, 30, 251.6], HEA1000: [990, 300, 16.5, 31, 30, 272.3],
  HEB100: [100, 100, 6, 10, 12, 20.4], HEB120: [120, 120, 6.5, 11, 12, 26.7], HEB140: [140, 140, 7, 12, 12, 33.7], HEB160: [160, 160, 8, 13, 15, 42.6],
  HEB180: [180, 180, 8.5, 14, 15, 51.2], HEB200: [200, 200, 9, 15, 18, 61.3], HEB220: [220, 220, 9.5, 16, 18, 71.5], HEB240: [240, 240, 10, 17, 21, 83.2],
  HEB260: [260, 260, 10, 17.5, 24, 93], HEB280: [280, 280, 10.5, 18, 24, 103.1], HEB300: [300, 300, 11, 19, 27, 117], HEB320: [320, 300, 11.5, 20.5, 27, 126.7],
  HEB340: [340, 300, 12, 21.5, 27, 134.2], HEB360: [360, 300, 12.5, 22.5, 27, 141.8], HEB400: [400, 300, 13.5, 24, 27, 155.3], HEB450: [450, 300, 14, 26, 27, 171.1],
  HEB500: [500, 300, 14.5, 28, 27, 187.3], HEB550: [550, 300, 15, 29, 27, 199.4], HEB600: [600, 300, 15.5, 30, 27, 211.9], HEB650: [650, 300, 16, 31, 27, 224.8],
  HEB700: [700, 300, 17, 32, 27, 240.5], HEB800: [800, 300, 17.5, 33, 30, 262.3], HEB900: [900, 300, 18.5, 35, 30, 291.5], HEB1000: [1000, 300, 19, 36, 30, 314],
};
const KVADRATAI = [[60, 4], [70, 4], [80, 4], [80, 5], [90, 5], [100, 5], [100, 6], [120, 5], [120, 6], [120, 8], [140, 6], [140, 8], [150, 8], [160, 8], [160, 10],
  [180, 8], [180, 10], [200, 8], [200, 10], [200, 12.5], [220, 10], [250, 10], [250, 12.5], [300, 10], [300, 12.5], [350, 12.5], [350, 16], [400, 16]];
const PLIENAS = 7850, E = 210e6;                      // kg/m³, kN/m²

const talpykla = new Map();
/** Profilio geometrija ir rodikliai SI vienetais: A m², Iy, Iz m⁴, Wpl, Wel m³, iy, iz m, h, b m, mase kg/m. */
export function profilis(id) {
  if (talpykla.has(id)) return talpykla.get(id);
  let r;
  const d = DVITEJAI[id];
  if (d) r = dvitejis(id, ...d);
  else if (/^(SHS|RHS)/.test(id)) {
    const s = id.slice(3).split('x').map(Number);
    r = s.length === 3 ? vamzdis(id, s[0], s[1], s[2]) : vamzdis(id, s[0], s[0], s[1]);
  } else if (/^CHS/.test(id)) {
    const [D, t] = id.slice(3).split('x').map((v) => v / 1000), di = D - 2 * t;
    const A = Math.PI / 4 * (D * D - di * di), I = Math.PI / 64 * (D ** 4 - di ** 4);
    r = { id, rusis: 'CHS', h: D, b: D, tw: t, tf: t, A, Iy: I, Iz: I, Wel: 2 * I / D, Wpl: (D ** 3 - di ** 3) / 6, mase: A * PLIENAS };
  } else if (/^D\d/.test(id)) {
    const D = id.slice(1) / 1000, A = Math.PI / 4 * D * D, I = Math.PI / 64 * D ** 4;
    r = { id, rusis: 'D', h: D, b: D, tw: D, tf: D, A, Iy: I, Iz: I, Wel: 2 * I / D, Wpl: D ** 3 / 6, mase: A * PLIENAS };
  } else if (/^WI/.test(id)) {                          // suvirintas dvitėjis WI h x b x tw x tf
    const [h, b, tw, tf] = id.slice(2).split('x').map(Number);
    r = dvitejis(id, h, b, tw, tf, 0);
  } else if (/^\d+x\d+$/.test(id)) {                    // stačiakampis (klijuota mediena, betonas): b x h
    const [b, h] = id.split('x').map((v) => v / 1000);
    r = { id, rusis: 'staciakampis', h, b, tw: b, tf: h, A: b * h, Iy: b * h ** 3 / 12, Iz: h * b ** 3 / 12, Wel: b * h * h / 6, Wpl: b * h * h / 4, mase: b * h * 460 };
  } else throw new Error('Nežinomas profilis ' + id);
  r.iy = Math.sqrt(r.Iy / r.A); r.iz = Math.sqrt(r.Iz / r.A);
  talpykla.set(id, r);
  return r;
}
function dvitejis(id, h, b, tw, tf, r, nominali) {
  [h, b, tw, tf, r] = [h, b, tw, tf, r].map((v) => v / 1000);
  const hw = h - 2 * tf, Ar = (4 - Math.PI) * r * r;     // keturi užapvalinimai kartu
  const A = 2 * b * tf + hw * tw + Ar;
  const zr = hw / 2 - 0.2234 * r;                        // užapvalinimo svorio centras
  const Iy = (b * h ** 3 - (b - tw) * hw ** 3) / 12 + Ar * zr * zr;
  const Iz = 2 * tf * b ** 3 / 12 + hw * tw ** 3 / 12 + Ar * (tw / 2 + 0.2234 * r) ** 2;
  const Wpl = b * tf * (h - tf) + tw * hw * hw / 4 + Ar * zr;
  return { id, rusis: 'I', h, b, tw, tf, r, A, Iy, Iz, Wel: 2 * Iy / h, Wpl, mase: A * PLIENAS, nominali };
}
function vamzdis(id, h, b, t) {
  [h, b, t] = [h, b, t].map((v) => v / 1000);
  const A = 2 * t * (h + b - 2 * t) * 0.985;
  const Iy = (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12 * 0.97, Iz = (h * b ** 3 - (h - 2 * t) * (b - 2 * t) ** 3) / 12 * 0.97;
  return { id, rusis: 'SHS', h, b, tw: t, tf: t, A, Iy, Iz, Wel: 2 * Iy / h, Wpl: (b * h * h - (b - 2 * t) * (h - 2 * t) ** 2) / 4 * 0.97, mase: A * PLIENAS };
}
const eile = (re) => Object.keys(DVITEJAI).filter((k) => re.test(k));
export const EILES = {
  rygelis: [...eile(/^IPE/), 'HEA650', 'HEA700', 'HEA800', 'HEA900', 'HEA1000', 'HEB900', 'HEB1000'],
  kolona: [...eile(/^HEA/).filter((k) => +k.slice(3) >= 160), 'HEB900', 'HEB1000'],
  juosta: [...eile(/^HEA/).filter((k) => +k.slice(3) <= 400 && +k.slice(3) >= 100), ...eile(/^HEB/).filter((k) => +k.slice(3) >= 400)],
  tinklelis: KVADRATAI.map(([a, t]) => `SHS${a}x${t}`),
  ilginis: eile(/^IPE/),
  pokranine: [...eile(/^HEA/).filter((k) => +k.slice(3) >= 200), 'HEB900', 'HEB1000'],
  klijuota: [[160, 600], [160, 720], [180, 840], [200, 960], [200, 1080], [220, 1200], [220, 1360], [240, 1520], [240, 1680], [260, 1840], [280, 2000]].map((s) => s.join('x')),
};

/* ───────────── Rėmų skaičiuoklė (plokščias uždavinys) ───────────── */
/**
 * mazgai: [{x,z, ux?,uz?,fi?}] – true = įtvirtinta; strypai: [{a,b,A,I,E?,tik?:'asinis'}]
 * apkrovos: { mazgu:[{n,Fx,Fz,M}], strypu:[{s,qx,qz}] } – qz teigiama žemyn, kN ilgio metrui (išilgai strypo)
 * Grąžina po rezultatą kiekvienam apkrovų atvejui: { u, N, Ma, Mb, Mv, reakcijos }.
 */
export function skaiciuokRema(mazgai, strypai, atvejai) {
  const n = mazgai.length, tvarka = mazgai.map((_, i) => i).sort((i, j) => mazgai[i].x - mazgai[j].x || mazgai[i].z - mazgai[j].z);
  const vieta = new Int32Array(n); tvarka.forEach((i, k) => { vieta[i] = k; });
  let juosta = 3;
  for (const s of strypai) juosta = Math.max(juosta, (Math.abs(vieta[s.a] - vieta[s.b]) + 1) * 3);
  const N3 = n * 3, K = new Float64Array(N3 * juosta);         // apatinė juosta: K[i*juosta + (i-j)]
  const ded = (i, j, v) => { if (i >= j) K[i * juosta + (i - j)] += v; };
  const G = strypai.map((s) => {
    const a = mazgai[s.a], b = mazgai[s.b], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), c = dx / L, d = dz / L;
    const e = s.E || E, EA = e * s.A / L, EI = s.tik === 'asinis' ? 0 : e * s.I;
    const k1 = 12 * EI / L ** 3, k2 = 6 * EI / L ** 2, k3 = 4 * EI / L, k4 = 2 * EI / L;
    const kl = [[EA, 0, 0, -EA, 0, 0], [0, k1, k2, 0, -k1, k2], [0, k2, k3, 0, -k2, k4], [-EA, 0, 0, EA, 0, 0], [0, -k1, -k2, 0, k1, -k2], [0, k2, k4, 0, -k2, k3]];
    const T = [[c, d, 0, 0, 0, 0], [-d, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, d, 0], [0, 0, 0, -d, c, 0], [0, 0, 0, 0, 0, 1]];
    // kt = kl·T ir Tᵀ·kt – T blokinė, todėl užtenka dviejų stulpelių
    const kt = kl.map((r) => [r[0] * c - r[1] * d, r[0] * d + r[1] * c, r[2], r[3] * c - r[4] * d, r[3] * d + r[4] * c, r[5]]);
    const g = [vieta[s.a] * 3, vieta[s.a] * 3 + 1, vieta[s.a] * 3 + 2, vieta[s.b] * 3, vieta[s.b] * 3 + 1, vieta[s.b] * 3 + 2];
    for (let j = 0; j < 6; j++) for (const o of [0, 3]) { ded(g[o], g[j], c * kt[o][j] - d * kt[o + 1][j]); ded(g[o + 1], g[j], d * kt[o][j] + c * kt[o + 1][j]); ded(g[o + 2], g[j], kt[o + 2][j]); }
    return { L, c, d, kt, T, g };
  });
  const DID = 1e13;
  mazgai.forEach((m, i) => { const p = vieta[i] * 3; if (m.ux) ded(p, p, DID); if (m.uz) ded(p + 1, p + 1, DID); if (m.fi) ded(p + 2, p + 2, DID); });
  for (let i = 0; i < N3; i++) if (K[i * juosta] < 1e-6) K[i * juosta] += 1;    // sukimasis lankstiniame mazge
  // Choleckio skaidymas juostoje; nuliai prieš pirmą eilutės narį (gaubtinė) praleidžiami
  const pirm = new Int32Array(N3); for (let i = 0; i < N3; i++) { let j = i < juosta ? 0 : i - juosta + 1; while (j < i && K[i * juosta + i - j] === 0) j++; pirm[i] = j; }
  for (let i = 0; i < N3; i++) { const ii = i * juosta + i, pi = pirm[i]; for (let j = pi; j <= i; j++) {
    let s = K[ii - j]; const jj = j * juosta + j, pj = pirm[j];
    for (let k = pi > pj ? pi : pj; k < j; k++) s -= K[ii - k] * K[jj - k];
    if (i === j) { if (!(s > 0)) return null; K[i * juosta] = Math.sqrt(s); } else K[ii - j] = s / K[j * juosta];
  } }
  return atvejai.map((ap) => {
    const F = new Float64Array(N3), galai = strypai.map(() => null);
    for (const m of ap.mazgu || []) { const p = vieta[m.n] * 3; F[p] += m.Fx || 0; F[p + 1] += m.Fz || 0; F[p + 2] += m.M || 0; }
    for (const q of ap.strypu || []) {
      const g = G[q.s], qx = q.qx || 0, qz = -(q.qz || 0);
      const w = -qx * g.d + qz * g.c, p = qx * g.c + qz * g.d, asinis = strypai[q.s].tik === 'asinis';
      const f = [p * g.L / 2, w * g.L / 2, asinis ? 0 : w * g.L ** 2 / 12, p * g.L / 2, w * g.L / 2, asinis ? 0 : -w * g.L ** 2 / 12];
      const se = galai[q.s] || (galai[q.s] = { f: [0, 0, 0, 0, 0, 0], w: 0 });
      f.forEach((v, i) => { se.f[i] += v; }); se.w += w;
      for (let i = 0; i < 6; i++) { let v = 0; for (let m = 0; m < 6; m++) v += g.T[m][i] * f[m]; F[g.g[i]] += v; }
    }
    const u = F.slice();
    for (let i = 0; i < N3; i++) { let s = u[i]; const ii = i * juosta + i; for (let k = pirm[i]; k < i; k++) s -= K[ii - k] * u[k]; u[i] = s / K[i * juosta]; }
    for (let i = N3 - 1; i >= 0; i--) { const v = u[i] /= K[i * juosta], ii = i * juosta + i; for (let k = pirm[i]; k < i; k++) u[k] -= K[ii - k] * v; }
    const N = [], Ma = [], Mb = [], Mv = [];
    strypai.forEach((s, i) => {
      const g = G[i], ug = g.g.map((k) => u[k]), f = g.kt.map((r) => r.reduce((q, v, m) => q + v * ug[m], 0));
      const ga = galai[i]; if (ga) ga.f.forEach((v, k) => { f[k] -= v; });
      N.push((f[3] - f[0]) / 2); Ma.push(-f[2]); Mb.push(f[5]);          // N > 0 – tempimas
      Mv.push((-f[2] + f[5]) / 2 - (ga ? ga.w * g.L ** 2 / 8 : 0));
    });
    const reakcijos = mazgai.map((m, i) => { const p = vieta[i] * 3; return (m.ux || m.uz) ? { n: i, Fx: m.ux ? -DID * u[p] : 0, Fz: m.uz ? -DID * u[p + 1] : 0, M: m.fi ? -DID * u[p + 2] : 0 } : null; }).filter(Boolean);
    return { u: mazgai.map((_, i) => [u[vieta[i] * 3], u[vieta[i] * 3 + 1]]), N, Ma, Mb, Mv, reakcijos };
  });
}

/* ───────────── Apkrovos ───────────── */
// Reikšmės ir jų šaltinis – normų lentelėje; be patvirtinto šaltinio rodoma „tikslinama“.
export const SNIEGAS = { I: 1.2, II: 1.6 };          // kN/m² ant žemės, STR 2.05.04:2003
export const VEJAS = { I: 24, II: 28, III: 32 };      // m/s
export function vejoSlegis(z, v = 24) {
  const h = Math.max(4, z), l = Math.log(h / 0.05), cr = 0.19 * l;      // II vietovės kategorija (LST EN 1991-1-4)
  return 0.5 * 1.25e-3 * v * v * (1 + 7 / l) * cr * cr;
}

/* ───────────── Strypo atsparumas ───────────── */
const klupdymas = (lam, a) => { const f = 0.5 * (1 + a * (lam - 0.2) + lam * lam); return lam <= 0.2 ? 1 : Math.min(1, 1 / (f + Math.sqrt(f * f - lam * lam))); };
/** Panaudojimas (≤ 1) pagal supaprastintą EN 1993-1-1 6.3.3 / EN 1995-1-1 6.3 sąveiką. fy kN/m². */
export function panaudojimas(p, N, M, Ly, Lz, fy = 355e3) {
  M = Math.abs(M);
  if (p.rusis === 'staciakampis') {                    // GL28h, kmod 0,8, γM 1,25
    const fm = 28e3 * 0.8 / 1.25, fc = 28e3 * 0.8 / 1.25, ft = 22.3e3 * 0.8 / 1.25;
    if (N >= 0) return N / p.A / ft + M / p.Wel / fm;
    const k = (L, i) => { const l = L / i / Math.PI * Math.sqrt(28e3 / 10.5e6), q = 0.5 * (1 + 0.1 * (l - 0.3) + l * l); return l < 0.3 ? 1 : 1 / (q + Math.sqrt(q * q - l * l)); };
    return -N / p.A / fc / Math.min(k(Ly, p.iy), k(Lz, p.iz)) + M / p.Wel / fm;
  }
  if (N >= 0) return N / (p.A * fy) + M / (p.Wpl * fy);
  const e = Math.PI * Math.sqrt(E / fy), a = p.rusis === 'I' ? [0.34, 0.49] : [0.34, 0.34];
  const ly = Ly / p.iy / e, lz = Lz / p.iz / e, cy = klupdymas(ly, a[0]), cz = klupdymas(lz, a[1]);
  const n = -N / (cy * p.A * fy), kyy = Math.min(1.8, 1 + Math.min(1, Math.max(0, ly - 0.2)) * n);
  const lt = p.rusis === 'I' ? klupdymas(Math.max(0.2, lz * 0.8), 0.34) : 1;
  const lam = Math.max(Ly / p.iy, Lz / p.iz);
  return Math.max(-N / (Math.min(cy, cz) * p.A * fy) + kyy * M / (lt * p.Wpl * fy), lam / 200);
}

/* ───────────── Skersinis rėmas ───────────── */
/**
 * Skersinis pastato rėmas: geometrija, įrąžos ir parinkti profiliai.
 * p: { karkasas:'reminis'|'santvarinis'|'arkinis', tarpatramis, navos, aukstis (laisvas, iki rygelio apačios; arkai – ties viduriu),
 *      nuolydis (%), zingsnis, forma ('trapecine'|'lygiagreti'|'lenkta'), medziaga ('plienas'|'klijuota'), sniegas, vejas, nuolatine (kN/m²),
 *      vidinisSlegis, kranas:{ keliamoji t, zBegio } | null }
 * z = 0 – grindų viršus. x = 0 – rėmo vidurys.
 */
const remuAtm = new Map();
export function rema(p) {
  const r = JSON.stringify(p); let v = remuAtm.get(r);
  if (!v) { v = remaSkaiciuok(p); if (remuAtm.size > 60) remuAtm.delete(remuAtm.keys().next().value); remuAtm.set(r, v); }
  return v;
}
function remaSkaiciuok(p) {
  const g = p.karkasas === 'arkinis' ? arkosGeom(p) : p.karkasas === 'santvarinis' ? santvarosGeom(p) : reminioGeom(p);
  const { mazgai, strypai } = g;
  const s = 0.8 * (SNIEGAS[p.sniegas] || 1.6) * (p.navos > 1 ? 1.15 : 1), q = vejoSlegis(g.virsusMax + (p.grindys || 0), VEJAS[p.vejas] || 24), a = p.zingsnis;
  const cpi = p.vidinisSlegis ?? 0.2, nuol = p.nuolatine ?? 0.45;
  const stogo = strypai.map((e, i) => [e, i]).filter(([e]) => e.stogas), sienos = strypai.map((e, i) => [e, i]).filter(([e]) => e.siena);
  const horiz = (e) => { const A = mazgai[e.a], B = mazgai[e.b]; return Math.abs(B.x - A.x) / Math.hypot(B.x - A.x, B.z - A.z); };
  const normal = (e, sl) => { const A = mazgai[e.a], B = mazgai[e.b], L = Math.hypot(B.x - A.x, B.z - A.z); let nx = -(B.z - A.z) / L, nz = (B.x - A.x) / L; if (nz < 0 || (Math.abs(nz) < 1e-9 && nx * (A.x + B.x) < 0)) { nx = -nx; nz = -nz; } return { qx: -sl * nx, qz: sl * nz }; };
  // arkai vėjas nesimetrinis: priešvėjinis ketvirtis slegiamas, viršus ir užuovėja siurbiami
  const vejoStoge = (e) => { if (p.karkasas !== 'arkinis') return -0.6; const x = (mazgai[e.a].x + mazgai[e.b].x) / 2 / p.tarpatramis; return x < -0.25 ? 0.5 : x < 0.25 ? -0.9 : -0.4; };
  const kr = p.kranas && g.kranoMazgai ? kranoApkrova(p, g) : null;
  const E1 = p.medziaga === 'klijuota' ? 12.6e6 : E;
  // pradiniai profiliai
  const grupes = {};
  for (const e of strypai) { const G0 = grupes[e.grupe] || (grupes[e.grupe] = { eile: g.eiles[e.grupe], i: Math.min(g.eiles[e.grupe].length - 1, p.nuo?.[e.grupe] ?? g.pradzia?.[e.grupe] ?? 0), eta: 0, L: 0 }); void G0; }
  let rez, pan = {}, ilinkis = 0, poslinkis = 0, kart = 0, lapas;
  const derinti = () => {
    for (const e of strypai) {
      const P = profilis(grupes[e.grupe].eile[grupes[e.grupe].i]);
      const v = e.vutas ? 1 + e.vutas : 1;            // vutas: skerspjūvis aukštėja iki dvigubo
      e.P = P; e.A = P.A * (e.vutas ? 1.3 : 1); e.I = P.Iy * v * v; e.E = E1; e.v = v;
    }
    const savas = strypai.map((e, i) => ({ s: i, qz: e.P.mase * 9.81e-3 * (e.vutas ? 1.3 : 1) }));
    const Gk = { strypu: [...savas, ...stogo.map(([, i]) => ({ s: i, qz: nuol * a }))] };
    const Sk = { strypu: stogo.map(([e, i]) => ({ s: i, qz: s * a * horiz(e) * (e.statumas ?? 1) })) };
    const Sp = { strypu: stogo.map(([e, i]) => ({ s: i, qz: s * a * horiz(e) * (e.statumas ?? 1) * ((mazgai[e.a].x + mazgai[e.b].x) < 0 ? 1 : 0.5) })) };
    const Wk = { strypu: [...stogo.map(([e, i]) => ({ s: i, ...normal(e, vejoStoge(e) * q * a) })), ...sienos.map(([e, i]) => ({ s: i, qx: (mazgai[e.a].x < 0 ? 0.75 : 0.45) * q * a }))] };
    const Wu = { strypu: stogo.map(([e, i]) => ({ s: i, ...normal(e, -(0.8 + cpi) * q * a) })) };
    const deti = (...d) => ({ strypu: d.flatMap(([k, ap]) => (ap.strypu || []).map((o) => ({ s: o.s, qx: (o.qx || 0) * k, qz: (o.qz || 0) * k }))), mazgu: d.flatMap(([k, ap]) => (ap.mazgu || []).map((o) => ({ n: o.n, Fx: (o.Fx || 0) * k, Fz: (o.Fz || 0) * k, M: (o.M || 0) * k }))) });
    const atv = [deti([1.35, Gk], [1.5, Sk], ...(kr ? [[1.35, kr]] : [])), deti([1.35, Gk], [1.5, Sp], [0.9, Wk]), deti([1.35, Gk], [1.05, Sk], [1.5, Wk], ...(kr ? [[1.35, kr]] : [])), deti([1, Gk], [1.5, Wu]), Sk, Wk, deti([1, Gk], [1, Sk])];
    lapas = { Gk, Sk, Wk };
    rez = skaiciuokRema(mazgai, strypai, atv);
    if (!rez) return false;
    pan = {};
    for (const [k, G0] of Object.entries(grupes)) { G0.eta = 0; G0.N = 0; G0.M = 0; void k; }
    strypai.forEach((e, i) => {
      for (let c = 0; c < 4; c++) {
        const r = rez[c], M = Math.max(Math.abs(r.Ma[i]), Math.abs(r.Mb[i]), Math.abs(r.Mv[i])) / (e.v * e.v > 1 ? e.v * 1.05 : 1);
        const eta = panaudojimas(e.P, r.N[i], e.tik === 'asinis' ? 0 : M, e.Ly, e.Lz), G0 = grupes[e.grupe];
        if (eta > G0.eta) { G0.eta = eta; G0.N = r.N[i]; G0.M = M; }
      }
    });
    ilinkis = Math.max(...rez[4].u.map((u, i) => (mazgai[i].z > 0.5 ? -u[1] : 0)));
    poslinkis = Math.max(...g.karnizai.map((i) => Math.abs(rez[5].u[i][0])));
    return true;
  };
  const ribaV = p.tarpatramis / 200, ribaH = g.karnizoZ / 150;
  for (kart = 0; kart < 40; kart++) {
    if (!derinti()) break;
    let keista = false;
    const viso = Object.values(grupes);
    for (const G0 of viso) if (G0.eta > 1 && G0.i < G0.eile.length - 1) { G0.i += G0.eta > 4 ? 6 : G0.eta > 2.5 ? 4 : G0.eta > 1.6 ? 2 : 1; G0.i = Math.min(G0.i, G0.eile.length - 1); keista = true; }
    if (!keista && ilinkis > ribaV) for (const k of g.standumui) { const G0 = grupes[k]; if (G0.i < G0.eile.length - 1) { G0.i = Math.min(G0.eile.length - 1, G0.i + (ilinkis > ribaV * 1.8 ? 3 : 1)); keista = true; } }
    if (!keista && poslinkis > ribaH) {                    // standinamas lankstesnis: kolona arba rygelis
      const EIL = (k, l) => { const G0 = grupes[k]; return G0 && G0.i < G0.eile.length - 1 ? profilis(G0.eile[G0.i]).Iy / l : Infinity; };
      const kand = p.karkasas === 'reminis' ? [['kolona', EIL('kolona', g.zKolonos)], ['rygelis', EIL('rygelis', p.tarpatramis / 2)]]
        .sort((x, y) => x[1] - y[1]) : p.karkasas === 'arkinis' ? g.standumui.map((k) => [k, EIL(k, 1)]) : [['kolona', EIL('kolona', 1)]];
      if (p.karkasas !== 'arkinis' && kand.every(([, v]) => v === Infinity)) kand.unshift(['vidine', EIL('vidine', 1)]);   // kraštinės jau didžiausios – standinamos vidinės kolonos
      for (const [k, v] of p.karkasas === 'arkinis' ? kand : kand.slice(0, 1)) if (v < Infinity) { grupes[k].i = Math.min(grupes[k].eile.length - 1, grupes[k].i + (poslinkis > ribaH * 2 ? 3 : 1)); keista = true; }
    }
    if (!keista) break;
  }
  const profiliai = {}, eta = {}, irazos = {};
  for (const [k, G0] of Object.entries(grupes)) { profiliai[k] = G0.eile[G0.i]; eta[k] = +G0.eta.toFixed(2); irazos[k] = { N: Math.round(G0.N), M: Math.round(G0.M) }; }
  const mase = strypai.reduce((m, e) => m + Math.hypot(mazgai[e.b].x - mazgai[e.a].x, mazgai[e.b].z - mazgai[e.a].z) * e.P.mase * (e.vutas ? 1.3 : 1), 0) * (p.medziaga === 'klijuota' ? 1 : 1.08);
  const suma = (c) => rez[c].reakcijos.reduce((q0, r) => q0 + r.Fz, 0);
  const reakcijos = rez ? rez[0].reakcijos.map((r, i) => ({ x: mazgai[r.n].x, z: mazgai[r.n].z, Fz: Math.max(rez[0].reakcijos[i].Fz, rez[2].reakcijos[i].Fz), Fx: Math.max(...[0, 1, 2].map((c) => Math.abs(rez[c].reakcijos[i].Fx))), kelia: Math.max(0, -rez[3].reakcijos[i].Fz), eksploat: rez[6].reakcijos[i].Fz })) : [];
  return {
    ...g, indeksai: Object.fromEntries(Object.entries(grupes).map(([k, G0]) => [k, G0.i])), profiliai, panaudojimas: eta, irazos, reakcijos, mase, kart,
    ilinkis, ilinkioRiba: ribaV, poslinkis, poslinkioRiba: ribaH, tinka: !!rez && Object.values(eta).every((v) => v <= 1.0001) && ilinkis <= ribaV * 1.0001 && poslinkis <= ribaH * 1.0001,
    apkrovos: { sniegas: s, vejas: q, nuolatine: nuol, suma: rez ? suma(6) : 0 },
  };
}
function kranoApkrova(p, g) {
  const Q = p.kranas.keliamoji * 9.81, Gt = kranoMase(p.kranas.keliamoji, p.tarpatramis) * 9.81;
  const Rmax = 1.2 * (Gt / 2 + Q * 0.9), Rmin = 1.2 * (Gt / 2 + Q * 0.1), e = 0.55, mz = [];
  g.kranoMazgai.forEach(([n, puse], i) => { const R = i % 2 ? Rmin : Rmax; mz.push({ n, Fz: -R, M: -R * e * puse, Fx: i % 2 ? 0 : 0.1 * Q }); });
  return { mazgu: mz };
}
/** Tilto ir vežimėlio masė, t – apytikslė (prielaida – tikslinama pagal gamintoją). */
export const kranoMase = (Q, L) => 1.2 + 0.06 * Q + L * (0.09 + 0.012 * Math.sqrt(Q)) * (1 + L / 60);

const lin = (a, b, t) => a + (b - a) * t;
function kolonos(p, mazgai, strypai, xs, zVirsus, kraginiai) {
  const kranoMazgai = [], virsus = [];
  xs.forEach((x, i) => {
    const zk = p.kranas ? p.kranas.zBegio - 0.9 : 0, taskai = [0, ...(zk > 0.5 && zk < zVirsus - 0.3 ? [zk] : []), zVirsus].sort((a, b) => a - b);
    if (taskai.length === 2) taskai.splice(1, 0, zVirsus / 2);
    const krastine = i === 0 || i === xs.length - 1, id = taskai.map((z, k) => mazgai.push({ x, z, ux: !k, uz: !k, fi: !k && !!kraginiai }) - 1);
    for (let k = 1; k < id.length; k++) strypai.push({ a: id[k - 1], b: id[k], grupe: krastine ? 'kolona' : 'vidine', siena: krastine, Ly: zVirsus * (kraginiai ? 1.6 : 2.2), Lz: Math.min(4, zVirsus) });
    if (p.kranas && zk > 0.5) { if (i > 0) kranoMazgai.push([id[1], -1]); if (i < xs.length - 1) kranoMazgai.push([id[1], 1]); }
    virsus.push(id[id.length - 1]);
  });
  return { virsus, kranoMazgai };
}
function reminioGeom(p) {
  const n = p.navos || 1, L = p.tarpatramis, B = n * L, i = p.nuolydis / 100, mazgai = [], strypai = [];
  const vutoL = Math.max(1, L * 0.1), hr = Math.max(0.2, L / 42);           // rygelio aukštis – pirmas spėjimas
  const zk = p.aukstis + (p.rygelioH ? p.rygelioH * 1.5 + 0.03 : hr * 1.6);     // rygelio ašis ties kolona: laisvas aukštis lieka ir po vutu
  const xs = Array.from({ length: n + 1 }, (_, k) => -B / 2 + k * L);
  const { virsus, kranoMazgai } = kolonos(p, mazgai, strypai, xs, zk, false);
  const vien = p.stogas === 'vienslaitis' && n === 1;
  const kontura = [];
  if (vien) { const m = virsus[1]; mazgai[m].z = zk + L * i; }
  for (let k = 0; k < n; k++) {
    const x0 = xs[k], dal = vien ? [0, 0.05, 0.1, 0.25, 0.4, 0.55, 0.7, 0.9, 0.95, 1] : [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.95, 1];
    const zf = (t) => vien ? zk + t * L * i : zk + (0.5 - Math.abs(t - 0.5)) * L * i;
    let prev = virsus[k];
    for (let j = 1; j < dal.length; j++) {
      const m = j === dal.length - 1 ? virsus[k + 1] : mazgai.push({ x: x0 + dal[j] * L, z: zf(dal[j]) }) - 1;
      const kr = Math.min(dal[j - 1], 1 - dal[j]), vutas = kr < 0.02 ? 0.75 : kr < 0.07 ? 0.25 : 0;
      strypai.push({ a: prev, b: m, grupe: 'rygelis', stogas: true, vutas, Ly: L * 0.5, Lz: 1.6 }); prev = m;
    }
    kontura.push(...(k ? [] : [[x0, zk]]), ...(vien ? [[x0 + L, zk + L * i]] : [[x0 + L / 2, zk + L / 2 * i], [x0 + L, zk]]));
  }
  const kraigas = Math.max(...kontura.map((k) => k[1]));
  return { mazgai, strypai, xs, zKolonos: zk, karnizoZ: zk, virsusMax: kraigas, asis: kontura, vutoL, kranoMazgai, karnizai: virsus, eiles: { kolona: EILES.kolona, vidine: EILES.kolona, rygelis: EILES.rygelis }, standumui: ['rygelis'], pradzia: { rygelis: Math.max(0, Math.round((L - 10) / 4)), kolona: 1 } };
}
function santvarosGeom(p) {
  const n = p.navos || 1, L = p.tarpatramis, B = n * L, i = p.nuolydis / 100, mazgai = [], strypai = [], forma = p.forma || 'trapecine';
  const xs = Array.from({ length: n + 1 }, (_, k) => -B / 2 + k * L);
  const lauk = Math.max(6, 2 * Math.round(L / 3 / 2)), za = p.aukstis + (p.rygelioH ? p.rygelioH / 2 + 0.02 : 0.15);           // apatinės juostos ašis
  const hs = (p.gylis || 1) * (forma === 'lygiagreti' ? L / 14 : forma === 'lenkta' ? Math.max(0.8, L / 32) : Math.max(0.9, L / 18));
  const strele = forma === 'lenkta' ? L / 9 : L / 2 * i;
  const zv = (t) => za + hs + (forma === 'lenkta' ? strele * (1 - (2 * t - 1) ** 2) : (0.5 - Math.abs(t - 0.5)) * 2 * strele);
  const zap = (t) => za + (forma === 'lygiagreti' ? (0.5 - Math.abs(t - 0.5)) * 2 * strele : 0);
  const { virsus, kranoMazgai } = kolonos(p, mazgai, strypai, xs, za, true);
  const kontura = [], santvaros = [];
  const virsKol = xs.map((x, k) => { const m = mazgai.push({ x, z: za + hs }) - 1, kr = k === 0 || k === n; strypai.push({ a: virsus[k], b: m, grupe: kr ? 'kolona' : 'vidine', siena: kr, Ly: hs, Lz: hs }); return m; });
  for (let k = 0; k < n; k++) {
    const x0 = xs[k], V = [], A = [], pl = L / lauk;
    for (let j = 0; j <= lauk; j++) {
      const t = j / lauk, kr = j === 0 || j === lauk;
      V.push(kr ? virsKol[k + (j ? 1 : 0)] : mazgai.push({ x: x0 + t * L, z: zv(t) }) - 1);
      A.push(kr ? virsus[k + (j ? 1 : 0)] : mazgai.push({ x: x0 + t * L, z: zap(t) }) - 1);
      kontura.push(...(k && !j ? [] : [[x0 + t * L, zv(t)]]));
      if (j) {
        strypai.push({ a: V[j - 1], b: V[j], grupe: 'virsutine', stogas: true, Ly: pl * 0.95, Lz: pl });
        strypai.push({ a: A[j - 1], b: A[j], grupe: 'apatine', Ly: pl, Lz: pl * 2 });
        const kaire = j <= lauk / 2;                       // spyriai kyla link atramos: tempiami nuo sniego
        const [aa, bb] = kaire ? [V[j - 1], A[j]] : [A[j - 1], V[j]];
        const Ld = Math.hypot(mazgai[bb].x - mazgai[aa].x, mazgai[bb].z - mazgai[aa].z);
        strypai.push({ a: aa, b: bb, grupe: 'spyris', tik: 'asinis', Ly: Ld * 0.9, Lz: Ld });
        if (!kr) { const Ls = mazgai[V[j]].z - mazgai[A[j]].z; strypai.push({ a: A[j], b: V[j], grupe: 'statramstis', tik: 'asinis', Ly: Ls * 0.9, Lz: Ls }); }
      }
    }
    santvaros.push({ V, A });
  }
  return { mazgai, strypai, xs, zKolonos: za, karnizoZ: za + hs, virsusMax: Math.max(...kontura.map((k) => k[1])), asis: kontura, santvaros, lauk, kranoMazgai, karnizai: virsKol,
    eiles: { kolona: EILES.kolona, vidine: EILES.kolona, virsutine: EILES.juosta, apatine: EILES.juosta, spyris: EILES.tinklelis, statramstis: EILES.tinklelis }, standumui: ['virsutine', 'apatine'], pradzia: { kolona: 3, vidine: 3 } };
}
const L0 = (p) => p.tarpatramis;
function arkosGeom(p) {
  const L = p.tarpatramis, f = p.aukstis + (p.rygelioH ? p.rygelioH / 2 + 0.02 + (p.medziaga === 'klijuota' || L0(p) <= 36 ? 0 : Math.max(1, L0(p) / 45) / 2) : 0.5), R = (L * L / 4 + f * f) / (2 * f), zc = f - R, mazgai = [], strypai = [];
  const fi0 = f > R ? Math.PI - Math.asin(L / 2 / R) : Math.asin(L / 2 / R), gr = p.medziaga === 'klijuota' || L <= 36 ? false : true;
  const dal = 2 * Math.max(6, Math.round(R * fi0 / 3)), h = gr ? Math.max(1, L / 45) : 0, kontura = [], V = [], A = [];
  const statumas = (fi) => { const al = Math.abs(fi) * 180 / Math.PI; return al <= 30 ? 1 : al >= 60 ? 0 : (60 - al) / 30; };
  for (let j = 0; j <= dal; j++) {
    const fi = -fi0 + 2 * fi0 * j / dal, kr = j === 0 || j === dal, x = R * Math.sin(fi), z = Math.max(0, zc + R * Math.cos(fi));
    if (gr) {                                              // grotinė arka: dvi juostos, prie atramų sueina į lankstą
      const hj = h * Math.min(1, 0.0 + Math.min(j, dal - j) / 2);
      if (kr) { const m = mazgai.push({ x, z: 0, ux: true, uz: true }) - 1; V.push(m); A.push(m); } else {
        V.push(mazgai.push({ x: (R + hj / 2) * Math.sin(fi), z: zc + (R + hj / 2) * Math.cos(fi) }) - 1);
        A.push(mazgai.push({ x: (R - hj / 2) * Math.sin(fi), z: zc + (R - hj / 2) * Math.cos(fi) }) - 1);
      }
      if (j) {
        const pl = 2 * R * fi0 / dal, st = statumas(fi - fi0 / dal);
        strypai.push({ a: V[j - 1], b: V[j], grupe: 'virsutine', stogas: true, statumas: st, Ly: pl, Lz: pl }, { a: A[j - 1], b: A[j], grupe: 'apatine', Ly: pl, Lz: pl * 2 });
        if (j > 1 && j < dal) { const [aa, bb] = j % 2 ? [V[j - 1], A[j]] : [A[j - 1], V[j]]; const Ld = Math.hypot(pl, h); strypai.push({ a: aa, b: bb, grupe: 'spyris', tik: 'asinis', Ly: Ld, Lz: Ld }); }
        if (!kr) strypai.push({ a: A[j], b: V[j], grupe: 'statramstis', tik: 'asinis', Ly: h, Lz: h });
      }
      const m = mazgai[V[j]]; kontura.push([m.x, m.z]);
    } else {
      const m = mazgai.push({ x, z: kr ? 0 : z, ux: kr, uz: kr }) - 1; V.push(m); kontura.push([x, kr ? 0 : z]);
      if (j) strypai.push({ a: V[j - 1], b: V[j], grupe: 'arka', stogas: true, statumas: statumas(fi - fi0 / dal), Ly: 0.6 * R * fi0, Lz: 2.5 });
    }
  }
  const eil = p.medziaga === 'klijuota' ? EILES.klijuota : EILES.kolona;
  return { mazgai, strypai, xs: [-L / 2, L / 2], zKolonos: 0, karnizoZ: f, virsusMax: Math.max(...kontura.map((k) => k[1])), asis: kontura, arka: { R, zc, fi0, h, gr, dal, V, A }, karnizai: [V[dal / 2 | 0]],
    eiles: { arka: eil, virsutine: EILES.juosta, apatine: EILES.juosta, spyris: EILES.tinklelis, statramstis: EILES.tinklelis }, standumui: gr ? ['virsutine', 'apatine'] : ['arka'] };
}

/** Paprasta dviatramė sija: lengviausias profilis iš eilės. q kN/m (skaičiuotinė), qs – sniego dalis įlinkiui. */
export function parinkSija(eileP, L, q, qs, { sutelkta = 0, riba = 200, Lz = 1.5 } = {}) {
  const M = q * L * L / 8 + sutelkta * L / 4;
  for (const id of eileP) {
    const P = profilis(id), eta = panaudojimas(P, -0.001, M, L, Lz), f = 5 * qs * L ** 4 / (384 * E * P.Iy) + sutelkta / 1.5 * L ** 3 / (48 * E * P.Iy);
    if (eta <= 1 && f <= L / riba) return { profilis: id, M, eta: +eta.toFixed(2), ilinkis: f };
  }
  const id = eileP[eileP.length - 1], P = profilis(id);
  return { profilis: id, M, eta: +panaudojimas(P, -0.001, M, L, Lz).toFixed(2), ilinkis: 0, netinka: true };
}
/** Stogo ašies aukštis bet kuriame x (tiesinė interpoliacija pagal kontūrą). */
export function aukstisTies(asis, x) {
  if (x <= asis[0][0]) return asis[0][1];
  for (let i = 1; i < asis.length; i++) if (x <= asis[i][0] + 1e-9) return lin(asis[i - 1][1], asis[i][1], (x - asis[i - 1][0]) / Math.max(1e-9, asis[i][0] - asis[i - 1][0]));
  return asis[asis.length - 1][1];
}
