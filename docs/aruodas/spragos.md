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

---

# Aruodo kopijavimo spragos – pagal svorį

Sugeneruota 2026-12-24T00:28Z iš 36 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **APDAILA** – langų ir durų tipai / dydžiai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 22 | 22 | 03, 06, 09, 14, 15, 18, 20, 21, 22, 23, 24, 28, 34 | IŠORĖ | window: netikslu – plane tiksli, bet 3D vaizde uždengta lauke 100 %, viduje 0 %, virš stogo 0 % | 03 o19: norėta double 150×150/85, gauta double 150×150/85 (nuokrypis 0 cm) · 03 o20: norėta double 150×150/85, gauta double 150×150/85 (nuokrypis 0 cm) · 03 o21: norėta tall 120×230/0, gauta tall 120×230/0 (nuokrypis 0 cm) · 06 o16: norėta vitrina 500×250/0, gauta vitrina 500×250/0 (nuokrypis 0 cm) |
| 2 | 8 | 8 | 02, 14, 16, 18, 20, 24, 36 | IŠORĖ | door: netikslu – plane tiksli, bet 3D vaizde uždengta lauke 40 %, viduje 20 %, virš stogo 0 % | 02 o1: norėta ext-glass 180×210/0, gauta ext-glass 180×210/0 (nuokrypis 1 cm) · 14 o6: norėta ext-classic 100×210/0, gauta ext-classic 100×210/0 (nuokrypis 0 cm) · 16 o9: norėta int-flat 70×210/0, gauta int-flat 70×210/0 (nuokrypis 0 cm) · 18 o1: norėta ext-classic 90×210/0, gauta ext-classic 90×210/0 (nuokrypis 0 cm) |
| 3 | 6 | 6 | 13, 18, 24, 25, 30, 36 | IŠORĖ | roof-coverage: netikslu – šlaitinis stogas dedamas tik virš viršutinio aukšto kambarių kontūro; kur viršutinis aukštas siauresnis už namą – plokščias stogas; valdiklio „Apatinio aukšto stogas“ nep | 13 L0: norėta hip stogas virš viso namo, gauta 6.1 m² 1 aukšto lieka po plokščiu stogu (membrana) · 18 L0: norėta gable stogas virš viso namo, gauta 15 m² 1 aukšto lieka po plokščiu stogu (membrana) · 24 L1: norėta gable stogas virš viso namo, gauta 13.5 m² 2 aukšto lieka po plokščiu stogu (membrana) · 25 L1: norėta gable stogas |
| 4 | 6 | 2 | 15, 18 | APDAILA | gable-glazing: neimanoma – trikampio (frontono formos) lango tipo nėra (12 tipų: stačiakampiai, arkinis, vitrina); patikrinta N.WIN_STYLES | 15 f3 · 18 f3 |
| 5 | 6 | 2 | 18, 25 | P | knee: neimanoma – pastogės jungiklio nėra | 18 L0 · 25 L1: norėta 50 |
| 6 | 3 | 1 | 14 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 14 o27 |
| 7 | 3 | 1 | 25 | IŠORĖ | skylight: neimanoma – stogo langas nepadėtas: Spustelėkite ant namo stogo – viršutinio aukšto ribose. | 25 f2 |
| 8 | 2.5 | 5 | 04, 15, 18, 26, 28 | P | gallery: nebandyta – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau | 04 f2 · 15 f2 · 18 f4 · 26 f2 |
| 9 | 1.5 | 3 | 09, 20, 28 | P | thick-walls: nebandyta – sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas); storis priklauso nuo sienų konstrukcijos, kurios keitimo (3 žingsnis) nebandžiau | 09 ext: norėta 20 cm · 20 ext: norėta 50 cm · 28 ext: norėta 60 cm |
| 10 | 1 | 1 | 02 | IŠORĖ | roof: netikslu – pagrindinio stogo kraigas po atskirų stogų pridėjimo – ne ta kryptimi; valdikliais „išilgai / skersai / automatiškai“ nepataisyta | 02 main: norėta gable 35° karnizas 60 kraigas x, gauta gable 35° karnizas 60 kraigas kitas (po atskirų stogų) |
| 11 | 1 | 2 | 02, 11 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 · 11 f3 |
| 12 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 13 | 1 | 2 | 09, 21 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 · 21 f2 |
| 14 | 1 | 1 | 13 | IŠORĖ | roof-part: netikslu – kūginis stogas, viršūnė aukščiau pagrindinio kraigo | 13 part1: norėta cone 55° , gauta cone 45° −0 |
| 15 | 1 | 1 | 14 | IŠORĖ | roof: netikslu – nuolydžio ribos: Nuolydis, °: slankiklis leidžia tik 30–60, norėta 70 | 14 main: norėta mansard 70° karnizas 40 kraigas x, gauta mansard 75° karnizas 40 kraigas x |
| 16 | 1 | 2 | 14, 20 | P | high-plinth: nebandyta – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau | 14 f3 · 20 f2 |
| 17 | 1 | 2 | 14, 20 | IŠORĖ | outside-stairs: nebandyta – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau | 14 f4 · 20 f3 |
| 18 | 1 | 1 | 15 | APDAILA | window: netikslu – trikampė vitrina virš 1 a. vitrinos iki kraigo | 15 o11: norėta gable-glass 500×300/0, gauta single 500×300/0 (nuokrypis 0 cm) |
| 19 | 1 | 1 | 18 | APDAILA | window: netikslu | 18 o7: norėta gable-glass 240×200/0, gauta single 240×200/0 (nuokrypis 0 cm) |
| 20 | 1 | 1 | 28 | APDAILA | door: netikslu – arka iš virtuvės į salę | 28 o6: norėta arka 240×210/0, gauta opening 240×210/0 (nuokrypis 0 cm) |
| 21 | 1 | 1 | 30 | IŠORĖ | balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 30 f2: norėta 600×250 @900,1000 a.1, gauta 300×120 @800,1020 a.1 (klasikinis-stiklas) (nuokrypis 300 cm) |
| 22 | 1 | 1 | 33 | P | app-warning: netikslu – „Vonia“ uždėtas ant „Virtuvė“ – kambariai negali persidengti. „Pataisyti“ perstums jį šalia. | 33 w1: norėta be įspėjimų, gauta programos įspėjimas |
| 23 | 1 | 1 | 34 | P | level: netikslu – aukšto aukščio laukas priima 200 (ribos 200–450 cm) | 34 L1: norėta 185/20, gauta 200/20 (nuokrypis 15 cm) |
| 24 | 1 | 1 | 36 | IŠORĖ | roof: netikslu | 36 main: norėta gable 30° karnizas 40 kraigas x, gauta gable 30° karnizas 40 kraigas kitas |
| 25 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 26 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 27 | 0.5 | 1 | 04 | IŠORĖ | chimney: nebandyta – Išorės skydelyje (pažymėjus stogą) yra „Pridėti kaminą“; per sąsają nebandžiau | 04 f3 |
| 28 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 29 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – tikrinama per cokolinio aukšto šoninius langus (angos) | 08 f5 |
| 30 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |
| 31 | 0.5 | 1 | 12 | APDAILA | glass-wall: nebandyta – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas | 12 f3 |
| 32 | 0.5 | 1 | 12 | IŠORĖ | skylight-strip: nebandyta – stoglangio ruošiniai – iki 134 × 140; ištisinės 8 m juostos tarp ruošinių nėra, tikslių laukų kelio (Išorės skydelis) nebandžiau | 12 f4 |
| 33 | 0.5 | 1 | 13 | APDAILA | curved-windows: nebandyta – lenkto lango tipo tarp 12 lango tipų nėra; siaurų tiesių langų kiekvienoje bokštelio atkarpoje nebandžiau | 13 f3 |
| 34 | 0.5 | 1 | 13 | APDAILA | tower-windows: nebandyta – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta | 13 f4 |
| 35 | 0.5 | 1 | 14 | IŠORĖ | mansard-slopes: nebandyta – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau | 14 f1 |
| 36 | 0.5 | 1 | 14 | P | basement-garage-ramp: nebandyta – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau | 14 f2 |
| 37 | 0.5 | 1 | 15 | IŠORĖ | roof-to-wall-cladding: nebandyta – fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra | 15 f4 |
| 38 | 0.5 | 1 | 16 | P | roof-access: nebandyta – laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – per sąsają nebandžiau | 16 f5 |
| 39 | 0.5 | 1 | 17 | IŠORĖ | clerestory: nebandyta – viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“ | 17 f1 |

## EKRANAS – paspaudimų skaičius

Visi 36 namai: 5618 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| savas angos dydis (įrankio laukai) | 1216 | 22 % |
| angos padėjimas | 832 | 15 % |
| kambario / zonos braižymas | 585 | 10 % |
| stogas | 350 | 6 % |
| įrankio (per)jungimas | 347 | 6 % |
| Esc | 328 | 6 % |
| aukštai | 295 | 5 % |
| kambario tipo keitimas po nubraižymo | 288 | 5 % |
| kita (išorės elementai ir kt.) | 273 | 5 % |
| angos tipo / ruošinio pasirinkimas | 272 | 5 % |
| išorės elementai (priestatai, stogo langai) | 253 | 5 % |
| žymėjimas (papildomas spustelėjimas) | 185 | 3 % |
| laiptai | 178 | 3 % |
| navigacija | 162 | 3 % |
| kambario laukai | 40 | 1 % |
| angos matmenų laukai | 14 | 0 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 177 | 67 | 2.6 |
| 02-L-istriza | 127 | 33 | 3.8 |
| 03-mansarda-stoglangiai | 152 | 47 | 3.2 |
| 04-antra-sviesa | 126 | 44 | 2.9 |
| 05-ketursl-priestatas | 132 | 42 | 3.1 |
| 06-plokscias-konsoles | 161 | 49 | 3.3 |
| 07-sublokuotas | 113 | 36 | 3.1 |
| 08-slaitas-cokolis | 137 | 44 | 3.1 |
| 09-medinis-verandos | 176 | 37 | 4.8 |
| 10-dvibutis | 218 | 70 | 3.1 |
| 11-T-erkeris-balkonas | 166 | 46 | 3.6 |
| 12-U-atriumas | 138 | 40 | 3.5 |
| 13-bokstelis-apvali | 153 | 38 | 4.0 |
| 14-mansardinis-rusio-garazas | 159 | 50 | 3.2 |
| 15-barnhouse-antresole | 120 | 28 | 4.3 |
| 16-miesto-3a | 140 | 40 | 3.5 |
| 17-Z-vienslaiciai | 126 | 36 | 3.5 |
| 18-A-formos | 100 | 24 | 4.2 |
| 19-ziemos-sodas-astuonkampis | 131 | 37 | 3.5 |
| 20-murinis-priestatai | 192 | 56 | 3.4 |
| 21-trobele-priestatai | 172 | 45 | 3.8 |
| 22-kiemas-mansardos | 240 | 68 | 3.5 |
| 23-kampai-30-60 | 145 | 35 | 4.1 |
| 24-laiptu-rusys | 211 | 70 | 3.0 |
| 25-zemos-pastoges | 180 | 54 | 3.3 |
| 26-garazas-antresole | 149 | 38 | 3.9 |
| 27-terasos-lygiai | 184 | 56 | 3.3 |
| 28-tvartas-rekonstruotas | 231 | 68 | 3.4 |
| 29-du-turiai-15 | 148 | 38 | 3.9 |
| 30-dvarelis-portikas | 210 | 55 | 3.8 |
| 31-mazos-patalpos | 109 | 36 | 3.0 |
| 32-didziosios-erdves | 82 | 23 | 3.6 |
| 33-sala-pravaziavimas-pirtis | 131 | 38 | 3.4 |
| 34-zemos-lubos-195 | 68 | 20 | 3.4 |
| 35-bokstas-7-lygiai | 256 | 43 | 6.0 |
| 36-ribos-ilgi-siauri-smailus | 158 | 37 | 4.3 |
