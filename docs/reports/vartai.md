# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **23f96d1d** (bazė šakoje 23f96d1) · 2026-12-21 17:52 UTC · 13 min · imtis: greita

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 32 epoksidinės grindys – PABLOGĖJO (naujas kritimas): (E1) fl-epoxy-grey („Epoksidinės grindys – pilkos“): atspindžiai „high“ lygyje – šiurkštumas 1, clearcoat 0, zondas true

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
| 25 | architektūra: yra / kuriama / 3D / kaina | ❌ | architektūros bruožų programoje yra 19 iš 20 · kuriama plane + matosi 3D + įeina į kainą: 17 iš 20 |
| 26 | variantai: visos kategorijos ≥ 10 skirtingų | ✅ |  |
| 28 | garažo grindys ir vartai žemės lygyje | ✅ |  |
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | ✅ |  |
| B | Aruodas: priestato stogas ≤ kraigas | ✅ |  |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | ✅ |  |
| E | Aruodas: ištrynus kambarį nelieka baldų | ✅ |  |
| H | Aruodas: arkinis langas, vitrinos > 4 m | ✅ |  |
| 31 | lauko baseinas | ❌ | (P1) baseinas su gyliu (0.38 m ≥ 0,9) |
| 32 | epoksidinės grindys | ❌ | (E1) fl-epoxy-grey („Epoksidinės grindys – pilkos“): atspindžiai „high“ lygyje – šiurkštumas 1, clearcoat 0, zondas true |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · dviaukstis-180-treciu: vaizdo dydis pasikeitė (480×279 ≠ 480×270) · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis  |

Testai: pasiekiamumas OK (66 s), sablonai KRENTA (82 s), kliutys OK (37 s), vaikscioti KRENTA (214 s), fuzz OK (226 s), sprintas KRENTA (219 s), kritika31 OK (47 s), ribos OK (144 s), kolonos KRENTA (265 s), telefonas OK (50 s), variantai OK (150 s), sablonu-galerija KRENTA (6 s), katalogas-dialogas OK (81 s), statybininkas KRENTA (34 s), namas-matomas OK (117 s), garazas OK (73 s), architektura KRENTA (91 s), aruodas OK (81 s), baseinas-epoksidas KRENTA (123 s), golden KRENTA (132 s).
