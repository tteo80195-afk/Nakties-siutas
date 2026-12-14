# Tikslumo invariantai, 2 dalis: generatoriaus sėklos, lokalumas, geometrija

Sugeneruota 2026-12-14 12:28 UTC (`node tests/tikslumas-invariantai-2.js`), 231 s. Projektai: 88 (29 šablonai, 9 auksiniai projektai, 50 generatoriaus sėklų).

**Suvestinė:** patikrinimų 3306: 3118 ok, 10 netaikoma, 176 žinomi radiniai (TK-303 determ.tvarka – 88, TK-103 geom.sienos.grynasis – 88), 2 radiniai TK-31x, 0 nauji neužregistruoti pažeidimai. Mutacijų pagauta 13/13.

Papildo `tests/tikslumas-invariantai.js` (7 invariantai su DOM, PDF, XLSX, CSV, IFC, DXF). Čia – modelio lygmuo (be DOM eksporto). Tolerancijos: sumos ±0,01 €; plotai ±0,01 m²; sąmatos kiekiai (apvalinami iki 0,1) – ±0,05 m² vienai eilutei; neuždengta žemesnio aukšto dalis (gardelė 5 cm) – ±0,15 m².

## Invariantai (visi projektai)

| Invariantas | Patikrinimų | ok | netaikoma | žinomi | TK-31x | KLAIDA | Projektai be pažeidimų |
|---|---:|---:|---:|---:|---:|---:|---:|
| I-KAINA | 440 | 440 | 0 | 0 | 0 | 0 | 88/88 |
| I-PLOTAS | 352 | 352 | 0 | 0 | 0 | 0 | 88/88 |
| I-KIEKIS | 616 | 616 | 0 | 0 | 0 | 0 | 88/88 |
| I-BEKAINOS | 264 | 264 | 0 | 0 | 0 | 0 | 88/88 |
| I-NORMOS | 176 | 176 | 0 | 0 | 0 | 0 | 88/88 |
| I-DETERM | 314 | 226 | 0 | 88 | 0 | 0 | 0/88 |
| I8-LOKAL | 528 | 517 | 10 | 0 | 1 | 0 | 87/88 |
| I9-GEOM | 616 | 527 | 0 | 88 | 1 | 0 | 0/88 |

## Invariantai × projektai

| Projektas | I-KAINA | I-PLOTAS | I-KIEKIS | I-BEKAINOS | I-NORMOS | I-DETERM | I8-LOKAL | I9-GEOM |
|---|---|---|---|---|---|---|---|---|
| cabin-40 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| jaukus-80 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| seimos-100 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| su-garazu-120 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| erdvus-120 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| l-150 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| su-garazu-180 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| atriumas-170 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| barn-90 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| barn-15 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| mansarda-130 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| klasika-mansarda | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| kubas-160 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| dviaukstis-terasa | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| su-rusiu | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| miesto-3 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| dvibutis | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| vila-220 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| keturslaitis-140 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| drugelis-110 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| vienslaitis-100 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| zalias-130 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| skandinaviskas-120 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| dviaukstis-180 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| kompaktiskas-110 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| sodyba-pirtis | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| su-kabinetu-garazu | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| mini-barn-60 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| pusantro-160 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:du-aukstai-poslinkis | ok | ok | ok | ok | ok | žinomas | ok | TK |
| projektas:l-istriza | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:l-virtuve | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:mansarda-130 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:mansarda | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:rusys | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:seimos-100 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| projektas:sklypas | ok | ok | ok | ok | ok | žinomas | TK | žinomas |
| projektas:su-rusiu | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-01 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-02 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-03 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-04 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-05 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-06 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-07 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-08 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-09 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-10 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-11 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-12 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-13 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-14 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-15 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-16 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-17 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-18 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-19 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-20 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-21 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-22 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-23 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-24 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-25 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-26 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-27 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-28 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-29 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-30 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-31 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-32 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-33 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-34 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-35 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-36 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-37 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-38 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-39 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-40 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-41 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-42 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-43 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-44 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-45 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-46 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-47 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-48 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-49 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |
| gen-50 | ok | ok | ok | ok | ok | žinomas | ok | žinomas |

Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (TK-303, TK-103); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.

## Generatoriaus sėklos

Programa iš sėklos s (LCG, `program(s)` šiame faile), variantas (s − 1) mod 3. `N.Gen.variants(programa)`; projektas – `N.normalize(N.clone(v.p))`, kaip `N.Gen.apply`.

| Sėkla | Programa | Variantas | Plotas, m² | Aukštai | Sąmata, € | Normų klaidos generatoriuje |
|---|---|---|---:|---:|---:|---|
| 1 | 103–133 m², 2 mieg., 1 vonios, aukštai 1.5, garažas 0, kabinetas, atskira virtuvė, classic | Kompaktiškas su mansarda (compact, 1.5) | 134,56 | 2 | 202235,84 | – |
| 2 | 101–130 m², 2 mieg., 1 vonios, aukštai 2, garažas 0, atvira virtuvė, barn, sklypas 32×42 m | Dviejų aukštų L formos (L, 2) | 123,02 | 2 | 208849,36 | – |
| 3 | 123–151 m², 2 mieg., 2 vonios, aukštai 2, garažas 0, atvira virtuvė, scandi | Dviejų aukštų, vienaukštė dienos zona (split, 2) | 142,16 | 2 | 211219,89 | – |
| 4 | 121–148 m², 2 mieg., 1 vonios, aukštai any, garažas 0, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 134,58 | 1 | 224825 | – |
| 5 | 119–145 m², 2 mieg., 2 vonios, aukštai any, garažas 0, atvira virtuvė, modern, sklypas 31×31 m | L formos vieno aukšto (L, 1) | 133,75 | 1 | 205999,66 | – |
| 6 | 116–141 m², 2 mieg., 1 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi | Visi kambariai į pietus (row, 1) | 126,88 | 1 | 226420,3 | – |
| 7 | 114–138 m², 2 mieg., 2 vonios, aukštai 1, garažas 2, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 125,77 | 1 | 247995,02 | – |
| 8 | 134–157 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, atvira virtuvė, modern, sklypas 29×36 m | L formos vieno aukšto (L, 1) | 146,07 | 1 | 221508,22 | – |
| 9 | 131–153 m², 3 mieg., 2 vonios, aukštai 1.5, garažas 2, atvira virtuvė, barn | Su mansarda ir sparnu (wing, 1.5) | 178,23 | 2 | 269879,28 | – |
| 10 | 129–150 m², 3 mieg., 2 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, scandi | Kompaktiškas su mansarda (compact, 1.5) | 141,98 | 2 | 217557,96 | – |
| 11 | 127–147 m², 3 mieg., 2 vonios, aukštai 2, garažas 2, kabinetas, atvira virtuvė, modern | Dviejų aukštų L formos (L, 2) | 138,8 | 2 | 242017,19 | – |
| 12 | 124–143 m², 3 mieg., 2 vonios, aukštai any, garažas 0, atvira virtuvė, barn | Dviejų aukštų (compact, 2) | 136,15 | 2 | 219740,08 | – |
| 13 | 122–140 m², 3 mieg., 2 vonios, aukštai any, garažas 2, atvira virtuvė, scandi, sklypas 26×43 m | Kompaktiškas vieno aukšto (compact, 1) | 131,27 | 1 | 262483,72 | – |
| 14 | 145–162 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, atskira virtuvė, classic | L formos vieno aukšto (L, 1) | 151,58 | 1 | 254004,96 | – |
| 15 | 142–158 m², 3 mieg., 2 vonios, aukštai 1, garažas 2, kabinetas, atvira virtuvė, barn | Vieno aukšto su sparnu (wing, 1) | 150,5 | 1 | 298732,18 | – |
| 16 | 140–155 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi, sklypas 24×33 m | Kompaktiškas vieno aukšto (compact, 1) | 135,22 | 1 | 228814,81 | – |
| 17 | 160–194 m², 4 mieg., 3 vonios, aukštai 1, garažas 2, atskira virtuvė, classic | L formos vieno aukšto (L, 1) | 179,61 | 1 | 318008,52 | – |
| 18 | 157–190 m², 4 mieg., 2 vonios, aukštai 1.5, garažas 0, atvira virtuvė, modern | Su mansarda ir sparnu (wing, 1.5) | 180,83 | 2 | 252389,63 | – |
| 19 | 155–187 m², 4 mieg., 3 vonios, aukštai 2, garažas 1, atvira virtuvė, barn, sklypas 23×37 m | Dviejų aukštų (compact, 2) | 171,51 | 2 | 278881,94 | – |
| 20 | 153–184 m², 4 mieg., 3 vonios, aukštai 2, garažas 0, kabinetas, atskira virtuvė, classic | Dviejų aukštų L formos (L, 2) | 179,01 | 2 | 255964,33 | – |
| 21 | 150–180 m², 4 mieg., 2 vonios, aukštai any, garažas 1, kabinetas, atvira virtuvė, modern | Dviejų aukštų (compact, 2) | 164,81 | 2 | 267764,81 | – |
| 22 | 148–177 m², 4 mieg., 3 vonios, aukštai any, garažas 0, atvira virtuvė, barn, sklypas 37×42 m | Kompaktiškas vieno aukšto (compact, 1) | 164,82 | 1 | 276089,3 | – |
| 23 | 146–174 m², 4 mieg., 2 vonios, aukštai 1, garažas 1, atvira virtuvė, scandi | L formos vieno aukšto (L, 1) | 159,52 | 1 | 280984,69 | – |
| 24 | 143–170 m², 4 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | Vieno aukšto su sparnu (wing, 1) | 157,88 | 1 | 246972,06 | – |
| 25 | 166–193 m², 4 mieg., 2 vonios, aukštai 1, garažas 1, kabinetas, atvira virtuvė, barn, sklypas 35×32 m | Kompaktiškas vieno aukšto (compact, 1) | 180,6 | 1 | 305350,81 | – |
| 26 | 186–212 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, scandi | L formos su mansarda (L, 1.5) | 201,93 | 2 | 274661,49 | – |
| 27 | 183–208 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 1, atskira virtuvė, classic | Su mansarda ir sparnu (wing, 1.5) | 196,32 | 2 | 287407,41 | – |
| 28 | 181–205 m², 5 mieg., 3 vonios, aukštai 2, garažas 0, atvira virtuvė, modern, sklypas 34×36 m | Dviejų aukštų (compact, 2) | 192,5 | 2 | 264166,43 | – |
| 29 | 179–202 m², 5 mieg., 3 vonios, aukštai any, garažas 1, atvira virtuvė, scandi | L formos vieno aukšto (L, 1) | 190,83 | 1 | 318140,39 | – |
| 30 | 176–198 m², 5 mieg., 3 vonios, aukštai any, garažas 0, kabinetas, atskira virtuvė, classic | Dviejų aukštų (compact, 2) | 186,53 | 2 | 271320,98 | – |
| 31 | 174–195 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | Kompaktiškas vieno aukšto (compact, 1) | 184,91 | 1 | 256994,02 | – |
| 32 | 172–192 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, barn | L formos vieno aukšto (L, 1) | 182,37 | 1 | 296801,21 | – |
| 33 | 169–188 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atskira virtuvė, classic, sklypas 31×44 m | Vieno aukšto su sparnu (wing, 1) | 178,86 | 1 | 307759,54 | – |
| 34 | 167–185 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 0, atvira virtuvė, modern | Kompaktiškas su mansarda (compact, 1.5) | 174,89 | 2 | 250679,99 | – |
| 35 | 77–94 m², 1 mieg., 1 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, barn | L formos su mansarda (L, 1.5) | 131,58 | 2 | 195310,87 | – |
| 36 | 99–115 m², 1 mieg., 1 vonios, aukštai 2, garažas 2, atvira virtuvė, scandi, sklypas 29×33 m | Dviejų aukštų su sparnu (wing, 2) | 175,01 | 2 | 276655,7 | – |
| 37 | 97–112 m², 1 mieg., 1 vonios, aukštai 2, garažas 0, atvira virtuvė, modern | Dviejų aukštų (compact, 2) | 106,47 | 2 | 188202,91 | – |
| 38 | 95–129 m², 1 mieg., 1 vonios, aukštai any, garažas 2, atvira virtuvė, barn | L formos vieno aukšto (L, 1) | 111,19 | 1 | 228280,64 | – |
| 39 | 92–125 m², 1 mieg., 1 vonios, aukštai 1, garažas 0, atvira virtuvė, scandi, sklypas 28×38 m | Visi kambariai į pietus (row, 1) | 109,08 | 1 | 202903,69 | – |
| 40 | 90–122 m², 1 mieg., 1 vonios, aukštai 1, garažas 2, kabinetas, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 108,51 | 1 | 230070,16 | – |
| 41 | 88–119 m², 1 mieg., 1 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | L formos vieno aukšto (L, 1) | 104,13 | 1 | 169112,36 | – |
| 42 | 85–115 m², 1 mieg., 1 vonios, aukštai 1, garažas 2, atvira virtuvė, scandi, sklypas 26×42 m | Visi kambariai į pietus (row, 1) | 79,78 | 1 | 209486,42 | boundary |
| 43 | 83–112 m², 1 mieg., 1 vonios, aukštai 1.5, garažas 0, atskira virtuvė, classic | Kompaktiškas su mansarda (compact, 1.5) | 114,51 | 2 | 187198,95 | – |
| 44 | 81–109 m², 1 mieg., 1 vonios, aukštai 2, garažas 2, atvira virtuvė, modern | Dviejų aukštų L formos (L, 2) | 130,99 | 2 | 229892,05 | – |
| 45 | 100–127 m², 2 mieg., 1 vonios, aukštai 2, garažas 0, kabinetas, atvira virtuvė, barn, sklypas 24×32 m | Dviejų aukštų su sparnu (wing, 2) | 173,91 | 2 | 257092,23 | – |
| 46 | 123–149 m², 2 mieg., 2 vonios, aukštai any, garažas 2, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 135,68 | 1 | 259603,89 | – |
| 47 | 121–146 m², 2 mieg., 1 vonios, aukštai any, garažas 0, atvira virtuvė, modern | L formos vieno aukšto (L, 1) | 132,66 | 1 | 201838,3 | – |
| 48 | 118–142 m², 2 mieg., 2 vonios, aukštai 1, garažas 1, atvira virtuvė, barn, sklypas 23×36 m | Vieno aukšto su sparnu (wing, 1) | 130,51 | 1 | 241529,15 | – |
| 49 | 116–139 m², 2 mieg., 2 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi | Kompaktiškas vieno aukšto (compact, 1) | 128,63 | 1 | 220863,88 | – |
| 50 | 114–136 m², 2 mieg., 1 vonios, aukštai 1, garažas 1, kabinetas, atvira virtuvė, classic | L formos vieno aukšto (L, 1) | 127,35 | 1 | 244119,96 | – |

## Kas tikrinama

- **I-KAINA:** Σ eilučių t = Σ etapų = `E.total`; Σ m + Σ d = total; kiekvienos eilutės m + d = t; bazė `E.base.total` = Σ ne-„extras“ eilučių = Σ ne-„extras“ etapų; total = bazė + Σ „extras“; priedų eilutės – pavadinimas, kiekis × vieneto kaina = suma, pagrindimas; `N.Price.summary` bazė + priedai = iš viso = sąmata.
- **I-PLOTAS:** `N.Core.areas(p).naud` = Σ `roomArea` (gyvenamosios + pagalbinės), `bend` = Σ visų patalpų; aukštų sumos; kiekvienai patalpai `roomArea` = `netArea` − dalis žemiau 1,6 m; sąmatos `E.net` = naudingasis, `E.gross` = statybinis.
- **I-KIEKIS:** poliai (projektas perjungtas į PAM-03) – sąmata = pamatų planas (`N.Drawings.primsFor`); rozetės, jungikliai, šviestuvai, dūmų detektoriai – `N.Eng.quantities` planas + baldų sąrašas = ELE eilutės; angų žiniaraštis (`N.OpenSched.marks`) – langų, durų skaičius ir suma = sąmatos angų eilutės; laiptai ir turėklai.
- **I-BEKAINOS:** kodas be kainos lieka eilute (`src: 'missing'`); projekto kodai (add() eilutės, daiktų ir apdailos kainos) – kainyne; priedų eilutės – vieneto kaina ir pagrindimas.
- **I-NORMOS:** `N.Norms.checklist` būsenos ∈ {atitinka, neatitinka, nepatikrinta, netaikoma}; etiketė „Atitinka“ – tik kai būsena atitinka.
- **I-DETERM:** du `N.estimate` – tas pats; sumaišius `p.rooms` / `p.items` – ta pati suma ir kiekiai (žinomas TK-303) ir plotai; generatoriaus sėkloms – ta pati programa antrą kartą duoda tą patį planą (patalpos, angos, daiktai) ir sumą.
- **I8-LOKAL:** šešios konfigūracijos pakeitimų rūšys (didžiausia tinkama patalpa / pirmas tinkamas elementas): vieno kambario grindų medžiaga (plytelės ↔ riešutas), vieno kambario sienų medžiaga (kito kodo tos pačios grupės medžiaga), vieno lango profilis (alu ↔ medis), vienų vidaus durų tipas (ąžuolo imitacija ↔ emalė), vieno daikto spalva (sąmata nesikeičia visai), vieno daikto dydis. Pakeistas projektas lyginamas su pradiniu eilutė su eilute (raktas: etapas, kodas, pavadinimas, sub, aukštas). Leidžiama keistis: (a) eilutėms su `b.el` nuoroda į pakeistą elementą (`room` / `opening` / `item` id); (b) **priklausomiems agregatams** – tik etapo „extras“ eilutėms (`N.Core.extrasLines`: GRF-NIE darbai, kurių nėra sąmatoje, – % nuo bazės; GRF-MIT priemonės; GRF-BRA medžiagų brangimas kiekvienam grafiko etapui; GRF-SIL, GRF-ZIE, GRF-GEO, GRF-KIT – grafiko priedai) ir sumoms (`E.total`, `E.base.total`, etapų sumos, valandos). Bet kuri kita pasikeitusi, atsiradusi ar dingusi eilutė – pažeidimas. Pakeitimas turi pakeisti bent vieną elemento eilutę.
- **I9-GEOM:** etalonai skaičiuojami šiame teste tiesiai iš geometrijos (`r.pts`, `N.levelGeom` sienos ir angos, `N.Core.areas.netPolygon`, `N.Attic.wallProfile`, `N.RoofGeo.quantities` frontonai), ne per `core/takeoff.js` / `core/facade.js` / `core/structure.js`: grindys (GRI-01 ir dangos eilutė = grynasis plotas − laiptų anga), sienų apdaila (= grynasis perimetras × aukštis − angos, pastogėje – Σ sienų profilių iki nuožulnių lubų per grynąjį kontūrą; ribos – tarp grynojo ir ašių perimetro), išorinės sienos (ilgis × (aukštas + perdanga) − angos), fasadas (Σ „Fasadas:“ = bendrasis − angos + frontonai − cokolio dalis virš grindų; pastogėje – `N.Attic.extAreas(p, ∞).facade` − angos), perdangos (tarpaukštinė = aukštesnio aukšto plotas iki ašių − laiptų anga; viršutinio aukšto lubos / plokščio stogo plokštė = aukšto plotas iki ašių; žemesnio aukšto dalis be aukštesnio = neuždengtas plotas, gardelė 5 cm).

## Mutacijos

| Invariantas | Projektas | Tyčinis gedimas | Pagauta | Kuo |
|---|---|---|---|---|
| I-KAINA | gen-01 | N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos) | taip | kaina.balansas, kaina.baze: Σ eilučių 202235.84, Σ etapų 202240.84, Σ m + Σ d 202235.84, total 202235.84 |
| I-PLOTAS | gen-01 | N.Core.areas: naudingasis plotas +0,3 m² (nebeatitinka Σ patalpų) | taip | plotas.naud, plotas.aukstai: naudingasis 134.86 ≠ Σ patalpų roomArea (gyv + pag) 134.56; bendrasis 134.56 vs Σ visų 134.56 |
| I-KIEKIS | gen-01 | N.Eng.quantities: ELE-02 kiekis −1 (dingsta rozetė) | taip | kiekis.rozetės: rozetės: plane 29 vnt. (iš jų baldų sąraše 0), sąmatoje (ELE-02, ELE-57, ELE-58) 28 vnt. |
| I-BEKAINOS | gen-01 | PAR-01 be kainos ir N.estimate išmeta eilutes be kainos (T49 regresas) | taip | bekainos.add: kodai be kainos, eilutė tyliai dingo: PAR-01 |
| I-NORMOS | gen-01 | N.Norms.checklist: pirmos taisyklės būsena „gerai“ (ne iš 4 leidžiamų) | taip | normos.busenos: 1 iš 39 taisyklių būsena ne iš {atitinka, neatitinka, nepatikrinta, netaikoma}: Patalpų aukštis (gerai) |
| I-DETERM | gen-01 | N.estimate: kiekvienas kvietimas – vis kita suma (+0,05 €) | taip | determ.kartojimas: du N.estimate kvietimai: 202235.89 ≠ 202235.94 arba skiriasi eilutės |
| I-DETERM | gen-01 | N.Gen.variants: kiekvienas kvietimas paslenka pirmą patalpą +10 cm (generatorius nedeterministinis) | taip | determ.generatorius: ta pati programa antrą kartą: kitas planas, suma 202235.84 → 210418.91 |
| I8-LOKAL | dviaukstis-180 | grindjuostės GRI-09 visose patalpose + 0,1 m × plytelėmis išklotų patalpų skaičius (vieno kambario grindys keičia kitų kiekius) | taip | lokal.grindys: patalpa „Virtuvė su svetaine“: grindys fl-oak-natural → tile-grey-big: pasikeitė nesusietos eilutės (7): interior:GRI-09 „Grindjuostės – Kabinetas“ 20.6 → 20.7, 185.40 → 186.30 €; interior:GRI-09 „Gri |
| I8-LOKAL | dviaukstis-180 | N.Core.itemLines: daikto kaina priklauso nuo visų daiktų dydžių (vieno daikto dydis keičia kitų daiktų kainas) | taip | lokal.daiktas-dydis: daiktas sofaL: dydis numatytas → 170x170: pasikeitė nesusietos eilutės (89): furniture:VON-01 „Pakabinamas unitazas“ 1 → 1, 458.92 → 466.24 €; furniture:VON-02 „Praustuvas su spintele“ 1 → 1, 315.63 → |
| I9-GEOM | dviaukstis-180 | N.Core.areas.roomNetArea vienai patalpai +0,3 m² (grindų kiekis ≠ grynasis plotas) | taip | geom.grindys, geom.grindys.danga: GRI-01 ≠ grynasis plotas (1/17): Virtuvė su svetaine GRI-01 62.9 ≠ 62.63 m² |
| I9-GEOM | dviaukstis-180 | pirmo aukšto fasado eilutėje neatimamos išorinės angos | taip | geom.fasadas: fasadas (Σ 359.60 ≠ 333.81 m²): 1 aukštas: „Fasadas:“ Σ 177.3 ≠ 57.20 m × 3.10 m = 177.32 − angos 25.79 = 151.53 m² |
| I9-GEOM | dviaukstis-180 | vienos patalpos sienų dažymui neatimamos angos (+2 m²) | taip | geom.sienos.ribos: sienų apdaila už ribų (1/17): Virtuvė su svetaine: apdaila 82.6 m² ∉ [76.92; 80.62] (grynasis 76.92, ašių 80.62) |
| I9-GEOM | dviaukstis-180 | tarpaukštinėje perdangoje neatimama laiptų anga | taip | geom.perdanga: perdanga po 2 aukštas: 148.4 ≠ plotas iki ašių 148.40 − laiptų anga 4.70 = 143.70 m² |

## Radiniai TK-31x

### TK-310. Žemesnio aukšto dalies be aukštesnio aukšto perdanga = aukštų plotų skirtumas, ne neuždengtas plotas: kai viršutinis aukštas iškyšuliu išsikiša už apatinio, perdanga po plokščiu stogu per maža (du-aukstai-poslinkis: 14 m² vietoj 28 m²; plokščias stogas STO-04 virš tos pačios dalies – 28 m²)

- Paveikti projektai: 1 (projektas:du-aukstai-poslinkis).
- Pavyzdys (projektas:du-aukstai-poslinkis): 1 aukštas dalis be aukštesnio aukšto: Σ 14 ≠ neuždengtas plotas 28.00 m² (plotų skirtumas 14.00 m²)
- Hipotezė: app/js/core/structure.js:593 (slabsD): `const tot = A(li) - A(li + 1) > 1 ? A(li) - A(li + 1) : 0` – ploto skirtumas lygus neuždengtam plotui tik kai aukštesnis aukštas visas telpa ant žemesnio. du-aukstai-poslinkis: 1 a. 70 m² (x 0…10 m), 2 a. 56 m² (x 4…12 m), 2 m × 7 m = 14 m² 2 a. iškyšulys virš lauko; neuždengta 1 a. dalis (x 0…4 m) = 28 m², o perdanga – 70 − 56 = 14 m². Tas pats stogų modelis (N.RoofGeo.exposed(p, 0) = 28 m², takeoff.js:249 STO-04 28 m²) ir N.coverRects(levelPolys(0), levelPolys(1)) duoda 28 m². Taisymas: tot = N.RoofGeo.exposed(p, li)[0].area (arba Σ N.coverRects(N.levelPolys(p, li), N.levelPolys(p, li + 1))), kaip partArea jau daro šlaitiniams stogams. Sąmatos poveikis: +14 m² PER-01 (~+1,1 t €). Nepataisyta – core/structure.js keičia S1.

### TK-311. HST (pakeliamas-stumdomas) lango profilis nekeičia kainos: stiliaus kodas LAN-05 (670 €/m²) užgožia rėmo kodą – PVC A++ ir aliuminis kainuoja tiek pat

- Paveikti projektai: 1 (projektas:sklypas).
- Pavyzdys (projektas:sklypas): langas s0w1 240×230: profilis pvcA → alu: pakeitimas nepakeitė nė vienos elemento eilutės (b.el opening s0w1); suma 144386.65 → 144386.65 €
- Hipotezė: app/js/core/openings.js:31 (openingLines): `id: st.price || fr.price` – stiliui su savo kodu (N.WIN_STYLES.hst.price = LAN-05) rėmo (N.WIN_FRAMES) kaina ignoruojama, nors pavadinimas („Aliuminis langas, stumdomas terasos (HST)“) ir Uw (C.winU) imami iš rėmo. sklypas s0w1 240×230: pvcA → alu – sąmata 144 386,65 € nepakito. Šablonuose HST stiliaus langų 28 iš 344. Taisymas: HST kainą skaičiuoti kaip rėmo kainą × HST daugiklį (LAN-05 / LAN-01 ≈ 3,6 – prielaida) arba LAN-05 laikyti PVC baze ir taikyti rėmų santykį (fr.price kaina / LAN-01). Kainodaros sprendimas – kainų agentui; nepataisyta.

## Patikrinta, ne defektas

### Pastaba I8. Daikto matmenys keičia inžinerinio plano trasas (kabeliai, įvadas, tranšėjos) – leidžiamas priklausomas agregatas, bet be pagrindimo nuorodos

Pakeitus vieno baldo dydį (spintos, lovos) keičiasi etapo „mep“ eilutės be b.el: ELE-40/41 kabeliai (±1–2 m), ELE-66, o gen-11 (spinta prieškambaryje 200×55 → 100×60) – ir įvado kabelis ELE-70 20,1 → 14,2 m bei lauko tranšėjos PAM-04 32,6 → 30,7 m³, INZ-84, PAR-06: N.Eng planas elektros skydą ir taškus išdėsto ant laisvų sienų, apeidamas baldus, todėl skydo vieta (ir įvado trasa) priklauso nuo baldų. Tai suprojektuota priklausomybė, todėl I8 ją leidžia tik daikto matmenų pakeitimui (grindų, sienų, langų, durų ir spalvos pakeitimams „mep“ turi likti identiškas – taip ir yra 88/88). Trūkumas – atsekamumas: šių eilučių pagrindime (b.el) nėra nuorodos į baldą ar skydo vietą, todėl vartotojas nemato, kodėl pasikeitė įvado kaina. Siūlymas – engineering.js trasų eilutėms pridėti b.el su skydo / taško padėtimi.

### TK-312. Generatorius „Namas pagal norus“ lūždavo (TypeError) programai su 1 miegamuoju sparne, atvira virtuve ir be kabineto – IŠTAISYTA

Sėkla 42: {plotas 85–115 m², 1 miegamasis, 1 vonia, 1 aukštas, 2 vietų garažas, atvira virtuvė, skalbykla, skandinaviškas, sklypas 26 × 42 m}. N.Gen.variants mesdavo „Reduce of empty array with no initial value“ (app/js/generator.js fill, buvusi 201 eil.): bandant formą su miegamuoju sparne (wingRoom) viršutinė juosta lieka tuščia, fill() iš tuščio sąrašo ieško didžiausio kambario (pool.reduce be pradinės reikšmės) – vartotojui visas „Namas pagal norus“ dialogas nepateikdavo nė vieno varianto. Taisymas (vieno failo, trivialus): fill() tuščiai juostai grąžina sąrašą nekeistą (xs / star tuščią juostą jau toleravo). Buvo → tapo: išimtis → 3 variantai (kompaktiškas 100,4 m², L formos 101,8 m², „visi kambariai į pietus“ 79,8 m²; 1 miegamasis, 1 vonia). Regresijos testas – sėkla gen-42 šiame teste (visi invariantai ok); kitų programų elgesys nepasikeitė (pakeitimas veikia tik tuščią juostą).

## Žinomi radiniai (taiso kiti agentai)

- **TK-303** – sąmata priklauso nuo p.rooms / p.items tvarkos (inžinerinių trasų pradžia – pirmoji tinkamo tipo patalpa; tests/tikslumas-invariantai.js). Pasikartoja: 88 proj.; pvz. cabin-40: sumaišius patalpas ir daiktus: suma 128571.48 → 128623.64; kiekiai mep:ELE-41 130 → 127; mep:ELE-42 24 → 21; mep:INZ-60 17.9 → 15.5; mep:INZ-61 11 → 8.6; mep:INZ-63 14.1 → 11.7 …
- **TK-103** – vidaus sienų apdaila skaičiuojama pagal ašių perimetrą, ne grynąjį (core/takeoff.js interior: per = G.perimeter(r.pts)); taiso kiekių geometrijos agentas. Pasikartoja: 88 proj.; pvz. cabin-40: sienų apdaila ≠ grynasis perimetras × aukštis − angos (5/5): Virtuvė su svetaine: apdaila 52.6 ≠ grynasis 48.90 m² (perimetras 21.88 vs ašių 23.20 m, angos 12.36 m²); Miegamasis: apdaila 42 ≠ grynasis 39.08 m² (perimetras 15.36 vs ašių 16.40 m, angos 3.93 m²); Koridorius: apdaila 26.9 ≠ grynasis 24.75 m² (perimetras 11.24 vs ašių 12.00 m, angos 6.72 m²); Vonia: apdaila 22.4 ≠ grynasis 20.29 m² (pe

### Fasadas: sąmata vs geometrija (Σ visų aukštų)

| Projektas | Σ „Fasadas:“, m² | Geometrija, m² | Skirtumas, m² |
|---|---:|---:|---:|
| cabin-40 | 103,1 | 103,07 | 0,03 |
| jaukus-80 | 143,5 | 143,47 | 0,03 |
| seimos-100 | 156,4 | 156,32 | 0,08 |
| su-garazu-120 | 181,1 | 181,04 | 0,06 |
| erdvus-120 | 141,1 | 141,06 | 0,04 |
| l-150 | 205,4 | 205,41 | -0,01 |
| su-garazu-180 | 195,4 | 195,41 | -0,01 |
| atriumas-170 | 209,1 | 209,14 | -0,04 |
| barn-90 | 157,2 | 157,2 | 0 |
| barn-15 | 213,9 | 213,83 | 0,07 |
| mansarda-130 | 129,4 | 129,39 | 0,01 |
| klasika-mansarda | 212,1 | 212,07 | 0,03 |
| kubas-160 | 218,5 | 218,53 | -0,03 |
| dviaukstis-terasa | 232,7 | 232,68 | 0,02 |
| su-rusiu | 181,7 | 181,65 | 0,05 |
| miesto-3 | 329,8 | 329,79 | 0,01 |
| dvibutis | 331,1 | 331,13 | -0,03 |
| vila-220 | 329,4 | 329,38 | 0,02 |
| keturslaitis-140 | 150,8 | 150,82 | -0,02 |
| drugelis-110 | 122,8 | 122,84 | -0,04 |
| vienslaitis-100 | 178,2 | 178,21 | -0,01 |
| zalias-130 | 142,9 | 142,95 | -0,05 |
| skandinaviskas-120 | 205,1 | 205,07 | 0,03 |
| dviaukstis-180 | 333,8 | 333,81 | -0,01 |
| kompaktiskas-110 | 232,7 | 232,72 | -0,02 |
| sodyba-pirtis | 177 | 177,01 | -0,01 |
| su-kabinetu-garazu | 312,8 | 312,86 | -0,06 |
| mini-barn-60 | 127 | 126,97 | 0,03 |
| pusantro-160 | 256,4 | 256,36 | 0,04 |
| projektas:du-aukstai-poslinkis | 187,8 | 187,81 | -0,01 |
| projektas:l-istriza | 117,4 | 117,35 | 0,05 |
| projektas:l-virtuve | 139,7 | 139,72 | -0,02 |
| projektas:mansarda-130 | 129,4 | 129,39 | 0,01 |
| projektas:mansarda | 172,7 | 172,78 | -0,08 |
| projektas:rusys | 135 | 134,95 | 0,05 |
| projektas:seimos-100 | 156,4 | 156,32 | 0,08 |
| projektas:sklypas | 119,8 | 119,77 | 0,03 |
| projektas:su-rusiu | 181,7 | 181,65 | 0,05 |
| gen-01 | 175,2 | 175,2 | 0 |
| gen-02 | 224,3 | 224,29 | 0,01 |
| gen-03 | 218,7 | 218,76 | -0,06 |
| gen-04 | 170 | 169,96 | 0,04 |
| gen-05 | 142,6 | 142,61 | -0,01 |
| gen-06 | 183,9 | 183,85 | 0,05 |
| gen-07 | 179,5 | 179,48 | 0,02 |
| gen-08 | 148,9 | 148,89 | 0,01 |
| gen-09 | 242,9 | 242,93 | -0,03 |
| gen-10 | 179,8 | 179,81 | -0,01 |
| gen-11 | 230,2 | 230,16 | 0,04 |
| gen-12 | 232,7 | 232,71 | -0,01 |
| gen-13 | 201,4 | 201,37 | 0,03 |
| gen-14 | 192,3 | 192,26 | 0,04 |
| gen-15 | 241,9 | 241,89 | 0,01 |
| gen-16 | 167,4 | 167,41 | -0,01 |
| gen-17 | 227 | 227,02 | -0,02 |
| gen-18 | 219,5 | 219,49 | 0,01 |
| gen-19 | 295,4 | 295,4 | 0 |
| gen-20 | 228,6 | 228,58 | 0,02 |
| gen-21 | 225,5 | 225,42 | 0,08 |
| gen-22 | 198,4 | 198,43 | -0,03 |
| gen-23 | 207,5 | 207,47 | 0,03 |
| gen-24 | 178,7 | 178,74 | -0,04 |
| gen-25 | 213 | 213,03 | -0,03 |
| gen-26 | 220,3 | 220,28 | 0,02 |
| gen-27 | 238 | 238,04 | -0,04 |
| gen-28 | 226,2 | 226,2 | 0 |
| gen-29 | 226 | 226,04 | -0,04 |
| gen-30 | 219,4 | 219,38 | 0,02 |
| gen-31 | 159,7 | 159,69 | 0,01 |
| gen-32 | 222,8 | 222,8 | 0 |
| gen-33 | 273,7 | 273,66 | 0,04 |
| gen-34 | 193,7 | 193,7 | 0 |
| gen-35 | 177 | 177,08 | -0,08 |
| gen-36 | 289,1 | 289,09 | 0,01 |
| gen-37 | 171,9 | 171,9 | 0 |
| gen-38 | 193,8 | 193,76 | 0,04 |
| gen-39 | 163,1 | 163,08 | 0,02 |
| gen-40 | 167,8 | 167,82 | -0,02 |
| gen-41 | 123,2 | 123,24 | -0,04 |
| gen-42 | 166 | 165,98 | 0,02 |
| gen-43 | 154,5 | 154,52 | -0,02 |
| gen-44 | 225,9 | 225,97 | -0,07 |
| gen-45 | 279,3 | 279,3 | 0 |
| gen-46 | 187 | 187,04 | -0,04 |
| gen-47 | 139,4 | 139,4 | 0 |
| gen-48 | 217 | 217,02 | -0,02 |
| gen-49 | 165,1 | 165,08 | 0,02 |
| gen-50 | 186,4 | 186,37 | 0,03 |

### Sienų apdaila: sąmata vs grynasis perimetras (TK-103, Σ patalpų)

| Projektas | Sąmata, m² | Grynasis, m² | Skirtumas, % |
|---|---:|---:|---:|
| cabin-40 | 161,7 | 147,93 | 9,31 |
| jaukus-80 | 277,5 | 259,52 | 6,93 |
| seimos-100 | 357,7 | 335,33 | 6,67 |
| su-garazu-120 | 393 | 368,61 | 6,62 |
| erdvus-120 | 402,9 | 380,68 | 5,84 |
| l-150 | 482,3 | 455,62 | 5,86 |
| su-garazu-180 | 610,4 | 579,61 | 5,31 |
| atriumas-170 | 549,8 | 520,39 | 5,65 |
| barn-90 | 322,3 | 302,17 | 6,66 |
| barn-15 | 529,9 | 504,35 | 5,07 |
| mansarda-130 | 446,1 | 447,12 | -0,23 |
| klasika-mansarda | 515,3 | 489,92 | 5,18 |
| kubas-160 | 527,2 | 492,5 | 7,05 |
| dviaukstis-terasa | 565,3 | 528,47 | 6,97 |
| su-rusiu | 649,8 | 611,01 | 6,35 |
| miesto-3 | 632,5 | 590,96 | 7,03 |
| dvibutis | 915,8 | 863,86 | 6,01 |
| vila-220 | 906,2 | 857,67 | 5,66 |
| keturslaitis-140 | 455,5 | 431,19 | 5,64 |
| drugelis-110 | 335,8 | 315,65 | 6,38 |
| vienslaitis-100 | 334,2 | 313,99 | 6,44 |
| zalias-130 | 400,4 | 378,09 | 5,9 |
| skandinaviskas-120 | 380,3 | 360,18 | 5,59 |
| dviaukstis-180 | 752,5 | 709,44 | 6,07 |
| kompaktiskas-110 | 420,8 | 390,88 | 7,65 |
| sodyba-pirtis | 385,7 | 363,31 | 6,16 |
| su-kabinetu-garazu | 838,3 | 790,93 | 5,99 |
| mini-barn-60 | 229 | 213,32 | 7,35 |
| pusantro-160 | 601,5 | 574,39 | 4,72 |
| projektas:du-aukstai-poslinkis | 312,4 | 287,19 | 8,78 |
| projektas:l-istriza | 219,4 | 204,21 | 7,44 |
| projektas:l-virtuve | 245,1 | 228,46 | 7,28 |
| projektas:mansarda-130 | 446,1 | 447,12 | -0,23 |
| projektas:mansarda | 302,8 | 288,98 | 4,78 |
| projektas:rusys | 394,8 | 367,77 | 7,35 |
| projektas:seimos-100 | 357,7 | 335,33 | 6,67 |
| projektas:sklypas | 159 | 147,36 | 7,9 |
| projektas:su-rusiu | 649,8 | 611,01 | 6,35 |
| gen-01 | 374,5 | 353,47 | 5,95 |
| gen-02 | 389,5 | 359,62 | 8,31 |
| gen-03 | 449,2 | 417,27 | 7,65 |
| gen-04 | 398,6 | 374,2 | 6,52 |
| gen-05 | 379,1 | 354,85 | 6,83 |
| gen-06 | 429 | 404,52 | 6,05 |
| gen-07 | 428,5 | 401,93 | 6,61 |
| gen-08 | 404,8 | 380,54 | 6,38 |
| gen-09 | 565,7 | 536,13 | 5,52 |
| gen-10 | 413,2 | 388,88 | 6,25 |
| gen-11 | 498,4 | 462,15 | 7,84 |
| gen-12 | 420,4 | 388,43 | 8,23 |
| gen-13 | 439 | 413,18 | 6,25 |
| gen-14 | 457 | 428,41 | 6,67 |
| gen-15 | 520,2 | 486,42 | 6,94 |
| gen-16 | 417,5 | 390,98 | 6,78 |
| gen-17 | 592,1 | 556,92 | 6,32 |
| gen-18 | 502,9 | 476,2 | 5,61 |
| gen-19 | 586,8 | 545,66 | 7,54 |
| gen-20 | 580,9 | 538,31 | 7,91 |
| gen-21 | 523,2 | 486,9 | 7,46 |
| gen-22 | 482,1 | 453,67 | 6,27 |
| gen-23 | 511,8 | 481,15 | 6,37 |
| gen-24 | 494,8 | 461,16 | 7,29 |
| gen-25 | 577,3 | 544,53 | 6,02 |
| gen-26 | 547 | 518,73 | 5,45 |
| gen-27 | 605,2 | 574,02 | 5,43 |
| gen-28 | 548,8 | 510,65 | 7,47 |
| gen-29 | 597,2 | 562,19 | 6,23 |
| gen-30 | 590 | 547,25 | 7,81 |
| gen-31 | 510,9 | 482,3 | 5,93 |
| gen-32 | 539,3 | 506,51 | 6,47 |
| gen-33 | 573,4 | 535,46 | 7,09 |
| gen-34 | 477,2 | 450,71 | 5,88 |
| gen-35 | 363,8 | 344,34 | 5,65 |
| gen-36 | 558,3 | 523,26 | 6,7 |
| gen-37 | 322,6 | 296,91 | 8,65 |
| gen-38 | 334,1 | 313,94 | 6,42 |
| gen-39 | 348,9 | 328,72 | 6,14 |
| gen-40 | 405,2 | 378,77 | 6,98 |
| gen-41 | 272,1 | 254,12 | 7,08 |
| gen-42 | 345,8 | 323,54 | 6,88 |
| gen-43 | 318,4 | 300,98 | 5,79 |
| gen-44 | 439,2 | 409,17 | 7,34 |
| gen-45 | 519,1 | 484,06 | 7,24 |
| gen-46 | 469,5 | 440,68 | 6,54 |
| gen-47 | 353,3 | 331,01 | 6,73 |
| gen-48 | 409,5 | 385 | 6,36 |
| gen-49 | 404,8 | 378,29 | 7,01 |
| gen-50 | 423,9 | 397,38 | 6,67 |

### I8: pastebėti priklausomi agregatai pagal pakeitimo rūšį

| Pakeitimas | Patikrinta projektų | ok | Pasikeitę leidžiami agregatai (kodai, visi projektai) | Vidutinis sumos pokytis, € |
|---|---:|---:|---|---:|
| grindys | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | 473,47 |
| sienos | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | -133,86 |
| langas | 88 | 87 | GRF-BRA, GRF-MIT, GRF-NIE | 251 |
| durys | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | 109,12 |
| daiktas-spalva | 83 | 83 | – | 0 |
| daiktas-dydis | 83 | 83 | ELE-40, ELE-41, ELE-66, ELE-70, GRF-BRA, GRF-MIT, GRF-NIE, INZ-72, INZ-84, PAM-04, PAR-06 | -236,78 |

## Nauji neužregistruoti pažeidimai

Nėra.

