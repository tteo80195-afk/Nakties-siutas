/* TIKSLUMAS: konstrukcijų patikros NEPRIKLAUSOMI rankiniai skaičiavimai (tests/tikslumas-konstrukcijos-etalonai.js).
   NEnaudoja app/ kodo: čia – kontrolinių namų aprašai (duomenys), rankinės formulės ir lentelės, perrašytos su šaltiniu.
   Failas su „_“ – tests/etalonai.js paleidiklis jo nelaiko projektu.

   Matmenys – cm, apkrovos – kN, kN/m, kN/m², momentai – kNm. Visos apkrovų, medžiagų ir dalinių koeficientų reikšmės –
   „prielaida – tikslina konstruktorius“ (sąrašas PRIELAIDOS žemiau; tas pats tekstas – testo notes ir ataskaitoje).

   Programos modelis, kurį tikrina testas (core/structure.js, patikrinta skaitant kodą):
   – laisvas tarpatramis = atstumas tarp atramų PAVIRŠIŲ (ašių atstumas − pusė vienos ir pusė kitos sienos storio; sijai – pusė bMm),
     imamas TRUMPESNE kryptimi (vienkryptė plokštė klojama trumpesne kryptimi);
   – laikanti siena: išorinė, storis ≥ 15 cm, wallProps[raktas].bearing (arba senas p.bearing → migracija į wallProps);
   – riba: slab.rows pagal tipą ir konstrukcinį storį = perdangos storis − 80 mm grindų sluoksnių (30 cm → 220 mm). */

/* ---------- Lentelės (duomenys) ---------- */
/** Perdangos tarpatramio ribos, cm – perrašyta iš data/rules/structure/lt-konstrukcijos.json (slab.rows), 2026-12-14. */
const SLAB_LIM = { 'PER-01': [[150, 540], [220, 720], [265, 900], [320, 1080]], 'PER-02': [[175, 350], [200, 400], [225, 450], [250, 500]] };
const slabLimit = (type, tMm) => { const r = SLAB_LIM[type].filter((x) => x[0] <= tMm + 0.5).pop(); return r ? r[1] : null; };
const FIN_MM = 80; // grindų sluoksniai (lt-konstrukcijos.json slab.finishMm)

/** Plieniniai profiliai: [id, kg/m, h mm, Iy cm⁴, Wpl,y cm³].
 *  Šaltinis: EN 10365:2017 (karštai valcuoti I ir H profiliai – matmenys, masė, skerspjūvio rodikliai), kaip ArcelorMittal
 *  „Sales programme – Sections and Merchant Bars“ lentelėse; perrašyta rankomis (prielaida – vertes tikslina konstruktorius). */
const PROF = [
  ['HEB100', 20.4, 100, 449.5, 104.2], ['HEB120', 26.7, 120, 864.4, 165.2], ['HEB140', 33.7, 140, 1509, 245.4], ['HEB160', 42.6, 160, 2492, 354.0],
  ['HEB180', 51.2, 180, 3831, 481.4], ['HEB200', 61.3, 200, 5696, 642.5], ['HEB220', 71.5, 220, 8091, 827.0], ['HEB240', 83.2, 240, 11260, 1053],
  ['HEB260', 93.0, 260, 14920, 1283], ['HEB280', 103, 280, 19270, 1534], ['HEB300', 117, 300, 25170, 1869], ['HEB320', 127, 320, 30820, 2149],
  ['HEB340', 134, 340, 36660, 2408], ['HEB360', 142, 360, 43190, 2683], ['HEB400', 155, 400, 57680, 3232], ['HEB450', 171, 450, 79890, 3982],
  ['HEB500', 187, 500, 107200, 4815], ['HEB550', 199, 550, 136700, 5591], ['HEB600', 212, 600, 171000, 6425],
  ['HEA100', 16.7, 96, 349.2, 83.0], ['HEA120', 19.9, 114, 606.2, 119.5], ['HEA140', 24.7, 133, 1033, 173.5], ['HEA160', 30.4, 152, 1673, 245.1],
  ['HEA180', 35.5, 171, 2510, 324.9], ['HEA200', 42.3, 190, 3692, 429.5], ['HEA220', 50.5, 210, 5410, 568.5], ['HEA240', 60.3, 230, 7763, 744.6],
  ['HEA260', 68.2, 250, 10450, 919.8], ['HEA280', 76.4, 270, 13670, 1112], ['HEA300', 88.3, 290, 18260, 1383], ['HEA320', 97.6, 310, 22930, 1628],
  ['HEA340', 105, 330, 27690, 1850], ['HEA360', 112, 350, 33090, 2088], ['HEA400', 125, 390, 45070, 2562], ['HEA450', 140, 440, 63720, 3216],
  ['HEA500', 155, 490, 86970, 3949],
  ['IPE160', 15.8, 160, 869.3, 123.9], ['IPE180', 18.8, 180, 1317, 166.4], ['IPE200', 22.4, 200, 1943, 220.6], ['IPE220', 26.2, 220, 2772, 285.4],
  ['IPE240', 30.7, 240, 3892, 366.6], ['IPE270', 36.1, 270, 5790, 484.0], ['IPE300', 42.2, 300, 8356, 628.4], ['IPE330', 49.1, 330, 11770, 804.3],
  ['IPE360', 57.1, 360, 16270, 1019], ['IPE400', 66.3, 400, 23130, 1307], ['IPE450', 77.6, 450, 33740, 1702], ['IPE500', 90.7, 500, 48200, 2194],
  ['IPE550', 106, 550, 67120, 2787], ['IPE600', 122, 600, 92080, 3512],
].map(([id, kg, h, I, W]) => ({ id, fam: id.slice(0, 3), kg, h, I, W }));
const prof = (id) => PROF.find((x) => x.id === id) || null;

/** Kolona □100×100×5, karštai formuotas (EN 10210-2): A = 18,7 cm², I = 279 cm⁴, i = 3,86 cm, 14,7 kg/m (prielaida – tikslina konstruktorius). */
const SHS100 = { A: 18.7, I: 279, i: 3.86, kg: 14.7 };

/* ---------- Apkrovos ir medžiagos (prielaidos) ---------- */
const K = {
  gG: 1.35, gQ: 1.5,                // LST EN 1990 A1.2(B) lentelė, 6.10 derinys (atsargiai, be 6.10a/b)
  fy: 235, gM0: 1.0, gM1: 1.0, E: 210000, // S235, LST EN 1993-1-1 6.1 (LT NA – γM0 = γM1 = 1,0, prielaida)
  defl: 250,                        // įlinkis L/250 nuo visos charakteristinės apkrovos (LST EN 1993-1-1 NA, prielaida)
  bearCm: 20,                       // sijos atrama sienoje (lt-konstrukcijos.json beam.bearingCm) → skaičiuojamasis tarpatramis = laisvas + 2 × 10 cm
  storeyCm: 310,                    // kolonos klupumo ilgis = aukštas 2,80 + perdanga 0,30 m (lankstiniai galai, k = 1,0)
  wallKNm3: 18,                     // mūro (silikatiniai blokeliai su tinku) tankis 18 kN/m³
};
/** Ploto apkrovos, kN/m² (charakteristinės): g – nuolatinė, q – kintamoji. */
const AREA = {
  // kanalinės plokštės 220 mm su siūlių užpildu 3,2 + grindų sluoksniai 80 mm (betono išlyginamasis 50 mm × 22 = 1,1 + šiltinimas, danga 0,2) 1,3 + lubų apdaila 0,2;
  // naudojamoji A kategorija 2,0 (LST EN 1991-1-1 6.2 lentelė, 1,5–2,0 – priimta viršutinė) + pertvaros 0,8 (6.3.1.2(8), pertvaros ≤ 2,0 kN/m)
  'PER-01': { g: 3.2 + 1.3 + 0.2, q: 2.0 + 0.8 },
  // medinės sijos C24 50×200 kas 40 cm su užpildu ir lubomis 0,5 + sausos grindys 80 mm 0,5; naudojamoji 2,0 + lengvos pertvaros 0,5 (≤ 1,0 kN/m)
  'PER-02': { g: 0.5 + 0.5, q: 2.0 + 0.5 },
  // plokščio stogo monolitinė g/b plokštė 220 mm × 25 = 5,5 + stogo sluoksniai (šiltinimas 300 mm, danga, nuolydžio sluoksnis) 1,0;
  // sniegas s = μ1 · Ce · Ct · sk = 0,8 · 1,0 · 1,0 · 1,6 = 1,28 (LST EN 1991-1-3, sk = 1,6 kN/m² – prielaida; priežiūros 0,4 kartu nevertinama)
  roof: { g: 5.5 + 1.0, q: 0.8 * 1.6 },
};
const areaLoad = (kind, type) => (kind === 'roof' ? AREA.roof : AREA[type]);

const PRIELAIDOS = [
  'Laisvas tarpatramis – tarp atramų paviršių (ašių atstumas − ½ storio abiejų atramų), trumpesne kryptimi – kaip programoje (core/structure.js ray()); ribos – data/rules/structure/lt-konstrukcijos.json slab.rows.',
  'Konstrukcinis perdangos storis = perdangos storis − 80 mm grindų sluoksnių (30 cm → 220 mm: PER-01 iki 7,2 m, PER-02 eilutė 200 mm – iki 4,0 m).',
  'Apkrovos (charakteristinės): PER-01 g = 3,2 (kanalinės 220 mm) + 1,3 (grindys 80 mm) + 0,2 (lubos) = 4,7 kN/m², q = 2,0 (A kategorija, LST EN 1991-1-1 6.2 lent., 1,5–2,0 – priimta viršutinė) + 0,8 (pertvaros, 6.3.1.2(8)) = 2,8 kN/m².',
  'PER-02: g = 1,0 kN/m², q = 2,0 + 0,5 (lengvos pertvaros) = 2,5 kN/m². Plokščias stogas (monolitinė g/b 220 mm): g = 5,5 + 1,0 = 6,5 kN/m², sniegas 0,8 × 1,6 = 1,28 kN/m² (sk = 1,6 kN/m² – prielaida).',
  'Lubų perdangai po šlaitiniu stogu (be pastogės) priimta ta pati apkrova kaip tarpaukštinei (atsargiai); stogo apkrova į ją neperduodama (gegnės remiasi į išorines sienas).',
  'Deriniai: LST EN 1990 6.10, γG = 1,35, γQ = 1,5 (A1.2(B)); naudojamoji ir pertvarų apkrova – vienas kintamasis poveikis.',
  'Plienas S235 (fy = 235 MPa, γM0 = γM1 = 1,0), E = 210 GPa; lenkimas pagal Wpl,y (I ir H profiliai S235 lenkiami – 1–2 klasė); šoninis klupumas nevertinamas (gniuždomąją juostą laiko perdanga); šlytis ir vietinis gniuždymas atramose netikrinti.',
  'Įlinkis δ = 5qL⁴/(384EI) ≤ L/250 nuo visos charakteristinės apkrovos (g + q + sijos savasis svoris). Skaičiuojamasis sijos tarpatramis = laisvas + 2 × 10 cm (atrama sienoje ≥ 20 cm, centras – 10 cm nuo paviršiaus); tarp kolonų – centrų atstumas.',
  'Krovinio plotis – pusė gretimų laukų iš abiejų sijos pusių (tarp gretimų atramų AŠIŲ); daugiatarpatramė sija ant kolonų skaičiuojama kaip laisvai atremta (momentas ir įlinkis – atsargiai).',
  'Kolona □100×100×5 (EN 10210-2, karštai formuotas: A = 18,7 cm², i = 3,86 cm), S235, klupumo kreivė a (α = 0,21), Lcr = 3,10 m (aukštas + perdanga, lankstiniai galai); apkrova – sijos atramos reakcija (tolydžios sijos vidurinės atramos koeficientas 1,25 / 1,10 / 1,143 esant 1 / 2 / 3 kolonoms) + kolonos virš jos + savasis svoris.',
  'Perduodančioji sija po viršutinio aukšto laikančia siena: siena 12 cm mūras × 18 kN/m³ × 2,80 m + jos nešama viršutinė perdanga (pusė gretimų laukų) + apatinė perdanga, jei pagal programos trumpesnės krypties prielaidą ji remiasi į siją.',
  'Pamatų PAM-01 ilgis – išorinių sienų ašinis perimetras + laikančių vidinių sienų LAISVAS ilgis tarp išorinių sienų paviršių (sprendimas TK-101, docs/TIKSLUMAS.md: vidinė juosta remiasi į išorinę, sankirta neskaičiuojama dukart).',
  'Sąramos SIE-07: ilgis = angos plotis + 0,5 m (≥ 25 cm atramos kiekvienoje pusėje, kai anga > 3 m – lt-konstrukcijos.json lintel.minBearing). Didelė anga – > 2,4 m: laikančioje sienoje vietoj SIE-07 – plieninė sija SIJ-01 tokio pat ilgio (TK-605).',
  'Plieno klasė – tikrinant programos parinktus profilius – ta pati, kurią nurodo programa ir medžiagų žiniaraštis (S355, lt-konstrukcijos.json steel; quantities.js SIJ-01, KOL-01); rankinis mažiausias HEB ir kolonų patikra S235 rodomi palyginimui (atsargiau).',
  'Kolonų eilutės □100×100×5 … □200×200×10 (EN 10210-2, COLS), klupumo kreivė a, Lcr = aukštas + perdanga 3,10 m; kolonos savasis svoris – 0,6 kN aukštui (□100) – programa skaičiuoja pagal parinkto profilio masę (skirtumas < 0,5 %).',
];

/* ---------- Formulės ---------- */
const r2 = (v) => Math.round(v * 100) / 100;
/** Sija: L (cm, skaičiuojamasis), b (m, krovinio plotis), ld {g, q} kN/m², line {g, q} kN/m papildoma linijinė apkrova, fy (MPa, numatyta 235).
 *  → {L, b, gk, qk, qd, M (kNm), Wreq (cm³), Ireq (cm⁴), minHEB, lightest, ok(id), util(id)} – savasis svoris įskaitomas kiekvienam profiliui. */
function beam(Lcm, b, ld, line, fy) {
  const Lm = Lcm / 100, ln = line || { g: 0, q: 0 }, f = fy || K.fy;
  const need = (P) => {
    const gk = ld.g * b + ln.g + (P ? P.kg * 9.81 / 1000 : 0), qk = ld.q * b + ln.q;
    const qd = K.gG * gk + K.gQ * qk, M = (qd * Lm * Lm) / 8;
    const Wreq = (M * 1e6) / (f / K.gM0) / 1e3; // cm³
    const Ireq = (5 * (gk + qk) * Math.pow(Lcm * 10, 3) * K.defl) / (384 * K.E) / 1e4; // cm⁴ (δ = 5qL⁴/384EI ≤ L/250)
    return { gk, qk, qd, M, Wreq, Ireq };
  };
  const fits = (P) => { const n = need(P); return P.W >= n.Wreq - 1e-9 && P.I >= n.Ireq - 1e-9; };
  const heb = PROF.filter((P) => P.fam === 'HEB' && fits(P))[0] || null;
  const light = PROF.filter(fits).sort((x, y) => x.kg - y.kg || x.h - y.h)[0] || null;
  const n0 = need(heb);
  return Object.assign({ L: Lcm, b, fy: f, minHEB: heb && heb.id, minHEBkg: heb && heb.kg, lightest: light && light.id, lightestKg: light && light.kg,
    ok: (id) => { const P = prof(id); return !!P && fits(P); },
    util: (id) => { const P = prof(id); if (!P) return null; const n = need(P); return { m: n.Wreq / P.W, d: n.Ireq / P.I, M: n.M, qd: n.qd, Wreq: n.Wreq, Ireq: n.Ireq }; } }, n0);
}
/** Kolonos klupumas (LST EN 1993-1-1 6.3.1): N_b,Rd, kN. */
function column(Lcr, C, fy) {
  const c = C || SHS100, f = fy || K.fy, l1 = 93.9 * Math.sqrt(235 / f), lam = Lcr / (c.i * l1);
  const phi = 0.5 * (1 + 0.21 * (lam - 0.2) + lam * lam), chi = Math.min(1, 1 / (phi + Math.sqrt(phi * phi - lam * lam)));
  return { lam, phi, chi, NbRd: (chi * c.A * 100 * f) / K.gM1 / 1000 };
}
/** Kolona □120×120×6,3 (EN 10210-2: A = 28,2 cm², i = 4,55 cm, 22,2 kg/m) – palyginimui, kai □100×100×5 nepakanka. */
const SHS120 = { A: 28.2, I: 584, i: 4.55, kg: 22.2 };
/** TK-603: kolonų eilutės (EN 10210-2, karštai formuoti kvadratiniai vamzdžiai; A cm², I cm⁴, i cm, kg/m) – perrašyta rankomis,
 *  A patikrinta formule A = 4t(b − t) − (4 − π)(r0² − ri²), r0 = 1,5t, ri = t (prielaida – tikslina konstruktorius). */
const COLS = { SHS100: SHS100, SHS120: SHS120, SHS140: { A: 41.6, I: 1186, i: 5.34, kg: 32.6 }, SHS160: { A: 47.9, I: 1801, i: 6.13, kg: 37.6 }, SHS200: { A: 74.9, I: 4410, i: 7.67, kg: 58.8 } };
/** Sąrama virš angos w (cm): L = w + 25 cm (atrama ≥ 25 cm, centras 12,5 cm), b – perdangos krovinio plotis (m), line – siena virš ir kt.
 *  → beam() rezultatas (reikalingi W ir I plieninei alternatyvai). */
const lintel = (w, b, ld, line) => beam(w + 25, b, ld, line);
/** Medinė sija C24 b × h (mm) kas s (m), L (cm): LST EN 1995-1-1 – kmod 0,8, γM 1,3, ksys 1,1, fm,k 24 MPa, E0,mean 11 000 MPa,
 *  kdef 0,6 (1 klasė), ψ2 0,3; ribos L/300 (wfin). ld {g, q} kN/m². */
function joist(bMm, hMm, s, Lcm, ld) {
  const W = (bMm * hMm * hMm) / 6, I = (bMm * Math.pow(hMm, 3)) / 12, L = Lcm * 10;
  const g = ld.g * s, q = ld.q * s, qd = K.gG * g + K.gQ * q, M = (qd * L * L) / 8; // N·mm (q kN/m = N/mm)
  const fmd = (24 * 0.8 * 1.1) / 1.3, sig = M / W;
  const wi = (x) => (5 * x * Math.pow(L, 4)) / (384 * 11000 * I);
  const wfin = wi(g) * 1.6 + wi(q) * (1 + 0.3 * 0.6);
  return { sig, fmd, um: sig / fmd, wfin, wlim: L / 300, ud: wfin / (L / 300) };
}
/** Monolitinės g/b plokštės ribinis l/d (LST EN 1992-1-1 7.4.2 (7.16a), ρ ≤ ρ0): K – sistemos koeficientas (1,0 – laisvai atremta vienkryptė),
 *  fck MPa, rho – tempiamosios armatūros procentas (dalis), d mm → {ld, Lcm}. */
function rcSlab(fck, rho, d, Kc) {
  const r0 = Math.sqrt(fck) * 1e-3, x = r0 / rho;
  const ld = (Kc || 1) * (11 + 1.5 * Math.sqrt(fck) * x + (x > 1 ? 3.2 * Math.sqrt(fck) * Math.pow(x - 1, 1.5) : 0));
  return { ld, Lcm: (ld * d) / 10 };
}
const CONT = (n) => (n <= 1 ? 1.25 : n === 2 ? 1.10 : 1.143); // tolydžios sijos vidurinės atramos reakcijos koeficientas (n kolonų = n + 1 vienodų tarpatramių)

/** Krovinio plotis sijai: lines – lygiagrečios atramų ašys [{c, from, to}] (cm, sijai statmena koordinatė c, išilginė sritis from–to), sija ties c0, išilginis taškas s0. */
function tributary(lines, c0, s0) {
  const L = lines.filter((l) => s0 >= l.from - 1 && s0 <= l.to + 1 && Math.abs(l.c - c0) > 1);
  const lo = Math.max(...L.filter((l) => l.c < c0).map((l) => l.c)), hi = Math.min(...L.filter((l) => l.c > c0).map((l) => l.c));
  return { b: (hi - lo) / 2 / 100, lo, hi };
}
/** Didžiausias krovinio plotis išilgai sijos (s nuo sA iki sB kas 10 cm) – pvz., L formos kampe gretimas laukas platesnis. */
function tributaryMax(lines, c0, sA, sB) {
  let best = null;
  for (let s = Math.min(sA, sB) + 25; s <= Math.max(sA, sB) - 25; s += 10) { const t = tributary(lines, c0, s); if (isFinite(t.b) && (!best || t.b > best.b + 1e-9)) best = Object.assign({ s }, t); }
  return best || tributary(lines, c0, (sA + sB) / 2);
}

/* ---------- Kontroliniai namai (duomenys + rankiniai atsakymai) ---------- */
// Visi: išorinės sienos 40 cm (ašis – patalpų kraštinė), pertvaros 12 cm, aukštas 2,80 m, perdanga 30 cm, pamatai PAM-01.
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const per = (W, D) => (2 * (W + D)) / 100;
const lim220 = slabLimit('PER-01', 300 - FIN_MM), limT = slabLimit('PER-02', 300 - FIN_MM);

const HOUSES = [
  {
    id: 'k1', title: 'Stačiakampis 10 × 8 m su laikančia vidine siena (≥ 15 cm: silikatiniai blokeliai 175 + tinkas = 20,5 cm)',
    build: { levels: [0], rooms: [['A', 0, 'living', R(0, 0, 500, 800)], ['B', 0, 'bedroom', R(500, 0, 1000, 800)]],
      asm: [{ level: 0, a: [500, 0], b: [500, 800], asm: 'ASM-INT-SIL175' }],
      openings: [{ level: 0, kind: 'window', style: 'hst', x: 250, y: 800, w: 300, h: 230, sill: 0 }, { level: 0, kind: 'door', type: 'ext-steel', x: 750, y: 0, w: 100, h: 210, sill: 0 },
        { level: 0, kind: 'door', type: 'int-double', x: 500, y: 400, w: 250, h: 210, sill: 0 }] },
    hand: (() => {
      const tw = 20.5, clear = 500 - 20 - tw / 2; // 469,75 cm
      return {
        slabs: [{ li: 0, kind: 'top', type: 'PER-01', lim: lim220, max: clear, bays: 0, dir: true, other: 800 - 40,
          f: `lubų perdanga: kairysis ir dešinysis laukai 500 − 20 − 20,5/2 = ${String(r2(clear)).replace('.', ',')} cm (x kryptimi), kita kryptis 800 − 40 = 760 cm; ${String(r2(clear)).replace('.', ',')} ≤ ${lim220} → radinio nėra; 760 > 720 → „Nepatikrinta: klojimo kryptis“` }],
        bearing: { 0: { ext: per(1000, 800), int: 8.0, f: 'išorinės 2 × (10 + 8) = 36,0 m (visos laikančios) + vidinė 20,5 cm ≥ 15 cm – 8,0 m' } },
        pam: per(1000, 800) + 7.6, pamF: 'išorinis ašinis perimetras 2 × (10 + 8) = 36,0 m + laikanti vidinė laisvas ilgis 8,0 − 2 × 0,20 = 7,6 m (TK-101) = 43,6 m',
        // TK-605 (sprendimas 2026-12-14): angos > 2,4 m laikančiose sienose – plieninė sija (SIJ-01, ilgis anga + 0,5 m), ne SIE-07;
        // sąramų ir sijų virš angų bendras ilgis nesikeičia: (3,00 + 0,5) + (1,00 + 0,5) + (2,50 + 0,5) = 8,0 m
        sie07: (100 + 50) / 100, sie07F: 'tik angos ≤ 2,4 m: durys (1,00 + 0,5) = 1,5 m (3,0 m HST ir 2,5 m durys laikančiose sienose – SIJ-01, TK-605)',
        lintSij: [(300 + 50) / 100, (250 + 50) / 100], lintAll: (300 + 50 + 100 + 50 + 250 + 50) / 100, lintAllF: 'SIE-07 1,5 m + SIJ-01 virš angų (3,00 + 0,5) + (2,50 + 0,5) = 8,0 m (= Σ (anga + 0,5 m) visoms angoms)',
        // didelės angos laikančiose sienose (> 2,4 m): apkrova sąramai
        big: [
          { w: 300, wall: 'išorinė y = 8 m (lygiagreti perdangos klojimui – perdanga į ją nesiremia; ant jos remiasi gegnės)', b: 0, ld: AREA['PER-01'],
            line: { g: (1.0 / Math.cos((35 * Math.PI) / 180)) * 4.5 + 0.55, q: 0.8 * 1.6 * 4.5 },
            f: 'stogas 35°: g = 1,0 kN/m² šlaito / cos 35° × (4,0 + 0,5 karnizas) = 5,49 kN/m + mūras virš angos 0,55 m × 1,0 kN/m² = 0,55; sniegas 1,28 × 4,5 = 5,76 kN/m; L = 3,00 + 0,25 = 3,25 m' },
          { w: 250, wall: 'vidinė laikanti x = 5 m (į ją remiasi lubų perdanga, krovinio plotis 5,0 m)', b: 5.0, ld: AREA['PER-01'], line: { g: 0.5 * 0.205 * K.wallKNm3, q: 0 },
            f: 'lubų perdanga 5,0 m × (4,7 g + 2,8 q) + mūras virš angos 0,50 × 0,205 × 18 = 1,85 kN/m; L = 2,50 + 0,25 = 2,75 m' },
        ],
      };
    })(),
    lines: null,
  },
  {
    id: 'k2', title: '16,6 × 10 m be vidinių laikančių sienų (T34 testuotojo atvejis, tik 12 cm pertvaros)',
    build: { levels: [0], rooms: [['r1', 0, 'living', R(0, 0, 700, 420)], ['r2', 0, 'bedroom', R(700, 0, 1180, 420)], ['r3', 0, 'kids', R(1180, 0, 1660, 420)],
      ['r4', 0, 'corridor', R(0, 420, 1660, 570)], ['r5', 0, 'hall', R(0, 570, 500, 1000)], ['r6', 0, 'bath', R(500, 570, 900, 1000)], ['r7', 0, 'kitchen', R(900, 570, 1660, 1000)]] },
    hand: {
      slabs: [{ li: 0, kind: 'top', type: 'PER-01', lim: lim220, max: 1000 - 40, bays: 1, dir: false, other: 1660 - 40,
        f: 'atramos – tik išorinės sienos: y kryptimi 1000 − 40 = 960 cm, x – 1660 − 40 = 1620 cm; trumpesnė 960 > 720 → 1 laukas (radinys)' }],
      bearing: { 0: { ext: per(1660, 1000), int: 0, f: 'išorinės 53,2 m; 12 cm pertvaros – nelaikančios' } }, pam: per(1660, 1000), pamF: '2 × (16,6 + 10,0) = 53,2 m (vidinių laikančių nėra)', sie07: 0, big: [],
    },
    lines: { 0: { x: [[0, 0, 1000], [1660, 0, 1000]], y: [[0, 0, 1660], [1000, 0, 1660]] } },
  },
  {
    id: 'k3', title: 'L forma: 13 × 7 m + sparnas 6 × 5 m (pertvara kampe – 12 cm, nelaikanti)',
    build: { levels: [0], rooms: [['a', 0, 'living', R(0, 0, 1300, 700)], ['b', 0, 'bedroom', [[0, 700], [600, 700], [600, 1200], [0, 1200]]]] },
    hand: {
      slabs: [{ li: 0, kind: 'top', type: 'PER-01', lim: lim220, max: 1200 - 40, bays: 1, dir: true, other: 1300 - 40,
        f: 'kampo kvadratas (x < 6 m, y < 7 m): x kryptimi 1300 − 40 = 1260, y – 1200 − 40 = 1160 cm (pertvara y = 7 m nelaiko) → 1160 > 720 → 1 laukas; pagrindinė dalis x > 6 m: 700 − 40 = 660 cm (kita kryptis 1260 → „Nepatikrinta“); sparnas: 600 − 40 = 560 cm' }],
      bearing: { 0: { ext: (2 * (1300 + 1200)) / 100, int: 0, f: 'išorinės 50,0 m (6 atkarpos); kampo pertvara 12 cm – nelaikanti' } }, pam: (2 * (1300 + 1200)) / 100, pamF: 'L perimetras = gaubiančiojo stačiakampio 2 × (13 + 12) = 50,0 m', sie07: 0, big: [],
    },
    lines: { 0: { x: [[0, 0, 1200], [1300, 0, 700], [600, 700, 1200]], y: [[0, 0, 1300], [1200, 0, 600], [700, 600, 1300]] } },
  },
  {
    id: 'k4', title: 'Dviaukštis 10 × 7 m: 2 a. laikanti siena x = 5,0 m (pažymėta wallProps.bearing), 1 a. pertvara x = 4,5 m (poslinkis 50 cm)',
    build: { levels: [0, 1], rooms: [['A', 0, 'living', R(0, 0, 450, 700)], ['B', 0, 'kitchen', R(450, 0, 1000, 700)], ['C', 1, 'bedroom', R(0, 0, 500, 700)], ['D', 1, 'bedroom', R(500, 0, 1000, 700)]],
      flag: [{ level: 1, a: [500, 0], b: [500, 700] }] },
    hand: {
      slabs: [
        { li: 0, kind: 'mid', type: 'PER-01', lim: lim220, max: 700 - 40, bays: 0, dir: true, other: 1000 - 40, f: 'tarpaukštinė: 1 a. laikančios – tik išorinės: 700 − 40 = 660 ≤ 720 (kita kryptis 960 → „Nepatikrinta“)' },
        { li: 1, kind: 'top', type: 'PER-01', lim: lim220, max: 500 - 20 - 6, bays: 0, dir: false, other: 700 - 40, f: '2 a. lubos: 500 − 20 − 12/2 = 474 cm, kita kryptis 660 ≤ 720' },
      ],
      bearing: { 0: { ext: per(1000, 700), int: 0, f: '1 a.: išorinės 34,0 m; pertvara x = 4,5 m – nelaikanti' }, 1: { ext: per(1000, 700), int: 7.0, f: '2 a.: išorinės 34,0 + pažymėta wallProps.bearing 7,0 m' } }, pam: per(1000, 700), pamF: '1 a. išorinis perimetras 2 × (10 + 7) = 34,0 m (laikanti siena – tik 2 a.)', sie07: 0, big: [],
      offset: { n: 1, len: 7.0, f: '2 a. laikanti siena 7,0 m (ašimis; tarp išorinių sienų paviršių 6,6 m) – po ja 1 a. tik pertvara x = 4,5 m (poslinkis 50 cm > 10 cm)' },
      transfer: { clear: 700 - 40, b: 5.0, kind: 'mid', type: 'PER-01', line: { g: 0.12 * K.wallKNm3 * 2.8 + AREA['PER-01'].g * 5.0, q: AREA['PER-01'].q * 5.0 },
        f: 'perduodančioji sija 1 a. po 2 a. siena: laisvas 6,60 m, L = 6,80 m; linijinė: siena 0,12 × 18 × 2,80 = 6,05 kN/m + 2 a. lubos 5,0 m × (4,7 g + 2,8 q) + 1 a. perdanga 5,0 m (programos prielaida – klojama trumpesne x kryptimi į siją)' },
    },
    lines: { 0: { x: [[0, 0, 700], [1000, 0, 700]], y: [[0, 0, 1000], [700, 0, 1000]] } },
  },
  {
    id: 'k5', title: 'Dviaukštis 12 × 10 m be vidinių sienų: abiem perdangoms pritaikytas programos pasiūlymas „sija su kolonomis“ (p.supports)',
    build: { levels: [0, 1], rooms: [['A', 0, 'living', R(0, 0, 1200, 1000)], ['B', 1, 'living', R(0, 0, 1200, 1000)]], applyCol: true },
    hand: {
      slabs0: [
        { li: 0, kind: 'mid', type: 'PER-01', lim: lim220, max: 1000 - 40, bays: 1, dir: false, other: 1200 - 40, f: 'tarpaukštinė be sijų: 960 > 720 → 1 laukas' },
        { li: 1, kind: 'top', type: 'PER-01', lim: lim220, max: 1000 - 40, bays: 1, dir: false, other: 1200 - 40, f: '2 a. lubos be sijų: 960 > 720 → 1 laukas' },
      ],
      // po pasiūlymo „sija su kolonomis“: sija HEB200 (b = 200 mm) ties y = 5,0 m – laukai 500 − 20 − 10 = 470 cm, kita kryptis 1160 > 720 → „Nepatikrinta“
      slabs: [
        { li: 0, kind: 'mid', type: 'PER-01', lim: lim220, max: 500 - 20 - 10, bays: 0, dir: true, other: 1200 - 40, f: 'su sija HEB200 ties y = 5 m: 500 − 20 − 200/2/10 = 470 cm ≤ 720; kita kryptis 1160 → „Nepatikrinta“' },
        { li: 1, kind: 'top', type: 'PER-01', lim: lim220, max: 500 - 20 - 10, bays: 0, dir: true, other: 1200 - 40, f: 'su sija HEB200 ties y = 5 m: 470 cm ≤ 720; kita kryptis 1160 → „Nepatikrinta“' },
      ],
      bearing: { 0: { ext: per(1200, 1000), int: 0, f: 'išorinės 44,0 m' }, 1: { ext: per(1200, 1000), int: 0, f: 'išorinės 44,0 m' } }, pam: per(1200, 1000), pamF: '2 × (12 + 10) = 44,0 m', sie07: 0, big: [],
      colLocations: 2, // fizinių kolonų vietų kiekviename aukšte (sija per 11,6 m – 2 kolonos)
    },
    lines: { 0: { x: [[0, 0, 1000], [1200, 0, 1000]], y: [[0, 0, 1200], [1000, 0, 1200]] }, 1: { x: [[0, 0, 1000], [1200, 0, 1000]], y: [[0, 0, 1200], [1000, 0, 1200]] } },
  },
  {
    id: 'k6', title: 'Medinė perdanga PER-02, 9 × 6 m, vidurinė 12 cm siena pažymėta laikančia senu p.bearing (migracija → wallProps)',
    build: { levels: [0], slabType: 'PER-02', rooms: [['A', 0, 'living', R(0, 0, 450, 600)], ['B', 0, 'bedroom', R(450, 0, 900, 600)]], legacy: [{ level: 0, a: [450, 0], b: [450, 600] }] },
    hand: {
      slabs: [{ li: 0, kind: 'top', type: 'PER-02', lim: limT, max: 450 - 20 - 6, bays: 2, dir: false, other: 600 - 40,
        f: `PER-02, konstrukcinis 300 − 80 = 220 mm → eilutė 200 mm, riba ${limT} cm; kairysis ir dešinysis laukai 450 − 20 − 6 = 424 > 400 → 2 laukai (atskirti laikančia siena)` }],
      bearing: { 0: { ext: per(900, 600), int: 6.0, f: 'išorinės 30,0 m + senas p.bearing → wallProps 6,0 m (12 cm siena laikoma laikančia)' } }, pam: per(900, 600) + 5.6, pamF: '2 × (9 + 6) = 30,0 + laikanti vidinė laisvas ilgis 6,0 − 2 × 0,20 = 5,6 m (TK-101) = 35,6 m', sie07: 0, big: [],
    },
    lines: { 0: { x: [[0, 0, 600], [450, 0, 600], [900, 0, 600]], y: [[0, 0, 900], [600, 0, 900]] } },
  },
  {
    id: 'k7', title: 'Plokščias stogas 12 × 8 m (g/b plokštė), pertvara x = 6 m – 12 cm',
    build: { levels: [0], roof: { type: 'flat', pitch: 2 }, rooms: [['A', 0, 'living', R(0, 0, 600, 800)], ['B', 0, 'bedroom', R(600, 0, 1200, 800)]] },
    hand: {
      slabs: [{ li: 0, kind: 'roof', type: 'PER-01', lim: lim220, max: 800 - 40, bays: 1, dir: false, other: 1200 - 40,
        f: 'plokščio stogo plokštė (programa – PER-01 eilutės): y kryptimi 800 − 40 = 760 > 720 → 1 laukas (pertvara nelaiko)' }],
      bearing: { 0: { ext: per(1200, 800), int: 0, f: 'išorinės 40,0 m; pertvara – nelaikanti' } }, pam: per(1200, 800), pamF: '2 × (12 + 8) = 40,0 m', sie07: 0, big: [],
    },
    lines: { 0: { x: [[0, 0, 800], [1200, 0, 800]], y: [[0, 0, 1200], [800, 0, 1200]] } },
  },
];

/** Programos sijos rankinis patikrinimas. bm – {a, b, clear, product, slab, level}, cols – kolonos ant jos [{x, y}],
 *  others – kitos to paties aukšto sijos (krovinio pločiui), house – namas (lines), slabKind/type – kurią perdangą sija laiko. */
function checkBeam(house, bm, cols, others, slabKind, type, extraLine, fy) {
  const ax = Math.abs(bm.a[0] - bm.b[0]) < 1 ? 'x' : Math.abs(bm.a[1] - bm.b[1]) < 1 ? 'y' : null; // sija išilgai y → statmena koordinatė x
  if (!ax) return { err: 'įstriža sija' };
  const c0 = ax === 'x' ? bm.a[0] : bm.a[1], sA = ax === 'x' ? bm.a[1] : bm.a[0], sB = ax === 'x' ? bm.b[1] : bm.b[0];
  const s0 = (sA + sB) / 2, base = ((house.lines || {})[bm.level] || {})[ax] || [];
  const lines = base.map(([c, from, to]) => ({ c, from, to })).concat(others.filter((o) => o !== bm).map((o) => {
    const oc = ax === 'x' ? o.a[0] : o.a[1], f = Math.min(ax === 'x' ? o.a[1] : o.a[0], ax === 'x' ? o.b[1] : o.b[0]), t = Math.max(ax === 'x' ? o.a[1] : o.a[0], ax === 'x' ? o.b[1] : o.b[0]);
    return Math.abs((ax === 'x' ? o.a[0] - o.b[0] : o.a[1] - o.b[1])) < 1 ? { c: oc, from: f, to: t } : null;
  }).filter(Boolean));
  const tr = tributaryMax(lines, c0, sA, sB);
  // skaičiuojamieji tarpatramiai: nuo atramos centro (10 cm nuo sienos paviršiaus) iki kolonų centrų
  const Lax = Math.abs(sB - sA), off = (Lax - bm.clear) / 2, lo = Math.min(sA, sB);
  const pts = [lo + off - K.bearCm / 2].concat(cols.map((c) => (ax === 'x' ? c.y : c.x)).sort((p, q) => p - q), [lo + Lax - off + K.bearCm / 2]);
  const spans = pts.slice(1).map((v, i) => v - pts[i]);
  const L = Math.max(...spans);
  const ld = areaLoad(slabKind, type);
  const B = beam(L, tr.b, ld, extraLine, fy);
  // kolonų apkrova (vienos sijos): CONT × qd × vid. gretimų tarpatramių
  const qdOf = (id) => { const P = prof(id); const gk = ld.g * tr.b + (extraLine ? extraLine.g : 0) + (P ? P.kg * 9.81 / 1000 : 0), qk = ld.q * tr.b + (extraLine ? extraLine.q : 0); return K.gG * gk + K.gQ * qk; };
  const reac = cols.length ? spans.slice(0, -1).map((s, i) => CONT(cols.length) * qdOf(bm.product) * ((s + spans[i + 1]) / 2) / 100) : [];
  return { ax, c0, b: tr.b, trib: tr, spans: spans.map(r2), L, B, minHEB: B.minHEB, lightest: B.lightest, safe: B.ok(bm.product), util: B.util(bm.product), reac };
}

module.exports = { SLAB_LIM, slabLimit, PROF, prof, SHS100, SHS120, COLS, lintel, joist, rcSlab, tributaryMax, K, AREA, areaLoad, PRIELAIDOS, beam, column, CONT, tributary, HOUSES, checkBeam, r2 };
