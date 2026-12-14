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
