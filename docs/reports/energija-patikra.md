# Energijos skaičiavimo rankinis patikrinimas (sritis 20)

Tikslas – įrodyti, kad programos metinis energijos balansas (`N.Norms.energy()`, `app/js/norms.js`) skaičiuoja tai, ką deklaruoja metodika, ir rasti skaičiavimo klaidas. Patikrinti du šablonai: **seimos-100** (1 aukštas, dvišlaitis 30°, PVC A langai) ir **kompaktiskas-110** (2 aukštai, dvišlaitis 40°, PVC langai, viršutinio aukšto fasadas – mediena, todėl izoliacija vata ×1,06).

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
| Sienos | U pagal konstrukciją (SIE-01 0,125; SIE-02 0,105; SIE-03 0,15; SIE-04 0,09), ×1,06 jei vata (ne tinkas); plotas = perimetras × (h + perdanga) − angos |
| Langai | U pagal rėmą (PVC 0,9; PVC A 0,75; Alu 1,0; …), +0,05 LAN-05, −0,05 nevarstomas |
| Lauko durys | U 1,0 (plieninės 1,2; pivot / alu / antracitas 0,85) |
| Grindys ant grunto | U 0,15 × grunto koef. 0,6 |
| Stogas | U 0,12 (žalias 0,11, mansarda 0,13); šalta pastogė – perdangos plotas ×1,1 |
| Pamatų mazgas | Ψ 0,10 W/(m·K) × perimetras |
| Kiti šiluminiai tilteliai | 0,02 W/(m²·K) × atitvarų plotas |
| Vėdinimas | Hve = 0,34 · (0,5·(1−0,8) + 0,6/20) · V (rekuperacija 80 %, infiltracija n50 0,6) |
| Nuostoliai | Q = H · 4000 K·d · 24 / 1000 |
| Vidiniai pritekėjimai | 2,5 W/m² · 5400 h |
| Saulė | A·0,5·0,7·0,8·I(azimutas); I = 100 / 230 / 380 / 230 kWh/m² (Š / R / P / V) |
| Panaudojimo koef. | γ = pritekėjimai / nuostoliai, η = (1−γ⁴)/(1−γ⁵) |
| Šildymo poreikis | Qh = Q − η · pritekėjimai; qh = Qh / Ah |
| Klasė | C1 = qh / (60 + 40·Aenv/Ah); A++ ≤ 0,25; A+ ≤ 0,375; A ≤ 0,5; B ≤ 0,75 … (A++ papildomai reikalauja ≥ 50 % atsinaujinančios energijos ir rekuperacijos) |
| Karštas vanduo | 800 kWh/asm. (asmenų = max(2, miegamieji + 1)) |
| Elektra ir pirminė | šilumos siurblys COP 3,3 (vandeniui 2,6), ventiliatoriai 0,45·V kWh; pirminės energijos koef. elektrai 2,5 |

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

## Rezultatai po pataisymo (programa vs rankinis)


### seimos-100

| Dydis | Programa | Rankinis | Skirtumas |
|---|---|---|---|
| Šildomas plotas Ah, m² | 129 | 129 | +0.00 % |
| Šildomas tūris V, m³ | 361 | 361 | +0.00 % |
| Sienų plotas (be angų), m² | 130 | 130 | +0.00 % |
| Sienų H, W/K | 16.24 | 16.24 | +0.00 % |
| Langų plotas, m² | 20.51 | 20.51 | +0.00 % |
| Langų H, W/K | 15.69 | 15.69 | +0.00 % |
| Lauko durų plotas, m² | 2.10 | 2.10 | +0.00 % |
| Durų H, W/K | 2.10 | 2.10 | +0.00 % |
| Stogo (perdangos) plotas, m² | 158 | 158 | +0.00 % |
| Stogo H, W/K | 19.01 | 19.01 | +0.00 % |
| Grindų ant grunto plotas, m² | 144 | 144 | +0.00 % |
| Grindų H, W/K | 12.96 | 12.96 | +0.00 % |
| Pamatų mazgo ilgis, m | 49.20 | 49.20 | -0.00 % |
| Pamatų mazgo H, W/K | 4.92 | 4.92 | -0.00 % |
| Atitvarų plotas, m² | 455 | 455 | +0.00 % |
| Šiluminiai tilteliai, W/K | 9.10 | 9.10 | +0.00 % |
| Htr, W/K | 80.01 | 80.01 | +0.00 % |
| Hve, W/K | 15.94 | 15.94 | +0.00 % |
| H iš viso, W/K | 95.95 | 95.95 | +0.00 % |
| Nuostoliai per sezoną, kWh | 9212 | 9212 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 1739 | 1739 | +0.00 % |
| Saulės pritekėjimas, kWh | 1349 | 1349 | +0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.992 | 0.992 | +0.00 % |
| Šildymo poreikis Qh, kWh | 6150 | 6150 | +0.00 % |
| qh, kWh/m² | 47.74 | 47.74 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 3.53 | 3.53 | +0.00 % |
| Palyginamasis poreikis, kWh/m² | 201 | 201 | +0.00 % |
| C1 | 0.237 | 0.237 | -0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 3257 | 3257 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 63.20 | 63.20 | +0.00 % |
| Atsinaujinanti dalis | 0.658 | 0.658 | +0.00 % |
| Klasė | A++ | A++ | sutampa |

### kompaktiskas-110

| Dydis | Programa | Rankinis | Skirtumas |
|---|---|---|---|
| Šildomas plotas Ah, m² | 146 | 146 | +0.00 % |
| Šildomas tūris V, m³ | 400 | 400 | +0.00 % |
| Sienų plotas (be angų), m² | 200 | 200 | +0.00 % |
| Sienų H, W/K | 25.81 | 25.81 | +0.00 % |
| Langų plotas, m² | 19.61 | 19.61 | +0.00 % |
| Langų H, W/K | 17.95 | 17.95 | +0.00 % |
| Lauko durų plotas, m² | 2.10 | 2.10 | +0.00 % |
| Durų H, W/K | 2.10 | 2.10 | +0.00 % |
| Stogo (perdangos) plotas, m² | 90.82 | 90.82 | +0.00 % |
| Stogo H, W/K | 10.90 | 10.90 | +0.00 % |
| Grindų ant grunto plotas, m² | 82.56 | 82.56 | +0.00 % |
| Grindų H, W/K | 7.43 | 7.43 | +0.00 % |
| Pamatų mazgo ilgis, m | 36.40 | 36.40 | +0.00 % |
| Pamatų mazgo H, W/K | 3.64 | 3.64 | +0.00 % |
| Atitvarų plotas, m² | 395 | 395 | +0.00 % |
| Šiluminiai tilteliai, W/K | 7.91 | 7.91 | +0.00 % |
| Htr, W/K | 75.74 | 75.74 | +0.00 % |
| Hve, W/K | 17.69 | 17.69 | +0.00 % |
| H iš viso, W/K | 93.43 | 93.43 | +0.00 % |
| Nuostoliai per sezoną, kWh | 8969 | 8969 | +0.00 % |
| Vidinės šilumos pritekėjimas, kWh | 1965 | 1965 | +0.00 % |
| Saulės pritekėjimas, kWh | 1606 | 1606 | +0.00 % |
| Pritekėjimo panaudojimo koef. η | 0.985 | 0.985 | +0.00 % |
| Šildymo poreikis Qh, kWh | 5453 | 5453 | +0.00 % |
| qh, kWh/m² | 37.47 | 37.47 | +0.00 % |
| Kompaktiškumas Aenv/Ah | 2.72 | 2.72 | +0.00 % |
| Palyginamasis poreikis, kWh/m² | 169 | 169 | +0.00 % |
| C1 | 0.222 | 0.222 | +0.00 % |
| Karštas vanduo, kWh | 3200 | 3200 | +0.00 % |
| Elektra (šildymas, vanduo, ventiliatoriai), kWh | 3063 | 3063 | +0.00 % |
| Neatsinaujinanti pirminė energija, kWh/m² | 52.62 | 52.62 | +0.00 % |
| Atsinaujinanti dalis | 0.653 | 0.653 | +0.00 % |
| Klasė | A++ | A++ | sutampa |

## Supaprastinimai, kuriuos reikia žinoti

Tai – projektavimo eskizo įvertinimas, ne energinio naudingumo sertifikatas (jį išduoda atestuotas ekspertas pagal STR 2.01.02:2016 ir sertifikavimo programą). Ką programa supaprastina:

- **Palyginamasis poreikis** (60 + 40·Aenv/Ah) – kompaktiškumu pagrįstas aproksimavimas, ne STR priedo norminės vertės skaičiavimas pagal etaloninį pastatą.
- **Klimatas** – pastovūs 4000 K·d ir 225 d. sezonas visai Lietuvai (STR naudoja mėnesinius meteorologinius duomenis pagal vietovę). Mėnesinį metodą lygiagrečiai kuria agentas E.
- **Langų g ir šešėliai** – fiksuoti (g 0,5, rėmas 0,7, šešėliai 0,8), saulės energija – 8 krypčių lentelė be pasvirimo.
- **Klasė** – iš C1 su A++ blokavimu (atsinaujinanti dalis, rekuperacija); C2 (pirminės energijos) rodiklis rodomas, bet klasės nelemia.
- **Pirminės energijos koeficientai** ir šilumos siurblio COP – prielaidos, pažymėtos programoje „prielaidos – patikrinti“.

## Normų šaltiniai „punktas – patikrinti“

Bandyta patvirtinti keturis šaltinius (evakuaciniai langai, garažo EI 30 durys, katilinė, dūmų detektoriai) iš oficialaus Gyvenamųjų pastatų gaisrinės saugos taisyklių (PAGD 2011-02-22 Nr. 1-64) ir Bendrųjų gaisrinės saugos taisyklių teksto. Galiojančios suvestinės redakcijos gauti nepavyko, todėl žymos palikti. Pastaba tikrintojui: senesniame dokumente (STR 2.02.01:2004 redakcija su gaisrinės saugos skyriumi) rasta, kad pirtis, garažas ir katilinė gyvenamajame pastate atskiriami REI 60 perdangomis ir sienomis bei **EI 60** durimis (36 p.), o dūmų detektoriai įrengiami pagal Autonominių dūmų detektorių įrengimo instrukciją (45 p.). Tas dokumentas negalioja, tačiau jei galiojančiose taisyklėse išliko EI 60, programos „EI 30“ reikalavimą garažo durims reikėtų padidinti.
