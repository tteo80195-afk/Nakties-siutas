// Futuristinio tipo 3D modeliai: lenkta oda, tinklinis kupolas, stiklo liftai, augalų lysvės, registratūra, ekranai.
import { kupstoGeometrija, zolynoGeometrija, rnd } from '../../aplinka/augalai.js';

export default (B) => {
  const T = B.THREE, kes = {}, imk = (k, f) => (kes[k] ||= f());
  const DEZ = imk('d', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), virsun = (s) => imk('kv' + s, () => kupstoGeometrija(T, s).rotateX(-Math.PI / 2)), kupst = (s) => imk('kk' + s, () => kupstoGeometrija(T, s)), zolyn = () => imk('zo', () => zolynoGeometrija(T));
  const dez = (g, M, medz, x, y, z, dx, dy, dz, ry = 0) => { const m = new T.Mesh(DEZ, M(medz)); m.position.set(x, y, z); m.scale.set(dx, dy, dz); m.rotation.y = ry; g.add(m); return m; };
  const tin = (g, M, medz, geom, x, y, z, s, ry = 0, rx = 0) => { const m = new T.Mesh(geom, M(medz)); m.position.set(x, y, z); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.rotation.set(rx, ry, 0); g.add(m); return m; };

  /** Trikampių kaupiklis pagal medžiagą. */
  class Tinklas {
    constructor() { this.b = new Map(); this.nr = 1; }
    k(m) { if (!this.b.has(m)) this.b.set(m, { p: [], n: [], u: [] }); return this.b.get(m); }
    /** Keturkampis a b c d (apačia kairė, apačia dešinė, viršus dešinė, viršus kairė); normalė verčiama į `i` pusę. */
    q(medz, a, b, c, d, i, lang = 0) {
      const o = this.k(medz), u = [b[0] - a[0] + c[0] - d[0], b[1] - a[1] + c[1] - d[1], b[2] - a[2] + c[2] - d[2]], v = [d[0] - a[0] + c[0] - b[0], d[1] - a[1] + c[1] - b[1], d[2] - a[2] + c[2] - b[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
      const ats = n[0] * i[0] + n[1] * i[1] + n[2] * i[2] < 0; if (ats) n = n.map((x) => -x); const V = [a, b, c, d], U = [[0.01, 0], [0.99, 0], [0.99, 1], [0.01, 1]], b0 = lang ? 4 * this.nr++ + (lang - 1) * 2 : 0;
      for (const j of ats ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { o.p.push(...V[j]); o.n.push(...n); o.u.push(b0 + U[j][0], U[j][1]); }
    }
    grupe(M) { const g = new T.Group(); for (const [medz, o] of this.b) { const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); e.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.add(new T.Mesh(e, M(medz))); } return g; }
  }

  B.registruokModeli('ateitis-oda', (el, M) => {
    const d = el.meta.vaizdui, S = new Tinklas(), Z = [...d.z], KK = [...d.k], n = Z.length - 1, N = KK[0].length, sg = d.vidus ? -1 : 1, up = [0, 1, 0], zem = [0, -1, 0];
    if (d.karuna) { Z.push(Z[n] + d.karuna); KK.push(KK[n]); }
    const zen = KK.map((k) => { let s = 0; for (let i = 0; i < N; i++) { const a = k[i], b = k[(i + 1) % N]; s += a[0] * b[1] - b[0] * a[1]; } return Math.sign(s) * sg; });
    const kn = KK.map((k, q) => k.map((a, i) => { const b = k[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * zen[q], -(b[0] - a[0]) / l * zen[q]]; }));
    const vn = kn.map((k) => k.map((a, i) => { const b = k[(i + N - 1) % N], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, c = Math.max(0.6, l / 2); return [x / l / c, y / l / c]; }));
    /** Taškas skydelyje: aukštas k, kraštas i, u – palei kraštą, v – aukštyn, o – į lauką. */
    const P = (k, i, u, v, o = 0) => { const j = (i + 1) % N, f = (q, e) => [KK[q][e][0] + vn[q][e][0] * o, KK[q][e][1] + vn[q][e][1] * o], a = f(k, i), b = f(k, j), c = f(k + 1, j), e = f(k + 1, i), L = (x, y, t) => x + (y - x) * t; return [L(L(a[0], b[0], u), L(e[0], c[0], u), v), L(Z[k], Z[k + 1], v), L(L(a[1], b[1], u), L(e[1], c[1], u), v)]; };
    const isor = (k, i) => [kn[k][i][0], 0, kn[k][i][1]], vidun = (k, i) => [-kn[k][i][0], 0, -kn[k][i][1]];
    const plok = (medz, k, i, u0, u1, v0, v1, o, lang = 0) => S.q(medz, P(k, i, u0, v0, o), P(k, i, u1, v0, o), P(k, i, u1, v1, o), P(k, i, u0, v1, o), lang === 2 ? vidun(k, i) : isor(k, i), lang);
    const lentyna = (medz, k, i, v, o0, o1, kr) => S.q(medz, P(k, i, 0, v, o0), P(k, i, 1, v, o0), P(k, i, 1, v, o1), P(k, i, 0, v, o1), kr);
    const stiklas = (medz, k, i, v0, v1, o = 0, u0 = 0.004, u1 = 0.996) => { plok(medz, k, i, u0, u1, v0, v1, o, 1); plok(medz, k, i, u0, u1, v0, v1, o - 0.03, 2); };
    /** Stačias strypas palei skydelio kairį kraštą: priekis, šonai ir vidinė pusė. */
    const strypas = (medz, k, i, v0, v1, pl, o0, o1) => { const a = KK[k][i], b = KK[k][(i + 1) % N], w = pl / 2 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), l = [kn[k][i][1] * zen[k], 0, -kn[k][i][0] * zen[k]]; S.q(medz, P(k, i, -w, v0, o1), P(k, i, w, v0, o1), P(k, i, w, v1, o1), P(k, i, -w, v1, o1), isor(k, i)); S.q(medz, P(k, i, -w, v0, o0), P(k, i, w, v0, o0), P(k, i, w, v1, o0), P(k, i, -w, v1, o0), vidun(k, i)); for (const s of [-1, 1]) S.q(medz, P(k, i, s * w, v0, o0), P(k, i, s * w, v0, o1), P(k, i, s * w, v1, o1), P(k, i, s * w, v1, o0), [-l[0] * s, 0, -l[2] * s]); };
    const ang = new Map(); for (const [k, i0, i1, r] of d.ang) for (let i = i0; i < i1; i++) ang.set(k * 1000 + ((i % N) + N) % N, [r, i - i0, i1 - i0]);
    const ket = Math.max(4, Math.round(N / 4)), R = d.rusis, em = { juostos: 'kompozitas-baltas', stiklas: 'stiklas-emalis-tamsus', briaunos: 'stiklas-emalis-baltas', vientisa: 'stiklas-emalis-tamsus' }[R];
    for (let k = 0; k < n; k++) { const h = Z[k + 1] - Z[k], vb = 1 - 0.75 / h, va = 0.28 / h;
      for (let i = 0; i < N; i++) {
        const an = ang.get(k * 1000 + i); if (an?.[0] === 'tiltas') continue;
        const sod = an?.[0] === 'sodas', iej = an?.[0] === 'iejimas', st = k === 0 && !d.vidus ? 'stiklas-skaidrus' : d.stiklas, apac = R === 'juostos' ? va : 0.02 / h;
        // juosta ties perdanga
        if (R === 'juostos') { const g = 0.45; plok(em, k, i, 0, 1, vb, 1, g); lentyna(em, k, i, vb, -0.05, g, zem); if (!iej) { plok(em, k, i, 0, 1, 0, apac, g); lentyna(em, k, i, apac, -0.05, g, up); plok('balta', k, i, 0, 1, 0, apac, -0.05, 2); } if (d.sviesa) { plok(d.sviesa, k, i, 0, 1, vb - 0.045 / h, vb, g - 0.05); lentyna(d.sviesa, k, i, vb - 0.045 / h, g - 0.13, g - 0.05, zem); } } else { plok(em, k, i, 0.004, 0.996, vb, 1, 0.0); }
        plok('balta', k, i, 0, 1, vb, 1, -0.06, 2);
        if (sod) { // dangaus sodas: turėklas prie krašto, stiklo siena 3,6 m gilyn
          plok('stiklas-skaidrus', k, i, 0.01, 0.99, apac, 1.15 / h, -0.1); stiklas(d.stiklas, k, i, 0, vb, -3.6); if (i % 2 === 0) strypas('aliuminis-baltas', k, i, 0, vb, 0.08, -3.68, -3.52); lentyna('balta', k, i, vb + 0.01, -3.7, 0, zem);
          if (an[1] === 0 || an[1] === an[2] - 1) { const u = an[1] ? 1 : 0; S.q('stiklas-matinis', P(k, i, u, 0, -3.6), P(k, i, u, 0, -0.1), P(k, i, u, vb, -0.1), P(k, i, u, vb, -3.6), [kn[k][i][1] * (u ? -1 : 1), 0, -kn[k][i][0] * (u ? -1 : 1)]); } continue; }
        const durys = iej && Math.abs(an[1] - (an[2] - 1) / 2) < 1.6; stiklas(st, k, i, durys ? 2.85 / h : apac, vb - 0.02 / h);
        if (R === 'juostos') strypas('aliuminis-juodas', k, i, durys ? 2.85 / h : apac, vb, 0.045, -0.02, 0.035);
        else if (R === 'stiklas') { strypas('aliuminis-tamsus', k, i, 0, 1, 0.06, -0.05, 0.16); plok('aliuminis-tamsus', k, i, 0, 1, vb - 0.025 / h, vb + 0.025 / h, 0.05); if (d.sviesa && k % 6 === 5) plok(d.sviesa, k, i, 0.03, 0.97, 1 - 0.07 / h, 1 - 0.01 / h, 0.08); } else if (R === 'briaunos') { const g = 0.32 + 0.3 * (0.5 + 0.5 * Math.sin(i / N * Math.PI * 12 + k * 0.32)); strypas('aliuminis-baltas', k, i, 0, 1, 0.09, -0.05, g); if (d.sviesa && i % 8 === 0) plok(d.sviesa, k, i, -0.02, 0.02, 0, 1, g + 0.03); } else { plok('guma', k, i, 0, 1, 0, 1, -0.045); if (d.sviesa && i % ket === 0) strypas(d.sviesa, k, i, 0, 1, 0.09, 0, 0.09); }
      } }
    if (d.karuna) for (let i = 0; i < N; i++) { const k = n; if (d.karuna < 2) { const g = R === 'juostos' ? 0.45 : 0.0, m = em; plok(m, k, i, 0, 1, 0, 1, g); plok(m === 'kompozitas-baltas' ? m : 'aliuminis-baltas', k, i, 0, 1, 0, 1, g - 0.3, 2); lentyna(m === 'kompozitas-baltas' ? m : 'aliuminis-baltas', k, i, 1, g - 0.3, g, up); } else { plok('stiklas-skaidrus', k, i, 0.004, 0.996, 0.02, 0.97, 0.0); strypas(R === 'stiklas' ? 'aliuminis-tamsus' : 'aliuminis-baltas', k, i, 0, 1, 0.08, -0.1, 0.12); for (const v of [0, 0.965]) { plok('aliuminis-baltas', k, i, 0, 1, v, v + 0.035, 0.06); plok('aliuminis-baltas', k, i, 0, 1, v, v + 0.035, -0.06, 2); } lentyna('aliuminis-baltas', k, i, 1, -0.06, 0.06, up); if (d.sviesa) plok(d.sviesa, k, i, 0, 1, 0.94, 0.955, 0.08); } }
    return S.grupe(M);
  });

  B.registruokModeli('ateitis-kupolas', (el, M) => {
    const { R, H, eil, m } = el.meta.vaizdui, S = new Tinklas(), mz = (r, i) => { const f = r / eil * Math.PI / 2 * 0.94, q = R * Math.cos(f), u = (i + (r % 2) / 2) / m * Math.PI * 2; return [q * Math.cos(u), H * Math.sin(f), q * Math.sin(u)]; }, tri = (a, b, c) => S.q('stiklas-skaidrus', a, b, c, c, [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]]);
    for (let r = 0; r < eil; r++) for (let i = 0; i < m; i++) { const s = r % 2; tri(mz(r, i), mz(r, i + 1), mz(r + 1, s ? i + 1 : i)); tri(mz(r + 1, i), mz(r + 1, i + 1), mz(r, s ? i : i + 1)); }
    for (let i = 0; i < m; i++) tri(mz(eil, i), mz(eil, i + 1), [0, H * 0.997, 0]); return S.grupe(M);
  });

  B.registruokModeli('ateitis-laiptai', (el, M) => {
    const [L, W, h] = el.dydis, g = new T.Group(), n = Math.max(6, Math.ceil(h / 2 / 0.17)), a = 1.15, b = (L - 2 * a) / n, r = h / 2 / n, w = W / 2 - 0.08;
    for (const [s, z0] of [[1, 0], [-1, h / 2]]) for (let i = 0; i < n; i++) dez(g, M, el.medz, s * (-L / 2 + a + (i + 0.5) * b), Math.max(0, z0 + (i + 1) * r - 0.26), s * (W / 4), b + 0.02, Math.min(0.26, z0 + (i + 1) * r), w);
    dez(g, M, el.medz, L / 2 - a / 2, h / 2 - 0.2, 0, a, 0.2, W); for (const [s, z0] of [[1, 0], [-1, h / 2]]) { const m = dez(g, M, 'nerudijantis', 0, z0 + h / 4 + 0.95, s * 0.09, Math.hypot(L - 2 * a, h / 2), 0.05, 0.05); m.rotation.z = s * Math.atan2(h / 2, L - 2 * a); } return g;
  });

  B.registruokModeli('ateitis-liftas', (el, M) => {
    const [a, b, H] = el.dydis, g = new T.Group(), { z, h } = el.meta.vaizdui; for (const x of [-1, 1]) for (const y of [-1, 1]) dez(g, M, 'plienas-baltas', x * (a / 2 - 0.05), 0, y * (b / 2 - 0.05), 0.1, H, 0.1);
    let s = 0; for (const v of [0, ...h]) { s += v; if (s > H - 0.1) break; for (const y of [-1, 1]) { dez(g, M, 'plienas-baltas', 0, s, y * (b / 2 - 0.05), a - 0.2, 0.12, 0.08); dez(g, M, 'plienas-baltas', y * (a / 2 - 0.05), s, 0, 0.08, 0.12, b - 0.2); } }
    for (const y of [-1, 1]) dez(g, M, 'stiklas-skaidrus', 0, 0.05, y * (b / 2 + 0.01), a - 0.1, H - 0.1, 0.02); dez(g, M, 'stiklas-skaidrus', a / 2 + 0.01, 0.05, 0, 0.02, H - 0.1, b - 0.1); dez(g, M, 'plienas-baltas', 0, H, 0, a, 0.15, b);
    dez(g, M, 'balta', 0, z + 0.03, 0, a - 0.4, 0.12, b - 0.4); dez(g, M, 'balta', 0, z + 2.35, 0, a - 0.4, 0.16, b - 0.4); dez(g, M, 'sviesa-balta', 0, z + 2.32, 0, a - 0.7, 0.03, b - 0.7); for (const y of [-1, 1]) dez(g, M, 'stiklas-skaidrus', 0, z + 0.15, y * (b / 2 - 0.22), a - 0.44, 2.2, 0.02); return g;
  });

  const RUS = ['lapija', 'lapija-tamsi', 'lapija-sviesi', 'lapija-pilkoka'];
  const lysve = (svyra) => (el, M) => {
    const [L, W, H] = el.dydis, g = new T.Group(), f = rnd(Math.round(L * 10)), hd = H * 0.4; dez(g, M, 'betonas-baltas', 0, 0, 0, L, hd, W); dez(g, M, 'dirvozemis', 0, hd, 0, L - 0.1, 0.02, W - 0.1);
    for (let x = -L / 2 + 0.25; x < L / 2 - 0.1; x += 0.42) { const s = 0.5 + 0.35 * f(); tin(g, M, RUS[Math.floor(f() * 3.99)], virsun(1 + Math.floor(f() * 3)), x, hd - 0.05, (f() - 0.5) * (W - 0.4) + s * 0.1, [s, s * 0.9, s], f() * 6); if (f() < 0.5) tin(g, M, 'lapija-sviesi', zolyn(), x + 0.1, hd, (f() - 0.5) * (W - 0.4), [0.6, H * 0.75, 0.6], f() * 6); if (svyra) for (let j = 0, m = 2 + Math.floor(f() * 3.5); j < m; j++) tin(g, M, RUS[Math.floor(f() * 2.99)], kupst(5 + (j % 3)), x + (f() - 0.5) * 0.2, hd - 0.42 - j * 0.34, W / 2 + 0.03, [0.42, 0.46, 0.3]); } return g;
  };
  B.registruokModeli('ateitis-lysve', lysve(false)); B.registruokModeli('ateitis-lysve-svyra', lysve(true));
  B.registruokModeli('ateitis-sodo-sala', (el, M) => {
    const [L, W, H] = el.dydis, g = new T.Group(), f = rnd(el.meta.vaizdui.nr * 31 + 3); const c = (r0, r1, h, y, medz) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 56).translate(0, y + h / 2, 0), M(medz)); m.scale.set(L / 2, 1, W / 2); g.add(m); };
    c(1, 0.94, H - 0.06, 0, 'betonas-baltas'); c(1.03, 1.03, 0.06, H - 0.06, 'medis-azuolas'); c(0.86, 0.86, 0.02, H, 'dirvozemis'); c(0.965, 0.965, 0.03, 0.02, 'sviesa-silta');
    for (let i = 0; i < L * W * 1.9; i++) { const a = i * 2.39996, r = 0.76 * Math.sqrt((i + 0.5) / (L * W * 1.9)), s = 0.5 + 0.55 * f(); tin(g, M, RUS[Math.floor(f() * 3.99)], virsun(1 + (i % 3)), Math.cos(a) * r * L / 2, H - 0.04, Math.sin(a) * r * W / 2 + s * 0.1, [s, s * 0.85, s], f() * 6); if (i % 3 === 0) tin(g, M, 'lapija-sviesi', zolyn(), Math.cos(a) * r * L / 2 + 0.2, H, Math.sin(a) * r * W / 2, [0.8, 0.9, 0.8], a); } return g;
  });
  B.registruokModeli('ateitis-registratura', (el, M) => {
    const [L, W, H] = el.dydis, g = new T.Group(), n = 14, R = L * 0.75, fi = Math.asin(L / 2 / R); for (let i = 0; i < n; i++) { const a = -fi + (i + 0.5) * 2 * fi / n, x = R * Math.sin(a), z = R * Math.cos(a) - R + 0.35, s = 2 * fi * R / n + 0.03; dez(g, M, 'balta', x, 0.1, z, s, H - 0.16, 0.5, a); dez(g, M, 'medis-azuolas', x, H - 0.05, z, s, 0.05, 0.72, a); dez(g, M, 'sviesa-silta', x, 0.045, z + 0.06, s, 0.05, 0.42, a); }
    for (const x of [-1.4, 1.4]) { dez(g, M, 'juoda', x, H, -0.15, 0.5, 0.34, 0.03); dez(g, M, 'juoda', x, H, -0.2, 0.16, 0.05, 0.16); } return g;
  });
  B.registruokModeli('ateitis-ekranas', (el, M) => { const [t, W, H] = el.dydis, S = new Tinklas(), g = new T.Group(); dez(g, M, 'juoda', 0, 0, 0, t, H, W); for (const s of [-1, 1]) { const x = s * (t / 2 + 0.025), a = s * (W / 2 - 0.05); S.q('ekranas', [x, 0.05, a], [x, 0.05, -a], [x, H - 0.05, -a], [x, H - 0.05, a], [s, 0, 0], 0); } g.add(S.grupe(M)); return g; });
  B.registruokModeli('ateitis-diskas', (el, M) => { const [L, W, H] = el.dydis, g = new T.Group(), c = (r, h, y, medz) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 72).translate(0, y + h / 2, 0), M(medz)); m.scale.set(L / 2, 1, W / 2); g.add(m); }; c(1.05, H + 0.1, 0, 'plokstes-lauko'); c(0.98, 0.02, H + 0.12, el.medz); return g; });
};
