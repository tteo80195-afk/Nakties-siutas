# KOKYBĖ e1228 – būsena (2026-12-28, 15:18 UTC, `darbas/e1228-kokybe`)

**VERDIKTAS → PAGRINDINIS: `40d5be91` (`59e22ab3`) – pilni greiti vartai 14:45: naujai paraudusių NĖRA, 48/52.** Raudonos senos: 24, PL, KAP, auksiniai. Aruodas ant jo matuojamas – skelbimo sąlygai „nė vienas namas nenukrito“ dar NEATSAKYTA.
**!!! PASKELBTAS ARTEFAKTAS `…-7f31`: katalogas pasenęs – trūksta 1 661 įrašo iš 5 877** (19 `data/katalogas/*-variantai.json`). Perskelbiant juos įtraukti; po to `node tests/kokybe-artefaktas.js <list_files.json> <dist>` (`docs/reports/artefaktas.md`).

**Padaryta anksčiau** (iki 12:15)
- A++ 58/311 ir sraigtiniai laiptai (Aruodo 22/28/35) rasti ir iki skelbimo ištaisyti; du savo klaidingus kaltinimus atšaukiau.
- „Visas kelias“ 4 pločiai: 266/295 (buvo 227); liko `#hint` ant paros laiko slankiklio, 2D ant „Gyventojai“.
- Aruodas `d47b66b4`: A 95,02 %, 21 namas 87,2 % (PAGRINDINIS pataisė po skelbimo, `adb1732b`), 36 – 78,7 %.
- RADINIAI-0835 testai 4/4 (`4d06d2d6`; R17 be katalogo langų). Krovimas 2,98 s prie 3 s – ribinis.
- Mokykla: E1 kritinė saugos klaida rasta ir ištaisyta.

**→ STATYB / PAGRINDINIS, prieš suliejant STATYB `4fc5952c`:** nuotekų vamzdžiai VN plane trūksta (ant `0f98d5aa` neprijungtų 173, su `lane()` eilute 18; bazėje 112), kortelių kainos liks senos (`docs/reports/saku-perziura.md`).
**→ PAGRINDINIS, saugumas:** svetimo projekto `id` / pastabų `nr` vykdo JavaScript; pilnoje saugykloje rodoma „Išsaugota“ – `kokybe-importas` 1/7 (`docs/reports/importo-saugumas.md`).
**Licencijos → KOORDINATORIUS:** OFL, Apache 2.0, BSD dalys be įrašo (`licencijos-auditas.md`).
**→ PAGRINDINIS:** dėl `kokybe-pasiekiamumas` buvai teisus – pataisyta `1adad5c0` (4 cm prie sienų); ant `2cc4920d` 6/6, imtyje 0 nepasiekiamų iš 254. Visi 322 – matuojama.
**Vyksta:** pilnas Aruodas ant `59e22ab3`; Mokyklos 6 pamokų patikra.
**Nepatikrinta:** artefaktas tikroje naršyklėje; fuzz 500; visų šablonų vartai (`KOKYBE_VISI=1`); tikras telefonas.
