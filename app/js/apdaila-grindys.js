/* APDAILA (A): grindų tipai × spalvos – papildo N.MAT (grupė 'floor') po catalog.js ir catalog-plus.js.
   50 tipų (parketlentės, eglutės, laminatai, vinilas / SPC, plytelės, akmuo, mikrocementas, epoksidas, kilimai, kamštis, guma),
   kiekvienas 5–6 spalvų, kiekviena spalva = atskiras N.MAT įrašas (id: fa-<tipas>-<spalva>), kad projektas toliau saugotų N.MAT id.
   Kaina – iš kainų lentelės kodo (price) × daugiklis (mult); savų kainų čia nėra. Daugikliai pagal rūšį – prielaida – tikslinama,
   kai bus patikrinti gamintojų duomenys iš paieškos CSV (docs/komanda/apdaila.md).
   Papildomi laukai grupavimui parinkiklyje: fam (tipo id), famName (tipo pavadinimas), colName (spalvos pavadinimas).
   N.APDAILA.floorTypes – tipų sąrašas (id, name, kiekis spalvų) – parinkiklis ir testai. Įkeliama po catalog-plus.js, prieš catalog-ui.js. */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT;
  if (!M) return;
  const A = (N.APDAILA = N.APDAILA || {});
  const add = (id, o) => (M[id] = Object.assign({ id, group: 'floor' }, o));

  /* ---------- spalvų rinkiniai: [pavadinimas, hex] ---------- */
  const OAK = [['Natūrali', '#c9a27a'], ['Balinta', '#e2d3bf'], ['Medaus', '#b98a58'], ['Rūkyta', '#8a6547'], ['Pilka', '#aaa398'], ['Tamsi', '#5e4230']];
  const LIGHT = [['Natūrali', '#dcc39b'], ['Balinta', '#ebe0cc'], ['Šilta', '#cfa978'], ['Pilka', '#b8b0a4'], ['Rudo', '#a47a52']];
  const DARK = [['Natūrali', '#8b5e3c'], ['Šokolado', '#5b3a29'], ['Kavos', '#6e4a32'], ['Rūkyta', '#4a392e'], ['Raudonmedžio', '#8a4b33'], ['Juoda', '#2e2a27']];
  const GREY = [['Šviesiai pilka', '#c4c1bb'], ['Pilka', '#a6a39d'], ['Taupe', '#9b8f82'], ['Grafito', '#6a6866'], ['Antracito', '#46464a']];
  const WARM = [['Smėlio', '#d8c7a6'], ['Kreminė', '#e5dccb'], ['Rusva', '#b69a78'], ['Šviesiai pilka', '#c9c5be'], ['Pilka', '#8f8c88'], ['Rudo', '#7b5f47']];
  const TILE = [['Balta', '#ece9e3'], ['Smėlio', '#d9cdb8'], ['Šviesiai pilka', '#c6c4c0'], ['Pilka', '#9a9893'], ['Antracito', '#4b4d50'], ['Rusva', '#a58d74']];
  const STONE = [['Šviesi', '#d8d1c3'], ['Smėlio', '#c8b99d'], ['Pilka', '#9a9893'], ['Tamsi', '#5d5f61'], ['Rusva', '#8c6f58']];
  const CONC = [['Šviesi', '#d6d2cc'], ['Šilta', '#cbbfae'], ['Pilka', '#9d9a95'], ['Tamsi', '#6b6a68'], ['Juoda', '#3a3b3d']];
  const CARPET = [['Smėlio', '#cbbba4'], ['Šviesiai pilka', '#b3b0ab'], ['Pilka', '#8f8c88'], ['Grafito', '#585a5d'], ['Mėlyna', '#4f6584'], ['Žalia', '#6a7d62']];

  /* ---------- tipai ----------
     [id, pavadinimas, trumpas, tex, kainos kodas, daugiklis, spalvų rinkinys, dydis cm (plytelėms: [w, h]) arba null] */
  const T = [
    // Parketlentės (GRI-05) – 12 rūšių
    ['pl-azuolas', 'Ąžuolo parketlentė', 'Ąžuolas', 'wood', 'GRI-05', 1.0, OAK],
    ['pl-uosis', 'Uosio parketlentė', 'Uosis', 'wood', 'GRI-05', 0.95, LIGHT],
    ['pl-buksmedis', 'Buksmedžio parketlentė', 'Buksmedis', 'wood', 'GRI-05', 0.95, LIGHT],
    ['pl-klevas', 'Klevo parketlentė', 'Klevas', 'wood', 'GRI-05', 1.0, LIGHT],
    ['pl-riesutmedis', 'Riešutmedžio parketlentė', 'Riešutmedis', 'wood', 'GRI-05', 1.35, DARK],
    ['pl-maumedis', 'Maumedžio parketlentė', 'Maumedis', 'wood', 'GRI-05', 0.85, LIGHT],
    ['pl-vysnia', 'Vyšnios parketlentė', 'Vyšnia', 'wood', 'GRI-05', 1.2, DARK],
    ['pl-tikmedis', 'Tikmedžio parketlentė', 'Tikmedis', 'wood', 'GRI-05', 1.4, DARK],
    ['pl-merbau', 'Merbau parketlentė', 'Merbau', 'wood', 'GRI-05', 1.3, DARK],
    ['pl-jatoba', 'Jatoba parketlentė', 'Jatoba', 'wood', 'GRI-05', 1.3, DARK],
    ['pl-bambukas', 'Bambuko parketlentė', 'Bambukas', 'wood', 'GRI-05', 0.9, LIGHT],
    ['pl-puse', 'Pušies parketlentė', 'Pušis', 'wood', 'GRI-05', 0.75, LIGHT],
    // Parketas eglute (GRI-06) – 6 rūšys
    ['eg-azuolas', 'Ąžuolo parketas eglute', 'Eglutė ąžuolas', 'herring', 'GRI-06', 1.0, OAK],
    ['eg-uosis', 'Uosio parketas eglute', 'Eglutė uosis', 'herring', 'GRI-06', 0.95, LIGHT],
    ['eg-riesutmedis', 'Riešutmedžio parketas eglute', 'Eglutė riešutmedis', 'herring', 'GRI-06', 1.3, DARK],
    ['eg-klevas', 'Klevo parketas eglute', 'Eglutė klevas', 'herring', 'GRI-06', 1.0, LIGHT],
    ['eg-buksmedis', 'Buksmedžio parketas eglute', 'Eglutė buksmedis', 'herring', 'GRI-06', 0.95, LIGHT],
    ['eg-merbau', 'Merbau parketas eglute', 'Eglutė merbau', 'herring', 'GRI-06', 1.25, DARK],
    // Laminatai – 8
    ['lm-ac4', 'Laminatas AC4, 8 mm', 'Laminatas AC4', 'wood', 'GRI-03', 0.9, OAK],
    ['lm-ac5-10', 'Laminatas AC5, 10 mm', 'Laminatas AC5', 'wood', 'GRI-03', 1.1, OAK],
    ['lm-ac5-12', 'Laminatas AC5, 12 mm', 'Laminatas AC5 12', 'wood', 'GRI-03', 1.25, OAK],
    ['lm-plati', 'Laminatas plačiomis lentomis', 'Laminatas plačios lentos', 'wood', 'GRI-03', 1.3, WARM],
    ['lm-4v', 'Laminatas su 4V nuožulna', 'Laminatas 4V', 'wood', 'GRI-03', 1.15, OAK],
    ['lm-drezmei', 'Laminatas atsparus drėgmei', 'Laminatas drėgmei', 'wood', 'GRI-10', 1.0, OAK],
    ['lm-eglute', 'Laminatas eglute', 'Laminatas eglute', 'herring', 'GRI-11', 1.0, OAK],
    ['lm-akmuo', 'Laminatas akmens imitacija', 'Laminatas akmuo', 'tile', 'GRI-03', 1.2, GREY, [60, 60]],
    // Vinilas / SPC – 6
    ['vn-spc', 'SPC vinilas su spynomis', 'SPC', 'wood', 'GRI-04', 1.2, OAK],
    ['vn-lvt', 'LVT vinilas klijuojamas', 'LVT', 'wood', 'GRI-04', 1.0, OAK],
    ['vn-eglute', 'SPC vinilas eglute', 'SPC eglutė', 'herring', 'GRI-04', 1.4, OAK],
    ['vn-plati', 'Vinilas plačiomis lentomis', 'Vinilas plačios lentos', 'wood', 'GRI-04', 1.3, WARM],
    ['vn-akmuo', 'Vinilas akmens imitacija', 'Vinilas akmuo', 'tile', 'GRI-04', 1.2, GREY, [60, 60]],
    ['vn-garso', 'Vinilas su garso izoliacija', 'Vinilas garso', 'wood', 'GRI-04', 1.35, OAK],
    // Plytelės (GRI-07) – 10
    ['pt-30x60', 'Akmens masės plytelės 30×60', 'Plytelės 30×60', 'tile', 'GRI-07', 1.0, TILE, [30, 60]],
    ['pt-60x60', 'Akmens masės plytelės 60×60', 'Plytelės 60×60', 'tile', 'GRI-07', 1.05, TILE, [60, 60]],
    ['pt-60x120', 'Didelio formato plytelės 60×120', 'Plytelės 60×120', 'tile', 'GRI-07', 1.4, TILE, [60, 120]],
    ['pt-80x80', 'Didelio formato plytelės 80×80', 'Plytelės 80×80', 'tile', 'GRI-07', 1.3, TILE, [80, 80]],
    ['pt-20x120', 'Medžio imitacijos plytelės 20×120', 'Plytelės medis 20×120', 'wood', 'GRI-07', 1.15, OAK],
    ['pt-betonas', 'Betono imitacijos plytelės 60×60', 'Plytelės betonas', 'tile', 'GRI-07', 1.1, CONC, [60, 60]],
    ['pt-marmuras', 'Marmuro imitacijos plytelės 60×120', 'Plytelės marmuras', 'marble', 'GRI-07', 1.5, TILE, [60, 120]],
    ['pt-terrazzo', 'Terrazzo plytelės 60×60', 'Terrazzo', 'tile', 'GRI-07', 1.45, WARM, [60, 60]],
    ['pt-cementines', 'Raštuotos (cementinės) plytelės 20×20', 'Cementinės 20×20', 'tile', 'GRI-07', 1.6, WARM, [20, 20]],
    ['pt-mozaika', 'Mozaikinės plytelės', 'Mozaika', 'tile', 'GRI-16', 1.0, TILE, [5, 5]],
    // Natūralus akmuo (GRI-15) – 4
    ['ak-skalunas', 'Skalūno plokštės', 'Skalūnas', 'stone', 'GRI-15', 1.1, STONE, [60, 60]],
    ['ak-travertinas', 'Travertino plokštės', 'Travertinas', 'stone', 'GRI-15', 1.4, STONE, [60, 60]],
    ['ak-granitas', 'Granito plokštės', 'Granitas', 'stone', 'GRI-15', 1.3, STONE, [60, 60]],
    ['ak-kalkakmenis', 'Kalkakmenio plokštės', 'Kalkakmenis', 'stone', 'GRI-15', 1.25, STONE, [60, 60]],
    // Kita – 4
    ['mk-mikrocementas', 'Mikrocementas', 'Mikrocementas', 'concrete', 'GRI-08', 1.0, CONC],
    ['ep-epoksidas', 'Epoksidinės grindys', 'Epoksidas', 'concrete', 'GRI-17', 1.0, CONC],
    ['kl-kilimas', 'Kiliminė danga', 'Kilimas', 'carpet', 'GRI-18', 1.0, CARPET],
    ['gm-guma', 'Guminė sporto danga', 'Guma', 'concrete', 'GRI-04', 1.1, CONC],
  ];

  /* ---------- EN vertimai (kiekvienas pavadinimas ir trumpinys; papildo N.I18N.en – i18n-en.js įkeliamas anksčiau) ---------- */
  const EN_COL = {
    'Natūrali': 'Natural',
    'Balinta': 'Whitened',
    'Medaus': 'Honey',
    'Rūkyta': 'Smoked',
    'Pilka': 'Grey',
    'Tamsi': 'Dark',
    'Šilta': 'Warm',
    'Rudo': 'Brown',
    'Šokolado': 'Chocolate',
    'Kavos': 'Coffee',
    'Raudonmedžio': 'Mahogany',
    'Juoda': 'Black',
    'Šviesiai pilka': 'Light grey',
    'Taupe': 'Taupe',
    'Grafito': 'Graphite',
    'Antracito': 'Anthracite',
    'Smėlio': 'Sand',
    'Kreminė': 'Cream',
    'Rusva': 'Tan',
    'Balta': 'White',
    'Šviesi': 'Light',
    'Mėlyna': 'Blue',
    'Žalia': 'Green',
  };
  const EN_TYPE = {
    'pl-azuolas': ['Oak engineered plank', 'Oak'],
    'pl-uosis': ['Ash engineered plank', 'Ash'],
    'pl-buksmedis': ['Beech engineered plank', 'Beech'],
    'pl-klevas': ['Maple engineered plank', 'Maple'],
    'pl-riesutmedis': ['Walnut engineered plank', 'Walnut'],
    'pl-maumedis': ['Larch engineered plank', 'Larch'],
    'pl-vysnia': ['Cherry engineered plank', 'Cherry'],
    'pl-tikmedis': ['Teak engineered plank', 'Teak'],
    'pl-merbau': ['Merbau engineered plank', 'Merbau'],
    'pl-jatoba': ['Jatoba engineered plank', 'Jatoba'],
    'pl-bambukas': ['Bamboo engineered plank', 'Bamboo'],
    'pl-puse': ['Pine engineered plank', 'Pine'],
    'eg-azuolas': ['Oak herringbone parquet', 'Herringbone oak'],
    'eg-uosis': ['Ash herringbone parquet', 'Herringbone ash'],
    'eg-riesutmedis': ['Walnut herringbone parquet', 'Herringbone walnut'],
    'eg-klevas': ['Maple herringbone parquet', 'Herringbone maple'],
    'eg-buksmedis': ['Beech herringbone parquet', 'Herringbone beech'],
    'eg-merbau': ['Merbau herringbone parquet', 'Herringbone merbau'],
    'lm-ac4': ['Laminate AC4, 8 mm', 'Laminate AC4'],
    'lm-ac5-10': ['Laminate AC5, 10 mm', 'Laminate AC5'],
    'lm-ac5-12': ['Laminate AC5, 12 mm', 'Laminate AC5 12'],
    'lm-plati': ['Laminate wide plank', 'Laminate wide plank'],
    'lm-4v': ['Laminate with 4V bevel', 'Laminate 4V'],
    'lm-drezmei': ['Moisture-resistant laminate', 'Laminate moisture'],
    'lm-eglute': ['Herringbone laminate', 'Laminate herringbone'],
    'lm-akmuo': ['Stone-look laminate', 'Laminate stone'],
    'vn-spc': ['SPC vinyl, click', 'SPC'],
    'vn-lvt': ['LVT vinyl, glue-down', 'LVT'],
    'vn-eglute': ['SPC vinyl herringbone', 'SPC herringbone'],
    'vn-plati': ['Vinyl wide plank', 'Vinyl wide plank'],
    'vn-akmuo': ['Stone-look vinyl', 'Vinyl stone'],
    'vn-garso': ['Vinyl with acoustic backing', 'Vinyl acoustic'],
    'pt-30x60': ['Porcelain tiles 30×60', 'Tiles 30×60'],
    'pt-60x60': ['Porcelain tiles 60×60', 'Tiles 60×60'],
    'pt-60x120': ['Large-format tiles 60×120', 'Tiles 60×120'],
    'pt-80x80': ['Large-format tiles 80×80', 'Tiles 80×80'],
    'pt-20x120': ['Wood-look tiles 20×120', 'Tiles wood-look 20×120'],
    'pt-betonas': ['Concrete-look tiles 60×60', 'Tiles concrete-look'],
    'pt-marmuras': ['Marble-look tiles 60×120', 'Tiles marble-look'],
    'pt-terrazzo': ['Terrazzo tiles 60×60', 'Terrazzo'],
    'pt-cementines': ['Patterned (cement) tiles 20×20', 'Cement tiles 20×20'],
    'pt-mozaika': ['Mosaic tiles', 'Mosaic'],
    'ak-skalunas': ['Slate slabs', 'Slate'],
    'ak-travertinas': ['Travertine slabs', 'Travertine'],
    'ak-granitas': ['Granite slabs', 'Granite'],
    'ak-kalkakmenis': ['Limestone slabs', 'Limestone'],
    'mk-mikrocementas': ['Microcement', 'Microcement'],
    'ep-epoksidas': ['Epoxy floor', 'Epoxy'],
    'kl-kilimas': ['Carpet', 'Carpet'],
    'gm-guma': ['Rubber sports flooring', 'Rubber'],
  };
  const en = (N.I18N = N.I18N || {}).en = (N.I18N.en || {});

  const lc = (s) => s.toLowerCase();
  A.floorTypes = [];
  for (const [fam, name, short, tex, price, mult, cols, tile] of T) {
    A.floorTypes.push({ id: 'fa-' + fam, name, short, colors: cols.length });
    cols.forEach(([cn, color], i) => {
      const o = { name: name + ' – ' + lc(cn), short: short + ' ' + lc(cn), tex, color, price, mult, fam: 'fa-' + fam, famName: name, colName: cn };
      if (tile) { o.tile = tile[0]; o.tileWH = tile.slice(); }
      add('fa-' + fam + '-' + (i + 1), o);
      const et = EN_TYPE[fam], ec = EN_COL[cn];
      if (et && ec) { en[o.name] = et[0] + ' – ' + ec.toLowerCase(); en[o.short] = et[1] + ' ' + ec.toLowerCase(); }
    });
  }
})();
