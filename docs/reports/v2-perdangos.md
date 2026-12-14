# V2-E5 – perdangos kaip objektai, sijos ir kolonos 3D ir žiniaraštyje (agentas S1)

Tęsinys po T34 (žr. `t34-tarpatramis.md`). Testas: `node tests/v2-perdangos.js` – **11/11** (įtrauktas į `tests/check.sh`).

## 1. Perdangų kiekiai (D.slabs) ir sąmata

`N.Core.Structure.slabsD(p)` / `derive(p).slabs` (core/structure.js; `D.slabs` core/derive.js skaito iš čia):
`{ id, kind: mid|top|roof|part, li, code (PER-01|PER-02), area (m² iki sienų ašių, core/areas.js), tMm, concrete m³, rebarKg, timberM3, maxSpan, limit, ok, bays }`.

- **mid** – tarpaukštinė ir virš rūsio: sąmatos eilutės tokios pat kaip iki šiol (kodas, kiekis, pavadinimas, sub, pagrindimas);
- **top** – viršutinio aukšto lubų perdanga po šlaitiniu stogu (be pastogės) – iki šiol brėžta pjūviuose ir mazge M-6, bet sąmatoje jos nebuvo;
- **roof** – plokščio stogo g/b plokštė (visada PER-01, žiniaraštyje – monolitas: betonas, armatūra, klojiniai);
- **part** – žemesnio aukšto dalis be aukštesnio aukšto (plotas = žemesnio − aukštesnio aukšto plotas);
- pastogės lubos (sąvaržos) – stogo kainoje, perdangos eilutės nėra (mansarda-130, klasika-mansarda, barn-15 – be pokyčio).

Eilutės – `N.Core.Structure.slabLines(p, add, B)`, kviečiama iš `core/takeoff.js` shell() (suderinta su S5); kaina – per PriceBook (`add`). Koeficientai – `slab.qty` lentelėje `lt-konstrukcijos.json` (kanalinės plokštės: betono dalis 55 %, armatūra 2,5 kg/m²; monolitas 90 kg/m³; PER-02 – 0,025 m³/m²; visi TODO-patikrinti).

Naujos eilutės šablonuose (įrašyta `docs/golden-changes.md`, 26 eilutės „V2-E5 (S1)“; `--write` nedaryta – koordinatorius perrašo bazę):

| Šablonas | Nauja perdangos eilutė | Kaina |
|---|---|---|
| cabin-40 | lubos virš 1 aukšto (po stogu) PER-01 64 m² | +4 800 € |
| jaukus-80 | lubos virš 1 aukšto (po stogu) PER-01 116,2 m² | +8 715 € |
| seimos-100 | lubos virš 1 aukšto (po stogu) PER-01 144 m² | +10 800 € |
| su-garazu-120 | lubos virš 1 aukšto (po stogu) PER-01 161,9 m² | +12 143 € |
| erdvus-120 | lubos virš 1 aukšto (po stogu) PER-01 174,7 m² | +13 103 € |
| l-150 | lubos virš 1 aukšto (po stogu) PER-01 208,4 m² | +15 630 € |
| su-garazu-180 | lubos virš 1 aukšto (po stogu) PER-01 274,9 m² | +20 618 € |
| atriumas-170 | plokščio stogo plokštė virš 1 aukšto PER-01 244,1 m² | +18 308 € |
| barn-90 | lubos virš 1 aukšto (po stogu) PER-01 129,2 m² | +9 690 € |
| barn-15 | — | — |
| mansarda-130 | — | — |
| klasika-mansarda | — | — |
| kubas-160 | plokščio stogo plokštė virš 2 aukšto PER-01 110 m² | +8 250 € |
| dviaukstis-terasa | 1 aukšto dalis be aukštesnio aukšto PER-01 60 m²; lubos virš 2 aukšto (po stogu) PER-01 86 m² | +10 950 € |
| su-rusiu | lubos virš 1 aukšto (po stogu) PER-01 169,6 m² | +12 720 € |
| miesto-3 | plokščio stogo plokštė virš 3 aukšto PER-01 88,2 m² | +6 615 € |
| dvibutis | lubos virš 2 aukšto (po stogu) PER-01 180 m² | +13 500 € |
| vila-220 | 1 aukšto dalis be aukštesnio aukšto PER-01 43,4 m²; plokščio stogo plokštė virš 2 aukšto PER-01 187 m² | +17 280 € |
| keturslaitis-140 | lubos virš 1 aukšto (po stogu) PER-01 194,4 m² | +14 580 € |
| drugelis-110 | lubos virš 1 aukšto (po stogu) PER-01 150,4 m² | +11 280 € |
| vienslaitis-100 | lubos virš 1 aukšto (po stogu) PER-01 141 m² | +10 575 € |
| zalias-130 | plokščio stogo plokštė virš 1 aukšto PER-01 172 m² | +12 900 € |
| skandinaviskas-120 | lubos virš 1 aukšto (po stogu) PER-01 182,6 m² | +13 695 € |
| dviaukstis-180 | 1 aukšto dalis be aukštesnio aukšto PER-01 25,6 m²; lubos virš 2 aukšto (po stogu) PER-01 148,4 m² | +13 050 € |
| kompaktiskas-110 | lubos virš 2 aukšto (po stogu) PER-01 82,6 m² | +6 195 € |
| sodyba-pirtis | lubos virš 1 aukšto (po stogu) PER-01 166,6 m² | +12 495 € |
| su-kabinetu-garazu | 1 aukšto dalis be aukštesnio aukšto PER-01 39,7 m²; lubos virš 2 aukšto (po stogu) PER-01 162,2 m² | +15 143 € |
| mini-barn-60 | lubos virš 1 aukšto (po stogu) PER-01 88,2 m² | +6 615 € |
| pusantro-160 | 1 aukšto dalis be aukštesnio aukšto PER-01 24,8 m² | +1 860 € |

## 2. Sijos ir kolonos 3D ir medžiagų žiniaraštyje

- 3D: `parts3d/b2-struct.js` (`buildSupports`, kviečiama iš `e-view.js`; `view3d.js` perkurtas): sija – po perdanga (profilio aukštis ir plotis iš lentelės), kolona – nuo grindų iki sijos apačios; plienas – metalas, GL24h – mediena. Testas: 1 sija ir 3 kolonos → `last3d` {beams: 1, cols: 3}, scenoje tinkleliai `part: 'beam' | 'column'`.
- Žiniaraštis (`quantities.js`): SIJ-01 → plieninis profilis HEB kg (61,3 kg/m × profilio daugiklis), plokštelės ir varžtai; SIJ-02 → GL24h m³; KOL-01 → vamzdis □100×100×5 2,9 m, padas, inkarai, padinio pamato betonas ir armatūra. Testas: HEB 1 017,6 kg = Σ ilgis × kg/m.

## 3. Generatorius: „Laikanti siena be atramos apačioje“

`N.Core.Structure.auto` po tarpatramio pataisymų taiso ir `str-offset`: (i) žemesnio aukšto pertvara toje pačioje linijoje (≤ 10 cm) → laikanti (su tąsa žemyn); (ii) kitaip – sija (-os) po viršutine siena tarp laikančių sienų (perduodančioji sija – profilis parenkamas 1,15 × tarpatramiui); (iii) arba sija su kolonomis. GRK-14 patikroje (structcheck.js 3 dalis) sija po siena laikoma atrama.
4 dviejų aukštų programos × 3: 12/12 variantų be `str-offset` ir be `str-span` (be auto – `str-offset` 11 variantų).

## Kiti testai

v2-takeoff 6/6, v2-derive 7/7, core.node 6/6, t34-tarpatramis 22/22, konstrukcijos 14/14, kiekiu-pagrindimas 9/9, pamatai-laikancios 30/30.
`generatorius.js` – 20/22: (a) biudžeto patikra (8 ir 19 programos): su viršutinio aukšto perdanga pigiausias 100–102 m² vieno aukšto variantas kainuoja 194 750 € (19 programa, biudžetas 190 000) ir 197 089 € (8 programa, 200 000 – telpa tik jis, bet su atsarga ne) – biudžetų reikšmes teste reikia peržiūrėti (koordinatoriaus sprendimas); (b) laiko riba 8 s viršyta esant apkrovai 34 (lygiagretūs agentai).

## Atviri klausimai

- Biudžeto ribos generatoriaus teste (žr. aukščiau).
- `part` perdangos tipas: priestato ar atviros dalies stogui naudojamas projekto perdangos tipas (plokščiam pagrindiniam stogui – PER-01); atskirų stogo dalių tipas (šlaitinis / plokščias) dar neskiriamas.
- Sijos 3D neparenkamos pele (pick) – rodomos, sąmatoje ir brėžiniuose.
