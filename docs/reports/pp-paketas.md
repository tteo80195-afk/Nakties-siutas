# „Projektiniai pasiūlymai“ (PP) statybos leidimui – paketo patikra

Sugeneruota: 2026-12-14 11:02 · `node tests/pp-paketas.js` · 5 šablonai, programinis WebGL (2 kadrai vizualizacijai).

**Rezultatas: 5/5 šablonų be klaidų, konsolės klaidų 2.**

PP paketas – atskiras PDF (meniu → „Statybos leidimo paketas (PP)“ arba „Atsisiųsti PDF“ → „Statybos leidimo paketas (PP)“). Visi lapai A3 gulsti; kiekviename – tas pats spaudas kaip brėžiniuose su stadija **PP**, laida 0, lapo žymeniu (PP-BD, PP-AR, PP-SP, PP-A) ir **tuščiu projekto vadovo langeliu** – programa už architektą nepasirašo. Tituliniame lape PV ir architekto laukai tušti, o didelis įspėjimas sako: „Tai projektinių pasiūlymų juodraštis. Jį turi peržiūrėti ir pasirašyti atestuotas projekto vadovas.“

## Rezultatai

| Šablonas | Reglamentas (bandymui) | Psl. | Sudėtis | TEP = N.Norms | TEP PDF tekste | Reglamento radiniai rašte | Spaudas visuose lapuose | 8 priedo sąrašas | „patikrinti“ | Laikas |
|---|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | cover 10, hRidge 5 | 21 (laukta 21) | OK | 0 skirtumų | visi 18 | 2/2 | 21/21 | 16 punktų OK | 28 | 51 s |
| su-garazu-120 | dist 12, green 85, line 20 | 21 (laukta 21) | OK | 0 skirtumų | visi 18 | 5/5 | 21/21 | 17 punktų OK | 28 | 35 s |
| kubas-160 | floors 1, intens 0.1, pitchMin 30 | 22 (laukta 22) | OK | 0 skirtumų | visi 18 | 3/3 | 22/22 | 16 punktų OK | 28 | 69 s |
| mansarda-130 | — | 22 (laukta 22) | OK | 0 skirtumų | visi 18 | 1/1 | 22/22 | 16 punktų OK | 24 | 41 s |
| su-rusiu | hEave 2.5 | 22 (laukta 22) | OK | 0 skirtumų | visi 18 | 1/1 | 22/22 | 16 punktų OK | 29 | 34 s |

## Lapų sudėtis (mansarda-130)

- PP-BD-01 Titulinis lapas
- PP-BD-02 Dokumentų sudėties žiniaraštis
- PP-BD-03 Bendrieji statinio rodikliai
- PP-AR-01 Aiškinamasis raštas
- PP-AR-02 Aiškinamasis raštas (tęsinys)
- PP-SP-01 Situacijos planas (1:2000)
- PP-SP-02 Sklypo planas (1:500)
- PP-SP-03 Vertikalusis planas (1:200)
- PP-SP-04 Sklypo sutvarkymo planas (1:200)
- PP-A-01 1 aukštas – planas (1:100)
- PP-A-02 2 aukštas – planas (1:100)
- PP-A-03 Stogo planas (1:100)
- PP-A-04 Pietų fasadas (1:100)
- PP-A-05 Rytų fasadas (1:100)
- PP-A-06 Šiaurės fasadas (1:100)
- PP-A-07 Vakarų fasadas (1:100)
- PP-A-08 Pjūvis A–A (1:100)
- PP-A-09 Pjūvis B–B (1:100)
- PP-A-10 Pjūvio perspektyva A–A (žiūrima į šiaurę)
- PP-A-11 Vizualizacija – Vaizdas iš gatvės pusės
- PP-A-12 Vizualizacija – Vaizdas iš kiemo pusės
- PP-A-13 Vizualizacija – Vaizdas iš viršaus – sklypas

## Bendrieji statinio rodikliai (mansarda-130): PDF vs N.Norms

| Rodiklis | PDF | N.Norms (perskaičiuota) | Šaltinis |
|---|---|---|---|
| Sklypo plotas | 954,8 | 954.75 | siteReg.plot |
| Užstatymo plotas | 130 | 130 | siteReg.foot |
| Užstatymo tankis | 13,6 | 13.6161 | siteReg.cover*100 |
| Užstatymo intensyvumas | 0,21 | 0.2122 | siteReg.intens |
| Priklausomųjų želdynų plotas | 776,1 | 776.1 | siteReg.green |
| Bendrasis plotas | 202,6 | 202.6402 | areas.bend |
| Naudingasis plotas | 202,6 | 202.6402 | areas.naud |
| Gyvenamasis plotas | 111,3 | 111.3131 | areas.gyv |
| Negyvenamųjų patalpų plotas | 0 | 0 | areas.neg |
| Šildomas plotas | 211,7 | 211.7256 | energy.Ah |
| Šildomas vidaus tūris | 562 | 561.929 | energy.V |
| Pastato tūris (išorinis, apytiksliai) | 1 130 | — (PP įvertis) | calc |
| Antžeminių aukštų skaičius | 2 | 2 | siteReg.floors |
| Požeminių aukštų skaičius | 0 | — (PP įvertis) | calc |
| Pastato aukštis (iki kraigo nuo žemiausios žemės) | 10,03 | 10.0317 | siteReg.ridge |
| Aukštis iki karnizo | 4,45 | 4.4508 | siteReg.eave |
| Butų skaičius | 1 | — (PP įvertis) | calc |
| Energinio naudingumo klasė (projektinė) | A++ | A++ | energy.cls |

Eilutės „calc“ (išorinis tūris, požeminiai aukštai, butų skaičius) – PP modulio įverčiai, N.Norms jų neskaičiuoja; tūris pažymėtas „apytiksliai … (patikrinti)“.

## Reglamento radiniai aiškinamajame rašte

**seimos-100**: 
- klaida: Viršytas užstatymo tankis – Užstatymo tankis 14,8 % (154 m² iš 1 038,5 m² sklypo), o sklypo reglamentas leidžia ne daugiau kaip 10 %.
- klaida: Viršytas leistinas aukštis – Namo aukštis iki kraigo ~6,64 m (nuo žemiausios žemės prie namo), o reglamentas leidžia ne daugiau kaip 5 m.

**su-garazu-120**: 
- klaida: Arti šiaurės sklypo ribos – Iki šiaurės ribos 8,8 m, o reglamentas reikalauja ne mažiau kaip 12 m.
- klaida: Arti rytų sklypo ribos – Iki rytų ribos 7,6 m, o reglamentas reikalauja ne mažiau kaip 12 m.
- klaida: Arti vakarų sklypo ribos – Iki vakarų ribos 7,8 m, o reglamentas reikalauja ne mažiau kaip 12 m.
- klaida: Namas peržengia statybos liniją – Iki gatvės ribos 14,7 m, o statybos linija nustatyta 20 m atstumu (gatvės pusė nustatyta pagal įvažiavimą – patikrinkite).
- klaida: Per mažai želdynų – Želdynų plotas 79,7 % sklypo (907,7 m²: sklypas 1 139 − užstatymas 173,2 − kietosios dangos 58,1 m²), o reglamentas reikalauja ne mažiau kaip 85 %.

**kubas-160**: 
- klaida: Viršytas užstatymo intensyvumas – Užstatymo intensyvumas 0,11 (antžeminių aukštų bendrasis plotas 192 m² / sklypas 1 714,5 m²), o sklypo reglamentas leidžia ne daugiau kaip 0,1.
- klaida: Per daug aukštų – Name 2 antžeminiai aukštai (su mansarda), o reglamentas leidžia ne daugiau kaip 1.
- klaida: Plokščias stogas neleidžiamas – Reglamentas leidžia stogo nuolydį nuo 30°, o name plokščias stogas.

**mansarda-130**: 
- patarimas: Aukštas namas – Namo aukštis ~9,3 m. Daugelis detaliųjų planų individualiems namams leidžia iki 8,5 m – pasitikrinkite savo sklypo reglamentą.

**su-rusiu**: 
- klaida: Viršytas karnizo aukštis – Karnizo aukštis ~3,72 m, o reglamentas leidžia ne daugiau kaip 2,5 m.

## 8 priedo kontrolinis sąrašas (mansarda-130; toks pat lapuose PP-BD-02)

Būsena: **yra** – sugeneruota iš modelio; **dalinai** – sugeneruota, bet reikia architekto duomenų; **trūksta** – pridedama atskirai. Punktų redakcija – patikrinti.

| Punktas | Sudėtis | Būsena | Lapai | Pastaba |
|---|---|---|---|---|
| 2.1.1 | Dokumentų sudėties žiniaraštis | yra | PP-BD-02 |  |
| 2.1.2 | Bendrieji statinio rodikliai (TEP) | yra | PP-BD-03 | 5 priedo lentelės forma – patikrinti |
| 2.1.3 | Bendrasis aiškinamasis raštas (2.1.3.1–2.1.3.14) | **dalinai** | PP-AR-01, PP-AR-02 | kategorijos pagrindimas, TPD Nr. (2.1.3.14) – pildo PV |
| 2.1.4–6 | Viešinimas, pritarimai, prisijungimo sąlygos | **trūksta** | — | IS „Infostatyba“ duomenys – PV |
| 2.2.1 | Situacijos planas M 1:1000–1:20 000 | **dalinai** | PP-SP-01 | schema M 1:2000 be topografinio pagrindo, be LKS-94 |
| 2.2.2 | Sklypo planas M 1:500–1:1000: ribos, šiaurė, atstumai, P, tvoros | **dalinai** | PP-SP-02 | topografinis pagrindas ir koordinatės – geodezininkas |
| 2.2.3 | Vertikalusis planas M 1:200–1:1000 | yra | PP-SP-03 |  |
| 2.2.4 | Sklypo sutvarkymo (želdinimo) planas M 1:200–1:500 | yra | PP-SP-04 | rūšys ir dangų konstrukcijos – TDP |
| 2.2.5 | Specialiųjų žemės naudojimo sąlygų planas | **trūksta** | — | pagal NTR / TPDRIS – PV |
| 2.2.6 | Gaisrų gesinimo automobilių privažiavimas, hidrantai | **dalinai** | PP-AR-01, PP-AR-02, PP-SP-02 | atstumas 14,7 m ≤ 25 m; hidrantai – tinklų planas |
| 2.2.7 | Lietaus vandens tvarkymo principai | **dalinai** | PP-AR-01, PP-AR-02, PP-SP-03 | principas tekste ir nuolydžiai vert. plane |
| 2.3.1.1 | Aukštų planai M 1:100–1:200: ašys, eksplikacija, pjūvių žymos | yra | PP-A-01, PP-A-02 |  |
| 2.3.1.11 | Architektūriniai pjūviai | yra | PP-A-08, PP-A-09, PP-A-10 |  |
| 2.3.1.12 | Fasadai: apdaila, spalvos, aukščiai, esama / nauja žemė, vid. altitudė, ±0,000 | yra | PP-A-04, PP-A-05, PP-A-06, PP-A-07 |  |
| 2.3.1.13 | Stogo planas su nuolydžiais | yra | PP-A-03 |  |
| 2.3.1.14 | Vizualizacijos | yra | PP-A-11, PP-A-12, PP-A-13 |  |

## PP spragų uždarymas: ašys, vertikalusis ir sutvarkymo planai, žemė fasaduose

| Šablonas | Sklypas (bandymui) | Ašys planuose (x×y) | Vertikalusis planas | Vid. žemė fasaduose, cm nuo ±0,000 | Patikra |
|---|---|---|---|---|---|
| seimos-100 | lygus | 6×4 | 25 žymių, 0 horiz. atkarpų | -45 / -45 / -45 / -45 | OK |
| su-garazu-120 | consent true | 8×5 | 28 žymių, 0 horiz. atkarpų | -45 / -45 / -45 / -45 | OK |
| kubas-160 | far 3000, lks true | 5×4, 6×4 | 36 žymių, 0 horiz. atkarpų | -45 / -45 / -45 / -45 | OK |
| mansarda-130 | slope slope10, z0 112.4 | 5×4, 4×4 | 25 žymių, 424 horiz. atkarpų | -54.8 / -54.8 / -54.8 / -54.8 | OK |
| su-rusiu | slope street | 6×4, 7×4 | 25 žymių, 420 horiz. atkarpų | -47.2 / -47.2 / -47.2 / -47.2 | OK |

Ašys – išorinių ir ilgesnių nei 3 m vidaus sienų ašys (burbulai 1, 2… / A, B… abiejose pusėse, tarpašiai – grandine). Vertikaliajame plane – projektinės (juoda) ir esamos (pilka) žemės žymės, esamo reljefo horizontalės, nuolydžiai nuo pastato, atraminės sienutės, ±0,000 = absoliutinis aukštis (kai įvestas `p.site.z0`). Fasaduose – projektinis (ištisinė) ir esamas (punktyras) žemės paviršius prie fasado, vidutinė statinio zonos žemės žymė su LAS-07 altitudė.

## 8 priedo 2.1.3 numeracija, situacijos planas, gaisrinių privažiavimas

Aiškinamojo rašto skyriai sunumeruoti pagal STR 1.04.04:2017 8 priedo 2.1.3.1–2.1.3.14 punktus, sutikrintus su oficialiu tekstu e-seimas (aplinkos ministro 2024-07-10 įsak. Nr. D1-231 redakcija, galioja nuo 2024-11-01): 2.1.3.1 vieta, rūšis, paskirtis, kategorija; 2.1.3.2 sklypo aprašymas; 2.1.3.5 energinis aprūpinimas, vanduo, AEI; 2.1.3.6 susisiekimas; 2.1.3.7 architektūra (7.2–7.6); 2.1.3.8 gaisrinė, aplinkos, paveldo apsauga; 2.1.3.9 universalus dizainas; 2.1.3.12 visuomenės sveikata; 2.1.3.13–14 atitiktis TPD ir TPD registracija. Netaikomi vienbučiui naujam namui: 2.1.3.3, 2.1.3.4, 2.1.3.10, 2.1.3.11 – įvardyti rašte. Žymės „patikrinti“ prie numeracijos pašalintos; paliktos – kategorijos pagrindimui, 5 priedo lentelės formai, TPD duomenims ir kitiems PV duomenims.

LKS-94 importas per sąsają (Sklypas → Ribų taškai LKS-94, 4 taškai) → p.site.lks → situacijos plano koordinatės: OK.

Situacijos planas (8 priedo 2.2.1, M 1:1000–1:20 000) – lapas PP-SP-01, schema M 1:2000 be topografinio pagrindo: sklypo riba su taškų numeriais, projektuojamas pastatas, gatvė, gretimų sklypų ribų tęsiniai ir kaimyniniai pastatai (sąlyginai, kai įjungti), šiaurės rodyklė, mastelio liniuotė, užrašas „Be topografinio pagrindo – papildyti iš REGIA / Geoportal“, LKS-94 ribų taškų koordinatės (kai importuotos: Sklypas → Ribų taškai LKS-94 arba geodezijos DXF; saugoma `p.site.lks`). Kontrolinio sąrašo būsena – „dalinai“.

Gaisrų gesinimo automobilių privažiavimas (8 priedo 2.2.6): atstumas nuo gatvės sklypo ribos iki pastato ir iki įėjimo (artimiausios gatvei lauko durys). Riba – Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 įsak. Nr. 1-338) 148.2 p.: pastatams, kurių aukščiausio aukšto grindų altitudė ≤ 15 m, kelias gali būti ne toliau kaip 25 m nuo pastato; viršijus – reikia privažiavimo sklype ≥ 3,5 m pločio, ≥ 4,5 m aukščio (148.6 p.) ir aklakelio gale ≥ 12×12 m aikštelės (148.7 p.). Tekstas patikrintas 2011–2014 m. suvestinėje redakcijoje; galiojanti redakcija – TODO-patikrinti (rašte pažymėta).

| Šablonas | Iki pastato, m | Iki įėjimo, m | Vertinimas | Situacijos planas | LKS-94 taškų |
|---|---|---|---|---|---|
| seimos-100 | 14.7 | 14.9 | atitinka (≤ 25 m) | OK (1:2000, užrašas, šiaurė, gatvė) | — |
| su-garazu-120 | 14.7 | 14.9 | atitinka (≤ 25 m) | OK (1:2000, užrašas, šiaurė, gatvė) | — |
| kubas-160 | 44.3 | 44.5 | **> 25 m – NEATITINKA** | OK (1:2000, užrašas, šiaurė, gatvė) | 4 |
| mansarda-130 | 14.7 | 14.9 | atitinka (≤ 25 m) | OK (1:2000, užrašas, šiaurė, gatvė) | — |
| su-rusiu | 14.7 | 14.9 | atitinka (≤ 25 m) | OK (1:2000, užrašas, šiaurė, gatvė) | — |

## Sudėtis pagal STR 1.04.04:2017 8 priedą (patikrinti)

- 2.1 Bendroji dalis: titulinis lapas (PP-BD-01), dokumentų sudėties žiniaraštis (PP-BD-02), bendrieji statinio rodikliai pagal 5 priedą (PP-BD-03), aiškinamasis raštas (PP-AR-xx; skyriai: bendrieji duomenys, sklypas ir reglamentas, architektūra, konstrukcijos, inžinerija, energinis naudingumas, gaisrinė sauga, prieinamumas, visuomenės sveikata, sklypo sutvarkymas, ką dar turi atlikti architektas). Punktų 2.1.3.1–14 numeracija – **patikrinti**.
- 2.2 Sklypas: sklypo planas M 1:500 (didesniam – 1:1000) su ribomis ir taškų numeriais, šiaurės rodykle, atstumais nuo labiausiai išsikišusių sienų iki kiekvienos ribos, statybos linija, dangomis, želdiniais, automobilių vietomis (P), žemės paviršiaus žymėmis ir ±0,000, gatvės puse, užstatymo rodiklių lentele. Vertikalusis planas (PP-SP-02, M 1:200–1:1000) ir sklypo sutvarkymo planas (PP-SP-03, M 1:200–1:500) – atskiri lapai. Situacijos schema (M 1:1000–1:20 000) **negeneruojama** – žiniaraštyje „trūksta“.
- 2.3 Architektūra: aukštų planai M 1:100 (netelpa – 1:200) su ašimis, matmenimis, pjūvių žymomis ir vektorine patalpų eksplikacija (Nr., pavadinimas, paskirtis, plotas); stogo planas; 4 spalvoti fasadai su apdailos medžiagomis ir spalvomis (spalvų pavyzdžiai, kodai), ±0,000, esamu (punktyras) ir projektiniu žemės paviršiumi bei vidutine statinio zonos žemės altitude; pjūviai; pjūvio perspektyva; 3 vizualizacijos (gatvės pusė, kiemas, iš viršaus).
- Absoliutūs aukščiai LAS-07: modelis jų neturi, kol nėra įvesto ±0,000 aukščio (`p.site.z0`); tada rašoma „±0,000 = … m LAS-07“, kitaip – santykinės žymės ir „pagal topografinę nuotrauką (patikrinti)“.

## Ką dar turi atlikti architektas (to programa nedaro)

1. **Parašas ir atsakomybė:** peržiūrėti visus sprendinius, pataisyti, pasirašyti kaip projekto vadovas (kvalifikacinis atestatas, civilinės atsakomybės draudimas) ir įkelti į IS „Infostatyba“. Spaude ir tituliniame lape PV / architekto laukai palikti tušti.
2. **Topografinė nuotrauka** (geodezininkas, LKS-94 / LAS-07): sklypo ribų koordinatės, esamas reljefas, ±0,000 absoliutinis aukštis, esami tinklai ir medžiai. Be jos sklypo plano atstumai ir žemės žymės – iš modelio, ne iš matavimų.
3. **Situacijos schema** (REGIA / Geoportal) ir **sklypo dokumentai**: NTR išrašas, kadastro duomenys, detalusis planas ar PP rengimo užduotis, specialiosios žemės naudojimo sąlygos, paveldo apribojimai.
4. **Reglamento patikra:** programos reglamento ribos – tai, ką įvedė naudotojas; architektas sutikrina su galiojančiu detaliuoju planu.
5. **Sutikimai:** gretimo sklypo savininko (jei atstumas mažesnis už normatyvinį), bendraturčių (jei sklypas bendrosios nuosavybės).
6. **Prisijungimo sąlygos:** ESO, vandens tiekėjas arba gręžinys ir vietiniai valymo įrenginiai.
7. **Tyrimai ir TDP:** geologiniai tyrimai, konstrukcijų skaičiavimai, gaisrinės saugos, energinio naudingumo ir inžinerinių sistemų dalys – techninio darbo projekto etape; **ekspertizė** – kai privaloma pagal statinio kategoriją.
8. **Visi punktai „patikrinti“** (STR 1.04.04:2017 8 priedo redakcija ir punktų numeracija, statinio kategorija, automobilių vietų norma, hidrantai, lietaus vanduo ir kt.) – sutikrinti pateikimo dieną.

## Ekrano nuotraukos

- `pp-paketas-visi-lapai.png` – visi mansarda-130 lapai; `pp-paketas-situacijos-planas.png` – situacijos planas;
- `pp-paketas-titulinis.png`, `pp-paketas-rodikliai.png`, `pp-paketas-aiskinamasis.png`, `pp-paketas-sklypo-planas.png`, `pp-paketas-planas.png`, `pp-paketas-fasadas.png`, `pp-paketas-pjuvio-perspektyva.png`.

## Šaltiniai

- STR 1.04.04:2017 „Statinio projektavimas, projekto ekspertizė“ su 2024 m. pakeitimu (įsakymas D1-231, 2024-07-10): https://e-seimas.lrs.lt/rs/legalact/TAD/25ec49c2a58311e68987e8320e9a5185/ ir https://e-seimas.lrs.lt/rs/legalact/TAD/5ab4fb403ef311efb121d2fe3a0eff27/
- 8 priedo tekstas (2.1.3.1–2.1.3.14, 2.2.1–2.2.8, 2.3.1.1–2.3.1.14, 3–4 p.) – sutikrintas su D1-231 įsakymo tekstu e-seimas (aukščiau antra nuoroda), 2026-12-14; 5 priedas – bendrųjų rodiklių lentelė (forma – patikrinti).
- Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 įsak. Nr. 1-338), 148.2, 148.6, 148.7 p. – suvestinė redakcija 2011-06-22–2014-01-31: https://e-seimas.lrs.lt/rs/actualedition/TAIS.388658/VVoPUfJcQY/ (galiojanti redakcija – TODO-patikrinti; 2020 m. pakeitimas Nr. 1-127 keitė 148.10 p.).
- Statybos įstatymo 27 str. 5 d. (SLD dokumentai) – per kainų dokumentą.

## Konsolės klaidos

- ERR Failed to load resource: the server responded with a status of 404 (Not Found)
- ERR Failed to load resource: the server responded with a status of 404 (Not Found)
