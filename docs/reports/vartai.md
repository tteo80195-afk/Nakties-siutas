# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **fa05b9b3** (bazė šakoje fa05b9b) · 2026-12-21 12:53 UTC · 6 min · imtis: greita

Naujai paraudusių eilučių nėra.

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ❌ | (2) N2: pro atidarytas slaptas duris įeinama 6/8 |
| 3 | V2 figūra ekrane | ❌ | (3) trečiu asmeniu veikėjas ekrane: nematomas 24/312 kadrų (7.7 %), 1 šablonuose |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ❌ | (1) baldai neužtveria kambarių: 1 kambarių nepasiekiami tik dėl baldų · (1) planas: 34 kambarių nepasiekiami ir be baldų |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ❌ | (C) Greitas namas: be normų klaidų ir įspėjimų (pažeista 16/16) |
| 8 | siena už sklypo | ❌ | (A) skydelio laukai neišveda kambario už sklypo (2 šablonai) |
| 9 | laiptai | ❌ | (4) stairs-u (miesto-3, 0→1): užlipama aukštyn · (4) stairs-u (miesto-3, 1→0): nulipama žemyn · (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 4 iš 4 šablonų (65329 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 15 iš 142 · (2) kolonos ne durų angoje: 15 iš 142 |
| 10b | kolonos laiptuose | ❌ | (1a) kolonos nestovi laiptuose: 12 kolonų, 6 šablonų |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ❌ | (A) laiptai: programoje „Laiptai (68)“ – gaminių 48, skirtingų vaizdų 8 (≥ 10) · (A) virtuvė: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true}) · (A) vonia: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true}) |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 69 / 2733 · (K3) 1 ↔ 3 asmens persijungimų 68 / min (≤ 4) |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 25/27 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.49 (≥ 1,6) |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (0/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | jaukus-80-treciu: skiriasi 7.61 % taškų (≤ 6 %), vidutiniškai 13.48 (≤ 9) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydis pasi |

Testai: pasiekiamumas KRENTA (53 s), sablonai KRENTA (57 s), kliutys OK (24 s), vaikscioti KRENTA (131 s), fuzz OK (135 s), sprintas KRENTA (114 s), kritika31 KRENTA (31 s), ribos KRENTA (55 s), telefonas OK (31 s), kolonos KRENTA (146 s), variantai KRENTA (63 s), golden KRENTA (51 s), namas-matomas OK (71 s).
