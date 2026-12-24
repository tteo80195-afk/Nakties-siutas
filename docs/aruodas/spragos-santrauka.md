# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Galutinė būsena 2026-12-24 00:28 UTC, programos kodas `naktis-cedreo` `1846682b` + mano pataisos K20, K21, S39, S40.** 36 namai (`docs/aruodas/namai/`: 01–20 pirmieji sunkūs, 21–30 nauji „nenuspėjami“, 31–36 ribiniai) nukopijuoti per sąsają tikrais spustelėjimais ir laukų pildymu (`node tools/aruodas-kopija.js`). Kiekvienam yra plano ir 3D kadras (`kadrai/<id>.jpg`, `<id>-3d.jpg`), nukopijuoto namo projektas (`projektai/<id>.json`), 3D matomumo (`matomumas.json`) ir normų (`normos.json`) patikra.

| Namai | Namų | Veiksmų | Elementų | Tikslūs (±10 cm ir matomi 3D) | Netikslūs | Neįmanomi | iš jų kambarių (×100) | Nebandyta | Be nė vienos klaidos |
|---|---|---|---|---|---|---|---|---|---|
| 01–20 (pirmieji sunkūs) | 20 | 2 944 | 893 | 836 (94 %) | 24 | 4 | 0 | 29 | 01, 04, 05, 07, 08, 10, 11, 12, 17, 19 |
| 21–30 (nauji, „nenuspėjami“) | 10 | 1 870 | 531 | 511 (96 %) | 14 | 2 | 0 | 4 | 26, 27, 29 |
| 31–36 (ribiniai atvejai) | 6 | 804 | 197 | 189 (96 %) | 8 | 0 | 0 | 0 | 31, 32, 35 |
| **Visi** | 36 | 5 618 | 1 621 | 1 536 (95 %) | 46 | 6 | **0** | 33 | 16 iš 36 |

Iš 46 netikslių 30 – angos, kurios plane tikslios, bet 3D vaizde uždengtos; 6 – stogo aprėptis; 10 – kiti. 3D matomumas matuotas 00:17; šeši namai (02, 09, 11, 29, 30, 36) po to nukopijuoti dar kartą pataisytu paleidikliu (kraigo kryptis) – jų matomumo iš naujo nematavau. **3D matomumas:** 30 iš 492 lauko langų ir durų nematomi arba uždengti (16 namų). **Normos:** 22 iš 36 kopijų – be raudonų klaidų (prieš S39–S41 pataisas – 7 iš 36); likusiose 14 – 38 klaidos.

**Kaip skaityti.** „Tikslu“ – ±10 cm: kambarių kampai, angų vieta ir matmenys, laiptai, aukštų aukščiai, grindų lygiai, stogo tipas / nuolydis / karnizas, priestatų vieta ir matmenys; papildomai tikrinama, ar nėra neprašytų aukštų / kambarių / angų, ar stogas dengia visą namą, ar anga matoma 3D (KRITIKOS testas) – anga, kurios 3D nesimato, laikoma netikslia. Oficialus procentas – KOKYBĖS matuoklio; čia – mano paleidiklio. Paleidiklis spustelėja tiksliai apskaičiuotame taške; žmogui įstrižus kampus tektų taisyti laukais. Tarp paleidimų rezultatas svyruoja 1–2 elementais namui (apkrovus kompiuterį kartais nepasižymi kambarys ar laiptai).

## 1. Kas liko ateičiai – pagal svorį

**1. Stogas tik virš viršutinio aukšto kontūro (IŠORĖ + P, stogo modelis) – didžiausias likęs neatitikimas, matomas akimis.** Kur viršutinis aukštas siauresnis už namą, likusi dalis lieka po plokščiu stogu: 30 dvarelis – 129 m² (mezoninas su stogu, visas pirmas aukštas plokščias), 36 – 101 m², 25 pusantro aukšto namas – 57 m² (dviejų aukštų dėžė su mažu stogeliu), 18 A formos – 15 m² (po bandymo uždengti; šlaitų nuo žemės nėra), 24 – 13,5 m², 13 – 6 m². Valdiklis „Apatinio aukšto stogas (virš viso kontūro)“ padeda, kai apatinio aukšto patalpa visa be viršaus (01 – uždengta), bet ne kai ji iš dalies po viršutiniu aukštu. Reikia: pagrindinis stogas virš viso namo kontūro, viršutinio aukšto kambariai – po juo.

**2. 3D uždengtos angos – 30 iš 492 (IŠORĖ / P, KRITIKOS K12).** Daugiausia frontonų (galinių sienų) langai ir durys viršutiniame aukšte, uždengti 100 %: 03 (3), 20 (3), 15, 18, 21, 22, 24 (po 2); kyšo virš stogo: 09 (2), 34 (2); iš dalies uždengti (28–40 %): 14 (2), 28 (2), 36 (2), 02, 06, 16, 23 (po 1). Po K21 namas 01 – 0 uždengtų (buvo 2), po P K22 namas 04 – 0.

**2a. Kraigo kryptis, kai yra atskirų stogų (IŠORĖ, KRITIKOS K30).** Name 02, pridėjus atskirą miegamųjų sparno stogą, pagrindinio stogo kraigas lieka skersai 13 m sparno; mygtukais „išilgai / skersai / automatiškai“ paleidiklis jo nepataisė (matuota pagal modelio kraigo liniją) – namas 02 dabar 32 iš 33. Iki 00:19 paleidiklis kryptį nustatydavo prieš pridėdamas atskirus stogus ir 02 stogą rodė kaip tikslų – tai buvo mano klaida, pataisyta. Namai 09, 11, 29 po pataisos – be pokyčių (tikslūs).

**3. APDAILA (langų ir durų tipai):** trikampio (frontono formos) lango nėra – 15, 18; durų tipas „arka“ 240 cm tampa „anga“ – 28.

**4. IŠORĖ:** mansardos nuolydis – slankiklis 30–60°, kitaip tik 12 variantų (14: 75° vietoj 70°); atskiro stogo nuolydis 5–45° (13: kūgis 55° → 45°); antras priestatas per tikslius laukus – balkonas virš portiko (30) gautas 300 × 120 vietoj 600 × 250, nes pridėjus prieangį stogo 3D nebepavyko pažymėti ir liko tik langas „Architektūra“ be matmenų.

**5. P:** rūsio langas „po žeme“ (14 – žemės lygis prie namo nenustatomas); pastogės sienelė ir stoglangis žemesniame pastogės aukšte, kai virš jo yra palėpės aukštas (25); A formos namo 1 a. šlaitai (18); aukšto aukštis < 200 cm (34: 185 → 200); vonios „sala“ kambaryje – „kambariai negali persidengti“ (33); neįrengta palėpė (tipas „attic“) normose nelaikoma laiptų atvykimo vieta – 21 namo pastogės kambarėlis „nepasiekiamas“ (tikrintina).

**6. EKRANAS:** 156 veiksmai namui. 21 % – „Savas lango / durų dydis“ (trys atskiri laukai, ~1,4 pildymo angai); tikslūs priestatų ir kukulių laukai – tik dukart spustelėjus stogą 3D vaizde, po kiekvieno „Pridėti“ suskleidžiami; langas „Architektūra“ po „Pridėti“ lieka atidarytas; priestato, padėto iš katalogo, plane spustelėjimu nebepažymėsi.

**7. Nebandyta (33):** antresolių turėklai, kaminai, krosnys, langinės, nuovažos, atraminės sienelės, aukštas cokolis ir lauko laiptai, sienų storis (skydelyje tik rodomas), stoglangio juosta, lenkti langai, sąlajų geometrija.

## 2. Neįmanomi kambariai (×100)

**Dabar – 0 visuose 36 namuose.** 21:38–22:15 ribiniuose namuose 31–36 radau 9 neįmanomus kambarius (WC 0,88 m², podėlis 0,66 m², sandėliukas 55 × 300 cm, 4 ir 5 aukšto kambariai, 182 m² loftas, 24 m koridorius, 2 a. kambarys ant kolonų, rūsys po kiemu); P juos pataisė 22:47 (ribos – įspėjimas vietoj draudimo), pakartotinis kopijavimas tai patvirtino: 31 – 36 / 36, 32 – 23 / 23, 35 (7 lygių bokštas) – be klaidų, 36 – visi 12 kambarių sukurti. Kiti ribiniai atvejai pavyko iš karto: koridoriai 70 ir 75 cm pločio, trikampis su 10° kampu, 12 kampų kambarys, 15° pasuktas korpusas, 30° / 60° sienos, kambarys kambaryje, kambarys virš pravažiavimo, atskiras pastatas, du rūsio lygiai.

## 3. Išorė: ar kopija atrodo kaip originalas (3D)

3D kadrus peržiūrėjau akimis (01, 13, 18, 20, 22, 23, 24, 25, 30): **atitinka** – 13 (bokštelis su kūgiu), 20 (pusvalmis ir priestatų stogai), 22 (žiedas aplink kiemą su trimis stogais), 23 (keturšlaitis virš 30° sienos ir piramidė virš šešiakampio), 24; **neatitinka** – 18 (A formos: dėžė su stogeliu), 25 (pusantro aukšto: dviejų aukštų dėžė su mažu stogu), 30 (dvarelis: pirmas aukštas plokščiu stogu). Namas 01 po K20 – be neprašyto trečio aukšto. Likusių 27 namų 3D kadrų akimis neperžiūrėjau – jiems galioja tik automatinės patikros (stogo aprėptis ir KRITIKOS matomumo testas).

## 4. Raudonos normų klaidos kopijose (K26 – tikslas 0)

`node tools/aruodas-normos.js` → `normos.json`. **22 iš 36 kopijų – 0 raudonų klaidų.** Likusios 38 klaidos (14 namų):

- **Senų namų savybės, kurios tikrame name irgi pažeistų dabartines normas (26 klaidos):** 21 trobelė – 11 (lubos 2,4 ir 2,1 m, kopėčios 70 cm, be vonios, maži langai), 34 – 8 (lubos 2,0 m, kopėčios, be vonios), 25 – 4 (pastogė 2,2 m, kopėčios į palėpę), 18 – 2 (kopėčios), 09 – 1 (be vonios). Šių aprašų netaisiau – tai ir yra tipo esmė; nuspręsti, ar senam namui šios klaidos turi būti raudonos, – P / savininkui.
- **Mano aprašų likučiai (12):** 24 – 3 (rūsio sporto salė 2,4 m, mansardos studijoje ≥ 2,3 m tik 46 % ploto, šviesa 1:11), 22 – 2 ir 28 – 1 (mansardos miegamuosiuose ≥ 2,3 m aukštis mažiau nei pusėje ploto), 13 – 1 (svetainės šviesa 1:17), 16 – 1 (į stogo terasą nėra laiptų), 20 ir 26 – po 1 (laiptų pakopa 18,6 ir 23,8 cm – ilgesni netelpa), 31 – 1 (virtuvėlė be lango), 35 – 1 (bokštas 8,8 m nuo sklypo ribos).
- **Programos klaidų tarp jų neradau**, išskyrus tikrintiną 21 namo „nepasiekiamą“ pastogės kambarėlį (žr. 1 sk. 5 p.).

## 5. Ką per pratęsimą pataisiau pats (perimta iš P koordinatoriaus nurodymu)

- **K20** – pusaukščio laiptai (prie patalpos, kurios grindys ≥ 60 cm kitame lygyje) nebekuria neprašyto aukšto ir nešalinami kaip „vedantys į niekur“. Namas 01: aukštai „0:6 1:8 2:1“ → „0:6 1:8“, atskiras sparno stogas uždedamas.
- **K21** – pusaukščio juosta iškerpama ties šio ir žemesnio aukšto angomis (langas 60 × 60 ir garažo vartų viršus buvo uždengti).
- **S39** – normose pusaukščio laiptai jungia to paties aukšto patalpas („Nepasiekiama patalpa“ nebėra). **S40** – stiklinės lauko durys skaičiuojamos kaip šviesa (70 % angos – prielaida) ir išėjimas.
- **S41** – 13 aprašų papildyti durimis ir laiptais, 7 – virtuvės / vonios tipais, 7 – laiptų ilgiais pagal normą; generatorius nebeleidžia kambario be durų ar nepasiekiamo nuo lauko durų. **S30** – paleidiklis verandos-patalpos antrą kartą nebededa.
- Liesti P failai: `app/js/app.js`, `app/js/core/apsaugos.js`, `app/js/p-architektura.js`, `app/js/norms.js`, `parts3d/b6-architektura.js` (→ `view3d.js`). Testai: `tests/fable-b-pusaukscio-laiptai.js` 11/11, `tests/fable-b-normos-kopijos.js` 9/9 (abu krenta sename kode), `fable-b-mazas-kambarys` pritaikytas naujoms P riboms (13/13). `npm run test:fable-b` 00:25: 13 iš 14 žali; **krenta `fable-b-terasos` (7/8)** – ta pati patikra krenta ir kode `1846682b`, kuriame mano šio vakaro pakeitimų dar nėra, t. y. ne dėl K20 / K21 / S39 / S40; priežasties nenustačiau (→ P: daug šablonų su garažu rodo terasos įspėjimą). Auksiniai vaizdai 29/29 (22:57, po K20 / K21; po S39 / S40 nekartoti – normos į sąmatą neįeina).

## 6. Kas pataisyta kitų sesijų ir patvirtinta pakartotiniu kopijavimu

Tikslūs (namai 01–20): 84 % (18:53) → 91 % → 94 % (20:47). **P:** konsolė iki 4 m, laiptų „Centras X; Y“, split-level grindų lygiai, vidinė bendra siena, terasa viršutiniame aukšte, šlaito šoniniai langai (08), pusrūsio langai (20), ribos: kambarys nuo 0,25 / 1 m², iki 5 aukštų, > 150 m² – įspėjimas, koridorius iki 25 m, aukštesnės lubos kambario skydelyje. **IŠORĖ:** tikslūs priestatų ir kukulių laukai, kūgio / piramidės stogai, „kraigas žemesnis“, langas iki 6 m, šlaitinis stogas virš įstrižų sienų, pusvalmis, mansardos variantai. **EKRANAS:** savas angos dydis įrankyje, „+ aukštas“ įsimena pasirinkimą, įrankio parinktys lieka matomos.

## 7. Mano paties klaidos (kad nebūtų palaikytos programos klaidomis)

- Aprašuose trūko durų, virtuvių / vonių, kai kurie laiptai buvo per statūs (S41) – matuoklis tokius namus laikė tiksliais; pataisyta 23:26–23:33.
- Pirmo rato „laiptai 11 iš 11 netikslūs“ – dalis buvo aprašų klaida; namas 20 – grindų lygiai nuo žemės; namas 11 – erkeris du kartus; namai 20, 30 – balkonas be durų.
- Paleidiklis: nespausdavo Esc po „Architektūra“ lango; dukart nuspaudė rūsio išėjimo varnelę; kraigo kryptį matavo netinkamai sudėtingiems stogams (23 – „kraigas 2 cm“ buvo netiesa); verandą dėjo antrą kartą (09); kampinio lango nelygino (06); iki 21:30 nematė neprašytų aukštų ir angų, iki 22:25 – stogo aprėpties, iki 22:45 – 3D matomumo.
