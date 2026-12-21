# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **c25ccc45** (bazė šakoje d5ffaa8) · 2026-12-21 18:48 UTC · 13 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 4 V3 spustelėk ir eik / durys: (5) „spustelėk ir eik“ į gretimą kambarį: nepavyko 1/20 (5.0 %), 1 šablonuose
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): dviaukstis-180-virsus: skiriasi 42.36 % taškų (≤ 4 %), vidutiniškai 49.82 (≤ 6) · dviaukstis-180-pietryciai: skiriasi 5.35 % taškų (≤ 4 %), vidutiniškai 5.53 (≤ 6)

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ✅ |  |
| 4 | V3 spustelėk ir eik / durys | ❌ | (5) „spustelėk ir eik“ į gretimą kambarį: nepavyko 1/20 (5.0 %), 1 šablonuose |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (71044 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 1 / 3631 |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 0/26 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ✅ |  |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 311 iš 323, paslėpta 12 · (2) derinių su < 5 šablonų: 19 iš 36 |
| 25 | architektūra: yra / kuriama / 3D / kaina | ❌ | kuriama plane + matosi 3D + įeina į kainą: 18 iš 20 |
| 26 | variantai: visos kategorijos ≥ 10 skirtingų | ✅ |  |
| 28 | garažo grindys ir vartai žemės lygyje | ✅ |  |
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | ✅ |  |
| B | Aruodas: priestato stogas ≤ kraigas | ✅ |  |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | ✅ |  |
| E | Aruodas: ištrynus kambarį nelieka baldų | ✅ |  |
| H | Aruodas: arkinis langas, vitrinos > 4 m | ✅ |  |
| 31 | lauko baseinas | ❌ | (P1) baseinas su gyliu (0.38 m ≥ 0,9) |
| 32 | epoksidinės grindys | ✅ |  |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-virsus: skiriasi 42.36 % taškų (≤ 4 %), vidutiniškai 49.82 (≤ 6) · dviaukstis-180-pietryciai: skiriasi 5.35 % taškų (≤ 4 %), vidutiniškai 5.53 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduj |

Testai: pasiekiamumas OK (67 s), sablonai KRENTA (80 s), kliutys OK (35 s), vaikscioti KRENTA (201 s), fuzz OK (205 s), sprintas KRENTA (201 s), kritika31 OK (49 s), ribos OK (135 s), kolonos KRENTA (228 s), telefonas OK (47 s), variantai OK (150 s), sablonu-galerija KRENTA (5 s), katalogas-dialogas OK (67 s), namas-matomas OK (95 s), statybininkas KRENTA (29 s), garazas OK (54 s), architektura KRENTA (83 s), aruodas OK (61 s), baseinas-epoksidas KRENTA (97 s), golden KRENTA (153 s).
