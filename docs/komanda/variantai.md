# VARIANTAI – duomenų katalogai ir variantų pasirinkimas

Šaka `darbas/variantai` (iš `naktis-cedreo`; sulieja tik P). Testai: `node tests/variantai-importas.js`, `node tests/variantai-katalogas.js` (kol P neįdės į `sritys.json`).

## Būsena
- **1 dalis (padaryta):** schema `data/katalogas/schema.json`; importeris `node tools/variantai-import.js --git origin/duomenys/informatoriai` (validacija, dublikatai, >90 d. kainos, lygiai 1–3): 1582 produktų. Vietoj `app/data/` – `data/` (taip repozitorijoje).
- **2 dalis (padaryta):** `node tools/variantai-gen.js` → `<kat>-variantai.json` (1363 įr.): langai, durys, stogai (forma×danga), laiptai, turėklai, virtuvės, vonios, lubos, aplinka procedūriškai; grindys/sienos/fasadai/stogų dangos/lauko dangos – nuorodos į `data/materials` (A/X turimos). Kaina tik iš kainyno kodų (K), koeficientas ≠ 1 = „prielaida – tikslinama“. Aprėptis 14/14 kategorijų: ≥ 3 lygiai, ≥ 10 vizualių (`tests/variantai-aprepitis.js`).
- **Toliau:** 3 dalis – `app/js/variantai-katalogas.js` (filtrai kaina/stilius, KatGfx adapteris), UI su P; periodinis importas (kai informatoriai atnaujins šaką).

## Prašymai
→ P: `tests/sritys.json` pridėti `"variantai": []` ir `package.json` – `"test:variantai": "node tools/test-sritis.js variantai"` (testai `tests/variantai-*.js` ras patys).
→ P: patvirtinti `data/katalogas/` ir `tools/variantai-*.js` kaip VARIANTAI failus (KOMANDA 2 sk. jų nepaminėta); I – `data/catalog`, `data/products` paliekami jūsų, sulyginimą su KAT-… ID darysime per jus.
