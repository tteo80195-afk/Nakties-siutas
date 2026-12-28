# Naujoko kritika 5 (ZINIOS): Statybininkams versija, kiti trys tipai, 2026-12-28 ~14:16 UTC

`pramone/kurimas` **a6b5b64**; STATYB pataisos tikrintos `pramone/statyb` **985e3b2**. Pirmas šablonas; visos kortelės, PDF ir 4 CSV atsisiųsti tikrais mygtukais.

## Skubiausia: durys sąmatoje (STATYB, `statybininkas/kiekiai.js` 68 eil.)

„Lauko durys“ atpažįstamos pagal `sluoksnis !== 'vidus'`, o ne pagal tai, kokios tai durys.

| Kas | Pasekmė |
|---|---|
| Futuristiniai (visi 10 šablonų): liftų durys (`meta.liftas`) įkainotos kaip lauko durys po 3 520 € | ir dar antrą kartą – jos jau yra „Liftų stotelėse“. `bustine` 84, `tyrimu-centras` 40, `dangaus-tiltai` 1 140, `suktas-bokstas` 798 vnt. |
| Futuristiniai: vidaus patalpų durys (`meta.patalpa`, `sluoksnis: iranga`) irgi „lauko“ | `bustine` sąmatoje 114 lauko durų (401 280 €); didžioji dalis – liftų (84) ir vidaus. Permokėta apie 0,39 mln. € be PVM; `dangaus-tiltai` – apie 5 mln. € be PVM (skaičiuota iš durų kiekio) |
| Atvirkščiai: daugiabučių ir bokštų įėjimo durys (`modelis: durys-lauko`) turi `sluoksnis: vidus` | įkainotos kaip vidaus po 429 €; „Lauko durų“ eilutės nėra |

Siūlymas: liftų duris praleisti; lauko – pagal `modelis: durys-lauko` / `meta.iejimas`; `meta.patalpa` – vidaus.

## Ar skaičiai sutampa – TAIP

| | Daugiabutis | Parkingas | Futuristinis |
|---|---|---|---|
| Ekranas, su PVM | 9 389 000 € | 7 039 000 € | 56 964 000 € |
| Sąmatos CSV | 9 388 939,05 | 7 039 450,96 | 56 963 582,59 |
| PDF | 9 389 000 | 7 039 000 | 56 964 000 |
| Kiekis × kaina, skyriai, PVM | taip | taip | taip |
| Visos eilučių sumos PDF; kodų / NaN | taip; nėra | taip; nėra | taip; nėra |
| „prielaida – tikslinama“ dalis | 60 % | 54 % | 50 % |

## Kas dar nelogiška

| # | Kas | Kam |
|---|---|---|
| 1 | Futuristinis: santraukoje **14 liftų**, sąmatoje **16** | ATEITIS / STATYB |
| 2 | Daugiabutis: elementų žiniaraštyje perdanga P1 – 1 288 m³ monolitinio C30, o sąmatoje daugiausia surenkamos plokštės (4 830 m²) ir 270 m³ monolito | STATYB |
| 3 | „Plytų namas“: sienos įkainotos kaip monolitinis gelžbetonis (1 218 m³, 11 074 m² klojinių), plytos tik apdaila – klausimas, ar taip sumanyta | BOKSTAI |
| 4 | Parkingas: eilutė „Šilumos punktas – 1 kW, 143 €“ | STATYB |
| 5 | Elementų žiniaraštyje lenktai sienai rodoma „t = 13 350“ (tai aukštis, ne storis) | STATYB |
| 6 | Futuristinis: medžiagos „balta“, „terrazzo“ kaip perdangos (1 976 m³ „terrazzo“), sąmatoje pastaba „medžiaga neatpažinta“ | ATEITIS |
| 7 | Futuristinis: skerspjūvis „R900“ reiškia skersmenį 900; rangovas R skaitys kaip spindulį (tūris 4×) – rašyti Ø900 | STATYB |
| 8 | Daugiabutis: 276 m² stiklinių pertvarų (97 tūkst. €) – klausimas, kur jos bute | BOKSTAI |

## STATYB pataisų patikra (985e3b2)

| Iš kritikos 4 | Ištaisyta | Skaičiai |
|---|---|---|
| Polių tūris kaip kvadrato | TAIP | 8 986 → 7 057 m³; 5,24 → 4,11 mln. € |
| Vandentiekio stovų nėra | TAIP | stovai ir magistralės 65 660 m², 1,94 mln. € (šaltinis – Australijos, pažymėti) |
| Instaliuota galia be vienalaikiškumo | TAIP | 3 686 kW instaliuota, 2 329 skaičiuojamoji |
| Aliuminio „kolonos“ žiniaraštyje | TAIP | nebėra |
| Pirties gegnės neįkainotos | iš dalies | sąmatoje +9,7 m³ (0,030 m³/m² stogo); modelyje ir elementų žiniaraštyje jų nėra → PIRTYS |

## `kurimas` a6b5b64: atnaujinimas

Visi 48 šablonai: **0** su > 100 % ir 0 kabančių atramų. Parkingo santraukoje atsirado kaina vienai vietai (20 900 €).
