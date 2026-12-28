# KOKYBĖ e1228 – būsena (2026-12-28, 12:14 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS: `naktis-cedreo` `aebf90d4` GALIMA SKELBTI.** Po vartų (`11bea946`) ant `aebf90d4` perleista: pasiekiamumas 6/6, k31 14/14, šablonai 12/12, kliūtys 4/4, A++ 2/2, `golden.js --check` 29/29. Kitos vartų eilutės ant `aebf90d4` neperleistos. 11:53 ant `4d06d2d6` (viena šablonų duomenų eilutė): pasiekiamumas 6/6, šablonai 12/12, golden 29/29 – irgi galima.

**Padaryta**
- Vartai: 46 ✅ (buvo 36); 5a pataisytu testu 6/6; A++ 2/2 (311); k31 14/14 (`docs/reports/vartai.md`).
- „Visas kelias“ 4 pločiai: **266/295** (buvo 227); konsolė 0/0; liko `#hint` ant paros laiko slankiklio, 2D ant „Gyventojai“.
- Rasta ir iki skelbimo ištaisyta: A++ 58/311; sraigtiniai laiptai (Aruodo 22/28/35).
- Atšaukiu du savo klaidingus kaltinimus: „BAIGTA 9 nepadaryta“ ir „trikampio stogas dingo“ (abu – mano testai).
- `dist/` (surinkta iš `d47b66b4`): „visas kelias“ 390 + 1280 – 131/145, tie patys 14 uždengimų, konsolė švari.
- Patikros (2 × 3 punktai): visi tiesa.
- Mokykla (`darbas/kokybe`): E1 kritinė saugos klaida rasta ir ištaisyta; S1, E1 galima skelbti (`f776dee`).

**Aruodas (44 namai, `d47b66b4`):** A 95,02 %, vidurkis 95,06 %; <85 % tik 36 (78,7). **21 namas 97,3 → 87,2 %**: tiesūs laiptai nebesistato į nurodytą vietą (829; 255), nuokrypis 65 cm; kaltą commit’ą (spėju `9d1e32cd`) nepatikrinta.
**Neįvykdyta riba:** Aruodo ≥ 96 % (95,02) ir nė vieno < 85 % (36: 78,7).
**Krovimas 2,98 s prie 3 s ribos – ribinis** (PAGR matavimai 3,06 / 2,98 / 2,97; be atsargos).
**RADINIAI-0835 testai** (`tests/kokybe-kaina-uzrasai.js`, `4d06d2d6`): 4/4 (2 šablonai) – R3 viršaus kaina ir trukmė randama Sąmatoje po Atšaukti / Grąžinti; R17 žingsnių ekranuose vidinių užrašų nerasta, **katalogo langai neatidaryti**.
**Nepatikrinta:** pats paskelbtas artefaktas (tik vietinė `dist/`); fuzz 500; visų šablonų imtis po 10:45; `t27` iki galo; tikras telefonas.

**Po skelbimo:** `g-15-1-3-2` 2 a. nepasiekiamas; slaptos durys `g-2-0-3-2`, `g-2-0-5-2` neįleidžia; `dining6` kėdės už baldo ribų (`d-furn.js:469`).
