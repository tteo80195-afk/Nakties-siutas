# T26: pamatai tik po laikančiomis sienomis

Sugeneruota: 2026-12-14 09:52 · `node tests/pamatai-laikancios.js` · visi 30 šablonai su juostiniais pamatais (PAM-01).

**Rezultatas: 30/30, konsolės klaidų 58.**

Taisyklė (`N.isBearingWall`, model.js): pamatas – po išorine siena, po siena, pažymėta laikančia (`bearing: true` arba `kind: 'bearing'`), ir po vidine siena, ne plonesne kaip 15 cm (mūrinė). Lengvos pertvaros (< 15 cm, numatytoji 12 cm) stovi ant grindų plokštės. Taikoma pamatų planui, pjūviams, DXF (tie patys brėžinio primityvai), sąmatai (PAM-01 / PAM-03 kiekis) ir medžiagų žiniaraščiui. 3D pamatų po vidinėmis sienomis nebraižo (tik cokolis po išorinėmis) – keisti nereikėjo.

Medžiagos: pamatų gilinimo iki įšalo / pakopų priedas (antra PAM-01 eilutė su daugikliu) anksčiau žiniaraštyje skaičiuotas kaip pilnas pamatas (daugiklis neįvertintas) – dabar betonas, armatūra ir klojiniai dauginami iš daugiklio.

| Šablonas | Išorinis perimetras, m | Laikančios vidinės, m | Visos vidinės, m | Pamatų plane, m | Po pertvaromis (planas / pjūviai) | PAM-01, m | PAM-01 klojiniai, m² | Buvo (sena formulė), m² | Visi klojiniai (su rūsio sienomis ir kt.), m² |
|---|---|---|---|---|---|---|---|---|---|
| cabin-40 | 32.8 | 0 | 17.8 | 32.8 | 0 / 0 iš 3 | 32.8 | 83.3 | 160 | 83.3 |
| jaukus-80 | 44 | 0 | 34.8 | 44 | 0 / 0 iš 3 | 44 | 112 | 224.2 | 112 |
| seimos-100 | 49.2 | 0 | 48.1 | 49.2 | 0 / 0 iš 3 | 49.2 | 125 | 258.8 | 125 |
| su-garazu-120 | 55.6 | 0 | 52.9 | 55.6 | 0 / 0 iš 4 | 55.6 | 142 | 291.2 | 142 |
| erdvus-120 | 54.4 | 0 | 54 | 54.4 | 0 / 0 iš 3 | 54.4 | 139 | 286.9 | 139 |
| l-150 | 65.2 | 0 | 64.9 | 65.2 | 0 / 0 iš 7 | 65.2 | 166 | 344 | 166 |
| su-garazu-180 | 76.8 | 0 | 85.1 | 76.8 | 0 / 0 iš 4 | 76.8 | 195 | 412.8 | 195 |
| atriumas-170 | 80.2 | 0 | 71.1 | 80.2 | 0 / 0 iš 7 | 80.2 | 204 | 415.4 | 204 |
| barn-90 | 49.2 | 0 | 41.6 | 49.2 | 0 / 0 iš 3 | 49.2 | 125 | 253.1 | 125 |
| barn-15 | 45.4 | 0 | 33.9 | 45.4 | 0 / 0 iš 3 | 45.4 | 116 | 229.6 | 116 |
| mansarda-130 | 44.4 | 0 | 30.8 | 44.4 | 0 / 0 iš 3 | 44.4 | 113 | 222.5 | 113 |
| klasika-mansarda | 44 | 0 | 34 | 44 | 0 / 0 iš 3 | 44 | 112 | 223.5 | 112 |
| kubas-160 | 42 | 0 | 28.8 | 42 | 0 / 0 iš 3 | 42 | 107 | 210.1 | 107 |
| dviaukstis-terasa | 49.2 | 0 | 42.4 | 49.2 | 0 / 0 iš 3 | 49.2 | 125 | 253.8 | 125 |
| su-rusiu | 78.4 | 0 | 36.4 | 78.4 | 0 / 0 iš 0 | 53.2 | 118 | 204.5 | 348 |
| miesto-3 | 38.4 | 0 | 23.2 | 38.4 | 0 / 0 iš 2 | 38.4 | 97.5 | 189.4 | 97.5 |
| dvibutis | 56 | 0 | 58.8 | 56 | 0 / 0 iš 3 | 56 | 143 | 298.1 | 143 |
| vila-220 | 68.4 | 0 | 58.2 | 68.4 | 0 / 0 iš 4 | 68.4 | 174 | 352.2 | 174 |
| keturslaitis-140 | 57.6 | 0 | 62.4 | 57.6 | 0 / 0 iš 3 | 57.6 | 147 | 308.4 | 147 |
| drugelis-110 | 50.8 | 0 | 44.5 | 50.8 | 0 / 0 iš 3 | 50.8 | 129 | 262.7 | 129 |
| vienslaitis-100 | 48.8 | 0 | 43.6 | 48.8 | 0 / 0 iš 3 | 48.8 | 124 | 253.1 | 124 |
| zalias-130 | 54.4 | 0 | 53.2 | 54.4 | 0 / 0 iš 3 | 54.4 | 139 | 286.2 | 139 |
| skandinaviskas-120 | 60.4 | 0 | 46.6 | 60.4 | 0 / 0 iš 5 | 60.4 | 154 | 306.8 | 154 |
| dviaukstis-180 | 57.2 | 0 | 44.4 | 57.2 | 0 / 0 iš 4 | 57.2 | 146 | 290.8 | 146 |
| kompaktiskas-110 | 36.4 | 0 | 21 | 36.4 | 0 / 0 iš 3 | 36.4 | 92.5 | 178.6 | 92.5 |
| sodyba-pirtis | 53.6 | 0 | 51.7 | 53.6 | 0 / 0 iš 3 | 53.6 | 137 | 281.3 | 137 |
| su-kabinetu-garazu | 64.4 | 0 | 50.8 | 64.4 | 0 / 0 iš 4 | 64.4 | 164 | 328.1 | 164 |
| mini-barn-60 | 39.2 | 0 | 27.9 | 39.2 | 0 / 0 iš 3 | 39.2 | 99.6 | 197 | 99.6 |
| pusantro-160 | 60 | 0 | 36.8 | 60 | 0 / 0 iš 3 | 60 | 153 | 296.4 | 153 |
| seimos-100 + laikanti 20 cm | 49.2 | 7.6 | 55.7 | 56.8 | 0 / 0 iš 3 | 56.8 | 142 | 265.5 | 142 |

## Konsolės klaidos

- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
- pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:42997/js/tarpatramis.js:73:7)
    at http://localhost:42997/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:42997/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:42997/js/drawings.js:2875:12)
    at eval (eval at evaluate (:311:30), <anonymous>:33:32)
    at UtilityScript.evaluate (<anonymous>:313:16)
    at UtilityScript.<anonymous> (<anonymous>:1:44)
