# Testuotojo scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“

Sugeneruota: 2026-12-14 02:43 · `node tests/scenarijai-08-10.js` (Playwright, programinis WebGL, laisvas prievadas).
Veiksmai atliekami tikrais pelės paspaudimais, tempimais ir klaviatūra; N.* naudojama tik būsenai perskaityti ir plano vaizdo masteliui nustatyti (vartotojas tą padarytų ratuku).

**Rezultatas: SCN-10 – OK, SCN-08 – OK.**

## SCN-10: 50 mišrių žingsnių → 50 × Ctrl+Z → 50 × Ctrl+Y / Ctrl+Shift+Z

Po kiekvieno žingsnio įrašoma būsena: projekto JSON (be _rev, updated, sim), 2D plane nupieštų kambarių ir angų ID, 3D scenos tinklų skaičius ir gaubiamoji dėžė, sąmatos suma.
Po kiekvieno atšaukimo k tikrinama, kad visa tai lygu būsenai prieš atšaukiamą žingsnį (S[50−k]), o istorijos „dabartinė“ būsena sutampa su projektu (kitaip kitas veiksmas įrašytų fantominį žingsnį) ir rodomas aukštas egzistuoja.
Atšaukimo metu naujokas vieną kartą spusteli vėl atsiradusį 2 aukštą – tolesni atšaukimai jį pašalina.

| Patikra | Rezultatas |
|---|---|
| Žingsnių | 50 |
| Kiekvienas žingsnis – lygiai vienas istorijos įrašas | taip |
| Po 50 atšaukimų projektas = pradinis (JSON) | taip |
| Po 50 pakartojimų projektas = galutinis (JSON) | taip |
| Atšaukimai, kur JSON / 2D / 3D / sąmata / aukštas nesutapo | 0 iš 50 |
| Pakartojimai, kur nesutapo | 0 iš 50 |
| „Atšaukti“ neaktyvus po 50 atšaukimų | taip |
| Garažas sukūrė atskirą stogą tame pačiame žingsnyje, atšaukimas pašalina abu | **ne** (stogų 0 → 0) |
| Klaidų konsolėje | 0 |
| Laikas | 50 žingsnių 153 s, viskas 272 s |

| # | Žingsnis | Įrašų istorijoje | Aukštų | Stogų | Sąmata, T |
|---|---|---|---|---|---|
| 1 | Kambarys: svetainė 6×5 m (tempiant) | 1 | 1 | 0 | 62 288 |
| 2 | Kambarys: virtuvė | 1 | 1 | 0 | 81 552 |
| 3 | Kambarys: miegamasis | 1 | 1 | 0 | 98 815 |
| 4 | Kambarys: koridorius | 1 | 1 | 0 | 106 329 |
| 5 | Kambarys: vonia | 1 | 1 | 0 | 111 673 |
| 6 | Kambarys: antras miegamasis | 1 | 1 | 0 | 113 132 |
| 7 | Pertvara svetainėje (2 spustelėjimai, Esc) | 1 | 1 | 0 | 113 568 |
| 8 | Lauko durys koridoriuje | 1 | 1 | 0 | 114 184 |
| 9 | Durys miegamasis–koridorius | 1 | 1 | 0 | 114 179 |
| 10 | Durys koridorius–vonia | 1 | 1 | 0 | 114 222 |
| 11 | Durys svetainė–virtuvė | 1 | 1 | 0 | 114 192 |
| 12 | Langas svetainėje (šiaurė) | 1 | 1 | 0 | 114 434 |
| 13 | Langas virtuvėje | 1 | 1 | 0 | 114 688 |
| 14 | Langas miegamajame (vakarai) | 1 | 1 | 0 | 114 985 |
| 15 | Langas antrame miegamajame (rytai) | 1 | 1 | 0 | 115 208 |
| 16 | Baldas: sofa | 1 | 1 | 0 | 116 093 |
| 17 | Baldas: lova | 1 | 1 | 0 | 116 996 |
| 18 | Pasukti sofą (R) | 1 | 1 | 0 | 117 007 |
| 19 | Ištrinti lovą (Delete) | 1 | 1 | 0 | 116 104 |
| 20 | Pervadinti svetainę | 1 | 1 | 0 | 116 104 |
| 21 | Kambario tipas: miegamasis → vaikų | 1 | 1 | 0 | 115 991 |
| 22 | Patraukti sieną tarp svetainės ir virtuvės | 1 | 1 | 0 | 115 987 |
| 23 | Kopijuoti sofą (Ctrl+D) | 1 | 1 | 0 | 116 860 |
| 24 | Lango plotis 160 cm (skydelyje) | 1 | 1 | 0 | 117 033 |
| 25 | Langas – pertempti | 1 | 1 | 0 | 117 038 |
| 26 | + aukštas (kopijuoti kontūrą) | 1 | 2 | 0 | 154 413 |
| 27 | 2 aukšte padalinti patalpą | 1 | 2 | 0 | 157 479 |
| 28 | Laiptai 1 aukšte (koridoriuje) | 1 | 2 | 0 | 163 084 |
| 29 | Garažas 4×6 m (automatinis garažo stogas) | 1 | 2 | 0 | 175 518 |
| 30 | Garažo vartai | 1 | 2 | 0 | 176 250 |
| 31 | Stogas: keturšlaitis | 1 | 2 | 0 | 176 179 |
| 32 | Stogas: mansardinis | 1 | 2 | 0 | 183 430 |
| 33 | Stogo nuolydis (→ klavišas) | 1 | 2 | 0 | 183 430 |
| 34 | Stogo danga | 1 | 2 | 0 | 183 430 |
| 35 | Fasadas | 1 | 2 | 0 | 183 430 |
| 36 | Langų rėmų spalva | 1 | 2 | 0 | 183 430 |
| 37 | Cokolio spalva | 1 | 2 | 0 | 183 430 |
| 38 | Pamatai (sąrašas) | 1 | 2 | 0 | 187 624 |
| 39 | Sklypo plotis 32 m | 1 | 2 | 0 | 187 992 |
| 40 | Sklypo gylis 36 m | 1 | 2 | 0 | 192 138 |
| 41 | Tvora | 1 | 2 | 0 | 182 538 |
| 42 | Šiaurės kryptis (→ klavišas) | 1 | 2 | 0 | 182 538 |
| 43 | Terasa (zona tempiant) | 1 | 2 | 0 | 184 044 |
| 44 | Grindys svetainėje | 1 | 2 | 0 | 184 107 |
| 45 | Sienų spalva visam aukštui | 1 | 2 | 0 | 184 107 |
| 46 | Vonios plytelės iki 1,2 m | 1 | 2 | 0 | 183 804 |
| 47 | + rūsys (pradėti tuščią) | 1 | 3 | 0 | 183 804 |
| 48 | Ištrinti tuščią rūsį (dešinysis pelės klavišas) | 1 | 2 | 0 | 183 804 |
| 49 | Ištrinti 2 aukštą (dialogas „Ištrinti“) | 1 | 1 | 0 | 156 549 |
| 50 | Kambarys: WC prie garažo | 1 | 1 | 0 | 163 058 |

Ekrano nuotraukos: scn10-galutine.png (po 50 žingsnių), scn10-po-pakartojimu.png (po 50 atšaukimų ir 50 pakartojimų – turi būti tas pats).

## SCN-08: mažas namas nuo nulio (naujokas)

Naujokas pradeda tuščią projektą ir „Pagal dydį“ režimu nubraižo 5 patalpas; jei tipas atspėtas ne taip – pataiso skydelyje. Tada seka normų pranešimus, kol klaidų nelieka. Iš viso **38 veiksmai**, 78 s.

| Patalpa | Atspėtas tipas | Reikėjo |
|---|---|---|
| Svetainė 5,2×4,2 m | living („Svetainė“) | living ✓ |
| Virtuvė 3,4×3 m | bedroom („Miegamasis“) | kitchen – pataisyta skydelyje |
| Miegamasis 3,4×2,6 m (per mažas) | kitchen („Virtuvė 2“) | bedroom – pataisyta skydelyje |
| WC 1,7×2,6 m | bedroom („Miegamasis 2“) | wc – pataisyta skydelyje |
| Prieškambaris 3,5×2,6 m | wc („WC 2“) | hall – pataisyta skydelyje |

| Patikra | Būsena | Duomenys |
|---|---|---|
| Normos: „Nėra lango“ svetainei, virtuvei, miegamajam | OK | Nėra lango: Svetainė; Nėra lango: Virtuvė; Nėra lango: Miegamasis |
| Normos: „Nėra vonios“ (tik WC be dušo) | OK | Pridėkite vonios kambarį. |
| Normos: maža patalpa – miegamasis < 9 m² | OK | Miegamasis: plotas turi būti ne mažesnis kaip 9 m², dabar 7,3 m². |
| Normos: WC (4,4 m²) ir virtuvė (10,2 m²) – ne per maži | OK |  |
| Kambario skydelyje – normų pranešimas apie plotą | OK | 7,3 m² / 0 m² langų / 7,3 m² grindų · reikia ≥ 1:8 |
| Padidinus miegamąjį (3,4×3,8 m) įspėjimo nebelieka | OK |  |
| Normos: langų ir grindų santykis – svetainei vieno lango per mažai | OK | Per mažai šviesos: Svetainė: Langų plotas 1,3 m² – tik 1:15 grindų ploto. Reikia bent 1:8. → Padidinkite langus arba pridėkite dar vieną: reikia ~2,4 m² langų. / Mažoka šviesos: Miegamasis: Langų plotas 1,3 m² – 1:9 grindų ploto. Rekomenduojama bent 1:8. → Padidinkite langus iki ~1,4 m². |
| Pataisius langus šviesos pranešimų nebelieka | OK |  |
| Pridėjus dušą „Nėra vonios“ nebelieka | OK |  |
| Namas ~50–60 m², 1 aukštas, 2 kambariai + WC + virtuvė | OK | naudingasis 50.5 m², bendras 58.5 m²; living 19.4, kitchen 8.5, bedroom 11.0, wc 3.3, hall 7.9 |
| Stogas sukurtas automatiškai (3D ir sąmatoje) | OK | tipas gable, 4 3D dalys, stogas 16100 T |
| Sąmata už m² – protinga (1 100–3 500 T/m²) | OK | 94 478 T / 50.5 m² = 1872 T/m² (skydelyje 1872) |
| A++ patikra: klasė rodoma, jei ne A++ – klaida su paaiškinimu | OK | klasė A+: Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – A+ klasės: atsinaujinančios energijos per mažai: Kers = |
| A++ pasiekiama mygtukais „Taikyti“, klaida dingsta | OK | A+ → A++ (Pridėti ~3 kW saulės elektrinę) |
| Po A++ patobulinimų sąmata už m² vis dar protinga | OK | 1907 T/m² (+1 770 T) |
| Galutiniame projekte normų klaidų nėra | OK |  |
| Visi normų pranešimai turi pavadinimą, paaiškinimą ir patarimą (be undefined/NaN) | OK |  |
| UI elementai nesidengia (17 būsenos) | OK |  |
| Konsolėje klaidų nėra | OK |  |

Sąmata: 94 478 T, naudingasis plotas 50.5 m², bendras 58.5 m² → **1 872 T/m²**; po A++ patobulinimų 1 907 T/m². Stogas: gable, 16 100 T.
Energinė klasė: A+ → A++ (Pridėti ~3 kW saulės elektrinę).

Galutiniai normų pranešimai (įspėjimai ir patarimai):

- [patarimas] Tik rytų ar vakarų saulė — Gyvenamųjų kambarių ir miegamųjų langai žiūri tik į rytus ar vakarus – saulė bus tik rytais ar vakarais. Bent vienoje gyvenamojoje patalpoje rekomenduojama tiesioginė saulė iš pietryčių–pietvakarių (insoliacija). → Pridėkite langą pietų pusėje svetainėje ar miegamajame arba nurodykite tikrąją šiaurės kryptį (dabar laikoma, kad šiaurė – plano viršus).
- [patarimas] Įėjimo prieinamumas — Įėjimo durų slenkstis ~45 cm virš žemės – reikės 3 pakopų (iki 17 cm). Neįgaliojo vežimėliui ar vaikiškam vežimui patogu be laiptų: pandusas su nuolydžiu ne didesniu kaip 1:12 (STR 2.03.01) būtų ~5,4 m ilgio. → Planuokite ~5,4 m pandusą arba žemesnį cokolį (šiltinta pamatų plokštė leidžia ~15–20 cm).

UI dengimosi patikra (plūduriuojančios kortelės, plano sluoksnis, 3D, skydelis, pranešimas, skydelio mygtukai, horizontalus slinkimas):

| Būsena | Elementų | Dengiasi |
|---|---|---|
| tuščias planas | 10 | — |
| kambarys pažymėtas | 10 | — |
| miegamasis pažymėtas, normų pranešimai | 10 | — |
| durų įrankis | 10 | — |
| baldų katalogas | 9 | — |
| sąmata | 7 | — |
| normų skydelis | 7 | — |
| išorė – sklypas | 10 | — |
| išorė – stogas | 10 | — |
| apdaila | 9 | — |
| planas (pabaiga) | 9 | — |
| planas 1280×720 | 9 | — |
| sąmata 1280×720 | 7 | — |
| planas 1024×768 | 9 | — |
| sąmata 1024×768 | 7 | — |
| tuščias planas 1280×720 | 10 | — |
| tuščias planas 1024×768 | 10 | — |

Ekrano nuotraukos: scn08-1-normos-kambarys.png, scn08-2-langai.png, scn08-3-samata.png, scn08-4-normos.png, scn08-5-planas.png, scn08-6-1280.png, scn08-7-tuscias-1280.png.

