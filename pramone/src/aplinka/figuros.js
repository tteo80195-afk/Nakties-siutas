// Mastelio figūros: žmonės ir gatvės automobiliai – savos procedūrinės geometrijos su viršūnių spalvomis.
import { Rinkinys, kugis, rnd } from './augalai.js';

const hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
function elipse(R, c, r, sp, n = 7, m = 5) {
  const t = (i, j) => { const a = i / n * 6.2832, b = j / m * 3.1416, o = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return [o.map((x, k) => c[k] + x * r[k]), o]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [a, na] = t(i, j), [b, nb] = t(i + 1, j), [d, nd] = t(i, j + 1), [e, ne] = t(i + 1, j + 1); if (j) R.tri(a, b, d, na, nb, nd, sp); if (j < m - 1) R.tri(b, e, d, nb, ne, nd, sp); }
}
const ODA = ['#e3b99b', '#c98f6b', '#8b5a3c', '#f0cdb4', '#5e3d2b'], VIRSUS = ['#2f3e55', '#d9d6cf', '#7c2f34', '#46604f', '#b9a27c', '#23262b', '#6f8fa8', '#c7774d'], APACIA = ['#22262e', '#4b5668', '#6b6257', '#2f3742'], PLAUKAI = ['#2a1d16', '#5a3b22', '#a98352', '#1a1614', '#8d8a86'];

/** Žmogus, 1,75 m, eina x+ kryptimi. poza: 'eina' | 'stovi' | 'sedi'; leng – telefonui: ta pati figūra ir poza, mažiau briaunų. */
export function zmogausGeometrija(THREE, seed = 0, poza = 'eina', leng = false) {
  const elp = (R, c, r, sp, n = 7, m = 5) => (leng ? elipse(R, c, r, sp, Math.max(4, Math.round(n * 0.75)), Math.max(3, Math.round(m * 0.75))) : elipse(R, c, r, sp, n, m)), kug = (R, a, b, r0, r1, n, sp) => kugis(R, a, b, r0, r1, leng ? Math.max(4, n - 2) : n, sp);
  const f = rnd(seed * 71 + 5), R = new Rinkinys(), im = (l) => hex(l[Math.floor(f() * l.length)]), oda = im(ODA), v = im(VIRSUS), a = im(APACIA), pl = im(PLAUKAI), bat = hex('#26221f'), palt = f() < 0.35, sijonas = f() < 0.25;
  const e = poza === 'eina' ? 1 : 0, sed = poza === 'sedi', y0 = sed ? -0.42 : 0, K = 0.9 + y0;
  for (const s of [-1, 1]) {
    const z = s * 0.085, zg = e * s * 0.24; let kel, pad;
    if (sed) { kel = [0.42, K - 0.04, z]; pad = [0.45, 0.07, z]; } else { kel = [0.03 * e + zg * 0.55 + 0.02, 0.5, z]; pad = [zg - (s < 0 ? 0.06 * e : 0), 0.08 + (s < 0 ? 0.05 * e : 0), z]; }
    kug(R, [0, K, z], kel, 0.088, 0.062, 6, a); kug(R, kel, pad, 0.062, 0.042, 6, sijonas && !sed ? oda : a); elp(R, kel, [0.064, 0.066, 0.064], sijonas && !sed ? oda : a, 6, 4); elp(R, [pad[0] + 0.055, pad[1] - 0.035, z], [0.13, 0.042, 0.045], bat, 6, 4);
    const pt = [0.01, 1.41 + y0, s * 0.19], al = [-e * s * 0.13 + (e ? 0 : 0.02), 1.13 + y0, s * 0.235], rk = [-e * s * 0.2 + 0.09 + (sed ? 0.15 : 0), (sed ? 0.98 : 0.89) + y0, s * 0.2];
    kug(R, pt, al, 0.056, 0.045, 5, v); kug(R, al, rk, 0.045, 0.034, 5, v); elp(R, al, [0.047, 0.047, 0.047], v, 5, 4); elp(R, pt, [0.062, 0.062, 0.062], v, 6, 4); elp(R, rk, [0.04, 0.05, 0.03], oda, 5, 3);
  }
  { const q = palt || sijonas ? 0.8 : 1; elp(R, [0, K + 0.05, 0], [0.125 * q, 0.13, 0.165 * q], palt ? v : a); } elp(R, [0.005, 1.23 + y0, 0], [0.122, 0.26, 0.185], v, 9, 6); elp(R, [0, 1.4 + y0, 0], [0.095, 0.09, 0.215], v);
  if (palt || sijonas) kug(R, [0, 1.06 + y0, 0], [0.01, sijonas ? 0.52 : 0.66, 0], 0.152, 0.215, 10, palt ? v : a);
  kug(R, [0, 1.42 + y0, 0], [0.015, 1.55 + y0, 0], 0.052, 0.048, 6, oda); elp(R, [0.025, 1.645 + y0, 0], [0.092, 0.118, 0.076], oda, 8, 6); elp(R, [-0.008, 1.68 + y0, 0], [0.1, 0.108, 0.088], pl, 8, 6);
  if (f() < 0.4) elp(R, [-0.15, 1.25 + y0, 0], [0.09, 0.19, 0.13], im(VIRSUS), 6, 4);
  return R.geometrija(THREE);
}

/** Lengvasis automobilis 4,5 × 1,82 × 1,5 m, važiuoja x+; kėbulas baltas – spalvą duoda egzemplioriaus spalva. */
export function gatvesAutoGeometrija(THREE, rusis = 'hecbekas') {
  const R = new Rinkinys(), bal = [1, 1, 1], st = [0.012, 0.016, 0.02], juo = [0.012, 0.012, 0.013], pilk = [0.32, 0.32, 0.33];
  const V = { hecbekas: { L: 4.3, st: [[-2.0, 0.92, 0.6], [-1.72, 1.32, 0.68], [-1.1, 1.46, 0.72], [0.15, 1.45, 0.72], [1.05, 0.93, 0.64]] }, sedanas: { L: 4.7, st: [[-1.65, 0.95, 0.6], [-0.95, 1.4, 0.68], [-0.4, 1.44, 0.7], [0.35, 1.42, 0.7], [1.25, 0.92, 0.62]] }, visureigis: { L: 4.6, st: [[-2.2, 1.05, 0.66], [-1.98, 1.58, 0.72], [-1.2, 1.68, 0.76], [0.3, 1.66, 0.76], [1.05, 1.06, 0.7]] }, furgonas: { L: 5.4, st: [[-2.68, 1.0, 0.82], [-2.62, 2.2, 0.86], [-1.2, 2.24, 0.88], [1.25, 2.18, 0.86], [2.05, 1.12, 0.78]] } }[rusis];
  const L = V.L / 2, ap = rusis === 'visureigis' || rusis === 'furgonas' ? 0.3 : 0.2, dz = V.st[0][1] - 0.04;
  // kėbulo pjūviai: [x, pusė pločio, apačia, viršus]
  const kb = [[-L, 0.72, ap + 0.18, dz - 0.14], [-L + 0.1, 0.84, ap + 0.05, dz - 0.03], [-L + 0.5, 0.9, ap, dz], [-0.4, 0.91, ap, dz], [1.0, 0.9, ap, dz - 0.01], [L - 0.55, 0.87, ap, dz - 0.1], [L - 0.14, 0.78, ap + 0.05, dz - 0.2], [L, 0.62, ap + 0.16, dz - 0.32]];
  const zied = ([x, w, a, b], r = 0.13) => { const o = []; for (const [sy, sz, u] of [[0, 1, 0], [1, 1, 0], [1, -1, 0], [0, -1, 0]]) for (const t of [0, 1]) { const Y = sy ? b : a, dy = sy ? -r : r; const k = (sy === 0 && sz === 1) || (sy === 1 && sz === -1) ? t : 1 - t; o.push(k ? [x, Y + dy, sz * w] : [x, Y, sz * (w - r)]); } return o; };
  const loft = (S, sp, gal = true) => { const Z = S.map((s) => zied(s, s[4] || 0.13)), n = Z[0].length; const cen = (z) => z.reduce((a, p) => a.map((v, i) => v + p[i] / n), [0, 0, 0]);
    const nor = (p, c) => { const q = [0.15 * Math.sign(p[0]) * (Math.abs(p[0]) > L - 0.3 ? 5 : 0), (p[1] - c[1]) * 1.6, p[2] - c[2]], l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
    for (let i = 1; i < Z.length; i++) { const c0 = cen(Z[i - 1]), c1 = cen(Z[i]); for (let j = 0; j < n; j++) { const a = Z[i - 1][j], b = Z[i - 1][(j + 1) % n], c = Z[i][j], e = Z[i][(j + 1) % n]; R.tri(a, b, c, nor(a, c0), nor(b, c0), nor(c, c1), sp); R.tri(b, e, c, nor(b, c0), nor(e, c1), nor(c, c1), sp); } }
    if (gal) for (const [z, s] of [[Z[0], -1], [Z.at(-1), 1]]) { const c = cen(z); for (let j = 0; j < n; j++) R.tri(c, s > 0 ? z[(j + 1) % n] : z[j], s > 0 ? z[j] : z[(j + 1) % n], [s, 0.1, 0], [s, 0.1, 0], [s, 0.1, 0], sp); } };
  loft(kb, bal);
  loft(V.st.map(([x, y, w]) => [x, w, dz - 0.05, y, 0.06]), st);                                            // stiklai
  const stg = V.st.slice(1, 4); loft(stg.map(([x, y, w], i) => [x + (i === 0 ? 0.05 : i === 2 ? -0.02 : 0), w + 0.004, y - 0.05, y + 0.022, 0.024]), bal);  // stogas
  if (rusis === 'furgonas') loft([[-2.66, 0.875, dz - 0.05, 2.2, 0.08], [0.9, 0.885, dz - 0.05, 2.22, 0.08]], bal);
  for (const s of [-1, 1]) for (const x of [-L + 0.82, L - 0.88]) { const r = ap > 0.25 ? 0.36 : 0.32; kugis(R, [x, r, s * 0.7], [x, r, s * 0.925], r, r, 16, juo); kugis(R, [x, r, s * 0.925], [x, r, s * 0.927], r, 0.0, 16, juo); kugis(R, [x, r, s * 0.926], [x, r, s * 0.936], r * 0.62, r * 0.05, 10, pilk); }
  for (const s of [-1, 1]) { elipse(R, [L - 0.13, dz - 0.31, s * 0.55], [0.1, 0.06, 0.17], [0.9, 0.92, 0.95], 8, 5); elipse(R, [-L + 0.06, dz - 0.2, s * 0.62], [0.07, 0.06, 0.15], [0.45, 0.02, 0.02], 8, 5); elipse(R, [V.st[4][0] - 0.25, dz + 0.06, s * 0.95], [0.06, 0.06, 0.09], bal, 6, 5); }
  return R.geometrija(THREE);
}
