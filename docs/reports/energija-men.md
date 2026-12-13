# Mėnesinis energijos balansas – palyginimas su metiniu metodu

Kodas:
- `app/js/engineering.js`: `Eng.CLIMATE`, `Eng.monthly`, `Eng.monthlyHTML`;
- `app/js/norms.js` (agento B failas, siauri pakeitimai):
  - `energy()` grąžina `solW` – kiekvieno lango azimutą ir efektyvų plotą g · F_F · F_sh · A;
  - `N.Norms.U` papildytas `hdd`, `seasonH`, `qInt`, `aT`;
  - energijos skydelyje po „Kur namas praranda šilumą“ – viena eilutė, kviečianti diagramą.

## Metodas

EN ISO 13790 (dabar EN ISO 52016-1) mėnesinis metodas, supaprastintas. Kiekvienam mėnesiui m:

- Q_nuost = H · (20 − θe,m) · t_m / 1000, kWh. H = H_tr + H_ve imamas iš `N.Norms.energy` – tas pats kaip metiniame metode;
- Q_vid = 2,5 W/m² · A_h · t_m / 1000;
- Q_saul = Σ langų (g · F_F · F_sh · A) · I_m(azimutas). Efektyvus plotas – tas pats kaip metiniame metode: g 0,5 × rėmo dalis 0,7 × šešėliavimas 0,8 (rūsyje 0,5, stoglangiams 0,9);
- γ = (Q_vid + Q_saul) / Q_nuost; η = (1 − γ^a) / (1 − γ^(a+1)), a = 4 (kaip metiniame metode);
- Q_H,m = max(0, Q_nuost − η · (Q_vid + Q_saul)).

### Klimato duomenys

**Temperatūra.** LHMT „Standartinė klimato norma 1991–2020 m.“ (parengta 2021-12-15, meteo.lt), **Vilniaus stotis**, °C:

| Sau | Vas | Kov | Bal | Geg | Bir | Lie | Rgp | Rgs | Spa | Lap | Grd | Metai |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| −3,7 | −3,1 | 0,7 | 7,4 | 12,9 | 16,3 | 18,5 | 17,6 | 12,6 | 6,8 | 1,9 | −2,0 | 7,2 |

**Saulės spinduliuotė vertikaliam paviršiui.** PVGIS 5.2 (Europos Komisijos JRC), SARAH-2, 2005–2020 m. vidurkis, Vilnius 54,69° š. pl., 25,28° r. ilg. Įrankis PVcalc, polinkis 90°, 8 kryptys, kWh/m²:

| Kryptis | Sau | Vas | Kov | Bal | Geg | Bir | Lie | Rgp | Rgs | Spa | Lap | Grd | Metai | Spa–Bal |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Š | 5,1 | 9,3 | 18,5 | 27,2 | 41,0 | 49,4 | 46,3 | 34,0 | 21,8 | 12,4 | 5,7 | 3,7 | 274 | 82 |
| ŠR | 5,3 | 10,6 | 24,6 | 41,6 | 61,6 | 69,4 | 63,7 | 50,8 | 30,2 | 15,0 | 5,9 | 3,7 | 382 | 107 |
| R | 13,5 | 23,4 | 45,8 | 72,4 | 92,5 | 97,0 | 90,1 | 81,9 | 55,0 | 31,1 | 11,6 | 7,9 | 622 | 206 |
| PR | 29,2 | 42,2 | 67,4 | 94,7 | 105,1 | 103,9 | 100,2 | 100,2 | 79,4 | 53,4 | 21,8 | 17,4 | 815 | 326 |
| P | 35,8 | 52,0 | 78,9 | 100,8 | 99,5 | 94,2 | 95,7 | 101,3 | 91,7 | 66,2 | 27,3 | 22,6 | 866 | 384 |
| PV | 25,5 | 40,1 | 67,7 | 93,9 | 99,5 | 100,2 | 99,4 | 97,7 | 81,9 | 53,5 | 21,4 | 17,5 | 798 | 320 |
| V | 10,6 | 21,4 | 45,6 | 72,6 | 89,6 | 97,3 | 93,8 | 82,5 | 58,3 | 31,7 | 11,3 | 7,7 | 622 | 201 |
| ŠV | 5,1 | 10,2 | 25,4 | 45,1 | 63,6 | 73,4 | 69,6 | 55,3 | 33,6 | 15,3 | 5,8 | 3,7 | 406 | 111 |

Spalio–balandžio sumos atitinka metinio metodo lentelę (`norms.js` SOLAR: P 380, Š 100, R/V 230). Tai patvirtina, kad metinio metodo duomenys yra šildymo sezono vertės.

`N.Sun` duoda tik saulės padėtį (be debesuotumo), todėl spinduliuotei naudotas PVGIS.

## Rankinis patikrinimas – seimos-100

Duomenys iš `N.Norms.energy`:
- H = 95,96 W/K (H_tr 80,01 + H_ve 15,94);
- A_h = 128,81 m².

Šios vertės jau su B pataisa (`energy()` šildomą plotą dabar ima iš `netArea()`, žr. `energija-patikra.md`): A_h 128,39 → 128,81 m², metinis qh 47,90 → 47,74 kWh/m². Mėnesinis metodas tą patį A_h naudoja vidaus pritekėjimui, todėl skirtumas tarp metodų dėl pataisos nepakito (+5,5 %).

Langų efektyvūs plotai g·F·A, m²:
- šiaurė 2,562;
- pietūs 2,408;
- vakarai 0,773.

| Mėn. | θe | Q_nuost | Q_vid | Q_saul | γ | η | Q_H ranka | Programa |
|---|---|---|---|---|---|---|---|---|
| Sausis | −3,7 | 1692 | 240 | 107 | 0,205 | 0,999 | 1345 | 1345 |
| Vasaris | −3,1 | 1490 | 216 | 166 | 0,256 | 0,997 | 1109 | 1109 |
| Kovas | 0,7 | 1378 | 240 | 273 | 0,372 | 0,988 | 872 | 872 |
| Balandis | 7,4 | 871 | 232 | 369 | 0,690 | 0,917 | 320 | 320 |
| Gegužė | 12,9 | 507 | 240 | 414 | 1,289 | 0,688 | 57 | 57 |
| Birželis | 16,3 | 256 | 232 | 429 | 2,584 | 0,382 | 4 | 4 |
| Liepa | 18,5 | 107 | 240 | 422 | 6,174 | 0,162 | 0 | 0 |
| Rugpjūtis | 17,6 | 171 | 240 | 395 | 3,703 | 0,269 | 1 | 1 |
| Rugsėjis | 12,6 | 511 | 232 | 322 | 1,083 | 0,767 | 87 | 87 |
| Spalis | 6,8 | 942 | 240 | 216 | 0,483 | 0,971 | 500 | 500 |
| Lapkritis | 1,9 | 1250 | 232 | 89 | 0,257 | 0,997 | 931 | 931 |
| Gruodis | −2,0 | 1571 | 240 | 70 | 0,197 | 0,999 | 1262 | 1262 |
| **Metai** | | **10 745** | 2 821 | 3 269 | | | **6 487** | **6 487** |

Metų sumos – tikslių mėnesio verčių sumos, todėl gali 1–3 kWh skirtis nuo suapvalintų eilučių sumos.

Pavyzdys – sausis:
- Q_nuost = 95,96 × 23,7 × 744 / 1000 = 1692;
- Q_vid = 2,5 × 128,81 × 744 / 1000 = 240;
- Q_saul = 2,562 × 5,1 + 2,408 × 35,8 + 0,773 × 10,6 = 107;
- γ = 347 / 1692 = 0,205, η = (1 − 0,205⁴) / (1 − 0,205⁵) = 0,999;
- Q_H = 1692 − 0,999 × 347 = 1345 kWh.

Mėnesinis metodas: **6 487 kWh = 50,4 kWh/m²**. Metinis (`energy()`): **6 150 kWh = 47,7 kWh/m²**. Skirtumas **+5,5 %**.

## Kodėl skiriasi

Metinis metodas (norms.js):
- 4000 laipsniadienių × H;
- vidaus pritekėjimas per 225 dienas;
- šildymo sezono saulės spinduliuotė;
- vienas metinis η.

| Dalis | Metinis | Mėnesinis | Paaiškinimas |
|---|---|---|---|
| Laipsniadieniai | 4000 K·d | 4666 K·d (visi metai, 20 °C) | Vilniaus spalio–balandžio laipsniadieniai = 3992 ≈ 4000. Vadinasi, metinis metodas faktiškai skaičiuoja tik spalio–balandžio laikotarpį. Gegužė–rugsėjis prideda 674 K·d |
| Nuostoliai spalis–balandis | 9 212 kWh | 9 193 kWh | Beveik vienodi – tas pats H ir laipsniadieniai |
| Vidaus pritekėjimas spalis–balandis | 1 739 kWh (225 d.) | 1 639 kWh (212 d.) | Mėnesiniame sezonas trumpesnis |
| Saulė spalis–balandis | 1 349 kWh (lentelė) | 1 289 kWh (PVGIS) | Šiaurės langai: lentelė 100, PVGIS 82 kWh/m² |
| Panaudojimas η | 0,992 (vienas) | 0,92–0,999 pagal mėnesį | Balandį ir spalį pritekėjimų panaudojama mažiau |
| Q_H spalis–balandis | 6 150 | 6 338 (+3,1 %) | Dėl trumpesnio vidaus pritekėjimo sezono ir mažesnės saulės |
| Gegužė–rugsėjis | 0 | +148 kWh | Gegužė 57 ir rugsėjis 87 kWh – vėsūs pavasario ir rudens mėnesiai. Metinis metodas jų neskaičiuoja |
| **Iš viso** | **6 150** | **6 487 (+5,5 %)** | |

Jei metiniame metode tiesiog įrašytume 4666 laipsniadienius, gautume 7 672 kWh (+25 %). Taip būtų neteisinga: vasaros mėnesių nuostolius beveik visiškai padengia pritekėjimai, ir tai įvertina tik mėnesinis η. Todėl metinio metodo 4000 K·d yra pagrįstas šildymo sezono rodiklis. Mėnesinis metodas jį patikslina pereinamaisiais mėnesiais.

Visi 28 šablonai: mėnesinis metodas duoda **+5,0…+7,0 %** daugiau nei metinis. Skirtumas didesnis namams su daug pietinių langų (kubas-160 +7,0 %, mansarda-130 +6,9 %): metinis vienas η vasaros ir pereinamųjų mėnesių saulę įskaito palankiau. Energinė klasė ir toliau skaičiuojama metiniu metodu, o mėnesinis rodomas palyginimui.

## Kur rodoma

Energijos skydelyje („Sąmata“ → „Normos ir energija“), po „Kur namas praranda šilumą“:
- 12 stulpelių diagrama (kWh per mėnesį), užrašyta tik didžiausia reikšmė; užvedus pelę – mėnuo, kWh ir lauko temperatūra;
- sakinys su metine suma ir skirtumu nuo metinio metodo;
- išskleidžiama mėnesių lentelė (θe, nuostoliai, pritekėjimas, η, kWh).

Stulpelių spalva – šildymo oranžinė (#e8710a šviesiame, #e76624 tamsiame režime). Patikrinta dataviz validatoriumi: kontrastas su paviršiumi ≥ 3:1 abiem režimais.

## Apribojimai (TODO-patikrinti)

- Vidaus pritekėjimas 2,5 W/m² ir a = 4 (vidutinės inercijos pastatas) – kaip metiniame metode. STR 2.01.02:2016 gali nurodyti kitas reikšmes.
- Saulė – PVGIS horizontų modelis be vietinio šešėliavimo (medžiai, kaimyniniai namai). Šešėliavimas lieka bendras F_sh = 0,8.
- Stoglangiai skaičiuojami kaip vertikalūs to paties azimuto langai (taip pat ir metiniame metode).
- Vilniaus stoties temperatūros taikomos visai Lietuvai; pajūryje šildymo poreikis būtų mažesnis.
