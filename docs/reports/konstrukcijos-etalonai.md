# Konstrukcijų patikros tikslumas – rankiniai etalonai (TK-6xx)

Sugeneruota: `node tests/tikslumas-konstrukcijos-etalonai.js`. Rankinė dalis – `tests/etalonai/_konstrukcijos-ranka.js` (be app/ kodo).

Rezultatas: sutampa 134, žinomi radiniai 9, klaidos 0 (iš 143).

## Radiniai

| Nr. | Klasė | Būsena | Aprašas |
|---|---|---|---|
| TK-601 | A | ištaisyta | Dviaukštis su „sija su kolonomis“ abiem perdangoms: 1 a. tame pačiame taške – dvi kolonos (KOL-01 1 a. 4 → 2 vnt., k5). Esanti kolona dabar tęsiasi (core/structure.js colAt). |
| TK-602 | A | ištaisyta | Sijų lentelė numato krovinio plotį ≤ 5 m, programa jo netikrino: k2 b) 2 sijos per 9,6 m, krovinio plotis 5,53 m – HEB400 (Ireq L/250 62 673 > 57 680 cm⁴, 109 %) → HEB450. Reikalingas tarpatramis × √(b / 5); krovinio plotis įrašomas sijai (trib), naudojamas ir „Sijos profilis per silpnas“ radinyje. |
| TK-603 | A | ištaisyta | Kolona buvo visada □100×100×5, apkrova netikrinta: k5 1 a. kolona laiko 2 sijas – N_Ed ≈ 463 kN > N_b,Rd 418 kN (□100, S355). Dabar N_Ed = Σ sijų atramų reakcijų (krovinio plotis × tarpatramis × (γG·g + γQ·q), tolydžios sijos koeficientas) šiame ir aukštesniuose aukštuose + savasis svoris; kolona parenkama iš lentelės □100 … □200 (EN 10210-2, kreivė a, Lcr = aukštas + perdanga, S355): k5 1 a. → □120×120×6,3 (N_b,Rd 740 kN), 2 a. – □100×100×5. KOL-01 kaina × masės santykis; jei netinka net didžiausia – radinys „Kolonos apkrova viršija lentelę“ (str-col). |
| TK-604 | A/B | ištaisyta | Perduodančioji sija buvo parenkama kaip perdangos sija × 1,15. Dabar apkrova = siena × aukštis (vidinė – storis × 18 kN/m³) + jos nešama viršutinė perdanga ir aukštesni aukštai + žemesnė perdanga, jei pagal trumpesnės krypties prielaidą remiasi į siją; profilis – lengviausias sijų lentelės HEB, kurio Wpl ir Iy (EN 10365) pakanka (S355, L/250). k4: g = 53,05, q = 28 kN/m (= rankiniam) → HEB360 (S355: M 70 %, įlinkis 93 %). Plieno klasė visur S355 – kaip medžiagų žiniaraštyje (lt-konstrukcijos.json steel). |
| TK-605 | B | ištaisyta | Angos > 2,4 m laikančiose sienose buvo SIE-07 kaip 1 m angai. Dabar – radinys „Didelė anga laikančioje sienoje – reikia plieninės sąramos/sijos (patikrinti konstruktoriui)“ (str-bigopen) su apkrova, M_Ed, Wreq, Ireq ir siūlomu HEB (arba IPE), o sąmatoje – SIJ-01 (anga + 0,5 m, daugiklis pagal masę) vietoj SIE-07 tai angai. k1: 2,5 m durys vidinėje laikančioje – M_Ed 53,6 kNm → HEB140 (rankinis 52,6 kNm, ≥ HEB140); 3,0 m HST išorinėje po karnizu – 25,9 kNm → HEB120 (rankinis 22,6 kNm, ≥ HEB120). |
| TK-606 | B | aprašyta | Sijų lentelės maxSpanCm neatitinka nurodytų prielaidų (S355, L/300, 7 kN/m², 5 m): esant 5 m krovinio pločiui ir rankinėms prielaidoms (7,5 kN/m² + savasis svoris, L = laisvas + 0,2 m, L/250) įlinkis 104–110 %, pagal pačios lentelės L/300 – ~105 %. Lentelę kalibruoti (≈ −5 %) arba tikrinti pagal Iy ir Wpl – konstruktoriui. |
| TK-607 | B | aprašyta | Plokščio stogo plokštė: tarpatramio riba imama iš kanalinių plokščių eilutės (7,2 m), o sąmatoje ji – monolitinė g/b (betonas 100 %, armatūra 90 kg/m³). Monolitinei 220 mm vienkryptei laisvai atremtai plokštei l/d ≈ 22 → ~4,3 m (LST EN 1992-1-1 7.4.2). Suderinti tipą. |
| TK-608 | B | aprašyta | PER-02 eilutė 200 mm → 4,0 m: C24 50×200 kas 40 cm (details.js) wfin = 116 % L/300 (q 2,0) – 134 % (q 2,5); stiprumas – 68–79 %. Tikslinti eilutę (~3,6–3,8 m) arba sijos plotį 75 mm. |
| TK-609 | C | aprašyta | Sija, kurios galas – ant vidinės laikančios sienos, baigiasi sienos ašyje: atrama 6 cm (12 cm siena, k6) ar 10 cm (20,5 cm) < 20 cm (beam.bearingCm); ilgis sąmatoje – ašinis. |
| TK-610 | C | aprašyta | L formos kampe (k3) pertvara lauko pakraštyje (y = 7 m) nesiūloma padaryti laikančia (kandidatė turi kirsti lauką), nors tai pigiausias sprendimas. |
| TK-611 | C | aprašyta | „Laikanti siena be atramos apačioje“ reikšmė 7,0 m – sienos ašinis ilgis; nesuremta dalis tarp išorinių sienų paviršių – 6,6 m (k4). Sąmatos kiekiams įtakos neturi. |

## Kas lieka konstruktoriui

- Apkrovų, plieno klasės (S235 ar S355), įlinkio ribos ir perdangos klojimo krypties prielaidas patvirtina konstruktorius; programa jų nenurodo modelyje.
- Kolonų, perduodančiųjų sijų ir sąramų didelėms angoms parinkimas – programos įvertis (TK-603…605): apkrovų kelią, plieno klasę S355, padinius pamatus po sunkesnėmis kolonomis (0,8 × 0,8 m – nepriklausomai nuo apkrovos), mūro atramas po sijomis ir šoninį klupumą tikrina konstruktorius.
- Sijų lentelės kalibravimas arba skaičiavimas pagal Iy ir Wpl (TK-606); plokščio stogo plokštės tipas (TK-607); PER-02 eilutės (TK-608).
- Šoninis klupumas, šlytis, vietinis gniuždymas atramose, mūro atramų laikomoji galia po sijomis – netikrinta.

## Prielaidos (prielaida – tikslina konstruktorius)

- Laisvas tarpatramis – tarp atramų paviršių (ašių atstumas − ½ storio abiejų atramų), trumpesne kryptimi – kaip programoje (core/structure.js ray()); ribos – data/rules/structure/lt-konstrukcijos.json slab.rows.
- Konstrukcinis perdangos storis = perdangos storis − 80 mm grindų sluoksnių (30 cm → 220 mm: PER-01 iki 7,2 m, PER-02 eilutė 200 mm – iki 4,0 m).
- Apkrovos (charakteristinės): PER-01 g = 3,2 (kanalinės 220 mm) + 1,3 (grindys 80 mm) + 0,2 (lubos) = 4,7 kN/m², q = 2,0 (A kategorija, LST EN 1991-1-1 6.2 lent., 1,5–2,0 – priimta viršutinė) + 0,8 (pertvaros, 6.3.1.2(8)) = 2,8 kN/m².
- PER-02: g = 1,0 kN/m², q = 2,0 + 0,5 (lengvos pertvaros) = 2,5 kN/m². Plokščias stogas (monolitinė g/b 220 mm): g = 5,5 + 1,0 = 6,5 kN/m², sniegas 0,8 × 1,6 = 1,28 kN/m² (sk = 1,6 kN/m² – prielaida).
- Lubų perdangai po šlaitiniu stogu (be pastogės) priimta ta pati apkrova kaip tarpaukštinei (atsargiai); stogo apkrova į ją neperduodama (gegnės remiasi į išorines sienas).
- Deriniai: LST EN 1990 6.10, γG = 1,35, γQ = 1,5 (A1.2(B)); naudojamoji ir pertvarų apkrova – vienas kintamasis poveikis.
- Plienas S235 (fy = 235 MPa, γM0 = γM1 = 1,0), E = 210 GPa; lenkimas pagal Wpl,y (I ir H profiliai S235 lenkiami – 1–2 klasė); šoninis klupumas nevertinamas (gniuždomąją juostą laiko perdanga); šlytis ir vietinis gniuždymas atramose netikrinti.
- Įlinkis δ = 5qL⁴/(384EI) ≤ L/250 nuo visos charakteristinės apkrovos (g + q + sijos savasis svoris). Skaičiuojamasis sijos tarpatramis = laisvas + 2 × 10 cm (atrama sienoje ≥ 20 cm, centras – 10 cm nuo paviršiaus); tarp kolonų – centrų atstumas.
- Krovinio plotis – pusė gretimų laukų iš abiejų sijos pusių (tarp gretimų atramų AŠIŲ); daugiatarpatramė sija ant kolonų skaičiuojama kaip laisvai atremta (momentas ir įlinkis – atsargiai).
- Kolona □100×100×5 (EN 10210-2, karštai formuotas: A = 18,7 cm², i = 3,86 cm), S235, klupumo kreivė a (α = 0,21), Lcr = 3,10 m (aukštas + perdanga, lankstiniai galai); apkrova – sijos atramos reakcija (tolydžios sijos vidurinės atramos koeficientas 1,25 / 1,10 / 1,143 esant 1 / 2 / 3 kolonoms) + kolonos virš jos + savasis svoris.
- Perduodančioji sija po viršutinio aukšto laikančia siena: siena 12 cm mūras × 18 kN/m³ × 2,80 m + jos nešama viršutinė perdanga (pusė gretimų laukų) + apatinė perdanga, jei pagal programos trumpesnės krypties prielaidą ji remiasi į siją.
- Pamatų PAM-01 ilgis – išorinių sienų ašinis perimetras + laikančių vidinių sienų LAISVAS ilgis tarp išorinių sienų paviršių (sprendimas TK-101, docs/TIKSLUMAS.md: vidinė juosta remiasi į išorinę, sankirta neskaičiuojama dukart).
- Sąramos SIE-07: ilgis = angos plotis + 0,5 m (≥ 25 cm atramos kiekvienoje pusėje, kai anga > 3 m – lt-konstrukcijos.json lintel.minBearing). Didelė anga – > 2,4 m: laikančioje sienoje vietoj SIE-07 – plieninė sija SIJ-01 tokio pat ilgio (TK-605).
- Plieno klasė – tikrinant programos parinktus profilius – ta pati, kurią nurodo programa ir medžiagų žiniaraštis (S355, lt-konstrukcijos.json steel; quantities.js SIJ-01, KOL-01); rankinis mažiausias HEB ir kolonų patikra S235 rodomi palyginimui (atsargiau).
- Kolonų eilutės □100×100×5 … □200×200×10 (EN 10210-2, COLS), klupumo kreivė a, Lcr = aukštas + perdanga 3,10 m; kolonos savasis svoris – 0,6 kN aukštui (□100) – programa skaičiuoja pagal parinkto profilio masę (skirtumas < 0,5 %).

## Namai

- **k1** – Stačiakampis 10 × 8 m su laikančia vidine siena (≥ 15 cm: silikatiniai blokeliai 175 + tinkas = 20,5 cm)
- **k2** – 16,6 × 10 m be vidinių laikančių sienų (T34 testuotojo atvejis, tik 12 cm pertvaros)
- **k3** – L forma: 13 × 7 m + sparnas 6 × 5 m (pertvara kampe – 12 cm, nelaikanti)
- **k4** – Dviaukštis 10 × 7 m: 2 a. laikanti siena x = 5,0 m (pažymėta wallProps.bearing), 1 a. pertvara x = 4,5 m (poslinkis 50 cm)
- **k5** – Dviaukštis 12 × 10 m be vidinių sienų: abiem perdangoms pritaikytas programos pasiūlymas „sija su kolonomis“ (p.supports)
- **k6** – Medinė perdanga PER-02, 9 × 6 m, vidurinė 12 cm siena pažymėta laikančia senu p.bearing (migracija → wallProps)
- **k7** – Plokščias stogas 12 × 8 m (g/b plokštė), pertvara x = 6 m – 12 cm

## Palyginimas: namas × dydis

| Namas | Dydis | Rankinis | Programa | % | Būsena | Radinys | Kaip skaičiuota |
|---|---|---|---|---|---|---|---|
| k1 | lubų perdanga virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 469,75 cm | 470 cm | 0,05 | sutampa |  | lubų perdanga: kairysis ir dešinysis laukai 500 − 20 − 20,5/2 = 469,75 cm (x kryptimi), kita kryptis 800 − 40 = 760 cm; 469,75 ≤ 720 → radinio nėra; 760 > 720 → „Nepatikrinta: klojimo kryptis“ |
| k1 | lubų perdanga virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k1 | lubų perdanga virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k1 | lubų perdanga virš 1 a.: slabsD laukų skaičius (= radinių) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k1 | lubų perdanga virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | true | true |  | sutampa |  |  |
| k1 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 36 m | 36 m | 0 | sutampa |  | išorinės 2 × (10 + 8) = 36,0 m (visos laikančios) + vidinė 20,5 cm ≥ 15 cm – 8,0 m |
| k1 | 1 a.: laikančių vidinių sienų ilgis | 8 m | 8 m | 0 | sutampa |  | išorinės 2 × (10 + 8) = 36,0 m (visos laikančios) + vidinė 20,5 cm ≥ 15 cm – 8,0 m |
| k1 | PAM-01 juostiniai pamatai | 43,6 m | 43,6 m | 0 | sutampa |  | išorinis ašinis perimetras 2 × (10 + 8) = 36,0 m + laikanti vidinė laisvas ilgis 8,0 − 2 × 0,20 = 7,6 m (TK-101) = 43,6 m |
| k1 | SIE-07 sąramos Σ (anga + 0,5 m), angos ≤ 2,4 m | 1,5 m | 1,5 m | 0 | sutampa | TK-605 | tik angos ≤ 2,4 m: durys (1,00 + 0,5) = 1,5 m (3,0 m HST ir 2,5 m durys laikančiose sienose – SIJ-01, TK-605) |
| k1 | SIJ-01 virš didelių angų: ilgiai (anga + 0,5 m) | 3.5 + 3 | 3.5 + 3 |  | sutampa | TK-605 | kiekvienai angai > 2,4 m laikančioje sienoje – plieninė sija, ilgis kaip SIE-07 |
| k1 | Sąramos ir sijos virš angų iš viso (SIE-07 + SIJ-01 virš angų) | 8 m | 8 m | 0 | sutampa | TK-605 | SIE-07 1,5 m + SIJ-01 virš angų (3,00 + 0,5) + (2,50 + 0,5) = 8,0 m (= Σ (anga + 0,5 m) visoms angoms) |
| k1 | anga 3 m – išorinė y = 8 m (lygiagreti perdangos klojimui – perdanga į ją nesiremia; ant jos remiasi gegnės): programa siūlo plieninę siją, ne silpnesnę už rankinę | taip (M = 22,6 kNm; S235 ≥ HEB120 / IPE160, S355 ≥ HEB120 / IPE160) | taip: str-bigopen – HEB120 / IPE160 (M = 25,9 kNm) |  | sutampa | TK-605 | stogas 35°: g = 1,0 kN/m² šlaito / cos 35° × (4,0 + 0,5 karnizas) = 5,49 kN/m + mūras virš angos 0,55 m × 1,0 kN/m² = 0,55; sniegas 1,28 × 4,5 = 5,76 kN/m; L = 3,00 + 0,25 = 3,25 m; Wreq = 96 cm³, Ireq = 642 cm⁴ (S235); programos HEB120 rankinei apkrovai (S355): M 39 %, įlinkis 74 % |
| k1 | anga 2,5 m – vidinė laikanti x = 5 m (į ją remiasi lubų perdanga, krovinio plotis 5,0 m): programa siūlo plieninę siją, ne silpnesnę už rankinę | taip (M = 52,6 kNm; S235 ≥ HEB140 / IPE220, S355 ≥ HEB140 / IPE180) | taip: str-bigopen – HEB140 / IPE180 (M = 53,6 kNm) |  | sutampa | TK-605 | lubų perdanga 5,0 m × (4,7 g + 2,8 q) + mūras virš angos 0,50 × 0,205 × 18 = 1,85 kN/m; L = 2,50 + 0,25 = 2,75 m; Wreq = 224 cm³, Ireq = 1 279 cm⁴ (S235); programos HEB140 rankinei apkrovai (S355): M 60 %, įlinkis 85 % |
| k2 | lubų perdanga virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 960 cm | 960 cm | 0 | sutampa |  | atramos – tik išorinės sienos: y kryptimi 1000 − 40 = 960 cm, x – 1660 − 40 = 1620 cm; trumpesnė 960 > 720 → 1 laukas (radinys) |
| k2 | lubų perdanga virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k2 | lubų perdanga virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k2 | lubų perdanga virš 1 a.: slabsD laukų skaičius (= radinių) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k2 | lubų perdanga virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k2 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 53,2 m | 53,2 m | 0 | sutampa |  | išorinės 53,2 m; 12 cm pertvaros – nelaikančios |
| k2 | 1 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | išorinės 53,2 m; 12 cm pertvaros – nelaikančios |
| k2 | PAM-01 juostiniai pamatai | 53,2 m | 53,2 m | 0 | sutampa |  | 2 × (16,6 + 10,0) = 53,2 m (vidinių laikančių nėra) |
| k2 | b) sija 1: sija HEB450 (laisvas 9,6 m, L = 9,8 m, krovinio plotis 5,53 m) – ar ne silpnesnė už rankinį HEB | HEB450 (171 kg/m) | HEB450 (171 kg/m) |  | sutampa | TK-602 | qd = 60,5 kN/m, M = 726,6 kNm, Wreq = 3 092 cm³ (HEB450 – 78 %), Ireq(L/250) = 62 902 cm⁴ (79 %); lengviausias tinkamas – IPE600; S235 – tinka (min. HEB450); S355 – tinka (min. HEB450, M 51 %, įlinkis 79 %) |
| k2 | b) sija 2: sija HEB450 (laisvas 9,6 m, L = 9,8 m, krovinio plotis 5,53 m) – ar ne silpnesnė už rankinį HEB | HEB450 (171 kg/m) | HEB450 (171 kg/m) |  | sutampa | TK-602 | qd = 60,5 kN/m, M = 726,6 kNm, Wreq = 3 092 cm³ (HEB450 – 78 %), Ireq(L/250) = 62 902 cm⁴ (79 %); lengviausias tinkamas – IPE600; S235 – tinka (min. HEB450); S355 – tinka (min. HEB450, M 51 %, įlinkis 79 %) |
| k2 | c) sija su kolonomis 1: sija HEB200 (laisvas 16,2 m, L = 4,15 m, krovinio plotis 5 m) – ar ne silpnesnė už rankinį HEB | HEB200 (61,3 kg/m) | HEB200 (61,3 kg/m) |  | sutampa | TK-602 | qd = 53,5 kN/m, M = 115,3 kNm, Wreq = 490 cm³ (HEB200 – 76 %), Ireq(L/250) = 4 221 cm⁴ (74 %); lengviausias tinkamas – IPE300; S235 – tinka (min. HEB200); S355 – tinka (min. HEB200, M 51 %, įlinkis 74 %) |
| k2 | c) sija su kolonomis 1: kolona 1 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 251,5 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 251,5 kN |  | sutampa | TK-603 | reakcija 1,143 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k2 | c) sija su kolonomis 1: kolona 2 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 248,4 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 248,4 kN |  | sutampa | TK-603 | reakcija 1,143 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k2 | c) sija su kolonomis 1: kolona 3 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 251,5 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 251,5 kN |  | sutampa | TK-603 | reakcija 1,143 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k3 | lubų perdanga virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 1 160 cm | 1 160 cm | 0 | sutampa |  | kampo kvadratas (x < 6 m, y < 7 m): x kryptimi 1300 − 40 = 1260, y – 1200 − 40 = 1160 cm (pertvara y = 7 m nelaiko) → 1160 > 720 → 1 laukas; pagrindinė dalis x > 6 m: 700 − 40 = 660 cm (kita kryptis 1260 → „Nepatikrinta“); sparnas: 600 − 40 = 560 cm |
| k3 | lubų perdanga virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k3 | lubų perdanga virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k3 | lubų perdanga virš 1 a.: slabsD laukų skaičius (= radinių) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k3 | lubų perdanga virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | true | true |  | sutampa |  |  |
| k3 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 50 m | 50 m | 0 | sutampa |  | išorinės 50,0 m (6 atkarpos); kampo pertvara 12 cm – nelaikanti |
| k3 | 1 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | išorinės 50,0 m (6 atkarpos); kampo pertvara 12 cm – nelaikanti |
| k3 | PAM-01 juostiniai pamatai | 50 m | 50 m | 0 | sutampa |  | L perimetras = gaubiančiojo stačiakampio 2 × (13 + 12) = 50,0 m |
| k3 | b) sija 1: sija HEB360 (laisvas 6,6 m, L = 6,8 m, krovinio plotis 6,5 m) – ar ne silpnesnė už rankinį HEB | HEB300 (117 kg/m) | HEB360 (142 kg/m) |  | sutampa | TK-602 | qd = 70,4 kN/m, M = 407 kNm, Wreq = 1 732 cm³ (HEB360 – 65 %), Ireq(L/250) = 24 440 cm⁴ (57 %); lengviausias tinkamas – IPE500; S235 – tinka (min. HEB300); S355 – tinka (min. HEB300, M 43 %, įlinkis 57 %) |
| k3 | c) sija su kolonomis 1: sija HEB240 (laisvas 12,6 m, L = 4,3 m, krovinio plotis 6 m) – ar ne silpnesnė už rankinį HEB | HEB200 (61,3 kg/m) | HEB240 (83,2 kg/m) |  | sutampa | TK-602 | qd = 64,4 kN/m, M = 148,8 kNm, Wreq = 633 cm³ (HEB240 – 60 %), Ireq(L/250) = 5 647 cm⁴ (50 %); lengviausias tinkamas – IPE300; S235 – tinka (min. HEB200); S355 – tinka (min. HEB200, M 40 %, įlinkis 50 %) |
| k3 | c) sija su kolonomis 1: kolona 1 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 301,5 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 301,5 kN |  | sutampa | TK-603 | reakcija 1,1 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k3 | c) sija su kolonomis 1: kolona 2 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 301,5 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 301,5 kN |  | sutampa | TK-603 | reakcija 1,1 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k4 | tarpaukštinė virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 660 cm | 660 cm | 0 | sutampa |  | tarpaukštinė: 1 a. laikančios – tik išorinės: 700 − 40 = 660 ≤ 720 (kita kryptis 960 → „Nepatikrinta“) |
| k4 | tarpaukštinė virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k4 | tarpaukštinė virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k4 | tarpaukštinė virš 1 a.: slabsD laukų skaičius (= radinių) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k4 | tarpaukštinė virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | true | true |  | sutampa |  |  |
| k4 | lubų perdanga virš 2 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 474 cm | 474 cm | 0 | sutampa |  | 2 a. lubos: 500 − 20 − 12/2 = 474 cm, kita kryptis 660 ≤ 720 |
| k4 | lubų perdanga virš 2 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k4 | lubų perdanga virš 2 a.: laukų virš ribos (radinių „Tarpatramis“) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k4 | lubų perdanga virš 2 a.: slabsD laukų skaičius (= radinių) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k4 | lubų perdanga virš 2 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k4 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 34 m | 34 m | 0 | sutampa |  | 1 a.: išorinės 34,0 m; pertvara x = 4,5 m – nelaikanti |
| k4 | 1 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | 1 a.: išorinės 34,0 m; pertvara x = 4,5 m – nelaikanti |
| k4 | 2 a.: išorinių (laikančių) sienų ilgis ašimis | 34 m | 34 m | 0 | sutampa |  | 2 a.: išorinės 34,0 + pažymėta wallProps.bearing 7,0 m |
| k4 | 2 a.: laikančių vidinių sienų ilgis | 7 m | 7 m | 0 | sutampa |  | 2 a.: išorinės 34,0 + pažymėta wallProps.bearing 7,0 m |
| k4 | PAM-01 juostiniai pamatai | 34 m | 34 m | 0 | sutampa |  | 1 a. išorinis perimetras 2 × (10 + 7) = 34,0 m (laikanti siena – tik 2 a.) |
| k4 | str-offset: „Laikanti siena be atramos apačioje“ (radinių skaičius) | 1 vnt. | 1 vnt. | 0 | sutampa |  | 2 a. laikanti siena 7,0 m (ašimis; tarp išorinių sienų paviršių 6,6 m) – po ja 1 a. tik pertvara x = 4,5 m (poslinkis 50 cm > 10 cm) |
| k4 | perduodančioji sija: nuolatinė linijinė apkrova gk (be savojo svorio) | 53,05 kN/m | 53,05 kN/m | 0 | sutampa | TK-604 | perduodančioji sija 1 a. po 2 a. siena: laisvas 6,60 m, L = 6,80 m; linijinė: siena 0,12 × 18 × 2,80 = 6,05 kN/m + 2 a. lubos 5,0 m × (4,7 g + 2,8 q) + 1 a. perdanga 5,0 m (programos prielaida – klojama trumpesne x kryptimi į siją) |
| k4 | perduodančioji sija: kintamoji linijinė apkrova qk | 28 kN/m | 28 kN/m | 0 | sutampa | TK-604 | perduodančioji sija 1 a. po 2 a. siena: laisvas 6,60 m, L = 6,80 m; linijinė: siena 0,12 × 18 × 2,80 = 6,05 kN/m + 2 a. lubos 5,0 m × (4,7 g + 2,8 q) + 1 a. perdanga 5,0 m (programos prielaida – klojama trumpesne x kryptimi į siją) |
| k4 | perduodančioji sija: sija HEB360 (laisvas 6,6 m, L = 6,8 m, krovinio plotis 5 m) – ar ne silpnesnė už rankinį HEB (S355) | HEB360 (142 kg/m) | HEB360 (142 kg/m) |  | sutampa | TK-604 | qd = 115,5 kN/m, M = 667,6 kNm, Wreq = 2 841 cm³ (HEB360 – 106 %), Ireq(L/250) = 40 182 cm⁴ (93 %); lengviausias tinkamas – IPE600; S235 – netinka (min. HEB400); S355 – tinka (min. HEB360, M 70 %, įlinkis 93 %) |
| k5 | be sijų: tarpaukštinė virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 960 cm | 960 cm | 0 | sutampa |  | tarpaukštinė be sijų: 960 > 720 → 1 laukas |
| k5 | be sijų: tarpaukštinė virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k5 | be sijų: tarpaukštinė virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k5 | be sijų: tarpaukštinė virš 1 a.: slabsD laukų skaičius (= radinių) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k5 | be sijų: tarpaukštinė virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k5 | be sijų: lubų perdanga virš 2 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 960 cm | 960 cm | 0 | sutampa |  | 2 a. lubos be sijų: 960 > 720 → 1 laukas |
| k5 | be sijų: lubų perdanga virš 2 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k5 | be sijų: lubų perdanga virš 2 a.: laukų virš ribos (radinių „Tarpatramis“) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k5 | be sijų: lubų perdanga virš 2 a.: slabsD laukų skaičius (= radinių) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k5 | be sijų: lubų perdanga virš 2 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k5 | su sijomis: tarpaukštinė virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 470 cm | 470 cm | 0 | sutampa |  | su sija HEB200 ties y = 5 m: 500 − 20 − 200/2/10 = 470 cm ≤ 720; kita kryptis 1160 → „Nepatikrinta“ |
| k5 | su sijomis: tarpaukštinė virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k5 | su sijomis: tarpaukštinė virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k5 | su sijomis: tarpaukštinė virš 1 a.: slabsD laukų skaičius (= radinių) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k5 | su sijomis: tarpaukštinė virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | true | true |  | sutampa |  |  |
| k5 | su sijomis: lubų perdanga virš 2 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 470 cm | 470 cm | 0 | sutampa |  | su sija HEB200 ties y = 5 m: 470 cm ≤ 720; kita kryptis 1160 → „Nepatikrinta“ |
| k5 | su sijomis: lubų perdanga virš 2 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k5 | su sijomis: lubų perdanga virš 2 a.: laukų virš ribos (radinių „Tarpatramis“) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k5 | su sijomis: lubų perdanga virš 2 a.: slabsD laukų skaičius (= radinių) | 0 vnt. | 0 vnt. | 0 | sutampa |  |  |
| k5 | su sijomis: lubų perdanga virš 2 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | true | true |  | sutampa |  |  |
| k5 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 44 m | 44 m | 0 | sutampa |  | išorinės 44,0 m |
| k5 | 1 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | išorinės 44,0 m |
| k5 | 2 a.: išorinių (laikančių) sienų ilgis ašimis | 44 m | 44 m | 0 | sutampa |  | išorinės 44,0 m |
| k5 | 2 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | išorinės 44,0 m |
| k5 | PAM-01 juostiniai pamatai | 44 m | 44 m | 0 | sutampa |  | 2 × (12 + 10) = 44,0 m |
| k5 | pritaikyta sija S-1 (1 a.): sija HEB200 (laisvas 11,6 m, L = 3,97 m, krovinio plotis 5 m) – ar ne silpnesnė už rankinį HEB | HEB180 (51,2 kg/m) | HEB200 (61,3 kg/m) |  | sutampa |  | qd = 53,5 kN/m, M = 105,5 kNm, Wreq = 449 cm³ (HEB200 – 70 %), Ireq(L/250) = 3 695 cm⁴ (65 %); lengviausias tinkamas – IPE270; S235 – tinka (min. HEB180); S355 – tinka (min. HEB180, M 46 %, įlinkis 65 %) |
| k5 | SIJ-01 S-1: ilgis (laisvas 11,6 + 2 × 0,20 m atramos) | 12 m | 12 m | 0 | sutampa |  |  |
| k5 | SIJ-01 S-1: kg/m (daugiklis × 61,3) | 61,3 kg/m | 61,3 kg/m | 0 | sutampa |  |  |
| k5 | pritaikyta sija S-2 (2 a.): sija HEB200 (laisvas 11,6 m, L = 3,97 m, krovinio plotis 5 m) – ar ne silpnesnė už rankinį HEB | HEB180 (51,2 kg/m) | HEB200 (61,3 kg/m) |  | sutampa |  | qd = 53,5 kN/m, M = 105,5 kNm, Wreq = 449 cm³ (HEB200 – 70 %), Ireq(L/250) = 3 695 cm⁴ (65 %); lengviausias tinkamas – IPE270; S235 – tinka (min. HEB180); S355 – tinka (min. HEB180, M 46 %, įlinkis 65 %) |
| k5 | SIJ-01 S-2: ilgis (laisvas 11,6 + 2 × 0,20 m atramos) | 12 m | 12 m | 0 | sutampa |  |  |
| k5 | SIJ-01 S-2: kg/m (daugiklis × 61,3) | 61,3 kg/m | 61,3 kg/m | 0 | sutampa |  |  |
| k5 | KOL-01 1 a.: kainos daugiklis = profilio masė ÷ 14,7 kg/m (□100×100×5) | 1,51  | 1,51  | 0 | sutampa | TK-603 | SHS120: 22.2 kg/m (EN 10210-2) |
| k5 | KOL-01 1 a.: kolonų (fizinių vietų) skaičius | 2 vnt. | 2 vnt. | 0 | sutampa | TK-601 | kiekvienoje vietoje – viena kolona per aukštą (žemesniame aukšte kolona tęsiasi po aukštesnio aukšto sija ir kartu laiko žemesniojo siją) |
| k5 | 1 a. kolona 1: N_Ed (2 sijos + savasis svoris) | 462,91 kN | 462,94 kN | 0,01 | sutampa | TK-603 | Σ sijų atramų reakcijų toje vietoje šiame ir aukštesniame aukšte (tolydžios sijos koeficientas × qd × vid. gretimų tarpatramių) + kolonų savasis svoris |
| k5 | 1 a. kolona 1 (SHS120): rankinė N_Ed ≤ N_b,Rd | 462,9 kN (□100×100×5: 335 kN S235 / 418 kN S355) | SHS120: N_b,Rd 740 kN (S355) |  | sutampa | TK-603 | S355: λ̄ = 0,892, χ = 0,739; S235 – 554 kN; rankinis: □120×120×6,3 ar didesnė, kai N_Ed > 418 kN |
| k5 | 1 a. kolona 2: N_Ed (2 sijos + savasis svoris) | 462,91 kN | 462,94 kN | 0,01 | sutampa | TK-603 | Σ sijų atramų reakcijų toje vietoje šiame ir aukštesniame aukšte (tolydžios sijos koeficientas × qd × vid. gretimų tarpatramių) + kolonų savasis svoris |
| k5 | 1 a. kolona 2 (SHS120): rankinė N_Ed ≤ N_b,Rd | 462,9 kN (□100×100×5: 335 kN S235 / 418 kN S355) | SHS120: N_b,Rd 740 kN (S355) |  | sutampa | TK-603 | S355: λ̄ = 0,892, χ = 0,739; S235 – 554 kN; rankinis: □120×120×6,3 ar didesnė, kai N_Ed > 418 kN |
| k5 | KOL-01 2 a.: kainos daugiklis = profilio masė ÷ 14,7 kg/m (□100×100×5) | 1  | 1  | 0 | sutampa | TK-603 | SHS100: 14.7 kg/m (EN 10210-2) |
| k5 | KOL-01 2 a.: kolonų (fizinių vietų) skaičius | 2 vnt. | 2 vnt. | 0 | sutampa | TK-601 | kiekvienoje vietoje – viena kolona per aukštą (žemesniame aukšte kolona tęsiasi po aukštesnio aukšto sija ir kartu laiko žemesniojo siją) |
| k5 | 2 a. kolona 1: N_Ed (1 sija + savasis svoris) | 231,16 kN | 231,16 kN | 0 | sutampa | TK-603 | Σ sijų atramų reakcijų toje vietoje šiame ir aukštesniame aukšte (tolydžios sijos koeficientas × qd × vid. gretimų tarpatramių) + kolonų savasis svoris |
| k5 | 2 a. kolona 1 (SHS100): rankinė N_Ed ≤ N_b,Rd | 231,2 kN (□100×100×5: 335 kN S235 / 418 kN S355) | SHS100: N_b,Rd 418 kN (S355) |  | sutampa | TK-603 | S355: λ̄ = 1,051, χ = 0,63; S235 – 335 kN; rankinis: □120×120×6,3 ar didesnė, kai N_Ed > 418 kN |
| k5 | 2 a. kolona 2: N_Ed (1 sija + savasis svoris) | 231,16 kN | 231,16 kN | 0 | sutampa | TK-603 | Σ sijų atramų reakcijų toje vietoje šiame ir aukštesniame aukšte (tolydžios sijos koeficientas × qd × vid. gretimų tarpatramių) + kolonų savasis svoris |
| k5 | 2 a. kolona 2 (SHS100): rankinė N_Ed ≤ N_b,Rd | 231,2 kN (□100×100×5: 335 kN S235 / 418 kN S355) | SHS100: N_b,Rd 418 kN (S355) |  | sutampa | TK-603 | S355: λ̄ = 1,051, χ = 0,63; S235 – 335 kN; rankinis: □120×120×6,3 ar didesnė, kai N_Ed > 418 kN |
| k6 | lubų perdanga virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 424 cm | 424 cm | 0 | sutampa |  | PER-02, konstrukcinis 300 − 80 = 220 mm → eilutė 200 mm, riba 400 cm; kairysis ir dešinysis laukai 450 − 20 − 6 = 424 > 400 → 2 laukai (atskirti laikančia siena) |
| k6 | lubų perdanga virš 1 a.: lentelės riba (PER-02, 220 mm) | 400 cm | 400 cm | 0 | sutampa |  |  |
| k6 | lubų perdanga virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 2 vnt. | 2 vnt. | 0 | sutampa |  |  |
| k6 | lubų perdanga virš 1 a.: slabsD laukų skaičius (= radinių) | 2 vnt. | 2 vnt. | 0 | sutampa |  |  |
| k6 | lubų perdanga virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k6 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 30 m | 30 m | 0 | sutampa |  | išorinės 30,0 m + senas p.bearing → wallProps 6,0 m (12 cm siena laikoma laikančia) |
| k6 | 1 a.: laikančių vidinių sienų ilgis | 6 m | 6 m | 0 | sutampa |  | išorinės 30,0 m + senas p.bearing → wallProps 6,0 m (12 cm siena laikoma laikančia) |
| k6 | PAM-01 juostiniai pamatai | 35,6 m | 35,6 m | 0 | sutampa |  | 2 × (9 + 6) = 30,0 + laikanti vidinė laisvas ilgis 6,0 − 2 × 0,20 = 5,6 m (TK-101) = 35,6 m |
| k6 | b) sija 1: sija HEB200 (laisvas 4,24 m, L = 4,44 m, krovinio plotis 3 m) – ar ne silpnesnė už rankinį HEB | HEB140 (33,7 kg/m) | HEB200 (61,3 kg/m) |  | sutampa | TK-602 | qd = 16,1 kN/m, M = 39,7 kNm, Wreq = 169 cm³ (HEB200 – 26 %), Ireq(L/250) = 1 506 cm⁴ (26 %); lengviausias tinkamas – IPE200; S235 – tinka (min. HEB140); S355 – tinka (min. HEB140, M 17 %, įlinkis 26 %) |
| k6 | c) sija su kolonomis 1: sija HEB160 (laisvas 5,6 m, L = 2,9 m, krovinio plotis 2,25 m) – ar ne silpnesnė už rankinį HEB | HEB100 (20,4 kg/m) | HEB160 (42,6 kg/m) |  | sutampa | TK-602 | qd = 12 kN/m, M = 12,7 kNm, Wreq = 54 cm³ (HEB160 – 15 %), Ireq(L/250) = 314 cm⁴ (13 %); lengviausias tinkamas – IPE160; S235 – tinka (min. HEB100); S355 – tinka (min. HEB100, M 10 %, įlinkis 13 %) |
| k6 | c) sija su kolonomis 1: kolona 1 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 44,2 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 44,2 kN |  | sutampa | TK-603 | reakcija 1,25 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k6 | b) sija 1: sija HEB200 (laisvas 4,24 m, L = 4,44 m, krovinio plotis 3 m) – ar ne silpnesnė už rankinį HEB | HEB140 (33,7 kg/m) | HEB200 (61,3 kg/m) |  | sutampa | TK-602 | qd = 16,1 kN/m, M = 39,7 kNm, Wreq = 169 cm³ (HEB200 – 26 %), Ireq(L/250) = 1 506 cm⁴ (26 %); lengviausias tinkamas – IPE200; S235 – tinka (min. HEB140); S355 – tinka (min. HEB140, M 17 %, įlinkis 26 %) |
| k6 | c) sija su kolonomis 1: sija HEB160 (laisvas 5,6 m, L = 2,9 m, krovinio plotis 2,25 m) – ar ne silpnesnė už rankinį HEB | HEB100 (20,4 kg/m) | HEB160 (42,6 kg/m) |  | sutampa | TK-602 | qd = 12 kN/m, M = 12,7 kNm, Wreq = 54 cm³ (HEB160 – 15 %), Ireq(L/250) = 314 cm⁴ (13 %); lengviausias tinkamas – IPE160; S235 – tinka (min. HEB100); S355 – tinka (min. HEB100, M 10 %, įlinkis 13 %) |
| k6 | c) sija su kolonomis 1: kolona 1 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 44,2 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 44,2 kN |  | sutampa | TK-603 | reakcija 1,25 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k7 | plokščio stogo plokštė virš 1 a.: didžiausias laisvas tarpatramis (tarp paviršių, trumpesne kryptimi) | 760 cm | 760 cm | 0 | sutampa |  | plokščio stogo plokštė (programa – PER-01 eilutės): y kryptimi 800 − 40 = 760 > 720 → 1 laukas (pertvara nelaiko) |
| k7 | plokščio stogo plokštė virš 1 a.: lentelės riba (PER-01, 220 mm) | 720 cm | 720 cm | 0 | sutampa |  |  |
| k7 | plokščio stogo plokštė virš 1 a.: laukų virš ribos (radinių „Tarpatramis“) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k7 | plokščio stogo plokštė virš 1 a.: slabsD laukų skaičius (= radinių) | 1 vnt. | 1 vnt. | 0 | sutampa |  |  |
| k7 | plokščio stogo plokštė virš 1 a.: „Nepatikrinta: klojimo kryptis“ (trumpesnė ≤ ribos, kita > ribos) | false | false |  | sutampa |  |  |
| k7 | 1 a.: išorinių (laikančių) sienų ilgis ašimis | 40 m | 40 m | 0 | sutampa |  | išorinės 40,0 m; pertvara – nelaikanti |
| k7 | 1 a.: laikančių vidinių sienų ilgis | 0 m | 0 m | 0 | sutampa |  | išorinės 40,0 m; pertvara – nelaikanti |
| k7 | PAM-01 juostiniai pamatai | 40 m | 40 m | 0 | sutampa |  | 2 × (12 + 8) = 40,0 m |
| k7 | b) sija 1: sija HEB360 (laisvas 7,6 m, L = 7,8 m, krovinio plotis 6 m) – ar ne silpnesnė už rankinį HEB | HEB340 (134 kg/m) | HEB360 (142 kg/m) |  | sutampa | TK-602 | qd = 66,1 kN/m, M = 502,3 kNm, Wreq = 2 138 cm³ (HEB360 – 80 %), Ireq(L/250) = 35 363 cm⁴ (82 %); lengviausias tinkamas – IPE500; S235 – tinka (min. HEB340); S355 – tinka (min. HEB340, M 53 %, įlinkis 82 %) |
| k7 | c) sija su kolonomis 1: sija HEB200 (laisvas 11,6 m, L = 3,97 m, krovinio plotis 4 m) – ar ne silpnesnė už rankinį HEB | HEB180 (51,2 kg/m) | HEB200 (61,3 kg/m) |  | sutampa | TK-602 | qd = 43,6 kN/m, M = 85,9 kNm, Wreq = 365 cm³ (HEB200 – 57 %), Ireq(L/250) = 3 077 cm⁴ (54 %); lengviausias tinkamas – IPE240; S235 – tinka (min. HEB180); S355 – tinka (min. HEB180, M 38 %, įlinkis 54 %) |
| k7 | c) sija su kolonomis 1: kolona 1 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 188,3 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 188,3 kN |  | sutampa | TK-603 | reakcija 1,1 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| k7 | c) sija su kolonomis 1: kolona 2 (SHS100) – rankinė N_Ed ≤ N_b,Rd | 188,3 kN | SHS100: N_b,Rd 418 kN (S355); programos N_Ed 188,3 kN |  | sutampa | TK-603 | reakcija 1,1 × qd × vid. tarpatramis + savasis 0,6 kN; S355 λ̄ = 1,051, χ = 0,63; S235 – 335 kN |
| lentelė | HEB160: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 42.6 kg/m, 160 mm | 42.6 kg/m, 160 mm |  | sutampa |  |  |
| lentelė | HEB200: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 61.3 kg/m, 200 mm | 61.3 kg/m, 200 mm |  | sutampa |  |  |
| lentelė | HEB240: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 83.2 kg/m, 240 mm | 83.2 kg/m, 240 mm |  | sutampa |  |  |
| lentelė | HEB300: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 117 kg/m, 300 mm | 117 kg/m, 300 mm |  | sutampa |  |  |
| lentelė | HEB360: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 142 kg/m, 360 mm | 142 kg/m, 360 mm |  | sutampa |  |  |
| lentelė | HEB400: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 155 kg/m, 400 mm | 155 kg/m, 400 mm |  | sutampa |  |  |
| lentelė | HEB450: kg/m ir h (lt-konstrukcijos.json = EN 10365) | 171 kg/m, 450 mm | 171 kg/m, 450 mm |  | sutampa |  |  |
| lentelė | HEB160: tipinis tarpatramis 3,4 m, krovinio plotis 5 m | min. HEB180 | HEB160 |  | žinomas radinys | TK-606 | M 104 %, įlinkis L/250 110 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB200: tipinis tarpatramis 4,5 m, krovinio plotis 5 m | min. HEB220 | HEB200 |  | žinomas radinys | TK-606 | M 98 %, įlinkis L/250 108 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB240: tipinis tarpatramis 5,7 m, krovinio plotis 5 m | min. HEB260 | HEB240 |  | žinomas radinys | TK-606 | M 95 %, įlinkis L/250 108 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB300: tipinis tarpatramis 7,4 m, krovinio plotis 5 m | min. HEB320 | HEB300 |  | žinomas radinys | TK-606 | M 89 %, įlinkis L/250 104 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB360: tipinis tarpatramis 8,9 m, krovinio plotis 5 m | min. HEB400 | HEB360 |  | žinomas radinys | TK-606 | M 90 %, įlinkis L/250 105 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB400: tipinis tarpatramis 9,8 m, krovinio plotis 5 m | min. HEB450 | HEB400 |  | žinomas radinys | TK-606 | M 90 %, įlinkis L/250 105 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | HEB450: tipinis tarpatramis 10,9 m, krovinio plotis 5 m | min. HEB500 | HEB450 |  | žinomas radinys | TK-606 | M 91 %, įlinkis L/250 104 % (S235, 7,5 kN/m² + savasis svoris, L = laisvas + 0,20 m) |
| lentelė | PER-02 200 mm, 4,0 m: C24 50×200 kas 40 cm – wfin ≤ L/300 | ≤ 100 % | 134 % (q 2,5) / 116 % (q 2,0) |  | žinomas radinys | TK-608 | σ = 12,9 ≤ 16,2 MPa (79 %); wfin = 18,3 mm > L/300 = 13,7 mm (kdef 0,6, ψ2 0,3) |
| k7 | plokščio stogo plokštė 220 mm (sąmatoje – monolitinė g/b, armatūra 90 kg/m³): tarpatramio riba | 425,13 cm | 720 cm | 69,36 | žinomas radinys | TK-607 | LST EN 1992-1-1 7.4.2: C25/30, ρ = 0,4 %, K = 1,0 (vienkryptė, laisvai atremta), d = 190 mm → l/d = 22,4 → 4,25 m; programa ima kanalinių plokščių eilutę 7,2 m |

## Sijos (rankinis skaičiavimas)

| Namas | Sija | Programa | Laisvas, m | L, m | Krovinio plotis, m | qd, kN/m | M, kNm | Wreq, cm³ | Ireq, cm⁴ | Min. HEB (S235) | Lengviausias | Programos profilis tinka S235 / S355 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| k2 | b) sija 1 | HEB450 | 9,6 | 9,8 | 5,53 | 60,5 | 726,6 | 3 092 | 62 902 | HEB450 | IPE600 | taip / taip (M 78 %, įlinkis 79 %) |
| k2 | b) sija 2 | HEB450 | 9,6 | 9,8 | 5,53 | 60,5 | 726,6 | 3 092 | 62 902 | HEB450 | IPE600 | taip / taip (M 78 %, įlinkis 79 %) |
| k2 | c) sija su kolonomis 1 | HEB200 | 16,2 | 4,15 | 5 | 53,5 | 115,3 | 490 | 4 221 | HEB200 | IPE300 | taip / taip (M 76 %, įlinkis 74 %) |
| k3 | b) sija 1 | HEB360 | 6,6 | 6,8 | 6,5 | 70,4 | 407 | 1 732 | 24 440 | HEB300 | IPE500 | taip / taip (M 65 %, įlinkis 57 %) |
| k3 | c) sija su kolonomis 1 | HEB240 | 12,6 | 4,3 | 6 | 64,4 | 148,8 | 633 | 5 647 | HEB200 | IPE300 | taip / taip (M 60 %, įlinkis 50 %) |
| k4 | perduodančioji sija | HEB360 | 6,6 | 6,8 | 5 | 115,5 | 667,6 | 2 841 | 40 182 | HEB400 | IPE600 | NE / taip (M 106 %, įlinkis 93 %) |
| k5 | pritaikyta sija S-1 (1 a.) | HEB200 | 11,6 | 3,97 | 5 | 53,5 | 105,5 | 449 | 3 695 | HEB180 | IPE270 | taip / taip (M 70 %, įlinkis 65 %) |
| k5 | pritaikyta sija S-2 (2 a.) | HEB200 | 11,6 | 3,97 | 5 | 53,5 | 105,5 | 449 | 3 695 | HEB180 | IPE270 | taip / taip (M 70 %, įlinkis 65 %) |
| k6 | b) sija 1 | HEB200 | 4,24 | 4,44 | 3 | 16,1 | 39,7 | 169 | 1 506 | HEB140 | IPE200 | taip / taip (M 26 %, įlinkis 26 %) |
| k6 | c) sija su kolonomis 1 | HEB160 | 5,6 | 2,9 | 2,25 | 12 | 12,7 | 54 | 314 | HEB100 | IPE160 | taip / taip (M 15 %, įlinkis 13 %) |
| k6 | b) sija 1 | HEB200 | 4,24 | 4,44 | 3 | 16,1 | 39,7 | 169 | 1 506 | HEB140 | IPE200 | taip / taip (M 26 %, įlinkis 26 %) |
| k6 | c) sija su kolonomis 1 | HEB160 | 5,6 | 2,9 | 2,25 | 12 | 12,7 | 54 | 314 | HEB100 | IPE160 | taip / taip (M 15 %, įlinkis 13 %) |
| k7 | b) sija 1 | HEB360 | 7,6 | 7,8 | 6 | 66,1 | 502,3 | 2 138 | 35 363 | HEB340 | IPE500 | taip / taip (M 80 %, įlinkis 82 %) |
| k7 | c) sija su kolonomis 1 | HEB200 | 11,6 | 3,97 | 4 | 43,6 | 85,9 | 365 | 3 077 | HEB180 | IPE240 | taip / taip (M 57 %, įlinkis 54 %) |
