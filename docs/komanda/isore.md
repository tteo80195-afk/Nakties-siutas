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

- **2026-12-19 – 1 užduotis (stogų formos): padaryta.** `data/isore/stogai-formos.json` – 13 formų: dvišlaitis, keturšlaitis, pusvalminis, vienšlaitis, barnhouse, drugelis, mansardinis, dvišlaitis su kukulėmis, su skersiniu frontonu (L/T/U), kombinuotas L/T, plokščias (neeksploatuojamas / eksploatuojamas / žalias). Forma = esamo variklio (`roofgeo.js`) nustatymų rinkinys; nuolydžių ribos imamos iš `N.RoofGeo.pitchRange`, ne dubliuojamos. Generatorius `tools/isore-gen.js` → `app/js/isore-data.js` (`N.ISORE_DATA`); logika `app/js/isore-stogai.js` (`N.Isore.roofs`: `forms`, `planShape`, `suitable`, `currentForm`, `applyForm`). Testas `tests/isore-stogai.js`: 29 šablonų × tinkamos formos = 311 atvejų, visi su stogu ir visos viršutinio aukšto patalpos uždengtos; `npm run test:isore` 8/8 žalia.
  - Kol P neįdėjo `<script>` žymų, testas įkelia `isore-data.js` ir `isore-stogai.js` pats.

- **2026-12-19 – 3 užduotis (fasadų gaminiai): duomenys paruošti.** `data/isore/fasadai.json` – 82 eilutės (tinkas 10, klinkeris 14, mediena 9, termomedis 14, fibrocementas 4, akmuo 22, metalas 7, HPL 2): gamintojas, matmenys, spalvos, realus raštas (mm), kaina medžiaga / įrengimas / įrengta €/m² su šaltinio nuoroda ir data (2026-12-19); 74 patikrintos puslapyje, kitos – `verified=false` („prielaida – tikslinama“). Žaliavinis paieškos failas – `data/isore/src/fasadai-raw.json`, konvertuoja `tools/isore-import.js`. Testas `tests/isore-duomenys.js` (825 patikros: šaltinis + data kiekvienai kainai, installed = medžiaga + įrengimas, hex, ribos).
  - **Sąžiningai apie spragas:** dauguma LT parduotuvių (Senukai, kainos.lt) blokavo skaitymą (403) – tos kainos pažymėtos `verified=false`. PVM dažniausiai nenurodytas (`price.pvm = "nenurodyta"` 57 eilutėse). Darbo kainos – paslaugos.lt skelbimų intervalai (ne sąmatos). Nerasta: Sto tinkų kainos, Equitone / Trespa / Fundermax / Prefa Siding.X LT kainos, termo uosis, degta mediena (sąrašas `notFound` faile). Nepriklausomas Cedral Click Wood kainos patikrinimas buvo neįtikinamas (kainos.lt rodo kitą vienetą) – eilutė palikta, bet jos kainą laikyti orientacine.
  - Tinko, klinkerio ir akmens eilutės – tik medžiaga be šiltinimo; šiltinimas sąmatoje atskirai.

## Prašymai

- → P: į `app/index.html` pridėti `<script>` žymas: `js/isore-data.js` ir `js/isore-stogai.js` (po `js/roofgeo.js`, prieš `js/roofui.js`). Faktai: abu failai jau šakoje `darbas/isore` (commit žr. žemiau); `isore-data.js` generuojamas `node tools/isore-gen.js`. Vėliau pridėsiu `isore-gaminiai.js` – parašysiu atskirai.
- → P: daikto skydelio API (dukart paspaudus): kaip registruoti stogo ir fasado zonos skydelį (`ui-item.js`, `e-view.js`, `f-edit.js`), kokia sąsaja sieja pasirinktą 3D objektą su stogu (`N.Core.roofs` id) ir fasado zona (`wallProps` raktas + vaidmuo main/accent/gable/plinth). Kol nėra – stogo ir fasado keitimas lieka išorės skydelyje (`roofui.js`, `facade-ui.js`).
- → K: (parengsiu, kai bus CSV) trinkelių / lauko dangų kainų pataisymas `prices-site.js` (DNG-01…05) pagal šaltinius.
