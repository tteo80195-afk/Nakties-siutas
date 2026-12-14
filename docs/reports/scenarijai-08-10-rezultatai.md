# Testuotojo scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“

Sugeneruota: 2026-12-14 12:33 · `node tests/scenarijai-08-10.js` (Playwright, programinis WebGL, laisvas prievadas).
Veiksmai atliekami tikrais pelės paspaudimais, tempimais ir klaviatūra; N.* naudojama tik būsenai perskaityti ir plano vaizdo masteliui nustatyti (vartotojas tą padarytų ratuku).

**Rezultatas: SCN-10 – NEPAVYKO, SCN-08 – NEPAVYKO.**

## SCN-10: 50 mišrių žingsnių → 50 × Ctrl+Z → 50 × Ctrl+Y / Ctrl+Shift+Z

Po kiekvieno žingsnio įrašoma būsena: projekto JSON (be _rev, updated, sim), 2D plane nupieštų kambarių ir angų ID, 3D scenos tinklų skaičius ir gaubiamoji dėžė, sąmatos suma.
Po kiekvieno atšaukimo k tikrinama, kad visa tai lygu būsenai prieš atšaukiamą žingsnį (S[50−k]), o istorijos „dabartinė“ būsena sutampa su projektu (kitaip kitas veiksmas įrašytų fantominį žingsnį) ir rodomas aukštas egzistuoja.
Atšaukimo metu naujokas vieną kartą spusteli vėl atsiradusį 2 aukštą – tolesni atšaukimai jį pašalina.

| Patikra | Rezultatas |
|---|---|
| Žingsnių | 50 |
| Kiekvienas žingsnis – lygiai vienas istorijos įrašas | **ne** |
| Po 50 atšaukimų projektas = pradinis (JSON) | taip |
| Po 50 pakartojimų projektas = galutinis (JSON) | taip |
| Atšaukimai, kur JSON / 2D / 3D / sąmata / aukštas nesutapo | 41 iš 50 |
| Pakartojimai, kur nesutapo | 16 iš 50 |
| „Atšaukti“ neaktyvus po 50 atšaukimų | taip |
| Garažas sukūrė atskirą stogą tame pačiame žingsnyje, atšaukimas pašalina abu | taip (stogų 0 → 1) |
| Klaidų konsolėje | 0 |
| Laikas | 50 žingsnių 119 s, viskas 214 s |

| # | Žingsnis | Įrašų istorijoje | Aukštų | Stogų | Sąmata, T |
|---|---|---|---|---|---|
| 1 | Kambarys: svetainė 6×5 m (tempiant) | 1 | 1 | 0 | 62 895 |
| 2 | Kambarys: virtuvė | 1 | 1 | 0 | 83 521 |
| 3 | Kambarys: miegamasis | 1 | 1 | 0 | 101 904 |
| 4 | Kambarys: koridorius | 1 | 1 | 0 | 107 386 |
| 5 | Kambarys: vonia | 1 | 1 | 0 | 112 703 |
| 6 | Kambarys: antras miegamasis | 1 | 1 | 0 | 117 352 |
| 7 | Pertvara svetainėje (2 spustelėjimai, Esc) | 1 | 1 | 0 | 117 625 |
| 8 | Lauko durys koridoriuje | 1 | 1 | 0 | 118 275 |
| 9 | Durys miegamasis–koridorius | 1 | 1 | 0 | 118 277 |
| 10 | Durys koridorius–vonia | 1 | 1 | 0 | 118 326 |
| 11 | Durys svetainė–virtuvė | 1 | 1 | 0 | 118 307 |
| 12 | Langas svetainėje (šiaurė) | 1 | 1 | 0 | 118 988 |
| 13 | Langas virtuvėje | 1 | 1 | 0 | 119 441 |
| 14 | Langas miegamajame (vakarai) | 1 | 1 | 0 | 119 924 |
| 15 | Langas antrame miegamajame (rytai) | 1 | 1 | 0 | 120 170 |
| 16 | Baldas: sofa | 1 | 1 | 0 | 120 675 |
| 17 | Baldas: lova | 1 | 1 | 0 | 121 613 |
| 18 | Pasukti sofą (R) | 1 | 1 | 0 | 121 624 |
| 19 | Ištrinti lovą (Delete) | 1 | 1 | 0 | 120 686 |
| 20 | Pervadinti svetainę | 1 | 1 | 0 | 120 686 |
| 21 | Kambario tipas: miegamasis → vaikų | 1 | 1 | 0 | 120 567 |
| 22 | Patraukti sieną tarp svetainės ir virtuvės | 1 | 1 | 0 | 120 556 |
| 23 | Kopijuoti sofą (Ctrl+D) | 1 | 1 | 0 | 121 047 |
| 24 | Lango plotis 160 cm (skydelyje) | 1 | 1 | 0 | 121 066 |
| 25 | Langas – pertempti | 1 | 1 | 0 | 121 071 |
| 26 | Garažas 4×6 m (automatinis garažo stogas) | 1 | 1 | 1 | 138 337 |
| 27 | Garažo vartai | 1 | 1 | 1 | 138 873 |
| 28 | + aukštas (kopijuoti kontūrą) | 1 | 2 | 1 | 195 207 |
| 29 | 2 aukšte padalinti patalpą | 1 | 2 | 1 | 197 350 |
| 30 | Laiptai 1 aukšte (koridoriuje) | 1 | 2 | 1 | 201 364 |
| 31 | Stogas: keturšlaitis | 1 | 2 | 1 | 196 987 |
| 32 | Stogas: mansardinis | 1 | 2 | 1 | 210 045 |
| 33 | Stogo nuolydis (→ klavišas) | 1 | 2 | 1 | 210 045 |
| 34 | Stogo danga – page.waitForSelector: Timeout 10000ms exceeded. | 0 | 2 | 1 | 210 045 |
| 35 | Fasadas – page.waitForSelector: Timeout 10000ms exceeded. | 0 | 2 | 1 | 210 045 |
| 36 | Langų rėmų spalva | 1 | 2 | 1 | 210 045 |
| 37 | Cokolio spalva | 1 | 2 | 1 | 210 045 |
| 38 | Pamatai (sąrašas) | 1 | 2 | 1 | 215 163 |
| 39 | Sklypo plotis 32 m | 1 | 2 | 1 | 215 420 |
| 40 | Sklypo gylis 36 m | 1 | 2 | 1 | 218 952 |
| 41 | Tvora | 1 | 2 | 1 | 213 997 |
| 42 | Šiaurės kryptis (→ klavišas) | 1 | 2 | 1 | 213 997 |
| 43 | Terasa (zona tempiant) | 1 | 2 | 1 | 215 326 |
| 44 | Grindys svetainėje | 2 | 2 | 1 | 215 392 |
| 45 | Sienų spalva visam aukštui | 1 | 2 | 1 | 215 392 |
| 46 | Vonios plytelės iki 1,2 m | 1 | 2 | 1 | 214 956 |
| 47 | + rūsys (pradėti tuščią) | 1 | 3 | 1 | 214 956 |
| 48 | Ištrinti tuščią rūsį (dešinysis pelės klavišas) | 1 | 2 | 1 | 214 956 |
| 49 | Ištrinti 2 aukštą (dialogas „Ištrinti“) | 1 | 1 | 1 | 157 896 |
| 50 | Kambarys: WC prie garažo | 1 | 1 | 1 | 167 961 |

Nesutapimai:

- atšaukimas 8 („Terasa (zona tempiant)“): {"est":215326,"d3":86,"bb":"-209.00,-0.50,-207.00,223.00,9.96,229.00","lvl":1} ≠ {"est":213997,"d3":85,"bb":"-209.00,-0.50,-207.00,223.00,9.96,229.00","lvl":0}
- atšaukimas 9 („Šiaurės kryptis (→ klavišas)“): {"est":213997,"d3":85,"bb":"-209.00,-0.50,-207.00,223.00,9.96,229.00","lvl":1} ≠ {"est":213997,"d3":85,"bb":"-209.00,-0.50,-207.00,223.00,9.96,229.00","lvl":0}
- atšaukimas 10 („Tvora“): {"est":213997,"d3":85,"bb":"-209.00,-0.50,-207.00,223.00,9.96,229.00","lvl":1} ≠ {"est":218952,"d3":87,"bb":"-209.00,-0.55,-207.00,223.00,9.96,229.00","lvl":0}
- atšaukimas 11 („Sklypo gylis 36 m“): {"est":218952,"d3":87,"bb":"-209.00,-0.55,-207.00,223.00,9.96,229.00","lvl":1} ≠ {"est":215420,"d3":87,"bb":"-209.00,-0.55,-207.00,223.00,9.96,217.00","lvl":0}
- atšaukimas 12 („Sklypo plotis 32 m“): {"est":215420,"d3":87,"bb":"-209.00,-0.55,-207.00,223.00,9.96,217.00","lvl":1} ≠ {"est":215163,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 13 („Pamatai (sąrašas)“): {"est":215163,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":1} ≠ {"est":210045,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 14 („Cokolio spalva“): {"est":210045,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":1} ≠ {"est":210045,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 15 („Langų rėmų spalva“): {"est":210045,"d3":87,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":1} ≠ {"est":210045,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 17 („Stogo danga“): {"est":210045,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":1} ≠ {"est":210045,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 18 („Stogo nuolydis (→ klavišas)“): {"est":196987,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,10.68,217.00","lvl":1} ≠ {"est":210045,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,9.96,217.00","lvl":0}
- atšaukimas 19 („Stogas: mansardinis“): {"est":201364,"d3":92,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":1} ≠ {"est":196987,"d3":91,"bb":"-209.00,-0.55,-207.00,221.00,10.68,217.00","lvl":0}
- atšaukimas 20 („Stogas: keturšlaitis“): {"est":197350,"d3":89,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":1} ≠ {"est":201364,"d3":92,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":0}
- atšaukimas 21 („Laiptai 1 aukšte (koridoriuje)“): {"est":195207,"d3":85,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":1} ≠ {"est":197350,"d3":89,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":1}
- atšaukimas 22 („2 aukšte padalinti patalpą“): {"est":138873,"d3":79,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":195207,"d3":85,"bb":"-209.00,-0.55,-207.00,221.00,11.38,217.00","lvl":1}
- atšaukimas 23 („+ aukštas (kopijuoti kontūrą)“): {"est":138337,"d3":77,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":138873,"d3":79,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 24 („Garažo vartai“): {"est":121071,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":138337,"d3":77,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 25 („Garažas 4×6 m (automatinis garažo stogas)“): {"est":121066,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":121071,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 26 („Langas – pertempti“): {"est":121047,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":121066,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 27 („Lango plotis 160 cm (skydelyje)“): {"est":120556,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":121047,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 28 („Kopijuoti sofą (Ctrl+D)“): {"est":120567,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120556,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 29 („Patraukti sieną tarp svetainės ir virtuvės“): {"est":120686,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120567,"d3":74,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 30 („Kambario tipas: miegamasis → vaikų“): {"est":120686,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120686,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 31 („Pervadinti svetainę“): {"est":121624,"d3":78,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120686,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 32 („Ištrinti lovą (Delete)“): {"est":121613,"d3":78,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":121624,"d3":78,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 33 („Pasukti sofą (R)“): {"est":120675,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":121613,"d3":78,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 34 („Baldas: lova“): {"est":120170,"d3":71,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120675,"d3":73,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 35 („Baldas: sofa“): {"est":119924,"d3":65,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":120170,"d3":71,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 36 („Langas antrame miegamajame (rytai)“): {"est":119441,"d3":59,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":119924,"d3":65,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 37 („Langas miegamajame (vakarai)“): {"est":118988,"d3":53,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":119441,"d3":59,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 38 („Langas virtuvėje“): {"est":118307,"d3":47,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":118988,"d3":53,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 39 („Langas svetainėje (šiaurė)“): {"est":118326,"d3":45,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":118307,"d3":47,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 40 („Durys svetainė–virtuvė“): {"est":118277,"d3":43,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":118326,"d3":45,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 41 („Durys koridorius–vonia“): {"est":118275,"d3":41,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":118277,"d3":43,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 42 („Durys miegamasis–koridorius“): {"est":117625,"d3":36,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":118275,"d3":41,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 43 („Lauko durys koridoriuje“): {"est":117352,"d3":36,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0} ≠ {"est":117625,"d3":36,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 44 („Pertvara svetainėje (2 spustelėjimai, Esc)“): {"est":112703,"d3":33,"bb":"-209.00,-0.55,-207.00,221.00,6.98,217.00","lvl":0} ≠ {"est":117352,"d3":36,"bb":"-209.00,-0.55,-207.00,221.00,6.63,217.00","lvl":0}
- atšaukimas 45 („Kambarys: antras miegamasis“): {"est":107386,"d3":29,"bb":"-209.00,-0.55,-207.00,221.00,6.98,217.00","lvl":0} ≠ {"est":112703,"d3":33,"bb":"-209.00,-0.55,-207.00,221.00,6.98,217.00","lvl":0}
- atšaukimas 46 („Kambarys: vonia“): {"est":101904,"d3":26,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0} ≠ {"est":107386,"d3":29,"bb":"-209.00,-0.55,-207.00,221.00,6.98,217.00","lvl":0}
- atšaukimas 47 („Kambarys: koridorius“): {"est":83521,"d3":22,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0} ≠ {"est":101904,"d3":26,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0}
- atšaukimas 48 („Kambarys: miegamasis“): {"est":62895,"d3":18,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0} ≠ {"est":83521,"d3":22,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0}
- atšaukimas 49 („Kambarys: virtuvė“): {"est":0,"d3":4,"bb":"-209.00,-0.55,-207.00,221.00,1.20,217.00","lvl":0} ≠ {"est":62895,"d3":18,"bb":"-209.00,-0.55,-207.00,221.00,5.23,217.00","lvl":0}
- pakartojimas 34 („Stogo danga“)
- pakartojimas 35 („Fasadas“)
- pakartojimas 36 („Langų rėmų spalva“)
- pakartojimas 37 („Cokolio spalva“)
- pakartojimas 38 („Pamatai (sąrašas)“)
- pakartojimas 39 („Sklypo plotis 32 m“)
- pakartojimas 40 („Sklypo gylis 36 m“)
- pakartojimas 41 („Tvora“)
- pakartojimas 42 („Šiaurės kryptis (→ klavišas)“)
- pakartojimas 43 („Terasa (zona tempiant)“)
- pakartojimas 44 („Grindys svetainėje“)
- pakartojimas 45 („Sienų spalva visam aukštui“)
- pakartojimas 46 („Vonios plytelės iki 1,2 m“)
- pakartojimas 47 („+ rūsys (pradėti tuščią)“)
- pakartojimas 48 („Ištrinti tuščią rūsį (dešinysis pelės klavišas)“)
- pakartojimas 49 („Ištrinti 2 aukštą (dialogas „Ištrinti“)“)

Ekrano nuotraukos: scn10-galutine.png (po 50 žingsnių), scn10-po-pakartojimu.png (po 50 atšaukimų ir 50 pakartojimų – turi būti tas pats).

## SCN-08: mažas namas nuo nulio (naujokas)

Naujokas pradeda tuščią projektą ir „Pagal dydį“ režimu nubraižo 5 patalpas; jei tipas atspėtas ne taip – pataiso skydelyje. Tada seka normų pranešimus, kol klaidų nelieka. Iš viso **37 veiksmai**, 48 s.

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
| Sąmata už m² – protinga (1 100–3 500 T/m²) | OK | 96 375 T / 50.5 m² = 1910 T/m² (skydelyje 1910) |
| A++ patikra: klasė rodoma, jei ne A++ – klaida su paaiškinimu | OK | klasė A+: Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – A+ klasės: atsinaujinančios energijos per mažai: Kers = |
| A++ pasiekiama mygtukais „Taikyti“, klaida dingsta | OK | A+ → A++ (Pridėti ~3 kW saulės elektrinę) |
| Po A++ patobulinimų sąmata už m² vis dar protinga | OK | 1946 T/m² (+1 822 T) |
| Galutiniame projekte normų klaidų nėra | OK |  |
| Visi normų pranešimai turi pavadinimą, paaiškinimą ir patarimą (be undefined/NaN) | OK |  |
| UI elementai nesidengia (17 būsenos) | **NEPAVYKO** | išorė – stogas: skydelio mygtukai dengiasi: „Betoninės čerpės – grafi“ ir „Plokščias stogas“, skydelio mygtukai dengiasi: „Betoninės čerpės – raudo“ ir „Plokščias stogas“, skydelio mygtukai dengiasi: „Betoninės čerpės – rudos“ ir „Terasa ant stogo“ / planas 1280×720: įrankiai išlenda už plano ribų / tuščias planas 1280×720: įrankiai išlenda už plano ribų |
| Konsolėje klaidų nėra | OK |  |

Sąmata: 96 375 T, naudingasis plotas 50.5 m², statybinis 64.8 m² → **1 910 T/m²**; po A++ patobulinimų 1 946 T/m². Stogas: gable, 16 190 T.
Energinė klasė: A+ → A++ (Pridėti ~3 kW saulės elektrinę).

Galutiniai normų pranešimai (įspėjimai ir patarimai):

- [patarimas] Tik rytų ar vakarų saulė — Gyvenamųjų kambarių ir miegamųjų langai žiūri tik į rytus ar vakarus – saulė bus tik rytais ar vakarais. Bent vienoje gyvenamojoje patalpoje rekomenduojama tiesioginė saulė iš pietryčių–pietvakarių (insoliacija). → Pridėkite langą pietų pusėje svetainėje ar miegamajame arba nurodykite tikrąją šiaurės kryptį (dabar laikoma, kad šiaurė – plano viršus).
- [patarimas] Įėjimo prieinamumas — Įėjimo durų slenkstis ~45 cm virš žemės – reikės 3 pakopų (iki 17 cm). Neįgaliojo vežimėliui ar vaikiškam vežimui patogu be laiptų: pandusas su nuolydžiu ne didesniu kaip 1:12 (STR 2.03.01) būtų ~5,4 m ilgio. → Planuokite ~5,4 m pandusą arba žemesnį cokolį (šiltinta pamatų plokštė leidžia ~15–20 cm).
- [patarimas] Nepatikrinta: perdangos klojimo kryptis nenurodyta – priimta trumpesnė (6,4 m) — Nepatikrinta: lubų perdanga virš 1 aukšto (po stogu) – klojimo kryptis modelyje nenurodyta, todėl tarpatramis tikrintas trumpesne kryptimi (~6,4 m ≤ 7,2 m). Kita kryptimi tarpatramis ~8,2 m viršija ribą 7,2 m (kanalinės g/b plokštės, 220 mm): jei plokštės ar sijos klojamos ilgesne kryptimi, reikia papildomų atramų. → Patikrinti konstruktoriui: nurodykite perdangos klojimo kryptį (plokštės ar sijos – trumpesne kryptimi) perdangos plane.

UI dengimosi patikra (plūduriuojančios kortelės, plano sluoksnis, 3D, skydelis, pranešimas, skydelio mygtukai, horizontalus slinkimas):

| Būsena | Elementų | Dengiasi |
|---|---|---|
| tuščias planas | 10 | — |
| kambarys pažymėtas | 9 | — |
| miegamasis pažymėtas, normų pranešimai | 10 | — |
| durų įrankis | 9 | — |
| baldų katalogas | 9 | — |
| sąmata | 7 | — |
| normų skydelis | 7 | — |
| išorė – sklypas | 10 | — |
| išorė – stogas | 10 | skydelio mygtukai dengiasi: „Betoninės čerpės – grafi“ ir „Plokščias stogas“; skydelio mygtukai dengiasi: „Betoninės čerpės – raudo“ ir „Plokščias stogas“; skydelio mygtukai dengiasi: „Betoninės čerpės – rudos“ ir „Terasa ant stogo“ |
| apdaila | 9 | — |
| planas (pabaiga) | 9 | — |
| planas 1280×720 | 9 | įrankiai išlenda už plano ribų |
| sąmata 1280×720 | 7 | — |
| planas 1024×768 | 9 | — |
| sąmata 1024×768 | 7 | — |
| tuščias planas 1280×720 | 10 | įrankiai išlenda už plano ribų |
| tuščias planas 1024×768 | 10 | — |

Ekrano nuotraukos: scn08-1-normos-kambarys.png, scn08-2-langai.png, scn08-3-samata.png, scn08-4-normos.png, scn08-5-planas.png, scn08-6-1280.png, scn08-7-tuscias-1280.png.

