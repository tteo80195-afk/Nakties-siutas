# X – Išorė

Sritis: fasadai, stogai, trinkelės ir kitos lauko dangos, stiliai. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/isore`. Testai: `npm run test:isore` (sąrašas `tests/sritys.json` + visi `tests/isore-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-isore.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 – pradėta** (šaka `darbas/isore`, nuo E0 commit'o 430b6ae). Perskaityta: `KOMANDA.md`, `KELIONE.md`, `ARCHITEKTURA-v2-moduliai.txt` (Modulis C), `docs/reports/modulis-c.md`, savo failai.
- **Kodo kol kas nekeista.** Laukiu paieškos chatų CSV (stulpeliai: sritis, pavadinimas, gamintojas, matmenys, spalva/variantai, kaina €, nuoroda, data, patikrinta). Repo jų nėra (yra tik `data/katalogas/pavyzdys*.csv`). Be jų gaminių nerašysiu – KOMANDA 7 sk.: kainų ir matmenų neišgalvoti.
- **Trinkelių kaina – kas surasta (sprendimas laukia CSV šaltinių):**
  - Sąmata dabar (E8, `site-prices.js` → `prices-site.js`): DNG-01 betoninės trinkelės 12 + 15 = **27 €/m²** (medžiaga + klojimas, šaltinis vienas – paslaugos.lt, Betono Mozaikos Prizma 6 cm) **plius** DNG-02 pagrindas 15 + 10 = **25 €/m²** → įrengta danga ≈ 52 €/m².
  - Architekto dokumentas ir `prices-sheet.js` APL-03: 40 + 25 = **65 €/m²**; `prices.js` APL-03: 22 + 20 = **42 €/m²** (senas įvertis).
  - Išvada kol kas: 27 ir 65 – ne tas pats dalykas (27 be pagrindo, 65 – su juo), tikras palyginimas: 52 prieš 65 €/m², ir 27 turi tik vieną šaltinį. DNG-03 (klinkeris / granitas, 40 + 25) pažymėtas „Reikia patikrinti“. Galutinę kainą nustatysiu pagal ≥ 2 parduotuvių / klojėjų kainas iš CSV; kainynas (`prices-site.js`) – K failas, todėl pokytį siūlysiu prašymu K.
- **Planas (kai bus CSV):** 1) gaminių duomenys `data/isore/*.json` + `app/js/isore-gaminiai.js` (fasado apdaila, stogo dangos ir formos, trinkelės ir kitos lauko dangos; variantai, kainos, šaltinis, data, „patikrinta“); 2) stogo formos ir dangos keitimas iš daikto skydelio (dukart paspaudus), fasado zonos – kai P duos skydelio API; 3) trinkelių kainos sutvarkymas; 4) testai `tests/isore-*.js`, `npm run test:isore`.

## Prašymai

- → P: kai pradėsiu rašyti `app/js/isore-gaminiai.js`, reikės `<script>` žymos `app/index.html` (po `core/facade.js`, prieš `facade-ui.js`). Parašysiu atskirą prašymą su commit'u, kai failas bus paruoštas.
- → P: daikto skydelio API (dukart paspaudus): kaip registruoti stogo ir fasado zonos skydelį (`ui-item.js`, `e-view.js`, `f-edit.js`), kokia sąsaja sieja pasirinktą 3D objektą su stogu (`N.Core.roofs` id) ir fasado zona (`wallProps` raktas + vaidmuo main/accent/gable/plinth). Kol nėra – stogo ir fasado keitimas lieka išorės skydelyje (`roofui.js`, `facade-ui.js`).
- → K: (parengsiu, kai bus CSV) trinkelių / lauko dangų kainų pataisymas `prices-site.js` (DNG-01…05) pagal šaltinius.
