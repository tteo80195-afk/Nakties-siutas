// Pirmo aukšto parduotuvių ir kavinių baldai. Kavinė – baras ir staliukai; parduotuvė – vitrinos ekspozicija, kasa, prekystaliai, lentynos, šaldymo vitrinos.
import { dedykle, sviestuvai } from '../bokstas/baldai.js';
import { remai } from '../bokstas/geom.js';

/**
 * @param {{patalpos: Array, durys: Array, kolonos: Array, isore: Function}} q patalpos – grynos zonos (`id`, `k`), isore(durys) – durų normalė iš patalpos į išorę
 * @returns {Array<{modelis, c, dydis, kampas}>}
 */
export function prekybosBaldai({ patalpos, durys, kolonos, isore, lentynu = 30, staliuku = 24 }) {
  const iranga = [], F = dedykle({ iranga, durys, kolonos });
  patalpos.forEach((z, nr) => {
    const d = durys.find((q) => q.lauko && (q.is === z.id || q.i === z.id)); if (!d) return;
    const f = isore(d), u = [f[1], -f[0]], r = remai(z.k), dm = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], gylis = f[0] ? r.w : r.g, plotis = f[0] ? r.g : r.w, kF = f[1] > 0.5 ? 0 : f[1] < -0.5 ? 180 : f[0] > 0 ? 270 : 90;
    const P = (s, g) => [dm[0] + u[0] * s - f[0] * g, dm[1] + u[1] * s - f[1] * g], eil = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
    const laisva = (c) => Math.abs(c[0] - r.x0 - r.w / 2) > 1.6 || Math.abs(c[1] - r.y0 - r.g / 2) > 1.6;   // vidurys laisvas: praėjimas ir „Viduje“ kameros vieta
    const baras = (z.kavine ?? nr % 2 === 0) && gylis > 5 && plotis > 6 && [1.5, 1.9, 2.4].some((g) => eil.some((s) => F.dek(z, 'kavines-baras', P(s, gylis - g), [5, 2.4, 2.3], kF, { tarpas: 0.9 })));
    if (baras) { z.kas = 'kavinė'; const st = (sq, k) => (c) => sq(c) && F.dek(z, 'kavines-stalas', c, [1.7, 0.8, 0.75], k, { tarpas: 0.3 }), k = f[0] ? 90 : 0; if (F.tinklelis(z, 2.5, 2.4, st(laisva, k), staliuku) < 3) for (const q of [k, 90 - k]) F.tinklelis(z, 0.8, 0.8, st(() => true, q), 3); return; }
    z.kas = 'parduotuvė';   // vitrinos ekspozicija prie lango, kasa prie durų, šaldymo vitrinos palei galinę sieną, daržovių prekystaliai prie įėjimo
    const pele = (md, S, G, dydis, iki, kt) => { let n = 0; for (const s of S) if (n < iki && G.some((g) => F.dek(z, md, P(s, g), dydis, kF, kt))) n++; return n; }, plati = (zing) => Array.from({ length: 2 * Math.ceil(plotis / zing) + 1 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * zing);
    for (const [w, k] of [[1.6, 4], [0.9, 2]]) pele('vitrinos-ekspozicija', plati(0.3), [0.75, 0.95], [w, 0.6, 1.3], k, { tarpas: 0.1 });
    // kasa: geriausia su 0,8 m vieta aplink, siauroje patalpoje – su mažesne; jos pusę lemia laisvas plotas prie durų
    [0.8, 0.45, 0.1].some((tarpas) => [1.9, 2.4, 3, 3.6].some((g) => [2.2, -2.2, 2.8, -2.8, 3.4, -3.4, 1.8, -1.8, 1.5, -1.5].some((s) => F.dek(z, 'kasa', P(s, g), [1.8, 0.8, 1.15], kF, { tarpas }))));
    pele('saldymo-vitrina', plati(0.63), [0.6, 0.7, 0.85, 1.05].map((g) => gylis - g), [2.5, 0.8, 2.05], 4, {});
    pele('prekystalis', plati(0.8), [3.2, 3.7, 4.2], [1.6, 1, 0.95], 3, { tarpas: 0.5 });
    // lentynos statmenai vitrinai, tarp eilių 1,4 m takas
    F.tinklelis(z, f[0] ? 2.5 : 2.3, f[0] ? 2.3 : 2.5, (c) => laisva(c) && F.dek(z, 'prekiu-lentyna', c, [2.4, 0.9, 1.5], f[0] ? 0 : 90, {}), lentynu);
    // likusios vietos palei šonines sienas – lentynų eilės
    const c0 = (r.x0 + r.w / 2 - dm[0]) * u[0] + (r.y0 + r.g / 2 - dm[1]) * u[1]; for (const s of [c0 - plotis / 2 + 0.55, c0 + plotis / 2 - 0.55]) for (let g = 3.2; g < gylis - 1.9; g += 0.35) F.dek(z, 'prekiu-lentyna', P(s, g), [2.4, 0.9, 1.5], f[0] ? 0 : 90, {});
  });
  for (const z of patalpos) if (iranga.length) sviestuvai(F, iranga, z, 3, 2.4);
  return iranga;
}
