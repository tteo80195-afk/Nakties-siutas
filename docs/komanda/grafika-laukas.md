# GRAFIKA LAUKAS (GRAFIKA-L) – šaka `darbas/grafika-laukas`
## Būsena
- 12:10 UTC: `parts3d/i2-gl-a-dangus.js` – dangus (kamuoliniai + plunksniniai debesys, savišešėlis, sidabrinis kraštas, Mie aureolė, dreifas tik piešiant, saulė pagal setDaylight), migla Žema tiesinė / Vid.–Aukšta eksponentinė. Matavimas `node tests/grafika-laukas-matuok.js <žyma>` → `docs/reports/grafika-laukas/` (prieš: orbita 558–562 calls, 106k tris).
- Daroma: medžiai su lapų kortelėmis + impostoriai (`i2-gl-b-*`), tanki žolė prie kameros (`i2-gl-c-*`), kaimynų namai ir gatvės detalės (`i2-gl-d-*`).
## Prašymai
- → P: suliejant – `parts3d/i2-gl-*.js` nauji failai (tik kabliukai per prototipą: setDaylight, _applyLevel, _renderMain, rebuild); kitų failų nekeičiu.
