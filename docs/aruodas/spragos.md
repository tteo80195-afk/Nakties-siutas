# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 18:40 UTC:** 20 sunkių tipinių namų specifikacijų – `docs/aruodas/namai/` (KOKYBĖS matuoklio formatas + išsamesni laukai, žr. `FORMATAS-papildymas.md`). Pirmi **10 namų nukopijuoti per sąsają** tikrais spustelėjimais (`node tools/aruodas-kopija.js`, kadrai `docs/aruodas/kadrai/`); namai 11–20 – vykdoma, lentelė apačioje pasipildys.

**10 namų: 1 414 veiksmų, 475 elementai – tikslūs (±10 cm) 402 (85 %), netikslūs 46, neįmanomi 11, nebandyti 16. Neįmanomų kambarių – 0** (visi 128 vidaus kambariai nubraižyti, tarp jų penkiakampiai su 45° siena; 8 kambariai netikslūs – visi name 06 dėl konsolės ribos). Blogiausias namas – 06 (plokščias su 2,5 m konsole): 52 %. Nė vienas namas nepasiekia 95 %.

> **PATAISA 18:46 UTC (laiptai, P 2 punktas):** dalis laiptų nuokrypių – **mano specifikacijų klaida**, ne programos: keliuose namuose laiptų gabaritą buvau padėjęs ant sienos storio (pvz. 200 cm pločio U laiptų centras 110 cm nuo išorinės sienos ašies – 10 cm sienoje). Atskiras bandymas (visi 6 laiptų tipai, kambarys 10 × 8 m): spustelėjus **kambario viduryje laiptai padedami tiksliai (0 cm; sraigtiniai – 10 cm)**, prie sienos – pristumiami taip, kad kraštas būtų 25 cm nuo sienos ašies (spustelėjus 60 cm nuo sienos – nuokrypis 50–75 cm, nes laiptai netelpa). Specifikacijos pataisytos (generatorius dabar tikrina, kad laiptai tilptų tarp sienų), kopijavimą kartoju – iki tol 2 punkto skaičių „11 iš 11“ nelaikykite įrodytu. Lieka tikra: pakeitus laiptų ilgį ar pasukus jie perstumiami; laiptus pažymėti spustelėjimu pavyko ne visada.

Ko dar **nematavau** (kad nebūtų palaikyta įrodyta): stogo geometrijos 3D (kraigų aukščių, sąlajų) – lyginau tik tipą, nuolydį, karnizą ir kraigo kryptį; fasado medžiagų; pusvalmio, langinių, kamino, turėklų. Šie pažymėti „nebandyta“.

## Svarbiausios spragos pagal svorį

### P – planas, sienos, aukštai, laiptai

1. **Konsolė > 1,5 m griauna visą aukštą** (namas 06, 20 netikslių elementų iš 50). 2 a. kambarys, iškištas 2,5 m, sustabdomas ties 1,5 m („iškišti leidžiama iki 1,5 m“), o kiti to aukšto kambariai po to „sustabdomi ties kitu kambariu“: 8 kambariai pasislenka 45–100 cm, kartu 12 durų ir langų. Reikia: leisti didesnę konsolę (su įspėjimu apie koloną / siją) arba bent nestumti kitų kambarių.
2. **Laiptai nė karto nepataikė į vietą: 11 iš 11 netikslūs** (15–170 cm). Padėjus spustelėjimu U laiptai su pasukamomis pakopomis atsiduria 15 cm nuo taško (03), L – 30 cm (10); pakeitus ilgį ar pasukus programa juos perstumia („Laiptai čia netelpa – kerta sieną“: 04 – 110 cm, 01 – 63–140 cm, 08 – 170 cm). Laiptus pažymėti spustelėjimu pavyksta ne visada (07 – nepavyko, ilgis liko 210 vietoj 230). Reikia: laiptų X / Y laukų, kurie nustato abu iš karto, ir kad matmenų keitimas nejudintų centro.
3. **Split-level: antro aukšto kambario grindų negalima nuleisti** (namas 01, 5 kambariai po 170 cm). Laukas „Grindų lygis“ 2 aukšte apribojamas iki 0 („žemyn – tik pirmame aukšte ar rūsyje“), todėl miegamųjų lygio +140 cm tarp 0 ir +310 padaryti negalima. Pirmo aukšto lygiai (−140 garažui, −43) – tikslūs (14 iš 14). Pusaukščio laiptų laukai (P 0c7b6b71) į šį bandymą dar nepateko.
4. **Šlaitas: cokolinio aukšto šoniniai langai atmetami** (namas 08, 2 langai): „Rūsio langas nepadėtas – jis būtų po žeme“, nors toje vietoje žemė ~2 m žemiau lubų. Pats šlaitas per sąsają pavyko: žemė prie šiaurinės sienos −15 cm, prie pietinės −295 cm, rūsio išėjimas įjungtas. Pastaba: įjungus rūsio išėjimą programa pati prideda 2 angas, kurių nebuvo prašyta.
5. **Vidinė bendra (priešgaisrinė) siena dvibučiui** – sąvokos nėra (namas 10); „Bendra siena su kaimynu“ žymima tik išorinei sienai (07 – pavyko).
6. **Terasa ne žemės lygyje** (ant garažo, ant 1 a. stogo – namai 06, 07): zonų įrankis braižo tik žemės lygyje – nebandyta, žr. Išorės „Terasa ant stogo“.

### IŠORĖ – stogai, langai, fasadas, išorės elementai

1. **Erkeris, balkonas, prancūziškas balkonas, prieangis – 6 iš 6 netikslūs** (60–1 000 cm). Pridėjus pasirenkama tik pusė (Š / P / R / V) ir variantas; pločio, gylio ir vietos laukų nėra, elementas pats prisiriša prie pirmos tos pusės angos (balkonas 300 × 120 vietoj 1 300 × 150; erkeris kitame fasado gale). Kampinis langas (06) – pavyko.
2. **Atskiri (dalių) stogai – 5 neįmanomi, 2 netikslūs iš 9.** (a) Į dialogą patenka tik patalpos, virš kurių nėra kito aukšto – split-level sparno (01) ir verandos po pagrindinio stogo karnizu (09) atskirai uždengti negalima; (b) name su įstriža 45° siena (02) šlaitinis stogas pats pakeičiamas plokščiu („šlaitinis stogas dengtų tik dalį namo“) ir mygtukas „Pridėti atskirą stogą“ dingsta; (c) priestato „kraigas žemesnis“ (05, −120 cm) – laukas nerastas atskiro stogo skydelyje; (d) stogo karnizo aukščio atskirai nustatyti negalima (01 – du stogai skirtinguose aukščiuose).
3. **Stogo langai su iškyša – tik paruošti pločiai** (150 / 200 / 260 / 320 cm): 180 cm → 200 (03, 2 vnt.). Stoglangiai (4 vnt., Velux dydžiai) – tikslūs.
4. **Langas aukštesnis nei 4 m** – vitrina per du aukštus 400 × 560 gaunama 400 × 400 (04).
5. Nebandyta (valdiklis yra arba neaišku): pusvalminis stogas (kraštinės režimas „Pusvalmis“), langinės ir apvadai, kaminas per visą aukštį, mūrinė krosnis, terasa ant stogo, atraminių sienelių vieta.

### EKRANAS – paspaudimų skaičius

Vidutiniškai **141 veiksmas namui, 3,1 veiksmo vienam elementui**. Kur dingsta (iš 1 414):

- **15 % (206) – įrankio perjungimas**: padėjus langą ar duris įrankio parinktys (dydis, tipas) dingsta, nes anga pažymima – kitam dydžiui reikia vėl spausti įrankį. Siūlymas: parinktis palikti matomas, kol įrankis aktyvus.
- **14 % (202) – lango dydžio / durų tipo pasirinkimas** + **5 % (69) – angos matmenų laukai**: 12 lango ruošinių nepadengia įprastų dydžių (pvz. 120 × 130, 100 × 120, 80 × 80) – reikia pažymėti ir pildyti iki 3 laukų. Siūlymas: plotį / aukštį / palangę įvesti įrankio juostoje prieš dedant.
- **6 % (85) – kambario tipo keitimas po nubraižymo**: nubraižius kambarys pažymimas ir tipo mygtukai įrankyje dingsta; automatinis tipas dažnai ne tas.
- **8 % (107) – Esc** tarp veiksmų; **4 % – aukštai** („+ aukštas“ visada klausia „Kopijuoti kontūrą / Pradėti tuščią“).
- Kraigo krypties valdiklis atsiranda tik pažymėjus stogą 3D vaizde (skirtuke „Stogas“ jo nėra).

## Paleidiklio (ne programos) trūkumai šiame rate

- Name 09 du verandos langai nepadėti („šioje sienoje vietos nėra“), nes paleidiklis pirma dėjo 300 cm pločio ruošinį šalia durų – pasirinkus siauresnį ruošinį jie greičiausiai telpa; taisau ir kartosiu.
- Prie kai kurių laiptų ir langų priežasties stulpelyje įrašytas pašalinis programos pranešimas (pvz. „Name 6 skirtingų dydžių langai“) – tai ne priežastis; pataisyta kitam paleidimui.
- Atskiro stogo „kraigas žemesnis“ (05) gali būti pasiekiamas pažymėjus stogo dalį 3D – paleidiklis ieškojo tik skydelyje po sukūrimo.

---

# Aruodo kopijavimo spragos – pagal svorį

Sugeneruota 2026-12-23T18:45Z iš 14 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 9 | 3 | 02, 09, 11 | IŠORĖ | roof-part: neimanoma – nėra valdiklio [data-rpadd="1"] (Pridėti atskirą stogą) | 02 part1: norėta gable · 09 part1: norėta shed · 11 part1: norėta hip |
| 2 | 9 | 3 | 08, 14 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 08 o22 · 08 o23 · 14 o25 |
| 3 | 9 | 3 | 09, 12 | P | window: neimanoma – anga nepadėta: Langas nepadėtas: šioje sienoje vietos nėra – ten jau yra kita anga.Gerai | 09 o17 · 09 o18 · 12 o14 |
| 4 | 7 | 7 | 01, 06, 09, 10 | P | stairs: netikslu – Laiptai čia netelpa – kerta sieną ar kitą patalpą. Perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus. | 01 s1: norėta 100×200 rot 0 (pakilimas 140 cm), gauta stairs-straight 100×200 rot 0 (nuokrypis 63 cm) · 01 s2: norėta 100×200 rot 180 (pakilimas -140 cm), gauta stairs-straight 100×200 rot 180 (nuokrypis 128 cm) · 01 s3: norėta 100×230 rot 0 (pakilimas 170 cm), gauta stairs-straight 100×230 rot 0 (nuokrypis 140 cm) · 06 s1: norė |
| 5 | 6 | 2 | 01, 09 | IŠORĖ | roof-part: neimanoma – dialoge nėra patalpos (programa leidžia tik patalpas, virš kurių nėra kito aukšto) | 01 part1: norėta gable · 09 part2: norėta shed |
| 6 | 6 | 2 | 12 | P | ceil-height: neimanoma – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas | 12 Svetainė: norėta 360 · 12 Virtuvė: norėta 360 |
| 7 | 6 | 2 | 14 | IŠORĖ | dormer: neimanoma – stogo langas nepadėtas: Spustelėkite ant namo stogo – viršutinio aukšto ribose. | 14 f5 · 14 f6 |
| 8 | 5 | 5 | 01 | P | floor-level: netikslu – Grindų lygis apribotas iki 0 cm (aukštyje turi likti ≥ 2,0 m, žemyn – tik pirmame aukšte ar rūsyje). | 01 Miegamasis 1 (nuokrypis 170 cm) · 01 Miegamasis 2 (nuokrypis 170 cm) · 01 Koridorius (nuokrypis 170 cm) · 01 Vonia (nuokrypis 170 cm) |
| 9 | 5 | 5 | 06 | P | room: netikslu – „Drabužinė“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai | 06 Drabužinė (nuokrypis 55 cm) · 06 Koridorius (nuokrypis 75 cm) · 06 Vaikų 1 (nuokrypis 50 cm) · 06 Vaikų 2 (nuokrypis 50 cm) |
| 10 | 5 | 5 | 06 | P | door: netikslu – programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai | 06 o8: norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 75 cm) · 06 o9: norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 50 cm) · 06 o10: norėta int-hidden 80×210/0, gauta int-hidden 80×210/0 (nuokrypis 50 cm) · 06 o13: norėta opening 100×210/0, gauta opening 100×210/0 (nuokrypis 50 cm) |
| 11 | 3 | 3 | 05, 10 | IŠORĖ | porch: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 05 f2: norėta 200×200 @-200,575 a.0, gauta 260×160 @-20,675 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) · 10 f1: norėta 200×150 @625,-150 a.0, gauta 260×160 @800,-20 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) · 10 f2: norėta 200×150 @975,-150 a.0, gauta 260×160 @800,-20 a.0 (vienslaitis-kronsteinai) (nuokrypis 60 cm) |
| 12 | 3 | 3 | 06 | P | room: netikslu – „Miegamasis“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki 1,5 m).Gerai | 06 Miegamasis 1 (nuokrypis 100 cm) · 06 Vonia 1 (nuokrypis 100 cm) · 06 Vonia 2 (nuokrypis 100 cm) |
| 13 | 3 | 3 | 06 | P | window: netikslu – programa: Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo. | 06 o22: norėta triple 240×150/85, gauta triple 240×150/85 (nuokrypis 20 cm) · 06 o24: norėta single 60×90/140, gauta single 60×90/140 (nuokrypis 100 cm) · 06 o25: norėta single 60×90/140, gauta single 60×90/140 (nuokrypis 100 cm) |
| 14 | 3 | 1 | 06 | IŠORĖ | roof-part: neimanoma – ne visi dalies kambariai sukurti | 06 part1: norėta terrace |
| 15 | 3 | 1 | 06 | P | cantilever: neimanoma – apsaugos leidžia iškišti viršutinį aukštą iki 1,5 m (N.Apsaugos.LIM.cantilever); 2,5 m konsolė perkeliama / atmetama | 06 f1 |
| 16 | 3 | 1 | 10 | P | party-wall-internal: neimanoma – „Bendra siena su kaimynu“ žymima tik išorinei sienai; vidinė 25 cm priešgaisrinė siena tarp dviejų butų (be angų, atskiri butai) – tokios sąvokos nėra | 10 f3 |
| 17 | 3 | 1 | 12 | IŠORĖ | skylight-strip: neimanoma – stoglangiai – tik paruošti dydžiai (iki 134 × 140); ištisinės 8 m stoglangio juostos nėra | 12 f4 |
| 18 | 3 | 1 | 13 | IŠORĖ | roof-part: neimanoma – atskiro stogo tipo „cone“ nėra (yra: flat, shed, gable, hip, barn, mansard) | 13 part1: norėta cone |
| 19 | 3 | 1 | 13 | IŠORĖ | curved-windows: neimanoma – langas dedamas tik tiesioje sienoje; lenktoje (daugiakampėje) sienoje – tik siauri tiesūs langai kiekvienoje atkarpoje | 13 f3 |
| 20 | 3 | 1 | 14 | IŠORĖ | roof: neimanoma – page.fill: Error: Malformed value Call log: [2m - waiting for locator('#f-pitch')[22m [2m - locator resolved to <input min="30" max="60" step="1" value="35" id="f-pitc | 14 main |
| 21 | 2 | 2 | 03, 04 | P | stairs: netikslu – Name 6 skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo. | 03 s1: norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 0 (nuokrypis 15 cm) · 04 s1: norėta 200×300 rot 90, gauta stairs-l-winder 200×300 rot 90 (nuokrypis 110 cm) |
| 22 | 2 | 2 | 03 | IŠORĖ | dormer: netikslu – stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra) | 03 f5: norėta 180×140 @225,900, gauta 200×0 @225,900 dormer (nuokrypis 20 cm) · 03 f6: norėta 180×140 @925,900, gauta 200×0 @925,900 dormer (nuokrypis 20 cm) |
| 23 | 2 | 2 | 05, 11 | IŠORĖ | bay: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 05 f1: norėta 300×100 @325,0 a.0, gauta 240×80 @1225,-20 a.0 (staciakampis) (nuokrypis 900 cm) · 11 f1: norėta 400×100 @600,600 a.0, gauta 240×80 @999,520 a.0 (staciakampis) (nuokrypis 407 cm) |
| 24 | 2 | 2 | 07, 11 | P | stairs: netikslu – 2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus | 07 s1: norėta 200×230 rot 0, gauta stairs-u-winder 200×210 rot 0 (nuokrypis 27 cm) · 11 s1: norėta 200×230 rot 0, gauta stairs-u-winder 200×220 rot 0 (nuokrypis 18 cm) |
| 25 | 2 | 2 | 08, 11 | IŠORĖ | balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 08 f2: norėta 1300×150 @650,900 a.0, gauta 300×120 @350,920 a.0 (klasikinis-stiklas) (nuokrypis 1000 cm) · 11 f2: norėta 400×150 @400,-225 a.1, gauta 300×120 @380,-225 a.1 (klasikinis-stiklas) (nuokrypis 100 cm) |
| 26 | 1 | 1 | 02 | IŠORĖ | roof: netikslu – Namas su įstrižomis sienomis – šlaitinis stogas dengtų tik dalį namo, todėl parinktas plokščias stogas visam kontūrui.Gerai | 02 main: norėta gable 35° karnizas 60 kraigas x, gauta gable 35° karnizas 60 kraigas kitas |
| 27 | 1 | 2 | 02, 11 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 · 11 f3 |
| 28 | 1 | 1 | 03 | IŠORĖ | french-balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 03 f7: norėta 120×- @0,725 a.1, gauta 160×14 @-20,450 a.1 (stiklas-be-remo) (nuokrypis 276 cm) |
| 29 | 1 | 1 | 04 | P | window: netikslu – vitrina per du aukštus; programa: 2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus | 04 o14: norėta vitrina 400×560/0, gauta vitrina 400×400/0 (nuokrypis 160 cm) |
| 30 | 1 | 1 | 05 | IŠORĖ | roof-part: netikslu – priestato stogas žemesnis, remiasi į pagrindinio šlaitą | 05 part1: norėta hip 30° kraigas −120, gauta hip 30° −0 |
| 31 | 1 | 1 | 06 | P | door: netikslu – išėjimas į stogo terasą; programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai | 06 o15: norėta ext-glass 90×210/0, gauta ext-glass 90×210/0 (nuokrypis 50 cm) |
| 32 | 1 | 1 | 06 | P | window: netikslu – programa: „Kabinetas“ sustabdytas ties kitu kambariu – kambariai negali persidengti.Gerai | 06 o20: norėta hst 300×230/0, gauta hst 300×230/0 (nuokrypis 100 cm) |
| 33 | 1 | 2 | 06, 07 | P | room: nebandyta – terasa ne žemės lygyje (ant stogo / virš kito aukšto): zonų įrankis braižo tik 1 a. lygyje; tikrinama per ypatybę „roof-terrace“ | 06 Stogo terasa · 07 Terasa virš garažo priekio |
| 34 | 1 | 1 | 06 | IŠORĖ | roof-part: netikslu – garažo dalis už 2 a. kontūro (y 900–1300) | 06 part2: norėta flat ° , gauta gable 35° −0 |
| 35 | 1 | 2 | 06, 07 | IŠORĖ | roof-terrace: nebandyta – Išorė → „Terasa ant stogo“ yra atviroms žemesnio aukšto dalims; gylio / turėklo aukščio nustatymo nebandžiau | 06 f3 · 07 f3 |
| 36 | 1 | 1 | 08 | P | stairs: netikslu – Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo kiem | 08 s1: norėta 100×380 rot 0, gauta stairs-straight 100×375 rot 0 (nuokrypis 170 cm) |
| 37 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 38 | 1 | 1 | 13 | P | stairs: netikslu | 13 s1: norėta 170×170 rot 0, gauta stairs-spiral 170×170 rot 101.47000000000003 (nuokrypis 10 cm) |
| 39 | 1 | 1 | 14 | P | stairs: netikslu – Laiptai kerta sieną ar kitą patalpą – palikti ten, kur spustelėjote. Jei tai ne pusaukščio laiptai pro angą, perkelkite juos į erdvesnę vietą arba rinkitės L ar | 14 s2: norėta 200×230 rot 0, gauta stairs-u-winder 200×230 rot 0 (nuokrypis 25 cm) |
| 40 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 41 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 42 | 0.5 | 1 | 04 | P | gallery: nebandyta – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau | 04 f2 |
| 43 | 0.5 | 1 | 04 | IŠORĖ | chimney: nebandyta – židinys yra baldų kataloge; kaminas per visą aukštį kaip konstrukcija – valdiklio plane neradau | 04 f3 |
| 44 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 45 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – priklauso nuo „walkout-basement“ – kol žemės prie sienos palikti negalima, nėra ką tikrinti | 08 f5 |
| 46 | 0.5 | 1 | 09 | IŠORĖ | half-hip: nebandyta – stogo kraštinės režimas „Pusvalmis“ yra (Išorė → Stogas → kraštinė); per sąsają nebandžiau | 09 f3 |
| 47 | 0.5 | 1 | 09 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 |
| 48 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |
| 49 | 0.5 | 1 | 12 | IŠORĖ | glass-wall: nebandyta – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas | 12 f3 |
| 50 | 0.5 | 1 | 13 | IŠORĖ | tower-windows: nebandyta – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta | 13 f4 |
| 51 | 0.5 | 1 | 14 | IŠORĖ | mansard-slopes: nebandyta – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau | 14 f1 |
| 52 | 0.5 | 1 | 14 | P | basement-garage-ramp: nebandyta – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau | 14 f2 |
| 53 | 0.5 | 1 | 14 | P | high-plinth: nebandyta – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau | 14 f3 |
| 54 | 0.5 | 1 | 14 | IŠORĖ | outside-stairs: nebandyta – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau | 14 f4 |

## EKRANAS – paspaudimų skaičius

Visi 14 namai: 1964 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| angos padėjimas | 317 | 16 % |
| įrankio (per)jungimas | 293 | 15 % |
| angos tipo / ruošinio pasirinkimas | 284 | 14 % |
| kambario / zonos braižymas | 256 | 13 % |
| Esc | 150 | 8 % |
| kambario tipo keitimas po nubraižymo | 116 | 6 % |
| stogas | 116 | 6 % |
| angos matmenų laukai | 88 | 4 % |
| aukštai | 85 | 4 % |
| kambario laukai | 68 | 3 % |
| navigacija | 62 | 3 % |
| laiptai | 55 | 3 % |
| žymėjimas (papildomas spustelėjimas) | 42 | 2 % |
| kita (išorės elementai ir kt.) | 32 | 2 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 158 | 63 | 2.5 |
| 02-L-istriza | 102 | 32 | 3.2 |
| 03-mansarda-stoglangiai | 144 | 47 | 3.1 |
| 04-antra-sviesa | 119 | 43 | 2.8 |
| 05-ketursl-priestatas | 123 | 42 | 2.9 |
| 06-plokscias-konsoles | 205 | 48 | 4.3 |
| 07-sublokuotas | 104 | 34 | 3.1 |
| 08-slaitas-cokolis | 133 | 42 | 3.2 |
| 09-medinis-verandos | 140 | 36 | 3.9 |
| 10-dvibutis | 186 | 72 | 2.6 |
| 11-T-erkeris-balkonas | 138 | 43 | 3.2 |
| 12-U-atriumas | 125 | 41 | 3.0 |
| 13-bokstelis-apvali | 145 | 34 | 4.3 |
| 14-mansardinis-rusio-garazas | 142 | 46 | 3.1 |
