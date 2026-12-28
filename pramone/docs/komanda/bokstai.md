# BOKŠTAI – būsena (2026-12-28 14:08 UTC)

**Padaryta** (sulieta su `kurimas` 13:43)
- Perkrovos (`1ef0049e`): su nauja STATYB skaičiuokle visi 14 šablonų ≤ 100 %, neatremtų dalių nėra (`perkrovos.test.js` 14/14).
- Siluetai (`e75afa90`, `18f90ce2`): super-80 – 4 pakopos, karūna su stiebu; butų bokštas – balkonai pakaitomis, sodas; dabar 37×34 m, kelias iki laiptinės telpa į 30 m.
- Evakuacija (`f0c34b94`): papėdės prekybos aukštai turi savo laiptines su išėjimu į lauką; laiptų plotis pagal 1-14 taisyklių 85 p. 6 lentelę. Šablonuose pažeidimų 0 (buvo 5), 117 atsitiktinių bokštų – 0. Super-80 evakuacijos koridoriuje stovėjo kolona – praėjimas praplatintas.
- Vidus: vestibiulis, biurai, butai per `vidus/irenk`; bokštų papėdės ir daugiabučių 1 a. parduotuvės bei kavinės su baldais.
- Butų numeriai `butai[].numeris`, `butai[].vieta` (bokšte 1203, daugiabutyje iš eilės pagal laiptines).
- Vėjo poslinkis buvo per mažas; pridėta supleišėjęs betonas, angos, šlytis, antros eilės poveikis: miesto-biurai 2,8 → ~4,5 cm (H/2990), super-80 15,5 → ~21,5 cm (H/1478). Riba H/500.
- Testai: bokstas 14/14, perkrovos + daugiabutis + bendra 36/36, naršyklės šablonai (abu tipai) ir greitis žali. Kvietimų ≤ 158.

**Liko** – sekti naują `kurimas` ir koordinatoriaus pastabas.

**Nepatikrinta / prielaidos**
- 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai – projektavimo praktika, ne LT norma. Super-80 reikia vėjo tunelio; visa evakuacija ~80 min. rodoma kaip įspėjimas. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.

**Prašymai**
- → BRANDUOLYS: butų numeriai plane dar NERODOMI, nes `vaizdas/planas.js` jūsų. Pataisa: `git apply pramone/docs/komanda/bokstai-planas.patch` (patikrinta kadruose, abu tipai ir telefonas; vieneto testo nėra).
- → HANGARAI: `popastatu.test.js` krenta („4 iš 7“, reikia ≥ 5): trijuose bokštuose mano rūsyje vietų daugiau nei perdėliojus (super-80 720 prieš 604), todėl išdėstymas paliekamas. Testo nekeičiau.
- → STATYB: stabilumui įskaityti perimetro rėmą. → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`.
