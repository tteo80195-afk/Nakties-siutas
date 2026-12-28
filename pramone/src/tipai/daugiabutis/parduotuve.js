// Pirmo aukšto parduotuvių ir kavinių baldai: baras ar kasa prie galinės sienos arba durų, lentynos eilėmis nuo vitrinos gilyn.
import { dedykle } from '../bokstas/baldai.js';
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
    const baras = nr % 2 === 0 && gylis > 5 && plotis > 6 && [1.5, 1.9, 2.4].some((g) => eil.some((s) => F.dek(z, 'kavines-baras', P(s, gylis - g), [5, 2.4, 2.3], kF, { tarpas: 0.9 })));
    if (baras) { F.tinklelis(z, 2.5, 2.4, (c) => laisva(c) && F.dek(z, 'kavines-stalas', c, [1.7, 0.8, 0.75], f[0] ? 90 : 0, { tarpas: 0.3 }), staliuku); return; }
    [1.9, 2.4, 3].some((g) => [2.2, -2.2, 2.8, -2.8, 3.4, -3.4].some((s) => F.dek(z, 'kasa', P(s, g), [1.8, 0.8, 1.15], kF, { tarpas: 0.8 })));
    // lentynos statmenai vitrinai, tarp eilių 1,4 m takas
    F.tinklelis(z, f[0] ? 2.5 : 2.3, f[0] ? 2.3 : 2.5, (c) => laisva(c) && F.dek(z, 'prekiu-lentyna', c, [2.4, 0.9, 1.5], f[0] ? 0 : 90, {}), lentynu);
  });
  return iranga;
}
