# Statybininkams versija, 4 ratas 2 dalis (ZINIOS), 14:46 UTC, `kurimas` a6b5b64

`zinios-5.md` tikrino pirmuosius šių tipų šablonus; čia – kiti: daugiabutis `kvartalas-kiemas`, parkingas `po-parku`, futuristinis `dangaus-tiltai`. Visos kortelės, PDF ir 4 CSV atsisiųsti tikrais mygtukais.

## Ar skaičiai sutampa

| | Daugiabutis | Parkingas (požeminis) | Futuristinis |
|---|---|---|---|
| Ekranas, su PVM | 45 645 000 € | 8 626 000 € | 228 621 000 € |
| Sąmatos CSV | 45 645 375,67 | 8 626 251,34 | 228 620 792,53 |
| PDF | 45 645 375,67 | 8 626 251,34 | 228 620 792,53 |
| Kiekis × kaina, skyriai, PVM, eilučių sumos PDF | taip | taip | taip |
| Kodai `iranga/…`, „NaN“ PDF | nėra | nėra | nėra |
| „prielaida – tikslinama“ dalis | 60 % | 48 % | 43 % |

## Kas nelogiška

| # | Kas | Skaičiai | Kam |
|---|---|---|---|
| 1 | **Liftų trys skirtingi skaičiai** (`dangaus-tiltai`) | santraukoje **15**, sąmatoje **45** (16 + 29), „Inžinerijoje“ „reikalingas **66**“. 15 yra vieno bokšto, bokštai trys (modelio branduoliai 15+15+15) | ATEITIS (`tipai/ateitis/pastatai.js`, `index.js` 65 eil.) |
| 2 | Sąmatos liftų eilutės pastaboje **trupmeniniai liftai** | „16,4 × 1,6 m/s; 14,3 × 4 m/s; 14,3 × 5 m/s“ – žmogus skaitys kaip 16 liftų po 4 … | STATYB (`statybininkas/inzinerija.js` ~122: apvalinti) |
| 3 | **Durys** (žr. `zinios-5.md`, dar neištaisyta ir `statyb` cc42f6b) | **1 602** „lauko durys“ po 3 907 € = 6,26 mln. € be PVM, nors liftų durys jau įskaičiuotos „Liftų stotelėse“ (1 174) | STATYB |
| 4 | Požeminis parkingas po parku: **41 500 € vienai vietai** su PVM | vieno vystytojo skelbta požeminės vietos savikaina 12–15 tūkst. € (`KAIN-PARKINGAS-POZEMINIS-SAVIKAINA`; ten vieta po namu, todėl tiesiogiai nelyginama). Klausimas specialistui; didžiausios dalys: konstrukcijos 2,4 mln., statybvietė 0,96 mln., žemės darbai 0,94 mln. € | STATYB / HANGARAI |
| 5 | Baldai: kiekių CSV 900 vnt. (futuristinis), sąmatoje eilutės nėra; kituose dviejuose eilutė „neįskaičiuota“ yra | nevienodai | STATYB |
