// Plano geometrija be DOM ir three. Kampai – laipsniais nuo +x link +y, vienetai – metrai.
export const RAD = Math.PI / 180;
export const apv = (v, n = 3) => { const r = Math.round(v * 10 ** n) / 10 ** n; return r === 0 ? 0 : r; };

export function plotasZ(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
export const plotas = (p) => Math.abs(plotasZ(p));
export const teigiama = (p) => (plotasZ(p) >= 0 ? p.map((q) => [...q]) : p.map((q) => [...q]).reverse());
export function centras(p) {
  const A = plotasZ(p); if (Math.abs(A) < 1e-9) return [...p[0]];
  let x = 0, y = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; }
  return [x / 6 / A, y / 6 / A];
}
export function ribos(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x0: a, y0: b, x1: c, y1: d, w: c - a, d: d - b }; }
export const suk = ([x, y], k) => { const c = Math.cos(k * RAD), s = Math.sin(k * RAD); return [x * c - y * s, x * s + y * c]; };
export function viduje([x, y], p) {
  let v = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) v = !v; }
  return v;
}
export function atstAtk([x, y], a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
export const atstKrasto = (q, p) => { let m = 1e9; for (let i = 0; i < p.length; i++) m = Math.min(m, atstAtk(q, p[i], p[(i + 1) % p.length])); return m; };

// Pasuktas stačiakampis: { x, y, w, d, k } – centras, ilgis, gylis, kampas
export const kampai = (r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const q = suk([(a * r.w) / 2, (b * r.d) / 2], r.k || 0); return [q[0] + r.x, q[1] + r.y]; });
export function dengiasi(a, b, e = 1e-4) {
  const dx = b.x - a.x, dy = b.y - a.y, ka = (a.k || 0) * RAD, kb = (b.k || 0) * RAD;
  if (dx * dx + dy * dy >= (Math.hypot(a.w, a.d) / 2 + Math.hypot(b.w, b.d) / 2) ** 2) return false;   // greitas atmetimas pagal apskritimus
  const ca = Math.cos(ka), sa = Math.sin(ka), cb = Math.cos(kb), sb = Math.sin(kb), c = Math.abs(ca * cb + sa * sb), s = Math.abs(sa * cb - ca * sb);
  return Math.abs(dx * ca + dy * sa) < a.w / 2 + (b.w * c + b.d * s) / 2 - e && Math.abs(-dx * sa + dy * ca) < a.d / 2 + (b.w * s + b.d * c) / 2 - e
    && Math.abs(dx * cb + dy * sb) < b.w / 2 + (a.w * c + a.d * s) / 2 - e && Math.abs(-dx * sb + dy * cb) < b.d / 2 + (a.w * s + a.d * c) / 2 - e;
}
const kerta = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9;
};
// Ar visas stačiakampis daugiakampio viduje (ir nelipa ant skylių)
export function telpa(r, p, skyles = []) {
  const K = kampai(r);
  for (const q of K) { if (!viduje(q, p)) return false; for (const s of skyles) if (viduje(q, s)) return false; }
  for (let i = 0; i < 4; i++) {
    const a = K[i], b = K[(i + 1) % 4];
    for (let j = 0; j < p.length; j++) if (kerta(a, b, p[j], p[(j + 1) % p.length])) return false;
    for (const s of skyles) for (let j = 0; j < s.length; j++) if (kerta(a, b, s[j], s[(j + 1) % s.length])) return false;
  }
  for (const s of skyles) if (viduje(s[0], K)) return false;
  return true;
}
// Įtraukia iškilą ar įgaubtą daugiakampį į vidų per t (kraštai lygiagretūs)
export function itrauk(p0, t) {
  const p = teigiama(p0).filter((q, i, a) => { const b = a[(i + 1) % a.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) > 1e-6; });
  const n = p.length;
  return p.map((q, i) => {
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n];
    const u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], U = Math.hypot(...u), V = Math.hypot(...v);
    const n1 = [-u[1] / U, u[0] / U], n2 = [-v[1] / V, v[0] / V], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    if (k < 0.05) return [q[0] + n1[0] * t, q[1] + n1[1] * t];
    return [q[0] + ((n1[0] + n2[0]) / k) * t, q[1] + ((n1[1] + n2[1]) / k) * t];
  });
}
