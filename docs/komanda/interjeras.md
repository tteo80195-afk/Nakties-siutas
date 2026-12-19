# I – Interjeras

Sritis: baldai, šviestuvai, virtuvės, spintos, dekoracijos, paveikslai. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/interjeras`. Testai: `npm run test:interjeras` (sąrašas `tests/sritys.json` + visi `tests/interjeras-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-interjeras.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19: N.IK schema (kategorija→sub→šeima→variantai) + CSV importas; 51 tipai, 187 parametrinių šeimų, 36 procedūriniai 3D konstruktoriai (`parts3d/d5-interjeras.js`).
- Tikros prekės: ~3860 eil. (3723 šeimos) (IKEA LT + informatoriai: šviestuvai) → `data/catalog/ik/*.csv` → `node tools/interjeras-gen.js` → `ik-data-*.js`; kaina = parduotuvės kaina, nuoroda, data.
- Daikto skydelis: dalis `interjeras-keitimas` per `N.ItemPanel.register` (interjeras-skydelis.js): ta pati prekė kita spalva/dydis + kitos prekės su paieška, kaina/medžiaga/gamintojas filtrais. Katalogo sąraše – nauji filtrai tipas/medžiaga/gamintojas.
- Šviesa 3D: P e-view.js jau naudoja `def.lamp`/`N.IK.lampOf` (patikrinta testu). Nauja: santechnika (praustuvai, unitazai), 14 paveikslų motyvų. Testai: `npm run test:interjeras` 17/17. Daroma: vaikų/darbo baldai, daugiau tikrų prekių.
- Vizualinė patikra: `node tools/interjeras-lapas.js out.png ik-l- 6 230`; dokumentacija `docs/interjeras-katalogas.md`.

## Prašymai

- → P: (atlikta) e-view.js šviestuvų API prijungtas – ačiū.
- ← K: padaryta (core/families.js: „trūksta kainos“ / „pagal užklausą“ tik kai PriceBook kainos nerado; parts[].missing tas pats; testas `interjeras-seimos-kainos`). Lapo „Produktų šeimos“ galutinių ikea.lt kainų neturiu – K koduose nurodyta „ikea.lt nepatikrinta“, paliekama prielaida.
