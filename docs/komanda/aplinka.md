# L – Aplinka

Sritis: sklypas, reljefas, sklypo paruošimas, sodas, augalai, saulė. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/aplinka`. Testai: `npm run test:aplinka` (sąrašas `tests/sritys.json` + visi `tests/aplinka-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-aplinka.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

Eilė (koordinatoriaus nurodyta, be klausimų; neaiškumus sprendžiu saugiausiu būdu ir užrašau čia):
1. [x] Lauko zonų ir namo persidengimo draudimas + testas – 2026-12-19.
2. [x] „Kalva“ 2D/3D neatitikimas + testas – 2026-12-19.
3. [x] Reljefo šablonai SVG paveikslėliais + aukščių skirtumo slankiklis + kryptis – 2026-12-19.
4. [x] Tinklelis kas 1–20 m su taškų aukščiais (`p.site.points`) – 2026-12-19.
5. [x] Sklypas prieš namą ir po jo; oro tarpas po namu 3D – 2026-12-19.
6. [x] Paruošimo pasiūlymai be AI (lyginimas + sienutės, cokolinis aukštas, aukšti pamatai) su kaina ir kiekiais – 2026-12-19.
7. [x] `parts3d/i-site.js` – tikroviškas reljefas 3D (žolė, šlaito gruntas, sienučių antdėklai, įėjimo laiptai) – 2026-12-19.
8. [ ] Sodas: augalų katalogo plėtra, takai, tvoros, vandens telkiniai, apšvietimas.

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

### 8. Sodas – dalis padaryta (takas, tvenkinys, tako apšvietimas)
- `core/site.js`: nauja rūšis `path` (linija + `cfg.w` plotis; kiekiai kaip dangos: plotas = ilgis × plotis, pagrindas, iškasa, bortai; vejos likutis mažinamas) ir `pond` (laisvos formos poligonas, gylis; BAS-02 × plotas/7 m², min. 0,5 – prielaida; iškasa APL-ZEM-01). `N.Core.site.stripPoly`.
- `site2d.js`: įrankiai „Takas (linija + plotis)“ ir „Tvenkinys“, plane takas piešiamas tikro pločio juosta, skydelyje plotis / gylis / danga; mygtukas „Apšviesti taką“ (šviestuvas kas 4 m prie krašto, 1 atšaukimas, keičiant plotį perstatomi). 3D (`i-site.js`): takas – juosta virš reljefo, tvenkinys – akmeninis kraštas + vanduo; žolės kuokštų ant tako / tvenkinio nėra. Testas `tests/aplinka-sodas.js`.
- Liko: (1) tvoros iš `data/isore/tvoros.json` (X šaka `darbas/isore`, mano šakoje dar nėra; API `N.Isore.products` – po P suliejimo prijungsiu tvorų pasirinkimą); (2) augalų katalogo plėtra – `plants-growth.js` generuojamas iš kainų lapo „Augalų augimas“ (K; kainos ir augimas su šaltiniais), be šaltinių duomenų neplečiu → prašymas žemiau; (3) kitas apšvietimas (prožektoriai, girliandos).

## Radiniai: geoportal.lt (kadastro ribos, aukščiai) – tik radinys, kodo nėra

Šaltiniai (skaityta 2026-12-19): [Atviri duomenys](https://www.geoportal.lt/geoportal/atviri-duomenys), [2025 m. Lidar_DR_LT](https://www.geoportal.lt/geoportal/subscribe/-/asset_publisher/I0YH9ZsWns4x/content/2025-m-lidar_dr_lt). Puslapių tekstą skaitė pagalbinis agentas; pati patikrinau, kad ZIP nuoroda atsako 200 ir viduje yra Esri `.gdb`.

**Sprendimas: NEnaudoju, kol savininkas nepatvirtins CC BY 4.0 (koordinatorius, 2026-12-19).** `CLAUDE.md` leidžia tik CC0 / MIT / Zlib.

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
- → koordinatorius: augalų katalogui plėsti reikia informatoriaus CSV (rūšis, lotyniškas pavadinimas, grupė, aukštis / plotis po 5 / 10 / 20 m, šviesa, dirvožemis, zona, sodinimo atstumas, kaina + nuoroda ir data) – formatas kaip `plants-growth.js`; K sugeneruos lentelę. Be šaltinių skaičių nerašau.
- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
