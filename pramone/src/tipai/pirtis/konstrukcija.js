// Laikančioji dalis: pamatai, grindų ir perdangų plokštės, stogai, sijos su kolonomis, laiptinės, baseinų vonios, šachtos ir ortakiai.
// Skerspjūviai – preliminarūs, iš tarpatramio ir žingsnio; neperžiūrėta konstruktoriaus.
import { apv, itrauk, plotas, ribos, viduje } from '../../vidus/geom.js';
import { H, H_RUSIO } from './planas.js';
import { isorine } from './sienos.js';

export const KONSTR = {
  rastai: { pav: 'Rąstai / tašai', siena: 'p-rastai', ts: 0.28, tp: 0.12, sija: 'klijuota-mediena', lsk: 16, perdanga: 'mediena', kPl: 26 },
  klt: { pav: 'Kryžmai klijuota mediena (CLT)', siena: 'p-klt', ts: 0.34, tp: 0.12, sija: 'klijuota-mediena', lsk: 17, perdanga: 'p-klt', kPl: 28 },
  muras: { pav: 'Mūras su gelžbetonio perdangomis', siena: 'muras', ts: 0.45, tp: 0.12, sija: 'gelzbetonis-C30', lsk: 12, perdanga: 'gelzbetonis-C30', kPl: 30 },
  gelzbetonis: { pav: 'Monolitinis gelžbetonis', siena: 'gelzbetonis-C30', ts: 0.42, tp: 0.12, sija: 'gelzbetonis-C30', lsk: 13, perdanga: 'gelzbetonis-C30', kPl: 30 },
  plienas: { pav: 'Plieno rėmas su CLT plokštėmis', siena: 'p-klt', ts: 0.36, tp: 0.12, sija: 'plienas', lsk: 20, perdanga: 'p-klt', kPl: 28 },
};
const st4 = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const E = (id, rusis, pos, dydis, medz, kt = {}) => ({ id, rusis, aukstas: 0, sluoksnis: 'konstrukcija', pos: pos.map((v) => apv(v)), dydis: dydis.map((v) => apv(v)), kampas: 0, medz, ...kt });
const Plo = (id, kontura, z, storis, medz, kt = {}) => { const r = ribos(kontura); return { id, rusis: 'perdanga', aukstas: 0, sluoksnis: 'konstrukcija', pos: [apv((r.x0 + r.x1) / 2), apv((r.y0 + r.y1) / 2), apv(z)], dydis: [apv(r.w), apv(r.d), storis], kampas: 0, kontura: kontura.map((q) => [apv(q[0]), apv(q[1])]), storis, medz, ...kt }; };
const apskr = (x, y, r, n = 24) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), y + r * Math.sin((i * 2 * Math.PI) / n)]);
export const baseinoSkyle = (b) => (b.forma === 'apvalus' ? apskr(b.x, b.y, b.w / 2, 36) : st4([b.x - b.w / 2, b.y - b.d / 2, b.x + b.w / 2, b.y + b.d / 2]));

export function konstrukcija(pl, at, K, p, zonos) {
  const el = [], T = pl.turiai, kn = { sijos: [], plokste: 0, didziausias: 0 }, bas = pl.baseinai;
  const ts = K.ts, tH = (t) => t.h * (t.aukstu || 1), yraT = (x, y) => T.find((t) => t.st && x > t.st[0] && x < t.st[2] && y > t.st[1] && y < t.st[3]);
  const rs = pl.patalpos.filter((r) => r.aukstas === 0 && !r.lauke), rus = pl.patalpos.filter((r) => r.aukstas === -1);
  // Kraštų poslinkiai: išorėn – iki sienos išorės; prie aukštesnio kaimyno – iki jo sienos; prie žemesnio – iki sienos ašies krašto
  const pastum = (t, is = ts) => { const [a, b, c, d] = t.st, f = (P) => { const N = P.map(([x, y]) => yraT(x, y)); const g = N.filter(Boolean); if (!g.length) return is; const h = Math.max(...g.map(tH)); return h > tH(t) + 0.3 ? -ts / 2 : h < tH(t) - 0.3 ? ts / 2 : 0; }, S = [0.12, 0.5, 0.88]; return [a - f(S.map((k) => [a - 0.05, b + (d - b) * k])), b - f(S.map((k) => [a + (c - a) * k, b - 0.05])), c + f(S.map((k) => [c + 0.05, b + (d - b) * k])), d + f(S.map((k) => [a + (c - a) * k, d + 0.05]))]; };

  /* pamatai */
  let nr = 0; const ziemes = (s) => rus.length && s.a.turis === 'priekis';
  for (const s of at) if (s.a.aukstas === 0 && s.L > 0.3 && (isorine(s) || (s.b && s.t > 0.2)) && !ziemes(s)) { const o = isorine(s) ? s.t / 2 : 0; el.push(E(`pam-${nr++}`, 'pamatas', [(s.p0[0] + s.p1[0]) / 2 + s.n[0] * o, (s.p0[1] + s.p1[1]) / 2 + s.n[1] * o, -1.3], [s.L + 0.3, Math.max(0.5, s.t + 0.1), 1.1], 'gelzbetonis-C30', { kampas: apv(s.k, 2) })); }
  if (rus.length) { const r = pl.pr.priekis0 || T.find((t) => t.id === 'priekis').st; el.push(Plo('pam-rusio', itrauk(st4(r), -ts - 0.3), -H_RUSIO - 0.45, 0.45, 'gelzbetonis-C30', { rusis: 'pamatas', aukstas: -1 })); }
  for (const t of T) {
    const kont = t.st ? [st4(pastum(t))] : rs.filter((r) => r.turis === t.id).map((r) => (r.apvali ? r.poly : itrauk(r.poly, -0.02)));
    kont.forEach((k, i) => { const sk = bas.filter((b) => !b.lauke && viduje([b.x, b.y], k)).map(baseinoSkyle), r = rus.length && t.id === 'priekis'; if (r) sk.push(st4(pl.patalpos.find((q) => q.id === 'laiptine1').skyle)); el.push(Plo(`grindys-${t.id}${i || ''}`, k, -0.2, 0.2, 'gelzbetonis-C30', { rusis: r ? 'perdanga' : 'pamatas', ...(sk.length ? { skyles: sk } : {}), meta: { turis: t.id, grindys: true } })); });
  }
  // Grindų danga patalpomis: šlapioje zonoje – neslidi plytelė
  const DANGA = { sale: 'p-plytele-neslidi', galerija: 'p-plytele-neslidi', dusai: 'p-plytele-neslidi', 'wc-slapias': 'p-plytele-neslidi', wc: 'p-plytele-neslidi', garine: 'p-mozaika', hamamas: 'p-marmuras', rusiska: 'p-plytele-neslidi', sauna: 'p-plytele-neslidi', infra: 'p-termo', persirengimo: 'p-plytele-sviesi', vestibiulis: 'p-akmuo', koridorius: 'p-akmuo', kavine: 'v-azuolas', technine: 'gelzbetonis-C30', sandelis: 'gelzbetonis-C30', laiptine: 'p-akmuo' };
  for (const z of zonos) if (z.paskirtis !== 'terasa') { const sk = bas.filter((b) => b.r === z.id).map(baseinoSkyle), ls = pl.patalpos.find((q) => q.id === z.id)?.skyle; if (ls && z.nr0 === 1) sk.push(st4(ls)); if (ls && z.nr0 === 0 && rus.length && z.id === 'laiptine1') sk.push(st4(ls)); el.push(Plo(`danga-${z.id}`, z.kontura, z.z, 0.03, DANGA[z.paskirtis] || 'v-azuolas', { aukstas: z.nr0, sluoksnis: 'vidus', rusis: 'perdanga', ...(sk.length ? { skyles: sk } : {}), meta: { danga: true, slidumas: z.mikro.slid } })); }
    else { const sk = bas.filter((b) => b.r === z.id).map(baseinoSkyle); el.push(Plo(`terasa-${z.id}`, z.id === 'terasa' ? z.kontura : itrauk(z.kontura, 0.01), -0.12, 0.15, 'p-terasa', { rusis: 'perdanga', sluoksnis: 'aplinka', ...(sk.length ? { skyles: sk } : {}), meta: { terasa: true } })); }

  /* perdangos, stogai, sijos */
  const STOGAS = p.stogas, zalias = p.zalias;
  for (const t of T) {
    const h = tH(t), dang = zalias ? 'p-zalias-stogas' : 'p-stogo-danga';
    if (!t.st) {                                                       // rotondos dalys
      for (const r of rs.filter((q) => q.turis === t.id)) {
        if (r.apvali) {
          const { c, r: R } = r.apvali, Ro = R + ts + 0.7, hk = Math.max(2.2, R * 0.34), sm = 16, L = R;
          el.push(E('stogas-sale', 'perdanga', [...c, h], [2 * Ro, 2 * Ro, hk], 'p-stogas-medis', { modelis: 'p-stogas-kugis', meta: { stogas: true, vaizdui: { anga: 1.4 } } }));
          const sk = apv(Math.ceil((L / K.lsk) * 20) / 20); kn.sijos.push({ turis: t.id, tarpatramis: apv(L), zingsnis: apv((2 * Math.PI * R) / sm / 2), aukstis: sk, vnt: sm });
          for (let i = 0; i < 24; i += 2) { const f = -Math.PI / 2 + i * (Math.PI / 12), v = [Math.cos(f), Math.sin(f)], g = (R - 1.4) ; el.push({ id: `sija-kugio${i}`, rusis: 'sija', aukstas: 0, sluoksnis: 'konstrukcija', kelias: [[c[0] + v[0] * (R - 0.05), c[1] + v[1] * (R - 0.05), h - 0.12], [c[0] + v[0] * 1.4, c[1] + v[1] * 1.4, h - 0.12 + (hk * g) / Ro]].map((q) => q.map((x) => apv(x))), pos: [apv(c[0] + v[0] * R), apv(c[1] + v[1] * R), apv(h - 0.2)], dydis: [0.16, apv(sk), 0.3], profilis: `160x${Math.round(sk * 1000)}`, kampas: 0, medz: K.sija, kabo: true, meta: { tarpatramis: apv(L) } }); }
          el.push(E('ziedas-virsus', 'sija', [...c, h - 0.12 + (hk * (R - 1.4)) / Ro - 0.15], [3, 3, 0.3], K.sija, { modelis: 'p-ziedas', kabo: true }));
        } else { const k = itrauk(r.poly, r.pleistas ? -0.28 : -0.05); el.push(Plo(`stogas-${r.id}`, k, h, 0.35, K.perdanga, { meta: { stogas: true } }), Plo(`danga-st-${r.id}`, itrauk(k, 0.12), h + 0.35, 0.1, dang, { meta: { stogas: true } })); }
      }
      continue;
    }
    const s = pastum(t), w = s[2] - s[0], d = s[3] - s[1], c = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2], vid = [t.st[2] - t.st[0], t.st[3] - t.st[1]];
    const kamb = rs.filter((r) => r.turis === t.id && r.st), tarp = Math.max(...kamb.map((r) => Math.min(r.st[2] - r.st[0], r.st[3] - r.st[1]))), atv = kamb.length === 1 && Math.min(...vid) > 6.5 || t.sale;
    kn.didziausias = Math.max(kn.didziausias, t.sale ? Math.min(...vid) : tarp);
    const plSt = apv(Math.max(0.2, Math.ceil(((atv ? 5 : tarp) / K.kPl) * 50) / 50), 2); if (!t.sale) kn.plokste = Math.max(kn.plokste, plSt);
    if (t.aukstu === 2) { const sk = [pl.patalpos.find((q) => q.id === 'laiptine1').skyle, pl.patalpos.find((q) => q.id === 'laiptine2')?.skyle].filter(Boolean).map(st4); el.push(Plo(`perdanga-${t.id}`, st4([t.st[0], t.st[1], t.st[2], t.st[3]]), H - plSt, plSt, K.perdanga, { aukstas: 0, skyles: sk })); }
    const rus1 = t.sale && !t.kupolas ? STOGAS : t.paviljonas || t.id === 'namas' ? 'dvislaitis' : 'plokscias';
    if (atv) {                                                         // sijos per trumpąjį tarpatramį
      const X = vid[0] <= vid[1], L = Math.min(...vid), I = Math.max(...vid), n = Math.max(2, Math.round(I / 5)), zg = I / n, ha = Math.max(0.24, Math.ceil((L / K.lsk) * 25) / 25), b = Math.max(0.14, Math.round((ha / 5) * 50) / 50), m = [t.st[0] + vid[0] / 2, t.st[1] + vid[1] / 2];
      kn.sijos.push({ turis: t.id, tarpatramis: apv(L), zingsnis: apv(zg), aukstis: apv(ha), plotis: b, vnt: n - 1 });
      if (!t.kupolas) { const kart = Array.from({ length: n - 1 }, (_, i) => { const q = -I / 2 + zg * (i + 1); return X ? [0, apv(q), 0, 0] : [apv(q), 0, 0, 0]; });
        el.push(E(`sija-${t.id}`, 'sija', [...m, h - ha], [L, b, ha], K.sija, { kampas: X ? 0 : 90, kartoti: kart, meta: { tarpatramis: apv(L), zingsnis: apv(zg), profilis: `${Math.round(b * 1000)}x${Math.round(ha * 1000)}` } }));
        el.push(E(`kolona-${t.id}`, 'kolona', [...m, 0], [0.24, 0.24, h - ha], K.sija, { kartoti: kart.flatMap(([a, q]) => [-1, 1].map((g) => (X ? [apv(g * (L / 2 - 0.2)), q, 0, 0] : [a, apv(g * (L / 2 - 0.2)), 0, 0]))) })); }
    }
    const st = (id, hh, model, medz, pl2 = 0.6, mt = {}) => { const X = w >= d; el.push(E(id, 'perdanga', [...c, h], [(X ? w : d) + pl2, (X ? d : w) + pl2 * 1.6, hh], medz, { modelis: model, kampas: X ? 0 : 90, meta: { stogas: true, vaizdui: mt } })); };
    if (rus1 === 'dvislaitis') st(`stogas-${t.id}`, apv(Math.min(4.8, Math.min(w, d) * (t.paviljonas ? 0.5 : 0.3))), 'p-stogas-dvislaitis', p.stogoMedz || 'p-stogas-skarda', 0.7, { galai: K.siena === 'p-rastai' ? 'p-rastai' : 'p-termo' });
    else if (rus1 === 'arkinis') st(`stogas-${t.id}`, apv(Math.min(w, d) * 0.17), 'p-stogas-arkinis', 'p-stogas-skarda', 0.8, { galai: 'v-stiklas' });
    else if (rus1 === 'sedlinis') st(`stogas-${t.id}`, 1.9, 'p-stogas-sedlinis', 'p-stogas-skarda', 0, { sk: Math.max(2, Math.round(Math.max(w, d) / 5)), galai: 'p-termo' });
    else {
      const R = t.kupolas ? Math.min(...vid) * 0.36 : 0, sk = R ? [apskr(...c, R, 32)] : []; if (t.kupolas) kn.sijos.push({ turis: t.id, tarpatramis: apv(2 * R), zingsnis: 0, aukstis: 0.3, vnt: 1, kupolas: true });
      const kup = t.kupolai ? kamb.map((r) => ({ x: (r.st[0] + r.st[2]) / 2, y: (r.st[1] + r.st[3]) / 2, r: Math.min(r.st[2] - r.st[0], r.st[3] - r.st[1]) * 0.36 })).filter((q) => q.r > 0.7) : []; for (const q of kup) sk.push(apskr(q.x, q.y, q.r, 24));
      el.push(Plo(`stogas-${t.id}`, st4(s), h, t.sale ? 0.3 : plSt, K.perdanga, { aukstas: (t.aukstu || 1) - 1, ...(sk.length ? { skyles: sk } : {}), meta: { stogas: true } }));
      const hv = h + (t.sale ? 0.3 : plSt), v = [s[0] + 0.25, s[1] + 0.25, s[2] - 0.25, s[3] - 0.25];
      const sk2 = [...sk.map((k) => itrauk(k, -0.12)), ...bangos(t, c)]; el.push(Plo(`danga-st-${t.id}`, st4(v), hv, 0.12, zalias && !t.kupolas && !t.kupolai ? 'p-zalias-stogas' : 'p-stogo-danga', { aukstas: (t.aukstu || 1) - 1, ...(sk2.length ? { skyles: sk2 } : {}), meta: { stogas: true } }));
      const pr = K.fasadas({ a: { r: t.id }, n: [0, 0] }); [[c[0], s[1] + 0.125, w, 0], [c[0], s[3] - 0.125, w, 0], [s[0] + 0.125, c[1], d - 0.5, 90], [s[2] - 0.125, c[1], d - 0.5, 90]].forEach(([x, y, L, k], i) => el.push(E(`parapetas-${t.id}${i}`, 'siena', [x, y, hv], [L, 0.25, 0.4], pr, { aukstas: (t.aukstu || 1) - 1, kampas: k, meta: { parapetas: true } })));
      if (t.kupolas) el.push(E(`kupolas-${t.id}`, 'perdanga', [...c, h + 0.05], [2 * R + 0.5, 2 * R + 0.5, R * 0.95], 'p-kupolas', { modelis: 'p-kupolas', meta: { stogas: true, vaizdui: { zvaigzdes: 1 } } }));
      kup.forEach((q, i) => el.push(E(`kupolas-${t.id}${i}`, 'perdanga', [q.x, q.y, h + 0.05], [2 * q.r + 0.4, 2 * q.r + 0.4, q.r * 0.9], 'p-kupolas', { modelis: 'p-kupolas', meta: { stogas: true, vaizdui: { zvaigzdes: 1 } } })));
      if (t.id === 'priekis' && !p.rusys) el.push(E('stogo-ovk', 'iranga', [c[0] + w * 0.22, c[1], hv + 0.12], [3.2, 1.6, 1.7], 'v-metalas', { modelis: 'v-agregatas', sluoksnis: 'inzinerija', aukstas: (t.aukstu || 1) - 1 }));
    }
  }
  function bangos() { return []; }

  /* laiptinės: dviejų maršų laiptai ir liftas toje pačioje šachtoje */
  for (const r of pl.patalpos) if (r.r === 'laiptine' && r.lx) {
    const { x, y, sg } = r.lx, z = r.aukstas < 0 ? -H_RUSIO : r.aukstas * H, vir = pl.patalpos.some((q) => q.id.startsWith(r.id.slice(0, 9)) && q.aukstas === r.aukstas + 1), hh = r.aukstas < 0 ? H_RUSIO : H;
    if (vir) el.push(E(`laiptai-${r.id}`, 'laiptai', [x, y, z], [2.5, 4.2, hh], 'gelzbetonis-C30', { aukstas: r.aukstas, modelis: 'p-laiptai', meta: { plotis: 1.2, pakopos: Math.ceil(hh / 0.165) } }));
    if (r.id.startsWith('laiptine1')) el.push(E(`liftas-${r.id}`, 'liftas', [r.lx.lx, r.lx.ly, z], [1.7, 1.9, 2.6], 'v-stiklas', { aukstas: r.aukstas, modelis: 'p-liftas', sluoksnis: 'iranga', kampas: sg > 0 ? 0 : 0, meta: { kabina: '1,1 × 1,4 m' } }));
  }
  /* baseinų vonios */
  for (const b of bas) el.push({ id: `baseinas-${b.id}`, rusis: 'baseinas', aukstas: 0, sluoksnis: 'iranga', zona: b.r, pos: [b.x, b.y, apv(-Math.max(...b.gyliai) - 0.15)], dydis: [b.w, b.d, apv(Math.max(...b.gyliai) + 0.15)], kampas: 0, modelis: 'p-baseinas', medz: b.t < 20 ? 'p-plytele-melyna' : 'p-plytele-zalsva', meta: { pav: b.pav, gyliai: b.gyliai, t: b.t, takeliai: b.takeliai || 0, turis: b.turis, plotas: b.plotas, laiptai: true, turekle: true, sienele: 0.25, vaizdui: { gyliai: b.gyliai, takeliai: b.takeliai || 0, forma: b.forma || 'staciakampis', saltas: b.t < 20, masazas: !!b.masazas } } });
  /* vėdinimo magistralė virš šlapios zonos */
  const sg = T.find((t) => t.sale), gl = pl.patalpos.find((r) => r.id === 'galerija');
  if (sg?.st && gl?.st) { const dO = apv(Math.min(0.8, 0.3 + plotas(st4(sg.st)) / 900)); el.push({ id: 'ortakis-sales', rusis: 'ortakis', aukstas: 0, sluoksnis: 'inzinerija', kelias: [[sg.st[0] + 0.6, gl.st[1] + 0.6, H - 0.55], [sg.st[2] - 0.6, gl.st[1] + 0.6, H - 0.55]].map((q) => q.map((v) => apv(v))), pos: [apv((sg.st[0] + sg.st[2]) / 2), apv(gl.st[1] + 0.6), apv(H - 0.55)], dydis: [0.3, 0.3, 0.3], profilis: `CHS${Math.round(dO * 500)}x2`, kampas: 0, medz: 'v-metalas', prie: `stogas-galerija` }); }
  return { el, kn };
}
