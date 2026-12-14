# Modulis A – interjero konfigūratorius (variklis)

Šaltinis: `docs/ARCHITEKTURA-v2.txt` c dalis, `docs/ARCHITEKTURA-v2-moduliai.txt` „Modulis A“. Testas: `tests/modulis-a.js` (įtrauktas į `tests/check.sh`).

## Failai

| Failas | Kas |
|---|---|
| `app/js/core/runs.js` | Linijos sprendiklis `N.Core.Runs`: DP lentelė (`table`), `fill` (likutis ≤ 5 cm – užpildas), `resize` (modulio plotis keičiasi, kaimynai persiskirsto, suma nesikeičia), `normalize` (auto taisyklė R-KIT-RUN-FIT), `check`, `positions`, `swap`, `move`. |
| `app/js/core/rules.js` | JSON taisyklių vertintojas `N.Core.Rules` be `eval` (JSON Logic stiliaus: var, palyginimai, and/or/not, aritmetika, in, some/all/none/count/filter/sum/map). Lygiai block / warn / auto, faktų ir pataisymų registrai, `check(scope, target, {auto})`, `fix`, `allowed`. |
| `data/rules/interior/{virtuve,spinta,patalpa}.json` → `app/js/core/rules-data.js` | 12 taisyklių (lentelė dokumente); generuojama `node tools/rules-gen.js` (`--check` – sutapimo patikra). |
| `app/js/core/products.js` | `N.Core.resolve(family, cfg)` → {dims, parts, lines (PriceBook), price, points, violations}. Šeimos: `catalog`, `kitchen-module`, `wardrobe` (3 formos, 6 užpildymai, stumdomos / varstomos durys). Spintos daiktai `wr-straight`, `wr-corner`, `wr-niche`; jų sąmatos eilutės per `N.Core.itemLines` (kortelė = konfigūratorius = sąmata). Taškai `N.Core.Points` / `N.Core.points(p)` (D.points). |
| `app/js/core/live-price.js` | `N.Core.Live`: pilna sąmata vieną kartą, toliau – tik pakeisto elemento eilutės (`change`), taškų vieneto eilutės, patalpos apdailos pokytis iš sąmatos kiekių (`roomFinish`). |
| `app/js/interior.js` | Taisyklių faktai ir „Pataisyti“ veiksmai (virtuvė, spinta, patalpa), modulio pločio keitimas, spintos skydelis, paletės blokas patalpos skydelyje. |
| `app/js/kitchen.js` (siauri pakeitimai) | Užpildymo lentelė iš `core/runs.js`; kiekvienas planas įrašo linijas `k.runs = [{role, len, seq}]`; `plan(…, {useSeq})` / `N.Kitchen.rebuild` – išdėstymas pagal sekas (UI ir 3D tie patys); `checks` grąžina skaitines reikšmes; sala ir dvieilė – pagrindinė eilė nuo 240 cm, kai 300 cm vietos nėra; sala trumpesnė už sieną ≥ 2 × 95 cm. |
| `app/js/engineering.js` (siauri pakeitimai) | Virtuvės modulių taškai – iš `N.Core.Points.room` (D.points) vietoj euristikų; stalviršio rozetės: 2 lizdai kas 120 cm, ≥ 60 cm nuo plautuvės krašto arba IP44. |
| `app/js/core/derive.js` (1 eilutė) | `D.points`. |

## Rezultatai

`node tests/modulis-a.js` – **15/15 OK**, konsolės klaidų 0:

| Kriterijus | Rezultatas |
|---|---|
| ≥ 12 taisyklių JSON, teigiamas + neigiamas testas, „Pataisyti“ | 12/12 (2 block virtuvėje, 1 block spintoje, 1 auto, 8 warn); kiekvienas warn / block „Pataisyti“ ir auto pašalina pažeidimą |
| Vedlys 5 formos × 240 / 360 / 480 cm | 12/15 išdėstyta, tarpai 0 cm, užpildai ≤ 5 cm, 0 block; 3 neišdėstomos (žr. nukrypimus) |
| Pakeitus modulio plotį suma = linijos ilgis | pvz. B30 → B40: „TF60 B30 D40 H60 W60 S60 C90“ → „TF60 B40 B30 H60 W60 S60 C90“, 400 = 400 cm; kaina 5 602 → 5 562 € (= sąmatos eilutės), išklotinė atsinaujina |
| Kriauklė → 3 taškai, ištrynus dingsta | šaltas, karštas vanduo, nuotekos DN50; ištrynus INZ-65 6 → 5, inžinerijos etapas 30 019 → 29 870 € |
| Spinta 3 formos × 6 užpildymai × 2 durys | 36/36, resolve = kortelė = itemQuote = sąmata (skirtumas 0,0000 €); tiesi varstoma 1 030 €, stumdoma 1 224 €, kampinė stumdoma su stalčiais 2 436 €, niša su lentynomis 841 € |
| Vienas parametras → suma ≤ 16 ms (p95), ~200 m² | barn-15 (198 m²), 300 pakeitimų: p95 0,1–0,4 ms, max 4–11 ms (pilna sąmata 184–387 ms); gyvas spintos pokytis −351,85 € = sąmatos −351,85 € |
| Paletė: rodytas pokytis = tikras | 30/30 (2 patalpos × 15 paletių, ±0,01 €; grafiko priedai po pritaikymo papildomai iki 58 €) |

Regresija: viena-kaina 5/5, virtuve 30 virtuvių OK, virtuve-inzinerija 38/38 (0 kolizijų), virtuve-isklotine 3/3, baldu-kainos OK, katalogas-variantai OK, `golden.js --check` 29/29 be skirtumų.

## Nukrypimai nuo dokumento

- **Virtuvės vedlys 5 × 3**: 12 iš 15 derinių išdėstoma; tiesi, U ir sala ant 240 cm sienos neišdėstomos, nes jas draudžia esamos planuotojo ergonomikos taisyklės (tiesiai reikia ≥ 270 cm: darbinis paviršius ≥ 60 cm tarp plautuvės ir kaitlentės, kaitlentė ≥ 30 cm nuo aukštos spintos; U – praėjimas 116 < 120 cm; sala būtų < 120 cm su 90 cm praėjimais). Vedlys praneša priežastį ir pažeidžiančio išdėstymo nesiūlo.
- **R-KIT-FRIDGE-OVEN** (prielaida): aukštų integruotų spintų pora šaldytuvas + orkaitė (su savo ventiliacija ir dvigubomis sienelėmis) laikoma tinkama – taisyklė taikoma orkaitei po stalviršiu (H60). Kitaip kiekviena automatiškai suplanuota virtuvė gautų perspėjimą, o E6 reikalauja tos pačios kainos.
- **Kaina realiu laiku**: gyvas pokytis – tiesioginių sąmatos eilučių (tarpinės sumos) pokytis; grafiko priedai (etapas „extras“) ir inžinerijos trasų ilgiai perskaičiuojami po pakeitimo (pilna sąmata). Paletės peržiūra lyginama su tikru tarpinės sumos pokyčiu.
- **Kampinė spinta**: plane ir 3D – esamas modelis `wardrobeL` (gylis 3D – 60 cm), kaina ir moduliai – pagal konfigūraciją.
- Kainos daugikliai spintai (stumdomos durys × 1,25 kaip katalogo „Spinta su stumdomomis durimis“, užpildymų BAL-36 daugikliai, niša 0,92, kampas 1,4) – prielaidos, tikslinamos.
