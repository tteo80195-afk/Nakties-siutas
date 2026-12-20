# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas

Sugeneruota 2026-12-20 22:17 UTC (`node tests/etalonai.js`). Riba – 1 % (jei nenurodyta kitaip).

**Suvestinė:** 71 sutampa, 0 žinomų radinių (laukia taisymo; riba 0), 2 naujų nukrypimų.

**10 didžiausių nukrypimų pagal € poveikį** (programa − rankinis; kiekiams – × programos vieneto kaina):

| Projektas | Dydis | Poveikis, € | Būsena | Savininkas |
|---|---|---:|---|---|
| sklypas | Sąmata: paruošiamieji (su žemės darbais šlaite) | −360 | **KLAIDA** | – |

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
| Vartai su pamatu ir automatika | 2 090 € | 2 090 € | 0 % | sutampa | 1200 + 400 + 490 |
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
| Betoninio baseino kaina (TK-264) | 25 000 € | 25 000 € | 0 % | sutampa | kompozitinis BAS-01 20 000 € / 0,8 = 25 000 € (prielaida – tikslinama: betoninio baseino kainos lape nėra; senoji logika kompozitinis = 0,8 × betoninio) |
| Baseino vonia (dugnas + sienos) | 68 m² | 68 m² | 0 % | sutampa | 32 + 24 × 1,5 |
| Baseino kraštas | 24 m | 24 m | 0 % | sutampa | 2 × (8 + 4) |
| Likusio sklypo veja | 556,64 m² | 557 m² | 0,06 % | sutampa | 750 − 87,36 − 106 (TK-260 ištaisyta) |
| Medžio sodinimo duobė | 0,38 m³ | 0,38 m³ | −1,04 % | sutampa | 0,8 × 0,8 × 0,6 (programa apvalina iki 0,01 m³) |
| Mulčias aplink medį | 1,13 m² | 1,13 m² | −0,09 % | sutampa | π × 0,6² |
| Sąmata: aplinka | 37 761,33 € | 37 762,59 € | 0 % | sutampa | tvora 105 × 20,5 + vartai 2090 + varteliai 200 + terasa 21 × 67 + poliai 20 × 10 + trinkelės 53 × (27 + 25) + bortai 43 × 15 + iškasa 77,39 × 24 + medis 80 + mulčias + veja × 3,5 + betoninis baseinas 25 000 (TK-264; iki 2026-12-14 rankinis klaidingai ėmė kompozitinio 20 000) |
| Iškasa šlaite (aikštelė be namo pėdsako) | 14,74 m³ | 14,74 m³ | −0,02 % | sutampa | 1280·∫₋₁₄₀⁸⁵⁰ dz − 1040·∫₋₂₀⁸²⁰ dz + šlaiteliai 2 × 0,345 |
| Iškasa sąmatoje (APL-ZEM-01, paruošiamieji; B8 – PAM-04 tik rūsiui) | 64,53 m³ | 42,7 m³ | −33,83 % | **KLAIDA** | aikštelė 14,74 + po namu iki −45 cm 49,80 |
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
| Sąmata: paruošiamieji (su žemės darbais šlaite) | 8 314,81 € | 7 954,55 € | −4,33 % | **KLAIDA** | PAR-01…05 + APL-ZEM-01 (14,74 + 49,80) × 24 (B8: kodas pakeistas iš PAM-04, kaina ta pati 24 €/m³) |
| Sąmata: pamatai ir atraminės sienelės | 8 487,29 € | 8 492 € | 0,06 % | sutampa | PAM-01 36 × 168 (gilinti nereikia) + PAM-08 18,8 × 130 |
| Sąmata: sienos ir perdangos | 14 564,29 € | 14 566 € | 0,01 % | sutampa | SIE-01 su frontonais × 55 + SIE-05 × 40 + SIE-07 × 54 + lubų perdanga 80 × 75 |
| Sąmata: stogas | 21 202,81 € | 21 203,75 € | 0 % | sutampa | STO-01 × 0,75 + SIL-04 × 2 + STD-01 + latakai + kraigas + vėjalentės + STD-23 4 + STK |
| Sąmata: langai ir lauko durys | 7 454,77 € | 7 454,78 € | 0 % | sutampa | DUR-02 + rankena 40 + HST 5,52 × (610 × 230 ÷ 185 + 60) + PVC A++ 7,11 × 230 + montavimas 12,63 × 54 (TK-311: HST PVC A++ profilis – medžiagos × rėmų kainų santykis; buvo 5,52 × 670 – 6 635,72 €) |
| Sąmata: fasadas | 9 424,52 € | 9 427,61 € | 0,03 % | sutampa | FAS-01 + SIL-01 + cokolis 18,8 + išorinės palangės 5,5 m |
| Sąmata: vidaus apdaila be elektros | 15 032,63 € | 15 031,6 € | −0,01 % | sutampa | grindys, sienos, tinkas, lubos, plytelės, SIL-05, palangės, durys + rankenos |
| Betonas C25/30 žiniaraštyje (pamatai, be gilinimo) | 21,96 m³ | 21,96 m³ | −0 % | sutampa | 36 × (0,40 × 1,00 + 0,70 × 0,30): padas −1,50 (aikštelė −0,15, įšalas 1,2 m) |
| Armatūra A500 žiniaraštyje | 864 kg | 864 kg | 0 % | sutampa | 24 kg/m × 36 m |
| Lubų perdangos betonas (D.slabs) | 9,68 m³ | 9,68 m³ | 0 % | sutampa | 80 × 0,22 × 0,55 |
| Lubų perdangos armatūra (D.slabs) | 200 kg | 200 kg | 0 % | sutampa | 80 × 2,5 |
| Langų skaičius (žiniaraštis) | 5 vnt | 5 vnt | 0 % | sutampa | HST + 4 |
| Durų skaičius (žiniaraštis) | 5 vnt | 5 vnt | 0 % | sutampa | 1 + 4 |
| Langų plotas (žiniaraštis) | 12,63 m² | 12,63 m² | 0 % | sutampa | 5,52 + 7,11 |
| Langų U·A (žiniaraštis) | 9,75 W/K | 9,75 W/K | 0 % | sutampa | 7,11 × 0,75 + HST 5,52 × 0,80 |
| Angų žiniaraščio suma | 8 634,37 € | 8 634,38 € | 0 % | sutampa | langai + montavimas + palangės + durys + rankenos 5 × 40 |
| Aritmetinė patikra: žiniaraštis − sąmatos angų eilutės | 0 € | 0 € | 0 % | sutampa | aritmetinė patikra |
| Aritmetinė patikra: inžinerija, šviestuvai, turėklai – kiekis × kaina = eilutė | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra (kiekiai NEperskaičiuoti nepriklausomai): Σ (kiekis × (m + d) × daugiklis − eilutės suma) |
| Aritmetinė patikra: Σ etapų (be priedų) = tarpinė suma | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
| Tarpinė suma E.base.total (be aritmetiškai tikrinamų eilučių) | 122 242,45 € | 121 892,87 € | −0,29 % | sutampa | Σ rankinių etapų sumų (paruošiamieji … aplinka); inžinerija, šviestuvai ir turėklai atimti iš abiejų pusių |
| Sąmatos suma E.total (be grafiko priedų BRA/SIL ir aritmetinių eilučių) | 124 076,09 € | 123 721,27 € | −0,29 % | sutampa | rankinė tarpinė suma × (1 + 1 % darbų, kurių nėra sąmatoje (grafiko etapas M13) + 0,5 % tarpinis sandarumo bandymas n50); programos pusėje atimtos aritmetinės eilutės × 1,015 ir grafiko priedai BRA/SIL |
| Aritmetinė patikra: E.total = E.base.total + priedų eilutės | 0 € | −0 € | ∞ | sutampa | aritmetinė patikra |
