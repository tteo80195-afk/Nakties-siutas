# Statybos leidimo paketas (ZIP) – SCN-05

Sugeneruota: 2026-12-31 00:27 · `node tests/leidimo-zip.js`.

**Rezultatas: 2/2, konsolės klaidų 0.**

Meniu → „Statybos leidimo paketas (ZIP)“ atsisiunčia vieną failą. ZIP rašomas be bibliotekų (`app/js/permit-zip.js`): vietinės antraštės, centrinis katalogas, CRC-32, UTF-8 vardai; tekstiniai failai (DXF, IFC, README) glaudinami DEFLATE per naršyklės `CompressionStream('deflate-raw')`, PDF ir XLSX (jau suglaudinti) – STORE. Testas atsisiuntimą išpakuoja Python `zipfile` (nepriklausomas skaitytuvas, `testzip()` – CRC) ir tikrina kiekvieną failą.

## seimos-100 (pažymėta „Bus kaimyno sutikimas“)

Failas „Šeimos namas – statybos leidimo paketas.zip“, 3311 kB, 105 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 6 kB | 3 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 2752 kB | 2752 kB | store |
| 02 Brėžiniai.dxf | 927 kB | 85 kB | deflate |
| 03 Modelis.ifc | 49 kB | 13 kB | deflate |
| 04 Sąmata.xlsx | 436 kB | 436 kB | store |
| 05 Prielaidos.md | 6 kB | 2 kB | deflate |
| 06 Duomenų kilmė.csv | 1 kB | 1 kB | deflate |
| 07 Normų patikra.csv | 14 kB | 6 kB | deflate |
| 08 Konstrukcijų sluoksniai.csv | 5 kB | 1 kB | deflate |
| 09 Inžinerijos kiekiai.csv | 7 kB | 2 kB | deflate |
| 11 Pagrindiniai skaičiai.csv | 1 kB | 1 kB | deflate |
| 12 Normų skaičiavimai.csv | 10 kB | 3 kB | deflate |
| 10 Inžinerijos schemos ir sluoksniai.dxf | 31 kB | 4 kB | deflate |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, a7pdf ✓, noDev ✓, deflate ✓, notice ✓, resp ✓, assump ✓, prov ✓, norms ✓, name ✓; PDF 21 psl.; DXF ezdxf recover klaidų: nėra ezdxf.

## dviaukstis-180

Failas „Dviaukštis klasikinis – statybos leidimo paketas.zip“, 3686 kB, 69 s.

| Failas | Dydis | Suglaudinta | Būdas |
|---|---|---|---|
| 00 README – kontrolinis sąrašas.md | 6 kB | 3 kB | deflate |
| 01 Projektiniai pasiūlymai.pdf | 2875 kB | 2875 kB | store |
| 02 Brėžiniai.dxf | 1507 kB | 135 kB | deflate |
| 03 Modelis.ifc | 91 kB | 23 kB | deflate |
| 04 Sąmata.xlsx | 626 kB | 626 kB | store |
| 05 Prielaidos.md | 6 kB | 2 kB | deflate |
| 06 Duomenų kilmė.csv | 1 kB | 1 kB | deflate |
| 07 Normų patikra.csv | 15 kB | 6 kB | deflate |
| 08 Konstrukcijų sluoksniai.csv | 5 kB | 1 kB | deflate |
| 09 Inžinerijos kiekiai.csv | 9 kB | 3 kB | deflate |
| 11 Pagrindiniai skaičiai.csv | 1 kB | 1 kB | deflate |
| 12 Normų skaičiavimai.csv | 14 kB | 4 kB | deflate |
| 10 Inžinerijos schemos ir sluoksniai.dxf | 50 kB | 6 kB | deflate |

Patikros: label ✓, crc ✓, five ✓, pdf ✓, dxf ✓, ifc ✓, xlsx ✓, readme ✓, a7 ✓, a7pdf ✓, noDev ✓, deflate ✓, notice ✓, resp ✓, assump ✓, prov ✓, norms ✓, name ✓; PDF 22 psl.; DXF ezdxf recover klaidų: nėra ezdxf.

GRK-07: prieš pirmą PP eksportą rodomas „Atsakomybės ribos“ pranešimas (vieną kartą, įsimenama naršyklėje); README – atsakomybės ribos ir failų sąrašas; 05 Prielaidos.md, 06 Duomenų kilmė.csv (įvesta naudotojo / iš šablono / numatyta / importuota), 07 Normų patikra.csv.

README pavyzdys – `leidimo-zip-README.md`.


