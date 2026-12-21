# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **ed8a9c2d** (bazė šakoje ed8a9c2) · 2026-12-21 13:26 UTC · 8 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 6 šablonai: konsolė, baldai per stogą – PABLOGĖJO (naujas kritimas): (d) baldai neišlenda per sienas: pažeista 2 iš 16
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): klasika-mansarda-virsus: skiriasi 39.95 % taškų (≤ 4 %), vidutiniškai 49.85 (≤ 6)

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ✅ |  |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
| 7 | fuzz | ❌ | (ii) absurdas atmestas: priimta 11 iš 60 · (iii) su paaiškinimu: be pranešimo 9 iš 60 · (iv) neįmanomam namui kaina neskaičiuojama: įkainota 9 iš 60 |
| 7a | Greitas namas | ❌ | (C) Greitas namas: be normų klaidų ir įspėjimų (pažeista 1/16) |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-u (miesto-3, 0→1): užlipama aukštyn · (4) stairs-u (miesto-3, 1→0): nulipama žemyn · (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 4 iš 4 šablonų (69276 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 13 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ❌ | (A) langas: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true}) · (A) laiptai: programoje „Laiptai (76)“ – gaminių 48, skirtingų vaizdų 8 (≥ 10) · (A) virtuvė: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true} |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 69 / 2733 · (K3) 1 ↔ 3 asmens persijungimų 62 / min (≤ 4) |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 25/27 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.48 (≥ 1,6) |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (0/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | jaukus-80-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai 10.31 (≤ 6) · jaukus-80-treciu: skiriasi 7.64 % taškų (≤ 6 %), vidutiniškai 19.24 (≤ 9) · dviaukstis-180-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai 10.07 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas sto |

Testai: pasiekiamumas OK (65 s), sablonai KRENTA (82 s), kliutys OK (33 s), vaikscioti KRENTA (167 s), fuzz KRENTA (165 s), sprintas KRENTA (114 s), kritika31 KRENTA (35 s), variantai KRENTA (64 s), ribos KRENTA (109 s), telefonas OK (32 s), kolonos KRENTA (244 s), namas-matomas OK (81 s), katalogas-dialogas OK (62 s), golden KRENTA (48 s).
