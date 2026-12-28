// Planų formos ir jų poslinkiai į vidų. Taškų skaičius N per visus aukštus vienodas, todėl sukta oda, kolonos ir patalpos sutampa.
const TAU = Math.PI * 2, ap = (v) => Math.round(v * 1000) / 1000;
export const plotas = (k) => { let s = 0; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const FORMOS = [{ v: 'apvalus', pav: 'Apvalus' }, { v: 'elipse', pav: 'Elipsė' }, { v: 'keturkampis', pav: 'Keturkampis suapvalintas' }, { v: 'trikampis', pav: 'Trikampis suapvalintas' }, { v: 'trilapis', pav: 'Trilapis' }];

/** Tankus kontūras (dešimtys taškų kampe), pusašiai a, b. */
function tankus(rusis, a, b, r) {
  const o = [], n = 720;
  if (rusis === 'keturkampis') {
    r = Math.min(r, a * 0.9, b * 0.9); const c = [[a - r, b - r, 0], [-(a - r), b - r, 1], [-(a - r), -(b - r), 2], [a - r, -(b - r), 3]];
    // pradžia – dešinės kraštinės vidurys
    o.push([a, 0, 1, 0]); for (const [x, y, q] of c) for (let i = 0; i <= 40; i++) { const t = (q + i / 40) * TAU / 4; o.push([x + r * Math.cos(t), y + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } return o;
  }
  const k = rusis === 'trikampis' ? 0.1 : rusis === 'trilapis' ? 0.23 : 0, m = 1 / (1 + k);
  for (let i = 0; i < n; i++) { const t = i / n * TAU, R = m * (1 + k * Math.cos(3 * t)); o.push([a * R * Math.cos(t), (rusis === 'apvalus' ? a : b) * R * Math.sin(t)]); }
  return o.map((p, i) => { const u = o[(i + n - 1) % n], v = o[(i + 1) % n], dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy); return [p[0], p[1], dy / l, -dx / l]; });
}

/** Planas: P – taškai, n – normalės į lauką, ofs(i, D) – taškas, paslinktas į vidų per D. */
export function planas(rusis, a, b, N, r = 6) {
  const t = tankus(rusis, a, b, r), L = [0]; for (let i = 1; i <= t.length; i++) { const p = t[i - 1], q = t[i % t.length]; L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const viso = L.at(-1), P = [], n = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = i / N * viso; while (L[j + 1] < s) j++; const u = (s - L[j]) / (L[j + 1] - L[j] || 1), p = t[j], q = t[(j + 1) % t.length]; P.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); const m = [p[2] + (q[2] - p[2]) * u, p[3] + (q[3] - p[3]) * u], l = Math.hypot(...m); n.push([m[0] / l, m[1] / l]); }
  const ofs = (i, D) => { const k = ((i % N) + N) % N; let x = P[k][0] - n[k][0] * D, y = P[k][1] - n[k][1] * D; if (rusis === 'keturkampis' && D > 0) { x = Math.max(-(a - D), Math.min(a - D, x)); y = Math.max(-(b - D), Math.min(b - D, y)); } return [x, y]; };
  return { N, P, n, ofs, perimetras: viso, a, b, rusis };
}
/** Didžiausias apskritimas aplink centrą, telpantis plane. */
export const vidinisR = (pl, D = 0) => { let m = Infinity; for (let i = 0; i < pl.N; i++) { const p = pl.ofs(i, D), q = pl.ofs(i + 1, D), dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, -(p[0] * dx + p[1] * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p[0] + t * dx, p[1] + t * dy)); } return m; };

/** Pertvarkymas aukštui: pasukimas fi° ir poslinkis. */
export const perk = ([x, y], T) => { const f = (T.fi || 0) * Math.PI / 180, c = Math.cos(f), s = Math.sin(f); return [ap(x * c - y * s + (T.x || 0)), ap(x * s + y * c + (T.y || 0))]; };

/** Juosta palei ašį: taskas(i, d) – d m nuo ašies (+ – dešinė, − – kairė). uzdara – žiedas. */
export function juosta(rusis, { ilgis, plotis, lankas = 180, banga = 12 }, modulis) {
  let ax, uzdara = false, L;
  if (rusis === 'ziedas') { const R = Math.max(ilgis / 2 - plotis / 2, plotis); uzdara = true; L = TAU * R; ax = (t) => [R * Math.cos(t * TAU), R * Math.sin(t * TAU), Math.cos(t * TAU), Math.sin(t * TAU)]; }
  else if (rusis === 'lankas') { const fi = lankas * Math.PI / 180, R = Math.max(ilgis / 2 / Math.sin(Math.min(Math.PI, fi) / 2), plotis * 1.3); L = fi * R; const y0 = R * (1 + Math.cos(fi / 2)) / 2; ax = (t) => { const a = Math.PI / 2 - fi / 2 + t * fi; return [-R * Math.cos(a), R * Math.sin(a) - y0, -Math.cos(a), Math.sin(a)]; }; }
  else { // banga
    const T = 1.25, f = (x) => banga * Math.sin((x / ilgis) * TAU * T); const X = [0], S = [0]; const K = 400; for (let i = 1; i <= K; i++) { const x = i / K * ilgis; X.push(x); S.push(S[i - 1] + Math.hypot(ilgis / K, f(x - ilgis / 2) - f(X[i - 1] - ilgis / 2))); } L = S.at(-1);
    ax = (t) => { const s = Math.max(0, Math.min(1, t)) * L; let i = 1; while (i < K && S[i] < s) i++; const u = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), x = X[i - 1] + (X[i] - X[i - 1]) * u - ilgis / 2, dy = banga * Math.cos((x / ilgis) * TAU * T) * TAU * T / ilgis, l = Math.hypot(1, dy); return [x, f(x), dy / l, -1 / l]; }; }
  const n = Math.max(8, Math.round(L / modulis / 4) * 4), m = uzdara ? n : n + 1;
  const taskas = (i, d) => { const [x, y, nx, ny] = ax(uzdara ? (((i % n) + n) % n) / n : i / n); return [ap(x + nx * d), ap(y + ny * d)]; };
  const krastas = (d) => Array.from({ length: m }, (_, i) => taskas(i, d));
  return { n, m, uzdara, L, taskas, krastas, w: plotis / 2 };
}

/** Pašalina taškus, esančius vienoje tiesėje, kad tiesi siena būtų vienas kraštas. */
export function supaprastink(k, e = 0.004) { return k.filter((p, i) => { const a = k[(i + k.length - 1) % k.length], b = k[(i + 1) % k.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L > e; }); }
export const atkarpa = (o, c, k) => { // spindulio o→c kirtimas su kontūru (tolimiausias iki c)
  let g = null; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length], d = [c[0] - o[0], c[1] - o[1]], e = [b[0] - a[0], b[1] - a[1]], D = d[0] * e[1] - d[1] * e[0]; if (Math.abs(D) < 1e-9) continue; const t = ((a[0] - o[0]) * e[1] - (a[1] - o[1]) * e[0]) / D, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / D; if (t > 0 && t <= 1 && u >= 0 && u <= 1 && (!g || t < g.t)) g = { t, i, p: [o[0] + d[0] * t, o[1] + d[1] * t] }; } return g; };

/** Mažiausias išgaubto kampo spindulys – iki tiek planą galima stumti į vidų, kol jis nesusikerta. */
export const maziausiasR = (pl) => { if (pl.rusis === 'keturkampis') return Infinity; const t = planas(pl.rusis, pl.a, pl.b, 240); let m = Infinity; for (let i = 0; i < 240; i++) { const j = (i + 1) % 240, a = t.n[i], b = t.n[j], s = a[0] * b[1] - a[1] * b[0]; if (s > 1e-6) m = Math.min(m, Math.hypot(t.P[j][0] - t.P[i][0], t.P[j][1] - t.P[i][1]) / Math.asin(Math.min(1, s))); } return m; };
