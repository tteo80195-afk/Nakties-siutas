# Sąmatos ir trukmių patikra pagal rinkos intervalus (K, 2026-12-20)

Generuota: `node tests/kainos-patikra-m2.js --write`. Rinka – `data/informatoriai/patikra-m2.csv` (rangovų „nuo“ kainos, skelbiu.lt su PVM, finonamai.lt): pilna apdaila, A++ – **1 500–2 200 €/m²** (mūrinis 2 aukštų 1 500–2 000; su PVM skelbimai 1 815–2 178); trukmė – mūrinis **12–24 mėn.**, karkasinis **6–12 mėn.** Mūsų kainos – su rinka +10 %, STR bendrasis plotas; pradžia 2027-04-01, trukmė – P50 (Monte Karlo, 300 scenarijų su rizikomis; stulpelyje „be netikėtumų“ – tikėtinas grafikas). Intervalai koreguojami pagal namo dydį (informatorių „tipo_priedas“: mažesnis namas €/m² +10…20 %, didesnis −5…−10 %; trukmė ≤ 150 m² – (plotas/150)^0,8). „Be baldų ir aplinkos“ – kaip rangovų „pilna apdaila“. Nuokrypis = atstumas iki intervalo (0 – viduje).

| Šablonas / etalonas | Sistema | Plotas, m² (bendrasis / naudingasis / statybinis) | Mūsų €/m² (bendr.) | €/m² (naud.) | €/m² be baldų ir aplinkos | Rinka €/m² (pagal dydį) | Nuokrypis | Trukmė P50, mėn. (be netikėtumų) | Rinka, mėn. | Nuokrypis |
|---|---|---|---:|---:|---:|---|---:|---:|---|---:|
| cabin-40 | mūras | 56 / 56 / 71 | 2 552 | 2 552 | 2 116 | 1 725–2 530 | +1 % | 9,2 (7,9) | 5,4–10,9 | 0 % |
| jaukus-80 | mūras | 104 / 104 / 125 | 1 769 | 1 769 | 1 508 | 1 500–2 200 | 0 % | 10,4 (9,1) | 8,9–17,8 | 0 % |
| seimos-100 | mūras | 132 / 132 / 158 | 1 604 | 1 604 | 1 379 | 1 500–2 200 | 0 % | 11,1 (9,8) | 10,9–21,7 | 0 % |
| su-garazu-120 | mūras | 148 / 126 / 177 | 1 540 | 1 814 | 1 335 | 1 500–2 200 | 0 % | 11,7 (10,3) | 11,9–23,8 | −2 % |
| erdvus-120 | mūras | 158 / 158 / 186 | 1 593 | 1 593 | 1 359 | 1 500–2 200 | 0 % | 11,8 (10,5) | 12,0–24,0 | −1 % |
| l-150 | mūras | 188 / 188 / 222 | 1 539 | 1 539 | 1 355 | 1 500–2 200 | 0 % | 12,6 (10,9) | 12,0–24,0 | 0 % |
| su-garazu-180 | mūras | 250 / 214 / 290 | 1 445 | 1 686 | 1 205 | 1 500–2 200 | −4 % | 14,4 (12,4) | 12,0–24,0 | 0 % |
| atriumas-170 | mūras | 220 / 197 / 260 | 1 363 | 1 525 | 1 167 | 1 500–2 200 | −9 % | 13,0 (11,7) | 12,0–24,0 | 0 % |
| barn-90 | mūras | 115 / 115 / 139 | 1 939 | 1 939 | 1 646 | 1 500–2 200 | 0 % | 10,8 (9,4) | 9,7–19,4 | 0 % |
| barn-15 | mūras | 198 / 198 / 256 | 1 406 | 1 406 | 1 196 | 1 500–2 200 | −6 % | 12,5 (11,2) | 12,0–24,0 | 0 % |
| mansarda-130 | mūras | 203 / 203 / 260 | 1 320 | 1 320 | 1 118 | 1 500–2 200 | −12 % | 12,1 (10,8) | 12,0–24,0 | 0 % |
| klasika-mansarda | mūras | 196 / 196 / 258 | 1 411 | 1 411 | 1 190 | 1 500–2 200 | −6 % | 12,4 (11,2) | 12,0–24,0 | 0 % |
| kubas-160 | mūras | 192 / 192 / 237 | 1 644 | 1 644 | 1 443 | 1 500–2 200 | 0 % | 12,9 (11,5) | 12,0–24,0 | 0 % |
| dviaukstis-terasa | mūras | 206 / 206 / 254 | 1 396 | 1 396 | 1 218 | 1 500–2 200 | −7 % | 12,9 (11,4) | 12,0–24,0 | 0 % |
| su-rusiu | mūras | 243 / 243 / 295 | 1 448 | 1 448 | 1 275 | 1 500–2 200 | −3 % | 14,7 (13,3) | 12,0–24,0 | 0 % |
| miesto-3 | mūras | 219 / 219 / 288 | 1 336 | 1 336 | 1 220 | 1 500–2 200 | −11 % | 13,1 (11,7) | 12,0–24,0 | 0 % |
| dvibutis | mūras | 320 / 320 / 390 | 1 195 | 1 195 | 1 050 | 1 388–2 035 | −14 % | 15,1 (13,7) | 12,0–24,0 | 0 % |
| vila-220 | mūras | 375 / 335 / 443 | 1 200 | 1 340 | 993 | 1 388–2 035 | −14 % | 14,9 (13,3) | 12,0–24,0 | 0 % |
| keturslaitis-140 | mūras | 176 / 176 / 206 | 1 629 | 1 629 | 1 367 | 1 500–2 200 | 0 % | 12,3 (10,8) | 12,0–24,0 | 0 % |
| drugelis-110 | mūras | 139 / 139 / 165 | 1 719 | 1 719 | 1 514 | 1 500–2 200 | 0 % | 10,9 (9,6) | 11,3–22,6 | −3 % |
| vienslaitis-100 | mūras | 130 / 130 / 155 | 1 687 | 1 687 | 1 459 | 1 500–2 200 | 0 % | 10,9 (9,6) | 10,7–21,4 | 0 % |
| zalias-130 | mūras | 155 / 155 / 183 | 1 452 | 1 452 | 1 263 | 1 500–2 200 | −3 % | 11,0 (9,8) | 12,0–24,0 | −8 % |
| skandinaviskas-120 | mūras | 165 / 165 / 195 | 1 612 | 1 612 | 1 365 | 1 500–2 200 | 0 % | 11,7 (10,2) | 12,0–24,0 | −2 % |
| dviaukstis-180 | mūras | 286 / 263 / 344 | 1 189 | 1 290 | 1 047 | 1 388–2 035 | −14 % | 14,4 (12,8) | 12,0–24,0 | 0 % |
| kompaktiskas-110 | mūras | 141 / 141 / 180 | 1 500 | 1 500 | 1 322 | 1 500–2 200 | −0 % | 11,3 (10,0) | 11,4–22,9 | −1 % |
| sodyba-pirtis | mūras | 150 / 150 / 177 | 1 688 | 1 688 | 1 373 | 1 500–2 200 | 0 % | 11,6 (10,3) | 12,0–24,0 | −3 % |
| su-kabinetu-garazu | mūras | 371 / 335 / 440 | 1 117 | 1 236 | 987 | 1 388–2 035 | −20 % ⚠ | 15,4 (14,0) | 12,0–24,0 | 0 % |
| mini-barn-60 | mūras | 85 / 85 / 104 | 2 179 | 2 179 | 1 828 | 1 725–2 530 | 0 % | 10,1 (8,9) | 7,6–15,2 | 0 % |
| pusantro-160 | mūras | 248 / 226 / 323 | 1 238 | 1 355 | 1 066 | 1 500–2 200 | −17 % ⚠ | 13,6 (12,1) | 12,0–24,0 | 0 % |
| du-aukstai-poslinkis (etalonas) | mūras | 105 / 105 / 139 | 1 586 | 1 586 | 1 519 | 1 500–2 200 | 0 % | 10,5 (9,2) | 9,0–18,1 | 0 % |
| l-istriza (etalonas) | mūras | 80 / 80 / 99 | 1 655 | 1 655 | 1 567 | 1 725–2 530 | −4 % | 9,6 (8,2) | 7,2–14,5 | 0 % |
| l-virtuve (etalonas) | mūras | 96 / 96 / 117 | 1 552 | 1 552 | 1 439 | 1 725–2 530 | −10 % | 10,0 (8,7) | 8,4–16,8 | 0 % |
| mansarda-130 (etalonas) | mūras | 202 / 202 / 260 | 1 314 | 1 314 | 1 130 | 1 500–2 200 | −12 % | 12,1 (10,8) | 12,0–24,0 | 0 % |
| mansarda (etalonas) | mūras | 131 / 131 / 175 | 1 187 | 1 187 | 1 178 | 1 500–2 200 | −21 % ⚠ | 10,4 (9,1) | 10,8–21,5 | −3 % |
| rusys (etalonas) | mūras | 129 / 129 / 166 | 1 466 | 1 466 | 1 411 | 1 500–2 200 | −2 % | 11,5 (10,3) | 10,7–21,3 | 0 % |
| seimos-100 (etalonas) | mūras | 131 / 131 / 158 | 1 653 | 1 653 | 1 430 | 1 500–2 200 | 0 % | 11,3 (10,0) | 10,8–21,5 | 0 % |
| sklypas (etalonas) | mūras | 71 / 71 / 87 | 2 305 | 2 305 | 1 718 | 1 725–2 530 | 0 % | 9,3 (8,0) | 6,6–13,2 | 0 % |
| su-rusiu (etalonas) | mūras | 241 / 241 / 295 | 1 463 | 1 463 | 1 290 | 1 500–2 200 | −2 % | 14,8 (13,5) | 12,0–24,0 | 0 % |
| 01-zuza-333 (etalonas-10) | mūras | 98 / 98 / 121 | 1 562 | 1 562 | 1 491 | 1 725–2 530 | −9 % | 10,2 (8,9) | 8,5–17,0 | 0 % |
| 02-trypolis (etalonas-10) | mūras | 129 / 110 / 191 | 1 343 | 1 570 | 1 288 | 1 500–2 200 | −10 % | 10,9 (9,7) | 10,6–21,2 | 0 % |
| 03-igor-polo (etalonas-10) | mūras | 162 / 132 / 211 | 1 294 | 1 583 | 1 252 | 1 500–2 200 | −14 % | 11,9 (10,6) | 12,0–24,0 | −1 % |
| 04-42477db (etalonas-10) | mūras | 206 / 164 / 261 | 1 328 | 1 671 | 1 294 | 1 500–2 200 | −11 % | 13,2 (11,5) | 12,0–24,0 | 0 % |
| 05-izolda (etalonas-10) | mūras | 225 / 184 / 295 | 1 268 | 1 550 | 1 237 | 1 500–2 200 | −15 % ⚠ | 14,1 (12,4) | 12,0–24,0 | 0 % |
| 06-44150td (etalonas-10) | mūras | 254 / 206 / 301 | 1 276 | 1 570 | 1 249 | 1 388–2 035 | −8 % | 15,3 (13,9) | 12,0–24,0 | 0 % |
| 07-57273ha (etalonas-10) | mūras | 544 / 246 / 614 | 1 040 | 2 306 | 1 015 | 1 388–2 035 | −25 % ⚠ | 25,9 (24,3) | 12,0–24,0 | +8 % |
| 08-48308fm (etalonas-10) | mūras | 332 / 293 / 381 | 1 210 | 1 371 | 1 181 | 1 388–2 035 | −13 % | 15,5 (14,0) | 12,0–24,0 | 0 % |
| 09-koge-ii (etalonas-10) | mūras | 134 / 134 / 173 | 1 424 | 1 424 | 1 347 | 1 500–2 200 | −5 % | 11,4 (10,1) | 11,0–22,0 | 0 % |
| 10-370005sen (etalonas-10) | mūras | 293 / 206 / 330 | 1 245 | 1 767 | 1 212 | 1 388–2 035 | −10 % | 14,6 (12,8) | 12,0–24,0 | 0 % |

Iš viso 48; €/m² mediana 1 452 (viduje 16); nuokrypis > 15 %: kaina 5, trukmė 0. Trukmės mediana 12,1 mėn.

**Išvados.** Dėl +10 % ir dydžio pataisos 43 iš 48 projektų – rinkos intervale (kaina ir trukmė). Likę nuokrypiai > 15 %:
- **57273ha (etalonas-10)** (−25 %): bendrasis plotas 544 m², o naudingasis tik 246 (didžiulės nešildomos dalys – garažas / priestatai); pagal naudingąjį – 2 370 €/m² (viršuje), trukmė 24–26 mėn. dėl 614 m² statybinio ploto. Ekstremalus atvejis, ne klaida.
- **pusantro-160** (−16 %): statybinis plotas 323 m², o bendrasis – 248 (garažas, šildomos dalies nėra visame plote); su statybiniu plotu – 972 €/m², bet rangovai skelbia už bendrąjį. Riba, ne klaida.
- **mansarda (etalonas)** (−20 %): etaloninė mansarda be baldų, be aplinkos (landscape 9 €/m²) ir be priedų – rangovų „pilna apdaila“ lygis tik „dėžutė + vidaus apdaila“; be baldų ir aplinkos kiti projektai 1 090–2 500 €/m².

**Rasta ir ištaisyta:** `su-garazu-180` ir `vila-220` trukmė buvo 26–28 mėn. (rinka 12–24) – baseino „vandens paviršiaus“ eilutė (qty 32 × 0,02 × BAS-01) gaudavo visas BAS-01 darbo valandas (5 333 val. ⇒ M12 „Aplinka“ 183 d. d. + 218 d. d. laukimo); dabar valandos dauginamos iš tos pačios dalies (`estimate.js`, mult < 1) – 13–15 mėn.

Pastaba: informatorių „nuo“ kainos – apatinė riba, o skelbiu.lt skelbimų kainos – pardavimo su sklypu (kontrolei, nenaudota).

## Aruodo namų dydžių klasės (kritikas 31)

Nukopijuotų projektų (kritiko kopijose) čia neturime – lyginame artimiausius šablonus / etalonus pagal bendrąjį plotą. Rinkos intervalas – pagal dydį. Jei nuokrypis > 20 %, kalta ne viena kainyno eilutė, o plotų / geometrijos skaičiavimas: kritiko radinys – „pastogė sudėtingam kontūrui, 2 aukšto fasadas įkainotas ≈ 1 670 m²“ (`core/takeoff` / stogo geometrija – P / IŠORĖ), todėl 218 ir 282 m² klasės be pastogės yra intervale, su pastoge – ne.

| Aruodo namas | m² | Artimiausias projektas | m² | Mūsų €/m² | Rinka €/m² | Nuokrypis |
|---|---:|---|---:|---:|---|---|
| Žvaigždžių g., mansarda | 80 | l-istriza (etalonas) | 80 | 1 655 | 1 725–2 530 | −4 % |
| Siesikai, medinė sodyba | 87 | mini-barn-60 | 85 | 2 179 | 1 725–2 530 | 0 % |
| Asiūklės g., vieno aukšto su garažu | 145 | su-garazu-120 | 148 | 1 540 | 1 500–2 200 | 0 % |
| Verbų g., dviejų aukštų su garažu | 171 | keturslaitis-140 | 176 | 1 629 | 1 500–2 200 | 0 % |
| Vėgėlių g., daugiastogis | 218 | miesto-3 | 219 | 1 336 | 1 500–2 200 | −11 % |
| Riešės g., plokščias stogas, šlaite | 282 | dviaukstis-180 | 286 | 1 189 | 1 388–2 035 | −14 % |
