# Statybos leidimo paketas (ZIP) – SCN-05

Sugeneruota: 2026-12-14 05:49 · `node tests/leidimo-zip.js`.

**Rezultatas: 2/2, konsolės klaidų 0.**

Meniu → „Statybos leidimo paketas (ZIP)“ atsisiunčia vieną failą. ZIP rašomas be bibliotekų (`app/js/permit-zip.js`): vietinės antraštės, centrinis katalogas, CRC-32, UTF-8 vardai; tekstiniai failai (DXF, IFC, README) glaudinami DEFLATE per naršyklės `CompressionStream('deflate-raw')`, PDF ir XLSX (jau suglaudinti) – STORE. Testas atsisiuntimą išpakuoja Python `zipfile` (nepriklausomas skaitytuvas, `testzip()` – CRC) ir tikrina kiekvieną failą.

## seimos-100 (pažymėta „Bus kaimyno sutikimas“)

Failas „Šeimos namas – statybos leidimo paketas.zip“, 2997 kB, 135 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 4 kB | 2 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 2677 kB | 2677 kB | store |
| 02 Brėžiniai.dxf | 904 kB | 83 kB | deflate |
| 03 Modelis.ifc | 48 kB | 13 kB | deflate |
| 04 Sąmata.xlsx | 222 kB | 222 kB | store |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, deflate ✓, name ✓; PDF 21 psl.; DXF ezdxf recover klaidų: 0.

## dviaukstis-180

Failas „Dviaukštis klasikinis – statybos leidimo paketas.zip“, 3338 kB, 113 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 4 kB | 2 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 2884 kB | 2884 kB | store |
| 02 Brėžiniai.dxf | 1465 kB | 130 kB | deflate |
| 03 Modelis.ifc | 89 kB | 22 kB | deflate |
| 04 Sąmata.xlsx | 299 kB | 299 kB | store |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, deflate ✓, name ✓; PDF 22 psl.; DXF ezdxf recover klaidų: 0.

README pavyzdys – `leidimo-zip-README.md`.


