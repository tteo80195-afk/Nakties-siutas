# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **77198bda** (bazė šakoje 77198bd) · 2026-12-21 20:16 UTC · 13 min · imtis: greita


Naujai paraudusių eilučių nėra.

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
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (74522 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ✅ |  |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 23/26 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ✅ |  |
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
| 31 | lauko baseinas | ❌ | (P1) vanduo permatomas ({"type":"vienas sujungtas tinklas (LOD) – MeshStandardMaterial","opacity":1,"transparent":false,"transmission":0,"merged":1}) · (P1) baseinas su gyliu (0.33 m ≥ 0,9) · (P3) aikštelė aplink baseiną – plotis undefined m (≥ 0,3) |
| 32 | epoksidinės grindys | ✅ |  |
| 33 | orai ir paros laikas | ❌ | (W4) „Žema“ pigiai: krituliai 0 (0), kvietimų lietus +6, sniegas +1 (≤ +3) |
| S8 | statybos eiga 3D | ✅ |  |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · klasika-mansarda-virsus: skiriasi 38.56 % taškų (≤ 4 %), vidutiniškai 47.90 (≤ 6) · klasika-mansarda-pirmu: ŽINOMAI  |

Testai: pasiekiamumas OK (55 s), sablonai KRENTA (67 s), kliutys OK (30 s), vaikscioti KRENTA (194 s), fuzz OK (151 s), ribos OK (107 s), kritika31 OK (43 s), kolonos KRENTA (203 s), sprintas KRENTA (304 s), telefonas OK (40 s), namas-matomas OK (84 s), sablonu-galerija KRENTA (4 s), variantai OK (134 s), katalogas-dialogas OK (66 s), statybininkas KRENTA (29 s), garazas OK (52 s), aruodas OK (59 s), architektura OK (90 s), baseinas-epoksidas KRENTA (110 s), golden KRENTA (167 s), orai-eiga KRENTA (181 s).
