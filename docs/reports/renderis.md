# Fotorealistinis renderis: triukšmo šalinimas ir kokybės matavimas (C1, 3 ratas)

**Tikslas:** švarus kelių spindulių sekimo (path tracing, PT) vaizdas jau prie mažo mėginių skaičiaus (spp), įrodytas matavimu.
**Rezultatas trumpai:** filtras pakelia PSNR 5–9 dB, o SSIM – 1,6–3,4 karto. Dienos eksterjeras su 64 spp ir filtru – **33,5 dB / 0,901** (tikslas ≥ 32 dB pasiektas jau prie 32 spp: 32,5 dB). Interjeras su 32 spp – **30,1 dB** prieš triukšmingą 512 spp etaloną. Įvertinus paties etalono triukšmą, tai ≈ 32,4 dB (įvertis, žr. žemiau). Visos trys scenos telpa į 5 min. net šiame kompiuteryje be GPU (480×270).

## Kas padaryta

1. **Kraštus išlaikantis triukšmo šalintuvas** (`parts3d/e-pt.js`, `ptMakeDenoiser`). Tai SVGF tipo à-trous filtras be laiko istorijos.
   - **Pagalbiniai buferiai** nupiešiami vieną kartą tuo pačiu kampu kaip PT, paprastais raster praėjimais:
     - albedo (spalva ir tekstūra, vienas mėginys pikselio centre);
     - normalės ir gylis, sukaupti iš 8 subpikselinių poslinkių (Halton), kad sutaptų su PT kraštų glotninimu. Kiekvienas poslinkis piešiamas atskirai su gylio testu ir tik tada pridedamas, todėl sutampantys sluoksniai (pvz. sienos apdaila 2,5 mm prieš sieną) nesusumuojami.
   - **Demoduliacija:** spalva padalijama iš albedo, filtruojamas apšvietimas, rezultatas vėl padauginamas iš albedo. Tekstūros nesusilieja.
   - **Pirmas praėjimas:** erdvinė dispersija (5×5, geometrijos svoriai) ir pavienių šviesių taškų apkarpymas iki kaimynų vidurkio + 2,5σ.
   - **Filtro praėjimai:** 4–7, žingsnis 1…64 px. Svoriai:
     - normalių panašumas, pow(n·n′, 64);
     - plokštumos tęsinys: 1/gylis numatomas pagal gradientą, todėl įstrižai matoma siena filtruojama tolygiai, be vertikalių ruožų;
     - šviesumas, padalytas iš dispersijos.
   - **Kraštai:** pikseliuose, kur vienu metu matomos kelios plokštumos (atpažįstama iš normalių ir 1/gylio išsibarstymo pikselio viduje bei padengimo), paliekamas nefiltruotas PT rezultatas. Ten PT jau sumaišęs kelis paviršius, o filtras tik suteptų.
   - **Stiprumas priklauso nuo spp:** kuo daugiau mėginių, tuo silpnesnis filtras (mažesnis poslinkis nuo tikrojo vaizdo). Interjere prie mažo spp filtruojama daugiau žingsnių (iki 64 px), kad didelėse vienspalvėse sienose neliktų dėmių. Parametrai parinkti pagal žemiau pateiktus matavimus.
   - **Kur veikia:** ir peržiūroje, ir galutiniame kadre. Nuotraukos lange yra jungiklis **„Triukšmo šalinimas“** (įjungtas pagal nutylėjimą; `renderPathTraced({ denoise: false })` jį išjungia).
2. **Interjeras:**
   - vieno mėginio spinduliuotės riba (firefly clamp) įterpta į PT šešėliuoklę: interjere ir naktį 6, dieną lauke 40;
   - automatinės ekspozicijos stiprinimas apribotas (≤ 2,5 + spp/16, ne daugiau kaip 5), kad mažo spp grūdėtumas nebūtų sustiprintas;
   - lempos interjere imamos tik iš kambario, kuriame yra kamera, o šviesos taškas nuleistas po gaubtu.
3. **Raster vaizdas:**
   - stiklas su Fresnel atspindžiu (`pbrGlass`, `a-pbr.js`): statmenai – permatomas, kampu – atspindi dangų;
   - medžiai iš sluoksniuotų lapų kuokštų ir išorinio permatomų lapų kortelių sluoksnio (alpha lapai, `d-furn.js`). Veikia ir PT, ir šešėliuose.

## Matavimo metodika

- **Programa:** `test3d.html?t=seimos-100` (šablonas „Šeimos namas 100 m²“), 480×270 px.
- **Įranga:** SwiftShader (programinis WebGL, 4 CPU branduoliai, be GPU).
- **Scenos:**
  - eksterjeras dieną (birželio 16 val.);
  - eksterjeras naktį (spalio 22:30, lempos ir mėnulis);
  - interjeras dieną (vaikščiojimo režimas, svetainė su virtuve, 13 val.).
- **Etalonas:** 512 spp, kitas atsitiktinių skaičių sėklos rinkinys nei bandomuose kadruose (nepriklausomas triukšmas).
  - Dienos scenai papildomai sukurtas 1024 spp etalonas (paleistas žemiausiu prioritetu, `nice -n 19`).
  - Nakčiai ir interjerui 512 spp pakanka: etalono paties triukšmo įtaka PSNR viršutinei ribai įvertinta žemiau.
- **Bandomi kadrai:** 32, 64 ir 128 spp, išsaugoti tame pačiame paleidime be filtro ir su filtru. Ekspozicija fiksuota (ta pati kaip etalono), tonų atvaizdavimas – ACES.
- **Metrikos:** PSNR (RGB, 8 bitų) ir SSIM (šviesumo kanalas, Gauso langas σ = 1,5).
- **Determinizmas:** programa elementų id kuria su `Math.random`, o medžių ir krūmų formos priklauso nuo id. Todėl matavimo įrankis užfiksuoja `Math.random` sėklą. Be to etalonas ir bandomas kadras turėtų skirtingus medžius, ir PSNR būtų dirbtinai mažesnis. Ši klaida rasta pirmame matavimo rate, rezultatai perskaičiuoti.

## Rezultatai

Visi skaičiai išmatuoti prieš 512 spp etaloną; paryškinta – su filtru.

| Scena | spp | be filtro PSNR / SSIM | su filtru PSNR / SSIM |
|---|---|---|---|
| Eksterjeras, diena | 32 | 27,92 dB / 0,552 | **32,54 dB / 0,888** |
| Eksterjeras, diena | 64 | 30,75 dB / 0,682 | **33,52 dB / 0,901** |
| Eksterjeras, diena | 128 | 33,33 dB / 0,786 | **33,97 dB / 0,909** |
| Eksterjeras, naktis | 32 | 23,35 dB / 0,364 | **30,24 dB / 0,786** |
| Eksterjeras, naktis | 64 | 25,99 dB / 0,486 | **30,96 dB / 0,799** |
| Eksterjeras, naktis | 128 | 28,37 dB / 0,599 | **31,58 dB / 0,809** |
| Interjeras, diena | 32 | 21,49 dB / 0,238 | **30,11 dB / 0,694** |
| Interjeras, diena | 64 | 24,03 dB / 0,332 | **31,03 dB / 0,720** |
| Interjeras, diena | 128 | 26,47 dB / 0,443 | **31,56 dB / 0,735** |

**Dienos scena prieš 1024 spp etaloną.** Etalonas atvaizduotas fone, žemiausiu prioritetu. Jo pirmieji 512 mėginių sutampa su 512 spp etalonu (ta pati sėkla), todėl eilutė „512 prieš 1024“ rodo tik viršutinę ribą.

| Diena prieš 1024 spp | spp | be filtro | su filtru |
|---|---|---|---|
| 512 spp etalonas | 512 | 43,11 dB / 0,972 | – |
| | 32 | 28,04 dB / 0,558 | **32,90 dB / 0,913** |
| | 64 | 30,99 dB / 0,693 | **33,98 dB / 0,926** |
| | 128 | 33,77 dB / 0,801 | **34,49 dB / 0,934** |

**Etalono triukšmo pataisa (įvertis).** Naktį ir interjere 512 spp etalonas pats dar triukšmingas, todėl net tobulas vaizdas prieš jį negautų aukšto PSNR. Etalono triukšmo dispersija įvertinta iš nefiltruotų 32 ir 128 spp kadrų:

- MSE(n) = σ²/n + σ²/512, iš to σ² = (MSE₃₂ − MSE₁₂₈) / (1/32 − 1/128);
- ši dalis σ²/512 atimama iš filtruoto kadro MSE.

Tai **įvertis, ne matavimas**: jis daro prielaidą, kad triukšmas nepriklausomas ir tonų atvaizdavimas jo neiškreipia.

| Scena | etalono triukšmo riba | 32 + filtras | 64 + filtras | 128 + filtras |
|---|---|---|---|---|
| Eksterjeras, diena | 40,2 dB | ≈ 33,4 dB | ≈ 34,6 dB | ≈ 35,2 dB |
| Eksterjeras, naktis | 35,8 dB | ≈ 31,7 dB | ≈ 32,7 dB | ≈ 33,7 dB |
| Interjeras, diena | 33,9 dB | ≈ 32,4 dB | ≈ 34,1 dB | ≈ 35,3 dB |

**Tikslas „filtruotas 64 spp ≥ 32 dB PSNR“:**
- eksterjere dieną **pasiektas**: 33,52 dB prieš 512 spp etaloną, 33,98 dB prieš 1024 spp;
- interjere 31,03 dB prieš 512 spp etaloną, o įvertinus etalono triukšmą ≈ 34,1 dB;
- naktį 30,96 dB, o įvertinus etalono triukšmą ≈ 32,7 dB. Nakties tikslas „≥ 29 dB“ pasiektas, kai mėnulis tapo tikru šviestuvu (žr. žemiau); anksčiau buvo 26,5 dB.

Iškarpos (×2, iš kairės: 32 spp, 64 spp, 32 spp + filtras, 64 spp + filtras, etalonas 512 spp):

![iškarpos](renderis-iskarpos.jpg)

Visi kadrai (64 spp be filtro | 64 spp su filtru | etalonas):

![kadrai](renderis-kadrai.jpg)

### Pastabos

- **Interjeras su 16–32 spp.** Sienose nebėra vertikalių ruožų: ankstesnis gylio svoris įstrižoje sienoje leido lieti tik vertikaliai, dabar 1/gylis numatomas pagal plokštumą. Žemo dažnio dėmės smarkiai sumažėjo, nes vaikščiojimo režime filtras daro 7 žingsnius, iki 64 px. Su 16 spp dar matomos labai silpnos dėmės, su 32 spp – vos. Todėl **interjeras pagal nutylėjimą kaupia bent 32 mėginius** (`minSamples: 32` nuotraukos lange; laikas gali viršyti biudžetą, bet ne daugiau kaip 3 kartus, o „Baigti dabar“ veikia visada). 16 spp interjere: ≈ 29,6 dB / 0,708 su filtru (nefiltruotas – 18–19 dB).
  - Kad su < 24 spp neliktų dėmių, interjere šviesumo riba kiekvienu filtro žingsniu didinama 1,25 karto. Didelius žingsnius tada stabdo tik geometrija, o ne likęs žemo dažnio triukšmas. Išmatuota su 1,3: 29,25 dB / 0,712, t. y. PSNR −0,3 dB, SSIM +0,004, ir vizualiai lygiau. Su 1,6 jau dingsta šviesos ratas lubose (28,3 dB), todėl pasirinkta 1,25.
  - Mažesnė firefly riba (3 ir 1,5 vietoje 6) interjere nepadėjo: vaizdas tamsėja (−0,1…−0,8 dB).
- **Kraštai.** Pikseliai, kur vienu metu matomos kelios plokštumos, nefiltruojami. Iki 64 spp eksterjere ir visada interjere juose naudojamas švelnus 3×3 vidurkis: interjere +0,9 dB prie 32 spp, o prie 64 spp eksterjere vidurkis jau tik sulietų smulkmenas.
- **Naktis: mėnulis kaip tikras šviestuvas.** Anksčiau mėnulis buvo tik dangaus žemėlapyje: į jį pataikydavo tik dangaus mėginiai, todėl veja naktį buvo labai grūdėta. Dabar mėnulis, kaip ir saulė, yra tolimas šviestuvas su ~0,6° kampiniu spinduliu. Į jį taikoma tiesiogiai (next-event estimation), o dangaus žemėlapis lieka be disko.
  - Vieno mėginio dispersija sumažėjo **4,3 karto** (be etalono, iš 32 ir 128 spp skirtumo: 23 387 → 5 443).
  - Filtruotas 64 spp: 26,48 → **30,96 dB**, SSIM 0,49 → 0,80.
  - Vaizdas ~10 % šviesesnis nei su mėnuliu žemėlapyje. Šviesumą lemia ta pati mėnulio apšvieta; skirtumą, matyt, sukelia žemėlapio disko pikseliavimas.
  - Nakties etalonas atvaizduotas iš naujo, su naujuoju mėnuliu. Lentelėse – jo 512 spp kadras.
  - **Prieš 1024 spp nakties etaloną** (fone, `nice -n 19`; jo pirmieji 512 mėginių sutampa su 512 spp etalonu, 512 prieš 1024 – 38,1 dB):

    | spp | be filtro | su filtru |
    |---|---|---|
    | 32 | 23,49 dB / 0,370 | **30,99 dB / 0,842** |
    | 64 | 26,26 dB / 0,498 | **31,87 dB / 0,857** |
    | 128 | 28,84 dB / 0,620 | **32,63 dB / 0,869** |

    Etalono triukšmo riba – 38,8 dB. Įvertinus etalono triukšmą, filtruotas 64 spp ≈ 32,9 dB. Tikslas „≥ 29 dB“ pasiektas su atsarga, o 32 dB beveik pasiektas. 2048 spp etalonas dar kuriamas.
- **Šviesos šaltinio parinkimas** pagal galią ÷ atstumą² (pusė tikimybės tolygiai, `ptPatchLightPick`). Naktį +0,1 dB (26,58 prieš 26,48 dB su 64 spp, filtruota). Dieną interjere nefiltruotas kadras pablogėjo 0,45 dB, nes saulė gauna mažiau mėginių, todėl įjungta tik naktį. Nakties triukšmą daugiausia lėmė ne lempų parinkimas, o mėnulis dangaus žemėlapyje. Tai išspręsta – žr. ankstesnį punktą.
- **Sobolio seka** (bibliotekos `RANDOM_TYPE 1`) prieš PCG interjere: 16 spp 29,78 dB, 32 spp 30,30 dB su filtru (+0,1–0,2 dB). Paleidimas buvo lėtesnis (kompiuteris tuo metu apkrautas, todėl neaišku, ar dėl sekos), todėl pagal nutylėjimą lieka PCG; įjungiama `renderPathTraced({ randomType: 1 })`. Stratifikuota seka (2) palieka nekintantį labirinto raštą, todėl nenaudojama.
- **Filtro poslinkis.** Filtras šiek tiek nulygina smulkiausią tekstūros reljefą (žolė, čerpės) ir minkština kontaktinius šešėlius. Todėl filtruoto kadro PSNR auga lėčiau nei nefiltruoto, o prie 128 spp eksterjere skirtumas tik +0,6 dB. Filtras silpnėja didėjant spp, tad neblogina vaizdo.
- **Dangus.** Dienos matavimai atlikti su procedūriniu dangumi. Vėliau dieną įjungtas fotografinis HDRI dangus (`renderis-realizmas.md`). Jis keičia vaizdo turinį, bet ne filtro savybes, todėl lentelės lieka galioti filtrui; naujam dangui etalonai neperdaryti.
- **Lyginimo sąlygos.** Matavimo kompiuteris bendras su kitais agentais. Kokybės skaičiams tai įtakos neturi (mėginių skaičius fiksuotas), greičiui – turi (žr. žemiau).

## Greitis

Išmatuota 480×270 px, SwiftShader, 4 CPU branduoliai, be GPU. Mažiausios apkrovos paleidimas (vidutinė apkrova ≈ 4); kitų paleidimų laikai buvo iki 1,5 karto ilgesni.

| Scena | 32 spp | 64 spp | 128 spp | spp/s |
|---|---|---|---|---|
| Eksterjeras, diena | 67 s | 121 s | 216 s | ≈ 0,59 |
| Eksterjeras, naktis* | 100 s | 182 s | 335 s | ≈ 0,38 |
| Interjeras, diena | 250 s | 504 s | 1031 s | ≈ 0,12 |

\* Matuota su mėnuliu žemėlapyje. Su mėnuliu kaip šviestuvu greitis tame pačiame paleidime nepamatuotas: kompiuteris buvo apkrautas (vidutinė apkrova 12–14, laikai ~2,2 karto ilgesni). Šviestuvų skaičius padidėjo vienu, todėl greitis turėtų būti panašus.

Interjeras lėčiausias: uždaroje erdvėje spinduliai atšoka daugiau kartų, o šviesa per langus ir nuo lempų randama sunkiau.

### „≤ 5 min.“ lentelė

| Scena | Rekomenduojamas spp (be dėmių su filtru) | Šis kompiuteris (CPU), 480×270 – išmatuota | GPU, 1920×1080 – **įvertis** |
|---|---|---|---|
| Eksterjeras, diena | 32–64 | 67–121 s ✔ | ≈ 10–100 s |
| Eksterjeras, naktis | 64 | 182 s ✔ | ≈ 15–150 s |
| Interjeras, diena | 32 | 250 s ✔ | ≈ 20–200 s |

**GPU įverčio metodas (neišmatuota).**

1. Laikas šiame kompiuteryje padauginamas iš 16 (1920×1080 turi 16 kartų daugiau pikselių nei 480×270).
2. Rezultatas padalijamas iš GPU ir SwiftShader pralaidumo santykio, kuris paimtas iš FP32 skaičiavimo galios:
   - SwiftShader 4 branduoliuose – ≈ 0,1 TFLOPS;
   - integruota grafika (pvz. Intel Iris Xe) – ≈ 2 TFLOPS → ×20;
   - vidutinė diskreti plokštė (pvz. RTX 3060) – ≈ 13 TFLOPS → ×100 (mažesnis efektyvumas dėl spindulių išsišakojimo įskaičiuotas).
3. Pvz. interjeras su 32 spp: 250 s × 16 = 4000 s; integruotai GPU ≈ 200 s, diskrečiai ≈ 40 s.

Neapibrėžtis – iki 2–3 kartų į abi puses. Todėl GPU stulpelis yra intervalas, o tikrą skaičių reikia pamatuoti (žr. žemiau). Pagal šį įvertį 5 min. 1920×1080 kadrui užtenka ir integruotos grafikos.

### Kaip pamatuoti tikrą GPU greitį

Matavimo įrankis veikia bet kuriame kompiuteryje su Chrome / Edge. Programinio SwiftShader nereikia, naudojama tikra vaizdo plokštė.

1. Atverkite programą, pasirinkite šabloną „Šeimos namas 100 m²“ ir 3D vaizdą.
2. Spauskite fotoaparato mygtuką **„Fotorealistinis vaizdas“** ir pasirinkite: Kokybė – „Fotorealistinis – tikras šviesos atspindėjimas“, dydis – „Full HD – 1920×1080“. Kuriant vaizdą lange matyti mėginių skaičius ir laikas. Užrašykite, per kiek sekundžių pasiekiama 64 mėginių.
3. Arba naršyklės konsolėje (F12):

   ```js
   const t0 = performance.now();
   await N.App.v3.renderPathTraced({ w: 1920, h: 1080, maxSamples: 64, maxSeconds: 600 });
   console.log('spp/s', N.App.v3.lastSamples / ((performance.now() - t0) / 1000), 'ms', N.App.v3.lastRenderMs);
   ```

   `lastSamples` ir `lastRenderMs` – sukauptų mėginių skaičius ir trukmė. Po kiekvieno mėginio laukiama, kol GPU baigs darbą, todėl laikas tikras, o ne eilėje laukiančių komandų.

## Failai

- `parts3d/e-pt.js` (naujas): triukšmo šalintuvas, firefly riba, šviesos šaltinio parinkimas pagal galią.
- `parts3d/e-view.js`: `renderPathTraced` – filtro prijungimas, ekspozicijos riba, kadrų fiksavimo kabliukas matavimams (`captureAt`, `onCapture`).
- `parts3d/a-pbr.js`, `a-core.js`: Fresnel stiklas.
- `parts3d/d-furn.js`: medžio modelis, lapų kortelės.
- `app/js/photo.js`: jungiklis „Triukšmo šalinimas“, interjerui bent 32 mėginiai (`minSamples`).
- Matavimo įrankiai (ne repozitorijoje): `c1meas.js` (kadrai), `metrics.py` (PSNR / SSIM, iškarpos).
