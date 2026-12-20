# E13 – 10 etaloninių namų atkūrimas konfigūratoriuje

KELIONE pradžia: „Etalonas: 10 namų … paprastus atkurti ≥ 95 %, retesnius ≥ 90 % (planas svarbiau už dekorą). Kopijavimo funkcijos nebus – tai tik matas, ką konfigūratorius gali.“

- Projektai: `data/etalonai-10/<nr>-<vardas>.json` (įkeliami kaip bet kuris projektas: `N.App.setProject(N.normalize(json))`).
- Kūrimas: `node tools/etalonai-10.js` – kambariai, langai, durys, laiptai iš aprašų; balkonai, nuovaža, slaptas kambarys, šlaitas, atskiri stogai – per programos API (kaip vartotojas).
- Šaltinių faktai: `data/etalonai-10/saltiniai.json` (šaltiniai – `docs/licencijos.md`, E13 skyrius). Puslapių paveikslėliai ir brėžiniai nenaudoti – tik tekstas, skaičiai ir PDF lentelės.
- Testas: `node tests/p-etalonai-10.js` (0 klaidų įkeliant, be NaN, ribos, % ≥ užfiksuotam `data/etalonai-10/fiksuota.json`); `--write` perrašo fiksuota.json ir `docs/reports/etalonai-10.json` (išsamios dalys).

## Rezultatai (2026-12-20; 8 ir 9 – po E13b „Tuštuma / Pastogė“)

| Nr | Namas | Tipas | Tikslas | Pasiekta | Planas / dekoras | Kas sutampa | Kas trūksta |
|---|---|---|---|---|---|---|---|
| 1 | Zuza 333 | paprastas, 1 a. | 95 | **95,8** ✔ | 94,0 / 100 | gabaritai 12,5×9,7, kambarių sąrašas, dvišlaitis, langai | grynasis plotas +6 % (97,6 / 92,1 m²) – sienų storis prie tų pačių išorės matmenų; kambarių plotų šaltinis nepateikia |
| 2 | Trypolis | paprastas, mansarda | 95 | **94,9** ✗ (−0,1) | 92,9 / 99,7 | gabaritai, visi 12 kambarių, 40°, kalvis 7,92 / 7,98, pusaukštė 1,01, balkonas, garažas tūryje | mansardos plotai: PL skaičiuoja 1,4–2,2 m zoną 50 %, LT (programa) – be dalies < 1,6 m; laiptų anga atimama iš viršutinės „Komunikacja“ (PL ją įskaičiuoja) |
| 3 | Igor Polo | paprastas, 2 a. | 95 | **97,0** ✔ | 95,7 / 100 | L formos planas 13,7×10,7, 2 aukštai, keturšlaitis + atskiras garažo keturšlaitis (`p.roofs`) | garažas 22 m² vs 27 (prielaida); kambarių plotų šaltinis nepateikia |
| 4 | 42477DB | retas, 3 lygiai | 90 | **95,9** ✔ | 96,2 / 95,4 | 3 lygiai, garažas apačioje su vartais, aukštų plotai ±6 %, balkonas, 4:12 | kalvis 12,2 / 10,7 m – vienas vienšlaitis per visą gylį (šaltinyje keli šlaitai 4:12 ir 6:12 skirtingomis kryptimis); gylis 20,83 m nesuderinamas su plotais (tikrintas tik plotis) |
| 5 | Izolda | retas, rūsys + stogo terasa | 90 | **95,4** ✔ | 93,4 / 100 | rūsys su garažu ir vartais, nuovaža, eksploatuojamas stogas, sraigtiniai laiptai į stogą, balkonas | žalias stogas kartu su terasa (vienas stogo tipas), sraigtiniai laiptai lauke prie fasado |
| 6 | 44150TD | retas, šlaitas | 90 | **93,5** ✔ | 92,2 / 96,6 | šlaitas + išėjimas į kiemą (iš gatvės 1 aukštas, iš kiemo 2), aukštų plotai ±6 %, atskiras garažas | balkonas virš šlaito 1 aukšte (`attach` leidžia tik nuo 2 aukšto); kalvis 6,97 / 7,62; puslapis 404 – duomenys iš CSV |
| 7 | 57273HA | retas, apatinis garažas | 90 | **95,6** ✔ | 94,3 / 98,6 | du garažai (305 m², apatinis padalintas ≤ 250 m²), nuovaža į apatinį garažą, šlaitas, 8:12 | vidinė nuovaža (programoje tik lauko); 15′ svetainės lubos (patalpos aukštis ≠ aukšto) |
| 8 | 48308FM | retas, slaptas kambarys | 90 | **94,3** ✔ | 94,1 / 94,8 | slaptas kambarys už knygų lentynos, kabinetas, garažas, lukarnos, pastogės kambarys; E13b: 2 a. – „Pastogė (neįrengta)“ aplink kambarį, stogas dengia 100 %; 9′ patalpoms `r.ceilH` 275 cm (1 a. – 305 cm) | 1 a. plotas 237 / 246 m² (prielaida); poilsio kambarys 55,7 / 61,3 m² – laiptų anga atimama; kalvis 10,5 / 9,75 m; kabineto 11′ – tik iki aukšto (305 cm) |
| 9 | KOGE II | retas, antresolė | 90 | **96,1** ✔ | 95,1 / 98,3 | visi 15 kambarių (±8 %), 30°, užstatymas 105 m², terasa 42 m²; E13b: svetainė per du aukštus – 2 a. „Tuštuma (antresolė)“, koridoriaus pusėje turėklas, stogas dengia 100 % | „Schody“ 0,6 / 3,6 m² (laiptų anga atimama – konvencija); kalvis 9,07 / 9,57 m |
| 10 | 370005SEN | retas, stogo terasa | 90 | **97,8** ✔ | 99,6 / 93,5 | 29,3×14,6, garažas 3 vietų, eksploatuojamas stogas su laiptais, plotai ±1 % | kalvis (parapetas) 4,0 / 4,57 m; vidinė patalpa be lango |

Vidurkis 95,6 % (buvo 94,1 %). Tikslą pasiekė 9 iš 10 (paprasti 2/3, retesni 7/7). Nepasiekė tik Trypolis (−0,1) – mansardos plotų konvencija (PL 1,4–2,2 m zona 50 %) ir laiptų anga. E13b: patalpų tipai „Tuštuma (antresolė)“ ir „Pastogė (neįrengta)“ (`app/js/p-erdves.js`) užpildo viršutinio aukšto kontūrą, todėl stogas dengia visą pastatą, o plotas neįskaičiuojamas – 48308FM 85,8 → 94,3 %, KOGE II 89,1 → 96,1 %.

Svarbi išlyga: Domiporta (Zuza 333, Igor Polo, Izolda) ir Architectural Designs puslapiai kambarių plotų nepateikia (jie tik brėžiniuose – paveikslėlių nenaudojame). Šiems namams kambarių išdėstymas – prielaida pagal aprašymą, o matas lygina tai, kas žinoma: gabaritus, bendrą ir aukštų plotą, pagrindinių kambarių sąrašą, ypatybes ir stogą. Kambarys po kambario patikrinti tik Trypolis ir KOGE II (ten matas griežčiausias).

## Matas (formulė)

`f(e) = max(0, 1 − 2·|e|)`, `e` – santykinė paklaida (5 % → 90, 25 % → 50). Viskas skaičiuojama iš programos rezultatų (`N.Core.areas`, `N.Core.areas.roomArea` – rodomas plotas be dalies < 1,6 m ir laiptų angos, `N.RoofGeo.model`, `N.levelGeom`), ne iš įvesties.

**Planas – 70 %** (svoriai, nežinomi dalykai praleidžiami ir svoriai normuojami):

| Dalis | Svoris | Kaip |
|---|---|---|
| G gabaritai | 10 | vidaus patalpų kontūras + išorinė siena; `f` pločiui ir gyliui (rūšiuoti); be ilgio – užstatymo plotas; `gabNoGarage` – be atskiro garažo; `dOnly` – tik plotis |
| R kambarių plotai | 25 | jei šaltinyje yra – kiekvieno kambario `f` (aukštas + pavadinimas) vidurkis; kitaip – aukštų naudingi plotai; kitaip – bendras |
| T kambariai | 10 | ½ skaičiaus `1 − |n − n₀|/n₀` + ½ tipų sutapimo (vaikų = miegamasis, prieškambaris = koridorius, drabužinė = sandėliukas); be plotų šaltinio – tik pagrindiniai kambariai (be koridorių, sandėliukų, techninių) |
| A aukštai | 10 | lygių su patalpomis skaičius (tuštuma / pastogė – ne patalpos) |
| S naudingas plotas | 5 | `A.naud` (be garažo; Izolda – be rūsio, kaip PL) |
| Y ypatybės | 10 | vidurkis: garažas (`f` ploto), garažas apačioje su vartais, rūsys, mansarda (pusaukštė), balkonas, nuovaža, vidinė nuovaža, slaptas kambarys (knygų lentyna), antresolė, eksploatuojamas stogas, žalias stogas, sraigtiniai laiptai (ir lauke), laiptai į stogo terasą, šlaitas + išėjimas į kiemą, 3 lygiai, keli stogai, lukarnos, pastogės kambarys, aukštos lubos, terasa (`f` ploto) |

**Dekoras / išorė – 30 %**: stogo tipas 12 (tas pats – 1, ta pati klasė šlaitinis / plokščias – 0,5), nuolydis 6 (`f`), kalvio aukštis 6 (`f`, nuo žemės −0,45; `ridgeFrom: 'low'` – nuo žemiausio lygio), langai 6 (gyvenamųjų kambarių su langu ar stoglangiu dalis), stogas dengia pastatą 6 (patalpų ploto dalis po kitu aukštu ar stogo paviršiumi; tuštuma ir neįrengta pastogė čia įskaitomos – jos yra aukšto kontūre, bet į plotus, kambarių skaičių ir lygius neįeina). Fasadas neįtrauktas – šaltiniai jo tekste neaprašo.

Galutinis % = 70 · planas + 30 · dekoras. Testas tikrina, kad % ≥ užfiksuotam (regresija); tikslų (95 / 90) testas nereikalauja.

## Trūkumai pagal sritis

- **P (planas, 3D branduolys, aukštai)**
  - ~~Antresolė / tuštuma per du aukštus~~ – padaryta E13b (`void`, KOGE II). 57273HA „great room“ (15′) tuštuma netinka: virš 1 aukšto nėra 2 aukšto, o vienos tuštumos aukštas taptų viršutiniu ir stogas būtų statomas tik virš jos – reikia aukšto pėdsako iš visų aukštų (X) arba „aukštų lubų“ aukščiau aukšto.
  - ~~Patalpos lubų aukštis~~ – `r.ceilH` (≤ aukšto aukščio) padarytas E13b (48308FM 9′ / 10′); aukščiau už aukštą – tik per tuštumą viršutiniame aukšte (57273HA 15′ – nepadaryta). Lubų aukščio laukelio patalpos skydelyje dar nėra (tik projekto JSON).
  - Vidinė nuovaža tarp aukštų (57273HA) – dabar `p.ramps` tik lauke (`nuovaza.js`).
  - Laiptų anga: PL / JAV projektuose laiptų plotas viršutiniame aukšte įskaičiuojamas („Schody“, „Komunikacja“) – programa atima angą (`core/areas.js`). Tai konvencija; jei reikia lyginti su PL lentelėmis – parinktis plotų lentelėje.
- **X (išorė, stogai)**
  - Pagrindinis stogas statomas tik virš viršutinio aukšto pėdsako (`roofgeo.js` `model`). P apėjo E13b: tuštuma ir neįrengta pastogė užpildo viršutinio aukšto kontūrą (48308FM, KOGE II – stogas dengia 100 %). Vis dar verta X: stogas virš viso pastato kontūro, kai viršutinis aukštas tikrai mažesnis ir vartotojas pastogės nenubraižė.
  - Keli vienšlaičiai skirtingomis kryptimis ir aukščiais vienam pastatui (42477DB 4:12 + 6:12) – dabar vienas vienšlaitis per visą gylį (kalvis +1,5 m).
  - Žalias stogas kartu su eksploatuojama terasa (Izolda) – vienas `p.roof.type`.
  - Balkonas 1 aukšte virš šlaito / išėjimo į kiemą (44150TD) – `core/facade.js` `attach.add` leidžia balkoną tik nuo 2 aukšto; turėtų leisti, kai po juo žemiau – rūsys su išėjimu ar šlaitas.
- **A (apdaila, laiptai)** – sraigtiniai laiptai lauke prie fasado į stogo terasą (Izolda); dabar sraigtiniai – tik vidaus daiktas.
- **L (aplinka)** – trūkumų, trukdančių atkurti, nerasta: šlaitas su kryptimi ir išėjimu į kiemą (`applySlope`, `walkout`) veikė 44150TD ir 57273HA.
- **I, K** – šiame mate netikrinta (baldai, kainos į planą neįeina).

## Pastabos

- PL projektų išorinė siena atkurta 44 cm, JAV – 30 cm (2×4 / 2×6 karkasas); vidinės – 12 cm (programos numatytoji).
- 57273HA apatinis garažas padalintas į „Eksponavimo garažą“ (≤ 250 m², E12 riba) ir „Dirbtuves“ (garažas) – bendras garažų plotas sutampa (96 %).
- 48308FM: 2 aukštas – poilsio kambarys ir 5 „Pastogės (neįrengtos)“ dalys aplink jį (pusaukštė 0,3 m, keturšlaitis 40° per visą L formos pastatą); pastogės plotas rodomas atskira eilute ir į naudingąjį plotą neįeina.
- KOGE II: 2 aukšte virš svetainės – „Tuštuma (antresolė)“ 3,95×8,62 m; kraštas prie koridoriaus / laiptų – be sienos su turėklu, prie miegamųjų – siena.
