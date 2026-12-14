/* Rankinis etalonas Nr. 6: paprastas namas sklype su tvora (vartai + varteliai), dangomis, terasa, baseinu ir šlaitu.
   NEPRIKLAUSOMAS skaičiavimas (app/ kodas nenaudojamas): tvoros stulpai, dangų sluoksniai, baseinas, žemės darbai šlaite –
   analitiškai (integralai), ne tinkleliu.

   Projektas tests/golden/projects/sklypas.json (cm): namas 10 × 8 m ašimis (0…1000 × 0…800), išorinės sienos 40 cm, 280 + 30 cm,
   dvišlaitis 35°, juostiniai pamatai. Sklypas x −750…1750, y −1000…2000 (25 × 30 m = 750 m²).
   Reljefas – 4 aukščio taškai vienoje plokštumoje: z = 36 − 0,06·y cm (6 % nuolydis į pietus, +y), 1 a. grindys ±0.
   Tvora „fence-panel“ sklypo riba (pradžia (−750;−1000), pagal laikrodžio rodyklę), žingsnis 2,5 m, vartai 4 m ties s = 59,75 m,
   varteliai 1 m ties s = 65,5 m. Įvažiavimas 3,5 × 8 m (automobilių pagrindas), trinkelių aikštelė 5 × 5 m (pėsčiųjų),
   medinė terasa 6 × 3,5 m, betoninis baseinas 8 × 4 m, gylis 1,5 m, vienas lapuotis medis. */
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
const PR = { 'TVR-01': 20.5, 'TVR-04': 1200, 'TVR-05': 400, 'TVR-06': 490, 'TVR-07': 200, 'TER-01': 67, 'TER-04': 10, 'DNG-01': 27, 'DNG-02': 25, 'DNG-05': 15, 'PAM-04': 24, 'AUG-01': 80, 'APL-MUL-01': 5, 'AUG-05': 3.5, 'BAS-01': 20000 };
const excPav = drv * (0.08 + 0.05 + 0.3) + pat * (0.06 + 0.05 + 0.2), excPool = pool * (dep + 0.3);
const gateSet = PR['TVR-04'] + PR['TVR-05'] + PR['TVR-06'];
const landCost = fenceLen * PR['TVR-01'] + gateSet + PR['TVR-07'] + deck * PR['TER-01'] + piles * PR['TER-04'] + (drv + pat) * (PR['DNG-01'] + PR['DNG-02']) + (drvPer + patPer) * PR['DNG-05']
  + (excPav + excPool) * PR['PAM-04'] + PR['AUG-01'] + mulch * PR['APL-MUL-01'] + lawn * PR['AUG-05'] + PR['BAS-01'];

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
const houseCut = (1040 * (81 * 840 - 0.03 * (820 * 820 - 20 * 20))) / 1e6;
// atraminės sienelės: šiaurinis kraštas 12,8 m (dz 59,4), rytų ir vakarų kraštai nuo y = −140 iki y = 350 (4,9 m)
const wallL = 12.8 + 2 * 4.9;
const wallA = 12.8 * ((dz(-140) + 30) / 100) + (2 * (intDz(-140, 350) + 30 * 490)) / 1e4;

/* ---------- Energija ---------- */
const uWall = 1 / (1 / 0.125 - 0.2 / 0.031 + 0.25 / 0.031), uRoof = 1 / (1 / 0.12 - 0.3 / 0.037 + 0.4 / 0.037), uFloor = 1 / (1 / 0.15 - 0.15 / 0.035 + 0.25 / 0.035);
const wallEnv = 36 * 3.1 - extA;
const perOp = extOp.reduce((s, [w, h]) => s + (2 * (w + h)) / 100, 0);
// langai PVC A++ Uw 0,75; HST (LAN-05 stilius) +0,05 (core/openings.js winU)
const Henv = wallEnv * uWall + 80 * 1.1 * uRoof + 80 * uFloor * 0.6 + (2.25 * 3 + 0.36) * 0.75 + 5.52 * 0.8 + 2.1 * 1.0 + 36 * 0.1 + perOp * 0.05;

const ln = (id) => `E.lines.filter(l=>l.id==='${id}').reduce((s,l)=>s+l.qty,0)`;
const fence = `N.Core.site.derive(p).objs.find(o=>o.kind==='fence').q`;
const stage = (k) => `E.stages.find(s=>s.key==='${k}').cost`;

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
    { k: 'pool-type', label: 'Baseino gaminys pagal pasirinktą tipą (betoninis)', v: 'betoninis', get: `(N.Core.PriceBook.get('BAS-01').name||'').toLowerCase().includes('kompozit')&&LS['landscape:BAS-01']?'kompozitinis':'betoninis'`, known: 'TK-264', owner: 'S4', f: 'cfg.type = concrete' },
    { k: 'pool-sh', label: 'Baseino vonia (dugnas + sienos)', v: pool + poolPer * dep, unit: 'm²', get: ln('APL-BAS-01'), f: '32 + 24 × 1,5' },
    { k: 'pool-ed', label: 'Baseino kraštas', v: poolPer, unit: 'm', get: ln('APL-BAS-02'), f: '2 × (8 + 4)' },
    // veja, augalai
    { k: 'lawn', label: 'Likusio sklypo veja', v: lawn, unit: 'm²', get: ln('AUG-05'), f: '750 − 87,36 − 106 (TK-260 ištaisyta)' },
    { k: 'pit', label: 'Medžio sodinimo duobė', v: treePit, abs: 0.005, unit: 'm³', get: ln('APL-SOD-01'), f: '0,8 × 0,8 × 0,6 (programa apvalina iki 0,01 m³)' },
    { k: 'mulch', label: 'Mulčias aplink medį', v: mulch, unit: 'm²', get: ln('APL-MUL-01'), f: 'π × 0,6²' },
    { k: 'c-land', label: 'Sąmata: aplinka', v: landCost, unit: '€', get: stage('landscape'), f: 'tvora 105 × 20,5 + vartai 2090 + varteliai 200 + terasa 21 × 67 + poliai 20 × 10 + trinkelės 53 × (27 + 25) + bortai 43 × 15 + iškasa 77,39 × 24 + medis 80 + mulčias + veja × 3,5 + baseinas 20 000' },
    // žemės darbai
    { k: 'cut', label: 'Iškasa šlaite (aikštelė be namo pėdsako)', v: cut, unit: 'm³', get: 'N.Terrain.earthworks(p).cut', f: '1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai 2 × 0,345' },
    { k: 'cut-l', label: 'Iškasa sąmatoje (PAM-04, paruošiamieji)', v: cut + houseCut, unit: 'm³', get: `E.lines.filter(l=>l.stage==='prep'&&l.id==='PAM-04').reduce((s,l)=>s+l.qty,0)`, f: 'aikštelė 14,74 + po namu iki −45 cm 49,80' },
    { k: 'fill', label: 'Užpylimas', v: 0, abs: 0.05, unit: 'm³', get: 'N.Terrain.earthworks(p).fill', f: 'aikštelė tik žeminama' },
    { k: 'rw-L', label: 'Atraminių sienelių ilgis', v: wallL, unit: 'm', get: 'N.Terrain.wallSummary(p).L', f: '12,8 + 2 × 4,9 (kol dz > 30 cm)' },
    { k: 'rw-A', label: 'Atraminių sienelių plotas (su 0,3 m pagrindu)', v: wallA, unit: 'm²', get: ln('PAM-08'), f: '12,8 × 0,894 + 2 × ∫₋₁₄₀³⁵⁰ (dz + 30) dy' },
    { k: 'rw-h', label: 'Didžiausias sienelės aukštis', v: dz(-140) / 100, unit: 'm', get: 'N.Terrain.wallSummary(p).hMax/100', f: 'dz(−140) = 59,4 cm' },
    { k: 'frost', label: 'Pamatų gilinimas iki įšalo', v: 0, abs: 0.01, unit: '€', get: `E.lines.filter(l=>l.id==='PAM-01'&&l.mult!==1).reduce((s,l)=>s+l.t,0)`, f: 'nereikia' },
    // energija
    { k: 'henv', label: 'Henv = Σ U·A + Ψ', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'sienos, stogas (80 × 1,1), grindys × 0,6, langai 0,75 / HST 0,80, durys 1,0, Ψ' },
    { k: 'cls', label: 'Energinė klasė (tikslas)', v: 'A++', get: 'En.cls', f: 'U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE' },
  ],
};
