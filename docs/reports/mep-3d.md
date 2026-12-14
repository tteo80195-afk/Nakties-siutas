# Inžinerinės sistemos 3D ir kolizijų patikra (E, 6 užduotis ir T11)

Sritys: 5 (inžinerija), 3D. Vandentiekis, nuotekos, vėdinimas, šildymas ir kabeliai rodomi 3D vaizde realiais skersmenimis. Programa ieško susikirtimų, kaip BIM kolizijų patikra, ir trasas suderina pati. Po T11 pataisymų **visuose 29 šablonuose 0 kolizijų**, ir tai tikrina automatinis testas.

```
node tests/mep-3d.js
generatoriaus variantai: 60/60 be kolizijų
MEP 3D OK (29/29) · 0 kolizijų po trasų derinimo (be derinimo – 212, visos rastos), generatoriaus variantai 60/60 be kolizijų, iki +33 piešimo kvietimų, sluoksnis iki 643 ms, PDF puslapis yra
```

## Kas padaryta

- **3D sluoksnis „Inžinerija“** (`parts3d/h-mep.js`). Poskiltys: vanduo (šaltas mėlynas, karštas raudonas), nuotekos (Ø50/Ø110, stovai su vėdinimu virš stogo), vėdinimas (tiekiamas, šalinamas, lauko ir išmetamas oras, rekuperatorius, difuzoriai, šachtos, angos su įvorėmis), šildymas (grindų kilpos arba radiatoriai) ir kabeliai (spalva pagal grandinės grupę).
  - Varnelė „Rentgenas“ padaro pastatą permatomą. Aukšto pjūvis rodo tik pasirinkto ir žemesnių aukštų sistemas.
  - Kiekviena posistemė piešiama vienu `InstancedMesh`. Sluoksnis prideda iki +33 piešimo kvietimų.
- **Geometrija be dubliavimo.** `Eng.mep3d(p)` ima tas pačias plano linijas (`p.eng`). Prideda tik aukščius, vertikalius pajungimus, nuolydžius ir 3D trasų derinimą.
- **Kolizijos.** Jos rodomos inžinerijos skydelyje ir 3D lange; paspaudus kamera nuskrenda į vietą. PDF puslapyje „Inžinerinių sistemų kolizijos“ dabar yra ir numatytų angų laikančiose sienose sąrašas bei trasų derinimo suvestinė.

## T11: kodėl buvo kolizijų ir kas pataisyta generatoriuje

Testuotojas rado kolizijas („Kompaktiškas“: ortakiai Ø100 × Ø125, praustuvo atšaka 7,1 m). Jos nepaslėptos: pakeista trasų generacija, o patikros taisyklės liko tos pačios.

### 1. Plano generatorius (`app/js/engineering.js`)

| Problema | Pataisymas |
|---|---|
| Ilgos nevėdinamos Ø50 atšakos (iki 14 m) | `sizeSewers()`: nuo prietaiso Ø50 eina ne ilgiau kaip 3,5 m, toliau vamzdis tęsiamas Ø110. Plane ir kiekiuose atsiranda tikri Ø110 ruožai. Ø110 nuolydis – 1 % (1–2 % ribose). Tinklas jungiamas ir X sankirtose. |
| Nuotekos virš rūsio netilpo į 25 cm lubų tarpą | Virš rūsio vamzdžiai kabinami po perdanga atvirai (rūsyje pakabinamų lubų nėra), išvadas eina per rūsio sieną. |
| Vėdinimo šachta ir difuzoriai tame pačiame kampe kaip nuotekų stovas ir vandentiekio stovai | `genVent` gauna vandentiekio duomenis. Šachta dedama ≥ 45 cm nuo stovų ir ≥ 35 cm nuo vamzdžių trasų, difuzorius pastumiamas ≥ 30 cm nuo stovo. |
| Aklos ortakių atšakos (galas be difuzoriaus) | `pruneSpurs()` nukerpa jas iki artimiausios sandūros (≤ 80 cm). |
| Ortakis L formos namo vidiniame kampe išeidavo už išorinės sienos (dviaukstis-180, x ≈ 1414) | `fixOutside()` perkelia trasos kampą į vidų. |
| Elektros plano generavimo mygtuko nerado (SCN-09) | Inžinerijos skydelio mygtukas vadinasi „Generuoti elektros, vandens ir vėdinimo planus“. Žingsnio „Išorė“ bloke „Inžinerija“ yra mygtukas „Elektros, vandens ir vėdinimo planai“, kuris atidaro šį skydelį. |

### 2. 3D trasų derinimas (`mepRoute`, ta pati 3D atstumo taisyklė kaip kolizijų paieškoje)

- **Apvadas.** Ortakis, kertantis vamzdį ar kitos sistemos ortakį, trumpai nusileidžia po kliūtimi. Vertikalės statomos už kliūties zonos.
- **Apėjimas.** Ortakis apeina stovą ar stovų sankaupą plane. Vandentiekio vamzdis grindyse taip pat apeina vėdinimo šachtą. Šakų sandūra ant stovo pastumiama visa kartu.
- **Šakos ir magistralės derinasi** tarpusavyje (iki 6 kartų, kol trasos nebesikeičia): šaka nusileidžia ten, kur nuleista magistralė, ir atvirkščiai.
- **Nuotekos po perdanga** plane apeina vėdinimo šachtas ir žemiau esantį rekuperatorių. Ilgis skaičiuojamas su apėjimu, todėl nuolydis išlieka.
- **Pastogė.** Ortakis leidžiamas po nuožulniomis lubomis. Stovas ar kanalas, pataikantis į gegnę, 45° alkūnėmis perkeliamas į tarpą tarp gegnių.
- **Angos su įvorėmis.** Kur ortakis kerta laikančią vidinę sieną, anga numatoma: 3D (geltona įvorė), skydelyje (skaičius) ir PDF (sąrašas su vieta ir dydžiu D + 50 mm). Kolizija lieka, jei ortakis kerta išorinę sieną ne prie lauko ar išmetamo oro grotelių.

Kur apvadas nusileidžia žemiau 25 cm lubų tarpo, skydelis ir PDF tai parašo („reikės nuleistų lubų ruožo“). Tai projektinis sprendimas, ne kolizija.

## Rezultatai visuose šablonuose

„Be derinimo“ – generatoriaus trasos tiesiai 3D, be apvadų ir apėjimų (`Eng.mep3d(p, d, { raw: true })`). Iš viso jose 212 kolizijų. Testas jas naudoja tam, kad būtų įrodyta, jog paieška veikia: nepriklausomas taškų tinklelio patikrinimas randa tas pačias vamzdžio × ortakio vietas (praleistų 0, klaidingų 0). Derintoje geometrijoje tinklelis neranda nė vieno vamzdžio, liečiančio ortakį.

| Šablonas | Kolizijos | Be derinimo (vamzd. × ort. / ort. × ort. / stogas / siena) | Apvadai | Apėjimai | Angos | Segmentai | Geometrija, ms | Kvietimai + | Kadras be / su / rentgenas, ms | PER-02* |
|---|---|---|---|---|---|---|---|---|---|---|
| cabin-40 | **0** | 1 (0 / 1 / 0 / 0) | 1 | 0 | 0 | 326 | 39 | 32 | 4,4 / 3,4 / 9,1 | 0 |
| jaukus-80 | **0** | 1 (0 / 1 / 0 / 0) | 4 | 0 | 0 | 471 | 25 | 32 | 13,6 / 5,9 / 8,5 | 0 |
| seimos-100 | **0** | 2 (0 / 2 / 0 / 0) | 5 | 0 | 0 | 580 | 58 | 32 | 13,3 / 8,6 / 8,4 | 0 |
| su-garazu-120 | **0** | 5 (0 / 5 / 0 / 0) | 17 | 3 | 0 | 644 | 289 | 32 | 11,6 / 10,2 / 13,8 | 0 |
| erdvus-120 | **0** | 5 (0 / 5 / 0 / 0) | 12 | 0 | 0 | 611 | 62 | 32 | 5,1 / 3,5 / 4,1 | 0 |
| l-150 | **0** | 5 (0 / 5 / 0 / 0) | 17 | 0 | 0 | 692 | 96 | 32 | 6,8 / 15,1 / 7,4 | 0 |
| su-garazu-180 | **0** | 6 (0 / 6 / 0 / 0) | 20 | 1 | 0 | 913 | 108 | 32 | 12,1 / 8,8 / 6,1 | 0 |
| atriumas-170 | **0** | 4 (0 / 4 / 0 / 0) | 15 | 1 | 0 | 761 | 165 | 32 | 32,2 / 13,6 / 5,6 | 0 |
| barn-90 | **0** | 6 (1 / 5 / 0 / 0) | 9 | 1 | 0 | 520 | 23 | 32 | 14,5 / 10,8 / 9,6 | 0 |
| barn-15 | **0** | 15 (4 / 5 / 6 / 0) | 32 | 2 | 0 | 878 | 276 | 32 | 7,4 / 4,6 / 2,4 | 3 |
| mansarda-130 | **0** | 15 (3 / 7 / 5 / 0) | 55 | 3 | 0 | 874 | 140 | 32 | 3,5 / 8,5 / 3,2 | 2 |
| klasika-mansarda | **0** | 5 (1 / 1 / 3 / 0) | 17 | 1 | 0 | 860 | 66 | 32 | 16,1 / 18,5 / 17,4 | 2 |
| kubas-160 | **0** | 9 (3 / 6 / 0 / 0) | 22 | 3 | 0 | 846 | 303 | 32 | 11,0 / 4,9 / 4,7 | 2 |
| dviaukstis-terasa | **0** | 15 (6 / 6 / 1 / 2) | 24 | 3 | 2 | 923 | 132 | 33 | 4,0 / 6,0 / 3,1 | 3 |
| su-rusiu | **0** | 7 (1 / 5 / 1 / 0) | 15 | 2 | 0 | 1020 | 352 | 32 | 9,6 / 3,2 / 32,0 | 4 |
| miesto-3 | **0** | 4 (2 / 2 / 0 / 0) | 8 | 2 | 0 | 917 | 346 | 32 | 2,6 / 11,8 / 3,1 | 4 |
| dvibutis | **0** | 13 (5 / 8 / 0 / 0) | 27 | 5 | 0 | 1320 | 181 | 25 | 4,8 / 5,1 / 6,6 | 2 |
| vila-220 | **0** | 14 (3 / 6 / 0 / 5) | 26 | 6 | 5 | 1285 | 616 | 33 | 40,7 / 9,4 / 10,7 | 1 |
| keturslaitis-140 | **0** | 5 (0 / 5 / 0 / 0) | 18 | 1 | 0 | 693 | 155 | 32 | 5,1 / 6,6 / 5,1 | 0 |
| drugelis-110 | **0** | 4 (0 / 4 / 0 / 0) | 9 | 0 | 0 | 558 | 68 | 32 | 3,2 / 6,9 / 7,9 | 0 |
| vienslaitis-100 | **0** | 1 (0 / 1 / 0 / 0) | 4 | 0 | 0 | 526 | 22 | 32 | 5,1 / 4,0 / 5,6 | 0 |
| zalias-130 | **0** | 4 (0 / 4 / 0 / 0) | 8 | 0 | 0 | 615 | 19 | 32 | 8,2 / 3,7 / 9,8 | 0 |
| skandinaviskas-120 | **0** | 1 (0 / 1 / 0 / 0) | 9 | 0 | 0 | 584 | 11 | 32 | 2,1 / 6,9 / 5,9 | 0 |
| dviaukstis-180 | **0** | 14 (3 / 7 / 0 / 4) | 34 | 30 | 5 | 1139 | 375 | 33 | 14,6 / 6,9 / 4,2 | 3 |
| kompaktiskas-110 | **0** | 7 (6 / 1 / 0 / 0) | 21 | 26 | 0 | 650 | 181 | 32 | 5,4 / 7,3 / 3,1 | 3 |
| sodyba-pirtis | **0** | 7 (0 / 7 / 0 / 0) | 17 | 0 | 0 | 625 | 53 | 32 | 7,9 / 7,7 / 5,3 | 0 |
| su-kabinetu-garazu | **0** | 19 (2 / 12 / 0 / 5) | 40 | 6 | 5 | 1268 | 486 | 33 | 6,5 / 12,5 / 2,2 | 3 |
| mini-barn-60 | **0** | 1 (0 / 1 / 0 / 0) | 1 | 0 | 0 | 417 | 26 | 32 | 7,5 / 11,3 / 2,7 | 0 |
| pusantro-160 | **0** | 17 (3 / 7 / 6 / 1) | 44 | 4 | 1 | 1108 | 249 | 33 | 17,1 / 7,6 / 15,8 | 2 |

\* PER-02 – tik duomenų variantas (medinė perdanga; šablonuose jos nėra), iš viso 34 kolizijų. Tai daugiausia nuotekos, kertančios sijas, ir nuolydis tarp sijų. Žr. TODO.

Generatoriaus variantai (20 programų × 3 iš `tests/generatorius.js`) taip pat tikrinami tame pačiame teste: visi be kolizijų.

Geometrija su derinimu užtrunka iki 616 ms vienam namui. Ji skaičiuojama vieną kartą ir laikoma talpykloje, kol planas nepasikeičia. Kadro laikai išmatuoti programine grafika (SwiftShader), todėl jie tik orientaciniai.

## Rankinės patikros

1. **dviaukstis-180, nederinta geometrija.** Karšto vandens Ø20 vamzdis (1005…1400; 675; 302), r = 1, ir tiekiamo oro šachta (1355; 681), r = 8: atstumas tarp ašių 6,0 < 1 + 8 + 1 = 10, todėl kolizija buvo. Dabar šachta perkelta (≥ 35 cm nuo vamzdžių trasų), ir kolizijos nebėra.
2. **kompaktiskas-110, 2 aukštas, nuolydis.** Vonios atšaka 853 cm: Ø50 350 cm × 2 % = 7,0 cm, Ø110 503 cm × 1 % = 5,0 cm. Tolimiausias mazgas iškyla 12,7 cm; pridėjus Ø110 skersmenį 11 cm gaunama 23,7 cm ≤ 25 cm, todėl telpa (anksčiau reikėjo 26 cm).
3. **cabin-40, dušas.** Atšaka iki išvado 13,1 m. Dabar Ø50 eina 1 + 62 + 156 + 132 = 351 cm, toliau Ø110 128 + 414 + 420 + 66 cm (plane matyti du skersmenys).
4. **barn-15, apvadas.** Šalinamo oro ortakis Ø100 (r = 5) po Ø50 nuotekomis nuleistas iki z = 268 cm (pradinis aukštis 275 cm). Nuotekų ašis 276,8 cm, apačia 274,3 cm, ortakio viršus 273 cm: tarpas 1,3 cm ≥ 1 cm.

## Ekrano nuotraukos

![Apžvalga – dviaukstis-180, 0 kolizijų](mep-3d-apzvalga.jpg)
![Pirmo aukšto pjūvis](mep-3d-aukstas.jpg)
![Apvadai ir apėjimai prie stovo](mep-3d-apvadas.jpg)
![Pastogė – ortakiai po nuožulniomis lubomis](mep-3d-pastoge.jpg)
![Medinė perdanga (duomenų variantas) – kolizija su sija](mep-3d-sijos.jpg)

## Virtuvės planuotojo moduliai → inžinerija

Kai virtuvė sudėta virtuvės planuotoju (`kitchen.js`, daiktai `km-*`), inžinerijos planai taškus deda prie pačių modulių, ne „tipinėse“ vietose palei ilgiausią sieną:

| Modulis | Vanduo ir nuotekos | Elektra |
|---|---|---|
| Plautuvė (S60, S80) | virtuvės plautuvės taškas: šaltas ir karštas vanduo, nuotekos Ø50 | – |
| Indaplovė (W60, W45) | indaplovės taškas: šaltas vanduo, nuotekos | galios išvadas IM |
| Kaitlentė (H60, H60D, H80D) | – | galios išvadas K; H60 – dar orkaitės išvadas O |
| Aukšta spinta su orkaite (TO60) | – | galios išvadas O ir rozetė MB 200 cm aukštyje |
| Aukšta spinta su šaldytuvu (TF60) | – | rozetė ŠD 200 cm aukštyje |
| Gartraukis (HD60, HW90, HI90) | – | rozetė GT 200 cm aukštyje (salos gartraukiui – iš lubų, 230 cm) |
| Apatinės spintelės, kampinė | – | rozetės virš stalviršio 110 cm, kas ~1 m, ne arčiau kaip 30 cm nuo plautuvės ir kaitlentės |

Salos moduliams taškai dedami grindyse (modulio vietoje). Kambaryje su virtuvės moduliais svetainėje (virtuvės niša) šalinamo oro taškas dedamas virtuvės zonoje, kaip ir senoms virtuvės spintelėms.

Testas `tests/virtuve-inzinerija.js`: visi 29 šablonai su virtuve automatine forma ir trys šablonai (erdvus-120, su-rusiu, vila-220) visomis tinkamomis formomis, iš viso 38 išdėstymai. Tikrinama, ar kiekvienam moduliui yra jo taškas, ar vamzdžiai prijungti, ar neliko perteklinių taškų. Taip pat tikrinama, kad būtų 0 inžinerijos klaidų ir 0 kolizijų 3D. Rezultatas: 38/38 OK.

## Mėnesinė šildymo diagrama – tas pats klimatas kaip energinėje klasėje

Energijos skydelio mėnesinė diagrama (`Eng.monthly`) anksčiau naudojo LHMT Vilniaus normą ir PVGIS saulę. Tekste buvo nurodyta „metiniame – 4000“. Dabar diagrama ima viską iš `N.STR_ENERGY` (`norms.js`): STR 2.01.02:2016 2 priedo 2.6 lentelės temperatūras (D1-209, 2025-12-23), 2.33–2.35 lentelių saulę, 2.4 lentelės vidinius išsiskyrimus ir η su a = 1 + τ/15. Mėnesių sumos visuose 29 šablonuose sutampa su energinės klasės šildymo poreikiu (didžiausias skirtumas 0,000 kWh).

## Prielaidos ir TODO

- Aukščiai, 25 cm pakabinamų lubų tarpas ir medinių sijų išdėstymas yra prielaidos. Visi skaičiai surašyti `Eng.MEP3D`.
- **TODO-verify:** LST EN 12056-2, 5 lentelė (I sistema): nevėdinama atšaka ≤ 4 m, nuolydis ≥ 1 %. Skaičiai paimti iš antrinių šaltinių (Aliaxis vadovas, DIN 1986-100 ištrauka). Ø110 nuolydis 1 % – pagal DIN 1986-100 jungiamiesiems vamzdžiams; reikia patikrinti originale.
- Pastogėje ortakiai kai kur leidžiasi iki pastogės sienelės aukščio (per kambarį). Geriau juos vesti už pastogės sienelės arba šaltoje pastogėje (generatoriaus darbas vėlesniam).
- Medinė perdanga (PER-02): nuotekas reikėtų vesti po sijomis pakabinamose lubose, o stovams numatyti pakaitus. Šablonuose tokios perdangos nėra, todėl tai lieka TODO.
- Apėjimai plane (iki ~20 cm šonu) rodomi tik 3D. Plano brėžinyje ortakis lieka tiesus.
- Kabelių trasos supaprastintos ir į kolizijas neįtraukiamos.
