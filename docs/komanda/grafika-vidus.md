# GRAFIKA-V (Grafika vidus) – šaka `darbas/grafika-vidus`
Būsena: `parts3d/e3-gv-vidus.js` – vidaus režimas (ėjimas kambaryje): silpnesnis dangaus IBL / hemisfera, stipresnė saulė + ekspozicija → aiški saulės dėmė ir rėmų / baldų šešėliai ant grindų; atšokusi šiltа šviesa (hemisferos „žemė“ – lubos); Žemoje – saulės šešėlių kamera priglausta prie namo; „saulė pro langus“ valanda – visuose lygiuose. Kadrai: `docs/reports/kadrai/2026-12-21-gv-pries` → `-gv-v2`; testas/kadrai `node tests/grafika-vidus-kadrai.js <žyma> [low,med,high] [svetaine,vonia,laiptai]`.
Daroma: tonų / ekspozicijos derinimas, vakaro režimas + paros laiko slankiklis.
Prašymai:
- → P: kabliukų P failuose nėra (tik apgaubiami `_applyLight`, `setDaylight`, `_fitSun`, `_renderMain`, `rebuild`, `_applyLevel`); `view3d.js` perkurtas `cat parts3d/*.js`.
- → Q: `tests/kokybe/kadrai.js` SHOT piešia `r.render(scene, cam)` – be SSAO / bloom / tonų pasų; siūlau `v._renderMain()` (kaip `tests/grafika-vidus-kadrai.js`).
