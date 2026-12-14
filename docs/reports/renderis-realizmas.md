# Renderio realizmas: prieš ir po (C1)

**Nepriklausomo vertinimo pastaba:** „Full HD per 150 s su 48 spp, bet atrodo stilizuotai: paprasti medžiai, plokščios medžiagos.“
Šiame rate keisti dangus, augalai, fasado tinkas, šviestuvai ir T27 (eiga bei kadras). Visi vaizdai sukurti tame pačiame kompiuteryje (SwiftShader, be GPU), šablonas „Šeimos namas 100 m²“, birželio 16 val. (lauke) ir 13 val. (viduje).

## Kas pakeista

| Sritis | Prieš | Po | Failai |
|---|---|---|---|
| **Dangus fotorealistiniame vaizde (PT)** | procedūrinis gradientas su blankiais debesimis | **fotografinis HDRI dangus** (Poly Haven „Kloofendal 48d Partly Cloudy (Pure Sky)“, 2k, **CC0**). Saulės diskas pašalinamas programiškai, saulė lieka tikras šviestuvas pagal paros laiką ir vietą. Dangus pasukamas taip, kad šviesesnė jo pusė sutaptų su saule, o šviesumas pritaikomas prie apšvietimo modelio. Įkeliamas tik kuriant fotorealistinį vaizdą dieną (5,4 MB, vieną kartą) | `parts3d/e-pt.js` (`ptLoadHdri`, `ptParseHdr`, `ptHdriSky`), `app/assets/hdri/`, `docs/licencijos.md` |
| **Dangus 3D vaizde** | blyškus, beveik be debesų | sodresnė mėlyna zenite, kamuoliniai debesys (iškreipta fbm forma, šviesesni iš saulės pusės, pilkšvi pagrindai). Ta pati formulė GLSL ir JS, todėl naktį PT dangus sutampa | `parts3d/e-view.js` (`SKY_GLSL`, `skyColJS`) |
| **Spygliuočiai, tujos, krūmai, beržai, pušys** | briaunoti (flat shading) kūgiai ir elipsoidai | lygus vidinis tūris ir **permatomų (alpha) šakelių / lapų kortelių sluoksnis**: tujoms ir spygliuočiams – spyglių šakelės, krūmams ir beržams – lapai. Kontūras netaisyklingas. Veikia 3D vaizde, šešėliuose ir PT | `parts3d/d-furn.js` (`coneCards`, `leafCardsAt`, `needleTex`) |
| **Lapuočiai** | (praėjęs ratas) lapų kortelių laja | be pakeitimų | `parts3d/d-furn.js` |
| **Lapų medžiaga** | `flatShading` – visi augalai briaunoti | lygus šešėliavimas (vazoniniai augalai, gyvatvorės, lapai) | `parts3d/a-core.js` |
| **Fasado / sienų tinkas (PBR)** | normalių žemėlapio gylis 0,35, beveik vienspalvis | gylis 0,7 ir švelnūs dideli atspalvių netolygumai (±5 %). Tikras tinkas nėra vienspalvis | `parts3d/a-pbr.js` |
| **Šviestuvai PT** | švietė tik nematomi taškiniai šaltiniai | įjungtų šviestuvų gaubtai / lemputės (`MATS.glow`) PT metu – matomai švytintys emiteriai (2,5–5,5) | `parts3d/e-view.js` |
| **Mėnulis naktį (PT)** | tik dangaus žemėlapyje (labai grūdėta veja) | tikras šviestuvas: 64 spp + filtras 26,5 → 31,0 dB (`renderis.md`) | `parts3d/e-view.js` |

PBR žemėlapiai (albedo, normalės, šiurkštumas) pagrindiniams paviršiams jau buvo nuo 2 rato: tinkas, betonas, plytos, dailylentės, čerpės, skarda, medis, parketas, plytelės, marmuras, trinkelės, žvyras, žolė (`parts3d/a-pbr.js`, procedūriniai, 512–1024 px). Šiame rate sustiprintas tik tinkas.

## Palyginimai

**3D vaizdas (rastras): prieš (kairėje) ir po (dešinėje).** Eilutės: eksterjeras, sodas, interjeras.

![3D prieš ir po](renderis-realizmas-3d.jpg)

**Fotorealistinis vaizdas (PT), 48 spp su triukšmo šalinimu, 480×270.** Iš kairės: prieš, po be HDRI, po su HDRI dangumi.

![PT lauke](renderis-realizmas-pt-lauke.jpg)

**Interjeras (PT), 48 spp, 480×270: prieš ir po.** Skirtumas mažas: lygus vazoninis augalas ir tinko tekstūra sienose. Šviestuvo lemputė yra gaubto viduje, todėl iš šio kampo nesimato.

![PT viduje](renderis-realizmas-pt-viduje.jpg)

## T27: eiga ir kadras

- **Eiga.** Nuotraukos lange rodoma „Šviesos mėginiai: n/48 · liko ~X s“. Interjere tikslas yra 64. Likęs laikas skaičiuojamas pagal tikrąjį mėginių greitį. Juosta juda pagal mėginius, kurie skaičiuojami su trupmenomis, nes biblioteka kaupia dalimis.
  - Ankstesnė „0 %“ priežastis: kol `isCompiling`, juosta stovėjo ties 2 %, o mėginių skaičius buvo apvalinamas žemyn.
  - Be to, biblioteka kompiliavimo metu piešdavo rastro pakaitalą (`dynamicLowRes`). Jis išjungtas.
- **Klaida konsolėje.** Fone vykstantis šešėliuoklių „pašildymas“ (`a-pbr.js`) piešdavo objektus ir spindulių sekimo metu, kai stiklas laikinai turi „transmission“: rastrui tai šešėliuoklės klaida, be to, gaišo procesoriaus laikas. Dabar, kol 3D vaizdas užimtas (nuotrauka, PT, video), pašildymas laukia.
- **Kadras.** Dydžiai skaičiuojami pagal 3D lango proporcijas (pvz. „Full HD – 1920×1080 (kaip 3D lange)“, plotis išlaikomas), todėl kadras sutampa su tuo, kas matyta ekrane. A4 spaudai lieka 3508×2480.
- **Trukmė be pažadų.** Vietoj kietai įrašytų „1–3 min.“ ir „apie 20 s“ rodoma „apie X šiame kompiuteryje“:
  - jei šiame kompiuteryje jau kurtas vaizdas, naudojamas jo išmatuotas greitis (pikselių × mėginių per sekundę, saugomas naršyklėje);
  - jei ne, atliekamas greitas 2 kadrų bandymas (`benchRaster`, 640×360) ir taikomas šio kompiuterio kalibravimas;
  - jei per laiko biudžetą nespėjama surinkti 48 mėginių, nurodoma, kiek jų bus („≈ N mėginių“).
- **Testas** `tests/t27-foto-eiga.js` (įtrauktas į `check.sh`) tikrina:
  - trukmė rodoma kaip „apie … šiame kompiuteryje“, nėra „1–3 min.“ ir „apie 20 s“;
  - dydžio ir gauto kadro proporcijos lygios 3D lango proporcijoms (±1 %);
  - eigos tekstas „mėginiai n/48 · liko …“ ir juosta > 0 %.

  Paskutinis paleidimas: `T27 OK – … (apie … šiame kompiuteryje …) – Šviesos mėginiai: <1/48 · liko ~2 min. … · juosta 23% · kadras 1280×2302 = 3D langas 0.556`.

## Ko dar trūksta iki „kaip Cedreo“

- ~~Nuotraukinių (skenuotų) PBR tekstūrų dar nėra~~ – padaryta, žr. „2 ratas (C1b)“ žemiau.
- Žolė iš arti – tekstūra, ne 3D žolės kuokšteliai.
- Nėra oro perspektyvos (tolumos rūko).
- Rastro vaizde nėra aplinkos užtemdymo (SSAO).
- Baldai paprastos geometrijos.
- Greitosios nuotraukos (rastro) ir 3D režime HDRI dangus dar nenaudojamas – tik PT (6 dangūs, žr. žemiau).

---

# 2 ratas (C1b): spalvos, tonai, skenuotos medžiagos tikru masteliu, 6 HDRI dangūs, langas nestingsta

Visi vaizdai – tas pats kompiuteris (SwiftShader, be GPU, apkrova 7–10 dėl kitų agentų), šablonas „Šeimos namas 100 m²“, birželio 16 val., akių lygio kampas. „Prieš“ – programos kopija šio rato pradžioje.

## Kas padaryta

| Užduotis | Kas padaryta | Testas ir rezultatas |
|---|---|---|
| **REN-01** spalvų valdymas | Išvestis sRGB; spalvų tekstūros sRGB, normalės / šiurkštumas tiesiniai (patikrinama visai scenai); EV valdymas (±2 EV, 0,5 žingsnis) nuotraukos ir rezultato lange, galioja ir 3D vaizdui | `tests/ren-spalvos.js`: 5 katalogo spalvos tolygioje baltoje (D65) aplinkoje, Neutral režimu: **ΔE2000 1,19 / 2,33 / 1,18 / 2,34 / 2,06** (riba 5; AgX 7–10, ACES 3,6–5,9 – todėl numatytasis Neutral). EV +1 = ×2,000 |
| **REN-02** tonai | Khronos PBR Neutral (numatytasis), AgX, ACES – `parts3d/a-tone.js` (C1 pradėta, užbaigta). Nuotraukos lange – pasirinkimas „Tonai“; **rezultato lange tonus ir EV galima keisti be perrenderinimo**: išsaugoma tiesinė (HDR) kadro kopija, perskaičiuojamas tik baigiamasis apdorojimas (`View3D.retone`). AgX bazinė ekspozicija 1,6 → 1,25 (buvo išblukęs) | tas pats testas: `retone` greitam vaizdui **248 ms prieš 7,3 s renderį**, PT – **226 ms prieš 25,6 s**; tas pats režimas sutampa (Δ 0–0,4 iš 255), AgX / ACES keičia vaizdą (Δ 8–18), renderis nekviečiamas |
| **Skenuotos PBR medžiagos** | ambientCG CC0 (1K JPG): tinkas, medinės dailylentės, plytos, čerpės, **metalinis stogas (naujas – CorrugatedSteel007A)**, parketas, plytelės, betonas, trinkelės (+ veja). Įkeliamos tik kuriant nuotrauką / PT arba įjungus **„Aukšta 3D kokybė – nuotraukinės medžiagos“** (paros laiko lange, įsimenama naršyklėje). Procedūriniai foniniai darbai nebeblokuoja (`pbrFlush` pašalintas, `pbrSwap` praleidžia skenuotas tekstūras) | `tests/ren-mastelis.js`: iki nuotraukos įkelta **0** skenuotų failų |
| **REN-04** tikras mastelis | Plytelių dydis imamas iš katalogo (`tileDims`: „60×120“ pavadinime arba `tileWH`, kitaip `tile`). Anksčiau 60×120 plytelė buvo 1200×1200 mm kvadratas (`tile: 120`), o sienų „Antracito 60×120“ – 400×400 mm. Procedūrinės plytelės – stačiakampės, siūlė 3 mm; skenuotos Tiles107 – perdėliojamos tikru dydžiu (`scanTiles`). Čerpės – ambientCG nurodytu 290 cm dydžiu (čerpė ~22×29 cm), kiti – ambientCG matmenimis | `tests/ren-mastelis.js` matuoja **atvaizduotame kadre** (siūlių periodas, 5 mm/px): 60×120 → **600,0 × 1200,0 mm** (procedūrinė ir skenuota), sienų 60×120 → 600×1200, 60×60 → 599,9×600 (riba ±1 %) |
| **REN-03** HDRI | 6 Poly Haven CC0 dangūs (2k): saulėta su debesėliais, giedra, debesuota, auksinė valanda, prieblanda, žiemos debesuota. Artefaktų serveris `.hdr` neleidžia, todėl jie **be nuostolių perkoduoti į RGBE PNG** (R, G, B, E baitai RGBA kanaluose, 1,3–2,2 MB; `tools/hdri-rgbe-png.py`, šaltiniai `tools/hdri/*.hdr`); naršyklėje PNG iškoduojamas be drobės (DecompressionStream + filtrai), kad alfa (E) nesugadintų tikslumo. Įkeliama tik kuriant PT. HDRI saulė (šviesumu svertinis centras) pasukama į tikrąjį saulės azimutą pagal valandą, mėnesį ir **projekto šiaurę**; debesuotame danguje tiesioginė saulė silpnesnė (`sunK`), įjungiama automatinė ekspozicija. „Automatiškai“: saulė < 2° – prieblanda, gruodis–vasaris – žiema, < 14° – auksinė valanda, kitaip – saulėta; naktį – procedūrinis. Trūkstamas failas → procedūrinis dangus | `tests/ren-hdri.js`: PNG baitai = `.hdr` šaltinis (6/6), naršyklės dekodavimo santykinė paklaida **0** (riba 1e-3), ≤ 452 ms; dangūs su saulės disku – nuokrypis nuo saulės azimuto **≤ 0,1°** (šiaurė 0/90/217°), šviesiausias dangus giedram – 0,8°; be disko (debesuota, prieblanda, žiema) „saulė“ = šviesiausias švytėjimas, dviejų įverčių skirtumas 11,2° (riba 15°); šešėlius meta tas pats saulės šviestuvas (sunDir = saulės azimutas, 0,0°); trūkstamas failas – procedūrinis dangus; PT kadras su „Debesuota“ |
| **Langas nestingsta** (spartos bandymas) | Nuotraukos lange nebėra 4 kadrų spartos bandymo. Sparta matuojama **pasyviai** iš įprastų 3D kadrų (WebGL2 `fenceSync`, be laukimo, `View3D._ftMark`); jei dar nežinoma – „trukmė bus parodyta kuriant“, tikra eiga rodoma eigos juostoje. Įverčio konstantos perkalibruotos (seni skaičiai rodė 5× / 1,7× per ilgą trukmę) | Matuota atidarant langą (apkrova ~7): **prieš – 5–6 pauzės po 300–600 ms (≈ 2,6 s), po – viena ≈ 260–320 ms** (dialogo kūrimas). T27 riba sugriežtinta 2,5 s → 1,2 s: **T27 OK, ilgiausia pauzė 648 ms** (apkrova ~10). Kalibravimas: greitas 960×540 – įvertis 21 s / tikra 23 s, PT 480×270×24 – 159 s / 161 s |

**Rasta klaida (ir ištaisyta):** skenuotos tekstūros rastro vaizde (greitoji nuotrauka, 3D) buvo įkeliamos į GPU tekstūrą, sukurtą ankstesniam (procedūrinio pakaitalo) dydžiui – WebGL2 `texStorage` dydžio nekeičia, todėl buvo rodoma padidinta tekstūros dalis (čerpės rastre atrodė 2× didesnės nei PT). Dabar prieš keičiant tekstūra atlaisvinama (`dispose`). Dėl tos klaidos C1 buvo sumažinęs čerpių dydį iki 1,5 m; grąžinta tikra 2,9 m.

## Prieš ir po

![Prieš ir po](renderis-realizmas2-pries-po.jpg)

Plytelių mastelis (2,4 × 1,6 m grindų iš viršaus, „Smėlio plytelės 60×120“):

![Plytelės](renderis-realizmas-plyteles.jpg)

Tonų režimai – tas pats PT kadras perskaičiuotas `retone` (be perrenderinimo):

![Tonai](renderis-realizmas2-tonai.jpg)

Šeši HDRI dangūs (PT, 24 mėginiai, 480×270):

![Dangūs](renderis-realizmas2-dangus.jpg)

## Failai

- `parts3d/a-tone.js` – Neutral / AgX / ACES, AgX bazė 1,25.
- `parts3d/a-core.js` – `tileDims`, `tileKey`, `tileGrid`; stačiakampės plytelės ir atsarginėje tekstūroje.
- `parts3d/a-pbr.js` – stačiakampių plytelių generatorius (`worldV`), raktai su plytelės dydžiu, `pbrSwap` nepakeičia skenuotų.
- `parts3d/a-scan.js` – metalinis stogas, `scanTiles` (tikras dydis), be `pbrFlush`, `dispose` keičiant tekstūrą, tikri ambientCG matmenys.
- `parts3d/e-pt.js` – `PT_HDRIS` (6), `ptHdriPick`, `ptDecodeRgbePng`, saulės centras, sukimas pagal šiaurę.
- `parts3d/e-view.js` – HDRI parinkimas ir `sunK`, `_keepHdr` / `retone` / `dropPhotoHdr`, `setHighQuality`, pasyvus kadro matas, perkalibruotas įvertis.
- `app/js/photo.js` – „Dangus“, „Tonai“, „Ekspozicija“ nuotraukos ir rezultato languose, „Aukšta 3D kokybė“, be spartos bandymo.
- `app/assets/hdri/*.rgbe.png` (6), `app/assets/pbr/CorrugatedSteel007A_*.jpg`, `tools/hdri-rgbe-png.py`, `tools/hdri/*.hdr` (šaltiniai), `docs/licencijos.md`, `app/js/i18n-en.js`.
- Testai: `tests/ren-spalvos.js` (išplėstas), `tests/ren-hdri.js`, `tests/ren-mastelis.js` (nauji), `tests/t27-foto-eiga.js` (riba 1,2 s).

## Kas liko

- HDRI naudojamas tik PT; greitojoje nuotraukoje ir 3D – procedūrinis dangus (PMREM iš HDRI – kitas žingsnis).
- Skenuotos tekstūros 1K (PT atlase vis tiek 1024 px); 2K variantai neįtraukti.
- Metaliniam stogui naudojama trapecinė profiliuota skarda (CC0 falcinės skardos skeno ambientCG neturi) – falcinė skarda atrodo kaip profiliuota.
- Marmuras, akmuo, kilimas – procedūriniai. KTX2 suspaudimo nėra.
- Tikras GPU greitis neišmatuotas (tik SwiftShader).
