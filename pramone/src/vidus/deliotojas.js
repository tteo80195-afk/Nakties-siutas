// Dėliotojas: stato daiktus patalpoje taip, kad durys liktų laisvos, o iki kiekvieno daikto vestų praėjimas.
// Daikto vietinė sistema: x – ilgis, +y – priekis (nuo sienos į patalpą).
import { RAD, apv, atstKrasto, centras, dengiasi, itrauk, plotas, ribos, suk, teigiama, telpa, viduje } from './geom.js';

export const TAKAS = 0.8;            // mažiausias praėjimas tarp daiktų, m (prielaida – tikslinama pagal ZINIOS)
export const DURU_GYLIS = 1.25;      // laisva vieta už durų, m

export class Deliotojas {
  // durys: [{ pos:[x,y], plotis }]; kliutys: [{x,y,w,d,k}] – kolonos ir pan. Kai durys nežinomos, prie sienų nieko nestatoma.
  constructor(zona, { durys = zona.durys, kliutys = zona.kliutys || [], atitrauk = 0.1, takas = TAKAS, z = 0 } = {}) {
    this.zona = zona; this.z = z; this.takas = takas;
    this.k0 = 0; let ilg = 0;
    const p = teigiama(zona.kontura);
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > ilg + 1e-6) { ilg = L; this.k0 = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; } });
    this.k0 = ((((this.k0 + 45) % 90) + 90) % 90) - 45;             // tinklas – pagal ilgiausią sieną
    this.c0 = centras(p);
    this.vid = (q) => suk([q[0] - this.c0[0], q[1] - this.c0[1]], -this.k0);
    this.lauk = (q) => { const r = suk(q, this.k0); return [r[0] + this.c0[0], r[1] + this.c0[1]]; };
    this.nezinomos = !durys;
    this.siena = p.map(this.vid);
    this.p = itrauk(this.siena, atitrauk);
    if (!(plotas(this.p) > 0) || plotas(this.p) > plotas(p)) this.p = this.siena;
    this.skyles = (zona.skyles || []).map((s) => teigiama(s).map(this.vid));
    this.kunai = kliutys.map((r) => { const q = this.vid([r.x, r.y]); return { x: q[0], y: q[1], w: r.w, d: r.d, k: (r.k || 0) - this.k0 }; });
    this.zonos = []; this.tasai = []; this.dalys = []; this.rezervas = [];
    this.durys = (durys || []).map((d) => this.#durys(d)).filter(Boolean);
    this.#tinklas();
  }
  #durys(d) {
    const q = this.vid(d.pos), pl = d.plotis || 0.9; let g = null;
    this.siena.forEach((a, i) => {
      const b = this.siena[(i + 1) % this.siena.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const t = Math.max(0, Math.min(L, (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1])), P = [a[0] + u[0] * t, a[1] + u[1] * t], s = Math.hypot(q[0] - P[0], q[1] - P[1]);
      if (!g || s < g.s - 1e-6) g = { s, P, n: [-u[1], u[0]], u, i, t };
    });
    if (!g || g.s > 1.2) return null;                               // durys ne šios patalpos
    const gyl = d.gylis || DURU_GYLIS, k = Math.atan2(-g.n[0], g.n[1]) / RAD;
    this.rezervas.push({ x: g.P[0] + (g.n[0] * gyl) / 2, y: g.P[1] + (g.n[1] * gyl) / 2, w: pl + 0.2, d: gyl, k });
    return { ...g, plotis: pl, k, vid: [g.P[0] + g.n[0] * 0.62, g.P[1] + g.n[1] * 0.62] };
  }
  #tinklas() {
    const r = ribos(this.siena), A = plotas(this.siena), c = Math.min(0.25, Math.max(0.1, Math.sqrt(A / 12000)));
    const nx = Math.ceil(r.w / c) + 1, ny = Math.ceil(r.d / c) + 1, u = new Uint16Array(nx * ny), pus = this.takas / 2 - c * 0.5, rib = (pus - 0.05) ** 2, kr = this.siena.map((a, i) => { const b = this.siena[(i + 1) % this.siena.length], x = b[0] - a[0], y = b[1] - a[1]; return [...a, x, y, x * x + y * y || 1e-9]; });
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [r.x0 + i * c, r.y0 + j * c];
      let ok = viduje(q, this.siena); if (ok) for (const e of kr) { const tt = Math.max(0, Math.min(1, ((q[0] - e[0]) * e[2] + (q[1] - e[1]) * e[3]) / e[4])), ax = q[0] - e[0] - tt * e[2], ay = q[1] - e[1] - tt * e[3]; if (ax * ax + ay * ay < rib) { ok = false; break; } }
      if (ok) for (const s of this.skyles) if (viduje(q, s) || atstKrasto(q, s) < pus) { ok = false; break; }
      if (!ok) u[j * nx + i] = 1;
    }
    this.t = { c, nx, ny, x0: r.x0, y0: r.y0, u, zym: new Uint8Array(nx * ny), kita: new Uint8Array(nx * ny), yra: false, eil: new Int32Array(nx * ny), pus };
    for (const d of this.durys) this.#zymek({ x: d.vid[0] - d.n[0] * 0.15, y: d.vid[1] - d.n[1] * 0.15, w: 0.5, d: 0.9, k: d.k }, 0, 0, true);
    for (const b of this.kunai) this.#zymek(b, 1, pus);
  }
  #zymek(r, dv, pl, nul) {
    const t = this.t, w = r.w / 2 + pl, d = r.d / 2 + pl, R = Math.hypot(w, d), c = Math.cos((r.k || 0) * RAD), s = Math.sin((r.k || 0) * RAD);
    const i0 = Math.max(0, Math.floor((r.x - R - t.x0) / t.c)), i1 = Math.min(t.nx - 1, Math.ceil((r.x + R - t.x0) / t.c));
    const j0 = Math.max(0, Math.floor((r.y - R - t.y0) / t.c)), j1 = Math.min(t.ny - 1, Math.ceil((r.y + R - t.y0) / t.c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = t.x0 + i * t.c - r.x, y = t.y0 + j * t.c - r.y;
      if (Math.abs(x * c + y * s) <= w && Math.abs(-x * s + y * c) <= d) { const n = j * t.nx + i; if (nul) t.u[n] = 0; else t.u[n] += dv; }
    }
  }
  #arti([x, y], R) {                                                // artimiausias pravažiuojamas langelis
    const t = this.t, ci = Math.round((x - t.x0) / t.c), cj = Math.round((y - t.y0) / t.c), m = Math.ceil(R / t.c); let g = -1, gd = 1e9;
    for (let j = Math.max(0, cj - m); j <= Math.min(t.ny - 1, cj + m); j++) for (let i = Math.max(0, ci - m); i <= Math.min(t.nx - 1, ci + m); i++) {
      const n = j * t.nx + i, d = (i - ci) ** 2 + (j - cj) ** 2; if (!t.u[n] && d < gd) { gd = d; g = n; }
    }
    return g;
  }
  #lieciama([x, y]) {                                                // ar šalia taško yra pasiektas laisvas langelis
    const t = this.t, m = Math.ceil(0.35 / t.c), ci = Math.round((x - t.x0) / t.c), cj = Math.round((y - t.y0) / t.c);
    for (let j = Math.max(0, cj - m); j <= Math.min(t.ny - 1, cj + m); j++) for (let i = Math.max(0, ci - m); i <= Math.min(t.nx - 1, ci + m); i++) { const n = j * t.nx + i; if (!t.u[n] && t.zym[n]) return true; }
    return false;
  }
  // Ar visos durys susisiekia tarpusavyje ir su kiekvieno daikto priekiu (pilnas užliejimas; pavykus – naujos žymės)
  pasiekiama() {
    const t = this.t, tk = [...this.durys.map((d) => d.vid), ...this.tasai]; if (!tk.length) return true;
    const st = this.#arti(tk[0], 0.35); if (st < 0) return false;
    const { u: U, eil, nx } = t, N = U.length, zym = t.kita; zym.fill(0); let g = 0, u = 0, q; eil[u++] = st; zym[st] = 1;
    while (g < u) {
      const n = eil[g++], i = n % nx;
      if (i && !U[(q = n - 1)] && !zym[q]) { zym[q] = 1; eil[u++] = q; } if (i < nx - 1 && !U[(q = n + 1)] && !zym[q]) { zym[q] = 1; eil[u++] = q; }
      if ((q = n - nx) >= 0 && !U[q] && !zym[q]) { zym[q] = 1; eil[u++] = q; } if ((q = n + nx) < N && !U[q] && !zym[q]) { zym[q] = 1; eil[u++] = q; }
    }
    t.kita = t.zym; t.zym = zym; const ok = tk.every((v) => this.#lieciama(v)); if (!ok) { t.zym = t.kita; t.kita = zym; } else t.yra = true; return ok;
  }
  // Greita patikra: jei laisvi langeliai aplink daiktą – viena ištisinė juosta, daiktas erdvės neperskiria ir užliejimo kartoti nereikia
  #neskiria(r) {
    const t = this.t; if (!t.yra) return false; const w = r.w / 2 + t.pus + t.c, d = r.d / 2 + t.pus + t.c, c = Math.cos((r.k || 0) * RAD), s = Math.sin((r.k || 0) * RAD), z = t.c * 0.5, F = [];
    const im = (x, y) => { const i = Math.round((r.x + x * c - y * s - t.x0) / t.c), j = Math.round((r.y + x * s + y * c - t.y0) / t.c); F.push(i >= 0 && j >= 0 && i < t.nx && j < t.ny && !t.u[j * t.nx + i] ? 1 : 0); };
    for (let x = -w; x < w; x += z) im(x, -d); for (let y = -d; y < d; y += z) im(w, y); for (let x = w; x > -w; x -= z) im(x, d); for (let y = d; y > -d; y -= z) im(-w, y);
    let k = 0; for (let i = 0; i < F.length; i++) if (F[i] && !F[(i + F.length - 1) % F.length]) k++; if (k > 1) return false;
    const R = Math.hypot(w, d) + 0.6; for (const q of [...this.durys.map((v) => v.vid), ...this.tasai]) if (Math.abs(q[0] - r.x) < R && Math.abs(q[1] - r.y) < R && !this.#lieciama(q)) return false;
    return true;
  }
  // Deda daiktą vietinėse koordinatėse. d: { w, d, h, modelis, medz, priekis, nugara, sonas, dalys, z, plokscias }
  dek(d, x, y, k = 0) {
    const r = { x, y, w: d.w, d: d.d, k };
    if (!telpa(r, this.p, this.skyles)) return null;
    for (const b of this.kunai) if (dengiasi(r, b)) return null;
    if (!d.plokscias) for (const b of this.rezervas) if (dengiasi(r, b)) return null;
    for (const b of this.zonos) if (dengiasi(r, b)) return null;
    const zn = [], pr = d.priekis ?? 0.6;
    const pus = (w, dd, ox, oy) => { const q = suk([ox, oy], k); return { x: x + q[0], y: y + q[1], w, d: dd, k }; };
    if (pr > 0) zn.push(pus(d.w - 0.02, pr, 0, d.d / 2 + pr / 2));
    if (d.nugara > 0) zn.push(pus(d.w - 0.02, d.nugara, 0, -d.d / 2 - d.nugara / 2));
    if (d.sonas > 0) for (const s of [-1, 1]) zn.push(pus(d.sonas, d.d - 0.02, s * (d.w / 2 + d.sonas / 2), 0));
    for (const q of zn) { if (!telpa(q, this.siena, this.skyles)) return null; for (const b of this.kunai) if (dengiasi(q, b)) return null; }
    const tn = this.tasai.length;
    if (!d.plokscias) {
      this.#zymek(r, 1, this.t.pus);
      if (pr > 0) { const q = suk([0, d.d / 2 + Math.max(0.42, Math.min(pr, 0.6))], k); this.tasai.push([x + q[0], y + q[1]]); }
      if (!this.#neskiria(r) && !this.pasiekiama()) { this.#zymek(r, -1, this.t.pus); this.tasai.length = tn; return null; }
    }
    if (!d.plokscias) this.kunai.push(r);
    this.zonos.push(...zn);
    for (const s of d.dalys || [d]) {
      const q = suk([s.x || 0, s.y || 0], k);
      this.dalys.push({ rusis: s.rusis || d.rusis || 'baldas', modelis: s.modelis, medz: s.medz || d.medz || 'v-balta', w: s.w, d: s.d, h: s.h, x: x + q[0], y: y + q[1], z: s.z || 0, k: k + (s.k || 0), meta: s.meta || d.meta, sluoksnis: s.sluoksnis });
    }
    return r;
  }
  krastai(tvarka = 'ilgiausi') {
    const e = this.p.map((a, i) => { const b = this.p[(i + 1) % this.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { i, a, L, u, n: [-u[1], u[0]], k: Math.atan2(u[1], u[0]) / RAD, durys: this.durys.some((q) => q.i === i) }; });
    if (typeof tvarka === 'function') return e.filter(tvarka).sort((a, b) => b.L - a.L);
    const at = (q) => { const d = this.durys[0]; if (!d) return 0; const m = [q.a[0] + (q.u[0] * q.L) / 2, q.a[1] + (q.u[1] * q.L) / 2]; return Math.abs((m[0] - d.P[0]) * d.n[0] + (m[1] - d.P[1]) * d.n[1]); };
    if (tvarka === 'toliausi') return e.sort((a, b) => at(b) - at(a) || b.L - a.L);
    if (tvarka === 'bedurys') return e.sort((a, b) => a.durys - b.durys || b.L - a.L);
    if (tvarka === 'kampuose') return e.sort((a, b) => a.L - b.L);
    return e.sort((a, b) => b.L - a.L);
  }
  // Prie sienos: iki n vnt.; nuo: 'pradzia' – iš eilės nuo kampo, 'centras' – kuo arčiau sienos vidurio
  prieSienos(d, { n = 1, tarpas = 0.02, krastai = 'bedurys', nuo = 'pradzia', atstumas = 0, vienoje = false } = {}) {
    if (this.nezinomos) return 0;
    let viso = 0;
    for (const e of this.krastai(krastai)) {
      if (viso >= n) break; if (e.L < d.w) continue;
      const cia0 = viso, zg = 0.1, T = [];
      for (let t = d.w / 2 + 0.005; t <= e.L - d.w / 2; t += zg) T.push(t);
      if (nuo === 'centras') T.sort((a, b) => Math.abs(a - e.L / 2) - Math.abs(b - e.L / 2));
      let nuoT = -1e9;
      for (const t of T) {
        if (viso >= n) break;
        if (nuo !== 'centras' && t < nuoT) continue;
        const o = d.d / 2 + atstumas + 0.005, q = [e.a[0] + e.u[0] * t + e.n[0] * o, e.a[1] + e.u[1] * t + e.n[1] * o];
        if (this.dek(d, q[0], q[1], e.k)) {
          viso++; nuoT = t + d.w + tarpas - 1e-6;
          let t2 = t + d.w + tarpas;                                  // eilė tęsiama tiksliai, be tarpų
          while (nuo !== 'centras' && viso < n && t2 <= e.L - d.w / 2) { const q2 = [e.a[0] + e.u[0] * t2 + e.n[0] * o, e.a[1] + e.u[1] * t2 + e.n[1] * o]; if (!this.dek(d, q2[0], q2[1], e.k)) break; viso++; t2 += d.w + tarpas; nuoT = t2 - 1e-6; }
        }
      }
      if (vienoje && viso > cia0) break;
    }
    return viso;
  }
  // Salos tinkleliu patalpos viduje. zx, zy – praėjimai tarp salų; krastas – iki sienos
  salos(d, { n = 1e9, zx = 0.9, zy = 0.9, krastas = 0.9, kampas, kampai: kk } = {}) {
    const r = ribos(this.p); let geri = null;
    for (const k of kampas !== undefined ? [kampas] : kk || [0, 90]) {
      const w = k % 180 ? d.d : d.w, h = k % 180 ? d.w : d.d, vx = r.w - 2 * krastas, vy = r.d - 2 * krastas;
      const mx = Math.floor((vx + zx) / (w + zx)), my = Math.floor((vy + zy) / (h + zy));
      const c = { k, w, h, mx, my, v: Math.min(n, Math.max(0, mx) * Math.max(0, my)) }; if (!geri || c.v > geri.v) geri = c;
    }
    if (!geri || geri.v <= 0) return 0;
    const { k, w, h } = geri; let { mx, my } = geri;
    if (n < mx * my) { const s = Math.min(mx, Math.max(1, Math.round(Math.sqrt((n * r.w) / r.d)))); mx = Math.max(s, Math.ceil(n / my)); my = Math.min(my, Math.ceil(n / mx)); }
    const gx = mx > 1 ? Math.min((r.w - 2 * krastas - mx * w) / (mx - 1), zx * 1.6) : 0, gy = my > 1 ? Math.min((r.d - 2 * krastas - my * h) / (my - 1), zy * 1.6) : 0;
    let v = 0; const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
      if (v >= n) return v;
      if (this.dek(d, cx + (i - (mx - 1) / 2) * (w + gx), cy + (j - (my - 1) / 2) * (h + gy), k)) v++;
    }
    return v;
  }
  kampuose(d, n = 1) {                                               // smulkūs daiktai kampuose (augalai, šiukšliadėžės)
    let v = 0;
    for (const e of this.nezinomos ? [] : this.krastai('ilgiausi')) for (const t of [d.w / 2 + 0.05, e.L - d.w / 2 - 0.05]) {
      if (v >= n) return v; const o = d.d / 2 + 0.05;
      if (e.L > d.w + 0.1 && this.dek(d, e.a[0] + e.u[0] * t + e.n[0] * o, e.a[1] + e.u[1] * t + e.n[1] * o, e.k)) v++;
    }
    return v;
  }
  elementai() { return grupuok(this.dalys.map((s) => { const q = this.lauk([s.x, s.y]); return { ...s, x: q[0], y: q[1], z: this.z + s.z, k: s.k + this.k0 }; }), this.zona); }
}

// Vienodi daiktai sutraukiami į vieną elementą su `kartoti`. Elemento kampas – 0, tikrasis kampas – kartojime.
export function grupuok(dalys, zona) {
  const g = new Map();
  for (const s of dalys) { const r = [s.rusis, s.modelis || '', s.medz, apv(s.w), apv(s.d), apv(s.h), s.sluoksnis || '', s.meta ? JSON.stringify(s.meta) : ''].join('|'); (g.get(r) || g.set(r, []).get(r)).push(s); }
  let nr = 0; const isv = [];
  for (const l of g.values()) {
    const s = l[0], k = (v) => apv((((v % 360) + 360) % 360), 2) % 360;
    const el = { id: `${zona.id}-v${nr++}`, rusis: s.rusis, aukstas: zona.aukstas, zona: zona.id, sluoksnis: s.sluoksnis || (s.rusis === 'baldas' ? 'vidus' : 'iranga'), pos: [apv(s.x), apv(s.y), apv(s.z)], dydis: [apv(s.w), apv(s.d), apv(s.h)], kampas: 0, medz: s.medz };
    if (s.modelis) el.modelis = s.modelis; if (s.meta) el.meta = s.meta;
    if (l.length === 1) el.kampas = k(s.k); else el.kartoti = l.map((q) => [apv(q.x - s.x), apv(q.y - s.y), apv(q.z - s.z), k(q.k)]);
    isv.push(el);
  }
  return isv;
}
