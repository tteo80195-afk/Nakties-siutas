# Vartai (KOKYBĖ) – greitas BAIGTA

> **NESKELBTI (KOKYBĖ 09:02 UTC). `naktis-cedreo` b5cba5ba: 58 iš 311 šablonų nebepasiekia privalomos A++** (ant 3ffdd13e – 0). Atkartoti: `node tests/kokybe-aplusplus.js`.
> Priežastis: grindų U dabar skaičiuojamas iš sluoksnių (STATYB `4aa4a425`), 0,091 → 0,099–0,116, ir šablonai viršija šilumos nuostolių ribą (`failA: henv`). Skaičiavimas teisingesnis; taisyti šablonų šiltinimą (STATYBININKAS / PAGRINDINIS), ribos nekeisti.
> Ši lentelė matuota ant sulietos galvos iki `17907a23` (antraštėje – nuotolinė `b5cba5ba`, ji dar su vienu [P] commit'u).

naktis-cedreo **b5cba5ba** (bazė šakoje 17907a2) · 2026-12-28 08:59 UTC · 28 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-sablonai, kokybe-orai-eiga.

**PARAUDO (buvo žalia) – → P: NESKELBTI:**
- 6 šablonai: konsolė, baldai per stogą – PABLOGĖJO (naujas kritimas): (b) normų klaidos / įspėjimai: 3 iš 16 šablonų

| BAIGTA | Kriterijus | Būsena | Kas krenta |
|---|---|---|---|
| 1 | V1 kiaurai sienas | ✅ |  |
| 2 | N1 slaptos durys | ✅ |  |
| 2a | N2 pro slaptas duris | ✅ |  |
| 3 | V2 figūra ekrane | ✅ |  |
| 4 | V3 spustelėk ir eik / durys | ✅ |  |
| 5 | kiaurai baldų / laiptų / tvorų | ✅ |  |
| 5a | pasiekiamumas | ✅ |  |
| 6 | šablonai: konsolė, baldai per stogą | ❌ | (b) normų klaidos / įspėjimai: 3 iš 16 šablonų · (d) baldai neišlenda per sienas: pažeista 2 iš 16 |
| 7 | fuzz | ❌ | (iii) su paaiškinimu: be pranešimo 3 iš 60 |
| 7a | Greitas namas | ✅ |  |
| 8 | siena už sklypo | ✅ |  |
| 9 | laiptai | ❌ | (4) stairs-spiral (inf-ma-0r-1m-02, 0→1): užlipama aukštyn · (4) stairs-spiral (inf-ma-0r-1m-02, 1→0): nulipama žemyn |
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (79207 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 14 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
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
| 33 | orai ir paros laikas | ✅ |  |
| S8 | statybos eiga 3D | ✅ |  |
| PL | pilnumas: apdaila 3D ir sąmatoje, plytelės, staktos, šviesa, 0 € eilutės | ❌ | (F1) sąmatoje kiekviena patalpa su grindų, sienų (su paruošimu) ir lubų apdaila: trūksta 2 iš 102 patalpų · (F7) plytelių medžiagos: plytelių piešinys, dydis 3D kaip pavadinime ±5 %, siūlė 1,5–3 mm: netinka 39 iš 351 · (F8) įkainoti matomi gaminiai (PV, difuzoriai, rozetės, jungikliai, alsuokliai) m |
| PM | kritikas: kambariuose nėra pliko mūro / betono / GK | ✅ |  |
| KV | kritikas: virtuvės spintelės neuždengia lango | ❌ | (V) virtuvės viršutinės spintelės / gartraukis neuždengia lango: uždengia 26 (šablonų su spintelėmis 254) |
| KS | kritikas: niekas nekyšo virš stogo | ❌ | (S) niekas nekyšo virš stogo (fasado / sienų / angų tinklai, be kaminų, alsuoklių, PV): kyšo 2 (šablonų 12) |
| KL | kritikas: siena lygi (be SSAO juostų) | ✅ |  |
| KA | kritikas 2: langai ir lauko durys matomi 3D (iš lauko, vidaus, ne virš stogo) | ✅ |  |
| KP | kritikas 2: kiekviena siena – savo kambario apdaila (pastogė) | ✅ |  |
| KD | kritikas 2: lietvamzdžiai neina per angas | ✅ |  |
| KVP | kritikas: virtuvė pilna (kaitlentė, kriauklė, rozetės ne ant angų) | ❌ | rozetės ir jungikliai ne lango / durų angoje (14721) |
| KAP | kritikas: Aruodo kopija apstatoma (kiekvienas kambarys veikia) | ❌ | 04-antra-sviesa: visi 15 kambariai naudojami · 07-sublokuotas: visi 11 kambariai naudojami · 11-T-erkeris-balkonas: visi 12 kambariai naudojami · 13-bokstelis-apvali: visi 11 kambariai naudojami · 15-barnhouse-antresole: visi 6 kambariai naudojami · 16-miesto-3a: visi 12 kambariai naudojami · 18-A-f |
| SV | statybininkas: Paprasta ↔ Statybininkams | ✅ |  |
| S1-7 | statybininko bruožai 1–7 | ❌ | S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); po pataisos: --write ir išimti iš KNOWN_BAD · klasika-mansarda-pirmu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas baldo „dining6“ pėdsake (V4); po pataisos: --writ |

Testai: pasiekiamumas OK (58 s), sablonai (pakartota) KRENTA (65 s), kliutys OK (36 s), vaikscioti KRENTA (202 s), fuzz KRENTA (200 s), ribos OK (140 s), kritika31 OK (49 s), kolonos KRENTA (249 s), telefonas OK (58 s), sprintas KRENTA (419 s), variantai OK (143 s), sablonu-galerija KRENTA (4 s), namas-matomas OK (92 s), katalogas-dialogas OK (80 s), statybininkas KRENTA (32 s), garazas OK (65 s), architektura OK (100 s), aruodas OK (79 s), baseinas-epoksidas OK (166 s), pilnumas KRENTA (159 s), kritika-k1 KRENTA (59 s), kritika-plikas-muras OK (54 s), kritika-langai OK (55 s), orai-eiga (pakartota) OK (272 s), kritika-k2 OK (171 s), kritika-lietvamzdziai OK (6 s), kritika-apdaila-kambario OK (45 s), kritika-kopija-apstatyta KRENTA (61 s), kritika-virtuve-pilna KRENTA (181 s), golden KRENTA (273 s).
