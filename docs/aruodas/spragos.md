# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 22:15 UTC, programos kodas `naktis-cedreo` `baa43be8`** (programos failai tie patys kaip `0dfb638b` – P galutinis suliejimas 20:51). 36 namai (`docs/aruodas/namai/`) nukopijuoti per sąsają tikrais spustelėjimais ir laukų pildymu (`node tools/aruodas-kopija.js`); kiekvienam – plano kadras ir nuo 21:42 3D kadras (`docs/aruodas/kadrai/<id>.jpg`, `<id>-3d.jpg`).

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

---

# Aruodo kopijavimo spragos – pagal svorį

Sugeneruota 2026-12-23T22:18Z iš 36 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **APDAILA** – langų ir durų tipai / dydžiai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 300 | 3 | 31, 36 | P | room: neimanoma – kambarys nesukurtas: Kambarys per mažas – 0,88 m², todėl nesukurtas. Mažiausias kambarys – 1 m². | 31 WC · 31 Podėlis · 36 Spinta-sandėliukas |
| 2 | 200 | 2 | 35 | P | room: neimanoma – aukšto 4 a. sukurti negalima – programos aukštų ribos {"min":-2,"max":2} (daugiausia 3 antžeminiai aukštai ir 2 rūsiai) | 35 Kabinetas · 35 Apžvalgos kambarys |
| 3 | 100 | 1 | 32 | P | room: neimanoma – „Svetainė“ buvo 182 m² – sumažintas iki 150 m² (didžiausias kambarys; garažas – iki 250 m²). (nuokrypis 176 cm) | 32 Loftas |
| 4 | 100 | 1 | 36 | P | room: neimanoma – „Koridorius“ sutrumpintas iki 20 m – ilgesnio koridoriaus ar holo statyti negalima. (nuokrypis 400 cm) | 36 Ilgas koridorius |
| 5 | 100 | 1 | 36 | P | room: neimanoma – „Miegamasis 2“ sustabdytas – viršutinio aukšto kambarys negali likti be atramos (iškišti leidžiama iki 1,5 m). „Miegamasis 2“ kabo ore – išeina už apatinio aukš (nuokrypi | 36 Kambarys ant kolonų |
| 6 | 100 | 1 | 36 | P | room: neimanoma – kambarys nesukurtas: „Techninė patalpa“ nepadėtas – rūsys statomas tik po namu (po aukščiau esančiomis patalpomis).Gerai | 36 Rūsys po kiemu |
| 7 | 21 | 7 | 35 | APDAILA | window: neimanoma – aukšto 4 a. sukurti negalima – programos aukštų ribos {"min":-2,"max":2} (daugiausia 3 antžeminiai aukštai ir 2 rūsiai) | 35 o11 · 35 o12 · 35 o13 · 35 o14 |
| 8 | 18 | 6 | 08, 14, 20 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 08 o22 · 08 o23 · 14 o25 · 20 o22 |
| 9 | 12 | 4 | 12, 17 | P | ceil-height: neimanoma – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas | 12 Svetainė: norėta 360 · 12 Virtuvė: norėta 360 · 17 Svetainė: norėta 420 · 17 Virtuvė: norėta 420 |
| 10 | 6 | 2 | 15, 18 | APDAILA | gable-glazing: neimanoma – trikampio (frontono formos) lango tipo nėra (12 tipų: stačiakampiai, arkinis, vitrina); patikrinta N.WIN_STYLES | 15 f3 · 18 f3 |
| 11 | 6 | 2 | 18, 25 | P | knee: neimanoma – pastogės jungiklio nėra | 18 L0 · 25 L1: norėta 50 |
| 12 | 6 | 2 | 35 | P | level: neimanoma | 35 L3: norėta 280/30 · 35 L4: norėta 500/30 |
| 13 | 3 | 1 | 01 | IŠORĖ | roof-part: neimanoma – dialoge nėra patalpų: Miegamasis 1, Miegamasis 2, Koridorius, Vonia, Vaikų kambarys; siūlomos tik: Virtuvė 17,7 m² / Prieškambaris 10,8 m² / Patalpa 125,8 m² | 01 part1: norėta gable |
| 14 | 3 | 3 | 18, 36 | APDAILA | window: netikslu | 18 o7: norėta gable-glass 240×200/0, gauta single 240×200/0 (nuokrypis 0 cm) · 36 o16: norėta triple 240×150/85, gauta triple 240×150/85 (nuokrypis 329 cm) · 36 o17: norėta double 150×150/85, gauta double 150×150/85 (nuokrypis 261 cm) |
| 15 | 3 | 1 | 21 | P | floor-level: neimanoma – 2 aukštas nepasiekiamas – nėra laiptų.Pridėti laiptus | 21 Verandėlė |
| 16 | 3 | 1 | 21 | P | ceil-height: neimanoma – lauko „Lubų aukštis“ nėra | 21 Verandėlė: norėta 210 |
| 17 | 3 | 1 | 25 | IŠORĖ | skylight: neimanoma – stogo langas nepadėtas: Spustelėkite ant namo stogo – viršutinio aukšto ribose. | 25 f2 |
| 18 | 3 | 1 | 35 | P | stairs: neimanoma – aukšto 4 a. sukurti negalima – programos aukštų ribos {"min":-2,"max":2} (daugiausia 3 antžeminiai aukštai ir 2 rūsiai) | 35 s6 |
| 19 | 3 | 1 | 35 | P | stairs: neimanoma – laiptai nepadėti: „Sraigtiniai laiptai“ nepadėti – virš „3 aukštas“ nėra aukšto, laiptai vestų į niekur.Pridėti aukštą | 35 s5 |
| 20 | 2.5 | 5 | 04, 15, 18, 26, 28 | P | gallery: nebandyta – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau | 04 f2 · 15 f2 · 18 f4 · 26 f2 |
| 21 | 1.5 | 3 | 09, 20, 28 | P | thick-walls: nebandyta – sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas); storis priklauso nuo sienų konstrukcijos, kurios keitimo (3 žingsnis) nebandžiau | 09 ext: norėta 20 cm · 20 ext: norėta 50 cm · 28 ext: norėta 60 cm |
| 22 | 1 | 1 | 01 | P | extra-level: netikslu – programa pridėjo pati – kopija turi daugiau, nei originalas | 01 L2: norėta specifikacijoje nėra, gauta neprašytas aukštas 2: kambarių 1, 136.0 m² |
| 23 | 1 | 2 | 02, 11 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 · 11 f3 |
| 24 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 25 | 1 | 2 | 09, 21 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 · 21 f2 |
| 26 | 1 | 1 | 13 | IŠORĖ | roof-part: netikslu – kūginis stogas, viršūnė aukščiau pagrindinio kraigo | 13 part1: norėta cone 55° , gauta cone 45° −0 |
| 27 | 1 | 1 | 14 | IŠORĖ | roof: netikslu – nuolydžio ribos: Nuolydis, °: slankiklis leidžia tik 30–60, norėta 70 | 14 main: norėta mansard 70° karnizas 40 kraigas x, gauta mansard 60° karnizas 40 kraigas x |
| 28 | 1 | 2 | 14, 20 | P | high-plinth: nebandyta – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau | 14 f3 · 20 f2 |
| 29 | 1 | 2 | 14, 20 | IŠORĖ | outside-stairs: nebandyta – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau | 14 f4 · 20 f3 |
| 30 | 1 | 1 | 15 | APDAILA | window: netikslu – trikampė vitrina virš 1 a. vitrinos iki kraigo | 15 o11: norėta gable-glass 500×300/0, gauta single 500×300/0 (nuokrypis 0 cm) |
| 31 | 1 | 1 | 16 | IŠORĖ | bay: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 16 f3: norėta 340×80 @270,0 a.1, gauta 240×80 @270,-20 a.0 (staciakampis) (nuokrypis 999 cm) |
| 32 | 1 | 1 | 20 | P | extra-opening: netikslu – programa pridėjo pati (name yra balkonas – galbūt balkono durys) | 20 oszl299n: norėta specifikacijoje nėra, gauta neprašyta anga 1 a.: door 160×230 @450,0 (auto: balcony) |
| 33 | 1 | 1 | 28 | APDAILA | door: netikslu – arka iš virtuvės į salę | 28 o6: norėta arka 240×210/0, gauta opening 240×210/0 (nuokrypis 0 cm) |
| 34 | 1 | 1 | 30 | IŠORĖ | balcony: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 30 f2: norėta 600×250 @900,1000 a.1, gauta 300×120 @900,1020 a.1 (klasikinis-stiklas) (nuokrypis 300 cm) |
| 35 | 1 | 1 | 30 | P | opening-moved: netikslu – anga pasikeitė po vėlesnių veiksmų | 30 o34: norėta 180×120 @800,1000, gauta 160×230 @800,1000 (nuokrypis 110 cm) |
| 36 | 1 | 1 | 31 | APDAILA | window: netikslu – programa: Langas perstumtas 0,9 m – ant kitos angos dėti negalima.Gerai | 31 o16: norėta single 40×40/160, gauta single 40×40/160 (nuokrypis 155 cm) |
| 37 | 1 | 1 | 33 | P | app-warning: netikslu – „Vonia“ uždėtas ant „Svetainė“ – kambariai negali persidengti. „Pataisyti“ perstums jį šalia. | 33 w1: norėta be įspėjimų, gauta programos įspėjimas |
| 38 | 1 | 1 | 34 | P | level: netikslu – aukšto aukščio laukas priima 200 (ribos 200–450 cm) | 34 L1: norėta 185/20, gauta 200/20 (nuokrypis 15 cm) |
| 39 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 40 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 41 | 0.5 | 1 | 04 | IŠORĖ | chimney: nebandyta – Išorės skydelyje (pažymėjus stogą) yra „Pridėti kaminą“; per sąsają nebandžiau | 04 f3 |
| 42 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 43 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – tikrinama per cokolinio aukšto šoninius langus (angos) | 08 f5 |
| 44 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |
| 45 | 0.5 | 1 | 12 | APDAILA | glass-wall: nebandyta – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas | 12 f3 |
| 46 | 0.5 | 1 | 12 | IŠORĖ | skylight-strip: nebandyta – stoglangio ruošiniai – iki 134 × 140; ištisinės 8 m juostos tarp ruošinių nėra, tikslių laukų kelio (Išorės skydelis) nebandžiau | 12 f4 |
| 47 | 0.5 | 1 | 13 | APDAILA | curved-windows: nebandyta – lenkto lango tipo tarp 12 lango tipų nėra; siaurų tiesių langų kiekvienoje bokštelio atkarpoje nebandžiau | 13 f3 |
| 48 | 0.5 | 1 | 13 | APDAILA | tower-windows: nebandyta – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta | 13 f4 |
| 49 | 0.5 | 1 | 14 | IŠORĖ | mansard-slopes: nebandyta – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau | 14 f1 |
| 50 | 0.5 | 1 | 14 | P | basement-garage-ramp: nebandyta – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau | 14 f2 |
| 51 | 0.5 | 1 | 15 | IŠORĖ | roof-to-wall-cladding: nebandyta – fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra | 15 f4 |
| 52 | 0.5 | 1 | 16 | P | roof-access: nebandyta – laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – per sąsają nebandžiau | 16 f5 |
| 53 | 0.5 | 1 | 17 | IŠORĖ | clerestory: nebandyta – viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“ | 17 f1 |

## EKRANAS – paspaudimų skaičius

Visi 36 namai: 5368 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| savas angos dydis (įrankio laukai) | 1173 | 22 % |
| angos padėjimas | 802 | 15 % |
| kambario / zonos braižymas | 584 | 11 % |
| stogas | 344 | 6 % |
| įrankio (per)jungimas | 332 | 6 % |
| Esc | 323 | 6 % |
| aukštai | 316 | 6 % |
| kambario tipo keitimas po nubraižymo | 280 | 5 % |
| kita (išorės elementai ir kt.) | 270 | 5 % |
| angos tipo / ruošinio pasirinkimas | 249 | 5 % |
| išorės elementai (priestatai, stogo langai) | 190 | 4 % |
| laiptai | 172 | 3 % |
| navigacija | 165 | 3 % |
| žymėjimas (papildomas spustelėjimas) | 108 | 2 % |
| kambario laukai | 46 | 1 % |
| angos matmenų laukai | 14 | 0 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 167 | 67 | 2.5 |
| 02-L-istriza | 119 | 32 | 3.7 |
| 03-mansarda-stoglangiai | 155 | 47 | 3.3 |
| 04-antra-sviesa | 125 | 43 | 2.9 |
| 05-ketursl-priestatas | 132 | 42 | 3.1 |
| 06-plokscias-konsoles | 154 | 48 | 3.2 |
| 07-sublokuotas | 113 | 36 | 3.1 |
| 08-slaitas-cokolis | 134 | 42 | 3.2 |
| 09-medinis-verandos | 174 | 37 | 4.7 |
| 10-dvibutis | 198 | 72 | 2.8 |
| 11-T-erkeris-balkonas | 161 | 42 | 3.8 |
| 12-U-atriumas | 133 | 40 | 3.3 |
| 13-bokstelis-apvali | 153 | 33 | 4.6 |
| 14-mansardinis-rusio-garazas | 163 | 46 | 3.5 |
| 15-barnhouse-antresole | 118 | 28 | 4.2 |
| 16-miesto-3a | 137 | 40 | 3.4 |
| 17-Z-vienslaiciai | 123 | 36 | 3.4 |
| 18-A-formos | 95 | 23 | 4.1 |
| 19-ziemos-sodas-astuonkampis | 133 | 35 | 3.8 |
| 20-murinis-priestatai | 182 | 56 | 3.3 |
| 21-trobele-priestatai | 165 | 45 | 3.7 |
| 22-kiemas-mansardos | 242 | 68 | 3.6 |
| 23-kampai-30-60 | 142 | 35 | 4.1 |
| 24-laiptu-rusys | 210 | 69 | 3.0 |
| 25-zemos-pastoges | 179 | 53 | 3.4 |
| 26-garazas-antresole | 146 | 38 | 3.8 |
| 27-terasos-lygiai | 184 | 56 | 3.3 |
| 28-tvartas-rekonstruotas | 217 | 66 | 3.3 |
| 29-du-turiai-15 | 147 | 38 | 3.9 |
| 30-dvarelis-portikas | 184 | 55 | 3.3 |
| 31-mazos-patalpos | 108 | 36 | 3.0 |
| 32-didziosios-erdves | 80 | 20 | 4.0 |
| 33-sala-pravaziavimas-pirtis | 131 | 38 | 3.4 |
| 34-zemos-lubos-195 | 69 | 20 | 3.5 |
| 35-bokstas-7-lygiai | 149 | 38 | 3.9 |
| 36-ribos-ilgi-siauri-smailus | 146 | 35 | 4.2 |
