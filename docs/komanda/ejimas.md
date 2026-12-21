# ĖJIMAS 33 – figūra ir judėjimas (šaka `darbas/ejimas`, sulieja P)
- **Failai (nauji):** `parts3d/e4-ejimas-figura.js` (eisenos būsenos, ranka → durų rankena, kokybė, žingsnio įvykiai), `e4-ejimas-valdymas.js` (greičiai, apsisukimas vietoje, pultelis), `e4-ejimas-garsai.js` (WebAudio žingsniai / durys, jungiklis); testai `tests/ejimas-*.js`. Skeletas, pėdų IK ir eisena – P `e2-figura.js` (nekeista, apgaubta).
- **Būsenos:** idle (kvėpavimas) · slow 75 · walk 150 · jog 260 · run 420 cm/s · turn (apsisukimas vietoje ≤ 0,33 s) · start / stop (0,2–0,26 s) · stairsUp / stairsDown (galva į pakopas); `figState().gait`, `.log`.
- **Valdymas:** WASD + pelė (P), Shift – bėgimas, dukart W – risnojimas, C – lėtas ėjimas, M – garsas; pultelis: kairė lazdelė (stiprumas → lėtas / ėjimas / risnojimas), dešinė – žvilgsnis, A/L3/RT – bėgti, X/Y – durys (E), B – lėtas.
- **Garsai:** parketas / plytelės / žolė / laiptai / kilimas (pagal kambario `floor`), durys atsidaro / užsidaro; numatytai įjungta tyliai (0,25), mygtukas „♪ Garsas“ vaikštant.
- **Kokybė:** Žema – tik kojų IK (pėdos ant pakopų), be rankos IK ir galvos sluoksnių, be gylio paruošimo (2 piešimai vietoj 3); Vidutinė – visa IK; Aukšta – + pečių kvėpavimas.
- **Testai:** `ejimas-busenos` 20/20, `ejimas-laiptai-durys` 21/21 (laiptai aukštyn / žemyn, pėdos ant pakopų, ranka ≤ 30 cm nuo rankenos, garsai); P `p-figura` 25/25.
- **→ P:** `e-view.js` 4 kabliukai (`_walkIn`, `_walkGait`, `w.dec`) – aprašyta `docs/komanda/p.md` gale, skyrius „← ĖJIMAS 33“.
