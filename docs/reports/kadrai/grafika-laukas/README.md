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

## Ratas po b4be9c1d: auksinė valanda ir naktinis kvartalas (prieš = b4be9c1d, po = šis ratas)
**Auksinė valanda** (`BUSENA=auksine node tests/grafika-laukas-orai.js`, prieš – `GOLD_OFF=1`; valanda – nuotraukos „Auksinė valanda“ `bestHour('golden', 7)` pagal kamerą). Radinys: šešėlių kameros ribos sklypą apima (šešėlių žemėlapyje namas yra ir 9° kampu; ribų išplėtimas ±70 m vaizdo nekeitė), šešėlių nesimatė dėl **kontrasto** – dangaus IBL lieka dienos stiprumo, o žema saulė ant vejos duoda tik sin(alt) (20° – 0,34). Pataisa (`i2-gl-h-orai.js`, lauke, saulė < 40°, giedra): IBL ×0,28…1, hemisfera ×0,4…1 ir melsvesnė (šešėlis vėsus), saulė ×1…1,9, ekspozicija ×1…1,2; P `bestHour('golden')` – saulė ~75° nuo kameros nugaros (šešėliai skersai kadro, ne už namo); dideliame sklype šešėlių kamera išplečiama iki viso sklypo (≤ ±45 m, PCFSoft kraštai). Vidus (GV) nekeičiamas.
| Kadras | Prieš | Po |
|---|---|---|
| 3/4 iš viršaus | [237 / 214k](pries-auksine/orai-auksine-orbita.jpg) | [237 / 214k](po-auksine/orai-auksine-orbita.jpg) |
| Sodo takas | [124 / 199k](pries-auksine/orai-auksine-takas.jpg) | [124 / 199k](po-auksine/orai-auksine-takas.jpg) |
| Į saulę (ilgi tvoros / medžių šešėliai link kameros) | [76 / 194k](pries-auksine/orai-auksine-i-saule.jpg) | [76 / 194k](po-auksine/orai-auksine-i-saule.jpg) |

**Naktinis kvartalas** (`node tests/grafika-laukas-naktis.js <žyma>`, rugsėjis 23:20; prieš – `APP_ROOT` su b4be9c1d `view3d.js`): kaimynų langai ~42 % šviečia, kiekvienas savo atspalviu (šilta kaitrinė, oranžinė, neutrali, šalta LED – viena medžiaga su viršūnių spalvomis, viršuje šviesiau), ~9 % – mėlynas TV mirgėjimas (be priverstinio perpiešimo; Žema – be TV); prieangių šviestuvai (~70 % namų) su šviesos dėme ant sienos, laiptelio ir žemės; mėnulis (jūros, aureolė, didesnis už saulę), žvaigždės, Paukščių Takas (Vid. / Aukšta). Gatvės šviestuvų dėmės ant asfalto – kaip anksčiau.
| Kadras | Prieš Vid. | Po Vid. | Prieš Žema | Po Žema |
|---|---|---|---|---|
| Kvartalas iš viršaus | [132 / 197k](pries-naktis/naktis-kvartalas.jpg) | [134 / 197k](po-naktis/naktis-kvartalas.jpg) | [84 / 101k](pries-naktis/naktis-kvartalas-low.jpg) | [85 / 101k](po-naktis/naktis-kvartalas-low.jpg) |
| Gatvė prie vartų | [83 / 186k](pries-naktis/naktis-gatve.jpg) | [84 / 186k](po-naktis/naktis-gatve.jpg) | [51 / 96k](pries-naktis/naktis-gatve-low.jpg) | [52 / 96k](po-naktis/naktis-gatve-low.jpg) |
| Kaimyno fasadas | [71 / 161k](pries-naktis/naktis-kaimynas.jpg) | [73 / 161k](po-naktis/naktis-kaimynas.jpg) | [45 / 64k](pries-naktis/naktis-kaimynas-low.jpg) | [46 / 64k](po-naktis/naktis-kaimynas-low.jpg) |
| Mėnulis ir žvaigždės | [216 / 213k](pries-naktis/naktis-dangus.jpg) | [218 / 213k](po-naktis/naktis-dangus.jpg) | [125 / 115k](pries-naktis/naktis-dangus-low.jpg) | [126 / 115k](po-naktis/naktis-dangus-low.jpg) |

## „Perspektyva“ – kino skrydis (`N.GL.cine`, `parts3d/i2-gl-i-pristatymas.js`; `node tests/grafika-laukas-pristatymas.js po-pristatymas [šablonas]`, `KOKYBE`, `MOOD=auksine|esamas`)
Kelias pagal sceną (19 s): tolis (aukštai, 3/4) → artėjimas → kiemas (4,6 m) → terasa (akių aukštis) → pro didžiausią svetainės langą → svetainės gilumoje pasisukama į lango sieną (sodas pro langą). Centripetinis Catmull-Rom, laikas → lanko ilgis monotoniniu kubiniu (greitis tolydus, maks. ~10 m/s, šuolis tarp kadrų ≤ 0,3 m/s). Auksinė valanda: saulė 6–16° iš lauko į svetainės langą (~35°) – ilgi šešėliai ant terasos, saulės dėmės kambaryje. GV vidaus režimas įsijungia perėjus pro langą. Esc – praleidžia, kamera / laikas / orai grąžinami. Medžiagos sukompiliuojamos prieš skrydį.

Pristatymo kadrai 1920 × 1080 (`N.GL.cine.stills`): [tolis](po-pristatymas/pristatymas-tolis.jpg) · [terasa](po-pristatymas/pristatymas-terasa.jpg) · [svetainė](po-pristatymas/pristatymas-svetaine.jpg); barn-90: [tolis](po-pristatymas/pristatymas-tolis-barn-90.jpg) · [terasa](po-pristatymas/pristatymas-terasa-barn-90.jpg) · [svetainė](po-pristatymas/pristatymas-svetaine-barn-90.jpg).

Draw calls skrydžio metu (kino kadrai 960 × 540, t – sekundės):

| Šablonas | t=0 | t=6 | t=9 | t=11.5 | t=15 | t=16.6 | t=19 |
|---|---|---|---|---|---|---|---|
| dviaukstis-180 Vid. | [246](po-pristatymas/kino-0.jpg) | [237](po-pristatymas/kino-6.jpg) | [235](po-pristatymas/kino-9.jpg) | [227](po-pristatymas/kino-11_5.jpg) | [173](po-pristatymas/kino-15.jpg) | [153](po-pristatymas/kino-16_6.jpg) | [227](po-pristatymas/kino-19.jpg) |
| dviaukstis-180 Žema | [145](po-pristatymas/kino-0-low.jpg) | [137](po-pristatymas/kino-6-low.jpg) | [134](po-pristatymas/kino-9-low.jpg) | [128](po-pristatymas/kino-11_5-low.jpg) | [104](po-pristatymas/kino-15-low.jpg) | [117](po-pristatymas/kino-16_6-low.jpg) | [169](po-pristatymas/kino-19-low.jpg) |
| barn-90 Vid. | [181](po-pristatymas/kino-0-barn-90.jpg) | [169](po-pristatymas/kino-6-barn-90.jpg) | [168](po-pristatymas/kino-9-barn-90.jpg) | [165](po-pristatymas/kino-11_5-barn-90.jpg) | [128](po-pristatymas/kino-15-barn-90.jpg) | [121](po-pristatymas/kino-16_6-barn-90.jpg) | [178](po-pristatymas/kino-19-barn-90.jpg) |
| atriumas-170 Vid. | [198](po-pristatymas/kino-0-atriumas-170.jpg) | [189](po-pristatymas/kino-6-atriumas-170.jpg) | [154](po-pristatymas/kino-9-atriumas-170.jpg) | [136](po-pristatymas/kino-11_5-atriumas-170.jpg) | [105](po-pristatymas/kino-15-atriumas-170.jpg) | [101](po-pristatymas/kino-16_6-atriumas-170.jpg) | [160](po-pristatymas/kino-19-atriumas-170.jpg) |
| jaukus-80 Vid. | [171](po-pristatymas/kino-0-jaukus-80.jpg) | [160](po-pristatymas/kino-6-jaukus-80.jpg) | [161](po-pristatymas/kino-9-jaukus-80.jpg) | [159](po-pristatymas/kino-11_5-jaukus-80.jpg) | [134](po-pristatymas/kino-15-jaukus-80.jpg) | [123](po-pristatymas/kino-16_6-jaukus-80.jpg) | [167](po-pristatymas/kino-19-jaukus-80.jpg) |
| dviaukstis-180 esamas (13 val.) | [246](po-pristatymas/kino-0-esamas.jpg) | [237](po-pristatymas/kino-6-esamas.jpg) | [235](po-pristatymas/kino-9-esamas.jpg) | [227](po-pristatymas/kino-11_5-esamas.jpg) | [173](po-pristatymas/kino-15-esamas.jpg) | [153](po-pristatymas/kino-16_6-esamas.jpg) | [227](po-pristatymas/kino-19-esamas.jpg) |

Palyginimui: įprastas 3/4 vaizdas tuo pačiu metu – 237 (Vid.) / 141 (Žema); skrydis naujų objektų nekuria (tik kamera ir apšvietimas).

## Medžių lajos (po 811b0cd7): šakoti lapuočiai vietoj „kamuolių“ (`node tests/grafika-laukas-medziai.js <žyma>`, prieš – `APP_ROOT` su 811b0cd7)
Klevas (raktas `azuolas`), beržas, obelis – šakų skeletas (kamienas, pirminės ir antrinės šakos, žievė su normal žemėlapiu) + lapų klasteriai šakelių galuose (3 sukryžiuotos kortelės, procedūrinė šakelės tekstūra 512 × 512 su atskirais lapais: klevo 5 skiaučių, beržo smulkūs dantyti, obels ovalūs + obuoliai), tūrio normalės, gilesni klasteriai tamsesni; prašvietimas prieš saulę gelsvai žalias (išoriniai klasteriai labiau). Katalogo medžiai (`tree`, `tree-small`, `birch`, `pine`, `conifer` – d-furn briaunoti kamuoliai) pakeičiami tokiais pat medžiais pagal ribinę dėžę (originalai lieka pasirenkami, nepiešiami). Toli – impostoriai iš naujos geometrijos (RTT), Žema – mažiau rūšių. Eglė / pušis – kaip anksčiau.
| Kadras | Prieš Vid. | Po Vid. | Prieš Žema | Po Žema |
|---|---|---|---|---|
| Sklypo medis iš arti | [264 / 214k · 1658 ms](pries-medziai/medziai-medis.jpg) | [264 / 260k · 1621 ms](po-medziai/medziai-medis.jpg) | [150 / 120k · 962 ms](pries-medziai/medziai-medis-low.jpg) | [153 / 114k · 875 ms](po-medziai/medziai-medis-low.jpg) |
| Miško kraštas | [83 / 179k · 1636 ms](pries-medziai/medziai-miskas.jpg) | [84 / 226k · 1625 ms](po-medziai/medziai-miskas.jpg) | [52 / 103k · 808 ms](pries-medziai/medziai-miskas-low.jpg) | [56 / 98k · 970 ms](po-medziai/medziai-miskas-low.jpg) |
| Prieš saulę (prašvietimas) | [256 / 208k · 1568 ms](pries-medziai/medziai-pries-saule.jpg) | [256 / 254k · 1553 ms](po-medziai/medziai-pries-saule.jpg) | [146 / 120k · 859 ms](pries-medziai/medziai-pries-saule-low.jpg) | [149 / 114k · 822 ms](po-medziai/medziai-pries-saule-low.jpg) |
| Pristatymo „tolis“ | [278 / 216k · 1925 ms](pries-medziai/medziai-tolis.jpg) | [276 / 262k · 1876 ms](po-medziai/medziai-tolis.jpg) | [152 / 118k · 949 ms](pries-medziai/medziai-tolis-low.jpg) | [155 / 113k · 894 ms](po-medziai/medziai-tolis-low.jpg) |

Kvietimai Vid. ±0, Žema +2…+8 %; trikampiai Vid. +21 %. Piešimo trukmė – SwiftShader 1600 × 900 (tik santykis; Vid. −3…+0 %, Žema −9…+20 % – triukšmas didelis); tikro GPU FPS konteineryje nėra.

## Pigūs pagerinimai (savininko kryptis: kvietimai ~0, našumas ≤ 3 %, tik gerinama) – `parts3d/i2-gl-j-pigus.js`, `node tests/grafika-laukas-pigus.js` (A/B toje pačioje sesijoje)
| Pagerinimas | Lygiai | Kadrai be / su | Kvietimai | Trikampiai | Trukmė (SwiftShader, porų mediana) |
|---|---|---|---|---|---|
| Namo langų atspindys iš lauko aplinkos (dangus + miško juosta + žemė; tik kamerai lauke, ta pati PMREM rūšis – be perkompiliavimo) | visi | [be](po-pigus/pigus-stiklas-be.jpg) · [su](po-pigus/pigus-stiklas-su.jpg) | 260 → 260 | ±0 | +2,1 % |
| Kontaktiniai šešėliai po lauko daiktais (kėdės, stalai, vazonai, kepsninė, batutas…; 1 InstancedMesh) | visi | [be](po-pigus/pigus-kontaktai-be.jpg) · [su](po-pigus/pigus-kontaktai-su.jpg) · Ž [be](po-pigus/pigus-kontaktai-be-low.jpg) · [su](po-pigus/pigus-kontaktai-su-low.jpg) | +1 | +10 | −8,5 % / Ž +5,8 % (triukšmas) |
| Žema: namo šešėlio dėmė ant žemės (saulės kryptimi, minkštas kraštas; Žemoje nėra šešėlių žemėlapio) | Žema | Ž [be](po-pigus/pigus-namo-seselis-be-low.jpg) · [su](po-pigus/pigus-namo-seselis-su-low.jpg) | +1 | +21 | +3,8 % (triukšmas) |
| Žema: tekstūruotos dangos (įvažiavimas / takai) nebesuliejami į plokščią spalvą (buvo rudas lopas) | Žema | Ž prieš [4-sodas-takas](pries-pigus-low/4-sodas-takas.jpg) · po [4-sodas-takas](po-pigus-kadrai-low/4-sodas-takas.jpg) | ±0 | ±0 | – |

Trukmės matavimas konteineryje (programinis GPU) – triukšmas ±9 % net tarp vienodų kadrų („nic“ vėliavėlė: −1,4…+0,8 %); visi trys pagerinimai – 0–1 papildomas kvietimas ir ≤ 21 trikampis, šeiderio kaina ±0 (stiklas – tas pats aplinkos ėmimas). Bendri kadrai 1600 × 900: prieš [pries-pigus/](pries-pigus/1-diena.jpg) (Ž [pries-pigus-low/](pries-pigus-low/1-diena.jpg)), po [po-pigus-kadrai/](po-pigus-kadrai/1-diena.jpg) (Ž [po-pigus-kadrai-low/](po-pigus-kadrai-low/1-diena.jpg)); Vidutinėje vaizdas beveik tas pats (pagerinimai smulkūs), Žemoje – namas „atsisėda“ ant žemės (šešėlis), įvažiavimas su trinkelėmis.

**Skrydis („Perspektyva“) – pataisos:** pradžia nuo pagrindinio fasado 3/4 kampu (daugiausia langų ploto + įėjimas; testas: kryptis vs fasado normalė cos ≥ 0,5 – dviaukstis-180 0,75); svetainėje baldai matomi (GV orbitos „vidus iš lauko“ slėpimas išjungiamas jo vėliavėle `_noOutCull`, kai kamera name ar ≤ 9 m nuo lango); tuščia svetainė laikinai apstatoma (`N.furnishHouse(p, { decor: true })`), po skrydžio / Esc daiktai grąžinami, `N.Store.save` per skrydį saugo be laikinų baldų (`N.App.commit()` nekviečiamas – laikina). Kadrai: [po-pristatymas2/](po-pristatymas2/kino-19.jpg) (kino-0 … kino-19), testas 14/14 (dviaukstis-180, barn-90).

### 12-23 vakaras: likę pigūs punktai
| Punktas | Būklė |
|---|---|
| 1) Dangus ir debesys | Jau yra (`i2-gl-a-dangus.js`): gradientas (zenitas / horizonto juosta / žemė), kamuoliniai + plunksniniai debesys (procedūrinis triukšmas šeideryje, 0 kvietimų), dreifas, apsiniaukimas, žvaigždės, mėnulis, Paukščių Takas. Nekeista. |
| 2) Vejos spalvų įvairė | Jau yra: sklypo veja – `gl-lawn` (makro dėmės, pjovimo juostos, tamsesni kraštai), laukai – i-env `lGrass1` (makro triukšmas 0,028 / 0,11 / 0,45 m⁻¹, sausos dėmės). Nekeista. |
| 3) Atstumo rūkas / oro perspektyva | Jau yra: šiltesnė eksponentinė migla (Vid. 0,0016, Aukšta 0,00145, Žema tiesinė 150–720 m) + GV aukščio migla apdorojimo pase; horizonte miško siena su atmosfera. Nekeista. |
| 4) Spalvų korekcija | Jau yra vienas žingsnis (GV `COMP_FS` + `_gvGradeSet`: sodrumas, kontrastas, šešėlių / šviesų atspalviai, žaluma lauke, vinjetė; Vid. / Aukšta). Parametrų nekeičiau (rizika regresui – GV derinta su savininku). Žemoje apdorojimo paso nėra – jo nekūriau (būtų +1 viso ekrano pasas). |
| 5) Vidaus AO kampuose (Žema, be SSAO) | **Nauja:** `i2-gl-j-pigus.js` `interiorAo` – minkštos juostos grindų ir lubų sandūroje su sienomis (pradžia nuo sienos paviršiaus – spindulys), vienas tinklas, piešiamas tik viduje (+1 kvietimas viduje, lauke 0); Vid. / Aukšta – GV SSAO, nieko nedaroma. Kadrai: Ž [be](po-pigus/pigus-vidaus-ao-be-low.jpg) · [su](po-pigus/pigus-vidaus-ao-su-low.jpg), A/B seka (su / be / su / be, ta pati sesija): [pigus-vidaus-ao-AB-low.jpg](po-pigus/pigus-vidaus-ao-AB-low.jpg). Kvietimai 365 → 366, trikampiai +224, trukmė −4,2 % (triukšmas). GV failų nekeista. |

## 12-23 naktis (pratęsimas): kritika + pigūs lauko pagerinimai
| Pakeitimas | Kadrai | Kvietimai | Trukmė (porų mediana, SwiftShader ±9 %) |
|---|---|---|---|
| Kritika (Kokybė BAIGTA 33): Žemoje dangų perdangų nebėra – lietus Žemoje 154 → 153 kvietimai (buvo +6); `kokybe-orai-eiga` 12/12 | – | −6 lyjant | – |
| APDAILA: `N.GL.weather.type / intensity / rain / wet / snow` (skaitymui `apdaila-3d5.js`); APLINKA: sniegas → `N.SkDaiktai.WINTER_FLAGS` | – | 0 | – |
| Eglės šakos tekstūra (šakelės „eglute“, spyglių kuokštai, šviesesni jauni ūgliai) | prieš [miško kraštas](po-medziai/medziai-miskas.jpg) · po [miško kraštas](po-egle/medziai-miskas.jpg) | 0 | – |
| Tolimų laukų dėmės (pievos / sausi plotai, ~20–50 m mastelis, nuo 6–40 m) | [be](po-pigus/pigus-laukai-be.jpg) · [su](po-pigus/pigus-laukai-su.jpg) | 0 | −0,3 % |
| Slenkantys debesų šešėliai laukuose (pagal debesuotumą; apsiniaukus / naktį – nėra) | [be](po-pigus/pigus-debesu-seseliai-be.jpg) · [su](po-pigus/pigus-debesu-seseliai-su.jpg) | 0 | −3,2 % |

Fasadų medžiagos (IŠORĖ / APDAILA failai): purslų zona, lietaus dryžiai, dėmės – jau yra (`c-roof-weather.js`). Bandymas: tamsios skardos stogo šiurkštumas 1,0 → 0,55 (kairė – dabar, dešinė – su dangaus atspindžiu): [isore-skarda-r1-vs-r055.jpg](po-pigus/isore-skarda-r1-vs-r055.jpg) – nekeičiau (ne mano failai), prašymas → IŠORĖ statuse.

### Kritika K10 (kritika-2125): priartėjus dingdavo šilumos siurblio / kepsninės korpusai
Priežastys: (1) GV „vidus iš lauko“ (`e3-gv-vidus.js _gvOutList`) į slepiamų sąrašą patekdavo lauko daiktai prie fasado (šilumos siurblys) – orbitos režime jie nepiešti (`visible = true`, bet slepiami piešimo metu); (2) mano suliejimas (GL-8) jungdavo d-furn daiktus, kurių LOD keičia tinklus / matricas. Pataisa (`i2-gl-g-nasumas.js`): GV sąraše lauko daiktai (def.outdoor arba ne vidaus patalpoje) pašalinami (perpatikra kas 2 s / pasikeitus sąrašui); d-furn daiktai Vid. / Aukšta nesuliejami (kiemas vakare į namą 223 → 218 kvietimų, biudžetas ≤ 250), Žemoje – suliejami (biudžetas ≤ 120). Testas `tests/grafika-laukas-k10.js`: 3 šablonai × (kepsninė, šilumos siurblys) × 29 / 12 / 6 m – matomų pikselių ≥ 150 (A/B kadrai): Vid. 18/18, Žema 18/18; prieš pataisą (87f76c08) – 17/18 (barn-90 kepsninė 12 m – 62 px). 30 m riba – d-furn: mišrioje partijoje esantys daiktai toliau nei 30 m nepiešiami (`hid = OUTSIDE && (… || dd > 900)`), → I.

### Kritika-2240 (S33, baseinas, sodo šviestuvai)
| Pastaba | Pataisa | Kadrai / testas |
|---|---|---|
| S33: kubilo garas naktį – šviečiantis baltas kamuolys | APLINKOS garų spraitų spalva – iš aplinkos šviesos (hemisfera, dienos / nakties dalis), naktį blanksta (`i2-gl-j-pigus.js`, `N.GL_GARAS_OFF`) | naktį [be](po-garas/garas-naktis-be.jpg) · [su](po-garas/garas-naktis-su.jpg), dieną [be](po-garas/garas-diena-be.jpg) · [su](po-garas/garas-diena-su.jpg); `tests/grafika-laukas-garas.js` 4/4 (naktį šviesumo priedas 8,9 → 2,8; dieną 4,5 → 3,7) |
| Baseinas – „tuščias dubuo“ | Apdorojimo pase (Vid. / Aukšta) scenos tikslas buvo be stencil – APLINKOS baseino duobė neveikė, baseine matėsi veja; tikslas perkuriamas su DepthStencil (`P._postInit` apgaubtas), mano žemės sluoksniai (veja, žolė, AO, dangos, šešėliai) gerbia duobę | [diena](po-baseinas/kiemas-baseinas-diena.jpg) · [vakaras](po-baseinas/kiemas-baseinas-vakaras.jpg) · [vakaras į namą](po-baseinas/kiemas-baseinas-vakaras-namas.jpg); `ejimas-vanduo` 20/20, `interjeras-baseinas-lod` OK |
| Sodo šviestuvai naktį kiemo beveik neapšviečia | Dėmė 2,6 → 3,6 m, ryškesnė (0,75 → 0,95); taškinės šviesos (Vid. / Aukšta) 7 → 9,5 m, 3,2 → 5,2 | [prieš](pries-lempos/7-vakaras-takas.jpg) · [po](po-lempos/7-vakaras-takas.jpg) |

### Našumas po K10 (seimos-100 + baseinas, `SKAICIUOK=1 KOKYBE=… SCENA=baseinas node tests/grafika-laukas-kiemas.js`)
D-furn katalogo daiktai (part `item`) nebesuliejami jokiame lygyje: jų LOD kiekvienu kameros judesiu keičia matricas → mano suliejimas buvo išsuliejamas ~1 s (Žemoje „vakaras į namą“ – 199–218 kvietimų, iš jų `opening` 85). Dabar: Žema 100 / 106 / **142**, Vid. 165 / 172 / **233** (diena / vakaras / vakaras į namą). Žemos 120 biudžetas viršytas dėl naujo turinio (`item:landscape` 22, `roof` 18, `slab` 9) – reikia sklypo daiktų LOD / suliejimo jų pusėje (→ I / APLINKA).
