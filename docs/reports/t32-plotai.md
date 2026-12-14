# T32 / V2-E2 „Vienas plotas“, T38, T39, T40 – agentas S3 (2026-12-14)

## T32 – vienas „plotas su sienomis“: statybinis plotas

**Buvo:** plane „Bendras plotas su sienomis ~152,3 m²“ (aukšto patalpų poligonai iki sienų ašių), sąmatoje / PDF
„Statybinis plotas (pagal išorinį sienų kontūrą) 163,7 m²“ (išorinis kontūras), XLSX / CSV „Plotas su sienomis“ = `est.gross`
(vėl ašys). Trys skirtingi dydžiai, žodis „bendras“ painiojosi su STR „bendrasis plotas“.

**Dabar:** vienas terminas ir viena reikšmė – **statybinis plotas (pagal išorinį sienų kontūrą)** = `N.Core.areas(p).build`
(= `.gross`, aukštui `levels[i].gross`): patalpų poligonai iki sienų ašių + pusė išorinės sienos storio aplink kontūrą (+ kampai);
namui – visų aukštų ir rūsio suma; įeina sienos, garažas, mansardos dalys < 1,6 m; terasos – ne.
Rodoma: plano aukšto skydelis, sąmatos KPI patarimas ir plotų lentelė, normų skydelis, pilnas PDF (santrauka + plotų lentelė),
XLSX „Santrauka“, sąmatos CSV. `N.estimate(p).gross` = statybinis (vienas šaltinis). Žodžio „bendras“ (ne „bendrasis“) nebėra.
PP TEP (5 priedas) statybinio ploto eilutės neturi (ji nėra TEP rodiklis); PP tūris jau skaičiuojamas iš `levels[i].gross`.

**Apibrėžimas:** e-seime STR, apibrėžiančio „statybinį plotą“, rasti nepavyko (paieška – STR 1.14.01:1999 „Pastatų plotų ir tūrių
skaičiavimo tvarka“ minima, tekstas neprieinamas). Kode pažymėta `TODO-patikrinti` (core/areas.js, `levelGross`), vartotojui plotų
paaiškinimuose – „sąvokos šaltinis – prielaida – tikslinama“. Laikoma pagal išorinį sienų kontūrą (kaip LST ISO 9836 bendrasis grindų plotas).

Plano aukšto skydelyje (architekto prašymu) papildomai „plotas pagal sienų ašis“ – `levels[i].axis`:
![plano aukšto skydelis](t32-plano-aukstas.png)

### Kiekių pagrindai (koordinatoriaus 1 punktas) – sprendimas
Kiekių bazės **nekeistos** (sąmatos sumos nepasikeitė). Pakeisti tik pagrindimo tekstai, kad nesakytų „užstatymo / bendrasis /
išorinis kontūras“ apie ašių plotą:

| Kodas | Bazė (dabar) | Pagrindimo tekstas | Pastaba savininkui / architektui |
|---|---|---|---|
| PAR-04 | 1 a. plotas iki sienų ašių × 1,6 | „pirmo aukšto plotas iki sienų ašių“ | fiziškai – užstatymo plotas (išorinis), ~+7 % |
| PAM-02, SIL-06 (plokštė) | 1 a. plotas iki sienų ašių | „pirmo aukšto plotas iki sienų ašių“ | plokštė eina po visa išorine siena – tiksliau išorinis kontūras (~+7 %) |
| Perdangos (shell slab, „Perdanga virš rūsio“) | aukšto plotas iki ašių | „plotas iki sienų ašių“ | priimtina (perdanga remiasi į sienas) |
| ELE-01 / INZ-01 (be inžinerinių planų) | visų aukštų plotas iki ašių | „visų aukštų plotas iki sienų ašių“ | įkainis už m² paprastai – bendrajam plotui |
| APL-05 veja | sklypas − 1 a. plotas iki ašių − dangos | „pirmo aukšto plotas iki sienų ašių“ | tiksliau − užstatymo plotas (veja po siena neauga; keli m²) |
| GRI-01 / GRI-02 | patalpos grindų plotas (netArea, su dalimi < 1,6 m) | jau aiškiai pasako, kiek žemiau 1,6 m | teisinga (grindys įrengiamos visur) |

Bazių keitimas (PAM-02, PAR-04, APL-05 → išorinis kontūras) pakeistų sumas ~0,3–1 % – palikta E4 (takeoff) sprendimui.

### Patalpos plotas vienodas visur (koordinatoriaus 2 punktas)
Rodomas patalpos plotas = `N.Core.areas.roomArea` (be dalies < 1,6 m): plano užrašas, aukšto patalpų sąrašas, patalpos skydelis,
brėžinio eksplikacija ir išklotinės antraštė, brėžinių sąrašo kortelės, IFC `NetFloorArea`, stogo dalių dialogas, PDF.
Patalpos skydelyje mansardoje atskirai – „grindų plotas (su dalimi žemiau 1,6 m)“ (= `netArea`, kaip GRI-01).
`mission.js` nenaudotas ašių ploto skaičiavimas pašalintas.

## V2-E2 (ARCHITEKTURA-v2 f) – `app/js/core/areas.js`
- Vienintelis plotų kodas: `netPolygon`, `netArea`, `roomArea`, `levelArea`, `levelGross` (statybinis), dalis < 1,6 m (`lowPart`,
  `ceilGrid`), klasifikacija (`classOf`), STR plotų lentelė (`table`, `tableHTML`, `NOTES`) – perkelta iš norms.js ir model.js
  (`roomNetAreaRaw` – tik core/areas.js, atsarginis kelias išsigimusiam kontūrui).
- `N.Core.areas(p)` → `{naud, bendr, axis, build, …}` + seni laukai (`bend`, `gross`, `levels`, `footprint`, …).
- Ploni apvalkalai: `N.Norms.areas / netArea / roomArea / levelArea / areaTable`, `N.areaTable`, `N.roomNetArea`.
- Kvietimai perjungti į `N.Core.areas`: app.js (9), estimate.js (8, įsk. `grossArea` → `levelArea().axis`), pdf-client.js (5),
  export.js (4), drawings.js (2), drawings-ui.js, ifc.js, roofui.js.
- Įkeliama index.html ir test3d.html prieš model.js.

## T38 – baldų patikra ir normų suvestinė
- Eilutė: žyma ir tekstas – atskiri elementai (`.fc-tag` nesitraukia, `.fc-msg` laužomas eilutės viduje).
  ![baldų eilutė](t38-baldu-eilute.png)
- Suvestinė: vienas skaičiavimas `N.Norms.summaryCounts(p)` – normų radiniai + baldų patikros patarimai (rodomi tame pačiame skydelyje);
  formos per `N.tp` (`{n} patarimas / patarimai / patarimų`, EN vertimai). Baldų radiniai rodomi visi (buvo riba 40).
- Rasta ir pataisyta: baldų patikra normų skydelyje ėmė aukštus pagal masyvo eilės nr., ne `idx` – rūsio aukšto radiniai nebuvo rodomi.

## T40 – pertvara už namo ribų
`N.partitionOutside(p, w)` (model.js): pertvaros ilgis už patalpų kontūro (tolerancija – pusė išorinės sienos + 2 cm; tvoros ir turėklai
netikrinami). Brėžiant ir įklijuojant – nestatoma, pranešimas; ištempus į kiemą – grąžinama; jau esanti (senas projektas, sumažinta
patalpa) – normų įspėjimas „Pertvara už namo ribų“ su „Ištrinti pertvarą“ (ne „Pataisyti visus“ sąraše).
![pranešimas](t40-pertvara-kieme.png)

## T39 – generatorius iš pradžios ekrano
Mygtukas „Namas pagal norus“ atidaro dialogą virš pradžios ekrano, projekto nekuria; uždarius – lieka pradžios ekranas, projektų skaičius
nepasikeičia; pasirinkus variantą – sukuriamas projektas. Pradžios ekrane generatorius nebeima ankstesnio projekto sklypo.

## Testai
| Testas | Rezultatas |
|---|---|
| tests/t32-plotai.js | 8/8: 29 šablonai, 194 statybinio ploto reikšmės (planas 43 aukštai, sąmata, normos, CSV 29, XLSX 29, kliento PDF 29, pilnas PDF 3) = N.Core.areas ±0,05; „plotas pagal sienų ašis“ 43 aukštai; 58 kiekių pagrindai „iki sienų ašių“; 346 patalpos (29 mansardoje) – sąrašas, skydelis (grindų plotas atskirai 29), brėžinio eksplikacija 314, IFC 346 = roomArea; GRI-01 346 |
| tests/e2-plotai-vienetas.js | 4/4: 346 patalpų netArea = STR lentelės eilutė (29 šablonai), apvalkalai, bendr/build/axis, grep roomNetAreaRaw |
| tests/t38-40.js | 16/16 |
| tests/plotai-vienodi.js | 12/12 |
| tests/golden.js --check | 29/29 be skirtumų (įrašas docs/golden-changes.md; --write nereikėjo) |
| tests/radiniai-b.js | 14/14 |

Visa patikra (tests/check.sh, paleista 2026-12-14 ~10:30–11:40 UTC, kartu dirbant kitiems agentams): S3 testai OK;
`golden.js --check` paskutinį kartą – skirtumai tik aplinkos / priedų eilutėse (`landscape`, `extras` – kito agento E8 darbas), plotų,
patalpų ir kitų sąmatos eilučių skirtumų 0. Kiti kritimai ne S3: `perziura-3d.js` (nėra `$OUT/v3d` katalogo švariame `$OUT`),
`scenarijai-08-10.js` (sintaksės klaida 360 eil. – komentaras „// T33: kainos eurais“ praryja kodą), `generatorius.js` (laiko riba
apkrovoje; atskirai 22/22), `viena-kaina.js` (atskirai OK). `braizymas.js` krito dėl T40 (testas brėžė pertvarą kieme) – pataisytas
testas: pertvara brėžiama miegamajame, 14/14.

Pakeisti seni testai: braizymas.js (T40 – pertvara namo viduje), radiniai-b.js (T28 – „Statybinis plotas“ vietoj „Plotas su sienomis“; T31 – projektas nekuriamas atidarius generatorių),
scenarijai-08-10.js (ataskaitos žodis „bendras“ → „statybinis“).

## Atviri klausimai savininkui
1. Statybinio ploto apibrėžimo šaltinis (STR) – patikrinti e-seime (dabar „prielaida – tikslinama“).
2. Ar PAM-02 / PAR-04 / APL-05 kiekius skaičiuoti nuo užstatymo ploto (išorinis kontūras) – +0,3–1 % sąmatos.
3. PP: „nesudėtingasis statinys“ kriterijus lyginamas su statybiniu plotu ≤ 80 m² (STR 1.01.03 kriterijus – bendrasis plotas?) – patikrinti.
