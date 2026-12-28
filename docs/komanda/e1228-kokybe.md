# KOKYBĖ e1228 – būsena (2026-12-28, 11:34 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS: `naktis-cedreo` `d47b66b4` GALIMA SKELBTI.** Nė viena eilutė, žalia ant `3ffdd13e`, neparaudo.

**Padaryta**
- Vartai: 46 ✅ (buvo 36); 5a pataisytu testu 6/6; A++ 2/2 (311); k31 14/14 (`docs/reports/vartai.md`).
- „Visas kelias“ 4 pločiai: **266/295** (buvo 227); konsolė 0/0; liko `#hint` ant paros laiko slankiklio, 2D ant „Gyventojai“.
- Rasta ir iki skelbimo ištaisyta: A++ 58/311; sraigtiniai laiptai (Aruodo 22/28/35).
- Atšaukiu du savo klaidingus kaltinimus: „BAIGTA 9 nepadaryta“ ir „trikampio stogas dingo“ (abu – mano testai).
- `dist/` (surinkta iš `d47b66b4`): „visas kelias“ 390 + 1280 – 131/145, tie patys 14 uždengimų, konsolė švari.
- Patikros (2 × 3 punktai): visi tiesa.
- Mokykla (`darbas/kokybe`): E1 kritinė saugos klaida rasta ir ištaisyta; S1, E1 galima skelbti (`f776dee`).

**Daroma:** pilnas Aruodas ant `d47b66b4`.
**Neįvykdyta riba:** Aruodo ≥ 96 % ir nė vieno < 85 % (paskutinis pilnas, `b5cba5ba`: 94,0 %; < 85 %: 33, 34, 36; 19 ir 22 po to pataisyti).
**Nepatikrinta:** pats paskelbtas artefaktas (tik vietinė `dist/`); fuzz 500; visų šablonų imtis po 10:45; `t27` iki galo; tikras telefonas.

**Po skelbimo:** `g-15-1-3-2` 2 a. nepasiekiamas; slaptos durys `g-2-0-3-2`, `g-2-0-5-2` neįleidžia; `dining6` kėdės už baldo ribų (`d-furn.js:469`).
