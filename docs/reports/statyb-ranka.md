# Trys namai, perskaičiuoti ranka

2026-12-28, STATYBININKAS (e1228). Neperžiūrėta specialisto – tik pagalbinė priemonė.

**Kaip skaičiuota.** Iš programos paimta tik tai, ką meistras perskaito brėžinyje ar lape: kambarių kampai, angų matmenys, sienų ašys ir storiai, stogo nuolydis ir karnizas, sluoksnių storiai ir λ, langų Uw, oro kiekiai, darbo valandos vienetui. Plotai, ilgiai, tūriai, U vertės, vatai ir valandos suskaičiuoti atskiru kodu (`tests/statyb-ranka.js`), kuris programos skaičiavimų nekviečia. Pakartoti: `node tests/statyb-ranka.js --write`.

**Rezultatas.** 63 dydžiai, 62 sutampa ≤ 2 % (didžiausias skirtumas 1,42 %). Vienas nesutampa – 3,10 %, tai programos klaida (žr. žemiau).

**Kas šiuo palyginimu nepatikrinta.** Šilumos poreikis perskaičiuotas tomis pačiomis prielaidomis kaip programoje (tiltelių priedas 0,02, stogo ploto daugiklis 1,1, grindų pataisa 0,6, durų U 1,0), todėl patvirtina aritmetiką ir plotus, o ne pačias prielaidas. Eilutė „Visos darbo valandos“ apie du trečdalius ima iš sąmatos kiekių. Kainos, inžinerijos trasų ilgiai ir laikančių elementų skaičiavimai čia neperskaičiuoti. Darbo valandos vienetui – kainų lapo įvertinimas, ne patvirtinta norma.

## Ką rankinis skaičiavimas rado

1. **Namas su rūsiu: juostinių pamatų 21,9 m, turi būti 22,6 m (−3,10 %).** Laikančių vidinių sienų ilgis imamas laisvas (19,9 m), o virš rūsio esančių sienų atimamas ašimis (51,2 m). Ta pati sąmata gilinimo eilutėje rodo teisingus 22,6 m. Failas `app/js/core/takeoff.js` – P sesijos, perduota.
2. **Betono pagrindo (100 mm) ir smėlio ar skaldos (200 mm) po grindimis medžiagų sąraše ir sąmatoje nėra**, nors jie yra konstrukcijos sluoksniuose. Šeimos name – apie 13,1 m³ betono ir 26,2 m³ smėlio. Dabar tai rodoma skirtuke „Brigadai“, PDF ir CSV („Patikrinkite prieš užsakydami“); į kainą neįtraukta, nes tam reikia kainų sesijos sprendimo.
3. **Rūsio sienų pado sąraše nėra.** Matmenų neskaičiavau – tai konstruktoriaus darbas; programa dabar apie tai įspėja.
4. **Sienos plane 400 mm, sluoksniai kartu 523 mm (name su rūsiu – 607 mm).** Statybinis plotas lentelėje skaičiuotas pagal planą, todėl sutampa, bet pastačius pagal sluoksnius namo išorė būtų platesnė. Programa dabar apie tai įspėja prieš žymint pamatus.
5. **Stogo nuostoliai skaičiuojami su pastoviu ploto daugikliu 1,1.** Pagal tikrą šlaitą būtų 1 ÷ cos α (30° – 1,15; 40° – 1,31). Nepakeista: tarp stogo ir kambarių dar yra perdanga ir nešildoma pastogė, jų įtaka nepatikrinta.
6. **Laikančioms vidinėms sienoms sąraše nurodyti 11,5 cm silikatiniai blokeliai**, o plane šios sienos 20,5 cm. Kiekis m² teisingas, blokelio storį turi patvirtinti konstruktorius. Perduota kainų sesijai.

<!-- RANKA -->

## Šeimos namas (`seimos-100`)

| Dydis | Skaičiavimas ranka | Ranka | Programa | Skirtumas |
|---|---|---:|---:|---:|
| Statybinis plotas, m² | (15,40 + 0,40) × (9,60 + 0,40) | 158,0 | 158,0 | 0,00 % |
| Bendrasis plotas (grindys tarp sienų), m² | 1 a. 130,85; kambarių 9, kiekvienas (ilgis − ½ sienų) × (plotis − ½ sienų) | 130,8 | 130,8 | 0,00 % |
| Juostinių pamatų ilgis, m | 50,00 (perimetras ašimis) + 9,20 + 9,30 | 68,5 | 68,5 | +0,00 % |
| Pamatų betonas, m³ | 50,00 × (0,40 × 1,20 + 0,70 × 0,30) + 18,50 × (0,205 × 1,00 + 0,505 × 0,30) | 41,1 | 41,1 | +0,00 % |
| Išorinių sienų mūras, m² | 50,00 × 3,05 − angos 22,61 + frontonai 2 × ½ × 10,00 × 2,89 | 158,8 | 158,8 | +0,03 % |
| Fasado plotas (išoriniu paviršiumi), m² | 51,60 × 3,05 − angos 22,61 + frontonai 28,87 | 163,6 | 163,6 | −0,02 % |
| Vidinės mūro sienos, m² | Σ laisvas ilgis × aukštis − angos: 18,50 × 2,80 − 6,72 | 45,1 | 45,1 | +0,06 % |
| Gipso kartono pertvaros, m² | 28,01 × 2,80 − 6,72 | 71,7 | 71,7 | −0,02 % |
| Perdangų plokštės, m² | 147,84 (1 perd.) | 147,8 | 147,8 | −0,03 % |
| Stogo šlaitų plotas, m² | (15,80 + 2 × 0,60) × (10,00 + 2 × 0,60) ÷ cos 30° | 219,9 | 219,9 | +0,02 % |
| Sąramos, m | 14 angų Σ plotis 13,90 + 14 × 0,50 atramoms (angos > 2,4 m – plieninės sijos) | 20,9 | 20,9 | +0,00 % |
| Langų plotas, m² | 10 langų Σ plotis × aukštis | 20,5 | 20,5 | 0,00 % |
| Stogo mineralinė vata, m³ | 219,85 × 0,40 | 87,9 | 88,0 | +0,02 % |
| Keraminiai blokeliai 25 cm, vnt | 158,76 × 10,7 vnt/m² | 1699 | 1699 | +0,03 % |
| Grindų EPS (1 aukštas ant grunto + 2 aukšto pagrindas 15 cm), m³ | 130,85 × 0,25 | 32,7 | 32,7 | +0,01 % |
| Sienos U, W/(m²·K) | 1 ÷ (0,13 + 0,015/0,57 + 0,25/0,18 + 0,25/0,031 + 0,008/1 + 0,04) | 0,104 | 0,104 | 0,00 % |
| Stogo U, W/(m²·K) | 1 ÷ (0,10 + 0,0125/0,21 + 0,4/0,037 + 0,10) | 0,090 | 0,090 | 0,00 % |
| Grindų ant grunto U, W/(m²·K) | B′ = 147,84 ÷ (½ × 50,00) = 5,91; dt = 0,40 + 2 × (0,17 + 0,014/0,18 + 0,07/1,4 + 0,25/0,035 + 0,1/1,65 + 0,04) = 15,48; 2 ÷ (0,457 × 5,91 + 15,48) | 0,110 | 0,110 | 0,00 % |
| Šilumos poreikis prie −23 °C, kW | sienos 501 + langai 665 + durys 90 + stogas 588 + grindys 390 + tilteliai 551 + vidinės pertvaros 214 + vėdinimas ir oro pralaidumas 787 W | 3,79 | 3,75 | −1,07 % |
| Darbo valandos: pamatai, sienos, perdangos, stogo konstrukcija, grindų pagrindas, val. | 68,5 × 1,50 + 158,8 × 1,00 + 71,7 × 0,80 + 45,1 × 0,80 + 147,8 × 0,30 + 219,9 × 0,90 + 20,9 × 0,40 + 130,8 × 0,40 | 658 | 658 | +0,02 % |
| Visos darbo valandos, val. | viršuje 658 + kitos sąmatos eilutės (jų kiekiai – iš sąmatos, sudauginta ir susumuota iš naujo) 1826 | 2484 | 2484 | +0,00 % |

## Kompaktiškas dviaukštis (`kompaktiskas-110`)

| Dydis | Skaičiavimas ranka | Ranka | Programa | Skirtumas |
|---|---|---:|---:|---:|
| Statybinis plotas, m² | (9,60 + 0,40) × (8,60 + 0,40) | 90,0 | 90,0 | 0,00 % |
| Bendrasis plotas (grindys tarp sienų), m² | 1 a. 72,37 + 2 a. 72,17 − laiptų anga 4,00; kambarių 11, kiekvienas (ilgis − ½ sienų) × (plotis − ½ sienų) | 140,5 | 140,5 | 0,00 % |
| Juostinių pamatų ilgis, m | 36,40 (perimetras ašimis) + 8,20 | 44,6 | 44,6 | +0,00 % |
| Pamatų betonas, m³ | 36,40 × (0,40 × 1,20 + 0,70 × 0,30) + 8,20 × (0,205 × 1,00 + 0,505 × 0,30) | 28,0 | 28,0 | +0,00 % |
| Išorinių sienų mūras, m² | 36,40 × 3,10 − angos 14,42 + 36,40 × 2,95 − angos 7,07 + frontonai 2 × ½ × 9,00 × 3,78 | 232,7 | 232,7 | −0,01 % |
| Fasado plotas (išoriniu paviršiumi), m² | 38,00 × 3,10 + 38,00 × 2,95 − angos 21,49 + frontonai 33,98 | 242,4 | 242,4 | +0,00 % |
| Vidinės mūro sienos, m² | Σ laisvas ilgis × aukštis − angos: 8,20 × 2,80 − 3,78 | 19,2 | 19,2 | +0,10 % |
| Gipso kartono pertvaros, m² | 11,54 × 2,80 − 3,36 + 27,22 × 2,70 − 8,40 | 94,0 | 94,0 | −0,03 % |
| Perdangų plokštės, m² | 82,56 + 82,56 − laiptų anga 4,00 (2 perd.) | 161,1 | 161,2 | +0,05 % |
| Stogo šlaitų plotas, m² | (10,00 + 2 × 0,40) × (9,00 + 2 × 0,40) ÷ cos 40° | 138,2 | 138,2 | +0,03 % |
| Sąramos, m | 11 angų Σ plotis 11,60 + 11 × 0,50 atramoms (angos > 2,4 m – plieninės sijos) | 17,1 | 17,1 | 0,00 % |
| Langų plotas, m² | 9 langų Σ plotis × aukštis | 19,4 | 19,4 | −0,08 % |
| Stogo mineralinė vata, m³ | 138,16 × 0,40 | 55,3 | 55,3 | +0,03 % |
| Keraminiai blokeliai 25 cm, vnt | 232,72 × 10,7 vnt/m² | 2490 | 2490 | −0,01 % |
| Grindų EPS (1 aukštas ant grunto + 2 aukšto pagrindas 15 cm), m³ | 72,37 × 0,25 + 68,17 × 0,15 | 28,3 | 28,3 | +0,04 % |
| Sienos U, W/(m²·K) | 1 ÷ (0,13 + 0,015/0,57 + 0,25/0,18 + 0,25/0,031 + 0,008/1 + 0,04) | 0,104 | 0,104 | 0,00 % |
| Stogo U, W/(m²·K) | 1 ÷ (0,10 + 0,0125/0,21 + 0,4/0,037 + 0,10) | 0,090 | 0,090 | 0,00 % |
| Grindų ant grunto U, W/(m²·K) | B′ = 82,56 ÷ (½ × 36,40) = 4,54; dt = 0,40 + 2 × (0,17 + 0,014/0,18 + 0,07/1,4 + 0,25/0,035 + 0,1/1,65 + 0,04) = 15,48; 2 ÷ (0,457 × 4,54 + 15,48) | 0,114 | 0,114 | 0,00 % |
| Šilumos poreikis prie −23 °C, kW | sienos 787 + langai 765 + durys 90 + stogas 357 + grindys 195 + tilteliai 428 + vidinės pertvaros 182 + vėdinimas ir oro pralaidumas 860 W | 3,66 | 3,61 | −1,42 % |
| Darbo valandos: pamatai, sienos, perdangos, stogo konstrukcija, grindų pagrindas, val. | 44,6 × 1,50 + 232,7 × 1,00 + 94,0 × 0,80 + 19,2 × 0,80 + 161,1 × 0,30 + 138,2 × 0,90 + 17,1 × 0,40 + 140,5 × 0,40 | 626 | 626 | +0,01 % |
| Visos darbo valandos, val. | viršuje 626 + kitos sąmatos eilutės (jų kiekiai – iš sąmatos, sudauginta ir susumuota iš naujo) 1910 | 2536 | 2536 | +0,00 % |

## Namas su rūsiu (`su-rusiu`)

| Dydis | Skaičiavimas ranka | Ranka | Programa | Skirtumas |
|---|---|---:|---:|---:|
| Statybinis plotas, m² | (16,00 + 0,40) × (10,60 + 0,40) | 180,4 | 180,4 | +0,00 % |
| Bendrasis plotas (grindys tarp sienų), m² | rūsys 92,97 + 1 a. 151,58 − laiptų anga 4,05; kambarių 16, kiekvienas (ilgis − ½ sienų) × (plotis − ½ sienų) | 240,5 | 240,6 | +0,04 % |
| Juostinių pamatų ilgis, m | dalis be rūsio: 2 × 6,00 + 10,60 (kitos sienos stovi ant rūsio sienų) | 22,6 | 21,9 | −3,10 % **> 2 %** |
| Pamatų ir rūsio betonas, m³ | 22,60 × (0,40 × 1,20 + 0,70 × 0,30) + rūsio sienos 41,20 × 2,80 × 0,25 + plokštė 106,00 × 0,20 | 65,6 | 65,2 | −0,64 % |
| Išorinių sienų mūras, m² | 53,20 × 3,05 − angos 22,97 + frontonai 2 × ½ × 11,00 × 3,85 | 181,7 | 181,7 | +0,03 % |
| Fasado plotas (išoriniu paviršiumi), m² | 54,80 × 3,05 − angos 22,97 + frontonai 42,36 | 186,5 | 186,5 | −0,02 % |
| Vidinės mūro sienos (su rūsio), m² | Σ laisvas ilgis × aukštis − angos: 19,90 × 2,80 − 6,72 + rūsyje 34,48 × 2,50 − 10,08 | 125,1 | 125,1 | −0,00 % |
| Gipso kartono pertvaros, m² | 28,81 × 2,80 − 6,72 | 74,0 | 74,0 | +0,06 % |
| Perdangų plokštės, m² | 106,00 + 169,60 − laiptų anga 4,05 (2 perd.) | 271,6 | 271,6 | +0,02 % |
| Stogo šlaitų plotas, m² | (16,40 + 2 × 0,50) × (11,00 + 2 × 0,50) ÷ cos 35° | 254,9 | 254,9 | +0,00 % |
| Sąramos, m | 15 angų Σ plotis 14,50 + 15 × 0,50 atramoms (angos > 2,4 m – plieninės sijos) | 22,0 | 22,0 | +0,00 % |
| Langų plotas, m² | 11 langų Σ plotis × aukštis | 20,9 | 20,9 | 0,00 % |
| Stogo mineralinė vata, m³ | 254,90 × 0,40 | 102,0 | 102,0 | +0,00 % |
| Keraminiai blokeliai 25 cm, vnt | 181,65 × 10,7 vnt/m² | 1944 | 1944 | +0,03 % |
| Sienos U, W/(m²·K) | 1 ÷ (0,13 + 0,015/0,57 + 0,25/0,18 + 0,3/0,035 + 0,13) | 0,098 | 0,098 | +0,00 % |
| Stogo U, W/(m²·K) | 1 ÷ (0,10 + 0,0125/0,21 + 0,4/0,037 + 0,10) | 0,090 | 0,090 | 0,00 % |
| Rūsio grindų U, W/(m²·K) | B′ = 106,00 ÷ (½ × 41,20) = 5,15; dt = 0,40 + 2 × (0,17 + 0,014/0,18 + 0,07/1,4 + 0,25/0,035 + 0,1/1,65 + 0,04) = 15,48; 2 ÷ (0,457 × 5,15 + 16,66) (gylis z = 2,35, pridedama z/2) | 0,105 | 0,105 | 0,00 % |
| Rūsio sienų U, W/(m²·K) | dw = 2 × (0,13 + 0,01/0,57 + 0,25/2,3 + 0,24/0,035 + 0,04) = 14,31; 2 × 2 ÷ (π × 2,35) × (1 + 0,5 × 14,31 ÷ (14,31 + 2,35)) × ln(2,35 ÷ 14,31 + 1) | 0,118 | 0,118 | +0,00 % |
| Šilumos poreikis prie −23 °C, kW | sienos 871 + langai 823 + durys 90 + stogas 729 + grindys 561 + tilteliai 618 + vidinės pertvaros 346 + vėdinimas ir oro pralaidumas 1414 W | 5,45 | 5,50 | +0,82 % |
| Darbo valandos: pamatai, sienos, perdangos, stogo konstrukcija, grindų pagrindas, val. | 22,6 × 1,50 + 181,7 × 1,00 + 74,0 × 0,80 + 125,1 × 0,80 + 271,6 × 0,30 + 254,9 × 0,90 + 22,0 × 0,40 + 240,5 × 0,40 + 115,4 × 1,50 + 119,8 × 0,50 + 106,0 × 1,00 + 366,1 × 0,10 | 1166 | 1165 | −0,07 % |
| Visos darbo valandos, val. | viršuje 1166 + kitos sąmatos eilutės (jų kiekiai – iš sąmatos, sudauginta ir susumuota iš naujo) 2724 | 3890 | 3890 | −0,02 % |

<!-- RANKA -->
