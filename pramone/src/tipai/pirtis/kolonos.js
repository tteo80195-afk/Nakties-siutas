// Vidinės kolonos sienų linijose: kad plokštės tarpatramis neviršytų ribos. Kolona paslepiama pertvaroje, niekada ne ties durimis.
import { apv } from '../../vidus/geom.js';
import { isorine } from './sienos.js';

const ikiAtk = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const laisva = (s, t, r) => t > r && t < s.L - r + 1e-6 && !s.angos.some((o) => Math.abs(o.t - t) < o.w / 2 + r);
/** → [{ x, y, k, aukstai:[nr…], n }] : k – kampas palei sieną, n – laikomų plokščių skaičius */
export function kolonuVietos(pl, at, tankis = 3.5) {
  const isv = [];
  for (const t of pl.turiai) {
    if (!t.st || t.sale || t.paviljonas || t.id === 'namas' || t.kupolai) continue;
    const auk = Array.from({ length: t.aukstu || 1 }, (_, i) => i), savo = at.filter((s) => s.a.turis === t.id || s.b?.turis === t.id);
    const vid = auk.map((a) => savo.filter((s) => s.a.aukstas === a && !isorine(s) && s.t < 0.2 && s.b && !s.b.lauke)), sien = savo.filter((s) => s.a.aukstas === 0 && s.t >= 0.2 && s.L > 0.5);
    if (at.some((s) => s.a.aukstas === -1) && t.id === 'priekis') vid.push(at.filter((s) => s.a.aukstas === -1 && !isorine(s)));
    const kand = [];
    for (const s of vid[0]) for (let q = 0.2; q <= s.L - 0.2; q += 0.5) {
      if (!laisva(s, q, 0.2)) continue; const x = s.p0[0] + s.u[0] * q, y = s.p0[1] + s.u[1] * q; let ok = true;
      for (let a = 1; a < vid.length && ok; a++) for (const v of vid[a]) { if (ikiAtk(x, y, v.p0, v.p1) > 0.35) continue; const l = (x - v.p0[0]) * v.u[0] + (y - v.p0[1]) * v.u[1]; if (v.angos.some((o) => Math.abs(o.t - l) < o.w / 2 + 0.25)) ok = false; }
      if (!ok) continue; const ant = vid.slice(1, auk.length).every((V) => V.some((v) => ikiAtk(x, y, v.p0, v.p1) < 0.12)); kand.push({ x, y, k: s.k, bauda: ant ? 0 : 1.6 });
    }
    const [x0, y0, x1, y1] = t.st, st = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0) / 450)), T = [];
    for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) T.push([x, y, Math.min(1e9, ...sien.map((s) => ikiAtk(x, y, s.p0, s.p1)))]);
    for (let i = 0; i < 60; i++) {
      const tol = T.reduce((a, b) => (b[2] > a[2] ? b : a), [0, 0, 0]); if (tol[2] <= tankis) break;
      // kandidatas, kuris labiausiai sumažina per toli nuo atramų esantį plotą
      const toli = T.filter((q) => q[2] > tankis), t2 = tankis * tankis; let g = null; for (const c of kand) { const d = Math.hypot(c.x - tol[0], c.y - tol[1]); if (d >= tol[2] - 0.2) continue; let v = 0; for (const q of toli) { const dx = q[0] - c.x, dy = q[1] - c.y; if (dx * dx + dy * dy < t2) v++; } v = v / (1 + c.bauda * 0.4) - d * 0.05; if (!g || v > g.v) g = { ...c, v }; }
      if (!g) { tol[2] = 0; continue; }
      isv.push({ x: apv(g.x), y: apv(g.y), k: apv(g.k, 2), turis: t.id, aukstai: auk, n: auk.length }); for (const q of T) q[2] = Math.min(q[2], Math.hypot(q[0] - g.x, q[1] - g.y));
    }
  }
  return isv;
}
