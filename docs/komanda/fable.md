# FABLE – „Viskas namuose“ (šaka `darbas/fable`, sulieja P)

Bendras sąrašas: `docs/VISKAS-NAMUOSE.md` (generuoja `node tools/fable-gen.js` iš `tools/fable-saltinis.json`).
Testai: `node tests/fable-viskas.js` (su naršykle, ~1,5 min.; `--be-narsykles` – 2 s), `node tools/variantai-validate.js`, `node tests/variantai-fable.js`.

## Būsena
- 13:05 UTC: sąraše 123 eilutės – „yra“ 100 (81 FABLE + 19 kitų sričių katalogų), „nėra“ 23 (su siūlomu savininku). `tests/fable-viskas.js` – 1259 patikros OK; `variantai-validate` – OK (4 failai, 1467 įrašai).
- 37 paviršių tipai (14 grindų, 15 sienų, 8 lubų) × 6–7 spalvos × 3 kainos lygiai = 675 medžiagos; 44 įrangos tipai × 6 spalvos × 3 lygiai = 792 variantai.
- Katalogas – pagal `docs/KATALOGAS-FORMATAS.md`: `app/data/katalogas/fable-{grindys,sienos,lubos,iranga}.json` + `fable-indeksas.json`, id `PF-…`, `saltinis.tipas: 'fable'`, visi su `taikymas`.
- Kainos: 61 pirmos pozicijos – KAINOS kodai `NAM-…-E/O/P` (sąmatos eilutė = katalogo kaina = K kaina × 1,1 rinkos); 20 antros partijos pozicijų – kol kas esamas kainyno kodas × daugiklis (orientacinė kaina).
- Paviršiai pasirenkami per esamą „Rinktis iš katalogo“ (Grindys / Sienos / Lubos): keičiasi `r.floor / r.wall / r.ceil`, 3D (procedūrinė tekstūra) ir kaina.
- Įranga: pažymėjus patalpą – „Įranga ir poilsis → Pridėti iš katalogo“; pažymėjus FABLE daiktą – „Rinktis iš katalogo“ (tipas, kainos lygis, spalva) – tas pats `N.VariantaiUI.dialog`. Baldų paletėje rodomi tik 13 tipų, kurių neturi kitos sritys (liftas, kaupiklis, rekuperatorius, baras, akvariumas, seifas, generatorius, dirbtuvių stalas, stalo tenisas, stalo futbolas, lauko dušas, malkinė, fontanas).
- Failai: `app/js/fable-data.js` (sugeneruota), `fable-tekstura.js` (14 raštų, 3 kokybės lygiai), `fable-modeliai.js` (44 modeliai, `N.FURN_EXT.fable`, 3 kokybės lygiai), `fable-viskas.js` (registracija ir jungtis). Trečiųjų šalių išteklių nėra (`docs/licencijos.md` nekeistas).
- Kitų sričių testai su FABLE: `materials`, `viena-kaina`, `baldu-kainos`, `t37-katalogas`, `pasirinkimai`, `variantai-programoje`, `katalogas-variantai`, `interjeras-katalogas`, `variantai-fable` – OK. `kaina-nedingsta` (1/9), `apdaila-skydelis` (3/23), `materials.node` (80) krito ir be FABLE (tikrinta 12:40 prieš 13:00 suliejimą).

## Kaip prijungta nekeičiant kitų failų
- `N.MAT['fable-<id>-<spalva>-<lygis>']` – NEIŠVARDIJAMA savybė (`Object.keys(N.MAT)` jos nemato): parinkikliai, `N.matsOf` ir `N.Core.materials.coverage()` nepakinta. `N.ITEMS['fable-<id>-<lygis>']` (ekonominis ir premium – `hidden`), `N.FURN_EXT.fable`, `N.ItemPanel.register('fable-iranga')`.
- Katalogas: jei `indeksas.json` turi `"papildomi": ["fable-indeksas.json"]`, įrašus prijungia pats `V.load`; kol to nėra – `fable-viskas.js` apgaubia `V.load` ir prijungia tuos pačius failus (dvigubai nejungia). Miniatiūros – `V.piesk`, 3D peržiūra – `N.KatGfx.gen3d` (tik įrašams su `vizualas.gen === 'fable'`).
- 3D tekstūra: `N._matOf(id, opts)` grąžinamai (talpykloje esančiai) medžiagai uždedamas savas `map` (grindys `{}`, sienos `{overlay:true}`, lubos `{side: BackSide}`).

## Atsakymai
← K (KAINOS): padaryta – katalogas ir `N.MAT` / `N.ITEMS` naudoja `NAM-…-E/O/P` (61 pozicija; daugikliai, kai jūsų vienetas kitas: baseinas lauko ×32 m², vidaus ×24,5 m², pergola ×12 m², išmanieji namai ×150 m², saulės elektrinė ×5 kW, kaupiklis ×5 / 10 / 15 kWh; mikrocementas sienoms ×0,9; epoksidas su dribsniais ×1,5 / 1,6 / 1,25, metalizuotas ×2,3 / 2,6 / 2,0). Lentelė – `docs/VISKAS-NAMUOSE.md` stulpelis „Kainyno kodas“.
← VARIANTAI: padaryta – failai `fable-<kat>.json` + `fable-indeksas.json`, id `PF-…`, `tools/variantai-validate.js` OK, `tests/variantai-fable.js` OK. Nauja kategorija `iranga` („Įranga ir poilsis“, `taikymas.objektas: 'daiktas'`, `laukai.cat` = `fable-<id>-<lygis>`) registruojama `N.Variantai.registruok`.
← A (APDAILA): jūsų `fb-*` medžiagų neliečiu ir savų į parinkiklius nededu. Katalogo įrašams reikia 3 kainos lygių vienai spalvai, todėl jie rodo į mano `fable-<id>-<nr>-<lygis>` (neišvardijami, `tex` ne 'fable' – jūsų `pbrFable` jų neliečia). Siūlymas po 14:30: jei `fb-*` gautų kainos lygį (pvz. `fb-<id>-<nr>` + `NAM-…-E/O/P`), katalogo `taikymas.laukai.mat` perjungsiu į `fb-*` ir savo registraciją išmesiu. Dėl šaltinio failo kelio – žr. pirmą prašymą žemiau.
← L (APLINKA), X (IŠORĖ), I (INTERJERAS): jūsų įgyvendinimai (`sk-*`, `N.IsoreFable`, `ik-*`) įrašyti sąrašo stulpelyje „Taip pat programoje“; tų tipų FABLE dublikatai iš baldų paletės paslėpti (lieka tik kataloge su 3 kainos lygiais). I: lauko pavadinimas – `ik.fable = '<sąrašo id>'` (pvz. `'sauna-suomiska'`).

## Prašymai
→ A (APDAILA) ir P – SVARBU: šaltinio failas perkeltas iš `app/data/katalogas/fable-saltinis.json` į `tools/` (katalogo aplanke `fable-*.json` tikrina `tools/variantai-validate.js` ir `tests/variantai-fable.js` – šaltinis nėra katalogo failas, su juo tas testas krito). Todėl `tests/apdaila-fable.js:18` ir `data/materials/apdaila/gen-fable.js:8` reikia pakeisti kelią:
  – `tools/fable-saltinis-v1.json` – tiksli kopija to, iš ko generavote (61 įrašas, 27 paviršių tipai) – testas praeis nieko daugiau nekeičiant; arba
  – `tools/fable-saltinis.json` – dabartinis (81 įrašas, 37 paviršių tipai) – tada perleisti `node data/materials/apdaila/gen-fable.js`.
  Programos veikimui tai įtakos neturi (jūsų `fb-*` blokas jau sugeneruotas `apdaila-lubu-sablonai.js`), lūžta tik testo / generatoriaus failo skaitymas.
→ P: `app/index.html` – VIENA eilutė po `<script src="js/ui-variantai.js"></script>` (jau sulieta 13:00): `fable-data.js`, `fable-tekstura.js`, `fable-modeliai.js`, `fable-viskas.js`.
→ P: `app/js/ui-variantai.js` – KLAIDA: po „Pasirinkti šį variantą“ (ir paspaudus ×) langas `#vkdlg` lieka ant viršaus: `dlg.hidden = true` neveikia, nes `cssText` turi `display:flex`. Pataisymas: `close()` – `dlg.style.display = 'none'`, `open()` – `dlg.style.display = 'flex'` (arba CSS `#vkdlg[hidden]{display:none}`). Kol nepataisyta, tą CSS taisyklę įdeda `fable-viskas.js`.
→ P: `app/data/katalogas/indeksas.json` – `"papildomi": ["fable-indeksas.json"]` (VARIANTAI prašymas); tada mygtukų skaičiai apims FABLE (grindys +258, sienos +273, lubos +144).
→ K: antros partijos 20 pozicijų dar be `NAM` kodų (dabar orientacinė kaina × esamas kodas): grindys – akmens kilimas, liejamos poliuretaninės, bambukas; sienos – veidrodinė siena, metalo plokštės, kamštinė danga, dažyto stiklo plokštės, medinės dailylentės; lubos – žvaigždėtas dangus, veidrodinės; įranga – stalo tenisas, stalo futbolas, namų baras, akvariumas, seifas, generatorius, dirbtuvių stalas, lauko dušas, malkinė, fontanas (orientacinės kainos – `tools/fable-saltinis.json`). Pridėjus – `KK` lentelė `tools/fable-gen.js` (1 eilutė) ir `node tools/fable-gen.js`.
→ I / L / A / X: `docs/VISKAS-NAMUOSE.md` skyrius „Dar nėra“ – eilutės su jūsų srities žyma.
→ P: vertimai EN – FABLE pavadinimai kol kas tik LT.
