// Vidaus įranga, šviesa, grindys ir pamatai. Gryna logika: baldai dedami palei patalpos vidurio liniją, vienodi viename aukšte – vienas elementas su `kartoti`.
import { praplesk } from '../../aplinka/isdestymas.js';
import { plotas } from './formos.js';

const ap = (v) => Math.round(v * 1000) / 1000, DEG = 180 / Math.PI;
// modelis: [ilgis palei patalpą, gylis, aukštis], žingsnis, medžiaga; žmonių – vienas kas `zm` vietų
const RINK = {
  biurai: ['ateitis-stalai', 3.3, 3.0, 1.2, 4.5, 'balta', 3], posedziai: ['ateitis-posedis', 4.2, 2.6, 1.1, 5.6, 'medis-azuolas', 2], laboratorija: ['ateitis-laboratorija', 3.0, 2.4, 1.9, 4.2, 'balta', 3],
  poilsis: ['ateitis-sofos', 3.4, 2.8, 0.85, 5.2, 'audinys-pilkas', 2], laukiamasis: ['ateitis-sofos', 3.4, 2.8, 0.85, 6, 'audinys-melynas', 2], vestibiulis: ['ateitis-sofos', 3.4, 2.8, 0.85, 7.5, 'audinys-pilkas', 2], apzvalga: ['ateitis-sofos', 3.4, 2.8, 0.85, 6.4, 'audinys-melynas', 1],
  kavine: ['ateitis-staliukai', 3.6, 2.2, 0.9, 4.2, 'medis-azuolas', 2], restoranas: ['ateitis-staliukai', 3.6, 2.2, 0.9, 4, 'medis-azuolas', 2], paroda: ['ateitis-eksponatas', 2.2, 2.2, 3, 5.5, 'balta', 1], kambarys: ['ateitis-lova', 2.6, 3.0, 1.1, 99, 'audinys-pilkas', 0],
};
const ilgiai = (k) => { const s = [0]; for (let i = 1; i < k.length; i++) s.push(s[i - 1] + Math.hypot(k[i][0] - k[i - 1][0], k[i][1] - k[i - 1][1])); return s; };
const ties = (k, s, u) => { const t = u * s.at(-1); let i = 1; while (i < s.length - 1 && s[i] < t) i++; const w = (t - s[i - 1]) / (s[i] - s[i - 1] || 1); return [k[i - 1][0] + (k[i][0] - k[i - 1][0]) * w, k[i - 1][1] + (k[i][1] - k[i - 1][1]) * w]; };

/** o – išorinė patalpos linija, v – vidinė, abi ta pačia kryptimi. Nesutelpantys baldai nededami. */
export function baldai(K, aukstas, paskirtis, o, v, z) {
  const r = RINK[paskirtis]; if (!r || o.length < 2 || v.length < 1) return 0; const [modelis, L, G, h, zing, medz, zm] = r, so = ilgiai(o), sv = v.length > 1 ? ilgiai(v) : [0], V = (u) => (v.length > 1 && sv.at(-1) > 0.01 ? ties(v, sv, u) : v[0]);
  const vid = (u) => { const a = ties(o, so, u), b = V(u); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; }, tas = Array.from({ length: 9 }, (_, i) => vid(i / 8)), I = ilgiai(tas).at(-1); if (I < L + 0.7) return 0;
  const n = Math.max(1, Math.floor((I - 0.4) / zing)); let kiek = 0; K.vieta ||= new Map();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = vid(u), a = vid(Math.max(0, u - 0.04)), b = vid(Math.min(1, u + 0.04)); if (p[2] < G + 1.5) continue; const kam = ap(Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG), key = aukstas + '|' + modelis + '|' + medz; if (!K.vieta.has(key)) K.vieta.set(key, { aukstas, modelis, medz, d: [L, G, h], l: [] }); K.vieta.get(key).l.push([ap(p[0]), ap(p[1]), ap(z), kam]); kiek++;
    if (zm && (i + Math.round(Math.abs(p[0]) + z)) % zm === 0) { const c = Math.cos(kam / DEG), s = Math.sin(kam / DEG), dx = L / 2 + 0.45, dy = (i % 2 ? 1 : -1) * 0.5; if (I / n > L + 1.3) K.deze('zmogus', 'vidus', 'figuros', p[0] + c * dx - s * dy, p[1] + s * dx + c * dy, z, 0.5, 0.5, 1.75, { modelis: 'zmogus', kampas: ap(kam + 90 + i * 70), aukstas, meta: { vaizdui: { nr: (i * 5 + Math.round(z)) % 12 } } }); } }
  return kiek;
}
/** Surinktus baldus paverčia elementais: vienas elementas aukštui ir modeliui. */
export function baigtiBaldus(K) {
  for (const { aukstas, modelis, medz, d, l } of (K.vieta || new Map()).values()) { const [x, y, z, k] = l[0]; K.deze('baldas', 'vidus', medz, x, y, z, d[0], d[1], d[2], { modelis, kampas: k, aukstas, kartoti: l.map((q) => [ap(q[0] - x), ap(q[1] - y), ap(q[2] - z), ap(q[3] - k)]) }); }
  K.vieta = new Map();
}
/** Lubų šviesos linija palei uždarą ar atvirą liniją. */
export function lubuSviesa(K, linija, z, aukstas, medz = 'sviesa-balta', plotis = 0.12) { if (linija.length > 1) K.el('sviestuvas', 'iranga', medz, { kelias: linija.map((q) => [ap(q[0]), ap(q[1]), ap(z)]), dydis: [plotis, 0.05], aukstas }); }

const GRINDYS = { biurai: 'kilimas-smelio', viesbutis: 'kilimas-smelio', apzvalga: 'medis-azuolas', laboratorijos: 'terrazzo' };
const viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
/** Antro ir aukštesnių aukštų grindų danga: 20 mm, su angomis atriumui ir branduoliams; vienodi aukštai – vienas elementas. */
export function grindys(K) {
  const g = new Map(), T = (k) => (plotas(k) > 0 ? k : [...k].reverse());
  for (const a of K.aukstai) { if (a.nr < 2) continue; const kont = praplesk(T(a.kontura), -0.3).map((q) => q.map(ap)), sk = [...(a.skyles || []).map((s) => praplesk(T(s), 0.12).map((q) => q.map(ap))), ...K.branduoliai.filter((b) => viduj([(b.kontura[0][0] + b.kontura[2][0]) / 2, (b.kontura[0][1] + b.kontura[2][1]) / 2], a.kontura)).map((b) => T(b.kontura))], md = GRINDYS[a.paskirtis] || 'terrazzo', r = md + JSON.stringify([kont, sk]); if (!g.has(r)) g.set(r, { a, kont, sk, md, z: [] }); g.get(r).z.push(a.z); }
  for (const { a, kont, sk, md, z } of g.values()) K.el('perdanga', 'vidus', md, { kontura: kont, ...(sk.length ? { skyles: sk } : {}), pos: [kont[0][0], kont[0][1], z[0]], storis: 0.02, aukstas: a.id, kartoti: z.map((q) => [0, 0, ap(q - z[0])]), meta: { grindys: true } });
}

/** Pirmo aukšto grindys ant grunto, pamatų plokštė ir gręžtiniai poliai. apk – vidutinė skaičiuotinė apkrova aukštui, kN/m². */
export function pamatai(K, { apk = 20.5 } = {}) {
  const zemi = K.aukstai.filter((a) => a.nr === 1), viso = new Map(); for (const a of K.aukstai) { const S = Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((s, k) => s + Math.abs(plotas(k)), 0); viso.set('S', (viso.get('S') || 0) + S); }
  const S1 = zemi.reduce((s, a) => s + Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((q, k) => q + Math.abs(plotas(k)), 0), 0), aukstu = viso.get('S') / Math.max(1, S1), st = ap(Math.min(3, Math.max(0.6, Math.round((0.35 + aukstu * 0.055) * 10) / 10))), z0 = -0.3, D = aukstu > 22 ? 1.2 : aukstu > 9 ? 0.9 : 0.6, L = aukstu > 22 ? 28 : aukstu > 9 ? 20 : 12;
  for (const a of zemi) {
    const teig = plotas(a.kontura) > 0 ? a.kontura : [...a.kontura].reverse(), sk = (a.skyles || []).map((s) => (plotas(s) > 0 ? s : [...s].reverse())), A = Math.abs(plotas(teig)) - sk.reduce((s, k) => s + Math.abs(plotas(k)), 0), P = (k, t) => praplesk(k, t).map((q) => q.map(ap));
    K.el('perdanga', 'konstrukcija', 'terrazzo', { kontura: teig, ...(sk.length ? { skyles: sk } : {}), pos: [teig[0][0], teig[0][1], -0.3], storis: 0.32, aukstas: a.id, meta: { grindys: true } });
    const kont = P(teig, 0.9), skP = sk.map((k) => P(k, -0.9)); K.el('pamatas', 'konstrukcija', 'gelzbetonis-C35', { kontura: kont, ...(sk.length ? { skyles: skP } : {}), pos: [kont[0][0], kont[0][1], ap(z0 - st)], storis: st, meta: { pamatuPlokste: true } });
    // poliai: tinklelis plokštės ribose. Rd – ta pati prielaida kaip STATYB patikroje (qb 2,5 MPa, qs 70 kPa)
    const Rd = (2500 * Math.PI * D * D / 4 + 70 * Math.PI * D * L) / 1.2, reikia = Math.max(8, Math.ceil(A * aukstu * apk * 0.8 / Rd)); let z = Math.sqrt(A / reikia), tsk = [];
    const vid = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
    const xs = teig.map((q) => q[0]), ys = teig.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let b = 0; b < 8; b++) { tsk = []; const nx = Math.ceil((x1 - x0) / z), ny = Math.ceil((y1 - y0) / z); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [ap(x0 + (i + 0.5) * (x1 - x0) / nx), ap(y0 + (j + 0.5) * (y1 - y0) / ny)]; if (vid(q, teig) && !sk.some((k) => vid(q, k))) tsk.push(q); } if (tsk.length >= reikia) break; z *= 0.94; }
    if (tsk.length) { const [x, y] = tsk[0], v = ap(z0 - st); K.el('polis', 'konstrukcija', 'gelzbetonis-C35', { kelias: [[x, y, ap(v - L)], [x, y, v]], profilis: `R${Math.round(D * 1000)}`, kartoti: tsk.map((q) => [ap(q[0] - x), ap(q[1] - y), 0]) }); }
  }
}
