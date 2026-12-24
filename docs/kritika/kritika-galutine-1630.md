# Galutinis 5 namų perėjimas

P kandidatas 40021f15 (`naktis-cedreo` b8f87df7), 2026-12-24 16:16–16:57 UTC. Namai braižyti nuo tuščio lapo per sąsają, tada apstatymas, vidus, išorė, PDF. Kadrai – `kadrai/1630/`.

**Išvada:** visus 5 namus, ir nematytą, galima nubraižyti nuo tuščio lapo iki PDF, neįmanomų kambarių 0. Tačiau iki savininko būtina pataisyti K1–K4: juos pamatys iškart.

## Kritiniai

| # | Kas negerai | Kaip turi būti | Kam |
|---|---|---|---|
| K1 | **Namo viduje žolė.** (a) Kambariai, kurių grindys žemiau žemės: 01 garažas, katilinė ir skalbykla, 20 vonia, sandėliukas ir dar viena patalpa – vietoj grindų veja (kadras 06). Taip buvo ir a41bc05f. (b) Pro rūsio laiptų angą iš 1 a. matosi žolė: 14, 20, 24 ir šablonas inf-2a-1r-4m-01 (kadras 01). Tai atsivėrė pataisius 1500 #1. 35 virtuvėje testas irgi randa žolę, kadro neturiu. Testas `kritika-zole-rusyje.js` | Žemės paviršiuje skylė pagal namo kontūrą visur, kur grindys žemiau žemės arba yra rūsys | P |
| K2 | **PDF fasadai šlaite be apatinio aukšto** (45 ir 41). Pietų fasade žemė nupiešta lygi, rūsys – punktyru, nors 3D ten trys vitrinos. Klientas gauna neteisingą brėžinį. Kadras 07 | Žemės linija pagal šlaitą, atidengtas aukštas su langais ir matmenimis | EKRANAS / P |
| K3 | **37: „Apstatyti visą namą“ nepastato lovos nė viename iš 5 miegamųjų** (11–16 m²). Pranešimas: „Netilpo: viengulė lova 90×200“. Virtuvėje nėra šaldytuvo. Kadras 02 | Lova statoma ir prie vitrinos ar sienos su durimis | APDAILA (baldų išdėstymas) |
| K4 | **02: kraigą pasirinkus „skersai“ lieka atviras, 3 m per aukštas frontonas** (8,18 m vietoj 5,21). „Išilgai“ ir „automatiškai“ gerai. Tas pats matosi ir PDF viršelyje. Ne regresija. Kadras 03 | Uždaryti frontoną arba neleisti „skersai“, kai sparnas turi savo stogą | IŠORĖ |

## Svarbūs

| # | Kas negerai | Kaip turi būti | Kam |
|---|---|---|---|
| S1 | **45: rūsio koridoriuje ir virš laiptų kabo plikas betonas** – panašu į 1 a. sienų cokolį, išlindusį pro rūsio lubas. Kadras 08 | Virš rūsio patalpų cokolis nepiešiamas | P |
| S2 | **14: tiesi garažo nuovaža netelpa į sklypą, o siūlomas zigzagas neveikia:** antra atkarpa baigiasi ties namo siena, automobilis neišvažiuotų, atraminė siena išlenda už tvoros. Kadras 09 | Viršutinis galas veda į gatvę arba įvažiavimą; kitaip – siūlyti didinti sklypą | IŠORĖ (nuovaža) |
| S3 | **38: oficinos liko dvišlaitės, norėta keturšlaičių.** Automatinis žemutinis stogas dengia abi oficinas ir abi galerijas kaip vieną, todėl galerijos pakeitimas perrašo oficinas. Matuoklis vis tiek rodo „ok“. Kadras 12 | Kiekvienam atskiram tūriui – atskiras stogas | IŠORĖ; matuoklis – KOKYBĖ |
| S4 | **37 su termomediena:** balti kampų ir langų apvadai kubui netinka; antstatas gauna tą pačią medieną; po konsolės kampais kabo maži kubeliai. Kadras 04 | Apvadai fasado spalvos arba be jų; fasadas pasirenkamas kiekvienam aukštui | IŠORĖ |
| S5 | **45: vidinio kiemo virš rūsio negalima pažymėti kaip terasos** („negali dengti namo“). Pats kiemas atsiranda ir gražiai išgrįstas | Leisti lauko zoną ant rūsio perdangos | P |
| S6 | **37: Prieškambaris 2 visas plytelėmis,** lyg vonia | Dažytas | APDAILA |

## Namai

| Namas | Pavyko | Kaip norima | Veiksmai | Vidus | Išorė | PDF |
|---|---|---|---|---|---|---|
| **37 kabantis kubas** | Taip | 67 / 67 | 283 | Apdaila baigta, vonios su įranga; be lovų (K3) | Tiksli; termomediena per 4 paspaudimus (S4) | Atitinka (kadras 05) |
| **38 dvaras** | Taip | 118 / 120 | 375 | Baigtas, visi 27 kambariai apstatyti | Geras. „Dvaro portikas“ su 4 kolonomis – per 9 paspaudimus ranka (kadras 10); norėta 6. Oficinos (S3) | Atitinka modelį; viršelis ir pjūvis geri |
| **14 mansardinis** | Iš dalies | 48 / 50 | 158 | Baigtas, visi 15 kambarių apstatyti; žolė angoje (K1) | Mansarda ir stoglangiai geri; nuovaža (S2) | Sukurtas, geras; be nuovažos |
| **02 L su įstriža** | Taip, be kraigo | 32 / 33 | 127 | Baigtas; 2,2 m² WC be praustuvo, 3 m² vaikų kambarys be lovos | Stogas blogas, jei „skersai“ (K4) | Atitinka, tad ir stogo klaida matosi |
| **45 NEMATYTAS:** atvirkščias namas šlaite, uždaras kiemas, žalias stogas, įstriža siena | Taip | 48 / 50 | 212 | Visi 16 kambarių apstatyti; betonas rūsyje (S1) | Labai gera: kiemas, žalias stogas, šlaitas, konsolės (kadras 11) | **Fasadai neteisingi (K2)** |

Neįmanomų kambarių: 0 visuose penkiuose (45 atmesta tik lauko zona).

**Dėl procentų.** Skaičiai yra kopijuotojo, 38 pataisiau pagal S3. Jis nemato to, ko nebando: termomedienos, kolonų skaičiaus, nuovažos, 120 cm cokolio, lauko laiptų. Todėl „100 %“ nereiškia, kad namas visiškai toks, kokio norėta. KOKYBĖ: nebandytus dalykus rodyti atskirai.

## 1500 pataisos

| # | Būsena |
|---|---|
| 1 laiptų anga | Anga atvira visur, bet pro ją matosi žolė (K1) |
| 2 41 laiptelis | Pataisyta |
| 6 37 plytelės miegamajame | Pataisyta |
| 7 PDF viršelis ir pjūvis | Pataisyta |

## Ko netikrinau

- Akimis peržiūrėta tik dalis kambarių; medžiagų testai perėjo visus.
- 14: 120 cm cokolis ir lauko laiptai. 37: saulės elektrinė, šilumos siurblys, neįrengtas antstatas.
- Portikas, termomediena ir nuovaža bandyti atskirai; su jais PDF nekurtas.
- `kritika-pdf-svetaine.js` šį kartą nutrūko su klaida, rezultato nėra.

Nematyto namo aprašas pakartoti: `docs/kritika/45-atvirkscias-atriumas.json` (nukopijuoti į `docs/aruodas/namai/` ir įrašyti į `indeksas.json`).
