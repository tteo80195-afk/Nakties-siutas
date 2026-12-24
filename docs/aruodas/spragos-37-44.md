# Nauji namai 37–44 – spragos (2 ratas)

NAUJI NAMAI, 2026-12-24, ~14:10 UTC. Kopijuota ant `naktis-cedreo` 5ed6a211, matuoklis – ant 9008d6ba. Pleistro keičiami failai iki 7e2ce596 nepakito.
Kadrai: `kadrai/<id>-v1…v3.jpg` (po ypatybių nustatymo per sąsają), `<id>-3d.jpg` (iškart po kopijavimo).

## 0. Išplanavimas (3 ratas, ~15:10 UTC) – `pataisa-isplanavimas.patch`

Perduota P. Tinka ant `naktis-cedreo` ac7cc197. Testas `tests/p-isplanavimas-37-44.js` (pleistro viduje): su pataisa 11/11, be jos 3/11.

| Namas | Priežastis | Pataisa |
|---|---|---|
| 38: oficina 5,59 m šalia, kartu durys ir 4 langai | `core/apsaugos.js` `enforceSite`: oficina buvo 2 m už sklypo ribos, todėl programa ją nukėlė į sklypą | jei naujas kambarys liečia namą ir namas telpa – slenkamas sklypas, ne kambarys. Atskiram kambariui galioja senoji taisyklė |
| 40: durys ±30 cm | `plan2d.js`: U laiptų vidurio plyšys nepagauna paspaudimo, todėl pažymimas ir tempiamas **visas kambarys**; holo siena su durimis pasislinko 30 cm. Dėl to neveikė ir „laiptų pataisa“ | permatomas paspaudimo plotas U laiptams |
| 39: 2 dormeriai | matuoklis spaudžia ne tą vietą (kraštinius priskiria rytų / vakarų šlaitui) – **KOKYBĖ**, pataisa nusiųsta. Programa atmesdavo paspaudimą ant karnizo linijos | `siteui.js`: ant karnizo ar užlaidos – dedama 60 cm šlaite. Su abiem pataisomis visi 5 vietoje |

Matuoklis ant ac7cc197 + šis pleistras (skliausteliuose – 14:08 be pleistrų): 37 – 93,8 (93,8), 38 – 92,1 (86,0), 39 – 93,0 (91,5), 40 – 98,5 (90,5), 41 – 100 (93,0), 42 – 96,1 (91,0), 44 – 91,1 (91,1) %. Kambarių, durų ir langų vietos klaidų nebeliko.
Dalis pagerėjimo – iš P jau sulietos `stairs.js` pataisos. Likę: dalių stogai, portikas, balkonas, fasadas aukštui (**KOKYBĖ**), 37 laiptų ilgis (5 sk., 3 p.) ir terasų stogas (**IŠORĖ**).

Regresija su pleistru: p-ribos 25/25, kokybe-ribos 9/9, p-plan-apskritimas 5/5, p-plan-kampai 4/4, p-apsaugos 31/31, p-laiptai-tipai 15/15, isore-aruodas-kukules 19/19. `p-aruodas-c` 20/21 ir su pleistru, ir be jo. Auksinių vaizdų neleidau.

## 1. Skubiausia: paruoštas pleistras `pataisa-37-44.patch`

Tai pasiūlymas – programos kodo pats nekeičiau. Tinka ant 9008d6ba: `git apply docs/aruodas/pataisa-37-44.patch`.

| Dalis | Kam | Ką taiso | Tikrinta |
|---|---|---|---|
| `isore-stogai.js` | **IŠORĖ** | **Nauja regresija (44fd3818 / 4c5076b1):** kol stogas dar numatytasis dvišlaitis, programa pati uždeda apatinį dvišlaitį, o pasirinkus „Plokščias“ jo nenuima. **37, 40, 42 – terasos uždengtos šlaitiniu stogu**, 44 – iškreipia tolesnius veiksmus. Kadras `37-kabantis-kubas-3d.jpg` | kopijavimas su pleistru: 37 – 67/67, 42 – 63/63, 44 – 76/76 (be jo 66/67, 62/63, 75/77) |
| `isore-skydelis.js` | **IŠORĖ** | „Tik aukštui“, „Be apvadų“, „Be kampų lentų“ yra tik zonos `facadeZone / main` skydelyje, o 3D paspaudimas pažymi **sieną** – žmogus jų nepasiekia. Pleistras juos rodo ir sienos skydelyje; priestatus rodo pažymėjus bet kurį stogą | 37 per sąsają: `37-kabantis-kubas-su-pataisa.jpg`; 44 balkonas – tiksliai 2 a. šiaurėje: `44-vila-bokstelis-su-pataisa.jpg` |
| `attic.js` | **P** | Mansarda su sienele 0 (laukai 70° / 25°): šlaitas prasidėdavo 1,1 m žemiau perdangos ir 1 a. fasadas kyšodavo pro jį balta juosta | `39-dvaras-mansarda-su-pataisa.jpg` ↔ `39-…-v1.jpg` |
| `stairs.js` | **P** | Laisvos vietos laiptams ieškoma 20 cm žingsniu, todėl iki sienos lieka 15–20 cm. Pleistras pristumia atgal po 1 cm | nuokrypis: 42 – 20→6, 40 – 27→9, 39 – 11→5, 41 – 25→11, 37 – 40→23 cm |

Testai su pleistru: isore-stogai 22/22, isore-apatinis-stogas 8/8, isore-portikas 7/7, isore-mansarda-info 3/3, isore-mansarda-siena 4/4, isore-stogo-bruozai 8/8 (be `stairs.js` dalies), pastogės sienelė 12/12, laiptų tipai 15/15, laiptų anga 14/14, pusaukščio laiptai 5/5 ir 11/11.
`isore-skydelis` ir `laiptai` turi po 1 klaidą **ir be pleistro**. `p-laiptai-durys` per 105 s nesibaigė – nepatikrinta. Auksinių vaizdų neleidau.

## 2. Rezultatai

| Namas | Kopija | Veiksmų | Matuoklis: 1 ratas → dabar → su pleistru | Akimis |
|---|---|---|---|---|
| 37 kabantis kubas | 66/67 | 283 | 88,4 → **93,8** → 93,8 | tikslus po apatinio stogo pašalinimo; apvadai balti, antstatas medinis – tik su pleistru gerai |
| 38 dvaras su oficinomis | 120/120 | 376 | 91,9 → **86,0** → n | geras: 6 kolonos, balkonas, oficinos |
| 39 dvaras su mansarda | 73/74 | 316 | 95,6 → **91,5** → 93,0 | geras, bet balta juosta virš 1 a.; su pleistru – tikslus |
| 40 perstumti kubai | 51/52 | 213 | 86,4 → **90,5** → 100,0 | tikslus po apatinio stogo pašalinimo; įvažiavimas ne prie vartų |
| 41 kubas šlaite | 42/42 | 146 | 91,0 → **93,0** → 100,0 | tikslus, stiklinis cokolis matomas |
| 42 pakopinės terasos | 62/63 | 259 | 86,5 → **91,0** → 100,0 | tikslus po apatinio stogo pašalinimo |
| 43 du barnhouse | 40/40 | 147 | 100 → **98,3** → n | tikslus; vienas stiklintas frontonas per daug |
| 44 vila su bokšteliu | 75/77 | 272 | 97,9 → **91,1** → 91,1 | pagaliau vila su stogu; balkonas ant bokštelio (su pleistru – vietoje) |

„n“ – su pleistru nematuota. 44 su pleistru matuotas be `stairs.js` dalies; 41 su pleistru – su pataisytu aprašu (5 sk., 7 p.).

**Su pleistru 40, 41 ir 42 pasiekia 100 %.** 37, 38, 39 ir 44 žemiau 95 % laiko tai, kas surašyta 5 skyriuje: matuoklis tų veiksmų dar nemoka, o kopijuotojas juos atlieka.

## 3. Sutvarkyta (patikrinta per sąsają)

| Buvusi Nr. | Namas | Kas | Kadras |
|---|---|---|---|
| 1 | 39 | Sienos virš mansardos: 0 taškų iš 3100 (buvo 144) | `39-…-v1.jpg` |
| 2 | 41 | Cokolinio aukšto stiklas matomas, 13 iš 13 angų | `41-…-v1.jpg` |
| 3 | 44 | Vila turi 40° keturšlaitį, uždedamas pažymėjus bet kurį stogą | `44-…-v1.jpg` |
| 8 | 38, 39 | Portikas su 6 ir 4 kolonomis; 38 – su balkonu virš | `38-…-v1.jpg`, `39-…-v1.jpg` |
| 10 | 41 | Konsolės apačia – fasadas, ne betonas | `41-…-v1.jpg` |
| 11 | 43 | Frontono langeliai išjungiami „Be langelių“ | `43-…-v1.jpg` |
| 13 | 43 | Falcas ant sienų (`fac-seam-black`) | `43-…-v1.jpg` |
| 14 | 37 | HST 200×250 išlieka HST | – |
| 5, 6, 7 | 37 | Fasadas aukštui, apvadai, kampų lentos: funkcija veikia, bet pasiekiama **tik su pleistru** | `37-…-su-pataisa.jpg` |
| 4, 9 | 44, 39 | Balkono vieta ir balta juosta: **tik su pleistru** | `…-su-pataisa.jpg` |

## 4. Liko (mažos, konkrečios)

| Nr. | Namas | Kas | Kam | Siūlymas |
|---|---|---|---|---|
| A | 44 | „Apatinio aukšto stogas“ keičia visus lygius kartu ir perrašo ranka nustatytą sparno dvišlaitį 35° (kadre sparnas – keturšlaitis) | **IŠORĖ** | `coverLower`: neliesti dalies, kurią žmogus jau keitė; numatytą nuolydį imti iš pagrindinio stogo, ne 25° |
| B | 43 | Frontonų stiklinimas „Šiaurės“ įstiklina abiejų tūrių frontonus (2 iš 4), reikia 1 | **IŠORĖ** | raktas pagal frontoną, ne tik pagal šalį |
| C | 37 | Antstato parapetas lieka medinis, nors aukštas tinkuotas (`37-…-su-pataisa.jpg`) | **IŠORĖ** | parapetui imti viršutinio aukšto `levelMat` |
| D | 39 | Variantas „Aukšta 75° / 25°“ su sienele 0 palieka ~0,9 m baltą juostą, nes lūžio aukštis fiksuotas 2 m | **IŠORĖ** | variantuose `h1` = 0 (skaičiuoti), kai sienelė 0. Išeitis dabar: lauke „Apatinio šlaito aukštis“ įrašyti 0 |
| E | 40 | Įvažiavimas ateina prie rytinės garažo sienos, o vartai – pietuose (`40-…-v1.jpg`) | **P** | kelią baigti ties vartų ašimi |
| F | 41 | Tamsi cokolio juosta apjuosia ir 1 a. konsolės kraštą (`41-…-v1.jpg`) | **P** | virš konsolės – fasado medžiaga |
| G | 37 | „Be apdailos“ medžiagos jau yra; ar jos uždedamos visam kambariui vienu veiksmu – nebandžiau | **APDAILA** | – |
| H | visi | Veiksmų beveik nesumažėjo: 146–376, vidutiniškai 252 (buvo 255) | **EKRANAS** | „kopijuoti langą / pritaikyti pažymėtiems“ |

## 5. KOKYBEI – matuoklis

1. **Dalies stogo nemoka uždėti** (`Dalies stogas`, 424 eil.): spaudžia tik „Apatinio aukšto stogą“, niekada nekuria „Atskiro stogo“. Todėl krinta 38, 43, 44, nors kopijuotojas tuos stogus uždeda tiksliai.
2. **Portikas ir balkonas**: dedami kaip `porch` numatyto pločio (260 ir 360 cm). Reikia `colonnade` ir tikslių laukų `ar-n` (`x, py, level, w, d, cols`) – pavyzdys `tests/nauji-namai-ypatybes.js`.
3. **Laiptai**: programa ilgį nustato pagal aukšto aukštį (37 – 275 vietoj aprašo 230), todėl su pleistru centras vis tiek skiriasi 24 cm, nors galas prie tos pačios sienos. Lyginti prigludusį kraštą arba nustatyti ilgį `#f-id`, kaip kopijuotojas.
4. **37 fasadas aukštui**: naudoti „Taikyti → Tik aukštui“ (po pleistro).
5. **38 vakarų oficina** vis dar piešiama 5,6 m greta; kopijuotojas padeda tiksliai. Priežasties neieškojau.
6. **39 dormeriai**: 1 neuždėtas ir 1 per 3,8 m, o kopijuotojas uždeda visus 5. Priežasties neieškojau.
7. 41 aprašo laiptus pataisiau pats: x 990 → 980, nes jie 10 cm lindo į sieną. Tai mano aprašo klaida.

## Kaip pakartoti

```bash
node tests/nauji-namai.js
```

```bash
AK_V=1 node tools/aruodas-kopija.js 37,38
```

```bash
node tests/nauji-namai-ypatybes.js 37-kabantis-kubas
```

```bash
node tests/nauji-namai-matas.js 37-kabantis-kubas
```
