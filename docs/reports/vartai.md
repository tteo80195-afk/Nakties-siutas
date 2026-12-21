# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **8e40df9** (bazė šakoje 8e40df9) · 2026-12-21 11:51 UTC · 4 min · imtis: greita

Naujai paraudusių eilučių nėra.

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ❌ | (2) N2: pro atidarytas slaptas duris įeinama 6/8 |
| 3 | V2 figūra ekrane | ❌ | (3) trečiu asmeniu veikėjas ekrane: nematomas 42/312 kadrų (13.5 %), 3 šablonuose |
| 4 | V3 spustelėk ir eik / durys | ❌ | (2) pro duris praeinama: nepraeita 3/70 (4.3 %), 2 šablonuose · (5) „spustelėk ir eik“ į gretimą kambarį: nepavyko 3/20 (15.0 %), 2 šablonuose |
| 5 | kiaurai baldų / laiptų / tvorų | ❌ | (2) į laiptų angą iš šono: 1/3 (33 %) |
| 5a | pasiekiamumas | ❌ | (1) baldai neužtveria kambarių: 1 kambarių nepasiekiami tik dėl baldų · (1) planas: 28 kambarių nepasiekiami ir be baldų |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ❌ | (C) Greitas namas: be normų klaidų ir įspėjimų (pažeista 16/16) |
| 8 | siena už sklypo | ❌ | (A) skydelio laukai neišveda kambario už sklypo (2 šablonai) |
| 9 | laiptai | ❌ | (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (1/6 taškų) · (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (1/6 taškų) |
| 10 | z-fighting | ✅ |  |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 34 iš 206 · (2) kolonos ne durų angoje: 13 iš 206 |
| 10b | kolonos laiptuose | ❌ | (1a) kolonos nestovi laiptuose: 31 kolonų, 10 šablonų |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ❌ | (A) langas: programos skydelyje ≥ 10 gaminių (yra 0; N.VariantaiUI index.html neįkeltas) · (A) durys: programos skydelyje ≥ 10 gaminių (yra 0; N.VariantaiUI index.html neįkeltas) · (A) laiptai: programos skydelyje ≥ 10 gaminių (yra 0; N.VariantaiUI index.html neįkeltas) · (A) grindys: programos skyd |
| 17 | ėjimas: animacija, inercija, pėdos | ❌ | (E1) bėgimas skiriasi nuo ėjimo (7.0114 / 6.7393) · (E3) pėdos ant pakopų ±4 cm: 2/10 |
| 18 | kamera | ✅ |  |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 25/27 |
| 20 | garsas | ❌ | (S1) einant groja žingsniai (svetainė 0, plytelės / holas 0 garsų) · (S1) ant skirtingų dangų žingsniai skiriasi · (S2) garso jungiklis nerastas; išjungus einant garsų 0 |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.34 (≥ 1,6) |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (0/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | jaukus-80-virsus: vaizdo dydis pasikeitė (480×427 ≠ 480×417) · jaukus-80-pietryciai: vaizdo dydis pasikeitė (480×427 ≠ 480×417) · jaukus-80-siaures-vakarai: vaizdo dydis pasikeitė (480×427 ≠ 480×417) · dviaukstis-180-virsus: vaizdo dydis pasikeitė (480×427 ≠ 480×417) · dviaukstis-180-pietryciai: vai |

Testai: pasiekiamumas KRENTA (50 s), sablonai KRENTA (58 s), kliutys KRENTA (23 s), vaikscioti KRENTA (120 s), sprintas KRENTA (67 s), fuzz OK (134 s), kolonos KRENTA (67 s), ribos KRENTA (55 s), kritika31 KRENTA (33 s), variantai KRENTA (35 s), telefonas OK (28 s), golden KRENTA (38 s).
