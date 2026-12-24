# Nauji namai 37–44 – spragos

NAUJI NAMAI (OPUS-PATARĖJAS), 2026-12-24. Aprašai `namai/37…44`, generatorius `tests/nauji-namai.js`.
37–42 kopijuoti ant d11954fa, 43–44 ir visi galutiniai kadrai – ant 2eeab4a1 (su P konsolės pataisa).
Adresatai: **P / IŠORĖ / EKRANAS / APDAILA**, matuoklio klaidos – **KOKYBĖ**.

## Rezultatai

„Kopija“ – `tools/aruodas-kopija.js` (tikslūs / visi bandyti elementai). „Matuoklis“ – oficialus KOKYBĖS, riba 95 %.
„Akimis“ – mano vertinimas iš galutinių kadrų `kadrai/<id>-v1…v3.jpg`.

| Namas | Kopija | Veiksmų | Matuoklis | Akimis |
|---|---|---|---|---|
| 37 kabantis kubas | 66/67 | 279 | 88,4 % ✗ | panašus; balti apvadai ant medžio, antstatas irgi medinis |
| 38 dvaras su oficinomis | 120/120 | 386 | 91,9 % ✗ | tūriai ir stogai geri; portikas – 2 plonos kolonos vietoj 6 |
| 39 dvaras su mansarda | 73/74 | 316 | 95,6 % ✓ | **stogas sugadintas**, kol nepataisytas lūžio aukštis (1) |
| 40 perstumti kubai | 52/52 | 213 | 86,4 % ✗ | tikslus |
| 41 kubas šlaite | 42/42 | 146 | 91,0 % ✗ | **blogas**: stiklinis cokolinis aukštas nematomas (2) |
| 42 pakopinės terasos | 63/63 | 259 | 86,5 % ✗ | tikslus |
| 43 du barnhouse | 40/40 | 147 | 100 % ✓ | tūriai geri; nėra falco ant sienų, frontone kryželiai |
| 44 vila su bokšteliu | 75/78 | 290 | 97,9 % ✓ | **blogas**: vila be šlaitinio stogo, balkonas ant bokštelio (3, 4) |

**Svarbiausia: skaičiai su vaizdu nesutampa į abi puses.** 41 „42/42“, o pusės namo nesimato; 39 „95,6 % ✓“ su sienomis virš stogo; 44 „97,9 % ✓“ be vilos stogo; 40 atrodo tiksliai, o gauna 86,4 %.
Kopijuotojas tyliai praleidžia ypatybes, kurių nemoka (konsolė, fasadas aukštui, pravažiavimas, parapetas, danga) – jų nėra net tarp „nebandyta“. Todėl jas tikrina `tests/nauji-namai-ypatybes.js`.

## Spragos pagal svarbą

| Nr. | Namai | Kas negerai | Kam | Įrodymas / siūlymas |
|---|---|---|---|---|
| 1 | 39, 14 | Mansarda su sienele 0 cm: vidinės sienos kyšo pro stogą (144 taškai iš 3276; 14 name 63 iš 1292) | **IŠORĖ** (su P) | `attic.js` 117, 155–163 eil. sienas karpo pagal savo lūžio aukštį ir fiksuotus 72°/18°, o `c-roof.js:1457` stogą piešia pagal varianto `mansard.h1` = 2 m. Be `h1` – 0 taškų (70°/25°). Abu turi imti tą patį `h1`, `low`, `up`. Laikina išeitis sąsajoje: „Apatinio šlaito aukštis“ = 0 (lieka 8 iš 3100) |
| 2 | 41 | Rūsys su išėjimu mažesnis už 1 a.: po konsole tamsus cokolis nuleidžiamas iki žemės ir uždengia visas 3 cokolinio aukšto angas (100 %) | **P** | dalis `found/skirt`, `parts3d/i-site.js:551`, 180 cm prieš angą. Cokolis turi eiti apatinio aukšto kontūru |
| 3 | 44 | Kai viršuje tik bokštelis, stogo likusiam namui sąsaja uždėti neleidžia: 110 m² lieka plokšti. **Neįmanoma** | **IŠORĖ** | mygtukas `data-act="lower"` rodomas tik pažymėjus `main` (`isore-skydelis.js:138`), o 3D pažymi `exp1` arba piramidę. Pati funkcija `coverLower(p,'hip')` čia veikia teisingai. Rodyti mygtuką ir pažymėjus `exp*`; leisti savą nuolydį (dabar 25°, reikia 40°) |
| 4 | 44 | Balkonas dedamas ant viršutinio aukšto (3 a. bokštelis vietoj 2 a. šiaurės), nuokrypis 11,7 m; programa dar prideda neprašytas duris 160×230 | **IŠORĖ** | tikslūs laukai pasiekiami tik pažymėjus stogą 3D; čia pažymėti nepavyko. Aukšto pasirinkimas – prie pat „Pridėti balkoną“ |
| 5 | 37 | Fasadas skiriamas tik „1 a.“ ir „visi viršutiniai“ – 2 a. termomediena, o antstatas tinkuotas neįmanoma | **IŠORĖ** | `core/facade.js:67` `levelMat` – vienas `upper` visiems aukštams nuo 2 a. |
| 6 | 37 | Mediniam fasadui savaime uždedami balti langų apvadai; „Be apvadų“ jų nenuima (iš kodo, mygtuko nespaudžiau) | **APDAILA** | `core/facade.js:1173` `trimOf`; `isore-skydelis.js:531` mygtukas tik ištrina `winTrim`, tad vėl įsijungia automatiniai balti |
| 7 | 37 | Baltos kampinės juostos ant medinio fasado; išjungimo sąsajoje neradau | **APDAILA** | `exterior.cornerBoards = false` yra tik kode |
| 8 | 38, 39 | Portikas: kopijuotojas deda prieangį su 2 plonomis kolonomis ir rašo „ok“, nors norėta 6 (38) ir 4 (39). Kolonų skaičiaus lauko nėra | **IŠORĖ** | geresnis pakaitalas jau yra: kolonada „Doriškos su frontonu“ ant 38 namo 900×300 cm piešia 4 storas kolonas su frontonu (bandyta projekto duomenyse, ne mygtuku). Trūksta kolonų skaičiaus: `core/isore-arch.js:149`, variante `n` fiksuotas. Paleidiklyje portiką rinktis `colonnade`, ne `porch` |
| 9 | 39 | Mansarda virš 1 a. prasideda ne nuo perdangos: lieka balta sienos juosta (akimis ~0,8 m) | **P** (su IŠORE) | sienelė 0, bet išorinė siena pakyla iki šlaito; kadras `39-…-v1.jpg` |
| 10 | 41 | Konsolės apačia virš rūsio – plikas betonas | **P** | spindulys iš apačios randa `found/slab`; 10961e11 pataisė tik aukštus nuo 2 a. (37 ir 40 – jau `facade/soffit`) |
| 11 | 43 | Programa pati prideda 70×70 frontono langelius, iš lauko matosi tik juodas kryželis; išjungimo sąsajoje neradau | **IŠORĖ** | `core/facade.js:1179` `gableWindows`, `exterior.gableWin = 'none'` tik kode |
| 12 | 43 | „Stiklinti frontonai“ – vienas jungiklis visiems 4 frontonams; reikia tik šiaurinio | **IŠORĖ** | `roofui.js:331` |
| 13 | 43 | Falcuota stogo danga ant sienų negalima; artimiausia – `fac-metal-anth` | **APDAILA** | fasado sąraše tik `fac-metal-anth`, `fac-metal-corten` |
| 14 | 37 | HST 200×250 virsta tipu „tall“ | **APDAILA** | vienintelis netikslus 37 namo elementas |
| 15 | 37 | „Be apdailos“ kambario būsenos nėra (antstatas) | **APDAILA** | jau koordinatoriaus sąraše |
| 16 | 37–44 | Daug veiksmų: 146–386 namui, vidutiniškai 255 | **EKRANAS** | daugiausia – angų dydžiai po vieną; reikia „kopijuoti langą / pritaikyti visiems pažymėtiems“ |
| 17 | 40 | Įvažiavimas nutiesiamas prie svetainės, o ne prie garažo ar pravažiavimo | **P** | kadras `40-…-v1.jpg`; sklypo įvažiavimo aprašas nenurodė, tai programos numatytasis kelias |

## KOKYBEI – matuoklis

1. **Stiklinis turėklas laikomas kliūtimi.** 40 namo 2 a. langas „uždengtas 40 %“: visi 10 spindulių pataiko į skaidrų turėklą (nepermatomumas 0,28). Toks pat zondas ir `kritika-langai-matomi.js`. Pataisa: skaidrių paviršių neskaičiuoti.
2. **Tikrinama tik 90 cm prieš langą**, todėl 41 namo cokolis už 180 cm nepastebėtas. `nauji-namai-ypatybes.js` tikrina 3 m.
3. **U ir L formos terasos** (37, 42): tikrinamas kontūro centras, o jis patenka į antstatą → „uždengta kambariu“ (`kokybe-aruodo-kopija.js:214`).
4. **Plokščio stogo karnizas**: lyginama paslėpta numatytoji 50 cm reikšmė, nors plokščiam stogui tokio lauko sąsajoje nėra (37, 40, 41, 42).
5. **Laiptai**: matuoklis padeda 11–40 cm greta (37–42), kopijuotojas tuos pačius – iki 10 cm.
6. **38 vakarų oficina** nupiešta 5,6 m ne vietoje, todėl krinta ir 5 jos angos; kopijuotojas ją padėjo tiksliai. Priežasties neieškojau.
7. **39 mansarda**: „nuolydis ?°“ – laukai `#f-mlow`, `#f-mup`, `#f-mh1` yra, bet nenaudojami.
8. **Kambariai 10 cm netikslūs** (37 – keturi, 42 – trys), kopijuotojas tuos pačius nupiešia tiksliai. Priežasties neieškojau.
9. **Stogo klaida sveria per mažai**: 44 name 90 % ploto po plokščiu stogu vietoj keturšlaičio, o tai tik 5 blogi paspaudimai iš 234.
10. Sienų virš stogo netikrina niekas – spinduliai iš viršaus kas 25 cm tai pagauna.

## Kaip pakartoti

```bash
node tests/nauji-namai.js
```

```bash
AK_V=1 node tools/aruodas-kopija.js 37,38
```

```bash
node tests/nauji-namai-ypatybes.js 37-kabantis-kubas
```

```bash
node tests/nauji-namai-matas.js 37-kabantis-kubas
```
