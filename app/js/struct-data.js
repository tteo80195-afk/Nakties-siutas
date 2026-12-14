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
  ]
 },
 "wallOffset": {
  "maxCm": 10,
  "minSupported": 0.9,
  "src": "TODO-patikrinti: LST EN 1996-1-1 (mūro sienų apkrovos ekscentricitetas) – laikanti viršutinio aukšto siena turi remtis į apatinę laikančią sieną arba siją; leistinas ašių poslinkis – prielaida"
 },
 "mep": {
  "src": "Inžinerijos kolizijos (engineering.js): kiaurymė medinėje sijoje ne didesnė kaip 0,25·h – LST EN 1995-1-1 (TODO-patikrinti punktą); ortakis per sąramą – sąramos nenutraukiamos, anga numatoma virš ar šalia jos (prielaida)"
 }
};
