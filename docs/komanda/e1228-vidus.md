# e1228 VIDUS – būsena (2026-12-28, atnaujinta 11:20 UTC)
**Padaryta** (prieš → po)
- Kolonos `d6854c06`+vėlesnis: ant baldų 14/136 → 0, durų angose 14/136 → 1; kolona virš kolonos 4 išsiskyrę → 0. `interjeras-kolonos` 6/6, golden 29/29.
- Daiktai sienose `e6873271`: 35/311 → 0. Spintelės ant langų `9c5a4f7d`: 26 → 0. Rozetės angose `f371e9b4`: 219 → 0.
- Kambariai `d3b83a93`: `kritika-kopija-apstatyta` 22/45 → 44/45. Daugiau pastabų ankštose patalpose: durys 13→15, praėjimas 17→23.
- 2D mygtukai ir 1280 px `4b6ccc3f`: dengimas 9/9 → 0/9; `ekranas-langelis` 19/25 → 25/25.
- „tikrinti“ `ecf73515`: `apdaila-tikrinti` 3/6 → 6/6. Plytelės `711ae7af`,`3fed70f5`: ne plytelės 29/320 → 0; F1 patalpų be apdailos nėra.
- R17 `2dd54b7c`: vidiniai užrašai „Kieme“ 4 → 0. R18: terasa ant įėjimo 14/36 → 0, atskirai nuo namo 36/36 → 0 (`ekranas-kiemas-radiniai` 3/6 → 6/6).
- R11, R25 `301d0684`: tuščio lapo 2D 11 % → 56 % srities, PDF mygtukas matomas 0 → 1 (`ekranas-r11-r25` 2/8 → 10/10).
- R20 (po 10:38): intervalas paprastoje versijoje nebe rodomas (`ekranas-r20` 1/3 → 3/3, `ekranas-kritika` 15/15). Kadras peržiūrėtas: 233 518 € ir ≈ 14,0 mėn. sutampa su viršumi.
- „tikrinti“ mygtukų regresija (mano `ecf73515`): `p-kritikas2` 37/39 → 39/40, kaip `naktis-cedreo`. `test:core` 7/7.
- Taip pat krenta ir `naktis-cedreo`: `braizymas` 13/14, `e2e-sklypas` (timeout), `p-kritikas4` 1, `ekranas-pagrindai` 2 (atšaukti po „Kiemas: baseinas“).
**Liko:** `g-2-2-4-2` kolona duryse (netelpa be plano keitimo) · 31 namo vonia 1,6 m² be dušo · „tikrinti“: Išorėje 1–2 žymos (klojimo kryptis, aukščio riba) · 180 cm – laukia `app.js`.
**Sprendimai:** šaka sulieta su `naktis-cedreo`, ne perbazuota (rebase reikalautų force push). Vaizdinė pastaba: `inf-ma-0r-3m-08` perkelta aukšta spinta stovi viena.
**Nepatikrinta:** `npm test` visas; Aruodo %; `test:apdaila`/`test:interjeras` visi (limitas); sienų ir rozečių kadrai; sąmata tarp įkėlimų kartais skiriasi (pvz. ELE-04) – ar ir be mano pakeitimų, netikrinta.
**Prašymai**
- → PAGRINDINIS: `app.js` 1095 `min="180"`, 2642 ir 2633 `clamp(…, 180, …)`; tada atnaujinti `34-zemos-lubos-195.json` (saugo 200).
- → PAGRINDINIS: `core/structure.js` `colPlaces` `okAt` neatmeta durų angų; `scan()` `str-dir` lieka ir nurodžius `r.slabDir`; `engineering.js` elektros taškai būna angose (taisiau tik 3D).
- → PAGRINDINIS: `p-ekranai.js:97` `scrollTopAll` atstato slinktį po `data-zfocus`; `index.html` three.js „deprecated“ įspėjimas.
- → PAGRINDINIS/IŠORĖ: perskaičiuoti kortelių kainas (`tools/sablonai-kainos.js`; `g-15-1-3-2`, `g-2-1-3-2`, `g-3-1-4-2`, `g-2-2-5-2` +0,37 %, matuota iki apstatymo pataisos).
- → KOKYBĖ: `kokybe-pilnumas` F1 garaže ieško tik `LUB-01` (eilutė `NAM-LGA-01-O`); F7 „siūlė 2 mm“ → dydį skaito mm.
- Pamokos: S2/E2 MOKYKLA jau buvo pastačiusi, todėl dariau S3 (`Mokykla`, `darbas/pamokos`, `docs/komanda/pamokos.md`).
- Iš RADINIAI B neimta: R7–R9, R16, R28, R29, R31, R41.
- `tech-shelf` per stogą (KOKYBĖ): jau pataisė PAGRINDINIS `45a36f87`; 4 šablonai prieš suliejimą 2 krito, po – 0 (patikrinta ant `0c0875d4`). Nieko nekeičiau.
- R46 (katalogo kortelės be paveikslo): taip pat ir `3c80` (`40021f15`, kadras), ne R17 pasekmė – netaisyta. Priežastis `ekranas.css:267` `canvas{display:block}` nepaiso `hidden`; taisymas viena eilutė `.ek-kc .ek-kpv canvas[hidden]{display:none}` (išbandyta naršyklėje, paveikslai atsiranda).
- R46 pataisyta 11:20 (koordinatoriaus leidimu): `ekranas.css` viena eilutė; `ekranas-r46` 0/2 → 2/2 (tuščios 60/60 ir 23/47 → 0); `ekranas-kiemas` 56/56. Kadrai `docs/reports/kadrai/ekranas/r46-pries.png`, `r46-po.png`.
→ PAGRINDINIS: R46 imk tik jei dar nepradėjai galutinių vartų; kitaip – kitam skelbimui.
VIDUS darbas šiame etape baigtas.
