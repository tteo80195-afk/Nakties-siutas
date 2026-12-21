# KOKYBĖ (Q) – elgsenos testai (`darbas/kokybe`; ataskaita `docs/reports/kokybe.md`, kriterijai `docs/BAIGTA.md`, kadrai `docs/reports/kadrai/`)

**Būsena (2026-12-21, bazė naktis-cedreo 2276bd5):** 10 testų `tests/kokybe-*.js` (+ `tests/kokybe/run.js` greitai, `tests/kokybe/kadrai.js` kadrai); programos kodo nekeičiu.
- → P: fuzz 500: 241 priimta (48 %), 152 be pranešimo (30 %) (kambarys ant kambario, rūsys be laiptų, laiptai į niekur, slaptas rūsys, nuovaža be vartų, sofa per sieną, 5 m durys; ištaisyta: ore, langas ant lango, už sklypo); kybantis 2 a. priimtas; 0 m² ištrinamas tyliai; K1 laukas / tempimas už sklypo; K2 `norms.js siteReg` „−9 m“ visoms pusėms.
- → K: neįmanomam namui kaina skaičiuojama (fuzz 241/500 įkainota, kybantis 2 a. 241 668 €) – rodyti „Kaina – pataisius klaidas“.
- → P: 638/4683 kambarių nepasiekiami ir be baldų (U laiptais `miesto-3` neužlipama – įstringama aikštelėje; angos sienose su keliais kambariais); į laiptų angą iš šono 68/85; pro tvorą 486/486; V2 veikėjas nematomas 11,3 % kadrų; V3 „spustelėk ir eik“ 295/798 (37 %) stringa prie baldų; pro duris nepraeinama 9,7 %; V1 liko 25/2908 (0,9 %); N2 – slaptomis tampa tik vienos durys (250/320 slaptų kambarių pasiekiami įprastomis).
- → P: geometrijų nutekėjimas 1356 → 1444 → 1757 per 3 šablonų ratus (3D `dispose`); z-fighting – langų / durų angų rėmai ↔ sienos angos plokštumos visuose šablonuose (`b-build.js` ~554; → A, jei palangė `apdaila-3d.js`).
- → P: kolonos iš tarpatramio pataisų per baldus 32/193 (valgomojo stalai, automobiliai), durų angose 12/193 (`tarpatramis.js`); veikėjas atsiranda baldo viduje (`setCamType(tipas, taškas)`); `photo.js:219` QuotaExceededError (3D miniatiūros `localStorage`, 188 per 323 šablonus; ta pati kvota – automatinis išsaugojimas `storage.js`, gali tyliai nepavykti); three.js „deprecated“ įspėjimas.
- → P: katgfx 100 k prekių 405 ms > 300 ms (`katgfx/core.js` – KOMANDA: nepaskirta → P).
- → I: baldai per stogą 58/323 šablonų (dušai mansardose +6…+27 cm, veidrodžiai +18…+20 cm, B2); lova `g-1-0-6-1` per sieną; 200 kambarių nepasiekiami tik dėl baldų (vonios, drabužinės, 2 a. miegamieji – palikti ≥ 60 cm praėjimą nuo durų, `autofurnish.js`).
- → X: trikampis namas – stogo nėra nė vienu iš 9 tipų (`roofgeo.js` 0 plokštumų).
- → A: (žr. P z-fighting – jei palangė / staktos A).
- → P: **NESKELBTI (9be7c18): sraigtiniais laiptais nebeužlipama** (`inf-ma-0r-1m-02` – įstringama 1,94 m; 2276bd5 – OK); tikėtina 8f63985 / e8615a5 (laiptų angos kolizija, „užeinama į aikštelę“). Dėl to nepasiekiamų kambarių 838 → 1646 (ištisi aukštai 928).
