// Kiekiai iš modelio elementų, zonų, fasadų, stogo ir inžinerijos. Kiekviena eilutė žino savo kilmę (saltinis, formule, is).
import { irangosVieta, irangosPastabos } from './iranga.js';
import { sienosUzFasado } from './fasadas.js';
import { matuok, medziaga, raktas, surenkama } from './matas.js'; import { vaidmuo, stogoPlotas, isorine, durys } from './vaidmuo.js';
import { KATEGORIJOS } from './paskirtys.js';
import { kainynas } from '../kainos/kainynas.js';

const f = (x, d = 1) => (Number.isFinite(x) ? x.toLocaleString('lt-LT', { maximumFractionDigits: d }) : '–');
// Armatūra kg/m³ – projektiniai rodikliai (prielaida; tikslina konstruktorius). [iki 25 aukštų, nuo 25 aukštų]
export const ARMATURA = { kolona: [180, 250], siena: [100, 150], perdanga: [105, 115], sija: [170, 190], pamatas: [95, 130], polis: [55, 70], rampa: [120, 120], laiptai: [115, 115], grindys: [35, 35], santvara: [180, 180], rysys: [120, 120] };
const BET = { kolona: ['BET-KOL', 'Kolonos'], siena: ['BET-SIE', 'Sienos ir branduoliai'], perdanga: ['BET-PER', 'Perdangos'], sija: ['BET-SIJ', 'Sijos'], pamatas: ['BET-PAM', 'Pamatai'], polis: ['POL-GRE', 'Gręžtiniai poliai'], rampa: ['BET-RAM', 'Rampos'], laiptai: ['BET-LAI', 'Laiptai'], grindys: ['BET-GRI', 'Grindų plokštė ant grunto'], santvara: ['BET-SIJ', 'Santvaros, gelžbetonis'], rysys: ['BET-SIJ', 'Ryšiai, gelžbetonis'] };
export const APVALINIMAS = { m3: 1, m2: 1, t: 2, kg: 0, m: 1, vnt: 0, kompl: 0, kW: 0, kVA: 0, 'm3/h': 0 };
export const apv = (x, vnt) => { const d = 10 ** (APVALINIMAS[vnt] ?? 1); return Math.round((x + Number.EPSILON) * d) / d; };

export function kiekiai(m, ap, inz) {
  const sar = new Map(), radiniai = [], nepanaudota = { s: new Map(), k: new Map(), n: new Map() }, dek = (kur, pav, n) => nepanaudota[kur].set(pav, (nepanaudota[kur].get(pav) || 0) + n);
  const D = (kodas, pav, kiekis, vnt, saltinis, formule, is = [], prielaida = null, var_ = '') => {
    if (!(kiekis > 0) || !Number.isFinite(kiekis)) return; const k = kodas + '|' + var_;
    let q = sar.get(k); if (!q) sar.set(k, (q = { kodas, pav, kiekis: 0, vnt, saltinis, formule, is: [], prielaida: null, variantas: var_ || undefined, isSet: new Set(), saltSet: new Set() }));
    q.kiekis += kiekis; for (const i of is) if (i != null) q.isSet.add(i); q.saltSet.add(saltinis); if (prielaida) q.prielaida = q.prielaida ? (q.prielaida.includes(prielaida) ? q.prielaida : q.prielaida + '; ' + prielaida) : prielaida;
  };
  const pramone = ['sandelis', 'gamyba', 'hangaras'].reduce((x, k) => x + (ap.zKat[k]?.S || 0), 0) > ap.bendras * 0.4;
  const aukstas25 = ap.nVirs >= 25 ? 1 : 0, S = (kodas) => { let s = 0; for (const [k, q] of sar) if (k.startsWith(kodas + '|')) s += q.kiekis; return s; };
  let uzpilas = false, perdS = 0, stogoPlokste = false, pertvS = 0, durysN = 0, langS = 0, laiptuN = 0, stulpKas = 0, plokstePam = false, dang = 0, aiksteles = false, zelyn = 0;
  const virsZ = ap.aukstai.length ? Math.max(...ap.aukstai.map((a) => a.z + a.h)) : 0, zemZ = ap.aukstai.length ? ap.aukstai[0].z : 0;
  const arm = (rus, V, id) => { const r = (ARMATURA[rus] || [100, 100])[aukstas25]; D('ARM', 'Armatūra B500B su rišimu', V * r / 1000, 't', 'norma', 'Σ(betono tūris × kg/m³): kolonos ' + ARMATURA.kolona[aukstas25] + ', sienos ' + ARMATURA.siena[aukstas25] + ', perdangos ' + ARMATURA.perdanga[aukstas25] + ', pamatai ' + ARMATURA.pamatas[aukstas25], [id], 'armatūros kiekis pagal kg/m³ rodiklį'); };
  const klo = (kod, pav, A, id) => D(kod, pav, A, 'm2', 'elementai', 'betonuojami šoniniai ir apatiniai paviršiai', [id]);

  const stog = new Map(); let tipoStogas = false, tipoFas = 0, isorS = 0, sienPav = 0, zelS = 0; const zelIs = [], q0A = (e) => matuok(e).A || 0; // sienPav – modelyje esančių vidinių sienų paviršiai iš abiejų pusių
  for (const e of m.elementai || []) {
    const vd = vaidmuo(e); if (vd === 'praleisti') continue;
    if (vd === 'kiekis') { const k = e.meta.kiekis, bet = k.kodas === 'BET-GRI'; if (!kainynas[k.kodas]) { nep(e, { n: 1 }); continue; } D(k.kodas, bet ? 'Grindų plokštė ant grunto, betonas C30' : kainynas[k.kodas].pav, k.kiekis, k.vnt || kainynas[k.kodas].vnt, 'elementai', 'kiekis iš tipo modulio (plotas be angų)', [e.id], null, bet ? 'C30' : ''); if (bet) { arm('grindys', k.kiekis, e.id); perdS += matuok(e).A; } if (/^STO-/.test(k.kodas)) tipoStogas = true; if (/^FAS-(?!LAN)/.test(k.kodas)) tipoFas += k.kiekis; if (k.kodas === 'FAS-LAN' && e.rusis === 'langas' && !/stoglang/.test(raktas(e.meta.dalis))) langS += k.kiekis; continue; }
    if (vd === 'uzpilas') { D('ZEM-UZP', 'Užpylimas ir sutankintas pagrindas', matuok(e).V, 'm3', 'elementai', 'užpilo tūris', [e.id]); uzpilas = true; continue; }
    if (vd === 'danga') { const A = matuok(e).A; if (/zol|vej/.test(raktas(e.medz))) { D('APL-VEJ', 'Veja ir želdiniai', A, 'm2', 'elementai', 'nupieštos vejos plotas', [e.id]); if (ap.nVirs > 0) dang += A; /* virš požeminio pastato žolė guli ant paties užstatymo */ continue; } if (e.rusis === 'danga' || e.rusis === 'rampa') aiksteles = true; D('APL-DAN', 'Kietosios dangos sklype', A, 'm2', 'elementai', 'aplinkos elementų plotas', [e.id]); dang += A; continue; }
    if (e.rusis === 'iranga' && e.sluoksnis === 'konstrukcija' && e.kontura && /^(zol|sedum)/.test(raktas(e.medz))) { zelS += q0A(e); zelIs.push(e.id); continue; } // želdinio sluoksnis ant stogo plokštės
    if (vd === 'stogas') { const a = stogoPlotas(e), s = raktas(e.medz), k = /zol|zal|sedum/.test(s) ? 'STO-ZAL' : /stikl|kupol/.test(s) ? 'STO-STI' : /skard|plokst/.test(s) ? 'STO-DAU' : 'STO-PLO', q = stog.get(k) || { A: 0, is: [], p: null }; q.A += a.A; q.is.push(e.id); q.p ||= a.prielaida; stog.set(k, q); continue; }
    if (vd === 'stogelis' || vd === 'vandens telkinys') { dek('n', vd === 'stogelis' ? 'įėjimo stogeliai' : 'dekoratyviniai vandens telkiniai', e.kartoti?.length || 1); continue; }
    if (vd === 'parapetas') { D('FAS-TUR', kainynas['FAS-TUR'].pav, matuok(e).A, 'm2', 'elementai', 'ilgis × aukštis', [e.id]); continue; }
    if (vd === 'apkala') { D('FAS-VED', kainynas['FAS-VED'].pav, matuok(e).A, 'm2', 'elementai', 'apkalų ir stogelių plotas', [e.id]); continue; }
    if (vd === 'isorine') { const o = isorine(e), A = matuok(e).A; isorS += A; if (o.fas) D(o.fas, kainynas[o.fas].pav, A, 'm2', 'elementai', 'išorinių sienų plotas be langų', [e.id]); if (o.laik === 'mediena') D('MED-KLI', 'Klijuotos medienos ir CLT konstrukcijos', A * o.t, 'm3', 'elementai', `išorinių sienų plotas × laikančiosios dalies storis`, [e.id], o.pav ? null : 'išorinės sienos laikančioji dalis – 100 mm CLT'); else D('MUR-LAI', 'Laikantis mūras', A, 'm2', 'elementai', 'išorinių sienų plotas be langų', [e.id], 'išorinės sienos laikančioji dalis – mūras'); continue; }
    const q = matuok(e), mt = q.md.rusis, sl = e.sluoksnis, mr = raktas(e.meta?.rusis || e.meta?.tipas || e.meta?.paskirtis || ''), md = raktas(e.medz), pri = q.prielaida;
    switch (e.rusis) {
      case 'kolona': case 'sija': case 'santvara': case 'rysys': case 'siena': case 'perdanga': case 'pamatas': case 'polis': case 'rampa': case 'laiptai': {
        if (sl === 'aplinka') { D('APL-DAN', 'Kietosios dangos sklype', q.A, 'm2', 'elementai', 'aplinkos elementų plotas', [e.id]); dang += q.A; break; }
        if (e.rusis === 'siena' && sl === 'vidus') { pertvS += q.A; pertvara(e, q, mr, md); break; }
        if (e.rusis === 'laiptai') laiptuN += q.n;
        if (e.rusis === 'perdanga') { perdS += q.A; if (virsuje(e)) stogoPlokste = true; }
        if (mt === 'plienas') {
          if (e.rusis === 'perdanga') { D('PLI-LAK', 'Profiliuotas laikantis plieno paklotas', q.A, 'm2', 'elementai', 'plokštės plotas', [e.id]); break; }
          const san = e.rusis === 'santvara' || e.rusis === 'rysys' || e.meta?.santvara; D(san ? 'PLI-SAN' : e.rusis === 'laiptai' ? 'PLI-LAI' : 'PLI-KON', san ? 'Plieno santvaros ir ryšiai' : e.rusis === 'laiptai' ? 'Plieniniai laiptai' : 'Plieno karkasas (kolonos, sijos)', q.kg / 1000, 't', 'elementai', 'Σ(ilgis × profilio kg/m) × 1,00; jungtys 7 % – įkainyje', [e.id], pri);
          D('PLI-DAZ', 'Plieno antikorozinė danga', q.pr ? q.A : q.kg / 1000 * 22, 'm2', 'elementai', 'profilio perimetras × ilgis', [e.id], q.pr ? null : 'be profilio – 22 m²/t'); if (ap.nVirs + ap.nPoz > 1 && (!pramone || /priestat/.test(raktas(e.meta?.dalis)))) D('PLI-GAI', 'Plieno priešgaisrinė apsauga', q.pr ? q.A : q.kg / 1000 * 22, 'm2', 'elementai', 'dažomas plotas daugiaaukščiame karkase', [e.id], 'atsparumo klasė tikslinama projekte');
          break;
        }
        if (mt === 'mediena') { D('MED-KLI', 'Klijuotos medienos ir CLT konstrukcijos', q.V * (1 - (e.meta?.tuscias || 0)), 'm3', 'elementai', e.meta?.tuscias ? 'tik laikantis medžio sluoksnis: matmenys × (1 − tuščia dalis)' : 'tūris iš elemento matmenų', [e.id]); break; }
        if (mt === 'muras') { D('MUR-LAI', 'Laikantis mūras', q.A, 'm2', 'elementai', 'sienos ilgis × aukštis', [e.id]); break; }
        if (surenkama(e)) { D('SUR-PER', 'Surenkamos kiaurymėtos perdangos plokštės', q.A, 'm2', 'elementai', 'plokštės plotas', [e.id]); break; }
        if (mt === 'aliuminis') { D('FAS-LAM', kainynas['FAS-LAM'].pav, q.A, 'm2', 'elementai', 'metalinių ekranų plotas', [e.id]); break; }
        if (mt === 'stiklas') { D('FAS-STI', 'Stiklo ir aliuminio fasado sistema', q.A, 'm2', 'elementai', 'stiklinių sienų plotas', [e.id]); break; }
        // gelžbetonis (arba nenurodyta medžiaga)
        let r = e.rusis; if (r === 'perdanga' && (e.meta?.grindys || /grunt|grind/.test(mr + ' ' + md)) ) r = 'grindys';
        const V = q.V * (e.meta?.tuscias ? 1 - e.meta.tuscias : 1), kl = q.md.klase || 'C30', [kod, pav] = BET[r];
        D(kod, `${pav}, betonas ${kl}`, V, 'm3', 'elementai', r === 'polis' ? 'π·d²/4 × ilgis × kiekis' : 'elemento matmenys (plotas be angų × storis)', [e.id], mt === 'kita' ? 'medžiaga neatpažinta – imtas gelžbetonis' : null, kl); arm(r, V, e.id);
        if (r === 'kolona') klo('KLO-VER', 'Vertikalūs klojiniai', q.P * q.L, e.id); else if (r === 'siena') { klo('KLO-VER', 'Vertikalūs klojiniai', q.A * 2, e.id); sienPav += q.A * 2; }
        else if (r === 'perdanga') klo('KLO-HOR', 'Perdangų klojiniai su pastoliais', q.A + (e.storis || 0.2) * q.P * q.n, e.id); else if (r === 'sija' || r === 'santvara' || r === 'rysys') klo('KLO-HOR', 'Perdangų klojiniai su pastoliais', e.dydis ? (2 * (e.dydis[2] || 0.5) + Math.min(e.dydis[0], e.dydis[1])) * q.L : q.P * 0.75 * q.L, e.id);
        else if (r === 'rampa') klo('KLO-HOR', 'Perdangų klojiniai su pastoliais', q.A, e.id); else if (r === 'pamatas') { klo('KLO-PAM', 'Pamatų klojiniai', e.kontura ? q.P * (e.storis || 1) * q.n : q.P * (e.dydis?.[2] || 0.5) * q.n, e.id); if (q.vieno.A > ap.uzstatymas * 0.5) plokstePam = true; stulpKas += q.vieno.A > ap.uzstatymas * 0.5 ? q.V : q.V * 1.8; }
        break;
      }
      case 'pertvara': pertvS += q.A; pertvara(e, q, mr, md); break;
      case 'durys': { durysN += q.n; const k = durys(e); if (k) D(k, { 'DUR-LAU': 'Lauko ir įėjimo durys', 'DUR-GAI': 'Priešgaisrinės durys', 'DUR-BUT': 'Butų įėjimo durys', 'DUR-VID': 'Vidaus durys' }[k], q.n, 'vnt', 'elementai', 'durų elementų skaičius', [e.id]); break; }
      case 'langas': if (e.meta?.sviesstogis || e.meta?.tinklinisKupolas) { D('STO-STI', kainynas['STO-STI'].pav, e.meta.plotas || q.A, 'm2', 'elementai', 'stiklinės dangos plotas', [e.id]); break; } if (e.meta?.sistema || e.meta?.santvarineOda) { const A = e.meta.plotas || q.A; tipoFas += A; D('FAS-STI', kainynas['FAS-STI'].pav, A, 'm2', 'elementai', 'stiklinio apvalkalo plotas', [e.id]); break; } langS += q.A; D('FAS-LAN', 'Langai ir vitrinos', q.A, 'm2', 'elementai', 'plotis × aukštis', [e.id]); break;
      case 'vartai': { const w = Math.max(e.dydis?.[0] || 3, e.dydis?.[1] || 0); const [k, p] = /lektuv|orlaiv|angar/.test(mr + ' ' + raktas(e.meta?.pav)) || w > 12 ? ['VAR-ORL', 'Orlaivių / didieji hangaro vartai'] : /slank|stumd/.test(mr) ? ['VAR-SLA', 'Slankūs vartai'] : ['VAR-SEK', 'Sekciniai pramoniniai vartai su automatika']; D(k, p, q.A, 'm2', 'elementai', 'plotis × aukštis × kiekis', [e.id]); break; }
      case 'kranas': D('IRA-KRA', 'Tiltinis kranas su bėgiais', (e.meta?.keliamoji || 5) * q.n, 't', 'elementai', 'keliamoji galia × kiekis', [e.id], e.meta?.keliamoji ? null : 'keliamoji galia nenurodyta – imta 5 t'); break;
      case 'baseinas': D('IRA-BAS', 'Baseinas su apdaila, vandens ruošimu ir įranga', q.vieno.A * q.n, 'm2', 'elementai', 'vandens paviršiaus plotas', [e.id]); stulpKas += q.V * 1.3; break;
      case 'krosnis': D('IRA-KRO', 'Pirties krosnys ir garo generatoriai', (e.meta?.kW || 12) * q.n, 'kW', 'elementai', 'galia × kiekis', [e.id], e.meta?.kW ? null : 'galia nenurodyta – imta 12 kW'); break;
      case 'suolas': D('IRA-SUO', 'Pirčių suolai ir gultai', q.vieno.A * q.n, 'm2', 'elementai', 'ilgis × gylis', [e.id]); break;
      case 'vieta': D('PAR-VIE', 'Stovėjimo vietų ženklinimas ir atitvarai', q.n, 'vnt', 'elementai', 'stovėjimo vietų skaičius', [e.id]); break;
      case 'medis': D('APL-MED', 'Medžiai su sodinimu', q.n, 'vnt', 'elementai', 'medžių skaičius', [e.id]); break;
      case 'sviestuvas': if (sl === 'aplinka') D('APL-SVI', 'Lauko šviestuvai', q.n, 'vnt', 'elementai', 'šviestuvų skaičius', [e.id]); break; // vidaus šviestuvai – ELE-VID įkainyje
      case 'iranga': { if (e.meta?.sistema && e.meta.plotas > 0) break; if (/stogel/.test(raktas(e.meta?.paskirtis))) { dek('n', 'įėjimo stogeliai', q.n); break; } if (/vedinimo/.test(raktas(e.meta?.paskirtis))) break; const t = mr + ' ' + raktas(e.modelis) + ' ' + raktas(e.meta?.pav) + ' ' + raktas(e.meta?.dalis); if (/krov.*(ramp|tilt)|leveler|prieplauk/.test(t)) D('IRA-RAM', 'Krovos rampos su išlyginimo tilteliu', q.n, 'vnt', 'elementai', 'kiekis', [e.id]); else if (/eskal|escal/.test(t)) D('LIF-ESK', 'Eskalatoriai', q.n, 'vnt', 'elementai', 'kiekis', [e.id]); else if (e.modelis === 'saules-stogine' && e.meta?.kW > 0) D('IRA-SAU', kainynas['IRA-SAU'].pav, e.meta.kW * q.n, 'kW', 'elementai', 'Σ stoginių galia', [e.id]); else if (/stelaz/.test(t)) D('IRA-STE', 'Sandėlio stelažai', q.n, 'vnt', 'elementai', 'kiekis', [e.id]); else nep(e, q); break; }
      case 'baldas': D('BAL', 'Baldai ir laisva įranga', q.n, 'vnt', 'elementai', 'baldų elementų skaičius', [e.id]); break;
      case 'liftas': case 'automobilis': case 'zmogus': case 'zenklas': case 'vamzdis': case 'ortakis': case 'kabelis': case 'skydas': break; // liftai ir tinklai skaičiuojami inžinerijoje
      default: nep(e, q);
    }
  }
  function virsuje(e) { const z = (e.pos?.[2] ?? 0) + (e.storis || 0); return z > virsZ - 0.6; }
  function nep(e, q) { const v = irangosVieta(e); dek(v.kur, v.pav, q.n); }
  function pertvara(e, q, mr, md) {
    if (e.meta?.skarda) return; // parapeto skarda – parapeto kainoje
    const tur = e.meta?.turekla || /turekl/.test(mr + ' ' + raktas(e.meta?.pav)) || /parapet|aptvar/.test(raktas(e.meta?.dalis)) || e.meta?.parapetas;
    if (tur && !['betonas', 'muras'].includes(q.md.rusis)) { D('FAS-TUR', kainynas['FAS-TUR'].pav, q.A, 'm2', 'elementai', 'ilgis × aukštis', [e.id]); return; }
    if (!/stikl/.test(md + ' ' + mr)) sienPav += q.A * 2;
    const t = md + ' ' + mr; const [k, p] = /stikl/.test(t) ? ['PER-STI', 'Stiklinės pertvaros'] : q.md.rusis === 'betonas' ? ['PER-MUR', 'Mūrinės ir betoninės pertvaros'] : q.md.rusis === 'muras' ? ['PER-MUR', 'Mūrinės ir betoninės pertvaros'] : /tarpbut|but/.test(t) ? ['PER-BUT', 'Pertvaros tarp butų (garsą izoliuojančios)'] : ['PER-GKP', 'Gipso kartono pertvaros']; D(k, p, q.A, 'm2', 'elementai', 'ilgis × aukštis', [e.id]); }

  // ----- Trūkstami laikantys sluoksniai: kad kiekis nedingtų tyliai -----
  const laukta = ap.bendras - (plokstePam ? (ap.aukstai[0]?.S || 0) : 0), turima = perdS, bent = laukta * 0.85;
  if (turima < bent) { const A = laukta - turima, t = 0.22; if (ap.nVirs + ap.nPoz === 1) { D('BET-GRI', 'Grindų plokštė ant grunto, betonas C30', A * 0.2, 'm3', 'aukštai', 'aukšto plotas be plokštės elemento × 0,20 m', [], 'grindų plokštės modelyje nėra – imta 0,20 m', 'C30'); arm('grindys', A * 0.2); } else { D('BET-PER', 'Perdangos, betonas C30', A * t, 'm3', 'aukštai', 'aukštų plotas be perdangos elemento × 0,22 m', [], 'daliai aukštų perdangos elemento nėra – imta 0,22 m', 'C30'); arm('perdanga', A * t); D('KLO-HOR', 'Perdangų klojiniai su pastoliais', A, 'm2', 'aukštai', 'aukštų plotas be perdangos elemento', []); } radiniai.push({ lygis: 'info', kodas: 'perdanga-prielaida', tekstas: `${f(A, 0)} m² aukštų modelyje neturi perdangos elemento – kiekyje imta prielaida.`, vieta: 'kiekiai' }); }
  if (!ap.aikstele && !S('BET-PAM') && !S('POL-GRE') && ap.uzstatymas) { const t = Math.min(2.5, 0.3 + 0.05 * (ap.nVirs + ap.nPoz)); D('BET-PAM', 'Pamatai, betonas C30', ap.uzstatymas * t, 'm3', 'aukštai', 'užstatymo plotas × (0,3 + 0,05·aukštai) m', [], 'pamato modelyje nėra – imta plokštė', 'C30'); arm('pamatas', ap.uzstatymas * t); stulpKas += ap.uzstatymas * t; radiniai.push({ lygis: 'ispejimas', kodas: 'pamato-nera', tekstas: 'Modelyje nėra pamatų elementų – kiekis paimtas iš prielaidos.', vieta: 'kiekiai' }); }
  const laipBr = inz.rodikliai.laiptiniuAukstai; if (!laiptuN && laipBr && ap.nVirs > 1) { const V = laipBr * 1.9; D('BET-LAI', 'Laiptai, betonas C30', V, 'm3', 'branduoliai', 'laiptinės × aukštai × 1,9 m³', [], 'laiptų elementų nėra – 1,9 m³ laiptatakių aukštui', 'C30'); arm('laiptai', V); laiptuN = laipBr; }
  if (laiptuN) D('LAI-TUR', 'Laiptų turėklai', laiptuN * 7, 'm', 'elementai', 'laiptatakiai aukštui × 7 m', [], '7 m turėklo aukštui');

  // ----- Žemės darbai -----
  const isk = ap.aukstai.filter((a) => a.pozeminis).reduce((s, a) => s + a.Sb * a.h, 0), gylis = Math.max(0, -zemZ), Pp = ap.aukstai[0]?.pozeminis ? ap.aukstai[0].P : 0;
  D('ZEM-KAS', 'Grunto kasimas ir išvežimas', isk * 1.1 + stulpKas * 1.05 + ap.uzstatymas * 0.3, 'm3', 'aukštai', 'požeminis tūris × 1,10 + pamatų tūris su šlaitais + 0,30 m po pastatu', S('BET-PAM') ? [...(sar.get('BET-PAM|C30')?.isSet || [])] : [], '1,10 – darbo erdvė');
  if (!uzpilas) D('ZEM-UZP', 'Užpylimas ir sutankintas pagrindas', isk * 0.1 + ap.uzstatymas * 0.3, 'm3', 'aukštai', 'darbo erdvė + 0,30 m pagrindas po pastatu');
  if (gylis > 3.4) D('ZEM-SPR', 'Iškasos sutvirtinimas (įlaidinė ar gręžtinių polių sienelė)', Pp * gylis * 1.35, 'm2', 'aukštai', 'požemio perimetras × gylis × 1,35 (įgilinimas)', [], 'be geologijos; sekliai iškasai galimi šlaitai');
  if (isk) { D('PAM-HID', 'Požeminės dalies hidroizoliacija ir šiltinimas', ap.sienosPozem + ap.aukstai[0].Sb, 'm2', 'aukštai', 'požeminių sienų plotas + dugno plotas'); { const poz = ap.aukstai.filter((o) => o.nr < 0).sort((x, y) => y.nr - x.nr)[0], ant = ap.aukstai.filter((o) => o.nr >= 0).sort((x, y) => x.nr - y.nr)[0], A = poz ? poz.Sb - (ant?.Sb || 0) : 0; if (poz && A > poz.Sb * 0.05) D('PAM-HID', 'Požeminės dalies hidroizoliacija ir šiltinimas', A, 'm2', 'aukštai', 'viršutinio požeminio aukšto kontūras − virš jo stovinčio pastato kontūras (plokštė po gruntu ar kiemu)'); } const yra = (m.elementai || []).some((e) => e.rusis === 'siena' && ap.pagalId.get(e.aukstas)?.pozeminis && Math.max(...(e.dydis || [0])) > Pp / 8); if (!yra) { D('BET-SIE', 'Sienos ir branduoliai, betonas C30', ap.sienosPozem * 0.3, 'm3', 'aukštai', 'požemio perimetras × aukštis × 0,30 m', [], 'rūsio sienų elementų nėra – imta 0,30 m', 'C30'); arm('siena', ap.sienosPozem * 0.3); D('KLO-VER', 'Vertikalūs klojiniai', ap.sienosPozem * 2, 'm2', 'aukštai', 'rūsio sienos iš abiejų pusių'); } }

  // ----- Fasadai, langai, stogas -----
  let liko = langS, likoS = isorS, fasAkl = 0; // išorinės sienos, kurių apdaila jau suskaičiuota iš sienų elementų
  for (const x of ap.fas) {
    if (x.kodas === 'FAS-TUR' && !x.oda) { const ht = x.f.param?.aukstis > 0 ? x.f.param.aukstis : 1.1, il = x.ilgis || 0; D(x.kodas, x.pav, il * ht, 'm2', 'fasadai', `kraštų ilgis × turėklo aukštis ${f(ht, 1)} m`, [x.f.id], x.f.param?.aukstis > 0 ? null : 'turėklo aukštis 1,1 m'); continue; }
    if (['FAS-STI', 'FAS-DVI', 'FAS-LAM', 'FAS-TUR'].includes(x.kodas)) { D(x.kodas, x.pav, x.S, 'm2', 'fasadai', x.oda ? 'lenktos odos ar kupolo plotas' : 'kraštų ilgis × aukštų aukštis', x.oda || [x.f.id], x.zinomas ? null : 'fasado sistema neatpažinta'); continue; }
    const g = langS > 0 ? Math.min(liko, x.S) : x.S * x.stiklas; if (langS > 0) liko -= g; else D('FAS-LAN', 'Langai ir vitrinos', g, 'm2', 'fasadai', x.isGeometrijos ? 'Σ langų plotas su rėmais iš fasado sistemos geometrijos' : 'fasado plotas × stiklo dalis', [x.f.id], x.prielaidaStiklui ? `stiklo dalis ${f(x.stiklas * 100, 0)} % – numatyta sistemai` : null);
    const vart = S('VAR-SEK') + S('VAR-SLA') + S('VAR-ORL'); const ak0 = Math.max(0, x.S - g - (x === ap.fas[0] ? vart : 0)), jau = Math.min(likoS, ak0), ak = ak0 - jau; likoS -= jau; fasAkl += ak; if (ak > ak0 * 0.05) D(x.kodas, x.pav, ak, 'm2', 'fasadai', jau ? 'fasado plotas be langų, vartų ir sienų, suskaičiuotų iš elementų' : 'fasado plotas be langų ir vartų', [x.f.id], x.zinomas ? null : 'fasado sistema neatpažinta – imtas vėdinamas fasadas'); if (!['FAS-DAU'].includes(x.kodas) && ap.zKat.parkingas?.S !== ap.bendras) { const yra = sienosUzFasado(m, x.auk) * x.S, pg = Math.max(0, ak - yra); if (pg > x.S * 0.02) D('FAS-PAG', 'Fasado pagrindo siena (mūras ar karkasas) po apdaila', pg, 'm2', 'fasadai', 'aklinų fasado dalių plotas − modelyje jau esančios išorinės sienos', [x.f.id], 'sienų už apdailos modelyje nėra'); } }
  if (!ap.aikstele && !ap.fas.length && ap.visasFas && !tipoFas && !isorS) { D('FAS-VED', 'Vėdinamas fasadas, kompozito ar keramikos plokštės', ap.visasFas * 0.65, 'm2', 'aukštai', 'perimetras × aukštis × 0,65', [], 'fasadas modelyje neaprašytas'); D('FAS-LAN', 'Langai ir vitrinos', ap.visasFas * 0.35, 'm2', 'aukštai', 'perimetras × aukštis × 0,35', [], 'fasadas modelyje neaprašytas'); radiniai.push({ lygis: 'ispejimas', kodas: 'fasado-nera', tekstas: 'Fasadas modelyje neaprašytas – kiekiai pagal prielaidą.', vieta: 'fasadai' }); }
  const sm = raktas(m.stogas?.medz) + ' ' + raktas(m.stogas?.rusis), [sk, sp] = /stikl/.test(sm) ? ['STO-STI', 'Stiklinis stogas'] : /daugiasl|sumust|sandwich|skard|plien/.test(sm) ? ['STO-DAU', 'Stogas iš daugiasluoksnių plokščių'] : /parking|vaziuoj/.test(sm) || m.stogas?.rusis === 'aikstele' || ap.zKat.parkingas?.S === ap.bendras ? ['STO-PAR', 'Eksploatuojamas parkingo stogas (hidroizoliacija, danga)'] : /zal|veget/.test(sm) ? ['STO-ZAL', 'Apželdintas stogas'] : ['STO-PLO', 'Plokščias stogas (šiltinimas, hidroizoliacija)'];
  const stS = [...stog.values()].reduce((x, q) => x + q.A, 0), pilnas = stS > ap.stogas * 0.5;
  if (!tipoStogas) for (const [k, q] of stog) D(k, kainynas[k].pav, q.A, 'm2', 'elementai', 'stogo dangos elementų plotas', q.is, q.p);
  if (!tipoStogas && !pilnas && !ap.aikstele) { const pak = ap.stogoPakopos, virs = Math.max(0, ap.stogas - pak); const zel = sk === 'STO-PLO' ? Math.min(zelS, virs + pak) : 0, zV = Math.min(zel, virs), zP = zel - zV; // želdinti plotai – ne antras sluoksnis, o vietoj plokščio stogo
    if (zel > 1) D('STO-ZAL', kainynas['STO-ZAL'].pav, zel, 'm2', 'elementai', 'želdinio sluoksnio ant stogo plotas', zelIs); if (virs - zV > 1) D(sk, sp, virs - zV, 'm2', 'stogas', zV > 1 ? 'viršutinio aukšto kontūras / cos(nuolydis) − želdinta dalis' : 'viršutinio aukšto kontūras / cos(nuolydis)', []); if (pak - zP > 1) D('STO-TER', 'Terasų ir pakopų stogai', pak - zP, 'm2', 'aukštai', zP > 1 ? 'aukšto kontūras − virš jo esančio aukšto kontūras − želdinta dalis' : 'aukšto kontūras − virš jo esančio aukšto kontūras'); }

  // Tipo modulis pakreiptą stogą duoda vienu gaubtu be gegnių: jų medieną pridedame, kad nedingtų tyliai
  { const gaubt = (m.elementai || []).filter((e) => vaidmuo(e) === 'stogas' && /^p-stogas-/.test(e.modelis || '') && (e.dydis?.[2] || 0) >= 0.4), yra = (m.elementai || []).some((e) => /gegn|ilgin/.test(raktas(e.meta?.dalis)) && medziaga(e.medz).rusis === 'mediena'); if (gaubt.length && !yra) { const A = gaubt.reduce((s, e) => s + stogoPlotas(e).A, 0); D('MED-KLI', 'Klijuotos medienos ir CLT konstrukcijos', A * 0.03, 'm3', 'elementai', 'pakreipto stogo plotas × 0,030 m³/m² (gegnės 75×250 kas 0,9 m ir ilginiai 75×150 kas 1,2 m)', gaubt.map((e) => e.id), 'pakreipto stogo gegnių ir ilginių modelyje nėra – imta 0,030 m³ iš 1 m² stogo'); radiniai.push({ lygis: 'info', kodas: 'gegnes-prielaida', tekstas: `Pakreipto stogo (${f(A, 0)} m²) gegnės ir ilginiai modelyje neparodyti – į sąmatą įtraukta prielaida ${f(A * 0.03, 1)} m³ medienos, konstruktorius neskaičiavo.`, vieta: 'stogas' }); } }

  // ----- Vidus iš zonų -----
  // Atviros zonos sienų neturi: apdailos negali būti daugiau, negu modelyje yra sienų paviršių
  const uzdara = (k) => /PLY|SAU|GAR/.test(KATEGORIJOS[k].sienos), sumS = (kur) => Object.entries(ap.zKat).reduce((s, [k, q]) => s + (KATEGORIJOS[k].sienos && kur(k) ? q.sienos : 0), 0);
  const uzdS = sumS(uzdara), atvS = sumS((k) => !uzdara(k)), yraS = sienPav + isorS + fasAkl, riba = pertvS > 0 && atvS > 0 && uzdS + atvS > yraS ? Math.max(0, yraS - uzdS) / atvS : 1;
  const sieV = (k) => ap.zKat[k].sienos * (uzdara(k) ? 1 : riba);
  for (const [k, q] of Object.entries(ap.zKat)) { const c = KATEGORIJOS[k], pp = q.prielaida ? 'dalis ploto neturi zonų – pagal aukšto paskirtį' : null;
    if (c.grindys) D(c.grindys, kainynas[c.grindys].pav, q.S, 'm2', 'zonos', 'zonų plotas pagal paskirtį', q.is, pp); if (c.lubos) D(c.lubos, kainynas[c.lubos].pav, q.S, 'm2', 'zonos', 'zonų plotas pagal paskirtį', q.is, pp);
    if (c.sienos && q.sienos) D(c.sienos, kainynas[c.sienos].pav, sieV(k), 'm2', 'zonos', riba < 1 && !uzdara(k) ? `zonų perimetras × (aukštis − 0,4 m) × ${f(riba, 2)} – tik ten, kur modelyje yra sienos` : 'zonų perimetras × (aukštis − 0,4 m)', q.is, pp); }
  if (!pertvS) { const vid = Object.entries(ap.zKat).filter(([k]) => !['parkingas', 'balkonas'].includes(k)).reduce((s, [, q]) => s + q.sienos, 0), isor = ap.aukstai.filter((a) => !a.zonos.every((z) => z.k === 'parkingas')).reduce((s, a) => s + a.P * Math.max(0, a.h - 0.4), 0); let A = Math.max(0, (vid - isor) / 2); const gy = ap.zKat.butas; let papild = 0; if (gy) papild = gy.S * 0.9; if (A + papild > 1) { if (gy) { D('PER-BUT', 'Pertvaros tarp butų (garsą izoliuojančios)', A, 'm2', 'zonos', '(zonų perimetrai − išorinis perimetras) / 2 × aukštis', gy.is, 'pertvarų elementų nėra'); D('PER-GKP', 'Gipso kartono pertvaros', papild, 'm2', 'zonos', 'butų plotas × 0,9 m²/m²', gy.is, 'vidinės butų pertvaros – 0,9 m² vienam m² ploto'); } else D('PER-GKP', 'Gipso kartono pertvaros', A, 'm2', 'zonos', '(zonų perimetrai − išorinis perimetras) / 2 × aukštis', [], 'pertvarų elementų nėra'); } }
  if (!durysN && !ap.aikstele) { const z = ap.zonos.filter((x) => !['parkingas', 'balkonas', 'sachta', 'atriumas', 'tuscia'].includes(x.k)), bt = inz.rodikliai.butai; if (bt) { D('DUR-BUT', 'Butų įėjimo durys', bt, 'vnt', 'zonos', 'butų skaičius', ap.zKat.butas?.is); D('DUR-VID', 'Vidaus durys', bt * 4, 'vnt', 'zonos', 'butai × 4', ap.zKat.butas?.is, '4 durys butui'); } const kt = z.filter((x) => x.k !== 'butas').length; D('DUR-VID', 'Vidaus durys', Math.ceil(kt * 1.5), 'vnt', 'zonos', 'zonos × 1,5', [], 'durų elementų nėra'); if (laipBr) D('DUR-GAI', 'Priešgaisrinės durys', laipBr * 2, 'vnt', 'branduoliai', 'laiptinės × aukštai × 2', [], 'durų elementų nėra'); D('DUR-LAU', 'Lauko ir įėjimo durys', Math.max(2, Math.round((ap.aukstai.find((a) => a.nr === 0)?.P || 40) / 40)), 'vnt', 'aukštai', 'pirmo aukšto perimetras / 40 m, ne mažiau 2', [], 'durų elementų nėra'); }

  // ----- Aplinka ir inžinerija -----
  const lauk = Math.max(0, ap.sklypas - ap.uzstatymas - dang); if (ap.sklypas && lauk > 0) {
    // tipas jau nupiešė privažiavimus ir aikšteles – likęs sklypas yra veja; kitaip kietos dangos dalis – prielaida, iš jos atimama tai, kas nupiešta
    const kiet = aiksteles ? 0 : Math.max(0, (ap.sklypas - ap.uzstatymas) * 0.45 - dang), vej = lauk - kiet;
    if (kiet > 0) D('APL-DAN', 'Kietosios dangos sklype', kiet, 'm2', 'sklypas', '(sklypas − užstatymas) × 0,45 − nupieštos dangos', [], 'dangų dalis 45 %'); if (vej > 0) D('APL-VEJ', 'Veja ir želdiniai', vej, 'm2', 'sklypas', 'sklypas − užstatymas − kietosios dangos', [], aiksteles ? null : 'želdinių dalis 55 %'); }
  for (const q of inz.kiekiai) D(q.kodas, q.pav, q.kiekis, q.vnt, q.saltinis, q.formule, q.is, q.prielaida ? 'projektinis rodiklis' : null);
  radiniai.push(...irangosPastabos(nepanaudota));
  const eil = [...sar.values()].map(({ isSet, saltSet, ...q }) => ({ ...q, kiekis: apv(q.kiekis, q.vnt), saltinis: [...saltSet].join(' + '), is: [...isSet] })).filter((q) => q.kiekis > 0);
  const tv = Object.keys(kainynas); eil.sort((a, b) => tv.indexOf(a.kodas) - tv.indexOf(b.kodas) || String(a.variantas).localeCompare(String(b.variantas)));
  return { eilutes: eil, radiniai };
}
