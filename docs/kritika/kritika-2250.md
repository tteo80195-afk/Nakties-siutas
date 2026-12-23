# Kritika 4 – 22:50 (versija 985cd6db)

Tikrinta realioje sąsajoje (1600×900 ir 390×844): pradžia, Planas, Vidus, Išorė, Aplinka, Sąmata, Statyba, Dokumentai; virtuvės, laiptai, įvažiavimas. Kadrai – `kadrai/2300/`. Kritika 3 (`kritika-2240.md`) galioja visa: naujų pataisų į `naktis-cedreo` po jos dar nebuvo.

## KRITINĖS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K24** | **Įvažiavimas nesiekia garažo nė viename iš 93 namų**: tarp vartų ir trinkelių 3,2–6,8 m vejos (mediana 3,9 m), `01-…`, `02-…`. Matosi pačiame pirmame vaizde. | Danga nuo gatvės iki vartų slenksčio, vartų pločio + 50 cm iš šonų, latakas prie vartų; sąmatoje – tikras plotas. | APLINKA |
| **K25** | **Virtuvėse nėra prijuostės**: 0 iš 71 šablono, nei 3D, nei sąmatoje (`03-…`). Už viryklės ir plautuvės plika dažyta siena – tas pats „pamiršta“, kaip savininko svetainės pavyzdys. | Plytelės, stiklas ar akmuo nuo stalviršio iki spintelių (~60 cm); sąmatoje – plytelės, klijai, glaistas, darbas. Zona `splash` jau yra (`apdaila-zonos.js`), tik niekam netaikoma. | APDAILA |

## SVARBIOS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S34 | **Dvi statybos trukmės tame pačiame ekrane**: viršuje 18,0 mėn., Sąmatoje ir Statyboje 17,6 (kitas namas – 13,1 ir 12,8), `05-…`. | Vienas šaltinis visur. | EKRANAS |
| S35 | Dokumentuose kaina „403 000–410 000 €“, o sąmata – 402 567 €: **tikroji kaina nepatenka į savo intervalą**. | Intervalas apima sąmatą, pvz. „400 000–410 000 €“. | EKRANAS / P |
| S36 | **Atviros plieninės sijos** po lubomis koridoriuje ir svetainėje (`04-…`). Sijų eilučių sąmatoje turi 69 iš 71 namų; aptaisymo ar priešgaisrinės dangos eilutę pagal pavadinimą radau tik 21. | Aptaisyta gipskartoniu (GKF), nuglaistyta ir nudažyta; sąmatoje – aptaisymas. Atvira – tik pasirinkus. | APDAILA + P |
| S37 | „Paprastoje“ versijoje 2D plane **violetiniai sijų užrašai** (HEB160…) guli ant kambarių pavadinimų (`01-…`). | Sijos ir jų užrašai – tik „Statybininkams“. | EKRANAS |
| S38 | Telefone Sąmata, Statyba ir Dokumentai turi **dvi antraštes ir du uždarymo mygtukus** (`06-…`); prarandama ~60 px. | Viena antraštė. | EKRANAS |

## KOSMETINĖS
- Telefone projekto pavadinimas nukirstas iki „Vienaau“ – EKRANAS.
- Juoda užuomina uždengia oro ir paros valdiklius – EKRANAS.
- Atidarius „Vidus“, trečdalį kadro užima artimiausias augalas ir baldo kraštas – GRAFIKA-V.

## Kas gerai
Horizontalaus slinkimo telefone nėra, konsolės klaidų 0, „undefined“ ar „NaN“ tekstuose nėra. Skirtukai ir stalčiai atsidaro, kaina visur ta pati (išskyrus S35).

## Testai → KOKYBĖ
| Testas | Ką gaudo | Dabar |
|---|---|---|
| `kritika-ivaziavimas.js` | veja tarp vartų ir dangos > 60 cm | 0 iš 93 gerų |
| `kritika-prijuoste.js` | virtuvė be prijuostės (3D ir sąmata) | 0 iš 36 gerų (kas 8-as šablonas) |
| `kritika-trukme.js` | skirtinga trukmė tame pačiame ekrane | 2 iš 6 gerai |

## Patarimai koordinatoriui
1. **K24 ir K25 – šiąnakt.** Abi matomos beveik kiekviename name, o priežastis kiekvienai viena; pigiausias didelis pagerinimas.
2. Tada Aruodo K12, K19–K23.
3. S34 ir S35 – viena maža užduotis: skaičiai, kurie nesutampa tarpusavyje, griauna pasitikėjimą visa sąmata.
4. **Nedaryti** naujų virtuvės ar kiemo variantų, kol nesutvarkyti numatytieji.

## Ko netikrinau
S36 dydis paremtas sąmatos eilučių pavadinimais; kadruose sijas mačiau trijuose namuose. Dokumentų PDF neatidariau. Kopijavimo patogumas – kitame rate.
