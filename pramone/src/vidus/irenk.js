// irenk(zona, stilius, papild) → elementai. Bendra visų pastatų vidaus įranga.
// zona: { id, aukstas, paskirtis, pav, kontura, durys?:[{pos:[x,y], plotis}], kliutys?:[{x,y,w,d,k}], skyles? }
// papild: { z, durys, kliutys, zmones, vnt, … }. Kai durys nežinomos – prie sienų nieko nestatoma, tik salos viduryje.
import { apv, plotas, ribos } from './geom.js';
import { Deliotojas } from './deliotojas.js';

export const STILIAI = {
  sviesus: { medis: 'v-azuolas', audinys: 'v-audinys-pilkas', akcentas: 'v-audinys-melsvas', pavirsius: 'v-balta', metalas: 'v-juoda' },
  medis: { medis: 'v-azuolas', audinys: 'v-audinys-smelis', akcentas: 'v-audinys-zalias', pavirsius: 'v-azuolas', metalas: 'v-juoda' },
  tamsus: { medis: 'v-riesutas', audinys: 'v-audinys-tamsus', akcentas: 'v-audinys-smelis', pavirsius: 'v-antracitas', metalas: 'v-juoda' },
  pramone: { medis: 'v-fanera', audinys: 'v-audinys-tamsus', akcentas: 'v-audinys-melsvas', pavirsius: 'v-metalas', metalas: 'v-metalas' },
};

// Patalpos paskirties atpažinimas: kiti tipai gali vadinti savaip
const RUSYS = [
  ['wc-zn', /neigal|neįgal|(^|-)zn($|-)/], ['wc', /(^|[^a-z])wc|tualet|sanmazg|san-?mazg/], ['persirengimo-gamyklos', /buitin/], ['persirengimo', /persireng|spintel/],
  ['posedziai', /pos[eė]d|susitikim|konferenc/], ['kabinetas', /kabinet|vadov/], ['valgykla', /valgykl|kavin|restoran|poilsio-virtuv/],
  ['baras', /(^|[^a-z])baras/], ['vestibiulis', /vestibiul|hol|priimam|atrium|lobby|registrat/], ['apzvalga', /apžvalg|apzvalg/],
  ['treniruokliu', /treniruokl|sporto|gym/], ['proceduros', /proced|masaz|masaž/], ['serverine', /server/], ['biuras', /biur|ofis|darbo-viet|coworking/],
  ['miegamasis', /miegam/], ['vaiku', /vaik/], ['svetaine', /svetain/], ['virtuve', /virtuv/], ['vonia', /vonia|vonios|dusas|dušas/], ['prieskambaris', /prie[sš]kambar/],
  ['butas', /but(as|ai)($|[^a-z])|studij|apartament/], ['poilsis', /poils|relaks/], ['technine', /techn|katilin|vedinim|vėdinim|siurbl|agregat|skydin/],
  ['sandelis', /sand[eė]l|inventor|atliek/],
];
export function rusis(zona) {
  for (const t of [zona.paskirtis, zona.pav]) { const s = String(t || '').toLowerCase(); if (!s) continue; const r = RUSYS.find(([k, re]) => k === s || re.test(s)); if (r) return r[0]; }
  return null;
}

const D = (modelis, w, d, h, x = 0, y = 0, k = 0, medz, meta, z = 0) => ({ modelis, w, d, h, x, y, k, medz, z, ...(meta ? { meta } : {}) });
// Tik du dydžiai: kiekvienas modelio dydis – atskiras piešimo kvietimas
const augalas = (s = 0.5) => ({ w: s < 0.5 ? 0.45 : 0.58, d: s < 0.5 ? 0.45 : 0.58, h: s < 0.5 ? 1.35 : 1.8, priekis: 0, modelis: 'v-augalas', medz: 'v-augalas' });

/* ---------- sudėtiniai baldai ---------- */
export const RINKINIAI = {
  darboVieta: (S) => ({ w: 1.6, d: 1.65, h: 1.2, priekis: 0.55, dalys: [D('v-stalas', 1.6, 0.8, 0.74, 0, -0.42, 0, S.pavirsius), D('v-monitorius', 0.62, 0.22, 0.48, 0, -0.55, 0, 'v-juoda', null, 0.74), D('v-kede-biuro', 0.62, 0.62, 1.05, 0, 0.36, 180, S.audinys)] }),
  // Dvipusė stalų sala: 2×n vietų
  stalai: (S, n) => {
    const w = 1.6 * n, dal = [];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const x = (i - (n - 1) / 2) * 1.6;
      dal.push(D('v-stalas', 1.6, 0.8, 0.74, x, s * 0.41, s > 0 ? 0 : 180, S.pavirsius), D('v-monitorius', 0.62, 0.22, 0.48, x, s * 0.25, s > 0 ? 0 : 180, 'v-juoda', null, 0.74), D('v-kede-biuro', 0.62, 0.62, 1.05, x, s * 1.13, s > 0 ? 180 : 0, S.audinys));
    }
    dal.push(D('v-pertvarele', w - 0.1, 0.04, 0.4, 0, 0, 0, S.akcentas, null, 0.74));
    return { w, d: 2.9, h: 1.2, priekis: 0, dalys: dal, vietu: 2 * n };
  },
  posedziu: (S, n) => {                                                // n vietų išilgai kiekvienos pusės
    const L = n * 0.75 + 0.4, dal = [D('v-stalas-posedziu', L, 1.2, 0.74, 0, 0, 0, S.medis)];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) dal.push(D('v-kede', 0.5, 0.52, 0.86, (i - (n - 1) / 2) * 0.75, s * 0.82, s > 0 ? 180 : 0, S.audinys));
    return { w: L + 0.02, d: 2.2, h: 0.9, priekis: 0, dalys: dal, vietu: 2 * n };
  },
  valgomasis: (S, n = 2) => {
    const L = n * 0.65 + 0.1, dal = [D('v-stalas', L, 0.8, 0.74, 0, 0, 0, S.medis)];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) dal.push(D('v-kede', 0.46, 0.5, 0.84, (i - (n - 1) / 2) * 0.65, s * 0.6, s > 0 ? 180 : 0, S.audinys));
    return { w: L, d: 1.7, h: 0.85, priekis: 0, dalys: dal, vietu: 2 * n };
  },
  sofuGrupe: (S) => ({ w: 2.5, d: 2.75, h: 0.8, priekis: 0, dalys: [D('v-sofa', 2.2, 0.9, 0.78, 0, -0.92, 0, S.audinys), D('v-staliukas', 1.0, 0.6, 0.38, 0, 0.05, 0, S.medis), D('v-fotelis', 0.8, 0.8, 0.78, -0.68, 0.95, 170, S.akcentas), D('v-fotelis', 0.8, 0.8, 0.78, 0.68, 0.95, 190, S.akcentas)], vietu: 5 }),
  lova: (S, w) => ({ w: w + 1, d: 2.1, h: 1, priekis: 0.6, dalys: [D('v-lova', w, 2.08, 1, 0, 0, 0, S.audinys, { vaizdui: { medis: S.medis } }), D('v-naktinis', 0.45, 0.4, 0.5, -w / 2 - 0.25, -0.84, 0, S.medis), D('v-naktinis', 0.45, 0.4, 0.5, w / 2 + 0.25, -0.84, 0, S.medis)] }),
  // Spintelių sala: dvi spintelių eilės nugaromis, iš abiejų pusių – suolas
  spinteliuSala: (S, n) => {
    const w = n * 0.4, dal = [];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) dal.push(D('v-spintele', 0.4, 0.5, 1.9, (i - (n - 1) / 2) * 0.4, s * 0.25, s > 0 ? 0 : 180, S.pavirsius));
    for (const s of [-1, 1]) dal.push(D('v-suoliukas', w, 0.36, 0.45, 0, s * 0.72, 0, S.medis));
    return { w, d: 1.8, h: 1.9, priekis: 0, dalys: dal, vietu: 4 * n };
  },
  gultas: (S) => ({ w: 0.72, d: 2.0, h: 0.95, priekis: 0.6, modelis: 'v-gultas', medz: S.medis, dalys: null }),
};

/* ---------- WC kabinos ---------- */
export const KABINA = { w: 0.95, d: 1.5 }, KABINA_ZN = { w: 2.2, d: 2.2 };   // ZN kabinos matmuo – žr. pirtis/normos.js
const kabina = (S) => ({ w: KABINA.w, d: KABINA.d, h: 2.05, priekis: 0.9, rusis: 'iranga', modelis: 'v-wc-kabina', medz: 'v-kabinu-plokste' });
const kabinaZN = (S) => ({ w: KABINA_ZN.w, d: KABINA_ZN.d, h: 2.05, priekis: 1.1, rusis: 'iranga', modelis: 'v-wc-kabina-zn', medz: 'v-kabinu-plokste' });
const praustuvas = { w: 0.7, d: 0.48, h: 2.0, priekis: 0.7, rusis: 'iranga', modelis: 'v-praustuvas', medz: 'v-porcelianas' };
const unitazas = { w: 0.4, d: 0.65, h: 1.0, priekis: 0.6, rusis: 'iranga', modelis: 'v-wc', medz: 'v-porcelianas' };
const dusas = { w: 0.95, d: 0.95, h: 2.15, priekis: 0.7, rusis: 'iranga', modelis: 'v-dusas', medz: 'v-stiklas' };
const irang = (modelis, w, d, h, priekis = 0.8, medz = 'v-metalas', pr = {}) => ({ w, d, h, priekis, rusis: 'iranga', modelis, medz, ...pr });

const A = (z) => plotas(z.kontura);
const receptai = {
  vestibiulis(L, z, S, p) {
    const a = A(z), n = a > 260 ? 2 : 1, w = Math.min(4.8, Math.max(1.8, Math.sqrt(a) * 0.32));
    const st = { w, d: 0.8, h: 1.1, priekis: 1.2, modelis: 'v-priimamasis', medz: S.medis };
    if (!L.prieSienos(st, { n, krastai: 'toliausi', nuo: 'centras', atstumas: 1.15 })) L.prieSienos({ ...st, w: 1.6, d: 0.7, priekis: 0.9 }, { krastai: 'bedurys', nuo: 'centras', atstumas: 0.9 });
    if (a > 150 && p.turniketai) L.salos({ ...irang('v-turniketas', 0.9 * p.turniketai, 1.2, 1, 1), nugara: 1 }, { n: 1, krastas: 1 });
    if (a > 22) L.prieSienos({ ...RINKINIAI.sofuGrupe(S) }, { n: a > 45 ? Math.min(8, Math.round(a / 60) + 1) : 1, tarpas: 1.2 });
    if (a > 120) L.salos(RINKINIAI.sofuGrupe(S), { n: Math.min(12, Math.floor(a / 90)), zx: 2.4, zy: 2.4, krastas: 2 });
    if (a <= 22) L.prieSienos({ w: 1.2, d: 0.45, h: 0.45, priekis: 0.6, modelis: 'v-suoliukas', medz: S.medis }, { n: 1 });
    if (a > 30) L.prieSienos({ w: 1.6, d: 0.1, h: 1, priekis: 1, modelis: 'v-ekranas', medz: 'v-ekranas', rusis: 'iranga' }, { n: a > 150 ? 3 : 1, nuo: 'centras' });
    L.kampuose(augalas(0.6), Math.min(10, 1 + Math.floor(a / 40)));
  },
  biuras(L, z, S, p) {
    const a = A(z), r = ribos(L.p), m = Math.min(r.w, r.d);
    let v = 0; const nori = p.vietu ?? Math.floor(a / 7);
    if (a < 30) { L.prieSienos(RINKINIAI.darboVieta(S), { n: Math.max(1, Math.min(nori, Math.floor(a / 7))), tarpas: 0.1 }); }
    else {
      for (const n of [4, 3, 2, 1]) { if (n * 1.6 + 2 > Math.max(r.w, r.d) && n > 1) continue; const s = RINKINIAI.stalai(S, n), k = L.salos(s, { n: Math.ceil((nori - v) / s.vietu), zx: 1.4, zy: 1.0, krastas: 1.02 }); v += k * s.vietu; if (v >= nori * 0.75) break; }
      if (!v && m > 2.4) L.prieSienos(RINKINIAI.darboVieta(S), { n: nori, tarpas: 0.1 });
    }
    L.prieSienos({ w: 1.0, d: 0.42, h: 1.2, priekis: 0.7, modelis: 'v-spinta', medz: S.pavirsius }, { n: Math.min(24, Math.ceil(a / 25)) });
    if (a > 60) L.prieSienos(irang('v-kopijavimas', 0.7, 0.7, 1.15, 0.8, 'v-balta'), { n: Math.ceil(a / 300) });
    if (a > 150) L.salos(RINKINIAI.sofuGrupe(S), { n: Math.floor(a / 250), zx: 3, zy: 3, krastas: 1.2 });
    L.kampuose(augalas(0.45), Math.min(8, 1 + Math.floor(a / 50)));
  },
  kabinetas(L, z, S) {
    const dal = [D('v-stalas', 1.8, 0.85, 0.74, 0, 0, 0, S.medis), D('v-monitorius', 0.62, 0.22, 0.48, 0.2, 0.12, 180, 'v-juoda', null, 0.74), D('v-kede-biuro', 0.62, 0.62, 1.1, 0, -0.75, 0, S.audinys), D('v-kede', 0.5, 0.52, 0.86, -0.45, 0.78, 180, S.audinys), D('v-kede', 0.5, 0.52, 0.86, 0.45, 0.78, 180, S.audinys)];
    if (!L.prieSienos({ w: 1.8, d: 2.12, h: 1.1, priekis: 0.3, dalys: dal }, { krastai: 'toliausi', nuo: 'centras', atstumas: 0.2 })) L.prieSienos(RINKINIAI.darboVieta(S), { n: 1 });
    L.prieSienos({ w: 0.9, d: 0.38, h: 2, priekis: 0.6, modelis: 'v-lentyna', medz: S.medis }, { n: A(z) > 14 ? 3 : 1 });
    if (A(z) > 22) L.prieSienos({ w: 1.8, d: 0.9, h: 0.78, priekis: 0.6, modelis: 'v-sofa', medz: S.audinys }, { n: 1 });
    L.kampuose(augalas(0.45), 1);
  },
  posedziai(L, z, S) {
    const r = ribos(L.p), ilg = Math.max(r.w, r.d); let ok = 0;
    for (let n = Math.min(9, Math.floor((ilg - 2) / 0.75)); n >= 1 && !ok; n--) ok = L.salos(RINKINIAI.posedziu(S, n), { n: 1, krastas: 0.75 });
    if (!ok) L.prieSienos(RINKINIAI.valgomasis(S, 1), { n: 1 });
    L.prieSienos({ w: 1.7, d: 0.1, h: 1.0, priekis: 0.5, modelis: 'v-ekranas', medz: 'v-ekranas', rusis: 'iranga' }, { n: 1, krastai: 'kampuose', nuo: 'centras' });
    L.kampuose(augalas(0.4), 1);
  },
  wc(L, z, S, p) {
    const a = A(z), r = ribos(L.p);
    if (a < 5.2 || Math.min(r.w, r.d) < 1.55) {
      L.prieSienos(unitazas, { n: 1, krastai: 'toliausi', nuo: 'centras' }) || L.prieSienos(unitazas, { n: 1 });
      L.prieSienos({ ...praustuvas, w: a < 2.5 ? 0.45 : 0.6, d: a < 2.5 ? 0.3 : 0.45 }, { n: 1 }); return;
    }
    let zn = 0; if (p.zn !== false && a >= 11) zn = L.prieSienos(kabinaZN(S), { n: 1, krastai: 'toliausi' });
    const n = p.vnt ?? Math.max(1, Math.floor((a - (zn ? 8 : 0)) / 4.2));
    const k = L.prieSienos(kabina(S), { n, krastai: 'toliausi', tarpas: 0 });
    if (!k && !zn) L.prieSienos(unitazas, { n: 1, krastai: 'toliausi' });
    if (/vyr/i.test(`${z.pav} ${z.paskirtis}`) || p.pisuarai) L.prieSienos(irang('v-pisuaras', 0.7, 0.4, 1.3, 0.7, 'v-porcelianas'), { n: p.pisuarai ?? Math.max(1, Math.floor(n / 2)) });
    L.prieSienos(praustuvas, { n: Math.max(1, Math.ceil((n + zn) / 2)), tarpas: 0 });
  },
  'wc-zn'(L, z) {
    L.prieSienos(irang('v-wc-zn', 1.0, 0.75, 1.0, 1.2, 'v-porcelianas'), { n: 1, krastai: 'toliausi' }) || L.prieSienos(unitazas, { n: 1 });
    L.prieSienos({ ...praustuvas, priekis: 0.9 }, { n: 1 });
  },
  valgykla(L, z, S, p) {
    const a = A(z), r = ribos(L.p), linija = Math.min(6, Math.max(1.8, Math.max(r.w, r.d) * 0.55));
    L.prieSienos({ w: apv(Math.floor(linija / 0.6) * 0.6), d: 0.65, h: 2.1, priekis: 1.0, modelis: 'v-virtuve', medz: S.pavirsius, rusis: 'iranga' }, { n: 1, krastai: 'toliausi', nuo: 'centras' });
    const nori = p.vietu ?? Math.floor(a / 1.9); let v = 0;
    for (const n of [3, 2]) { const s = RINKINIAI.valgomasis(S, n); v += 2 * n * L.salos(s, { n: Math.ceil((nori - v) / (2 * n)), zx: 1.0, zy: 0.55, krastas: 0.75 }); if (v >= nori * 0.6) break; }
    if (!v) L.prieSienos(RINKINIAI.valgomasis(S, 1), { n: 2 });
    L.kampuose(augalas(0.5), 2);
  },
  baras(L, z, S) {
    const r = ribos(L.p), n = Math.max(2, Math.min(9, Math.floor((Math.max(r.w, r.d) - 1.6) / 0.65)));
    for (let k = n; k >= 2; k--) {
      const w = k * 0.65, dal = [D('v-baras', w, 0.65, 1.1, 0, -0.35, 0, S.medis), D('v-baro-lentyna', w, 0.35, 2.1, 0, -1.85, 0, S.medis)];
      for (let i = 0; i < k; i++) dal.push(D('v-barokede', 0.4, 0.4, 0.78, (i - (k - 1) / 2) * 0.65, 0.25, 180, S.audinys));
      if (L.prieSienos({ w, d: 2.5, h: 2.1, priekis: 0.6, dalys: dal.map((q) => ({ ...q, y: q.y + 0.78 })) }, { n: 1, krastai: 'bedurys', nuo: 'centras' })) break;
    }
    L.salos(RINKINIAI.valgomasis(S, 1), { n: Math.floor(A(z) / 5), zx: 0.9, zy: 0.6, krastas: 0.7 });
    L.kampuose(augalas(0.5), 2);
  },
  persirengimo(L, z, S, p) {
    const nori = p.vnt ?? Math.max(4, Math.floor(A(z) / 1.0)); let v = 0;          // vnt – spintelių vietų skaičius (stulpelyje 2 vietos)
    if (p.zn !== false && A(z) > 14) L.prieSienos({ w: 1.6, d: 1.6, h: 2.05, priekis: 0.9, rusis: 'iranga', modelis: 'v-kabina', medz: S.medis }, { n: A(z) > 40 ? 2 : 1 });
    L.prieSienos({ ...praustuvas, w: 0.9, modelis: 'v-plauku-dziovintuvai', d: 0.4 }, { n: A(z) > 14 ? Math.min(6, Math.ceil(A(z) / 20)) : 0, tarpas: 0 });
    if (A(z) > 24) for (const n of [8, 6, 4, 3]) { const s = RINKINIAI.spinteliuSala(S, n); if (v + s.vietu > nori + 8) continue; v += s.vietu * L.salos(s, { n: Math.floor((nori - v + 4) / s.vietu), zx: 1.2, zy: 1.0, krastas: 1.05 }); if (v >= nori) break; }
    for (const sp of [0.9, 0.7]) while (v < nori) { const k = L.prieSienos({ w: 0.4, d: 0.5, h: 1.9, priekis: sp, modelis: 'v-spintele', medz: S.pavirsius }, { n: Math.ceil((nori - v) / 2), tarpas: 0 }); v += k * 2; if (!k) break; }
    for (const w of [1.6, 1.2, 0.8]) if (L.salos({ w, d: 0.36, h: 0.45, priekis: 0, modelis: 'v-suoliukas', medz: S.medis }, { n: A(z) > 24 ? 0 : 1, krastas: 0.85 }) || L.prieSienos({ w, d: 0.4, h: 0.45, priekis: 0.6, modelis: 'v-suoliukas', medz: S.medis }, { n: 1 })) break;
    L.vietu = v;
  },
  'persirengimo-gamyklos'(L, z, S, p) {
    receptai.persirengimo(L, z, S, { ...p, vnt: p.vnt ?? Math.floor(A(z) * 0.8), zn: false });
    if (A(z) > 16) { L.prieSienos(dusas, { n: Math.ceil(A(z) / 18), tarpas: 0 }); L.prieSienos(irang('v-spinta', 1.0, 0.6, 2, 0.8, 'v-metalas'), { n: 1 }); }
  },
  svetaine(L, z, S) {
    // Svetainė su virtuve: virtuvės linija pirmoji – prie sienos arčiau durų, kad liktų vietos sofai prie lango
    if (/virtuv/i.test(`${z.pav} ${z.paskirtis}`) || (L.papild && L.papild.virtuve)) { const prie = L.krastai('toliausi').reverse().map((q) => q.i);
      for (const w of A(z) > 24 ? [3, 2.4, 1.8] : [2.4, 1.8]) if (prie.some((i) => L.prieSienos({ w, d: 0.62, h: 2.1, priekis: 0.95, modelis: 'v-virtuve', medz: S.pavirsius, rusis: 'iranga' }, { n: 1, krastai: (e) => e.i === i }))) break; }
    const sofaSu = (w, stal) => ({ w, d: stal ? 1.95 : 0.9, h: 0.8, priekis: 0.5, dalys: [D('v-sofa', w, 0.9, 0.78, 0, stal ? -0.52 : 0, 0, S.audinys), ...(stal ? [D('v-staliukas', 1, 0.55, 0.38, 0, 0.62, 0, S.medis)] : [])] });
    const siaura = Math.min(ribos(L.p).w, ribos(L.p).d) < 3.6;                    // siauroje patalpoje – be staliuko, kad tilptų valgomasis stalas
    for (const v of siaura ? [[1.6, false]] : [[2.2, true], [2.2, false], [1.6, false]]) if (L.prieSienos(sofaSu(...v), { n: 1, nuo: 'centras' })) break;
    const sofa = L.dalys.findLast((q) => q.modelis === 'v-sofa'), tv = { w: 1.6, d: 0.4, h: 1.4, priekis: 0.6, modelis: 'v-tv', medz: S.medis };   // televizorius – priešais sofą
    if (!(sofa && L.prieSienos(tv, { n: 1, nuo: 'centras', krastai: (e) => Math.abs((((e.k - sofa.k) % 360) + 360) % 360 - 180) < 30 }))) L.prieSienos(tv, { n: 1, nuo: 'centras' });
    if (A(z) > 16) L.salos(RINKINIAI.valgomasis(S, 2), { n: 1, krastas: 0.7 }) || L.prieSienos({ ...RINKINIAI.valgomasis(S, 2), priekis: 0.3 }, { n: 1 }) || L.prieSienos({ ...RINKINIAI.valgomasis(S, 1), priekis: 0.2 }, { n: 1 })
      || L.prieSienos({ w: 1.95, d: 0.7, h: 0.85, priekis: 0.1, dalys: [D('v-stalas', 0.8, 0.7, 0.74, 0, 0, 0, S.medis), ...[-1, 1].map((q) => D('v-kede', 0.46, 0.5, 0.84, q * 0.66, 0, q * 90, S.audinys))] }, { n: 1 });
    L.prieSienos({ w: 0.9, d: 0.35, h: 2, priekis: 0.5, modelis: 'v-lentyna', medz: S.medis }, { n: 1 });
    L.kampuose(augalas(0.45), 1);
  },
  miegamasis(L, z, S) {
    const m = Math.min(ribos(L.p).w, ribos(L.p).d);
    for (const w of A(z) > 9 && m > 2.5 ? [1.6, 1.4, 0.9] : [0.9]) if (L.prieSienos(RINKINIAI.lova(S, w), { n: 1, krastai: 'bedurys', nuo: 'centras' })) break;
    L.prieSienos({ w: 1.0, d: 0.6, h: 2.2, priekis: 0.65, modelis: 'v-spinta', medz: S.pavirsius }, { n: A(z) > 12 ? 2 : 1, vienoje: true }) || L.prieSienos({ w: 0.8, d: 0.45, h: 2.2, priekis: 0.6, modelis: 'v-spinta', medz: S.pavirsius }, { n: 1 });
  },
  vaiku(L, z, S) {
    L.prieSienos({ w: 0.9, d: 2.05, h: 0.9, priekis: 0.4, modelis: 'v-lova', medz: S.akcentas, meta: { vaizdui: { medis: S.medis } } }, { n: A(z) > 14 ? 2 : 1, tarpas: 0.9 });
    L.prieSienos({ ...RINKINIAI.darboVieta(S), priekis: 0.2 }, { n: 1 });
    L.prieSienos({ w: 0.8, d: 0.55, h: 2.1, priekis: 0.6, modelis: 'v-spinta', medz: S.pavirsius }, { n: 1 });
  },
  virtuve(L, z, S) {
    const r = ribos(L.p);
    for (const w of [3.6, 3, 2.4, 1.8]) if (L.prieSienos({ w, d: 0.62, h: 2.1, priekis: 0.95, modelis: 'v-virtuve', medz: S.pavirsius, rusis: 'iranga' }, { n: 1 })) break;
    if (Math.min(r.w, r.d) > 2.6) L.salos(RINKINIAI.valgomasis(S, 2), { n: 1, krastas: 0.7 }) || L.prieSienos({ ...RINKINIAI.valgomasis(S, 1), priekis: 0.2 }, { n: 1 });
  },
  vonia(L, z) {
    if (A(z) > 4.6) L.prieSienos(irang('v-vonia', 1.7, 0.75, 0.58, 0.6, 'v-porcelianas'), { n: 1 }) || L.prieSienos({ ...dusas, w: 0.9, d: 0.9 }, { n: 1 });
    else L.prieSienos({ ...dusas, w: 0.85, d: 0.85, priekis: 0.6 }, { n: 1 });
    L.prieSienos(unitazas, { n: 1 }); L.prieSienos({ ...praustuvas, w: 0.6, d: 0.45 }, { n: 1 });
    if (A(z) > 4) L.prieSienos(irang('v-skalbykle', 0.6, 0.6, 0.86, 0.6, 'v-balta'), { n: 1 });
  },
  prieskambaris(L, z, S) { L.prieSienos({ w: 0.9, d: 0.45, h: 2.2, priekis: 0.6, modelis: 'v-spinta', medz: S.pavirsius }, { n: A(z) > 5 ? 2 : 1 }); L.prieSienos({ w: 0.8, d: 0.35, h: 0.45, priekis: 0.6, modelis: 'v-suoliukas', medz: S.medis }, { n: 1 }); },
  // Visas butas be vidinių kambarių: zonos vienoje erdvėje (studija)
  butas(L, z, S) {
    const a = A(z);
    L.prieSienos({ w: 2.2, d: 1.95, h: 2.05, priekis: 0.7, rusis: 'iranga', modelis: 'v-vonios-blokas', medz: 'v-kabinu-plokste' }, { n: a > 95 ? 2 : 1 });
    for (const w of [3, 2.4, 1.8]) if (L.prieSienos({ w, d: 0.62, h: 2.1, priekis: 0.95, modelis: 'v-virtuve', medz: S.pavirsius, rusis: 'iranga' }, { n: 1 })) break;
    L.prieSienos(RINKINIAI.lova(S, 1.6), { n: a > 70 ? 2 : 1, krastai: 'toliausi', tarpas: 1.2 });
    L.prieSienos({ w: 1.0, d: 0.6, h: 2.2, priekis: 0.65, modelis: 'v-spinta', medz: S.pavirsius }, { n: Math.ceil(a / 25) });
    if (a > 30) { receptai.svetaine(L, { ...z, pav: '', paskirtis: '' }, S); } else L.salos(RINKINIAI.valgomasis(S, 1), { n: 1 });
  },
  poilsis(L, z, S, p) {
    const n = p.vnt ?? Math.max(1, Math.floor(A(z) / 5)), g = { ...RINKINIAI.gultas(S), dalys: undefined };
    let v = L.prieSienos(g, { n, tarpas: 0.45, krastai: 'ilgiausi' });
    if (v < n && A(z) > 30) v += L.salos({ ...g, priekis: 0.6 }, { n: n - v, zx: 0.5, zy: 1.1, krastas: 1 });
    if (A(z) > 18) L.prieSienos(irang('v-zidinys', 1.4, 0.45, 1.2, 1.2, 'v-antracitas'), { n: 1, nuo: 'centras' });
    L.kampuose(augalas(0.55), Math.min(6, 1 + Math.floor(A(z) / 25))); L.vietu = v;
  },
  treniruokliu(L, z, S) {
    const a = A(z);
    L.prieSienos(irang('v-takelis', 0.85, 1.9, 1.45, 0.9, 'v-juoda'), { n: Math.max(1, Math.floor(a / 16)), tarpas: 0.4, vienoje: true });
    L.prieSienos(irang('v-svarmenys', 2.0, 0.6, 1.0, 1.2, 'v-juoda'), { n: 1 });
    L.salos(irang('v-dviratis', 0.6, 1.2, 1.2, 0.5, 'v-juoda'), { n: Math.floor(a / 9), zx: 0.7, zy: 1.0, krastas: 1 });
  },
  proceduros(L, z, S) {
    L.salos({ w: 0.75, d: 1.95, h: 0.72, priekis: 0, modelis: 'v-masazo-stalas', medz: S.audinys, sonas: 0.6 }, { n: Math.max(1, Math.floor(A(z) / 14)), krastas: 0.7, zx: 1.6, zy: 1.2 })
      || L.prieSienos({ w: 1.95, d: 0.75, h: 0.72, priekis: 0.7, dalys: [D('v-masazo-stalas', 0.75, 1.95, 0.72, 0, 0, 90, S.audinys)] }, { n: 1, krastai: 'toliausi' });
    L.prieSienos(praustuvas, { n: 1 }); L.prieSienos({ w: 0.8, d: 0.4, h: 0.9, priekis: 0.5, modelis: 'v-spinta', medz: S.pavirsius }, { n: 1 });
    L.kampuose(augalas(0.4), 1);
  },
  technine(L, z, S, p) {
    const a = A(z);
    if (a > 8) L.prieSienos(irang('v-agregatas', a > 25 ? 3.2 : 1.6, a > 25 ? 1.4 : 0.8, a > 25 ? 1.9 : 1.6, 1.0, 'v-metalas'), { n: p.agregatai ?? (a > 80 ? 2 : 1), tarpas: 0.6 });
    L.prieSienos(irang('v-skydas', 0.8, 0.3, 2, 0.9, 'v-metalas', { rusis: 'skydas' }), { n: a > 30 ? 2 : 1, tarpas: 0 });
    if (p.filtrai) L.prieSienos(irang('v-filtras', 1.1, 1.1, 1.9, 0.8, 'v-filtras'), { n: p.filtrai, tarpas: 0.3 });
    if (p.siurbliai ?? a > 14) L.prieSienos(irang('v-siurblys', 0.7, 0.45, 0.6, 0.7, 'v-melyna'), { n: p.siurbliai ?? 2, tarpas: 0.4 });
    L.prieSienos(irang('v-katilas', 0.7, 0.7, 1.9, 0.9, 'v-balta'), { n: a > 30 ? 2 : 1, tarpas: 0.2 });
    if (a > 150) {                                                       // didelė techninė: agregatų eilė viduryje ir atsargų lentynos
      L.salos(irang('v-agregatas', 3.2, 1.4, 1.9, 1.0, 'v-metalas', { nugara: 0.6 }), { n: Math.min(10, Math.floor(a / 110)), zx: 1.8, zy: 3.2, krastas: 2.4 });
      L.prieSienos({ w: 1.0, d: 0.45, h: 2.0, priekis: 0.75, modelis: 'v-lentyna', medz: 'v-metalas' }, { n: Math.min(30, Math.floor(a / 25)), tarpas: 0 });
    }
  },
  serverine(L) { L.salos(irang('v-serveris', 0.6, 1.0, 2.0, 1, 'v-juoda', { nugara: 0.8 }), { zx: 0, zy: 1.9, krastas: 0.9, kampas: 0 }) || L.prieSienos(irang('v-serveris', 0.6, 1, 2, 1, 'v-juoda'), { n: 1 }); },
  sandelis(L, z, S) {
    const a = A(z), r = ribos(L.p), n = Math.max(2, Math.min(6, Math.floor((Math.max(r.w, r.d) - 3.2) / 1.0)));
    if (a > 30) L.salos({ w: n, d: 0.92, h: 2.0, priekis: 0, dalys: Array.from({ length: 2 * n }, (_, i) => D('v-lentyna', 1.0, 0.45, 2.0, (i % n) - (n - 1) / 2, i < n ? -0.235 : 0.235, i < n ? 180 : 0, 'v-metalas')) }, { n: Math.floor(a / 14), zx: 1.4, zy: 1.3, krastas: 1.6 });
    L.prieSienos({ w: 1.0, d: 0.45, h: 2.0, priekis: 0.75, modelis: 'v-lentyna', medz: 'v-metalas' }, { n: Math.max(1, Math.floor(a / 3)), tarpas: 0 });
  },
  apzvalga(L, z, S) { L.salos({ w: 1.8, d: 0.6, h: 0.45, priekis: 0.6, modelis: 'v-suoliukas', medz: S.medis }, { n: Math.max(2, Math.floor(A(z) / 22)), zx: 1.8, zy: 1.8, krastas: Math.min(2.4, Math.min(ribos(L.p).w, ribos(L.p).d) * 0.3) }); L.kampuose(augalas(0.6), 6); },
};
export const PASKIRTYS = Object.keys(receptai);

const atmintis = new Map();
export function irenk(zona, stilius = 'sviesus', papild = {}) {
  const r = papild.rusis || rusis(zona); if (!r || !receptai[r] || A(zona) < 1) return [];
  const S = typeof stilius === 'object' ? { ...STILIAI.sviesus, ...stilius } : STILIAI[stilius] || STILIAI.sviesus;
  // Vienodi tipiniai aukštai skaičiuojami vieną kartą
  const raktas = JSON.stringify([r, zona.kontura, zona.skyles, papild.durys || zona.durys, papild.kliutys || zona.kliutys, S, { ...papild, z: 0 }, /vyr/i.test(`${zona.pav} ${zona.paskirtis}`), /virtuv/i.test(`${zona.pav} ${zona.paskirtis}`)]);
  let g = atmintis.get(raktas);
  if (!g) {
    const L = new Deliotojas({ ...zona, id: '#' }, { durys: papild.durys || zona.durys, kliutys: papild.kliutys || zona.kliutys, takas: papild.takas }); L.papild = papild;
    receptai[r](L, zona, S, papild);
    g = JSON.stringify({ e: L.elementai(), v: L.vietu });
    if (atmintis.size > 800) atmintis.clear(); atmintis.set(raktas, g);
  }
  const { e, v } = JSON.parse(g), z = papild.z || 0;
  for (const q of e) { q.id = zona.id + q.id.slice(1); q.zona = zona.id; if (zona.aukstas !== undefined) q.aukstas = zona.aukstas; q.pos[2] = apv(q.pos[2] + z); }
  if (v !== undefined && e.length) e[0].meta = { ...e[0].meta, vietu: v };
  return e;
}
// Kiek vienetų to paties modelio sąraše
export const kiekis = (el, modelis) => el.filter((e) => e.modelis === modelis).reduce((s, e) => s + (e.kartoti ? e.kartoti.length : 1), 0);
