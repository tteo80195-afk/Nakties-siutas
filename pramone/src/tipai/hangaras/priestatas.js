// Biurų priestatas: laiptinės, koridorius, patalpos, langai ir baldai. d – atstumas nuo salės sienos į lauką, u – išilgai sienos.
import { staciakampis, kartok, apv } from './statyklis.js';
import { profilis, parinkSija, EILES } from '../../bendra/santvaros.js';

const PROGRAMA1 = ['Priėmimas', 'Pamainos vadovas', 'Valgykla', 'Pasitarimų', 'Pirmoji pagalba', 'Dokumentai'];
const PROGRAMA2 = ['Atviras biuras', 'Pasitarimų', 'Vadovas', 'Biuras', 'Atviras biuras', 'Pasitarimų', 'Biuras'];
const TARNYBINES1 = [['Moterų persirengimo', 4.2, 1], ['Vyrų persirengimo', 5.2, 1], ['Dušai', 3, 1], ['Moterų WC', 2.4, 1], ['Vyrų WC', 2.4, 1], ['Pritaikytas WC', 2.3, 1], ['Skydinė', 2.4, 0], ['Šilumos punktas', 3.6, 0], ['Valymo patalpa', 1.8, 1]];
const TARNYBINES2 = [['Moterų WC', 2.4, 1], ['Vyrų WC', 2.4, 1], ['Virtuvėlė', 3, 1], ['Serverinė', 2.4, 0], ['Archyvas', 3.6, 0], ['Kopijavimas', 2.4, 0]];

export function priestatas(C) {
  const { S, p, g, ts, pr } = C, w = pr.w, G = p.priestatoGylis, H = C.AUKSTAS_BIURO, nA = p.priestatas, u0 = pr.u0, u1 = pr.u1, PL = u1 - u0, t = 0.3;
  const T = (u, d, z) => w.t(u, ts + d, z), pt = (u, d) => T(u, d, 0).slice(0, 2), kont = (a, b, c, d) => [pt(a, c), pt(b, c), pt(b, d), pt(a, d)].map((q) => q.map((v) => apv(v)));
  C.pr1 = kont(u0, u1, 0, G);
  const Gi = G - t, kor = 1.6, sd = Gi - kor - 5.2 >= 2.2 ? Math.min(4.5, Gi - kor - 5.2) : 0, a0 = u0 + t, a1 = u1 - t, dk0 = sd, dk1 = sd + kor, lw = 2.8;
  const laipt = nA > 1 ? (PL >= 18 ? [a0, a1 - lw] : [a0]) : [], sale = 'a1', aukId = (k) => (k === 0 ? sale : 'b' + (k + 1));
  const baldai = {}, dbald = (m, tk) => { (baldai[m] ||= []).push(tk); };
  const vd = [], cr = [];                                   // vidaus durys, skersinės pertvaros
  C.branduoliai = laipt.map((u, i) => ({ id: 'laiptine-' + (i + 1), kontura: kont(u, u + lw, dk1, Gi), nuo: 1, iki: nA, liftai: 0, laiptines: 1 }));
  const rem = parinkSija(EILES.rygelis, Math.max(5, Gi - dk1), 1.35 * 5 * 6 + 1.5 * 3 * 6, 3 * 6, { riba: 250 });
  /* konstrukcija */
  const nk = Math.max(2, Math.round((PL - 0.6) / 6)), us = Array.from({ length: nk + 1 }, (_, i) => u0 + 0.42 + (PL - 0.84) * i / nk), eil = [0.18, ...(sd ? [dk0] : []), G - 0.44], tk = us.flatMap((u) => eil.map((d) => T(u, d, g)));
  S.strypas('kolona', 'HEA200', tk[0], [tk[0][0], tk[0][1], g + nA * H], { kartoti: kartok(tk), prie: 'zeme', meta: { dalis: 'priestato kolona', grupe: 'priestatas' } });
  S.deze('pamatas', 'konstrukcija', [tk[0][0], tk[0][1], -1.6], [1.4, 1.4, 0.5], { kartoti: kartok(tk), medz: 'gelzbetonis-C30', prie: 'zeme', kampas: w.kampas });
  S.deze('pamatas', 'konstrukcija', [tk[0][0], tk[0][1], -1.1], [0.4, 0.4, 1.1 + g - 0.21], { kartoti: kartok(tk), medz: 'gelzbetonis-C30', prie: 'zeme', kampas: w.kampas });
  for (let k = 0; k <= nA; k++) {
    const z = g + k * H, st = k === nA;
    S.deti('perdanga', 'konstrukcija', { kontura: C.pr1, storis: k ? 0.25 : 0.2, pos: [0, 0, z - (k ? 0.25 : 0.2)], aukstas: aukId(Math.min(k, nA - 1)), medz: st ? 'stogo-danga-pilka' : k ? 'gelzbetonis-C30' : 'grindys-betonas', prie: k ? 'kolona-1' : 'zeme', skyles: k && !st ? laipt.map((u) => kont(u + 0.1, u + lw - 0.1, dk1 + 0.1, Gi - 0.1)) : [], meta: { dalis: st ? 'priestato stogas' : 'priestato perdanga', stogas: st } });
    if (k) for (const d of eil) S.strypas('sija', rem.profilis, T(u0 + 0.35, d, z - 0.25 - profilis(rem.profilis).h / 2), T(u1 - 0.35, d, z - 0.25 - profilis(rem.profilis).h / 2), { aukstas: aukId(k - 1), prie: 'kolona-1', meta: { dalis: 'priestato sija' } });
  }
  for (const [u, d, l, k] of [[(u0 + u1) / 2, G - 0.14, PL, 0], [u0 + 0.14, G / 2, G - 0.6, 90], [u1 - 0.14, G / 2, G - 0.6, -90]]) S.deze('siena', 'iranga', T(u, d, -0.3), [l + (k ? 0 : 0.04), 0.32, g + 0.28], { kampas: w.kampas + k, medz: 'betonas', prie: 'zeme', meta: { dalis: 'cokolis' } });
  if (g > 0.5) S.deti('uzpilas', 'konstrukcija', { kontura: kont(u0 + 0.3, u1 - 0.3, 0, G - 0.3), storis: g - 0.2, pos: [0, 0, 0], medz: 'gruntas', prie: 'zeme' });
  /* patalpos */
  for (let k = 0; k < nA; k++) {
    const z = g + k * H, id = aukId(k), zona = (pav, paskirtis, a, b, c, d, slapia) => { C.zonos.push({ id: `${id}-p${C.zonos.length + 1}`, aukstas: id, paskirtis, pav, kontura: kont(a, b, c, d), ...(slapia ? { slapia: true } : {}) }); };
    if (k) C.aukstai.push({ id, nr: k + 1, pav: `Biurai, ${k + 1} aukštas`, z: apv(z), h: H, paskirtis: 'biurai', kontura: C.pr1, skyles: [], pasukta: 0 });
    const kd0 = laipt.length ? a0 : a0; zona('Koridorius', 'koridorius', kd0, a1, dk0, dk1);
    for (const [i, u] of laipt.entries()) {
      zona(`Laiptinė ${i + 1}`, 'laiptine', u, u + lw, dk1, Gi); vd.push([u + lw / 2, dk1, z]);
      if (k < nA - 1) S.deze('laiptai', 'vidus', T(u + lw / 2, (dk1 + Gi) / 2 + 0.2, z), [lw - 0.3, Gi - dk1 - 0.6, H], { aukstas: id, kampas: w.kampas, modelis: 'laiptai-dvimarsiai', medz: 'betonas', prie: 'zeme', meta: { pav: 'Laiptai', pakopos: 20, pakopa: 0.17, plotis: 1.2 } });
    }
    // fasado pusė
    let a = a0 + (laipt.length ? lw : 0); const b = a1 - (laipt.length > 1 ? lw : 0), kamb = [], sk = [];
    if (k === 0) { const l = Math.min(4.5, (b - a) * 0.4); kamb.push(['Vestibiulis', 'vestibiulis', a, a + l]); C.iejimas = a + l / 2; a += l; }
    if (!sd) for (const [pv, l] of (k === 0 ? [['Moterų WC', 2.2], ['Vyrų WC', 2.2], ['Persirengimo', 3.4]] : [['Moterų WC', 2.2], ['Vyrų WC', 2.2]])) if (b - a > l + 3) { kamb.push([pv, /WC/.test(pv) ? 'wc' : 'persirengimo', a, a + l, true]); a += l; }
    const pg = k === 0 ? PROGRAMA1 : PROGRAMA2, svor = pg.map((q) => (/Atviras|Valgykla/.test(q) ? 7.5 : /Pasitarimų/.test(q) ? 4.8 : 3.8)); let viso = 0, m = 0; while (m < 12 && viso + svor[m % pg.length] * 0.75 < b - a) { viso += svor[m % pg.length]; m++; }
    if (!m) { m = 1; viso = svor[0]; }
    for (let i = 0; i < m; i++) { const l = svor[i % pg.length] * (b - a) / viso, pv = pg[i % pg.length]; kamb.push([pv, /Atviras|Biuras|Vadovas|vadovas|Dokum|Priėm/.test(pv) ? 'biuras' : /Pasit/.test(pv) ? 'pasitarimu' : /Valg/.test(pv) ? 'valgykla' : 'pagalbine', a, a + l]); a += l; }
    for (const [pv, ps, x0, x1, sl] of kamb) { zona(pv, ps, x0, x1, dk1, Gi, sl); vd.push([ps === 'vestibiulis' ? (x0 + x1) / 2 : x0 + 0.75, dk1, z]); sk.push(x1); baldukai(ps, x0, x1, dk1, Gi, z, pv, dbald, T, w); }
    if (laipt.length) sk.unshift(a0 + lw); if (laipt.length < 2) sk.pop();
    for (const x of new Set(sk)) cr.push([x, (dk1 + Gi) / 2, z, Gi - dk1]);
    // salės pusė
    if (sd) {
      let x = a0; const tr = k === 0 ? TARNYBINES1 : TARNYBINES2, viso2 = []; if (k === 0) { x += 0; }
      let liko = a1 - x, i = 0; const sar = []; const kr = sar; const nL = nA < 2 ? 0 : nA > 2 && a1 - a0 > 10 && (p.paskirtis === 'sportas' || PL * G * nA >= 1800) ? 2 : 1;   // nuo 3 aukštų sporto pastate ir dideliame biurų priestate – du liftai
      for (let i = 0; i < nL; i++) kr.push([nL > 1 ? 'Liftas ' + (i + 1) : 'Liftas', 2.2, 0]); liko -= nL * 2.2;
      if (k === 0) { kr.push(['Perėjimas į salę', 2, 0]); liko -= 2; }
      while (i < tr.length && liko - tr[i][1] >= 0) { kr.push(tr[i]); liko -= tr[i][1]; i++; }
      const daug = 1 + Math.max(0, liko) / Math.max(1, kr.filter((q) => !/Lift|Perėj/.test(q[0])).reduce((q, v) => q + v[1], 0)); void viso2;
      kr.forEach(([pv, l0, sl], j) => { const l = /Lift|Perėj/.test(pv) ? l0 : l0 * Math.min(daug, 9), x1 = j === kr.length - 1 ? a1 : x + l; const ps = /WC/.test(pv) ? 'wc' : /Lift/.test(pv) ? 'liftas' : /Perėj/.test(pv) ? 'koridorius' : /persir|Duš/i.test(pv) ? 'persirengimo' : 'technine';
        zona(pv, ps, x, x1, 0, dk0, !!sl); vd.push([/Lift/.test(pv) ? (x + x1) / 2 : x + Math.min(0.75, (x1 - x) / 2), dk0, z]); if (/Lift/.test(pv)) { const q = kont(x, x1, 0, dk0); if (!k) C.branduoliai.push({ id: 'liftas-' + (j + 1), kontura: q, nuo: 1, iki: nA, liftai: 1, laiptines: 0 }); if (!k) S.deze('liftas', 'vidus', T((x + x1) / 2, dk0 / 2, g), [x1 - x - 0.3, Math.min(2, dk0 - 0.2), nA * H - 0.3], { kampas: w.kampas, modelis: 'lifto-sachta-stiklas', medz: 'stiklas-skaidrus', prie: 'zeme', meta: { pav: 'Liftas (pritaikytas ŽN)', sustojimai: nA } }); }
        if (/Perėj/.test(pv)) C.perejimas = (x + x1) / 2;
        baldukai(ps, x, x1, 0, dk0, z, pv, dbald, T, w); if (j < kr.length - 1) cr.push([x1, dk0 / 2, z, dk0]); x = x1; });
    } else if (k === 0) C.perejimas = a0 + (a1 - a0) * 0.35;
  }
  // koridoriaus sienos (su durų angomis) ir skersinės pertvaros
  for (let k = 0; k < nA; k++) for (const d of sd ? [dk0, dk1] : [dk1]) {
    const z = g + k * H, l = a1 - a0, c = (a0 + a1) / 2, du = vd.filter((q) => q[1] === d && Math.abs(q[2] - z) < 0.01).map((q) => q[0]);
    S.deze('pertvara', 'vidus', T(c, d, z), [l, 0.12, H - 0.3], { aukstas: aukId(k), kampas: w.kampas, modelis: 'siena-plokste', medz: 'gipsas-baltas', prie: 'zeme', meta: { plotas: apv(l * (H - 0.3) - du.length * 1.9, 1), vaizdui: { tipas: 'lygi', modulis: 0, kontura: staciakampis(-l / 2, 0, l / 2, H - 0.3), skyles: du.map((u) => staciakampis(apv(u - c - 0.47), 0, apv(u - c + 0.47), 2.08)) } } });
  }
  for (let k = 0; k < nA; k++) { const l = a1 - a0, c = (a0 + a1) / 2, q = C.perejimas - c; S.deze('siena', 'vidus', T(c, 0.03, g + k * H), [l, 0.03, H - 0.27], { aukstas: aukId(k), kampas: w.kampas, modelis: 'siena-plokste', medz: 'gipsas-baltas', prie: 'zeme', meta: { danga: true, dalis: 'salės sienos apdaila biurų pusėje', vaizdui: { tipas: 'lygi', modulis: 0, kontura: staciakampis(-l / 2, 0, l / 2, H - 0.27), skyles: k ? [] : [staciakampis(apv(q - 0.58), 0, apv(q + 0.58), 2.13)] } } }); }
  const pag = {}; for (const [u, d, z, l] of cr) (pag[apv(l, 2)] ||= []).push(T(u, d, z));
  for (const [l, q] of Object.entries(pag)) S.deze('pertvara', 'vidus', q[0], [0.1, +l - 0.12, H - 0.3], { kampas: w.kampas, kartoti: kartok(q), medz: 'gipsas-baltas', prie: 'zeme' });
  S.deze('durys', 'vidus', T(...vd[0]), [0.9, 0.12, 2.05], { kampas: w.kampas, kartoti: kartok(vd.map((q) => T(...q))), modelis: 'vidaus-durys', medz: 'durys-medis', prie: 'zeme', meta: { pav: 'Vidaus durys 0,9 m' } });
  // durys į salę
  S.deze('durys', 'vidus', w.t(C.perejimas, ts / 2, g), [1.1, 0.14, 2.1], { kampas: w.kampas, modelis: 'evakuacines-durys', medz: 'durys-pilka', prie: 'siena-' + w.r, meta: { pav: 'Durys salė – priestatas', priesgaisrines: true } });
  w.skyles0 = true;
  /* fasadas */
  const Hf = nA * H + 0.55, lang = (l, kiek, dur) => { const r = [], md = l / kiek; for (let k = 0; k < nA; k++) for (let i = 0; i < kiek; i++) { const c = -l / 2 + md * (i + 0.5), pl = Math.min(md - 0.6, 2.7); if (dur && k === 0 && Math.abs(c - dur) < md / 2 + 1.3) continue; r.push([c - pl / 2, k * H + 0.85, c + pl / 2, k * H + 2.75]); } return r; };
  const cu = (u0 + u1) / 2, du = C.iejimas - cu, L1 = lang(PL, Math.max(3, Math.round(PL / 3.2)), du || 0.0001), L2 = lang(G, Math.max(1, Math.round(G / 3.6)), 0).filter((q) => q[2] < G / 2 - 0.4 && q[0] > -G / 2 + 0.4);
  const medz = p.spalva === 'antracitas' ? 'plokste-balta' : 'plokste-antracitas';
  const siena = (pos, l, k, sky, r) => S.deti('siena', 'iranga', { id: 'priestatas-siena-' + r, pos, dydis: [l, t, Hf + 0.02], kampas: k, modelis: 'siena-plokste', medz, prie: 'zeme', meta: { plotas: apv(l * Hf - sky.reduce((a, q) => a + (q[2] - q[0]) * (q[3] - q[1]), 0), 1), kiekis: { kodas: 'FAS-DAU', kiekis: apv(l * Hf - sky.reduce((a, q) => a + (q[2] - q[0]) * (q[3] - q[1]), 0), 1), vnt: 'm2' }, storis: t, vaizdui: { tipas: 'vertikali', modulis: 1.2, kontura: staciakampis(apv(-l / 2), 0, apv(l / 2), Hf + 0.02), skyles: sky.map((q) => staciakampis(...q.map((v) => apv(v)))) } } });
  const sky1 = [...L1, [du - 1.6, 0.02, du + 1.6, 2.75]];
  siena(T(cu, G - t / 2, g - 0.02), PL, w.kampas, sky1, '1'); siena(T(u0 + t / 2, (G - t) / 2, g - 0.02), G - t, w.kampas + 90, L2, '2'); siena(T(u1 - t / 2, (G - t) / 2, g - 0.02), G - t, w.kampas - 90, L2, '3');
  const lg = (q, o, kam) => ({ d: [apv(q[2] - q[0], 2), 0.1, apv(q[3] - q[1], 2)], o, kam });
  const deti = (sar, kam, poz) => { const gr = {}; for (const q of sar) { const e = lg(q); (gr[e.d.join()] ||= { d: e.d, t: [] }).t.push(poz((q[0] + q[2]) / 2, g + q[1])); } for (const e of Object.values(gr)) S.deze('langas', 'iranga', e.t[0], e.d, { kampas: kam, kartoti: kartok(e.t), modelis: 'biuro-langas', medz: 'stiklas-hangaro', prie: 'priestatas-siena-1', meta: { pav: 'Langas' } }); };
  deti(L1, w.kampas, (c, z) => T(cu + c, G - t / 2, z)); deti(L2, w.kampas + 90, (c, z) => T(u0 + t / 2, (G - t) / 2 + c, z)); deti(L2, w.kampas - 90, (c, z) => T(u1 - t / 2, (G - t) / 2 - c, z));
  // įėjimas: stiklinės durys, stogelis, laiptai ir pandusas
  S.deze('durys', 'iranga', T(C.iejimas, G - t / 2, g), [3.2, 0.14, 2.73], { kampas: w.kampas, modelis: 'stiklines-durys', medz: 'stiklas-skaidrus', prie: 'priestatas-siena-1', meta: { pav: 'Pagrindinis įėjimas', evakuacine: true } });
  S.deze('stogas', 'iranga', T(C.iejimas, G + 0.9, g + 2.95), [4.4, 1.8, 0.16], { kampas: w.kampas, medz: 'plokste-balta', prie: 'priestatas-siena-1', meta: { dalis: 'įėjimo stogelis' } });
  C.isejimai.push({ r: w.r, u: C.iejimas, t: T(C.iejimas, G, g), biuro: true });
  if (g > 0.4) {
    S.deze('laiptai', 'aplinka', T(C.iejimas, G + 1.6, 0), [3.4, 3.2, g], { kampas: w.kampas, modelis: 'iejimo-laiptai', medz: 'betonas', prie: 'zeme', meta: { vaizdui: { g } } });
    const Lp = g / 0.05, z = C.iejimas - u0 > PL / 2 ? -1 : 1, us0 = C.iejimas + z * 1.7, Lt = Math.min(Lp, z > 0 ? u1 - us0 : us0 - u0);
    if (Lt > Lp * 0.98) S.deti('rampa', 'aplinka', { kelias: [T(us0, G + 0.9, g - 0.01), T(us0 + z * Lp, G + 0.9, 0.02)], dydis: [1.5, 0.15], medz: 'betonas', prie: 'zeme', meta: { dalis: 'pandusas žmonėms su negalia', nuolydis: 5 } });
    else S.deze('liftas', 'aplinka', T(C.iejimas + z * 2.6, G + 0.9, 0), [1.6, 1.6, g + 1.1], { kampas: w.kampas, modelis: 'keltuvas', medz: 'plienas-cinkuotas', prie: 'zeme', meta: { pav: 'Vertikalus keltuvas žmonėms su negalia' } });
  }
  // laiptinių durys į lauką
  for (const u of laipt) if (u !== a0 || laipt.length === 1 || true) { const kam = u === a0 ? w.kampas + 90 : w.kampas - 90, x = u === a0 ? u0 : u1; void kam; void x; }
  S.deti('danga', 'aplinka', { kontura: kont(u0, u1, G + 0.02, G + 5.5), storis: 0.05, pos: [0, 0, -0.02], medz: 'trinkeles', prie: 'zeme', meta: { dalis: 'takas prie priestato' } });
  /* baldai */
  const D = { 'biuro-darbo-vieta': [1.6, 1.5, 1.15, 'baldas-balta'], 'pasitarimu-stalas': [2.6, 2.4, 0.95, 'baldas-medis'], 'valgyklos-stalas': [1.4, 1.8, 0.78, 'baldas-medis'], 'persirengimo-spinteles': [0.8, 0.5, 1.8, 'baldas-pilkas'], 'wc-kabina': [0.95, 1.4, 2.0, 'baldas-balta'], praustuvas: [0.6, 0.45, 0.9, 'keramika'], 'priemimo-stalas': [2.2, 0.8, 1.1, 'baldas-medis'] };
  for (const [m, q] of Object.entries(baldai)) { const [a, b, c, md] = D[m], v = q.map((r) => [...r.slice(0, 3), r[3] || 0]); S.deze('baldas', 'vidus', v[0], [a, b, c], { kampas: w.kampas + v[0][3], kartoti: v.map((r) => [r[0] - v[0][0], r[1] - v[0][1], r[2] - v[0][2], r[3] - v[0][3]]), modelis: m, medz: md, prie: 'zeme' }); }
}
function baldukai(ps, x0, x1, d0, d1, z, pv, deti, T) {
  const l = x1 - x0, gy = d1 - d0, P = (m, u, d, k = 0) => deti(m, [...T(u, d, z), k]);
  if (ps === 'biuras') { const n = Math.max(1, Math.floor((l - 0.8) / 2)), e = gy > 5.6 || /Atviras/.test(pv) ? Math.max(1, Math.floor((gy - 1.4) / 2)) : 1; for (let i = 0; i < n; i++) for (let j = 0; j < e; j++) P('biuro-darbo-vieta', x0 + l * (i + 0.5) / n, d1 - 1 - j * 2); }
  if (ps === 'pasitarimu' && l > 3.4) P('pasitarimu-stalas', (x0 + x1) / 2, (d0 + d1) / 2 + 0.4);
  else if (ps === 'pasitarimu' && l > 1.9 && gy > 3) P(...(l > 2.8 ? ['pasitarimu-stalas', (x0 + x1) / 2, d1 - 1.7, 90] : ['valgyklos-stalas', (x0 + x1) / 2, d1 - 1.3]));   // siauras kambarys – stalas išilgai arba mažas
  if (ps === 'valgykla') { const n = Math.max(1, Math.floor((l - 0.8) / 2)), e = Math.max(1, Math.floor((gy - 1.2) / 2.2)); for (let i = 0; i < n; i++) for (let j = 0; j < e; j++) P('valgyklos-stalas', x0 + l * (i + 0.5) / n, d1 - 1.1 - j * 2.2); }
  if (ps === 'vestibiulis') P('priemimo-stalas', x0 + Math.min(1.4, l / 2), d0 + 1.9);
  if (ps === 'persirengimo' && /Pers|pers/.test(pv)) { const n = Math.floor((l - 0.3) / 0.8); for (let i = 0; i < n; i++) P('persirengimo-spinteles', x0 + 0.5 + i * 0.8, d0 + 0.33); }
  if (ps === 'wc') { const n = Math.max(1, Math.floor((l - 0.2) / 0.96)); for (let i = 0; i < Math.min(n, 5); i++) P('wc-kabina', x0 + 0.58 + i * 0.95, d0 + 0.8); }
}
