# STATYBININKAS (e1230) – būsena

Šaka `darbas/e1230-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**Padaryta**
1. Vamzdžiai ir ortakiai vientisi: neprijungtų 173 (KOKYBĖ) → 0 per 323 šablonus. Mano matavimu tarpų > 1 cm nuotekose 2201, vandenyje 3803, ortakiuose 1898 → 0. Priežastis – `engineering.js lane()` atgal einančią atkarpą trumpino iš abiejų galų, o jungčių iki stovo, šachtos ir kolektoriaus nebraižė. Testas `tests/statyb-trasos-vientisos.js` (senas kodas krenta, naujas 0; `PILNAI=1` – visi 323). Sąmata: −169…+535 €, tik inžinerija, įrašyta golden.

**Žinomi likučiai**
- 3D kolizijos: 29 baziniai šablonai – 0; iš visų 323 – 21 (18 papildomų namų), prieš mano darbą 20.
- `vila-220`: šalto vandens trasa eina dviem keliais aplink holą – teisinga, bet ilgesnė nei reikia.
- `virtuve-inzinerija` 1 iš 38 krenta ir be mano pakeitimų.

**Prašymai**
- → PAGRINDINIS: po suliejimo paleisti `node tools/sablonai-kainos.js` (kortelių kainos).
