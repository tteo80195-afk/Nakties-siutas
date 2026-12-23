# Aruodo kopija – matuoklis (KOKYBĖ)

commit a85816b3 · 2026-12-23 17:50 UTC · specifikacijos `tests/kokybe/aruodas-pavyzdys` · `node tests/kokybe-aruodo-kopija.js`

Savininko taisyklė: ≥ 95 % paspaudimų duoda tokį pat namą (±10 cm: kambariai, aukštai, lubų aukščiai, laiptai, angos, stogas); neįmanomas dalykas – 1 paspaudimas = 100 klaidų. Procentas = geri / (geri + blogi + 100 × neįmanomi).

**Iš viso: 92.0 %** (geri 69, blogi 6, neįmanomi 0) – ❌ riba 95 %

| Namas | % | Paspaudimų | Geri | Blogi | Neįmanomi | Kas krenta |
|---|---|---|---|---|---|---|
| pvz-01 – Pavyzdys: vienaukštis 12 × 9 m, dvišlaitis | **100.0 %** | 26 | 26 | 0 | 0 | – |
| pvz-02 – Pavyzdys: dviaukštis, L formos kambarys, keturšlaitis | **87.8 %** | 49 | 43 | 6 | 0 | 1 a.: laiptai stairs-straight (6) – nuokrypis 175 cm (padėta 500; 925, pasukta 90°) |

## Žingsniai

### pvz-01

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: lubų aukštis 270 cm – 2 pasp. – aukštis 270 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 35.00 / 35.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 25.00 / 25.00 m²
- ✅ 1 a.: kambarys „Prieškambaris“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 16.00 / 16.00 m²
- ✅ 1 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 12.00 / 12.00 m²
- ✅ 1 a.: kambarys „Miegamasis“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 1 a.: langas 240×150 ties (350; 0) – 3 pasp. – vieta ±0 cm, plotis 240/240, aukštis 150/150
- ✅ 1 a.: langas 120×150 ties (950; 0) – 2 pasp. – vieta ±0 cm, plotis 120/120, aukštis 150/150
- ✅ 1 a.: langas 150×150 ties (1200; 700) – 1 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150
- ✅ 1 a.: durys 100×210 ties (200; 900) – 2 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210/210
- ✅ 1 a.: durys 90× ties (400; 700) – 2 pasp. – vieta ±0 cm, plotis 90/90, aukštis 210
- ✅ Stogas: gable, 35° – 2 pasp. – tipas gable, nuolydis 35° / 35°

### pvz-02

- ✅ Naujas tuščias projektas – 1 pasp.
- ✅ 1 a.: lubų aukštis 280 cm – 0 pasp. – aukštis 280 cm
- ✅ 1 a.: kambarys „Svetainė“ (stačiakampis) – 3 pasp. – kampų nuokrypis 0 cm, plotas 35.00 / 35.00 m²
- ✅ 1 a.: kambarys „Virtuvė“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 20.00 / 20.00 m²
- ✅ 1 a.: kambarys „Holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 55.00 / 55.00 m²
- ❌ 1 a.: laiptai stairs-straight – 6 pasp. – nuokrypis 175 cm (padėta 500; 925, pasukta 90°)
- ✅ 1 a.: langas 300×200 ties (350; 0) – 4 pasp. – vieta ±0 cm, plotis 300/300, aukštis 200/200
- ✅ 1 a.: durys 100× ties (1100; 750) – 2 pasp. – vieta ±0 cm, plotis 100/100, aukštis 210
- ✅ 2 a.: ištrinti programos sukurtą kontūrą (1 kamb.) – 4 pasp. – liko 0
- ✅ 2 a.: lubų aukštis 260 cm – 1 pasp. – aukštis 260 cm
- ✅ 2 a.: kambarys „Miegamasis (L)“ (6 kampų) – 9 pasp. – kampų nuokrypis 0 cm, plotas 45.00 / 45.00 m²
- ✅ 2 a.: kambarys „Miegamasis 2“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 22.50 / 22.50 m²
- ✅ 2 a.: kambarys „Vonia“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 27.50 / 27.50 m²
- ✅ 2 a.: kambarys „Holas“ (stačiakampis) – 2 pasp. – kampų nuokrypis 0 cm, plotas 15.00 / 15.00 m²
- ✅ 2 a.: langas 150×150 ties (300; 0) – 3 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150
- ✅ 2 a.: langas 150×150 ties (850; 0) – 2 pasp. – vieta ±0 cm, plotis 150/150, aukštis 150/150
- ✅ Stogas: hip, 30° – 4 pasp. – tipas hip, nuolydis 30° / 30°

