// Pastato dalių statytojai: aukštai, perdangos, branduoliai, kolonos, patalpos, oda. Gryna logika.
import { planas, perk, supaprastink, plotas, vidinisR } from './formos.js';
import { baldai, lubuSviesa, vidurys, pirmasAukstas, patalpa, BENDROS } from './vidus.js';
import { liftoCiklas, LIFTO_GREICIAI } from '../../statybininkas/inzinerija.js';
import { perdangosStoris, didziausiasNuotolis, kolona, branduolioSiena, strypas, vidineSiena } from './konstrukcija.js';

const ap = (v) => Math.round(v * 1000) / 1000, DEG = 180 / Math.PI;
export class Kaupas {
  constructor() { this.elementai = []; this.zonos = []; this.aukstai = []; this.branduoliai = []; this.fasadai = []; this.nr = {}; }
  id(p) { this.nr[p] = (this.nr[p] || 0) + 1; return p + this.nr[p]; }
  el(rusis, sluoksnis, medz, kita) { const e = { id: this.id(rusis), rusis, aukstas: null, sluoksnis, medz, ...kita }; this.elementai.push(e); return e; }
  deze(rusis, sluoksnis, medz, x, y, z, dx, dy, dz, kita) { return this.el(rusis, sluoksnis, medz, { pos: [ap(x), ap(y), ap(z)], dydis: [ap(dx), ap(dy), ap(dz)], ...kita }); }
  /** Stačiakampis gretasienis tarp dviejų plano taškų: siena, pertvara, turėklas. */
  siena(rusis, sluoksnis, medz, a, b, z, storis, h, kita) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return null; return this.deze(rusis, sluoksnis, medz, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, L, storis, h, { kampas: ap(Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG), ...kita }); }
  zona(aukstas, paskirtis, pav, kontura, kita) { let k = kontura.map((p) => [ap(p[0]), ap(p[1])]); k = k.filter((p, i) => { const q = k[(i + k.length - 1) % k.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; }); /* mažo spindulio kampe vidinės linijos taškai sulimpa ir kontūras kirstų pats save */ if (Math.abs(plotas(k)) < 1.5) return null; const z = { id: this.id('z'), aukstas, paskirtis, pav, kontura: plotas(k) < 0 ? k.reverse() : k, ...kita }; this.zonos.push(z); return z; }
}
const kartok = (zz, z0) => zz.map((z) => [0, 0, ap(z - z0)]);
/** Lygiai pagal aukštų aukščius: tie patys h – vienas elementas su `kartoti`. */
export const pagalH = (Z, H) => { const m = new Map(); H.forEach((h, k) => { const r = ap(h); if (!m.has(r)) m.set(r, []); m.get(r).push(Z[k]); }); return [...m]; };

/** Liftų poreikis rytiniam pikui – ta pati formulė kaip inžinerijos skaičiavime. plotasViso m², n aukštų, h aukšto aukštis; 0,1 žm./m² – prielaida. */
export function liftuKiekis(plotasViso, n = 10, h = 4.1) {
  const N = Math.max(1, n - 1), zonu = Math.ceil(N / 17), Nz = Math.max(1, Math.round(N / zonu)), v = LIFTO_GREICIAI.find((q) => q >= N * h / 28) || 10, U = plotasViso * N / n * 0.1; let k = 0;
  for (let z = 0; z < zonu; z++) k += Math.max(1, Math.ceil(0.12 * U / zonu * liftoCiklas(Nz, 13, h, v, z * Nz * h).RTT / 3900)); return Math.max(2, k);
}
/** Branduolio matmenys: liftų eilės abipus holo; `gilus` – dar viena liftų eilė, atverta į koridorių, ir sanitarinių mazgų juosta. */
export const branduolioDydis = (liftai, gilus = false) => { const e = gilus ? 3 : 2, p = Math.max(1, Math.ceil(liftai / e)); return { ca: ap((p * 2.3 + 0.6 + 5.8) / 2), cb: gilus ? 6.3 : 3.75, liftai: p * e, gilus }; };
/** Didžiausias branduolys, telpantis apskritime R (su ne siauresniu kaip `lieka` žiedu patalpoms). */
export function telpantisBranduolys(liftai, R, lieka, gilus) { let b, k = Math.max(2, liftai); for (; ; k--) { b = branduolioDydis(k, gilus); if (Math.hypot(b.ca, b.cb) + lieka <= R) return b; if (k <= 2) return gilus ? telpantisBranduolys(liftai, R, lieka, false) : b; } }

/** Patalpų ribos palei fasadą: kur kampe vidinė siena trumpesnė nei 1,8 m (netelpa durys), patalpa sujungiama su gretima. */
export function ribos(N, gr, f, D) {
  const o = [0], ilg = (a, b) => { let s = 0; for (let j = a; j < b; j++) { const u = f(j, D), v = f(j + 1, D); s += Math.hypot(v[0] - u[0], v[1] - u[1]); } return s; };
  for (let i = 1; i <= gr; i++) { const q = Math.round(i * N / gr); if (i < gr && ilg(o.at(-1), q) < 1.8) continue; if (i === gr && o.length > 2 && ilg(o.at(-1), q) < 1.8) o.pop(); o.push(q); }
  return o;
}

const CB = 3.75;
/** Branduolio zonos vietinėmis koordinatėmis. */
export const branduolioZonos = ({ ca, cb, gilus }, x = 0, y = 0) => { const xl = ca - 5.8, s = (x0, y0, x1, y1) => [[x + x0, y + y0], [x + x1, y + y0], [x + x1, y + y1], [x + x0, y + y1]];
  return [['lifto-holas', 'Liftų holas', s(-ca, -1.35, xl, 1.35), { atvira: true }], ['sachta', 'Liftų šachtos', s(-ca, -CB, xl, -1.35)], ['sachta', 'Liftų šachtos', s(-ca, 1.35, xl, CB)], ['laiptine', 'Laiptinė 1', s(xl, -CB, ca, 0)], ['laiptine', 'Laiptinė 2', s(xl, 0, ca, CB)],
    ...(gilus ? [['sachta', 'Viršutinių aukštų liftai', s(-ca, CB, xl, cb)], ['technine', 'Skydinė ir vėdinimo šachta', s(xl, CB, ca, cb)], ['wc', 'Sanitarinis mazgas 1', s(-ca, -cb, -ca / 3, -CB)], ['wc', 'Sanitarinis mazgas 2', s(-ca / 3, -cb, ca / 3, -CB)], ['technine', 'Inžinerinė šachta', s(ca / 3, -cb, ca, -CB)]] : [])]; };

/** Centrinis branduolys: liftų holas atviras į −x pusę, dvi laiptinės +x gale. sukta – pasukti 90°. */
export function branduolys(K, { x = 0, y = 0, ca, cb, liftai, gilus = false, sukta = false }, { Z, H, aukId, nuo, iki, t, virsus = 3.2, medz, zonos: suZon = true, stogoAukstas = false }) {
  const R = (px, py) => (sukta ? [ap(x - py), ap(y + px)] : [ap(x + px), ap(y + py)]), z0 = Z[0], HH = Z.at(-1) - z0, kon = 'konstrukcija', S = (a, b, st, h = HH + virsus) => K.siena('siena', kon, medz, R(...a), R(...b), z0, st, h, { meta: { branduolys: true } }), P = (a, b, st) => K.siena('pertvara', kon, 'blokeliai', R(...a), R(...b), z0, st, HH + virsus - 0.25, { meta: { sachta: true } });
  // laikančios sienos storinamos į vidų, todėl angų ir patalpų vietos nesikeičia
  const h2 = t / 2, tg = vidineSiena(t), xl = ca - 5.8, kid = K.id('br'), tv = vidineSiena(t), staciakampis = (x0, y0, x1, y1) => [R(x0, y0), R(x1, y0), R(x1, y1), R(x0, y1)], cv = CB - (gilus ? tv / 2 : h2), tw = gilus ? tv : t;
  S([-ca, -cb + h2], [ca, -cb + h2], t); S([-ca, cb - h2], [ca, cb - h2], t); S([ca - h2, -cb + t], [ca - h2, cb - t], t); S([-ca + tg / 2, -cb + t], [-ca + tg / 2, -1.35], tg); S([-ca + tg / 2, 1.35], [-ca + tg / 2, cb - t], tg); S([xl, -CB + tw], [xl, CB - tw], Math.max(0.25, Math.min(0.6, t)));
  if (gilus) { for (const s of [-1, 1]) S([-ca + t, s * cv], [ca - t, s * cv], tv); for (const q of [-ca / 3, ca / 3]) P([q, -cb + t], [q, -CB], 0.15); P([xl, CB], [xl, cb - t], 0.15); }
  P([xl + 0.3, 0], [ca - t, 0], 0.2);
  const pl = staciakampis(-ca, -cb, ca, cb), n = Math.round(liftai / (gilus ? 3 : 2)), w = 2.3; K.branduoliai.push({ id: kid, kontura: pl, nuo, iki, liftai, laiptines: 2 });
  K.el('perdanga', kon, medz, { kontura: pl, pos: [x, y, ap(z0 + HH + virsus)], storis: 0.25, aukstas: aukId.at(-1), meta: { sachtosDangtis: true } });
  // stogoAukstas: ant paskutinės perdangos dar yra aukštas (terasa po kupolu) – jam irgi reikia durų
  const nD = H.length + (stogoAukstas ? 1 : 0), HD = stogoAukstas ? [...H, virsus] : H;
  // durys: pirmos kiekvienoje eilėje – su aukštu (patikrai ir planui), kitos kartojamos per visus aukštus
  const durys = (px, py, sk2, medzD, pl2, hd, meta) => { const d = R(px, py); if (sk2) aukId.forEach((a, k) => { if (Z[k] !== undefined && k < nD) K.deze('durys', 'iranga', medzD, d[0], d[1], Z[k], sukta ? sk2 : pl2, sukta ? pl2 : sk2, hd, { aukstas: a, meta }); }); }, durysK = (px, py, sk2, medzD, pl2, hd, meta) => { const d = R(px, py); K.deze('durys', 'iranga', medzD, d[0], d[1], Z[0], sukta ? sk2 : pl2, sukta ? pl2 : sk2, hd, { kartoti: kartok(Z.slice(0, nD), Z[0]), meta }); };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const cx = -ca + tg + 0.15 + (i + 0.5) * w; if (cx + w / 2 > xl + 0.05) break;
    if (i) P([cx - w / 2, s * 1.45], [cx - w / 2, s * (CB - tw)], 0.12); (i ? durysK : durys)(cx, s * 1.3, 0.12, 'nerudijantis', 1.2, 2.3, { liftas: true });
    for (const [h, zz] of pagalH(Z.slice(0, nD), HD)) { const v = R(cx, s * 1.36); K.deze('pertvara', 'vidus', 'balta', v[0], v[1], zz[0] + 2.3, sukta ? 0.1 : w, sukta ? w : 0.1, h - 2.3 - 0.36, { kartoti: kartok(zz, zz[0]) }); }
    const c = R(cx, s * (1.42 + (CB - tw - 1.42) / 2)), kk = Math.floor(((i * 7 + (s > 0 ? 3 : 0)) % 11) / 11 * (H.length - 1)); K.deze('liftas', 'iranga', 'nerudijantis', c[0], c[1], Z[kk], sukta ? 1.6 : 1.9, sukta ? 1.9 : 1.6, 2.4, { meta: { gaisrinis: i === 0 && s > 0, liftoNr: i * 2 + (s > 0 ? 2 : 1) } });
  }
  if (gilus) { // trečia liftų eilė atsiveria į koridorių
    for (let i = 0; i < n; i++) { const cx = -ca + tg + 0.15 + (i + 0.5) * w; if (cx + w / 2 > xl + 0.05) break; if (i) P([cx - w / 2, CB], [cx - w / 2, cb - t], 0.12); (i ? durysK : durys)(cx, cb + 0.03, 0.08, 'nerudijantis', 1.2, 2.3, { liftas: true }); const c = R(cx, (CB + cb - t) / 2), kk = Math.floor(((i * 5 + 2) % 9) / 9 * (H.length - 1)); K.deze('liftas', 'iranga', 'nerudijantis', c[0], c[1], Z[kk], sukta ? 1.5 : 1.9, sukta ? 1.9 : 1.5, 2.4, { meta: { liftoNr: 2 * n + i + 1, virsutiniams: true } }); }
    for (const [q, s] of [[(xl + ca) / 2, 1], [-ca * 2 / 3, -1], [0, -1], [ca * 2 / 3, -1]]) durys(q, s * (cb + 0.03), 0.07, 'balta', 0.95, 2.1, { patalpa: true });
  }
  for (const s of [-1, 1]) { for (const [h, zz] of pagalH(Z.slice(0, -1), H)) { const c = R((xl + ca - t) / 2 + 0.1, s * ((CB - tw) / 2 + 0.05)); K.el('laiptai', 'iranga', 'betonas-sviesus', { modelis: 'ateitis-laiptai', pos: [c[0], c[1], ap(zz[0])], dydis: [ap(5.8 - t - 0.6), ap(CB - tw - 0.35), h], kampas: sukta ? 90 : 0, kartoti: kartok(zz, zz[0]), meta: { evakuacija: true, plotis: 1.35 } }); }
    // laiptinių durys: į koridorių; giliame branduolyje – į liftų holo galą
    if (gilus) durys(xl - 0.32, s * 0.72, 0.9, 'pilka', 0.07, 2.1, { evakuacija: true, ugnis: true }); else durys(xl + 0.95, s * (cb + 0.03), 0.07, 'pilka', 1.1, 2.1, { evakuacija: true, ugnis: true }); }
  // ąžuolo lamelės ant branduolio išorės: 25 mm, iki perdangos; durys pro jas išsikiša
  for (const [h, zz] of pagalH(Z.slice(0, -1), H)) for (const [q, w2, d2] of [[[0, cb + 0.0125], 2 * ca + 0.05, 0.025], [[0, -cb - 0.0125], 2 * ca + 0.05, 0.025], [[ca + 0.0125, 0], 0.025, 2 * cb]]) { const c = R(...q); K.deze('pertvara', 'vidus', 'medis-lameles', c[0], c[1], ap(zz[0] + 0.02), sukta ? d2 : w2, sukta ? w2 : d2, ap(h - 0.52), { kartoti: kartok(zz, zz[0]), meta: { apdaila: true } }); }
  if (suZon) for (const a of aukId) for (const [p, v, k, o] of branduolioZonos({ ca, cb, gilus })) K.zona(a, p, v, k.map((q) => R(...q)), o);
  return { kontura: pl, id: kid, centras: [x, y], pusplociai: sukta ? [cb, ca] : [ca, cb] };
}

/** Žiedinė erdvė tarp išorinės kilpos ir stačiakampio branduolio → iki 4 nepersidengiančių sektorių. */
export function sektoriai(kilpa, k, c) {
  const kam = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]), sg = plotas(kilpa) > 0 ? kilpa : [...kilpa].reverse(), q = plotas(k) > 0 ? k : [...k].reverse(), n = sg.length;
  const ix = q.map((p) => { let g = 0, m = 9; sg.forEach((s, i) => { let d = Math.abs(kam(s) - kam(p)); if (d > Math.PI) d = 2 * Math.PI - d; if (d < m) { m = d; g = i; } }); return g; });
  return q.map((p, i) => { const j = (i + 1) % q.length, o = []; for (let v = ix[i]; ; v = (v + 1) % n) { o.push(sg[v]); if (v === ix[j]) break; if (o.length > n) break; } return [...o, q[j], p]; });
}

/** Kolonos per visus aukštus: viena laužtė, tiesios atkarpos suliejamos. */
export function kolonosLinija(K, tsk, D, medz, kita) {
  const o = tsk.filter((p, i) => { if (!i || i === tsk.length - 1) return true; const a = tsk[i - 1], b = tsk[i + 1], u = (p[2] - a[2]) / (b[2] - a[2]); return Math.hypot(a[0] + (b[0] - a[0]) * u - p[0], a[1] + (b[1] - a[1]) * u - p[1]) > 0.004; });
  const dalis = (l) => K.el('kolona', 'konstrukcija', medz, { kelias: l.map((p) => p.map(ap)), profilis: `R${Math.round(D * 1000)}`, ...kita });
  if (o.length < 9) return dalis(o); for (let i = 0; i < o.length - 1; i += 6) dalis(o.slice(i, Math.min(o.length, i + 7))); // kreiva kolona – montuojamos 6 aukštų dalys
}

/**
 * Kūnas aplink vieną branduolį. o: { rusis, a, b, r, N, T(k) → {s, fi, x, y, d(i)}, Z (n+1), nr0, br, D, oda, paskirtys(k), stiklas }.
 * Visų aukštų taškų skaičius N vienodas.
 */
export function kilpa(K, o) {
  const { Z, nr0 = 1, br, pav = '' } = o, n = Z.length - 1, H = Z.slice(1).map((z, i) => ap(z - Z[i])), N = o.N, lyg = [];
  for (let k = 0; k <= n; k++) { const T = o.T(k), pl = planas(o.rusis, o.a * (T.s || 1), o.b * (T.s || 1), N, (o.r || 6) * (T.s || 1)), f = (i, D) => { const j = ((i % N) + N) % N, d = T.d ? T.d(j) : 0; return perk(d ? [pl.ofs(j, D)[0] + pl.n[j][0] * d, pl.ofs(j, D)[1] + pl.n[j][1] * d] : pl.ofs(j, D), T); }; lyg.push({ T, pl, f, kontura: Array.from({ length: N }, (_, i) => f(i, 0)) }); }
  const aukId = H.map((_, k) => `${pav || 'a'}${nr0 + k}`), D = o.D, brK = br ? br.kontura : null;
  H.forEach((h, k) => { const pask = o.paskirtys(k); K.aukstai.push({ id: aukId[k], nr: nr0 + k, z: Z[k], h, paskirtis: pask.aukstui, pav: `${pav ? pav + ' · ' : ''}${nr0 + k} aukštas`, kontura: o.registras ? supaprastink(lyg[k].kontura) : lyg[k].kontura, skyles: [], pasukta: ap(lyg[k].T.fi || 0) }); });
  // perdangos: vienodos – vienas elementas
  const zing = o.kolZing || 4, st = (K.stPriedas || 0) + perdangosStoris(Math.max(...[1, Math.round(n / 4), Math.round(n / 2), Math.round(n * 0.75), n].map((k) => { const l1 = lyg[Math.min(k, n)]; return didziausiasNuotolis(l1.kontura, [], o.beKolonu ? [] : Array.from({ length: Math.ceil(N / zing) }, (_, i) => l1.f(i * zing, 0.85)), brK ? [brK] : []); }))), plk = new Map();
  for (let k = 1; k <= n; k++) { const l = lyg[k], kont = o.registras ? l.kontura : Array.from({ length: N }, (_, i) => l.f(i, 0.12)), r = JSON.stringify(kont); if (!plk.has(r)) plk.set(r, { kont, z: [], a: aukId[Math.min(k, n - 1)] }); plk.get(r).z.push(ap(Z[k] - st)); }
  for (const { kont, z, a } of plk.values()) K.el('perdanga', 'konstrukcija', o.medzPerd || 'gelzbetonis-C35-balta', { kontura: o.registras ? supaprastink(kont) : kont, pos: [kont[0][0], kont[0][1], z[0]], storis: st, aukstas: a, kartoti: kartok(z, z[0]), meta: { rusis: 'įtempta' } });
  // kolonos palei fasadą
  const plKol = (o.plotasA / (N / zing)) * 0.72, kd = kolona(plKol, n, st);
  if (!o.beKolonu) for (let i = 0; i < N; i += zing) kolonosLinija(K, lyg.map((l, k) => [...l.f(i, 0.85), Z[k]]), kd.D, `gelzbetonis-${kd.betonas}-balta`, { meta: { N: kd.N, isnaudojimas: kd.isnaudojimas } });
  // patalpos
  for (let k = 0; k < n; k++) {
    const l = lyg[k], P = o.paskirtys(k), g = P.zingsnis || o.kambZing || 8, h = H[k], id = aukId[k], hp = ap(Math.min(3.0, h - st - 0.35)), rib = ribos(N, Math.max(3, Math.round(N / g)), l.f, D), grupes = rib.length - 1, pirm = P.aukstui === 'vestibiulis' && pirmasAukstas(rib.slice(1).map((r, i) => l.f(Math.round((rib[i] + r) / 2) % N, D / 2)));
    const sod = o.sodai?.(k) || null;
    for (let i = 0; i < grupes; i++) {
      const [p, v, op, bl = p] = patalpa(P, pirm ? i : i + k * 3, `${k + nr0}.${i + 1}`, pirm), out = [], inn = []; for (let j = rib[i]; j <= rib[i + 1]; j++) { out.push(l.f(j, 0.2)); const q = l.f(j, D); if (!inn.length || Math.hypot(q[0] - inn[0][0], q[1] - inn[0][1]) > 0.02) inn.unshift(q); }
      const tl = (o.tiltai || []).some(([kt, i0, i1]) => kt === k && [-N, 0, N].some((d) => rib[i] < i1 + d && rib[i + 1] > i0 + d)), ats = tl || (sod && rib[i] < sod[1] && rib[i + 1] > sod[0]); /* prie oro tilto – atviras holas, ne kabinetas */ K.zona(id, tl ? BENDROS : ats ? 'poilsis' : p, tl ? 'Oro tilto holas' : ats ? 'Dangaus sodas' : v, [...out, ...inn], { atvira: op || ats || undefined });
      if (o.vidus !== false && !ats) baldai(K, id, bl, out, [...inn].reverse(), Z[k]);
      if (o.vidus !== false && !op && !ats && h > 3) { // stiklinė siena į koridorių, durys ir pertvaros
        K.el('pertvara', 'vidus', p === 'kambarys' ? 'balta' : 'stiklas-skaidrus', { kelias: [...inn].reverse().map((q) => [q[0], q[1], ap(Z[k] + hp)]), dydis: [0.05, hp], aukstas: id });
        let m = Math.floor((rib[i] + rib[i + 1]) / 2); for (let j = rib[i], g = 0.9; j < rib[i + 1]; j++) { const u = l.f(m, D), v = l.f(m + 1, D); if (Math.hypot(u[0] - v[0], u[1] - v[1]) >= g) break; m = j; } const a = l.f(m, D), b = l.f(m + 1, D); K.siena('durys', 'vidus', p === 'kambarys' ? 'medis-azuolas' : 'stiklas-matinis', a, [a[0] + (b[0] - a[0]) * Math.min(1, 1 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]))), a[1] + (b[1] - a[1]) * Math.min(1, 1 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])))], Z[k], 0.09, 2.2, { aukstas: id });
        for (const j of [rib[i], rib[i + 1]]) if (j === rib[i] || patalpa(P, pirm ? i + 1 : i + 1 + k * 3, '', pirm)[2]) K.siena('pertvara', 'vidus', 'balta', l.f(j, 0.45), l.f(j, D), Z[k], 0.1, hp, { aukstas: id });
      }
    }
    if (o.vidus !== false && brK) lubuSviesa(K, Array.from({ length: N + 1 }, (_, i) => l.f(i % N, D + 0.55)), Z[k] + h - st - 0.01, id);
    if (brK) { const kil = Array.from({ length: N }, (_, i) => l.f(i, D)); if (!vidurys(K, id, P.aukstui, k + nr0, kil, brK, br.centras, Z[k], sektoriai)) sektoriai(kil, brK, br.centras).forEach((s, i) => K.zona(id, k ? 'koridorius' : 'vestibiulis', k ? 'Koridorius' : 'Vestibiulis', s, { atvira: true })); }
  }
  return { lyg, Z, H, n, st, kd, aukId, N, D };
}

/** Santvarinė oda: mazgai kas `m` aukštų, strypai rombais prieš fasadą. */
export function santvarineOda(K, B, { m = 3, q = 4, apkrova, isor = -0.45, medz = 'plienas-baltas-apsviestas' }) {
  const { lyg, Z, N, n } = B, eil = [], p0 = (Math.round(N / 4) + q / 2) % q; /* koja – ne prieš įėjimą */ for (let k = 0; k < n; k += m) eil.push(k); if (n - eil.at(-1) < m * 0.6 && eil.length > 1) eil.pop(); eil.push(n);
  // mazgai nesisuka kartu su aukštais: kitaip visi strypai pasvirtų į vieną pusę ir oda nebūtų santvara
  const T = (k, i) => { const u = i - (lyg[k].T.fi - lyg[0].T.fi) / 360 * N, j = Math.floor(u + 1e-6), w = u - j, a = lyg[k].f(j, isor), b = lyg[k].f(j + 1, isor); return w < 1e-3 ? a : [ap(a[0] + (b[0] - a[0]) * w), ap(a[1] + (b[1] - a[1]) * w)]; }, V = (k, i) => { const u = i - (lyg[k].T.fi - lyg[0].T.fi) / 360 * N, j = Math.floor(u + 1e-6), w = u - j, a = lyg[k].f(j, 0.3), b = lyg[k].f(j + 1, 0.3); return [ap(a[0] + (b[0] - a[0]) * w), ap(a[1] + (b[1] - a[1]) * w)]; };
  // strypas seka fasadą per kiekvieną aukštą: tiesi styga išlinkusioje sienoje pasinertų į stiklą
  const linija = (r, i, s) => { const a = eil[r], b = eil[r + 1], t = []; for (let k = a; k <= b; k++) t.push([...T(k, i + s * (k - a) / (b - a)), ap(Z[k])]); return t; };
  const l = Math.hypot((Z[Math.min(m, n)] - Z[0]), B.zingsnis || 6), pr = strypas(apkrova, l); let kiek = 0;
  for (let r = 0; r + 1 < eil.length; r++) { const p = p0 + (r % 2) * q / 2;
    for (let i = p; i < N + p; i += q) for (const s of [-q / 2, q / 2]) { K.el('rysys', 'konstrukcija', medz, { kelias: linija(r, i, s), profilis: pr.profilis, meta: { santvarineOda: true } }); kiek++; } }
  for (let r = 0; r < eil.length; r++) { const p = p0 + (r % 2) * q / 2; // trumpos jungtys nuo mazgo į perdangą
    if (r) for (let i = p; i < N + p; i += q) K.el('sija', 'konstrukcija', medz, { kelias: [[...T(eil[r], i), ap(Z[eil[r]] - B.st / 2)], [...V(eil[r], i), ap(Z[eil[r]] - B.st / 2)]], profilis: 'CHS219x10' }); }
  return { ...pr, kiek };
}
export { vidinisR };
