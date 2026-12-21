# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **bf61efe3** (bazė šakoje bf61efe) · 2026-12-21 13:35 UTC · 7 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 3 V2 figūra ekrane: (3) trečiu asmeniu veikėjas ekrane: nematomas 3/312 kadrų (1.0 %), 1 šablonuose

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ❌ | (3) trečiu asmeniu veikėjas ekrane: nematomas 3/312 kadrų (1.0 %), 1 šablonuose |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
| 7 | fuzz | ❌ | (ii) absurdas atmestas: priimta 11 iš 60 · (iii) su paaiškinimu: be pranešimo 6 iš 60 · (iv) neįmanomam namui kaina neskaičiuojama: įkainota 9 iš 60 |
| 7a | Greitas namas | ❌ | (C) Greitas namas: be normų klaidų ir įspėjimų (pažeista 1/16) |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) · (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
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
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydis pasikeitė (480×279 ≠ 480×270) · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis  |

Testai: pasiekiamumas OK (49 s), sablonai KRENTA (61 s), kliutys OK (22 s), vaikscioti KRENTA (148 s), sprintas KRENTA (106 s), fuzz KRENTA (143 s), kritika31 KRENTA (35 s), variantai KRENTA (63 s), ribos KRENTA (107 s), telefonas OK (33 s), namas-matomas OK (89 s), katalogas-dialogas OK (65 s), kolonos KRENTA (244 s), golden KRENTA (53 s).
