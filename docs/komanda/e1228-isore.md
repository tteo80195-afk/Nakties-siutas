# IŠORĖ (e1228) – šaka darbas/e1228-isore

## Padaryta
- K2 namai šlaite (41, 45), PDF fasadai: atidengtas apatinis aukštas + tikra žemės linija – `628012da`, `isore-fasadas-slaitas` 7/13 → 13/13. Kadrai `kadrai/isore/k2-*`.
- K4 02 kraigas „skersai“: jau taisyta `44d0c92b`; `kritika-stogo-kraigas` 1/2 → 2/2, kadrai `k4-02-*` (`851c9394`).
- KD lietvamzdis prieš langą: `f691bd30`, `isore-lietvamzdziai` 281/282 → 282/282 šablonų; golden 29/29.
- 10 z-fighting (kaimynų parapetas, apvadai × kampinės lentos): `4c3ebf26`, `isore-zfight-isore` 0/5 → 5/5.

- KS: virš stogo kyšojo 43/264 šablonų (pastogės durų varčios prie šlaito, 1 langas po šlaitu) → 0 (visi 264 perleisti); `isore-virs-stogo` 2/5 → 13/13. Golden `mansarda-130` ELE-40 −1 m (`golden-changes.md`).
- BAIGTA 24: 8 iš 12 paslėptų šablonų grąžinti (0 įspėjimų, niekas nekyšo); galerijoje 0 → 8.

## Daroma
- Silpni namai (4 užd.).

## Liko
- Silpni namai 33, 19, 39, 44, 16, 38; 37 kubeliai. 4 paslėpti: `inf-1a-1r-2m-01` (kambariai 5–6 m²), `inf-3a-0r-4m-01/02` (siena be atramos ~11,5 m), `inf-ma-0r-1m-02` (sraigtiniai laiptai kerta sieną).

## Nepatikrinta
- Šlaite be rūsio: žemutinės pusės pamato pilkas užpildas neberodomas, kai atidengtas apatinis aukštas (po konsole jis buvo klaidingas). `test:core` MEDŽIAGOS 1/22202 (MAT-CEIL-GK) krenta ir be mano pakeitimų.

## Prašymai
- → STATYBININKAS: `drawings.js` fasadų lapai – tas pats atidengtas rūsys kaip `pdf-client.js N.PdfClient.elevSVG` (dabar pilkas pamatas jį uždengia).
- → PAGRINDINIS: `b-build.js`/`b2-struct.js` sutampančios plokštumos plokštė×cokolis (10/30), ×juosta (8), juosta×laiptai (8), sija×siena (5).
- → KOKYBĖ: lietvamzdžių testas atkurtas kaip `tests/isore-lietvamzdziai.js`; `kokybe-kritika-k1` pirmas atidarytas šablonas rodo tik 1 aukštą – jo pažeidimų (S) nemato.
