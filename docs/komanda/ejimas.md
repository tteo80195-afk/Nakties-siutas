# ĖJIMAS 33 – figūra ir judėjimas (šaka `darbas/ejimas`, sulieja P)
- **Failai:** `parts3d/e4-ejimas-figura.js` (būsenos, ranka → rankena, pėdos ant pakopų po teleporto, kokybė, žingsnių įvykiai), `e4-ejimas-valdymas.js` (greičiai, apsisukimas, pultelis), `e4-ejimas-garsai.js` (WebAudio žingsniai / durys, jungiklis). Skeletas ir IK – P `e2-figura.js` (apgaubta, nekeista).
- **Būsenos:** idle · slow 75 · walk 150 · jog 260 · run 420 cm/s · turn (≤ 0,33 s) · start / stop (0,2–0,26 s) · stairsUp / stairsDown; `figState().gait`, `.log`. „Spustelėk ir eik“ – figūra žingsniuoja (anksčiau slydo).
- **Valdymas:** WASD + pelė, Shift – bėgimas, dukart W – risnojimas, C – lėtas, M – garsas; pultelis: kairė lazdelė (lėtas / ėjimas / risnojimas), dešinė – žvilgsnis, A/L3/RT – bėgti, X/Y – durys, B – lėtas.
- **Garsai:** parketas / plytelės / žolė / laiptai / kilimas pagal `floor`, ir pirmu asmeniu; durys; numatytai įj. tyliai (0,25), „♪ Garsas“ vaikštant.
- **Kokybė:** Žema – be rankos IK ir galvos sluoksnių, be gylio paruošimo (pėdų IK lieka); Vidutinė – visa; Aukšta – + pečių kvėpavimas. Animacija ~0,05 ms/kadr.
- **Testai:** `ejimas-busenos` 23/23, `ejimas-laiptai-durys` 23/23; P `p-ejimas` 25/25, `p-figura` 24/25 (→ P: 40→60 kadrų); Q `kokybe-sprintas` ĖJIMAS E1–E3, S1–S2 žali; Q `kokybe-vaikscioti` – tie patys 5 P kritimai ir be mano failų (regresijų nėra).
- **→ P:** galima sulieti `darbas/ejimas` – smulkiai `docs/komanda/p.md` „← ĖJIMAS 33“.
