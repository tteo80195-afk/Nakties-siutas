// Daugiabučio fasadas pagal tikras plano angas, balkonų turėklai ir kiemo įranga.
import { dirbtuve } from '../bokstas/vaizdas.js';
import { stikloGeometrija } from '../../fasadai/vaizdas.js';
import { SISTEMOS } from '../../fasadai/sistemos.js';
/** Fasado dalys vienam kraštui: siena, akcentai ties balkonais, angokraščiai, rėmai, palangės. */
export function angosSiena(k, f, stiklas) {
  const p = f.param || {}, A = (p.angos?.[k.i] || []).filter((o) => o.x >= -0.01 && o.x + o.w <= k.ilgis + 0.01), t = p.storis || 0.2, L = k.ilgis, h = k.h, o = [], rem = p.remas || 'aliuminis-tamsus', G = stiklas;
  const deze = (x0, x1, y0, y1, z0, z1, medz) => { if (x1 - x0 > 0.004 && y1 - y0 > 0.004) o.push({ dydis: [x1 - x0, y1 - y0, z1 - z0], pos: [(x0 + x1) / 2, y0, (z0 + z1) / 2], medz }); };
  const siena = (x0, x1, y0, y1) => deze(x0, x1, y0, y1, 0, t, f.medz), c0 = p.cokolis ? 0.35 : 0;
  // sluoksniais: stulpai tarp angų, palangės, sąramos
  let x = -t; for (const a of A) { siena(x, a.x, c0, h); if (a.sill > c0) siena(a.x, a.x + a.w, c0, a.sill); siena(a.x, a.x + a.w, a.sill + a.h, h); x = a.x + a.w; } siena(x, L, c0, h);
  if (c0) { let q = -t - 0.03; for (const a of A.filter((y) => y.sill < c0)) { deze(q, a.x, 0, c0, 0, t + 0.03, 'granitas-tamsus'); q = a.x + a.w; } deze(q, L, 0, c0, 0, t + 0.03, 'granitas-tamsus'); }
  // akcentinės plokštės šalia balkono durų – tik kur netrukdo kitos angos
  A.forEach((a, i) => {
    if (a.rusis !== 'balkono') return; const kair = Math.min(0.75, a.x - (i ? A[i - 1].x + A[i - 1].w : 0) - 0.15), des = Math.min(0.75, (A[i + 1]?.x ?? L) - a.x - a.w - 0.15);
    if (kair > 0.2) deze(a.x - kair, a.x, Math.max(c0, 0.02), h, t, t + 0.025, p.akcentas); if (des > 0.2) deze(a.x + a.w, a.x + a.w + des, Math.max(c0, 0.02), h, t, t + 0.025, p.akcentas); deze(a.x, a.x + a.w, a.sill + a.h, h, t, t + 0.025, p.akcentas);
  });
  for (const a of A) {
    const x0 = a.x, x1 = a.x + a.w, y0 = a.sill, y1 = a.sill + a.h, r = 0.055, z = 0.03, apv = 0.03;
    for (const [u0, u1, v0, v1] of [[x0, x0 + apv, y0, y1], [x1 - apv, x1, y0, y1], [x0, x1, y1 - apv, y1]]) deze(u0, u1, v0, v1, 0, t + (a.rusis === 'langas' ? 0.03 : 0.028), rem);     // angokraščio skarda
    if (a.rusis === 'durys') continue;
    if (y0 > 0.2) deze(x0 - 0.03, x1 + 0.03, y0 - 0.03, y0 + 0.012, 0, t + 0.06, rem);
    const n = a.rusis === 'vitrina' ? Math.max(1, Math.round(a.w / 1.5)) : a.rusis === 'balkono' ? (a.w > 2.4 ? 3 : 2) : a.w > 1.7 ? 2 : 1, w = (a.w - 2 * apv) / n;
    deze(x0 + apv, x1 - apv, y0, y0 + r, z - 0.03, z + 0.05, rem); deze(x0 + apv, x1 - apv, y1 - apv - r, y1 - apv, z - 0.03, z + 0.05, rem);
    for (let i = 0; i <= n; i++) { const c = x0 + apv + i * w, a0 = i === 0 ? c : i === n ? c - r : c - r / 2; deze(a0, a0 + r, y0, y1 - apv, z - 0.03, z + 0.05, rem); }
    if (a.rusis === 'vitrina' && a.h > 2.3) deze(x0 + apv, x1 - apv, y0 + 2.1, y0 + 2.1 + r, z - 0.03, z + 0.05, rem);
    o.push({ geom: G, mastelis: [a.w - 2 * apv, a.h - apv, 0.024], dydis: [a.w - 2 * apv, a.h - apv, 0.024], pos: [(x0 + x1) / 2, y0, z], medz: p.stiklas || (a.rusis === 'vitrina' ? 'stiklas-neutralus' : 'stiklas-melsvas') });
  }
  return o;
}
export default (B) => {
  const T = B.THREE, G = stikloGeometrija(T), mod = (id, f) => B.registruokModeli(id, (el, M) => { const w = dirbtuve(T, M), [x, z, y] = el.dydis; f({ ...w, x, y, z, m: el.medz, v: el.meta?.vaizdui || {} }); return w.g; });
  B.registruokFasada('siena-su-angomis', { pav: 'Siena su langais pagal planą', kaina: SISTEMOS.tinkas?.kaina, U: SISTEMOS.tinkas?.U, uSaltinis: SISTEMOS.tinkas?.uSaltinis, param: [], pagalKrasta: true, sukurk: (k, f) => angosSiena(k, f, G) });
  mod('turekla', ({ d, x, y, z, v }) => {
    const r = 'plienas-tamsus'; d(r, [x, 0.04, 0.06], [0, y - 0.04, 0]); const n = Math.max(1, Math.round(x / 1.3)); for (let i = 0; i <= n; i++) d(r, [0.04, y, 0.04], [-x / 2 + 0.02 + (i * (x - 0.04)) / n, 0, 0]);
    if (v.rusis === 'stiklas') d('stiklas-skaidrus', [x - 0.04, y - 0.16, 0.014], [0, 0.09, 0]); else { d(r, [x, 0.03, 0.03], [0, 0.09, 0]); const k = Math.max(2, Math.ceil(x / 0.11)); for (let i = 1; i < k; i++) d(r, [0.014, y - 0.15, 0.014], [-x / 2 + (i * x) / k, 0.11, 0]); } void z;
  });
  mod('atlieku-aikstele', ({ d, x, y, z, m }) => { d('betonas-sviesus', [x, 0.06, z]); const n = Math.floor(y / 0.16); for (let i = 1; i < n; i++) { d(m, [x, 0.11, 0.03], [0, i * 0.16, -z / 2 + 0.03]); for (const s of [-1, 1]) d(m, [0.03, 0.11, z], [s * (x / 2 - 0.03), i * 0.16, 0]); } for (const s of [-1, 1]) for (const q of [-1, 1]) d('plienas-tamsus', [0.08, y, 0.08], [s * (x / 2 - 0.06), 0, q * (z / 2 - 0.06)]); d('aliuminis-tamsus', [x + 0.2, 0.08, z + 0.2], [0, y, 0]); ['daugiasluoksne-zalia', 'daugiasluoksne-melyna', 'keramika-terakota', 'juoda'].forEach((c, i) => { const cx = -x / 2 + 0.75 + i * ((x - 1.5) / 3); d(c, [0.95, 1.05, 0.95], [cx, 0.12, -0.25]); d('pilka', [1, 0.07, 1], [cx, 1.17, -0.25]); }); });
  mod('supynes', ({ s, d, x, y, z, m }) => { for (const a of [-1, 1]) for (const b of [-1, 1]) s(m, [a * (x / 2 - 0.1), y, 0], [a * (x / 2), 0, (b * z) / 2], 0.1); s(m, [-x / 2, y, 0], [x / 2, y, 0], 0.12); for (const a of [-1, 1]) { const c = (a * x) / 4.4; for (const b of [-1, 1]) s('nerudijantis', [c + b * 0.24, y, 0], [c + b * 0.24, 0.5, a * 0.12], 0.018); d('guma', [0.52, 0.05, 0.22], [c, 0.47, a * 0.12]); } });
  mod('ciuozykla', ({ s, d, x, y, z, m }) => { const h = 1.25, w = z, cx = -x / 2 + w / 2; for (const a of [-1, 1]) for (const b of [-1, 1]) d('medis-maumedis', [0.09, y - 0.25, 0.09], [cx + a * (w / 2 - 0.05), 0, b * (w / 2 - 0.05)]); d('medis-azuolas', [w, 0.06, w], [cx, h, 0]); for (const b of [-1, 1]) d(m, [w, 0.5, 0.03], [cx, h + 0.06, b * (w / 2 - 0.03)]); for (const b of [-1, 1]) { const q = Math.atan2(0.42, w / 2 + 0.1), L = Math.hypot(0.42, w / 2 + 0.1); d(m, [w + 0.2, 0.04, L], [cx, y - 0.25 + 0.19, (b * (w / 2 + 0.1)) / 2], [b * q, 0, 0]); } const x0 = cx + w / 2, x1 = x / 2, L = Math.hypot(x1 - x0, h - 0.2), q = -Math.atan2(h - 0.2, x1 - x0); d('nerudijantis', [L, 0.03, 0.5], [(x0 + x1) / 2, (h + 0.2) / 2, 0], [0, 0, q]); for (const b of [-1, 1]) d(m, [L, 0.18, 0.04], [(x0 + x1) / 2, (h + 0.2) / 2, b * 0.26], [0, 0, q]); for (let i = 1; i < 5; i++) d('medis-azuolas', [0.05, 0.04, w * 0.6], [-x / 2 - 0.02, i * 0.26, 0]); void s; });
  B.registruokMedziaga('prekes-geltonos', { spalva: '#e3b23c', siurkstumas: 0.7 });
  // abipusė lentyna su prekėmis (ilgis x) ir kasos stalas, pirkėjas – +z pusėje
  const PR = ['keramika-terakota', 'daugiasluoksne-zalia', 'balta', 'daugiasluoksne-melyna', 'kartonas', 'keramika-terakota', 'balta'];
  // prekės dėžutė be apačios ir be šono į lentynos vidurį (jų niekas nemato; parduotuvėje tokių dėžučių tūkstančiai)
  const PREKE = {}; for (const [p, vid] of [[-1, 24], [1, 30]]) { const q = new T.BoxGeometry(1, 1, 1), I = [...q.index.array]; q.setIndex(I.filter((_, i) => !(i >= 18 && i < 24) && !(i >= vid && i < vid + 6))); PREKE[p] = q; }
  mod('prekiu-lentyna', ({ d, x, y, z }) => { d('plienas-tamsus', [x, 0.12, z]); d('balta', [x, y - 0.12, 0.04], [0, 0.12, 0]); const n = Math.max(3, Math.round(x / 0.24)), w = x / n;
    // prekės po 3 vienodas greta, tarp grupių skiriasi spalva ir aukštis; lentynos krašte – kainų juosta
    for (const p of [-1, 1]) for (let e = 0; e < 3; e++) { const h = 0.12 + e * 0.46, g = z / 2 - 0.04; if (e) d('balta', [x, 0.03, g], [0, h - 0.03, p * (g / 2 + 0.02)]).geometry = PREKE[p]; d('prekes-geltonos', [x, 0.045, 0.012], [0, h - 0.04, p * (g + 0.03)]).geometry = PREKE[p]; for (let i = 0; i < n; i++) { const q = Math.floor(i / 3) + e * 2 + (p > 0 ? 3 : 0); d(PR[q % PR.length], [w * (q % 2 ? 0.55 : 0.8), [0.3, 0.2, 0.26, 0.16][q % 4], g - 0.14], [-x / 2 + w * (i + 0.5), h, p * (g / 2 + 0.01)]).geometry = PREKE[p]; } } });
  mod('kasa', ({ d, x, y, z }) => { d('medis-azuolas', [x, 0.92, z - 0.1]); d('granitas-tamsus', [x + 0.04, 0.04, z], [0, 0.92, 0]); d('guma', [x * 0.5, 0.012, z * 0.55], [-x * 0.2, 0.96, 0]); d('juoda', [0.05, 0.22, 0.05], [x * 0.3, 0.96, -0.1]); d('plienas-tamsus', [0.4, 0.28, 0.04], [x * 0.3, 1.16, -0.1], [-0.2, 0, 0]); d('juoda', [0.09, 0.14, 0.05], [x * 0.3, 0.96, z / 2 - 0.12], [-0.5, 0, 0]); ['keramika-terakota', 'daugiasluoksne-zalia', 'balta'].forEach((m, i) => d(m, [0.11, 0.16 + i * 0.04, 0.11], [-x * 0.36 + i * 0.22, 0.97, 0.04])); for (let i = 0; i < 6; i++) d(PR[i], [x / 7, 0.12, 0.1], [-x / 2 + (x * (i + 0.7)) / 6.4, 0.62, z / 2], [0, 0, 0]); d('balta', [x * 0.94, 0.03, 0.16], [0, 0.59, z / 2]); void y; });
  // šaldymo vitrina prie sienos: stiklinės durys į +z, viduje apšviestos lentynos su prekėmis
  mod('saldymo-vitrina', ({ d, x, y, z }) => { d('juoda', [x, 0.16, z]); d('plienas-baltas', [x, y - 0.16, 0.06], [0, 0.16, -z / 2 + 0.03]); for (const s of [-1, 1]) d('plienas-tamsus', [0.05, y - 0.16, z], [s * (x / 2 - 0.025), 0.16, 0]); d('plienas-tamsus', [x, 0.2, z], [0, y - 0.2, 0]); d('sviesa', [x - 0.12, 0.04, 0.05], [0, y - 0.25, z / 2 - 0.1]); const n = Math.round(x / 0.21), w = (x - 0.12) / n;
    for (let e = 0; e < 4; e++) { const h = 0.18 + e * 0.41; if (e) d('balta', [x - 0.1, 0.025, z - 0.2], [0, h - 0.025, -0.05]); for (let i = 0; i < n; i++) { const q = Math.floor(i / 2) + e * 3; d(PR[(q * 3) % PR.length], [w * 0.7, [0.28, 0.2, 0.24][q % 3], 0.42], [-x / 2 + 0.06 + w * (i + 0.5), h, 0.02]); } }
    const k = Math.round(x / 0.8); for (let i = 0; i < k; i++) { const c = -x / 2 + (x * (i + 0.5)) / k; d('stiklas-skaidrus', [x / k - 0.06, y - 0.4, 0.012], [c, 0.18, z / 2 - 0.02]); d('aliuminis', [0.025, 0.5, 0.03], [c + x / k / 2 - 0.1, 0.85, z / 2 + 0.005]); d('plienas-tamsus', [0.035, y - 0.36, 0.03], [c + x / k / 2, 0.16, z / 2 - 0.02]); } });
  // daržovių prekystalis: pasvirusios dėžės su vaisiais, į +z žemesnis
  const VAISIUS = new T.SphereGeometry(0.056, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.72); // apačia dėžėje – nepiešiama
  mod('prekystalis', ({ d, c, x, y, z }) => { d('medis-azuolas', [x, y * 0.6, z * 0.75], [0, 0, -z * 0.08]); const V = ['daugiasluoksne-zalia', 'keramika-terakota', 'prekes-geltonos', 'daugiasluoksne-zalia', 'prekes-geltonos', 'keramika-terakota']; for (let i = 0; i < 6; i++) { const cx = (-x / 3) + (i % 3) * (x / 3), e = i < 3 ? 1 : 0, h = y * (e ? 0.76 : 0.6), cz = e ? -z / 4 : z / 4; d('medis-maumedis', [x / 3 - 0.03, 0.14, z / 2 - 0.03], [cx, h, cz]); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) c(V[i], 0.055, 0.11, [cx - 0.17 + a * 0.113, h + 0.1, cz - 0.13 + b * 0.13]).geometry = VAISIUS; d('balta', [0.16, 0.09, 0.01], [cx, h + 0.02, cz + z / 4]); } });
  // vitrinos ekspozicija: žemi podiumai su prekėmis
  mod('vitrinos-ekspozicija', ({ d, c, x, y, z }) => { d('balta', [x, 0.3, z]); d('medis-azuolas', [x * 0.32, 0.35, z * 0.7], [-x * 0.28, 0.3, 0]); d('medis-azuolas', [x * 0.3, 0.6, z * 0.7], [x * 0.3, 0.3, 0]); c('keramika-terakota', 0.11, 0.34, [-x * 0.28, 0.65, 0], { rv: 0.06 }); d('daugiasluoksne-melyna', [0.3, 0.26, 0.26], [0, 0.3, 0.05]); d('prekes-geltonos', [0.2, 0.16, 0.2], [0.03, 0.56, 0.05], [0, 0.4, 0]); c('daugiasluoksne-zalia', 0.12, y - 0.9 - 0.02, [x * 0.3, 0.9, 0], { rv: 0.08 }); });
  mod('smelio-deze', ({ d, x, y, z, m }) => { d('tinkas-smelio', [x - 0.2, y * 0.6, z - 0.2]); for (const s of [-1, 1]) { d(m, [x, y, 0.16], [0, 0, s * (z / 2 - 0.08)]); d(m, [0.16, y, z], [s * (x / 2 - 0.08), 0, 0]); } });
  mod('dviraciu-stovas', ({ s, y, z, m }) => { s(m, [0, 0, -z / 2], [0, y, -z / 2], 0.045); s(m, [0, 0, z / 2], [0, y, z / 2], 0.045); s(m, [0, y, -z / 2], [0, y, z / 2], 0.045); });
};
