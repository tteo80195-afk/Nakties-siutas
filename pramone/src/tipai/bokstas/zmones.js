import { hyp, r3 } from './geom.js';
/** Praeiviai palei kelią aplink pastatą: pavieniai ir poros nevienodais tarpais, poroje – greta ir ta pačia kryptimi, ne būriu. */
export function zmones(kelias, tarpas) {
  const o = [], n = kelias.length; let kitas = 5, nr = 0, s0 = 0;
  for (let i = 0; i < n; i++) { const u = kelias[i], v = kelias[(i + 1) % n], L = hyp(v[0] - u[0], v[1] - u[1]), e = [(v[0] - u[0]) / L, (v[1] - u[1]) / L], f = (Math.atan2(e[1], e[0]) * 180) / Math.PI;
    while (kitas < s0 + L) { const t = kitas - s0, d = ((nr * 7) % 5) * 0.55 - 1.1, pora = nr % 3 === 1, atgal = nr % 2 ? 180 : 0, kr = Math.round(f + 90 + atgal + ((nr * 5) % 7) * 4 - 12);
      for (let j = 0; j < (pora ? 2 : 1); j++) o.push([r3(u[0] + e[0] * t - e[1] * (d + j * 0.75)), r3(u[1] + e[1] * t + e[0] * (d + j * 0.75)), kr + j * 9]);
      kitas += tarpas * (0.65 + ((nr * 3) % 8) / 10); nr++; } s0 += L; }
  return o;
}
