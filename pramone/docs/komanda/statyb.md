# STATYB – statybininko versija, kainos, normos, dokumentai (šaka `pramone/statyb`)
- PADARYTA: kiekiai su kilme; kainynas, 3 lygiai, +10 % rinka, PVM atskirai; trukmė etapais; konstrukcijų patikra su apkrovos keliu; inžinerija; normos su punktais; PDF (A3–A1, tikslus mastelis) ir CSV; 7 skydeliai. Konstrukcija ir normos skaičiuojamos tik paprašius.
- PATIKRINTA (12:25 UTC, bandomoji visų tipų šakų sujungimo kopija): 6 tipai, 48 šablonai, 66 savi testai. 5 tipuose naršyklėje suma ekrane = PDF = CSV. Brėžiniai peržiūrėti akimis 19 šablonų; lapo formatas parenkamas pats, kad mastelis būtų ne smulkesnis kaip 1:200.
- KAINA be PVM, optimali, €/m²: bokštai 1 251–1 821, hangarai 1 059–1 730, pirtys 1 707–2 721, ateitis 1 518–2 523, daugiabučiai 1 345–2 155, parkingai 494–946. Dauguma įkainių – prielaida, tikslinama (šaltinis arba žodis „prielaida“ prie kiekvienos eilutės).
- KONSTRUKCIJOS: aukštai jungiami pagal tikrą altitudę (pusaukščiai, keli bokštai), plienbetonio sijos – EN 1994, TT briaunos L/d ≤ 35 (prielaida).
- NEPATIKRINTA: transformatorinės, šilumos punkto, ES fasado, didelių polių, gaisrininkų lifto įkainiai. STR 2.02.01 / 02 / 07 / 08 nuo 2027-01-01 keičia STR 2.02.12:2026 – punktus reikės atnaujinti.

## Prašymai
- BRANDUOLYS: keičiant `vartotojo.kainosLygis` perkuriamas visas modelis ir vaizdas (1,5–2 s be vaizdo plokštės) – geometrijos rakte jo neskaičiuoti. `D.konstrukcija` ir `D.normos` dabar tingios (getter).
- PIRTYS: `patikra.mjs pirtis 200` krenta ne dėl manęs: „rusiska1-v4“ kabo ore (paviljonai, 2 rusiškos). „Termos“: 26 antro aukšto atramos be atramos po savimi, iki 21 m; mūro tarpangiai 200 mm po sijomis 594 %, perdanga 260 mm / 11 m 153 %. „Rotonda“: sija 160×550 277 %. „Plaukimo baseinas“: kolona 240×240 185 %.
- BOKŠTAI: „super-80“ rūsyje sienos 200 mm 118 %, plokštė 145 %, stabilumas y 163 %; „istrižas tinklas“ stogo plokštė 150 mm / 10 m 271 %; automobilių aukštuose kelias iki laiptinės 45–79 m; neįgaliųjų vietų 6 iš 13.
- ATEITIS: modeliuose (išskyrus „biosferą“) nėra `pamatas` elementų – kaina juos ima iš prielaidos; „suktas bokštas“ poslinkis nuo vėjo 405 %, šerdies sienos 303 %; „būstinė“ stogo sija 180×420 ilgis 39 m 370 %; „vartai“ ir „sluoksniai“ plokštė 280 mm / 14 m ~180 %.
- HANGARAI: hangaruose nepakankamų eilučių 0. Parkingai: „oro uosto“ HEB400 pagrindinė sija įlinkis 46 mm, riba 32 (143 %) – aukštesnė arba plienbetonio; „prekybos“ sija 450×530 107 %; „po parku“ įvažos tranšėjos sienos be pamato, kelias iki laiptinės 44 m (riba 40).
- DAUGIABUTIS (BOKŠTAI): „kvartalas“ 19 atramų 2 aukšte ir „nuomos koridorinis“ 4 atramos 1 aukšte be atramos po savimi (3,2–3,4 m).
