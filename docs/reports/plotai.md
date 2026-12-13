# Plotų lentelė pagal LT sąvokas – patikra ranka

Programa: `N.areaTable(p)` (norms.js) – eilutės kiekvienai patalpai ir aukštui, aukštų sumos, suvestinė.
Ekrane: „Sąmata“ → „Normos ir energija“ blokas ir „Plačiau“ → „Plotai“ → „Patalpų plotai pagal aukštus“. PDF: agentas A dėlioja `rows[].cells`.

## Sąvokos ir taisyklės

| Sąvoka | Kaip skaičiuojama |
|---|---|
| Gyvenamasis plotas | gyvenamųjų kambarių (svetainė, valgomasis, miegamieji, vaikų, kabinetas, kino, sporto) grindų plotų suma |
| Pagalbinis plotas | kitų šildomų patalpų (virtuvė, vonios, WC, koridoriai, holai, drabužinės, skalbykla, techninė, sandėliukai, pirtis) suma |
| Naudingasis plotas | gyvenamasis + pagalbinis |
| Bendrasis plotas | naudingasis + negyvenamųjų patalpų (garažo) plotas; terasos ir balkonai **neįskaičiuojami**, rodomi atskirai |
| Terasos / balkonai | atskiros eilutės: terasos ant žemės, balkonai ir terasos ant stogo |
| Statybinis plotas | pagal išorinį sienų kontūrą – kainai už m² palyginti, ne kadastrui |

* Patalpos plotas matuojamas **tarp sienų (pertvarų) paviršių**: kiekviena patalpos kraštinė pastumiama į vidų per pusę tos sienos storio (išorinė ar vidinė), kampai sukertami tiksliai. Ankstesnė formulė (`N.roomNetArea`) kampus atimdavo du kartus – naudingasis plotas buvo 0,2–0,7 % per mažas.
* **Dalys žemiau 1,6 m neįskaičiuojamos.** Šaltinis: STR 2.02.01:2004 „Gyvenamieji pastatai“ 4.24 p. – „patalpos plotas – horizontalus grindų plotas, matuojamas tarp sienų (pertvarų) paviršiaus, m². Į patalpų plotą neįskaitomi pastogėse esančių patalpų plotai … kai jų aukštis nuo grindų iki lubų … mažesnis kaip 1,6 m“ (tekstas patikrintas e-seimas suvestinėje redakcijoje; reglamentas galioja iki 2026-12-31). Ta pati taisyklė buvo NT kadastrinių matavimų taisyklėse (2002 m. redakcija negalioja nuo 2025-07-01) – **galiojančios redakcijos punktą patikrinti**. STR 2.02.12:2026 „Pastatai“ (nuo 2027-01-01) šios taisyklės nekartoja.
* 1,6 m riba skaičiuojama pagal tą pačią stogo geometriją kaip 3D ir sąmata (`N.Attic.ceilAt`): tinklelis kas 20 cm, kvadratėliai, kuriuos kerta riba, smulkinami iki 5 cm; tarp mazgų aukštis tiesinis (šlaitai plokšti), žemoji dalis apkarpoma patalpos kontūru.

## Patikra ranka

Rankinis skaičiavimas (nepriklausomas kodas, `scratchpad/nb4/hand-eval.js`):
* patalpos grynasis plotas = (a − t₁/2 − t₂/2) × (b − t₃/2 − t₄/2), sienos tipas nustatomas savarankiškai (ar už kraštinės yra kita patalpa);
* žemoji dalis: stogas iš plokštumų, todėl dalis, kurioje h ≥ 1,6 m, – stačiakampis; jo kraštinės randamos dalijimu pusiau išilgai namo ašių (tikslumas < 0,01 mm); žema dalis = grynasis plotas − sankirta su tuo stačiakampiu.

Reikalavimas ±0,5 %. Rezultatas: visi skirtumai ≤ 0,02 %.

| Šablonas | Rodiklis | Programa, m² | Ranka, m² | Skirtumas |
|---|---|---|---|---|
| vila-220 | gyvenamasis | 204,3 | 204,3 | +0,000 % |
| vila-220 | pagalbinis | 135,72 | 135,72 | +0,000 % |
| vila-220 | naudingasis | 340,02 | 340,02 | +0,000 % |
| vila-220 | bendrasis | 379,22 | 379,22 | +0,000 % |
| vila-220 | neiskaiciuota | 0 | 0 | +0,000 % |
| l-150 | gyvenamasis | 131,37 | 131,37 | +0,000 % |
| l-150 | pagalbinis | 57,24 | 57,24 | +0,000 % |
| l-150 | naudingasis | 188,61 | 188,61 | +0,000 % |
| l-150 | bendrasis | 188,61 | 188,61 | +0,000 % |
| l-150 | neiskaiciuota | 0 | 0 | +0,000 % |
| su-garazu-180 | gyvenamasis | 133,38 | 133,38 | +0,000 % |
| su-garazu-180 | pagalbinis | 80,91 | 80,91 | +0,000 % |
| su-garazu-180 | naudingasis | 214,28 | 214,28 | +0,000 % |
| su-garazu-180 | bendrasis | 249,92 | 249,92 | +0,000 % |
| su-garazu-180 | neiskaiciuota | 0 | 0 | +0,000 % |
| klasika-mansarda | gyvenamasis | 107,03 | 107,03 | +0,001 % |
| klasika-mansarda | pagalbinis | 93,27 | 93,27 | +0,001 % |
| klasika-mansarda | naudingasis | 200,3 | 200,3 | +0,001 % |
| klasika-mansarda | bendrasis | 200,3 | 200,3 | +0,001 % |
| klasika-mansarda | neiskaiciuota | 13,56 | 13,56 | -0,012 % |
| pusantro-160 | gyvenamasis | 119,66 | 119,66 | +0,001 % |
| pusantro-160 | pagalbinis | 111,35 | 111,35 | +0,001 % |
| pusantro-160 | naudingasis | 231,01 | 231,01 | +0,001 % |
| pusantro-160 | bendrasis | 252,39 | 252,39 | +0,001 % |
| pusantro-160 | neiskaiciuota | 17,38 | 17,38 | -0,009 % |
| mansarda-130 | gyvenamasis | 111,31 | 111,31 | -0,001 % |
| mansarda-130 | pagalbinis | 96,03 | 96,03 | +0,000 % |
| mansarda-130 | naudingasis | 207,34 | 207,34 | -0,001 % |
| mansarda-130 | bendrasis | 207,34 | 207,34 | -0,001 % |
| mansarda-130 | neiskaiciuota | 9,09 | 9,08 | +0,017 % |
| barn-15 | gyvenamasis | 89,56 | 89,56 | +0,001 % |
| barn-15 | pagalbinis | 113,29 | 113,29 | +0,001 % |
| barn-15 | naudingasis | 202,85 | 202,85 | +0,001 % |
| barn-15 | bendrasis | 202,85 | 202,85 | +0,001 % |
| barn-15 | neiskaiciuota | 8,28 | 8,28 | -0,017 % |

Neįskaičiuotos dalies (žemiau 1,6 m) skirtumas tikrinamas absoliučiai: ≤ 0,05 m² arba 0,5 %.
Ribotumas: rankinis skaičiavimas naudoja tą patį stogo modelį (`N.Attic.ceilAt` – kaip 3D ir sąmatoje), todėl jis tikrina ploto skaičiavimą (kontūrus, sienų storius, 1,6 m ribą), o ne patį stogo modelį. Visi 7 šablonai stačiakampiai, su vienu stogo stačiakampiu; L formos namams su sniego slėniais lyginta nebuvo.
Testas kartojamas `check.sh` (scratchpad/nb4/normtest.js, 7 šablonai × 5 rodikliai).
