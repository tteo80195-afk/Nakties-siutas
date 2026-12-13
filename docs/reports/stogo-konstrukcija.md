# CED-11 Stogo konstrukcija ir kiekiai – patikra rankiniu skaičiavimu

Data: 2026-12-13. Modulis: `app/js/roofgeo.js` (`N.RoofGeo.structure`, `rafterSec`), skydelis ir gegnių planas `app/js/roofui.js`, sąmata `app/js/estimate.js`, kainos `app/js/prices.js` (STK-01…04).
Testai: `scratchpad/c2struct.js` (programa), `scratchpad/handcalc.py` (rankinis uždaros formos skaičiavimas), rezultatai `scratchpad/c2out4/struct.json`.

## Ką skaičiuoja programa

Skaičiuojama iš tų pačių RoofGeo šlaitų, iš kurių braižomas 3D, stogo planas ir skaičiuojamas plotas. Tai pagrindinis stogas ir atskiri šlaitiniai stogai (garažas, priestatas), įskaitant skirtingus nuolydžius kiekvienam kraštui.

1. **Gegnės** eina šlaito kryptimi (nuo karnizo iki kraigo, briaunos ar slėnio).
   - Žingsnis – `p.roof.rafterStep`: 60 / 70 / 80 / 90 cm, numatyta 80. Skydelyje – mygtukai „kas 60 cm“ ir t. t.
   - Gegnės išdėstomos matomoje šlaito dalyje išilgai karnizo nuo krašto iki krašto tolygiai: n = ⌈L / žingsnis⌉ tarpų, n + 1 gegnė.
   - Trumpesnės nei 30 cm (plane) neskaičiuojamos. Tai valminio šlaito viršūnės ir slėnio gale esančios gegnės.
   - Matoma dalis – ta, kurios neuždengia kitas to paties stogo šlaitas (pvz., L formos sparno stogas po pagrindiniu slėnyje). Žemesnis atskiras stogas po aukštesnio karnizu lieka (jis fiziškai yra).
   - Gegnės ilgis = matomas plano ilgis / cos(nuolydis).
2. **Skerspjūvis** – iš lentelės pagal didžiausią horizontalų tarpatramį be karnizo (C24, LT sniego apkrova).
   - Tarpatramis perskaičiuojamas 80 cm žingsniui: L80 = L · √(žingsnis / 80).
   - Lentelė: iki 3,0 m – 50×150, iki 4,0 m – 50×175, iki 4,8 m – 50×200, iki 5,6 m – 63×200, iki 6,4 m – 75×225, daugiau – 75×250. Nuo 6,4 m rodoma „reikalinga tarpinė atrama“.
   - Tai įvertinimas, ne konstrukcinis skaičiavimas – TODO-patikrinti su konstruktoriumi.
3. **Briaunos ir slėniai** – atskiri elementai, kurių skerspjūvis viena pakopa didesnis (+25 mm plotis ir aukštis, pvz., 88×225). Ilgis – tikrasis 3D ilgis iš modelio linijų.
4. **Lotos** 25×50 kas 33 cm (čerpėms) arba kas 35 cm (skardai): m = stogo plotas / žingsnis.
5. **Kontrlotos** 25×50 ant kiekvienos gegnės: m = gegnių ilgių suma.
6. **Difuzinė plėvelė**: m² = stogo plotas × 1,10 (10 % užlaidos).
7. **Danga**: čerpės ~10,5 vnt/m² (rodoma eilutės pavadinime) arba skardos m² × 1,07.
8. **Kraigo vėdinimas**: m = kraigai + briaunos (vėdinama juosta, kaina STD-21).

**Sąmatoje**, pakartotinai naudojant esamas kainas, kur jos yra (danga STD-01…05, kraigai STD-21, slėniai STD-20):

- STK-01 „Stogo mediena C24“, m³ – gegnės ir briaunų bei slėnių sijos. Pavadinime: skerspjūvis, žingsnis, gegnių skaičius ir ilgis.
- STK-02 lotos (m), STK-03 kontrlotos (m), STK-04 difuzinė plėvelė (m²).
- Bendroje eilutėje „Stogo konstrukcija – …“ (STO-01/02/03) lieka 75 % kainos: murlotai, garo izoliacija, tvirtinimai, montavimas. Prielaida, kad išskaidytos medžiagos sudaro apie 25 % STO kainos, pažymėta TODO-patikrinti. Pvz., keturšlaičio sąmata sumažėjo apie 1 900 €.

## Patikra: gegnių skaičius ir medienos tūris (3 šablonai, žingsnis 80 cm)

Rankinis skaičiavimas (`handcalc.py`) remiasi uždaromis formulėmis iš sienų matmenų, sienos storio 40 cm, karnizo ir 30° nuolydžio. Jis nenaudoja programos geometrijos.

**Dvišlaitis „Šeimos namas“** (seimos-100): sienų ašys 15,00 × 9,60 m, karnizas 60 cm.

- Karnizas L = 15,00 + 0,40 + 2 · 0,60 = 16,60 m.
- Šlaito gylis D = (9,60 + 0,40) / 2 + 0,60 = 5,60 m.
- Gegnių viename šlaite: ⌈16,60 / 0,80⌉ + 1 = 22, abiejuose – 44.
- Gegnės ilgis 5,60 / cos 30° = 6,466 m, iš viso 284,52 m.
- Tarpatramis 5,00 m → 63×200, tūris 284,52 · 0,063 · 0,200 = **3,585 m³**.

**Keturšlaitis „Klasikinis keturšlaitis“** (keturslaitis-140): 18,00 × 10,80 m, karnizas 60 cm.

- Ilgieji šlaitai – trapecijos: L = 19,60 m, D = 6,20 m, gegnė xₖ = 0,784 · k, plano ilgis min(xₖ; 6,20; 19,60 − xₖ). Tai 24 gegnės, 105,90 m plane.
- Galiniai šlaitai – trikampiai: L = 12,40 m, ilgis min(xₖ; 12,40 − xₖ). Tai 15 gegnių, 49,60 m plane.
- Briaunos: 4 · √((6,20·√2)² + (6,20·tg 30°)²) = 4 · 9,471 = 37,88 m, skerspjūvis 88×225.

**L formos „L formos namas“** (l-150): pagrindinis 18,40 × 10,00 m ir sparnas 5,80 × 4,20 m, karnizas 40 cm.

- Šiaurinis šlaitas – kaip dvišlaičio: 26 gegnės po 5,60 m plane.
- Pietinis šlaitas virš sparno slėnio dalyje uždengtas: matoma 5,60 − w(x), kur w – atstumas iki artimiausio sparno karnizo.
- Sparno šlaitai: matoma dalis nuo slėnio pėdos ties kraigu (y = 7,10 m) iki galo (14,80 m), ilgis min(3,50; atstumas nuo slėnio). Kiekviename – 10 gegnių.
- Slėniai: 2 · √((3,50·√2)² + (3,50·tg 30°)²) = 10,69 m.

| Šablonas | Gegnės rankiniu | Gegnės programa | Δ | Gegnių ilgis rankiniu, m | programa, m | Mediena rankiniu, m³ | programa, m³ | Δ m³ |
|---|---|---|---|---|---|---|---|---|
| seimos-100 (dvišlaitis) | 44 | 44 | 0,0 % | 284,52 | 284,52 | 3,585 | 3,585 | 0,00 % |
| keturslaitis-140 (keturšlaitis) | 78 | 78 | 0,0 % | 359,12 | 359,31 | 5,275 | 5,277 | +0,05 % |
| l-150 (L dvišlaitis) | 72 | 72 | 0,0 % | 384,68 | 385,44 | 5,059 | 5,068 | +0,19 % |

Visi trys – gerokai mažiau nei leistini ±2 %. Mažas skirtumas atsiranda, nes programa matomą dalį randa 10 cm žingsniu.

**Kiti kiekiai (programa):**

| Šablonas | Skerspjūvis | Tarpatramis | Lotos, m | Kontrlotos, m | Plėvelė, m² | Danga | Kraigo vėdinimas, m |
|---|---|---|---|---|---|---|---|
| seimos-100 | 63×200 | 5,00 m | 651 | 285 | 236,2 | ~2 255 čerpių | 16,6 |
| keturslaitis-140 | 63×200 (briaunos 88×225) | 5,60 m | 850 | 359 | 308,7 | ~2 947 čerpių | 45,1 |
| l-150 | 63×200 (slėniai 88×225) | 5,20 m | 829 | 385 | 319,1 | skarda 310,4 m² | 27,3 |
| barn-90 | 50×200 | 4,05 m | 573 | 263 | 220,5 | skarda | 17,5 |

## Gegnių išdėstymo planas

3 žingsnyje „Išorė“ → „Stogo konstrukcija“ → „Rodyti gegnių išdėstymą plane“: plane nubraižomos visos gegnės, o briaunų ir slėnių sijos – storesne linija (`scratchpad/c2out4/s1-rafters-l150.png`, `s2-rafters-hip.png`). Atskiro brėžinio lapo nėra – jį reikėtų pridėti `drawings.js` (agento A failas).

## Kraštų valdymas kitiems stogo tipams (3 punktas)

- **Barnhouse** dabar skaičiuojamas tuo pačiu RoofGeo modeliu: nuolydis ≥ 40°, karnizas 5 cm, plonas 10 cm paketas, apačia – kaip fasado lenta.
  - Galuose visada frontonai.
  - Šoniniam kraštui galima nustatyti savą nuolydį – nesimetriškas barnhouse (`s3-barn.png`, `s4-barn-asym-3d.png`).
  - Gegnės ir kiekiai skaičiuojami taip pat.
- **Drugelio (V)** ir **mansardinis** stogai – skydelyje paaiškinta, kodėl kraštų keisti negalima (`s5-butterfly-why.png`):
  - drugelio galuose šlaitas nuvestų vandenį į sieną;
  - mansardos laužtę valdo palėpės nustatymai (agento B `attic.js`).
  - Šiems tipams gegnės atskirai neišskaidomos, lieka bendra „Stogo konstrukcija“ eilutė.
