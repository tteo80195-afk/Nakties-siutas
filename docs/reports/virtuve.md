# Virtuvės planuotojas

Patalpos skydelyje (virtuvė arba virtuvė su svetaine / valgomuoju) atsirado blokas **„Virtuvės planuotojas“**. Mygtukas „Suplanuoti virtuvę“ sudeda standartinius modulius, o esamus šablono virtuvės baldus pakeičia. Mygtukas „Pašalinti virtuvę“ juos atstato.

Kodas:
- `app/js/kitchen.js` – išdėstymas, patikros, skydelis, tempimas plane, simboliai plane;
- `parts3d/d4-kitchen.js` – 3D moduliai ir ištisinis stalviršis su išpjovomis.

Testas: `node tests/virtuve.js` (prievadas 8169).

## Ką daro

| Taisyklė | Kaip įgyvendinta |
|---|---|
| Formos | Tiesi, L, U, su sala, dvieilė. „Parinkti formą automatiškai“ pasirenka pirmą formą be pažeidimų: atviroje virtuvėje pirma bandoma tiesi, uždaroje – L. Jei šablone buvo sala, pirma bandoma su sala. |
| Moduliai | Pločiai 30 / 40 / 45 / 60 / 80 / 90 cm, gylis 60 cm, stalviršis 90 cm aukštyje. Likutis iki 5 cm užpildomas užpildu prie sienos arba nupjaunamas laisvame gale. |
| Plautuvė | Po langu, jei langas virš stalviršio. Indaplovė – šalia plautuvės, geriausia tarp plautuvės ir kaitlentės. |
| Kaitlentė | ≥ 30 cm nuo aukštos spintos, sienos ar laisvo galo. Tarp plautuvės ir kaitlentės – ≥ 60 cm darbinio paviršiaus. |
| Šaldytuvas ir aukštos spintos | Eilės gale (šaldytuvas, jei telpa – ir orkaitės spinta), ne prieš langą ar duris. |
| Kampas | Kampinė spintelė 90×90 su karusele. L ir U formos stalviršis vientisas per kampą. |
| Viršutinės spintelės | 72 cm, ne virš langų ir durų, virš kaitlentės – gartraukis. Salai – salos gartraukis. |
| Stalviršis | Vienas daugiakampis kiekvienai sieninei eilei (per kampus), atskiri – salai ir priešingai eilei. Išpjovos plautuvei ir kaitlentei. Kaina skaičiuojama metrais. |
| Patikros su „Pataisyti“ | Darbo trikampis: suma 3,6–7,9 m, kiekviena kraštinė 1,2–2,7 m. Darbinis paviršius ≥ 60 cm. Kaitlentė ≥ 30 cm nuo aukštos spintos ir sienos. Durys ir langai neužstoti, durų varstymo zonos laisvos. Praėjimas ≥ 100 cm (U ir su sala – ≥ 120 cm). Jei trukdo baldai – „Patraukti baldus“. |
| Fasadai ir stalviršis | Fasadų spalvos – iš katalogo virtuvės fasadų. Stalviršių medžiagos – iš medžiagų bibliotekos (`worktop`). |
| Kaina | Kiekvienas modulis – atskira sąmatos eilutė su KAT-VIR sudėtine kaina, stalviršis – metrais. Skydelyje rodoma lentelė „Moduliai ir kainos“. |
| Tempimas | Plane balti taškai keičia eilės ir šonų ilgį bei salos vietą ir ilgį. Mėlynas taškas perkelia virtuvę prie kitos sienos. Atleidus pelę virtuvė išdėstoma iš naujo. |
| Išklotinės | Moduliai matomi patalpos sienų išklotinėse su pločių matmenų grandine (agento A kodas `wallElev`). |

## Rezultatai (`tests/virtuve.js`)

Visuose 29 šablonuose yra **30 virtuvių**: tiesi 14, su sala 11, L 5.

- Išdėstymas rastas visoms 30 virtuvių. Visos patikros žalios: 30 iš 30.
- Užstotų durų ir langų – 0. Darbo trikampis visur normoje.
- Kiekvienos eilės modulių pločių suma lygi eilės ilgiui ±5 cm, pvz., seimos-100: 480 / 480; erdvus-120: 435 / 435 ir sala 240 / 240.
- Užpildai ≤ 5 cm (didžiausias – 4 cm). Viršutinių spintelių ir gartraukių virš langų – 0.
- Sąmatoje kiekvienas modulis – atskira eilutė su kaina, stalviršis – metrais.
- Ilgiausias išdėstymas truko 130 ms (miesto-3).

Formų perjungimas vienoje patalpoje:

| Patalpa | Tiesi | L | U | Su sala | Dvieilė |
|---|---|---|---|---|---|
| seimos-100 (5,8 × 9,6 m, atvira) | ✓ | pažeidimai | netelpa | netelpa | netelpa |
| erdvus-120 | ✓ | ✓ | netelpa | ✓ | netelpa |
| su-rusiu | ✓ | ✓ | netelpa | pažeidimai | netelpa |
| uždara 3,2 × 4,4 m (testo patalpa) | ✓ | ✓ | ✓ | netelpa | ✓ |
| koridorinė 2,8 × 5 m (testo patalpa) | ✓ | ✓ | netelpa | netelpa | ✓ |

U forma atviroje virtuvėje su svetaine netaikoma, kai siena ilgesnė nei 4,2 m. Dvieilei reikia priešingos sienos 2,24–3,2 m atstumu.

Skydelio patikrinimas naršyklėje:
- „Suplanuoti virtuvę“ sukuria 11 daiktų. 5 patikros žalios, 0 raudonų.
- Mygtukas „L forma“ prideda kampinę spintelę.
- Fasadų spalva pakeičiama visiems moduliams, stalviršio medžiaga taip pat keičiama.
- Ištempus laisvą eilės galą 80 cm, eilė sutrumpėja.
- „Pašalinti virtuvę“ atstato 2 šablono baldus.
- Išklotinėse yra visų modulių pločiai. Konsolės klaidų – 0.

## Nuotraukos

### seimos-100 – tiesi, plautuvė po langu, kaitlentė su orkaite, šaldytuvas gale
![seimos-100 3D](virtuve/seimos-100-3d.jpg)
![seimos-100 planas](virtuve/seimos-100-planas.png)

### erdvus-120 – su sala: kaitlentė saloje, salos gartraukis, baro kėdės; šaldytuvas ir orkaitės spinta eilės gale
![erdvus-120 3D](virtuve/erdvus-120-3d.jpg)
![erdvus-120 planas](virtuve/erdvus-120-planas.png)

### su-rusiu – L forma su kampine spintele, be viršutinių spintelių po langu
![su-rusiu 3D](virtuve/su-rusiu-3d.jpg)
![su-rusiu planas](virtuve/su-rusiu-planas.png)

### dvibutis – L forma prie durų
![dvibutis 3D](virtuve/dvibutis-3d.jpg)
![dvibutis planas](virtuve/dvibutis-planas.png)

### mini-barn-60 – trumpa tiesi virtuvė 3,7 m
![mini-barn-60 3D](virtuve/mini-barn-60-3d.jpg)
![mini-barn-60 planas](virtuve/mini-barn-60-planas.png)

### Skydelis
![Virtuvės planuotojo skydelis](virtuve/skydelis.jpg)

## KAT kainų trūkumai

Šių modulių KAT-VIR kainyne nėra. Jų kaina įvertinta pagal artimiausią eilutę ir pažymėta žvaigždute:

| Modulis | Ko trūksta | Įvertinta |
|---|---|---|
| KM-B90 | Apatinė spintelė 90 cm | 129 (KAT-VIR-009 × 1,12) |
| KM-W45 | Indaplovės fasadas 45 cm | 38 (KAT-VIR-019 × 0,85) |
| KM-U30 | Viršutinė spintelė 30 cm | 51 (KAT-VIR-020 × 0,85) |
| KM-U45 | Viršutinė spintelė 45 cm | 65 (KAT-VIR-020 ir -022 vidurkis) |
| KM-U90 | Viršutinė spintelė 90 cm | 95 (KAT-VIR-024 × 1,12) |
| KM-F | Užpildas iki 5 cm × 87 cm | 18 |

Užduotis įrašyta kainų dokumento užduočių lentelėje.

## Ko dar nėra

- Išklotinėse moduliai braižomi stačiakampiais. Apatinių ir viršutinių spintelių ribos yra vienoje matmenų grandinėje. Agento A `drawFront` galėtų gauti `km*` atvejus (durelės, stalčiai, technika), o `wallElev` – atskirą grandinę viršutinėms spintelėms.
- Inžinerija (`engineering.js`, agentas E) dar nepriskiria vandens, nuotekų ir elektros taškų `km` moduliams (plautuvei, indaplovei, kaitlentei, šaldytuvui, orkaitei).
