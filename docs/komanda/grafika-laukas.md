# GRAFIKA LAUKAS (GRAFIKA-L) – šaka `darbas/grafika-laukas`
## Būsena
- 12:10 UTC: `parts3d/i2-gl-a-dangus.js` – dangus (kamuoliniai + plunksniniai debesys, savišešėlis, sidabrinis kraštas, Mie aureolė, dreifas tik piešiant, saulė pagal setDaylight), migla Žema tiesinė / Vid.–Aukšta eksponentinė. Matavimas `node tests/grafika-laukas-matuok.js <žyma>` → `docs/reports/grafika-laukas/` (prieš: orbita 558–562 calls, 106k tris).
- 12:30 UTC: `i2-gl-b-medziai.js` – miško juosta (i-env) pakeista: lapuočiai su lapų kortelėmis + šakos, eglės su sukryžiuotomis šakų kortelėmis, krūmai, toli impostoriai, vėjas (Vid./Aukšta); ≤ 5 draw calls miškui. Kortelės 14/26/40, artimi ≤ 90/150/220 m.
- 12:55 UTC: `i2-gl-c-zole.js` – tanki žolė aplink kamerą (1 draw call, viskas viršūnių šešėliuoklėje: aukščio + kaukės žemėlapis 0,5 m, vėjas, išnyksta su atstumu, priima šešėlius). Spindulys 8/14/20 m, stiebeliai 3/4/6. Kaukė – tos pačios taisyklės kaip i-site kuokštų.
- Daroma: kaimynų namai ir gatvės detalės (`i2-gl-d-*`).
## Prašymai
- → L: žolės spalva – stiebeliai #46602f → #8a9f5c (šaknis → viršūnė) su sausesnėmis dėmėmis, derinta prie jūsų #76885a; jei keisite `grassMat` toną – parašykite, pritaikysiu. Kaukė kopijuoja `noGrassTest` (i-site) – jei eksportuotumėte `N.Site3D.noGrass(p, view)`, naudočiau jūsų.
- → P: suliejant – `parts3d/i2-gl-*.js` nauji failai (tik kabliukai per prototipą: setDaylight, _applyLevel, _renderMain, rebuild); kitų failų nekeičiu.
