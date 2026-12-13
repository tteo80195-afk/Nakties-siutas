# Elektros grandinių kabelių ilgiai ir grupių lentelė (CED-24) – patikra

Data: 2026-12-13. Modulis: `app/js/engineering.js`:
- `cLen` – kabelio ilgis;
- `Eng.board` – relės ir fazės;
- `Eng.pdfPages` – PDF lapai „Elektros planas“, „Elektros skydo schema“ ir „Elektros grupių lentelė“.

## Kaip skaičiuojamas kabelio ilgis

Kiekvienai grandinei:
1. Pradedama skyde (aukštis 150 cm).
2. Einama prie artimiausio grandinės taško, nuo jo – prie kito artimiausio (artimiausio kaimyno grandinė).
3. Atstumas tarp taškų A ir B, cm: |Δx| + |Δy| + |z_A − lubos| + |z_B − lubos| + |lubos_A − lubos_B|. Kabeliai eina lubomis stačiais kampais, nuo lubų nuleidžiami iki taško aukščio, tarp aukštų – stovu.
4. Taškų aukščiai:
   - lubiniai šviestuvai ir detektoriai – lubose;
   - jungikliai – 110 cm;
   - rozetės – 30 / 110 / 200 cm, kaip sugeneruota;
   - galios išvadai – pagal prietaisą;
   - lauko ir sieniniai šviestuvai – 200 cm. Ši reikšmė pataisyta šioje užduotyje: anksčiau buvo imama 30 cm.
5. Prie sumos pridedama 150 cm atsarga skyde, ir viskas padauginama iš 1,15 (vingiai, dėžutės).
6. Rezultatas suapvalinamas iki metro.

Sąmatoje kabeliai sumuojami pagal skerspjūvį:

| Kodas | Kabelis |
|---|---|
| ELE-40 | 3×1,5 |
| ELE-41 | 3×2,5 |
| ELE-42 | 5×2,5 |
| ELE-43 | 5×6 |

## Rankinis skaičiavimas (3 šablonai, 9 grandinės)

Žymėjimai:
- d₀ = |150 − 280| = 130 cm – kabelio pakilimas iš skydo į lubas;
- lubos 1 aukšte – 280 cm, 2 aukšte – 310 + 280 = 590 cm.

### cabin-40 – skydas (790; 480), 1 aukštas

| Grandinė | Taškai (x; y; z) | Rankinis skaičiavimas, cm | Rankinis, m | Programa, m | Skirtumas |
|---|---|---|---|---|---|
| C7 Kaitlentė 5×2,5 | (169; 24; 50) | 621 + 456 + 230 + d₀ 130 = 1437; (1437 + 150) × 1,15 = 1825 | 18,25 | 18 | −1,4 % |
| C2 Virtuvės rozetės 3×2,5 | R1 (169; 24; 200), R2 (200; 24; 110), R3 (80; 24; 110) | skydas→R1: 1077 + 80 + 130 = 1287; R1→R2: 31 + 80 + 170 = 281; R2→R3: 120 + 170 + 170 = 460; (150 + 2028) × 1,15 = 2505 | 25,05 | 25 | −0,2 % |
| C5 Lauko apšvietimas 3×1,5 | (950; 666; 200) | 160 + 186 + 80 + 130 = 556; (556 + 150) × 1,15 = 812 | 8,12 | 8 | −1,5 % |

### seimos-100 – skydas (1260; 620), 1 aukštas

| Grandinė | Taškai | Rankinis skaičiavimas, cm | Rankinis, m | Programa, m | Skirtumas |
|---|---|---|---|---|---|
| C10 Kaitlentė 5×2,5 | (243; 24; 50) | 1017 + 596 + 230 + 130 = 1973; (1973 + 150) × 1,15 = 2441 | 24,41 | 24 | −1,7 % |
| C12 Orkaitė 3×2,5 | (450; 24; 50) | 810 + 596 + 230 + 130 = 1766; (1766 + 150) × 1,15 = 2203 | 22,03 | 22 | −0,1 % |
| C2 Apšvietimas 3×1,5 | J1 (1087; 580; 110), J2 (1367; 580; 110), Š1 (1110; 758; lubos), Š2 (1368; 758; lubos) | skydas→Š2: 108 + 138 + 130 = 376; Š2→Š1: 258; Š1→J1: 23 + 178 + 170 = 371; J1→J2: 280 + 170 + 170 = 620; (150 + 1625) × 1,15 = 2041 | 20,41 | 20 | −2,0 % |

### dviaukstis-180 – skydas (950; 680) 1 aukšte, 2 aukštas

| Grandinė | Taškai | Rankinis skaičiavimas, cm | Rankinis, m | Programa, m | Skirtumas |
|---|---|---|---|---|---|
| C9 Apšvietimas, 2 aukštas, 3×1,5 | J1 (857; 670; 110), J2 (1137; 670; 110), Š1 (880; 853; lubos), Š2 (1203; 853; lubos), visi 2 aukšte | skydas→Š1: 70 + 173 + 130 + 0 + stovas 310 = 683; Š1→Š2: 323; Š2→J2: 66 + 183 + 170 = 419; J2→J1: 280 + 170 + 170 = 620; (150 + 2045) × 1,15 = 2524 | 25,24 | 25 | −1,0 % |
| C20 Skalbimo mašina 3×2,5 | (1056; 1036; 110), 2 aukštas | 106 + 356 + 130 + (590 − 420 = 170) + 310 = 1072; (1072 + 150) × 1,15 = 1405 | 14,05 | 14 | −0,4 % |
| C13 Lauko apšvietimas 3×1,5 | A (835; 1086; 200), B (1760; 1086; 200) | skydas→A: 115 + 406 + 80 + 130 = 731; A→B: 925 + 80 + 80 = 1085; (150 + 1816) × 1,15 = 2261 | 22,61 | 23 | +1,7 % |

Visos 9 grandinės patenka į ±5 %. Didžiausias skirtumas – 2,0 %, ir tai tik dėl apvalinimo iki metro.

### Visų grandinių sumos (nepriklausomas perskaičiavimas)

Tas pats metodas perrašytas Python kalba (`scratchpad/eng3`, iš JSON taškų). Juo perskaičiuotos visos grandinės ir sulygintos su sąmatos eilutėmis:

| Šablonas | Grandinių | 3×1,5 | 3×2,5 | 5×2,5 | 5×6 | Programa (ELE-40…43) | Skirtumas |
|---|---|---|---|---|---|---|---|
| cabin-40 | 12 | 71 | 141 | 24 | 9 | 71 / 141 / 24 / 9 | 0 % |
| seimos-100 | 15 | 136 | 303 | 35 | 12 | 136 / 303 / 35 / 12 | 0 % |
| dviaukstis-180 | 22 | 295 | 562 | 36 | 11 | 295 / 562 / 36 / 11 | 0 % |

## Grupių lentelė PDF

Naujas PDF lapas „Elektros grupių lentelė“ eina po skydo schemos. Stulpeliai:
- relė (Q, polių skaičius, vardinė srovė, A tipas);
- grandinė;
- pavadinimas;
- patalpos (lauko taškai rodomi kaip „lauke“);
- jungiklis (B/C, A);
- kabelis;
- ilgis, m;
- fazė;
- galia, kW;
- taškų skaičius.

Apačioje: grandinių ir relių skaičius, bendras kabelių ilgis, kabelio ilgio metodika ir 30 mA taisyklės šaltinis. Ilgiems sąrašams lentelė tęsiama kitame lape.

Patikrinta, kad lapas atsiranda:
- seimos-100: 15 grandinių, 7 relės, 486 m, viename lape;
- dviaukstis-180: 22 grandinės.

Tekstas ištrauktas su `pdftotext`, ekrano kopija – `scratchpad/eng3/pdf4_groups-09.png`. Lapas „Elektros planas“ toliau rodo tik to aukšto grandinių santrauką. Pilnas sąrašas – grupių lentelėje.

## 30 mA nuotėkio srovės relės

Visos grandinės paskirstomos per 30 mA reles (`Eng.board`):
- elektromobiliui ir šilumos siurbliui – atskiros A tipo;
- buitinei technikai – bendra A tipo;
- kitoms – po ≤ 4 grandines; apšvietimas ir rozetės skirstomi per skirtingas reles.

Šaltiniai:
- Vonios ir dušo patalpų grandinės – papildoma apsauga 30 mA nuotėkio srovės relėmis: LST HD 60364-7-701 (701.411.3.3). **TODO-patikrinti punkto numerį.**
- Rozečių grandinės iki 32 A – 30 mA relės: LST HD 60364-4-41 (411.3.3). **TODO-patikrinti punkto numerį.**
- Rozetės drėgnose patalpose – ne arčiau kaip 60 cm nuo dušo ar vonios (2 zona): LST HD 60364-7-701. Generatorius tai užtikrina, o patikra „Patikra“ sąraše įspėja.

## Apribojimai

- Kabelio trasa – artimiausio kaimyno grandinė, ne tikras trasos optimizavimas. Realiai elektrikas grupuoja taškus per paskirstymo dėžutes, todėl ilgis gali skirtis ±10–15 %. Tam ir skirta 1,15 atsarga.
- Silpnų srovių kabeliai (ELE-66) skaičiuojami atskirai ir čia netikrinami.
