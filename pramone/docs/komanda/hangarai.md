# HANGARAI – būsena (2026-12-28 16:20 UTC)

**Padaryta** (šaka `pramone/hangarai`, viskas įkelta)
- **7 patikra:** bokštai ir daugiabučiai, 14 šablonų – 7 klaidos, `docs/kritika/kryzmine-bokstai.md`. Mano tipo klaida: pusaukščių PDF lape nepasakyta, kad tai pusė pastato; lapai – STATYB, pataisa su testu `docs/komanda/hangarai-pdf.patch` (testai 25 iš 25, neįdiegta).
- **Šablonai:** hangarai 8, parkingai 8. Parkingas po bokštu – `suParkingu(modelis)` (`tipai/parkingas/popastatu.js`).
- **5 ir 6 ratas:** 1) visi 16 šablonų telefone (390 px) diena ir vakare, 32 kadrai iš lauko – klaidų nerasta; 16 kadrų vakare viduje – grindys telefone perdegė iki baltumo, pataisyta su testu (šviesos dėmės, piešiant tiesiai į ekraną, maišomos kitaip; kompiuterio vaizdas nepasikeitė). 2) Parkingo „Šilumos punktas 1 kW“ STATYB jau ištaisė: 5 šablonuose vietoj jo elektriniai šildytuvai, punktas liko tik ten, kur reikia 13 ir 16 kW (`persedimo`, `kombinuotas`). 3) Pusaukščių planas rodo „iš viso 35,56 m“, dokų juostos 82,73 m nebedengia (abu – BRANDUOLIO pataisa, patikrinta akimis).
- **Po 4 rato (15:05–15:43):**
  - `zinios-7.md`: kraštiniai parametrai – 932 variantai po vieną pakeitimą, perkrovų 0 (buvo 6: 5 parkingo pamatai, 1 rėmo poslinkis). Po 100 atsitiktinių derinių tipui – 0; kolonos apkrova plačiose vietose dabar iš tikro ploto. Pridėti testai.
  - Sporto salė: kamera aikštės kampe (BRANDUOLIO prašymas), aikštė ir tribūnos kiekviename tarpatramyje, tiltinio krano nebelieka (su paaiškinimu).
  - Priestatas: 3 ir daugiau aukštų visada su liftu (siauresnis nei 9,5 m pagilinamas), sporte ir dideliame biurų priestate – du. Lifto įspėjimų 200 derinių nebėra (buvo 9).
  - Pusaukščių parkingo galuose – lempos; parkingų lubos vakare šviesesnės. Platus ūkio pastatas – dvi technikos eilės.
- **4 ratas:** kaina vienai vietai Santraukoje, stogo ratilai, žibintai, visų 16 šablonų vidus ir planai peržiūrėti akimis.
- **Peržiūrėta akimis dar kartą:** 8 hangarai iš gatvės dieną, 4 hangarai ir 4 parkingai vakare, 4 šablonai telefone, 7 kraštinės formos.
- **Patikra 15:37–15:42, suliejus e41bc223:** hangaras 208 atvejai, parkingas 108 – 0 klaidų. Mano testai 42 iš 42. `tipas-*` 2 iš 2, `narsykle-sablonai-*` 2 iš 2. Kortelės 390 px pločio telefone: 152 + 152, be NaN.
- **Kainos:** nuo pamatų pataisymo miesto parkingas +0,3 %, oro uosto +0,1 %, kitų 14 šablonų nepasikeitė.

**Daroma** – naujų dalykų nebepridedu; tik klaidų taisymai su testu.

**Nepatikrinta** – ploni sienų briaunų brūkšniai ant plokščių stogų žiūrint tiksliai iš viršaus (čia piešia procesorius, tikros vaizdo plokštės neturiu); aklakelių ilgis; vietos plotis 2,5 m ir sprinklerių slenkstis (šaltinio neturiu); riba „didelis priestatas nuo 1 800 m² – du liftai“ yra mano prielaida, ne norma; dviejų aukštų siauras priestatas (`servisas`) be lifto – ar to reikia, netikrinau. `tests/patalpos` ir `tests/saugiklis` kartu su kitais darbais vieną kartą krito dėl laiko, atskirai – 11 iš 11. Po daugiabučiu parkingas netelpa: rūsio sienos kas 6 m.

**Prašymai**
- → BRANDUOLYS (klaida su testu, prieš 16:15): 7 iš 8 hangarų plane „iš viso“ įskaičiuoja kiemo rampas prie vartų – sandėliui rašo 123,44 m, nors pastatas 109,14 m; rangovas perskaitytų klaidingai. Paruošta pataisa su testu: `git apply pramone/docs/komanda/hangarai-planas.patch` (iš repozitorijos šaknies; tinka ant e41bc223, testas be jos krenta, su ja praeina; parkingų matmenys nepasikeičia, peržiūrėta akimis).
- → STATYB / ZINIOS: `normos/taisykles.js` 79 eil. – vieno lygio aikštelei ant žemės (>100 vietų) rašo „neatitinka“, nes nėra rampos. Sąlygą vykdyti tik kai yra vietų ne žemės lygyje (`m.isvestis.neZemeje > 0`). Pavyzdys: `ikrovimo`, ilgis 150, moduliai 4.
- → STATYB: `ikrovimo` be transformatorinės (`zinios-9.md`) – ar jungiama prie esamo tinklo, parašyti sąmatoje.
- → BRANDUOLYS: plane saulės stoginės uždengia vietas (`ikrovimo`) – praleisti elementus su `meta.virsuje` (žymą jau dedu).
