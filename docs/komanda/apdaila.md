# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19. **Grindys:** 60 bendrų tipų × 5–6 spalvų + 254 tikri gaminiai (Artisan, Kronotex, Winflex, Futura, Classen…; Merkur.si SI); raštai tiesiai, eglutė, **prancūziška eglutė** (`chevron`), **kvadratai** (`squares`) – naujos besiūlės tekstūros tikru masteliu (`a-pbr.js`, `view3d.js` perkurtas).
- **Sienos / lubos:** 124 gaminiai (sienų plytelės, tapetai, tinkas, 3D / medinės plokštės, akmens imitacija, lubų plokštės) – LT parduotuvės, €/m² iš CSV (įprasta, ne akcijos kaina); 76 dažų gaminiai – `data/materials/apdaila/dazai.json` (nuoroda, į kainą nejungta).
- **Durys:** 107 gaminiai į `N.DOOR_TYPES` (Porta kainoraštis, vidaXL, Hörmann). **Langai:** 18 rėmų variantų (PVC profiliai × kaina, medis–aliuminis pagal rūšį) + 236 patikrinti kainos taškai (`N.APDAILA.windowRef`); `core/openings.js` taiko `fr.mult`.
- **Funkcijos P skydeliui:** `N.Apdaila.finish` (kambarys / tipas / šlapios / visi / akcentinė siena) ir `N.Apdaila.openings` (dydis, rėmas, kaina, masinis keitimas). Testai `apdaila-*` žali.
- Duomenų generatoriai: `data/materials/apdaila/gen-*.js` (CSV → JS). Sienų duomenis agentas ištraukė per santraukos įrankį – reikia antro patikrinimo (Opus). Trūksta: dažai su NCS/RAL (29 iš 40), mikrocementas, medinės / akustinės lubos, lauko durys (nėra patikrintų kainų), slaptos durys, tikras kamštis.
- **Kitas (pirmas):** integruoti informatorių CSV (`origin/duomenys/informatoriai:data/informatoriai/{grindys 246, langai 42, durys 59}.csv`; formatas `;`, kaina `9,99`, matmenys `1375×188×12` mm, LT parduotuvės Ermitažas / Pigu / kaina24) į `data/materials/apdaila/gen-*.js` – LT kainos pakeis Slovėnijos (Merkur.si) kainas. Toliau: laiptų apdaila, vidaus palangės, grindjuostės, karnizai; sienų duomenų antras patikrinimas.

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js', 'apdaila-sienos.js'` (durys ir langai į N.MAT nepatenka), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `app/index.html` – po `js/apdaila-grindys.js` pridėti dar `apdaila-sienos.js`, `apdaila-durys.js`, `apdaila-langai.js` (ta pačia vieta; `apdaila-durys.js` ir `apdaila-langai.js` privalo būti po `catalog.js` ir po `core/openings.js`); po `js/mat-picker.js` pridėti `<script src="js/apdaila-angos.js"></script>` (N.Apdaila.openings: langų / durų dydžio ir rėmo keitimas su kaina; N.Apdaila.finish jau įkeliamas su `mat-picker.js`).
- → P (skydelis, E1): API jungimas – `N.Apdaila.finish.quote/apply(p, roomId, 'floor'|'wall'|'ceil'|'tile', 'room'|'type'|'wet'|'all', matId)` ir `applySide`; `N.Apdaila.openings.quote(o, patch, p)` / `apply(p, id, patch)` / `applyMany(p, filter, patch)` / `matrix(o)`. Kiekvienas `apply` keičia `p` (+ `_rev`), skydelis kviečia `N.App.commit()`. Dukart paspaudus daiktą skydelis rodo `quote().delta` prieš patvirtinimą.
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
