# Redagavimas 3D vaizde (sritis 5 „3D vaizdas“)

Kodas: `parts3d/f-edit.js` (atskiras IIFE, išplečia `N.View3D.prototype`: apgaubia `_bind`, `rebuild`, `_pick`; `e-view.js` nekeistas).
Pagalbinės funkcijos: `N.snapItemAt` (plan2d.js – tas pats pritraukimas kaip 2D), `N.item3D` (d-furn.js – „vaiduoklio“ modelis),
`N.roomSideIdx` / `N.roomSideMat` (styles.js – atskirai nudažyta sienos pusė, laukas `r.sideMat = { kraštinės indeksas: medžiaga }`).

## Ką galima daryti

| Veiksmas | Kaip |
|---|---|
| Perkelti baldą | Bet kurį baldą tempti pele (pažymimas pajudinus 4 px): juda grindų plokštumoje, pritraukiamas prie sienų ir kitų baldų kaip 2D. **Alt** – laisvai. |
| Pasukti | Vilkimo metu **R** – 90°, **Shift+R** – 15°; pažymėtą baldą – R / Shift+R. **Esc** – atšaukti vilkimą. |
| Ištrinti | **Delete** (bendra programos komanda). |
| Atšaukti | **Ctrl+Z** – ta pati istorija kaip 2D (`App.commit`). |
| Įmesti iš katalogo | Katalogo kortelę tempti į 3D vaizdą: rodomas modelis su oranžiniu rėmeliu, numetama į dabartinio aukšto grindis (sieniniai daiktai – prie sienos). Numetus į 2D planą – dedama ten. |
| Dažyti | Mygtukas **„Dažyti“** → paletė (Sienos, Grindys, Lubos, Fasadas) → spustelėti sienos pusę, grindis ar lubas. Sienai keičiama tik ta kambario pusė (`r.sideMat`), **Shift** – visos kambario sienos. Fasadui – tik spustelėta išorinė siena, **Shift** – viso aukšto fasadas. Netinkamos grupės medžiaga – pranešimas, niekas nekeičiama. Sąmatoje – atskira eilutė „… (viena siena)“. |
| Paryškinimas | Užvedus: baldas – šviesiai mėlynas rėmelis (pažymėtas – žymeklis „grab“), sienos pusė – permatoma plokštuma; dažant – būsimos spalvos peržiūra. |
| Baldų patikra | Po vilkimo ar įmetimo įjungiamas `N.FurnCheck` sluoksnis: baldai su pastabomis apvedami raudonai su raudonu atspalviu, pranešime – numesto baldo pastaba. |

Pataisyta kartu (b-build.js): ilga siena, besiribojanti su keliais kambariais, anksčiau visai pusei imdavo vidurio kambario apdailą. Dabar apdaila dalijama pagal kambarį (žingsnis 20 cm, ribos tikslinamos iki 0,5 cm), dalis be kambario ant išorinės sienos – fasadas.

## Įrodymai (Playwright, headless Chromium + SwiftShader)

Scenarijai: `scratchpad/d4/drag.js`, `paint.js`, `drop.js` (bendra dalis `common.js`). Visi – **PASS**, konsolės klaidų nėra.

| Patikra | Rezultatas |
|---|---|
| Fotelis tempiamas 1 m link sienos | Δx = **100,0 cm**, Δy = 0, tarpas iki sienos **0 cm** |
| Ctrl+Z | grąžinta į pradinę vietą |
| 1 m, pabaiga 12 cm nuo sienos | pritraukta: Δx = 112 cm, tarpas 0 |
| Tas pats su Alt | Δx = 99,5 cm, tarpas 12,5 cm (be pritraukimo) |
| R vilkimo metu / Shift+R | 90° / 105° |
| Paveikslas (sieninis) | prie sienos 1 cm, pasuktas 90° nugara į sieną |
| Delete | pašalinta |
| Dažymas: viena siena „terakota“ | pasikeitė tik `r.sideMat = {0: "paint-terracotta"}` vieno kambario; kiti kambariai, `r.wall`, fasadas – nepakitę. Pikselis toje sienoje (221,217,210) → (208,159,126), kitoje to paties kambario sienoje nepakito |
| Grindys „riešutas“ / Shift + siena | `r.floor`, `r.wall` (ir `sideMat` išvalytas) |
| Katalogo fotelis į svetainės centrą | pridėtas 1 daiktas, nuokrypis 0 cm, pažymėtas |
| Įmestas ant sofos (Alt) | „Fotelis persidengia su: Kampinė sofa“, raudoni rėmeliai |

Ekrano nuotraukos: `drag-during.png`, `drag-after.png`, `hover-item.png`, `paint-hover.png`, `paint-after.png`, `paint-room.png`, `drop-during.png`, `drop-after.png`, `drop-issue.png`.

## Kadro trukmė vilkiant (seimos-100, 72 daiktai, drobė 840×920)

60 vilkimo judesių, po kiekvieno laukiama kito kadro (`requestAnimationFrame`); daiktai piešiami per InstancedMesh (vilkimo metu keičiama tik egzemplioriaus matrica, scena neperstatoma).

| Matavimas (ms) | p50 | p95 | vid. |
|---|---|---|---|
| Pritraukimas + perkėlimas per vieną judesį | **0,2** | 0,5–1,7 | 0,4–0,6 |
| `renderer.render` + `gl.finish` | 4,7–8,5 | 15–22 | 6–10 |
| Kadras be vilkimo (atskaita) | 310–400 | 400–760 | 320–460 |
| Kadras vilkiant | 325–505 | 460–660 | 335–500 |

Dvi eilutės – du paleidimai (antrasis kartu su check.sh, procesorius apkrautas). Kadro intervalą lemia SwiftShader ir naršyklės be ekrano vaizdo išvedimas, ne vilkimas: vilkimas prideda < 1 ms skaičiavimų kadrui, o piešimas su tikra vaizdo plokšte būtų ~1–3 ms. Sceną perstatoma tik numetus (40–60 ms).

## Atnaujinimas: vilkimas be žymėjimo, vienos sienos fasadas, lietimas

- **Vilkimas be išankstinio žymėjimo.** Paspaudus ant bet kurio baldo laukiama 4 px judesio; tada baldas pažymimas ir pradedamas tempti. Paspaudus ir nepajudinus – tik pažymima. Kamera sukasi tik pradėjus tempti tuščioje vietoje. Liečiant tempiamas tik jau pažymėtas baldas (kitaip pirštu nebūtų galima sukti kameros).
- **Vienos išorinės sienos fasadas.** Dažant fasadą spustelėjimas keičia tik tą išorinę sieną (`p.exterior.wallFac = [{li, a, b, mat}]`, `N.wallFacade` / `N.setWallFacade` styles.js; siena atpažįstama kaip kolinearinė ±3 cm su ≥ 50 % persidengimu). **Shift** – viso aukšto fasadas (ir to aukšto atskiros sienos išvalomos). 3D – `b-build.js`, sąmatoje – atskira eilutė „Fasadas: <medžiaga> – viena siena, <aukštas>“, pagrindinio fasado plotas sumažinamas tiek pat (šiltinimas ir darbai – visam plotui).
- **Lietimas iš katalogo.** Kortelę palaikius 350 ms ji „pakyla“ (vibracija), tada tempiama į 3D kaip pele. Pajudinus daugiau nei 8 px anksčiau – tai slinkimas, daiktas nededamas.

Patikra `scratchpad/d4/gaps.js` (prievadas 8172) – **PASS**:

| Patikra | Rezultatas |
|---|---|
| Nepažymėtas fotelis tempiamas 60 cm | perkeltas 60 cm, pažymėtas, kamera nepakito |
| Spustelėjimas be judesio | tik pažymėta |
| Tempimas tuščioje vietoje | kamera pasisuko, baldai vietoje |
| Viena siena „raudona plyta“ | aukšto fasadas nepakito; sąmatoje 156,3 m² → 119,7 + 36,6 m² („viena siena“); Ctrl+Z grąžina |
| Greitas pirštu braukimas per kortelę | daiktas nepridėtas |
| Palaikymas + tempimas | rodomas vaiduoklis, fotelis numestas 0 cm nuo taikinio |

Senieji `drag.js`, `paint.js`, `drop.js` po pakeitimų – PASS.
Ekrano nuotraukos: `3d-fasadas-siena.png` (viena nudažyta siena), `3d-lietimas.png` (įmesta liečiant).

## Ribojimai

- Lubos spaudžiamos tik matant jas iš apačios (be stogo pjūvyje jos dažniausiai nematomos).
- L formos sofos patikros rėmelis apima visą stačiakampį.
