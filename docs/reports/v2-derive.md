# V2: išvesties objektas D – `N.Core.derive(p)` (agentas S3, 2026-12-14)

ARCHITEKTURA-v2 b dalis („Išvesties objektas D“, konvejeris). Failas `app/js/core/derive.js` (įkeliamas prieš model.js).

## Kas yra D
derive.js **nieko neskaičiuoja pats** – tik skaito ir sujungia esamus šaltinius. Dalys tingios (skaičiuojamos pirmą kartą paprašius) ir
atsimenamos pagal raktą `_rev | N.PRICES_REV | N.Core.Price.optsKey() | N.LANG`.

| D dalis | Šaltinis |
|---|---|
| `D.areas` | `N.Core.areas(p)` (core/areas.js): naud, bendr, axis, build, footprint, levels |
| `D.rooms[id]` | core/areas.js: strCategory, heated, netPts (`netPolygon`), netArea, area (be < 1,6 m), low, perimeterNet |
| `D.walls[raktas]` | `N.levelGeom` + core/walls.js (raktai, keys, `propsOf`, `layers`), `N.isBearingWall` |
| `D.slabs`, `D.supports`, `D.struct` | core/structure.js (`slabs` + `supports`, `p.supports`, `findings`) |
| `D.takeoff` | core/takeoff.js (`src: 'core/takeoff'`); jei jo nėra – sąmatos eilutės |
| `D.cost`, `D.price` | `N.estimate(p)`; `N.Core.Price.summary(p, {est})` (priedai, P50/P90 – tik paprašius) |
| `D.norms` | `N.Norms.check` (list), `furnItems`, `summaryCounts` (su N1 „nepatikrinta“), `checklist` + `stateCounts` (būsenos) |
| `D.energy` | `N.Norms.energy` |
| `D.site` | `N.Core.site.derive(p, {foot0, built})` – tie patys įėjimai kaip sąmatoje |
| `D.facade` | `N.Core.facade(p)`, kai MC modulis bus įkeltas (dabar null) |

`D.refresh(dalis)`, `N.Core.derive.invalidate(p)` – kai duomenys pasikeičia nedidinant `_rev` (pvz. 3D stogo langai, siteui.js).

## UI vartotojai, perjungti į D
1. Plano aukšto skydelis (`App.panelLevel`): naudingasis, statybinis, „plotas pagal sienų ašis“, patalpų plotai – `D.areas.levels`, `D.rooms`.
2. Sąmatos skydelis: `App.est()` = `D.cost` (vienas sąmatos skaičiavimas kiekvienam raktui; `A._est = null` → `D.refresh('cost')`).
3. Normų suvestinė (`N.Norms.ui.panel`): skaičiai ir baldų radiniai – `D.norms.counts`, `D.norms.furn`.

Taisyklė įrašyta CLAUDE.md („Architektūra (V2)“): naujas UI skaito D.

## Branduolys be naršyklės – `npm run test:core`
`tests/core.node.js`: vm smėlio dėžė, minimalūs document/window kamščiai; įkeliami visi `core/*.js` (index.html tvarka) ir modelio failai
be UI (model, katalogai, kainos, pastogė, sąmata, reljefas, stogas, normos, inžinerija, grafikas, šablonai; plan2d.js – dėl `N.openingFrame`).
Projektai – `tests/golden/projects/<šablono id>.json` (seimos-100, mansarda-130, su-rusiu; deterministiniai id kaip tests/golden.js,
eksportas `node tests/v2-derive.js --export`). Vardai suderinti su Tikslumo šaka: šablonų eksportai – `<šablono id>.json`,
bandomieji projektai – su „_“ priešdėliu (`_bandymas.json`).
Tikrinama: D.areas ir kiekvieno kambario netArea = auksiniai vaizdai (`tests/golden/<id>.json`), D.walls aprėpia visus core/walls.js raktus,
D.slabs, D.takeoff, D.cost / D.energy / D.norms suskaičiuojami, tingumas ir talpykla. Trukmė ~2 s (riba 10 s).
`tests/v2-derive.js` dar paleidžia `core.node.js --json` ir lygina su naršykle: sąmata ±0,05 €, plotai, kambariai, klasė, normų radiniai – sutampa.

## Testai
| Testas | Rezultatas |
|---|---|
| tests/v2-derive.js | 7/7: 29 šablonai – 346 patalpos, 1086 sienų raktų, 39 perdangos, 4654 takeoff eil., 1330 aplinkos eil. sąmatoje = šaltiniai; talpykla; UI skaito D; node = naršyklė (3 projektai); pilnas D (be P50/P90) vid. 107 ms, ilgiausias 460 ms (mansarda-130 – sąmata ir normos) |
| tests/core.node.js (`npm run test:core`) | 6/6, ~2 s |
| golden.js --check | žr. galutinę ataskaitą |

## Atvira
- Architekto tikslas „pilnas derive ≤ 150 ms“: vidurkis 107 ms, bet mansarda-130 – 460 ms (sąmata + normos + inžinerija); greitinti E4 metu (kiekiai iš takeoff, be pilno estimate).
- `D.rooms.volume` neįtrauktas (tūriui reikia lubų aukščio po šlaitu – kai bus vienas šaltinis, energy/roomHeights).
- `D.facade` – kai MC įkels `N.Core.facade`.

## E4 greitis (S3, 2026-12-14 popietė)

**Kur eina laikas** (mansarda-130, Chrome profiliuotojas, be įterpimo – `--no-turbo-inlining`): ~70 % – `D.takeoff` → `mep` →
`Eng.quantities` → `Eng.generate` (laikinas inžinerijos planas sąmatai: ortakių trasos pastogėje `atticTree`, apšvietimo „Pataisyti“
`luxRoomFix`), likusi dalis – normos (`roomChecks` / `roomHeights`), plotai (dalis < 1,6 m), `slabBays` (core/structure.js).
Sąmata dukart neskaičiuojama: `Eng.generate` – vieną kartą (laikina talpykla pagal `Eng.sig`), `levelGeom` ir `areas` – jau atsimenami pagal `_rev`.
Pasikartojantis darbas buvo smulkesniu lygiu:

| Vieta | Buvo | Dabar |
|---|---|---|
| `N.topLevel` (model.js) | kiekvienam kvietimui – `levelPolys` visiems aukštams (masyvai); kviečiama ~50 000 kartų (`N.Attic.info` → `keyOf` kiekviename `ceilAt` / `under` taške) | vienas praėjimas su `some`, be masyvų – tas pats rezultatas |
| `atticTree` (engineering.js) | bazinis kainų tinklelis (patalpos, pertvaros, tarpas iki šlaito; ~25 000 langelių × `inPoly` + `Attic.under`) – du kartus (tiekiamo ir šalinamo oro medžiai) | vieną kartą vienam generavimui, kitų trasų priedai – kopijai |
| `luxRoomFix` → `cur()` | `Eng.lux(p, d)` visoms patalpoms, tada `find` – kiekvienam pridėtam šviestuvui | `luxOne` tik tai patalpai (Eng.lux – tie patys objektai) |
| `luxRoomFix` → `pick` | kiekvienai vietai – visi tikrinimo taškai | ribojimas: kai `round(worst/20)·1e4 − 402 > best.sc`, vieta laimėti nebegali – nutraukiama (rezultatas tas pats) |
| `N.fmtN` (estimate.js) | `Number.toLocaleString` kiekvienam kvietimui (naujas formatuotojas; tūkstančiai kiekių pagrindų) | `Intl.NumberFormat` atsimenamas pagal kalbą ir skaitmenis – tas pats tekstas |

**Laikai** (pilnas D be P50/P90, kiekvienam šablonui mažiausias iš 3 šviežių kopijų; tas pats kodas, tik 3 failai grąžinti „prieš“
kopijoje, paleista pakaitomis; mašinos apkrova 20–25 / 4 branduoliai – kiti agentai):

| | 29 šablonų vidurkis | ilgiausias | mansarda-130 |
|---|---|---|---|
| Prieš | 143–182 ms | 354–520 ms | 281–362 ms |
| Po | 78–117 ms | 148–313 ms | 148–234 ms |

v2-derive.js laiko patikra (vid. ≤ 150 ms, ilgiausias ≤ 300 ms, apkrovos daugiklis 1–3 iš kalibravimo ciklo): vid. 78 ms, ilgiausias 148 ms (pusantro-160), daugiklis 1,34.

**Kiekiai nepasikeitė:** `golden.js --check` 29/29 be skirtumų (ir „prieš“ kopijai – 29/29); papildomai visų 29 šablonų
`Eng.generate` rezultatas, `Eng.lux`, `N.topLevel` ir visos sąmatos eilutės su pagrindimo tekstais (md5, deterministinis `Math.random`) – identiški prieš ir po.

**Toliau (ne mano failai):** `slabBays` (core/structure.js, S1) – ~10 % mansardoje; `nf` / `B()` pagrindimo tekstų kūrimas core/takeoff.js (S5) –
juos galima kurti tingiai; `N.Attic.info` → `keyOf` (attic.js) kiekviename taške kuria eilutę – pakaktų kartą vienam `Eng.generate` / `roomHeights` iškvietimui.

## Papildymai
- `D.roofs` = `N.Core.roofs.list(p)` (core/roofs.js, E3); v2-derive.js ir core.node.js tikrina: kiekis = sąrašo ilgis, kiekvienas stogas su id, kind, level (29 šablonuose 35 stogai).
- core/areas.js: stogo terasos plotas atvirai žemesnio aukšto daliai – `N.RoofGeo.exposed(p, i)[0].area` (tas pats kaip 3D, takeoff STO-06, normų terasos patikra); be RoofGeo – senas `coverRects` kelias. golden 29/29.
- engineering.js `roofPass` (stovas / natūralios ventiliacijos kanalas per stogą): mansarda-130 nuotekų stovas (702, 362) kirto tikrąją
  gegnę (T64 RoofGeo.structure, gegnė x = 706). Poslinkis į gegnių tarpą neveikė, nes mansardos stogo modelis neturi plokštumų
  (`roofTopAt` = −∞ visur) – kandidatas visada atmestas. Dabar: jei plokštumų nėra ir pradinėje vietoje, kandidatas tikrinamas viršutinio
  aukšto kontūru; naujoji vieta ≥ 5 cm nuo gegnės krašto (buvo 1,5 cm), visiems stogų tipams. Stovas → (692, 362), 14 cm nuo gegnės ašies.
  virtuve-inzinerija 38/38 (0 kolizijų), mep-3d mansarda-130 0 kolizijų (generatoriaus variantai 60/60), elektra-samata 29/29, golden 29/29.
