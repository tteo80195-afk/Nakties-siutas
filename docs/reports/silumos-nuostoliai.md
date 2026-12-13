# Šilumos nuostoliai pagal patalpas (EN 12831, supaprastintai) – patikra rankiniu skaičiavimu

Data: 2026-12-13. Modulis: `app/js/engineering.js` (`heatLoss`, `sizeUFH`, `sizeSource`; rezultatas – `p.eng.sum.heat.loss`). U reikšmės imamos iš `N.Norms.energy(p)` ir `N.Norms.U` (`app/js/norms.js`), todėl sutampa su energinio naudingumo skaičiavimu ir nedubliuojamos.

## Metodas

Kiekvienai patalpai Φ = Φ_T + Φ_V, W.

### Projektinės temperatūros

- **Lauke:** θe = −23 °C (Vilnius, šalčiausių 5 parų vidurkis). TODO-patikrinti: RSN 156-94 „Statybinė klimatologija“ ir STR 2.09.04:2008. Kitur Lietuvoje maždaug −22 °C, pajūryje −18 °C. Reikšmę galima pakeisti per `p.utilities.te`.
- **Viduje:** 20 °C; vonioje ir pirtyje 24 °C.
- **Nešildomos patalpos:** techninėje ir sandėliuke 15 °C. Jos šildomos per pertvaras ir į bendrą galią neįskaičiuojamos. Garaže 5 °C.

### Φ_T – perdavimas

Φ_T = Σ A·U·(θi − θe) + šiluminiai tilteliai + pertvaros.

| Atitvara | Kaip skaičiuojamas plotas | U |
|---|---|---|
| Išorinė siena | kraštinės ilgis ašimis × aukšto aukštis su perdanga, atėmus angas | `uWall` |
| Langai | w × h | pagal rėmą (`N.Norms.U.win`) |
| Lauko durys | w × h | `N.Norms.U.door` |
| Stogas / perdanga | dalis, virš kurios nėra šildomos patalpos. Po šlaitiniu stogu: perdanga × 1,1, pastogėje – šlaito plotas | `uRoofLow` / `uRoof` |
| Grindys ant grunto | patalpos plotas ašimis | `uFloor` × grunto pataisa `fF` |
| Grindys virš lauko ar garažo | plotas | 0,15 |

Šiluminiai tilteliai: +0,02 W/(m²·K) visam patalpos apvalkalui. Pirmame aukšte dar pridedamas pamatų mazgas Ψ × išorinių sienų ilgis (PAM-01: Ψ = 0,1 W/(m·K)).

Pertvaros į vėsesnes patalpas: U = 1,0 W/(m²·K) (TODO-patikrinti pagal konstrukciją), į garažą 0,3. Plotas = ilgis × patalpos aukštis. Šiltesnė kaimynystė nuostolių nemažina – tai atsarga.

### Φ_V – vėdinimas

Φ_V = 0,34 · V̇ · ΔT, W (V̇ – m³/h).

Su rekuperacija:
- tiekiamas oras patenka po rekuperatoriaus (η = 0,8, kaip energiniame naudingume): 0,34 · q_tiek · (1 − η) · ΔT;
- į šalinimo patalpas oras perteka iš kitų patalpų, todėl šildoma tik nuo 20 °C: 0,34 · q_šal · (θi − 20);
- infiltracija 0,03 1/h (n50 0,6 / 20).

Be rekuperacijos: 0,34 · (max(0,5·V, q_šal) + 0,15·V) · ΔT.

### Grindinis šildymas (EN 1264, supaprastintai)

- **Charakteristika:** q = K_H · Δθ_H, kur Δθ_H – vidutinis logaritminis vandens ir patalpos temperatūrų skirtumas.
- **K_H, W/(m²·K)** (TODO-patikrinti pagal gamintojo lenteles):
  - plytelės: 6,7 / 5,8 / 5,0;
  - medis: 4,9 / 4,4 / 3,9 (žingsniui 10 / 15 / 20 cm).
- **Riba:** q ≤ 100 W/m² (paviršius ≤ 29 °C, vonioje ≤ 33 °C).
- **Tiekimo temperatūra:** žemiausia iš 35 / 38 / 40 / 45 °C (grąža −5 K), kuria patenkinamos visos patalpos, kurias grindimis apskritai įmanoma patenkinti.
- **Žingsnis:** kiekvienai patalpai – didžiausias iš 20 / 15 / 10 cm, kuris dar atiduoda reikiamą q.
- **Aktyvus plotas:** patalpos plotas atėmus virtuvės, vonios, dušo, unitazo, spintų ir laiptų plotą.
- **Žiedai:** vamzdis = aktyvus plotas / žingsnis + 2 × atstumas iki kolektoriaus; žiedas ≤ 100 m.
- **Trūkumas:** jei grindys nepadengia nuostolių daugiau kaip 50 W, rodomas įspėjimas ir siūlomas papildomas radiatorius. Jis įtraukiamas į sąmatą (INZ-21).

### Šilumos šaltinis

P = (Σ šildomų patalpų Φ + karštas vanduo 0,25 kW × žmonės) × 1,1. Rezultatas suapvalinamas iki standartinio dydžio (4, 5, 6, 8, 10, 12, 14, 16, 20… kW). Šilumos siurblio kaina įskaičiuota iki 8 kW; daugiau – INZ-86 už kiekvieną kW.

## Rankinis skaičiavimas: „Šeimos namas“ (seimos-100)

Duomenys:
- vieno aukšto namas: aukštis 280 cm, perdanga 30 cm, sienos aukštis h = 3,10 m;
- dvišlaitis stogas, pastogė nešildoma;
- pamatai PAM-01;
- U: sienos 0,125, perdanga 0,12, grindys 0,15 × 0,6 = 0,09 W/(m²·K);
- langai pvcA, U = 0,75;
- rekuperacija η = 0,8;
- θe = −23 °C.

### 1. Tėvų miegamasis

Patalpa (ašimis): x 580…960, y 0…420 cm. Plotas ašimis 15,96 m², grynasis 14,47 m². Išorinė siena – tik šiaurinė, 3,80 m. Langas 150 × 150 cm. ΔT = 20 − (−23) = 43 K.

| Dalis | Rankinis skaičiavimas | W | Programa |
|---|---|---|---|
| Siena | (3,80 × 3,10 − 2,25) = 9,53 m² × 0,125 × 43 | 51,2 | 51 |
| Langas | 2,25 × 0,75 × 43 | 72,6 | 73 |
| Perdanga po šaltu stogu | 15,96 × 1,1 = 17,56 m² × 0,12 × 43 | 90,6 | 91 |
| Grindys | 15,96 × 0,09 × 43 | 61,8 | 62 |
| Tilteliai | (9,53 + 2,25 + 17,56 + 15,96) = 45,30 m² × 0,02 × 43 = 38,96; pamatų mazgas 0,1 × 3,80 × 43 = 16,34 | 55,3 | 55 |
| Pertvaros | visi kaimynai 20 °C | 0 | 0 |
| **Φ_T** | | **331,5** | **331** |
| Vėdinimas | tiekiama 55 m³/h (subalansuotas srautas, žr. vedinimas.md): 0,34 × 55 × 0,2 × 43 = 160,8; infiltracija 0,34 × 0,03 × (14,47 × 2,8 = 40,5 m³) × 43 = 17,8 | 178,6 | 179 |
| **Φ** | | **510,1 W** | **510 W** (0,0 %) |

Grindinis šildymas:
- aktyvus plotas 13,0 m² (atėmus spintą);
- q = 510 / 13,0 = 39 W/m²;
- tiekimas 38/33 °C: Δθ_H = 5 / ln(18/13) = 15,4 K;
- medis, 20 cm: 3,9 × 15,4 = 60 W/m² ≥ 39, todėl **žingsnis 20 cm**. Programa: 20 cm;
- vamzdis 13,0 / 0,20 = 65 m + atstumas iki kolektoriaus.

### 2. Vonia

Patalpa (ašimis): x 970…1250, y 570…960 cm. Plotas ašimis 10,92 m², grynasis 9,72 m². Išorinė siena – pietinė, 2,80 m, su langu 60 × 90 cm. θi = 24 °C, ΔT = 47 K.

Kaimynai:
- vakaruose WC (20 °C), 3,90 m;
- šiaurėje koridorius (20 °C), 2,80 m;
- rytuose techninė patalpa (15 °C), 3,90 m.

| Dalis | Rankinis skaičiavimas | W | Programa |
|---|---|---|---|
| Siena | (2,80 × 3,10 − 0,54) = 8,14 m² × 0,125 × 47 | 47,8 | 48 |
| Langas | 0,54 × 0,75 × 47 | 19,0 | 19 |
| Perdanga | 10,92 × 1,1 = 12,01 m² × 0,12 × 47 | 67,7 | 68 |
| Grindys | 10,92 × 0,09 × 47 | 46,2 | 46 |
| Tilteliai | (8,14 + 0,54 + 12,01 + 10,92) = 31,61 m² × 0,02 × 47 = 29,7; pamatų mazgas 0,1 × 2,80 × 47 = 13,2 | 42,9 | 43 |
| Pertvaros | (3,90 + 2,80) × 2,80 × 1,0 × (24 − 20) = 75,0; 3,90 × 2,80 × 1,0 × (24 − 15) = 98,3 | 173,3 | 173 |
| **Φ_T** | | **396,9** | **397** |
| Vėdinimas | šalinama 60 m³/h (subalansuotas srautas), oras perteka 20 °C: 0,34 × 60 × 4 = 81,6; infiltracija 0,34 × 0,03 × (9,72 × 2,8 = 27,2 m³) × 47 = 13,1 | 94,7 | 95 |
| **Φ** | | **491,6 W** | **492 W** (+0,1 %) |

Grindinis šildymas:
- aktyvus plotas 8,4 m² (atėmus vonią ir dušą);
- q = 492 / 8,4 = 58,6 W/m²;
- Δθ_H = 5 / ln(14/9) = 11,3 K;
- plytelės: 20 cm – 5,0 × 11,3 = 56,6 W/m² < 58,6, 15 cm – 5,8 × 11,3 = 65,6 W/m² ≥ 58,6, todėl **žingsnis 15 cm**;
- didžiausia galia, esant 10 cm žingsniui: 6,7 × 11,3 = 76 W/m². Programa: 15 cm, qCap 76 W/m².

### Visas namas

| | Programa |
|---|---|
| Šildomų patalpų Φ | 4,15 kW (perdavimas 3,36 kW, vėdinimas 0,79 kW) |
| Šilumos šaltinis | (4,15 + 4 žm. × 0,25) × 1,1 = 5,7 → **6 kW** |
| Grindinio šildymo tiekimas | 38/33 °C |
| Patikra su energiniu naudingumu | `N.Norms.energy` H × ΔT = 4,13 kW (skirtumas < 1 %; vėdinimas čia skaičiuojamas pagal tikrus subalansuotus difuzorių srautus) |

## Išvada

Abiejų patalpų rankinis skaičiavimas sutampa su programa: miegamajame skirtumas 0,0 %, vonioje +0,1 %. Tai patenka į reikalaujamą ±3 %.

*Atnaujinta po vėdinimo balanso (vedinimas.md): tiekimo ir šalinimo kiekiai subalansuoti, todėl miegamajame tiekiama 55 m³/h (buvo 50), vonioje šalinama 60 m³/h (buvo 50), o vonios grindinio šildymo žingsnis tapo 15 cm.*

Visų 28 šablonų suma skiriasi nuo energinio naudingumo H × ΔT ne daugiau kaip ~10 %. Šilumos siurbliai siūlomi 4–12 kW, tiekimas 35–38 °C (cabin-40 – 45 °C).

Sistema patikrinta ir su stiklingu kambariu: langai 260 × 250, U = 1,2, sienos šiltinimas 5 cm, be rekuperacijos. Tada rodomas įspėjimas „grindinis šildymas atiduoda tik ~808 W iš 1088 W…“, į sąmatą įtraukiami 2 papildomi radiatoriai (INZ-21) ir 12 kW šilumos siurblys (INZ-86 × 4 kW).

### Sąmatos eilutės

| Kodas | Kas | Kada |
|---|---|---|
| INZ-85 | Grindinio šildymo vamzdis, tankesnis žingsnis 10 cm (priedas, m) | patalpoms, kurioms reikia 10 cm žingsnio |
| INZ-21 | Papildomi radiatoriai | kai grindys nepadengia nuostolių |
| INZ-86 | Šilumos siurblio galios priedas, kW virš 8 kW | tik oras–vanduo ir geoterminiams |

Esamos eilutės (kolektoriai INZ-77, termostatai INZ-78, grindinis šildymas pagal plotą) nesikeičia.

### Apribojimai (TODO-patikrinti)

- Projektinė lauko temperatūra ir K_H lentelė.
- Pertvarų U.
- Nėra papildomos galios po temperatūros sumažinimo (EN 12831 Φ_RH).
- Grindų danga nustatoma pagal medžiagos tekstūrą (plytelės ar medis).
- Aukštų perdangos tarp šildomų patalpų nuostolių neturi.
