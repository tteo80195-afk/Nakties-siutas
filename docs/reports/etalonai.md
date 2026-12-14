# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas

Sugeneruota 2026-12-14 11:15 UTC (`node tests/etalonai.js`). Riba – 1 % (jei nenurodyta kitaip).

**Suvestinė:** 39 sutampa, 15 žinomų radinių (laukia taisymo), 0 naujų nukrypimų.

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
| Juostiniai pamatai (PAM-01) | 18 m | 18 m | 0 % | sutampa | tik dalis be rūsio: 5 + 8 + 5 |
| Rūsio iškasa (PAM-04) | 198,91 m³ | 179,2 m³ | −9,91 % | žinomas radinys TK-111 | 7,4 × 8,4 × 3,2 |
| Rūsio sienos (PAM-05) | 83,5 m² | 84 m² | 0,6 % | sutampa | 30 × 2,80 − langas 0,5 |
| Rūsio hidroizoliacija (PAM-06) | 87,98 m² | 84 m² | −4,52 % | žinomas radinys TK-102 | išorinis perimetras 31,6 × 2,80 − 0,5 |
| Rūsio grindų plokštė (PAM-07) | 56 m² | 56 m² | 0 % | sutampa | 7 × 8 (ašimis) |
| Rūsio vidinės sienos (SIE-06) | 39,81 m² | 42,5 m² | 6,76 % | žinomas radinys TK-101 | (7,6 + 2,74 + 7,6) × 2,5 − 3 × 1,68 |
| Perdanga virš rūsio (PER-01) | 52,4 m² | 52,4 m² | 0 % | sutampa | 56 − laiptų anga 3,6 |
| Išorinės sienos (SIE-01) | 134,95 m² | 135 m² | 0,03 % | sutampa | 40 × 3,05 − 16,65 + frontonai 2 × ½ × 8,4 × 4,2 × tg 40° (TK-251: frontonai – mūras; ankstesnis rankinis be jų, nors fasade jie įskaičiuoti) |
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
| Etapas: pamatai ir rūsys, € | 35 993,06 € | 35 453,5 € | −1,5 % | žinomas radinys TK-110 | PAM-01 (+gilinimas) + PAM-04…07 + SIE-06 + PER-01 |
| Etapas: sienos, € | 10 925,16 € | 18 289 € | 67,4 % | žinomas radinys TK-101 | SIE-01 + SIE-05 + SIE-07 |
| Etapas: stogas be STK, € | 23 442,65 € | 23 617,94 € | 0,75 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 |
| Etapas: langai ir lauko durys, € | 3 936,95 € | 3 936,95 € | 0 % | sutampa | LAN-01 + LAN-06 + DUR-01 |
| Etapas: vidaus apdaila be elektros ir turėklų, € | 31 109,17 € | 29 887,15 € | −3,93 % | žinomas radinys TK-103 | grindys, sienos, lubos, plytelės, durys, palangės, laiptai |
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
