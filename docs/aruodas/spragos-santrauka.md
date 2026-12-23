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
