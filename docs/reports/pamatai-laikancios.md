# T26: pamatai tik po laikančiomis sienomis

Sugeneruota: 2026-12-21 10:18 · `node tests/pamatai-laikancios.js` · visi 30 šablonai su juostiniais pamatais (PAM-01).

**Rezultatas: 30/30, konsolės klaidų 0.**

Taisyklė (`N.isBearingWall`, model.js): pamatas – po išorine siena, po siena, pažymėta laikančia (`bearing: true` arba `kind: 'bearing'`), ir po vidine siena, ne plonesne kaip 15 cm (mūrinė). Lengvos pertvaros (< 15 cm, numatytoji 12 cm) stovi ant grindų plokštės. Taikoma pamatų planui, pjūviams, DXF (tie patys brėžinio primityvai), sąmatai (PAM-01 / PAM-03 kiekis) ir medžiagų žiniaraščiui. 3D pamatų po vidinėmis sienomis nebraižo (tik cokolis po išorinėmis) – keisti nereikėjo.

Medžiagos: pamatų gilinimo iki įšalo / pakopų priedas (antra PAM-01 eilutė su daugikliu) anksčiau žiniaraštyje skaičiuotas kaip pilnas pamatas (daugiklis neįvertintas) – dabar betonas, armatūra ir klojiniai dauginami iš daugiklio.

| Šablonas | Išorinis perimetras, m | Laikančios vidinės, m | Visos vidinės, m | Pamatų plane, m | Po pertvaromis (planas / pjūviai) | PAM-01, m | PAM-01 klojiniai, m² | Buvo (sena formulė), m² | Visi klojiniai (su rūsio sienomis ir kt.), m² |
|---|---|---|---|---|---|---|---|---|---|
| cabin-40 | 32.8 | 0 | 17.8 | 32.8 | 0 / 0 iš 3 | 32.8 | 83.3 | 160 | 83.3 |
| jaukus-80 | 44 | 16.4 | 34.8 | 60.4 | 0 / 0 iš 1 | 59.7 | 147 | 224.2 | 147 |
| seimos-100 | 50 | 19.2 | 48.9 | 69.2 | 0 / 0 iš 1 | 68.5 | 168 | 263 | 168 |
| su-garazu-120 | 56.4 | 18.4 | 53.7 | 74.8 | 0 / 0 iš 2 | 74.2 | 183 | 295.4 | 183 |
| erdvus-120 | 54.4 | 21 | 54 | 75.4 | 0 / 0 iš 1 | 74.7 | 183 | 286.9 | 183 |
| l-150 | 65.2 | 22.6 | 64.9 | 87.8 | 0 / 0 iš 5 | 87.1 | 214 | 344 | 214 |
| su-garazu-180 | 76.8 | 0 | 85.1 | 76.8 | 0 / 0 iš 4 | 76.8 | 195 | 412.8 | 199 |
| atriumas-170 | 80.2 | 27.8 | 71.1 | 108 | 0 / 0 iš 4 | 107.1 | 263 | 415.4 | 520 |
| barn-90 | 49.2 | 0 | 41.6 | 49.2 | 0 / 0 iš 3 | 49.2 | 125 | 253.1 | 125 |
| barn-15 | 45.4 | 16.7 | 33.9 | 62.1 | 0 / 0 iš 1 | 61.4 | 151 | 229.6 | 151 |
| mansarda-130 | 44.4 | 9.6 | 30.8 | 54 | 0 / 0 iš 2 | 53.6 | 133 | 222.5 | 133 |
| klasika-mansarda | 44 | 10 | 34 | 54 | 0 / 0 iš 2 | 53.6 | 133 | 223.5 | 133 |
| kubas-160 | 42 | 10 | 28.8 | 52 | 0 / 0 iš 2 | 51.6 | 128 | 210.1 | 244 |
| dviaukstis-terasa | 49.6 | 18.8 | 42.8 | 68.4 | 0 / 0 iš 1 | 67.7 | 166 | 255.9 | 229 |
| su-rusiu | 78.4 | 10 | 36.4 | 73.8 | 0 / 0 iš 0 | 21.9 | 55.9 | 254.2 | 287 |
| miesto-3 | 38.4 | 0 | 23.2 | 38.4 | 0 / 0 iš 2 | 38.4 | 97.5 | 189.4 | 191 |
| dvibutis | 56.4 | 18 | 61.4 | 74.4 | 0 / 0 iš 2 | 74 | 182 | 302.2 | 182 |
| vila-220 | 68.4 | 7 | 58.2 | 75.4 | 0 / 0 iš 3 | 75 | 189 | 352.2 | 434 |
| keturslaitis-140 | 57.6 | 22.4 | 62.4 | 80 | 0 / 0 iš 1 | 79.3 | 194 | 308.4 | 194 |
| drugelis-110 | 51.6 | 19.6 | 45.3 | 71.2 | 0 / 0 iš 1 | 70.5 | 173 | 266.9 | 173 |
| vienslaitis-100 | 49.6 | 19 | 44.4 | 68.6 | 0 / 0 iš 1 | 67.9 | 167 | 257.3 | 167 |
| zalias-130 | 54.4 | 21 | 53.2 | 75.4 | 0 / 0 iš 1 | 74.7 | 183 | 286.2 | 364 |
| skandinaviskas-120 | 60.4 | 20 | 46.6 | 80.4 | 0 / 0 iš 3 | 79.7 | 196 | 306.8 | 196 |
| dviaukstis-180 | 57.2 | 24.6 | 44.4 | 81.8 | 0 / 0 iš 1 | 80.7 | 197 | 290.8 | 226 |
| kompaktiskas-110 | 36.4 | 8.6 | 21 | 45 | 0 / 0 iš 2 | 44.6 | 111 | 178.6 | 111 |
| sodyba-pirtis | 53.6 | 20.4 | 51.7 | 74 | 0 / 0 iš 1 | 73.3 | 180 | 281.3 | 180 |
| su-kabinetu-garazu | 64.8 | 26 | 51.2 | 90.8 | 0 / 0 iš 1 | 89.8 | 220 | 330.2 | 262 |
| mini-barn-60 | 40.4 | 0 | 29.1 | 40.4 | 0 / 0 iš 3 | 40.4 | 103 | 203.4 | 103 |
| pusantro-160 | 60 | 21.2 | 36.8 | 81.2 | 0 / 0 iš 1 | 80.2 | 197 | 296.4 | 223 |
| seimos-100 + laikanti 20 cm | 50 | 26.8 | 56.5 | 76.8 | 0 / 0 iš 1 | 75.8 | 184 | 269.7 | 184 |


