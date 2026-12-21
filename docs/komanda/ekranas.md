# EKRANAS – išdėstymas ir sąsaja (šaka `darbas/ekranas`)
**Būsena:** pradžia – namo 3D vaizdas fone (`img/ekranas-pradzia.jpg`, programos atvaizdas), vienas pagrindinis „Rinktis šabloną“ (grįžus – „Tęsti projektą“), kiti keliai – nuorodos; 2D langelis ≤ ¼ 3D ploto, Išorėje / Viduje / Sąmatoje / Statyboje / Dokumentuose suskleistas (vartotojui išskleidus – lieka), namas kadruojamas laisvoje dalyje (be 2D ir stalčiaus); 3D juosta – kamera, „Be stogo“, „Visas namas“, „Daugiau ▾“ (7 įrankiai, rodyklės), 2D; Dokumentai – rezultato santrauka (vaizdas, plotas, kaina intervalu, trukmė, stogas, fasadas, sienos, sklypas), failai po „Atsisiųsti“; kainos juostos skirtukas; antraštė – „Kur esu“ nenukerpamas (U4).
**Failai:** `app/css/ekranas.css`, `app/js/ekranas-ui.js` (P failų nekeičia – papildo `N.Shell.clamp/frame3d/toggleInset`, `N.App.panelDocs`), `app/js/i18n-en-ekranas.js`, `tests/ekranas-isdestymas.js` (95/95), `tests/ekranas-kadrai.js`; kadrai `docs/reports/kadrai/ekranas/` (pries-/po-).
**Testai:** ekranas-isdestymas 95/95, p-ekranai 72/72, kokybe-telefonas 7/7 (BAIGTA 12 žalia), p-kritikas2 39/40 (žr. prašymą).
**Prašymai:**
→ P: `app/index.html` – po `js/p-ekranai.js` 3 eilutės (komentaras, `css/ekranas.css`, `js/ekranas-ui.js`) – jau sulieta 33f88b4.
→ P: `tests/p-kritikas2.js` 58 eil. – įrankiai „Daugiau“ meniu (`.ek-hid`) laikyti matomais (žr. p.md).
→ P: `app/js/i18n.js` – `I18N_AREAS.en` + `'ekranas'`; `tests/sritys.json` – sritis „ekranas“ (`tests/ekranas-isdestymas.js`).
