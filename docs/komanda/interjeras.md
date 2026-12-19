# I – Interjeras

Sritis: baldai, šviestuvai, virtuvės, spintos, dekoracijos, paveikslai. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/interjeras`. Testai: `npm run test:interjeras` (sąrašas `tests/sritys.json` + visi `tests/interjeras-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-interjeras.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19: N.IK schema (kategorija→sub→šeima→variantai) + CSV importas; 51 tipai, 187 parametrinių šeimų, 36 procedūriniai 3D konstruktoriai (`parts3d/d5-interjeras.js`).
- Tikros prekės: ~3860 eil. (3723 šeimos) (IKEA LT + informatoriai: šviestuvai) → `data/catalog/ik/*.csv` → `node tools/interjeras-gen.js` → `ik-data-*.js`; kaina = parduotuvės kaina, nuoroda, data.
- Daikto skydelyje „Pakeisti kitu“ (N.IK.swap*, CatUI) veikia; žargono nebėra. Šviesa 3D: `N.IK.lampOf` + prašymas P (e-view.js).
- Daroma: naujų informatorių CSV (baldai, dekoras) → regeneravimas; 3D kokybė. Stabdo: nieko. Testai: `npm run test:interjeras` 16/16.
- Vizualinė patikra: `node tools/interjeras-lapas.js out.png ik-l- 6 230`; dokumentacija `docs/interjeras-katalogas.md`.

## Prašymai

- → P: `parts3d/e-view.js` `_collectLamps` (~1096): šiuo metu `kind = LAMP_MODELS[def.model]`, galia pastovi. Mano šviestuvai (ik* modeliai, `def.lamp = {kind, lm, K, W, beam}`) ten nepatenka. Prašau: `const kind = def && (LAMP_MODELS[def.model] || (def.lamp && N.IK.LAMP_KIND[def.lamp.kind]))`, `power: def.lamp ? Math.max(0.6, def.lamp.lm / 300) : <esama>`, o šviesos spalvai – `N.IK.lampOf(it).color` (vietoj '#ffcf98', ~1619 eil.). Be to `_extLamps`/`virt` lempų nekeisti.
- ← K: padaryta (core/families.js: „trūksta kainos“ / „pagal užklausą“ tik kai PriceBook kainos nerado; parts[].missing tas pats; testas `interjeras-seimos-kainos`). Lapo „Produktų šeimos“ galutinių ikea.lt kainų neturiu – K koduose nurodyta „ikea.lt nepatikrinta“, paliekama prielaida.
