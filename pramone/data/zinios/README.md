# ZINIOS duomenys

Laukai: kodas, tema, reiksme, vienetas, taikymas, saltinis, url, punktas, data, patikrinta.

- `patikrinta: "taip"` – reikšmė matyta nurodyto šaltinio tekste (skaityta įrankiu, ne žmogaus akimis). `"ne"` – nerasta, netiesioginis šaltinis arba neaiškiai ištraukta.
- `reiksme: null` – skaičiaus nerasta, nieko neišgalvota.
- `data` – šaltinio redakcijos data; `nezinoma` – nenustatyta (tikrinta 2026-12-28).
- `taikymas` su „UŽSIENIS“ – ne Lietuvos norma.
- `reiksme` kartais tekstas („50 (…), 40 (…)“) – prieš skaičiuojant perskaitykite `taikymas`.

## kainos.json (kainos ir trukmės)
- Rėžiai rašomi tekstu „min-max“; „nuo X“, „>X“, „~X“ – taip pat tekstas.
- „Išvestinė“ = paskelbta projekto vertė / plotas ar vietos; tai ne normatyvas, gali apimti sklypą, projektavimą, įrangą.
- „PARDAVIMO kaina“ nėra statybos savikaina.
- PL kainos perskaičiuotos kursu 4,4515 zł/EUR; USD ir GBP palikta originalu.
- PVM: žr. `taikymas`. Ne visi šaltiniai jį nurodo – prieš dedant +10 % (PLANAS) patikrinkite.

## apkrovos.json
- LT STR 2.05.04:2003 (vėjo vietovės A/B/C) ir EN 1991 (vietovės 0–IV) yra skirtingos sistemos – nemaišyti.
- Tai duomenys vizualizacijai ir orientaciniam įvertinimui, ne konstrukciniam skaičiavimui; programoje rašyti „konstrukcijas skaičiuoja konstruktorius“.
