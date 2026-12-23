# Kainų realumo patikra (K, 2026-12-21)

Generuota: `node tests/kainos-realumas.js --write`. Kiekvieno šablono bendra kaina €/m² (STR bendrasis plotas, su PVM, rinka +10 % jau įskaičiuota) trijuose baigtumo lygiuose palyginta su LT rinkos intervalais.
Ribos pakoreguotos pagal dydį (< 100 m² +15 %, > 250 m² −7,5 %; `data/informatoriai/patikra-m2.csv` „tipo_priedas“). Kas iškrenta už intervalo > 20 % – ⚠ ir nurodytas kalčiausias etapas su didžiausiomis eilutėmis.

## Rinkos intervalai ir šaltiniai

| Lygis | Ką apima | Intervalas €/m² | Šaltiniai (nuoroda, data) |
|---|---|---|---|
| Karkasas | paruošimas, pamatai, sienos / perdangos, stogo konstrukcija | 375–770 | apačia: SIP „dėžutė su pamatais“, be langų, inžinerijos ir apdailos – 375 €/m² ([finonamai.lt](https://finonamai.lt/informacija/karkasiniu-namu-statybos-ikainiai/), data nenurodyta, patikrinta 2026-12-21); viršus – **prielaida, tikslinama**: 70 % dėžutės viršaus (tiesioginio karkaso šaltinio LT nėra) |
| Dėžutė | karkasas + visas stogas, langai ir durys, fasadas (be inžinerijos ir vidaus apdailos) | 500–1 100 | apačia: „namo dėžutė (apie 40–50 % baigtumo) nuo 500 €/m²“ ([paslaugos.lt](https://paslaugos.lt/statybos-darbai-us1176), skelbimas aktyvus 2026-12-20); 100–120 m² namo dėžutė ≈ 60–70 tūkst. € = 500–700 €/m² ([finonamai.lt](https://finonamai.lt/informacija/nauos-statybos-namas/), paieška 2026-12-21); viršus – **prielaida**: 50 % × 2 200 |
| Pilna apdaila | visa sąmata (ir baldai, aplinka) | 1 500–2 200 | [paslaugos.lt](https://paslaugos.lt/statybos-darbai-us1176) 100 % nuo 1 500 (2026-12-20); mūrinis 2 aukštų A++ 1 500–2 000 ([paslaugos.lt Klausk profesionalu](https://paslaugos.lt/klausk-profesionalu/kiek-kainuotu-statyti-nama-vidutines-klases-qid27420), apie 2024); su PVM skelbimas 1 815–2 178 (skelbiu.lt 43283325); 85 % → 100 % +500–800 (finonamai.lt, 2025–2026); visi įrašai – `data/informatoriai/patikra-m2.csv` |

Pastaba: visi šaltiniai – rangovų „nuo“ kainos (apatinė riba) ir paslaugų portalų tekstai, ne audituota statistika; karkaso šaltinis silpniausias (vienas, SIP technologijos).

## Šablonai ir etalonai

| Projektas | Bendr. m² | Karkasas €/m² | Rinka | Nuokr. | Dėžutė €/m² | Rinka | Nuokr. | Pilna €/m² | Rinka | Nuokr. |
|---|---:|---:|---|---:|---:|---|---:|---:|---|---:|
| cabin-40 | 56 | 712 | 431–885 | 0 % | 1 375 | 575–1 265 | +9 % | 2 679 | 1 725–2 530 | +6 % |
| jaukus-80 | 104 | 551 | 375–770 | 0 % | 978 | 500–1 100 | 0 % | 1 870 | 1 500–2 200 | 0 % |
| seimos-100 | 132 | 506 | 375–770 | 0 % | 889 | 500–1 100 | 0 % | 1 689 | 1 500–2 200 | 0 % |
| su-garazu-120 | 148 | 502 | 375–770 | 0 % | 878 | 500–1 100 | 0 % | 1 639 | 1 500–2 200 | 0 % |
| erdvus-120 | 158 | 471 | 375–770 | 0 % | 840 | 500–1 100 | 0 % | 1 665 | 1 500–2 200 | 0 % |
| l-150 | 188 | 458 | 375–770 | 0 % | 888 | 500–1 100 | 0 % | 1 609 | 1 500–2 200 | 0 % |
| su-garazu-180 | 250 | 436 | 375–770 | 0 % | 760 | 500–1 100 | 0 % | 1 527 | 1 500–2 200 | 0 % |
| atriumas-170 | 220 | 395 | 375–770 | 0 % | 712 | 500–1 100 | 0 % | 1 439 | 1 500–2 200 | −4 % |
| barn-90 | 115 | 559 | 375–770 | 0 % | 1 098 | 500–1 100 | 0 % | 2 014 | 1 500–2 200 | 0 % |
| barn-15 | 198 | 342 | 375–770 | −9 % | 711 | 500–1 100 | 0 % | 1 489 | 1 500–2 200 | −1 % |
| mansarda-130 | 203 | 353 | 375–770 | −6 % | 727 | 500–1 100 | 0 % | 1 451 | 1 500–2 200 | −3 % |
| klasika-mansarda | 196 | 348 | 375–770 | −7 % | 724 | 500–1 100 | 0 % | 1 507 | 1 500–2 200 | 0 % |
| kubas-160 | 192 | 462 | 375–770 | 0 % | 877 | 500–1 100 | 0 % | 1 697 | 1 500–2 200 | 0 % |
| dviaukstis-terasa | 206 | 439 | 375–770 | 0 % | 748 | 500–1 100 | 0 % | 1 465 | 1 500–2 200 | −2 % |
| su-rusiu | 243 | 531 | 375–770 | 0 % | 805 | 500–1 100 | 0 % | 1 518 | 1 500–2 200 | 0 % |
| miesto-3 | 219 | 341 | 375–770 | −9 % | 705 | 500–1 100 | 0 % | 1 424 | 1 500–2 200 | −5 % |
| dvibutis | 320 | 345 | 347–712 | −1 % | 580 | 463–1 018 | 0 % | 1 248 | 1 388–2 035 | −10 % |
| vila-220 | 375 | 305 | 347–712 | −12 % | 555 | 463–1 018 | 0 % | 1 266 | 1 388–2 035 | −9 % |
| keturslaitis-140 | 176 | 474 | 375–770 | 0 % | 907 | 500–1 100 | 0 % | 1 700 | 1 500–2 200 | 0 % |
| drugelis-110 | 139 | 474 | 375–770 | 0 % | 1 018 | 500–1 100 | 0 % | 1 764 | 1 500–2 200 | 0 % |
| vienslaitis-100 | 130 | 495 | 375–770 | 0 % | 936 | 500–1 100 | 0 % | 1 721 | 1 500–2 200 | 0 % |
| zalias-130 | 155 | 410 | 375–770 | 0 % | 775 | 500–1 100 | 0 % | 1 511 | 1 500–2 200 | 0 % |
| skandinaviskas-120 | 165 | 487 | 375–770 | 0 % | 924 | 500–1 100 | 0 % | 1 673 | 1 500–2 200 | 0 % |
| dviaukstis-180 | 286 | 361 | 347–712 | 0 % | 612 | 463–1 018 | 0 % | 1 268 | 1 388–2 035 | −9 % |
| kompaktiskas-110 | 141 | 445 | 375–770 | 0 % | 825 | 500–1 100 | 0 % | 1 585 | 1 500–2 200 | 0 % |
| sodyba-pirtis | 150 | 500 | 375–770 | 0 % | 895 | 500–1 100 | 0 % | 1 751 | 1 500–2 200 | 0 % |
| su-kabinetu-garazu | 371 | 336 | 347–712 | −3 % | 586 | 463–1 018 | 0 % | 1 187 | 1 388–2 035 | −14 % |
| mini-barn-60 | 85 | 609 | 431–885 | 0 % | 1 198 | 575–1 265 | 0 % | 2 276 | 1 725–2 530 | 0 % |
| pusantro-160 | 248 | 335 | 375–770 | −11 % | 635 | 500–1 100 | 0 % | 1 339 | 1 500–2 200 | −11 % |
| du-aukstai-poslinkis (etalonas) | 105 | 524 | 375–770 | 0 % | 932 | 500–1 100 | 0 % | 1 699 | 1 500–2 200 | 0 % |
| l-istriza (etalonas) | 80 | 612 | 431–885 | 0 % | 1 001 | 575–1 265 | 0 % | 1 768 | 1 725–2 530 | 0 % |
| l-virtuve (etalonas) | 96 | 556 | 431–885 | 0 % | 935 | 575–1 265 | 0 % | 1 656 | 1 725–2 530 | −4 % |
| mansarda-130 (etalonas) | 202 | 362 | 375–770 | −3 % | 737 | 500–1 100 | 0 % | 1 442 | 1 500–2 200 | −4 % |
| mansarda (etalonas) | 131 | 388 | 375–770 | 0 % | 695 | 500–1 100 | 0 % | 1 289 | 1 500–2 200 | −14 % |
| rusys (etalonas) | 129 | 640 | 375–770 | 0 % | 911 | 500–1 100 | 0 % | 1 551 | 1 500–2 200 | 0 % |
| seimos-100 (etalonas) | 131 | 538 | 375–770 | 0 % | 926 | 500–1 100 | 0 % | 1 725 | 1 500–2 200 | 0 % |
| sklypas (etalonas) | 71 | 667 | 431–885 | 0 % | 1 148 | 575–1 265 | 0 % | 2 431 | 1 725–2 530 | 0 % |
| su-rusiu (etalonas) | 241 | 536 | 375–770 | 0 % | 812 | 500–1 100 | 0 % | 1 526 | 1 500–2 200 | 0 % |
| 01-zuza-333 (etalonas-10) | 98 | 580 | 431–885 | 0 % | 977 | 575–1 265 | 0 % | 1 667 | 1 725–2 530 | −3 % |
| 02-trypolis (etalonas-10) | 129 | 442 | 375–770 | 0 % | 765 | 500–1 100 | 0 % | 1 471 | 1 500–2 200 | −2 % |
| 03-igor-polo (etalonas-10) | 162 | 454 | 375–770 | 0 % | 760 | 500–1 100 | 0 % | 1 403 | 1 500–2 200 | −6 % |
| 04-42477db (etalonas-10) | 206 | 383 | 375–770 | 0 % | 725 | 500–1 100 | 0 % | 1 374 | 1 500–2 200 | −8 % |
| 05-izolda (etalonas-10) | 225 | 564 | 375–770 | 0 % | 769 | 500–1 100 | 0 % | 1 340 | 1 500–2 200 | −11 % |
| 06-44150td (etalonas-10) | 254 | 593 | 347–712 | 0 % | 795 | 463–1 018 | 0 % | 1 343 | 1 388–2 035 | −3 % |
| 07-57273ha (etalonas-10) | 544 | 540 | 347–712 | 0 % | 727 | 463–1 018 | 0 % | 1 116 | 1 388–2 035 | −20 % |
| 08-48308fm (etalonas-10) | 332 | 414 | 347–712 | 0 % | 781 | 463–1 018 | 0 % | 1 307 | 1 388–2 035 | −6 % |
| 09-koge-ii (etalonas-10) | 134 | 483 | 375–770 | 0 % | 819 | 500–1 100 | 0 % | 1 527 | 1 500–2 200 | 0 % |
| 10-370005sen (etalonas-10) | 293 | 532 | 347–712 | 0 % | 837 | 463–1 018 | 0 % | 1 326 | 1 388–2 035 | −4 % |

Iš viso 48 projektų; medianos: karkasas 474, dėžutė 819, pilna 1 527 €/m²; dėžutė / pilna = 53 % (rinka „40–50 %“). Už ribos > 20 %: 0.

## Kas iškrenta ir kodėl

Niekas neiškrenta > 20 %.

## Ties riba (nuokrypis 10–20 %)

- dvibutis – pilna apdaila 1 248 €/m² (rinka 1 388–2 035, −10 %); didžiausias skirtumas nuo medianos: roof (143 vs mediana 267 €/m²; STO-01 64, STD-01 48, STK-01 10).
- vila-220 – karkasas 305 €/m² (rinka 347–712, −12 %); didžiausias skirtumas nuo medianos: roof (91 vs mediana 267 €/m²; STO-04 41, STD-06 37, SIL-05 7).
- su-kabinetu-garazu – pilna apdaila 1 187 €/m² (rinka 1 388–2 035, −14 %); didžiausias skirtumas nuo medianos: roof (148 vs mediana 267 €/m²; STO-02 62, STD-01 42, STK-01 9).
- pusantro-160 – karkasas 335 €/m² (rinka 375–770, −11 %); didžiausias skirtumas nuo medianos: shell (154 vs mediana 205 €/m²; SIE-01 63, PER-01 53, SIE-05 33).
- mansarda (etalonas) – pilna apdaila 1 289 €/m² (rinka 1 500–2 200, −14 %); didžiausias skirtumas nuo medianos: furniture (0 vs mediana 95 €/m²; ).
- 05-izolda (etalonas-10) – pilna apdaila 1 340 €/m² (rinka 1 500–2 200, −11 %); didžiausias skirtumas nuo medianos: furniture (0 vs mediana 95 €/m²; ).
- 07-57273ha (etalonas-10) – pilna apdaila 1 116 €/m² (rinka 1 388–2 035, −20 %); didžiausias skirtumas nuo medianos: mep (113 vs mediana 244 €/m²; INZ-02 17, ELE-48 10, GRI-02 9).

Dėsningumas: dideli ir dviejų aukštų namai pigesni už „nuo“ kainas – stogas ir pamatai tenka mažesniam plotui vienam bendrojo ploto m² (stogas 140–150 vs ~270 €/m² vieno aukšto), etalonai – be baldų (0 vs ~95 €/m²). Rangovų „nuo“ kainos – apatinė riba, todėl nuokrypis žemyn iki −20 % laikomas priimtinu, o aukštyn – ne (kainos jau +10 %). Jei rinkos intervalas pasikeis (naujos nuorodos), keiskite `MARKET` šiame faile ir šaltinių lentelę.
