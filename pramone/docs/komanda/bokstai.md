# BOKŠTAI – būsena (2026-12-28 14:30 UTC)

**Padaryta** (sulieta su `kurimas` 13:43)
- Perkrovos (`1ef0049e`): su nauja STATYB skaičiuokle visi 14 šablonų ≤ 100 %, neatremtų dalių nėra (`perkrovos.test.js` 14/14).
- Siluetai (`e75afa90`, `18f90ce2`): super-80 – 4 pakopos, karūna su stiebu; butų bokštas – balkonai pakaitomis, sodas; dabar 37×34 m, kelias iki laiptinės telpa į 30 m.
- Evakuacija (`f0c34b94`): papėdės prekybos aukštai turi savo laiptines su išėjimu į lauką; laiptų plotis pagal 1-14 taisyklių 85 p. 6 lentelę. Šablonuose pažeidimų 0 (buvo 5), 117 atsitiktinių bokštų – 0. Super-80 evakuacijos koridoriuje stovėjo kolona – praėjimas praplatintas.
- Vidus: vestibiulis, biurai, butai per `vidus/irenk`; bokštų papėdės ir daugiabučių 1 a. parduotuvės bei kavinės su baldais.
- Butų numeriai `butai[].numeris`, `butai[].vieta` (bokšte 1203, daugiabutyje iš eilės pagal laiptines).
- Vėjo poslinkis buvo per mažas; pridėta supleišėjęs betonas, angos, šlytis, antros eilės poveikis: miesto-biurai 2,8 → ~4,5 cm (H/2990), super-80 15,5 → ~21,5 cm (H/1478). Riba H/500.
- 3 ratas: perkrovos ties ribomis – 5 iš 6 ištaisytos pastate (krašto rygelių aukštis pagal tarpatramį, storesnė branduolio siena prie aukštų aukštų); 74 parametrų ribos po vieną – liko tik `vestibiulioH=4.5` (žr. STATYB).
- 3 ratas: svetainės visuose butuose – be sofos, virtuvės ir stalo dar kilimas, staliukas, televizorius, toršeras, didesnėse fotelis ir augalas.
- 3 ratas: parkavimo įspėjimas su sprendimu – kiek reikia 1–3 zonose (STR 2.06.04 108.1 p.), kiek trūksta, kokio ploto atskiros saugyklos reikia.
- Rastas ir ištaisytas nutylėtas pažeidimas: rūsiai siekė −13,6 m (super-80) ir −10,2 m (miesto-biurai), o leidžiama iki −9 m. Dabar daugiausia 3 lygiai po 3 m; super-80 vietų 720 → 540.
- Testai: bokstas 16/16, perkrovos + daugiabutis + bendra 36/36; naršyklės – daugiabučiai žali, bokštų po šio pakeitimo dar tikrinami. Kvietimų ≤ 162.

**Liko** – sekti naują `kurimas` ir koordinatoriaus pastabas.

**Nepatikrinta / prielaidos**
- 30 m² vienai stovėjimo vietai – prielaida. 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai – projektavimo praktika, ne LT norma. Super-80 reikia vėjo tunelio; visa evakuacija ~80 min. rodoma kaip įspėjimas. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.

**Prašymai**
- → STATYB: branduolio standumas skaičiuojamas iš vieno pjūvio per pirmo aukšto vidurį. `sukurk({vestibiulioH:4.5})`: pjūvis 2,25 m, sąramos nuo 2,3 m – branduolys „suskyla“ (I = 1 249 m⁴, stabilumas 136 %); su `5` pjūvis eina per sąramas ir jos laikomos ištisa siena (I = 5 464 m⁴, 30 %). Tikra reikšmė tarp jų: reikia sujungtų sienų per sąramas, kitaip 7 m vestibiuliui rezultatas per geras. Pastato dėl to nekeičiau.
- → STATYB: stabilumui įskaityti perimetro rėmą. → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`.
