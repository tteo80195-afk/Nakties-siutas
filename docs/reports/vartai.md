# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **f177fb0b** (bazė šakoje f177fb0) · 2026-12-21 16:13 UTC · 10 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 6 šablonai: konsolė, baldai per stogą – PABLOGĖJO (naujas kritimas): (a) atidarant 16 šablonų – 0 konsolės įspėjimų (yra 2)

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ✅ |  |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų · (a) atidarant 16 šablonų – 0 konsolės įspėjimų (yra 2) · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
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
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 2 / 3661 |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 24/26 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ✅ |  |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 311 iš 323, paslėpta 12 · (2) derinių su < 5 šablonų: 19 iš 36 |
| 25 | architektūra: yra / kuriama / 3D / kaina | ❌ | architektūros bruožų programoje yra 15 iš 20 · kuriama plane + matosi 3D + įeina į kainą: 11 iš 20 |
| 26 | variantai: visos kategorijos ≥ 10 skirtingų | ✅ |  |
| 28 | garažo grindys ir vartai žemės lygyje | ✅ |  |
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | 💥 lūžo | Node.js v22.23.5 |
| B | Aruodas: priestato stogas ≤ kraigas | 💥 lūžo | Node.js v22.23.5 |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | 💥 lūžo | Node.js v22.23.5 |
| E | Aruodas: ištrynus kambarį nelieka baldų | 💥 lūžo | Node.js v22.23.5 |
| H | Aruodas: arkinis langas, vitrinos > 4 m | 💥 lūžo | Node.js v22.23.5 |
| 31 | lauko baseinas | ❌ | (P1) baseinas su gyliu (0.02 m ≥ 0,9) · (P2) begalybės kraštas su lataku – skydelyje (begalybės nėra, latakas nėra) · (P3) aikštelė / kraštas aplink baseiną (copingCount 0) |
| 32 | epoksidinės grindys | ❌ | (E1) epoksido atspindžiai „Aukštoje“: {"name":"","rough":1,"clearcoat":0,"env":true,"type":"MeshStandardMaterial"} |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ❌ | (T) trikampis namas: stogas dengia visą kontūrą (6/9 stogo tipų) |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-virsus: skiriasi 14.73 % taškų (≤ 4 %), vidutiniškai 21.73 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydi |

Testai: pasiekiamumas OK (57 s), sablonai KRENTA (69 s), kliutys OK (28 s), vaikscioti KRENTA (146 s), fuzz OK (186 s), sprintas KRENTA (182 s), kritika31 KRENTA (42 s), ribos OK (122 s), kolonos KRENTA (221 s), telefonas OK (40 s), variantai OK (132 s), sablonu-galerija KRENTA (5 s), namas-matomas OK (96 s), katalogas-dialogas OK (71 s), statybininkas KRENTA (31 s), aruodas KRENTA (0 s), architektura KRENTA (61 s), baseinas-epoksidas KRENTA (41 s), garazas OK (55 s), golden KRENTA (50 s).
