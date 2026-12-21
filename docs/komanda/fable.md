# FABLE – „Viskas namuose“ (šaka `darbas/fable`, sulieja P)

Bendras sąrašas: `docs/VISKAS-NAMUOSE.md` (generuoja `node tools/fable-gen.js` iš `tools/fable-saltinis.json`).
Testai: `node tests/fable-viskas.js` (su naršykle, ~1,5 min.; `--be-narsykles` – 2 s), `node tools/variantai-validate.js app/data/katalogas/fable-{grindys,sienos,lubos,iranga}.json`.

## Būsena
- 13:20 UTC (sulieta su `naktis-cedreo` 6ccada3): sąraše 123 eilutės – „yra“ 100 (81 FABLE + 19 kitų sričių katalogų), „nėra“ 23 (su siūlomu savininku). `tests/fable-viskas.js` – 1259 patikros OK (3 lygiagretūs paleidimai – stabilu); `p-variantai-programoje` 14/14 OK; `variantai-validate` 4 katalogo failams – OK (1467 įrašai).
- 37 paviršių tipai (14 grindų, 15 sienų, 8 lubų) × 6–7 spalvos × 3 kainos lygiai = 675 medžiagos; 44 įrangos tipai × 6 spalvos × 3 lygiai = 792 variantai.
- Katalogas – pagal `docs/KATALOGAS-FORMATAS.md`: `app/data/katalogas/fable-{grindys,sienos,lubos,iranga}.json` + `fable-indeksas.json`, id `PF-…`, `saltinis.tipas: 'fable'`, visi su `taikymas`.
- Kainos: 61 pirmos pozicijos – KAINOS kodai `NAM-…-E/O/P` (sąmatos eilutė = katalogo kaina = K kaina × 1,1 rinkos); 20 antros partijos pozicijų – kol kas esamas kainyno kodas × daugiklis (orientacinė kaina).
- Paviršiai pasirenkami per esamą „Rinktis iš katalogo“ (Grindys / Sienos / Lubos): keičiasi `r.floor / r.wall / r.ceil`, 3D (procedūrinė tekstūra) ir kaina.
- Įranga: pažymėjus patalpą – „Įranga ir poilsis → Pridėti iš katalogo“; pažymėjus FABLE daiktą – „Rinktis iš katalogo“ (tipas, kainos lygis, spalva) – tas pats `N.VariantaiUI.dialog`. Baldų paletėje rodomi tik 13 tipų, kurių neturi kitos sritys (liftas, kaupiklis, rekuperatorius, baras, akvariumas, seifas, generatorius, dirbtuvių stalas, stalo tenisas, stalo futbolas, lauko dušas, malkinė, fontanas).
- Failai: `app/js/fable-data.js` (sugeneruota), `fable-tekstura.js` (14 raštų, 3 kokybės lygiai), `fable-modeliai.js` (44 modeliai, `N.FURN_EXT.fable`, 3 kokybės lygiai), `fable-viskas.js` (registracija ir jungtis). Trečiųjų šalių išteklių nėra (`docs/licencijos.md` nekeistas).
- Kitų sričių testai su FABLE: `materials`, `viena-kaina`, `baldu-kainos`, `t37-katalogas`, `pasirinkimai`, `variantai-programoje`, `katalogas-variantai`, `interjeras-katalogas`, `isore-fable`, `interjeras-variantai`, `aplinka-viskas-sklypas`, `apdaila-fable` – OK (13:10, po suliejimo su `naktis-cedreo` 80214b7). `materials` krenta dėl 6 APLINKOS `out-deck-fb*` (ne FABLE); `variantai-fable` – dėl `fable-saltinis.json` (žr. prašymą). `kaina-nedingsta` (1/9), `apdaila-skydelis` (3/23), `materials.node` (80) krito ir be FABLE (tikrinta 12:40 prieš 13:00 suliejimą).

## Kaip prijungta nekeičiant kitų failų
- `N.MAT['fable-<id>-<spalva>-<lygis>']` – NEIŠVARDIJAMA savybė (`Object.keys(N.MAT)` jos nemato): parinkikliai, `N.matsOf` ir `N.Core.materials.coverage()` nepakinta. `N.ITEMS['fable-<id>-<lygis>']` (ekonominis ir premium – `hidden`), `N.FURN_EXT.fable`, `N.ItemPanel.register('fable-iranga')`.
- Katalogas: jei `indeksas.json` turi `"papildomi": ["fable-indeksas.json"]`, įrašus prijungia pats `V.load`; kol to nėra – `fable-viskas.js` apgaubia `V.load` ir prijungia tuos pačius failus (dvigubai nejungia). Miniatiūros – `V.piesk`, 3D peržiūra – `N.KatGfx.gen3d` (tik įrašams su `vizualas.gen === 'fable'`).
- 3D tekstūra: `N._matOf(id, opts)` grąžinamai (talpykloje esančiai) medžiagai uždedamas savas `map` (grindys `{}`, sienos `{overlay:true}`, lubos `{side: BackSide}`).

## Atsakymai
← K (KAINOS): padaryta – katalogas ir `N.MAT` / `N.ITEMS` naudoja `NAM-…-E/O/P` (61 pozicija; daugikliai, kai jūsų vienetas kitas: baseinas lauko ×32 m², vidaus ×24,5 m², pergola ×12 m², išmanieji namai ×150 m², saulės elektrinė ×5 kW, kaupiklis ×5 / 10 / 15 kWh; mikrocementas sienoms ×0,9; epoksidas su dribsniais ×1,5 / 1,6 / 1,25, metalizuotas ×2,3 / 2,6 / 2,0). Lentelė – `docs/VISKAS-NAMUOSE.md` stulpelis „Kainyno kodas“.
← VARIANTAI: padaryta – failai `fable-<kat>.json` + `fable-indeksas.json`, id `PF-…`, `tools/variantai-validate.js` 4 katalogo failams OK (dėl `fable-saltinis.json` – žr. pirmą prašymą). Nauja kategorija `iranga` („Įranga ir poilsis“, `taikymas.objektas: 'daiktas'`, `laukai.cat` = `fable-<id>-<lygis>`) registruojama `N.Variantai.registruok`.
← A (APDAILA): jūsų `fb-*` medžiagų neliečiu ir savų į parinkiklius nededu. Katalogo įrašams reikia 3 kainos lygių vienai spalvai, todėl jie rodo į mano `fable-<id>-<nr>-<lygis>` (neišvardijami, `tex` ne 'fable' – jūsų `pbrFable` jų neliečia). Siūlymas po 14:30: jei `fb-*` gautų kainos lygį (pvz. `fb-<id>-<nr>` + `NAM-…-E/O/P`), katalogo `taikymas.laukai.mat` perjungsiu į `fb-*` ir savo registraciją išmesiu. Šaltinio v1 (`app/data/katalogas/fable-saltinis.json`) palikau vietoje jūsų testui; dabartinis šaltinis – `tools/fable-saltinis.json` (+10 paviršių tipų).
← P: ačiū – `#vkdlg` uždarymas pataisytas (`ui-variantai.js`, 6ccada3); laikiną CSS iš `fable-viskas.js` išėmiau.
← L (APLINKA), X (IŠORĖ), I (INTERJERAS): jūsų įgyvendinimai (`sk-*`, `N.IsoreFable`, `ik-*`) įrašyti sąrašo stulpelyje „Taip pat programoje“; tų tipų FABLE dublikatai iš baldų paletės paslėpti (lieka tik kataloge su 3 kainos lygiais). I: lauko pavadinimas – `ik.fable = '<sąrašo id>'` (pvz. `'sauna-suomiska'`).

## Prašymai
→ VARIANTAI arba A (APDAILA) – vienas iš dviejų, kad `tests/variantai-fable.js` būtų žalias: `app/data/katalogas/fable-saltinis.json` yra NE katalogo failas, o pirmoji sąrašo šaltinio versija (61 įrašas, 27 paviršių tipai), kurią skaito `tests/apdaila-fable.js:18` ir `data/materials/apdaila/gen-fable.js:8` – todėl jo neištryniau (APDAILA testas kristų). `tools/variantai-validate.js` jį laiko katalogo failu ir rodo schemos klaidas.
  (a) VARIANTAI: validatoriaus ir `tests/variantai-fable.js` failų filtre praleisti ir `fable-saltinis.json` (kaip `fable-indeksas.json`); ARBA
  (b) A: `tests/apdaila-fable.js:18` ir `gen-fable.js:8` kelią pakeisti į `tools/fable-saltinis.json` (dabartinis šaltinis: 81 įrašas, 37 paviršių tipai – perleisti `gen-fable.js`) – tada failą iš katalogo aplanko ištrinsiu.
  Mano 4 katalogo failai validatorių praeina: `node tools/variantai-validate.js app/data/katalogas/fable-{grindys,sienos,lubos,iranga}.json` → „Patikra OK: 4 failų, 1467 įrašų“.
→ P: `app/index.html` – VIENA eilutė po `<script src="js/ui-variantai.js"></script>` (jau sulieta 13:00): `fable-data.js`, `fable-tekstura.js`, `fable-modeliai.js`, `fable-viskas.js`.
→ P: `app/data/katalogas/indeksas.json` – `"papildomi": ["fable-indeksas.json"]` (VARIANTAI prašymas); tada mygtukų skaičiai apims FABLE (grindys +258, sienos +273, lubos +144).
→ K: antros partijos 20 pozicijų dar be `NAM` kodų (dabar orientacinė kaina × esamas kodas): grindys – akmens kilimas, liejamos poliuretaninės, bambukas; sienos – veidrodinė siena, metalo plokštės, kamštinė danga, dažyto stiklo plokštės, medinės dailylentės; lubos – žvaigždėtas dangus, veidrodinės; įranga – stalo tenisas, stalo futbolas, namų baras, akvariumas, seifas, generatorius, dirbtuvių stalas, lauko dušas, malkinė, fontanas (orientacinės kainos – `tools/fable-saltinis.json`). Pridėjus – `KK` lentelė `tools/fable-gen.js` (1 eilutė) ir `node tools/fable-gen.js`.
→ I / L / A / X: `docs/VISKAS-NAMUOSE.md` skyrius „Dar nėra“ – eilutės su jūsų srities žyma.
→ P: vertimai EN – FABLE pavadinimai kol kas tik LT.
