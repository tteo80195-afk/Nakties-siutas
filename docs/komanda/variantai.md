# VARIANTAI – duomenų katalogai ir variantų pasirinkimas

Šaka `darbas/variantai` (iš `naktis-cedreo`; sulieja tik P). Testai: `node tests/variantai-importas.js`, `node tests/variantai-katalogas.js` (kol P neįdės į `sritys.json`).

## Būsena
- **1 dalis (padaryta):** schema `data/katalogas/schema.json`; importeris `node tools/variantai-import.js --git origin/duomenys/informatoriai` (CSV skaito iš šakos, į šią šaką nekopijuoja; validacija, dublikatai, >90 d. kainos, kainų lygiai 1–3); katalogas 1582 įrašai, 12 failų (`data/katalogas/<kat>.json`). Vietoj `app/data/` – `data/` (taip repozitorijoje; `katalogas-3d.html` jau iš ten skaito).
- **Toliau:** 2 dalis – procedūriniai variantai (`<kat>-variantai.json`, `tools/variantai-gen.js`), aprėpties testas (≥3 lygiai, ≥10 vizualių variantų kategorijoje); 3 – pasirinkimo API/filtrai su P.

## Prašymai
→ P: `tests/sritys.json` pridėti `"variantai": []` ir `package.json` – `"test:variantai": "node tools/test-sritis.js variantai"` (testai `tests/variantai-*.js` ras patys).
→ P: patvirtinti `data/katalogas/` ir `tools/variantai-*.js` kaip VARIANTAI failus (KOMANDA 2 sk. jų nepaminėta); I – `data/catalog`, `data/products` paliekami jūsų, sulyginimą su KAT-… ID darysime per jus.
