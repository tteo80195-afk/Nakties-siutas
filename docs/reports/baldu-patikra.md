# Baldų patikra plane (CED-22, CED-08 dalis)

Modulis: `app/js/furncheck.js` (`N.FurnCheck.run(p, aukštas)`), rezultatas kešuojamas pagal projekto versiją (`p._rev`).

## Ką tikrina

| Patikra | Taisyklė |
|---|---|
| Siena | Baldo kontūras kerta sienos storį (tolerancija 2 cm) |
| Susidūrimas | Du baldai persidengia plane **ir** aukštyje (kėdės po stalu leidžiamos; kilimai, užuolaidos, veidrodžiai, lubų daiktai nelyginami) |
| Durys | Baldas (žemiau 2 m) patenka į durų varstymo zoną |
| Praėjimas | Tarp patalpos durų yra laisvas kelias ≥ 75 cm (svetainė, virtuvė, valgomasis, holas, koridorius) arba ≥ 60 cm (kitos patalpos) |
| Priėjimas | Prie kiekvieno baldo bent iš vienos pusės galima prieiti nuo durų ≥ 60 cm pločio keliu |

Laisva erdvė skaičiuojama 10 cm tinkleliu: kiekvienam langeliui atstumas iki sienų paviršių ir žemų baldų (apačia < 60 cm), tada jungios sritys nuo durų.

## Matavimas: 28 šablonai (2026-12-13, SwiftShader, headless Chromium)

- Ilgiausias vieno aukšto skaičiavimas: **22 ms** (tikslas < 100 ms, CED-08). Plano piešimas kartu su patikra: 19 ms (l-150).
- Pastabų iš viso: **63** per 28 šablonus (automatiškai apstatytus).

| Kiek | Pastaba |
|---|---|
| 23 | pass: <patalpa>: praėjimas tarp durų siauresnis nei 60 cm |
| 21 | reach: Prie baldo „…“ neprieinama (laisvos vietos < 60 cm) |
| 11 | pass: <patalpa>: praėjimas tarp durų siauresnis nei 75 cm |
| 5 | pass: <patalpa>: už durų mažiau nei 60 cm laisvos vietos |
| 1 | wall: Tiesūs laiptai kerta sieną |
| 1 | door: Viengulė lova 90×200 trukdo atsidaryti durims |
| 1 | door: Rekuperatorius trukdo atsidaryti durims |

Peržiūrėta ranka (l-150, vaizdas su laisvos erdvės tinkleliu): „Tėvų miegamasis: praėjimas tarp durų“ yra tikra klaida. Naktinė spintelė stovi prieš drabužinės duris, o tarpas tarp lovos ir sienos yra ~50 cm. Tai automatinio apstatymo trūkumas, perduotas agentui D.

## Rankiniai scenarijai (Playwright)

- seimos-100: kampinė sofa perkelta ant valgomojo stalo → „Kampinė sofa persidengia su: Valgomojo stalas 6 vietoms“; plane raudonas punktyras, dešiniajame skydelyje pastaba.
- l-150, aukšto skydelis: rodomas pastabų sąrašas; paspaudus pasirenkamas baldas arba patalpa.
