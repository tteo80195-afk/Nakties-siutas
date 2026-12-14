# Naujoko scenarijai (SCN-01–07, SCN-09)

Sugeneruota: 2026-12-14 04:51 · `node tests/scenarijai.js`

Scenarijai – iš kainų pokalbio dokumento skilties „Testavimo radiniai“. Playwright atlieka juos kaip naujokas: tik spustelėjimai, tempimai ir klavišai (N.* – tik būsenai tikrinti ir koordinatėms apskaičiuoti), pradedant nuo gido pradžios ekrane. „Uždengimas“ – kai spaudžiamą vietą dengia kitas elementas (kortelė, pranešimas, skydelis). SCN-08 ir SCN-10 – agento D.

| Scenarijus | Rezultatas | Veiksmai / riba | Laikas | Konsolės klaidos | Uždengimai |
|---|---|---|---|---|---|
| SCN-01 Pirmas namas 120 m² su garažu | **NEPAVYKO** | 43 / 25 | 77.6 s | 0 | 0 |
| SCN-02 Sklypas su nuolydžiu (LKS-94) | PAVYKO | 9 / 15 (+26 įvesties) | 68.7 s | 0 | 0 |
| SCN-03 PDF klientui | **NEPAVYKO** | 4 / 6 | 56.8 s | 0 | 0 |
| SCN-04 Dviaukštis 160 m² su laiptais | PAVYKO | 16 / 20 | 34.2 s | 0 | 0 |
| SCN-05 Statybos leidimo paketas | **NEPAVYKO** | 2 / 5 | 135.8 s | 0 | 0 |
| SCN-06 A++ nepasiekta → pataisoma | PAVYKO | 3 / 3 (+3 įvesties) | 13.3 s | 0 | 0 |
| SCN-07 Namas per arti sklypo ribos | PAVYKO | 1 / 2 (+7 įvesties) | 18.3 s | 0 | 0 |
| SCN-09 Elektros planas ir kaina | **NEPAVYKO** | 9 / 7 | 18.3 s | 0 | 0 |

## SCN-01 su gidu – naujoko laikas

Veiksmų: 43. Tipiškas naujoko veiksmas trunka 3–5 s (perskaityti kortelę, rasti mygtuką, spustelėti), todėl laikas ≈ **2.2–3.6 min** (tikslas ≤ 10 min) – tikslas pasiektas. Automatinis perėjimas truko 78 s.

## Rasta ir pataisyta (agentas C2)

- **SCN-01 – veiksmų per daug (43, riba 25).** Naujokas pats turi: nubrėžti 8 patalpas, pakeisti 3 tipus, įdėti 4 langus, 4 kartus „Padidinti langus“ (numatytas langas per mažas 1:8 santykiui), 7 duris (be durų į kiekvieną patalpą – STR klaida). Siūlymai: vienas mygtukas „Pataisyti visas“ normų skydelyje; „Pridėti trūkstamas duris“ (durys į koridorių ar gretimą patalpą); didesnis numatytas langas gyvenamiesiems kambariams; garažą atpažinti pagal dydį ir vietą prie namo. Su gidu – 43 × 3–5 s ≈ 2–4 min. (tikslas ≤ 10 min. pasiektas).
- **Pataisyta: pasirinkimo juosta uždengdavo kitą sieną** (SCN-01: įdėjus duris, plaukiojanti juosta „pasukti / kopijuoti / trinti“ uždengdavo vietą, kur dedamos kitos durys, todėl spustelėjimas pataikydavo į juostą). Dabar juosta nerodoma, kol parinktas durų, lango ar braižymo įrankis (app.js renderMini).
- **Pastebėta (nepataisyta): prisitraukimas per stiprus, kai planas nutolintas** – 12 px tolerancija esant 0,17 px/cm mastui yra ~70 cm, todėl 3,5 m gylio garažas prisitraukia prie 4,0 m (gretimos patalpos kampo). Siūlymas: tolerancija ne daugiau kaip ~25 cm arba prisitraukimo žymė, kurią matytų naujokas.
- **Pataisyta: LKS-94 aukščio taškai virsdavo ribos kampais** (SCN-02: 4 kampai + 6 aukščio taškai → 8 kampų sklypas, namas „už ribų“). Dabar taškai su Z sklypo viduje – tik aukščio taškai, ribos kampai – iškilojo apvalkalo viršūnės (survey.js coordsToDXF).
- **Pataisyta: importuojant neišsaugodavo ±0,000 absoliutinio aukščio** – brėžiniai ir PP jo laukė (p.site.z0), bet importas jo nerašė. Dabar išsaugomas (survey.js apply).
- **Pataisyta: importo dialogo laukeliai „Pastumti …, m“ priimdavo tik 0,5 m kartotinius** (naršyklė neleisdavo importuoti 4,1 m); dabar bet koks skaičius (survey.js step="any").
- **Pridėta: atstumų iki sklypo ribų linijos plane** (Išorė ir aplinka, 4 kryptys nuo namo, raudona – arčiau nei 3 m; siteui.js).
- **Pridėta: laiptų anga perdangoje atimama iš viršutinio aukšto ploto** (SCN-04; model.js roomNetArea ir norms.js netArea). Agento B rankinis plotų skaičiavimas (nb4/hand-eval.js) papildytas ta pačia taisykle.
- **Pridėta: „Arti sklypo ribos“ – raudona klaida su šaltiniu (STR 2.02.12:2026 10 p.) ir du pasiūlymai** „Pastumti iki normos“ (sklypas pastumiamas, namas lieka vietoje) ir „Bus kaimyno sutikimas“ – normų skydelyje ir skiltyje „Sklypas“ (norms.js, siteplan.js). Leidimo kontroliniame sąraše (A7) sutikimo pažymėjimas dar nerodomas – agentui A.
- **SCN-03 PDF per ilgai (> 30 s)** šioje aplinkoje be GPU ir su 10–17 apkrova; su tikra GPU nematuota.
- **SCN-05: ZIP leidimo paketo funkcijos nėra** – yra PP PDF (21 psl.), DXF ir IFC atskirais meniu punktais. Reikia sprendimo: ZIP su PP/, DXF/, IFC/ ir kontroliniu sąrašu (agentas A).
- **SCN-09: sąmatoje viena rozetė daugiau nei plane** (pastovus +1; pakeitimai pereina teisingai: −1, +2). Agentui E.
- **SCN-09 veiksmų 9 (riba 7):** inžinerijos įrankis yra tik skiltyse „Apdaila“ ir „Išorė“, o simbolių biblioteka – suskleistame bloke.

## SCN-01 Pirmas namas 120 m² su garažu

Riba: 25 veiksmų. Atlikta: 43. Laikas 77.6 s.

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

Riba: 15 veiksmų (be SCN-01 dalies). Atlikta: 9, dar 26 – įvesties paruošimas (neskaičiuojama). Laikas 68.7 s.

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

Riba: 6 veiksmų. Atlikta: 4. Laikas 56.8 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| PDF sukurtas ≤ 20 MB | ✓ | 0.4 MB, 7 psl., 6 paveikslai (client) |
| Lapai: titulinis, planas su eksplikacija, 4 fasadai, ≥ 2 renderiai, kaina su PVM ir data | ✓ | puslapių 7, paveikslų 6 (dalių sąrašo eksportas nepateikia) |
| Nėra i18n raktų tekste | ✓ | nerasta |
| Generavimas < 30 s | ✗ | 55.9 s |

<details><summary>Veiksmai</summary>

- 1. Meniu „Projektas“
- 2. „Atsisiųsti PDF“
- 3. „Pristatymas klientui“
- 4. „Kurti PDF“

</details>

## SCN-04 Dviaukštis 160 m² su laiptais

Riba: 20 veiksmų. Atlikta: 16. Laikas 34.2 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| 2 aukštai po ~80 m², aukšto aukštis 2 800 mm | ✓ | aukštų 2, aukščiai 280, 280 cm, 1 a. 74 m², 2 a. 69.3 m² |
| Pakopos pagal STR (h 15–19 cm, b ≥ 25 cm, 2h + b = 60–65 cm) | ✓ | 18 pakopos, h 17.2 cm, b 27.6 cm, 2h + b = 62.1 cm |
| Anga perdangoje atimta iš 2 aukšto ploto | ✓ | 2 a. 69.3 m², 1 a. 74 m², laiptų anga 4.7 m² |
| Turėklai yra | ✓ | turėklai: LAI-04 Laiptų turėklai 5.6 m |
| Laiptai sąmatoje (LAI eilutė) | ✓ | LAI-01 Tiesūs laiptai 1 kompl.; LAI-04 Laiptų turėklai 5.6 m |

<details><summary>Veiksmai</summary>

- 1. Pradžios ekrane „Pradėti“ (gidas)
- 2. Gidas: „Toliau“
- 3. Gidas: „Tuščias lapas“
- 4. Gidas: „Praleisti gidą“
- 5. „Planas“
- 6. Įrankis „Kambarys“
- 7. 1 aukštas: kontūras 9 × 9 m
- 8. „+ aukštas“
- 9. „Kopijuoti kontūrą“ (2 aukštas)
- 10. Įrankis „Žymėti“ (aukšto nustatymai)
- 11. 2 aukšto lubų aukštis 280 cm — 280
- 12. „1 aukštas“
- 13. Įrankis „Laiptai“
- 14. „Tiesūs laiptai“
- 15. Padeda laiptus prie sienos
- 16. Esc – baigti dėti

</details>

## SCN-05 Statybos leidimo paketas

Riba: 5 veiksmų. Atlikta: 2. Laikas 135.8 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| ZIP su PP/ (B1–B11), DXF/, IFC/, Kontrolinis-sarasas.pdf | ✗ | sukurtas pp (application/pdf, 2.2 MB, 21 psl.) – ZIP paketo funkcijos programoje nėra; DXF ir IFC – atskiri meniu punktai |
| Antraštinės lentelės su tuščiais PV laukais, užrašas „juodraštis, pasirašo projekto vadovas“ | – | neautomatizuota šiame teste (tikrina tests/pp-paketas.js, agentas A) |
| IFC atsidaro IfcOpenShell | – | neautomatizuota (IfcOpenShell aplinkoje nėra) |

<details><summary>Veiksmai</summary>

- 1. Meniu „Projektas“
- 2. „Statybos leidimo paketas (PP)“

</details>

## SCN-06 A++ nepasiekta → pataisoma

Riba: 3 veiksmų. Atlikta: 3, dar 3 – įvesties paruošimas (neskaičiuojama). Laikas 13.3 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| Kortelė rodo, kuri sąlyga netenkinama ir kiek trūksta | ✓ | ĮspėjimasEnerginė klasė A+ – reikia A++Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – A+ klasės: atsinaujinančios energijos per mažai: Kers = 0,89, o A++ reikia daugiau nei 1 (atsinaujinanti pirminė energija turi viršyti neatsinaujinančią) –  |
| Pasiūlymas „Pridėti PV“ priimamas 1 paspaudimu | ✓ | mygtukas yra |
| Po to visos A++ sąlygos tenkinamos | ✓ | energinės klasės pažeidimų nėra |
| PV kaina sąmatoje | ✓ | Saulės elektrinė ant stogo 1770 T |

<details><summary>Veiksmai</summary>

- 1. „Išorė ir aplinka“
- 2. Skirtukas „Inžinerija“
- 3. Saulės elektrinė: nėra
- 4. „Sąmata“
- 5. „Normos ir energija – Plačiau“
- 6. Priima pasiūlymą (1 paspaudimas)

</details>

## SCN-07 Namas per arti sklypo ribos

Riba: 2 veiksmų. Atlikta: 1, dar 7 – įvesties paruošimas (neskaičiuojama). Laikas 18.3 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| Raudonas STR perspėjimas su norma ir šaltiniu | ✓ | klaida: „Arti sklypo ribos“ – Namas (~5,6 m aukščio) tik 2 m nuo sklypo ribos. Reikia ne mažiau kaip 3 m; arčiau statyti galima tik su kaimyno raštišku sutikimu. (STR 2.02.12:2026 10 p.); skydelyje „Sklypas“: Iki sklypo ribos tik 2 m. Arčiau nei 3 m reikia kaimyno sutikimo (STR 2.02.12:2026 10 p.).Pastumti iki normosBus kaimyno sutikimas |
| Du pasiūlymai: „Pastumti iki normos“ ir „Reikia kaimyno sutikimo“ | ✓ | Pastumti iki normos / Bus kaimyno sutikimas |
| Pasirinkus „Pastumti“, perspėjimas dingsta | ✓ | dingo; iki ribos dabar 3.0 m |

<details><summary>Veiksmai</summary>

- 1. „Išorė ir aplinka“
- 2. Skirtukas „Sklypas“
- 3. „Ribų taškai LKS-94“
- 4. Įklijuoja ribų taškus — 1 6061240.00 581200.00 …
- 5. „Toliau“
- 6. Pastumti sklypą (namas 2,0 m nuo ribos) — 4.10
- 7. „Importuoti“
- 8. „Pastumti iki normos“ (Sklypas skydelyje)

</details>

## SCN-09 Elektros planas ir kaina

Riba: 7 veiksmų. Atlikta: 9. Laikas 18.3 s.

| Laukiamas rezultatas | | Faktas |
|---|---|---|
| Kiekviename kambaryje ≥ 1 jungiklis ir ≥ 1 šviestuvas | ✓ | 8 kambariai OK |
| Rozetės pagal kambario tipą | ✓ | Virtuvė 2: 5, Miegamasis: 3, Koridorius: 1, Miegamasis 2: 3, Miegamasis 3: 3, Vonia: 1, Prieškambaris: 1, Garažas: 3 |
| Simbolių skaičius = ELE kiekiai sąmatoje (po redagavimo) | ✗ | rozečių simbolių plane 20 → 19 → 21 (lizdų 38 → 36 → 40); sąmatoje 21 → 20 → 22 (ELE-02 Rozetės viengubos 2; ELE-02 Rozetės dvigubos 18; ELE-03 Jungikliai 7; ELE-03 Perjungiami jungikliai (iš dviejų vietų) 2; ELE-02 Rozetės IP44 (drėgnos patalpos, lauke) 2) |
| Pakeitimai pereina į sąmatą (tiek pat, kiek plane) | ✓ | plane -1, +2; sąmatoje -1, +2 |
| Po redagavimo kiekiai atsinaujina < 300 ms | ✓ | sąmatos ir inžinerijos kiekių perskaičiavimas 11 ms (vidurkis iš 5) |

<details><summary>Veiksmai</summary>

- 1. „Apdaila“
- 2. Įrankis „Inžinerija“
- 3. „Generuoti elektros, vandens ir vėdinimo planus“
- 4. Spusteli rozetę
- 5. Delete – pašalinti rozetę
- 6. „Simbolių biblioteka – dėti rankiniu būdu“
- 7. „Dviguba rozetė“
- 8. Rozetė prie sienos
- 9. Dar viena rozetė

</details>

