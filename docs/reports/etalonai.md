# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas

Sugeneruota 2026-12-14 11:02 UTC (`node tests/etalonai.js`). Riba – 1 % (jei nenurodyta kitaip).

**Suvestinė:** 111 sutampa, 58 žinomų radinių (laukia taisymo), 0 naujų nukrypimų.

## L formos vienaukštis su įstriža siena (`l-istriza`)

- Kontūras pagal ašis – L raidė 12 × 10 m su nukirstu 3 × 3 m kampu (įstriža siena 45°, 4,24 m). Sienos 40 cm, pertvaros 12 cm, aukštas 2,80 m. Stogas – keturšlaitis 30°, karnizas 50 cm; juostiniai pamatai.
- Grynasis kontūras sudarytas rankomis: kiekviena kraštinės atkarpa pastumta per pusę TOS atkarpos sienos storio. Svetainės pietinė kraštinė yra dalinai pertvara (12 cm), dalinai išorinė siena (40 cm) – todėl grynajame kontūre yra laiptelis ties x = 680 (T65 – programa visai kraštinei taiko vieną storį pagal vidurio tašką).
- Pertvarų ir apdailos plotai – pagal laisvą sienos ilgį / grynąjį perimetrą (tarp sienų paviršių). Išorinės sienos mūras – ašių metodu (kampai vieną kartą), fasadas ir cokolis – išorinio paviršiaus perimetru.
- Programos deklaruotos prielaidos, naudotos ta pačia konstanta: PAR-04 = plotas iki ašių × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos = angos plotis + 0,5 m; tinkuojama 0,5 dažomų sienų (T71); stogo konstrukcijos eilutėje – 75 % STO kainos (CED-11); šiltinimo storiai – mažiausi, kuriems U ≤ U(A++).
- Energijoje atitvarų plotai – programos konvencija (sienų ašys × (aukštas + perdanga), grindys ir šalto stogo perdanga × 1,1 – ašių plotas). C1, C2, Kers – STR 2.01.02:2016 2 priedo mėnesinis balansas, perrašytas nepriklausomai; vidinių išsiskyrimų ir sistemų prielaidos – kaip programos (žr. _ranka-b.js).
- Netikrinama: stogo kraigų, briaunų ir slėnių ilgiai (keturšlaičio L formos su įstriža siena tiesioji skeleto geometrija), gegnės ir lotos (STK), inžinerija (mep) ir aplinka.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Plotas iki sienų ašių | 90,5 m² | 90,5 m² | 0 % | sutampa | 12×5 + 7×5 − 3×3/2 |
| Statybinis plotas (išorinis kontūras) | 99,1 m² | 99,11 m² | 0,01 % | sutampa | A + P·0,2 + 0,2²·Σtg(θ/2); Σtg = 4 − 1 + 2·tg 22,5° = 3,828 |
| Naudingasis plotas | 79,66 m² | 79,28 m² | −0,48 % | sutampa | Σ grynųjų kontūrų plotų |
| Bendrasis plotas | 79,66 m² | 79,28 m² | −0,48 % | sutampa | = naudingasis (garažo nėra) |
| Gyvenamasis plotas | 43,95 m² | 43,57 m² | −0,87 % | sutampa | svetainė + miegamasis |
| Pagalbinis plotas | 35,71 m² | 35,71 m² | 0 % | sutampa | virtuvė + koridorius + vonia |
| Virtuvė – grynasis plotas | 17,73 m² | 17,73 m² | 0 % | sutampa | 3,74 × 4,74 |
| Svetainė (su įstriža siena) – grynasis plotas | 31,83 m² | 31,45 m² | −1,21 % | žinomas radinys T65 | 7,74 × 4,60 − 2,883²/2 + laiptelis 2,74 × 0,14; jei visa pietinė kraštinė išorinė – 31.449 |
| Koridorius – grynasis plotas | 9,11 m² | 9,11 m² | 0 % | sutampa | 6,60 × 1,38 |
| Miegamasis – grynasis plotas | 12,12 m² | 12,12 m² | 0 % | sutampa | 3,74 × 3,24 |
| Vonia – grynasis plotas | 8,88 m² | 8,88 m² | 0 % | sutampa | 2,74 × 3,24 |
| Išorinės sienos (SIE-01) | 117,35 m² | 117,4 m² | 0,04 % | sutampa | ašių perimetras 42,243 × (2,80 + 0,25) − angos 11,49 |
| Pertvaros (SIE-05) | 52,58 m² | 56,3 m² | 7,07 % | žinomas radinys TK-101 | laisvas ilgis 21,18 m × 2,80 − durys 4 × 1,68 |
| Sąramos (SIE-07) | 11,4 m | 11,4 m | 0 % | sutampa | Σ (plotis + 0,5) per 7 išorines angas |
| Juostiniai pamatai (PAM-01, pagrindinė eilutė) | 42,24 m | 42,2 m | −0,1 % | sutampa | išorinių sienų ašių perimetras (vidinių laikančių nėra) |
| Pamatų gilinimas iki įšalo – daugiklis | 0,15  | 0,15  | 0,1 % | sutampa | (−150 − ⌊(−45 − 120)/10⌋·10) / 130 = 20/130 |
| Juostinių pamatų betonas (pamatų modelis) | 29,15 m³ | 34,22 m³ | 17,39 % | žinomas radinys TK-107 | 42,243 × (0,40 × 1,20 + 0,70 × 0,30) |
| Betonas C25/30 medžiagų žiniaraštyje | 29,15 m³ | 17,53 m³ | −39,85 % | žinomas radinys TK-106 | tas pats pamatų tūris kaip pamatų modelyje (0,69 m³/m) |
| Augalinio grunto nukasimas (PAR-04) | 145 m² | 145 m² | 0 % | sutampa | round(90,5 × 1,6) – programos prielaida |
| Stogo šlaitų plotas (STO-02) | 140,81 m² | 146,2 m² | 3,83 % | žinomas radinys TK-105 | (A + P·0,7 + 0,7²·3,828) / cos 30° |
| Stogo danga (STD-01) | 140,81 m² | 146,2 m² | 3,83 % | žinomas radinys TK-105 | = šlaitų plotas |
| Latakai (STD-09) | 47,6 m | 47,2 m | −0,85 % | sutampa | karnizo linija: P + 2·0,7·3,828 |
| Fasado tinkas (FAS-01) | 122,02 m² | 117,4 m² | −3,79 % | žinomas radinys TK-102 | išorinis perimetras 43,774 × 3,05 − angos 11,49 |
| Cokolis (FAS-06) | 21,89 m² | 21,1 m² | −3,6 % | žinomas radinys TK-102 | išorinis perimetras × 0,5 |
| PVC langai (LAN-01) | 9,39 m² | 9,39 m² | 0 % | sutampa | Σ 6 langų plotų |
| Langų montavimas (LAN-06) | 9,39 m² | 9,39 m² | 0 % | sutampa | = langų plotas |
| Vidaus palangės (LAN-07) | 6,9 m | 6,9 m | 0 % | sutampa | Σ langų pločių |
| Lauko durys (DUR-02) | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Vidaus durys (DUR-04) | 4 vnt | 4 vnt | 0 % | sutampa | 4 |
| Grindų pagrindas (GRI-01) | 79,66 m² | 79,2 m² | −0,58 % | sutampa | Σ grynųjų plotų |
| Ąžuolo grindys (GRI-05) | 53,06 m² | 52,6 m² | −0,86 % | sutampa | svetainė + koridorius + miegamasis |
| Plytelių grindys (GRI-07) | 26,61 m² | 26,6 m² | −0,02 % | sutampa | virtuvė + vonia |
| GK lubos (LUB-01) | 79,66 m² | 79,2 m² | −0,58 % | sutampa | = grindų plotas |
| Sienų dažymas (SAP-02) | 173,71 m² | 185,2 m² | 6,61 % | žinomas radinys TK-103 | Σ (grynasis perimetras × 2,80 − angos), be vonios |
| Sienų tinkavimas (SAP-01) | 86,86 m² | 92,5 m² | 6,5 % | žinomas radinys TK-103 | 0,5 × dažomų sienų plotas |
| Sienų plytelės (SAP-04) | 31,27 m² | 34,2 m² | 9,38 % | žinomas radinys TK-103 | vonia: 11,96 × 2,80 − 2,22 |
| Hidroizoliacija (VON-06) | 12,47 m² | 12,8 m² | 2,68 % | žinomas radinys TK-103 | 8,878 + 11,96 × 0,3 |
| Grindjuostės (GRI-09) | 47,39 m | 56,2 m | 18,59 % | žinomas radinys TK-103 | grynieji perimetrai − durų pločiai (svetainė, koridorius, miegamasis) |
| Grindų šiltinimas 15 → 25 cm (SIL-05) | 79,66 m² | 79,3 m² | −0,46 % | sutampa | pirmo aukšto grindų plotas (× 2 sluoksniai po 5 cm) |
| Etapas: paruošiamieji, € | 7 292,5 € | 7 292,5 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai, € | 8 188,57 € | 8 181,4 € | −0,09 % | sutampa | PAM-01 × 168 €/m × (1 + 20/130) |
| Etapas: sienos ir perdangos, € | 9 173,21 € | 9 324,6 € | 1,65 % | žinomas radinys TK-101 | SIE-01 + SIE-05 + SIE-07 |
| Etapas: stogas be STK, kraigų ir slėnių, € | 21 172,49 € | 21 938,32 € | 3,62 % | žinomas radinys TK-105 | STO-02 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 |
| Etapas: langai ir lauko durys, € | 2 824,21 € | 2 824,21 € | 0 % | sutampa | LAN-01 + LAN-06 + DUR-02 |
| Etapas: fasadas, € | 9 460,33 € | 9 114,62 € | −3,65 % | žinomas radinys TK-102 | FAS-01 + SIL-01 + FAS-06 + LAN-08 |
| Etapas: vidaus apdaila be elektros, € | 19 056,53 € | 19 582,95 € | 2,76 % | žinomas radinys TK-103 | grindys, sienos, lubos, plytelės, durys, palangės, SIL-05 |
| Šildomas plotas Ah | 79,66 m² | 79,28 m² | −0,48 % | sutampa | Σ grynųjų plotų |
| Sienų U·A | 12,43 W/K | 12,43 W/K | 0 % | sutampa | (42,243 × 3,10 − 11,49) × 0,1040 |
| Stogo (perdangos) U·A | 9,02 W/K | 8,57 W/K | −4,97 % | žinomas radinys TK-104 | 90,5 × 1,1 × 0,0906 |
| Grindų ant grunto U·A | 5,7 W/K | 5,7 W/K | 0 % | sutampa | 90,5 × 0,105 × 0,6 |
| Langų U·A | 8,45 W/K | 8,45 W/K | 0 % | sutampa | 9,39 × 0,9 |
| Lauko durų U·A | 2,1 W/K | 2,1 W/K | 0 % | sutampa | 2,1 × 1,0 |
| Pamatų mazgo Ψ·l | 4,22 W/K | 4,22 W/K | 0 % | sutampa | 42,243 × 0,10 |
| Henv (atitvarų šilumos perdavimas) | 43,71 W/K | 43,27 W/K | −1,03 % | žinomas radinys TK-104 | Σ U·A + Ψ·l + angų perimetras 35,8 × 0,05 |
| Henv(A++) norminis | 45,66 W/K | 45,16 W/K | −1,08 % | žinomas radinys TK-104 | tie patys plotai su U(A++), Ψ(A++) |
| Bendras šilumos perdavimo koef. H | 54,41 W/K | 53,83 W/K | −1,06 % | žinomas radinys TK-104 | Htr (+0,02·Aenv) + Hve |
| C1 (energinio naudingumo rodiklis) | 0,1  | 0,1  | −0,57 % | sutampa | mėnesinis balansas: QPRn / QN.PRn |
| C2 (karštas vanduo) | 0,15  | 0,15  | −0,8 % | sutampa | mėnesinis PV paskirstymas |
| Kers (atsinaujinanti / neatsinaujinanti) | 2,59  | 2,61  | 0,57 % | sutampa | aplinkos šiluma + PV / tinklo elektra |

## Dviaukštis su pasislinkusiu antru aukštu (`du-aukstai-poslinkis`)

- 1 a. 10 × 7 m, 2 a. 8 × 7 m pasislinkęs 4 m į rytus: virš 1 a. 4 × 7 m dalies – plokščias stogas, 2 a. 2 × 7 m konsolė. Sienos 40 cm, pertvaros 12 cm, laikanti vidinė siena 25 cm (15 + 220 + 15 mm, wallProps), aukščiai 2,80 m, perdanga 30 cm g/b. Stogas – dvišlaitis 35°, karnizas 50 cm.
- Laiptai 100 × 360 cm 1 a. prieškambaryje; jų anga 3,6 m² 2 a. koridoriaus perdangoje: atimama iš koridoriaus grindų ploto ir iš perdangos (T48).
- Grynieji plotai – tarp sienų paviršių: prie laikančios sienos atimama pusė JOS storio (12,5 cm), ne pertvaros (6 cm).
- Pertvaros ir laikanti siena – laisvu ilgiu tarp sienų paviršių; išorinis mūras – ašių metodu; fasadas, cokolis ir plokščias stogas – išorinio paviršiaus matmenimis. Laikančios sienos pamatas – laisvu ilgiu 6,60 m (ašimis 7,0 m; skirtumas < 1 %).
- Programos deklaruotos prielaidos: PAR-04 × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos plotis + 0,5 m (ir laikančios sienos angai – T47); tinkuojama 0,5 dažomų sienų; STO × 0,75 (CED-11); konsolės grindų U 0,15; perdangos plotas – iki sienų ašių.
- Netikrinama: gegnės ir lotos (STK), laiptų turėklai (LAI-04), inžinerija ir aplinka; konsolės apačios (sofito) apdaila programoje nenumatyta – nekiekinama ir čia.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Plotas iki sienų ašių | 126 m² | 126 m² | 0 % | sutampa | 70 + 56 |
| Statybinis plotas | 139,12 m² | 139,12 m² | 0 % | sutampa | (70 + 34·0,2 + 0,16) + (56 + 30·0,2 + 0,16) |
| Naudingasis plotas | 105,41 m² | 106,26 m² | 0,81 % | sutampa | Σ grynųjų plotų − laiptų anga 3,6 |
| 1 aukšto naudingasis plotas | 61,27 m² | 62,12 m² | 1,39 % | žinomas radinys TK-108 | 37,455 + 11,907 + 11,907 |
| 2 aukšto naudingasis plotas | 44,14 m² | 44,14 m² | 0 % | sutampa | 2 × 12,118 + (10,488 − 3,6) + 4,768 + 8,248 |
| Gyvenamasis plotas | 69,94 m² | 70,37 m² | 0,61 % | sutampa | svetainė + 2 miegamieji + kabinetas |
| Pagalbinis plotas | 35,47 m² | 35,89 m² | 1,19 % | žinomas radinys TK-108 | virtuvė + prieškambaris + koridorius + vonia |
| Svetainė (prie laikančios sienos) | 37,46 m² | 37,88 m² | 1,15 % | žinomas radinys TK-108 | 5,675 × 6,60 (jei siena 12 cm – 37.884) |
| Virtuvė (prie laikančios sienos) | 11,91 m² | 12,12 m² | 1,77 % | žinomas radinys TK-108 | 3,675 × 3,24 |
| Prieškambaris (prie laikančios sienos) | 11,91 m² | 12,12 m² | 1,77 % | žinomas radinys TK-108 | 3,675 × 3,24 |
| 2 a. koridorius be laiptų angos | 6,89 m² | 6,89 m² | 0 % | sutampa | 7,60 × 1,38 − 1,0 × 3,6 |
| 2 a. kabinetas (konsolėje) | 8,25 m² | 8,25 m² | 0 % | sutampa | 4,74 × 1,74 |
| Išorinės sienos (SIE-01), abu aukštai | 168,64 m² | 168,7 m² | 0,04 % | sutampa | 34 × 3,10 − 17,55 + 30 × 3,05 − 10,71 |
| Laikanti vidinė siena (SIE-06) | 16,59 m² | 17,7 m² | 6,69 % | žinomas radinys TK-101 | 6,60 × 2,80 − 1,89 |
| Pertvaros (SIE-05), abu aukštai | 58,39 m² | 63 m² | 7,89 % | žinomas radinys TK-101 | 3,675 × 2,8 − 1,68 + 20,18 × 2,8 − 4 × 1,68 |
| Sąramos (SIE-07) | 24,6 m | 23,2 m | −5,69 % | žinomas radinys T47 | Σ (plotis + 0,5) per 12 išorinių angų + laikančios sienos durys 0,9 + 0,5 |
| G/b perdanga po 2 a. (PER-01) | 52,4 m² | 56 m² | 6,87 % | žinomas radinys T48 | 56 − laiptų anga 3,6 |
| Juostiniai pamatai (PAM-01, pagrindinė eilutė) | 40,6 m | 41 m | 0,99 % | sutampa | 34 + laikanti siena 6,60 |
| Augalinio grunto nukasimas (PAR-04) | 112 m² | 112 m² | 0 % | sutampa | round(70 × 1,6) |
| Pagrindinio stogo šlaitai (STO-01) | 96,39 m² | 96,4 m² | 0,01 % | sutampa | 9,4 × 8,4 / cos 35° |
| Latakai (STD-09) | 18,8 m | 18,8 m | 0 % | sutampa | 2 × 9,4 |
| Kraigas (STD-21) | 9,4 m | 9,4 m | 0 % | sutampa | 9,4 |
| Vėjalentės (STD-22) | 20,51 m | 20,5 m | −0,04 % | sutampa | 4 × 4,2 / cos 35° |
| Plokščias stogas virš 1 a. (STO-04) | 29,6 m² | 28 m² | −5,41 % | žinomas radinys TK-109 | išorės matmenimis 4,0 × 7,4 (ašimis 4 × 7 = 28) |
| Plokščio stogo PVC membrana (STD-06) | 29,6 m² | 28 m² | −5,41 % | žinomas radinys TK-109 | = plokščio stogo plotas |
| Fasado tinkas (FAS-01) | 197,65 m² | 187,9 m² | −4,93 % | žinomas radinys TK-102 | 35,6 × 3,10 − 17,55 + 31,6 × 3,05 − 10,71 + frontonai 2 × 7,4 × 3,7 × tg35° / 2 |
| Frontonai (fasado dalis virš 2 a. sienų) | 19,17 m² | 19,17 m² | −0 % | sutampa | 2 × ½ × 7,4 × 3,7 × tg 35° |
| Cokolis (FAS-06) | 17,8 m² | 17 m² | −4,49 % | žinomas radinys TK-102 | 1 a. išorinis perimetras 35,6 × 0,5 |
| PVC langai (LAN-01) | 17,37 m² | 17,37 m² | 0 % | sutampa | Σ langų be HST |
| HST terasos durys-langas (LAN-05) | 6,9 m² | 6,9 m² | 0 % | sutampa | 3,0 × 2,3 |
| Vidaus palangės (LAN-07) | 12,3 m | 12,3 m | 0 % | sutampa | Σ langų su palange pločių |
| Vidaus durys (DUR-04) | 6 vnt | 6 vnt | 0 % | sutampa | 2 + 4 |
| Mediniai laiptai (LAI-01) | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Grindų pagrindas (GRI-01) | 105,41 m² | 106,2 m² | 0,75 % | sutampa | Σ grynųjų plotų |
| GK lubos (LUB-01) | 105,41 m² | 106,2 m² | 0,75 % | sutampa | Σ grindų plotų (anga – 1 a. lubose, ne 2 a.) |
| Sienų dažymas (SAP-02) | 264,32 m² | 286,6 m² | 8,43 % | žinomas radinys TK-103 | Σ (grynasis perimetras × 2,80 − angos), be vonios |
| Sienų plytelės (SAP-04) | 22,87 m² | 25,8 m² | 12,82 % | žinomas radinys TK-103 | vonia 8,96 × 2,80 − 2,22 |
| Grindjuostės (GRI-09) | 75,99 m | 89 m | 17,12 % | žinomas radinys TK-103 | grynieji perimetrai − durų pločiai |
| Grindų šiltinimas (SIL-05) | 61,27 m² | 62,1 m² | 1,36 % | žinomas radinys TK-108 | 1 a. grindų plotas |
| Etapas: paruošiamieji, € | 7 210 € | 7 210 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai, € | 7 699,57 € | 7 767,65 € | 0,88 % | sutampa | PAM-01 (40,6 m) + gilinimas 34 m × 20/130 |
| Etapas: sienos ir perdangos, € | 17 433,42 € | 17 853,1 € | 2,41 % | žinomas radinys TK-101 | SIE-01 + SIE-05 + SIE-06 + SIE-07 + PER-01 |
| Etapas: stogas be STK, € | 17 330,68 € | 17 149,14 € | −1,05 % | žinomas radinys TK-109 | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 + STO-04 + STD-06 |
| Etapas: langai ir lauko durys, € | 10 394,03 € | 10 394,03 € | −0 % | sutampa | LAN-01 + LAN-05 + LAN-06 + DUR-02 + DUR-02 × 1,15 |
| Etapas: vidaus apdaila be elektros ir turėklų, € | 28 003,84 € | 29 069,35 € | 3,8 % | žinomas radinys TK-103 | grindys, sienos, lubos, plytelės, durys, palangės, laiptai, SIL-05 |
| Šildomas plotas Ah | 105,41 m² | 106,26 m² | 0,81 % | sutampa | Σ grynųjų plotų |
| Sienų U·A | 17,7 W/K | 17,7 W/K | 0 % | sutampa | (34 + 30) × 3,10 − 28,26 |
| Stogų U·A (plokščias + šaltas) | 8,12 W/K | 8,12 W/K | 0 % | sutampa | (28 + 56 × 1,1) × 0,0906 |
| Grindų U·A (gruntas + konsolė) | 6,51 W/K | 6,51 W/K | 0 % | sutampa | 70 × 0,105 × 0,6 + 14 × 0,15 |
| Langų U·A | 22,19 W/K | 22,19 W/K | 0 % | sutampa | 17,37 × 0,9 + 6,9 × 0,95 |
| Lauko durų U·A | 3,99 W/K | 3,99 W/K | 0 % | sutampa | (2,1 + 1,89) × 1,0 |
| Henv | 65,51 W/K | 65,51 W/K | 0 % | sutampa | Σ U·A + Ψ·l + 72 × 0,05 |
| Henv(A++) | 65,6 W/K | 65,6 W/K | 0 % | sutampa | tie patys plotai su U(A++) |
| H (Htr + Hve) | 77,37 W/K | 77,44 W/K | 0,08 % | sutampa | Htr (+0,02·Aenv) + Hve |
| C1 | 0,12  | 0,12  | 0,03 % | sutampa | mėnesinis balansas |
| Kers | 2,06  | 2,06  | −0,12 % | sutampa | aplinkos šiluma + PV / tinklo elektra |

## Vienaukštis su daliniu rūsiu (`rusys`)

- 1 a. 12 × 8 m (ašimis), aukštis 2,80 m; rūsys po vakarine dalimi 7 × 8 m, aukštis 2,50 m, perdanga 30 cm; sienos 40 cm, pertvaros 12 cm. Stogas – dvišlaitis 40°, karnizas 50 cm. G/b laiptai rūsio koridoriuje, jų anga 3,6 m² – 1 a. prieškambario perdangoje.
- Plotai: rūsio patalpos įeina į naudingąjį plotą (šildomos); prieškambario grindų plotas – be laiptų angos.
- Pamatai: po rūsiu 1 a. išorinės sienos remiasi į rūsio sienas (PAM-05), todėl juostiniai pamatai – tik 18 m (š. 5 + r. 8 + p. 5 m) dalyje be rūsio, gilinami iki įšalo kaip vienaukštyje (20 cm). Iškasa – bent rūsio išorinis kontūras 7,4 × 8,4 m × gylis 3,2 m (aukštas + perdanga + 0,4 m – programos prielaida). Hidroizoliacija – išoriniame rūsio sienų paviršiuje.
- Energija: 1 a. dalis be rūsio (40 m²) – grindys ant grunto (U 0,105 × 0,6) su pamatų mazgu Ψ 0,10 per 18 m; rūsio sienos, grindys ir mazgas – programos duomenimis (0,072; 0,048; Ψ 0,08).
- Kitos prielaidos – kaip l-istriza (PAR-04 × 1,6; viršutinio aukšto sienos + 25 cm; sąramos + 0,5 m; tinkavimas 0,5; STO × 0,75; šiltinimo storiai pagal U(A++)).
- Netikrinama: gegnės ir lotos (STK), laiptų turėklai (LAI-04), inžinerija ir aplinka.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Plotas iki sienų ašių (abu lygiai) | 152 m² | 152 m² | 0 % | sutampa | 96 + 56 |
| Statybinis plotas | 166,32 m² | 166,32 m² | 0 % | sutampa | (96 + 40·0,2 + 0,16) + (56 + 30·0,2 + 0,16) |
| Naudingasis plotas | 129,38 m² | 129,38 m² | 0 % | sutampa | Σ grynųjų plotų (rūsys + 1 a.) |
| Rūsio naudingasis plotas | 48,01 m² | 48,01 m² | 0 % | sutampa | 10,248 + 10,248 + 10,488 + 17,024 |
| 1 aukšto naudingasis plotas | 81,37 m² | 81,37 m² | −0 % | sutampa | Σ − laiptų anga 3,6 |
| Gyvenamasis plotas | 72,21 m² | 72,21 m² | 0 % | sutampa | svetainė + 2 miegamieji + sporto kambarys |
| Pagalbinis plotas | 57,17 m² | 57,17 m² | 0 % | sutampa | virtuvė, prieškambaris, vonia, techninė, sandėlis, koridorius |
| Prieškambaris be laiptų angos | 5,31 m² | 5,31 m² | 0 % | sutampa | 1,88 × 4,74 − 3,6 |
| Rūsio koridorius | 10,49 m² | 10,49 m² | 0 % | sutampa | 1,38 × 7,60 |
| Sporto kambarys (rūsys) | 17,02 m² | 17,02 m² | 0 % | sutampa | 2,24 × 7,60 |
| Juostiniai pamatai (PAM-01) | 18 m | 40 m | 122,22 % | žinomas radinys TK-110 | tik dalis be rūsio: 5 + 8 + 5 |
| Rūsio iškasa (PAM-04) | 198,91 m³ | 179,2 m³ | −9,91 % | žinomas radinys TK-111 | 7,4 × 8,4 × 3,2 |
| Rūsio sienos (PAM-05) | 83,5 m² | 84 m² | 0,6 % | sutampa | 30 × 2,80 − langas 0,5 |
| Rūsio hidroizoliacija (PAM-06) | 87,98 m² | 84 m² | −4,52 % | žinomas radinys TK-102 | išorinis perimetras 31,6 × 2,80 − 0,5 |
| Rūsio grindų plokštė (PAM-07) | 56 m² | 56 m² | 0 % | sutampa | 7 × 8 (ašimis) |
| Rūsio vidinės sienos (SIE-06) | 39,81 m² | 42,5 m² | 6,76 % | žinomas radinys TK-101 | (7,6 + 2,74 + 7,6) × 2,5 − 3 × 1,68 |
| Perdanga virš rūsio (PER-01) | 52,4 m² | 56 m² | 6,87 % | žinomas radinys T48 | 56 − laiptų anga 3,6 |
| Išorinės sienos (SIE-01) | 105,35 m² | 105,3 m² | −0,05 % | sutampa | 40 × 3,05 − 16,65 |
| Pertvaros (SIE-05) | 65,97 m² | 70 m² | 6,11 % | žinomas radinys TK-101 | 26,56 × 2,80 − 5 × 1,68 (ašimis 28 m) |
| Sąramos (SIE-07) | 16 m | 16 m | 0 % | sutampa | Σ (plotis + 0,5) per 9 1 a. angas |
| Augalinio grunto nukasimas (PAR-04) | 154 m² | 154 m² | 0 % | sutampa | round(96 × 1,6) |
| Stogo šlaitai (STO-01) | 164,43 m² | 164,4 m² | −0,02 % | sutampa | 13,4 × 9,4 / cos 40° |
| Latakai (STD-09) | 26,8 m | 26,8 m | 0 % | sutampa | 2 × 13,4 |
| Kraigas (STD-21) | 13,4 m | 13,4 m | 0 % | sutampa | 13,4 |
| Vėjalentės (STD-22) | 24,54 m | 24,5 m | −0,17 % | sutampa | 4 × 4,7 / cos 40° |
| Frontonai | 29,6 m² | 29,6 m² | −0 % | sutampa | 8,4 × 4,2 × tg 40° |
| Fasado tinkas (FAS-01) | 139,83 m² | 135 m² | −3,46 % | žinomas radinys TK-102 | 41,6 × 3,05 − 16,65 + frontonai |
| PVC langai (LAN-01), su rūsio langu | 15,05 m² | 15,05 m² | 0 % | sutampa | 14,55 + 0,5 |
| Lauko metalinės durys (DUR-01) | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Vidaus durys (DUR-04) | 8 vnt | 8 vnt | 0 % | sutampa | 3 rūsyje + 5 1 a. |
| G/b laiptai (LAI-02) | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Grindų pagrindas (GRI-01) | 129,38 m² | 129,2 m² | −0,14 % | sutampa | Σ grynųjų plotų |
| Vinilinės grindys (GRI-04) | 17,02 m² | 17 m² | −0,14 % | sutampa | sporto kambarys |
| GK lubos (LUB-01) | 129,38 m² | 129,2 m² | −0,14 % | sutampa | Σ (rūsio koridoriaus lubose – anga, prieškambario grindyse – anga) |
| Sienų dažymas (SAP-02) | 338,51 m² | 363,4 m² | 7,35 % | žinomas radinys TK-103 | Σ (grynasis perimetras × aukštis − angos), be vonios |
| Sienų plytelės (SAP-04) | 29,25 m² | 31,4 m² | 7,34 % | žinomas radinys TK-103 | vonia 11,24 × 2,80 − 2,22 |
| Etapas: paruošiamieji, € | 7 315 € | 7 315 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai ir rūsys, € | 35 993,06 € | 38 953,8 € | 8,23 % | žinomas radinys TK-110 | PAM-01 (+gilinimas) + PAM-04…07 + SIE-06 + PER-01 |
| Etapas: sienos, € | 9 296,97 € | 9 455,5 € | 1,71 % | žinomas radinys TK-101 | SIE-01 + SIE-05 + SIE-07 |
| Etapas: stogas be STK, € | 23 442,65 € | 23 437,94 € | −0,02 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 |
| Etapas: langai ir lauko durys, € | 3 936,95 € | 3 936,95 € | 0 % | sutampa | LAN-01 + LAN-06 + DUR-01 |
| Etapas: vidaus apdaila be elektros ir turėklų, € | 31 109,17 € | 32 056,5 € | 3,05 % | žinomas radinys TK-103 | grindys, sienos, lubos, plytelės, durys, palangės, laiptai |
| Šildomas plotas Ah | 129,38 m² | 129,38 m² | 0 % | sutampa | Σ grynųjų plotų |
| Šildomas tūris V | 347,86 m³ | 347,86 m³ | −0 % | sutampa | rūsys × 2,5 + 1 a. × 2,8 |
| Sienų U·A (rūsys + 1 a.) | 17,18 W/K | 17,18 W/K | 0 % | sutampa | 83,5 × 0,072 + 107,35 × 0,104 |
| Stogo U·A | 9,57 W/K | 9,57 W/K | 0 % | sutampa | 96 × 1,1 × 0,0906 |
| Grindų U·A (rūsys + 1 a. ant grunto) | 5,21 W/K | 8,69 W/K | 66,82 % | žinomas radinys TK-112 | 56 × 0,048 + 40 × 0,105 × 0,6 |
| Pamatų mazgų Ψ·l | 4,2 W/K | 2,4 W/K | −42,86 % | žinomas radinys TK-112 | 30 × 0,08 + 18 × 0,10 |
| Langų U·A | 13,55 W/K | 13,55 W/K | 0 % | sutampa | 15,05 × 0,9 |
| Henv | 54,8 W/K | 56,48 W/K | 3,07 % | žinomas radinys TK-112 | Σ U·A + Ψ·l + 51,6 × 0,05 |
| Henv(A++) | 55,89 W/K | 56,01 W/K | 0,21 % | sutampa | tie patys plotai su U(A++) |
| H (Htr + Hve) | 70,12 W/K | 71,8 W/K | 2,4 % | žinomas radinys TK-112 | Htr (+0,02·Aenv) + Hve |
| C1 | 0,12  | 0,12  | 0,81 % | sutampa | mėnesinis balansas |
| Kers | 2,11  | 2,08  | −1,32 % | žinomas radinys TK-112 | aplinkos šiluma + PV / tinklo elektra |
