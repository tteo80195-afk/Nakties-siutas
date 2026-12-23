/* Rankinis etalonas: dviaukštis, antras aukštas pasislinkęs į rytus.
   1 a. – 10 × 7 m (x 0…1000), 2 a. – 8 × 7 m (x 400…1200): virš 1 a. vakarinės dalies (x 0…400) – plokščias stogas,
   2 a. rytinė dalis (x 1000…1200) – 2 m konsolė virš lauko. 1 a. laikanti vidinė siena x = 600 – 25 cm (silikatas,
   wallProps ASM-INT-SIL175 su 220 mm šerdimi), joje durys. Laiptai 1 a. prieškambaryje, anga 2 a. koridoriaus perdangoje.
   Projektas: tests/golden/projects/du-aukstai-poslinkis.json. app/ kodas nenaudojamas. */
const R = require('./_ranka-b.js');
const { rectA, rectP, cost, INS, U_REF, monthly, HANDLE, arithF, sumChecks, landDefault, stkGable, clsOf } = R;
const H = 2.8, d = 0.2, tb = 0.25; // aukštas, pusė išorinės sienos, laikančios sienos storis

/* Ašių kontūrai */
const A0 = rectA(0, 0, 1000, 700), P0 = rectP(0, 0, 1000, 700); // 70 m², 34 m
const A1 = rectA(400, 0, 1200, 700), P1 = rectP(400, 0, 1200, 700); // 56 m², 30 m
const free0 = rectA(0, 0, 400, 700); // 1 a. dalis be 2 a. virš jos (ašimis) – 28 m²
const cant = rectA(1000, 0, 1200, 700); // konsolė – 14 m²
const hole = 1.0 * 3.6; // laiptų anga perdangoje 100 × 360 cm

/* Grynieji kontūrai (stačiakampiai tarp sienų paviršių): išorinė −20, pertvara −6, laikanti siena −12,5 cm */
const NET = {
  a1: { lv: 0, cls: 'gyv', x: [20, 587.5], y: [20, 680] }, // svetainė
  a2: { lv: 0, cls: 'pag', x: [612.5, 980], y: [20, 344] }, // virtuvė
  a3: { lv: 0, cls: 'pag', x: [612.5, 980], y: [356, 680] }, // prieškambaris (laiptai)
  b1: { lv: 1, cls: 'gyv', x: [420, 794], y: [20, 344] }, // miegamasis
  b2: { lv: 1, cls: 'gyv', x: [806, 1180], y: [20, 344] }, // miegamasis 2
  b3: { lv: 1, cls: 'pag', x: [420, 1180], y: [356, 494], hole }, // koridorius su laiptų anga
  b4: { lv: 1, cls: 'pag', x: [420, 694], y: [506, 680] }, // vonia
  b5: { lv: 1, cls: 'gyv', x: [706, 1180], y: [506, 680] }, // kabinetas
};
Object.values(NET).forEach((r) => { r.gross = rectA(r.x[0], r.y[0], r.x[1], r.y[1]); r.a = r.gross - (r.hole || 0); r.per = rectP(r.x[0], r.y[0], r.x[1], r.y[1]); });
const sum = (f) => Object.values(NET).filter(f).reduce((s, r) => s + r.a, 0);
const naud = sum(() => true), naud0 = sum((r) => r.lv === 0), naud1 = sum((r) => r.lv === 1);
const gyv = sum((r) => r.cls === 'gyv'), pag = sum((r) => r.cls === 'pag');
const build = A0 + P0 * d + 4 * d * d + A1 + P1 * d + 4 * d * d;
const a1prog = (594 - 20) * 660 / 1e4; // jei laikanti siena imama 12 cm (pertvaros) storio

/* Angos */
const O = {
  w1: [2.4, 1.5, 0], w2: [1.5, 1.5, 0], w3: [3.0, 2.3, 0], w4: [1.2, 1.2, 0], w5: [0.9, 1.4, 0], d1: [1.0, 2.1, 0],
  w6: [1.5, 1.5, 1], w7: [1.5, 1.5, 1], w8: [1.2, 1.4, 1], w9: [1.5, 1.4, 1], w10: [0.6, 0.9, 1], d4: [0.9, 2.1, 1],
};
const a = (k) => (O[k] ? O[k][0] * O[k][1] : k === 'd3' ? 0.9 * 2.1 : 0.8 * 2.1);
const extOpen = (lv) => Object.keys(O).filter((k) => O[k][2] === lv).reduce((s, k) => s + a(k), 0); // 17,55 / 10,71
const wins = Object.keys(O).filter((k) => k[0] === 'w');
const winHst = a('w3'), winPvc = wins.reduce((s, k) => s + a(k), 0) - winHst;
const lintExt = Object.keys(O).reduce((s, k) => s + O[k][0] + 0.5, 0); // 23,2 m
// TK-605 (2026-12-14): anga > 2,4 m laikančioje sienoje – plieninė sija SIJ-01 (ilgis anga + 0,5 m), ne SIE-07. 3,0 m HST (x 150…450, y = 7 m):
// virš jos – plokščias stogas, g/b plokštė klojama x kryptimi (0 … laikanti x = 6 m: 5,68 m < 6,60 m) – į šią sieną nesiremia; 2 a. siena prasideda
// x = 4 m (angos vidurys x = 3 m – po ja sienos nėra). Apkrova – mūras virš angos (2,80 − 2,30) × 4,8 kN/m² = 2,4 kN/m (+ savasis 0,2):
// L = 3,25 m, M_Ed = 1,35 × 2,6 × 3,25² / 8 = 4,6 kNm, Ireq(L/250) ≈ 138 cm⁴ → HEB100 (20,4 kg/m) – daugiklis 20,4 / 61,3 (prielaida – tikslina konstruktorius)
const lintSij = O.w3[0] + 0.5, sijMult = 20.4 / 61.3;
const lintels = lintExt + 0.9 + 0.5 - lintSij; // + durys laikančioje sienoje (T47); − HST (TK-605)
const sills = wins.filter((k) => k !== 'w3').reduce((s, k) => s + O[k][0], 0); // HST be palangės
const d80 = 0.8 * 2.1;

/* Sienos */
const ext0 = P0 * (H + 0.3) - extOpen(0); // ne viršutinis aukštas: aukštas + perdanga
const ext1w = P1 * (H + 0.25) - extOpen(1); // viršutinis: + 25 cm (programos prielaida)
// laikanti siena x = 600: laisvas ilgis tarp išorinių sienų paviršių y 20…680 = 6,60 m; durys 90×210
const bear = 6.6 * H - a('d3');
// pertvaros: 1 a. y = 350 nuo laikančios sienos paviršiaus (612,5) iki išorinės (980) = 3,675 m; 2 a. y = 350 ir y = 500 po 7,60, x = 800 3,24, x = 700 1,74
const part0 = 3.675 * H - d80, part1 = (7.6 + 7.6 + 3.24 + 1.74) * H - 4 * d80;
const slab = A1 - hole; // perdanga po 2 a. – ašių plotas (programos konvencija) be laiptų angos

/* Stogai: pagrindinis dvišlaitis 35° virš 2 a., karnizas 50 cm; kraigas išilgai ilgesnės (8 m) kraštinės */
const pitch = (35 * Math.PI) / 180;
const Lr = 8 + 2 * d + 1.0, Wr = 7 + 2 * d + 1.0; // 9,4 × 8,4 m plane
const roofArea = (Lr * Wr) / Math.cos(pitch);
const eave = 2 * Lr, ridge = Lr, rake = 4 * (Wr / 2) / Math.cos(pitch);
const gable = 2 * 0.5 * (7 + 2 * d) * ((7 + 2 * d) / 2) * Math.tan(pitch); // frontonai išoriniame paviršiuje: pagrindas 7,4 m
// TK-251: frontonų trikampiai – mūras iki stogo (tas pats plotas kaip fasade; kaip l-virtuve ir mansarda – anksčiau čia praleisti)
const ext1 = ext1w + gable;
// plokščias stogas virš 1 a.: nuo 1 a. vakarinės sienos išorės (x = −20) iki 2 a. vakarinės sienos išorės (x = 380), y −20…720
const flat = (4.0 * (7 + 2 * d));

/* Fasadas: išorinis perimetras (ašių + 8·0,2) × aukštis − angos; viršuje + frontonai; cokolis – 1 a. išorinis perimetras × 0,5 */
const fac0 = (P0 + 8 * d) * (H + 0.3) - extOpen(0), fac1 = (P1 + 8 * d) * (H + 0.25) - extOpen(1) + gable;
const plinth = (P0 + 8 * d) * 0.5;

/* Apdaila */
const rOpen = {
  a1: a('w1') + a('w2') + a('w3') + a('d3'), a2: a('w4') + a('w5') + d80, a3: a('d1') + d80 + a('d3'),
  b1: a('w6') + d80, b2: a('w7') + a('w8') + d80, b3: a('d4') + 4 * d80, b4: a('w10') + d80, b5: a('w9') + d80,
};
const wallA = {}; Object.keys(NET).forEach((k) => (wallA[k] = NET[k].per * H - rOpen[k]));
const tiles = wallA.b4;
const paint = Object.keys(NET).filter((k) => k !== 'b4').reduce((s, k) => s + wallA[k], 0);
/* T71 (patikslinta 2026-12-14): tinkuojamas tik mūrinių sienų (išorinės SIE-01 ir laikanti x = 600 SIE-06) vidinis paviršius be angų × 0,5
   (N.EST_RULES.plasterShare); GK pertvaros netinkuojamos; vonia – plytelės visu aukščiu. Buvo: 0,5 × visų dažomų sienų. */
const masonry = {
  a1: (2 * 5.675 + 2 * 6.6) * H - a('w1') - a('w2') - a('w3') - a('d3'), // svetainė: 3 išorinės + laikanti
  a2: (3.675 + 3.24 + 3.24) * H - a('w4') - a('w5'), // virtuvė: š., r. išorinės + laikanti
  a3: (3.675 + 3.24 + 3.24) * H - a('d1') - a('d3'), // prieškambaris: p., r. išorinės + laikanti
  b1: (3.74 + 3.24) * H - a('w6'), b2: (3.74 + 3.24) * H - a('w7') - a('w8'), b3: 2 * 1.38 * H - a('d4'), b5: (4.74 + 1.74) * H - a('w9'),
};
const plaster = 0.5 * Object.values(masonry).reduce((s, v) => s + v, 0);
const hydro = NET.b4.a + NET.b4.per * 0.3;
const fOak = NET.a1.a + NET.b1.a + NET.b2.a + NET.b3.a + NET.b5.a, fTile = NET.a2.a + NET.a3.a + NET.b4.a;
const skirting = NET.a1.per - 0.9 + NET.b1.per - 0.8 + NET.b2.per - 0.8 + (NET.b3.per - 0.9 - 4 * 0.8) + NET.b5.per - 0.8;
// lubos: 1 a. prieškambario lubose – laiptų anga (−3,6), 2 a. koridoriaus lubos – visos; suma = Σ grindų plotų
const ceil = naud;

/* Pamatai: išorinių sienų ašių perimetras + laikanti vidinė siena (laisvas ilgis tarp išorinių sienų, 6,60 m) */
const pam = P0 + 6.6;
const baseZ = Math.floor((-45 - 120) / 10) * 10, deepMult = (-150 - baseZ) / 130; // kaip l-istriza: gilinimas 20 cm (tik išorinis kontūras)

/* Etapai */
const prep = cost([['PAR-01', 1], ['PAR-02', 1], ['PAR-03', 1], ['PAR-04', Math.round(A0 * 1.6)], ['PAR-05', 1], ['PAR-08', 1]]);
const found = cost([['PAM-01', pam], ['PAM-01', P0, deepMult]]);
/* V2-E5 perdangos (realūs elementai, plotas iki ašių): lubų perdanga po šaltu stogu virš 2 a. – 56 m²; 1 a. dalies, virš kurios nėra 2 a.,
   g/b plokštė po plokščiu stogu – x 0…400 → 4 × 7 = 28 m² (2 a. pasislinkęs: 1 a. plotas − 2 a. plotas = 70 − 56 = 14 netinka, nes 14 m² 2 a. – konsolė) */
const topSlab = A1, partSlab = free0;
const shell = cost([['SIE-01', ext0 + ext1], ['SIE-05', part0 + part1], ['SIE-06', bear], ['SIE-07', lintels], ['SIJ-01', lintSij, sijMult], ['PER-01', slab], ['PER-01', topSlab], ['PER-01', partSlab]]);
const roofSt = cost([['STO-01', roofArea, 0.75], ['SIL-04', roofArea, (INS.roof - 30) / 5], ['STD-01', roofArea], ['STD-09', eave], ['STD-21', ridge], ['STD-22', rake], ['STO-04', flat], ['STD-06', flat]]);
// gegnės 50×175 kas 80 cm (programos parinktas skerspjūvis), lotos, kontrlotos, plėvelė; lietvamzdžiai – 2 karnizai po 9,4 m → ⌈9,4/10⌉ = 1 kiekvienam
const STK = stkGable(Lr, Wr, 35, [0.05, 0.175]);
const pipes = 2 * Math.ceil(Lr / 10 - 1e-9);
const roofFull = roofSt + STK.cost + cost([['STD-23', pipes]]);
const facadeSt = cost([['FAS-01', fac0 + fac1], ['SIL-01', fac0 + fac1, (INS.wall - 20) / 5], ['FAS-06', plinth], ['LAN-08', sills + 0.1 * (wins.length - 1)]]);
const openings = cost([['LAN-01', winPvc], ['LAN-05', winHst], ['LAN-06', winPvc + winHst], ['DUR-02', 1], ['DUR-02', 1, 1.15]]);
const interior = cost([['GRI-01', naud], ['GRI-05', fOak], ['GRI-07', fTile], ['GRI-09', skirting], ['SAP-04', tiles], ['VON-06', hydro], ['SAP-01', plaster], ['SAP-02', paint],
  ['LUB-01', ceil], ['SIL-05', naud0, (INS.floor - 15) / 5], ['LAN-07', sills], ['DUR-04', 6], ['LAI-01', 1]]);

/* Energija (programos konvencija: sienų ašys × (aukštas + perdanga), grindys / stogai – ašių plotai) */
const wallsE = P0 * (H + 0.3) - extOpen(0) + P1 * (H + 0.3) - extOpen(1);
const fF = 0.6;
const uaWalls = wallsE * INS.uWall;
const roofLow = free0, roofTop = A1 * 1.1; // 1 a. plokščias stogas (ašimis) ir šaltas stogas virš 2 a. × 1,1
const uaRoof = (roofLow + roofTop) * INS.uRoof;
const uaFloor = A0 * INS.uFloor * fF + cant * 0.15; // grindys ant grunto + konsolės grindys virš lauko (programos U 0,15)
const uaWin = winPvc * 0.9 + winHst * 0.95, winA = winPvc + winHst;
const doorA = a('d1') + a('d4'), uaDoor = doorA * 1.0;
const uaEdge = P0 * 0.1;
const perOp = Object.keys(O).reduce((s, k) => s + 2 * (O[k][0] + O[k][1]), 0); // 72 m
const Henv = uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge + perOp * U_REF.psiOp;
const HenvA = wallsE * U_REF.wall + (roofLow + roofTop) * U_REF.roof + A0 * U_REF.floor * fF + cant * U_REF.floor + winA * U_REF.win + doorA * U_REF.door + P0 * U_REF.psiFw + perOp * U_REF.psiOp;
const az = { w1: 0, w2: 270, w3: 180, w4: 0, w5: 90, w6: 0, w7: 0, w8: 90, w9: 180, w10: 180 };
const M = monthly({ Ah: naud, V: naud * H, UA: uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge, Aenv: wallsE + roofLow + roofTop + A0 + cant + winA + doorA,
  ref: { walls: wallsE, roof: roofLow + roofTop, floor: A0 * fF + cant, win: winA, doors: doorA }, win: wins.map((k) => [a(k), az[k], 0.8]), solar: 3 });

const cls = clsOf({ C1: M.C1, C2: M.C2, Kers: M.Kers, Henv, HenvA });

/* Betonas ir armatūra. Juostiniai pamatai: išorinis kontūras – pamatų modelio skerspjūvis su gilinimu (padas −1,70: 0,40 × 1,20 + 0,70 × 0,30 =
   0,69 m³/m); laikanti vidinė siena – tipinis (padas −1,50, vidus neįšąla) su jos storiu 0,25: 0,25 × 1,00 + 0,55 × 0,30 = 0,415 m³/m (N.Terrain.stripSection
   prielaida: viršus −0,20, pado aukštis 0,30, padas 0,30 platesnis). Armatūra – PAM-01 norma 24 kg/m (pagrindinė + gilinimo × 20/130 eilutės).
   Perdangos (D.slabs): kanalinės – storis 300 − 80 = 220 mm × 0,55, armatūra 2,5 kg/m²; plokščio stogo monolitinė plokštė – 220 mm × 1, 90 kg/m³. */
const stripConc = P0 * 0.69 + 6.6 * 0.415;
const tS = 0.22;
const monoConc = partSlab * tS, monoRebar = monoConc * 90;
const rebarBom = 24 * (pam + P0 * deepMult) + monoRebar;
const concBom = stripConc + monoConc;

/* Langai ir durys */
const schedCost = cost([['LAN-01', winPvc], ['LAN-05', winHst], ['LAN-06', winA], ['LAN-07', sills], ['LAN-08', sills + 0.1 * (wins.length - 1)], ['DUR-02', 1], ['DUR-02', 1, 1.15], ['DUR-04', 6]]) + HANDLE.lever * 8;

/* Aplinka (numatytasis sklypas 30 × 24 m) ir pilna sąmata */
const land = landDefault(720, 108, A0 + P0 * d + 4 * d * d);
const flt = arithF();
const baseHand = prep + found + shell + roofFull + openings + facadeSt + interior + land;
const sd = (k) => `N.Core.Structure.slabsD(p).filter((d) => d.kind === '${k}')`;

const lv = (li) => `A.levels.find((l) => l.li === ${li})`;
const rm = (id) => `${lv(NET[id].lv)}.rooms.find((r) => r.id === '${id}').net`;
const stage = (s, ex) => `E.lines.filter((l) => l.stage === '${s}' && l.tag !== 'extras' && !${R.COMPL_SRC}.test(l.id)${ex ? ` && !${ex}.test(l.id)` : ''}).reduce((s, l) => s + l.t, 0)`;
const q = 0.05;

module.exports = {
  id: 'du-aukstai-poslinkis', order: 2, title: 'Dviaukštis su pasislinkusiu antru aukštu',
  notes: [
    '1 a. 10 × 7 m, 2 a. 8 × 7 m pasislinkęs 4 m į rytus: virš 1 a. 4 × 7 m dalies – plokščias stogas, 2 a. 2 × 7 m konsolė. Sienos 40 cm, pertvaros 12 cm, laikanti vidinė siena 25 cm (15 + 220 + 15 mm, wallProps), aukščiai 2,80 m, perdanga 30 cm g/b. Stogas – dvišlaitis 35°, karnizas 50 cm.',
    'Laiptai 100 × 360 cm 1 a. prieškambaryje; jų anga 3,6 m² 2 a. koridoriaus perdangoje: atimama iš koridoriaus grindų ploto ir iš perdangos (T48).',
    'Grynieji plotai – tarp sienų paviršių: prie laikančios sienos atimama pusė JOS storio (12,5 cm), ne pertvaros (6 cm).',
    'Pertvaros ir laikanti siena – laisvu ilgiu tarp sienų paviršių; išorinis mūras – ašių metodu, frontonų trikampiai – mūre iki stogo (TK-251, pridėta 2026-12-14); fasadas, cokolis ir plokščias stogas – išorinio paviršiaus matmenimis. Laikančios sienos pamatas – laisvu ilgiu 6,60 m (ašimis 7,0 m; skirtumas < 1 %).',
    'Programos deklaruotos prielaidos: PAR-04 × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos plotis + 0,5 m (ir laikančios sienos angai – T47); tinkuojama 0,5 mūrinių sienų paviršiaus (T71); STO × 0,75 (CED-11); konsolės grindų U 0,15; perdangos plotas – iki sienų ašių.',
    'Inžinerija (mep), šviestuvai ir laiptų turėklai (LAI-04) – tik aritmetinė patikra (kiekis × kaina = eilutė); konsolės apačios (sofito) apdaila programoje nenumatyta – nekiekinama ir čia.',
  ],
  checks: [
    { k: 'axis', label: 'Plotas iki sienų ašių', v: A0 + A1, unit: 'm²', get: 'A.axis', f: '70 + 56' },
    { k: 'build', label: 'Statybinis plotas', v: build, unit: 'm²', get: 'A.build', f: '(70 + 34·0,2 + 0,16) + (56 + 30·0,2 + 0,16)' },
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: 'Σ grynųjų plotų − laiptų anga 3,6' },
    { k: 'naud0', label: '1 aukšto naudingasis plotas', v: naud0, unit: 'm²', get: lv(0) + '.naud', f: '37,455 + 11,907 + 11,907' },
    { k: 'naud1', label: '2 aukšto naudingasis plotas', v: naud1, unit: 'm²', get: lv(1) + '.naud', f: '2 × 12,118 + (10,488 − 3,6) + 4,768 + 8,248' },
    { k: 'gyv', label: 'Gyvenamasis plotas', v: gyv, unit: 'm²', get: 'A.gyv', f: 'svetainė + 2 miegamieji + kabinetas' },
    { k: 'pag', label: 'Pagalbinis plotas', v: pag, unit: 'm²', get: 'A.pag', f: 'virtuvė + prieškambaris + koridorius + vonia' },
    { k: 'r-a1', label: 'Svetainė (prie laikančios sienos)', v: NET.a1.a, unit: 'm²', get: rm('a1'), f: `5,675 × 6,60 (jei siena 12 cm – ${a1prog.toFixed(3)})` },
    { k: 'r-a2', label: 'Virtuvė (prie laikančios sienos)', v: NET.a2.a, unit: 'm²', get: rm('a2'), f: '3,675 × 3,24' },
    { k: 'r-a3', label: 'Prieškambaris (prie laikančios sienos)', v: NET.a3.a, unit: 'm²', get: rm('a3'), f: '3,675 × 3,24' },
    { k: 'r-b3', label: '2 a. koridorius be laiptų angos', v: NET.b3.a, unit: 'm²', get: rm('b3'), f: '7,60 × 1,38 − 1,0 × 3,6' },
    { k: 'r-b5', label: '2 a. kabinetas (konsolėje)', v: NET.b5.a, unit: 'm²', get: rm('b5'), f: '4,74 × 1,74' },
    { k: 'SIE-01', label: 'Išorinės sienos (SIE-01), abu aukštai', v: ext0 + ext1, unit: 'm²', abs: 0.1, get: "L['SIE-01']", f: '34 × 3,10 − 17,55 + 30 × 3,05 − 10,71 + frontonai 2 × ½ × 7,4 × 3,7 × tg 35° (TK-251: frontonai – mūras; ankstesnis rankinis be jų)' },
    { k: 'SIE-06', label: 'Laikanti vidinė siena (SIE-06)', v: bear, unit: 'm²', get: "L['SIE-06']", f: '6,60 × 2,80 − 1,89' },
    { k: 'SIE-05', label: 'Pertvaros (SIE-05), abu aukštai', v: part0 + part1, unit: 'm²', get: "L['SIE-05']", f: '3,675 × 2,8 − 1,68 + 20,18 × 2,8 − 4 × 1,68' },
    { k: 'SIE-07', label: 'Sąramos (SIE-07)', v: lintels, unit: 'm', abs: q, get: "L['SIE-07']", f: 'Σ (plotis + 0,5) per 11 išorinių angų ≤ 2,4 m + laikančios sienos durys 0,9 + 0,5 (T47 ištaisyta); 3,0 m HST – SIJ-01 (TK-605, 2026-12-14: rankinis 24,6 → 21,1 m pagal priimtą taisyklę, ne klaida)' },
    { k: 'SIJ-ang', label: 'Plieninė sija virš 3,0 m HST (SIJ-01, TK-605)', v: lintSij, unit: 'm', abs: 0.01, get: "E.lines.filter((l) => l.id === 'SIJ-01' && /virš angos/.test(l.name || '')).reduce((s, l) => s + l.qty, 0)", f: '3,00 + 2 × 0,25 m atramos = 3,5 m; HEB100 (M_Ed 4,6 kNm – tik mūras virš angos)' },
    { k: 'SIJ-ang-k', label: 'SIJ-01 virš HST: daugiklis (profilio masė ÷ 61,3)', v: sijMult, unit: '', abs: 0.001, get: "(E.lines.find((l) => l.id === 'SIJ-01' && /virš angos/.test(l.name || '')) || {}).mult", f: 'HEB100 20,4 kg/m ÷ 61,3' },
    { k: 'PER-01', label: 'G/b perdanga po 2 a. (PER-01)', v: slab, unit: 'm²', abs: q, get: "E.lines.filter((l) => l.id === 'PER-01' && l.sub === 'slab:1').reduce((s, l) => s + l.qty, 0)", f: '56 − laiptų anga 3,6 (tik tarpaukštinė perdanga; plokščio stogo plokštė – atskira eilutė)' },
    { k: 'PAM-01', label: 'Juostiniai pamatai (PAM-01, pagrindinė eilutė)', v: pam, unit: 'm', abs: q, get: "E.lines.filter((l) => l.id === 'PAM-01' && l.mult === 1).reduce((s, l) => s + l.qty, 0)", f: '34 + laikanti siena 6,60' },
    { k: 'PAR-04', label: 'Augalinio grunto nukasimas (PAR-04)', v: Math.round(A0 * 1.6), unit: 'm²', get: "L['PAR-04']", f: 'round(70 × 1,6)' },
    { k: 'STO-01', label: 'Pagrindinio stogo šlaitai (STO-01)', v: roofArea, unit: 'm²', abs: q, get: "L['STO-01']", f: '9,4 × 8,4 / cos 35°' },
    { k: 'STD-09', label: 'Latakai (STD-09)', v: eave, unit: 'm', abs: q, get: "L['STD-09']", f: '2 × 9,4' },
    { k: 'STD-21', label: 'Kraigas (STD-21)', v: ridge, unit: 'm', abs: q, get: "L['STD-21']", f: '9,4' },
    { k: 'STD-22', label: 'Vėjalentės (STD-22)', v: rake, unit: 'm', abs: q, get: "L['STD-22']", f: '4 × 4,2 / cos 35°' },
    { k: 'STO-04', label: 'Plokščias stogas virš 1 a. (STO-04)', v: flat, unit: 'm²', abs: q, get: "L['STO-04']", f: 'išorės matmenimis 4,0 × 7,4 (ašimis 4 × 7 = 28)' },
    { k: 'STD-06', label: 'Plokščio stogo PVC membrana (STD-06)', v: flat, unit: 'm²', abs: q, get: "L['STD-06']", f: '= plokščio stogo plotas' },
    { k: 'FAS-01', label: 'Fasado tinkas (FAS-01)', v: fac0 + fac1, unit: 'm²', get: "L['FAS-01']", f: '35,6 × 3,10 − 17,55 + 31,6 × 3,05 − 10,71 + frontonai 2 × 7,4 × 3,7 × tg35° / 2' },
    { k: 'gable', label: 'Frontonai (fasado dalis virš 2 a. sienų)', v: gable, unit: 'm²', get: 'N.RoofGeo.quantities(p).main.gable', f: '2 × ½ × 7,4 × 3,7 × tg 35°' },
    { k: 'FAS-06', label: 'Cokolis (FAS-06)', v: plinth, unit: 'm²', get: "L['FAS-06']", f: '1 a. išorinis perimetras 35,6 × 0,5' },
    { k: 'LAN-01', label: 'PVC langai (LAN-01)', v: winPvc, unit: 'm²', abs: q, get: "L['LAN-01']", f: 'Σ langų be HST' },
    { k: 'LAN-05', label: 'HST terasos durys-langas (LAN-05)', v: winHst, unit: 'm²', abs: q, get: "L['LAN-05']", f: '3,0 × 2,3' },
    { k: 'LAN-07', label: 'Vidaus palangės (LAN-07)', v: sills, unit: 'm', abs: q, get: "L['LAN-07']", f: 'Σ langų su palange pločių' },
    { k: 'DUR-04', label: 'Vidaus durys (DUR-04)', v: 6, unit: 'vnt', get: "L['DUR-04']", f: '2 + 4' },
    { k: 'LAI-01', label: 'Mediniai laiptai (LAI-01)', v: 1, unit: 'kompl.', get: "L['LAI-01']", f: '1' },
    { k: 'GRI-01', label: 'Grindų pagrindas (GRI-01)', v: naud, unit: 'm²', abs: q, get: "L['GRI-01']", f: 'Σ grynųjų plotų' },
    { k: 'LUB-01', label: 'GK lubos (LUB-01)', v: ceil, unit: 'm²', abs: q, get: "L['LUB-01']", f: 'Σ grindų plotų (anga – 1 a. lubose, ne 2 a.)' },
    { k: 'SAP-02', label: 'Sienų dažymas (SAP-02)', v: paint, unit: 'm²', get: "L['SAP-02']", f: 'Σ (grynasis perimetras × 2,80 − angos), be vonios' },
    { k: 'SAP-04', label: 'Sienų plytelės (SAP-04)', v: tiles, unit: 'm²', get: "L['SAP-04']", f: 'vonia 8,96 × 2,80 − 2,22' },
    { k: 'GRI-09', label: 'Grindjuostės (GRI-09)', v: skirting, unit: 'm', get: "L['GRI-09']", f: 'grynieji perimetrai − durų pločiai' },
    { k: 'SIL-05', label: 'Grindų šiltinimas (SIL-05)', v: naud0, unit: 'm²', abs: q, get: "L['SIL-05']", f: '1 a. grindų plotas' },
    { k: 'st-prep', label: 'Etapas: paruošiamieji, €', v: prep, unit: '€', get: stage('prep'), f: 'PAR-01…05' },
    { k: 'st-found', label: 'Etapas: pamatai, €', v: found, unit: '€', get: stage('found'), f: 'PAM-01 (40,6 m) + gilinimas 34 m × 20/130' },
    { k: 'st-shell', label: 'Etapas: sienos ir perdangos, €', v: shell, unit: '€', get: stage('shell'), f: 'SIE-01 + SIE-05 + SIE-06 + SIE-07 + SIJ-01 virš HST (TK-605) + PER-01 (52,4 + lubos po šaltu stogu 56 + plokščio stogo plokštė 28 m²) × 75 € (V2-E5 perdangos įtrauktos 2026-12-14; likęs skirtumas – plokštė 28 vs 14 m², TK-702) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'slab-part', label: 'G/b plokštė virš 1 a. dalies be 2 a. (po plokščiu stogu)', v: partSlab, unit: 'm²', get: `${sd('part')}.reduce((s, d) => s + d.area, 0)`, f: '1 a. dalis x 0…400 (ašimis) 4 × 7 = 28 m²; programa ima 1 a. plotas − 2 a. plotas = 70 − 56 = 14, bet 14 m² 2 a. ploto yra konsolė už 1 a. ribų (app/js/core/structure.js:653–662) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'slab-mid-c', label: 'Tarpaukštinės perdangos betonas (D.slabs)', v: slab * tS * 0.55, unit: 'm³', get: `${sd('mid')}.reduce((s, d) => s + d.concrete, 0)`, f: '52,4 × 0,22 × 0,55 (kanalinės plokštės)' },
    { k: 'slab-mid-r', label: 'Tarpaukštinės perdangos armatūra (D.slabs)', v: slab * 2.5, unit: 'kg', get: `${sd('mid')}.reduce((s, d) => s + d.rebarKg, 0)`, f: '52,4 × 2,5 kg/m²' },
    { k: 'slab-top-c', label: 'Lubų perdangos po šaltu stogu betonas (D.slabs)', v: topSlab * tS * 0.55, unit: 'm³', get: `${sd('top')}.reduce((s, d) => s + d.concrete, 0)`, f: '56 × 0,22 × 0,55' },
    { k: 'slab-part-c', label: 'Plokščio stogo plokštės betonas (D.slabs)', v: monoConc, unit: 'm³', get: `${sd('part')}.reduce((s, d) => s + d.concrete, 0)`, f: '28 × 0,22 (monolitinė) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'slab-part-r', label: 'Plokščio stogo plokštės armatūra (D.slabs)', v: monoRebar, unit: 'kg', get: `${sd('part')}.reduce((s, d) => s + d.rebarKg, 0)`, f: '6,16 m³ × 90 kg/m³ – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'beton-strip', label: 'Juostinių pamatų betonas (išorinis kontūras, pamatų modelis)', v: P0 * 0.69, unit: 'm³', get: 'N.Terrain.foundation(p).concrete', f: '34 × (0,40 × 1,20 + 0,70 × 0,30)' },
    { k: 'beton-bom', label: 'Betonas C25/30 medžiagų žiniaraštyje', v: concBom, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Betonas C25/30').raw", f: 'pamatai 34 × 0,69 + 6,6 × 0,415 + plokščio stogo plokštė 28 × 0,22; programa: plokštė 14 m² (TK-702) × norma 0,20 m³/m², nors perdangos storis 220 mm (TK-703, app/js/quantities.js:31) – TK-702 ir TK-703 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'rebar-bom', label: 'Armatūra A500 medžiagų žiniaraštyje', v: rebarBom, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Armatūra A500').raw", f: '24 × (40,6 + 34 × 20/130) + plokštė 6,16 m³ × 90 kg/m³; programa: 14 m² × 18 kg/m² – TK-702 ir TK-703 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'slab-joint', label: 'Sandūrų betonas žiniaraštyje (kanalinės perdangos)', v: (slab + topSlab) * 0.015, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Sandūrų betonas').raw", f: '(52,4 + 56) × 0,015' },
    { k: 'slab-ring', label: 'Žiedinės sijos armatūra žiniaraštyje', v: (slab + topSlab) * 2.5, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Žiedinio sijos armatūra').raw", f: '(52,4 + 56) × 2,5' },
    { k: 'st-roof', label: 'Etapas: stogas be STK, €', v: roofSt + cost([['STD-23', pipes]]), unit: '€', get: stage('roof', '/^STK|^LAN-10$/'), f: 'STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 + STO-04 + STD-06 + STD-23 2 × 45 (išvadai įtraukti 2026-12-14)' },
    { k: 'STK-01', label: 'Gegnių tūris (STK-01)', v: STK.m3, unit: 'm³', get: "L['STK-01']", f: `${STK.n} gegnės (2 × (⌈940/80⌉ + 1)) × ${STK.raf.toFixed(3)} m × 0,05 × 0,175` },
    { k: 'st-roof-all', label: 'Etapas: stogas su konstrukcija (STK), €', v: roofFull, unit: '€', get: stage('roof', '/^LAN-10$/'), f: '(be Išorės frontono langelių LAN-10 – jų kiekis pagal frontonų plotą tikrinamas tik aritmetiškai) + gegnės, lotos (šlaitai ÷ 0,33), kontrlotos (= gegnių ilgis), plėvelė × 1,1' },
    { k: 'st-fac', label: 'Etapas: fasadas, €', v: facadeSt, unit: '€', get: stage('facade'), f: 'FAS-01 + SIL-01 (20 → 25 cm, 1 sluoksnis) + FAS-06 + išorinės palangės Σ (plotis + 0,1)' },
    { k: 'st-open', label: 'Etapas: langai ir lauko durys, €', v: openings, unit: '€', get: stage('openings'), f: 'LAN-01 + LAN-05 + LAN-06 + DUR-02 + DUR-02 × 1,15' },
    { k: 'st-int', label: 'Etapas: vidaus apdaila be elektros ir turėklų, €', v: interior, unit: '€', get: stage('interior', '/^ELE|^LAI-04/'), f: 'grindys, sienos, lubos, plytelės, durys, palangės, laiptai, SIL-05; tinkas – tik mūrinių sienų paviršius × 0,5 (T71)' },
    { k: 'SAP-01', label: 'Sienų tinkavimas (SAP-01)', v: plaster, unit: 'm²', get: "L['SAP-01']", f: '0,5 × Σ mūrinių sienų (išorinės + laikanti) vidinio paviršiaus be angų, be vonios (T71)' },
    { k: 'Ah', label: 'Šildomas plotas Ah', v: naud, unit: 'm²', get: 'En.Ah', f: 'Σ grynųjų plotų' },
    { k: 'ua-walls', label: 'Sienų U·A', v: uaWalls, unit: 'W/K', get: 'En.el.walls.ua', f: '(34 + 30) × 3,10 − 28,26' },
    { k: 'ua-roof', label: 'Stogų U·A (plokščias + šaltas)', v: uaRoof, unit: 'W/K', get: 'En.el.roof.ua', f: '(28 + 56 × 1,1) × 0,0906' },
    { k: 'ua-floor', label: 'Grindų U·A (gruntas + konsolė)', v: uaFloor, unit: 'W/K', get: 'En.el.floor.ua', f: '70 × 0,105 × 0,6 + 14 × 0,15' },
    { k: 'ua-win', label: 'Langų U·A', v: uaWin, unit: 'W/K', get: 'En.el.windows.ua', f: '17,37 × 0,9 + 6,9 × 0,95' },
    { k: 'ua-door', label: 'Lauko durų U·A', v: uaDoor, unit: 'W/K', get: 'En.el.doors.ua', f: '(2,1 + 1,89) × 1,0' },
    { k: 'Henv', label: 'Henv', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'Σ U·A + Ψ·l + 72 × 0,05' },
    { k: 'HenvA', label: 'Henv(A++)', v: HenvA, unit: 'W/K', get: 'En.HenvA', f: 'tie patys plotai su U(A++)' },
    { k: 'H', label: 'H (Htr + Hve)', v: M.H, unit: 'W/K', get: 'En.H', f: 'Htr (+0,02·Aenv) + Hve' },
    { k: 'C1', label: 'C1', v: M.C1, unit: '', get: 'En.C1', f: 'mėnesinis balansas' },
    { k: 'Kers', label: 'Kers', v: M.Kers, unit: '', get: 'En.Kers', f: 'aplinkos šiluma + PV / tinklo elektra' },
    { k: 'C2', label: 'C2', v: M.C2, unit: '', get: 'En.C2', f: 'karštas vanduo, mėnesinis PV paskirstymas' },
    { k: 'cls-hand', label: 'Energinė klasė pagal rankinius C1, C2, Kers, Henv', v: cls, get: 'En.cls', f: `C1 ${M.C1.toFixed(3)}, C2 ${M.C2.toFixed(3)}, Kers ${M.Kers.toFixed(2)}` },
    // Langai ir durys (angų žiniaraštis)
    { k: 'os-win', label: 'Langų skaičius (žiniaraštis)', v: wins.length, unit: 'vnt', get: 'N.OpenSched.marks(p).win', f: '5 + 5' },
    { k: 'os-door', label: 'Durų skaičius (žiniaraštis: lauko + vidaus)', v: 8, unit: 'vnt', get: 'N.OpenSched.marks(p).door', f: '2 + 6' },
    { k: 'os-wa', label: 'Langų plotas (žiniaraštis)', v: winA, unit: 'm²', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.area * t.qty, 0)", f: '17,37 + HST 6,9' },
    { k: 'os-ua', label: 'Langų U·A (žiniaraštis Uw × plotas)', v: uaWin, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: 'PVC 0,9; HST 0,9 + 0,05' },
    { k: 'os-ud', label: 'Lauko durų U·A (žiniaraštis)', v: uaDoor, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind !== 'window' && t.ext).reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: '(2,1 + 1,89) × 1,0' },
    { k: 'os-sum', label: 'Angų žiniaraščio suma', v: schedCost, unit: '€', get: 'N.OpenSched.marks(p).total', f: 'langai + montavimas + palangės (vidaus = plotis, išorės = plotis + 0,1; HST be palangių) + durys' },
    { k: 'os-est', label: 'Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės', v: 0, abs: 0.05, unit: '€', get: "N.OpenSched.marks(p).total - E.lines.filter((l) => /^(LAN|DUR)-/.test(l.id) && l.stage !== 'roof').reduce((s, l) => s + l.t, 0)", f: 'aritmetinė patikra' },
    { k: 'st-land', label: 'Etapas: aplinka (numatytasis sklypas), €', v: land, unit: '€', get: stage('landscape'), f: 'tvora 104 × 20,5 + vartai 2090 + veja (720 − 76,96) × 3,5' },
    ...sumChecks(baseHand, flt),
  ],
};
