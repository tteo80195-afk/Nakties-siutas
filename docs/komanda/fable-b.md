# FABLE-B – Aruodo namų kopijavimo spragos (šaka `darbas/fable-b`, sulieja P)

Testai: `node tests/fable-b-*.js` (bendras karkasas `tests/fable-b/_narsykle.js`).

## Būsena
- 4) Mažiausias kambarys: techninė patalpa, sandėliukas, drabužinė, WC, skalbykla – nuo 1 m² (`N.Apsaugos.roomMinOf`, `LIM.roomMinSmall`); „Auto“ 1–2 m² → sandėliukas; kiti – nuo 2 m². Testas `fable-b-mazas-kambarys` 10/10. `p-apsaugos` „tiny“ 1 → 0,9 m². → P: galima sulieti.
- 7) Ištrynus kambarį jo baldai ir šviestuvai ištrinami kartu (`apsaugos.js enforceGone`, pranešimas, vienas atšaukimo žingsnis; laiptai, lauko daiktai, kitų kambarių ir padalinto kambario daiktai lieka). Testas `fable-b-kambario-trynimas` 10/10. → P: galima sulieti.
- 5) Pastogės sienelė nuo 0 cm (`attic.js`: `ui.MIN = 0`, `L.knee0` – stogas tiesiai ant perdangos; skaičiavimams 1 cm). Testas `fable-b-pastoges-sienele` 12/12. `p-durni` L4 „tiny“ 1 → 0,9 m². → P: galima sulieti.
