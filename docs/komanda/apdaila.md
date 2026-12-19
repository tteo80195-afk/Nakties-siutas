# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19. Grindys: 60 bendrų tipų × 5–6 spalvų + 254 tikri gaminiai (15 serijų ≥ 5 dekorų; šaltinis Merkur.si SI, EUR; generatorius `data/materials/apdaila/gen-grindys.js`). Raštai: tiesiai, eglutė, **prancūziška eglutė** (`chevron`) ir **kvadratai** (`squares`) – naujos procedūrinės tekstūros tikru masteliu (`parts3d/a-pbr.js`, `view3d.js` perkurtas).
- Taikymas: `N.Apdaila.finish` (kambarys / tipas / šlapios / visi / akcentinė siena) ir `N.Apdaila.openings` (dydis, rėmas, kaina, masinis keitimas) – grynos funkcijos P skydeliui; testai `apdaila-angos`, `apdaila-taikymas`, `apdaila-grindys`.
- `npm run test:apdaila` 12/12 žalia (su lokaliu `index.html` / `tools/materials-gen.js` pakeitimu – žr. prašymus P).
- Kainų pastaba K: surinkti langų €/m² (PVC ≈ 120–180, mediena-aliuminis ≈ 520–850, aliuminis ≈ 470–600) – PVC lentelės LAN-01 (210) aukštesnė už rinkos medianą, kiti kodai atitinka.
- Daroma: langai (rėmų / profilių variantai iš duomenų), durys (Porta kainoraštis), tada sienos, lubos. Nerasta: LT parduotuvių kainos (403), Barlinek / Kährs / Tarkett ir kt.; laukiu informatorių CSV (`duomenys/informatoriai`).

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js'` (ir vėliau kitus `apdaila-*.js`), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `app/index.html` – po `js/mat-picker.js` pridėti `<script src="js/apdaila-angos.js"></script>` (N.Apdaila.openings: langų / durų dydžio ir rėmo keitimas su kaina; N.Apdaila.finish jau įkeliamas su `mat-picker.js`).
- → P (skydelis, E1): API jungimas – `N.Apdaila.finish.quote/apply(p, roomId, 'floor'|'wall'|'ceil'|'tile', 'room'|'type'|'wet'|'all', matId)` ir `applySide`; `N.Apdaila.openings.quote(o, patch, p)` / `apply(p, id, patch)` / `applyMany(p, filter, patch)` / `matrix(o)`. Kiekvienas `apply` keičia `p` (+ `_rev`), skydelis kviečia `N.App.commit()`. Dukart paspaudus daiktą skydelis rodo `quote().delta` prieš patvirtinimą.
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
