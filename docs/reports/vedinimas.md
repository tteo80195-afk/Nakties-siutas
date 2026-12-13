# Vėdinimo balansas pagal patalpas – rankinis patikrinimas

Kodas: `app/js/engineering.js`:
- `Eng.VENT_NORM`, `ventReq`, `ventBalance`, `unitOf`;
- `ductD`, `ductDP`, `ventPressure`, `balSum`;
- skydelyje `balHTML`, PDF lape „Vėdinimo balansas“.

## Normos ir šaltiniai

STR 2.02.01:2004 „Gyvenamieji pastatai“ (suvestinė redakcija nuo 2024-06-18 iki 2026-12-31, e-seimas.lrs.lt, TAIS.226882):

- **257.3 p.**: į naudojamas patalpas tiekiamo oro kiekis turi būti ne mažesnis kaip **0,35 l/s vienam m²** patalpos ploto (1,26 m³/h·m²).
- **19 lentelė** „Priverstinio ištraukiamojo vėdinimo galia“:

| Patalpa | Minimali galia |
|---|---|
| Virtuvė | 10 l/s (36 m³/h) |
| Virtuvėlė (virtuvės niša) | 15 l/s (54 m³/h) |
| Vonia su atidaromu langu | 10 l/s (36 m³/h) |
| Vonia be atidaromo lango | 15 l/s (54 m³/h) |
| Tualetas su praustuvu | 10 l/s (36 m³/h) |
| Skalbykla, džiovykla | 10 l/s (36 m³/h) |

Užduotyje minėtas STR 2.09.02:2005 „Šildymas, vėdinimas ir oro kondicionavimas“ nustato bendrus reikalavimus sistemoms. Gyvenamųjų patalpų oro kiekiai yra STR 2.02.01:2004, todėl naudojami jie.

Miegamiesiems pridėta 7 l/s žmogui (25,2 m³/h). Tai EN 16798-1 II kategorijos reikšmė, **TODO-patikrinti**. Žmonių skaičius:
- miegamasis ≥ 11 m² – 2 žmonės, mažesnis – 1;
- vaikų kambarys ir kabinetas – 1.

## Metodas

1. **Norma.** Tiekimo patalpoms: max(0,35 l/s·m² × A, žmonės × 7 l/s). Šalinimo patalpoms – 19 lentelė. Virtuvė svetainėje (yra virtuvės baldų) laikoma virtuvės niša: 15 l/s.
2. **Komforto kiekis.** Projektinis kiekis = max(norma, ankstesnė komforto taisyklė), suapvalinta iki 5 m³/h aukštyn. Komforto taisyklės: virtuvė 60, vonia 50, WC 25, skalbykla 30 m³/h, svetainė ≥ 0,5 1/h.
3. **Balansas** (tik su rekuperatoriumi). Mažesnės pusės kiekiai dauginami iš k = didesnė suma / mažesnė suma. Tada apvalinami po 5 m³/h didžiausių liekanų metodu, todėl tiekimas ir šalinimas sutampa tiksliai.
4. **Rekuperatorius.** max(projektinis srautas, 0,5 1/h) × 1,25 → artimiausias iš 150, 200, 250, 300, 350, 400, 500, 600, 800 m³/h.
5. **Ortakiai.** Skersmuo – mažiausias iš Ø100, 125, 160, 200, 250, kai greitis ≤ 3 m/s atšakoje (vienas difuzorius) ir ≤ 5 m/s magistralėje (keli difuzoriai, šachta, lauko oras).
6. **Slėgis iki kiekvieno difuzoriaus:**
   - trintis R · L, kur R = λ / d · ρv²/2 ir λ = 0,11 · (k/d + 68/Re)^0,25 (Altšulis, cinkuota skarda k = 0,15 mm, ρ = 1,2 kg/m³, ν = 1,5·10⁻⁵ m²/s);
   - kiekviena atkarpa baigiasi jungtimi (posūkis ar trišakis): ζ = 0,4;
   - atsišakojimas į difuzorių: ζ = 1,0;
   - difuzorius: 30 Pa tiekimo, 25 Pa šalinimo.

   Toliausias – didžiausio nuostolio difuzorius. Išorinis slėgis = toliausias kelias + lauko oro (išmetimo) ortakis su grotelėmis 20 Pa + slopintuvas 10 Pa. Prielaidos – **TODO-patikrinti** pagal gamintojo duomenis.

Rankiniam patikrinimui atkarpų sąrašas paimtas per `N.Eng.debug.vent` (tik testams).

## 1. seimos-100

### Patalpų normos ir projektiniai kiekiai, m³/h

| Patalpa | A, m² | Rankinis skaičiavimas | Norma | Programa | Komfortas | Po balanso |
|---|---|---|---|---|---|---|
| Virtuvė su svetaine | 50,9 | T: 0,35 × 3,6 × 50,9 = 64,1; Š (niša): 54 | T 64 / Š 54 | T 64 / Š 54 | T 75 / Š 60 | T 75 / Š 70 |
| Tėvų miegamasis | 14,5 | max(1,26 × 14,5 = 18,3; 2 × 25,2 = 50,4) = 50,4 | T 50 | T 50 | T 55 | T 55 |
| Vaikų kambarys | 10,1 | max(12,7; 25,2) = 25,2 | T 25 | T 25 | T 30 | T 30 |
| Vaikų kambarys | 9,5 | max(12,0; 25,2) = 25,2 | T 25 | T 25 | T 30 | T 30 |
| WC | 4,6 | 10 l/s | Š 36 | Š 36 | Š 40 | Š 45 |
| Vonia (langas atidaromas) | 9,7 | 10 l/s | Š 36 | Š 36 | Š 50 | Š 60 |
| Techninė patalpa | 8,1 | norma nenustato | – | – | Š 15 | Š 15 |

Komforto kiekiai: virtuvės niša max(54, 60) = 60, WC max(36, 25) = 36 → 40 (iki 5 aukštyn), vonia max(36, 50) = 50.

Balansas. Tiekimas 75 + 55 + 30 + 30 = 190, šalinimas 60 + 40 + 50 + 15 = 165, k = 190 / 165 = 1,1515.

| Šalinimas | × k | / 5 | Sveikoji dalis | Liekana | +1? | Rezultatas |
|---|---|---|---|---|---|---|
| Virtuvės niša 60 | 69,09 | 13,82 | 13 | 0,82 | taip | 70 |
| WC 40 | 46,06 | 9,21 | 9 | 0,21 | – | 45 |
| Vonia 50 | 57,58 | 11,52 | 11 | 0,52 | taip | 60 |
| Techninė 15 | 17,27 | 3,45 | 3 | 0,45 | – | 15 |

Sveikųjų dalių suma 36 × 5 = 180, trūksta 2 dalių, jos tenka didžiausioms liekanoms (0,82 ir 0,52). Šalinimas 190 = tiekimui 190. **Programa: 190 / 190, k 1,15 – sutampa.**

Rekuperatorius: max(190, 0,5 1/h = 180) × 1,25 = 237,5 → **250 m³/h**. Programa: 250.

### Slėgis iki toliausio tiekimo difuzoriaus (Tėvų miegamasis, 55 m³/h)

Kelias nuo rekuperatoriaus 13,06 m.

| q, m³/h | Ø | L, m | jungtys | v, m/s | pd, Pa | Re | λ | R, Pa/m | Trintis, Pa | Jungtys ζ 0,4, Pa |
|---|---|---|---|---|---|---|---|---|---|---|
| 55 | Ø100 | 3,70 | 3 | 1,95 | 2,28 | 13 000 | 0,0315 | 0,718 | 2,7 | 2,7 |
| 85 | Ø100 | 4,95 | 2 | 3,01 | 5,44 | 20 100 | 0,0291 | 1,583 | 7,8 | 4,4 |
| 115 | Ø100 | 4,14 | 3 | 4,07 | 9,94 | 27 100 | 0,0277 | 2,753 | 11,4 | 11,9 |
| 190 | Ø125 | 0,27 | 1 | 4,30 | 11,09 | 35 800 | 0,0260 | 2,307 | 0,6 | 4,4 |

Skersmenų patikra:
- 55 m³/h atšakoje Ø100: 1,95 ≤ 3 m/s;
- 85 ir 115 m³/h magistralėje Ø100: 3,01 ir 4,07 ≤ 5 m/s;
- 190 m³/h: Ø100 duotų 6,7 m/s, todėl parenkamas Ø125 – 4,30 m/s.

Visi skersmenys sutampa su programa.

Suma:
- trintis 22,5 Pa;
- jungtys 23,4 Pa;
- atsišakojimas 1,0 × 2,28 = 2,3 Pa;
- difuzorius 30 Pa.

Iš viso **78,2 Pa**. Programa: **78,1 Pa (+0,1 %)**.

Šalinimo pusėje toliausias – virtuvės niša (70 m³/h, 17,26 m): programa 78,9 Pa. Išorinis slėgis:
- tiekimo: 78,1 + lauko oro ortakis Ø125 0,85 m (35,3 Pa su grotelėmis 20 Pa ir trimis jungtimis) + slopintuvas 10 = **123 Pa**;
- šalinimo: **125 Pa**.

Rekuperatoriaus darbo taškas – 190 m³/h, 125 Pa.

## 2. dviaukstis-180

### Patalpų normos, m³/h

| Patalpa | A, m² | Rankinis skaičiavimas | Programa (norma) | Projektas |
|---|---|---|---|---|
| Virtuvė su svetaine | 62,5 | T 1,26 × 62,5 = 78,8; Š niša 54 | T 79 / Š 54 | T 90 / Š 65 |
| Kabinetas | 12,9 | max(16,3; 25,2) = 25,2 | T 25 | T 30 |
| Miegamasis | 16,2 | max(20,4; 50,4) = 50,4 | T 50 | T 55 |
| Darbo kambarys | 17,8 | max(22,4; 25,2) = 25,2 | T 25 | T 30 |
| Vaikų kambarys | 13,2 | max(16,6; 25,2) = 25,2 | T 25 | T 50 (komfortas ≥ 11 m² – 50) |
| Vaikų kambarys | 13,0 | max(16,4; 25,2) = 25,2 | T 25 | T 50 |
| WC | 6,6 | 10 l/s | Š 36 | Š 45 |
| Vonia (×2) | 11,3 ir 10,0 | 10 l/s (atidaromas langas) | Š 36 | Š 55 |
| Skalbykla | 13,2 | 10 l/s | Š 36 | Š 45 |
| Sandėliukas, techninė, drabužinė | – | norma nenustato | – | Š 10 / 15 / 15 |

Tiekimas 305, šalinimas 280 → k = 1,089 → šalinimas 305. Programa: 305 / 305.

Rekuperatorius: max(305, 0,5 1/h = 374) × 1,25 = 467,5 → **500 m³/h**. Programa: 500.

### Slėgis iki toliausio tiekimo difuzoriaus (Miegamasis, 2 aukštas, 55 m³/h)

Kelias 21,63 m, su ortakių šachta 3,10 m.

| q, m³/h | Ø | L, m | jungtys | v, m/s | pd, Pa | Re | λ | R, Pa/m | Trintis, Pa | Jungtys, Pa |
|---|---|---|---|---|---|---|---|---|---|---|
| 305 | Ø160 | 0,35 | 2 | 4,21 | 10,63 | 44 900 | 0,0245 | 1,628 | 0,6 | 8,5 |
| 230 | Ø160 | 0,07 | 1 | 3,18 | 6,07 | 33 900 | 0,0256 | 0,971 | 0,1 | 2,4 |
| 185 (šachta) | Ø125 | 3,10 | 1 | 4,19 | 10,53 | 34 900 | 0,0261 | 2,199 | 6,8 | 4,2 |
| 185 | Ø125 | 0,07 | 1 | 4,19 | 10,53 | 34 900 | 0,0261 | 2,199 | 0,2 | 4,2 |
| 85 | Ø100 | 6,99 | 3 | 3,01 | 5,44 | 20 100 | 0,0291 | 1,583 | 11,1 | 6,5 |
| 55 | Ø100 | 11,05 | 5 | 1,95 | 2,28 | 13 000 | 0,0315 | 0,718 | 7,9 | 4,6 |

Suma:
- trintis 26,7 Pa;
- jungtys 30,4 Pa;
- atsišakojimas 2,3 Pa;
- difuzorius 30 Pa.

Iš viso **89,4 Pa**. Programa: **89,2 Pa (+0,2 %)**.

Išorinis slėgis: programa – tiekimo 137 Pa, šalinimo 130 Pa (lauko oro ir išmetimo ortakiai Ø160 po ~3,3 m). Python skriptas, skaičiuojantis tomis pačiomis formulėmis, visus keturis toliausius kelius ir išorinius slėgius atkūrė tiksliai.

## Išvada

| Rodiklis | seimos-100 | dviaukstis-180 | Leidžiama |
|---|---|---|---|
| Patalpų normos (rankinis / programa) | sutampa (apvalinimas iki 1 m³/h) | sutampa | ±5 % |
| Balansas | 190 / 190 | 305 / 305 | – |
| Slėgis iki toliausio difuzoriaus | +0,1 % | +0,2 % | ±5 % |

Visi 28 šablonai:
- tiekimas ir šalinimas sutampa tiksliai;
- rekuperatoriai 150–800 m³/h;
- išorinis slėgis 90–184 Pa;
- didžiausias greitis ≤ 5 m/s;
- ortakiai Ø100–200.

Sąmatoje:
- Ø160 ir didesni ortakiai – INZ-71;
- Ø100–125 – INZ-72 (anksčiau visos atšakos buvo Ø125).

## Pasekmės kitiems skaičiavimams

Subalansuoti kiekiai naudojami šilumos nuostolių skaičiavime (vėdinimo dalis). Pavyzdžiui, seimos-100:
- tėvų miegamasis: 495 → 510 W;
- vonia: 478 → 492 W;
- vonios grindinio šildymo žingsnis 20 → 15 cm.

`silumos-nuostoliai.md` atnaujinta, rankinis skaičiavimas vėl sutampa (0,0 % ir +0,1 %).

## Apribojimai (TODO-patikrinti)

- 7 l/s žmogui (EN 16798-1) – ne STR reikalavimas, o projektavimo prielaida.
- ζ reikšmės, difuzorių 30 / 25 Pa, grotelių 20 Pa ir slopintuvo 10 Pa – tipinės. Tikslinti pagal parinktą įrangą.
- Atkarpų ilgiai – plane, be vertikalių nuleidimų iki difuzoriaus (~0,3 m kiekvienam).
- Natūralios ventiliacijos namui (be rekuperacijos) rodomi tik normos kiekiai, be balanso ir slėgio.
