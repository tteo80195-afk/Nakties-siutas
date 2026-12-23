# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 20:47 UTC, programos kodas `e7c12d5c`** (`naktis-cedreo` su P, IŠORĖS ir EKRANO pataisomis iki 19:52). 20 sunkių tipinių namų (`docs/aruodas/namai/`) nukopijuoti per sąsają tikrais spustelėjimais ir laukų pildymu (`node tools/aruodas-kopija.js`, kadrai `docs/aruodas/kadrai/`).

> **21:52 UTC – DAR NEĮMANOMI KAMBARIAI (×100, → P): ketvirto ir aukštesnių aukštų sukurti negalima.** Name **35 (7 lygių bokštas)** po trečio aukšto mygtukas „+ aukštas“ išsijungia – `N.LEVEL_RANGE = { min: −2, max: 2 }` (daugiausia 3 antžeminiai aukštai ir 2 rūsiai). 4 ir 5 aukšto kambariai neįmanomi; tai liečia ir 3 aukštų namus su mansarda. Name **32** vienas 182 m² kambarys (loftas 14 × 13 m) pačios programos sumažinamas iki 150 m² (176 cm nuokrypis) – tokio dydžio kambario padaryti negalima. Name **34** aukšto aukštis žemiau 200 cm neįvedamas (195 → 200 – telpa į ±10 cm; 185 → 200 – netikslu 15 cm). Name **33** vonios „sala“ lofto viduryje nubraižoma tiksliai, bet programa praneša „kambariai negali persidengti“ ir siūlo ją perstumti.
>
> **SVARBIAUSIA, 21:38 UTC – PIRMI NEĮMANOMI KAMBARIAI (×100, → P).** Papildomame name **31 (seno namo mažos patalpos)** du kambariai nesukuriami: **WC 80 × 110 cm (0,88 m²)** ir **podėlis 60 × 110 cm (0,66 m²)** – „Kambarys per mažas – 0,88 m², todėl nesukurtas. Mažiausias kambarys – 1 m².“ Tokie WC (0,8 × 1,1–1,2 m) ir sandėliukai senuose namuose įprasti. Riba – `N.Apsaugos.LIM.roomMinSmall` (1 m²). Dėl nesukurto WC jo langelis nukeliamas 155 cm į šalį. Kiti to namo kambariai (tambūras 1,21 m², dušas 1,65 m², 70 ir 75 cm pločio koridoriai, 90 cm sandėliukas) – sukurti tiksliai.
>
> **Antra, 21:30 UTC (→ P): split-level name 01 kopija gauna neprašytą trečią aukštą.** Padėjus pusaukščio laiptus viršutiniame (2) aukšte programa pati prideda dar vieną aukštą su vienu 136 m² kambariu (aukštai „0:6 1:8“ → „0:6 1:8 2:1“); nustačius laiptų pakilimą 170 cm jis lieka. Dėl to ir atskiro stogo dialoge nebelieka 2 a. kambarių (anksčiau priskyriau IŠORĖI – klaidingai).

> **Papildymas 21:22 UTC (po P galutinio suliejimo, `naktis-cedreo` `0dfb638b`).** Visi 20 namų pakartoti ant galutinio kodo: **824 / 872 tikslūs (94 %), neįmanomi 14, netikslūs 5 – skaičiai nepasikeitė** (2 860 veiksmų). Savininkui pratęsus darbą, sukurta **10 naujų sunkesnių namų 21–30** (`docs/aruodas/namai/21…30`); 5 iš jų jau nukopijuoti: 21 trobelė su penkiais grindų lygiais – 45 / 45, 22 vidinis kiemas su mansardomis – 68 / 68, 23 kampai 30° / 60° ir šešiakampis – 34 / 35, 25 žemos pastogės – 51 / 53, 29 korpusas, pasuktas 15° – 38 / 38 (iš viso 236 / 240). Nauja: name 25 pastogės sienelė ir stoglangis žemesniame pastogės aukšte neįmanomi, kai virš jo yra dar vienas (palėpės) aukštas; name 23 keturšlaičio stogo kraigas virš plano su 30° siena susitraukia į 2 cm atkarpą. Namai 24, 26, 27, 28, 30 – kopijuojami. Pastaba: paleidiklis spustelėja tiksliai apskaičiuotame taške (1 cm tikslumu) – žmogui įstrižų sienų kampus tektų taisyti laukais, todėl veiksmų skaičius jam būtų didesnis.

**Visi 20 namų: 2 881 veiksmas, 872 elementai – tikslūs (±10 cm) 824 (94 %; iš bandytų 843 – 98 %), netikslūs 5, neįmanomi 14, nebandyti 29. Neįmanomų kambarių – 0** (visi 241 kambariai ir lauko zonos nubraižyti tiksliai; tarp jų penkiakampiai su 45° siena, aštuonkampis, 12 kampų bokštelis, terasos ant garažo ir stogo). Namų, kuriuose viskas, kas bandyta, tikslu: **10 iš 20** (02, 03, 04, 05, 06, 07, 09, 10, 11, 19).

| Ratas | Kodas | Tikslūs | Neįmanomi | Pastaba |
|---|---|---|---|---|
| 1 (18:53) | iki 18:38 | 736 / 876 = 84 % | 34 | dalis laiptų nuokrypių buvo mano specifikacijų klaida |
| 3 (19:52) | P pataisos iki 19:17 | 796 / 875 = 91 % | 28 | konsolė, laiptų „Centras X; Y“, vidinė bendra siena |
| 4 (20:47) | `e7c12d5c` | 824 / 872 = 94 % | 14 | + IŠORĖS tikslūs laukai, EKRANO savas angos dydis, P terasa viršutiniame aukšte |

Skaitant: (1) tai **mano paleidiklio** matavimas; oficialus – KOKYBĖS matuoklis (`npm run test:aruodo-kopija`, neįmanomas = 100 klaidų), jo skaičiai gali skirtis. (2) „Tikslu“ = kambario kampai, angos vieta ir matmenys, laiptų centras ir gabaritas, stogo tipas / nuolydis / karnizas / kraigo kryptis, priestato vieta ir matmenys ±10 cm. **Nematavau:** stogo 3D geometrijos (kraigų aukščių, sąlajų), fasado medžiagų, turėklų, langinių, kaminų – jie „nebandyta“ (29) arba neįtraukti.

## Kas liko – pagal svorį

### P – planas, sienos, aukštai

1. **Rūsio / pusrūsio langai atmetami „būtų po žeme“ – 6 langai** (08 – 2, 14 – 1, 20 – 3). (a) Pusrūsio, iškilusio 90 cm virš žemės (20), ir aukšto cokolio (14) padaryti negalima: žemės lygis prie namo nenustatomas. (b) Šlaite (08) nuolydis – tik viso sklypo aukščių skirtumas (≤ 6 m), todėl ties šonine siena žemė lieka virš lango; rūsio išėjimas (iškasimas pietų pusėje) veikia – žemė −295 cm, neprašytų angų nebeprideda.
2. **Lubos aukštesnės už aukštą vienaaukščiame name – 4 kambariai** (12 – 360 cm, 17 – 420 cm). Laukas „Lubų aukštis“ ≤ aukšto aukščio (patikrinta kode), „Tuštuma“ galima tik kai yra viršutinis aukštas. Apėjimo (pakelti visą aukštą ir žeminti kitus kambarius) nebandžiau – jis pakeistų visų išorinių sienų aukštį.
3. **A formos namas (18):** stogo nuo pat žemės (1 a. be vertikalių sienų) nėra – pastogės jungiklis tik viršutiniam aukštui.
4. Nebandyta: išorinės sienos storis (09 – 20 cm rąstai, 20 – 50 cm mūras; skydelyje storis tik rodomas, konstrukcijos keitimo nebandžiau), nuovaža į nuleistą / rūsio garažą (01, 14), atraminės sienelės vieta (08), galerijos turėklai (04, 15, 18), laiptinės antstatas ant stogo (16).

### IŠORĖ – stogai, langai, fasadas

1. **Trikampio (frontono formos) lango nėra** (15, 18): tarp 12 lango tipų tik stačiakampiai, arkinis ir vitrina – gaunamas stačiakampis tų pačių matmenų.
2. **Split-level sparno atskiras stogas (01):** dialoge „Atskiras stogas“ siūlomos tik 3 patalpos (Virtuvė, Prieškambaris, „Patalpa 125,8 m²“) – 2 a. kambarių, kuriems jo reikia, sąraše nėra. Priežasties neišsiaiškinau. Stogo karnizo aukščio atskirai nustatyti negalima (nebandyta).
3. **Nuolydžių slankiklių ribos:** mansardos apatinis 30–60° (14: norėta 70°; variantų „Mansarda su skirtingais nuolydžiais“ pažymėjęs stogą neradau – iki galo nebandyta), atskiro stogo 5–45° (13: kūgis 55° → 45°).
4. **Name su plokščiu stogu-terasa (16) stogo 3D vaizde pažymėti nepavyko** (4 bandymai) – tikslių priestato laukų nepasiekiau; per langą „Architektūra“ 2 aukšto erkeris atsiranda 1 aukšte be matmenų.
5. Nebandyta: kaminas („Pridėti kaminą“ yra), mūrinė krosnis, langinės, ištisinė stoglangio juosta (12), lenkti langai bokštelyje (13), stogo danga per sieną (15), sąlajų geometrija, lauko laiptai prie aukšto cokolio.

### EKRANAS – paspaudimų skaičius ir kelias

Vidutiniškai **144 veiksmai namui, 3,4 veiksmo bandytam elementui** (pirmame rate – 136; skaičius nesumažėjo, nors perjungimų liko mažiau).

- **21 % (590) – „Savas lango / durų dydis“**: 417 angų prireikė 590 pildymų, nes plotis, aukštis ir palangė – trys atskiri laukai, o gretimų angų dydžiai skiriasi. Siūlymas: vienas laukas „140×150/90“ arba paskutinių dydžių mygtukai.
- 6 % (174) – įrankio perjungimas (buvo 14 %), 6 % – Esc, 5 % (152) – kambario tipo keitimas po nubraižymo, 6 % – aukštai.
- **Tikslūs priestatų ir kukulių laukai pasiekiami tik dukart spustelėjus stogą 3D vaizde**; „Tikslūs matmenys ir vieta“ po kiekvieno „Pridėti“ vėl suskleidžiami (+1 paspaudimas elementui). Pažymėjus stogą skirtukai dingsta, Esc neatžymi – reikia išeiti į kitą zoną (+2).
- Langas „Architektūra“ po „Pridėti“ lieka atidarytas ir užstoja skydelį (reikia Esc).
- Priestato, padėto iš katalogo, plane spustelėjimu nebepažymėsi (Aplinka); katalogo grupė „Architektūra“ randama tik Aplinkos lauko daiktų paieškoje, plano baldų paieška „erkeris“ nieko neranda; su aktyviu 2 aukštu daiktas nepadedamas.

## Kas pataisyta nuo pirmo rato (patikrinta pakartotiniu kopijavimu)

- **P:** konsolė iki 4 m (06: 27 / 49 → 48 / 48); laiptų „Centras X; Y“ (laiptai 21 iš 21 tikslūs, buvo 0 iš 11); split-level grindų lygiai ir pusaukščio laiptai (01: 65 / 66 bandytų); vidinė bendra siena (10: 72 / 72); terasa ant garažo / stogo kaip zona viršutiniame aukšte (06, 07).
- **IŠORĖ:** tikslūs priestatų laukai – erkeris, prieangis, balkonas, prancūziškas balkonas, stoginė, žiemos sodas, pergolė: 13 iš 14 tikslūs (buvo 0 iš 6); kukulės laisvo pločio (03, 14); kūgio ir piramidės stogai (13, 19); „kraigas žemesnis“ (05); langas iki 6 m (04); šlaitinis stogas virš įstrižos sienos (02); pusvalmis (09, 20).
- **EKRANAS:** savas angos dydis įrankyje – 409 iš 417 angų tikslios be pakartotinio žymėjimo; „+ aukštas“ įsimena pasirinkimą.

## Mano paties klaidos, kurias radau ir pataisiau

- Pirmo rato „laiptai 11 iš 11 netikslūs“ – dalis buvo specifikacijų klaida (laiptai ant sienos storio); pataisyta 18:46, generatorius dabar tikrina laiptų ir angų tilpimą.
- Namas 20: grindų lygius buvau surašęs nuo žemės, ne nuo pagrindinių grindų – 8 „netikslūs“ lygiai buvo mano. Namas 11: erkeris ir kambario kontūre, ir kaip priestatas – 99 cm „nuokrypis“ buvo dvigubas reikalavimas.
- Paleidiklis po „Architektūra“ lango nespausdavo Esc – todėl „Terasa ant stogo“ (06, 16) ir stoglangis (15) atrodė neveikiantys; rūsio išėjimo varnelę (08) kartą nuspaudė dukart. Tai buvo ne programos klaidos.
- Trečias ratas (91 %) buvo paleistas dar be IŠORĖS ir EKRANO pataisų (jos sulietos 19:17, po mano atsinaujinimo) – todėl 19:52 lentelėje jų naudos nesimatė.
