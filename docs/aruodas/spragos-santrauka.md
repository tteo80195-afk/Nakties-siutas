# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 22:15 UTC, programos kodas `naktis-cedreo` `baa43be8`** (programos failai tie patys kaip `0dfb638b` – P galutinis suliejimas 20:51). 36 namai (`docs/aruodas/namai/`) nukopijuoti per sąsają tikrais spustelėjimais ir laukų pildymu (`node tools/aruodas-kopija.js`); kiekvienam – plano kadras ir nuo 21:42 3D kadras (`docs/aruodas/kadrai/<id>.jpg`, `<id>-3d.jpg`).

> **Tarpinis papildymas 23:12 UTC (kodas `1846682b` + mano K20 / K21).** (1) **P jau pataisė ribas, apie kurias pranešiau 21:38–22:15** (e7c4ac0d, b88452e0): pakartojus namą 31 – WC 0,88 m² ir podėlis 0,66 m² sukuriami (36 / 36); namas 35 – 5 aukštai sukuriami; aukštesnės lubos – kambario skydelyje. Neįmanomų kambarių tarpinėje lentelėje liko 1 (dar nepermatuota). (2) **K20 ir K21 (perėmiau iš P):** pusaukščio laiptai nebekuria neprašyto 3 aukšto – namas 01 dabar 66 iš 67 bandytų, atskiras sparno stogas uždedamas; pusaukščio juosta nebedengia langų ir vartų. (3) **Stogo aprėptis (nauja patikra):** kur viršutinis aukštas siauresnis už namą, likusi dalis lieka po plokščiu stogu – 25 (57 m²: dviejų aukštų dėžė su mažu stogeliu vietoje pusantro aukšto namo), 24 (27 m²), 01 (24 m²), 18 (22,5 m²), 13 (6 m²). (4) S30 – paleidiklis įstiklintos verandos antrą kartą nebededa (09). Dabar visi 36 namai kopijuojami iš naujo ant šio kodo; galutinė lentelė ir 3D matomumas – ~00:10.
>
> **Tarpinis papildymas 22:47 UTC (kodas `985cd6db`, ratas dar vyksta – 21 iš 36 namų).** (1) **3D matomumas (← KRITIKA):** nukopijuotų namų projektai dabar įrašomi į `docs/aruodas/projektai/<id>.json`; ant jų paleidau KRITIKOS testą `tests/kritika-langai-matomi.js` (`node tools/aruodas-matomumas.js` → `matomumas.json`). Pirmuose 10 namų **15 iš 102 lauko langų ir durų 3D vaizde nematomi arba uždengti** (01 – 2, 02 – 1, 03 – 3, 04 – 1, 06 – 1, 09 – 2, 14 – 2, 15 – 2, 16 – 1); ataskaitoje tokia anga dabar „netiksli“, nors plane ji tiksli. (2) **P pataisos patvirtintos:** namas 08 (šlaitas) – 42 / 42, namas 20 – pusrūsio langai jau padedami (56 iš 57). (3) Name 14 mansardos variantas parenkamas (75° / 25° vietoj 70° / 25° – tik 12 variantų). (4) Name 06 kampinis langas per „Architektūra“ atsiranda kitame kampe (PR vietoj ŠV, 13 m) – ankstesnis „tikslu“ buvo mano nepalyginimas (← KRITIKA). Lentelė žemiau – 22:15 būsena.

| Namai | Namų | Veiksmų | Elementų | Tikslūs (±10 cm) | Netikslūs | Neįmanomi | iš jų kambarių (×100) | Nebandyta | Be nė vienos klaidos |
|---|---|---|---|---|---|---|---|---|---|
| 01–20 (pirmieji sunkūs) | 20 | 2 869 | 874 | 824 (94 %) | 7 | 14 | 0 | 29 | 02, 03, 04, 05, 06, 07, 09, 10, 11, 19 |
| 21–30 (nauji, „nenuspėjami“) | 10 | 1 816 | 527 | 516 (98 %) | 3 | 4 | 0 | 4 | 22, 23, 24, 26, 27, 29 |
| 31–36 (ribiniai atvejai) | 6 | 683 | 187 | 162 (87 %) | 5 | 20 | **9** | 0 | – |
| **Visi** | 36 | 5 368 | 1 588 | 1 502 (95 %) | 15 | 38 | **9** | 33 | 16 iš 36 |

Pagal savininko taisyklę (neįmanomas kambarys = 100 klaidų): namai 01–30 – 1 340 tikslūs / 28 blogi / 0 neįmanomų kambarių; su ribiniais namais 31–36 – 9 neįmanomi kambariai, t. y. 1 502 / (1 502 + 44 + 900) = **61 %**. Oficialus skaičius – KOKYBĖS matuoklio (`npm run test:aruodo-kopija`); čia – mano paleidiklio.

**Ką matuoju ir ko ne.** Matuoju: kambarių kampus, angų vietą ir matmenis, laiptų centrą ir gabaritą, aukštų aukščius, grindų lygius, stogo tipą / nuolydį / karnizą / kraigo kryptį, priestatų vietą ir matmenis, neprašytus aukštus / kambarius / angas, programos atmetimus. **Nematuoju** stogo 3D geometrijos (kraigų aukščių, sąlajų), fasado medžiagų, turėklų – išorę tikrinu akimis iš 3D kadrų (kol kas peržiūrėti 13, 18, 20, 23, 24). Paleidiklis spustelėja tiksliai apskaičiuotame taške – žmogui įstrižų sienų kampus tektų taisyti laukais, jo veiksmų būtų daugiau.

## 1. NEĮMANOMI KAMBARIAI (×100) – visi → P

Namuose 01–30 neįmanomų kambarių nėra. Visi 9 – ribiniuose namuose 31–36, kuriuos sukūriau tyčia ieškodamas ribų:

| # | Kas neįmanoma | Namas | Programos atsakymas | Riba kode |
|---|---|---|---|---|
| 1 | **WC 80 × 110 cm (0,88 m²)** ir **podėlis 60 × 110 (0,66 m²)** | 31 | „Kambarys per mažas – 0,88 m². Mažiausias kambarys – 1 m².“ | `LIM.roomMinSmall` |
| 2 | **Sandėliukas-spinta 55 × 300 cm (1,65 m²)** | 36 | „Mažiausias kambarys – 2 m².“ (sandėlio tipui riba 2 m², ne 1 m²) | `LIM.roomMin` |
| 3 | **4 ir 5 aukšto kambariai** (ir jų langai, laiptai) | 35 | po 3 aukšto „+ aukštas“ išsijungia | `N.LEVEL_RANGE = { min: −2, max: 2 }` |
| 4 | **Kambarys 182 m²** (loftas 14 × 13 m) | 32 | „sumažintas iki 150 m²“ – nuokrypis 176 cm | `LIM.roomMax` |
| 5 | **Koridorius 24 m** | 36 | „sutrumpintas iki 20 m“ – nuokrypis 400 cm | `LIM.corLen` |
| 6 | **2 a. kambarys ant kolonų** (po juo nėra 1 a.) | 36 | „negali likti be atramos“ – perkeltas 537 cm, kartu 2 langai | `LIM.cantilever` |
| 7 | **Rūsys po kiemu** (ne po namu) | 36 | „rūsys statomas tik po namu“ | – |

Iš jų tikėtiniausi tikruose Aruodo namuose: 1 (seno namo WC 0,8 × 1,1–1,2 m, sandėliukai), 2 (įmontuotos spintos-sandėliukai), 3 (trijų aukštų namas su mansarda arba sublokuotas 4 lygių). Tame pačiame bandyme **pavyko**: tambūras 1,21 m², dušas 1,65 m², koridoriai 70 ir 75 cm pločio, sandėlis 9 × 1 m, trikampis su 10° kampu, 12 kampų kambarys, WC 1 × 3 m, vonios „sala“ lofto viduryje, 2 a. kambarys virš 4 m pravažiavimo, atskiras pirties pastatas, du rūsio lygiai, 104 m² garažas.

## 2. Kopija turi tai, ko originale nėra, arba programa jos nepriima – → P

1. **Split-level (01): neprašytas trečias aukštas.** Padėjus pusaukščio laiptus viršutiniame aukšte programa prideda dar vieną aukštą su vienu 136 m² kambariu (aukštai „0:6 1:8“ → „0:6 1:8 2:1“); nustačius pakilimą 170 cm jis lieka. Dėl to dialoge „Atskiras stogas“ nebelieka 2 a. kambarių (anksčiau klaidingai priskyriau IŠORĖI).
2. **Kambarys kambaryje (33):** vonios „sala“ nubraižoma tiksliai, bet programa praneša „kambariai negali persidengti“ ir siūlo ją perstumti.
3. **Balkonas pats prideda duris 160 × 230** (20, 30): jei specifikacijoje toje vietoje langas – jis pakeičiamas durimis. Specifikacijas pataisiau (balkonui pridėjau duris) – tai buvo ir mano netikslumas.
4. **Aukšto aukštis tik 200–450 cm** (34): 195 → 200 (telpa į ±10 cm), 185 → 200 (netikslu 15 cm); 5 m lubų aukštas (35) nepatikrintas, nes aukštas nesukurtas.

## 3. Išorė, kai elementai „tikslūs“ (3D kadrų apžiūra) – → IŠORĖ

- **A formos namas (18) 3D vaizde nepanašus į originalą:** stačias 60° stogas uždėtas tik virš 4 m pločio antresolės juostos, šonuose – vertikalios sienos ir plokščias stogas su parapetu. Elementų lentelėje tai tik 1 „neįmanoma“ (1 a. pastogės sienelė). Šlaitinis stogas dedamas tik virš viršutinio aukšto kambarių kontūro – kur jis siauresnis už namą, lieka plokščias stogas. Paleidiklyje nuo 22:00 yra tam skirta patikra „stogo aprėptis“; namai 01–24 ja dar nepermatuoti (kartoju).
- 13 (bokštelis su kūgiu), 20 (pusvalmis ir du priestatų stogai), 23 (keturšlaitis virš 30° sienos ir piramidė virš šešiakampio), 24 – 3D kadruose atitinka.
- **Pataisa:** 21:22 rašiau, kad name 23 keturšlaičio kraigas „susitraukia į 2 cm“ – tai buvo mano matavimo klaida (modelyje ieškojau ilgiausios „kraigo“ atkarpos, o ten – sandūrų atkarpos); 3D kadre stogas teisingas.

## 4. Kas dar liko namuose 01–30 – pagal svorį

**P:** rūsio / pusrūsio langai „po žeme“ – 6 (08 ×2, 14, 20 ×3: žemės lygis prie namo ir šlaito statumas nenustatomi); lubos aukštesnės už aukštą vienaaukščiame – 4 (12, 17); pastogės sienelė ir stoglangis žemesniame pastogės aukšte, kai virš jo yra palėpės aukštas (25); A formos namo 1 a. šlaitai (18). Namo 21 du „neįmanomi“ (verandėlės grindų lygis ir lubos) greičiausiai mano paleidiklio klaida – 21:15 tas pats namas buvo 45 / 45; kartoju.

**APDAILA (langų ir durų tipai):** trikampio (frontono) lango tipo nėra – 15, 18 (gaunamas stačiakampis tų pačių matmenų); durų tipas „arka“ 240 cm pločio tampa „anga“ (28).

**IŠORĖ:** nuolydžių slankiklių ribos – mansarda 30–60° (14: 70°), atskiras stogas 5–45° (13: 55°); 2 aukšto erkeris ir balkonas virš portiko per langą „Architektūra“ be matmenų (16, 30 – stogo pažymėti 3D nepavyko, tikslių laukų nepasiekiau).

**EKRANAS:** 156 veiksmai namui (01–30). 21 % – „Savas lango / durų dydis“ (trys atskiri laukai: ~1,4 pildymo angai); tikslūs priestatų ir kukulių laukai pasiekiami tik dukart spustelėjus stogą 3D vaizde ir po kiekvieno „Pridėti“ suskleidžiami; langas „Architektūra“ po „Pridėti“ lieka atidarytas; priestato, padėto iš katalogo, plane spustelėjimu nebepažymėsi.

**Nebandyta (33):** antresolių turėklai, kaminai, krosnys, langinės, nuovažos, atraminės sienelės, aukštas cokolis ir lauko laiptai, sienų storis (skydelyje tik rodomas), stoglangio juosta, lenkti langai, sąlajų geometrija.

## 5. Kas pataisyta ir patikrinta pakartotiniu kopijavimu (nuo 18:53)

Tikslūs 84 % → 91 % → 94 % (namai 01–20). **P:** konsolė iki 4 m (06: 27 / 49 → 48 / 48), laiptų „Centras X; Y“ (laiptai 01–30 visi tikslūs), split-level grindų lygiai, vidinė bendra siena (10: 72 / 72), terasa viršutiniame aukšte (06, 07, 27 – keturios terasos keturiuose lygiuose). **IŠORĖ:** tikslūs priestatų laukai (14 iš 16), laisvo pločio kukulės, kūgio ir piramidės stogai, „kraigas žemesnis“, langas iki 6 m, šlaitinis stogas virš įstrižų sienų (02, 23, 29), pusvalmis. **EKRANAS:** savas angos dydis įrankyje, „+ aukštas“ įsimena pasirinkimą. Nauji namai: trobelė su 5 grindų lygiais (21), vidinis kiemas (22: 68 / 68), 30° / 60° kampai ir šešiakampis (23), keturios laiptų rūšys (24: 69 / 69), garažas su antresole ir 3 m vartais (26), 15° pasuktas korpusas (29: 38 / 38).

## 6. Mano paties klaidos (kad nebūtų palaikytos programos klaidomis)

- Pirmo rato „laiptai 11 iš 11 netikslūs“ – dalis buvo specifikacijų klaida (laiptai ant sienos storio); generatorius dabar tikrina tilpimą.
- Namas 20 – grindų lygiai nuo žemės, ne nuo grindų; namas 11 – erkeris ir kontūre, ir kaip priestatas; namai 20, 30 – balkonas be durų.
- Paleidiklis: nespausdavo Esc po „Architektūra“ lango (06, 15, 16 atrodė neveikiantys); dukart nuspaudė rūsio išėjimo varnelę (08); kraigo kryptį matavo netinkamai sudėtingiems stogams (02, 23); name 35 nutrūkdavo ties nesukuriamu aukštu; iki 21:30 nematė neprašytų aukštų ir angų.
- Iki 22:00 nebuvo stogo aprėpties patikros – todėl A formos namo (18) išorės neatitikimas lentelėse atrodė kaip viena klaida.
