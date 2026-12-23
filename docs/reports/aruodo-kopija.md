# Aruodo kopija – matuoklis (KOKYBĖ)

commit 57b1c7b7 · 2026-12-23 19:04 UTC · specifikacijos `origin/darbas/fable-b docs/aruodas/namai (FABLE-B, 10 namų)` · `node tests/kokybe-aruodo-kopija.js`

Savininko taisyklė: ≥ 95 % paspaudimų duoda tokį pat namą (±10 cm: kambariai, aukštai, lubų aukščiai, laiptai, angos, stogas); neįmanomas dalykas – 1 paspaudimas = 100 klaidų. Procentas = geri / (geri + blogi + 100 × neįmanomi).

**Iš viso: 25.3 %** (geri 1136, blogi 158, neįmanomi 32) – ❌ riba 95 %

| Namas | % | Paspaudimų | Geri | Blogi | Neįmanomi | Kas krenta |
|---|---|---|---|---|---|---|
| 01-split-level – Pusės aukšto lygių namas (split-level) su garažu apatiniame pusaukštyje | **7.7 %** | 181 | 129 | 37 | 15 | 1 a.: laiptai stairs-straight (4) – nuokrypis 63 cm (padėta 730; 760, pasukta 0°); 1 a.: laiptai stairs-straight (4) – nuokrypis 128 cm (padėta 650; 820, pasukta 0°); NEĮMANOMA: 2 a.: kambarys „Miegamasis 1“ (stačiakampis) (4) – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m², grindys 310 ≠ 140 cm; NEĮMANOMA: 2 a.: kambarys „Miegamasis 2“ (stačiakampis) (2) – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m², grindys 310 ≠ 140 cm; NEĮMANOMA: 2 a.: kambarys „Koridorius“ (stačiakampis) (3) – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m², grindys 310 ≠ 140 cm; NEĮMANOMA: 2 a.: kambarys „Vonia“ (stačiakampis) (3) – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų n |
| 02-L-istriza – L formos vienaaukštis su 45° nupjautu vidiniu kampu ir terasa kampe | **96.1 %** | 102 | 98 | 4 | 0 | Stogas: gable, 35° (4) – tipas gable, nuolydis 35° / 35°, karnizas 60 / 60 cm, kraigas y / x |
| 03-mansarda-stoglangiai – Namas su mansarda: stoglangiai, du stogo langai su iškyša ir frontonų langai | **95.4 %** | 109 | 104 | 5 | 0 | 1 a.: laiptai stairs-u-winder (4) – nuokrypis 15 cm (padėta 125; 700, pasukta 0°); 2 a.: langas 90×140 ties (1100; 725) (1) – anga nesukurta |
| 04-antra-sviesa – Dviaukštis su antra šviesa: dvigubo aukščio svetainė, galerija ir 5,6 m aukščio vitrina | **17.9 %** | 125 | 111 | 9 | 5 | 1 a.: laiptai stairs-l-winder (4) – nuokrypis 110 cm (padėta 220; 710, pasukta 90°); NEĮMANOMA: 1 a.: langas 400×560 ties (350; 0) (5) – vieta ±0 cm, plotis 400/400, aukštis 400/560, palangė 0/0; 2 a.: durys 70×210 ties (950; 500) (2) – anga nesukurta; 2 a.: langas 150×150 ties (1200; 200) (1) – anga nesukurta; 2 a.: langas 150×150 ties (950; 950) (1) – anga nesukurta; 2 a.: langas 60×90 ties (1200; 500) (1) – anga nesukurta |
| 05-ketursl-priestatas – Vienaaukštis keturšlaitis su žemesniu dvigubo garažo priestatu ir prieangiu ant kolonų | **96.2 %** | 105 | 101 | 4 | 0 | 1 a.: kambarys „Garažas 2 automobiliams“ (stačiakampis) (4) – kampų nuokrypis 25 cm, plotas 40.63 / 42.25 m² |
| 06-plokscias-konsoles – Modernus dviaukštis plokščiu stogu: 2 a. konsolė 2,5 m, kampiniai langai, stogo terasa | **11.6 %** | 143 | 120 | 14 | 9 | 1 a.: laiptai stairs-straight (4) – nuokrypis 80 cm (padėta 180; 750, pasukta 90°); NEĮMANOMA: 2 a.: kambarys „Miegamasis 1“ (stačiakampis) (3) – kambarys nesukurtas (programa atmetė); NEĮMANOMA: 2 a.: kambarys „Vonia 1“ (stačiakampis) (2) – kambarys nesukurtas (programa atmetė); NEĮMANOMA: 2 a.: kambarys „Vonia 2“ (stačiakampis) (1) – kambarys nesukurtas (programa atmetė); NEĮMANOMA: 2 a.: kambarys „Stogo terasa“ (stačiakampis) (3) – kambarys nesukurtas (programa atmetė); 2 a.: durys 70×210 ties (-100; 450) (4) – vieta ±190 cm, plotis 70/70, aukštis 210/210; 2 a.: langas 300×230 ties (-250; 225) (2) – anga nesukurta; 2 a.: langas 300×60 ties (25; 0) (1) – anga nesukurta; 2 a.: langas 240×150 ties (625; 0) (1) – anga nesukurta; 2 a.: langas 60×90 ties (-250; 575) (1) – anga nesukurta; 2 a.: langas 60×90 ties (-250; 800) (1) – anga nesukurta |
| 07-sublokuotas – Sublokuotas namas (kraštinis): 6,3 × 11 m, bendra siena su kaimynu, 2 aukštai ir terasa ant garažo | **23.4 %** | 100 | 93 | 4 | 3 | 1 a.: laiptai stairs-u-winder (4) – nuokrypis 27 cm (padėta 505; 165, pasukta 0°); NEĮMANOMA: 2 a.: kambarys „Terasa virš garažo priekio“ (stačiakampis) (3) – kambarys nesukurtas (programa atmetė) |
| 08-slaitas-cokolis – Namas šlaite: cokolinis aukštas su išėjimu į kiemą apačioje, įėjimas iš viršaus | **68.6 %** | 153 | 105 | 48 | 0 | 1 a.: kambarys „Vonia“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 9.00 / 10.00 m²; 1 a.: kambarys „WC“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 4.50 / 4.00 m²; 1 a.: kambarys „Drabužinė“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 4.50 / 4.00 m²; 0 a.: laiptai stairs-straight (4) – nuokrypis 211 cm (padėta 1080; 75, pasukta 90°); 0 a.: laiptų pataisa (pasukti / perkelti) (36) – po pataisos (1250; 195), 90°; 0 a.: langas 150×150 ties (0; 700) (1) – anga nesukurta; 0 a.: langas 150×150 ties (1300; 700) (1) – anga nesukurta |
| 09-medinis-verandos – Senas medinis namas: įstiklinta veranda priekyje, atvira veranda šone, pusvalminis stogas, palėpė | **94.0 %** | 117 | 110 | 7 | 0 | 1 a.: laiptai stairs-straight (4) – nuokrypis 40 cm (padėta 210; 625, pasukta 90°); Stogas: gable, 42° (3) – tipas gable, nuolydis 42° / 42°, karnizas 50 / 50 cm, kraigas x / y |
| 10-dvibutis – Dvibutis namas: du veidrodiniai 2 a. butai su atskirais įėjimais, laiptais ir garažais | **86.4 %** | 191 | 165 | 26 | 0 | 1 a.: kambarys „WC A“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 3.50 / 3.00 m²; 1 a.: kambarys „Katilinė A“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 3.50 / 4.00 m²; 1 a.: laiptai stairs-l-winder (4) – nuokrypis 30 cm (padėta 660; 330, pasukta 90°); 1 a.: laiptai stairs-l-winder (4) – nuokrypis 67 cm (padėta 940; 390, pasukta 90°); 1 a.: laiptų pataisa (pasukti / perkelti) (12) – po pataisos (920; 330), 0°; 2 a.: kambarys „Vonia B“ (stačiakampis) (2) – kampų nuokrypis 25 cm, plotas 7.88 / 8.75 m² |

## Žingsniai

### 01-split-level – Pusės aukšto lygių namas (split-level) su garažu apatiniame pusaukštyje

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 48.00 / 48.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 1 a.: kambarys „Holas su laiptais“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ✅ 1 a.: kambarys „Garažas“ (stačiakampis) – 5 pasp. – kampų nuokrypis 0 cm, plotas 48.00 / 48.00 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 4 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 1 a.: kambarys „Skalbykla“ (stačiakampis) – 4 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ❌ 1 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 63 cm (padėta 730; 760, pasukta 0°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 11 pasp. – po pataisos (740; 700), 0°
- ❌ 1 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 128 cm (padėta 650; 820, pasukta 0°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 23 pasp. – po pataisos (740; 900), 180°
- ✅ 1 a.: durys 100×210 ties (650; 1000) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (500; 800) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (650; 600) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 250×210 ties (1200; 0) – 3 pasp. – vieta ±0 cm, plotis 250/250, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1000; 600) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1200; 800) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: langas 240×150 ties (300; 0) – 5 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 300×230 ties (0; 300) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 150×150 ties (250; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 60×60 ties (1600; 800) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 60/60, palangė 150/150
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (2 kamb.) – 6 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 260 cm – 1 pasp. – aukštis 260 cm
- ⛔ 2 a.: kambarys „Miegamasis 1“ (stačiakampis) – 4 pasp. – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m², grindys 310 ≠ 140 cm
- ⛔ 2 a.: kambarys „Miegamasis 2“ (stačiakampis) – 2 pasp. – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m², grindys 310 ≠ 140 cm
- ⛔ 2 a.: kambarys „Koridorius“ (stačiakampis) – 3 pasp. – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m², grindys 310 ≠ 140 cm
- ⛔ 2 a.: kambarys „Vonia“ (stačiakampis) – 3 pasp. – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m², grindys 310 ≠ 140 cm
- ⛔ 2 a.: kambarys „Vaikų kambarys“ (stačiakampis) – 3 pasp. – grindų lygis -170 cm aukšto atžvilgiu – programoje galima tik 0…+150; kampų nuokrypis 0 cm, plotas 17.50 / 17.50 m², grindys 310 ≠ 140 cm
- ✅ 2 a.: kambarys „Tėvų miegamasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 36.00 / 36.00 m²
- ✅ 2 a.: kambarys „Tėvų vonia“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 10.00 / 10.00 m²
- ❌ 2 a.: kambarys „Drabužinė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 25 cm, plotas 11.00 / 10.00 m²
- ❌ 2 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 140 cm (padėta 610; 550, pasukta 90°)
- ❌ 2 a.: laiptų pataisa (pasukti / perkelti) – 20 pasp. – po pataisos (740; 550), 90°
- ✅ 2 a.: durys 80×210 ties (1000; 500) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (1400; 500) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (950; 650) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (1350; 650) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (600; 450) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (200; 450) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (1000; 0) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (1400; 0) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ❌ 2 a.: langas 150×150 ties (1600; 825) – 1 pasp. – anga nesukurta
- ✅ 2 a.: langas 60×90 ties (950; 1000) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 140/140
- ✅ 2 a.: langas 240×150 ties (400; 0) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ❌ 2 a.: langas 60×90 ties (0; 575) – 1 pasp. – anga nesukurta
- ✅ Stogas: gable, 25° – 3 pasp. – tipas gable, nuolydis 25° / 25°, karnizas 50 / 50 cm, kraigas x / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): dalies stogas gable 25° (5 kamb.), split-level, ramp

### 02-L-istriza – L formos vienaaukštis su 45° nupjautu vidiniu kampu ir terasa kampe

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 290 cm – 2 pasp. – aukštis 290 cm
- ✅ 1 a.: kambarys „Svetainė“ (5 kampų) – 8 pasp. – kampų nuokrypis 0 cm, plotas 40.88 / 40.88 m²
- ✅ 1 a.: kambarys „Virtuvė-valgomasis“ (5 kampų) – 7 pasp. – kampų nuokrypis 0 cm, plotas 34.88 / 34.88 m²
- ✅ 1 a.: kambarys „Prieškambaris“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 9.00 / 9.00 m²
- ✅ 1 a.: kambarys „Koridorius“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 13.50 / 13.50 m²
- ✅ 1 a.: kambarys „Miegamasis 1“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 13.50 / 13.50 m²
- ✅ 1 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.50 / 7.50 m²
- ✅ 1 a.: kambarys „Miegamasis 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ✅ 1 a.: kambarys „Vaikų kambarys“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ✅ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 2.25 / 2.25 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 2.25 / 2.25 m²
- ✅ 1 a.: kambarys „Terasa kampe“ (6 kampų) – 9 pasp. – kampų nuokrypis 0 cm, plotas 63.00 / 63.00 m²
- ✅ 1 a.: durys 180×210 ties (625; 525) – 4 pasp. – vieta ±1 cm, plotis 180/180, aukštis 210/210
- ✅ 1 a.: durys 100×210 ties (550; 750) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (700; 600) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (850; 750) – 3 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1000; 800) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1000; 1150) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1000; 1400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (925; 1500) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (625; 900) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (775; 900) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: langas 240×150 ties (350; 0) – 5 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 300×230 ties (0; 300) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 240×150 ties (1000; 0) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1300; 300) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1300; 825) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 60×90 ties (1300; 1175) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 140/140
- ✅ 1 a.: langas 150×150 ties (1300; 1500) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 90×140 ties (925; 1700) – 1 pasp. – vieta ±0 cm, plotis 90/90, aukštis 140/140, palangė 90/90
- ❌ Stogas: gable, 35° – 4 pasp. – tipas gable, nuolydis 35° / 35°, karnizas 60 / 60 cm, kraigas y / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): dalies stogas gable 35° (5 kamb.), diagonal-wall, valley

### 03-mansarda-stoglangiai – Namas su mansarda: stoglangiai, du stogo langai su iškyša ir frontonų langai

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 30.00 / 30.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 25.00 / 25.00 m²
- ✅ 1 a.: kambarys „Holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 1 a.: kambarys „Kabinetas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 14.00 / 14.00 m²
- ✅ 1 a.: kambarys „Dušas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.00 / 7.00 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.00 / 7.00 m²
- ❌ 1 a.: laiptai stairs-u-winder – 4 pasp. – nuokrypis 15 cm (padėta 125; 700, pasukta 0°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 5 pasp. – po pataisos (115; 700), 0°
- ✅ 1 a.: durys 100×210 ties (200; 900) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (200; 500) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (800; 500) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (400; 700) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (750; 600) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (750; 800) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: langas 240×150 ties (300; 0) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 300×230 ties (0; 250) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 150×150 ties (850; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1100; 250) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (575; 900) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 60×60 ties (1100; 600) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 60/60, palangė 150/150
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 260 cm – 1 pasp. – aukštis 260 cm
- ✅ 2 a.: kambarys „Miegamasis 1“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 2 a.: kambarys „Miegamasis 2“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 2 a.: kambarys „Holas 2 a.“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.50 / 16.50 m²
- ✅ 2 a.: kambarys „Drabužinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 4.00 / 4.00 m²
- ✅ 2 a.: kambarys „Vaikų kambarys“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.75 / 15.75 m²
- ✅ 2 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 2 a.: kambarys „Vaikų kambarys 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.25 / 12.25 m²
- ✅ 2 a.: durys 80×210 ties (250; 400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (850; 400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (550; 400) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (250; 550) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (600; 550) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (950; 550) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (0; 200) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (1100; 200) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 120×230 ties (0; 725) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 230/230, palangė 0/0
- ❌ 2 a.: langas 90×140 ties (1100; 725) – 1 pasp. – anga nesukurta
- ✅ Stogas: gable, 45° – 4 pasp. – tipas gable, nuolydis 45° / 45°, karnizas 60 / 60 cm, kraigas x / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): skylight, skylight, skylight, skylight, dormer, dormer, french-balcony

### 04-antra-sviesa – Dviaukštis su antra šviesa: dvigubo aukščio svetainė, galerija ir 5,6 m aukščio vitrina

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė (antra šviesa)“ (stačiakampis) – 4 pasp. – kampų nuokrypis 0 cm, plotas 42.00 / 42.00 m²
- ✅ 1 a.: kambarys „Virtuvė-valgomasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 30.00 / 30.00 m²
- ✅ 1 a.: kambarys „Holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.75 / 15.75 m²
- ✅ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.75 / 3.75 m²
- ✅ 1 a.: kambarys „Sandėliukas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 2.00 / 2.00 m²
- ✅ 1 a.: kambarys „Kabinetas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 17.50 / 17.50 m²
- ❌ 1 a.: laiptai stairs-l-winder – 4 pasp. – nuokrypis 110 cm (padėta 220; 710, pasukta 90°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 15 pasp. – po pataisos (120; 720), 90°
- ✅ 1 a.: durys 110×210 ties (250; 950) – 5 pasp. – vieta ±0 cm, plotis 110/110, aukštis 210/210
- ✅ 1 a.: durys 150×210 ties (225; 600) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (700; 300) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (450; 700) – 4 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (575; 800) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (700; 775) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ⛔ 1 a.: langas 400×560 ties (350; 0) – 5 pasp. – vieta ±0 cm, plotis 400/400, aukštis 400/560, palangė 0/0
- ✅ 1 a.: langas 300×230 ties (0; 300) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 240×150 ties (950; 0) – 2 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1200; 300) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (950; 950) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 90×140 ties (1200; 775) – 1 pasp. – vieta ±0 cm, plotis 90/90, aukštis 140/140, palangė 90/90
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 280 cm – 1 pasp. – aukštis 280 cm
- ✅ 2 a.: kambarys „Tuštuma virš svetainės“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 31.50 / 31.50 m²
- ✅ 2 a.: kambarys „Galerija“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 2 a.: kambarys „Miegamasis 1“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 2 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 5.00 / 5.00 m²
- ✅ 2 a.: kambarys „Drabužinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 5.00 / 5.00 m²
- ✅ 2 a.: kambarys „Miegamasis 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.75 / 15.75 m²
- ✅ 2 a.: kambarys „Koridorius“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 8.75 / 8.75 m²
- ✅ 2 a.: kambarys „Vaikų kambarys“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 17.50 / 17.50 m²
- ✅ 2 a.: durys 80×210 ties (700; 525) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (825; 400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ❌ 2 a.: durys 70×210 ties (950; 500) – 2 pasp. – anga nesukurta
- ✅ 2 a.: durys 80×210 ties (225; 600) – 1 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 120×210 ties (575; 600) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (700; 775) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (950; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ❌ 2 a.: langas 150×150 ties (1200; 200) – 1 pasp. – anga nesukurta
- ✅ 2 a.: langas 150×150 ties (0; 775) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ❌ 2 a.: langas 150×150 ties (950; 950) – 1 pasp. – anga nesukurta
- ❌ 2 a.: langas 60×90 ties (1200; 500) – 1 pasp. – anga nesukurta
- ✅ Stogas: shed, 12° – 5 pasp. – tipas shed, nuolydis 12° / 12°, karnizas 40 / 40 cm
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): double-height, gallery, chimney

### 05-ketursl-priestatas – Vienaaukštis keturšlaitis su žemesniu dvigubo garažo priestatu ir prieangiu ant kolonų

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 35.75 / 35.75 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 22.00 / 22.00 m²
- ✅ 1 a.: kambarys „Valgomasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 19.25 / 19.25 m²
- ✅ 1 a.: kambarys „Prieškambaris“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.50 / 7.50 m²
- ✅ 1 a.: kambarys „Koridorius“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.50 / 16.50 m²
- ✅ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ✅ 1 a.: kambarys „Miegamasis 1“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 1 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.00 / 10.00 m²
- ✅ 1 a.: kambarys „Miegamasis 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 18.00 / 18.00 m²
- ✅ 1 a.: kambarys „Sandėliukas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ❌ 1 a.: kambarys „Garažas 2 automobiliams“ (stačiakampis) – 4 pasp. – kampų nuokrypis 25 cm, plotas 40.63 / 42.25 m²
- ✅ 1 a.: durys 120×210 ties (150; 550) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 100×210 ties (0; 675) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (300; 625) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (850; 550) – 3 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (1225; 550) – 3 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (650; 275) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (1050; 275) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (500; 700) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (825; 700) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (1175; 700) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (75; 800) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (225; 800) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (150; 1000) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (1400; 625) – 3 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 500×210 ties (1725; 900) – 3 pasp. – vieta ±0 cm, plotis 500/500, aukštis 210/210
- ✅ 1 a.: langas 240×150 ties (0; 275) – 4 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (850; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 240×150 ties (1225; 0) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1400; 125) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (500; 1100) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 60×90 ties (825; 1100) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 140/140
- ✅ 1 a.: langas 150×150 ties (1175; 1100) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 60×60 ties (2050; 575) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 60/60, palangė 150/150
- ✅ Stogas: hip, 30° – 5 pasp. – tipas hip, nuolydis 30° / 30°, karnizas 70 / 70 cm, kraigas x / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): dalies stogas hip 30° (1 kamb.), bay, porch, garage-floor

### 06-plokscias-konsoles – Modernus dviaukštis plokščiu stogu: 2 a. konsolė 2,5 m, kampiniai langai, stogo terasa

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 300 cm – 2 pasp. – aukštis 300 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 48.00 / 48.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 24.00 / 24.00 m²
- ✅ 1 a.: kambarys „Holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ✅ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 4.50 / 4.50 m²
- ✅ 1 a.: kambarys „Techninė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.50 / 7.50 m²
- ✅ 1 a.: kambarys „Garažas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 28.00 / 28.00 m²
- ❌ 1 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 80 cm (padėta 180; 750, pasukta 90°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 11 pasp. – po pataisos (110; 750), 90°
- ✅ 1 a.: durys 110×210 ties (200; 900) – 5 pasp. – vieta ±0 cm, plotis 110/110, aukštis 210/210
- ✅ 1 a.: durys 150×210 ties (200; 600) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 210/210
- ✅ 1 a.: durys 250×210 ties (800; 300) – 3 pasp. – vieta ±0 cm, plotis 250/250, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (400; 750) – 5 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (675; 600) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (800; 750) – 3 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 300×210 ties (1000; 1300) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 210/210
- ✅ 1 a.: langas 500×250 ties (0; 300) – 5 pasp. – vieta ±0 cm, plotis 500/500, aukštis 250/250, palangė 0/0
- ✅ 1 a.: langas 400×250 ties (400; 0) – 4 pasp. – vieta ±0 cm, plotis 400/400, aukštis 250/250, palangė 0/0
- ✅ 1 a.: langas 300×60 ties (1000; 0) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 60/60, palangė 160/160
- ✅ 1 a.: langas 120×230 ties (1200; 300) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 230/230, palangė 0/0
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 290 cm – 1 pasp. – aukštis 290 cm
- ⛔ 2 a.: kambarys „Miegamasis 1“ (stačiakampis) – 3 pasp. – kambarys nesukurtas (programa atmetė)
- ⛔ 2 a.: kambarys „Vonia 1“ (stačiakampis) – 2 pasp. – kambarys nesukurtas (programa atmetė)
- ✅ 2 a.: kambarys „Drabužinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 6.25 / 6.25 m²
- ✅ 2 a.: kambarys „Koridorius“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 2 a.: kambarys „Vaikų 1“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.25 / 12.25 m²
- ✅ 2 a.: kambarys „Vaikų 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.25 / 12.25 m²
- ⛔ 2 a.: kambarys „Vonia 2“ (stačiakampis) – 1 pasp. – kambarys nesukurtas (programa atmetė)
- ✅ 2 a.: kambarys „Kabinetas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.00 / 15.00 m²
- ⛔ 2 a.: kambarys „Stogo terasa“ (stačiakampis) – 3 pasp. – kambarys nesukurtas (programa atmetė)
- ✅ 2 a.: durys 80×210 ties (300; 225) – 4 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (450; 175) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (450; 525) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (175; 450) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ❌ 2 a.: durys 70×210 ties (-100; 450) – 4 pasp. – vieta ±190 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 100×210 ties (375; 700) – 4 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (50; 800) – 5 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 90×210 ties (800; 175) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ❌ 2 a.: langas 300×230 ties (-250; 225) – 2 pasp. – anga nesukurta
- ❌ 2 a.: langas 300×60 ties (25; 0) – 1 pasp. – anga nesukurta
- ❌ 2 a.: langas 240×150 ties (625; 0) – 1 pasp. – anga nesukurta
- ✅ 2 a.: langas 400×150 ties (425; 900) – 4 pasp. – vieta ±0 cm, plotis 400/400, aukštis 150/150, palangė 85/85
- ❌ 2 a.: langas 60×90 ties (-250; 575) – 1 pasp. – anga nesukurta
- ❌ 2 a.: langas 60×90 ties (-250; 800) – 1 pasp. – anga nesukurta
- ✅ Stogas: flat – 3 pasp. – tipas flat
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): dalies stogas terrace ° (1 kamb.), dalies stogas flat ° (1 kamb.), cantilever, corner-window, roof-terrace

### 07-sublokuotas – Sublokuotas namas (kraštinis): 6,3 × 11 m, bendra siena su kaimynu, 2 aukštai ir terasa ant garažo

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 270 cm – 2 pasp. – aukštis 270 cm
- ✅ 1 a.: kambarys „Garažas“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 19.80 / 19.80 m²
- ✅ 1 a.: kambarys „Prieškambaris“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.75 / 3.75 m²
- ✅ 1 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.75 / 3.75 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.50 / 16.50 m²
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.00 / 15.00 m²
- ❌ 1 a.: laiptai stairs-u-winder – 4 pasp. – nuokrypis 27 cm (padėta 505; 165, pasukta 0°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 7 pasp. – po pataisos (485; 175), 0°
- ✅ 1 a.: durys 100×210 ties (480; 0) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 250×210 ties (165; 0) – 3 pasp. – vieta ±0 cm, plotis 250/250, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (330; 200) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (405; 350) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (555; 350) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 120×210 ties (480; 600) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (330; 850) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: langas 150×150 ties (165; 1100) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 240×230 ties (480; 1100) – 4 pasp. – vieta ±0 cm, plotis 240/240, aukštis 230/230, palangė 0/0
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 270 cm – 0 pasp. – aukštis 270 cm
- ✅ 2 a.: kambarys „Miegamasis 1“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 14.85 / 14.85 m²
- ✅ 2 a.: kambarys „Koridorius“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 9.00 / 9.00 m²
- ✅ 2 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.50 / 7.50 m²
- ✅ 2 a.: kambarys „Miegamasis 2“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 16.50 / 16.50 m²
- ✅ 2 a.: kambarys „Vaikų kambarys“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ⛔ 2 a.: kambarys „Terasa virš garažo priekio“ (stačiakampis) – 3 pasp. – kambarys nesukurtas (programa atmetė)
- ✅ 2 a.: durys 80×210 ties (330; 300) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (480; 450) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (330; 650) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (480; 700) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 90×210 ties (480; 150) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (165; 150) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (165; 1100) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (480; 1100) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ Stogas: shed, 10° – 5 pasp. – tipas shed, nuolydis 10° / 10°, karnizas 30 / 30 cm
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): party-wall, neighbor-volume, roof-terrace

### 08-slaitas-cokolis – Namas šlaite: cokolinis aukštas su išėjimu į kiemą apačioje, įėjimas iš viršaus

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ Sklypas: šlaitas 280 cm į south – 5 pasp. – reljefas slope, 280 cm, kryptis 180
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 35.00 / 35.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 30.00 / 30.00 m²
- ✅ 1 a.: kambarys „Prieškambaris“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 1 a.: kambarys „Miegamasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 18.00 / 18.00 m²
- ❌ 1 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 9.00 / 10.00 m²
- ❌ 1 a.: kambarys „WC“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 4.50 / 4.00 m²
- ❌ 1 a.: kambarys „Drabužinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 4.50 / 4.00 m²
- ✅ 1 a.: durys 100×210 ties (650; 0) – 3 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 150×210 ties (650; 400) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (450; 200) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (850; 200) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (700; 650) – 4 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 240×210 ties (350; 900) – 4 pasp. – vieta ±0 cm, plotis 240/240, aukštis 210/210
- ✅ 1 a.: langas 240×150 ties (1000; 900) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (0; 650) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1300; 650) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (225; 0) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 90×140 ties (0; 200) – 1 pasp. – vieta ±0 cm, plotis 90/90, aukštis 140/140, palangė 90/90
- ✅ 1 a.: langas 60×60 ties (975; 0) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 60/60, palangė 150/150
- ✅ Rūsys: „+ rūsys“ – 2 pasp. – aukštai -1,0, dabar -1
- ✅ 0 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 0 a.: lubų aukštis 260 cm – 2 pasp. – aukštis 260 cm
- ✅ 0 a.: kambarys „Poilsio kambarys“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 30.00 / 30.00 m²
- ✅ 0 a.: kambarys „Pirtis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 6.25 / 6.25 m²
- ✅ 0 a.: kambarys „Dušas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 6.25 / 6.25 m²
- ✅ 0 a.: kambarys „Svečių kambarys“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 0 a.: kambarys „Katilinė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 0 a.: kambarys „Sandėlis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 18.00 / 18.00 m²
- ✅ 0 a.: kambarys „Rūsio holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 18.00 / 18.00 m²
- ✅ Rūsio išėjimas į kiemą (žemoje pusėje) – 3 pasp.
- ❌ 0 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 211 cm (padėta 1080; 75, pasukta 90°)
- ❌ 0 a.: laiptų pataisa (pasukti / perkelti) – 36 pasp. – po pataisos (1250; 195), 90°
- ✅ 0 a.: durys 240×210 ties (300; 900) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 210/210
- ✅ 0 a.: durys 70×210 ties (600; 525) – 4 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 0 a.: durys 70×210 ties (725; 650) – 4 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 0 a.: durys 80×210 ties (850; 650) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 0 a.: durys 80×210 ties (200; 400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 0 a.: durys 80×210 ties (625; 400) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 0 a.: durys 120×210 ties (1075; 400) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 210/210
- ✅ 0 a.: langas 240×150 ties (1075; 900) – 5 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150, palangė 85/85
- ❌ 0 a.: langas 150×150 ties (0; 700) – 1 pasp. – anga nesukurta
- ❌ 0 a.: langas 150×150 ties (1300; 700) – 1 pasp. – anga nesukurta
- ✅ Stogas: gable, 30° – 4 pasp. – tipas gable, nuolydis 30° / 30°, karnizas 80 / 80 cm, kraigas x / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): walkout-basement, balcony, retaining-wall, retaining-wall, no-windows-below-grade

### 09-medinis-verandos – Senas medinis namas: įstiklinta veranda priekyje, atvira veranda šone, pusvalminis stogas, palėpė

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 25 cm – 2 pasp. – perdanga 25 cm
- ✅ 1 a.: lubų aukštis 250 cm – 1 pasp. – aukštis 250 cm
- ✅ 1 a.: kambarys „Seklyčia“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 1 a.: kambarys „Kamara“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.00 / 7.00 m²
- ✅ 1 a.: kambarys „Priemenė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.50 / 7.50 m²
- ✅ 1 a.: kambarys „Miegamasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.50 / 12.50 m²
- ✅ 1 a.: kambarys „Įstiklinta veranda“ (stačiakampis) – 4 pasp. – kampų nuokrypis 0 cm, plotas 8.00 / 8.00 m²
- ✅ 1 a.: kambarys „Atvira veranda“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 8.00 / 8.00 m²
- ❌ 1 a.: laiptai stairs-straight – 4 pasp. – nuokrypis 40 cm (padėta 210; 625, pasukta 90°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 7 pasp. – po pataisos (240; 625), 90°
- ✅ 1 a.: durys 90×210 ties (300; 950) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 90×210 ties (200; 750) – 3 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (150; 500) – 3 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (300; 625) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (450; 150) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (625; 300) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 80×210 ties (800; 200) – 4 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 1 a.: langas 120×130 ties (225; 0) – 5 pasp. – vieta ±0 cm, plotis 120/120, aukštis 130/130, palangė 80/80
- ✅ 1 a.: langas 120×130 ties (0; 250) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 130/130, palangė 80/80
- ✅ 1 a.: langas 100×120 ties (625; 0) – 4 pasp. – vieta ±0 cm, plotis 100/100, aukštis 120/120, palangė 85/85
- ✅ 1 a.: langas 100×120 ties (800; 625) – 4 pasp. – vieta ±0 cm, plotis 100/100, aukštis 120/120, palangė 85/85
- ✅ 1 a.: langas 100×120 ties (550; 750) – 4 pasp. – vieta ±0 cm, plotis 100/100, aukštis 120/120, palangė 85/85
- ✅ 1 a.: langas 60×90 ties (0; 625) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 110/110
- ✅ 1 a.: langas 150×120 ties (100; 850) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 120/120, palangė 80/80
- ✅ 1 a.: langas 150×120 ties (500; 850) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 120/120, palangė 80/80
- ✅ 1 a.: langas 120×120 ties (180; 950) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 120/120, palangė 80/80
- ✅ 1 a.: langas 120×120 ties (420; 950) – 4 pasp. – vieta ±0 cm, plotis 120/120, aukštis 120/120, palangė 80/80
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: perdanga 25 cm – 1 pasp. – perdanga 25 cm
- ✅ 2 a.: lubų aukštis 230 cm – 1 pasp. – aukštis 230 cm
- ✅ 2 a.: kambarys „Palėpė (neįrengta)“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 60.00 / 60.00 m²
- ✅ 2 a.: langas 80×80 ties (0; 375) – 5 pasp. – vieta ±0 cm, plotis 80/80, aukštis 80/80, palangė 60/60
- ✅ 2 a.: langas 80×80 ties (800; 375) – 4 pasp. – vieta ±0 cm, plotis 80/80, aukštis 80/80, palangė 60/60
- ❌ Stogas: gable, 42° – 3 pasp. – tipas gable, nuolydis 42° / 42°, karnizas 50 / 50 cm, kraigas x / y
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): dalies stogas shed 20° (1 kamb.), dalies stogas shed 15° (1 kamb.), veranda-glazed, veranda-open, half-hip, unfinished-attic, stove, wood-trim

### 10-dvibutis – Dvibutis namas: du veidrodiniai 2 a. butai su atskirais įėjimais, laiptais ir garažais

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė A“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 1 a.: kambarys „Virtuvė A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 17.50 / 17.50 m²
- ✅ 1 a.: kambarys „Prieškambaris A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ❌ 1 a.: kambarys „WC A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 3.50 / 3.00 m²
- ❌ 1 a.: kambarys „Katilinė A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 3.50 / 4.00 m²
- ✅ 1 a.: kambarys „Garažas A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 1 a.: kambarys „Svetainė B“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 1 a.: kambarys „Virtuvė B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 17.50 / 17.50 m²
- ✅ 1 a.: kambarys „Prieškambaris B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 10.50 / 10.50 m²
- ✅ 1 a.: kambarys „WC B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 3.00 / 3.00 m²
- ✅ 1 a.: kambarys „Katilinė B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 4.00 / 4.00 m²
- ✅ 1 a.: kambarys „Garažas B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ❌ 1 a.: laiptai stairs-l-winder – 4 pasp. – nuokrypis 30 cm (padėta 660; 330, pasukta 90°)
- ✅ 1 a.: laiptų pataisa (pasukti / perkelti) – 6 pasp. – po pataisos (680; 330), 90°
- ❌ 1 a.: laiptai stairs-l-winder – 4 pasp. – nuokrypis 67 cm (padėta 940; 390, pasukta 90°)
- ❌ 1 a.: laiptų pataisa (pasukti / perkelti) – 12 pasp. – po pataisos (920; 330), 0°
- ✅ 1 a.: durys 90×210 ties (450; 350) – 4 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 150×210 ties (625; 500) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (450; 750) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 250×210 ties (225; 0) – 3 pasp. – vieta ±0 cm, plotis 250/250, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (525; 200) – 4 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (700; 200) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: langas 240×230 ties (225; 1000) – 4 pasp. – vieta ±0 cm, plotis 240/240, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 150×150 ties (625; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (0; 750) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: durys 90×210 ties (1150; 350) – 3 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210/210
- ✅ 1 a.: durys 150×210 ties (975; 500) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 210/210
- ✅ 1 a.: durys 200×210 ties (1150; 750) – 3 pasp. – vieta ±0 cm, plotis 200/200, aukštis 210/210
- ✅ 1 a.: durys 250×210 ties (1375; 0) – 3 pasp. – vieta ±0 cm, plotis 250/250, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (1075; 200) – 4 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: durys 70×210 ties (900; 200) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 1 a.: langas 240×230 ties (1375; 1000) – 4 pasp. – vieta ±0 cm, plotis 240/240, aukštis 230/230, palangė 0/0
- ✅ 1 a.: langas 150×150 ties (975; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 1 a.: langas 150×150 ties (1600; 750) – 4 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (2 kamb.) – 6 pasp. – liko 0
- ✅ 2 a.: perdanga 30 cm – 0 pasp. – perdanga 30 cm
- ✅ 2 a.: lubų aukštis 270 cm – 0 pasp. – aukštis 270 cm
- ✅ 2 a.: kambarys „Miegamasis 1 A“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 20.25 / 20.25 m²
- ✅ 2 a.: kambarys „Miegamasis 2 A“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 2 a.: kambarys „Vaikų A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 2 a.: kambarys „Koridorius A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ✅ 2 a.: kambarys „Vonia A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 8.75 / 8.75 m²
- ✅ 2 a.: kambarys „Drabužinė A“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.00 / 7.00 m²
- ✅ 2 a.: kambarys „Miegamasis 1 B“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 20.25 / 20.25 m²
- ✅ 2 a.: kambarys „Miegamasis 2 B“ (stačiakampis) – 1 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 2 a.: kambarys „Vaikų B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 2 a.: kambarys „Koridorius B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ❌ 2 a.: kambarys „Vonia B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 25 cm, plotas 7.88 / 8.75 m²
- ✅ 2 a.: kambarys „Drabužinė B“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 7.00 / 7.00 m²
- ✅ 2 a.: durys 80×210 ties (225; 450) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (200; 600) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (600; 600) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (450; 125) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (450; 350) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (225; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (200; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (600; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 90×140 ties (0; 225) – 1 pasp. – vieta ±0 cm, plotis 90/90, aukštis 140/140, palangė 90/90
- ✅ 2 a.: langas 60×90 ties (625; 0) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 140/140
- ✅ 2 a.: durys 80×210 ties (1375; 450) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (1400; 600) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 80×210 ties (1000; 600) – 2 pasp. – vieta ±0 cm, plotis 80/80, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (1150; 125) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: durys 70×210 ties (1150; 350) – 3 pasp. – vieta ±0 cm, plotis 70/70, aukštis 210/210
- ✅ 2 a.: langas 150×150 ties (1375; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (1400; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 150×150 ties (1000; 1000) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150, palangė 85/85
- ✅ 2 a.: langas 90×140 ties (1600; 225) – 1 pasp. – vieta ±0 cm, plotis 90/90, aukštis 140/140, palangė 90/90
- ✅ 2 a.: langas 60×90 ties (975; 0) – 4 pasp. – vieta ±0 cm, plotis 60/60, aukštis 90/90, palangė 140/140
- ✅ Stogas: gable, 38° – 3 pasp. – tipas gable, nuolydis 38° / 38°, karnizas 50 / 50 cm, kraigas x / x
- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): porch, porch, party-wall-internal, mirror, two-entrances, two-stairs

