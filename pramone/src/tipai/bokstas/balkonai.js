// Butų aukštų balkonai: ištisinė plokštė aplink aukštą, stiklo turėklai, matinio stiklo sienelės tarp butų.
import { hyp, r3, plotas, plotasZ } from './geom.js';
import { atkarpa, antKonturo } from './sudetis.js';

export const BALKONAI = [{ v: 'nera', pav: 'Be balkonų' }, { v: 'istisiniai', pav: 'Ištisiniai aplink aukštą' }, { v: 'pakaitomis', pav: 'Ištisiniai, kas aukštą gilėja kita pusė' }];
export const BALK_T = 0.24;   // gembė iki 2,2 m: L/d ≈ 11

/** Gylis pagal fasado kryptį: „pakaitomis“ – lyginiuose aukštuose gilesnis išilgai x, nelyginiuose – išilgai y. */
export const gylis = (budas, nr) => (budas === 'istisiniai' ? () => 1.8 : nr % 2 ? (n) => 1.2 + n[0] * n[0] : (n) => 1.2 + n[1] * n[1]);

const krastine = (k, i) => { const a = k[i], b = k[(i + 1) % k.length], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; };
/** Kontūras, praplėstas į išorę; kampai apvalinami kas ≤ 22,5°. */
export function isplesk(k0, d) {
  const k = plotasZ(k0) < 0 ? [...k0].reverse() : k0, o = [];
  for (let i = 0; i < k.length; i++) {
    const p = krastine(k, (i + k.length - 1) % k.length), q = krastine(k, i), f0 = Math.atan2(p.n[1], p.n[0]); let df = Math.atan2(q.n[1], q.n[0]) - f0; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
    const m = Math.max(1, Math.ceil(Math.abs(df) / (Math.PI / 8) - 1e-6)); for (let j = df < 0.35 ? 0.5 : 0; j <= m; j++) { const f = f0 + (df * Math.min(j, m)) / m, n = [Math.cos(f), Math.sin(f)], t = d(n); o.push([r3(q.a[0] + n[0] * t), r3(q.a[1] + n[1] * t)]); if (df < 0.35) break; }
  }
  return o;
}

/** Butų ruožai išilgai fasado: [{ butas, svet, nuo, iki }] (ilgis nuo pirmo kontūro taško, iki gali viršyti perimetrą). */
export function butuRuozai(kont, patalpos) {
  const S = [0]; for (let i = 0; i < kont.length; i++) S.push(S[i] + krastine(kont, i).l); const P = S.at(-1), M = new Map();
  for (const z of patalpos) if (z.butas) for (let i = 0; i < z.k.length; i++) {
    const u = z.k[i], v = z.k[(i + 1) % z.k.length]; if (hyp(u[0] - v[0], u[1] - v[1]) < 0.05 || !antKonturo(kont, u, v)) continue;
    const e = kont.findIndex((_, j) => { const q = krastine(kont, j), w = (p) => Math.abs((p[0] - q.a[0]) * q.n[0] + (p[1] - q.a[1]) * q.n[1]) < 0.03 && (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1] > -0.03 && (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1] < q.l + 0.03; return w(u) && w(v); }); if (e < 0) continue;
    const q = krastine(kont, e), s = [u, v].map((p) => S[e] + (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1]).sort((x, y) => x - y), m = M.get(z.butas) || M.set(z.butas, { butas: z.butas, svet: null, I: [] }).get(z.butas);
    m.I.push(s); if (/^svetaine/.test(z.paskirtis) || !m.svet) m.svet = z.id;
  }
  return [...M.values()].map(({ butas, svet, I }) => { I.sort((x, y) => x[0] - y[0]); let d = -1, k = 0; I.forEach((x, i) => { const kt = I[(i + 1) % I.length][0] + (i === I.length - 1 ? P : 0), t = kt - x[1]; if (t > d) { d = t; k = i; } }); const nuo = I[(k + 1) % I.length][0]; let iki = I[k][1]; while (iki <= nuo) iki += P; return { butas, svet, nuo, iki }; }).map((q) => ({ ...q, P, S }));
}
/** Taškas fasade ties ilgiu s ir jo išorinė normalė. */
function vieta(kont, S, s0) { const P = S.at(-1), s = ((s0 % P) + P) % P; let i = 0; while (i < kont.length - 1 && S[i + 1] <= s + 1e-6) i++; const q = krastine(kont, i), t = s - S[i]; return { p: [q.a[0] + q.u[0] * t, q.a[1] + q.u[1] * t], n: q.n, i }; }

/** Vieno aukšto balkonai. Grąžina zonas ir ryšius buto kambariui. */
export function aukstoBalkonai(E, a, budas) {
  const d = gylis(budas, a.nr), kont = plotasZ(a.kont) < 0 ? [...a.kont].reverse() : a.kont, is = isplesk(kont, d), xs = is.map((p) => p[0]), ys = is.map((p) => p[1]), z = r3(a.z - BALK_T - 0.02), zonos = [], rys = [], aid = `a${a.nr}`;
  E.plokste({ rusis: 'perdanga', sluoksnis: 'konstrukcija', dydis: [r3(Math.max(...xs) - Math.min(...xs)), r3(Math.max(...ys) - Math.min(...ys)), BALK_T], kontura: is, skyles: [kont], storis: BALK_T, medz: 'betonas-baltas', meta: { pav: 'Balkonų plokštė su šilumą nepraleidžiančiais elementais', konsole: true } }, z, `balk|${a.raktas}|${budas}|${budas === 'pakaitomis' ? a.nr % 2 : 0}`);
  for (let i = 0; i < is.length; i++) { const q = krastine(is, i); if (q.l < 0.05) continue; const v = (p) => [p[0] - q.n[0] * 0.08, p[1] - q.n[1] * 0.08], g = atkarpa(v(q.a), v(q.b), 0.06, 1.1, r3(z + BALK_T)); g.dydis[0] = Math.max(0.1, Math.round(g.dydis[0] * 20) / 20); E.dek({ rusis: 'siena', sluoksnis: 'vidus', modelis: 'balkono-tureklas', dydis: g.dydis, medz: 'stiklas-skaidrus', meta: { pav: 'Balkono turėklas', turekla: true } }, g.pos, g.kampas); }
  if (a.paskirtis === 'butai') { const R = butuRuozai(kont, a.plan.patalpos);
    for (const r of R) {
      // stačiame kampe balkonas dalijamas į dvi iškilas zonas, kampas lieka pirmajai
      const T = [r.nuo]; for (let m = 0; m < 2; m++) for (const s of r.S.slice(0, -1)) { const v = s + m * r.P; if (v > r.nuo + 0.05 && v < r.iki - 0.05) T.push(v); } T.sort((x, y) => x - y).push(r.iki);
      const nPo = (s) => vieta(kont, r.S, s + 0.02).n, nIki = (s) => vieta(kont, r.S, s - 0.02).n, dalys = []; let D = [T[0]];
      for (let j = 1; j < T.length; j++) { D.push(T[j]); const a1 = nIki(T[j]), a2 = nPo(T[j]); if (j === T.length - 1 || a1[0] * a2[0] + a1[1] * a2[1] < 0.82) { dalys.push({ D, gale: j < T.length - 1 ? a2 : null }); D = [T[j]]; } }
      dalys.forEach(({ D: s, gale }, nr) => {
        const V = s.map((x) => vieta(kont, r.S, x).p), isor = s.map((x, j) => { const n = j === s.length - 1 ? nIki(x) : nPo(x), t = d(n); return [r3(V[j][0] + n[0] * t), r3(V[j][1] + n[1] * t)]; });
        if (gale) { const n1 = nIki(s.at(-1)), l = hyp(n1[0] + gale[0], n1[1] + gale[1]), m = [(n1[0] + gale[0]) / l, (n1[1] + gale[1]) / l]; for (const n of [m, gale]) isor.push([r3(V.at(-1)[0] + n[0] * d(n)), r3(V.at(-1)[1] + n[1] * d(n))]); }
        const k = [...isor, ...V.map((v) => v.map(r3)).reverse()], zid = `${r.butas}-balk${nr || ''}`; if (plotas(k) < 1.5) return;
        zonos.push({ id: `${aid}-${zid}`, aukstas: aid, paskirtis: 'balkonas', pav: 'Balkonas', kontura: plotasZ(k) < 0 ? k.reverse() : k, lauke: true, atvira: true, butas: `${aid}-${r.butas}` }); if (r.svet) rys.push([`${aid}-${r.svet}`, `${aid}-${zid}`]);
      });
      if (R.length > 1) { const v = vieta(kont, r.S, r.nuo), t = d(v.n) - 0.14, g = atkarpa([v.p[0] + v.n[0] * 0.2, v.p[1] + v.n[1] * 0.2], [v.p[0] + v.n[0] * t, v.p[1] + v.n[1] * t], 0.05, 2.1, r3(z + BALK_T)); E.dek({ rusis: 'pertvara', sluoksnis: 'vidus', dydis: g.dydis, medz: 'stiklas-matinis', meta: { pav: 'Balkonų skiriamoji sienelė' } }, g.pos, g.kampas); }
    } }
  return { zonos, rys };
}
