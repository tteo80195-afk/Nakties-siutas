// Vidinės kolonos sienų linijose: kad plokštės tarpatramis neviršytų ribos. Kolona paslepiama pertvaroje, niekada ne ties durimis.
import { apv } from '../../vidus/geom.js';
import { isorine } from './sienos.js';

const ikiAtk = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const laisva = (s, t, r) => t > r && t < s.L - r + 1e-6 && !s.angos.some((o) => Math.abs(o.t - t) < o.w / 2 + r);
/** → [{ x, y, k, aukstai:[nr…], n }] : k – kampas palei sieną, n – laikomų plokščių skaičius */
export function kolonuVietos(pl, at, tankis = 3.5) {
  const isv = []; isv.liko = {};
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
    // Didelėje patalpoje be pertvarų – laisvai stovinčios kolonos tinklelyje, toliau nuo sienų ir durų
    for (const r of pl.patalpos) { if (r.turis !== t.id || !r.st || r.aukstas || r.lauke) continue; const [a, b, c, d] = r.st; if (Math.min(c - a, d - b) < 2 * tankis - 0.5) continue;
      for (let x = a + 2.4; x <= c - 2.4; x += 0.6) for (let y = b + 2.4; y <= d - 2.4; y += 0.6) { let ok = true; for (let q = 1; q < vid.length && ok; q++) for (const v of vid[q]) if (ikiAtk(x, y, v.p0, v.p1) < 0.9 && ikiAtk(x, y, v.p0, v.p1) > 0.12) { ok = false; break; } if (ok) kand.push({ x, y, k: 0, bauda: 3, laisva: true }); } }
    const [x0, y0, x1, y1] = t.st, st = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0) / 450)), T = [];
    for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) T.push([x, y, Math.min(1e9, ...sien.map((s) => ikiAtk(x, y, s.p0, s.p1)))]);
    for (let i = 0; i < 60; i++) {
      const tol = T.reduce((a, b) => (b[2] > a[2] ? b : a), [0, 0, 0]); if (tol[2] <= tankis) break;
      // kandidatas, kuris labiausiai sumažina per toli nuo atramų esantį plotą
      const toli = T.filter((q) => q[2] > tankis), t2 = tankis * tankis; let g = null; for (const c of kand) { const d = Math.hypot(c.x - tol[0], c.y - tol[1]); if (d >= tol[2] - 0.2) continue; let v = 0; for (const q of toli) { const dx = q[0] - c.x, dy = q[1] - c.y; if (dx * dx + dy * dy < t2) v++; } v = v / (1 + c.bauda * 0.4) - d * 0.05; if (!g || v > g.v) g = { ...c, v }; }
      if (!g) { tol[2] = 0; continue; }
      isv.push({ x: apv(g.x), y: apv(g.y), k: apv(g.k, 2), turis: t.id, aukstai: auk, n: auk.length }); for (const q of T) q[2] = Math.min(q[2], Math.hypot(q[0] - g.x, q[1] - g.y));
    }
    isv.liko[t.id] = Math.max(0, ...T.map((q) => Math.min(...sien.map((w) => ikiAtk(q[0], q[1], w.p0, w.p1)), ...isv.filter((c) => c.turis === t.id).map((c) => Math.hypot(q[0] - c.x, q[1] - c.y)))));
  }
  return isv;
}
/** Kolonos už plačios vitrinos ten, kur antro aukšto tarpulangis neturi atramos apačioje → { x, y, k, aukstai:[0], n:1, fasado:true } */
export function fasadoKolonos(at) {
  const apac = at.filter((s) => s.a.aukstas === 0 && isorine(s)), isv = [];
  for (const s of at) {
    if (s.a.aukstas !== 1 || !isorine(s)) continue; const A = [...s.angos].sort((a, b) => a.t - b.t), tarpai = []; let nuo = 0;
    for (const o of A) { tarpai.push([nuo, o.t - o.w / 2]); nuo = o.t + o.w / 2; } tarpai.push([nuo, s.L]);
    for (const [a, b] of tarpai) { if (b - a < 0.4) continue; const n = Math.max(1, Math.ceil((b - a) / 4)); for (let i = 0; i < n; i++) {
      const q = a + ((b - a) * (i + 0.5)) / n, x = s.p0[0] + s.u[0] * q, y = s.p0[1] + s.u[1] * q, w = apac.find((v) => ikiAtk(x, y, v.p0, v.p1) < 0.3 && Math.abs(v.u[0] * s.u[0] + v.u[1] * s.u[1]) > 0.9); if (!w) continue;
      let l = (x - w.p0[0]) * w.u[0] + (y - w.p0[1]) * w.u[1];
      // Tikros sienos dalys apačioje; kolona – tik jei artimiausia toliau kaip 0,8 m; durų anga aplenkiama
      const P = [...w.angos].sort((g, h) => g.t - h.t), M = []; let m0 = 0; for (const g of P) { M.push([m0, g.t - g.w / 2]); m0 = Math.max(m0, g.t + g.w / 2); } M.push([m0, w.L]);
      if (M.some(([e, f]) => f - e >= 0.42 && l > e - 0.8 && l < f + 0.8)) continue;
      const dr = P.find((g) => g.rusis === 'durys' && Math.abs(g.t - l) < g.w / 2 + 0.25); if (dr) l = dr.t + Math.sign(l - dr.t || 1) * (dr.w / 2 + 0.25);
      const x2 = w.p0[0] + w.u[0] * l, y2 = w.p0[1] + w.u[1] * l;
      const c = { x: apv(x2 - w.n[0] * 0.2), y: apv(y2 - w.n[1] * 0.2), k: apv(w.k, 2), turis: w.a.turis, aukstai: [0], n: 1, fasado: true }; if (!isv.some((v) => Math.hypot(v.x - c.x, v.y - c.y) < 1)) isv.push(c); } }
  }
  return isv;
}
