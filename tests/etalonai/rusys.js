/* Rankinis etalonas: vienaukštis namas su daliniu rūsiu.
   1 a. – 12 × 8 m (ašimis), rūsys (lygis −1, aukštis 2,50 m, perdanga 30 cm) – tik vakarinėje dalyje x 0…700 (7 × 8 m).
   Rūsyje: techninė, sandėlis, koridorius su g/b laiptais (anga – 1 a. prieškambario perdangoje), sporto kambarys su langu šviesos šulinyje.
   Projektas: tests/golden/projects/rusys.json. app/ kodas nenaudojamas. */
const R = require('./_ranka-b.js');
const { rectA, rectP, cost, INS, U_REF, monthly, HANDLE, arithF, sumChecks, landDefault, stkGable, clsOf } = R;
const H0 = 2.8, Hb = 2.5, slabB = 0.3, d = 0.2;

const A0 = rectA(0, 0, 1200, 800), P0 = rectP(0, 0, 1200, 800); // 96 m², 40 m
const Ab = rectA(0, 0, 700, 800), Pb = rectP(0, 0, 700, 800); // 56 m², 30 m
const hole = 1.0 * 3.6;

/* Grynieji kontūrai: išorinė siena −20 cm, pertvara −6 cm. Rūsio rytinė siena x = 700 – rūsio išorinė siena. */
const NET = {
  m1: { lv: -1, cls: 'pag', x: [20, 294], y: [20, 394] }, // techninė
  m2: { lv: -1, cls: 'pag', x: [20, 294], y: [406, 780] }, // sandėlis
  m3: { lv: -1, cls: 'pag', x: [306, 444], y: [20, 780] }, // koridorius (laiptai – jo grindų plotas lieka)
  m4: { lv: -1, cls: 'gyv', x: [456, 680], y: [20, 780] }, // sporto kambarys
  c2: { lv: 0, cls: 'pag', x: [20, 294], y: [20, 494] }, // virtuvė
  c1: { lv: 0, cls: 'pag', x: [306, 494], y: [20, 494], hole }, // prieškambaris su laiptų anga
  c3: { lv: 0, cls: 'gyv', x: [506, 1180], y: [20, 494] }, // svetainė
  c4: { lv: 0, cls: 'gyv', x: [20, 494], y: [506, 780] }, // miegamasis
  c5: { lv: 0, cls: 'pag', x: [506, 794], y: [506, 780] }, // vonia
  c6: { lv: 0, cls: 'gyv', x: [806, 1180], y: [506, 780] }, // miegamasis 2
};
Object.values(NET).forEach((r) => { r.a = rectA(r.x[0], r.y[0], r.x[1], r.y[1]) - (r.hole || 0); r.per = rectP(r.x[0], r.y[0], r.x[1], r.y[1]); });
const sum = (f) => Object.values(NET).filter(f).reduce((s, r) => s + r.a, 0);
const naud = sum(() => true), naudB = sum((r) => r.lv < 0), naud0 = sum((r) => r.lv === 0);
const gyv = sum((r) => r.cls === 'gyv'), pag = sum((r) => r.cls === 'pag');
const build = A0 + P0 * d + 4 * d * d + Ab + Pb * d + 4 * d * d;

/* Angos */
const O = { d1: [1.0, 2.1], w1: [1.2, 1.2], w2: [0.9, 1.4], w3: [2.4, 1.5], w4: [1.5, 1.5], w5: [1.5, 1.4], w6: [0.6, 0.9], w7: [1.5, 1.4], w8: [0.9, 1.4] };
const v1 = [1.0, 0.5]; // rūsio langas
const a = (k) => (k === 'v1' ? v1[0] * v1[1] : O[k] ? O[k][0] * O[k][1] : 0.8 * 2.1);
const ext0 = Object.keys(O).reduce((s, k) => s + a(k), 0); // 16,65 m²
const win0 = ext0 - a('d1'); // 14,55 m²
const d80 = 0.8 * 2.1;
const lintels = Object.keys(O).reduce((s, k) => s + O[k][0] + 0.5, 0); // 16,0 m (rūsio langas – monolitinėje sienoje)
const sills = Object.keys(O).filter((k) => k[0] === 'w').reduce((s, k) => s + O[k][0], 0) + v1[0];

/* Sienos (1 a. – vienintelis antžeminis, todėl viršutinis: aukštas + 25 cm) */
// TK-251: frontonų trikampiai virš 1 a. sienų – mūras iki stogo (kaip l-virtuve ir mansarda; anksčiau čia buvo praleisti, nors fasade įskaičiuoti)
const sie01Wall = P0 * (H0 + 0.25) - ext0;
const sie05 = (4.74 + 4.74 + 2.74 + 11.6 + 2.74) * H0 - 5 * d80; // laisvi ilgiai: x=300 (y 20…494), x=500 (y 20…494 ir 506…780), y=500 (x 20…1180), x=800 (y 506…780)
const sie06b = (7.6 + 2.74 + 7.6) * Hb - 3 * d80; // rūsio vidinės: x=300, y=400 (x 20…294), x=450

/* Rūsys ir pamatai */
const depth = (250 + 30 + 40) / 100; // aukštas + perdanga + 0,4 m pagrindas – programos prielaida
const pam04 = (7 + 2 * d) * (8 + 2 * d) * depth; // iškasa – bent išorinis rūsio kontūras 7,4 × 8,4
const hh = Hb + slabB;
const pam05 = Pb * hh - a('v1'); // monolitinės sienos – ašių metodu, be lango angos
const pam06 = (Pb + 8 * d) * hh - a('v1'); // hidroizoliacija – išoriniame paviršiuje
const pam07 = Ab; // grindų plokštė – ašių plotas (programos konvencija)
const perB = Ab - hole; // perdanga virš rūsio be laiptų angos
// juostiniai pamatai – tik ten, kur po 1 a. išorine siena nėra rūsio sienos: š. 5 m + r. 8 m + p. 5 m
const pam01 = 5 + 8 + 5;
const baseZ = Math.floor((-45 - 120) / 10) * 10, deepMult = (-150 - baseZ) / 130; // juostiniai be rūsio – iki įšalo (20 cm gilinimas)

/* Stogas – dvišlaitis 40°, karnizas 50 cm, kraigas išilgai 12 m kraštinės */
const pitch = (40 * Math.PI) / 180;
const Lr = 12 + 2 * d + 1.0, Wr = 8 + 2 * d + 1.0; // 13,4 × 9,4
const roofArea = (Lr * Wr) / Math.cos(pitch), eave = 2 * Lr, ridge = Lr, rake = 4 * (Wr / 2) / Math.cos(pitch);
const gable = (8 + 2 * d) * ((8 + 2 * d) / 2) * Math.tan(pitch); // 2 × ½ × 8,4 × 4,2 × tg 40°

const sie01 = sie01Wall + gable;

/* Fasadas */
const facade = (P0 + 8 * d) * (H0 + 0.25) - ext0 + gable;
const plinth = (P0 + 8 * d) * 0.5;

/* Apdaila */
const rOpen = {
  m1: d80, m2: d80, m3: 3 * d80, m4: d80 + a('v1'),
  c2: a('w1') + a('w2') + d80, c1: a('d1') + 3 * d80, c3: a('w3') + a('w4') + 3 * d80, c4: a('w5') + d80, c5: a('w6') + d80, c6: a('w7') + a('w8') + d80,
};
const wallA = {}; Object.keys(NET).forEach((k) => (wallA[k] = NET[k].per * (NET[k].lv < 0 ? Hb : H0) - rOpen[k]));
const tiles = wallA.c5;
const paint = Object.keys(NET).filter((k) => k !== 'c5').reduce((s, k) => s + wallA[k], 0);
/* T71 (patikslinta 2026-12-14): tinkuojamas tik MŪRINIŲ sienų vidinis paviršius × 0,5 (N.EST_RULES.plasterShare; mūrinės – SIE-01…03, SIE-06).
   1 a.: išorinės keraminių blokelių sienos (SIE-01); GK pertvaros – ne. Rūsys: išorinės sienos – monolitinis g/b (PAM-05, ne mūras) – netinkuojamos;
   vidinės rūsio sienos sąmatoje – mūrinės SIE-06 („Rūsio vidinės sienos“) – tinkuojamos. Vonia – plytelės visu aukščiu. Buvo: 0,5 × visų dažomų sienų. */
const masonry = {
  m1: (3.74 + 2.74) * Hb - d80, m2: (3.74 + 2.74) * Hb - d80, // techninė, sandėlis: x = 300 ir y = 400
  m3: (7.6 + 7.6) * Hb - 3 * d80, m4: 7.6 * Hb - d80, // koridorius: x = 300 ir x = 450; sporto kambarys: x = 450
  c2: (2.74 + 4.74) * H0 - a('w1') - a('w2'), c1: 1.88 * H0 - a('d1'), c3: (6.74 + 4.74) * H0 - a('w3') - a('w4'),
  c4: (2.74 + 4.74) * H0 - a('w5'), c6: (3.74 + 2.74) * H0 - a('w7') - a('w8'),
};
const plaster = 0.5 * Object.values(masonry).reduce((s, v) => s + v, 0);
const hydro = NET.c5.a + NET.c5.per * 0.3;
const fOak = NET.c3.a + NET.c4.a + NET.c6.a, fTile = NET.c2.a + NET.c1.a + NET.c5.a, fVinyl = NET.m4.a; // techninė, sandėlis, koridorius – betonas be dangos
const skirting = NET.c3.per - 3 * 0.8 + NET.c4.per - 0.8 + NET.c6.per - 0.8 + NET.m4.per - 0.8;

/* Etapai */
const prep = cost([['PAR-01', 1], ['PAR-02', 1], ['PAR-03', 1], ['PAR-04', Math.round(A0 * 1.6)], ['PAR-05', 1], ['PAR-08', 1]]);
const found = cost([['PAM-01', pam01], ['PAM-01', pam01, deepMult], ['PAM-04', pam04], ['PAM-05', pam05], ['PAM-06', pam06], ['PAM-07', pam07], ['SIE-06', sie06b], ['PER-01', perB]]);
const topSlab = A0; // V2-E5: lubų g/b perdanga po šaltu stogu (plotas iki ašių 96 m²)
const shell = cost([['SIE-01', sie01], ['SIE-05', sie05], ['SIE-07', lintels], ['PER-01', topSlab]]);
const roofSt = cost([['STO-01', roofArea, 0.75], ['SIL-04', roofArea, (INS.roof - 30) / 5], ['STD-01', roofArea], ['STD-09', eave], ['STD-21', ridge], ['STD-22', rake]]);
const STK = stkGable(Lr, Wr, 40, [0.05, 0.2]); // gegnės 50×200 kas 80 cm (programos parinktas skerspjūvis)
const pipes = 2 * Math.ceil(Lr / 10 - 1e-9); // 2 karnizai po 13,4 m → po 2 lietvamzdžius (≤ 10 m latako vienam)
const roofFull = roofSt + STK.cost + cost([['STD-23', pipes]]);
const nSill = Object.keys(O).filter((k) => k[0] === 'w').length + 1; // langai su palange (ir rūsio langas)
const facadeSt = cost([['FAS-01', facade], ['SIL-01', facade, (INS.wall - 20) / 5], ['FAS-06', plinth], ['LAN-08', sills + 0.1 * nSill]]);
const openings = cost([['LAN-01', win0 + a('v1')], ['LAN-06', win0 + a('v1')], ['DUR-01', 1]]);
const interior = cost([['GRI-01', naud], ['GRI-05', fOak], ['GRI-07', fTile], ['GRI-04', fVinyl], ['GRI-09', skirting], ['SAP-04', tiles], ['VON-06', hydro], ['SAP-01', plaster], ['SAP-02', paint],
  ['LUB-01', naud], ['LAN-07', sills], ['DUR-04', 8], ['LAI-02', 1]]);

/* Energija: rūsio sienos U = 0,12 × 0,6, grindys 0,12 × 0,4, pamatų mazgas Ψ 0,08 (programos duomenys šildomam rūsiui);
   1 a. dalis be rūsio (x 700…1200, 40 m² ašimis) – grindys ant grunto: U 0,105 × grunto pataisa 0,6, pamatų mazgas Ψ 0,10 per 18 m. */
const wB = Pb * hh - a('v1'), w0 = P0 * (H0 + 0.3) - ext0;
const uB = 0.12 * 0.6, fB = 0.12 * 0.4, fF = 0.6;
const onGround = A0 - Ab; // 40 m²
const uaWalls = wB * uB + w0 * INS.uWall;
const roofE = A0 * 1.1, uaRoof = roofE * INS.uRoof;
const uaFloor = Ab * fB + onGround * INS.uFloor * fF;
const winA = win0 + a('v1'), uaWin = winA * 0.9, uaDoor = a('d1') * 1.2;
const uaEdge = Pb * 0.08 + pam01 * 0.1;
const perOp = Object.keys(O).reduce((s, k) => s + 2 * (O[k][0] + O[k][1]), 0) + 2 * (v1[0] + v1[1]); // 51,6 m
const Henv = uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge + perOp * U_REF.psiOp;
const HenvA = wB * uB + w0 * U_REF.wall + roofE * U_REF.roof + Ab * fB + onGround * U_REF.floor * fF + winA * U_REF.win + a('d1') * U_REF.door + (Pb + pam01) * U_REF.psiFw + perOp * U_REF.psiOp;
// STR 2.01.02:2016 7 priedo 4 p.: šildomų patalpų tūris – pagal vidinius šildomų patalpų matmenis; laiptų anga prieškambario grindyse
// patalpos vidinių matmenų nemažina (oras virš angos – prieškambario tūris), todėl + 3,6 × 2,8 (TK-257 patikslinimas, buvo 347,86)
const V = naudB * Hb + (naud0 + hole) * H0;
const az = { w1: 0, w2: 270, w3: 0, w4: 90, w5: 180, w6: 180, w7: 180, w8: 90 };
const M = monthly({ Ah: naud, V, UA: uaWalls + uaRoof + uaFloor + uaWin + uaDoor + uaEdge, Aenv: wB + w0 + roofE + Ab + onGround + winA + a('d1'),
  ref: { walls: w0 + (wB * uB) / U_REF.wall, roof: roofE, floor: Ab * 0.4 + onGround * fF, win: winA, doors: a('d1') },
  win: Object.keys(az).map((k) => [a(k), az[k], 0.8]).concat([[a('v1'), 180, 0.5]]), solar: 3 });

const cls = clsOf({ C1: M.C1, C2: M.C2, Kers: M.Kers, Henv, HenvA });

/* Betonas ir armatūra. Juostiniai pamatai (18 m dalyje be rūsio) gilinami iki −1,70 (kaip PAM-01 gilinimo eilutė): 0,40 × 1,20 + 0,70 × 0,30 = 0,69 m³/m.
   Rūsio sienos PAM-05 – programos norma 0,25 m³/m² ir 28 kg/m², grindų plokštė PAM-07 – 0,20 m³/m² ir 16 kg/m² (quantities.js, C30/37);
   PAM-01 armatūra 24 kg/m (pagrindinė + gilinimo × 20/130). Perdangos (kanalinės): 220 mm × 0,55, 2,5 kg/m². */
const concStrip = pam01 * 0.69;
const conc3037 = 0.25 * pam05 + 0.2 * pam07;
const rebarBom = 24 * pam01 * (1 + deepMult) + 28 * pam05 + 16 * pam07;
const slabs = perB + topSlab;

const schedCost = cost([['LAN-01', winA], ['LAN-06', winA], ['LAN-07', sills], ['LAN-08', sills + 0.1 * nSill], ['DUR-01', 1], ['DUR-04', 8]]) + HANDLE.lever * 9;
const land = landDefault(720, 108, A0 + P0 * d + 4 * d * d);
const flt = arithF();
const baseHand = prep + found + shell + roofFull + openings + facadeSt + interior + land;
const sd = (k) => `N.Core.Structure.slabsD(p).filter((d) => d.kind === '${k}')`;

const lv = (li) => `A.levels.find((l) => l.li === ${li})`;
const rm = (id) => `${lv(NET[id].lv)}.rooms.find((r) => r.id === '${id}').net`;
const stage = (s, ex) => `E.lines.filter((l) => l.stage === '${s}' && l.tag !== 'extras' && !${R.COMPL_SRC}.test(l.id)${ex ? ` && !${ex}.test(l.id)` : ''}).reduce((s, l) => s + l.t, 0)`;
const q = 0.05;

module.exports = {
  id: 'rusys', order: 3, title: 'Vienaukštis su daliniu rūsiu',
  notes: [
    '1 a. 12 × 8 m (ašimis), aukštis 2,80 m; rūsys po vakarine dalimi 7 × 8 m, aukštis 2,50 m, perdanga 30 cm; sienos 40 cm, pertvaros 12 cm. Stogas – dvišlaitis 40°, karnizas 50 cm. G/b laiptai rūsio koridoriuje, jų anga 3,6 m² – 1 a. prieškambario perdangoje.',
    'Plotai: rūsio patalpos įeina į naudingąjį plotą (šildomos); prieškambario grindų plotas – be laiptų angos.',
    'Pamatai: po rūsiu 1 a. išorinės sienos remiasi į rūsio sienas (PAM-05), todėl juostiniai pamatai – tik 18 m (š. 5 + r. 8 + p. 5 m) dalyje be rūsio, gilinami iki įšalo kaip vienaukštyje (20 cm). Iškasa – bent rūsio išorinis kontūras 7,4 × 8,4 m × gylis 3,2 m (aukštas + perdanga + 0,4 m – programos prielaida). Hidroizoliacija – išoriniame rūsio sienų paviršiuje.',
    'Energija: 1 a. dalis be rūsio (40 m²) – grindys ant grunto (U 0,105 × 0,6) su pamatų mazgu Ψ 0,10 per 18 m; rūsio sienos, grindys ir mazgas – programos duomenimis (0,072; 0,048; Ψ 0,08).',
    'Frontonų trikampiai – išorinių sienų mūre iki stogo (TK-251, pridėta 2026-12-14; anksčiau buvo tik fasade).',
    'Kitos prielaidos – kaip l-istriza (PAR-04 × 1,6; viršutinio aukšto sienos + 25 cm; sąramos + 0,5 m; tinkavimas – mūrinių sienų paviršius × 0,5 (T71); STO × 0,75; šiltinimo storiai pagal U(A++)).',
    'Inžinerija (mep), šviestuvai ir laiptų turėklai (LAI-04) – tik aritmetinė patikra (kiekis × kaina = eilutė).',
  ],
  checks: [
    { k: 'axis', label: 'Plotas iki sienų ašių (abu lygiai)', v: A0 + Ab, unit: 'm²', get: 'A.axis', f: '96 + 56' },
    { k: 'build', label: 'Statybinis plotas', v: build, unit: 'm²', get: 'A.build', f: '(96 + 40·0,2 + 0,16) + (56 + 30·0,2 + 0,16)' },
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: 'Σ grynųjų plotų (rūsys + 1 a.)' },
    { k: 'naudB', label: 'Rūsio naudingasis plotas', v: naudB, unit: 'm²', get: lv(-1) + '.naud', f: '10,248 + 10,248 + 10,488 + 17,024' },
    { k: 'naud0', label: '1 aukšto naudingasis plotas', v: naud0, unit: 'm²', get: lv(0) + '.naud', f: 'Σ − laiptų anga 3,6' },
    { k: 'gyv', label: 'Gyvenamasis plotas', v: gyv, unit: 'm²', get: 'A.gyv', f: 'svetainė + 2 miegamieji + sporto kambarys' },
    { k: 'pag', label: 'Pagalbinis plotas', v: pag, unit: 'm²', get: 'A.pag', f: 'virtuvė, prieškambaris, vonia, techninė, sandėlis, koridorius' },
    { k: 'r-c1', label: 'Prieškambaris be laiptų angos', v: NET.c1.a, unit: 'm²', get: rm('c1'), f: '1,88 × 4,74 − 3,6' },
    { k: 'r-m3', label: 'Rūsio koridorius', v: NET.m3.a, unit: 'm²', get: rm('m3'), f: '1,38 × 7,60' },
    { k: 'r-m4', label: 'Sporto kambarys (rūsys)', v: NET.m4.a, unit: 'm²', get: rm('m4'), f: '2,24 × 7,60' },
    { k: 'PAM-01', label: 'Juostiniai pamatai (PAM-01)', v: pam01, unit: 'm', abs: q, get: "E.lines.filter((l) => l.id === 'PAM-01' && l.mult === 1).reduce((s, l) => s + l.qty, 0)", f: 'tik dalis be rūsio: 5 + 8 + 5' },
    { k: 'PAM-04', label: 'Rūsio iškasa (PAM-04)', v: pam04, unit: 'm³', get: "LS['found:PAM-04']", f: '7,4 × 8,4 × 3,2' },
    { k: 'PAM-05', label: 'Rūsio sienos (PAM-05)', v: pam05, unit: 'm²', abs: q, get: "L['PAM-05']", f: '30 × 2,80 − langas 0,5' },
    { k: 'PAM-06', label: 'Rūsio hidroizoliacija (PAM-06)', v: pam06, unit: 'm²', get: "L['PAM-06']", f: 'išorinis perimetras 31,6 × 2,80 − 0,5' },
    { k: 'PAM-07', label: 'Rūsio grindų plokštė (PAM-07)', v: pam07, unit: 'm²', abs: q, get: "L['PAM-07']", f: '7 × 8 (ašimis)' },
    { k: 'SIE-06b', label: 'Rūsio vidinės sienos (SIE-06)', v: sie06b, unit: 'm²', get: "LS['found:SIE-06']", f: '(7,6 + 2,74 + 7,6) × 2,5 − 3 × 1,68' },
    { k: 'PER-01', label: 'Perdanga virš rūsio (PER-01)', v: perB, unit: 'm²', abs: q, get: "LS['found:PER-01']", f: '56 − laiptų anga 3,6' },
    { k: 'SIE-01', label: 'Išorinės sienos (SIE-01)', v: sie01, unit: 'm²', abs: q, get: "L['SIE-01']", f: '40 × 3,05 − 16,65 + frontonai 2 × ½ × 8,4 × 4,2 × tg 40° (TK-251: frontonai – mūras; ankstesnis rankinis be jų, nors fasade jie įskaičiuoti)' },
    { k: 'SIE-05', label: 'Pertvaros (SIE-05)', v: sie05, unit: 'm²', get: "L['SIE-05']", f: '26,56 × 2,80 − 5 × 1,68 (ašimis 28 m)' },
    { k: 'SIE-07', label: 'Sąramos (SIE-07)', v: lintels, unit: 'm', abs: q, get: "L['SIE-07']", f: 'Σ (plotis + 0,5) per 9 1 a. angas' },
    { k: 'PAR-04', label: 'Augalinio grunto nukasimas (PAR-04)', v: Math.round(A0 * 1.6), unit: 'm²', get: "L['PAR-04']", f: 'round(96 × 1,6)' },
    { k: 'STO-01', label: 'Stogo šlaitai (STO-01)', v: roofArea, unit: 'm²', abs: q, get: "L['STO-01']", f: '13,4 × 9,4 / cos 40°' },
    { k: 'STD-09', label: 'Latakai (STD-09)', v: eave, unit: 'm', abs: q, get: "L['STD-09']", f: '2 × 13,4' },
    { k: 'STD-21', label: 'Kraigas (STD-21)', v: ridge, unit: 'm', abs: q, get: "L['STD-21']", f: '13,4' },
    { k: 'STD-22', label: 'Vėjalentės (STD-22)', v: rake, unit: 'm', abs: q, get: "L['STD-22']", f: '4 × 4,7 / cos 40°' },
    { k: 'gable', label: 'Frontonai', v: gable, unit: 'm²', get: 'N.RoofGeo.quantities(p).main.gable', f: '8,4 × 4,2 × tg 40°' },
    { k: 'FAS-01', label: 'Fasado tinkas (FAS-01)', v: facade, unit: 'm²', get: "L['FAS-01']", f: '41,6 × 3,05 − 16,65 + frontonai' },
    { k: 'LAN-01', label: 'PVC langai (LAN-01), su rūsio langu', v: win0 + a('v1'), unit: 'm²', abs: q, get: "L['LAN-01']", f: '14,55 + 0,5' },
    { k: 'DUR-01', label: 'Lauko metalinės durys (DUR-01)', v: 1, unit: 'vnt', get: "L['DUR-01']", f: '1' },
    { k: 'DUR-04', label: 'Vidaus durys (DUR-04)', v: 8, unit: 'vnt', get: "L['DUR-04']", f: '3 rūsyje + 5 1 a.' },
    { k: 'LAI-02', label: 'G/b laiptai (LAI-02)', v: 1, unit: 'kompl.', get: "L['LAI-02']", f: '1' },
    { k: 'GRI-01', label: 'Grindų pagrindas (GRI-01)', v: naud, unit: 'm²', abs: q, get: "L['GRI-01']", f: 'Σ grynųjų plotų' },
    { k: 'GRI-04', label: 'Vinilinės grindys (GRI-04)', v: fVinyl, unit: 'm²', abs: q, get: "L['GRI-04']", f: 'sporto kambarys' },
    { k: 'LUB-01', label: 'GK lubos (LUB-01)', v: naud, unit: 'm²', abs: q, get: "L['LUB-01']", f: 'Σ (rūsio koridoriaus lubose – anga, prieškambario grindyse – anga)' },
    { k: 'SAP-02', label: 'Sienų dažymas (SAP-02)', v: paint, unit: 'm²', get: "L['SAP-02']", f: 'Σ (grynasis perimetras × aukštis − angos), be vonios' },
    { k: 'SAP-04', label: 'Sienų plytelės (SAP-04)', v: tiles, unit: 'm²', get: "L['SAP-04']", f: 'vonia 11,24 × 2,80 − 2,22' },
    { k: 'st-prep', label: 'Etapas: paruošiamieji, €', v: prep, unit: '€', get: stage('prep'), f: 'PAR-01…05' },
    { k: 'st-found', label: 'Etapas: pamatai ir rūsys, €', v: found, unit: '€', get: stage('found'), f: 'PAM-01 (+gilinimas) + PAM-04…07 + SIE-06 + PER-01' },
    { k: 'st-shell', label: 'Etapas: sienos ir perdangos, €', v: shell, unit: '€', get: stage('shell'), f: 'SIE-01 + SIE-05 + SIE-07 + lubų g/b perdanga po šaltu stogu PER-01 96 m² × 75 € (V2-E5 įtraukta 2026-12-14)' },
    { k: 'st-roof', label: 'Etapas: stogas be STK, €', v: roofSt + cost([['STD-23', pipes]]), unit: '€', get: stage('roof', '/^STK/'), f: 'STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 + STD-23 4 × 45 (išvadai įtraukti 2026-12-14)' },
    { k: 'STK-01', label: 'Gegnių tūris (STK-01)', v: STK.m3, unit: 'm³', get: "L['STK-01']", f: `${STK.n} gegnės × ${STK.raf.toFixed(3)} m × 0,05 × 0,20` },
    { k: 'st-roof-all', label: 'Etapas: stogas su konstrukcija (STK), €', v: roofFull, unit: '€', get: stage('roof'), f: '+ gegnės, lotos (šlaitai ÷ 0,33), kontrlotos, plėvelė × 1,1' },
    { k: 'st-fac', label: 'Etapas: fasadas, €', v: facadeSt, unit: '€', get: stage('facade'), f: 'FAS-01 + SIL-01 (1 sluoksnis) + FAS-06 + išorinės palangės Σ (plotis + 0,1)' },
    { k: 'st-open', label: 'Etapas: langai ir lauko durys, €', v: openings, unit: '€', get: stage('openings'), f: 'LAN-01 + LAN-06 + DUR-01' },
    { k: 'st-int', label: 'Etapas: vidaus apdaila be elektros ir turėklų, €', v: interior, unit: '€', get: stage('interior', '/^ELE|^LAI-04/'), f: 'grindys, sienos, lubos, plytelės, durys, palangės, laiptai; tinkas – tik mūrinių sienų paviršius × 0,5 (T71; SAP-01 skirtumas TK-705 – 0,4 % etapo)' },
    { k: 'SAP-01', label: 'Sienų tinkavimas (SAP-01)', v: plaster, unit: 'm²', get: "L['SAP-01']", f: '0,5 × mūrinių sienų paviršius be angų: 1 a. išorinės + rūsio vidinės SIE-06 (rūsio išorinės – monolitinis g/b, ne mūras). Programa rūsyje tinkuoja g/b išorines sienas (išorinė siena → exterior.structure SIE-01) ir netinkuoja vidinių, nors sąmatoje jos mūrinės SIE-06 (app/js/core/takeoff.js:507–512 wallCode; :143 SIE-06) – TK-705 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'Ah', label: 'Šildomas plotas Ah', v: naud, unit: 'm²', get: 'En.Ah', f: 'Σ grynųjų plotų' },
    { k: 'V', label: 'Šildomas tūris V', v: V, unit: 'm³', get: 'En.V', f: 'rūsys × 2,5 + 1 a. (su laiptų anga 3,6) × 2,8; STR 2.01.02:2016 7 priedo 4 p. – pagal vidinius patalpų matmenis (patikslinta TK-257, buvo 347,86)' },
    { k: 'ua-walls', label: 'Sienų U·A (rūsys + 1 a.)', v: uaWalls, unit: 'W/K', get: 'En.el.walls.ua', f: '83,5 × 0,072 + 107,35 × 0,104' },
    { k: 'ua-roof', label: 'Stogo U·A', v: uaRoof, unit: 'W/K', get: 'En.el.roof.ua', f: '96 × 1,1 × 0,0906' },
    { k: 'ua-floor', label: 'Grindų U·A (rūsys + 1 a. ant grunto)', v: uaFloor, unit: 'W/K', get: 'En.el.floor.ua', f: '56 × 0,048 + 40 × 0,105 × 0,6' },
    { k: 'ua-edge', label: 'Pamatų mazgų Ψ·l', v: uaEdge, unit: 'W/K', get: 'En.el.edge.ua', f: '30 × 0,08 + 18 × 0,10' },
    { k: 'ua-win', label: 'Langų U·A', v: uaWin, unit: 'W/K', get: 'En.el.windows.ua', f: '15,05 × 0,9' },
    { k: 'Henv', label: 'Henv', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'Σ U·A + Ψ·l + 51,6 × 0,05' },
    { k: 'HenvA', label: 'Henv(A++)', v: HenvA, unit: 'W/K', get: 'En.HenvA', f: 'tie patys plotai su U(A++)' },
    { k: 'H', label: 'H (Htr + Hve)', v: M.H, unit: 'W/K', get: 'En.H', f: 'Htr (+0,02·Aenv) + Hve' },
    { k: 'C1', label: 'C1', v: M.C1, unit: '', get: 'En.C1', f: 'mėnesinis balansas' },
    { k: 'Kers', label: 'Kers', v: M.Kers, unit: '', get: 'En.Kers', f: 'aplinkos šiluma + PV / tinklo elektra' },
    { k: 'C2', label: 'C2', v: M.C2, unit: '', get: 'En.C2', f: 'karštas vanduo, mėnesinis PV paskirstymas' },
    { k: 'cls-hand', label: 'Energinė klasė pagal rankinius C1, C2, Kers, Henv', v: cls, get: 'En.cls', f: `C1 ${M.C1.toFixed(3)}, C2 ${M.C2.toFixed(3)}, Kers ${M.Kers.toFixed(2)}` },
    // Betonas ir armatūra
    { k: 'beton-bom', label: 'Betonas C25/30 (juostiniai pamatai be rūsio) žiniaraštyje', v: concStrip, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Betonas C25/30').raw", f: '18 m × 0,69 m³/m (gilinta iki −1,70 kaip sąmatos gilinimo eilutė); programa su rūsiu ima tipinį −1,50 skerspjūvį 0,61 m³/m, o gilinimo eilutės betonas = 0 (app/js/quantities.js:145–148) – TK-704 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis)' },
    { k: 'beton-3037', label: 'Betonas C30/37 (rūsio sienos ir plokštė) žiniaraštyje', v: conc3037, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Betonas C30/37').raw", f: '0,25 × 83,5 + 0,20 × 56' },
    { k: 'rebar-bom', label: 'Armatūra A500 žiniaraštyje', v: rebarBom, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Armatūra A500').raw", f: '24 × 18 × (1 + 20/130) + 28 × 83,5 + 16 × 56' },
    { k: 'slab-mid-c', label: 'Perdangos virš rūsio betonas (D.slabs)', v: perB * 0.22 * 0.55, unit: 'm³', get: `${sd('mid')}.reduce((s, d) => s + d.concrete, 0)`, f: '52,4 × 0,22 × 0,55' },
    { k: 'slab-top-c', label: 'Lubų perdangos betonas (D.slabs)', v: topSlab * 0.22 * 0.55, unit: 'm³', get: `${sd('top')}.reduce((s, d) => s + d.concrete, 0)`, f: '96 × 0,22 × 0,55' },
    { k: 'slab-rebar', label: 'Perdangų armatūra (D.slabs)', v: slabs * 2.5, unit: 'kg', get: 'N.Core.Structure.slabsD(p).reduce((s, d) => s + d.rebarKg, 0)', f: '(52,4 + 96) × 2,5' },
    { k: 'slab-joint', label: 'Sandūrų betonas žiniaraštyje', v: slabs * 0.015, unit: 'm³', get: "N.BOM(p, E).find((b) => b.name === 'Sandūrų betonas').raw", f: '148,4 × 0,015' },
    { k: 'slab-ring', label: 'Žiedinės sijos armatūra žiniaraštyje', v: slabs * 2.5, unit: 'kg', get: "N.BOM(p, E).find((b) => b.name === 'Žiedinio sijos armatūra').raw", f: '148,4 × 2,5' },
    // Langai ir durys
    { k: 'os-win', label: 'Langų skaičius (žiniaraštis)', v: nSill, unit: 'vnt', get: 'N.OpenSched.marks(p).win', f: '8 + rūsio langas' },
    { k: 'os-door', label: 'Durų skaičius (žiniaraštis: lauko + vidaus)', v: 9, unit: 'vnt', get: 'N.OpenSched.marks(p).door', f: '1 + 3 + 5' },
    { k: 'os-wa', label: 'Langų plotas (žiniaraštis)', v: winA, unit: 'm²', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.area * t.qty, 0)", f: '14,55 + 0,5' },
    { k: 'os-ua', label: 'Langų U·A (žiniaraštis)', v: uaWin, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind === 'window').reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: '15,05 × 0,9' },
    { k: 'os-ud', label: 'Lauko durų U·A (žiniaraštis)', v: uaDoor, unit: 'W/K', get: "N.OpenSched.marks(p).types.filter((t) => t.kind !== 'window' && t.ext).reduce((s, t) => s + t.U * t.area * t.qty, 0)", f: 'metalinės 2,1 × 1,2' },
    { k: 'os-sum', label: 'Angų žiniaraščio suma', v: schedCost, unit: '€', get: 'N.OpenSched.marks(p).total', f: 'langai + montavimas + palangės + DUR-01 + DUR-04 × 8' },
    { k: 'os-est', label: 'Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės', v: 0, abs: 0.05, unit: '€', get: "N.OpenSched.marks(p).total - E.lines.filter((l) => /^(LAN|DUR)-/.test(l.id) && l.stage !== 'roof').reduce((s, l) => s + l.t, 0)", f: 'aritmetinė patikra' },
    { k: 'st-land', label: 'Etapas: aplinka (numatytasis sklypas), €', v: land, unit: '€', get: stage('landscape'), f: 'tvora 104 × 20,5 + vartai 2090 + veja (720 − 104,16) × 3,5' },
    ...sumChecks(baseHand, flt),
  ],
};
