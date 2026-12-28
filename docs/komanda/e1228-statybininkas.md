# STATYBININKAS (e1228) – būsena

Šaka `darbas/e1228-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**Padaryta – visos 6 užduotys**
1. Inžinerijos lapai (36617945, 5d13b20b): 5 planai aukštui + 4 schemos; `statyb-lapai` 1030/1030, 29 šablonai, mastelis PDF 0,000 mm. Bendrame A4 dokumente tyliai dingdavo rozečių lapas (7 namai) – ištaisyta.
2. Normos su formule, dydžiais, riba ir punktu (342d16ec): `statyb-normu-skaiciavimai` 4374/4374. „Iš dalies“: miegamųjų langai 1:8, o STR 2.02.09 iki 2026-12-31 prašo 1:6.
3. Vienas skaičius lange, sąmatoje, PDF, CSV (342d16ec): 1244/1244, 29 šablonai, skirtumas 0.
4. Trys namai ranka (8aba3d07, `docs/reports/statyb-ranka.md`): 62 iš 63 dydžių ≤ 2 % (didžiausias 1,42 %); vienas 3,1 % – `takeoff.js`, žr. → P.
5. Statybos eiga (342d16ec): etapų kortelės „Brigadai“ – darbai, įrankiai, žmonės, valandos, patikros prieš uždengiant; lange, PDF, CSV.
6. Mazgai iš tikrų sluoksnių MZ-1…4 (56a58ea2, 5d13b20b): `statyb-mazgai` 4440/4440, storio nuokrypis 0,000 mm. A4 dokumente lango mazgo nebuvo nė viename name – ištaisyta.
7. Pastogės ortakiai: `pusantro-160` 12 ruožų ėjo žemiau lubų (ir bazėje) – ištaisyta; `mep-3d` 29/29, 0 kolizijų (leisti dalimis, visas > 10 min.). Sąmata: 4 šablonai, iki −22,56 €, įrašyta golden.
Taip pat: „Patikrinkite prieš užsakydami“ (ko nėra sąmatoje), EN vertimai, mokėjimų suapvalinimas rodomas.

**Krinta (priežastis ne mano failuose, ribų nekeičiau)** – `statyb-eiga` 1, `statyb-mokejimai` 1 (KAINOS, žr. žemiau); `kokybe-statybininkas` 13/14; `leidimo-zip` 0/2; `test:core` MAT-CEIL-GK.

**Nepatikrinta** – kainos; laikantys elementai; trasų ilgiai statyboje; grunto λ 2,0, grindų pataisa 0,6 ir stogo daugiklis 1,1 (prielaidos); įrankių sąrašas – įprasta praktika; normų punktai skaityti teisės aktų veidrodyje, ne e-tar.lt.

**Prašymai**
- → P: `core/takeoff.js` pamatų ilgis su rūsiu 21,9 m, ranka 22,6 m (laisvas ilgis minus ašinis).
- → KAINOS: `schedule.js:674, 683` etapų vertės apvalinamos iki euro – suma nuo sąmatos skiriasi iki 2,91 € (seimos-100 1,73 €). Kopijoje su centais liko 0,03 €; dar 1–3 centai lieka apvalinant kiekvieną mokėjimą (`:169`), juos turi sugerti paskutinis.
- → KAINOS: GRI-01 be betono pagrindo 100 mm ir smėlio 200 mm; nėra rūsio sienų pado; PAM-02 betonas 0,13 m³/m², sluoksnis 250 mm; SIE-06 blokeliai 11,5 cm, siena 20,5 cm; PAM-06 XPS 15 cm (U 0,173), reikia 24 cm; `simui.js:38` – parodžius kainas trukmė 285 → 275 d.
- → KOKYBĖ: `kokybe-statybininkas` S1 grindis ir pamatus skaityti iš `N.Statyb.constructions(p).floor / found`; `leidimo-zip` tikisi 8 failų, yra 13 (kitos sąlygos geros); `tikslumas-energija`, `energija-patikra` turi seną grindų U 0,105. → APDAILA: MAT-CEIL-GK `#fffffe` ≠ `#fbfbf9`.
