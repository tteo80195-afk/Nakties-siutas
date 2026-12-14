# Fasadai ir 3D modelis: ar sutampa (4 sritis)

Testas: `tests/pjuviai-3d.js`. Jis lygina du nepriklausomus geometrijos kelius:
- fasadų brėžinius (`drawings.js`, projekcija iš plano ir RoofGeo);
- 3D modelį (`view3d.js`: sienos, fasadas, cokolis, angos, stogas).

Visuose 28 šablonuose matuojamas namo plotis abiem kryptimis (S/N ir E/W fasadai) ir aukščiausias taškas.

Data: 2026-12-14.

## Rezultatas

| Rodiklis | Anksčiau | Dabar |
|---|---|---|
| Sutampa ±2 cm (plotis ir aukštis) | 15–16 iš 28 | **28 iš 28** |
| Didžiausias pločio skirtumas | 17,0 cm | 0,6 cm (pusantro-160, dviaukstis-terasa – 3D fasado apdailos sandūra) |
| Didžiausias aukščio skirtumas | 4,0 cm | 0,0 cm |

## Kas pakeista

- **Keturšlaičių karnizas (+17 cm)** – priežastis buvo ne stogo plokštė (`roofSlab` jau pjauna vertikaliai), o kampinių kraigų kepurės: 12 cm juosta iki karnizo kampo 45° kampu išsikišdavo 8,5 cm. Šią dalį pataisė C2: `renderRoofRec()` apatinis kampinio kraigo galas nupjaunamas `cut = min(30, 12·max(|uy/ux|, |ux/uy|), l/3)` cm.
- **Kraigo ir kampinių kraigų kepurės (+2 cm)** – dabar piešiamos ir fasaduose: 24 cm pločio, 6 cm storio, 2 cm virš kraigo linijos, su tuo pačiu kampinio kraigo nupjovimu kaip 3D (`roofgeo.js`, `drawInto`).
- **Parapeto skarda (+4 cm aukščio, +8–10 cm pločio)** – fasaduose piešiama kaip 3D: 4 cm aukščio, ±4 cm už parapeto abiejose pusėse, 3 cm už galų (`roofgeo.js`).
- **Palangių skarda (+5 cm: dviaukstis-180, su-kabinetu-garazu, vila-220)** – 3D palangė išsikiša 4,4 cm už fasado. Dabar ji piešiama ir fasaduose (`drawings.js`, `exteriorFaces`): ±3 cm už angos, 2,5 cm storio, 2–4,5 cm žemiau angos apačios. Gretimo fasado palangė matoma profiliu.
- Bendras pločio matmuo ir grandinės skaičiuojami iki fasado, ne iki skardos (skarda, kepurės ir palangės pažymėtos `trim`). Kitaip parapetinių namų bendras matmuo išaugtų 8 cm.

Patikrinta vizualiai: kubas-160 (parapetas ir skarda), keturslaitis-140 (kraigo ir kampinių kraigų kepurės, palangės), dviaukstis-180.
Regresija: 28 šablonai be klaidų, `dxf-audit` 0 klaidų, `mazgai-sluoksniai` 193/193.

## Išvestis

```
cabin-40               plotis P–Š 1140.0 / 3D 1140.0  R–V 780.0 / 3D 780.0  aukštis 620.8 / 3D 620.8  OK
jaukus-80              plotis P–Š 1460.0 / 3D 1460.0  R–V 1020.0 / 3D 1020.0  aukštis 656.1 / 3D 656.1  OK
seimos-100             plotis P–Š 1660.0 / 3D 1660.0  R–V 1120.0 / 3D 1120.0  aukštis 621.5 / 3D 621.5  OK
erdvus-120             plotis P–Š 1840.0 / 3D 1840.0  R–V 1200.0 / 3D 1200.0  aukštis 583.7 / 3D 583.7  OK
l-150                  plotis P–Š 1960.0 / 3D 1960.0  R–V 1540.0 / 3D 1540.0  aukštis 633.0 / 3D 633.0  OK
su-garazu-180          plotis P–Š 2900.0 / 3D 2900.0  R–V 1300.0 / 3D 1300.0  aukštis 565.7 / 3D 565.7  OK
atriumas-170           plotis P–Š 1968.0 / 3D 1968.0  R–V 1689.0 / 3D 1689.0  aukštis 384.0 / 3D 384.0  OK
barn-90                plotis P–Š 1750.0 / 3D 1750.0  R–V 810.0 / 3D 810.0  aukštis 726.1 / 3D 726.1  OK
barn-15                plotis P–Š 1500.0 / 3D 1500.0  R–V 870.0 / 3D 870.0  aukštis 872.0 / 3D 872.0  OK
mansarda-130           plotis P–Š 1330.0 / 3D 1330.0  R–V 1030.0 / 3D 1030.0  aukštis 733.4 / 3D 733.4  OK
klasika-mansarda       plotis P–Š 1340.0 / 3D 1340.0  R–V 1140.0 / 3D 1140.0  aukštis 940.0 / 3D 940.0  OK
kubas-160              plotis P–Š 1148.0 / 3D 1148.0  R–V 1050.0 / 3D 1050.0  aukštis 910.0 / 3D 910.0  OK
dviaukstis-terasa      plotis P–Š 1550.0 / 3D 1550.6  R–V 1140.0 / 3D 1140.0  aukštis 823.2 / 3D 823.2  OK
su-rusiu               plotis P–Š 1740.0 / 3D 1740.0  R–V 1200.0 / 3D 1200.0  aukštis 719.1 / 3D 719.1  OK
miesto-3               plotis P–Š 808.0 / 3D 808.0  R–V 1210.0 / 3D 1210.0  aukštis 1004.0 / 3D 1004.0  OK
dvibutis               plotis P–Š 1940.0 / 3D 1940.0  R–V 1140.0 / 3D 1140.0  aukštis 933.0 / 3D 933.0  OK
vila-220               plotis P–Š 2369.0 / 3D 2369.0  R–V 1150.0 / 3D 1150.0  aukštis 704.0 / 3D 704.0  OK
keturslaitis-140       plotis P–Š 1960.0 / 3D 1960.0  R–V 1240.0 / 3D 1240.0  aukštis 656.1 / 3D 656.1  OK
drugelis-110           plotis P–Š 1760.0 / 3D 1760.0  R–V 1100.0 / 3D 1100.0  aukštis 445.3 / 3D 445.3  OK
vienslaitis-100        plotis P–Š 1660.0 / 3D 1660.0  R–V 1100.0 / 3D 1100.0  aukštis 549.5 / 3D 549.5  OK
zalias-130             plotis P–Š 1768.0 / 3D 1768.0  R–V 1050.0 / 3D 1050.0  aukštis 384.0 / 3D 384.0  OK
skandinaviskas-120     plotis P–Š 1780.0 / 3D 1780.0  R–V 1520.0 / 3D 1520.0  aukštis 725.5 / 3D 725.5  OK
dviaukstis-180         plotis P–Š 1895.0 / 3D 1895.0  R–V 1200.0 / 3D 1200.0  aukštis 1029.1 / 3D 1029.1  OK
kompaktiskas-110       plotis P–Š 1080.0 / 3D 1080.0  R–V 980.0 / 3D 980.0  aukštis 1013.1 / 3D 1013.1  OK
sodyba-pirtis          plotis P–Š 1860.0 / 3D 1860.0  R–V 1140.0 / 3D 1140.0  aukštis 733.3 / 3D 733.3  OK
su-kabinetu-garazu     plotis P–Š 2285.0 / 3D 2285.0  R–V 1200.0 / 3D 1200.0  aukštis 893.7 / 3D 893.7  OK
mini-barn-60           plotis P–Š 1310.0 / 3D 1310.0  R–V 750.0 / 3D 750.0  aukštis 696.1 / 3D 696.1  OK
pusantro-160           plotis P–Š 1520.0 / 3D 1520.0  R–V 1710.0 / 3D 1710.6  aukštis 892.2 / 3D 892.2  OK
PJŪVIAI-3D: 28/28 sutampa ±2 cm · didžiausias skirtumas plotis 0.6 cm, aukštis 0.0 cm
```
