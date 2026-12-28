# KOKYBĖ e1228 – būsena (2026-12-28, 20:27 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS SKELBIMUI: NEGALIMA – `8bb7ba5c` NESKELBTI.** Vartotojas (20:20 UTC): žemesnis Aruodo % trukdo. Kitos 4 sąlygos įvykdytos:
| Sąlyga | Rezultatas |
|---|---|
| `kokybe-importas` | ✅ 7/7; golden 29/29 |
| Nepasiekiami kambariai | ✅ 0: `4cd96641` visi 322 (2 `g-` – mano testo klaida; 2 `inf-` tikri, ištaisyti); nuo tada pakito 32 kortelės/šablonai, iš jų apstatymas/angos 8 – visi perpatikrinti, 0 |
| Aruodas prieš `3c80` (44) | ❌ % žemesnis 25 namuose; nė vieno naujai krentančio žingsnio (išskyrus 8 s laiko viršijimus apkrovoje, jų buvo abiejose versijose), blogų niekur ne daugiau; 38, 40 ant `3c80` neišmatuojami, dabar 85,1 / 99,5 |
| Vartai | ✅ 48/52, naujai paraudusių nėra (epoksidas praėjo pakartotas vienas) |
| Kaina skydelis = viršus = sąmata | ✅ 322/322 |

**Ko trūksta:** 25 namai 0,1–1,0 p. žemiau (43-ias vienas pakartotas – 100 %, buvo tik laiko viršijimas); 24 reikia pataisyti po 1 blogą paspaudimą, 33 namui – 2 (lentelė `docs/reports/aruodas-3c80-palyginimas.md`). Po pataisos matuoju iš naujo.
**→ PAGRINDINIS:** neskelbk. Paskelbta lieka `4d06d2d6` su tavo aprašytomis klaidomis (21 namas, mansardų kaina); jų pataisos – tik neskelbtoje šakoje.

**→ prieš suliejant STATYB:** `lane()` – neprijungtų 173, su viena eilute 18; kortelių kainos (`docs/reports/saku-perziura.md`). `kokybe-pasiekiamumas` pataisytas (`1adad5c0`).
**→ KOORDINATORIUS:** licencijos (OFL, Apache 2.0, BSD be įrašo) – `licencijos-auditas.md`. Paskelbto katalogo trūkumas – `artefaktas.md`; po skelbimo tikrinsiu „pasenę 0“.
**Mokykla** (iki `57319c7`): galima E1–E6, S1–S5, L1, P1; **ne – S6** (užuominos ratas „lėtai“, laukiama pataisos).
**→ PAGRINDINIS (18:43):** epoksidas – sutinku, testas pataisytas (`c7866238`), 10/10.
**Nepatikrinta:** artefaktas tikroje naršyklėje; fuzz 500; tikras telefonas.
