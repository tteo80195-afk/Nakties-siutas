# STATYBININKAS (e1228) – būsena

Šaka `darbas/e1228-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**Padaryta – visos 6 užduotys**
1. Inžinerijos lapai (36617945, 5d13b20b): 6 lapai aukštui + 4 schemos; `statyb-lapai` 1073/1073, 29 šablonai, mastelis PDF 0,000 mm. Bendrame A4 dokumente tyliai dingdavo rozečių lapas (7 namai) – ištaisyta.
2. Normos su formule, dydžiais, riba ir punktu (342d16ec): `statyb-normu-skaiciavimai` 4374/4374. „Iš dalies“: miegamųjų langai 1:8, o STR 2.02.09 iki 2026-12-31 prašo 1:6.
3. Vienas skaičius lange, sąmatoje, PDF, CSV (342d16ec): 1244/1244, 29 šablonai, skirtumas 0.
4. Trys namai ranka (8aba3d07, `docs/reports/statyb-ranka.md`): 62 iš 63 dydžių ≤ 2 % (didžiausias 1,42 %); vienas 3,1 % – `takeoff.js`, žr. → P.
5. Statybos eiga (342d16ec): etapų kortelės „Brigadai“ – darbai, įrankiai, žmonės, valandos, patikros prieš uždengiant; lange, PDF, CSV.
6. Mazgai iš tikrų sluoksnių MZ-1…4 (56a58ea2, 5d13b20b): `statyb-mazgai` 4440/4440, storio nuokrypis 0,000 mm. A4 dokumente lango mazgo nebuvo nė viename name – ištaisyta.
7. Pastogės ortakiai: `pusantro-160` 12 ruožų ėjo žemiau lubų (ir bazėje) – ištaisyta; `mep-3d` 29/29, 0 kolizijų (leisti dalimis, visas > 10 min.). Sąmata: 4 šablonai, iki −22,56 €, įrašyta golden. Taip pat: „Patikrinkite prieš užsakydami“ (ko nėra sąmatoje), EN vertimai, mokėjimų suapvalinimas rodomas.
8. R21, R23, R24 (733331c5), `statyb-pdf` 5/69 → 85/85: paprastoje versijoje PDF pirmas siūlomas klientui, pilnas lieka; ant poraštės ar už lapo 0 tekstų; A++ namų mazguose raudonų įspėjimų 58 → 0 (nuostolis jau įskaičiuotas), neapšiltintam namui įspėjimas lieka.
9. Lapai peržiūrėti kaip meistro, `seimos-100` ir `su-rusiu` (06241092), `statyb-meistras` 306/349 → 349/349, 29 šablonai: naujas lapas „Taškų vietos“ (3446 taškai, mm nuo sienų); rozetės sienų sandūroje 53 → 0, durų ar lango angoje 14 → 0; kabelių trasos nebeina už namo, yra kabelių stovas; stovų schemoje visi išvadai ir rūsio siurblinė; šachtos ir šildymo magistralės skersmenys; patalpų pavadinimai visuose planuose. Sąmata: 27 šablonai, −41…+40 €, `miesto-3` +819 € (golden įrašas).
10. Dar 4 namai kaip meistro – `miesto-3`, `vila-220`, `pusantro-160`, `dvibutis` (2f13ac44, 0f98d5aa); naujas `statyb-angos-trasos` 156/291 → 291/291, 29 šablonai: stovas, ortakių šachta, rekuperatorius ar lauko čiaupas prieš langą ar duris 28 šablonuose → 0; `vila-220` 2 aukštas buvo be ortakių ir be pranešimo; stovų schemoje prietaisai prie kito stovo nei plane 21 → 0; `dvibutis` vandens įvadas buvo 2 aukšto sienoje; nuotekų vamzdžių 941 → 858 m (jungiama į esantį vamzdį); žiniaraščio metrai nuo plano trasų skyrėsi 2–14 % → 0; A4 schemų mažiausia raidė 1,13 → ≥ 1,5 mm. Sąmata: `vila-220` +1 404 €, `barn-15` −726 €, kiti mažiau kaip ±250 € (trys golden įrašai).
**Krinta ne nuo mano pakeitimų** (tas pats prieš juos) – `kokybe-statybininkas` 13/14; `leidimo-zip` 0/2; `test:core` MAT-CEIL-GK; `tikslumas-energija` 17/20; `regresija-t3` 52/53; `tikslumas-determinizmas` 18; `misija` 1; `scenarijai` 6 iš 8; `modulis-a` 1 (paletės kaina „null“); `tikslumas-invariantai` 4 seni radiniai, o viena mutacija pagaunama ne kiekvieną kartą (ir be mano pakeitimų).

**Nepatikrinta** – kainos; magistralės skersmuo skaičiuotas su 0,7 m/s (prielaida), jos trasos ir rūsio stovo vėdinimo vietos modelyje nėra (lape parašyta „tikslinama“); laikantys elementai; trasų ilgiai statyboje; grunto λ 2,0, grindų pataisa 0,6 ir stogo daugiklis 1,1 (prielaidos); įrankių sąrašas – įprasta praktika; normų punktai skaityti teisės aktų veidrodyje, ne e-tar.lt.

**Prašymai**
- → P, VIDUS (pakeista koordinatoriaus pavedimu): `export.js` – PDF numatytasis pagal versiją, visos mazgo pastabos; `details.js` – rami pastaba vietoj raudonos, kai namas atitinka klasę. → APLINKA: `tikslumas-determinizmas` – kiemo kiekiai (DNG-05, LAP-01, DET-KAB-01) priklauso nuo kambarių eilės, iki 946 €.
- → P: po suliejimo paleisti `tools/sablonai-kainos.js` – dėl mano trasų kortelių kainos nuo sąmatos skiriasi iki 0,42 % (barn-15; riba 0,5 %). `core/takeoff.js` pamatų ilgis su rūsiu 21,9 m, ranka 22,6 m (laisvas ilgis minus ašinis).
- → KAINOS: `schedule.js:674, 683` etapų vertės apvalinamos atskirai – suma nuo sąmatos skiriasi iki 2,7 €. Mano lange, eigoje ir mokėjimuose apvalinama kartu (≤ 0,5 €, 29 šablonai); jūsų skydelyje skirtumas liko.
- → KAINOS: GRI-01 be betono pagrindo 100 mm ir smėlio 200 mm; nėra rūsio sienų pado; PAM-02 betonas 0,13 m³/m², sluoksnis 250 mm; SIE-06 blokeliai 11,5 cm, siena 20,5 cm; PAM-06 XPS 15 cm (U 0,173), reikia 24 cm; `simui.js:38` – parodžius kainas trukmė 285 → 275 d.
- → KOKYBĖ: `kokybe-statybininkas` S1 grindis ir pamatus skaityti iš `N.Statyb.constructions(p).floor / found`; `leidimo-zip` tikisi 8 failų, yra 13 (kitos sąlygos geros); `tikslumas-energija`, `energija-patikra` turi seną grindų U 0,105. → APDAILA: MAT-CEIL-GK `#fffffe` ≠ `#fbfbf9`.
