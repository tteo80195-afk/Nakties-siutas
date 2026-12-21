# FABLE-B – Aruodo namų kopijavimo spragos (šaka `darbas/fable-b`, sulieja P)

Testai: `node tests/fable-b-*.js` (bendras karkasas `tests/fable-b/_narsykle.js`).

## Būsena
- 4) Mažiausias kambarys: techninė patalpa, sandėliukas, drabužinė, WC, skalbykla – nuo 1 m² (`N.Apsaugos.roomMinOf`, `LIM.roomMinSmall`); „Auto“ 1–2 m² → sandėliukas; kiti – nuo 2 m². Testas `fable-b-mazas-kambarys` 10/10. `p-apsaugos` „tiny“ 1 → 0,9 m². → P: galima sulieti.
- 7) Ištrynus kambarį jo baldai ir šviestuvai ištrinami kartu (`apsaugos.js enforceGone`, pranešimas, vienas atšaukimo žingsnis; laiptai, lauko daiktai, kitų kambarių ir padalinto kambario daiktai lieka). Testas `fable-b-kambario-trynimas` 10/10. → P: galima sulieti.
- 5) Pastogės sienelė nuo 0 cm (`attic.js`: `ui.MIN = 0`, `L.knee0` – stogas tiesiai ant perdangos; skaičiavimams 1 cm). Testas `fable-b-pastoges-sienele` 12/12. `p-durni` L4 „tiny“ 1 → 0,9 m². → P: galima sulieti.
- 1) Garažo grindys žemės lygyje: naujas / garažu paverstas 1 a. garažas gauna `r.floorOff = −40` (P pusės aukšto lygiai: `N.Arch.GARAGE_DROP`, `garageDoorDrop`); vartai nuleisti iki grindų, cokolis po jais iškirptas (`b-build.js`), sienų juosta nedengia vartų (`b6-architektura.js`), baldai / automobilis ant nuleistų grindų (`d-furn.js`), į namą – pakopos, sąmatoje – nuleistos grindys; Išorės nuovaža (`facade.js garageRamps`) pradedama nuo garažo grindų (lygiame sklype nebereikia, šlaite lieka); šlaite > 90 cm / įkasta – įspėjimas su „Pataisyti“. Testas `fable-b-garazo-grindys` 14/14; `isore-garazas`, `p-arch-*`, `p-durni` OK. → P: galima sulieti.
- → P: šablonų ir „Greito namo“ garažai sąmoningai nepakeisti (auksiniai vaizdai); norint ir jiems – `r.floorOff = N.Arch.GARAGE_DROP` šablonų kūrime + `golden --write`.
- 10) Dvi terasos (ar kitos to paties tipo lauko zonos) viena ant kitos – įspėjimas su persidengimo plotu ir „Pataisyti“ (perstumia šalia, ne ant namo, sklype) – `apsaugos.js` kodas `stack`. Testas `fable-b-terasos` 8/8. Trinkelių raštai ir terasos apkarpymas ties riba – nedaryta. → P: galima sulieti.
