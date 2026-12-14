/* Rankinis etalonas Nr. 4: vieno aukšto namas su mansarda (pastogė, lygis 1), pastogės sienelė 120 cm, dvišlaitis 45°.
   NEPRIKLAUSOMAS skaičiavimas: geometrija skaičiuojama čia pat (trigonometrija), app/ kodas nenaudojamas.
   Duomenys (kainos, U vertės) perrašyti rankomis su šaltiniu – žr. PRICE ir U žemiau.

   Projektas tests/golden/projects/mansarda.json (koordinatės – sienų ašys, cm):
   – namas 10 × 8 m ašimis, išorinės sienos 40 cm, pertvaros 12 cm; 1 aukštas 280 cm + perdanga 30 cm;
   – pastogė: lubos (sąvaros) 250 cm, pastogės sienelė (knee) 120 cm – matuojama prie išorinės sienos VIDINIO paviršiaus;
   – stogas dvišlaitis 45°, kraigas išilgai x (10 m), karnizai y = 0 ir y = 800 pusėse, iškyša 50 cm; frontonai x = 0 ir x = 1000;
   – tiesūs laiptai 100 × 360 cm svetainėje (centras 500;480) – anga perdangoje pastogės koridoriuje. */
const sq2 = Math.SQRT2, tan = 1; // tg 45° = 1
const EXT = 40, INT = 12, KNEE = 120, HC = 250, G = 30; // G – lubų sluoksnis po gegnėmis (pastogės perdangos storis, programos prielaida 15–40 cm)

/* ---------- Pastogės lubų aukštis ----------
   s – atstumas nuo karnizinės išorinės sienos vidinio paviršiaus (cm). Lubos h(s) = KNEE + s·tg45°, ne aukščiau sąvarų HC.
   Riba 1,6 m: KNEE + s = 160 → s = 40 cm; sąvaros: KNEE + s = 250 → s = 130 cm. */
const sLow = (160 - KNEE) / tan; // 40
const sTop = (HC - KNEE) / tan; // 130
// lubų išklotinės plotis per visą gylį tarp karnizinių sienų vidinių paviršių (760 cm): 2 nuožulnos + plokščia dalis
const depthIn = 800 - EXT; // 760
const ceilWidth = 2 * sTop * sq2 + (depthIn - 2 * sTop); // 867,7 cm
// sienos (gaublio) profilio integralas ∫ min(HC, KNEE + s) ds nuo 0 iki d (cm²)
const prof = (d) => (d <= sTop ? KNEE * d + (d * d) / 2 : KNEE * sTop + (sTop * sTop) / 2 + HC * (d - sTop));

/* ---------- Patalpų grynieji plotai (tarp sienų paviršių) ---------- */
// x ribos (vidiniai paviršiai): išorinė siena ±20, pertvara ±6
const net = {
  m0liv: [600 - 20 - 6, 800 - 40], // 574 × 760
  m0hal: [400 - 6 - 20, 300 - 20 - 6], // 374 × 274
  m0bat: [374, 200 - 12], // 374 × 188
  m0bed: [374, 300 - 6 - 20], // 374 × 274
  m1be1: [400 - 20 - 6, 760], // 374 × 760
  m1cor: [200 - 12, 760], // 188 × 760
  m1be2: [374, 400 - 20 - 6], // 374 × 374
  m1bat: [374, 374],
};
const A = (k) => (net[k][0] * net[k][1]) / 1e4;
const hole = (100 * 360) / 1e4; // laiptų anga koridoriuje 3,6 m²
const area = { m0liv: A('m0liv'), m0hal: A('m0hal'), m0bat: A('m0bat'), m0bed: A('m0bed'), m1be1: A('m1be1'), m1cor: A('m1cor') - hole, m1be2: A('m1be2'), m1bat: A('m1bat') };
// dalis žemiau 1,6 m – 40 cm juostos prie karnizinių sienų (kiek karnizinių sienų liečia patalpa)
const eaves = { m1be1: 2, m1cor: 2, m1be2: 1, m1bat: 1 };
const low = Object.fromEntries(Object.keys(eaves).map((k) => [k, (eaves[k] * sLow * net[k][0]) / 1e4]));
const L0 = ['m0liv', 'm0hal', 'm0bat', 'm0bed'].reduce((s, k) => s + area[k], 0);
const L1 = ['m1be1', 'm1cor', 'm1be2', 'm1bat'].reduce((s, k) => s + area[k], 0);
const lowSum = Object.values(low).reduce((s, v) => s + v, 0);
const naud = L0 + L1 - lowSum;
const gyv = area.m0liv + area.m0bed + (area.m1be1 - low.m1be1) + (area.m1be2 - low.m1be2);
const build = 2 * ((1000 + EXT) * (800 + EXT)) / 1e4; // 2 aukštai pagal išorinį kontūrą

/* ---------- Angos ---------- */
const op0 = [[100, 210], [150, 150], [240, 150], [150, 150], [60, 60]]; // 1 a. išorinės: durys + 4 langai
const op1 = [[120, 120], [90, 120], [60, 90]]; // pastogės frontonų langai
const opA = (l) => l.reduce((s, [w, h]) => s + (w * h) / 1e4, 0);
const win0 = opA(op0.slice(1)), ext0 = opA(op0), ext1 = opA(op1);
const winAll = win0 + ext1; // 11,52 m²
const sills = [150, 240, 150, 60, 120, 90, 60].reduce((s, w) => s + w / 100, 0); // 8,7 m
const lintels = [...op0, ...op1].reduce((s, [w]) => s + (w + 50) / 100, 0); // 13,7 m
const sky = 2 * 0.78 * 1.4; // 2 stoglangiai 78×140

/* ---------- Sienos ---------- */
const extLen = 2 * (10 + 8); // 36 m ašimis
const h0 = (280 + 30) / 100; // 1 a. siena: aukštas + perdanga
const sie0 = extLen * h0 - ext0;
// Pastogės išorinės sienos (išorinis paviršius): stogo apačia ties išoriniu paviršiumi = KNEE + G − EXT·tg = 110 cm.
const under0 = KNEE + G - EXT * tan; // 110 cm
const eaveWall = 2 * (1000 * under0) / 1e4; // 22 m²
// frontonas (x = 0 / 1000): ties ašies tašku y stogo apačia = under0 + (y + 20)·tg; iki kraigo (y = 400) ir atgal
const gableFull = (2 * 2 * (((under0 + 20) * 400) + (400 * 400) / 2)) / 1e4; // 2 frontonai × 2 pusės = 52,8 m²
const gableTo = (cap) => { const yc = cap - (under0 + 20); return (2 * 2 * ((under0 + 20) * yc + (yc * yc) / 2 + cap * (400 - yc))) / 1e4; };
const sie1 = eaveWall + gableFull - ext1; // mūras iki stogo (frontonai pilni)
// TK-102: fasadas – išoriniame paviršiuje per visą jo ilgį (kampuose iki išorinių paviršių sankirtos; kaip l-istriza, du-aukstai-poslinkis, rusys).
// Anksčiau čia fasadas = mūras (ašių ilgiai). Karnizinės sienos 10,4 × 1,10; frontonas išoriniame paviršiuje (x = −20) per y −20…820:
// stogo apačia 110 + (y + 20) iki kraigo → 2 × ∫₀⁴²⁰ (110 + u) du.
const extLenO = extLen + 8 * EXT / 200; // 37,6 m – išorinis perimetras
const eaveFac = 2 * ((1000 + EXT) * under0) / 1e4; // 22,88 m²
const gableFac = (2 * 2 * (under0 * 420 + (420 * 420) / 2)) / 1e4; // 53,76 m²
const fac1 = eaveFac + gableFac - ext1;
const fac0 = extLenO * h0 - ext0;
// pertvaros: 1 a. – 16 m × 2,8; pastogėje x = 400 ir x = 600 sienos eina skersai po nuožulnomis lubomis (ašies linijoje lubos
// 100 + y cm iki 250), y = 400 siena – po plokščiomis lubomis 2,5 m
const doorsI0 = (90 * 210 + 2 * 80 * 210) / 1e4, doorsI1 = (3 * 80 * 210) / 1e4;
// TK-101: laisvu ilgiu tarp sienų paviršių (ašimis 8 + 4 + 4 = 16 m): x = 600 – 8 − 0,4 = 7,6; y = 300 ir y = 500 – 4 − 0,06 − 0,2 = 3,74
const part0 = (7.6 + 3.74 + 3.74) * 2.8 - doorsI0;
// TK-101 + TK-252: laisvas ilgis tarp karnizinių sienų vidinių paviršių (y 20…780), aukštis – iki nuožulnių lubų ašies linijoje (100 + y, ≤ 250);
// y = 400 siena (x 606…980) – 3,74 m × 2,5 (anksčiau ašimis: ∫₀⁸⁰⁰ ir 4 × 2,5)
const crossWall = (2 * ((100 * 130 + (150 * 150 - 20 * 20) / 2) + 250 * 250)) / 1e4; // 17,31 m² vienai pertvarai
const part1 = 2 * crossWall + 3.74 * 2.5 - doorsI1;

/* ---------- Stogas ---------- */
const planW = 10 + 0.4 + 2 * 0.5, planD = 8 + 0.4 + 2 * 0.5; // su iškyšomis 11,4 × 9,4 m
const roofA = (planW * planD) / Math.cos(Math.PI / 4); // 151,55 m²
const rafterL = planD / 2 / Math.cos(Math.PI / 4); // 6,647 m
const nRaf = 2 * (Math.ceil((planW * 100) / 80) + 1); // gegnės kas 80 cm abiejuose šlaituose
const rafM3 = nRaf * rafterL * 0.05 * 0.2;

/* ---------- Apdaila ---------- */
// Pastogės kambarių lubos su nuožulnomis: x ilgis × lubų išklotinės plotis (koridoriuje anga – grindyse, ne lubose)
const ceilBe1 = (net.m1be1[0] * ceilWidth) / 1e4, ceilCor = (net.m1cor[0] * ceilWidth) / 1e4;
// svetainės lubose – laiptų anga
const ceilLiv = area.m0liv - hole;
// Sienų apdaila (tarp vidinių paviršių)
const perNet = (k) => (2 * (net[k][0] + net[k][1])) / 100;
const livWall = perNet('m0liv') * 2.8 - (150 * 150 + 240 * 150 + 90 * 210 + 80 * 210) / 1e4;
const livSkirt = perNet('m0liv') - (90 + 80) / 100;
// Miegamasis 1: frontono siena ir pertvara x – profilis per 760 cm (abi pusės), karnizinės sienos 374 × 120
const be1Wall = (2 * 2 * prof(380) + 2 * net.m1be1[0] * KNEE) / 1e4 - (120 * 120 + 80 * 210) / 1e4;
// Vonia 2 (x 606…980, y 406…780): frontono ir pertvaros sienos – profilis 374 cm, karnizinė 374 × 120, šiaurinė pertvara 374 × 250
const bat2Wall = (2 * prof(374) + 374 * KNEE + 374 * HC) / 1e4 - (60 * 90 + 80 * 210) / 1e4;

/* ---------- Kainos (m + d, €/vnt.) – N.Core.PriceBook (kainų lapas prices-sheet.js), perrašyta 2026-12-14 ---------- */
const PRICE = { 'SIE-01': 55, 'SIE-05': 40, 'PER-01': 75, 'SIE-07': 54, 'STO-01': 96, 'SIL-04': 4.3, 'STD-01': 54, 'STD-09': 20, 'STD-21': 23, 'STD-22': 19,
  'STK-01': 640, 'STK-02': 1.1, 'STK-03': 0.95, 'STK-04': 3.3, 'LAN-15': 605, 'DUR-02': 580, 'LAN-11': 230, 'LAN-06': 54 };
const STK_REM = 0.75; // programos prielaida (estimate.js): gegnės, lotos, plėvelė – atskiromis eilutėmis, STO-01 lieka 75 %
const shellCost = (sie0 + sie1) * PRICE['SIE-01'] + (part0 + part1) * PRICE['SIE-05'] + (80 - hole) * PRICE['PER-01'] + lintels * PRICE['SIE-07'];
const roofCost = roofA * PRICE['STO-01'] * STK_REM + roofA * PRICE['SIL-04'] * 2 + roofA * PRICE['STD-01'] + 2 * planW * PRICE['STD-09'] + planW * PRICE['STD-21'] + 4 * rafterL * PRICE['STD-22']
  + rafM3 * PRICE['STK-01'] + (roofA / 0.33) * PRICE['STK-02'] + nRaf * rafterL * PRICE['STK-03'] + roofA * 1.1 * PRICE['STK-04'] + 2 * PRICE['LAN-15'];
const HANDLE = 40; // N.HANDLES.minimal.add (catalog.js) – rankenos priedas prie durų kainos
const openCost = PRICE['DUR-02'] + HANDLE + winAll * (PRICE['LAN-11'] + PRICE['LAN-06']); // langai be KAT atitikmens – m² kaina (LAN-11, PVC A++)

/* ---------- Energija: gaubtas ir Σ U·A ---------- */
// U: norms.js U_WALL SIE-01 0,125 (20 cm EPS λ 0,031), stogas 0,12 (30 cm, λ 0,037), grindys 0,15 (15 cm, λ 0,035); šiltinimas
// parenkamas mažiausias, kad U ≤ U(A++) (STR 2.01.02:2016 6 lent.: 0,11 / 0,10 / 0,12): sienos 25, stogas 40, grindys 25 cm.
const uWall = 1 / (1 / 0.125 - 0.2 / 0.031 + 0.25 / 0.031);
const uRoof = 1 / (1 / 0.12 - 0.3 / 0.037 + 0.4 / 0.037);
const uFloor = 1 / (1 / 0.15 - 0.15 / 0.035 + 0.25 / 0.035);
// pastogės šildomas gaubtas viršuje: nuožulnos nuo ašies iki sąvarų (horizontaliai 150 cm, 45°) + plokščios sąvarų lubos 5 m
const roofEnv = 10 * (2 * (1.5 * sq2) + 5.0) - sky;
// pastogės šildomos sienos: karnizinės (110 cm išoriniame paviršiuje) + frontonai iki lubų lygio (HC + G = 280 cm)
const wallEnv = sie0 + (eaveWall + gableTo(HC + G) - ext1);
const perOp = [...op0, ...op1].reduce((s, [w, h]) => s + (2 * (w + h)) / 100, 0) + 2 * 2 * (0.78 + 1.4);
const Henv = wallEnv * uWall + roofEnv * uRoof + 80 * uFloor * 0.6 + winAll * 0.75 + sky * 1.1 + 2.1 * 1.0 + extLen * 0.1 + perOp * 0.05;
// šildomas tūris: 1 a. 2,8 m; pastogėje – tikras oro tūris po nuožulnomis lubomis
const V = L0 * 2.8 + ((net.m1be1[0] + net.m1cor[0]) * 2 * prof(380) + 2 * net.m1be2[0] * prof(374)) / 1e6;

const ln = (id, lv) => `E.lines.filter(l=>l.id==='${id}'${lv != null ? `&&l.level===${lv}` : ''}).reduce((s,l)=>s+l.qty,0)`;
const lnRoom = (id, rid) => `E.lines.filter(l=>l.id==='${id}'&&l.b&&l.b.el.some(e=>e.id==='${rid}')).reduce((s,l)=>s+l.qty,0)`;
const room = (li, id, k) => `A.levels.find(l=>l.li===${li}).rooms.find(r=>r.id==='${id}').${k}`;
const stage = (k) => `E.stages.find(s=>s.key==='${k}').cost`;

module.exports = {
  id: 'mansarda', order: 4, title: '4. Namas su mansarda (pastogės sienelė 120 cm, dvišlaitis 45°)',
  notes: [
    'Pastogės lubos: h(s) = 120 + s·tg 45° (s – atstumas nuo karnizinės sienos vidinio paviršiaus), ne aukščiau 250 cm sąvarų; riba 1,6 m – s = 40 cm (STR 2.02.01:2004 4.24 p.: žemesnės nei 1,6 m dalys į patalpų plotą neįskaičiuojamos).',
    'Išorinio mūro, perdangų ir stogo kiekiai – ašių sistemoje (kaip programos sąmatoje): išorinių sienų ilgis ašimis × aukštis (aukštas + perdanga) − angos. Fasadas ir cokolis – išoriniu paviršiumi (TK-102), pertvaros – laisvu ilgiu tarp sienų paviršių (TK-101); šie rankiniai dydžiai perskaičiuoti 2026-12-14 pagal kitų etalonų konvenciją.',
    'Pastogės mūro aukštis ties išoriniu paviršiumi = stogo apačia = 120 + 30 (lubų sluoksnis) − 40·tg 45° = 110 cm. Frontonai – mūras iki pat stogo (fasadas jiems skaičiuojamas iki stogo, vadinasi, ten yra siena).',
    'Pertvaros pastogėje skersai karnizų – tik iki nuožulnių lubų (ašies linijoje 100 + y cm, ne daugiau 250 cm).',
    'Prielaidos iš programos, naudotos ta pačia konstanta: pamatų gilinimas iki įšalo – suapvalinta žemyn iki 10 cm; lotų žingsnis 33 cm, plėvelė ×1,10, gegnės 50×200 kas 80 cm; STO-01 lieka 75 % kainos (STK eilutės atskirai); grunto pataisa grindims 0,6; Ψ pamatams 0,10, angoms 0,05 W/(m·K).',
    'Energinė klasė C1/Kers nepriklausomai neskaičiuota (mėnesinis STR 2 priedo balansas) – tikrinamas gaubtas, Σ U·A (Henv) ir šildomas plotas bei tūris.',
  ],
  checks: [
    // --- Plotai (STR) ---
    { k: 'a-liv', label: 'Svetainės grynasis plotas', v: area.m0liv, unit: 'm²', get: room(0, 'm0liv', 'net'), f: '(6 − 0,2 − 0,06)(8 − 0,4) = 5,74 × 7,6' },
    { k: 'a-L0', label: '1 a. naudingasis plotas', v: L0, unit: 'm²', get: 'A.levels.find(l=>l.li===0).naud', f: 'Σ (ilgis × plotis tarp sienų paviršių)' },
    { k: 'a-be1', label: 'Pastogė: miegamasis 1 grynasis', v: area.m1be1, unit: 'm²', get: room(1, 'm1be1', 'net'), f: '3,74 × 7,6' },
    { k: 'a-cor', label: 'Pastogė: koridorius be laiptų angos', v: area.m1cor, unit: 'm²', get: room(1, 'm1cor', 'net'), f: '1,88 × 7,6 − 1,0 × 3,6' },
    { k: 'low-be1', label: 'Miegamasis 1: dalis žemiau 1,6 m', v: low.m1be1, unit: 'm²', get: room(1, 'm1be1', 'low'), f: '2 karnizai × s(1,6 m) 0,40 m × 3,74 m; s = (160 − 120) / tg 45°' },
    { k: 'low-be2', label: 'Miegamasis 2: dalis žemiau 1,6 m', v: low.m1be2, unit: 'm²', get: room(1, 'm1be2', 'low'), f: '1 karnizas × 0,40 × 3,74' },
    { k: 'low', label: 'Neįskaičiuota (žemiau 1,6 m) iš viso', v: lowSum, unit: 'm²', get: 'A.excluded', f: 'Σ 40 cm juostų prie karnizinių sienų' },
    { k: 'a-L1', label: 'Pastogės naudingasis plotas', v: L1 - lowSum, unit: 'm²', get: 'A.levels.find(l=>l.li===1).naud', f: 'Σ grynųjų − anga − žemos dalys' },
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: '1 a. + pastogė be < 1,6 m' },
    { k: 'gyv', label: 'Gyvenamasis plotas', v: gyv, unit: 'm²', get: 'A.gyv', f: 'svetainė + miegamieji (be žemų dalių)' },
    { k: 'bendr', label: 'Bendrasis plotas', v: naud, unit: 'm²', get: 'A.bendr', f: '= naudingasis (negyvenamųjų patalpų nėra)' },
    { k: 'build', label: 'Statybinis plotas', v: build, unit: 'm²', get: 'A.build', f: '2 × 10,4 × 8,4 (pastogė – visu kontūru)' },
    // --- Sienos ir perdangos ---
    { k: 'sie0', label: '1 a. išorinės sienos (mūras)', v: sie0, unit: 'm²', get: ln('SIE-01', 0), f: '36 m × 3,1 m − angos 10,56 m²' },
    { k: 'sie1-knee', label: 'Pastogės sienų profilis iki 2,75 m (Attic.extAreas, sienelės + frontonų apačia)', v: eaveWall + gableTo(275) - ext1, unit: 'm²', get: `N.Attic.extAreas(p, 275).wall - ${ext1}`, f: 'karnizinės 2 × 10 × 1,10 + frontonai iki 2,75 m (∫ min(275, 130 + y) dy) − angos' },
    { k: 'sie1', label: 'Pastogės išorinės sienos su pilnais frontonais', v: sie1, unit: 'm²', get: ln('SIE-01', 1), f: '2 × 10 × 1,10 + 2 frontonai × 2 × ∫₀⁴⁰⁰ (130 + y) dy − angos 3,06' },
    { k: 'part0', label: '1 a. pertvaros', v: part0, unit: 'm²', get: ln('SIE-05', 0), f: 'laisvas ilgis 15,08 m × 2,8 − durys 5,25 (TK-101; ašimis 16 m)' },
    { k: 'part1', label: 'Pastogės pertvaros (iki nuožulnių lubų)', v: part1, unit: 'm²', get: ln('SIE-05', 1), f: '2 × ∫₂₀⁷⁸⁰ min(250, 100 + y) dy + 3,74 × 2,5 − durys 5,04 (laisvas ilgis – TK-101)' },
    { k: 'per', label: 'Perdanga po pastoge be laiptų angos', v: 80 - hole, unit: 'm²', get: ln('PER-01'), f: '10 × 8 − 1,0 × 3,6' },
    { k: 'lint', label: 'Sąramos', v: lintels, unit: 'm', get: ln('SIE-07'), f: 'Σ (plotis + 0,5) per 8 išorines angas' },
    { k: 'pam', label: 'Juostiniai pamatai', v: extLen, unit: 'm', get: `E.lines.filter(l=>l.id==='PAM-01'&&l.mult===1).reduce((s,l)=>s+l.qty,0)`, f: 'išorinių sienų perimetras ašimis (laikančių vidinių nėra)' },
    { k: 'pam-frost', label: 'Pamatų gilinimas iki įšalo (€)', v: extLen * 168 * (20 / 130), unit: '€', get: `E.lines.filter(l=>l.id==='PAM-01'&&l.mult!==1).reduce((s,l)=>s+l.t,0)`, f: 'žemė −45, padas ≥ 1,2 m žemiau → −165 → −170 (10 cm žingsnis); +20 cm iš 130 cm; 36 m × 168 € × 20/130' },
    // --- Stogas ---
    { k: 'roof', label: 'Stogo šlaitų plotas', v: roofA, unit: 'm²', get: ln('STD-01'), f: '(10,4 + 1,0)(8,4 + 1,0) / cos 45°' },
    { k: 'raf', label: 'Gegnių tūris', v: rafM3, unit: 'm³', get: ln('STK-01'), f: `${nRaf} gegnės × ${rafterL.toFixed(3)} m × 0,05 × 0,2` },
    { k: 'rake', label: 'Vėjalentės', v: 4 * rafterL, unit: 'm', get: ln('STD-22'), f: '4 × 4,7 / cos 45°' },
    { k: 'sky', label: 'Stoglangiai 78×140', v: 2, unit: 'vnt', get: ln('LAN-15'), f: '2 vnt.' },
    // --- Fasadas ---
    { k: 'fac1', label: 'Pastogės fasadas su frontonais', v: fac1, unit: 'm²', get: `E.lines.filter(l=>l.id==='FAS-01'&&l.level===1).reduce((s,l)=>s+l.qty,0)`, f: 'išoriniu paviršiumi 22,88 + 53,76 − 3,06 (TK-102; mūras ašimis 22 + 52,8)' },
    { k: 'fac0', label: '1 a. fasadas', v: fac0, unit: 'm²', get: `E.lines.filter(l=>l.id==='FAS-01'&&l.level===0).reduce((s,l)=>s+l.qty,0)`, f: 'išorinis perimetras 37,6 × 3,1 − 10,56 (TK-102; anksčiau ašimis 36 m)' },
    { k: 'plinth', label: 'Cokolis', v: extLenO * 0.5, unit: 'm²', get: ln('FAS-06'), f: 'išorinis perimetras 37,6 × 0,5 (TK-102; anksčiau ašimis 36 m)' },
    // --- Apdaila ---
    { k: 'fl1', label: 'Pastogės grindų pagrindas (ir žemose dalyse)', v: L1, unit: 'm²', get: ln('GRI-01', 1), f: 'Σ grynųjų plotų (grindys įrengiamos ir žemiau 1,6 m)' },
    { k: 'ceil-be1', label: 'Miegamasis 1: lubos su nuožulnomis', v: ceilBe1, unit: 'm²', get: lnRoom('LUB-01', 'm1be1'), f: '3,74 × (2 × 1,30 × √2 + 5,0) – nuožulnos nuo vidinio sienos paviršiaus' },
    { k: 'ceil-cor', label: 'Koridorius: lubos (anga – grindyse)', v: ceilCor, unit: 'm²', get: lnRoom('LUB-01', 'm1cor'), f: '1,88 × 8,677' },
    { k: 'ceil-liv', label: 'Svetainė: lubos be laiptų angos', v: ceilLiv, unit: 'm²', get: lnRoom('LUB-01', 'm0liv'), f: '43,62 − 3,6' },
    { k: 'wall-be1', label: 'Miegamasis 1: sienų dažymas iki nuožulnių lubų', v: be1Wall, unit: 'm²', get: lnRoom('SAP-02', 'm1be1'), f: '2 × 2 × ∫₀³⁸⁰ min(250, 120 + s) ds + 2 × 3,74 × 1,2 − angos 3,12' },
    { k: 'tile-bat2', label: 'Vonia 2: sienų plytelės iki lubų', v: bat2Wall, unit: 'm²', get: lnRoom('SAP-04', 'm1bat'), f: '2 × ∫₀³⁷⁴ min(250, 120 + s) ds + 3,74 × 1,2 + 3,74 × 2,5 − angos 2,22' },
    { k: 'wall-liv', label: 'Svetainė: sienų dažymas', v: livWall, unit: 'm²', get: lnRoom('SAP-02', 'm0liv'), f: 'vidinis perimetras 26,68 × 2,8 − angos 9,42' },
    { k: 'skirt-liv', label: 'Svetainė: grindjuostės', v: livSkirt, unit: 'm', get: lnRoom('GRI-09', 'm0liv'), f: 'vidinis perimetras 26,68 − durų plotis 1,7' },
    // --- Langai ir durys ---
    { k: 'win', label: 'Langų plotas (montavimas)', v: winAll, unit: 'm²', get: ln('LAN-06'), f: '1 a. 8,46 + frontonai 3,06' },
    { k: 'sill', label: 'Vidinės palangės', v: sills, unit: 'm', get: ln('LAN-07'), f: 'Σ langų pločių' },
    { k: 'dint', label: 'Vidaus durys', v: 6, unit: 'vnt', get: ln('DUR-04'), f: '3 + 3' },
    // --- Sąmata ---
    { k: 'c-open', label: 'Sąmata: langai ir lauko durys', v: openCost, unit: '€', get: stage('openings'), f: '580 + rankena 40 + 11,52 × (230 + 54)' },
    { k: 'c-roof', label: 'Sąmata: stogas', v: roofCost, unit: '€', get: stage('roof'), f: 'Σ kiekis × kaina (STO-01 × 0,75, SIL-04 ×2, STD, STK, stoglangiai)' },
    { k: 'c-shell', label: 'Sąmata: sienos ir perdangos', v: shellCost, unit: '€', get: stage('shell'), f: 'SIE-01 (1 a. + pastogė su frontonais) × 55 + pertvaros × 40 + perdanga 76,4 × 75 + sąramos × 54' },
    // --- Energija ---
    { k: 'uW', label: 'Sienos U (25 cm EPS)', v: uWall, unit: 'W/(m²K)', get: 'En.uWall', f: '1 / (1/0,125 − 0,20/0,031 + 0,25/0,031)' },
    { k: 'uR', label: 'Stogo U (40 cm)', v: uRoof, unit: 'W/(m²K)', get: 'En.uRoof', f: '1 / (1/0,12 − 0,30/0,037 + 0,40/0,037)' },
    { k: 'en-wall', label: 'Gaublys: sienos', v: wallEnv, unit: 'm²', get: 'En.el.walls.a', f: '1 a. 101,04 + pastogė (22 + frontonai iki 2,8 m − 3,06)' },
    { k: 'en-roof', label: 'Gaublys: pastogės stogas (nuožulnos + sąvaros)', v: roofEnv, unit: 'm²', get: 'En.el.roof.a', f: '10 × (2 × 1,5 × √2 + 5,0) − stoglangiai 2,18' },
    { k: 'en-win', label: 'Gaublys: langai ir stoglangiai', v: winAll + sky, unit: 'm²', get: 'En.el.windows.a', f: '11,52 + 2,18' },
    { k: 'henv', label: 'Henv = Σ U·A + Ψ', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'sienos, stogas, grindys × 0,6, langai 0,75, stoglangiai 1,1, durys 1,0, pamatai 36 × 0,10, angos × 0,05' },
    { k: 'en-Ah', label: 'Šildomas plotas Ap (su dalimis žemiau 1,6 m)', v: naud + lowSum, unit: 'm²', get: 'En.Ah', f: 'Σ grynųjų plotų (be laiptų angos) su < 1,6 m dalimis: STR 2.01.02:2016 7 priedo 3 p. – „apskaičiuojamas pagal vidinius pastato matmenis … visų šildomų pastato patalpų grindų plotų suma“, 1,6 m ribos nėra (patikslinta TK-257, buvo 130,75 – naudingasis plotas)' },
    { k: 'en-V', label: 'Šildomas tūris (pastogėje – po nuožulnomis)', v: V, unit: 'm³', get: 'En.V', f: '1 a. 71,15 × 2,8 + pastogė ∫ lubų aukščio × ilgio' },
    { k: 'cls', label: 'Energinė klasė (tikslas)', v: 'A++', get: 'En.cls', f: 'U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE' },
  ],
};
