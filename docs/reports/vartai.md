# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **59e22ab3** (bazė šakoje 59e22ab) · 2026-12-28 14:45 UTC · 36 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-baseinas-epoksidas, kokybe-orai-eiga.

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
| 6 | šablonai: konsolė, baldai per stogą | ✅ |  |
| 7 | fuzz | ✅ |  |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ✅ |  |
| 10 | z-fighting | ✅ |  |
| 10a | kolonos ant baldų / durų | ✅ |  |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ✅ |  |
| 19 | E durys | ✅ |  |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ✅ |  |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 322 iš 323, paslėpta 1 · (2) derinių su < 5 šablonų: 19 iš 36 |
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
| 33 | orai ir paros laikas | ✅ |  |
| S8 | statybos eiga 3D | ✅ |  |
| PL | pilnumas: apdaila 3D ir sąmatoje, plytelės, staktos, šviesa, 0 € eilutės | ❌ | (F1) sąmatoje kiekviena patalpa su grindų, sienų (su paruošimu) ir lubų apdaila: trūksta 2 iš 102 patalpų · (F7) plytelių medžiagos: plytelių piešinys, dydis 3D kaip pavadinime ±5 %, siūlė 1,5–3 mm: netinka 12 iš 351 · (F8) įkainoti matomi gaminiai (PV, difuzoriai, rozetės, jungikliai, alsuokliai) m |
| PM | kritikas: kambariuose nėra pliko mūro / betono / GK | ✅ |  |
| KV | kritikas: virtuvės spintelės neuždengia lango | ✅ |  |
| KS | kritikas: niekas nekyšo virš stogo | ✅ |  |
| KL | kritikas: siena lygi (be SSAO juostų) | ✅ |  |
| KA | kritikas 2: langai ir lauko durys matomi 3D (iš lauko, vidaus, ne virš stogo) | ✅ |  |
| KP | kritikas 2: kiekviena siena – savo kambario apdaila (pastogė) | ✅ |  |
| KD | kritikas 2: lietvamzdžiai neina per angas | ✅ |  |
| KVP | kritikas: virtuvė pilna (kaitlentė, kriauklė, rozetės ne ant angų) | ✅ |  |
| KAP | kritikas: Aruodo kopija apstatoma (kiekvienas kambarys veikia) | ❌ | 31-mazos-patalpos: visi 12 kambariai naudojami |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ✅ |  |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas baldo „dining6“ pėdsake (V4); po pataisos: --writ |

Testai: pasiekiamumas OK (63 s), sablonai OK (87 s), kliutys OK (39 s), vaikscioti OK (170 s), fuzz OK (235 s), kolonos OK (300 s), ribos OK (186 s), kritika31 OK (55 s), telefonas OK (56 s), sprintas OK (469 s), variantai OK (158 s), sablonu-galerija KRENTA (5 s), namas-matomas OK (108 s), statybininkas OK (47 s), katalogas-dialogas OK (102 s), garazas OK (101 s), aruodas OK (115 s), architektura OK (125 s), baseinas-epoksidas (pakartota) OK (140 s), pilnumas KRENTA (221 s), kritika-k1 OK (85 s), kritika-plikas-muras OK (91 s), orai-eiga (pakartota) OK (325 s), kritika-langai OK (99 s), kritika-lietvamzdziai OK (12 s), kritika-k2 OK (297 s), kritika-apdaila-kambario OK (69 s), kritika-kopija-apstatyta KRENTA (95 s), kritika-virtuve-pilna OK (239 s), golden KRENTA (344 s).
