# GRAFIKA-L kadrai „prieš / po“ (1600 × 900, Vidutinė, dviaukstis-180, birželis)
`node tests/grafika-laukas-kadrai.js <žyma>`; „prieš“ – commit fcf5050 (`APP_ROOT=<worktree>/app`).

| Kadras | Prieš (fcf5050) | Po |
|---|---|---|
| Diena 3/4 | [1](pries/1-diena.jpg) | [1](po/1-diena.jpg) |
| Vakaras | [2](pries/2-vakaras.jpg) | [2](po/2-vakaras.jpg) |
| Stambus – gatvė, kaimynai | [3](pries/3-stambus-gatve.jpg) | [3](po/3-stambus-gatve.jpg) |
| Sodo takas (nuo durų) | [4](pries/4-sodas-takas.jpg) | [4](po/4-sodas-takas.jpg) |
| Vakaras – gatvė | [5](pries/5-vakaras-gatve.jpg) | [5](po/5-vakaras-gatve.jpg) |
| Sodas iš arti (šviestuvas, tvora) | [6](pries/6-sodas-tvora.jpg) | [6](po/6-sodas-tvora.jpg) |
| Vakaras ant tako | [7](pries/7-vakaras-takas.jpg) | [7](po/7-vakaras-takas.jpg) |
| Vakaras – terasa, langų šviesa (738×638 – 3D langas) | [9](pries/9-vakaras-terasa.jpg) | [9](po/9-vakaras-terasa.jpg) |
| Stambus – žievė, AO | – | [z](po/6-stambus-zieve.jpg) |

## Kiemas su Aplinkos daiktais (seimos-100 + `N.SkDaiktai.add`; „prieš“ – ta pati versija be GRAFIKA-L sluoksnių, `N.GL_*_OFF`)
`node tests/grafika-laukas-kiemas.js <pries|po>`; draw calls / trikampiai – `<žyma>/kiemas.json`.

| Scena | Prieš (calls / tris) | Po (calls / tris) |
|---|---|---|
| Gėlynas diena | [d](pries/kiemas-gelynas-diena.jpg) 67 / 44k | [d](po/kiemas-gelynas-diena.jpg) 120 / 184k |
| Gėlynas vakaras | [v](pries/kiemas-gelynas-vakaras.jpg) | [v](po/kiemas-gelynas-vakaras.jpg) |
| Japonų sodas (bonsai) diena | [d](pries/kiemas-japonu-bonsai-diena.jpg) 90 / 98k | [d](po/kiemas-japonu-bonsai-diena.jpg) 143 / 238k |
| Japonų sodas vakaras | [v](pries/kiemas-japonu-bonsai-vakaras.jpg) | [v](po/kiemas-japonu-bonsai-vakaras.jpg) |
| Baseinas diena | [d](pries/kiemas-baseinas-diena.jpg) 107 / 48k | [d](po/kiemas-baseinas-diena.jpg) 168 / 188k |
| Baseinas vakaras | [v](pries/kiemas-baseinas-vakaras.jpg) | [v](po/kiemas-baseinas-vakaras.jpg) |
| Baseinas vakaras į namą (langai, atspindžiai) | [n](pries/kiemas-baseinas-vakaras-namas.jpg) 404 / 147k | [n](po/kiemas-baseinas-vakaras-namas.jpg) 471 / 286k |

Pastaba: „prieš“ – be dangaus, medžių, žolės, kaimynų, AO, šviesų ir dangų sluoksnių (dėl to mažiau kvietimų); palyginimas su ankstesne GRAFIKA-L versija – `tests/grafika-laukas.js` (akių aukštyje ≤ 90).

## Našumo biudžetas kieme (koordinatorius po ed96): prieš = bac123ad, po = šis ratas; draw calls / trikampiai, 1600 × 900
`KOKYBE=med|low node tests/grafika-laukas-kiemas.js <žyma>` (`kiemas.json`, `kiemas-low.json`); „prieš“ – `APP_ROOT=<bac123ad worktree>/app … pries-bac123ad`.

| Scena | Vid. prieš | Vid. po | Žema prieš | Žema po |
|---|---|---|---|---|
| Gėlynas diena | 120 / 184k | 122 / 196k | 105 / 86k | 77 / 112k |
| Gėlynas vakaras | 126 / 184k | 128 / 196k | 111 / 87k | 83 / 112k |
| Japonų sodas diena | 143 / 238k | 144 / 254k | 127 / 139k | 92 / 168k |
| Japonų sodas vakaras | 149 / 238k | 150 / 254k | 133 / 139k | 98 / 168k |
| Baseinas diena | 168 / 188k | 166 / 198k | 135 / 86k | 78 / 105k |
| Baseinas vakaras | 174 / 188k | 172 / 198k | 141 / 86k | 84 / 105k |
| **Baseinas vakaras į namą** | **469 / 288k** | **223 / 214k** (≤ 250) | **430 / 180k** | **109 / 116k** (≤ 120) |

Kaip: kamera lauke – nepiešiami vidaus daiktai toli nuo kamerai atsuktų langų ir angos nusuktuose fasaduose (Žema – visas vidus); angų rėmai ir sklypo daiktai suliejami pagal medžiagos parašą (Žema – vienas Lambert tinklas su viršūnių spalvomis, alfa medžiagos atskirai); Žema – be šešėlių žemėlapio ir taškinių šviesų, mažiau medžių rūšių, paprastesni automobiliai; kaimynų paprastos medžiagos – viena su viršūnių spalvomis. Trikampių Vid. / Žema šiek tiek daugiau – lapų kortelių krūmai vietoj briaunotų rutulių (katalogo „bush“ / „plant“, Aplinkos vazonai). Originalai lieka pasirenkami (nematomi, spindulys juos mato).

## Orai ir paros laikas (`N.GL.weather`; `KOKYBE=med|low node tests/grafika-laukas-orai.js`): Vidutinė · Ž – Žema, draw calls / trikampiai
| Būsena | 3/4 iš viršaus | Sodo takas | Į saulę (sklypo krašte) | Vidus (svetainė) |
|---|---|---|---|---|
| Giedra diena | [280 / 237k](po/orai-giedra-orbita.jpg) · Ž [141 / 117k](po/orai-giedra-orbita-low.jpg) | [129 / 192k](po/orai-giedra-takas.jpg) · Ž [74 / 105k](po/orai-giedra-takas-low.jpg) | [84 / 188k](po/orai-giedra-i-saule.jpg) · Ž [51 / 110k](po/orai-giedra-i-saule-low.jpg) | [481 / 442k](po/orai-giedra-vidus.jpg) |
| Saulėlydis | [280 / 237k](po/orai-saulelydis-orbita.jpg) · Ž [141 / 117k](po/orai-saulelydis-orbita-low.jpg) | [129 / 192k](po/orai-saulelydis-takas.jpg) · Ž [74 / 105k](po/orai-saulelydis-takas-low.jpg) | [79 / 176k](po/orai-saulelydis-i-saule.jpg) · Ž [48 / 99k](po/orai-saulelydis-i-saule-low.jpg) | [481 / 442k](po/orai-saulelydis-vidus.jpg) |
| Apsiniaukę | [280 / 237k](po/orai-debesuota-orbita.jpg) · Ž [141 / 117k](po/orai-debesuota-orbita-low.jpg) | [129 / 192k](po/orai-debesuota-takas.jpg) · Ž [74 / 105k](po/orai-debesuota-takas-low.jpg) | [84 / 188k](po/orai-debesuota-i-saule.jpg) · Ž [51 / 110k](po/orai-debesuota-i-saule-low.jpg) | [481 / 442k](po/orai-debesuota-vidus.jpg) |
| Lietus | [284 / 240k](po/orai-lietus-orbita.jpg) · Ž [141 / 117k](po/orai-lietus-orbita-low.jpg) | [134 / 195k](po/orai-lietus-takas.jpg) · Ž [74 / 105k](po/orai-lietus-takas-low.jpg) | [88 / 192k](po/orai-lietus-i-saule.jpg) · Ž [51 / 110k](po/orai-lietus-i-saule-low.jpg) | [486 / 445k](po/orai-lietus-vidus.jpg) |
| Žiema (sniegas) | [276 / 165k](po/orai-ziema-orbita.jpg) · Ž [140 / 97k](po/orai-ziema-orbita-low.jpg) | [125 / 114k](po/orai-ziema-takas.jpg) · Ž [73 / 85k](po/orai-ziema-takas-low.jpg) | [80 / 113k](po/orai-ziema-i-saule.jpg) · Ž [49 / 90k](po/orai-ziema-i-saule-low.jpg) | [477 / 362k](po/orai-ziema-vidus.jpg) |
| Žiemos vakaras | [282 / 165k](po/orai-ziema-vakaras-orbita.jpg) · Ž [140 / 97k](po/orai-ziema-vakaras-orbita-low.jpg) | [131 / 114k](po/orai-ziema-vakaras-takas.jpg) · Ž [79 / 86k](po/orai-ziema-vakaras-takas-low.jpg) | [85 / 102k](po/orai-ziema-vakaras-i-saule.jpg) · Ž [49 / 79k](po/orai-ziema-vakaras-i-saule-low.jpg) | [475 / 355k](po/orai-ziema-vakaras-vidus.jpg) |

Žema: be lietaus / snaigių dalelių, be lašų / šerkšno languose ir varveklių; dangus, apšvietimas, šlapumas ir sniegas (stogai, žemė, dangos – iškepti tinklai) – yra. Giedra = ankstesnė būsena (palyginimui „prieš“).

## Ratas po 6833 (horizontas, kaimynų stiliai, pusnys): prieš = 6833c970, po = šis ratas; Vidutinė, draw calls / trikampiai
| Kadras | Prieš | Po |
|---|---|---|
| Giedra – 3/4 | [280 / 236k](pries-r10/orai-giedra-orbita.jpg) | [281 / 238k](po/orai-giedra-orbita.jpg) |
| Giedra – Sodo takas | [130 / 192k](pries-r10/orai-giedra-takas.jpg) | [130 / 193k](po/orai-giedra-takas.jpg) |
| Giedra – Į saulę / horizontas | [85 / 190k](pries-r10/orai-giedra-i-saule.jpg) | [85 / 191k](po/orai-giedra-i-saule.jpg) |
| Giedra – Vidus | [482 / 442k](pries-r10/orai-giedra-vidus.jpg) | [482 / 440k](po/orai-giedra-vidus.jpg) |
| Žiema – 3/4 | [276 / 164k](pries-r10/orai-ziema-orbita.jpg) | [276 / 162k](po/orai-ziema-orbita.jpg) |
| Žiema – Sodo takas | [126 / 114k](pries-r10/orai-ziema-takas.jpg) | [125 / 111k](po/orai-ziema-takas.jpg) |
| Žiema – Į saulę / horizontas | [80 / 113k](pries-r10/orai-ziema-i-saule.jpg) | [79 / 110k](po/orai-ziema-i-saule.jpg) |
| Žiema – Vidus | [477 / 366k](pries-r10/orai-ziema-vidus.jpg) | [477 / 358k](po/orai-ziema-vidus.jpg) |

Kaimynų stiliai (klasikinis / modernus / mansardinis, spalvos per viršūnių spalvas): [kaimynai-stiliai-vid.jpg](po/kaimynai-stiliai-vid.jpg). Horizontas – miško siena (1 kvietimas); pusnys palei nuvalytą taką ir be kuokštų sniege; varvekliai po stogų kraštais (latakų linija).
