# Kritika 15:00 – 2 ratas

Tikrinta 2026-12-24 15:05–15:36 UTC ant `naktis-cedreo` a41bc05f. Namai 37, 38, 40, 41, 42 ir 02 iš naujo nukopijuoti per programą. Kadrai – `kadrai/1500/`.

**Trumpai:** iš 10 ankstesnių radinių 6 pataisyti, 2 iš dalies, 2 likę. Vidaus apdaila 37 ir 42 baigta, pliko mūro nėra. Kritiniai du, abu P, abiem yra išbandyta vienos eilutės pataisa.

## Radiniai (kritiniai – pirmi)

| # | Kas negerai | Kaip turi būti | Kam |
|---|---|---|---|
| 1 KRITINIS | **Laiptai į rūsį atsiremia į betoną.** 1 a. perdangoje virš rūsio laiptų neiškirsta anga: iš rūsio matosi plikas betonas, 1 a. turėkluose – betono grindys. Taip visuose 9 tikrintuose namuose su rūsiu: 08, 14, 20, 24, 41 ir 4 šablonuose iš 16 (inf-2a-1r-2m-01, -3m-01, -4m-01, inf-ma-1r-4m-02). Klaida ne šiandienos: d11954fa ji jau buvo. Kadras 01 | Anga atvira. `b-build.js:661` angos kerpamos tik kai `li > 0`; turi būti `li >= 0 ? hb : rh` | P |
| 2 KRITINIS | **41: betoninis laiptelis per svetainę TEBĖRA** (1330 #3), iki 34 cm. Kyšo 6 iš 7 pirmo aukšto kambarių: svetainė, virtuvė, miegamasis, vonia, WC, prieškambaris. P jo nerado, nes grindys tikrai lygios (0,012 m): tai **rūsio fasado siena, iškilusi virš 1 a. grindų**. Kadras 02 (prieš / po) | Rūsio siena baigiasi ties 1 a. grindimis. `b-build.js:286` viršus = `pc.y1 + L.slab`; riboti iki `-z0` | P |
| 3 | **37, 41, 42 vonios, WC ir virtuvės tuščios:** nei unitazo, nei dušo, nei virtuvės baldų. Pirtis (41) – baltos plytelės be gultų ir krosnelės. Plytelės tikroviškos, bet kambarys neatrodo baigtas. Kadrai 03, 08 | Nukopijavus: vonioje unitazas, praustuvas, dušas arba vonia; virtuvėje baldų eilė; pirtyje medis, gultai, krosnelė | KOKYBĖ (kopijuotojas), pirties apdaila – APDAILA |
| 4 | **38: portikas vis dar ne portikas** (1330 #6): plokščias stogelis ant 2 plonų stulpelių, virš jo atskirai kabo stiklinis balkonas. Šaltinyje – 6 kolonos ir frontonas. Oficinų stogai dvišlaičiai, šaltinyje keturšlaičiai. Kadras 04 | 6 storos kolonos, frontonas, balkonas remiasi į portiką; oficinoms `hip` | IŠORĖ (portikas), KOKYBĖ (kopijuotojas) |
| 5 | **37: visas baltas.** Šaltinyje „termomediena tik 2 a.“, o tai pagrindinis šio namo bruožas. Kadras 05 | 2 a. fasadas – termomediena | KOKYBĖ (kopijuotojas) |
| 6 | **37: vonios plytelės miegamajame.** Tarp durų ir kampo nuo grindų iki lubų eina plytelių juosta. Be to, Prieškambaris 2 visas išklijuotas kaip vonia. Kadras 06 | Sienos galas – to kambario apdaila; prieškambaris dažytas | P (sienos galas), APDAILA (prieškambaris) |
| 7 | **38 PDF viršelis:** namas užima apie ketvirtį kadro pločio, kaimynų namai atrodo didesni. Pjūvio perspektyvoje sienos vis dar pilki blokeliai. Kadras 07 | Namas ≥ 60 % pločio; pjūvyje dažytos sienos | EKRANAS |
| 8 | **42: kampinis langas aklinas** – už stiklo matosi balta siena, ne svetainė (kadras 10). Smulkiau: 37 ir 40 po 2 a. konsolės kampu kabo pilkas kubelis, kilmės kode neradau (kadras 05, dešinėje) | Kampiniam langui sienoje iškirsta anga; kubelio nėra | IŠORĖ |

**1 ir 2 pataisas išbandžiau laikinoje kopijoje, repozitorijos kodo nekeičiau:** su abiem eilutėmis name 41 `kritika-vidus-baigtas` pereina 4/4 (buvo 1/4), laiptelis dingo, anga atvira. Kitų namų, auksinių vaizdų ir `npm test` su pataisa neleidau – tai lieka P.

## 1330 radiniai 1–10

| # | Buvo | Dabar |
|---|---|---|
| 1 | 37/40 čerpių stogas ant terasos | Pataisyta visuose trijuose (kadrai 09, 10) |
| 2 | 37 lietvamzdžiai per svetainę | Pataisyta: svetainėje, koridoriuje ir prieškambaryje vamzdžių nėra |
| 3 | 41 laiptelis svetainėje | **Liko** – radinys 2 |
| 4 | 41 tamsi juosta ir stulpai | Pataisyta (kadras 09) |
| 5 | 02 atviras frontonas | Pataisyta, frontonai uždaryti |
| 6 | 38 portikas | **Liko** – radinys 4 (39 neperžiūrėtas) |
| 7 | 38 PDF fasadas ir pjūvis | Iš dalies: portikas ir balkonas fasade yra, pjūvis pilkas – radinys 7 |
| 8 | PDF viršelyje namas per mažas | Iš dalies: 38 vis dar mažas – radinys 7; 37 viršelio netikrinau |
| 9 | 40 be įvažiavimo | Pataisyta |
| 10 | 37 lubos dviejų spalvų | Pataisyta, lubos vienodos |

## Vidus 37, 41, 42

Naujas testas `tests/kritika-vidus-baigtas.js` tikrina visus kambarius: plikas mūras, lygios grindys, grindų danga, vienodos lubos.

| Namas | Testas | Akimis |
|---|---|---|
| 37 | 4/4 | Sienos dažytos, angokraščiai lygūs, lubos vienodos; plytelės miegamajame (6) |
| 41 | 1/4 | Krenta tik dėl laiptų angos (1); laiptelio (2) šis testas nemato, jis matomas tik kadre |
| 42 | 4/4 | Baigta: laiptai, plytelės, lubos tvarkingi |

**Ribos:** testas perėjo visus kambarius, bet akimis peržiūrėta tik dalis (kadravimas nutrūko dėl laiko). Name 40 testas rodo grindų skirtumus garaže (42 cm) ir 2 a. koridoriuje (100 cm); garaže tai tyčiniai laipteliai, koridoriuje greičiausiai laiptų pakopos. Namo 38 vidus netikrintas. `kritika-pdf-svetaine.js` šiandien krenta 0/2 – priežasties nesiaiškinau (EKRANAS / P).
