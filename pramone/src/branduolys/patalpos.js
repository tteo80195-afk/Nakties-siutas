// Kurią patalpą rodyti „Viduje“ ir kur atsistoti. Grynos funkcijos (be 3D), kad veiktų ir Node testuose.
import { vidausKamera } from '../vidus/kamera.js';
import { plotas, centras, dezute, viduje, atstumasIkiKrasto } from './geom.js';
import { aukstoRaktas, kopijosAukste } from './modelis.js';
import { profilis } from './profiliai.js';

const TARNYB = /techn|wc|tualet|san\.? ?mazg|laiptin|lift|sand[eė]liuk|[sš]acht|korid|prie[sš]kamb|tamb|elektr|serverin|vandentiek|v[eė]din|branduol|evakuac/i;
const DAIKTAI = new Set(['baldas', 'iranga', 'suolas', 'baseinas', 'automobilis', 'krosnis', 'zmogus', 'medis', 'vieta']);
const vieta = (e) => e.pos || e.kelias?.[0] || (e.kontura ? centras(e.kontura) : null);

const vietuKes = new WeakMap(); // modelis → aukštas → visų jo daiktų vietos (kiekvienas aukštas perrenkamas tik kartą)
function daiktuVietos(m, a) {
  let k = vietuKes.get(m); if (!k) vietuKes.set(m, (k = new Map())); let v = k.get(a.id); if (v) return v; k.set(a.id, (v = []));
  for (const e of m.elementai) { if (!DAIKTAI.has(e.rusis)) continue; const p = vieta(e); if (p) for (const [, [dx = 0, dy = 0]] of kopijosAukste(m, e, a)) v.push([p[0] + dx, p[1] + dy]); }
  return v;
}
function irengta(m, z, a) { let n = 0; for (const p of daiktuVietos(m, a)) if (viduje(p, z.kontura) && ++n >= 3) return true; return false; }
/** Didžiausia verta parodyti patalpa: antžeminė, ne techninė, su baldais ar įranga. aukstas – ieškoti tik jame. */
export function didziausiaPatalpa(m, aukstas = null) {
  const f = aukstas == null ? null : aukstoRaktas(m, aukstas), eil = [], vidus = m.zonos.some((z) => !z.lauke && z.kontura); // atviroje aikštelėje – lauko zona
  for (const z of m.zonos) {
    if (z.lauke && vidus) continue; if (!z.kontura) continue; const a = aukstoRaktas(m, z.aukstas); if (!a || a.stogas || (f && a !== f)) continue;
    eil.push({ z, a, A: plotas(z.kontura), r: TARNYB.test(`${z.paskirtis} ${z.pav || ''}`) ? 2 : a.nr < 0 && !f ? 1 : 0 });
  }
  if (!eil.length) return null; const r = Math.min(...eil.map((q) => q.r)), k = eil.filter((q) => q.r === r).sort((p, q) => (Math.abs(p.A - q.A) > 0.5 ? q.A - p.A : p.a.nr - q.a.nr));
  const maza = k[0].A * 0.25, matyta = new Map(); // vienodi aukštai tikrinami kartą
  for (const q of k) { if (q.A < maza) break; const id = `${q.z.paskirtis}|${Math.round(q.A)}`; if ((matyta.get(id) || 0) >= 2) continue; matyta.set(id, (matyta.get(id) || 0) + 1); if (irengta(m, q.z, q.a)) return q.z; }
  return k[0].z;
}
const GRAZU = /apžvalg|penthaus|žiemos sod|dangaus sod|teras|atrium|vestibiul|priimam|baseinų sal|poilsio|restoran|kavin|viešbučio|svetain|sporto|orlaiv|gamyb|remonto|skaitykl|biuras|garin|saun/i;
/** Kelios gražiausios pastato vietos „Viduje“ sąrašo viršui: tipo nurodytos (`m.vaizdoTaskai`) arba skirtingos patalpos, kuriose yra ką pamatyti. → [{ pav, zona, aukstas }] */
export function graziausiVaizdai(m, kiek = 4) {
  const yra = new Map(m.zonos.map((z) => [z.id, z])); if (m.vaizdoTaskai?.length) return m.vaizdoTaskai.filter((t) => yra.has(t.zona)).slice(0, kiek);
  const d = didziausiaPatalpa(m); if (!d) return []; const raktas = (z) => String(z.pav || z.paskirtis).replace(/[\d.()]+.*$/, '').trim().toLowerCase(), v = [d], buvo = new Set([raktas(d)]), eil = new Map();
  for (const z of m.zonos) { const k = raktas(z); if (z.lauke || !z.kontura || buvo.has(k) || TARNYB.test(`${z.paskirtis} ${z.pav || ''}`)) continue; const a = aukstoRaktas(m, z.aukstas); if (!a || a.stogas || a.nr < 0) continue; const b = (GRAZU.test(z.pav || '') ? 1000 : 0) + Math.min(250, plotas(z.kontura)) + a.nr * 0.5; if (!(eil.get(k)?.b >= b)) eil.set(k, { z, a, b }); }
  for (const q of [...eil.values()].sort((p, q) => q.b - p.b)) { if (v.length >= kiek) break; if (q.b >= 1000 && irengta(m, q.z, q.a)) v.push(q.z); }
  return v.length < 2 ? [{ pav: d.pav || null, zona: d.id, aukstas: d.aukstas, paskirtis: d.paskirtis }] : v.map((z) => ({ pav: z.pav || null, zona: z.id, aukstas: z.aukstas, paskirtis: z.paskirtis }));
}
const UZSTOJA = new Set(['kolona', 'siena', 'pertvara', 'baldas', 'iranga', 'automobilis', 'krosnis', 'medis', 'liftas', 'laiptai', 'durys', 'zmogus']);
const RODYTI = new Set(['baldas', 'iranga', 'automobilis', 'krosnis', 'baseinas', 'medis', 'langas']);
const SVARBU = /virtuv|lova|registrat|priem|baras|baro|staklės|stakles|robot|lektuv|traktor/i;
/** Patalpos daiktai plane: stačiakampiai { x, y, w, h, c, s } su aukščiu virš grindų (nuo–iki). */
function daiktai(m, z, a) {
  const d = dezute(z.kontura), o = [];
  for (const e of m.elementai) {
    if (!UZSTOJA.has(e.rusis) && !RODYTI.has(e.rusis)) continue; const p = vieta(e); if (!p) continue;
    let [w, h, H] = e.dydis || (e.rusis === 'automobilis' ? [4.6, 1.9, 1.5] : [0.4, 0.4, 3]), z0 = (e.pos?.[2] ?? e.kelias?.[0]?.[2] ?? a.z) - a.z, cx = p[0], cy = p[1];
    if (e.kelias) { if (e.rusis !== 'kolona') continue; const q = profilis(e.profilis); w = h = q ? Math.max(q.h, q.b) : 0.4; H = Math.abs(e.kelias.at(-1)[2] - e.kelias[0][2]); } else if (e.kontura) { const q = dezute(e.kontura); w = q.w; h = q.h; cx = q.cx; cy = q.cy; H = e.storis || e.dydis?.[2] || 0.1; }
    if (w * h > 0.3 * Math.max(60, d.w * d.h)) continue; // visą salę gaubiantys modeliai
    for (const [, q] of kopijosAukste(m, e, a)) {
      const [dx = 0, dy = 0, dz = 0, kk = 0] = q, x = cx + dx, y = cy + dy, R = Math.hypot(w, h) / 2; if (x + R < d.x0 || x - R > d.x1 || y + R < d.y0 || y - R > d.y1) continue;
      const t = (((e.kampas || 0) + kk) * Math.PI) / 180, n = z0 + (e.pos && !e.kontura ? dz % Math.max(a.h, 0.1) : 0); o.push({ x, y, w: w / 2, h: h / 2, c: Math.cos(t), s: Math.sin(t), nuo: Math.max(0, n), iki: Math.max(0, n) + H, r: e.rusis, m: e.modelis || e.rusis });
    }
  }
  return o;
}
const lok = (q, x, y) => { const dx = x - q.x, dy = y - q.y; return [dx * q.c + dy * q.s, -dx * q.s + dy * q.c]; };
function ikiDezes(q, x, y, ux, uy) { // spindulio atstumas iki pasukto stačiakampio
  const [px, py] = lok(q, x, y), vx = ux * q.c + uy * q.s, vy = -ux * q.s + uy * q.c; let a = 0, b = Infinity;
  for (const [p, v, r] of [[px, vx, q.w], [py, vy, q.h]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(p) > r) return Infinity; continue; } const t1 = (-r - p) / v, t2 = (r - p) / v; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); }
  return a <= b ? a : Infinity;
}
/** Zonos kamera nurodyta ranka: pakeitus matmenis, ten gali atsidurti kolona – tada atsitraukiama iki 0,4 m nuo jos paviršiaus. */
function salinNuoKolonu(m, a, is) {
  let [x, y] = is; const G = 0.4;
  for (const e of m.elementai) if (e.rusis === 'kolona' && e.pos && e.dydis) for (const [, [dx = 0, dy = 0, , kk = 0]] of kopijosAukste(m, e, a)) {
    const t = (((e.kampas || 0) + kk) * Math.PI) / 180, q = { x: e.pos[0] + dx, y: e.pos[1] + dy, c: Math.cos(t), s: Math.sin(t) }; let [u, v] = lok(q, x, y); const w = e.dydis[0] / 2 + G, h = e.dydis[1] / 2 + G;
    if (Math.abs(u) >= w || Math.abs(v) >= h) continue; if (w - Math.abs(u) < h - Math.abs(v)) u = (u < 0 ? -1 : 1) * w; else v = (v < 0 ? -1 : 1) * h; x = q.x + u * q.c - v * q.s; y = q.y + u * q.s + v * q.c;
  }
  return [x, y];
}
/** Kur atsistoti ir kur žiūrėti, kad patalpa matytųsi geriausiai: → { is: [x, y], i: [x, y], laisva } arba null.
 *  Zona gali turėti savo `kamera`. Kitaip iš durų ir pasienio vietų leidžiami spinduliai: vertinamas matomas gylis, matomi daiktai, laisvas priekis; prie durų – pirmenybė. */
export function ziurosTaskas(m, a, z) {
  if (z.kamera) return { zemyn: plotas(z.kontura) <= 60 ? -0.15 : -0.06, ...z.kamera, is: salinNuoKolonu(m, a, z.kamera.is), laisva: Infinity, sava: true };
  // mažame kambaryje svarbiausia, kad į kadrą tilptų baldai (vidus/kamera.js); didelėje salėje – kad matytųsi toli ir neužstotų kolonos
  if (plotas(z.kontura) <= 60) { const q = vidausKamera(m, z); if (q) return { is: q.taskas, i: q.i, zemyn: q.zemyn, laisva: Math.hypot(q.i[0] - q.taskas[0], q.i[1] - q.taskas[1]) }; }
  const k = z.kontura, A = plotas(k), c0 = centras(k), D = daiktai(m, z, a), akys = 1.62, N = 72, kand = [], itr = A > 150 ? 1.2 : 0.7;
  const kliutys = D.filter((q) => UZSTOJA.has(q.r) && q.iki > akys - 0.3 && q.nuo < akys + 0.3 && q.r !== 'durys'), grindys = D.filter((q) => q.nuo < 1.8 && q.iki > 0.05 && !['langas', 'durys'].includes(q.r) || q.r === 'baseinas'), matomi = D.filter((q) => RODYTI.has(q.r) && viduje([q.x, q.y], q.r === 'langas' ? k.map((p) => [p[0] + Math.sign(p[0] - c0[0]) * 0.5, p[1] + Math.sign(p[1] - c0[1]) * 0.5]) : k)).slice(0, 500);
  for (const e of m.elementai) if (e.rusis === 'durys' || e.rusis === 'vartai') { const p = vieta(e); if (p) for (const [, [dx = 0, dy = 0]] of kopijosAukste(m, e, a)) { const q = [p[0] + dx, p[1] + dy]; if (atstumasIkiKrasto(q, k) < 0.45) for (const g of [0.85, 1.4]) { const L = Math.hypot(c0[0] - q[0], c0[1] - q[1]) || 1; kand.push([q[0] + ((c0[0] - q[0]) / L) * g, q[1] + ((c0[1] - q[1]) / L) * g, 1.5]); } } }
  const vietu = Math.max(4, Math.ceil(36 / k.length));
  for (let i = 0; i < k.length; i++) { const p = k[i], q = k[(i + 1) % k.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.2) continue; const nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, n = Math.min(vietu, Math.ceil(L / 0.8)); for (let j = 0; j < n; j++) { const t = n === 1 ? 0.5 : (itr + ((L - 2 * itr) * j) / (n - 1)) / L; if (t < 0 || t > 1) continue; for (const zn of [1, -1]) kand.push([p[0] + (q[0] - p[0]) * t + nx * itr * zn, p[1] + (q[1] - p[1]) * t + ny * itr * zn, 0]); } }
  let ger = null;
  for (const [x, y, b] of kand.slice(0, 160)) {
    if (!viduje([x, y], k) || atstumasIkiKrasto([x, y], k) < 0.4) continue; if (grindys.some((q) => { const [u, v] = lok(q, x, y); return Math.abs(u) < q.w + 0.35 && Math.abs(v) < q.h + 0.35; })) continue;
    const r = new Float64Array(N); for (let i = 0; i < N; i++) { const t = (i / N) * 2 * Math.PI, ux = Math.cos(t), uy = Math.sin(t); let g = 40; for (let j = 0; j < k.length; j++) { const p = k[j], q = k[(j + 1) % k.length], ex = q[0] - p[0], ey = q[1] - p[1], de = ux * ey - uy * ex; if (Math.abs(de) < 1e-9) continue; const s = ((p[0] - x) * ey - (p[1] - y) * ex) / de, w = ((p[0] - x) * uy - (p[1] - y) * ux) / de; if (s > 0 && w >= 0 && w <= 1) g = Math.min(g, s); } r[i] = g; }
    for (const q of kliutys) { const dx = q.x - x, dy = q.y - y, R = Math.hypot(q.w, q.h), L = Math.hypot(dx, dy), t0 = Math.atan2(dy, dx), pl = L > R ? Math.asin(R / L) : Math.PI, i0 = Math.ceil(((t0 - pl) / (2 * Math.PI)) * N), i1 = Math.floor(((t0 + pl) / (2 * Math.PI)) * N); for (let i = i0; i <= i1; i++) { const n = ((i % N) + N) % N, t = (n / N) * 2 * Math.PI, g = ikiDezes(q, x, y, Math.cos(t), Math.sin(t)); if (g < r[n]) r[n] = g; } }
    const mt = matomi.map((q) => { const dx = q.x - x, dy = q.y - y, L = Math.hypot(dx, dy); return { q, L, t: Math.atan2(dy, dx) }; }).filter(({ q, L, t }) => L > 1.2 && L < 24 && r[((Math.round((t / (2 * Math.PI)) * N) % N) + N) % N] > L - Math.max(q.w, q.h) - 0.5);
    for (let i = 0; i < N; i += 2) {
      let s = 0, arti = 40, sonas = 40; for (let j = -6; j <= 6; j++) { const g = r[(i + j + N) % N]; s += Math.sqrt(Math.min(g, 20) / 20); if (Math.abs(j) <= 2) arti = Math.min(arti, g); else sonas = Math.min(sonas, g); }
      const t = (i / N) * 2 * Math.PI, rusys = new Map(); let ido = 0; for (const e of mt) { let d = Math.abs(e.t - t) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.52) continue; const n = rusys.get(e.q.m) || 0; rusys.set(e.q.m, n + 1); ido += (n ? 0.12 : 1) * (/virtuv/i.test(e.q.m) ? 3.5 : SVARBU.test(e.q.m) ? 2 : e.q.r === 'langas' ? 1.5 : 1) * (1.2 - 1.6 * d * d - (e.L < 2 ? 0.35 : 0)); }
      const v = (s / 13) * 9 + Math.min(9, ido) + b - (arti < 2.5 ? (2.5 - arti) * 3 + 1.5 : 0) - (arti < 5 && A > 60 ? 1.5 : 0) - (sonas < 0.9 ? 1.5 : 0);
      if (!ger || v > ger.v + 1e-9) ger = { v, is: [x, y], i: [x + Math.cos(t) * 5, y + Math.sin(t) * 5], laisva: arti };
    }
  }
  // žvilgsnis kiek žemyn: mažame kambaryje kitaip pusę kadro užima lubos, o baldai lieka po valdymo juosta
  return ger && { is: ger.is, i: ger.i, laisva: ger.laisva, zemyn: -Math.min(0.2, Math.max(0.05, 0.85 / Math.max(3, ger.laisva))) };
}
/** Per vidurį, o jei ten tarpas tarp bokštų – per didžiausio bokšto centrą. */
function perVidury(m, asis) {
  const i = asis === 'x' ? 0 : 1, virs = m.aukstai.filter((a) => a.nr >= 0 && !a.stogas), K = (virs.length ? virs : m.aukstai).map((a) => a.kontura), D = m.aukstai.map((a) => dezute(a.kontura));
  const n = Math.min(...D.map((d) => (i ? d.y0 : d.x0))), x = Math.max(...D.map((d) => (i ? d.y1 : d.x1))), v = (n + x) / 2, kerta = (k) => { const q = dezute(k); return i ? q.y0 + 1 < v && q.y1 - 1 > v : q.x0 + 1 < v && q.x1 - 1 > v; };
  if (!(x > n) || K.filter(kerta).length >= K.length / 2) return 0.5; const d = dezute(K.slice().sort((a, b) => plotas(b) - plotas(a))[0]);
  return Math.min(0.95, Math.max(0.05, ((i ? d.cy : d.cx) - n) / (x - n)));
}
/** Kur pradėti pjūvį (0–1 pagal ašį): ten, kur perpjaunama daugiausia įdomių patalpų ir už pjūvio jos dar gilios, o ne išilgai sienos ar koridoriaus. */
export function pjuvioVieta(m, asis) {
  if (m.pjuvis?.[asis]) return m.pjuvis[asis]; // tipas pats žino geriausią vietą (angare – prieš orlaivių nosis)
  if (m.tipas !== 'daugiabutis' && m.tipas !== 'pirtis' && m.tipas !== 'hangaras') return perVidury(m, asis); // bokšte įdomiausia šerdis su liftais, parkinge – vidurys
  const i = asis === 'x' ? 0 : 1, D = m.aukstai.map((a) => dezute(a.kontura)), n = Math.min(...D.map((d) => (i ? d.y0 : d.x0))), x = Math.max(...D.map((d) => (i ? d.y1 : d.x1))); if (!(x > n)) return 0.5;
  const virs = m.aukstai.filter((a) => a.nr >= 0 && !a.stogas).sort((a, b) => a.z - b.z), kurie = new Set((virs.length ? [virs[0], virs[Math.min(1, virs.length - 1)], virs[virs.length >> 1]] : m.aukstai).map((a) => a.id)), P = [];
  for (const z of m.zonos) { if (z.lauke || !z.kontura) continue; const a = aukstoRaktas(m, z.aukstas); if (!a || !kurie.has(a.id)) continue; const q = dezute(z.kontura), t = TARNYB.test(`${z.paskirtis} ${z.pav || ''}`); P.push(i ? [q.y0, q.y1, q.w, t] : [q.x0, q.x1, q.h, t]); }
  let ger = [0.5, -Infinity];
  for (let k = 0; k <= 22; k++) { const f = 0.5 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.02, v = n + (x - n) * f; let s = 0; for (const [lo, hi, w, t] of P) if (v > lo + 0.8 && v < hi - 0.15) s += w * Math.min(1, (v - lo) / 3) * (t ? 0.15 : 1); s *= 1 - Math.abs(f - 0.5) * 0.5; if (s > ger[1] * 1.03 + 1e-6 || ger[1] === -Infinity) ger = [f, s]; }
  return ger[0];
}
