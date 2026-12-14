# GRK-15: esamos būklės (remonto) režimas

Sugeneruota: 2026-12-14 06:44 · `node tests/remontas.js`

Kelias: Planas → aukšto skydelis „Remonto režimas“ (žymimasis langelis). Įjungus viskas, kas nubraižyta, tampa esama būkle; vėliau nubraižytos sienos ir angos – naujos. Teptukas „Esama / Griaunama / Nauja“ – spustelėti sieną ar angą. „Kambarys iš matavimų“ – 4 sienos (tarp vidinių paviršių) ir 2 įstrižainės.

## Kambarys iš matavimų

Keturkampis ABCD iš 6 matavimų (5 nežinomieji): pradinis sprendinys – trikampiai ABC ir ACD, galutinis – mažiausiųjų kvadratų (Gauss–Newton), todėl perteklinė įstrižainė paskirsto paklaidą. Neatitikimas = įstrižainė BD, apskaičiuota iš kitų 5 matavimų, minus išmatuota; > 1 cm – įspėjimas „permatuokite“. Kambario kontūras modelyje – sienų ašys (vidinis kontūras pastumiamas per pusę sienos storio), todėl vidiniai matmenys lygūs išmatuotiems.

## Brėžiniai

LT praktika: griaunama – raudonas punktyras be užpildo, nauja – juodas užpildas, esama – kaip įprasta (medžiagos štrichuotė); angos: griaunama – punktyrinis kryžius, nauja esamoje sienoje – storas kontūras. Legenda „Remonto žymėjimas“ – po plano brėžiniu kiekviename lape; DXF – sluoksniai GRIAUNAMA (DASHED) ir NAUJA (HATCH SOLID).

## Sąmata

Režimui įjungus sąmata = du etapai: **Griovimas ir išvežimas** (mūro griovimas m³, karkasinių / GK sienų išardymas m², langų ir durų išmontavimas vnt., angų išpjovimas esamose sienose m³, atliekų išvežimas t) ir **Nauja** (naujos sienos m², langai ir durys, sąramos, angų užmūrijimas). Kiekiai iš elementų: sienos ilgis × aukštis × storis − angos; masė = (storis − šiltinimas) × tankis + šiltinimas × 0,05 t/m³; tankiai (prielaida – tikslinama): keraminiai blokeliai 0,85, akytasis betonas 0,5, silikatas 1,8, medinis karkasas 0,2, GK pertvaros 0,25, mūrinės pertvaros 1,6 t/m³; langai ir durys 30 kg/m²; supurento tūrio koef. 1,5. Įkainiai DEM-01…06 – prielaida, tikslinama kainų lentelėje.

| Eilutė |
|---|
| demo: Karkasinių sienų ir GK pertvarų išardymas – 11.76 m², 82 € |
| demo: Langų ir durų išmontavimas – 1 vnt, 25 € |
| demo: Angų išpjovimas karkasinėse sienose – 1.68 m², 12 € |
| demo: Statybinių atliekų išvežimas ir utilizavimas (2,4 m³ supurento) – 0.47 t, 21 € |
| new: Vidinės pertvaros – gipso kartonas (naujos) – 7.28 m², 291 € |
| new: Vidaus durys – lygios 80×210 (naujos) – 1 vnt, 154 € |
| new: Sąrama naujai angai esamoje sienoje – 1.3 m, 70 € |
| new: Angų užmūrijimas – 2.25 m², 113 € |

## Patikros

| Patikra | Rezultatas | Reikšmė |
|---|---|---|
| Kambarys iš matavimų: 300 keturkampių, kampų paklaida ≤ 1 cm | taip | išspręsta 300/300, didžiausia paklaida 0.191 cm, neatitikimas ≤ 0.15 cm |
| Klaidingas matavimas (+3 cm) – neatitikimas rodomas | taip | įstrižainės BD neatitikimas 1.9 cm, likutinė paklaida 0.5 cm |
| Remonto režimas įjungiamas (viskas, kas nubraižyta, – esama) | taip | angų bazėje 19 |
| Dialogas: suderinti matavimai – pažymėta žaliai | taip | neatitikimas 0.01 cm: „Matavimai suderinti: įstrižainė BD iš kitų matavimų 559,9 cm, išmatuota 559,9 cm (skirtuma…“ |
| Dialogas: BC +4 cm – neatitikimas rodomas (įspėjimas) | taip | neatitikimas 2.64 cm |
| Sukurtas kambarys: vidiniai matmenys = išmatuoti (≤ 1 cm) | taip | didžiausias sienų ir įstrižainių nuokrypis 0.09 cm; vidinis plotas 15.43 m² (tiesa 15.43 m², naudingasis 15.43 m²) |
| Teptukas: griaunama siena ir langas | taip | sienos: esamos 11, griaunamos 1, naujos 1; angos: esamos 18, griaunamos 1, naujos 1 |
| Nauja siena ir naujos durys – automatiškai „nauja“ | taip | naujos sienos 1, naujos angos 1 |
| Plane: griaunama punktyru, nauja užpildu | taip | {"demo":1,"nw":1,"od":1,"on":1} |
| Brėžinio lapas: legenda (esama / griaunama punktyru / nauja užpildu) | taip | punktyrinių griaunamų linijų 11, užpildytų naujų 2, info {"demo":2,"nw":2,"legend":true} |
| DXF: sluoksniai GRIAUNAMA (DASHED) ir NAUJA (HATCH) | taip | sluoksniai GRIAUNAMA, NAUJA, DASHED linijų 11, NAUJA užpildų 1 |
| Sąmatoje etapai „Griovimas ir išvežimas“ ir „Nauja“ | taip | Griovimas ir išvežimas: 4 eil., 140 €; Nauja: 4 eil., 628 € |
| Griovimo eilutės – tik griovimo įkainiai (DEM-01…06) | taip | DEM-02 m², DEM-03 vnt, DEM-02 m², DEM-05 t |
| Griovimo kiekiai iš elementų (m³, t) = rankinis skaičiavimas | taip | 1.613 m³ / 0.471 t (rankiniu būdu 1.613 m³ / 0.471 t); išvežti 0.47 t, supurento ~2.4 m³ |
| Sąmatos ekrane matomi abu etapai | taip | rodoma |
| Išjungus režimą – įprasta naujos statybos sąmata | taip | 180960 € (= 180960 €) |
| Klaidų konsolėje nėra | taip | 0 |

Ekrano nuotraukos: `remontas-matavimai.png` (dialogas su peržiūra ir neatitikimu), `remontas-planas.png` (būsenos plane), `remontas-brezinys.png` (plano lapas su legenda), `remontas-samata.png` (sąmata su dviem etapais).

**Rezultatas: visos patikros tenkinamos.**
