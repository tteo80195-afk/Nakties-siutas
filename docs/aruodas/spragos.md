# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 18:40 UTC:** 20 sunkių tipinių namų specifikacijų – `docs/aruodas/namai/` (KOKYBĖS matuoklio formatas + išsamesni laukai, žr. `FORMATAS-papildymas.md`). Pirmi **10 namų nukopijuoti per sąsają** tikrais spustelėjimais (`node tools/aruodas-kopija.js`, kadrai `docs/aruodas/kadrai/`); namai 11–20 – taip pat (lentelė apačioje).

**Visi 20 namų (pirmas ratas, 18:53 UTC): 2 711 veiksmų, 876 elementai – tikslūs 736 (84 %), netikslūs 75, neįmanomi 34, nebandyti 31; neįmanomų kambarių – 0.** Antras ratas (pataisytos specifikacijos ir paleidiklis: laiptų vietos, langų ruošinių parinkimas, erkeris / balkonas kaip plano daiktas iš katalogo „Architektūra“) – vykdomas; žemiau esantis tekstas – pirmų 10 namų pirmo rato išvados.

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

Sugeneruota 2026-12-23T20:47Z iš 20 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 18 | 6 | 08, 14, 20 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 08 o22 · 08 o23 · 14 o25 · 20 o22 |
| 2 | 12 | 4 | 12, 17 | P | ceil-height: neimanoma – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas | 12 Svetainė: norėta 360 · 12 Virtuvė: norėta 360 · 17 Svetainė: norėta 420 · 17 Virtuvė: norėta 420 |
| 3 | 6 | 2 | 15, 18 | IŠORĖ | gable-glazing: neimanoma – trikampio (frontono formos) lango tipo nėra (12 tipų: stačiakampiai, arkinis, vitrina); patikrinta N.WIN_STYLES | 15 f3 · 18 f3 |
| 4 | 3 | 1 | 01 | IŠORĖ | roof-part: neimanoma – dialoge nėra patalpų: Miegamasis 1, Miegamasis 2, Koridorius, Vonia, Vaikų kambarys; siūlomos tik: Virtuvė 17,7 m² / Prieškambaris 10,8 m² / Patalpa 125,8 m² | 01 part1: norėta gable |
| 5 | 3 | 1 | 18 | P | knee: neimanoma – pastogės jungiklio nėra | 18 L0 |
| 6 | 1.5 | 3 | 04, 15, 18 | P | gallery: nebandyta – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau | 04 f2 · 15 f2 · 18 f4 |
| 7 | 1 | 2 | 02, 11 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 · 11 f3 |
| 8 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 9 | 1 | 2 | 09, 20 | P | thick-walls: nebandyta – sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas); storis priklauso nuo sienų konstrukcijos, kurios keitimo (3 žingsnis) nebandžiau | 09 ext: norėta 20 cm · 20 ext: norėta 50 cm |
| 10 | 1 | 1 | 13 | IŠORĖ | roof-part: netikslu – kūginis stogas, viršūnė aukščiau pagrindinio kraigo | 13 part1: norėta cone 55° , gauta cone 45° −0 |
| 11 | 1 | 1 | 14 | IŠORĖ | roof: netikslu – nuolydžio ribos: Nuolydis, °: slankiklis leidžia tik 30–60, norėta 70 | 14 main: norėta mansard 70° karnizas 40 kraigas x, gauta mansard 60° karnizas 40 kraigas x |
| 12 | 1 | 2 | 14, 20 | P | high-plinth: nebandyta – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau | 14 f3 · 20 f2 |
| 13 | 1 | 2 | 14, 20 | IŠORĖ | outside-stairs: nebandyta – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau | 14 f4 · 20 f3 |
| 14 | 1 | 1 | 15 | P | window: netikslu – trikampė vitrina virš 1 a. vitrinos iki kraigo | 15 o11: norėta gable-glass 500×300/0, gauta single 500×300/0 (nuokrypis 0 cm) |
| 15 | 1 | 1 | 16 | IŠORĖ | bay: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 16 f3: norėta 340×80 @270,0 a.1, gauta 240×80 @270,-20 a.0 (staciakampis) (nuokrypis 999 cm) |
| 16 | 1 | 1 | 18 | P | window: netikslu | 18 o7: norėta gable-glass 240×200/0, gauta single 240×200/0 (nuokrypis 0 cm) |
| 17 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 18 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 19 | 0.5 | 1 | 04 | IŠORĖ | chimney: nebandyta – Išorės skydelyje (pažymėjus stogą) yra „Pridėti kaminą“; per sąsają nebandžiau | 04 f3 |
| 20 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 21 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – tikrinama per cokolinio aukšto šoninius langus (angos) | 08 f5 |
| 22 | 0.5 | 1 | 09 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 |
| 23 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |
| 24 | 0.5 | 1 | 12 | IŠORĖ | glass-wall: nebandyta – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas | 12 f3 |
| 25 | 0.5 | 1 | 12 | IŠORĖ | skylight-strip: nebandyta – stoglangio ruošiniai – iki 134 × 140; ištisinės 8 m juostos tarp ruošinių nėra, tikslių laukų kelio (Išorės skydelis) nebandžiau | 12 f4 |
| 26 | 0.5 | 1 | 13 | IŠORĖ | curved-windows: nebandyta – lenkto lango tipo tarp 12 lango tipų nėra; siaurų tiesių langų kiekvienoje bokštelio atkarpoje nebandžiau | 13 f3 |
| 27 | 0.5 | 1 | 13 | IŠORĖ | tower-windows: nebandyta – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta | 13 f4 |
| 28 | 0.5 | 1 | 14 | IŠORĖ | mansard-slopes: nebandyta – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau | 14 f1 |
| 29 | 0.5 | 1 | 14 | P | basement-garage-ramp: nebandyta – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau | 14 f2 |
| 30 | 0.5 | 1 | 15 | IŠORĖ | roof-to-wall-cladding: nebandyta – fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra | 15 f4 |
| 31 | 0.5 | 1 | 16 | P | roof-access: nebandyta – laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – per sąsają nebandžiau | 16 f5 |
| 32 | 0.5 | 1 | 17 | IŠORĖ | clerestory: nebandyta – viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“ | 17 f1 |

## EKRANAS – paspaudimų skaičius

Visi 20 namai: 2881 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| savas angos dydis (įrankio laukai) | 590 | 20 % |
| angos padėjimas | 417 | 14 % |
| kambario / zonos braižymas | 332 | 12 % |
| stogas | 187 | 6 % |
| įrankio (per)jungimas | 174 | 6 % |
| aukštai | 163 | 6 % |
| Esc | 162 | 6 % |
| kambario tipo keitimas po nubraižymo | 152 | 5 % |
| kita (išorės elementai ir kt.) | 152 | 5 % |
| išorės elementai (priestatai, stogo langai) | 135 | 5 % |
| angos tipo / ruošinio pasirinkimas | 119 | 4 % |
| navigacija | 91 | 3 % |
| laiptai | 87 | 3 % |
| žymėjimas (papildomas spustelėjimas) | 70 | 2 % |
| kambario laukai | 45 | 2 % |
| angos matmenų laukai | 5 | 0 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 172 | 66 | 2.6 |
| 02-L-istriza | 119 | 32 | 3.7 |
| 03-mansarda-stoglangiai | 155 | 47 | 3.3 |
| 04-antra-sviesa | 125 | 43 | 2.9 |
| 05-ketursl-priestatas | 137 | 42 | 3.3 |
| 06-plokscias-konsoles | 154 | 48 | 3.2 |
| 07-sublokuotas | 113 | 36 | 3.1 |
| 08-slaitas-cokolis | 136 | 42 | 3.2 |
| 09-medinis-verandos | 174 | 37 | 4.7 |
| 10-dvibutis | 206 | 72 | 2.9 |
| 11-T-erkeris-balkonas | 161 | 42 | 3.8 |
| 12-U-atriumas | 133 | 40 | 3.3 |
| 13-bokstelis-apvali | 153 | 33 | 4.6 |
| 14-mansardinis-rusio-garazas | 157 | 46 | 3.4 |
| 15-barnhouse-antresole | 118 | 28 | 4.2 |
| 16-miesto-3a | 135 | 40 | 3.4 |
| 17-Z-vienslaiciai | 123 | 36 | 3.4 |
| 18-A-formos | 95 | 23 | 4.1 |
| 19-ziemos-sodas-astuonkampis | 133 | 35 | 3.8 |
| 20-murinis-priestatai | 182 | 55 | 3.3 |
