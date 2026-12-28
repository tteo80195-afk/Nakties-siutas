// Aplinkos išdėstymas – gryna logika, plano metrai. Viskas aplink sklypą: gatvės, kvartalai, kaimynai, medžiai, žmonės, automobiliai.
import { rnd } from './augalai.js';

export const viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) { const [xi, yi] = k[i], [xj, yj] = k[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; };
export const atstumas = ([x, y], k) => { let m = Infinity; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); } return m; };
export const rezis = (k) => { const x = k.map((p) => p[0]), y = k.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

export const RUSYS = {
  miestas: { pav: 'Miesto kvartalas', gatve: 14, aukstis: [9, 17], toli: [16, 58], parkai: 0.2, zmones: 90, auto: 30, danga: 'plokstes-lauko' },
  parkas: { pav: 'Žalias miestelis', gatve: 9, aukstis: [7, 12], toli: [9, 26], parkai: 0.62, zmones: 70, auto: 14, danga: 'zole' },
  pramone: { pav: 'Pramonės rajonas', gatve: 15, aukstis: [7, 13], toli: [8, 18], parkai: 0.25, zmones: 16, auto: 22, danga: 'trinkeles', dideli: true },
};

/** Kontūras, pastumtas į lauką per t (pagal kampo pusiaukampinę, smailiems kampams ribojama). */
export function praplesk(k, t) {
  let pl = 0; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; pl += a[0] * b[1] - b[0] * a[1]; } const z = pl > 0 ? 1 : -1, n = k.length;
  return k.map((p, i) => { const a = k[(i + n - 1) % n], b = k[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, m = [(u[1] / lu + v[1] / lv) * z, -(u[0] / lu + v[0] / lv) * z], l = Math.hypot(...m) || 1; const c = Math.max(0.45, l / 2); return [p[0] + m[0] / l * t / c, p[1] + m[1] / l * t / c]; });
}

/** kontura – pastato (visų aukštų) dėmė; kliutys – kiti daugiakampiai, kurių neužstatyti. */
export function isdestyk(rusis, sklypas, kontura, seed = 1, kliutys = []) {
  const T = RUSYS[rusis] || RUSYS.miestas, f = rnd(seed * 7919 + 13), past = !kontura?.length ? [] : Array.isArray(kontura[0][0]) ? kontura : [kontura];
  let S = sklypas?.kontura?.length > 2 ? rezis(sklypas.kontura) : null; if (!S) { const r = past.length ? rezis(past.flat()) : [0, 0, 40, 30]; S = [r[0] - 18, r[1] - 18, r[2] + 18, r[3] + 18]; }
  if (past.length) { const r = rezis(past.flat()); S = [Math.min(S[0], r[0] - 3), Math.min(S[1], r[1] - 3), Math.max(S[2], r[2] + 3), Math.max(S[3], r[3] + 3)]; }
  const sal = 4.5, G = T.gatve, Q = [S[0] - sal, S[1] - sal, S[2] + sal, S[3] + sal];     // sklypo kvartalas su šaligatviu
  // kvartalų tinklelis
  const juosta = (a, b, n) => { const o = [[a, b, 0]]; let k = a, d = b; for (let i = 1; i <= n; i++) { const p1 = 62 + f() * 34, p2 = 62 + f() * 34; o.push([k - G - p1, k - G, -i], [d + G, d + G + p2, i]); k -= G + p1; d += G + p2; } return o; };
  const X = juosta(Q[0], Q[2], 5), Y = juosta(Q[1], Q[3], 5), kvartalai = [], kaimynai = [], medziai = [], krumai = [], zmones = [], auto = [], zibintai = [], suolai = [], vaga = [], takai = [], tvenkiniai = [];
  // kiemo dangos, terasos, rampos ir pastatytos mašinos: ten nei medžių, nei žmonių, nei suolų
  const kl = kliutys.filter((k) => k?.length > 2).map((k) => ({ k, r: rezis(k) })), uzimta = (x, y, t) => kl.some(({ k, r }) => x > r[0] - t && x < r[2] + t && y > r[1] - t && y < r[3] + t && (viduj([x, y], k) || atstumas([x, y], k) < t));
  const medis = (x, y, h, r, toli = false) => { if (!uzimta(x, y, 1.6) && !past.some((k) => viduj([x, y], k) || atstumas([x, y], k) < 3.2)) medziai.push({ x, y, h, rusis: r, kampas: f() * 360, toli }); };
  for (const [x0, x1, i] of X) for (const [y0, y1, j] of Y) {
    if (!i && !j) continue; const ziedas = Math.max(Math.abs(i), Math.abs(j)), arti = ziedas === 1, aikste = i === 0 && j === 1;
    const parkas = aikste || f() < T.parkai * (arti ? 1.2 : 0.7); kvartalai.push({ r: [x0, y0, x1, y1], medz: parkas ? 'zole' : 'trinkeles', ziedas });
    if (parkas) { const n = Math.round((x1 - x0) * (y1 - y0) / (arti ? 190 : 420)); for (let k = 0; k < n; k++) medis(x0 + 5 + f() * (x1 - x0 - 10), y0 + 5 + f() * (y1 - y0 - 10), 7 + f() * 7, ['liepa', 'berzas', 'pusis', 'liepa'][Math.floor(f() * 4)], !arti);
      if (arti) takai.push([[x0, (y0 + y1) / 2 - 1.5], [x1, (y0 + y1) / 2 - 1.5], [x1, (y0 + y1) / 2 + 1.5], [x0, (y0 + y1) / 2 + 1.5]]); continue; }
    const nx = T.dideli ? 1 : Math.max(1, Math.round((x1 - x0) / 34)), ny = T.dideli ? 1 : Math.max(1, Math.round((y1 - y0) / 36)), wx = (x1 - x0 - 8) / nx, wy = (y1 - y0 - 8) / ny;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      if (f() < 0.08) continue; const kaz = arti ? T.aukstis : T.toli, h = kaz[0] + (kaz[1] - kaz[0]) * Math.pow(f(), arti ? 1 : 2.2), tx = 2 + f() * 5, ty = 2 + f() * 5, w = wx - tx, g = wy - ty, sv = 0.72 + f() * 0.36, at = f();
      const o = { x: x0 + 4 + (a + 0.5) * wx, y: y0 + 4 + (b + 0.5) * wy, w, g, h, spalva: [sv, sv * (0.94 + 0.06 * at), sv * (0.86 + 0.14 * at)], ziedas }; kaimynai.push(o);
      if (!T.dideli && h > 20 && f() < 0.6) kaimynai.push({ ...o, w: w * 0.62, g: g * 0.66, h: h * (1.15 + f() * 0.3) }); // pakopa
      for (let k = 0; k < 2; k++) vaga.push({ x: o.x + (f() - 0.5) * w * 0.6, y: o.y + (f() - 0.5) * g * 0.6, z: h, w: 2 + f() * 4, g: 2 + f() * 3, h: 1.2 + f() * 1.6 });
    }
  }
  // gatvės medžiai, žibintai ir žmonės palei sklypo kvartalą ir priešingą pusę
  const ivaz = sklypas?.ivaziavimai || [], arIvaz = (x, y) => ivaz.some((v) => { const p = Array.isArray(v) ? v : v.taskas || v.pos || [1e9, 1e9]; return Math.hypot(p[0] - x, p[1] - y) < 9; });
  const krastai = [[[Q[0], Q[3]], [Q[2], Q[3]], [0, -1]], [[Q[0], Q[1]], [Q[2], Q[1]], [0, 1]], [[Q[0], Q[1]], [Q[0], Q[3]], [1, 0]], [[Q[2], Q[1]], [Q[2], Q[3]], [-1, 0]]];
  krastai.forEach(([a, b, n], kr) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor((L - 6) / 9.5)), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let i = 0; i <= k; i++) { const t = 3 + i * (L - 6) / k, x = a[0] + u[0] * t, y = a[1] + u[1] * t; if (arIvaz(x, y) || uzimta(x + n[0], y + n[1], 1.6)) continue; medis(x + n[0] * 1.3, y + n[1] * 1.3, 7 + f() * 2.2, 'liepa'); if (i % 2 === 0) zibintai.push({ x: x + n[0] * 0.7 + u[0] * 4.6, y: y + n[1] * 0.7 + u[1] * 4.6, kampas: Math.atan2(-n[1], -n[0]) * 180 / Math.PI }); }
    for (let i = 0; i < T.zmones * 0.55 * L / (2 * (Q[2] - Q[0] + Q[3] - Q[1])); i++) { const t = f() * L, g = 2.4 + f() * 1.7; if (uzimta(a[0] + u[0] * t + n[0] * g, a[1] + u[1] * t + n[1] * g, 0.4)) continue; zmones.push({ x: a[0] + u[0] * t + n[0] * g, y: a[1] + u[1] * t + n[1] * g, kampas: Math.atan2(u[1], u[0]) * 180 / Math.PI + (f() < 0.5 ? 180 : 0) + (f() - 0.5) * 20, r: Math.floor(f() * 8) }); }
    const m = Math.max(1, Math.round(T.auto / 4)); // eismas dešine puse
    for (let i = 0; i < m; i++) { const t = -40 + f() * (L + 80), pr = f() < 0.5; const uz = t < -G || t > L + G; if (!uz && (t < -1 || t > L + 1)) continue; auto.push({ x: a[0] + u[0] * t - n[0] * G * (pr ? 0.27 : 0.73), y: a[1] + u[1] * t - n[1] * G * (pr ? 0.27 : 0.73), kampas: Math.atan2(u[1], u[0]) * 180 / Math.PI + ((u[0] * -n[1] - u[1] * -n[0] > 0) === pr ? 180 : 0), r: Math.floor(f() * 4), sp: Math.floor(f() * 7) }); } });
  // aikštė priešais: vaikštantys ir suolai sklypo laisvame plote
  const vieta = (tar) => { for (let k = 0; k < 14; k++) { const p = [S[0] + 1.5 + f() * (S[2] - S[0] - 3), S[1] + 1.5 + f() * (S[3] - S[1] - 3)]; if (!past.some((q) => viduj(p, q) || atstumas(p, q) < tar) && !uzimta(p[0], p[1], Math.min(tar, 1.5))) return p; } return null; };
  for (let i = 0; i < T.zmones * 0.45; i++) { const p = vieta(1.2); if (!p) break; const kam = f() * 360; zmones.push({ x: p[0], y: p[1], kampas: kam, r: Math.floor(f() * 8) }); if (f() < 0.35 && !uzimta(p[0] + 0.8, p[1] + 0.35, 0.4)) zmones.push({ x: p[0] + 0.8, y: p[1] + 0.35, kampas: kam + 160, r: 8 + Math.floor(f() * 4) }); }
  const lm = (S[2] - S[0]) * (S[3] - S[1]) / (rusis === 'pramone' ? 1200 : rusis === 'parkas' ? 130 : 320);
  for (let i = 0; i < Math.min(90, lm); i++) { const p = vieta(4.5); if (!p || arIvaz(...p) || medziai.some((q) => Math.hypot(q.x - p[0], q.y - p[1]) < 4.5)) continue; medis(p[0], p[1], 6 + f() * 5, ['berzas', 'liepa', 'berzas', 'pusis'][Math.floor(f() * 4)]); }
  for (let i = 0; i < Math.min(16, lm / 2); i++) { const p = vieta(3); if (p && !medziai.some((q) => Math.hypot(q.x - p[0], q.y - p[1]) < 1.6)) suolai.push({ x: p[0], y: p[1], kampas: Math.floor(f() * 4) * 90 }); }
  const nesikerta = []; for (const a of auto) if (!nesikerta.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < 6.2)) nesikerta.push(a);
  return { rusis, sklypas: S, kvartalas: Q, gatve: G, danga: T.danga, kvartalai, kaimynai, vaga, medziai, krumai, zmones, auto: nesikerta, zibintai, suolai, takai, tvenkiniai };
}

/** Modelio (pastato koordinatėmis) vietos, kur aplinka nieko nestato: „sklypas.uzimta“ ir visi „aplinka“ sluoksnio daiktai. */
export function modelioKliutys(m) {
  const o = [...(m?.sklypas?.uzimta || [])], ras = new Set();
  for (const e of m?.elementai || []) { if (e.sluoksnis !== 'aplinka' || e.rusis === 'zmogus') continue;
    for (const [dx, dy, , dk = 0] of e.kartoti || [[0, 0, 0]]) { const x = (e.pos?.[0] || 0) + dx, y = (e.pos?.[1] || 0) + dy; let k = null;
      if (e.kontura?.length > 2) k = e.kontura.map((p) => [p[0] + x, p[1] + y]);
      else if (e.kelias?.length > 1) { const w = (e.dydis?.[0] || 0) / 2 + 0.05, r = rezis(e.kelias); k = [[r[0] - w + x, r[1] - w + y], [r[2] + w + x, r[1] - w + y], [r[2] + w + x, r[3] + w + y], [r[0] - w + x, r[3] + w + y]]; }
      else if (e.dydis) { const a = ((e.kampas || 0) + dk) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), L = e.dydis[0] / 2, G = e.dydis[1] / 2; k = [[-L, -G], [L, -G], [L, G], [-L, G]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); }
      if (!k) continue; const r = rezis(k), z = r.map((q) => Math.round(q)).join(); if (ras.has(z) || (r[2] - r[0]) * (r[3] - r[1]) < 0.3) continue; ras.add(z); o.push(k); } }
  return o;
}

/** Angos sklypo plokštėse: baseinų duobės ir rūsys. Imama tik tai, kas telpa po pirmu aukštu; persidengiančios sujungiamos. */
export function duobes(m) {
  const pirmas = (m?.aukstai || []).find((a) => a.nr >= 0), rus = (m?.aukstai || []).filter((a) => a.nr < 0 && a.kontura?.length > 2); if (!pirmas?.kontura) return [];
  const po = (k) => k.every((p) => viduj(p, pirmas.kontura) || atstumas(p, pirmas.kontura) < 0.6), st = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], o = [];
  const didelis = rus.sort((a, b) => { const r = rezis(a.kontura), q = rezis(b.kontura); return (q[2] - q[0]) * (q[3] - q[1]) - (r[2] - r[0]) * (r[3] - r[1]); })[0]; if (didelis && po(didelis.kontura)) o.push(didelis.kontura);
  const kertasi = (a, b) => { const p = rezis(a), q = rezis(b); return p[0] < q[2] + 0.02 && p[2] > q[0] - 0.02 && p[1] < q[3] + 0.02 && p[3] > q[1] - 0.02; };
  for (let k of m.sklypas?.duobes || []) { for (let i = 0; i < o.length; i++) if (k && kertasi(k, o[i])) { if (o[i] === didelis?.kontura) { if (k.every((p) => viduj(p, o[i]))) k = null; else { const b = st(rezis([...k, ...o[i]])); k = po(b) ? b : null; if (k) { o.splice(i, 1); i = -1; } } } else { const b = st(rezis([...k, ...o[i]])); k = b; o.splice(i, 1); i = -1; } } if (k) o.push(k); }
  return o;
}
