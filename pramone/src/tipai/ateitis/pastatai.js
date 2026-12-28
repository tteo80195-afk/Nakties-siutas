// Aštuonios pastato formos iš tų pačių dalių. Kiekviena grąžina { sklypasPlotas…, vejas, konsole } konstrukcijos įvertinimui.
import { planas, perk, juosta, supaprastink, plotas, atkarpa, vidinisR, maziausiasR } from './formos.js';
import { kilpa, ribos, branduolys, branduolioDydis, branduolioZonos, telpantisBranduolys, liftuKiekis, santvarineOda, kolonosLinija, sektoriai, pagalH } from './kunai.js';
import { baldai, lubuSviesa, vidurys } from './vidus.js';
import { perdangosStoris, didziausiasNuotolis, kolona, branduolioSiena, santvara, perdavimoSantvara, strypas } from './konstrukcija.js';

const ap = (v) => Math.round(v * 1000) / 1000, TAU = Math.PI * 2, kon = 'konstrukcija';
export const lygiai = (n, h, h1) => { const Z = [0, h1]; for (let i = 1; i < n; i++) Z.push(ap(h1 + i * h)); return Z; };
const PASK = {
  vestibiulis: { aukstui: 'vestibiulis', zingsnis: 12, patalpos: [['vestibiulis', 'Priimamasis', true], ['kavine', 'Kavinė', true], ['paroda', 'Parodų erdvė', true], ['laukiamasis', 'Laukiamasis', true]] },
  biurai: { aukstui: 'biurai', patalpos: [['biurai', 'Atvira darbo erdvė', true], ['biurai', 'Atvira darbo erdvė', true], ['posedziai', 'Pasitarimų kambarys', false], ['biurai', 'Komandos kambarys', false], ['poilsis', 'Poilsio erdvė', true]] },
  tyrimai: { aukstui: 'laboratorijos', patalpos: [['laboratorija', 'Laboratorija', false], ['laboratorija', 'Laboratorija', false], ['biurai', 'Tyrėjų darbo erdvė', true], ['laboratorija', 'Matavimų kambarys', false], ['posedziai', 'Seminarų kambarys', false]] },
  viesbutis: { aukstui: 'viesbutis', zingsnis: 3, patalpos: [['kambarys', 'Viešbučio kambarys', false], ['kambarys', 'Viešbučio kambarys', false], ['kambarys', 'Apartamentai', false]] },
  apzvalga: { aukstui: 'apzvalga', zingsnis: 12, patalpos: [['apzvalga', 'Apžvalgos salė', true], ['restoranas', 'Restoranas', true]] },
  technine: { aukstui: 'technine', zingsnis: 12, patalpos: [['technine', 'Techninė patalpa', false]] },
};
export const paskirtys = (kas, n, { technine = true } = {}) => (k) => (k === 0 ? PASK.vestibiulis : k === n - 1 && n > 5 ? PASK.apzvalga : technine && n > 24 && k % 20 === 19 && n - k > 5 ? PASK.technine : PASK[kas] || PASK.biurai);

/** Vientisa lenkta oda: vienas elementas visam kūnui. */
export function oda(K, p, konturai, Z, { ang = [], karuna = 0, vidus = false, rusis = p.oda, aukNuo = 0, pav } = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k of konturai) for (const q of k) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const cx = ap((x0 + x1) / 2), cy = ap((y0 + y1) / 2), f2 = (v) => Math.round(v * 100) / 100;
  if (!vidus && !K.odosFasadas) K.odosFasadas = K.fasadai.push({ id: K.id('f'), nuo: 1, iki: 99, krastas: 'visi', sistema: 'lenkta-oda', modulis: [1.8, 0], medz: p.stiklas, param: {} });
  return K.el('iranga', 'iranga', p.stiklas, { modelis: 'ateitis-oda', pos: [cx, cy, ap(Z[0])], dydis: [ap(x1 - x0 + 0.4), ap(y1 - y0 + 0.4), ap(Z.at(-1) - Z[0] + karuna)], prie: undefined,
    meta: { sistema: 'lenkta-oda', paskirtis: 'fasadas', plotas: Math.round(konturai.slice(0, -1).reduce((s, k, i) => s + k.reduce((q, a, j) => { const b = k[(j + 1) % k.length]; return q + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0) * (Z[i + 1] - Z[i]), 0)),
      vaizdui: { rusis, stiklas: p.stiklas, sviesa: p.sviesos ? p.sviesosSpalva : '', karuna: f2(karuna), vidus, z: Z.map((z) => f2(z - Z[0])), k: konturai.map((k) => k.map((q) => [f2(q[0] - cx), f2(q[1] - cy)])), ang } } });
}
const FAS = { stiklas: { sistema: 'stiklo-siena' }, juostos: { sistema: 'sviesos-linijos' }, briaunos: { sistema: 'stiklo-siena', param: { briauna: 0.5, remas: 'aliuminis-baltas', dangtis: 'stiklas-emalis-baltas' } }, vientisa: { sistema: 'vientisas-stiklas' } };
function registroFasadas(K, p, nuo, iki, pirmas = true) { // plokštiems kūnams – fasadų registras
  const f = FAS[p.oda] || FAS.juostos, sv = f.sistema === 'sviesos-linijos';
  if (pirmas) K.fasadai.push({ id: K.id('f'), nuo, iki: nuo, krastas: 'visi', sistema: 'vitrina', modulis: [2.4, 0], medz: 'stiklas-skaidrus', param: { remas: 'aliuminis-baltas' } });
  if (iki >= nuo + (pirmas ? 1 : 0)) K.fasadai.push({ id: K.id('f'), nuo: nuo + (pirmas ? 1 : 0), iki, krastas: 'visi', sistema: f.sistema, modulis: [1.8, 0], medz: sv ? 'kompozitas-baltas' : p.stiklas, param: sv ? { stiklas: p.stiklas, sviesa: p.sviesosSpalva } : f.param || {} });
}

/** Stogas: danga, žaluma, techniniai blokai. */
function stogas(K, p, kont, z, { zalias = true, parap = 1.1, inz = true, c = [0, 0], R = 6 } = {}) {
  const v = kont.map((q) => [c[0] + (q[0] - c[0]) * 0.955, c[1] + (q[1] - c[1]) * 0.955]);
  K.el('iranga', kon, zalias && p.zaluma > 0 ? 'zole' : 'plokstes-lauko', { kontura: v.map((q) => q.map(ap)), pos: [v[0][0], v[0][1], ap(z)], storis: 0.12, meta: { stogoDanga: true } });
  if (inz) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; K.deze('iranga', 'iranga', 'kompozitas-sidabras', c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, z + 0.1, 3.2, 2.2, 1.9, { kampas: ap(a * 57.3), meta: { paskirtis: 'vėdinimo įranga' } }); }
}
/** Lysvė su augalais palei lygiagrečią kontūrui liniją. */
function lysve(K, f, i0, i1, z, D = 0.55) {
  for (let i = i0; i < i1; i += 2) { const a = f(i, D), b = f(Math.min(i + 2, i1), D), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.6) K.deze('iranga', 'vidus', 'lapija', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, Math.round(L * 5) / 5, 0.7, 1.1, { modelis: 'ateitis-lysve', kampas: ap(Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.2958) }); }
}
const medis = (K, x, y, z, h, r = 'medis-berzas', nr = 0, sl = 'vidus') => K.deze('medis', sl, 'lapija-sviesi', x, y, z, ap(h * 0.45), ap(h * 0.45), h, { modelis: r, meta: { vaizdui: { nr } } });
const zmogus = (K, x, y, z, kampas, nr) => K.deze('zmogus', 'vidus', 'figuros', x, y, z, 0.5, 0.5, 1.75, { modelis: 'zmogus', kampas, meta: { vaizdui: { nr } } });
function priimamasis(K, x, y, z, kampas = 0) { K.deze('baldas', 'vidus', 'balta', x, y, z, 6, 1.6, 1.12, { modelis: 'ateitis-registratura', kampas }); }

// ───────────────────────── bokštas (suktas, siaurėjantis, lieknas per vidurį)
export function bokstas(K, p, { x = 0, y = 0, n = p.aukstai, pav = '', a = p.ilgis / 2, b = p.plotis / 2, faze = 0, ang = [], a0 = 0 } = {}) {
  if (p.planas === 'apvalus') a = b = Math.min(a, b); const Z = lygiai(n, p.aukstis, p.aukstis1), gil = n > 20;
  const s = (k) => { const u = k / n; return (1 - p.smailejimas * Math.pow(u, 1.25)) * (1 - p.liemuo * Math.sin(Math.PI * u)); };
  const per = planas(p.planas, a, b, 24).perimetras, N = Math.max(32, Math.min(96, Math.round(per / 1.7 / 8) * 8)), T = (k) => ({ s: s(k), fi: ap(faze + p.sukimas * k / n), x, y });
  const pl0 = Math.abs(plotas(planas(p.planas, a, b, N).P)), vid = pl0 * s(n * 0.5) ** 2; let sm = 1; for (let k = 0; k <= n; k++) sm = Math.min(sm, s(k));
  const rMin = vidinisR(planas(p.planas, a * sm, b * sm, N)); const bd = telpantisBranduolys(liftuKiekis(vid * n, n, p.aukstis), rMin, 5.1, gil), lf = bd.liftai, dal = Math.sqrt(vid / pl0), t = branduolioSiena(n, { ...bd, H: Z[n], plotas: vid * n, B: [2 * a * dal, 2 * b * dal] });
  const rb = Math.hypot(bd.ca, bd.cb), D = ap(Math.max(2.4, Math.min(9, rMin - rb - 1.6, maziausiasR(planas(p.planas, a * sm, b * sm, N)) * 0.85))), H = Z.slice(1).map((z, i) => ap(z - Z[i])), aukId = H.map((_, k) => `${pav || 'a'}${1 + k}`);
  const br = branduolys(K, { x, y, ...bd }, { Z, H, aukId, nuo: 1, iki: n, t, medz: n > 25 ? 'gelzbetonis-C50-balta' : 'gelzbetonis-C40-balta' });
  // dangaus sodai kyla spirale: kas 7 aukštai, trečdalis perimetro
  const sodK = []; if (p.zaluma > 0) for (let k = 4, i = 0; k < n - 3; k += p.zaluma > 1 ? 5 : 8, i++) sodK.push([k, Math.round((i * 0.31 % 1) * N / 4) * 4]);
  const pusN = Math.round(N / 3 / 4) * 4, sodai = (k) => { const q = sodK.find((w) => w[0] === k); return q ? [q[1], Math.min(N, q[1] + pusN)] : null; };
  const B = kilpa(K, { rusis: p.planas, a, b, r: Math.min(a, b) * 0.38, N, T, Z, br, D, pav, plotasA: pl0, paskirtys: paskirtys(p.paskirtis, n), sodai, vidus: p.vidus });
  B.zingsnis = per / N * 4; const sodAng = [];
  for (const [k, i0] of sodK) { const i1 = Math.min(N, i0 + pusN), l = B.lyg[k]; sodAng.push([k, i0, i1, 'sodas']); lysve(K, l.f, i0, i1, Z[k], 0.75); for (let i = i0 + 3; i < i1 - 2; i += 5) { const q = l.f(i, 2.1); medis(K, q[0], q[1], Z[k], 2.9, 'medis-berzas', i % 3); } }
  const kr = p.karuna ? Math.min(6, p.aukstis * 1.3) : 1.1, kont = B.lyg.map((l) => l.kontura);
  const iej = [[0, Math.round(N / 4) - 3, Math.round(N / 4) + 3, 'iejimas']]; oda(K, p, kont, Z, { ang: [...sodAng, ...ang, ...iej], karuna: kr });
  iejimas(K, B.lyg[0].f(Math.round(N / 4), -0.1), p); let so = null;
  if (p.santvara) so = santvarineOda(K, B, { m: p.aukstis > 4.6 ? 3 : 4, q: N >= 56 ? 8 : 4, apkrova: pl0 / (N / (N >= 56 ? 8 : 4)) * 0.55 * n * 11, isor: -0.55 });
  stogas(K, p, B.lyg[n].kontura.map((_, i) => B.lyg[n].f(i, 0.6)), Z[n], { c: [x, y], R: rMin * 0.72, inz: rMin > 9 });
  const q = B.lyg[0].f(Math.round(N / 4), D * 0.75); priimamasis(K, q[0], q[1], 0, 0);
  for (let i = 0; i < 9; i++) { const w = B.lyg[0].f(Math.round(N / 4) - 9 + i * 2, D * (0.25 + 0.5 * ((i * 0.618) % 1))); zmogus(K, w[0], w[1], 0, i * 77, i); }
  return { B, br, lf, H: Z[n], plotis: 2 * b * s(n * 0.5), brd: bd, t, so, R: rMin, Z };
}
/** Įėjimas: stogelis, durys, šviesos linija. Pietų (y+) pusėje. */
function iejimas(K, [x, y], p) {
  K.deze('iranga', kon, 'kompozitas-baltas', x, y + 1.6, 3.5, 9, 4.2, 0.28, { meta: { paskirtis: 'įėjimo stogelis' } }); for (const s of [-1, 1]) { K.deze('pamatas', kon, 'gelzbetonis-C30', x + s * 4, y + 3.3, -1.2, 1, 1, 0.9); K.el('rysys', kon, 'plienas-baltas', { kelias: [[ap(x + s * 2.6), ap(y - 0.1), 3.4], [ap(x + s * 2.6), ap(y + 3.5), 3.4]], profilis: 'RHS200x120x8' }); } K.deze('sviestuvas', 'iranga', p.sviesosSpalva, x, y + 3.6, 3.46, 8.6, 0.06, 0.035);
  for (const s of [-1, 1]) K.el('kolona', kon, 'plienas-baltas', { kelias: [[ap(x + s * 4), ap(y + 3.3), -0.3], [ap(x + s * 4), ap(y + 3.3), 3.5]], profilis: 'CHS168x10' });
  for (const s of [-1, 1]) K.deze('durys', 'iranga', 'stiklas-skaidrus', x + s * 1.25, y - 0.12, 0, 2.4, 0.07, 2.7, { aukstas: null, meta: { iejimas: true, plotis: 2.4 } });
}

// ───────────────────────── 2–3 bokštai su oro tiltais
export function dvyniai(K, p) {
  K.stPriedas = 0.06; // tarp bokštų ir tiltų kolonos retesnės
  const m = p.bokstai, a = p.ilgis / 2, b = p.plotis / 2, R = Math.max(a, b), tarp = p.tarpas, d = 2 * R + tarp, c = m === 2 ? [[-d / 2, 0], [d / 2, 0]] : [0, 1, 2].map((i) => [ap(d / Math.sqrt(3) * Math.cos(TAU * i / 3 + Math.PI / 6)), ap(-d / Math.sqrt(3) * Math.sin(TAU * i / 3 + Math.PI / 6))]);
  const nn = [p.aukstai, Math.max(5, Math.round(p.aukstai * 0.84)), Math.max(5, Math.round(p.aukstai * 0.7))], poros = m === 2 ? [[0, 1]] : [[0, 1], [1, 2], [2, 0]], tiltai = [], ang = c.map(() => []);
  const per = planas(p.planas, a, p.planas === 'apvalus' ? a : b, 24).perimetras, wT = 7, pp = { ...p, sukimas: p.sukimas, liemuo: p.liemuo };
  // vieta tiltams – pirmiausia skaičiuojama bandomuoju modeliu, kad odoje būtų anga
  const kontA = (i, k) => { const n = nn[i], u = k / n, s = (1 - p.smailejimas * Math.pow(u, 1.25)) * (1 - p.liemuo * Math.sin(Math.PI * u)), aa = p.planas === 'apvalus' ? Math.min(a, b) : a, bb = p.planas === 'apvalus' ? Math.min(a, b) : b, N = Math.max(32, Math.min(96, Math.round(planas(p.planas, aa, bb, 24).perimetras / 1.7 / 8) * 8)), T = { fi: ap(i * 90 / m + p.sukimas * u), x: c[i][0], y: c[i][1] }, pl = planas(p.planas, aa * s, bb * s, N, Math.min(aa, bb) * 0.38 * s); return pl.P.map((q) => perk(q, T)); };
  poros.forEach(([i, j], q) => { const min = Math.min(nn[i], nn[j]); for (let t = 0; t < p.tiltai; t++) { const k = Math.min(min - 3, Math.max(2, Math.round(min * (t + 1) / (p.tiltai + 0.55)) + (m === 3 ? q : 0))); if (tiltai.some((w) => w.i === i && w.j === j && Math.abs(w.k - k) < 4)) continue; tiltai.push({ i, j, k }); } });
  for (const w of tiltai) for (const [i, j] of [[w.i, w.j], [w.j, w.i]]) { const K0 = kontA(i, w.k), g = atkarpa(c[i], c[j], K0), N = K0.length; let i0 = g.i, i1 = g.i + 1; const u = [c[j][0] - c[i][0], c[j][1] - c[i][1]], L = Math.hypot(...u), nrm = (q) => Math.abs((q[0] - c[i][0]) * -u[1] / L + (q[1] - c[i][1]) * u[0] / L); while (nrm(K0[((i0 % N) + N) % N]) < wT / 2 + 0.3 && g.i - i0 < N / 4) i0--; while (nrm(K0[i1 % N]) < wT / 2 + 0.3 && i1 - g.i < N / 4) i1++; ang[i].push([w.k, i0, i1, 'tiltas']); (w.g ||= {})[i] = Math.min(...[i0, i1].map((e) => { const q = K0[((e % N) + N) % N]; return ((q[0] - c[i][0]) * u[0] + (q[1] - c[i][1]) * u[1]) / L; })); }
  const B = c.map((q, i) => bokstas(K, pp, { x: q[0], y: q[1], n: nn[i], pav: 'ABC'[i], faze: i * 90 / m, ang: ang[i] }));
  tiltai.forEach((w, e) => { // tiltas – uždara dėžinė santvara su stiklu, remiasi į bokštų perdangas
    const u = [c[w.j][0] - c[w.i][0], c[w.j][1] - c[w.i][1]], L = Math.hypot(...u), ux = u[0] / L, uy = u[1] / L, P = (s, v) => [ap(c[w.i][0] + ux * s - uy * v), ap(c[w.i][1] + uy * s + ux * v)], z = B[w.i].Z[w.k], h = p.aukstis, s0 = w.g[w.i] - 0.6, s1 = L - w.g[w.j] + 0.6, ilg = s1 - s0, kam = ap(Math.atan2(uy, ux) * 57.2958), C = P((s0 + s1) / 2, 0), n = Math.max(3, Math.round(ilg / h)), sv = santvara(ilg / 2, h, wT / 2 * 9.5 * 1.4), gyl = 2.6;
    K.deze('perdanga', kon, 'gelzbetonis-C35-balta', C[0], C[1], z - 0.3, ilg, wT, 0.28, { kampas: kam, meta: { tiltas: true, ilgis: ap(ilg) } }); K.deze('perdanga', kon, 'kompozitas-baltas', C[0], C[1], z + h - 0.34, ilg, wT, 0.26, { kampas: kam, meta: { tiltas: true } });
    for (const v of [-1, 1]) { const e2 = v * (wT / 2 - 0.18);
      for (const zz of [z + 0.02, z + h - 0.36]) K.el('santvara', kon, 'plienas-baltas', { kelias: [[...P(s0, e2), ap(zz)], [...P(s1, e2), ap(zz)]], profilis: sv.profilis, meta: { tiltas: true, N: sv.N } });
      for (let i = 0; i < n; i++) { const A = s0 + i * ilg / n, D = A + ilg / n, zig = i < n / 2; K.el('santvara', kon, 'plienas-baltas', { kelias: [[...P(zig ? A : D, e2), ap(z + h - 0.36)], [...P(zig ? D : A, e2), ap(z + 0.02)]], profilis: 'SHS200x12', meta: { tiltas: true } }); }
      const st = Math.max(2, Math.round(ilg / 2)), a0 = P(s0, v * (wT / 2 + 0.06)), b0 = P(s1, v * (wT / 2 + 0.06)); K.siena('langas', 'iranga', 'stiklas-skaidrus', a0, b0, z - 0.02, 0.03, h - 0.34, {}); K.siena('sviestuvas', 'iranga', p.sviesosSpalva, P(s0, v * (wT / 2 + 0.1)), P(s1, v * (wT / 2 + 0.1)), z - 0.36, 0.06, 0.05); void st; }
    // kampuoti spyriai į bokšto šerdį po tiltu
    for (const v of [-1, 1]) for (const [q, s] of [[s0 + 0.4, 1], [s1 - 0.4, -1]]) K.el('rysys', kon, 'plienas-baltas', { kelias: [[...P(q, v * 2.4), ap(z - gyl - 0.6)], [...P(q + s * Math.min(5, ilg * 0.3), v * 2.4), ap(z - 0.3)]], profilis: 'CHS273x12', meta: { tiltas: true } });
    for (let i = 0; i < 4; i++) { const q = P(s0 + ilg * (i + 0.6) / 4.2, (i % 2 ? 1 : -1) * 1.1); zmogus(K, q[0], q[1], z, kam + (i % 2 ? 180 : 0), i + e); } for (let i = 1; i < 4; i++) { const q = P(s0 + ilg * i / 4, 2.7 * (i % 2 ? 1 : -1)); K.deze('iranga', 'vidus', 'lapija', q[0], q[1], z, 2.4, 0.7, 1.1, { modelis: 'ateitis-lysve', kampas: kam }); }
  });
  return { ...B[0], tiltai: tiltai.length, visi: B };
}

// ───────────────────────── juostiniai kūnai: žiedas, lankas, banga
export function juostinis(K, p, rusis) {
  const n = p.aukstai, Z = lygiai(n, p.aukstis, p.aukstis1), H = Z.slice(1).map((z, i) => ap(z - Z[i])), J = juosta(rusis, { ilgis: p.ilgis, plotis: p.plotis, lankas: p.lankas, banga: p.banga }, 1.8), w = J.w, aukId = H.map((_, k) => `a${k + 1}`), kor = 1.35, t = ap(Math.min(0.6, branduolioSiena(n) + Math.max(0, p.plotis - 17) * 0.02 * n / 14)), brm = n > 25 ? 'gelzbetonis-C50-balta' : 'gelzbetonis-C40-balta';
  // fasado bangavimas: briauna plaukia iki ±bang, kiekviename aukšte pasislinkusi
  const g = J.n, bg = (i, k, s) => p.bangavimas * (0.5 + 0.5 * Math.sin((i / g) * TAU * Math.max(2, Math.round(J.L / 45)) + k * 0.55 + (s > 0 ? 0 : 2))) * (k === 0 ? 0 : 1), maz = (k) => p.smailejimas * w * 0.8 * (k / n);
  const out = (i, k, D = 0) => J.taskas(i, w - maz(k) - D + bg(i, Math.min(k, n - 1), 1)), inn = (i, k, D = 0) => J.taskas(i, -(w - maz(k) - D + bg(i, Math.min(k, n - 1), -1)));
  const eile = (f, k, D) => Array.from({ length: J.m }, (_, i) => f(i, k, D)), gal = 6, galas = (i, k, D, atg) => Array.from({ length: gal - 1 }, (_, q) => { const u = (q + 1) / gal, a = out(i, k, D), b = inn(i, k, D), v = atg ? 1 - u : u; return [ap(a[0] + (b[0] - a[0]) * v), ap(a[1] + (b[1] - a[1]) * v)]; });
  const konA = (k, D = 0) => (J.uzdara ? eile(out, k, D) : [...eile(out, k, D), ...galas(J.n, k, D, false), ...eile(inn, k, D).reverse(), ...galas(0, k, D, true)]), konV = (k, D = 0) => eile(inn, k, D);
  const plk = new Map(), zgS = J.L / J.n, zkS = Math.max(3, Math.round(7.2 / zgS)), st = perdangosStoris(Math.hypot(w - 1.1 + 0.4 * p.bangavimas, zkS * zgS / 2), 36);
  H.forEach((h, k) => K.aukstai.push({ id: aukId[k], nr: k + 1, z: Z[k], h, paskirtis: paskirtys(p.paskirtis, n)(k).aukstui, pav: `${k + 1} aukštas`, kontura: konA(k), skyles: J.uzdara ? [konV(k)] : [], pasukta: 0 }));
  for (let k = 1; k <= n; k++) { const kk = Math.min(k, n - 1), kont = konA(kk, -0.02), sk = J.uzdara ? [konV(kk, -0.02)] : undefined, r = JSON.stringify(kont); if (!plk.has(r)) plk.set(r, { kont, sk, z: [], a: aukId[kk] }); plk.get(r).z.push(ap(Z[k] - st)); }
  for (const q of plk.values()) K.el('perdanga', kon, 'gelzbetonis-C35-balta', { kontura: q.kont, ...(q.sk ? { skyles: q.sk } : {}), pos: [q.kont[0][0], q.kont[0][1], q.z[0]], storis: st, meta: { rusis: 'įtempta' }, aukstas: q.a, kartoti: q.z.map((z) => [0, 0, ap(z - q.z[0])]) });
  // branduoliai vidinėje pusėje kas ≤ 42 m; tarp jų – patalpos
  const zg = J.L / J.n, reik = liftuKiekis(J.L * p.plotis * n, n, p.aukstis), kiekB = Math.max(J.uzdara ? 3 : 2, Math.ceil(J.L / 42), Math.min(Math.floor(J.L / 26), Math.ceil(reik / 2))), brI = Math.max(4, Math.round(8.2 / zg)), Brs = [], lf = Math.max(2, Math.min(4, Math.ceil(reik / kiekB / 2) * 2));
  for (let q = 0; q < kiekB; q++) { const c = J.uzdara ? Math.round((q + 0.5) / kiekB * J.n) : Math.round((q + 0.5) / kiekB * J.n), i0 = Math.max(0, c - Math.floor(brI / 2)); Brs.push([i0, Math.min(J.n, i0 + brI)]); }
  const wv = w - maz(n) - 0.9; // vidinė branduolio siena – statmena visiems aukštams
  Brs.forEach(([i0, i1], q) => { const A = J.taskas(i0, -kor), B = J.taskas(i1, -kor), C = J.taskas(i1, -wv), E = J.taskas(i0, -wv), m = (u, v, s) => [ap(u[0] + (v[0] - u[0]) * s), ap(u[1] + (v[1] - u[1]) * s)], HH = Z[n] + 2.6; let M1, M2;
    const im = i0 + Math.max(1, Math.round((i1 - i0) * 0.42)), lin = (d, u, v) => Array.from({ length: Math.abs(v - u) + 1 }, (_, e) => J.taskas(u + Math.sign(v - u) * e, d)), G1 = lin(-kor, i0, im), G2 = lin(-kor, im, i1), V1 = lin(-wv, im, i0), V2 = lin(-wv, i1, im); M1 = G2[0]; M2 = V1[0];
    const lau = (l) => l.slice(1).map((e, i) => [l[i], e]);
    for (const [a, b] of [...lau(G1), ...lau(G2), [B, C], ...lau(V2), ...lau(V1), [E, A], [M1, M2]]) K.siena('siena', kon, brm, a, b, 0, t, HH, { meta: { branduolys: true } });
    K.el('perdanga', kon, brm, { kontura: [...G1, ...G2.slice(1), ...V2, ...V1.slice(1)], pos: [A[0], A[1], ap(HH)], storis: 0.22 }); K.branduoliai.push({ id: K.id('br'), kontura: [...G1, ...G2.slice(1), ...V2, ...V1.slice(1)], nuo: 1, iki: n, liftai: lf, laiptines: 1 });
    const kam = ap(Math.atan2(B[1] - A[1], B[0] - A[0]) * 57.2958), Lb = Math.hypot(B[0] - A[0], B[1] - A[1]), cl = m(m(A, M1, 0.5), m(E, M2, 0.5), 0.5), gl = Math.hypot(A[0] - E[0], A[1] - E[1]);
    for (const [h, zz] of pagalH(Z.slice(0, -1), H)) { const kr = zz.map((z) => [0, 0, ap(z - zz[0])]);
      // ąžuolo lamelės koridoriaus pusėje ir šonuose
      const vc = m(m(A, B, 0.5), m(E, C, 0.5), 0.5); for (const [u, v] of [...lau(G1), ...lau(G2), [B, C], [E, A]]) { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / L, ny = (v[0] - u[0]) / L, sg = Math.sign(nx * ((u[0] + v[0]) / 2 - vc[0]) + ny * ((u[1] + v[1]) / 2 - vc[1])) || 1, d = sg * (t / 2 + 0.0125); K.siena('pertvara', 'vidus', 'medis-lameles', [ap(u[0] + nx * d), ap(u[1] + ny * d)], [ap(v[0] + nx * d), ap(v[1] + ny * d)], ap(zz[0] + 0.03), 0.025, ap(h - 0.53), { kartoti: kr, meta: { apdaila: true } }); }
      const c2 = m(m(M1, B, 0.5), m(M2, C, 0.5), 0.5); K.el('laiptai', 'iranga', 'betonas-sviesus', { modelis: 'ateitis-laiptai', pos: [ap(c2[0]), ap(c2[1]), ap(zz[0])], dydis: [ap(Math.max(2.4, gl - t - 0.3)), ap(Math.max(1.9, Lb * 0.58 - t - 0.9)), h], kampas: ap(kam + 90), kartoti: kr, meta: { evakuacija: true, plotis: 1.2 } });
    }
    for (const [s, ki] of [[0.12, 1], [0.3, 1], [0.75, 0]]) { const u = i0 + s * (i1 - i0), j = Math.min(i1 - 1, Math.floor(u)), a = J.taskas(j, -kor), b2 = J.taskas(j + 1, -kor), v = u - j, L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), nx = -(b2[1] - a[1]) / L, ny = (b2[0] - a[0]) / L, sg = Math.sign(nx * (A[0] - E[0]) + ny * (A[1] - E[1])) || 1, kd2 = t / 2 + 0.03;
      Z.slice(0, -1).forEach((z, k) => K.deze('durys', 'iranga', ki ? 'nerudijantis' : 'pilka', a[0] + (b2[0] - a[0]) * v + nx * sg * kd2, a[1] + (b2[1] - a[1]) * v + ny * sg * kd2, z, 1.15, 0.08, ki ? 2.3 : 2.1, { aukstas: aukId[k], kampas: ap(Math.atan2(b2[1] - a[1], b2[0] - a[0]) * 57.2958), meta: ki ? { liftas: true } : { evakuacija: true, ugnis: true } })); }
    K.deze('liftas', 'iranga', 'nerudijantis', cl[0], cl[1], Z[q % n], ap(Math.max(1.2, Lb * 0.42 - 1)), ap(Math.min(2.2, gl - 1.2)), 2.4, { kampas: kam, meta: { gaisrinis: q === 0 } });
    for (const a of aukId) { K.zona(a, 'sachta', 'Liftų šachta', [...G1, ...V1]); K.zona(a, 'laiptine', `Laiptinė ${q + 1}`, [...G2, ...V2]); } });
  // kolonos: išorinė ir vidinė eilė
  const zk = Math.max(3, Math.round(7.2 / zg)), plA = zk * zg * (w + 1), kd = kolona(plA * 0.78, n, st), lin = (f, i) => kolonosLinija(K, Z.map((z, k) => [...f(i, Math.min(k, n - 1), 1.1 + (p.bangavimas ? bg(i, Math.min(k, n - 1), f === out ? 1 : -1) : 0)), z]), kd.D, `gelzbetonis-${kd.betonas}-balta`, { meta: { N: kd.N, isnaudojimas: kd.isnaudojimas } });
  for (let i = J.uzdara ? 0 : 1; i < J.m - (J.uzdara ? 0 : 1); i += zk) { lin(out, i); if (!Brs.some(([a, b]) => i >= a && i <= b)) lin(inn, i); }
  // patalpos abipus koridoriaus
  for (let k = 0; k < n; k++) { const P = paskirtys(p.paskirtis, n)(k), gr = Math.max(2, Math.round((P.zingsnis || 5) * 1.9 / zg * (P.zingsnis ? 0.9 : 1))), hp = ap(Math.min(3, H[k] - st - 0.35)); let nr = 0;
    for (const s of [1, -1]) { const seg = []; if (s > 0) seg.push([0, J.n]); else { let a = 0; for (const [i0, i1] of Brs) { if (i0 > a) seg.push([a, i0]); a = i1; } if (a < J.n) seg.push([a, J.n]); }
      for (const [a, b] of seg) { const m = Math.max(1, Math.round((b - a) / gr)); for (let q = 0; q < m; q++) { const i0 = a + Math.round(q * (b - a) / m), i1 = a + Math.round((q + 1) * (b - a) / m); if (i1 <= i0) continue; const f = s > 0 ? out : inn, o = [], v = []; for (let i = i0; i <= i1; i++) { o.push(f(i, k, 0.2)); v.unshift(J.taskas(i, s * kor)); }
        const [pa, pv, op] = P.patalpos[(nr + k * 2) % P.patalpos.length]; nr++; K.zona(aukId[k], pa, `${pv} ${k + 1}.${nr}`, [...o, ...v], { atvira: op || undefined }); if (p.vidus !== false) baldai(K, aukId[k], pa, o, [...v].reverse(), Z[k]);
        if (!op && p.vidus !== false) { const vv = [...v].reverse(); K.el('pertvara', 'vidus', pa === 'kambarys' ? 'balta' : 'stiklas-skaidrus', { kelias: vv.map((e) => [e[0], e[1], ap(Z[k] + hp)]), dydis: [0.05, hp], aukstas: aukId[k] }); const e = vv[Math.floor(vv.length / 2) - (vv.length > 2 ? 0 : 1)] || vv[0], e2 = vv[Math.min(vv.length - 1, vv.indexOf(e) + 1)], L = Math.hypot(e2[0] - e[0], e2[1] - e[1]) || 1, u = Math.min(1, 1 / L); K.siena('durys', 'vidus', pa === 'kambarys' ? 'medis-azuolas' : 'stiklas-matinis', e, [e[0] + (e2[0] - e[0]) * u, e[1] + (e2[1] - e[1]) * u], Z[k], 0.09, 2.2, { aukstas: aukId[k] });
          K.siena('pertvara', 'vidus', 'balta', f(i0, k, 0.45), J.taskas(i0, s * kor), Z[k], 0.1, hp, { aukstas: aukId[k] }); } } }
    }
    lubuSviesa(K, Array.from({ length: J.uzdara ? J.n + 1 : J.n - 1 }, (_, i) => J.taskas(J.uzdara ? i % J.n : i + 1, 0.25)), Z[k] + H[k] - st - 0.01, aukId[k]);
    const pusK = Math.max(4, Math.round(J.L / 40)); for (let q = 0; q < pusK; q++) { const a = Math.round(q * J.n / pusK), b = Math.round((q + 1) * J.n / pusK), o = [], v = []; for (let i = a; i <= b; i++) { o.push(J.taskas(i, kor)); v.unshift(J.taskas(i, -kor)); } K.zona(aukId[k], k ? 'koridorius' : 'vestibiulis', k ? 'Koridorius' : 'Vidinė gatvė', [...o, ...v], { atvira: true }); }
  }
  // oda ir stogas. Įėjimas – labiausiai į pietus nutolęs išorės taškas
  const K0 = konA(0); let ie = 0; K0.forEach((q, i) => { if (q[1] > K0[ie][1]) ie = i; }); const kr = 1.2;
  oda(K, p, Z.map((_, k) => konA(Math.min(k, n - 1))), Z, { karuna: kr, ang: [[0, ie - 3, ie + 3, 'iejimas']] }); if (J.uzdara) oda(K, p, Z.map((_, k) => konV(Math.min(k, n - 1))), Z, { karuna: kr, vidus: true });
  iejimas(K, [K0[ie][0], K0[ie][1] + 0.1], p);
  if (p.santvara) { const m = 2, pr = strypas(plA * n * 6, 8), isor = -0.5; for (let k = 0, r = 0; k < n; k += m, r++) { const k1 = Math.min(n, k + m); for (let i = (r % 2) * zk / 2; i < J.n - (J.uzdara ? 0 : zk / 2 - 0.01); i += zk) for (const s of [-1, 1]) { const j = i + s * zk / 2; if (!J.uzdara && (j < 0 || j > J.n)) continue; const f = (q, kk) => { const a = out(Math.floor(q), Math.min(kk, n - 1), isor), b = out(Math.ceil(q), Math.min(kk, n - 1), isor); return [ap((a[0] + b[0]) / 2), ap((a[1] + b[1]) / 2)]; }; K.el('rysys', kon, 'plienas-baltas', { kelias: [[...f(i, k), ap(Z[k])], [...f(j, k1), ap(Z[k1])]], profilis: pr.profilis, meta: { santvarineOda: true } }); } } }
  const zs = Z[n], vej = J.uzdara ? [eile(out, n - 1, 1)] : [konA(n - 1, 1)], svK = J.uzdara ? [konV(n - 1, 1)] : undefined;
  K.el('iranga', kon, p.zaluma > 0 ? 'zole' : 'plokstes-lauko', { kontura: vej[0], ...(svK ? { skyles: svK } : {}), pos: [vej[0][0][0], vej[0][0][1], ap(zs)], storis: 0.12, meta: { stogoDanga: true } });
  if (p.zaluma > 0) for (let i = 2; i < J.n - 1; i += 4) { const q = J.taskas(i, ((i * 0.618) % 1 - 0.5) * w * 0.9); if (Brs.some(([a, b]) => i >= a - 1 && i <= b + 1)) continue; K.deze('iranga', 'vidus', 'lapija', q[0], q[1], zs + 0.1, 3, 1.4, 1.2, { modelis: 'ateitis-lysve', kampas: (i * 40) % 180 }); if (i % 8 === 2) medis(K, q[0], q[1], ap(zs + 0.1), 3.4, 'medis-berzas', i % 3); }
  // kiemas žiedo viduje
  if (J.uzdara) { const R = p.ilgis / 2 - p.plotis; if (R > 9) { K.deze('baseinas', 'aplinka', 'vanduo', 0, 0, -0.02, ap(R * 0.7), ap(R * 0.7), 0.05, { modelis: 'ateitis-diskas' }); for (let i = 0; i < 16; i++) { const a = i * 2.39996, r = R * (0.48 + 0.34 * ((i * 0.618) % 1)); medis(K, Math.cos(a) * r, Math.sin(a) * r, 0, ap(5 + (i * 0.37 % 1) * 4), ['medis-berzas', 'medis-liepa', 'medis-pusis'][i % 3], i % 3, 'aplinka'); if (i % 2) zmogusL(K, Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r, i * 50, i); } } }
  for (let i = 0; i < 12; i++) { const q = J.taskas(Math.round((i + 0.5) / 12 * J.n), ((i * 0.618) % 1 - 0.5) * 2); zmogus(K, q[0], q[1], 0, i * 63, i); }
  return { n, lf: lf * kiekB, H: Z[n], plotis: Math.max(p.plotis, p.ilgis * 0.5), brd: { ca: brI * zg / 2, cb: (wv - kor) / 2 }, t, R: w, branduoliu: kiekB, plotisV: Math.min(J.L, p.ilgis), kd, st };
}
const zmogusL = (K, x, y, k, nr) => K.deze('zmogus', 'aplinka', 'figuros', x, y, 0, 0.5, 0.5, 1.75, { modelis: 'zmogus', kampas: k, meta: { vaizdui: { nr } } });

// ───────────────────────── būstinė aplink atriumą
export function atriumas(K, p) {
  const n = p.aukstai, Z = lygiai(n, p.aukstis, p.aukstis1), H = Z.slice(1).map((z, i) => ap(z - Z[i])), a = p.ilgis / 2, b = p.plotis / 2, lf = Math.min(2 * Math.floor((2 * (b - 10.3) - 6.4) / 2.3), Math.max(2, Math.ceil(liftuKiekis(a * b * 3.2 * n, n, p.aukstis) / 2) - 2)), bd = branduolioDydis(lf), t = branduolioSiena(n), D = 7.4, gal = 2.4, aukId = H.map((_, k) => `a${k + 1}`);
  const ata = ap(a - D - 1.9 - 2 * bd.cb - gal), at0 = ap(Math.max(bd.ca + 0.4, (b - D - gal) * Math.min(1, 0.55 + p.atriumas))), at1 = ap(b - D - gal), atb = (k) => ap(Math.min(at1, at0 + 0.0 * k)), xb = ap(ata + gal + bd.cb), r = 7;
  const N = Math.round((2 * (a + b)) * 2 / 1.8 / 8) * 8, pl = planas('keturkampis', a, b, N, r), kz = 4, nx = Math.max(2, Math.round((2 * ata) / 7.2)), kolY = at0 + gal - 0.5 > b - D ? b - D - 0.2 : at0 + 0.55, kolV = Array.from({ length: nx + 1 }, (_, i) => [-1, 1].map((s) => [-ata + i * 2 * ata / nx, s * kolY])).flat(), kolF = Array.from({ length: Math.ceil(N / kz) }, (_, i) => pl.ofs(i * kz, 0.9)), sum = (k) => supaprastink(pl.P.map((q) => q.map(ap))), anga = (k) => { const y = atb(k), q = 1.6, o = []; for (const [cx, cy, f] of [[ata - q, y - q, 0], [-(ata - q), y - q, 1], [-(ata - q), -(y - q), 2], [ata - q, -(y - q), 3]]) for (let i = 0; i <= 4; i++) { const u = (f + i / 4) * TAU / 4; o.push([ap(cx + q * Math.cos(u)), ap(cy + q * Math.sin(u))]); } return o; };
  const st = perdangosStoris(didziausiasNuotolis(sum(1), [anga(1)], [...kolV, ...kolF], [-1, 1].map((s) => [[s * xb - bd.cb, -bd.ca], [s * xb + bd.cb, -bd.ca], [s * xb + bd.cb, bd.ca], [s * xb - bd.cb, bd.ca]])));
  H.forEach((h, k) => K.aukstai.push({ id: aukId[k], nr: k + 1, z: Z[k], h, paskirtis: paskirtys(p.paskirtis, n)(k).aukstui, pav: `${k + 1} aukštas`, kontura: sum(k), skyles: k ? [anga(k)] : [], pasukta: 0 }));
  K.el('perdanga', kon, 'gelzbetonis-C35-balta', { kontura: sum(1), skyles: [anga(1)], pos: [a, 0, ap(Z[1] - st)], storis: st, meta: { rusis: 'įtempta' }, aukstas: 'a2', kartoti: Z.slice(1).map((z) => [0, 0, ap(z - Z[1])]) });
  const brs = [-1, 1].map((s) => branduolys(K, { x: s * xb, y: 0, ...bd, sukta: true }, { Z, H, aukId, nuo: 1, iki: n, t, medz: 'gelzbetonis-C40-balta', virsus: 1.6 }));
  // kolonos: prie fasado ir prie atriumo
  const zg = pl.perimetras / N, kd = kolona(zg * kz * (D + gal) * 0.78, n, st), kol = (x, y) => K.el('kolona', kon, `gelzbetonis-${kd.betonas}-balta`, { kelias: [[ap(x), ap(y), 0], [ap(x), ap(y), Z[n]]], profilis: `R${Math.round(kd.D * 1000)}`, meta: { N: kd.N, isnaudojimas: kd.isnaudojimas } });
  for (const q of [...kolF, ...kolV]) kol(...q);
  // patalpos: žiedas prie fasado, galerija aplink atriumą
  for (let k = 0; k < n; k++) { const P = paskirtys(p.paskirtis, n)(k), rb = ribos(N, Math.round(N / (P.zingsnis ? 14 : 6)), pl.ofs, D), hp = 3, id = aukId[k];
    for (let i = 0; i < rb.length - 1; i++) { const i0 = rb[i], i1 = rb[i + 1], o = [], v = []; for (let j = i0; j <= i1; j++) { o.push(pl.ofs(j, 0.2)); const q = pl.ofs(j, D); if (!v.length || Math.hypot(q[0] - v[0][0], q[1] - v[0][1]) > 0.02) v.unshift(q); }
      const [pa, pv, op] = P.patalpos[(i + k * 3) % P.patalpos.length]; K.zona(id, pa, `${pv} ${k + 1}.${i + 1}`, supaprastink([...o, ...v]), { atvira: op || undefined }); baldai(K, id, pa, o, [...v].reverse(), Z[k]);
      if (!op) { const vv = supaprastink2([...v].reverse()); K.el('pertvara', 'vidus', pa === 'kambarys' ? 'balta' : 'stiklas-skaidrus', { kelias: vv.map((q) => [ap(q[0]), ap(q[1]), ap(Z[k] + hp)]), dydis: [0.05, hp], aukstas: id }); const [e, e2] = ilgiausia(vv), L = Math.hypot(e2[0] - e[0], e2[1] - e[1]); { const d0 = Math.min(0.5, L * 0.1) / L, d1 = d0 + Math.min(1, L * 0.8) / L; K.siena('durys', 'vidus', pa === 'kambarys' ? 'medis-azuolas' : 'stiklas-matinis', [e[0] + (e2[0] - e[0]) * d0, e[1] + (e2[1] - e[1]) * d0], [e[0] + (e2[0] - e[0]) * d1, e[1] + (e2[1] - e[1]) * d1], Z[k], 0.09, 2.2, { aukstas: id }); } for (const j of [i0, i1]) K.siena('pertvara', 'vidus', 'balta', pl.ofs(j, 0.45), pl.ofs(j, D), Z[k], 0.1, hp, { aukstas: id }); } }
    const X = a - D, Y = b - D, y0 = atb(k), kv = (x0, yy0, x1, yy1) => [[x0, yy0], [x1, yy0], [x1, yy1], [x0, yy1]], g = (kk) => K.zona(id, k ? 'galerija' : 'vestibiulis', k ? 'Galerija' : 'Vestibiulis', kk, { atvira: true });
    g(kv(-X, y0, X, Y)); g(kv(-X, -Y, X, -y0)); for (const s of [-1, 1]) { const x0 = s > 0 ? ata : -X, x1 = s > 0 ? X : -ata, c0 = s * xb - bd.cb, c1 = s * xb + bd.cb; g(kv(x0, bd.ca, x1, y0)); g(kv(x0, -y0, x1, -bd.ca)); g(kv(x0, -bd.ca, c0, bd.ca)); g(kv(c1, -bd.ca, x1, bd.ca)); }
    if (!k) K.zona(id, 'atriumas', 'Atriumas', kv(-ata, -y0, ata, y0), { atvira: true });
    // balkono kraštas: balta briauna su šviesos linija, stiklo turėklas
    if (k) { const o = anga(k), sg = o.map((q, i) => [q, o[(i + 1) % o.length]]); for (const [u, v] of sg) { const nx2 = v[1] - u[1], ny2 = u[0] - v[0], L = Math.hypot(nx2, ny2) || 1, sh = (q, d) => [q[0] - nx2 / L * d, q[1] - ny2 / L * d]; void sh; K.siena('perdanga', 'vidus', 'balta', u, v, Z[k] - 0.62, 0.16, 0.74); K.siena('pertvara', 'vidus', 'stiklas-skaidrus', u, v, Z[k] + 0.12, 0.025, 0.95, { meta: { turekla: true } }); K.siena('pertvara', 'vidus', 'nerudijantis', u, v, Z[k] + 1.07, 0.06, 0.045); if (p.sviesos) K.siena('sviestuvas', 'iranga', p.sviesosSpalva, sh(u, -0.095), sh(v, -0.095), Z[k] - 0.56, 0.03, 0.05); }
      if (p.zaluma > 0) for (let i = 0; i < nx * 2; i++) for (const s of [-1, 1]) if ((i + k + (s > 0 ? 1 : 0)) % (p.zaluma > 1 ? 2 : 3) === 0) K.deze('iranga', 'vidus', 'lapija', -ata + 2.6 + i * (2 * ata - 5) / (nx * 2 - 1 || 1), s * (y0 + 0.5), Z[k], 2.4, 0.6, 1.1, { modelis: 'ateitis-lysve-svyra', kampas: s > 0 ? 180 : 0 }); }
  }
  // stiklo liftai atriume, tiltai, ekranai, sodas
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = s * (ata - 0.95), y = q * 1.5; if (q > 0) K.branduoliai[s > 0 ? 1 : 0].liftai += 2; K.deze('liftas', 'iranga', 'stiklas-skaidrus', x, y, 0, 2, 2, Z[n] - 0.4, { modelis: 'ateitis-liftas', kampas: s > 0 ? 180 : 0, prie: 'zeme', meta: { panoraminis: true, vaizdui: { z: Z[(q > 0 ? 1 : 2) % n] + 0.0, h: H.slice(0).map((v) => v) } } }); }
  for (let k = 2; k < n; k += 3) { const x = (k % 2 ? -1 : 1) * ata * 0.32, y = atb(k); K.deze('perdanga', kon, 'balta', x, 0, Z[k] - 0.45, 2.6, 2 * y + 0.4, 0.45, { meta: { tiltasAtriume: true } }); for (const s of [-1, 1]) { K.deze('pertvara', 'vidus', 'stiklas-skaidrus', x + s * 1.24, 0, Z[k], 0.025, 2 * y - 0.2, 1.05); if (p.sviesos) K.deze('sviestuvas', 'iranga', p.sviesosSpalva, x + s * 1.32, 0, Z[k] - 0.4, 0.04, 2 * y - 0.3, 0.05); } zmogus(K, x, y * 0.35, Z[k], 90, k); }
  if (p.ekranai) for (const s of [-1, 1]) { const x = s * (xb - bd.cb - 0.12), hE = Math.min(H[0] + H[1] - 2.2, 7.2); if (n > 1) K.deze('skydas', 'iranga', 'ekranas', x, s * 0, H[0] * 0.62, 0.12, Math.min(bd.ca * 1.2, 7), Math.min(hE, H[0] * 0.33 + 1.2), { modelis: 'ateitis-ekranas' }); }
  const g0 = [[-0.62, 0.45], [-0.62, -0.45], [0.62, 0.45], [0.62, -0.45], [0, 0]]; g0.forEach(([u, v], i) => { const x = u * ata, y = v * at0; K.deze('iranga', 'vidus', 'balta', x, y, 0, i === 4 ? 9 : 5, i === 4 ? 5 : 3.2, 0.5, { modelis: 'ateitis-sodo-sala', meta: { vaizdui: { nr: i % 3 } } }); medis(K, x, y, 0.42, Math.min(Z[Math.min(2, n)] * 0.95, i === 4 ? 8.5 : 6.4), i % 2 ? 'medis-liepa' : 'medis-berzas', i % 3); });
  priimamasis(K, 0, at0 + gal * 0.4 > Y0(b, D) ? at0 - 1.4 : at0 - 1.6, 0, 180); for (let i = 0; i < 26; i++) { const x = ((i * 0.618) % 1 - 0.5) * 1.8 * ata, y = ((i * 0.381) % 1 - 0.5) * 1.8 * at0; if (g0.some(([u, v], j) => Math.abs(x - u * ata) < (j === 4 ? 5.5 : 3.4) && Math.abs(y - v * at0) < (j === 4 ? 3.4 : 2.4))) continue; zmogus(K, x, y, 0, i * 47, i); }
  // stogas: stiklo stogas virš atriumo su baltomis sijomis
  const zs = Z[n], ny = Math.max(3, Math.round(2 * ata / 3)), kel = 1.1; for (let i = 0; i <= ny; i++) { const x = -ata + i * 2 * ata / ny; K.el('sija', kon, 'plienas-baltas', { kelias: [[ap(x), ap(-at0 - 0.4), ap(zs + 0.25)], [ap(x), 0, ap(zs + kel + 0.25)], [ap(x), ap(at0 + 0.4), ap(zs + 0.25)]], profilis: atriumoSija(2 * at0 + 0.8, 2 * ata / ny), meta: { stogoSija: true } }); }
  for (const s of [-1, 1]) K.el('langas', 'iranga', 'stiklas-skaidrus', { plokstuma: [[-ata - 0.3, s * (at0 + 0.5), ap(zs + 0.52)], [ata + 0.3, s * (at0 + 0.5), ap(zs + 0.52)], [ata + 0.3, 0, ap(zs + kel + 0.52)], [-ata - 0.3, 0, ap(zs + kel + 0.52)]], storis: 0.04, prie: 'sija1', meta: { sviesstogis: true } });
  const apv = (d) => [[-ata - d, -at0 - d], [ata + d, -at0 - d], [ata + d, at0 + d], [-ata - d, at0 + d]]; for (let i = 0; i < 4; i++) { const u = apv(0.5)[i], v = apv(0.5)[(i + 1) % 4]; K.siena('siena', kon, 'kompozitas-baltas', u, v, zs, 0.2, 0.46); }
  K.el('iranga', kon, p.zaluma > 0 ? 'zole' : 'plokstes-lauko', { kontura: supaprastink(pl.P.map((_, i) => pl.ofs(i, 0.7).map(ap))), skyles: [apv(1.0)], pos: [a, 0, zs], storis: 0.12, meta: { stogoDanga: true } }); parapetas(K, pl, zs);
  if (p.zaluma > 0) for (let i = 0; i < N; i += 5) { const q = pl.ofs(i, 3.4); K.deze('iranga', 'vidus', 'lapija', q[0], q[1], zs + 0.1, 3, 1.4, 1.2, { modelis: 'ateitis-lysve', kampas: (i * 40) % 180 }); if (i % 10 === 0) medis(K, q[0], q[1], ap(zs + 0.1), 3.6, 'medis-berzas', i % 3); }
  registroFasadas(K, p, 1, n); iejimas(K, [0, b + 0.15], p);
  return { n, lf: lf * 2 + 4, H: zs, plotis: 2 * a, brd: bd, t, R: b, branduoliu: 2, kd, st, plotisV: 2 * a, atriumas: { ilgis: 2 * ata, plotis: 2 * at0, aukstis: zs } };
}
const Y0 = (b, D) => b - D;
/** Vamzdinė plieno kolona: klupdymas pagal EN 1993-1-1 6.3.1, S355. */
function plienoKolona(N, L) { for (const D of [406, 508, 610, 711, 813]) for (const t of [16, 20, 25, 32, 40]) { const d = D - 2 * t, A = Math.PI * (D * D - d * d) / 4, i = Math.sqrt(D * D + d * d) / 4, l = L * 1000 / i / (Math.PI * Math.sqrt(210000 / 355)), F = 0.5 * (1 + 0.21 * (l - 0.2) + l * l), chi = l <= 0.2 ? 1 : 1 / (F + Math.sqrt(F * F - l * l)); if (chi * A * 355 / 1000 > N * 1.05) return `CHS${D}x${t}`; } return 'CHS914x50'; }
/** Stiklinio stogo sija: dėžinis profilis pagal momentą ir įlinkį L/200; w – sniegas II rajone ir stiklo stogas. */
function atriumoSija(L, zing) { const w = (1.35 * 0.55 + 1.3 * 0.8 * 1.6) * zing, wk = (0.55 + 0.8 * 1.6) * zing; for (let h = 300; h < 1500; h += 50) for (const t of [10, 12, 16, 20]) { const b = 200, I = (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12, W = (b * h * h - (b - 2 * t) * (h - 2 * t) ** 2) / 4; if (w * L * L / 8 < W * 355 / 1e6 * 0.86 && 5 * wk * L ** 4 / (384 * 210e6 * I / 1e12) < L / 210) return `RHS${h}x${b}x${t}`; } return 'RHS1500x200x20'; }
const ilgiausia = (k) => { let g = [k[0], k[1]], m = 0; for (let i = 1; i < k.length; i++) { const L = Math.hypot(k[i][0] - k[i - 1][0], k[i][1] - k[i - 1][1]); if (L > m) { m = L; g = [k[i - 1], k[i]]; } } return g; };
const supaprastink2 = (k) => k.filter((p, i) => { if (!i || i === k.length - 1) return true; const a = k[i - 1], b = k[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L > 0.004; });
function parapetas(K, pl, z, medz = 'kompozitas-baltas') { const k = supaprastink(pl.P.map((_, i) => pl.ofs(i, 0.14).map(ap))); k.forEach((q, i) => K.siena('siena', kon, medz, q, k[(i + 1) % k.length], z, 0.26, 0.9, { meta: { parapetas: true } })); }

// ───────────────────────── blokai: konsolių sluoksniai ir „vartai“
/** Blokas – suapvalintas stačiakampis su savo poslinkiu; po juo gali būti kitas blokas arba oras. */
function blokas(K, p, { a, b, x = 0, y = 0, k0, k1, Z, brs, apacia, pask, pav = '', nViso }) {
  const zz = Z.slice(k0, k1 + 1), n = k1 - k0, H = zz.slice(1).map((z, i) => ap(z - zz[i])), N = Math.round((a + b) * 4 / 1.8 / 8) * 8, pl = planas('keturkampis', a, b, N, 3.2), f = (i, D) => { const q = pl.ofs(i, D); return [ap(q[0] + x), ap(q[1] + y)]; }, kont = supaprastink(pl.P.map((_, i) => f(i, 0))), D = 6.2, st = nViso.st || 0.3, aukId = H.map((_, k) => `${pav || 'a'}${k0 + k + 1}`);
  H.forEach((h, k) => K.aukstai.push({ id: aukId[k], nr: k0 + k + 1, z: zz[k], h, paskirtis: pask(k0 + k).aukstui, pav: `${pav ? pav + ' · ' : ''}${k0 + k + 1} aukštas`, kontura: kont, skyles: [], pasukta: 0 }));
  const zp = [...(k0 ? [ap(zz[0] - st)] : []), ...zz.slice(1, k1 === nViso.n || nViso.laisvas ? undefined : -1).map((z) => ap(z - st))]; K.el('perdanga', kon, 'gelzbetonis-C35-balta', { meta: { rusis: 'įtempta' }, kontura: kont, pos: [kont[0][0], kont[0][1], zp[0]], storis: st, aukstas: aukId[0], kartoti: zp.map((z) => [0, 0, ap(z - zp[0])]) });
  if (k1 !== nViso.n && !nViso.laisvas) K.el('perdanga', kon, 'gelzbetonis-C35-balta', { kontura: supaprastink(pl.P.map((_, i) => f(i, 0.03))), pos: [kont[0][0], kont[0][1], ap(zz[n] - 2 * st - 0.02)], storis: st, aukstas: aukId[n - 1], meta: { terasa: true, rusis: 'įtempta' } });
  const kz = 4, zg = pl.perimetras / N, kd = kolona(zg * kz * 5 * (nViso.kf || 1), nViso.n - k0, st), plk = plienoKolona(kolona(zg * kz * 5 * (nViso.kf || 1), k1 - k0, st).N * 1.7, H[0]); let konsole = 0, kab = [];
  for (let i = 0; i < N; i += kz) { const q = f(i, 0.75), rem = !k0 || !apacia || apacia.some((A) => Math.abs(q[0] - A.x) <= A.a - 0.3 && Math.abs(q[1] - A.y) <= A.b - 0.3); if (k0 && !rem) { kab.push(i); const d = Math.min(...apacia.map((A) => Math.hypot(Math.max(0, Math.abs(q[0] - A.x) - A.a), Math.max(0, Math.abs(q[1] - A.y) - A.b)))); konsole = Math.max(konsole, d); }
    K.el('kolona', kon, rem ? `gelzbetonis-${kd.betonas}-balta` : 'plienas-baltas', { kelias: [[...q, zz[0]], [...q, zz[n]]], profilis: rem ? `R${Math.round(kd.D * 1000)}` : plk, meta: { N: kd.N, isnaudojimas: kd.isnaudojimas } }); }
  let sv = null; if (k0) { // aukšto aukščio santvara per visą bloko perimetrą – perduoda konsolę į atremtas kolonas ir branduolį
    const L = Math.max(3, konsole), h = H[0]; sv = nViso.tarpas ? perdavimoSantvara(2 * nViso.tarpas, b, h, zg * kz, n) : santvara(L, h * Math.min(2, n), 5 * 9.5 * 1.4 * n); sv.L = ap(konsole);
    for (let i = 0; i < N; i += kz) { const u = f(i, 0.75), v = f(i + kz, 0.75), e = (i / kz) % 2; if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 1.5) continue; const xv = (u[0] + v[0]) / 2, dalis = nViso.tarpas ? { santvara: Math.abs(xv) < nViso.tarpas ? 'tarpas' : xv < 0 ? 'kaire' : 'desine' } : {}; /* tarpą dengianti dalis ir dalys virš bokštų – atskiros santvaros */ K.el('santvara', kon, 'plienas-baltas', { kelias: [[...(e ? u : v), ap(zz[1] - st)], [...(e ? v : u), zz[0]]], profilis: sv.profilis, meta: { konsoles: true, N: sv.N, ...dalis } }); for (const z of [zz[0] + 0.15, zz[1] - st - 0.15]) K.el('santvara', kon, 'plienas-baltas', { kelias: [[...u, ap(z)], [...v, ap(z)]], profilis: sv.profilis, meta: { konsoles: true, ...dalis } }); }
    // apačios apdaila ir šviesos linija konsolės pakraštyje
    K.el('perdanga', 'vidus', 'kompozitas-baltas', { kontura: supaprastink(pl.P.map((_, i) => f(i, 0.05))), pos: [kont[0][0], kont[0][1], ap(zz[0] - st - 0.12)], storis: 0.1, aukstas: aukId[0] });
    if (p.sviesos) kont.forEach((q, i) => { const w = kont[(i + 1) % kont.length], m = supaprastink(pl.P.map((_, j) => f(j, 0.8))); void m; const s = (e) => [x + (e[0] - x) * (1 - 0.9 / a), y + (e[1] - y) * (1 - 0.9 / b)]; K.siena('sviestuvas', 'iranga', p.sviesosSpalva, s(q), s(w), zz[0] - st - 0.155, 0.12, 0.03); }); }
  for (let k = 0; k < n; k++) { const P = pask(k0 + k), rb = ribos(N, Math.max(6, Math.round(N / (P.zingsnis ? 12 : 6))), f, D), id = aukId[k], hp = 3;
    for (let i = 0; i < rb.length - 1; i++) { const i0 = rb[i], i1 = rb[i + 1], o = [], v = []; for (let j = i0; j <= i1; j++) { o.push(f(j, 0.2)); const q = f(j, D); if (!v.length || Math.hypot(q[0] - v[0][0], q[1] - v[0][1]) > 0.02) v.unshift(q); }
      const [pa, pv, op] = P.patalpos[(i + k * 3) % P.patalpos.length]; K.zona(id, pa, `${pv} ${k0 + k + 1}.${i + 1}`, supaprastink([...o, ...v]), { atvira: op || undefined }); baldai(K, id, pa, o, [...v].reverse(), zz[k]); if (!op) { const vv = supaprastink2([...v].reverse()); if (vv.length > 1) { K.el('pertvara', 'vidus', pa === 'kambarys' ? 'balta' : 'stiklas-skaidrus', { kelias: vv.map((q) => [q[0], q[1], ap(zz[k] + hp)]), dydis: [0.05, hp], aukstas: id }); const [e, e2] = ilgiausia(vv), L = Math.hypot(e2[0] - e[0], e2[1] - e[1]), u = Math.min(1, 1.2 / L); K.siena('durys', 'vidus', pa === 'kambarys' ? 'medis-azuolas' : 'stiklas-matinis', [e[0] + (e2[0] - e[0]) * u * 0.2, e[1] + (e2[1] - e[1]) * u * 0.2], [e[0] + (e2[0] - e[0]) * u, e[1] + (e2[1] - e[1]) * u], zz[k], 0.09, 2.2, { aukstas: id }); } K.siena('pertvara', 'vidus', 'balta', f(i0, 0.45), f(i0, D), zz[k], 0.1, hp, { aukstas: id }); } }
    const X0 = x - a + D, X1 = x + a - D, Y0_ = y - b + D, Y1 = y + b - D, dal = brs.length > 1 ? brs.map((_, i) => [X0 + (X1 - X0) * i / brs.length, X0 + (X1 - X0) * (i + 1) / brs.length]) : [[X0, X1]];
    brs.forEach((br, i) => { const [u, v] = dal[i], q = [[u, Y0_], [v, Y0_], [v, Y1], [u, Y1]], [cx, cy] = br.centras, [pa, pb] = br.pusplociai, xx = [cx - pa, cx + pa], yy = [cy - pb, cy + pb], z = (e) => K.zona(id, k0 + k ? 'koridorius' : 'vestibiulis', k0 + k ? 'Koridorius' : 'Vestibiulis', e, { atvira: true }), R = (x0, y0, x1, y1) => { if (x1 - x0 > 0.3 && y1 - y0 > 0.3) z([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); }; if (vidurys(K, id, P.aukstui, k0 + k + 1 + i, q, br.kontura, br.centras, zz[k], sektoriai)) return; R(u, Y0_, v, yy[0]); R(u, yy[1], v, Y1); R(u, yy[0], xx[0], yy[1]); R(xx[1], yy[0], v, yy[1]); }); }
  return { kont, pl, f, N, D, st, kd, sv, konsole: ap(konsole), Z: zz };
}
export function konsoles(K, p) {
  const n = p.aukstai, Z = lygiai(n, p.aukstis, p.aukstis1), H = Z.slice(1).map((z, i) => ap(z - Z[i])), a = p.ilgis / 2, b = p.plotis / 2, lf0 = liftuKiekis(4 * a * b * n * 0.93, n, p.aukstis), gil = b > 17.5 && lf0 > 6, maksL = (gil ? 3 : 2) * Math.max(1, Math.floor((2 * (a * 0.86 - 6.2 - 1.7) - 6.4) / 2.3)), bd = branduolioDydis(Math.min(lf0, maksL), gil), lf = bd.liftai, t = branduolioSiena(n), kB = Math.max(2, Math.min(5, Math.round(n / 3))), rib = Array.from({ length: kB + 1 }, (_, i) => Math.round(i * n / kB)), pask = paskirtys(p.paskirtis, n);
  const br = branduolys(K, { ...bd }, { Z, H, aukId: H.map((_, k) => `a${k + 1}`), zonos: false, nuo: 1, iki: n, t, medz: 'gelzbetonis-C50-balta' });
  const posl = [[-0.3, 0], [0.55, -0.25], [-0.6, 0.4], [0.7, 0.1], [-0.35, -0.5]], ribX = a - 6.2 - bd.ca - 1.7, ribY = b - 6.2 - bd.cb - 1.7, B = [], Q = []; let ap0 = null;
  for (let i = 0; i < kB; i++) { const m = i ? 1 : 0.86, x = ap(Math.max(-ribX * 0.98, Math.min(ribX * 0.98, posl[i][0] * p.konsole / 1.34)) * (i ? 1 : 0.4)), y = ap(Math.max(-ribY * 0.98, Math.min(ribY * 0.98, posl[i][1] * p.konsole / 1.34)) * (i ? 1 : 0.4)); Q.push({ a: ap(Math.max(6.2 + bd.ca + 1.7 + Math.abs(x), a * m)), b: ap(Math.max(6.2 + bd.cb + 1.7 + Math.abs(y), b * m)), x, y }); }
  // vidinės kolonos: tos pačios vietos visuose blokuose, todėl apkrova eina tiesiai į pamatą
  const vidK = []; for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const x = i ? ap(Math.sign(i) * (bd.ca + (Math.abs(i) - 0.35) * 7.6)) : 0, y = j ? ap(Math.sign(j) * (bd.cb + (Math.abs(j) - 0.35) * 7.6)) : 0; if (Math.abs(x) < bd.ca + 1 && Math.abs(y) < bd.cb + 1) continue; if (Q.every((q) => Math.abs(x - q.x) < q.a - 2.6 && Math.abs(y - q.y) < q.b - 2.6)) vidK.push([x, y]); }
  const brK = [br.kontura], stB = Math.max(...Q.map((q) => { const pl = planas('keturkampis', q.a, q.b, 64, 3.2), f = (i, D) => { const e = pl.ofs(i, D); return [e[0] + q.x, e[1] + q.y]; }, kz = Math.max(1, Math.round(7.2 / (pl.perimetras / 64))); return perdangosStoris(didziausiasNuotolis(pl.P.map((_, i) => f(i, 0)), [], [...vidK, ...Array.from({ length: Math.floor(64 / kz) }, (_, i) => f(i * kz, 0.75))], brK), 37); })), kdV = kolona(58, n, stB);
  Q.forEach((q, i) => { B.push({ ...blokas(K, p, { ...q, k0: rib[i], k1: rib[i + 1], Z, brs: [br], apacia: ap0 ? [ap0] : null, pask, nViso: { n, st: stB, kf: 2.7 } }), q, k0: rib[i], k1: rib[i + 1] }); ap0 = q; });
  for (let k = 0; k < n; k++) for (const [pa, v, q, o] of branduolioZonos(bd)) K.zona(`a${k + 1}`, pa, v, q, o);
  for (const [x, y] of vidK) K.el('kolona', kon, `gelzbetonis-${kdV.betonas}-balta`, { kelias: [[x, y, 0], [x, y, Z[n]]], profilis: `R${Math.round(kdV.D * 1000)}`, meta: { N: kdV.N, isnaudojimas: kdV.isnaudojimas } });
  // terasos ant apatinių blokų: žolė, augalai, turėklas
  B.forEach((w, i) => { const z = w.Z.at(-1), v = B[i + 1]; if (v) { const st = w.st, zT = ap(z - st - 0.02); const viduj = (q) => Math.abs(q[0] - v.q.x) < v.q.a + 1.1 && Math.abs(q[1] - v.q.y) < v.q.b + 1.1; for (let j = 0; j < w.N; j += 2) { const u = w.f(j, 1.3), e = w.f(j + 2, 1.3), c = [(u[0] + e[0]) / 2, (u[1] + e[1]) / 2]; if (viduj(c)) continue; const g1 = w.f(j, 0.12), g2 = w.f(j + 2, 0.12); K.siena('pertvara', 'vidus', 'stiklas-skaidrus', g1, g2, zT, 0.03, 1.15, { meta: { turekla: true } }); if (p.zaluma > 0) { K.deze('iranga', 'vidus', 'lapija', c[0], c[1], zT, 2.6, 0.9, 1.1, { modelis: 'ateitis-lysve', kampas: ap(Math.atan2(e[1] - u[1], e[0] - u[0]) * 57.2958) }); if (j % 6 === 0) medis(K, c[0], c[1], zT, 3.4, 'medis-berzas', j % 3); } } } });
  const vir = B.at(-1); stogas(K, p, vir.pl.P.map((_, i) => vir.f(i, 0.5)), Z[n], { c: [vir.q.x, vir.q.y], R: Math.min(vir.q.a, vir.q.b) * 0.66 }); vir.f && vir.pl && parapetas(K, { P: vir.pl.P, ofs: vir.f }, Z[n]);
  registroFasadas(K, p, 1, n); iejimas(K, [B[0].q.x, B[0].q.y + B[0].q.b + 0.15], p); priimamasis(K, B[0].q.x, B[0].q.y + B[0].q.b - 4.5, 0, 0); for (let i = 0; i < 10; i++) { const q = B[0].f(i * 7, 2 + (i * 0.618 % 1) * 3); zmogus(K, q[0], q[1], 0, i * 60, i); }
  return { n, lf, H: Z[n], plotis: Math.min(2 * a, 2 * b), brd: bd, t, R: b, kd: B[0].kd, st: B[0].st, konsole: Math.max(...B.map((q) => q.konsole)), sv: B.map((q) => q.sv).filter(Boolean).sort((q, w) => w.N - q.N)[0], blokuAukstai: Math.max(...rib.slice(1).map((q, i) => q - rib[i])) };
}

export function vartai(K, p) {
  const n = p.aukstai, top = Math.max(2, Math.min(5, Math.round(n / 4))), Z = lygiai(n, p.aukstis, p.aukstis1), H = Z.slice(1).map((z, i) => ap(z - Z[i])), b = p.plotis / 2, lf0 = Math.ceil(liftuKiekis(p.ilgis * p.plotis * n * 0.78, n, p.aukstis) / 2), gil = b > 15.9, maksL = (gil ? 3 : 2) * Math.max(1, Math.floor((2 * (p.ilgis * 0.36 - 7.9) - 6.4) / 2.3)), bd = branduolioDydis(Math.min(lf0, maksL), gil), lf = bd.liftai, aT = ap(Math.max(6.2 + bd.ca + 1.7, Math.min(p.ilgis * 0.21, bd.ca + 13))), X = ap(p.ilgis / 2 - aT), t = branduolioSiena(n), pask = paskirtys(p.paskirtis, n);
  const nT = n - top, brs = [-1, 1].map((s, i) => branduolys(K, { x: s * X, y: 0, ...bd }, { Z, H, aukId: H.map((_, k) => (k < nT ? `${'AB'[i]}${k + 1}` : `a${k + 1}`)), zonos: false, nuo: 1, iki: n, t, medz: 'gelzbetonis-C50-balta' })), nV = { n, laisvas: true, tarpas: ap(X - aT) + 0.5, st: 0.36, kf: 1.15 };
  const B = [-1, 1].map((s, i) => blokas(K, p, { a: aT, b, x: s * X, y: 0, k0: 0, k1: nT, Z, brs: [brs[i]], apacia: null, pask, pav: 'AB'[i], nViso: { n, st: 0.36, kf: 1.4 } }));
  const V = blokas(K, p, { a: p.ilgis / 2, b, k0: nT, k1: n, Z, brs, apacia: [-1, 1].map((s) => ({ a: aT, b, x: s * X, y: 0 })), pask, pav: '', nViso: nV });
  for (let k = 0; k < n; k++) brs.forEach((br, i) => { for (const [pa, v, q, o] of branduolioZonos(bd, br.centras[0], 0)) K.zona(k < nT ? `${'AB'[i]}${k + 1}` : `a${k + 1}`, pa, v, q, o); });
  stogas(K, p, V.pl.P.map((_, i) => V.f(i, 0.5)), Z[n], { R: b * 0.6 }); parapetas(K, { P: V.pl.P, ofs: V.f }, Z[n]); registroFasadas(K, p, 1, n); for (const s of [-1, 1]) { iejimas(K, [s * X, b + 0.15], p); priimamasis(K, s * X, b - 4.5, 0, 0); }
  for (let i = 0; i < 12; i++) { const q = B[i % 2].f(i * 5, 2 + (i * 0.618 % 1) * 3); zmogus(K, q[0], q[1], 0, i * 60, i); }
  const L = ap(2 * (X - aT)), sv = V.sv || santvara(L / 2, Z[n] - Z[nT], b * 9.5 * 1.4 * top); return { n, lf: lf * 2, H: Z[n], plotis: 2 * b, brd: bd, t, R: b, kd: B[0].kd, st: B[0].st, tarpatramis: L, sv, branduoliu: 2, virsus: top };
}

// ───────────────────────── stiklo kupolas su terasomis
export function kupolas(K, p) {
  const R = Math.max(22, p.ilgis / 2), Hk = ap(Math.min(R * 0.95, Math.max(p.aukstis1 + (p.aukstai - 1) * p.aukstis + 7.5, R * 0.5))), kup = (z) => R * Math.sqrt(Math.max(0, 1 - (z / Hk) ** 2)), n = p.aukstai, Z = lygiai(n, p.aukstis, p.aukstis1), H = Z.slice(1).map((z, i) => ap(z - Z[i])), bd = branduolioDydis(R > 50 ? 8 : 4), rb = Math.hypot(bd.ca, bd.cb), t = 0.25, aukId = H.map((_, k) => `a${k + 1}`), N = 64;
  const rr = (k) => ap(Math.max(rb + 3.4, Math.min(R * (0.72 - 0.075 * k), kup(Z[Math.min(k, n - 1)] + 3.6) - 2.4))), ap0 = (r, m = N) => Array.from({ length: m }, (_, i) => [ap(r * Math.cos(i / m * TAU)), ap(r * Math.sin(i / m * TAU))]);
  const br = branduolys(K, { ...bd }, { Z: Z.slice(0, n), H: H.slice(0, n - 1), aukId, zonos: false, nuo: 1, iki: n, t, medz: 'betonas-baltas', virsus: 3.4 });
  H.forEach((h, k) => { K.aukstai.push({ id: aukId[k], nr: k + 1, z: Z[k], h: k === n - 1 ? ap(Hk - Z[k]) : h, paskirtis: k ? 'terasa' : 'sodas', pav: k ? `${k + 1} terasa` : 'Sodas', kontura: ap0(k ? rr(k) : R - 0.4), skyles: [], pasukta: 0 });
    const kil = ap0(k ? rr(k) - 0.15 : R - 0.6); sektoriai(kil, br.kontura, [0, 0]).forEach((s, i) => K.zona(aukId[k], k ? 'poilsis' : 'sodas', k ? ['Kavinė', 'Skaitykla', 'Darbo terasa', 'Orchidėjų terasa'][i % 4] : ['Tropinis sodas', 'Vandens sodas', 'Paparčių slėnis', 'Įėjimo aikštė'][i % 4], s, { atvira: true })); for (const [pa, v, q, o] of branduolioZonos(bd)) K.zona(aukId[k], pa, v, q, o); });
  const rk = Math.max(rb + 1.2, rr(n - 1) - 1.1), rk2 = rr(1) - 1.6, zied = [rk, ...(rk2 - rk > 5 ? [rk2] : [])].map((q, i) => ({ q, c: Math.max(6, Math.round(TAU * q / (i ? 9 : 8))), iki: i ? 1 : n - 1 })), dn = (k) => didziausiasNuotolis(ap0(rr(k)), [], zied.filter((q) => q.iki >= k).flatMap(({ q, c }) => Array.from({ length: c }, (_, i) => [q * Math.cos((i + 0.5) / c * TAU), q * Math.sin((i + 0.5) / c * TAU)])), [br.kontura]), st = perdangosStoris(Math.max(...Array.from({ length: n - 1 }, (_, i) => dn(i + 1)))), kd = `R${R > 50 ? 900 : 700}`;
  for (const { q, c, iki } of zied) for (let i = 0; i < c; i++) { const u = (i + 0.5) / c * TAU; K.el('kolona', kon, 'gelzbetonis-C40-balta', { kelias: [[ap(q * Math.cos(u)), ap(q * Math.sin(u)), 0], [ap(q * Math.cos(u)), ap(q * Math.sin(u)), Z[iki]]], profilis: kd }); }
  for (let k = 1; k < n; k++) { const r = rr(k); K.el('perdanga', kon, 'gelzbetonis-C35-balta', { meta: { rusis: 'įtempta' }, kontura: ap0(r), pos: [r, 0, ap(Z[k] - st)], storis: st, aukstas: aukId[k] });
    const m = 48; for (let i = 0; i < m; i++) { const u = [r * Math.cos(i / m * TAU), r * Math.sin(i / m * TAU)], v = [r * Math.cos((i + 1) / m * TAU), r * Math.sin((i + 1) / m * TAU)]; K.siena('pertvara', 'vidus', 'stiklas-skaidrus', u, v, Z[k], 0.03, 1.1, { meta: { turekla: true } }); if (p.sviesos) K.siena('sviestuvas', 'iranga', p.sviesosSpalva, u, v, Z[k] - 0.25, 0.09, 0.06); if (p.zaluma > 0 && i % 3 === k % 3) K.deze('iranga', 'vidus', 'lapija', u[0] * (1 - 0.75 / r), u[1] * (1 - 0.75 / r), Z[k], ap(TAU * r / m), 0.8, 1.1, { modelis: 'ateitis-lysve-svyra', kampas: ap((i + 0.5) / m * 360 + 270) }); }
    for (let i = 0; i < 5; i++) { const q = i * 1.7 + k, d = r - 2.2; zmogus(K, d * Math.cos(q), d * Math.sin(q), Z[k], i * 80, i + k); } }
  // tinklinis kupolas: rombai iš plieno vamzdžių, stiklas – vienas elementas
  const eil = Math.max(6, Math.round(Hk * 1.35 / 4.2)), m = Math.max(20, Math.round(TAU * R / 5.2 / 2) * 2), mz = (r, i) => { const f = r / eil * Math.PI / 2 * 0.94, z = Hk * Math.sin(f), q = R * Math.cos(f), u = (i + (r % 2) / 2) / m * TAU; return [ap(q * Math.cos(u)), ap(q * Math.sin(u)), ap(z)]; }, l = TAU * R / m, pr = strypas(1.6 * R * l * 1.2 + 60, l), strypai = [];
  for (let r = 0; r <= eil; r++) for (let i = 0; i < m; i++) { const s = r % 2; if (r < eil) { strypai.push([mz(r, i), mz(r + 1, i - (s ? 0 : 1) + (s ? 1 : 0))], [mz(r, i), mz(r + 1, i + (s ? 0 : 0))]); } if (r) strypai.push([mz(r, i), mz(r, i + 1)]); }
  for (const s of strypai) K.el('rysys', kon, 'plienas-baltas', { kelias: s, profilis: `CHS${Math.max(140, Math.round(pr.D * 500))}x8`, meta: { tinklinisKupolas: true } });
  K.fasadai.push({ id: K.id('f'), nuo: 1, iki: 99, krastas: 'visi', sistema: 'lenkta-oda', modulis: [2, 0], medz: 'stiklas-skaidrus', param: {} });
  K.deze('iranga', 'iranga', 'stiklas-skaidrus', 0, 0, 0, 2 * R, 2 * R, Hk, { modelis: 'ateitis-kupolas', meta: { sistema: 'lenkta-oda', paskirtis: 'fasadas', plotas: Math.round(TAU * R * Hk * 0.94), vaizdui: { R, H: Hk, eil, m } } });
  K.el('pamatas', kon, 'betonas-baltas', { kontura: ap0(R + 0.55, 96), skyles: [ap0(R - 0.35, 96)], pos: [R + 0.55, 0, 0], storis: 0.55 });
  // sodas: medžiai, vanduo, takai
  K.deze('baseinas', 'vidus', 'vanduo', -R * 0.52, R * 0.3, 0, ap(R * 0.42), ap(R * 0.3), 0.06, { modelis: 'ateitis-diskas' });
  for (let i = 0; i < Math.round(R * 1.5); i++) { const q = i * 2.39996, d = Math.max(rb + 2.2, R * 0.92 * Math.sqrt((i + 1.5) / (R * 1.5))), x = d * Math.cos(q), y = d * Math.sin(q); if (Math.hypot((x + R * 0.52) / (R * 0.27), (y - R * 0.3) / (R * 0.2)) < 1 || (Math.abs(x) < 3 && y > 0) || d > R - 2.5) continue; const uz = [1, 2].some((k) => k < n && d < rr(k) + 1.5), h = uz ? Z[1] * 0.62 : Math.max(3, Math.min(9, kup(0) > d ? Hk * Math.sqrt(1 - (d / R) ** 2) * 0.55 : 3)); medis(K, x, y, 0, ap(h), ['medis-pusis', 'medis-liepa', 'medis-berzas'][i % 3], i % 3); K.deze('iranga', 'vidus', 'lapija', x + 1.2, y + 0.6, 0, 2.6, 1.4, 1.1, { modelis: 'ateitis-lysve', kampas: (i * 50) % 180 }); }
  for (let i = 0; i < 12; i++) zmogus(K, ((i * 0.618) % 1 - 0.5) * 4, rb + 2 + i * (R - rb - 5) / 12, 0, i * 71, i); iejimas(K, [0, R + 0.4], p);
  return { n, lf: bd.liftai, H: Hk, plotis: 2 * R, brd: bd, t, R, kupolas: { R, Hk, strypu: strypai.length, profilis: pr.profilis }, st };
}
