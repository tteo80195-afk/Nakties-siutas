# CED-30 Plano atpažinimas iš paveikslėlio

Data: 2026-12-13. Moduliai: `app/js/planrec.js` (atpažinimas, `N.PlanRec.recognize` / `apply`), `app/js/planrec-ui.js` (mygtukas, parinktys, peržiūra, priėmimas).
Testas: `tests/plano-atpazinimas.js` (`node tests/plano-atpazinimas.js [katalogas paveikslėliams]`, išvestis „PLANO ATPAŽINIMAS: OK“).

Viskas vyksta naršyklėje, be serverio ir be išorinių bibliotekų. Tipiškas planas (1000–1500 px) atpažįstamas per 0,1–0,8 s, pasuktas – per 0,3–1,6 s.

## Kaip naudotis

1. 1 žingsnyje „Planas“ įkelkite plano brėžinį (JPG, PNG arba PDF puslapį) – mygtukas „Įkelti plano brėžinį“.
2. Skiltyje „Fono brėžinys“ spauskite **„Atpažinti planą iš paveikslėlio“**.
3. Pasirinkite mastelį:
   - **„Naudoti fono mastelį“** – jei prieš tai nustatėte mastelį dviem taškais („Nustatyti mastelį“, žinomas matmuo) arba įkėlėte PDF (laikomas 1:100);
   - **„Nustatyti pagal išorės sienos storį“** – nurodomas išorės sienos storis (numatyta – projekto išorės siena, dažniausiai 40 cm). Tipinis storiausių sienų storis paveikslėlyje prilyginamas šiam skaičiui.
4. Plane parodoma **peržiūra**: raudonos – išorės sienos, oranžinės – vidaus, žali taškai – durys, mėlyni – langai, mėlynu fonu – patalpos. Skydelyje – suvestinė (sienos, patalpos ir plotas, durys, langai, mastelis, sienų storiai, posūkis, trukmė).
5. **Priimti** – aukšto patalpos, sienos ir angos pakeičiamos atpažintomis (jei aukšte jau yra patalpų, pirmiausia paklausiama; veiksmą galima atšaukti Ctrl+Z).
   - Patalpos pavadinamos „Patalpa 1…N“; pavadinimą ir paskirtį pakeiskite pasirinkę patalpą.
   - Projekto išorės ir vidaus sienų storiai nustatomi pagal atpažintus.
   - Durys išorės sienose – lauko durys, vidaus sienose – vidaus durys; vyrių pusė ir varstymo kryptis paimamos iš lanko.
   - Langų aukštis ir palangė – numatytieji (140 / 90 cm); plotis – atpažintas.
   - Jei mastelis nustatytas pagal sienos storį, toks pat mastelis pritaikomas ir fonui, kad jis sutaptų su modeliu.
   - Sienos, nepriklausančios jokiai uždarai patalpai, perkeliamos kaip laisvos sienos.
   - Baldai, stovėję pakeičiamose patalpose, pašalinami; lauko zonos lieka.
6. **Atšaukti** – peržiūra dingsta, projektas nepakeistas.

![Peržiūra prieš priimant](plano-atpazinimas-perziura.jpg)

## Kaip veikia

1. **Dvejetainis vaizdas.** Pilkumas (atsižvelgiant į permatomumą) → Otsu slenkstis (ne šviesesnis nei 200).
2. **Morfologija (atstumo transformacija).** Uždarymas r = 2 px užpildo štrichuotas sienas. Atvėrimas pagal storį (erozija 1,8 px, išplėtimas atgal) pašalina plonas linijas: durų lankus ir varčias, langų linijas, matmenų linijas, tekstą.
3. **Kryptys.** Kiekvienam sienos pikseliui skaičiuojami ištisiniai ruožai 4 kryptimis (0°, 45°, 90°, 135°). Pikselis priskiriamas ilgiausiai krypčiai, jei ji bent 1,8 karto ilgesnė už statmeną (sankirtų „kvadratai“ lieka nepriskirti).
4. **Atkarpos.** Jungiosios sritys pagal kryptį → PCA: centras, kampas, ilgis √(12·dispersija), storis (statmeno ruožo mediana). Kiekviena atkarpa patikrinama originale: užpildyta siena tamsi per vidurį, o štrichuota turi abu ištisinius kraštus. Tekstas ir „sulipę“ ženklai šio patikrinimo neatlaiko.
5. **Posūkis.** Pirmas įvertis – vidurkis iš 4φ (svoris – ilgis). Jis patikslinamas beveik ašinėmis atkarpomis (svoris – L²) ir galiausiai sienų pikselių projekcijų ryškumu (±1,2° žingsniu 0,1°, tada ±0,12° žingsniu 0,02°). Jei posūkis didesnis nei 1,5°, paveikslėlis ištiesinamas (bilinijinė interpoliacija) ir atpažįstamas dar kartą. Rezultatas visada ašinis (ir 45° sienos).
6. **Mastelis.** Žinomas – iš fono. Kitaip – ilgiu svertinis 90-asis sienų storio procentilis prilyginamas išorės sienos storiui.
7. **Sienos.** Kampai pritraukiami prie 0/45/90/135° (±8°). Kolinearios atkarpos (|Δašis| ≤ max(6 cm, t/2), storių santykis < 1,8) sujungiamos per tarpus iki 2,6 m, o per tarpus iki 6,2 m – tik jei tarpe yra langas ar durų lankas.
8. **Sandūros.** Sienos galas pritraukiamas prie statmenos sienos ašies. Laisvas galas pratęsiamas iki statmenos sienos (tarpas = anga). **Pratęsimas už T sandūros:** jei už skersinės sienos ta pati siena tęsiasi (trumpos atkarpos, langai, durys su lanku), ji pratęsiama iki kitos skersinės sienos. Taip atgaunami išorės sienų gabalai tarp angų prie kampų, trumpesni už sienos storį. Po pratęsimų persidengiančios kolinearios sienos sujungiamos, o pasikartojantys tarpai suliejami.
9. **Angos.** Kiekvienas tarpas padalijamas ties ištisai tamsiais ruožais. Toliau tikrinama originale, skersai sienos juostos:
   - **≥ 2 lygiagrečios plonos linijos** – langas;
   - kitaip – durys; ketvirtinis lankas (4 variantai: pusė × vyriai) nurodo varstymą.
10. **Patalpos.** Plokščio grafo veidai: viršūnės sujungiamos 4 cm tikslumu, briaunos dalijamos sankirtose, kita briauna parenkama pagal laikrodžio rodyklę. Išorinis veidas – didžiausias pagal plotą; jo briaunos – išorės sienos. Patalpos mažesnės nei 1,5 m² atmetamos.

## Įrodymai

20 šablonų pirmas aukštas nupiešiamas nespalvotai be užrašų ir baldų: sienos užpildytos, durys – varčia ir ketvirtinis lankas, langai – trys linijos ir staktos. Mastelis 2 cm/px. Variantai sukasi ratu:
- švarus;
- pasuktas 4°;
- triukšmas + JPEG (60 %) + suliejimas;
- pasuktas −2,5° + triukšmas;
- pasuktas 30°.

Papildomai – 3 kitokio stiliaus planai iš šablonų, **nepatekusių** tarp 20:
- **CAD kontūras su štrichuote** – sienos neužpildytos, tik kontūras ir 45° štrichuotė;
- **„Ranka pieštas“** – virpančios linijos, ±12 % sienų storio, posūkis 1,5°, triukšmas;
- **„Skenuotas“** – pilkšvas popieriaus fonas, 3 cm/px, patalpų pavadinimai ir plotai, išorės matmenų linijos su skaičiais, posūkis −1°, stiprus triukšmas + JPEG.

Visi paveikslėliai sugeneruoti iš mūsų šablonų – jokios svetimos medžiagos.

Tikri duomenys – `N.levelGeom(p, 0)`: sienų ašys ir angų centrai, perskaičiuoti į atpažinimo koordinates. Rodikliai:
- **sienų atgaminimas** – tikrų sienų ilgio dalis, kurios ašis (kas 5 cm) yra ≤ 10 cm nuo atpažintos tos pačios krypties sienos ašies;
- **sienų tikslumas** – atvirkščiai;
- **angos** – tikra anga rasta, jei atpažintos angos centras ≤ max(25 cm, ¼ pločio), ir tipas (durys/langas) sutampa.

Lyginama su tikru masteliu. Stulpelis „Mastelis iš sienos“ rodo, kiek automatinis mastelis (pagal 40 cm išorės sieną) skiriasi nuo tikro.

| Rodiklis | Tikslas | Rezultatas |
|---|---|---|
| Sienos (20 šablonų, ilgiu svertinė, ≤ 10 cm) | ≥ 90 % | **99,7 %** |
| Angos (20 šablonų, rasta ir tipas teisingas) | ≥ 85 % | **99,2 %** (370 iš 373) |
| Angų tikslumas (atpažintos yra tikros) | – | 99,5 % (372 iš 374) |
| Sienos, 3 kitokio stiliaus planai | – | 98,6 % |
| Automatinis mastelis | – | ±1 % švariuose planuose; −9…−14 % štrichuotuose ir „ranka pieštuose“ (storis matuojamas kitaip, žr. ribas) |

| Šablonas | Variantas | Sienos (GT/atp.) | Sienų atgaminimas | Sienų tikslumas | Angos (GT) | Atpažinta angų | Rasta | Tipas teisingas | Kambariai (GT/atp.) | Posūkis | Mastelis iš sienos | ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cabin-40 | švarus | 8/8 | 100,0 % | 100,0 % | 12 (5 d., 7 l.) | 12 | 12 | 12 | 5/5 | 0,0° | ×1,00 | 129 |
| jaukus-80 | pasuktas 4° | 10/10 | 100,0 % | 100,0 % | 16 (7 d., 9 l.) | 16 | 16 | 16 | 7/7 | 4,0° | ×1,00 | 273 |
| seimos-100 | triukšmas + JPEG | 12/12 | 100,0 % | 100,0 % | 19 (9 d., 10 l.) | 19 | 19 | 19 | 9/9 | 0,0° | ×1,00 | 180 |
| erdvus-120 | pasuktas −2,5° + triukšmas | 12/12 | 100,0 % | 100,0 % | 20 (9 d., 11 l.) | 20 | 20 | 20 | 9/9 | -2,5° | ×1,00 | 445 |
| l-150 | pasuktas 30° | 16/16 | 100,0 % | 95,5 % | 24 (11 d., 13 l.) | 24 | 24 | 23 | 11/11 | 30,0° | ×1,00 | 728 |
| su-garazu-180 | švarus | 18/17 | 100,0 % | 100,0 % | 29 (14 d., 15 l.) | 30 | 29 | 29 | 13/12 | 0,0° | ×1,00 | 178 |
| atriumas-170 | pasuktas 4° | 19/19 | 97,0 % | 94,4 % | 26 (13 d., 13 l.) | 26 | 25 | 24 | 12/12 | 4,0° | ×1,04 | 651 |
| barn-90 | triukšmas + JPEG | 11/11 | 100,0 % | 100,0 % | 19 (8 d., 11 l.) | 19 | 19 | 19 | 8/8 | 0,0° | ×1,00 | 80 |
| barn-15 | pasuktas −2,5° + triukšmas | 10/10 | 100,0 % | 99,8 % | 16 (7 d., 9 l.) | 16 | 16 | 16 | 7/5 | -2,5° | ×1,00 | 256 |
| mansarda-130 | pasuktas 30° | 9/9 | 100,0 % | 100,0 % | 14 (6 d., 8 l.) | 14 | 14 | 14 | 6/6 | 30,1° | ×1,00 | 340 |
| klasika-mansarda | švarus | 10/10 | 100,0 % | 100,0 % | 15 (7 d., 8 l.) | 15 | 15 | 15 | 7/7 | 0,0° | ×1,00 | 92 |
| kubas-160 | pasuktas 4° | 9/9 | 99,9 % | 100,0 % | 14 (6 d., 8 l.) | 14 | 14 | 14 | 6/5 | 4,0° | ×1,00 | 184 |
| dviaukstis-terasa | triukšmas + JPEG | 11/11 | 99,9 % | 100,0 % | 18 (8 d., 10 l.) | 18 | 18 | 18 | 8/7 | 0,1° | ×1,00 | 104 |
| su-rusiu | pasuktas −2,5° + triukšmas | 12/12 | 99,7 % | 99,9 % | 20 (9 d., 11 l.) | 20 | 20 | 20 | 9/8 | -2,5° | ×1,00 | 446 |
| miesto-3 | pasuktas 30° | 8/8 | 100,0 % | 100,0 % | 10 (5 d., 5 l.) | 10 | 10 | 10 | 5/5 | 30,0° | ×1,00 | 227 |
| dvibutis | švarus | 11/11 | 100,0 % | 100,0 % | 20 (10 d., 10 l.) | 20 | 20 | 20 | 10/10 | 0,0° | ×1,00 | 118 |
| vila-220 | pasuktas 4° | 15/14 | 100,0 % | 100,0 % | 23 (11 d., 12 l.) | 23 | 23 | 23 | 10/10 | 4,0° | ×1,00 | 580 |
| keturslaitis-140 | triukšmas + JPEG | 13/13 | 100,0 % | 100,0 % | 21 (10 d., 11 l.) | 21 | 21 | 21 | 10/10 | 0,0° | ×1,00 | 109 |
| drugelis-110 | pasuktas −2,5° + triukšmas | 11/11 | 99,9 % | 100,0 % | 19 (8 d., 11 l.) | 19 | 19 | 19 | 8/7 | -2,5° | ×1,02 | 359 |
| vienslaitis-100 | pasuktas 30° | 11/11 | 100,0 % | 100,0 % | 18 (8 d., 10 l.) | 18 | 18 | 18 | 8/8 | 30,0° | ×1,00 | 543 |
| skandinaviskas-120 | CAD kontūras su štrichuote | 13/12 | 99,8 % | 99,9 % | 19 (8 d., 11 l.) | 19 | 19 | 19 | 8/7 | 0,0° | ×0,91 | 127 |
| pusantro-160 | „Ranka pieštas“ | 12/16 | 95,8 % | 94,8 % | 15 (8 d., 7 l.) | 16 | 14 | 14 | 7/6 | 1,5° | ×0,86 | 288 |
| zalias-130 | „Skenuotas“ su užrašais ir matmenimis (pilkas fonas, 3 cm/px, JPEG) | 12/12 | 100,0 % | 100,0 % | 20 (9 d., 11 l.) | 20 | 20 | 20 | 9/9 | -1,0° | ×1,02 | 91 |

Perkėlimas į projektą (mastelis iš sienos storio, `N.PlanRec.apply` → `N.levelGeom`):

| Šablonas | Patalpos (šablone) | Angos, prisirišusios prie sienų | Plotas (šablone) | Sienos išorės / vidaus |
|---|---|---|---|---|
| seimos-100 | 9 (9) | 19 iš 19 | 144,0 m² (144,0 m²) | 40 / 12 cm |
| l-150 | 11 (11) | 24 iš 24 | 208,4 m² (208,4 m²) | 40 / 12 cm |
| dvibutis | 10 (10) | 20 iš 20 | 180,0 m² (180,0 m²) | 40 / 12 cm |

UI patikra (`scratchpad/c2prui.js`): įkeliamas PNG, spaudžiama „Atpažinti…“ ir „Priimti“. Rezultatas: 9 patalpos, 20 angų, sienos 40 / 13 cm, 0 klaidų konsolėje; 3D statomas.

![Pasuktas 30° planas](plano-atpazinimas-pasuktas.jpg)
![CAD kontūras su štrichuote](plano-atpazinimas-cad.jpg)
![„Skenuotas“ su užrašais ir matmenimis](plano-atpazinimas-skenuotas.jpg)

## Ribos ir kas toliau

- **Sienos tik dviem plonomis linijomis** (neužpildytos, be štrichuotės) neatpažįstamos: morfologija jas laiko plonomis linijomis. Reikėtų užpildyti tarpus tarp lygiagrečių linijų porų – TODO.
- **Labai plačios stiklinės sienos** (langas per visą sieną, pvz., 300 cm, kai abiejuose galuose tik kampai) kartais tampa durimis: pasitaiko 3 kartus.
- **Automatinis mastelis** tikslus, jei storiausios sienos yra išorės ir jų storis žinomas. Štrichuotose ir „ranka pieštose“ sienose storis įvertinamas 9–14 % per didelis. Tikslumui naudokite „Nustatyti mastelį“ (du taškai ant žinomo matmens).
- **Kitos sienų kryptys** nei 0/45/90/135° (po ištiesinimo) praleidžiamos; lenktos sienos neatpažįstamos.
- **Patalpų paskirtis ir pavadinimai** (tekstas) neatpažįstami – OCR nėra; laiptai ir baldai praleidžiami.
- **Keli aukštai** – kiekvienas aukštas atpažįstamas atskirai iš savo fono.
- Testo paveikslėliai nupiešti mūsų pačių piešikliu. Tikri, kitų sukurti planai gali turėti stilių, kurių čia nėra (spalvotos sienos, storos baldų linijos). Jiems reikėtų atskiro, neviešo rinkinio – TODO.
