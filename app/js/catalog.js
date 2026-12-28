/* Katalogas: kambarių tipai, medžiagos, langai, durys, baldai, stogai.
   Kiekvienas pasirenkamas elementas turi `price` – kainų katalogo ID (lentelė „Katalogas“)
   ir `mult` – daugiklį variantui. */
(function () {
  const N = (window.N = window.N || {});

  /* ---------- Kambarių tipai ---------- */
  N.ROOM_TYPES = {
    living: { name: 'Svetainė', c: '#ffe6b5', floor: 'fl-oak-natural', wall: 'paint-white' },
    kitchen: { name: 'Virtuvė', c: '#ffd2bf', floor: 'fl-tile-light', wall: 'paint-white' },
    dining: { name: 'Valgomasis', c: '#ffdcc2', floor: 'fl-oak-natural', wall: 'paint-white' },
    bedroom: { name: 'Miegamasis', c: '#d4dbff', floor: 'fl-oak-natural', wall: 'paint-blue-mist' },
    kids: { name: 'Vaikų kambarys', c: '#dcd4ff', floor: 'fl-lam-oak', wall: 'paint-sage' },
    office: { name: 'Kabinetas', c: '#ffd8ea', floor: 'fl-oak-natural', wall: 'paint-warm-white' },
    bath: { name: 'Vonia', c: '#c6efe8', floor: 'fl-tile-grey', wall: 'paint-white', wet: true },
    wc: { name: 'WC', c: '#c6efe8', floor: 'fl-tile-grey', wall: 'paint-white', wet: true },
    hall: { name: 'Prieškambaris', c: '#e9e9e9', floor: 'fl-tile-grey', wall: 'paint-white' },
    corridor: { name: 'Koridorius', c: '#ececec', floor: 'fl-oak-natural', wall: 'paint-white' },
    wardrobe: { name: 'Drabužinė', c: '#e7e1d9', floor: 'fl-lam-oak', wall: 'paint-white' },
    laundry: { name: 'Skalbykla', c: '#d5eef0', floor: 'fl-tile-grey', wall: 'paint-white', wet: true },
    tech: { name: 'Techninė patalpa', c: '#e6dbff', floor: 'fl-epoxy-grey', wall: 'paint-white' },
    storage: { name: 'Sandėliukas', c: '#e7e1d9', floor: 'fl-epoxy-grey', wall: 'paint-white' },
    sauna: { name: 'Pirtis', c: '#f2d9bb', floor: 'fl-tile-dark', wall: 'paint-white', wet: true },
    gym: { name: 'Sporto salė', c: '#e0e8d0', floor: 'fl-vinyl-grey', wall: 'paint-white' },
    cinema: { name: 'Kino kambarys', c: '#d8d0e8', floor: 'fl-vinyl-dark', wall: 'paint-graphite' },
    garage: { name: 'Garažas', c: '#e0e0d3', floor: 'fl-epoxy-grey', wall: 'paint-white', garage: true },
    room: { name: 'Patalpa', c: '#f1f1ef', floor: 'fl-oak-natural', wall: 'paint-white' },
    terrace: { name: 'Terasa', c: '#f2d9bb', floor: 'out-deck', outdoor: true },
    patio: { name: 'Trinkelės', c: '#dedbd5', floor: 'out-paving', outdoor: true },
    driveway: { name: 'Įvažiavimas', c: '#d4d2cc', floor: 'out-paving-dark', outdoor: true },
    gravel: { name: 'Žvyras', c: '#e6e0d2', floor: 'out-gravel', outdoor: true },
    lawn: { name: 'Veja', c: '#cfe8bf', floor: 'out-grass', outdoor: true },
    pool: { name: 'Baseinas', c: '#bfe3f5', floor: 'out-water', outdoor: true },
  };
  N.ROOM_ORDER = ['living', 'kitchen', 'dining', 'bedroom', 'kids', 'office', 'bath', 'wc', 'hall', 'corridor', 'wardrobe', 'laundry', 'tech', 'storage', 'sauna', 'gym', 'cinema', 'garage', 'room'];
  N.OUT_ORDER = ['terrace', 'patio', 'driveway', 'gravel', 'lawn', 'pool'];

  /* ---------- Medžiagos ----------
     tex: wood | herring | tile | concrete | plaster | brick | sidingH | sidingV | rooftile |
          seam | grass | paving | gravel | deck | marble | carpet | water | panel | stone */
  const M = (N.MAT = {});
  const add = (group, id, o) => (M[id] = Object.assign({ id, group }, o));

  // Grindys
  [
    ['fl-oak-natural', 'Ąžuolas natūralus', '#c9a27a', 'GRI-05', 1],
    ['fl-oak-white', 'Ąžuolas balintas', '#e2d3bf', 'GRI-05', 1.05],
    ['fl-oak-smoked', 'Ąžuolas rūkytas', '#8a6547', 'GRI-05', 1.1],
    ['fl-walnut', 'Riešutas', '#6e4a32', 'GRI-05', 1.35],
    ['fl-ash-grey', 'Uosis pilkas', '#b4aa9f', 'GRI-05', 1],
    ['fl-pine', 'Pušis', '#dcbb8a', 'GRI-05', 0.75],
  ].forEach(([id, name, color, price, mult]) => add('floor', id, { name: 'Parketlentė – ' + name, short: name, tex: 'wood', color, price, mult }));
  [
    ['fl-herring-oak', 'Eglutė – ąžuolas', '#c39a70', 1],
    ['fl-herring-light', 'Eglutė – šviesus ąžuolas', '#ddc5a3', 1.05],
    ['fl-herring-dark', 'Eglutė – tamsus ąžuolas', '#7d5a3e', 1.1],
  ].forEach(([id, name, color, mult]) => add('floor', id, { name: 'Parketas ' + name.toLowerCase(), short: name, tex: 'herring', color, price: 'GRI-06', mult }));
  [
    ['fl-lam-oak', 'Ąžuolo imitacija', '#c8a983'],
    ['fl-lam-grey', 'Pilkas medis', '#a9a49d'],
    ['fl-lam-light', 'Šviesus medis', '#e3d2b8'],
    ['fl-lam-dark', 'Tamsus medis', '#6f5442'],
  ].forEach(([id, name, color]) => add('floor', id, { name: 'Laminatas – ' + name.toLowerCase(), short: name, tex: 'wood', color, price: 'GRI-03', mult: 1 }));
  [
    ['fl-vinyl-oak', 'Ąžuolo rašto vinilas', '#bf9d78', 'wood'],
    ['fl-vinyl-grey', 'Pilkas vinilas', '#9c9a96', 'wood'],
    ['fl-vinyl-dark', 'Tamsus vinilas', '#4a4440', 'wood'],
    ['fl-vinyl-stone', 'Akmens rašto vinilas', '#b9b6b0', 'tile'],
  ].forEach(([id, name, color, tex]) => add('floor', id, { name, short: name, tex, color, price: 'GRI-04', mult: 1, tile: 60 }));
  [
    ['fl-tile-light', 'Šviesios plytelės 60×60', '#e8e5df', 60, 1],
    ['fl-tile-grey', 'Pilkos plytelės 60×60', '#b8b6b2', 60, 1],
    ['fl-tile-dark', 'Tamsios plytelės 60×60', '#55534f', 60, 1],
    ['fl-tile-beige', 'Smėlio plytelės 60×120', '#d8cbb6', 120, 1.2],
    ['fl-tile-marble', 'Marmuro imitacija 60×120', '#f0eeea', 120, 1.6, 'marble'],
    ['fl-tile-terrazzo', 'Teraco plytelės', '#e2ddd6', 60, 1.4, 'stone'],
    ['fl-tile-hex', 'Šešiakampės plytelės', '#dcd8d0', 25, 1.5],
    ['fl-tile-wood', 'Medžio imitacijos plytelės', '#b48e6a', 120, 1.2, 'wood'],
  ].forEach(([id, name, color, tile, mult, tex]) => add('floor', id, { name, short: name, tex: tex || 'tile', color, tile, price: 'GRI-07', mult }));
  // teraco plytelės – plytelių piešinys su siūle (anksčiau 'stone' be medžiagos rašto 3D piešė lauko akmenų mūrą)
  Object.assign(N.MAT['fl-tile-terrazzo'], { tex: 'tile', look: 'terrazzo', tileJoint: 2 });
  add('floor', 'fl-micro-light', { name: 'Mikrocementas šviesus', short: 'Mikrocementas šviesus', tex: 'concrete', color: '#d6d2cc', price: 'GRI-08', mult: 1 });
  add('floor', 'fl-micro-grey', { name: 'Mikrocementas pilkas', short: 'Mikrocementas pilkas', tex: 'concrete', color: '#9d9a95', price: 'GRI-08', mult: 1 });
  // Variantai iš kainų katalogo (2 užduotis)
  add('floor', 'fl-lam-aqua', { name: 'Laminatas atsparus drėgmei – ąžuolas', short: 'Laminatas drėgmei atsparus', tex: 'wood', color: '#c2a17c', price: 'GRI-10', mult: 1 });
  add('floor', 'fl-lam-herring', { name: 'Laminatas eglute', short: 'Laminatas eglute', tex: 'herring', color: '#c7a882', price: 'GRI-11', mult: 1 });
  add('floor', 'fl-oak-1strip', { name: 'Ąžuolo parketlentė – 1 juosta, matinė', short: 'Ąžuolas 1 juosta', tex: 'wood', color: '#c9a57c', price: 'GRI-12', mult: 1 });
  add('floor', 'fl-oak-herring-real', { name: 'Ąžuolo parketas eglute (masyvas)', short: 'Ąžuolo eglutė masyvas', tex: 'herring', color: '#b88f63', price: 'GRI-13', mult: 1 });
  add('floor', 'fl-oak-6strip', { name: 'Ąžuolo parketlentė – 6 juostos, ekonominė', short: 'Ąžuolas 6 juostos', tex: 'wood', color: '#cfae86', price: 'GRI-14', mult: 1 });
  add('floor', 'fl-tile-xl-light', { name: 'Didelio formato plytelės 120×120 – šviesios', short: 'Plytelės 120 šviesios', tex: 'tile', color: '#e2ddd5', tile: 120, price: 'GRI-15', mult: 1 });
  add('floor', 'fl-tile-xl-marble', { name: 'Didelio formato plytelės 120×120 – marmuras', short: 'Plytelės 120 marmuras', tex: 'marble', color: '#ebe8e3', tile: 120, price: 'GRI-15', mult: 1.1 });
  add('floor', 'fl-mosaic', { name: 'Mozaikinės plytelės', short: 'Mozaika', tex: 'tile', color: '#9fb7bd', tile: 5, price: 'GRI-16', mult: 1 });
  add('floor', 'fl-epoxy-grey', { name: 'Epoksidinės grindys – pilkos', short: 'Epoksidas pilkas', tex: 'concrete', color: '#8e9296', price: 'GRI-17', mult: 1 });
  add('floor', 'fl-concrete', { name: 'Betonas (be dangos)', short: 'Betonas', tex: 'concrete', color: '#b3b0aa', price: null, mult: 0 });
  add('floor', 'fl-carpet-grey', { name: 'Kiliminė danga pilka', short: 'Kilimas pilkas', tex: 'carpet', color: '#8f8c88', price: 'GRI-18', mult: 1 });
  add('floor', 'fl-carpet-beige', { name: 'Kiliminė danga smėlio', short: 'Kilimas smėlio', tex: 'carpet', color: '#cbbba4', price: 'GRI-18', mult: 1 });

  // Sienos (dažai, tapetai, tinkas)
  [
    ['paint-white', 'Balta', '#f7f7f4'],
    ['paint-warm-white', 'Šilta balta', '#f4efe6'],
    ['paint-light-grey', 'Šviesiai pilka', '#e3e3e0'],
    ['paint-blue-mist', 'Melsva', '#dfe7f0'],
    ['paint-sky', 'Dangaus mėlyna', '#cfdff0'],
    ['paint-sage', 'Šalavijų žalia', '#dfe6d8'],
    ['paint-mint', 'Mėtų', '#d8eee5'],
    ['paint-sand', 'Smėlio', '#efe4d2'],
    ['paint-blush', 'Pudros rožinė', '#f3e0dc'],
    ['paint-lavender', 'Levandų', '#e6e0f0'],
    ['paint-olive', 'Alyvuogių', '#b9b796'],
    ['paint-terracotta', 'Terakota', '#c98b6b'],
    ['paint-navy', 'Tamsiai mėlyna', '#2f3e57'],
    ['paint-forest', 'Miško žalia', '#3d5446'],
    ['paint-graphite', 'Grafito', '#4a4c50'],
  ].forEach(([id, name, color]) => add('wall', id, { name: 'Dažai – ' + name.toLowerCase(), short: name, tex: 'plaster', color, price: 'SAP-02', mult: 1 }));
  [
    ['wp-linen', 'Tapetai – linas', '#e8e0d2'],
    ['wp-stripes', 'Tapetai – juostelės', '#e2e6ea'],
    ['wp-botanic', 'Tapetai – augalai', '#d6e2d2'],
    ['wp-geo', 'Tapetai – geometrija', '#e9e3dc'],
  ].forEach(([id, name, color]) => add('wall', id, { name, short: name.replace('Tapetai – ', 'Tapetai: '), tex: 'panel', color, price: 'SAP-03', mult: 1 }));
  add('wall', 'deco-concrete', { name: 'Dekoratyvinis tinkas – betono efektas', short: 'Betono efektas', tex: 'concrete', color: '#bdbab4', price: 'SAP-05', mult: 1 });
  add('wall', 'deco-lime', { name: 'Dekoratyvinis tinkas – kalkių', short: 'Kalkių tinkas', tex: 'plaster', color: '#e9e2d6', price: 'SAP-05', mult: 1 });
  add('wall', 'liquid-wp-beige', { name: 'Skysti tapetai – smėlio', short: 'Skysti tapetai', tex: 'plaster', color: '#e3d6c2', price: 'SAP-06', mult: 1 });
  add('wall', 'clinker-red', { name: 'Klinkerio plytelės – raudonos (akcentinė siena)', short: 'Klinkeris raudonas', tex: 'brick', color: '#9a4c34', tile: 30, price: 'SAP-07', mult: 1 });
  add('wall', 'clinker-white', { name: 'Klinkerio plytelės – baltos (akcentinė siena)', short: 'Klinkeris baltas', tex: 'brick', color: '#e6e1d8', tile: 30, price: 'SAP-07', mult: 1 });
  add('wall', 'wood-panel-oak', { name: 'Medinės dailylentės – ąžuolas', short: 'Dailylentės ąžuolas', tex: 'sidingV', color: '#b98f62', price: 'SAP-08', mult: 1 });
  add('wall', 'wood-panel-dark', { name: 'Medinės dailylentės – tamsios', short: 'Dailylentės tamsios', tex: 'sidingV', color: '#5e4433', price: 'SAP-08', mult: 1 });
  add('wall', 'micro-wall', { name: 'Mikrocementas ant sienų', short: 'Mikrocementas', tex: 'concrete', color: '#c7c3bc', price: 'SAP-09', mult: 1 });

  // Lubos
  add('ceil', 'ceil-gk-white', { name: 'Gipso kartono lubos, baltos', short: 'GK baltos', tex: 'plaster', color: '#fbfbf9', price: 'LUB-01', mult: 1 });
  add('ceil', 'ceil-gk-warm', { name: 'Gipso kartono lubos, šiltai baltos', short: 'GK šiltai baltos', tex: 'plaster', color: '#f6f1e8', price: 'LUB-01', mult: 1 });
  add('ceil', 'ceil-stretch', { name: 'Įtempiamos lubos, matinės', short: 'Įtempiamos', tex: 'plaster', color: '#ffffff', price: 'LUB-02', mult: 1 });
  add('ceil', 'ceil-wood-light', { name: 'Medinės lubos, šviesios', short: 'Medinės šviesios', tex: 'sidingH', color: '#d9bf98', price: 'LUB-03', mult: 1 });
  add('ceil', 'ceil-wood-dark', { name: 'Medinės lubos, tamsios', short: 'Medinės tamsios', tex: 'sidingH', color: '#7b5a40', price: 'LUB-03', mult: 1 });
  add('ceil', 'ceil-concrete', { name: 'Atviras betonas', short: 'Betonas', tex: 'concrete', color: '#bab7b1', price: null, mult: 0 });

  // Plytelės (vonios sienoms)
  [
    ['tile-white-metro', 'Baltos „metro“ 10×30', '#f4f4f2', 'brick', 1],
    ['tile-white-big', 'Baltos 30×60', '#f1f0ed', 'tile', 1],
    ['tile-grey-big', 'Pilkos 60×120', '#b2b0ac', 'tile', 1.3],
    ['tile-sand', 'Smėlio 30×60', '#d9ccb7', 'tile', 1],
    ['tile-marble', 'Marmuro imitacija 60×120', '#efece7', 'marble', 1.5],
    ['tile-green', 'Žalios 7,5×30', '#6d8a73', 'brick', 1.4],
    ['tile-blue', 'Mėlynos 10×10', '#5b7fa6', 'tile', 1.3],
    ['tile-black', 'Juodos 30×60', '#2c2d2f', 'tile', 1.2],
    ['tile-terrazzo', 'Teraco 60×60', '#e3ddd4', 'stone', 1.4],
    ['tile-mosaic', 'Mozaika', '#c8d6d9', 'tile', 1.8],
  ].forEach(([id, name, color, tex, mult]) => add('tile', id, { name, short: name, tex, color, price: 'SAP-04', mult, tile: tex === 'brick' ? 30 : 40 }));
  // „metro“ ir teraco – plytelės (tex 'tile'), dydis kaip pavadinime; look parenka raštą (parts3d/a-pbr.js)
  Object.assign(N.MAT['tile-white-metro'], { tex: 'tile', look: 'metro', tile: 30, tileWH: [30, 10], lay: 'offset', tileJoint: 2.5 });
  Object.assign(N.MAT['tile-green'], { tex: 'tile', look: 'metro', tile: 30, tileWH: [30, 7.5], lay: 'offset', tileJoint: 2.5 });
  Object.assign(N.MAT['tile-terrazzo'], { tex: 'tile', look: 'terrazzo', tile: 60, tileJoint: 2.5 });

  // Fasadai
  [
    ['fac-plaster-white', 'Tinkas – baltas', '#f3f1ec'],
    ['fac-plaster-cream', 'Tinkas – kreminis', '#eee4d0'],
    ['fac-plaster-grey', 'Tinkas – šviesiai pilkas', '#d4d3cf'],
    ['fac-plaster-anthracite', 'Tinkas – antracitas', '#4a4d52'],
    ['fac-plaster-sand', 'Tinkas – smėlio', '#d9c7a7'],
    ['fac-plaster-sage', 'Tinkas – šalavijų', '#c5cdb8'],
  ].forEach(([id, name, color]) => add('facade', id, { name, short: name.replace('Tinkas – ', ''), tex: 'plaster', color, price: 'FAS-01', mult: 1 }));
  [
    ['fac-wood-natural', 'Medis – natūralus, horizontalus', '#b88a5a', 'sidingH'],
    ['fac-wood-grey', 'Medis – pilkas, horizontalus', '#8e8a83', 'sidingH'],
    ['fac-wood-black', 'Medis – juodas, vertikalus', '#2b2b2b', 'sidingV'],
    ['fac-wood-thermo', 'Termomedis – vertikalus', '#8b6142', 'sidingV'],
    ['fac-wood-red', 'Medis – skandinaviškas raudonas', '#8f2f24', 'sidingV'],
  ].forEach(([id, name, color, tex]) => add('facade', id, { name, short: name.replace('Medis – ', 'Medis: '), tex, color, price: 'FAS-02', mult: 1 }));
  [
    ['fac-brick-red', 'Klinkeris – raudonas', '#9a4a34'],
    ['fac-brick-brown', 'Klinkeris – rudas', '#6b4535'],
    ['fac-brick-grey', 'Klinkeris – pilkas', '#7b7b78'],
    ['fac-brick-white', 'Klinkeris – baltas', '#e5e1d8'],
  ].forEach(([id, name, color]) => add('facade', id, { name, short: name, tex: 'brick', color, price: 'FAS-03', mult: 1 }));
  [
    ['fac-fc-white', 'Fibrocementas – baltas', '#efefec'],
    ['fac-fc-grey', 'Fibrocementas – pilkas', '#9a9b9b'],
    ['fac-fc-dark', 'Fibrocementas – tamsus', '#3c3f43'],
  ].forEach(([id, name, color]) => add('facade', id, { name, short: name, tex: 'panel', color, price: 'FAS-04', mult: 1 }));
  add('facade', 'fac-stone', { name: 'Akmens apdaila', short: 'Akmuo', tex: 'stone', color: '#a39b8e', price: 'FAS-03', mult: 1.3 });
  add('facade', 'fac-slate', { name: 'Skalūno fasadas', short: 'Skalūnas', tex: 'stone', color: '#4b4f54', price: 'FAS-07', mult: 1 });
  add('facade', 'fac-thermowood', { name: 'Termomedienos dailylentės', short: 'Termomediena', tex: 'sidingH', color: '#7a5639', price: 'FAS-08', mult: 1 });
  add('facade', 'fac-larch-grey', { name: 'Maumedis, pilkintas geležies sulfatu', short: 'Maumedis pilkintas', tex: 'sidingV', color: '#8c867c', price: 'FAS-09', mult: 1 });
  add('facade', 'fac-deco-plaster', { name: 'Dekoratyvinis fasado tinkas (be šiltinimo)', short: 'Dekoratyvinis tinkas', tex: 'plaster', color: '#e8e2d6', price: 'FAS-10', mult: 1 });
  add('facade', 'fac-paint-white', { name: 'Fasado dažymas – baltas', short: 'Dažytas baltas', tex: 'plaster', color: '#f3f1ec', price: 'FAS-11', mult: 1 });
  add('facade', 'fac-wool-white', { name: 'Tinkas ant akmens vatos – baltas', short: 'Tinkas ant vatos', tex: 'plaster', color: '#f1eee8', price: 'FAS-12', mult: 1 });
  add('facade', 'fac-wool-graphite', { name: 'Tinkas ant akmens vatos – grafito', short: 'Tinkas ant vatos grafito', tex: 'plaster', color: '#4a4d52', price: 'FAS-12', mult: 1 });

  // Stogo dangos
  const RC = (id, name, color, tex, price, mult = 1, flat = false) => add('roof', id, { name, short: name, color, tex, price, mult, flat });
  RC('roof-concrete-graphite', 'Betoninės čerpės – grafito', '#3b3f45', 'rooftile', 'STD-01');
  RC('roof-concrete-red', 'Betoninės čerpės – raudonos', '#8e3b2a', 'rooftile', 'STD-01');
  RC('roof-concrete-brown', 'Betoninės čerpės – rudos', '#5a3b2d', 'rooftile', 'STD-01');
  RC('roof-ceramic-red', 'Keraminės čerpės – raudonos', '#a2452d', 'rooftile', 'STD-02');
  RC('roof-ceramic-black', 'Keraminės čerpės – juodos', '#26282b', 'rooftile', 'STD-02');
  RC('roof-ceramic-engobe', 'Keraminės čerpės – angobuotos', '#4c3f3a', 'rooftile', 'STD-02', 1.15);
  RC('roof-seam-graphite', 'Falcinė skarda – grafito', '#33363a', 'seam', 'STD-03');
  RC('roof-seam-black', 'Falcinė skarda – juoda', '#1e1f21', 'seam', 'STD-03');
  RC('roof-seam-grey', 'Falcinė skarda – pilka', '#8d9094', 'seam', 'STD-03');
  RC('roof-seam-green', 'Falcinė skarda – žalia', '#3d5244', 'seam', 'STD-03');
  RC('roof-seam-zinc', 'Titano cinkas', '#9ea3a6', 'seam', 'STD-03', 1.8);
  RC('roof-profile-graphite', 'Profiliuota skarda – grafito', '#3a3d41', 'seam', 'STD-04');
  RC('roof-profile-red', 'Profiliuota skarda – raudona', '#7d2f25', 'seam', 'STD-04');
  RC('roof-shingle-black', 'Bituminės čerpelės – juodos', '#2a2b2d', 'rooftile', 'STD-11');
  RC('roof-shingle-brown', 'Bituminės čerpelės – rudos', '#5b4135', 'rooftile', 'STD-11');
  RC('roof-steeltile-graphite', 'Plieninės čerpės – grafito', '#36393d', 'rooftile', 'STD-12');
  RC('roof-steeltile-red', 'Plieninės čerpės – raudonos', '#7f3326', 'rooftile', 'STD-12');
  RC('roof-slate-grey', 'Šiferis be asbesto – pilkas', '#7b7f83', 'rooftile', 'STD-13');
  RC('roof-bitumen', 'Bituminė danga', '#2c2c2d', 'concrete', 'STD-05', 1, true);
  RC('roof-pvc-grey', 'PVC membrana – pilka', '#8b8d90', 'concrete', 'STD-06', 1, true);
  RC('roof-pvc-white', 'PVC membrana – balta', '#d9dadb', 'concrete', 'STD-06', 1, true);
  RC('roof-green', 'Žalias (augalinis) stogas', '#6f8f4e', 'grass', 'STD-07', 1, true);
  RC('roof-gravel', 'Plokščias stogas su žvyru', '#b5ada0', 'gravel', 'STD-06', 1.1, true);

  // Lauko dangos
  add('out', 'out-deck', { name: 'Medinė terasa', short: 'Medinė terasa', tex: 'deck', color: '#a77a50', price: 'APL-06', mult: 1 });
  add('out', 'out-deck-grey', { name: 'Kompozitinė terasa – pilka', short: 'Kompozitas pilkas', tex: 'deck', color: '#7f7c78', price: 'APL-06', mult: 1.1 });
  add('out', 'out-paving', { name: 'Trinkelės – šviesios', short: 'Trinkelės šviesios', tex: 'paving', color: '#c9c5bd', price: 'APL-03', mult: 1 });
  add('out', 'out-paving-dark', { name: 'Trinkelės – tamsios', short: 'Trinkelės tamsios', tex: 'paving', color: '#6f6d69', price: 'APL-03', mult: 1 });
  // FABLE-B (Aruodo testas, 10): trinkelių raštai – esamas raštas yra „pusė plytos“ (eilės perstumtos per pusę trinkelės); „eglutė“ – pat: 'herring' (kaina ta pati – klojimo priedas netikslintas)
  add('out', 'out-paving-herring', { name: 'Trinkelės – šviesios, raštas „eglutė“', short: 'Trinkelės eglute šviesios', tex: 'paving', pat: 'herring', color: '#c9c5bd', price: 'APL-03', mult: 1 });
  add('out', 'out-paving-herring-dark', { name: 'Trinkelės – tamsios, raštas „eglutė“', short: 'Trinkelės eglute tamsios', tex: 'paving', pat: 'herring', color: '#6f6d69', price: 'APL-03', mult: 1 });
  add('out', 'out-paving-herring-red', { name: 'Trinkelės – rausvos, raštas „eglutė“', short: 'Trinkelės eglute rausvos', tex: 'paving', pat: 'herring', color: '#a8695a', price: 'APL-03', mult: 1 });
  add('out', 'out-slabs', { name: 'Didelės betono plokštės', short: 'Plokštės', tex: 'tile', color: '#b9b6af', price: 'APL-03', mult: 1.3, tile: 80 });
  add('out', 'out-gravel', { name: 'Žvyras', short: 'Žvyras', tex: 'gravel', color: '#cfc6b4', price: 'APL-04', mult: 1 });
  add('out', 'out-grass', { name: 'Veja', short: 'Veja', tex: 'grass', color: '#6fa04f', price: 'APL-05', mult: 1 });
  add('out', 'out-water', { name: 'Baseino vanduo', short: 'Vanduo', tex: 'water', color: '#4fb3d9', price: 'APL-11', mult: 0.02 });

  N.matsOf = (group) => Object.values(M).filter((m) => m.group === group);

  /* ---------- Langai ---------- */
  N.WIN_FRAMES = {
    pvc: { name: 'PVC', price: 'LAN-01' },
    pvcl: { name: 'PVC laminuotas', price: 'LAN-02' },
    woodal: { name: 'Medis–aliuminis', price: 'LAN-03' },
    alu: { name: 'Aliuminis', price: 'LAN-04' },
    pvc2: { name: 'PVC, 2 stiklai (pigiausias)', price: 'LAN-10' },
    pvcA: { name: 'PVC A++ (82 mm, šilčiausias)', price: 'LAN-11' },
    pvcAnt: { name: 'PVC antracitas iš lauko', price: 'LAN-12' },
    wood: { name: 'Medinis', price: 'LAN-13' },
  };
  N.WIN_STYLES = {
    fixed: { name: 'Fiksuotas', cols: 1, rows: 1, opens: 0 },
    single: { name: 'Vienvėris', cols: 1, rows: 1, opens: 1 },
    double: { name: 'Dvivėris', cols: 2, rows: 1, opens: 2 },
    triple: { name: 'Trivėris', cols: 3, rows: 1, opens: 2 },
    transom: { name: 'Su viršutine dalimi', cols: 2, rows: 2, opens: 2 },
    tall: { name: 'Iki grindų', cols: 1, rows: 1, opens: 1, floor: true },
    hst: { name: 'Stumdomas terasos (HST)', cols: 2, rows: 1, opens: 1, floor: true, price: 'LAN-05' },
    corner: { name: 'Panoraminis', cols: 3, rows: 1, opens: 0, floor: true },
    narrow: { name: 'Siauras vertikalus', cols: 1, rows: 1, opens: 0 },
    band: { name: 'Juostinis', cols: 4, rows: 1, opens: 0 },
    // FABLE-B (kritikas 31, BAIGTA H; → VARIANTAI): arkinis langas (pusapvalis viršus – N.Arch, p-architektura-formos.js) ir vitrina iki 6 m
    arch: { name: 'Arkinis', cols: 1, rows: 1, opens: 0, arch: true },
    vitrina: { name: 'Vitrina (iki 6 m)', cols: 4, rows: 1, opens: 0, floor: true, maxW: 600 },
  };
  N.FRAME_COLORS = [
    ['#ffffff', 'Balta'], ['#2f3338', 'Antracitas'], ['#111214', 'Juoda'], ['#6b4a33', 'Riešutas'],
    ['#a67b52', 'Auksinis ąžuolas'], ['#8d9094', 'Sidabrinė'], ['#3d5244', 'Tamsiai žalia'],
  ];
  N.WIN_PRESETS = [
    { name: 'Mažas', style: 'single', w: 60, h: 60, sill: 150 },
    { name: 'Standartinis', style: 'single', w: 90, h: 140, sill: 90 },
    { name: 'Dvivėris', style: 'double', w: 150, h: 150, sill: 85 },
    { name: 'Platus', style: 'triple', w: 240, h: 150, sill: 85 },
    { name: 'Iki grindų', style: 'tall', w: 120, h: 230, sill: 0 },
    { name: 'Terasos HST', style: 'hst', w: 300, h: 230, sill: 0 },
    { name: 'Panoraminis', style: 'corner', w: 400, h: 250, sill: 0 },
    { name: 'Juostinis', style: 'band', w: 300, h: 60, sill: 160 },
    { name: 'Siauras', style: 'narrow', w: 40, h: 200, sill: 30 },
    { name: 'Vonios', style: 'single', w: 60, h: 90, sill: 140 },
    { name: 'Arkinis', style: 'arch', w: 100, h: 160, sill: 80 },
    { name: 'Vitrina', style: 'vitrina', w: 500, h: 250, sill: 0 },
  ];
  N.WIN_MAX = { w: 600, h: 600 };
  /** Didžiausias lango plotis (cm) pagal tipą: vitrina – iki 6 m (N.WIN_STYLES[style].maxW), kiti – N.WIN_MAX.w. */
  N.winMaxW = (o) => Math.max(N.WIN_MAX.w, (o && (N.WIN_STYLES[o.style] || {}).maxW) || 0);

  /* ---------- Durys ---------- */
  N.DOOR_TYPES = {
    'ext-steel': { name: 'Lauko durys – metalinės', ext: true, price: 'DUR-01', w: 100, h: 210, style: 'panel' },
    'ext-classic': { name: 'Lauko durys – klasikinės', ext: true, price: 'DUR-02', w: 100, h: 210, style: 'classic' },
    'ext-glass': { name: 'Lauko durys – su stiklu', ext: true, price: 'DUR-02', mult: 1.15, w: 100, h: 210, style: 'glass' },
    'ext-alu-side': { name: 'Lauko durys – aliuminio su šoniniu stiklu', ext: true, price: 'DUR-03', w: 150, h: 230, style: 'side' },
    'ext-pivot': { name: 'Lauko durys – pivot, plačios', ext: true, price: 'DUR-03', mult: 1.5, w: 140, h: 250, style: 'pivot' },
    'ext-double': { name: 'Lauko durys – dvivėrės', ext: true, price: 'DUR-02', mult: 1.8, w: 160, h: 220, style: 'double' },
    'ext-anthracite': { name: 'Lauko durys – antracito, modernios', ext: true, price: 'DUR-09', w: 100, h: 210, style: 'groove' },
    'ext-brown': { name: 'Lauko durys – rudos, klasikinės', ext: true, price: 'DUR-10', w: 90, h: 210, style: 'classic' },
    'ext-pvc-double': { name: 'Lauko durys – dvivėrės PVC baltos', ext: true, price: 'DUR-11', w: 160, h: 210, style: 'double' },
    'ext-pvc-double-ant': { name: 'Lauko durys – dvivėrės PVC antracito', ext: true, price: 'DUR-12', w: 160, h: 210, style: 'double' },
    'int-flat': { name: 'Vidaus durys – lygios', price: 'DUR-04', w: 80, h: 210, style: 'flat' },
    'int-budget': { name: 'Vidaus durys – laminuotos, biudžetinės', price: 'DUR-13', w: 80, h: 210, style: 'flat' },
    'int-oak': { name: 'Vidaus durys – ąžuolo imitacija', price: 'DUR-14', w: 80, h: 210, style: 'groove' },
    'int-enamel': { name: 'Vidaus durys – MDF dažytos emale', price: 'DUR-15', w: 80, h: 210, style: 'panel' },
    'int-veneer': { name: 'Vidaus durys – ekofaneruotė', price: 'DUR-16', w: 80, h: 210, style: 'flat' },
    'int-panel': { name: 'Vidaus durys – filenginės', price: 'DUR-05', w: 80, h: 210, style: 'panel' },
    'int-glass': { name: 'Vidaus durys – su stiklu', price: 'DUR-05', mult: 1.2, w: 80, h: 210, style: 'glass' },
    'int-groove': { name: 'Vidaus durys – su frezavimu', price: 'DUR-05', w: 80, h: 210, style: 'groove' },
    'int-hidden': { name: 'Vidaus durys – paslėptos staktos', price: 'DUR-06', w: 80, h: 220, style: 'hidden' },
    'int-sliding': { name: 'Stumdomos durys', price: 'DUR-07', w: 90, h: 210, style: 'sliding' },
    'int-double': { name: 'Dvivėrės stiklinės durys', price: 'DUR-05', mult: 2.2, w: 140, h: 210, style: 'double' },
    'int-sauna': { name: 'Pirties durys (stiklas)', price: 'DUR-05', mult: 1.3, w: 70, h: 190, style: 'glass' },
    'int-fire': { name: 'Priešgaisrinės durys EI 30 (į garažą)', price: 'DUR-17', w: 90, h: 210, style: 'flat', fire: 'EI 30' },
    garage: { name: 'Garažo vartai', ext: true, price: 'DUR-08', w: 250, h: 210, style: 'garage' },
    'garage-double': { name: 'Dvigubi garažo vartai', ext: true, price: 'DUR-08', mult: 1.5, w: 500, h: 220, style: 'garage' },
    opening: { name: 'Anga be durų', price: null, w: 90, h: 210, style: 'opening' },
  };
  N.DOOR_COLORS = [
    ['#f5f5f2', 'Balta'], ['#2f3338', 'Antracitas'], ['#111214', 'Juoda'], ['#b48a62', 'Ąžuolas'],
    ['#6b4a33', 'Riešutas'], ['#9aa0a6', 'Pilka'], ['#1f3a5f', 'Tamsiai mėlyna'], ['#7a2a22', 'Vyšninė'],
  ];
  N.HANDLES = {
    lever: { name: 'Rankena – klasikinė', add: 0 },
    minimal: { name: 'Rankena – minimalistinė juoda', add: 40 },
    brass: { name: 'Rankena – žalvario', add: 70 },
    long: { name: 'Ilga lauko rankena', add: 180 },
  };

  /* ---------- Baldai ir daiktai ----------
     model – 3D modelio raktas (view3d.js), sym – 2D simbolis (plan2d.js).
     sockets – kiek rozečių reikia šalia (rozetės skaičiuojamos kartu su baldais). */
  const F = (N.ITEMS = {});
  const it = (id, o) => (F[id] = Object.assign({ id, mult: 1, colors: null, sockets: 0 }, o));
  const FAB = [['#8c8f94', 'Pilkas'], ['#d8d0c4', 'Smėlio'], ['#3e4a5c', 'Tamsiai mėlynas'], ['#6f7d5c', 'Alyvuogių'], ['#b0623f', 'Rūdžių'], ['#2d2e30', 'Antracitas'], ['#e9e6df', 'Pieno']];
  const WOOD = [['#c9a27a', 'Ąžuolas'], ['#e4d6c2', 'Balintas'], ['#6e4a32', 'Riešutas'], ['#f2f2ef', 'Balta'], ['#2b2b2c', 'Juoda']];
  const STONE = [['#f2f1ee', 'Balta'], ['#2c2d2f', 'Juoda'], ['#c9c2b6', 'Akmuo'], ['#c9a27a', 'Ąžuolas']];

  // Svetainė
  it('sofa3', { name: 'Sofa trivietė', grp: 'Svetainė', w: 220, d: 95, h: 85, model: 'sofa', sym: 'sofa', price: 'BAL-01', colors: FAB, sockets: 1 });
  it('sofa2', { name: 'Sofa dvivietė', grp: 'Svetainė', w: 170, d: 90, h: 85, model: 'sofa', sym: 'sofa', price: 'BAL-01', mult: 0.75, colors: FAB });
  it('sofaL', { name: 'Kampinė sofa', grp: 'Svetainė', w: 290, d: 190, h: 85, model: 'sofaL', sym: 'sofaL', price: 'BAL-07', colors: FAB, sockets: 1 });
  it('sofaU', { name: 'U formos sofa', grp: 'Svetainė', w: 340, d: 220, h: 85, model: 'sofaU', sym: 'sofaU', price: 'BAL-07', mult: 1.4, colors: FAB, sockets: 1 });
  it('armchair', { name: 'Fotelis', grp: 'Svetainė', w: 85, d: 85, h: 90, model: 'armchair', sym: 'armchair', price: 'BAL-08', colors: FAB });
  it('coffee', { name: 'Kavos staliukas', grp: 'Svetainė', w: 110, d: 60, h: 42, model: 'table', sym: 'rect', price: 'BAL-21', colors: WOOD });
  it('coffee-round', { name: 'Apvalus kavos staliukas', grp: 'Svetainė', w: 80, d: 80, h: 40, model: 'roundTable', sym: 'circle', price: 'BAL-21', colors: WOOD });
  it('tv', { name: 'TV baldas su televizoriumi', grp: 'Svetainė', w: 200, d: 45, h: 50, model: 'tvUnit', sym: 'tv', price: 'BAL-09', colors: WOOD, sockets: 4, wall: true });
  it('shelf', { name: 'Knygų lentyna', grp: 'Svetainė', w: 120, d: 35, h: 200, model: 'shelf', sym: 'rect', price: 'BAL-22', colors: WOOD, wall: true });
  it('fireplace', { name: 'Židinys', grp: 'Svetainė', w: 140, d: 60, h: 120, model: 'fireplace', sym: 'fireplace', price: 'INZ-07', colors: STONE, wall: true });
  it('piano', { name: 'Pianinas', grp: 'Svetainė', w: 150, d: 60, h: 125, model: 'piano', sym: 'rect', price: 'BAL-30', colors: [['#111214', 'Juodas'], ['#f2f2ef', 'Baltas'], ['#6e4a32', 'Riešutas']], wall: true });
  it('rug', { name: 'Kilimas', grp: 'Svetainė', w: 240, d: 170, h: 1, model: 'rug', sym: 'rug', price: 'BAL-27', colors: FAB });
  it('plant', { name: 'Augalas vazone', grp: 'Svetainė', w: 50, d: 50, h: 140, model: 'plant', sym: 'plant', price: 'BAL-28' });
  it('lamp-floor', { name: 'Toršeras', grp: 'Svetainė', w: 40, d: 40, h: 165, model: 'floorLamp', sym: 'circle', price: 'BAL-29', sockets: 1, colors: [['#111214', 'Juodas'], ['#d9b26a', 'Žalvaris'], ['#f2f2ef', 'Baltas']] });

  // Valgomasis
  it('dining4', { name: 'Valgomojo stalas 4 vietoms', grp: 'Valgomasis', w: 140, d: 85, h: 75, model: 'dining', seats: 4, sym: 'dining', price: 'BAL-04', mult: 0.75, colors: WOOD });
  it('dining6', { name: 'Valgomojo stalas 6 vietoms', grp: 'Valgomasis', w: 190, d: 95, h: 75, model: 'dining', seats: 6, sym: 'dining', price: 'BAL-04', colors: WOOD });
  it('dining8', { name: 'Valgomojo stalas 8 vietoms', grp: 'Valgomasis', w: 250, d: 100, h: 75, model: 'dining', seats: 8, sym: 'dining', price: 'BAL-04', mult: 1.4, colors: WOOD });
  it('dining-round', { name: 'Apvalus stalas 4 vietoms', grp: 'Valgomasis', w: 120, d: 120, h: 75, model: 'diningRound', seats: 4, sym: 'diningRound', price: 'BAL-04', mult: 0.8, colors: WOOD });
  it('chair', { name: 'Kėdė', grp: 'Valgomasis', w: 45, d: 50, h: 85, model: 'chair', sym: 'chair', price: 'BAL-25', colors: WOOD });

  // Virtuvė
  it('kit-base', { name: 'Virtuvės spintelės (apatinės + viršutinės)', grp: 'Virtuvė', w: 240, d: 62, h: 230, model: 'kitchen', sym: 'kitchen', price: 'VIR-01', perM: true, colors: [['#f2f2ef', 'Baltos'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Ąžuolas'], ['#5f6f5a', 'Žalsvos'], ['#1f3a5f', 'Mėlynos'], ['#d8cbb6', 'Smėlio']], sockets: 4, wall: true });
  it('kit-base-low', { name: 'Virtuvės spintelės (tik apatinės)', grp: 'Virtuvė', w: 240, d: 62, h: 92, model: 'kitchenLow', sym: 'kitchen', price: 'VIR-01', mult: 0.6, perM: true, colors: [['#f2f2ef', 'Baltos'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Ąžuolas'], ['#5f6f5a', 'Žalsvos']], sockets: 3, wall: true });
  it('kit-tall', { name: 'Aukšta spinta su technika', grp: 'Virtuvė', w: 120, d: 62, h: 230, model: 'kitchenTall', sym: 'kitchen', price: 'VIR-03', mult: 0.45, colors: [['#f2f2ef', 'Balta'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Ąžuolas']], sockets: 3, wall: true });
  it('kit-island', { name: 'Virtuvės sala', grp: 'Virtuvė', w: 200, d: 100, h: 92, model: 'island', sym: 'island', price: 'VIR-04', colors: [['#f2f2ef', 'Balta'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Ąžuolas'], ['#5f6f5a', 'Žalsva']], sockets: 2 });
  it('fridge', { name: 'Šaldytuvas', grp: 'Virtuvė', w: 70, d: 70, h: 200, model: 'fridge', sym: 'fridge', price: 'VIR-03', mult: 0.25, sockets: 1, colors: [['#d9dadb', 'Nerūdijantis plienas'], ['#f2f2ef', 'Baltas'], ['#1d1e20', 'Juodas']], wall: true });
  it('stool', { name: 'Baro kėdė', grp: 'Virtuvė', w: 40, d: 40, h: 75, model: 'stool', sym: 'circle', price: 'BAL-25', colors: WOOD });

  // Miegamasis
  it('bed160', { name: 'Dvigulė lova 160×200', grp: 'Miegamasis', w: 175, d: 215, h: 100, model: 'bed', sym: 'bed', price: 'BAL-02', colors: FAB, sockets: 2, wall: true });
  it('bed180', { name: 'Dvigulė lova 180×200', grp: 'Miegamasis', w: 195, d: 215, h: 100, model: 'bed', sym: 'bed', price: 'BAL-02', mult: 1.2, colors: FAB, sockets: 2, wall: true });
  it('bed90', { name: 'Viengulė lova 90×200', grp: 'Miegamasis', w: 100, d: 210, h: 80, model: 'bed', sym: 'bed', price: 'BAL-23', colors: FAB, sockets: 1, wall: true });
  it('bunk', { name: 'Dviaukštė lova', grp: 'Miegamasis', w: 100, d: 210, h: 170, model: 'bunk', sym: 'bed', price: 'BAL-24', colors: WOOD, sockets: 1, wall: true });
  it('crib', { name: 'Kūdikio lovytė', grp: 'Miegamasis', w: 70, d: 130, h: 90, model: 'crib', sym: 'bed', price: 'BAL-23', mult: 0.6, colors: WOOD });
  it('nightstand', { name: 'Naktinė spintelė', grp: 'Miegamasis', w: 50, d: 40, h: 50, model: 'nightstand', sym: 'rect', price: 'BAL-11', colors: WOOD, wall: true });
  it('wardrobe', { name: 'Spinta', grp: 'Miegamasis', w: 200, d: 60, h: 230, model: 'wardrobe', sym: 'wardrobe', price: 'BAL-03', perM: true, colors: WOOD, wall: true });
  it('wardrobe-slide', { name: 'Spinta su stumdomomis durimis', grp: 'Miegamasis', w: 250, d: 65, h: 250, model: 'wardrobe', sym: 'wardrobe', price: 'BAL-03', mult: 1.25, perM: true, colors: WOOD, wall: true });
  it('hall-wardrobe', { name: 'Prieškambario spinta', grp: 'Prieškambaris', w: 150, d: 60, h: 220, model: 'wardrobe', sym: 'wardrobe', price: 'BAL-12', colors: WOOD, wall: true });
  it('shoe-bench', { name: 'Batų suoliukas', grp: 'Prieškambaris', w: 100, d: 35, h: 48, model: 'dresser', sym: 'rect', price: 'BAL-11', mult: 1.5, colors: WOOD, wall: true });
  it('hall-mirror', { name: 'Veidrodis', grp: 'Prieškambaris', w: 70, d: 4, h: 170, z: 20, model: 'mirror', sym: 'thin', price: 'VON-09', mult: 0.6, wall: true });
  it('dresser', { name: 'Komoda', grp: 'Miegamasis', w: 120, d: 45, h: 85, model: 'dresser', sym: 'rect', price: 'BAL-10', colors: WOOD, wall: true });
  it('desk', { name: 'Darbo stalas su kėde', grp: 'Kabinetas', w: 140, d: 70, h: 75, model: 'desk', sym: 'desk', price: 'BAL-05', colors: WOOD, sockets: 3, wall: true });
  it('desk-corner', { name: 'Kampinis darbo stalas', grp: 'Kabinetas', w: 170, d: 150, h: 75, model: 'deskCorner', sym: 'deskL', price: 'BAL-05', mult: 1.5, colors: WOOD, sockets: 3 });
  it('office-chair', { name: 'Biuro kėdė', grp: 'Kabinetas', w: 60, d: 60, h: 110, model: 'officeChair', sym: 'circle', price: 'BAL-26' });
  it('kids-set', { name: 'Vaikų kambario komplektas', grp: 'Vaikų kambarys', w: 200, d: 60, h: 180, model: 'shelf', sym: 'rect', price: 'BAL-06', colors: [['#f2f2ef', 'Balta'], ['#9cc3e6', 'Mėlyna'], ['#f3c6c6', 'Rožinė'], ['#c9e3b0', 'Žalia']], sockets: 2, wall: true });

  // Vonia
  it('toilet', { name: 'Pakabinamas unitazas', grp: 'Vonia', w: 40, d: 55, h: 40, model: 'toilet', sym: 'toilet', price: 'VON-01', wall: true, colors: [['#ffffff', 'Baltas'], ['#1d1e20', 'Juodas']] });
  it('sink', { name: 'Praustuvas su spintele', grp: 'Vonia', w: 80, d: 48, h: 85, model: 'vanity', sym: 'sink', price: 'VON-02', sockets: 1, wall: true, colors: WOOD });
  it('sink2', { name: 'Dvigubas praustuvas', grp: 'Vonia', w: 140, d: 48, h: 85, model: 'vanity', sym: 'sink2', price: 'VON-02', mult: 1.7, sockets: 2, wall: true, colors: WOOD });
  it('shower', { name: 'Dušo zona su stikline sienele', grp: 'Vonia', w: 120, d: 90, h: 200, model: 'shower', sym: 'shower', price: 'VON-03', wall: true });
  it('shower-sq', { name: 'Dušo kabina 90×90', grp: 'Vonia', w: 90, d: 90, h: 200, model: 'shower', sym: 'shower', price: 'VON-03', mult: 0.85, wall: true });
  it('bathtub', { name: 'Vonia 170×75', grp: 'Vonia', w: 170, d: 75, h: 58, model: 'bathtub', sym: 'bathtub', price: 'VON-04', wall: true });
  it('bath-free', { name: 'Laisvai stovinti vonia', grp: 'Vonia', w: 170, d: 80, h: 60, model: 'bathFree', sym: 'bathtubOval', price: 'VON-04', mult: 2.2 });
  it('towel', { name: 'Rankšluosčių džiovintuvas', grp: 'Vonia', w: 50, d: 8, h: 110, model: 'towel', sym: 'thin', price: 'VON-05', sockets: 1, wall: true });
  it('washer', { name: 'Skalbimo mašina', grp: 'Vonia', w: 60, d: 60, h: 85, model: 'washer', sym: 'washer', price: 'VON-07', sockets: 1, wall: true });
  it('dryer', { name: 'Džiovyklė', grp: 'Vonia', w: 60, d: 60, h: 85, model: 'washer', sym: 'washer', price: 'VON-08', sockets: 1, wall: true });
  it('mirror', { name: 'Veidrodis su apšvietimu', grp: 'Vonia', w: 80, d: 4, h: 80, z: 110, model: 'mirror', sym: 'thin', price: 'VON-09', sockets: 1, wall: true });
  it('sauna-bench', { name: 'Pirties gultai', grp: 'Vonia', w: 200, d: 120, h: 110, model: 'saunaBench', sym: 'rect', price: 'INZ-08', mult: 0.4 });
  it('sauna-stove', { name: 'Pirties krosnelė', grp: 'Vonia', w: 50, d: 50, h: 80, model: 'saunaStove', sym: 'rect', price: 'INZ-08', mult: 0.3, sockets: 1 });

  // Techninė, garažas
  it('heatpump-in', { name: 'Šilumos siurblio vidinis blokas', grp: 'Techninė', w: 60, d: 60, h: 180, model: 'boiler', sym: 'rect', price: 'INZ-02', sockets: 1, wall: true });
  it('recup', { name: 'Rekuperatorius', grp: 'Techninė', w: 70, d: 60, h: 90, model: 'boiler', sym: 'rect', price: 'INZ-03', sockets: 1, wall: true });
  it('car', { name: 'Automobilis', grp: 'Garažas', w: 185, d: 470, h: 150, model: 'car', sym: 'car', price: null, colors: [['#b8bcc2', 'Sidabrinis'], ['#1d1e20', 'Juodas'], ['#f2f2ef', 'Baltas'], ['#7a1f1f', 'Raudonas'], ['#1f3a5f', 'Mėlynas']] });
  it('workbench', { name: 'Darbastalis', grp: 'Garažas', w: 160, d: 60, h: 90, model: 'desk', sym: 'rect', price: 'BAL-05', mult: 0.8, sockets: 2, wall: true });

  // Laiptai
  it('stairs-straight', { name: 'Tiesūs laiptai', grp: 'Laiptai', w: 100, d: 360, h: 0, model: 'stairs', sym: 'stairs', price: 'LAI-01', stairs: 'straight', colors: [['#c9a27a', 'Ąžuolas'], ['#f2f2ef', 'Balti'], ['#3b3f45', 'Grafito'], ['#8f8c88', 'Betonas']] });
  it('stairs-l', { name: 'L formos laiptai', grp: 'Laiptai', w: 220, d: 260, h: 0, model: 'stairsL', sym: 'stairsL', price: 'LAI-01', mult: 1.2, stairs: 'L', colors: [['#c9a27a', 'Ąžuolas'], ['#f2f2ef', 'Balti'], ['#3b3f45', 'Grafito']] });
  it('stairs-u', { name: 'U formos laiptai', grp: 'Laiptai', w: 220, d: 280, h: 0, model: 'stairsU', sym: 'stairsU', price: 'LAI-01', mult: 1.35, stairs: 'U', colors: [['#c9a27a', 'Ąžuolas'], ['#8f8c88', 'Betonas'], ['#f2f2ef', 'Balti']] });
  // kompaktiški: posūkis iš pasukamų (kintamo pločio) pakopų, be aikštelės
  it('stairs-l-winder', { name: 'L formos laiptai su pasukamomis pakopomis', grp: 'Laiptai', w: 200, d: 300, h: 0, model: 'stairsLw', sym: 'stairsLw', price: 'LAI-01', mult: 1.3, stairs: 'Lw', colors: [['#c9a27a', 'Ąžuolas'], ['#f2f2ef', 'Balti'], ['#3b3f45', 'Grafito']] });
  it('stairs-u-winder', { name: 'U formos laiptai su pasukamomis pakopomis', grp: 'Laiptai', w: 200, d: 230, h: 0, model: 'stairsUw', sym: 'stairsUw', price: 'LAI-01', mult: 1.45, stairs: 'Uw', colors: [['#c9a27a', 'Ąžuolas'], ['#8f8c88', 'Betonas'], ['#f2f2ef', 'Balti']] });
  it('stairs-spiral', { name: 'Sraigtiniai laiptai', grp: 'Laiptai', w: 170, d: 170, h: 0, model: 'stairsSpiral', sym: 'stairsSpiral', price: 'LAI-03', stairs: 'spiral', colors: [['#3b3f45', 'Grafito'], ['#f2f2ef', 'Balti'], ['#c9a27a', 'Ąžuolas']] });

  // Elektra (rankiniu būdu dedamos papildomos)
  it('socket', { name: 'Rozetė', grp: 'Elektra', w: 10, d: 4, h: 10, z: 30, model: 'socket', sym: 'socket', price: 'ELE-02', wall: true });
  it('switch', { name: 'Jungiklis', grp: 'Elektra', w: 10, d: 4, h: 10, z: 110, model: 'socket', sym: 'switch', price: 'ELE-03', wall: true });
  it('ceiling-light', { name: 'Lubinis šviestuvas', grp: 'Elektra', w: 45, d: 45, h: 20, model: 'ceilingLight', sym: 'light', price: 'ELE-04', ceiling: true, colors: [['#f2f2ef', 'Baltas'], ['#111214', 'Juodas'], ['#d9b26a', 'Žalvaris']] });
  it('pendant', { name: 'Pakabinamas šviestuvas', grp: 'Elektra', w: 40, d: 40, h: 60, model: 'pendant', sym: 'light', price: 'ELE-04', mult: 1.6, ceiling: true, colors: [['#111214', 'Juodas'], ['#f2f2ef', 'Baltas'], ['#d9b26a', 'Žalvaris']] });

  // Aplinka
  it('tree', { name: 'Lapuotis medis', grp: 'Aplinka', w: 400, d: 400, h: 700, model: 'tree', sym: 'tree', price: 'APL-07', outdoor: true });
  it('tree-small', { name: 'Vaismedis', grp: 'Aplinka', w: 250, d: 250, h: 400, model: 'tree', sym: 'tree', price: 'APL-07', outdoor: true });
  it('conifer', { name: 'Eglė', grp: 'Aplinka', w: 250, d: 250, h: 800, model: 'conifer', sym: 'conifer', price: 'APL-07', mult: 1.3, outdoor: true });
  it('thuja', { name: 'Tuja', grp: 'Aplinka', w: 80, d: 80, h: 250, model: 'thuja', sym: 'conifer', price: 'APL-07', mult: 0.5, outdoor: true });
  it('bush', { name: 'Krūmas', grp: 'Aplinka', w: 120, d: 120, h: 120, model: 'bush', sym: 'bush', price: 'APL-08', outdoor: true });
  it('hedge', { name: 'Gyvatvorė (2 m)', grp: 'Aplinka', w: 200, d: 70, h: 160, model: 'hedge', sym: 'hedge', price: 'APL-08', perM: true, outdoor: true });
  it('flowerbed', { name: 'Gėlynas', grp: 'Aplinka', w: 200, d: 100, h: 40, model: 'flowerbed', sym: 'rect', price: 'APL-08', outdoor: true });
  it('out-table', { name: 'Lauko baldų komplektas', grp: 'Aplinka', w: 200, d: 200, h: 75, model: 'diningRound', seats: 6, sym: 'diningRound', price: 'BAL-13', outdoor: true, colors: WOOD });
  it('lounger', { name: 'Gultas', grp: 'Aplinka', w: 70, d: 200, h: 40, model: 'lounger', sym: 'rect', price: 'BAL-13', mult: 0.3, outdoor: true, colors: [['#f2f2ef', 'Baltas'], ['#3b3f45', 'Grafito'], ['#c9a27a', 'Medis']] });
  it('bench', { name: 'Suoliukas', grp: 'Aplinka', w: 160, d: 50, h: 80, model: 'bench', sym: 'rect', price: 'APL-12', outdoor: true });
  it('grill', { name: 'Grilis', grp: 'Aplinka', w: 120, d: 60, h: 100, model: 'grill', sym: 'rect', price: 'APL-14', outdoor: true });
  it('gazebo', { name: 'Pavėsinė', grp: 'Aplinka', w: 400, d: 400, h: 300, model: 'gazebo', sym: 'gazebo', price: 'APL-10', outdoor: true, colors: WOOD });
  it('trampoline', { name: 'Batutas', grp: 'Aplinka', w: 360, d: 360, h: 90, model: 'trampoline', sym: 'circle', price: 'APL-15', outdoor: true });
  it('swing', { name: 'Sūpynės', grp: 'Aplinka', w: 300, d: 150, h: 220, model: 'swing', sym: 'rect', price: 'APL-16', outdoor: true });
  it('carport', { name: 'Pastogė automobiliui', grp: 'Aplinka', w: 350, d: 600, h: 260, model: 'carport', sym: 'carport', price: 'GAR-01', perM2: true, outdoor: true, colors: WOOD });
  it('shed', { name: 'Ūkinis pastatas', grp: 'Aplinka', w: 300, d: 250, h: 260, model: 'shed', sym: 'shed', price: 'GAR-02', perM2: true, outdoor: true, colors: [['#8f2f24', 'Raudonas'], ['#2b2b2b', 'Juodas'], ['#b88a5a', 'Medis'], ['#8e8a83', 'Pilkas']] });
  it('lamp-out', { name: 'Lauko šviestuvas', grp: 'Aplinka', w: 30, d: 30, h: 90, model: 'gardenLamp', sym: 'light', price: 'APL-09', outdoor: true });
  it('heatpump-out', { name: 'Šilumos siurblio lauko blokas', grp: 'Aplinka', w: 100, d: 40, h: 90, model: 'acUnit', sym: 'rect', price: null, outdoor: true });
  it('mailbox', { name: 'Pašto dėžutė', grp: 'Aplinka', w: 40, d: 30, h: 120, model: 'mailbox', sym: 'rect', price: null, outdoor: true });

  N.ITEM_GROUPS = ['Svetainė', 'Valgomasis', 'Virtuvė', 'Miegamasis', 'Prieškambaris', 'Kabinetas', 'Vaikų kambarys', 'Vonia', 'Techninė', 'Garažas', 'Laiptai', 'Šviestuvai', 'Elektra', 'Aplinka'];
  N.itemDims = (o) => {
    const d = F[o.cat] || {};
    return { w: o.w || d.w || 50, d: o.d || d.d || 50, h: o.h || d.h || 50 };
  };

  /** Aukštas stovintis daiktas (spinta, šaldytuvas, lentyna ≥ 150 cm) – 3 asmens kamera gali jį daryti permatomą (3D: InstancedMesh.userData.tall). */
  N.isTallItem = (o) => { const d = F[o.cat] || {}; if (d.ceiling || d.stairs || d.outdoor || d.wall && (d.z || 0) >= 60) return false; return (o.z != null ? o.z : d.z || 0) < 60 && N.itemDims(o).h >= 150; };

  /* ---------- Stogai ---------- */
  N.ROOF_TYPES = {
    gable: { name: 'Dvišlaitis', price: 'STO-01', pitched: true },
    hip: { name: 'Keturšlaitis', price: 'STO-02', pitched: true },
    barn: { name: 'Barnhouse (be karnizų)', price: 'STO-01', pitched: true, mult: 1.1 },
    shed: { name: 'Vienšlaitis', price: 'STO-03', pitched: true },
    butterfly: { name: 'Drugelio (V formos)', price: 'STO-03', pitched: true, mult: 1.15 },
    mansard: { name: 'Mansardinis (laužtinis)', price: 'STO-05', pitched: true },
    flat: { name: 'Plokščias', price: 'STO-04', flat: true },
    terrace: { name: 'Plokščias su terasa', price: 'STO-06', flat: true, terrace: true },
    green: { name: 'Žalias plokščias', price: 'STO-04', flat: true, green: true },
  };
  N.FENCES = {
    none: { name: 'Be tvoros', price: null },
    'fence-panel': { name: 'Segmentinė tvora', price: 'APL-01', color: '#3b3f45', style: 'panel' },
    'fence-wood': { name: 'Medinė tvora', price: 'APL-01', mult: 1.6, color: '#8b6142', style: 'wood' },
    'fence-slat': { name: 'Metalinių lamelių tvora', price: 'APL-01', mult: 2.4, color: '#2f3338', style: 'slat' },
    'fence-hedge': { name: 'Gyvatvorė', price: 'APL-08', color: '#4f7a3a', style: 'hedge' },
  };
})();
