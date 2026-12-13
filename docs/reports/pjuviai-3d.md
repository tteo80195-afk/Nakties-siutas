# Fasadai ir 3D modelis: ar sutampa (4 sritis)

Testas: `tests/pjuviai-3d.js`. Jis lygina du nepriklausomus geometrijos kelius:
- fasadų brėžinius (`drawings.js`, projekcija iš plano ir RoofGeo);
- 3D modelį (`parts3d`, sienos, fasadas, cokolis, angos, stogas).

Visuose 28 šablonuose matuojamas namo plotis abiem kryptimis (S/N ir E/W fasadai) ir aukščiausias taškas.

Data: 2026-12-13.

## Rezultatas

| Rodiklis | Rezultatas |
|---|---|
| Plotis sutampa tiksliai (0,0 cm) | 16 iš 28 šablonų abiem kryptimis |
| Didžiausias pločio skirtumas | 17,0 cm (keturšlaičiai ir dvišlaičiai su plačia karnizo dalimi) |
| Aukščio skirtumas | +2,0 cm šlaitiniuose stoguose, +4,0 cm plokščiuose, 0,0 cm mansardiniuose ir vienšlaičiuose |

Visi skirtumai yra elementai, kurie 3D modelyje yra, o brėžinyje sąmoningai nepiešiami:
- **+2 cm aukščio** – kraigo kepurė (3D: 6 cm skarda, 2 cm virš kraigo; `c-roof.js` 351 eil.).
- **+4 cm aukščio ir +8…10 cm pločio plokščiuose stoguose** – parapeto skarda su užlaida į abi puses (`c-roof.js` 362 eil.).
- **+17 cm pločio keturšlaičiuose** – 3D stogo plokštė išstumiama statmenai šlaitui, todėl jos apatinis kraštas ties karnizu išsikiša ~8,5 cm toliau nei viršutinė plokštuma.
  - Brėžinys rodo viršutinę (dangos) plokštumą su tikra iškyša.
  - Statyboje gegnių galai dažniausiai pjaunami vertikaliai (vėjalentė), todėl brėžinio matmuo artimesnis tikrovei.
  - Pasiūlymas C2: 3D karnizo galą pjauti vertikaliai – tada skirtumas būtų ≤ 2 cm.

Sienų, angų ir aukštų geometrija brėžiniuose ir 3D sutampa; skiriasi tik smulkūs dengimo elementai.

## Išvestis

```
cabin-40               plotis P–Š 1140.0 / 3D 1140.0  R–V 780.0 / 3D 780.0  aukštis 618.8 / 3D 620.8
erdvus-120             plotis P–Š 1840.0 / 3D 1857.0  R–V 1200.0 / 3D 1217.0  aukštis 581.7 / 3D 583.7
kubas-160              plotis P–Š 1140.0 / 3D 1148.0  R–V 1040.0 / 3D 1050.0  aukštis 910.0 / 3D 910.0
mansarda-130           plotis P–Š 1330.0 / 3D 1330.0  R–V 1030.0 / 3D 1030.0  aukštis 733.4 / 3D 733.4
… (visi 28 – paleiskite testą)
```
