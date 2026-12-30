# 3. DXF / DWG ir IFC lūkesčiai Lietuvoje (vienbutis namas)

ŽINIOS, 2026-12-30. Kam: STATYBININKUI. Kodas nekeistas.

**Patikimumas:** `tiesiogiai` – atvertas puslapis ar aktas (įrankio ištrauka); `santrauka` – paieškos ištrauka ar antrinis šaltinis; `nerasta`.

## Svarbiausia

1. **Statybą leidžiančiam dokumentui sklypo sprendinių erdviniai duomenys teikiami DWG, ne DXF** (nuo 2024-11-01). Programa rašo tik DXF – vartotojui tai reikia pasakyti („atidarykite CAD programa ir įrašykite kaip DWG“).
2. **DWG turi būti LKS-94 koordinatėse ir turėti bent vieną plotinį objektą sluoksnyje `P-RIBA`.** Programa LKS-94 taškus moka įkelti (`survey.js`), bet DXF eksportuoja vietinėmis koordinatėmis (cm) be `P-RIBA`.
3. **IFC privačiam vienbučiam namui privalomos versijos ar savybių neradau.** BIM privalomas viešųjų pirkimų vykdytojams nuo vertės ribų.

## 1. Erdvinių duomenų DWG (įsak. D1-365, 2024-10-28, galioja nuo 2024-11-01)

| Reikalavimas | Turinys | Šaltinis | Patikimumas |
|---|---|---|---|
| Kas teikiama | projektinių pasiūlymų ir techninio darbo projekto statinių išdėstymo plano sprendiniai | [D] 1 p. | tiesiogiai [I] |
| Formatas | DWG, 2013 arba 2018 m. versija | [D] | santrauka |
| Koordinatės | LKS-94; aukščiai – LAS07 | [D] 3 p. | santrauka |
| Kodai | objekto kodas iš dėmenų įrašomas į DWG `Layer` | [D] | santrauka |
| Riba | bent vienas **plotinis** objektas su pirmais dėmenimis `P-RIBA` (uždara polilinija arba štrichuotė) | [D] 1 pr. 1.3 p., [Ž] | santrauka |
| Turinys | tik projektiniai sprendiniai (ne topografija) | [M] | tiesiogiai |
| Aukštis | taškiniam objektui gali būti bloko atributas `Proj_aukstis` (LAS07) | [M] | tiesiogiai |
| Kodavimo būdai | 1 priedas – NSIK; 2 priedas – pagal STR 1.01.03:2017 | [F], [V] | tiesiogiai |
| Bylos vardas | `tipas_dalis_klasifikatorius_versija_pavadinimas.dwg`, pvz. `BB_AP_NSIK_1_namas.dwg`; dalis `AP`, versija `1`, pavadinime tik raidės ir skaičiai, ≤ 50 ženklų | [F] | tiesiogiai |
| Tipų kodai | BAA pasiūlymai, BAB techninis darbo, BB supaprastintas; BCA, BCB, BD – rekonstravimas | [F], [M] | tiesiogiai |

**Nerasta:** pilna 1 ir 2 priedų kodų lentelė (pastato, įvažiavimo, tinklų sluoksnių tikslūs vardai) – e-seimas priedai neatsivėrė. **Prieš programuojant atsisiųsti D1-365 priedus** [D]; kodų nespėlioti.

**Ar privaloma supaprastintam vienbučio projektui:** tipas `BB` (supaprastintas) specifikacijoje yra, tad teikiama; vienbučiams taikomų išimčių neradau (patikimumas: santrauka).

## 2. Brėžinių (CAD) sluoksniai apskritai

- Privalomo sluoksnių vardų sąrašo architektūriniams brėžiniams (sienos, langai, matmenys) **neradau**.
- Lietuvoje galioja LST EN ISO 13567 (CAD sluoksnių sandara) – savanoriškas standartas; viešojo sektoriaus BIM-LT CAD standarto projektas juo remiasi [C] (santrauka).
- Programos sluoksniai `SIENOS, ANGOS, MATMENYS, TEKSTAS, BALDAI, FASADAI, PJUVIAI, APLINKA, UZPILDAS, RASTAI, ANGU_ZYMES, REVIZIJOS` – aiškūs, keisti nebūtina.
- Brėžinių braižymo taisyklės STR 1.05.08:2003 yra atskiras aktas; ar galioja po 2027-01-01 ir ką reikalauja sluoksniams – netikrinta.

## 3. IFC

| Klausimas | Atsakymas | Šaltinis | Patikimumas |
|---|---|---|---|
| Kam privalomas BIM | viešųjų pirkimų vykdytojams; nuo 2026-01-01 pastatams nuo 1,5 mln. € su PVM | [B] (LRV nutarimas 1061, 866 pakeitimas) | tiesiogiai |
| Privačiam namui | pareigos neradau | [B] | tiesiogiai |
| IFC versija | privalomos privačiam projektui neradau; pavyzdys iš savivaldybės įmonės BIM plano: IFC4 „Reference View“ arba IFC 2x3 „Coordination View 2.0“ | [E] | santrauka |
| Privalomos savybės | neradau; viešųjų pirkimų atveju jas nustato užsakovas ir ministro tvarkos aprašas (LOD lentelės) | [L] | santrauka |

**Programoje (perskaičiau `ifc.js`):** IFC4; `Pset_WallCommon` (IsExternal, LoadBearing); kiekiai sienoms, perdangoms, patalpoms. Tai atitinka [E] pavyzdžio versiją.

**Pastaba STATYBININKUI:** `LoadBearing` šiuo metu lygus „išorinė siena“, todėl laikanti vidinė siena eksportuojama kaip nelaikanti. Jei modelis to nežino – savybės verčiau nerašyti.

## 4. Siūlomi darbai (pagal vertę)

1. DXF sklypo plano variantas **LKS-94 koordinatėmis** (kai sklypo taškai įkelti) su uždara polilinija sluoksnyje `P-RIBA` ir siūlomu bylos vardu `BB_AP_NSIK_1_….dxf`. Kitus kodus – tik iš D1-365 priedų.
2. Prie eksporto aiškus sakinys: „Infostatybai reikia DWG (2013/2018) – konvertuokite CAD programa; patikrina projektuotojas“.
3. DWG rašymo bibliotekos neįtraukti be licencijos patikros (žinoma LibreDWG yra GPL – netinka; šiame tyrime netikrinta).

## Šaltiniai (atverta 2026-12-30)

- [D] https://e-seimas.lrs.lt/rs/legalact/TAD/908e82c2956c11ef955ff95815eb5ce5/ (paieškos ištrauka; puslapis tiesiogiai neatsivėrė)
- [I] https://www.infolex.lt/ta/983351 (tik pradžia)
- [Ž] https://www.planuojustatau.lt/lt/zis_duk
- [M] https://am.lrv.lt/public/canonical/1728977802/14219/10-11%20mokymai_NSIK_DWG_.pdf (AM mokymų medžiaga, ne teisės aktas)
- [F] https://www.planuojustatau.lt/lt/node/825
- [V] https://cms.ssva.lt/en/news/erdviniai-duomenys-naujas-statybos-sektoriaus-raidos-etapas
- [C] https://statyba40.lt/wp-content/uploads/2021/02/BIM_LT-WP1-ND-U1-R16-CAD_standartas-v_03_S0_PVG_SV.pdf
- [B] https://statyba40.lt/titulinis/privalomas-bim-metodu-taikymas/
- [E] https://www.vilniausvystymas.lt/uploads/BIM/B3_B4_B5_04-A%20-%20Projekto%20%C4%AFgyvendinimo%20planas.pdf
- [L] https://e-tar.lt/rs/legalact/4d35d951421011f0b070ee7f1ceefc75/
