# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas

Sugeneruota 2026-12-14 11:02 UTC (`node tests/etalonai.js`). Riba – 1 % (jei nenurodyta kitaip).

**Suvestinė:** 98 sutampa, 26 žinomų radinių (laukia taisymo), 0 naujų nukrypimų.

## 4. Namas su mansarda (pastogės sienelė 120 cm, dvišlaitis 45°) (`mansarda`)

- Pastogės lubos: h(s) = 120 + s·tg 45° (s – atstumas nuo karnizinės sienos vidinio paviršiaus), ne aukščiau 250 cm sąvarų; riba 1,6 m – s = 40 cm (STR 2.02.01:2004 4.24 p.: žemesnės nei 1,6 m dalys į patalpų plotą neįskaičiuojamos).
- Sienų, perdangų ir stogo kiekiai – ašių sistemoje (kaip programos sąmatoje): išorinių sienų ilgis ašimis × aukštis (aukštas + perdanga) − angos.
- Pastogės mūro aukštis ties išoriniu paviršiumi = stogo apačia = 120 + 30 (lubų sluoksnis) − 40·tg 45° = 110 cm. Frontonai – mūras iki pat stogo (fasadas jiems skaičiuojamas iki stogo, vadinasi, ten yra siena).
- Pertvaros pastogėje skersai karnizų – tik iki nuožulnių lubų (ašies linijoje 100 + y cm, ne daugiau 250 cm).
- Prielaidos iš programos, naudotos ta pačia konstanta: pamatų gilinimas iki įšalo – suapvalinta žemyn iki 10 cm; lotų žingsnis 33 cm, plėvelė ×1,10, gegnės 50×200 kas 80 cm; STO-01 lieka 75 % kainos (STK eilutės atskirai); grunto pataisa grindims 0,6; Ψ pamatams 0,10, angoms 0,05 W/(m·K).
- Energinė klasė C1/Kers nepriklausomai neskaičiuota (mėnesinis STR 2 priedo balansas) – tikrinamas gaubtas, Σ U·A (Henv) ir šildomas plotas bei tūris.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Svetainės grynasis plotas | 43,62 m² | 43,62 m² | 0 % | sutampa | (6 − 0,2 − 0,06)(8 − 0,4) = 5,74 × 7,6 |
| 1 a. naudingasis plotas | 71,15 m² | 71,15 m² | 0 % | sutampa | Σ (ilgis × plotis tarp sienų paviršių) |
| Pastogė: miegamasis 1 grynasis | 28,42 m² | 28,42 m² | 0 % | sutampa | 3,74 × 7,6 |
| Pastogė: koridorius be laiptų angos | 10,69 m² | 10,69 m² | 0 % | sutampa | 1,88 × 7,6 − 1,0 × 3,6 |
| Miegamasis 1: dalis žemiau 1,6 m | 2,99 m² | 2,99 m² | −0 % | sutampa | 2 karnizai × s(1,6 m) 0,40 m × 3,74 m; s = (160 − 120) / tg 45° |
| Miegamasis 2: dalis žemiau 1,6 m | 1,5 m² | 1,5 m² | 0 % | sutampa | 1 karnizas × 0,40 × 3,74 |
| Neįskaičiuota (žemiau 1,6 m) iš viso | 7,49 m² | 7,49 m² | −0 % | sutampa | Σ 40 cm juostų prie karnizinių sienų |
| Pastogės naudingasis plotas | 59,6 m² | 59,6 m² | 0 % | sutampa | Σ grynųjų − anga − žemos dalys |
| Naudingasis plotas | 130,75 m² | 130,75 m² | 0 % | sutampa | 1 a. + pastogė be < 1,6 m |
| Gyvenamasis plotas | 91,8 m² | 91,8 m² | 0 % | sutampa | svetainė + miegamieji (be žemų dalių) |
| Bendrasis plotas | 130,75 m² | 130,75 m² | 0 % | sutampa | = naudingasis (negyvenamųjų patalpų nėra) |
| Statybinis plotas | 174,72 m² | 174,72 m² | 0 % | sutampa | 2 × 10,4 × 8,4 (pastogė – visu kontūru) |
| 1 a. išorinės sienos (mūras) | 101,04 m² | 101 m² | −0,04 % | sutampa | 36 m × 3,1 m − angos 10,56 m² |
| Pastogės sienos iki 2,75 m (sienelės + frontonų apačia) | 58,74 m² | 58,7 m² | −0,06 % | sutampa | karnizinės 2 × 10 × 1,10 + frontonai iki 2,75 m (∫ min(275, 130 + y) dy) − angos |
| Pastogės išorinės sienos su pilnais frontonais | 71,74 m² | 58,7 m² | −18,18 % | žinomas radinys TK-251 | 2 × 10 × 1,10 + 2 frontonai × 2 × ∫₀⁴⁰⁰ (130 + y) dy − angos 3,06 |
| 1 a. pertvaros | 39,55 m² | 39,5 m² | −0,13 % | sutampa | 16 m × 2,8 − durys 5,25 |
| Pastogės pertvaros (iki nuožulnių lubų) | 40,46 m² | 45 m² | 11,22 % | žinomas radinys TK-252 | 2 × ∫₀⁸⁰⁰ min(250, 100 + y) dy + 4 × 2,5 − durys 5,04 |
| Perdanga po pastoge be laiptų angos | 76,4 m² | 80 m² | 4,71 % | žinomas radinys T48 | 10 × 8 − 1,0 × 3,6 |
| Sąramos | 13,7 m | 13,7 m | 0 % | sutampa | Σ (plotis + 0,5) per 8 išorines angas |
| Juostiniai pamatai | 36 m | 36 m | 0 % | sutampa | išorinių sienų perimetras ašimis (laikančių vidinių nėra) |
| Pamatų gilinimas iki įšalo (€) | 930,46 € | 931,39 € | 0,1 % | sutampa | žemė −45, padas ≥ 1,2 m žemiau → −165 → −170 (10 cm žingsnis); +20 cm iš 130 cm; 36 m × 168 € × 20/130 |
| Stogo šlaitų plotas | 151,55 m² | 151,5 m² | −0,03 % | sutampa | (10,4 + 1,0)(8,4 + 1,0) / cos 45° |
| Gegnių tūris | 2,13 m³ | 2,13 m³ | 0,14 % | sutampa | 32 gegnės × 6.647 m × 0,05 × 0,2 |
| Vėjalentės | 26,59 m | 26,6 m | 0,05 % | sutampa | 4 × 4,7 / cos 45° |
| Stoglangiai 78×140 | 2 vnt | 2 vnt | 0 % | sutampa | 2 vnt. |
| Pastogės fasadas su frontonais | 71,74 m² | 71,7 m² | −0,06 % | sutampa | 22 + 52,8 − 3,06 |
| 1 a. fasadas | 101,04 m² | 101 m² | −0,04 % | sutampa | 36 × 3,1 − 10,56 |
| Cokolis | 18 m² | 18 m² | 0 % | sutampa | 36 × 0,5 |
| Pastogės grindų pagrindas (ir žemose dalyse) | 67,09 m² | 67,1 m² | 0,02 % | sutampa | Σ grynųjų plotų (grindys įrengiamos ir žemiau 1,6 m) |
| Miegamasis 1: lubos su nuožulnomis | 32,45 m² | 32,8 m² | 1,07 % | žinomas radinys TK-253 | 3,74 × (2 × 1,30 × √2 + 5,0) – nuožulnos nuo vidinio sienos paviršiaus |
| Koridorius: lubos (anga – grindyse) | 16,31 m² | 12,3 m² | −24,6 % | žinomas radinys TK-254 | 1,88 × 8,677 |
| Svetainė: lubos be laiptų angos | 40,02 m² | 43,6 m² | 8,93 % | žinomas radinys TK-254 | 43,62 − 3,6 |
| Miegamasis 1: sienų dažymas iki nuožulnių lubų | 40,48 m² | 40,4 m² | −0,19 % | sutampa | 2 × 2 × ∫₀³⁸⁰ min(250, 120 + s) ds + 2 × 3,74 × 1,2 − angos 3,12 |
| Vonia 2: sienų plytelės iki lubų | 28,63 m² | 29,5 m² | 3,05 % | žinomas radinys TK-255 | 2 × ∫₀³⁷⁴ min(250, 120 + s) ds + 3,74 × 1,2 + 3,74 × 2,5 − angos 2,22 |
| Svetainė: sienų dažymas | 65,28 m² | 69 m² | 5,69 % | žinomas radinys TK-255 | vidinis perimetras 26,68 × 2,8 − angos 9,42 |
| Svetainė: grindjuostės | 24,98 m | 28 m | 12,09 % | žinomas radinys TK-255 | vidinis perimetras 26,68 − durų plotis 1,7 |
| Langų plotas (montavimas) | 11,52 m² | 11,52 m² | 0 % | sutampa | 1 a. 8,46 + frontonai 3,06 |
| Vidinės palangės | 8,7 m | 8,7 m | 0 % | sutampa | Σ langų pločių |
| Vidaus durys | 6 vnt | 6 vnt | 0 % | sutampa | 3 + 3 |
| Sąmata: langai ir lauko durys | 3 891,68 € | 3 891,68 € | 0 % | sutampa | 580 + rankena 40 + 11,52 × (230 + 54) |
| Sąmata: stogas | 25 450,2 € | 25 446,06 € | −0,02 % | sutampa | Σ kiekis × kaina (STO-01 × 0,75, SIL-04 ×2, STD, STK, stoglangiai) |
| Sąmata: sienos ir perdangos | 19 173,1 € | 18 903,3 € | −1,41 % | žinomas radinys TK-251, TK-252, T48 | SIE-01 (1 a. + pastogė su frontonais) × 55 + pertvaros × 40 + perdanga 76,4 × 75 + sąramos × 54 |
| Sienos U (25 cm EPS) | 0,1 W/(m²K) | 0,1 W/(m²K) | 0 % | sutampa | 1 / (1/0,125 − 0,20/0,031 + 0,25/0,031) |
| Stogo U (40 cm) | 0,09 W/(m²K) | 0,09 W/(m²K) | 0 % | sutampa | 1 / (1/0,12 − 0,30/0,037 + 0,40/0,037) |
| Gaublys: sienos | 160,28 m² | 160,28 m² | −0 % | sutampa | 1 a. 101,04 + pastogė (22 + frontonai iki 2,8 m − 3,06) |
| Gaublys: pastogės stogas (nuožulnos + sąvaros) | 90,24 m² | 110,95 m² | 22,95 % | žinomas radinys TK-256 | 10 × (2 × 1,5 × √2 + 5,0) − stoglangiai 2,18 |
| Gaublys: langai ir stoglangiai | 13,7 m² | 13,7 m² | 0 % | sutampa | 11,52 + 2,18 |
| Henv = Σ U·A + Ψ | 49,09 W/K | 50,97 W/K | 3,82 % | žinomas radinys TK-256 | sienos, stogas, grindys × 0,6, langai 0,75, stoglangiai 1,1, durys 1,0, pamatai 36 × 0,10, angos × 0,05 |
| Šildomas plotas Ap (be < 1,6 m) | 130,75 m² | 138,24 m² | 5,73 % | žinomas radinys TK-257 | naudingasis plotas (STR 2.01.02 – šildomų patalpų naudingasis plotas) |
| Šildomas tūris (pastogėje – po nuožulnomis) | 360,12 m³ | 366,94 m³ | 1,89 % | žinomas radinys TK-257 | 1 a. 71,15 × 2,8 + pastogė ∫ lubų aukščio × ilgio |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |

## 5. Vieno aukšto namas su L virtuve, sala ir spintomis (`l-virtuve`)

- Virtuvės modulių kainos – KAT-VIR eilučių sumos (kat-data.js) + montavimas pagal kitchen.js; stalviršis – VIR-02 150 €/m × tikras ilgis (kampe gylis 62 cm skaičiuojamas kartą).
- 90 cm apatinė spintelė: KAT 90 cm spintelės nėra, todėl laikoma programos paties nurodytas įvertis 80 cm × 1,12 (129 € + 25 € montavimas).
- Virtuvės kaina pagal ARCHITEKTURA-v2 E1 („viena kaina“): virtuvės planuotojo suma = sąmatos eilučių su tais daiktais suma = rankinė suma.
- Elektros taškai: plane (inžinerijos pasiūlymas + vartotojo įdėtos 3 rozetės ir 2 šviestuvai) = sąmatos eilutėse (rozetės ELE-02, montavimas ELE-48).
- Vienintelio aukšto sienos aukštis – aukštas + 25 cm (programos prielaida); frontonų trikampiai (pagrindas 9,4 m, 35°) – fasade ir mūre.
- Energija: stogo gaubtas = perdanga po šaltu stogu × 1,1 (programos įvardyta prielaida), grindys × 0,6 grunto pataisa, Ψ pamatams 0,10, angoms 0,05.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Virtuvės grynasis plotas | 27,21 m² | 27,21 m² | 0 % | sutampa | 5,74 × 4,74 |
| Drabužinės grynasis plotas | 3,53 m² | 3,53 m² | 0 % | sutampa | 1,88 × 1,88 |
| Naudingasis plotas | 96,23 m² | 96,23 m² | 0 % | sutampa | Σ 7 patalpų |
| Gyvenamasis plotas | 55,18 m² | 55,18 m² | 0 % | sutampa | svetainė + 2 miegamieji |
| Pagalbinis plotas | 41,04 m² | 41,04 m² | 0 % | sutampa | virtuvė, drabužinė, vonia, prieškambaris |
| Statybinis plotas | 116,56 m² | 116,56 m² | 0 % | sutampa | 12,4 × 9,4 |
| Išorinės sienos (be frontonų) | 108,78 m² | 108,8 m² | 0,02 % | sutampa | 42 × 2,95 − angos 15,12 |
| Išorinės sienos su frontonais | 139,72 m² | 108,8 m² | −22,13 % | žinomas radinys TK-251 | + 2 × 4,7² × tg 35° |
| Pertvaros | 73,41 m² | 73,4 m² | −0,01 % | sutampa | 31 m × 2,7 − durys 10,29 |
| Sąramos | 13,5 m | 13,5 m | 0 % | sutampa | Σ (plotis + 0,5) |
| Juostiniai pamatai | 42 m | 42 m | 0 % | sutampa | perimetras ašimis |
| Stogo šlaitų plotas | 170,13 m² | 170,1 m² | −0,02 % | sutampa | 13,4 × 10,4 / cos 35° |
| Fasadas su frontonais | 139,72 m² | 139,7 m² | −0,01 % | sutampa | 108,78 + 30,93 |
| Langų plotas | 13,02 m² | 13,02 m² | 0 % | sutampa | Σ 6 langų |
| Vidinės palangės | 9 m | 9 m | 0 % | sutampa | Σ langų pločių |
| Vidaus durys | 6 vnt | 6 vnt | 0 % | sutampa | 6 vnt. |
| Virtuvės grindų plytelės | 27,21 m² | 27,2 m² | −0,03 % | sutampa | = grynasis plotas |
| Virtuvės sienų dažymas | 51,7 m² | 54,5 m² | 5,41 % | žinomas radinys TK-255 | vidinis perimetras 20,96 × 2,7 − angos 4,89 |
| Stalviršių ilgis (L + sala) | 8,72 m | 8,72 m | 0 % | sutampa | (360 + 330 − 62) + 244 cm |
| Virtuvės modulių skaičius | 21 vnt | 21 vnt | 0 % | sutampa | 13 apatinių/aukštų + 5 viršutinės + 4 salos |
| Virtuvės kaina (planuotojas) | 6 792 € | 7 113 € | 4,73 % | žinomas radinys TK-258 | Σ modulių (KAT dalys + montavimas) + stalviršiai 8,72 m × 150 |
| Virtuvės kaina sąmatoje (eilutės su virtuvės daiktais) | 6 792 € | 7 113 € | 4,73 % | žinomas radinys TK-258 | ta pati suma |
| Viena kaina: planuotojas − sąmata | 0 € | 0 € | 0 % | sutampa | 0 |
| Salos 90 cm apatinė spintelė | 154 € | 475 € | 208,44 % | žinomas radinys TK-258 | KAT-VIR-009 115 × 1,12 ≈ 129 + 25 |
| Buitinė technika ir plautuvė (moduliai) | 3 460 € | 3 460 € | 0 % | sutampa | kaitlentė, indaplovė, plautuvė, orkaitė + MW, šaldytuvas, gartraukis |
| Spintos (BAL-03) | 1 588,75 € | 1 588,75 € | 0 % | sutampa | 2 m × 310 + 2,5 m × 310 × 1,25 |
| Baro kėdės | 276 € | 276 € | 0 % | sutampa | 4 × 69 |
| Sąmata: baldai ir įranga | 8 656,75 € | 8 977,75 € | 3,71 % | žinomas radinys TK-258 | virtuvė + kėdės + spintos |
| Rozetės: plane (pasiūlymas + 3 įdėtos) − sąmatoje | 0 vnt | 0 vnt | 0 % | sutampa | 0 |
| Vartotojo rozetės ir šviestuvai plane | 5 vnt | 5 vnt | 0 % | sutampa | 3 rozetės + 2 pakabinami |
| Elektros taškai: plane − sąmatoje (ELE-48) | 0 vnt | 0 vnt | 0 % | sutampa | 0 |
| Pakabinami šviestuvai (ELE-04 × 1,6) | 288 € | 288 € | 0 % | sutampa | 2 × 90 × 1,6 |
| Sąmata: langai ir lauko durys | 4 317,68 € | 4 317,68 € | 0 % | sutampa | 580 + 40 + 13,02 × 284 |
| Sąmata: sienos ir perdangos | 11 349,73 € | 9 649 € | −14,98 % | žinomas radinys TK-251 | (108,78 + 30,93) × 55 + 73,41 × 40 + 13,5 × 54 |
| Gaublys: sienos | 110,88 m² | 110,88 m² | 0 % | sutampa | 42 × 3,0 − 15,12 |
| Gaublys: perdanga po šaltu stogu | 118,8 m² | 118,8 m² | 0 % | sutampa | 108 × 1,1 |
| Henv = Σ U·A + Ψ | 47,24 W/K | 47,24 W/K | 0 % | sutampa | sienos 0,104, stogas 0,0906, grindys 0,105 × 0,6, langai 0,75, durys 1,0, Ψ |
| Šildomas plotas | 96,23 m² | 96,23 m² | 0 % | sutampa | = naudingasis |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |

## 6. Namas sklype: tvora, dangos, baseinas, šlaitas (`sklypas`)

- Tvoros stulpai: kiekvienai tiesiai atkarpai tarp kampų ir vartų kraštų – ⌈ilgis / 2,5 m⌉ tarpų, bendri galai skaičiuojami kartą.
- Dangų pagrindų storiai (automobilių 8 + 5 + 30 cm, pėsčiųjų 6 + 5 + 20 cm), terasos sijų žingsnis 40 cm ir atramos 40 × 60 cm, baseino iškasa gylis + 0,3 m – programos prielaidos (core/site.js), naudotos tos pačios.
- Veja = sklypo plotas − užstatymo plotas (išorinis sienų kontūras 10,4 × 8,4) − kietosios dangos ir baseinas.
- Žemės darbai – programos reljefo modelio prielaidos (aikštelė 1,2 m, lygis −15 cm, šlaitelis 60 + 1,6·dz, atraminė sienelė kai dz > 30 cm), bet integruota analitiškai. Po namu su juostiniais pamatais žemė virš −45 cm (grindų pagrindo) nukasama – programa tai skaičiuoja tik plokštei.
- Pamatų gilinimo nereikia: visur aplink namą aikštelė −15 cm, padas −150 ≤ −15 − 120.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Naudingasis plotas | 71,21 m² | 71,21 m² | −0 % | sutampa | 5,74×7,6 + 3,74×4,24 + 1,88×3,24 + 1,74×3,24 |
| Užstatymo plotas | 87,36 m² | 87,36 m² | 0 % | sutampa | 10,4 × 8,4 |
| Sklypo plotas | 750 m² | 750 m² | 0 % | sutampa | 25 × 30 |
| Terasa (atskirai) | 21 m² | 21 m² | 0 % | sutampa | 6 × 3,5 |
| Išorinės sienos (be frontonų) | 95,07 m² | 95,1 m² | 0,03 % | sutampa | 36 × 3,05 − 14,73 |
| Langų plotas | 12,63 m² | 12,63 m² | 0 % | sutampa | HST 5,52 + 3 × 2,25 + 0,36 |
| Tvora be vartų | 105 m | 105 m | 0 % | sutampa | 110 − 4 − 1 |
| Tvoros stulpai | 46 vnt | 46 vnt | 0 % | sutampa | (6+12+10+12+2) + 1 + 2 + 1 |
| Vartai | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Varteliai | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Trinkelių dangos (įvažiavimas + aikštelė) | 53 m² | 53 m² | 0 % | sutampa | 28 + 25 |
| Dangų ir baseino iškasa | 77,39 m³ | 77,39 m³ | 0 % | sutampa | 28 × 0,43 + 25 × 0,31 + 32 × 1,8 |
| Skaldos pagrindas | 13,4 m³ | 13,4 m³ | 0 % | sutampa | 28 × 0,3 + 25 × 0,2 |
| Smėlio sluoksnis | 2,65 m³ | 2,65 m³ | −0 % | sutampa | 53 × 0,05 |
| Bortai | 43 m | 43 m | 0 % | sutampa | 23 + 20 |
| Medinė terasa | 21 m² | 21 m² | 0 % | sutampa | 6 × 3,5 |
| Terasos sijos | 52,5 m | 52,5 m | 0 % | sutampa | 21 / 0,4 |
| Terasos atramos | 88 vnt | 88 vnt | 0 % | sutampa | ⌈21 / 0,24⌉ |
| Baseinas | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Baseino vonia (dugnas + sienos) | 68 m² | 68 m² | 0 % | sutampa | 32 + 24 × 1,5 |
| Baseino kraštas | 24 m | 24 m | 0 % | sutampa | 2 × (8 + 4) |
| Likusio sklypo veja | 556,64 m² | 564 m² | 1,32 % | žinomas radinys TK-260 | 750 − 87,36 − 106 |
| Medžio sodinimo duobė | 0,38 m³ | 0,38 m³ | −1,04 % | sutampa | 0,8 × 0,8 × 0,6 (programa apvalina iki 0,01 m³) |
| Mulčias aplink medį | 1,13 m² | 1,13 m² | −0,09 % | sutampa | π × 0,6² |
| Sąmata: aplinka | 36 193,89 € | 36 219,65 € | 0,07 % | sutampa | 105 × 50 + 3000 + 470 + 21 × 95 + 53 × 65 + 80 + mulčias + veja × 3,5 + 20 000 |
| Iškasa šlaite (aikštelė be namo pėdsako) | 14,74 m³ | 17,93 m³ | 21,63 % | žinomas radinys TK-261 | 1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai 2 × 0,345 |
| Iškasa sąmatoje (PAM-04, paruošiamieji) | 64,53 m³ | 17,9 m³ | −72,26 % | žinomas radinys TK-261, TK-262 | aikštelė 14,74 + po namu iki −45 cm 49,80 |
| Užpylimas | 0 m³ | 0 m³ | 0 % | sutampa | aikštelė tik žeminama |
| Atraminių sienelių ilgis | 22,6 m | 23,2 m | 2,65 % | žinomas radinys TK-263 | 12,8 + 2 × 4,9 (kol dz > 30 cm) |
| Atraminių sienelių plotas (su 0,3 m pagrindu) | 18,76 m² | 19,1 m² | 1,79 % | žinomas radinys TK-263 | 12,8 × 0,894 + 2 × ∫₋₁₄₀³⁵⁰ (dz + 30) dy |
| Didžiausias sienelės aukštis | 0,59 m | 0,59 m | 0 % | sutampa | dz(−140) = 59,4 cm |
| Pamatų gilinimas iki įšalo | 0 € | 0 € | 0 % | sutampa | nereikia |
| Henv = Σ U·A + Ψ | 40,34 W/K | 40,34 W/K | −0 % | sutampa | sienos, stogas (80 × 1,1), grindys × 0,6, langai 0,75 / HST 0,80, durys 1,0, Ψ |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |
