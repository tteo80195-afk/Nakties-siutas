# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **02410a5d** (bazė šakoje 02410a5) · 2026-12-21 16:37 UTC · 11 min · imtis: greita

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
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | ✅ |  |
| B | Aruodas: priestato stogas ≤ kraigas | ✅ |  |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | ✅ |  |
| E | Aruodas: ištrynus kambarį nelieka baldų | ✅ |  |
| H | Aruodas: arkinis langas, vitrinos > 4 m | ✅ |  |
| 31 | lauko baseinas | ❌ | (P1) baseinas su gyliu (0.02 m ≥ 0,9) · (P2) begalybės kraštas su lataku – skydelyje (begalybės nėra, latakas nėra) · (P3) aikštelė / kraštas aplink baseiną (copingCount 0) |
| 32 | epoksidinės grindys | ❌ | (E1) epoksido atspindžiai „Aukštoje“: {"name":"","rough":1,"clearcoat":0,"env":true,"type":"MeshStandardMaterial"} |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydis pasikeitė (480×279 ≠ 480×270) · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis  |

Testai: pasiekiamumas OK (65 s), sablonai KRENTA (77 s), kliutys OK (29 s), vaikscioti KRENTA (152 s), fuzz OK (182 s), sprintas KRENTA (183 s), kritika31 OK (41 s), kolonos KRENTA (210 s), ribos OK (117 s), telefonas OK (42 s), namas-matomas OK (94 s), variantai OK (132 s), sablonu-galerija KRENTA (4 s), katalogas-dialogas OK (68 s), statybininkas KRENTA (29 s), architektura KRENTA (62 s), garazas OK (57 s), aruodas OK (63 s), baseinas-epoksidas KRENTA (42 s), golden KRENTA (107 s).
