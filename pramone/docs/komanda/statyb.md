# STATYB – statybininko versija, kainos, normos, dokumentai (šaka `pramone/statyb`)
- PADARYTA: kiekiai su kilme; kainynas, 3 lygiai, +10 % rinka, PVM atskirai; trukmė etapais; konstrukcijų patikra su apkrovos keliu; inžinerija; normos su punktais; PDF (A3–A1, tikslus mastelis) ir CSV; 7 skydeliai. Konstrukcija ir normos skaičiuojamos tik paprašius.
- PATIKRINTA (12:11 UTC, bandomoji keturių tipų šakų sujungimo kopija): 33 šablonai, 64 savi testai. 3 tipuose naršyklėje suma ekrane = PDF = CSV. Brėžiniai peržiūrėti akimis 10 šablonų: lenkta oda, kupolai, arkos ir šlaitai – tikros formos (`src/dokumentai/formos.js`, iš `meta.vaizdui`).
- KAINA be PVM, optimali, €/m²: bokštai 1 251–1 821, hangarai 1 059–1 730, pirtys 1 707–2 721, ateitis 1 367–2 237. Dauguma įkainių – prielaida, tikslinama (šaltinis arba žodis „prielaida“ prie kiekvienos eilutės).
- LAUKIAMA: daugiabučio ir parkingo tipų – patikrinti tik mano pavyzdiniai modeliai.
- NEPATIKRINTA: transformatorinės, šilumos punkto, ES fasado, didelių polių, gaisrininkų lifto įkainiai. STR 2.02.01 / 02 / 07 / 08 nuo 2027-01-01 keičia STR 2.02.12:2026 – punktus reikės atnaujinti.

## Prašymai
- BRANDUOLYS: keičiant `vartotojo.kainosLygis` perkuriamas visas modelis ir vaizdas (1,5–2 s be vaizdo plokštės) – geometrijos rakte jo neskaičiuoti. `D.konstrukcija` ir `D.normos` dabar tingios (getter).
- PIRTYS: `patikra.mjs pirtis 200` krenta ne dėl manęs: „rusiska1-v4“ kabo ore (paviljonai, 2 rusiškos). „Termos“: 26 antro aukšto atramos be atramos po savimi, iki 21 m; mūro tarpangiai 200 mm po sijomis 594 %, perdanga 260 mm / 11 m 153 %. „Rotonda“: sija 160×550 277 %. „Plaukimo baseinas“: kolona 240×240 185 %.
- BOKŠTAI: „super-80“ rūsyje sienos 200 mm 118 %, plokštė 145 %, stabilumas y 163 %; „istrižas tinklas“ stogo plokštė 150 mm / 10 m 271 %; automobilių aukštuose kelias iki laiptinės 45–79 m; neįgaliųjų vietų 6 iš 13.
- ATEITIS: modeliuose (išskyrus „biosferą“) nėra `pamatas` elementų – kaina juos ima iš prielaidos; „suktas bokštas“ poslinkis nuo vėjo 405 %, šerdies sienos 303 %; „būstinė“ stogo sija 180×420 ilgis 39 m 370 %; „vartai“ ir „sluoksniai“ plokštė 280 mm / 14 m ~180 %.
- HANGARAI: `m.isvestis.karkasas`, `meta.kiekis`, `uzpilas` naudojami; nepakankamų eilučių 0.
