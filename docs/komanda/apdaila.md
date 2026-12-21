# A – Apdaila

Sritis: grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/apdaila`. Testai: `npm run test:apdaila` (sąrašas `tests/sritys.json` + visi `tests/apdaila-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-apdaila.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Ką padariau šiandien (santrauka savininkui)

- **Grindys:** 82 tipai po 5–6 spalvas + 488 tikri gaminiai su kaina, gamintoju ir nuoroda; raštai – tiesiai, eglutė, prancūziška eglutė, kvadratai.
- **Sienos ir plytelės:** dažai, tapetai, dekoratyvinis tinkas, 3D plokštės, akmens imitacija; plytelių išdėstymas (tiesiai, perstumtos, eglutė, įstrižai). 147 RAL / NCS spalvos.
- **Lubos:** 16 šablonų (nuožulnios, su LED juostomis, apvadais, pakopinės, kasetinės, sijos, lamelės…), akustinės plokštės.
- **Langai ir durys:** 18 rėmų variantų, stiklo paketai su Ug, 220 durų gaminių (iš jų 93 lauko), 4 slaptų durų variantai (siena, knygų lentyna, veidrodis, liukas).
- **Grindjuostės, karnizai, palangės, laiptų apdaila:** 94 grindjuostės / karnizai, 69 palangės, 40 laiptų gaminių, kainos €/m.
- **Skydelis (dukart paspaudus):** apdailos sąrašas su paieška ir filtrais (tipas, spalva, kaina, gamintojas); „taikyti šiam kambariui / visiems panašiems / šlapioms / visiems“ su kainos pokyčiu prieš patvirtinant; langų ir durų dydis, rėmas, palangė su „taikyti visiems panašiems“.
- **3D:** grindjuostės, karnizai, palangės, slaptos durys, lubų šablonai.
- **Kainos prielaidos (tikslinamos):** lubų šablonai, slaptų durų kainos, montavimas €/m. Visos kitos kainos – su šaltiniu ir data.
- **Trūksta:** laiptų kyliai ir balustrai, aliuminio palangės, akmens palangės; Senukai / Ermitažas buvo užblokuoti.
- **Testai:** `npm run test:apdaila` 16/16 žalia (su P pakeitimais iš prašymų žemiau).
- **→ P: galima sulieti** `darbas/apdaila` (script žymos, `loadApp`, `p-skydelio-api` testo pataisa – žr. „Prašymai“ apačioje).

## Būsena

- 2026-12-19 (2). Sulietas `darbas/p`; **skydelis prijungtas** (`apdaila-skydelis.js`, `N.ItemPanel`): kambarys – grindys / sienos / plytelės / lubos su **paieška ir filtrais** (tipas, spalva, kaina, gamintojas; `apdaila-paieska.js`), taikymas šiam | **visiems panašiems** | šlapioms | visiems su kainos pokyčiu; grindjuostė + karnizas; langas / durys – dydis, rėmas, varstymas, durų gaminys, vidaus / išorės palangė, **„Taikyti visiems panašiems“** (ta pati rūšis + dydis + rėmas / tipas); laiptų apdaila.
- **Lubos:** 16 parametrinių šablonų (nuožulnios, dviejų nuolydžių, skliautas, LED perimetre / centre / dvi juostos, apvadas, 1–2 pakopų, kasetinės, sijos, lamelės, kniauke, plaukianti, apvali niša) = N.MAT `lt-*` (kaina LUB-01 × mult – **prielaida, tikslinama**) + 37 akustinės plokštės (Ecophon, Rockfon, Knauf; dalis kainų be PVM – žr. šaltinį).
- **Duomenys:** +85 grindjuostės (iš viso 94), 69 palangės (52 vidaus / 17 išorės), 40 laiptų apdailos (pakopos, dangos, turėklai), 147 RAL / NCS spalvų (hex apytiksliai), 93 lauko durys (iš viso 220 durų). Spragos: laiptų kyliai / balustrai, aliuminio palangės RAL, akmens palangės, ąžuolo grindjuostės, slaptų durų kainos (tik Porta HIDE varčia 134–197 €; kitos – prielaida).
- **3D** `parts3d/apdaila-3d.js`: grindjuostės, karnizai, palangės, slaptos durys (knygų lentyna, veidrodis), lubų šablonai (jungiasi apvyniojant `buildOpenings`, P failų nekeičiau).
- Eilutės sąmatai: `N.Apdaila.finishLines(p)` (grindjuostės, karnizai, palangės, laiptai) – **K** turi įtraukti į sąmatą; šiuo metu jos tik rodomos skydelyje. Testai: `npm run test:apdaila` 16/16 (nauji `apdaila-skydelis`, `apdaila-3d`).

- **Plytelių zonos** (`apdaila-zonos.js`, 3D `ap3Zones`): virtuvės prijuostė, dušas, vonios sienos iki 120 cm, sienos iki lubų – eglutė / perstumtos / įstrižai, listelio apvadas (6 spalvos), angos išpjautos; skydelyje „Plytelių zona“. **3D kokybė:** blizgesys (`mat.gloss` arba iš pavadinimo: blizgi / matinė / pusiau matinė) ir siūlių spalva (`mat.joint`) PBR; **BOM:** `N.Apdaila.bom(p)` (gaminiai, kiekiai su 10 % atliekų, lazdos, kaina, nuoroda).

## Prašymai

- → P: `app/index.html` – pridėti `<script src="js/apdaila-grindys.js"></script>` iškart po `js/catalog-plus.js` (prieš `catalog-ui.js`). Kodėl: nauji N.MAT grindų įrašai (catalog*.js – I failai, todėl savo failas). Tolimesni mano failai (`apdaila-sienos.js`, `apdaila-lubos.js`, `apdaila-langai.js`, `apdaila-durys.js`) eis tuo pačiu pagrindu; tuos prašymus pridėsiu prie šio sąrašo.
- → P: `tools/materials-gen.js`, `loadApp()` failų sąraše po `'catalog-plus.js'` pridėti `'apdaila-grindys.js', 'apdaila-sienos.js'` (durys ir langai į N.MAT nepatenka), kad generatorius matytų naujus N.MAT; po to paleisti `node tools/materials-gen.js` (mano sugeneruoti `data/materials/legacy/floor.json` ir `core/materials-data.js` jau įdėti šakoje – generavimas turi duoti tą patį rezultatą).
- → P: `app/index.html` – po `js/apdaila-grindys.js` pridėti dar `apdaila-sienos.js`, `apdaila-durys.js`, `apdaila-langai.js` (ta pačia vieta; `apdaila-durys.js` ir `apdaila-langai.js` privalo būti po `catalog.js` ir po `core/openings.js`); po `js/mat-picker.js` pridėti `<script src="js/apdaila-angos.js"></script>` (N.Apdaila.openings: langų / durų dydžio ir rėmo keitimas su kaina; N.Apdaila.finish jau įkeliamas su `mat-picker.js`).
- → P (skydelis, E1): API jungimas – `N.Apdaila.finish.quote/apply(p, roomId, 'floor'|'wall'|'ceil'|'tile', 'room'|'type'|'wet'|'all', matId)` ir `applySide`; `N.Apdaila.openings.quote(o, patch, p)` / `apply(p, id, patch)` / `applyMany(p, filter, patch)` / `matrix(o)`. Kiekvienas `apply` keičia `p` (+ `_rev`), skydelis kviečia `N.App.commit()`. Dukart paspaudus daiktą skydelis rodo `quote().delta` prieš patvirtinimą.
- → P: `package-lock.json` neatitinka `package.json` (trūksta `playwright@1.63.0`), todėl `npm ci` nepasileidžia švarioje kopijoje.
- → P: `docs/golden-changes.md` / schema – apdailos lizdai, kuriems modelyje dar nėra lauko: `r.skirting` (grindjuostė), `r.cornice` (karnizas / lubų juostelė), `o.sillMat` (vidaus / išorės palangė), laiptų apdaila (`stairs.finish`: pakopos, kylis, turėklas). Duomenys paruošti: `N.APDAILA.trims` (+ `trimCost`), `LAN-07/08`; takeoff eilutes sudaro K.
- → P: 3D durų atvaizdavimas pagal `N.DOOR_TYPES[k].secret` (`wall` | `bookcase` | `mirror` | `hatch`); kol nėra – piešiamas stilius `hidden`. Slaptas kambarys: sienos plokštė = kaip kambario siena, knygų lentyna = lentynos su knygomis, veidrodis = veidrodinis paviršius, liukas = grindų angos dangtis.
- → K: `N.WIN_STYLES` fiksuotas langas kainuoja tiek pat kaip varstomas; pardavėjų kainų taškuose fiksuotas ≈ 0,8 × varstomo (veka-langai.lt, 600×600: 95,44 vs 119,85 €). Keisti – tik su `golden-changes.md` įrašu.
- → P: `app/index.html` – nauji script'ai (tvarka): `js/apdaila-papildymai.js`, `js/apdaila-lubu-sablonai.js`, `js/apdaila-paieska.js`, `js/apdaila-trims.js`, `js/apdaila-zonos.js`, `js/apdaila-bom.js` iškart po `js/apdaila-langai.js`; `js/apdaila-skydelis.js` po `js/ui-item.js`. Taip pat `tools/materials-gen.js` `loadApp()` – po `'apdaila-sienos.js'` pridėti `'apdaila-lubu-sablonai.js'` (naujos N.MAT `lt-*` lubos) ir perkurti `node tools/materials-gen.js`. Kodėl: skydelis, paieška, 16 lubų šablonų. (Lokaliai testuoju su tais pakeitimais, nekomituoju.)
- → P: `tests/p-skydelio-api.js` – `list()` ir `for()` tikrinimai tikisi tik `test-*` dalių; po mano registracijų (`apdaila-apdaila`, `apdaila-angos`, `apdaila-laiptai`) krenta 2 patikrinimai – filtruoti pagal `test-` prefiksą.
- → K: sąmatai – `N.Apdaila.finishLines(p)` grąžina `[{ room|opening|item, kind: skirting|cornice|sill-in|sill-out|stair-tread|stair-riser|stair-rail, id, name, qty, unit, price, total, src }]` (grindjuostės / karnizai / palangės / laiptų apdaila; montavimo €/m – prielaida `N.APDAILA.trimLabour`, `sillLabour`). Lubų šablonai jau kainuojami per `r.ceil = lt-*` (PriceBook LUB-01 × mult).
- → P (neprivaloma): jei norite aiškaus kvietimo vietoje apvyniojimo – `buildScene` (e-view.js) po `buildOpenings` pridėti `buildApdaila(ctx, li)` (`ctx.ap3Done` apsaugo nuo dubliavimo); lubų šablonai kambario lauke `r.ceilP` (perrašo parametrus), schemoje – neprivalomas laukas.
- → K: `N.Apdaila.bom(p)` grąžina apdailos pirkinių sąrašą `[{ group, id, name, qty, unit, buy: { qty, unit, note }, price, total, src }]` (tikri gaminiai su šaltiniu: grindys / sienos / lubos, grindjuostės, karnizai, palangės, laiptų apdaila, plytelių zonos, langai, durys) – prašau sujungti su `N.BOM` (quantities.js) arba rodyti kaip „Apdailos pirkiniai“; `N.Apdaila.finishLines(p)` – sąmatos eilutės tiems patiems elementams (įskaitant `tile-zone`, `tile-border`).
- → P: schema – `r.tileZones` ([{ preset, edge, s0, s1, y0, y1, mat, border?: { y, h, col } }], aprašas `app/js/apdaila-zonos.js` viršuje), `r.ceilP` (lubų šablono parametrų perrašymai). Langų / durų 3D detalės (varčių skaidymas pagal stilių, stiklo atspindžiai – `MATS.glass`, rankenų modeliai) yra `parts3d/b-build.js` (P) – kol kas nekeičiau; jei norite, kad padaryčiau – leiskite redaguoti `buildWindow` / `buildDoor` arba pridėkite kabliuką `N.Apdaila3D.window(grp, o, D)`.
- ← P (2026-12-20): schema – `r.tileZones`, `r.ceilP` (neprivalomi; netinkama forma – įspėjimas, `core/schema.js`, core testas). Slaptų durų 3D (`secret`) – P `b4-slaptas.js` (E3.3); jūsų `ap3Secret` jį dubliuoja – žr. p.md prašymą.
