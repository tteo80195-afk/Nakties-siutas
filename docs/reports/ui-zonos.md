# UI dizaino sistema: zonos, ženkliukai, žetonai (N1, 2026-12-14)

Ekrano nuotraukos (1440 × 900, deviceScaleFactor 1): `docs/reports/ui-zonos/` – `1-planas`, `2-vidus`, `3-isore`, `4-aplinka`, `5-samata`, `6-dokumentai`, `7-isore-fasadas-zenkliukai`, `8-normos-nepatikrinta`. Testas: `tests/ui-zonos.js` (22/22).

## 1. Viršutinė navigacija pagal zonas

Juosta: **Planas · Vidus · Išorė · Aplinka · Sąmata · Statyba · Dokumentai**. Kiekvienas `#steps li` turi `data-zone`; aktyvi zona paryškinta (balta + zonos spalvos skaičius), `body[data-zone]` ir `#dock[data-zone]` – zonos spalvos juosta įrankiuose.

| Zona | Žingsnis (`app.step`) | Skydelis | Įrankiai |
|---|---|---|---|
| Planas | plan | aukštas, patalpos | kaip anksčiau |
| Vidus | finish | apdaila, baldai | kaip anksčiau |
| Išorė | ext, skirtukai Stogas / Fasadas / Inžinerija | stogas, fasadas, konstrukcija, inžinerija, energija | langas, durys, stoglangis (+ inžinerija); aplinkos įrankiai – po skyrikliu, pritemdyti |
| Aplinka | ext, skirtukai Sklypas / Reljefas | sklypas, reljefas, tvora, takai | zona, laisva zona, įvažiavimas, augalai, sodo objektai, aukščio taškai; išorės – pritemdyti |
| Sąmata | cost | kaip anksčiau | – |
| Statyba | build | kaip anksčiau | – |
| Dokumentai (nauja) | docs | PDF, brėžiniai, PP, ZIP, rangovų paketai, pakeitimai, Excel, kiekiai, normų ataskaita, 3D, GLB, OBJ, IFC, JSON; normų būsena ženkliukais | – |

- Skirtukų juosta (extnav.js) sugrupuota: **APLINKA** Sklypas · Reljefas | **IŠORĖ** Stogas · Fasadas · Inžinerija; aktyvus skirtukas – zonos spalva. Paspaudus skirtuką kitoje zonoje, juostoje ir įrankiuose persijungia zona.
- Grįžus į zoną atidaromas paskutinis jos skirtukas.
- Suderinamumas: `#steps [data-step="ext"]` = „Aplinka“ (Sklypas, kaip anksčiau), `setStep('ext')` nekeičia skirtuko; nauji `setStep('out')` / `setStep('site')` – zonos. Visi skirtukai lieka pasiekiami abiejose zonose, todėl testai ir vedlys veikia kaip anksčiau.

## 2. Ženkliukas `N.UI.badge(kind, text?, cls?)` (app/js/ui-kit.js)

| Rūšis | Klasė | Numatytas tekstas | Spalva | Kur naudojama |
|---|---|---|---|---|
| noprice | `.bdg-noprice` | Trūksta kainos | raudona | sąmatos eilutės, katalogo kortelės be kainos, medžiagos be kainos |
| assume | `.bdg-assume` | prielaida – tikslinama | pilka | preliminari kaina sąmatoje, apytikslė katalogo kaina, normų taisyklės su nepatikrintu šaltiniu |
| unchecked | `.bdg-unchecked` | Nepatikrinta | geltona | normų „Nepatikrinta“ eilutės, nepatikrinta kaina sąmatoje, „Dokumentai“ |
| shop | `.bdg-shop` | parduotuvė | mėlyna | katalogo tikros prekės, medžiagos iš parduotuvės |

Sąmatoje išlaikyta ankstesnė klasė `.est` (testai ir stiliai). Medžiagų parinkiklio `.mp-shop` (kito agento stilius) dabar kuriamas per helperį.

## 3. Dizaino žetonai (app.css `:root`)

Tarpai `--sp-1…6` (4–32 px), šriftai `--fs-xs…2xl` (11–28 px), spinduliai `--r-sm/md/lg/pill`, būsenos `--warn`, `--warn-bg`, `--bad-bg`, `--neutral-bg`, `--info-bg`, zonos `--zone-in/out/site/plan`. Esamos spalvos (`--blue`, `--acc`, `--bad`, `--good`, `--mut`, `--line`) – kaip buvo.
