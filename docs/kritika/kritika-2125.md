# Kritika Nr. 1 – 2026-12-23 21:25 UTC (kodas `0dfb638b`)

Peržiūrėta: 3 namai pilnai (`dviaukstis-180`, `inf-ma-0r-4m-02`, `inf-2a-1r-4m-02` – visi 51 kambarys iš 2 kampų, fasadai, stogas, kiemas), 2 namų svetainės ir vonia, sąmatos eilutės 61 šablone, apdailos medžiagos 311 šablonų. Grafika „Aukšta“, 2026-06-21 12:00. Kadrai – `docs/kritika/kadrai/2125/`.

**Verdiktas: savininkas teisus – namas neužbaigtas.** Trys priežastys pagadina beveik kiekvieną namą, ir visos trys – mažos pataisos: plytelių piešinys (91 % šlapių patalpų), cokolio dėžė (rūsiai ir garažai), SSAO juostos ant sienų (visi kambariai).

## KRITINĖS

| # | Kas blogai | Kiek | Kaip turi būti (standartas) | Kur / priežastis | Taiso |
|---|---|---|---|---|---|
| K1 | **Vonia išklota lauko akmenimis.** „Teraco 60×60“ piešiama kaip skaldytas akmuo su 2–4 cm juodomis siūlėmis. Kadras 01 | **293 iš 852** šlapių patalpų šablonuose | Teraco – lygi plytelė 60×60, smulkūs trupiniai 2–15 mm, siūlė 2 mm plytelės tono | `catalog.js:147` `tile-terrazzo` tex `'stone'` (= `a-core.js:315` akmenų mūras). Tas pats `tile-travertine` (`catalog-plus.js:155`) | APDAILA |
| K2 | **„Metro“ plytelės kaip plytų mūras**: siūlė ~1 cm, tamsiai pilka. Kadras 02 | **484 iš 852** (kartu su K1 – 91 %) | 10×30 plytelė, siūlė 2 mm, šviesiai pilka, blizgi, briauna su atspindžiu; ne „popierinė“ | `catalog.js:139`, tex `'brick'`; tarpas 4 px iš tekstūros = ~1 cm (`a-core.js` `case 'brick'`). Reikia atskiro rašto „metro“ su siūle mm, ne plytų generatoriaus. Taip pat `tile-green`, `tile-pink-metro`, `tile-sage-metro`, `KAT-SNA-025/026` | APDAILA |
| K3 | **Pliko betono juosta po lubomis rūsyje** (~15–20 cm, visu išorinių sienų perimetru). Kadras 03 – tikėtina, kad tai savininko „pamiršta išglaistyti“ | visi namai su rūsiu – **85 šablonai**; matuota 3 iš 3 | Siena glaistyta ir dažyta iki lubų | `parts3d/b-build.js:277-283`: 1 a. cokolio dėžė su rūsiu 8 mm storesnė už sieną ir eina iki −50 cm, rūsio lubos −30 cm. Vidinė pusė (`raw`) neturi išlįsti: vidinį kraštą imti `t/2 − 1`, ne `tp` | P |
| K4 | **Garažas: pliki blokeliai 43 cm nuo grindų ir vartai kabo virš žemės.** Vartai iš vidaus ir lauko užstoti cokoliu – automobilis neįvažiuotų. Kadrai 04, 05 | cokolis neiškerpamas **58 iš 93** garažų; pliki blokeliai – kiekviename tikrintame (4 iš 4, ~10 % garažo sienos ploto) | Vartai iki grindų, cokolis iškirptas; siena tinkuota ir dažyta iki grindų (apačioje – 10 cm cokolio juosta) | `b-build.js:280` `gcut` ima kambarį pagal **sienos vidurį** (`rPos/rNeg`); kai garažo ir namo fasadas – viena siena, tai ne garažas → 0. `:618` `gdrop` ima pagal **angos** vietą – teisingai. Naudoti angos kambarį. Vidinė cokolio pusė žemiau 0 – `raw` → kambario sienos apdaila | P |
| K5 | **`docs/BAIGTA.md` 28 eil. „vartai iki žemės 12 / 12 ✅“ – klaidingai žalia.** Testas matuoja vartų dėžės apačią, o vartai yra už cokolio | – | Spindulys iš lauko į vartų apačią (h 5 cm) turi pirma pataikyti į vartus | `tests/kokybe-garazas.js` | KOKYBĖ |
| K6 | **Mansardoje pliki blokeliai** tarp žemos sienelės ir šlaitinių lubų / po stoglangiu – ir miegamajame, ir vonioje. Kadrai 06, 07 | 4 iš 6 tikrintų mansardų | GK iki šlaito, stoglangio angokraštis – baltas GK, viršuje horizontalus, apačioje vertikalus | mansardos sienos apdailos sluoksnis baigiasi žemiau, nei prasideda lubos (h 1,13–1,49 m) | P |
| K7 | **Vertikalios tamsios juostos ant kiekvienos sienos** – atrodo kaip nešvarus, neišglaistytas GK. Kadras 09; be SSAO tas pats kambarys švarus – kadras 10 | visi kambariai, „Vidutinė“ ir „Aukšta“ | Lygi dažyta siena, tamsėja tik kampai | SSAO `e3-grafika.js` `AO_FS`: žiūrint kampu normalė iš pusės raiškos gylio „laiptuoja“, siena uždengia pati save. Didinti `Pb` poslinkį pagal kampą (`/ max(0.1, dot(N, V))`), normalę imti iš pilnos raiškos gylio | GRAFIKA-V |
| K8 | **Mansardos vonia: dušas prie dažytos sienos.** Išklotos tik 1–2 sienos, žema sienelė prie dušo – mėlyni dažai, lubos virš dušo – medis. Kadras 07 | mansardų vonios (tikrinta 1) | Dušo zonoje plytelės iki lubų, visos 4 sienos arba aiški riba su profiliu; hidroizoliacija; lubos – drėgmei atsparus GK | mansardos sienos (`atticWall`) nepaiso `r.tile` žemai sienelei | P + APDAILA |
| K9 | **Virtuvės langas užstatytas spintelėmis ir gartraukiu.** Kadras 08 | pagal planą susikerta **306 iš 507** virtuvės eilių (geometrija; vaizdu patvirtinta 3 namuose) | Prieš langą viršutinių spintelių nėra; kaitlentė ir gartraukis – prie aklinos sienos; po langu – plautuvė | šablonų / automatinio apstatymo taisyklė; 3D – spintelė neturi būti piešiama lango pločiu | INTERJERAS |
| K10 | **Priartinus dingsta šilumos siurblio ir grilio korpusai** – lieka kojelės ir šešėlio dėmė. Patvirtinta tikroje sąsajoje ratuku (≤ 12 m). Kadrai 12, 15 | 3 iš 3 namų | Daiktas matomas iš bet kurio atstumo | tinklai `visible = true`, bet nepiešiami – tikėtina sujungtų (`_glMerged`) ir originalių perjungimas, `i2-gl-g-nasumas.js`; priežasties iki galo nenustačiau | GRAFIKA-L |
| K11 | **Baltos kampinės lentos kiaurai per stogą** – 4 stulpai virš karnizo. Kadras 11 | mediniai mansardiniai namai (tikrintas 1) | Lenta baigiasi po karnizo pakalimu | kampinių lentų aukštis – pilnas aukšto aukštis; mansardoje – žema sienelė (`core/facade.js` „baltos kampų lentos“) | IŠORĖ |

## SVARBIOS

| # | Kas blogai | Kaip turi būti | Taiso |
|---|---|---|---|
| S1 | **Jokiame kambaryje nėra rozečių ir jungiklių**, nors sąmatoje jų ~65 vnt. ir 118 montavimo taškų. Jungikliai atsiranda tik ėjimo režimu | Rozetės 30 cm, virtuvėje 110 cm, jungiklis 90–110 cm prie durų rankenos pusės, IP44 vonioje – iš `N.Eng` taškų (jau yra vietos ir kiekiai), vienu `InstancedMesh` | INTERJERAS (3D) + P (duomenys) |
| S2 | **Įkainota, bet nematoma:** saulės elektrinė 3 kW (2 046 €), stovo išvadai per stogą 2 vnt., vėdinimo difuzoriai 15 vnt. ir lauko grotelės. Stogas tuščias. Elektrinės priežastis: šablonai ir sąmata naudoja `utilities.solar`, o 3D (`c-roof.js:805`) – `exterior.solar` | Moduliai ant pietinio šlaito (3 kW ≈ 7 vnt. 1,76×1,13 m), alsuokliai Ø110 su įlaja, lubose Ø125 difuzoriai | IŠORĖ (stogas), INTERJERAS (difuzoriai) |
| S3 | **Matoma, bet neįkainota:** garažo lubos (17 iš 17 garažų – nėra eilutės), garažo / techninės / sandėliuko grindų danga „betonas“ – 0 € (126 patalpos iš 853) | Garažui GK EI30 arba tinkuotos ir dažytos lubos; grindims – dulkių nekeliantis impregnantas / epoksidas arba aiški eilutė „šlifuotas betonas“ | KAINOS |
| S4 | **Nėra sąmatoje:** langų ir durų angokraščių apdaila (tinkas + glaistas + dažai, ~5 m langui), pastoliai fasadui, statybinių atliekų išvežimas, galutinis valymas | Atskiros eilutės; pastoliai pagal fasado m² | KAINOS |
| S5 | **Plytelės ant plikų blokelių:** pilnai išklotoje vonioje nėra nei tinko, nei lyginimo eilutės (99 vonios iš 61 šablono) | Mūras → cementinis tinkas po plytelėmis; GK → gruntas. Hidroizoliacija duše – 2 m aukščio, ne 0,3 m visur | KAINOS |
| S6 | **Medžio dailylentės – lubos rūsio sandėlyje, vonioje, skalbykloje**; piešinys su geltonai žaliomis dėmėmis (ta pati tekstūra ir medinio fasado lentose). 933 patalpos, iš jų 228 šlapios. Kadrai 02, 03, 11 | Numatyta – balti GK; medis tik svetainėje ar mansardoje. Pušis – tolygus tonas, be žalių dryžių, lenta 96–140 mm, V griovelis | APDAILA (numatytasis + tekstūra) |
| S7 | **Balta – ne balta:** vidurdienį sienos pilkos / rudos (~RGB 150), klozetas, praustuvas, skalbyklė iš viršaus smėlio spalvos (atspindi medines lubas). Tas pats kadras pirmą sekundę būna 2× šviesesnis, paskui užtemsta | Baltos sienos dieną ≥ RGB 215, santechnika balta; ryškumas pastovus | GRAFIKA-V |
| S8 | **Tamsūs stačiakampiai ant grindų prie durų** (holas, svetainė, koridorius). Kadras 13 | Jokių aštrių dėžių – minkštas šešėlis | GRAFIKA-V |
| S9 | **Lietvamzdis įlindęs į sieną** – matosi brūkšninė linija; sąmatoje skaičiuojamas tik karnizo ilgis (30,8 m), lietvamzdžių metrai (~5 × 6 m) neįskaičiuoti. Kadras 12 | Vamzdis 2–4 cm nuo sienos su laikikliais kas 2 m; kiekiai atskirai: latakas m, lietvamzdis m | IŠORĖ + KAINOS |
| S10 | **Tarp garažo ir įvažiavimo – pieva** (danga baigiasi ~3–4 m iki vartų). Kadras 05 | Danga iki pat vartų, vartų pločio + 0,5 m iš šonų, lietaus latakas prieš vartus | APLINKA |
| S11 | **Laiptų angos kraštas ir perdangos galas – plikas betonas** (h 2,81–3,05 m). Kadras 16 | Perdangos briauna apdailinta GK, dažyta | P |
| S12 | **Virtuvė be „priešsienio“** – dažai už kaitlentės ir plautuvės | Plytelės / stiklas / stalviršio medžiaga 60 cm tarp stalviršio ir spintelių, ir eilutė sąmatoje | INTERJERAS + KAINOS |
| S13 | **Sienų plytelės baigiasi be krašto**, nelygiu galu (WC ir skalbykla iki 1,2 m), siūlės kyšo virš ribos | Metalinis arba listelio kraštas, riba – sveika plytelių eilė | APDAILA |
| S14 | **Rūkas ant sofos prie stiklo**: žiūrint pro stumdomas duris kambaryje esantys baldai pusiau dingsta. Kadras 14 | Stiklas neturi uždengti daiktų, esančių arčiau kameros | GRAFIKA-V |
| S15 | Šablonas „Namas ant šlaito: garažas po namu“ stovi **lygioje pievoje, garažas – 1 a.** Dar 4 „šlaito“ šablonai irgi be reljefo: `inf-2a-0r-4m-08`, `inf-2a-0r-3m-09`, `inf-3a-1r-3m-01`, `inf-2a-1r-3m-01` | Reljefas pagal pavadinimą arba kitas pavadinimas | P (šablonai) + APLINKA |

## KOSMETINĖS

- Išorinė palangė – plona juoda juosta, atitrūkusi nuo rėmo, po baltu apvadu (→ IŠORĖ): 2–3 cm iškyša su nuolydžiu, prigludusi prie rėmo.
- Knygų lentyna su knygomis techninėje, skalbykloje ir rūsyje (→ INTERJERAS): ten – ūkinė lentyna, dėžės, skalbimo priemonės.
- Biuro kėdė garaže, dvi kėdės prie vieno stalo (→ INTERJERAS).
- Fotelis kabinete nugara į kambarį (→ INTERJERAS).
- Tos pačios patalpos viena siena ruda / rožinė, kitos baltos, be aiškaus sumanymo (→ APDAILA).
- Betono grindys su parketo raštu (→ APDAILA): šlifuotas betonas be „lentučių“, siūlė kas 3–6 m.
- Grindjuostė ant plytelėmis išklotos sienos (WC, vonia) – realybėje jos nėra; sąmatoje jos ir nėra (→ APDAILA).

## Aruodo kopijavimas

Šiame rate nelietas – skaičiai iš KOKYBĖS / FABLE-B: 94 % elementų tikslūs, 14 neįmanomų; oficialus matas A 91 %. Žemiausi namai: 13 (63 %), 20 (62 %), 17 (86 %), 15 (87 %). Kitame rate pats atkursiu 2–3 namus.
**Svarbu:** matuoklis tikrina geometriją, o savininkas dar žiūrės į fasadą, stogą ir vidų – K3, K4, K6, K11 matysis ir tiksliai atkurtame name.

## Testai → KOKYBĖ

1. **`tests/kritika-plikas-muras.js`** – parašytas, veikia (~10 s šablonui): spinduliais tikrina kiekvieną kambario sieną kas 12 cm aukščio, ar nesimato `raw-block / raw-concrete / raw-gk`. Dabar **krenta 11 iš 14** tikrintų šablonų. Siūlau į vartus.
2. **Plytelės**: kiekvienos `group: 'tile'` medžiagos `tex` ∈ {tile, marble, metro, mosaic}; siūlė 1,5–3 mm; plytelės dydis tekstūroje = dydis pavadinime ±5 %. (Dabar kristų 10 iš 108.)
3. **3D ↔ sąmata abiem kryptimis**: kiekvienam kambariui – grindų, sienų, lubų eilutė > 0 €; kiekvienai sąmatos eilutei su matomu gaminiu (PV, difuzorius, rozetė, jungiklis, alsuoklis, lietvamzdis) – ≥ 1 matomas tinklas. Pradžia – `tests/kritika-samata.js`.
4. **Virtuvė ↔ langas**: viršutinė spintelė ar gartraukis nesikerta su lango anga.
5. **Garažo vartai matomi**: spindulys iš lauko h 5 cm vartų plotyje pirma pataiko į vartus (ne cokolį); danga nuo gatvės iki vartų ištisinė.
6. **Niekas nekyšo virš stogo**, išskyrus kaminą, alsuoklį, anteną, PV.
7. **Daiktas nedingsta artėjant**: kiekvieno lauko daikto matomų pikselių skaičius 30 / 12 / 6 m atstumu auga, ne krenta iki 0.
8. **Sienos lygumas**: vienspalvės sienos kadre šviesumo svyravimas eilutėje ≤ 3 % (gaudo SSAO juostas).

## Patarimai koordinatoriui

**Daryti pirmiausia (pagal naudą / darbą):**
1. APDAILA – K1 + K2 (du `tex` laukai ir vienas naujas raštas; sutvarko 91 % vonių).
2. P – K3 + K4 (abu `b-build.js:277-283`, viena vieta) ir K6.
3. GRAFIKA-V – K7, paskui S7.
4. GRAFIKA-L – K10; IŠORĖ – K11 ir S2 (PV); INTERJERAS – K9, S1.
5. KOKYBĖ – 1 ir 2 testai į vartus iškart, kad niekas negrįžtų; K5 perrašyti.

**Nedaryti:**
- Nepradėti naujų katalogo gaminių ir baldų, kol yra K1–K11: savininkas mato sienas ir plyteles, ne 48-ą sofą.
- Netaisyti juostų didinant glotninimą – jos tik išplis. Taisyti priežastį.
- Neskelbti eilutės žalia pagal dėžės (`Box3`) matmenis – tik pagal tai, kas matoma.
- Plytelių, garažo ir sąmatos pataisos keis kainą – įrašyti `docs/golden-changes.md`, kitaip vartai kris.
