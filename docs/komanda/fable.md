# FABLE – „Viskas namuose“ (šaka `darbas/fable`, sulieja P)

Bendras sąrašas: `docs/VISKAS-NAMUOSE.md` (generuoja `node tools/fable-gen.js` iš `app/data/katalogas/fable-saltinis.json`).
Testas: `node tests/fable-viskas.js` (su naršykle, ~1,5 min.) arba `node tests/fable-viskas.js --be-narsykles` (2 s).

## Būsena
- 12:55 UTC: sąraše 123 eilutės – „yra“ 100 (81 FABLE + 19 kitų sričių katalogų), „nėra“ 23 (su siūlomu savininku). `node tests/fable-viskas.js` – 1257 patikros OK.
- 37 paviršių tipai (14 grindų, 15 sienų, 8 lubų) × 6–7 spalvos × 3 kainos lygiai = 675 medžiagos; 44 įrangos tipai × 6 spalvos × 3 lygiai = 792 variantai. Kainos preliminarios (rinkos orientyras), sąmatoje – kainyno kodas × daugiklis (bazė – `prices-sheet.js`), sąmatos eilutė = katalogo kaina.
- Paviršiai pasirenkami per esamą „Rinktis iš katalogo“ (Grindys / Sienos / Lubos): keičiasi `r.floor / r.wall / r.ceil`, 3D (procedūrinė tekstūra) ir kaina.
- Įranga: pažymėjus patalpą – skydelyje „Įranga ir poilsis → Pridėti iš katalogo“; pažymėjus FABLE daiktą – „Rinktis iš katalogo“ (tipas, kainos lygis, spalva). Tas pats katalogo dialogas (`N.VariantaiUI.dialog`). Daiktai taip pat yra baldų paletėje (grupės Pirtis, Sportas, Svetainė, Kabinetas, Techninė, Garažas, Elektra, Aplinka).
- Failai: `app/js/fable-data.js` (sugeneruota), `fable-tekstura.js` (14 raštų, 3 kokybės lygiai), `fable-modeliai.js` (44 modeliai per `N.FURN_EXT.fable`, 3 kokybės lygiai), `fable-viskas.js` (registracija ir jungtis), `app/data/katalogas/fable-{grindys,sienos,lubos,iranga}-variantai.json` (1467 įrašai pagal katalogo schemą).
- Trečiųjų šalių išteklių nėra – viskas procedūriška (`docs/licencijos.md` nekeistas).
- Kitų sričių testai su FABLE eilute `index.html`: `materials`, `viena-kaina`, `baldu-kainos`, `t37-katalogas`, `pasirinkimai`, `variantai-programoje`, `katalogas-variantai`, `interjeras-katalogas` – OK. `kaina-nedingsta` (1/9), `apdaila-skydelis` (3/23) ir `materials.node` (80) krenta ir BE FABLE eilutės (patikrinta) – ne FABLE.

## Kaip prijungta nekeičiant kitų failų
- `N.MAT[id]` – neišvardijama savybė su `dyn: true` (parinkikliai ir `N.Core.materials.coverage()` nepakinta; įrašų `data/materials` FABLE medžiagoms nėra), `N.ITEMS[cat]` (ekonominis ir premium – `hidden`), `N.FURN_EXT.fable`, `N.ItemPanel.register('fable-iranga')`.
- Katalogas: `N.Variantai.load` apgaubiamas vykdymo metu – po `indeksas.json` failų papildomai įkeliami `fable-*-variantai.json` ir prijungiami prie `grindys / sienos / lubos` bei naujos kategorijos `iranga`. Miniatiūros – `N.Variantai.piesk`, 3D peržiūra – `N.KatGfx.gen3d` (apgaubti tik įrašams `FBL-…`).
- 3D tekstūra: `N._matOf(id, opts)` grąžinamai (talpykloje esančiai) medžiagai uždedamas savas `map` – grindims `{}`, sienoms `{overlay:true}`, luboms `{side: BackSide}`.

## Prašymai
→ P: `app/index.html` – VIENA eilutė po `<script src="js/ui-variantai.js"></script>` (ji jau yra šioje šakoje, koordinatoriaus leidimu):
  `<script src="js/fable-data.js"></script><script src="js/fable-tekstura.js"></script><script src="js/fable-modeliai.js"></script><script src="js/fable-viskas.js"></script>`
  Be jos FABLE medžiagų ir daiktų programoje nėra (testas tada skriptus įkelia pats ir apie tai parašo).
→ P: `app/js/ui-variantai.js` – KLAIDA: po „Pasirinkti šį variantą“ (ir paspaudus ×) langas `#vkdlg` lieka ant viršaus: `dlg.hidden = true` neveikia, nes `cssText` turi `display:flex`. Pataisymas: `close()` rašyti `dlg.style.display = 'none'`, o `open()` – `dlg.style.display = 'flex'` (arba CSS `#vkdlg[hidden]{display:none}`). Kol nepataisyta, tą CSS taisyklę įdeda `fable-viskas.js`.
→ P: (nebūtina) švaresnis kabliukas `parts3d/a-core.js` `getTexture(mat)` pradžioje: `if (mat.fable && N.Fable && N.Fable.tekstura3d) { const t = N.Fable.tekstura3d(mat); if (t) return t; }` ir `tileKey` / raktas su `mat.id` – tada nereikėtų keisti medžiagos po sukūrimo.
→ VARIANTAI: `app/data/katalogas/indeksas.json` – jei norite, kad mygtukų skaičiai („Grindys (1024)“) apimtų FABLE, įtraukite `fable-grindys-variantai.json` (258), `fable-sienos-variantai.json` (273), `fable-lubos-variantai.json` (144); `fable-viskas.js` dvigubai neprijungia (tikrina `FBL-` id).
→ I (INTERJERAS) / L (APLINKA) / A (APDAILA): `docs/VISKAS-NAMUOSE.md` skyrius „Dar nėra“ – eilutės su jūsų srities žyma.
→ P: vertimai EN – FABLE pavadinimai kol kas tik LT (naujo `i18n-en-fable.js` nekūriau, kad nereikėtų dar vienos eilutės `index.html`).
→ P / M: `data/materials` – jei FABLE medžiagos turi patekti į `N.Core.materials` (dokumentų lentelės, PBR rinkiniai), jas reikia sugeneruoti `tools/materials-gen.js`; dabar jos veikia tik per `N.MAT` (3D, sąmata, katalogas).
