# Naujoko scenarijai (SCN-01–07, SCN-09)

Sugeneruota: 2026-12-14 04:42 · `node tests/scenarijai.js`

Scenarijai – iš kainų pokalbio dokumento skilties „Testavimo radiniai“. Playwright atlieka juos kaip naujokas: tik spustelėjimai, tempimai ir klavišai (N.* – tik būsenai tikrinti ir koordinatėms apskaičiuoti), pradedant nuo gido pradžios ekrane. „Uždengimas“ – kai spaudžiamą vietą dengia kitas elementas (kortelė, pranešimas, skydelis). SCN-08 ir SCN-10 – agento D.

| Scenarijus | Rezultatas | Veiksmai / riba | Laikas | Konsolės klaidos | Uždengimai |
|---|---|---|---|---|---|
| SCN-01 Pirmas namas 120 m² su garažu | **NEPAVYKO** | 43 / 25 | 65.9 s | 0 | 0 |
| SCN-02 Sklypas su nuolydžiu (LKS-94) | PAVYKO | 9 / 15 (+26 įvesties) | 53.0 s | 0 | 0 |
| SCN-03 PDF klientui | **NEPAVYKO** | 4 / 6 | 43.2 s | 0 | 0 |
| SCN-05 Statybos leidimo paketas | **NEPAVYKO** | 2 / 5 | 103.0 s | 0 | 0 |

## SCN-01 su gidu – naujoko laikas

Veiksmų: 43. Tipiškas naujoko veiksmas trunka 3–5 s (perskaityti kortelę, rasti mygtuką, spustelėti), todėl laikas ≈ **2.2–3.6 min** (tikslas ≤ 10 min) – tikslas pasiektas. Automatinis perėjimas truko 66 s.

## SCN-01 Pirmas namas 120 m² su garažu

Riba: 25 veiksmų. Atlikta: 43. Laikas 65.9 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| Šildomas bendrasis plotas 120 m² ± 3 % | ✓ | 120 m² (naudingasis 100 m², miegamųjų 3) |
| Garažas – nešildoma zona, į šildomą plotą neįskaičiuojamas | ✓ | garažo klasė „neg“, naudingasis plotas be garažo 100 m² |
| Stogas automatiškai per abu tūrius | ✓ | virš namo: taip, virš garažo: taip |
| 0 kritinių STR klaidų | ✓ | 0 klaidų, įspėjimų 1 |
| Sąmata sugeneruota (> 0 eilučių, suma su PVM) | ✓ | 153 eilučių, 146 670 T |
| Energinės klasės kortelė rodo C1 | ✓ | yra |

<details><summary>Veiksmai</summary>

- 1. Pradžios ekrane „Pradėti“ (gidas)
- 2. Gidas: „Toliau“ (Sveiki)
- 3. Gidas: „Tuščias lapas“
- 4. Gidas: „Toliau“ (sklypas – vėliau)
- 5. Nutolinti planą
- 6. Nutolinti planą
- 7. Nubrėžia kambarį 1 (7×5.5 m)
- 8. Nubrėžia kambarį 2 (4.6×4 m)
- 9. Nubrėžia kambarį 3 (4.6×1.5 m)
- 10. Nubrėžia kambarį 4 (4×4.1 m)
- 11. Nubrėžia kambarį 5 (3.8×4.1 m)
- 12. Nubrėžia kambarį 6 (3.8×1.9 m)
- 13. Nubrėžia kambarį 7 (3.8×2.2 m)
- 14. Nubrėžia garažą 5,8×3,5 m prie namo
- 15. Gidas: „Toliau“ (sienos nubrėžtos)
- 16. Spusteli didžiausią kambarį
- 17. Tipas „Virtuvė“ (virtuvė su svetaine)
- 18. Spusteli garažą
- 19. Tipas „Garažas“
- 20. Spusteli mažą kambarį prie įėjimo
- 21. Tipas „Prieškambaris“
- 22. Gidas: „Toliau“ (kambariai)
- 23. Langas 1 išorinėje sienoje
- 24. Langas 2 išorinėje sienoje
- 25. Langas 3 išorinėje sienoje
- 26. Langas 4 išorinėje sienoje
- 27. Įrankis „Durys“
- 28. Lauko durys
- 29. „Sąmata“
- 30. „Normos ir energija – Plačiau“
- 31. „Padidinti langus“ (normų pasiūlymas)
- 32. „Padidinti langus“ (normų pasiūlymas)
- 33. „Padidinti langus“ (normų pasiūlymas)
- 34. „Padidinti langus“ (normų pasiūlymas)
- 35. „Planas“
- 36. Įrankis „Durys“
- 37. Garažo lauko durys
- 38. Vidaus durys 2
- 39. Vidaus durys 3
- 40. Vidaus durys 4
- 41. Vidaus durys 5
- 42. Vidaus durys 6
- 43. Vidaus durys 7

</details>

## SCN-02 Sklypas su nuolydžiu (LKS-94)

Riba: 15 veiksmų (be SCN-01 dalies). Atlikta: 9, dar 26 – įvesties paruošimas (neskaičiuojama). Laikas 53.0 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| Sklypas nubrėžtas tiksliai (kampai ± 10 mm) | ✓ | 4 kampai, 30 × 40 m (laukta 30 × 40 m) |
| Šiaurė teisinga | ✓ | šiaurės kryptis 0° (LKS-94 X ašis – plano viršus) |
| ±0,000 susietas su absoliutine altitude | ✓ | ±0,000 = 100.93 m; aukščio taškų 10 |
| Cokolio aukštis matomas pjūvyje | ✓ | pjūvio žymės: 4021 · ±0,000 · 1 a. grindys · −0,450 · Žemė |
| Žemės darbų kiekis (m³) sąmatoje | ✓ | Žemės darbai šlaite – iškasa ir išvežimas 35.5 m³; Lauko tinklų tranšėjų kasimas 37.7 m³; Tranšėjų užpylimas gruntu ir sutankinimas 28.6 m³ |
| Atstumų iki ribų linijos rodomos | ✓ | plane 4 linijos (15,0 m, 15,0 m, 6,1 m, 6,1 m); skydelyje „Sklypas“ mažiausias atstumas 6.1 m |

<details><summary>Veiksmai</summary>

- 1. Pradžios ekrane „Pradėti“ (gidas)
- 2. Gidas: „Toliau“
- 3. Gidas: „Tuščias lapas“
- 4. Gidas: „Praleisti gidą“ (namas – kaip SCN-01)
- 5. „Planas“
- 6. Įrankis „Kambarys“
- 7. Nutolinti planą
- 8. Nutolinti planą
- 9. Nubrėžia kambarį 1 (7×5.5 m)
- 10. Nubrėžia kambarį 2 (4.6×4 m)
- 11. Nubrėžia kambarį 3 (4.6×1.5 m)
- 12. Nubrėžia kambarį 4 (4×4.1 m)
- 13. Nubrėžia kambarį 5 (3.8×4.1 m)
- 14. Nubrėžia kambarį 6 (3.8×1.9 m)
- 15. Nubrėžia kambarį 7 (3.8×2.2 m)
- 16. Nubrėžia garažą 5,8×3,5 m prie namo
- 17. Įrankis „Žymėti“
- 18. Spusteli didžiausią kambarį
- 19. Tipas „Virtuvė“ (virtuvė su svetaine)
- 20. Spusteli garažą
- 21. Tipas „Garažas“
- 22. Spusteli mažą kambarį prie įėjimo
- 23. Tipas „Prieškambaris“
- 24. Įrankis „Langas“
- 25. Langas 1 išorinėje sienoje
- 26. Langas 2 išorinėje sienoje
- 27. Langas 3 išorinėje sienoje
- 28. Langas 4 išorinėje sienoje
- 29. Įrankis „Durys“
- 30. Lauko durys
- 31. „Išorė ir aplinka“
- 32. „Ribų taškai LKS-94“
- 33. Įklijuoja 4 kampus ir 6 aukščio taškus — 1 6061240.00 581200.00 100.00 …
- 34. „Toliau“
- 35. „Importuoti“

</details>

## SCN-03 PDF klientui

Riba: 6 veiksmų. Atlikta: 4. Laikas 43.2 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| PDF sukurtas ≤ 20 MB | ✓ | 0.4 MB, 7 psl., 6 paveikslai (client) |
| Lapai: titulinis, planas su eksplikacija, 4 fasadai, ≥ 2 renderiai, kaina su PVM ir data | ✓ | puslapių 7, paveikslų 6 (dalių sąrašo eksportas nepateikia) |
| Nėra i18n raktų tekste | ✓ | nerasta |
| Generavimas < 30 s | ✗ | 42.4 s |

<details><summary>Veiksmai</summary>

- 1. Meniu „Projektas“
- 2. „Atsisiųsti PDF“
- 3. „Pristatymas klientui“
- 4. „Kurti PDF“

</details>

## SCN-05 Statybos leidimo paketas

Riba: 5 veiksmų. Atlikta: 2. Laikas 103.0 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| ZIP su PP/ (B1–B11), DXF/, IFC/, Kontrolinis-sarasas.pdf | ✗ | sukurtas pp (application/pdf, 2.2 MB, 21 psl.) – ZIP paketo funkcijos programoje nėra; DXF ir IFC – atskiri meniu punktai |
| Antraštinės lentelės su tuščiais PV laukais, užrašas „juodraštis, pasirašo projekto vadovas“ | – | neautomatizuota šiame teste (tikrina tests/pp-paketas.js, agentas A) |
| IFC atsidaro IfcOpenShell | – | neautomatizuota (IfcOpenShell aplinkoje nėra) |

<details><summary>Veiksmai</summary>

- 1. Meniu „Projektas“
- 2. „Statybos leidimo paketas (PP)“

</details>

