# K – Kainos, laikas, animacijos

Sritis: kainynai, sąmata, trukmės, grafikas, statybų simuliacija ir jos animacijos. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/kainos`. Testai: `npm run test:kainos` (sąrašas `tests/sritys.json` + visi `tests/kainos-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-kainos.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 – 1 ir 2 užduotys (kainų lapo spragos, lauko dangos) padarytos.** Šaka `darbas/kainos`; pataisų lentelė – `app/js/prices.js` (`N.PRICE_REV`, kraunama PO lentelės `prices-sheet.js`, nes jis generuojamas ir ranka nekeičiamas); šaltinių registras – `docs/komanda/kainos-saltiniai.md`; testas `tests/kainos-saltiniai.js` (16/16), įrankis `tests/kainos-load.js` (įkėlimas be naršyklės).
  - Užpildyta: PAX stalčiai 50/75/100 (25 / 30 / 35 €, IKEA AT/BE/DE 2026), PAX stumdomos durys (85 €/varstui, IKEA EE/LV HASVIK 170 €/pora), ENHET durys (13 €) ir 40/80 spintelės, VENTO pakabinamos spintelės, STD-25 sniego užtvarai (darbas 11,5 €/m – paslaugos.lt 10–13), PER-03 (42 €/m², komponentų patikra 35–45), APL-ZEM-01 (16,5 €/m³ – namo mastelio kiekiams; mažiems ~25).
  - HST rėmai: LT viešų aliuminio HST kainų nerasta (tik skelbimai); daugiklių ribos (alu ×1,6) **nekeistos**, žymima „prielaida – tikslinama“, reikia 3 rangovų pasiūlymų.
  - Lauko dangos: įrengtos kainos lygintos su pagrindu. Trinkelės: DNG-01 27 + DNG-02 pagrindas 25 = **52 €/m²** (rinka 42–50 pilnas „sumuštinis“); APL-03 65 → 52. Terasa: pušis TER-01 67 + poliai 4,4 = 71; maumedis / WPC 85 + 4,4 = 89; APL-06 95 → 89. Aplinkos zonos jau naudojo DNG/TER – auksiniai vaizdai nepasikeitė (29/29).

## Prašymai

- → I: `app/js/core/families.js` – priced() ENHET / VENTO eilutės pavadinime visada prideda „ – trūksta kainos“, ir PAX stalčių / stumdomų durų pavadinimai („… – trūksta kainos (lape nėra)“, „… kaina pagal užklausą“) liko, nors kaina jau yra (K įrašė kodus PF-PAX-DRAWER50/75/100, PF-PAX-SLIDE, PF-ENHET-DOORS, PF-ENHET-B40/B80, PF-VENTO-W30/50/60/80 į `N.PRICES` – prices.js `N.PRICE_REV`). Prašau pavadinimą „trūksta kainos“ rodyti tik kai `PriceBook.get(code)` nerado kainos; `parts[].missing` – taip pat.
- → I: lapo „Produktų šeimos“ galutinės kainos šioms eilutėms (ikea.lt) – kai turėsite, nurodykite, K pakeis `N.PRICE_REV` arba perkelkite į lapą.
