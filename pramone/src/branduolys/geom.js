// Plokštumos geometrija: be DOM, be three. Kontūras – [[x,y]…] be pasikartojančio paskutinio taško.
export const EPS = 1e-6;

export function plotasZ(k) { // su ženklu
  let s = 0;
  for (let i = 0, n = k.length; i < n; i++) {
    const a = k[i], b = k[(i + 1) % n];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}
export const plotas = (k) => (k && k.length > 2 ? Math.abs(plotasZ(k)) : 0);
export const plotasSuSkylemis = (k, skyles) =>
  Math.max(0, plotas(k) - (skyles || []).reduce((s, h) => s + plotas(h), 0));

export function perimetras(k) {
  let s = 0;
  for (let i = 0; i < k.length; i++) {
    const a = k[i], b = k[(i + 1) % k.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}
export function dezute(k) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of k) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
export function centras(k) {
  const A = plotasZ(k);
  if (Math.abs(A) < EPS) { const d = dezute(k); return [d.cx, d.cy]; }
  let x = 0, y = 0;
  for (let i = 0; i < k.length; i++) {
    const a = k[i], b = k[(i + 1) % k.length], c = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c;
  }
  return [x / (6 * A), y / (6 * A)];
}
export function viduje(p, k) {
  let v = false;
  for (let i = 0, j = k.length - 1; i < k.length; j = i++) {
    const [xi, yi] = k[i], [xj, yj] = k[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) v = !v;
  }
  return v;
}
export function atstumasIkiAtkarpos(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
export function atstumasIkiKrasto(p, k) {
  let m = Infinity;
  for (let i = 0; i < k.length; i++) m = Math.min(m, atstumasIkiAtkarpos(p, k[i], k[(i + 1) % k.length]));
  return m;
}
export const vidujeArKraste = (p, k, tol = 0.01) => viduje(p, k) || atstumasIkiKrasto(p, k) <= tol;

export const sukimas = (p, c, laipsniai) => {
  const r = (laipsniai * Math.PI) / 180, s = Math.sin(r), co = Math.cos(r), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * co - y * s, c[1] + x * s + y * co];
};
export const staciakampis = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export function pasuktasStaciakampis(cx, cy, w, d, k = 0) {
  return staciakampis(cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2).map((p) => (k ? sukimas(p, [cx, cy], k) : p));
}

function kryptis(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
export function atkarposKertasi(a, b, c, d, e = 1e-9) { // griežtai (be lietimosi galais)
  const d1 = kryptis(c, d, a), d2 = kryptis(c, d, b), d3 = kryptis(a, b, c), d4 = kryptis(a, b, d);
  return ((d1 > e && d2 < -e) || (d1 < -e && d2 > e)) && ((d3 > e && d4 < -e) || (d3 < -e && d4 > e));
}
export function kertaSave(k) {
  const n = k.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (atkarposKertasi(k[i], k[(i + 1) % n], k[j], k[(j + 1) % n])) return true;
  }
  return false;
}
export function isgaubtas(k) {
  let z = 0;
  for (let i = 0; i < k.length; i++) {
    const c = kryptis(k[i], k[(i + 1) % k.length], k[(i + 2) % k.length]);
    if (Math.abs(c) < 1e-9) continue;
    if (z && Math.sign(c) !== z) return false;
    z = Math.sign(c);
  }
  return true;
}
// Sutherland–Hodgman: `s` apkarpomas pagal IŠGAUBTĄ `t`
export function apkarpyk(s, t) {
  const zen = Math.sign(plotasZ(t)) || 1;
  let out = s;
  for (let i = 0; i < t.length && out.length; i++) {
    const a = t[i], b = t[(i + 1) % t.length], inp = out;
    out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length];
      const dp = kryptis(a, b, p) * zen, dq = kryptis(a, b, q) * zen;
      if (dp >= 0) out.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
        const u = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
      }
    }
  }
  return out;
}
export function trikampiai(k) { // „ausų“ metodas, paprastam daugiakampiui
  const z = Math.sign(plotasZ(k)) || 1, ids = k.map((_, i) => i), out = [];
  let guard = 0;
  while (ids.length > 3 && guard++ < 5000) {
    let rado = false;
    for (let i = 0; i < ids.length; i++) {
      const a = k[ids[(i + ids.length - 1) % ids.length]], b = k[ids[i]], c = k[ids[(i + 1) % ids.length]];
      const kr = kryptis(a, b, c) * z;
      if (kr < -1e-12) continue;
      if (kr > 1e-12 && ids.some((q) => {
        const p = k[q];
        if (p === a || p === b || p === c) return false;
        return kryptis(a, b, p) * z > 1e-9 && kryptis(b, c, p) * z > 1e-9 && kryptis(c, a, p) * z > 1e-9;
      })) continue;
      if (kr > 1e-12) out.push([a, b, c]);
      ids.splice(i, 1); rado = true; break;
    }
    if (!rado) break;
  }
  if (ids.length === 3) out.push(ids.map((i) => k[i]));
  return out;
}
export function sankirtosPlotas(a, b, bTrik) { // bTrik – jau suskaidytas b (kai tas pats b lyginamas daug kartų)
  const da = dezute(a), db = dezute(b);
  if (da.x1 <= db.x0 || db.x1 <= da.x0 || da.y1 <= db.y0 || db.y1 <= da.y0) return 0;
  if (isgaubtas(b)) { const r = apkarpyk(a, b); return r.length > 2 ? plotas(r) : 0; }
  if (isgaubtas(a)) { const r = apkarpyk(b, a); return r.length > 2 ? plotas(r) : 0; }
  let s = 0;
  for (const t of bTrik || trikampiai(b)) {
    if (Math.max(t[0][0], t[1][0], t[2][0]) <= da.x0 || Math.min(t[0][0], t[1][0], t[2][0]) >= da.x1 || Math.max(t[0][1], t[1][1], t[2][1]) <= da.y0 || Math.min(t[0][1], t[1][1], t[2][1]) >= da.y1) continue;
    const r = apkarpyk(a, t); if (r.length > 2) s += plotas(r); }
  return s;
}
export function atitraukta(k, d) { // d > 0 – į vidų
  const z = Math.sign(plotasZ(k)) || 1, n = k.length;
  return k.map((p, i) => {
    const a = k[(i + n - 1) % n], b = k[(i + 1) % n];
    const u = vienetinis(a, p), v = vienetinis(p, b);
    const n1 = [-u[1] * z, u[0] * z], n2 = [-v[1] * z, v[0] * z];
    const dd = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    const m = dd < 0.2 ? d / 0.2 : d / dd;
    return [p[0] + (n1[0] + n2[0]) * m, p[1] + (n1[1] + n2[1]) * m];
  });
}
function vienetinis(a, b) { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }

// Krašto eilė, kai žiūrint iš lauko a yra kairėje, b – dešinėje
export function krastai(k) {
  const s = plotasZ(k) > 0 ? k.slice().reverse() : k;
  // indeksas – pagal PRADINĮ kontūrą (kraštas i jungia tašką i ir i+1)
  const n = k.length, apv = s !== k;
  return s.map((a, j) => {
    const b = s[(j + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const i = apv ? (n - 2 - j + n) % n : j;
    return { a, b, ilgis: L, i, isorine: L ? [-(b[1] - a[1]) / L, (b[0] - a[0]) / L] : [0, 0] };
  });
}

// Mažas determinuotas atsitiktinumas testams ir išdėstymams
export function sekla(s) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
