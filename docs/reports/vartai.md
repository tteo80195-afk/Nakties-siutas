# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **91075bfa** (bazė šakoje 1687c5b) · 2026-12-21 14:24 UTC · 30 min · imtis: pilna

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 5 kiaurai baldų / laiptų / tvorų: (4) trečiu asmeniu pradžia ne baldo viduje (1/52)
- 16 variantai programoje – PABLOGĖJO (naujas kritimas): (C) kategorijų su ≥ 10 tikrų skirtingų: 16 iš 19

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | 💥 lūžo | nėra rezultato |
| 3 | V2 figūra ekrane | ❌ | (3) trečiu asmeniu veikėjas ekrane: nematomas 23/728 kadrų (3.2 %), 3 šablonuose |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ❌ | (4) trečiu asmeniu pradžia ne baldo viduje (1/52) |
| 5a | pasiekiamumas | 💥 lūžo | nėra rezultato |
| 6 | šablonai: konsolė, baldai per stogą | 💥 lūžo | KRENTA [P] programos įkėlimas – be konsolės įspėjimų – ["[] Scripts \"build/three.js\" and \"build/three.min.js\" are deprecated with r150+, and will be removed |
| 7 | fuzz | 💥 lūžo | nėra rezultato |
| 7a | Greitas namas | 💥 lūžo | nėra rezultato |
| 8 | siena už sklypo | 💥 lūžo | nėra rezultato |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | 💥 lūžo | KRENTA [P] programos įkėlimas – be konsolės įspėjimų – ["[] Scripts \"build/three.js\" and \"build/three.min.js\" are deprecated with r150+, and will be removed |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 13 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ❌ | (C) kategorijų su ≥ 10 tikrų skirtingų: 16 iš 19 |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 74 / 2733 · (K3) 1 ↔ 3 asmens persijungimų 62 / min (≤ 4) |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 25/27 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.48 (≥ 1,6) |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 311 iš 323, paslėpta 12 · (2) derinių su < 5 šablonų: 19 iš 36 |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (0/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydis pasikeitė (480×279 ≠ 480×270) · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis  |

Testai: kliutys KRENTA (323 s), vaikscioti KRENTA (212 s), kritika31 KRENTA (59 s), fuzz KRENTA (1200 s), sablonai KRENTA (1200 s), pasiekiamumas KRENTA (1200 s), variantai KRENTA (113 s), sprintas KRENTA (114 s), katalogas-dialogas OK (76 s), namas-matomas OK (90 s), sablonu-galerija KRENTA (7 s), telefonas OK (43 s), kolonos KRENTA (253 s), golden KRENTA (62 s), ribos KRENTA (1200 s).
