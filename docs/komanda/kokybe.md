# KOKYBĖ – automatiniai elgsenos testai (šaka `darbas/kokybe`; ataskaita `docs/reports/kokybe.md`)

**Būsena (2026-12-21):** 6 testai `tests/kokybe-*.js` + `tests/kokybe/run.js` (greitai 2 min 45 s); žalias tik golden 16/16. Kitų sričių failų nekeista.
- → P: `package.json` `"test:kokybe": "node tests/kokybe/run.js"`, `tests/sritys.json` `"kokybe": []` (pilnam: `npm run test:kokybe` = greita, `node tools/test-sritis.js kokybe` = visi).
- → P: V1 kiauros sienos šalia durų – `parts3d/e-view.js` `walkData()` `at.L` → `at.o.w` (visi šablonai); V2 veikėjas už sienos; V3 maršrutas krenta į laiptų angą; U laiptais nenulipama (`miesto-3`).
- → P: K1 laukas / tempimas išveda kambarį už sklypo (`apsaugos.js`, `plan2d.js`); K2 `norms.js` `siteReg()` ~735 `-1e6` visoms kraštinėms → visur „−9 m“.
- → P: normų įspėjimai šablonuose ir „Greitame name“ (K3/B1/P1: `str-span`, `str-bigopen`, `width`, `area`…); fuzz: 11/15 absurdų priimta, 9 be pranešimo (A3–A7, durys 5 m).
- → P: z-fighting – angos rėmas / palangė ↔ sienos angos plokštuma (`b-build.js` ~554); geometrijų nutekėjimas +~64 kas šablonų ratą; three.js „deprecated“ įspėjimas.
- → I: baldai per stogą (B2) – spintos, dušai, lovos iki +193 cm (`vienslaitis-100`, mansardos); sofa per sieną priimama (A9, `furncheck.js`).
- → X: `inf-2a-0r-3m-06` – kambariai be stogo ir perdangos virš jų (L1).
- → K: neįmanomam namui kaina skaičiuojama (11/15 fuzz atvejų) – rodyti „Kaina – pataisius klaidas“.
