# Pjūviai ir fasadai: laiptų pjūvis, angų grandinės, mazgas „Stogas–lubos“

Sugeneruota: 2026-12-14 05:25 · `node tests/pjuviai-fasadai-mazgai.js` · visi 29 šablonai.

**Rezultatas: laiptų pjūviai 13/13, fasadų angų grandinės 116/116, M-6 5/5, konsolės klaidų 0.**

## 1. Laiptų pjūvis

Pjūvis išilgai laiptų žygio (tiesių – per vidurį, L / U – per pirmą maršą). Jei numatytasis ar naudotojo pjūvis jau eina išilgai laiptų, laiptų duomenys pažymimi jame (A–A); kitaip sudaromas atskiras lapas „Laiptų pjūvis L–L“ (B-39), o jo linija pažymima aukštų planuose. Pjūvyje: pakopos pagal `N.stairGeom` (skaičius, h, b), vertikali pakopų grandinė, turėklo aukščio matmuo (`N.stairGeom().rail.h`), prošvaisa virš laiptų (vertikaliai nuo pakopų briaunų linijos iki perdangos, angoje – iki aukštesnio aukšto lubų; riba 2,0 m – prielaida, tikslinama). Tie patys duomenys – lapo pastabose. Pjūviai įeina į pilną PDF, DXF ir PP paketą.

| Šablonas | Laiptai | Lapas | Pakopų | h × b, cm | 2h + b | Turėklas, mm | Prošvaisa, mm | = N.stairGeom |
|---|---|---|---|---|---|---|---|---|
| barn-15 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2690 | taip |
| mansarda-130 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2690 | taip |
| klasika-mansarda | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2690 | taip |
| kubas-160 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2990 | taip |
| dviaukstis-terasa | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2990 | taip |
| miesto-3 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2990 | taip |
| dvibutis | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2890 | taip |
| vila-220 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 3090 | taip |
| dviaukstis-180 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2990 | taip |
| kompaktiskas-110 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2890 | taip |
| su-kabinetu-garazu | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2990 | taip |
| pusantro-160 | straight | Pjūvis A–A | 16 | 19,4 × 25,3 | 64,1 | 900 | 2690 | taip |
| dviaukstis-180 (L laiptai) | L | Laiptų pjūvis L–L | 17 | 18,2 × 25,3 | 61,8 | 900 | 3350 | taip |

## 2. Fasadų angų grandinės

Apačioje – žemiausio aukšto angų grandinė (jei tekstai netelpa – mažesnis šriftas, grandinė nebepraleidžiama), viršuje – kiekvieno aukštesnio aukšto angų eilutė, kairėje – vertikali palangių ir sąramų grandinė (kartu su grindų lygiais ir žeme). Tikrinama, kad kiekvienos matomos angos kraštai būtų jos aukšto grandinėje (±1,5 cm), o palangė ir sąrama – vertikalioje (±6 cm, artimesnės žymos sujungiamos).

Fasadų: 116, angų: 378, be klaidų: 116.

| Šablonas | Fasadas | Angų | Horizontalių eilučių | Vertikalios žymos | Trūksta (horiz. / vert.) |
|---|---|---|---|---|---|
| cabin-40 | S | 4 | 1 | 6 | 0 / 0 |
| cabin-40 | E | 0 | 1 | 1 | 0 / 0 |
| cabin-40 | N | 3 | 1 | 6 | 0 / 0 |
| cabin-40 | W | 1 | 1 | 3 | 0 / 0 |
| jaukus-80 | S | 5 | 1 | 7 | 0 / 0 |
| jaukus-80 | E | 0 | 1 | 1 | 0 / 0 |
| jaukus-80 | N | 4 | 1 | 6 | 0 / 0 |
| jaukus-80 | W | 1 | 1 | 3 | 0 / 0 |
| seimos-100 | S | 5 | 1 | 7 | 0 / 0 |
| seimos-100 | E | 0 | 1 | 1 | 0 / 0 |
| seimos-100 | N | 5 | 1 | 6 | 0 / 0 |
| seimos-100 | W | 1 | 1 | 3 | 0 / 0 |
| su-garazu-120 | S | 6 | 1 | 7 | 0 / 0 |
| su-garazu-120 | E | 1 | 1 | 4 | 0 / 0 |
| su-garazu-120 | N | 5 | 1 | 6 | 0 / 0 |
| su-garazu-120 | W | 1 | 1 | 3 | 0 / 0 |
| erdvus-120 | S | 6 | 1 | 7 | 0 / 0 |
| erdvus-120 | E | 0 | 1 | 1 | 0 / 0 |
| erdvus-120 | N | 5 | 1 | 7 | 0 / 0 |
| erdvus-120 | W | 1 | 1 | 3 | 0 / 0 |
| l-150 | S | 7 | 1 | 8 | 0 / 0 |
| l-150 | E | 1 | 1 | 3 | 0 / 0 |
| l-150 | N | 5 | 1 | 7 | 0 / 0 |
| l-150 | W | 1 | 1 | 3 | 0 / 0 |

## 3. Mazgas M-6 „Stogas–lubos“

Nauja `N.Layers.ceiling(p, aukštas)`: viršutinio aukšto lubos iš viršaus į apačią – tikroji perdanga (PER-01 gelžbetoninė, storis pagal aukšto perdangą; PER-02 medinės sijos su vata ir garo izoliacija), pastogėje – sąvaržos, plokščiame stoge perdanga yra stogo sluoksniuose; po ja – lubų apdaila pagal vyraujantį viršutinio aukšto patalpų lubų tipą (`r.ceil`): GK ant pakabinamų profilių / tašų, įtempiamos lubos, medinės dailylentės. Trys variantai: šlaitinis stogas virš perdangos, pastogės nuožulnios ir horizontalios lubos, plokščias stogas. Sluoksnių storiai tikrinami ir `tests/mazgai-sluoksniai.js`.

| Šablonas | Perdanga | Lubos | Atvejis | Pavadinimas | Lubų sluoksniai | ✓ |
|---|---|---|---|---|---|---|
| seimos-100 | PER-01 | ceil-gk-white | šlaitinis | Mazgas M-6: Stogas–lubos (perdanga po stogu) | Gelžbetoninė perdanga | Pakabinamų lubų profiliai CD60 (instaliacinis tarpas) | Gipso kartono plokštė | taip |
| seimos-100 | PER-02 | ceil-stretch | šlaitinis | Mazgas M-6: Stogas–lubos (perdanga po stogu) | OSB plokštė 22 mm (pastogės paklotas) | Medinės sijos 50×200 su mineraline vata | Garo izoliacinė plėvelė | Ertmė iki įtempiamų lubų (perimetro profilis) | Įtempiamų lubų plėvelė | taip |
| seimos-100 | PER-01 | ceil-wood-light | šlaitinis | Mazgas M-6: Stogas–lubos (perdanga po stogu) | Gelžbetoninė perdanga | Tašai 25×50 | Medinės dailylentės | taip |
| mansarda-130 | PER-01 | ceil-gk-white | pastogė | Mazgas M-6: Nuožulnios ir horizontalios pastogės lubos | Sąvaržos 50×150 (horizontalios lubos) | Lubų tašai 25×50 | Gipso kartono plokštė | taip |
| kubas-160 | PER-01 | ceil-wood-dark | plokščias | Mazgas M-6: Plokščias stogas–lubos | Tašai 25×50 | Medinės dailylentės | taip |

![Laiptų pjūvis](pjuviai-fasadai-mazgai-stairs.png)

![Laiptų pjūvis L–L](pjuviai-fasadai-mazgai-stairsL.png)

![Fasadas](pjuviai-fasadai-mazgai-elev.png)

![M-6](pjuviai-fasadai-mazgai-m6.png)


