# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas

Sugeneruota 2026-12-20 22:18 UTC (`node tests/etalonai.js`). Riba – 1 % (jei nenurodyta kitaip).

**Suvestinė:** 483 sutampa, 0 žinomų radinių (laukia taisymo; riba 0), 0 naujų nukrypimų.

**10 didžiausių nukrypimų pagal € poveikį** (programa − rankinis; kiekiams – × programos vieneto kaina):

| Projektas | Dydis | Poveikis, € | Būsena | Savininkas |
|---|---|---:|---|---|

## L formos vienaukštis su įstriža siena (`l-istriza`)

- Kontūras pagal ašis – L raidė 12 × 10 m su nukirstu 3 × 3 m kampu (įstriža siena 45°, 4,24 m). Sienos 40 cm, pertvaros 12 cm, aukštas 2,80 m. Stogas – keturšlaitis 30°, karnizas 50 cm; juostiniai pamatai.
- Grynasis kontūras sudarytas rankomis: kiekviena kraštinės atkarpa pastumta per pusę TOS atkarpos sienos storio. Svetainės pietinė kraštinė yra dalinai pertvara (12 cm), dalinai išorinė siena (40 cm) – todėl grynajame kontūre yra laiptelis ties x = 680 (T65 ištaisyta: programa kraštinę dalija į atkarpas pagal tikras sienas; anksčiau visai kraštinei imdavo vieną storį pagal vidurio tašką – 31,45 m²).
- Pertvarų ir apdailos plotai – pagal laisvą sienos ilgį / grynąjį perimetrą (tarp sienų paviršių). Išorinės sienos mūras – ašių metodu (kampai vieną kartą), fasadas ir cokolis – išorinio paviršiaus perimetru.
- Programos deklaruotos prielaidos, naudotos ta pačia konstanta: PAR-04 = plotas iki ašių × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos = angos plotis + 0,5 m; tinkuojama 0,5 dažomų sienų (T71); stogo konstrukcijos eilutėje – 75 % STO kainos (CED-11); šiltinimo storiai – mažiausi, kuriems U ≤ U(A++).
- Energijoje atitvarų plotai – programos konvencija (sienų ašys × (aukštas + perdanga), grindys ir šalto stogo perdanga × 1,1 – ašių plotas). C1, C2, Kers – STR 2.01.02:2016 2 priedo mėnesinis balansas, perrašytas nepriklausomai; vidinių išsiskyrimų ir sistemų prielaidos – kaip programos (žr. _ranka-b.js).
- Netikrinama: stogo kraigų, briaunų ir slėnių ilgiai (keturšlaičio L formos su įstriža siena tiesioji skeleto geometrija), gegnės ir lotos (STK), inžinerija (mep) ir aplinka.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Plotas iki sienų ašių | 90,5 m² | 90,5 m² | 0 % | sutampa | 12×5 + 7×5 − 3×3/2 |
| Statybinis plotas (išorinis kontūras) | 99,1 m² | 99,11 m² | 0,01 % | sutampa | A + P·0,2 + 0,2²·Σtg(θ/2); Σtg = 4 − 1 + 2·tg 22,5° = 3,828 |
| Naudingasis plotas | 79,66 m² | 79,66 m² | 0 % | sutampa | Σ grynųjų kontūrų plotų |
| Bendrasis plotas | 79,66 m² | 79,66 m² | 0 % | sutampa | = naudingasis (garažo nėra) |
| Gyvenamasis plotas | 43,95 m² | 43,95 m² | 0 % | sutampa | svetainė + miegamasis |
| Pagalbinis plotas | 35,71 m² | 35,71 m² | 0 % | sutampa | virtuvė + koridorius + vonia |
| Virtuvė – grynasis plotas | 17,73 m² | 17,73 m² | 0 % | sutampa | 3,74 × 4,74 |
| Svetainė (su įstriža siena) – grynasis plotas | 31,83 m² | 31,83 m² | 0 % | sutampa | 7,74 × 4,60 − 2,883²/2 + laiptelis 2,74 × 0,14; jei visa pietinė kraštinė išorinė – 31.449 |
| Koridorius – grynasis plotas | 9,11 m² | 9,11 m² | 0 % | sutampa | 6,60 × 1,38 |
| Miegamasis – grynasis plotas | 12,12 m² | 12,12 m² | 0 % | sutampa | 3,74 × 3,24 |
| Vonia – grynasis plotas | 8,88 m² | 8,88 m² | 0 % | sutampa | 2,74 × 3,24 |
| Išorinės sienos (SIE-01) | 117,35 m² | 117,4 m² | 0,04 % | sutampa | ašių perimetras 42,243 × (2,80 + 0,25) − angos 11,49 |
| Pertvaros (SIE-05) | 52,58 m² | 52,6 m² | 0,03 % | sutampa | laisvas ilgis 21,18 m × 2,80 − durys 4 × 1,68 |
| Sąramos (SIE-07) | 11,4 m | 11,4 m | 0 % | sutampa | Σ (plotis + 0,5) per 7 išorines angas |
| Juostiniai pamatai (PAM-01, pagrindinė eilutė) | 42,24 m | 42,2 m | −0,1 % | sutampa | išorinių sienų ašių perimetras (vidinių laikančių nėra) |
| Pamatų gilinimas iki įšalo – daugiklis | 0,15  | 0,15  | 0,1 % | sutampa | (−150 − ⌊(−45 − 120)/10⌋·10) / 130 = 20/130 |
| Juostinių pamatų betonas (pamatų modelis) | 29,15 m³ | 29,15 m³ | −0 % | sutampa | 42,243 × (0,40 × 1,20 + 0,70 × 0,30) |
| Betonas C25/30 medžiagų žiniaraštyje | 29,15 m³ | 29,15 m³ | −0 % | sutampa | tas pats pamatų tūris kaip pamatų modelyje (0,69 m³/m) |
| Augalinio grunto nukasimas (PAR-04) | 145 m² | 145 m² | 0 % | sutampa | round(90,5 × 1,6) – programos prielaida |
| Stogo šlaitų plotas (STO-02) | 140,81 m² | 140,8 m² | −0,01 % | sutampa | (A + P·0,7 + 0,7²·3,828) / cos 30° |
| Stogo danga (STD-01) | 140,81 m² | 140,8 m² | −0,01 % | sutampa | = šlaitų plotas |
| Latakai (STD-09) | 47,6 m | 47,6 m | −0,01 % | sutampa | karnizo linija: P + 2·0,7·3,828 |
| Fasado tinkas (FAS-01) | 122,02 m² | 122 m² | −0,02 % | sutampa | išorinis perimetras 43,774 × 3,05 − angos 11,49 |
| Cokolis (FAS-06) | 21,89 m² | 21,9 m² | 0,06 % | sutampa | išorinis perimetras × 0,5 |
| PVC langai (LAN-01) | 9,39 m² | 9,39 m² | 0 % | sutampa | Σ 6 langų plotų |
| Langų montavimas (LAN-06) | 9,39 m² | 9,39 m² | 0 % | sutampa | = langų plotas |
| Vidaus palangės (LAN-07) | 6,9 m | 6,9 m | 0 % | sutampa | Σ langų pločių |
| Lauko durys (DUR-02) | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Vidaus durys (DUR-04) | 4 vnt | 4 vnt | 0 % | sutampa | 4 |
| Grindų pagrindas (GRI-01) | 79,66 m² | 79,6 m² | −0,08 % | sutampa | Σ grynųjų plotų |
| Ąžuolo grindys (GRI-05) | 53,06 m² | 53 m² | −0,11 % | sutampa | svetainė + koridorius + miegamasis |
| Plytelių grindys (GRI-07) | 26,61 m² | 26,6 m² | −0,02 % | sutampa | virtuvė + vonia |
| GK lubos (LUB-01) | 79,66 m² | 79,6 m² | −0,08 % | sutampa | = grindų plotas |
| Sienų dažymas (SAP-02) | 173,71 m² | 173,8 m² | 0,05 % | sutampa | Σ (grynasis perimetras × 2,80 − angos), be vonios |
| Sienų tinkavimas (SAP-01) | 42,14 m² | 41,8 m² | −0,81 % | sutampa | 0,5 × mūrinių (išorinių) sienų vidinis paviršius be angų, be vonios (T71: GK pertvaros netinkuojamos; patikslinta 2026-12-14, buvo 0,5 × visų dažomų sienų = 86,86) – TK-706 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Sienų plytelės (SAP-04) | 31,27 m² | 31,3 m² | 0,1 % | sutampa | vonia: 11,96 × 2,80 − 2,22 |
| Hidroizoliacija (VON-06) | 12,47 m² | 12,5 m² | 0,28 % | sutampa | 8,878 + 11,96 × 0,3 |
| Grindjuostės (GRI-09) | 47,39 m | 47,5 m | 0,23 % | sutampa | grynieji perimetrai − durų pločiai (svetainė, koridorius, miegamasis) |
| Grindų šiltinimas 15 → 25 cm (SIL-05) | 79,66 m² | 79,7 m² | 0,05 % | sutampa | pirmo aukšto grindų plotas (× 2 sluoksniai po 5 cm) |
| Etapas: paruošiamieji, € | 8 021,75 € | 8 021,75 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai, € | 9 007,43 € | 8 999,54 € | −0,09 % | sutampa | PAM-01 × 168 €/m × (1 + 20/130) |
| Etapas: sienos ir perdangos, € | 17 556,78 € | 17 560,51 € | 0,02 % | sutampa | SIE-01 + SIE-05 + SIE-07 + lubų g/b perdanga po šaltu stogu PER-01 90,5 m² × 75 € (V2-E5 – realus elementas; įtraukta 2026-12-14) |
| Etapas: stogas be STK, kraigų ir slėnių, € | 23 537,24 € | 23 535,47 € | −0,01 % | sutampa | STO-02 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + lietvamzdžių išvadai STD-23 5 × 45 € (įtraukta 2026-12-14; skirtumas su programos 6 vnt. – 0,2 %) |
| Lietvamzdžių išvadai (STD-23) | 5 vnt | 5 vnt | 0 % | sutampa | R-GUT-DOWNPIPE ⌈karnizo ilgis 47,6 m ÷ 10 m⌉ = 5; programa uždarą keturšlaičio karnizą skaido į 3 atvirus ruožus (15,8 + 8 + 23,4 m) ir kiekvienam ima ⌈ruožas ÷ 10⌉ → 2 + 1 + 3 = 6 (app/js/core/facade.js:417–431) – TK-701 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Etapas: langai ir lauko durys, € | 3 106,63 € | 3 106,63 € | 0 % | sutampa | LAN-01 + LAN-06 + DUR-02 |
| Etapas: fasadas, € | 10 269,74 € | 10 283,46 € | 0,13 % | sutampa | FAS-01 + SIL-01 + FAS-06 + LAN-08 |
| Etapas: vidaus apdaila be elektros, € | 19 859,11 € | 19 848,4 € | −0,05 % | sutampa | grindys, sienos, lubos, plytelės, durys, palangės, SIL-05; tinkavimas – tik mūrinių sienų dalis × 0,5 (T71) |
| Šildomas plotas Ah | 79,66 m² | 79,66 m² | 0 % | sutampa | Σ grynųjų plotų |
| Sienų U·A | 12,43 W/K | 12,43 W/K | 0 % | sutampa | (42,243 × 3,10 − 11,49) × 0,1040 |
| Stogo (perdangos) U·A | 9,02 W/K | 9,02 W/K | 0 % | sutampa | 90,5 × 1,1 × 0,0906 |
| Grindų ant grunto U·A | 5,7 W/K | 5,7 W/K | 0 % | sutampa | 90,5 × 0,105 × 0,6 |
| Langų U·A | 8,45 W/K | 8,45 W/K | 0 % | sutampa | 9,39 × 0,9 |
| Lauko durų U·A | 2,1 W/K | 2,1 W/K | 0 % | sutampa | 2,1 × 1,0 |
| Pamatų mazgo Ψ·l | 4,22 W/K | 4,22 W/K | 0 % | sutampa | 42,243 × 0,10 |
| Henv (atitvarų šilumos perdavimas) | 43,71 W/K | 43,71 W/K | 0 % | sutampa | Σ U·A + Ψ·l + angų perimetras 35,8 × 0,05 |
| Henv(A++) norminis | 45,66 W/K | 45,66 W/K | 0 % | sutampa | tie patys plotai su U(A++), Ψ(A++) |
| Bendras šilumos perdavimo koef. H | 54,41 W/K | 54,41 W/K | 0 % | sutampa | Htr (+0,02·Aenv) + Hve |
| C1 (energinio naudingumo rodiklis) | 0,1  | 0,1  | −0 % | sutampa | mėnesinis balansas: QPRn / QN.PRn |
| C2 (karštas vanduo) | 0,15  | 0,15  | 0 % | sutampa | mėnesinis PV paskirstymas |
| Kers (atsinaujinanti / neatsinaujinanti) | 2,59  | 2,59  | 0 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.102 < 0,30, C2 0.149 ≤ 0,70, Kers 2.59 > 1, Henv ≤ Henv(A++) |
| Armatūra A500 medžiagų žiniaraštyje (pamatai) | 1 169,8 kg | 1 168,77 kg | −0,09 % | sutampa | 24 kg/m × 42,243 m × (1 + 20/130) |
| Lubų perdangos betonas (D.slabs) | 10,95 m³ | 10,95 m³ | 0 % | sutampa | 90,5 m² × 0,22 m × 0,55 (kanalinės plokštės) |
| Lubų perdangos armatūra (D.slabs) | 226,25 kg | 226,25 kg | 0 % | sutampa | 90,5 m² × 2,5 kg/m² |
| Sandūrų betonas žiniaraštyje | 1,36 m³ | 1,36 m³ | 0 % | sutampa | 90,5 × 0,015 |
| Žiedinės sijos armatūra žiniaraštyje | 226,25 kg | 226,25 kg | 0 % | sutampa | 90,5 × 2,5 |
| Langų skaičius (žiniaraštis) | 6 vnt | 6 vnt | 0 % | sutampa | 6 |
| Durų skaičius (žiniaraštis: lauko + vidaus) | 5 vnt | 5 vnt | 0 % | sutampa | 1 + 4 |
| Langų plotas (žiniaraštis) | 9,39 m² | 9,39 m² | 0 % | sutampa | Σ 6 langų |
| Langų U·A (žiniaraštis Uw × plotas) | 8,45 W/K | 8,45 W/K | 0 % | sutampa | 9,39 × 0,9 |
| Lauko durų U·A (žiniaraštis) | 2,1 W/K | 2,1 W/K | 0 % | sutampa | 2,1 × 1,0 |
| Angų žiniaraščio suma | 4 193,43 € | 4 193,43 € | 0 % | sutampa | langai (LAN-01 + LAN-06 + palangės LAN-07 / LAN-08 = plotis + 0,1) + durys DUR-02 + DUR-04 × 4 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Etapas: aplinka (numatytasis sklypas), € | 7 034,66 € | 7 035,05 € | 0,01 % | sutampa | tvora 104 × 20,5 + vartai 2090 + veja (720 − 99,11) × 3,5 |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 98 393,33 € | 98 390,81 € | −0 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 99 869,23 € | 99 866,67 € | −0 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |

## Dviaukštis su pasislinkusiu antru aukštu (`du-aukstai-poslinkis`)

- 1 a. 10 × 7 m, 2 a. 8 × 7 m pasislinkęs 4 m į rytus: virš 1 a. 4 × 7 m dalies – plokščias stogas, 2 a. 2 × 7 m konsolė. Sienos 40 cm, pertvaros 12 cm, laikanti vidinė siena 25 cm (15 + 220 + 15 mm, wallProps), aukščiai 2,80 m, perdanga 30 cm g/b. Stogas – dvišlaitis 35°, karnizas 50 cm.
- Laiptai 100 × 360 cm 1 a. prieškambaryje; jų anga 3,6 m² 2 a. koridoriaus perdangoje: atimama iš koridoriaus grindų ploto ir iš perdangos (T48).
- Grynieji plotai – tarp sienų paviršių: prie laikančios sienos atimama pusė JOS storio (12,5 cm), ne pertvaros (6 cm).
- Pertvaros ir laikanti siena – laisvu ilgiu tarp sienų paviršių; išorinis mūras – ašių metodu, frontonų trikampiai – mūre iki stogo (TK-251, pridėta 2026-12-14); fasadas, cokolis ir plokščias stogas – išorinio paviršiaus matmenimis. Laikančios sienos pamatas – laisvu ilgiu 6,60 m (ašimis 7,0 m; skirtumas < 1 %).
- Programos deklaruotos prielaidos: PAR-04 × 1,6; viršutinio aukšto sienų aukštis + 25 cm; sąramos plotis + 0,5 m (ir laikančios sienos angai – T47); tinkuojama 0,5 mūrinių sienų paviršiaus (T71); STO × 0,75 (CED-11); konsolės grindų U 0,15; perdangos plotas – iki sienų ašių.
- Inžinerija (mep), šviestuvai ir laiptų turėklai (LAI-04) – tik aritmetinė patikra (kiekis × kaina = eilutė); konsolės apačios (sofito) apdaila programoje nenumatyta – nekiekinama ir čia.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Plotas iki sienų ašių | 126 m² | 126 m² | 0 % | sutampa | 70 + 56 |
| Statybinis plotas | 139,12 m² | 139,12 m² | 0 % | sutampa | (70 + 34·0,2 + 0,16) + (56 + 30·0,2 + 0,16) |
| Naudingasis plotas | 105,41 m² | 105,41 m² | 0 % | sutampa | Σ grynųjų plotų − laiptų anga 3,6 |
| 1 aukšto naudingasis plotas | 61,27 m² | 61,27 m² | 0 % | sutampa | 37,455 + 11,907 + 11,907 |
| 2 aukšto naudingasis plotas | 44,14 m² | 44,14 m² | 0 % | sutampa | 2 × 12,118 + (10,488 − 3,6) + 4,768 + 8,248 |
| Gyvenamasis plotas | 69,94 m² | 69,94 m² | 0 % | sutampa | svetainė + 2 miegamieji + kabinetas |
| Pagalbinis plotas | 35,47 m² | 35,47 m² | 0 % | sutampa | virtuvė + prieškambaris + koridorius + vonia |
| Svetainė (prie laikančios sienos) | 37,46 m² | 37,46 m² | 0 % | sutampa | 5,675 × 6,60 (jei siena 12 cm – 37.884) |
| Virtuvė (prie laikančios sienos) | 11,91 m² | 11,91 m² | 0 % | sutampa | 3,675 × 3,24 |
| Prieškambaris (prie laikančios sienos) | 11,91 m² | 11,91 m² | 0 % | sutampa | 3,675 × 3,24 |
| 2 a. koridorius be laiptų angos | 6,89 m² | 6,89 m² | 0 % | sutampa | 7,60 × 1,38 − 1,0 × 3,6 |
| 2 a. kabinetas (konsolėje) | 8,25 m² | 8,25 m² | 0 % | sutampa | 4,74 × 1,74 |
| Išorinės sienos (SIE-01), abu aukštai | 187,81 m² | 187,9 m² | 0,05 % | sutampa | 34 × 3,10 − 17,55 + 30 × 3,05 − 10,71 + frontonai 2 × ½ × 7,4 × 3,7 × tg 35° (TK-251: frontonai – mūras; ankstesnis rankinis be jų) |
| Laikanti vidinė siena (SIE-06) | 16,59 m² | 16,6 m² | 0,06 % | sutampa | 6,60 × 2,80 − 1,89 |
| Pertvaros (SIE-05), abu aukštai | 58,39 m² | 58,4 m² | 0,01 % | sutampa | 3,675 × 2,8 − 1,68 + 20,18 × 2,8 − 4 × 1,68 |
| Sąramos (SIE-07) | 21,1 m | 21,1 m | 0 % | sutampa | Σ (plotis + 0,5) per 11 išorinių angų ≤ 2,4 m + laikančios sienos durys 0,9 + 0,5 (T47 ištaisyta); 3,0 m HST – SIJ-01 (TK-605, 2026-12-14: rankinis 24,6 → 21,1 m pagal priimtą taisyklę, ne klaida) |
| Plieninė sija virš 3,0 m HST (SIJ-01, TK-605) | 3,5 m | 3,5 m | 0 % | sutampa | 3,00 + 2 × 0,25 m atramos = 3,5 m; HEB100 (M_Ed 4,6 kNm – tik mūras virš angos) |
| SIJ-01 virš HST: daugiklis (profilio masė ÷ 61,3) | 0,33  | 0,33  | 0,06 % | sutampa | HEB100 20,4 kg/m ÷ 61,3 |
| G/b perdanga po 2 a. (PER-01) | 52,4 m² | 52,4 m² | 0 % | sutampa | 56 − laiptų anga 3,6 (tik tarpaukštinė perdanga; plokščio stogo plokštė – atskira eilutė) |
| Juostiniai pamatai (PAM-01, pagrindinė eilutė) | 40,6 m | 40,6 m | 0 % | sutampa | 34 + laikanti siena 6,60 |
| Augalinio grunto nukasimas (PAR-04) | 112 m² | 112 m² | 0 % | sutampa | round(70 × 1,6) |
| Pagrindinio stogo šlaitai (STO-01) | 96,39 m² | 96,4 m² | 0,01 % | sutampa | 9,4 × 8,4 / cos 35° |
| Latakai (STD-09) | 18,8 m | 18,8 m | 0 % | sutampa | 2 × 9,4 |
| Kraigas (STD-21) | 9,4 m | 9,4 m | 0 % | sutampa | 9,4 |
| Vėjalentės (STD-22) | 20,51 m | 20,5 m | −0,04 % | sutampa | 4 × 4,2 / cos 35° |
| Plokščias stogas virš 1 a. (STO-04) | 29,6 m² | 29,6 m² | 0 % | sutampa | išorės matmenimis 4,0 × 7,4 (ašimis 4 × 7 = 28) |
| Plokščio stogo PVC membrana (STD-06) | 29,6 m² | 29,6 m² | 0 % | sutampa | = plokščio stogo plotas |
| Fasado tinkas (FAS-01) | 197,65 m² | 197,6 m² | −0,03 % | sutampa | 35,6 × 3,10 − 17,55 + 31,6 × 3,05 − 10,71 + frontonai 2 × 7,4 × 3,7 × tg35° / 2 |
| Frontonai (fasado dalis virš 2 a. sienų) | 19,17 m² | 19,17 m² | −0 % | sutampa | 2 × ½ × 7,4 × 3,7 × tg 35° |
| Cokolis (FAS-06) | 17,8 m² | 17,8 m² | 0 % | sutampa | 1 a. išorinis perimetras 35,6 × 0,5 |
| PVC langai (LAN-01) | 17,37 m² | 17,37 m² | 0 % | sutampa | Σ langų be HST |
| HST terasos durys-langas (LAN-05) | 6,9 m² | 6,9 m² | 0 % | sutampa | 3,0 × 2,3 |
| Vidaus palangės (LAN-07) | 12,3 m | 12,3 m | 0 % | sutampa | Σ langų su palange pločių |
| Vidaus durys (DUR-04) | 6 vnt | 6 vnt | 0 % | sutampa | 2 + 4 |
| Mediniai laiptai (LAI-01) | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Grindų pagrindas (GRI-01) | 105,41 m² | 105,4 m² | −0,01 % | sutampa | Σ grynųjų plotų |
| GK lubos (LUB-01) | 105,41 m² | 105,4 m² | −0,01 % | sutampa | Σ grindų plotų (anga – 1 a. lubose, ne 2 a.) |
| Sienų dažymas (SAP-02) | 264,32 m² | 264,4 m² | 0,03 % | sutampa | Σ (grynasis perimetras × 2,80 − angos), be vonios |
| Sienų plytelės (SAP-04) | 22,87 m² | 22,9 m² | 0,14 % | sutampa | vonia 8,96 × 2,80 − 2,22 |
| Grindjuostės (GRI-09) | 75,99 m | 76,2 m | 0,28 % | sutampa | grynieji perimetrai − durų pločiai |
| Grindų šiltinimas (SIL-05) | 61,27 m² | 61,3 m² | 0,05 % | sutampa | 1 a. grindų plotas |
| Etapas: paruošiamieji, € | 7 931 € | 7 931 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai, € | 8 469,53 € | 8 470,49 € | 0,01 % | sutampa | PAM-01 (40,6 m) + gilinimas 34 m × 20/130 |
| Etapas: sienos ir perdangos, € | 27 308,59 € | 27 314,73 € | 0,02 % | sutampa | SIE-01 + SIE-05 + SIE-06 + SIE-07 + SIJ-01 virš HST (TK-605) + PER-01 (52,4 + lubos po šaltu stogu 56 + plokščio stogo plokštė 28 m²) × 75 € (V2-E5 perdangos įtrauktos 2026-12-14; likęs skirtumas – plokštė 28 vs 14 m², TK-702) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis) |
| G/b plokštė virš 1 a. dalies be 2 a. (po plokščiu stogu) | 28 m² | 28 m² | 0 % | sutampa | 1 a. dalis x 0…400 (ašimis) 4 × 7 = 28 m²; programa ima 1 a. plotas − 2 a. plotas = 70 − 56 = 14, bet 14 m² 2 a. ploto yra konsolė už 1 a. ribų (app/js/core/structure.js:653–662) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis) |
| Tarpaukštinės perdangos betonas (D.slabs) | 6,34 m³ | 6,34 m³ | 0 % | sutampa | 52,4 × 0,22 × 0,55 (kanalinės plokštės) |
| Tarpaukštinės perdangos armatūra (D.slabs) | 131 kg | 131 kg | 0 % | sutampa | 52,4 × 2,5 kg/m² |
| Lubų perdangos po šaltu stogu betonas (D.slabs) | 6,78 m³ | 6,78 m³ | 0 % | sutampa | 56 × 0,22 × 0,55 |
| Plokščio stogo plokštės betonas (D.slabs) | 6,16 m³ | 6,16 m³ | 0 % | sutampa | 28 × 0,22 (monolitinė) – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis) |
| Plokščio stogo plokštės armatūra (D.slabs) | 554,4 kg | 554,4 kg | 0 % | sutampa | 6,16 m³ × 90 kg/m³ – TK-702 ištaisyta (TK-310) (buvo žinomas radinys; dabar programa = rankinis) |
| Juostinių pamatų betonas (išorinis kontūras, pamatų modelis) | 23,46 m³ | 23,46 m³ | −0 % | sutampa | 34 × (0,40 × 1,20 + 0,70 × 0,30) |
| Betonas C25/30 medžiagų žiniaraštyje | 32,36 m³ | 32,36 m³ | −0 % | sutampa | pamatai 34 × 0,69 + 6,6 × 0,415 + plokščio stogo plokštė 28 × 0,22; programa: plokštė 14 m² (TK-702) × norma 0,20 m³/m², nors perdangos storis 220 mm (TK-703, app/js/quantities.js:31) – TK-702 ir TK-703 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Armatūra A500 medžiagų žiniaraštyje | 1 654,34 kg | 1 654,46 kg | 0,01 % | sutampa | 24 × (40,6 + 34 × 20/130) + plokštė 6,16 m³ × 90 kg/m³; programa: 14 m² × 18 kg/m² – TK-702 ir TK-703 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Sandūrų betonas žiniaraštyje (kanalinės perdangos) | 1,63 m³ | 1,63 m³ | −0 % | sutampa | (52,4 + 56) × 0,015 |
| Žiedinės sijos armatūra žiniaraštyje | 271 kg | 271 kg | 0 % | sutampa | (52,4 + 56) × 2,5 |
| Etapas: stogas be STK, € | 19 084,73 € | 19 085,7 € | 0,01 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 + STO-04 + STD-06 + STD-23 2 × 45 (išvadai įtraukti 2026-12-14) |
| Gegnių tūris (STK-01) | 1,17 m³ | 1,17 m³ | 0,3 % | sutampa | 26 gegnės (2 × (⌈940/80⌉ + 1)) × 5.127 m × 0,05 × 0,175 |
| Etapas: stogas su konstrukcija (STK), € | 20 655,26 € | 20 658,21 € | 0,01 % | sutampa | + gegnės, lotos (šlaitai ÷ 0,33), kontrlotos (= gegnių ilgis), plėvelė × 1,1 |
| Etapas: fasadas, € | 15 713,18 € | 15 709,41 € | −0,02 % | sutampa | FAS-01 + SIL-01 (20 → 25 cm, 1 sluoksnis) + FAS-06 + išorinės palangės Σ (plotis + 0,1) |
| Etapas: langai ir lauko durys, € | 11 433,43 € | 11 433,43 € | −0 % | sutampa | LAN-01 + LAN-05 + LAN-06 + DUR-02 + DUR-02 × 1,15 |
| Etapas: vidaus apdaila be elektros ir turėklų, € | 29 478,44 € | 29 483,35 € | 0,02 % | sutampa | grindys, sienos, lubos, plytelės, durys, palangės, laiptai, SIL-05; tinkas – tik mūrinių sienų paviršius × 0,5 (T71) |
| Sienų tinkavimas (SAP-01) | 79,53 m² | 79,5 m² | −0,04 % | sutampa | 0,5 × Σ mūrinių sienų (išorinės + laikanti) vidinio paviršiaus be angų, be vonios (T71) |
| Šildomas plotas Ah | 105,41 m² | 105,41 m² | 0 % | sutampa | Σ grynųjų plotų |
| Sienų U·A | 17,7 W/K | 17,7 W/K | 0 % | sutampa | (34 + 30) × 3,10 − 28,26 |
| Stogų U·A (plokščias + šaltas) | 8,12 W/K | 8,12 W/K | 0 % | sutampa | (28 + 56 × 1,1) × 0,0906 |
| Grindų U·A (gruntas + konsolė) | 6,51 W/K | 6,51 W/K | 0 % | sutampa | 70 × 0,105 × 0,6 + 14 × 0,15 |
| Langų U·A | 22,19 W/K | 22,19 W/K | 0 % | sutampa | 17,37 × 0,9 + 6,9 × 0,95 |
| Lauko durų U·A | 3,99 W/K | 3,99 W/K | 0 % | sutampa | (2,1 + 1,89) × 1,0 |
| Henv | 65,51 W/K | 65,51 W/K | 0 % | sutampa | Σ U·A + Ψ·l + 72 × 0,05 |
| Henv(A++) | 65,6 W/K | 65,6 W/K | 0 % | sutampa | tie patys plotai su U(A++) |
| H (Htr + Hve) | 77,37 W/K | 77,48 W/K | 0,13 % | sutampa | Htr (+0,02·Aenv) + Hve |
| C1 | 0,12  | 0,12  | −0,03 % | sutampa | mėnesinis balansas |
| Kers | 2,06  | 2,06  | −0,08 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| C2 | 0,18  | 0,18  | 0,12 % | sutampa | karštas vanduo, mėnesinis PV paskirstymas |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.119, C2 0.176, Kers 2.06 |
| Langų skaičius (žiniaraštis) | 10 vnt | 10 vnt | 0 % | sutampa | 5 + 5 |
| Durų skaičius (žiniaraštis: lauko + vidaus) | 8 vnt | 8 vnt | 0 % | sutampa | 2 + 6 |
| Langų plotas (žiniaraštis) | 24,27 m² | 24,27 m² | 0 % | sutampa | 17,37 + HST 6,9 |
| Langų U·A (žiniaraštis Uw × plotas) | 22,19 W/K | 22,19 W/K | 0 % | sutampa | PVC 0,9; HST 0,9 + 0,05 |
| Lauko durų U·A (žiniaraštis) | 3,99 W/K | 3,99 W/K | 0 % | sutampa | (2,1 + 1,89) × 1,0 |
| Angų žiniaraščio suma | 13 175,17 € | 13 175,17 € | 0 % | sutampa | langai + montavimas + palangės (vidaus = plotis, išorės = plotis + 0,1; HST be palangių) + durys |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Etapas: aplinka (numatytasis sklypas), € | 7 119,9 € | 7 119,75 € | −0 % | sutampa | tvora 104 × 20,5 + vartai 2090 + veja (720 − 76,96) × 3,5 |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 128 109,32 € | 128 120,38 € | 0,01 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 130 030,96 € | 130 042,18 € | 0,01 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |

## Vienaukštis su daliniu rūsiu (`rusys`)

- 1 a. 12 × 8 m (ašimis), aukštis 2,80 m; rūsys po vakarine dalimi 7 × 8 m, aukštis 2,50 m, perdanga 30 cm; sienos 40 cm, pertvaros 12 cm. Stogas – dvišlaitis 40°, karnizas 50 cm. G/b laiptai rūsio koridoriuje, jų anga 3,6 m² – 1 a. prieškambario perdangoje.
- Plotai: rūsio patalpos įeina į naudingąjį plotą (šildomos); prieškambario grindų plotas – be laiptų angos.
- Pamatai: po rūsiu 1 a. išorinės sienos remiasi į rūsio sienas (PAM-05), todėl juostiniai pamatai – tik 18 m (š. 5 + r. 8 + p. 5 m) dalyje be rūsio, gilinami iki įšalo kaip vienaukštyje (20 cm). Iškasa – bent rūsio išorinis kontūras 7,4 × 8,4 m × gylis 3,2 m (aukštas + perdanga + 0,4 m – programos prielaida). Hidroizoliacija – išoriniame rūsio sienų paviršiuje.
- Energija: 1 a. dalis be rūsio (40 m²) – grindys ant grunto (U 0,105 × 0,6) su pamatų mazgu Ψ 0,10 per 18 m; rūsio sienos, grindys ir mazgas – programos duomenimis (0,072; 0,048; Ψ 0,08).
- Frontonų trikampiai – išorinių sienų mūre iki stogo (TK-251, pridėta 2026-12-14; anksčiau buvo tik fasade).
- Kitos prielaidos – kaip l-istriza (PAR-04 × 1,6; viršutinio aukšto sienos + 25 cm; sąramos + 0,5 m; tinkavimas – mūrinių sienų paviršius × 0,5 (T71); STO × 0,75; šiltinimo storiai pagal U(A++)).
- Inžinerija (mep), šviestuvai ir laiptų turėklai (LAI-04) – tik aritmetinė patikra (kiekis × kaina = eilutė).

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
| Rūsio iškasa (PAM-04) | 198,91 m³ | 198,9 m³ | −0,01 % | sutampa | 7,4 × 8,4 × 3,2 |
| Rūsio sienos (PAM-05) | 83,5 m² | 84 m² | 0,6 % | sutampa | 30 × 2,80 − langas 0,5 |
| Rūsio hidroizoliacija (PAM-06) | 87,98 m² | 88,5 m² | 0,59 % | sutampa | išorinis perimetras 31,6 × 2,80 − 0,5 |
| Rūsio grindų plokštė (PAM-07) | 56 m² | 56 m² | 0 % | sutampa | 7 × 8 (ašimis) |
| Rūsio vidinės sienos (SIE-06) | 39,81 m² | 39,8 m² | −0,03 % | sutampa | (7,6 + 2,74 + 7,6) × 2,5 − 3 × 1,68 |
| Perdanga virš rūsio (PER-01) | 52,4 m² | 52,4 m² | 0 % | sutampa | 56 − laiptų anga 3,6 |
| Išorinės sienos (SIE-01) | 134,95 m² | 135 m² | 0,03 % | sutampa | 40 × 3,05 − 16,65 + frontonai 2 × ½ × 8,4 × 4,2 × tg 40° (TK-251: frontonai – mūras; ankstesnis rankinis be jų, nors fasade jie įskaičiuoti) |
| Pertvaros (SIE-05) | 65,97 m² | 66 m² | 0,05 % | sutampa | 26,56 × 2,80 − 5 × 1,68 (ašimis 28 m) |
| Sąramos (SIE-07) | 16 m | 16 m | 0 % | sutampa | Σ (plotis + 0,5) per 9 1 a. angas |
| Augalinio grunto nukasimas (PAR-04) | 154 m² | 154 m² | 0 % | sutampa | round(96 × 1,6) |
| Stogo šlaitai (STO-01) | 164,43 m² | 164,4 m² | −0,02 % | sutampa | 13,4 × 9,4 / cos 40° |
| Latakai (STD-09) | 26,8 m | 26,8 m | 0 % | sutampa | 2 × 13,4 |
| Kraigas (STD-21) | 13,4 m | 13,4 m | 0 % | sutampa | 13,4 |
| Vėjalentės (STD-22) | 24,54 m | 24,5 m | −0,17 % | sutampa | 4 × 4,7 / cos 40° |
| Frontonai | 29,6 m² | 29,6 m² | −0 % | sutampa | 8,4 × 4,2 × tg 40° |
| Fasado tinkas (FAS-01) | 139,83 m² | 139,8 m² | −0,02 % | sutampa | 41,6 × 3,05 − 16,65 + frontonai |
| PVC langai (LAN-01), su rūsio langu | 15,05 m² | 15,05 m² | 0 % | sutampa | 14,55 + 0,5 |
| Lauko metalinės durys (DUR-01) | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Vidaus durys (DUR-04) | 8 vnt | 8 vnt | 0 % | sutampa | 3 rūsyje + 5 1 a. |
| G/b laiptai (LAI-02) | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Grindų pagrindas (GRI-01) | 129,38 m² | 129,2 m² | −0,14 % | sutampa | Σ grynųjų plotų |
| Vinilinės grindys (GRI-04) | 17,02 m² | 17 m² | −0,14 % | sutampa | sporto kambarys |
| GK lubos (LUB-01) | 129,38 m² | 129,2 m² | −0,14 % | sutampa | Σ (rūsio koridoriaus lubose – anga, prieškambario grindyse – anga) |
| Sienų dažymas (SAP-02) | 338,51 m² | 338,4 m² | −0,03 % | sutampa | Σ (grynasis perimetras × aukštis − angos), be vonios |
| Sienų plytelės (SAP-04) | 29,25 m² | 29,3 m² | 0,16 % | sutampa | vonia 11,24 × 2,80 − 2,22 |
| Etapas: paruošiamieji, € | 8 046,5 € | 8 046,5 € | 0 % | sutampa | PAR-01…05 |
| Etapas: pamatai ir rūsys, € | 39 592,36 € | 39 690,2 € | 0,25 % | sutampa | PAM-01 (+gilinimas) + PAM-04…07 + SIE-06 + PER-01 |
| Etapas: sienos ir perdangos, € | 19 937,67 € | 19 941,9 € | 0,02 % | sutampa | SIE-01 + SIE-05 + SIE-07 + lubų g/b perdanga po šaltu stogu PER-01 96 m² × 75 € (V2-E5 įtraukta 2026-12-14) |
| Etapas: stogas be STK, € | 25 889,19 € | 25 884,14 € | −0,02 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + STD-09 + STD-21 + STD-22 + STD-23 4 × 45 (išvadai įtraukti 2026-12-14) |
| Gegnių tūris (STK-01) | 2,21 m³ | 2,21 m³ | 0,06 % | sutampa | 36 gegnės × 6.135 m × 0,05 × 0,20 |
| Etapas: stogas su konstrukcija (STK), € | 28 715,58 € | 28 711,29 € | −0,01 % | sutampa | + gegnės, lotos (šlaitai ÷ 0,33), kontrlotos, plėvelė × 1,1 |
| Etapas: fasadas, € | 11 642,13 € | 11 639,69 € | −0,02 % | sutampa | FAS-01 + SIL-01 (1 sluoksnis) + FAS-06 + išorinės palangės Σ (plotis + 0,1) |
| Etapas: langai ir lauko durys, € | 4 330,64 € | 4 330,65 € | 0 % | sutampa | LAN-01 + LAN-06 + DUR-01 |
| Etapas: vidaus apdaila be elektros ir turėklų, € | 32 040,95 € | 32 025,29 € | −0,05 % | sutampa | grindys, sienos, lubos, plytelės, durys, palangės, laiptai; tinkas – tik mūrinių sienų paviršius × 0,5 (T71; SAP-01 skirtumas TK-705 – 0,4 % etapo) |
| Sienų tinkavimas (SAP-01) | 80,33 m² | 80,4 m² | 0,09 % | sutampa | 0,5 × mūrinių sienų paviršius be angų: 1 a. išorinės + rūsio vidinės SIE-06 (rūsio išorinės – monolitinis g/b, ne mūras). Programa rūsyje tinkuoja g/b išorines sienas (išorinė siena → exterior.structure SIE-01) ir netinkuoja vidinių, nors sąmatoje jos mūrinės SIE-06 (app/js/core/takeoff.js:507–512 wallCode; :143 SIE-06) – TK-705 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Šildomas plotas Ah | 129,38 m² | 129,38 m² | 0 % | sutampa | Σ grynųjų plotų |
| Šildomas tūris V | 357,94 m³ | 357,94 m³ | 0 % | sutampa | rūsys × 2,5 + 1 a. (su laiptų anga 3,6) × 2,8; STR 2.01.02:2016 7 priedo 4 p. – pagal vidinius patalpų matmenis (patikslinta TK-257, buvo 347,86) |
| Sienų U·A (rūsys + 1 a.) | 17,18 W/K | 17,18 W/K | 0 % | sutampa | 83,5 × 0,072 + 107,35 × 0,104 |
| Stogo U·A | 9,57 W/K | 9,57 W/K | 0 % | sutampa | 96 × 1,1 × 0,0906 |
| Grindų U·A (rūsys + 1 a. ant grunto) | 5,21 W/K | 5,21 W/K | 0 % | sutampa | 56 × 0,048 + 40 × 0,105 × 0,6 |
| Pamatų mazgų Ψ·l | 4,2 W/K | 4,2 W/K | 0 % | sutampa | 30 × 0,08 + 18 × 0,10 |
| Langų U·A | 13,55 W/K | 13,55 W/K | 0 % | sutampa | 15,05 × 0,9 |
| Henv | 54,8 W/K | 54,8 W/K | 0 % | sutampa | Σ U·A + Ψ·l + 51,6 × 0,05 |
| Henv(A++) | 55,89 W/K | 55,89 W/K | 0 % | sutampa | tie patys plotai su U(A++) |
| H (Htr + Hve) | 70,22 W/K | 70,22 W/K | 0 % | sutampa | Htr (+0,02·Aenv) + Hve |
| C1 | 0,12  | 0,12  | 0 % | sutampa | mėnesinis balansas |
| Kers | 2,1  | 2,1  | 0 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| C2 | 0,18  | 0,18  | 0 % | sutampa | karštas vanduo, mėnesinis PV paskirstymas |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.118, C2 0.180, Kers 2.10 |
| Betonas C25/30 (juostiniai pamatai be rūsio) žiniaraštyje | 12,42 m³ | 12,42 m³ | 0 % | sutampa | 18 m × 0,69 m³/m (gilinta iki −1,70 kaip sąmatos gilinimo eilutė); programa su rūsiu ima tipinį −1,50 skerspjūvį 0,61 m³/m, o gilinimo eilutės betonas = 0 (app/js/quantities.js:145–148) – TK-704 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Betonas C30/37 (rūsio sienos ir plokštė) žiniaraštyje | 32,08 m³ | 32,2 m³ | 0,39 % | sutampa | 0,25 × 83,5 + 0,20 × 56 |
| Armatūra A500 žiniaraštyje | 3 732,46 kg | 3 746,53 kg | 0,38 % | sutampa | 24 × 18 × (1 + 20/130) + 28 × 83,5 + 16 × 56 |
| Perdangos virš rūsio betonas (D.slabs) | 6,34 m³ | 6,34 m³ | 0 % | sutampa | 52,4 × 0,22 × 0,55 |
| Lubų perdangos betonas (D.slabs) | 11,62 m³ | 11,62 m³ | 0 % | sutampa | 96 × 0,22 × 0,55 |
| Perdangų armatūra (D.slabs) | 371 kg | 371 kg | 0 % | sutampa | (52,4 + 96) × 2,5 |
| Sandūrų betonas žiniaraštyje | 2,23 m³ | 2,23 m³ | 0 % | sutampa | 148,4 × 0,015 |
| Žiedinės sijos armatūra žiniaraštyje | 371 kg | 371 kg | 0 % | sutampa | 148,4 × 2,5 |
| Langų skaičius (žiniaraštis) | 9 vnt | 9 vnt | 0 % | sutampa | 8 + rūsio langas |
| Durų skaičius (žiniaraštis: lauko + vidaus) | 9 vnt | 9 vnt | 0 % | sutampa | 1 + 3 + 5 |
| Langų plotas (žiniaraštis) | 15,05 m² | 15,05 m² | 0 % | sutampa | 14,55 + 0,5 |
| Langų U·A (žiniaraštis) | 13,55 W/K | 13,55 W/K | 0 % | sutampa | 15,05 × 0,9 |
| Lauko durų U·A (žiniaraštis) | 2,52 W/K | 2,52 W/K | 0 % | sutampa | metalinės 2,1 × 1,2 |
| Angų žiniaraščio suma | 6 365,42 € | 6 365,43 € | 0 % | sutampa | langai + montavimas + palangės + DUR-01 + DUR-04 × 8 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | 0 % | sutampa | aritmetinė patikra |
| Etapas: aplinka (numatytasis sklypas), € | 7 015,18 € | 7 015,8 € | 0,01 % | sutampa | tvora 104 × 20,5 + vartai 2090 + veja (720 − 104,16) × 3,5 |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 151 321,02 € | 151 401,31 € | 0,05 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 153 590,84 € | 153 672,33 € | 0,05 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |

## 4. Namas su mansarda (pastogės sienelė 120 cm, dvišlaitis 45°) (`mansarda`)

- Pastogės lubos: h(s) = 120 + s·tg 45° (s – atstumas nuo karnizinės sienos vidinio paviršiaus), ne aukščiau 250 cm sąvarų; riba 1,6 m – s = 40 cm (STR 2.02.01:2004 4.24 p.: žemesnės nei 1,6 m dalys į patalpų plotą neįskaičiuojamos).
- Išorinio mūro, perdangų ir stogo kiekiai – ašių sistemoje (kaip programos sąmatoje): išorinių sienų ilgis ašimis × aukštis (aukštas + perdanga) − angos. Fasadas ir cokolis – išoriniu paviršiumi (TK-102), pertvaros – laisvu ilgiu tarp sienų paviršių (TK-101); šie rankiniai dydžiai perskaičiuoti 2026-12-14 pagal kitų etalonų konvenciją.
- Pastogės mūro aukštis ties išoriniu paviršiumi = stogo apačia = 120 + 30 (lubų sluoksnis) − 40·tg 45° = 110 cm. Frontonai – mūras iki pat stogo (fasadas jiems skaičiuojamas iki stogo, vadinasi, ten yra siena).
- Pertvaros pastogėje skersai karnizų – tik iki nuožulnių lubų (ašies linijoje 100 + y cm, ne daugiau 250 cm).
- Prielaidos iš programos, naudotos ta pačia konstanta: pamatų gilinimas iki įšalo – suapvalinta žemyn iki 10 cm; lotų žingsnis 33 cm, plėvelė ×1,10, gegnės 50×200 kas 80 cm; STO-01 lieka 75 % kainos (STK eilutės atskirai); grunto pataisa grindims 0,6; Ψ pamatams 0,10, angoms 0,05 W/(m·K).
- Energija: C1, C2, Kers, H ir klasė – nepriklausomas STR 2.01.02:2016 2 priedo mėnesinis balansas (_ranka-b.js); stoglangiai – 45° šlaituose, šešėliavimas 0,9 (programos prielaida). Inžinerija, šviestuvai ir turėklai – tik aritmetinė patikra.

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
| Pastogės sienų profilis iki 2,75 m (Attic.extAreas, sienelės + frontonų apačia) | 58,74 m² | 58,74 m² | 0 % | sutampa | karnizinės 2 × 10 × 1,10 + frontonai iki 2,75 m (∫ min(275, 130 + y) dy) − angos |
| Pastogės išorinės sienos su pilnais frontonais | 71,74 m² | 71,7 m² | −0,06 % | sutampa | 2 × 10 × 1,10 + 2 frontonai × 2 × ∫₀⁴⁰⁰ (130 + y) dy − angos 3,06 |
| 1 a. pertvaros | 36,97 m² | 37 m² | 0,07 % | sutampa | laisvas ilgis 15,08 m × 2,8 − durys 5,25 (TK-101; ašimis 16 m) |
| Pastogės pertvaros (iki nuožulnių lubų) | 38,93 m² | 38,9 m² | −0,08 % | sutampa | 2 × ∫₂₀⁷⁸⁰ min(250, 100 + y) dy + 3,74 × 2,5 − durys 5,04 (laisvas ilgis – TK-101) |
| Perdanga po pastoge be laiptų angos | 76,4 m² | 76,4 m² | 0 % | sutampa | 10 × 8 − 1,0 × 3,6 |
| Sąramos | 13,7 m | 13,7 m | 0 % | sutampa | Σ (plotis + 0,5) per 8 išorines angas |
| Juostiniai pamatai | 36 m | 36 m | 0 % | sutampa | išorinių sienų perimetras ašimis (laikančių vidinių nėra) |
| Pamatų gilinimas iki įšalo (€) | 1 023,51 € | 1 024,53 € | 0,1 % | sutampa | žemė −45, padas ≥ 1,2 m žemiau → −165 → −170 (10 cm žingsnis); +20 cm iš 130 cm; 36 m × 168 € × 20/130 |
| Stogo šlaitų plotas | 151,55 m² | 151,5 m² | −0,03 % | sutampa | (10,4 + 1,0)(8,4 + 1,0) / cos 45° |
| Gegnių tūris | 2,13 m³ | 2,13 m³ | 0,14 % | sutampa | 32 gegnės × 6.647 m × 0,05 × 0,2 |
| Vėjalentės | 26,59 m | 26,6 m | 0,05 % | sutampa | 4 × 4,7 / cos 45° |
| Stoglangiai 78×140 | 2 vnt | 2 vnt | 0 % | sutampa | 2 vnt. |
| Pastogės fasadas su frontonais | 73,58 m² | 73,6 m² | 0,03 % | sutampa | išoriniu paviršiumi 22,88 + 53,76 − 3,06 (TK-102; mūras ašimis 22 + 52,8) |
| 1 a. fasadas | 106 m² | 106 m² | 0 % | sutampa | išorinis perimetras 37,6 × 3,1 − 10,56 (TK-102; anksčiau ašimis 36 m) |
| Cokolis | 18,8 m² | 18,8 m² | 0 % | sutampa | išorinis perimetras 37,6 × 0,5 (TK-102; anksčiau ašimis 36 m) |
| Pastogės grindų pagrindas (ir žemose dalyse) | 67,09 m² | 67,1 m² | 0,02 % | sutampa | Σ grynųjų plotų (grindys įrengiamos ir žemiau 1,6 m) |
| Miegamasis 1: lubos su nuožulnomis | 32,45 m² | 32,5 m² | 0,15 % | sutampa | 3,74 × (2 × 1,30 × √2 + 5,0) – nuožulnos nuo vidinio sienos paviršiaus |
| Koridorius: lubos (anga – grindyse) | 16,31 m² | 16,3 m² | −0,08 % | sutampa | 1,88 × 8,677 |
| Svetainė: lubos be laiptų angos | 40,02 m² | 40 m² | −0,06 % | sutampa | 43,62 − 3,6 |
| Miegamasis 1: sienų dažymas iki nuožulnių lubų | 40,48 m² | 40,5 m² | 0,06 % | sutampa | 2 × 2 × ∫₀³⁸⁰ min(250, 120 + s) ds + 2 × 3,74 × 1,2 − angos 3,12 |
| Vonia 2: sienų plytelės iki lubų | 28,63 m² | 28,6 m² | −0,1 % | sutampa | 2 × ∫₀³⁷⁴ min(250, 120 + s) ds + 3,74 × 1,2 + 3,74 × 2,5 − angos 2,22 |
| Svetainė: sienų dažymas | 65,28 m² | 65,3 m² | 0,02 % | sutampa | vidinis perimetras 26,68 × 2,8 − angos 9,42 |
| Svetainė: grindjuostės | 24,98 m | 25 m | 0,08 % | sutampa | vidinis perimetras 26,68 − durų plotis 1,7 |
| Langų plotas (montavimas) | 11,52 m² | 11,52 m² | 0 % | sutampa | 1 a. 8,46 + frontonai 3,06 |
| Vidinės palangės | 8,7 m | 8,7 m | 0 % | sutampa | Σ langų pločių |
| Vidaus durys | 6 vnt | 6 vnt | 0 % | sutampa | 3 + 3 |
| Sąmata: langai ir lauko durys | 4 276,85 € | 4 280,85 € | 0,09 % | sutampa | 580 + rankena 40 + 11,52 × (230 + 54) |
| Sąmata: stogas | 27 873,23 € | 27 886,64 € | 0,05 % | sutampa | Σ kiekis × kaina (STO-01 × 0,75, SIL-04 ×2, STD, STK, stoglangiai, lietvamzdžių išvadai 4 × 45 – pridėti 2026-12-14, ankstesniame rankiniame praleisti) |
| Sąmata: paruošiamieji | 7 975 € | 7 975 € | 0 % | sutampa | PAR-01…05 (PAR-04 = round(80 × 1,6)) |
| Sąmata: pamatai | 7 676,31 € | 7 677,33 € | 0,01 % | sutampa | 36 × 168 × (1 + 20/130) |
| Sąmata: fasadas | 14 358,25 € | 14 359,71 € | 0,01 % | sutampa | FAS-01 (1 a. + pastogė) + SIL-01 (20 → 25 cm) + cokolis + išorinės palangės Σ (plotis + 0,1) |
| Sąmata: vidaus apdaila be elektros ir turėklų | 34 381,12 € | 34 386 € | 0,01 % | sutampa | grindys, dažymas, plytelės, hidroizoliacija, tinkas, lubos (pastogėje su nuožulnomis), grindjuostės, SIL-05, palangės, durys + rankenos, laiptai |
| Sienų dažymas (visos patalpos) | 230,92 m² | 231 m² | 0,04 % | sutampa | 1 a. per × 2,8 − angos; pastogėje sienos iki nuožulnių lubų (∫ min(250, 120 + s) ds) |
| Sienų plytelės (abi vonios) | 58,06 m² | 58 m² | −0,1 % | sutampa | 11,24 × 2,8 − 2,04 + vonia 2 28,63 |
| Hidroizoliacija (abi vonios) | 28,88 m² | 28,9 m² | 0,07 % | sutampa | grindys + perimetras × 0,3 |
| Lubos (visos patalpos) | 148,32 m² | 148,1 m² | −0,15 % | sutampa | 1 a. grindų plotai (svetainėje − anga) + pastogės lubos su nuožulnomis |
| Grindjuostės (visos) | 89,74 m | 89,9 m | 0,18 % | sutampa | grynieji perimetrai − durų pločiai (be plytelių patalpų) |
| Sienų tinkavimas (T71) | 60,39 m² | 60,4 m² | 0,01 % | sutampa | 0,5 × mūrinių sienų vidinis paviršius be angų (pastogėje karnizinės 1,2 m + frontonų profilis). Programa mūrinę dalį ima pagal patalpos ašinio kontūro kraštinių ILGIŲ santykį ir taiko visam sienų plotui, todėl pastogėje (žemos 1,2 m sienelės, aukštos pertvaros) tinkuojamas plotas pervertintas: miegamasis 1 13,5 vs 12,4, koridorius 3,4 vs 2,3 (app/js/core/takeoff.js:563–564 wallA × PL.frac × PS) – TK-706 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Sąmata: aplinka (sklypas 20 × 20 m be tvoros) | 1 203,66 € | 1 205,05 € | 0,12 % | sutampa | veja (400 − 87,36) × 3,5 |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 118 654,17 € | 118 675,31 € | 0,02 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 120 433,98 € | 120 455,44 € | 0,02 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
| Sąmata: sienos ir perdangos | 20 909,75 € | 20 904,73 € | −0,02 % | sutampa | SIE-01 (1 a. + pastogė su frontonais) × 55 + pertvaros × 40 + perdanga 76,4 × 75 + sąramos × 54 |
| Sienos U (25 cm EPS) | 0,1 W/(m²K) | 0,1 W/(m²K) | 0 % | sutampa | 1 / (1/0,125 − 0,20/0,031 + 0,25/0,031) |
| Stogo U (40 cm) | 0,09 W/(m²K) | 0,09 W/(m²K) | 0 % | sutampa | 1 / (1/0,12 − 0,30/0,037 + 0,40/0,037) |
| Gaublys: sienos | 160,28 m² | 160,28 m² | −0 % | sutampa | 1 a. 101,04 + pastogė (22 + frontonai iki 2,8 m − 3,06) |
| Gaublys: pastogės stogas (nuožulnos + sąvaros) | 90,24 m² | 89,89 m² | −0,39 % | sutampa | 10 × (2 × 1,5 × √2 + 5,0) − stoglangiai 2,18 |
| Gaublys: langai ir stoglangiai | 13,7 m² | 13,7 m² | 0 % | sutampa | 11,52 + 2,18 |
| Henv = Σ U·A + Ψ | 49,09 W/K | 49,06 W/K | −0,07 % | sutampa | sienos, stogas, grindys × 0,6, langai 0,75, stoglangiai 1,1, durys 1,0, pamatai 36 × 0,10, angos × 0,05 |
| Šildomas plotas Ap (su dalimis žemiau 1,6 m) | 138,24 m² | 138,24 m² | 0 % | sutampa | Σ grynųjų plotų (be laiptų angos) su < 1,6 m dalimis: STR 2.01.02:2016 7 priedo 3 p. – „apskaičiuojamas pagal vidinius pastato matmenis … visų šildomų pastato patalpų grindų plotų suma“, 1,6 m ribos nėra (patikslinta TK-257, buvo 130,75 – naudingasis plotas) |
| Šildomas tūris (pastogėje – po nuožulnomis) | 360,12 m³ | 360,03 m³ | −0,03 % | sutampa | 1 a. 71,15 × 2,8 + pastogė ∫ lubų aukščio × ilgio |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |
| Henv(A++) | 51,95 W/K | 51,92 W/K | −0,07 % | sutampa | tie patys plotai su U(A++): 0,11 / 0,10 / 0,12 × 0,6 / langai ir stoglangiai 0,8 / durys 1,2; Ψ |
| H = Htr (Σ U·A + Ψ·l + 0,02·Aenv) + Hve | 63,81 W/K | 63,77 W/K | −0,06 % | sutampa | Htr 53.56 + Hve 10.25 (rekuperacija 0,8, n50 0,6) |
| C1 (mėnesinis balansas) | 0,1  | 0,1  | −0,05 % | sutampa | STR 2.01.02:2016 2 priedas; stoglangiai – 45° šlaituose (š. ir p.), šešėliavimas 0,9 |
| C2 (karštas vanduo) | 0,16  | 0,16  | −0,06 % | sutampa | mėnesinis PV paskirstymas |
| Kers | 2,23  | 2,23  | 0,04 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.104 < 0,30, C2 0.164 ≤ 0,70, Kers 2.23 > 1, Henv 49.1 ≤ 52.0 |
| Juostinių pamatų betonas (pamatų modelis) | 24,84 m³ | 24,84 m³ | −0 % | sutampa | 36 × (0,40 × 1,20 + 0,70 × 0,30) |
| Betonas C25/30 žiniaraštyje | 24,84 m³ | 24,84 m³ | −0 % | sutampa | = pamatų tūris |
| Armatūra A500 žiniaraštyje | 996,92 kg | 997,06 kg | 0,01 % | sutampa | 24 × 36 × (1 + 20/130) |
| Perdangos po pastoge betonas (D.slabs) | 9,24 m³ | 9,24 m³ | 0 % | sutampa | 76,4 × 0,22 × 0,55 |
| Perdangos po pastoge armatūra (D.slabs) | 191 kg | 191 kg | 0 % | sutampa | 76,4 × 2,5 |
| Sandūrų betonas žiniaraštyje | 1,15 m³ | 1,15 m³ | 0 % | sutampa | 76,4 × 0,015 |
| Langų skaičius (žiniaraštis, be stoglangių) | 7 vnt | 7 vnt | 0 % | sutampa | 4 + 3 |
| Durų skaičius (žiniaraštis) | 7 vnt | 7 vnt | 0 % | sutampa | 1 + 6 |
| Langų plotas (žiniaraštis) | 11,52 m² | 11,52 m² | 0 % | sutampa | 8,46 + 3,06 |
| Langų U·A (žiniaraštis) | 8,64 W/K | 8,64 W/K | 0 % | sutampa | PVC A++ 0,75 × 11,52 |
| Langų ir stoglangių U·A (energija) | 11,04 W/K | 11,04 W/K | 0 % | sutampa | 11,52 × 0,75 + 2,18 × 1,1 |
| Angų žiniaraščio suma | 6 047,83 € | 6 075,83 € | 0,46 % | sutampa | langai (230 + 54) + palangės + durys + rankenos 7 × 40 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |

## 5. Vieno aukšto namas su L virtuve, sala ir spintomis (`l-virtuve`)

- Virtuvės modulių kainos – KAT-VIR eilučių sumos (kat-data.js) + montavimas pagal kitchen.js; stalviršis – VIR-02 150 €/m × tikras ilgis (kampe gylis 62 cm skaičiuojamas kartą).
- 90 cm apatinė spintelė: KAT 90 cm spintelės nėra, todėl laikoma programos paties nurodytas įvertis 80 cm × 1,12 (129 € + 25 € montavimas).
- Virtuvės kaina pagal ARCHITEKTURA-v2 E1 („viena kaina“): virtuvės planuotojo suma = sąmatos eilučių su tais daiktais suma = rankinė suma.
- Elektros taškai: plane (inžinerijos pasiūlymas + vartotojo įdėtos 3 rozetės ir 2 šviestuvai) = sąmatos eilutėse (rozetės ELE-02, montavimas ELE-48).
- Vienintelio aukšto sienos aukštis – aukštas + 25 cm (programos prielaida); frontonų trikampiai (pagrindas 9,4 m, 35°) – fasade ir mūre. Fasadas – išorinio paviršiaus perimetru (TK-102), pertvaros – laisvu ilgiu (TK-101); perskaičiuota 2026-12-14 pagal kitų etalonų konvenciją.
- Energija: stogo gaubtas = perdanga po šaltu stogu × 1,1 (programos įvardyta prielaida), grindys × 0,6 grunto pataisa, Ψ pamatams 0,10, angoms 0,05.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Virtuvės grynasis plotas | 27,21 m² | 27,21 m² | 0 % | sutampa | 5,74 × 4,74 |
| Drabužinės grynasis plotas | 3,53 m² | 3,53 m² | 0 % | sutampa | 1,88 × 1,88 |
| Naudingasis plotas | 96,23 m² | 96,23 m² | 0 % | sutampa | Σ 7 patalpų |
| Gyvenamasis plotas | 55,18 m² | 55,18 m² | 0 % | sutampa | svetainė + 2 miegamieji |
| Pagalbinis plotas | 41,04 m² | 41,04 m² | 0 % | sutampa | virtuvė, drabužinė, vonia, prieškambaris |
| Statybinis plotas | 116,56 m² | 116,56 m² | 0 % | sutampa | 12,4 × 9,4 |
| Išorinės sienos be frontonų (SIE-01 − frontonų plotas) | 108,78 m² | 108,76 m² | −0,01 % | sutampa | 42 × 2,95 − angos 15,12 (TK-251 ištaisius SIE-01 su frontonais – tikrinama dalis be jų) |
| Išorinės sienos su frontonais | 139,72 m² | 139,7 m² | −0,01 % | sutampa | + 2 × 4,7² × tg 35° |
| Pertvaros | 69,2 m² | 69,2 m² | 0 % | sutampa | laisvas ilgis 29,44 m × 2,7 − durys 10,29 (TK-101; ašimis būtų 31 m) |
| Lubų perdanga po šaltu stogu | 108 m² | 108 m² | 0 % | sutampa | 12 × 9 (ašimis) |
| T77: numatytoji lubų perdanga po dvišlaičiu stogu (be slabType) | "PER-01"  | "PER-01"  | – | sutampa | savininko sprendimas T77: g/b plokštė (PER-01) |
| T77: medinės lubos tik pasirinkus (slabType PER-02) | "PER-02"  | "PER-02"  | – | sutampa | pasirinktinai – PER-02 |
| Sąramos | 13,5 m | 13,5 m | 0 % | sutampa | Σ (plotis + 0,5) |
| Juostiniai pamatai | 42 m | 42 m | 0 % | sutampa | perimetras ašimis |
| Stogo šlaitų plotas | 170,13 m² | 170,1 m² | −0,02 % | sutampa | 13,4 × 10,4 / cos 35° |
| Fasadas su frontonais | 144,44 m² | 144,4 m² | −0,02 % | sutampa | išorinis perimetras 43,6 × 2,95 − 15,12 + frontonai 30,93 (TK-102; anksčiau ašimis 42 m) |
| Langų plotas | 13,02 m² | 13,02 m² | 0 % | sutampa | Σ 6 langų |
| Vidinės palangės | 9 m | 9 m | 0 % | sutampa | Σ langų pločių |
| Vidaus durys | 6 vnt | 6 vnt | 0 % | sutampa | 6 vnt. |
| Virtuvės grindų plytelės | 27,21 m² | 27,2 m² | −0,03 % | sutampa | = grynasis plotas |
| Virtuvės sienų dažymas | 51,7 m² | 51,7 m² | −0 % | sutampa | vidinis perimetras 20,96 × 2,7 − angos 4,89 |
| Stalviršių ilgis (L + sala) | 8,72 m | 8,72 m | 0 % | sutampa | (360 + 330 − 62) + 244 cm |
| Virtuvės modulių skaičius | 21 vnt | 21 vnt | 0 % | sutampa | 13 apatinių/aukštų + 5 viršutinės + 4 salos |
| Virtuvės kaina (planuotojas) | 7 471,2 € | 7 471,2 € | 0 % | sutampa | Σ modulių (KAT dalys + montavimas) + stalviršiai 8,72 m × 150 |
| Virtuvės kaina sąmatoje (eilutės su virtuvės daiktais) | 7 471,2 € | 7 471,2 € | 0 % | sutampa | ta pati suma |
| Viena kaina: planuotojas − sąmata | 0 € | 0 € | 0 % | sutampa | 0 |
| Salos 90 cm apatinė spintelė | 169,4 € | 169,4 € | 0 % | sutampa | KAT-VIR-009 115 × 1,12 ≈ 129 + 25 |
| Buitinė technika ir plautuvė (moduliai) | 3 806 € | 3 806 € | 0 % | sutampa | kaitlentė, indaplovė, plautuvė, orkaitė + MW, šaldytuvas, gartraukis |
| Spintos (BAL-03) | 1 747,63 € | 1 747,63 € | −0 % | sutampa | 2 m × 310 + 2,5 m × 310 × 1,25 |
| Baro kėdės | 303,6 € | 303,6 € | 0 % | sutampa | 4 × 69 |
| Sąmata: baldai ir įranga | 9 522,43 € | 9 522,42 € | −0 % | sutampa | virtuvė + kėdės + spintos |
| Rozetės: plane (pasiūlymas + 3 įdėtos) − sąmatoje | 0 vnt | 0 vnt | 0 % | sutampa | 0 |
| Vartotojo rozetės ir šviestuvai plane | 5 vnt | 5 vnt | 0 % | sutampa | 3 rozetės + 2 pakabinami |
| Elektros taškai: plane − sąmatoje (ELE-48) | 0 vnt | 0 vnt | 0 % | sutampa | 0 |
| Pakabinami šviestuvai (ELE-04 × 1,6) | 316,8 € | 316,8 € | 0 % | sutampa | 2 × 90 × 1,6 |
| Sąmata: langai ir lauko durys | 4 749,45 € | 4 749,45 € | 0 % | sutampa | 580 + 40 + 13,02 × 284 |
| Sąmata: sienos ir perdangos | 21 209,38 € | 21 208,55 € | −0 % | sutampa | (108,78 + 30,93) × 55 + 73,41 × 40 + 13,5 × 54 + perdanga 108 × 75 |
| Gaublys: sienos | 110,88 m² | 110,88 m² | 0 % | sutampa | 42 × 3,0 − 15,12 |
| Gaublys: perdanga po šaltu stogu | 118,8 m² | 118,8 m² | 0 % | sutampa | 108 × 1,1 |
| Henv = Σ U·A + Ψ | 47,24 W/K | 47,24 W/K | 0 % | sutampa | sienos 0,104, stogas 0,0906, grindys 0,105 × 0,6, langai 0,75, durys 1,0, Ψ |
| Šildomas plotas | 96,23 m² | 96,23 m² | 0 % | sutampa | = naudingasis |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |
| Šildomas tūris | 259,81 m³ | 259,81 m³ | 0 % | sutampa | naudingasis plotas × 2,70 |
| Henv(A++) | 51,06 W/K | 51,06 W/K | 0 % | sutampa | tie patys plotai su U(A++) |
| H = Htr (Σ U·A + Ψ·l + 0,02·Aenv) + Hve | 59,45 W/K | 59,45 W/K | 0 % | sutampa | Htr 52.22 + Hve 7.23 |
| C1 (mėnesinis balansas) | 0,1  | 0,1  | 0 % | sutampa | STR 2.01.02:2016 2 priedas (_ranka-b.js) |
| C2 (karštas vanduo) | 0,15  | 0,15  | 0 % | sutampa | mėnesinis PV paskirstymas |
| Kers | 2,41  | 2,41  | −0 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.101, C2 0.155, Kers 2.41, Henv 47.2 ≤ 51.1 |
| Sienų dažymas (visos patalpos) | 210,6 m² | 210,6 m² | −0 % | sutampa | Σ (grynasis perimetras × 2,70 − angos), be vonios |
| Vonios sienų plytelės | 17,87 m² | 17,9 m² | 0,18 % | sutampa | 7,24 × 2,70 − durys 1,68 |
| Sienų tinkavimas (T71) | 43,47 m² | 43,5 m² | 0,07 % | sutampa | 0,5 × išorinių mūrinių sienų vidinis paviršius be TŲ sienų angų. Programa: (visų sienų plotas − VISOS angos, ir vidaus durys GK pertvarose) × mūrinių kraštinių ilgio dalis × 0,5 – pvz. prieškambaris 1,9 vs 1,49, svetainė 11,8 vs 11,2 (app/js/core/takeoff.js:563–564) – TK-706 ištaisyta 2026-12-14 (buvo žinomas radinys; dabar programa = rankinis) |
| Grindjuostės | 53,5 m | 53,6 m | 0,19 % | sutampa | svetainė, miegamieji, drabužinė: perimetras − durų pločiai |
| Sąmata: vidaus apdaila be elektros | 22 190,92 € | 22 190,13 € | −0 % | sutampa | grindys, sienos, tinkas, lubos, plytelės, SIL-05, palangės, durys + rankenos |
| Sąmata: paruošiamieji | 8 098,75 € | 8 098,75 € | 0 % | sutampa | PAR-01…05 (PAR-04 = round(108 × 1,6)) |
| Sąmata: pamatai | 8 955,69 € | 8 956,89 € | 0,01 % | sutampa | 42 × 168 × (1 + 20/130) |
| Sąmata: fasadas | 11 964,98 € | 11 962,41 € | −0,02 % | sutampa | FAS-01 + SIL-01 + cokolis 43,6 × 0,5 + išorinės palangės |
| Sąmata: stogas | 29 672,14 € | 29 672,53 € | 0 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + latakai 26,8 + kraigas 13,4 + vėjalentės 4 × 5,2 / cos 35° + STD-23 4 + STK (gegnės 50×200 kas 80 cm, lotos, kontrlotos, plėvelė) |
| Sąmata: aplinka (sklypas 22 × 21 m be tvoros) | 1 329,94 € | 1 328,25 € | −0,13 % | sutampa | veja (462 − 116,56) × 3,5 |
| Betonas C25/30 žiniaraštyje (pamatai) | 28,98 m³ | 28,98 m³ | −0 % | sutampa | 42 × (0,40 × 1,20 + 0,70 × 0,30) |
| Armatūra A500 žiniaraštyje | 1 163,08 kg | 1 163,23 kg | 0,01 % | sutampa | 24 × 42 × (1 + 20/130) |
| Lubų perdangos betonas (D.slabs) | 13,07 m³ | 13,07 m³ | 0 % | sutampa | 108 × 0,22 × 0,55 |
| Lubų perdangos armatūra (D.slabs) | 270 kg | 270 kg | 0 % | sutampa | 108 × 2,5 |
| Sandūrų betonas žiniaraštyje | 1,62 m³ | 1,62 m³ | 0 % | sutampa | 108 × 0,015 |
| Langų skaičius (žiniaraštis) | 6 vnt | 6 vnt | 0 % | sutampa | 6 |
| Durų skaičius (žiniaraštis) | 7 vnt | 7 vnt | 0 % | sutampa | 1 + 6 |
| Langų plotas (žiniaraštis) | 13,02 m² | 13,02 m² | 0 % | sutampa | Σ 6 langų |
| Langų U·A (žiniaraštis) | 9,77 W/K | 9,77 W/K | 0 % | sutampa | PVC A++ 0,75 × 13,02 |
| Lauko durų U·A (žiniaraštis) | 2,1 W/K | 2,1 W/K | 0 % | sutampa | 2,1 × 1,0 |
| Angų žiniaraščio suma | 6 559,17 € | 6 559,17 € | 0 % | sutampa | langai (230 + 54) + palangės + durys + rankenos 7 × 40 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 117 693,68 € | 117 689,39 € | −0 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 119 459,09 € | 119 454,73 € | −0 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |

## 6. Namas sklype: tvora, dangos, baseinas, šlaitas (`sklypas`)

- Tvoros stulpai: kiekvienai tiesiai atkarpai tarp kampų ir vartų kraštų – ⌈ilgis / 2,5 m⌉ tarpų, bendri galai skaičiuojami kartą.
- Dangų pagrindų storiai (automobilių 8 + 5 + 30 cm, pėsčiųjų 6 + 5 + 20 cm), terasos sijų žingsnis 40 cm ir poliai kas 1,5 m, baseino iškasa gylis + 0,3 m – programos prielaidos (core/site.js), naudotos tos pačios. Kainos – kainų lapo skyrius „Aplinka“ (TVR, DNG, TER, BAS, AUG kodai; po V2-E8).
- Veja = sklypo plotas − užstatymo plotas (išorinis sienų kontūras 10,4 × 8,4) − kietosios dangos ir baseinas.
- Žemės darbai – programos reljefo modelio prielaidos (aikštelė 1,2 m, lygis −15 cm, šlaitelis 60 + 1,6·dz, atraminė sienelė kai dz > 30 cm), bet integruota analitiškai. Po namu su juostiniais pamatais žemė virš −45 cm (grindų pagrindo) nukasama (TK-262 ištaisyta – anksčiau programa tai skaičiavo tik plokštei).
- Pamatų gilinimo nereikia: visur aplink namą aikštelė −15 cm, padas −150 ≤ −15 − 120.

| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |
|---|---:|---:|---:|---|---|
| Naudingasis plotas | 71,21 m² | 71,21 m² | −0 % | sutampa | 5,74×7,6 + 3,74×4,24 + 1,88×3,24 + 1,74×3,24 |
| Užstatymo plotas | 87,36 m² | 87,36 m² | 0 % | sutampa | 10,4 × 8,4 |
| Sklypo plotas | 750 m² | 750 m² | 0 % | sutampa | 25 × 30 |
| Terasa (atskirai) | 21 m² | 21 m² | 0 % | sutampa | 6 × 3,5 |
| Išorinės sienos (be frontonų) | 95,07 m² | 95,1 m² | 0,03 % | sutampa | 36 × 3,05 − 14,73 (TK-251: SIE-01 dabar su frontonais – tikrinama dalis be jų) |
| Langų plotas | 12,63 m² | 12,63 m² | 0 % | sutampa | HST 5,52 + 3 × 2,25 + 0,36 |
| Tvora be vartų | 105 m | 105 m | 0 % | sutampa | 110 − 4 − 1 |
| Tvoros stulpai | 46 vnt | 46 vnt | 0 % | sutampa | (6+12+10+12+2) + 1 + 2 + 1 |
| Stumdomi vartai | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Vartai su pamatu ir automatika | 2 299 € | 2 299 € | 0 % | sutampa | 1200 + 400 + 490 |
| Varteliai | 1 vnt | 1 vnt | 0 % | sutampa | 1 |
| Trinkelių dangos (įvažiavimas + aikštelė) | 53 m² | 53 m² | 0 % | sutampa | 28 + 25 |
| Trinkelių pagrindas | 53 m² | 53 m² | 0 % | sutampa | 28 + 25 |
| Dangų ir baseino iškasa | 77,39 m³ | 77,39 m³ | 0 % | sutampa | 28 × 0,43 + 25 × 0,31 + 32 × 1,8 |
| Skaldos pagrindas | 13,4 m³ | 13,4 m³ | 0 % | sutampa | 28 × 0,3 + 25 × 0,2 |
| Smėlio sluoksnis | 2,65 m³ | 2,65 m³ | −0 % | sutampa | 53 × 0,05 |
| Bortai | 43 m | 43 m | 0 % | sutampa | 23 + 20 |
| Medinė terasa | 21 m² | 21 m² | 0 % | sutampa | 6 × 3,5 |
| Terasos sijos | 52,5 m | 52,5 m | 0 % | sutampa | 21 / 0,4 |
| Terasos poliai | 20 vnt | 20 vnt | 0 % | sutampa | (⌈6 / 1,5⌉ + 1)(⌈3,5 / 1,5⌉ + 1) = 5 × 4 |
| Baseinas | 1 kompl. | 1 kompl. | 0 % | sutampa | 1 |
| Baseino gaminys pagal pasirinktą tipą (betoninis) | "betoninis"  | "betoninis"  | – | sutampa | cfg.type = concrete → sąmatos eilutė „Baseinas (betoninis)“ (TK-264 ištaisyta 2026-12-14; anksčiau visada kompozitinis BAS-01) |
| Betoninio baseino kaina (TK-264) | 27 500 € | 27 500 € | 0 % | sutampa | kompozitinis BAS-01 20 000 € / 0,8 = 25 000 € (prielaida – tikslinama: betoninio baseino kainos lape nėra; senoji logika kompozitinis = 0,8 × betoninio) |
| Baseino vonia (dugnas + sienos) | 68 m² | 68 m² | 0 % | sutampa | 32 + 24 × 1,5 |
| Baseino kraštas | 24 m | 24 m | 0 % | sutampa | 2 × (8 + 4) |
| Likusio sklypo veja | 556,64 m² | 557 m² | 0,06 % | sutampa | 750 − 87,36 − 106 (TK-260 ištaisyta) |
| Medžio sodinimo duobė | 0,38 m³ | 0,38 m³ | −1,04 % | sutampa | 0,8 × 0,8 × 0,6 (programa apvalina iki 0,01 m³) |
| Mulčias aplink medį | 1,13 m² | 1,13 m² | −0,09 % | sutampa | π × 0,6² |
| Sąmata: aplinka | 41 770,66 € | 41 772,04 € | 0 % | sutampa | tvora 105 × 20,5 + vartai 2090 + varteliai 200 + terasa 21 × 67 + poliai 20 × 10 + trinkelės 53 × (27 + 25) + bortai 43 × 15 + iškasa 77,39 × 24 + medis 80 + mulčias + veja × 3,5 + betoninis baseinas 25 000 (TK-264; iki 2026-12-14 rankinis klaidingai ėmė kompozitinio 20 000) |
| Iškasa šlaite (aikštelė be namo pėdsako) | 14,74 m³ | 14,74 m³ | −0,02 % | sutampa | 1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai 2 × 0,345 |
| Iškasa sąmatoje (APL-ZEM-01, paruošiamieji; B8 – PAM-04 tik rūsiui) | 44,53 m³ | 44,5 m³ | −0,08 % | sutampa | aikštelė 14,74 + po namu iki −45 cm 49,80 |
| Užpylimas | 0 m³ | 0 m³ | 0 % | sutampa | aikštelė tik žeminama |
| Atraminių sienelių ilgis | 22,6 m | 22,6 m | −0 % | sutampa | 12,8 + 2 × 4,9 (kol dz > 30 cm) |
| Atraminių sienelių plotas (su 0,3 m pagrindu) | 18,76 m² | 18,8 m² | 0,19 % | sutampa | 12,8 × 0,894 + 2 × ∫₋₁₄₀³⁵⁰ (dz + 30) dy |
| Didžiausias sienelės aukštis | 0,59 m | 0,59 m | 0 % | sutampa | dz(−140) = 59,4 cm |
| Pamatų gilinimas iki įšalo | 0 € | 0 € | 0 % | sutampa | nereikia |
| Henv = Σ U·A + Ψ | 40,34 W/K | 40,34 W/K | −0 % | sutampa | sienos, stogas (80 × 1,1), grindys × 0,6, langai 0,75 / HST 0,80, durys 1,0, Ψ |
| Energinė klasė (tikslas) | "A++"  | "A++"  | – | sutampa | U ≤ U(A++), rekuperacija, šilumos siurblys, 3 kW SE |
| Šildomas tūris | 199,39 m³ | 199,39 m³ | −0 % | sutampa | naudingasis plotas × 2,80 |
| Henv(A++) | 43,24 W/K | 43,24 W/K | 0 % | sutampa | tie patys plotai su U(A++) |
| H = Htr (Σ U·A + Ψ·l + 0,02·Aenv) + Hve | 49,55 W/K | 49,55 W/K | 0 % | sutampa | Htr 44.13 + Hve 5.42 |
| C1 (mėnesinis balansas) | 0,09  | 0,09  | 0 % | sutampa | STR 2.01.02:2016 2 priedas (_ranka-b.js) |
| C2 (karštas vanduo) | 0,14  | 0,14  | 0 % | sutampa | mėnesinis PV paskirstymas |
| Kers | 2,63  | 2,63  | 0 % | sutampa | aplinkos šiluma + PV / tinklo elektra |
| Energinė klasė pagal rankinius C1, C2, Kers, Henv | "A++"  | "A++"  | – | sutampa | C1 0.094, C2 0.140, Kers 2.63, Henv 40.3 ≤ 43.2 |
| Pertvaros (SIE-05) | 33,89 m² | 33,9 m² | 0,02 % | sutampa | laisvas ilgis 14,58 m × 2,8 − durys 3 × 1,68 − 1,89 |
| Išorinės sienos su frontonais (SIE-01) | 119,77 m² | 119,8 m² | 0,02 % | sutampa | 36 × 3,05 − 14,73 + 2 × 4,2² × tg 35° |
| Fasadas su frontonais (FAS-01) | 124,65 m² | 124,7 m² | 0,04 % | sutampa | išorinis perimetras 37,6 × 3,05 − 14,73 + 24,70 |
| Sienų dažymas | 124,3 m² | 124,3 m² | 0 % | sutampa | Σ (grynasis perimetras × 2,8 − angos), be vonios |
| Sienų tinkavimas (T71) | 37,67 m² | 37,6 m² | −0,19 % | sutampa | 0,5 × išorinių mūrinių sienų vidinis paviršius be angų |
| Vonios sienų plytelės | 23,06 m² | 23,1 m² | 0,16 % | sutampa | 10,24 × 2,8 − langas 0,36 − 3 durys |
| Sąmata: paruošiamieji (su žemės darbais šlaite) | 8 783,29 € | 8 782,68 € | −0,01 % | sutampa | PAR-01…05 + APL-ZEM-01 (14,74 + 49,80) × 24 (B8: kodas pakeistas iš PAM-04, kaina ta pati 24 €/m³) |
| Sąmata: pamatai ir atraminės sienelės | 10 780,84 € | 10 788,8 € | 0,07 % | sutampa | PAM-01 36 × 168 (gilinti nereikia) + PAM-08 18,8 × 130 |
| Sąmata: sienos ir perdangos | 16 020,72 € | 16 022,6 € | 0,01 % | sutampa | SIE-01 su frontonais × 55 + SIE-05 × 40 + SIE-07 × 54 + lubų perdanga 80 × 75 |
| Sąmata: stogas | 23 060,7 € | 23 061,57 € | 0 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + latakai + kraigas + vėjalentės + STD-23 4 + STK |
| Sąmata: langai ir lauko durys | 8 200,25 € | 8 200,27 € | 0 % | sutampa | DUR-02 + rankena 40 + HST 5,52 × (610 × 230 ÷ 185 + 60) + PVC A++ 7,11 × 230 + montavimas 12,63 × 54 (TK-311: HST PVC A++ profilis – medžiagos × rėmų kainų santykis; buvo 5,52 × 670 – 6 635,72 €) |
| Sąmata: fasadas | 10 258,07 € | 10 261,47 € | 0,03 % | sutampa | FAS-01 + SIL-01 + cokolis 18,8 + išorinės palangės 5,5 m |
| Sąmata: vidaus apdaila be elektros | 16 502,23 € | 16 501,1 € | −0,01 % | sutampa | grindys, sienos, tinkas, lubos, plytelės, SIL-05, palangės, durys + rankenos |
| Betonas C25/30 žiniaraštyje (pamatai, be gilinimo) | 21,96 m³ | 21,96 m³ | −0 % | sutampa | 36 × (0,40 × 1,00 + 0,70 × 0,30): padas −1,50 (aikštelė −0,15, įšalas 1,2 m) |
| Armatūra A500 žiniaraštyje | 864 kg | 864 kg | 0 % | sutampa | 24 kg/m × 36 m |
| Lubų perdangos betonas (D.slabs) | 9,68 m³ | 9,68 m³ | 0 % | sutampa | 80 × 0,22 × 0,55 |
| Lubų perdangos armatūra (D.slabs) | 200 kg | 200 kg | 0 % | sutampa | 80 × 2,5 |
| Langų skaičius (žiniaraštis) | 5 vnt | 5 vnt | 0 % | sutampa | HST + 4 |
| Durų skaičius (žiniaraštis) | 5 vnt | 5 vnt | 0 % | sutampa | 1 + 4 |
| Langų plotas (žiniaraštis) | 12,63 m² | 12,63 m² | 0 % | sutampa | 5,52 + 7,11 |
| Langų U·A (žiniaraštis) | 9,75 W/K | 9,75 W/K | 0 % | sutampa | 7,11 × 0,75 + HST 5,52 × 0,80 |
| Angų žiniaraščio suma | 9 355,25 € | 9 355,27 € | 0 % | sutampa | langai + montavimas + palangės + durys + rankenos 5 × 40 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | ∞ | sutampa | aritmetinė patikra |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 135 376,75 € | 135 390,52 € | 0,01 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 137 407,4 € | 137 421,38 € | 0,01 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
