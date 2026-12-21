# Katalogo spragos (generuota: `node tools/variantai-spragos.js`)

Tikras = gamintojas + modelis + matmenys + kaina € + nuoroda + data ≤ 90 d. + patikrinta + ne dublikatas + ne kainos išskirtis. Programoje rodoma ≥ 10 tikrų kiekvienoje kategorijoje – tikslas.

| Kategorija | Įrašų | Tikrų | Rodoma programoje (su 3D atitikmeniu) | Dažniausios atmetimo priežastys |
|---|---|---|---|---|
| langai | 77 | 4 | **4** ⚠ | nėra kainos € 38; data neaiški 38; nepatikrinta 28; nėra matmenų 19 |
| durys | 59 | 39 | **39** | nėra gamintojo 20 |
| grindys | 352 | 202 | **202** | nėra gamintojo 95; nėra kainos € 31; data neaiški 17; nepatikrinta 12 |
| sienos | 133 | 44 | **44** | nėra gamintojo 49; nėra matmenų 40; dublikatas 1 |
| lubos | 66 | 34 | **34** | nėra gamintojo 24; nėra matmenų 18; nepatikrinta 15 |
| laiptai | 9 | 9 | **9** ⚠ | – |
| turekliai | 15 | 3 | **3** ⚠ | nėra gamintojo 11; nėra matmenų 4 |
| virtuves | 53 | 20 | **20** | nėra matmenų 33; nėra gamintojo 33; dublikatas 1 |
| vonios | 195 | 90 | **90** | nėra matmenų 75; nėra gamintojo 45 |
| sviestuvai | 704 | 627 | **548** | nėra kainos € 71; nėra matmenų 39; neįprasta kaina 6 |
| baldai | 387 | 319 | **316** | nėra matmenų 67; neįprasta kaina 1 |
| aplinka | 253 | 7 | **0** ⚠ | nepatikrinta 246; nėra kainos € 21; nėra matmenų 21; neįprasta kaina 2 |
| dekoras | 86 | 69 | **69** | nėra gamintojo 17 |
| langu-priedai | 98 | 7 | **0** ⚠ | nėra gamintojo 62; nėra kainos € 29; data neaiški 16; nepatikrinta 9 |
| laiptu-priedai | 21 | 1 | **0** ⚠ | nėra gamintojo 20 |
| vonios-priedai | 47 | 37 | **0** ⚠ | nėra matmenų 10; nėra gamintojo 10 |
| virtuves-priedai | 99 | 99 | **80** | – |
| iranga | 201 | 35 | **35** | nėra matmenų 163; nepatikrinta 14; nėra gamintojo 5; neįprasta kaina 3 |
| inzinerija | 173 | 1 | **0** ⚠ | nepatikrinta 172; nėra matmenų 24; nėra kainos € 2; neįprasta kaina 1 |
| fasadai | 0 | 0 | **0** ⚠ | informatorių duomenų nėra |
| tvoros | 0 | 0 | **0** ⚠ | informatorių duomenų nėra |
| stogai | 13 | 0 | **0** ⚠ | nėra datos 13; nepatikrinta 13; nėra gamintojo 13; nėra matmenų 9 |

## Kur „matmenų“ nereikalaujama

Šioms kategorijoms „nėra matmenų“ netrukdo būti tikru gaminiu (3D atitikmuo nuo matmenų nepriklauso): **sviestuvai, virtuves-priedai, vonios-priedai** (sąrašas – `MATMENYS_NEBUTINI`, `tools/variantai-lib.js`). Visoms kitoms kategorijoms reikalaujama: gamintojas, modelis, matmenys, kaina €, nuoroda, data ≤ 90 d., patikrinta „taip“.

## Tipiniai variantai (ne konkretūs gaminiai)

Kategorijose, kur tikrų gaminių < 10 (stogai, fasadai, tvoros, turėklai, langai, laiptai), programoje rodomi tipiniai variantai su ženkleliu „Tipinis variantas“: 3D ir kaina – pagal programos modelį ir kainyną. Skirtingų 3D rezultatų: žr. `tests/variantai-programoje.js` lentelę (tvoros – 5: modelyje tik 5 tvorų rūšys).
