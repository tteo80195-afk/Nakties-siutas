# e1228 VIDUS – būsena (2026-12-28, atnaujinta 09:42 UTC)
**Padaryta** (prieš → po)
- Kolonos `d6854c06`+vėlesnis: ant baldų 14/136 → 0, durų angose 14/136 → 1; kolona virš kolonos 4 išsiskyrę → 0. `interjeras-kolonos` 6/6, golden 29/29.
- Daiktai sienose `e6873271`: 35/311 → 0. Spintelės ant langų `9c5a4f7d`: 26 → 0. Rozetės angose `f371e9b4`: 219 → 0.
- Kambariai `d3b83a93`: `kritika-kopija-apstatyta` 22/45 → 44/45. Daugiau pastabų ankštose patalpose: durys 13→15, praėjimas 17→23.
- 2D mygtukai ir 1280 px `4b6ccc3f`: dengimas 9/9 → 0/9; `ekranas-langelis` 19/25 → 25/25.
- „tikrinti“ `ecf73515`: `apdaila-tikrinti` 3/6 → 6/6. Plytelės `711ae7af`,`3fed70f5`: ne plytelės 29/320 → 0; F1 patalpų be apdailos nėra.
- `test:core` 7/7.
**Liko:** `g-2-2-4-2` kolona duryse (netelpa be plano keitimo) · 31 namo vonia 1,6 m² be dušo · „tikrinti“: Išorėje 1–2 žymos (klojimo kryptis, aukščio riba) · 180 cm – laukia `app.js`.
**Sprendimai:** šaka sulieta su `naktis-cedreo`, ne perbazuota (rebase reikalautų force push). Vaizdinė pastaba: `inf-ma-0r-3m-08` perkelta aukšta spinta stovi viena.
**Nepatikrinta:** `npm test` visas; Aruodo %; `test:apdaila`/`test:interjeras` visi (limitas); sienų ir rozečių kadrai; sąmata tarp įkėlimų kartais skiriasi (pvz. ELE-04) – ar ir be mano pakeitimų, netikrinta.
**Prašymai**
- → PAGRINDINIS: `app.js` 1095 `min="180"`, 2642 ir 2633 `clamp(…, 180, …)`; tada atnaujinti `34-zemos-lubos-195.json` (saugo 200).
- → PAGRINDINIS: `core/structure.js` `colPlaces` `okAt` neatmeta durų angų; `scan()` `str-dir` lieka ir nurodžius `r.slabDir`; `engineering.js` elektros taškai būna angose (taisiau tik 3D).
- → PAGRINDINIS: `p-ekranai.js:97` `scrollTopAll` atstato slinktį po `data-zfocus`; `index.html` three.js „deprecated“ įspėjimas.
- → PAGRINDINIS/IŠORĖ: perskaičiuoti kortelių kainas (`tools/sablonai-kainos.js`; `g-15-1-3-2`, `g-2-1-3-2`, `g-3-1-4-2`, `g-2-2-5-2` +0,37 %, matuota iki apstatymo pataisos).
- → KOKYBĖ: `kokybe-pilnumas` F1 garaže ieško tik `LUB-01` (eilutė `NAM-LGA-01-O`); F7 „siūlė 2 mm“ → dydį skaito mm.
