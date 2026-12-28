# IŠORĖ (e1228) – šaka darbas/e1228-isore (atnaujinta 10:27 UTC)
## Padaryta (testas prieš → po, commit)
- K2 šlaito PDF fasadai 7/13 → 13/13 `628012da`; K4 02 kraigas 1/2 → 2/2; KD lietvamzdžiai 281 → 282/282 `f691bd30`; z-fighting 0/5 → 5/5 `4c3ebf26`; virš stogo 43 šablonai → 0 `9afea58e`.
- Paslėpti šablonai: 11 iš 12 grąžinti pataisyti; lieka `inf-1a-1r-2m-01` (68 m² su rūsio garažu, kambariai 5–6 m²). Kainos 322/322.
- Aruodo 19: kraigas 74° → 47° `be7113df`, piramidė 36° → 40° `0f62ec9d`.
- 3D: spustelėjus langą pažymimas langas, ne siena už jo (0/4 → 4/4) `4dcc520a`.
- R4 keturšlaitis nebeperdažo sienų (2/4 → 4/4); kaimyno įvažiavimas neina per sklypą (85 → 0 trikampių); R15 28 šablonų pavadinimai pagal tikrą formą (28 → 0); R34 2D užrašai (0/1 → 1/1).
- Įlietas `naktis-cedreo` (`cee29d2f`): etalonai 29/29; `mansarda-130` mano 1 m skirtumo nebėra.
- R23: kliento PDF (`pdf-client.js`) 3 projektai, 24 psl. – užlipimų 0.
## Aruodo patikra (matuoklis nepakeistas)
- 44 namai po pakeitimų: A 94,7 % (bazė `851c9394` 94,6 %); 19 79,6 → 86,4 (su piramide 90,7). Jautrūs namai ant galutinio kodo lygūs bazei; 23 93,5/96,4 svyruoja ir su baziniu kodu.
- Lyginant su `c5db4b13`, 7 namai žemiau jau bazėje (07 15 16 17 20 33 34) – „nė vienas nenukrito“ prieš tą tašką NEPASIEKTA.
## Liko / nepatikrinta
- Silpni namai 33, 39, 44, 16, 38: dauguma klaidų – matuoklio spustelėjimai (žr. KOKYBĖ); R5, R36 nedaryta.
- Derinių su < 5 šablonų 19 iš 36 (2 rūsiai, 3 aukštai) – reikia viešų projektų duomenų.
- `test:core` MEDŽIAGOS 1/22202 (MAT-CEIL-GK) krenta ir be mano pakeitimų; šlaite be rūsio pilkas pamato užpildas neberodomas po konsole.
## Prašymai
- SKUBU → STATYBININKAS: po `4aa4a425` 61 iš 293 šablonų rodo „Energinė klasė A+ – reikia A++“: `norms.js` Henv > HenvA vos 0,07–0,43 W/K (pvz. g-1-0-2-2 54,71 > 54,64). Dėl to `isore-virs-stogo` 16/16 → 13/16 (3 atkurti šablonai).
- → STATYBININKAS: `drawings.js` fasaduose atidengtas rūsys kaip `pdf-client.js elevSVG`; R23 normų lentelė ant poraštės – `pdf-pp.js`.
- → PAGRINDINIS: z-fighting `b-build.js`/`b2-struct.js` (plokštė×cokolis, juosta×laiptai, sija×siena); 37 kubeliai = `slab:1` kampas ties (−100; 950), 288–305 cm; `app.js` ~1990 kortelė rūsį skaičiuoja kaip aukštą (R15 „2 aukšt.“); 34 namas 97,4 → 80,5 % (lubos, laiptai).
- → KOKYBĖ: `kokybe-aruodo-kopija.js` `pickMainRoof` be `v._ndc` poslinkio (su pataisa 15 92→100, 16 89,9→97,6, 38 94,9→97,2, 39 92→95,9); carport pusę imti iš `features[].wall`; `kokybe-kritika-k1` pirmas šablonas tikrina tik 1 aukštą.
