# e1228 VIDUS – būsena (2026-12-28, atnaujinta 08:25 UTC)
**Padaryta**
- **10a kolonos** `d6854c06`: ant baldų 14/136 → 0, durų angose 14/136 → 1. `kokybe-kolonos` 2/4 → 3/4, naujas `interjeras-kolonos` 5/5.
- **test:core** (→ VIDUS iš Pagrindinio): `MAT-CEIL-GK` 1 krenta → 0.
**Likutis 10a:** `g-2-2-4-2` – techninės patalpos durys ir sijos kolona netelpa (ilgesnio tarpatramio profilis neleidžia, ten pat laiptai). Reikia šablono plano pakeitimo.
**Daroma:** 1 užd. – baldai per sienas 35/311, spintelės ant langų 26, rozetės angose 219, apstatymas (KAP 19 projektų).
**Sprendimai:** šaka ne perbazuota, o sulieta su `naktis-cedreo` `3ffdd13e` – rebase reikalautų force push (draudžiama).
**Nepatikrinta:** `npm test` visas; Aruodo %.
**Prašymai**
- → PAGRINDINIS: `core/structure.js colPlaces` (~627) `okAt` neatmeta durų angų – taisau po fakto (`N.Span.settleColumns`, tarpatramis.js).
- → PAGRINDINIS: `index.html` – three.js „deprecated“ įspėjimas konsolėje (`build/three.min.js`), `kokybe-sablonai` (a).
