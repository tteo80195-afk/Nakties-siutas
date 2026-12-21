# Katalogo spragos (generuota: `node tools/variantai-spragos.js`)

Tikras = gamintojas + modelis + matmenys + kaina € + nuoroda + data ≤ 90 d. + patikrinta + ne dublikatas + ne kainos išskirtis. Programoje rodoma ≥ 10 tikrų kiekvienoje kategorijoje – tikslas.

| Kategorija | Įrašų | Tikrų | Rodoma programoje (su 3D atitikmeniu) | Dažniausios atmetimo priežastys |
|---|---|---|---|---|
| langai | 329 | 178 | **178** | data neaiški 93; nepatikrinta 53; nėra matmenų 41; nėra kainos € 38 |
| durys | 152 | 39 | **39** | data neaiški 93; nepatikrinta 34; nėra matmenų 23; nėra gamintojo 20 |
| stogai | 88 | 50 | **50** | nepatikrinta 35; nėra gamintojo 23; nėra matmenų 17; nėra datos 13 |
| fasadai | 68 | 40 | **40** | nėra gamintojo 14; nėra matmenų 11; nepatikrinta 10; nėra kainos € 1 |
| grindys | 352 | 202 | **202** | nėra gamintojo 95; nėra kainos € 31; data neaiški 17; nepatikrinta 12 |
| sienos | 133 | 44 | **44** | nėra gamintojo 49; nėra matmenų 40; dublikatas 1 |
| lubos | 66 | 34 | **34** | nėra gamintojo 24; nėra matmenų 18; nepatikrinta 15 |
| laiptai | 43 | 33 | **33** | nėra matmenų 9; nepatikrinta 7; nėra gamintojo 6 |
| turekliai | 40 | 12 | **12** | nėra gamintojo 17; nėra matmenų 15; nepatikrinta 11 |
| virtuves | 53 | 20 | **20** | nėra matmenų 33; nėra gamintojo 33; dublikatas 1 |
| vonios | 195 | 90 | **90** | nėra matmenų 75; nėra gamintojo 45 |
| sviestuvai | 704 | 627 | **548** | nėra kainos € 71; nėra matmenų 39; neįprasta kaina 6 |
| baldai | 387 | 319 | **316** | nėra matmenų 67; neįprasta kaina 1 |
| aplinka | 326 | 60 | **0** ⚠ | nepatikrinta 260; nėra matmenų 28; nėra kainos € 24; nėra gamintojo 5 |
| dekoras | 86 | 69 | **69** | nėra gamintojo 17 |
| medziagos | 83 | 11 | **0** ⚠ | nėra gamintojo 71; nepatikrinta 61; nėra datos 60; nėra matmenų 30 |
| langu-priedai | 102 | 7 | **0** ⚠ | nėra gamintojo 62; nėra kainos € 29; data neaiški 16; nepatikrinta 13 |
| laiptu-priedai | 29 | 5 | **0** ⚠ | nėra gamintojo 20; nėra matmenų 3; nepatikrinta 1; dublikatas 1 |
| vonios-priedai | 47 | 37 | **0** ⚠ | nėra matmenų 10; nėra gamintojo 10 |
| virtuves-priedai | 99 | 99 | **80** | – |
| iranga | 238 | 36 | **35** | nėra matmenų 198; nepatikrinta 14; nėra gamintojo 7; neįprasta kaina 3 |
| inzinerija | 206 | 1 | **0** ⚠ | nepatikrinta 205; nėra matmenų 32; nėra kainos € 3; neįprasta kaina 1 |
| tvoros | 0 | 0 | **0** ⚠ | informatorių duomenų nėra |

## Kur „matmenų“ nereikalaujama

Šioms kategorijoms „nėra matmenų“ netrukdo būti tikru gaminiu (3D atitikmuo nuo matmenų nepriklauso): **sviestuvai, virtuves-priedai, vonios-priedai, stogai** (sąrašas – `MATMENYS_NEBUTINI`, `tools/variantai-lib.js`). Visoms kitoms kategorijoms reikalaujama: gamintojas, modelis, matmenys, kaina €, nuoroda, data ≤ 90 d., patikrinta „taip“.

## Tipiniai variantai (ne konkretūs gaminiai)

Kategorijose, kur tikrų gaminių < 10 (stogai, fasadai, tvoros, turėklai, langai, laiptai), programoje rodomi tipiniai variantai su ženkleliu „Tipinis variantas“: 3D ir kaina – pagal programos modelį ir kainyną. Skirtingų 3D rezultatų: žr. `tests/variantai-programoje.js` lentelę; tvorų – tik 4 (programos modelyje tiek tvorų rūšių – `N.FENCES`; daugiau rūšių reikia X / Aplinkos srityje, katalogas jas pasiims automatiškai).

## Ko trūksta ir kur įrašyti

Stogai, fasadai ir laiptai (+ turėklai): informatoriai užpildo šabloną `data/katalogas/sablonai/stogai-fasadai-laiptai.csv` (stulpeliai, žodynas ir taisyklės – `docs/KATALOGAS-FORMATAS.md`, skyrius „Šablonas stogams, fasadams, laiptams“). Reikia ≥ 10 pilnų eilučių kiekvienoje kategorijoje, įvairių tipų (stogai – betoninės / keraminės / bituminės / plieninės čerpės, falcuota ir profiliuota skarda, skalūnas; fasadai – tinkas, klinkeris, dailylentė, fibrocementas, kasetės, akmuo; laiptai – sraigtiniai, tiesūs, L, U, plaukiojantys). Pasenę (> 90 d.) įrašai pažymimi „patikrinta: pasenę“ ir nerodomi kaip tikri.
