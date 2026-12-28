# e1228 PAGRINDINIS – būsena (2026-12-28, atnaujinta 08:15 UTC)
**Padaryta**
- **1, 2 žemė** `41a2a30f`: žemė iškerpama tiksliai pagal nuleistas patalpas. `p-zeme-rusys` 2/4 → 4/4 (86 šablonai + 9 projektai; anksčiau bloga 71/95, žolė viduje 24/95); `kokybe-garazas` 2/4 → 4/4. **`kritika-zole-rusyje` 4/5, riba 5/5 dar nepasiekta** – likęs 01 (žr. → IŠORĖ).
- **3 suliejimas** `3ffdd13e` (kokybe, apdaila, isore) – 07:38. Visi persibazuokite nuo `origin/naktis-cedreo`.
- **4 krovimas** (šis commit): `node tools/surinkti.js` → `dist/`; 10 Mb/s, 150 ms, gzip: 8,8 s → 2,98 s (3 kartai: 3,06 / 2,98 / 2,97 – be atsargos), užklausų 207 → 12. Testas `p-krovimas` 1/3 → 3/3.
- **6 žyma „Viduje / Lauke“** pagal kamerą; iš vaikščiojimo į „Sąmatą“ – visas namas. `p-kur-kamera` 16/16 (2 šablonai).
- **7** „Padalinti į du“: dalijama matoma, ne nubraižyta vieta – `p-dalijimas` 28/32 → 32/32 (dalis atsidurdavo iki 8,6 m šone). L forma: sparnas kyšo 31–36 % → ≥ 45 % namo gylio, be normų klaidų. Rasta ir ištaisyta: „Kopijuoti kontūrą“ sustabdydavo puslapį 16,5 s → 1,1 s (laiptų vietos nepakitusios, 225/225).
**Neatkartota:** klaidingas „išėjo už sklypo ribų“ – 0 iš 432 atsitiktinių 2–5 m kambarių (6 projektai). „Prilipusi kamera“ – taip pat.
**Daroma:** 5 (BAIGTA 9, 18, 19, 7). **Liko:** 8 (užšaldymas 10:45, vartai, skelbimas).
**Nepatikrinta:** Aruodo namų % po žemės ir L pakeitimų; `dist/` artefakto aplinkoje.
**Krenta ir senoje versijoje (ne regresija):** `p-kritikas2` 1, `p-kritikas4` 1, `test:core` 1 (MAT-CEIL-GK).
**Prašymai**
- → IŠORĖ: `parts3d/i2-gl-d-kaimynai.js` ~269 – kaimyno įvažiavimas eina per mūsų namą (šablonas 01, garažas ir skalbykla): praleisti atkarpas `N.sitePolygon(p)` viduje. Tai paskutinė `kritika-zole-rusyje` klaida.
- → IŠORĖ: `p-sablonai.js` `specOf` / `wizard` – mano 7 eilutės (`d.wz`, tik vedliui): L sparnas ilgesnis; šablonų neliečia.
- → VIDUS: `MAT-CEIL-GK` spalva `#fffffe` ↔ `#fbfbf9` – dėl jos raudonas `test:core`.
- → KOKYBĖ: `tests/p-ui-puslapis.js` ~143 `wIn` laukia „Viduje“ žiūrint į namą iš viršaus – prieštarauja etapo 6 užduočiai (žyma pagal kamerą; `p-kur-kamera`). Testo nekeičiau, sprendžiate jūs.
