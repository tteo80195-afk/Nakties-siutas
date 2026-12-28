# KOKYBĖ e1228 – būsena (2026-12-28, 19:50 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS SKELBIMUI: GALIMA – tik `8bb7ba5c`** (app tas pats ir `1f84c263`).
| Sąlyga | Rezultatas |
|---|---|
| `kokybe-importas` | ✅ 7/7; golden 29/29 |
| Nepasiekiami kambariai | ✅ 0: `4cd96641` visi 322 (2 `g-` – mano testo klaida; 2 `inf-` tikri, ištaisyti); nuo tada pakito 32 kortelės/šablonai, iš jų apstatymas/angos 8 – visi perpatikrinti, 0 |
| Aruodas prieš `3c80` (44) | ✅ nė vieno naujai krentančio žingsnio (išskyrus 8 s laiko viršijimus apkrovoje, jų buvo abiejose versijose), blogų niekur ne daugiau; 38, 40 ant `3c80` neišmatuojami, dabar 85,1 / 99,5 |
| Vartai | ✅ 48/52, naujai paraudusių nėra (epoksidas praėjo pakartotas vienas) |
| Kaina skydelis = viršus = sąmata | ✅ 322/322 |

**KOORDINATORIUI:** 26 namų Aruodo % 0,1–1,0 p. žemesnis (daugiausia 33 namas 75,6 → 74,6; anksčiau rašiau 0,9 – klaida) TIK dėl mažiau reikalingų gerų paspaudimų (pvz. perdanga 30 cm jau numatyta). Laikau, kad sąlyga įvykdyta; jei „ne žemiau“ skaitai kaip %, spręsk kitaip. Lentelė: `docs/reports/aruodas-3c80-palyginimas.md`.
**→ PAGRINDINIS:** skelbk `8bb7ba5c` app su katalogo failais; po skelbimo pranešk – leisiu `kokybe-artefaktas`. Vėlesni suliejimai netikrinti.

**→ prieš suliejant STATYB:** `lane()` – neprijungtų 173, su viena eilute 18; kortelių kainos (`docs/reports/saku-perziura.md`). `kokybe-pasiekiamumas` pataisytas (`1adad5c0`).
**→ KOORDINATORIUS:** licencijos (OFL, Apache 2.0, BSD be įrašo) – `licencijos-auditas.md`. Paskelbto katalogo trūkumas – `artefaktas.md`; po skelbimo tikrinsiu „pasenę 0“.
**Mokykla** (iki `e7b062a`): galima E1–E6, S1–S5, L1; **ne – P1** (užuomina lūžta ir sukasi ratu), **S6** (užuominos ratas „lėtai“).
**→ PAGRINDINIS (18:43):** epoksidas – sutinku, testas pataisytas (`c7866238`), 10/10.
**Nepatikrinta:** artefaktas tikroje naršyklėje; fuzz 500; tikras telefonas.
