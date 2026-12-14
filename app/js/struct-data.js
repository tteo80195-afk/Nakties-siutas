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
    "src": "TODO-patikrinti: EN 10210-2 (karštai formuotas □100×100×5: A = 18,7 cm², I = 279 cm⁴, i = 3,86 cm, 14,7 kg/m); LST EN 1993-1-1 6.3.1 (klupumas, kreivė a, Lcr = aukšto aukštis + perdanga, lankstiniai galai); padinis pamatas ~0,8×0,8×0,6 m (LST EN 1997-1, grunto laikomoji galia – prielaida) – atskira eilutė KOL-02 tik po apatine kolona; prielaida – tikslina konstruktorius",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02",
    "A": 18.7,
    "I": 279,
    "i": 3.86,
    "kgm": 14.7
   },
   {
    "id": "SHS120",
    "mat": "steel",
    "name": "Plieninė kolona □120×120×6,3 su padu ir inkarais",
    "bMm": 120,
    "A": 28.2,
    "I": 584,
    "i": 4.55,
    "kgm": 22.2,
    "price": "KOL-01",
    "src": "TODO-patikrinti: EN 10210-2 (karštai formuotas □120×120×6,3: A = 28,2 cm², I = 584 cm⁴, i = 4,55 cm, 22,2 kg/m); LST EN 1993-1-1 6.3.1 (kreivė a); kaina – KOL-01 × masės santykis su □100×100×5; prielaida – tikslina konstruktorius",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02"
   },
   {
    "id": "SHS140",
    "mat": "steel",
    "name": "Plieninė kolona □140×140×8 su padu ir inkarais",
    "bMm": 140,
    "A": 41.6,
    "I": 1186,
    "i": 5.34,
    "kgm": 32.6,
    "price": "KOL-01",
    "src": "TODO-patikrinti: EN 10210-2 (karštai formuotas □140×140×8: A = 41,6 cm², I = 1186 cm⁴, i = 5,34 cm, 32,6 kg/m); LST EN 1993-1-1 6.3.1 (kreivė a); kaina – KOL-01 × masės santykis su □100×100×5; prielaida – tikslina konstruktorius",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02"
   },
   {
    "id": "SHS160",
    "mat": "steel",
    "name": "Plieninė kolona □160×160×8 su padu ir inkarais",
    "bMm": 160,
    "A": 47.9,
    "I": 1801,
    "i": 6.13,
    "kgm": 37.6,
    "price": "KOL-01",
    "src": "TODO-patikrinti: EN 10210-2 (karštai formuotas □160×160×8: A = 47,9 cm², I = 1801 cm⁴, i = 6,13 cm, 37,6 kg/m); LST EN 1993-1-1 6.3.1 (kreivė a); kaina – KOL-01 × masės santykis su □100×100×5; prielaida – tikslina konstruktorius",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02"
   },
   {
    "id": "SHS200",
    "mat": "steel",
    "name": "Plieninė kolona □200×200×10 su padu ir inkarais",
    "bMm": 200,
    "A": 74.9,
    "I": 4410,
    "i": 7.67,
    "kgm": 58.8,
    "price": "KOL-01",
    "src": "TODO-patikrinti: EN 10210-2 (karštai formuotas □200×200×10: A = 74,9 cm², I = 4410 cm⁴, i = 7,67 cm, 58,8 kg/m); LST EN 1993-1-1 6.3.1 (kreivė a); kaina – KOL-01 × masės santykis su □100×100×5; prielaida – tikslina konstruktorius",
    "padCm": 80,
    "padDepthCm": 60,
    "padPrice": "KOL-02"
   }
  ],
  "alpha": 0.21,
  "load": "TK-603: kolonos apkrova N_Ed = Σ sijų atramų reakcijų (krovinio plotis × tarpatramis × (γG·g + γQ·q) + sijos savasis svoris, tolydžios sijos koeficientas loads.contReaction) toje vietoje šiame ir aukštesniuose aukštuose + kolonų savasis svoris. Parenkama mažiausia eilutė (ne mažesnė už nurodytą), kurios N_b,Rd = χ·A·fy/γM1 ≥ N_Ed (steel.fy, kreivė a, α = 0,21, Lcr = aukšto aukštis + perdangos storis). Jei netinka net didžiausia – radinys „Kolonos apkrova viršija lentelę“. Prielaida – tikslina konstruktorius."
 },
 "steel": {
  "grade": "S355",
  "fy": 355,
  "gM0": 1,
  "gM1": 1,
  "E": 210000,
  "deflL": 250,
  "note": "TK-603/604/605: viena plieno klasė visoms sijoms, kolonoms ir sąramoms – S355, kaip medžiagų žiniaraštyje (quantities.js SIJ-01, KOL-01) ir sijų lentelės šaltinyje. Įlinkis ≤ L/250 nuo visos charakteristinės apkrovos.",
  "src": "TODO-patikrinti: LST EN 1993-1-1 6.1 (γM0 = γM1 = 1,0 – LT NA prielaida), 7.2 (įlinkio riba L/250 – prielaida); plieno klasę tikslina konstruktorius (prielaida – tikslina konstruktorius)"
 },
 "loads": {
  "gG": 1.35,
  "gQ": 1.5,
  "PER-01": {
   "g": 4.7,
   "q": 2.8
  },
  "PER-02": {
   "g": 1,
   "q": 2.5
  },
  "roof": {
   "g": 6.5,
   "q": 1.28
  },
  "pitchedRoof": {
   "gSlope": 1,
   "snow": 1.28
  },
  "wallKNm3": 18,
  "extWallKNm2": 4.8,
  "contReaction": [
   1.25,
   1.1,
   1.143
  ],
  "note": "TK-603/604/605 apkrovų įverčiai (charakteristinės, kN/m², kN/m³): PER-01 g = kanalinės 220 mm 3,2 + grindys 80 mm 1,3 + lubos 0,2; q = naudojamoji A 2,0 + pertvaros 0,8. PER-02 g = 1,0; q = 2,0 + 0,5. Plokščio stogo g/b plokštė g = 5,5 + 1,0, sniegas 0,8 × 1,6. Šlaitinis stogas – 1,0 kN/m² šlaito (÷ cos nuolydžio) + sniegas 1,28 kN/m² plano; jo krovinio plotis išorinei sienai po karnizu – pusė pastato gylio + karnizo iškyša. Vidinė mūro siena – storis × 18 kN/m³, išorinė (mūras su šiltinimu ir apdaila) – 4,8 kN/m². Deriniai – LST EN 1990 6.10 (γG 1,35, γQ 1,5). Tolydžios sijos vidurinės atramos reakcija – 1,25 / 1,10 / 1,143 × qd × vid. gretimų tarpatramių (1 / 2 / 3 kolonos).",
  "src": "TODO-patikrinti: LST EN 1991-1-1 6.2 lent. (A kategorija 1,5–2,0 – priimta 2,0), 6.3.1.2(8) (pertvaros); LST EN 1991-1-3 (sk = 1,6 kN/m², μ1 = 0,8 – prielaida); LST EN 1990 A1.2(B); prielaida – tikslina konstruktorius"
 },
 "sections": {
  "note": "Karštai valcuoti I ir H profiliai sijų ir sąramų skaičiavimui (TK-604, TK-605): masė kg/m, h, b mm, Iy cm⁴, Wpl,y cm³. Lenkimas pagal Wpl,y (1–2 klasė), šoninis klupumas nevertinamas (gniuždomąją juostą laiko perdanga ar mūras).",
  "src": "TODO-patikrinti: EN 10365:2017 (matmenys, masė, skerspjūvio rodikliai), kaip ArcelorMittal „Sales programme – Sections and Merchant Bars“; perrašyta rankomis – prielaida, tikslina konstruktorius",
  "rows": [
   {
    "id": "HEB100",
    "kgm": 20.4,
    "hMm": 100,
    "bMm": 100,
    "Iy": 449.5,
    "Wpl": 104.2
   },
   {
    "id": "HEB120",
    "kgm": 26.7,
    "hMm": 120,
    "bMm": 120,
    "Iy": 864.4,
    "Wpl": 165.2
   },
   {
    "id": "HEB140",
    "kgm": 33.7,
    "hMm": 140,
    "bMm": 140,
    "Iy": 1509,
    "Wpl": 245.4
   },
   {
    "id": "HEB160",
    "kgm": 42.6,
    "hMm": 160,
    "bMm": 160,
    "Iy": 2492,
    "Wpl": 354
   },
   {
    "id": "HEB180",
    "kgm": 51.2,
    "hMm": 180,
    "bMm": 180,
    "Iy": 3831,
    "Wpl": 481.4
   },
   {
    "id": "HEB200",
    "kgm": 61.3,
    "hMm": 200,
    "bMm": 200,
    "Iy": 5696,
    "Wpl": 642.5
   },
   {
    "id": "HEB220",
    "kgm": 71.5,
    "hMm": 220,
    "bMm": 220,
    "Iy": 8091,
    "Wpl": 827
   },
   {
    "id": "HEB240",
    "kgm": 83.2,
    "hMm": 240,
    "bMm": 240,
    "Iy": 11260,
    "Wpl": 1053
   },
   {
    "id": "HEB260",
    "kgm": 93,
    "hMm": 260,
    "bMm": 260,
    "Iy": 14920,
    "Wpl": 1283
   },
   {
    "id": "HEB280",
    "kgm": 103,
    "hMm": 280,
    "bMm": 280,
    "Iy": 19270,
    "Wpl": 1534
   },
   {
    "id": "HEB300",
    "kgm": 117,
    "hMm": 300,
    "bMm": 300,
    "Iy": 25170,
    "Wpl": 1869
   },
   {
    "id": "HEB320",
    "kgm": 127,
    "hMm": 320,
    "bMm": 300,
    "Iy": 30820,
    "Wpl": 2149
   },
   {
    "id": "HEB340",
    "kgm": 134,
    "hMm": 340,
    "bMm": 300,
    "Iy": 36660,
    "Wpl": 2408
   },
   {
    "id": "HEB360",
    "kgm": 142,
    "hMm": 360,
    "bMm": 300,
    "Iy": 43190,
    "Wpl": 2683
   },
   {
    "id": "HEB400",
    "kgm": 155,
    "hMm": 400,
    "bMm": 300,
    "Iy": 57680,
    "Wpl": 3232
   },
   {
    "id": "HEB450",
    "kgm": 171,
    "hMm": 450,
    "bMm": 300,
    "Iy": 79890,
    "Wpl": 3982
   },
   {
    "id": "HEB500",
    "kgm": 187,
    "hMm": 500,
    "bMm": 300,
    "Iy": 107200,
    "Wpl": 4815
   },
   {
    "id": "IPE160",
    "kgm": 15.8,
    "hMm": 160,
    "bMm": 82,
    "Iy": 869.3,
    "Wpl": 123.9
   },
   {
    "id": "IPE180",
    "kgm": 18.8,
    "hMm": 180,
    "bMm": 91,
    "Iy": 1317,
    "Wpl": 166.4
   },
   {
    "id": "IPE200",
    "kgm": 22.4,
    "hMm": 200,
    "bMm": 100,
    "Iy": 1943,
    "Wpl": 220.6
   },
   {
    "id": "IPE220",
    "kgm": 26.2,
    "hMm": 220,
    "bMm": 110,
    "Iy": 2772,
    "Wpl": 285.4
   },
   {
    "id": "IPE240",
    "kgm": 30.7,
    "hMm": 240,
    "bMm": 120,
    "Iy": 3892,
    "Wpl": 366.6
   },
   {
    "id": "IPE270",
    "kgm": 36.1,
    "hMm": 270,
    "bMm": 135,
    "Iy": 5790,
    "Wpl": 484
   },
   {
    "id": "IPE300",
    "kgm": 42.2,
    "hMm": 300,
    "bMm": 150,
    "Iy": 8356,
    "Wpl": 628.4
   },
   {
    "id": "IPE330",
    "kgm": 49.1,
    "hMm": 330,
    "bMm": 160,
    "Iy": 11770,
    "Wpl": 804.3
   },
   {
    "id": "IPE360",
    "kgm": 57.1,
    "hMm": 360,
    "bMm": 170,
    "Iy": 16270,
    "Wpl": 1019
   },
   {
    "id": "IPE400",
    "kgm": 66.3,
    "hMm": 400,
    "bMm": 180,
    "Iy": 23130,
    "Wpl": 1307
   },
   {
    "id": "IPE450",
    "kgm": 77.6,
    "hMm": 450,
    "bMm": 190,
    "Iy": 33740,
    "Wpl": 1702
   }
  ]
 },
 "bigOpening": {
  "minCm": 240,
  "bearingCm": 25,
  "note": "TK-605: anga, platesnė nei 2,4 m, laikančioje sienoje (išorinėje ar vidinėje laikančioje) – radinys „Didelė anga laikančioje sienoje – reikia plieninės sąramos/sijos“ ir sąmatoje SIJ-01 vietoj SIE-07 tai angai. Apkrova: mūras virš angos iki perdangos + perdanga (krovinio plotis abipus sienos, jei plokštė į ją remiasi) + aukštesnių aukštų sienos ir perdangos + šlaitinis stogas virš sienos po karnizu; skaičiuojamasis tarpatramis = anga + 25 cm (atramų centrai), ilgis sąmatoje = anga + 0,5 m. M_Ed = qd·L²/8, Wreq = M_Ed/fy, Ireq – įlinkis L/250; siūlomas lengviausias HEB (alternatyva – lengviausias IPE).",
  "src": "TODO-patikrinti: LST EN 1993-1-1 (lenkimas, įlinkis), LST EN 1996-1-1 (mūras virš angos), LST EN 845-2 (surenkamosios sąramos tipiškai iki ~2,4–3,0 m); riba 2,4 m – prielaida, tikslina konstruktorius"
 }
};
