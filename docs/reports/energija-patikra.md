# Energijos skaičiavimo rankinis patikrinimas (sritis 20)

Tikslas – įrodyti, kad programos metinis energijos balansas (`N.Norms.energy()`, `app/js/norms.js`) skaičiuoja tai, ką deklaruoja metodika, ir rasti skaičiavimo klaidas. Patikrinti du šablonai (po T3 / T6 / e-seimo pakeitimų – programa = rankinis 0,00 %, įskaitant Henv, Henv(A++) ir Kers): **seimos-100** (1 aukštas, dvišlaitis 30°, PVC A langai) ir **kompaktiskas-110** (2 aukštai, dvišlaitis 40°, PVC langai, viršutinio aukšto fasadas – mediena, todėl izoliacija vata ×1,06).

## Metodas

1. `tests/energija-patikra.js` paleidžia programą naršyklėje ir išsaugo šablono įvestis (kambarių kontūrai, aukščiai, angos, rėmai, fasadai, inžinerija) bei programos tarpinius rezultatus (`inputs.json`).
2. `tests/energija-rankinis.js` – **nepriklausomas** skaičiavimas Node aplinkoje, nenaudojantis programos geometrijos (`levelGeom`, `roomNetArea`): plotai skaičiuojami iš kambarių stačiakampių ir namo kontūro, U, Ψ, saulės ir kitos lentelės perrašytos ranka iš metodikos.
3. Kiekvienas tarpinis dydis lyginamas; leistinas nuokrypis ±3 %. Testas įtrauktas į `check.sh`.

```
node tests/energija-patikra.js            # numatyta: seimos-100,kompaktiskas-110
node tests/energija-patikra.js barn-90    # bet kuris šablonas, jei kontūras stačiakampis
```

## Metodika (kaip įgyvendinta, STR 2.01.02:2016 supaprastinimas)

| Žingsnis | Formulė / reikšmė |
|---|---|
| Šildomas plotas Ah | šildomų patalpų grynasis plotas tarp sienų paviršių |
| Tūris V | Σ Ai·hi (aukšto aukštis be perdangos) |
| Sienos | bazinis U pagal konstrukciją 20 cm šiltinimui (SIE-01 0,125; SIE-02 0,105; SIE-03 0,15; SIE-04 0,09), ×1,06 jei vata (ne tinkas); numatytasis storis – mažiausias iš 20 / 25 / 30 cm, kuriam U ≤ 0,11 (EPS 25 cm → 0,104; vata 30 cm → 0,096); plotas = perimetras × (h + perdanga) − angos |
| Langai | U pagal rėmą (PVC 0,9; PVC A 0,75; Alu 1,0; …), +0,05 LAN-05, −0,05 nevarstomas |
| Lauko durys | U 1,0 (plieninės 1,2; pivot / alu / antracitas 0,85) |
| Grindys ant grunto | U 0,15 (15 cm) → numatytasis 25 cm: 0,105 × grunto koef. 0,6; šildomo rūsio sienos ir grindys – U 0,12 |
| Stogas | U 0,12 (30 cm) → numatytasis 40 cm: 0,091 (mansarda 0,096); šalta pastogė – perdangos plotas ×1,1 |
| Pamatų mazgas | Ψ 0,10 W/(m·K) × perimetras |
| Kiti šiluminiai tilteliai | 0,02 W/(m²·K) × atitvarų plotas |
| Vėdinimas | Hve = 0,34 · (0,7·Ah·(1−0,8) + n50/20 · V); vo = 0,7 m³/(h·m²) (STR 2.4 lentelė), rekuperacija 80 %, n50 0,6 (be rekuperacijos – 1,0) |
| Nuostoliai | Q = H · 4000 K·d · 24 / 1000 |
| Vidiniai pritekėjimai | 2,5 W/m² · 5400 h |
| Saulė | A·0,5·0,7·0,8·I(azimutas); I = 100 / 230 / 380 / 230 kWh/m² (Š / R / P / V) |
| Panaudojimo koef. | γ = pritekėjimai / nuostoliai, η = (1−γ⁴)/(1−γ⁵) |
| Šildymo poreikis | Qh = Q − η · pritekėjimai; qh = Qh / Ah |
| Klasė | C1 = qh / (60 + 40·Aenv/Ah); aukščiausia klasė, kurios visi reikalavimai tenkinami (STR 2.01.02:2016 15 p., 1 ir 10 lentelės): A++ – C1 < 0,30, C2 ≤ 0,70, n50 ≤ 0,6, rekuperatorius ≥ 0,80, ventiliatoriai ≤ 0,45 Wh/m³, Henv ≤ Henv(A++), AEI > 50 %; A+ – C1 < 0,50, C2 ≤ 0,80; A – C1 < 0,70, C2 ≤ 0,85; B – C1 < 1,00, C2 ≤ 0,99; toliau tik C1 |
| Karštas vanduo | sąnaudoms – 800 kWh/asm. (asmenų = max(2, miegamieji + 1)); Kers – ψhw 10 kWh/(m²·metai) (2.4 lentelė); C2 = (fPRn / ηvandens) / (1,3 / 0,90) |
| Elektra ir pirminė | šilumos siurblys COP 3,3 (vandeniui 2,6), ventiliatoriai 0,45 Wh/m³ · 0,7·Ah · 8760 h; fPRn / fPRr (2.18 lentelė): elektra 2,3 / 0,2, saulės elektrinė 0,01 / 1, biokuras 0,2 / 1, dujos 1,1 / 0 |
| Henv ir Henv(A++) | Σ U·A (sienos, stogas, grindys × grunto koef., langai, durys) + Ψ pamatų × perimetras + 0,05 × angų perimetras; norma – tos pačios atitvaros su U(A++) 0,11 / 0,10 / 0,12 / 0,8 / 1,2 ir Ψ(A++) 0,10 / 0,05 (6–7 lentelės); garažo pertvara neįskaičiuojama |
| Kers (rodiklis) | (aplinkos šiluma + elektra·0,2 + saulės el.·1 + biokuras·1) / (elektra·2,3 + saulės el.·0,01 + kuras·fPRn) šildymui, karštam vandeniui ir ventiliatoriams – apytiksliai |

## Rasta ir pataisyta klaida

Pirmasis palyginimas parodė sistemingą **−0,33 % (seimos-100) ir −0,43 % (kompaktiskas-110)** šildomo ploto ir tūrio nuokrypį, iš jo – +0,3–0,4 % qh ir pirminės energijos:

| Dydis | seimos-100 prog. / rank. | kompaktiskas-110 prog. / rank. |
|---|---|---|
| Ah, m² | 128,39 / 128,81 (−0,33 %) | 144,92 / 145,54 (−0,43 %) |
| V, m³ | 359 / 361 (−0,33 %) | 399 / 400 (−0,43 %) |
| qh, kWh/m² | 47,90 / 47,74 (+0,34 %) | 37,63 / 37,47 (+0,44 %) |
| C1 | 0,237 / 0,237 (+0,11 %) | 0,222 / 0,222 (+0,17 %) |
| Pirminė, kWh/m² | 63,41 / 63,20 (+0,32 %) | 52,83 / 52,62 (+0,41 %) |

**Priežastis:** energijos modulis Ah ėmė iš `roomNetArea()`, kuris iš kiekvienos kraštinės atima L·t/2 – kampų kvadratėliai (t/2)² atimami du kartus. Plotų lentelė ir eksportai naudoja tikslų `netArea()`, todėl energija ir plotų lentelė rodė skirtingą šildomą plotą.
**Pataisymas:** `energy()` dabar naudoja `netArea()` (tą patį, kaip plotų lentelė). Po pataisymo visi dydžiai sutampa **0,00 %**.

**Poveikis visiems 28 šablonams:** qh pakito nuo −0,1 % iki −0,55 % (didžiausias – cabin-40), **nė vieno šablono klasė nepasikeitė** (23 – A++, 5 – A+).

## Rezultatai (programa vs rankinis, po T3 / T6 / e-seimo pakeitimų)

### seimos-100

| Dydis | Programa | Rankinis | Skirtumas |
|---|---|---|---|
| Šildomas plotas Ah, m² | 129 | 129 | +0.00 % |
| Šildomas tūris V, m³ | 361 | 361 | +0.00 % |
| Sienų plotas (be angų), m² | 130 | 130 | +0.00 % |
| Sienų H, W/K | 13.51 | 13.51 | -0.00 % |
| Langų plotas, m² | 20.51 | 20.51 | +0.00 % |
| Langų H, W/K | 15.69 | 15.69 | +0.00 % |
| Lauko durų plotas, m² | 2.10 | 2.10 | +0.00 % |
| Durų H, W/K | 2.10 | 2.10 | +0.00 % |
| Stogo (perdangos) plotas, m² | 158 | 158 | +0.00 % |
| Stogo H, W/K | 14.35 | 14.35 | +0.00 % |
| Grindų ant grunto plotas, m² | 144 | 144 | +0.00 % |
| Grindų H, W/K | 9.07 | 9.07 | +0.00 % |
| Pamatų mazgo ilgis, m | 49.20 | 49.20 | -0.00 % |
| Pamatų mazgo H, W/K | 4.92 | 4.92 | -0.00 % |
| Atitvarų plotas, m² | 455 | 455 | +0.00 % |
| Šiluminiai tilteliai, W/K | 9.10 | 9.10 | +0.00 % |
| Htr, W/K | 68.75 | 68.75 | +0.00 % |
| Hve, W/K | 9.81 | 9.81 | +0.00 % |
| H iš viso, W/K | 78.56 | 78.56 | +0.00 % |
| Nuostoliai per sezoną, kWh | 7541 | 7541 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 1739 | 1739 | +0.00 % |
| Saulės pritekėjimas, kWh | 1349 | 1349 | +0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.983 | 0.983 | +0.00 % |
| Šildymo poreikis Qh, kWh | 4505 | 4505 | +0.00 % |
| qh, kWh/m² | 34.97 | 34.97 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 3.53 | 3.53 | +0.00 % |
| Palyginamasis poreikis, kWh/m² | 201 | 201 | +0.00 % |
| C1 | 0.174 | 0.174 | -0.00 % |
| Henv, W/K | 62.69 | 62.69 | +0.00 % |
| Henv(A++), W/K | 67.39 | 67.39 | +0.00 % |
| Kers (apytiksliai) | 0.859 | 0.859 | +0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 2951 | 2951 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 52.70 | 52.70 | +0.00 % |
| Atsinaujinanti dalis | 0.634 | 0.634 | +0.00 % |
| Klasė | A++ | A++ | sutampa |

### kompaktiskas-110

| Dydis | Programa | Rankinis | Skirtumas |
|---|---|---|---|
| Šildomas plotas Ah, m² | 146 | 146 | +0.00 % |
| Šildomas tūris V, m³ | 400 | 400 | +0.00 % |
| Sienų plotas (be angų), m² | 200 | 200 | +0.00 % |
| Sienų H, W/K | 20.03 | 20.03 | +0.00 % |
| Langų plotas, m² | 19.61 | 19.61 | +0.00 % |
| Langų H, W/K | 17.95 | 17.95 | +0.00 % |
| Lauko durų plotas, m² | 2.10 | 2.10 | +0.00 % |
| Durų H, W/K | 2.10 | 2.10 | +0.00 % |
| Stogo (perdangos) plotas, m² | 90.82 | 90.82 | +0.00 % |
| Stogo H, W/K | 8.23 | 8.23 | +0.00 % |
| Grindų ant grunto plotas, m² | 82.56 | 82.56 | +0.00 % |
| Grindų H, W/K | 5.20 | 5.20 | +0.00 % |
| Pamatų mazgo ilgis, m | 36.40 | 36.40 | +0.00 % |
| Pamatų mazgo H, W/K | 3.64 | 3.64 | +0.00 % |
| Atitvarų plotas, m² | 395 | 395 | +0.00 % |
| Šiluminiai tilteliai, W/K | 7.91 | 7.91 | +0.00 % |
| Htr, W/K | 65.07 | 65.07 | +0.00 % |
| Hve, W/K | 11.01 | 11.01 | +0.00 % |
| H iš viso, W/K | 76.08 | 76.08 | +0.00 % |
| Nuostoliai per sezoną, kWh | 7303 | 7303 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 1965 | 1965 | +0.00 % |
| Saulės pritekėjimas, kWh | 1606 | 1606 | +0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.970 | 0.970 | +0.00 % |
| Šildymo poreikis Qh, kWh | 3840 | 3840 | +0.00 % |
| qh, kWh/m² | 26.38 | 26.38 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 2.72 | 2.72 | +0.00 % |
| Palyginamasis poreikis, kWh/m² | 169 | 169 | +0.00 % |
| C1 | 0.156 | 0.156 | +0.00 % |
| Henv, W/K | 60.01 | 60.01 | +0.00 % |
| Henv(A++), W/K | 61.76 | 61.76 | +0.00 % |
| Kers (apytiksliai) | 0.818 | 0.818 | +0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 2796 | 2796 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 44.18 | 44.18 | +0.00 % |
| Atsinaujinanti dalis | 0.624 | 0.624 | +0.00 % |
| Klasė | A++ | A++ | sutampa |

## STR 2.01.02:2016 A++ reikalavimai (T3, T6, e-seimo patikra)

Šaltinis – STR 2.01.02:2016 suvestinė redakcija nuo 2026-01-01 (e-seimas). Programoje ribos – konstantoje `STR_A` (`norms.js`, taip pat `N.STR_ENERGY`), klasė – `N.Norms.classify`.

| Reikalavimas | Šaltinis | Programoje |
|---|---|---|
| C1 < 0,30; C2 ≤ 0,70 (A+ 0,50 / 0,80; A 0,70 / 0,85; B 1,00 / 0,99) | 15 p. | patikrinta tekste; C1 – programos aproksimacija (qh / palyginamasis poreikis), C2 – karšto vandens fPRn / η prieš normines 1,3 / 0,90 |
| n50 ≤ 0,60 h⁻¹ (A+, A++) | 38 p., 10 lentelė | su rekuperacija 0,6; be jos laikoma 1,0 → ne aukščiau A |
| Rekuperatorius η ≥ 0,80 (atskirų srautų ≥ 0,68), ventiliatoriai ≤ 0,45 Wh/m³ | 1 lentelės 7.3 p. | η 0,80, ventiliatoriai 0,45 Wh/m³ (galima keisti `utilities.fanW`) |
| Henv ≤ Henv(A++) | 2 priedo 83, 88 p.; 6–7 lentelės | U(A++) sienos 0,11, stogas 0,10, grindys 0,12, langai 0,8, durys 1,2; Ψ pamatai 0,10, angos 0,05; tilteliai laikomi atitinkančiais 7 lentelę |
| Vėdinimas 0,7 m³/(h·m²), θiH 20 °C, ψhw 10 kWh/(m²·metai), ψE 20 kWh/(m²·metai), 60 m² ir 70 W žmogui, 12 h | 2.4 lentelė (vienbučiai) | vėdinimas ir ψhw – taikoma; vidaus pritekėjimai lieka 2,5 W/m² (žmonės + prietaisai), ψE nenaudojama |
| fPRn / fPRr: elektra 2,3 / 0,2; saulės el. 0,01 / 1; biokuras 0,2 / 1; dujos 1,1 / 0; šilumos tinklai (vidurkis) 0,62 / 0,63; norminis 1,3 / 0,26 | 2.18 lentelė | taikoma pirminei energijai, C2 ir Kers (anksčiau elektra 2,5) |
| A++: didžioji energijos dalis – atsinaujinanti, Kers > 1 | 2 priedo 89 p., 2.613–2.616 formulės | **nepatikrinta:** formulės e-seime – paveikslai. Kers skaičiuojamas apytiksliai ir rodomas kaip rodiklis; A++ tikrinama AEI > 50 % |
| Mėnesio temperatūros θe −5,1 … −2,4 °C | 2.6 lentelė | neįdiegta: metinis balansas (4000 K·d) paliktas; mėnesinis metodas – `engineering.js` (LHMT Vilniaus norma) |

**Kers.** Šablonuose su šilumos siurbliu oras–vanduo be saulės elektrinės Kers ≈ 0.77–0.90 (< 1); su 3 kW saulės elektrine (metinis balansas) Kers > 1. Skydelyje rodoma „Kers ≈ … (apytiksliai)“ ir patarimas „su ~3 kW saulės elektrine Kers > 1“. Jei bus patvirtinta, kad 2.613 vardiklyje yra ir prietaisų elektra (QE.EP), saulės elektrinės prireiks daugeliui namų; tada A++ sąlygą galima perjungti `STR_A.kersGate = true`.

**Šablonai.** Visi 29 – A++ (testas `tests/regresija-t3.js`). Numatytasis šiltinimas parenkamas pagal U(A++) (T6). Henv(A++) neviršyti 7 šablonams prireikė papildomų pakeitimų (pigiausias variantas pagal sąmatą, kainos – iš kainų lapo):

| Šablonas | Pakeitimas | Kainos pokytis |
|---|---|---|
| barn-90 | grindų šiltinimas 30 cm | +686 € |
| mansarda-130 | langai PVC laminuotas → PVC A++ (LAN-11, Uw ≤ 0,8) + grindys 30 cm | +561 € |
| klasika-mansarda | langai PVC → PVC A++ (LAN-11) | +402 € |
| kubas-160 | sienos 30 cm + grindys 30 cm | +1 241 € |
| vila-220 | sienos 30 cm + grindys 30 cm | +2 332 € |
| mini-barn-60 | grindų šiltinimas 30 cm | +462 € |
| pusantro-160 | langai PVC → PVC A++ (LAN-11) | +394 € |

Aliuminio rėmų šablonuose langai nekeisti (nėra kainų lapo A++ aliuminio varianto) – Henv kompensuota šiltinimu. Šildomo rūsio sienų ir grindų U pakeistas iš 0,20 / 0,25 į 0,12 (U(A++) gruntui; šiltinimas – rūsio sprendinio kainoje).

**Kainos poveikis (T6 + Henv, palyginti su ankstesniais numatytaisiais 20 / 30 / 15 cm ir rėmais):** min +3 538 €, mediana +5 942 €, max +10 019 € (1,5 / 2,5 / 3,7 %).

## Supaprastinimai, kuriuos reikia žinoti

Tai – projektavimo eskizo įvertinimas, ne energinio naudingumo sertifikatas (jį išduoda atestuotas ekspertas pagal STR 2.01.02:2016 ir sertifikavimo programą). Ką programa supaprastina:

- **Palyginamasis poreikis** (60 + 40·Aenv/Ah) – kompaktiškumu pagrįstas aproksimavimas, ne STR priedo norminės vertės skaičiavimas pagal etaloninį pastatą.
- **Klimatas** – pastovūs 4000 K·d ir 225 d. sezonas visai Lietuvai (STR naudoja mėnesinius meteorologinius duomenis pagal vietovę). Mėnesinį metodą lygiagrečiai kuria agentas E.
- **Langų g ir šešėliai** – fiksuoti (g 0,5, rėmas 0,7, šešėliai 0,8), saulės energija – 8 krypčių lentelė be pasvirimo.
- **Klasė** – pagal STR 15 p. ir 1, 10 lentelių reikalavimus (C1, C2, n50, rekuperatorius, ventiliatoriai, A++ – Henv ir AEI > 50 %); C1 – programos aproksimacija, ne STR etaloninio pastato skaičiavimas.
- **Pirminės energijos koeficientai** – iš STR 2.18 lentelės; šilumos siurblio COP (3,3 / 2,6) – prielaida (STR 2.17 lentelė nenaudota).
- **Kers** – apytiksliai (2.613 formulė – paveikslas), saulės elektrinė – metinis, ne mėnesinis balansas.

## Normų šaltiniai „punktas – patikrinti“

Bandyta patvirtinti keturis šaltinius (evakuaciniai langai, garažo EI 30 durys, katilinė, dūmų detektoriai) iš oficialaus Gyvenamųjų pastatų gaisrinės saugos taisyklių (PAGD 2011-02-22 Nr. 1-64) ir Bendrųjų gaisrinės saugos taisyklių teksto. Galiojančios suvestinės redakcijos gauti nepavyko, todėl žymos palikti. Pastaba tikrintojui: senesniame dokumente (STR 2.02.01:2004 redakcija su gaisrinės saugos skyriumi) rasta, kad pirtis, garažas ir katilinė gyvenamajame pastate atskiriami REI 60 perdangomis ir sienomis bei **EI 60** durimis (36 p.), o dūmų detektoriai įrengiami pagal Autonominių dūmų detektorių įrengimo instrukciją (45 p.). Tas dokumentas negalioja, tačiau jei galiojančiose taisyklėse išliko EI 60, programos „EI 30“ reikalavimą garažo durims reikėtų padidinti.
