// Kurią patalpą rodyti „Viduje“ ir kur atsistoti. Grynos funkcijos (be 3D), kad veiktų ir Node testuose.
import { plotas, centras, dezute, viduje, atstumasIkiKrasto } from './geom.js';
import { aukstoRaktas, kopijosAukste } from './modelis.js';

const TARNYB = /techn|wc|tualet|san\.? ?mazg|laiptin|lift|sand[eė]liuk|[sš]acht|korid|prie[sš]kamb|tamb|elektr|serverin|vandentiek|v[eė]din|branduol|evakuac/i;
const DAIKTAI = new Set(['baldas', 'iranga', 'suolas', 'baseinas', 'automobilis', 'krosnis', 'zmogus', 'medis', 'vieta']);
const vieta = (e) => e.pos || e.kelias?.[0] || (e.kontura ? centras(e.kontura) : null);

function irengta(m, z, a) {
  let n = 0;
  for (const e of m.elementai) {
    if (!DAIKTAI.has(e.rusis)) continue; const p = vieta(e); if (!p) continue;
    for (const [, [dx = 0, dy = 0]] of kopijosAukste(m, e, a)) if (viduje([p[0] + dx, p[1] + dy], z.kontura) && ++n >= 3) return true;
  }
  return false;
}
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
/** Durys, prie kurių stovint patalpa matosi geriausiai: vaizdo į centrą neužstoja kolona. Grąžina [x, y] arba null. */
export function geriausiosDurys(m, a, k) {
  const c = centras(k), kol = [], du = [];
  for (const e of m.elementai) {
    if (e.rusis !== 'durys' && e.rusis !== 'vartai' && e.rusis !== 'kolona') continue; const p = vieta(e); if (!p) continue;
    for (const [, [dx = 0, dy = 0]] of kopijosAukste(m, e, a)) { const q = [p[0] + dx, p[1] + dy]; if (e.rusis === 'kolona') { if (viduje(q, k)) kol.push(q); } else if (atstumasIkiKrasto(q, k) < 0.45) du.push(q); }
  }
  let ger = null, b = -1;
  for (const q of du) {
    const L = Math.hypot(c[0] - q[0], c[1] - q[1]); if (L < 1) continue; const u = [(c[0] - q[0]) / L, (c[1] - q[1]) / L]; let laisva = 12;
    for (const s of kol) { const v = [s[0] - q[0], s[1] - q[1]], t = v[0] * u[0] + v[1] * u[1], sk = Math.abs(v[0] * u[1] - v[1] * u[0]); if (t > 0 && sk < 0.5 + t * 0.3) laisva = Math.min(laisva, t); }
    const verte = laisva * 3 + Math.min(L, 30); if (verte > b + 1e-6) { b = verte; ger = q; }
  }
  return ger;
}
/** Kur pradėti pjūvį (0–1 pagal ašį): per vidurį, o jei ten tarpas tarp bokštų – per didžiausio bokšto centrą. */
export function pjuvioVieta(m, asis) {
  const i = asis === 'x' ? 0 : 1, virs = m.aukstai.filter((a) => a.nr >= 0 && !a.stogas), K = (virs.length ? virs : m.aukstai).map((a) => a.kontura), D = m.aukstai.map((a) => dezute(a.kontura));
  const n = Math.min(...D.map((d) => (i ? d.y0 : d.x0))), x = Math.max(...D.map((d) => (i ? d.y1 : d.x1))), v = (n + x) / 2, kerta = (k) => { const q = dezute(k); return i ? q.y0 + 1 < v && q.y1 - 1 > v : q.x0 + 1 < v && q.x1 - 1 > v; };
  if (!(x > n) || K.filter(kerta).length >= K.length / 2) return 0.5; const d = dezute(K.slice().sort((a, b) => plotas(b) - plotas(a))[0]);
  return Math.min(0.95, Math.max(0.05, ((i ? d.cy : d.cx) - n) / (x - n)));
}
