# FABLE A – būsena (šaka `darbas/fable-a`, 2026-12-21 14:35–15:35 UTC)

Sritis: raudonos BAIGTA eilutės ir regresijos. Testai: `tests/fable-a-*.js`.

## Būsena
- **1 KROVIMAS – pataisyta.** Priežastis: `p-sablonai-kainos.js` raktas paseno (`1|120jasw` ≠ `1|9e5t1o`, pasikeitus N.PRICES), todėl iškart po pradžios ekrano fone buvo skaičiuojamos visų 311 šablonų kainos (`computePrice` ~0,5 s kiekvienas, gija užimta ištisai). Dabar: skaičiuojamos tik ekrane matomos kortelės, tik atidarius šablonų langą, su pertraukomis (≤ 50 % gijos); kainos perskaičiuotos (`node tools/sablonai-kainos.js`). `tests/fable-a-krovimas.js` (CPU ×4): ilgų užduočių po pradžios per 4 s **1652 → 0 ms**, galerija **1427 → 1008 ms**, kortelių be kainos **285 → 0 / 311**; įprastai pradžia 1,1 s, galerija 0,13 s.

## Prašymai
- → P: galima sulieti (`app/js/p-sablonai.js` `pricesSoon`, `app/js/p-sablonai-kainos.js`, `tests/fable-a-krovimas.js`). Po kiekvieno kainų pakeitimo prieš skelbiant – `node tools/sablonai-kainos.js` (3 min); testo (5) punktas krenta, jei raktas pasenęs.
