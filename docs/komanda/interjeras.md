# I – Interjeras

Sritis: baldai, šviestuvai, virtuvės, spintos, dekoracijos, paveikslai. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/interjeras`. Testai: `npm run test:interjeras` (sąrašas `tests/sritys.json` + visi `tests/interjeras-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-interjeras.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19: N.IK schema (kategorija→sub→šeima→variantai) + CSV importas; 46 tipai, 187 parametrinių šeimų, 36 procedūriniai 3D konstruktoriai (`parts3d/d5-interjeras.js`).
- Tikros prekės: 1422 (IKEA LT + informatoriai: šviestuvai) → `data/catalog/ik/*.csv` → `node tools/interjeras-gen.js` → `ik-data-*.js`; kaina = parduotuvės kaina, nuoroda, data.
- Keitimas: `N.IK.swapCandidates/swap`, šviesa: `N.IK.lampOf` (laukia P: e-view.js). Skydelyje žargono nebėra.
- Daroma: kitų informatorių CSV (baldai, dekoras), šviestuvų šviesa 3D, 3D kokybė. Stabdo: nieko.
- Vizualinė patikra: `node tools/interjeras-lapas.js out.png ik-l- 6 230`.

## Prašymai

- → P: `parts3d/e-view.js` `_collectLamps`: skaityti `N.ITEMS[cat].lamp = {kind:'ceil'|'wall'|'floor'|'table'|'out'|'strip'|'rec', lm, K, W, beam}` vietoj `LAMP_MODELS[def.model]` (mano modeliai ik* ten nepatenka, tad naktį nešviečia); galia ~ lm/200, spalva iš K (`ikKelvin` d5-interjeras.js). Be to – `index.html`: nieko nereikia (kraunu per kat-import.js).
