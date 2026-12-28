// Dangoraižio kontūrai. Visi iškili, centras (0,0), W × G – didžiausi matmenys.
import { valyk, r3 } from './geom.js';

export const FORMOS = [
  { v: 'staciakampis', pav: 'Stačiakampis' },
  { v: 'nupjauti', pav: 'Nupjauti kampai' },
  { v: 'superelipse', pav: 'Suapvalintas kvadratas' },
  { v: 'elipse', pav: 'Apvalus arba ovalus' },
  { v: 'lesis', pav: 'Lęšis (du lankai)' },
  { v: 'sesiakampis', pav: 'Šešiakampis' },
  { v: 'trikampis', pav: 'Suapvalintas trikampis' },
];

export function konturas(forma, W, G) {
  const a = W / 2, b = G / 2; let k;
  if (forma === 'nupjauti') { const c = Math.min(W, G) * 0.16; k = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]]; }
  else if (forma === 'superelipse') {
    const c = Math.min(W, G) * 0.24, m = 5; k = [];
    for (const [cx, cy, f0] of [[a - c, -b + c, -90], [a - c, b - c, 0], [-a + c, b - c, 90], [-a + c, -b + c, 180]])
      for (let i = 0; i <= m; i++) { const f = ((f0 + (90 * i) / m) * Math.PI) / 180; k.push([cx + c * Math.cos(f), cy + c * Math.sin(f)]); }
  } else if (forma === 'elipse') { k = []; for (let i = 0; i < 32; i++) { const f = ((i + 0.5) / 32) * 2 * Math.PI; k.push([a * Math.cos(f) / Math.cos(Math.PI / 32), b * Math.sin(f) / Math.cos(Math.PI / 32)]); } }
  else if (forma === 'lesis') {                                  // du lankai, galuose nupjauta 45 % gylio siena
    const e = b * 0.45, s = b - e, R = (a * a + s * s) / (2 * s), m = 10; k = [];
    for (let i = 0; i <= m; i++) { const x = -a + (2 * a * i) / m; k.push([x, -(e + Math.sqrt(R * R - x * x) - (R - s))]); }
    for (let i = 0; i <= m; i++) { const x = a - (2 * a * i) / m; k.push([x, e + Math.sqrt(R * R - x * x) - (R - s)]); }
  } else if (forma === 'sesiakampis') { const c = W * 0.2; k = [[-a + c, -b], [a - c, -b], [a, 0], [a - c, b], [-a + c, b], [-a, 0]]; }
  else if (forma === 'trikampis') {                              // plati pietinė (gatvės) kraštinė y>0, smailėja į šiaurę, kampai apvalinti
    const V = [[-a, -b], [a, -b], [0, b * 1.55]], q = 0.24; k = [];
    for (let i = 0; i < 3; i++) {
      const p = V[(i + 2) % 3], c = V[i], n = V[(i + 1) % 3], A = [c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q], B = [c[0] + (n[0] - c[0]) * q, c[1] + (n[1] - c[1]) * q];
      for (let j = 0; j <= 6; j++) { const t = j / 6, u = 1 - t; k.push([u * u * A[0] + 2 * u * t * c[0] + t * t * B[0], u * u * A[1] + 2 * u * t * c[1] + t * t * B[1]]); }
    }
    const y0 = Math.min(...k.map((p) => p[1])), y1 = Math.max(...k.map((p) => p[1])), x1 = Math.max(...k.map((p) => p[0]));
    k = k.map((p) => [(p[0] * a) / x1, b - ((p[1] - y0) / (y1 - y0)) * G]).reverse();
  } else k = [[-a, -b], [a, -b], [a, b], [-a, b]];
  return valyk(k.map((p) => [r3(p[0]), r3(p[1])]));
}
/** Kur geriausiai stovi branduolys (trikampyje – plačiojoje dalyje). */
export const branduolioCentras = (forma, G) => (forma === 'trikampis' ? [0, G * 0.13] : [0, 0]);
