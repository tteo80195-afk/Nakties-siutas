# GRK-16 Pastabos ir klausimai (RFI) bendradarbiams

Data: 2026-12-14. Kodas: `app/js/rfi.js` (naujas); jungtys: `app/index.html` (meniu „Pastabos ir klausimai (RFI)“, skriptas), `app/js/plan2d.js` (žymeklių sluoksnis), `app/js/app.js` (peržiūros režimo sargai `commit` / `save` / `setProject`, `restore` palieka pastabas), `app/js/model.js` (`strip` – pastabos ne atšaukimo istorijos dalis). Testas: `node tests/rfi.js` – **15/15**.

## Kaip veikia

| Kriterijus | Sprendimas | Testo rezultatas |
|---|---|---|
| Pastaba pritvirtinama prie elemento ID (siena, anga, taškas, vamzdis) | „Pridėti pastabą plane“ → spustelėti elementą. Atpažįstama: inžinerijos taškas ir vamzdis / ortakis (kai inžinerijos sluoksnis matomas), anga, siena (patalpos kraštinė `patalpos ID#kraštinė` arba laisva siena), baldas, patalpa, laisvas taškas. Įrašoma `ref` su ID ir vieta išilgai elemento. | Durys per sąsają (meniu → RFI → spustelėjimas) – tos pačios durys; siena → siena, langas → anga, rozetė → taškas, šalto vandens vamzdis → vamzdis |
| Elementą perkėlus pastaba nepasimeta | Žymeklio vieta kaskart skaičiuojama iš elemento. Perkūrus inžinerijos planą (nauji ID) – pagal automatinio taško raktą `key0`, vamzdis – artimiausias to paties tipo ≤ 1,5 m. Ištrinto elemento pastaba lieka paskutinėje žinomoje vietoje (tuščiaviduris žymeklis, „elementas pašalintas“). | siena Δ40/25 cm, langas Δ30/0, rozetė Δ50/0, vamzdis Δ0/30 – žymekliai pasislinko tiek pat |
| Būsenos atvira → atsakyta → uždaryta, matoma kas ir kada | Žurnalas `log: [{state, who, at, text}]`. Atsakyti galima tik su tekstu; uždaryti – tik atsakytą; „Atverti iš naujo“ – iš atsakytos ar uždarytos. Vardas – laukelis „Jūsų vardas“ (įsimenamas naršyklėje). | „atvira: Inžinierius Petras → atsakyta: Konstruktorius Ona → uždaryta: Rangovas Jonas“ su laiku; neleistini perėjimai atmesti |
| Peržiūros nuoroda be paskyros: rašyti pastabas, bet ne keisti modelio | „Peržiūros nuoroda be paskyros“ – projektas suspaudžiamas (deflate) į adreso dalį `#perziura=…` (šablonui ~15 KB). Atidarius: `App.viewOnly`, įrankiai užrakinti, bet koks modelio pakeitimas per `commit` atstatomas, projektas į svečio projektų sąrašą neįrašomas. Juosta apačioje: „Pridėti pastabą“, „Pastabos (n)“. | Įrankis „Siena“ neįsijungia; patalpos perkėlimas ir pervadinimas atstatyti; svečio pastaba įrašyta |
| RFI sąrašas PDF ir CSV su nuorodomis į lapus | CSV (`;`, UTF-8 su BOM – atsidaro Excel) ir PDF (A4 gulsčias). Lapai: `B-1x` aukšto planas (darbo brėžiniai), `PP-A-xx` PP planas, išorinei sienai ir angai joje – fasadas `B-2x`, inžinerijai – „Elektros planas / Vandentiekis ir kanalizacija / Vėdinimas ir šildymas – N aukštas“ (inžinerinių sistemų PDF). | CSV 5 eilutės + antraštė; PDF 19 KB, 1 lapas, 5 eilutės |

Taip pat: Ctrl+Z modelio pakeitimą atšaukia, bet pastabų nepanaikina; pastabos saugomos projekte (išlieka perkrovus); konsolėje klaidų nėra.

## Riba (serverio nėra)

- Svečio pastabos saugomos **jo naršyklėje** (`localStorage`, raktas pagal projekto ID). Autoriui jos grąžinamos **failu**: svečias spaudžia „Pastabų failas“ (JSON), autorius – „Įkelti pastabų failą“. Sujungiama be dublikatų: ta pati pastaba papildoma tik naujais žurnalo įrašais. Teste: pirmas įkėlimas – 1 nauja ir 1 atnaujinta, antras – 0 / 0.
- Nuorodoje yra **visas projektas** (be fono nuotraukos). Tai – projekto kopija: vėlesni autoriaus pakeitimai į jau išsiųstą nuorodą nepatenka. Daugiau nei 1,8 MB nuorodos nekuriamos (pranešama „Projektas per didelis nuorodai“).
- „Negalima keisti modelio“ užtikrinama naršyklėje (užrakinti įrankiai ir atstatymas per `commit`). Tai ne saugumo priemonė: svečias gali atsisiųsti projekto JSON ir jį keisti savo kopijoje. Autoriaus projekto tai nepaveikia.
- Su paskyra (claude.ai db) pastabos sinchronizuojamos kartu su projektu tik paties autoriaus įrenginiuose. Bendros tikralaikės pastabų lentos keliems žmonėms nėra.

## Ekrano nuotraukos

- `rfi-planas.png` – pastaba prie durų plane (oranžinis žymeklis 1).
- `rfi-kortele.png` – pastabos kortelė: būsena, elementas, lapai, žurnalas su vardais ir laiku.
- `rfi-sarasas.png` – RFI sąrašas su filtru „Visos / Atviros / Atsakytos / Uždarytos“ ir eksportu.
- `rfi-perziura.png` – peržiūros nuoroda be paskyros: juosta „Peržiūros režimas“, svečio pastaba 6.
- `rfi-sarasas.csv`, `rfi-sarasas.pdf` – eksporto pavyzdžiai iš testo.
