# EKRANAS – išdėstymas ir sąsaja (šaka `darbas/ekranas`)
**Būsena:** pradžia – namo 3D vaizdas fone (`img/ekranas-pradzia.jpg`, programos atvaizdas), vienas pagrindinis „Rinktis šabloną“, kiti keliai – nuorodos; 2D langelis ≤ ¼ 3D ploto, Išorėje / Viduje / Sąmatoje / Statyboje / Dokumentuose suskleistas (vartotojui išskleidus – lieka), namas kadruojamas laisvoje dalyje (be 2D ir stalčiaus); 3D juosta – kamera, „Be stogo“, „Visas namas“, „Daugiau ▾“ (7 įrankiai), 2D; Dokumentai – rezultato santrauka (vaizdas, plotas, kaina intervalu, trukmė, pasirinkimai), failai po „Atsisiųsti“; kainos juostos skirtukas.
**Failai:** `app/css/ekranas.css`, `app/js/ekranas-ui.js` (P failų nekeičia – papildo `N.Shell.clamp/frame3d/toggleInset`, `N.App.panelDocs`), `tests/ekranas-isdestymas.js` (95/95), `tests/ekranas-kadrai.js`; kadrai `docs/reports/kadrai/ekranas/` (pries-/po-).
**Prašymai:**
→ P: `app/index.html` – po `js/p-ekranai.js` 3 eilutės (komentaras, `css/ekranas.css`, `js/ekranas-ui.js`); kitų P failų nekeičiau.
→ P: `tests/p-kritikas2.js` 58 eil. – įrankiai „Daugiau“ meniu (`.ek-hid`) laikyti matomais (žr. p.md). p-ekranai 72/72 (U4 sutvarkyta).
→ P: testą `tests/ekranas-isdestymas.js` įtraukti į `tests/sritys.json` (sritis „ekranas“).
