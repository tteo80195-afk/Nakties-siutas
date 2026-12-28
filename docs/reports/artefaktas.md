# Paskelbtas artefaktas ir kodas (2026-12-28, KOKYBĖ)

**Paskelbtoje versijoje `1798459105-7f31` katalogas pasenęs: trūksta 1 661 įrašo iš 5 877 (28 %).** Ne `4d06d2d6` regresija – šie duomenys kode vienodi nuo 3c80.

Palyginta: artefakto failų sąrašas (336 failai, maišos) su `tools/surinkti.js` rinkiniu iš `4d06d2d6`. 317 sutampa, 19 `data/katalogas/*-variantai.json` – seni.

| Kategorija | Artefakte | Kode |
|---|---|---|
| baldai | 246 | 515 |
| šviestuvai | 21 | 459 |
| grindys | 1 242 | 1 444 |
| langai | 245 | 421 |
| vonios | 95 | 183 |
| virtuvės priedai | 20 | 99 |
| dekoras | 32 | 94 |
| įranga (-variantai) | 0 | 33 |
| kitos 11 | 2 315 | 2 629 |

- Programoje tas pats (`N.VariantaiP.load()`, paskelbtas rinkinys): 7 648 produktai, iš kodo – 9 276. Konsolė abiem 0 – todėl niekas nepastebėjo.
- Bendrų įrašų kainos sutampa (0 skirtumų).
- **Taisymas** (PAGRINDINIS, skelbimą sprendžia savininkas): perskelbiant įtraukti visus 19 failų; po skelbimo `node tests/kokybe-artefaktas.js <list_files.json> <dist>` turi rodyti „pasenę 0“.
- Nepatikrinta: tikra artefakto naršyklė (tikrinta vietinėje kopijoje su artefakto failais).
