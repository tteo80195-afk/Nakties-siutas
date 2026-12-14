# Modulis C – Išorė ir fasadai (agentas MC)

Šaltinis: `docs/ARCHITEKTURA-v2-moduliai.txt`, skyrius „Modulis C – Išorė ir fasadai“. Kodas – `app/js/core/facade.js` (`N.Core.facade`, kraunamas prieš `model.js`), UI – `app/js/facade-ui.js`. Testas – `tests/modulis-c.js` (įtrauktas į `tests/check.sh`).

## Duomenys (`p.exterior`, papildomi laukai)

| Laukas | Reikšmė |
|---|---|
| `facade`, `upper` | kaip iki šiol: pagrindinė ir viršutinių aukštų medžiaga |
| `accent` | akcentų medžiaga (šablonuose jau buvo, bet nebuvo nei 3D, nei sąmatoje) |
| `accentOn` | `auto` (frontonai, jei jų yra, kitaip įėjimo siena) · `gables` · `entrance` · `none` |
| `plinthMat` | `null` – dažytas / dekoratyvinis (FAS-06), N.MAT id (klinkeris, akmuo…), `same` – fasadas iki žemės |
| `plinthH` | matomas cokolio aukštis 45–120 cm (žemė −45 cm; aukščiau – cokolis užeina ant sienos) |
| `p.wallProps[raktas].fac` | vienos sienos akcentas (stabilus sienos raktas, core/walls.js); senasis `exterior.wallFac` – irgi akcentas |

Zonos (vaidmenys): `main`, `accent`, `gable`, `plinth`. Kiekviena išorinė siena (N.levelGeom) ir frontonas: bendrasis plotas = ilgis × aukštis (+ 0,5 m cokolio juosta pirmame aukšte; pastogėje – sienos profilis iki stogo), zonų suma = bendrasis − angos.

## Vienas šaltinis

| Kas | Kur naudojama |
|---|---|
| `zones(p)`, `takeoff(p, X)` | sąmata: `core/takeoff.js` `facade()` → `N.Core.facade.takeoff` (atsarginis kelias – senas kodas) |
| `wallMat(p, li, w)`, `faceSpan`, `plinthInfo` | 3D sienų apdaila ir cokolis (`parts3d/b-build.js`), fasadų brėžiniai (`drawings.js` per `edgeSegs`) |
| `gableMat(p, li)` | frontonai 3D (`parts3d/c-roof.js`), brėžiniuose (`drawings.js` `gab`, `roofgeo.js drawInto`) ir sąmatoje |
| `gutters(p)`, `roofLines(p)` | STD-23 lietvamzdžių eilutė (`core/takeoff.js` `roof()` pabaiga) |
| `downpipes(p)` | Modulis B: `N.Core.site.water(p)` (`downpipesFrom: 'facade'`) |
| `coverOk`, `suggestCover` | išorės skydelis (dangos mygtukai išjungti, pasiūlymas), `applyPalette`, `check(p)` |
| `applyPalette(p, key)` | `N.applyStyle` (styles.js) – 15 stilių išorės paletės per zonas |
| `massWindows(p, patch)` | išorės skydelis „Visų langų profilis“ |
| R-WIN-SILL | `core/openings.js` LAN-08 = angos plotis + 10 cm (angų žiniaraštis – ta pati funkcija) |

## Taisyklės

| ID | Lygis | Įgyvendinta |
|---|---|---|
| R-FAC-WOOD-PLINTH | warn | `check(p)`: medinė apdaila cokolio zonoje (`plinthMat: 'same'` su medžiu) |
| R-FAC-CLINKER-SHELF | auto | klinkerio apdaila arba klinkerio cokolis pirmame aukšte → `PAM-09` (m, etapas „Pamatai“); pašalinus – dingsta |
| R-FAC-MAX-MATS | warn | > 3 skirtingos zonų medžiagos |
| R-ROOF-PITCH | block | danga už ribų nepasirenkama (mygtukas `disabled`, `canCover`), paletė ribos nepažeidžia; perjungus nuolydį – pasiūlymas |
| R-GUT-DOWNPIPE | auto | kiekvienam latako ruožui ⌈ilgis ÷ 10 m⌉ lietvamzdžių; taškai Moduliui B |
| R-WIN-SILL | auto | išorinė palangė = angos plotis + 2 × 5 cm |
| R-FAC-EPS-VENT | block | jau buvo (`N.insulOf`: ventiliuojamam fasadui EPS nesiūlomas); FAS-05 dabar tik zonoms be šiltinimo kainoje |
| R-FAC-COMBO, R-ROOF-SNOW, R-WIN-HST-WALL | warn / warn / block | 2 etapas: N.Core.Rules formatu (N.RULES_DATA.facade), žr. žemiau |

Dangų nuolydžio ribos: mažiausias – `N.RoofGeo.coverMin` (T24, su šaltiniais: STD-01 16°, STD-03 8°, STD-04 10° – dokumento lentelėje 22°, 5°, 14°; palikta T24 reikšmė kaip vienas šaltinis), didžiausias – dokumento lentelė (STD-01/02/04/12/13 60°, STD-03 90°, STD-11 85°, STD-05/06 5°, STD-07 30°).

## Nauji kainų kodai (kainų pokalbiui)

| Kodas | Pavadinimas | Vnt. | Dabar (src `est`) | Kur |
|---|---|---|---|---|
| STD-23 | Lietvamzdžio išvadas (alkūnė, trapas su smėlio gaudykle, prijungimas) | vnt | 25 + 20 = 45 € | stogas, R-GUT-DOWNPIPE (STD-09 latakai ir lietvamzdžiai m lieka) |
| PAM-09 | Pamato atrama klinkerio apdailai (praplatinimas / atraminis kampuotis) | m | 14 + 10 = 24 € | pamatai, R-FAC-CLINKER-SHELF |

Dokumente minimi, bet dar nenaudojami (nėra modelio dalies) – siūlomi kodai: vėjalentės jau STD-22, kraigai STD-21; karnizo apkala m² (STD-24), sniego užtvarai m (STD-25), angokraščių apdaila m (FAS-13), akcentinės juostos m (FAS-14).

## Rezultatai

`node tests/modulis-c.js` (2026-12-14): **MODULIS C: visi kriterijai įvykdyti**.

| Kriterijus | Rezultatas |
|---|---|
| Zonų suma = bendrasis − angos (±0,01 m²) | 29/29 šablonų × 3 konfigūracijos (numatyta; akcentas ant įėjimo sienos + klinkerio cokolis 80 cm; akcentas ant frontonų + fasadas iki žemės) = 678 sienų / frontonų, didžiausias skirtumas 1,4·10⁻¹⁴ m²; nepriklausomas patikrinimas aukštui (ilgis × aukštis + 0,5 m cokolis + frontonai − angos) ir sąmatos fasado eilučių suma = zonų suma |
| Fasadai = 3D ±2 cm su zonomis | 39/39 (29 šablonai + 10 su priverstiniu akcentu ir 80 cm klinkerio cokoliu), didžiausias skirtumas 0,6 cm (akcentų, frontonų ir cokolio ribos x, y, z); `tests/pjuviai-3d.js` 29/29 (0,6 cm) |
| Masinis langų profilio keitimas ≤ 50 ms | seimos-100 10,3 ms, dviaukstis-180 11,9 ms, vila-220 16,3 ms (mediana; maks. 26 ms); suma = pilnas perskaičiavimas, Uw ir klasė = N.Norms.energy (A++ → A+ su PVC 2 stiklų) |
| Palangės, latakai, lietvamzdžiai | 29 šablonai: LAN-08 Σ 320,4 m = Σ (plotis + 10 cm); latakai 902,3 m = karnizų ilgis (STD-09); lietvamzdžių 115 = Σ ⌈ruožas ÷ 10 m⌉ (STD-23); visos eilutės su pagrindimu |
| Klinkeris → pamato atrama | jaukus-80: 0 → klinkerio cokolis: PAM-09 44 m (= perimetras, etapas „Pamatai“) → pašalinus 0 → klinkerio fasadas 1 eil. → tinkas 0 |
| Danga už nuolydžio ribų | keraminės čerpės 35° – leidžiama, 15° – mygtukas išjungtas, `canCover` atmeta, pasiūlymas „Plieninės čerpės – raudonos“ (pasirinkus – leidžiama); stilius „Klasikinis“ prie 12° dangos ribos nepažeidžia |
| Lietvamzdžiai Moduliui B | 125 taškai (lietvamzdžiai + plokščių stogų įlajos) 29 šablonuose; `N.Core.site.water(p).downpipesFrom = 'facade'` 29/29 |
| 15 stilių paletės, pokytis = tikras | 15 × 3 šablonai = 45: `N.styleDelta` ir `N.Core.facade.paletteDelta` = tikras pokytis (didžiausias skirtumas 0,000 €); akcentas ir pagrindinė medžiaga – zonose |

Kiti: `tests/s5-vienas-saltinis.js` 20 ✓ (angų žiniaraštis = sąmata), `tests/v2-takeoff.js` 6 ✓, `node tests/golden.js --check` 29/29 (etalonas 663ccc1 jau su Modulio C eilutėmis, įrašai – docs/golden-changes.md „Modulis C (MC)“), `N.Core.derive(p).facade` ≠ null.

Ekrano vaizdai: `modulis-c-danga.png` (išjungtos netinkamos dangos, pasiūlymas, klinkerio cokolis 3D), `modulis-c-isore.png` (fasado skydelis).

## Nukrypimai ir atviri klausimai

1. **Dangų minimumai** – palikti T24 (`N.RoofGeo.COVER_MIN`, su gamintojų šaltiniais): STD-01 16°, STD-03 8°, STD-04 10°; dokumento lentelėje 22°, 5°, 14°. Savininko sprendimas: kurią reikšmę laikyti teisinga. Maksimumai – iš dokumento.
2. **Akcentai šablonuose** – `exterior.accent` (8 šablonai) iki šiol buvo tik PDF tekste. Dabar `auto` vieta: frontonai, jei jų yra, kitaip įėjimo siena (pirmos lauko durys, ne garažo vartai). Sąmatos pokytis +0,5–4,3 tūkst. € (su-garazu-180 akmuo), drugelis-110 −1,6 tūkst. € (mediena pigesnė už fibrocementą). Įrašyta golden-changes.
3. **Stiliaus paletė** – `facade.accent` = stiliaus `upper` (viršutiniai aukštai, kaip anksčiau) ir dabar ir `exterior.accent` (vieno aukšto namui – frontonai / įėjimas). Stilius be `upper` akcentą pašalina.
4. **FAS-05** dabar skaičiuojamas zonoms, kurių apdaila be šiltinimo (ne FAS-01 / FAS-12); anksčiau – visam aukštui pagal aukšto medžiagą (FAS-12 gaudavo FAS-05 dukart; atskirai dažytos medinės sienos ant tinko – be šiltinimo). Šablonų pokyčiai – tik ten, kur akcentai.
5. **Klinkerio atrama** – tik pirmame aukšte (pamate). Viršutinių aukštų klinkeriui (su-kabinetu-garazu) reikėtų atraminio kampuočio ties perdanga – neįtraukta (nėra kodo).
6. **Lietvamzdžiai** – latakai = karnizai iš stogo modelio; senieji tipai be modelio (mansarda, drugelis) – apytiksliai pagal stačiakampius (drugelis – slėnio galuose). STD-09 kiekis nekeistas; STD-23 – tik išvadai (vamzdžiai jau STD-09 kainoje).
7. **U ir A++** – šiltinimo tipas ir U skaičiuojami pagal aukšto pagrindinę medžiagą (norms.js), akcentų zonos U neįtakoja.
8. **3D** – fasado apdaila karpoma iki matomos dalies (`faceSpan`): zona nebeužeina ant gretimos sienos ir į vidinius kampus. Paslėptos persidengiančios dalys pašalintos, matomas vaizdas tas pats (pjuviai-3d 29/29).
9. **Masinis langų keitimas** – kaina be pilno perskaičiavimo: dabartinės sąmatos eilutės su pakeistų langų eilutėmis (N.Core.openingLines) + priedai pagal grafiką (N.Core.extrasLines). Testas tikrina, kad suma lygi pilnam `N.estimate`.
10. Neįgyvendinta: žaliuzės ir angokraščiai (LAN-09 lieka esamas).


## 2 etapas (2026-12-14, savininko užduotis)

Testas `tests/modulis-c2.js` (įtrauktas į check.sh): **MODULIS C2: 13 ✓, 0 ✗**. `golden.js --check` 29/29 be skirtumų (numatyti kiekiai nepakito), `npm run test:core` OK, `radiniai-c.js` OK (Fasadas 1158 px).

### Taisyklės N.Core.Rules formatu (`N.RULES_DATA.facade`, scope `facade`)

Taisyklės – JSON duomenys `core/facade.js` (`N.Core.facade.RULES`); faktai `N.Core.Rules.facts.facade({p})` → `{pairs, entrances, hst}`; „Pataisyti“ – `N.Core.Rules.fixes['fac.*']`. Kitos `N.RULES_DATA` dalys (interior, materials) nekeistos. Išorės skydelyje radiniai rodomi su mygtuku „Pataisyti“.

| ID | Lygis | Faktai / tikrinimas (prielaida – tikslinama) | „Pataisyti“ |
|---|---|---|---|
| R-FAC-COMBO | warn | poros pagrindinė ↔ akcentai / frontonai / viršutiniai aukštai, ↔ cokolis, ↔ stogo danga: abi spalvos ryškios (S > 0,35) ir atspalviai skiriasi 40–150°; cokolis šviesesnis už fasadą (L > 0,72); akcentas beveik tos pačios spalvos (ΔRGB < 18) | `fac.comboFix` – derantis akcentas iš 8 neutralių, tamsus cokolis, rami danga |
| R-ROOF-SNOW | warn | lauko durys / garažo vartai pirmame aukšte, virš kurių (≤ 1,5 m nuo sienos plane, aukščiau durų) – šlaitinio stogo karnizas | `fac.snowGuards` – `exterior.snowGuards = true`; sąmatoje **STD-25** „Sniego užtvarai“ m = Σ (angos plotis + 2 × 1 m) |
| R-WIN-HST-WALL | block | HST langas (LAN-05): sąramos aukštis virš angos ≥ max(25 cm, plotis ÷ 10), atrama ≥ 25 cm abiejose pusėse | `fac.hstFit` – mažinamas aukštis / plotis (5 cm žingsniu); UI stiliaus HST nepasirenka (`winStyleOk`) |

Šablonuose: R-ROOF-SNOW – 21 šlaitinio stogo šablonas (įėjimas po karnizu), plokštiems – 0; R-FAC-COMBO ir R-WIN-HST-WALL – 0 (šablonų spalvos dera, HST nėra).

### Lapas „Fasadų zonos“ (`N.Drawings.kinds.fzones`, A-F0)

Keturi fasadai (P, R, Š, V) iš tų pačių fasadų paviršių kaip fasadų brėžiniai (`exteriorFaces`), zonos nuspalvintos medžiagų spalvomis; lentelė: medžiaga, zona, m² pagal fasadą, iš viso m², kaina €/m² ir suma. Lapas yra brėžinių sąraše (`sheetList` → PDF, DXF, ZIP). Lentelės m² = zonų suma (±0,01), suma = sąmatos apdailos eilutės (skirtumas tik 0,1 m² apvalinimas). Vaizdas: `modulis-c-zonu-lapas.png`.

### U pagal akcentų zonas

`norms.js` energija: aukšto sienų U = Σ zonos dalis × U(zonos apdailos kodas) (`N.Core.facade.uLevel`, `uShares`); akcentas su ventiliuojama apdaila gauna kitą šiltinimo rūšį (`N.insulOf`). jaukus-80 su maumedžio įėjimo siena (25,9 % sienų): C1 0,1051 → 0,1044, pašalinus – vėl 0,1051. Šablonų klasės nepakito (29/29).

### Išorės konfigūratorius

Išorės skydelyje „Išorės konfigūratorius“ (suskleidžiamas): 1) 15 stilių, 2) fasadas (tinkas / medis / klinkeris / fibrocementas), 3) stogo danga (iki 4, tik leidžiamos nuolydžiui), 4) langai (4 profiliai), 5) cokolis (4); prie kiekvieno – visos sąmatos pokytis. Skaičiuojama išskleidus, ne piešiant skydelį (`N.FacadeUI.fill`), talpykla pagal `_rev`. API: `styleOptions(p)`, `variantGroups(p)`, `variants(p)`, `applyVariant(p, key, id)`. Testas: 28 variantai 2 šablonuose – rodomas pokytis = tikras (±0,01 €); UI 31/31 pokyčių įrašyta, „Klinkeris“ rodė +1 627 €, pritaikius +1 627 €.

### Nauji kainų kodai (kainų pokalbiui, src `est`)

| Kodas | Pavadinimas | Vnt. | Dabar |
|---|---|---|---|
| STD-25 | Sniego užtvarai | m | 18 + 8 = 26 € |
