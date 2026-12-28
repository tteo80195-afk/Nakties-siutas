# IŠORĖ (e1228) – šaka darbas/e1228-isore
## Padaryta
- K2 namai šlaite (41, 45), PDF fasadai: atidengtas apatinis aukštas + tikra žemės linija – `628012da`, `isore-fasadas-slaitas` 7/13 → 13/13. Kadrai `kadrai/isore/k2-*`.
- K4 02 kraigas „skersai“: jau taisyta `44d0c92b`; `kritika-stogo-kraigas` 1/2 → 2/2, kadrai `k4-02-*` (`851c9394`).
- KD lietvamzdis prieš langą: `f691bd30`, `isore-lietvamzdziai` 281/282 → 282/282 šablonų; golden 29/29.
- 10 z-fighting (kaimynų parapetas, apvadai × kampinės lentos): `4c3ebf26`, `isore-zfight-isore` 0/5 → 5/5.
- KS: virš stogo kyšojo 43/264 šablonų (pastogės durų varčios prie šlaito, 1 langas po šlaitu) → 0 (visi 264 perleisti); `isore-virs-stogo` 2/5 → 13/13. Golden `mansarda-130` ELE-40 −1 m (`golden-changes.md`).
- BAIGTA 24: 11 iš 12 paslėptų šablonų grąžinti (0 įspėjimų, niekas nekyšo), kortelių kainos 322/322; `isore-virs-stogo` 16/16. `inf-3a-0r-4m-01/02` – pridėta sija su 2 kolonomis atviroje virtuvėje-svetainėje.
- Aruodo 19: kraigas „skersai“ nebestato 74° šlaitų (47°), `isore-kraigas-adatos` 1/2 → 2/2 `be7113df`. 19 % nepamatuotas po pataisos.
- Aruodo 19: piramidė 36° → 40° `0f62ec9d` (`isore-piramide` 0/1 → 1/1).
- Aruodo bazė (prieš mano 3D pakeitimus, `851c9394`): A 94,6 % (44 namai). Vyksta pilna patikra po pakeitimų.
## Daroma
- Silpni namai: su `_ndc` pataisyta matuoklio kopija – 15 92,0 → 100 %, 16 89,9 → 97,6, 38 94,9 → 97,2, 39 92,0 → 95,9; 17 92,4 → 86,6 (matuoklis pusę spėja iš x/y, nors spec `wall: south` – programa teisi). 19 su pataisomis 79,6 → 82,9 (dar be piramidės).
## Liko
- Derinių su < 5 šablonų: 19 iš 36 (2 rūsiai, 3 aukštai) – naujų neišgalvojau, reikia viešų projektų duomenų.
- Silpni namai 33, 19, 39, 44, 16, 38; 37 kubeliai. Paslėptas lieka `inf-1a-1r-2m-01` (68 m² su rūsio garažu: kambariai 5–6 m²; platinant išauga iki 116 m² – kitas namas).
## Nepatikrinta
- Šlaite be rūsio: žemutinės pusės pamato pilkas užpildas neberodomas, kai atidengtas apatinis aukštas (po konsole jis buvo klaidingas). `test:core` MEDŽIAGOS 1/22202 (MAT-CEIL-GK) krenta ir be mano pakeitimų.
## Prašymai
- → STATYBININKAS: `drawings.js` fasadų lapai – tas pats atidengtas rūsys kaip `pdf-client.js N.PdfClient.elevSVG` (dabar pilkas pamatas jį uždengia).
- → PAGRINDINIS: `b-build.js`/`b2-struct.js` sutampančios plokštumos plokštė×cokolis (10/30), ×juosta (8), juosta×laiptai (8), sija×siena (5).
- → KOKYBĖ: `kokybe-aruodo-kopija.js` `pickMainRoof` taškus skaičiuoja be `v._ndc` poslinkio (atvertas 2D langelis) – spustelėjimai krenta į žemę, todėl portikai / carport / pergola eina atsarginiu keliu be pločio. Pataisa: `rc.setFromCamera(v._ndc(x, y, R), v.cam)`; carport pusę imti iš `features[].wall`.
- → PAGRINDINIS: 37 „kubeliai po konsole“ = 2 a. perdangos (`slab:1`) baltas kampas pro tarpą fasado apdailoje ties (−100; 950), aukštis 288–305 cm (`b-build.js`).
- → P: 34 namas 97,4 → 80,5 % (lubos < 200 cm ir siauri laiptai nebeįvedami) – ne mano sritis.
- → KOKYBĖ: lietvamzdžių testas atkurtas kaip `tests/isore-lietvamzdziai.js`; `kokybe-kritika-k1` pirmas atidarytas šablonas rodo tik 1 aukštą – jo pažeidimų (S) nemato.
