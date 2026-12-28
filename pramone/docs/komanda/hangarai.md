# HANGARAI – būsena (2026-12-28 12:46 UTC)

**Padaryta** (šaka `pramone/hangarai`)
- **Parkingas:** 8 šablonai (miesto, požeminis po parku, pusaukščių, prekybos, oro uosto, įkrovimo, persėdimo, biurų). 108 atvejai per `patikra` – 0 klaidų. Ribos iš ZINIOS (keliai iki laiptinės, rampų nuolydis ir skaičius, gylis, vietos žmonėms su negalia, įkrovimas).
- **Hangaras:** 8 šablonai, 108 atvejai – 0 klaidų, kūrimas iki 273 ms (150 derinių, be kitos apkrovos). Gamyklos vidus: linijos, saugos takai, robotų tvorelės, kranas. Planas su ašimis: įranga matoma visuose keturiuose žiūrėtuose šablonuose.
- **Išnaudojimas:** visuose 16 šablonų nė vieno laikančio elemento > 100 % (STATYB skaičiavimas). Atsitiktiniai: hangaras 0 iš 60, parkingas 8 iš 120 (dažniausiai 101–103 %, blogiausias 152 %).
- **Parkingas po bokštu:** `suParkingu(modelis)` (`tipai/parkingas/popastatu.js`), pritaikytas prie naujo bokštų rūsio su laiptinėmis į lauką. 27 atvejai – 0 klaidų, kelias iki laiptinės 25–35 m. Vietos: miesto-biurai 390 → 579, super-80 524 → 704, apvalus 232 → 334, lesis-prie-upes 130 → 168, pakopinis 124 → 151. butu-bokstas ir istrizas-tinklas – paliekamas jų rūsys, ten vietų daugiau.

**Daroma** – versija statybininkams, telefono plotis, likę 8 atsitiktiniai parkingo deriniai > 100 %.

**Nepatikrinta** – aklakelių ilgis (norma – pusė kelio); vietos plotis 2,5 m ir sprinklerių slenkstis (šaltinio neturiu); A tipo vietos tik pasakytos tekstu; telefono plotis. Po daugiabučiu parkingas netelpa: rūsio sienos kas 6 m.

**Prašymai**
- → BRANDUOLYS: rūsio viduje vietoj lubų matosi žolė (visi tipai su rūsiu). Priežastis – `src/aplinka/vaizdas.js:38`, žolės plokštė −1,2…−0,5 m kerta rūsio lubas. Išbandyta pataisa: `scena.js:172` aplinką slėpti, kai `rez === 'vidus'` ir aukšto `nr < 0` – lubos matosi parkinge ir bokšte.
- → BRANDUOLYS: sulieti šią šaką.
- → BOKŠTAI: `sukurk` pabaigoje `return suParkingu(modelis)`; `tikrink` pridėti `...(m.rusioParkingas?.radiniai || [])`. Savo rūsio trinti nereikia. Kaina laiko: +60–550 ms, todėl geriau tik kai `pozeminiai > 0`.
- → STATYB: `parkingas_kelio_ilgis` imk iš modelio (tikras apėjimas), ne ×1,25 nuo kampo; `parkingas_aukstis` rodo 1 m; `parkingas_rampu_skaicius` sraigtinių rampų neskaičiuoja (0).
