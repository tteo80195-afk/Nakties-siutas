// Plokščia geometrija statybininko skaičiavimams (be DOM ir three). Vienetai – metrai.
export const plotasZ = (k) => { let s = 0; for (let i = 0, n = k.length; i < n; i++) { const a = k[i], b = k[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const plotas = (k) => (k && k.length > 2 ? Math.abs(plotasZ(k)) : 0);
export const perimetras = (k) => { let s = 0; for (let i = 0, n = k?.length || 0; i < n; i++) { const a = k[i], b = k[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; };
export const plotasSuSkylem = (k, skyles) => Math.max(0, plotas(k) - (skyles || []).reduce((s, h) => s + plotas(h), 0));
export const ribos = (tt) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const t of tt || []) { if (t[0] < a) a = t[0]; if (t[1] < b) b = t[1]; if (t[0] > c) c = t[0]; if (t[1] > d) d = t[1]; } return { x0: a, y0: b, x1: c, y1: d, dx: c - a, dy: d - b }; };
export const centras = (k) => { const A = plotasZ(k); if (Math.abs(A) < 1e-9) { const r = ribos(k); return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]; } let x = 0, y = 0; for (let i = 0, n = k.length; i < n; i++) { const a = k[i], b = k[(i + 1) % n], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / (6 * A), y / (6 * A)]; };
export const viduje = (t, k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) { const a = k[i], b = k[j]; if ((a[1] > t[1]) !== (b[1] > t[1]) && t[0] < ((b[0] - a[0]) * (t[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
export const ilgis = (kel) => { let s = 0; for (let i = 1; i < (kel?.length || 0); i++) { const a = kel[i - 1], b = kel[i]; s += Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)); } return s; };
export const suk = ([x, y], laips) => { const r = (laips || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
/** Gretasienio pagrindas plane: 4 kampai. */
export const staciakampis = (cx, cy, dx, dy, kampas = 0) => [[-dx / 2, -dy / 2], [dx / 2, -dy / 2], [dx / 2, dy / 2], [-dx / 2, dy / 2]].map((p) => { const q = suk(p, kampas); return [cx + q[0], cy + q[1]]; });
/** Atstumas nuo taško iki atkarpos plane. */
export const ikiAtkarpos = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy; const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2)) : 0; return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
/** Kiek didžiausio tarpo tarp atramų apytiksliai (tinklelio žingsnis pagal ašis). */
export const zingsniai = (asys) => { const s = [...(asys || [])].sort((a, b) => a - b); const r = []; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > 0.05) r.push(s[i] - s[i - 1]); return r; };
