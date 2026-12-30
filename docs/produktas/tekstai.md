# Tekstai: taisyklės ir perdavimas (PRODUKTAS)

Lentelė: `tekstai.csv` (43 eilutės: failas, eilutės, kam, dabar, siūloma, kodėl). Patikra, kiek dar neįdėta: `node tests/pagalba-tekstai.js`.

**Svarbu:** lietuviškas tekstas yra vertimo raktas – pakeitus, tą patį raktą pakeisti ir `i18n-en*.js` (jei yra).

## Taisyklės
1. Klaida = kas nutiko + ką daryti. Neapdoroto klaidos teksto (`e.message`) nerodyti – tik į konsolę.
2. Kreipinys „jūs“. Programa nekalba „aš“ („neradau“ → „nerasta“).
3. Vienas daiktas – vienas žodis: **kambarys** (plane), **patalpa** tik normose ir brėžiniuose; **Atšaukti** = Ctrl+Z, dialoge atsisakymui – **Ne** arba **Uždaryti** (dabar dialoguose „Atšaukti“ reiškia abu).
4. Jokių vidinių vardų (skiltys, sesijos, „modelis“ programine prasme) ir žargono paprastoje versijoje („JSON“, „LKS-94“, „G/b plokštė“).
5. Skaičiuojama „apytiksliai / preliminariai“; jokių pažadų („nemokama“, „be klaidų“).

## Dar neperžiūrėta
Normų radinių tekstai (`norms.js`, ~80) ir katalogų pavadinimai – juos rašė sričių savininkai; atskira peržiūra, jei liks laiko.
