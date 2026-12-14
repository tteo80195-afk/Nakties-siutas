# 2D braižymo patogumas (agentas F)

Nepriklausomame vertinime 2 sritis (braižymas) – 7 balai, Cedreo – 8. Trūko to, ką CAD naudotojai daro be pelės:
įrašyti ilgį ar dydį, tiksliai prisitraukti prie sienų vidurio ir statmens, užrakinti kampą.

![Naujoko planas: 7 kambariai, 7 durys, 8 langai](braizymas-planas.png)

## Kas pridėta (`app/js/plan2d.js`, siaurai)

| Funkcija | Kaip veikia |
|---|---|
| **Ilgis klaviatūra** | Braižant sieną (`Pertvara`) ar daugiakampį (`Forma`) – surinkus skaičių atsiranda langelis prie žymeklio („4,5 = 4,5 m · Enter – patvirtinti, Esc – atšaukti“), peržiūra iškart rodo tą ilgį. Enter – kitas taškas tuo ilgiu žymeklio kryptimi (su ortogonaliu prisitraukimu arba Shift kampu). |
| **Dydis klaviatūra** | Kambario / zonos įrankiu: „5x4“ ir Enter – kambarys 5 × 4 m nuo žymeklio taško (prisitraukusio prie kampo). Jei jau tempiama – nuo tempimo pradžios į tempimo pusę. |
| Skaičių taisyklė | Iki 30 – metrai, nuo 30 – centimetrai, su kableliu – metrai (`4,5` = `450`). `x`, `×`, `*` – dydžio skirtukas. Backspace taiso, **Esc atšaukia tik įvestį** (antras Esc – piešinį, kaip anksčiau). |
| **Prisitraukimas** | Pirmenybė: kampai / galai → sienos ar kambario kraštinės **vidurys** → **statmuo** iš paskutinio taško į sieną → kraštinė → lygiavimas su kitais kampais (punktyrinės gairės) → tinklelis. Vidurys ir statmuo – tik braižant (kambarys, forma, pertvara, matavimas), kad sienų ir kampų tempimas nepasikeistų. |
| **Žymekliai** | Prie žymeklio: kampas – kvadratas, vidurys – trikampis, statmuo – stačiojo kampo ženklas, kraštinė – kryžiukas, Shift kampas – apskritimas su laipsniais, lygiavimas – taškas. Rodoma ir prieš pirmą spustelėjimą. |
| **Spindulys** | Prisitraukimo spindulys – ~9 px ekrane, bet **ne daugiau 30 cm** (anksčiau 12 px – mažame mastelyje ~70 cm: 3,5 m garažas „prilipdavo“ prie 4 m). Įrašyti dydžiai visada tikslūs (prisitraukia tik pradžios taškas). |
| **Shift – kampas** | Kampas kas 15° nuo paskutinio taško (0°, 15°, 30°, 45°…), ilgis – tinkleliu. Anksčiau Shift tik išjungdavo ortogonalumą; laisvas taškas – kaip ir anksčiau, su Alt. |
| Užuominos | `app.js` užuominos (kambarys, forma, pertvara) mini įrašymą ir Shift; EN vertimai – `i18n-en.js`. |

## Naujoko vieno aukšto planas – laikas

Scenarijus (`tests/braizymas.js`, iš tuščio projekto, tikri pelės ir klaviatūros veiksmai Playwright):
7 kambariai įrašytais dydžiais (svetainė 6×5, virtuvė 4×5, miegamasis 3,5×5, prieškambaris 2×5, vonia 2×2,5, WC 2×2,5,
miegamasis 2,5×5 – iš viso 10 × 10 m = 100 m²), kiekvienam parenkamas tipas, viena naujoko klaida (neteisingas skaičius → Esc → iš naujo),
7 durys ant bendrų sienų ir lauko durys, 8 langai išorinėse sienose.

Laikas apskaičiuotas KLM modeliu (Card, Moran, Newell): rodymas pele P = 1,1 s, paspaudimas B = 0,1 s (×2), klavišas K = 0,5 s
(lėtas naujoko rinkimas), rankos perkėlimas H = 0,4 s, mąstymas M = 1,35 s prieš kiekvieną naują veiksmą, ir +25 % klaidoms.

| Operacijos | M 26 · P 39 · B 64 · H 16 · K 42 |
|---|---|
| **Imituotas naujoko laikas** | **2,3 min** (tikslas < 15 min) |
| Testo vykdymo laikas | ~40 s |

Palyginimui, be įrašymo (tempiant ir taisant matmenis skydelyje) kiekvienam kambariui reikėtų ~4 papildomų rodymų ir ~8 klavišų – ~1,5 min daugiau.
Modelis neskaičiuoja programos mokymosi (pirmo karto) laiko.

## Testai

`node tests/braizymas.js` – **14/14**:

- 7 kambariai įrašytais dydžiais, 100,0 m²; durys 7/7, langai 8/8;
- naujoko laikas 2,3 min < 15 min;
- įvesties langelis prie žymeklio; ilgiai „4“ (dešinėn) ir „3,5“ (žemyn) → `[[100,1300],[500,1300],[500,1650]]`; Esc atšaukia tik įvestį;
- Shift: žymeklis 40° kryptimi → taškas 45°, rodomas laipsnių žymeklis;
- žymekliai: kampas – `end`, kambario sienos vidurys – `mid`, statmuo į sieną – `perp` (300, 1000);
- laisva siena ilgiu „2“ žymeklio kryptimi; tempiant įrašytas „3x2“ – kambarys į tempimo pusę;
- mažas mastelis (0,17 px/cm): spindulys 30 cm, taškas 50 cm nuo kampo neprilimpa; įrašytas „3,5x3“ – tiksliai 350 × 300 cm;
- konsolėje klaidų nėra.

Ekrano kopijos: `braizymas-planas.png`, `braizymas-zymekliai.png`; skaičiai – `braizymas.json`.
