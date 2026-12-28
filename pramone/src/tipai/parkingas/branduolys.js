// Laiptinė su liftu ir apsaugotu priešlifčiu: 7,5 m × eilės gylis. (u,d): u – išilgai eilės, d – nuo juostos į išorę.
import { staciakampis, apv } from '../hangaras/statyklis.js';

const SN = 0.2, UL = 3.1, UP = 5.25, DL = 2.5;            // sienos storis; laiptinės plotis; lifto šachtos kraštai
export function branduolioDuomenys(r, kr) {
  const D = r.y1 - r.y0, W = r.x1 - r.x0, T = (u, d) => [r.x0 + u, kr > 0 ? r.y0 + d : r.y1 - d], st = (a, b, c, d) => { const p = T(a, b), q = T(c, d); return staciakampis(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])); };
  return { D, W, T, st, kr, sachtos: [st(SN, 1.35, UL - SN / 2, D - SN), st(UP + SN / 2, DL + SN / 2, W - SN, D - SN)] };
}
export function branduolys(C, b) {
  const { S, K, h, p } = C, { T, st, D, W, plk } = b, kamp = b.kr > 0 ? 0 : 180, id = b.id;
  const siena = (u0, d0, u1, d1, z, H, skyles, q, sl = 'konstrukcija', medz = 'gelzbetonis-C30') => {   // siena su angomis (modelis siena-plokste iš hangarų)
    const l = Math.hypot(u1 - u0, d1 - d0), a = T(u0, d0), c = T(u1, d1), kam = Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI, t = sl === 'vidus' ? 0.15 : SN;
    K.d('siena', sl, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z], [l, t, H], { aukstas: q.id, kampas: apv(kam, 1), medz, ...(skyles.length ? { modelis: 'siena-plokste', meta: { plotas: apv(l * H - skyles.reduce((s, [x, y, xx, yy]) => s + (xx - x) * (yy - y), 0), 1), vaizdui: { tipas: 'lygi', modulis: 0, kontura: staciakampis(apv(-l / 2), 0, apv(l / 2), apv(H)), skyles: skyles.map((s) => staciakampis(...s.map((v) => apv(v)))) } } } : { meta: { dalis: 'branduolio siena' } }) });
  };
  const durys = (u, d, z, pl, au, q, o) => K.d('durys', 'vidus', [...T(u, d), z], [pl, 0.14, au], { aukstas: q.id, kampas: o.kampas ?? kamp, medz: o.medz || 'durys-pilka', modelis: o.modelis || 'evakuacines-durys', meta: o.meta });
  const fasadinis = (z, H, q, durLauk) => {                 // išorinė siena – stiklas, kad laiptinė būtų matoma ir saugi
    const c = T(W / 2, D - 0.1); if (q && q.z < -0.01 && !(durLauk)) return;
    K.d('siena', 'iranga', [c[0], c[1], z], [W, 0.16, H], { aukstas: q?.id, kampas: kamp, medz: 'stiklas-skaidrus', modelis: 'laiptines-vitrina', meta: { dalis: 'laiptinės vitrina', kiekis: { kodas: 'FAS-STI', kiekis: apv(W * H, 1), vnt: 'm2' }, vaizdui: { durys: durLauk ? 1 : 0, h: apv(h) } } });
  };
  const viso = plk.length, galva = (q) => q.atviras || (C.atvBokstas && q === plk[plk.length - 1]);
  plk.forEach((q, i) => {
    const kitas = plk[i + 1], z = q.z, dz = kitas ? kitas.z - z : C.atvBokstas ? -z : q.atviras ? 2.7 : h, H = dz - (kitas ? 0 : 0.02), zem = Math.abs(z) < 0.01, tr = 0;
    void tr; const du = 2.12;
    siena(0, SN / 2, W, SN / 2, z, H, [[6.2 - W / 2 - 0.62, 0, 6.2 - W / 2 + 0.62, du]].map((s) => (b.kr > 0 ? s : s)), q);
    siena(SN / 2, SN, SN / 2, D - 0.02, z, H, [], q); siena(W - SN / 2, SN, W - SN / 2, D - 0.02, z, H, [], q);
    const vl = D - 2 * SN, dv = 0.9;                       // laiptinės siena su durimis prie priešlifčio
    siena(UL, SN, UL, D - SN, z, H, [[-vl / 2 + 0.1, 0, -vl / 2 + 0.1 + 1.0, du]], q);
    siena(UP, DL, UP, D - SN, z, H, [], q); siena(UP, DL, W - SN, DL, z, H, [[-0.5, 0, 0.5, du]].map(([x, y, xx, yy]) => [x, y, xx, yy]), q);
    if (z < -0.01) { if (H > 0) { siena(0, D - SN / 2, W, D - SN / 2, z, Math.min(H, -z), [], q); } } else fasadinis(z, H, q, zem);
    // durys
    durys(6.2, SN / 2, z, 1.2, 2.1, q, { meta: { pav: 'Priešgaisrinės durys EI 30', gaisr: true, evakuacine: true } });
    durys(UL, SN + 0.6, z, 0.96, 2.08, q, { kampas: 90, meta: { pav: 'Laiptinės durys EI 30', gaisr: true } });
    if (b.liftas) durys((UP + W - SN) / 2, DL, z, 0.96, 2.1, q, { medz: 'nerudijantis', modelis: 'lifto-durys', meta: { pav: 'Lifto durys' } }); else durys((UP + W - SN) / 2, DL, z, 0.96, 2.1, q, { meta: { pav: 'Techninės patalpos durys' } });
    if (zem) { C.isejimai.push({ aukstas: q.id, t: T(6.2, -0.6).map((v) => apv(v)), i: T(4.2, D).map((v) => apv(v)), laiptine: id }); } else C.isejimai.push({ aukstas: q.id, t: T(6.2, -0.6).map((v) => apv(v)), laiptine: id });
    // laiptai į kitą lygį
    if (kitas || C.atvBokstas) { const pak = 2 * Math.ceil(dz / 0.35), c = T((SN + UL - SN / 2) / 2, (0.2 + D - SN) / 2 + 0.0); K.d('laiptai', 'vidus', [c[0], c[1], z], [2.6, D - 2 * SN - 0.06, dz], { aukstas: q.id, kampas: kamp, modelis: 'laiptai-dvimarsiai', medz: 'betonas', meta: { pav: 'Laiptai', pakopos: pak, pakopa: apv(dz / pak, 3), plotis: 1.2 } }); }
    C.zonos.push({ id: `${q.id}-laiptine-${b.nr}`, aukstas: q.id, paskirtis: 'laiptine', pav: `Laiptinė ${b.nr}`, kontura: st(0, 0, UL, D) }, { id: `${q.id}-lifta-${b.nr}`, aukstas: q.id, paskirtis: b.liftas ? 'liftas' : 'technine', pav: b.liftas ? `Liftas ${b.nr}` : 'Techninė patalpa', kontura: st(UP, DL, W, D) },
      { id: `${q.id}-holas-${b.nr}`, aukstas: q.id, paskirtis: 'koridorius', pav: `Priešliftis ${b.nr}`, kontura: [[UL, 0], [W, 0], [W, DL], [UP, DL], [UP, D], [UL, D]].map((v) => T(...v).map((x) => apv(x))) });
    // priešlifčio įranga ir ženklai
    K.d('zenklas', 'vidus', [...T(6.2, -0.05), z + 2.22], [0.6, 0.06, 0.24], { aukstas: q.id, kampas: kamp + 180, medz: 'zenklas-zalias', modelis: 'evakuacijos-zenklas', kabo: undefined });
    K.d('zenklas', 'vidus', [...T(1.7, -0.02), z + 0.55], [2.4, 0.03, 1.7], { aukstas: q.id, kampas: kamp + 180, medz: ['dazai-geltoni', 'dazai-melyni-kelio', 'dazai-raudoni', 'dazai-zali-kelio', 'dazai-oranziniai', 'plokste-antracitas'][((q.nr % 6) + 6) % 6], modelis: 'lygio-zenklas', meta: { vaizdui: { nr: C.split ? q.pav.split(' ')[0] : q.nr < 0 ? '−' + -q.nr : String(q.nr) } } });
    if (zem && p.uzkardos && b.nr < 3) K.d('iranga', 'vidus', [...T(4.2, 3.4), z], [0.7, 0.5, 1.8], { aukstas: q.id, kampas: 90, medz: 'irenginys-tamsus', modelis: 'mokejimo-automatas', meta: { pav: 'Mokėjimo automatas' } });
  });
  if (b.liftas) { const z0 = plk[0].z, z1 = (C.atvBokstas ? 0 : plk[viso - 1].z) + 2.6, c = T((UP + SN / 2 + W - SN) / 2, (DL + SN / 2 + D - SN) / 2); S.deze('liftas', 'vidus', [...c, z0], [W - SN - UP - SN / 2 - 0.1, D - SN - DL - SN / 2 - 0.1, z1 - z0], { aukstas: plk[0].id, kampas: kamp, modelis: 'parkingo-liftas', medz: 'nerudijantis', prie: 'zeme', meta: { pav: 'Liftas (kabina 1,1 × 1,4 m, tinka žmonėms su negalia)', sustojimai: viso, vaizdui: { h: apv(h), n: viso } } }); }
  // laiptinės galva virš stogo
  const v = plk[viso - 1], zg = C.atvBokstas ? 0 : v.z, reikia = galva(v);
  if (C.atvBokstas) { siena(0, SN / 2, W, SN / 2, zg, 2.7, [[-0.7, 0, 0.7, 2.12]], v); siena(SN / 2, SN, SN / 2, D - 0.02, zg, 2.7, [], v); siena(W - SN / 2, SN, W - SN / 2, D - 0.02, zg, 2.7, [], v); fasadinis(zg, 2.7, { id: v.id, z: 0 }, true); durys(W / 2, SN / 2, zg, 1.36, 2.1, v, { meta: { pav: 'Lauko durys', evakuacine: true } }); }
  if (reikia) S.deti('stogas', 'iranga', { aukstas: v.id, kontura: st(-0.25, -0.5, W + 0.25, D + 0.25), storis: 0.22, pos: [0, 0, zg + 2.68], medz: 'plokste-antracitas', prie: 'zeme', meta: { dalis: 'laiptinės stogelis', plotas: apv(W * D, 1) } });
}
