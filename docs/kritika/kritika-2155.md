# Kritika 2 – 2026-12-23 21:55 UTC

Versija: `naktis-cedreo` 9d19c01f. Pats atkūriau 9 sunkius Aruodo namus (3, 6, 12, 13, 14, 15, 17, 18, 20) per sąsają (`tools/aruodas-kopija.js`; atkurta ant versijos be 9d19c01f, todėl 13 namo planas ten dar senas) ir **pažiūrėjau, kaip jie atrodo**. Kadrai: `docs/kritika/kadrai/2150/`.

## Svarbiausia

**Matuoklis sako 94 %, o akis sako „ne tas namas“.** Matuoklis lygina skaičius plane (`p.openings`, `p.roof`), bet ne tai, kas nupiešta. 9 atkurtuose namuose **24 iš 100 langų ir lauko durų 3D nesimato arba yra uždengti** (krenta 7 iš 9 namų). 36 šablonuose – 0 iš 467, todėl nė vienas šablonų testas to nerodo.
Savininkas žiūrės į fasadą, o ne į JSON. Kol tai nesutvarkyta, 95 % tikslas nepasiektas, net jei matuoklis žalias.

## KRITINĖ

| Nr. | Kas blogai | Kadras | Kaip turi būti | Kas taiso |
|---|---|---|---|---|
| K12 | **Frontono langai ir durys dingsta.** Frontonas piešiamas ištisine plokštuma ir uždengia 2 a. langus: lieka tik palangės brūkšnys baltoje sienoje. Namas 03 matuoklyje 100 %, bet jo 2 a. frontonų langų nėra. Taip pat 15, 17 (viršutinių langų juosta), 18, 20. Vieta: `parts3d/c-roof.js:507` (`r.walls`) – angos neiškerpamos | 01, 02, 07 | Frontone iškirpta anga, langas su angokraščiu ir palange, kaip 1 aukšte | **IŠORĖ** (kartu P) |
| K13 | **Langas kyšo virš stogo / kabo ore.** Barnhouse 500×300 langas – stiklo stačiakampis už stogo šlaitų; mansardos 2 a. langai kabo prieš šlaitą; balkono durys stovi šlaite be jokio stoglangio | 01, 05, 10 | Frontone langas apkerpamas pagal šlaitą (trikampė / trapecinė vitrina). Šlaite – automatiškai stoglangis su šonais ir stogeliu arba aiškus klausimas | IŠORĖ + P |
| K14 | **A formos namas neatpažįstamas**: dėžė plokščiu stogu, ant jos mažas frontonas. Matuoklis – 94,8 %. Pagrindinis stogas remiasi į viršutinio aukšto kontūrą, o platesnis 1 aukštas gauna plokščią stogą. Lietvamzdžiai eina skersai langų | 03, 04 | Šlaitai nuo cokolio iki kraigo per visą 1 a. plotį; pastogės jungiklis ir 1 aukštui (dabar jo nėra) | **P** (stogo modelis) |
| K15 | **Pastogės kambariai gauna svetimą apdailą.** Pastogės sienai pritaikoma tik jos vidurio kambario apdaila: `b-build.js:438` (`atticWall`) nenaudoja `finishSegs`, nors paprasta siena naudoja (`:238`). Rezultatas: **vonios be plytelių 40–88 % sienų, dušo sienos dažytos**, o vaikų kambaryje – vonios plytelės. Krenta 10 iš 10 pastogės šablonų, 41 kambarys iš 136. Pastogę turi 89 šablonai | 12, 13, 14 | Kiekvienas kambarys – tik savo dažai ir plytelės iki pat kampo | **APDAILA** (maža pataisa: tas pats `finishSegs` cikle) |
| K16 | **Lietvamzdžiai eina per langus ir duris**: 84 iš 282 šablonų, 132 vamzdžiai; ir 4 iš 9 atkurtų namų | 09, 15 | Vamzdis – prie kampo arba tarp langų, ≥ 15 cm nuo angos krašto | **IŠORĖ** (`gutters()` taškų parinkimas) |
| K17 | **Mansardos stogas uždengia 1 a. langus**: karnizo juosta eina per viršutinę langų dalį (40 % lango), virš jos balta siena, tada dar vienas stogas | 05, 06 | Mansardos šlaitas prasideda nuo 1 a. lubų, karnizas virš langų; nuolydis iki 75–80° (dabar riba 60°) | P + IŠORĖ |

## SVARBI

| Nr. | Kas blogai | Kadras | Kaip turi būti | Kas taiso |
|---|---|---|---|---|
| S16 | Kampinis langas pridėtas **ant garažo vartų** kitame namo gale. Specifikacijoje jis svetainės ŠV kampe. Kopijuotojas įrašė „ok“, matuoklis davė 100 % | 08 | Programa kampą leidžia pasirinkti spustelėjus ir neleidžia dėti ant kitos angos | IŠORĖ (programa), KOKYBĖ (matas) |
| S17 | Pusapvalio erkerio stogelis – skeveldros: parapeto gabalai išsibarstę | 11 | Ištisinis lenktas parapetas ar skarda, arba žemas kūginis stogelis | IŠORĖ |
| S18 | Lubų aukštis 360–420 cm viename kambaryje – „neįmanoma“ kopijuotojui (12, 17). Tai 100 klaidų už paspaudimą | – | Kambario skydelyje leisti aukštesnes lubas vienaaukščiame name | P (e37210c jau leidžia per aukšto aukštį – reikia tiesiai kambariui) |
| S19 | Išorinės sienos storio pakeisti negalima (senas mūrinis 50 cm) | – | Redaguojamas „Storis“ su paaiškinimu, kas keičiasi | P |
| S20 | Pastogės skydelis liepia frontono langą „keisti stoglangiu“, nors langas frontone telpa (240×150, palangė 60, šlaitas 45°) | – | Įspėti tik kai langas tikrai kerta šlaitą; frontono sienoje siūlyti „apkirpti pagal šlaitą“ | P (`attic.js:311`) |
| S21 | Barnhouse svetainėje iki kraigo matoma **pliko mūro juosta** ties perdanga (h ~2,8 m) per visą kambarį. Ta pati šeima kaip K1 | 16 | Siena per 2 aukštus nutinkuota ir nudažyta vientisai | APDAILA |
| S22 | Stiklinti frontonai yra (Išorė → Stogas), bet tai tik tamsi plokštė ant sienos: iš vidaus – siena, ne stiklas; kopijuotojas jų net nerado | – | Tikras stiklas abiem pusėmis; pasiūlyti piešiant langą frontone | IŠORĖ |

## KOSMETINĖ
- Parapeto skarda su „akmenukų“ raštu – turi būti lygi skarda (IŠORĖ).
- Kiekviename frontone pats atsiranda mažas palėpės langelis, kurio savininkas nedėjo; kopijuojant Aruodo namą tai klaida (IŠORĖ: tuščiam lapui numatyti „be langelio“).
- Medinės pastogės lubos išplaukusios, su geltonais ruožais – blogesnės už grindis (GRAFIKA-V).

## Kas gerai
Planas, kambarių matmenys, plokšti stogai (06, 12), Z planas (17), kūginis bokštelis (13), dvišlaičiai priestatai (20) atrodo tikri. 1 aukšto kambarių apdaila atskiriama teisingai.

## Testai → KOKYBĖ (parašyti, veikia)
1. `node tests/kritika-langai-matomi.js <šablonai | projektas.json,… | skaičius>` – ar kiekviena anga matoma iš lauko ir vidaus, ar nekyšo virš stogo. **Leisti ant atkurtų Aruodo namų, ne tik šablonų.**
2. `node tests/kritika-apdaila-kambario.js [skaičius]` – ar kiekviena siena turi savo kambario apdailą.
3. `node tests/kritika-lietvamzdziai.js [katalogas]` – visi šablonai per ~20 s.
4. Aruodo matuoklyje: anga gera **tik tada, kai ji ir plane, ir matoma 3D** (1 testo funkcija); `corner-window` lyginti kampą (dabar „want undefined“ → ok); stogą lyginti pagal aukščių žemėlapį (spindulys žemyn kas 50 cm), ne pagal `p.roof` laukus.
5. `tools/aruodas-kopija.js` – įrašyti `docs/aruodas/projektai/<id>.json`, kad visi matytų tą patį namą.

## Patarimai koordinatoriui
1. **Pirma K15** – maža pataisa, o sutvarko 89 šablonų vonias (savininko pastaba apie plyteles).
2. **Tada K12 + K13** – frontonų langai. Tai dažniausias Lietuvos namas (mansarda su langais galuose), savininkas tai ras per pirmą namą.
3. Tada K16, K14, K17.
4. Iš kritikos 1 tebegalioja K1–K11: nuo tada į `naktis-cedreo` atėjo tik Aruodo 13 plano pataisa.
5. **Nedaryti:** nebekelti Aruodo procento pritraukimo ar paspaudimų smulkmenomis, kol 24 % angų nematoma – skaičius augs, o namas ne. Nedėti naujų katalogo gaminių.

## Ko netikrinau
Tikro Aruodo skelbimo (naudojau `docs/aruodas/namai` aprašus), likusių 11 kopijų vaizdo, vakaro apšvietimo, telefono. K16 skaičius – geometrinis; kadrais patvirtinti 4 namai.
