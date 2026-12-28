// Inžinerijos sistemų preliminarus dydžių parinkimas iš modelio. Kiekviena eilutė – formulė, dydžiai ir pagrindas.
// Būklė: 'skaiciuota' – iš modelio pagal formulę; 'prielaida' – įvestas projektinis rodiklis, tikslinamas projekte.
import { liftuSuvestine, liftuTekstas } from './liftai.js';
import { santechnika } from './iranga.js';
import { KATEGORIJOS } from './paskirtys.js';
import { raktas, matuok } from './matas.js';

/** Dalį (zonoms padalytų) liftų – sveikais skaičiais, kurių suma nepakinta (didžiausių liekanų būdas). */
export const sveikai = (N) => { const v = N.map((x) => Math.floor(x + 1e-9)), liko = Math.round(N.reduce((a, b) => a + b, 0)) - v.reduce((a, b) => a + b, 0); N.map((x, i) => [x - v[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(0, liko)).forEach(([, i]) => v[i]++); return v; };
const f = (x, d = 0) => (Number.isFinite(x) ? x.toLocaleString('lt-LT', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '–');
const virsun = (x, eil) => eil.find((e) => e >= x - 1e-9) ?? eil[eil.length - 1];
export const TRAFO = [100, 160, 250, 400, 630, 1000, 1600, 2000, 2500]; // kVA, standartinė eilė
export const LIFTO_GREICIAI = [1, 1.6, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10];

/** Rytinio piko (up-peak) lifto ciklas – Barney ir dos Santos formulė. N – aptarnaujami aukštai, P – žmonės kabinoje, h – aukšto aukštis, v – greitis. */
export function liftoCiklas(N, P, h, v, expr = 0) {
  const S = N * (1 - (1 - 1 / N) ** P); let H = N; for (let i = 1; i < N; i++) H -= (i / N) ** P;
  const ts = 2 * 3.5 + 1.2 + h / v * 0.35 + 1.5, tp = 1.2; // durys (atid.+užd.), įsibėgėjimas ir stabdymas, laukimas; įlipimas žmogui
  const RTT = 2 * H * h / v + 2 * expr / v + (S + 1) * ts + 2 * P * tp;
  return { S, H, RTT, P };
}

export function inzinerija(m, ap) {
  const sis = {}, kiekiai = [], radiniai = [];
  const sk = (id, pav) => (sis[id] = { id, pav, eilutes: [], pastaba: 'Preliminarus parinkimas – neperžiūrėta specialisto' });
  const E = (s, kodas, pav, reiksme, vnt, formule, dydziai, pagrindas, bukle = 'skaiciuota') => { s.eilutes.push({ kodas, pav, reiksme, vnt, formule, dydziai, pagrindas, bukle }); return reiksme; };
  const Q = (kodas, pav, kiekis, vnt, formule, prielaida = true, is = []) => { if (kiekis > 0) kiekiai.push({ kodas, pav, kiekis, vnt, saltinis: 'inžinerija', formule, prielaida, is }); };
  const Z = Object.entries(ap.zKat).map(([k, v]) => ({ k, ...KATEGORIJOS[k], S: v.S, n: v.n, is: v.is }));
  // Žmonių skaičius – tas pats, kurį rodo tipas (bokštui – visų, namui – gyventojų); kitur – plotas / m² žmogui
  const zm0 = (z) => (z.zm > 0 ? z.S / z.zm : 0), tipoZm = m.skaiciavimai?.zmones || 0, dalis_ = (t) => Z.reduce((s, z) => s + (t(z) ? zm0(z) : 0), 0), tinka = (k) => (k > 0.4 && k < 2.5 ? k : 1), kVisi = tipoZm && m.tipas === 'bokstas' ? tinka(tipoZm / dalis_(() => true)) : 1, kGyv = tipoZm && m.tipas === 'daugiabutis' ? tinka(tipoZm / dalis_((z) => z.gyv)) : 1;
  const zm = (z) => zm0(z) * kVisi * (z.gyv ? kGyv : 1), zmones = Z.reduce((s, z) => s + (z.gyv ? 0 : zm(z)), 0), gyv = Z.filter((z) => z.gyv).reduce((s, z) => s + zm(z), 0), visi = zmones + gyv;
  const butai = ap.zonos.filter((z) => z.k === 'butas'), butoIds = new Set(butai.map((z) => (z.pav.match(/\d+[-/.]\d+|\d+/) || [z.id])[0])), butuId = new Set(ap.zonos.map((z) => z.z?.butas).filter(Boolean)), nButu = butuId.size || (butai.length ? Math.max(1, m.meta?.butu || butoIds.size) : 0);
  const vb = (z) => /viesb/.test(raktas(`${z.z?.paskirtis || ''} ${z.pav || ''}`)), yraVb = butai.some(vb), numeriai = butai.filter((z) => vb(z) || (yraVb && z.z?.paskirtis === 'kambarys')), gyvButai = butuId.size ? nButu : Math.max(0, nButu - numeriai.length); // numeriai – ne butai: kita norma ir kitos sistemos
  const el = m.elementai || [], kiek = (t) => el.filter(t).reduce((s, e) => s + matuok(e).n, 0), ids = (t) => el.filter(t).map((e) => e.id);
  const arEV = (e) => e.rusis === 'vieta' && !!(e.meta?.ev || /(^|[^a-z])ev([^a-z]|$)|ikrov|elektromob/.test(raktas(`${e.meta?.tipas || ''} ${e.meta?.rusis || ''} ${e.modelis || ''}`)));
  const vietos = kiek((e) => e.rusis === 'vieta'), ev = kiek(arEV), sildoma = Z.filter((z) => z.ti != null && z.ti >= 10).reduce((s, z) => s + z.S, 0);
  const parkS = ap.zKat.parkingas?.S || 0, parkPoz = ap.zonos.filter((z) => z.k === 'parkingas' && z.au?.pozeminis).reduce((s, z) => s + z.S, 0), aukstas = ap.H, pramS = Z.filter((z) => z.pramone).reduce((s, z) => s + z.S, 0);
  const virsutinis = ap.aukstai.length ? Math.max(...ap.aukstai.map((a) => a.z)) : 0;

  // ---------- Šildymas ir vėsinimas ----------
  const s1 = sk('sildymas', 'Šildymas ir vėsinimas');
  const te = -23, ti = sildoma ? Z.filter((z) => z.ti != null && z.ti >= 10).reduce((s, z) => s + z.S * z.ti, 0) / sildoma : 0;
  const silFas = ap.fas.filter((x) => x.U != null); let UA = 0, stiklo = 0;
  for (const x of silFas) { const g = x.S * x.stiklas; stiklo += g; UA += (x.S - g) * x.U + g * x.Ug; }
  const dalis = ap.bendras ? Math.min(1, sildoma / ap.bendras) : 0, pram_ = pramS > ap.bendras * 0.5, Ust = pram_ ? 0.15 : nButu ? 0.1 : 0.11, Ugr = pram_ ? 0.18 : nButu ? 0.12 : 0.14; if (dalis > 0) UA += (silFas.length ? ap.neaprasytasFas * 0.2 : 0) + (ap.stogas * Ust + ap.uzstatymas * Ugr) * Math.min(1, dalis * 1.2);
  const oras = Z.reduce((s, z) => s + z.oras * z.S, 0), eta = 0.8, dT = ti - te;
  let Qsil = 0, Qv = 0, Qi = 0;
  if (sildoma > 0) {
    Qi = E(s1, 'pastato-nuostoliai', 'Šilumos nuostoliai per atitvaras', UA * 1.1 * dT / 1000, 'kW', 'Φ = Σ(U·A)·1,1·(θi − θe) / 1000', [['Σ(U·A)', f(UA) + ' W/K'], ['1,1', 'ilginių tiltelių atsarga'], ['θi', f(ti, 1) + ' °C'], ['θe', te + ' °C']], 'LST EN 12831-1 principas; U – A++ vertės, STR 2.01.02:2016 6 lentelė; θe = −23 °C – prielaida', 'prielaida');
    Qv = E(s1, 'vedinimo-siluma', 'Vėdinimo oro šildymas po rekuperacijos', 0.34 * oras * (1 - eta) * dT / 1000, 'kW', 'Φv = 0,34·V·(1 − η)·(θi − θe) / 1000', [['V', f(oras) + ' m³/h'], ['η', f(eta, 2)]], 'fizikinė formulė; η – STR 2.01.02:2016 1 lentelė (A++)', 'prielaida');
    const basA = ap.zKat.baseinas ? el.filter((e) => e.rusis === 'baseinas').reduce((s, e) => s + matuok(e).vieno.A * matuok(e).n, 0) : 0;
    const Qb = basA ? E(s1, 'baseino-siluma', 'Baseino vandens šildymas (garavimas ir papildymas)', basA * 0.25, 'kW', 'Φb = A·250 W/m²', [['A', f(basA, 1) + ' m²']], 'prielaida – tikslinama pagal VDI 2089', 'prielaida') : 0;
    const Qkv = E(s1, 'karsto-vandens-galia', 'Karšto vandens ruošimas', gyv * 0.9 + zmones * 0.12 + (ap.zKat.persirengimas ? 60 : 0), 'kW', 'Φkv = gyventojai·0,9 + lankytojai·0,12 + dušų grupė', [['gyventojai', f(gyv)], ['lankytojai ir darbuotojai', f(zmones)]], 'prielaida', 'prielaida');
    Qsil = E(s1, 'silumos-galia', 'Šilumos punkto galia', Qi + Qv + Qb + Qkv * 0.5, 'kW', 'Φ = Φt + Φv + Φb + 0,5·Φkv', [['Φt', f(Qi) + ' kW'], ['Φv', f(Qv) + ' kW'], ['Φkv', f(Qkv) + ' kW']], 'suma; karštam vandeniui – kaupimas', 'prielaida');
    E(s1, 'savitoji-galia', 'Savitoji šildymo galia', Qsil * 1000 / sildoma, 'W/m²', 'Φ / A', [['A šildoma', f(sildoma) + ' m²']], 'kontrolinis dydis');
    // Viešbučio numeriai skaičiuojami kaip gyvenamosios patalpos, bet šildomi ir vėsinami konvektoriais, ne grindimis kaip butai
    const numS = numeriai.reduce((s, z) => s + z.S, 0), qNum = 25; // viešbučio „Apartamentai“ – taip pat numeriai
    const vesA = Z.filter((z) => z.vesa >= 20).reduce((s, z) => s + z.S, 0) + numS, Qves = (Z.filter((z) => z.vesa >= 20).reduce((s, z) => s + z.S * z.vesa, 0) + numS * qNum) / 1000, Qsaul = vesA ? stiklo * 0.25 * 350 * 0.45 / 1000 * Math.min(1, vesA / sildoma) : 0;
    const Qc = vesA ? E(s1, 'saltio-galia', 'Vėsinimo galia', (Qves + Qsaul) * 0.85, 'kW', 'Φc = (Σ(A·q) + Astiklo·g·I·k)·0,85', [['Σ(A·q)', f(Qves) + ' kW'], ...(numS ? [['viešbučio numeriai', `${f(numS)} m² × ${qNum} W/m² (prielaida)`]] : []), ['Astiklo', f(stiklo) + ' m²'], ['g', '0,25'], ['I', '350 W/m²'], ['k', '0,45 – vienu metu apšviesta dalis'], ['0,85', 'vienalaikiškumas']], 'supaprastinta pagal LST EN 16798-11 logiką; dydžiai – prielaida', 'prielaida') : 0;
    const maza = Qsil < 10; // kelioms mažoms patalpoms šilumos punktas ir vamzdynas nedaromi
    if (maza) E(s1, 'elektrinis-sildymas', 'Šildymas elektriniais šildytuvais', Qsil, 'kW', 'Φ < 10 kW', [['Φ', f(Qsil, 1) + ' kW']], 'poreikis per mažas atskiram šilumos punktui; šildytuvai – elektros instaliacijos dalyje', 'prielaida');
    else Q('INZ-SIL-PUN', 'Šilumos punktas', Qsil, 'kW', 'iš inžinerijos: šilumos punkto galia');
    const gyvS = Math.max(0, Z.filter((z) => z.gyv).reduce((s, z) => s + z.S, 0) - numS), koncS = Z.filter((z) => !z.gyv && !z.pramone && !z.pirtis && z.ti >= 15 && z.k !== 'laiptine').reduce((s, z) => s + z.S, 0) + numS;
    Q('INZ-SIL-GYV', 'Šildymo sistema butuose ir bendrose patalpose', gyvS, 'm2', 'butų plotas'); if (!maza) Q('INZ-SIL-KON', 'Šildymo ir vėsinimo sistema (ventiliatoriniai konvektoriai, vamzdynai)', koncS, 'm2', numS ? 'viešųjų patalpų ir viešbučio numerių plotas' : 'viešųjų patalpų plotas');
    Q('INZ-SIL-PRA', 'Pramoninių patalpų šildymas (oro šildytuvai)', pramS, 'm2', 'gamybos ir sandėlių plotas'); Q('INZ-SAL', 'Šalčio gamyba (aušintuvai, aušinimo kontūras)', Qc, 'kW', 'iš inžinerijos: vėsinimo galia');
  }
  // ---------- Vėdinimas ----------
  const s2 = sk('vedinimas', 'Vėdinimas ir dūmų šalinimas');
  if (oras > 0) {
    E(s2, 'oro-kiekis', 'Tiekiamo oro kiekis', oras, 'm³/h', 'V = Σ(A·v)', Z.filter((z) => z.oras > 0 && z.S > 1).map((z) => [z.pav, `${f(z.S)} m² × ${f(z.oras, 1)} m³/(h·m²)`]), 'prielaida; tikrinti pagal STR 2.09.02 ir LST EN 16798-1', 'prielaida');
    const vnt = Math.max(1, Math.ceil(oras / 30000)); E(s2, 'vedinimo-irenginiai', 'Vėdinimo įrenginių skaičius', vnt, 'vnt.', 'n = ⌈V / 30 000⌉', [['V', f(oras) + ' m³/h'], ['30 000', 'vieno įrenginio riba, m³/h']], 'prielaida', 'prielaida');
    E(s2, 'ortakiu-sachta', 'Ortakių šachtų plotas', 2 * oras / 3600 / 7, 'm²', 'A = 2·V / 3600 / w', [['w', '7 m/s magistralėje']], 'nepertraukiamumo lygtis; greitis – prielaida', 'prielaida');
    Q('INZ-VED', 'Vėdinimas su rekuperacija (įrenginiai, ortakiai, automatika)', oras, 'm3/h', 'iš inžinerijos: tiekiamo oro kiekis');
  }
  if (parkS > 0) {
    if (parkPoz > 0) { const Vp = Math.max(vietos ? vietos * 300 * (parkPoz / parkS) : 0, parkPoz * 6.48); E(s2, 'parkingo-oras', 'Požeminio parkingo ištraukimas', Vp, 'm³/h', 'V = max(300·n; 1,8 l/(s·m²)·3,6·A)', [['n', f(vietos) + ' vietų'], ['A', f(parkPoz) + ' m²']], 'STR 2.09.02:2005, 1 priedas (1,8 l/(s·m²)); 300 m³/h vietai – prielaida', 'norma'); Q('INZ-VED-PAR', 'Parkingo ventiliacija ir dūmų šalinimas (reaktyviniai ventiliatoriai, CO davikliai)', parkPoz, 'm2', 'požeminio parkingo plotas'); }
    const atv = ap.fas.filter((x) => x.kodas === 'FAS-LAM').reduce((s, x) => s + x.S, 0); if (atv && parkPoz < parkS) E(s2, 'parkingo-angos', 'Atviro parkingo angų dalis fasade', atv * 0.5 / Math.max(1, ap.visasFas) * 100, '%', 'angos = A lamelių·0,5 / A fasado', [['A lamelių', f(atv) + ' m²'], ['A fasado', f(ap.visasFas) + ' m²']], 'laisvo ploto dalis 0,5 – prielaida; normos riba tikslinama', 'prielaida');
  }
  // ---------- Gaisras ----------
  const s3 = sk('gaisras', 'Gaisrinė sauga');
  const aukstybinis = virsutinis > 26.5, spr = [];
  if (aukstybinis) spr.push('aukščiausio aukšto grindys ' + f(virsutinis, 1) + ' m > 26,5 m'); if (parkPoz > 0) spr.push('požeminis parkingas'); if (pramS > 1000) spr.push('sandėliavimas ar gamyba > 1000 m²'); if (ap.zKat.atriumas && ap.bendras > 3000) spr.push('atriumas'); if (ap.bendras > 5000 && !nButu && ap.virsZemes > parkS * 1.2) spr.push('visuomeninis pastatas > 5000 m²');
  if (spr.length) {
    const G = pramS > ap.bendras * 0.4 ? ['HHP1', 7.5, 260, 90, 9] : parkS > 0 || ap.bendras > 3000 ? ['OH2', 5, 144, 60, 12] : ['OH1', 5, 72, 60, 12], Sspr = Math.max(0, ap.bendras - (nButu ? Z.filter((z) => z.gyv).reduce((s, z) => s + z.S, 0) * (aukstybinis ? 0 : 1) : 0));
    const q = E(s3, 'sprinkleriu-srautas', 'Sprinklerių skaičiuojamasis srautas', G[1] * G[2], 'l/min', 'Q = d·A', [['pavojingumo klasė', G[0]], ['d', f(G[1], 1) + ' mm/min'], ['A', G[2] + ' m² skaičiuojamasis plotas'], ['kodėl numatyta', spr.join('; ')]], 'LST EN 12845 projektinis tankis; nepatikrinta – tikslinama', 'prielaida');
    const cist = E(s3, 'gaisrinis-rezervuaras', 'Gaisrinio vandens rezervuaras', q * G[3] / 1000 * 1.1, 'm³', 'V = Q·t·1,1 / 1000', [['t', G[3] + ' min'], ['1,1', 'nuostolių atsarga']], 'LST EN 12845 trukmė; nepatikrinta', 'prielaida');
    E(s3, 'purkstuku-skaicius', 'Purkštukų skaičius', Math.ceil(Sspr / G[4]), 'vnt.', 'n = ⌈A / Apurkšt.⌉', [['A saugoma', f(Sspr) + ' m²'], ['Apurkšt.', G[4] + ' m²']], 'didžiausias plotas purkštukui; nepatikrinta', 'prielaida');
    Q('GAI-SPR', 'Sprinklerių sistema (vamzdynas, purkštukai)', Sspr, 'm2', 'saugomas plotas'); Q('GAI-SIU', 'Gaisriniai siurbliai ir rezervuaras', 1, 'kompl', `rezervuaras ${f(cist)} m³`);
  }
  const laipt = (m.branduoliai || []).reduce((s, b) => s + (b.laiptines || 0) * (Math.max(1, (b.iki ?? ap.nVirs - 1) - (b.nuo ?? 0) + 1)), 0);
  if (aukstybinis) { const nL = (m.branduoliai || []).reduce((s, b) => s + (b.laiptines || 0), 0) || 1; E(s3, 'laiptiniu-slegis', 'Laiptinių viršslėgio sistemos', nL, 'vnt.', 'n = laiptinių skaičius', [['laiptinės', String(nL)]], 'LST EN 12101-6/-13 principas; būtinybė – „Gaisrinės saugos pagrindiniai reikalavimai“, tikslinama', 'prielaida'); Q('GAI-VIR', 'Laiptinių ir gaisrinių liftų šachtų viršslėgio sistema', nL, 'vnt', 'laiptinių skaičius'); }
  if (!ap.aikstele && ap.bendras > 300 || spr.length) Q('GAI-SIG', 'Gaisro aptikimas, signalizavimas ir evakuacinis įspėjimas', ap.bendras, 'm2', 'bendras plotas');
  if (pramS > 0) { const Ad = E(s3, 'dumu-liukai', 'Dūmų ir šilumos šalinimo liukai stoge', pramS * 0.015, 'm²', 'Av = 0,015·A', [['A', f(pramS) + ' m²']], 'prielaida 1,5 % ploto – tikslinama pagal LST EN 12101-2 skaičiavimą', 'prielaida'); Q('GAI-DUM', 'Dūmų šalinimo liukai', Ad, 'm2', 'iš inžinerijos: 1,5 % ploto'); }
  if (ap.zKat.atriumas) { const V = ap.zKat.atriumas.S * 6; E(s3, 'atriumo-dumai', 'Atriumo dūmų šalinimas', V * 8, 'm³/h', 'V = 8·A·6 m', [['A', f(ap.zKat.atriumas.S) + ' m²'], ['8', 'oro kaitos per valandą']], 'prielaida – būtinas dūmų modeliavimas', 'prielaida'); Q('GAI-ATR', 'Atriumo dūmų šalinimo ventiliatoriai', V * 8, 'm3/h', 'iš inžinerijos'); }

  // ---------- Vanduo ir nuotekos ----------
  const s4 = sk('vanduo', 'Vandentiekis ir nuotekos');
  const Vd = Z.reduce((s, z) => s + zm(z) * z.vand, 0) / 1000;
  const slapS = Z.filter((z) => ['sanitarine', 'virtuve', 'baseinas', 'garine', 'persirengimas'].includes(z.k)).reduce((s, z) => s + z.S, 0);
  if (Vd > 0) {
    const kh = Math.min(6, Math.max(2, 6 - Math.log10(Math.max(10, visi)) * 1.1));
    E(s4, 'vandens-paros', 'Vandens poreikis per parą', Vd, 'm³/d', 'Vd = Σ(žmonės·norma) / 1000', Z.filter((z) => z.vand > 0 && zm(z) >= 1).map((z) => [z.pav, `${f(zm(z))} žm. × ${z.vand} l/d`]), 'normos – prielaida', 'prielaida');
    const qs = E(s4, 'vandens-srautas', 'Didžiausias vandens srautas', Vd * kh / 24 / 3.6, 'l/s', 'q = Vd·kh / 24 / 3,6', [['kh', f(kh, 1) + ' – valandos netolygumas']], 'prielaida; projekte – LST EN 806-3', 'prielaida');
    E(s4, 'ivado-skersmuo', 'Vandentiekio įvado vidinis skersmuo', virsun(Math.sqrt(4 * qs / 1000 / Math.PI / 1.5) * 1000, [20, 25, 32, 40, 50, 65, 80, 100, 125, 150]), 'mm', 'd = √(4q / (π·v))', [['v', '1,5 m/s']], 'nepertraukiamumo lygtis; imta artimiausia DN eilė');
    const Hgeo = Math.max(0, virsutinis) + 1.5; E(s4, 'vandens-slegis', 'Reikalingas slėgis įvade', (Hgeo * 9.81 + 100 + 0.15 * Hgeo * 9.81) , 'kPa', 'p = 9,81·H·1,15 + 100', [['H', f(Hgeo, 1) + ' m iki viršutinio čiaupo'], ['100 kPa', 'čiaupui'], ['1,15', 'trintis']], 'hidrostatika; miesto tinklo slėgis nežinomas');
    if (Hgeo > 25) { const zon = Math.ceil(Hgeo / 45); E(s4, 'slegio-zonos', 'Slėgio zonos', zon, 'vnt.', 'n = ⌈H / 45 m⌉', [['45 m', '≈ 450 kPa skirtumas zonoje']], 'prielaida', 'prielaida'); Q('VAN-SLE', 'Slėgio kėlimo stotys', zon, 'kompl', 'slėgio zonos'); }
    Q('VAN-SIS', 'Vandentiekio ir buitinių nuotekų tinklai pastate', nButu ? Z.filter((z) => z.gyv).reduce((s, z) => s + z.S, 0) + slapS : Math.max(slapS, ap.bendras * 0.02), 'm2', nButu ? 'butų plotas' : 'šlapių patalpų plotas');
    const visS = Z.filter((z) => !z.gyv && !z.pramone && z.k !== 'parkingas' && z.k !== 'balkonas' && z.k !== 'tuscia').reduce((s, z) => s + z.S, 0); if (ap.nVirs >= 5 && !pram_ && !nButu) Q('VAN-MAG', 'Vandentiekio ir nuotekų stovai bei magistralės', visS, 'm2', 'viešųjų patalpų plotas (stovai per visus aukštus)');
    const prModel = santechnika(el), prNorma = nButu * 5 + Math.ceil(zmones / 25) * 2 + (ap.zKat.persirengimas ? Math.ceil(ap.zKat.persirengimas.S / 6) : 0), prietaisai = Math.max(prModel, prNorma); if (prietaisai) { E(s4, 'prietaisai', 'Santechnikos prietaisai', prietaisai, 'vnt.', 'n = max(modelyje; butai·5 + 2·⌈žmonės/25⌉ + dušai)', [['modelyje', f(prModel)], ['pagal žmones ir butus', f(prNorma)], ['butai', String(nButu)], ['žmonės', f(zmones)]], 'prielaida', 'prielaida'); Q('VAN-PRI', 'Santechnikos prietaisai su maišytuvais', prietaisai, 'vnt', prModel >= prNorma ? 'prietaisai modelyje' : 'prietaisų poreikis pagal žmones ir butus', prModel < prNorma); }
  }
  const kietos = ap.lietui, r5 = 200; if (kietos > 0) { const ql = E(s4, 'lietaus-srautas', 'Lietaus nuotekos nuo stogo', r5 * kietos * 0.95 / 10000, 'l/s', 'Q = r·A·C / 10 000', [['r', r5 + ' l/(s·ha)'], ['A', f(kietos) + ' m²'], ['C', '0,95']], 'LST EN 12056-3 formulė; intensyvumas – prielaida', 'prielaida'); E(s4, 'ilajos', 'Įlajų skaičius (DN100)', Math.max(2, Math.ceil(ql / 4.5)), 'vnt.', 'n = max(2; ⌈Q / 4,5⌉)', [['4,5 l/s', 'vienai įlajai']], 'prielaida', 'prielaida'); Q('VAN-LIE', 'Lietaus nuotekų sistema nuo stogo', kietos, 'm2', 'stogo plotas'); }

  // ---------- Liftai ----------
  const s5 = sk('liftai', 'Liftai'); let liftuKW = 0;
  const liftEl = el.filter((e) => e.rusis === 'liftas'), liftIs = liftEl.length ? liftEl.reduce((s, e) => s + matuok(e).n, 0) : 0, liftBr = (m.branduoliai || []).reduce((s, b) => s + (b.liftai || 0), 0);
  // Dalis tipų liftą deda kiekviename aukšte: jei elementų daugiau nei branduoliuose, kabinų skaičius – iš branduolių
  const liftu = liftBr || (liftIs && ap.nVirs > 1 && liftIs >= ap.nVirs ? Math.round(liftIs / ap.nVirs) : liftIs);
  const LS = ap.nVirs >= 2 || liftu ? liftuSuvestine(m, ap, liftu) : null;
  if (LS) {
    const RTT = 'INT = RTT / n (rytinis pikas)', salt = 'ISO 8100-32:2020 2 lentelė; žmonių tankis – prielaida', G = LS.grupes;
    if (LS.reik) E(s5, 'liftu-poreikis', LS.saltinis === 'modelis' ? 'Keleivinių liftų' : 'Reikalingas liftų skaičius', LS.reik, 'vnt.', LS.pagalNorma ? 'n = laiptinės · liftai laiptinei' : 'n – mažiausias, kai INT ir 5 min. dalis telpa į tikslą', LS.pagalNorma ? [['laiptinių su liftu', String(LS.laiptiniu)], ['aukštų', String(ap.nVirs)]] : G.filter((g) => g.id).map((g) => [`grupė ${g.id}, ${g.pav}`, `${f(g.zmones)} žm.`]), LS.pagalNorma ? 'STR 2.02.01:2004 202 p. 12 lentelė' : salt, LS.pagalNorma ? 'norma' : 'prielaida');
    const sr = G.filter((g) => g.intervalas > 0);
    if (sr.length) { const b = sr.reduce((a, g) => (g.intervalas > a.intervalas ? g : a)); E(s5, 'liftu-intervalas', 'Ilgiausias liftų intervalas', b.intervalas, 's', RTT, [['riba', `≤ ${b.tikslas.intervalas} s`], ...sr.map((g, i) => [`${g.id} (${g.pav})`, `${f(g.intervalas, 1)} s, ${sveikai(sr.map((q) => q.n))[i]} vnt., ${f(g.greitis, 1)} m/s`])], salt, 'prielaida'); }
    if (G.length) E(s5, 'lifto-greitis', 'Didžiausias lifto greitis', Math.max(...G.map((g) => g.greitis)), 'm/s', 'v ≥ H / 28 s', [['H', f(virsutinis, 1) + ' m']], 'kelionės trukmės praktika – prielaida', 'prielaida');
    // apie bokšto grupes įspėja pats tipas – antro, kitaip skambančio radinio nededame
    if (LS.saltinis !== 'modelis' && liftu && !LS.pakanka) {
      const b = G.reduce((a, g) => (g.intervalas > (a?.intervalas || 0) ? g : a), null), kiek = `Modelyje ${liftuTekstas(liftu)}`;
      radiniai.push(LS.pagalNorma ? { lygis: 'ispejimas', kodas: 'liftu-per-mazai', tekstas: `${kiek}, o ${ap.nVirs} aukštų namui su ${LS.laiptiniu} laiptinėmis reikia ${LS.reik} (STR 2.02.01:2004 202 p.).`, vieta: 'branduoliai' }
        : LS.talpos ? { lygis: 'info', kodas: 'liftu-intervalas-ilgas', tekstas: `${kiek}: rytiniam pikui vietos užtenka, bet lifto tektų laukti iki ${f(b.intervalas)} s (siekiama ≤ ${b.tikslas.intervalas} s). Tam reikėtų ${LS.reik}.`, vieta: 'branduoliai' }
          : { lygis: 'ispejimas', kodas: 'liftu-per-mazai', tekstas: `${kiek}, rytiniam pikui reikia ${LS.reik}. Didinkite liftų skaičių arba skirstykite zonomis.`, vieta: 'branduoliai' });
    }
    const dalys = [...G.map((g) => ({ ...g, pv: 'kel' })), ...(LS.gaisriniai ? [{ n: LS.gaisriniai, greitis: LS.vGaisr, kg: 1000, stoteles: ap.aukstai.length, pav: 'gaisriniai' }] : [])];
    const grei = dalys.filter((g) => g.greitis > 2.5), kel = dalys.filter((g) => !(g.greitis > 2.5)), nS = (a) => Math.round(a.reduce((q, g) => q + g.n, 0)), apr = (a) => { const B = a.filter((g) => g.n > 0), sv = sveikai(B.map((g) => g.n)); return B.map((g, i) => `${sv[i]} × ${f(g.greitis, 1)} m/s, ${g.kg} kg (${g.pav})`).filter((_, i) => sv[i] > 0).join('; '); };
    const isEl = liftEl.map((e) => e.id); let liko = Math.round(dalys.reduce((q, g) => q + g.n, 0)); const nG = Math.min(liko, nS(grei)); liko -= nG;
    if (nG) Q('LIF-GRE', 'Greitaeigis liftas', nG, 'vnt', `${liftu ? 'modelio liftai' : 'iš inžinerijos'}: ${apr(grei)}`, !liftu, isEl);
    if (liko) Q('LIF-KEL', 'Keleivinis liftas', liko, 'vnt', `${liftu ? 'modelio liftai' : 'iš inžinerijos'}: ${apr(kel)}`, !liftu, isEl);
    const st = Math.round(dalys.reduce((q, g) => q + g.n * g.stoteles, 0)); if (st) Q('LIF-STO', 'Liftų stotelės (durys, vedančiosios, šachtos įranga)', st, 'vnt', 'Σ liftai × jų stotelės (zonos aukštai ir pirmas aukštas)', LS.saltinis !== 'modelis');
    liftuKW = dalys.reduce((q, g) => q + g.n * g.kg * 9.81 * g.greitis * 0.5 / 1000 / 0.8, 0);
  }
  // ---------- Elektra ----------
  const s6 = sk('elektra', 'Elektra ir transformatorinė');
  const Pin = Z.reduce((s, z) => s + z.S * z.el, 0) / 1000, kg = nButu ? 0.35 : 0.6, saunos = el.filter((e) => e.rusis === 'krosnis').reduce((s, e) => s + (e.meta?.kW || 12) * matuok(e).n, 0), saltis = (sis.sildymas.eilutes.find((x) => x.kodas === 'saltio-galia')?.reiksme || 0) / 3.2, vent = oras / 3600 * 1.6, evKW = ev * 11 * 0.4, kranai = el.filter((e) => e.rusis === 'kranas').reduce((s, e) => s + 1.5 * (e.meta?.keliamoji || 5) * matuok(e).n, 0);
  const Pvisa = Pin + saltis + vent + liftuKW + saunos + ev * 11 + kranai;
  E(s6, 'patalpu-galia', 'Patalpų galia (apšvietimas, lizdai, įranga)', Pin, 'kW', 'Pi = Σ(A·p) / 1000', Z.filter((z) => z.el > 0 && z.S > 1).map((z) => [z.pav, `${f(z.S)} m² × ${z.el} W/m²`]), 'savitoji galia – prielaida', 'prielaida');
  E(s6, 'instaliuota-galia', 'Instaliuota galia, iš viso', Pvisa, 'kW', 'Pi,viso = Pi + Pšalčio + Pvent + Pliftų + Pkrosnių + 11·nEV + Pkranų', [['Pi patalpų', f(Pin) + ' kW'], ['Pšalčio', f(saltis) + ' kW'], ['Pvent', f(vent) + ' kW'], ['Pliftų', f(liftuKW) + ' kW'], ['Pkrosnių', f(saunos) + ' kW'], ['11·nEV', f(ev * 11) + ' kW'], ['Pkranų', f(kranai) + ' kW']], 'visų imtuvų vardinių galių suma, be vienalaikiškumo', 'prielaida');
  const Ps = E(s6, 'skaiciuojamoji-galia', 'Skaičiuojamoji galia', Pin * kg + saltis * 0.8 + vent * 0.9 + liftuKW * 0.5 + saunos * 0.8 + evKW + kranai * 0.4, 'kW', 'Ps = Pi·k + Pšalčio·0,8 + Pvent·0,9 + Pliftų·0,5 + Pkrosnių·0,8 + PEV + Pkranų·0,4', [['k', f(kg, 2)], ['Pšalčio', f(saltis) + ' kW'], ['Pvent', f(vent) + ' kW'], ['Pliftų', f(liftuKW) + ' kW'], ['Pkrosnių', f(saunos) + ' kW'], ['PEV', f(evKW) + ' kW (' + ev + ' × 11 kW × 0,4)'], ['Pkranų', f(kranai) + ' kW']], 'vienalaikiškumo koeficientai – prielaida', 'prielaida');
  if (Pvisa > 0) E(s6, 'vienalaikiskumas', 'Bendras vienalaikiškumo koeficientas', Ps / Pvisa, '', 'k = Ps / Pi,viso', [['Ps', f(Ps) + ' kW'], ['Pi,viso', f(Pvisa) + ' kW']], 'kontrolinis dydis');
  const Sk = E(s6, 'pilnutine-galia', 'Pilnutinė galia', Ps / 0.95, 'kVA', 'S = Ps / cos φ', [['cos φ', '0,95']], 'elektrotechnikos formulė');
  E(s6, 'ivado-srove', 'Įvado srovė 400 V pusėje', Sk * 1000 / (Math.sqrt(3) * 400), 'A', 'I = S / (√3·U)', [['U', '400 V']], 'elektrotechnikos formulė');
  if (Sk > 0 && Sk <= 200) E(s6, 'prijungimas-0-4', 'Prijungimas prie esamo 0,4 kV tinklo', Sk, 'kVA', 'S ≤ 200 kVA', [['S', f(Sk) + ' kVA'], ['transformatorinė', 'nenumatyta ir į sumą neįskaičiuota']], 'prielaida: skirstomasis tinklas šalia turi laisvos galios – tikslina ESO prijungimo sąlygos', 'prielaida');
  if (Sk > 200) { const n = aukstybinis || Sk > 1600 ? Math.max(2, Math.ceil(Sk / 0.8 / 2500)) : 1, S1 = virsun(Sk / 0.8 / n, TRAFO); E(s6, 'transformatoriai', 'Transformatorinė', n * S1, 'kVA', 'n·Sn ≥ S / 0,8', [['n', n + ' vnt.'], ['Sn', S1 + ' kVA'], ['0,8', 'apkrovimas'], ['įvadas', '10 kV – derinama su ESO']], 'standartinė galių eilė; apkrovimas – prielaida', 'prielaida'); Q('ELE-TRA', 'Transformatorinė (transformatoriai, 10 kV ir 0,4 kV skydai)', n * S1, 'kVA', `iš inžinerijos: ${n} × ${S1} kVA`); if (Sk / 0.8 / n > 2500) radiniai.push({ lygis: 'ispejimas', kodas: 'transformatoriu-galia', tekstas: 'Transformatorių galia viršija standartinę eilę – numatyti daugiau transformatorinių.', vieta: 'elektra' }); }
  const pralS = ap.bendras - parkS - pramS; Q('ELE-VID', 'Elektros instaliacija, skydai ir apšvietimas', Math.max(0, pralS), 'm2', 'bendras plotas be parkingo ir gamybos'); Q('ELE-PAR', 'Parkingo elektra ir apšvietimas', parkS, 'm2', 'parkingo plotas'); Q('ELE-PRA', 'Pramoninių patalpų elektra ir apšvietimas', pramS, 'm2', 'gamybos ir sandėlių plotas');
  if (ev) Q('ELE-EV', 'Elektromobilių įkrovimo stotelės 11 kW', ev, 'vnt', 'EV vietos modelyje', false, ids(arEV));
  if (aukstybinis || spr.length) { const Pg = liftuKW * 0.3 + (spr.length ? 90 : 0) + ap.bendras * 0.002; const S1 = virsun(Pg / 0.8, [60, 100, 150, 200, 300, 400, 500, 800, 1000, 1500]); E(s6, 'generatorius', 'Avarinis dyzelinis generatorius', S1, 'kVA', 'S ≥ (0,3·Pliftų + Psiurblių + 2 W/m²·A) / 0,8', [['Psiurblių', (spr.length ? 90 : 0) + ' kW'], ['A', f(ap.bendras) + ' m²']], 'gaisrinių vartotojų sudėtis – prielaida', 'prielaida'); Q('ELE-GEN', 'Avarinis generatorius su automatika', S1, 'kVA', 'iš inžinerijos'); }
  if (ap.bendras > 1000 && !(pramS > ap.bendras * 0.5)) Q('ELE-SIL', 'Silpnosios srovės (ryšiai, įeigos kontrolė, vaizdas, pastato valdymas)', Math.max(0, pralS), 'm2', 'bendras plotas be parkingo ir gamybos');
  Q('ELE-ZAI', 'Žaibosauga ir įžeminimas', ap.lietui, 'm2', 'stogo plotas');

  return { sistemos: Object.values(sis).filter((s) => s.eilutes.length), ...Object.fromEntries(Object.entries(sis).map(([k, v]) => [k, v])), kiekiai, radiniai, rodikliai: { zmones: visi, gyventojai: gyv, butai: nButu, gyvButai, numeriai: numeriai.length, vietos, ev, liftai: liftu, sildoma, oras, aukstybinis, virsutinis, laiptiniuAukstai: laipt, parkPoz, stiklo } };
}
