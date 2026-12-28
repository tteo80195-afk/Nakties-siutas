// Modelio elementai → paprasti kūnai brėžiniams (prizmės, strypai, plokštumos) ir jų pjūviai. Be DOM ir three. Metrai.
import { matuok } from '../statybininkas/matas.js'; import { staciakampis, suk, ribos, viduje } from '../statybininkas/geom.js';
import { forma } from './formos.js';
const kes = new WeakMap();
export function kunai(m) {
  let r = kes.get(m); if (r) return r; r = []; kes.set(m, r);
  for (const e of m.elementai || []) {
    if (e.sluoksnis === 'aplinka') continue; const kart = e.kartoti || [[0, 0, 0]], pr = e.profilis ? matuok(e).pr : null, h = pr ? pr.h / 1000 : 0, b = pr ? pr.b / 1000 : 0, apv = pr && /apv|vamz|chs|^d$|^r$/i.test(pr.forma || pr.rusis || '');
    kart.forEach(([dx = 0, dy = 0, dz = 0, dk = 0], i) => {
      const K = (e.kampas || 0) + dk, su = (p, c) => { if (!K) return [p[0] + dx, p[1] + dy]; const q = suk([p[0] - c[0], p[1] - c[1]], K); return [c[0] + q[0] + dx, c[1] + q[1] + dy]; };
      if (e.kelias?.length > 1) { for (let j = 0; j + 1 < e.kelias.length; j++) { const A = e.kelias[j], B = e.kelias[j + 1], a = [A[0] + dx, A[1] + dy, (A[2] || 0) + dz], c = [B[0] + dx, B[1] + dy, (B[2] || 0) + dz];
        if (e.profilis) r.push({ e, i, t: 'S', a, b: c, h: h || 0.1, w: b || h || 0.1, apv, K }); else { const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, w = (e.dydis?.[0] || 0.2) / 2, nx = -(c[1] - a[1]) / L * w, ny = (c[0] - a[0]) / L * w; r.push({ e, i, t: 'J', p: [[a[0] + nx, a[1] + ny, a[2]], [c[0] + nx, c[1] + ny, c[2]], [c[0] - nx, c[1] - ny, c[2]], [a[0] - nx, a[1] - ny, a[2]]], st: e.dydis?.[1] || 0.2 }); } } return; }
      if (e.plokstuma?.length > 2) { r.push({ e, i, t: 'J', p: e.plokstuma.map((p) => [p[0] + dx, p[1] + dy, p[2] + dz]), st: e.storis || 0.1 }); return; }
      if (e.kontura?.length > 2) { const c = e.pos || e.kontura[0], z = (e.pos?.[2] || 0) + dz; r.push({ e, i, t: 'P', k: e.kontura.map((p) => su(p, c)), sk: (e.skyles || []).map((s) => s.map((p) => su(p, c))), z0: z, z1: z + (e.storis ?? e.dydis?.[2] ?? 0.2) }); return; }
      const fo = forma(e); if (fo) { for (const p of fo.p) r.push({ e, i, t: 'J', forma: true, oda: fo.oda, p: p.map(([x, y, z]) => [...su([e.pos[0] + x, e.pos[1] + y], e.pos), (e.pos[2] || 0) + dz + z]), st: fo.st }); return; }
      if (e.pos && e.dydis) { const z = (e.pos[2] || 0) + dz, [w, d, hh] = e.dydis; r.push({ e, i, t: 'P', k: pr && e.rusis === 'kolona' ? profKontura(e.pos[0] + dx, e.pos[1] + dy, h, b, K, apv) : staciakampis(e.pos[0] + dx, e.pos[1] + dy, w, d, K), sk: [], z0: z, z1: z + hh, kont: siena(e)?.map(([u, v]) => [...su([e.pos[0] + u, e.pos[1]], e.pos), z + v]) }); }
    });
  }
  return r;
}
/** Nestačiakampės sienos (arkos ar šlaito galas) kontūras jos plokštumoje: [išilgai, aukštyn]. */
const siena = (e) => { const k = e.meta?.vaizdui?.kontura; return Array.isArray(k) && k.length > 4 ? k : null; };
const profKontura = (x, y, h, b, K, apv) => (apv ? Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * Math.PI / 8) * h / 2, y + Math.sin(i * Math.PI / 8) * h / 2]) : staciakampis(x, y, h, b, K));
/** Horizontalus pjūvis: kontūras plane arba null. */
export function plane(q, z) {
  if (q.t === 'P') return q.z0 <= z && q.z1 > z ? q.k : null;
  if (q.t === 'S') { const lo = Math.min(q.a[2], q.b[2]), hi = Math.max(q.a[2], q.b[2]); if (!(lo <= z && hi > z) || hi - lo < 0.5) return null; const t = (z - q.a[2]) / (q.b[2] - q.a[2]); return profKontura(q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t, q.h, q.w, q.K, q.apv); }
  return null;
}
/** Kontūro ir tiesės (viena koordinatė pastovi) sankirtos: [[u0,u1]…]; ax – brėžinio horizontali ašis (0 – x, 1 – y). */
export function kerta(k, ax, c) { const o = 1 - ax, u = []; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; if ((a[o] > c) !== (b[o] > c)) u.push(a[ax] + (b[ax] - a[ax]) * (c - a[o]) / (b[o] - a[o])); } u.sort((x, y) => x - y); const r = []; for (let i = 0; i + 1 < u.length; i += 2) if (u[i + 1] - u[i] > 1e-4) r.push([u[i], u[i + 1]]); return r; }
export function atimk(iv, skyles) { let r = iv; for (const [s0, s1] of skyles) r = r.flatMap(([a, b]) => (s1 <= a || s0 >= b ? [[a, b]] : [[a, Math.max(a, s0)], [Math.min(b, s1), b]].filter((q) => q[1] - q[0] > 1e-4))); return r; }
/** Plokštumos ir horizontalaus lygio sankirta: atkarpa arba null. */
export function atkarpaZ(q, z) { const t = []; for (let i = 0; i < q.p.length; i++) { const a = q.p[i], b = q.p[(i + 1) % q.p.length]; if ((a[2] > z) !== (b[2] > z)) { const s = (z - a[2]) / (b[2] - a[2]); t.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); } } return t.length > 1 ? [t[0], t[1]] : null; }
/** Vertikalus pjūvis: daugiakampiai [u, z]. */
export function pjuvyje(q, ax, c) {
  const o = 1 - ax;
  if (q.t === 'P') { let iv = kerta(q.k, ax, c); if (!iv.length) return []; if (q.sk.length) iv = atimk(iv, q.sk.flatMap((s) => kerta(s, ax, c))); let z1 = q.z1; if (q.kont) { const z = []; q.kont.forEach((a, i) => { const b = q.kont[(i + 1) % q.kont.length]; if ((a[o] > c) !== (b[o] > c)) z.push(a[2] + (b[2] - a[2]) * (c - a[o]) / (b[o] - a[o])); }); if (z.length) z1 = Math.max(...z); } return iv.map(([a, b]) => [[a, q.z0], [b, q.z0], [b, z1], [a, z1]]); }
  if (q.t === 'S') { const { a, b } = q, da = a[o] - c, db = b[o] - c, vert = Math.abs(b[2] - a[2]) > Math.hypot(b[0] - a[0], b[1] - a[1]) * 3;
    if (Math.abs(da) < q.w / 2 && Math.abs(db) < q.w / 2) return [strypas(a, b, q.h, ax)]; if (vert) { return Math.min(Math.abs(da), Math.abs(db)) < q.w / 2 ? [strypas(a, b, q.h, ax)] : []; }
    if ((da > 0) !== (db > 0)) { const t = da / (da - db), u = a[ax] + (b[ax] - a[ax]) * t, z = a[2] + (b[2] - a[2]) * t; return [[[u - q.w / 2, z - q.h / 2], [u + q.w / 2, z - q.h / 2], [u + q.w / 2, z + q.h / 2], [u - q.w / 2, z + q.h / 2]]]; } return []; }
  const t = []; for (let i = 0; i < q.p.length; i++) { const a = q.p[i], b = q.p[(i + 1) % q.p.length]; if ((a[o] > c) !== (b[o] > c)) { const s = (c - a[o]) / (b[o] - a[o]); t.push([a[ax] + (b[ax] - a[ax]) * s, a[2] + (b[2] - a[2]) * s]); } } const r = []; for (let i = 0; i + 1 < t.length; i += 2) r.push([t[i], t[i + 1], [t[i + 1][0], t[i + 1][1] - q.st], [t[i][0], t[i][1] - q.st]]); return r;
}
export function strypas(a, b, h, ax) { const u0 = a[ax], u1 = b[ax], dz = b[2] - a[2], L = Math.hypot(u1 - u0, dz); if (L < 1e-6) return [[u0 - h / 2, a[2] - h / 2], [u0 + h / 2, a[2] - h / 2], [u0 + h / 2, a[2] + h / 2], [u0 - h / 2, a[2] + h / 2]]; const nx = -dz / L * h / 2, nz = (u1 - u0) / L * h / 2; return [[u0 + nx, a[2] + nz], [u1 + nx, b[2] + nz], [u1 - nx, b[2] - nz], [u0 - nx, a[2] - nz]]; }
/** Projekcija į fasado plokštumą: ax – horizontali ašis. */
export function projekcija(q, ax) {
  if (q.t === 'J' && q.st > 0.05) { const t = q.p.map((p) => [p[ax], p[2]]); let A = 0; t.forEach((a, i) => { const b = t[(i + 1) % t.length]; A += a[0] * b[1] - b[0] * a[1]; }); const a = t.reduce((x, y) => (y[0] < x[0] ? y : x)), b = t.reduce((x, y) => (y[0] > x[0] ? y : x)), l = b[0] - a[0]; if (l > 0.3 && Math.abs(A) < l * 0.02) return [a, b, [b[0], b[1] - q.st], [a[0], a[1] - q.st]]; } // plokštuma iš šono – matomas jos storis
  if (q.kont) { const u = q.kont.map((p) => p[ax]); if (Math.max(...u) - Math.min(...u) > 1) return q.kont.map((p) => [p[ax], p[2]]); } if (q.t === 'P') { let a = 1e9, b = -1e9; for (const p of q.k) { a = Math.min(a, p[ax]); b = Math.max(b, p[ax]); } return [[a, q.z0], [b, q.z0], [b, q.z1], [a, q.z1]]; } if (q.t === 'S') return strypas(q.a, q.b, q.h, ax); return q.p.map((p) => [p[ax], p[2]]); }
export function gylis(q, o) { if (q.t === 'P') { let a = 1e9, b = -1e9; for (const p of q.k) { a = Math.min(a, p[o]); b = Math.max(b, p[o]); } return [a, b]; } const L = q.t === 'S' ? [q.a[o], q.b[o]] : q.p.map((p) => p[o]); return [Math.min(...L), Math.max(...L)]; }
export { ribos, viduje };
/** Lubos patalpos spalvai pjūvyje: laiptuota viršaus linija po žemiausia plokšte ar stogu. sl – pjūvio daugiakampiai [[u, z]…] su z virš grindų. */
export function poLubomis(s, t, z0, z1, sl) {
  const A = sl.map((p) => ({ p, a: Math.min(...p.map((q) => q[0])), b: Math.max(...p.map((q) => q[0])) })).filter((q) => q.b > s && q.a < t); if (!A.length) return [[s, z0], [t, z0], [t, z1], [s, z1]];
  const n = Math.min(160, Math.max(12, Math.ceil((t - s) / 0.25))), v = []; for (let i = 0; i <= n; i++) { const u = s + ((t - s) * Math.min(n - 0.01, Math.max(0.01, i))) / n; let zz = z1; for (const { p, a, b } of A) { if (u < a || u > b) continue; let lo = 1e9; for (let j = 0; j < p.length; j++) { const c = p[j], d = p[(j + 1) % p.length]; if ((c[0] <= u) !== (d[0] <= u)) lo = Math.min(lo, c[1] + ((d[1] - c[1]) * (u - c[0])) / (d[0] - c[0])); } if (lo > z0 + 1.8 || p.stogas) zz = Math.min(zz, Math.max(z0, lo)); } v.push([u, zz]); }
  return [[s, z0], [t, z0], ...v.reverse()];
}
