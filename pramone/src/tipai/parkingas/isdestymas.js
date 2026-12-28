// Parkingo lygio išdėstymas: juostos, eilės, skersiniai pravažiavimai, vietos. Gryna geometrija, be 3D.
// Tinklelis: važiavimo juostos eina x kryptimi; modulis = eilė + juosta + eilė; galuose – skersiniai pravažiavimai.
import { viduje } from '../hangaras/statyklis.js';

export const R = (x0, y0, x1, y1) => ({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
export const kertasi = (a, b, e = 1e-4) => a.x0 < b.x1 - e && b.x0 < a.x1 - e && a.y0 < b.y1 - e && b.y0 < a.y1 - e;
const atk = (a, b, c, d) => { const f = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return f(a, b, c) * f(a, b, d) < -1e-9 && f(c, d, a) * f(c, d, b) < -1e-9; };
/** Ar stačiakampis visas daugiakampyje (riba leidžiama). */
export function telpa(r, k) {
  const e = 2e-3, q = [[r.x0 + e, r.y0 + e], [r.x1 - e, r.y0 + e], [r.x1 - e, r.y1 - e], [r.x0 + e, r.y1 - e]];
  if (!q.every((p) => viduje(p[0], p[1], k))) return false;
  for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; if (a[0] > r.x0 + e && a[0] < r.x1 - e && a[1] > r.y0 + e && a[1] < r.y1 - e) return false; for (let j = 0; j < 4; j++) if (atk(a, b, q[j], q[(j + 1) % 4])) return false; }
  return true;
}
/** Tarpsniai x kryptimi: [t][galas][t][grupė][t]…[galas][t]; grįžta { W, zonos (kolonų linijos), tarpsniai }. */
export function tarpsniai({ G, gr, w, cr, t }) {
  const zonos = [], tr = []; let x = 0; const z = () => { zonos.push([x, x + t]); x += t; }, b = (l, galas) => { tr.push({ x0: x, x1: x + l, galas }); x += l; };
  z(); b(cr, true); z(); for (let i = 0; i < G; i++) { b(gr * w, false); z(); } b(cr, true); z();
  const s = x / 2; return { W: x, zonos: zonos.map(([a, c]) => [a - s, c - s]), tarpsniai: tr.map((q) => ({ ...q, x0: q.x0 - s, x1: q.x1 - s })) };
}
/** Eilės ir juostos y kryptimi nuo y0. isor – papildomas gylis kraštinėms eilėms; tarpas – tarp modulių skilimas ir skilimas-1. */
export function eiles({ n, L, a, kr, y0 = 0, skilimas = -1, tarpas = 0, bePaskutines = false, platus = -1 }) {
  const e = [], j = []; let y = y0;
  for (let i = 0; i < n; i++) {
    if (i === skilimas) y += tarpas;
    const g0 = i === 0 || i === skilimas ? kr : L, g1 = i === n - 1 || i === skilimas - 1 || i === platus ? kr : L;
    e.push({ m: i, puse: 'a', y0: y, y1: y + g0, kr: 1, krastas: g0 !== L || i === 0 }); y += g0;
    j.push({ m: i, y0: y, y1: y + a }); y += a;
    if (!(bePaskutines && i === n - 1)) { e.push({ m: i, puse: 'v', y0: y, y1: y + g1, kr: -1, krastas: g1 !== L || i === n - 1 }); y += g1; }
  }
  return { eiles: e, juostos: j, y1: y };
}
/** Vietos vienoje eilėje nuo x0 iki x1, apeinant užimtus stačiakampius. */
export function pakuok(e, x0, x1, w, L, laisva, tik = 1e-4) {
  const v = []; let x = x0;
  while (x + w <= x1 + tik) {
    const r = e.kr > 0 ? R(x, e.y1 - L, x + w, e.y1) : R(x, e.y0, x + w, e.y0 + L), k = laisva(r);
    if (k === true) { v.push({ x: x + w / 2, y: (r.y0 + r.y1) / 2, w, L, kr: e.kr, tipas: 'iprasta' }); x += w; } else x = typeof k === 'number' && k > x + 1e-3 ? k : x + 0.1;
  }
  return v;
}
/** Vietos stačiakampis plane. */
export const vietosR = (v) => R(v.x - v.w / 2, v.y - v.L / 2, v.x + v.w / 2, v.y + v.L / 2);
/** Taškas juostoje prieš vietą. */
export const priesVieta = (v, d = 1.4) => [v.x, v.y + v.kr * (v.L / 2 + d)];

/**
 * Automobiliu pasiekiamas plotas viename lygyje. Laisva = kontūre, ne kliūtyje; viskas susiaurinta puse automobilio pločio.
 * Grąžina funkciją (x,y) → ar pasiekta, ir pasiektų langelių skaičių.
 */
export function pasiekiama({ kontura, kliutys, pradzios, zingsnis = 0.5, pusplotis = 1.0, atviri = [] }) {
  const xs = kontura.map((p) => p[0]), ys = kontura.map((p) => p[1]), X0 = Math.min(...xs), Y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - X0) / zingsnis), ny = Math.ceil((Math.max(...ys) - Y0) / zingsnis), uz = new Uint8Array(nx * ny).fill(1);
  // kontūro vidus eilutėmis, tada – atstumas iki kraštų
  for (let j = 0; j < ny; j++) { const y = Y0 + (j + 0.5) * zingsnis, k = []; for (let i = 0; i < kontura.length; i++) { const a = kontura[i], b = kontura[(i + 1) % kontura.length]; if ((a[1] > y) !== (b[1] > y)) k.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } k.sort((a, b) => a - b); for (let i = 0; i + 1 < k.length; i += 2) for (let c = Math.max(0, Math.ceil((k[i] - X0) / zingsnis - 0.5)); c < nx && X0 + (c + 0.5) * zingsnis < k[i + 1]; c++) uz[j * nx + c] = 0; }
  const uzdek = (r, p) => { const a = Math.max(0, Math.ceil((r.x0 - p - X0) / zingsnis - 0.5)), b = Math.min(nx - 1, Math.floor((r.x1 + p - X0) / zingsnis - 0.5)), c = Math.max(0, Math.ceil((r.y0 - p - Y0) / zingsnis - 0.5)), d = Math.min(ny - 1, Math.floor((r.y1 + p - Y0) / zingsnis - 0.5)); for (let j = c; j <= d; j++) uz.fill(1, j * nx + a, j * nx + b + 1); };
  const arAtvira = (x, y) => atviri.some((r) => x >= r.x0 - 0.01 && x <= r.x1 + 0.01 && y >= r.y0 - 0.01 && y <= r.y1 + 0.01);
  for (let i = 0; i < kontura.length; i++) { const a = kontura[i], b = kontura[(i + 1) % kontura.length]; if (arAtvira((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.abs(a[0] - b[0]) < 1e-6 || Math.abs(a[1] - b[1]) < 1e-6 ? 1 : Math.ceil(l / 0.5); for (let q = 0; q < n; q++) uzdek(R(a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n, a[0] + (b[0] - a[0]) * (q + 1) / n, a[1] + (b[1] - a[1]) * (q + 1) / n), pusplotis - 0.02); }
  for (const r of kliutys) uzdek(r, pusplotis - 0.02);
  const ok = new Uint8Array(nx * ny), eil = [], c = (x, y) => { const i = Math.floor((x - X0) / zingsnis), j = Math.floor((y - Y0) / zingsnis); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const arti = (x, y, fn) => { const i = Math.floor((x - X0) / zingsnis), j = Math.floor((y - Y0) / zingsnis); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && j + b >= 0 && i + a < nx && j + b < ny && fn((j + b) * nx + i + a)) return true; return false; };
  for (const [x, y] of pradzios) arti(x, y, (q) => { if (!uz[q] && !ok[q]) { ok[q] = 1; eil.push(q); } return false; });
  let m = 0; while (eil.length) { const q = eil.pop(), x = q % nx; m++; if (x > 0 && !uz[q - 1] && !ok[q - 1]) { ok[q - 1] = 1; eil.push(q - 1); } if (x < nx - 1 && !uz[q + 1] && !ok[q + 1]) { ok[q + 1] = 1; eil.push(q + 1); } if (q >= nx && !uz[q - nx] && !ok[q - nx]) { ok[q - nx] = 1; eil.push(q - nx); } if (q + nx < nx * ny && !uz[q + nx] && !ok[q + nx]) { ok[q + nx] = 1; eil.push(q + nx); } }
  void c; return { ar: (x, y) => arti(x, y, (q) => ok[q] === 1), langeliu: m };
}
/** Kontūras su skylėmis → vientisas daugiakampis (skylės prijungiamos 1 cm plyšiu link +x). Zonoms, kurios skylių neturi. */
export function suSkylemis(kontura, skyles) {
  const pl = (k) => k.reduce((s, p, i) => { const q = k[(i + 1) % k.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  let K = pl(kontura) < 0 ? [...kontura].reverse() : kontura.slice();
  const e = 0.01;
  for (const s of skyles.map((h) => (pl(h) > 0 ? [...h].reverse() : h.slice())).sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])))) {
    // dešinioji skylės briauna: taškas ant jos ir spindulys į dešinę
    let i0 = -1, g = -Infinity; s.forEach((p, i) => { const q = s[(i + 1) % s.length], m = (p[0] + q[0]) / 2; if (Math.abs(p[1] - q[1]) > 3 * e && m > g) { g = m; i0 = i; } }); if (i0 < 0) continue;
    const a = s[i0], b = s[(i0 + 1) % s.length], yv = Math.max(a[1], b[1]), ya = Math.min(a[1], b[1]); let geras = null;
    for (const f of [0.5, 0.37, 0.63, 0.21, 0.79]) {
      const y0 = ya + (yv - ya) * f, xe = (y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); let gx = Infinity, gi = -1;
      for (let i = 0; i < K.length; i++) { const p = K[i], q = K[(i + 1) % K.length]; if ((p[1] > y0) !== (q[1] > y0)) { const x = p[0] + (q[0] - p[0]) * (y0 - p[1]) / (q[1] - p[1]); if (x > xe(y0) - 1e-6 && x < gx) { gx = x; gi = i; } } }
      if (gi < 0) continue; const p = K[gi], q = K[(gi + 1) % K.length], lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]);
      if (y0 - e < lo + 1e-4 || y0 + e > hi - 1e-4) continue; geras = { y0, gi, xk: (y) => p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]), xe, aukstyn: q[1] > p[1] }; break;
    }
    if (!geras) continue; const { y0, gi, xk, xe, aukstyn } = geras, d = e / 2, y1 = aukstyn ? y0 - d : y0 + d, y2 = aukstyn ? y0 + d : y0 - d;
    // skylė apeinama prieš kontūro kryptį: nuo b… iki a
    const ap = []; for (let i = 1; i <= s.length; i++) ap.push(s[(i0 + i) % s.length]);
    const pirma = Math.abs(b[1] - y1) < Math.abs(a[1] - y1) ? ap : [...ap].reverse();
    K = [...K.slice(0, gi + 1), [xk(y1), y1], [xe(y1), y1], ...pirma, [xe(y2), y2], [xk(y2), y2], ...K.slice(gi + 1)];
  }
  return K;
}
