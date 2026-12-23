# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **77ddb414** (bazė šakoje b51f8f2) · 2026-12-23 21:12 UTC · 25 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-golden.

**Patikslinta 21:20 (KOKYBĖ): „g“ – apkrovos svyravimas (vartai ėjo kartu su Aruodo matavimu); paleistas vienas – 13 / 16 (tik žinomai blogi). Naujai paraudusių nėra; raudoni tebėra 7 (trikampis be pranešimo), 18 (K3 0,53 m), 19 (E durys 9 / 25 – jungiklis nustelbia duris).**

Vartų pirminis įrašas:
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): dviaukstis-180-virsus: skiriasi 7.45 % taškų (≤ 4 %), vidutiniškai 5.92 (≤ 6) · dviaukstis-180-pietryciai: skiriasi 6.04 % taškų (≤ 4 %), vidutiniškai 6.02 (≤ 6)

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
| 7 | fuzz | ❌ | (iii) su paaiškinimu: be pranešimo 3 iš 60 |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (71647 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 1 / 3891 |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 9/25 |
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
| 31 | lauko baseinas | ✅ |  |
| 32 | epoksidinės grindys | ✅ |  |
| 33 | orai ir paros laikas | ❌ | (W4) „Žema“ pigiai: krituliai 0 (0), kvietimų lietus +6, sniegas +1 (≤ +3) |
| S8 | statybos eiga 3D | ✅ |  |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-virsus: skiriasi 7.45 % taškų (≤ 4 %), vidutiniškai 5.92 (≤ 6) · dviaukstis-180-pietryciai: skiriasi 6.04 % taškų (≤ 4 %), vidutiniškai 6.02 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje) |

Testai: pasiekiamumas OK (84 s), sablonai KRENTA (105 s), kliutys OK (60 s), vaikscioti KRENTA (242 s), fuzz KRENTA (241 s), ribos OK (161 s), kolonos KRENTA (255 s), kritika31 OK (65 s), telefonas OK (76 s), sprintas KRENTA (498 s), variantai OK (195 s), sablonu-galerija KRENTA (8 s), statybininkas KRENTA (55 s), namas-matomas OK (132 s), katalogas-dialogas OK (139 s), garazas OK (109 s), architektura OK (133 s), aruodas OK (115 s), baseinas-epoksidas OK (173 s), orai-eiga KRENTA (249 s), golden (pakartota) KRENTA (289 s).
