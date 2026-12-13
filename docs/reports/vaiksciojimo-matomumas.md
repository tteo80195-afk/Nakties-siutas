# Ekskursijos kameros matomumas (video ir „Vaikščioti“ maršrutas)

**Problema.** Video ekskursijoje, kai kamera eina per koridorių ar sukasi kambaryje, ji kartais žiūrėdavo tiesiai į sieną iš 50–80 cm (pvz. seimos-100 koridoriuje).

**Kas pakeista** (`parts3d/e-view.js`, `_walkShot`):
1. Kai laisvas atstumas kameros žiūrėjimo kryptimi mažesnis nei 160 cm, kryptis pasukama iki ±90° (10° žingsniu) į laisvesnę pusę. Laisvas atstumas skaičiuojamas 2D spinduliu iki sienų, pro durų angas.
2. Kryptis pasirenkama pagal tris dalykus: laisvas atstumas iki 4 m, bauda už nukrypimą nuo kelio krypties ir bauda už šuolį nuo ankstesnio kadro krypties. Paskutinė bauda neleidžia kamerai mėtytis kairėn ir dešinėn.
3. Po to kryptis švelniai išlyginama. Sukimosi greitis apribotas iki ~180°/s, skaičiuojant pagal didžiausią ėjimo greitį: riba taikoma pirmyn ir atgal, todėl galioja visoms kadrų poroms.

**Matavimas** – `tests/vaiksciojimo-matomumas.js`:
- 28 šablonai, visi gyvenamieji aukštai, 30 kadrų/s;
- kadras laikomas „į sieną“, jei laisvas atstumas prieš akis mažesnis nei 80 cm;
- palyginimui senasis `view3d.js` paduodamas kaip argumentas.

| | Kadrų | Į sieną | Dalis | Sukimas max |
|---|---|---|---|---|
| Prieš | 39 142 | 747 | 1,91 % | 375°/s |
| Po | 39 142 | 288 | 0,74 % | 180°/s |

Bandyti tarpiniai variantai:
- tik ±60° prieš išlyginimą: 1,81 %;
- ±90° be tęstinumo baudos: 0,73 %, bet sukimas iki 675°/s;
- stipresnis išlyginimas: 1,62 %;
- su tęstinumu, be ribos: 0,42 %, bet sukimas iki 1 480°/s.

Pasirinktas variantas su riba: jis kartu ir mažiau žiūri į sienas, ir sukasi lėčiau nei senasis.

Likę 0,74 % kadrų – daugiausia mažuose namuose (mini-barn-60, cabin-40), kur kambariai siauresni nei 2 m: ten bet kuri kryptis turi sieną arčiau nei 80 cm, kai kamera apsisuka aklinoje patalpoje.

Pilnas sąrašas pagal šabloną:

```
cabin-40               kadrų   619  į sieną   19 (3.1 %)  min 50 cm  sukimas p95 118°/s, max 179°/s
jaukus-80              kadrų  1036  į sieną   22 (2.1 %)  min 43 cm  sukimas p95 137°/s, max 178°/s
seimos-100             kadrų  1036  į sieną    8 (0.8 %)  min 47 cm  sukimas p95 111°/s, max 179°/s
erdvus-120             kadrų  1036  į sieną   21 (2.0 %)  min 70 cm  sukimas p95 148°/s, max 180°/s
l-150                  kadrų  1036  į sieną   21 (2.0 %)  min 70 cm  sukimas p95 158°/s, max 180°/s
su-garazu-180          kadrų  1036  į sieną   22 (2.1 %)  min 69 cm  sukimas p95 157°/s, max 180°/s
atriumas-170           kadrų  1036  į sieną   21 (2.0 %)  min 68 cm  sukimas p95 139°/s, max 180°/s
barn-90                kadrų  1036  į sieną   14 (1.4 %)  min 55 cm  sukimas p95 75°/s, max 180°/s
barn-15                kadrų  1836  į sieną    2 (0.1 %)  min 61 cm  sukimas p95 141°/s, max 180°/s
mansarda-130           kadrų  1576  į sieną    3 (0.2 %)  min 61 cm  sukimas p95 88°/s, max 179°/s
klasika-mansarda       kadrų  1641  į sieną    6 (0.4 %)  min 35 cm  sukimas p95 79°/s, max 180°/s
kubas-160              kadrų  1505  į sieną    0 (0.0 %)  min 106 cm  sukimas p95 79°/s, max 180°/s
dviaukstis-terasa      kadrų  2063  į sieną    4 (0.2 %)  min 62 cm  sukimas p95 98°/s, max 180°/s
su-rusiu               kadrų  2061  į sieną    0 (0.0 %)  min 143 cm  sukimas p95 68°/s, max 180°/s
miesto-3               kadrų  1980  į sieną   10 (0.5 %)  min 71 cm  sukimas p95 72°/s, max 179°/s
dvibutis               kadrų  1992  į sieną   11 (0.6 %)  min 58 cm  sukimas p95 86°/s, max 180°/s
vila-220               kadrų  2072  į sieną   14 (0.7 %)  min 23 cm  sukimas p95 102°/s, max 180°/s
keturslaitis-140       kadrų  1036  į sieną    0 (0.0 %)  min 133 cm  sukimas p95 75°/s, max 179°/s
drugelis-110           kadrų  1036  į sieną    7 (0.7 %)  min 60 cm  sukimas p95 117°/s, max 178°/s
vienslaitis-100        kadrų  1036  į sieną    6 (0.6 %)  min 61 cm  sukimas p95 98°/s, max 178°/s
zalias-130             kadrų  1036  į sieną   10 (1.0 %)  min 71 cm  sukimas p95 86°/s, max 179°/s
skandinaviskas-120     kadrų  1036  į sieną    0 (0.0 %)  min 112 cm  sukimas p95 72°/s, max 180°/s
dviaukstis-180         kadrų  1774  į sieną   16 (0.9 %)  min 62 cm  sukimas p95 87°/s, max 179°/s
kompaktiskas-110       kadrų  1382  į sieną    0 (0.0 %)  min 108 cm  sukimas p95 91°/s, max 180°/s
sodyba-pirtis          kadrų  1036  į sieną    0 (0.0 %)  min 125 cm  sukimas p95 81°/s, max 180°/s
su-kabinetu-garazu     kadrų  2072  į sieną    3 (0.1 %)  min 32 cm  sukimas p95 149°/s, max 179°/s
mini-barn-60           kadrų  1036  į sieną   44 (4.2 %)  min 49 cm  sukimas p95 153°/s, max 178°/s
pusantro-160           kadrų  2065  į sieną    4 (0.2 %)  min 60 cm  sukimas p95 102°/s, max 180°/s
VAIKŠČIOJIMO MATOMUMAS: 288/39142 kadrų į sieną (0.74 %), sukimas max 180°/s 
```
