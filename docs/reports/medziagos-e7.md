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
