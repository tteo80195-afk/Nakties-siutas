# ĖJIMAS 33 – figūra ir judėjimas (šaka `darbas/ejimas`, sulieja P)
- **Failai (nauji):** `parts3d/e4-ejimas-figura.js` (eisenos būsenos, ranka → durų rankena, kokybė, žingsnio įvykiai), `e4-ejimas-valdymas.js` (greičiai, apsisukimas vietoje, pultelis), `e4-ejimas-garsai.js` (WebAudio žingsniai / durys, jungiklis); testai `tests/ejimas-*.js`. Skeletas, pėdų IK ir eisena – P `e2-figura.js` (nekeista, apgaubta).
- **Būsenos:** idle (kvėpavimas) · slow 75 · walk 150 · jog 260 · run 420 cm/s · turn (apsisukimas vietoje ≤ 0,33 s) · start / stop (0,2–0,26 s) · stairsUp / stairsDown (galva į pakopas); `figState().gait`, `.log`.
- **Valdymas:** WASD + pelė (P), Shift – bėgimas, dukart W – risnojimas, C – lėtas ėjimas, M – garsas; pultelis: kairė lazdelė (stiprumas → lėtas / ėjimas / risnojimas), dešinė – žvilgsnis, A/L3/RT – bėgti, X/Y – durys (E), B – lėtas.
- **Garsai:** parketas / plytelės / žolė / laiptai / kilimas (pagal kambario `floor`), durys atsidaro / užsidaro; numatytai įjungta tyliai (0,25), mygtukas „♪ Garsas“ vaikštant.
- **Kokybė:** Žema – be pėdų IK ant pakopų, be rankos IK, be gylio paruošimo; Vidutinė – visa IK; Aukšta – + kvėpavimo smulkmenos.
- **Testai:** `node tests/ejimas-busenos.js` 20/20.
- **→ P:** `e-view.js` 4 kabliukai (`_walkIn`, `_walkGait`, `w.dec`) – aprašyta `docs/komanda/p.md` gale, skyrius „← ĖJIMAS 33“.
