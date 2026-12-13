# CED-02 Reljefo formavimas – patikra rankiniu skaičiavimu

Data: 2026-12-13. Moduliai: `app/js/terrain.js` (`N.Terrain.ground`, `retainingWalls`, `wallSummary`, `earthworks`, `foundation`), skydelis ir planas `app/js/siteui.js`, 3D `parts3d/c-roof.js` (`buildTerrain`, atraminės sienelės `buildSite`), sąmata `app/js/estimate.js`.
Testas: `scratchpad/c2relief.js` (3 atvejai), ekrano nuotraukos – `scratchpad/c2out4/r*.png`.

## Ką galima daryti

1. **Lyginta zona (terasa kieme).** Pažymėkite lauko zoną (veją, trinkeles, žvyrą, terasą) ir 3 žingsnio skydelyje „Reljefas zonoje“ spauskite „Lyginti“. Tada nurodykite lygį (m nuo ±0,00) arba spauskite ±10 / ±30 cm, „Prie namo (−0,15)“. Zonoje žemė horizontali (`room.grade`, cm).
2. **Atraminės sienelės automatiškai.** Kur aukščių skirtumas zonos krašte arba namo aikštelės krašte didesnis nei **30 cm**, statoma g/b sienelė. Jos storis – aukštesnėje (laikomo grunto) pusėje; ji matoma 3D ir plane. Kur skirtumas ≤ 30 cm, kraštas išlyginamas šlaitu (60 cm + 1,6 × skirtumas).
   - Alternatyva „Šlaitai, sienelės tik > 1 m“ (`site.talus`) – senoji elgsena.
   - Skydelyje rodoma sienelių suvestinė: ilgis, didžiausias ir vidutinis aukštis, plotas ir kaina (PAM-08 už m², su 30 cm pagrindu). Kiekvienos zonos skydelyje – tos zonos sienelės.
3. **Pakopiniai pamatai.** Kai natūrali žemė po namu skiriasi daugiau nei **50 cm** ir pamatai juostiniai (arba rūsio), pado gylis seka žemę pakopomis po 30 cm. Kiekviena pakopa ne trumpesnė nei 1 m, o gretimų pakopų skirtumas ne didesnis nei 30 cm.
4. **Įšalo taisyklė.** Pamato padas visada ne aukščiau nei įšalo gylis Hf žemiau žemiausio gretimo žemės paviršiaus (žemė matuojama 30 cm už išorinės sienos).
   - Hf parenkamas 1,0 / 1,1 / 1,2 m (numatyta 1,2 m).
   - Šaltinis taisyklės tekste: *LT įšalo gylis 1,0–1,2 m (RSN 156-94 „Statybinė klimatologija“; pado gylis – LST EN 1997-1, 6.4 p.) – TODO-patikrinti*.
   - Šiltintai plokštei taikoma įšalo apsauga XPS sparnu (LST EN ISO 13793 – TODO-patikrinti), o šlaite > 50 cm rodomas įspėjimas.
   - Poliai (~4,5 m) taisyklę tenkina visada.
   - Skydelyje „Pamatai ir įšalas“ rodoma pamatų išklotinė aplink namą: žemė prie sienų, įšalo riba ir pado pakopos.
5. **Žemės balansas.** Skaičiuojama iškasa, užpylimas, išvežti arba atvežti m³; kiekvienai zonai – atskirai.
   - Zonos integruojamos tiksliai (10 cm tinklelis zonos viduje), likusi dalis (aikštelė, perėjimai) – 25 cm tinkleliu.
   - Sąmatoje: PAM-04 (iškasa), PAR-06 (užpylimas), PAM-08 (sienelės). Pamatų gilinimui – papildoma PAM-01 eilutė, kurios koeficientas = vidutinis pagilinimas / 130 cm.

## 1 atvejis – lygus sklypas, pakelta veja ir nuleistas kiemelis

Šablonas „Šeimos namas“ (seimos-100), sklypas lygus (−0,45).

| Zona | Forma | Lygis | Skirtumas | Rankiniu | Programa | Δ |
|---|---|---|---|---|---|---|
| Pakelta veja | stačiakampis 6,00 × 4,20 m | ±0,00 | +45 cm | užpylimas 6,0 · 4,2 · 0,45 = **11,34 m³** | 11,34 m³ | 0,0 % |
| Nuleistas kiemelis | stačiusis trikampis 7,00 × 5,00 m | −1,05 | −60 cm | iškasa ½ · 7,0 · 5,0 · 0,60 = **10,50 m³** | 10,47 m³ | −0,3 % |

- Aikštelė prie namo lygiame sklype nesikeičia: programa 0,00 m³, rankiniu taip pat 0.
- Atraminės sienelės (abu skirtumai > 30 cm, todėl visais kraštais):
  - rankiniu – vejos perimetras 2 · (6,0 + 4,2) = 20,4 m, plius trikampio 7,0 + 5,0 + √(7,0² + 5,0²) = 20,60 m, iš viso **41,00 m**;
  - programa – 41,00 m;
  - vejos sienelės 20,4 m × 0,45 m (programos skydelyje: „20,4 m, iki 0,45 m“).

## 2 atvejis – tikslus 10 % šlaitas, išlyginta kiemo terasa (iškasa ir užpylimas)

- **Sklypas:** 9 aukščio taškai tiksliai plokštumoje z = A − 0,1·x (kritimas 10 % x kryptimi), todėl natūrali žemė tiesinė.
- **Zona:** stačiakampis x = 80…880 cm, y – 5,00 m pločio (plotas 40 m²), lygis g = −0,28.
- **Natūrali žemė lygi zonos lygiui** ties x_g = 580 cm.

| Dydis | Rankiniu (prizmės – trikampiai pjūviai) | Programa | Δ |
|---|---|---|---|
| Iškasa (x = 80…580) | ½ · 0,10 · 5,00² m · 5,00 m = **6,25 m³** | 6,25 m³ | 0,0 % |
| Užpylimas (x = 580…880) | ½ · 0,10 · 3,00² m · 5,00 m = **2,25 m³** | 2,25 m³ | 0,0 % |

- Iš viso sklype (su namo aikštele šlaite): iškasa 18,28 m³, užpylimas 2,65 m³.
  - Aikštelės dalis su perėjimais rankiniu tiksliai nesuskaičiuojama: 12,03 / 0,40 m³.
- Sienelės atsiranda tik ten, kur zonos krašte skirtumas > 30 cm. Tai aukštutinis ir žemutinis galai ir šonų dalys; ties x_g kraštas lieka šlaitu (žr. `r2-slope-zone-3d.png`).

## 3 atvejis – pakopiniai pamatai šlaite 20 %

Šablonas „Šeimos namas“, reljefas „Šlaitas 20 %“, juostiniai pamatai, Hf = 1,2 m.

- Natūrali žemė po namu skiriasi 1,92 m (> 0,5 m), todėl pamatai pakopiniai.
- Pado altitudė nuo −1,50 (aukštutinė pusė: aikštelė −0,15 → −0,15 − 1,20 = −1,35, standartinis padas −1,50 gilesnis) iki −3,00.
  - Žemutinėje pusėje žemė prie sienos −1,52, todėl reikia −2,72; pakopomis po 30 cm tai yra −3,00.
- Pakopų: 10 (po 5 abiejuose šonuose), visos taisyklės vietos tenkinamos (✓).
- Betono: 48,7 m³ pakopiniams. Jei visas padas būtų giliausiame lygyje −3,00, reikėtų 65,4 m³ (sutaupoma 16,7 m³). Standartinių pamatų lygiame sklype – 35,9 m³.
- Sąmatoje: „Pakopiniai pamatai (10 pakopų) iki įšalo gylio 1,2 m – vid. +65 cm“ (PAM-01 × 0,50) ir atraminės sienelės aplink aikštelę 24,2 m.
- Su „Šlaitai, sienelės tik > 1 m“ sienelių šiame sklype nebelieka (0 m).
- Šiltinta plokštė tame pačiame šlaite rodo įspėjimą: „Žemė po namu skiriasi 1,92 m – plokštei reikės aukšto užpylimo…“.

## Ekrano nuotraukos (`scratchpad/c2out4/`)

- `r1-zone-panel.png` – zonos skydelis: lygis, ±10/30 cm, užpylimas 11,3 m³, sienelės 20,4 m iki 0,45 m ir 1 989 €; plane – lygio žymė ▽ ±0,00.
- `r1-zones-3d.png` – pakelta veja su atraminėmis sienelėmis.
- `r1-site-panel.png`, `r3-foundation-panel.png` – „Reljefo formavimas“ ir „Pamatai ir įšalas“ su išklotine.
- `r2-slope-zone-3d.png` – išlyginta terasa šlaite: sienelės tik ten, kur skirtumas > 30 cm.
- `r3-slope20-3d.png` – namas šlaite 20 %.

## Ribos

- Pakopiniai pamatai skaičiuojami ir įkainojami, bet pjūvio brėžinys (`drawings.js`, agento A) dar rodo vieną pado lygį −1,500. 3D pamatų pakopų nerodo (matomas tik cokolis).
- Zonos krašto langelis, kurį kerta dvi kraštinės (kampas), 3D trianguliuojamas be laipto – tai paslepia sienelė.
- Įšalo gylis nemažinamas šildomam pastatui (konservatyviai) – TODO-patikrinti su konstruktoriumi.
