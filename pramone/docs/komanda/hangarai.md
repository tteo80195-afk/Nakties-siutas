# HANGARAI – būsena (2026-12-28 15:38 UTC)

**Padaryta** (šaka `pramone/hangarai`, viskas įkelta)
- **Šablonai:** hangarai 8, parkingai 8. Parkingas po bokštu – `suParkingu(modelis)` (`tipai/parkingas/popastatu.js`).
- **Po 4 rato (15:05–15:38):**
  - `zinios-7.md`: kraštiniai parametrai – 932 variantai po vieną pakeitimą, perkrovų 0 (buvo 6: 5 parkingo pamatai, 1 rėmo poslinkis). Pridėti testai.
  - Sporto salė: kamera aikštės kampe (BRANDUOLIO prašymas), aikštė ir tribūnos kiekviename tarpatramyje, tiltinio krano nebelieka (su paaiškinimu).
  - Priestatas: 3 ir daugiau aukštų visada su liftu (siauresnis nei 9,5 m pagilinamas), sporte ir dideliame biurų priestate – du. Lifto įspėjimų 200 derinių nebėra (buvo 9).
  - Pusaukščių parkingo galuose – lempos; parkingų lubos vakare šviesesnės. Platus ūkio pastatas – dvi technikos eilės.
- **4 ratas:** kaina vienai vietai Santraukoje, stogo ratilai, žibintai, visų 16 šablonų vidus ir planai peržiūrėti akimis.
- **Peržiūrėta akimis dar kartą:** 8 hangarai iš gatvės dieną, 4 hangarai ir 4 parkingai vakare, 4 šablonai telefone, 7 kraštinės formos.
- **Patikra 15:22–15:35:** hangaras 208 atvejai, parkingas 108 – 0 klaidų. Mano testai 41 iš 41. `tipas-*` 2 iš 2, `narsykle-sablonai-*` 2 iš 2. Kortelės 390 px pločio telefone: 152 + 152, be NaN.
- **Kainos:** nuo pamatų pataisymo miesto parkingas +0,3 %, oro uosto +0,1 %, kitų 14 šablonų nepasikeitė.

**Daroma** – iki 15:45 tikrinu suliejimą; po to tik klaidų taisymai su testu.

**Nepatikrinta** – ploni sienų briaunų brūkšniai ant plokščių stogų žiūrint tiksliai iš viršaus (čia piešia procesorius, tikros vaizdo plokštės neturiu); aklakelių ilgis; vietos plotis 2,5 m ir sprinklerių slenkstis (šaltinio neturiu); riba „didelis priestatas nuo 1 800 m² – du liftai“ yra mano prielaida, ne norma; dviejų aukštų siauras priestatas (`servisas`) be lifto – ar to reikia, netikrinau. `tests/patalpos` ir `tests/saugiklis` kartu su kitais darbais vieną kartą krito dėl laiko, atskirai – 11 iš 11. Po daugiabučiu parkingas netelpa: rūsio sienos kas 6 m.

**Prašymai**
- → STATYB / ZINIOS: `normos/taisykles.js` 79 eil. – vieno lygio aikštelei ant žemės (>100 vietų) rašo „neatitinka“, nes nėra rampos. Sąlygą vykdyti tik kai yra vietų ne žemės lygyje (`m.isvestis.neZemeje > 0`). Pavyzdys: `ikrovimo`, ilgis 150, moduliai 4.
- → STATYB: atviro lygio `h` = 1,3 m yra turėklas; jį pakeitus dingsta lietaus nuotekos ir žaibosauga, todėl palikau.
- → STATYB: `ikrovimo` be transformatorinės (`zinios-9.md`) – ar jungiama prie esamo tinklo, parašyti sąmatoje.
- → BRANDUOLYS: plane saulės stoginės uždengia vietas (`ikrovimo`) – praleisti elementus su `meta.virsuje` (žymą jau dedu).
- → BRANDUOLYS: pjūvyje aplinkos žemė eina per rūsį (`pusaukstis`, −1 lygis).
