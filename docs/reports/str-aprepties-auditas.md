# STR aprėpties auditas: vienbučiai gyvenamieji namai (sritis 21)

Data: 2026-12-14. Rengė agentas B. Tikrinta programos normų patikra (`app/js/norms.js`, `N.Norms.RULE_LIST`), inžinerija (`engineering.js`) ir PP paketas (`pdf-pp.js`).

## Kaip skaityti

- **įgyvendinta** – yra taisyklė normų patikroje (kodas skliaustuose – `N.Norms.check` radinio `code`). Ją tikrina `tests/str-auditas.js`: kiekvienas lentelėje nurodytas kodas turi būti `RULE_LIST`.
- **dalinai** – tikrinama tik dalis arba kitame modulyje (inžinerija, PP paketas).
- **nėra** – netikrinama.
- **TODO-patikrinti** – šaltinio negalėjau patvirtinti e-seime per savo įrankius; reikalavimas paimtas iš antrinio šaltinio arba jo galiojimas neaiškus.

## Šaltiniai (patikrinti e-seime)

| Dokumentas | Redakcija, kurią skaičiau | Galiojimas |
|---|---|---|
| STR 2.02.09:2005 „Vienbučiai ir dvibučiai gyvenamieji pastatai“ | suvestinė nuo 2018-02-08 iki 2026-12-31 | netenka galios 2027-01-01 (pakeičia STR 2.02.12:2026) |
| STR 2.02.12:2026 „Pastatai“ (įsakymas D1-129, 2026-07-08) | pradinė redakcija | įsigalioja 2027-01-01 (įsakymo 3.1 p.); pripažįsta netekusiais STR 2.02.01:2004 ir kt. |
| STR 2.09.02:2005 „Šildymas, vėdinimas ir oro kondicionavimas“ | suvestinė nuo 2026-05-29 iki 2027-12-30 | galioja |
| STR 2.01.02:2016 „Pastatų energinio naudingumo projektavimas ir sertifikavimas“ | suvestinė nuo 2026-01-01 | galioja (žr. `energija-patikra.md`) |
| STR 1.04.04:2017 „Statinio projektavimas, projekto ekspertizė“, 8 priedas | kainų pokalbio patikra e-seime 2026-12-13 („Teisės aktų patikra“) | galioja iki 2026-12-31, nauja redakcija nuo 2027-01-01 |
| Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 Nr. 1-338) | antrinis šaltinis (ne e-seimas) | TODO-patikrinti |

Programa jau rodo abu reglamentus: kur reikalavimas sutampa – šaltinyje nurodomi abu (STR 2.02.12:2026 ir STR 2.02.09:2005).

## 1. Vienbučio namo reikalavimai (STR 2.02.09:2005 / STR 2.02.12:2026)

| Reikalavimas | STR ir punktas | Būsena |
|---|---|---|
| Patalpų aukštis (kambarys ≥ 2,5 m, pagalbinės ≥ 2,2 m) | STR 2.02.12 43 p., 1 lentelė; STR 2.02.09 14 p., 4 priedas | įgyvendinta (`height`) |
| Mansarda: aukštis, plotas žemiau 1,6 m | STR 2.02.09 4 priedas; STR 2.02.01:2004 4.24 p. | įgyvendinta (`attic`) |
| Mažiausi kambarių plotai (vienas ≥ 16 m², kiti ≥ 9 m²) | STR 2.02.12 43 p., 1 lentelė | įgyvendinta (`area`) |
| Mažiausi pločiai (svetainė ≥ 3,3 m, kiti ≥ 2,6 m) | STR 2.02.12 43 p., 1 lentelė | įgyvendinta (`width`) |
| Patalpų sudėtis: kambarys, virtuvė, vonia ar dušinė, tualetas | STR 2.02.12 42 p.; STR 2.02.09 12 p. | įgyvendinta (`kitchen`, `bath`) |
| Sandėliukas arba sieninė spinta | STR 2.02.09 12.5 p. (STR 2.02.12 42 p. nebereikalauja) | nėra – nuo 2027-01-01 nebetaikoma |
| Natūralus apšvietimas (langų ir grindų santykis) | STR 2.02.09 18 p., 5 priedas; nuo 2027 – STR 2.02.12 49 p. | įgyvendinta (`light`); STR 2.02.12 skaičiavimas pagal ISO/CIE 10916 – dalinai (santykis) |
| Insoliacija ≥ 2 val. lygiadieniais (4+ kambariai – 2 kambariuose) | STR 2.02.12 36.3 p.; STR 2.02.09 17, 19 p. | įgyvendinta (`sun`) |
| Atidaromas langas su palange < 0,9 m, lauke > 1,5 m žemiau – aptvaras ≥ 0,9 m | STR 2.02.12 35.1 p.; STR 2.02.09 47.2 p. | įgyvendinta (`winguard`) – **nauja** |
| Aukštesnės nei 1,5 m zonos (terasos ant stogo) aptvertos | STR 2.02.12 35.2 p.; STR 2.02.09 47.3 p. | dalinai – tikrinamas tik patekimas į terasą (`roofaccess`, `teraccess`); parapetas / aptvaras rodomas 3D, bet aukštis netikrinamas |
| Laiptų pakopa ≤ 0,20 m, gylis ≥ 0,25 m | STR 2.02.09 47.4 p. | įgyvendinta (`steep`, `stairrule`, `stairspiral`, `stairw`) |
| Laiptai ir pandusai ≥ 0,9 m aukščio – su turėklu ≥ 0,9 m, atviri šonai aptverti | STR 2.02.12 35.3, 71.1 p.; STR 2.02.09 47.6 p. | įgyvendinta (`stairrail`) – turėklų duomenys iš `N.stairGeom(item).rail` (agentas D) |
| Išorės laiptai ≥ 0,9 m – su aptvarais (1,2 m) | STR 2.02.12 71.2, 73 p.; STR 2.02.09 47.5 p. (pakopa ≤ 0,15, gylis ≥ 0,30) | dalinai (`access` – įėjimo pakopos ir pandusas) |
| Slenkstis ≤ 0,025 m | STR 2.02.09 47.7 p. | dalinai – `access` rodo įėjimo aukštį virš žemės ir pandusą (patarimas); durų slenksčio aukštis nemodeliuojamas |
| Bekliūtis durų plotis ≥ 0,85 m | STR 2.02.12 35.6 p.; STR 2.02.09 47.12 p. | įgyvendinta (`doorw`) |
| Bekliūtis durų aukštis ≥ 2 m | STR 2.02.12 35.6 p.; STR 2.02.09 47.12 p. | įgyvendinta (`doorh`) – **nauja** |
| Garažo vartų plotis ≥ 2,3 m | STR 2.02.12 59 p. | įgyvendinta (`garagegate`) – **nauja** |
| Garažas gyvenamajame pastate, vėdinimas | STR 2.02.12 56–57 p. | įgyvendinta (`garage`); EI 30 – TODO-patikrinti (gaisrinės saugos taisyklės) |
| Berėmės stiklinės durys ir langai – nedūžtantis stiklas | STR 2.02.12 35.4 p.; STR 2.02.09 47.9 p. | nėra – modelis neskiria stiklo rūšies |
| Įėjimas, patekimas į visas patalpas, laiptai tarp aukštų | STR 2.02.12 34 p. | įgyvendinta (`entrance`, `door`, `reach`, `stairs`) |
| Sklypo užstatymo tankis ir intensyvumas (kai nenustatyta TPD) | STR 2.02.12 23 p., 1 priedas | įgyvendinta (`cover`, `reg-intens`) |
| Atstumas iki sklypo ribos (3 m; > 8,5 m – +0,5 m/m) | STR 2.02.12 10 p. | įgyvendinta (`site`, `boundary`, `reg-dist`) |
| Želdynai | STR 2.02.12 24 p.; STR 2.02.09 9.4 p. | įgyvendinta (`reg-green`) |
| Privažiavimas ≥ 3,5 m, nuolydis ≤ 12 % | STR 2.02.09 9.6 p. (STR 2.02.12 – ne) | nėra – nuo 2027-01-01 nebetaikoma |
| Sklypo reljefo nuolydis ≤ 12 % | STR 2.02.09 9.5 p.; STR 2.02.12 108 p. (kiti dydžiai) | nėra – reljefą valdo `terrain.js` (ne šio agento failas) |
| Dujų sistemos patalpos | STR 2.02.12 38 p. | įgyvendinta (`boiler`) |

## 2. Gaisrinė sauga

STR 2.01.01(2) „Esminiai statinio reikalavimai. Gaisrinė sauga“ e-seime netikrinau. Vienbučiams programa remiasi PAGD Gaisrinės saugos pagrindiniais reikalavimais, kurių tekstą skaičiau ne iš e-seimo. Todėl visi punktai šioje lentelėje – TODO-patikrinti.

| Reikalavimas | Šaltinis | Būsena |
|---|---|---|
| Priešgaisriniai atstumai tarp pastatų (6–15 m pagal atsparumo ugniai laipsnį) | PAGD 1-338 92 p., 6 lentelė (TODO-patikrinti) | įgyvendinta (`fire`) |
| Garažo atskyrimas (REI 30 siena, EI 30 durys) | Gyvenamųjų pastatų gaisrinės saugos taisyklės (TODO-patikrinti) | įgyvendinta (`garage`) |
| Katilinė, dūmtraukis | PAGD 1-338 38.3 p. (TODO-patikrinti) | įgyvendinta (`boiler`, `chimney`) |
| Evakuaciniai langai miegamuosiuose | gaisrinės saugos taisyklės (TODO-patikrinti) | įgyvendinta (`escape`) |
| Dūmų detektoriai | Bendrosios gaisrinės saugos taisyklės (TODO-patikrinti) | įgyvendinta (`smoke`) |
| Konstrukcijų atsparumas ugniai (REI) pagal pastato atsparumo ugniai laipsnį | STR 2.01.01(2) (TODO-patikrinti) | nėra – konstrukcijų REI nemodeliuojamas |

## 3. Vėdinimas (STR 2.09.02:2005)

| Reikalavimas | STR ir punktas | Būsena |
|---|---|---|
| Gyvenamojo pastato oro kiekiai: šalinama virtuvėje 15 / 10 / 7 l/s, vonioje ir tualete 12 / 8 / 6 l/s, tiekiama 0,38 / 0,28 / 0,22 l/(s·m²) (A / B / C kategorija) | 22.4 p., 11 priedas | dalinai: `engineering.js` (`Eng.VENT_NORM`) naudoja virtuvė 10, vonia 10–15, tualetas 10 l/s ir 0,35 l/(s·m²) (STR 2.02.01:2004 19 lentelė) – griežčiau nei B kategorija, vonia ir tiekimas – artima A |
| Patalpos be lango ir be mechaninio vėdinimo | STR 2.02.12 27 p. → STR 2.09.02 | įgyvendinta (`vent`) |
| Mechaninio vėdinimo oro ėmimo ir šalinimo angos ≥ 1,5 m viena nuo kitos | 36.3.2 p. | nėra – angų vietas parenka `engineering.js` (siūloma agentui, kuris jį prižiūri) |
| Energijos skaičiavimo vėdinimo srautas 0,7 m³/(h·m²) | STR 2.01.02 2 priedo 2.4 lentelė | įgyvendinta (energija) |

## 4. Energinis naudingumas (STR 2.01.02:2016)

Įgyvendinta (`energy`): C1 < 0,30, C2 ≤ 0,70, n50 ≤ 0,6, rekuperatorius ≥ 0,80, ventiliatoriai ≤ 0,45 Wh/m³, Henv ≤ Henv(A++), Kers > 1, mėnesinis balansas. Išsamiai – `docs/reports/energija-patikra.md`.

## 5. Brėžiniai (STR 1.04.04:2017 8 priedas)

| Reikalavimas | Būsena |
|---|---|
| Bendroji dalis: TEP, aiškinamasis raštas, dokumentų sąrašas | dalinai – PP paketas (`pdf-pp.js`, agentas A, testas `tests/pp-paketas.js`); aiškinamasis raštas – šablonas su „patikrinti“ vietomis |
| Sklypo planas M 1:500–1:1000, vertikalusis planas, sutvarkymo (želdinimo) planas | įgyvendinta PP pakete |
| Aukštų planai, pjūviai, fasadai (aukščiai, žemės kontūras, ±0,000), stogo planas | įgyvendinta PP pakete |
| Situacijos planas, SŽNS planas, gaisrinių privažiavimas | dalinai / nėra (kainų pokalbio sąrašas „Kas keičiasi programai“) |

## 6. Prieinamumas (STR 2.03.01:2019)

STR 2.02.12 22 p.: pritaikymas asmenims su negalia numatomas, „jei tai privaloma pagal STR 2.03.01:2019“. Ar STR 2.03.01:2019 taikomas privačiam vienbučiui – TODO-patikrinti (STR 2.03.01 teksto e-seime neskaičiau). Programa rodo patarimą (`access`: slenkstis, pandusas 1:12) ir durų plotį (`doorw`).

## Šiame rate įgyvendinta

1. `winguard` – žema atidaromo lango palangė be aptvaro (STR 2.02.12 35.1 p.).
   - Pataisymas: palangę pakelti iki 90 cm (`sill`) arba pažymėti aptvarą (`guard`).
   - Šablonų viršutinių aukštų langai dabar turi 90 cm palangę; langai iki grindų pažymėti aptvaru (prancūzišku balkonu).
2. `doorh` – lauko durų aukštis ≥ 2 m (STR 2.02.12 35.6 p.).
3. `garagegate` – garažo vartai ≥ 2,3 m (STR 2.02.12 59 p.).
4. `stairrail` – laiptai be turėklo arba neaptverta atvira pusė, turėklas < 90 cm (STR 2.02.12 35.3, 71.1 p.; STR 2.02.09 47.6 p.); pataisymas – turėklas 90 cm atvirose pusėse.
   - Ribų skaitymas: agento D `need` = daugiau kaip 3 pakopos. STR 2.02.12 35.3 p. turėklo reikalauja laiptams, kurių aukštis ≥ 0,9 m; STR 2.02.09 47.6 p. (galioja iki 2026-12-31) – visiems laiptams. Tarp aukštų laiptai visada > 0,9 m, todėl rezultatas tas pats; skiriasi tik trumpi 4 pakopų (~0,6–0,8 m) laiptai – D riba čia griežtesnė už 35.3 p. Turėklo aukštis 90 cm atitinka 71.1 p.

Testas: `tests/str-auditas.js`. Šablonuose šių radinių nėra; kiekviena taisyklė suveikia sugadintame projekte; pataisymas ją pašalina; lentelės kodai sutampa su `RULE_LIST`.

## Liko (nebrangu, bet reikia kito modulio ar šaltinio)

- Vėdinimo angų atstumas ≥ 1,5 m (STR 2.09.02 36.3.2 p.) – `engineering.js`.
- Gaisrinės saugos šaltiniai – patikrinti e-seime (TODO-patikrinti).
- STR 2.03.01:2019 taikymas vienbučiams – TODO-patikrinti.
