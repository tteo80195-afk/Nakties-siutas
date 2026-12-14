/* Rankinis etalonas Nr. 5: vieno aukšto namas su L formos virtuve, sala ir spintomis.
   NEPRIKLAUSOMAS skaičiavimas (app/ kodas nenaudojamas). Kainos perrašytos rankomis su šaltiniu.

   Projektas tests/golden/projects/l-virtuve.json (sienų ašys, cm): namas 12 × 9 m, išorinės sienos 40 cm, pertvaros 12 cm,
   aukštas 270 cm + perdanga 30 cm, dvišlaitis 35° (kraigas išilgai x), iškyša 50 cm.
   Virtuvė (0…600 × 0…500): L forma – pagrindinė eilė prie šiaurinės sienos (vidinis paviršius y = 20) nuo kampo x = 20:
   C90 (kampinė 90×90) | D60 | H60D (kaitlentė ant stalčių) | W60 (indaplovė) | S60 (plautuvė po langu) | B30 | TO60 (aukšta, orkaitė + MW) | TF60 (aukšta, šaldytuvas);
   šoninė eilė prie vakarinės sienos (x = 20) nuo y = 110: B80 × 3; viršutinės: HD60 (gartraukis), U90, U60, U80 × 3;
   sala (240 cm, y 204…264): B30 | D60 | D60 | B90, salos stalviršis 244 cm, 4 baro kėdės, 2 pakabinami šviestuvai, 3 rozetės prie stalviršio.
   Spintos: drabužinėje „Spinta“ 200 cm, miegamajame 2 „Spinta su stumdomomis durimis“ 250 cm. */
const EXT = 40, INT = 12, H = 270, SLAB = 30;

/* ---------- Grynieji plotai ---------- */
const net = { v0kit: [574, 474], v0liv: [574, 474], v0bed: [374, 374], v0war: [188, 188], v0bat: [188, 174], v0hal: [188, 374], v0be2: [374, 374] };
const A = (k) => (net[k][0] * net[k][1]) / 1e4;
const naud = Object.keys(net).reduce((s, k) => s + A(k), 0);
const gyv = A('v0liv') + A('v0bed') + A('v0be2'); // virtuvė – pagalbinė patalpa
const build = ((1200 + EXT) * (900 + EXT)) / 1e4;
const axis = 12 * 9;

/* ---------- Angos ---------- */
const extOp = [[100, 210], [120, 110], [240, 150], [150, 150], [150, 150], [150, 150], [90, 150]]; // durys + 6 langai
const opA = (l) => l.reduce((s, [w, h]) => s + (w * h) / 1e4, 0);
const extA = opA(extOp), winA = opA(extOp.slice(1));
const intDoors = (90 * 210 + 5 * 80 * 210) / 1e4;
const lintels = extOp.reduce((s, [w]) => s + (w + 50) / 100, 0);
const sills = extOp.slice(1).reduce((s, [w]) => s + w / 100, 0);

/* ---------- Sienos ---------- */
const extLen = 2 * (12 + 9); // 42 m
const hTop = (H + 25) / 100; // vienintelis (viršutinis) aukštas: aukštas + 25 cm (programos prielaida „aukštas + perdanga“)
const tan35 = Math.tan((35 * Math.PI) / 180);
const gables = 2 * ((9.4 / 2) * (9.4 / 2) * tan35); // 2 frontonų trikampiai, pagrindas – išorinis plotis 9,4 m
const sieExt = extLen * hTop - extA;
// TK-102: fasadas – išorinio paviršiaus perimetru 2 × (12,4 + 9,4) = 43,6 m (kaip l-istriza, du-aukstai-poslinkis, rusys; anksčiau – ašimis 42 m)
const facExt = (extLen + 8 * EXT / 200) * hTop - extA;
// TK-101: pertvaros – laisvu ilgiu tarp sienų paviršių (kaip l-istriza, du-aukstai-poslinkis, rusys; anksčiau čia – ašimis 9 + 12 + 4 + 4 + 2 = 31 m):
// y = 500 kiaurai 0…1200 → 12 − 2 × 0,2 = 11,6; x = 600 kerta y = 500 (sankryža – kvadratas ilgesniajai) → 9 − 0,4 − 0,12 = 8,48;
// x = 400 ir x = 800 (y 500…900) → 4 − 0,06 − 0,2 = 3,74; y = 700 (x 400…600) → 2 − 2 × 0,06 = 1,88
const intLen = 11.6 + 8.48 + 3.74 + 3.74 + 1.88; // 29,44 m
const part = intLen * (H / 100) - intDoors;

/* ---------- Stogas ---------- */
const roofA = ((12.4 + 1.0) * (9.4 + 1.0)) / Math.cos((35 * Math.PI) / 180);

/* ---------- Virtuvė ir baldai: kainos (m + d), KAT-VIR (kat-data.js) ir N.Core.PriceBook, perrašyta 2026-12-14 ----------
   modulio kaina = Σ KAT-VIR dalių + montavimas (kitchen.js lab): */
const KAT = { '001': 65, '009': 115, '012': 135, '014': 95, '017': 220, '019': 45, '022': 70, '024': 85, '026': 190, '027': 200, '039': 480, '041': 560, '049': 300, '052': 400, '056': 280, '058': 180, '064': 130, '066': 110 };
const KM = {
  C90: KAT['017'] + 25, D60: KAT['012'] + 25, H60D: KAT['012'] + KAT['049'] + 35, W60: KAT['019'] + KAT['039'] + 45, S60: KAT['014'] + KAT['064'] + KAT['066'] + 75,
  B30: KAT['001'] + 25, TO60: KAT['027'] + KAT['052'] + KAT['056'] + 45, TF60: KAT['026'] + KAT['041'] + 45, B80: KAT['009'] + 25,
  HD60: KAT['058'] + KAT['022'] + 40, U90: Math.round(KAT['024'] * 1.12) + 25, U60: KAT['022'] + 25, U80: KAT['024'] + 25,
  // B90: KAT 90 cm apatinės spintelės nėra – programos įvertis 80 cm × 1,12 (kitchen.js mod('B90') est)
  B90: Math.round(KAT['009'] * 1.12) + 25,
};
const mods = { C90: 1, D60: 3, H60D: 1, W60: 1, S60: 1, B30: 2, TO60: 1, TF60: 1, B80: 3, HD60: 1, U90: 1, U60: 1, U80: 3, B90: 1 };
const modSum = Object.entries(mods).reduce((s, [k, n]) => s + n * KM[k], 0);
// Stalviršiai: L eilė – išilgai sienų nuo kampo iki paskutinės žemos spintelės: šiaurinė 20…380 (360), vakarinė 20…350 (330), kampe gylis 62 kartą
const topL = (380 - 20) + (350 - 20) - 62; // 628 cm
const topI = 240 + 2 * 2; // sala + 2 cm iš abiejų galų
const VIR02 = 150; // €/m, laminuotas stalviršis (VIR-02 120 + 30, materialo daugiklis 1)
const tops = ((topL + topI) / 100) * VIR02;
const kitchen = modSum + tops; // virtuvės planuotojo suma (be kėdžių)
const stools = 4 * 69; // BAL-25
const BAL03 = 310; // €/m spinta
const wardrobes = 2 * BAL03 + 2.5 * BAL03 * 1.25;
const furniture = kitchen + stools + wardrobes;

/* ---------- Apdaila ---------- */
const perNet = (k) => (2 * (net[k][0] + net[k][1])) / 100;
const kitWall = perNet('v0kit') * (H / 100) - (120 * 110 + 90 * 210 + 80 * 210) / 1e4;

/* ---------- Sąmata ---------- */
const PRICE = { 'SIE-01': 55, 'SIE-05': 40, 'SIE-07': 54, 'PER-01': 75, 'DUR-02': 580, 'LAN-11': 230, 'LAN-06': 54 };
const HANDLE = 40; // N.HANDLES.minimal.add
const openCost = PRICE['DUR-02'] + HANDLE + winA * (PRICE['LAN-11'] + PRICE['LAN-06']);
// lubų perdanga virš vienintelio aukšto (po šaltu stogu): reikalinga laikanti konstrukcija, projekte – g/b (PER-01), plotas ašimis 12 × 9
const shellCost = (sieExt + gables) * PRICE['SIE-01'] + part * PRICE['SIE-05'] + lintels * PRICE['SIE-07'] + axis * PRICE['PER-01'];

/* ---------- Energija ---------- */
const uWall = 1 / (1 / 0.125 - 0.2 / 0.031 + 0.25 / 0.031), uRoof = 1 / (1 / 0.12 - 0.3 / 0.037 + 0.4 / 0.037), uFloor = 1 / (1 / 0.15 - 0.15 / 0.035 + 0.25 / 0.035);
const wallEnv = extLen * ((H + SLAB) / 100) - extA;
const roofEnv = axis * 1.1; // perdanga po šaltu stogu × 1,1 (programos prielaida norms.js, įvardyta „~1,1“)
const perOp = extOp.reduce((s, [w, h]) => s + (2 * (w + h)) / 100, 0);
const Henv = wallEnv * uWall + roofEnv * uRoof + axis * uFloor * 0.6 + winA * 0.75 + 2.1 * 1.0 + extLen * 0.1 + perOp * 0.05;

const ln = (id) => `E.lines.filter(l=>l.id==='${id}').reduce((s,l)=>s+l.qty,0)`;
const lnRoom = (id, rid) => `E.lines.filter(l=>l.id==='${id}'&&l.b&&l.b.el.some(e=>e.id==='${rid}')).reduce((s,l)=>s+l.qty,0)`;
const stage = (k) => `E.stages.find(s=>s.key==='${k}').cost`;
const KIT = `p.rooms.find(r=>r.id==='v0kit')`;
const kitIds = `new Set(p.items.filter(it=>it.kg==='v0kit'&&it.km!=='stool').map(it=>it.id))`;

module.exports = {
  id: 'l-virtuve', order: 5, title: '5. Vieno aukšto namas su L virtuve, sala ir spintomis',
  notes: [
    'Virtuvės modulių kainos – KAT-VIR eilučių sumos (kat-data.js) + montavimas pagal kitchen.js; stalviršis – VIR-02 150 €/m × tikras ilgis (kampe gylis 62 cm skaičiuojamas kartą).',
    '90 cm apatinė spintelė: KAT 90 cm spintelės nėra, todėl laikoma programos paties nurodytas įvertis 80 cm × 1,12 (129 € + 25 € montavimas).',
    'Virtuvės kaina pagal ARCHITEKTURA-v2 E1 („viena kaina“): virtuvės planuotojo suma = sąmatos eilučių su tais daiktais suma = rankinė suma.',
    'Elektros taškai: plane (inžinerijos pasiūlymas + vartotojo įdėtos 3 rozetės ir 2 šviestuvai) = sąmatos eilutėse (rozetės ELE-02, montavimas ELE-48).',
    'Vienintelio aukšto sienos aukštis – aukštas + 25 cm (programos prielaida); frontonų trikampiai (pagrindas 9,4 m, 35°) – fasade ir mūre. Fasadas – išorinio paviršiaus perimetru (TK-102), pertvaros – laisvu ilgiu (TK-101); perskaičiuota 2026-12-14 pagal kitų etalonų konvenciją.',
    'Energija: stogo gaubtas = perdanga po šaltu stogu × 1,1 (programos įvardyta prielaida), grindys × 0,6 grunto pataisa, Ψ pamatams 0,10, angoms 0,05.',
  ],
  checks: [
    { k: 'a-kit', label: 'Virtuvės grynasis plotas', v: A('v0kit'), unit: 'm²', get: `A.levels[0].rooms.find(r=>r.id==='v0kit').net`, f: '5,74 × 4,74' },
    { k: 'a-war', label: 'Drabužinės grynasis plotas', v: A('v0war'), unit: 'm²', get: `A.levels[0].rooms.find(r=>r.id==='v0war').net`, f: '1,88 × 1,88' },
    { k: 'naud', label: 'Naudingasis plotas', v: naud, unit: 'm²', get: 'A.naud', f: 'Σ 7 patalpų' },
    { k: 'gyv', label: 'Gyvenamasis plotas', v: gyv, unit: 'm²', get: 'A.gyv', f: 'svetainė + 2 miegamieji' },
    { k: 'pag', label: 'Pagalbinis plotas', v: naud - gyv, unit: 'm²', get: 'A.pag', f: 'virtuvė, drabužinė, vonia, prieškambaris' },
    { k: 'build', label: 'Statybinis plotas', v: build, unit: 'm²', get: 'A.build', f: '12,4 × 9,4' },
    { k: 'sie', label: 'Išorinės sienos be frontonų (SIE-01 − frontonų plotas)', v: sieExt, unit: 'm²', get: ln('SIE-01') + ' - N.Core.facade.gableList(p).reduce((s,g)=>s+g.area,0)', f: '42 × 2,95 − angos 15,12 (TK-251 ištaisius SIE-01 su frontonais – tikrinama dalis be jų)' },
    { k: 'sie-g', label: 'Išorinės sienos su frontonais', v: sieExt + gables, unit: 'm²', get: ln('SIE-01'), f: '+ 2 × 4,7² × tg 35°' },
    { k: 'part', label: 'Pertvaros', v: part, unit: 'm²', get: ln('SIE-05'), f: 'laisvas ilgis 29,44 m × 2,7 − durys 10,29 (TK-101; ašimis būtų 31 m)' },
    { k: 'per', label: 'Lubų perdanga po šaltu stogu', v: axis, unit: 'm²', get: ln('PER-01'), f: '12 × 9 (ašimis)' },
    { k: 'lint', label: 'Sąramos', v: lintels, unit: 'm', get: ln('SIE-07'), f: 'Σ (plotis + 0,5)' },
    { k: 'pam', label: 'Juostiniai pamatai', v: extLen, unit: 'm', get: `E.lines.filter(l=>l.id==='PAM-01'&&l.mult===1).reduce((s,l)=>s+l.qty,0)`, f: 'perimetras ašimis' },
    { k: 'roof', label: 'Stogo šlaitų plotas', v: roofA, unit: 'm²', get: ln('STD-01'), f: '13,4 × 10,4 / cos 35°' },
    { k: 'fac', label: 'Fasadas su frontonais', v: facExt + gables, unit: 'm²', get: ln('FAS-01'), f: 'išorinis perimetras 43,6 × 2,95 − 15,12 + frontonai 30,93 (TK-102; anksčiau ašimis 42 m)' },
    { k: 'win', label: 'Langų plotas', v: winA, unit: 'm²', get: ln('LAN-06'), f: 'Σ 6 langų' },
    { k: 'sill', label: 'Vidinės palangės', v: sills, unit: 'm', get: ln('LAN-07'), f: 'Σ langų pločių' },
    { k: 'dint', label: 'Vidaus durys', v: 6, unit: 'vnt', get: ln('DUR-04'), f: '6 vnt.' },
    { k: 'fl-kit', label: 'Virtuvės grindų plytelės', v: A('v0kit'), unit: 'm²', get: lnRoom('GRI-07', 'v0kit'), f: '= grynasis plotas' },
    { k: 'wall-kit', label: 'Virtuvės sienų dažymas', v: kitWall, unit: 'm²', get: lnRoom('SAP-02', 'v0kit'), f: 'vidinis perimetras 20,96 × 2,7 − angos 4,89' },
    // --- virtuvė ir baldai ---
    { k: 'k-top', label: 'Stalviršių ilgis (L + sala)', v: (topL + topI) / 100, unit: 'm', get: `E.lines.filter(l=>l.id==='VIR-02').reduce((s,l)=>s+l.qty*l.mult,0)`, f: '(360 + 330 − 62) + 244 cm' },
    { k: 'k-mods', label: 'Virtuvės modulių skaičius', v: Object.values(mods).reduce((s, n) => s + n, 0), unit: 'vnt', get: `p.items.filter(it=>it.kg==='v0kit'&&it.km!=='stool'&&it.km!=='top').length`, f: '13 apatinių/aukštų + 5 viršutinės + 4 salos' },
    { k: 'k-sum', label: 'Virtuvės kaina (planuotojas)', v: kitchen, unit: '€', get: `N.Kitchen.summary(p, ${KIT}).sum`, f: 'Σ modulių (KAT dalys + montavimas) + stalviršiai 8,72 m × 150' },
    { k: 'k-est', label: 'Virtuvės kaina sąmatoje (eilutės su virtuvės daiktais)', v: kitchen, unit: '€', get: `(()=>{const ids=${kitIds};return E.lines.filter(l=>l.stage==='furniture'&&l.b&&l.b.el.some(e=>ids.has(e.id))).reduce((s,l)=>s+l.t,0)})()`, f: 'ta pati suma' },
    { k: 'k-one', label: 'Viena kaina: planuotojas − sąmata', v: 0, abs: 0.01, unit: '€', get: `(()=>{const ids=${kitIds};return N.Kitchen.summary(p, ${KIT}).sum - E.lines.filter(l=>l.stage==='furniture'&&l.b&&l.b.el.some(e=>ids.has(e.id))).reduce((s,l)=>s+l.t,0)})()`, f: '0' },
    { k: 'k-b90', label: 'Salos 90 cm apatinė spintelė', v: KM.B90, unit: '€', get: `LT['KM-B90']`, f: 'KAT-VIR-009 115 × 1,12 ≈ 129 + 25' },
    { k: 'k-app', label: 'Buitinė technika ir plautuvė (moduliai)', v: KM.H60D + KM.W60 + KM.S60 + KM.TO60 + KM.TF60 + KM.HD60, unit: '€', get: `['KM-H60D','KM-W60','KM-S60','KM-TO60','KM-TF60','KM-HD60'].reduce((s,k)=>s+(LT[k]||0),0)`, f: 'kaitlentė, indaplovė, plautuvė, orkaitė + MW, šaldytuvas, gartraukis' },
    { k: 'wardrobe', label: 'Spintos (BAL-03)', v: wardrobes, unit: '€', get: `LT['BAL-03']`, f: '2 m × 310 + 2,5 m × 310 × 1,25' },
    { k: 'stools', label: 'Baro kėdės', v: stools, unit: '€', get: `LT['BAL-25']`, f: '4 × 69' },
    { k: 'c-furn', label: 'Sąmata: baldai ir įranga', v: furniture, unit: '€', get: stage('furniture'), f: 'virtuvė + kėdės + spintos' },
    // --- elektra: planas = sąmata ---
    { k: 'el-sock', label: 'Rozetės: plane (pasiūlymas + 3 įdėtos) − sąmatoje', v: 0, abs: 0, unit: 'vnt', get: `(()=>{const E2=(N.Eng.view(p).elec||[]);return E2.filter(q=>q.t==='socket').length+p.items.filter(it=>(N.ITEMS[it.cat]||{}).price==='ELE-02').length-${ln('ELE-02')}})()`, f: '0' },
    { k: 'el-user', label: 'Vartotojo rozetės ir šviestuvai plane', v: 5, unit: 'vnt', get: `p.items.filter(it=>['ELE-02','ELE-04'].includes((N.ITEMS[it.cat]||{}).price)).length`, f: '3 rozetės + 2 pakabinami' },
    { k: 'el-pts', label: 'Elektros taškai: plane − sąmatoje (ELE-48)', v: 0, abs: 0, unit: 'vnt', get: `(()=>{const E2=(N.Eng.view(p).elec||[]);return E2.filter(q=>!['panel','smoke','smokeco'].includes(q.t)).length+p.items.filter(it=>['ELE-02','ELE-03','ELE-04'].includes((N.ITEMS[it.cat]||{}).price)).length-${ln('ELE-48')}})()`, f: '0' },
    { k: 'el-pend', label: 'Pakabinami šviestuvai (ELE-04 × 1,6)', v: 2 * 90 * 1.6, unit: '€', get: `E.lines.filter(l=>l.id==='ELE-04'&&l.mult===1.6).reduce((s,l)=>s+l.t,0)`, f: '2 × 90 × 1,6' },
    // --- sąmata ---
    { k: 'c-open', label: 'Sąmata: langai ir lauko durys', v: openCost, unit: '€', get: stage('openings'), f: '580 + 40 + 13,02 × 284' },
    { k: 'c-shell', label: 'Sąmata: sienos ir perdangos', v: shellCost, unit: '€', get: stage('shell'), f: '(108,78 + 30,93) × 55 + 73,41 × 40 + 13,5 × 54 + perdanga 108 × 75' },
    // --- energija ---
    { k: 'en-wall', label: 'Gaublys: sienos', v: wallEnv, unit: 'm²', get: 'En.el.walls.a', f: '42 × 3,0 − 15,12' },
    { k: 'en-roof', label: 'Gaublys: perdanga po šaltu stogu', v: roofEnv, unit: 'm²', get: 'En.el.roof.a', f: '108 × 1,1' },
    { k: 'henv', label: 'Henv = Σ U·A + Ψ', v: Henv, unit: 'W/K', get: 'En.Henv', f: 'sienos 0,104, stogas 0,0906, grindys 0,105 × 0,6, langai 0,75, durys 1,0, Ψ' },
    { k: 'en-Ah', label: 'Šildomas plotas', v: naud, unit: 'm²', get: 'En.Ah', f: '= naudingasis' },
    { k: 'cls', label: 'Energinė klasė (tikslas)', v: 'A++', get: 'En.cls', f: 'U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE' },
  ],
};
