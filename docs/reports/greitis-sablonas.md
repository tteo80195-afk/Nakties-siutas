# Pirmo šablono atidarymo greitis (agentas F)

**Problema.** Atidarius pirmą šabloną, pagrindinis naršyklės srautas būdavo užblokuotas kelias sekundes: planas
nesileido spaudžiamas, puslapis „užšaldavo“. Matuota programiniame GPU (Chromium + SwiftShader, kaip testuose).

**Rezultatas** (`node tests/greitis-sablonas.js`, „Šeimos namas“, 1440×900, ta pati mašina, pakaitomis po 2 kartus,
imamas geresnis; mašiną tuo metu dalijosi kitų agentų testai – apkrova ~22 su 4 branduoliais, t. y. laikai ~5× ilgesni nei laisvoje mašinoje):

| | Prieš | Po |
|---|---|---|
| Ilgiausia užduotis (`longtask`) | **9 483 ms** (kitame bandyme 7 374 ms) | **1 250 ms** (kitame 1 400 ms) |
| Užduotys > 1 s | 4 | 4 (po ~1,0–1,25 s, visos – programinio GPU kadrai / šešėliuoklių paruošimas) |
| 2D planas matomas po | 17 674 ms | **2 850 ms** |
| Paspaudimas plane atsako per | 1 581 ms (po visko) | **317 ms** |
| Ilgiausias srauto atsako laikas (zondas kas 250 ms) | 1 944 ms | 1 054 ms |
| 3D visiškai paruoštas (visos tekstūros) | 25,3 s | 31,4 s |
| Galutinis 3D vaizdas | – | toks pats (ekrano kopijos `greitis-sablonas-pries.png` ir `-po.png`), visos 166 tekstūros pilnos |

Mažiau apkrautoje mašinoje (apkrova ~11–12) „po“ režimu ilgiausia užduotis buvo 0,87–0,98 s, „prieš“ – 3,9 s ir 6,2 s.
Testas absoliučią 1 s ribą tikrina tik tada, kai apkrova ≤ 2 × branduolių; kitaip – santykinai („po“ ≤ pusė „prieš“).

## Profilis prieš pakeitimus (CDP Profiler, `longtask`)

Dvi ilgos užduotys: 3,85 s ir 6,19 s.

1. **Procedūrinės PBR tekstūros** (`a-pbr.js`: `pbrField`, `pbrSet`, `pn`, `ph2`, `pf`, `woodGrain`) – ~2,4 s, sinchroniškai kuriant sceną (`buildScene` → `matOf` → `getTexture`).
2. **Šešėliuoklių kompiliavimas** pirmo kadro metu (`getProgramInfoLog` per `getUniforms`) – ~1,9 s.
3. **Pirmas kadras programiniame GPU**: SwiftShader tikrąjį šešėliuoklių („pipeline“) paruošimą atlieka per pirmą piešimą – pagrindinis srautas laukia GPU (profilyje „(program)“), 3–4 s.
4. **Pradžios ekrano miniatiūra** (`photo.js` `storeThumb`, po 1,4 s): `v3.snapshot()` – visas kadras + `toDataURL`, tuo metu, kai 3D dar neparuoštas.
5. Mažiau: tekstūrų įkėlimas (`texSubImage2D`) ~0,4 s, baldų patikra `furnCheckFix` ~0,5 s, sienos / grindys / reljefas po ~0,5 s.

`KHR_parallel_shader_compile` SwiftShader neturi, todėl `renderer.compileAsync` (r158 jį turi) čia nepadeda; jis naudojamas, kai plėtinys yra (tikri GPU).

## Pakeitimai

`parts3d/a-pbr.js` (didžioji dalis), keturios eilutės `parts3d/e-view.js`, viena `parts3d/d-furn.js`, trys eilutės `app/js/photo.js`;
`app/js/view3d.js` perrinktas `cat parts3d/*.js`.

1. **2D pirma, 3D vėliau.** Pirmo projekto 3D scena kuriama kitame žingsnyje (`setTimeout 0`), todėl planas ir skydelis nupiešiami iškart (`e-view.js` `setProject`).
2. **Tekstūros fone.** `pbrSet` / `pbrField` iškart grąžina tuos pačius `Texture` objektus su 4×4 vienspalviu pakaitalu; tikras vaizdas skaičiuojamas ~12 ms gabalais (`setTimeout`), baigus – pakeičiamas (`dispose` + `needsUpdate`), įkeliamas į GPU atskirame žingsnyje ir tik tada vaizdas perpiešiamas. 2D drobės – `willReadFrequently` (programinės), kad įkėlimas nelauktų GPU.
3. **Šešėliuoklės dalimis.** Po scenos sukūrimo kiekvienos naujos medžiagos programa kompiliuojama atskirame ~30 ms žingsnyje (`renderer.compile(objektas, kamera, scena)` + `getUniforms()`); kol ruošiama, pagrindinis ciklas nepiešia (lieka ankstesnis kadras), rodoma „Ruošiamas 3D vaizdas… N %“.
4. **GPU „apšilimas“.** Kiekvienas objektas nupiešiamas į 1 taško (scissor) sritį su savo šešėlių pasu ir palaukiama GPU (nuskaitomas 1 taškas iš mažo atskiro buferio), paprastesnės medžiagos pirma, prieš tai – paprasčiausia ir paprasta standartinė medžiaga. Taip programinio GPU darbas pasiskirsto po šimtus ms trunkančius žingsnius vietoje vieno kelių sekundžių kadro. (Bandyta `fenceSync` – neveikia: ANGLE/SwiftShader darbo neįvykdo, kol kadras nepateikiamas.)
5. **Eksportas visada su pilnomis tekstūromis.** Visi ne pagrindinio ciklo `render()` (nuotrauka, PDF, vaizdo įrašas, spindulių sekimas, miniatiūros) prieš piešdami užbaigia foninius darbus (`pbrHookRenderer` → `pbrFlush`). Testas: `snapshot()` dar ruošiantis – 0 pakaitalų iš 241 tekstūros.
6. **Miniatiūra laukia.** `photo.js` `storeThumb` atidedama, kol `N.v3Preparing(v)` (foninės tekstūros ar šešėliuoklės) – iki 28 s.
7. Diagnostika: `N.v3PrepLog` (ilgesni nei 50 ms žingsniai), `v.compileMs`. Senas kelias įjungiamas `N.View3D.pbrSync`, `N.View3D.syncCompile`, `N.View3D.syncFirstBuild` (naudoja testas „prieš“), `N.View3D.noWarm`.

## Kas liko

- Vienas programinio GPU „pipeline“ paruošimas (pirma standartinė medžiaga su žemėlapiais) – nedalomas, ~0,3–0,6 s laisvoje mašinoje, ~1,3 s labai apkrautoje.
- Kiekvienas pilnas kadras SwiftShader su minkštais šešėliais (2048²) ir MSAA trunka ~0,3–1 s (pagal apkrovą) – tai programinio atvaizdavimo kaina, ne pradžios.
- 3D visiškai paruoštas šiek tiek vėliau (fone), bet planas naudojamas iškart.
- Tikruose GPU: `compileAsync` su `KHR_parallel_shader_compile`, apšilimas nereikalingas.

Testas: `tests/greitis-sablonas.js` (serveris `listen(0)`), rezultatai `docs/reports/greitis-sablonas.json`.
