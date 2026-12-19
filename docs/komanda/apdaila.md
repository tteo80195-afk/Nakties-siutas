# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 – pradėta (E0 baigtas).** Šaka `darbas/apdaila`. Savininko nėra 4 val. – dirbu nesustodamas, neaiškumus sprendžiu saugiausiu būdu ir užrašau čia.
- **Padaryta:**
  - `app/js/apdaila-grindys.js` – grindų tipai × spalvos kaip N.MAT įrašai (grupė `floor`): 50 tipų, 281 spalva (kiekvienas tipas ≥ 5). Kainos – tik iš kainyno kodų `GRI-*` × daugiklis (daugikliai – prielaida – tikslinama, kol patikrinti gamintojų duomenys); savų kainų nėra. Papildomi laukai `fam`, `famName`, `colName` – grupavimui parinkiklyje. EN vertimai užregistruojami tame pačiame faile.
  - Sugeneruota `data/materials/legacy/floor.json` ir `app/js/core/materials-data.js` (825 medžiagos, N.MAT 813/813 su atitikmeniu, schemos klaidų 0).
- **Daroma:** produktų duomenų rinkimas (gamintojų ir parduotuvių puslapiai, tik faktai: pavadinimas, gamintojas, serija, matmenys, spalva, kaina, nuoroda, data) → grindys, sienos, lubos, langai, durys. Neradus patvirtinimo – `patikrinta=ne`, kaina nerašoma.
- **Eilė:** 1 grindys (tikri gamintojai / serijos, raštai, kaina su įrengimu, mastelis) → 2 sienos → 3 lubos → 4 langai → 5 durys → 6 taikymo ir dydžio keitimo funkcijos → laiptų apdaila, vidaus palangės, grindjuostės, karnizai.
- **Stabdo:** žr. prašymus P žemiau. Kol jie neįvykdyti, šakoje `npm run test:apdaila` (materials) krenta, nes `app/index.html` ir `tools/materials-gen.js` nežino apie naują failą. Testams tai darau tik lokaliai, nekomituoju.

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js'` (ir vėliau kitus `apdaila-*.js`), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
