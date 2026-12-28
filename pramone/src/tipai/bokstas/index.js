// Pastato tipas „Dangoraižis“: 10–80 aukštų. Gryna logika: tas pats param → tas pats modelis.
import { papuosk, suKamera } from '../daugiabutis/jaukumas.js';
import { konturas, branduolioCentras, FORMOS } from './forma.js';
import { isdestykBranduoli } from './branduolys.js';
import { papedesVieta, evakuacijosJuosta, aukstoPlanas, krastasY } from './planai.js';
import { znVietu, parinkLiftus, SRAUTAI, evakuacijosLaikas, laiptine } from '../../bendra/liftai-laiptai.js';
import { zmones } from './zmones.js';
import { hyp, plotas, remai, r3, riba, stacViduje, viduje, taskaiKonturu, spindulysStac, sankirta, ikiKonturo, perimetras, staciakampis } from './geom.js';
import { SISTEMOS, NAUDINGOS, perdanga, sija, kolona, stabilumas, parinkSistema, poliai, GRUNTAI, ZYMA } from './konstrukcija.js';
import { rinkejas, atkarpa, antKonturo, grynas, pertvaruDalys } from './sudetis.js';
import { BALKONAI, BALK_T, gylis, aukstoBalkonai } from './balkonai.js';
import { numeruokButus } from '../../bendra/butai.js';
import { tikrink } from './tikrink.js';
import sablonai from './sablonai.js';

const TECH = new Set(['vedinimo-kamera', 'siurbline', 'turniketai']);
const num = (id, pav, grupe, min, max, zingsnis, numatyta, vienetas = '', kt = {}) => ({ id, pav, grupe, rusis: 'skaicius', min, max, zingsnis, numatyta, vienetas, ...kt });
const pas = (id, pav, grupe, numatyta, pasirinkimai, kt = {}) => ({ id, pav, grupe, rusis: 'pasirinkimas', numatyta, pasirinkimai, ...kt });
const jun = (id, pav, grupe, numatyta, kt = {}) => ({ id, pav, grupe, rusis: 'jungiklis', numatyta, ...kt });

const FASADAI = [
  { v: 'stiklo-siena', pav: 'Stiklo siena su rėmu', medz: 'stiklas-melsvas' },
  { v: 'briaunos', pav: 'Stiklas su giliomis vertikaliomis briaunomis', sistema: 'stiklo-siena', medz: 'stiklas-neutralus', param: { briauna: 0.5, remas: 'aliuminis-bronza' } },
  { v: 'sviesios-briaunos', pav: 'Stiklas su šviesiomis vertikaliomis briaunomis', sistema: 'stiklo-siena', medz: 'stiklas-melsvas', param: { briauna: 0.45, remas: 'aliuminis-baltas' } },
  { v: 'vientisas-stiklas', pav: 'Vientisas stiklas be rėmo', medz: 'stiklas-pilkas' },
  { v: 'dviguba-oda', pav: 'Dviguba stiklo oda', medz: 'stiklas-neutralus' },
  { v: 'juostiniai-langai', pav: 'Juostiniai langai', medz: 'kompozitas-baltas' },
  { v: 'akmuo', pav: 'Akmuo su langais', medz: 'akmuo-sviesus' },
  { v: 'kompozito-kasetes', pav: 'Metalo kasetės', medz: 'kompozitas-sidabras' },
];
export const parametrai = [
  num('aukstai', 'Aukštai', 'Tūris', 10, 80, 1, 40),
  pas('forma', 'Plano forma', 'Tūris', 'staciakampis', FORMOS),
  num('plotis', 'Plotis', 'Tūris', 28, 84, 1, 45, 'm'), num('gylis', 'Gylis', 'Tūris', 24, 72, 1, 42, 'm'),
  num('pakopos', 'Pakopos', 'Tūris', 0, 4, 1, 0), num('pakoposGylis', 'Pakopos gylis', 'Tūris', 3, 8, 0.5, 3.5, 'm', { rodyti: (p) => p.pakopos > 0 }),
  pas('pakopuTipas', 'Pakopų kryptis', 'Tūris', 'simetriskos', [{ v: 'simetriskos', pav: 'Iš visų pusių' }, { v: 'vienpuses', pav: 'Pakaitomis iš vienos pusės' }], { rodyti: (p) => p.pakopos > 0 }),
  num('siaurejimas', 'Siaurėjimas į viršų', 'Tūris', 0, 30, 1, 0, '%'),
  num('podiumas', 'Papėdės (stilobato) aukštai', 'Tūris', 0, 5, 1, 2), num('podiumoIssikisimas', 'Papėdės išsikišimas', 'Tūris', 3, 20, 1, 8, 'm', { rodyti: (p) => p.podiumas > 0 }),
  pas('virsune', 'Viršūnė', 'Tūris', 'karuna', [{ v: 'parapetas', pav: 'Plokščias stogas su parapetu' }, { v: 'karuna', pav: 'Stiklinė karūna' }, { v: 'pakopine', pav: 'Pakopinė karūna' }, { v: 'smaile', pav: 'Smailė' }, { v: 'sraigtasparniai', pav: 'Sraigtasparnių aikštelė' }, { v: 'sodas', pav: 'Stogo sodas' }]),
  pas('paskirtis', 'Paskirtis', 'Vidus', 'biurai', [{ v: 'biurai', pav: 'Biurai' }, { v: 'viesbutis', pav: 'Viešbutis' }, { v: 'butai', pav: 'Butai' }, { v: 'misrus', pav: 'Biurai, viešbutis ir butai' }]),
  num('aukstoH', 'Tipinio aukšto aukštis', 'Vidus', 3.2, 4.5, 0.1, 3.9, 'm'), num('vestibiulioH', 'Vestibiulio aukštis', 'Vidus', 4.5, 10, 0.5, 7, 'm'),
  jun('apzvalga', 'Apžvalgos aukštas su restoranu', 'Vidus', true), num('pozeminiai', 'Požeminiai lygiai', 'Vidus', 0, 3, 1, 2),
  pas('medziaga', 'Laikančioji konstrukcija', 'Konstrukcija', 'gelzbetonis', [{ v: 'gelzbetonis', pav: 'Gelžbetonis' }, { v: 'plienas', pav: 'Plieninis karkasas, gelžbetoninis branduolys' }]),
  pas('sistema', 'Standumo sistema', 'Konstrukcija', 'auto', SISTEMOS), num('zingsnis', 'Kolonų žingsnis', 'Konstrukcija', 3, 12, 0.5, 9, 'm'),
  pas('balkonai', 'Butų balkonai', 'Fasadas', 'nera', BALKONAI, { rodyti: (p) => p.paskirtis === 'butai' || p.paskirtis === 'misrus' }),
  num('siaure', 'Šiaurė pasukta nuo plano viršaus', 'Aplinka', 0, 345, 15, 0, '°'),
  pas('gruntas', 'Gruntas', 'Konstrukcija', 'vidutinis', Object.entries(GRUNTAI).map(([v, g]) => ({ v, pav: g.pav }))),
  num('vejas', 'Skaičiuotinis vėjo greitis', 'Konstrukcija', 20, 36, 1, 24, 'm/s', { statybininkui: true }), pas('vietove', 'Vietovės tipas', 'Konstrukcija', 'III', [{ v: 'I', pav: 'I – atvira, ežero krantas' }, { v: 'II', pav: 'II – laukai' }, { v: 'III', pav: 'III – priemiestis, miškas' }, { v: 'IV', pav: 'IV – tankus miestas' }], { statybininkui: true }),
  pas('fasadas', 'Fasadas', 'Fasadas', 'stiklo-siena', FASADAI.map(({ v, pav }) => ({ v, pav }))),
];
const P0 = Object.fromEntries(parametrai.map((p) => [p.id, p.numatyta]));
const PAV = { vestibiulis: 'Vestibiulis', prekyba: 'Prekyba ir konferencijos', biurai: 'Biurai', viesbutis: 'Viešbutis', butai: 'Butai', techninis: 'Techninis aukštas', apzvalga: 'Apžvalgos aukštas ir restoranas', parkingas: 'Požeminė saugykla' };
const GYV = new Set(['viesbutis', 'butai']);

function sutvarkyk(param) {
  const p = { ...P0, ...param }, pat = []; delete p._gilinti;
  for (const d of parametrai) {
    const v = p[d.id];
    if (d.rusis === 'skaicius') { const n = Number.isFinite(+v) && v !== null && v !== '' ? riba(d.zingsnis >= 1 ? Math.round(+v) : +v, d.min, d.max) : d.numatyta; if (n !== v) { pat.push({ param: d.id, buvo: v, tapo: n, kodel: d.id === 'pozeminiai' && +v > d.max ? 'Žemiausių požeminių grindų altitudė negali būti žemiau −9 m (Gaisrinės saugos pagrindiniai reikalavimai, 3 priedo 2 p.)' : 'Reikšmė už leistinų ribų' }); p[d.id] = n; } }
    else if (d.rusis === 'pasirinkimas' && !d.pasirinkimai.some((q) => q.v === v)) { pat.push({ param: d.id, buvo: v, tapo: d.numatyta, kodel: 'Tokio pasirinkimo nėra' }); p[d.id] = d.numatyta; }
    else if (d.rusis === 'jungiklis') p[d.id] = !!v;
  }
  return { p, pat };
}

/** Antžeminių aukštų sąrašas: { nr, paskirtis, h, pakopa, blokas }. */
function aukstuSarasas(p) {
  const n = p.aukstai, A = [], pod = Math.min(p.podiumas, Math.max(0, Math.floor(n / 4)));
  // pakopų ribos (nuo kurio aukšto prasideda), toliau – techniniai aukštai
  const dal = { 1: [0.6], 2: [0.45, 0.74], 3: [0.38, 0.62, 0.82], 4: [0.32, 0.53, 0.71, 0.86] }[p.pakopos] || [], rib = dal.map((d) => Math.max(pod + 4, Math.round(n * d)));
  const tech = new Set([n]);
  const vid = p.paskirtis === 'misrus' ? [Math.round(n * 0.5), Math.round(n * 0.72)] : [];
  for (const r of vid) tech.add(r);
  if (n >= 24) for (const r of rib) if (![...tech].some((t) => Math.abs(t - (r - 1)) < 6)) tech.add(r - 1);
  let s = [1, ...tech].sort((a, b) => a - b);
  for (let i = 0; i < s.length - 1; i++) { const d = s[i + 1] - s[i]; if (d > 25) { const k = Math.ceil(d / 24); for (let j = 1; j < k; j++) tech.add(Math.round(s[i] + (d * j) / k)); } }
  const apz = p.apzvalga ? n - 1 : 0, hG = Math.min(p.aukstoH, 3.6);
  for (let nr = 1; nr <= n; nr++) {
    let pk = p.paskirtis === 'misrus' ? (nr <= vid[0] ? 'biurai' : nr <= vid[1] ? 'viesbutis' : 'butai') : p.paskirtis;
    if (nr === 1) pk = 'vestibiulis'; else if (nr === apz) pk = 'apzvalga'; else if (tech.has(nr)) pk = 'techninis'; else if (nr <= pod) pk = 'prekyba';
    const h = nr === 1 ? p.vestibiulioH : pk === 'techninis' ? 5 : pk === 'apzvalga' ? 6 : pk === 'prekyba' ? 5 : GYV.has(pk) ? hG : p.aukstoH;
    A.push({ nr, paskirtis: pk, h: r3(h), pakopa: rib.filter((r) => nr >= r).length, podiumas: nr <= pod });
  }
  let z = 0; for (const a of A) { a.z = r3(z); z += a.h; }
  return { A, rib, pod, tech: [...tech].sort((a, b) => a - b) };
}
/** Pakopos ribos (stačiakampis x0..y1) – simetriškai arba pakaitomis iš vienos pusės. */
function pakoposRibos(p, t) {
  const r = { x0: -p.plotis / 2, x1: p.plotis / 2, y0: -p.gylis / 2, y1: p.gylis / 2 }, g = p.pakoposGylis;
  if (p.pakopuTipas === 'simetriskos') { r.x0 += g * t; r.x1 -= g * t; r.y0 += g * t; r.y1 -= g * t; return r; }
  for (let i = 0; i < t; i++) { if (i % 4 === 0) r.x1 -= g; else if (i % 4 === 1) r.x0 += g; else if (i % 4 === 2) r.y1 -= g; else r.y0 += g; }
  return r;
}

function planuok(p) {
  const S = aukstuSarasas(p), n = p.aukstai, nb = n - S.pod;
  // siaurėja blokais: vieno bloko poslinkis krašte ≤ 0,6 m, kad kolona remtųsi į koloną
  const reikia = Math.max(2, Math.ceil(((p.siaurejimas / 100) * hyp(p.plotis, p.gylis) * 0.5) / 0.6) + 1), blokas = Math.max(1, Math.floor(nb / reikia)), blokai = Math.ceil(nb / blokas);
  const mast = (nr) => (p.siaurejimas ? r3(1 - (p.siaurejimas / 100) * (Math.floor(Math.max(0, nr - 1 - S.pod) / blokas) / Math.max(1, blokai - 1))) : 1);
  const kont = new Map(), K = (a) => {
    const s = mast(a.nr), k = `${a.podiumas ? 'P' : a.pakopa}|${s}`; if (kont.has(k)) return { k, ...kont.get(k) };
    const r = pakoposRibos(p, a.pakopa); let q;
    if (a.podiumas) { const e = p.podiumoIssikisimas; q = konturas(p.forma === 'staciakampis' || p.forma === 'sesiakampis' ? 'staciakampis' : p.forma, p.plotis + 2 * e, p.gylis + 2 * e); }
    else q = konturas(p.forma, r.x1 - r.x0, r.y1 - r.y0).map(([x, y]) => [r3((x + (r.x0 + r.x1) / 2) * s), r3((y + (r.y0 + r.y1) / 2) * s)]);
    const o = { q, s, plotas: plotas(q) }; kont.set(k, o); return { k, ...o };
  };
  for (const a of S.A) { const k = K(a); a.kont = k.q; a.raktas = k.k; a.s = k.s; a.bruto = k.plotas; }
  return { ...S, blokas };
}
/** Žmonės 1 m laiptų pločio (virš 6 m nuo žemės) pagal aukšto tūrį – PAGD Nr. 1-14, 85 p., 6 lentelė. */
const zmMetrui = (a) => (a.bruto * a.h <= 5000 ? 115 : a.bruto * a.h <= 10000 ? 155 : 165);
/** Branduolio laiptinės: bokšto aukštams – vienos, papėdės prekybos aukštams padeda dar papėdės laiptinės (`papedesVieta`: dvi, vienos eilės branduolyje – viena). */
function laiptinesPagalMetrus(A, br = null) {
  // apžvalgos aukšte pietinė juosta – restoranas (2 m² žmogui), kita dalis – 5 m² žmogui
  const zm = (a) => { if (!br || a.paskirtis !== 'apzvalga') return a.zmonesEv; const v = a.bruto - br.w * br.g, rest = Math.min(v, br.w * Math.max(0, remai(a.kont).y1 - br.y1)); return rest / 2 + (v - rest) / 5; };
  const m = Math.max(0.1, ...A.filter((a) => !a.podiumas).map((a) => zm(a) / zmMetrui(a))), k = br && br.eiles === 1 ? 1 : 2;
  const mp = br ? Math.max(0, ...A.filter((a) => a.podiumas && a.paskirtis === 'prekyba').map((a) => (a.bruto - (br.w + 5.2) * (br.g + 5.2)) / 5 / zmMetrui(a))) : 0;   // prekybos plotas – be branduolio ir žiedinio koridoriaus, 5 m² žmogui
  const pl = (n) => Math.max(1.2, Math.ceil(Math.max(m / n, mp / (n + k)) * 20 - 1e-6) / 20); let n = 2; while (n < 4 && pl(n) > 1.6) n++; const w = pl(n);
  return { skaicius: n, plotis: Math.min(w, 1.8), pakanka: w <= 1.8 };
}
function branduolysPagal(p, S) {
  // žmonės aukšte: tinkamas plotas ~78 % (biurai), ~70 % (kiti)
  for (const a of S.A) { const T = SRAUTAI[a.paskirtis]; a.zmones = T ? Math.round((a.bruto * (a.paskirtis === 'biurai' ? 0.72 : 0.66)) / T.m2Zm) : a.paskirtis === 'techninis' ? 0 : a.paskirtis === 'apzvalga' ? Math.round(a.bruto * 0.6 / 4) : 0; a.zmonesEv = a.paskirtis === 'vestibiulis' ? Math.round(a.bruto / 10) : a.paskirtis === 'prekyba' ? Math.round((a.bruto * 0.6) / 5) : a.zmones; }
  const ruozai = []; for (const a of S.A) { if (!SRAUTAI[a.paskirtis]) continue; const r = ruozai.at(-1); if (r && r.paskirtis === a.paskirtis) r.aukstai.push(a); else ruozai.push({ paskirtis: a.paskirtis, aukstai: [a] }); }
  const L = parinkLiftus(ruozai);
  const H = S.A.at(-1).z, tip = S.A.find((a) => SRAUTAI[a.paskirtis]);
  const eile = (eiles, lp) => isdestykBranduoli({ grupes: L.grupes, laiptines: lp.skaicius, laiptuPlotis: lp.plotis, h: Math.max(...S.A.filter((a) => SRAUTAI[a.paskirtis]).map((a) => a.h)), zmonesAukste: tip.zmones || 20, eiles, gilinti: p._gilinti || 0, gaisriniu: H > 90 ? 2 : 1, centras: branduolioCentras(p.forma, p.gylis) });
  const eilems = (eiles) => { const b0 = eile(eiles, laiptinesPagalMetrus(S.A)), lp = laiptinesPagalMetrus(S.A, b0), b = eile(eiles, lp); b.lp = lp; return b; };
  return { L, eilems };
}
function telpa(p, S, br) {
  const gyv = S.A.some((a) => GYV.has(a.paskirtis)), minL = gyv ? 7.6 : 5.6, kamp = gyv ? 3.4 : 1.6;
  const tik = new Map(); for (const a of S.A) if (!tik.has(a.raktas)) tik.set(a.raktas, a.kont);
  for (const q of tik.values()) if (!(stacViduje(q, br.x0 - kamp, br.y0 - kamp, br.x1 + kamp, br.y1 + kamp) && stacViduje(q, br.x0 - minL, br.y0 + 1, br.x1 + minL, br.y1 - 1) && stacViduje(q, br.x0 + 1, br.y0 - minL, br.x1 - 1, br.y1 + minL))) return false;
  return true;
}

function sukurk(param = {}) {
  const { p, pat } = sutvarkyk(param), pataisyta = pat;
  const keisk = (id, v, kodel) => { const e = pataisyta.find((q) => q.param === id && q.kodel === kodel); if (e) e.tapo = v; else pataisyta.push({ param: id, buvo: p[id], tapo: v, kodel }); p[id] = v; };
  if (p.pakopos && p.pakopuTipas === 'vienpuses' && !['staciakampis', 'nupjauti'].includes(p.forma)) keisk('pakopuTipas', 'simetriskos', 'Vienpusės pakopos galimos tik stačiakampio plano bokštui');
  if (p.pakopos && p.aukstai < 14) keisk('pakopos', 0, 'Žemesniam nei 14 aukštų bokštui pakopos per trumpos');
  if (p.aukstai < 14 && p.podiumas > 2) keisk('podiumas', 2, 'Papėdė negali būti aukštesnė nei ketvirtadalis bokšto');
  if (GYV.has(p.paskirtis) && p.aukstoH > 3.6) keisk('aukstoH', 3.6, 'Gyvenamiesiems aukštams pakanka 3,6 m');
  if (p.siaurejimas) { const nb = p.aukstai - Math.min(p.podiumas, Math.floor(p.aukstai / 4)), mx = Math.floor(((nb - 1) * 0.6 * 100) / (hyp(p.plotis, p.gylis) * 0.5)); if (p.siaurejimas > mx) keisk('siaurejimas', mx, 'Aukštas nuo aukšto atsitrauktų daugiau nei 0,6 m – kolonos nebesiremtų viena į kitą'); }
  for (let i = 0; i < 40; i++) {                                  // per lieknas bokštas: platinamas iki H/B ≤ 9
    const H = aukstuSarasas(p).A.reduce((q, a) => q + a.h, 0), at = p.pakopos ? p.pakoposGylis * p.pakopos : 0, B = Math.min(p.plotis, p.gylis) - at;
    if (H / B <= 9) break; keisk(p.plotis <= p.gylis ? 'plotis' : 'gylis', Math.min(p.plotis <= p.gylis ? 84 : 72, Math.min(p.plotis, p.gylis) + 1), 'Tokio aukščio bokštui pagrindas per siauras (aukščio ir pločio santykis > 9)');
  }
  let S, br, X;
  for (let i = 0; i < 80; i++) {
    S = planuok(p); X = branduolysPagal(p, S);
    const du = X.eilems(2), vienas = X.eilems(1);
    if (telpa(p, S, du)) { br = du; break; } if (telpa(p, S, vienas)) { br = vienas; break; }
    const kodel = 'Viršutiniuose aukštuose netilptų branduolys su liftais ir naudingas plotas aplink jį';
    if (p.pakopos && p.pakoposGylis > 3) keisk('pakoposGylis', Math.max(3, p.pakoposGylis - 1), kodel);
    else if (p.siaurejimas > 0) keisk('siaurejimas', Math.max(0, p.siaurejimas - 5), kodel);
    else if (p.pakopos > 1) keisk('pakopos', p.pakopos - 1, kodel);
    else {
      const per = 'Branduoliui ir naudingam plotui aplink jį reikia platesnio pastato'; const R = remai(S.A.at(-1).kont), kurisX = R.w - du.w <= R.g - du.g;
      if ((kurisX && p.plotis < 84) || p.gylis >= 72) { if (p.plotis >= 84 && p.gylis >= 72) { if (p.pakopos) keisk('pakopos', 0, kodel); else keisk('aukstai', Math.max(10, p.aukstai - 5), 'Tokiam aukščiui didžiausiame plane netelpa liftai'); } else keisk('plotis', Math.min(84, p.plotis + 2), per); } else keisk('gylis', Math.min(72, p.gylis + 2), per);
    }
  }
  if (!br) br = X.eilems(1);
  for (let i = 0; i < 20 && !br.lp.pakanka && S.pod > 1 && p.podiumoIssikisimas > 3; i++) {   // per didelė papėdė: žmonių daugiau, nei išleidžia laiptinės
    keisk('podiumoIssikisimas', Math.max(3, p.podiumoIssikisimas - 2), 'Tokio ploto papėdės žmonėms neužtektų evakuacinių laiptų pločio'); S = planuok(p); X = branduolysPagal(p, S); const d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1);
  }
  // silpna standumo sistema keičiama stipresne; jei neužtenka ir stipriausios – mažinamas aukštis
  for (let i = 0; i < 12; i++) {
    const v = surink({ ...p }, S, X, br, [...pataisyta], true); if (v.pakanka || v.poslinkis <= v.riba * 1.02) break;
    const kita = { branduolys: 'autrigeriai', autrigeriai: 'vamzdis', vamzdis: 'diagrid' }[v.sistema], kodel = 'Vėjo poslinkis viršytų H/500';
    if (kita) keisk('sistema', kita, kodel); else if (p.aukstai > 20) keisk('aukstai', Math.max(20, p.aukstai - 6), kodel); else break;
    if (!kita) { S = planuok(p); X = branduolysPagal(p, S); const d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1); }
  }
  // bendras stabilumas labai aukštiems: pirmiausia gilesnis branduolys (jo standumas auga gylio kubu), tik kai jis nebetelpa – mažiau aukštų
  for (let i = 0; i < 26 && p.aukstai > 20; i++) {
    const v = surink({ ...p }, S, X, br, [...pataisyta], true); if (v.stabilu) break;
    p._gilinti = (p._gilinti || 0) + 0.75; let X2 = branduolysPagal(p, S), d = X2.eilems(2); if (p._gilinti <= 6 && br.eiles === 2 && telpa(p, S, d)) { X = X2; br = d; continue; }
    p._gilinti -= 0.75; keisk('aukstai', Math.max(20, p.aukstai - 2), 'Branduolys būtų per lankstus: bendram stabilumui reikia FV,Ed / FV,B ≤ 0,33'); S = planuok(p); X = branduolysPagal(p, S); d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1);
  }
  let mod = surink(p, S, X, br, pataisyta);
  // galutinis modelis neturi likti su netelpančiais poliais ar be vietų žmonėms su negalia – keičiamas parametras ir parašoma kodėl
  for (let i = 0; i < 10; i++) {
    const { poliai: pol, vietosSuNegalia: zn, parkavimas } = mod.skaiciavimai;
    if (!pol.pakanka && p.aukstai > 20) {
      keisk('aukstai', Math.max(20, Math.min(p.aukstai - 2, Math.round(p.aukstai * Math.max(0.88, pol.skaicius / pol.reikia)))), 'Tokiame grunte po pastatu netelpa reikiami poliai');
      S = planuok(p); X = branduolysPagal(p, S); const d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1);
    } else if (S.pod > 1 && S.A[1].paskirtis === 'prekyba' && !mod.skaiciavimai.papedesLaiptines) {
      const kodel = 'Papėdės parduotuvių žmonėms reikia atskirų laiptinių su išėjimu į lauką, o siauroje papėdėje jos netelpa';
      if (p.podiumoIssikisimas < 12) keisk('podiumoIssikisimas', Math.min(12, p.podiumoIssikisimas + 2), kodel); else keisk('podiumas', 1, kodel);
      S = planuok(p); X = branduolysPagal(p, S); const d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1);
    } else if (p.pozeminiai && zn < znVietu(parkavimas)) { if (p.zingsnis < 8 && mod.skaiciavimai.vejas.sistema !== 'vamzdis') keisk('zingsnis', Math.min(8, p.zingsnis + 1), 'Požeminėje saugykloje tarp kolonų netilpo automobiliai ir vietos žmonėms su negalia'); else keisk('pozeminiai', 0, 'Tarp tankių kolonų po pastatu netelpa saugykla su vietomis žmonėms su negalia'); S = planuok(p); X = branduolysPagal(p, S); const d = X.eilems(2); br = telpa(p, S, d) ? d : X.eilems(1); } else break;
    mod = surink(p, S, X, br, pataisyta);
  }
  return mod;
}

function surink(p, S, X, br, pataisyta, tikVejas = false) {
  const n = p.aukstai, sistema = parinkSistema(p, n), plien = p.medziaga === 'plienas', H = r3(S.A.at(-1).z + S.A.at(-1).h);
  const zing = sistema === 'vamzdis' ? Math.min(p.zingsnis, 4.5) : p.zingsnis;
  if (zing !== p.zingsnis) pataisyta.push({ param: 'zingsnis', buvo: p.zingsnis, tapo: zing, kodel: 'Vamzdžio sistemai kolonos turi stovėti ne rečiau kaip kas 4,5 m' }), (p.zingsnis = zing);
  const bazK = S.A.find((a) => !a.podiumas).kont, bR = remai(bazK);
  const tarp = Math.max(br.x0 - bR.x0, bR.x1 - br.x1, br.y0 - bR.y0, bR.y1 - br.y1), ribaT = plien ? 15.5 : 11.5, vid = tarp > ribaT;
  const Lpl = vid ? tarp / 2 : tarp, pl = perdanga(p.medziaga, Math.max(Lpl, zing - 0.4)), sj = plien ? sija(Lpl, 3, 1.35 * (pl.vid * 25 + 2.3) + 1.5 * 3.5) : null;

  // ---------- kolonų stovai: { x, y (be mastelio), rusis, iki (aukšto nr) } ----------
  const stovai = [], yraArti = (x, y, d) => stovai.some((s) => hyp(s.x - x, s.y - y) < d);
  const maxPak = Math.max(...S.A.map((a) => a.pakopa));
  for (let t = maxPak; t >= 0; t--) {
    const aa = S.A.filter((a) => a.pakopa === t && !a.podiumas); if (!aa.length) continue;
    const r = pakoposRibos(p, t), kk = konturas(p.forma, r.x1 - r.x0 - 1.3, r.y1 - r.y0 - 1.3).map(([x, y]) => [x + (r.x0 + r.x1) / 2, y + (r.y0 + r.y1) / 2]);
    for (const s of taskaiKonturu(kk, zing)) { if (yraArti(s.p[0], s.p[1], Math.min(2.4, zing * 0.6))) { const e = stovai.find((q) => hyp(q.x - s.p[0], q.y - s.p[1]) < Math.min(2.4, zing * 0.6)); e.fasade = Math.min(e.fasade, t); continue; } stovai.push({ x: r3(s.p[0]), y: r3(s.p[1]), rusis: s.kampinis ? 'kampine' : 'krasto', pakopa: t, fasade: t, iki: aa.at(-1).nr, zingsnis: s.zingsnis }); }
  }
  const brS = { x0: br.x0, y0: br.y0, x1: br.x1, y1: br.y1 };
  if (vid) for (const s of stovai.filter((q) => q.pakopa === 0)) {
    const c = spindulysStac(brS, [s.x, s.y]), d = hyp(s.x - c[0], s.y - c[1]); if (d < ribaT * 0.8) continue;
    const x = r3(c[0] + (s.x - c[0]) * 0.5), y = r3(c[1] + (s.y - c[1]) * 0.5); if (yraArti(x, y, Math.max(3.6, zing * 0.62))) continue;
    let iki = 0; for (const a of S.A) { if (a.podiumas || (viduje(a.kont, x * a.s, y * a.s) && ikiKonturo(a.kont, x * a.s, y * a.s) > 2.8)) iki = a.nr; else break; }
    if (iki > 3) stovai.push({ x, y, rusis: 'vidine', pakopa: 0, fasade: 9, iki, zingsnis: s.zingsnis });
  }
  // papėdės kolonos už bokšto ribų
  const pod = S.pod; if (pod) { const kp = S.A[0].kont, r = remai(kp); for (const s of taskaiKonturu(kp.map(([x, y]) => [x * (1 - 1.3 / r.w), y * (1 - 1.3 / r.g)]), Math.max(8, p.zingsnis))) { if (!yraArti(s.p[0], s.p[1], 2.6)) stovai.push({ x: r3(s.p[0]), y: r3(s.p[1]), rusis: 'papedes', pakopa: -1, fasade: -1, iki: pod, zingsnis: s.zingsnis }); }
    // plačioje papėdėje (> 13 m už bokšto) – dar viena kolonų eilė per vidurį, kitaip sijos būtų iki 20 m
    if (p.podiumoIssikisimas > 13) for (const s of taskaiKonturu(kp.map(([x, y]) => [x * (1 - p.podiumoIssikisimas / r.w), y * (1 - p.podiumoIssikisimas / r.g)]), Math.max(8, p.zingsnis))) if (!yraArti(s.p[0], s.p[1], 4)) stovai.push({ x: r3(s.p[0]), y: r3(s.p[1]), rusis: 'papedes', vidurine: true, pakopa: -1, fasade: -1, iki: pod, zingsnis: s.zingsnis }); }

  // ---------- požeminiai lygiai ----------
  const pozem = pozeminiai(p, br, stovai, S);
  const visi = [...pozem.A, ...S.A], tPl = (i) => (i > 0 && visi[i] && visi[i].nr <= 1 ? Math.max(plien ? 0.4 : [...parama].some(([k, v]) => k.endsWith('|p') && v > 400) ? 0.5 : 0.45, pl.t) : !plien && pod && visi[i] && visi[i].nr <= pod + 1 ? Math.max(0.3, pl.t) : !plien && visi[i]?.paskirtis === 'techninis' ? r3(pl.t + 0.05) : pl.t);   // virš automobilių saugyklos – storesnė plokštė: didesnis tarpatramis be sijų, praspaudimas
  // ---------- apkrovos ----------
  const gk = pl.vid * 25 + (plien ? 0.45 : 0) + 1.5 + 0.8, fas = 1.0;
  S.A.forEach((a, i) => { const b = S.A[i - 1]; a.balk = p.balkonai !== 'nera' && b && !b.podiumas && b.raktas === a.raktas && (a.paskirtis === 'butai' || (a.paskirtis === 'techninis' && b.paskirtis === 'butai')); });
  const balkG = (gylis(p.balkonai, 0)([0, 1]) + gylis(p.balkonai, 0)([1, 0])) / 2;   // vidutinis balkonų gylis
  let svoris = 0; const aps = new Map(); // stovo grupė → kaupiama jėga
  for (const a of S.A) { a.g = gk; a.qk = NAUDINGOS[a.paskirtis] || 3; svoris += (a.balk ? perimetras(a.kont) * balkG * (BALK_T * 25 + 1.2) : 0) + a.bruto * (gk + 0.3 * a.qk) + perimetras(a.kont) * a.h * fas + (br.w * 2 + br.g * 2 + br.moduliai.length * br.eilG) * 0.4 * a.h * 25 * 0.8; }
  const blokas = Math.max(3, Math.ceil(n / 6)), parama = paramosPlotai([S.A[0], S.A.find((q) => !q.podiumas), pozem.A[0]], stovai, br);
  for (const s of stovai) {
    s.gr = `${s.pakopa}${s.rusis}`; if (aps.has(s.gr)) continue; const m = {}; let N = 0;
    for (let i = visi.length - 1; i >= 0; i--) { const a = visi[i]; if (a.nr > s.iki) continue; const L = s.rusis === 'papedes' ? p.podiumoIssikisimas : Math.min(...[tarp, 16]), tr0 = s.zingsnis * (s.rusis === 'vidine' ? L / 2 : (vid ? L / 4 : L / 2) + 0.65) * (s.rusis === 'kampine' ? 1.15 : 1), tr = Math.max(tr0 * 0.8, parama.get(a.nr < 1 ? `${s.gr}|p` : s.gr) || 0); const k = Math.max(0.6, 1 - 0.012 * (s.iki - a.nr)); N += tr * (1.35 * gk + 1.5 * (NAUDINGOS[a.paskirtis] || 3) * k) + s.zingsnis * a.h * fas * 1.35 + 0.05 * tr * 10 + (a.balk && s.rusis !== 'vidine' ? s.zingsnis * 2.4 * (1.35 * BALK_T * 25 + 1.5 * 4 * 0.7) : 0); m[a.nr] = N; }
    aps.set(s.gr, m);
  }
  const E = rinkejas('b'), skerspj = [];
  const blokoKol = (s, nr) => { const b = nr < 1 ? 0 : Math.floor((nr - 1) / blokas), a0 = nr < 1 ? pozem.A[0]?.nr ?? 1 : b * blokas + 1; return { b, N: aps.get(s.gr)[a0] ?? aps.get(s.gr)[1] }; };
  const kMap = new Map();
  for (const s of stovai) for (const a of visi) {
    if (a.nr > s.iki) continue; const { b, N } = blokoKol(s, a.nr), kk = `${s.gr}|${b}|${a.nr < 1 ? 'p' : ''}`; let q = kMap.get(kk);
    if (!q) { q = kolona(N, p.medziaga, n, Math.max(...visi.filter((v) => v.nr <= s.iki && (v.nr < 1) === (a.nr < 1) && (a.nr < 1 || Math.floor((v.nr - 1) / blokas) === b)).map((v) => v.h - pl.t))); if (a.nr < 1 && !q.profilis && q.a < 0.55) q = { ...q, a: 0.55, panaud: r3((q.panaud * q.a * q.a) / 0.3025) }; kMap.set(kk, q); skerspj.push({ dalis: { kampine: 'Kampinė kolona', krasto: 'Krašto kolona', vidine: 'Vidinė kolona', papedes: 'Papėdės kolona' }[s.rusis], aukstai: a.nr < 1 ? 'požemis' : `${b * blokas + 1}–${Math.min(n, (b + 1) * blokas)}`, pakopa: s.pakopa, N: Math.round(N), skerspjuvis: q.profilis || `${Math.round(q.a * 1000)}×${Math.round(q.a * 1000)}`, medz: q.medz, panaudojimas: q.panaud }); }
    s.A = s.A || q.A; (s.da ||= {})[a.nr] = q.a; const ms = a.nr < 1 || a.podiumas ? 1 : a.s;
    E.dek({ rusis: 'kolona', sluoksnis: 'konstrukcija', dydis: [q.a, q.a, r3(a.h - tPl(visi.indexOf(a) + 1))], medz: q.medz, meta: { profilis: q.profilis, vaidmuo: s.rusis } }, [s.x * ms, s.y * ms, a.z], 0, kk);
  }

  // ---------- vėjas ir branduolys ----------
  const svAk = S.A.map((a) => { const r = remai(a.kont); return { nr: a.nr, z: a.z, h: a.h, Bx: r.w, By: r.g }; });
  const cf = { staciakampis: 1.35, nupjauti: 1.15, superelipse: 1.0, elipse: 0.75, lesis: 0.95, sesiakampis: 1.15, trikampis: 1.2 }[p.forma];
  const st = stabilumas({ aukstai: svAk, br, krastoKolonos: stovai.filter((s) => s.rusis === 'krasto' || s.rusis === 'kampine'), medziaga: p.medziaga, sistema, vb: p.vejas, vietove: p.vietove, cf, svoris });

  if (tikVejas) return st;

  // ---------- planai, patalpos, pertvaros, durys ----------
  const zonos = [], aukstai = [], planai = new Map(), Mb = pertvaruVieta(E); let butai = 0, numeriai = 0; const butuSar = [];
  const stSachta = (nr) => new Set(X.L.grupes.filter((g) => nr <= g.iki + 1).map((g) => g.id)), stStoja = (a) => new Set(X.L.grupes.filter((g) => a.nr <= 1 || g.aukstai.includes(a.nr) || (g === X.L.grupes.at(-1) && (a.paskirtis === 'apzvalga' || a.paskirtis === 'techninis') && a.nr > g.nuo)).map((g) => g.id));
  const skylesK = [];
  const tBr = (nr) => { const f = nr <= n * 0.34 ? 0 : nr <= n * 0.67 ? 0.5 : 1; return r3(Math.round((st.t + (st.tVirs - st.t) * f) * 20) / 20); };
  const tVid = (a) => (a.nr < 1 && n > 60 ? 0.45 : a.h > 5 || (a.nr === 1 && n > 34) ? (n > 50 ? 0.45 : 0.35) : a.h > 4.2 ? (n > 50 ? 0.35 : 0.25) : n > 50 && a.nr <= n * 0.3 ? 0.35 : n > 50 && a.nr <= n * 0.5 ? 0.3 : n > 50 && a.nr <= n * 0.78 ? 0.25 : n > 34 && a.nr <= n * 0.25 ? 0.25 : 0.2);   // vidinės branduolio sienos: aukštame vestibiulyje – dėl klupumo, žemai – dėl apkrovos
  const ketv = (k, t) => (i, a, b) => (Math.abs(a[0] - b[0]) < 1e-3 && (Math.abs(a[0] - br.x0) < 1e-3 || Math.abs(a[0] - br.x1) < 1e-3) && Math.min(a[1], b[1]) > br.y0 - 1e-3 && Math.max(a[1], b[1]) < br.y1 + 1e-3) || (Math.abs(a[1] - b[1]) < 1e-3 && (Math.abs(a[1] - br.y0) < 1e-3 || Math.abs(a[1] - br.y1) < 1e-3) && Math.min(a[0], b[0]) > br.x0 - 1e-3 && Math.max(a[0], b[0]) < br.x1 + 1e-3) ? t / 2 + 0.01 : antKonturo(k, a, b) ? 0.3 : 0.075;
  const kol1 = stovai.map((q) => [q.x, q.y, q.da[1]]), evJuosta = evakuacijosJuosta(br, kol1), papede = papedesVieta(S.A[0].kont, br, S.A, kol1, br.lp.plotis, laiptine);
  // baldams bokšto kolonos storis – didžiausias (žemiausio bokšto aukšto): baldai vienodi visuose aukštuose, telpa visur ir skaičiuojami vieną kartą
  const pirmasB = visi.find((a) => a.nr > 0 && !a.podiumas)?.nr || 1, storis = (q) => q.da[pirmasB] || q.da[Math.min(q.iki, pirmasB)] || 1;
  for (const a of visi) {
    const stoja = stStoja(a), sachta = stSachta(a.nr), t = tBr(a.nr), rk = `${a.raktas}|${a.paskirtis}|${[...stoja].join()}|${[...sachta].join()}`;
    let pn = planai.get(rk);
    if (!pn) {
      const kbut = p.paskirtis === 'butai' ? 10 : 9.4; const kolonos = stovai.filter((q) => a.nr <= q.iki).map((q) => { const m = a.nr < 1 || a.podiumas ? 1 : a.s; return [q.x * m, q.y * m, a.nr < 1 || a.podiumas ? q.da[a.nr] : storis(q)]; }); pn = aukstoPlanas(a.kont, br, a.paskirtis, { stoja, sachta }, { butoPlotis: kbut, papede, evJuosta, kolonos }); pn.kolonos = kolonos;
      pn.bruozai = pn.patalpos.map((q) => ({ ...q, grynas: q.iskirpk ? q.iskirpk(grynas(q.bazinis, ketv(a.kont, st.t))) : grynas(q.k, ketv(a.kont, st.t)) }));
      if (a.paskirtis === 'parkingas') pozem.evak.forEach((v, i) => {                 // laiptinės tiesiai į lauką
        const id = `ev${i + 1}`, k = staciakampis(v.r.x0, v.r.y0, v.r.x1, v.r.y1), z = pn.patalpos.filter((q) => q.paskirtis === 'parkingas').sort((x, y) => ikiKonturo(x.k, ...v.durys) - ikiKonturo(y.k, ...v.durys))[0], h = v.u[0] * 0.5, g = v.u[1] * 0.5;
        pn.patalpos.push({ id, paskirtis: 'laiptine', pav: `Laiptinė į lauką ${i + 1}`, k, lauke: true }); pn.bruozai.push({ id, paskirtis: 'laiptine', pav: `Laiptinė į lauką ${i + 1}`, k, grynas: grynas(k, 0.13) });
        pn.durys.push({ a: [r3(v.durys[0] - h), r3(v.durys[1] - g)], b: [r3(v.durys[0] + h), r3(v.durys[1] + g)], h: 2.1, is: z.id, i: id }); pn.laiptai.push({ nr: 10 + i, c: v.c, kampas: v.kampas, zona: id, plotis: 1.2 });
      });
      if (GYV.has(a.paskirtis)) papuosk(pn.bruozai, pn.iranga, { uzimtaSiena: (p) => ikiKonturo(a.kont, ...p) < 0.9 || pn.durys.some((d) => hyp((d.a[0] + d.b[0]) / 2 - p[0], (d.a[1] + d.b[1]) / 2 - p[1]) < 0.8) });
      planai.set(rk, pn);
    }
    aukstai.push({ id: `a${a.nr}`, nr: a.nr, z: a.z, h: a.h, paskirtis: a.paskirtis, pav: a.pav || `${a.nr} aukštas`, aprasas: PAV[a.paskirtis], kontura: a.paskirtis === 'parkingas' ? pozem.kontV : a.kont, skyles: [], pasukta: 0, tipas: rk });
    for (const q of pn.bruozai) zonos.push(suKamera({ id: `a${a.nr}-${q.id}`, aukstas: `a${a.nr}`, paskirtis: q.paskirtis, pav: q.pav, kontura: q.grynas, ...(q.slapia ? { slapia: true } : {}), ...(q.butas ? { butas: `a${a.nr}-${q.butas}` } : {}) }, q, pn.iranga, pn.kolonos));
    a.plan = pn; a.t = t;
    if (a.paskirtis === 'butai') { butai += pn.butai.length; for (const b of pn.butai) butuSar.push({ id: `a${a.nr}-${b.id}`, aukstas: `a${a.nr}`, kambariai: b.n, plotas: b.plotas, pav: b.pav, puse: b.puse, kampinis: b.kamp, krastai: b.krastai, stovai: b.stovai }); }
    if (a.paskirtis === 'viesbutis') numeriai += pn.patalpos.filter((q) => q.paskirtis === 'viesbucio-kambarys').length;
  }
  const rysiai = {}; // aukštas → [[is,i]] pasiekiamumui
  for (const a of visi) rysiai[`a${a.nr}`] = [...a.plan.durys, ...(a.nr === -1 ? pozem.evak.map((v, i) => ({ is: `ev${i + 1}`, i: 'LAUKAS' })) : [])].map((d) => [d.is === 'LAUKAS' ? 'LAUKAS' : `a${a.nr}-${d.is}`, d.i === 'LAUKAS' ? 'LAUKAS' : `a${a.nr}-${d.i}`]);
  for (const a of S.A) if (a.balk) { const b = aukstoBalkonai(E, a, p.balkonai); zonos.push(...b.zonos); rysiai[`a${a.nr}`].push(...b.rys); }

  // ---------- elementai aukštais ----------
  const anga = (c) => [c[0] - 1.31, c[1] - 1.31]; void anga;
  visi.forEach((a, ix) => {                                       // hs – sienos aukštis; į 5 cm storesnę techninio aukšto plokštę siena įleidžiama
    const kitas = visi[ix + 1], pn = a.plan, dt = tPl(ix + 1) - pl.t, hs = r3(a.h - (dt < 0.06 ? pl.t : tPl(ix + 1))), z = a.z, tp = tPl(ix), tv = tVid(a);
    // perdanga (viršus = grindys); pirmo požeminio lygio – pamatų plokštė
    const sk = ix === 0 ? [] : [...pn.patalpos.filter((q) => (q.paskirtis === 'laiptine' && !q.lauke && !(q.papede && a.nr === 1)) || q.paskirtis === 'liftu-sachta').flatMap((q) => sachtosAngos(grynas(q.k, 0.13)))];
    aukstai[ix].skyles = sk;
    const zem = ix > 0 && visi[ix - 1].kont !== a.kont && plotas(visi[ix - 1].kont) > a.bruto ? visi[ix - 1] : a;
    if (ix > 0) E.plokste({ rusis: 'perdanga', sluoksnis: 'konstrukcija', dydis: [remai(zem.kont).w, remai(zem.kont).g, tp], kontura: zem.kont, skyles: sk, storis: tp, medz: lubos(plien && a.nr > 1 ? 'kompozitas-C30' : 'gelzbetonis-C40', visi[ix - 1]?.nr > 0 && visi[ix - 1].paskirtis !== 'techninis'), meta: { rusis: pl.rusis } }, r3(z - tp), `${zem.raktas}|${sk.length}|${a.tipasSk || ''}${sk.map((q) => q[0].join()).join(';')}`);
    // branduolio sienos
    const isor = [[[br.x0, br.y0], [br.x1, br.y0]], [[br.x1, br.y0], [br.x1, br.y1]], [[br.x1, br.y1], [br.x0, br.y1]], [[br.x0, br.y1], [br.x0, br.y0]]];
    const vidP = pn.patalpos.filter((q) => { const r = remai(q.k); return r.x0 >= br.x0 - 1e-3 && r.x1 <= br.x1 + 1e-3 && r.y0 >= br.y0 - 1e-3 && r.y1 <= br.y1 + 1e-3; });
    const papK = pn.patalpos.filter((q) => q.papede).map((q) => q.k);   // papėdės laiptinių sienos – mūras visu kontūru
    const kitiP = pn.patalpos.filter((q) => !vidP.includes(q)), rib4 = staciakampis(br.x0, br.y0, br.x1, br.y1);
    if (!pn.sd) {
      pn.sd = {}; }
    const kS = `${hs}|${tv}`; if (!pn.sd[kS]) pn.sd[kS] = {
      isor: pertvaruDalys([rib4], pn.durys, hs, () => false, 0), ...branduolioSienos(br, vidP, pn.durys, hs, rib4, tv, r3(a.h - pl.t)),
      pert: a.paskirtis === 'techninis' || a.paskirtis === 'parkingas' ? [] : pertvaruDalys(kitiP.filter((q) => !atvira(q) && !q.papede).map((q) => q.k), pn.durys, hs, (u, v) => antKonturo(rib4, u, v) || antKonturo(a.kont, u, v) || papK.some((k) => antKonturo(k, u, v)), 0.12),
      pap: papK.flatMap((k) => pertvaruDalys([k], pn.durys, hs, () => false, 0.2)) };
    void isor; const sd = pn.sd[kS];
    Mb.dek(sd.isor.map((d) => ({ ...d, storis: a.t })), z, 'siena', a.nr > 0 && a.paskirtis !== 'techninis' ? 'gelzbetonis-C50-dazytas' : 'gelzbetonis-C50', 'konstrukcija', `a${a.nr}`);
    Mb.dek(sd.vid, z, 'siena', a.nr > 0 && a.paskirtis !== 'techninis' ? 'gelzbetonis-C40-dazytas' : 'gelzbetonis-C40', 'konstrukcija', `a${a.nr}`);
    Mb.dek(sd.brp, z, 'pertvara', 'silikatas-dazytas', 'vidus', `a${a.nr}`);
    if (sd.pap.length) Mb.dek(sd.pap, z, 'pertvara', 'silikatas-dazytas', 'vidus', `a${a.nr}`);
    Mb.dek(sd.pert, z, 'pertvara', a.paskirtis === 'biurai' || a.paskirtis === 'prekyba' ? 'stiklas-pertvara' : 'gipso-pertvara', 'vidus', `a${a.nr}`);
    // durys
    for (const d of pn.durys) if (!d.atvira) { const g = atkarpa(d.a, d.b, 0.1, d.h - 0.02, z); if (g.dydis[0] > 3.2 && !d.lauko) continue; const pr = /^(laiptine|gaisrinis)/.test(d.i); if (g.dydis[0] >= 0.8 && !d.lauko) g.dydis[0] = r3(Math.round(g.dydis[0] * 10 + 1e-6) / 10); /* durys – vienodais 10 cm žingsnio dydžiais */ E.dek({ rusis: 'durys', sluoksnis: 'vidus', modelis: d.lauko ? 'durys-lauko' : pr ? 'durys-priesgaisrines' : 'durys', dydis: g.dydis, medz: pr ? 'plienas-dazytas' : d.lauko ? 'stiklas-skaidrus' : 'mediena', meta: { priesgaisrines: pr || undefined } }, g.pos, g.kampas); }
    // laiptai ir liftai
    if (kitas) for (const q of pn.laiptai) if (!(q.papede && a.nr >= S.pod)) { const l = laiptine(a.h, { plotis: q.plotis || br.laiptine.plotis }); E.dek({ rusis: 'laiptai', sluoksnis: 'konstrukcija', modelis: 'laiptine', dydis: [l.dydis[0], l.dydis[1], r3(a.h)], medz: 'gelzbetonis-C30', meta: { vaizdui: { marsai: l.marsai, marse: l.marse, plotis: l.plotis, aikstele: l.aikstele }, pakopa: r3(l.pakopa), gylis: l.gylis, pakopu: l.pakopu } }, [q.c[0], q.papede ? r3(q.c[1] + q.poslinkis * (l.dydis[1] / 2 + 0.12)) : q.c[1], z], q.kampas); }
    for (const q of pn.liftai) if (q.gaisrinis || q.stoja) { const sd2 = (q.gaisrinis ? 2.6 : q.g.kabina.sachta[1]) / 2, w = q.gaisrinis ? 1.3 : q.g.kabina.durys, f = (q.kampas * Math.PI) / 180, c = [q.c[0] + Math.sin(f) * (sd2 + 0.1 + tv / 2), q.c[1] - Math.cos(f) * (sd2 + 0.1 + tv / 2)]; E.dek({ rusis: 'liftas', sluoksnis: 'vidus', modelis: 'lifto-durys', dydis: [r3(w + 0.3), 0.12, 2.35], medz: 'plienas-nerudijantis', meta: { gaisrinis: q.gaisrinis || undefined } }, [c[0], c[1], z], q.kampas); }
    E.dekRinkini(pn.rinkinys ||= pn.iranga.filter((e) => e.vmedz).map((e) => ({ el: { rusis: e.rusis || 'baldas', sluoksnis: 'vidus', modelis: e.modelis, dydis: e.dydis, medz: e.vmedz, meta: e.vmeta?.vaizdui ? { vaizdui: e.vmeta.vaizdui } : {} }, c: e.c, dz: e.dz, kampas: e.kampas })), z);
    for (const e of pn.iranga) if (!e.vmedz) E.dek({ rusis: e.rusis || (TECH.has(e.modelis) ? 'iranga' : null) || (['unitazas', 'praustuvas', 'vonia', 'dusas'].includes(e.modelis) ? 'iranga' : 'baldas'), sluoksnis: TECH.has(e.modelis) ? 'iranga' : 'vidus', modelis: e.modelis, dydis: e.dydis, medz: e.medz || e.modelis === 'darbo-vietos-4' ? 'mediena-sviesi' : ['unitazas', 'praustuvas', 'vonia', 'dusas'].includes(e.modelis) ? 'keramika-balta' : 'audinys-pilkas', meta: {}, ...(e.nuoLubu || e.z ? { kabo: true } : {}) }, [e.c[0], e.c[1], e.nuoLubu ? r3(z + hs - e.nuoLubu) : r3(z + (e.z || 0))], e.kampas);
  });
  Mb.baik();
  // liftų kabinos: po vieną kiekvienai šachtai, skirtinguose aukštuose
  const L1 = S.A[0].plan.liftai; L1.forEach((q, i) => { const g = q.g, a = q.gaisrinis ? S.A[0] : S.A.find((x) => x.nr === g.aukstai[(i * 5) % g.aukstai.length]), d = q.gaisrinis ? [1.4, 2.4, 2.5] : [g.kabina.sachta[0] - 0.5, g.kabina.sachta[1] - 0.45, 2.6]; E.dek({ rusis: 'liftas', sluoksnis: 'iranga', modelis: 'lifto-kabina', dydis: d.map(r3), medz: 'plienas-nerudijantis', prie: 'branduolys', meta: { kg: q.gaisrinis ? 1600 : g.kabina.kg } }, [q.c[0], q.c[1], a.z], q.kampas); });

  // ---------- sijos (plienui) ir krašto rygeliai ----------
  krastoSijos(E, S.A, visi, stovai, { p, pl, sistema, plien, zing, sj, br, Lpl, n });
  if (sistema === 'autrigeriai' || sistema === 'vamzdis') autrigeriai(E, S, stovai, br, pl);
  if (sistema === 'diagrid') istrizai(E, S, p, pl);

  // ---------- pamatai ----------
  const zP = visi[0].z, tR = r3(riba(0.8 + n * 0.045, 1.2, 3.6)), rRk = (e) => ({ x0: r3(bR.x0 - e), y0: r3(bR.y0 - e), x1: r3(bR.x1 + e), y1: r3(bR.y1 + e) });
  // tikrasis svoris – iš jau sudėtų konstrukcijų tūrio (storos apatinės kolonos ir branduolio sienos aukštam bokštui sveria daugiau nei perdangos), kN
  let Gk = 0, Qk = 0; for (const e of E.visi()) { if (e.sluoksnis !== 'konstrukcija' || !e.kartoti || !['kolona', 'siena', 'perdanga', 'sija'].includes(e.rusis)) continue; const pli = /plienas/.test(e.medz), V = e.kontura ? (plotas(e.kontura) - (e.skyles || []).reduce((q, h) => q + plotas(h), 0)) * e.storis : e.dydis ? e.dydis[0] * e.dydis[1] * (e.kelias ? Math.hypot(...[0, 1, 2].map((i) => e.kelias[1][i] - e.kelias[0][i])) : e.dydis[2]) : 0; Gk += V * e.kartoti.length * (pli ? 6 : /beton|kompozit/.test(e.medz) ? 25 : 0); }
  for (const a of S.A) { Gk += a.bruto * 2.3 + perimetras(a.kont) * a.h * fas; Qk += a.bruto * a.qk; } for (const a of pozem.A) { Gk += plotas(a.kont) * 1; Qk += plotas(a.kont) * 2.5; }
  const platiPam = (q) => { const t = remai(visi[0].kont); return t.w > q.x1 - q.x0 + 0.5 || t.g > q.y1 - q.y0 + 0.5; };   // šalia rostverko lieka papėdės plokštė – ji perima ~30 % apkrovos
  const NEd = 1.35 * Gk + 1.3 * 0.75 * Qk;
  let rR, pol; for (const e of n > 60 ? [14, 17, 20, 24, 28, 32] : [1, 3, 5, 8, 11, 14]) { rR = rRk(e); pol = poliai(svoris + (rR.x1 - rR.x0) * (rR.y1 - rR.y0) * tR * 25, rR, p.gruntas, Math.max(st.vejas.Mx, st.vejas.My), NEd * (platiPam(rR) ? 0.7 : 1)); if (pol.pakanka && (0.3 * NEd) / 1.3 / ((rR.x1 - rR.x0) * (rR.y1 - rR.y0)) + tR * 25 < ((rR.x1 - rR.x0) * (rR.y1 - rR.y0) > plotas(visi[0].kont) * 0.55 ? 288 : 242)) break; }   // 30 % apkrovos perima plokštė: slėgis į gruntą < 300 kPa plačiai plokštei, < 250 kPa pavieniam pamatui
  E.vienas({ rusis: 'pamatas', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', pos: [r3((rR.x0 + rR.x1) / 2), r3((rR.y0 + rR.y1) / 2), r3(zP - tR)], dydis: [r3(rR.x1 - rR.x0), r3(rR.y1 - rR.y0), tR], medz: 'gelzbetonis-C35', meta: { pav: 'Rostverko plokštė' } });
  const pk = visi[0].kont, pr = remai(pk); if (platiPam(rR)) E.plokste({ rusis: 'pamatas', aukstas: `a${visi[0].nr}`, sluoksnis: 'konstrukcija', dydis: [pr.w, pr.g, 0.6], kontura: pk, skyles: [staciakampis(rR.x0, rR.y0, rR.x1, rR.y1)].filter((q) => stacViduje(pk, ...[rR.x0, rR.y0, rR.x1, rR.y1])), storis: 0.6, medz: 'gelzbetonis-C35', meta: { pav: 'Papėdės pamatų plokštė' } }, zP - 0.6, 'pam');
  for (const t of pol.taskai) E.dek({ rusis: 'polis', sluoksnis: 'konstrukcija', dydis: [pol.D, pol.D, pol.L], medz: 'gelzbetonis-C35', meta: { vaizdui: { apvalus: true } }, modelis: 'polis' }, [t[0], t[1], zP - tR - pol.L]);
  for (const a of pozem.A) { const k = a.kont; for (let i = 0; i < k.length; i++) {
    const u = k[i], v = k[(i + 1) % k.length], f = Math.atan2(v[1] - u[1], v[0] - u[0]), il = hyp(v[0] - u[0], v[1] - u[1]), W = (s) => [u[0] + Math.cos(f) * s, u[1] + Math.sin(f) * s];
    const an = pozem.evak.filter((e) => ikiKonturo([u, v], ...e.durys) < 0.02).map((e) => hyp(e.durys[0] - u[0], e.durys[1] - u[1])).sort((x, y) => x - y), R = []; let s0 = 0; for (const c of an) { R.push([s0, c - 0.55, 0, a.h], [c - 0.55, c + 0.55, 2.15, a.h]); s0 = c + 0.55; } R.push([s0, il, 0, a.h]);
    for (const [x, y, z0, z1] of R) { if (y - x < 0.05) continue; const g = atkarpa(W(x), W(y), 0.4, r3(z1 - z0), a.z); E.dek({ rusis: 'siena', sluoksnis: 'konstrukcija', dydis: [g.dydis[0], 0.4, r3(z1 - z0)], medz: 'gelzbetonis-C35', meta: { pav: 'Atraminė rūsio siena' } }, [g.pos[0] + Math.sin(f) * 0.2, g.pos[1] - Math.cos(f) * 0.2, r3(a.z + z0)], g.kampas); }
  } }
  pozem.dek(E);

  // ---------- fasadai, viršūnė, sklypas ----------
  const fasadai = fasaduRuozai(S.A, p), stogas = virsune(E, p, S, br, H, pl);
  const sk = sklypas(E, p, S, pozem);

  const naud = zonos.filter((z) => ['biuras', 'pasitarimu', 'viesbucio-kambarys', 'prekyba', 'kavine', 'restoranas', 'apzvalga'].includes(z.paskirtis) || (z.butas && !z.lauke)).reduce((s, z) => s + plotas(z.kontura), 0);
  const bendr = S.A.reduce((s, a) => s + a.bruto, 0), zm = S.A.reduce((s, a) => s + a.zmonesEv, 0);
  const sm = (v) => Math.round(v).toLocaleString('lt-LT'), liftu = X.L.viso, rodikliai = [['Liftai', `${liftu} keleiviniai (${X.L.grupes.length} zon.) + ${br.moduliai.find((m) => m.rusis === 'gaisrinis')?.liftu || 1} gaisr.`], ['Laiptinės', `${br.lp.skaicius}, maršas ${String(br.lp.plotis).replace('.', ',')} m`], ...(butai ? [['Butai', String(butai)]] : []), ...(numeriai ? [['Viešbučio numeriai', String(numeriai)]] : []), ['Žmonių pastate iki', sm(zm)], ['Konstrukcija', SISTEMOS.find((q) => q.v === sistema).pav], ['Vėjo poslinkis viršuje', `${Math.round(st.poslinkis * 100)} cm (H/${st.santykis})`], ['Poliai', `${pol.skaicius} vnt. Ø${String(pol.D).replace('.', ',')} m, ${pol.L} m`], ...(pozem.vietu ? [['Vietos po žeme', String(pozem.vietu)]] : [])];
  const pav = sablonai.find((s) => Object.entries(s.param).every(([k, v]) => p[k] === v))?.pav || `Dangoraižis, ${n} aukštų`;
  return {
    v: 1, tipas: 'bokstas', param: Object.fromEntries(Object.entries(p).filter(([k]) => k !== '_gilinti')), pav, sklypas: sk,
    asys: { x: asys(stovai, 'x'), y: asys(stovai, 'y') },
    aukstai, zonos, elementai: E.visi(), fasadai, stogas, vartotojo: {},
    branduoliai: [{ id: 'branduolys', kontura: staciakampis(br.x0, br.y0, br.x1, br.y1), nuo: visi[0].nr, iki: n, liftai: X.L.viso + (br.moduliai.find((m) => m.rusis === 'gaisrinis')?.liftu || 1), laiptines: br.lp.skaicius, laiptuPlotis: br.lp.plotis, gaisriniai: br.moduliai.find((m) => m.rusis === 'gaisrinis')?.liftu || 1, eiles: br.eiles }],
    rysiai, butai: numeruokButus(butuSar, zonos, { pagalAuksta: true }), rodikliai,
    skaiciavimai: {
      zyma: ZYMA, H, bendrasPlotas: r3(bendr), naudingasPlotas: r3(naud), efektyvumas: r3(naud / bendr), zmones: zm, butai, numeriai, darboVietos: S.A.reduce((s, a) => s + (a.paskirtis === 'biurai' ? a.plan.iranga.filter((e) => e.modelis === 'v-kede-biuro').length : 0), 0),
      liftai: X.L.grupes.map(({ aukstai: _a, ...g }) => ({ ...g, kabina: g.kabina.kg, zmoniu: g.kabina.zm })), laiptines: { ...br.lp, ...br.laiptine }, papedesLaiptines: papede ? papede.puses.length : 0, evakuacijaMin: evakuacijosLaikas({ zmones: zm, laiptines: br.lp.skaicius, plotis: br.lp.plotis, aukstis: H }),
      konstrukcija: { medziaga: p.medziaga, sistema, perdanga: { ...pl, tarpatramis: r3(Lpl) }, sija: sj, kolonos: skerspj, branduolys: { t: st.t, tVirs: st.tVirs, itempiai: r3(st.sig) }, NEd: Math.round(NEd), svorisMN: r3(svoris / 1000), apkrovos: { nuolatine: r3(gk), laikina: NAUDINGOS } }, vejas: st, poliai: { D: pol.D, L: pol.L, skaicius: pol.skaicius, reikia: pol.reikia, R: pol.R, plokste: tR, pakanka: pol.pakanka, gruntas: GRUNTAI[p.gruntas].pav }, techniniai: S.tech, parkavimas: pozem.vietu, vietosSuNegalia: pozem.zn, saugyklosLaiptines: pozem.evak?.length || 0,
    },
    ...(pataisyta.length ? { pataisyta } : {}),
  };
}
const atvira = (q) => q.id.startsWith('sal') && !q.id.includes('-p');
/** Ašys: pirmiausia plačiausios pakopos kolonos, paskui siauresnių – ten, kur lieka tarpas (pakopos gali trauktis tik iš vienos pusės). */
const asys = (st, k) => { const o = [], K = st.filter((s) => s.pakopa >= 0 && s.rusis !== 'vidine'); for (const t of [...new Set(K.map((s) => s.pakopa))].sort((a, b) => a - b)) for (const v of K.filter((s) => s.pakopa === t).map((s) => s[k]).sort((a, b) => a - b)) if (o.every((q) => Math.abs(q - v) > 2.9)) o.push(v); return o.sort((a, b) => a - b); };

/** Sienų rinkėjas: vienodos dalys per aukštus – vienas elementas su kartoti. */
function pertvaruVieta(E) {
  return { dek(dalys, z, rusis, medz, sluoksnis) { for (const d of dalys) { const g = atkarpa(d.a, d.b, d.storis, d.z1 - d.z0, z + d.z0); if (g.dydis[0] > 0.03) E.dek({ rusis, sluoksnis, dydis: g.dydis, medz, meta: {} }, g.pos, g.kampas); } }, baik() {} };
}

/** Laikančios branduolio sienos – modulių ribos, laiptinės ir liftų šachtos: jos eina per visus aukštus. Tualetų, sandėlių ir holų sienelės – mūrinės pertvaros, nes aukštais keičiasi. */
function branduolioSienos(br, vidP, durys, hs, rib4, tv, hp) {
  const kt = vidP.filter((q) => ['laiptine', 'tamburas', 'liftu-sachta'].includes(q.paskirtis)).map((q) => q.k), rib = br.moduliai.flatMap((m) => [m.x0, m.x1].map((x) => [[x, m.y0], [x, m.y1], [x, m.y0]])), L = [...kt, ...rib];
  const vid = pertvaruDalys(L, durys, hs, (u, v) => antKonturo(rib4, u, v), tv), T = vid.map((d) => [d.a, d.b]);
  // pertvaros: tos pačios patalpų ribos be ruožų, kuriuos jau dengia laikanti siena
  const brp = pertvaruDalys(vidP.map((q) => q.k), durys, hp, (u, v) => antKonturo(rib4, u, v), 0.12).flatMap((d) => atimk(d, T)); return { vid, brp };
}
/** Atkarpos d dalys, kurių nedengia lygiagrečios atkarpos T toje pačioje tiesėje. */
function atimk(d, T) {
  const l = hyp(d.b[0] - d.a[0], d.b[1] - d.a[1]), u = [(d.b[0] - d.a[0]) / l, (d.b[1] - d.a[1]) / l], t = (p) => (p[0] - d.a[0]) * u[0] + (p[1] - d.a[1]) * u[1], n = (p) => Math.abs(-(p[0] - d.a[0]) * u[1] + (p[1] - d.a[1]) * u[0]);
  let R = [[0, l]]; for (const [a, b] of T) { if (n(a) > 0.02 || n(b) > 0.02) continue; const s0 = Math.min(t(a), t(b)), s1 = Math.max(t(a), t(b)); R = R.flatMap(([x, y]) => (s1 <= x || s0 >= y ? [[x, y]] : [[x, s0], [s1, y]].filter((q) => q[1] - q[0] > 0.05))); }
  return R.map(([x, y]) => ({ ...d, a: [r3(d.a[0] + u[0] * x), r3(d.a[1] + u[1] * x)], b: [r3(d.a[0] + u[0] * y), r3(d.a[1] + u[1] * y)] }));
}

/** Požeminio lygio aukštis: trys lygiai po 3 m telpa iki −9 m grindų altitudės (Gaisrinės saugos pagrindiniai reikalavimai, 3 priedo 2 p.); keturi – jau ne. */
const pozH = (m) => (m >= 3 ? 3 : 3.4);
function pozeminiai(p, br, stovai, S) {
  const m = p.pozeminiai, A = []; if (!m) return { A, vietu: 0, zn: 0, evak: [], dek() {} };
  const h = pozH(m), taip = [];
  // važiavimo takas 6 m aplink branduolį ten, kur nėra kolonų; vietos – už jo
  const ats = stovai.map((s) => Math.max(br.x0 - s.x, s.x - br.x1, br.y0 - s.y, s.y - br.y1)); let a0 = 0.6;
  for (; a0 < 24; a0 += 0.25) if (!ats.some((d) => d > a0 - 0.75 && d < a0 + 6.75)) break;
  const e = a0 + 6 + 5.2, R0 = remai(S.A[0].kont), k = staciakampis(r3(Math.min(br.x0 - e, R0.x0)), r3(Math.min(br.y0 - e, R0.y0)), r3(Math.max(br.x1 + e, R0.x1)), r3(Math.max(br.y1 + e, R0.y1)));
  for (let i = m; i >= 1; i--) A.push({ nr: -i, paskirtis: 'parkingas', h, z: r3(-h * i), kont: k, raktas: 'pož', s: 1, bruto: plotas(k), pakopa: 0, podiumas: true, pav: `Požeminis lygis −${i}` });
  const K = remai(k), bx = { x0: br.x0 - a0 - 6, x1: br.x1 + a0 + 6, y0: br.y0 - a0 - 6, y1: br.y1 + a0 + 6 };
  const ilg = r3(h / 0.15), ry = r3(Math.min(K.y1 - 6, K.y0 + 6 + ilg)), r0 = r3(ry - ilg), evak = saugyklosLaiptines(K, br, { x0: K.x0 - 4.8, x1: K.x0, y0: r0 - 1, y1: ry + 6 }, h);
  const laisva = (x, y, w, g) => !stovai.some((s) => Math.abs(s.x - x) < w / 2 + 0.55 && Math.abs(s.y - y) < g / 2 + 0.55) && !evak.some((v) => Math.abs(v.durys[0] - x) < w / 2 + (v.n[0] ? 5.4 : 0.8) && Math.abs(v.durys[1] - y) < g / 2 + (v.n[0] ? 0.8 : 5.4));
  // vietos žmonėms su negalia – 3,9 m pločio, eilės viduryje, arčiausiai liftų
  let znL = 0; const eile = (kr, nuo, iki, fix) => { let u = nuo; while (u + 2.5 <= iki + 1e-6) { const pl = znL > 0 && u + 3.9 <= iki ? 3.9 : 2.5, c = u + pl / 2, x = kr ? c : fix, y = kr ? fix : c, w = kr ? pl : 5, g = kr ? 5 : pl; if (laisva(x, y, w, g)) { taip.push([r3(x), r3(y), kr ? 90 : 0, pl]); if (pl > 3) znL--; u += pl; } else u += 0.25; } };
  const visos = (zn) => { taip.length = 0; znL = zn; const cx = (br.x0 + br.x1) / 2 - zn * 1.95;
    if (a0 >= 5.6) { eile(true, br.x0, br.x1, br.y1 + a0 - 2.6); eile(true, br.x0, br.x1, br.y0 - a0 + 2.6); }
    eile(true, Math.max(K.x0 + 5.6, cx), K.x1 - 0.3, bx.y1 + 2.6); eile(true, K.x0 + 5.6, Math.max(K.x0 + 5.6, cx), bx.y1 + 2.6); eile(true, K.x0 + 5.6, K.x1 - 0.3, bx.y0 - 2.6); eile(false, bx.y0 + 0.2, bx.y1 - 0.2, bx.x1 + 2.6); eile(false, bx.y0 + 0.2, bx.y1 - 0.2, bx.x0 - 2.6); };
  visos(0); let znV = znVietu(taip.length * m), aukste = 0;
  for (let i = 0; i < 4 && Math.ceil(znV / m) > aukste; i++) { aukste = Math.ceil(znV / m); visos(aukste); znV = znVietu(taip.length * m); }   // perdėliojus vietų skaičius, o su juo ir poreikis, gali pasikeisti
  return { A, vietu: taip.length * m, kont: k, kontV: suIskysom(K, evak), zn: taip.filter((t) => t[3] > 3).length * m, znReikia: znV, evak, rampa: { x: r3(K.x0 - 2.4), y0: r0, y1: ry, ilg }, dek(E) {
    for (const v of evak) dekLaiptine(E, v, A, h);
    for (const a of A) { taip.forEach(([x, y, kk, pl], i) => { const zn = pl > 3; E.dek({ rusis: 'vieta', sluoksnis: 'vidus', modelis: zn ? 'vieta-zn' : 'vieta', dydis: [5, pl, 0.02], medz: 'dazai-balti', meta: { rusis: zn ? 'zmoniu-su-negalia' : 'iprasta' } }, [x, y, a.z], kk); if ((i * 7 + a.nr * 3 + 100) % 5 < 3) E.dek({ rusis: 'automobilis', sluoksnis: 'vidus', modelis: 'automobilis', dydis: [4.5, 1.8, 1.5], medz: 'dazai-automobilio', meta: {} }, [x, y, a.z + 0.02], kk); });
      E.vienas({ rusis: 'rampa', aukstas: `a${a.nr}`, sluoksnis: 'konstrukcija', kelias: [[r3(K.x0 - 2.4), r0, a.z], [r3(K.x0 - 2.4), ry, r3(a.z + h)]], dydis: [4, 0.25], medz: 'gelzbetonis-C30', meta: { nuolydis: 0.15 }, prie: 'zeme' }); }
  } };
}

/** Laiptinės tiesiai į lauką iš požeminės saugyklos pakraščių: dedamos, kol nuo kiekvieno taško iki laiptinės ≤ 30,5 m tiesiai (1,25 × 30,5 ≈ 38 m ≤ 40 m riba, Automobilių saugyklų gaisrinės saugos taisyklės, 48 p., 4 lent.). */
function saugyklosLaiptines(K, br, ramp, h) {
  const l = laiptine(h, { plotis: 1.2 }), L = r3(l.dydis[1] + 0.3), D = r3(l.dydis[0] + 0.3), cx = (br.x0 + br.x1) / 2, kv = (br.y0 + br.y1) / 2, kand = [];
  for (const [n, u, o, ilg] of [[[1, 0], [0, 1], [K.x1, K.y0], K.g], [[-1, 0], [0, 1], [K.x0, K.y0], K.g], [[0, -1], [1, 0], [K.x0, K.y0], K.w], [[0, 1], [1, 0], [K.x0, K.y1], K.w]]) for (let s = 0.6; s + L <= ilg - 0.5; s += 1.5) {
    const P = (a, b) => [r3(o[0] + u[0] * a + n[0] * b), r3(o[1] + u[1] * a + n[1] * b)], q = remai([P(s, 0.4), P(s + L, 0.4 + D)]), c = [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2];
    if (q.x0 < ramp.x1 && q.x1 > ramp.x0 - 0.5 && q.y0 < ramp.y1 && q.y1 > ramp.y0) continue;   // važiavimo rampa
    if (n[1] > 0 && Math.abs(c[0] - cx) < 14) continue; if (n[0] > 0 && Math.abs(c[1] - kv) < 7) continue;                    // pagrindinis ir evakuacinis įėjimai
    kand.push({ n, l, r: q, c, durys: P(s + 0.15 + l.aikstele / 2, 0), lauk: P(s + 0.15 + l.aikstele / 2, 0.4 + D), kampas: u[1] ? 0 : 270, u });
  }
  const o = [], C = br.moduliai.filter((m) => m.rusis === 'laiptine').map((m) => [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2]), T = [];
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) T.push([K.x0 + (K.w * i) / 14, K.y0 + (K.g * j) / 14]);
  const at = (t, p) => hyp(t[0] - p[0], t[1] - p[1]); let liko = T.filter((t) => !C.some((c) => at(t, c) <= 30.5));
  while (liko.length && o.length < 8) { let g = null; for (const k of kand) { if (o.some((v) => at(v.c, k.c) < L + 2)) continue; const s = liko.reduce((a, t) => a + (at(t, k.c) <= 30.5 ? 1000 - at(t, k.c) : 0), 0); if (s > 0 && (!g || s > g.s)) g = { k, s }; } if (!g) break; o.push(g.k); liko = liko.filter((t) => at(t, g.k.c) > 30.5); }
  return o;
}
/** Saugyklos stačiakampis su prijungtomis laiptinių iškyšomis (prieš laikrodžio rodyklę). */
function suIskysom(K, evak) {
  const o = []; for (const [n, a, b] of [[[0, -1], [K.x0, K.y0], [K.x1, K.y0]], [[1, 0], [K.x1, K.y0], [K.x1, K.y1]], [[0, 1], [K.x1, K.y1], [K.x0, K.y1]], [[-1, 0], [K.x0, K.y1], [K.x0, K.y0]]]) {
    o.push(a); const u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], t = (x, y) => (x - a[0]) * u[0] + (y - a[1]) * u[1];
    for (const { r } of evak.filter((v) => v.n[0] === n[0] && v.n[1] === n[1]).sort((p, q) => t(...p.c) - t(...q.c))) { const s = [t(r.x0, r.y0), t(r.x1, r.y1)].sort((x, y) => x - y), d = n[0] ? (n[0] > 0 ? r.x1 - K.x1 : K.x0 - r.x0) : n[1] > 0 ? r.y1 - K.y1 : K.y0 - r.y0, P = (q, w) => [r3(a[0] + u[0] * q + n[0] * w), r3(a[1] + u[1] * q + n[1] * w)]; o.push(P(s[0], 0), P(s[0], d), P(s[1], d), P(s[1], 0)); }
  }
  return o;
}
function dekLaiptine(E, v, A, h) {
  const { r, n, u } = v, as = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], sien = [[[r.x0, r.y0], [r.x1, r.y0], [0, -1]], [[r.x1, r.y0], [r.x1, r.y1], [1, 0]], [[r.x0, r.y1], [r.x1, r.y1], [0, 1]], [[r.x0, r.y0], [r.x0, r.y1], [-1, 0]]].filter((q) => q[2][0] * n[0] + q[2][1] * n[1] > -0.5);
  for (const a of A) for (const [p, q] of sien) { const g = atkarpa(p, q, 0.25, a.h, a.z); E.dek({ rusis: 'siena', sluoksnis: 'konstrukcija', dydis: [r3(g.dydis[0] + 0.25), 0.25, a.h], medz: 'gelzbetonis-C35', meta: { pav: 'Evakuacinės laiptinės siena' } }, g.pos, g.kampas); }
  E.dek({ rusis: 'pamatas', sluoksnis: 'konstrukcija', dydis: [r3(r.w + 0.5), r3(r.g + 0.5), 0.4], medz: 'gelzbetonis-C35', meta: { pav: 'Laiptinės pamatas' } }, [as[0], as[1], r3(A[0].z - 0.4)], 0);
  // paviljonas ant žemės: stiklas, stogelis, durys į lauką
  const hp = 2.7, dl = 0.55; for (const [p, q, m] of [...sien, ...[[[r.x0, r.y0], [r.x1, r.y0], [0, -1]], [[r.x1, r.y0], [r.x1, r.y1], [1, 0]], [[r.x0, r.y1], [r.x1, r.y1], [0, 1]], [[r.x0, r.y0], [r.x0, r.y1], [-1, 0]]].filter((x) => x[2][0] * n[0] + x[2][1] * n[1] < -0.5)]) {
    const prie = m[0] * n[0] + m[1] * n[1] > 0.5, t = (p[0] === q[0] ? v.lauk[1] - p[1] : v.lauk[0] - p[0]), P = (s) => [p[0] + u[0] * s, p[1] + u[1] * s], il = hyp(q[0] - p[0], q[1] - p[1]);
    for (const [a, b, z0, z1] of prie ? [[0, t - dl, 0, hp], [t + dl, il, 0, hp], [t - dl, t + dl, 2.15, hp]] : [[0, il, 0, hp]]) { if (b - a < 0.05) continue; const g = atkarpa(prie ? P(a) : p, prie ? P(b) : q, 0.06, z1 - z0, z0); E.dek({ rusis: 'pertvara', sluoksnis: 'vidus', dydis: g.dydis, medz: 'stiklas-pertvara', meta: { pav: 'Išėjimo paviljono stiklas' } }, g.pos, g.kampas); }
  }
  E.dek({ rusis: 'stogas', sluoksnis: 'konstrukcija', dydis: [r3(r.w + 0.6), r3(r.g + 0.6), 0.16], medz: 'aliuminis-tamsus', meta: { stogelis: true, pav: 'Išėjimo paviljono stogelis' } }, [as[0], as[1], hp], 0);
  const g = atkarpa([v.lauk[0] - u[0] * 0.5, v.lauk[1] - u[1] * 0.5], [v.lauk[0] + u[0] * 0.5, v.lauk[1] + u[1] * 0.5], 0.1, 2.1, 0); E.dek({ rusis: 'durys', sluoksnis: 'vidus', modelis: 'durys-lauko', dydis: g.dydis, medz: 'stiklas-skaidrus', meta: { evakuacine: true } }, g.pos, g.kampas); void h;
}

const paramosAtm = new Map();
/** Didžiausias tikras paramos plotas kiekvienai kolonų grupei: aukšto taškai priskiriami artimiausiai kolonai arba branduoliui. */
function paramosPlotai(aukstai, stovai, br) {
  const rk = JSON.stringify([aukstai.map((a) => a && [a.kont, a.nr, a.s]), stovai.map((s) => [s.x, s.y, s.pakopa, s.rusis, s.iki]), br.x0, br.x1, br.y0, br.y1]); if (paramosAtm.has(rk)) return paramosAtm.get(rk);
  const o = new Map(), gr = (s) => `${s.pakopa}${s.rusis}`;
  for (const a of aukstai) {
    if (!a) continue; const r = remai(a.kont), st = Math.max(0.7, Math.sqrt((r.w * r.g) / 2600)), ms = a.podiumas ? 1 : a.s, K = stovai.filter((s) => s.iki >= a.nr).map((s) => ({ x: s.x * ms, y: s.y * ms, g: gr(s), n: 0 }));
    for (let x = r.x0 + st / 2; x < r.x1; x += st) for (let y = r.y0 + st / 2; y < r.y1; y += st) {
      const dx = Math.max(br.x0 - x, 0, x - br.x1), dy = Math.max(br.y0 - y, 0, y - br.y1); let b = null, bd = dx * dx + dy * dy; if (bd === 0 || !viduje(a.kont, x, y)) continue;
      for (const k of K) { const d = (k.x - x) ** 2 + (k.y - y) ** 2; if (d < bd) { bd = d; b = k; } } if (b) b.n++;
    }
    for (const k of K) { const g = a.nr < 1 ? `${k.g}|p` : k.g; o.set(g, Math.max(o.get(g) || 0, k.n * st * st)); }
  }
  if (paramosAtm.size > 20) paramosAtm.clear(); paramosAtm.set(rk, o); return o;
}
/** Didelė liftų šachtų grupė dalijama perdangos sijomis (20 cm) į ≤ 26 m² angas – tarp šachtų reikia atramos kreipiančiosioms. */
function sachtosAngos(k) {
  const r = remai(k), m = Math.ceil((r.w * r.g) / 26); if (m < 2 || k.length !== 4) return [k]; const x = r.w >= r.g, L = (x ? r.w : r.g) - 0.2 * (m - 1), z = L / m;
  return Array.from({ length: m }, (_, i) => { const a = (x ? r.x0 : r.y0) + i * (z + 0.2); return (x ? staciakampis(a, r.y0, a + z, r.y1) : staciakampis(r.x0, a, r.x1, a + z)).map((q) => q.map(r3)); });
}
/** Gelžbetoninio krašto rygelio aukštis: M = w·L²/10 (tęstinė sija), μ ≤ 0,25 (C40), kas 5 cm. L – tarp kolonų ašių, tr – perdangos juosta, tenkanti rygeliui. */
function rygelioH(L, pl, tr, b, q = 5) { const w = (1.35 * (pl.vid * 25 + 2.3 + (q > 5 ? 1.25 : 0)) + 1.5 * q) * (tr * (L > 9 ? 1.35 : 0.75) + 0.65) + 12, M = (w * (L * 0.92) ** 2) / 10; return Math.ceil((Math.sqrt(M / (0.25 * b * 26667)) + 0.055) * 20 - 1e-6) / 20; }
function krastoSijos(E, A, visi, stovai, { p, pl, sistema, plien, zing, sj, br, Lpl, n }) {
  // perdangos juosta tarp fasado ir artimiausios atramos: viršutiniuose aukštuose, kur vidinių kolonų nebėra, – iki pat branduolio
  const juostaL = (a) => { if (stovai.some((s) => s.rusis === 'vidine' && s.iki >= a.nr)) return Lpl; const r = remai(a.kont); return Math.max(Lpl, br.x0 - r.x0, r.x1 - br.x1, br.y0 - r.y0, r.y1 - br.y1); };
  const hs0 = sistema === 'vamzdis' ? 1.0 : 0.55, bs = plien ? 0.3 : 0.4, ilg = {};
  A.forEach((a, i) => {
    const f = a.podiumas ? stovai.filter((s) => s.pakopa <= 0 && s.rusis !== 'vidine' && s.rusis === 'papedes' && !s.vidurine) : stovai.filter((s) => s.rusis !== 'vidine' && s.rusis !== 'papedes' && s.fasade <= a.pakopa && s.iki >= a.nr && s.pakopa >= a.pakopa && antFasado(s, a));
    const c = [0, 0]; const e = f.map((s) => ({ ...s, f: Math.atan2(s.y - c[1], s.x - c[0]) })).sort((x, y) => x.f - y.f), ms = a.podiumas ? 1 : a.s;
    const l1 = Math.max(0, ...e.map((u, j) => { const v = e[(j + 1) % e.length], l = hyp(u.x - v.x, u.y - v.y) * ms; return l > Math.max(zing, 9) * 2.2 ? 0 : l; }));
    const hs = plien ? hs0 : (ilg[a.podiumas ? 'p' : 'b'] = Math.max(ilg[a.podiumas ? 'p' : 'b'] || 0, a.podiumas ? Math.max(hs0, 0.6) : hs0, rygelioH(l1, pl, a.podiumas ? p.podiumoIssikisimas / 2 : juostaL(a) / 2, bs, Math.max(5, NAUDINGOS[A[i + 1]?.paskirtis] || 0)))), z = r3(a.z + a.h - pl.t - hs);
    for (let j = 0; j < e.length; j++) { const u = e[j], v = e[(j + 1) % e.length], l = hyp(u.x - v.x, u.y - v.y); if (l > Math.max(zing, 9) * 2.2 || l < 1) continue; const g = atkarpa([u.x * ms, u.y * ms], [v.x * ms, v.y * ms], bs, hs, z); E.dek({ rusis: 'sija', sluoksnis: 'konstrukcija', dydis: [Math.round((g.dydis[0]) * 50) / 50, bs, hs], medz: plien ? 'plienas-S355' : 'gelzbetonis-C40', meta: { pav: 'Krašto rygelis' } }, g.pos, g.kampas); }
    if (plien) plienoSijynas(E, A, a, A[i + 1], stovai, { pl, br, ms });
  }); void visi; void Lpl; void n; void p;
}
/** Plieno perdangos sijynas: antrinės sijos iš visų branduolio pusių kas ≤ 3 m, kampuose – ant pagrindinių sijų; ilgi tarpatramiai dalijami ties kiekviena vidine kolonų eile. */
function plienoSijynas(E, A, a, virs, stovai, { pl, br, ms }) {
  const q = 1.35 * (pl.vid * 25 + 2.75) + 1.5 * Math.max(3, NAUDINGOS[virs?.paskirtis] || 5), zv = a.z + a.h - pl.t, r = remai(a.kont), krX = (y, zn) => krastasY(a.kont.map((c) => [c[1], c[0]]), y, zn);
  // vidinės kolonų eilės: aukštesnių pakopų fasadai ir (papėdėje) bokšto fasadas
  const eiles = [...new Set(A.filter((v) => !v.podiumas && v.nr > a.nr && (a.podiumas || v.pakopa > a.pakopa)).map((v) => v.pakopa))].map((t) => { const v = A.find((c) => !c.podiumas && c.pakopa === t), m = a.podiumas ? 1 : a.s; return { t, kont: v.kont.map((c) => [(c[0] / v.s) * m, (c[1] / v.s) * m]) }; });
  const vid = stovai.filter((c) => (c.rusis === 'vidine' || c.vidurine) && c.iki >= a.nr).map((c) => [c.x * ms, c.y * ms]);
  const dek = (u, v, zings) => {
    const L = hyp(v[0] - u[0], v[1] - u[1]); if (!(L >= 2 && L < 200)) return; const e = [(v[0] - u[0]) / L, (v[1] - u[1]) / L], T = [];
    for (const { kont } of eiles) { const g = Math.abs(e[0]) > 0.5 ? krastasY(kont.map((c) => [c[1], c[0]]), u[1], Math.sign(e[0])) - 0.65 * Math.sign(e[0]) - u[0] : krastasY(kont, u[0], Math.sign(e[1])) - 0.65 * Math.sign(e[1]) - u[1]; const t = Math.abs(g); if (Number.isFinite(t) && t > 2.5 && t < L - 2.5) T.push(t); }
    if (vid.length) { const t = vid.map((c) => ({ t: (c[0] - u[0]) * e[0] + (c[1] - u[1]) * e[1], n: Math.abs((c[0] - u[0]) * e[1] - (c[1] - u[1]) * e[0]) })).filter((c) => c.n < 4 && c.t > 3 && c.t < L - 3).sort((x, y) => x.n - y.n)[0]; if (t) T.push(t.t); }
    T.sort((x, y) => x - y); const R = [0]; for (let k = 0; k < T.length; k++) if (T[k] - R.at(-1) > 2.5 && ((T[k + 1] ?? L) - R.at(-1) > 10)) R.push(T[k]); R.push(L);
    for (let k = 0; k + 1 < R.length; k++) { const sj = sija(R[k + 1] - R[k], zings, q), P = (t) => [u[0] + e[0] * t, u[1] + e[1] * t], g = atkarpa(P(R[k]), P(R[k + 1]), 0.2, sj.h, zv - sj.h); g.dydis[0] = Math.round(g.dydis[0] * 5) / 5; E.dek({ rusis: 'sija', sluoksnis: 'konstrukcija', dydis: g.dydis, medz: 'plienas-S355', meta: { profilis: sj.profilis } }, g.pos, g.kampas); }
  };
  const tinklas = (u, v) => { const m = Math.max(1, Math.ceil((v - u) / 3 - 0.02)); return Array.from({ length: m + 1 }, (_, k) => u + ((v - u) * k) / m); };
  for (const zn of [1, -1]) {
    const yb = zn > 0 ? br.y1 : br.y0, xb = zn > 0 ? br.x1 : br.x0;
    for (const x of tinklas(br.x0, br.x1)) dek([x, yb], [x, krastasY(a.kont, x, zn) - 0.65 * zn], 3);
    // pagrindinės sijos nuo branduolio kampų (y = kampas) ir antrinės tarp jų; kraštinės ruožo sijos ties kampais neša pusę kampo lauko
    for (const y of tinklas(br.y0, br.y1)) dek([xb, y], [krX(y, zn) - 0.65 * zn, y], y === br.y0 || y === br.y1 ? Math.max(4.5, Math.abs(krastasY(a.kont, (br.x0 + br.x1) / 2, zn) - yb) / 2 + 1.5) : 3);
    for (const zx of [1, -1]) { const x0 = zx > 0 ? br.x1 : br.x0, xg = krX(yb, zx) - 0.65 * zx, m = Math.ceil(Math.abs(xg - x0) / 3 - 0.02); for (let k = 1; k < m; k++) { const x = x0 + ((xg - x0) * k) / m, yk = krastasY(a.kont, x, zn) - 0.65 * zn; if (Number.isFinite(yk) && (yk - yb) * zn > 2) dek([x, yb], [x, yk], 3); } }
  }
  // rygeliai per vidines kolonų eiles
  for (const { t } of eiles) { const f = stovai.filter((c) => (c.rusis === 'krasto' || c.rusis === 'kampine') && c.fasade <= t && c.pakopa >= t).map((c) => ({ x: c.x * ms, y: c.y * ms, f: Math.atan2(c.y, c.x) })).sort((x, y) => x.f - y.f);
    f.forEach((c, k) => { const d = f[(k + 1) % f.length], l = hyp(c.x - d.x, c.y - d.y); if (l < 1 || l > 16) return; const sj = sija(l, 5, q), g = atkarpa([c.x, c.y], [d.x, d.y], 0.22, sj.h, zv - sj.h); g.dydis[0] = Math.round(g.dydis[0] * 5) / 5; E.dek({ rusis: 'sija', sluoksnis: 'konstrukcija', dydis: g.dydis, medz: 'plienas-S355', meta: { profilis: sj.profilis } }, g.pos, g.kampas); }); }
  void r;
}
/** Gyvenamų ir darbo aukštų lubos – glaistytos ir dažytos; saugyklos ir techninių aukštų – atviras betonas. */
function lubos(medz, dazyti) { return dazyti ? `${medz}-dazytas` : medz; }
function antFasado(s, a) { return ikiKonturo(a.kont, s.x * a.s, s.y * a.s) < 1.4; }
function autrigeriai(E, S, stovai, br, pl) {
  const t = S.A.filter((a) => a.paskirtis === 'techninis'); const v = { x: (br.x0 + br.x1) / 2, y: (br.y0 + br.y1) / 2 };
  for (const a of t) {
    const f = stovai.filter((s) => s.rusis !== 'vidine' && s.rusis !== 'papedes' && s.iki >= a.nr && antFasado(s, a));
    for (const [ax, fix, zn] of [['x', [br.y0, br.y1], 1], ['x', [br.y0, br.y1], -1], ['y', [br.x0, br.x1], 1], ['y', [br.x0, br.x1], -1]]) for (const q of fix) {
      const ko = ax === 'x' ? 'y' : 'x', g = f.filter((s) => Math.sign(s[ax] - v[ax]) === zn && (zn > 0 ? s[ax] * a.s > br[ax + '1'] : s[ax] * a.s < br[ax + '0'])).sort((u, w) => Math.abs(u[ko] * a.s - q) - Math.abs(w[ko] * a.s - q))[0]; if (!g) continue;
      const p1 = ax === 'x' ? [zn > 0 ? br.x1 : br.x0, q] : [q, zn > 0 ? br.y1 : br.y0], p2 = [g.x * a.s, g.y * a.s], z0 = a.z + 0.3, z1 = a.z + a.h - pl.t - 0.3;
      for (const [u, w] of [[z0, z1], [z1, z0], [z0, z0], [z1, z1]]) E.strypas({ rusis: 'rysys', sluoksnis: 'konstrukcija', kelias: [[r3(p1[0]), r3(p1[1]), r3(u)], [r3(p2[0]), r3(p2[1]), r3(w)]], profilis: 'HEB500', medz: 'plienas-S355', meta: { pav: 'Autrigerio santvara' } });
    }
  }
}
function istrizai(E, S, p, pl) {
  const T = S.A.filter((a) => !a.podiumas), m = 4; void pl;
  for (let i = 0; i + 1 < T.length; i += m) {
    const a = T[i], b = T[Math.min(T.length - 1, i + m)], z0 = a.z, z1 = i + m < T.length ? b.z : b.z + b.h; const sm = (k) => { const c = remai(k); return k.map(([x, y]) => [x - ((x - (c.x0 + c.x1) / 2) / c.w) * 1.3, y - ((y - (c.y0 + c.y1) / 2) / c.g) * 1.3]); };
    const u = taskaiKonturu(sm(a.kont), 6), v0 = taskaiKonturu(sm(b.kont), 6), v = v0.length === u.length ? v0 : u, poros = i / m;
    for (let j = 0; j < u.length; j++) { if ((j + poros) % 2) continue; for (const d of [1, -1]) { const w = v[(j + d + v.length) % v.length], A = u[j].p, B = w.p; E.strypas({ rusis: 'rysys', sluoksnis: 'konstrukcija', kelias: [[r3(A[0]), r3(A[1]), z0], [r3(B[0]), r3(B[1]), r3(z1)]], profilis: 'CHS508x20', medz: 'plienas-S355', meta: { pav: 'Įstrižinio tinklo strypas' } }); } }
  }
}
/** Techninių aukštų fasadas – tas pats kaip bokšto: stiklo bokštuose įranga slepiama už emalinio stiklo tuo pačiu rėmų ritmu, kituose lieka ta pati apdaila su mažesniais langais. */
function fasaduRuozai(A, p) {
  const F = FASADAI.find((f) => f.v === p.fasadas), sF = F.sistema || F.v, stikl = F.medz.startsWith('stiklas'), o = [];
  const sis = (a) => (a.nr === 1 ? 'vitrina' : a.paskirtis === 'techninis' ? 'techninis' : a.paskirtis === 'apzvalga' ? 'vientisas-stiklas' : a.paskirtis === 'prekyba' ? 'stiklo-siena' : 'pagr');
  const D = { vitrina: ['vitrina', 2.4, 'stiklas-skaidrus'], techninis: stikl ? [sF, null, 'stiklas-emalis-pilkas', F.param] : [sF, null, F.medz, F.v === 'juostiniai-langai' ? {} : { langai: 0.2 }], 'vientisas-stiklas': ['vientisas-stiklas', 1.8, 'stiklas-neutralus'], 'stiklo-siena': ['stiklo-siena', 1.5, 'stiklas-melsvas'], pagr: [sF, null, F.medz, F.param] };
  for (const a of A) { const s = sis(a), l = o.at(-1), k = `${s}|${a.paskirtis}`; if (l && l.k === k) { l.iki = a.nr; continue; } const [sistema, mod, medz, param] = D[s]; o.push({ k, id: `f${o.length + 1}`, nuo: a.nr, iki: a.nr, krastas: 'visi', sistema, modulis: [mod || { akmuo: 2.7, 'vientisas-stiklas': 1.8 }[sistema] || 1.5, a.h], medz, param: param || {} }); }
  return o.map(({ k, ...f }) => f);
}
function virsune(E, p, S, br, H, pl) {
  const a = S.A.at(-1), k = a.kont, r = remai(k), z = H, G = (x) => ({ sluoksnis: 'konstrukcija', aukstas: `a${a.nr}`, meta: { pav: 'Viršūnė' }, ...x });
  E.plokste({ rusis: 'perdanga', sluoksnis: 'konstrukcija', dydis: [r.w, r.g, pl.t], kontura: k, skyles: [], storis: pl.t, medz: p.medziaga === 'plienas' ? 'kompozitas-C30' : 'gelzbetonis-C40', meta: { pav: 'Stogo perdanga' } }, z - pl.t, 'stogas');
  const juosta = (kk, z0, h, medz, st = 0.2) => { for (let i = 0; i < kk.length; i++) { const u = kk[i], v = kk[(i + 1) % kk.length], g = atkarpa(u, v, st, h, z0), f = Math.atan2(v[1] - u[1], v[0] - u[0]); E.dek(G({ rusis: 'siena', dydis: g.dydis, medz }), [g.pos[0] - Math.sin(f) * (st / 2 + 0.02), g.pos[1] + Math.cos(f) * (st / 2 + 0.02), z0], g.kampas); } };
  const bc = [(br.x0 + br.x1) / 2, (br.y0 + br.y1) / 2], sum = (s) => k.map(([x, y]) => [r3((x - (r.x0 + r.x1) / 2) * s + (r.x0 + r.x1) / 2), r3((y - (r.y0 + r.y1) / 2) * s + (r.y0 + r.y1) / 2)]);
  // puošybos dalys nelaiko pastato, todėl jos ne kolonos: lamelės įkainojamos fasado m², stiebas – plieno tonomis (vamzdis, sienelė 1/30 skersmens – prielaida)
  const lam = (e, h) => { e.meta.kiekis = { kodas: 'FAS-LAM', kiekis: r3(1.4 * h * e.kartoti.length), vnt: 'm2' }; }, stiebas = (e) => { const w = e.dydis[0] * 0.8; e.meta.kiekis = { kodas: 'PLI-KON', kiekis: r3(Math.PI * w * Math.max(0.008, w / 30) * e.dydis[2] * 7.85), vnt: 't' }; };
  let hv = 1.3; juosta(k, z, 1.3, 'aliuminis-tamsus');
  E.vienas(G({ rusis: 'iranga', sluoksnis: 'iranga', modelis: 'liftu-masinu-patalpa', pos: [bc[0], bc[1], z], dydis: [r3(br.w * 0.8), r3(br.g * 0.55), 4], medz: 'aliuminis-tamsus' })); hv = 4;
  if (p.virsune === 'karuna') {                                   // trys vis siauresni ir aukštesni stiklo žiedai su šviesiomis briaunomis; aukštam bokštui – su plonu stiebu
    const hk = r3(riba(H * 0.075, 6, 26)); hv = hk;
    for (const [m, h] of H > 120 ? [[1, 0.42], [0.8, 0.72], [0.58, 1]] : [[1, 1]]) { const kk = m === 1 ? k : sum(m), hh = r3(hk * h), z0 = m === 1 ? 1.3 : 0;
      juosta(kk, z + z0, hh - z0, 'stiklas-karunos', 0.12); juosta(kk, z + hh, 0.35, 'aliuminis-baltas', 0.3);
      for (const s of taskaiKonturu(kk, 3)) lam(E.dek(G({ rusis: 'iranga', dydis: [0.35, 0.35, hh], medz: 'aliuminis-baltas', meta: { pav: 'Karūnos lamelė', dalis: 'fasado lamelė', puosyba: true } }), [s.p[0], s.p[1], z]), hh); }
    if (H > 200) { const hs = r3(H * 0.1); let zz = z + 4; for (const [w, d] of [[2.2, hk + hs * 0.35 - 4], [1.1, hs * 0.65]]) { stiebas(E.vienas(G({ rusis: 'iranga', modelis: 'smailes-dalis', pos: [bc[0], bc[1], r3(zz)], dydis: [w, w, r3(d)], medz: 'plienas-nerudijantis', meta: { pav: 'Viršūnės stiebas', vaizdui: { virsus: w * 0.5 } } }))); zz += d; } hv = r3(hk + hs); }
  }
  else if (p.virsune === 'pakopine') { let zz = z; for (const [s, h] of [[0.8, 5], [0.58, 4.5], [0.36, 4]]) { const q = sum(s), qr = remai(q); E.plokste({ ...G({ rusis: 'siena', dydis: [qr.w, qr.g, h], kontura: q, storis: h, medz: 'akmuo-sviesus' }) }, zz, `kar${s}`); zz += h; } hv = 13.5; stiebas(E.vienas(G({ rusis: 'iranga', modelis: 'smailes-dalis', pos: [bc[0], bc[1], zz], dydis: [0.6, 0.6, r3(H * 0.05)], medz: 'plienas-nerudijantis', meta: { pav: 'Viršūnės stiebas', vaizdui: { virsus: 0.35 } } }))); hv += H * 0.05; }
  else if (p.virsune === 'smaile') { const hs = r3(riba(H * 0.22, 12, 70)); let zz = z + 4; for (const [w, d] of [[2.4, 0.3], [1.4, 0.35], [0.6, 0.35]]) { stiebas(E.vienas(G({ rusis: 'iranga', modelis: 'smailes-dalis', pos: [bc[0], bc[1], r3(zz)], dydis: [w, w, r3(hs * d)], medz: 'plienas-nerudijantis', meta: { pav: 'Viršūnės stiebas', vaizdui: { virsus: w * 0.55 } } }))); zz += hs * d; } hv = 4 + hs; }
  else if (p.virsune === 'sraigtasparniai') { const d = Math.min(24, Math.min(r.w, r.g) * 0.72); E.vienas(G({ rusis: 'perdanga', modelis: 'sraigtasparniu-aikstele', pos: [bc[0], bc[1], z + 4], dydis: [d, d, 0.6], medz: 'aliuminis' })); hv = 4.6; }
  else if (p.virsune === 'sodas') { for (const s of taskaiKonturu(sum(0.86), 5)) E.dek(G({ rusis: 'medis', sluoksnis: 'aplinka', modelis: 'medis', dydis: [2.2, 2.2, 3.4], medz: 'lapija' }), [s.p[0], s.p[1], z]); }
  return { rusis: 'plokscias', nuolydis: 2, medz: 'bitumas', param: { virsune: p.virsune }, aukstis: r3(H + hv) };
}
function sklypas(E, p, S, poz) {
  const R = remai(S.A[0].kont), pk = poz.kont ? remai(poz.kont) : R, m = 22, k = staciakampis(r3(Math.min(R.x0, pk.x0 - 5) - m), r3(Math.min(R.y0, pk.y0) - m), r3(Math.max(R.x1, pk.x1) + m), r3(Math.max(R.y1, pk.y1) + m + 6)), K = remai(k), ae = (x) => ({ sluoksnis: 'aplinka', meta: {}, ...x });
  for (let x = R.x0; x <= R.x1; x += 8) E.dek(ae({ rusis: 'medis', modelis: 'medis', dydis: [4.4, 4.4, 7.5], medz: 'lapija' }), [x, R.y1 + 15, 0]);
  for (let y = R.y0 + 4; y <= R.y1; y += 9) E.dek(ae({ rusis: 'medis', modelis: 'medis', dydis: [4.4, 4.4, 7.5], medz: 'lapija' }), [R.x1 + 12, y, 0]);
  for (const [x, y, kr] of zmones([[R.x0 - 4, R.y1 + 9], [R.x1 + 6, R.y1 + 6], [R.x1 + 7, R.y0 - 6], [R.x0 - 7, R.y0 - 6]], 13)) if (!(poz.evak || []).some((v) => x > v.r.x0 - 1 && x < v.r.x1 + 1 && y > v.r.y0 - 1 && y < v.r.y1 + 1) && !(poz.rampa && Math.abs(x - poz.rampa.x) < 4.5 && y > poz.rampa.y0 - 1)) E.dek(ae({ rusis: 'zmogus', modelis: 'zmogus', dydis: [0.5, 0.35, 1.75], medz: 'audinys-tamsus' }), [x, y, 0], kr);
  for (let i = 0; i < 5; i++) E.dek(ae({ rusis: 'baldas', modelis: 'suoliukas', dydis: [2, 0.5, 0.45], medz: 'mediena' }), [r3(R.x0 + (R.w * (i + 0.5)) / 5 + 4), r3(R.y1 + 12.5), 0]);
  for (let i = 0; i < 4; i++) E.dek(ae({ rusis: 'automobilis', modelis: 'automobilis', dydis: [4.5, 1.8, 1.5], medz: 'dazai-automobilio' }), [r3(K.x0 + 12 + i * 17), r3(K.y1 - 3), 0]);
  return { kontura: k, uzimta: [...(poz.evak || []).map((v) => staciakampis(v.r.x0 - 1, v.r.y0 - 1, v.r.x1 + 1, v.r.y1 + 1)), ...(poz.rampa ? [staciakampis(poz.rampa.x - 3, poz.rampa.y0 - 1, poz.rampa.x + 2, K.y1)] : [])], ivaziavimai: [[r3((poz.rampa?.x) ?? K.x0 + 4), K.y1]], gatve: 'pietuose', siaure: p.siaure };
}

export default { id: 'bokstas', pav: 'Dangoraižis', aprasymas: 'Nuo 10 iki 80 aukštų: biurai, viešbutis, butai arba viskas kartu', parametrai, sablonai, sukurk, tikrink };
