# Kada produktas baigtas

**Produktas galutinis, kai visi žalia.**

Pildo KOKYBĖ (Q) po kiekvieno P suliejimo, tik iš to paleidimo rezultatų (testai `tests/kokybe-*.js`, ataskaita `docs/reports/kokybe.md`). Būsena: ✅ žalia · ❌ raudona · ⚠️ mano testas žalias, bet kritikas mato klaidų · ⏳ laukia (testas dar vyksta) · ➖ nepatikrinta.

| # | Kriterijus | Riba | Dabar | Būsena | Commit | Data | Testas |
|---|---|---|---|---|---|---|---|
| 1 | Kiaurai sienas su durimis (V1) | 0 % | **0,9 %** (25 / 2908 bandymų, 20 / 108 šablonų; ab04 – visuose) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-vaikscioti` (1, kas 3-ias šablonas) |
| 2 | Slaptos durys teisingoje vietoje (N1) | 100 % | 50 / 50 bandymų teisingai (3–15 m² kambariai su vidaus kaimynu, 6 šablonai); pasiekiamumo teste 8 / 8; kritikas mato 12 % klaidų (564 / 4683) – platesnė imtis, mano testas jų dar neatkartoja | ⚠️ | 2276bd5 | 2026-12-21 | `kokybe-kritika31` (N1), `kokybe-pasiekiamumas` (2) |
| 2a | Pro atidarytas slaptas duris įeinama (N2) | 100 % | atidarius įeinama **273 / 320 (85 %)**; uždarius slaptas kambarys vis tiek pasiekiamas kitomis (įprastomis) durimis 250 / 320 – `N.Slaptas.apply` paverčia slaptomis tik vienas duris; kritikas: 66 / 118 | ❌ | 2276bd5 | 2026-12-21 | `kokybe-pasiekiamumas` (2, VISI) |
| 3 | Trečiu asmeniu veikėjas nematomas (V2 / N4) | 0 % padėčių | **11,3 %** kadrų (1374 / 12144; 108 šablonų – prieškambariai, koridoriai, WC, sandėliukai); kritikas: 13 % ankštose vietose | ❌ | 2276bd5 | 2026-12-21 | `kokybe-vaikscioti` (3) |
| 4 | „Spustelėk ir eik“ nesėkmės (V3) | 0 | **295 / 798** maršrutų (37 %), 67 / 108 šablonų – stringa prie baldų (V4 kliūtys, maršrutas jų neaplenkia); be to pro 80 cm duris nepraeinama 280 / 2897 (9,7 %) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-vaikscioti` (2, 5) |
| 5 | Kiaurai baldų / laiptų šonų / tvorų | 0 % | baldai **0 / 2931** bandymų ✅; į laiptų angą iš šono **68 / 85 (80 %)**, įkrentama 1,4–2,9 m; pro tvorą **486 / 486 (100 %)** – 54 šablonai | ❌ | 2276bd5 | 2026-12-21 | `kokybe-kliutys` (VISI) |
| 5a | Kiekvienas kambarys pasiekiamas pėsčiomis nuo įėjimo (su baldais) | 0 nepasiekiamų | **838 / 4683 kambarių (17,9 %)**, 236 / 323 šablonų; tik dėl baldų 200 (I), ir be baldų 638 (P: daug 2–3 a. – U laiptai, angos sienose su keliais kambariais); pagal tipą: vonios 229, miegamieji 156, drabužinės 95, sandėliukai 95, vaikų 86; kritikas: 296 / 4048 (mano paieška griežtesnė – tikras `_collide`, 25 cm figūros spindulys, 15 cm žingsnis) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-pasiekiamumas` (VISI) |
| 6 | Visi 323 šablonai: konsolės klaidos / įspėjimai / baldai per stogą | 0 / 0 / 0 | klaidų 0; įspėjimų 188 (`QuotaExceededError` 3D miniatiūros) + three.js „deprecated“; baldai per stogą 58 / 323 šablonų; normų įspėjimai 10 / 323 | ❌ | 2276bd5 | 2026-12-21 | `kokybe-sablonai` (VISI) |
| 7a | Greitas namas be normų įspėjimų (P1) | 0 | 30 / 30 derinių su įspėjimais (`width` ×53, `str-span` ×39, `area` ×27) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-ribos` (C) |
| 7 | Durni dizainai (fuzz ≥ 500): atmesti su paaiškinimu, 0 € įkainota | 100 % / 0 | 500 atvejų: priimta ir įkainota 241 (48 %), be paaiškinimo 152 (30 %), lūžimų 0 | ❌ | 2276bd5 | 2026-12-21 | `kokybe-fuzz 33 500` |
| 8 | Siena už sklypo | 0 | šablonuose 0 / 323; tempimas pele – 0 (ištaisyta); laukas „Plotis“ 45 / 60 m, „Ilgis“ 200 m, X −50 m – **už sklypo** (4 šablonai); K2 atstumai – ištaisyta | ❌ | 2276bd5 | 2026-12-21 | `kokybe-ribos`, `kokybe-sablonai` (c) |
| 9 | Visi laiptų tipai: matomi iš viršaus ir 0 įstrigimų | 0 | tiesūs, L, sraigtiniai, į rūsį – aukštyn / žemyn OK; **U (`miesto-3`) – įstringama aikštelėje 1,81 m, neužlipama** (anksčiau – nenulipama); tiesiuose lipant trečiu asmeniu veikėjas nematomas; iš viršaus – kadras `4-laiptai-is-virsaus` (pakopos matomos) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-vaikscioti` (4), kadrai |
| 10 | Z-fighting detektorius | 0 plokštumų | 108 / 108 tikrintų šablonų (angų rėmai ↔ sienos angos plokštumos) | ❌ | 2276bd5 | 2026-12-21 | `kokybe-sablonai` (g) |
| 10a | Kolonos nestovi ant baldų / durų angose | 0 | per baldus 32 / 193 kolonų, durų angose 12 / 193 | ❌ | 2276bd5 | 2026-12-21 | `kokybe-kolonos` |
| 11 | FPS ≥ 60 vidutiniame, ≥ 30 silpname (tikras GPU) | ≥ 60 / ≥ 30 | **nepatikrinta** – konteineryje tik programinis GPU (SwiftShader 2–7 FPS); be GPU matuojama: draw calls 520–609 ✅, trikampiai ≤ 186 k ✅, JS 242 MB ✅; CPU dalis silpname ×4 – 24–39 ms (> 16 ❌); **nutekėjimas** 1356 → 1444 → 1757 geometrijų per 3 ratus ❌ | ➖ | 2276bd5 | 2026-12-21 | `kokybe-nasumas` |
| 12 | Telefonas 390 px: skydeliai nedengia 3D | ≥ 60 % 3D matoma | OK 7 / 7 (telefonas ir planšetė 1024 px) | ✅ | 2276bd5 | 2026-12-21 | `kokybe-telefonas` |
| 13 | Etalonai 10 / 10 išlieka ≥ 95 % / ≥ 90 % | 10 / 10 | **10 / 10** (93,5–99,3 %, vidurkis ~96 %; `p-etalonai-10` OK 40 / 40) | ✅ | 2276bd5 | 2026-12-21 | `tests/p-etalonai-10.js` (P) |
| 14 | Grafika: vidaus šešėliai / figūra su rankomis ir kojomis / ėjimo ir lipimo animacija / žolė ne vienspalvė | taip ×4 | šešėliai viduje – silpni (po stalu matyti); figūra su rankomis ir kojomis – **taip**; animacija – nepatikrinta kadru; žolė – **ne** (vienspalvė su kuokštais) | ❌ | 2276bd5 | 2026-12-21 | `docs/reports/kadrai/2026-12-21-2276bd5-po/` |
| 15 | Namas su slaptu kambariu nuo nulio iš pirmo karto; kelionės žingsniai ≥ 8 / 10 | taip / ≥ 8 | (pildo kritikas) | | | | koordinatorius |
