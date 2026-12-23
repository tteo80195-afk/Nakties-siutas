# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **d4e457f8** (bazė šakoje d4e457f) · 2026-12-21 21:21 UTC · 26 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-vaikscioti, kokybe-golden.

**Patikslinta 21:50 (KOKYBĖ): abu kritimai – ne regresijos, naujai paraudusių nėra:** 4 – testo artefaktas (uždaryti garažo vartai dabar nepraeinami, P fa39aec4; testas atidaro vartus → (2), (5) žalia); g – tyčinis išorės tono / medžių pokytis, auksiniai perrašyti (po to 13 / 16 – tik žinomai blogi).

Vartų pirminis įrašas:
- 4 V3 spustelėk ir eik / durys: (2) pro duris praeinama: nepraeita 2/74 (2.7 %), 1 šablonuose
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): jaukus-80-virsus: skiriasi 1.38 % taškų (≤ 4 %), vidutiniškai 19.25 (≤ 6) · jaukus-80-pietryciai: skiriasi 0.45 % taškų (≤ 4 %), vidutiniškai 18.23 (≤ 6) · jaukus-80-siaures-vakarai: skiriasi 1.77 % taškų (≤ 4 %), vidutiniškai 19.62 (≤ 6) · dviauksti

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ✅ |  |
| 4 | V3 spustelėk ir eik / durys | ✅ | (po testo pataisos – garažo vartai atidaromi) |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | programos įkėlimas – be konsolės įspėjimų · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn · (4) stairs-straight: lipant trečiu asmeniu veikėjas matomas (5/6 taškų) |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (74947 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ✅ |  |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 24/26 |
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
| g | auksiniai vaizdai | ❌ | jaukus-80-virsus: skiriasi 1.38 % taškų (≤ 4 %), vidutiniškai 19.25 (≤ 6) · jaukus-80-pietryciai: skiriasi 0.45 % taškų (≤ 4 %), vidutiniškai 18.23 (≤ 6) · jaukus-80-siaures-vakarai: skiriasi 1.77 % taškų (≤ 4 %), vidutiniškai 19.62 (≤ 6) · dviaukstis-180-virsus: skiriasi 3.59 % taškų (≤ 4 %), vidut |

Testai: pasiekiamumas OK (56 s), sablonai KRENTA (69 s), kliutys OK (33 s), fuzz OK (144 s), vaikscioti (pakartota) KRENTA (191 s), ribos OK (120 s), kritika31 OK (51 s), kolonos KRENTA (233 s), sprintas KRENTA (351 s), telefonas OK (50 s), variantai OK (152 s), sablonu-galerija KRENTA (5 s), namas-matomas OK (94 s), katalogas-dialogas OK (77 s), statybininkas KRENTA (35 s), garazas OK (60 s), aruodas OK (69 s), architektura OK (98 s), baseinas-epoksidas OK (127 s), orai-eiga KRENTA (214 s), golden (pakartota) KRENTA (361 s).
