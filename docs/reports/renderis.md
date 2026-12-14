# Fotorealistinis renderis: triukšmo šalinimas ir kokybės matavimas (C1, 3 ratas)

**Tikslas:** švarus kelių spindulių sekimo (path tracing, PT) vaizdas jau prie mažo mėginių skaičiaus (spp), įrodytas matavimu.
**Rezultatas trumpai:** <!--SUMMARY-->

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

<!--TABLE-->

**Tikslas „filtruotas 64 spp ≥ 32 dB PSNR“:** <!--TARGET-->

Iškarpos (×2, iš kairės: 32 spp, 64 spp, 32 spp + filtras, 64 spp + filtras, etalonas 512 spp):

![iškarpos](renderis-iskarpos.jpg)

Visi kadrai (64 spp be filtro | 64 spp su filtru | etalonas):

![kadrai](renderis-kadrai.jpg)

### Pastabos

<!--NOTES-->

## Greitis

<!--SPEED-->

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

- `parts3d/e-pt.js` (naujas): triukšmo šalintuvas, firefly riba.
- `parts3d/e-view.js`: `renderPathTraced` – filtro prijungimas, ekspozicijos riba, kadrų fiksavimo kabliukas matavimams (`captureAt`, `onCapture`).
- `parts3d/a-pbr.js`, `a-core.js`: Fresnel stiklas.
- `parts3d/d-furn.js`: medžio modelis, lapų kortelės.
- `app/js/photo.js`: jungiklis „Triukšmo šalinimas“.
- Matavimo įrankiai (ne repozitorijoje): `c1meas.js` (kadrai), `metrics.py` (PSNR / SSIM, iškarpos).
