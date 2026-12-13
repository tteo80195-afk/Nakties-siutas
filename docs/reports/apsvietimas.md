# Apšvietimo patikra – šviesos srauto metodas

Kodas: `app/js/engineering.js`:
- `Eng.LUX`, `luxNeed`, `setAutoLm`, `Eng.lux`, `Eng.fixLux`;
- skydelyje `luxHTML` ir „Elektros patikra“, PDF lape „Apšvietimo patikra“.

## Normos ir šaltiniai

STR 2.02.01:2004 „Gyvenamieji pastatai“ (suvestinė redakcija nuo 2024-06-18, e-seimas.lrs.lt, TAIS.226882).

**15 lentelė.** „Patalpų dirbtinės apšvietos parametrai“. Tikrinama apatinė intervalo riba:

| Patalpa | Norma, lx | Plokštuma |
|---|---|---|
| Bendrasis kambarys (svetainė) | 150–300 | H 0,8 m |
| Miegamasis | 100–200 | H 0,8 m |
| Virtuvė, virtuvės niša | 100–200 | H 0,8 m |
| Valgomasis | 100–200 | H 0,8 m |
| Kabinetas, biblioteka | 300 | H 0,8 m |
| Koridorius, holas, vestibiulis | 50 | grindys |
| Skalbykla | 100 | H 0,8 m |
| Vonia, tualetas | 75 | V virš plautuvės |
| Rūbinė | 100 | grindys |
| Sandėliukas | 50 | grindys |
| Sauna | 100 | grindys |
| Treniruočių kambarys | 150 | grindys |

Programos priskyrimai pagal analogiją:
- vaikų kambarys, kino kambarys, „kambarys“ – kaip miegamasis (100 lx);
- techninė patalpa – kaip skalbykla (100 lx).

Vonioje norma nustatyta vertikaliai plokštumai virš plautuvės. Programa supaprastintai tikrina horizontalią 0,8 m plokštumą (**TODO-patikrinti**).

**216.1 p.** „Atstumas nuo bet kurio taško buto patalpoje iki artimiausio šviestuvo turi būti ne toliau kaip 4 m“.

EN 12464-1 gyvenamiesiems namams netaikomas. Iš jo paimtas tik skaičiavimo principas.

## Metodas

E = Φ · UF · MF / A, kur:

- A – grynasis patalpos plotas, m²;
- patalpos indeksas k = A / (hm · (a + b)), hm = H − plokštumos aukštis, a + b = pusė perimetro (sienų ašimis);
- UF – naudingumo koeficientas pagal k. Lentelė: 0,6 → 0,35; 0,8 → 0,42; 1,0 → 0,48; 1,25 → 0,53; 1,5 → 0,57; 2 → 0,62; 2,5 → 0,66; 3 → 0,69; 4 → 0,72; 5 → 0,74 (interpoliuojama). Atspindžiai: lubos 0,7, sienos 0,5, grindys 0,2. **TODO-patikrinti** pagal šviestuvo gamintojo UF lentelę;
- MF = 0,8.

Reikalingas srautas Φ_reik = E_norm · A / (UF · MF).

Šviestuvų srautas parenkamas automatiškai: katalogo ir automatiniams lubiniams šviestuvams – iš eilės 800, 1100, 1600, 2000, 2500, 3000, 3500, 4000 lm, ne daugiau 4000 lm vienam. Tai „šviestuvo parinkimas“, jis išsaugomas `p.eng.sum.elec.luxCat` ir taškų `lm`. Fiksuotas srautas:
- pakabinamas – 1000 lm;
- taškinis – 450 lm;
- sieninis – 500 lm;
- LED juosta – 800 lm.

Atstumas iki artimiausio šviestuvo tikrinamas 25 cm tinkleliu. Patalpa tikrinama sienų ašimis, todėl rezultatas atsargus.

**„Pataisyti“** (`Eng.fixLux`):
1. pirmiausia padidina lubinių šviestuvų srautą (iki 4000 lm);
2. jei nepakanka arba > 4 m, prideda lubinį šviestuvą (2500 → 4000 lm) ten, kur labiausiai sumažėja didžiausias atstumas iki artimiausio šviestuvo. Laikomasi ≥ 80 cm nuo sienų ašių, ≥ 60 cm nuo kitų šviestuvų, ≥ 40 cm nuo difuzorių ir ≥ 55 cm nuo detektorių;
3. kartoja, kol patalpa atitinka normą (iki 8 šviestuvų). Jei griežtų atstumų nepavyksta išlaikyti, jie sušvelninami iki 50 cm nuo sienų ašių ir 40 cm tarp šviestuvų.

Nauji šviestuvai prijungiami prie patalpos jungiklio ir apšvietimo grandinės. Tai vienas atšaukimo žingsnis.

## Rankinis patikrinimas – seimos-100 (H = 2,80 m)

### 1. Tėvų miegamasis

Ašimis 3,80 × 4,20 m, grynasis A = 14,50 m² (`N.Norms.netArea`, kaip plotų lentelėje). Vienas katalogo lubinis šviestuvas (770; 217).

| Žingsnis | Rankinis skaičiavimas | Programa |
|---|---|---|
| hm | 2,80 − 0,80 = 2,00 m | – |
| k | 14,50 / (2,00 × (3,80 + 4,20)) = 0,906 | 0,906 |
| UF | 0,42 + (0,48 − 0,42) × (0,906 − 0,8) / 0,2 = 0,452 | 0,452 |
| Φ_reik | 100 × 14,50 / (0,452 × 0,8) = 4010 lm | 4011 |
| Parinkta | 4010 > 4000, todėl didžiausias – 4000 lm | 4000 |
| E | 4000 × 0,452 × 0,8 / 14,50 = 99,7 lx (≥ 99,5, t. y. apvalinant 100 – atitinka) | 99,7 → 100 lx, atitinka |
| Iki šviestuvo | kampas (592,5; 12,5): √(177,5² + 204,5²) = 2,71 m ≤ 4 | 2,7 m |

### 2. Vonia

Ašimis 2,80 × 3,90 m, A = 9,76 m², norma 75 lx.

| Žingsnis | Rankinis skaičiavimas | Programa |
|---|---|---|
| k | 9,76 / (2,00 × 6,70) = 0,728 | 0,728 |
| UF | 0,35 + 0,07 × (0,728 − 0,6) / 0,2 = 0,395 | 0,395 |
| Φ_reik | 75 × 9,76 / (0,395 × 0,8) = 2316 lm | 2316 |
| Parinkta | artimiausia didesnė pakopa – 2500 lm | 2500 |
| E | 2500 × 0,395 × 0,8 / 9,76 = 80,9 lx | 80,9 lx, atitinka |

### 3. Virtuvė su svetaine (per tamsi) ir „Pataisyti“

Ašimis 5,80 × 9,60 m, A = 50,97 m², norma 150 lx. Šviestuvai: pakabinamas virš stalo (1000 lm) ir katalogo lubinis (263; 701).

| Žingsnis | Rankinis skaičiavimas | Programa |
|---|---|---|
| k | 50,97 / (2,00 × 15,40) = 1,655 | 1,655 |
| UF | 0,57 + 0,05 × (1,655 − 1,5) / 0,5 = 0,585 | 0,585 |
| Φ_reik | 150 × 50,97 / (0,585 × 0,8) = 16 335 lm | 16 322 |
| Yra | 1000 + 4000 (didžiausias) = 5000 lm | 5000 |
| E | 5000 × 0,585 × 0,8 / 50,97 = 45,9 lx < 150 | 45,9 lx – per tamsu |
| Iki šviestuvo | kampas (12,5; 12,5) iki (337; 327): √(324,5² + 314,5²) = 4,52 m > 4 | 4,5 m – > 4 m |

„Pataisyti“ prideda šviestuvus po 4000 lm (programos rezultatas: pridėta 3, vietos (105; 105), (495; 105), (495; 855)):

| Pridėta | Srautas | E | Atitinka? |
|---|---|---|---|
| 1 | 9000 lm | 82,7 lx | ne |
| 2 | 13 000 lm | 119,5 lx | ne |
| 3 | 17 000 lm | 156,2 lx | taip; atstumas 3,46 m |

Programa: 156,2 lx, 3,46 m, atitinka. Prieš tai programa parodė įspėjimą „Virtuvė su svetaine: per tamsu – apšvieta ~46 lx, reikia ≥ 150 lx (STR 2.02.01 15 lentelė); iki artimiausio šviestuvo 4,5 m (≤ 4 m, 216.1 p.)“. Mygtukas „Pataisyti“ buvo ir skydelio lentelėje, ir „Elektros patikroje“. Atšaukus (Ctrl+Z) įspėjimas grįžta.

Visi rankiniai rezultatai sutampa su programa (skirtumai – tik apvalinimas, < 0,5 %). Plotas imamas `N.Norms.netArea` – tas pats kaip plotų lentelėje ir energiniame naudingume (agento B pataisa).

## Visi 28 šablonai

| Rodiklis | Reikšmė |
|---|---|
| Tikrinta patalpų | 329 |
| Per tamsios su esamais šviestuvais (net ir 4000 lm) | 88 |
| Iš jų dar ir > 4 m iki šviestuvo | 29 |
| Dažniausios | virtuvė su svetaine 26, kabinetas (300 lx) 17, miegamasis 14, vaikų kambarys 11 |
| Po „Pataisyti“ | visos 88 atitinka (pridedama 1–5 šviestuvai patalpai) |

Šablonuose dažniausiai būna vienas katalogo lubinis šviestuvas kambaryje. Didesniems miegamiesiems (> ~14 m²) ir kabinetams (300 lx) vieno šviestuvo nepakanka net ir su 4000 lm. Tai tikras normos neatitikimas, todėl įspėjimas rodomas.

## Apribojimai (TODO-patikrinti)

- UF lentelė ir MF 0,8 – tipinės reikšmės. Tikslinti pagal parinktus šviestuvus (gamintojo UF lentelė arba DIALux).
- Normuojama apšvieta tikrinama kaip vidutinė. Tolygumo (U0) norma gyvenamiesiems nenustato, todėl netikrinama.
- Vonios ir tualeto vertikali plokštuma virš praustuvo – supaprastinta į horizontalią.
- Vietinis apšvietimas (216.2 p., pvz., virš stalviršio) atskirai neskaičiuojamas.
