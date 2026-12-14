# GRK-09: sklypo planas leidimui iš kadastro plano

Sugeneruota: 2026-12-14 06:42 · `node tests/sklypas-ntr.js`

**Planai sintetiniai.** Tikrų NTR kadastro planų repozitorijoje nėra (asmens duomenys), todėl `tests/ntr-planai.js` sugeneravo 3 planus pagal tipinį išrašo plano išdėstymą: riba su numeruotais ribos taškais (apskritimai), kraštinių ilgiai, gretimų sklypų ribos ir sąlyginiai kadastro numeriai, gatvė, ploto užrašas, specialiųjų sąlygų zonos punktyras sklype, koordinačių lentelė LKS-94, šiaurės rodyklė, mastelio liniuotė. Tiesa – `tests/objs/ntr/ntr-tiesa.json`. Su tikrais planais (kitokie šriftai, spalvos, užrašai prie pat ribos) rezultatą dar reikia patikrinti.

| Planas | Failas | Kampai | Atsekimas | Nuokrypis nuo LKS-94 (didž. / vid.) | Plotas (tiesa) | Atstumai iki ribų, m (reikia) |
|---|---|---|---|---|---|---|
| ntr-1 | ntr-1.pdf – vektorinis PDF, M 1:500 | 4 / 4 | 223 ms, prisitraukė: end | 0.7 / 0.4 cm | 1194.0 m² (1193.8) | 7.12 · 13.87 · 7.36 · 13.58 (≥ 3.0) |
| ntr-2 | ntr-2.jpg – telefono nuotrauka, M 1:500 | 6 / 6 | 247 ms, prisitraukė: end | 3.5 / 2.0 cm | 1209.0 m² (1208.2) | 14.85 · **0.23** · **0.16** · 15.03 · 10.54 · 9.97 (≥ 3.0) |
| ntr-3 | ntr-3.jpg – skenuotas, M 1:1000 | 5 / 5 | 211 ms, prisitraukė: end | 1.8 / 1.3 cm | 3424.2 m² (3423.4) | 23.69 · 22.94 · 22.83 · 21.79 · 22.88 (≥ 3.0) |

Nuokrypis matuojamas po atsekimo ir mastelio 2 taškais (1–2 kampai, ilgis iš plano lentelės): sutapdinamas tik poslinkis (be pasukimo ir be mastelio derinimo), todėl jis apima ir atsekimo, ir mastelio paklaidą. Įvedus LKS-94 koordinates jos turi pirmumą: riba imama iš jų, fonas pritaikomas prie jų, o skydelyje rodomas atsektos ribos nuokrypis.

## Naujoko kelias (ntr-1.pdf)

**15 veiksmai**, automatinis vykdymas 16.2 s. KLM įvertis naujokui (kiekvienam veiksmui 1,35 s apsisprendimas + 1,1 s pelė + 0,2 s spustelėjimas; failo pasirinkimas +8 s; kraštinės ilgio radimas plano lentelėje +10 s; 5 simbolių įvedimas) – **~59 s** (tikslas ≤ 300 s). Su tikru naujoku nematuota – tam reikia žmogaus testuotojo.

1. Žingsnis „Išorė ir aplinka“
2. „Sklypas iš kadastro plano“
3. Pasirinkti failą ntr-1.pdf
4. Spustelėti sklypo viduje
5. Mastelis: 1 kampas
6. Mastelis: 2 kampas
7. Įvesti ilgį 38,58 m
8. Enter
9. Įrankis „Įvažiavimas“
10. Įvažiavimo taškas
11. Įvažiavimo taškas
12. Baigti įvažiavimą (Enter)
13. Esc – atgal į vedlį
14. „Lapas M 1:500 (PDF)“
15. „DXF“

## Patikros

| Patikra | Rezultatas | Reikšmė |
|---|---|---|
| ntr-1: riba atsekta (4 kampai) | taip | 4 kampai, 223 ms |
| ntr-1: kampų nuokrypis nuo LKS-94 ≤ 10 cm | taip | didž. 0.7 cm, vid. 0.4 cm |
| ntr-1: plotas | taip | 1194.0 m² (tiesa 1193.8 m²) |
| ntr-1: atstumai iki kiekvienos ribos plane | taip | 4 linijos plane, 4 kraštinės |
| ntr-1: sutampa su normų taisykle „boundary“ | taip | visi ≥ 3.0 m; taisyklė: be pastabų |
| ntr-1: LKS-94 pirmumas (ribos iš koordinačių) | taip | kraštinių ilgių paklaida 0.36 cm; skydelyje atsektos ribos nuokrypis 0.7 cm |
| ntr-1: lapas PDF M 1:500 | taip | 1:500, 87 KB, 12 rodikliai, 4 atstumai |
| ntr-1: lapas DXF | taip | 54 KB, sluoksniai SKLYPAS, IVAZIAVIMAS, MATMENYS, LAPAS, PASTATAS, šiaurės rodyklė yra |
| ntr-2: riba atsekta (6 kampai) | taip | 6 kampai, 247 ms |
| ntr-2: kampų nuokrypis nuo LKS-94 ≤ 10 cm | taip | didž. 3.5 cm, vid. 2.0 cm |
| ntr-2: plotas | taip | 1209.0 m² (tiesa 1208.2 m²) |
| ntr-2: atstumai iki kiekvienos ribos plane | taip | 6 linijos plane, 6 kraštinės |
| ntr-2: sutampa su normų taisykle „boundary“ | taip | yra arčiau nei 3.0 m; taisyklė: klaida |
| ntr-2: LKS-94 pirmumas (ribos iš koordinačių) | taip | kraštinių ilgių paklaida 0.49 cm; skydelyje atsektos ribos nuokrypis 3.5 cm |
| ntr-2: lapas PDF M 1:500 | taip | 1:500, 80 KB, 14 rodikliai, 6 atstumai |
| ntr-2: lapas DXF | taip | 58 KB, sluoksniai SKLYPAS, IVAZIAVIMAS, MATMENYS, LAPAS, PASTATAS, šiaurės rodyklė yra |
| ntr-3: riba atsekta (5 kampai) | taip | 5 kampai, 211 ms |
| ntr-3: kampų nuokrypis nuo LKS-94 ≤ 10 cm | taip | didž. 1.8 cm, vid. 1.3 cm |
| ntr-3: plotas | taip | 3424.2 m² (tiesa 3423.4 m²) |
| ntr-3: atstumai iki kiekvienos ribos plane | taip | 5 linijos plane, 5 kraštinės |
| ntr-3: sutampa su normų taisykle „boundary“ | taip | visi ≥ 3.0 m; taisyklė: be pastabų |
| ntr-3: LKS-94 pirmumas (ribos iš koordinačių) | taip | kraštinių ilgių paklaida 0.43 cm; skydelyje atsektos ribos nuokrypis 1.8 cm |
| ntr-3: lapas PDF M 1:500 | taip | 1:500, 110 KB, 13 rodikliai, 5 atstumai |
| ntr-3: lapas DXF | taip | 56 KB, sluoksniai SKLYPAS, IVAZIAVIMAS, MATMENYS, LAPAS, PASTATAS, šiaurės rodyklė yra |
| ntr-1: įvažiavimas lape | taip | 3.5 m pločio, 2–3 ribos pusėje; 3.0 m pločio, 2–3 ribos pusėje |
| ntr-1: PDF tekstas – spaudas, rodikliai, atstumai, įvažiavimas, LKS | taip | {"pages":1,"stamp":true,"cover":true,"intens":true,"dist":true,"ent":true,"lks":true} |
| E2E: naujokas nuo PDF iki lapo ≤ 5 min | taip | 15 veiksmai, automatiškai 16.2 s, KLM įvertis naujokui ~59 s |
| Klaidų konsolėje nėra | taip | 0 |

Kaip veikia atsekimas: užliejimas nuo spustelėto taško iki tamsių ar raudonų linijų (vietinis popieriaus šviesumas – nuotraukų apšvietimui) → išorinis kontūras → Douglas–Peucker → trumpos kraštinės (ribos taško apskritimas) ir beveik kolinearios kraštinės sujungiamos → kiekvienai kraštinei tiesė mažiausiųjų kvadratų metodu, perkelta į linijos vidurį (tamsumo svorio centras) → kampai – gretimų tiesių sankirtos. Mastelio taškai prisitraukia prie atsektų kampų.
Ribojimai: ribos taškai, esantys arčiau nei ~2 mm plane (1 m M 1:500), sujungiami; taškai ant tiesios ribos (be lūžio) neatsekami – jie atsiranda tik įvedus LKS-94 koordinates; pasuktos nuotraukos šiaurė nenustatoma (tik su koordinatėmis).

Ekrano nuotraukos: `sklypas-ntr-atsekta.png` (riba atsekta ant fono), `sklypas-ntr-plane.png` (atstumai iki kiekvienos ribos ir įvažiavimas), `sklypas-ntr-lapas.png` (lapas „Sklypo planas M 1:500“, PDF 1 psl.).

**Rezultatas: visos patikros tenkinamos.**
