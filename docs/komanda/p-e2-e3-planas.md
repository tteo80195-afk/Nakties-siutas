# P – E2 ir E3 planas (pagal KELIONE 4, 7)

## E2 – kamera ir figūrėlė (KELIONE 7)
| Dalis | Kas | Failai | Testas |
|---|---|---|---|
| E2.1 | Trys vaizdai vienoje vietoje: iš viršaus / trečiu asmeniu / pirmu asmeniu; veikia viduje ir lauke | `parts3d/e-view.js`, `ui-shell.js` | `tests/p-kamera.js` |
| E2.2 | Sklandus įėjimas ir išėjimas (pro duris), kamera nepralenda pro sienas (susidūrimai su sienomis, stogu, grindimis) | `parts3d/e-view.js` | `tests/p-kamera.js` |
| E2.3 | Figūrėlė – žmogaus formos aura, dalinai šviečianti (geltona / balta / juoda), be lyties ir kultūros ženklų; ūgis 1,0–2,3 m (nustatomas skaičiumi) | naujas `parts3d/e2-figura.js` | `tests/p-kamera.js` |

## E3 – planas (KELIONE 4)
| Dalis | Kas | Failai | Testas |
|---|---|---|---|
| E3.1 | Iki 3 antžeminių aukštų ir iki 2 rūsių | `model.js`, `app.js` (aukštai) | `tests/p-aukstai.js` |
| E3.2 | Bendros sienos tempimas: vienas kambarys mažėja, kitas didėja (laisvos formos, ir penkiakampiai) | `plan2d.js` | `tests/p-bendra-siena.js` |
| E3.3 | Mygtukas „Slaptas kambarys“ (maskuotė: knygų lentyna, sienos plokštė, veidrodis, grindų liukas), abiejose versijose | naujas `ui-slaptas.js`, `plan2d.js` | `tests/p-slaptas-kambarys.js` |
| E3.4 | Nuovaža: tiesi, kampu 90°, lenkta, zigzagu, nuo −2 iki 1 aukšto; požeminis garažas −1 / −2 | naujas `nuovaza.js`, 3D `parts3d/b3-nuovaza.js` | `tests/p-nuovaza.js` |

Sąmatos eilutės naujiems elementams (nuovaža, slaptas kambarys) – per K (prašymas `→ K`), kol jų nėra – „Trūksta kainos“ eilutė (niekada tyliai neprapuola).
Ribotuvai (kas leidžiama) – E12.

## Papildyta pagal kritiko palyginimą su Cedreo / HomeByMe / Homestyler (2026-12-19)
- **E2:** (6) pirmo asmens režime spustelėjus grindis – nueinama ten, ūgis keičiamas, žvilgsnis tempiant; (9) išsaugomi kameros taškai + trys aiškūs kameros tipai; (7) 2D langelis vienu paspaudimu apkeičiamas su pagrindiniu 3D vaizdu.
- **E3:** (2) judinimo rankenos pažymėtam daiktui 2D ir 3D (judinimo režime) + kelių daiktų pažymėjimas (Shift / rėmelis).
- **E5:** (1) pradžios vedlys „forma + dydis + aukštų skaičius“ greitam startui; (10) šablonai su 3D miniatiūra ir pasirinkimu „palikti / nuimti baldus“.
- **Vėliau:** (14) 360° panoramos ir trumpas pasivaikščiojimo video bendrinimui.
