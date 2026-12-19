# Testuotojo scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“

Sugeneruota: 2026-12-19 12:03 · `node tests/scenarijai-08-10.js` (Playwright, programinis WebGL, laisvas prievadas).
Veiksmai atliekami tikrais pelės paspaudimais, tempimais ir klaviatūra; N.* naudojama tik būsenai perskaityti ir plano vaizdo masteliui nustatyti (vartotojas tą padarytų ratuku).

**Rezultatas: SCN-10 – OK, SCN-08 – NEPAVYKO.**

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
| Garažas sukūrė atskirą stogą tame pačiame žingsnyje, atšaukimas pašalina abu | taip (stogų 0 → 1) |
| Klaidų konsolėje | 0 |
| Laikas | 50 žingsnių 130 s, viskas 283 s |

| # | Žingsnis | Įrašų istorijoje | Aukštų | Stogų | Sąmata, T |
|---|---|---|---|---|---|
| 1 | Kambarys: svetainė 6×5 m (tempiant) | 1 | 1 | 0 | 62 811 |
| 2 | Kambarys: virtuvė | 1 | 1 | 0 | 83 206 |
| 3 | Kambarys: miegamasis | 1 | 1 | 0 | 101 546 |
| 4 | Kambarys: koridorius | 1 | 1 | 0 | 107 187 |
| 5 | Kambarys: vonia | 1 | 1 | 0 | 112 420 |
| 6 | Kambarys: antras miegamasis | 1 | 1 | 0 | 117 076 |
| 7 | Pertvara svetainėje (2 spustelėjimai, Esc) | 1 | 1 | 0 | 117 350 |
| 8 | Lauko durys koridoriuje | 1 | 1 | 0 | 117 992 |
| 9 | Durys miegamasis–koridorius | 1 | 1 | 0 | 118 005 |
| 10 | Durys koridorius–vonia | 1 | 1 | 0 | 118 056 |
| 11 | Durys svetainė–virtuvė | 1 | 1 | 0 | 118 054 |
| 12 | Langas svetainėje (šiaurė) | 1 | 1 | 0 | 118 714 |
| 13 | Langas virtuvėje | 1 | 1 | 0 | 119 153 |
| 14 | Langas miegamajame (vakarai) | 1 | 1 | 0 | 119 622 |
| 15 | Langas antrame miegamajame (rytai) | 1 | 1 | 0 | 119 859 |
| 16 | Baldas: sofa | 1 | 1 | 0 | 120 360 |
| 17 | Baldas: lova | 1 | 1 | 0 | 121 291 |
| 18 | Pasukti sofą (R) | 1 | 1 | 0 | 121 302 |
| 19 | Ištrinti lovą (Delete) | 1 | 1 | 0 | 120 371 |
| 20 | Pervadinti svetainę | 1 | 1 | 0 | 120 371 |
| 21 | Kambario tipas: miegamasis → vaikų | 1 | 1 | 0 | 120 252 |
| 22 | Patraukti sieną tarp svetainės ir virtuvės | 1 | 1 | 0 | 120 242 |
| 23 | Kopijuoti sofą (Ctrl+D) | 1 | 1 | 0 | 120 729 |
| 24 | Lango plotis 160 cm (skydelyje) | 1 | 1 | 0 | 120 750 |
| 25 | Langas – pertempti | 1 | 1 | 0 | 120 755 |
| 26 | Garažas 4×6 m (automatinis garažo stogas) | 1 | 1 | 1 | 137 968 |
| 27 | Garažo vartai | 1 | 1 | 1 | 138 648 |
| 28 | + aukštas (kopijuoti kontūrą) | 1 | 2 | 1 | 195 029 |
| 29 | 2 aukšte padalinti patalpą | 1 | 2 | 1 | 197 167 |
| 30 | Laiptai 1 aukšte (koridoriuje) | 1 | 2 | 1 | 201 186 |
| 31 | Stogas: keturšlaitis | 1 | 2 | 1 | 196 807 |
| 32 | Stogas: mansardinis | 1 | 2 | 1 | 209 859 |
| 33 | Stogo nuolydis (→ klavišas) | 1 | 2 | 1 | 209 859 |
| 34 | Stogo danga | 1 | 2 | 1 | 209 859 |
| 35 | Fasadas | 1 | 2 | 1 | 209 859 |
| 36 | Langų rėmų spalva | 1 | 2 | 1 | 209 859 |
| 37 | Cokolio spalva | 1 | 2 | 1 | 209 859 |
| 38 | Pamatai (sąrašas) | 1 | 2 | 1 | 215 031 |
| 39 | Sklypo plotis 32 m | 1 | 2 | 1 | 215 287 |
| 40 | Sklypo gylis 36 m | 1 | 2 | 1 | 218 639 |
| 41 | Tvora | 1 | 2 | 1 | 213 702 |
| 42 | Šiaurės kryptis (→ klavišas) | 1 | 2 | 1 | 213 702 |
| 43 | Terasa (zona tempiant) | 1 | 2 | 1 | 215 027 |
| 44 | Grindys svetainėje | 1 | 2 | 1 | 215 092 |
| 45 | Sienų spalva visam aukštui | 1 | 2 | 1 | 215 092 |
| 46 | Vonios plytelės iki 1,2 m | 1 | 2 | 1 | 214 661 |
| 47 | + rūsys (pradėti tuščią) | 1 | 3 | 1 | 214 661 |
| 48 | Ištrinti tuščią rūsį (dešinysis pelės klavišas) | 1 | 2 | 1 | 214 661 |
| 49 | Ištrinti 2 aukštą (dialogas „Ištrinti“) | 1 | 1 | 1 | 157 504 |
| 50 | Kambarys: WC prie garažo | 1 | 1 | 1 | 167 646 |

Ekrano nuotraukos: scn10-galutine.png (po 50 žingsnių), scn10-po-pakartojimu.png (po 50 atšaukimų ir 50 pakartojimų – turi būti tas pats).

## SCN-08: mažas namas nuo nulio (naujokas)

Naujokas pradeda tuščią projektą ir „Pagal dydį“ režimu nubraižo 5 patalpas; jei tipas atspėtas ne taip – pataiso skydelyje. Tada seka normų pranešimus, kol klaidų nelieka. Iš viso **37 veiksmai**, 54 s.

| Patalpa | Atspėtas tipas | Reikėjo |
|---|---|---|
| Svetainė 5,2×4,2 m | living („Svetainė“) | living ✓ |
| Virtuvė 3,4×3 m | kitchen („Virtuvė“) | kitchen ✓ |
| Miegamasis 3,4×2,6 m (per mažas) | room („Patalpa“) | bedroom – pataisyta skydelyje |
| WC 1,7×2,6 m | bedroom („Miegamasis 2“) | wc – pataisyta skydelyje |
| Prieškambaris 3,5×2,6 m | wc („WC 2“) | hall – pataisyta skydelyje |

| Patikra | Būsena | Duomenys |
|---|---|---|
| Normos: „Nėra lango“ svetainei, virtuvei, miegamajam | OK | Nėra lango: Svetainė; Nėra lango: Virtuvė; Nėra lango: Miegamasis |
| Normos: „Nėra vonios“ (tik WC be dušo) | OK | Pridėkite vonios kambarį arba dušą WC. |
| Normos: maža patalpa – miegamasis < 9 m² | OK | Miegamasis: plotas turi būti ne mažesnis kaip 9 m², dabar 7,3 m². |
| Normos: WC (4,4 m²) ir virtuvė (10,2 m²) – ne per maži | OK |  |
| Kambario skydelyje – normų pranešimas apie plotą | OK | 7,3 m² / 0 m² langų / 7,3 m² grindų · reikia ≥ 1:8 |
| Padidinus miegamąjį (3,4×3,8 m) įspėjimo nebelieka | OK |  |
| Normos: svetainės langas automatiškai padidintas iki šviesos normos 1:8 (N.Norms.fitWindow) – įspėjimo nėra | OK |  |
| Pataisius langus šviesos pranešimų nebelieka | OK |  |
| Pridėjus dušą „Nėra vonios“ nebelieka | OK |  |
| Namas ~50–60 m², 1 aukštas, 2 kambariai + WC + virtuvė | OK | naudingasis 50.5 m², bendras 64.8 m²; living 19.5, kitchen 8.6, bedroom 11.1, wc 3.4, hall 7.9 |
| Stogas sukurtas automatiškai (3D ir sąmatoje) | OK | tipas gable, 4 3D dalys, stogas 16190 T |
| Sąmata už m² – protinga (1 100–3 500 T/m²) | OK | 95 956 T / 50.5 m² = 1902 T/m² (skydelyje 1902) |
| A++ patikra: klasė rodoma, jei ne A++ – klaida su paaiškinimu | OK | klasė A+: Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – A+ klasės: atsinaujinančios energijos per mažai: Kers = |
| A++ pasiekiama mygtukais „Taikyti“, klaida dingsta | OK | A+ → A++ (Pridėti ~3 kW saulės elektrinę) |
| Po A++ patobulinimų sąmata už m² vis dar protinga | OK | 1938 T/m² (+1 818 T) |
| Galutiniame projekte normų klaidų nėra | OK |  |
| Visi normų pranešimai turi pavadinimą, paaiškinimą ir patarimą (be undefined/NaN) | OK |  |
| UI elementai nesidengia (17 būsenos) | **NEPAVYKO** | tuščias planas: mastelis ∩ tuščio plano kortelė (410 px²) / sąmata: 3D ∩ skydelis (147456 px²) / normų skydelis: 3D ∩ skydelis (147456 px²) / sąmata 1280×720: 3D ∩ skydelis (102312 px²) / tuščias planas 1280×720: mastelis ∩ tuščio plano kortelė (2495 px²) / tuščias planas 1024×768: mastelis ∩ tuščio plano kortelė (3526 px²) |
| Konsolėje klaidų nėra | OK |  |

Sąmata: 95 956 T, naudingasis plotas 50.5 m², statybinis 64.8 m² → **1 902 T/m²**; po A++ patobulinimų 1 938 T/m². Stogas: gable, 16 190 T.
Energinė klasė: A+ → A++ (Pridėti ~3 kW saulės elektrinę).

Galutiniai normų pranešimai (įspėjimai ir patarimai):

- [patarimas] Tik rytų ar vakarų saulė — Gyvenamųjų kambarių ir miegamųjų langai žiūri tik į rytus ar vakarus – saulė bus tik rytais ar vakarais. Bent vienoje gyvenamojoje patalpoje rekomenduojama tiesioginė saulė iš pietryčių–pietvakarių (insoliacija). → Pridėkite langą pietų pusėje svetainėje ar miegamajame arba nurodykite tikrąją šiaurės kryptį (dabar laikoma, kad šiaurė – plano viršus).
- [patarimas] Įėjimo prieinamumas — Įėjimo durų slenkstis ~45 cm virš žemės – reikės 3 pakopų (iki 17 cm). Neįgaliojo vežimėliui ar vaikiškam vežimui patogu be laiptų: pandusas su nuolydžiu ne didesniu kaip 1:12 (STR 2.03.01) būtų ~5,4 m ilgio. → Planuokite ~5,4 m pandusą arba žemesnį cokolį (šiltinta pamatų plokštė leidžia ~15–20 cm).
- [patarimas] Nepatikrinta: perdangos klojimo kryptis nenurodyta – priimta trumpesnė (6,4 m) — Nepatikrinta: lubų perdanga virš 1 aukšto (po stogu) – klojimo kryptis modelyje nenurodyta, todėl tarpatramis tikrintas trumpesne kryptimi (~6,4 m ≤ 7,2 m). Kita kryptimi tarpatramis ~8,2 m viršija ribą 7,2 m (kanalinės g/b plokštės, 220 mm): jei plokštės ar sijos klojamos ilgesne kryptimi, reikia papildomų atramų. → Patikrinti konstruktoriui: nurodykite perdangos klojimo kryptį (plokštės ar sijos – trumpesne kryptimi) perdangos plane.

UI dengimosi patikra (plūduriuojančios kortelės, plano sluoksnis, 3D, skydelis, pranešimas, skydelio mygtukai, horizontalus slinkimas):

| Būsena | Elementų | Dengiasi |
|---|---|---|
| tuščias planas | 10 | mastelis ∩ tuščio plano kortelė (410 px²) |
| kambarys pažymėtas | 9 | — |
| miegamasis pažymėtas, normų pranešimai | 10 | — |
| durų įrankis | 9 | — |
| baldų katalogas | 9 | — |
| sąmata | 7 | 3D ∩ skydelis (147456 px²) |
| normų skydelis | 7 | 3D ∩ skydelis (147456 px²) |
| išorė – sklypas | 10 | — |
| išorė – stogas | 10 | — |
| apdaila | 9 | — |
| planas (pabaiga) | 9 | — |
| planas 1280×720 | 9 | — |
| sąmata 1280×720 | 7 | 3D ∩ skydelis (102312 px²) |
| planas 1024×768 | 9 | — |
| sąmata 1024×768 | 7 | — |
| tuščias planas 1280×720 | 10 | mastelis ∩ tuščio plano kortelė (2495 px²) |
| tuščias planas 1024×768 | 10 | mastelis ∩ tuščio plano kortelė (3526 px²) |

Ekrano nuotraukos: scn08-1-normos-kambarys.png, scn08-2-langai.png, scn08-3-samata.png, scn08-4-normos.png, scn08-5-planas.png, scn08-6-1280.png, scn08-7-tuscias-1280.png.

