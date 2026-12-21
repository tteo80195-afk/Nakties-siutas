# Katalogo spragos (generuota: `node tools/variantai-spragos.js`)

Tikras = gamintojas + modelis + matmenys + kaina € + nuoroda + data ≤ 90 d. + patikrinta + ne dublikatas + ne kainos išskirtis. Programoje rodoma ≥ 10 tikrų kiekvienoje kategorijoje – tikslas.

| Kategorija | Įrašų | Tikrų | Rodoma programoje (su 3D atitikmeniu) | Dažniausios atmetimo priežastys |
|---|---|---|---|---|
| langai | 329 | 176 | **176** | data neaiški 93; nepatikrinta 53; nėra matmenų 41; nėra kainos € 38 |
| durys | 152 | 39 | **39** | data neaiški 93; nepatikrinta 34; nėra matmenų 23; nėra gamintojo 20 |
| stogai | 87 | 49 | **49** | nepatikrinta 35; nėra gamintojo 23; nėra matmenų 17; nėra datos 13 |
| fasadai | 68 | 38 | **38** | nėra gamintojo 14; nėra matmenų 11; nepatikrinta 10; nėra kainos € 1 |
| grindys | 352 | 202 | **202** | nėra gamintojo 95; nėra kainos € 31; data neaiški 17; nepatikrinta 12 |
| sienos | 133 | 44 | **44** | nėra gamintojo 49; nėra matmenų 40; dublikatas 1 |
| lubos | 66 | 34 | **34** | nėra gamintojo 24; nėra matmenų 18; nepatikrinta 15 |
| laiptai | 43 | 33 | **33** | nėra matmenų 9; nepatikrinta 7; nėra gamintojo 6 |
| turekliai | 38 | 9 | **9** ⚠ | nėra gamintojo 17; nėra matmenų 15; nepatikrinta 11 |
| virtuves | 53 | 16 | **16** | nėra matmenų 33; nėra gamintojo 33; dublikatas 1 |
| vonios | 195 | 88 | **88** | nėra matmenų 75; nėra gamintojo 45 |
| sviestuvai | 704 | 505 | **438** | nėra matmenų 125; nėra kainos € 71; neįprasta kaina 6 |
| baldai | 365 | 272 | **269** | nėra matmenų 67; dublikatas 5; neįprasta kaina 1 |
| aplinka | 114 | 4 | **0** ⚠ | nepatikrinta 110; nėra matmenų 14; nėra kainos € 1 |
| dekoras | 86 | 62 | **62** | nėra gamintojo 17 |
| medziagos | 83 | 10 | **0** ⚠ | nėra gamintojo 71; nepatikrinta 61; nėra datos 60; nėra matmenų 30 |
| langu-priedai | 102 | 7 | **0** ⚠ | nėra gamintojo 62; nėra kainos € 29; data neaiški 16; nepatikrinta 13 |
| laiptu-priedai | 29 | 5 | **0** ⚠ | nėra gamintojo 20; nėra matmenų 3; nepatikrinta 1; dublikatas 1 |
| vonios-priedai | 47 | 37 | **0** ⚠ | nėra matmenų 10; nėra gamintojo 10 |
| virtuves-priedai | 99 | 95 | **79** | nėra matmenų 4 |
| iranga | 237 | 34 | **33** | nėra matmenų 197; nepatikrinta 14; nėra gamintojo 7; neįprasta kaina 3 |
| kiemas | 212 | 53 | **52** | nepatikrinta 150; nėra kainos € 23; nėra matmenų 14; nėra gamintojo 5 |
| sildymas | 85 | 1 | **0** ⚠ | nepatikrinta 84; nėra matmenų 5; nėra kainos € 3 |
| tvoros | 0 | 0 | **0** ⚠ | informatorių duomenų nėra |

## Kur „matmenų“ nereikalaujama

Šioms kategorijoms „nėra matmenų“ netrukdo būti tikru gaminiu (3D atitikmuo nuo matmenų nepriklauso): **sviestuvai, virtuves-priedai, vonios-priedai, stogai** (sąrašas – `MATMENYS_NEBUTINI`, `tools/variantai-lib.js`). Visoms kitoms kategorijoms reikalaujama: gamintojas, modelis, matmenys, kaina €, nuoroda, data ≤ 90 d., patikrinta „taip“.

## Tipiniai variantai (ne konkretūs gaminiai)

Kategorijose, kur tikrų gaminių < 10 (stogai, fasadai, tvoros, turėklai, langai, laiptai), programoje rodomi tipiniai variantai su ženkleliu „Tipinis variantas“: 3D ir kaina – pagal programos modelį ir kainyną. Skirtingų 3D rezultatų: žr. `tests/variantai-programoje.js` lentelę; tvorų – tik 4 (programos modelyje tiek tvorų rūšių – `N.FENCES`; daugiau rūšių reikia X / Aplinkos srityje, katalogas jas pasiims automatiškai).

## 3D įvairovė programoje (skirtingi 3D rezultatai, įskaitant FABLE)

Skirtingas 3D rezultatas = skirtingi `taikymas.laukai` (medžiaga, forma, tipas, spalva). ⚠ – kategorijoje arba tipe < 10. Tikrų – informatorių gaminių su 3D atitikmeniu.

| Kategorija | Rodoma | Skirtingų 3D | Tikrų | Tipai, kuriuose < 10 skirtingų 3D |
|---|---|---|---|---|
| aplinka | 46 | **22** | 0 | Tvora (4); deck (1); lawn (1); paving (2) |
| baldai | 515 | **246** | 269 | Batų lentyna (1); Drabužių spinta (2); Kabykla (laisvai pastatoma) (1); Kabykla (sieninė) (1); Kabykla / drabužių laikymas (3); Kilimas (3); Komoda (1); Kėdė (1); … (+7) |
| dekoras | 94 | **32** | 62 | Kilimas (4); Roletas (1); Roletas bambukinis (1); Roletas užtemdantis (1); Užuolaida (dekoratyvinė naktinė) (1); Užuolaida (dieninė) (1); Užuolaida (iš dalies užtemdanti) (1); Užuolaida (užtemdanti) (1); … (+2) |
| durys | 446 | **389** | 39 | Durys (vidaus/išorės nenurodyta) (3); Durys išorinės buto (2); Garažo vartai (8); Lauko durys su stiklu (6) |
| fasadai | 250 | **246** | 38 | Fasado dailylentė – kompozitas / WPC / inžinerinė mediena (2); Fasado danga – fibrocementas (5); Fasado klinkerio plytelė / plyta (8) |
| grindys | 1861 | **1659** | 202 | Epoksidinės (kvarcinis smėlis) (8); Epoksidinės (metalizuotas) (8); Hibridinė danga (3); Kamštinė danga (2); Laminatas (9); Plytelės grindų (6); Vinilas (4) |
| iranga | 2196 | **2094** | 33 | Biliardo / žaidimų stalas (2); Džakuzi / SPA (pripučiamas) (2); Džakuzi / SPA (stacionarus) (2); Namų sporto salė (9); Sauna / infraraudonųjų spindulių kabina (2); Vaikų žaidimų aikštelė (9); Židinys (bioetanolio) (1); Židinys (elektrinis) (1) |
| kiemas | 432 | **340** | 52 | Augalai ir veja – Dekoratyvinis krūmas (6); Augalai ir veja – Dekoratyvinė žolė (8); Augalai ir veja – Dengiamasis augalas (7); Augalai ir veja – Gyvatvorės krūmas (1); Augalai ir veja – Lapuotis medis / gyvatvorė (1); Augalai ir veja – Spygliuotis (1); Augalai ir veja – Spygliuotis gyvatvorei (7); Augalai ir veja – Uogakrūmis (8); … (+9) |
| laiptai | 101 | **13** | 33 | Laiptai – kiti Minka (tipas nepatikrintas; kaina24 kat. „sraigtiniai laiptai“) (1); Laiptai – moduliniai (4); Laiptai – sraigtiniai (1); Sraigtiniai laiptai (komplektas) (1) |
| langai | 421 | **245** | 176 | Išlipimo stogo liukas / langas (1); PVC langas (2); PVC langas (fiksuotas) (1); PVC langas (paruoštas dydis, PL) (1); Panoraminis langas (fiksuotas, aliuminio) (1); Plokščio stogo langas (1); Stogo langas (šlaitiniam stogui) (1); Stumdomas panoraminis / kampinis stiklinimas (aliuminio) (1); … (+2) |
| lauko-dangos | 126 | **126** | 0 | – |
| lubos | 374 | **340** | 34 | Gipso kartono plokštė (lubų/sienų) (3); Kabamosios lubų plokštės (pakabinamos lubos) (4); Lubų profiliai (gipso kartono lubos) (1); Lubų/sienų plokštės klijuojamos (1); ceiling (2); wall (1) |
| sienos | 1004 | **960** | 44 | Tapetai (vinilas/flizelinas) (8); wall.in (5) |
| sildymas | 1 | **1** ⚠ | 0 | Šilumos siurblys / katilas (vidinis blokas) (1) |
| stogai | 342 | **333** | 49 | Stogo danga – keraminė čerpė (9); Stogo danga – plieninė čerpė / profiliuota skarda (1); roof.cover (5) |
| sviestuvai | 459 | **21** | 438 | lauko (3); lubinis (3); pakabinamas (3); sieninis (3); stalinis (3); toršeras (3); įleidžiamas (1) |
| turekliai | 49 | **20** | 9 | Balkono / terasos turėklai (komplektas, parduotuvė) (2); Laiptų balustrai (komplektas) (2) |
| virtuves | 279 | **139** | 16 | Virtuvės fasadas (durys spintelėms) (3); Virtuvės stalviršis (5) |
| virtuves-priedai | 99 | **20** | 79 | Virtuvės technika: Indaplovė (1); Virtuvės technika: Kaitlentė (1); Virtuvės technika: Orkaitė (1); Virtuvės technika: Šaldytuvas (3) |
| vonios | 183 | **23** | 88 | Dušo kabina (1); Dušo kabina / dušo įranga (1); Klozetas (unitazas, komplektas) (1); Praustuvas (2); Vonia (1); Vonios baldai (2) |

## Informatorių kategorijos, kurių programoje nėra arba visi įrašai nepatikrinti

| Kategorija | Įrašų | Tikrų | „patikrinta: ne“ | Pagrindinė priežastis |
|---|---|---|---|---|
| aplinka | 114 | 4 (programoje 0) | 110 | nepatikrinta 110; nėra matmenų 14; nėra kainos € 1 |
| inzinerija | 121 | 0 (programoje 0) | 121 – **visi** | nepatikrinta 121; nėra matmenų 27 |
| laiptu-priedai | 29 | 5 (programoje 0) | 1 | nėra gamintojo 20; nėra matmenų 3; nepatikrinta 1 |
| langu-priedai | 102 | 7 (programoje 0) | 13 | nėra gamintojo 62; nėra kainos € 29; data neaiški 16 |
| medziagos | 83 | 10 (programoje 0) | 61 | nėra gamintojo 71; nepatikrinta 61; nėra datos 60 |
| sildymas | 85 | 1 (programoje 0) | 84 | nepatikrinta 84; nėra matmenų 5; nėra kainos € 3 |
| turekliai | 38 | 9 (programoje 9) | 11 | nėra gamintojo 17; nėra matmenų 15; nepatikrinta 11 |
| vonios-priedai | 47 | 37 (programoje 0) | 0 | nėra matmenų 10; nėra gamintojo 10 |

## Kiemas – žemiausi skaičiai (nuo mažiausių)

Procedūriniai = tipiniai variantai su 3D; skirtingų 3D – skirtingi `taikymas.laukai`; importuota / tikrų / rodoma – informatorių gaminiai (rodoma = su 3D atitikmeniu). Tvoros, vartai ir atraminės sienos – kategorijoje `aplinka`.

| Kiemo tipas | Procedūrinių | Skirtingų 3D | Importuota | Tikrų | Rodoma programoje | „nepatikrinta“ |
|---|---|---|---|---|---|---|
| Lauko šviestuvai | 22 | **2** ⚠ | 41 | 0 | 0 | 41 |
| Gultai | 23 | **11** | 0 | 0 | 0 | 0 |
| Baseinai | 24 | **16** | 0 | 0 | 0 | 0 |
| Lauko dušas | 18 | **18** | 0 | 0 | 0 | 0 |
| Lauko virtuvė su kepsnine | 18 | **18** | 0 | 0 | 0 | 0 |
| Lauko pirtis | 18 | **18** | 0 | 0 | 0 | 0 |
| Kubilai / SPA | 23 | **23** | 0 | 0 | 0 | 0 |
| Stoginės automobiliui | 9 | **9** | 20 | 15 | 15 | 0 |
| Trinkelės, plytelės, bortai | 30 | **30** | 37 | 0 | 0 | 37 |
| Terasinės lentos | 30 | **30** | 30 | 2 | 2 | 28 |
| Pergolės, stoginės, žiemos sodai | 18 | **18** | 47 | 35 | 35 | 8 |
| Augalai ir veja (bonsai, tujos, sėklos) | 147 | **147** | 37 | 1 | 0 | 36 |

## Ko trūksta ir kur įrašyti

Stogai, fasadai ir laiptai (+ turėklai): informatoriai užpildo šabloną `data/katalogas/sablonai/stogai-fasadai-laiptai.csv` (stulpeliai, žodynas ir taisyklės – `docs/KATALOGAS-FORMATAS.md`, skyrius „Šablonas stogams, fasadams, laiptams“). Reikia ≥ 10 pilnų eilučių kiekvienoje kategorijoje, įvairių tipų (stogai – betoninės / keraminės / bituminės / plieninės čerpės, falcuota ir profiliuota skarda, skalūnas; fasadai – tinkas, klinkeris, dailylentė, fibrocementas, kasetės, akmuo; laiptai – sraigtiniai, tiesūs, L, U, plaukiojantys). Pasenę (> 90 d.) įrašai pažymimi „patikrinta: pasenę“ ir nerodomi kaip tikri.
