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

## Gamintojų šeimos: IKEA METOD ir IKEA PAX (GRK-25/26)

- Šaltinis: Claude Sheet „Baldų ir medžiagų katalogas“, lapas „Produktų šeimos“ (rev 12, 21 eilutė PS-01.1…PS-07.1). Eksportas – `data/products/src/produktu-seimos-rev12.json`.
- Šeimų aprašai `data/products/ikea-metod.json`, `data/products/ikea-pax.json`: leistinos reikšmės (pločiai, gyliai, aukščiai, fasadų ir durų linijos), kainos su nuoroda į lapo eilutę (`src`), prielaidos (`assume`) atskirai.
- `node tools/products-gen.js` → `app/js/core/products-data.js`; kiekvienas skaičius su `src` tikrinamas: jis turi būti tos lapo eilutės tekste (88 skaičiai), kitaip generavimas krenta (`--check` – sutapimo patikra).
- `app/js/core/families.js`: `N.Core.resolve('ikea-metod' | 'ikea-pax', cfg)` – linija užpildoma moduliais (core/runs.js), kaina iš lapo per PriceBook (kodai PF-…, src `kat` – lapo kaina, `est` – prielaida), montavimas atskiromis PF-MONT eilutėmis, stalviršis – VIR-02. `N.Core.Families.variants(id, {L, ceil})` – 3–5 variantai be block pažeidimų. Plane – daiktai `pf-metod` (3D modelis „kitchen“) ir `pf-pax` („wardrobe“), sąmatos eilutės – iš resolve.
- 6 naujos taisyklės `data/rules/interior/seimos.json` (visos block): R-METOD-WIDTH, R-METOD-SHALLOW, R-METOD-WALLGAP, R-PAX-SLIDING (lubos ≥ 240 cm), R-PAX-75 (75 cm karkasas – tik stumdomoms ar atviram), R-PAX-HEIGHT.
- UI: patalpos skydelis → „Gamintojų šeimos“ → šeima → 3–5 variantai su kaina → „Dėti“ → daikto skydelis (fasadai / durys, aukščiai, vidus su kainos pokyčiu, block variantai išjungti, taisyklės ir kainos eilutės).
- IKEA komplektų patikra (be montavimo): PAX/BERGSBO 100×60×236 – IKEA 241 €, mūsų 213 € (−11,6 %); PAX/FLISBERGET 200×60×236 – 653 € / 466 € (−28,6 %). ±5 % nepasiekiama, kol lape nėra vidaus detalių (skersinių, lentynų) kainų – testas tai rodo kaip informaciją.

## Papildymas: ENHET, vietinė rinka, gamyba pagal užsakymą; gyva peržiūra; METOD eilė ranka

- Naujos šeimos (tas pats formatas, `data/products/*.json` → `products-data.js`, 123 skaičiai sutikrinti su lapu):
  `ikea-enhet` (PS-02.1, linija), `vietine-vento` (Halmar VENTO, PS-03.1/03.2, linija), `gamyba-uzsakymu` (PS-03.3, €/m, „Reikia patikrinti“ → src `est`).
  Kurių kainų lape nėra (ENHET 40/80 grindinės, durys ir rankenėlės; VENTO pakabinamos; MDF koeficientas) – eilutės „Trūksta kainos“ (0 €, src `missing`), sąmatoje nedingsta. Linijos pildymas pirmenybę teikia pločiams, kurių kaina lape yra.
- Sofos, stalai ir kėdės (PS-05…07) – ne šeimos: S5 juos įkėlė kaip tikras katalogo prekes (`data/catalog/kat-papildymas.json`), antros kainų kopijos nedarau.
- Gyva 3D peržiūra: `N.itemPreview(it, px)` (parts3d/d-furn.js, tas pats modelis ir matmenys kaip plane, be talpyklos) – šeimos bloke (mygtukas „Peržiūra“ prie kiekvieno varianto) ir daikto skydelyje; view3d.js perkurtas.
- METOD modulių eilė ranka: daikto skydelyje „Modulių eilė“ – tempimas (HTML5 drag & drop) arba ◀ ▶; `core/runs.js move`, suma nesikeičia, kaina ta pati, rankinė eilė išlieka keičiant fasadus ar sieninių aukštį (keičiant ilgį / aukštą spintą – perskaičiuojama).
- `tests/modulis-a.js` – 24/24; `viena-kaina` 5/5; `golden.js --check` 29/29.

![METOD skydelis](modulis-a-metod.png)

## Papildymas 2: KIVIK / VIMLE konfigūratorius ir kampinė PAX

- KIVIK ir VIMLE – konfigūratorius forma × audinys, skaitantis S5 katalogo eilutes tiesiai (N.ITEMS / N.KAT, `kat-data-extra.js`): formos – katalogo daiktai (KIVIK be priedų / su galvos atrama / kampinė su gulimuoju; VIMLE 4 formos), audiniai – jų KAT variantai. Kainų kopijos šeimose nėra: 21/21 KIVIK derinių kaina = N.PRICES[KAT id]. Patalpos skydelio bloke – variantai su gyva peržiūra ir „Dėti“; pasirinkto daikto skydelyje – formos ir audinio mygtukai su kainos pokyčiu ir peržiūra. Sąmatoje – ta pati katalogo eilutė.
- Kampinė PAX (L): lape kampinės nėra, todėl parametrinė – abi kraštinės užpildomos PAX karkasais (lapo kainos), kampe – karkasas 100 + kampinė jungtis 40 € (eilutė „prielaida – tikslinama“), kampe 1 durys (prielaida). 3D – modelis „wardrobeL“, plane – prie sienos kampo; tarp PAX variantų, kai patalpoje yra kampas su ≥ 150 cm siena.
- `tests/modulis-a.js` – 27/27; `viena-kaina` 5/5; `golden.js --check` 29/29.

## Papildymas 3: virtuvės planuotojas su taisyklėmis

Kainų pokalbio dokumente („Kainų pokalbiui – nurodymai“, naujausia versija 2026-12-14) virtuvės taisyklių JSON dar nėra – naudotos koordinatoriaus nurodytos reikšmės, šaltinis „prielaida – tikslinama“.

| Taisyklė | Lygis | Riba |
|---|---|---|
| R-KIT-TRIANGLE | warn | kraštinių suma 4–7,9 m, kiekviena kraštinė 1,2–2,7 m (planuotojo paieška ir patikra skaito tuos pačius parametrus) |
| R-KIT-PASSAGE | warn | praėjimas prieš spinteles ≥ 120 cm (planuotojo patikra „pass“ skaito parametrą) |
| R-KIT-BETWEEN | warn | tarp priešingų eilių / iki salos ≥ 120 cm |
| R-KIT-SINK-SIDE | warn | šalia plautuvės bent vienoje pusėje ≥ 45 cm stalviršio |
| R-KIT-SINK-DRAIN | warn | plautuvė ≤ 8 m nuo drėgnos patalpos (nuotekų stovo vietos) |
| R-KIT-DW-NEAR-SINK | warn | indaplovė greta plautuvės (be tarpinio modulio) |
| R-KIT-HOB-HOOD | warn | virš kaitlentės gartraukis |
| R-KIT-HOB-POWER | warn | kaitlentės galios išvadas ≤ 1 m (D.points) |
| R-KIT-FRIDGE-OVEN | warn | šaldytuvas ne greta orkaitės ar kaitlentės |

- Plane (pasirinkus virtuvę ar jos modulį): darbo trikampis plautuvė–kaitlentė–šaldytuvas su kraštinių ilgiais ir suma, žalia / raudona pagal ribas; piešiama kiekvieno perpiešimo metu, todėl tempiant modulį matosi iškart. Skydelyje – visų 24 taisyklių būsena su „Pataisyti“.
- 29 šablonų virtuvės: trikampis visur 4,8–6,05 m; 6 šablonų virtuvės > 8 m nuo drėgnų patalpų (perspėjimas – geometrija), barn-90 – praėjimą siaurina kavos staliukas („Patraukti baldus“ sutvarko; tests/virtuve.js tai daro).
- `tests/modulis-a.js` 28/28 (24 taisyklės su teigiamu, neigiamu atveju ir „Pataisyti“; trikampis plane su 3 kraštinėmis ir suma, keičiasi pastūmus modulį), `virtuve` OK, `virtuve-isklotine` 3/3, `viena-kaina` 5/5, `golden` 29/29. `virtuve-inzinerija` 37/38: mansarda-130 stovo ir gegnės kolizija yra ir šablone be virtuvės (stogo konstrukcijos pakeitimas, ne virtuvės).

![Darbo trikampis plane](modulis-a-trikampis.png)

## Papildymas 4: sukama 3D peržiūra ir PAX vidaus organizatorius

- Konfigūratoriaus peržiūra sukama pele (tempti – sukti, ratukas – artinti): `N.itemViewer` (parts3d/d-furn.js) – vienas bendras WebGL kontekstas visam skydeliui; perpiešus skydelį ankstesnio daikto geometrija atlaisvinama, uždarius (nėra peržiūros lango) – `renderer.dispose()` ir konteksto atlaisvinimas; piešiama tik pasikeitus vaizdui. Testas: 12 perpiešimų – geometrijų skaičius stabilus (29–34), uždarius – kontekstas neaktyvus.
- PAX vidaus organizatorius kiekvienai sekcijai (karkasui): skersinis + lentyna, du skersiniai, lentynos, stalčiai + skersinis, ištraukiami krepšiai, mišrus; kaina šalia kiekvieno varianto. Kainos: krepšiai 50 / 75 cm – lapas (PS-04.3), 100 cm – prielaida pagal 50 cm, skersinis ir lentyna – prielaidos, stalčiai – „Trūksta kainos“ (lape nėra). 3D – naujas modelis `paxSystem` (karkasai, vidus pagal sekcijas, durys; peržiūroje durys nerodomos, kad matytųsi vidus).
- `tests/modulis-a.js` 30/30, `viena-kaina` 5/5, `golden.js --check` 29/29.

![PAX vidus](modulis-a-pax-vidus.png)

## Papildymas 5: METOD išklotinė ir kampinės PAX vidus 3D

- Gamintojų virtuvės linija (METOD, ENHET, VENTO) išklotinėje (brėžiniai ir PDF – tas pats `N.Drawings` lapas) piešiama moduliais: kiekvieno modulio fasadas (durys, plautuvė su maišytuvu, indaplovė, orkaitė po kaitlente, aukšta spinta), sieninės spintelės ir gartraukis virš kaitlentės, stalviršis; matmenų grandinėse – kiekvieno modulio plotis, vertikaliai – stalviršio aukštis 900 mm, tarpas iki sieninių 550 mm, sieninių aukštis. Siauras kabliukas `drawings.js` (wallElev) → `N.Interior.elevModules`; braižoma tuo pačiu kitchen.js modulių fasadų piešimu.
- Kampinė PAX 3D – modelis `paxSystemL`: abi kraštinės su tuo pačiu vidaus organizatoriumi pagal sekcijas, kampinis modulis su lentynomis; peržiūroje durys nerodomos.
- `tests/modulis-a.js` 32/32, `virtuve-isklotine` 3/3, `viena-kaina` 5/5, `golden.js --check` 29/29.

![METOD išklotinė](modulis-a-metod-isklotine.png)

## T78: gamintojų virtuvių inžineriniai taškai

- Priežastis: gamintojų virtuvės (pf-metod, ENHET, VENTO, gamyba pagal užsakymą) nekūrė D.points – sąmatoje dingdavo vandentiekis ir nuotekos (patalpoje „Virtuvė su svetaine“ be jokių kitų taškų – visi), su vonia virtuvei likdavo per mažai vamzdžių.
- Pataisa: `N.Core.Points.familyModules / virtualModules` (core/products.js) – iš šeimos linijos modulių sudaromi virtualūs km modulio daiktai toje pačioje linijos vietoje (plautuvė, indaplovė, kaitlentė su orkaite, spintelės); D.points ir engineering.js (elektra, prietaisų vandens taškai) juos naudoja kaip planuotojo modulius. ENHET / VENTO linijoje prietaisų vietos pažymimos (plautuvė, greta indaplovė, kaitlentė – toliau), gamybai pagal užsakymą – ¼ / ¾ ilgio (prielaida). `Eng.sig` dabar apima šeimos konfigūraciją ir virtuvės taškų perkėlimus (kitų projektų parašas nesikeičia).
- `tests/t78-virtuves-taskai.js` 10/10: virtuvė ir „Virtuvė su svetaine“, su vonia ir be – METOD vandentiekis + nuotekos = km virtuvės toje pačioje vietoje +3,9 % / +5,6 %; plautuvė – 3 taškai (šaltas, karštas vanduo, nuotekos DN50); pašalinus plautuvę taškai dingsta, INZ-65 mažėja; visos 4 šeimos – plautuvė, indaplovė, kaitlentė, orkaitė. `virtuve-inzinerija` 38/38, `modulis-a` 32/32, `viena-kaina` 5/5, `golden` 29/29.

### Likęs atotrūkis (silpniausi kriterijai)

- **Interjero katalogas (3)**: šeimos – METOD, PAX, ENHET, VENTO, gamyba pagal užsakymą; sofos / stalai / kėdės – katalogo prekės (S5), be parametrinio konfigūratoriaus (KIVIK forma × audinys galėtų skaityti tas pačias KAT eilutes); nėra produktų nuotraukų ir tikrų 3D modelių (parametriniai „kitchen“, „wardrobe“).
- **Produkto konfigūratorius (4)**: parametrai, variantai, taisyklės, kaina, gyva 3D peržiūra ir modulių eilė ranka veikia; peržiūra – statinis vaizdas (nesukama pele); stalčių, kampinių spintelių ir vidaus detalių kainų lape nėra; ENHET / VENTO dalies kainų nėra („Trūksta kainos“).
- **Spintos (4)**: PAX stumdomų durų kainos lape nėra (rodoma „pagal užklausą“), vidaus detalės (skersinis, lentyna) ir kampinis PAX modulis – prielaidos; komplektų patikra ±5 % nesutampa (IKEA kaina su vidaus detalėmis).
