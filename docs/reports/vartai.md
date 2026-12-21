# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **ff7d0487** (bazė šakoje ff7d048) · 2026-12-21 19:33 UTC · 16 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-sprintas, kokybe-golden.

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 21 grafika vidus: (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.18 (≥ 1,6) · (G2) vakaras su šviestuvais: vidutinis skaistis 0.335 (≥ 0,18), šviečia 0 šviestuvų
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): dviaukstis-180-siaures-vakarai: skiriasi 6.82 % taškų (≤ 4 %), vidutiniškai 8.97 (≤ 6) · klasika-mansarda-virsus: skiriasi 6.86 % taškų (≤ 4 %), vidutiniškai 12.51 (≤ 6) · klasika-mansarda-pietryciai: skiriasi 7.53 % taškų (≤ 4 %), vidutiniškai 13.46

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
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (74506 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ✅ |  |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 24/26 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ❌ | (G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = 1.18 (≥ 1,6) · (G2) vakaras su šviestuvais: vidutinis skaistis 0.335 (≥ 0,18), šviečia 0 šviestuvų |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 311 iš 323, paslėpta 12 · (2) derinių su < 5 šablonų: 19 iš 36 |
| 25 | architektūra: yra / kuriama / 3D / kaina | ✅ |  |
| 26 | variantai: visos kategorijos ≥ 10 skirtingų | ✅ |  |
| 28 | garažo grindys ir vartai žemės lygyje | ✅ |  |
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | ✅ |  |
| B | Aruodas: priestato stogas ≤ kraigas | ✅ |  |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | ✅ |  |
| E | Aruodas: ištrynus kambarį nelieka baldų | ✅ |  |
| H | Aruodas: arkinis langas, vitrinos > 4 m | ✅ |  |
| 31 | lauko baseinas | 💥 lūžo |     at UtilityScript.<anonymous> (<anonymous>:1:44) |
| 32 | epoksidinės grindys | 💥 lūžo |     at UtilityScript.<anonymous> (<anonymous>:1:44) |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-siaures-vakarai: skiriasi 6.82 % taškų (≤ 4 %), vidutiniškai 8.97 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · klasika-mansarda-virsus: sk |

Testai: pasiekiamumas OK (53 s), sablonai KRENTA (68 s), kliutys OK (29 s), vaikscioti KRENTA (189 s), fuzz OK (169 s), sprintas (pakartota) KRENTA (128 s), kritika31 OK (38 s), ribos OK (117 s), telefonas OK (38 s), kolonos KRENTA (215 s), variantai OK (134 s), sablonu-galerija KRENTA (5 s), namas-matomas OK (77 s), statybininkas KRENTA (25 s), katalogas-dialogas OK (57 s), garazas OK (50 s), aruodas OK (56 s), architektura OK (88 s), baseinas-epoksidas KRENTA (48 s), golden (pakartota) KRENTA (161 s).
