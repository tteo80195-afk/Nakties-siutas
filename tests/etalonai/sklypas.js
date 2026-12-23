/* Rankinis etalonas Nr. 6: paprastas namas sklype su tvora (vartai + varteliai), dangomis, terasa, baseinu ir šlaitu.
   NEPRIKLAUSOMAS skaičiavimas (app/ kodas nenaudojamas): tvoros stulpai, dangų sluoksniai, baseinas, žemės darbai šlaite –
   analitiškai (integralai), ne tinkleliu.

   Projektas tests/golden/projects/sklypas.json (cm): namas 10 × 8 m ašimis (0…1000 × 0…800), išorinės sienos 40 cm, 280 + 30 cm,
   dvišlaitis 35°, juostiniai pamatai. Sklypas x −750…1750, y −1000…2000 (25 × 30 m = 750 m²).
   Reljefas – 4 aukščio taškai vienoje plokštumoje: z = 36 − 0,06·y cm (6 % nuolydis į pietus, +y), 1 a. grindys ±0.
   Tvora „fence-panel“ sklypo riba (pradžia (−750;−1000), pagal laikrodžio rodyklę), žingsnis 2,5 m, vartai 4 m ties s = 59,75 m,
   varteliai 1 m ties s = 65,5 m. Įvažiavimas 3,5 × 8 m (automobilių pagrindas), trinkelių aikštelė 5 × 5 m (pėsčiųjų),
   medinė terasa 6 × 3,5 m, betoninis baseinas 8 × 4 m, gylis 1,5 m, vienas lapuotis medis. */
const RB = require('./_ranka-b.js'); // bendri įrankiai (mėnesinis balansas, kainos, aritmetinės patikros); app/ kodo nenaudoja
const EXT = 40;
const site = 25 * 30;
const nat = (y) => 36 - 0.06 * y; // natūrali žemė, cm

/* ---------- Namas ---------- */
const net = { s0liv: [574, 760], s0bed: [374, 424], s0bat: [188, 324], s0hal: [174, 324] };
const naud = Object.values(net).reduce((s, [a, b]) => s + (a * b) / 1e4, 0);
const foot = ((1000 + EXT) * (800 + EXT)) / 1e4; // užstatymo plotas (išorinis kontūras) 87,36 m²
const extOp = [[100, 210], [240, 230], [150, 150], [150, 150], [150, 150], [60, 60]];
const extA = extOp.reduce((s, [w, h]) => s + (w * h) / 1e4, 0);

/* ---------- Tvora ---------- */
const L = 2 * (2500 + 3000); // 11 000 cm
const gates = [[5975 - 200, 5975 + 200], [6550 - 50, 6550 + 50]];
const fenceLen = (L - 400 - 100) / 100; // 105 m
// stulpai: kiekviena tiesi atkarpa tarp kampų / vartų kraštų – ⌈l / 250⌉ tarpų; bendri galai kartą.
// Ruožas per pradžią: nuo vartelių galo 6600 (= −4400) iki vartų pradžios 5775: kampai −3000, 0, 2500, 5500 →
// atkarpos 1400, 3000, 2500, 3000, 275 cm; ruožas tarp vartų ir vartelių: 6175…6500 (325 cm).
const seg1 = [1400, 3000, 2500, 3000, 275], seg2 = [325];
const posts = seg1.reduce((s, l) => s + Math.ceil(l / 250), 0) + 1 + seg2.reduce((s, l) => s + Math.ceil(l / 250), 0) + 1;

/* ---------- Dangos, terasa, baseinas ---------- */
const drv = 3.5 * 8, drvPer = 2 * (3.5 + 8), pat = 5 * 5, patPer = 20, deck = 6 * 3.5, pool = 8 * 4, poolPer = 24, dep = 1.5;
// pagrindų sluoksniai (programos prielaida core/site.js BASE): automobilių 8 + 5 + 30 cm, pėsčiųjų 6 + 5 + 20 cm
const exc = drv * (0.08 + 0.05 + 0.3) + pat * (0.06 + 0.05 + 0.2) + pool * (dep + 0.3);
const gravel = drv * 0.3 + pat * 0.2, sand = (drv + pat) * 0.05;
const joists = deck / 0.4;
// terasos poliai – tinklelis kas 1,5 m abiem kryptimis su kraštiniais (programos prielaida core/site.js cfg.pile 150 cm): (⌈6 / 1,5⌉ + 1)(⌈3,5 / 1,5⌉ + 1)
const piles = (Math.ceil(600 / 150) + 1) * (Math.ceil(350 / 150) + 1);
const hard = drv + pat + deck + pool;
const lawn = site - foot - hard; // veja = sklypas − užstatymas (išorinis kontūras) − kietosios dangos ir baseinas
const treePit = 0.8 * 0.8 * 0.6, mulch = Math.PI * 0.6 * 0.6; // medžio laja 400 cm: duobė 0,3 × laja ≤ 80 cm, gylis 60; mulčias Ø 0,6 × laja ≤ 120 cm
/* Kainos (m + d) – N.Core.PriceBook, kainų lapo skyrius „Aplinka“ (prices.js / prices-sheet.js), perrašyta 2026-12-14 po V2-E8 sulyjimo */
const PR = { 'TVR-01': 20.5, 'TVR-04': 1200, 'TVR-05': 400, 'TVR-06': 490, 'TVR-07': 200, 'TER-01': 67, 'TER-04': 10, 'DNG-01': 31, 'DNG-02': 25, 'DNG-05': 15, 'PAM-04': 24, 'APL-ZEM-01': 16.5, 'AUG-01': 80, 'APL-MUL-01': 5, 'AUG-05': 3.5, 'BAS-01': 20000 };
Object.keys(PR).forEach((k) => { PR[k] *= RB.MARKET; }); // 2026-12-20: rinka +10 %
/* TK-264: projekte baseinas betoninis (cfg.type = concrete); kainų lape „Aplinka“ yra tik kompozitinis BAS-01 (20 000 €), betoninio kodo nėra –
   prielaida (kaip senojoje programos logikoje: kompozitinis = 0,8 × betoninio): betoninis = 20 000 / 0,8 = 25 000 €. Iki 2026-12-14 rankinis čia
   klaidingai ėmė kompozitinio kainą (atkartojo TK-264). */
const POOL = PR['BAS-01'] * 1.25;
const excPav = drv * (0.08 + 0.05 + 0.3) + pat * (0.06 + 0.05 + 0.2), excPool = pool * (dep + 0.3);
const gateSet = PR['TVR-04'] + PR['TVR-05'] + PR['TVR-06'];
const landCost = fenceLen * PR['TVR-01'] + gateSet + PR['TVR-07'] + deck * PR['TER-01'] + piles * PR['TER-04'] + (drv + pat) * (PR['DNG-01'] + PR['DNG-02']) + (drvPer + patPer) * PR['DNG-05']
  + (excPav + excPool) * PR['APL-ZEM-01'] + PR['AUG-01'] + mulch * PR['APL-MUL-01'] + lawn * PR['AUG-05'] + POOL;

/* ---------- Žemės darbai šlaite ----------
   Programos modelis (terrain.js, įvardytos prielaidos): aplink namą 1,2 m aikštelė (namas −20…1020 × −20…820 → aikštelė
   −140…1140 × −140…940), aikštelės lygis min(žemė, −15 cm); už aikštelės, kai skirtumas dz ≤ 30 cm, – šlaitelis
   (smoothstep per plotį w = 60 + 1,6·dz), kai dz > 30 cm – atraminė sienelė aikštelės krašte (pagrindas +30 cm).
   dz(y) = žemė + 15 = 51 − 0,06·y. dz > 0, kai y < 850; dz > 30, kai y < 350. */
const dz = (y) => 51 - 0.06 * y;
const intDz = (y0, y1) => 51 * (y1 - y0) - 0.03 * (y1 * y1 - y0 * y0); // ∫ dz dy
const padCut = (1280 * intDz(-140, 850) - 1040 * intDz(-20, 820)) / 1e6; // aikštelė be namo pėdsako, m³
// šlaitelis rytų ir vakarų pusėse: ∫ dz·w/2 dy (∫₀¹ (1 − smoothstep) = 1/2), dz nuo 30 iki 0: (1/0,06)·∫₀³⁰ u(60 + 1,6u)/2 du
const trans = (2 * ((15 * 900 + 0.8 * 9000) / 0.06)) / 1e6;
const cut = padCut + trans;
// po namu (juostiniai pamatai): žemė virš grindų pagrindo −45 cm turi būti nukasta (programa PAM-02 atveju lygina iki −45)
const houseCut0 = (1040 * (81 * 840 - 0.03 * (820 * 820 - 20 * 20))) / 1e6;
// D3 (savininko sprendimas 2026-12-20, variantas B): augalinį gruntą po namu jau nuima PAR-04 → iškasa po namu − sluoksnis 0,25 m
// tame pačiame plote, kuriame skaičiuota houseCut0 (išorinis kontūras 10,4 × 8,4 m = 87,36 m²; gylis visur ≥ 31,8 cm > 25 cm, todėl visas sluoksnis).
// Iki 2026-12-21 čia buvo 80 m² (ašių plotas) – neatitiko houseCut0 ploto.
const houseCut = houseCut0 - 10.4 * 8.4 * 0.25;
// atraminės sienelės: šiaurinis kraštas 12,8 m (dz 59,4), rytų ir vakarų kraštai nuo y = −140 iki y = 350 (4,9 m)
const wallL = 12.8 + 2 * 4.9;
const wallA = 12.8 * ((dz(-140) + 30) / 100) + (2 * (intDz(-140, 350) + 30 * 490)) / 1e4;

/* ---------- Energija ---------- */
const uWall = 1 / (1 / 0.125 - 0.2 / 0.031 + 0.25 / 0.031), uRoof = 1 / (1 / 0.12 - 0.3 / 0.037 + 0.4 / 0.037), uFloor = 1 / (1 / 0.15 - 0.15 / 0.035 + 0.25 / 0.035);
const wallEnv = 36 * 3.1 - extA;
const perOp = extOp.reduce((s, [w, h]) => s + (2 * (w + h)) / 100, 0);
// langai PVC A++ Uw 0,75; HST (LAN-05 stilius) +0,05 (core/openings.js winU)
const Henv = wallEnv * uWall + 80 * 1.1 * uRoof + 80 * uFloor * 0.6 + (2.25 * 3 + 0.36) * 0.75 + 5.52 * 0.8 + 2.1 * 1.0 + 36 * 0.1 + perOp * 0.05;

/* ---------- Namas: sienos, stogas, angos, vidaus apdaila ---------- */
const H = 2.8, wA = (w, h) => (w * h) / 1e4, d80 = 0.8 * 2.1, d90 = 0.9 * 2.1;
const tan35 = Math.tan((35 * Math.PI) / 180), cos35 = Math.cos((35 * Math.PI) / 180);
const gables = 2 * 4.2 * 4.2 * tan35; // 2 frontonų trikampiai, pagrindas – išorinis plotis 8,4 m
const winHst = wA(240, 230), winPvc = 3 * wA(150, 150) + wA(60, 60), winA = winHst + winPvc;
const sills = 3 * 1.5 + 0.6; // langai su palange (HST – be palangės)
const lintels = extOp.reduce((s, [w]) => s + w / 100 + 0.5, 0);
// pertvaros laisvu ilgiu: x = 600 (y 20…780) 7,6; y = 450 (x 606…980) 3,74; x = 800 (y 456…780) 3,24; durys 3 × 80 + 90
const part = (7.6 + 3.74 + 3.24) * H - 3 * d80 - d90;
const shellCost = RB.cost([['SIE-01', 36 * 3.05 - extA + gables], ['SIE-05', part], ['SIE-07', lintels], ['PER-01', 80]]);
const roofA = (11.4 * 9.4) / cos35, STK = RB.stkGable(11.4, 9.4, 35, [0.05, 0.2]); // gegnės 50×200 kas 80 cm (programos parinktas skerspjūvis)
const roofCost = RB.cost([['STO-01', roofA, 0.75], ['SIL-04', roofA, 2], ['STD-01', roofA], ['STD-09', 22.8], ['STD-21', 11.4], ['STD-22', (4 * 4.7) / cos35], ['STD-23', 4]]) + STK.cost;
const facade = 37.6 * 3.05 - extA + gables;
const facadeCost = RB.cost([['FAS-01', facade], ['SIL-01', facade], ['FAS-06', 37.6 * 0.5], ['LAN-08', sills + 0.4]]);
// TK-311 (2026-12-14): HST (LAN-05) kainų lape be profilio – PVC gaminio kaina; PVC A++ rėmui medžiagų dalis × LAN-11 ÷ LAN-01 = 230 ÷ 185
// (kainodaros sprendimas, prielaida – tikslinama; anksčiau rėmas HST kainos nekeitė – rankinis sekė seną programos taisyklę)
const hstK = RB.PR['LAN-11'][0] / RB.PR['LAN-01'][0];
const openCost = RB.cost([['DUR-02', 1], ['LAN-05', winHst], ['LAN-11', winPvc], ['LAN-06', winA]]) + winHst * RB.PR['LAN-05'][0] * (hstK - 1) + RB.HANDLE.minimal;
const prepCost = RB.cost([['PAR-01', 1], ['PAR-02', 1], ['PAR-03', 1], ['PAR-04', Math.round(80 * 1.6)], ['PAR-05', 1], ['PAR-08', 1], ['APL-ZEM-01', cut + houseCut]]); // B8: sąmatoje kodas APL-ZEM-01; rankinėje kainų lentelėje _ranka-b jo nėra, kaina ta pati 24 €/m³ (lapo PAM-04)
const foundCost = RB.cost([['PAM-01', 36]]) + wallA * 200 * RB.MARKET; // atraminės g/b sienelės PAM-08 – 200 €/m² (savininko sprendimas 2026-12-20) × rinka +10 %
// vidaus apdaila: svetainė [20…594]×[20…780], miegamasis [606…980]×[20…444], vonia [606…794]×[456…780], prieškambaris [806…980]×[456…780]
const per = (k) => (2 * (net[k][0] + net[k][1])) / 100, ar = (k) => (net[k][0] * net[k][1]) / 1e4;
const paintW = { s0liv: per('s0liv') * H - 2 * wA(150, 150) - winHst - d80 - d90, s0bed: per('s0bed') * H - wA(150, 150) - 2 * d80, s0hal: per('s0hal') * H - 2.1 - d80 };
const paintSum = Object.values(paintW).reduce((s, v) => s + v, 0);
const tileBat = per('s0bat') * H - wA(60, 60) - 2 * d80 - d90, hydro = ar('s0bat') + per('s0bat') * 0.3;
// T71: tinkuojamas tik mūrinių išorinių sienų vidinis paviršius be angų × 0,5 (GK pertvaros ir vonia – ne)
const plasterSum = 0.5 * ((5.74 + 7.6 + 5.74) * H - 2 * wA(150, 150) - winHst + (3.74 + 4.24) * H - wA(150, 150) + (3.24 + 1.74) * H - 2.1);
const skirt = per('s0liv') - 0.8 - 0.9 + per('s0bed') - 1.6;
const interiorCost = RB.cost([['GRI-01', naud], ['GRI-05', ar('s0liv')], ['GRI-03', ar('s0bed')], ['GRI-07', ar('s0bat') + ar('s0hal')], ['GRI-09', skirt], ['SAP-04', tileBat], ['VON-06', hydro],
  ['SAP-01', plasterSum], ['SAP-02', paintSum], ['LUB-01', naud], ['SIL-05', naud, 2], ['LAN-07', sills], ['DUR-04', 4]]) + 4 * RB.HANDLE.minimal;
const flt = RB.arithF();
const baseHand = prepCost + foundCost + shellCost + roofCost + openCost + facadeCost + interiorCost + landCost;

/* ---------- Energija: mėnesinis balansas, C1, C2, Kers, klasė ---------- */
const UA = wallEnv * uWall + 80 * 1.1 * uRoof + 80 * uFloor * 0.6 + winPvc * 0.75 + winHst * 0.8 + 2.1 * 1.0 + 36 * 0.1;
const HenvA = wallEnv * 0.11 + 88 * 0.10 + 80 * 0.12 * 0.6 + winA * 0.8 + 2.1 * 1.2 + 36 * 0.1 + perOp * 0.05;
const M = RB.monthly({ Ah: naud, V: naud * H, UA, Aenv: wallEnv + 88 + 80 + winA + 2.1, ref: { walls: wallEnv, roof: 88, floor: 80 * 0.6, win: winA, doors: 2.1 },
  win: [[wA(150, 150), 0], [wA(150, 150), 270], [winHst, 180], [wA(150, 150), 0], [wA(60, 60), 180]].map(([a, az]) => [a, az, 0.8]), solar: 3 });
const cls = RB.clsOf({ C1: M.C1, C2: M.C2, Kers: M.Kers, Henv, HenvA });
const schedCost = openCost + RB.cost([['LAN-07', sills], ['LAN-08', sills + 0.4], ['DUR-04', 4]]) + 4 * RB.HANDLE.minimal;

const ln = (id) => `E.lines.filter(l=>l.id==='${id}').reduce((s,l)=>s+l.qty,0)`;
const fence = `N.Core.site.derive(p).objs.find(o=>o.kind==='fence').q`;
const stage = (k) => `E.lines.filter((l) => l.stage === '${k}' && l.tag !== 'extras' && !${RB.COMPL_SRC}.test(l.id)).reduce((s, l) => s + l.t, 0)`;

module.exports = {
  id: 'sklypas', order: 6, title: '6. Namas sklype: tvora, dangos, baseinas, šlaitas',
  notes: [
    'Tvoros stulpai: kiekvienai tiesiai atkarpai tarp kampų ir vartų kraštų – ⌈ilgis / 2,5 m⌉ tarpų, bendri galai skaičiuojami kartą.',
    'Dangų pagrindų storiai (automobilių 8 + 5 + 30 cm, pėsčiųjų 6 + 5 + 20 cm), terasos sijų žingsnis 40 cm ir poliai kas 1,5 m, baseino iškasa gylis + 0,3 m – programos prielaidos (core/site.js), naudotos tos pačios. Kainos – kainų lapo skyrius „Aplinka“ (TVR, DNG, TER, BAS, AUG kodai; po V2-E8).',
    'Veja = sklypo plotas − užstatymo plotas (išorinis sienų kontūras 10,4 × 8,4) − kietosios dangos ir baseinas.',
    'Žemės darbai – programos reljefo modelio prielaidos (aikštelė 1,2 m, lygis −15 cm, šlaitelis 60 + 1,6·dz, atraminė sienelė kai dz > 30 cm), bet integruota analitiškai. Po namu su juostiniais pamatais žemė virš −45 cm (grindų pagrindo) nukasama (TK-262 ištaisyta – anksčiau programa tai skaičiavo tik plokštei).',
    'Pamatų gilinimo nereikia: visur aplink namą aikštelė −15 cm, padas −150 ≤ −15 − 120.',
  ],
  checks: [
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: '5,74×7,6 + 3,74×4,24 + 1,88×3,24 + 1,74×3,24' },
    { k: 'foot', label: 'Užstatymo plotas', v: foot, unit: 'm²', get: 'A.footprint', f: '10,4 × 8,4' },
    { k: 'site', label: 'Sklypo plotas', v: site, unit: 'm²', get: 'A.site', f: '25 × 30' },
    { k: 'terr', label: 'Terasa (atskirai)', v: deck, unit: 'm²', get: 'A.terrace', f: '6 × 3,5' },
    { k: 'sie', label: 'Išorinės sienos (be frontonų)', v: 36 * 3.05 - extA, unit: 'm²', get: ln('SIE-01') + ' - N.Core.facade.gableList(p).reduce((s,g)=>s+g.area,0)', f: '36 × 3,05 − 14,73 (TK-251: SIE-01 dabar su frontonais – tikrinama dalis be jų)' },
    { k: 'win', label: 'Langų plotas', v: extA - 2.1, unit: 'm²', get: ln('LAN-06'), f: 'HST 5,52 + 3 × 2,25 + 0,36' },
    // tvora
    { k: 'f-len', label: 'Tvora be vartų', v: fenceLen, unit: 'm', get: ln('TVR-01'), f: '110 − 4 − 1' },
    { k: 'f-posts', label: 'Tvoros stulpai', v: posts, unit: 'vnt', get: `${fence}.posts`, f: '(6+12+10+12+2) + 1 + 2 + 1' },
    { k: 'f-gate', label: 'Stumdomi vartai', v: 1, unit: 'vnt', get: ln('TVR-04'), f: '1' },
    { k: 'f-gset', label: 'Vartai su pamatu ir automatika', v: gateSet, unit: '€', get: `['TVR-04','TVR-05','TVR-06'].reduce((s,k)=>s+(LT[k]||0),0)`, f: '1200 + 400 + 490' },
    { k: 'f-wick', label: 'Varteliai', v: 1, unit: 'vnt', get: ln('TVR-07'), f: '1' },
    // dangos ir terasa
    { k: 'pav', label: 'Trinkelių dangos (įvažiavimas + aikštelė)', v: drv + pat, unit: 'm²', get: ln('DNG-01'), f: '28 + 25' },
    { k: 'pav-b', label: 'Trinkelių pagrindas', v: drv + pat, unit: 'm²', get: ln('DNG-02'), f: '28 + 25' },
    { k: 'exc', label: 'Dangų ir baseino iškasa', v: exc, unit: 'm³', get: `LS['landscape:APL-ZEM-01'] || LS['landscape:PAM-04']`, f: '28 × 0,43 + 25 × 0,31 + 32 × 1,8' },
    { k: 'grav', label: 'Skaldos pagrindas', v: gravel, unit: 'm³', get: ln('APL-PGR-01'), f: '28 × 0,3 + 25 × 0,2' },
    { k: 'sand', label: 'Smėlio sluoksnis', v: sand, unit: 'm³', get: ln('APL-PGR-02'), f: '53 × 0,05' },
    { k: 'brd', label: 'Bortai', v: drvPer + patPer, unit: 'm', get: ln('DNG-05'), f: '23 + 20' },
    { k: 'deck', label: 'Medinė terasa', v: deck, unit: 'm²', get: ln('TER-01'), f: '6 × 3,5' },
    { k: 'joist', label: 'Terasos sijos', v: joists, unit: 'm', get: ln('APL-TER-01'), f: '21 / 0,4' },
    { k: 'piles', label: 'Terasos poliai', v: piles, unit: 'vnt', get: ln('TER-04'), f: '(⌈6 / 1,5⌉ + 1)(⌈3,5 / 1,5⌉ + 1) = 5 × 4' },
    // baseinas
    { k: 'pool', label: 'Baseinas', v: 1, unit: 'kompl.', get: ln('BAS-01'), f: '1' },
    { k: 'pool-type', label: 'Baseino gaminys pagal pasirinktą tipą (betoninis)', v: 'betoninis', get: `/betonin/i.test((E.lines.find(l=>l.id==='BAS-01')||{}).name||'')?'betoninis':'kompozitinis'`, f: 'cfg.type = concrete → sąmatos eilutė „Baseinas (betoninis)“ (TK-264 ištaisyta 2026-12-14; anksčiau visada kompozitinis BAS-01)' },
    { k: 'pool-cost', label: 'Betoninio baseino kaina (TK-264)', v: POOL, unit: '€', get: "LT['BAS-01']", f: 'kompozitinis BAS-01 20 000 € / 0,8 = 25 000 € (prielaida – tikslinama: betoninio baseino kainos lape nėra; senoji logika kompozitinis = 0,8 × betoninio)' },
    { k: 'pool-sh', label: 'Baseino vonia (dugnas + sienos)', v: pool + poolPer * dep, unit: 'm²', get: ln('APL-BAS-01'), f: '32 + 24 × 1,5' },
    { k: 'pool-ed', label: 'Baseino kraštas', v: poolPer, unit: 'm', get: ln('APL-BAS-02'), f: '2 × (8 + 4)' },
    // veja, augalai
    { k: 'lawn', label: 'Likusio sklypo veja', v: lawn, unit: 'm²', get: ln('AUG-05'), f: '750 − 87,36 − 106 (TK-260 ištaisyta)' },
    { k: 'pit', label: 'Medžio sodinimo duobė', v: treePit, abs: 0.005, unit: 'm³', get: ln('APL-SOD-01'), f: '0,8 × 0,8 × 0,6 (programa apvalina iki 0,01 m³)' },
    { k: 'mulch', label: 'Mulčias aplink medį', v: mulch, unit: 'm²', get: ln('APL-MUL-01'), f: 'π × 0,6²' },
    { k: 'c-land', label: 'Sąmata: aplinka', v: landCost, unit: '€', get: stage('landscape'), f: 'tvora 105 × 20,5 + vartai 2090 + varteliai 200 + terasa 21 × 67 + poliai 20 × 10 + trinkelės 53 × (27 + 25) + bortai 43 × 15 + iškasa 77,39 × 24 + medis 80 + mulčias + veja × 3,5 + betoninis baseinas 25 000 (TK-264; iki 2026-12-14 rankinis klaidingai ėmė kompozitinio 20 000)' },
    // žemės darbai
    { k: 'cut', label: 'Iškasa šlaite (aikštelė be namo pėdsako)', v: cut, unit: 'm³', get: 'N.Terrain.earthworks(p).cut', f: '1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai 2 × 0,345' },
    { k: 'cut-l', label: 'Iškasa sąmatoje (APL-ZEM-01, paruošiamieji; B8 – PAM-04 tik rūsiui)', v: cut + houseCut, unit: 'm³', get: `E.lines.filter(l=>l.stage==='prep'&&l.id==='APL-ZEM-01').reduce((s,l)=>s+l.qty,0)`, f: 'aikštelė 14,74 + po namu iki −45 cm 49,80 − augalinis sluoksnis 87,36 × 0,25 (D3-B)' },
    { k: 'fill', label: 'Užpylimas', v: 0, abs: 0.05, unit: 'm³', get: 'N.Terrain.earthworks(p).fill', f: 'aikštelė tik žeminama' },
    { k: 'rw-L', label: 'Atraminių sienelių ilgis', v: wallL, unit: 'm', get: 'N.Terrain.wallSummary(p).L', f: '12,8 + 2 × 4,9 (kol dz > 30 cm)' },
    { k: 'rw-A', label: 'Atraminių sienelių plotas (su 0,3 m pagrindu)', v: wallA, unit: 'm²', get: ln('PAM-08'), f: '12,8 × 0,894 + 2 × ∫₋₁₄₀³⁵⁰ (dz + 30) dy' },
    { k: 'rw-h', label: 'Didžiausias sienelės aukštis', v: dz(-140) / 100, unit: 'm', get: 'N.Terrain.wallSummary(p).hMax/100', f: 'dz(−140) = 59,4 cm' },
    { k: 'frost', label: 'Pamatų gilinimas iki įšalo', v: 0, abs: 0.01, unit: '€', get: `E.lines.filter(l=>l.id==='PAM-01'&&l.mult!==1).reduce((s,l)=>s+l.t,0)`, f: 'nereikia' },
    // energija
    { k: 'henv', label: 'Henv = Σ U·A + Ψ', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'sienos, stogas (80 × 1,1), grindys × 0,6, langai 0,75 / HST 0,80, durys 1,0, Ψ' },
    { k: 'cls', label: 'Energinė klasė (tikslas)', v: 'A++', get: 'En.cls', f: 'U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE' },
    { k: 'en-V', label: 'Šildomas tūris', v: naud * H, unit: 'm³', get: 'En.V', f: 'naudingasis plotas × 2,80' },
    { k: 'henvA', label: 'Henv(A++)', v: HenvA, unit: 'W/K', get: 'En.HenvA', f: 'tie patys plotai su U(A++)' },
    { k: 'H', label: 'H = Htr (Σ U·A + Ψ·l + 0,02·Aenv) + Hve', v: M.H, unit: 'W/K', get: 'En.H', f: `Htr ${M.Htr.toFixed(2)} + Hve ${M.Hve.toFixed(2)}` },
    { k: 'C1', label: 'C1 (mėnesinis balansas)', v: M.C1, unit: '', get: 'En.C1', f: 'STR 2.01.02:2016 2 priedas (_ranka-b.js)' },
    { k: 'C2', label: 'C2 (karštas vanduo)', v: M.C2, unit: '', get: 'En.C2', f: 'mėnesinis PV paskirstymas' },
    { k: 'Kers', label: 'Kers', v: M.Kers, unit: '', get: 'En.Kers', f: 'aplinkos šiluma + PV / tinklo elektra' },
    { k: 'cls-hand', label: 'Energinė klasė pagal rankinius C1, C2, Kers, Henv', v: cls, get: 'En.cls', f: `C1 ${M.C1.toFixed(3)}, C2 ${M.C2.toFixed(3)}, Kers ${M.Kers.toFixed(2)}, Henv ${Henv.toFixed(1)} ≤ ${HenvA.toFixed(1)}` },
    // namas: sienos, apdaila, etapai
    { k: 'SIE-05', label: 'Pertvaros (SIE-05)', v: part, unit: 'm²', get: ln('SIE-05'), f: 'laisvas ilgis 14,58 m × 2,8 − durys 3 × 1,68 − 1,89' },
    { k: 'SIE-01g', label: 'Išorinės sienos su frontonais (SIE-01)', v: 36 * 3.05 - extA + gables, unit: 'm²', get: ln('SIE-01'), f: '36 × 3,05 − 14,73 + 2 × 4,2² × tg 35°' },
    { k: 'FAS-01', label: 'Fasadas su frontonais (FAS-01)', v: facade, unit: 'm²', get: ln('FAS-01'), f: 'išorinis perimetras 37,6 × 3,05 − 14,73 + 24,70' },
    { k: 'SAP-02', label: 'Sienų dažymas', v: paintSum, unit: 'm²', get: ln('SAP-02'), f: 'Σ (grynasis perimetras × 2,8 − angos), be vonios' },
    { k: 'SAP-01', label: 'Sienų tinkavimas (T71)', v: plasterSum, unit: 'm²', get: ln('SAP-01'), f: '0,5 × išorinių mūrinių sienų vidinis paviršius be angų' },
    { k: 'SAP-04', label: 'Vonios sienų plytelės', v: tileBat, unit: 'm²', get: ln('SAP-04'), f: '10,24 × 2,8 − langas 0,36 − 3 durys' },
    { k: 'c-prep', label: 'Sąmata: paruošiamieji (su žemės darbais šlaite)', v: prepCost, unit: '€', get: stage('prep'), f: 'PAR-01…05 + APL-ZEM-01 (14,74 + 49,80 − 21,84 D3-B) × 24 (B8: kodas pakeistas iš PAM-04, kaina ta pati 24 €/m³)' },
    { k: 'c-found', label: 'Sąmata: pamatai ir atraminės sienelės', v: foundCost, unit: '€', get: stage('found'), f: 'PAM-01 36 × 168 (gilinti nereikia) + PAM-08 18,8 × 130' },
    { k: 'c-shell', label: 'Sąmata: sienos ir perdangos', v: shellCost, unit: '€', get: stage('shell'), f: 'SIE-01 su frontonais × 55 + SIE-05 × 40 + SIE-07 × 54 + lubų perdanga 80 × 75' },
    { k: 'c-roof', label: 'Sąmata: stogas', v: roofCost, unit: '€', get: stage('roof'), f: 'STO-01 × 0,75 + SIL-04 × 2 + STD-01 + latakai + kraigas + vėjalentės + STD-23 4 + STK' },
    { k: 'c-open', label: 'Sąmata: langai ir lauko durys', v: openCost, unit: '€', get: stage('openings'), f: 'DUR-02 + rankena 40 + HST 5,52 × (610 × 230 ÷ 185 + 60) + PVC A++ 7,11 × 230 + montavimas 12,63 × 54 (TK-311: HST PVC A++ profilis – medžiagos × rėmų kainų santykis; buvo 5,52 × 670 – 6 635,72 €)' },
    { k: 'c-fac', label: 'Sąmata: fasadas', v: facadeCost, unit: '€', get: stage('facade'), f: 'FAS-01 + SIL-01 + cokolis 18,8 + išorinės palangės 5,5 m' },
    { k: 'c-int', label: 'Sąmata: vidaus apdaila be elektros', v: interiorCost, unit: '€', get: "E.lines.filter(l=>l.stage==='interior'&&!/^ELE/.test(l.id)&&!"+RB.COMPL_SRC+".test(l.id)).reduce((s,l)=>s+l.t,0)", f: 'grindys, sienos, tinkas, lubos, plytelės, SIL-05, palangės, durys + rankenos' },
    // betonas ir armatūra
    { k: 'beton-bom', label: 'Betonas C25/30 žiniaraštyje (pamatai, be gilinimo)', v: 36 * 0.61, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Betonas C25/30').raw", f: '36 × (0,40 × 1,00 + 0,70 × 0,30): padas −1,50 (aikštelė −0,15, įšalas 1,2 m)' },
    { k: 'rebar-bom', label: 'Armatūra A500 žiniaraštyje', v: 24 * 36, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Armatūra A500').raw", f: '24 kg/m × 36 m' },
    { k: 'slab-c', label: 'Lubų perdangos betonas (D.slabs)', v: 80 * 0.22 * 0.55, unit: 'm³', get: 'N.Core.Structure.slabsD(p).reduce((s, d) => s + d.concrete, 0)', f: '80 × 0,22 × 0,55' },
    { k: 'slab-r', label: 'Lubų perdangos armatūra (D.slabs)', v: 80 * 2.5, unit: 'kg', get: 'N.Core.Structure.slabsD(p).reduce((s, d) => s + d.rebarKg, 0)', f: '80 × 2,5' },
    // langai ir durys
    { k: 'os-win', label: 'Langų skaičius (žiniaraštis)', v: 5, unit: 'vnt', get: 'N.OpenSched.marks(p).win', f: 'HST + 4' },
    { k: 'os-door', label: 'Durų skaičius (žiniaraštis)', v: 5, unit: 'vnt', get: 'N.OpenSched.marks(p).door', f: '1 + 4' },
    { k: 'os-wa', label: 'Langų plotas (žiniaraštis)', v: winA, unit: 'm²', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.area * t.qty, 0)", f: '5,52 + 7,11' },
    { k: 'os-ua', label: 'Langų U·A (žiniaraštis)', v: winPvc * 0.75 + winHst * 0.8, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: '7,11 × 0,75 + HST 5,52 × 0,80' },
    { k: 'os-sum', label: 'Angų žiniaraščio suma', v: schedCost, unit: '€', get: 'N.OpenSched.marks(p).total', f: 'langai + montavimas + palangės + durys + rankenos 5 × 40' },
    { k: 'os-est', label: 'Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės', v: 0, abs: 0.05, unit: '€', get: "N.OpenSched.marks(p).total - E.lines.filter((l) => /^(LAN|DUR)-/.test(l.id) && l.stage !== 'roof').reduce((s, l) => s + l.t, 0)", f: 'aritmetinė patikra' },
    ...RB.sumChecks(baseHand, flt),
  ],
};
