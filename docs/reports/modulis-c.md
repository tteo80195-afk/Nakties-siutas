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
| R-FAC-COMBO, R-ROOF-SNOW, R-WIN-HST-WALL | – | neįgyvendinta (nėra paletės derinių duomenų, sniego užtvarų ir sąramų modelio) |

Dangų nuolydžio ribos: mažiausias – `N.RoofGeo.coverMin` (T24, su šaltiniais: STD-01 16°, STD-03 8°, STD-04 10° – dokumento lentelėje 22°, 5°, 14°; palikta T24 reikšmė kaip vienas šaltinis), didžiausias – dokumento lentelė (STD-01/02/04/12/13 60°, STD-03 90°, STD-11 85°, STD-05/06 5°, STD-07 30°).

## Nauji kainų kodai (kainų pokalbiui)

| Kodas | Pavadinimas | Vnt. | Dabar (src `est`) | Kur |
|---|---|---|---|---|
| STD-23 | Lietvamzdžio išvadas (alkūnė, trapas su smėlio gaudykle, prijungimas) | vnt | 25 + 20 = 45 € | stogas, R-GUT-DOWNPIPE (STD-09 latakai ir lietvamzdžiai m lieka) |
| PAM-09 | Pamato atrama klinkerio apdailai (praplatinimas / atraminis kampuotis) | m | 14 + 10 = 24 € | pamatai, R-FAC-CLINKER-SHELF |

Dokumente minimi, bet dar nenaudojami (nėra modelio dalies) – siūlomi kodai: vėjalentės jau STD-22, kraigai STD-21; karnizo apkala m² (STD-24), sniego užtvarai m (STD-25), angokraščių apdaila m (FAS-13), akcentinės juostos m (FAS-14).

## Rezultatai

REZULTATAI

## Nukrypimai ir atviri klausimai

NUKRYPIMAI
