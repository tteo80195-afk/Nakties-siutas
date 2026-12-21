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
