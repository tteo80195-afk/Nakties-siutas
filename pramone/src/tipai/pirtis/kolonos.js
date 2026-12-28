// Vidinės kolonos sienų linijose: kad plokštės tarpatramis neviršytų ribos. Kolona paslepiama pertvaroje, niekada ne ties durimis.
import { apv } from '../../vidus/geom.js';
import { dalys, isorine } from './sienos.js';

const ikiAtk = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const laisva = (s, t, r) => t > r && t < s.L - r + 1e-6 && !s.angos.some((o) => Math.abs(o.t - t) < o.w / 2 + r);
const vt = (s, t) => [s.p0[0] + s.u[0] * t, s.p0[1] + s.u[1] * t], laikancios = (s) => dalys(s).filter(([a, b]) => b - a >= 0.46).map(([a, b]) => ({ p0: vt(s, a), p1: vt(s, b), s, L: b - a, vid: (a + b) / 2 }));
// Rūsio kontūras [x0,y0,x1,y1] ir laiptinės vidinis kampas; vieta kolonai: 'viduje' | 'ant' (stovi ant rūsio sienos) | 'lauke'
export const rusioKampai = (pl) => { const R = pl.patalpos.filter((q) => q.aukstas === -1 && q.st); if (!R.length) return null; const l = R.find((q) => q.r === 'laiptine').st; return { st: [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...R.map((q) => q.st[i]))), l }; };
export function rusyje(K, x, y) { if (!K) return 'lauke'; const [a, b, c, d] = K.st, m = Math.min(x - a, y - b, c - x, d - y); return m > 0.35 ? 'viduje' : m > -0.35 ? 'ant' : 'lauke'; }
// Kolona netinka ant rūsio vidinių pertvarų, laiptinėje ir taip arti rūsio sienos iš lauko, kad pėda kirstų rūsį
const blogaiRusyje = (K, x, y) => { if (!K) return false; const v = rusyje(K, x, y), [a, b, c, d] = K.st; if (v === 'viduje') return x < K.l[2] + 0.5; return v === 'lauke' && Math.max(a - x, b - y, x - c, y - d) < 1.6; };
/** → [{ x, y, k, aukstai:[nr…], n }] : k – kampas palei sieną, n – laikomų plokščių skaičius */
export function kolonuVietos(pl, at, tankis = 3.5) {
  const isv = []; isv.liko = {};
  for (const t of pl.turiai) {
    if (!t.st || t.sale || t.paviljonas || t.id === 'namas' || t.kupolai) continue;
    const auk = Array.from({ length: t.aukstu || 1 }, (_, i) => i), savo = at.filter((s) => s.a.turis === t.id || s.b?.turis === t.id);
    const vid = auk.map((a) => savo.filter((s) => s.a.aukstas === a && !isorine(s) && s.t < 0.2 && s.b && !s.b.lauke)), sien = savo.filter((s) => s.a.aukstas === 0 && s.t >= 0.2).flatMap((s) => laikancios(s));
    const rusK = t.id === 'priekis' ? rusioKampai(pl) : null;
    const kand = [];
    for (const s of vid[0]) for (let q = 0.2; q <= s.L - 0.2; q += 0.5) {
      if (!laisva(s, q, 0.2)) continue; const x = s.p0[0] + s.u[0] * q, y = s.p0[1] + s.u[1] * q; let ok = !blogaiRusyje(rusK, x, y);
      for (let a = 1; a < vid.length && ok; a++) for (const v of vid[a]) { if (ikiAtk(x, y, v.p0, v.p1) > 0.35) continue; const l = (x - v.p0[0]) * v.u[0] + (y - v.p0[1]) * v.u[1]; if (v.angos.some((o) => Math.abs(o.t - l) < o.w / 2 + 0.25)) ok = false; }
      if (!ok) continue; const ant = vid.slice(1, auk.length).every((V) => V.some((v) => ikiAtk(x, y, v.p0, v.p1) < 0.12)); kand.push({ x, y, k: s.k, bauda: ant ? 0 : 1.6 });
    }
    // Didelėje patalpoje be pertvarų – laisvai stovinčios kolonos tinklelyje, toliau nuo sienų ir durų
    for (const r of pl.patalpos) { if (r.turis !== t.id || !r.st || r.aukstas || r.lauke) continue; const [a, b, c, d] = r.st; if (Math.min(c - a, d - b) < 2 * tankis - 0.5) continue;
      for (let x = a + 2.4; x <= c - 2.4; x += 0.6) for (let y = b + 2.4; y <= d - 2.4; y += 0.6) { let ok = !blogaiRusyje(rusK, x, y); for (let q = 1; q < vid.length && ok; q++) for (const v of vid[q]) if (ikiAtk(x, y, v.p0, v.p1) < 0.9 && ikiAtk(x, y, v.p0, v.p1) > 0.12) { ok = false; break; } if (ok) kand.push({ x, y, k: 0, bauda: 3, laisva: true }); } }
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
/** Mūro ar plonos medinės sienos tarpulangis, kuriam tenka per didelė apkrova, sustiprinamas kolona iš vidaus. R – ribinė apkrova kN/m, q – aukšto apkrova kN/m² (prielaida) */
export function piliastrai(pl, at, kol, R, q = 13) {
  const isv = [];
  for (const t of pl.turiai) {
    if (!t.st || t.kupolai) continue; const [x0, y0, x1, y1] = t.st, n = t.aukstu || 1, W = at.filter((s) => (s.a.turis === t.id || s.b?.turis === t.id) && s.a.aukstas === 0 && s.t >= 0.2).flatMap(laikancios), st = Math.max(0.4, Math.sqrt(((x1 - x0) * (y1 - y0)) / 900));
    for (let k = 0; k < 6; k++) {
      const K = [...kol, ...isv], A = new Map(); for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) { let b = null, bd = 1e9; for (const w of W) { const d = ikiAtk(x, y, w.p0, w.p1); if (d < bd) { bd = d; b = w; } } for (const c of K) if (Math.hypot(x - c.x, y - c.y) < bd) { b = null; break; } if (b) A.set(b, (A.get(b) || 0) + st * st); }
      const blogos = [...A].filter(([w, a]) => ((a * q * n) / w.L + 18 * n) > R * 0.85 && !isv.some((c) => c.w === w)); if (!blogos.length) break;
      for (const [w] of blogos) { const s = w.s, [x, y] = vt(s, w.vid), v = isorine(s) || s.a.turis === t.id ? 1 : -1; isv.push({ x: apv(x - s.n[0] * v * (isorine(s) ? 0.16 : s.t / 2 + 0.14)), y: apv(y - s.n[1] * v * (isorine(s) ? 0.16 : s.t / 2 + 0.14)), k: apv(s.k, 2), turis: t.id, aukstai: [0], n: 1, fasado: true, w }); }
    }
  }
  return isv.map(({ w, ...c }) => c);
}
/** Virš plačių angų ir stiklinių pirčių priekių siena remiama kolonomis: tarp atramų – ne daugiau kaip 2 × tolis */
export function anguKolonos(at, kol, tolis = 2.4) {
  const zem = at.filter((s) => s.a.aukstas === 0 && s.t >= 0.2), W = zem.flatMap(laikancios), isv = [];
  for (const s of zem) { if (isorine(s) || !s.b || s.L < 0.8) continue; const n = Math.ceil(s.L / 0.5);
    for (let i = 0; i <= n; i++) { const t = Math.max(0.15, Math.min(s.L - 0.15, (s.L * i) / n)), [x, y] = vt(s, t); if ([...kol, ...isv].some((c) => Math.hypot(c.x - x, c.y - y) < tolis) || W.some((w) => ikiAtk(x, y, w.p0, w.p1) < tolis)) continue;
      // ne duryse ir ne už stiklo: artimiausia sienos dalis arba atviros angos vieta
      const V = []; for (let q = 0.15; q <= s.L - 0.15 + 1e-6; q += 0.1) if (!s.angos.some((o) => o.rusis !== 'anga' && Math.abs(o.t - q) < o.w / 2 + 0.08)) V.push(q); if (!V.length) continue; const q = V.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)), [x2, y2] = vt(s, q);
      if (Math.hypot(x2 - x, y2 - y) > 2.2 || isv.some((c) => Math.hypot(c.x - x2, c.y - y2) < 0.6)) continue; isv.push({ x: apv(x2), y: apv(y2), k: apv(s.k, 2), turis: s.a.turis, aukstai: [0], n: 1, fasado: true }); }
  }
  return isv;
}
/** Kolonoms tenkantis plotas (artimiausios atramos taisyklė) – pėdoms parinkti: c.A, m² */
export function kolonuPlotai(pl, at, kol) {
  const W = at.filter((s) => s.a.aukstas === 0 && s.t >= 0.2).flatMap(laikancios); for (const c of kol) c.A = 0;
  for (const t of pl.turiai) { if (!t.st) continue; const [x0, y0, x1, y1] = t.st, st = Math.max(0.4, Math.sqrt(((x1 - x0) * (y1 - y0)) / 1200)), arti = kol.filter((c) => c.x > x0 - 1 && c.x < x1 + 1 && c.y > y0 - 1 && c.y < y1 + 1), ws = W.filter((w) => w.s.a.turis === t.id || w.s.b?.turis === t.id); if (!arti.length) continue;
    for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) { let b = null, bd = 1e9; for (const c of arti) { const d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; b = c; } } if (b && bd < 5 && !ws.some((w) => ikiAtk(x, y, w.p0, w.p1) < bd)) b.A += st * st * (t.aukstu || 1); } }
  return kol;
}
