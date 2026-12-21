# KOKYBĖ – automatinių elgsenos testų ataskaita

Bazė: **naktis-cedreo 2276bd5** (2026-12-21) · Chromium (Playwright), programinis GPU SwiftShader · kriterijai – `docs/BAIGTA.md`, kadrai – `docs/reports/kadrai/`.
Testai nieko netaiso: kiekviena eilutė nurodo sritį (`docs/KOMANDA.md` 2 sk.), kuri taiso. „Laukia“ – tos eilės paleidimas ant 2276bd5 dar vyksta; skliaustuose – paskutinis matavimas ant ankstesnės bazės.

## Kaip paleisti

| Komanda | Trukmė | Kas |
|---|---|---|
| `node tests/kokybe/run.js` | ~3 min | visi testai greitai (3 lygiagrečiai, našumas atskirai) |
| `npm run test:kokybe` | ~12 min | `tools/test-sritis.js kokybe`: visi `tests/kokybe-*.js` iš eilės, vidutinė imtis |
| `KOKYBE_VISI=1 node tests/kokybe-<vardas>.js` | 5–30 min | pilna imtis (visi 323 šablonai; fuzz – `node tests/kokybe-fuzz.js 33 500`) |
| `node tests/kokybe/kadrai.js po` | 1 min | 6 kadrai „prieš / po“ (fiksuotos kameros, 1600 × 900) |

## Rezultatai (2276bd5)

| Testas | Rezultatas | Sritis | Failas |
|---|---|---|---|
| **Šablonai (visi 323)** – konsolės klaidos | **0** | – | – |
| Šablonai – konsolės įspėjimai | **188** `QuotaExceededError` (žr. žemiau) + three.js „Scripts build/three.min.js are deprecated“ kiekvieną įkėlimą | **P** | `app/js/photo.js:219`; `app/vendor/three.min.js` |
| Šablonai – normų klaidos / įspėjimai (K3, B1) | **10 / 323** (buvo 322 / 323 ant ab04): `area` ×11, `width` ×9, `str-span` ×1 | **P** | šablonų duomenys, `app/js/p-sablonai.js` |
| Šablonai – kambariai ir daiktai sklype | **0 / 323** | – | – |
| Šablonai – baldai per sienas | **1 / 323** (`g-1-0-6-1`: `bed90`) | **I** | `app/js/autofurnish.js` |
| **Šablonai – baldai per stogą (B2)** | **58 / 323** šablonų: kvadratiniai dušai mansardose +6…+27 cm, veidrodžiai +18…+20 cm | **I** | `app/js/autofurnish.js` (aukštis prieš stogą toje vietoje) |
| Šablonai – kambarys be stogo / perdangos virš jo | **0 / 323** | – | – |
| **Z-fighting** | **108 / 108** tikrintų šablonų (1,19 mln. trikampių): angų rėmų horizontalios plokštumos (y = 0,30 / 0,85 / 1,40 m) sutampa su sienos angos šlaitais, iki 0,3 m² vienai angai | **P** (A – jei palangė) | `parts3d/b-build.js` ~554 (`openings/opening`); `parts3d/apdaila-3d.js` 155 |
| **Kolonos per baldus** (tarpatramio pataisos) | **32 / 193** kolonų kerta baldus (valgomojo stalai `dining6`, automobiliai garaže, fotelis); **12 / 193** durų angose; 118 stovi laisvai kambario viduryje (kadre „po“ – du tamsūs stulpai prie valgomojo stalo) | **P** | `app/js/tarpatramis.js` (kolonos vieta – vengti baldų ir angų) |
| **Fuzz – durni dizainai (500 atvejų, sėkla 33)** | lūžimų **0**, NaN **0**; priimta **241 / 500 (48 %)**, be paaiškinimo **152 / 500 (30 %)**, įkainota **241 / 500** | **P** (priėmimas, pranešimai), **K** (kaina) | `app/js/core/apsaugos.js`, `ui-slaptas.js`, `nuovaza.js`; kaina – `core/price-summary.js` / juostelė |
| Fuzz pagal atvejį (blogi / visi) | kambarys ant kambario 48/48, 45 m holas 21/21, rūsys be laiptų 32/32, laiptai į niekur 27/27, slaptas rūsys 37/37, nuovaža be vartų 40/40, sofa per sieną 20/20, susikertantis (atmestas tyliai) 40/40, lubos 40 cm / 15 m (atmesta tyliai) 23/23, 42/42, 5 m durys 16/31; **žali**: 220 m² 0/32, kambarys ore 0/37, langas ant lango 0/42, už sklypo 0/28 | P, K | ten pat |
| Kliūtys – kiaurai baldų (V4) | **0 / 2931** bandymų (54 šablonai) – ištaisyta | – | – |
| Kliūtys – į laiptų angą iš šono | **68 / 85 (80 %)**, įkrentama 1,4–2,9 m | **P** | `parts3d/e-view.js` (turėklai – ne kliūtis) |
| Kliūtys – pro tvorą | **486 / 486 (100 %)** | **P** (L – tvoros duomenys) | `parts3d/e-view.js` `walkData` |
| Vaikščiojimas – kiaurai sienas šalia durų (V1) | **25 / 2908 (0,9 %)**, 20 / 108 šablonų (ab04: visuose šablonuose) | P | `parts3d/e-view.js` |
| Vaikščiojimas – trečiu asmeniu veikėjas nematomas (V2) | **1374 / 12144 kadrų (11,3 %)**, 108 / 108 šablonų – prieškambariai, koridoriai, WC, sandėliukai | P | `parts3d/e-view.js` `_thirdFree` |
| Vaikščiojimas – „spustelėk ir eik“ (V3) | **295 / 798 (37 %)**, 67 / 108 šablonų – stringa prie baldų (maršrutas neaplenkia V4 kliūčių), pvz. `dviaukstis-180` virtuvė → kabinetas liko 5,2 m |
| Vaikščiojimas – pro duris praeinama | **280 / 2897 (9,7 %)** nepraeita, 67 / 108 šablonų – 80 cm durys, sustojama ~60 cm prieš (baldas prie durų arba durys prie sienos galo) | P | `parts3d/e-view.js` `_route` |
| Laiptai – U formos (miesto-3) | **įstringama aikštelėje 1,81 m – neužlipama** (daee8c9: užlipama, nenulipama); tiesūs, L, sraigtiniai, į rūsį – OK | **P** | `parts3d/e-view.js` `_floorAt` / `stairProgress` |
| Ribos – laukas „Plotis“ 45 / 60 m, „Ilgis“ 200 m, X −50 m (K1) | **už sklypo** 4 šablonuose; tempimas pele – **0** (ištaisyta); atmestas laukas – su paaiškinimu | **P** | `core/apsaugos.js` / skydelio laukai |
| Ribos – atstumai iki ribų (K2) | **ištaisyta** (neigiamas tik išstumtos pusės) | – | – |
| Greitas namas (P1) | **30 / 30** derinių su normų įspėjimais (`width` ×53, `str-span` ×39, `area` ×27, `str-bigopen` ×21, `energy` ×19); visi sklype, be lūžimų | **P** | `app/js/p-sablonai.js` vedlys |
| Kritika 31 – N1, 0 m², aukšto trynimas, trikampis | N1 **0 / 50** blogai (kritikas – 12 %, platesnė imtis); 0 m² ištrinamas **be pranešimo**; kambarys tiksliai ant kito **priimtas ir įkainotas** (186 348 → 177 216 €); ištrynus 1 a. kambarius **9 / 9** 2 a. kybo, įkainota 241 668 €; **trikampis namas – stogo nėra nė vienu iš 9 tipų** (ankstesnis: daee8c9: 0 m² ištrinamas be pranešimo; kambarys tiksliai ant kito priimtas ir įkainotas; ištrynus 1 a. kambarius 9/9 2 a. kybo, įkainota 241 668 €; **trikampis namas – stogo nėra nė vienu iš 9 tipų**) | P, K, **X** | `apsaugos.js`; `roofgeo.js` (0 plokštumų trikampiui) |
| Telefonas 390 px / planšetė 1024 px | **OK 7 / 7** | – | – |
| **Pasiekiamumas nuo įėjimo** (visi 323) | **838 / 4683 kambarių (17,9 %)** nepasiekiami, 236 / 323 šablonų; tik dėl baldų **200** (pvz. `l-150` vonia, `klasika-mansarda` 2 a. miegamasis, drabužinė, svečių; `dviaukstis-180` 2 a. vonia), ir be baldų **638** (pvz. `miesto-3` visi 2–3 a. – U laiptai; `atriumas-170` virtuvė su svetaine; `inf-ma-0r-2m-01` – 120 cm anga į virtuvę). Pagal tipą: vonios 229, miegamieji 156, drabužinės 95, sandėliukai 95, vaikų 86, koridoriai 58 | **I** (200), **P** (638) | `autofurnish.js` (palikti praėjimą ≥ 60 cm nuo durų); `parts3d/e-view.js` (`walkData` angos, U laiptai) |
| Slaptas kambarys (N2, visi 323) | atidarius įeinama **273 / 320 (85 %)**; uždarius pasiekiama kitu keliu **250 / 320** – `N.Slaptas.apply` slaptomis paverčia tik vienas duris, kitos lieka įprastos | **P** | `app/js/ui-slaptas.js` |
| Auksiniai vaizdai | **16 / 19**; krenta tik 3 **žinomai blogi** (veikėjas valgomojo stale / kėdėse) – krenta, kol neištaisyta | P | `setCamType(tipas, taškas)` – atsiradimo vieta |
| Našumas (4 šablonai × 2 kokybės × 2 CPU; tuo metu vyko kitas testas) | draw calls 520–609, trikampiai 131–186 k, JS 242 MB – OK; CPU dalis (render p95) vidutiniame 7–18 ms (riba 8), silpname ×4 **19–39 ms** (riba 16); **nutekėjimas: 1356 → 1444 → 1757 geometrijų**, tekstūrų 132 → 136 per 3 tų pačių šablonų ratus | **P** | 3D branduolys: `dispose` keičiant projektą; CPU – mažiau draw calls (sujungti statinius tinklelius) |
| FPS ≥ 60 / ≥ 30 | **nepatikrinta** – tik programinis GPU (2–7 FPS); reikia paleisti kompiuteryje su GPU | – | `tests/kokybe-nasumas.js` |
| katgfx 100 k prekių paieška | 405 ms > 300 ms (koordinatoriaus duomenys) | **P** (KOMANDA: `katgfx/core.js` nepaskirtas) | `app/js/katgfx/core.js` |

### QuotaExceededError – kas tai

`app/js/photo.js:219`: 3D miniatiūra (JPEG dataURL) rašoma į `localStorage` raktu `nk-th3d-<šablonas>`. Pati talpykla ribojama ~1 MB, bet ta pati `localStorage` dalijasi su projekto automatiniu išsaugojimu (`app/js/storage.js` `set()` – klaidą praryja ir grąžina `false`). Atidarius ~150+ šablonų per vieną sesiją kvota baigiasi: miniatiūra nerašoma (įspėjimas), o **automatinis išsaugojimas gali tyliai nepavykti** (`set` → `false`, vartotojas neperspėjamas). Sritis **P** (`photo.js`, `storage.js` – KOMANDA: nepaskirti → P). Siūlymas: miniatiūras – į IndexedDB arba `sessionStorage`, o nepavykus išsaugoti projektą – aiškus pranešimas.

## Grafika „prieš / po“ (`docs/reports/kadrai/`)

ab04 (c5546d4) → 2276bd5, tie patys 6 kampai, 1600 × 900: atsirado kaimynų namai ir takas iki durų; figūra su rankomis ir kojomis; vonioje trečiu asmeniu figūra matoma (ab04 – tik siena); statybų kadre – etapas su technika. Lieka: žolė vienspalvė su kuokštais; vidaus šešėliai silpni; svetainėje – tamsūs kolonų stulpai prie stalo.

## Ko testai dar netikrina

Tikro FPS su GPU; kitų naršyklių; laiptų matomumo iš viršaus (tik kadru); ėjimo / lipimo animacijos (tik kadru). Ruošiami: kambarių pasiekiamumas nuo įėjimo su baldais, įėjimas pro atidarytas slaptas duris (N2).
