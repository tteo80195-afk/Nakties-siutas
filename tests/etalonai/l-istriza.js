/* Rankinis etalonas: L formos vienaukštis namas su įstriža (45°) išorine siena (nukirstas ŠR kampas).
   Projektas: tests/golden/projects/l-istriza.json. Skaičiuojama nuo nulio (app/ kodas nenaudojamas), kiekviena formulė – f lauke.
   Matmenys plane – cm, sienų ašys. Išorinės sienos 40 cm (pusė – 20), pertvaros 12 cm (pusė – 6). Aukštas 2,80 m. */
const R = require('./_ranka-b.js');
const { area, perim, rectA, rectP, offsetOut, cost, INS, U_REF, monthly, PR, HANDLE, arithF, sumChecks, landDefault, clsOf } = R;
const H = 2.8, d = 0.2;

/* Kontūras pagal sienų ašis: (0,0) (900,0) (1200,300) (1200,500) (700,500) (700,1000) (0,1000) */
const OUT = [[0, 0], [900, 0], [1200, 300], [1200, 500], [700, 500], [700, 1000], [0, 1000]];
const Aax = area(OUT); // 90,5 m² = 12×5 + 7×5 − 3×3/2
const Pax = perim(OUT); // 9 + 3√2 + 2 + 5 + 5 + 7 + 10 = 42,243 m
const outer = offsetOut(OUT, d); // išorinis sienų kontūras
const roofPlan = offsetOut(OUT, d + 0.5); // stogas: + pusė sienos + karnizas 50 cm

/* Grynieji kontūrai (vidiniai sienų paviršiai), sudaryti rankomis:
   – įstrižos sienos vidinis paviršius: x − y = 900 − 20·√2 (ašis x − y = 900 pastumta 20 cm statmenai);
   – svetainės pietinė kraštinė y = 500: x 400…700 – pertvara su koridoriumi (paviršius y = 494), x 700…1200 – išorinė siena (y = 480);
     laiptelis ties x = 680 – išorinės sienos x = 700 vidinis paviršius (tikrasis kontūras, ne „visa kraštinė vienu storiu“). */
const c = 900 - 20 * Math.SQRT2;
const NET = {
  k1: { name: 'Virtuvė', cls: 'pag', P: [[20, 20], [394, 20], [394, 494], [20, 494]] },
  k2: { name: 'Svetainė', cls: 'gyv', P: [[406, 20], [c + 20, 20], [1180, 1180 - c], [1180, 480], [680, 480], [680, 494], [406, 494]] },
  k3: { name: 'Koridorius', cls: 'pag', P: [[20, 506], [680, 506], [680, 644], [20, 644]] },
  k4: { name: 'Miegamasis', cls: 'gyv', P: [[20, 656], [394, 656], [394, 980], [20, 980]] },
  k5: { name: 'Vonia', cls: 'pag', P: [[406, 656], [680, 656], [680, 980], [406, 980]] },
};
Object.values(NET).forEach((r) => { r.a = area(r.P); r.per = perim(r.P); });
const naud = Object.values(NET).reduce((s, r) => s + r.a, 0);
const gyv = NET.k2.a + NET.k4.a, pag = naud - gyv;
const k2prog = rectA(406, 20, 1180, 480) - ((1180 - (c + 20)) ** 2) / 2 / 1e4; // jei visa kraštinė y = 500 imama išorine (T65)

/* Angos (plotis × aukštis, m) */
const ext = { d1: [1.0, 2.1], w1: [1.5, 1.5], w2: [1.2, 1.5], w3: [0.9, 1.4], w4: [1.2, 1.2], w5: [1.5, 1.4], w6: [0.6, 0.9] };
const win = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'];
const aO = (k) => ext[k] ? ext[k][0] * ext[k][1] : 0.8 * 2.1; // vidaus durys 80×210
const extOpen = Object.keys(ext).reduce((s, k) => s + aO(k), 0); // 11,49 m²
const winA = win.reduce((s, k) => s + aO(k), 0); // 9,39 m²
const intDoors = 4, intDoorA = intDoors * 0.8 * 2.1; // 6,72 m²
const lintels = Object.keys(ext).reduce((s, k) => s + ext[k][0] + 0.5, 0); // Σ (plotis + 0,5 m) = 11,4 m
const sills = win.reduce((s, k) => s + ext[k][0], 0); // 6,9 m

/* Sienos */
const hTop = H + 0.25; // viršutinio aukšto išorinės sienos aukštis: aukštas + 25 cm (programos deklaruota prielaida „aukštas + perdanga“, viršuje 25 cm)
const extWall = Pax * hTop - extOpen; // ašių metodas mūrui (kampai įskaičiuojami vieną kartą)
// pertvaros: laisvas ilgis tarp sienų paviršių (ne ašimis): y=500 x 20…680; x=400 y 20…494; y=650 x 20…680; x=400 y 656…980
const partLen = 6.6 + 4.74 + 6.6 + 3.24; // 21,18 m (ašimis būtų 7 + 5 + 7 + 3,5 = 22,5 m)
const partition = partLen * H - intDoorA;

/* Apdaila: patalpos sienų plotas = grynasis perimetras × 2,80 − angos patalpos sienose (durys – abiem patalpoms) */
const roomOpen = { k1: aO('w4') + aO('d2'), k2: aO('w1') + aO('w2') + aO('w3') + aO('d3'), k3: aO('d1') + 4 * 0.8 * 2.1, k4: aO('w5') + aO('d4'), k5: aO('w6') + aO('d5') };
const wallA = {}; Object.keys(NET).forEach((k) => (wallA[k] = NET[k].per * H - roomOpen[k]));
const tiles = wallA.k5; // vonia – plytelės visu aukščiu (visas sienų plotas be angų)
const paint = wallA.k1 + wallA.k2 + wallA.k3 + wallA.k4; // vonioje dažomų sienų nelieka
/* T71 (patikslinta 2026-12-14): tinkuojamas tik MŪRINIŲ sienų vidinis paviršius (išorinės sienos SIE-01; GK pertvaros SIE-05 – glaistomos,
   netinkuojamos) × tinkuojama dalis 0,5 (programos deklaruota prielaida N.EST_RULES.plasterShare); vonia – plytelės visu aukščiu, tinko nėra.
   Kiekvienam kambariui – kraštinės prie išorinių sienų (vidiniu paviršiumi) × 2,80 − angos tose sienose (buvo: 0,5 × visų dažomų sienų). */
const diagIn = ((1180 - (c + 20)) * Math.SQRT2) / 100; // įstrižos sienos vidinio paviršiaus ilgis svetainėje
const masonry = {
  k1: (3.74 + 4.74) * H - aO('w4'), // virtuvė: š. ir v. sienos
  k2: ((c + 20 - 406) / 100 + diagIn + (480 - (1180 - c)) / 100 + 5.0 + 0.14) * H - aO('w1') - aO('w2') - aO('w3'), // svetainė: š., įstriža, r., p. (x 680…1180) ir laiptelis 0,14
  k3: 2 * 1.38 * H - aO('d1'), // koridorius: v. ir r. (x = 700) galai
  k4: (3.24 + 3.74) * H - aO('w5'), // miegamasis: v. ir p.
};
const plaster = 0.5 * Object.values(masonry).reduce((s, v) => s + v, 0);
const hydro = NET.k5.a + NET.k5.per * 0.3;
// grindjuostės: ne plytelių grindys (svetainė, koridorius, miegamasis) – grynasis perimetras be durų angų pločių
const skirting = NET.k2.per - 0.8 + (NET.k3.per - 1.0 - 4 * 0.8) + (NET.k4.per - 0.8);
const fTile = NET.k1.a + NET.k5.a, fOak = NET.k2.a + NET.k3.a + NET.k4.a;

/* Stogas – keturšlaitis 30°, karnizas 50 cm: kai visi šlaitai vienodo nuolydžio, šlaitų plotas = plotas plane / cos α */
const pitch = (30 * Math.PI) / 180;
const roofArea = roofPlan.A / Math.cos(pitch);
const eave = roofPlan.P; // latakai – karnizo linijos ilgis (poslinkio kontūro perimetras)

/* Fasadas – išorinis sienų paviršius: išorinio kontūro perimetras × aukštis − angos; cokolis – × 0,5 m */
const facade = outer.P * hTop - extOpen;
const plinth = outer.P * 0.5;

/* Pamatų gilinimas iki įšalo gylio ir betonas (programos deklaruoti duomenys: žemė prie namo −45 cm nuo grindų, įšalas 120 cm,
   tipinis pamatas – viršus −20 cm, padas −150 cm, plotis = sienos storis 40 cm, padas 0,3 m aukščio ir 0,3 m platesnis;
   pado gylis apvalinamas 10 cm žemyn): reikia −45 − 120 = −165 → −170 cm, gilinimas 20 cm. */
const baseZ = Math.floor((-45 - 120) / 10) * 10; // −170 cm
const deepen = -150 - baseZ; // 20 cm
const deepMult = deepen / 130; // programos taisyklė: priedas = ilgis × gilinimas ÷ 130 cm tipinio pamato aukščio
// betonas: siena 0,40 m × (−20 − (−170) − 30 cm pado) + padas 0,70 × 0,30 m (padas – pamato apačia, sienos dalis virš jo)
const concPerM = 0.4 * ((-20 - baseZ - 30) / 100) + (0.4 + 0.3) * 0.3; // 0,69 m³/m
const concrete = Pax * concPerM;

/* Sąmatos etapai (Σ kiekis × kaina × daugiklis) */
const found = cost([['PAM-01', Pax], ['PAM-01', Pax, deepMult]]);
const topSlab = Aax; // V2-E5: viršutinio aukšto lubų g/b perdanga po šaltu stogu – plotas iki sienų ašių
const shell = cost([['SIE-01', extWall], ['SIE-05', partition], ['SIE-07', lintels], ['PER-01', topSlab]]);
const prep = cost([['PAR-01', 1], ['PAR-02', 1], ['PAR-03', 1], ['PAR-04', Math.round(Aax * 1.6)], ['PAR-05', 1], ['PAR-08', 1]]);
// lietvamzdžių išvadai (programos taisyklė R-GUT-DOWNPIPE: vienas lietvamzdis ≤ 10 m latako): keturšlaičio karnizas – vienas uždaras
// 47,6 m kontūras (latakas eina aplink visą namą, ir vidiniame kampe), todėl ⌈47,6 / 10⌉ = 5
const pipes = Math.ceil(eave / 10 - 1e-9);
const roofSt = cost([['STO-02', roofArea, 0.75], ['SIL-04', roofArea, (INS.roof - 30) / 5], ['STD-01', roofArea], ['STD-09', eave], ['STD-23', pipes]]);
const openings = cost([['LAN-01', winA], ['LAN-06', winA], ['DUR-02', 1]]);
const facadeSt = cost([['FAS-01', facade], ['SIL-01', facade, (INS.wall - 20) / 5], ['FAS-06', plinth], ['LAN-08', sills]]);
const interior = cost([['GRI-01', naud], ['GRI-07', fTile], ['GRI-05', fOak], ['GRI-09', skirting], ['SAP-04', tiles], ['VON-06', hydro], ['SAP-01', plaster],
  ['SAP-02', paint], ['LUB-01', naud], ['SIL-05', naud, (INS.floor - 15) / 5], ['LAN-07', sills], ['DUR-04', intDoors]]);

/* Energija: atitvarų plotai – programos konvencija (sienų ašys, h = aukštas + perdanga 3,10 m; grindys ir stogas – ašių plotas) */
const hE = H + 0.3;
const wallsE = Pax * hE - extOpen;
const floorE = Aax, roofE = Aax * 1.1; // šaltas stogas: perdanga × 1,1
const fF = 0.6; // grunto pataisa juostiniams pamatams
const uaWalls = wallsE * INS.uWall, uaRoof = roofE * INS.uRoof, uaFloor = floorE * INS.uFloor * fF, uaWin = winA * 0.9, uaDoor = aO('d1') * 1.0, uaEdge = Pax * 0.1;
const perOp = Object.keys(ext).reduce((s, k) => s + 2 * (ext[k][0] + ext[k][1]), 0); // 35,8 m
const Henv = uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge + perOp * U_REF.psiOp;
const HenvA = wallsE * U_REF.wall + roofE * U_REF.roof + floorE * U_REF.floor * fF + winA * U_REF.win + aO('d1') * U_REF.door + Pax * U_REF.psiFw + perOp * U_REF.psiOp;
const V = naud * H;
// langų kryptys plane (0° – plano viršus, pagal laikrodį): viršutinė siena (y=0) 0°, įstriža 45°, dešinė (x=1200) 90°, apatinė (y=1000) 180°
// savininko sprendimas 2026-12-20 (numatytoji šiaurė): projektas be p.site.north → įėjimas iš šiaurės. Lauko durys d1 – kairėje sienoje (x = 0),
// išorinė normalė į plano kairę (270°) → šiaurė = 270°; lango azimutas = plano kryptis − šiaurė (0 – š., 90 – r.). Šešėliavimas 0,8
const NORTH = 270, plan = { w1: 0, w2: 45, w3: 90, w4: 0, w5: 180, w6: 180 };
const az = Object.fromEntries(Object.entries(plan).map(([k, a]) => [k, (a - NORTH + 360) % 360])); // w1 90, w2 135, w3 180, w4 90, w5 270, w6 270
const M = monthly({ Ah: naud, V, UA: uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge, Aenv: wallsE + roofE + floorE + winA + aO('d1'),
  ref: { walls: wallsE, roof: roofE, floor: floorE * fF, win: winA, doors: aO('d1') }, win: win.map((k) => [aO(k), az[k], 0.8]), solar: 3 });

const cls = clsOf({ C1: M.C1, C2: M.C2, Kers: M.Kers, Henv, HenvA });

/* Betonas ir armatūra: juostinių pamatų betonas – pamatų modelio skerspjūvis (0,69 m³/m); armatūra – programos įvardyta norma
   PAM-01 24 kg/m (quantities.js) pagrindinei ir gilinimo (× 20/130) eilutėms; lubų perdanga – kanalinės plokštės (perdangos storis
   30 cm − 8 cm grindų sluoksnių = 220 mm × betono dalis 0,55; armatūra 2,5 kg/m² – lt-konstrukcijos.json slab.qty), žiniaraštyje sandūrų
   betonas 0,015 m³/m² ir žiedinės sijos armatūra 2,5 kg/m². */
const rebarStrip = 24 * Pax * (1 + deepMult);
const slabConc = topSlab * 0.22 * 0.55, slabRebar = topSlab * 2.5;

/* Langai ir durys: angų žiniaraštis (opening-sched.js) = sąmatos langų ir durų eilutės (langas + montavimas + palangės; durys + rankena) */
const winU = 0.9; // PVC rėmas (core/openings.js U_WIN.pvc), visi langai – ne HST
const schedCost = cost([['LAN-01', winA], ['LAN-06', winA], ['LAN-07', sills], ['LAN-08', sills + 0.1 * win.length], ['DUR-02', 1], ['DUR-04', intDoors]]) + HANDLE.lever * (1 + intDoors);

/* Aplinka – numatytasis sklypas 30 × 24 m (normalize): tvora 108 − 4 m, vartai, veja 720 − užstatymo plotas (išorinis kontūras) */
const land = landDefault(720, 108, outer.A);
/* Pilna sąmata: rankiniai etapai; keturšlaičio L stogo skeletas (kraigai, briaunos, slėniai STD-20/21 ir STK) – tik aritmetiškai (TK-105) */
const flt = arithF("/^STK-|^STD-2[01]$/.test(l.id)");
const baseHand = prep + found + shell + roofSt + openings + facadeSt + interior + land;

const rm = (id) => `A.levels.find((l) => l.li === 0).rooms.find((r) => r.id === '${id}').net`;
const stage = (s, ex) => `E.lines.filter((l) => l.stage === '${s}' && l.tag !== 'extras' && !${R.COMPL_SRC}.test(l.id)${ex ? ` && !${ex}.test(l.id)` : ''}).reduce((s, l) => s + l.t, 0)`;
const q = 0.05; // kiekiai sąmatoje suapvalinti iki 0,1

module.exports = {
  id: 'l-istriza', order: 1, title: 'L formos vienaukštis su įstriža siena',
  notes: [
    'Kontūras pagal ašis – L raidė 12 × 10 m su nukirstu 3 × 3 m kampu (įstriža siena 45°, 4,24 m). Sienos 40 cm, pertvaros 12 cm, aukštas 2,80 m. Stogas – keturšlaitis 30°, karnizas 50 cm; juostiniai pamatai.',
    'Grynasis kontūras sudarytas rankomis: kiekviena kraštinės atkarpa pastumta per pusę TOS atkarpos sienos storio. Svetainės pietinė kraštinė yra dalinai pertvara (12 cm), dalinai išorinė siena (40 cm) – todėl grynajame kontūre yra laiptelis ties x = 680 (T65 ištaisyta: programa kraštinę dalija į atkarpas pagal tikras sienas; anksčiau visai kraštinei imdavo vieną storį pagal vidurio tašką – 31,45 m²).',
    'Pertvarų ir apdailos plotai – pagal laisvą sienos ilgį / grynąjį perimetrą (tarp sienų paviršių). Išorinės sienos mūras – ašių metodu (kampai vieną kartą), fasadas ir cokolis – išorinio paviršiaus perimetru.',
    'Programos deklaruotos prielaidos, naudotos ta pačia konstanta: PAR-04 = plotas iki ašių × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos = angos plotis + 0,5 m; tinkuojama 0,5 dažomų sienų (T71); stogo konstrukcijos eilutėje – 75 % STO kainos (CED-11); šiltinimo storiai – mažiausi, kuriems U ≤ U(A++).',
    'Energijoje atitvarų plotai – programos konvencija (sienų ašys × (aukštas + perdanga), grindys ir šalto stogo perdanga × 1,1 – ašių plotas). C1, C2, Kers – STR 2.01.02:2016 2 priedo mėnesinis balansas, perrašytas nepriklausomai; vidinių išsiskyrimų ir sistemų prielaidos – kaip programos (žr. _ranka-b.js).',
    'Netikrinama: stogo kraigų, briaunų ir slėnių ilgiai (keturšlaičio L formos su įstriža siena tiesioji skeleto geometrija), gegnės ir lotos (STK), inžinerija (mep) ir aplinka.',
  ],
  checks: [
    // Plotai (STR 2.02.01:2004 ir NTK sąvokos)
    { k: 'axis', label: 'Plotas iki sienų ašių', v: Aax, unit: 'm²', get: 'A.axis', f: '12×5 + 7×5 − 3×3/2' },
    { k: 'build', label: 'Statybinis plotas (išorinis kontūras)', v: outer.A, unit: 'm²', get: 'A.build', f: 'A + P·0,2 + 0,2²·Σtg(θ/2); Σtg = 4 − 1 + 2·tg 22,5° = 3,828' },
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: 'Σ grynųjų kontūrų plotų' },
    { k: 'bendr', label: 'Bendrasis plotas', v: naud, unit: 'm²', get: 'A.bendr', f: '= naudingasis (garažo nėra)' },
    { k: 'gyv', label: 'Gyvenamasis plotas', v: gyv, unit: 'm²', get: 'A.gyv', f: 'svetainė + miegamasis' },
    { k: 'pag', label: 'Pagalbinis plotas', v: pag, unit: 'm²', get: 'A.pag', f: 'virtuvė + koridorius + vonia' },
    { k: 'r-k1', label: 'Virtuvė – grynasis plotas', v: NET.k1.a, unit: 'm²', get: rm('k1'), f: '3,74 × 4,74' },
    { k: 'r-k2', label: 'Svetainė (su įstriža siena) – grynasis plotas', v: NET.k2.a, unit: 'm²', get: rm('k2'), f: `7,74 × 4,60 − 2,883²/2 + laiptelis 2,74 × 0,14; jei visa pietinė kraštinė išorinė – ${k2prog.toFixed(3)}` },
    { k: 'r-k3', label: 'Koridorius – grynasis plotas', v: NET.k3.a, unit: 'm²', get: rm('k3'), f: '6,60 × 1,38' },
    { k: 'r-k4', label: 'Miegamasis – grynasis plotas', v: NET.k4.a, unit: 'm²', get: rm('k4'), f: '3,74 × 3,24' },
    { k: 'r-k5', label: 'Vonia – grynasis plotas', v: NET.k5.a, unit: 'm²', get: rm('k5'), f: '2,74 × 3,24' },
    // Sienos
    { k: 'SIE-01', label: 'Išorinės sienos (SIE-01)', v: extWall, unit: 'm²', abs: q, get: "L['SIE-01']", f: 'ašių perimetras 42,243 × (2,80 + 0,25) − angos 11,49' },
    { k: 'SIE-05', label: 'Pertvaros (SIE-05)', v: partition, unit: 'm²', get: "L['SIE-05']", f: 'laisvas ilgis 21,18 m × 2,80 − durys 4 × 1,68' },
    { k: 'SIE-07', label: 'Sąramos (SIE-07)', v: lintels, unit: 'm', abs: q, get: "L['SIE-07']", f: 'Σ (plotis + 0,5) per 7 išorines angas' },
    // Pamatai ir paruošiamieji
    { k: 'PAM-01', label: 'Juostiniai pamatai (PAM-01, pagrindinė eilutė)', v: Pax, unit: 'm', abs: q, get: "E.lines.filter((l) => l.id === 'PAM-01' && l.mult === 1).reduce((s, l) => s + l.qty, 0)", f: 'išorinių sienų ašių perimetras (vidinių laikančių nėra)' },
    { k: 'PAM-01g', label: 'Pamatų gilinimas iki įšalo – daugiklis', v: deepMult, unit: '', get: "(E.lines.find((l) => l.id === 'PAM-01' && l.mult !== 1) || {}).mult", f: '(−150 − ⌊(−45 − 120)/10⌋·10) / 130 = 20/130' },
    { k: 'beton-geo', label: 'Juostinių pamatų betonas (pamatų modelis)', v: concrete, unit: 'm³', get: 'N.Terrain.foundation(p).concrete', f: '42,243 × (0,40 × 1,20 + 0,70 × 0,30)' },
    { k: 'beton-bom', label: 'Betonas C25/30 medžiagų žiniaraštyje', v: concrete, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Betonas C25/30').raw", f: 'tas pats pamatų tūris kaip pamatų modelyje (0,69 m³/m)' },
    { k: 'PAR-04', label: 'Augalinio grunto nukasimas (PAR-04)', v: Math.round(Aax * 1.6), unit: 'm²', get: "L['PAR-04']", f: 'round(90,5 × 1,6) – programos prielaida' },
    // Stogas
    { k: 'STO-02', label: 'Stogo šlaitų plotas (STO-02)', v: roofArea, unit: 'm²', abs: q, get: "L['STO-02']", f: '(A + P·0,7 + 0,7²·3,828) / cos 30°' },
    { k: 'STD-01', label: 'Stogo danga (STD-01)', v: roofArea, unit: 'm²', abs: q, get: "L['STD-01']", f: '= šlaitų plotas' },
    { k: 'STD-09', label: 'Latakai (STD-09)', v: eave, unit: 'm', abs: q, get: "L['STD-09']", f: 'karnizo linija: P + 2·0,7·3,828' },
    // Fasadas
    { k: 'FAS-01', label: 'Fasado tinkas (FAS-01)', v: facade, unit: 'm²', get: "L['FAS-01']", f: 'išorinis perimetras 43,774 × 3,05 − angos 11,49' },
    { k: 'FAS-06', label: 'Cokolis (FAS-06)', v: plinth, unit: 'm²', get: "L['FAS-06']", f: 'išorinis perimetras × 0,5' },
    // Langai ir durys
    { k: 'LAN-01', label: 'PVC langai (LAN-01)', v: winA, unit: 'm²', abs: q, get: "L['LAN-01']", f: 'Σ 6 langų plotų' },
    { k: 'LAN-06', label: 'Langų montavimas (LAN-06)', v: winA, unit: 'm²', abs: q, get: "L['LAN-06']", f: '= langų plotas' },
    { k: 'LAN-07', label: 'Vidaus palangės (LAN-07)', v: sills, unit: 'm', abs: q, get: "L['LAN-07']", f: 'Σ langų pločių' },
    { k: 'DUR-02', label: 'Lauko durys (DUR-02)', v: 1, unit: 'vnt', get: "L['DUR-02']", f: '1' },
    { k: 'DUR-04', label: 'Vidaus durys (DUR-04)', v: intDoors, unit: 'vnt', get: "L['DUR-04']", f: '4' },
    // Vidaus apdaila
    { k: 'GRI-01', label: 'Grindų pagrindas (GRI-01)', v: naud, unit: 'm²', abs: q, get: "L['GRI-01']", f: 'Σ grynųjų plotų' },
    { k: 'GRI-05', label: 'Ąžuolo grindys (GRI-05)', v: fOak, unit: 'm²', abs: q, get: "L['GRI-05']", f: 'svetainė + koridorius + miegamasis' },
    { k: 'GRI-07', label: 'Plytelių grindys (GRI-07)', v: fTile, unit: 'm²', abs: q, get: "L['GRI-07']", f: 'virtuvė + vonia' },
    { k: 'LUB-01', label: 'GK lubos (LUB-01)', v: naud, unit: 'm²', abs: q, get: "L['LUB-01']", f: '= grindų plotas' },
    { k: 'SAP-02', label: 'Sienų dažymas (SAP-02)', v: paint, unit: 'm²', get: "L['SAP-02']", f: 'Σ (grynasis perimetras × 2,80 − angos), be vonios' },
    { k: 'SAP-01', label: 'Sienų tinkavimas (SAP-01)', v: plaster, unit: 'm²', get: "L['SAP-01']", f: '0,5 × mūrinių (išorinių) sienų vidinis paviršius be angų, be vonios (T71: GK pertvaros netinkuojamos; patikslinta 2026-12-14, buvo 0,5 × visų dažomų sienų = 86,86) – TK-706 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'SAP-04', label: 'Sienų plytelės (SAP-04)', v: tiles, unit: 'm²', get: "L['SAP-04']", f: 'vonia: 11,96 × 2,80 − 2,22' },
    { k: 'VON-06', label: 'Hidroizoliacija (VON-06)', v: hydro, unit: 'm²', get: "L['VON-06']", f: '8,878 + 11,96 × 0,3' },
    { k: 'GRI-09', label: 'Grindjuostės (GRI-09)', v: skirting, unit: 'm', get: "L['GRI-09']", f: 'grynieji perimetrai − durų pločiai (svetainė, koridorius, miegamasis)' },
    { k: 'SIL-05', label: 'Grindų šiltinimas 15 → 25 cm (SIL-05)', v: naud, unit: 'm²', abs: q, get: "L['SIL-05']", f: 'pirmo aukšto grindų plotas (× 2 sluoksniai po 5 cm)' },
    // Sąmata pagal etapus
    { k: 'st-prep', label: 'Etapas: paruošiamieji, €', v: prep, unit: '€', get: stage('prep'), f: 'PAR-01…05' },
    { k: 'st-found', label: 'Etapas: pamatai, €', v: found, unit: '€', get: stage('found'), f: 'PAM-01 × 168 €/m × (1 + 20/130)' },
    { k: 'st-shell', label: 'Etapas: sienos ir perdangos, €', v: shell, unit: '€', get: stage('shell'), f: 'SIE-01 + SIE-05 + SIE-07 + lubų g/b perdanga po šaltu stogu PER-01 90,5 m² × 75 € (V2-E5 – realus elementas; įtraukta 2026-12-14)' },
    { k: 'st-roof', label: 'Etapas: stogas be STK, kraigų ir slėnių, €', v: roofSt, unit: '€', get: stage('roof', '/^STK|^STD-2[01]/'), f: 'STO-02 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + lietvamzdžių išvadai STD-23 5 × 45 € (įtraukta 2026-12-14; skirtumas su programos 6 vnt. – 0,2 %)' },
    { k: 'STD-23', label: 'Lietvamzdžių išvadai (STD-23)', v: pipes, unit: 'vnt', get: "L['STD-23']", f: 'R-GUT-DOWNPIPE ⌈karnizo ilgis 47,6 m ÷ 10 m⌉ = 5; programa uždarą keturšlaičio karnizą skaido į 3 atvirus ruožus (15,8 + 8 + 23,4 m) ir kiekvienam ima ⌈ruožas ÷ 10⌉ → 2 + 1 + 3 = 6 (app/js/core/facade.js:417–431) – TK-701 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'st-open', label: 'Etapas: langai ir lauko durys, €', v: openings, unit: '€', get: stage('openings'), f: 'LAN-01 + LAN-06 + DUR-02' },
    { k: 'st-fac', label: 'Etapas: fasadas, €', v: facadeSt, unit: '€', get: stage('facade'), f: 'FAS-01 + SIL-01 + FAS-06 + LAN-08' },
    { k: 'st-int', label: 'Etapas: vidaus apdaila be elektros, €', v: interior, unit: '€', get: stage('interior', '/^ELE/'), f: 'grindys, sienos, lubos, plytelės, durys, palangės, SIL-05; tinkavimas – tik mūrinių sienų dalis × 0,5 (T71)' },
    // Energija
    { k: 'Ah', label: 'Šildomas plotas Ah', v: naud, unit: 'm²', get: 'En.Ah', f: 'Σ grynųjų plotų' },
    { k: 'ua-walls', label: 'Sienų U·A', v: uaWalls, unit: 'W/K', get: 'En.el.walls.ua', f: '(42,243 × 3,10 − 11,49) × 0,1040' },
    { k: 'ua-roof', label: 'Stogo (perdangos) U·A', v: uaRoof, unit: 'W/K', get: 'En.el.roof.ua', f: '90,5 × 1,1 × 0,0906' },
    { k: 'ua-floor', label: 'Grindų ant grunto U·A', v: uaFloor, unit: 'W/K', get: 'En.el.floor.ua', f: '90,5 × 0,105 × 0,6' },
    { k: 'ua-win', label: 'Langų U·A', v: uaWin, unit: 'W/K', get: 'En.el.windows.ua', f: '9,39 × 0,9' },
    { k: 'ua-door', label: 'Lauko durų U·A', v: uaDoor, unit: 'W/K', get: 'En.el.doors.ua', f: '2,1 × 1,0' },
    { k: 'ua-edge', label: 'Pamatų mazgo Ψ·l', v: uaEdge, unit: 'W/K', get: 'En.el.edge.ua', f: '42,243 × 0,10' },
    { k: 'Henv', label: 'Henv (atitvarų šilumos perdavimas)', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'Σ U·A + Ψ·l + angų perimetras 35,8 × 0,05' },
    { k: 'HenvA', label: 'Henv(A++) norminis', v: HenvA, unit: 'W/K', get: 'En.HenvA', f: 'tie patys plotai su U(A++), Ψ(A++)' },
    { k: 'H', label: 'Bendras šilumos perdavimo koef. H', v: M.H, unit: 'W/K', get: 'En.H', f: 'Htr (+0,02·Aenv) + Hve' },
    { k: 'C1', label: 'C1 (energinio naudingumo rodiklis)', v: M.C1, unit: '', get: 'En.C1', f: 'mėnesinis balansas: QPRn / QN.PRn' },
    { k: 'north', label: 'Numatytoji šiaurė (įėjimas iš šiaurės; savininko sprendimas 2026-12-20)', v: NORTH, unit: '°', get: 'p.site.north', f: 'lauko durys d1 kairėje sienoje → šiaurė 270°' },
    { k: 'C2', label: 'C2 (karštas vanduo)', v: M.C2, unit: '', get: 'En.C2', f: 'mėnesinis PV paskirstymas' },
    { k: 'Kers', label: 'Kers (atsinaujinanti / neatsinaujinanti)', v: M.Kers, unit: '', get: 'En.Kers', f: 'aplinkos šiluma + PV / tinklo elektra' },
    { k: 'cls-hand', label: 'Energinė klasė pagal rankinius C1, C2, Kers, Henv', v: cls, get: 'En.cls', f: `C1 ${M.C1.toFixed(3)} < 0,30, C2 ${M.C2.toFixed(3)} ≤ 0,70, Kers ${M.Kers.toFixed(2)} > 1, Henv ≤ Henv(A++)` },
    // Betonas ir armatūra
    { k: 'rebar-bom', label: 'Armatūra A500 medžiagų žiniaraštyje (pamatai)', v: rebarStrip, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Armatūra A500').raw", f: '24 kg/m × 42,243 m × (1 + 20/130)' },
    { k: 'slab-conc', label: 'Lubų perdangos betonas (D.slabs)', v: slabConc, unit: 'm³', get: 'N.Core.Structure.slabsD(p).reduce((s, d) => s + d.concrete, 0)', f: '90,5 m² × 0,22 m × 0,55 (kanalinės plokštės)' },
    { k: 'slab-rebar', label: 'Lubų perdangos armatūra (D.slabs)', v: slabRebar, unit: 'kg', get: 'N.Core.Structure.slabsD(p).reduce((s, d) => s + d.rebarKg, 0)', f: '90,5 m² × 2,5 kg/m²' },
    { k: 'slab-joint', label: 'Sandūrų betonas žiniaraštyje', v: topSlab * 0.015, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Sandūrų betonas').raw", f: '90,5 × 0,015' },
    { k: 'slab-ring', label: 'Žiedinės sijos armatūra žiniaraštyje', v: slabRebar, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Žiedinio sijos armatūra').raw", f: '90,5 × 2,5' },
    // Langai ir durys (angų žiniaraštis)
    { k: 'os-win', label: 'Langų skaičius (žiniaraštis)', v: win.length, unit: 'vnt', get: 'N.OpenSched.marks(p).win', f: '6' },
    { k: 'os-door', label: 'Durų skaičius (žiniaraštis: lauko + vidaus)', v: 1 + intDoors, unit: 'vnt', get: 'N.OpenSched.marks(p).door', f: '1 + 4' },
    { k: 'os-wa', label: 'Langų plotas (žiniaraštis)', v: winA, unit: 'm²', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.area * t.qty, 0)", f: 'Σ 6 langų' },
    { k: 'os-ua', label: 'Langų U·A (žiniaraštis Uw × plotas)', v: winA * winU, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: '9,39 × 0,9' },
    { k: 'os-ud', label: 'Lauko durų U·A (žiniaraštis)', v: aO('d1') * 1.0, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind !== 'window' && t.ext).reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: '2,1 × 1,0' },
    { k: 'os-sum', label: 'Angų žiniaraščio suma', v: schedCost, unit: '€', get: 'N.OpenSched.marks(p).total', f: 'langai (LAN-01 + LAN-06 + palangės LAN-07 / LAN-08 = plotis + 0,1) + durys DUR-02 + DUR-04 × 4' },
    { k: 'os-est', label: 'Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės', v: 0, abs: 0.05, unit: '€', get: "N.OpenSched.marks(p).total - E.lines.filter((l) => /^(LAN|DUR)-/.test(l.id) && l.stage !== 'roof').reduce((s, l) => s + l.t, 0)", f: 'aritmetinė patikra' },
    // Aplinka ir pilna sąmata
    { k: 'st-land', label: 'Etapas: aplinka (numatytasis sklypas), €', v: land, unit: '€', get: stage('landscape'), f: 'tvora 104 × 20,5 + vartai 2090 + veja (720 − 99,11) × 3,5' },
    ...sumChecks(baseHand, flt),
  ],
};
