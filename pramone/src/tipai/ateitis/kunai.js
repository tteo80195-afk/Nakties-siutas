// Pastato dalių statytojai: aukštai, perdangos, branduoliai, kolonos, patalpos, oda. Gryna logika.
import { planas, perk, supaprastink, plotas, vidinisR } from './formos.js';
import { perdangosStoris, kolona, branduolioSiena, strypas } from './konstrukcija.js';

const ap = (v) => Math.round(v * 1000) / 1000, DEG = 180 / Math.PI;
export class Kaupas {
  constructor() { this.elementai = []; this.zonos = []; this.aukstai = []; this.branduoliai = []; this.fasadai = []; this.nr = {}; }
  id(p) { this.nr[p] = (this.nr[p] || 0) + 1; return p + this.nr[p]; }
  el(rusis, sluoksnis, medz, kita) { const e = { id: this.id(rusis), rusis, aukstas: null, sluoksnis, medz, ...kita }; this.elementai.push(e); return e; }
  deze(rusis, sluoksnis, medz, x, y, z, dx, dy, dz, kita) { return this.el(rusis, sluoksnis, medz, { pos: [ap(x), ap(y), ap(z)], dydis: [ap(dx), ap(dy), ap(dz)], ...kita }); }
  /** Stačiakampis gretasienis tarp dviejų plano taškų: siena, pertvara, turėklas. */
  siena(rusis, sluoksnis, medz, a, b, z, storis, h, kita) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return null; return this.deze(rusis, sluoksnis, medz, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, L, storis, h, { kampas: ap(Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG), ...kita }); }
  zona(aukstas, paskirtis, pav, kontura, kita) { const k = kontura.map((p) => [ap(p[0]), ap(p[1])]); if (Math.abs(plotas(k)) < 1.5) return null; const z = { id: this.id('z'), aukstas, paskirtis, pav, kontura: plotas(k) < 0 ? k.reverse() : k, ...kita }; this.zonos.push(z); return z; }
}
const kartok = (zz, z0) => zz.map((z) => [0, 0, ap(z - z0)]);
/** Lygiai pagal aukštų aukščius: tie patys h – vienas elementas su `kartoti`. */
export const pagalH = (Z, H) => { const m = new Map(); H.forEach((h, k) => { const r = ap(h); if (!m.has(r)) m.set(r, []); m.get(r).push(Z[k]); }); return [...m]; };

export function liftuKiekis(plotasViso) { return Math.max(2, Math.min(12, Math.round(plotasViso / 3600 / 2) * 2 || 2)); }
export const branduolioDydis = (liftai) => ({ ca: ap((Math.ceil(liftai / 2) * 2.3 + 0.6 + 5.8) / 2), cb: 3.75, liftai });

/** Centrinis branduolys: liftų holas atviras į −x pusę, dvi laiptinės +x gale. sukta – pasukti 90°. */
export function branduolys(K, { x = 0, y = 0, ca, cb, liftai, sukta = false }, { Z, H, aukId, nuo, iki, t, virsus = 3.2, medz, zonos: suZon = true }) {
  const R = (px, py) => (sukta ? [ap(x - py), ap(y + px)] : [ap(x + px), ap(y + py)]), z0 = Z[0], HH = Z.at(-1) - z0, kon = 'konstrukcija', S = (a, b, st, h = HH + virsus) => K.siena('siena', kon, medz, R(...a), R(...b), z0, st, h, { meta: { branduolys: true } });
  const h2 = t / 2, xl = ca - 5.8, kid = K.id('br'), staciakampis = (x0, y0, x1, y1) => [R(x0, y0), R(x1, y0), R(x1, y1), R(x0, y1)];
  S([-ca, -cb + h2], [ca, -cb + h2], t); S([-ca, cb - h2], [ca, cb - h2], t); S([ca - h2, -cb + t], [ca - h2, cb - t], t); S([-ca + h2, -cb + t], [-ca + h2, -1.35], t); S([-ca + h2, 1.35], [-ca + h2, cb - t], t); S([xl, -cb + t], [xl, cb - t], 0.25); S([xl + 0.125, 0], [ca - t, 0], 0.2);
  const pl = staciakampis(-ca, -cb, ca, cb); K.branduoliai.push({ id: kid, kontura: pl, nuo, iki, liftai, laiptines: 2 });
  K.el('perdanga', kon, medz, { kontura: pl, pos: [x, y, ap(z0 + HH + virsus)], storis: 0.25, aukstas: aukId.at(-1) });
  const n = Math.ceil(liftai / 2), w = 2.3;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const cx = -ca + t + 0.15 + (i + 0.5) * w; if (cx + w / 2 > xl + 0.05) break; const d = R(cx, s * 1.3);
    if (i) S([cx - w / 2, s * 1.35], [cx - w / 2, s * (cb - t)], 0.15);
    aukId.forEach((a, k) => { if (Z[k] !== undefined) K.deze('durys', 'iranga', 'nerudijantis', d[0], d[1], Z[k], sukta ? 0.12 : 1.2, sukta ? 1.2 : 0.12, 2.3, { aukstas: a, meta: { liftas: true } }); });
    for (const [h, zz] of pagalH(Z.slice(0, -1), H)) { const v = R(cx, s * 1.36); K.deze('pertvara', 'vidus', 'balta', v[0], v[1], zz[0] + 2.3, sukta ? 0.1 : w, sukta ? w : 0.1, h - 2.3 - 0.36, { kartoti: kartok(zz, zz[0]) }); }
    const c = R(cx, s * (1.42 + (cb - t - 1.42) / 2)), kk = Math.floor(((i * 7 + (s > 0 ? 3 : 0)) % 11) / 11 * (H.length - 1)); K.deze('liftas', 'iranga', 'nerudijantis', c[0], c[1], Z[kk], sukta ? 1.6 : 1.9, sukta ? 1.9 : 1.6, 2.4, { meta: { gaisrinis: i === 0 && s > 0, liftoNr: i * 2 + (s > 0 ? 2 : 1) } });
  }
  for (const s of [-1, 1]) for (const [h, zz] of pagalH(Z.slice(0, -1), H)) {
    const c = R((xl + ca - t) / 2 + 0.05, s * (cb - t) / 2 + s * 0.05), d = R(xl + 0.95, s * (cb + 0.03));
    K.el('laiptai', 'iranga', 'betonas-sviesus', { modelis: 'ateitis-laiptai', pos: [c[0], c[1], ap(zz[0])], dydis: [ap(5.8 - t - 0.35), ap(cb - t - 0.35), h], kampas: sukta ? 90 : 0, kartoti: kartok(zz, zz[0]), meta: { evakuacija: true, plotis: 1.35 } });
    aukId.forEach((a, k) => { if (Z[k] !== undefined && ap(H[k]) === h) K.deze('durys', 'iranga', 'pilka', d[0], d[1], Z[k], sukta ? 0.07 : 1.1, sukta ? 1.1 : 0.07, 2.1, { aukstas: a, meta: { evakuacija: true, ugnis: true } }); });
  }
  const zonos = [['lifto-holas', 'Liftų holas', staciakampis(-ca, -1.35, xl, 1.35), { atvira: true }], ['sachta', 'Liftų šachtos', staciakampis(-ca, -cb, xl, -1.35)], ['sachta', 'Liftų šachtos', staciakampis(-ca, 1.35, xl, cb)], ['laiptine', 'Laiptinė 1', staciakampis(xl, -cb, ca, 0)], ['laiptine', 'Laiptinė 2', staciakampis(xl, 0, ca, cb)]];
  if (suZon) for (const a of aukId) for (const [p, v, k, o] of zonos) K.zona(a, p, v, k, o);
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
  return K.el('kolona', 'konstrukcija', medz, { kelias: o.map((p) => p.map(ap)), profilis: `R${Math.round(D * 1000)}`, ...kita });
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
  const trav = Math.max(6, D + 1.8), st = perdangosStoris(trav), plk = new Map();
  for (let k = 1; k <= n; k++) { const l = lyg[k], m = lyg[k - 1], did = Math.abs(plotas(m.kontura)) > Math.abs(plotas(l.kontura)) * 1.0001 && !o.laisvas ? m : l, kont = did.kontura, r = JSON.stringify(kont); if (!plk.has(r)) plk.set(r, { kont, z: [], a: aukId[Math.min(k, n - 1)] }); plk.get(r).z.push(ap(Z[k] - st)); }
  for (const { kont, z, a } of plk.values()) K.el('perdanga', 'konstrukcija', o.medzPerd || 'gelzbetonis-C35', { kontura: o.registras ? supaprastink(kont) : kont, pos: [kont[0][0], kont[0][1], z[0]], storis: st, aukstas: a, kartoti: kartok(z, z[0]) });
  // kolonos palei fasadą
  const zing = o.kolZing || 4, plKol = (o.plotasA / (N / zing)) * 0.55, kd = kolona(plKol, n, st);
  if (!o.beKolonu) for (let i = 0; i < N; i += zing) kolonosLinija(K, lyg.map((l, k) => [...l.f(i, 0.85), Z[k]]), kd.D, `gelzbetonis-${kd.betonas}`, { meta: { N: kd.N, isnaudojimas: kd.isnaudojimas } });
  // patalpos
  for (let k = 0; k < n; k++) {
    const l = lyg[k], P = o.paskirtys(k), g = P.zingsnis || o.kambZing || 8, h = H[k], id = aukId[k], hp = ap(Math.min(3.0, h - st - 0.35)), grupes = Math.max(3, Math.round(N / g));
    const rib = Array.from({ length: grupes + 1 }, (_, i) => Math.round(i * N / grupes)), sod = o.sodai?.(k) || null;
    for (let i = 0; i < grupes; i++) {
      const [p, v, op] = P.patalpos[(i + k * 3) % P.patalpos.length], out = [], inn = []; for (let j = rib[i]; j <= rib[i + 1]; j++) { out.push(l.f(j, 0.2)); inn.unshift(l.f(j, D)); }
      const ats = sod && rib[i] < sod[1] && rib[i + 1] > sod[0]; K.zona(id, ats ? 'sodas' : p, ats ? 'Dangaus sodas' : `${v} ${k + nr0}.${i + 1}`, [...out, ...inn], { atvira: op || ats || undefined });
      if (o.vidus !== false && !op && !ats && h > 3) { // stiklinė siena į koridorių, durys ir pertvaros
        K.el('pertvara', 'vidus', 'stiklas-skaidrus', { kelias: [...inn].reverse().map((q) => [q[0], q[1], ap(Z[k] + hp)]), dydis: [0.05, hp], aukstas: id });
        const m = Math.floor((rib[i] + rib[i + 1]) / 2), a = l.f(m, D), b = l.f(m + 1, D); K.siena('durys', 'vidus', 'stiklas-matinis', a, [a[0] + (b[0] - a[0]) * Math.min(1, 1 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]))), a[1] + (b[1] - a[1]) * Math.min(1, 1 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])))], Z[k], 0.09, 2.2, { aukstas: id });
        for (const j of [rib[i], rib[i + 1]]) if (j === rib[i] || P.patalpos[(i + 1 + k * 3) % P.patalpos.length][2]) K.siena('pertvara', 'vidus', 'balta', l.f(j, 0.45), l.f(j, D), Z[k], 0.1, hp, { aukstas: id });
      }
    }
    if (brK) { const kil = Array.from({ length: N }, (_, i) => l.f(i, D)); sektoriai(kil, brK, br.centras).forEach((s, i) => K.zona(id, k ? 'koridorius' : 'vestibiulis', k ? 'Koridorius' : 'Vestibiulis', s, { atvira: true })); }
  }
  return { lyg, Z, H, n, st, kd, aukId, N, D };
}

/** Santvarinė oda: mazgai kas `m` aukštų, strypai rombais prieš fasadą. */
export function santvarineOda(K, B, { m = 3, q = 4, apkrova, isor = -0.45, medz = 'plienas-baltas' }) {
  const { lyg, Z, N, n } = B, eil = []; for (let k = 0; k < n; k += m) eil.push(k); if (n - eil.at(-1) < m * 0.6 && eil.length > 1) eil.pop(); eil.push(n);
  // mazgai nesisuka kartu su aukštais: kitaip visi strypai pasvirtų į vieną pusę ir oda nebūtų santvara
  const T = (k, i) => { const u = i - (lyg[k].T.fi - lyg[0].T.fi) / 360 * N, j = Math.floor(u + 1e-6), w = u - j, a = lyg[k].f(j, isor), b = lyg[k].f(j + 1, isor); return w < 1e-3 ? a : [ap(a[0] + (b[0] - a[0]) * w), ap(a[1] + (b[1] - a[1]) * w)]; }, V = (k, i) => { const u = i - (lyg[k].T.fi - lyg[0].T.fi) / 360 * N, j = Math.floor(u + 1e-6), w = u - j, a = lyg[k].f(j, 0.3), b = lyg[k].f(j + 1, 0.3); return [ap(a[0] + (b[0] - a[0]) * w), ap(a[1] + (b[1] - a[1]) * w)]; };
  // strypas seka fasadą per kiekvieną aukštą: tiesi styga išlinkusioje sienoje pasinertų į stiklą
  const linija = (r, i, s) => { const a = eil[r], b = eil[r + 1], t = []; for (let k = a; k <= b; k++) t.push([...T(k, i + s * (k - a) / (b - a)), ap(Z[k])]); return t; };
  const l = Math.hypot((Z[Math.min(m, n)] - Z[0]), B.zingsnis || 6), pr = strypas(apkrova, l); let kiek = 0;
  for (let r = 0; r + 1 < eil.length; r++) { const p = (r % 2) * q / 2;
    for (let i = p; i < N + p; i += q) for (const s of [-q / 2, q / 2]) { K.el('rysys', 'konstrukcija', medz, { kelias: linija(r, i, s), profilis: pr.profilis, meta: { santvarineOda: true } }); kiek++; } }
  for (let r = 0; r < eil.length; r++) { const p = (r % 2) * q / 2; // trumpos jungtys nuo mazgo į perdangą
    if (r) for (let i = p; i < N + p; i += q) K.el('sija', 'konstrukcija', medz, { kelias: [[...T(eil[r], i), ap(Z[eil[r]] - B.st / 2)], [...V(eil[r], i), ap(Z[eil[r]] - B.st / 2)]], profilis: 'CHS219x10' }); }
  return { ...pr, kiek };
}
export { vidinisR };
