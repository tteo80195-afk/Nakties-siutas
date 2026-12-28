// Plokštumos geometrija bokštams ir daugiabučiams. Tik skaičiai: jokio DOM ir three.
// Kontūrai – prieš laikrodžio rodyklę, metrais.
export const EPS = 1e-6;
/** Atkarpos ilgis: Math.hypot čia kviečiamas šimtus tūkstančių kartų ir yra kelis kartus lėtesnis. */
export const hyp = (x, y) => Math.sqrt(x * x + y * y);
export const r3 = (v) => Math.round(v * 1000) / 1000;
export const riba = (v, a, b) => Math.min(b, Math.max(a, v));

export function plotasZ(k) {
  let s = 0;
  for (let i = 0, n = k.length; i < n; i++) { const a = k[i], b = k[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}
export const plotas = (k) => Math.abs(plotasZ(k));
export function perimetras(k) {
  let s = 0;
  for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; s += hyp(b[0] - a[0], b[1] - a[1]); }
  return s;
}
export function centras(k) {
  let x = 0, y = 0, s = 0;
  for (let i = 0; i < k.length; i++) {
    const a = k[i], b = k[(i + 1) % k.length], c = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; s += c;
  }
  if (Math.abs(s) < EPS) return [k.reduce((q, p) => q + p[0], 0) / k.length, k.reduce((q, p) => q + p[1], 0) / k.length];
  return [x / (3 * s), y / (3 * s)];
}
export function remai(k) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of k) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { x0, y0, x1, y1, w: x1 - x0, g: y1 - y0 };
}
export const staciakampis = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Iškilo ar neiškilo kontūro nupjovimas pusplokštume a·x + b·y ≤ c (Sutherland–Hodgman). */
export function pjauk(k, a, b, c) {
  const o = [];
  for (let i = 0; i < k.length; i++) {
    const p = k[i], q = k[(i + 1) % k.length];
    const dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= EPS) o.push(p);
    if ((dp < -EPS && dq > EPS) || (dp > EPS && dq < -EPS)) {
      const t = dp / (dp - dq);
      o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return valyk(o);
}
export function pjaukStac(k, x0, y0, x1, y1) {
  let o = pjauk(k, -1, 0, -x0); if (o.length > 2) o = pjauk(o, 1, 0, x1);
  if (o.length > 2) o = pjauk(o, 0, -1, -y0); if (o.length > 2) o = pjauk(o, 0, 1, y1);
  return o;
}
/** Pašalina sutampančius ir vienoje tiesėje esančius taškus. */
export function valyk(k, tol = 1e-4) {
  let o = k.filter((p, i) => { const q = k[(i + 1) % k.length]; return hyp(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  // po vieną: išmetus tašką, kaimynai vertinami iš naujo (kitaip dingtų abu gretimi beveik sutampantys taškai ir visas plotas)
  for (let i = 0; i < o.length && o.length > 2; i++) {
    const p = o[i], a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length], l = hyp(b[0] - a[0], b[1] - a[1]) || 1;
    if (Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l <= tol) { o.splice(i, 1); i--; }
  }
  return o.length > 2 ? o : [];
}
/** Lygiagretus poslinkis į vidų (d > 0). d – skaičius arba funkcija kraštinei (i, a, b) → m. Tinka iškiliems ir stačiakampiams L formos kontūrams. */
export function ividu(k, d) {
  const n = k.length, o = [], L = [];
  for (let i = 0; i < n; i++) {
    const a = k[i], b = k[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = typeof d === 'function' ? d(i, a, b) : d;
    L.push([a[0] + nx * t, a[1] + ny * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]);
  }
  for (let i = 0; i < n; i++) {
    const p = L[(i + n - 1) % n], q = L[i], det = p[2] * q[3] - p[3] * q[2];
    if (Math.abs(det) < 1e-9) { o.push([q[0], q[1]]); continue; }
    const t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / det;
    o.push([p[0] + p[2] * t, p[1] + p[3] * t]);
  }
  return o;
}
export function viduje(k, x, y, paklaida = 1e-6) {
  let c = false;
  for (let i = 0, j = k.length - 1; i < k.length; j = i++) {
    const a = k[i], b = k[j];
    if (atstumasIkiAtkarpos(x, y, a, b) <= paklaida) return true;
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export function atstumasIkiAtkarpos(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? riba(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1) : 0;
  return hyp(x - a[0] - dx * t, y - a[1] - dy * t);
}
export const ikiKonturo = (k, x, y) => k.reduce((m, a, i) => Math.min(m, atstumasIkiAtkarpos(x, y, a, k[(i + 1) % k.length])), Infinity);
export const stacViduje = (k, x0, y0, x1, y1) => staciakampis(x0, y0, x1, y1).every((p) => viduje(k, p[0], p[1], 1e-3));

/** Trikampiai (ausų karpymas) – neiškilų kambarių persidengimui skaičiuoti. */
export function trikampiai(k0) {
  let k = plotasZ(k0) < 0 ? [...k0].reverse() : [...k0]; const o = [];
  const kr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let saugiklis = 0;
  while (k.length > 3 && saugiklis++ < 500) {
    let rasta = false;
    for (let i = 0; i < k.length; i++) {
      const a = k[(i + k.length - 1) % k.length], b = k[i], c = k[(i + 1) % k.length];
      if (kr(a, b, c) <= 1e-9) continue;
      if (k.some((p) => p !== a && p !== b && p !== c && kr(a, b, p) > -1e-9 && kr(b, c, p) > -1e-9 && kr(c, a, p) > -1e-9)) continue;
      o.push([a, b, c]); k.splice(i, 1); rasta = true; break;
    }
    if (!rasta) { k = valyk(k); if (k.length <= 3) break; k.push(k.shift()); }
  }
  if (k.length === 3) o.push(k);
  return o;
}
/** Dviejų kontūrų sankirtos plotas, m². */
export function sankirta(a, b) {
  const A = remai(a), B = remai(b);
  if (A.x1 <= B.x0 || B.x1 <= A.x0 || A.y1 <= B.y0 || B.y1 <= A.y0) return 0;
  let s = 0; const tb = trikampiai(b);
  for (const t of trikampiai(a)) for (const u of tb) {
    let p = t;
    for (let i = 0; i < 3 && p.length > 2; i++) {
      const q = u[i], w = u[(i + 1) % 3], nx = w[1] - q[1], ny = -(w[0] - q[0]);
      p = pjauk(p, nx, ny, nx * q[0] + ny * q[1]);
    }
    if (p.length > 2) s += plotas(p);
  }
  return s;
}
/** Taškai kontūru: kampuose ir tolygiai tarp jų, žingsnis ≤ zings. Grąžina [{p, kampinis, krastas}]. */
export function taskaiKonturu(k, zings) {
  const n = k.length, kampai = [];
  for (let i = 0; i < n; i++) {
    const a = k[(i + n - 1) % n], b = k[i], c = k[(i + 1) % n];
    const t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));
    if (t > 0.42) kampai.push(i);
  }
  const lygus = !kampai.length; if (lygus) kampai.push(0);
  const o = [];
  kampai.forEach((i0, s) => {
    const i1 = lygus ? n : kampai[(s + 1) % kampai.length] + (s + 1 >= kampai.length ? n : 0);
    let L = 0; const seg = [];
    for (let i = i0; i < i1; i++) { const a = k[i % n], b = k[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]); seg.push([a, b, l, L]); L += l; }
    const m = Math.max(1, Math.round(L / zings + 0.2));
    for (let j = 0; j < m; j++) {
      const u = (L * j) / m, g = seg.find((q) => u <= q[3] + q[2] + 1e-9) || seg.at(-1), t = (u - g[3]) / (g[2] || 1);
      o.push({ p: [g[0][0] + (g[1][0] - g[0][0]) * t, g[0][1] + (g[1][1] - g[0][1]) * t], kampinis: !lygus && j === 0, krastas: s, zingsnis: L / m });
    }
  });
  return o;
}
/** Spindulio iš taško (cx,cy) kryptimi į p kirtimas su stačiakampiu. */
export function spindulysStac(r, p) {
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, dx = p[0] - cx, dy = p[1] - cy;
  const t = Math.min(Math.abs(dx) > EPS ? (r.x1 - r.x0) / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > EPS ? (r.y1 - r.y0) / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * t, cy + dy * t];
}

/**
 * Pertvaros iš patalpų (ašiniais kontūrais): bendros kraštinės suliejamos, durų angos iškerpamos.
 * durys: [{ a:[x,y], b:[x,y], h }]; praleisk(a,b) → true, jei toje kraštinėje siena jau yra (fasadas, branduolys).
 * Grąžina [{ a, b, angos:[{t0,t1,h}] , ilgis}].
 */
export function sienosIsPatalpu(patalpos, durys, praleisk = () => false) {
  const tieses = new Map();
  const raktas = (a, b) => {
    let ux = b[0] - a[0], uy = b[1] - a[1]; const l = hyp(ux, uy); ux /= l; uy /= l;
    if (ux < -1e-6 || (Math.abs(ux) <= 1e-6 && uy < 0)) { ux = -ux; uy = -uy; }
    return { ux, uy, c: -uy * a[0] + ux * a[1], k: `${Math.round(Math.atan2(uy, ux) * 2e3)}|${Math.round((-uy * a[0] + ux * a[1]) * 50)}` };
  };
  const imk = (a, b) => {
    const r = raktas(a, b);
    // gretimas raktas dėl apvalinimo
    for (const [da, dc] of [[0, 0], [0, 1], [0, -1]]) { const [p, q] = r.k.split('|').map(Number); const t = tieses.get(`${p + da}|${q + dc}`); if (t) return t; }
    const t = { ...r, tarpai: [], durys: [] }; tieses.set(r.k, t); return t;
  };
  for (const kont of patalpos) for (let i = 0; i < kont.length; i++) {
    const a = kont[i], b = kont[(i + 1) % kont.length];
    if (hyp(b[0] - a[0], b[1] - a[1]) < 0.05 || praleisk(a, b)) continue;
    const t = imk(a, b), s0 = a[0] * t.ux + a[1] * t.uy, s1 = b[0] * t.ux + b[1] * t.uy;
    t.tarpai.push([Math.min(s0, s1), Math.max(s0, s1)]);
  }
  for (const d of durys) {
    if (hyp(d.b[0] - d.a[0], d.b[1] - d.a[1]) < 0.05) continue;
    const t = imk(d.a, d.b), s0 = d.a[0] * t.ux + d.a[1] * t.uy, s1 = d.b[0] * t.ux + d.b[1] * t.uy;
    t.durys.push([Math.min(s0, s1), Math.max(s0, s1), d.h]);
  }
  const o = [];
  for (const t of tieses.values()) {
    if (!t.tarpai.length) continue;
    t.tarpai.sort((a, b) => a[0] - b[0]); const j = [];
    for (const s of t.tarpai) { const p = j.at(-1); if (p && s[0] <= p[1] + 0.02) p[1] = Math.max(p[1], s[1]); else j.push([...s]); }
    const P = (s) => [r3(t.ux * s - t.uy * t.c), r3(t.uy * s + t.ux * t.c)];
    for (const [s0, s1] of j) {
      const angos = t.durys.filter((d) => d[0] > s0 - 0.05 && d[1] < s1 + 0.05).sort((a, b) => a[0] - b[0]).map((d) => ({ t0: d[0] - s0, t1: d[1] - s0, h: d[2] }));
      o.push({ a: P(s0), b: P(s1), ilgis: s1 - s0, angos });
    }
  }
  return o;
}
/** Vientisi sienos ruožai aplink angas ir sąramos virš jų: [{a,b,z0,z1}] nuo grindų iki h. */
export function sienosDalys(s, h) {
  const o = [], ux = (s.b[0] - s.a[0]) / s.ilgis, uy = (s.b[1] - s.a[1]) / s.ilgis;
  const P = (t) => [r3(s.a[0] + ux * t), r3(s.a[1] + uy * t)];
  let t = 0;
  for (const a of s.angos) {
    if (a.t0 - t > 0.02) o.push({ a: P(t), b: P(a.t0), z0: 0, z1: h });
    if (h - a.h > 0.05) o.push({ a: P(a.t0), b: P(a.t1), z0: a.h, z1: h });
    t = Math.max(t, a.t1);
  }
  if (s.ilgis - t > 0.02) o.push({ a: P(t), b: P(s.ilgis), z0: 0, z1: h });
  return o;
}

/** Perdangos laukai dažytoms luboms: modelis ir trumpas kontūro raktas, kad skirtingos plokštės nesusilietų talpykloje. */
export function dazytosLubos(kontura, skyles, storis) { let h = 7; for (const c of JSON.stringify([kontura, skyles, storis])) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { modelis: 'perdanga-dazyta', vaizdui: { k: h.toString(36) } }; }
/** Kairysis kontūro kraštas aukščio juostoje y ± h (didžiausias x, kad daiktas niekur neišlįstų). */
export function krastinis(k, y, h) { let m = -Infinity; for (const yy of [y - h, y, y + h]) { let x0 = Infinity; k.forEach((a, i) => { const b = k[(i + 1) % k.length]; if ((a[1] - yy) * (b[1] - yy) <= 0 && Math.abs(a[1] - b[1]) > 1e-9) x0 = Math.min(x0, a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }); if (x0 < Infinity) m = Math.max(m, x0); } return m; }
