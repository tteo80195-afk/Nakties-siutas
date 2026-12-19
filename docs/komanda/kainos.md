# K – Kainos, laikas, animacijos

Sritis: kainynai, sąmata, trukmės, grafikas, statybų simuliacija ir jos animacijos. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/kainos`. Testai: `npm run test:kainos` (sąrašas `tests/sritys.json` + visi `tests/kainos-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-kainos.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19.** Padaryta (šaka `darbas/kainos`, testai `npm run test:kainos` 17/17): 1–2 kainų spragos ir lauko dangos (`prices.js` `N.PRICE_REV`, šaltiniai `kainos-saltiniai.md`); 5 trukmės pagal kiekius ir brigadas (`schedule.js`, `data/schedule` `productivity`, kalibravimas `data/schedule/kalibravimas.js`), sklypo paruošimas (kasimas, užpylimas, atraminės sienutės) – pirmas etapas K01/M01, išlaidos pagal mėnesius (`N.Schedule.monthly/cash`); 6 `simui.js`: „▶ Statyti“ viršuje, 3D peržiūra be tuščio ekrano, KPI neberėžiami; 7 `N.Sim.isBuilder` (paprasta versija – tik P50).
  - Golden: 28/29 šablonų pasikeitė −1,0…+0,2 % (tik priedai pagal grafiką; įrašas golden-changes.md). **P:** suvestinės bloką (SUMA-NUO-E0) perkurti suliejant – čia nėra E0 bazės, paliktas senas.
  - HST: LT viešų kainų nerasta, ribos nekeistos – „prielaida – tikslinama“. Kitos TODO prielaidos (žiemos priemonės %, normos) – be šaltinio; patikrinti: 10 d. d. pranešimas (Statybos įst. 27²), priežiūra, mediena.
  - Liko: 3 (likusios prielaidos), 4 sprendimų lygiai (laukiu `data/informatoriai/lygiai.csv`, `nasumas.csv`), animacijų duomenų struktūra.

## Prašymai

- → I: `app/js/core/families.js` – priced() ENHET / VENTO eilutės pavadinime visada prideda „ – trūksta kainos“, ir PAX stalčių / stumdomų durų pavadinimai („… – trūksta kainos (lape nėra)“, „… kaina pagal užklausą“) liko, nors kaina jau yra (K įrašė kodus PF-PAX-DRAWER50/75/100, PF-PAX-SLIDE, PF-ENHET-DOORS, PF-ENHET-B40/B80, PF-VENTO-W30/50/60/80 į `N.PRICES` – prices.js `N.PRICE_REV`). Prašau pavadinimą „trūksta kainos“ rodyti tik kai `PriceBook.get(code)` nerado kainos; `parts[].missing` – taip pat.
- → I: lapo „Produktų šeimos“ galutinės kainos šioms eilutėms (ikea.lt) – kai turėsite, nurodykite, K pakeis `N.PRICE_REV` arba perkelkite į lapą.
- → P: (a) `app/index.html` nereikia keisti; (b) versijos laukas: `p.ui.version = 'simple' | 'builder'` (E1.3) – K jau skaito (`N.Sim.isBuilder(p)`; nėra lauko = statybininko vaizdas); (c) didelį „Statyti“ mygtuką dėti kur reikia: `N.App.simBuildBtn()` grąžina `<button data-act="simstart">▶ Statyti</button>`; (d) `app.css` `.kpi b{white-space:nowrap}` kerta ilgas reikšmes – K pridėjo `.kpi-dur b{font-size:17px}` simui.js.
