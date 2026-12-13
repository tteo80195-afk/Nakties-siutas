# Lauko inžinerinių tinklų tranšėjos – patikra rankiniu skaičiavimu

Data: 2026-12-13. Modulis: `app/js/engineering.js` (`N.Eng.trenches`, `N.Eng.trenchSVG`), kainos `app/js/prices.js`.

## Ką skaičiuoja programa

Trasos nuo namo įvadų iki gatvės pusės sklypo ribos (arba iki gręžinio ar valymo įrenginių):

| Tinklas | Pradžia | Pabaiga | Gylis | Plotis |
|---|---|---|---|---|
| Vandentiekis | vandentiekio įvadas (12 cm už išorinės sienos) | gatvės riba; jei vanduo iš gręžinio – gręžinys už namo | 1,8 m (žemiau įšalo) | 0,6 m |
| Nuotekos | kiekvienas nuotekų išvadas | gatvės riba (prisijungimo šulinys); jei vietiniai valymo įrenginiai – jie gatvės pusėje | 1,0 m pradžioje, toliau nuolydis 2 %; vidutinis gylis = 1,0 + 0,01 · L | 0,6 m |
| Elektra | išorinė siena arčiausiai skydo | apskaitos spinta sklypo riboje | 0,8 m | 0,4 m |
| Dujos (tik dujinis katilas) | išorinė siena prie katilinės, 1 m nuo vandens įvado | dujų skirstymo spintelė sklypo riboje | 1,0 m | 0,5 m |

- Trasos stačiakampės. Jei tiesiai į gatvę kelią užstoja namas, trasa apeina jį 1 m atstumu.
- Kad lygiagrečios trasos nesutaptų, kiekviena eina savo juosta: vanduo 0 cm, elektra 50 cm, nuotekos 100 cm, dujos 200 cm toliau nuo namo.
- Papildomas nuotekų išvadas jungiamas prie pagrindinės linijos, jei taip trumpiau nei atskirai iki gatvės.
- Ilgis L skaičiuojamas kaip atkarpų suma, m.
- Iškasos tūris V = L × plotis × gylis.
- Smėlio pagrindas ir apsauginis sluoksnis = L × plotis × 0,3 m.
- Užpylimas gruntu = V − smėlis.
- Apžiūros šuliniai: kiekvienai nuotekų trasai 1, ir dar po 1 kas 30 m.

Gatvės pusė imama iš `p.site.street`. Jei ji nenurodyta, nustatoma pagal įvažiavimą (artimiausias sklypo kraštas). Jei įvažiavimo nėra, imama apačia (S). Tada plane rodomas užrašas „Gatvės pusė numanoma – pasirinkite sklypo skiltyje „Gatvė““.

### Sąmatos eilutės (etapas „Inžinerija“)

| Kodas | Pavadinimas | Vnt. | Pastaba |
|---|---|---|---|
| PAM-04 | Lauko tinklų tranšėjų kasimas | m³ | esama žemės darbų kaina |
| PAR-06 | Tranšėjų užpylimas gruntu ir sutankinimas | m³ | esama |
| INZ-84 | Smėlio pagrindas ir apsauginis sluoksnis tranšėjose | m³ | nauja, įvertinimas |
| INZ-80 | Lauko vandentiekis PE Ø32 su signaline juosta | m | nauja, įvertinimas |
| INZ-81 | Lauko nuotekų vamzdynas PVC Ø160 | m | nauja, įvertinimas |
| INZ-82 | Nuotekų apžiūros šulinys Ø400 | vnt. | nauja, įvertinimas |
| INZ-83 | Lauko dujotiekis PE Ø32 | m | nauja, įvertinimas |
| ELE-70 | Įvado kabelis 4×16 mm² apsauginiame vamzdyje | m | nauja, įvertinimas |

Esami ELE-05 „Elektros įvadas“, INZ-06 „Prisijungimas prie miesto tinklų“ ir INZ-35 „Dujų įvadas“ lieka kaip prisijungimo mokesčiai ir įrenginiai, todėl kiekiai nesidubliuoja.

> Toliau esančios 1 ir 2 šablono lentelės skaičiuotos **atskiromis tranšėjomis** (parinktis „Vanduo ir elektra – viena tranšėja“ išjungta). Nuo 4 užduoties numatyta bendra vandentiekio ir elektros tranšėja – jos perskaičiavimas pateiktas skyriuje „Bendra vandentiekio ir elektros tranšėja“.

## 1 šablonas: „Šeimos namas“ (seimos-100)

Duomenys:
- sklypas x = −800…2300, y = −900…2450 cm;
- gatvės pusė nenurodyta, įvažiavimo nėra, todėl imama S – gatvės riba y = −900 + 3350 = **2450**;
- namo ašys x = 0…1500, y = 0…960;
- išorinė siena 40 cm, todėl įvadas yra ašis + 20 + 12 = ašis + 32 cm;
- šildymas – šilumos siurblys, dujų nėra.

| Trasa | Taškai (cm) | Rankinis L, m | Gylis, m | Rankinis V, m³ | Programa L / V | Skirtumas |
|---|---|---|---|---|---|---|
| Vandentiekis | įvadas (1360; 960+32 = 992) → (1360; 2450) | (2450 − 992)/100 = **14,58** | 1,8 | 14,58 × 0,6 × 1,8 = **15,746** | 14,58 / 15,746 | 0,0 % |
| Nuotekos | išvadas (900; 992) → juosta +100 → (1000; 992) → (1000; 2450) | 1,00 + 14,58 = **15,58** | 1,0 + 0,01 × 15,58 = 1,156 | 15,58 × 0,6 × 1,156 = **10,804** | 15,58 / 10,804 | 0,0 % |
| Elektra | skydas techninėje (1260; 620) → rytinė siena 1500 + 32 = 1532 → juosta +50 → (1582; 620) → (1582; 2450) | 0,50 + (2450 − 620)/100 = **18,80** | 0,8 | 18,80 × 0,4 × 0,8 = **6,016** | 18,80 / 6,016 | 0,0 % |
| **Iš viso** | | | | **32,566** | 32,567 | 0,0 % |

Smėlis: (14,58 × 0,6 + 15,58 × 0,6 + 18,80 × 0,4) × 0,3 = (8,748 + 9,348 + 7,520) × 0,3 = **7,685 m³**. Programa: 7,685 m³.

Užpylimas: 32,567 − 7,685 = **24,88 m³**. Programa: 24,9 m³.

Šuliniai: 1 + ⌊15,58/30⌋ = **1**. Programa: 1.

Sąmatoje:

| Eilutė | Kiekis | Suma |
|---|---|---|
| PAM-04 | 32,6 m³ | 782 T |
| INZ-84 | 7,7 m³ | 185 T |
| PAR-06 | 24,9 m³ | 398 T |
| INZ-80 | 14,6 m | 131 T |
| INZ-81 | 15,6 m | 296 T |
| INZ-82 | 1 vnt. | 350 T |
| ELE-70 | 18,8 m | 320 T |
| **Iš viso** | | **≈ 2 460 T** |

## 2 šablonas: „Moderni vila“ (vila-220), gatvė rytuose (E), dujinis katilas (INZ-22)

Duomenys:
- sklypas x = −800…3100, y = −900…3200;
- gatvės riba x = −800 + 3900 = **3100**;
- namo ašys x = 0…2320, y = 0…1100;
- išorinė siena 40 cm (įvadas – ašis + 32 cm);
- skersinė ašis y, namo vidurys y = 550.

| Trasa | Taškai (cm) | Rankinis L, m | Gylis, m | Rankinis V, m³ | Programa L / V | Skirtumas |
|---|---|---|---|---|---|---|
| Vandentiekis | (1574; 1100+32 = 1132) → (3100; 1132) | (3100 − 1574)/100 = **15,26** | 1,8 | 15,26 × 0,6 × 1,8 = **16,481** | 15,26 / 16,481 | 0,0 % |
| Nuotekos 1 | (702; 1132) → juosta +100 → (702; 1232) → (3100; 1232) | 1,00 + 23,98 = **24,98** | 1,0 + 0,2498 = 1,250 | 24,98 × 0,6 × 1,2498 = **18,732** | 24,98 / 18,732 | 0,0 % |
| Nuotekos 2 (stovas S2) | (1042; 0−32 = −32) → juosta −100 → (1042; −132) → (3100; −132) | 1,00 + 20,58 = **21,58** | 1,0 + 0,2158 = 1,216 | 21,58 × 0,6 × 1,2158 = **15,742** | 21,58 / 15,742 | 0,0 % |
| Elektra | pietinė siena (1490; 1132) → juosta +50 → (1490; 1182) → (3100; 1182) | 0,50 + 16,10 = **16,60** | 0,8 | 16,60 × 0,4 × 0,8 = **5,312** | 16,60 / 5,312 | 0,0 % |
| Dujos | 1 m nuo vandens įvado (1660; 1132) → juosta +200 → (1660; 1332) → (3100; 1332) | 2,00 + 14,40 = **16,40** | 1,0 | 16,40 × 0,5 × 1,0 = **8,200** | 16,40 / 8,200 | 0,0 % |
| **Iš viso** | | | | **64,467** | 64,467 | 0,0 % |

Elektros ir dujų pradžios taškai pasislinkę iki kraštinės pabaigos, nes įvadas laikomas bent 40 cm nuo sienos kampo.

Smėlis: (15,26 + 24,98 + 21,58) × 0,6 × 0,3 + 16,60 × 0,4 × 0,3 + 16,40 × 0,5 × 0,3 = 11,128 + 1,992 + 2,460 = **15,580 m³**. Programa: 15,6 m³.

Užpylimas: 64,467 − 15,580 = **48,89 m³**. Programa: 48,9 m³.

Šuliniai: 1 + 1 = **2**. Programa: 2.

Sąmatoje:

| Eilutė | Kiekis | Suma |
|---|---|---|
| PAM-04 | 64,5 m³ | 1 548 T |
| INZ-84 | 15,6 m³ | 374 T |
| PAR-06 | 48,9 m³ | 782 T |
| INZ-80 | 15,3 m | 138 T |
| INZ-81 | 46,6 m | 885 T |
| INZ-82 | 2 vnt. | 700 T |
| ELE-70 | 16,6 m | 282 T |
| INZ-83 | 16,4 m | 246 T |
| **Iš viso** | | **≈ 4 955 T** |

## Bendra vandentiekio ir elektros tranšėja (numatyta)

Kai vanduo tiekiamas iš gatvės, elektros kabelis gali būti klojamas vandentiekio tranšėjoje:
- kabelis apsauginiame vamzdyje klojamas 0,8 m gylyje ant užpilto grunto, kitoje tranšėjos pusėje;
- horizontalus atstumas iki vandentiekio – ne mažiau kaip **0,25 m** (be apsauginio vamzdžio – 0,5 m). TODO-patikrinti: Elektros įrenginių įrengimo bendrosios taisyklės, kabelių linijų atstumai iki vandentiekio;
- 0,6 m pločio tranšėjoje tai telpa, todėl bendrai daliai papildomai kasti nereikia;
- nuo skydo iki vandentiekio trasos kasama tik trumpa elektros atšaka (0,4 × 0,8 m);
- kabeliui bendroje dalyje skaičiuojamas smėlio apsauginis sluoksnis 0,3 × 0,3 m;
- kabelio ilgis = atšaka + bendra dalis.

Programa bendrą tranšėją pasirenka tik tada, kai ji pigesnė už atskirą elektros tranšėją. Lyginama iškasa, užpylimas, smėlis ir kabelis. Parinktį galima išjungti skydelyje mygtuku „Vanduo ir elektra – viena tranšėja“.

### seimos-100

| Dalis | Taškai (cm) | Rankinis skaičiavimas | Programa |
|---|---|---|---|
| Elektros atšaka | (1532; 620) → (1532; 992) → (1360; 992) – iki vandentiekio įvado | L = 3,72 + 1,72 = **5,44 m**; V = 5,44 × 0,4 × 0,8 = **1,741 m³** | 5,44 m; 1,741 m³ |
| Bendra dalis | vandentiekio trasa (1360; 992) → (1360; 2450) | 14,58 m, papildomos iškasos nėra | 14,58 m |
| Kabelis ELE-70 | | 5,44 + 14,58 = **20,02 m** | 20,0 m |
| Smėlis (elektra) | | 5,44 × 0,4 × 0,3 + 14,58 × 0,09 = 0,653 + 1,312 = **1,965 m³** | 1,965 m³ |
| Iškasa iš viso | | 15,746 (vanduo) + 10,804 (nuotekos) + 1,741 = **28,291 m³** | 28,292 m³ (0,0 %) |
| Smėlis iš viso | | 2,624 + 2,804 + 1,965 = **7,394 m³** | 7,394 m³ |

Lyginant su atskiromis tranšėjomis:
- iškasama 32,567 − 28,292 = **4,28 m³** mažiau;
- sąmatos tranšėjų eilutės sumažėja nuo ≈ 2 460 T iki **≈ 2 310 T**: 679 + 178 + 334 + 131 + 296 + 350 + 340.

### vila-220 (gatvė E, dujos)

| Dalis | Rankinis skaičiavimas | Programa |
|---|---|---|
| Elektros atšaka (1490; 1132) → (1574; 1132) | L = **0,84 m**; V = 0,84 × 0,4 × 0,8 = **0,269 m³** | 0,84 m; 0,269 m³ |
| Kabelis | 0,84 + 15,26 = **16,10 m** | 16,1 m |
| Iškasa iš viso | 64,467 − 5,312 + 0,269 = **59,424 m³** | 59,424 m³ (0,0 %) |

Sąmatos tranšėjų eilutės: ≈ 4 955 T → **≈ 4 740 T**.

Bendra tranšėja pasirinkta 26 šablonuose iš 28. Kai vandentiekio trasa apeina namą, o elektros skydas yra kitoje pusėje (erdvus-120 ir mini-barn-60), lieka atskira elektros tranšėja, nes taip pigiau.

## Išvada

Abiejų šablonų rankinis skaičiavimas sutampa su programa: ilgiai, tūriai, smėlis, užpylimas ir šuliniai skiriasi 0,0 %. Tai patenka į reikalaujamą ±1 %.

Visų 28 šablonų trasos sugeneruojamos be klaidų. Gatvei esant S, iškasa yra 20–76 m³.

Apribojimai:
- Gatvės tinklų gylis ir prisijungimo vieta nežinomi, todėl trasa baigiama sklypo riboje.
- Nuotekų gylis neįvertina reljefo; esant šlaitui, tikslinti pagal geodeziją.
- Bendroje tranšėjoje klojami tik vandentiekis ir elektra. Nuotekos ir dujos – atskirai: dujoms reikia didesnių atstumų, o nuotekos klojamos su nuolydžiu.
- Naujų kainų eilutės (INZ-80…86, ELE-70) – įvertinimai, pažymėti „įvertinimas – patikrinti“.

Ekrano kopijos: `item2_site_seimos-100.png`, `item2_site_vila-220.png`, PDF lapas „Lauko inžineriniai tinklai ir tranšėjos“.
