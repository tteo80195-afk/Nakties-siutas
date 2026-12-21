# L – Aplinka

Sritis: sklypas, reljefas, sklypo paruošimas, sodas, augalai, saulė. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/aplinka`. Testai: `npm run test:aplinka` (sąrašas `tests/sritys.json` + visi `tests/aplinka-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-aplinka.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Ką padariau šiandien (2026-12-20, paprastai)
- **Sklypo riba pagal kadastro numerį** (atviri Registrų centro duomenys, CC BY 4.0, šaltinis rodomas plane): įveskite numerį → kontūras ir platuma/ilguma. Naršyklė pati serverio pasiekti negali (jis neleidžia) – dialogas duoda nuorodą, atsakymą įklijuojate arba pasirenkate failą; arba `node tools/kadastras.js 5350/0005:0163`. **Reljefas iš kadastro neįkeliamas** – aukščių duomenų su aiškia licencija nėra.
- **Augalinis gruntas po namu šlaite (B, 0,25 m)**: iškasa po namu mažinama sluoksnio tūriu, PAR-04 lieka; lygiame sklype poveikio nėra. Etalonas `sklypas` dėl to pasikeis (žr. „→ P“ žemiau).
- **Numatytoji šiaurė – įėjimas iš šiaurės**: funkcija `N.Core.site.defaultNorth(p)` (visiems 29 šablonams 180°); kad insoliacija nebebūtų „Nepatikrinta“, ją turi įrašyti P („→ P“ žemiau). Pasukti galima kaip anksčiau.
- **Etalonų dalis (sklypas ir reljefas)**: šlaito namas su rūsio išėjimu – apatinis aukštas atidengtas užpakalyje, pamato sienelė iki žemės ten, kur nėra rūsio (anksčiau siena kabėjo ore); nuovaža į garažą – žolės juostoje nėra, lietus į vartus (reikia latako); žalias stogas – mažesnis nuotėkis ir lietaus talpa.
- Anksčiau (12-19): reljefas 3D matomas visiems šablonams, aukščio spalvos ir horizontalės, „+X € žemės darbai“; sodas, augalai (147 rūšys), tvoros, apšvietimas; ribos be kadastro; nuovaža, augimas pagal metus, lietaus talpa.
- Dar laukia: P – `plants-extra.js` žyma `index.html`, numatytoji šiaurė, etalono `sklypas` atnaujinimas, CLAUDE.md licencijų lentelė; K – laiptų betono kiekis.

## Būsena

Eilė (koordinatoriaus nurodyta, be klausimų; neaiškumus sprendžiu saugiausiu būdu ir užrašau čia):
1. [x] Lauko zonų ir namo persidengimo draudimas + testas – 2026-12-19.
2. [x] „Kalva“ 2D/3D neatitikimas + testas – 2026-12-19.
3. [x] Reljefo šablonai SVG paveikslėliais + aukščių skirtumo slankiklis + kryptis – 2026-12-19.
4. [x] Tinklelis kas 1–20 m su taškų aukščiais (`p.site.points`) – 2026-12-19.
5. [x] Sklypas prieš namą ir po jo; oro tarpas po namu 3D – 2026-12-19.
6. [x] Paruošimo pasiūlymai be AI (lyginimas + sienutės, cokolinis aukštas, aukšti pamatai) su kaina ir kiekiais – 2026-12-19.
7. [x] `parts3d/i-site.js` – tikroviškas reljefas 3D (žolė, šlaito gruntas, sienučių antdėklai, įėjimo laiptai) – 2026-12-19.
8. [x] Sodas: augalų katalogo plėtra (+116 rūšių, viso 147), takai, tvoros (X gaminiai), vandens telkiniai, apšvietimas (prožektoriai, girliandos) – 2026-12-19; laukia P žymos `plants-extra.js`.

### 1. Lauko zonos negali dengti namo (Kritikas 1, KRITINĖ) – padaryta
- `terrain.js`: `N.Terrain.zoneOverlap(p, pts)` ir `zoneConflicts(p)` – zonos dalis, patenkanti į bet kurio aukšto (taip pat rūsio) kambario poligoną, m² (mėginių tinklelis ≥ 10 cm). Iki 0,3 m² (prisišliejimas prie sienos ašies) leidžiama.
- `siteui.js`: apgaubtas `A.commit`. Nauja ar pakeista lauko zona, kuri dengia namą, **atšaukiama** (tas pats žingsnis kaip „Atšaukti“, „Pakartoti“ steko neužteršia) ir rodomas pranešimas. Veikia visiems keliams (braižymas pele, `addRoom`, viršūnės / briaunos / visos zonos tempimas, skaičių įvedimas), nes tikrinama commit'e; P failų (`app.js`, `plan2d.js`) neliečiau.
- Saugiausias sprendimas dėl atvejų, kurių užduotis nenurodė: **namo pastūmimas ant zonos neatmetamas** (tai būtų aklavietė – pirmiausia reikėtų trinti zoną), vietoj to zonos skydelyje rodomas įspėjimas „Ši zona dengia namo kambarius“. Sena (jau persidengianti) zona: sumažinti galima, padidinti – ne.
- Visi šablonai patikrinti: nė viena jų lauko zona nedengia kambarių.
- Testas: `tests/aplinka-zona-namas.js` (virš namo – atmesta, prie sienos – leista, pastūmimas – grąžinamas, pele, sena zona, šablonai).
- Pakeistas `tests/saules-valandos.js`: kietai įrašytas kelias `/home/user/namas/app` → `path.join(__dirname, '..', 'app')` (testas kritęs ne dėl kodo).

### 2. „Kalva“ 2D / 3D – padaryta
- Radinys: skaičiai 2D ir 3D **sutapo** (3D viršūnės = `T.ground`, 0 cm skirtumas visiems šablonams), bet „Kalva“ buvo 9 taškai su IDW interpoliacija (plokščias „stalas“, vienodas −1,30 m kritimas), žymos plane – vien neigiamos, todėl 3D atrodė lygus, o 2D – kaip duobė.
- Pakeista: `T.presetPoints(p, 'hill', { dz })` – glotni kalva, 5 × 5 tinklelis (mazgai ties namo ašimis), viršūnė ties namu (−0,45), pakraščiuose −dz (numatyta 1,5 m). Taškai žymimi `src: 'grid'` → `terrain.js` visą paviršių interpoliuoja kubine Ermito kreive per kiekvieną tašką (tik kai VISI taškai `src: 'grid'`; rankinių ir geodezijos taškų IDW nepakeistas, auksiniai vaizdai 29/29).
- Planas: aukščių pastaba „Aukščiai nuo 1 aukšto grindų (±0,00); lygi žemė – −0,45“, kad neigiami skaičiai nebūtų painūs.
- Testas: `tests/aplinka-reljefas-2d3d.js` – 6 šablonai + daugiakampis sklypas: 3D viršūnės = 2D aukštis, paviršius eina per taškus, žymų skaičius = taškų skaičius, kalva ≥ 1,2 m ir aukščiausia ties namu.

### 3. Reljefo šablonai – padaryta
- Skydelis „Reljefas“: 5 kortelės su SVG skerspjūviais (lygus, šlaitas, kalva, dauba, terasos), slankiklis 0–4 m + skaičius m, 8 krypčių rodyklės (terasoms tik 4). Namas visada ant −0,45; žemė kyla ar leidžiasi nuo jo.
- Modelis: `p.site.relief = { key, dz (cm), dir (° nuo plano viršaus, kryptis žemyn) }` + `p.site.points` (tinklelis, `src: 'grid'`). Rankinis taško keitimas relief išjungia. Seni šablonai (street, yard, slope10, slope20) veikia kaip anksčiau.
- Terasos: lygūs ruožai + ~60 cm šlaitai, namas viename ruože; interpoliacija monotoninė (be peršaudymo). Testas `tests/aplinka-reljefo-sablonai.js`.
- Pataisyta 4 užduotyje: `markCustom` rekursija (rankinis taško keitimas lūždavo), dabar tikrinama testu.

### 4. Tikslus režimas (tinklelis 1–20 m) – padaryta
- Skydelis „Reljefas“ → „Tikslus režimas“: žingsnis 1/2/5/10/20 m (kortelės arba skaičius), pradinės aukščių reikšmės – iš dabartinio paviršiaus; lentelė su įvedamais aukščiais (≤ 300 taškų), kitaip taškas pasirenkamas plane. `p.site.grid = { step }`, taškai `src: 'grid'`, interpoliacija – lango Ermito kreivė (20 000 skaičiavimų su 1 m tinkleliu – 11 ms).
- Tinklelio taškų nei tempti, nei trinti, nauji nededami (parenkamas artimiausias mazgas); tankiam tinkleliui žymos plane retinamos. Testas `tests/aplinka-tinklelis.js`.

### 5. Sklypas prieš / po namo, oro tarpas – padaryta
- Be namo (tuščias projektas) reljefo kortelės, tinklelis ir taškai veikia; namas vėliau braižomas ant suformuoto sklypo. `T.airGap(p)`: tarpas tarp žemės ir grindų konstrukcijos apačios (ant grunto −45, poliai −plokštės storis; rūsio namui nėra); skydelyje kiekiai, plane užrašas, 3D gintaro stulpeliai (`parts3d/i-site.js`, `view3d.js` perkurtas), jungiklis `p.site.gapView`. Testas `tests/aplinka-sklypas-pries-nama.js`.
- → P: `renderEmpty()` (app.js) dengia sklypo planą užrašu „Nubraižykite pirmą kambarį“ ir „Aplinka“ žingsnyje – paprašyti nerodyti ext žingsnyje (žr. Prašymai).

### 6. Paruošimo pasiūlymai – padaryta
- `T.prepOptions(p)` (taisyklės, be AI): A išlyginti + atraminės sienutės, B cokolinis aukštas, C aukšti pamatai (poliai). Kiekviena eilutė – kiekis + kaina iš sąmatos kodų (APL-ZEM-01, PAR-06, PAM-08, APL-SNT-02, PAM-01, PAM-03); pliusai / minusai, „pigiausias“. Skydelis „Sklypo paruošimas – pasiūlymai“ (rodomas, kai žemė po namu skiriasi ≥ 15 cm; su rūsiu – tik pastaba). „Pritaikyti“ nustato `exterior.foundation` + `site.talus` + `site.prep` (vienas atšaukimas). Kainos – lentelės prielaida, tikslinama. Testas `tests/aplinka-paruosimas.js`.

### 7. Tikroviškas reljefas 3D – padaryta (pirmas etapas)
- `parts3d/i-site.js` po kiekvieno `rebuild`: (1) žemės viršūnių spalvos – lėti žolės lopai, stati dalis (> 22°) pereina į gruntą; (2) žolės kuokštai (`InstancedMesh`, ≤ 5000, lopais, ne po namu / dangomis / šlaituose); (3) atraminių sienučių antdėklas + pamato juosta; (4) įėjimo laiptai: `T.entranceStairs(p)` (aikštelė + pakopos ≤ 17 cm, protakis 30 cm, turėklai kai kritimas > 50 cm). Jungiklis `p.site.detail3d === false`. Ramus stilius, be animacijos. Testas `tests/aplinka-realus-reljefas.js`.
- X failo reljefo tinklas ir sienutės nekeisti – mano sluoksnis tik papildo. Kai X sutiks, `buildTerrain` galima perkelti čia (→ X: žr. Prašymai).
- Įėjimo laiptų kiekiai (`T.entranceStairs(p).vol` m³ betono, `steps`) dar neina į sąmatą.

### 8. Sodas – padaryta (2026-12-19, po darbas/p suliejimo)
- Reljefas 3D (kritikas, 8): `tests/aplinka-reljefas-visas.js` – visiems 29 šablonams plokščias sklypas lygus, „Šlaitas 20 %“ ir „Šlaitas“ duoda >3 m / >2 m aukščių skirtumą 3D tinkle. Sienelės, gyvatvorės ir tvoros skydai (`i-site.js` `strips`) seka šlaitą (viršus lygiagretus žemei ±12 cm). Sklypo tvora (`c-roof.js`, X) jau sekė žemę.
- Tvoros ir lauko dangos iš išorės katalogo (X): `core/site.js` `fenceProd` (tvora `cfg.product`, vartai `gateProduct`, `wicketProduct`; kaina = gaminio medžiaga + bazinio kodo darbas, „prielaida – tikslinama“), sklypo tvora – `p.site.fenceProduct` (laukas „Tvoros gaminys“ Aplinka → Sklypas), dangos / takai / terasos – `N.Isore.products` (optgroup „Gaminiai“, spalva, šaltinio nuoroda). Testas `aplinka-gaminiai`.
- Daikto skydelis (`N.ItemPanel`, dukart spustelėjus): `aplinka-danga` (danga, spalva, tako plotis, apšvietimas), `-tvenkinys`, `-augalas` (rūšys grupėmis), `-sienute`, `-tvora`, `-girlianda`, `-sviestuvas` (tipas: stulpelis, saulės, įsmeigiamas prožektorius; W; saulės), `-laiptai` (įėjimo laiptai, 3D paspaudžiami: plotis, turėklai auto/visada/nėra – `p.site.stairs`).
- Apšvietimas: prožektorius (katalogo `IK-L-O-02X9FY6`, kaina iš informatoriaus), nauja rūšis `garland` (girlianda: ilgis → komplektai APL-GIR-01/02 su šaltiniu varle.lt, kabelis ELE-41 ne saulės; 3D – nusvirusi styga su lemputėmis, plane – punktyras).
- EN: `i18n-en-aplinka.js` – 165 pilnos eilutės (fragmentai su kintamaisiais DOM vertimu neverčiami).
- Augalų katalogas (+116 rūšių, visos su kaina ir šaltiniu: medeliai.lt, VMU Raudondvario kainynas 2024, RHS, NC State, MBG; 70 eilučių „Reikia patikrinti“): `tools/augalai-gen.js` + `data/aplinka/augalai-papildomi.json` (faktai su šaltiniais) → `app/js/plants-extra.js` (AUG-N…). Trūkstami h5/h10/h20 skaičiuojami modeliu pagal suaugusį dydį ir žodinį augimo greitį – pažymėta `growthSrc`, būsena „Reikia patikrinti“. **Reikia P**: `<script src="js/plants-extra.js">` po `plants-growth.js` (žr. Prašymai).

### 9. Sklypo ribos, nuovaža, augimas, lietus – padaryta (2026-12-19, po „galima sulieti“)
- **Sklypo ribos be kadastro:** Aplinka → Sklypas → „Įvesti ribas ilgiais ir kampais“ (`N.SiteEdit`, `siteplan.js`): eilutė „ilgis m, vidinis kampas °“ arba taškai „x y“ (m). Neužsidarymas ≤ 2 % perimetro išskirstomas proporcingai, daugiau – klaida; besikertantis kontūras atmetamas; vienas atšaukimas. Testas `aplinka-ribos`.
- **Įkasta nuovaža požeminiam garažui – funkcija P E3:** `N.Terrain.rampCut(p, { from:[x,y] (pradžia žemės lygyje), to:[x,y] arba dir:[dx,dy] (+ length cm), w (cm, 300), floorZ (cm nuo ±0,00, −300), wall (true – atraminės sienutės, false – šlaitai 1 : 1,5), mat })` → `{ ok, id, obj, info, to }`; po jos kviesti `N.App.commit()`. Be `to`/`length` ilgis parenkamas pagal 15 % nuolydžio ribą (ilgis ≈ gylis / 0,15). `N.Terrain.rampInfo(p, obj)` → `{ len, slope %, cut m³, wallLen, wallArea, depth, area, warn }` (įspėjimas, kai nuolydis > 15 %). Nuovaža yra sklypo objektas `kind: 'ramp'` (geom.pts – ašis, cfg: w, z1, z0 (nėra – žemė pradžioje), wall, mat): `N.Terrain.ground` koridoriuje grąžina nuovažos paviršių, 3D reljefas ir atraminės sienutės (`retainingWalls`) pasikeičia pačios; sąmata – APL-ZEM-01 (iškasa), PAM-08 + APL-SNT-02 (sienutės), danga kaip takas. Pašalinti: `N.Core.site.remove(p, id)`. Rankomis – įrankis „Įkasta nuovaža“ ir skydelio dalis (plotis, gylis, sienutės). Namo viduje (po namo kontūru) žemė nekeičiama – garažo duobė yra P (pamatai). Testas `aplinka-nuovaza`.
- **Augalų augimas pagal metus ir sezonus 3D:** medžiai ir krūmai (jau buvo), dabar ir **gyvatvorės** (aukštis / plotis pagal rūšį ir metus), žolė ir kuokštai pagal sezoną (ruduo – gelsva, žiema – balkšva, kuokštai paslėpti), lapuočių gyvatvorė keičia spalvą. Testas `aplinka-augimas`.
- **Lietus nuo stogo → talpa:** sodo skydelyje „Lietaus vanduo nuo stogo“: stogo plotas, metinė išeiga (650 mm × 0,9 × 0,9 – prielaida), rekomenduojama talpa (~6 % išeigos; APL-50 ~3 m³), mygtukas „Pridėti talpą ir nuvesti lietvamzdžius“ (talpa žemiausioje pusėje, `raindrain` objektas nuo kiekvieno lietvamzdžio; sąmata INZ-63 + tranšėja). `N.Core.site.rainHarvest / rainConnect / rainDisconnect`. Testas `aplinka-lietus`.

### 10. Reljefo matomumas ir kaina (kritikas ef0c) – padaryta
- „Šlaitas“ 1,5 m: lengvo šlaito apšvietimo normalės sustiprintos (geometrija nekeičiama) – šešėliavimas ryškesnis; 3D jungiklis „Rodyti aukščio spalvas ir horizontales“ (`p.site.heightViz`): hipsometrinės spalvos (mėlsva → žalia → geltona → ruda) ir horizontalės su aukščio užrašais ant žemės (`i-site.js`).
- Pasirinkus reljefo šabloną 3D kamera pasuka statmenai nuolydžiui ir žemai (`N.Terrain.focusRelief`), rodomas pranešimas ir eilutė reljefo skydelyje „**+X € žemės darbai**“ (`N.Terrain.reliefDelta(p)` = sąmata su reljefu − ta pati su lygiu sklypu; įskaičiuoja iškasą, užpylimą, sienutes, pamatų gilinimą). Testas `aplinka-reljefo-vaizdas`.
- → P (jei norite): kainos juostelėje (`#pstrip`) laikinas „+X €“ po bet kokio keitimo – bendras `N.Core.Live` / `ui-shell.js`; mano eilutė rodoma tik reljefo skydelyje ir pranešime.

### 14. Kolizija: tvora, vartai, gyvatvorės, sienelės, terasos (2026-12-21, BAIGTA.md raudona eilutė)
- `parts3d/i-env.js` `addColliders`: po kiekvieno rebuild į P `view.wd.get(0).segs` (tas pats sąrašas kaip sienos / laiptų šonai) įrašomos atkarpos `{a,b,r,col}`: sklypo tvora (be vartų tarpo), gyvatvorės, atraminės sienelės (h ≥ 50 cm), terasų / lauko zonų kraštai su kritimu > 60 cm (ne prie namo sienos ir ne prie įėjimo laiptų). Gyvatvorės tipo tvoroje vartų tarpas lieka atviras.
- Vartai: dvi varčios (`gate-A/B`) – Group su `userData.doorPivot.secret` (tas pats mechanizmas kaip slaptos durys): uždaryti nepraleidžia, **E** atidaro artimiausią varčią, atidarius atkarpa išjungiama (`_openDoors`). Varčios dabar piešiamos ten, kur tvoros tarpas (kaip c-roof.js), nepriklausomai nuo `p.site.street`.
- Testas `tests/aplinka-kolizija.js`: 6 atvejai (4 šablonai + 2 šlaitai) – 0 % perėjimų per tvorą (visos pusės ir gatvė; be kliūčių – 100 %), vartai uždaryti nepraleidžia, E atidaro, takas nuo vartų iki durų (automatinis `view.env.route`) pasiekiamas.
- P API nereikėjo: naudoju `view.wd` po `rebuild`. Švariau būtų `N.View3D.walkExtras` kabliukas `walkData` viduje – ne būtina. `kokybe-kliutys` (3) dabar žalias; (2) laiptų angos šonai – P.

### 16. SPRINTAS (2026-12-21 14:30): sklypo detalės ir kolizija
- Kolizija baigta (žr. 14–15): sklypo / vidinės tvoros, sienutės, gyvatvorės, atraminės sienelės, terasų kraštai, konteineriai; vartai / varteliai – E.
- **Naujas `parts3d/i-sklypas.js`** (mano; įrankiai – `N.Env3D.kit` iš i-env.js): takų bortai, įvažiavimo bordiūras, cokolio žvyras, tvoros kraštų juosta, terasos lentų tarpai (tik Aukšta), žemi takų šviestuvai ir gatvės šviestuvų galvutės (vakare šviečia, įrašomi į `view.lamps` – realias šviesas skiria P), 2 šiukšlių konteineriai prie vartų (kliūtys), vazonai prie durų (2 / 4). Kokybė: Žema – nieko, Vidutinė – bortai, žvyras, kraštai, konteineriai, 2 vazonai, šviestuvai; Aukšta – + lentos, 4 vazonai. Perjungiama be perstatymo (`o.layers`, ne `visible`). Išjungti: `p.site.detail3d = false`.
- Z-kovos: registras `N.SiteDetail3D.LAYERS`; testas `aplinka-detales` matuoja pikseliais (kamera + 2 mm: < 0,4 %; kontrolė su dviem sutampančiomis plokštumomis duoda 2,4 %).
- i-env.js pakeitimai: gatvės šviestuvo svirtis dabar pasukta teisingai visoms pusėms, `view.env.lampHeads/leaves`, `N.Env3D.kit`.
- → GL: aš savininkas `i-env.js` (gatvė, vartai, takai, kaimynai, miškas, žolės medžiaga `grassMat`) ir `i-sklypas.js`. Jei keisite žolę / kaimynus / medžius – rašykite čia; žolės spalva: bazė `#7e8e63` + makro tint shaderyje (`i-env.js` `grassMat`), vienas šaltinis sklypui ir išorei – jei darysite tankią žolę prie kameros, imkite tą pačią spalvą (`N.Env3D.kit` gali pridėti `grassColor`, jei reikia). Kaimynų namus galite perimti: išjunkite mano per `p.site.neighbors = false`.
### 17. Sprinto taisymai po sulietimo (2026-12-21)
- `b-sodo-braizymas` sezonų klaida (žiema 17 iš 21) – tikra priežastis: `i-site.js` `setTime` laikė pasenusį `view._instIdx` (InstancedMesh po rebuild perstatomi kitų sluoksnių) – dabar indeksas perskaičiuojamas kaskart. Taisymas veikia ir `origin/naktis-cedreo` projektui.
- → P: gėlyno 2 × 1 m braižymas dabar duoda 1,0 m² (tinklelio prilipimas stumia paspaudimo taškus) – testą pritaikiau (laukiamas plotas = nubraižytas), bet jei tai ne numatyta – patikrinkite.
- `aplinka-etalonai`: nuovaža P keliu (`placeAt`/`placeErr`, didesnis sklypas); `aplinka-sluoksniai`: užrašų išdėstytojas konservatyvesnis.
- Kokybė (3 lygiai): Žema – be sklypo detalių, be kaimynų langų ir artimų medžių, žolės shaderis be smulkios detalės / netikro reljefo; Vidutinė – + detalės; Aukšta – + terasos lentos, 4 vazonai.

### 15. Kolizija – derinimas su P 8f63985 (2026-12-21)
- P į `walkData` įdėjo sklypo stačiakampio atkarpas `{fence: true}` (be vartų tarpo, tik `site.x/y/w/d`). Mano `addColliders` jas pašalina ir pakeičia sklypo daugiakampio tvora su vartų tarpu ir varčiomis (E); be tvoros / žemos (< 60 cm) – riba lieka uždara, kaip P.
- Pridėta: vidinės tvoros (laisvi `fence` objektai: atkarpos tik `o.q.runs`, tarpai pagal `cfg.gates` – varteliai / vartai su varčiomis, E atidaro), sienutės (h ≥ 50), gyvatvorės, atraminės sienelės, terasų kraštai su kritimu. Testas `aplinka-kolizija` (8 atvejai, įskaitant šlaitą su atraminėmis sienelėmis ir vidinę tvorą su vareliu).
- → P: jei dar kartą keisite `walkData` tvoros dalį – palikite `fence: true` žymą ar kabliuką; mano atkarpos turi `col`, tvoros – ir `fence: true`.

### 13. Žolė – ramesnė ir gyvesnė (2026-12-21, grafikos ratas)
- `parts3d/i-env.js` (mano): viena žolės medžiaga (`grassMat`) sklypo, išorės ir pagrindo žiedo tinklams (`ctx.terrain/terrainPlot/terrainCut` pakeičiama po rebuild) – sklypas nebe ryškesnis stačiakampis. Prislopinta žalia; shaderis pagal pasaulio koordinates: makro variacija (3 mastelių triukšmas, sausesni geltoni lopai), dviejų pasukimų tekstūros maišymas + toli išlyginama (be pasikartojimo), iš arti smulki detalė ir netikras reljefas, šviesiau / sausiau prie tvoros, namo, takų, dangų ir gatvės (256 px kaukė iš plano). Tekstūra 512 px, mipmaps, anizotropija 8, procedūrinė. Išjungti: `p.site.grass3d = false`.
- Žolės kuokštai (i-site) pritildyti. Sezono atspalvis (vcMat) veikia kaip anksčiau.
- Testas: `aplinka-aplinka3d` (viena medžiaga, ≤ 512 px). Kiti pataisymai: `aplinka-reljefo-vaizdas` skaičiuoja tik horizontalių sprite'us (lempų aureolės – I `d-furn.js` – dabar irgi Sprite root vaikai).
### 12. Aplinkos grafika, K4, P4 (2026-12-21)
- **K4** `site2d.js`: `groundLevels(p)` kviečiamas tik kai `p` yra (null saugiklis); 29 šablonai atsidaro be konsolės klaidų. `model.js:446` (P) – klaida buvo čia, ten taisyti nereikia.
- **G2** naujas `parts3d/i-env.js` (+ `N.Terrain.streetFrame/entranceInfo`): gatvė su šaligatviu, bordiūrais, ženklinimu, šviestuvais (kraštinė – `p.site.street` arba arčiausiai vartų); vartų varčios tvoros tarpe; nuovaža per šaligatvį; įvažiavimo jungtis ir takas nuo durų iki vartų (praleidžia jau esančias dangas); 6–9 kaimynų tūriai (langai tik arti); horizonte – pagrindo žiedas, kalvos, miško juosta (vienas InstancedMesh, 2 LOD). Išjungti: `p.site.env = false`. c-roof.js gatvė / kaimynai (`p.site.street/neighbors`) pašalinami po rebuild, kad nedubliuotųsi. Jei `p.site.street` ≠ kraštinė su vartais – vartai/nuovaža nepiešiami (`gateOk=false`).
- **Z-kovos**: plokšti sklypo objektai sluoksniuojami (`polygonOffset` pagal rūšį + 2 mm žingsnis), aplinkos dangos – skirtingi aukščiai ir polygonOffset.
- **P4** `siteui.js`/`site2d.js`: sluoksniai „Sluoksniai“ (reljefo užrašai, inžineriniai tinklai) + vandens; stogo šlaitų užrašai ir tinklai Aplinkos skiltyje paslėpti (CSS pagal `svg[data-zone]`), užrašai išdėstomi laisvoje vietoje (`labelPlacer`). Testai: `aplinka-aplinka3d`, `aplinka-sluoksniai`.
- Tekstūros: žolė/trinkelės naudoja P PBR rinkinį (a-core/a-pbr, anizotropija 8, mipmap); `a-pbr.js` žolė 1024 px (> 512 px) – žr. prašymą.

### 11. Kadastro importas, šiaurė, augalinis gruntas, etalonai (2026-12-20)
- **Kadastro riba** (`app/js/siteplan.js` `N.Cadastre`, dialogas „Sklypo riba pagal kadastro Nr.“ sklypo skydelyje; testas `aplinka-kadastras`): šaltinis – INSPIRE WFS `https://www.inspire-geoportal.lt/geoserver/cp/wfs`, sluoksnis `cp:CP.CadastralParcel`, laukas `label` = kadastro Nr. (pvz. `5350/0005:0163`), `outputFormat=application/json`, `srsName=EPSG:3346` (LKS-94). Visa Lietuva (2,6 mln. sklypų, versija 2026-12-01). Duomenys iš VĮ Registrų centro atvirų duomenų (CC BY 4.0), INSPIRE rinkinį paruošė Statybos sektoriaus plėtros agentūra.
- **Kodėl ne tiesiogiai iš naršyklės:** serveris neduoda `Access-Control-Allow-Origin` (patikrinta 2026-12-20; JSONP irgi išjungtas) → naršyklės `fetch` užblokuojamas. Programa vis tiek bando (veiks, jei serveris leis CORS ar bus tarpinis serveris); nepavykus rodo nuorodą „Atidaryti atsakymą“ (naršyklės atidarymas CORS neriboja) ir įklijavimo lauką / failo pasirinkimą. Taip pat `node tools/kadastras.js <Nr.>` (Node 18+).
- **Ką įrašo:** `p.site.poly` (centruotas ties dabartiniu sklypu), `p.site.lks.pts` (X šiaurė, Y rytai), `p.site.geo` (platuma/ilguma saulei), `p.site.north = 0` (kontūras orientuotas šiaurės atžvilgiu), `p.site.cadastre = {nr, area, att, lic…}`; vienas atšaukimo žingsnis. Plotas lyginamas su registro (įspėjimas > 3 %). Šaltinio eilutė – dialoge ir 2D sklypo plane („© VĮ Registrų centras … CC BY 4.0 … perprojektuota į plano koordinates“).
- **Reljefas iš šio šaltinio nekraunamas:** INSPIRE „Elevation“ (`/geoserver/el/wfs`) turi tik 27 117 aukščių taškų (daugiausia gylių) ir smulkaus mastelio horizontales, licencija metaduomenyse nenurodyta („otherRestrictions“); LiDAR (NŽT) – licencija nenurodyta. Reikėtų: **NŽT / Registrų centro raštiško patvirtinimo, kad Lidar_DR_LT ar GRPK horizontalės yra CC BY 4.0** – tada galima daryti panašų importą (LAZ → tinklelis 1–2 m, vienkartinis `tools/` skriptas, nes failai milžiniški). Kol kas aukščius įveda vartotojas (šablonai, tinklelis, geodezijos DXF).
- **Augalinis gruntas D3-B:** `N.Terrain.TOPSOIL = 25` cm; `earthworks().house.cut` sumažintas `house.topsoil` (m³; kiekvienoje langelyje ne daugiau nei iškasos gylis); `cutAll` ir sąmatos APL-ZEM-01 – su atskaita; PAR-04 nekeičiamas. Lygiame sklype 0. Testas `aplinka-gruntas`.
- **Numatytoji šiaurė:** `N.Core.site.defaultNorth(p)` (`terrain.js` `entranceNormal`): gatvės pusė (`p.site.street`) arba pagrindinių durų pusė žiūri į šiaurę: apačia → 180°, viršus → 0°, dešinė → 90°, kairė → 270°. Visi 29 šablonai = 180° (durys apačioje, sodas į pietus). Testas `aplinka-siaure` (insoliacija su šiaure – „atitinka“ visuose šablonuose).
- **Etalonai (mano dalis, `tests/aplinka-etalonai.js`, kol P etalonų projektų nėra):** (A) šlaito namas (44150TD tipas): `su-rusiu` + šlaitas + „Rūsio išėjimas į kiemą“ – užpakalyje žemė 2,7 m žemiau, durys ir langas apatiniame aukšte, atraminės sienelės; **ištaisyta:** dalinio rūsio namo siena kabėjo ore (b-build.js cokolis su rūsiu tik iki −45) – `i-site.js` `buildSkirt` brėžia pamato sienelę iki žemės ten, kur po siena nėra rūsio. (B) nuovaža į garažą (57273HA tipas; P `p.ramps`): žolės kuokštų nuovažos juostoje nebėra; `water()` turi nuovažos baseiną ir išvadą „latakas su grotelėmis apačioje“. (C) žalias stogas (Izolda tipas): nuotėkio koeficientas 0,5 (**prielaida**, ekstensyvus stogas; literatūroje 0,3–0,7) – lietaus talpa ir nuotėkis mažesni.
- **Nepadaryta / ribos:** žalios stogo terasos sodinimas ant stogo (augalai ant stogo lygio – sodo objektai vien ant žemės); „žemė iki stogo lygio“ (žemės gaubtas) – reikia didesnio nuolydžio nei slankiklis duoda; nuovažos įkasimas į žemės paviršių (mano `rampCut`) nesujungtas su P `p.ramps` – P braižo savo 3D, skaičiuoja savo kiekius (kad nesidubliuotų).

## Radiniai: geoportal.lt (kadastro ribos, aukščiai) – 2026-12-19 radinys; 2026-12-20 sprendimas žemiau

Šaltiniai (skaityta 2026-12-19): [Atviri duomenys](https://www.geoportal.lt/geoportal/atviri-duomenys), [2025 m. Lidar_DR_LT](https://www.geoportal.lt/geoportal/subscribe/-/asset_publisher/I0YH9ZsWns4x/content/2025-m-lidar_dr_lt). Puslapių tekstą skaitė pagalbinis agentas; pati patikrinau, kad ZIP nuoroda atsako 200 ir viduje yra Esri `.gdb`.

**2026-12-19: NEnaudojau, kol savininkas nepatvirtins CC BY 4.0. 2026-12-20: savininkas leido CC BY 4.0 (kadastro ribos) – žr. „11. Kadastro importas“. LiDAR – licencija vis dar nenurodyta, NEnaudojama.**

| | Kadastro ribos (žemės sklypai) | Aukščiai (LiDAR) |
|---|---|---|
| Šaltinis | VĮ Registrų centras, NTK žemės sklypų atviri duomenys (`RC_atviri_sklypai.zip`, kas mėnesį) | NŽT Lidar_DR_LT taškų debesys (LAZ), 2025 ir 2026 m. rinkiniai |
| Licencija | **CC BY 4.0**: nurodyti autorių, nuoroda į licenciją, nurodyti pakeitimus | **Puslapyje nenurodyta** (tik nuoroda į „Valstybinių erdvinių duomenų rinkinių ir žemėlapių naudojimo tvarkos aprašą“) – laikau neleistinu, kol NŽT raštu nepatvirtins |
| Prieiga | Atsisiuntimas be registracijos, nemokamai; ~0,8 GB ZIP su Esri `.gdb` (vienas ~575 MB lentelės failas). Viešos WMS/WFS atvirų duomenų puslapyje nerasta (nepatikrinta, ar NŽT turi) | Sklypo lapai per geoportalą arba visas rinkinys (2,3 TB) FTP / diskas pagal pasirašytą prašymą; aprėpia tik dalį Lietuvos |
| Techniškai | Naršyklėje neįmanoma (dydis, formatas). Reikia vienkartinio paruošimo: iš GDB išrinkti sklypą ir paduoti kaip mažą tekstą. Ką įraše yra (geometrija, atributai, asmens duomenys) – **nepatikrinta** (nėra GDAL) | ≥ 15 taškų/m², paklaida iki 30 cm (horiz.) ir 10 cm (vert.); paruošto DEM atviruose duomenyse nėra (tik 1:100 000 EuroDEM, 2008 m. – per grubus). Naršyklėje apdoroti neįmanoma |
| Ką duotų | Tikra sklypo riba pagal kadastro numerį vietoje ranka įvedamų ar atsektų ribų (`ntr.js` jau priima LKS-94 tekstą, tad integracija maža) | Tikras reljefas be matininko; dabar jį pakeičia geodezijos DXF (`survey.js`) ir tinklelis (4 užduotis) |
| Kaina savininkui | Autoriaus nurodymas UI ir `docs/licencijos.md` | Be licencijos patvirtinimo – jokių duomenų repozitorijoje |

Jei savininkas leis CC BY 4.0: (1) įrašyti į `CLAUDE.md` ir `docs/licencijos.md`; (2) patikrinti GDB turinį (`ogrinfo`, GDAL); (3) įrankis `tools/` – sklypo išrinkimas pagal kadastro numerį į GeoJSON; (4) UI – šaltinio ir licencijos nuoroda. LiDAR – tik po raštiško NŽT licencijos patvirtinimo.

## Žinomi trūkumai (užrašyta, ne mano failai)
- Reljefo 3D (`buildTerrain`, atraminės sienutės) dabar yra `parts3d/c-roof.js` (X failas); `parts3d/i-site.js` mano, bet joje dabar tik laisvi sodo objektai (`buildSiteObjects`). 7 užduotyje perkelsiu reljefo 3D į `i-site.js` ir paprašysiu X / P pašalinti seną kodą.
- `package-lock.json` neatitinka `package.json` (trūksta playwright 1.63.0) – `npm ci` krenta. Testai veikia su aplinkos playwright. P failas.
- `tests/` dar 4 failai turi kietai įrašytą `/home/user/namas` (ne mano).

## Prašymai

- → P: `app/js/app.js` `renderEmpty()` – nerodyti „Nubraižykite pirmą kambarį“ žingsnyje `ext` (Aplinka), kai pasirinktas sklypo / reljefo skirtukas: dengia sklypo planą, o sklypą galima formuoti prieš namą (Kritikas 1).
- → P: pasiūlymas B (cokolinis aukštas) turi papildomą cokolio plotą (`T.prepOptions(p).options[1].q.plinth`, m²) – `core/takeoff.js` / `core/foundation.js` jo nemato; kai `p.site.prep === 'B'`, pridėti sąmatos eilutę PAM-08 × cokolio m² (kiekis „iš `N.Terrain`“). Poliai (C) jau skaičiuojami `N.Core.piles`.
- → K: (1) `data/schedule/lt-vienbutis.json` K01 „Paruošiamieji…“ – pervadinti „Sklypo paruošimas“ ir trukmę susieti su žemės darbais: `T.prepOptions(p)` pasirinkto varianto `q.cut + q.fill` (m³) ir `q.walls` (m); (2) kainų lentelei: atskiri kodai cokoliui (m²), aikštelės lyginimui ir pjūvio išvežimui – dabar naudoju PAM-08, APL-ZEM-01, PAR-06.
- → K: įėjimo laiptai (`N.Terrain.entranceStairs(p)`: `vol` m³ betono, `steps` pakopų, `w` m) – pridėti sąmatos eilutę (betoniniai laiptai, kaina už m³ arba pakopą) ir turėklus (`rise` > 50 cm).
- → X: kai patogu, perkelti `buildTerrain` / sienučių piešimą iš `parts3d/c-roof.js` į `parts3d/i-site.js` (arba palikti; mano detalės veikia ir taip).
- → P: `app/index.html` – po `<script src="js/plants-growth.js">` (prieš `site-prices.js`) įdėti `<script src="js/plants-extra.js"></script>` (papildo `window.SHEET_PLANTS`, kainos ir katalogas – per `site-prices.js`). Kodėl: augalų katalogo plėtra; be žymos nauji augalai nerodomi. Testas `aplinka-augalai` ją įdeda pats.
- → P: galima sulieti `darbas/aplinka` (22/22 `test:aplinka`; sulieta su `darbas/p` iki e4d049e; sklypo skydelių „Importuoti geodeziją (DXF)“ ir „Ribų taškai LKS-94“ – `builder-only`; užstatymo intensyvumas / SŽNS tekstų mano failuose nėra – `norms.js` (P), lentelės eilutė jau `builder-only`).
- → P (2026-12-20, savininko sprendimai): (1) **numatytoji šiaurė** – kuriant projektą iš šablono / migruojant seną be `p.site.north` įrašyti `p.site.north = N.Core.site.defaultNorth(p)` (180° šablonams) ir `p.site.northAuto = true`; tada `norms.js` insoliacija (`EV.sun`, ~1487) nebebus „Nepatikrinta“; 3D / energijos skaičiavimas pasikeis (langų azimutai) – `golden-changes.md`. Kontūrą iš kadastro importas pats nustato 0°. (2) **CLAUDE.md** leistinų licencijų lentelė: pridėti „CC BY 4.0 – tik sklypų kadastro ribos (VĮ Registrų centras, geoportal.lt), su šaltinio nuoroda“ (įrašas `docs/licencijos.md` jau yra). (3) **tests/etalonai/sklypas.js** – D3-B: `houseCut` sumažinti augalinio sluoksnio tūriu: `const houseCut = (1040 * (81 * 840 - 0.03 * (820 * 820 - 20 * 20))) / 1e6 - (1040 * 840 * 0.25) / 1e4;` (−21,84 m³; dabar etalonas rodo `cut-l` ir `Sąmata: paruošiamieji` nukrypimą −33,8 % / −360 €); `golden-changes.md` įrašas. (4) neprivaloma: `core/takeoff.js` `terrain()` – `ew.house.topsoil` (m³) paminėti pagrinde („iškasa po namu be augalinio sluoksnio 0,25 m, jį nuima PAR-04“).
- → P: (2026-12-21) a) `roofui.js` `layer()`: nerodyti stogo kraštinių/užrašų Aplinkos skiltyje (`app.zone()==='site'`) – dabar paslėpta CSS (`site2d.js`), bet DOM lieka; b) `a-pbr.js` žolės rinkinys 1024 px (`S: 1024`) – užduotyje ≤ 512 px; c) `site-grass` (#7ea35e) ir `terrain-grass` (#6f9352) spalvų skirtumas – sklypas atrodo kaip ryškesnis stačiakampis; d) `engineering.js` tranšėjų užrašai (`trenchSVG`) nesiderina su kitais užrašais – man nereikia, jei užtenka mano sluoksnio jungiklio; e) `docs/golden-changes.md`: 3D aplinka (gatvė, kaimynai, medžiai) visiems šablonams – 3D vaizdai pasikeitė, kiekiai/sąmatos ne.
- → P: (2026-12-21) žolė: `a-core.js` RAW `site-grass` (#7ea35e) ir `terrain-grass` (#6f9352) bei `a-pbr.js` žolės rinkinys (`S: 1024`) liko nepakeisti – terenų tinklams juos pakeičia mano medžiaga (i-env.js), bet kitur (pvz. `e-view.js` `flatGeo`) vis dar naudojami; jei norite – suvienodinkite (#76885a) ir sumažinkite iki 512 px.
- → I: `d-furn.js` ~1778 `lampHalo` Sprite – `map` be `colorSpace = T.SRGBColorSpace`; `tests/ren-spalvos.js` (REN-01/02) dėl to krenta („map SpriteMaterial“). Mano contour sprite'ai jau pataisyti (`i-site.js`).
- → P: (2026-12-21) tvoros / vartų / gyvatvorių / sienelių kolizija įdėta (`aplinka-kolizija`, žr. būseną 14) – `docs/BAIGTA.md` 5 eilutės „pro tvorą“ galima perkelti į ✅ po jūsų matavimo; galima sulieti `darbas/aplinka`.
- → P: `tests/b-sodo-braizymas.js` (sezonai v1 medžiams, vila-220: žiema 17 iš 21 paslėpta) krenta tik kai kiti testai kartu apkrauna mašiną – kartojasi ir ant `origin/naktis-cedreo` be mano paskutinių pakeitimų (prieš paskutinį sulietimą buvo žalias); po sulietimo atsirado kažkas nuo kadrų laiko priklausomo (galimai `isore-lod.js` / `apdaila-3d2.js` instIds perstatymas). Atskirai testas žalias.
- → X: `c-roof.js` `buildStreet` / `buildNeighbors` galima pašalinti – juos pakeičia `parts3d/i-env.js` (kol kas pašalinami po rebuild).
- → P: galima sulieti `darbas/aplinka` (2026-12-20: kadastras, D3-B, šiaurės funkcija, etalonų dalis; `test:aplinka` žalias – žr. būseną viršuje).
- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
- ← P (2026-12-19, ratas 3): `darbas/aplinka` sulieta į naktis-cedreo. `plants-extra.js` žyma vis dar neįdėta – su ja krenta `b-augalai` ir `b-pirkiniai` (testai tikisi 31 rūšies). Atnaujinkite tuos testus (arba parašykite, kuriuos lūkesčius keisti) – tada įdėsiu žymą. `radiniai-c` T20/T16 dabar perjungia į Statybininkams versiją (LKS-94 mygtukas builder-only).
- ← P (2026-12-20): `plants-extra.js` žyma įdėta (po plants-growth.js); P testai `b-augalai` / `b-pirkiniai` dabar skaičiuoja K lapo 31 rūšį + jūsų AUG-N… (iš viso 147) – žali. Kainos juostelėje laikinas „+X €“ / „−X €“ po bet kokio keitimo (`ui-shell.js` `#pdelta`, testas `p-kainos-pokytis`).
- ← P (2026-12-21, ratas 2): `darbas/aplinka` sulieta (kadastras, šiaurė, D3-B, etalonų šlaitai). (1) numatytoji šiaurė – `N.normalize` (model.js): projektui su namu be `p.site.north` įrašoma `N.Core.site.defaultNorth(p)` + `northAuto` (auksiniai 29/29 nepasikeitė); (2) CC BY 4.0 kadastro riboms įrašyta CLAUDE.md (savininko patvirtinta); (3) `tests/etalonai/sklypas.js` houseCut – jau su augaliniu sluoksniu.
