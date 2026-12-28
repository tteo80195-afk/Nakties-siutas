// Augalų geometrijos: lapai – atskiri rombai su „pūstomis“ normalėmis, todėl laja atrodo minkšta, o ne kampuota.
export const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export class Rinkinys {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, na, nb, nc, sp, uv) {
    const uw = uv || [0, 0, 1, 0, 0.5, 1]; let sukta = false;
    // apsukimas pagal normalę – kad vienpusė medžiaga niekada nerodytų „vidaus“
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]];
    if ((u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2] < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; sukta = true; } this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); 
    // spalva koduojama uv (branduolys sujungdamas palieka tik position, normal, uv): x = raudona 0…255 + žalia 0…1, y = mėlyna
    if (sp) { const g = sp.map((x) => Math.pow(Math.min(1, Math.max(0, x)), 1 / 2.2)), x = Math.round(g[0] * 255) + 0.01 + 0.98 * g[1]; this.uv.push(x, g[2], x, g[2], x, g[2]); }
    else this.uv.push(uw[0], uw[1], ...(sukta ? [uw[4], uw[5], uw[2], uw[3]] : [uw[2], uw[3], uw[4], uw[5]])); }
  geometrija(THREE) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g;
  }
}
export const vien = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const krz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Vienas lapas-rombas: centras c, kryptis nuo lajos centro o, dydis r. */
function lapas(R, c, o, r, f) {
  const k = vien([f() - 0.5, f() - 0.5, f() - 0.5]), u = vien(krz(k, vien(o))), v = vien(krz(vien(o), u)), p = f() * 0.7 - 0.35;
  const w = vien([v[0] + o[0] * p, v[1] + o[1] * p, v[2] + o[2] * p]), n = vien([o[0] + k[0] * 0.5, o[1] + 0.25 + k[1] * 0.5, o[2] + k[2] * 0.5]);
  const a = c.map((x, i) => x + w[i] * r), b = c.map((x, i) => x - w[i] * r), e = c.map((x, i) => x + u[i] * r * 0.72), g = c.map((x, i) => x - u[i] * r * 0.72);
  R.tri(a, g, e, n, n, n, null, [2, 0, 2, 1, 3, 0]); R.tri(b, e, g, n, n, n, null, [3, 1, 3, 0, 2, 1]);
}

/** Žalios sienos kupstas vienetinėje dėžėje: x ±0,5, y 0…1, z ±0,5 (z+ – į lauką). */
export function kupstoGeometrija(THREE, seed = 7, n = 26) {
  const R = new Rinkinys(), f = rnd(seed);
  const dyd = Math.sqrt(26 / n); for (let i = 0; i < n; i++) { const a = f() * 6.283, q = Math.sqrt(f()) * 0.5, x = Math.cos(a) * q, y = Math.sin(a) * q, z = Math.sqrt(Math.max(0, 0.27 - q * q)) - 0.06; lapas(R, [x, y + 0.5, z * 0.9], vien([x * 1.1, y * 0.9 + 0.12, 0.42 + z]), (0.13 + 0.09 * f()) * dyd, f); }
  return R.geometrija(THREE);
}

export function kugis(R, a, b, ra, rb, n = 7, sp = undefined) {
  const d = vien([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = vien(krz(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), v = krz(d, u);
  const t = (c, r, i) => { const w = i / n * 6.2832, o = u.map((x, k) => x * Math.cos(w) + v[k] * Math.sin(w)); return [c.map((x, k) => x + o[k] * r), o]; };
  for (let i = 0; i < n; i++) { const [p, np] = t(a, ra, i), [q, nq] = t(a, ra, i + 1), [s, ns] = t(b, rb, i), [w, nw] = t(b, rb, i + 1); R.tri(p, s, q, np, ns, nq, sp); R.tri(q, s, w, nq, ns, nw, sp); }
}

/**
 * Medis vienetinio aukščio (y 0…1). rusis: 'liepa' (apvali), 'berzas' (pailga, reta), 'pusis' (skėtinė), 'kolona' (siaura), 'krumas'.
 * Grąžina { kamienas, laja } – dvi geometrijos dviem medžiagoms.
 */
export function medzioGeometrija(THREE, rusis = 'liepa', seed = 1, toli = false) {
  const maz = toli && Math.min(globalThis.innerWidth || 1e4, globalThis.innerHeight || 1e4) < 600, lk = toli ? 0.13 : 0.40, ld = maz ? 3.3 : toli ? 2.7 : 1.62; // telefone tolimam medžiui – kas antras tas pats lapas, kiek didesnis; kiekvienas rombas – šakelė su ~9 lapeliais (iškerpa šešėliuoklė); tolimiems – mažiau, bet didesnių
  const f = rnd(seed * 977 + rusis.length), K = new Rinkinys(), L = new Rinkinys();
  const P = { liepa: { y0: 0.26, y1: 0.98, r: 0.31, n: 24, lapu: 62, d: 0.028, kup: 0.13 }, berzas: { y0: 0.24, y1: 1, r: 0.2, n: 22, lapu: 48, d: 0.022, kup: 0.1 }, pusis: { y0: 0.5, y1: 1, r: 0.27, n: 18, lapu: 64, d: 0.024, kup: 0.115 }, kolona: { y0: 0.12, y1: 1, r: 0.12, n: 22, lapu: 48, d: 0.022, kup: 0.09 }, krumas: { y0: 0.15, y1: 0.85, r: 0.5, n: 14, lapu: 46, d: 0.075, kup: 0.28 } }[rusis] || {};
  const virs = P.y0 + (P.y1 - P.y0) * 0.62, lenk = [(f() - 0.5) * 0.05, (f() - 0.5) * 0.05];
  if (rusis !== 'krumas') { kugis(K, [0, 0, 0], [lenk[0], P.y0, lenk[1]], 0.021, 0.015, 9); kugis(K, [lenk[0], P.y0, lenk[1]], [lenk[0] * 1.5, virs, lenk[1] * 1.5], 0.015, 0.006); kugis(K, [0, 0, 0], [lenk[0] * 0.3, P.y0 * 0.3, lenk[1] * 0.3], 0.027, 0.0185, 9); }
  for (let i = 0; i < P.n; i++) {
    const t = (i + 0.5) / P.n, y = P.y0 + P.kup * 0.7 + (P.y1 - P.y0 - P.kup * 1.5) * t, a = i * 2.39996 + f() * 0.6;
    const forma = rusis === 'pusis' ? 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.1)) : Math.pow(Math.sin(Math.PI * (0.12 + 0.83 * t)), 0.75), q = P.r * forma * (0.35 + 0.65 * Math.sqrt(f())) * 0.82;
    const c = [Math.cos(a) * q + lenk[0] * 1.3, y, Math.sin(a) * q + lenk[1] * 1.3], kr = P.kup * (0.75 + 0.5 * f());
    if (rusis !== 'krumas' && !toli) kugis(K, [lenk[0], Math.max(P.y0 * 0.95, y - 0.16 - q * 0.4), lenk[1]], c, 0.006, 0.002, 3);
    for (let j = 0; j < P.lapu * lk; j++) { const o = vien([f() - 0.5, (f() - 0.42) * 0.9, f() - 0.5]), rr = kr * (0.55 + 0.5 * f()); const o2 = vien([o[0] * 0.75 + c[0] * 1.2, o[1] * 0.75 + (y - 0.62) * 0.6 + 0.18, o[2] * 0.75 + c[2] * 1.2]); lapas(maz && (i * 5 + j) % 2 ? new Rinkinys() : L, [c[0] + o[0] * rr, c[1] + o[1] * rr * 0.72, c[2] + o[2] * rr], o2, P.d * ld * (0.7 + 0.6 * f()), f); }
  }
  return { kamienas: K.p.length ? K.geometrija(THREE) : null, laja: L.geometrija(THREE) };
}

/** Žolynų kuokštas (y 0…1) – smilgoms ir terasų lysvėms. */
export function zolynoGeometrija(THREE, n = 38) {
  const R = new Rinkinys(), f = rnd(31);
  const st = 0.016 * Math.sqrt(38 / n); for (let i = 0; i < n; i++) { const a = f() * 6.283, r = f() * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.55 + 0.45 * f(), l = 0.15 + 0.35 * f(), w = st, px = -Math.sin(a) * w, pz = Math.cos(a) * w, n = vien([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]);
    const m = [x + Math.cos(a) * l * 0.35, h * 0.62, z + Math.sin(a) * l * 0.35], t = [x + Math.cos(a) * l, h, z + Math.sin(a) * l];
    R.tri([x - px, 0, z - pz], [x + px, 0, z + pz], [m[0] + px, m[1], m[2] + pz], n, n, n); R.tri([x - px, 0, z - pz], [m[0] + px, m[1], m[2] + pz], [m[0] - px, m[1], m[2] - pz], n, n, n); R.tri([m[0] - px, m[1], m[2] - pz], [m[0] + px, m[1], m[2] + pz], t, n, n, n); }
  return R.geometrija(THREE);
}
