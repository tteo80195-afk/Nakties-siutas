# Statybos leidimo paketas (ZIP) – SCN-05

Sugeneruota: 2026-12-14 10:32 · `node tests/leidimo-zip.js`.

**Rezultatas: 2/2, konsolės klaidų 0.**

Meniu → „Statybos leidimo paketas (ZIP)“ atsisiunčia vieną failą. ZIP rašomas be bibliotekų (`app/js/permit-zip.js`): vietinės antraštės, centrinis katalogas, CRC-32, UTF-8 vardai; tekstiniai failai (DXF, IFC, README) glaudinami DEFLATE per naršyklės `CompressionStream('deflate-raw')`, PDF ir XLSX (jau suglaudinti) – STORE. Testas atsisiuntimą išpakuoja Python `zipfile` (nepriklausomas skaitytuvas, `testzip()` – CRC) ir tikrina kiekvieną failą.

## seimos-100 (pažymėta „Bus kaimyno sutikimas“)

Failas „Šeimos namas – statybos leidimo paketas.zip“, 3400 kB, 57 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 5 kB | 2 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 2917 kB | 2917 kB | store |
| 02 Brėžiniai.dxf | 912 kB | 84 kB | deflate |
| 03 Modelis.ifc | 48 kB | 13 kB | deflate |
| 04 Sąmata.xlsx | 376 kB | 376 kB | store |
| 05 Prielaidos.md | 4 kB | 2 kB | deflate |
| 06 Duomenų kilmė.csv | 1 kB | 1 kB | deflate |
| 07 Normų patikra.csv | 13 kB | 5 kB | deflate |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, a7pdf ✓, noDev ✓, deflate ✓, notice ✓, resp ✓, assump ✓, prov ✓, norms ✓, name ✓; PDF 21 psl.; DXF ezdxf recover klaidų: 0.

## dviaukstis-180

Failas „Dviaukštis klasikinis – statybos leidimo paketas.zip“, 3820 kB, 58 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 5 kB | 2 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 3129 kB | 3129 kB | store |
| 02 Brėžiniai.dxf | 1489 kB | 133 kB | deflate |
| 03 Modelis.ifc | 91 kB | 23 kB | deflate |
| 04 Sąmata.xlsx | 525 kB | 525 kB | store |
| 05 Prielaidos.md | 4 kB | 2 kB | deflate |
| 06 Duomenų kilmė.csv | 1 kB | 1 kB | deflate |
| 07 Normų patikra.csv | 15 kB | 6 kB | deflate |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, a7pdf ✓, noDev ✓, deflate ✓, notice ✓, resp ✓, assump ✓, prov ✓, norms ✓, name ✓; PDF 22 psl.; DXF ezdxf recover klaidų: 0.

GRK-07: prieš pirmą PP eksportą rodomas „Atsakomybės ribos“ pranešimas (vieną kartą, įsimenama naršyklėje); README – atsakomybės ribos ir failų sąrašas; 05 Prielaidos.md, 06 Duomenų kilmė.csv (įvesta naudotojo / iš šablono / numatyta / importuota), 07 Normų patikra.csv.

README pavyzdys – `leidimo-zip-README.md`.


