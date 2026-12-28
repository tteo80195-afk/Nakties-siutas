// Buto jaukumas: pakabinamas šviestuvas virš stalo, paveikslai virš sofos ir lovos, užuolaidos – ir žiūrėjimo taškas, iš kurio matyti baldai, o ne tuščias kampas.
// Gryna logika: patalpos [{id, k|grynas}], daiktai [{modelis, c, dydis, kampas, zona?}] pasaulio koordinatėmis. Daikto nugara – vietinė −x.
import { r3, plotas, viduje, ikiKonturo, remai } from '../bokstas/geom.js';

const kryptis = (k) => { const f = ((k || 0) * Math.PI) / 180; return [Math.cos(f), Math.sin(f)]; };
const kont = (q) => q.grynas || q.k;
const SVORIS = { 'virtuves-spinteles': 4, 'v-virtuve': 4, sofa: 3, 'sofa-lova': 3, 'sofu-grupe': 4, 'v-sofa': 3, 'valgomojo-stalas': 3, lova: 4, 'v-lova': 4, televizorius: 1.5, 'v-tv': 1.5, 'pakabinamas-sviestuvas': 1, paveikslas: 1, saldytuvas: 1, vonia: 2, 'v-vonia': 2, kilimas: 0.6, 'sviestuvas-linija': 0.1, kasa: 4, 'saldymo-vitrina': 3, prekystalis: 3, 'prekiu-lentyna': 1, 'vitrinos-ekspozicija': 1.5, 'kavines-baras': 4, 'kavines-stalas': 1.5 };
const kabo = (e) => e.nuoLubu || e.z;

/** Atstumas nuo taško iki daikto stačiakampio plane (0 – viduje). */
function ikiDaikto(p, e) { const [x, y] = kryptis(e.kampas), dx = p[0] - e.c[0], dy = p[1] - e.c[1]; return Math.hypot(Math.max(0, Math.abs(dx * x + dy * y) - e.dydis[0] / 2), Math.max(0, Math.abs(-dx * y + dy * x) - e.dydis[1] / 2)); }

/**
 * Prideda smulkmenas prie jau sustatytų baldų. langai – [{a, b, zona, h, sill}] (pasirinktinai); uzimtaSiena(p) – ar siena toje vietoje netinka paveikslui (stiklas, durys).
 */
export function papuosk(patalpos, daiktai, { langai = [], uzimtaSiena = () => false } = {}) {
  const Z = new Map(patalpos.map((q) => [q.id, q])), nauji = [], kur = (e) => (e.zona ? Z.get(e.zona) : patalpos.find((q) => viduje(kont(q), e.c[0], e.c[1])));
  for (const e of daiktai) {
    if (e.modelis === 'valgomojo-stalas') { nauji.push({ modelis: 'pakabinamas-sviestuvas', rusis: 'sviestuvas', zona: e.zona, c: e.c, dydis: [0.46, 0.46, 1.05], nuoLubu: 1.05, kampas: 0 }); continue; }
    if (!['sofa', 'sofa-lova', 'lova'].includes(e.modelis)) continue; const q = kur(e); if (!q) continue;
    // siena už nugaros
    const [x, y] = kryptis(e.kampas), k = kont(q); let g = null;
    for (let i = 0; i < k.length; i++) {
      const a = k[i], b = k[(i + 1) % k.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; if (Math.abs(t[0] * x + t[1] * y) > 0.05) continue;
      const d = (e.c[0] - a[0]) * x + (e.c[1] - a[1]) * y, s = (e.c[0] - a[0]) * t[0] + (e.c[1] - a[1]) * t[1]; if (d > 0 && d - e.dydis[0] / 2 < 0.35 && s > 0.6 && s < L - 0.6 && (!g || d < g.d)) g = { d };
    }
    if (!g) continue; const c = [r3(e.c[0] - x * (g.d - 0.03)), r3(e.c[1] - y * (g.d - 0.03))], pl = e.modelis === 'lova' && e.dydis[1] < 1.2 ? 0.7 : 1.1;
    if ([-0.5, 0, 0.5].some((s) => uzimtaSiena([c[0] - y * s * pl, c[1] + x * s * pl]))) continue;
    nauji.push({ modelis: 'paveikslas', zona: q.id, c, dydis: [0.04, pl, 0.7], z: 1.3, kampas: e.kampas });
  }
  for (const w of langai) {
    const q = Z.get(w.zona); if (!q || !/svet|mieg/.test(q.paskirtis)) continue; const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), t = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], k = kont(q), m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    const n = [[-t[1], t[0]], [t[1], -t[0]]].find((v) => viduje(k, m[0] + v[0] * 0.7, m[1] + v[1] * 0.7)); if (!n) continue; let iki = 0; while (iki < 0.6 && !viduje(k, m[0] + n[0] * iki, m[1] + n[1] * iki)) iki += 0.02;
    for (const s of [-1, 1]) { const u = s * (L / 2 + 0.02), c = [r3(m[0] + t[0] * u + n[0] * (iki + 0.07)), r3(m[1] + t[1] * u + n[1] * (iki + 0.07))], kampas = Math.round((Math.atan2(n[1], n[0]) * 180) / Math.PI + 360) % 360, e = { modelis: 'uzuolaida', zona: q.id, c, dydis: [0.1, 0.5, 2.45], kampas };
      if (viduje(k, c[0] + t[0] * 0.24, c[1] + t[1] * 0.24) && viduje(k, c[0] - t[0] * 0.24, c[1] - t[1] * 0.24) && !daiktai.some((d) => d.dydis[2] > 0.6 && ikiDaikto(c, d) < 0.2)) nauji.push(e); }
  }
  daiktai.push(...nauji); return nauji.length;
}

/**
 * Žiūrėjimo taškas patalpai: { is:[x,y], i:[x,y] } – kur stovėti ir į ką žiūrėti, kad kadre būtų kuo daugiau svarbių baldų. null, kai baldų nėra.
 */
export function ziurejimoTaskas(q, daiktai, kolonos = []) {
  const k = kont(q), D = daiktai.filter((e) => (e.zona ? e.zona === q.id : viduje(k, e.c[0], e.c[1]))); if (!D.length) return null;
  const r = remai(k), zing = Math.max(0.4, Math.sqrt(plotas(k) / 90)), tikri = D.filter((e) => !kabo(e) && e.dydis[2] > 0.1), sk = {}, T = D.map((e) => ({ e, w: (SVORIS[e.modelis] || 0.7) / (sk[e.modelis] = (sk[e.modelis] || 0) + 1) })).filter((t) => t.w > 0.05), A = plotas(k), tarp = A > 60 ? 0.9 : 0.3, P = Math.cos((26 * Math.PI) / 180);
  for (const c of kolonos) if (viduje(k, c[0], c[1]) || ikiKonturo(k, c[0], c[1]) < c[2]) tikri.push({ modelis: 'kolona', c, dydis: [c[2], c[2], 3], kampas: 0 });   // kolonos užstoja vaizdą
  const auksti = tikri.filter((e) => e.dydis[2] > 1.4), uzstota = (p, e, d) => auksti.some((o) => { if (o === e) return false; for (let s = 0.3; s < d - 0.4; s += 0.3) if (ikiDaikto([p[0] + ((e.c[0] - p[0]) * s) / d, p[1] + ((e.c[1] - p[1]) * s) / d], o) < 0.05) return true; return false; });
  let g = null;
  for (let x = r.x0 + 0.35; x < r.x1; x += zing) for (let y = r.y0 + 0.35; y < r.y1; y += zing) {
    const p = [x, y]; if (!viduje(k, x, y) || ikiKonturo(k, x, y) < 0.32 || tikri.some((e) => ikiDaikto(p, e) < Math.max(tarp, e.dydis[2] > 1.2 ? 0.55 : 0.3))) continue;
    const mat = T.map(({ e, w }) => { const dx = e.c[0] - x, dy = e.c[1] - y, d = Math.hypot(dx, dy); return d < 1.1 || [0.35, 0.65, 0.9].some((s) => !viduje(k, x + dx * s, y + dy * s)) || uzstota(p, e, d) ? null : { u: [dx / d, dy / d], w: w * Math.min(1, d / 2.8) ** 1.5 * Math.min(1, 7 / d) }; }).filter(Boolean);
    // aukštas ar platus daiktas prie pat akių užima pusę kadro
    const arti = tikri.filter((e) => e.dydis[2] > 0.6 && ikiDaikto(p, e) < (e.modelis === 'kavines-baras' ? 2.2 : e.dydis[2] > 1.2 || SVORIS[e.modelis] >= 3 ? 1.3 : 0.7)).map((e) => { const d = Math.hypot(e.c[0] - x, e.c[1] - y) || 1; return [(e.c[0] - x) / d, (e.c[1] - y) / d]; });
    // aukštas daiktas (šaldymo vitrina, spinta) užstoja ir šonu – iš šono tikrinami abu jo galai ir vidurys
    for (const e of tikri) if (e.dydis[2] > 1.8 && e.modelis !== 'kolona' && ikiDaikto(p, e) < 3) { const [kx, ky] = kryptis(e.kampas), sonu = Math.abs((x - e.c[0]) * kx + (y - e.c[1]) * ky) > e.dydis[0] / 2; if (!sonu && ikiDaikto(p, e) > 1.3) continue; for (const t of [-0.5, 0, 0.5]) { const dx = e.c[0] + kx * e.dydis[0] * t - x, dy = e.c[1] + ky * e.dydis[0] * t - y, d = Math.hypot(dx, dy) || 1; if (d < 3.4) arti.push([dx / d, dy / d]); } }
    for (let j = 0; j < 24; j++) { const f = (j * Math.PI) / 12, u = [Math.cos(f), Math.sin(f)], s = mat.reduce((a, m) => { const c = m.u[0] * u[0] + m.u[1] * u[1]; return a + (c > P ? m.w * (0.35 + (0.65 * (c - P)) / (1 - P)) : 0); }, 0) * (arti.some((a) => a[0] * u[0] + a[1] * u[1] > 0.6) ? 0.35 : 1); if (s > 0 && (!g || s > g.s + 1e-9)) g = { s, p, u }; }
  }
  return g && { is: g.p.map(r3), i: [r3(g.p[0] + g.u[0] * 2), r3(g.p[1] + g.u[1] * 2)] };
}

/** Zonai prideda `kamera`, kuri apskaičiuojama tik ją perskaičius (bokšte patalpų tūkstančiai) ir bendra visiems vienodo plano aukštams. */
export function suKamera(zona, q, daiktai, kolonos) {
  if (!q.lauke) Object.defineProperty(zona, 'kamera', { configurable: true, get: () => (q.zTaskas === undefined ? (q.zTaskas = ziurejimoTaskas(q, daiktai, kolonos)) : q.zTaskas) || undefined });
  return zona;
}
