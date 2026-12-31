# IŠORĖ (e1230) – šaka darbas/e1230-isore (atnaujinta 01:06 UTC, 12-31)
## Sustota
Savininkas 23:07 UTC (`ETAPAS-12-30.md` „STOP PO DABARTINĖS UŽDUOTIES“, `5bf02578`): pabaigta tik pradėta 1 užduotis; 2–4 nepradėtos; į `naktis-cedreo` nesulieta, neskelbta. Tai naujesnis nurodymas už koordinatoriaus žinutę (eilė 1→2→3), todėl rinktasis saugesnis variantas.
**PARUOŠTA: 3acda131** (su įlieta `naktis-cedreo` `d22d4e29`). core 7/7, golden 29/29, konsolėje 0 klaidų; kainos ir planai nepakito.
## Padaryta
- Šablonų tekstai pagal planą: plotai, matmenys, forma, aukštai, rūsys, terasa, patalpos; be superlatyvų ir kūrėjų pastabų; lietuvių kalba („dviviečiu“, „ir rūsiu“). `tests/isore-sablonu-tekstai.js` 323 šablonai: 60 → 0 (galutinė taisyklių redakcija), pavadinimai ir aprašai nesikartoja. Ankstesni 18 (e1228) įskaičiuoti.
- Kraigo mygtukas pasuka ilgiausią kraigą: `tests/isore-kraigas.js` 10 → 0 iš 582 paspaudimų.
- Kadrai 1440×900 ir 390×844 (galerija) peržiūrėti.
## Nebaigta / nuo ko tęsti
- 2 žolė ir žemė → 3 šlaitas, rūsys, garažo lygis (`inf-2a-0r-3m-09` +31, `inf-2a-1r-4m-02` −58 cm) → 4 fasadai, stogai, plokštumos → 5 Aruodas 33, 36, 38, 19, 16.
## Pastebėta (nekeista)
- „Tikrų projektų“ generatorius nepastato stogo terasų, stogelių / verandų, antros virtuvės (atskiro buto) – tekstai dabar to nežada; jei norima atkurti, reikia geometrijos (`compact()`).
- Stoge su atskira dalimi (L forma) „Skersai“ ir „Išilgai“ abu nieko nekeičia (`roofgeo.js:545` priverčia „Išilgai“) – tikrinti 4 užduotyje.
## Prašymai
- → PAGRINDINIS: `templates.js` 1135, 1416, 1418 eilutėse „dvivietčiu“ → „dviviečiu“ (galerijoje jau perrašyta iš `p-sablonai.js`, bet projekto pavadinimas po atidarymo gali likti senas).
- → KOKYBĖ: `isore-sablonu-tekstai` papildytas naujomis taisyklėmis (`check2`), seni patikrinimai nesusilpninti.
