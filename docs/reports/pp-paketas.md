# „Projektiniai pasiūlymai“ (PP) statybos leidimui – paketo patikra

Sugeneruota: 2026-12-14 02:05 · `node tests/pp-paketas.js` · 5 šablonai, programinis WebGL (2 kadrai vizualizacijai).

**Rezultatas: 0/5 šablonų be klaidų, konsolės klaidų 0.**

PP paketas – atskiras PDF (meniu → „Statybos leidimo paketas (PP)“ arba „Atsisiųsti PDF“ → „Statybos leidimo paketas (PP)“). Visi lapai A3 gulsti; kiekviename – tas pats spaudas kaip brėžiniuose su stadija **PP**, laida 0, lapo žymeniu (PP-BD, PP-AR, PP-SP, PP-A) ir **tuščiu projekto vadovo langeliu** – programa už architektą nepasirašo. Tituliniame lape PV ir architekto laukai tušti, o didelis įspėjimas sako: „Tai projektinių pasiūlymų juodraštis. Jį turi peržiūrėti ir pasirašyti atestuotas projekto vadovas.“

## Rezultatai

| Šablonas | Reglamentas (bandymui) | Psl. | Sudėtis | TEP = N.Norms | TEP PDF tekste | Reglamento radiniai rašte | Spaudas visuose lapuose | 8 priedo sąrašas | „patikrinti“ | Laikas |
|---|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | cover 10, hRidge 5 | 19 (laukta 17) | **NE** | 0 skirtumų | visi 18 | 2/2 | 19/19 | 14 punktų OK | 25 | 40 s |
| su-garazu-120 | dist 12, green 85, line 20 | 20 (laukta 18) | **NE** | 0 skirtumų | visi 18 | 5/5 | 20/20 | 14 punktų OK | 26 | 26 s |
| kubas-160 | floors 1, intens 0.1, pitchMin 30 | 21 (laukta 19) | **NE** | 0 skirtumų | visi 18 | 3/3 | 21/21 | 14 punktų OK | 26 | 24 s |
| mansarda-130 | — | 21 (laukta 19) | **NE** | 0 skirtumų | visi 18 | 1/1 | 21/21 | 14 punktų OK | 26 | 21 s |
| su-rusiu | hEave 2.5 | 20 (laukta 18) | **NE** | 0 skirtumų | visi 18 | 1/1 | 20/20 | 14 punktų OK | 25 | 20 s |

## Lapų sudėtis (seimos-100)

- PP-BD-01 Titulinis lapas
- PP-BD-02 Dokumentų sudėties žiniaraštis
- PP-BD-03 Bendrieji statinio rodikliai
- PP-AR-01 Aiškinamasis raštas
- PP-SP-01 Sklypo planas (1:500)
- PP-SP-02 Vertikalusis planas (1:200)
- PP-SP-03 Sklypo sutvarkymo planas (1:200)
- PP-A-01 1 aukštas – planas (1:100)
- PP-A-02 Stogo planas (1:100)
- PP-A-03 Pietų fasadas (1:100)
- PP-A-04 Rytų fasadas (1:100)
- PP-A-05 Šiaurės fasadas (1:100)
- PP-A-06 Vakarų fasadas (1:100)
- PP-A-07 Pjūvis A–A (1:100)
- PP-A-08 Pjūvis B–B (1:100)
- PP-A-09 Pjūvio perspektyva A–A (žiūrima į šiaurę)
- PP-A-10 Vizualizacija – Vaizdas iš gatvės pusės
- PP-A-11 Vizualizacija – Vaizdas iš kiemo pusės
- PP-A-12 Vizualizacija – Vaizdas iš viršaus – sklypas

## Bendrieji statinio rodikliai (seimos-100): PDF vs N.Norms

| Rodiklis | PDF | N.Norms (perskaičiuota) | Šaltinis |
|---|---|---|---|
| Sklypo plotas | 1 038,5 | 1038.5 | siteReg.plot |
| Užstatymo plotas | 154 | 154 | siteReg.foot |
| Užstatymo tankis | 14,8 | 14.8291 | siteReg.cover*100 |
| Užstatymo intensyvumas | 0,12 | 0.124 | siteReg.intens |
| Priklausomųjų želdynų plotas | 835,2 | 835.15 | siteReg.green |
| Bendrasis plotas | 128,8 | 128.8144 | areas.bend |
| Naudingasis plotas | 128,8 | 128.8144 | areas.naud |
| Gyvenamasis plotas | 85,2 | 85.246 | areas.gyv |
| Negyvenamųjų patalpų plotas | 0 | 0 | areas.neg |
| Šildomas plotas | 128,8 | 128.8144 | energy.Ah |
| Šildomas vidaus tūris | 361 | 360.6803 | energy.V |
| Pastato tūris (išorinis, apytiksliai) | 726 | — (PP įvertis) | calc |
| Antžeminių aukštų skaičius | 1 | 1 | siteReg.floors |
| Požeminių aukštų skaičius | 0 | — (PP įvertis) | calc |
| Pastato aukštis (iki kraigo nuo žemiausios žemės) | 6,64 | 6.6446 | siteReg.ridge |
| Aukštis iki karnizo | 3,41 | 3.4114 | siteReg.eave |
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
- klaida: Viršytas užstatymo intensyvumas – Užstatymo intensyvumas 0,22 (antžeminių aukštų bendrasis plotas 195,9 m² / sklypas 904,5 m²), o sklypo reglamentas leidžia ne daugiau kaip 0,1.
- klaida: Per daug aukštų – Name 2 antžeminiai aukštai (su mansarda), o reglamentas leidžia ne daugiau kaip 1.
- klaida: Plokščias stogas neleidžiamas – Reglamentas leidžia stogo nuolydį nuo 30°, o name plokščias stogas.

**mansarda-130**: 
- patarimas: Aukštas namas – Namo aukštis ~9,3 m. Daugelis detaliųjų planų individualiems namams leidžia iki 8,5 m – pasitikrinkite savo sklypo reglamentą.

**su-rusiu**: 
- klaida: Viršytas karnizo aukštis – Karnizo aukštis ~3,42 m, o reglamentas leidžia ne daugiau kaip 2,5 m.

## 8 priedo kontrolinis sąrašas (seimos-100; toks pat lapuose PP-BD-02)

Būsena: **yra** – sugeneruota iš modelio; **dalinai** – sugeneruota, bet reikia architekto duomenų; **trūksta** – pridedama atskirai. Punktų redakcija – patikrinti.

| Punktas | Sudėtis | Būsena | Lapai | Pastaba |
|---|---|---|---|---|
| 2.1 | Dokumentų sudėties žiniaraštis | yra | PP-BD-02 |  |
| 2.1 | Bendrieji statinio rodikliai (TEP) | yra | PP-BD-03 |  |
| 2.1.3 | Aiškinamasis raštas (2.1.3.1–14) | **dalinai** | PP-AR-01 | punktų numeracija ir dalis duomenų – patikrinti |
| 2.2 | Situacijos schema M 1:1000–1:20 000 | **trūksta** | — | architektas (REGIA / Geoportal) |
| 2.2 | Sklypo planas M 1:500–1:1000: ribos, šiaurė, atstumai, P, tvoros | **dalinai** | PP-SP-01 | koordinatės – iš topografinės nuotraukos |
| 2.2 | Vertikalusis planas M 1:200–1:1000 | **dalinai** | PP-SP-02 | absoliutiniai aukščiai – kai įvestas ±0,000 aukštis |
| 2.2 | Sklypo sutvarkymo (želdinimo) planas M 1:200–1:500 | yra | PP-SP-03 | rūšys ir dangų konstrukcijos – TDP |
| 2.2 | Gaisrinių automobilių privažiavimas, hidrantai | **dalinai** | PP-AR-01 | tik tekstas – hidrantai pagal tinklų planą |
| 2.2 | Lietaus vandens tvarkymo principai | **dalinai** | PP-AR-01 | tik tekstas |
| 2.3 | Aukštų planai M 1:100–1:200: ašys, eksplikacija, pjūvių žymos | yra | PP-A-01 |  |
| 2.3 | Pjūviai | yra | PP-A-07, PP-A-08, PP-A-09 |  |
| 2.3 | Fasadai: apdaila, spalvos, aukščiai, esama / nauja žemė, vid. altitudė, ±0,000 | **dalinai** | PP-A-03, PP-A-04, PP-A-05, PP-A-06 | altitudė LAS-07 – kai įvestas ±0,000 aukštis |
| 2.3 | Stogo planas su nuolydžiais | yra | PP-A-02 |  |
| 2.3 | Vizualizacijos | yra | PP-A-10, PP-A-11, PP-A-12 |  |

## Sudėtis pagal STR 1.04.04:2017 8 priedą (patikrinti)

- 2.1 Bendroji dalis: titulinis lapas (PP-BD-01), dokumentų sudėties žiniaraštis (PP-BD-02), bendrieji statinio rodikliai pagal 5 priedą (PP-BD-03), aiškinamasis raštas (PP-AR-xx; skyriai: bendrieji duomenys, sklypas ir reglamentas, architektūra, konstrukcijos, inžinerija, energinis naudingumas, gaisrinė sauga, prieinamumas, visuomenės sveikata, sklypo sutvarkymas, ką dar turi atlikti architektas). Punktų 2.1.3.1–14 numeracija – **patikrinti**.
- 2.2 Sklypas: sklypo planas M 1:500 (didesniam – 1:1000) su ribomis ir taškų numeriais, šiaurės rodykle, atstumais nuo labiausiai išsikišusių sienų iki kiekvienos ribos, statybos linija, dangomis, želdiniais, automobilių vietomis (P), žemės paviršiaus žymėmis ir ±0,000, gatvės puse, užstatymo rodiklių lentele. Vertikalusis ir sutvarkymo planai sujungti su sklypo planu (8 priedo 4 p. – mažiems projektams, **patikrinti**). Situacijos schema (M 1:1000–1:20 000) **negeneruojama** – žiniaraštyje „trūksta“.
- 2.3 Architektūra: aukštų planai M 1:100 (netelpa – 1:200) su ašimis, matmenimis, pjūvių žymomis ir vektorine patalpų eksplikacija (Nr., pavadinimas, paskirtis, plotas); stogo planas; 4 spalvoti fasadai su apdailos medžiagomis ir spalvomis (spalvų pavyzdžiai, kodai), ±0,000 ir vidutine statinio zonos žemės altitude; pjūviai; pjūvio perspektyva; 3 vizualizacijos (gatvės pusė, kiemas, iš viršaus).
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

- `pp-paketas-visi-lapai.png` – visi pirmo šablono lapai;
- `pp-paketas-titulinis.png`, `pp-paketas-rodikliai.png`, `pp-paketas-aiskinamasis.png`, `pp-paketas-sklypo-planas.png`, `pp-paketas-planas.png`, `pp-paketas-fasadas.png`, `pp-paketas-pjuvio-perspektyva.png`.

## Šaltiniai

- STR 1.04.04:2017 „Statinio projektavimas, projekto ekspertizė“ su 2024 m. pakeitimu (įsakymas D1-231, 2024-07-10): https://e-seimas.lrs.lt/rs/legalact/TAD/25ec49c2a58311e68987e8320e9a5185/ ir https://e-seimas.lrs.lt/rs/legalact/TAD/5ab4fb403ef311efb121d2fe3a0eff27/
- 8 priedo turinys – iš kainų dokumento (patikrinta e-seime, koordinatoriaus nuoroda); 5 priedas – bendrųjų rodiklių lentelė (forma – patikrinti).
- Statybos įstatymo 27 str. 5 d. (SLD dokumentai) – per kainų dokumentą.


