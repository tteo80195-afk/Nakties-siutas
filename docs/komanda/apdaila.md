# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- 2026-12-19. **Grindys:** 82 bendri tipai × 5–6 spalvų + 488 tikri gaminiai (25 serijos ≥ 5 dekorų; LT: Ermitažas, Senukai, Moki Veži – iš informatorių CSV; SI: Merkur.si). Raštai: tiesiai, eglutė, prancūziška eglutė, kvadratai; **plytelių išdėstymai** (perstumtos, trečdalis, įstrižai, eglutė) grindims ir sienoms; **sienų raštai** (dryžiai, lamelės, 3D rombai / bangos) – tikras mastelis, `a-pbr.js` + `view3d.js`.
- **Sienos / lubos:** 124 LT gaminiai (plytelės, tapetai, tinkas, 3D / medinės plokštės, akmens imitacija, lubų plokštės) + 4 lubų variantai su niša / šešėline siūle / LED (patikrintos darbo ir gaminių kainos; prielaida 1 m nišos 1 m² lubų) + 9 karnizai / grindjuostės (€/m) + montavimas 7 €/m.
- **Durys:** 154 gaminiai (Porta, vidaXL, Hörmann, Ermitažas; 27 lauko) + 4 slaptos durys (siena, knygų lentyna, veidrodis, grindų liukas; **kaina prielaida**). **Langai:** 18 rėmų variantų, 12 rėmų spalvų (RAL / laminatai), stiklų Ug (2 st. 1,1; 3 st. 0,5–0,6), 247 patikrinti kainos taškai.
- Funkcijos P skydeliui: `N.Apdaila.finish`, `N.Apdaila.openings`. Testai `apdaila-*` (6 failai) žali; `test:apdaila` – su lokaliu `index.html` / `materials-gen.js` pakeitimu.
- Trūksta duomenų: laiptų apdaila, vidaus / išorės palangės (gaminiai), slaptų durų kainos, dažai su NCS/RAL, mikrocementas, medinės / akustinės lubos, lauko durų PVC/aliuminio kainos – laukiu informatorių CSV. Sienų agento duomenys – antras patikrinimas (Opus).

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js', 'apdaila-sienos.js'` (durys ir langai į N.MAT nepatenka), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `app/index.html` – po `js/apdaila-grindys.js` pridėti dar `apdaila-sienos.js`, `apdaila-durys.js`, `apdaila-langai.js` (ta pačia vieta; `apdaila-durys.js` ir `apdaila-langai.js` privalo būti po `catalog.js` ir po `core/openings.js`); po `js/mat-picker.js` pridėti `<script src="js/apdaila-angos.js"></script>` (N.Apdaila.openings: langų / durų dydžio ir rėmo keitimas su kaina; N.Apdaila.finish jau įkeliamas su `mat-picker.js`).
- → P (skydelis, E1): API jungimas – `N.Apdaila.finish.quote/apply(p, roomId, 'floor'|'wall'|'ceil'|'tile', 'room'|'type'|'wet'|'all', matId)` ir `applySide`; `N.Apdaila.openings.quote(o, patch, p)` / `apply(p, id, patch)` / `applyMany(p, filter, patch)` / `matrix(o)`. Kiekvienas `apply` keičia `p` (+ `_rev`), skydelis kviečia `N.App.commit()`. Dukart paspaudus daiktą skydelis rodo `quote().delta` prieš patvirtinimą.
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
- → P: `docs/golden-changes.md` / schema – apdailos lizdai, kuriems modelyje dar nėra lauko: `r.skirting` (grindjuostė), `r.cornice` (karnizas / lubų juostelė), `o.sillMat` (vidaus / išorės palangė), laiptų apdaila (`stairs.finish`: pakopos, kylis, turėklas). Duomenys paruošti: `N.APDAILA.trims` (+ `trimCost`), `LAN-07/08`; takeoff eilutes sudaro K.
- → P: 3D durų atvaizdavimas pagal `N.DOOR_TYPES[k].secret` (`wall` | `bookcase` | `mirror` | `hatch`); kol nėra – piešiamas stilius `hidden`. Slaptas kambarys: sienos plokštė = kaip kambario siena, knygų lentyna = lentynos su knygomis, veidrodis = veidrodinis paviršius, liukas = grindų angos dangtis.
- → K: `N.WIN_STYLES` fiksuotas langas kainuoja tiek pat kaip varstomas; pardavėjų kainų taškuose fiksuotas ≈ 0,8 × varstomo (veka-langai.lt, 600×600: 95,44 vs 119,85 €). Keisti – tik su `golden-changes.md` įrašu.
