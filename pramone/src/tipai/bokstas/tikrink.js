// Dangoraižio patikros. Kur normos punkto neperskaitėme, rašome „tikslinama“ – skaičius tada yra projektavimo praktikos orientyras.
import { r3 } from './geom.js';
import { SRAUTAI, znVietu } from '../../bendra/liftai-laiptai.js';
import { saulesKelias, langoValandos } from '../daugiabutis/saule.js';
import { ZYMA } from './konstrukcija.js';
import { skaiciuok } from '../../statybininkas/skaiciuok.js';

const R = (lygis, kodas, tekstas, vieta, taisyti) => ({ lygis, kodas, tekstas, vieta, ...(taisyti ? { taisyti: { param: taisyti } } : {}) });
const GS = 'Gaisrinės saugos pagrindiniai reikalavimai';
const TIKSL = 'LT normos punktas tikslinamas';
const sk = (v, n = 1) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ',');

/** Patalpos, į kurias nepatenkama nuo lauko durų (durys, angos, laiptinės ir liftų holai tarp aukštų). */
export function nepasiekiamos(m) {
  const G = new Map(), jung = (a, b) => { if (!G.has(a)) G.set(a, []); if (!G.has(b)) G.set(b, []); G.get(a).push(b); G.get(b).push(a); };
  const A = [...m.aukstai].sort((a, b) => a.nr - b.nr);
  for (const a of A) for (const [x, y] of m.rysiai[a.id] || []) jung(x, y);
  const lapt = new Map(); for (const z of m.zonos) if (z.paskirtis === 'laiptine') { const k = z.id.slice(z.aukstas.length + 1); if (!lapt.has(k)) lapt.set(k, []); lapt.get(k).push(z.id); }
  const nr = new Map(A.map((a, i) => [a.id, i])), au = new Map(m.zonos.map((z) => [z.id, nr.get(z.aukstas)]));
  for (const v of lapt.values()) { v.sort((a, b) => au.get(a) - au.get(b)); for (let i = 1; i < v.length; i++) if (au.get(v[i]) - au.get(v[i - 1]) === 1) jung(v[i - 1], v[i]); }
  const mat = new Set(['LAUKAS']), e = ['LAUKAS']; while (e.length) for (const q of G.get(e.pop()) || []) if (!mat.has(q)) { mat.add(q); e.push(q); }
  return m.zonos.filter((z) => !mat.has(z.id) && !z.lauke && !['liftu-sachta', 'sachta'].includes(z.paskirtis));
}
/** Kolonos, po kuriomis žemesniame aukšte nėra kolonos (apkrova neturi kelio iki pamato). */
export function kolonosBeAtramos(m, tol = 0.75) {
  const pagal = new Map(); for (const e of m.elementai) if (e.rusis === 'kolona' && e.meta?.vaidmuo) for (const k of e.kartoti) { const z = Math.round((e.pos[2] + k[2]) * 100); if (!pagal.has(z)) pagal.set(z, []); pagal.get(z).push([e.pos[0] + k[0], e.pos[1] + k[1]]); }
  const Z = [...pagal.keys()].sort((a, b) => a - b), blogos = [];
  for (let i = 1; i < Z.length; i++) for (const p of pagal.get(Z[i])) if (!pagal.get(Z[i - 1]).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < tol)) blogos.push({ z: Z[i] / 100, x: p[0], y: p[1] });
  return blogos;
}

export function tikrink(m) {
  const o = [], s = m.skaiciavimai, p = m.param, b = m.branduoliai[0]; if (!s) return o;
  const n = p.aukstai, v = s.vejas;
  o.push(R('info', 'zyma', ZYMA, 'konstrukcija'));
  // --- evakuacija ---
  const nep = nepasiekiamos(m); for (const z of nep.slice(0, 3)) o.push(R('klaida', 'nepasiekiama', `Į patalpą „${z.pav}“ (${z.aukstas.slice(1)} a.) nepatenkama`, z.id));
  if (b.laiptines < 2) o.push(R('klaida', 'evakuacija-laiptines', 'Dangoraižiui reikia bent dviejų laiptinių', 'branduolys'));
  else o.push(R('info', 'evakuacija-laiptines', `${b.laiptines} priešdūminės laiptinės su tambūrais, maršas ${sk(b.laiptuPlotis, 2)} m (${GS}, 102 ir 104 p.: iš kiekvieno aukšto – 2 keliai)`, 'branduolys'));
  if (!s.laiptines.pakanka) o.push(R('ispejimas', 'evakuacija-plotis', `Didžiausiam aukštui laiptų pločio neužtenka: daugiau nei 4 laiptinės po 1,8 m`, 'branduolys', { plotis: Math.max(28, p.plotis - 6) }));
  const tip = m.aukstai.find((a) => SRAUTAI[a.paskirtis]), kelias = tip ? ilgiausiasKelias(m, tip) : 0;
  const gyv = tip?.paskirtis === 'butai', kRiba = gyv ? 30 : 45, kSalt = gyv ? 'riba 30 m, Gyvenamųjų pastatų gaisrinės saugos taisyklės, 35 p.' : `orientyras 45 m, ${TIKSL}`;
  if (kelias > kRiba) o.push(R('ispejimas', 'evakuacija-kelias', `Ilgiausias kelias iki laiptinės ~${sk(kelias, 0)} m – per ilgas (${kSalt})`, tip.id, { plotis: Math.max(28, p.plotis - 6) }));
  else if (tip) o.push(R('info', 'evakuacija-kelias', `Ilgiausias kelias iki laiptinės ~${sk(kelias, 0)} m (${kSalt})`, tip.id));
  if (s.evakuacijaMin > 60) o.push(R('ispejimas', 'evakuacija-laikas', `Viso pastato iškraustymas laiptais užtruktų apie ${s.evakuacijaMin} min.: numatyta etapinė evakuacija ir saugos zonos techniniuose aukštuose (${s.techniniai.join(', ')} a.), tikrina gaisrinės saugos specialistas`, 'branduolys'));
  let pr = 1, tarpas = 0; for (const t of [...s.techniniai]) { tarpas = Math.max(tarpas, t - pr); pr = t; }
  if (tarpas > 26) o.push(R('ispejimas', 'saugos-zonos', `Tarp techninių aukštų – ${tarpas} aukštai; saugos zona turėtų būti kas ≤ 25 aukštus (praktika, ${TIKSL})`, 'aukstai'));
  o.push(R('info', 'gaisras', `Sprinkleriai visuose aukštuose, dūmų šalinimas, ${b.gaisriniai} gaisrin${b.gaisriniai > 1 ? 'iai liftai' : 'is liftas'} (${GS}, 161–165 p.)`, 'branduolys'));
  // --- liftai ---
  for (const g of s.liftai) if (!g.pakanka) o.push(R('ispejimas', 'liftai-srautas', `Liftų grupė ${g.id} (${g.nuo}–${g.iki} a.): intervalas ${sk(g.intervalas)} s (tikslas ≤ ${g.tikslas.intervalas} s), per 5 min. perveža ${sk(g.dalis * 100)} % (tikslas ≥ ${g.tikslas.dalis * 100} %)`, 'branduolys'));
  if (s.liftai.every((g) => g.pakanka)) o.push(R('info', 'liftai-srautas', `Keleivinių liftų – ${s.liftai.reduce((q, g) => q + g.liftu, 0)}, zonų – ${s.liftai.length}; ilgiausias vidutinis intervalas ${sk(Math.max(...s.liftai.map((g) => g.intervalas)))} s (ISO 8100-32: biurams ≤ 30 s, viešbučiui ≤ 40 s, butams ≤ 60 s)`, 'branduolys'));
  // --- neįgaliųjų prieiga ---
  const siauros = m.elementai.filter((e) => e.rusis === 'durys' && !['lifto-durys'].includes(e.modelis) && e.dydis[0] < 0.8);
  if (siauros.length) o.push(R('ispejimas', 'prieiga-durys', `Durys siauresnės nei 0,8 m: ${siauros.reduce((q, e) => q + (e.kartoti?.length || 1), 0)} vnt.`, siauros[0].id));
  if (['biurai', 'misrus'].includes(p.paskirtis) && !m.zonos.some((z) => z.paskirtis === 'wc-zn')) o.push(R('klaida', 'prieiga-wc', 'Nėra tualeto žmonėms su negalia', 'branduolys'));
  o.push(R('info', 'prieiga', `Įėjimas be slenksčio, liftai iki visų aukštų, tualetai su 1,5 m apsisukimo vieta, ${p.pozeminiai ? `${s.vietosSuNegalia} vietos žmonėms su negalia prie liftų (STR 2.03.01:2019 1 lentelė)` : 'požeminės saugyklos nėra – pritaikytas vietas numatyti sklype'} (STR 2.03.01:2019, punktai tikslinami)`, 'a1'));
  if (p.pozeminiai && s.vietosSuNegalia < znVietu(s.parkavimas)) o.push(R('klaida', 'prieiga-vietos', `Vietų žmonėms su negalia ${s.vietosSuNegalia}, reikia ${znVietu(s.parkavimas)} (STR 2.03.01:2019 1 lentelė)`, 'a-1'));
  o.push(...parkavimoSprendimas(m));
  // --- konstrukcija ---
  const be = kolonosBeAtramos(m); if (be.length) o.push(R('klaida', 'kolona-be-atramos', `${be.length} kolonos neturi atramos žemesniame aukšte (pirma: x ${sk(be[0].x)}, y ${sk(be[0].y)}, z ${sk(be[0].z)})`, 'konstrukcija'));
  const kitaSist = { branduolys: 'autrigeriai', autrigeriai: 'vamzdis', vamzdis: 'diagrid' }[v.sistema];
  if (!v.pakanka && v.poslinkis <= v.riba) o.push(R('ispejimas', 'vejas-aukstas', `Viršaus poslinkis tinka, bet vieno aukšto poslinkis h/${Math.round(1 / v.posA)} didesnis nei h/400: fasadui ir pertvaroms reikia standesnės sistemos`, 'konstrukcija', kitaSist ? { sistema: kitaSist } : undefined));
  else if (!v.pakanka) o.push(R(v.poslinkis > v.riba * 1.5 ? 'klaida' : 'ispejimas', 'vejas-poslinkis', `Vėjas palenkia viršūnę ~${sk(v.poslinkis, 2)} m (H/${v.santykis}); riba H/500 = ${sk(v.riba, 2)} m. Reikia standesnės sistemos arba platesnio pagrindo`, 'konstrukcija', kitaSist ? { sistema: kitaSist } : { plotis: Math.min(84, p.plotis + 6), gylis: Math.min(72, p.gylis + 6) }));
  else o.push(R('info', 'vejas-poslinkis', `Vėjo poslinkis viršuje ~${sk(v.poslinkis, 2)} m (H/${v.santykis}, riba H/500); branduolio sienos ${Math.round(v.t * 100)} cm, viršuje ${Math.round(v.tVirs * 100)} cm`, 'konstrukcija'));
  if (v.kilnojimas) o.push(R('ispejimas', 'vejas-tempimas', 'Vėjas branduolio pakraštyje sukelia tempimą – reikia papildomos armatūros ir polių inkaravimo', 'konstrukcija'));
  if (v.slankumas > 7) o.push(R(v.slankumas > 10 ? 'klaida' : 'ispejimas', 'liaunumas', `Bokštas labai lieknas (aukščio ir pločio santykis ${sk(v.slankumas)}): būtinas virpesių slopintuvas ir vėjo tunelio bandymas`, 'konstrukcija', { plotis: Math.min(84, Math.ceil(p.plotis * v.slankumas / 6.9)), gylis: Math.min(72, Math.ceil(p.gylis * v.slankumas / 6.9)) }));
  if (n >= 25) o.push(R('info', 'vejas-daznis', `Savasis dažnis ~${sk(v.f1, 2)} Hz (46/H, EN 1991-1-4); ${s.H > 150 ? 'virpesių pojūtį viršutiniuose aukštuose tikrinti vėjo tunelyje' : 'dinaminį poveikį tikrina konstruktorius'}`, 'konstrukcija'));
  const perk = s.konstrukcija.kolonos.filter((k) => k.panaudojimas > 1.005); if (perk.length) o.push(R('klaida', 'kolona-perkrauta', `${perk[0].dalis} (${perk[0].aukstai} a.) perkrauta: ${Math.round(perk[0].panaudojimas * 100)} %`, 'konstrukcija', { zingsnis: Math.max(3, p.zingsnis - 1.5) }));
  if (s.konstrukcija.sija && !s.konstrukcija.sija.pakanka) o.push(R('ispejimas', 'sija-perkrauta', `Sijai ${sk(s.konstrukcija.perdanga.tarpatramis)} m tarpatramio neužtenka IPE600 – reikia suvirintos sijos arba santvaros`, 'konstrukcija'));
  if (s.konstrukcija.perdanga.tarpatramis > (p.medziaga === 'plienas' ? 15.5 : 11.6)) o.push(R('ispejimas', 'tarpatramis', `Perdangos tarpatramis ${sk(s.konstrukcija.perdanga.tarpatramis)} m – didelis, tikslinti įtempimą ir įlinkį`, 'konstrukcija'));
  if (!s.poliai.pakanka) o.push(R('klaida', 'poliai', `Po pastatu telpa ${s.poliai.skaicius} polių, o reikia ${s.poliai.reikia}`, 'pamatai', { gruntas: 'stiprus' }));
  else o.push(R('info', 'poliai', `${s.poliai.skaicius} gręžt. poliai Ø${sk(s.poliai.D, 2)} m, ${s.poliai.L} m; gruntas – prielaida, reikia geologinių tyrimų`, 'pamatai'));
  // --- planas ---
  if (s.efektyvumas < 0.5) o.push(R('ispejimas', 'efektyvumas', `Naudingas plotas – tik ${Math.round(s.efektyvumas * 100)} % bendro: planas per mažas tokiam aukščiui`, 'aukstai', { plotis: Math.min(84, p.plotis + 6), gylis: Math.min(72, p.gylis + 6) }));
  if (m.butai?.length) insoliacija(m, o);
  return o;
}
/** Ilgiausias kelias: tolimiausias fasado taškas → branduolio koridoriaus galas → laiptinė (stačiu keliu). */
function ilgiausiasKelias(m, a) {
  const b = m.branduoliai[0].kontura, k = m.zonos.find((z) => z.aukstas === a.id && z.id.endsWith('-koridorius')).kontura, ky = (k[0][1] + k[2][1]) / 2, x0 = b[0][0], x1 = b[1][0];
  return r3(Math.max(...a.kontura.map(([x, y]) => (x < x0 || x > x1 ? Math.min(Math.abs(x - x0), Math.abs(x - x1)) : Math.min(x - x0, x1 - x)) + Math.abs(y - ky))) + 4);
}
function insoliacija(m, o) {
  const k = saulesKelias(m.param.siaure || 0), at = new Map(), val = (n) => { const r = n.join(); if (!at.has(r)) at.set(r, langoValandos({ p: [0, 0], n, z: 0 }, k)); return at.get(r); };
  const be = m.butai.filter((b) => Math.max(...b.krastai.map(val)) < 2), viso = m.butai.length;
  if (be.length) o.push(R('ispejimas', 'insoliacija', `${be.length} iš ${viso} butų lygiadienį gauna mažiau nei 2 val. saulės (STR 2.02.12:2026 36.3 p.). Pasukite pastatą sklype arba junkite šiaurinius butus su kampiniais`, 'aukstai', { siaure: ((m.param.siaure || 0) + 45) % 360 }));
  else o.push(R('info', 'insoliacija', `Visi ${viso} butai lygiadienį gauna ≥ 2 val. saulės (kaimyniniai pastatai neįvertinti)`, 'aukstai'));
}

const VIETOS_M2 = 30; // m² vienai vietai su pravažiavimais ir rampomis – prielaida
/** Kai normos patikra randa per mažai stovėjimo vietų: kiek jų reikia pagal savivaldybės zoną, ar padėtų dar vienas rūsio lygis ir kokios saugyklos trūksta. Poreikį skaičiuoja src/normos, čia tik sprendimas. */
export function parkavimoSprendimas(m) {
  const q = skaiciuok(m).normos.find((x) => /^parkavimas_/.test(x.kodas)); if (!q || q.riba == null || q.reiksme >= q.riba) return [];
  const yra = q.reiksme, zona = [[1, 0.25], [2, 0.5], [3, 0.75], [4, 1]].map(([z, k]) => [z, Math.ceil(q.riba * k)]), t = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ' ');
  const pakanka = zona.filter(([, n]) => n <= yra).map(([z]) => z), reik = zona.find(([, n]) => n > yra), truksta = reik[1] - yra;
  const rus = m.aukstai.filter((a) => a.nr < 0), h = rus.length >= 2 ? 3 : 3.4, gyl = r3((rus.length + 1) * h);
  const rusys = gyl > 9 ? `dar vienas požeminis lygis netinka – grindys būtų ${sk(gyl)} m gylyje, leidžiama iki 9 m (${GS}, 3 priedo 2 p.)` : `dar vienas požeminis lygis duotų apie ${t(rus.length ? Math.round(yra / rus.length) : 0)} vietų`;
  return [R('info', 'parkavimas-sprendimas', `Stovėjimas: yra ${t(yra)}, be mažinimo reikia ${t(q.riba)} vietų. Savivaldybės tarybos patvirtintose zonose mažiau: ${zona.slice(0, 3).map(([z, n]) => `${z} zonoje ${t(n)}`).join(', ')} (STR 2.06.04:2014, 108.1 p.). ${pakanka.length ? `Tiek vietų pakanka ${pakanka.join(' ir ')} zonoje; ${reik[0]} zonoje trūksta ${t(truksta)}` : `Net 1 zonoje trūksta ${t(truksta)}`} – tai atskira saugykla apie ${t(Math.ceil((truksta * VIETOS_M2) / 100) * 100)} m² (${VIETOS_M2} m² vienai vietai – prielaida); ${rusys}. Sklypo zoną patikslinti savivaldybėje.`, 'a-1')];
}
