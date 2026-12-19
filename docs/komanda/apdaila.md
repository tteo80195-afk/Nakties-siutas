# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 – pradėta (E0 baigtas).** Šaka `darbas/apdaila`. Savininko nėra 4 val. – dirbu nesustodamas, neaiškumus sprendžiu saugiausiu būdu ir užrašau čia.
- **Padaryta:**
  - **Grindys (1 užduotis, iš dalies):** `app/js/apdaila-grindys.js` – 50 bendrų tipų × 5–6 spalvų (281 N.MAT įrašas, kainos – kainyno `GRI-*` × daugiklis, prielaida – tikslinama) **ir 254 tikri gaminiai** (15 serijų su ≥ 5 dekorų: Artisan, Kronotex Exquisit / Aqua Amazone / Robusto / Mega Plus / Exquisit Plus, Winflex Pro / Rigid / Stabilo, Futura / Futura Robust, Classen, Egger Home, Senso, Aurora; + 72 mažesnės serijos, plytelės Marazzi, Herberia, FAP ir kt.). Duomenys: `data/materials/apdaila/grindys.csv` → `node data/materials/apdaila/gen-grindys.js` → PRODUKTAI blokas faile → `node tools/materials-gen.js`. Kiekvienas gaminys turi `src` (parduotuvė, šalis, https nuoroda, data, kaina) – rodoma parinkiklio užuominoje. EN vertimai užregistruojami tame pačiame faile.
  - **Šaltinio apribojimas:** visos patikrintos kainos – **vienos parduotuvės Merkur.si (Slovėnija, EUR)**; Lietuvos parduotuvės (Senukai, Ermitažas, Moki Veži, Bauhaus, Parketas.lt) iš šios aplinkos užblokuotos (403/503/neišsprendžiami). Kainos – gaminio (be įrengimo); programoje rodoma kaina = CSV kaina + kainyno darbo dalis `d` (prielaida – tikslinama). Informatorių CSV (LT kainos) pakeis / papildys.
  - **Nerasta (dar):** Barlinek, Kährs, Pergo, Tarkett, Quick-Step, Karndean, Moduleo, Parador, Meister ir kt. (nėra patikrinamo puslapio); tikras kamštis, mikrocementas, epoksidas, natūralus akmuo, prancūziška eglutė, ševronas, kvadratų parketas, darbo kainos „su įrengimu“. Eglutė – tik 3 Kronotex Herringbone laminatai.
  - **Langų ir durų keitimas (6 užduotis, 1 dalis):** `app/js/apdaila-angos.js` – `N.Apdaila.openings` (quote / matrix / apply / applyMany / limits / sizes / wallFit): dydis, rėmas, tipas, rankena, spalva su kaina tik per `N.Core.openingCost`; masinis keitimas (viena `_rev`, ≤ 50 ms). Testas `tests/apdaila-angos.js` (29).
  - **Apdailos taikymas (6 užduotis, 2 dalis):** `N.Apdaila.finish` (`mat-picker.js`) – scopeOf / quote / apply / sideQuote / applySide: kambarys / tipas / šlapios / visi + akcentinė siena, delta = tikras `derive` sąmatos pokytis. Testas `tests/apdaila-taikymas.js` (31).
  - Sugeneruota `data/materials/legacy/floor.json` ir `core/materials-data.js` (1079 medžiagos, N.MAT 1067/1067).
  - `npm run test:apdaila` – 12/12 žali (su lokaliu `index.html` / `tools/materials-gen.js` pakeitimu, žr. prašymus).
- **Daroma:** sienos, lubos, langai, durys – produktų duomenų rinkimas (gamintojų ir parduotuvių puslapiai, tik faktai: pavadinimas, gamintojas, serija, matmenys, spalva, kaina, nuoroda, data) → grindys, sienos, lubos, langai, durys. Neradus patvirtinimo – `patikrinta=ne`, kaina nerašoma.
- **Eilė:** 1 grindys (tikri gamintojai / serijos, raštai, kaina su įrengimu, mastelis) → 2 sienos → 3 lubos → 4 langai → 5 durys → 6 taikymo ir dydžio keitimo funkcijos → laiptų apdaila, vidaus palangės, grindjuostės, karnizai.
- **Stabdo:** žr. prašymus P žemiau. Kol jie neįvykdyti, šakoje `npm run test:apdaila` (materials) krenta, nes `app/index.html` ir `tools/materials-gen.js` nežino apie naują failą. Testams tai darau tik lokaliai, nekomituoju.

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js'` (ir vėliau kitus `apdaila-*.js`), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `app/index.html` – po `js/mat-picker.js` pridėti `<script src="js/apdaila-angos.js"></script>` (N.Apdaila.openings: langų / durų dydžio ir rėmo keitimas su kaina; N.Apdaila.finish jau įkeliamas su `mat-picker.js`).
- → P (skydelis, E1): API jungimas – `N.Apdaila.finish.quote/apply(p, roomId, 'floor'|'wall'|'ceil'|'tile', 'room'|'type'|'wet'|'all', matId)` ir `applySide`; `N.Apdaila.openings.quote(o, patch, p)` / `apply(p, id, patch)` / `applyMany(p, filter, patch)` / `matrix(o)`. Kiekvienas `apply` keičia `p` (+ `_rev`), skydelis kviečia `N.App.commit()`. Dukart paspaudus daiktą skydelis rodo `quote().delta` prieš patvirtinimą.
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
