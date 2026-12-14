# Tikslumo invariantai, 2 dalis: generatoriaus sėklos, lokalumas, geometrija

Sugeneruota 2026-12-14 12:49 UTC (`node tests/tikslumas-invariantai-2.js`), 265 s. Projektai: 88 (29 šablonai, 9 auksiniai projektai, 50 generatoriaus sėklų).

**Suvestinė:** patikrinimų 3306: 3207 ok, 10 netaikoma, 89 žinomi radiniai (TK-303 determ.tvarka – 88, TK-311 lokal.langas – 1), 0 radiniai TK-31x, 0 nauji neužregistruoti pažeidimai. Mutacijų pagauta 13/13.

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
| I8-LOKAL | 528 | 517 | 10 | 1 | 0 | 0 | 87/88 |
| I9-GEOM | 616 | 616 | 0 | 0 | 0 | 0 | 88/88 |

## Invariantai × projektai

| Projektas | I-KAINA | I-PLOTAS | I-KIEKIS | I-BEKAINOS | I-NORMOS | I-DETERM | I8-LOKAL | I9-GEOM |
|---|---|---|---|---|---|---|---|---|
| cabin-40 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| jaukus-80 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| seimos-100 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| su-garazu-120 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| erdvus-120 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| l-150 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| su-garazu-180 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| atriumas-170 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| barn-90 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| barn-15 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| mansarda-130 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| klasika-mansarda | ok | ok | ok | ok | ok | žinomas | ok | ok |
| kubas-160 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| dviaukstis-terasa | ok | ok | ok | ok | ok | žinomas | ok | ok |
| su-rusiu | ok | ok | ok | ok | ok | žinomas | ok | ok |
| miesto-3 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| dvibutis | ok | ok | ok | ok | ok | žinomas | ok | ok |
| vila-220 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| keturslaitis-140 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| drugelis-110 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| vienslaitis-100 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| zalias-130 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| skandinaviskas-120 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| dviaukstis-180 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| kompaktiskas-110 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| sodyba-pirtis | ok | ok | ok | ok | ok | žinomas | ok | ok |
| su-kabinetu-garazu | ok | ok | ok | ok | ok | žinomas | ok | ok |
| mini-barn-60 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| pusantro-160 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:du-aukstai-poslinkis | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:l-istriza | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:l-virtuve | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:mansarda-130 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:mansarda | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:rusys | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:seimos-100 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| projektas:sklypas | ok | ok | ok | ok | ok | žinomas | žinomas | ok |
| projektas:su-rusiu | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-01 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-02 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-03 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-04 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-05 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-06 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-07 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-08 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-09 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-10 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-11 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-12 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-13 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-14 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-15 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-16 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-17 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-18 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-19 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-20 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-21 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-22 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-23 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-24 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-25 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-26 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-27 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-28 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-29 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-30 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-31 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-32 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-33 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-34 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-35 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-36 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-37 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-38 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-39 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-40 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-41 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-42 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-43 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-44 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-45 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-46 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-47 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-48 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-49 | ok | ok | ok | ok | ok | žinomas | ok | ok |
| gen-50 | ok | ok | ok | ok | ok | žinomas | ok | ok |

Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (TK-303, TK-103); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.

## Generatoriaus sėklos

Programa iš sėklos s (LCG, `program(s)` šiame faile), variantas (s − 1) mod 3. `N.Gen.variants(programa)`; projektas – `N.normalize(N.clone(v.p))`, kaip `N.Gen.apply`.

| Sėkla | Programa | Variantas | Plotas, m² | Aukštai | Sąmata, € | Normų klaidos generatoriuje |
|---|---|---|---:|---:|---:|---|
| 1 | 103–133 m², 2 mieg., 1 vonios, aukštai 1.5, garažas 0, kabinetas, atskira virtuvė, classic | Kompaktiškas su mansarda (compact, 1.5) | 134,56 | 2 | 202528,09 | – |
| 2 | 101–130 m², 2 mieg., 1 vonios, aukštai 2, garažas 0, atvira virtuvė, barn, sklypas 32×42 m | Dviejų aukštų L formos (L, 2) | 122,6 | 2 | 210299,67 | – |
| 3 | 123–151 m², 2 mieg., 2 vonios, aukštai 2, garažas 0, atvira virtuvė, scandi | Dviejų aukštų, vienaukštė dienos zona (split, 2) | 142,16 | 2 | 211970,48 | – |
| 4 | 121–148 m², 2 mieg., 1 vonios, aukštai any, garažas 0, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 134,58 | 1 | 225870,89 | – |
| 5 | 119–145 m², 2 mieg., 2 vonios, aukštai any, garažas 0, atvira virtuvė, modern, sklypas 31×31 m | L formos vieno aukšto (L, 1) | 133,25 | 1 | 204817,52 | – |
| 6 | 116–141 m², 2 mieg., 1 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi | Visi kambariai į pietus (row, 1) | 126,88 | 1 | 226617,72 | – |
| 7 | 114–138 m², 2 mieg., 2 vonios, aukštai 1, garažas 2, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 125,86 | 1 | 248499,76 | – |
| 8 | 134–157 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, atvira virtuvė, modern, sklypas 29×36 m | L formos vieno aukšto (L, 1) | 145,56 | 1 | 220300,78 | – |
| 9 | 131–153 m², 3 mieg., 2 vonios, aukštai 1.5, garažas 2, atvira virtuvė, barn | Su mansarda ir sparnu (wing, 1.5) | 178,25 | 2 | 270221,66 | – |
| 10 | 129–150 m², 3 mieg., 2 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, scandi | Kompaktiškas su mansarda (compact, 1.5) | 141,98 | 2 | 217810,68 | – |
| 11 | 127–147 m², 3 mieg., 2 vonios, aukštai 2, garažas 2, kabinetas, atvira virtuvė, modern | Dviejų aukštų L formos (L, 2) | 138,39 | 2 | 241560,68 | – |
| 12 | 124–143 m², 3 mieg., 2 vonios, aukštai any, garažas 0, atvira virtuvė, barn | Dviejų aukštų (compact, 2) | 136,15 | 2 | 221506,31 | – |
| 13 | 122–140 m², 3 mieg., 2 vonios, aukštai any, garažas 2, atvira virtuvė, scandi, sklypas 26×43 m | Kompaktiškas vieno aukšto (compact, 1) | 131,3 | 1 | 264356,59 | – |
| 14 | 145–162 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, atskira virtuvė, classic | L formos vieno aukšto (L, 1) | 152,29 | 1 | 255794,4 | – |
| 15 | 142–158 m², 3 mieg., 2 vonios, aukštai 1, garažas 2, kabinetas, atvira virtuvė, barn | Vieno aukšto su sparnu (wing, 1) | 152,87 | 1 | 303814,22 | – |
| 16 | 140–155 m², 3 mieg., 2 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi, sklypas 24×33 m | Kompaktiškas vieno aukšto (compact, 1) | 135,22 | 1 | 229718,42 | – |
| 17 | 160–194 m², 4 mieg., 3 vonios, aukštai 1, garažas 2, atskira virtuvė, classic | L formos vieno aukšto (L, 1) | 179,2 | 1 | 318214,42 | – |
| 18 | 157–190 m², 4 mieg., 2 vonios, aukštai 1.5, garažas 0, atvira virtuvė, modern | Su mansarda ir sparnu (wing, 1.5) | 180,83 | 2 | 252131,69 | – |
| 19 | 155–187 m², 4 mieg., 3 vonios, aukštai 2, garažas 1, atvira virtuvė, barn, sklypas 23×37 m | Dviejų aukštų (compact, 2) | 171,48 | 2 | 280692,52 | – |
| 20 | 153–184 m², 4 mieg., 3 vonios, aukštai 2, garažas 0, kabinetas, atskira virtuvė, classic | Dviejų aukštų L formos (L, 2) | 178,59 | 2 | 254670,91 | – |
| 21 | 150–180 m², 4 mieg., 2 vonios, aukštai any, garažas 1, kabinetas, atvira virtuvė, modern | Dviejų aukštų (compact, 2) | 164,8 | 2 | 267220,71 | – |
| 22 | 148–177 m², 4 mieg., 3 vonios, aukštai any, garažas 0, atvira virtuvė, barn, sklypas 37×42 m | Kompaktiškas vieno aukšto (compact, 1) | 164,82 | 1 | 277615,06 | – |
| 23 | 146–174 m², 4 mieg., 2 vonios, aukštai 1, garažas 1, atvira virtuvė, scandi | L formos vieno aukšto (L, 1) | 162,08 | 1 | 283904,38 | – |
| 24 | 143–170 m², 4 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | Vieno aukšto su sparnu (wing, 1) | 159,29 | 1 | 246523,4 | – |
| 25 | 166–193 m², 4 mieg., 2 vonios, aukštai 1, garažas 1, kabinetas, atvira virtuvė, barn, sklypas 35×32 m | Kompaktiškas vieno aukšto (compact, 1) | 180,69 | 1 | 306031,17 | – |
| 26 | 186–212 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, scandi | L formos su mansarda (L, 1.5) | 197,34 | 2 | 271385,34 | – |
| 27 | 183–208 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 1, atskira virtuvė, classic | Su mansarda ir sparnu (wing, 1.5) | 199,31 | 2 | 290126,19 | – |
| 28 | 181–205 m², 5 mieg., 3 vonios, aukštai 2, garažas 0, atvira virtuvė, modern, sklypas 34×36 m | Dviejų aukštų (compact, 2) | 192,5 | 2 | 263707,61 | – |
| 29 | 179–202 m², 5 mieg., 3 vonios, aukštai any, garažas 1, atvira virtuvė, scandi | L formos vieno aukšto (L, 1) | 190,41 | 1 | 318566,96 | – |
| 30 | 176–198 m², 5 mieg., 3 vonios, aukštai any, garažas 0, kabinetas, atskira virtuvė, classic | Dviejų aukštų (compact, 2) | 186,53 | 2 | 270013,5 | – |
| 31 | 174–195 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | Kompaktiškas vieno aukšto (compact, 1) | 184,91 | 1 | 255616,55 | – |
| 32 | 172–192 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atvira virtuvė, barn | L formos vieno aukšto (L, 1) | 183,8 | 1 | 300079,75 | – |
| 33 | 169–188 m², 5 mieg., 3 vonios, aukštai 1, garažas 0, atskira virtuvė, classic, sklypas 31×44 m | Vieno aukšto su sparnu (wing, 1) | 178,38 | 1 | 310558,79 | – |
| 34 | 167–185 m², 5 mieg., 3 vonios, aukštai 1.5, garažas 0, atvira virtuvė, modern | Kompaktiškas su mansarda (compact, 1.5) | 174,89 | 2 | 250100,76 | – |
| 35 | 77–94 m², 1 mieg., 1 vonios, aukštai 1.5, garažas 0, kabinetas, atvira virtuvė, barn | L formos su mansarda (L, 1.5) | 131,16 | 2 | 195563,13 | – |
| 36 | 99–115 m², 1 mieg., 1 vonios, aukštai 2, garažas 2, atvira virtuvė, scandi, sklypas 29×33 m | Dviejų aukštų su sparnu (wing, 2) | 175,03 | 2 | 278086,96 | – |
| 37 | 97–112 m², 1 mieg., 1 vonios, aukštai 2, garažas 0, atvira virtuvė, modern | Dviejų aukštų (compact, 2) | 106,47 | 2 | 188041,35 | – |
| 38 | 95–129 m², 1 mieg., 1 vonios, aukštai any, garažas 2, atvira virtuvė, barn | L formos vieno aukšto (L, 1) | 110,8 | 1 | 229982,3 | – |
| 39 | 92–125 m², 1 mieg., 1 vonios, aukštai 1, garažas 0, atvira virtuvė, scandi, sklypas 28×38 m | Visi kambariai į pietus (row, 1) | 109,08 | 1 | 203361,19 | – |
| 40 | 90–122 m², 1 mieg., 1 vonios, aukštai 1, garažas 2, kabinetas, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 108,66 | 1 | 230454,32 | – |
| 41 | 88–119 m², 1 mieg., 1 vonios, aukštai 1, garažas 0, atvira virtuvė, modern | L formos vieno aukšto (L, 1) | 103,64 | 1 | 168398,08 | – |
| 42 | 85–115 m², 1 mieg., 1 vonios, aukštai 1, garažas 2, atvira virtuvė, scandi, sklypas 26×42 m | Visi kambariai į pietus (row, 1) | 79,78 | 1 | 209822,61 | boundary |
| 43 | 83–112 m², 1 mieg., 1 vonios, aukštai 1.5, garažas 0, atskira virtuvė, classic | Kompaktiškas su mansarda (compact, 1.5) | 114,51 | 2 | 187168,59 | – |
| 44 | 81–109 m², 1 mieg., 1 vonios, aukštai 2, garažas 2, atvira virtuvė, modern | Dviejų aukštų L formos (L, 2) | 130,59 | 2 | 229717,78 | – |
| 45 | 100–127 m², 2 mieg., 1 vonios, aukštai 2, garažas 0, kabinetas, atvira virtuvė, barn, sklypas 24×32 m | Dviejų aukštų su sparnu (wing, 2) | 173,91 | 2 | 259171,32 | – |
| 46 | 123–149 m², 2 mieg., 2 vonios, aukštai any, garažas 2, atskira virtuvė, classic | Kompaktiškas vieno aukšto (compact, 1) | 135,79 | 1 | 259989,76 | – |
| 47 | 121–146 m², 2 mieg., 1 vonios, aukštai any, garažas 0, atvira virtuvė, modern | L formos vieno aukšto (L, 1) | 132,14 | 1 | 200791,51 | – |
| 48 | 118–142 m², 2 mieg., 2 vonios, aukštai 1, garažas 1, atvira virtuvė, barn, sklypas 23×36 m | Vieno aukšto su sparnu (wing, 1) | 130,54 | 1 | 243841,72 | – |
| 49 | 116–139 m², 2 mieg., 2 vonios, aukštai 1, garažas 0, kabinetas, atvira virtuvė, scandi | Kompaktiškas vieno aukšto (compact, 1) | 128,63 | 1 | 221860,92 | – |
| 50 | 114–136 m², 2 mieg., 1 vonios, aukštai 1, garažas 1, kabinetas, atvira virtuvė, classic | L formos vieno aukšto (L, 1) | 127,02 | 1 | 244677,25 | – |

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
| I-KAINA | gen-01 | N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos) | taip | kaina.balansas, kaina.baze: Σ eilučių 202528.09, Σ etapų 202533.09, Σ m + Σ d 202528.09, total 202528.09 |
| I-PLOTAS | gen-01 | N.Core.areas: naudingasis plotas +0,3 m² (nebeatitinka Σ patalpų) | taip | plotas.naud, plotas.aukstai: naudingasis 134.86 ≠ Σ patalpų roomArea (gyv + pag) 134.56; bendrasis 134.56 vs Σ visų 134.56 |
| I-KIEKIS | gen-01 | N.Eng.quantities: ELE-02 kiekis −1 (dingsta rozetė) | taip | kiekis.rozetės: rozetės: plane 29 vnt. (iš jų baldų sąraše 0), sąmatoje (ELE-02, ELE-57, ELE-58) 28 vnt. |
| I-BEKAINOS | gen-01 | PAR-01 be kainos ir N.estimate išmeta eilutes be kainos (T49 regresas) | taip | bekainos.add: kodai be kainos, eilutė tyliai dingo: PAR-01 |
| I-NORMOS | gen-01 | N.Norms.checklist: pirmos taisyklės būsena „gerai“ (ne iš 4 leidžiamų) | taip | normos.busenos: 1 iš 39 taisyklių būsena ne iš {atitinka, neatitinka, nepatikrinta, netaikoma}: Patalpų aukštis (gerai) |
| I-DETERM | gen-01 | N.estimate: kiekvienas kvietimas – vis kita suma (+0,05 €) | taip | determ.kartojimas: du N.estimate kvietimai: 202528.14 ≠ 202528.19 arba skiriasi eilutės |
| I-DETERM | gen-01 | N.Gen.variants: kiekvienas kvietimas paslenka pirmą patalpą +10 cm (generatorius nedeterministinis) | taip | determ.generatorius: ta pati programa antrą kartą: kitas planas, suma 202528.09 → 211057.95 |
| I8-LOKAL | dviaukstis-180 | grindjuostės GRI-09 visose patalpose + 0,1 m × plytelėmis išklotų patalpų skaičius (vieno kambario grindys keičia kitų kiekius) | taip | lokal.grindys: patalpa „Virtuvė su svetaine“: grindys fl-oak-natural → tile-grey-big: pasikeitė nesusietos eilutės (7): interior:GRI-09 „Grindjuostės – Kabinetas“ 18.8 → 18.9, 169.20 → 170.10 €; interior:GRI-09 „Gri |
| I8-LOKAL | dviaukstis-180 | N.Core.itemLines: daikto kaina priklauso nuo visų daiktų dydžių (vieno daikto dydis keičia kitų daiktų kainas) | taip | lokal.daiktas-dydis: daiktas sofaL: dydis numatytas → 170x170: pasikeitė nesusietos eilutės (89): furniture:VON-01 „Pakabinamas unitazas“ 1 → 1, 458.92 → 466.24 €; furniture:VON-02 „Praustuvas su spintele“ 1 → 1, 315.63 → |
| I9-GEOM | dviaukstis-180 | N.Core.areas.roomNetArea vienai patalpai +0,3 m² (grindų kiekis ≠ grynasis plotas) | taip | geom.grindys, geom.grindys.danga: GRI-01 ≠ grynasis plotas (1/17): Virtuvė su svetaine GRI-01 62.9 ≠ 62.63 m² |
| I9-GEOM | dviaukstis-180 | pirmo aukšto fasado eilutėje neatimamos išorinės angos | taip | geom.fasadas: fasadas (Σ 369.50 ≠ 343.65 m²): 1 aukštas: „Fasadas:“ Σ 182.3 ≠ 58.80 m (išorinis) × 3.10 m = 182.28 − angos 25.79 = 156.49 m² |
| I9-GEOM | dviaukstis-180 | vienos patalpos sienų dažymui neatimamos angos (+2 m²) | taip | geom.sienos.grynasis: sienų apdaila ≠ grynasis perimetras × aukštis − angos (1/17): Virtuvė su svetaine: apdaila 78.9 ≠ grynasis 76.92 m² (perimetras 32.68 vs ašių 34.00 m, angos 14.58 m²) |
| I9-GEOM | dviaukstis-180 | tarpaukštinėje perdangoje neatimama laiptų anga | taip | geom.perdanga: perdanga po 2 aukštas: 148.4 ≠ plotas iki ašių 148.40 − laiptų anga 4.70 = 143.70 m² |

## Radiniai TK-31x

### TK-310. Žemesnio aukšto dalies be aukštesnio aukšto perdanga = aukštų plotų skirtumas, ne neuždengtas plotas: kai viršutinis aukštas iškyšuliu išsikiša už apatinio, perdanga po plokščiu stogu per maža (du-aukstai-poslinkis: 14 m² vietoj 28 m²; plokščias stogas STO-04 virš tos pačios dalies – 28 m²)

- Paveikti projektai: šiame paleidime nepasikartojo.
- Hipotezė: app/js/core/structure.js:593 (slabsD): `const tot = A(li) - A(li + 1) > 1 ? A(li) - A(li + 1) : 0` – ploto skirtumas lygus neuždengtam plotui tik kai aukštesnis aukštas visas telpa ant žemesnio. du-aukstai-poslinkis: 1 a. 70 m² (x 0…10 m), 2 a. 56 m² (x 4…12 m), 2 m × 7 m = 14 m² 2 a. iškyšulys virš lauko; neuždengta 1 a. dalis (x 0…4 m) = 28 m², o perdanga – 70 − 56 = 14 m². Tas pats stogų modelis (N.RoofGeo.exposed(p, 0) = 28 m², takeoff.js:249 STO-04 28 m²) ir N.coverRects(levelPolys(0), levelPolys(1)) duoda 28 m². Taisymas: tot = N.RoofGeo.exposed(p, li)[0].area (arba Σ N.coverRects(N.levelPolys(p, li), N.levelPolys(p, li + 1))), kaip partArea jau daro šlaitiniams stogams. Sąmatos poveikis: +14 m² PER-01 (~+1,1 t €). Nepataisyta – core/structure.js keičia S1.

### TK-311. HST (pakeliamas-stumdomas) lango profilis nekeičia kainos: stiliaus kodas LAN-05 (670 €/m²) užgožia rėmo kodą – PVC A++ ir aliuminis kainuoja tiek pat

- Paveikti projektai: 1 (projektas:sklypas).
- Pavyzdys (projektas:sklypas): langas s0w1 240×230: profilis pvcA → alu: pakeitimas nepakeitė nė vienos elemento eilutės (b.el opening s0w1); suma 150773.74 → 150773.74 €
- Hipotezė: app/js/core/openings.js:31 (openingLines): `id: st.price || fr.price` – stiliui su savo kodu (N.WIN_STYLES.hst.price = LAN-05) rėmo (N.WIN_FRAMES) kaina ignoruojama, nors pavadinimas („Aliuminis langas, stumdomas terasos (HST)“) ir Uw (C.winU) imami iš rėmo. sklypas s0w1 240×230: pvcA → alu – sąmata 144 386,65 € nepakito. Šablonuose HST stiliaus langų 28 iš 344. Taisymas: HST kainą skaičiuoti kaip rėmo kainą × HST daugiklį (LAN-05 / LAN-01 ≈ 3,6 – prielaida) arba LAN-05 laikyti PVC baze ir taikyti rėmų santykį (fr.price kaina / LAN-01). Kainodaros sprendimas – kainų agentui; nepataisyta.

## Patikrinta, ne defektas

### Pastaba I8. Daikto matmenys keičia inžinerinio plano trasas (kabeliai, įvadas, tranšėjos) – leidžiamas priklausomas agregatas, bet be pagrindimo nuorodos

Pakeitus vieno baldo dydį (spintos, lovos) keičiasi etapo „mep“ eilutės be b.el: ELE-40/41 kabeliai (±1–2 m), ELE-66, o gen-11 (spinta prieškambaryje 200×55 → 100×60) – ir įvado kabelis ELE-70 20,1 → 14,2 m bei lauko tranšėjos PAM-04 32,6 → 30,7 m³, INZ-84, PAR-06: N.Eng planas elektros skydą ir taškus išdėsto ant laisvų sienų, apeidamas baldus, todėl skydo vieta (ir įvado trasa) priklauso nuo baldų. Tai suprojektuota priklausomybė, todėl I8 ją leidžia tik daikto matmenų pakeitimui (grindų, sienų, langų, durų ir spalvos pakeitimams „mep“ turi likti identiškas – taip ir yra 88/88). Trūkumas – atsekamumas: šių eilučių pagrindime (b.el) nėra nuorodos į baldą ar skydo vietą, todėl vartotojas nemato, kodėl pasikeitė įvado kaina. Siūlymas – engineering.js trasų eilutėms pridėti b.el su skydo / taško padėtimi.

### TK-312. Generatorius „Namas pagal norus“ lūždavo (TypeError) programai su 1 miegamuoju sparne, atvira virtuve ir be kabineto – IŠTAISYTA

Sėkla 42: {plotas 85–115 m², 1 miegamasis, 1 vonia, 1 aukštas, 2 vietų garažas, atvira virtuvė, skalbykla, skandinaviškas, sklypas 26 × 42 m}. N.Gen.variants mesdavo „Reduce of empty array with no initial value“ (app/js/generator.js fill, buvusi 201 eil.): bandant formą su miegamuoju sparne (wingRoom) viršutinė juosta lieka tuščia, fill() iš tuščio sąrašo ieško didžiausio kambario (pool.reduce be pradinės reikšmės) – vartotojui visas „Namas pagal norus“ dialogas nepateikdavo nė vieno varianto. Taisymas (vieno failo, trivialus): fill() tuščiai juostai grąžina sąrašą nekeistą (xs / star tuščią juostą jau toleravo). Buvo → tapo: išimtis → 3 variantai (kompaktiškas 100,4 m², L formos 101,8 m², „visi kambariai į pietus“ 79,8 m²; 1 miegamasis, 1 vonia). Regresijos testas – sėkla gen-42 šiame teste (visi invariantai ok); kitų programų elgesys nepasikeitė (pakeitimas veikia tik tuščią juostą).

## Žinomi radiniai (taiso kiti agentai)

- **TK-303** – sąmata priklauso nuo p.rooms / p.items tvarkos (inžinerinių trasų pradžia – pirmoji tinkamo tipo patalpa; tests/tikslumas-invariantai.js). Pasikartoja: 88 proj.; pvz. cabin-40: sumaišius patalpas ir daiktus: suma 129573.24 → 129625.39; kiekiai mep:ELE-41 130 → 127; mep:ELE-42 24 → 21; mep:INZ-60 17.9 → 15.5; mep:INZ-61 11 → 8.6; mep:INZ-63 14.1 → 11.7 …

### Fasadas: sąmata vs geometrija (Σ visų aukštų)

| Projektas | Σ „Fasadas:“, m² | Geometrija, m² | Skirtumas, m² |
|---|---:|---:|---:|
| cabin-40 | 107,9 | 107,95 | -0,05 |
| jaukus-80 | 148,4 | 148,35 | 0,05 |
| seimos-100 | 161,2 | 161,2 | 0 |
| su-garazu-120 | 185,9 | 185,92 | -0,02 |
| erdvus-120 | 145,9 | 145,94 | -0,04 |
| l-150 | 210,3 | 210,29 | 0,01 |
| su-garazu-180 | 200,3 | 200,29 | 0,01 |
| atriumas-170 | 214 | 214,02 | -0,02 |
| barn-90 | 162,1 | 162,08 | 0,02 |
| barn-15 | 220,8 | 222,01 | -1,21 |
| mansarda-130 | 134,7 | 134,7 | 0 |
| klasika-mansarda | 218,5 | 220,43 | -1,93 |
| kubas-160 | 228,3 | 228,37 | -0,07 |
| dviaukstis-terasa | 242,6 | 242,52 | 0,08 |
| su-rusiu | 186,5 | 186,53 | -0,03 |
| miesto-3 | 344,6 | 344,59 | 0,01 |
| dvibutis | 340,8 | 340,81 | -0,01 |
| vila-220 | 339,4 | 339,38 | 0,02 |
| keturslaitis-140 | 155,7 | 155,7 | 0 |
| drugelis-110 | 127,8 | 127,72 | 0,08 |
| vienslaitis-100 | 183,1 | 183,09 | 0,01 |
| zalias-130 | 147,8 | 147,83 | -0,03 |
| skandinaviskas-120 | 210 | 209,95 | 0,05 |
| dviaukstis-180 | 343,7 | 343,65 | 0,05 |
| kompaktiskas-110 | 242,4 | 242,4 | 0 |
| sodyba-pirtis | 181,9 | 181,89 | 0,01 |
| su-kabinetu-garazu | 322,7 | 322,69 | 0,01 |
| mini-barn-60 | 131,8 | 131,85 | -0,05 |
| pusantro-160 | 262,9 | 264,46 | -1,56 |
| projektas:du-aukstai-poslinkis | 197,6 | 197,65 | -0,05 |
| projektas:l-istriza | 122 | 122,02 | -0,02 |
| projektas:l-virtuve | 144,4 | 144,44 | -0,04 |
| projektas:mansarda-130 | 134,7 | 134,7 | 0 |
| projektas:mansarda | 179,6 | 181,06 | -1,46 |
| projektas:rusys | 139,8 | 139,83 | -0,03 |
| projektas:seimos-100 | 161,2 | 161,2 | 0 |
| projektas:sklypas | 124,7 | 124,65 | 0,05 |
| projektas:su-rusiu | 186,5 | 186,53 | -0,03 |
| gen-01 | 181,6 | 183,6 | -2 |
| gen-02 | 234 | 233,97 | 0,03 |
| gen-03 | 228,5 | 228,44 | 0,06 |
| gen-04 | 174,8 | 174,84 | -0,04 |
| gen-05 | 147,5 | 147,49 | 0,01 |
| gen-06 | 188,7 | 188,73 | -0,03 |
| gen-07 | 184,4 | 184,36 | 0,04 |
| gen-08 | 153,7 | 153,77 | -0,07 |
| gen-09 | 249,4 | 251,13 | -1,73 |
| gen-10 | 186,3 | 188,16 | -1,86 |
| gen-11 | 239,8 | 239,84 | -0,04 |
| gen-12 | 242,4 | 242,39 | 0,01 |
| gen-13 | 206,3 | 206,25 | 0,05 |
| gen-14 | 197,9 | 197,94 | -0,04 |
| gen-15 | 248,7 | 248,68 | 0,02 |
| gen-16 | 172,3 | 172,29 | 0,01 |
| gen-17 | 231,9 | 231,9 | 0 |
| gen-18 | 226,4 | 227,82 | -1,42 |
| gen-19 | 305,1 | 305,08 | 0,02 |
| gen-20 | 238,3 | 238,27 | 0,03 |
| gen-21 | 235,1 | 235,1 | 0 |
| gen-22 | 203,3 | 203,31 | -0,01 |
| gen-23 | 214,1 | 214,14 | -0,04 |
| gen-24 | 185,5 | 185,45 | 0,05 |
| gen-25 | 217,9 | 217,91 | -0,01 |
| gen-26 | 224,8 | 226,48 | -1,68 |
| gen-27 | 246,1 | 247,7 | -1,6 |
| gen-28 | 235,8 | 235,88 | -0,08 |
| gen-29 | 230,9 | 230,92 | -0,02 |
| gen-30 | 229,1 | 229,06 | 0,04 |
| gen-31 | 164,5 | 164,57 | -0,07 |
| gen-32 | 229,2 | 229,23 | -0,03 |
| gen-33 | 278,5 | 278,54 | -0,04 |
| gen-34 | 200,3 | 201,8 | -1,5 |
| gen-35 | 183,6 | 185,23 | -1,63 |
| gen-36 | 298,8 | 298,77 | 0,03 |
| gen-37 | 181,6 | 181,58 | 0,02 |
| gen-38 | 198,6 | 198,64 | -0,04 |
| gen-39 | 168 | 167,96 | 0,04 |
| gen-40 | 172,7 | 172,7 | 0 |
| gen-41 | 128,1 | 128,12 | -0,02 |
| gen-42 | 170,9 | 170,86 | 0,04 |
| gen-43 | 161 | 162,55 | -1,55 |
| gen-44 | 235,6 | 235,65 | -0,05 |
| gen-45 | 289 | 288,98 | 0,02 |
| gen-46 | 191,9 | 191,92 | -0,02 |
| gen-47 | 144,3 | 144,28 | 0,02 |
| gen-48 | 221,9 | 221,89 | 0,01 |
| gen-49 | 170 | 169,96 | 0,04 |
| gen-50 | 191,2 | 191,25 | -0,05 |

### Sienų apdaila: sąmata vs grynasis perimetras (TK-103, Σ patalpų)

| Projektas | Sąmata, m² | Grynasis, m² | Skirtumas, % |
|---|---:|---:|---:|
| cabin-40 | 148 | 147,93 | 0,05 |
| jaukus-80 | 259,6 | 259,52 | 0,03 |
| seimos-100 | 335,4 | 335,33 | 0,02 |
| su-garazu-120 | 369,5 | 369,39 | 0,03 |
| erdvus-120 | 380,6 | 380,68 | -0,02 |
| l-150 | 455,9 | 455,62 | 0,06 |
| su-garazu-180 | 579,6 | 579,61 | 0 |
| atriumas-170 | 521,5 | 521,46 | 0,01 |
| barn-90 | 302,2 | 302,17 | 0,01 |
| barn-15 | 504,5 | 504,35 | 0,03 |
| mansarda-130 | 447,3 | 447,12 | 0,04 |
| klasika-mansarda | 490 | 489,92 | 0,02 |
| kubas-160 | 492,5 | 492,5 | 0 |
| dviaukstis-terasa | 528,4 | 528,47 | -0,01 |
| su-rusiu | 610,9 | 611,01 | -0,02 |
| miesto-3 | 590,9 | 590,96 | -0,01 |
| dvibutis | 863,8 | 863,86 | -0,01 |
| vila-220 | 858,7 | 858,45 | 0,03 |
| keturslaitis-140 | 431,1 | 431,19 | -0,02 |
| drugelis-110 | 315,6 | 315,65 | -0,02 |
| vienslaitis-100 | 314,1 | 313,99 | 0,04 |
| zalias-130 | 378,2 | 378,09 | 0,03 |
| skandinaviskas-120 | 360,3 | 360,18 | 0,03 |
| dviaukstis-180 | 709,3 | 709,44 | -0,02 |
| kompaktiskas-110 | 391 | 390,88 | 0,03 |
| sodyba-pirtis | 363,4 | 363,31 | 0,02 |
| su-kabinetu-garazu | 791,9 | 791,99 | -0,01 |
| mini-barn-60 | 213,2 | 213,32 | -0,06 |
| pusantro-160 | 574,1 | 574,39 | -0,05 |
| projektas:du-aukstai-poslinkis | 287,3 | 287,19 | 0,04 |
| projektas:l-istriza | 205,1 | 204,99 | 0,05 |
| projektas:l-virtuve | 228,5 | 228,46 | 0,02 |
| projektas:mansarda-130 | 447,3 | 447,12 | 0,04 |
| projektas:mansarda | 289 | 288,98 | 0,01 |
| projektas:rusys | 367,7 | 367,77 | -0,02 |
| projektas:seimos-100 | 335,4 | 335,33 | 0,02 |
| projektas:sklypas | 147,4 | 147,36 | 0,03 |
| projektas:su-rusiu | 610,9 | 611,01 | -0,02 |
| gen-01 | 353,7 | 353,47 | 0,07 |
| gen-02 | 359,6 | 359,62 | -0,01 |
| gen-03 | 417,4 | 417,27 | 0,03 |
| gen-04 | 374,1 | 374,2 | -0,03 |
| gen-05 | 354,8 | 354,85 | -0,01 |
| gen-06 | 404,5 | 404,52 | 0 |
| gen-07 | 402,7 | 402,71 | 0 |
| gen-08 | 380,5 | 380,54 | -0,01 |
| gen-09 | 537 | 536,91 | 0,02 |
| gen-10 | 389 | 388,88 | 0,03 |
| gen-11 | 462,9 | 462,93 | -0,01 |
| gen-12 | 388,4 | 388,43 | -0,01 |
| gen-13 | 413,8 | 413,97 | -0,04 |
| gen-14 | 429,1 | 428,97 | 0,03 |
| gen-15 | 490,8 | 490,79 | 0 |
| gen-16 | 390,9 | 390,98 | -0,02 |
| gen-17 | 557,6 | 557,7 | -0,02 |
| gen-18 | 476,3 | 476,2 | 0,02 |
| gen-19 | 545,8 | 545,66 | 0,03 |
| gen-20 | 538,4 | 538,31 | 0,02 |
| gen-21 | 488 | 487,96 | 0,01 |
| gen-22 | 453,7 | 453,67 | 0,01 |
| gen-23 | 485,4 | 485,29 | 0,02 |
| gen-24 | 463,7 | 463,63 | 0,02 |
| gen-25 | 545,4 | 545,31 | 0,02 |
| gen-26 | 513,7 | 513,76 | -0,01 |
| gen-27 | 578,8 | 578,66 | 0,02 |
| gen-28 | 510,8 | 510,65 | 0,03 |
| gen-29 | 562,9 | 562,97 | -0,01 |
| gen-30 | 547,4 | 547,25 | 0,03 |
| gen-31 | 482,3 | 482,3 | 0 |
| gen-32 | 509,9 | 509,87 | 0,01 |
| gen-33 | 536,5 | 536,25 | 0,05 |
| gen-34 | 450,5 | 450,71 | -0,05 |
| gen-35 | 344,4 | 344,34 | 0,02 |
| gen-36 | 524,1 | 524,04 | 0,01 |
| gen-37 | 296,8 | 296,91 | -0,04 |
| gen-38 | 314,9 | 314,72 | 0,06 |
| gen-39 | 328,7 | 328,72 | -0,01 |
| gen-40 | 379,7 | 379,55 | 0,04 |
| gen-41 | 254,1 | 254,12 | -0,01 |
| gen-42 | 323,6 | 323,54 | 0,02 |
| gen-43 | 301 | 300,98 | 0,01 |
| gen-44 | 410 | 409,95 | 0,01 |
| gen-45 | 484,2 | 484,06 | 0,03 |
| gen-46 | 441,6 | 441,46 | 0,03 |
| gen-47 | 331 | 331,01 | 0 |
| gen-48 | 385,9 | 385,79 | 0,03 |
| gen-49 | 378,2 | 378,29 | -0,02 |
| gen-50 | 398,2 | 398,16 | 0,01 |

### I8: pastebėti priklausomi agregatai pagal pakeitimo rūšį

| Pakeitimas | Patikrinta projektų | ok | Pasikeitę leidžiami agregatai (kodai, visi projektai) | Vidutinis sumos pokytis, € |
|---|---:|---:|---|---:|
| grindys | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | 493,24 |
| sienos | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | -126,99 |
| langas | 88 | 87 | GRF-BRA, GRF-MIT, GRF-NIE | 250,99 |
| durys | 88 | 88 | GRF-BRA, GRF-MIT, GRF-NIE | 109,12 |
| daiktas-spalva | 83 | 83 | – | 0 |
| daiktas-dydis | 83 | 83 | ELE-40, ELE-41, ELE-66, ELE-70, GRF-BRA, GRF-MIT, GRF-NIE, INZ-72, INZ-84, PAM-04, PAR-06 | -236,78 |

## Nauji neužregistruoti pažeidimai

Nėra.

