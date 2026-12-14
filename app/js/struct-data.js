/* Sugeneruota iš data/rules/structure/lt-konstrukcijos.json (GRK-14, agentas B2). Keičiant lentelę – atnaujinti abu failus (testas tests/konstrukcijos.js tikrina, kad sutampa). */
window.N = window.N || {};
window.N.STRUCT_RULES = {
 "version": 1,
 "updated": "2026-12-14",
 "note": "GRK-14 paprasta konstrukcijų patikra: tik perspėjimai su žyma „Patikrinti konstruktoriui“, ne skaičiavimas. Ribos be patikrinto šaltinio pažymėtos TODO-patikrinti (vartotojui rodoma „prielaida – tikslinama“). Programoje – app/js/struct-data.js (ta pati lentelė).",
 "lintel": {
  "minBearing": [
   {
    "spanMax": 150,
    "cm": 15
   },
   {
    "spanMax": 300,
    "cm": 20
   },
   {
    "spanMax": 99999,
    "cm": 25
   }
  ],
  "src": "TODO-patikrinti: surenkamųjų sąramų gamintojų montavimo instrukcijos (atrama kiekvienoje pusėje 12,5–25 cm pagal angos plotį); LST EN 845-2 (sąramos)"
 },
 "slab": {
  "finishMm": 80,
  "rows": [
   {
    "type": "PER-01",
    "name": "Kanalinės g/b plokštės",
    "tMm": 150,
    "maxSpanCm": 540,
    "src": "TODO-patikrinti: gamintojų apkrovų lentelės, LST EN 1168 (kanalinės plokštės), naudojimo apkrova gyvenamajam namui 1,5–2,0 kN/m² + pertvaros"
   },
   {
    "type": "PER-01",
    "name": "Kanalinės g/b plokštės",
    "tMm": 220,
    "maxSpanCm": 720,
    "src": "TODO-patikrinti: gamintojų apkrovų lentelės, LST EN 1168"
   },
   {
    "type": "PER-01",
    "name": "Kanalinės g/b plokštės",
    "tMm": 265,
    "maxSpanCm": 900,
    "src": "TODO-patikrinti: gamintojų apkrovų lentelės, LST EN 1168"
   },
   {
    "type": "PER-01",
    "name": "Kanalinės g/b plokštės",
    "tMm": 320,
    "maxSpanCm": 1080,
    "src": "TODO-patikrinti: gamintojų apkrovų lentelės, LST EN 1168"
   },
   {
    "type": "PER-02",
    "name": "Medinės sijos C24 kas 40 cm",
    "tMm": 175,
    "maxSpanCm": 350,
    "src": "TODO-patikrinti: LST EN 1995-1-1 (įlinkis L/300), tipinės sijų tarpatramių lentelės, apkrova 1,5 kN/m² + 0,5 kN/m² pertvaroms"
   },
   {
    "type": "PER-02",
    "name": "Medinės sijos C24 kas 40 cm",
    "tMm": 200,
    "maxSpanCm": 400,
    "src": "TODO-patikrinti: LST EN 1995-1-1, tipinės sijų tarpatramių lentelės"
   },
   {
    "type": "PER-02",
    "name": "Medinės sijos C24 kas 40 cm",
    "tMm": 225,
    "maxSpanCm": 450,
    "src": "TODO-patikrinti: LST EN 1995-1-1, tipinės sijų tarpatramių lentelės"
   },
   {
    "type": "PER-02",
    "name": "Medinės sijos C24 kas 40 cm",
    "tMm": 250,
    "maxSpanCm": 500,
    "src": "TODO-patikrinti: LST EN 1995-1-1, tipinės sijų tarpatramių lentelės"
   }
  ],
  "qty": {
   "PER-01": {
    "solid": 0.55,
    "rebarKgM2": 2.5,
    "src": "TODO-patikrinti: kanalinių plokščių betono dalis ~55 % storio (tuštymės ~45 %, LST EN 1168), armatūra – siūlių ir žiedinės sijos ~2,5 kg/m² (įtemptieji lynai – plokščių kainoje)"
   },
   "PER-02": {
    "timberM3M2": 0.025,
    "src": "TODO-patikrinti: C24 sijos 50×200 kas 40 cm – 0,025 m³/m²"
   },
   "roof": {
    "solid": 1,
    "rebarKgM3": 90,
    "src": "TODO-patikrinti: monolitinė plokščio stogo plokštė, armatūra ~90 kg/m³ (tipinė vienbučio namo plokštė)"
   },
   "PER-03": {
    "timberM3M2": 0.017,
    "woolM2": 1.05,
    "src": "TODO-patikrinti: T77 viršutinio aukšto lubos medinėmis sijomis C24 50×200 kas 60 cm – 0,017 m³/m², mineralinė vata 20 cm; tarpatramis tikrinamas pagal PER-02 lentelę"
   }
  },
  "note": "Perdangų kiekiai (V2-E5, N.Core.Structure.derive): plotas iki sienų ašių (core/areas.js); tarpaukštinė, viršutinio aukšto lubų (po šlaitiniu stogu be pastogės), plokščio stogo plokštė ir žemesnio aukšto dalis be aukštesnio aukšto. Kaina – PER-01 / PER-02 už m² per PriceBook."
 },
 "wallOffset": {
  "maxCm": 10,
  "minSupported": 0.9,
  "src": "TODO-patikrinti: LST EN 1996-1-1 (mūro sienų apkrovos ekscentricitetas) – laikanti viršutinio aukšto siena turi remtis į apatinę laikančią sieną arba siją; leistinas ašių poslinkis – prielaida"
 },
 "mep": {
  "src": "Inžinerijos kolizijos (engineering.js): kiaurymė medinėje sijoje ne didesnė kaip 0,25·h – LST EN 1995-1-1 (TODO-patikrinti punktą); ortakis per sąramą – sąramos nenutraukiamos, anga numatoma virš ar šalia jos (prielaida)"
 },
 "span": {
  "gridCm": 40,
  "note": "T34: perdangos laukas (tarpatramis) tikrinamas kiekvienai perdangai – tarpaukštinei, viršutinio aukšto lubų (šlaitinio stogo name be pastogės) ir plokščio stogo g/b plokštei. Atramos – laikančios sienos (N.isBearingWall) ir sijos (p.struct.beams); kolonos remia sijas. Laisvas tarpatramis – trumpesnė kryptis tarp atramų paviršių (vienkryptė plokštė klojama trumpesne kryptimi). Plokščio stogo plokštė – PER-01 eilutės.",
  "src": "TODO-patikrinti: ribos – perdangos lentelė (slab.rows); tikslina konstruktorius pagal LST EN 1992-1-1 / LST EN 1995-1-1 skaičiavimą",
  "mode": {
   "templates": "warn",
   "generator": "auto",
   "note": "ARCHITEKTURA-v2 E5: šablonams – įspėjimas su „Pataisyti“ (laikanti siena, sija arba sija su kolona; šablonų pertvaros nekeičiamos – savininko sprendimas); generatoriui – automatiškai pridedama laikanti siena ar sija"
  }
 },
 "bearingWall": {
  "price": "SIE-06",
  "name": "Vidinė laikanti siena – mūrinė (silikatiniai blokeliai, storis kaip plane)",
  "src": "TODO-patikrinti: LST EN 1996-1-1 – vienbučio namo vidinė laikanti mūro siena (silikatiniai blokeliai 115–120 mm su juostiniu pamatu); storį, mūro klasę ir pamatą tikslina konstruktorius"
 },
 "beam": {
  "bearingCm": 20,
  "note": "Sijos parinkimas – tik pasiūlymas: mažiausias skerspjūvis, kurio tipinis tarpatramis ≥ sijos tarpatramio. Prielaidos: krovinio plotis ≤ 5 m (pusė perdangos tarpatramių abipus sijos), charakteristinė apkrova ~7 kN/m² (kanalinės plokštės ~4,5 + naudojimo 2,0 + pertvaros 0,5), įlinkis ≤ L/300. Atrama sienoje ≥ 20 cm.",
  "rows": [
   {
    "id": "HEB160",
    "mat": "steel",
    "name": "Plieninė sija HEB 160",
    "bMm": 160,
    "hMm": 160,
    "kgm": 42.6,
    "maxSpanCm": 340,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB200",
    "mat": "steel",
    "name": "Plieninė sija HEB 200",
    "bMm": 200,
    "hMm": 200,
    "kgm": 61.3,
    "maxSpanCm": 450,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB240",
    "mat": "steel",
    "name": "Plieninė sija HEB 240",
    "bMm": 240,
    "hMm": 240,
    "kgm": 83.2,
    "maxSpanCm": 570,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB300",
    "mat": "steel",
    "name": "Plieninė sija HEB 300",
    "bMm": 300,
    "hMm": 300,
    "kgm": 117,
    "maxSpanCm": 740,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB360",
    "mat": "steel",
    "name": "Plieninė sija HEB 360",
    "bMm": 300,
    "hMm": 360,
    "kgm": 142,
    "maxSpanCm": 890,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB400",
    "mat": "steel",
    "name": "Plieninė sija HEB 400",
    "bMm": 300,
    "hMm": 400,
    "kgm": 155,
    "maxSpanCm": 980,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "HEB450",
    "mat": "steel",
    "name": "Plieninė sija HEB 450",
    "bMm": 300,
    "hMm": 450,
    "kgm": 171,
    "maxSpanCm": 1090,
    "price": "SIJ-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1, S355, įlinkis L/300 esant 7 kN/m² ir 5 m krovinio pločiui (rankinis įvertinimas)"
   },
   {
    "id": "GL140x360",
    "mat": "glulam",
    "name": "Klijuotos medienos sija GL24h 140×360",
    "bMm": 140,
    "hMm": 360,
    "m3m": 0.0504,
    "maxSpanCm": 360,
    "price": "SIJ-02",
    "src": "TODO-patikrinti: LST EN 1995-1-1, GL24h (LST EN 14080), įlinkis L/300 su valkšnumu (rankinis įvertinimas)"
   },
   {
    "id": "GL160x480",
    "mat": "glulam",
    "name": "Klijuotos medienos sija GL24h 160×480",
    "bMm": 160,
    "hMm": 480,
    "m3m": 0.0768,
    "maxSpanCm": 500,
    "price": "SIJ-02",
    "src": "TODO-patikrinti: LST EN 1995-1-1, GL24h (LST EN 14080), įlinkis L/300 su valkšnumu (rankinis įvertinimas)"
   },
   {
    "id": "GL200x600",
    "mat": "glulam",
    "name": "Klijuotos medienos sija GL24h 200×600",
    "bMm": 200,
    "hMm": 600,
    "m3m": 0.12,
    "maxSpanCm": 650,
    "price": "SIJ-02",
    "src": "TODO-patikrinti: LST EN 1995-1-1, GL24h (LST EN 14080), įlinkis L/300 su valkšnumu (rankinis įvertinimas)"
   },
   {
    "id": "GL200x720",
    "mat": "glulam",
    "name": "Klijuotos medienos sija GL24h 200×720",
    "bMm": 200,
    "hMm": 720,
    "m3m": 0.144,
    "maxSpanCm": 800,
    "price": "SIJ-02",
    "src": "TODO-patikrinti: LST EN 1995-1-1, GL24h (LST EN 14080), įlinkis L/300 su valkšnumu (rankinis įvertinimas)"
   }
  ]
 },
 "column": {
  "note": "Kolona remia siją; virš aukštesnio aukšto – kolonos tęsiasi per visus žemesnius aukštus iki pamato (po kiekviena – padinis pamatas). Padinis pamatas po apatine kolona: padCm × padCm, aukštis padDepthCm (pamatų plane, pjūviuose ir 3D; kaina – KOL-01 eilutėje).",
  "rows": [
   {
    "id": "SHS100",
    "mat": "steel",
    "name": "Plieninė kolona □100×100×5 su padu ir inkarais",
    "bMm": 100,
    "price": "KOL-01",
    "src": "TODO-patikrinti: LST EN 1993-1-1 (klupumas, aukštis ≤ 3 m, ašinė jėga ≤ 250 kN); padinis pamatas ~0,8×0,8×0,6 m (LST EN 1997-1, grunto laikomoji galia – prielaida) – atskira eilutė KOL-02 tik po apatine kolona",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02"
   }
  ]
 }
};
