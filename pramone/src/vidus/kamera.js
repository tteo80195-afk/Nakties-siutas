// Kur atsistoti ir kur žiūrėti patalpos viduje, kad kadre būtų baldai ir įranga, o ne tuščias langas ar siena. Grynos funkcijos (be 3D).
import { atstAtk, centras, ribos, viduje, itrauk } from './geom.js';
import { aukstoRaktas, kopijosAukste } from '../branduolys/modelis.js';

const VERTE = { baseinas: 3, krosnis: 2.6, suolas: 1.5, baldas: 1, iranga: 1, automobilis: 1.4, zmogus: 0.4, laiptai: 0.6 };
const staciakampis = (x, y, X, Y, k) => { const a = (k * Math.PI) / 180, c = Math.cos(a) / 2, s = Math.sin(a) / 2; return [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); };
const PUSE = 0.47;                                                      // pusė regos kampo (rad): siauriausias dažnas kadras
const kerta = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const skirt = (a, b) => Math.abs(((a - b + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);

/** Patalpos daiktai: { p – centras, k – kontūras plane, v – vertė, h – viršus virš grindų, z – apačia } */
function daiktai(m, z, a) {
  const D = [], K = [], z0 = z.z ?? a.z ?? 0;
  for (const e of m.elementai) {
    const v = VERTE[e.rusis], uz = e.rusis === 'pertvara' || e.rusis === 'kolona' || e.rusis === 'siena'; if ((!v && !uz) || !e.pos || !e.dydis) continue;
    const kop = kopijosAukste(m, e, a); if (!kop.length) continue; const [X, Y, H] = e.dydis; let n = 0; const mano = [];
    for (const [, [dx = 0, dy = 0, dz = 0, dk = 0]] of kop) {
      const p = [e.pos[0] + dx, e.pos[1] + dy]; if (!viduje(p, z.kontura)) continue; const ap = e.pos[2] + dz - z0; if (ap > 2.2 || ap < -4) continue; const k = staciakampis(p[0], p[1], X, Y, (e.kampas || 0) + dk);
      if (uz) { if (H > 1.5) K.push([[(k[0][0] + k[3][0]) / 2, (k[0][1] + k[3][1]) / 2], [(k[1][0] + k[2][0]) / 2, (k[1][1] + k[2][1]) / 2]], [[(k[0][0] + k[1][0]) / 2, (k[0][1] + k[1][1]) / 2], [(k[3][0] + k[2][0]) / 2, (k[3][1] + k[2][1]) / 2]]); } else { mano.push({ p, k, h: ap + H, z: ap, r: Math.hypot(X, Y) / 2 }); n++; }
    }
    // vienodų daiktų eilė neturi nustelbti kitų; kilimai ir smulkmenos – maža vertė
    for (const q of mano) D.push({ ...q, v: (v * Math.min(3, Math.sqrt(X * Y)) * Math.min(1, 0.35 + H)) / Math.sqrt(n) });
  }
  return { D, K };
}
/** @returns {{ taskas:[x,y], i:[x,y], zemyn:number, matosi:number } | null}  taskas – kur stovėti, i – į ką žiūrėti plane, zemyn – posvyris (rad), matosi – kadre esančių daiktų dalis 0…1; null – daiktų nėra arba salė pilna aukštų stelažų (tada tinka vaizdas nuo durų) */
export function vidausKamera(m, z) {
  const a = z?.kontura && aukstoRaktas(m, z.aukstas); if (!a) return null; const { D, K } = daiktai(m, z, a); if (!D.length) return null;
  const r = ribos(z.kontura), vid = itrauk(z.kontura, Math.min(0.45, Math.min(r.w, r.d) * 0.28)), T = [], c = centras(z.kontura), nx = Math.min(9, Math.max(3, Math.round(r.w / 0.8))), ny = Math.min(9, Math.max(3, Math.round(r.d / 0.8))), v = ribos(vid);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const p = [v.x0 + (v.w * i) / nx, v.y0 + (v.d * j) / ny]; if (viduje([p[0] + (c[0] - p[0]) * 1e-3, p[1] + (c[1] - p[1]) * 1e-3], vid) && !D.some((q) => q.z < 1.9 && (q.h > 0.45 || q.z < -0.2) && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < q.r + 0.3 && viduje(p, itrauk(q.k, -0.25)))) T.push(p); }
  const auksti = D.filter((q) => q.h > 1.4), ikiK = (p, q) => (viduje(p, q.k) ? 0 : Math.min(...q.k.map((A, i) => atstAtk(p, A, q.k[(i + 1) % 4]))));   // aukšti daiktai (spintelės, lentynos) užstoja kitus
  const v0 = (Q) => Q.reduce((s, q) => s + q.v, 0); if (ribos(z.kontura).w * ribos(z.kontura).d > 500 && v0(auksti) > 0.6 * v0(D)) return null;   // stelažų salė – geriau vaizdas nuo durų praėjimu
  const UZ = [...K, ...auksti.flatMap((t) => [[t.k[0], t.k[2]], [t.k[1], t.k[3]]])];
  const viso = D.reduce((s, q) => s + q.v, 0), N = 24; let ger = null;
  for (const p of T) {
    const art = UZ.filter(([A, B]) => atstAtk(p, A, B) < 10.5), M = []; for (const q of D) { const d = Math.hypot(q.p[0] - p[0], q.p[1] - p[1]); if (d < 0.3 || K.some(([A, B]) => kerta(p, q.p, A, B)) || !viduje([(p[0] + q.p[0]) / 2, (p[1] + q.p[1]) / 2], z.kontura)) continue; const uz = auksti.some((t) => t !== q && (kerta(p, q.p, t.k[0], t.k[2]) || kerta(p, q.p, t.k[1], t.k[3]))), e = ikiK(p, q); M.push({ q, d, uz, arti: e < (q.h > 1.3 ? 1.5 : 1) && q.h > 0.7 ? q.k.map((A) => Math.atan2(A[1] - p[1], A[0] - p[0])) : null, e, f: Math.atan2(q.p[1] - p[1], q.p[0] - p[0]) }); }
    for (let i = 0; i < N; i++) {
      const f = (i * 2 * Math.PI) / N, u = [Math.cos(f), Math.sin(f)]; let s = 0, mat = 0;
      for (const { q, d, f: g, uz, arti, e } of M) { const k = skirt(f, g); if (arti && (k < PUSE || arti.some((x) => skirt(f, x) < PUSE))) s -= (q.h > 1.3 ? 3 : 1.5) * (1.6 - e); if (k > PUSE + 0.1 || uz) continue; const sv = k < PUSE * 0.6 ? 1 : 0.6; { s += (q.v * sv * Math.min(1, d / 1.6)) / (1 + (d / 9) ** 2); if (d > 1.1) mat += q.v; } }
      let L = 0; while (L < 10 && viduje([p[0] + u[0] * (L + 0.4), p[1] + u[1] * (L + 0.4)], z.kontura) && !art.some(([A, B]) => kerta(p, [p[0] + u[0] * (L + 0.4), p[1] + u[1] * (L + 0.4)], A, B))) L += 0.4;
      s += (viso / Math.max(3, D.length)) * 0.35 * Math.min(L, 8) - (L < 1.2 ? viso : 0); if (!ger || s > ger.s + 1e-9) ger = { s, p, u, L, mat };
    }
  }
  if (!ger) return null; const { p, u, L, mat } = ger, at = Math.max(1, Math.min(L, 5)), ap = (x) => Math.round(x * 1000) / 1000;
  return { taskas: p.map(ap), i: [ap(p[0] + u[0] * at), ap(p[1] + u[1] * at)], zemyn: ap(-Math.min(0.24, 0.55 / at)), matosi: Math.min(1, ap(mat / viso)) };
}
