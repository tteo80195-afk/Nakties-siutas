# V2-E7 medžiagų sistema (agentas MM)

## Kas padaryta
- `data/materials/schema.json` – medžiagos įrašo schema (vaizdas: `pbr.set`, `pbr.realSize` mm, `pbr.fit`, `pattern`, `tint`; statyba: `build.price {code, mult, perThicknessMM}`, `complex`, `includes`, λ, tankis, degumo klasė; `source.license` ∈ {CC0, MIT, Zlib, own}).
- `data/materials/MAT-*.json` – 36 + 3 pavyzdinės medžiagos iš ARCHITEKTURA-v2-moduliai.txt (dokumente rašoma „35“, lentelėje 36 eilutės) ir 8 produktų apdailos (lizdai front, carcass, frame.in/out, fabric, fence; kaina – produkto).
- `data/materials/legacy/*.json` – 474 įrašai `MAT-N-*`, sugeneruoti iš N.MAT (`node tools/materials-gen.js`): kiekvienas N.MAT id (509) turi lygiai vieną atitikmenį (`legacyId`), 0 trūkstamų. Kodas × daugiklis = N.MAT (sąmata nesikeičia).
- `data/materials/sets.json` (10 ambientCG rinkinių, tikri matmenys, lentų skaičius tekstūroje), `slots.json` (15 dokumento lizdų + lawn, fence, water, layer; paletės vaidmenys).
- `data/palettes/*.json` – 15 stilių (`PAL-<raktas>`, išorės vaidmenys facade.main, facade.accent, plinth, roof.cover, frame.out, paving, fence + vidaus) ir 8 paketai (`PACK-<id>`, paletė + baldų rinkinys).
- `data/rules/materials/lt-medziagos.json` – R-MAT-COMPLEX-INSUL (block).
- `app/js/core/materials-data.js` (sugeneruota) ir `app/js/core/materials.js` – `N.Core.materials`.
- 3D kabliukai (`parts3d/a-core.js`, `a-pbr.js`, `a-scan.js`): plytelės dydis, lentos plotis ir skenuotas rinkinys imami iš medžiagos įrašo; be įrašo – senas elgesys.

## Testai
- `tests/materials.node.js` – be naršyklės: 6072 patikros (schema, JSON = JS, aprėptis 509/509, €/m² lentelė 39/39 = PriceBook, licencijos, taisyklė 80 atmesta / 80 leista, paletės atkuria N.STYLES ir paketus).
- `tests/materials.js` – programoje: N.MAT 509/509, €/m² 511/511, 3D rinkinys ir pakartojimas iš įrašo 35/35, 15 stilių per paletes = N.applyStyle (45 bandymai, 3 šablonai).
- `tests/ren-mastelis.js` (išplėsta): plytelė 60×60 – 599,9×600 / 600×600 mm (procedūrinė / skenuota), lenta 180 mm – 180 / 180 mm, laminatas 190 – 190 / 190, terasa 140 – 140 / 140.
- Auksiniai vaizdai 29/29 be skirtumų.

## Nukrypimai ir savininko sprendimai
- Lauko dangos: V2-E8 (`site-prices.js`) N.MAT perkėlė į lapo „Aplinka“ kodus. Medžiagos naudoja tuos pačius kodus kaip N.MAT: MAT-PAV-BLOCK DNG-01 27 €/m² (dokumente APL-03 65), MAT-GRAVEL DNG-04 16 (APL-04 18), MAT-LAWN AUG-05 3,5 (APL-05 3,5), MAT-DECK-COMP TER-01 67 (APL-06 95). Dokumento kodai ir sumos tikrinami atskirai. Reikia savininko sprendimo, kurį lapą laikyti tiesa.
- `lod.render` = 1K: 2K failų repozitorijoje nėra.
- Siūlė: rašte įrašyta 2 mm (dokumentas), bet atvaizdavimas lieka 3 mm (marmuras 2 mm). Eglutė: įraše 110×660, procedūrinė tekstūra lieka L = 4W.
- Šeimų taisyklės pagal pavyzdžius pakeitė vaizdą: dažai, GK lubos, epoksidas ir falcinė skarda – tik procedūrinė tekstūra (be Plaster001 / Concrete034 / CorrugatedSteel007A); terasa – WoodSiding008. Lentos dabar tikro pločio (parketas 180, laminatas 190, vinilas 180, dailylentės 120–140 mm). Anksčiau procedūrinė lenta buvo 200 mm, skenuota juostelė – 75 mm. Mozaika: 25 mm (anksčiau 50).
- `N.applyStyle` pats palečių neskaito: paletė yra pilnas stiliaus aprašas (`styleOf`), o lygiavertiškumas patikrintas testu.

## E7 užbaigimas (2 dalis)
- **Lauko dangos:** koordinatoriaus sprendimas – vienintelis šaltinis yra lapas „Aplinka“ (`site-prices.js`). Dokumento APL-* kodai tikrinami tik kaip „nukrypimas įrašytas `build.note`“ ir nekrenta.
- **Taisyklės:** R-MAT-COMPLEX-INSUL dabar užrašyta N.Core.Rules formatu (`each` / `assert` / `msg` / `fix`, sritis „assembly“) ir vertinama `N.Core.Rules.evaluate`.
  - `materials.js` paliko tik faktus (`assemblyFacts`) ir ploną kvietimą (`checkAssembly`).
  - „Pataisyti“ – `Rules.fixes['mat.splitComplex']`: FAS-01 → FAS-10 (MAT-PLASTER-EXT-W), šiltinimas lieka sluoksniu.
  - Su MA suderinta (variantas a): `tests/modulis-a.js` tikrina tik `N.RULES_DATA.interior`. Medžiagų taisyklės registruojamos `N.RULES_DATA.materials` (`core/materials-data.js`, kiti skyriai neliečiami). `checkAssembly` = `Rules.check('assembly', {asm, finish})`. Generatorius tikrina, kad id būtų unikalūs ir tarp interior taisyklių.
- **Siūlė iš įrašo:** 2 mm (procedūrinė `pbrSpec.groutMM`, skenuota `scanTiles`); `mat.tileJoint` (produkto konfigūracija) turi pirmenybę prieš įrašą.
  - Skenuotoms plytelėms su siūle, plonesne už tekselį, drobė 2K (`lod.render`), kitaip lieka 1K.
  - 2 mm siūlės pločio 1K tekstūroje (2,3–4,7 mm/tekselis) išmatuoti neįmanoma, todėl testas tikrina, su kokia siūle tekstūra sukurta.
- **Eglutė iš įrašo:** L = h / w, tekstūra = 2L·W. MAT-FLR-OAK-HB renderyje išmatuota **109,2 × 659,3 mm** (įrašas 110 × 660; įstrižainių autokoreliacija).
- **UI:** `app/js/mat-picker.js` (N.MatPicker) – grindų, sienų, plytelių, lubų, lauko dangų, fasado ir stogo dangos variantai pagal lizdą iš N.Core.materials.
  - Kortelėje: peržiūra, tikras dydis („60×60 cm, siūlė 2 mm“, „lenta 18×180 cm“), €/m² iš PriceBook, licencija („CC0 · ambientCG“ / „savas raštas“).
  - Paaiškinime: kodas × daugiklis ir šaltinis.
  - Išorėje fasadas ir danga suskleisti į `<details>`, santraukoje – dabartinis pasirinkimas. Tai Modulio C šablonas; radiniai-c T14 < 5200 px – OK.
  - Pasirinkimas eina per esamus `data-*` veiksmus → `N.App.commit()`. Testas: grindys pakeistos, sąmata 193 535 → 193 654 €, 3D paviršius su nauja tekstūra; fasadas → maumedis, sąmatoje FAS-09.

![Medžiagų parinkiklis](medziagos-e7-parinkiklis.png)
- **EN:** 12 parinkiklio užrašų įrašyti į `app/js/i18n-en.js` ranka, tuo pačiu formatu. `tools/i18n-extract.js` perrašytų visą failą (−1693 / +3189 eilučių), todėl nenaudotas. `tests/materials.js` tikrina EN parinkiklį.

## Apdaila: parduotuvės prekės APD-* (3 dalis)
- **Įrašai.** 23 S5 eilutės (`data/catalog/kat-papildymas.json`, lapas „Apdaila“) tapo pilnais `MAT-APD-*` įrašais `data/materials/legacy/apdaila.json` (`node tools/materials-gen.js`):
  - 6 akmens masės plytelės, 3 laminatai, 3 viniliai, 1 sienų plytelė, 7 dažai, 3 tapetai;
  - `legacyId` = KAT id (N.MAT per `kat-import.js`);
  - tikras dydis iš lentelės: plytelė w×d, siūlė 2 mm (prielaida); lenta – plotis d × ilgis w;
  - lizdas (floor / wall.in; lubų dažai – ceiling + wall.in);
  - CC0 rinkinys pagal tipą: plytelės – Tiles107, laminatas / vinilas – WoodFloor051 (pagal lentos plotį), tapetai – naujas ambientCG **Wallpaper001A** (CC0, įrašytas `docs/licencijos.md`); dažai – procedūrinė (kaip MAT-PAINT-*);
  - spalva – HEX iš lentelės;
  - `shop`: kaina ir vienetas, intervalas, lojalumo kaina, pakuotė (m², dėžė, rulonas, l → m²), šaltinis, data, būsena („TODO-patikrinti“ rodoma kaip „prielaida – tikslinama“).
  - Sąmatos €/m² = PriceBook (KAT kodas: lentelės kaina + darbas).
- **Parinkiklis.** Ženkliukas **„parduotuvė“**, šaltinio domenas ir pakuotė kortelėje; paaiškinime – parduotuvės kaina, lojalumo kaina, pakuotė, šaltinis ir data.
- **Dokumento lentelė (36 eil.).** Visos medžiagos turi PBR žemėlapį ir tikrą mastelį:
  - kilimas (anksčiau be PBR) – procedūrinis;
  - skalūnas ir fibrocementas – procedūrinis plytelių generatorius su rašto dydžiu ir siūle; tas pats ir visiems FAS-04 fibrocemento fasadams;
  - dažai, GK lubos, epoksidas, kilimas, žvyras – `pbr.realSize` = procedūrinės tekstūros pakartojimas, kurį skaito `a-pbr.js`;
  - falcai – žingsnis iš rašto (500 mm).
- **Testai:**
  - `materials.node.js`: APD 23/23, dokumento lentelė 36/36;
  - `materials.js`: 3D rinkinys ir pakartojimas 58/58 (pavyzdinės + APD), dokumento lentelė 3D PBR + mastelis 36/36, parduotuvės grindų kortelių 12;
  - `ren-mastelis.js`: MAT-APD-P02 1198×598 → 1197,9×597,9 / 1197,8×597,5 mm, MAT-APD-G01 188 → 188,1 / 187,8 mm;
  - golden 29/29.

![Parduotuvės apdaila parinkiklyje](medziagos-e7-parduotuve.png)

## Taikyti visiems, dažų spalvos (4 dalis)
- **Taikyti visiems.** Po grindų, sienų, plytelių ir lubų parinkikliu yra mygtukai: „Visiems kambariams (n)“, „Visiems „<tipas>“ (n)“ (rodomas, kai yra kitų to tipo patalpų) ir „Visoms šlapioms patalpoms (n)“ (ne lubos).
  - Paspaudus rodomas patvirtinimas su **sąmatos pokyčiu**, apskaičiuotu iš klono (`N.Core.derive(q).cost`). „Taikyti“ visas patalpas pakeičia vienu `N.App.commit()` – vienas Ctrl+Z.
  - Testas (seimos-100, grindys): parodytas pokytis 145 € = tikras pokytis; vienas atšaukimas atstato visas patalpas.
- **Dažų spalva** (lizdai wall.in ir ceiling):
  - 60 spalvų paletė `data/materials/paint-colours.json` (projekto duomenys, own), NCS / RAL atitikmenys pažymėti „≈“ ir „apytiksliai – prielaida, tikslinama“;
  - savas HEX ir „Naudotos neseniai“ (8, localStorage).
  - Spalva saugoma kaip atspalvis „<medžiaga>~rrggbb“: ta pati medžiaga, kodas ir kaina, kita spalva. Sąmata nepasikeičia (testas: suma ta pati), 3D – nauja spalva.
  - Įkeliant projektą ir atšaukiant atspalviai atkuriami į N.MAT (`N.MatPicker.ensure`); kataloguose atskirai nerodomi.
- **Ženkliukas.** „parduotuvė“ – bendras `N.UI.badge('shop')` (.bdg-shop); savas spalvos taisyklės pašalintos, liko tik išdėstymas.

![Dažų spalvos ir „Taikyti visiems“](medziagos-e7-dazai.png)

## Akcentinė siena (5 dalis)
- **Pasirinkimas.** Spustelėjus sieną plane, sienos skydelyje kiekvienam besiribojančiam kambariui yra „Akcentinė siena – „<kambarys>““:
  - 60 spalvų paletė (atspalvis, kaina nesikeičia);
  - sienų dangų tinklelis (dydis, €/m², licencija);
  - „Kaip kitos sienos“.
- Kambario skydelyje po sienų parinkikliu – „Viena siena“ mygtukai (Siena n · ilgis · dabartinė danga), kurie pažymi tą sieną plane. 3D – esamas dažymo įrankis (spustelėjus sieną, `parts3d/f-edit.js`), tas pats `r.sideMat`.
- **Duomenys.** Esamas modelis `r.sideMat = {kraštinės indeksas: N.MAT id}` (`styles.js`): 3D jį jau rodo (`b-build.js`), kiekiai – `core/takeoff.js`.
  - Sąmatoje: tos sienos m² su jos medžiaga (eilutė „… (viena siena)“), likusios – kambario medžiaga.
  - Kiekvienas pasirinkimas – vienas `N.App.commit()` (vienas Ctrl+Z).
- **Testas** (seimos-100, „Virtuvė su svetaine“, ilgiausia siena 9,6 m → klinkeris SAP-07):
  - eilutė „viena siena“ 21,4 m², o kambario sienų dangos eilutė sumažėja tiek pat;
  - sąmata +908 €: 877 € tiesioginių + sąmatos priedai;
  - 3D – klinkerio tekstūra; spalva tai pačiai sienai – kaina nepasikeitė; du atšaukimai grąžina pradinę būseną.
- Šablonų kiekiai nepasikeitė, golden 29/29.
