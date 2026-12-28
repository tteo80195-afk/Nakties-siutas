// Ašims lygiagrečių stačiakampių sąjungos išorinis kontūras (viena vientisa figūra be skylių).
import { r3, plotasZ } from '../bokstas/geom.js';
export function konturoSajunga(st) {
  const uniq = (v) => [...new Set(v.map((x) => Math.round(x * 1000)))].sort((a, b) => a - b).map((x) => x / 1000), X = uniq(st.flatMap((s) => [s[0], s[2]])), Y = uniq(st.flatMap((s) => [s[1], s[3]]));
  const yra = (i, j) => i >= 0 && j >= 0 && i < X.length - 1 && j < Y.length - 1 && st.some((s) => { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return x > s[0] && x < s[2] && y > s[1] && y < s[3]; });
  const kit = new Map(), dek = (a, b) => { const k = a.join(); if (!kit.has(k)) kit.set(k, []); kit.get(k).push(b); };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) if (yra(i, j)) { if (!yra(i, j - 1)) dek([i, j], [i + 1, j]); if (!yra(i + 1, j)) dek([i + 1, j], [i + 1, j + 1]); if (!yra(i, j + 1)) dek([i + 1, j + 1], [i, j + 1]); if (!yra(i - 1, j)) dek([i, j + 1], [i, j]); }
  let best = null;
  while (kit.size) { const k0 = kit.keys().next().value; let c = k0.split(',').map(Number); const k = []; for (let s = 0; s < 4000; s++) { const g = kit.get(c.join()); if (!g) break; const n = g.pop(); if (!g.length) kit.delete(c.join()); k.push([X[c[0]], Y[c[1]]]); c = n; if (c.join() === k0) break; } if (!best || plotasZ(k) > plotasZ(best)) best = k; }
  return best.filter((p, i) => { const a = best[(i + best.length - 1) % best.length], b = best[(i + 1) % best.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; }).map((p) => p.map(r3));
}
