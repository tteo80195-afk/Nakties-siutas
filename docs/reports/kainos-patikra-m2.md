# Sąmatos ir trukmių patikra pagal rinkos intervalus (K, 2026-12-20)

Generuota: `node tests/kainos-patikra-m2.js --write`. Rinka – `data/informatoriai/patikra-m2.csv` (rangovų „nuo“ kainos, skelbiu.lt su PVM, finonamai.lt): pilna apdaila, A++ – **1 500–2 200 €/m²** (mūrinis 2 aukštų 1 500–2 000; su PVM skelbimai 1 815–2 178); trukmė – mūrinis **12–24 mėn.**, karkasinis **6–12 mėn.** Mūsų kainos – su rinka +10 %, STR bendrasis plotas; pradžia 2027-04-01, trukmė – P50 (Monte Karlo, 300 scenarijų su rizikomis; stulpelyje „be netikėtumų“ – tikėtinas grafikas). Intervalai koreguojami pagal namo dydį (informatorių „tipo_priedas“: mažesnis namas €/m² +10…20 %, didesnis −5…−10 %; trukmė ≤ 150 m² – (plotas/150)^0,8). „Be baldų ir aplinkos“ – kaip rangovų „pilna apdaila“. Nuokrypis = atstumas iki intervalo (0 – viduje).

| Šablonas / etalonas | Sistema | Plotas, m² (bendrasis / naudingasis / statybinis) | Mūsų €/m² (bendr.) | €/m² (naud.) | €/m² be baldų ir aplinkos | Rinka €/m² (pagal dydį) | Nuokrypis | Trukmė P50, mėn. (be netikėtumų) | Rinka, mėn. | Nuokrypis |
|---|---|---|---:|---:|---:|---|---:|---:|---|---:|
| cabin-40 | mūras | 56 / 56 / 71 | 2 581 | 2 581 | 2 145 | 1 725–2 530 | +2 % | 9,1 (7,9) | 5,4–10,9 | 0 % |
| jaukus-80 | mūras | 104 / 104 / 125 | 1 793 | 1 793 | 1 532 | 1 500–2 200 | 0 % | 10,4 (9,1) | 8,9–17,8 | 0 % |
| seimos-100 | mūras | 129 / 129 / 154 | 1 652 | 1 652 | 1 421 | 1 500–2 200 | 0 % | 11,1 (9,8) | 10,6–21,2 | 0 % |
| su-garazu-120 | mūras | 145 / 122 / 173 | 1 582 | 1 872 | 1 373 | 1 500–2 200 | 0 % | 11,6 (10,2) | 11,7–23,3 | −1 % |
| erdvus-120 | mūras | 158 / 158 / 186 | 1 620 | 1 620 | 1 386 | 1 500–2 200 | 0 % | 11,8 (10,5) | 12,0–24,0 | −2 % |
| l-150 | mūras | 188 / 188 / 222 | 1 567 | 1 567 | 1 383 | 1 500–2 200 | 0 % | 12,6 (10,9) | 12,0–24,0 | 0 % |
| su-garazu-180 | mūras | 250 / 214 / 290 | 1 474 | 1 719 | 1 234 | 1 500–2 200 | −2 % | 14,3 (12,4) | 12,0–24,0 | 0 % |
| atriumas-170 | mūras | 220 / 197 / 260 | 1 389 | 1 554 | 1 193 | 1 500–2 200 | −7 % | 13,0 (11,7) | 12,0–24,0 | 0 % |
| barn-90 | mūras | 115 / 115 / 139 | 1 970 | 1 970 | 1 676 | 1 500–2 200 | 0 % | 10,7 (9,4) | 9,7–19,4 | 0 % |
| barn-15 | mūras | 198 / 198 / 256 | 1 431 | 1 431 | 1 221 | 1 500–2 200 | −5 % | 12,5 (11,2) | 12,0–24,0 | 0 % |
| mansarda-130 | mūras | 203 / 203 / 260 | 1 342 | 1 342 | 1 140 | 1 500–2 200 | −11 % | 12,1 (10,7) | 12,0–24,0 | 0 % |
| klasika-mansarda | mūras | 196 / 196 / 258 | 1 436 | 1 436 | 1 215 | 1 500–2 200 | −4 % | 12,4 (11,2) | 12,0–24,0 | 0 % |
| kubas-160 | mūras | 192 / 192 / 237 | 1 676 | 1 676 | 1 475 | 1 500–2 200 | 0 % | 12,9 (11,5) | 12,0–24,0 | 0 % |
| dviaukstis-terasa | mūras | 202 / 202 / 250 | 1 435 | 1 435 | 1 255 | 1 500–2 200 | −4 % | 12,8 (11,4) | 12,0–24,0 | 0 % |
| su-rusiu | mūras | 243 / 243 / 295 | 1 477 | 1 477 | 1 304 | 1 500–2 200 | −2 % | 14,7 (13,3) | 12,0–24,0 | 0 % |
| miesto-3 | mūras | 219 / 219 / 288 | 1 350 | 1 350 | 1 243 | 1 500–2 200 | −10 % | 13,1 (11,7) | 12,0–24,0 | 0 % |
| dvibutis | mūras | 314 / 314 / 383 | 1 232 | 1 232 | 1 084 | 1 388–2 035 | −11 % | 15,1 (13,6) | 12,0–24,0 | 0 % |
| vila-220 | mūras | 375 / 335 / 443 | 1 226 | 1 370 | 1 019 | 1 388–2 035 | −12 % | 14,9 (13,3) | 12,0–24,0 | 0 % |
| keturslaitis-140 | mūras | 176 / 176 / 206 | 1 658 | 1 658 | 1 396 | 1 500–2 200 | 0 % | 12,3 (10,7) | 12,0–24,0 | 0 % |
| drugelis-110 | mūras | 135 / 135 / 161 | 1 767 | 1 767 | 1 557 | 1 500–2 200 | 0 % | 10,8 (9,6) | 11,0–22,1 | −2 % |
| vienslaitis-100 | mūras | 126 / 126 / 151 | 1 736 | 1 736 | 1 502 | 1 500–2 200 | 0 % | 10,8 (9,6) | 10,5–20,9 | 0 % |
| zalias-130 | mūras | 155 / 155 / 183 | 1 476 | 1 476 | 1 286 | 1 500–2 200 | −2 % | 11,0 (9,8) | 12,0–24,0 | −8 % |
| skandinaviskas-120 | mūras | 165 / 165 / 195 | 1 640 | 1 640 | 1 392 | 1 500–2 200 | 0 % | 11,7 (10,2) | 12,0–24,0 | −2 % |
| dviaukstis-180 | mūras | 286 / 263 / 344 | 1 211 | 1 315 | 1 070 | 1 388–2 035 | −13 % | 14,4 (12,8) | 12,0–24,0 | 0 % |
| kompaktiskas-110 | mūras | 141 / 141 / 180 | 1 523 | 1 523 | 1 345 | 1 500–2 200 | 0 % | 11,3 (10,0) | 11,4–22,9 | −1 % |
| sodyba-pirtis | mūras | 150 / 150 / 177 | 1 716 | 1 716 | 1 401 | 1 500–2 200 | 0 % | 11,6 (10,3) | 12,0–24,0 | −4 % |
| su-kabinetu-garazu | mūras | 325 / 289 / 388 | 1 200 | 1 348 | 1 057 | 1 388–2 035 | −14 % | 14,9 (13,4) | 12,0–24,0 | 0 % |
| mini-barn-60 | mūras | 77 / 77 / 96 | 2 319 | 2 319 | 1 943 | 1 725–2 530 | 0 % | 10,0 (8,7) | 7,1–14,1 | 0 % |
| pusantro-160 | mūras | 248 / 226 / 323 | 1 261 | 1 380 | 1 089 | 1 500–2 200 | −16 % ⚠ | 13,6 (12,1) | 12,0–24,0 | 0 % |
| du-aukstai-poslinkis (etalonas) | mūras | 105 / 105 / 139 | 1 607 | 1 607 | 1 539 | 1 500–2 200 | 0 % | 10,4 (9,1) | 9,0–18,1 | 0 % |
| l-istriza (etalonas) | mūras | 80 / 80 / 99 | 1 672 | 1 672 | 1 583 | 1 725–2 530 | −3 % | 9,6 (8,2) | 7,2–14,5 | 0 % |
| l-virtuve (etalonas) | mūras | 96 / 96 / 117 | 1 570 | 1 570 | 1 458 | 1 725–2 530 | −9 % | 10,0 (8,7) | 8,4–16,8 | 0 % |
| mansarda-130 (etalonas) | mūras | 203 / 203 / 260 | 1 336 | 1 336 | 1 139 | 1 500–2 200 | −11 % | 12,1 (10,7) | 12,0–24,0 | 0 % |
| mansarda (etalonas) | mūras | 131 / 131 / 175 | 1 201 | 1 201 | 1 192 | 1 500–2 200 | −20 % ⚠ | 10,4 (9,1) | 10,8–21,5 | −3 % |
| rusys (etalonas) | mūras | 129 / 129 / 166 | 1 486 | 1 486 | 1 432 | 1 500–2 200 | −1 % | 11,5 (10,3) | 10,7–21,3 | 0 % |
| seimos-100 (etalonas) | mūras | 129 / 129 / 154 | 1 647 | 1 647 | 1 421 | 1 500–2 200 | 0 % | 11,0 (9,8) | 10,6–21,2 | 0 % |
| sklypas (etalonas) | mūras | 71 / 71 / 87 | 2 334 | 2 334 | 1 747 | 1 725–2 530 | 0 % | 9,3 (8,0) | 6,6–13,2 | 0 % |
| su-rusiu (etalonas) | mūras | 243 / 243 / 295 | 1 474 | 1 474 | 1 303 | 1 500–2 200 | −2 % | 14,7 (13,3) | 12,0–24,0 | 0 % |
| 01-zuza-333 (etalonas-10) | mūras | 98 / 98 / 121 | 1 580 | 1 580 | 1 509 | 1 725–2 530 | −8 % | 10,1 (8,9) | 8,5–17,0 | 0 % |
| 02-trypolis (etalonas-10) | mūras | 132 / 112 / 191 | 1 314 | 1 538 | 1 261 | 1 500–2 200 | −12 % | 10,7 (9,5) | 10,8–21,6 | −1 % |
| 03-igor-polo (etalonas-10) | mūras | 162 / 132 / 211 | 1 314 | 1 607 | 1 271 | 1 500–2 200 | −12 % | 11,9 (10,6) | 12,0–24,0 | −1 % |
| 04-42477db (etalonas-10) | mūras | 206 / 164 / 261 | 1 352 | 1 702 | 1 318 | 1 500–2 200 | −10 % | 13,2 (11,5) | 12,0–24,0 | 0 % |
| 05-izolda (etalonas-10) | mūras | 225 / 184 / 295 | 1 292 | 1 578 | 1 260 | 1 500–2 200 | −14 % | 14,1 (12,4) | 12,0–24,0 | 0 % |
| 06-44150td (etalonas-10) | mūras | 254 / 206 / 301 | 1 300 | 1 600 | 1 274 | 1 388–2 035 | −6 % | 15,3 (13,9) | 12,0–24,0 | 0 % |
| 07-57273ha (etalonas-10) | mūras | 544 / 246 / 614 | 1 071 | 2 373 | 1 046 | 1 388–2 035 | −23 % ⚠ | 25,9 (24,3) | 12,0–24,0 | +8 % |
| 08-48308fm (etalonas-10) | mūras | 332 / 293 / 381 | 1 235 | 1 399 | 1 206 | 1 388–2 035 | −11 % | 15,5 (14,0) | 12,0–24,0 | 0 % |
| 09-koge-ii (etalonas-10) | mūras | 134 / 134 / 173 | 1 445 | 1 445 | 1 367 | 1 500–2 200 | −4 % | 11,4 (10,1) | 11,0–22,0 | 0 % |
| 10-370005sen (etalonas-10) | mūras | 293 / 206 / 330 | 1 270 | 1 802 | 1 237 | 1 388–2 035 | −8 % | 14,6 (12,8) | 12,0–24,0 | 0 % |

Iš viso 48; €/m² mediana 1 476 (viduje 17); nuokrypis > 15 %: kaina 3, trukmė 0. Trukmės mediana 12,1 mėn.

**Išvados.** Dėl +10 % ir dydžio pataisos 45 iš 48 projektų – rinkos intervale (kaina ir trukmė). Likę nuokrypiai > 15 %:
- **57273ha (etalonas-10)** (−23 %): bendrasis plotas 544 m², o naudingasis tik 246 (didžiulės nešildomos dalys – garažas / priestatai); pagal naudingąjį – 2 370 €/m² (viršuje), trukmė 24–26 mėn. dėl 614 m² statybinio ploto. Ekstremalus atvejis, ne klaida.
- **pusantro-160** (−16 %): statybinis plotas 323 m², o bendrasis – 248 (garažas, šildomos dalies nėra visame plote); su statybiniu plotu – 972 €/m², bet rangovai skelbia už bendrąjį. Riba, ne klaida.
- **mansarda (etalonas)** (−20 %): etaloninė mansarda be baldų, be aplinkos (landscape 9 €/m²) ir be priedų – rangovų „pilna apdaila“ lygis tik „dėžutė + vidaus apdaila“; be baldų ir aplinkos kiti projektai 1 090–2 500 €/m².

**Rasta ir ištaisyta:** `su-garazu-180` ir `vila-220` trukmė buvo 26–28 mėn. (rinka 12–24) – baseino „vandens paviršiaus“ eilutė (qty 32 × 0,02 × BAS-01) gaudavo visas BAS-01 darbo valandas (5 333 val. ⇒ M12 „Aplinka“ 183 d. d. + 218 d. d. laukimo); dabar valandos dauginamos iš tos pačios dalies (`estimate.js`, mult < 1) – 13–15 mėn.

Pastaba: informatorių „nuo“ kainos – apatinė riba, o skelbiu.lt skelbimų kainos – pardavimo su sklypu (kontrolei, nenaudota).
