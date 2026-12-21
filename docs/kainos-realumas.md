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
| cabin-40 | 56 | 703 | 431–885 | 0 % | 1 351 | 575–1 265 | +7 % | 2 632 | 1 725–2 530 | +4 % |
| jaukus-80 | 104 | 543 | 375–770 | 0 % | 959 | 500–1 100 | 0 % | 1 833 | 1 500–2 200 | 0 % |
| seimos-100 | 132 | 497 | 375–770 | 0 % | 872 | 500–1 100 | 0 % | 1 653 | 1 500–2 200 | 0 % |
| su-garazu-120 | 148 | 493 | 375–770 | 0 % | 860 | 500–1 100 | 0 % | 1 592 | 1 500–2 200 | 0 % |
| erdvus-120 | 158 | 463 | 375–770 | 0 % | 825 | 500–1 100 | 0 % | 1 633 | 1 500–2 200 | 0 % |
| l-150 | 188 | 449 | 375–770 | 0 % | 871 | 500–1 100 | 0 % | 1 577 | 1 500–2 200 | 0 % |
| su-garazu-180 | 250 | 427 | 375–770 | 0 % | 745 | 500–1 100 | 0 % | 1 484 | 1 500–2 200 | −1 % |
| atriumas-170 | 220 | 387 | 375–770 | 0 % | 697 | 500–1 100 | 0 % | 1 400 | 1 500–2 200 | −7 % |
| barn-90 | 115 | 551 | 375–770 | 0 % | 1 079 | 500–1 100 | 0 % | 1 978 | 1 500–2 200 | 0 % |
| barn-15 | 198 | 333 | 375–770 | −11 % | 692 | 500–1 100 | 0 % | 1 453 | 1 500–2 200 | −3 % |
| mansarda-130 | 203 | 344 | 375–770 | −8 % | 678 | 500–1 100 | 0 % | 1 379 | 1 500–2 200 | −8 % |
| klasika-mansarda | 196 | 339 | 375–770 | −10 % | 705 | 500–1 100 | 0 % | 1 474 | 1 500–2 200 | −2 % |
| kubas-160 | 192 | 453 | 375–770 | 0 % | 860 | 500–1 100 | 0 % | 1 659 | 1 500–2 200 | 0 % |
| dviaukstis-terasa | 206 | 430 | 375–770 | 0 % | 730 | 500–1 100 | 0 % | 1 427 | 1 500–2 200 | −5 % |
| su-rusiu | 243 | 522 | 375–770 | 0 % | 790 | 500–1 100 | 0 % | 1 481 | 1 500–2 200 | −1 % |
| miesto-3 | 219 | 332 | 375–770 | −12 % | 685 | 500–1 100 | 0 % | 1 384 | 1 500–2 200 | −8 % |
| dvibutis | 320 | 336 | 347–712 | −3 % | 563 | 463–1 018 | 0 % | 1 216 | 1 388–2 035 | −12 % |
| vila-220 | 375 | 296 | 347–712 | −15 % | 541 | 463–1 018 | 0 % | 1 224 | 1 388–2 035 | −12 % |
| keturslaitis-140 | 176 | 465 | 375–770 | 0 % | 892 | 500–1 100 | 0 % | 1 669 | 1 500–2 200 | 0 % |
| drugelis-110 | 139 | 466 | 375–770 | 0 % | 1 004 | 500–1 100 | 0 % | 1 732 | 1 500–2 200 | 0 % |
| vienslaitis-100 | 130 | 487 | 375–770 | 0 % | 917 | 500–1 100 | 0 % | 1 683 | 1 500–2 200 | 0 % |
| zalias-130 | 155 | 402 | 375–770 | 0 % | 760 | 500–1 100 | 0 % | 1 479 | 1 500–2 200 | −1 % |
| skandinaviskas-120 | 165 | 478 | 375–770 | 0 % | 906 | 500–1 100 | 0 % | 1 639 | 1 500–2 200 | 0 % |
| dviaukstis-180 | 286 | 352 | 347–712 | 0 % | 594 | 463–1 018 | 0 % | 1 226 | 1 388–2 035 | −12 % |
| kompaktiskas-110 | 141 | 436 | 375–770 | 0 % | 802 | 500–1 100 | 0 % | 1 543 | 1 500–2 200 | 0 % |
| sodyba-pirtis | 150 | 492 | 375–770 | 0 % | 878 | 500–1 100 | 0 % | 1 717 | 1 500–2 200 | 0 % |
| su-kabinetu-garazu | 371 | 328 | 347–712 | −5 % | 570 | 463–1 018 | 0 % | 1 149 | 1 388–2 035 | −17 % |
| mini-barn-60 | 85 | 600 | 431–885 | 0 % | 1 177 | 575–1 265 | 0 % | 2 232 | 1 725–2 530 | 0 % |
| pusantro-160 | 248 | 325 | 375–770 | −13 % | 617 | 500–1 100 | 0 % | 1 296 | 1 500–2 200 | −14 % |
| du-aukstai-poslinkis (etalonas) | 105 | 515 | 375–770 | 0 % | 908 | 500–1 100 | 0 % | 1 656 | 1 500–2 200 | 0 % |
| l-istriza (etalonas) | 80 | 603 | 431–885 | 0 % | 982 | 575–1 265 | 0 % | 1 729 | 1 725–2 530 | 0 % |
| l-virtuve (etalonas) | 96 | 547 | 431–885 | 0 % | 915 | 575–1 265 | 0 % | 1 620 | 1 725–2 530 | −6 % |
| mansarda-130 (etalonas) | 202 | 353 | 375–770 | −6 % | 689 | 500–1 100 | 0 % | 1 369 | 1 500–2 200 | −9 % |
| mansarda (etalonas) | 131 | 379 | 375–770 | 0 % | 674 | 500–1 100 | 0 % | 1 250 | 1 500–2 200 | −17 % |
| rusys (etalonas) | 129 | 631 | 375–770 | 0 % | 894 | 500–1 100 | 0 % | 1 516 | 1 500–2 200 | 0 % |
| seimos-100 (etalonas) | 131 | 529 | 375–770 | 0 % | 908 | 500–1 100 | 0 % | 1 687 | 1 500–2 200 | 0 % |
| sklypas (etalonas) | 71 | 658 | 431–885 | 0 % | 1 126 | 575–1 265 | 0 % | 2 393 | 1 725–2 530 | 0 % |
| su-rusiu (etalonas) | 241 | 527 | 375–770 | 0 % | 797 | 500–1 100 | 0 % | 1 490 | 1 500–2 200 | −1 % |
| 01-zuza-333 (etalonas-10) | 98 | 571 | 431–885 | 0 % | 957 | 575–1 265 | 0 % | 1 629 | 1 725–2 530 | −6 % |
| 02-trypolis (etalonas-10) | 129 | 432 | 375–770 | 0 % | 743 | 500–1 100 | 0 % | 1 421 | 1 500–2 200 | −5 % |
| 03-igor-polo (etalonas-10) | 162 | 445 | 375–770 | 0 % | 739 | 500–1 100 | 0 % | 1 347 | 1 500–2 200 | −10 % |
| 04-42477db (etalonas-10) | 206 | 374 | 375–770 | −0 % | 704 | 500–1 100 | 0 % | 1 319 | 1 500–2 200 | −12 % |
| 05-izolda (etalonas-10) | 225 | 555 | 375–770 | 0 % | 754 | 500–1 100 | 0 % | 1 296 | 1 500–2 200 | −14 % |
| 06-44150td (etalonas-10) | 254 | 584 | 347–712 | 0 % | 781 | 463–1 018 | 0 % | 1 295 | 1 388–2 035 | −7 % |
| 07-57273ha (etalonas-10) | 544 | 532 | 347–712 | 0 % | 713 | 463–1 018 | 0 % | 1 050 | 1 388–2 035 | −24 % ⚠ |
| 08-48308fm (etalonas-10) | 332 | 400 | 347–712 | 0 % | 759 | 463–1 018 | 0 % | 1 262 | 1 388–2 035 | −9 % |
| 09-koge-ii (etalonas-10) | 134 | 474 | 375–770 | 0 % | 795 | 500–1 100 | 0 % | 1 484 | 1 500–2 200 | −1 % |
| 10-370005sen (etalonas-10) | 293 | 524 | 347–712 | 0 % | 823 | 463–1 018 | 0 % | 1 278 | 1 388–2 035 | −8 % |

Iš viso 48 projektų; medianos: karkasas 466, dėžutė 797, pilna 1 484 €/m²; dėžutė / pilna = 53 % (rinka „40–50 %“). Už ribos > 20 %: 1.

## Kas iškrenta ir kodėl

- **07-57273ha (etalonas-10)** – pilna apdaila 1 050 €/m² (rinka 1 388–2 035, −24 %): kalčiausias etapas mep (113 vs mediana 243 €/m²; INZ-02 17, ELE-48 10, GRI-02 9). **Paaiškinta (riba 30 %):** bendrasis plotas 544 m², o šildomas / naudingasis tik 246 m² (didelis nešildomas garažas / priestatai) – inžinerija ir apdaila skaičiuojama šildomai daliai, todėl €/m² pagal bendrąjį plotą žemas; pagal naudingąjį plotą – ~2 370 €/m² (viršuje). Tai matavimo vienetas, ne kainyno klaida; rangovai skelbia už bendrąjį plotą.

## Ties riba (nuokrypis 10–20 %)

- barn-15 – karkasas 333 €/m² (rinka 375–770, −11 %); didžiausias skirtumas nuo medianos: shell (157 vs mediana 205 €/m²; SIE-01 65, PER-01 48, SIE-05 37).
- miesto-3 – karkasas 332 €/m² (rinka 375–770, −12 %); didžiausias skirtumas nuo medianos: roof (66 vs mediana 266 €/m²; STO-04 27, STD-06 26, SIL-05 5).
- dvibutis – pilna apdaila 1 216 €/m² (rinka 1 388–2 035, −12 %); didžiausias skirtumas nuo medianos: roof (143 vs mediana 266 €/m²; STO-01 64, STD-01 48, STK-01 10).
- vila-220 – karkasas 296 €/m² (rinka 347–712, −15 %); didžiausias skirtumas nuo medianos: roof (92 vs mediana 266 €/m²; STO-04 41, STD-06 37, SIL-05 7).
- dviaukstis-180 – pilna apdaila 1 226 €/m² (rinka 1 388–2 035, −12 %); didžiausias skirtumas nuo medianos: roof (152 vs mediana 266 €/m²; STO-01 63, STD-01 47, STK-01 10).
- su-kabinetu-garazu – pilna apdaila 1 149 €/m² (rinka 1 388–2 035, −17 %); didžiausias skirtumas nuo medianos: roof (147 vs mediana 266 €/m²; STO-02 62, STD-01 42, STK-01 9).
- pusantro-160 – pilna apdaila 1 296 €/m² (rinka 1 500–2 200, −14 %); didžiausias skirtumas nuo medianos: shell (154 vs mediana 205 €/m²; SIE-01 63, PER-01 53, SIE-05 33).
- mansarda (etalonas) – pilna apdaila 1 250 €/m² (rinka 1 500–2 200, −17 %); didžiausias skirtumas nuo medianos: furniture (0 vs mediana 95 €/m²; ).
- 03-igor-polo (etalonas-10) – pilna apdaila 1 347 €/m² (rinka 1 500–2 200, −10 %); didžiausias skirtumas nuo medianos: furniture (0 vs mediana 95 €/m²; ).
- 04-42477db (etalonas-10) – pilna apdaila 1 319 €/m² (rinka 1 500–2 200, −12 %); didžiausias skirtumas nuo medianos: roof (109 vs mediana 266 €/m²; STO-03 39, STD-01 31, STK-01 9).
- 05-izolda (etalonas-10) – pilna apdaila 1 296 €/m² (rinka 1 500–2 200, −14 %); didžiausias skirtumas nuo medianos: furniture (0 vs mediana 95 €/m²; ).

Dėsningumas: dideli ir dviejų aukštų namai pigesni už „nuo“ kainas – stogas ir pamatai tenka mažesniam plotui vienam bendrojo ploto m² (stogas 140–150 vs ~270 €/m² vieno aukšto), etalonai – be baldų (0 vs ~95 €/m²). Rangovų „nuo“ kainos – apatinė riba, todėl nuokrypis žemyn iki −20 % laikomas priimtinu, o aukštyn – ne (kainos jau +10 %). Jei rinkos intervalas pasikeis (naujos nuorodos), keiskite `MARKET` šiame faile ir šaltinių lentelę.
