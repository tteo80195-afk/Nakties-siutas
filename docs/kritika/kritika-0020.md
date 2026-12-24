# Kritika 8 – 00:20: baigiamoji (versija fcf52dea)

Po 23:31 naujos sulietos versijos nebuvo. Kadrai – `kadrai/0020/`. Pradėjau nuo K1 / S1, baigiu K32 / S54.

## KRITINĖ (nauja)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K32** | **Langų angokraščiai viduje – pilkas šiurkštus tinkas** (`01-…`, kairėje), nors siena dažyta. `b-build.js:106, 226` juos visada piešia medžiaga `reveal` (tekstūra `plaster`), todėl taip yra visuose namuose. Sąmatoje „Angokraščių apdaila (tinkas, glaistas, dažai)“ jau įskaičiuota. | Vidinė angokraščio pusė – lygi ir dažyta kambario sienos spalva, vonioje – plytelės. | P su APDAILA |

## SVARBIOS (naujos)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S53 | Laiptų pakopos be dangos – vienodai baltos ir pakopa, ir priekis; tarp laiptų ir sienos matosi tarpas (`01-…`, dešinėje). | Medinės arba plytelių pakopos, prie sienos – grindjuostė arba šoninė sija be tarpo. | INTERJERAS, P |
| S54 | Telefone „Sąmatoje“ ir „Statyboje“ mygtukas „Įrankiai“ atidaro tuščią lapą (`02-…`). | Mygtukas ten paslėptas arba parodo, ką galima daryti. | EKRANAS |

Kita telefone gerai: niekas neišlenda už krašto, planas, sąmata ir vidus veikia.

## Eilė koordinatoriui (nuo svarbiausio)

| Eil. | Nr. | Kas | Sesija |
|---|---|---|---|
| 1 | K29 | Kliento PDF svetainė plikais blokais | P |
| 2 | K32 | Pilki langų angokraščiai visuose namuose | P, APDAILA |
| 3 | K28 | 87 iš 141 virtuvės be kaitlentės | INTERJERAS |
| 4 | K30 | Namo 02 stogas skersai ir atviras; 01 ir 11 kraigai | IŠORĖ |
| 5 | K12, K13 | 21 iš 234 angų uždengta ar nematoma | IŠORĖ, P |
| 6 | S49 | PDF viršelio pavadinimas ant skaičių | P |
| 7 | S45 | 127 rozetės ir jungikliai lango ar durų angoje | INTERJERAS |
| 8 | S51 | Mansardos langai kyšo iš šlaito | IŠORĖ |
| 9 | K31 | Ištrinti testai – grąžinti į vartus | KOKYBĖ |

S47 (priešsienis sąmatoje) KAINOS jau pataisė savo šakoje (`76381b98`) – reikia sulieti.

## Ką rodo skaičiai
- KOKYBĖS matuoklis 23:19: **94,6 %**, neįmanomų kambarių 0. Savininko riba – 95 %.
- Šis skaičius **dar per geras**: kraigas tikrinamas ne pabaigoje (K30), balkono aukštis buvo netikrinamas (K27).
- Kopijos patvarios: 20 iš 20 nepasikeičia išsaugojus ir atšaukus.

## Testas, kurio trūksta → KOKYBĖ
Kiekvienam kambariui su dažytomis sienomis: angokraščio, laiptų pakopos ir sienos medžiaga nėra `plaster`, `raw` ar blokai.

## Ko nepatikrinau
- `npm test` ir oficialaus Aruodo matuoklio pats nepaleidau.
- S18 ir S31 (P pažymėjo sutvarkytus) netikrinau.
- Kopijas tikrinau iš 21:56 atkurtų projektų; po naujų pataisų nubraižyti iš naujo gali skirtis.
- Našumo tikroje vaizdo plokštėje šioje aplinkoje pamatuoti negalima.
