# Energijos skaičiavimo rankinis patikrinimas (sritis 20)

Tikslas – įrodyti, kad programos metinis energijos balansas (`N.Norms.energy()`, `app/js/norms.js`) skaičiuoja tai, ką deklaruoja metodika, ir rasti skaičiavimo klaidas. Patikrinti du šablonai (po T3 / T6 / e-seimo pakeitimų ir perėjus prie mėnesinio metodo – programa = rankinis 0,00 %, įskaitant C1, C2, Henv, Henv(A++) ir Kers): **seimos-100** (1 aukštas, dvišlaitis 30°, PVC A langai) ir **kompaktiskas-110** (2 aukštai, dvišlaitis 40°, PVC langai, viršutinio aukšto fasadas – mediena, todėl izoliacija vata ×1,06).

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
| Nuostoliai | mėnesinis: Ql,m = H · (20 − θe,m) · 24 · tm / 1000; θe,m – STR 2 priedo 2.6 lentelė (D1-209, 2025-12-23): −5,1; −4,4; −0,7; 5,5; 11,9; 15,4; 16,7; 16,2; 11,9; 7,2; 2,0; −2,4 °C |
| Vidiniai pritekėjimai | 2.4 lentelė: žmonės 70 W / 60 m² × 12 h + prietaisų elektra 20 kWh/(m²·m.) × 0,9 = 2,64 W/m², visus mėnesius |
| Saulė | A·0,5·0,7·0,8·Im(azimutas, γ); Im – 2.33–2.35 lentelės (8 kryptys, W/m² = a·γ² + b·γ + c; sienoms γ = 90°, stoglangiams – stogo nuolydis) × 24 · tm |
| Panaudojimo koef. | kiekvieną mėnesį γ = pritekėjimai / nuostoliai, η = (1−γᵃ)/(1−γᵃ⁺¹), a = 1 + τ/15, τ = Cm/H, Cm = 165 kJ/(m²·K) · Ah |
| Šildymo poreikis | Qh = Σ max(0, Ql,m − η · pritekėjimaim); qh = Qh / Ah |
| C1 | Q_PRn(šildymas + ventiliatoriai + apšvietimas 3 kWh/m²) / Q_N.PRn atskaitinio pastato (ta pati geometrija, C klasės U: sienos 0,20, stogas 0,16, grindys 0,25, langai ir durys 1,6; ΔU_tb 0,05; n50 2,0; be rekuperacijos; šildymas / 0,90 × 1,3; apšvietimas × 2,3) |
| Klasė | aukščiausia klasė, kurios visi reikalavimai tenkinami (STR 2.01.02:2016 15 p., 1 ir 10 lentelės): A++ – C1 < 0,30, C2 ≤ 0,70, n50 ≤ 0,6, rekuperatorius ≥ 0,80, ventiliatoriai ≤ 0,45 Wh/m³, Henv ≤ Henv(A++), Kers > 1; A+ – C1 < 0,50, C2 ≤ 0,80; A – C1 < 0,70, C2 ≤ 0,85; B – C1 < 1,00, C2 ≤ 0,99; toliau tik C1 |
| Karštas vanduo | sąnaudoms – 800 kWh/asm. (asmenų = max(2, miegamieji + 1)); Kers – ψhw 10 kWh/(m²·metai) (2.4 lentelė); C2 = (fPRn / ηvandens) / (1,3 / 0,90) |
| Elektra ir pirminė | šilumos siurblys COP 3,3 (vandeniui 2,6), ventiliatoriai 0,45 Wh/m³ · 0,7·Ah · 8760 h; fPRn / fPRr (2.18 lentelė): elektra 2,3 / 0,2, saulės elektrinė 0,01 / 1, biokuras 0,2 / 1, dujos 1,1 / 0. Saulės elektrinė (950 kWh/kW) C1, C2 ir Kers – mėnesiniu balansu (gamyba pagal 2.33–2.35 lent., P kryptis 35°, dengia to mėnesio elektrą); išlaidos ir ep – metiniu (gaminantis vartotojas) |
| Henv ir Henv(A++) | Σ U·A (sienos, stogas, grindys × grunto koef., langai, durys) + Ψ pamatų × perimetras + 0,05 × angų perimetras; norma – tos pačios atitvaros su U(A++) 0,11 / 0,10 / 0,12 / 0,8 / 1,2 ir Ψ(A++) 0,10 / 0,05 (6–7 lentelės); garažo pertvara neįskaičiuojama |
| Kers (privaloma A++) | (aplinkos šiluma + elektra·0,2 + saulės el.·1 + biokuras·1) / (elektra·2,3 + saulės el.·0,01 + kuras·fPRn) šildymui, karštam vandeniui ir ventiliatoriams – apytiksliai |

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

## Rezultatai (programa vs rankinis, mėnesinis metodas, Kers privalomas)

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
| Nuostoliai per sezoną, kWh | 9467 | 9467 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 2977 | 2977 | +0.00 % |
| Saulės pritekėjimas, kWh | 3411 | 3411 | -0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.719 | 0.719 | +0.00 % |
| Šildymo poreikis Qh, kWh | 4877 | 4877 | +0.00 % |
| qh, kWh/m² | 37.86 | 37.86 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 3.53 | 3.53 | +0.00 % |
| Atskaitinio pastato šildymo poreikis, kWh | 15569 | 15569 | +0.00 % |
| Norminė pirminė energija, kWh/m² | 181 | 181 | +0.00 % |
| C1 | 0.116 | 0.116 | +0.00 % |
| C2 | 0.186 | 0.186 | +0.00 % |
| Henv, W/K | 62.69 | 62.69 | +0.00 % |
| Henv(A++), W/K | 67.39 | 67.39 | +0.00 % |
| Kers (apytiksliai) | 2.00 | 2.00 | +0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 3064 | 3064 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 3.82 | 3.82 | +0.00 % |
| Atsinaujinanti dalis | 0.975 | 0.975 | +0.00 % |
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
| Nuostoliai per sezoną, kWh | 9168 | 9168 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 3363 | 3363 | +0.00 % |
| Saulės pritekėjimas, kWh | 3680 | 3680 | +0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.700 | 0.700 | +0.00 % |
| Šildymo poreikis Qh, kWh | 4241 | 4241 | +0.00 % |
| qh, kWh/m² | 29.14 | 29.14 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 2.72 | 2.72 | +0.00 % |
| Atskaitinio pastato šildymo poreikis, kWh | 14460 | 14460 | +0.00 % |
| Norminė pirminė energija, kWh/m² | 150 | 150 | +0.00 % |
| C1 | 0.114 | 0.114 | +0.00 % |
| C2 | 0.180 | 0.180 | +0.00 % |
| Henv, W/K | 60.01 | 60.01 | +0.00 % |
| Henv(A++), W/K | 61.76 | 61.76 | +0.00 % |
| Kers (apytiksliai) | 2.03 | 2.03 | +0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 2917 | 2917 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 1.06 | 1.06 | +0.00 % |
| Atsinaujinanti dalis | 0.991 | 0.991 | +0.00 % |
| Klasė | A++ | A++ | sutampa |

## STR 2.01.02:2016 A++ (T3, T6, e-seimas, savininko sprendimas 2026-12-14)

Ribos ir lentelės – konstantoje `STR_A` (`norms.js`, `N.STR_ENERGY`), klasė – `N.Norms.classify`. Šaltinis – STR 2.01.02:2016 suvestinė redakcija nuo 2026-01-01 (e-seimas).

### Atitiktis kainų pokalbio „A++ algoritmui“ (punktas po punkto)

| Algoritmo punktas (dokumentas „Kainų pokalbiui – nurodymai“) | Programoje | Nuokrypis |
|---|---|---|
| 1. Įvestis: Ap, V, Ai·Ui, ψj·lj (arba ΔU_tb), langų orientacija, g, rėmas, n50, qv, ηrec, šaltinis, PV | visa iš modelio (`N.Norms.energy`) | klimato zona – viena (STR 2.6 lentelė visai Lietuvai) |
| 2. Htr = Σ Ui·Ai·bi + Σ ψj·lj; grindims b 0,6 | taip; grindys ant grunto b 0,6 (ŠPP), 0,8 (poliai), rūsys 0,6 / 0,4; pamatų Ψ pagal pamatus; kiti tilteliai ΔU_tb 0,02 | b – programos prielaida (STR grindų metodika nepatikrinta) |
| 3. Hve = 0,34·(qv·(1−ηrec) + ninf·V); qv = 0,7 m³/(h·m²) | taip; qv = 0,7·Ah, ηrec 0,80 | ninf = n50/20 (dokumente ≈ n50·0,07) |
| 4. Mėnesinis balansas, η = (1−γᵃ)/(1−γᵃ⁺¹), a = 1 + τ/15, Cm 165 kJ/(m²·K) | taip; θe,m – 2.6 lentelė (D1-209), saulė – 2.33–2.35 lentelės, vidiniai – 2.4 lentelė (2,64 W/m²) | Cm 165 – iš dokumento pavyzdžio (STR vertė nepatikrinta) |
| 5. Pristatyta energija: šildymas / η (ηSPF), ventiliatoriai, apšvietimas, karštas vanduo | taip; apšvietimas 3 kWh/m² (dokumento pavyzdys) | šilumos siurblio sezoninis koef. 3,3 / 2,6 (dokumente – oras 3,0, gruntas 4,0); STR 36 p. apšvietimo formulė nenaudota |
| 6. Q_PRn = Σ E·fPRn; PV mažina E pagal STR PV formules | fPRn / fPRr – 2.18 lentelė; PV – mėnesinis balansas (gamyba pagal 2.33–2.35 lent.) | STR PV formulės (2.559 ir kt.) – nepatikrintos, naudojama 950 kWh/kW ir P 35° pasiskirstymas |
| 7. Atskaitinis pastatas: ta pati geometrija, norminiai parametrai, faktorius 1,3 / 0,26 | ta pati geometrija ir langai, 3 lentelės C klasės U (0,20 / 0,16 / 0,25 / 1,6 / 1,6), ΔU_tb 0,05, n50 2,0, be rekuperacijos; šildymas / 0,90 × 1,3, apšvietimas × 2,3 | ηN 0,90 šildymui – prielaida (kaip karšto vandens 2.20 lent.); norminio pastato lentelė STR 2 priede nepatikrinta |
| 8. C1 = Q_PRn(H+V+C+L) / Q_N.PRn; C2 = Q_PRn(KV) / Q_N.PRn(KV) | taip (vėsinimo nėra); C2 vardiklis – ψhw 10 kWh/m² / 0,90 × 1,3 | – |
| 9. A++: C1 < 0,30, C2 ≤ 0,70, n50 ≤ 0,6, ηrec ≥ 0,80, AEI (Kers > 1) | taip + ventiliatoriai ≤ 0,45 Wh/m³ ir Henv ≤ Henv(A++) (88 p.); Kers > 1 – privaloma | Kers formulė (2.613) e-seime – paveikslas: skaitiklis – aplinkos šiluma + elektra·0,2 + saulės el.·1 + biokuras·1, vardiklis – elektra·2,3 + saulės el.·0,01 + kuras·fPRn (šildymas, karštas vanduo, ventiliatoriai); prietaisų elektra (QE.EP) neįtraukta |
| Kortelėje: C1, C2, n50, ηrec, AEI, „projektinis įvertis“ | „Klasė … (projektinis įvertis)“, C1 / C2, AEI, Kers, Henv, n50, ηrec, vėdinimas, ventiliatoriai; trūkstant – kas ir kaip pataisyti (pvz. „Pridėti ~3 kW saulės elektrinę (+X T)“ vienu paspaudimu) | „kiek trūksta“ rodoma tekstu (pvz. Kers = 0,88, reikia > 1), be konkretaus U skaičiavimo |
| Konstantos – `data/energy/lt-str-2.01.02.json` | konstanta `STR_A` `norms.js` su šaltiniais (programa be JSON įkėlimo) | kitas failas, ne JSON |
| Pavyzdinis skaičiavimas (120 m², 150 m³/h) | nepakartotas: dokumento duomenys pažymėti „apytikslės prielaidos“ (kitas klimatas, 150 m³/h) | vietoje jo – nepriklausomas rankinis skaičiavimas dviem šablonams (0,00 %) |
| Išimtis ≤ 50 m² | netaikoma | – |

Priėmimo kriterijai: (3) perskaičiavimas < 50 ms ir (5) „storinant atitvarą C1 nedidėja“ – tikrinami `tests/regresija-t3.js`; (2) vietoje dokumento pavyzdžio (apytikslės prielaidos) – rankinis skaičiavimas (0,00 %).

### Kitos patikrintos vertės

| Reikalavimas | Šaltinis |
|---|---|
| C1 < 0,30 ir C2 ≤ 0,70 (A+ 0,50 / 0,80; A 0,70 / 0,85; B 1,00 / 0,99; C–F – tik C1) | 15 p. |
| n50 ≤ 0,60 h⁻¹ (A+, A++), A 1,0, B 1,5, C 2,0 | 38 p., 10 lentelė |
| Rekuperatorius ≥ 0,80 (atskirų srautų ≥ 0,68), ventiliatoriai ≤ 0,45 Wh/m³ | 1 lentelės 7.3 p. |
| U(A++): stogas 0,10, gruntas 0,12, sienos 0,11, langai 0,8, durys 1,2; Ψ(A++): pamatai 0,10, angos 0,05 | 6–7 lentelės |
| θiH 20 °C, 60 m² ir 70 W žmogui, 12 h, ψE 20, fE 0,9, vo 0,7, ψhw 10 | 2 priedo 2.4 lentelė |
| fPRn / fPRr: elektra 2,3 / 0,2; PV 0,01 / 1; biokuras 0,2 / 1; dujos 1,1 / 0; šilumos tinklai 0,62 / 0,63; norminis 1,3 / 0,26 | 2.18 lentelė |

### Šablonai ir kainos poveikis

Visi 29 šablonai – A++ (`tests/regresija-t3.js`): numatytasis šiltinimas pagal U(A++) (T6), **3 kW saulės elektrinė** (`templates.js` house(): `utilities.solar = 3`, sąmatoje ELE-06 × 3) – be jos šilumos siurblio namo Kers ≈ 0,8–0,9 < 1. Šablonų Kers su saulės elektrine – 1,50–2,72. Henv(A++) neviršyti 7 šablonams prireikė papildomų pakeitimų (pigiausias variantas pagal sąmatą):

| Šablonas | Pakeitimas | Kainos pokytis |
|---|---|---|
| barn-90 | grindų šiltinimas 30 cm | +686 € |
| mansarda-130 | langai PVC laminuotas → PVC A++ (LAN-11, Uw ≤ 0,8) + grindys 30 cm | +561 € |
| klasika-mansarda | langai PVC → PVC A++ (LAN-11) | +402 € |
| kubas-160 | sienos 30 cm + grindys 30 cm | +1 241 € |
| vila-220 | sienos 30 cm + grindys 30 cm | +2 332 € |
| mini-barn-60 | grindų šiltinimas 30 cm | +462 € |
| pusantro-160 | langai PVC → PVC A++ (LAN-11) | +394 € |

Aliuminio rėmų šablonuose langai nekeisti (kainų lape nėra A++ aliuminio varianto) – Henv kompensuota šiltinimu. Šildomo rūsio sienų ir grindų U – 0,12 (anksčiau 0,20 / 0,25; šiltinimas – rūsio sprendinio kainoje).

**Kainos poveikis visiems 29 šablonams** (palyginti su versija prieš T6: šiltinimas 20 / 30 / 15 cm, ankstesni rėmai, be saulės elektrinės):

| | min | mediana | max |
|---|---|---|---|
| 3 kW saulės elektrinė (ELE-06 × 3) | +1 770 € | +1 770 € | +1 770 € |
| Iš viso (T6 šiltinimas + Henv + saulės elektrinė) | +5 308 € | +7 712 € | +11 789 € |
| Iš viso, % | 2,0 % | 3,4 % | 4,5 % |

## Supaprastinimai, kuriuos reikia žinoti

Tai – projektavimo eskizo įvertinimas, ne energinio naudingumo sertifikatas (jį išduoda atestuotas ekspertas pagal STR 2.01.02:2016 ir sertifikavimo programą). Ką programa supaprastina:

- **Klimatas** – STR 2.6 lentelės mėnesio temperatūros ir 2.33–2.35 lentelių saulės spinduliuotė visai Lietuvai (vienas klimatas). `engineering.js` mėnesinė diagrama naudoja tą patį klimatą ir tas pačias konstantas (`N.STR_ENERGY`), todėl jos mėnesių suma sutampa su energinės klasės šildymo poreikiu.
- **Langų g ir šešėliai** – fiksuoti (g 0,5, rėmas 0,7, šešėliai 0,8), saulės energija – 8 krypčių lentelė be pasvirimo.
- **Klasė** – pagal STR 15 p. ir 1, 10 lentelių reikalavimus (C1, C2, n50, rekuperatorius, ventiliatoriai, A++ – Henv ir Kers > 1); C1 – palyginus su supaprastintu atskaitiniu pastatu (žr. nuokrypius aukščiau).
- **Pirminės energijos koeficientai** – iš STR 2.18 lentelės; šilumos siurblio COP (3,3 / 2,6) – prielaida (STR 2.17 lentelė nenaudota).
- **Kers** – apytiksliai (2.613 formulė e-seime paskelbta paveikslu), tačiau privaloma A++ sąlyga (savininko sprendimas). Vartotojui skydelyje rodoma „apytikslis įvertis, tikslinama“; techninė priežastis – tik šioje ataskaitoje.

## Normų šaltiniai „punktas – patikrinti“

Bandyta patvirtinti keturis šaltinius (evakuaciniai langai, garažo EI 30 durys, katilinė, dūmų detektoriai) iš oficialaus Gyvenamųjų pastatų gaisrinės saugos taisyklių (PAGD 2011-02-22 Nr. 1-64) ir Bendrųjų gaisrinės saugos taisyklių teksto. Galiojančios suvestinės redakcijos gauti nepavyko, todėl žymos palikti. Pastaba tikrintojui: senesniame dokumente (STR 2.02.01:2004 redakcija su gaisrinės saugos skyriumi) rasta, kad pirtis, garažas ir katilinė gyvenamajame pastate atskiriami REI 60 perdangomis ir sienomis bei **EI 60** durimis (36 p.), o dūmų detektoriai įrengiami pagal Autonominių dūmų detektorių įrengimo instrukciją (45 p.). Tas dokumentas negalioja, tačiau jei galiojančiose taisyklėse išliko EI 60, programos „EI 30“ reikalavimą garažo durims reikėtų padidinti.
