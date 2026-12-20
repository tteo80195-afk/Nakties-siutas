/* E13 „Etalonas“: 10 etaloninių namų atkūrimas konfigūratoriuje (KELIONE pradžia: paprastus ≥ 95 %, retesnius ≥ 90 %).
   Šis skriptas iš aprašų (žemiau, SPEC) sukuria konfigūratoriaus projektus data/etalonai-10/<nr>-<vardas>.json ir šaltinių faktus
   data/etalonai-10/saltiniai.json (juos lygina tests/p-etalonai-10.js).
   Kaip kuriama (taip, kaip vartotojas darytų programoje):
     1) Node: kambariai – stačiakampiai „blokuose“ (blokas = pastato dalis ašimis, m; juostos eilėmis arba stulpeliais, kambario ilgis
        juostoje ∝ šaltinio plotui), langai ant išorinių kraštinių, durys tarp kaimynų, lauko ir garažo vartai, laiptai – katalogo daiktai;
     2) naršyklėje per programos API (N.App.setProject, N.Core.facade.attach.add – balkonai, N.Nuovaza – nuovaža, N.Slaptas.apply –
        slaptas kambarys, N.App.applySlope – šlaitas, p.roofs – atskiri stogai) ir išsaugoma N.clone(p).
   Duomenys – tik skaičiai ir faktai iš viešų puslapių (šaltiniai – docs/licencijos.md, E13 skyrius); ko puslapis nepateikia
   (pvz. Domiporta kambarių plotų) – pažymėta „prielaida“ ir lyginama tik su tuo, kas žinoma (bendras plotas, kambarių sąrašas).
   Paleidimas: node tools/etalonai-10.js   (rašo data/etalonai-10/*.json) */
const fs = require('fs'), path = require('path'), http = require('http');
const OUT = path.join(__dirname, '..', 'data', 'etalonai-10');
const ft = (f, i = 0) => Math.round((f * 12 + i) * 2.54) / 100; // pėdos → m
const sqft = (v) => Math.round(v * 0.09290304 * 100) / 100; // ft² → m²

/* Kambarys: [pavadinimas, tipas, plotas m², {entry, via, stairs, secret, garageDoor, noWin}] */
const SPEC = [
  {
    nr: 1, id: 'zuza-333', vardas: 'Zuza 333 (Archeton)', tipas: 'Paprastas 1 aukšto', tikslas: 95,
    url: 'https://www.domiporta.pl/projekty-domow/projekt/zuza-333',
    src: { w: 12.5, d: 9.7, levels: 1, naud: 92.1, roof: { types: ['gable'] }, roomsExact: false,
      rooms: [['Wiatrołap', 'hall'], ['Hol', 'corridor'], ['Pokój dzienny z jadalnią', 'living'], ['Kuchnia', 'kitchen'], ['Sypialnia', 'bedroom'], ['Pokój 2', 'bedroom'], ['Pokój 3', 'bedroom'], ['Łazienka', 'bath'], ['Kotłownia', 'tech']],
      features: [], pastabos: 'Puslapis kambarių plotų nepateikia (tik bendri: naudingas 88,6, netto 92,1 m²) – kambarių plotai prielaida, lyginamas bendras plotas (netto 92,1 m², nes programos naudingas plotas apima ir katilinę); 4 pokoje = svetainė + 3 kambariai; kotłownia – netto − naudingas 3,5 m² (prielaida); stogo kampas nenurodytas.' },
    build: { extWall: 44, levels: [{ idx: 0, height: 270, slab: 30 }], roof: { type: 'gable', pitch: 38, overhang: 50 }, facade: 'fac-plaster-white',
      blocks: [{ lv: 0, x0: 0, y0: 0, x1: 12.06, y1: 9.26, dir: 'rows', strips: [
        [['Sypialnia', 'bedroom', 13], ['Pokój 2', 'kids', 10], ['Pokój 3', 'kids', 10], ['Łazienka', 'bath', 6]],
        [['Kotłownia', 'tech', 3.5], ['Hol', 'corridor', 8.6], ['Wiatrołap', 'hall', 4, { entry: 1 }]],
        [['Pokój dzienny z jadalnią', 'living', 28], ['Kuchnia', 'kitchen', 9]]] }] },
  },
  {
    nr: 2, id: 'trypolis', vardas: 'Trypolis (Pro-Arte)', tipas: 'Paprastas 1,5 aukšto (mansarda)', tikslas: 95,
    url: 'https://pro-arte.pl/projekty-domow/417/trypolis/drukuj',
    src: { w: 11.8, d: 8.1, levels: 2, naud: 110.63, garage: 18.39, ridge: 7.98, roof: { types: ['gable'], pitch: 40 }, roomsExact: true,
      rooms: [[0, 'Wiatrołap', 'hall', 3.97], [0, 'Komunikacja', 'corridor', 8.36], [0, 'Kuchnia z jadalnią', 'kitchen', 11.13], [0, 'Pokój dzienny', 'living', 18.73], [0, 'Łazienka', 'bath', 5.52], [0, 'Garaż', 'garage', 18.39], [0, 'Kotłownia', 'tech', 6.25],
        [1, 'Komunikacja', 'corridor', 5.52], [1, 'Łazienka', 'bath', 8.39], [1, 'Pokój 1', 'bedroom', 11.57], [1, 'Pokój 2', 'bedroom', 17.26], [1, 'Pokój 3', 'bedroom', 13.93]],
      features: ['garazas', 'mansarda', 'balkonas'], knee: 101, pastabos: 'Spausdinimo versija: visų patalpų plotai (parteris 72,35 su garažu, poddasze 56,67), kampas 40°, aukštis 7,98 m, pusaukštė sienelė 1,01 m, mūrinis (lengvo karkaso variantas „~7 % didesnis plotas“ – t. y. storos mūro sienos). Atkūrimas: parteris mūrinis (laikančios 25 + tinkas = 28 cm, pertvaros 11,5 + tinkas = 14,5 cm), pastogė – GK pertvaros 12 cm; kambarių dydžiai suderinti pagal programos rodomą plotą (be dalies žemiau 1,6 m, be laiptų angos). Kambarių padėtis – prielaida (brėžinio nenaudojame). PL katalogas mansardą skaičiuoja 1,4–2,2 m zoną 50 % – su programos pusaukštės sienelės apibrėžimu (vidinis paviršius) tai duotų ≈ 51 m² vietoj 56,67, o LT taisyklė (be < 1,6 m) – 56,0 m², todėl lyginama LT plotais.' },
    build: { extWall: 44, levels: [{ idx: 0, height: 265, slab: 30 }, { idx: 1, height: 250, slab: 30, knee: 101 }], roof: { type: 'gable', pitch: 40, overhang: 50 }, facade: 'fac-plaster-cream',
      blocks: [
        { lv: 0, x0: 0, y0: 0, x1: 11.36, y1: 7.66, dir: 'cols', mur: { bearing: [1, 2] }, strips: [
          [['Kotłownia', 'tech', 6.25], ['Garaż', 'garage', 18.39, { garageDoor: 1, via: 'Kotłownia' }]],
          [['Łazienka', 'bath', 5.52], ['Komunikacja', 'corridor', 8.36, { stairs: 'stairs-l' }], ['Wiatrołap', 'hall', 3.97, { entry: 1 }]],
          [['Pokój dzienny', 'living', 18.73], ['Kuchnia z jadalnią', 'kitchen', 11.13]]] },
        { lv: 1, x0: 0, y0: 0, x1: 11.36, y1: 7.66, dir: 'cols', strips: [
          [['Pokój 2', 'bedroom', 17.26]],
          [['Łazienka', 'bath', 8.39], ['Komunikacja', 'corridor', 5.52]],
          [['Pokój 1', 'bedroom', 11.57], ['Pokój 3', 'kids', 13.93]]] }],
      api: [['balcony', 1, 'E', 300]], fit: 8, snap: 1 }, // E13c: Pro-Arte brėžiniai – cm tikslumu
  },
  {
    nr: 3, id: 'igor-polo', vardas: 'Igor Polo 656 (Archeton)', tipas: 'Paprastas 2 aukštų', tikslas: 95,
    url: 'https://www.domiporta.pl/projekty-domow/projekt/igor_polo-656',
    src: { w: 13.7, d: 10.7, levels: 2, naud: 137.18, garage: 27.0, roof: { types: ['hip'] }, roomsExact: false, multiRoof: true,
      rooms: [['Przedsionek', 'hall'], ['WC', 'wc'], ['Hol', 'corridor'], ['Spiżarnia', 'storage'], ['Pokój dzienny', 'living'], ['Jadalnia', 'dining'], ['Kuchnia', 'kitchen'], ['Kotłownia', 'tech'], ['Garaż', 'garage'],
        ['Pokój', 'bedroom'], ['Łazienka przy pokoju', 'bath'], ['Pralnia', 'laundry'], ['Sypialnia 1', 'bedroom'], ['Sypialnia 2', 'bedroom'], ['Sypialnia 3', 'bedroom'], ['Łazienka', 'bath'], ['Hol piętra', 'corridor']],
      features: ['garazas', 'keli_stogai'], pastabos: 'Puslapis kambarių plotų nepateikia; garažas su katiline 32,7 m² (garažas ≈ 27 m² – prielaida); keturšlaičiai „nestatūs“ – kampas nenurodytas; „poziom z łazienką“ (pokój z łazienką, pralnia) atkurtas antrame aukšte.' },
    build: { extWall: 44, levels: [{ idx: 0, height: 270, slab: 30 }, { idx: 1, height: 265, slab: 30 }], roof: { type: 'hip', pitch: 28, overhang: 60 }, facade: 'fac-plaster-white',
      blocks: [
        { lv: 0, x0: 0, y0: 0, x1: 7.4, y1: 10.26, dir: 'rows', strips: [
          [['Pokój dzienny', 'living', 28], ['Jadalnia', 'dining', 11]],
          [['Kuchnia', 'kitchen', 11], ['Spiżarnia', 'storage', 2.5]],
          [['WC', 'wc', 2], ['Hol', 'corridor', 10, { stairs: 'stairs-l' }], ['Przedsionek', 'hall', 5, { entry: 1 }]]] },
        { lv: 0, x0: 7.4, y0: 3.3, x1: 13.26, y1: 10.26, dir: 'rows', strips: [
          [['Kotłownia', 'tech', 5.7]], [['Garaż', 'garage', 27, { garageDoor: 1, via: 'Kotłownia' }]]] },
        { lv: 1, x0: 0, y0: 0, x1: 7.4, y1: 10.26, dir: 'rows', strips: [
          [['Sypialnia 1', 'bedroom', 15], ['Sypialnia 2', 'bedroom', 13]],
          [['Łazienka', 'bath', 7], ['Hol piętra', 'corridor', 9], ['Pralnia', 'laundry', 4]],
          [['Sypialnia 3', 'kids', 12], ['Pokój', 'bedroom', 8], ['Łazienka przy pokoju', 'bath', 3, { via: 'Pokój' }]]] }],
      api: [['roofPart', ['Garaż', 'Kotłownia'], 'hip', 25]] },
  },
  {
    nr: 4, id: '42477db', vardas: 'Plan 42477DB (Architectural Designs)', tipas: '3 lygių siauras, garažas apačioje', tikslas: 90,
    url: 'https://www.architecturaldesigns.com/house-plans/modern-3-bedroom-house-plan-with-balcony-and-drive-under-garage-42477db',
    src: { w: ft(28), d: ft(68, 4), dOnly: 'w', levels: 3, naud: sqft(1781), garage: sqft(445), ridge: ft(35, 1), roof: { types: ['shed', 'hip', 'gable'], pitch: 18.4 }, roomsExact: false,
      perLevel: { 0: sqft(329), 1: sqft(768), 2: sqft(684) },
      rooms: [['Prieškambaris', 'hall'], ['Laiptinė', 'corridor'], ['Vonia', 'bath'], ['Garažas', 'garage'], ['Svetainė', 'living'], ['Virtuvė', 'kitchen'], ['Valgomasis', 'dining'], ['WC', 'wc'],
        ['Pagr. miegamasis', 'bedroom'], ['Pagr. vonia', 'bath'], ['Miegamasis 2', 'bedroom'], ['Miegamasis 3', 'bedroom'], ['Vonia 2', 'bath'], ['Skalbykla', 'laundry']],
      features: ['garazas', 'garazas_apacioje', '3_lygiai', 'balkonas'], pastabos: 'Šildomas plotas pagal aukštus 329/768/684 ft², garažas 445 ft², 3 lygiai, lubos 8′/9′/8′, šlaitai 4:12 ir 6:12, kalvis 35′1″. Kambarių matmenų puslapis nepateikia. Gylis 68′4″ (20,83 m) netelpa su aukštų plotais (≈ 71 m² aukšte prie 8,53 m pločio ≈ 10 m) – greičiausiai su terasomis; lyginamas tik plotis.' },
    build: { extWall: 30, levels: [{ idx: 0, height: 245, slab: 30 }, { idx: 1, height: 275, slab: 30 }, { idx: 2, height: 245, slab: 30 }], roof: { type: 'shed', pitch: 18.4, overhang: 40 }, facade: 'fac-fc-grey',
      blocks: [
        { lv: 0, x0: 0, y0: 0, x1: 8.23, y1: 9.9, dir: 'rows', strips: [
          [['Pramogų kambarys', 'room', 10.6], ['Vonia', 'bath', 4]],
          [['Laiptinė', 'corridor', 8, { stairs: 'stairs-u' }], ['Prieškambaris', 'hall', 8, { entry: 1 }]],
          [['Garažas', 'garage', 41.3, { garageDoor: 1, via: 'Prieškambaris' }]]] },
        { lv: 1, x0: 0, y0: 0, x1: 8.23, y1: 9.9, dir: 'rows', strips: [
          [['Svetainė', 'living', 30], ['Valgomasis', 'dining', 13]],
          [['Virtuvė', 'kitchen', 15.5], ['WC', 'wc', 2.8], ['Laiptinė 1', 'corridor', 8, { stairs: 'stairs-u' }], ['Sandėliukas', 'storage', 2]]] },
        { lv: 2, x0: 0, y0: 0, x1: 8.23, y1: 9.9, dir: 'rows', strips: [
          [['Pagr. miegamasis', 'bedroom', 14], ['Pagr. vonia', 'bath', 6, { via: 'Pagr. miegamasis' }], ['Drabužinė', 'wardrobe', 4, { via: 'Pagr. miegamasis' }]],
          [['Miegamasis 2', 'kids', 11], ['Koridorius', 'corridor', 10], ['Skalbykla', 'laundry', 3], ['Vonia 2', 'bath', 5], ['Miegamasis 3', 'kids', 10.5]]] }],
      api: [['balcony', 1, 'N', 400]] },
  },
  {
    nr: 5, id: 'izolda', vardas: 'Izolda 638 (Domiporta)', tipas: 'Su rūsiu, garažas rūsyje, stogo terasa', tikslas: 90,
    url: 'https://www.domiporta.pl/projekty-domow/projekt/izolda-638',
    src: { w: 12.09, d: 8.94, levels: 3, naud: 142.3, naudLevels: [0, 1], garage: 39.1, roof: { types: ['terrace', 'green'] }, roomsExact: false,
      rooms: [['Garaż', 'garage'], ['Kotłownia', 'tech'], ['Pom. gospodarcze', 'storage'], ['Pom. gospodarcze 2', 'storage'], ['Komunikacja', 'corridor'],
        ['Wiatrołap', 'hall'], ['Hol', 'corridor'], ['Pokój dzienny', 'living'], ['Gabinet', 'office'], ['WC', 'wc'],
        ['Sypialnia 1', 'bedroom'], ['Łazienka 1', 'bath'], ['Garderoba', 'wardrobe'], ['Sypialnia 2', 'bedroom'], ['Sypialnia 3', 'bedroom'], ['Łazienka', 'bath'], ['Hol piętra', 'corridor']],
      features: ['garazas', 'rusys', 'nuovaza', 'stogo_terasa', 'zalias_stogas', 'sraigtiniai', 'sraigtiniai_lauke', 'balkonas'],
      pastabos: 'Puslapis kambarių plotų nepateikia (aprašyme: rūsyje dvivietis garažas 39,1 m², katilinė, ūkinės patalpos; parteryje atvira svetainė, kabinetas; aukšte 3 miegamieji, vienas su vonia ir drabužine); stogas – stropodach, žalia stogo terasa, sraigtiniai laiptai prie šoninio fasado; nuovaža tekste neaprašyta. Naudingas plotas (PL) – be rūsio; užstatymas 102,7 < 12,09×8,94 – parteris ir aukštas atkurti 1,2 m siauresni (lodžija / balkonai virš garažo vartų – prielaida).' },
    build: { extWall: 44, levels: [{ idx: -1, height: 250, slab: 30 }, { idx: 0, height: 275, slab: 30 }, { idx: 1, height: 265, slab: 30 }], roof: { type: 'terrace', pitch: 2, overhang: 0, parapet: 100 }, facade: 'fac-plaster-white',
      blocks: [
        { lv: -1, x0: 0, y0: 0, x1: 11.65, y1: 8.5, dir: 'cols', strips: [
          [['Pom. gospodarcze', 'storage', 14], ['Garaż', 'garage', 39.1, { garageDoor: 1, via: 'Komunikacja' }]],
          [['Kotłownia', 'tech', 9], ['Komunikacja', 'corridor', 10, { stairs: 'stairs-u' }], ['Pom. gospodarcze 2', 'storage', 12]]] },
        { lv: 0, x0: 0, y0: 0, x1: 11.65, y1: 7.3, dir: 'rows', strips: [
          [['Pokój dzienny', 'living', 44], ['Gabinet', 'office', 12]],
          [['Spiżarnia', 'storage', 2], ['WC', 'wc', 2.5], ['Hol', 'corridor', 9, { stairs: 'stairs-u' }], ['Wiatrołap', 'hall', 4.5, { entry: 1 }]]] },
        { lv: 1, x0: 0, y0: 0, x1: 11.65, y1: 7.3, dir: 'rows', strips: [
          [['Sypialnia 1', 'bedroom', 16], ['Łazienka 1', 'bath', 5, { via: 'Sypialnia 1' }], ['Garderoba', 'wardrobe', 4, { via: 'Sypialnia 1' }], ['Sypialnia 2', 'bedroom', 13]],
          [['Sypialnia 3', 'kids', 12], ['Łazienka', 'bath', 6], ['Hol piętra', 'corridor', 10, { stairs: 'stairs-spiral' }]]] }],
      api: [['ramp', -1, 'Garaż'], ['balcony', 1, 'S', 400]] },
  },
  {
    nr: 6, id: '44150td', vardas: 'Plan 44150TD (Architectural Designs)', tipas: 'Šlaitas: priekis 1 aukštas, galas 2', tikslas: 90,
    url: 'https://www.architecturaldesigns.com/house-plans/multi-level-modern-house-plan-for-the-rear-sloping-lot-44150td',
    src: { w: ft(30), d: ft(48), gabNoGarage: true, levels: 2, naud: sqft(2256), garage: 47.8, ridge: 7.62, ridgeFrom: 'low', roof: { types: ['shed', 'flat'] }, roomsExact: false,
      perLevel: { '-1': 111.5, 0: 98.1 },
      rooms: [['Techninė', 'tech'], ['Sandėlis', 'storage'], ['Skalbykla', 'laundry'], ['Koridorius', 'corridor'], ['Poilsio kambarys', 'room'], ['Miegamasis 1', 'bedroom'], ['Vonia 1', 'bath'], ['Miegamasis 2', 'bedroom'], ['Vonia 2', 'bath'],
        ['Prieškambaris', 'hall'], ['Kabinetas', 'office'], ['WC', 'wc'], ['Virtuvė', 'kitchen'], ['Valgomasis', 'dining'], ['Svetainė', 'living'], ['Koridorius 0', 'corridor'], ['Garažas', 'garage']],
      features: ['garazas', 'slaitas_walkout', 'balkonas'],
      pastabos: 'Puslapis šiuo metu grąžina 404 – duomenys iš etalonai.csv (informatorių kopija 2026-11-30) ir paieškos santraukos: 2256 ft² (98,1 + 111,5 m²), 2 miegamieji apatiniame lygyje su išėjimu į kiemą, 2,5 vonios, 2 vietų garažas 47,8 m² kitame sklypo aukštyje, kalvis 7,62 m (matuojamas nuo žemesnės – kiemo – pusės: iš gatvės namas vieno aukšto), balkonas virš šlaito. Matmenys 30′×48′ – be garažo (prielaida).' },
    build: { extWall: 30, levels: [{ idx: -1, height: 260, slab: 30 }, { idx: 0, height: 275, slab: 30 }], roof: { type: 'shed', pitch: 5, overhang: 40 }, facade: 'fac-wood-black',
      site: { street: 'N' },
      blocks: [
        { lv: -1, x0: 0, y0: 0, x1: 8.84, y1: 14.33, dir: 'rows', strips: [
          [['Techninė', 'tech', 8], ['Sandėlis', 'storage', 12], ['Skalbykla', 'laundry', 5], ['Koridorius', 'corridor', 10, { stairs: 'stairs-u' }]],
          [['Poilsio kambarys', 'room', 35]],
          [['Miegamasis 1', 'bedroom', 14], ['Vonia 1', 'bath', 6, { via: 'Miegamasis 1' }], ['Drabužinė', 'wardrobe', 3, { via: 'Miegamasis 1' }], ['Vonia 2', 'bath', 5.5, { via: 'Miegamasis 2' }], ['Miegamasis 2', 'bedroom', 13]]] },
        { lv: 0, x0: 0, y0: 0, x1: 8.84, y1: 12.2, dir: 'rows', strips: [
          [['Prieškambaris', 'hall', 6, { entry: 1 }], ['Kabinetas', 'office', 12], ['WC', 'wc', 2.5], ['Sandėliukas', 'storage', 4.6]],
          [['Koridorius 0', 'corridor', 10, { stairs: 'stairs-u' }], ['Virtuvė', 'kitchen', 14]],
          [['Valgomasis', 'dining', 14], ['Svetainė', 'living', 35]]] },
        { lv: 0, x0: -6.9, y0: 0, x1: 0, y1: 7.4, dir: 'rows', strips: [[['Garažas', 'garage', 47.8, { garageDoor: 1, via: 'Prieškambaris' }]]] }],
      api: [['slope', 300], ['balcony0', 0, 'S', 600]] },
  },
  {
    nr: 7, id: '57273ha', vardas: 'Plan 57273HA (Architectural Designs)', tipas: 'Požeminis garažas su nuovaža', tikslas: 90,
    url: 'https://www.architecturaldesigns.com/house-plans/57273HA',
    src: { w: ft(107), d: ft(59, 4), levels: 2, naud: sqft(2653), garage: sqft(3280), ridge: ft(26, 6), roof: { types: ['gable', 'hip'], pitch: 33.7 }, roomsExact: false,
      perLevel: { '-1': sqft(151), 0: sqft(2502) },
      rooms: [['Valgomasis', 'dining'], ['Virtuvė', 'kitchen'], ['Sandėliukas', 'storage'], ['Skalbykla', 'laundry'], ['Purvo kambarys', 'hall'], ['Didžioji svetainė', 'living'], ['Prieškambaris', 'hall'], ['Balkono koridorius', 'corridor'],
        ['Miegamasis 2', 'bedroom'], ['Vonia', 'bath'], ['Miegamasis 3', 'bedroom'], ['WC', 'wc'], ['Kabinetas', 'office'], ['Pagr. miegamasis', 'bedroom'], ['Pagr. vonia', 'bath'], ['Drabužinė', 'wardrobe'], ['Garažas', 'garage'],
        ['Eksponavimo garažas', 'garage'], ['Dirbtuvės', 'garage'], ['Laiptinė', 'corridor'], ['WC apačioje', 'wc']],
      features: ['garazas', 'rusys', 'nuovaza', 'nuovaza_vidine', 'slaitas_walkout', 'aukstos_lubos'],
      pastabos: '2653 ft² (apatinis 151 + pagrindinis 2502), garažai iš viso 3280 ft² (6 automobiliai), kalvis 26′6″, šlaitai 8:12 ir 10:12, didžiosios svetainės lubos 15′, vidinė nuovaža iš pagrindinio garažo į apatinį eksponavimo garažą. Apatinis garažas padalintas į ≤ 250 m² (E12 riba) ir dirbtuves.' },
    build: { extWall: 30, levels: [{ idx: -1, height: 300, slab: 30 }, { idx: 0, height: 275, slab: 30 }], roof: { type: 'gable', pitch: 33.7, overhang: 50 }, facade: 'fac-wood-grey',
      site: { w: 5400, d: 4000, x: -1100, y: -1100 },
      blocks: [
        { lv: 0, x0: 7.4, y0: 6.0, x1: 23.0, y1: 17.78, dir: 'rows', strips: [
          [['Valgomasis', 'dining', 14], ['Virtuvė', 'kitchen', 22], ['Sandėliukas', 'storage', 3], ['Skalbykla', 'laundry', 7], ['Purvo kambarys', 'hall', 8]],
          [['Didžioji svetainė', 'living', 55], ['Balkono koridorius', 'corridor', 18, { stairs: 'stairs-u' }], ['Prieškambaris', 'hall', 8, { entry: 1 }]],
          [['Miegamasis 2', 'bedroom', 13], ['Vonia', 'bath', 6], ['Miegamasis 3', 'kids', 13], ['WC', 'wc', 2.5], ['Kabinetas', 'office', 14]]] },
        { lv: 0, x0: 23.0, y0: 0, x1: 32.31, y1: 8.0, dir: 'rows', strips: [
          [['Pagr. miegamasis', 'bedroom', 26]], [['Pagr. vonia', 'bath', 12, { via: 'Pagr. miegamasis' }], ['Drabužinė', 'wardrobe', 8, { via: 'Pagr. miegamasis' }]]] },
        { lv: 0, x0: 0, y0: 9.8, x1: 7.4, y1: 17.78, dir: 'rows', strips: [[['Garažas', 'garage', 55, { garageDoor: 1, via: 'Purvo kambarys' }]]] },
        { lv: -1, x0: 0, y0: 6.0, x1: 23.0, y1: 17.78, dir: 'rows', strips: [
          [['Dirbtuvės', 'garage', 35], ['Laiptinė', 'corridor', 10, { stairs: 'stairs-u' }], ['WC apačioje', 'wc', 4]],
          [['Eksponavimo garažas', 'garage', 215, { garageDoor: 1 }]]] }],
      api: [['slope', 300], ['ramp', -1, 'Eksponavimo garažas']] },
  },
  {
    nr: 8, id: '48308fm', vardas: 'Plan 48308FM (Architectural Designs)', tipas: 'Slaptas kambarys', tikslas: 90,
    url: 'https://www.architecturaldesigns.com/house-plans/secret-room-in-the-study-48308fm',
    src: { w: ft(80), d: ft(61, 3), levels: 2, naud: sqft(2650) + sqft(660), garage: sqft(380), ridge: ft(32), roof: { types: ['hip'] }, roomsExact: false,
      perLevel: { 0: sqft(2650), 1: sqft(660) },
      rooms: [['Kabinetas', 'office'], ['Slaptas kambarys', 'storage'], ['Prieškambaris', 'hall'], ['Valgomasis', 'dining'], ['Skalbykla', 'laundry'], ['Didžioji svetainė', 'living'], ['Virtuvė', 'kitchen'], ['Sandėliukas', 'storage'], ['WC', 'wc'], ['Koridorius', 'corridor'],
        ['Pagr. miegamasis', 'bedroom'], ['Pagr. vonia', 'bath'], ['Drabužinė', 'wardrobe'], ['Miegamasis 2', 'bedroom'], ['Vonia', 'bath'], ['Miegamasis 3', 'bedroom'], ['Pusryčių zona', 'dining'], ['Garažas', 'garage'], ['Poilsio kambarys', 'room']],
      features: ['garazas', 'slaptas', 'lukarnos', 'pastoge_kambarys', 'aukstos_lubos'],
      pastabos: '2650 ft² 1 aukšte + 660 ft² pastogės poilsio kambarys, garažas 380 ft² (1 vieta), kalvis 32′, lubos 9′ (įėjimas, svetainė, valgomasis, virtuvė, miegamasis 10′, kabinetas 11′ „pan vault“), slaptas kambarys už besisukančios knygų lentynos kabinete (matmenys nenurodyti), keturšlaitis su lukarnomis (kampas nenurodytas). Programoje (E13b): 2 aukštas – „Pastogė (neįrengta)“ aplink poilsio kambarį (stogas dengia visą pastatą, ne naudingasis plotas); 1 aukšto aukštis 10′ (305 cm), 9′ patalpoms r.ceilH 275 cm (kabineto 11′ – tik iki aukšto 305 cm).' },
    build: { extWall: 30, levels: [{ idx: 0, height: 305, slab: 30 }, { idx: 1, height: 240, slab: 30, knee: 30 }], roof: { type: 'hip', pitch: 40, overhang: 50 }, facade: 'fac-brick-white',
      site: { w: 4000, d: 3400, x: -800, y: -800 },
      blocks: [
        { lv: 0, x0: 0, y0: 4.0, x1: 18.0, y1: 18.37, dir: 'rows', ceilH: 275, strips: [
          [['Kabinetas', 'office', 15, { ceilH: null }], ['Slaptas kambarys', 'storage', 8, { via: 'Kabinetas', secret: 'bookcase' }], ['Prieškambaris', 'hall', 9, { entry: 1 }], ['Valgomasis', 'dining', 16], ['Skalbykla', 'laundry', 7]],
          [['Didžioji svetainė', 'living', 46], ['Koridorius', 'corridor', 18, { stairs: 'stairs-u' }], ['Virtuvė', 'kitchen', 22], ['Sandėliukas', 'storage', 3], ['WC', 'wc', 3]],
          [['Pagr. miegamasis', 'bedroom', 22, { ceilH: null }], ['Pagr. vonia', 'bath', 12, { via: 'Pagr. miegamasis' }], ['Drabužinė', 'wardrobe', 8, { via: 'Pagr. miegamasis' }], ['Miegamasis 2', 'kids', 13], ['Vonia', 'bath', 6], ['Miegamasis 3', 'kids', 13], ['Pusryčių zona', 'dining', 10]]] },
        { lv: 0, x0: 18.0, y0: 0, x1: 24.08, y1: 7.0, dir: 'rows', strips: [[['Garažas', 'garage', 35.3, { garageDoor: 1, via: 'Skalbykla' }]]] },
        { lv: 1, x0: 4.5, y0: 8.0, x1: 13.0, y1: 15.5, dir: 'rows', strips: [[['Poilsio kambarys', 'room', 61.3]]] },
        // E13b: neįrengta pastogė aplink poilsio kambarį – 2 aukštas užpildo visą 1 aukšto kontūrą (stogas dengia visą pastatą)
        { lv: 1, x0: 0, y0: 4.0, x1: 18.0, y1: 8.0, dir: 'rows', strips: [[['Pastogė Š', 'attic', 70]]] },
        { lv: 1, x0: 0, y0: 15.5, x1: 18.0, y1: 18.37, dir: 'rows', strips: [[['Pastogė P', 'attic', 50]]] },
        { lv: 1, x0: 0, y0: 8.0, x1: 4.5, y1: 15.5, dir: 'rows', strips: [[['Pastogė V', 'attic', 32]]] },
        { lv: 1, x0: 13.0, y0: 8.0, x1: 18.0, y1: 15.5, dir: 'rows', strips: [[['Pastogė R', 'attic', 36]]] },
        { lv: 1, x0: 18.0, y0: 0, x1: 24.08, y1: 7.0, dir: 'rows', strips: [[['Pastogė virš garažo', 'attic', 41]]] }],
      api: [['secret', 'Slaptas kambarys', 'bookcase'], ['dormers', 'Poilsio kambarys', 2]] },
  },
  {
    nr: 9, id: 'koge-ii', vardas: 'KOGE II (M&L Lipińscy)', tipas: 'Antresolė', tikslas: 90,
    url: 'https://lipinscy.pl/uploads/pdfs/koge-ii/',
    src: { area: 105.06, levels: 2, naud: 137.52, ridge: 9.57, roof: { types: ['gable'], pitch: 30 }, roomsExact: true, terrace: 42.06,
      rooms: [[0, 'Wiatrołap', 'hall', 3.43], [0, 'Komunikacja', 'corridor', 10.28], [0, 'Kuchnia', 'kitchen', 8.86], [0, 'Pokój dzienny', 'living', 31.06], [0, 'Pokój', 'bedroom', 14.06], [0, 'Łazienka', 'bath', 4.93], [0, 'Pralnia, c.o.', 'laundry', 6.14], [0, 'Schowek', 'storage', 2.18], [0, 'Podest', 'corridor', 3.1],
        [1, 'Komunikacja', 'corridor', 5.98], [1, 'Pokój 1', 'bedroom', 14.04], [1, 'Łazienka', 'bath', 6.36], [1, 'Pokój 2', 'bedroom', 12.03], [1, 'Pokój 3', 'bedroom', 14.6], [1, 'Schody', 'corridor', 3.57]],
      features: ['antresole', 'terasa'],
      pastabos: 'PDF lapas: visų patalpų plotai (parteris 80,94 + podestas 3,1, aukštas 56,58 m²), užstatymas 105,06 m², kalvis 9,57 m, 30°, sklypo min. plotis 19 m. Pastato matmenys nenurodyti – lyginamas užstatymo plotas. Terasa 42,06 m² – lauko zona. Svetainė per du aukštus – virš jos 2 aukšte „Tuštuma (antresolė)“ (E13b): be grindų, ne plotas, stogas tęsiasi per ją, koridoriaus pusėje – turėklas.' },
    build: { extWall: 44, levels: [{ idx: 0, height: 265, slab: 30 }, { idx: 1, height: 255, slab: 30 }], roof: { type: 'gable', pitch: 30, overhang: 50 }, facade: 'fac-plaster-grey',
      blocks: [
        { lv: 0, x0: 0, y0: 0, x1: 11.16, y1: 8.62, dir: 'cols', strips: [
          [['Pokój dzienny', 'living', 31.06]],
          [['Kuchnia', 'kitchen', 8.86], ['Komunikacja', 'corridor', 10.28, { stairsUnder: 'Schody' }], ['Wiatrołap', 'hall', 3.43, { entry: 1 }]],
          [['Pokój', 'bedroom', 14.06], ['Łazienka', 'bath', 4.93], ['Pralnia, c.o.', 'laundry', 6.14], ['Schowek', 'storage', 2.18], ['Podest', 'corridor', 3.1]]] },
        { lv: 1, x0: 3.95, y0: 0, x1: 11.16, y1: 8.62, dir: 'cols', strips: [
          [['Pokój 1', 'bedroom', 14.04], ['Schody', 'corridor', 3.57], ['Komunikacja', 'corridor', 5.98], ['Pokój 2', 'kids', 12.03]],
          [['Pokój 3', 'bedroom', 14.6], ['Łazienka', 'bath', 6.36]]] },
        { lv: 1, x0: 0, y0: 0, x1: 3.95, y1: 8.62, dir: 'cols', strips: [[['Antresolė virš svetainės', 'void', 30]]] }, // E13b: svetainė per du aukštus
        { lv: 0, x0: 0, y0: 8.62, x1: 7.0, y1: 14.63, outdoor: true, dir: 'rows', strips: [[['Taras', 'terrace', 42.06]]] }] },
  },
  {
    nr: 10, id: '370005sen', vardas: 'Plan 370005SEN (Architectural Designs)', tipas: 'Plokščias eksploatuojamas stogas', tikslas: 90,
    url: 'https://architecturaldesigns.com/house-plans/contemporary-oasis-house-plan-with-roof-top-terrace-370005sen',
    src: { w: ft(96), d: ft(48), levels: 1, naud: sqft(2210), garage: sqft(932), ridge: ft(15), roof: { types: ['terrace'], pitch: 1.2 }, roomsExact: false,
      rooms: [['Prieškambaris', 'hall'], ['Rūbinė', 'wardrobe'], ['Didžioji svetainė', 'living'], ['Virtuvė', 'kitchen'], ['Valgomasis', 'dining'], ['Sandėliukas', 'storage'], ['Kabinetas', 'office'], ['WC', 'wc'],
        ['Miegamasis 2', 'bedroom'], ['Miegamasis 3', 'bedroom'], ['Vonia', 'bath'], ['Pagr. miegamasis', 'bedroom'], ['Pagr. vonia', 'bath'], ['Drabužinė', 'wardrobe'], ['Skalbykla', 'laundry'], ['Koridorius', 'corridor'], ['Garažas', 'garage']],
      features: ['garazas', 'stogo_terasa', 'stogo_laiptai'],
      pastabos: '2210 ft² šildomas, garažas 932 ft² (3 vietos), įėjimo prieangis 252 ft², „Balcony/Veranda“ 1071 ft² (greičiausiai stogo terasa), dengta terasa 296 ft², plokščias stogas 0,25:12, kalvis 15′. Kaip patenkama į stogo terasą – puslapis nenurodo.' },
    build: { extWall: 30, levels: [{ idx: 0, height: 275, slab: 30 }], roof: { type: 'terrace', pitch: 2, overhang: 0, parapet: 100 }, facade: 'fac-plaster-white',
      site: { w: 4600, d: 3000, x: -900, y: -800 },
      blocks: [
        { lv: 0, x0: 9.0, y0: 0, x1: 18.0, y1: 14.33, dir: 'rows', strips: [
          [['Prieškambaris', 'hall', 7, { entry: 1 }], ['Rūbinė', 'wardrobe', 1.5], ['Kabinetas', 'office', 13], ['WC', 'wc', 3]],
          [['Didžioji svetainė', 'living', 41]],
          [['Virtuvė', 'kitchen', 18], ['Sandėliukas', 'storage', 4], ['Skalbykla', 'laundry', 7]],
          [['Valgomasis', 'dining', 14], ['Purvo kambarys', 'hall', 6]]] },
        { lv: 0, x0: 18.0, y0: 5.5, x1: 28.96, y1: 14.33, dir: 'rows', strips: [
          [['Miegamasis 2', 'kids', 13], ['Koridorius', 'corridor', 18, { stairs: 'stairs-l' }], ['Miegamasis 3', 'kids', 13]],
          [['Vonia', 'bath', 6], ['Pagr. miegamasis', 'bedroom', 20], ['Pagr. vonia', 'bath', 12, { via: 'Pagr. miegamasis' }], ['Drabužinė', 'wardrobe', 9, { via: 'Pagr. miegamasis' }]]] },
        { lv: 0, x0: 0, y0: 4.2, x1: 9.0, y1: 14.33, dir: 'rows', strips: [[['Garažas', 'garage', 86.6, { garageDoor: 1, via: 'Purvo kambarys' }]]] }] },
  },
];

/* ---------- Geometrija (Node): blokai → kambariai, angos, laiptai ---------- */
const INT = 12, r5 = (v) => Math.round(v / 5) * 5;
const HABIT = { living: 1, dining: 1, kitchen: 1, bedroom: 1, kids: 1, office: 1, room: 1, gym: 1, cinema: 1, bath: 1 };
const SPACE = { void: 1, attic: 1 }; // E13b: tuštuma / neįrengta pastogė – be langų ir durų (app/js/p-erdves.js)
/** Blokas → stačiakampiai kambariai. Juostų storis ir kambarių ilgis parenkami taip, kad GRYNASIS plotas (tarp sienų paviršių:
    išorinė siena – pusė extWall, vidinė – pusė 12 cm) būtų lygus šaltinio plotui; jei bloko plotas su šaltiniu nesutampa –
    likutis paskirstomas proporcingai (tai ir matuoja testas). half(side) – pusė sienos bloko krašte (išorinė / vidinė). */
function pack(b, half, snap = 5) {
  const rS = (v) => Math.round(v / snap) * snap; // E13c: sienų padėties žingsnis (numatytasis 5 cm; build.snap)
  const X0 = b.x0 * 100, Y0 = b.y0 * 100, X1 = b.x1 * 100, Y1 = b.y1 * 100;
  const rows = b.dir !== 'cols', L = rows ? X1 - X0 : Y1 - Y0, T = rows ? Y1 - Y0 : X1 - X0;
  const hL0 = half(rows ? 'W' : 'N'), hL1 = half(rows ? 'E' : 'S'), hT0 = half(rows ? 'N' : 'W'), hT1 = half(rows ? 'S' : 'E'), hi = INT / 2;
  const area = (s) => s.reduce((m, r) => m + r[2], 0) * 1e4;
  const nS = b.strips.length;
  const tw = (i) => (i === 0 ? hT0 : hi) + (i === nS - 1 ? hT1 : hi);
  // juostos grynasis storis: A_s / grynasis ilgis
  const tn = b.strips.map((s) => area(s) / (L - hL0 - hL1 - INT * (s.length - 1)));
  const kT = (T - b.strips.reduce((m, s, i) => m + tw(i), 0)) / tn.reduce((m, v) => m + v, 0);
  const out = [];
  let t0 = rows ? Y0 : X0;
  b.strips.forEach((s, si) => {
    const th = tn[si] * kT + tw(si), t1 = si === nS - 1 ? (rows ? Y1 : X1) : rS(t0 + th);
    const tnet = t1 - t0 - tw(si), n = s.length;
    const lw = (j) => (j === 0 ? hL0 : hi) + (j === n - 1 ? hL1 : hi);
    const ln = s.map((rm) => (rm[2] * 1e4) / tnet), kL = (L - s.reduce((m, rm, j) => m + lw(j), 0)) / ln.reduce((m, v) => m + v, 0);
    let l0 = rows ? X0 : Y0;
    s.forEach((rm, ri) => {
      const l1 = ri === n - 1 ? (rows ? X1 : Y1) : rS(l0 + ln[ri] * kL + lw(ri));
      const rc = rows ? { x0: l0, y0: t0, x1: l1, y1: t1 } : { x0: t0, y0: l0, x1: t1, y1: l1 };
      out.push({ name: rm[0], type: rm[1], a: rm[2], o: Object.assign(b.ceilH && !SPACE[rm[1]] ? { ceilH: b.ceilH } : {}, rm[3] || {}), rc, lv: b.lv, outdoor: !!b.outdoor });
      l0 = l1;
    });
    t0 = t1;
  });
  return out;
}
const rectPts = (c) => [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
function overlap(a, b) { // bendra kraštinė dviejų stačiakampių (ilgis ≥ 0) → {x,y,len,horiz}
  const e = 1;
  if (Math.abs(a.x1 - b.x0) < e || Math.abs(a.x0 - b.x1) < e) {
    const x = Math.abs(a.x1 - b.x0) < e ? a.x1 : a.x0, y0 = Math.max(a.y0, b.y0), y1 = Math.min(a.y1, b.y1);
    if (y1 - y0 > 0) return { x, y: (y0 + y1) / 2, len: y1 - y0, vert: true, s0: y0, s1: y1 };
  }
  if (Math.abs(a.y1 - b.y0) < e || Math.abs(a.y0 - b.y1) < e) {
    const y = Math.abs(a.y1 - b.y0) < e ? a.y1 : a.y0, x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1);
    if (x1 - x0 > 0) return { x: (x0 + x1) / 2, y, len: x1 - x0, vert: false, s0: x0, s1: x1 };
  }
  return null;
}
/** Išorinės kraštinės dalys (be kaimynų tame pačiame aukšte). */
function extEdges(R, same) {
  const c = R.rc, edges = [
    { a: [c.x0, c.y0], b: [c.x1, c.y0], side: 'N' }, { a: [c.x1, c.y0], b: [c.x1, c.y1], side: 'E' },
    { a: [c.x1, c.y1], b: [c.x0, c.y1], side: 'S' }, { a: [c.x0, c.y1], b: [c.x0, c.y0], side: 'W' }];
  const out = [];
  for (const e of edges) {
    const horiz = e.a[1] === e.b[1], lo = horiz ? Math.min(e.a[0], e.b[0]) : Math.min(e.a[1], e.b[1]), hi = horiz ? Math.max(e.a[0], e.b[0]) : Math.max(e.a[1], e.b[1]);
    let segs = [[lo, hi]];
    for (const q of same) {
      if (q === R) continue;
      const ov = overlap(c, q.rc);
      if (!ov || ov.vert === horiz) continue;
      if (horiz ? Math.abs(ov.y - e.a[1]) > 1 : Math.abs(ov.x - e.a[0]) > 1) continue;
      segs = segs.flatMap(([s0, s1]) => [[s0, Math.min(s1, ov.s0)], [Math.max(s0, ov.s1), s1]]).filter(([s0, s1]) => s1 - s0 > 1);
    }
    segs.forEach(([s0, s1]) => out.push({ side: e.side, horiz, s0, s1, len: s1 - s0, c: horiz ? e.a[1] : e.a[0] }));
  }
  return out.sort((a, b) => b.len - a.len);
}
const PRI = { corridor: 5, hall: 4, living: 3, dining: 2, kitchen: 2 };
function buildBase(S, adj) {
  const B = S.build;
  let all = [];
  const ext = (B.extWall || 40) / 2;
  const mur = []; // E13c: mūrinės sienos – {lv, vert, c (cm), bearing} (taikoma naršyklėje per wallProps)
  B.blocks.forEach((b0) => {
    // E13c: derinimas – kambario tikslinis plotas pakoreguojamas pagal programos plotą (adj, žr. fitAreas)
    const b = adj ? Object.assign({}, b0, { strips: b0.strips.map((st) => st.map((rm) => { const k = adj[b0.lv + ':' + rm[0]]; return k ? [rm[0], rm[1], rm[2] * k, rm[3]] : rm; })) }) : b0;
    // bloko kraštas, besiliečiantis su kitu to paties aukšto bloku, – vidinė siena
    const touch = (side) => B.blocks.some((q) => q !== b && q.lv === b.lv && !q.outdoor && (
      side === 'W' ? q.x1 === b.x0 && q.y0 < b.y1 && q.y1 > b.y0 : side === 'E' ? q.x0 === b.x1 && q.y0 < b.y1 && q.y1 > b.y0 :
      side === 'N' ? q.y1 === b.y0 && q.x0 < b.x1 && q.x1 > b.x0 : q.y0 === b.y1 && q.x0 < b.x1 && q.x1 > b.x0));
    const part = pack(b, (side) => (b.outdoor ? 0 : touch(side) ? INT / 2 : ext), B.snap || 5);
    all = all.concat(part);
    if (b.mur) { // juostų ribos (b.mur.bearing – ribų indeksai 1..n−1) – laikančios sienos, kitos bloko pertvaros – mūrinės
      const rows = b.dir !== 'cols', t0s = [...new Set(part.map((R) => (rows ? R.rc.y0 : R.rc.x0)))].sort((x, y) => x - y);
      mur.push({ lv: b.lv, all: true, box: [b.x0 * 100, b.y0 * 100, b.x1 * 100, b.y1 * 100] });
      (b.mur.bearing || []).forEach((i) => mur.push({ lv: b.lv, vert: !rows, c: t0s[i] }));
    }
  });
  let n = 0;
  const id = (k) => k + (++n);
  const rooms = [], openings = [], items = [];
  all.forEach((R) => { R.id = id('r'); rooms.push(Object.assign({ id: R.id, level: R.lv, type: R.type, name: R.name, pts: rectPts(R.rc) }, R.o.ceilH ? { ceilH: R.o.ceilH } : {})); });
  const levels = [...new Set(all.map((r) => r.lv))];
  const knee = (lv) => (B.levels.find((l) => l.idx === lv) || {}).knee;
  const skyl = [];
  for (const lv of levels) {
    const same = all.filter((r) => r.lv === lv && !r.outdoor);
    const byName = (nm) => same.find((r) => r.name === nm);
    for (const R of same) {
      if (SPACE[R.type]) continue;
      const ex = extEdges(R, same);
      // langai
      if (HABIT[R.type] && !R.o.noWin) {
        if (knee(lv) != null && lv === Math.max(...levels)) { // pastogė – stoglangiai
          const c = R.rc; skyl.push({ id: id('sw'), preset: 'sky-78x140', x: r5((c.x0 + c.x1) / 2), y: r5(c.y0 + (c.y1 - c.y0) * 0.3) });
        } else if (ex.length) {
          const e = ex[0], nW = R.type === 'living' && e.len >= 500 ? 2 : 1, bath = R.type === 'bath';
          for (let k = 0; k < nW; k++) {
            const s = e.s0 + (e.len * (k + 1)) / (nW + 1);
            openings.push({ id: id('w'), level: lv, kind: 'window', x: e.horiz ? r5(s) : e.c, y: e.horiz ? e.c : r5(s), w: bath ? 60 : Math.min(180, r5(e.len * 0.4)), h: bath ? 90 : 150, sill: bath ? 140 : 85, style: bath ? 'single' : 'double', frame: 'pvc' });
          }
          if (R.type === 'living' && ex[1] && ex[1].len >= 200) { const e2 = ex[1], s = (e2.s0 + e2.s1) / 2; openings.push({ id: id('w'), level: lv, kind: 'window', x: e2.horiz ? r5(s) : e2.c, y: e2.horiz ? e2.c : r5(s), w: Math.min(240, r5(e2.len * 0.5)), h: 220, sill: 0, style: 'triple', frame: 'pvc' }); }
        }
      }
      // lauko durys, garažo vartai
      if (R.o.entry && ex.length) { const e = ex.find((q) => q.side === (S.build.site && S.build.site.street) ) || ex.find((q) => q.side === 'S') || ex[0]; const s = (e.s0 + e.s1) / 2; openings.push({ id: id('d'), level: lv, kind: 'door', type: 'ext-steel', x: e.horiz ? r5(s) : e.c, y: e.horiz ? e.c : r5(s), w: 100, h: 210, sill: 0, handle: 'lever' }); }
      if (R.o.garageDoor && ex.length) { const e = ex.find((q) => q.side === 'S' && q.len >= 300) || ex[0]; const s = (e.s0 + e.s1) / 2, dbl = e.len >= 620; openings.push({ id: id('d'), level: lv, kind: 'door', type: dbl ? 'garage-double' : 'garage', x: e.horiz ? r5(s) : e.c, y: e.horiz ? e.c : r5(s), w: dbl ? 500 : 250, h: 220, sill: 0 }); }
      // vidaus durys
      if (!PRI[R.type] || R.type === 'kitchen' || R.type === 'dining' || R.type === 'living') {
        let best = null;
        if (R.o.via && byName(R.o.via)) { const q = byName(R.o.via), ov = overlap(R.rc, q.rc); if (ov && ov.len >= 90) best = { q, ov }; }
        if (!best) for (const q of same) {
          if (q === R || SPACE[q.type] || (R.type === 'living' && q.type !== 'corridor' && q.type !== 'hall')) continue;
          const ov = overlap(R.rc, q.rc); if (!ov || ov.len < 90) continue;
          const pr = (PRI[q.type] || 0) - (q.type === R.type ? 9 : 0);
          if (!best || pr > best.pr) best = { q, ov, pr };
        }
        if (best && !(best.pr != null && best.pr < 1 && R.type === 'living')) {
          const ov = best.ov, along = Math.min(ov.len / 2, Math.max(60, ov.len / 2));
          const s = ov.s0 + along;
          const garage = R.type === 'garage' || best.q.type === 'garage';
          openings.push({ id: id('d'), level: lv, kind: 'door', type: garage ? 'int-fire' : R.type === 'living' ? 'int-double' : 'int-flat', x: ov.vert ? ov.x : r5(s), y: ov.vert ? r5(s) : ov.y, w: garage ? 90 : R.type === 'living' ? 140 : 80, h: 210, sill: 0, handle: 'lever' });
        }
      }
      // laiptai
      if (R.o.stairsUnder) { // laiptai po viršutinio aukšto patalpa „Schody“ (anga perdangoje – toje patalpoje)
        const U = all.find((q) => q.lv === lv + 1 && q.name === R.o.stairsUnder), c = U.rc, w = c.x1 - c.x0, h = c.y1 - c.y0;
        items.push({ id: id('s'), level: lv, cat: 'stairs-straight', x: r5(c.x0 + w / 2), y: r5(c.y0 + h / 2), rot: w > h ? 90 : 0, w: 100, d: 360 });
      }
      if (R.o.stairs) {
        const c = R.rc, w = c.x1 - c.x0, h = c.y1 - c.y0;
        const D = { 'stairs-straight': [100, 360], 'stairs-l': [220, 260], 'stairs-u': [220, 280], 'stairs-spiral': [170, 170] }[R.o.stairs];
        const rot = R.o.stairs === 'stairs-straight' && w > h ? 90 : 0;
        items.push({ id: id('s'), level: lv, cat: R.o.stairs, x: r5(c.x0 + w / 2), y: r5(c.y0 + h / 2), rot, w: D[0], d: D[1] });
      }
    }
  }
  const p = {
    name: 'Etalonas ' + S.nr + ': ' + S.vardas, template: null, etalonas: S.id,
    settings: { extWall: B.extWall || 40, intWall: INT, userHeight: 180 },
    levels: B.levels, rooms, walls: [], openings, items,
    roof: Object.assign({ cover: B.roof.type === 'terrace' || B.roof.type === 'flat' ? 'roof-pvc-grey' : 'roof-concrete-graphite', exposed: 'flat' }, B.roof, skyl.length ? { windows: skyl } : {}),
    exterior: { facade: B.facade || 'fac-plaster-white', accent: null, plinth: '#55595f', frame: '#2f3338', foundation: 'PAM-01' },
    site: Object.assign({ w: 3000, d: 2400, x: -900, y: -700, fence: 'fence-panel', ground: 'grass' }, B.site || {}),
  };
  if (mur.length) Object.defineProperty(p, '_mur', { value: mur, enumerable: false });
  return p;
}
/* E13c: mūrinės vidinės sienos (naršyklėje): laikančios – silikatų blokeliai 250 mm + tinkas 2×15 = 28 cm (wallProps, bearing),
   kitos bloko pertvaros – 115 mm + tinkas = 14,5 cm; be mur – numatytoji pertvara (settings.intWall 12 cm). Tikras PL mūrinio namo
   parteris: laikančios 24–25 cm ir pertvaros 12 cm, grynasis plotas matuojamas tarp tinkuotų paviršių. */
function applyMur(p, mur) {
  const W = N.Core.walls;
  const lvls = [...new Set(mur.map((m) => m.lv))];
  lvls.forEach((lv) => {
    const lines = mur.filter((m) => m.lv === lv && !m.all), boxes = mur.filter((m) => m.lv === lv && m.all);
    const inBox = (q) => boxes.some((m) => q[0] >= m.box[0] - 1 && q[0] <= m.box[2] + 1 && q[1] >= m.box[1] - 1 && q[1] <= m.box[3] + 1);
    N.levelGeom(p, lv).walls.filter((w) => w.derived && !w.ext && inBox(w.a) && inBox(w.b)).forEach((w) => {
      const on = lines.some((m) => (m.vert ? Math.abs(w.a[0] - m.c) < 1 && Math.abs(w.b[0] - m.c) < 1 : Math.abs(w.a[1] - m.c) < 1 && Math.abs(w.b[1] - m.c) < 1));
      const props = on ? { asm: 'ASM-INT-SIL175', set: { core: 250 }, bearing: true } : { asm: 'ASM-INT-SIL175', set: { core: 115 } };
      (w.keys || (w.key ? [w.key] : [])).forEach((k) => W.setProps(p, k, Object.assign({}, props, { set: Object.assign({}, props.set) })));
    });
  });
  p._rev = (p._rev || 0) + 1;
}

/* ---------- Naršyklė: programos API veiksmai ir eksportas ---------- */
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const { chromium } = require('playwright');
  const root = path.join(__dirname, '..', 'app');
  const srv = http.createServer((q, s) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.addScriptTag({ content: 'window.__applyMur = ' + applyMur.toString() });
  fs.mkdirSync(OUT, { recursive: true });
  const src = [];
  for (const S of SPEC) {
    /* E13c: derinimas (build.fit – iteracijų skaičius; tik kai šaltinis pateikia kiekvieno kambario plotą): kaip vartotojas, perstumiantis
       sienas, kol programos rodomas plotas lygus katalogo plotui. Programos plotas (N.Core.areas.roomArea) jau įvertina tikrą sienų storį,
       mansardos dalį žemiau 1,6 m ir laiptų angą – todėl tikslinis plotas pakoreguojamas k ← k · a0 / a ir blokai perpakuojami. */
    let adj = null;
    if (S.build.fit && S.src.roomsExact) {
      adj = {};
      let best = null; // geriausia iteracija (mažiausia vidutinė paklaida)
      for (let it = 0; it < S.build.fit; it++) {
        const bb = buildBase(S, adj);
        const got = await pg.evaluate(({ base, mur }) => {
          const A = N.App; A.setProject(N.normalize(JSON.parse(JSON.stringify(base))), true);
          if (mur) window.__applyMur(A.p, mur);
          const o = {}; A.p.rooms.forEach((r) => (o[r.level + ':' + r.name] = N.Core.areas.roomArea(A.p, r))); return o;
        }, { base: bb, mur: bb._mur || null });
        let worst = 0, sum = 0;
        const cur = Object.assign({}, adj);
        S.src.rooms.forEach(([lv, nm, , a0]) => { const k = lv + ':' + nm, a = got[k]; if (a > 0) { const e = Math.abs(a - a0) / a0; adj[k] = (adj[k] || 1) * a0 / a; worst = Math.max(worst, e); sum += e; } });
        if (!best || sum < best.sum) best = { sum, adj: cur };
        console.log('  derinimas ' + (it + 1) + ': vidutinis nuokrypis ' + (100 * sum / S.src.rooms.length).toFixed(1) + ' %, didžiausias ' + (100 * worst).toFixed(1) + ' %');
      }
      adj = best.adj;
    }
    const base = buildBase(S, adj);
    const res = await pg.evaluate(({ base, api, mur }) => {
      const A = N.App; A.setProject(N.normalize(JSON.parse(JSON.stringify(base))), true);
      const p = A.p, msgs = [];
      if (mur) window.__applyMur(p, mur);
      const rid = (nm) => (p.rooms.find((r) => r.name === nm) || {}).id;
      for (const st of api || []) {
        const [k, a1, a2, a3] = st;
        if (k === 'balcony' || k === 'balcony0') {
          if (k === 'balcony0') { msgs.push('balkonas 1 aukšte (virš šlaito) programoje negalimas – N.Core.facade.attach leidžia tik nuo 2 aukšto'); continue; }
          const r = N.Core.facade.attach.add(p, { kind: 'balcony', level: a1, side: a2, w: a3 }); if (!r.ok) msgs.push('balkonas: ' + r.why);
        } else if (k === 'roofPart') {
          p.roofs = [{ id: N.uid('rf'), rooms: a1.map(rid).filter(Boolean), type: a2, pitch: a3, overhang: 40, cover: p.roof.cover }];
        } else if (k === 'ramp') {
          const g = p.rooms.find((r) => r.name === a2), c = N.G.centroid(g.pts), bb = N.G.bbox(g.pts);
          const w = [c[0], bb.y1 + 30];
          const NV = N.Nuovaza, pl = NV.placeAt(p, a1, w, a1);
          const r = NV.make(p, { type: 'straight', fromLevel: a1, width: 350, x: pl.x, y: pl.y, dir: pl.dir });
          (p.ramps = p.ramps || []).push(r); NV.ensureGarage(p, r);
        } else if (k === 'secret') {
          const r = N.Slaptas.apply(p, rid(a1), a2); if (!r.ok) msgs.push('slaptas: ' + (r.msgs || []).join('; '));
        } else if (k === 'dormers') {
          const g = p.rooms.find((r) => r.name === a1), bb = N.G.bbox(g.pts);
          p.roof.windows = p.roof.windows || [];
          for (let i = 0; i < a2; i++) p.roof.windows.push({ id: N.uid('rw'), preset: 'dormer-gable', x: Math.round(bb.x0 + (bb.x1 - bb.x0) * (i + 1) / (a2 + 1)), y: Math.round(bb.y1 + 150) });
        } else if (k === 'slope') {
          A.applySlope('slope', { dz: a1, dir: 90 }); p.site.walkout = true;
        }
      }
      p._rev = (p._rev || 0) + 1;
      if (N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
      const out = N.clone(p);
      ['id', 'created', 'updated', '_rev', 'sim'].forEach((k) => delete out[k]);
      return { out, msgs };
    }, { base, api: S.build.api, mur: base._mur || null });
    const file = String(S.nr).padStart(2, '0') + '-' + S.id + '.json';
    fs.writeFileSync(path.join(OUT, file), JSON.stringify(res.out, null, 1) + '\n');
    src.push(Object.assign({ nr: S.nr, id: S.id, failas: file, vardas: S.vardas, tipas: S.tipas, tikslas: S.tikslas, url: S.url, api: res.msgs }, S.src));
    console.log(file, res.out.rooms.length + ' kambariai', res.msgs.join('; '));
  }
  fs.writeFileSync(path.join(OUT, 'saltiniai.json'), JSON.stringify(src, null, 1) + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
})();
