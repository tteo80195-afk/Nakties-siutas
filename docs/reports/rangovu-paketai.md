# Paketai rangovams pagal darbų rūšį – GRK-03

Sugeneruota: 2026-12-14 11:12 · `node tests/rangovu-paketai.js`.

**Rezultatas: 2/2 šablonai, konsolės klaidų 0.**

Meniu → „Paketai rangovams pagal darbų rūšį“ → viena rūšis = vienas ZIP: PDF (A3: viršelis su sudėtimi, kiekių santrauka, pastabomis ir prielaidomis; tik susiję brėžinių lapai ir mazgai; inžinerijos planai; lentelės; kiekiai iš sąmatos) + CSV (kiekiai, rūšies lentelės, pastabos). Kodas – `app/js/trades.js`. Kiekiai – tos pačios `N.estimate` eilutės, filtruotos pagal rūšį (paketo suma = sąmatos tos rūšies suma).

Elektros paketas tikrinamas per sąsają (atsisiuntimas → Python zipfile → pdfinfo / pdftotext): elektros planai kiekvienam aukštui, taškų žiniaraštis, skydo grupės (relės, automatiniai jungikliai, fazės), kabelių kiekiai pagal skerspjūvį; stogo plano, stogo mazgų ir stogo sąmatos eilučių nėra; CSV – tik ELE- eilutės.

## seimos-100

Elektra: 6 psl., lentelės: Elektros taškų žiniaraštis (34 eil.), Skydo grupės (automatiniai jungikliai ir nuotėkio relės) (15 eil.), Kabelių kiekiai (6 eil.); suma 11655 €; patikros: zip ✓, pdf ✓, plans ✓, points ✓, groups ✓, cables ✓, noRoof ✓, csv ✓, sum ✓.

| Rūšis | PDF psl. | Lapų tipai | Sąmatos eil. | Suma € (= sąmata) | Draudžiamų lapų | Trūksta | Laikas |
|---|---|---|---|---|---|---|---|
| Pamatų darbai | 6 | found, sect, det:found, table | 7 | 17044 (17044) | 0 | – | 441 ms |
| Mūras ir karkasas | 9 | plan, sect, det:found, det:slab, det:eave, det:window, table | 4 | 23697 (23697) | 0 | – | 1017 ms |
| Stogas | 11 | roof, sect, elev, det:eave, det:roofceil, table | 11 | 34674 (34674) | 0 | – | 723 ms |
| Langai ir durys | 11 | plan, elev, wsched, det:window, det:door, table | 45 | 12051 (12051) | 0 | – | 591 ms |
| Elektra | 6 | eng, table | 29 | 11655 (11655) | 0 | – | 337 ms |
| Santechnika ir šildymas | 4 | eng, table | 19 | 13642 (13642) | 0 | – | 230 ms |
| Apdaila | 10 | plan, int, elev, table | 57 | 42140 (42140) | 0 | – | 806 ms |

Sąmatos aprėptis paketais: 80 % (likusios eilutės pagal etapą, €: mep 6161, furniture 12675, landscape 13779, extras 6022).

## dviaukstis-180

Elektra: 8 psl., lentelės: Elektros taškų žiniaraštis (59 eil.), Skydo grupės (automatiniai jungikliai ir nuotėkio relės) (21 eil.), Kabelių kiekiai (6 eil.); suma 17892 €; patikros: zip ✓, pdf ✓, plans ✓, points ✓, groups ✓, cables ✓, noRoof ✓, csv ✓, sum ✓.

| Rūšis | PDF psl. | Lapų tipai | Sąmatos eil. | Suma € (= sąmata) | Draudžiamų lapų | Trūksta | Laikas |
|---|---|---|---|---|---|---|---|
| Pamatų darbai | 6 | found, sect, det:found, table | 7 | 18714 (18714) | 0 | – | 494 ms |
| Mūras ir karkasas | 10 | plan, sect, det:found, det:slab, det:eave, det:window, table | 8 | 51779 (51779) | 0 | – | 482 ms |
| Stogas | 11 | roof, sect, elev, det:eave, det:roofceil, table | 13 | 39338 (39338) | 0 | – | 1714 ms |
| Langai ir durys | 13 | plan, elev, wsched, det:window, det:door, table | 80 | 18208 (18208) | 0 | – | 1799 ms |
| Elektra | 8 | eng, table | 29 | 17892 (17892) | 0 | – | 249 ms |
| Santechnika ir šildymas | 5 | eng, table | 18 | 18312 (18312) | 0 | – | 127 ms |
| Apdaila | 14 | plan, int, elev, table | 101 | 89007 (89007) | 0 | – | 2317 ms |

Sąmatos aprėptis paketais: 79.1 % (likusios eilutės pagal etapą, €: mep 11345, furniture 21114, landscape 15159, extras 19224).

![Paketų dialogas](rangovu-paketai-dialogas.png)

![Elektros paketas – elektros planas](rangovu-paketas-elektra.png)

Neįtraukta į paketus: baldai ir įranga, aplinka (sklypo darbai), paruošiamųjų darbų dalis, kuri nėra pamatų etapas – jie neturi atskiro rangovo paketo.


