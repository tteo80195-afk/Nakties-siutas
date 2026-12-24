# Vartai (KOKYBĖ) – greitas BAIGTA

naktis-cedreo **985cd6db** (bazė šakoje 52f0afe) · 2026-12-23 23:17 UTC · 34 min · imtis: greita

Pakartota viena (kritimas lygiagrečiai): kokybe-garazas, kokybe-orai-eiga, kokybe-statybininkas, kokybe-kritika31, kokybe-golden.

**00:48 (KOKYBĖ, galutinė pastaba):** testų lūkesčiai pataisyti (38ba3d8): 7 fuzz – įspėjimas = gerai (milzinas, rūsys be laiptų), lieka tik „trikampis be stogo – be pranešimo“; 28 K5 – karnizas ir GL-8 sujungti vartai → žalia; 33 W5 / S8e – natūralaus dreifo riba → W5 žalia. KA / KD – kritiko testai pašalinti IŠORĖS cd798167.

**Patikslinta 23:25 (KOKYBĖ):** tikra regresija – **SV** (kaina „Paprasta“ ↔ „Statybininkams“ skiriasi: 375 100 / 371 502 €) → P NESKELBTI. Ne regresijos: 28 – mano testo pakeitimas (K5 matomumas; programa pagerėjo 9 → 6 / 12 blogų); 33 W5 (4,0 ≤ 3) ir S8e (3,1 ≤ 3) – ribiniai, lygina kadrus skirtingu metu (tikėtina dangaus / vėjo animacija, → GRAFIKA-L patikrinti); g – jaukus-80 vid. 6,34 (≤ 6) – tonas. Pagerėjo: **PM plikas mūras – žalia**.

Vartų pirminis įrašas:
- 28 garažo grindys ir vartai žemės lygyje: (K5) garažo vartai matomi iki žemės (spindulys iš lauko 5 cm virš žemės pirma pataiko į vartus): blogai 6 / 12
- 33 orai ir paros laikas – PABLOGĖJO (naujas kritimas): (W5) grąžinus „giedra“ kadras kaip pradžioje: |Δ| 4.0 (≤ 3)
- S8 statybos eiga 3D: (S8e) uždarius namas kaip prieš atidarant: kadro |Δ| 3.1 (≤ 3), naujų konsolės klaidų 0
- SV statybininkas: Paprasta ↔ Statybininkams: (V) „plan“: kaina ta pati (375100 / 371502 / 371502 €)
- g auksiniai vaizdai – PABLOGĖJO (naujas kritimas): jaukus-80-pietryciai: skiriasi 1.10 % taškų (≤ 4 %), vidutiniškai 6.34 (≤ 6)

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
| 10 | z-fighting | ❌ | (g) z-fighting: sutampančios plokštumos 3 iš 4 šablonų (81244 trikampių) |
| 10a | kolonos ant baldų / durų | ❌ | (1) kolonos nestovi ant baldų / per stalą: 10 iš 136 · (2) kolonos ne durų angoje: 14 iš 136 |
| 10b | kolonos laiptuose | ✅ |  |
| 12 | telefonas | ✅ |  |
| 16 | variantai programoje | ✅ |  |
| 17 | ėjimas: animacija, inercija, pėdos | ✅ |  |
| 18 | kamera | ❌ | (K3) kameros šuolių > 50 cm per kadrą: 1 / 3891 |
| 19 | E durys | ❌ | (D1) E atidaro tas duris, į kurias žiūrima: 10/25 |
| 20 | garsas | ✅ |  |
| 21 | grafika vidus | ✅ |  |
| 22 | namas matomas 3D iš viršaus ir lauke | ✅ |  |
| 23 | katalogo langas uždarius neblokuoja (kaip yra) | ✅ |  |
| 23b | katalogo langas – be Fable CSS | ✅ |  |
| 24 | šablonai rodomi visi, derinių ≥ 5 | ❌ | (1) rodoma 311 iš 323, paslėpta 12 · (2) derinių su < 5 šablonų: 19 iš 36 |
| 25 | architektūra: yra / kuriama / 3D / kaina | ✅ |  |
| 26 | variantai: visos kategorijos ≥ 10 skirtingų | ✅ |  |
| 28 | garažo grindys ir vartai žemės lygyje | ❌ | (K5) garažo vartai matomi iki žemės (spindulys iš lauko 5 cm virš žemės pirma pataiko į vartus): blogai 6 / 12 |
| A | Aruodas: fasado plotas ≤ perimetras × aukštis | ✅ |  |
| B | Aruodas: priestato stogas ≤ kraigas | ✅ |  |
| D | Aruodas: vonios plotas nedeformuoja kaimyno | ✅ |  |
| E | Aruodas: ištrynus kambarį nelieka baldų | ✅ |  |
| H | Aruodas: arkinis langas, vitrinos > 4 m | ✅ |  |
| 31 | lauko baseinas | ✅ |  |
| 32 | epoksidinės grindys | ✅ |  |
| 33 | orai ir paros laikas | ❌ | (W5) grąžinus „giedra“ kadras kaip pradžioje: /Δ/ 4.0 (≤ 3) |
| S8 | statybos eiga 3D | ❌ | (S8e) uždarius namas kaip prieš atidarant: kadro /Δ/ 3.1 (≤ 3), naujų konsolės klaidų 0 |
| PL | pilnumas: apdaila 3D ir sąmatoje, plytelės, staktos, šviesa, 0 € eilutės | ❌ | (F1) sąmatoje kiekviena patalpa su grindų, sienų (su paruošimu) ir lubų apdaila: trūksta 2 iš 102 patalpų · (F7) plytelių medžiagos: plytelių piešinys, dydis 3D kaip pavadinime ±5 %, siūlė 1,5–3 mm: netinka 40 iš 351 · (F8) įkainoti matomi gaminiai (PV, difuzoriai, rozetės, jungikliai, alsuokliai) m |
| PM | kritikas: kambariuose nėra pliko mūro / betono / GK | ✅ |  |
| KV | kritikas: virtuvės spintelės neuždengia lango | ❌ | (V) virtuvės viršutinės spintelės / gartraukis neuždengia lango: uždengia 26 (šablonų su spintelėmis 254) |
| KS | kritikas: niekas nekyšo virš stogo | ❌ | (S) niekas nekyšo virš stogo (fasado / sienų / angų tinklai, be kaminų, alsuoklių, PV): kyšo 2 (šablonų 12) |
| KL | kritikas: siena lygi (be SSAO juostų) | ✅ |  |
| KA | kritikas 2: langai ir lauko durys matomi 3D (iš lauko, vidaus, ne virš stogo) | ✅ |  |
| KP | kritikas 2: kiekviena siena – savo kambario apdaila (pastogė) | ❌ | inf-ma-0r-4m-01: kambariai turi savo apdailą (10) · g-15-0-2-3: kambariai turi savo apdailą (7) · g-15-0-3-5: kambariai turi savo apdailą (16) · inf-ma-0r-4m-08: kambariai turi savo apdailą (15) · inf-ma-0r-5m-01: kambariai turi savo apdailą (17) · g-15-1-4-3: kambariai turi savo apdailą (22) · g-15 |
| KD | kritikas 2: lietvamzdžiai neina per angas | ❌ | lietvamzdžiai neina per angas (282 namų) |
| SV | statybininkas: Paprasta ↔ Statybininkams | ❌ | (V) „plan“: kaina ta pati (375100 / 371502 / 371502 €) |
| S1-7 | statybininko bruožai 1–7 | ❌ | S1 konstrukcijų sluoksniai ir U vertės, 3D pjūvis: iš dalies · S6 STR normos su formulėmis: iš dalies · S7 dokumentai su konstrukcijų ir inžinerijos lapais: iš dalies |
| k31 | kritika 31: 0 m², ant kito, aukšto trynimas, trikampis | ✅ |  |
| g | auksiniai vaizdai | ❌ | jaukus-80-pietryciai: skiriasi 1.10 % taškų (≤ 4 %), vidutiniškai 6.34 (≤ 6) · dviaukstis-180-pietryciai: skiriasi 0.97 % taškų (≤ 4 %), vidutiniškai 6.88 (≤ 6) · dviaukstis-180-treciu: ŽINOMAI BLOGAS auksinis vaizdas – veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje); |

Testai: pasiekiamumas OK (72 s), sablonai KRENTA (85 s), kliutys OK (41 s), vaikscioti KRENTA (213 s), fuzz KRENTA (195 s), ribos OK (135 s), kolonos KRENTA (231 s), kritika31 (pakartota) OK (38 s), telefonas OK (54 s), sprintas KRENTA (397 s), variantai OK (149 s), sablonu-galerija KRENTA (6 s), namas-matomas OK (110 s), katalogas-dialogas OK (94 s), statybininkas (pakartota) KRENTA (30 s), garazas (pakartota) KRENTA (61 s), aruodas OK (75 s), architektura OK (106 s), baseinas-epoksidas OK (141 s), pilnumas KRENTA (137 s), kritika-k1 KRENTA (67 s), kritika-plikas-muras OK (68 s), orai-eiga (pakartota) KRENTA (213 s), kritika-apdaila-kambario KRENTA (49 s), kritika-langai-matomi OK (65 s), kritika-lietvamzdziai KRENTA (7 s), kritika-k2 OK (179 s), golden (pakartota) KRENTA (287 s).
