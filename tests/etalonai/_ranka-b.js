/* Bendri rankinių etalonų (l-istriza, du-aukstai-poslinkis, rusys) įrankiai. NEnaudoja app/ kodo.
   Čia – tik geometrijos formulės (Gauso plotas, perimetras, poslinkis), duomenų lentelės (kainos, U, klimatas) ir
   STR 2.01.02:2016 2 priedo mėnesinio balanso formulės, parašytos iš naujo. Failas su „_“ – paleidiklis jo nelaiko projektu. */

/* ---------- Geometrija (cm → m²) ---------- */
const shoelace = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const area = (P) => Math.abs(shoelace(P)) / 1e4; // m²
const perim = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0) / 100; // m
const rectA = (x0, y0, x1, y1) => ((x1 - x0) * (y1 - y0)) / 1e4;
const rectP = (x0, y0, x1, y1) => (2 * (x1 - x0 + (y1 - y0))) / 100;
/** Daugiakampio (be skylių) poslinkis į išorę per o (m): A + P·o + o²·Σ tg(θ/2), θ – posūkio kampas viršūnėje (išgaubta +, įgaubta −).
 *  Grąžina {A, P} poslinkio kontūro (m², m). Tiesių kampų atveju Σ tg(θ/2) = 4. */
function offsetOut(P, o) {
  const s = Math.sign(shoelace(P)) || 1;
  let T = 0;
  P.forEach((b, i) => {
    const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const th = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * s; // posūkis
    T += Math.tan(th / 2);
  });
  return { A: area(P) + perim(P) * o + o * o * T, P: perim(P) + 2 * o * T, T };
}

/* ---------- Kainos (€ su PVM vienetui, [medžiagos, darbas]) ----------
   Šaltinis: N.PRICES po sujungimo (app/js/prices.js + app/js/prices-sheet.js kainų lentelė, src „sheet“; STD-21, STD-22 – „est“),
   nuskaityta 2026-12-14; 2026-12-19 atnaujinta pagal K kainų sutikrinimą (kainos.md, kainos-saltiniai.md): STD-21 13+9, STD-22 8+8, LAN-07 12+18, LAN-08 7+15, STK-04 1,3+0,9. Tai duomenys, ne kodas. */
const PR = {
  'PAR-01': [0, 5500], 'PAR-02': [0, 700], 'PAR-03': [0, 280], 'PAR-04': [0, 2.5], 'PAR-05': [300, 150], 'PAR-07': [0, 220], 'PAR-08': [0, 850],
  'PAM-01': [105, 63], 'PAM-04': [0, 24], 'APL-ZEM-01': [0, 16.5], 'PAM-05': [65, 56], 'PAM-06': [33, 22], 'PAM-07': [85, 49],
  'SIE-01': [35, 20], 'SIE-05': [18, 22], 'SIE-06': [15, 19], 'SIE-07': [18, 36], 'PER-01': [60, 15],
  'LAI-01': [2400, 600], 'LAI-02': [1500, 1200],
  'STO-01': [66, 30], 'STO-02': [72, 36], 'STO-04': [45, 15], 'STD-01': [24, 30], 'STD-06': [30, 24], 'STD-09': [7, 8], 'STD-21': [13, 9], 'STD-22': [8, 8],
  'SIL-01': [4.3, 2], 'SIL-04': [2.8, 1.5], 'SIL-05': [4.5, 1.5], 'FAS-01': [36, 38], 'FAS-06': [25, 25],
  'LAN-01': [185, 0], 'LAN-05': [610, 60], 'LAN-06': [0, 54], 'LAN-07': [12, 18], 'LAN-08': [7, 15],
  'DUR-01': [200, 140], 'DUR-02': [440, 140], 'DUR-04': [95, 59],
  'GRI-01': [28, 11], 'GRI-04': [22, 8], 'GRI-05': [35, 9], 'GRI-07': [22, 24], 'GRI-09': [5, 4],
  'SAP-01': [7, 14.5], 'SAP-02': [4, 16], 'SAP-04': [28, 28], 'VON-06': [10, 12], 'LUB-01': [10, 28],
  // papildyta 2026-12-14 (pilnos sąmatos patikrai): aplinka (kainų lapo skyrius „Aplinka“), PVC A++ langai, stoglangiai, laminatas
  'LAN-11': [230, 0], 'LAN-15': [470, 135], 'GRI-03': [13, 7], 'LAI-04': [110, 40], 'STD-23': [25, 20],
  'STK-01': [420, 220], 'STK-02': [0.65, 0.45], 'STK-03': [0.6, 0.35], 'STK-04': [1.3, 0.9], 'PER-01': [60, 15],
  'SIJ-01': [150, 45], // prices.js „est“ (už 1 m HEB200, kitiems profiliams × kg/m ÷ 61,3) – TK-605 sija virš didelės angos
  'TVR-01': [14.5, 6], 'TVR-04': [900, 300], 'TVR-05': [150, 250], 'TVR-06': [340, 150], 'AUG-05': [1.5, 2], 'BAS-01': [15000, 5000],
};
/* 2026-12-20 savininko sprendimas: kiekviena kaina = rinkos vertė + 10 % (N.Core.PriceBook.market.price). Lentelės PR / PA – lapo (rinkos) kainos; skaičiuojant dauginama. */
const MARKET = 1.1;
const mkt = (T) => { Object.keys(T).forEach((k) => { T[k] = T[k].map((v) => +(v * MARKET).toFixed(6)); }); return T; };
mkt(PR);
const HANDLE = { lever: 0, minimal: 40 * MARKET }; // N.HANDLES (catalog.js) – rankenos priedas prie durų kainos

/* ---------- Aritmetinės patikros (NE nepriklausomos) ----------
   Eilutės, kurių KIEKIŲ nepriklausomai neperskaičiuojame (inžinerija – trasos ir taškai iš inžinerijos pasiūlymo, šviestuvai,
   laiptų turėklai, keturšlaičio L stogo skeletas), tikrinamos tik aritmetiškai: eilutės kiekis × (m + d) × daugiklis = eilutės suma
   (kainos – ranka perrašytos iš N.PRICES 2026-12-14, PA), o Σ eilučių = etapo suma. Pilnos sąmatos patikroje šių eilučių sumos
   atimamos iš abiejų pusių (rankinė suma jų neturi). */
const PA = Object.assign({}, PR, mkt({
  'ELE-02': [8, 15], 'ELE-03': [8, 15], 'ELE-04': [60, 30], 'ELE-05': [600, 400], 'ELE-06': [470, 120], 'ELE-23': [23, 5], 'ELE-40': [0.8, 1.5],
  'ELE-41': [1.3, 1.5], 'ELE-42': [2, 1.8], 'ELE-43': [4.5, 2.5], 'ELE-44': [8, 7], 'ELE-45': [35, 10], 'ELE-46': [500, 450], 'ELE-47': [10, 25],
  'ELE-48': [3, 30], 'ELE-53': [40, 30], 'ELE-62': [30, 20], 'ELE-66': [0.8, 1.2], 'ELE-70': [12, 5], 'GRI-02': [10, 8.5], 'INZ-02': [6000, 2500],
  'INZ-06': [1500, 1500], 'ELE-60': [15, 15], 'ELE-61': [10, 15], 'ELE-21': [100, 80], 'NAM-SAE-02-O': [430, 190], 'NAM-GRB-01-O': [5, 10], 'NAM-LGA-01-O': [20, 28], 'NAM-PRI-01-O': [28, 28], 'INZ-60': [2.5, 3], 'INZ-61': [3.5, 3], 'INZ-62': [3, 4], 'INZ-63': [6, 5], 'INZ-64': [350, 250], 'INZ-65': [25, 85],
  'INZ-66': [60, 60], 'INZ-67': [60, 50], 'INZ-68': [1950, 500], 'INZ-70': [2400, 400], 'INZ-71': [12, 8], 'INZ-72': [6, 6], 'INZ-73': [15, 10],
  'INZ-74': [450, 250], 'INZ-77': [250, 150], 'INZ-78': [60, 25], 'INZ-80': [5, 4], 'INZ-81': [12, 7], 'INZ-82': [220, 130], 'INZ-84': [16, 8],
  'INZ-85': [1.3, 0.7], 'PAR-06': [12, 10], 'PAR-09': [3, 3.5], 'PAR-10': [0, 7], 'PAR-11': [0.3, 2.2], 'SAP-10': [3, 8.5], 'SAP-11': [7, 14.5], 'SAP-12': [0.5, 1.5], 'LUB-10': [18, 34], 'VON-07': [10, 12], 'STD-27': [8, 7], 'APL-ZEM-01': [0, 16.5], // B8: tranšėjų kasimas; kainų pokalbis 2026-12-14: ≈ 16,5 €/m³ (prices.js „est“)
  'STD-20': [18, 14], 'STD-21': [13, 9], 'STD-22': [8, 8],
}));
/** Eilučių filtras (JS išraiška naršyklėje su l) aritmetiškai tikrinamoms eilutėms: inžinerija, šviestuvai (ELE), turėklai (LAI-04) + extra. */
/* 2026-12-23 (K, KRITIKAS 2125 – sąmatos pilnumas): naujos eilutės, kurių kiekių čia nepriklausomai neperskaičiuojame – tikrinamos tik aritmetiškai (kiekis × kaina) ir atimamos iš abiejų pusių:
   fasado pastoliai PAR-09, atliekos PAR-10, valymas PAR-11, angokraščiai SAP-10, plytelių pagrindas SAP-11 / SAP-12, dušo hidroizoliacija VON-07, lietvamzdžiai STD-27, betono grindų / garažo lubų / priešsienio NAM-* */
const COMPL = /^(PAR-09|PAR-10|PAR-11|SAP-10|SAP-11|SAP-12|VON-07|LUB-10|STD-27|NAM-GRB-01-[EOP]|NAM-LGA-01-[EOP]|NAM-PRI-01-[EOP])$/;
const COMPL_SRC = '/^(PAR-09|PAR-10|PAR-11|SAP-10|SAP-11|SAP-12|VON-07|LUB-10|STD-27|NAM-GRB-01-[EOP]|NAM-LGA-01-[EOP]|NAM-PRI-01-[EOP])$/';
const arithF = (extra) => `((l.tag !== 'extras' && (l.stage === 'mep' || /^ELE-|^LAI-04$/.test(l.id) || ${COMPL_SRC}.test(l.id)))${extra ? ' || ' + extra : ''})`;
/** get: Σ (kiekis × (m + d) × daugiklis − eilutės suma) per filtrą (turi būti 0; trūkstama kaina → NaN → klaida). */
const arithGet = (flt) => `(() => { const P = ${JSON.stringify(PA)}; return E.lines.filter((l) => ${flt}).reduce((s, l) => s + (P[l.id] ? l.qty * (P[l.id][0] + P[l.id][1]) * (l.mult == null ? 1 : l.mult) - l.t : NaN), 0); })()`;
const sumT = (flt) => `E.lines.filter((l) => ${flt}).reduce((s, l) => s + l.t, 0)`;
/** Pilnos sąmatos patikros: tarpinė suma be aritmetinių eilučių; E.total be grafiko priedų BRA (brangimas) ir SIL (laikinas šildymas) –
 *  jų kiekiai (dienos) iš statybų grafiko simuliacijos, todėl tikrinami tik aritmetiškai (Σ = E.total − E.base.total). */
function sumChecks(hand, flt, known) {
  const xF = "(l.tag === 'extras' && /^GRF-(MIT|SIL|ZIE|KIT|GEO)$/.test(l.id))";
  return [
    { k: 'sum-ar', label: 'Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė', v: 0, abs: 0.05, unit: '€', get: arithGet(flt), f: 'aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma)' },
    { k: 'sum-stages', label: 'Aritmetinė patikra: Σ etapų = sąmatos suma', v: 0, abs: 0.05, unit: '€', get: "E.stages.reduce((s, x) => s + x.cost, 0) - E.total", f: 'aritmetinė patikra' },
    { k: 'sum-base', label: 'Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių)', v: hand, unit: '€', get: `E.base.total - ${sumT(flt)}`, known, f: 'Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių' },
    { k: 'sum-total', label: 'Sąmatos suma E.total (be grafiko priedų MIT/SIL/ZIE ir aritmetinių eilučių)', v: hand, unit: '€', get: `E.total - ${sumT(flt)} - ${sumT(xF)}`, known, f: 'rankinė tarpinė suma (2026-12-21: sandarumo bandymas PAR-07 ir baigiamieji dokumentai PAR-08 – tikros eilutės, ne % nuo sumos); programos pusėje atimtos aritmetinės eilutės ir grafiko priedai SIL/ZIE/GEO' },
    { k: 'sum-x', label: 'Aritmetinė patikra: E.total = E.base.total + priedų eilutės', v: 0, abs: 0.05, unit: '€', get: "E.total - E.base.total - E.lines.filter((l) => l.tag === 'extras').reduce((s, l) => s + l.t, 0)", f: 'aritmetinė patikra' },
  ];
}
/** Numatytasis sklypas (programos normalize: 30 × 24 m, segmentinė tvora su 4 m vartais) arba projekto sklypas be tvoros:
 *  tvora = perimetras − vartai, vartai + pamatas + automatika, veja = sklypas − užstatymo plotas (išorinis kontūras). */
const landDefault = (siteA, sitePer, foot, fence = true) => cost(fence ? [['TVR-01', sitePer - 4], ['TVR-04', 1], ['TVR-05', 1], ['TVR-06', 1], ['AUG-05', siteA - foot]] : [['AUG-05', siteA - foot]]);
/** Stačiakampio dvišlaičio stogo konstrukcija STK (programos deklaruotos prielaidos: gegnės kas 80 cm abiejuose šlaituose, ⌈L/0,8⌉ + 1 viename;
 *  lotos – šlaitų plotas ÷ 0,33 m; kontrlotos – gegnių ilgis; plėvelė × 1,10). sec – gegnės skerspjūvis m (b, h), L – kraigo kryptimi, W – plotis plane (m). */
function stkGable(L, W, pitchDeg, sec) {
  const c = Math.cos((pitchDeg * Math.PI) / 180), raf = W / 2 / c, n = 2 * (Math.ceil((L * 100) / 80 - 1e-9) + 1), A = (L * W) / c;
  return { n, raf, m3: n * raf * sec[0] * sec[1], battens: A / 0.33, counter: n * raf, membrane: A * 1.1, A,
    cost: cost([['STK-01', n * raf * sec[0] * sec[1]], ['STK-02', A / 0.33], ['STK-03', n * raf], ['STK-04', A * 1.1]]) };
}
/** Energinė klasė pagal STR 2.01.02:2016 (programos deklaruoti ribiniai dydžiai: C1 A++ < 0,30, A+ < 0,50, A < 0,70, B < 1,0, C < 1,5;
 *  A++ – C2 ≤ 0,70, Kers > 1, Henv ≤ Henv(A++); n50 0,6, rekuperacija 0,8 ir ventiliatoriai 0,45 Wh/m³ tenkina A++). */
function clsOf(m) {
  const C1 = [['A++', 0.30], ['A+', 0.50], ['A', 0.70], ['B', 1.0], ['C', 1.5], ['D', 2.0], ['E', 2.5], ['F', 3.0]];
  const C2 = { 'A++': 0.70, 'A+': 0.80, A: 0.85, B: 0.99 };
  for (const [k, lim] of C1) {
    if (!(m.C1 < lim) || (C2[k] != null && m.C2 > C2[k])) continue;
    if (k === 'A++' && (!(m.Kers > 1) || m.Henv > m.HenvA + 1e-6)) continue;
    return k;
  }
  return 'G';
}
/** Σ qty × (m + d) × daugiklis. rows: [[kodas, kiekis, daugiklis?], …] */
const cost = (rows) => rows.reduce((s, [c, q, k]) => { if (!PR[c]) throw new Error('nėra kainos ' + c); return s + q * (PR[c][0] + PR[c][1]) * (k == null ? 1 : k); }, 0);

/* ---------- Šiluminės charakteristikos (programos deklaruoti duomenys, app/js/norms.js „3. Energinis naudingumas“) ----------
   Baziniai U: siena SIE-01 0,125 su 20 cm EPS (λ 0,031); stogas 0,12 su 30 cm (λ 0,037); grindys PAM-01 0,15 su 15 cm (λ 0,035).
   Storis parenkamas mažiausias iš sąrašo, kuriam U ≤ U(A++) (STR 2.01.02:2016 6 lentelė: 0,11 / 0,10 / 0,12). */
const uScale = (u0, t0, t, lam) => 1 / (1 / u0 - t0 / 100 / lam + t / 100 / lam);
const pick = (list, f, lim) => list.find((t) => f(t) <= lim + 1e-9) || list[list.length - 1];
const INS = (() => {
  const wall = pick([20, 25, 30], (t) => uScale(0.125, 20, t, 0.031), 0.11);
  const roof = pick([30, 35, 40], (t) => uScale(0.12, 30, t, 0.037), 0.10);
  const floor = pick([15, 20, 25, 30], (t) => uScale(0.15, 15, t, 0.035), 0.12);
  return { wall, roof, floor, uWall: uScale(0.125, 20, wall, 0.031), uRoof: uScale(0.12, 30, roof, 0.037), uFloor: uScale(0.15, 15, floor, 0.035) };
})();
// Lango Uw: PVC 0,9; HST (trigubas stiklas, LAN-05) +0,05; neatidaromas −0,05. Durys: metalinės 1,2; kitos 1,0.
const U_REF = { wall: 0.11, roof: 0.10, floor: 0.12, win: 0.8, door: 1.2, psiFw: 0.10, psiOp: 0.05 }; // STR 6 ir 7 lentelės (A++)
const U_C = { wall: 0.20, roof: 0.16, floor: 0.25, win: 1.6, door: 1.6, dU: 0.05, n50: 2.0, eta: 0.90 }; // atskaitinis pastatas (C klasė)

/* ---------- Klimatas ir saulė: STR 2.01.02:2016 2 priedo 2.6 ir 2.33–2.35 lentelės (perrašyta iš norms.js duomenų) ---------- */
const CLM = { T: [-5.1, -4.4, -0.7, 5.5, 11.9, 15.4, 16.7, 16.2, 11.9, 7.2, 2.0, -2.4], days: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], ti: 20 };
const SOL = [[[0.001,-0.163,22.3],[0.001,-0.162,22.3],[-0.0004,0.013,22.4],[-0.0022,0.299,22.4],[-0.0027,0.406,22.4],[-0.002,0.256,22.4],[-0.0002,-0.028,22.4],[0.001,-0.163,22.3]],[[0.0037,-0.533,51.4],[0.0032,-0.487,51.4],[-0.0003,-0.076,51.6],[-0.0039,0.461,51.6],[-0.0053,0.716,51.6],[-0.0041,0.488,51.6],[-0.0005,-0.005,51.6],[0.0031,-0.479,51.4]],[[0.0094,-1.36,98.1],[0.0057,-0.994,98.6],[-0.0013,-0.162,98.8],[-0.0075,0.655,98.9],[-0.0096,0.996,98.8],[-0.0073,0.631,98.9],[-0.0012,-0.185,98.8],[0.0058,-1.01,98.6]],[[0.0101,-1.95,149.0],[0.0032,-1.19,149.0],[-0.0052,-0.163,149.0],[-0.0118,0.627,149.0],[-0.0145,0.907,149.0],[-0.011,0.504,149.0],[-0.0039,-0.325,149.0],[0.0042,-1.3,149.0]],[[0.0085,-2.26,213.0],[0.0023,-1.43,212.0],[-0.0068,-0.301,212.0],[-0.0137,0.407,212.0],[-0.0167,0.594,212.0],[-0.0123,0.222,212.0],[-0.0048,-0.56,212.0],[0.0041,-1.64,212.0]],[[0.003,-1.82,230.0],[0.0,-1.25,228.0],[-0.008,-0.251,228.0],[-0.0139,0.271,228.0],[-0.0164,0.356,228.0],[-0.0127,0.12,228.0],[-0.0062,-0.481,228.0],[0.0016,-1.45,228.0]],[[0.0047,-1.87,213.0],[0.0006,-1.22,211.0],[-0.0069,-0.271,211.0],[-0.0124,0.241,211.0],[-0.0145,0.306,211.0],[-0.0107,0.013,211.0],[-0.0043,-0.603,211.0],[0.003,-1.49,211.0]],[[0.0107,-2.23,178.0],[0.0029,-1.28,177.0],[-0.0067,-0.097,177.0],[-0.0138,0.691,177.0],[-0.0165,0.889,177.0],[-0.0118,0.407,177.0],[-0.0038,-0.483,177.0],[0.0054,-1.58,177.0]],[[0.0106,-1.7,112.0],[0.0042,-1.08,113.0],[-0.0036,-0.126,113.0],[-0.0105,0.736,113.0],[-0.013,1.08,113.0],[-0.0103,0.698,113.0],[-0.0033,-0.173,113.0],[0.0045,-1.11,113.0]],[[0.0044,-0.75,56.3],[0.0032,-0.64,56.5],[-0.0013,-0.115,56.7],[-0.0057,0.493,56.7],[-0.0075,0.811,56.7],[-0.0062,0.586,56.7],[-0.002,-0.014,56.7],[0.0028,-0.6,56.5]],[[0.0011,-0.218,22.6],[0.001,-0.211,22.7],[-0.0005,-0.035,22.7],[-0.0022,0.235,22.7],[-0.0028,0.358,22.7],[-0.0022,0.235,22.7],[-0.0005,-0.034,22.7],[0.001,-0.212,22.7]],[[0.0005,-0.101,14.1],[0.0005,-0.101,14.1],[-0.0004,0.017,14.2],[-0.0017,0.242,14.2],[-0.0022,0.339,14.1],[-0.0017,0.229,14.2],[-0.0003,0.007,14.2],[0.0005,-0.101,14.1]]];
function solI(az, tilt, m) {
  az = ((az % 360) + 360) % 360;
  const k = Math.floor(az / 45) % 8, t = (az - k * 45) / 45;
  const I = (d) => { const c = SOL[m][d]; return Math.max(0, c[0] * tilt * tilt + c[1] * tilt + c[2]); };
  return I(k) * (1 - t) + I((k + 1) % 8) * t;
}

/** Mėnesinis šildymo balansas ir C1, C2, Kers (STR 2.01.02:2016 2 priedas; programos deklaruotos prielaidos:
 *  Cm 165 kJ/(m²K), apšvietimas 3 kWh/m², žmonės 70 W × 12 h / 60 m², prietaisai 20 kWh/m² × 0,9, vo 0,7 m³/(h·m²),
 *  karštas vanduo 10 kWh/m², oras–vanduo ηšild 3,3 / ηkv 2,6, rekuperacija 0,8, n50 0,6, ventiliatoriai 0,45 Wh/m³,
 *  saulės elektrinė 950 kWh/kW, fPRn: elektra 2,3, saulė 0,01, norminė 1,3; fPRr elektra 0,2, saulė 1).
 *  e = {Ah, V, UA (Σ U·A + Ψ·l), Aenv, ref: {walls, roof, floor (su grunto pataisa), win, doors} plotai,
 *       win: [[plotas, azimutas, šešėliavimas, pasvirimas° (numatyta 90 – vertikalus langas; stoglangiui – stogo nuolydis)]], solar kW} */
function monthly(e) {
  const Hbr = e.Aenv * 0.02; // šiluminių tiltelių priedas 0,02 W/(m²K)
  const Htr = e.UA + Hbr;
  const qv = 0.7 * e.Ah, Hve = 0.34 * (qv * (1 - 0.8) + (0.6 / 20) * e.V);
  const H = Htr + Hve;
  const qInt = (70 * 12) / 24 / 60 + (20 * 0.9 * 1000) / 8760; // W/m²
  const solM = CLM.T.map((_, m) => (e.win.reduce((s, [a, az, f, tilt]) => s + a * 0.5 * 0.7 * f * solI(az, tilt == null ? 90 : tilt, m), 0) * 24 * CLM.days[m]) / 1000);
  const bal = (Hx) => {
    const a = 1 + (165 * e.Ah) / 3.6 / Hx / 15;
    const months = CLM.T.map((Te, m) => {
      const hrs = 24 * CLM.days[m], Ql = (Hx * (CLM.ti - Te) * hrs) / 1000, G = (qInt * e.Ah * hrs) / 1000 + solM[m];
      const g = G / Ql, eta = Math.abs(g - 1) < 1e-6 ? a / (a + 1) : (1 - g ** a) / (1 - g ** (a + 1));
      return Math.max(0, Ql - eta * G);
    });
    return { months, Q: months.reduce((s, v) => s + v, 0) };
  };
  const B = bal(H);
  const R = e.ref;
  const HtrRef = R.walls * U_C.wall + R.roof * U_C.roof + R.floor * U_C.floor + R.win * U_C.win + R.doors * U_C.door + e.Aenv * U_C.dU;
  const HRef = HtrRef + 0.34 * (qv + (U_C.n50 / 20) * e.V);
  const BR = bal(HRef);
  const light = 3 * e.Ah, hw = 10 * e.Ah, aux = (0.45 * qv * 8760) / 1000, pv = (e.solar || 0) * 950;
  const pvW = CLM.T.map((_, m) => solI(180, 35, m) * CLM.days[m]), pvS = pvW.reduce((s, v) => s + v, 0);
  let pHVL = 0, pW = 0, grid = 0, pvk = 0;
  CLM.T.forEach((_, m) => {
    const f = CLM.days[m] / 365, pvm = (pv * pvW[m]) / pvS;
    const eH = B.months[m] / 3.3, eW = (hw / 2.6) * f, eF = aux * f, eL = light * f, tot = eH + eW + eF + eL;
    const sh = tot > 0 ? Math.min(1, pvm / tot) : 0, fE = 2.3 * (1 - sh) + 0.01 * sh;
    pHVL += (eH + eF + eL) * fE; pW += eW * fE; grid += (eH + eW + eF) * (1 - sh); pvk += (eH + eW + eF) * sh;
  });
  const QN = (BR.Q / U_C.eta) * 1.3 + light * 2.3;
  const C1 = pHVL / QN, C2 = pW / ((hw / 0.9) * 1.3);
  const amb = B.Q * (1 - 1 / 3.3) + hw * (1 - 1 / 2.6);
  const Kers = (amb + grid * 0.2 + pvk * 1) / (grid * 2.3 + pvk * 0.01);
  return { Htr, Hve, H, Hbr, Qh: B.Q, QhRef: BR.Q, C1, C2, Kers, qv };
}

module.exports = { COMPL_SRC, COMPL, MARKET, mkt, shoelace, area, perim, rectA, rectP, offsetOut, PR, PA, HANDLE, cost, INS, U_REF, U_C, monthly, solI, arithF, arithGet, sumT, sumChecks, landDefault, stkGable, clsOf };
