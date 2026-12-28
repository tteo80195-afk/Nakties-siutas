// Laikančioji dalis: pamatai, grindų ir perdangų plokštės, stogai, sijos su kolonomis, laiptinės, baseinų vonios, šachtos ir ortakiai.
// Skerspjūviai – preliminarūs, iš tarpatramio ir žingsnio; neperžiūrėta konstruktoriaus.
import { apv, itrauk, plotas, plotasZ, ribos, viduje } from '../../vidus/geom.js';
import { H, H_RUSIO } from './planas.js';
import { isorine } from './sienos.js'; import { rusioKampai, rusyje } from './kolonos.js';

export const KONSTR = {
  rastai: { pav: 'Rąstai / tašai', siena: 'p-rastai-mediena', ts: 0.28, tp: 0.12, sija: 'klijuota-mediena', lsk: 16, perdanga: 'mediena', kPl: 26 },
  klt: { pav: 'Kryžmai klijuota mediena (CLT)', siena: 'p-klt', ts: 0.34, tp: 0.12, sija: 'klijuota-mediena', lsk: 17, perdanga: 'p-klt', kPl: 28 },
  muras: { pav: 'Mūras su gelžbetonio perdangomis', siena: 'muras', ts: 0.45, tp: 0.12, sija: 'gelzbetonis-C30', lsk: 10, perdanga: 'gelzbetonis-C30', kPl: 30 },
  gelzbetonis: { pav: 'Monolitinis gelžbetonis', siena: 'gelzbetonis-C30', ts: 0.42, tp: 0.12, sija: 'gelzbetonis-C30', lsk: 10, perdanga: 'gelzbetonis-C30', kPl: 30 },
  plienas: { pav: 'Plieno rėmas su CLT plokštėmis', siena: 'p-klt', ts: 0.36, tp: 0.12, sija: 'plienas', lsk: 20, perdanga: 'p-klt', kPl: 28 },
};
const st4 = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const E = (id, rusis, pos, dydis, medz, kt = {}) => ({ id, rusis, aukstas: 0, sluoksnis: 'konstrukcija', pos: pos.map((v) => apv(v)), dydis: dydis.map((v) => apv(v)), kampas: 0, medz, ...kt });
const Plo = (id, kontura, z, storis, medz, kt = {}) => { const r = ribos(kontura); return { id, rusis: 'perdanga', aukstas: 0, sluoksnis: 'konstrukcija', pos: [apv((r.x0 + r.x1) / 2), apv((r.y0 + r.y1) / 2), apv(z)], dydis: [apv(r.w), apv(r.d), storis], kampas: 0, kontura: kontura.map((q) => [apv(q[0]), apv(q[1])]), storis, medz, ...kt }; };
const apskr = (x, y, r, n = 24) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), y + r * Math.sin((i * 2 * Math.PI) / n)]);
const kupK = (x, y, r) => apskr(x, y, r, 28).map((q) => q.map((v) => apv(v)));   // kiekiams: 0,15 m kevalas, pusrutulio plotas = 2 × pagrindo
export const baseinoSkyle = (b) => (b.forma === 'apvalus' ? apskr(b.x, b.y, b.w / 2, 36) : st4([b.x - b.w / 2, b.y - b.d / 2, b.x + b.w / 2, b.y + b.d / 2]));

const ribuKampas = (k) => [Math.min(...k.map((q) => q[0])), Math.min(...k.map((q) => q[1]))];
export function konstrukcija(pl, at, K, p, zonos, kol = []) {
  const el = [], T = pl.turiai, kn = { sijos: [], plokste: 0, didziausias: 0 }, bas = pl.baseinai;
  const ts = K.ts, tH = (t) => t.h * (t.aukstu || 1), yraT = (x, y) => T.find((t) => t.st && x > t.st[0] && x < t.st[2] && y > t.st[1] && y < t.st[3]);
  const rs = pl.patalpos.filter((r) => r.aukstas === 0 && !r.lauke), rus = pl.patalpos.filter((r) => r.aukstas === -1);
  // Kraštų poslinkiai: išorėn – iki sienos išorės; prie aukštesnio kaimyno – iki jo sienos; prie žemesnio – iki sienos ašies krašto
  const pastum = (t, is = ts) => { const [a, b, c, d] = t.st, f = (P) => { const N = P.map(([x, y]) => yraT(x, y)); const g = N.filter(Boolean); if (!g.length) return is; const h = Math.max(...g.map(tH)); return h > tH(t) + 0.3 ? -ts / 2 : h < tH(t) - 0.3 ? ts / 2 : 0; }, S = [0.12, 0.5, 0.88]; return [a - f(S.map((k) => [a - 0.05, b + (d - b) * k])), b - f(S.map((k) => [a + (c - a) * k, b - 0.05])), c + f(S.map((k) => [c + 0.05, b + (d - b) * k])), d + f(S.map((k) => [a + (c - a) * k, d + 0.05]))]; };

  /* pamatai */
  const svietl = T.filter((t) => t.st).flatMap((t) => { const v = (t.aukstu || 1) - 1; return svieslangiai(t, v, [(t.st[0] + t.st[2]) / 2, 0], t.st[2] - t.st[0]).map((q) => [...q, v]); });
  const LENGVA = K.siena !== 'muras' && K.siena !== 'gelzbetonis-C30';   // rąstų ir CLT sienos: juosta šiek tiek platesnė už sieną, gylis – įšalui
  const RK = rusioKampai(pl); let nr = 0;
  // Juostinis pamatas dedamas tik ten, kur po siena nėra rūsio: grąžina atkarpos dalis [t0, t1] už rūsio kontūro
  const uzRusio = (s) => { if (!RK || s.a.turis !== 'priekis') return [[0, s.L]]; const n = Math.max(4, Math.ceil(s.L / 0.1)), v = []; for (let i = 0; i < n; i++) { const t = ((i + 0.5) * s.L) / n; if (rusyje(RK, s.p0[0] + s.u[0] * t, s.p0[1] + s.u[1] * t) !== 'lauke') continue; const a = (i * s.L) / n, b = ((i + 1) * s.L) / n, g = v[v.length - 1]; if (g && a - g[1] < 1e-6) g[1] = b; else v.push([a, b]); } return v.filter(([a, b]) => b - a > 0.3); };
  for (const s of at) if (s.a.aukstas === 0 && s.L > 0.3 && (isorine(s) || (s.b && s.t > 0.2))) for (const [t0, t1] of uzRusio(s)) { const o = isorine(s) ? s.t / 2 : 0, tv = (t0 + t1) / 2; el.push(E(`pam-${nr++}`, 'pamatas', [s.p0[0] + s.u[0] * tv + s.n[0] * o, s.p0[1] + s.u[1] * tv + s.n[1] * o, -1.3], [t1 - t0 + (t0 > 0.01 || t1 < s.L - 0.01 ? 0 : 0.3), apv(s.t + (p.antras && s.a.turis === 'priekis' ? 0.8 : LENGVA ? 0.15 : 0.5)), 1.1], 'gelzbetonis-C30', { kampas: apv(s.k, 2) })); }
  // Vidinės kolonos pertvarose, po jomis – pėdos (virš rūsio – kolona iki pamatų plokštės)
  for (const [i, c] of kol.entries()) {
    const vt = c.turis === 'priekis' ? rusyje(RK, c.x, c.y) : 'lauke', rs2 = vt === 'viduje', b = c.fasado ? 0.25 : c.n > 1 ? 0.45 : 0.36, pd = Math.max(c.fasado ? 1.4 : c.n > 1 ? 2.4 : 2.2, Math.ceil(Math.sqrt(((c.A || 0) * 14.5 + 25) / 190) * 5) / 5);   // pėda pagal tenkantį plotą; gruntas 250 kPa, 14,5 kN/m² – prielaidos
    for (const a of [...(rs2 ? [-1] : []), ...c.aukstai]) el.push(E(`kolona-v${i}-${a < 0 ? 'r' : a}`, 'kolona', [c.x, c.y, a < 0 ? -H_RUSIO : a * H], [b, c.fasado ? 0.25 : 0.22, a < 0 ? H_RUSIO - 0.2 : H - (a + 1 < c.n ? 0.2 : 0)], `p-dazytas-${K.sija === 'gelzbetonis-C30' ? 'gelzbetonis' : 'mediena'}`, { aukstas: a, kampas: c.k, meta: { pertvaroje: !c.fasado } }));
    if (vt === 'lauke') el.push(E(`pam-k${i}`, 'pamatas', [c.x, c.y, -0.7], [pd, pd, 0.5], 'gelzbetonis-C30'));
  }
  if (rus.length) { el.push(Plo('pam-rusio', itrauk(st4(RK.st), -ts - 0.6), -H_RUSIO - 0.45, 0.45, 'gelzbetonis-C30', { rusis: 'pamatas', aukstas: -1 })); }
  for (const t of T) {
    const kont = t.st ? [st4(pastum(t))] : rs.filter((r) => r.turis === t.id).map((r) => (r.apvali ? r.poly : itrauk(r.poly, -0.02)));
    kont.forEach((k, i) => {
      const sk = bas.filter((b) => !b.lauke && viduje([b.x, b.y], k)).map(baseinoSkyle), r = rus.length && t.id === 'priekis';
      if (r) {                                                         // virš rūsio – laikanti perdanga, likusi dalis – grindys ant grunto
        const [a, b] = ribuKampas(k), [, , c, d] = RK.st, ls = st4(pl.patalpos.find((q) => q.id === 'laiptine1').skyle), rp = st4([a, b, c, d]);
        el.push(Plo('grindys-rusio', rp, -0.28, 0.28, 'gelzbetonis-C30', { rusis: 'perdanga', aukstas: -1, skyles: [ls], meta: { turis: t.id } })); 
        const X = Math.max(...k.map((q) => q[0])), Y = Math.max(...k.map((q) => q[1])); k = X - c > 0.3 ? [[c, b], [X, b], [X, Y], [a, Y], [a, d], [c, d]].map((q) => q.map((v) => apv(v))) : st4([a, d, X, Y]);
      }
      el.push(Plo(`grindys-${t.id}${i || ''}`, k, -0.2, 0.2, 'gelzbetonis-C30', { rusis: 'pamatas', ...(sk.length ? { skyles: sk } : {}), meta: { turis: t.id, grindys: true } }));
    });
  }
  // Grindų danga patalpomis: šlapioje zonoje – neslidi plytelė
  const DANGA = { sale: 'p-grindys-salei', galerija: 'p-grindys-salei', dusai: 'p-plytele-neslidi', 'wc-slapias': 'p-plytele-neslidi', wc: 'p-plytele-neslidi', garine: 'p-garines-mozaika', hamamas: 'p-garines-mozaika', rusiska: 'p-plytele-neslidi', sauna: 'p-plytele-neslidi', infra: 'p-termo', persirengimo: 'p-plytele-sviesi', vestibiulis: 'p-akmuo', koridorius: 'p-akmuo', kavine: 'v-azuolas', technine: 'gelzbetonis-C30', sandelis: 'gelzbetonis-C30', laiptine: 'p-akmuo' };
  for (const z of zonos) if (z.paskirtis !== 'terasa') { const sk = bas.filter((b) => b.r === z.id).map(baseinoSkyle), ls = pl.patalpos.find((q) => q.id === z.id)?.skyle; if (ls && z.nr0 === 1) sk.push(st4(ls)); if (ls && z.nr0 === 0 && rus.length && z.id === 'laiptine1') sk.push(st4(ls)); el.push(Plo(`danga-${z.id}`, z.kontura, z.z, 0.03, DANGA[z.paskirtis] || 'v-azuolas', { aukstas: z.nr0, sluoksnis: 'vidus', rusis: 'perdanga', ...(sk.length ? { skyles: sk } : {}), meta: { danga: true, slidumas: z.mikro.slid } })); }
    else { const sk = bas.filter((b) => b.r === z.id).map(baseinoSkyle); el.push(Plo(`terasa-${z.id}`, z.id === 'terasa' ? z.kontura : itrauk(z.kontura, 0.01), -0.12, 0.15, 'p-terasa', { rusis: 'perdanga', sluoksnis: 'aplinka', ...(sk.length ? { skyles: sk } : {}), meta: { terasa: true } })); }

  // Pirčių pakabinamos lubos ir šviestuvai
  const LUBOS = { sauna: [2.4, K.pirtis], infra: [2.3, 'p-sienos-kedras'], rusiska: [2.6, 'p-sienos-liepa'], garine: [2.6, 'p-garines-lubos'], hamamas: [3.1, 'p-hamamo-lubos'] };
  for (const z of zonos) {
    if (z.lauke) continue; const tr = T.find((t) => t.id === pl.patalpos.find((r) => r.id === z.id).turis) || {}, kup = tr.kupolai || tr.kupolas, L = z.z < 0 ? (/laipt/.test(z.id) ? null : [2.62, 'p-dazai']) : kup && z.paskirtis === 'hamamas' ? undefined : LUBOS[z.paskirtis], h = L ? L[0] : z.z < 0 ? -0.2 - z.z : z.h;
    if (L && !(kup && z.paskirtis === 'garine')) el.push(Plo(`lubos-${z.id}`, itrauk(z.kontura, 0.03), z.z + h, 0.05, L[1], { aukstas: z.nr0, sluoksnis: 'vidus', prie: `danga-${z.id}`, meta: { lubos: true } }));
    if ((tr.sale || kup || tr.id === 'namas' || tr.paviljonas) && !L) continue; const r = ribos(z.kontura), zv = ['garine', 'hamamas'].includes(z.paskirtis), zg = z.z < 0 ? 4 : zv ? 1.5 : L ? 3.4 : 2.6, nx = Math.max(1, Math.round(r.w / zg)), ny = Math.max(1, Math.round(r.d / zg)), P = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [r.x0 + (r.w * (i + 0.5)) / nx, r.y0 + (r.d * (j + 0.5)) / ny]; if (viduje(q, itrauk(z.kontura, 0.3)) && !(svietl.some((v) => v[2] === z.nr0 && Math.abs(v[0] - q[0]) < 0.9 && Math.abs(v[1] - q[1]) < 0.9))) P.push(q); }
    if (P.length) el.push(E(`sviesa-${z.id}`, 'sviestuvas', [...P[0], z.z + h - 0.03], zv ? [1.4, 1.4, 0.02] : [0.22, 0.22, 0.03], 'v-lempa', { aukstas: z.nr0, sluoksnis: 'iranga', modelis: zv ? 'p-zvaigzdes' : 'p-sviestuvas', prie: `danga-${z.id}`, kartoti: P.map((q) => [apv(q[0] - P[0][0]), apv(q[1] - P[0][1]), 0, 0]) }));
  }
  /* perdangos, stogai, sijos */
  const STOGAS = p.stogas, zalias = p.zalias;
  for (const t of T) {
    const h = tH(t), dang = zalias ? 'p-zalias-stogas' : 'p-stogo-danga';
    if (!t.st) {                                                       // rotondos dalys
      for (const r of rs.filter((q) => q.turis === t.id)) {
        if (r.apvali) {
          const { c, r: R } = r.apvali, Ro = R + ts + 0.7, hk = Math.max(2.2, R * 0.34), sm = 16, L = R;
          el.push(E('stogas-sale', 'perdanga', [...c, h], [2 * Ro, 2 * Ro, hk], 'p-stogas-medis', { modelis: 'p-stogas-kugis', kontura: apskr(...c, Ro, 36).map((q) => q.map((v) => apv(v))), storis: 0.22, meta: { stogas: true, vaizdui: { anga: 1.4 } } }));
          const sk = apv(Math.ceil((L / (K.lsk * 0.62)) * 20) / 20); kn.sijos.push({ turis: t.id, tarpatramis: apv(L), zingsnis: apv((2 * Math.PI * R) / sm / 2), aukstis: sk, vnt: sm });
          for (let i = 0; i < 24; i += 2) { const f = -Math.PI / 2 + i * (Math.PI / 12), v = [Math.cos(f), Math.sin(f)], kz = (q) => h + ((hk - 0.9) * (Ro - q)) / (Ro - 1.4) - 0.2 - sk / 2; el.push({ id: `sija-kugio${i}`, rusis: 'sija', aukstas: 0, sluoksnis: 'konstrukcija', kelias: [[c[0] + v[0] * (R - 0.05), c[1] + v[1] * (R - 0.05), kz(R - 0.05)], [c[0] + v[0] * 1.45, c[1] + v[1] * 1.45, kz(1.45)]].map((q) => q.map((x) => apv(x))), pos: [apv(c[0] + v[0] * R), apv(c[1] + v[1] * R), apv(h - 0.2)], dydis: [0.24, apv(sk), 0.3], profilis: `240x${Math.round(sk * 1000)}`, kampas: 0, medz: K.sija, kabo: true, meta: { dalis: 'gegnės', tarpatramis: apv(L) } }); }
          el.push(E('ziedas-virsus', 'sija', [...c, h + ((hk - 0.9) * (Ro - 1.5)) / (Ro - 1.4) - 0.25 - sk], [3, 3, 0.3], K.sija, { modelis: 'p-ziedas', kabo: true }));
        } else { const k = itrauk(r.poly, r.pleistas ? -0.28 : -0.05); el.push(Plo(`stogas-${r.id}`, k, h, 0.35, K.perdanga, { meta: { stogas: true } }), Plo(`danga-st-${r.id}`, itrauk(k, 0.12), h + 0.35, 0.1, dang, { meta: { stogas: true } })); }
      }
      continue;
    }
    const s = pastum(t), w = s[2] - s[0], d = s[3] - s[1], c = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2], vid = [t.st[2] - t.st[0], t.st[3] - t.st[1]];
    const kamb = rs.filter((r) => r.turis === t.id && r.st), tarp = Math.max(...kamb.map((r) => Math.min(r.st[2] - r.st[0], r.st[3] - r.st[1]))), atv = kamb.length === 1 && Math.min(...vid) > 6.5 || t.sale;
    kn.didziausias = Math.max(kn.didziausias, t.sale ? Math.min(...vid) : tarp);
    const plSt = apv(Math.max(K.perdanga === 'gelzbetonis-C30' ? 0.22 : 0.2, Math.ceil(((atv ? 5 : tarp) / K.kPl) * 50) / 50, Math.ceil(((1.48 * (kol.liko[t.id] || 0)) / 30 + 0.04) * 50) / 50), 2); if (!t.sale) kn.plokste = Math.max(kn.plokste, plSt);
    if (t.aukstu === 2) { const sk = [pl.patalpos.find((q) => q.id === 'laiptine1').skyle, pl.patalpos.find((q) => q.id === 'laiptine2')?.skyle].filter(Boolean).map(st4); el.push(Plo(`perdanga-${t.id}`, st4([t.st[0], t.st[1], t.st[2], t.st[3]]), H - plSt, plSt, K.perdanga, { aukstas: 0, skyles: sk })); }
    const rus1 = t.sale && !t.kupolas ? STOGAS : t.paviljonas || t.id === 'namas' ? 'dvislaitis' : 'plokscias';
    // Salės stogas visada iš klijuotos medienos ir CLT: lengvesnis, šiltas ir nebijo chloro garų kaip plienas
    const KS = t.sale && K.sija === 'gelzbetonis-C30' ? { sija: 'klijuota-mediena', lsk: 16, perdanga: 'p-klt' } : K;
    let sAsys = null;
    if (atv) {                                                         // sijos per trumpąjį tarpatramį
      const X = vid[0] <= vid[1], L = Math.min(...vid), I = Math.max(...vid), n = Math.max(2, Math.round(I / 5)), zg = I / n, bk = apv(Math.max(0.24, Math.ceil((h / 22 + L / 220) * 50) / 50), 2), 
        // Medinė sija: M = p·a·L²/8, σ ≤ 0,9·15,4 MPa, b = h/4,5 (p – stogo sluoksniai ir sniegas, prielaida)
        hM = KS.sija === 'klijuota-mediena' ? Math.cbrt((6 * 4.5 * ((zalias ? 9.5 : 7.8) * zg * L * L)) / 8 / 13900) : 0, ha = Math.max(0.24, Math.ceil(Math.max(L / KS.lsk, hM) * 25) / 25), b = Math.max(0.14, Math.ceil((ha / (hM ? 4.5 : 5)) * 50) / 50), m = [t.st[0] + vid[0] / 2, t.st[1] + vid[1] / 2];
      kn.sijos.push({ turis: t.id, tarpatramis: apv(L), zingsnis: apv(zg), aukstis: apv(ha), plotis: b, vnt: n - 1 });
      sAsys = Array.from({ length: n - 1 }, (_, i) => (X ? m[1] - c[1] : m[0] - c[0]) - I / 2 + zg * (i + 1));
      if (!t.kupolas) { const kart = Array.from({ length: n - 1 }, (_, i) => { const q = -I / 2 + zg * (i + 1); return X ? [0, apv(q), 0, 0] : [apv(q), 0, 0, 0]; });
        el.push(E(`sija-${t.id}`, 'sija', [...m, h - ha], [L, b, ha], KS.sija, { kampas: X ? 0 : 90, kartoti: kart, meta: { tarpatramis: apv(L), zingsnis: apv(zg), profilis: `${Math.round(b * 1000)}x${Math.round(ha * 1000)}` } }));
        el.push(E(`kolona-${t.id}`, 'kolona', [...m, 0], [bk, bk, h - ha], KS.sija, { kartoti: kart.flatMap(([a, q]) => [-1, 1].map((g) => (X ? [apv(g * (L / 2 - bk / 2 - 0.05)), q, 0, 0] : [a, apv(g * (L / 2 - bk / 2 - 0.05)), 0, 0]))) }));
        // Akustinės lamelių lubos tarp sijų (plokščiam stogui) ir žiediniai šviestuvai virš baseinų
        const kr2 = Array.from({ length: n }, (_, i) => { const q = -I / 2 + zg * (i + 0.5); return X ? [0, apv(q), 0, 0] : [apv(q), 0, 0, 0]; });
        if (t.sale && rus1 === 'plokscias') el.push(E(`lubos-${t.id}`, 'perdanga', [...m, h - 0.24], [apv(L - 0.1), apv(zg - b - 0.06), 0.22], 'p-sales-lameles', { sluoksnis: 'vidus', modelis: 'p-lubos-lameles', kampas: X ? 0 : 90, kartoti: kr2, meta: { lubos: true } }));
        if (t.sale) { const zz = Math.max(3, h - ha - 0.35), Z = bas.filter((q) => !q.lauke && viduje([q.x, q.y], st4(t.st)) && Math.min(q.w, q.d) > 2.4), P = Z.flatMap((q) => { const k = Math.max(1, Math.round(q.w / 7)); return Array.from({ length: k }, (_, i) => [q.x - q.w / 2 + (q.w * (i + 0.5)) / k, q.y]); }); if (P.length) el.push(E(`ziedai-${t.id}`, 'sviestuvas', [...P[0], zz], [2.2, 2.2, apv(h - zz - 0.02)], 'v-lempa', { sluoksnis: 'iranga', modelis: 'p-ziedo-lempa', kabo: true, kartoti: P.map((q) => [apv(q[0] - P[0][0]), apv(q[1] - P[0][1]), 0, 0]) })); } }
    }
    const st = (id, hh, model, medz, pl2 = 0.6, mt = {}) => { const X = w >= d; el.push(E(id, 'perdanga', [...c, h], [(X ? w : d) + pl2, (X ? d : w) + pl2 * 1.6, hh], medz, { modelis: model, kampas: X ? 0 : 90, meta: { stogas: true, vaizdui: mt } })); };
    if (rus1 === 'dvislaitis') gegnes(t, w, d, c, h, apv(Math.min(4.8, Math.min(w, d) * (t.paviljonas ? 0.5 : 0.3))), 0.7, sAsys || []), st(`stogas-${t.id}`, apv(Math.min(4.8, Math.min(w, d) * (t.paviljonas ? 0.5 : 0.3))), 'p-stogas-dvislaitis', p.stogoMedz || 'p-stogas-skarda', 0.7, { galai: K.siena === 'p-rastai-mediena' ? 'p-rastai' : 'p-termo' });
    else if (rus1 === 'arkinis') arkos(t, w, d, c, h, apv(Math.min(w, d) * 0.17), 0.8, sAsys || []), st(`stogas-${t.id}`, apv(Math.min(w, d) * 0.17), 'p-stogas-arkinis', 'p-stogas-skarda', 0.8, { galai: 'v-stiklas' });
    else if (rus1 === 'sedlinis') sedlai(t, w, d, c, h, 1.9, Math.max(2, Math.round(Math.max(w, d) / 5))), st(`stogas-${t.id}`, 1.9, 'p-stogas-sedlinis', 'p-stogas-skarda', 0, { sk: Math.max(2, Math.round(Math.max(w, d) / 5)), galai: 'p-termo' });
    else {
      const R = t.kupolas ? Math.min(...vid) * 0.36 : 0, sk = R ? [apskr(...c, R, 32)] : []; if (t.kupolas) kn.sijos.push({ turis: t.id, tarpatramis: apv(2 * R), zingsnis: 0, aukstis: 0.3, vnt: 1, kupolas: true });
      const kup = t.kupolai ? kamb.map((r) => ({ x: (r.st[0] + r.st[2]) / 2, y: (r.st[1] + r.st[3]) / 2, r: Math.min(r.st[2] - r.st[0], r.st[3] - r.st[1]) * 0.36 })).filter((q) => q.r > 0.7) : []; for (const q of kup) sk.push(apskr(q.x, q.y, q.r, 24));
      const vir = (t.aukstu || 1) - 1, pst = t.sale ? 0.3 : plSt, hv = h + pst, pt = 0.22, { kontura: kv, parapetai } = stogoKrastas(t, pt), SV = svieslangiai(t, vir, c, w), angos = [...sk, ...SV.map((q) => st4([q[0] - 0.5, q[1] - 0.5, q[0] + 0.5, q[1] + 0.5]))];
      el.push(Plo(`stogas-${t.id}`, kv, h, pst, KS.perdanga, { aukstas: vir, ...(angos.length ? { skyles: angos } : {}), meta: { stogas: true, ...(t.sale && KS.perdanga === 'p-klt' ? { tuscias: 0.47 } : {}) } }));   // 0,16 m CLT ir apšiltinimas
      const sk2 = [...sk.map((k) => itrauk(k, -0.12)), ...SV.map((q) => st4([q[0] - 0.55, q[1] - 0.55, q[0] + 0.55, q[1] + 0.55]))]; el.push(Plo(`danga-st-${t.id}`, kv, hv, 0.12, zalias && !t.kupolas && !t.kupolai ? 'p-zalias-stogas' : 'p-stogo-danga', { aukstas: vir, ...(sk2.length ? { skyles: sk2 } : {}), meta: { stogas: true } }));
      if (SV.length) el.push(E(`svieslangiai-${t.id}`, 'langas', [SV[0][0], SV[0][1], hv - 0.02], [1.2, 1.2, 0.5], 'v-stiklas', { aukstas: vir, modelis: 'p-svieslangis', kartoti: SV.map((q) => [apv(q[0] - SV[0][0]), apv(q[1] - SV[0][1]), 0, 0]) }));
      const pr = K.fasadas({ a: { r: t.id }, n: [0, 0] }), hp = pst + 0.45; parapetai.forEach(([x, y, L, k], i) => { el.push(E(`parapetas-${t.id}${i}`, 'pertvara', [x, y, h], [L, pt, hp], pr, { aukstas: vir, kampas: k, meta: { parapetas: true } })); el.push(E(`parapeto-skarda-${t.id}${i}`, 'pertvara', [x, y, h + hp], [L + (k ? 0 : 0.06), pt + 0.06, 0.03], 'v-antracitas', { aukstas: vir, kampas: k, meta: { parapetas: true, skarda: true } })); });
      if (t.kupolas) el.push(E(`kupolas-${t.id}`, 'perdanga', [...c, h + 0.05], [2 * R + 0.5, 2 * R + 0.5, R * 0.95], 'p-kupolas', { modelis: 'p-kupolas', kontura: kupK(...c, R + 0.25), storis: 0.3, meta: { stogas: true, vaizdui: { zvaigzdes: 1 } } }));
      kup.forEach((q, i) => el.push(E(`kupolas-${t.id}${i}`, 'perdanga', [q.x, q.y, h + 0.05], [2 * q.r + 0.4, 2 * q.r + 0.4, q.r * 0.9], 'p-kupolas', { modelis: 'p-kupolas', kontura: kupK(q.x, q.y, q.r + 0.2), storis: 0.3, meta: { stogas: true, vaizdui: { zvaigzdes: 1 } } })));
      if (t.id === 'priekis') el.push(E('stogo-ovk', 'iranga', [c[0] + w * 0.24, c[1] - d * 0.18, hv + 0.12], [w > 22 ? 4 : 2.6, 1.7, 1.6], 'v-metalas', { modelis: 'v-agregatas', sluoksnis: 'iranga', aukstas: vir }));
    }
  }
  // Plokščio stogo kraštas atkarpomis pagal kaimyną: lauke ir virš žemesnės dalies – parapetas, prie lygaus stogo – ištisai, prie aukštesnės dalies – iki jos sienos
  function stogoKrastas(t, pt) {
    const [a, b, c, d] = t.st, h = tH(t), krast = [0, 1, 2, 3].map((i) => {
      const o = i % 2 ? 0 : 1, lo = t.st[o], hi = t.st[o + 2], fix = t.st[i] + (i < 2 ? -0.05 : 0.05), B = [lo, hi, ...T.filter((q) => q.st).flatMap((q) => [q.st[o], q.st[o + 2]])].filter((v) => v >= lo && v <= hi).sort((p, q) => p - q).filter((v, k, m) => !k || v - m[k - 1] > 0.02), I = [];
      for (let k = 1; k < B.length; k++) { const v = (B[k - 1] + B[k]) / 2, n = i % 2 ? yraT(v, fix) : yraT(fix, v), dh = n ? tH(n) - h : null, tip = dh === null ? [ts, true] : dh < -0.3 ? [ts / 2, true] : dh > 0.3 ? [-ts / 2, false] : [0, false], g = I.at(-1); if (g && g.o === tip[0]) g.b = B[k]; else I.push({ a: B[k - 1], b: B[k], o: tip[0], par: tip[1], v: tip[1] ? tip[0] - pt : tip[0] }); }
      return I; });
    const [K0, K1, K2, K3] = krast, P = [], ded = (x, y) => { const q = P.at(-1); if (!q || Math.hypot(q[0] - x, q[1] - y) > 1e-3) P.push([apv(x), apv(y)]); };
    K1.forEach((g, k) => { ded(k ? g.a : a - K0[0].v, b - g.v); ded(k < K1.length - 1 ? g.b : c + K2[0].v, b - g.v); }); K2.forEach((g, k) => { if (k) ded(c + g.v, g.a); ded(c + g.v, k < K2.length - 1 ? g.b : d + K3.at(-1).v); });
    [...K3].reverse().forEach((g, k, m) => { if (k) ded(g.b, d + g.v); ded(k < m.length - 1 ? g.a : a - K0.at(-1).v, d + g.v); }); [...K0].reverse().forEach((g, k, m) => { if (k) ded(a - g.v, g.b); if (k < m.length - 1) ded(a - g.v, g.a); });
    const R = [], gal = (g) => (g.par ? g.o : g.v), vid = (g) => g.v;
    for (const [G, y, s1, i] of [[K1, b, -1, 1], [K3, d, 1, 3]]) G.forEach((g, k) => { if (!g.par) return; const x0 = k ? g.a : a - gal(i === 1 ? K0[0] : K0.at(-1)), x1 = k < G.length - 1 ? g.b : c + gal(i === 1 ? K2[0] : K2.at(-1)); if (x1 - x0 > 0.05) R.push([apv((x0 + x1) / 2), apv(y + s1 * (g.o - pt / 2)), apv(x1 - x0), 0]); });
    for (const [G, x, s1] of [[K0, a, -1], [K2, c, 1]]) G.forEach((g, k) => { const A = s1 < 0 ? K1[0] : K1.at(-1), Z = s1 < 0 ? K3[0] : K3.at(-1); if (!g.par) return; const y0 = k ? g.a : b - vid(A), y1 = k < G.length - 1 ? g.b : d + vid(Z); if (y1 - y0 > 0.05) R.push([apv(x + s1 * (g.o - pt / 2)), apv((y0 + y1) / 2), apv(y1 - y0), 90]); });
    return { kontura: P.filter((q, k) => { const u = P[(k + P.length - 1) % P.length], w = P[(k + 1) % P.length]; return Math.abs((q[0] - u[0]) * (w[1] - q[1]) - (q[1] - u[1]) * (w[0] - q[0])) > 1e-6; }), parapetai: R };
  }
  // Dvišlaitis stogas: gegnės kas ~1,1 m (ne žemesnės kaip 280 mm šiltinimo sluoksnis – prielaida), kraigo sija ant skersinių sienų. Apkrova 2,7 kN/m², mediena 15,4 MPa, įlinkis ≤ L/250 – prielaidos
  function gegnes(t, w, d, c, h, hh, pl2, asysS) {
    const X = w >= d, W = (X ? w : d) + pl2, D = ((X ? d : w) + pl2 * 1.6) / 2, T3 = (a, b, z) => (X ? [apv(c[0] + a), apv(c[1] + b), apv(z)] : [apv(c[0] - b), apv(c[1] + a), apv(z)]);
    const n = Math.max(3, Math.round((W - 1) / 1.1)), zg = (W - 1) / n, l = D - 0.35, cs = l / Math.hypot(l, hh), Ls = l / cs, sn = t.paviljonas ? 2.3 : 1 /* tarp namelių susikaupia sniegas – prielaida */, gb = l > 6.5 || t.paviljonas ? 0.1 : 0.08, gh = apv(Math.max(0.28, Math.ceil(Math.max(Math.sqrt((6 * 2.7 * zg * sn * Ls * Ls) / 8 / gb / 15400), Ls * Math.cbrt((12 * 5 * 250 * 2.05 * zg * sn) / (384 * 11.5e6 * gb))) * 50) / 50), 2);
    const kart = Array.from({ length: n + 1 }, (_, i) => T3(i * zg, 0, 0).map((v, q) => apv(v - T3(0, 0, 0)[q]))), zl = (b) => h + hh * (1 - b / D) - (0.25 + gh / 2) / cs;
    for (const g of [-1, 1]) el.push({ id: `gegnes-${t.id}${g < 0 ? 'a' : 'b'}`, rusis: 'sija', aukstas: (t.aukstu || 1) - 1, sluoksnis: 'konstrukcija', kelias: [T3(-W / 2 + 0.5, g * (D - 0.15), zl(D - 0.15)), T3(-W / 2 + 0.5, g * 0.02, zl(0.02))], pos: T3(-W / 2 + 0.5, g * (D - 0.15), zl(D - 0.15)), dydis: [gb, gh, 0.3], profilis: `${Math.round(gb * 1000)}x${Math.round(gh * 1000)}`, kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: kart, meta: { pav: 'Gegnės', dalis: 'gegnės', tarpatramis: apv(l), zingsnis: apv(zg), profilis: `${Math.round(gb * 1000)}x${Math.round(gh * 1000)}` } });
    // Kraigo sijos atramos: skersinės sienos, kertančios kraigo liniją, ir galinės sienos
    const Lk = X ? w : d, ats = []; for (const s of at) { if (s.a.aukstas !== (t.aukstu || 1) - 1 || (s.a.turis !== t.id && s.b?.turis !== t.id) || isorine(s)) continue; const i = X ? 0 : 1, j = 1 - i;
      if (Math.abs(s.u[i]) > 0.9) { if (Math.abs(s.p0[j] - c[j]) < 0.12) for (const [q, tt] of [[s.p0, 0], [s.p1, s.L]]) if (!s.angos.some((o) => Math.abs(o.t - tt) < o.w / 2 + 0.15)) ats.push(q[i] - c[i] + (tt ? -0.02 : 0.02) * Math.sign(s.u[i])); continue; }   // pertvara po pačiu kraigu
      if (Math.abs(s.u[i]) > 0.1) continue; const a = Math.min(s.p0[j], s.p1[j]) - c[j], b = Math.max(s.p0[j], s.p1[j]) - c[j]; if (a < 0.01 && b > -0.01 && !s.angos.some((o) => Math.abs(s.p0[j] + s.u[j] * o.t - c[j]) < o.w / 2 + 0.15)) ats.push(s.p0[i] - c[i]); }
    const g0 = -Lk / 2 + ts / 2, g1 = Lk / 2 - ts / 2, A = [g0]; for (const v of ats.sort((a, b) => a - b)) if (v - A.at(-1) > 1.2 && g1 - v > 1.2) A.push(v); A.push(g1);
    const rem = [...A, ...asysS.filter((v) => A.every((q) => Math.abs(q - v) > 0.6))].sort((a, b) => a - b), tar = Math.max(...rem.slice(1).map((v, i) => v - rem[i])), M = (2.7 * l * sn * tar * tar) / 8, kh = apv(Math.max(0.24, Math.ceil(Math.max(Math.cbrt((6 * 2.8 * M) / 13900), tar / 20) * 25) / 25), 2), kb = apv(Math.max(0.12, Math.ceil((kh / 2.8) * 50) / 50), 2), zv = h + hh - (0.25 + gh * 0.55) / cs;
    const nr = (t.aukstu || 1) - 1, hs = zv - kh, ks = apv(Math.max(0.16, Math.ceil((hs / 28) * 50) / 50), 2), nuo0 = (P) => P.map((v) => { const a = T3(v, 0, 0), b = T3(P[0], 0, 0); return [apv(a[0] - b[0]), apv(a[1] - b[1]), 0, 0]; });
    // Kraigas – atkarpos nuo atramos iki atramos
    rem.slice(1).forEach((v, i) => el.push(E(`kraigas-${t.id}${i || ''}`, 'sija', T3((v + rem[i]) / 2, 0, hs), [apv(v - rem[i]), kb, kh], 'klijuota-mediena', { aukstas: nr, kampas: X ? 0 : 90, kabo: true, meta: { pav: 'Kraigo sija', dalis: 'kraigo ilginis', tarpatramis: apv(v - rem[i]), profilis: `${Math.round(kb * 1000)}x${Math.round(kh * 1000)}` } })));
    // Statramsčiai: vieno namo formoje – nuo grindų (paslėpti pertvarose, po jais pėdos), salėje ir paviljonuose – ant sijų ir sienų, kad langai liktų laisvi
    const ant = t.id === 'namas' ? asysS : rem;
    if (t.id === 'namas') {
      el.push(E(`statramsciai-${t.id}`, 'kolona', T3(A[0], 0, 0), [ks, ks, apv(hs)], 'klijuota-mediena', { aukstas: 0, kartoti: nuo0(A), meta: { pav: 'Kraigo statramsčiai', pertvaroje: true } }));
      const V = A.slice(1, -1), pd = apv(Math.max(0.8, Math.sqrt((2.7 * l * tar + 15) / 170)), 1); if (V.length) el.push(E(`pam-kraigo-${t.id}`, 'pamatas', T3(V[0], 0, -0.7), [pd, pd, 0.5], 'gelzbetonis-C30', { kartoti: nuo0(V) }));
    }
    if (ant.length && hs - h > 0.1) { const p0 = T3(ant[0], 0, h); el.push({ id: `kraigo-spyriai-${t.id}`, rusis: 'rysys', aukstas: nr, sluoksnis: 'konstrukcija', kelias: [p0, [p0[0], p0[1], apv(hs)]], pos: p0, dydis: [ks, ks, 0.3], profilis: `${Math.round(ks * 1000)}x${Math.round(ks * 1000)}`, kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: nuo0(ant), meta: { pav: 'Kraigo statramsčiai ant sijų ir sienų' } }); }
    kn.sijos.push({ turis: t.id, tarpatramis: apv(tar), zingsnis: apv(l), aukstis: kh, plotis: kb, vnt: 1, kraigas: true });
  }
  // Arkinis stogas: virš kiekvienos salės sijos – lenkta gegnė, paremta statramsčiais kas ≤ 4,5 m; galuose – ant galinių sienų
  function arkos(t, w, d, c, h, hh, pl2, asysS) {
    const X = w >= d, W = (X ? w : d) + pl2, D = (X ? d : w) + pl2 * 1.6, R = (D * D) / 8 / hh + hh / 2, ce = hh - R, gh = 0.44, r0 = R - 0.23 - gh / 2, T3 = (a, b, z) => (X ? [apv(c[0] + a), apv(c[1] + b), apv(z)] : [apv(c[0] - b), apv(c[1] + a), apv(z)]), nr = (t.aukstu || 1) - 1;
    const V = [-W / 2 + 0.75, ...asysS, W / 2 - 0.75], o = T3(0, 0, 0), kart = V.map((v) => T3(v - V[0], 0, 0).map((q, i) => apv(q - o[i]))), As = Math.min(Math.asin(Math.min(1, (D / 2 - 0.45) / r0)), Math.acos(Math.min(1, (0.12 + gh / 2 - ce) / r0))), dal = Math.max(2, Math.ceil((2 * r0 * Math.sin(As)) / 4.5)), M = 3;
    const T2 = (f) => [Math.sin(f) * r0, h + ce + Math.cos(f) * r0], fi = (i) => Math.asin((-1 + (2 * i) / dal) * Math.sin(As));
    for (let i = 0; i < dal; i++) { const kelias = Array.from({ length: M + 1 }, (_, k) => { const [b, z] = T2(fi(i) + ((fi(i + 1) - fi(i)) * k) / M); return T3(V[0], b, z); }); el.push({ id: `arkos-${t.id}${i}`, rusis: 'sija', aukstas: nr, sluoksnis: 'konstrukcija', kelias, pos: kelias[0], dydis: [0.2, gh, 0.3], profilis: `200x${gh * 1000}`, kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: kart, meta: { pav: 'Lenktos gegnės', dalis: 'gegnės', profilis: `200x${gh * 1000}` } }); }
    for (let i = 1; i < dal; i++) { const [b, z] = T2(fi(i)), p0 = T3(V[0], b, h); el.push({ id: `spyriai-${t.id}${i}`, rusis: 'rysys', aukstas: nr, sluoksnis: 'konstrukcija', kelias: [p0, T3(V[0], b, z - gh / 2)], pos: p0, dydis: [0.18, 0.18, 0.3], profilis: '180x180', kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: kart, meta: { pav: 'Stogo statramsčiai ant sijų' } }); }
  }
  // Šėdinis stogas: gegnės kas ~1,1 m nuo žemosios briaunos iki viršutinės sijos virš švieslangio; ją laiko statramsčiai kas ≤ 3,2 m. Lataką užpusto sniegas – apkrova × 1,5 (prielaida)
  function sedlai(t, w, d, c, h, hh, n) {
    const X = w >= d, W = X ? w : d, D = X ? d : w, L = W / n, nr = (t.aukstu || 1) - 1, T3 = (a, b, z) => (X ? [apv(c[0] + a), apv(c[1] + b), apv(z)] : [apv(c[0] - b), apv(c[1] + a), apv(z)]), nuo = (P) => P.map(([a, b]) => { const q = T3(a, b, 0), o = T3(...P[0], 0); return [apv(q[0] - o[0]), apv(q[1] - o[1]), 0, 0]; });
    const nz = Math.max(3, Math.round((D - 0.7) / 1.1)), zg = (D - 0.7) / nz, Ls = Math.hypot(L, hh - 0.28), gb = 0.1, gh = apv(Math.max(0.24, Math.ceil(Math.max(Math.sqrt((6 * 2.7 * 1.5 * zg * Ls * Ls) / 8 / gb / 15400), Ls * Math.cbrt((12 * 5 * 250 * 2.05 * 1.5 * zg) / (384 * 11.5e6 * gb))) * 50) / 50), 2), nuol = Math.atan2(hh - 0.28, L), zem = (0.23 + gh / 2) / Math.cos(nuol), zz = (u) => h + 0.28 + ((hh - 0.28) * u) / L - zem;
    const u0 = Math.max(0.2, ((zem - 0.28 + gh / 2 + 0.02) * L) / (hh - 0.28)), P = [], S2 = []; for (let i = 0; i < n; i++) for (let j = 0; j <= nz; j++) P.push([-W / 2 + L * i + u0, -D / 2 + 0.35 + j * zg]);
    const k0 = T3(...P[0], zz(u0)); el.push({ id: `gegnes-${t.id}`, rusis: 'sija', aukstas: nr, sluoksnis: 'konstrukcija', kelias: [k0, T3(P[0][0] + L - u0 - 0.2, P[0][1], zz(L - 0.2))], pos: k0, dydis: [gb, gh, 0.3], profilis: `100x${Math.round(gh * 1000)}`, kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: nuo(P), meta: { pav: 'Gegnės', dalis: 'gegnės', tarpatramis: apv(L), zingsnis: apv(zg), profilis: `100x${Math.round(gh * 1000)}` } });
    const m1 = Math.max(2, Math.ceil((D - 0.6) / 3.2)), ts2 = (D - 0.6) / m1, vh = 0.32, zv = zz(L - 0.28) - gh / 2 - vh, V = []; for (let i = 0; i < n; i++) for (let j = 0; j < m1; j++) V.push([-W / 2 + L * (i + 1) - 0.28, -D / 2 + 0.3 + ts2 * (j + 0.5)]);
    el.push(E(`virsutines-${t.id}`, 'sija', T3(...V[0], zv), [apv(ts2), 0.14, vh], 'klijuota-mediena', { aukstas: nr, kampas: X ? 90 : 0, kabo: true, kartoti: nuo(V), meta: { pav: 'Viršutinė švieslangio sija', dalis: 'ilginis', tarpatramis: apv(ts2), profilis: '140x320' } }));
    for (let i = 0; i < n; i++) for (let j = 0; j <= m1; j++) S2.push([-W / 2 + L * (i + 1) - 0.28, -D / 2 + 0.3 + ts2 * j]);
    const p0 = T3(...S2[0], h); el.push({ id: `sedlu-spyriai-${t.id}`, rusis: 'rysys', aukstas: nr, sluoksnis: 'konstrukcija', kelias: [p0, [p0[0], p0[1], apv(zv)]], pos: p0, dydis: [0.14, 0.14, 0.3], profilis: '140x140', kampas: 0, medz: 'klijuota-mediena', kabo: true, kartoti: nuo(S2), meta: { pav: 'Švieslangio statramsčiai' } });
  }
  // Švieslangiai virš patalpų be langų: koridoriaus, persirengimo, dušų
  function svieslangiai(t, vir, c, w) {
    if (t.kupolai || t.kupolas || t.sale) return []; const isv = [];
    for (const r of pl.patalpos) if (r.st && r.aukstas === vir && (r.turis === t.id) && ['koridorius', 'persirengimo', 'dusai', 'galerija'].includes(r.r)) {
      const [a, b, x, y] = r.st, W = x - a, D = y - b; if (Math.min(W, D) < 1.7) continue; const n = Math.max(1, Math.round((W * D) / 26)), X = W >= D; for (let i = 0; i < n; i++) isv.push([apv(X ? a + (W * (i + 0.5)) / n : (a + x) / 2), apv(X ? (b + y) / 2 : b + (D * (i + 0.5)) / n)]);
    }
    return isv.filter((q) => !(t.id === 'priekis' && Math.abs(q[0] - c[0] - w * 0.24) < 3 && Math.abs(q[1] - (t.st[1] + t.st[3]) / 2 + (t.st[3] - t.st[1]) * 0.18) < 1.8));
  }
  /* įėjimas: stogelis, takas, suoliukai; tvenkinys su lieptu */
  const ie = zonos.find((z) => z.id === 'vestibiulis'), ied = ie?.durys.find((q) => q.tipas === 'iejimas');
  if (ied) {
    const x = ied.pos[0], y0 = ied.pos[1] + ts, W = 5.2, G = 2.6, ap2 = () => ({ sluoksnis: 'aplinka' });
    el.push(E('stogelis', 'perdanga', [x, y0 + G / 2, 2.85], [W, G, 0.18], 'v-antracitas', { ...ap2(), meta: { stogelis: true, vaizdui: {} }, modelis: 'p-stogelis' }), E('stogelio-kolonos', 'kolona', [x, y0 + G - 0.25, 0], [0.12, 0.12, 2.85], 'v-antracitas', { sluoksnis: 'aplinka', kartoti: [[-W / 2 + 0.25, 0, 0, 0], [W / 2 - 0.25, 0, 0, 0]], prie: 'zeme' }));
    el.push(E('iejimo-aikstele', 'zenklas', [x, y0 + G / 2, -0.008], [W, G, 0.01], 'p-klintis', { sluoksnis: 'aplinka' }));   // plane rodo stogelio plotą – be jo kolonos atrodo kaip atsitiktiniai taškai
    el.push(E('takas-iejimo', 'perdanga', [x, y0 + 5, -0.06], [4, 10, 0.05], 'p-akmuo', { sluoksnis: 'aplinka' }), E('iejimo-suoliukai', 'suolas', [x + 4.6, y0 + 1, 0], [2, 0.45, 0.45], 'v-azuolas', { sluoksnis: 'aplinka', modelis: 'v-suoliukas', kartoti: [[0, 0, 0, 0], [-9.2, 0, 0, 0]] }), E('iejimo-vazonai', 'baldas', [x + 3.1, y0 + 0.6, 0], [0.58, 0.58, 1.8], 'v-augalas', { sluoksnis: 'aplinka', modelis: 'v-augalas', kartoti: [[0, 0, 0, 0], [-6.2, 0, 0, 0]] }));
  }
  if (p.tvenkinys && pl.ter) {
    const [x0, y0, x1] = pl.ter, cx = (x0 + x1) / 2, R = Math.max(11, (x1 - x0) * 0.75), cy = y0 - R * 0.55 - 1.2, kr = Array.from({ length: 44 }, (_, i) => { const f = (i * 2 * Math.PI) / 44, q = 1 + 0.10 * Math.sin(2 * f + 1) + 0.06 * Math.sin(3 * f) + 0.03 * Math.sin(5 * f + 2); return [cx + R * q * Math.cos(f), Math.min(y0 - 1.1, cy + R * 0.6 * q * Math.sin(f))]; });
    el.push(Plo('tvenkinio-krastas', itrauk(kr, -0.7), -0.1, 0.06, 'p-krantas', { sluoksnis: 'aplinka', rusis: 'perdanga', skyles: [kr.map((q) => q.map((v) => apv(v)))] }), Plo('tvenkinys', kr, -0.1, 0.08, 'p-tvenkinys', { sluoksnis: 'aplinka', rusis: 'iranga', meta: { naturalus: true, plotas: apv(plotas(kr), 0) } }));
    el.push(E('lieptas', 'perdanga', [cx, y0 - 4.4, 0], [2, 8.8, 0.35], 'p-terasa', { sluoksnis: 'aplinka', modelis: 'p-lieptas' }));
  }

  /* terasos girlianda: stulpeliai palei išorinį kraštą (už lentų, kad netrukdytų gultams ir kubilams), tarp jų – lempučių laidas */
  const ter = zonos.find((z) => z.id === 'terasa');
  if (ter) {
    const K = ter.kontura, A = plotasZ(K) > 0 ? 1 : -1, vidus = zonos.filter((z) => !z.lauke && z.nr0 === 0), lx = p.tvenkinys && pl.ter ? (pl.ter[0] + pl.ter[2]) / 2 : null; let nr = 0;
    K.forEach((a, i) => {
      const b = K[(i + 1) % K.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1] * A, -u[0] * A];   // n – į lauką
      if ([0.1, 0.5, 0.9].some((q) => vidus.some((z) => viduje([a[0] + u[0] * L * q + n[0] * 0.9, a[1] + u[1] * L * q + n[1] * 0.9], z.kontura)))) return;
      // laisvos krašto dalys: lieptas lieka tarp stulpelių
      let m = Math.max(1, Math.round(L / 4.2)); if (lx !== null && Math.abs(u[0]) > 0.9 && m % 2 === 0) m += 1;
      // kampe stulpelis bendras su gretimu kraštu, prie pastato – už sienos storio
      const gal = (P, sg) => ([0.3, 0.6].some((q) => [0.09, -0.5].some((g) => vidus.some((z) => viduje([P[0] + sg * u[0] * q + n[0] * g, P[1] + sg * u[1] * q + n[1] * g], z.kontura)))) ? ts + 0.1 : -0.09), g0 = gal(a, -1), s = (L - g0 - gal(b, 1)) / m, t = (k) => [apv(u[0] * s * k), apv(u[1] * s * k), 0, 0];
      const p0 = [a[0] + u[0] * (s / 2 + g0) + n[0] * 0.09, a[1] + u[1] * (s / 2 + g0) + n[1] * 0.09], vanduo = (k) => bas.some((q) => q.lauke && Math.hypot(Math.max(0, Math.abs(p0[0] + u[0] * s * k - n[0] * 1.5 - q.x) - q.w / 2), Math.max(0, Math.abs(p0[1] + u[1] * s * k - n[1] * 1.5 - q.y) - q.d / 2)) < 2.4);
      // prie pakelto baseino – be šviesos dėmės ant lentų (ji prasišviestų per vandenį)
      for (const v of [false, true]) { const T2 = Array.from({ length: m }, (_, k) => k).filter((k) => vanduo(k) === v); if (T2.length) el.push(E(`girlianda-${nr++}`, 'sviestuvas', [p0[0] + u[0] * s * T2[0], p0[1] + u[1] * s * T2[0], 0], [s, 0.08, 2.75], 'v-antracitas', { sluoksnis: 'aplinka', modelis: 'p-girlianda', kampas: apv((Math.atan2(u[1], u[0]) * 180) / Math.PI, 2), prie: 'zeme', kartoti: T2.map((k) => t(k - T2[0])), meta: { pav: 'Terasos šviesų girlianda', vaizdui: { i: A, ...(v ? { beDemes: true } : {}) } } })); }
    });
  }

  /* sieniniai šviestuvai abipus terasos ir kiemo durų: tarpulangyje, kuris prie durų lieka visada (≥ 0,25 m) */
  let sn = 0;
  for (const z of zonos) if (!z.lauke && z.nr0 === 0) for (const q of z.durys || []) {
    if (q.tipas !== 'terasa') continue; const K = z.kontura; let u = null, bd = 0.1;
    K.forEach((a, i) => { const b = K[(i + 1) % K.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; const v = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t = (q.pos[0] - a[0]) * v[0] + (q.pos[1] - a[1]) * v[1], d = Math.abs((q.pos[0] - a[0]) * v[1] - (q.pos[1] - a[1]) * v[0]); if (d < bd && t > 0 && t < L) { bd = d; u = v; } });
    if (!u) continue; const A = plotasZ(K) > 0 ? 1 : -1, n = [u[1] * A, -u[0] * A], r = q.plotis / 2 + 0.125, P = (g) => [q.pos[0] + u[0] * r * g + n[0] * (ts + 0.055), q.pos[1] + u[1] * r * g + n[1] * (ts + 0.055)], p1 = P(-1), p2 = P(1);
    el.push(E(`sieninis-${sn++}`, 'sviestuvas', [...p1, 1.85], [0.09, 0.11, 0.3], 'v-antracitas', { sluoksnis: 'iranga', modelis: 'p-sieninis', kampas: apv((Math.atan2(-n[0], n[1]) * 180) / Math.PI, 2), prie: `s0-${z.id}`, kartoti: [[0, 0, 0, 0], [apv(p2[0] - p1[0]), apv(p2[1] - p1[1]), 0, 0]], meta: { pav: 'Sieninis lauko šviestuvas' } }));
  }

  /* laiptinės: dviejų maršų laiptai ir liftas toje pačioje šachtoje */
  for (const r of pl.patalpos) if (r.r === 'laiptine' && r.lx) {
    const { x, y, sg } = r.lx, z = r.aukstas < 0 ? -H_RUSIO : r.aukstas * H, vir = pl.patalpos.some((q) => q.id.startsWith(r.id.slice(0, 9)) && q.aukstas === r.aukstas + 1), hh = r.aukstas < 0 ? H_RUSIO : H;
    if (vir) el.push(E(`laiptai-${r.id}`, 'laiptai', [x, y, z], [2.5, 4.2, hh], 'gelzbetonis-C30', { aukstas: r.aukstas, modelis: 'p-laiptai', meta: { plotis: 1.2, pakopos: Math.ceil(hh / 0.165) } }));
    if (r.id.startsWith('laiptine1')) el.push(E(`liftas-${r.id}`, 'liftas', [r.lx.lx, r.lx.ly, z], [1.7, 1.9, 2.6], 'v-stiklas', { aukstas: r.aukstas, modelis: 'p-liftas', sluoksnis: 'iranga', kampas: sg > 0 ? 0 : 0, meta: { kabina: '1,1 × 1,4 m' } }));
  }
  /* baseinų vonios */
  // Lauko baseinas pakeltas 0,42 m virš terasos: kraštas – suolelis, į vandenį nekrenta lapai ir žvyras
  for (const b of bas) el.push({ id: `baseinas-${b.id}`, rusis: 'baseinas', aukstas: 0, sluoksnis: 'iranga', zona: b.r, pos: [b.x, b.y, apv(-Math.max(...b.gyliai) - 0.15 + (b.lauke ? 0.42 : 0))], dydis: [b.w, b.d, apv(Math.max(...b.gyliai) + 0.15)], kampas: 0, modelis: 'p-baseinas', medz: b.t < 20 ? 'p-plytele-melyna' : 'p-plytele-zalsva', meta: { pav: b.pav, gyliai: b.gyliai, t: b.t, takeliai: b.takeliai || 0, turis: b.turis, plotas: b.plotas, laiptai: true, turekle: true, sienele: 0.25, vaizdui: { gyliai: b.gyliai, takeliai: b.takeliai || 0, forma: b.forma || 'staciakampis', saltas: b.t < 20, masazas: !!b.masazas, pakeltas: !!b.lauke } } });
  /* vėdinimo magistralė virš šlapios zonos */
  const sg = T.find((t) => t.sale), gl = pl.patalpos.find((r) => r.id === 'galerija');
  if (sg?.st && gl?.st) { const dO = apv(Math.min(0.8, 0.3 + plotas(st4(sg.st)) / 900)); el.push({ id: 'ortakis-sales', rusis: 'ortakis', aukstas: 0, sluoksnis: 'inzinerija', kelias: [[sg.st[0] + 0.6, gl.st[1] + 0.6, H - 0.55], [sg.st[2] - 0.6, gl.st[1] + 0.6, H - 0.55]].map((q) => q.map((v) => apv(v))), pos: [apv((sg.st[0] + sg.st[2]) / 2), apv(gl.st[1] + 0.6), apv(H - 0.55)], dydis: [0.3, 0.3, 0.3], profilis: `CHS${Math.round(dO * 500)}x2`, kampas: 0, medz: 'v-metalas', prie: `stogas-galerija` }); }
  // Matomos perdangos ir sijos dažytos: viduje nelieka pilko betono (vakare – juodų lubų)
  for (const e of el) if (e.medz === 'gelzbetonis-C30' && e.sluoksnis === 'konstrukcija' && ['perdanga', 'sija'].includes(e.rusis)) e.medz = 'p-dazytas-gelzbetonis';
  return { el, kn };
}
