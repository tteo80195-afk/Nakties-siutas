# Aruodo kopijavimo spragos – pagal svorį

Sugeneruota 2026-12-23T18:12Z iš 6 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 12 | 4 | 09 | P | window: neimanoma – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai | 09 o15 · 09 o16 · 09 o17 · 09 o18 |
| 2 | 9 | 3 | 02, 09 | IŠORĖ | roof-part: neimanoma – nėra valdiklio [data-rpadd="1"] (Pridėti atskirą stogą) | 02 part1: norėta gable · 09 part1: norėta shed · 09 part2: norėta shed |
| 3 | 9 | 3 | 08 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 08 o21 · 08 o22 · 08 o23 |
| 4 | 5 | 5 | 01 | P | floor-level: netikslu – Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje). | 01 Miegamasis 1 (nuokrypis 170 cm) · 01 Miegamasis 2 (nuokrypis 170 cm) · 01 Koridorius (nuokrypis 170 cm) · 01 Vonia (nuokrypis 170 cm) |
| 5 | 3 | 3 | 01 | P | stairs: netikslu – Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus. | 01 s1: norėta 100×200 rot 0 (pakilimas 140 cm), gauta stairs-straight 100×200 rot 0 (nuokrypis 881 cm) · 01 s2: norėta 100×200 rot 180 (pakilimas -140 cm), gauta stairs-straight 100×200 rot 180 (nuokrypis 1044 cm) · 01 s3: norėta 100×230 rot 0 (pakilimas 170 cm), gauta stairs-straight 100×230 rot 0 (nuokrypis 770 cm) |
| 6 | 3 | 1 | 01 | IŠORĖ | roof-part: neimanoma – dialoge nėra patalpos (programa leidžia tik patalpas, virš kurių nėra kito aukšto) | 01 part1: norėta gable |
| 7 | 3 | 1 | 08 | P | walkout-basement: neimanoma – reljefas prie namo išlyginamas iki aikštelės: žemė prie sienos nepakyla aukščiau ~−15 cm nuo 1 a. grindų, programa pati nukasa ir stato atraminę sienelę (BAIGTA I – nėra) | 08 f1 |
| 8 | 3 | 1 | 09 | IŠORĖ | roof-ends: neimanoma – valdiklio skydelyje „Stogas“ neradau | 09 main: norėta pusvalminis (nupjauti frontonai) |
| 9 | 2 | 2 | 03 | IŠORĖ | dormer: netikslu – stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra) | 03 f5: norėta 180×140 @225,900, gauta 200×0 @225,900 dormer (nuokrypis 20 cm) · 03 f6: norėta 180×140 @925,900, gauta 200×0 @925,900 dormer (nuokrypis 20 cm) |
| 10 | 2 | 2 | 08, 09 | P | stairs: netikslu – Laiptai grąžinti – juos galima statyti tik name (kambaryje), ne lauke.Gerai | 08 s1: norėta 100×380 rot 0, gauta stairs-straight 100×375 rot 0 (nuokrypis 1195 cm) · 09 s1: norėta 80×260 rot 90, gauta stairs-straight 80×260 rot 90 (nuokrypis 40 cm) |
| 11 | 1 | 1 | 02 | IŠORĖ | roof: netikslu – Namas su įstrižomis sienomis – šlaitinis stogas dengtų tik dalį namo, todėl parinktas plokščias stogas visam kontūrui.Gerai | 02 main: norėta gable 35° karnizas 60 kraigas x, gauta gable 35° karnizas 60 kraigas kitas |
| 12 | 1 | 1 | 03 | P | stairs: netikslu – Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo. | 03 s1: norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 0 (nuokrypis 15 cm) |
| 13 | 1 | 1 | 03 | IŠORĖ | french-balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 03 f7: norėta 120×- @0,725 a.1, gauta 160×14 @-20,450 a.1 (stiklas-be-remo) (nuokrypis 276 cm) |
| 14 | 1 | 1 | 07 | P | stairs: netikslu – 2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus | 07 s1: norėta 200×230 rot 0, gauta stairs-u-winder 200×210 rot 0 (nuokrypis 27 cm) |
| 15 | 1 | 1 | 08 | IŠORĖ | balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 08 f2: norėta 1300×150 @650,900 a.0, gauta 300×120 @350,920 a.0 (klasikinis-stiklas) (nuokrypis 1000 cm) |
| 16 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 17 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 18 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 19 | 0.5 | 1 | 02 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 |
| 20 | 0.5 | 1 | 07 | P | room: nebandyta – terasa ne žemės lygyje (ant stogo / virš kito aukšto): zonų įrankis braižo tik 1 a. lygyje; tikrinama per ypatybę „roof-terrace“ | 07 Terasa virš garažo priekio |
| 21 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 22 | 0.5 | 1 | 07 | IŠORĖ | roof-terrace: nebandyta – Išorė → „Terasa ant stogo“ yra atviroms žemesnio aukšto dalims; gylio / turėklo aukščio nustatymo nebandžiau | 07 f3 |
| 23 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – priklauso nuo „walkout-basement“ – kol žemės prie sienos palikti negalima, nėra ką tikrinti | 08 f5 |
| 24 | 0.5 | 1 | 09 | IŠORĖ | half-hip: nebandyta – stogo kraštinės režimas „Pusvalmis“ yra (Išorė → Stogas → kraštinė); per sąsają nebandžiau | 09 f3 |
| 25 | 0.5 | 1 | 09 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 |
| 26 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |

## EKRANAS – paspaudimų skaičius

Visi 6 namai: 769 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| angos padėjimas | 120 | 16 % |
| įrankio (per)jungimas | 106 | 14 % |
| angos tipo / ruošinio pasirinkimas | 104 | 14 % |
| kambario / zonos braižymas | 87 | 11 % |
| stogas | 59 | 8 % |
| Esc | 56 | 7 % |
| kambario tipo keitimas po nubraižymo | 43 | 6 % |
| aukštai | 41 | 5 % |
| laiptai | 37 | 5 % |
| navigacija | 29 | 4 % |
| angos matmenų laukai | 28 | 4 % |
| žymėjimas (papildomas spustelėjimas) | 26 | 3 % |
| kambario laukai | 23 | 3 % |
| kita (išorės elementai ir kt.) | 10 | 1 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 163 | 63 | 2.6 |
| 02-L-istriza | 101 | 32 | 3.2 |
| 03-mansarda-stoglangiai | 145 | 47 | 3.1 |
| 07-sublokuotas | 104 | 34 | 3.1 |
| 08-slaitas-cokolis | 127 | 42 | 3.0 |
| 09-medinis-verandos | 129 | 37 | 3.5 |
