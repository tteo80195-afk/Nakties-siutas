# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **80214b71** (bazė šakoje 80214b7) · 2026-12-21 13:02 UTC · 7 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 16 variantai programoje – PABLOGĖJO (naujas kritimas): (A) langas: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true})
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): jaukus-80-siaures-vakarai: skiriasi 4.18 % taškų (≤ 4 %), vidutiniškai 6.16 (≤ 6) · jaukus-80-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai 10.31 (≤ 6) · dviaukstis-180-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai 10.07 (≤ 6) · klasika-man

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ❌ | (3) trečiu asmeniu veikėjas ekrane: nematomas 36/312 kadrų (11.5 %), 2 šablonuose |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ❌ | (1) planas: 18 kambarių nepasiekiami ir be baldų |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ❌ | (C) Greitas namas: be normų klaidų ir įspėjimų (pažeista 1/16) |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (2/6 taškų) · (4) stairs-u (miesto-3, 0→1): užlipama aukštyn · (4) stairs-u (miesto-3, 1→0): nulipama žemyn · (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 4 iš 4 šablonų (65871 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 13 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ❌ | (A) langas: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true}) · (A) laiptai: programoje „Laiptai (76)“ – gaminių 48, skirtingų vaizdų 8 (≥ 10) · (A) virtuvė: pasirinkus kitą gaminį keičiasi kaina ir 3D ({"price":false,"d3":true,"model":true,"pick":true} |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 69 / 2733 · (K3) 1 ↔ 3 asmens persijungimų 68 / min (≤ 4) |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 25/27 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.48 (≥ 1,6) |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (0/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | jaukus-80-siaures-vakarai: skiriasi 4.18 % taškų (≤ 4 %), vidutiniškai 6.16 (≤ 6) · jaukus-80-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai 10.31 (≤ 6) · jaukus-80-treciu: skiriasi 7.38 % taškų (≤ 6 %), vidutiniškai 18.87 (≤ 9) · dviaukstis-180-pirmu: skiriasi 0.00 % taškų (≤ 4 %), vidutiniškai |

Testai: pasiekiamumas KRENTA (50 s), sablonai KRENTA (66 s), kliutys OK (24 s), vaikscioti KRENTA (133 s), fuzz OK (154 s), sprintas KRENTA (127 s), kritika31 KRENTA (37 s), variantai KRENTA (70 s), ribos KRENTA (121 s), telefonas OK (35 s), kolonos KRENTA (259 s), namas-matomas OK (91 s), golden KRENTA (57 s).
