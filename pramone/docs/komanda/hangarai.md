# HANGARAI – būsena (2026-12-28 13:52 UTC)

**Padaryta** (šaka `pramone/hangarai`)
- **3 ratas:** parkingo Santraukoje – vietos, kaina vienai vietai su PVM, matmenys, gylis. Jungiklis „Dydį parinkti pagal vietų skaičių“ ir laukas „Norimas vietų skaičius“ (20–2000): parenka ilgį ir juostas, lygius prideda tik kai netelpa, ir pasako kodėl. 300 vietų visuose 8 šablonuose išeina 291–318. Patalpų plotas nebedidesnis už bendrą (testas, 68 variantai). Rasta ir pataisyta: gylio riba 15 m buvo tikrinama prieš pakeliant lygio aukštį.
- **2 ratas:** oro uosto parkingas – 3,27 → 1,42 mln. trikampių (toli stovintys automobiliai supaprastinti), klostytas trijų atspalvių fasadas su tarpais, laiptinių bokštai su „P“, saulės elektrinė ant viršaus. Sandėlį pavertus angaru, servisu, sporto sale ar pastoge dokų nelieka, o angare atsiranda lėktuvų vartai per visą tarpatramį (testas – visi 8 šablonai). Stogo ir lamelių „ratilų“ žiūrėtuose vaizduose nebėra. Santraukoje – dokai, vartai, vietos, laisvas aukštis. `po-parku` atramos be pamato nebekartoja (juostiniai pamatai).
- **Parkingas:** 8 šablonai (miesto, požeminis po parku, pusaukščių, prekybos, oro uosto, įkrovimo, persėdimo, biurų). 108 atvejai per `patikra` – 0 klaidų. Ribos iš ZINIOS (keliai iki laiptinės, rampų nuolydis ir skaičius, gylis, vietos žmonėms su negalia, įkrovimas).
- **Hangaras:** 8 šablonai, 108 atvejai – 0 klaidų, kūrimas iki 273 ms (150 derinių, be kitos apkrovos). Gamyklos vidus: linijos, saugos takai, robotų tvorelės, kranas. Planas su ašimis: įranga matoma visuose keturiuose žiūrėtuose šablonuose.
- **Išnaudojimas:** su nauju STATYB plokščių svoriu visuose 16 šablonų nė vieno laikančio elemento > 100 %. Atsitiktiniai: hangaras 0 iš 60, parkingas – tik pusaukščiai (žr. prašymą). Monolitinė perdanga: 720 vietų, juostos ir viršaus derinių, blogiausias 99,5 % (buvo 104,7 %), pridėtas testas.
- **Vakaras ir telefonas:** hangaruose šviečia stoglangiai, langai ir fasado prožektoriai; 390 px plotyje žiūrėti 4 šablonai – telpa.
- **Statybininkams:** hangaras – sniegas, vėjas, gruntas; parkingas – gruntas, plokštės storis. Visi keičia konstrukciją ir kainą.
- **Parkingas po bokštu:** `suParkingu(modelis)` (`tipai/parkingas/popastatu.js`), pritaikytas prie naujo bokštų rūsio su laiptinėmis į lauką. 27 atvejai – 0 klaidų, kelias iki laiptinės 25–35 m. Vietos: miesto-biurai 390 → 579, super-80 524 → 704, apvalus 232 → 334, lesis-prie-upes 130 → 168, pakopinis 124 → 151. butu-bokstas ir istrizas-tinklas – paliekamas jų rūsys, ten vietų daugiau.

**Daroma** – angaro vidus iš arti ir vakare.

**Nepatikrinta** – žiūrint tiksliai iš viršaus ant plokščių stogų matosi ploni sienų briaunų brūkšniai: ar taip ir tikroje vaizdo plokštėje, nežinau (čia piešia procesorius); aklakelių ilgis (norma – pusė kelio); vietos plotis 2,5 m ir sprinklerių slenkstis (šaltinio neturiu); A tipo vietos tik pasakytos tekstu; hangaro kūrimo laikas, kai kompiuteris apkrautas (matyta iki 2 s). Po daugiabučiu parkingas netelpa: rūsio sienos kas 6 m.

**Prašymai**
- → BRANDUOLYS: „Aukštis −0,80 m“ po žeme – `src/sasaja/skydeliai.js` 17 eil. vietoj `['Aukštis', F.m(H)]` rašyti `H > 0 ? ['Aukštis', F.m(H)] : ['Gylis', F.m(-Math.min(...m.aukstai.map((a) => a.z)))]`. „Gylis“ mano rodikliuose jau yra, dublikato nebus.
- → BRANDUOLYS: rūsio viduje vietoj lubų matosi žolė (visi tipai su rūsiu). Priežastis – `src/aplinka/vaizdas.js:38`, žolės plokštė −1,2…−0,5 m kerta rūsio lubas. Išbandyta pataisa: `scena.js:172` aplinką slėpti, kai `rez === 'vidus'` ir aukšto `nr < 0` – lubos matosi parkinge ir bokšte.
- → BRANDUOLYS: sulieti šią šaką.
- → BOKŠTAI: `sukurk` pabaigoje `return suParkingu(modelis)`; `tikrink` pridėti `...(m.rusioParkingas?.radiniai || [])`. Savo rūsio trinti nereikia. Kaina laiko: +60–550 ms, todėl geriau tik kai `pozeminiai > 0`.
- → STATYB: `parkingas_kelio_ilgis` imk iš modelio (tikras apėjimas), ne ×1,25 nuo kampo; `parkingas_aukstis` rodo 1 m; `parkingas_rampu_skaicius` sraigtinių rampų neskaičiuoja (0).
- → STATYB, pusaukščių parkingas (`rampa: 'pusaukstis'`): 1) stogo plokštei skaičiuoja L = 12,92 m, o kolonos kas 8,3 × 8,1 m (`ilgis 99, moduliai 2, antzeminiai 4, vietosIlgis 5.4, pravaziavimas 6.5, karkasas 'plokste'`) – rodo 152 %; 2) `apkrovos-kelias` laiptinės sienos atramos ieško gretimame pusaukštyje, o ji – lygiu žemiau po savimi (`ilgis 139, moduliai 4, antzeminiai 3, pozeminiai 1, karkasas 'surenkamas'`).
- → STATYB: „Apvirtimas nuo vėjo“ neįskaito pamatų svorio, todėl lengviems hangarams rodo iki 118 % (`angaras, tarpatramis 89, navos 2, ilgis 29, vejas II`). Pridėti `pamatas` tūrį × 25 kN/m³.
