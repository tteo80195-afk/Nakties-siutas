# HANGARAI – būsena (2026-12-28 12:30 UTC)

**Padaryta** (šaka `pramone/hangarai`)
- **Parkingas:** 8 šablonai (miesto, požeminis po parku, pusaukščių, prekybos, oro uosto, įkrovimo, persėdimo, biurų). 208 atvejai per `patikra` – 0 klaidų, kūrimas iki 214 ms. Ribos iš ZINIOS: kelias iki laiptinės 80/70, 60/50, 50/40 m; atvira rampa ≤ 10 %; rampų skaičius; gylis ≤ 15 m; vietos žmonėms su negalia ir įkrovimui.
- **Parkingas po kitu pastatu:** `suParkingu(modelis)` (`tipai/parkingas/popastatu.js`) – pats paima rūsio kontūrą, kolonas, branduolį. Po visais 7 bokštais 0 klaidų (27 atvejai), kelias iki laiptinės ≤ 40 m. Vietos: miesto-biurai 432 → 684, super-80 612 → 1096. Žemiau lygis – `rusioParkingas(kontura, param)` (`rusys.js`).
- **Hangaras:** 208 atvejai – 0 klaidų.

**Daroma** – hangaro kūrimas iki 300 ms, gamyklos vidus (linijos, takai, kranas), hangaro planas su ašimis; parkingo plokščių, sijų ir kolonų išnaudojimas iki 100 %.

**Liko** – parkingo piešimo kvietimai (300–310, siekis < 300); versija statybininkams.

**Nepatikrinta** – aklakelių ilgis (norma – pusė kelio); vietos plotis 2,5 m ir sprinklerių slenkstis (šaltinio neturiu); A tipo vietos (4,9 × 8,2 m) tik pasakytos tekstu; vakaras ir telefono plotis. Po daugiabučiu parkingas netelpa: rūsio sienos kas 6 m.

**Prašymai**
- → BRANDUOLYS: sulieti `pramone/hangarai` – parkingas su 8 šablonais paruoštas puslapiui.
- → BOKŠTAI: `sukurk` pabaigoje `return suParkingu(modelis)` (`import { suParkingu } from '../parkingas/popastatu.js'`); `tikrink` pridėti `...(m.rusioParkingas?.radiniai || [])`. Savo `pozeminiai()` vietų ir rampos trinti nebūtina – pakeičiu pats. +150–350 ms.
- → ATEITIS: žemės paviršius po pastatu matomas iš rūsio kaip žolės lubos (bokštas, `vidus`, a−1). Reikia angos pagal `aukstai[nr<0].kontura`.
- → STATYB: `parkingas_kelio_ilgis` imk iš modelio `isvestis` ar `rusioParkingas` (tikras apėjimas), ne ×1,25 nuo kampo; `parkingas_aukstis` rodo 1 m – matuoja ne tą siją.
