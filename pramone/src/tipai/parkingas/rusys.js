// Požeminis parkingas po kitu pastatu: bet koks kontūras, svetimos kolonos ir branduoliai. Gryna logika, be 3D.
//   import { rusioParkingas } from '../parkingas/rusys.js';
//   const r = rusioParkingas(kontura, { lygiai: 2, z: 0, aukstis: 3.3, kolonos: [[x, y, b, h], …], branduoliai: [kontūras, …], sklypas });
//   → { aukstai, elementai, zonos, vietos, vietu, rampa, anga, isvaziavimas, radiniai, kontura } arba vietu = 0 su paaiškinimu radiniuose.
// Kolonas, laiptines ir liftus piešia pastatas; čia jie – kliūtys. Rampa „vidine“: pastatas turi išpjauti `anga` savo 1 aukšto grindyse;
// `laiptines: 'auto'` – jei iki laiptinės per toli, palei sieną pridedami laiptinių blokai su išėjimu į paviršių (`uzstatyta` – pastato kontūras žemėje, ten jie neišeina);
// `juosta: true` – pastatas turi savo perdangas ir pamatą, čia pridedama tik rampos juostos perdanga, pamatas ir kolonos ties buvusia siena.
// rampa „isore“: rūsys praplatinamas rampos juosta už pastato, tada `kontura` didesnė už duotąją. „auto“ – išorinė, jei telpa sklype.
import { Rinkiklis } from './index.js';
import { Statyklis, staciakampis, plotas, viduje, apv } from '../hangaras/statyklis.js';
import { centras } from '../../branduolys/geom.js';
import { tiesiosIlgis, RIBOS } from '../../bendra/rampos.js';
import { MASINOS, AUTO_SPALVOS, AUTO_RUSYS, maisa } from '../../bendra/masinos.js';
import { R, kertasi, telpa, pasiekiama, suSkylemis } from './isdestymas.js';
import { evakuacija, kelioRiba, neigaliujuReikia, salt, NORMOS } from './tikrink.js';

const SIENA = 0.3, TARPAS = 0.15, ZIOTYS = 5.5;
const dez = (k) => { const x = k.map((p) => p[0]), y = k.map((p) => p[1]); return R(Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)); };
const sukti = (f) => { const c = Math.cos(f), s = Math.sin(f); return (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, ...p.slice(2)]; };
const kr4 = (r) => [r.x0, r.y0, r.x1, r.y1];

/** Vietų eilės vienam išdėstymui. kr: stovėjimo priekio kryptis [dx, dy]. */
function isdestyk({ kont, kliut, draud, a, w, L, B, d, kryptis, posl, vidOnly }) {
  const v = [], prk = Math.min(a - 0.3, 5.5);
  const laisva = (r, s) => !kliut.some((q) => kertasi(q, r)) && !(s ? draud : []).some((q) => kertasi(q, r)) && telpa(s ? R(r.x0 - 0.38, r.y0 - 0.38, r.x1 + 0.38, r.y1 + 0.38) : r, kont);   // iki sienos – 0,38 m (siena 0,3)
  const eile = (gor, fix, zn, nuo, iki) => { for (let u = nuo; u + w <= iki + 1e-6;) { const r = gor ? R(u, fix, u + w, fix + zn * L) : R(fix, u, fix + zn * L, u + w), f = gor ? R(u + 0.15, fix + zn * L, u + w - 0.15, fix + zn * (L + prk)) : R(fix + zn * L, u + 0.15, fix + zn * (L + prk), u + w - 0.15);
    if (laisva(r, true) && laisva(f, false) && !v.some((q) => kertasi(q.r, r) || kertasi(q.r, f) || kertasi(q.f, r))) { v.push({ r, f, k: gor ? [0, zn] : [zn, 0] }); u += w; } else u += 0.25; } };
  if (!vidOnly) { eile(true, B.y0, 1, B.x0, B.x1); eile(true, B.y1, -1, B.x0, B.x1); eile(false, B.x0, 1, B.y0, B.y1); eile(false, B.x1, -1, B.y0, B.y1); }
  // vidus: dvigubos eilės tarp juostų, aplink – žiedinis pravažiavimas
  const I = R(0, 0, 0, 0); Object.assign(I, { x0: B.x0 + d.x0 + a, x1: B.x1 - d.x1 - a, y0: B.y0 + d.y0 + a, y1: B.y1 - d.y1 - a });
  const g = kryptis === 'x', H = g ? I.y1 - I.y0 : I.x1 - I.x0, W = g ? I.x1 - I.x0 : I.y1 - I.y0, bl = [];
  if (H > L - 1e-6 && W > w) { let y = 0; while (H - y >= 2 * L - 1e-6) { bl.push([y, 2]); y += 2 * L + a; } if (H - y >= L - 1e-6) { bl.push([y, 1]); y += L + a; } const lik = (H - y + a) * posl, p0 = (g ? I.y0 : I.x0) + lik, u0 = g ? I.x0 : I.y0; for (const [q, n] of bl) { if (n === 2) { eile(g, p0 + q + L, -1, u0, u0 + W); eile(g, p0 + q + L, 1, u0, u0 + W); } else eile(g, p0 + q, 1, u0, u0 + W); } }
  return v;
}

/** Stačiakampis, kurio išlindusios kraštinės (iki 0,6 m) patrauktos iki kontūro: laiptinė iškyšoje turi sieną už zonos ribos. */
const ikiKonturo = (r, k) => { const o = { ...r }, juosta = { x0: () => R(o.x0, o.y0 + 0.65, o.x0 + 0.02, o.y1 - 0.65), x1: () => R(o.x1 - 0.02, o.y0 + 0.65, o.x1, o.y1 - 0.65), y0: () => R(o.x0 + 0.65, o.y0, o.x1 - 0.65, o.y0 + 0.02), y1: () => R(o.x0 + 0.65, o.y1 - 0.02, o.x1 - 0.65, o.y1) }; if (r.x1 - r.x0 < 1.5 || r.y1 - r.y0 < 1.5) return o; for (const s in juosta) for (let n = 0; n < 12 && !telpa(juosta[s](), k); n++) o[s] += s[1] === '0' ? 0.05 : -0.05; return o; };
export function rusioParkingas(kontura, param = {}) {
  const p = { lygiai: 1, z: 0, aukstis: 3.2, perdanga: 0.3, vietosPlotis: 2.5, vietosIlgis: 5.2, pravaziavimas: 6, nuolydis: 15, rampa: 'auto', kolonos: [], branduoliai: [], skyles: [], durys: null, sklypas: null, uzimtumas: 55, ev: 20, neigaliuju: 3, sienos: true, perdangos: true, pamatas: true, laiptines: null, juosta: false, id: (nr) => `a${nr}`, ...param };
  const radiniai = [], tuscia = (t) => ({ aukstai: [], elementai: [], zonos: [], vietos: [], vietu: 0, rampa: null, anga: null, isvaziavimas: null, kontura, radiniai: [...radiniai, { lygis: 'ispejimas', kodas: 'R-NETELPA', tekstas: t, vieta: null }] });
  const lyg = Math.max(0, Math.min(6, Math.round(+p.lygiai || 0))), h = Math.min(4.5, Math.max(2.7, +p.aukstis || 3.2)), plociaiV = +param.vietosPlotis ? [Math.min(3, Math.max(2.3, +param.vietosPlotis))] : [2.5, 2.4], L = Math.max(5, +p.vietosIlgis || 5.2), a = Math.max(5.5, +p.pravaziavimas || 6);
  if (!lyg) return { ...tuscia(''), radiniai: [] };
  if (!Array.isArray(kontura) || kontura.length < 3 || !kontura.flat().every(Number.isFinite)) return tuscia('Rūsio kontūras netinkamas.');
  // vietinė sistema: ilgiausia kraštinė – x kryptimi
  let f = 0, il = 0; kontura.forEach((q, i) => { const b = kontura[(i + 1) % kontura.length], l = Math.hypot(b[0] - q[0], b[1] - q[1]); if (l > il + 1e-6) { il = l; f = Math.atan2(b[1] - q[1], b[0] - q[0]); } });
  { const d = dez(kontura); if (il < 0.25 * Math.max(d.x1 - d.x0, d.y1 - d.y0)) f = 0; } // kreivas kontūras – be posūkio
  f = ((f % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); if (f < 1e-4 || f > Math.PI / 2 - 1e-4) f = 0;
  const i_ = f ? sukti(-f) : (q) => q.slice(), at = f ? sukti(f) : (q) => q.slice(), K0 = kontura.map(i_), skl = p.sklypas?.length > 2 ? p.sklypas.map(i_) : null;
  const kol = p.kolonos.map((k) => (Array.isArray(k) ? k : [k.x, k.y, k.b, k.h])).map(([x, y, b = 0.6, g = b]) => { const [u, v] = i_([x, y]), m = f ? Math.max(b, g) : 0; return R(u - (m || b) / 2, v - (m || g) / 2, u + (m || b) / 2, v + (m || g) / 2); });
  const br = p.branduoliai.map((k) => dez((Array.isArray(k) ? k : k.kontura).map(i_))), brP = br.map((r) => R(r.x0 - 0.1, r.y0 - 0.1, r.x1 + 0.1, r.y1 + 0.1)), pl = (r, e) => R(r.x0 - e, r.y0 - e, r.x1 + e, r.y1 + e);
  const D0 = dez(K0), pilnas = plotas(K0) / ((D0.x1 - D0.x0) * (D0.y1 - D0.y0)), gatve = i_([0, 1]);

  // rampos juostos riba: buvusios sienos vietoje – kolonos 0,3 × 0,6 m kas ~7 m ir sija
  const stulpai = (s, ver, pls, D, zio, rk) => { const v = pls ? D0[s] + 0.1 : D0[s] - 0.1, a0 = ver ? D.y0 : D.x0, a1 = ver ? D.y1 : D.x1, o = [], n = Math.ceil((a1 - a0) / 7); for (let i = 1; i < n; i++) { const u = a0 + (a1 - a0) * i / n, q = ver ? R(v - 0.15, u - 0.3, v + 0.15, u + 0.3) : R(u - 0.3, v - 0.15, u + 0.3, v + 0.15); const u0 = ver ? rk.y0 : rk.x0, u1 = ver ? rk.y1 : rk.x1; if (u > u0 - ZIOTYS - 0.4 && u < u1 + ZIOTYS + 0.4) continue; o.push(q); } for (const u of ver ? [rk.y0 - ZIOTYS - 0.4, rk.y1 + ZIOTYS + 0.4] : [rk.x0 - ZIOTYS - 0.4, rk.x1 + ZIOTYS + 0.4]) if (u > a0 + 1.5 && u < a1 - 1.5) o.push(ver ? R(v - 0.15, u - 0.3, v + 0.15, u + 0.3) : R(u - 0.3, v - 0.15, u + 0.3, v + 0.15)); return o; };
  /* ── Rampos vieta ── */
  const Lr = tiesiosIlgis(h, p.nuolydis), variantai = [];
  const prieDuru = (p.durys || []).map((q) => { const [x, y] = i_(q); return R(x - 0.9, y - 0.9, x + 0.9, y + 0.9); });   // priešais laiptinės duris rampos nebūna
  const bandyk = (W, isore, betkaip = false) => {
    for (const s of ['x0', 'x1', 'y0', 'y1']) {
      const ver = s[0] === 'x', pls = s[1] === '1', J = W + 0.3; let kont = K0;
      if (isore) { // rūsys praplatinamas rampos juosta palei visą kraštinę
        if (pilnas < 0.985) return; const e = { ...D0 }; e[s] += (pls ? 1 : -1) * (J + SIENA); kont = staciakampis(...kr4(e)); if (skl && !betkaip && !kont.every((q) => viduje(q[0] * 0.999, q[1] * 0.999, skl))) continue; if (!skl && p.rampa !== 'isore' && !betkaip) continue;
      }
      const D = dez(kont), gyl = ver ? D.x1 - D.x0 : D.y1 - D.y0; for (let sh = 0; sh <= (isore ? 0 : pilnas < 0.985 ? gyl * 0.36 : 4); sh += pilnas < 0.985 ? 1 : 0.5) { const v0 = (pls ? -sh : sh) + (pls ? D[s] - SIENA - 0.05 - W : D[s] + SIENA + 0.05), ilg = ver ? D.y1 - D.y0 : D.x1 - D.x0, pr = ver ? D.y0 : D.x0; if (ilg < Lr + 2 * ZIOTYS + 2 * SIENA) continue;
      const nuo = pr + SIENA + ZIOTYS, iki = pr + ilg - SIENA - ZIOTYS - Lr, tsk = [nuo, iki, (nuo + iki) / 2];
      for (const u of tsk) { const r = ver ? R(v0, u, v0 + W, u + Lr) : R(u, v0, u + Lr, v0 + W), zio = [ver ? R(v0, u - ZIOTYS, v0 + W, u) : R(u - ZIOTYS, v0, u, v0 + W), ver ? R(v0, u + Lr, v0 + W, u + Lr + ZIOTYS) : R(u + Lr, v0, u + Lr + ZIOTYS, v0 + W)];
        if (!telpa(pl(r, 0.33), kont) || !zio.every((q) => telpa(q, kont)) || [...kol, ...brP].some((q) => kertasi(q, pl(r, 0.08)) || zio.some((z) => kertasi(q, z))) || prieDuru.some((q) => kertasi(q, r))) continue;
        const kr = ver ? Math.sign(gatve[1]) || 1 : Math.sign(gatve[0]) || 1; variantai.push({ s, r, zio, W, kont, isore, kr, ver, D, sh, st: isore && p.juosta ? stulpai(s, ver, pls, D, zio, r) : [] }); if (iki - nuo < 1) break; }
      if (variantai.length > (isore ? 40 : 14)) return; }
    }
  };
  /* ── Vietų išdėstymas: bandomi keli variantai, imamas talpiausias ── */
  const lapt = []; let ger = null, w = plociaiV[0]; const ivertink = (V, o) => {
    const e = SIENA + 0.1, B = R(V.D.x0 + e + o.dx, V.D.y0 + e + o.dy, V.D.x1 - e - o.dx, V.D.y1 - e - o.dy), d = { x0: L, x1: L, y0: L, y1: L }; d[V.s] = Math.max(L, V.sh + V.W + 0.3); if (B.x1 - B.x0 < L + a || B.y1 - B.y0 < L + a) return;
    const kl = [...[...kol, ...V.st].map((q) => pl(q, 0.05)), ...brP, pl(V.r, TARPAS)], v = isdestyk({ kont: V.kont, kliut: kl, draud: [...V.zio, ...lapt.map((q) => q.pries), ...(p.durys || []).map((q) => { const [x, y] = i_(q); return R(x - 0.8, y - 0.8, x + 0.8, y + 0.8); })], a, w, L, B, d, kryptis: o.kr, posl: o.ps });
    const sv = V.ver === Math.abs(gatve[1]) > 0.7 ? 1.3 : 1; /* rampa į gatvės pusę */ if (!v.length || (ger && v.length * sv <= ger.sv)) return;
    const c = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [ap, vi] = V.kr > 0 ? V.zio : [V.zio[1], V.zio[0]], pas = pasiekiama({ kontura: V.kont, kliutys: [...kol, ...V.st, ...brP, pl(V.r, 0.1), ...v.map((q) => q.r)], pradzios: [c(ap)], pusplotis: 1.3 }); if (lyg > 1 && !pas.ar(...c(vi))) return;
    const g = v.filter((q) => pas.ar((q.r.x0 + q.r.x1) / 2 + q.k[0] * (L / 2 + 2.4), (q.r.y0 + q.r.y1) / 2 + q.k[1] * (L / 2 + 2.4))); if (!g.length || (ger && g.length * sv <= ger.sv)) return; ger = { v: g, sv: g.length * sv, V, o, ap: c(ap), vi: c(vi) };
  };
  const geriausias = () => { // pirmiausia – rampos vieta, tada eilių kryptis ir poslinkis
    for (const V of variantai) ivertink(V, { dx: 0, dy: 0, kr: 'x', ps: 0.5 });
    const top = ger ? [ger.V, ...variantai.filter((q) => q !== ger.V && (q.s !== ger.V.s || q.sh === ger.V.sh)).slice(0, pilnas < 0.9 ? 1 : 2)] : variantai.slice(0, 4);
    for (const V of top) for (const kr of ['x', 'y']) for (const ps of [0, 0.5, 1]) for (const q of pilnas < 0.9 ? [0, 0.06, 0.12] : [0]) ivertink(V, { dx: q * (D0.x1 - D0.x0), dy: q * (D0.y1 - D0.y0), kr, ps });
    if (ger && plociaiV[1]) { const b = ger; w = plociaiV[1]; for (const kr of ['x', 'y']) for (const ps of [0, 0.5, 1]) ivertink(b.V, { ...b.o, kr, ps }); if (ger.v.length < b.v.length * 1.12) { ger = b; w = plociaiV[0]; } } // 2,4 m vieta – tik jei tarp kolonų telpa bent 12 % daugiau
    return !!ger;
  };
  const isejimai = () => [...(p.durys ? p.durys.map(i_) : br.filter((q) => !lapt.some((l) => l.r === q)).flatMap((r) => [[r.x0 - 0.7, (r.y0 + r.y1) / 2], [r.x1 + 0.7, (r.y0 + r.y1) / 2], [(r.x0 + r.x1) / 2, r.y0 - 0.7], [(r.x0 + r.x1) / 2, r.y1 + 0.7]])), ...lapt.map((l) => l.t)];
  /** Laiptinių blokai 2,9 × 5,6 m palei sieną: durys į pravažiavimą, viršuje – paviljonas šalia pastato. */
  const keliasTikras = () => { const dz = (q) => ({ pos: [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, 0], dydis: [q.x1 - q.x0, q.y1 - q.y0, 2.4] }); // tas pats ėjimo tinklas kaip galutinėje patikroje, vienam lygiui
    return evakuacija({ aukstai: [{ id: 'x', nr: -lyg, z: 0, h, kontura: ger.V.kont }], branduoliai: [], elementai: [...ger.v.map((q) => ({ rusis: 'vieta', meta: {}, ...dz(q.r), dydis: [q.r.x1 - q.r.x0, q.r.y1 - q.r.y0, 0.01] })), ...br.map((q) => ({ rusis: 'siena', ...dz(q) }))], isvestis: { rampos: [{ r: ger.V.r, nuo: 'x' }], isejimai: isejimai().map((t) => ({ aukstas: 'x', t })) } })[0].max; };
  function papildykLaiptines(dalis) {
    const V = ger.V, rb = kelioRiba(-lyg * h, false) * dalis, UZ = (p.uzstatyta || kontura).map(i_), W = 3.1, G = 5.6, kand = [];
    for (const s of ['x0', 'x1', 'y0', 'y1']) { if (V.isore && s === V.s) continue; const ver = s[0] === 'x', pls = s[1] === '1', D = V.D, a0 = (ver ? D.y0 : D.x0) + L + 0.5, a1 = (ver ? D.y1 : D.x1) - L - 0.5 - W, nv = ver ? [pls ? -1 : 1, 0] : [0, pls ? -1 : 1];
      for (let u = a0; u <= a1 + 1e-6; u += 1) { const v = pls ? D[s] - G : D[s], r = ver ? R(v, u, v + G, u + W) : R(u, v, u + W, v + G), c = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], t = [c[0] + nv[0] * (G / 2 + 0.8), c[1] + nv[1] * (G / 2 + 0.8)], pries = R(t[0] - 0.8, t[1] - 0.8, t[0] + 0.8, t[1] + 0.8), g = pl(r, 0.6), lauke = R(Math.min(g.x0, g.x0 + nv[0] * 1.6), Math.min(g.y0, g.y0 + nv[1] * 1.6), Math.max(g.x1, g.x1 + nv[0] * 1.6), Math.max(g.y1, g.y1 + nv[1] * 1.6)), ne = [...kol, ...V.st, ...brP, V.r, ...V.zio];
        if (!telpa(pl(r, -0.02), V.kont) || ne.some((q) => kertasi(q, pl(r, 0.1)) || kertasi(q, pries)) || !telpa(pries, V.kont)) continue; if (kertaKontura(lauke, UZ) || kertasi(lauke, pl(V.r, 1.5))) continue; kand.push({ r, t, pries, nv }); } }
    if (!kand.length) return; const tsk = ger.v.map((q) => [(q.r.x0 + q.r.x1) / 2, (q.r.y0 + q.r.y1) / 2]), l0 = (a, b) => { const x = Math.abs(a[0] - b[0]), y = Math.abs(a[1] - b[1]); return Math.max(x, y) + 0.42 * Math.min(x, y); }, did = brP.filter((q) => q.x1 - q.x0 > 6 && q.y1 - q.y0 > 6), l1 = (a, b) => { for (const q of did) for (let t = 0.1; t < 0.95; t += 0.1) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) return 2 + Math.min(...kr4c(q).slice(0, 4).map((c) => l0(a, c) + l0(c, b))); } return l0(a, b) + 2; };   /* apeinant branduolį */ let e0 = isejimai(), d = tsk.map((q) => Math.min(Infinity, ...e0.map((e) => l1(e, q))));
    const virsija = (dd) => dd.reduce((s, v) => s + Math.max(0, v - rb), 0); let n = virsija(d), yra = false;
    while (n > 0 && lapt.length < 8) { let b = null; for (const k of kand) { if (lapt.some((l) => kertasi(l.r, pl(k.r, 3)))) continue; const dd = tsk.map((q, i) => Math.min(d[i], l1(k.t, q))), v = virsija(dd) + Math.max(...dd) * 0.01; if (!b || v < b.v) b = { k, dd, v }; } if (!b || virsija(b.dd) > n - 0.5) break; lapt.push(b.k); br.push(b.k.r); brP.push(b.k.r); d = b.dd; n = virsija(d); yra = true; }
    if (yra) { const o = ger.o, senas = ger; ger = null; ivertink(V, o); for (const ps of [0, 0.5, 1]) for (const kr of ['x', 'y']) ivertink(V, { ...o, ps, kr }); if (!ger) { ger = senas; for (const l of lapt) { br.splice(br.indexOf(l.r), 1); brP.splice(brP.indexOf(l.r), 1); } lapt.length = 0; } }
  }
  let buvo = 0; const eiga = [...(p.rampa !== 'vidine' ? [[6.5, true]] : []), ...(p.rampa !== 'isore' ? [[6.5, false], [3.75, false]] : []), ...(p.rampa === 'isore' ? [[3.75, true]] : []), ...(p.rampa === 'auto' ? [[6.5, true, true]] : [])];
  for (const [W, isore, betkaip] of eiga) { variantai.length = 0; bandyk(W, isore, betkaip); buvo += variantai.length; if (variantai.length && geriausias()) { if (betkaip) radiniai.push({ lygis: 'ispejimas', kodas: 'R-SKLYPAS', tekstas: 'Rūsio rampa pastato viduje netelpa, todėl ji išvesta už pastato kontūro – patikrinkite, ar telpa sklype.', vieta: null }); break; } }
  if (!ger) return tuscia(buvo ? 'Tarp kolonų ir branduolių netelpa nė viena pasiekiama vieta.' : `Rūsyje netelpa rampa: ${String(apv(h, 2)).replace('.', ',')} m aukščiui ${p.nuolydis} % nuolydžiu reikia ${String(apv(Lr + 2 * ZIOTYS, 1)).replace('.', ',')} m tiesaus ruožo be kolonų.`);
  if (p.laiptines === 'auto') for (const dalis of [0.84, 0.66, 0.5]) { papildykLaiptines(dalis); if (keliasTikras() <= kelioRiba(-lyg * h, false)) break; }
  const { V } = ger, kont = V.kont, rk = V.r, c2 = [(rk.x0 + rk.x1) / 2, (rk.y0 + rk.y1) / 2];

  /* ── Vietų rūšys ── */
  const isej = isejimai(); kol.push(...V.st);
  const vt = ger.v.map((q) => ({ x: (q.r.x0 + q.r.x1) / 2, y: (q.r.y0 + q.r.y1) / 2, w, L, k: q.k, tipas: 'iprasta' })), ats = (v) => Math.min(...(isej.length ? isej : [ger.ap]).map((e) => Math.hypot(e[0] - v.x, e[1] - v.y)));
  const N = vt.length, rn = Math.ceil(Math.max(neigaliujuReikia(N * lyg), N * lyg * p.neigaliuju / 100) / lyg); let vn = vt.slice(), yraN = 0;
  for (const v of vt.slice().sort((q, z) => ats(q) - ats(z))) { if (yraN >= rn) break; if (!vn.includes(v) || v.tipas !== 'iprasta') continue; // dvi gretimos vietos → viena 3,9 m pločio
    const g = vn.find((q) => q !== v && q.tipas === 'iprasta' && q.k[0] === v.k[0] && q.k[1] === v.k[1] && Math.abs((v.k[1] ? q.y - v.y : q.x - v.x)) < 1e-3 && Math.abs(Math.abs(v.k[1] ? q.x - v.x : q.y - v.y) - w) < 1e-3); if (!g) continue;
    const pw = Math.min(3.9, 2 * w); vn = vn.filter((q) => q !== g && q !== v); vn.push({ ...v, x: (v.x + g.x) / 2, y: (v.y + g.y) / 2, w: pw, tipas: 'neigaliuju' }); yraN++; }
  const eq = vn.filter((v) => v.tipas === 'iprasta').sort((q, z) => ats(z) - ats(q) || q.x - z.x || q.y - z.y); eq.slice(0, Math.round(vn.length * p.ev / 100)).forEach((v) => { v.tipas = 'ev'; });

  /* ── Elementai ── */
  const S = new Statyklis(), K = new Rinkiklis(S), aukstai = [], zonos = [], ang = staciakampis(rk.x0 - 0.1, rk.y0 - 0.1, rk.x1 + 0.1, rk.y1 + 0.1), sky = [...p.skyles.map((q) => q.map(i_)), ...lapt.map((l) => { const e = l.nv, q = l.r; return staciakampis(q.x0 + (e[0] < 0 ? 1.45 : 0.2), q.y0 + (e[1] < 0 ? 1.45 : 0.2), q.x1 - (e[0] > 0 ? 1.45 : 0.2), q.y1 - (e[1] > 0 ? 1.45 : 0.2)); })], rampos = [], medzV = { iprasta: 'dazai-kelio', neigaliuju: 'dazai-melyni-kelio', ev: 'dazai-zali-kelio' };
  const zk = kont, u0 = V.ver ? rk.y0 : rk.x0, virs = p.z, ap = [], zc = centras(zk);
  for (let nr = -lyg; nr <= -1; nr++) { const z = apv(virs + nr * h); aukstai.push({ id: p.id(nr), nr, z, h, paskirtis: 'parkingas', pav: `−${-nr} lygis`, kontura: zk.map((q) => q.slice()), skyles: nr > -lyg ? [ang, ...sky] : [] }); }
  const zem = aukstai[0];
  if (p.pamatas) S.deti('pamatas', 'konstrukcija', { aukstas: zem.id, kontura: zk, storis: 0.6, pos: [0, 0, zem.z - 0.6], medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'rūsio pamatinė plokštė' } });
  if (p.sienos) zk.forEach((q, i) => { const b = zk[(i + 1) % zk.length], l = Math.hypot(b[0] - q[0], b[1] - q[1]); if (l < 0.05) return; const t = [(b[0] - q[0]) / l, (b[1] - q[1]) / l], sg = zn(zk), H = lyg * h - p.perdanga; K.d('siena', 'konstrukcija', [(q[0] + b[0]) / 2 - t[1] * sg * SIENA / 2, (q[1] + b[1]) / 2 + t[0] * sg * SIENA / 2, zem.z], [apv(l, 2), SIENA, H], { aukstas: zem.id, kampas: apv(Math.atan2(t[1], t[0]) * 180 / Math.PI, 2), medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'rūsio siena' } }); });
  // rampos juostos dangtis už pastato ribų
  if (V.isore) { const g = SIENA + V.W + 0.3, juo = { x0: R(V.D.x0, V.D.y0, V.D.x0 + g, V.D.y1), x1: R(V.D.x1 - g, V.D.y0, V.D.x1, V.D.y1), y0: R(V.D.x0, V.D.y0, V.D.x1, V.D.y0 + g), y1: R(V.D.x0, V.D.y1 - g, V.D.x1, V.D.y1) }[V.s], dal = V.ver ? [R(juo.x0, juo.y0, juo.x1, rk.y0 - 0.1), R(juo.x0, rk.y1 + 0.1, juo.x1, juo.y1)] : [R(juo.x0, juo.y0, rk.x0 - 0.1, juo.y1), R(rk.x1 + 0.1, juo.y0, juo.x1, juo.y1)];
    for (const q of dal) if (q.x1 - q.x0 > 0.3 && q.y1 - q.y0 > 0.3) S.deti('perdanga', 'konstrukcija', { aukstas: p.id(-1), kontura: staciakampis(...kr4(q)), storis: p.perdanga, pos: [0, 0, virs - p.perdanga - 0.02], medz: 'gelzbetonis-C35', meta: { dalis: 'rampos juostos dangtis' } });
    if (p.juosta) { for (let nr = -lyg + 1; nr <= -1; nr++) for (const q of dal) if (q.x1 - q.x0 > 0.3 && q.y1 - q.y0 > 0.3) S.deti('perdanga', 'konstrukcija', { aukstas: p.id(nr), kontura: staciakampis(...kr4(q)), storis: p.perdanga, pos: [0, 0, virs + nr * h - p.perdanga], medz: 'gelzbetonis-C35', meta: { dalis: 'rampos juostos perdanga' } });
      if (!p.pamatas) S.deti('pamatas', 'konstrukcija', { aukstas: zem.id, kontura: staciakampis(...kr4(juo)), storis: 0.6, pos: [0, 0, zem.z - 0.6], medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'rampos juostos pamatas' } });
      const v = V.st[0] ? (V.ver ? (V.st[0].x0 + V.st[0].x1) / 2 : (V.st[0].y0 + V.st[0].y1) / 2) : null, hs = 0.6; for (const A of aukstai) { for (const q of V.st) K.d('kolona', 'konstrukcija', [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, A.z], [apv(q.x1 - q.x0), apv(q.y1 - q.y0), h - p.perdanga - hs], { aukstas: A.id, medz: 'gelzbetonis-C45', modelis: 'parkingo-kolona' });
        if (v != null) K.d('sija', 'konstrukcija', V.ver ? [v, (V.D.y0 + V.D.y1) / 2, A.z + h - p.perdanga - hs] : [(V.D.x0 + V.D.x1) / 2, v, A.z + h - p.perdanga - hs], V.ver ? [0.3, V.D.y1 - V.D.y0 - 2 * SIENA, hs] : [V.D.x1 - V.D.x0 - 2 * SIENA, 0.3, hs], { medz: 'gelzbetonis-C35', aukstas: A.id, meta: { dalis: 'sija ties rampos juosta' } }); } } }
  // laiptinių blokai ir jų paviljonai
  lapt.forEach((l, i) => { const [nx, ny] = l.nv, c = [(l.r.x0 + l.r.x1) / 2, (l.r.y0 + l.r.y1) / 2], G = 5.6, W = 3.1, P = (u, d) => [c[0] - ny * u + nx * d, c[1] + nx * u + ny * d], kF = apv(Math.atan2(nx, -ny) * 180 / Math.PI), kS = kF + 90, sn = (u, d, il, sk, z0, H, aid) => K.d('siena', 'konstrukcija', [...P(u, d), z0], [apv(il), 0.2, apv(H)], { aukstas: aid, kampas: sk ? kS : kF, medz: 'gelzbetonis-C30', meta: { dalis: 'laiptinės siena' } });
    for (const A of aukstai) { const H = h - p.perdanga, z = A.z; for (const g of [-1, 1]) { sn(g * (W / 2 - 0.1), 0.15, G - 0.3, true, z, H, A.id); sn(g * (W / 4 + 0.15), G / 2 - 0.1, W / 2 - 0.7, false, z, H, A.id); } sn(0, G / 2 - 0.1, 1.0, false, z + 2.12, H - 2.12, A.id);
      K.d('durys', 'vidus', [...P(0, G / 2 - 0.1), z], [0.98, 0.14, 2.1], { aukstas: A.id, kampas: kF, medz: 'durys-pilka', modelis: 'evakuacines-durys', meta: { pav: 'Laiptinės durys EI 30', gaisr: true, evakuacine: true } });
      K.d('laiptai', 'vidus', [...P(0, 0.05), z], [2.66, 5.05, h], { aukstas: A.id, kampas: kF, modelis: 'laiptai-dvimarsiai', medz: 'betonas', meta: { pav: 'Evakuaciniai laiptai', pakopos: 20, pakopa: apv(h / 20, 3), plotis: 1.28 } });
      zonos.push({ id: `${A.id}-rl${i + 1}`, aukstas: A.id, paskirtis: 'laiptine', pav: `Evakuacinė laiptinė P${i + 1}`, kontura: staciakampis(...kr4(l.r)) }); }
    const zp = virs + 0.02, Hp = 2.7, aid = p.id(-1), vt = (u, d, il, k) => K.d('siena', 'iranga', [...P(u, d), zp], [il, 0.12, Hp], { aukstas: aid, kampas: k, medz: 'stiklas-skaidrus', modelis: 'laiptines-vitrina', meta: { dalis: 'laiptinės paviljonas', vaizdui: { durys: 0, h: Hp } } });
    for (const g of [-1, 1]) vt(g * (W / 2 - 0.06), 0, G, kS); vt(0, -G / 2 + 0.06, W - 0.24, kF); K.d('durys', 'iranga', [...P(0, G / 2 - 0.06), zp], [W - 0.24, 0.12, Hp], { aukstas: aid, kampas: kF, medz: 'stiklas-skaidrus', modelis: 'stiklines-durys', meta: { pav: 'Išėjimas į lauką', evakuacine: true } });
    S.deze('stogas', 'iranga', [c[0], c[1], zp + Hp], [Math.abs(nx) ? G + 0.6 : W + 0.6, Math.abs(nx) ? W + 0.6 : G + 0.6, 0.2], { aukstas: aid, medz: 'plokste-antracitas', prie: 'zeme', meta: { dalis: 'laiptinės stogelis' } });
  });
  if (V.isore) S.deze('iranga', 'iranga', [c2[0], c2[1], virs], V.ver ? [V.W + 0.8, Lr + 1, 2.8] : [Lr + 1, V.W + 0.8, 2.8], { aukstas: p.id(-1), medz: 'plienas-cinkuotas', modelis: 'rampos-stogelis', prie: 'rusio-rampa-1', meta: { pav: 'Įvažiavimo rampos stogelis' } });
  for (const A of aukstai) {
    const nr = A.nr, z = A.z, id = A.id; if (p.perdangos && nr > -lyg) S.deti('perdanga', 'konstrukcija', { aukstas: id, kontura: zk, skyles: A.skyles, storis: p.perdanga, pos: [0, 0, z - p.perdanga], medz: 'gelzbetonis-parkingas', meta: { dalis: 'perdanga' } });
    // rampa iš šio lygio aukštyn (−1 lygio – į paviršių)
    const e = V.kr > 0 ? 1 : -1, s0 = e > 0 ? u0 : u0 + Lr, i = p.nuolydis / 100, pe = RIBOS.perejimas, pr = i > 0.1 ? [[0, 0], [pe, pe * i / 2], [Lr - pe, h - pe * i / 2], [Lr, h]] : [[0, 0], [Lr, h]], kel = pr.map(([u, dz]) => (V.ver ? [c2[0], s0 + e * u, z + dz] : [s0 + e * u, c2[1], z + dz])), rid = `rusio-rampa${nr}`;
    S.deti('rampa', 'konstrukcija', { id: rid, aukstas: id, kelias: kel, dydis: [V.W, 0.25], medz: 'gelzbetonis-rampa', ...(nr === -lyg ? { prie: 'zeme' } : {}), meta: { dalis: 'rampa', nuolydis: p.nuolydis } });
    if (V.W > 5) S.deti('zenklas', 'iranga', { aukstas: id, kelias: kel.map((q) => [q[0], q[1], q[2] + 0.012]), dydis: [0.12, 0.01], medz: 'dazai-kelio', prie: rid });
    // atviroji pusė – turėklas ties anga ir siena palei rampą
    const vid = V.s[1] === '1' ? (V.ver ? rk.x0 : rk.y0) - 0.07 : (V.ver ? rk.x1 : rk.y1) + 0.07; K.d('pertvara', 'konstrukcija', V.ver ? [vid, c2[1], z] : [c2[0], vid, z], V.ver ? [0.12, Lr, h - p.perdanga] : [Lr, 0.12, h - p.perdanga], { aukstas: id, medz: 'gelzbetonis-C35', meta: { dalis: 'siena palei rampą' } });
    rampos.push({ nuo: id, iki: nr === -1 ? null : p.id(nr + 1), r: rk, nuolydis: p.nuolydis, plotis: V.W });
    // zona, vietos, automobiliai
    const kS = suSkylemis(zk, [ang, ...br.map((r) => ikiKonturo(r, zk)).filter((r) => telpa(r, zk)).map((r) => staciakampis(...kr4(r)))]).map((t) => t.map((q) => apv(q))); zonos.push({ id: `${id}-parkingas`, aukstas: id, paskirtis: 'parkingas', pav: `Stovėjimo aikštelė, ${vn.length} viet.`, kontura: kS, atvira: true, z: apv(z - 0.05) });
    const kt = kS.reduce((q, b) => (Math.hypot(b[0] - zc[0], b[1] - zc[1]) > Math.hypot(q[0] - zc[0], q[1] - zc[1]) ? b : q)), km = [zc[0] + (kt[0] - zc[0]) * 0.72, zc[1] + (kt[1] - zc[1]) * 0.72];
    vn.forEach((v, j) => { const n = j + (nr + 9) * 977, kam = v.k[1] ? (v.k[1] > 0 ? 0 : 180) : v.k[0] > 0 ? 270 : 90, g = [v.x - v.k[0] * (L / 2 - 0.2), v.y - v.k[1] * (L / 2 - 0.2)];
      K.d('vieta', 'iranga', [v.x, v.y, z + 0.004], [v.w, L, 0.008], { aukstas: id, kampas: kam, medz: medzV[v.tipas], modelis: 'stovejimo-vieta', meta: { tipas: v.tipas, ev: v.tipas === 'ev' } });
      if (v.tipas === 'ev') K.d('iranga', 'iranga', [g[0] + v.k[1] * (w / 2 - 0.2), g[1] + v.k[0] * (w / 2 - 0.2), z], [0.28, 0.24, 1.35], { aukstas: id, kampas: kam, medz: 'irenginys-baltas', modelis: 'ikroviklis', meta: { pav: 'Įkrovimo stotelė 11–22 kW' } });
      if (v.tipas === 'neigaliuju') K.d('zenklas', 'iranga', [g[0], g[1], z], [0.5, 0.08, 1.9], { aukstas: id, kampas: kam, medz: 'zenklas-melynas', modelis: 'zenklas-neigaliuju', meta: { pav: 'Vieta žmonėms su negalia' } });
      if (Math.hypot(v.x - km[0], v.y - km[1]) > 5 && maisa(n, 5) * 100 < p.uzimtumas) { const rs = AUTO_RUSYS[Math.floor(maisa(n, 7) * AUTO_RUSYS.length)], m = MASINOS[rs].d; K.d('automobilis', 'iranga', [v.x, v.y, z + 0.005], m, { aukstas: id, kampas: (kam + (maisa(n, 11) < 0.2 ? 270 : 90)) % 360, medz: AUTO_SPALVOS[Math.floor(maisa(n, 17) * AUTO_SPALVOS.length)], modelis: rs }); } });
    // šviestuvai – 6 m tinklelis virš laisvų juostų; ventiliatoriai – kas 24 m
    const B = V.D, uz = [...kol, ...brP, pl(rk, 0.4)], ok = (x, y, e0) => viduje(x, y, zk) && telpa(R(x - 1, y - 1, x + 1, y + 1), zk) && !uz.some((q) => kertasi(q, R(x - e0, y - 0.3, x + e0, y + 0.3))); let sk = 0;
    for (let y = B.y0 + 2.6; y < B.y1 - 1; y += 5.4) for (let x = B.x0 + 3; x < B.x1 - 1; x += 6) if (ok(x, y, 0.9)) { K.d('sviestuvas', 'iranga', [x, y, z + h - p.perdanga - 0.09], [1.5, 0.12, 0.08], { aukstas: id, medz: 'sviestuvas-led', modelis: 'led-sviestuvas', kabo: true, prie: 'lubos', meta: { vaizdui: { h: apv(h - p.perdanga - 0.11, 3) } } }); if (sk++ % 14 === 6 && ok(x, y + 1.2, 1.3)) K.d('iranga', 'inzinerija', [x, y + 1.2, z + h - p.perdanga - 0.42], [2.2, 0.42, 0.42], { aukstas: id, medz: 'plienas-cinkuotas', modelis: 'srautinis-ventiliatorius', kabo: true, prie: 'lubos', meta: { pav: 'Srautinis ventiliatorius (vėdinimas ir dūmų šalinimas)' } }); }
    // eismo kryptis žiediniame pravažiavime
    const q = ger.o, z0 = R(B.x0 + 0.4 + q.dx + L + a / 2, B.y0 + 0.4 + q.dy + L + a / 2, B.x1 - 0.4 - q.dx - L - a / 2, B.y1 - 0.4 - q.dy - L - a / 2), rod = (x, y, k) => { const k2 = k % 180 ? R(x - 0.45, y - 1.4, x + 0.45, y + 1.4) : R(x - 1.4, y - 0.45, x + 1.4, y + 0.45); if (telpa(k2, zk) && ![...uz, ...ger.v.map((v) => v.r)].some((g) => kertasi(g, k2))) K.d('zenklas', 'iranga', [x, y, z + 0.004], [2.6, 0.8, 0.008], { aukstas: id, kampas: k, medz: 'dazai-kelio', modelis: 'eismo-rodykle' }); };
    for (let x = z0.x0 + 7; x < z0.x1 - 3; x += 13) { rod(x, z0.y0, 0); rod(x, z0.y1, 180); } for (let y = z0.y0 + 7; y < z0.y1 - 3; y += 13) { rod(z0.x1, y, 90); rod(z0.x0, y, 270); }
    ap.push({ aukstas: id, t: ger.ap });
  }
  K.baik();

  /* ── Patikra vietinėje sistemoje ── */
  if (isej.length) { const M = { aukstai, elementai: S.elementai, branduoliai: [], isvestis: { rampos, isejimai: aukstai.flatMap((A) => isej.map((t) => ({ aukstas: A.id, t }))) } }, ev = evakuacija(M), mx = Math.max(...ev.map((e) => e.max)), rb = kelioRiba(aukstai[0].z - p.z, false); radiniai.push({ lygis: mx > rb ? 'ispejimas' : 'info', kodas: 'R-EVAKUACIJA', tekstas: `Požemyje toliausias kelias iki laiptinės ${String(mx).replace('.', ',')} m, riba ${rb} m (${salt('parkingas_kelio_ilgis')}).${mx > rb ? ' Reikia dar vienos laiptinės.' : ''}`, vieta: null }); if (ev.some((e) => e.be)) radiniai.push({ lygis: 'ispejimas', kodas: 'R-UZDARYTA', tekstas: 'Iš dalies vietų pėsčiomis nepasiekiama laiptinė.', vieta: null }); }
  else radiniai.push({ lygis: 'ispejimas', kodas: 'R-LAIPTINES', tekstas: 'Rūsiui nenurodytos laiptinės – evakuacija netikrinta.', vieta: null });
  if (!kol.length && Math.min(V.D.x1 - V.D.x0, V.D.y1 - V.D.y0) > 14) radiniai.push({ lygis: 'ispejimas', kodas: 'R-KOLONOS', tekstas: 'Rūsiui nenurodytos kolonos – perdangos tarpatramis netikrintas.', vieta: null });
  if (lyg * h > NORMOS.gylis) radiniai.push({ lygis: 'ispejimas', kodas: 'R-GYLIS', tekstas: `Rūsio grindys ${String(apv(lyg * h, 1)).replace('.', ',')} m gylyje, riba ${NORMOS.gylis} m (${salt('parkingas_pozeminis_gylis')}).`, vieta: null });
  const viso = vn.length * lyg; if (V.W < 5 && viso > 100) radiniai.push({ lygis: 'ispejimas', kodas: 'R-RAMPA', tekstas: `Telpa tik vienos juostos rampa, o vietų ${viso} – reikia dvipusės rampos (${salt('parkingas_rampu_skaicius')}).`, vieta: null });
  radiniai.push({ lygis: 'info', kodas: 'R-RAMPA', tekstas: `Rūsio rampa ${p.nuolydis} %, ${String(V.W).replace('.', ',')} m pločio, ${V.isore ? 'už pastato kontūro' : 'pastato viduje – 1 aukšto grindyse reikia angos'}.`, vieta: null });

  /* ── Atgal į pastato koordinates ── */
  const p3 = (q) => at(q).map((v) => apv(v)), gr = f * 180 / Math.PI, el = S.elementai.map((e) => { const o = { ...e, id: e.id.startsWith('rusio') ? e.id : `rusio-${e.id}` }; if (f) { if (e.kontura) o.kontura = e.kontura.map(p3); if (e.skyles) o.skyles = e.skyles.map((s) => s.map(p3)); if (e.kelias) o.kelias = e.kelias.map(p3); if (!e.kontura && !e.kelias) { o.pos = p3(e.pos); o.kampas = apv(((e.kampas || 0) + gr) % 360, 2); } if (e.kartoti) o.kartoti = e.kartoti.map((q) => [...at(q.slice(0, 2)).map((v) => apv(v)), ...q.slice(2)]); } if (o.prie && o.prie.startsWith?.('rusio')) o.prie = e.prie; return o; });
  const e = V.kr > 0 ? 1 : -1, vir = V.ver ? [c2[0], e > 0 ? rk.y1 : rk.y0] : [e > 0 ? rk.x1 : rk.x0, c2[1]];
  return {
    aukstai: aukstai.map((q) => ({ ...q, kontura: q.kontura.map(p3), skyles: q.skyles.map((s) => s.map(p3)) })), elementai: el, zonos: zonos.map((q) => ({ ...q, kontura: q.kontura.map(p3) })), radiniai, kontura: zk.map(p3), vietu: viso,
    vietos: vn.map((v) => ({ ...v, x: p3([v.x, v.y])[0], y: p3([v.x, v.y])[1], k: at(v.k) })), vietosLygyje: vn.length, anga: ang.map(p3),
    laiptines: lapt.map((l) => ({ kontura: staciakampis(...kr4(l.r)).map(p3), skyle: null, durys: p3(l.t) })), skylesPerdangoms: [...(V.isore ? [] : [ang]), ...sky].map((q) => q.map(p3)), rampa: { isore: V.isore, plotis: V.W, ilgis: apv(Lr, 2), nuolydis: p.nuolydis, kontura: ang.map(p3) }, isvaziavimas: { taskas: p3(vir), kryptis: at(V.ver ? [0, e] : [e, 0]).map((v) => apv(v)) },
  };
}
const zn = (k) => (k.reduce((s, q, i) => { const b = k[(i + 1) % k.length]; return s + q[0] * b[1] - b[0] * q[1]; }, 0) > 0 ? 1 : -1);
/** Ar stačiakampis liečia daugiakampį (centras viduje, kampas viduje arba kerta kraštinę). */
function kertaKontura(r, k) {
  if (kr4c(r).some((q) => viduje(q[0], q[1], k)) || k.some((q) => q[0] > r.x0 && q[0] < r.x1 && q[1] > r.y0 && q[1] < r.y1)) return true;
  return k.some((a, i) => { const b = k[(i + 1) % k.length]; for (let t = 0.02; t < 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true; } return false; });
}
const kr4c = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1], [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]];
