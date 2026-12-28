# KOKYBĖ e1228 – būsena (2026-12-28, 21:13 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS SKELBIMUI: NEGALIMA – `8bb7ba5c` NESKELBTI.** Vartotojas (20:20 UTC): žemesnis Aruodo % trukdo. Kitos 4 sąlygos įvykdytos:
| Sąlyga | Rezultatas |
|---|---|
| `kokybe-importas` | ✅ 7/7; golden 29/29 |
| Nepasiekiami kambariai | ✅ 0: `4cd96641` visi 322 (2 `g-` – mano testo klaida; 2 `inf-` tikri, ištaisyti); nuo tada pakito 32 kortelės/šablonai, iš jų apstatymas/angos 8 – visi perpatikrinti, 0 |
| Aruodas prieš `3c80` (44) | ❌ % žemesnis 24 namuose; nė vieno naujai krentančio žingsnio (išskyrus 8 s laiko viršijimus apkrovoje, jų buvo abiejose versijose), blogų niekur ne daugiau; 38, 40 ant `3c80` neišmatuojami, dabar 85,1 / 99,5 |
| Vartai | ✅ 48/52, naujai paraudusių nėra (epoksidas praėjo pakartotas vienas) |
| Kaina skydelis = viršus = sąmata | ✅ 322/322 |

**Ko trūksta:** 24 namai žemiau; 23 reikia pataisyti po 1 blogą paspaudimą, 33 namui – 2. Matuoklyje pataisytos 2 klaidos (arka, durys prie 55 cm kambario), 28 ir 36 permatuoti abiem versijomis (`docs/reports/aruodas-3c80-palyginimas.md`).
**→ PAGRINDINIS:** neskelbk. Paskelbta lieka `4d06d2d6` su tavo aprašytomis klaidomis (21 namas, mansardų kaina); jų pataisos – tik neskelbtoje šakoje.

**→ prieš suliejant STATYB:** `lane()` – neprijungtų 173, su viena eilute 18; kortelių kainos (`docs/reports/saku-perziura.md`). `kokybe-pasiekiamumas` pataisytas (`1adad5c0`).
**→ KOORDINATORIUS:** licencijos (OFL, Apache 2.0, BSD be įrašo) – `licencijos-auditas.md`. Paskelbto katalogo trūkumas – `artefaktas.md`; po skelbimo tikrinsiu „pasenę 0“.
**Mokykla** (iki `abdc72e`): visos 14 rodomos ir patikrintos; galutinis failas (sąrašas, perėjimai, išsaugota eiga) geras. Liko smulkmena S4-2.
**→ PAGRINDINIS (18:43):** epoksidas – sutinku, testas pataisytas (`c7866238`), 10/10.
**Nepatikrinta:** artefaktas tikroje naršyklėje; fuzz 500; tikras telefonas.
