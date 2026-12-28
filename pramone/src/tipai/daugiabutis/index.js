// Pastato tipas „Daugiabutis“: 3–16 aukštų. Gryna logika: tas pats param → tas pats modelis.
import { papuosk, suKamera } from './jaukumas.js';
import { rinkinys, sekcija, kampas, koridorinis, galerinis, rusioJuosta, dalyk, uzpildyk, kiaurPlotis, SUDETIS, LANGO_W, KIEMO, LAIPT_G, KOR, GALERIJA, LIFTO_W } from './planas.js';
import { PLOCIAI, taskas, numeruokButus } from '../../bendra/butai.js';
import { namoLaiptine, daugiabucioLiftai, laiptinesPagalZmones, evakuacijosLaikas, liftuGrupe, KABINOS, liftoReikia, SRAUTAI } from '../../bendra/liftai-laiptai.js';
import { plotas, remai, r3, riba, perimetras, viduje, centras, ikiKonturo, dazytosLubos } from '../bokstas/geom.js';
import { rinkejas, atkarpa, antKonturo, grynas, pertvaruDalys } from '../bokstas/sudetis.js';
import { GRUNTAI, ATSARGUS, ZYMA, vejas } from '../bokstas/konstrukcija.js';
import { konturoSajunga } from './kontura.js';
import { langoValandos, saulesKelias } from './saule.js';
import { tikrink } from './tikrink.js';
import sablonai from './sablonai.js';
import { kiemas } from './kiemas.js';
import { prekybosBaldai } from './parduotuve.js';

const num = (id, pav, grupe, min, max, zingsnis, numatyta, vienetas = '', kt = {}) => ({ id, pav, grupe, rusis: 'skaicius', min, max, zingsnis, numatyta, vienetas, ...kt });
const pas = (id, pav, grupe, numatyta, pasirinkimai, kt = {}) => ({ id, pav, grupe, rusis: 'pasirinkimas', numatyta, pasirinkimai, ...kt });
const jun = (id, pav, grupe, numatyta, kt = {}) => ({ id, pav, grupe, rusis: 'jungiklis', numatyta, ...kt });
const SEKC = new Set(['sekcijinis', 'L', 'U', 'kvartalas']);
export const FASADAI = [
  { v: 'plytos', pav: 'Plytos', medz: 'plytos-raudonos' }, { v: 'plytos-sviesios', pav: 'Šviesios plytos', medz: 'plytos-sviesios' }, { v: 'tinkas', pav: 'Baltas tinkas', medz: 'tinkas-baltas' }, { v: 'tinkas-smelio', pav: 'Smėlio spalvos tinkas', medz: 'tinkas-smelio' },
  { v: 'medis', pav: 'Medžio dailylentės', medz: 'medis-maumedis' }, { v: 'keramika', pav: 'Keramikos plokštės', medz: 'keramika-terakota' }, { v: 'betonas', pav: 'Architektūrinis betonas', medz: 'betonas-sviesus' }, { v: 'grafitas', pav: 'Grafito spalvos plokštės', medz: 'daugiasluoksne-grafitas' },
];
export const parametrai = [
  pas('planas', 'Pastato planas', 'Tūris', 'sekcijinis', [{ v: 'sekcijinis', pav: 'Sekcijinis – kelios laiptinės' }, { v: 'L', pav: 'L formos' }, { v: 'U', pav: 'U formos su kiemu' }, { v: 'kvartalas', pav: 'Kvartalas aplink kiemą' }, { v: 'koridorinis', pav: 'Koridorinis' }, { v: 'taskinis', pav: 'Taškinis bokštelis' }, { v: 'galerinis', pav: 'Galerinis – įėjimai iš lauko' }]),
  num('aukstai', 'Aukštai', 'Tūris', 3, 16, 1, 6), num('sekcijos', 'Laiptinės korpuse', 'Tūris', 1, 6, 1, 3, '', { rodyti: (p) => SEKC.has(p.planas) }),
  num('ilgis', 'Korpuso ilgis', 'Tūris', 24, 90, 1, 52, 'm', { rodyti: (p) => !SEKC.has(p.planas) }), num('butoGylis', 'Vienos pusės butų gylis', 'Tūris', 7.2, 8.6, 0.1, 7.4, 'm'),
  num('zemejimas', 'Laiptuotas: kiekviena sekcija žemesnė per', 'Tūris', 0, 3, 1, 0, 'a.', { rodyti: (p) => p.planas === 'sekcijinis' }),
  pas('sudetis', 'Butų dydžiai', 'Butai', 'misri', [{ v: 'mazi', pav: 'Daugiau mažų butų' }, { v: 'misri', pav: 'Įvairūs' }, { v: 'seimos', pav: 'Daugiau šeimoms' }]),
  pas('pirmas', 'Pirmas aukštas', 'Butai', 'butai', [{ v: 'butai', pav: 'Butai' }, { v: 'komercija', pav: 'Parduotuvės ir paslaugos' }]),
  num('aukstoH', 'Aukšto aukštis', 'Butai', 2.8, 3.4, 0.05, 3, 'm'),
  pas('balkonai', 'Balkonai', 'Butai', 'balkonai', [{ v: 'balkonai', pav: 'Atskiri balkonai' }, { v: 'istisiniai', pav: 'Ištisiniai balkonai' }, { v: 'prancuziski', pav: 'Prancūziški langai be balkono' }]),
  jun('rusys', 'Rūsys su sandėliukais', 'Butai', true), jun('liftas', 'Liftas', 'Butai', true),
  pas('konstrukcija', 'Laikančios sienos', 'Konstrukcija', 'monolitas', [{ v: 'blokeliai', pav: 'Silikatinių blokelių mūras' }, { v: 'monolitas', pav: 'Monolitinis gelžbetonis' }, { v: 'surenkamas', pav: 'Surenkamosios gelžbetoninės sienos' }]),
  pas('gruntas', 'Gruntas', 'Konstrukcija', 'vidutinis', Object.entries(GRUNTAI).map(([v, g]) => ({ v, pav: g.pav }))),
  pas('fasadas', 'Fasadas', 'Fasadas', 'plytos', FASADAI.map(({ v, pav }) => ({ v, pav }))), pas('akcentas', 'Antra fasado medžiaga', 'Fasadas', 'tinkas', FASADAI.map(({ v, pav }) => ({ v, pav }))),
  pas('stogas', 'Stogas', 'Fasadas', 'plokscias', [{ v: 'plokscias', pav: 'Plokščias' }, { v: 'zalias', pav: 'Žalias stogas' }, { v: 'dvislaitis', pav: 'Dvišlaitis' }], {}),
  num('siaure', 'Šiaurė pasukta nuo plano viršaus', 'Kiemas', 0, 345, 15, 90, '°'), jun('zaidimai', 'Vaikų žaidimų aikštelė', 'Kiemas', true), num('vietuButui', 'Automobilių vietos vienam butui', 'Kiemas', 0, 1.5, 0.1, 1),
];
const P0 = Object.fromEntries(parametrai.map((p) => [p.id, p.numatyta]));

function sutvarkyk(param) {
  const p = { ...P0, ...param }, pat = [];
  for (const d of parametrai) {
    const v = p[d.id];
    if (d.rusis === 'skaicius') { const n = Number.isFinite(+v) && v !== null && v !== '' ? riba(d.zingsnis >= 1 ? Math.round(+v) : +v, d.min, d.max) : d.numatyta; if (n !== v) { pat.push({ param: d.id, buvo: v, tapo: n, kodel: 'Reikšmė už leistinų ribų' }); p[d.id] = n; } }
    else if (d.rusis === 'pasirinkimas' && !d.pasirinkimai.some((q) => q.v === v)) { pat.push({ param: d.id, buvo: v, tapo: d.numatyta, kodel: 'Tokio pasirinkimo nėra' }); p[d.id] = d.numatyta; }
    else if (d.rusis === 'jungiklis') p[d.id] = !!v;
  }
  return { p, pat };
}

/** Korpusų schema: [{ tipas:'eile'|'kampas'|'kor'|'gal', rem, L, D, sekcijos:[{u0,wa,wb,na,nb,aukstu}] }]. Kiemas – į šiaurę (y mažesnis), gatvė – pietuose. */
function schema(p) {
  const g = p.butoGylis, seka = SUDETIS[p.sudetis], K = [], n = p.aukstai;
  if (p.planas === 'koridorinis' || p.planas === 'taskinis') {
    const D = 2 * g + KOR, L = p.ilgis; return { D, K: [{ tipas: 'kor', rem: { o: [-L / 2, -D / 2], u: [1, 0], v: [0, 1] }, L, D, aukstu: n }] };
  }
  if (p.planas === 'galerinis') return { D: g, K: [{ tipas: 'gal', rem: { o: [-p.ilgis / 2, -g / 2], u: [1, 0], v: [0, 1] }, L: p.ilgis, D: g, aukstu: n }] };
  const D = r3(KIEMO + g), dyd = [2, 3, 4, 5], sek = (k, zem = 0) => {                      // k sekcijų eilė
    const s = []; let u = 0; for (let i = 0; i < k; i++) { const na = dyd.includes(seka[(i * 2) % 6]) ? seka[(i * 2) % 6] : 3, nb = dyd.includes(seka[(i * 2 + 1) % 6]) ? seka[(i * 2 + 1) % 6] : 3, wa = kiaurPlotis(na), wb = kiaurPlotis(nb); s.push({ u0: r3(u), wa, wb, na, nb, aukstu: Math.max(3, n - zem * i) }); u += wa + LANGO_W + wb; } return { s, L: r3(u) };
  };
  if (p.planas === 'sekcijinis') { const { s, L } = sek(p.sekcijos, p.zemejimas); K.push({ tipas: 'eile', rem: { o: [-L / 2, -D / 2], u: [1, 0], v: [0, 1] }, L, D, sekcijos: s }); return { D, K }; }
  // kampiniai: gatvės korpusas pietuose (u = +x), kampas rytuose, sparnas į šiaurę
  const A = sek(p.sekcijos), B = sek(Math.max(1, Math.min(p.sekcijos, p.planas === 'kvartalas' ? p.sekcijos : 2))), x0 = -A.L / 2, y0 = 0;
  K.push({ tipas: 'eile', rem: { o: [x0, y0], u: [1, 0], v: [0, 1] }, L: A.L, D, sekcijos: A.s });
  K.push({ tipas: 'kampas', rem: { o: [x0 + A.L, y0], u: [1, 0], v: [0, 1] }, L: D, D, aukstu: n });
  K.push({ tipas: 'eile', rem: { o: [x0 + A.L, y0], u: [0, -1], v: [1, 0] }, L: B.L, D, sekcijos: B.s });
  if (p.planas !== 'L') { K.push({ tipas: 'kampas', rem: { o: [x0, y0], u: [-1, 0], v: [0, 1] }, L: D, D, aukstu: n }); K.push({ tipas: 'eile', rem: { o: [x0, y0], u: [0, -1], v: [-1, 0] }, L: B.L, D, sekcijos: B.s }); }
  if (p.planas === 'kvartalas') { K.push({ tipas: 'kampas', rem: { o: [x0 + A.L, y0 - B.L], u: [1, 0], v: [0, -1] }, L: D, D, aukstu: n }); K.push({ tipas: 'kampas', rem: { o: [x0, y0 - B.L], u: [-1, 0], v: [0, -1] }, L: D, D, aukstu: n });
    if (p.sekcijos > 1) { const C = sek(p.sekcijos - 1); K.push({ tipas: 'eile', rem: { o: [x0, y0 - B.L], u: [1, 0], v: [0, -1] }, L: C.L, D, sekcijos: C.s }); } }
  return { D, K };
}

function sukurk(param = {}) {
  const { p, pat } = sutvarkyk(param), pataisyta = pat, keisk = (id, v, kodel) => { if (p[id] === v) return; pataisyta.push({ param: id, buvo: p[id], tapo: v, kodel }); p[id] = v; };
  if (p.planas === 'taskinis' && p.ilgis > 32) keisk('ilgis', 30, 'Taškinio namo korpusas – iki 32 m');
  if (p.planas === 'koridorinis' && p.ilgis < 36) keisk('ilgis', 36, 'Trumpesnis nei 36 m koridorinis namas neekonomiškas – tam yra taškinis');
  if (p.planas === 'galerinis' && p.aukstai > 6) keisk('aukstai', 6, 'Galerinis namas su atviromis galerijomis – iki 6 aukštų');
  if (p.planas === 'galerinis' && p.pirmas === 'komercija') keisk('pirmas', 'butai', 'Galeriniame name pirmame aukšte – butai su terasomis');
  if (SEKC.has(p.planas) && p.aukstai > 9) keisk('aukstai', 9, 'Nuo 10 aukštų laiptinei reikia dviejų liftų – aukštesniam namui rinkitės taškinį arba koridorinį planą');
  if (!p.liftas && liftoReikia(p.aukstai)) keisk('liftas', true, 'Virš 4 aukštų liftas privalomas (STR 2.02.01:2004 200 p.)');
  if (p.konstrukcija === 'blokeliai' && p.aukstai > 5) keisk('konstrukcija', 'monolitas', 'Aukštesniam nei 5 aukštų namui mūro sienų stiprio nepakanka');
  if (p.zemejimas && p.planas !== 'sekcijinis') keisk('zemejimas', 0, 'Laiptuotas gali būti tik sekcijinis namas');
  if (p.zemejimas && p.aukstai - p.zemejimas * (p.sekcijos - 1) < 3) keisk('zemejimas', Math.max(0, Math.floor((p.aukstai - 3) / Math.max(1, p.sekcijos - 1))), 'Žemiausia sekcija negali būti žemesnė nei 3 aukštų');
  if (p.stogas === 'dvislaitis' && (!['sekcijinis', 'galerinis'].includes(p.planas) || p.zemejimas || p.aukstai > 6)) keisk('stogas', 'plokscias', 'Dvišlaitis stogas – tik tiesiam, ne aukštesniam nei 6 aukštų namui');
  return surink(p, schema(p), pataisyta);
}

function surink(p, { D, K }, pataisyta) {
  const n = p.aukstai, h = p.aukstoH, h1 = p.pirmas === 'komercija' ? r3(Math.max(3.9, h)) : h, kom = p.pirmas === 'komercija';
  const maxA = (k) => k.aukstu ?? Math.max(...k.sekcijos.map((s) => s.aukstu)), Ls = K[0].L;
  // koridoriniams: žmonės → laiptinės ir liftai
  const marsas = K[0].tipas === 'kor' ? laiptinesPagalZmones(Math.round((Ls * D) / 32), { maziausiai: 1 }).plotis : 1.2;
  const lr = daugiabucioLiftai(n), liftuK = K[0].tipas === 'kor' && p.liftas ? (Ls * D / (p.planas === 'taskinis' || Ls < 34 ? 1 : Ls <= 64 ? 2 : 3) > lr.riba ? 2 : lr.liftu) : 1;
  const korV = K[0].tipas === 'kor' ? (() => { const sw = namoLaiptine(h1, marsas).dydis[0] + 0.25 + (p.liftas ? LIFTO_W * liftuK : 0) + 1.9; const kl = p.planas === 'taskinis' || Ls < 34 ? 1 : Ls <= 64 ? 2 : 3, lp = namoLaiptine(h1, marsas).dydis[0] + 0.25, post = riba(Ls / (2 * kl) - sw / 2 - 5.1, 0, (sw - lp) / 2); return Array.from({ length: kl }, (_, i) => r3(((i + 0.5) * Ls) / kl - sw / 2 + post)); })() : null;
  // ---------- aukštai ----------
  const lygiai = []; if (p.rusys) lygiai.push({ nr: -1, z: -2.8, h: 2.8, pas: 'rusys' });
  let z = 0; for (let nr = 1; nr <= n; nr++) { const hh = nr === 1 ? h1 : h; lygiai.push({ nr, z: r3(z), h: hh, pas: nr === 1 && kom ? 'komercija' : 'butai' }); z += hh; }
  const seka = SUDETIS[p.sudetis], sabl = new Map(); let tip = null;
  /** Tipinio aukšto laikančių sienų vietos korpuso koordinatėmis – pagal jas dalijamas rūsys. */
  const lin = (k) => { tip ??= aukstoPlanas({ nr: 2, h, pas: 'butai' }).nesancios; const o = [], V = (q) => [(q[0] - k.rem.o[0]) * k.rem.u[0] + (q[1] - k.rem.o[1]) * k.rem.u[1], (q[0] - k.rem.o[0]) * k.rem.v[0] + (q[1] - k.rem.o[1]) * k.rem.v[1]]; for (const [a, b] of tip) { const x = V(a), y = V(b); if (Math.abs(x[0] - y[0]) < 0.02 && x[0] > 0.3 && x[0] < k.L - 0.3) { const v0 = Math.max(0, Math.min(x[1], y[1])), v1 = Math.min(k.D, Math.max(x[1], y[1])); if (v1 - v0 > 0.3) o.push({ u: r3(x[0]), v0, v1 }); } } return o; };
  const aukstoPlanas = (a) => {
    const akt = K.map((k) => (k.sekcijos ? k.sekcijos.filter((s) => a.nr <= s.aukstu).length : 1)).join(), rk = `${a.pas}|${a.nr === 1}|${a.h}|${akt}`; if (sabl.has(rk)) return sabl.get(rk);
    const R = rinkinys(), st = []; let lapt = 0, sand = 0;
    K.forEach((k, ki) => {
      const o = { D, g: p.butoGylis, h: a.h, nr0: a.nr === 1, pas: a.pas, liftas: p.liftas, liftu: p.liftas ? liftuK : 0, marsas, seka }, S = (u0, v0, u1, v1) => { const q = [taskas(k.rem, [u0, v0]), taskas(k.rem, [u1, v1])]; return [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]; }, id = `k${ki + 1}`;
      if (k.tipas === 'eile') {
        const gyvos = k.sekcijos.filter((s) => a.nr <= s.aukstu); if (!gyvos.length) return; const U = gyvos.at(-1).u0 + gyvos.at(-1).wa + LANGO_W + gyvos.at(-1).wb, laisvasK = p.planas === 'sekcijinis' && ki === 0, galL = !kaimynas(K, k, 0), galR = U < k.L - 0.1 || !kaimynas(K, k, k.L); void laisvasK; st.push(S(0, 0, U, D));
        if (a.pas === 'rusys') { const hol = [], laisva = []; let u = 0; gyvos.forEach((s, i) => { const x = s.u0 + s.wa; rusioSekcija(R, k.rem, `${id}s${i + 1}`, x, { ...o, nr: ++lapt }); hol.push(`${id}s${i + 1}-hol`); laisva.push([u, x]); u = x + LANGO_W; }); laisva.push([u, U]); sand = rusioJuosta(R, k.rem, id, U, D, LAIPT_G, KIEMO, hol, laisva, sand, lin({ ...k, L: U })); }
        else gyvos.forEach((s, i) => sekcija(R, k.rem, `${id}s${i + 1}`, s.u0, s.wa, s.wb, s.na, s.nb, { ...o, nr: ++lapt, galasK: i === 0 && galL, galasD: i === gyvos.length - 1 && galR }));
      } else if (k.tipas === 'kampas') {
        st.push(S(0, 0, D, D)); if (a.pas === 'rusys') { kampas(R, k.rem, id, { ...o, nr: ++lapt }); const s = 6.9; R.zona(k.rem, `${id}-T1`, 'technine', 'Šilumos punktas', R.S(s, 0, D, KIEMO)); R.duris(k.rem, [s, LAIPT_G + 0.3], [s, LAIPT_G + 1.3], `${id}-hol`, `${id}-T1`); dalyk(0, D, lin({ ...k, L: D }), KIEMO, D, 2.4).forEach(([x0, x1], i) => { const z = `${id}-T${i + 2}`; R.zona(k.rem, z, 'technine', ['Vėdinimo ir vandens įranga', 'Elektros įvadas', 'Dviračių saugykla'][i % 3], R.S(x0, KIEMO, x1, D)); if (x0) R.siena(k.rem, [x0, KIEMO], [x0, D]); const c = s - x0 > 1.4 ? x0 + 0.3 : Math.max(x0, s) + 0.3; R.duris(k.rem, [c, KIEMO], [c + 0.95, KIEMO], s - x0 > 1.4 ? `${id}-hol` : `${id}-T1`, z); }); }
        else kampas(R, k.rem, id, { ...o, nr: ++lapt });
      } else if (k.tipas === 'kor') { st.push(S(0, 0, k.L, D)); const q = koridorinis(R, k.rem, id, k.L, { ...o, vietos: korV }); if (a.pas === 'rusys') { const g = p.butoGylis, laisva = []; let u = 0; korV.forEach((v) => { laisva.push([u, v]); u = v + q.ws; }); laisva.push([u, k.L]); R.patalpos = R.patalpos.filter((y) => y.id !== `${id}-kor`); R.durys.forEach((d) => { if (d.is === `${id}-kor`) d.is = `${id}-rk`; }); sand = rusioJuosta(R, k.rem, id, k.L, D, g, g + KOR, [], laisva, sand, lin(k)); } }
      else { st.push(S(0, 0, k.L, D)); const dvi = k.L > 32; if (a.pas === 'rusys') { rusioGalerinis(R, k.rem, id, k.L, { ...o, dvi, lin: lin(k) }); } else galerinis(R, k.rem, id, k.L, { ...o, dvi }); }
    });
    R.nesancios = sujunk(R.nesancios); R.kontura = konturoSajunga(st); R.staciakampiai = st; R.sand = sand; sabl.set(rk, R); R.raktas = rk; return R;
  };
  const visi = lygiai.map((a) => { const R = aukstoPlanas(a); return { ...a, R, kont: R.kontura }; });
  return dekModeli(p, { D, K, visi, h, h1, marsas, liftuK, korV, kom, maxA, pataisyta });
}
/** Vienoje tiesėje esančios besiliečiančios atkarpos sujungiamos. */
export function sujunk(A) {
  const G = new Map(); for (const [a, b] of A) { const h = Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]) ? 0 : 1, k = `${h}|${Math.round(a[1 - h] * 50)}`, q = [Math.min(a[h], b[h]), Math.max(a[h], b[h])]; if (!G.has(k)) G.set(k, { h, c: a[1 - h], l: [] }); G.get(k).l.push(q); }
  const o = []; for (const { h, c, l } of G.values()) { l.sort((x, y) => x[0] - y[0]); let q = null; const dek = () => q && o.push(h ? [[c, r3(q[0])], [c, r3(q[1])]] : [[r3(q[0]), c], [r3(q[1]), c]]); for (const x of l) if (q && x[0] <= q[1] + 0.05) q[1] = Math.max(q[1], x[1]); else { dek(); q = [...x]; } dek(); } return o;
}
/** Atkarpos dalys, kurių neremia sienos B (tos pačios krypties, ≤ 0,3 m į šoną). */
export function neparemta([a, b], B) {
  const h = Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]) ? 0 : 1; let l = [[Math.min(a[h], b[h]), Math.max(a[h], b[h])]];
  for (const [c, d] of B) { const hh = Math.abs(c[1] - d[1]) < Math.abs(c[0] - d[0]) ? 0 : 1; if (hh !== h || Math.abs(c[1 - h] - a[1 - h]) > 0.3) continue; const x = Math.min(c[h], d[h]) - 0.05, y = Math.max(c[h], d[h]) + 0.05; l = l.flatMap(([p, q]) => (y <= p || x >= q ? [[p, q]] : [[p, x], [y, q]].filter(([m, n]) => n - m > 0.5))); }
  return l.map(([p, q]) => (h ? [[a[0], p], [a[0], q]] : [[p, a[1]], [q, a[1]]]));
}
/** Ar korpuso galas u liečia kitą korpusą. */
function kaimynas(K, k, u) { const c = taskas(k.rem, [u + (u ? 0.5 : -0.5), k.D / 2]); return K.some((q) => q !== k && (() => { const du = [(c[0] - q.rem.o[0]) * q.rem.u[0] + (c[1] - q.rem.o[1]) * q.rem.u[1], (c[0] - q.rem.o[0]) * q.rem.v[0] + (c[1] - q.rem.o[1]) * q.rem.v[1]]; return du[0] > 0 && du[0] < q.L && du[1] > 0 && du[1] < q.D; })()); }
function rusioSekcija(R, rem, id, u1, o) {
  const S = R.S, ws = LANGO_W, sw = namoLaiptine(o.h, o.marsas).dydis[0] + 0.25, lw = o.liftas ? LIFTO_W : 0;
  R.zona(rem, `${id}-laipt`, 'laiptine', `Laiptinė ${o.nr}`, S(u1, 0, u1 + sw, LAIPT_G)); R.laiptai.push({ nr: o.nr, c: taskas(rem, [u1 + sw / 2, LAIPT_G - 0.12 - namoLaiptine(o.h, o.marsas).dydis[1] / 2]), rem, zona: `${id}-laipt` });
  const kor = `${id.replace(/s\d+$/, '')}-rk`; R.duris(rem, [u1 + sw / 2 - 0.55, LAIPT_G], [u1 + sw / 2 + 0.55, LAIPT_G], kor, `${id}-laipt`, 2.1, { gaisr: true });
  if (lw) { R.zona(rem, `${id}-lift`, 'liftu-sachta', 'Liftas', S(u1 + sw, LAIPT_G - 2.8, u1 + sw + lw, LAIPT_G), { atvira: true }); R.liftai.push({ c: taskas(rem, [u1 + sw + lw / 2, LAIPT_G - 0.12 - 1.3]), front: taskas(rem, [u1 + sw + lw / 2, LAIPT_G + 0.02]), rem, nr: o.nr }); R.zona(rem, `${id}-duob`, 'technine', 'Techninė niša', S(u1 + sw, 0, u1 + sw + lw, LAIPT_G - 2.8)); R.duris(rem, [u1 + sw + lw, 0.9], [u1 + sw + lw, 1.75], `${id}-pr`, `${id}-duob`); }
  R.zona(rem, `${id}-pr`, 'pagalbine', 'Valytojos patalpa', S(u1 + sw + lw, 0, u1 + ws, LAIPT_G)); const c = (u1 + sw + lw + u1 + ws) / 2; R.duris(rem, [c - 0.5, LAIPT_G], [c + 0.5, LAIPT_G], kor, `${id}-pr`);
  for (const x of [u1, u1 + sw, u1 + sw + lw, u1 + ws]) R.siena(rem, [x, 0], [x, LAIPT_G]); R.siena(rem, [u1, LAIPT_G], [u1 + ws, LAIPT_G]);
}
function rusioGalerinis(R, rem, id, L, o) {
  const S = R.S, g = o.g, lp = namoLaiptine(o.h, o.marsas).dydis, sw = lp[0] + 0.25, lw = o.liftas ? LIFTO_W : 0, ws = sw + lw, kor = `${id}-rk`, k0 = 2.6, k1 = 4.2;
  const lang = [[0, true], ...(o.dvi ? [[L - ws, false]] : [])], a0 = ws, b0 = o.dvi ? L - ws : L; R.zona(rem, kor, 'koridorius', 'Rūsio koridorius', S(a0, k0, b0, k1));
  lang.forEach(([s], i) => { const q = `${id}-L${i + 1}`, a = i ? s + lw : s, b = i ? s : s + sw; R.zona(rem, `${q}-laipt`, 'laiptine', `Laiptinė ${i + 1}`, S(a, 0, a + sw, LAIPT_G)); R.laiptai.push({ nr: i + 1, c: taskas(rem, [a + sw / 2, 0.12 + lp[1] / 2]), rem, zona: `${q}-laipt`, siaure: true });
    if (lw) { R.zona(rem, `${q}-lift`, 'liftu-sachta', 'Liftas', S(b, 0, b + lw, 2.8), { atvira: true }); R.zona(rem, `${q}-pk`, 'koridorius', 'Laiptinės prieiga', S(b, 2.8, b + lw, LAIPT_G)); const x = i ? b + lw : b, y = i ? b : b + lw; R.duris(rem, [x, 3], [x, 4], `${q}-pk`, `${q}-laipt`, 2.1, { gaisr: true }); R.duris(rem, [y, 3], [y, 4], kor, `${q}-pk`); }
    else { const x = i ? a : a + sw; R.duris(rem, [x, 3], [x, 4], kor, `${q}-laipt`, 2.1, { gaisr: true }); }
    R.zona(rem, `${q}-T`, 'technine', i ? 'Vandens įvadas' : 'Šilumos punktas', S(s, LAIPT_G, s + ws, g)); R.duris(rem, [a + sw / 2 - 0.45, LAIPT_G], [a + sw / 2 + 0.45, LAIPT_G], `${q}-laipt`, `${q}-T`);
    for (const x of [s, s + ws]) R.siena(rem, [x, 0], [x, g]); });
  let nr = 0; for (const [v0, v1, kv] of [[0, k0, k0], [k1, g, k1]]) for (const [s0, s1] of dalyk(a0, b0, o.lin, v0, v1)) for (let i = 0, m = Math.max(1, Math.floor((s1 - s0) / 1.55)); i < m; i++) { const x0 = s0 + ((s1 - s0) * i) / m, x1 = s0 + ((s1 - s0) * (i + 1)) / m; nr++; if (!i && s0 > a0) R.siena(rem, [s0, v0], [s0, v1]); R.zona(rem, `${id}-S${nr}`, 'sandeliukas', `Sandėliukas ${nr}`, S(x0, v0, x1, v1)); R.duris(rem, [(x0 + x1) / 2 - 0.42, kv], [(x0 + x1) / 2 + 0.42, kv], kor, `${id}-S${nr}`); }
}

const PREKES = { 'vitrinos-ekspozicija': 'Vitrinos ekspozicija', 'saldymo-vitrina': 'Šaldymo vitrina', prekystalis: 'Daržovių prekystalis', 'prekiu-lentyna': 'Prekių lentyna', kasa: 'Kasos stalas' };
const PAVA = { rusys: 'Rūsys: sandėliukai ir technika', komercija: 'Parduotuvės ir paslaugos', butai: 'Butai' };
function dekModeli(p, X) {
  const { D, K, visi, h, h1, marsas, liftuK, kom, pataisyta } = X, E = rinkejas('d'), n = p.aukstai;
  const muras = p.konstrukcija === 'blokeliai', tS = muras ? 0.24 : n > 9 ? 0.25 : 0.2, tP = 0.22, mSien = muras ? 'silikatas' : 'gelzbetonis-C30', plokste = muras || p.konstrukcija === 'surenkamas' ? 'Surenkamosios kiaurymėtosios plokštės 220 mm su išlyginamuoju sluoksniu' : 'Monolitinė plokštė 220 mm';
  const aukstai = [], zonos = [], rysiai = {}, fasadai = [], butai = [], langai = new Map(), kelias = saulesKelias(p.siaure), FM = FASADAI.find((f) => f.v === p.fasadas).medz, FA = FASADAI.find((f) => f.v === p.akcentas).medz;
  const virsus = K.flatMap((k) => (k.sekcijos ? k.sekcijos.map((s) => ({ k: sekKont(k, s), z1: zVirs(visi, s.aukstu) })) : [{ k: korpKont(k), z1: zVirs(visi, k.aukstu) }]));
  let naud = 0, bendr = 0, sand = 0, balkonai = 0;
  visi.forEach((a, ix) => {
    const R = a.R, aid = `a${a.nr}`, kitas = visi[ix + 1], hs = r3(a.h - tP), tN = a.nr < 0 || a.pas === 'komercija' ? (a.nr > 0 && n > 12 ? 0.35 : 0.3) : tS;
    if (!R.nes) R.nes = R.nesancios.map(([u, v]) => [u, v]);
    const antNes = (u, v) => R.nes.some(([c, d]) => antAtk(u, c, d) && antAtk(v, c, d)), st = (i, u, v) => (antKonturo(a.kont, u, v) ? tN + 0.03 : antNes(u, v) ? tN / 2 + 0.01 : 0.07);
    if (!R.gryni) R.gryni = R.patalpos.map((q) => ({ ...q, grynas: q.lauke ? q.k : grynas(q.k, st) }));
    if (!R.sudeta) { R.sudeta = true; const Z = new Map(R.gryni.map((q) => [q.id, q.grynas])); for (const e of R.iranga) iKambari(e, Z.get(e.zona));
      const skyl = [...R.durys, ...R.langai]; papuosk(R.gryni, R.iranga, { langai: R.langai, uzimtaSiena: (p) => skyl.some((d) => ikiAtk(p, d.a, d.b) < 0.45) }); }
    const sk = R.patalpos.filter((q) => q.paskirtis === 'laiptine' || q.paskirtis === 'liftu-sachta').map((q) => grynas(q.k, 0.13));
    aukstai.push({ id: aid, nr: a.nr, z: a.z, h: a.h, paskirtis: a.pas === 'butai' ? 'butai' : a.pas === 'rusys' ? 'rusys' : 'prekyba', pav: a.nr < 0 ? 'Rūsys' : `${a.nr} aukštas`, aprasas: PAVA[a.pas], kontura: a.kont, skyles: ix ? sk : [], pasukta: 0 });
    R.prekes = []; R.kolPrek = [];
    for (const q of R.gryni) zonos.push(suKamera({ id: `${aid}-${q.id}`, aukstas: aid, paskirtis: q.paskirtis, pav: q.pav, kontura: q.grynas, ...(q.slapia ? { slapia: true } : {}), ...(q.lauke ? { lauke: true } : {}), ...(q.atvira ? { atvira: true } : {}), ...(q.butas ? { butas: `${aid}-${q.butas}` } : {}) }, q, q.paskirtis === 'prekyba' ? R.prekes : R.iranga, q.paskirtis === 'prekyba' ? R.kolPrek : []));
    rysiai[aid] = R.durys.map((d) => [d.is === 'LAUKAS' ? 'LAUKAS' : `${aid}-${d.is}`, d.i === 'LAUKAS' ? 'LAUKAS' : `${aid}-${d.i}`]);
    if (a.nr > 0) bendr += plotas(a.kont); sand += R.sand || (a.pas === 'rusys' ? R.patalpos.filter((q) => q.paskirtis === 'sandeliukas').length : 0);
    // perdanga
    const lub = (k, s, meta) => { const q = dazytosLubos(k, s, tP); return { modelis: q.modelis, meta: { ...meta, vaizdui: q.vaizdui } }; };
    const zem = ix > 0 && plotas(visi[ix - 1].kont) > plotas(a.kont) + 0.5 ? visi[ix - 1] : a;
    if (ix > 0) E.plokste({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'konstrukcija', dydis: [remai(zem.kont).w, remai(zem.kont).g, tP], kontura: zem.kont, skyles: sk, storis: tP, medz: 'gelzbetonis-C30', ...(a.nr > 1 ? lub(zem.kont, sk, { rusis: plokste }) : { meta: { rusis: plokste } }) }, a.z - tP, aid);
    // sienos: laikančios ir pertvaros
    if (!R.sien) R.sien = new Map();
    const virsuje = !kitas; if (!R.sien.has(hs)) R.sien.set(hs, pertvaruDalys(R.patalpos.filter((q) => !q.lauke).map((q) => q.k), R.durys, hs, (u, v) => antKonturo(a.kont, u, v), (u, v) => (antNes(u, v) ? tN : 0.12))); void virsuje;
    for (const d of R.sien.get(hs)) { const g = atkarpa(d.a, d.b, d.storis, d.z1 - d.z0, a.z + d.z0), nes = d.storis === tN; if (g.dydis[0] > 0.03) E.dek({ rusis: nes ? 'siena' : 'pertvara', aukstas: aid, sluoksnis: nes ? 'konstrukcija' : 'vidus', dydis: g.dydis, medz: nes ? (a.nr < 0 ? 'gelzbetonis-C30' : `${mSien}-dazytas`) : a.nr < 0 ? 'silikatas' : 'gipso-pertvara', meta: {} }, g.pos, g.kampas, aid); }
    const kolonos = [];
    // kur viršuje yra laikanti siena, o čia jos nėra (parduotuvės, rūsio koridorius) – kolonos su perkeliamąja sija
    if (kitas && !kitas.stogas) { if (!R.perk) R.perk = new Map(); if (!R.perk.has(kitas.R)) { const cia = R.nesancios.concat(a.kont.map((q, i) => [q, a.kont[(i + 1) % a.kont.length]])); R.perk.set(kitas.R, kitas.R.nesancios.flatMap((q) => neparemta(q, cia))); }
      const b = r3(n > 9 ? 0.5 : 0.4), hv = r3(Math.min(n > 12 ? 0.92 : 0.8, 0.45 + n * 0.04)), zP = n > 9 ? 2.1 : 2.6, zV = 3.7;   // aukštesniam namui – platesnės ir aukštesnės perkeliamosios sijos, rūsyje – tankesnės kolonos
      for (const [u, v] of R.perk.get(kitas.R)) { const L = Math.hypot(v[0] - u[0], v[1] - u[1]), hj = a.nr < 0 ? (L > 2.6 ? Math.min(hv, r3(hs - 2.1)) : r3(Math.max(0.4, Math.min(0.5, hs - 2.1)))) : hv, k = a.nr < 0 && L <= 2.6 ? 1 : Math.max(1, Math.ceil(L / (a.nr < 0 ? zP : zV))), T = Array.from({ length: k + 1 }, (_, i) => [u[0] + ((v[0] - u[0]) * i) / k, u[1] + ((v[1] - u[1]) * i) / k]), prie = (q) => ikiKonturo(a.kont, q[0], q[1]) < 0.35 || R.nesancios.some(([c, d]) => antAtk(q, c, d));
        for (let i = 0; i < k; i++) { const g = atkarpa(T[i], T[i + 1], a.nr < 0 && L <= 2.6 ? tN : b, hj, a.z + hs - hj); E.dek({ rusis: 'sija', aukstas: aid, sluoksnis: 'konstrukcija', dydis: g.dydis, medz: 'gelzbetonis-C35', meta: { pav: a.nr < 0 && L <= 2.6 ? 'Sąrama virš koridoriaus' : 'Perkeliamoji sija', h: hj } }, g.pos, g.kampas, aid); }
        if (L > 2.6) for (const q of T) if (!prie(q)) kolonos.push([q[0], q[1], b]), E.dek({ rusis: 'kolona', aukstas: aid, sluoksnis: 'konstrukcija', dydis: [b, b, r3(hs - hj)], medz: 'gelzbetonis-C35', meta: { vaidmuo: 'po perkeliamąja sija' } }, [q[0], q[1], a.z], 0, aid); } }
    // išorinės laikančios sienos su angomis
    const angos = isorinesAngos(R, a.kont, a), kk = a.kont;
    for (let i = 0; i < kk.length; i++) {
      const u = kk[i], v = kk[(i + 1) % kk.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]), ux = (v[0] - u[0]) / L, uy = (v[1] - u[1]) / L, nx = uy, ny = -ux, P = (t, off) => [u[0] + ux * t - nx * off, u[1] + uy * t - ny * off], ts = tN;
      let t = 0; const dekS = (t0, t1, z0, z1) => { if (t1 - t0 < 0.03 || z1 - z0 < 0.03) return; const g = atkarpa(P(t0, ts / 2 + 0.02), P(t1, ts / 2 + 0.02), ts, z1 - z0, a.z + z0); E.dek({ rusis: 'siena', aukstas: aid, sluoksnis: 'konstrukcija', dydis: g.dydis, medz: a.nr < 0 ? 'gelzbetonis-C30' : `${mSien}-dazytas`, meta: { isorine: true } }, g.pos, g.kampas, aid + 'i'); };
      for (const o of angos[i]) { dekS(t, o.x, 0, hs); dekS(o.x, o.x + o.w, 0, o.sill); if (o.w > 1 && a.pas === 'komercija') { const zz = o.sill + o.h, g = atkarpa(P(o.x - 0.2, ts / 2 + 0.02), P(o.x + o.w + 0.2, ts / 2 + 0.02), ts, hs - zz, a.z + zz); if (hs - zz > 0.05) E.dek({ rusis: 'sija', aukstas: aid, sluoksnis: 'konstrukcija', dydis: g.dydis, medz: 'gelzbetonis-C30', meta: { pav: 'Sąrama virš lango', isorine: true } }, g.pos, g.kampas, aid); } else dekS(o.x, o.x + o.w, o.sill + o.h, hs); t = o.x + o.w; } dekS(t, L, 0, hs);
    }
    if (a.nr > 0) {
      const akc = kk.map((_, i) => angos[i].some((o) => o.balkonas)); void akc;
      fasadai.push({ id: `f${a.nr}`, nuo: a.nr, iki: a.nr, krastas: 'visi', sistema: 'siena-su-angomis', modulis: [3, a.h], medz: a.pas === 'komercija' ? FA : FM, param: { langai: r3(angos.flat().filter((o) => o.rusis !== 'durys').reduce((q, o) => q + o.w * o.h, 0) / (perimetras(kk) * a.h)), angos: angos.map((q, i) => q.map((o) => ({ x: r3(ilg(kk, i) - o.x - o.w), w: o.w, h: o.h, sill: o.sill, rusis: o.rusis })).reverse()), storis: 0.22, akcentas: FA, remas: ['medis', 'plytos-sviesios'].includes(p.fasadas) ? 'aliuminis-juodas' : 'aliuminis-tamsus', cokolis: a.nr === 1, virsus: a.nr === n } });
      for (const o of angos.flat()) if (o.rusis !== 'durys') { const r = `${o.w}×${o.h}`; langai.set(r, (langai.get(r) || 0) + 1); }
    }
    // durys, laiptai, liftai, įranga
    for (const d of R.durys) if (!d.atvira) { const g = atkarpa(d.a, d.b, 0.1, d.h - 0.02, a.z); E.dek({ rusis: 'durys', aukstas: aid, sluoksnis: 'vidus', modelis: d.lauko ? 'durys-lauko' : d.gaisr || d.iejimo ? 'durys-priesgaisrines' : 'durys', dydis: g.dydis, medz: d.lauko ? 'stiklas-skaidrus' : d.gaisr ? 'plienas-tamsus' : d.iejimo ? 'medis-termo' : 'medis-azuolas', meta: { priesgaisrines: d.gaisr || d.iejimo || undefined } }, g.pos, g.kampas, aid);
      if (d.stogelis) { const f = isore(a.kont, d), c = [(d.a[0] + d.b[0]) / 2 + f[0] * 0.75, (d.a[1] + d.b[1]) / 2 + f[1] * 0.75]; E.dek({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'konstrukcija', modelis: 'stogelis', dydis: [2.8, 1.5, 0.16], medz: 'aliuminis-tamsus', kabo: true, meta: { pav: 'Įėjimo stogelis' } }, [c[0], c[1], a.z + 2.5], g.kampas, aid); } }
    const l = namoLaiptine(a.h, marsas); if (kitas) for (const q of R.laiptai) { if (!yraVirsuje(kitas, q)) continue; E.dek({ rusis: 'laiptai', aukstas: aid, sluoksnis: 'konstrukcija', modelis: 'laiptine', dydis: [l.dydis[0], l.dydis[1], r3(a.h)], medz: 'gelzbetonis-C30', meta: { vaizdui: { marsai: l.marsai, marse: l.marse, plotis: l.plotis, aikstele: l.aikstele, galas: r3(LAIPT_G - 0.24 - l.dydis[1]) }, pakopa: r3(l.pakopa), gylis: l.gylis, pakopu: l.pakopu } }, [q.c[0], q.c[1], a.z], q.kampas ?? kampRem(q.rem, q.siaure ? 0 : 180), aid); }
    for (const q of R.liftai) { const ks = q.kampas ?? kampRem(q.rem, 180); E.dek({ rusis: 'liftas', aukstas: aid, sluoksnis: 'vidus', modelis: 'lifto-durys', dydis: [1.2, 0.12, 2.3], medz: 'nerudijantis', meta: {} }, [q.front[0], q.front[1], a.z], ks, aid); if (a.nr === 1) E.dek({ rusis: 'liftas', aukstas: aid, sluoksnis: 'iranga', modelis: 'lifto-kabina', dydis: [1.2, 1.5, 2.3], medz: 'nerudijantis', meta: { kg: 630 } }, [q.c[0], q.c[1], a.z], ks, aid); }
    if (a.pas === 'komercija') { const P = R.gryni.filter((q) => q.paskirtis === 'prekyba').map((q) => ({ id: q.id, k: q.grynas, ...(/^Kampinė kavinė/.test(q.pav) ? { kavine: true } : {}) })); R.prekes.push(...prekybosBaldai({ patalpos: P, durys: R.durys, kolonos, isore: (d) => isore(a.kont, d) })); R.kolPrek.push(...kolonos);
      for (const q of P) { const z = zonos.find((w) => w.id === `${aid}-${q.id}`); if (z && q.kas) z.pav = q.kas === 'parduotuvė' ? 'Parduotuvė' : q.kavine ? 'Kampinė kavinė' : 'Kavinė'; }   // pavadinimas – pagal tai, kas iš tikrųjų įrengta
      for (const e of R.prekes) E.dek({ ...(e.nuoLubu ? { kabo: true } : {}), rusis: e.rusis || 'baldas', aukstas: aid, sluoksnis: 'vidus', modelis: e.modelis, dydis: e.dydis, medz: e.medz || 'medis-azuolas', meta: PREKES[e.modelis] ? { pav: PREKES[e.modelis] } : {} }, [e.c[0], e.c[1], r3(e.nuoLubu ? a.z + hs - e.nuoLubu : a.z)], e.kampas, aid); }
    for (const e of R.iranga) E.dek({ ...(e.nuoLubu || e.z ? { kabo: true } : {}), rusis: e.rusis || ['unitazas', 'praustuvas', 'vonia', 'dusas'].includes(e.modelis) ? 'iranga' : 'baldas', aukstas: aid, sluoksnis: 'vidus', modelis: e.modelis, dydis: e.dydis, medz: ['unitazas', 'praustuvas', 'vonia', 'dusas'].includes(e.modelis) ? 'keramika-balta' : e.modelis === 'virtuves-spinteles' ? 'medis-azuolas' : e.modelis === 'saldytuvas' ? 'plienas-baltas' : 'audinys-pilkas', meta: {} }, [e.c[0], e.c[1], r3(e.nuoLubu ? a.z + hs - e.nuoLubu : a.z + (e.z || 0))], e.kampas, aid);
    // balkonai ir terasos
    const istis = p.balkonai === 'istisiniai';
    if (p.balkonai !== 'prancuziski') for (const w of R.langai.filter((q) => q.balkonas)) {
      const f = isore(a.kont, w), L0 = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / L0, uy = (w.b[1] - w.a[1]) / L0, c = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], but = R.patalpos.find((q) => q.id === w.zona), gyl = a.nr === 1 ? 2.2 : 1.55, plo = balkonoPlotis(R, a.kont, w, istis), Q = (t, o) => [r3(c[0] + ux * t + f[0] * o), r3(c[1] + uy * t + f[1] * o)];
      const kon = [Q(plo[0], 0.24), Q(plo[1], 0.24), Q(plo[1], 0.24 + gyl), Q(plo[0], 0.24 + gyl)], k2 = plotas(kon) && area(kon) < 0 ? [...kon].reverse() : kon, W = plo[1] - plo[0], cc = Q((plo[0] + plo[1]) / 2, 0.24 + gyl / 2), kmp = r3((Math.atan2(uy, ux) * 180) / Math.PI), bid = `${w.butas}-balk`; void but; balkonai++;
      zonos.push({ id: `${aid}-${bid}`, aukstas: aid, paskirtis: a.nr === 1 ? 'terasa' : 'balkonas', pav: a.nr === 1 ? 'Terasa' : 'Balkonas', kontura: k2, lauke: true, atvira: true, butas: `${aid}-${w.butas}` }); rysiai[aid].push([`${aid}-${w.zona}`, `${aid}-${bid}`]);
      const cp = Q((plo[0] + plo[1]) / 2, (0.24 + gyl) / 2);
      if (a.nr === 1) E.dek({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'aplinka', dydis: [r3(W), r3(gyl), 0.08], medz: 'medis-termo', meta: { pav: 'Terasa' } }, [cc[0], cc[1], -0.05], kmp, aid);
      else {
        E.dek({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'konstrukcija', dydis: [r3(W), r3(gyl + 0.24), 0.18], medz: 'gelzbetonis-C30', meta: { pav: 'Balkono plokštė su šilumą nepraleidžiančiu elementu' } }, [cp[0], cp[1], a.z - 0.2], kmp, aid);
        const gal = Q((plo[0] + plo[1]) / 2, 0.24 + gyl - 0.04); E.dek({ rusis: 'siena', aukstas: aid, sluoksnis: 'vidus', modelis: 'turekla', dydis: [r3(W), 0.06, 1.1], medz: 'stiklas-skaidrus', meta: { pav: 'Turėklas', turekla: true, vaizdui: { rusis: p.konstrukcija === 'blokeliai' ? 'virbai' : 'stiklas' } } }, [gal[0], gal[1], a.z - 0.02], kmp, aid);
        for (const t of plo) { const q = Q(t + (t < 0 ? 0.04 : -0.04), 0.24 + gyl / 2); E.dek({ rusis: 'siena', aukstas: aid, sluoksnis: 'vidus', modelis: 'turekla', dydis: [r3(gyl), 0.06, 1.1], medz: 'stiklas-skaidrus', meta: { pav: 'Turėklas', turekla: true, vaizdui: { rusis: p.konstrukcija === 'blokeliai' ? 'virbai' : 'stiklas' } } }, [q[0], q[1], a.z - 0.02], r3(kmp + 90), aid); }
      }
    }
    for (const q of R.patalpos.filter((y) => y.paskirtis === 'galerija')) { const r = remai(q.k); if (a.nr > 1) E.vienas({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'konstrukcija', pos: [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, r3(a.z - 0.2)], dydis: [r3(r.w), r3(r.g), 0.18], medz: 'gelzbetonis-C30', meta: { pav: 'Galerijos plokštė' } }); for (let x = r.x0 + 0.2; x <= r.x1; x += (r.w - 0.4) / Math.round((r.w - 0.4) / 5.5)) E.dek({ rusis: 'kolona', aukstas: aid, sluoksnis: 'konstrukcija', dydis: [0.2, 0.2, r3(a.h - 0.2)], medz: 'plienas-tamsus', meta: { vaidmuo: 'galerijos' } }, [x, r.y0 + 0.15, a.z], 0, aid), a.nr === 1 && E.dek({ rusis: 'pamatas', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', dydis: [0.9, 0.9, 1.2], medz: 'gelzbetonis-C30', meta: { pav: 'Galerijos kolonos pamatas' } }, [x, r.y0 + 0.15, -1.2], 0, 'gal'); if (a.nr > 1) E.vienas({ rusis: 'siena', aukstas: aid, sluoksnis: 'vidus', modelis: 'turekla', pos: [(r.x0 + r.x1) / 2, r.y0 + 0.02, r3(a.z - 0.02)], dydis: [r3(r.w), 0.06, 1.1], medz: 'plienas-tamsus', meta: { pav: 'Galerijos turėklas', vaizdui: { rusis: 'virbai' } } }); if (!kitas) E.vienas({ rusis: 'perdanga', aukstas: aid, sluoksnis: 'konstrukcija', pos: [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, r3(a.z + a.h - 0.2)], dydis: [r3(r.w + 0.3), r3(r.g + 0.3), 0.18], medz: 'gelzbetonis-C30', meta: { pav: 'Galerijos stogas' } }); }
    for (const b of R.butai) {                                    // insoliacija kiekvienam gyvenamajam kambariui
      const ln = R.langai.filter((q) => q.butas === b.id && /svet|mieg/.test(q.zona)), val = {}; for (const w of ln) { const f = isore(a.kont, w), c = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], v = langoValandos({ p: c, n: f, z: a.z + w.sill + w.h / 2 }, kelias, virsus); val[w.zona] = Math.max(val[w.zona] || 0, v); }
      const vv = Object.values(val), gr = R.gryni.filter((q) => q.butas === b.id).reduce((s, q) => s + plotas(q.grynas), 0); naud += gr;
      butai.push({ id: `${aid}-${b.id}`, aukstas: aid, kambariai: b.n, pav: b.pav, plotas: r3(gr), kelias: evakKelias(R, b, a.nr), stovai: b.stovai, saule: vv.sort((x, y) => y - x), iejimas: b.iejimas });
    }
  });
  const H = r3(visi.at(-1).z + visi.at(-1).h), konstr = konstrukcija(p, X, { bendr, H, tS, tP, mSien, plokste, E });
  stogas(E, p, X, H, tP);
  const vietu = Math.ceil(butai.length * p.vietuButui), kie = kiemas(E, p, { visi, K, D, vietu, butu: butai.length, H });
  const kom1 = zonos.filter((q) => q.paskirtis === 'prekyba').reduce((s, q) => s + plotas(q.kontura), 0), pagal = [1, 2, 3, 4, 5].map((k) => butai.filter((b) => b.kambariai === k).length), lapt = visi.find((a) => a.nr === 2).R.laiptai.length, zm = Math.round(naud / 28);
  const lg = p.liftas ? liftuGrupe({ aukstai: n - 1, h, zmones: Math.round(zm / Math.max(1, K[0].tipas === 'kor' ? 1 : lapt)), liftu: Math.max(1, liftuK * (K[0].tipas === 'kor' ? lapt : 1)), kabina: KABINOS[0], greitis: n > 9 ? 1.6 : 1 }) : null;
  const pav = sablonai.find((s) => Object.entries(s.param).every(([k, v]) => p[k] === v))?.pav || `Daugiabutis, ${n} aukštų`;
  const asV = (k) => { const o = []; for (const v of visi.find((a) => a.nr === Math.min(2, n)).R.nesancios.filter(([a, b]) => Math.abs(a[k] - b[k]) < 1e-3).map(([a]) => a[k]).concat(visi[0].kont.map((q) => q[k])).sort((a, b) => a - b)) if (!o.length || v - o.at(-1) > 1.2) o.push(r3(v)); return o; };
  const rs = visi.find((a) => a.nr === Math.min(2, n)).R;
  return {
    v: 1, tipas: 'daugiabutis', param: p, pav, sklypas: kie.sklypas, asys: { x: asV(0), y: asV(1) }, aukstai, zonos, elementai: E.visi(), fasadai,
    stogas: { rusis: p.stogas === 'dvislaitis' ? 'savas' : p.stogas === 'zalias' ? 'zalias' : 'plokscias', nuolydis: p.stogas === 'dvislaitis' ? 30 : 2, medz: p.stogas === 'zalias' ? 'zole' : p.stogas === 'dvislaitis' ? 'skarda-pilka' : 'bitumas', param: { parapetas: 0.6, parapetoMedz: 'aliuminis-tamsus' } }, vartotojo: {},
    branduoliai: rs.laiptai.map((q, i) => ({ id: `laiptine${i + 1}`, kontura: rs.patalpos.find((y) => y.id === q.zona).k, nuo: visi[0].nr, iki: Math.max(...visi.filter((a) => a.R.patalpos.some((y) => y.id === q.zona)).map((a) => a.nr)), liftai: p.liftas ? liftuK : 0, laiptines: 1, laiptuPlotis: namoLaiptine(h, marsas).plotis })),
    rysiai, butai: numeruokButus(butai, zonos),
    rodikliai: [['Butai', `${butai.length} (${pagal.map((k, i) => (k ? `${i + 1} k. – ${k}` : '')).filter(Boolean).join(', ')})`], ['Butų plotas', `${Math.round(naud).toLocaleString('lt-LT')} m²`], ['Laiptinės', String(lapt)], ['Liftai', p.liftas ? String(lapt * liftuK) : 'nėra'], ...(p.rusys ? [['Sandėliukai', String(sand)]] : []), ['Automobilių vietos kieme', String(kie.vietu)], ...(kom ? [['Komercinis plotas', `${Math.round(kom1)} m²`]] : [])],
    skaiciavimai: { zyma: ZYMA, H, bendrasPlotas: r3(bendr), butuPlotas: r3(naud), efektyvumas: r3((naud + kom1) / bendr), butai: butai.length, pagalKambarius: pagal, zmones: zm, sandeliukai: sand, balkonai, laiptines: { skaicius: lapt, ...namoLaiptine(h, marsas) }, liftas: lg, liftuNorma: { ...daugiabucioLiftai(n), plotas: Math.round(plotas(visi.find((a) => a.nr === 2).kont) / lapt), yra: p.liftas ? liftuK : 0 }, H1: visi.at(-1).z, evakuacijaMin: evakuacijosLaikas({ zmones: zm / lapt, laiptines: 1, plotis: marsas, aukstis: H }), langai: [...langai].map(([k, v]) => ({ dydis: k, kiek: v })), konstrukcija: konstr, kiemas: kie.rodikliai, vietu: kie.vietu, reikiaVietu: vietu },
    ...(pataisyta.length ? { pataisyta } : {}),
  };
}
/** Vaizdas teigiamos krypties kontūro kraštą apeina atgal, todėl fasado x skaičiuojamas nuo krašto galo. */
const ilg = (k, i) => { const a = k[i], b = k[(i + 1) % k.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
const area = (k) => { let s = 0; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
/** Kelias stačiais kampais: tolimiausias buto kampas → buto durys → laiptinės durys (arba laukas 1 aukšte). */
function evakKelias(R, b, nr) { const c = (d) => [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], m = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), e = c({ a: b.iejimas[0], b: b.iejimas[1] }), T = R.durys.filter((d) => !d.atvira && (/-laipt$/.test(d.i) || (nr === 1 && d.i === 'LAUKAS'))).map(c); const vid = Math.max(...R.patalpos.filter((q) => q.butas === b.id && !q.lauke).flatMap((q) => q.k.map((p) => m(p, e)))), kor = Math.min(...T.map((t) => m(t, e))); return { vid: r3(vid), kor: r3(kor) }; }
/** Pastumia daiktą, kad jis neliptų ant sienos: tikrinami grynojo kambario kontūro kraštai (visi lygiagretūs ašims). */
function iKambari(e, k) {
  if (!k) return; const st = Math.round(e.kampas / 90) % 2 !== 0, hx = (st ? e.dydis[1] : e.dydis[0]) / 2, hy = (st ? e.dydis[0] : e.dydis[1]) / 2; let [x, y] = e.c;
  for (let r = 0; r < 2; r++) for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length];
    if (Math.abs(a[0] - b[0]) < 1e-3) { if (Math.min(Math.max(a[1], b[1]), y + hy) - Math.max(Math.min(a[1], b[1]), y - hy) < 0.08) continue; const d = b[1] > a[1] ? x + hx - a[0] : a[0] - (x - hx); if (d > -0.015 && d < 0.4) x += b[1] > a[1] ? -d - 0.015 : d + 0.015; }
    else { if (Math.min(Math.max(a[0], b[0]), x + hx) - Math.max(Math.min(a[0], b[0]), x - hx) < 0.08) continue; const d = b[0] < a[0] ? y + hy - a[1] : a[1] - (y - hy); if (d > -0.015 && d < 0.4) y += b[0] < a[0] ? -d - 0.015 : d + 0.015; } }
  e.c = [r3(x), r3(y)];
}
const zVirs = (v, nr) => { const a = v.find((q) => q.nr === nr) || v.at(-1); return a.z + a.h; };
const korpKont = (k) => { const o = [taskas(k.rem, [0, 0]), taskas(k.rem, [k.L, 0]), taskas(k.rem, [k.L, k.D]), taskas(k.rem, [0, k.D])]; return o; };
const sekKont = (k, s) => { const w = s.u0 + s.wa + LANGO_W + s.wb; return [taskas(k.rem, [s.u0, 0]), taskas(k.rem, [w, 0]), taskas(k.rem, [w, k.D]), taskas(k.rem, [s.u0, k.D])]; };
const kampRem = (rem, prid) => (Math.round((Math.atan2(rem.u[1], rem.u[0]) * 180) / Math.PI) + (rem.u[0] * rem.v[1] - rem.u[1] * rem.v[0] < 0 ? prid + 180 : prid) + 720) % 360;
const ikiAtk = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const antAtk = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l > 0.02) return false; const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; return t > -0.02 && t < l + 0.02; };
/** Lango ar durų išorinė normalė pagal aukšto kontūrą. */
function isore(k, d) { const c = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], l = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) || 1, n = [(d.b[1] - d.a[1]) / l, -(d.b[0] - d.a[0]) / l]; return viduje(k, c[0] + n[0] * 0.3, c[1] + n[1] * 0.3, 0) ? [-n[0], -n[1]] : n; }
function yraVirsuje(kitas, q) { return kitas.R.laiptai.some((l) => Math.hypot(l.c[0] - q.c[0], l.c[1] - q.c[1]) < 0.6); }
/** Balkono galai (t nuo lango vidurio): ne platesnis už svetainę; ištisinis – per visą butą. */
function balkonoPlotis(R, kont, w, istis) {
  const c = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; let t0 = -L / 2 - 0.45, t1 = L / 2 + 0.45;
  if (istis) { const f = isore(kont, w), s = R.patalpos.filter((q) => q.butas === w.butas && q.k.some((p) => Math.abs((p[0] - c[0]) * f[0] + (p[1] - c[1]) * f[1]) < 0.02)).flatMap((q) => q.k.filter((p) => Math.abs((p[0] - c[0]) * f[0] + (p[1] - c[1]) * f[1]) < 0.02)).map((p) => (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]); t0 = Math.min(...s) + 0.12; t1 = Math.max(...s) - 0.12; }
  return [r3(t0), r3(t1)];
}
/** Angos kiekvienam kontūro kraštui: [{x,w,h,sill,rusis,balkonas}] – x nuo krašto pradžios. */
function isorinesAngos(R, k, a) {
  const o = k.map(() => []); const dek = (q, kt) => { const c = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2]; for (let i = 0; i < k.length; i++) { const u = k[i], v = k[(i + 1) % k.length]; if (!antAtk(q.a, u, v) || !antAtk(q.b, u, v)) continue; const L = Math.hypot(v[0] - u[0], v[1] - u[1]), t = ((c[0] - u[0]) * (v[0] - u[0]) + (c[1] - u[1]) * (v[1] - u[1])) / L, w = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); o[i].push({ x: r3(t - w / 2), w: r3(w), ...kt }); return; } };
  if (a.nr > 0) { for (const l of R.langai) dek(l, { h: Math.min(l.h, a.h - 0.45 - l.sill), sill: l.sill, rusis: l.vitrina ? 'vitrina' : l.balkonas ? 'balkono' : 'langas', balkonas: l.balkonas }); for (const d of R.durys) if (!d.atvira && (d.lauko || d.is === 'LAUKAS' || d.i === 'LAUKAS' || (d.iejimo && antKonturo(k, d.a, d.b)))) dek(d, { h: d.h, sill: 0, rusis: 'durys' }); }
  o.forEach((q) => { q.sort((x, y) => x.x - y.x); for (let i = q.length - 1; i > 0; i--) if (q[i].x < q[i - 1].x + q[i - 1].w + 0.05) { if (q[i].rusis === 'durys') q.splice(i - 1, 1); else q.splice(i, 1); } }); return o;
}
/** Sienų įtempiai, pamatai, vėjas. */
function konstrukcija(p, X, { bendr, H, tS, tP, plokste, E }) {
  const { visi, D, K } = X, n = p.aukstai, tip = visi.find((a) => a.nr === Math.min(2, n)), g = tP * 25 * 0.8 + 1.6 + 1.0, q = 2, L = p.butoGylis;
  const ilgSien = tip.R.nesancios.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0) + perimetras(tip.kont) * 0.6, apkr = plotas(tip.kont) * (1.35 * g + 1.5 * q * 0.8) * n + ilgSien * p.aukstoH * tS * 20 * 1.35 * n;
  const N = apkr / ilgSien * 1.35, fd = p.konstrukcija === 'blokeliai' ? 15 * 0.45 / 2.2 : 20 * 0.55, sig = N / tS / 1000, panaud = r3(sig / fd);     // mūras: fk ≈ 6,75 MPa (15 MPa blokeliai), γM 2,2; betonas C30 su liaunumu
  const vj = vejas([{ z: 0, h: H, B: Math.max(remai(tip.kont).w, remai(tip.kont).g) }], { vb: 24, vietove: 'III', cf: 1.3 }), Fs = (bendr * (g + 0.3 * q) + ilgSien * p.aukstoH * tS * 20 * n), gr = GRUNTAI[p.gruntas], sp = { silpnas: 120, vidutinis: 250, stiprus: 400 }[p.gruntas];
  const bJ = r3(Math.max(0.6, Math.ceil(((Fs / ilgSien) * 1.1 / sp) * 20) / 20)), poliai = bJ > 1.6 || n > 6; const z0 = visi[0].z, segm = visi[0].R.nesancios.concat(visi[0].nr < 0 && visi[1] ? (visi[0].R.perk?.get(visi[1].R) || []).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.6) : [], visi[0].kont.map((a, i) => [a, visi[0].kont[(i + 1) % visi[0].kont.length]])), hp = poliai ? 0.7 : 0.5, bp = poliai ? 0.8 : bJ, m = new Set(), linijos = segm.map(([a, b]) => atkarpa(a, b, bp, hp, z0 - tP - hp));
  E.plokste({ rusis: 'pamatas', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', dydis: [remai(visi[0].kont).w, remai(visi[0].kont).g, 0.2], kontura: visi[0].kont, skyles: [], storis: tP, medz: 'gelzbetonis-C30', meta: { pav: 'Grindų plokštė ant grunto' } }, z0 - tP, 'grind');
  linijos.forEach((q2) => { const k = q2.pos.map((v) => Math.round(v * 20)).join() + q2.dydis[0]; if (m.has(k)) return; m.add(k); E.dek({ rusis: 'pamatas', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', dydis: q2.dydis, medz: 'gelzbetonis-C30', meta: { pav: poliai ? 'Rostverkas' : 'Juostinis pamatas' } }, q2.pos, q2.kampas); });
  let pol = null;
  if (poliai) { const Dp = n > 9 ? 0.6 : 0.4, Lp = p.gruntas === 'silpnas' ? 18 : 12, ga = (q) => ((Math.PI * Dp * Dp) / 4) * q.qb + Math.PI * Dp * Lp * q.qs, R = Math.round(Math.min(ga(gr) / 1.9, ga(ATSARGUS) / 1.5)), reikia = Math.ceil((Fs * 1.05) / R), ilg = segm.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0), T = []; let zg = riba(ilg / (reikia * 1.12), 3 * Dp, 3.6);
    const D0 = 2.2 * Dp, tinkl = new Map(), raktas = (x, y) => Math.floor(x / D0) * 10007 + Math.floor(y / D0), artimas = (t) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((tinkl.get(raktas(t[0] + i * D0, t[1] + j * D0)) || []).some((w) => Math.hypot(w[0] - t[0], w[1] - t[1]) < D0)) return true; return false; };
    for (let b0 = 0; b0 < 8; b0++, zg = Math.max(3 * Dp, zg * 0.93)) {        // tankinama, kol polių pakanka arba pasiektas mažiausias žingsnis 3D
      T.length = 0; tinkl.clear(); for (const [a, b] of segm) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / zg)); for (let i = 0; i <= k; i++) { const t = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]; if (!artimas(t)) { T.push(t); const kk = raktas(t[0], t[1]); (tinkl.get(kk) || tinkl.set(kk, []).get(kk)).push(t); } } }
      if (T.length >= reikia || zg <= 3 * Dp) break;
    }
    for (const t of T) E.dek({ rusis: 'polis', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', modelis: 'polis', dydis: [Dp, Dp, Lp], medz: 'gelzbetonis-C30', meta: { vaizdui: { apvalus: true } } }, [t[0], t[1], z0 - tP - hp - Lp]); pol = { D: Dp, L: Lp, R, skaicius: T.length, reikia, pakanka: T.length >= reikia }; }
  void D; void K; return { sistema: p.konstrukcija, sienos: { t: tS, N: Math.round(N), itempis: r3(sig), stipris: r3(fd), panaudojimas: panaud }, perdanga: { t: tP, tarpatramis: L, rusis: plokste }, pamatai: poliai ? { rusis: 'Gręžtiniai poliai su rostverku', ...pol } : { rusis: 'Juostiniai pamatai', plotis: bJ, gruntoStipris: sp }, vejas: { V: Math.round(vj.V), M: Math.round(vj.M) }, svorisMN: r3(Fs / 1000), slankumas: r3(H / Math.min(remai(tip.kont).w, remai(tip.kont).g)) };
}
function stogas(E, p, X, H, tP) {
  const { visi, K, D } = X, a = visi.at(-1);
  // stogo perdanga kiekvienam kontūrui, kurio neuždengia viršutinis aukštas
  E.plokste({ rusis: 'perdanga', aukstas: `a${a.nr}`, sluoksnis: 'konstrukcija', dydis: [remai(a.kont).w, remai(a.kont).g, tP], kontura: a.kont, skyles: [], storis: tP, medz: 'gelzbetonis-C30', ...(() => { const q = dazytosLubos(a.kont, [], tP); return { modelis: q.modelis, meta: { pav: 'Stogo perdanga', vaizdui: q.vaizdui } }; })() }, H - tP, 'stogas');
  // laiptuotas namas: žemesnių sekcijų stogai – danga, lifto viršus ir vėdinimo kaminėliai
  visi.slice(0, -1).forEach((z, i) => {
    const v = visi[i + 1], r = remai(z.kont), q = remai(v.kont); if (z.nr < 1 || r.w - q.w < 1) return; const x0 = r3(q.x1 + 0.3), x1 = r3(r.x1 - 0.35), uz = (c) => c[0] > q.x1;
    E.vienas({ rusis: 'zenklas', sluoksnis: 'aplinka', pos: [r3((x0 + x1) / 2), r3((r.y0 + r.y1) / 2), v.z], dydis: [r3(x1 - x0), r3(r.g - 0.7), 0.12], medz: p.stogas === 'zalias' ? 'zole' : 'bitumas', meta: { pav: 'Žemesnės sekcijos stogo danga' } });
    for (const l of z.R.liftai) if (uz(l.c)) E.dek({ rusis: 'iranga', sluoksnis: 'iranga', modelis: 'lifto-virsus', dydis: [2.2, 2.9, 1.2], medz: 'aliuminis-tamsus', meta: {} }, [l.c[0], l.c[1], v.z], l.kampas ?? 0);
    for (const b of z.R.butai) { const s = b.stovai[0]; if (s && uz(s)) E.dek({ rusis: 'ortakis', sluoksnis: 'iranga', dydis: [0.5, 0.5, 0.9], medz: 'plienas-cinkuotas', meta: { pav: 'Vėdinimo kaminėlis' } }, [s[0], s[1], v.z]); }
  });
  for (const q of a.R.liftai) if (p.stogas !== 'dvislaitis') E.dek({ rusis: 'iranga', sluoksnis: 'iranga', modelis: 'lifto-virsus', dydis: [2.2, 2.9, 1.2], medz: 'aliuminis-tamsus', meta: {} }, [q.c[0], q.c[1], H], q.kampas ?? 0);
  if (p.stogas !== 'dvislaitis') { for (const b of a.R.butai.slice(0, 14)) { const s = b.stovai[0]; if (s) E.dek({ rusis: 'ortakis', sluoksnis: 'iranga', dydis: [0.5, 0.5, 0.9], medz: 'plienas-cinkuotas', meta: { pav: 'Vėdinimo kaminėlis' } }, [s[0], s[1], H]); } return; }
  const k = K[0], L = k.L, v0 = k.tipas === 'gal' ? -GALERIJA : 0, u = 0.6, kr = r3(((D - v0) / 2 + u) * Math.tan(Math.PI / 6)), T = (x, y, z) => { const t = taskas(k.rem, [x, y]); return [t[0], t[1], r3(z)]; }, c = (v0 + D) / 2, zl = H + 0.35 - u * Math.tan(Math.PI / 6);
  for (const [y, zn] of [[v0 - u, 1], [D + u, -1]]) { void zn; E.vienas({ rusis: 'perdanga', sluoksnis: 'konstrukcija', plokstuma: [T(-u, y, zl), T(L + u, y, zl), T(L + u, c, zl + kr), T(-u, c, zl + kr)], storis: 0.3, medz: 'skarda-pilka', prie: E.visi().at(-1).id, meta: { pav: 'Stogo šlaitas' } }); }
  for (const x of [0.12, L - 0.12]) E.vienas({ rusis: 'siena', sluoksnis: 'konstrukcija', plokstuma: [T(x, v0 + 0.1, H), T(x, D - 0.1, H), T(x, c, H + kr - 0.35)], storis: 0.2, medz: 'medis-termo', prie: 'stogas', meta: { pav: 'Skydo siena' } });
}
void uzpildyk; void SRAUTAI; void centras;
export default { id: 'daugiabutis', pav: 'Daugiabutis', aprasymas: 'Nuo 3 iki 16 aukštų: sekcijinis, koridorinis, taškinis, galerinis namas arba kvartalas su kiemu', parametrai, sablonai, sukurk, tikrink };
