// Futuristiniai pastatai: sukti, siaurėjantys, lenkti ir žiedo tūriai, konsolės, oro tiltai, atriumai, stiklo kupolas.
import { FORMOS, plotas } from './formos.js';
import { Kaupas } from './kunai.js';
import { bokstas, dvyniai, juostinis, atriumas, konsoles, vartai, kupolas } from './pastatai.js';
import { baigtiBaldus, grindys, pamatai, zonuDangos } from './vidus.js';
import { vejas, ZYMA, PRIELAIDOS, PRADINIAI, nustatykKF } from './konstrukcija.js';
import { ziurejimoTaskai } from './ziurejimas.js';
import { liftuGrupes } from './liftai.js';
import { apimtys } from '../../statybininkas/apimtys.js';
import { konstrukcija } from '../../statybininkas/konstrukcija.js';
import { EILE, patikraSuJegomis, parink, pritaikykStrypus } from './strypai.js';
import { SABLONU_STRYPAI } from './strypai-sablonu.js';
import { SABLONAI } from './sablonai.js';

const TIPAI = { bokstas: 'Vientisas bokštas', dvyniai: 'Bokštai su oro tiltais', atriumas: 'Būstinė aplink atriumą', ziedas: 'Žiedas', lankas: 'Lankas', banga: 'Banga', konsoles: 'Konsolių sluoksniai', vartai: 'Vartai', kupolas: 'Stiklo kupolas' };
const yra = (...t) => (p) => t.includes(p.forma), boksto = yra('bokstas', 'dvyniai'), juostos = yra('ziedas', 'lankas', 'banga'), ploksti = yra('atriumas', 'konsoles', 'vartai');
const sk = (id, pav, grupe, min, max, zingsnis, numatyta, vienetas = '', rodyti) => ({ id, pav, grupe, rusis: 'skaicius', min, max, zingsnis, numatyta, vienetas, ...(rodyti ? { rodyti } : {}) });
const ri = (id, pav, grupe, pasirinkimai, numatyta, rodyti) => ({ id, pav, grupe, rusis: 'pasirinkimas', pasirinkimai, numatyta, ...(rodyti ? { rodyti } : {}) });
const ju = (id, pav, grupe, numatyta, rodyti) => ({ id, pav, grupe, rusis: 'jungiklis', numatyta, ...(rodyti ? { rodyti } : {}) });

export const PARAMETRAI = [
  ri('forma', 'Pastato forma', 'Tūris', Object.entries(TIPAI).map(([v, pav]) => ({ v, pav })), 'atriumas'),
  ri('planas', 'Plano forma', 'Tūris', FORMOS, 'keturkampis', boksto),
  sk('aukstai', 'Aukštai', 'Tūris', 3, 60, 1, 8), sk('aukstis', 'Aukšto aukštis', 'Tūris', 3.6, 5.4, 0.1, 4.2, 'm'), sk('aukstis1', 'Pirmo aukšto aukštis', 'Tūris', 4.5, 9, 0.5, 6, 'm'),
  sk('ilgis', 'Ilgis arba skersmuo', 'Tūris', 26, 180, 2, 84, 'm'), sk('plotis', 'Plotis arba gylis', 'Tūris', 14, 90, 1, 50, 'm', (p) => p.forma !== 'kupolas'),
  sk('sukimas', 'Pasukimas iki viršaus', 'Forma', 0, 180, 5, 0, '°', boksto), sk('smailejimas', 'Siaurėjimas į viršų', 'Forma', 0, 0.6, 0.05, 0, '', (p) => boksto(p) || juostos(p)), sk('liemuo', 'Liemuo', 'Forma', 0, 0.25, 0.05, 0, '', boksto),
  sk('lankas', 'Lanko kampas', 'Forma', 60, 300, 10, 170, '°', yra('lankas')), sk('banga', 'Bangos aukštis', 'Forma', 0, 30, 1, 14, 'm', yra('banga')), sk('bangavimas', 'Balkonų bangavimas', 'Forma', 0, 2, 0.1, 0.8, 'm', juostos),
  sk('konsole', 'Konsolių poslinkis', 'Forma', 0, 16, 1, 9, 'm', yra('konsoles')), sk('bokstai', 'Bokštų skaičius', 'Forma', 2, 3, 1, 2, '', yra('dvyniai')), sk('tarpas', 'Tarpas tarp bokštų', 'Forma', 12, 36, 1, 20, 'm', yra('dvyniai')), sk('tiltai', 'Oro tiltų eilės', 'Forma', 1, 4, 1, 2, '', yra('dvyniai')),
  sk('atriumas', 'Atriumo plotis', 'Forma', 0.1, 0.45, 0.05, 0.35, '', yra('atriumas')),
  ri('paskirtis', 'Pagrindinė paskirtis', 'Vidus', [{ v: 'biurai', pav: 'Biurai' }, { v: 'tyrimai', pav: 'Tyrimų centras' }, { v: 'viesbutis', pav: 'Viešbutis' }], 'biurai', (p) => p.forma !== 'kupolas'),
  ju('ekranai', 'Dideli ekranai', 'Vidus', true, yra('atriumas')), sk('zaluma', 'Žaluma', 'Vidus', 0, 2, 1, 1),
  ri('oda', 'Fasadas', 'Fasadas', [{ v: 'juostos', pav: 'Baltos juostos su šviesa' }, { v: 'stiklas', pav: 'Stiklo siena' }, { v: 'briaunos', pav: 'Baltos stačios briaunos' }, { v: 'vientisa', pav: 'Vientisas stiklas' }], 'juostos', (p) => p.forma !== 'kupolas'),
  ri('stiklas', 'Stiklas', 'Fasadas', [{ v: 'stiklas-neutralus', pav: 'Neutralus' }, { v: 'stiklas-melsvas', pav: 'Melsvas' }, { v: 'stiklas-zalsvas', pav: 'Žalsvas' }, { v: 'stiklas-pilkas', pav: 'Pilkas' }, { v: 'stiklas-bronza', pav: 'Bronzinis' }, { v: 'stiklas-veidrodinis', pav: 'Veidrodinis' }], 'stiklas-melsvas', (p) => p.forma !== 'kupolas'),
  ju('sviesos', 'Šviesos linijos', 'Fasadas', true), ri('sviesosSpalva', 'Šviesos spalva', 'Fasadas', [{ v: 'sviesa-balta', pav: 'Balta' }, { v: 'sviesa-silta', pav: 'Šilta' }, { v: 'sviesa-zydra', pav: 'Žydra' }], 'sviesa-balta', (p) => p.sviesos),
  ju('santvara', 'Santvarinė oda', 'Konstrukcija', false, (p) => boksto(p) || juostos(p)), ju('karuna', 'Stiklo karūna viršuje', 'Fasadas', true, boksto),
];

/** Neįmanomus derinius pakeičia artimiausiais galimais ir paaiškina kodėl. */
export function pritaikyk(q) {
  const p = {}; for (const a of PARAMETRAI) { const v = q?.[a.id]; p[a.id] = v === undefined || v === null || (a.rusis === 'skaicius' && !Number.isFinite(+v)) ? a.numatyta : a.rusis === 'skaicius' ? Math.min(a.max, Math.max(a.min, +v)) : a.rusis === 'pasirinkimas' ? (a.pasirinkimai.some((x) => x.v === v) ? v : a.numatyta) : !!v; }
  const T = []; const keisk = (id, v, kodel) => { v = Math.round(v * 100) / 100; if (Math.abs(p[id] - v) < 1e-9) return; T.push({ param: id, buvo: p[id], tapo: v, kodel }); p[id] = v; }, iki = (id, m, k) => { if (p[id] > m) keisk(id, m, k); }, nuo = (id, m, k) => { if (p[id] < m) keisk(id, m, k); };
  const F = p.forma, tup = (v, z) => Math.floor(v / z + 1e-9) * z;
  if (F === 'bokstas' || F === 'dvyniai') {
    nuo('plotis', 26, 'Mažesniame plane netelpa branduolys su liftais, dviem laiptinėmis ir patalpomis'); iki('plotis', 64, 'Per gilus planas: darbo vietos liktų be dienos šviesos'); iki('ilgis', Math.min(76, p.plotis * 1.8), 'Bokšto planas ne ilgesnis kaip 1,8 pločio, kad vėjas jo nesuktų'); nuo('ilgis', p.plotis, 'Ilgis negali būti mažesnis už plotį');
    if (p.planas === 'trikampis' || p.planas === 'trilapis') { nuo('plotis', p.planas === 'trilapis' ? 42 : 32, 'Trikampiame plane branduoliui reikia didesnio pločio'); nuo('ilgis', p.plotis, 'Ilgis negali būti mažesnis už plotį'); }
    const maks = Math.max(6, Math.floor(p.plotis * 0.92 * 7.5 / p.aukstis)); iki('aukstai', maks, 'Pastatas per lieknas: aukščio ir pločio santykis ribojamas iki 7,5'); iki('aukstai', p.forma === 'dvyniai' ? 42 : 46, 'Vienas branduolys neša iki 46 aukštų, dvyniuose – iki 42; aukštesniam reikia kelių branduolių');
    iki('sukimas', tup(p.aukstai * 3, 5), 'Vienam aukštui – ne daugiau kaip 3° pasukimo, kitaip kolonos per daug pasvirtų');
    // mažiausias plane telpantis apskritimas viršuje turi apimti branduolį, koridorių ir bent 3 m patalpų
    const k = { apvalus: 1, elipse: 1, keturkampis: 1, trikampis: 0.8, trilapis: 0.6 }[p.planas], mr = 11.2 / (p.plotis / 2 * k); iki('smailejimas', Math.max(0, tup(1 - mr, 0.05)), 'Viršuje turi tilpti branduolys ir patalpos'); iki('liemuo', Math.max(0, tup(1 - mr / (1 - p.smailejimas), 0.05)), 'Siauriausioje vietoje turi tilpti branduolys ir patalpos');
    if (F === 'dvyniai') { nuo('aukstai', 10, 'Oro tiltams reikia bent 10 aukštų'); iki('sukimas', 60, 'Oro tiltai atsiremia į fasadus, todėl bokštai sukami ne daugiau kaip 60°'); iki('tiltai', Math.max(1, Math.floor(p.aukstai * 0.7 / 6)), 'Tarp tiltų paliekama bent keturi aukštai'); if (p.planas === 'trilapis') { T.push({ param: 'planas', buvo: p.planas, tapo: 'trikampis', kodel: 'Įgaubtame fasade tiltui nėra kur atsiremti' }); p.planas = 'trikampis'; } }
    if (p.aukstai > 40 && !p.santvara) { T.push({ param: 'santvara', buvo: false, tapo: true, kodel: 'Nuo 40 aukštų vien branduolio vėjui nepakanka' }); p.santvara = true; }
  } else if (F === 'ziedas' || F === 'lankas' || F === 'banga') {
    nuo('plotis', 15, 'Koridorius ir patalpos iš abiejų pusių telpa nuo 15 m'); iki('plotis', 26, 'Gilesnis korpusas liktų be dienos šviesos viduryje'); iki('aukstai', 14, 'Ilgas lenktas korpusas numatytas iki 14 aukštų');
    nuo('ilgis', Math.ceil(F === 'ziedas' ? p.plotis * 3.4 : F === 'lankas' ? p.plotis * 3.2 : p.plotis * 4), F === 'ziedas' ? 'Žiedo kiemui reikia šviesos' : 'Trumpesnis korpusas nesilenktų'); if (F === 'ziedas') iki('ilgis', 165, 'Didesnio nei 165 m žiedo perdangų patikra per stambi, kad rezultatu būtų galima pasikliauti'); if (F === 'banga') iki('banga', Math.floor(p.ilgis * p.ilgis / (62 * (p.plotis / 2 + 3))), 'Per staigus posūkis: vidinė pusė susikirstų'); iki('smailejimas', p.plotis < 19 ? 0.1 : 0.25, 'Viršutiniuose aukštuose turi likti patalpų gylis');
    if (F === 'lankas') iki('lankas', p.ilgis < 90 ? 220 : 280, 'Lanko galai priartėtų vienas prie kito'); if (p.plotis < 19) iki('bangavimas', 1.2, 'Siauram korpusui – mažesnės bangos');
  } else if (F === 'atriumas') { nuo('ilgis', 72, 'Atriumui su dviem branduoliais reikia bent 72 m ilgio'); nuo('plotis', 40, 'Atriumui su galerijomis reikia bent 40 m pločio'); iki('plotis', p.ilgis, 'Plotis ne didesnis už ilgį'); iki('aukstai', Math.floor((26.5 - p.aukstis1) / p.aukstis + 1e-9) + 2, 'Atriumas leidžiamas, kol aukščiausio aukšto grindys ne aukščiau kaip 26,5 m'); } else if (F === 'konsoles') { nuo('ilgis', 48, 'Blokams su branduoliu reikia bent 48 m'); iki('ilgis', 96, 'Ilgesnius blokus reikėtų dalyti deformacine siūle'); nuo('plotis', 34, 'Blokams su branduoliu reikia bent 34 m pločio'); iki('plotis', Math.min(60, p.ilgis), 'Plotis ne didesnis už ilgį ir 60 m'); iki('aukstai', 12, 'Aukščiau 12 aukštų konsolių santvaros taptų storesnės už aukštą'); nuo('aukstai', 4, 'Konsolei reikia bent dviejų blokų'); iki('konsole', Math.floor(p.ilgis * 0.2), 'Konsolė ne ilgesnė už penktadalį bloko, kad jį laikytų priešinga pusė'); } else if (F === 'vartai') { nuo('ilgis', 84, 'Tarp bokštų turi likti anga'); iki('ilgis', 130, 'Viršutinė sija neperdengtų didesnio tarpo'); nuo('plotis', 32, 'Bokštui su branduoliu reikia bent 32 m pločio'); iki('plotis', 44, 'Per gilus planas'); nuo('aukstai', 9, 'Vartams reikia bent 9 aukštų'); iki('aukstai', 32, 'Didesnius vartus reikia skaičiuoti atskirai'); } else { iki('aukstai', 6, 'Po kupolu telpa iki 6 terasų'); nuo('ilgis', Math.ceil((p.aukstis1 + (p.aukstai - 1) * p.aukstis + 9) * 2 / 0.95), 'Terasos turi tilpti po kupolu'); nuo('ilgis', 48, 'Mažesniame kupole netelpa sodas'); iki('ilgis', 120, 'Didesnio tarpatramio tinkliniam kupolui reikia atskiro skaičiavimo'); const h = Math.floor((p.ilgis / 2 * 0.95 - 8 - p.aukstis1) / p.aukstis) + 1; if (p.aukstai > h) keisk('aukstai', Math.max(3, h), 'Terasos turi tilpti po kupolu'); }
  return { p, pataisyta: T };
}

// Tikras stogo plotas ten, kur jo negalima gauti iš vieno viršutinio aukšto: žiedas – be kiemo, keli bokštai – kiekvieno viršus
function stogoPlotas(K, p) {
  if (p.forma === 'ziedas') { const a = K.aukstai.at(-1); return { plotas: Math.round(plotas(a.kontura) - a.skyles.reduce((s, q) => s + plotas(q), 0)) }; }
  if (p.forma !== 'dvyniai') return {};
  const v = new Map(); for (const a of K.aukstai) v.set(a.id[0], a); return { plotas: Math.round([...v.values()].reduce((s, a) => s + plotas(a.kontura), 0)) };
}
/** Naujas sustiprinimas pagal konstrukcijų patikrą arba null, kai niekas neperkrauta. */
export function sustiprink(m, kf, K = konstrukcija(m, apimtys(m)), beSantvaru = false) {
  const n = { ...kf }, did = (k, u, riba) => { n[k] = Math.min(riba, Math.max(n[k], kf[k] * Math.max(1.05, u * 1.05))); };
  for (const e of K.elementai) { const u = e.isnaudojimas; if (!(u > 1) || (beSantvaru && e.rusis === 'santvara')) continue;
    if (e.rusis === 'kolona') did(/CHS168/.test(e.pav) ? 'stogelis' : /CHS|SHS|HE/.test(e.pav) ? 'plienas' : 'kolona', u, 6); else if (e.rusis === 'praspaudimas') { did('kolona', Math.min(1.5, u * u), 6); did('perdanga', Math.min(1.15, u), 1.8); }
    else if (e.rusis === 'perdanga') did('perdanga', u, 1.8); else if (e.rusis === 'siena' || e.rusis === 'stabilumas' || e.rusis === 'standumas') { did('siena', u, 3); n.vidSiena = Math.min(0.65, Math.max(n.vidSiena, kf.vidSiena * u * 1.03)); }
    else if (e.rusis === 'santvara') did('santvara', u, 5); else if (e.rusis === 'sija') did('sija', u, 3); else if (e.rusis === 'polis') did('polis', u, 2); else if (e.rusis === 'pamatas') { if (/plokšt/.test(e.pav)) n.plokste = Math.min(7, kf.plokste + Math.max(1.5, (u - 1) * 14)); else n.stogelis = 1.1; } }
  return Object.keys(n).some((k) => n[k] !== kf[k]) ? n : null;
}
const PARINKTA = new Map(); // parametrai → sustiprinimas: tas pats pastatas antrą kartą nebetikrinamas
// šablonų sustiprinimas žinomas iš anksto (kad atsidarytų greitai); ar jo pakanka, tikrina ateitis.test.js
const SABLONU_KF = { sluoksniai: { plienas: 1.23 } }, sablonuKF = () => { for (const s of SABLONAI) { const { p } = pritaikyk(s.param); PARINKTA.set(JSON.stringify(p), { kf: { ...PRADINIAI, ...SABLONU_KF[s.id] }, konsole: p.konsole, strypai: SABLONU_STRYPAI[s.id] ? [...SABLONU_STRYPAI[s.id]].map((x) => parseInt(x, 36)) : null }); } };
/** Pastatas parenkamas formulėmis, patikrinamas ta pačia konstrukcijų patikra, kurią mato naudotojas, ir silpnos dalys sustiprinamos (daugiausia keturis kartus). */
function sukurk(q) {
  let { p, pataisyta } = pritaikyk(q); const prad = JSON.stringify(p); let m;
  const suSantvaromis = p.forma === 'konsoles' || p.forma === 'vartai'; let strypai = null, silpnas = false, maziausia = 0; // aukšto santvarų strypams profiliai parenkami po vieną
  const bandyk = (P, kf, daugiausia) => { for (let i = 0; ; i++) { nustatykKF(kf); m = statyk({ ...P }, pataisyta); if (strypai) pritaikykStrypus(m, strypai); if (i >= daugiausia) { silpnas = daugiausia > 0 && silpna(m); return kf; }
    if (!suSantvaromis) { const n = sustiprink(m, kf); if (!n) return kf; kf = n; continue; }
    const q = patikraSuJegomis(m, apimtys(m)), s = q.E.length ? parink(q, strypai) : null, n = sustiprink(m, kf, q.K, true); if (s) strypai = s; if (n) kf = n;
    if (!s && !n) { silpnas = neislaiko(q.K); if (silpnas && strypai && maziausia < EILE.length - 1) { maziausia += maziausia ? 2 : 3; const kur = blogasAukstas(m, q); strypai = strypai.map((k, j) => (kur(q.E[j]) ? Math.max(k, Math.min(maziausia, EILE.length - 1)) : k)); continue; } return kf; } } }; // per plonas tinklas konsolę remtų tik iš vienos pusės – tada to aukšto santvara standinama visa
  try {
    if (!PARINKTA.size) sablonuKF(); const zin = PARINKTA.get(prad); if (zin) { if (zin.konsole !== p.konsole) pataisyta = mazink(pataisyta, p, zin.konsole); p = { ...p, konsole: zin.konsole }; strypai = zin.strypai || null; bandyk(p, zin.kf, 0); return m; }
    let kf = bandyk(p, p.aukstai > 40 ? { ...PRADINIAI, siena: 1.8, vidSiena: 0.65, polis: 1.12, plokste: 5 } : PRADINIAI, suSantvaromis ? 9 : 4);
    // konsolė, kurios neišlaiko nei storesnės santvaros, nei kolonos, trumpinama – pastatas negali kaboti
    if (p.forma === 'konsoles') { const visos = pataisyta, P = p; for (let k = P.konsole; silpnas && k > 0;) { k = Math.max(0, k - 3); p = { ...P, konsole: k }; pataisyta = mazink(visos, P, k); strypai = null; maziausia = 0; kf = bandyk(p, PRADINIAI, 7); } }
    if (PARINKTA.size > 200) { PARINKTA.clear(); sablonuKF(); } PARINKTA.set(prad, { kf, konsole: p.konsole, strypai }); return m;
  } finally { nustatykKF(); }
}
/** Aukšto, kuriame nutrūko apkrovos kelias, santvaros strypai (nežinomas – visi). */
const blogasAukstas = (m, { K, E }) => { const nr = new Set(K.ispejimai.filter((e) => e.kodas === 'apkrovos-kelias').map((e) => +(/aukštas (\d+)/.exec(e.tekstas) || [])[1])), z = m.aukstai.filter((a) => nr.has(a.nr)), tarp = (e) => { const v = (e.kelias[0][2] + e.kelias[1][2]) / 2; return z.some((a) => v > a.z - 0.8 && v < a.z + a.h + 0.2); }; return E.some(tarp) ? tarp : () => true; };
const neislaiko = (K) => K.elementai.some((e) => e.isnaudojimas > 1) || K.ispejimai.some((e) => e.kodas === 'apkrovos-kelias'), silpna = (m) => neislaiko(konstrukcija(m, apimtys(m)));
const mazink = (T, p, k) => [...T, { param: 'konsole', buvo: p.konsole, tapo: k, kodel: 'Ilgesnės konsolės perdavimo santvaros neišlaikytų' }];
function statyk(p, pataisyta) {
  const K = Object.assign(new Kaupas(), { zmoniu: p.aukstai > 24 ? 4 : p.aukstai > 9 ? 2 : 1 }), F = { bokstas, dvyniai, atriumas, konsoles, vartai, kupolas }[p.forma], r = F ? F(K, p) : juostinis(K, p, p.forma); baigtiBaldus(K); const vaizdoTaskai = ziurejimoTaskai(K, p, r); grindys(K); zonuDangos(K); pamatai(K, { apk: p.forma === 'dvyniai' ? 26 : 20.5 });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const a of K.aukstai) for (const [x, y] of a.kontura) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = 22, sx = [Math.floor(x0 - m), Math.ceil(x1 + m)], sy = [Math.floor(y0 - m), Math.ceil(y1 + m + 6)], f = (v, d = 0) => v.toLocaleString('lt-LT', { maximumFractionDigits: d }), ob = (r.visi || [r]).map((w) => vejas({ H: w.H, plotis: Math.max(12, w.plotis), branduolys: [w.brd.ca * 2, w.brd.cb * 2], t: w.t, R: w.R, santvara: w.so ? { A: w.so.A, n: w.so.kiek / Math.max(1, Math.ceil(p.aukstai / 3)) } : null }));
  const v = ob.sort((a, b) => b.poslinkis / b.riba - a.poslinkis / a.riba)[0]; K.aukstai.sort((a, b) => a.nr - b.nr || (a.id < b.id ? -1 : 1));
  const kd = r.kd || r.B?.kd, rod = [['Aukštis', `${f(r.H, 1)} m`], ['Liftai', `${f(K.branduoliai.reduce((s, b) => s + (b.liftai || 0), 0) || 2)}`], ['Laikanti sistema', p.santvara && r.so ? 'Branduolys ir santvarinė oda' : p.forma === 'kupolas' ? 'Tinklinis plieno kupolas' : p.forma === 'vartai' || p.forma === 'konsoles' ? 'Branduoliai ir aukšto santvaros' : 'Branduoliai ir kolonos']];
  if (r.atriumas) rod.push(['Atriumas', `${f(r.atriumas.ilgis)} × ${f(r.atriumas.plotis)} m, aukštis ${f(r.atriumas.aukstis)} m`]); if (r.tiltai) rod.push(['Oro tiltai', `${r.tiltai}`]); if (r.konsole) rod.push(['Didžiausia konsolė', `${f(r.konsole, 1)} m`]); if (r.tarpatramis) rod.push(['Tarpatramis tarp bokštų', `${f(r.tarpatramis, 1)} m`]); if (p.sukimas && (p.forma === 'bokstas' || p.forma === 'dvyniai')) rod.push(['Pasukimas', `${f(p.sukimas)}°, ${f(p.sukimas / p.aukstai, 1)}° aukštui`]);
  return { v: 1, tipas: 'ateitis', param: p, pav: TIPAI[p.forma], pataisyta, sklypas: { kontura: [[sx[0], sy[0]], [sx[1], sy[0]], [sx[1], sy[1]], [sx[0], sy[1]]], ivaziavimai: [] }, asys: { x: [], y: [] },
    aukstai: K.aukstai, branduoliai: K.branduoliai, zonos: K.zonos, elementai: K.elementai, fasadai: K.fasadai, stogas: { rusis: 'savas', nuolydis: 0, medz: p.zaluma ? 'zole' : 'plokstes-lauko', param: stogoPlotas(K, p) }, rodikliai: rod, vaizdoTaskai, vartotojo: {}, ...(p.forma === 'kupolas' ? {} : { skaiciavimai: { liftai: liftuGrupes(K, p) } }),
    konstrukcija: { vejas: v, kolona: kd ? { skersmuo: kd.D, betonas: kd.betonas, N: kd.N, isnaudojimas: kd.isnaudojimas } : null, perdanga: r.st || r.B?.st || null, branduolioSiena: r.t, santvara: r.sv || r.so || null, konsole: r.konsole || 0, tarpatramis: r.tarpatramis || 0, kupolas: r.kupolas || null, prielaidos: PRIELAIDOS, zyma: ZYMA } };
}

function tikrink(m) {
  const k = m.konstrukcija, o = [], R = (lygis, kodas, tekstas, taisyti) => o.push({ lygis, kodas, tekstas, vieta: null, ...(taisyti ? { taisyti } : {}) }), f = (v, d = 2) => v.toLocaleString('lt-LT', { maximumFractionDigits: d }), n = m.param.aukstai;
  R('info', 'neperziureta', ZYMA);
  if (k?.vejas && m.param.forma !== 'kupolas' && (n >= 25 || !k.vejas.tinka)) R(k.vejas.tinka ? 'info' : 'ispejimas', 'vejas', `Vėjas: viršus pasislinktų apie ${f(k.vejas.poslinkis * 100, 0)} cm, siektina riba ${f(k.vejas.riba * 100, 0)} cm. ${k.vejas.tinka ? 'Tinka.' : 'Reikia standesnio karkaso.'}`, k.vejas.tinka || m.param.santvara ? null : { param: { santvara: true } });
  if (k?.konsole > 9) R('ispejimas', 'konsole', `Konsolė ${f(k.konsole, 1)} m: būtinas atskiras įlinkio ir virpesių skaičiavimas`, { param: { konsole: Math.max(0, m.param.konsole - 3) } });
  if (k?.tarpatramis > 36) R('ispejimas', 'tarpatramis', `Viršutinė dalis perdengia ${f(k.tarpatramis, 1)} m: santvarą turi parinkti konstruktorius`);
  if (m.param.forma === 'dvyniai') R('info', 'tiltai', 'Oro tiltui bent viename gale reikia slankios atramos, nes bokštai vėjyje juda skirtingai');
  return o;
}
export default { id: 'ateitis', pav: 'Futuristinis pastatas', aprasymas: 'Sukti, siaurėjantys ir lenkti tūriai, konsolės, oro tiltai, stiklo atriumai', parametrai: PARAMETRAI, sablonai: SABLONAI, sukurk, tikrink, _parinkta: PARINKTA };
