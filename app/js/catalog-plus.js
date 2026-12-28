/* Katalogo išplėtimas: dažų biblioteka, papildomos grindys, plytelės, fasadai, stogai,
   stalviršiai, rėmų spalvos, nauji baldai ir įranga, dydžių šeimos, paieška ir spalvų derinimas.
   Kraunamas iškart po catalog.js. Kainų ID – iš prices.js / kainų lentelės. */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT, F = N.ITEMS;
  const add = (group, id, o) => (M[id] = Object.assign({ id, group }, o));

  /* ================= Spalvų pagalbinės ================= */
  const hexRgb = (h) => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(N.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  function toHsl(hex) {
    let [r, g, b] = hexRgb(hex).map((v) => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h, s, l };
  }
  function fromHsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s = N.clamp(s, 0, 1); l = N.clamp(l, 0, 1);
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return rgbHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  N.toHsl = toHsl;
  N.fromHsl = fromHsl;
  /** Spalvos tonų grupė (dažų bibliotekos filtrui). */
  N.toneOf = (hex) => {
    const { h, s, l } = toHsl(hex);
    if (l > 0.9 && s < 0.5) return 'balti';
    if (l < 0.22) return 'tamsūs';
    if (s < 0.12) return 'pilki';
    if (s < 0.35 && l > 0.6 && (h < 60 || h > 330)) return 'smėlio';
    if (h < 15 || h >= 345) return l < 0.45 ? 'rudi' : 'raudoni';
    if (h < 45) return l < 0.5 ? 'rudi' : s < 0.45 ? 'smėlio' : 'oranžiniai';
    if (h < 70) return s < 0.3 ? 'smėlio' : 'geltoni';
    if (h < 170) return 'žali';
    if (h < 260) return 'mėlyni';
    if (h < 345) return s < 0.25 ? 'pilki' : l > 0.7 ? 'raudoni' : 'violetiniai';
    return 'pilki';
  };
  N.TONES = ['balti', 'pilki', 'smėlio', 'rudi', 'geltoni', 'oranžiniai', 'raudoni', 'violetiniai', 'mėlyni', 'žali', 'tamsūs'];
  const dist = (a, b) => { const A = hexRgb(a), B = hexRgb(b); return Math.hypot(A[0] - B[0], (A[1] - B[1]) * 1.2, A[2] - B[2]); };
  /** Artimiausi dažai bibliotekoje pagal spalvą. */
  N.nearestPaint = (hex, except) => {
    let best = null, bd = 1e9;
    for (const m of Object.values(M)) {
      if (m.group !== 'wall' || !m.paint || (except && except.includes(m.id))) continue;
      const d = dist(hex, m.color);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  };
  /** Derančios spalvos prie sienų dažų: analoginė, akcentinė (papildoma) ir neutrali. */
  N.harmony = (matId) => {
    const m = M[matId];
    if (!m) return [];
    const { h, s, l } = toHsl(m.color);
    const neutral = s < 0.1;
    const want = [
      { k: 'Panaši (analoginė)', c: neutral ? fromHsl(35, 0.18, Math.max(0.55, l - 0.12)) : fromHsl(h + 30, Math.min(0.5, s + 0.05), N.clamp(l - 0.06, 0.35, 0.9)) },
      { k: 'Akcentinė siena', c: neutral ? fromHsl(210, 0.32, 0.32) : fromHsl(h + 180, N.clamp(s * 0.8, 0.15, 0.45), N.clamp(l < 0.5 ? 0.82 : 0.36, 0.25, 0.85)) },
      { k: 'Lubos ir apdaila', c: fromHsl(neutral ? 40 : h, neutral ? 0.12 : Math.min(0.15, s), 0.95) },
    ];
    const used = [matId];
    return want.map((w) => { const p = N.nearestPaint(w.c, used); if (p) used.push(p.id); return p && { label: w.k, mat: p }; }).filter(Boolean);
  };
  /** Ar grindys ir sienos „nesipjauna“: abi labai sočios ir skirtingų atspalvių. */
  N.colorClash = (floorId, wallId) => {
    const f = M[floorId], w = M[wallId];
    if (!f || !w) return null;
    const A = toHsl(f.color), B = toHsl(w.color);
    const dh = Math.min(Math.abs(A.h - B.h), 360 - Math.abs(A.h - B.h));
    if (A.s > 0.45 && B.s > 0.45 && dh > 40 && dh < 150) return 'Grindų ir sienų spalvos abi ryškios ir skirtingų atspalvių – gali atrodyti neramiai. Rinkitės ramesnę sienų spalvą.';
    if (Math.abs(A.l - B.l) < 0.06 && A.s < 0.3 && B.s < 0.3 && A.l < 0.45) return 'Tamsios grindys ir tamsios sienos – patalpa atrodys mažesnė ir tamsesnė.';
    return null;
  };

  /* ================= Dažų biblioteka ================= */
  // RAL Classic spalvos (numeris – standartinis identifikatorius, pavadinimas lietuviškai).
  const RAL = [
    [9001, 'Kreminė', '#f4ecdc'], [9002, 'Pilkšvai balta', '#e7e9de'], [9003, 'Signalinė balta', '#f4f4f4'], [9010, 'Grynai balta', '#f7f5ee'], [9016, 'Eismo balta', '#f6f6f6'], [9018, 'Papiruso balta', '#d7dbd3'],
    [1013, 'Austrių balta', '#e3d9c6'], [1015, 'Šviesiai dramblio kaulo', '#e6d2b5'], [1014, 'Dramblio kaulo', '#ddc49a'], [1001, 'Smėlinė', '#d0b084'], [1000, 'Žalsvai smėlinė', '#cdba88'], [1002, 'Smėlio geltona', '#d2aa6d'], [1019, 'Pilkšvai smėlinė', '#a48f7a'], [1011, 'Rusvai smėlinė', '#8a6642'],
    [1024, 'Ochros geltona', '#ba8f4c'], [1034, 'Pastelinė geltona', '#efa94a'], [1020, 'Alyvuogių geltona', '#a08f65'], [1032, 'Sausmedžio geltona', '#d6ae01'],
    [2012, 'Lašišinė oranžinė', '#d5654d'], [3022, 'Lašišinė rožinė', '#d36b56'], [3012, 'Smėlio raudona', '#c6846d'], [3014, 'Antikinė rožinė', '#cb7375'], [3015, 'Šviesiai rožinė', '#d8a0a6'], [3009, 'Oksido raudona', '#642424'], [3005, 'Vyno raudona', '#5e2129'], [3004, 'Purpurinė raudona', '#75151e'],
    [4009, 'Pastelinė violetinė', '#a18594'], [4011, 'Perlinė violetinė', '#8673a1'], [4002, 'Raudonai violetinė', '#8d3c4b'], [4005, 'Mėlynai alyvinė', '#6c4675'],
    [5024, 'Pastelinė mėlyna', '#5d9b9b'], [5014, 'Balandžio mėlyna', '#637d96'], [5023, 'Tolimoji mėlyna', '#49678d'], [5007, 'Briliantinė mėlyna', '#3e5f8a'], [5009, 'Žydroji mėlyna', '#2e5978'], [5021, 'Vandens mėlyna', '#256d7b'], [5018, 'Turkio mėlyna', '#3f888f'], [5000, 'Violetinė mėlyna', '#354d73'], [5003, 'Safyro mėlyna', '#1f3855'], [5011, 'Plieno mėlyna', '#1e213d'], [5001, 'Žalsvai mėlyna', '#1f3438'],
    [6019, 'Pastelinė žalia', '#b9ceac'], [6021, 'Blyškiai žalia', '#89ac76'], [6027, 'Šviesiai žalia', '#84c3be'], [6034, 'Pastelinis turkis', '#7fb5b5'], [6033, 'Mėtų turkis', '#497e76'], [6013, 'Nendrių žalia', '#6c7156'], [6011, 'Rezedos žalia', '#587246'], [6000, 'Patinos žalia', '#316650'], [6028, 'Pušies žalia', '#2c5545'], [6005, 'Samanų žalia', '#2f4538'], [6003, 'Alyvuogių žalia', '#424632'], [6009, 'Eglės žalia', '#31372b'],
    [7047, 'Telepilka', '#d0d0d0'], [7035, 'Šviesiai pilka', '#d7d7d7'], [7044, 'Šilko pilka', '#cac4b0'], [7032, 'Žvirgždo pilka', '#b9b9a8'], [7038, 'Agato pilka', '#b5b8b1'], [7040, 'Lango pilka', '#9da1aa'], [7036, 'Platinos pilka', '#969292'], [7030, 'Akmens pilka', '#8b8c7a'], [7001, 'Sidabro pilka', '#8a9597'], [7037, 'Dulkių pilka', '#7a7b7a'], [7033, 'Cemento pilka', '#7d8471'], [7006, 'Smėlio pilka', '#6d6552'], [7039, 'Kvarco pilka', '#6c6960'], [7005, 'Pelės pilka', '#646b63'], [7031, 'Mėlynai pilka', '#474b4e'], [7022, 'Umbros pilka', '#4c4a44'], [7024, 'Grafito pilka', '#474a51'], [7015, 'Skalūno pilka', '#434750'], [7016, 'Antracito pilka', '#383e42'], [7021, 'Juodai pilka', '#23282b'],
    [8025, 'Blyškiai ruda', '#755c48'], [8024, 'Smėlio ruda', '#79553d'], [8028, 'Žemės ruda', '#4e3b31'], [8017, 'Šokoladinė', '#45322e'], [8019, 'Pilkšvai ruda', '#403a3a'], [9004, 'Signalinė juoda', '#282828'],
  ];
  RAL.forEach(([n, name, color]) => add('wall', 'ral-' + n, { name: `Dažai – RAL ${n} ${name.toLowerCase()}`, short: name, code: 'RAL ' + n, tex: 'plaster', color, price: 'SAP-02', mult: 1, paint: true }));
  // Dizainerių spalvos (populiarūs interjero atspalviai)
  const DESIGN = [
    ['kreida', 'Kreidos', '#f2efe6'], ['pienas', 'Pieno', '#f3eee2'], ['linas', 'Lino', '#e8dfcf'], ['grikis', 'Grikių', '#d9ccb6'], ['smelis-sviesus', 'Paplūdimio smėlio', '#e9dcc4'], ['kasmyras', 'Kašmyro', '#ddd2c3'], ['greige', 'Pilkšvai smėlinė (greige)', '#cfc6b8'], ['akmuo', 'Šlifuoto akmens', '#bfb6a8'], ['molis', 'Molio', '#b89a80'], ['kava', 'Kavos su pienu', '#a68a72'], ['karamele', 'Karamelės', '#b9875a'], ['cinamonas', 'Cinamono', '#9c5f3e'], ['terakota-tamsi', 'Tamsi terakota', '#a45a3f'], ['plyta', 'Plytų', '#8f4a37'],
    ['rukas', 'Rūko', '#e4e6e3'], ['debesis', 'Debesų', '#dcdfe0'], ['sidabras', 'Sidabro', '#c9cccc'], ['betonas', 'Betono', '#b4b5b1'], ['lietus', 'Lietaus', '#9ea3a5'], ['skalunas', 'Skalūno', '#6b7175'], ['anglis', 'Anglies', '#3c3e40'], ['naktis', 'Nakties', '#2a2d33'],
    ['ledas', 'Ledo mėlyna', '#e3ecf1'], ['jura', 'Jūros rūko', '#c7d6dc'], ['zydra', 'Žydra', '#a9c4d8'], ['denimas', 'Džinsinė', '#5b7896'], ['indigo', 'Indigo', '#3a4a6b'], ['petrolis', 'Petrolio', '#2f5961'], ['laivynas', 'Laivyno mėlyna', '#283a52'],
    ['menta', 'Mėtų ledo', '#dff0e7'], ['salavijas-sviesus', 'Šviesus šalavijas', '#d3dccb'], ['eukaliptas', 'Eukalipto', '#b7c6b2'], ['alyvmedis', 'Alyvmedžio', '#a3a383'], ['samanos', 'Samanų', '#7c8462'], ['paparcis', 'Papartinė', '#5e7354'], ['butelis', 'Butelio žalia', '#2f4a3d'], ['smaragdas', 'Smaragdo', '#2e5e4e'],
    ['vanile', 'Vanilės', '#f3e6c4'], ['medus', 'Medaus', '#e3c27e'], ['garstycios', 'Garstyčių', '#c9a03d'], ['ochra', 'Ochros', '#c18f4a'], ['abrikosas', 'Abrikosų', '#efc8a5'], ['persikas', 'Persikų', '#f2d3c0'],
    ['pudra', 'Pudros', '#ecd8d2'], ['rozes', 'Arbatinės rožės', '#e2bfb9'], ['vynuoge', 'Džiovintos rožės', '#b98a88'], ['bordo', 'Bordo', '#6d2f36'], ['avietes', 'Aviečių', '#b04d5d'],
    ['levanda', 'Šviesi levanda', '#e4dfec'], ['alyva', 'Alyvų', '#c8bad4'], ['slyva', 'Slyvų', '#6e4f69'], ['baklazanas', 'Baklažano', '#4a3346'],
  ];
  DESIGN.forEach(([id, name, color]) => add('wall', 'paint-' + id, { name: 'Dažai – ' + name.toLowerCase(), short: name, tex: 'plaster', color, price: 'SAP-02', mult: 1, paint: true }));
  // pažymime esamus dažus
  Object.values(M).forEach((m) => { if (m.group === 'wall' && m.id.startsWith('paint-')) m.paint = true; });
  // daugiau sienų apdailų
  add('wall', 'wp-velvet-green', { name: 'Tapetai – tamsiai žali, tekstilės raštas', short: 'Tapetai: žalias aksomas', tex: 'panel', color: '#3f5a4b', price: 'SAP-03', mult: 1.3 });
  add('wall', 'wp-damask', { name: 'Tapetai – klasikinis damasko raštas', short: 'Tapetai: damaskas', tex: 'panel', color: '#d9cdb8', price: 'SAP-03', mult: 1.4 });
  add('wall', 'wp-kids-stars', { name: 'Tapetai – vaikiškas žvaigždžių raštas', short: 'Tapetai: žvaigždės', tex: 'panel', color: '#d5e1ee', price: 'SAP-03', mult: 1 });
  add('wall', 'wp-grasscloth', { name: 'Tapetai – natūralaus pluošto', short: 'Tapetai: pluoštas', tex: 'panel', color: '#cdbb98', price: 'SAP-03', mult: 1.8 });
  add('wall', 'deco-venetian', { name: 'Venecijietiškas tinkas', short: 'Venecijietiškas tinkas', tex: 'marble', color: '#e7e1d7', price: 'SAP-05', mult: 1.6 });
  add('wall', 'deco-tadelakt', { name: 'Tadelakt (vonios tinkas)', short: 'Tadelakt', tex: 'concrete', color: '#d8c7b1', price: 'SAP-09', mult: 1.2 });
  add('wall', 'clinker-grey', { name: 'Klinkerio plytelės – pilkos (akcentinė siena)', short: 'Klinkeris pilkas', tex: 'brick', color: '#8c8a86', tile: 30, price: 'SAP-07', mult: 1 });
  add('wall', 'stone-panel', { name: 'Akmens imitacijos plokštės', short: 'Akmens plokštės', tex: 'stone', color: '#a39b8e', price: 'SAP-07', mult: 1.2 });
  add('wall', 'wood-panel-white', { name: 'Medinės dailylentės – baltos', short: 'Dailylentės baltos', tex: 'sidingV', color: '#efece4', price: 'SAP-08', mult: 1 });
  add('wall', 'acoustic-oak', { name: 'Akustinės lamelės – ąžuolas', short: 'Akustinės lamelės', tex: 'sidingV', color: '#b48a5e', price: 'SAP-08', mult: 2.4 });

  /* ================= Grindys ================= */
  const SPECIES = [
    ['maple', 'Klevas', '#e2c9a2', 1.15], ['beech', 'Bukas', '#d7a982', 1.0], ['birch', 'Beržas', '#e6cfa6', 0.9], ['larch', 'Maumedis', '#c99566', 0.95],
    ['cherry', 'Vyšnia', '#a9653f', 1.4], ['merbau', 'Merbau', '#6d3b26', 1.5], ['teak', 'Tikas', '#9b6d43', 1.8], ['oak-grey', 'Ąžuolas pilkintas', '#a49a8d', 1.1],
    ['oak-honey', 'Ąžuolas medaus', '#c08a52', 1.05], ['oak-black', 'Ąžuolas juodintas', '#3e3530', 1.2], ['oak-nordic', 'Ąžuolas šiaurietiškas (aliejus baltas)', '#ead9c0', 1.1], ['walnut-light', 'Riešutas šviesus', '#8e6a4c', 1.35],
  ];
  SPECIES.forEach(([id, name, color, mult]) => add('floor', 'fl-' + id, { name: 'Parketlentė – ' + name.toLowerCase(), short: name, tex: 'wood', color, price: 'GRI-05', mult }));
  [['fl-herring-walnut', 'Eglutė – riešutas', '#6e4a32', 1.35], ['fl-herring-grey', 'Eglutė – pilkas ąžuolas', '#a8a095', 1.1], ['fl-chevron-oak', 'Prancūziška eglutė – ąžuolas', '#c49b6f', 1.3], ['fl-chevron-nordic', 'Prancūziška eglutė – balintas ąžuolas', '#e3d2bb', 1.3]]
    .forEach(([id, name, color, mult]) => add('floor', id, { name: 'Parketas: ' + name.toLowerCase(), short: name, tex: 'herring', color, price: 'GRI-06', mult }));
  [['fl-lam-walnut', 'Riešuto imitacija', '#7a573d'], ['fl-lam-white', 'Balinto ąžuolo imitacija', '#e8dccb'], ['fl-lam-concrete', 'Betono imitacija', '#a8a6a1', 'tile'], ['fl-lam-pine', 'Pušies imitacija', '#d8b884']]
    .forEach(([id, name, color, tex]) => add('floor', id, { name: 'Laminatas – ' + name.toLowerCase(), short: name, tex: tex || 'wood', color, price: 'GRI-03', mult: 1, tile: tex ? 60 : undefined }));
  [['fl-vinyl-white', 'Šviesus vinilas', '#ddd4c6', 'wood'], ['fl-vinyl-herring', 'Vinilas eglute', '#bf9e7b', 'herring'], ['fl-vinyl-marble', 'Marmuro rašto vinilas', '#e6e3dd', 'marble'], ['fl-vinyl-terracotta', 'Terakotos rašto vinilas', '#b8714f', 'tile']]
    .forEach(([id, name, color, tex]) => add('floor', id, { name, short: name, tex, color, price: 'GRI-04', mult: 1, tile: 60 }));
  // Plytelės: dydžiai × spalvos
  const TILE_COLORS = [['white', 'Baltos', '#efede8'], ['lgrey', 'Šviesiai pilkos', '#cfcdc8'], ['warm', 'Šiltai pilkos', '#b3aba0'], ['anth', 'Antracito', '#45474a'], ['beige', 'Smėlio', '#d6c7ae'], ['concrete', 'Betono imitacijos', '#a9a7a2', 'concrete'], ['terra', 'Terakotos', '#b56a48'], ['travertine', 'Travertino', '#d9ccb4', 'stone']];
  const TILE_SIZES = [[30, '30×60', 0.9], [60, '60×60', 1], [120, '60×120', 1.2]];
  TILE_COLORS.forEach(([cid, cname, color, tex]) => TILE_SIZES.forEach(([t, sname, mult]) => {
    const id = `fl-t-${cid}-${t}`;
    add('floor', id, { name: `Plytelės ${sname} – ${cname.toLowerCase()}`, short: `${cname} ${sname}`, tex: tex || 'tile', color, tile: t, price: 'GRI-07', mult });
  }));
  add('floor', 'fl-t-patchwork', { name: 'Raštuotos (cementinės) plytelės 20×20', short: 'Raštuotos 20×20', tex: 'tile', color: '#c8c2b6', tile: 20, price: 'GRI-07', mult: 1.6 });
  add('floor', 'fl-t-slate', { name: 'Skalūno plytelės', short: 'Skalūnas', tex: 'stone', color: '#5a5e62', tile: 60, price: 'GRI-15', mult: 1.1 });
  add('floor', 'fl-epoxy-beige', { name: 'Epoksidinės grindys – smėlio', short: 'Epoksidas smėlio', tex: 'concrete', color: '#c9bea9', price: 'GRI-17', mult: 1 });
  add('floor', 'fl-micro-warm', { name: 'Mikrocementas šiltas', short: 'Mikrocementas šiltas', tex: 'concrete', color: '#cbbfae', price: 'GRI-08', mult: 1 });
  add('floor', 'fl-cork', { name: 'Kamštinė danga', short: 'Kamštis', tex: 'carpet', color: '#b98e62', price: 'GRI-04', mult: 1.2 });
  add('floor', 'fl-carpet-blue', { name: 'Kiliminė danga mėlyna', short: 'Kilimas mėlynas', tex: 'carpet', color: '#4f6584', price: 'GRI-18', mult: 1 });
  add('floor', 'fl-rubber', { name: 'Guminė sporto danga', short: 'Guminė danga', tex: 'concrete', color: '#3a3b3d', price: 'GRI-04', mult: 1.1 });

  /* ================= Vonios sienų plytelės ================= */
  [
    ['tile-zellige-white', 'Zellige baltos 10×10', '#f2efe7', 'tile', 2], ['tile-zellige-green', 'Zellige žalios 10×10', '#5f8a76', 'tile', 2], ['tile-zellige-blue', 'Zellige mėlynos 10×10', '#4e6e8e', 'tile', 2],
    ['tile-pink-metro', 'Rožinės „metro“ 7,5×15', '#e5c4bd', 'brick', 1.3], ['tile-sage-metro', 'Šalavijų „metro“ 7,5×30', '#a8b8a0', 'brick', 1.3], ['tile-anth-big', 'Antracito 60×120', '#45474a', 'tile', 1.3],
    ['tile-wood-look', 'Medžio imitacijos 20×120', '#b28d68', 'wood', 1.2], ['tile-concrete-look', 'Betono imitacijos 60×120', '#a9a7a2', 'concrete', 1.3], ['tile-travertine', 'Travertinas 60×60', '#d9ccb4', 'stone', 1.6],
    ['tile-fluted-white', 'Reljefinės (rievėtos) baltos', '#efede8', 'sidingV', 1.7], ['tile-black-hex', 'Juodos šešiakampės', '#2c2d2f', 'tile', 1.5], ['tile-sand-big', 'Smėlio 60×120', '#d6c7ae', 'tile', 1.3],
  ].forEach(([id, name, color, tex, mult]) => add('tile', id, { name, short: name, tex, color, price: 'SAP-04', mult, tile: tex === 'brick' ? 30 : 40 }));
  // plytelės (ne plytos, betonas, akmenų mūras ar dailylentės): tex 'tile' + look; dydis kaip pavadinime
  Object.assign(N.MAT['tile-pink-metro'], { tex: 'tile', look: 'metro', tile: 15, tileWH: [15, 7.5], lay: 'offset', tileJoint: 2.5 });
  Object.assign(N.MAT['tile-sage-metro'], { tex: 'tile', look: 'metro', tile: 30, tileWH: [30, 7.5], lay: 'offset', tileJoint: 2.5 });
  Object.assign(N.MAT['tile-concrete-look'], { tex: 'tile', look: 'concrete', tile: 120, tileJoint: 2 });
  Object.assign(N.MAT['tile-travertine'], { tex: 'tile', look: 'travertine', tile: 60, tileJoint: 2.5 });
  Object.assign(N.MAT['tile-fluted-white'], { tex: 'tile', look: 'fluted', tileJoint: 2 }); // dydis 40×40 – prielaida – tikslinama
  [30, 60, 120].forEach((s) => {
    Object.assign(N.MAT['fl-t-concrete-' + s], { tex: 'tile', look: 'concrete', tileJoint: 2 });
    Object.assign(N.MAT['fl-t-travertine-' + s], { tex: 'tile', look: 'travertine', tileJoint: 2 });
  });
  Object.assign(N.MAT['fl-t-slate'], { tex: 'tile', look: 'slate', tileJoint: 3 });

  /* ================= Fasadai ================= */
  [
    ['fac-plaster-warmwhite', 'Tinkas – šiltai baltas', '#f1ebdf'], ['fac-plaster-milk', 'Tinkas – pieno', '#ece5d6'], ['fac-plaster-bluegrey', 'Tinkas – mėlynai pilkas', '#a9b3ba'],
    ['fac-plaster-mint', 'Tinkas – šviesiai žalsvas', '#d3dccd'], ['fac-plaster-terra', 'Tinkas – terakota', '#c27a5c'], ['fac-plaster-yellow', 'Tinkas – švelniai geltonas', '#ead9a6'],
    ['fac-plaster-ochre', 'Tinkas – ochra', '#c99a5b'], ['fac-plaster-taupe', 'Tinkas – pilkšvai rudas', '#a59585'], ['fac-plaster-graphite', 'Tinkas – grafito', '#5a5d61'], ['fac-plaster-darksand', 'Tinkas – tamsiai smėlio', '#bda98b'],
    ['fac-plaster-black', 'Tinkas – juodas', '#2a2b2d'], ['fac-plaster-pink', 'Tinkas – pudros', '#e5cfc7'],
  ].forEach(([id, name, color]) => add('facade', id, { name, short: name.replace('Tinkas – ', ''), tex: 'plaster', color, price: 'FAS-01', mult: 1 }));
  [
    ['fac-wood-honey', 'Medis – medaus, horizontalus', '#c4914f', 'sidingH'], ['fac-wood-walnut', 'Medis – riešuto, horizontalus', '#6e4a32', 'sidingH'], ['fac-wood-white', 'Medis – baltai dažytas', '#ece9e2', 'sidingH'],
    ['fac-wood-green', 'Medis – tamsiai žalias, vertikalus', '#33463a', 'sidingV'], ['fac-wood-blue', 'Medis – pilkai mėlynas', '#5c6b78', 'sidingH'], ['fac-wood-yellow', 'Medis – sodybos geltonas', '#d9b45f', 'sidingH'],
    ['fac-wood-charred', 'Degintas medis (Shou Sugi Ban)', '#1f1d1c', 'sidingV'], ['fac-wood-cedar', 'Kanadinis kedras', '#a86d45', 'sidingV'],
  ].forEach(([id, name, color, tex]) => add('facade', id, { name, short: name.replace('Medis – ', 'Medis: '), tex, color, price: id === 'fac-wood-charred' || id === 'fac-wood-cedar' ? 'FAS-08' : 'FAS-02', mult: id === 'fac-wood-charred' ? 1.3 : 1 }));
  [['fac-brick-yellow', 'Klinkeris – geltonas', '#d0b47a'], ['fac-brick-mixed', 'Klinkeris – margas', '#8f5f48'], ['fac-brick-black', 'Klinkeris – juodas', '#2e2d2c'], ['fac-brick-sand', 'Klinkeris – smėlio', '#c7ad8a']]
    .forEach(([id, name, color]) => add('facade', id, { name, short: name, tex: 'brick', color, price: 'FAS-03', mult: 1 }));
  [['fac-fc-sand', 'Fibrocementas – smėlio', '#cbb999'], ['fac-fc-red', 'Fibrocementas – raudonas', '#8a3b2c'], ['fac-fc-green', 'Fibrocementas – žalias', '#4e5f50'], ['fac-fc-wood', 'Fibrocementas – medžio imitacija', '#9d7a55']]
    .forEach(([id, name, color]) => add('facade', id, { name, short: name, tex: 'panel', color, price: 'FAS-04', mult: 1 }));
  add('facade', 'fac-metal-anth', { name: 'Metalinės kasetės – antracitas', short: 'Metalas antracitas', tex: 'seam', color: '#3b3f44', price: 'FAS-04', mult: 1.2 });
  add('facade', 'fac-metal-corten', { name: 'Korteno plienas', short: 'Kortenas', tex: 'panel', color: '#8a4b2c', price: 'FAS-04', mult: 1.6 });
  add('facade', 'fac-stone-light', { name: 'Šviesaus akmens apdaila', short: 'Šviesus akmuo', tex: 'stone', color: '#cfc6b6', price: 'FAS-03', mult: 1.3 });

  /* ================= Stogų dangos ================= */
  const RC = (id, name, color, tex, price, mult = 1, flat = false) => add('roof', id, { name, short: name, color, tex, price, mult, flat });
  RC('roof-ceramic-natural', 'Keraminės čerpės – natūralios raudonos', '#b4593a', 'rooftile', 'STD-02');
  RC('roof-ceramic-brown', 'Keraminės čerpės – rudos', '#5e3d30', 'rooftile', 'STD-02');
  RC('roof-ceramic-grey', 'Keraminės čerpės – pilkos', '#6b6e72', 'rooftile', 'STD-02');
  RC('roof-concrete-black', 'Betoninės čerpės – juodos matinės', '#232426', 'rooftile', 'STD-01');
  RC('roof-concrete-green', 'Betoninės čerpės – žalios', '#3d5244', 'rooftile', 'STD-01');
  RC('roof-seam-red', 'Falcinė skarda – raudona', '#7a2c22', 'seam', 'STD-03');
  RC('roof-seam-brown', 'Falcinė skarda – ruda', '#4b372d', 'seam', 'STD-03');
  RC('roof-seam-copper', 'Varis', '#b87333', 'seam', 'STD-03', 3.2);
  RC('roof-profile-black', 'Profiliuota skarda – juoda', '#202123', 'seam', 'STD-04');
  RC('roof-shingle-grey', 'Bituminės čerpelės – pilkos', '#6c6f73', 'rooftile', 'STD-11');
  RC('roof-shingle-red', 'Bituminės čerpelės – raudonos', '#8a3a2b', 'rooftile', 'STD-11');
  RC('roof-steeltile-black', 'Plieninės čerpės – juodos', '#1f2022', 'rooftile', 'STD-12');
  RC('roof-steeltile-brown', 'Plieninės čerpės – rudos', '#4f382c', 'rooftile', 'STD-12');
  RC('roof-pvc-black', 'PVC membrana – juoda', '#2b2c2e', 'concrete', 'STD-06', 1, true);
  RC('roof-deck', 'Terasos danga ant stogo – kompozitas', '#7f7c78', 'deck', 'STD-08', 1, true);

  /* ================= Lauko dangos ================= */
  add('out', 'out-deck-thermo', { name: 'Termomedienos terasa', short: 'Termomediena', tex: 'deck', color: '#7a5639', price: 'APL-06', mult: 1.2 });
  add('out', 'out-deck-larch', { name: 'Maumedžio terasa', short: 'Maumedis', tex: 'deck', color: '#c48f5c', price: 'APL-06', mult: 1 });
  add('out', 'out-paving-red', { name: 'Trinkelės – raudonos', short: 'Trinkelės raudonos', tex: 'paving', color: '#9a5a48', price: 'APL-03', mult: 1 });
  add('out', 'out-paving-mix', { name: 'Trinkelės – margos (rudos)', short: 'Trinkelės margos', tex: 'paving', color: '#8f7b6a', price: 'APL-03', mult: 1.05 });
  add('out', 'out-granite', { name: 'Granito plokštės', short: 'Granitas', tex: 'stone', color: '#8e8c88', price: 'APL-03', mult: 2.2 });
  add('out', 'out-bark', { name: 'Medžio skiedros (mulčias)', short: 'Mulčias', tex: 'gravel', color: '#6b4a33', price: 'APL-04', mult: 0.8 });

  /* ================= Stalviršiai ================= */
  [
    ['wt-lam-oak', 'Laminuotas – ąžuolas', '#c69c6d', 'wood', 1], ['wt-lam-white', 'Laminuotas – baltas', '#f1f0ec', 'plaster', 1], ['wt-lam-concrete', 'Laminuotas – betonas', '#a9a7a2', 'concrete', 1], ['wt-lam-black', 'Laminuotas – juodas akmuo', '#2f3032', 'stone', 1],
    ['wt-compact-black', 'Kompaktinis HPL – juodas', '#1f2022', 'plaster', 1.7], ['wt-wood-oak', 'Masyvo ąžuolas', '#b88a58', 'wood', 2.1], ['wt-quartz-white', 'Kvarcas – baltas', '#f3f2ee', 'stone', 2.8], ['wt-quartz-calacatta', 'Kvarcas – Calacatta', '#efece6', 'marble', 3.5],
    ['wt-quartz-grey', 'Kvarcas – pilkas', '#8e8e8b', 'stone', 2.8], ['wt-granite-black', 'Granitas – juodas', '#26272a', 'stone', 3], ['wt-ceramic', 'Keramika (sinterizuotas akmuo)', '#d9d6d0', 'marble', 4], ['wt-steel', 'Nerūdijantis plienas', '#c9ccce', 'seam', 3.2],
  ].forEach(([id, name, color, tex, mult]) => add('worktop', id, { name: 'Stalviršis – ' + name.toLowerCase(), short: name, tex, color, price: 'VIR-02', mult }));

  /* ================= Rėmų, durų ir virtuvės fasadų spalvos ================= */
  // pirmosios 7 reikšmės – tos pačios, kurias naudoja šablonai
  N.FRAME_COLORS = [
    ['#ffffff', 'RAL 9016 balta'], ['#2f3338', 'RAL 7016 antracitas'], ['#111214', 'RAL 9005 juoda'], ['#6b4a33', 'Riešutas'],
    ['#a67b52', 'Auksinis ąžuolas'], ['#8d9094', 'RAL 9006 sidabrinė'], ['#3d5244', 'RAL 6005 samanų žalia'],
    ['#f4ecdc', 'RAL 9001 kreminė'], ['#23282b', 'RAL 7021 juodai pilka'], ['#45322e', 'RAL 8017 šokoladinė'], ['#403a3a', 'RAL 8019 pilkšvai ruda'],
    ['#4e3a2c', 'Tamsus ąžuolas'], ['#7b3f2a', 'Raudonmedis'], ['#d7d7d7', 'RAL 7035 šviesiai pilka'], ['#1e213d', 'RAL 5011 plieno mėlyna'], ['#5e2129', 'RAL 3005 vyno raudona'],
  ];
  N.DOOR_COLORS.push(['#e8e0d0', 'Kašmyras'], ['#4e5f50', 'Šalavijų žalia'], ['#c08a52', 'Medaus ąžuolas'], ['#383e42', 'RAL 7016'], ['#d9cbb8', 'Smėlio']);
  const KFRONT = [
    ['#f2f2ef', 'Balti matiniai'], ['#ffffff', 'Balti blizgūs'], ['#e3dccf', 'Kašmyro'], ['#d0d0cd', 'Šviesiai pilki'], ['#3b3f45', 'Grafito'], ['#1f2022', 'Juodi matiniai'],
    ['#c9a27a', 'Ąžuolas'], ['#6e4a32', 'Riešutas'], ['#5f6f5a', 'Žalsvos'], ['#8c9a82', 'Šalavijų'], ['#1f3a5f', 'Mėlynos'], ['#2f4a3d', 'Butelio žalia'], ['#b46a4a', 'Terakota'], ['#d8cbb6', 'Smėlio'],
  ];
  ['kit-base', 'kit-base-low', 'kit-tall', 'kit-island'].forEach((k) => { if (F[k]) F[k].colors = KFRONT; });
  ['kit-base', 'kit-base-low', 'kit-island'].forEach((k) => { if (F[k]) F[k].worktop = true; });
  // papildomos audinių ir medžio spalvos (stiliams ir pasirinkimui)
  const FAB_MORE = [['#7b8a99', 'Melsvai pilkas'], ['#a3a383', 'Alyvmedžio'], ['#c9b9a3', 'Lino'], ['#5c4a3f', 'Rudas (oda)'], ['#8b3a3a', 'Vyšninis'], ['#2f4a3d', 'Butelio žalias'], ['#e5cfc7', 'Pudros'], ['#c4914f', 'Garstyčių']];
  const WOOD_MORE = [['#a67b52', 'Medaus'], ['#d9bf98', 'Beržas'], ['#3e3530', 'Juodintas ąžuolas'], ['#8e8a83', 'Pilkintas']];
  const FABS = new Set(['sofa3', 'sofa2', 'sofaL', 'sofaU', 'armchair', 'bed160', 'bed180', 'bed90', 'rug']);
  for (const it of Object.values(F)) {
    if (!it.colors) continue;
    const isFab = FABS.has(it.id) || it.colors.some((c) => c[0] === '#8c8f94' && c[1] === 'Pilkas');
    const isWood = it.colors.some((c) => c[0] === '#c9a27a' && c[1] === 'Ąžuolas') && !N.ITEMS[it.id].stairs && it.colors !== KFRONT;
    if (isFab) it.colors = it.colors.concat(FAB_MORE);
    else if (isWood) it.colors = it.colors.concat(WOOD_MORE);
  }

  /* ================= Nauji baldai ir įranga ================= */
  const it = (id, o) => (F[id] = Object.assign({ id, mult: 1, colors: null, sockets: 0 }, o));
  const FAB = [['#8c8f94', 'Pilkas'], ['#d8d0c4', 'Smėlio'], ['#3e4a5c', 'Tamsiai mėlynas'], ['#6f7d5c', 'Alyvuogių'], ['#b0623f', 'Rūdžių'], ['#2d2e30', 'Antracitas'], ['#e9e6df', 'Pieno']].concat(FAB_MORE);
  const WOOD = [['#c9a27a', 'Ąžuolas'], ['#e4d6c2', 'Balintas'], ['#6e4a32', 'Riešutas'], ['#f2f2ef', 'Balta'], ['#2b2b2c', 'Juoda']].concat(WOOD_MORE);
  const METAL = [['#1d1e20', 'Juodas'], ['#e9eaec', 'Baltas'], ['#9aa0a6', 'Plieno'], ['#d9b26a', 'Žalvaris']];
  const WHITE = [['#f4f4f2', 'Balta'], ['#2f3338', 'Antracitas'], ['#1d1e20', 'Juoda']];
  const PLAY = [['#f2f2ef', 'Balta'], ['#9cc3e6', 'Mėlyna'], ['#f3c6c6', 'Rožinė'], ['#c9e3b0', 'Žalia'], ['#f3dc8a', 'Geltona'], ['#c9a27a', 'Medis']];

  // Svetainė
  it('sofa-bed', { name: 'Sofa-lova', grp: 'Svetainė', w: 210, d: 100, h: 88, model: 'sofa', sym: 'sofa', price: 'BAL-31', colors: FAB, sockets: 1, kw: 'miegama' });
  it('pouf', { name: 'Pufas', grp: 'Svetainė', w: 55, d: 55, h: 42, model: 'pouf', sym: 'circle', price: 'BAL-32', colors: FAB });
  it('sideboard', { name: 'Bufetas (žema spinta)', grp: 'Svetainė', w: 180, d: 45, h: 80, model: 'dresser', sym: 'rect', price: 'BAL-10', mult: 1.3, colors: WOOD, wall: true });
  it('tv-wall', { name: 'TV siena su lentynomis', grp: 'Svetainė', w: 320, d: 40, h: 220, model: 'tvWall', sym: 'tv', price: 'BAL-33', colors: WOOD, sockets: 4, wall: true });
  it('fireplace-modern', { name: 'Įmontuotas židinys su panoraminiu stiklu', grp: 'Svetainė', w: 180, d: 60, h: 270, model: 'fireplaceModern', sym: 'fireplace', price: 'INZ-07', mult: 1.25, colors: [['#2b2b2c', 'Grafito'], ['#f2f1ee', 'Balta'], ['#9d9a95', 'Betonas']], wall: true });
  it('stove-fire', { name: 'Krosnelė-židinys', grp: 'Svetainė', w: 60, d: 50, h: 120, model: 'stoveFire', sym: 'fireplace', price: 'INZ-07', mult: 0.5, colors: [['#1d1e20', 'Juoda'], ['#6b6e72', 'Pilka'], ['#e9e6df', 'Kreminė']] });
  it('fireplace-bio', { name: 'Biožidinys (be dūmtraukio)', grp: 'Svetainė', w: 100, d: 30, h: 60, model: 'fireplace', sym: 'fireplace', price: 'INZ-07', mult: 0.25, colors: [['#f2f1ee', 'Balta'], ['#2c2d2f', 'Juoda']], wall: true });
  it('radiator', { name: 'Radiatorius', grp: 'Svetainė', w: 100, d: 10, h: 60, z: 15, model: 'radiator', sym: 'thin', price: 'INZ-21', colors: WHITE, wall: true, kw: 'sildymas' });
  it('side-table', { name: 'Šoninis staliukas', grp: 'Svetainė', w: 45, d: 45, h: 55, model: 'roundTable', sym: 'circle', price: 'BAL-21', mult: 0.5, colors: WOOD });
  it('shelf-wall', { name: 'Lentynų siena', grp: 'Svetainė', w: 300, d: 35, h: 240, model: 'shelf', sym: 'rect', price: 'BAL-22', mult: 2.4, colors: WOOD, wall: true, kw: 'knygos biblioteka' });
  it('lamp-table', { name: 'Stalinis šviestuvas', grp: 'Svetainė', w: 30, d: 30, h: 55, model: 'tableLamp', sym: 'circle', price: 'BAL-29', mult: 0.5, sockets: 1, colors: [['#f2f2ef', 'Baltas'], ['#111214', 'Juodas'], ['#d9b26a', 'Žalvaris'], ['#b0623f', 'Terakota']] });
  it('plant-big', { name: 'Didelis augalas (fikusas)', grp: 'Svetainė', w: 80, d: 80, h: 200, model: 'plant', sym: 'plant', price: 'BAL-28', mult: 2.5 });
  it('armchair-lounge', { name: 'Poilsio fotelis su pakoja', grp: 'Svetainė', w: 85, d: 150, h: 100, model: 'loungeChair', sym: 'armchair', price: 'BAL-08', mult: 2.2, colors: FAB });
  // Valgomasis
  it('dining-bench', { name: 'Valgomojo suolas', grp: 'Valgomasis', w: 160, d: 40, h: 45, model: 'diningBench', sym: 'rect', price: 'BAL-25', mult: 2.5, colors: WOOD });
  it('bar-table', { name: 'Baro stalas', grp: 'Valgomasis', w: 120, d: 60, h: 105, model: 'table', sym: 'rect', price: 'BAL-21', mult: 1.6, colors: WOOD });
  it('china-cabinet', { name: 'Indauja', grp: 'Valgomasis', w: 100, d: 42, h: 190, model: 'glassCabinet', sym: 'rect', price: 'BAL-34', colors: WOOD, wall: true });
  it('dining-ext', { name: 'Išskleidžiamas stalas', grp: 'Valgomasis', w: 160, d: 90, h: 75, model: 'dining', seats: 6, sym: 'dining', price: 'BAL-04', mult: 1.2, colors: WOOD, kw: 'didinamas' });
  // Virtuvė
  it('kit-island-seat', { name: 'Sala su baro zona', grp: 'Virtuvė', w: 240, d: 120, h: 92, model: 'islandSeat', sym: 'island', price: 'VIR-04', mult: 1.25, colors: KFRONT, sockets: 2, worktop: true });
  it('kit-island-small', { name: 'Maža virtuvės sala', grp: 'Virtuvė', w: 120, d: 80, h: 92, model: 'island', sym: 'island', price: 'VIR-04', mult: 0.6, colors: KFRONT, sockets: 1, worktop: true });
  it('kit-corner', { name: 'Kampinė (L) virtuvė', grp: 'Virtuvė', w: 300, d: 240, h: 230, model: 'kitchenL', sym: 'kitchenL', price: 'VIR-01', mult: 5.1, colors: KFRONT, sockets: 5, wall: true, worktop: true, kw: 'kampine' });
  it('kit-upper', { name: 'Viršutinės spintelės', grp: 'Virtuvė', w: 180, d: 35, h: 72, z: 145, model: 'kitchenUpper', sym: 'thin', price: 'VIR-01', mult: 0.4, perM: true, colors: KFRONT, wall: true });
  it('fridge-side', { name: 'Dvidurinis šaldytuvas', grp: 'Virtuvė', w: 92, d: 72, h: 180, model: 'fridge', sym: 'fridge', price: 'VIR-03', mult: 0.45, sockets: 1, colors: [['#d9dadb', 'Nerūdijantis plienas'], ['#1d1e20', 'Juodas']], wall: true });
  it('wine-cooler', { name: 'Vyno šaldytuvas', grp: 'Virtuvė', w: 60, d: 57, h: 82, model: 'fridge', sym: 'fridge', price: 'VIR-21', sockets: 1, colors: [['#1d1e20', 'Juodas'], ['#d9dadb', 'Plienas']], wall: true });
  it('kit-corner-unit', { name: 'Kampinė virtuvės spintelė (su viršutine)', grp: 'Virtuvė', w: 92, d: 92, h: 230, model: 'kitchenCorner', sym: 'kitchenCorner', price: 'VIR-01', mult: 1.6, perM: true, colors: KFRONT, wall: true, worktop: true, kw: 'kampas karuselė' });
  it('kit-corner-unit-low', { name: 'Kampinė apatinė virtuvės spintelė', grp: 'Virtuvė', w: 92, d: 92, h: 92, model: 'kitchenCornerLow', sym: 'kitchenCorner', price: 'VIR-01', mult: 1, perM: true, colors: KFRONT, wall: true, worktop: true, kw: 'kampas karuselė' });
  // Dekoras
  const ART = [['#c56b4a', 'Terakota'], ['#3e4a5c', 'Mėlyni tonai'], ['#6f7d5c', 'Žalsvi tonai'], ['#d9b26a', 'Ochra'], ['#2d2e30', 'Grafika']];
  const LINEN = [['#e9e4da', 'Lino'], ['#d8d0c4', 'Smėlio'], ['#8c8f94', 'Pilkos'], ['#3e4a5c', 'Tamsiai mėlynos'], ['#6f7d5c', 'Alyvuogių'], ['#f4f2ee', 'Baltos']];
  it('plant-small', { name: 'Mažas augalas vazone', grp: 'Dekoras', w: 35, d: 35, h: 70, model: 'plant', sym: 'plant', price: 'BAL-28', mult: 0.6, kw: 'gėlė' });
  it('art', { name: 'Paveikslas', grp: 'Dekoras', w: 80, d: 4, h: 60, z: 135, model: 'art', sym: 'thin', price: 'BAL-41', colors: ART, wall: true, kw: 'plakatas nuotrauka' });
  it('art-wide', { name: 'Platus paveikslas', grp: 'Dekoras', w: 140, d: 4, h: 70, z: 130, model: 'art', sym: 'thin', price: 'BAL-41', mult: 1.8, colors: ART, wall: true, kw: 'plakatas drobė' });
  it('art-set', { name: 'Rėmelių kompozicija', grp: 'Dekoras', w: 120, d: 4, h: 60, z: 135, model: 'artSet', sym: 'thin', price: 'BAL-41', mult: 2, colors: ART, wall: true, kw: 'nuotraukos galerija' });
  it('curtain', { name: 'Užuolaidos su karnizu', grp: 'Dekoras', w: 200, d: 12, h: 245, model: 'curtain', sym: 'curtain', price: 'BAL-42', perM: true, colors: LINEN, wall: true, kw: 'langas tiulis' });
  it('mirror-floor', { name: 'Pastatomas veidrodis', grp: 'Dekoras', w: 60, d: 30, h: 175, model: 'mirrorFloor', sym: 'thin', price: 'BAL-43', colors: [['#2b2b2c', 'Juodas rėmas'], ['#c9a27a', 'Ąžuolo rėmas'], ['#d9b26a', 'Žalvario rėmas']], wall: true });
  it('shelf-deco', { name: 'Sieninė lentyna su knygomis', grp: 'Dekoras', w: 100, d: 22, h: 40, z: 140, model: 'shelfDeco', sym: 'thin', price: 'BAL-44', colors: WOOD, wall: true, kw: 'knygos dekoras' });
  it('rug-runner', { name: 'Kilimas – takelis', grp: 'Dekoras', w: 80, d: 250, h: 1, model: 'rug', sym: 'rug', price: 'BAL-27', mult: 0.45, colors: FAB, kw: 'koridorius' });
  it('pantry', { name: 'Maisto sandėliuko spinta', grp: 'Virtuvė', w: 60, d: 60, h: 230, model: 'kitchenTall', sym: 'kitchen', price: 'BAL-03', mult: 1.3, perM: true, colors: KFRONT, wall: true });
  // Miegamasis
  it('bed-cont', { name: 'Kontinentinė lova 180×200', grp: 'Miegamasis', w: 190, d: 215, h: 120, model: 'bedCont', sym: 'bed', price: 'BAL-02', mult: 1.7, colors: FAB, sockets: 2, wall: true, kw: 'boxspring' });
  it('bed-canopy', { name: 'Lova su baldakimu 160×200', grp: 'Miegamasis', w: 180, d: 215, h: 210, model: 'bedCanopy', sym: 'bed', price: 'BAL-02', mult: 1.4, colors: WOOD, sockets: 2, wall: true });
  it('dressing-table', { name: 'Tualetinis staliukas', grp: 'Miegamasis', w: 100, d: 45, h: 140, model: 'dressingTable', sym: 'desk', price: 'BAL-35', colors: WOOD, sockets: 1, wall: true, kw: 'kosmetinis veidrodis' });
  it('wardrobe-corner', { name: 'Kampinė spinta', grp: 'Miegamasis', w: 200, d: 200, h: 240, model: 'wardrobeL', sym: 'deskL', price: 'BAL-03', mult: 3.4, colors: WOOD, wall: true });
  it('closet-system', { name: 'Drabužinės lentynų sistema', grp: 'Miegamasis', w: 200, d: 50, h: 230, model: 'closetSystem', sym: 'wardrobe', price: 'BAL-36', perM: true, colors: WOOD, wall: true, kw: 'drabuzine' });
  it('wardrobe-knee', { name: 'Žema spinta pastogei', grp: 'Miegamasis', w: 160, d: 60, h: 110, model: 'wardrobe', sym: 'wardrobe', price: 'BAL-03', perM: true, mult: 0.55, colors: WOOD, wall: true, kw: 'pastogė nuožulna mansarda' });
  it('bed-chest', { name: 'Skrynia lovos gale', grp: 'Miegamasis', w: 120, d: 45, h: 48, model: 'dresser', sym: 'rect', price: 'BAL-10', mult: 0.6, colors: WOOD });
  // Prieškambaris
  it('coat-rack', { name: 'Pastatoma kabykla', grp: 'Prieškambaris', w: 50, d: 50, h: 180, model: 'coatRack', sym: 'circle', price: 'BAL-37', colors: METAL.concat([['#c9a27a', 'Ąžuolas']]) });
  it('shoe-cabinet', { name: 'Batų spintelė', grp: 'Prieškambaris', w: 90, d: 30, h: 110, model: 'dresser', sym: 'rect', price: 'BAL-11', mult: 2, colors: WOOD, wall: true });
  it('hall-hooks', { name: 'Sieninė kabykla su lentyna', grp: 'Prieškambaris', w: 100, d: 30, h: 30, z: 170, model: 'wallShelf', sym: 'thin', price: 'BAL-37', mult: 0.8, colors: WOOD, wall: true });
  // Kabinetas
  it('desk-standing', { name: 'Reguliuojamo aukščio stalas', grp: 'Kabinetas', w: 160, d: 80, h: 75, model: 'desk', sym: 'desk', price: 'BAL-05', mult: 1.8, colors: WOOD, sockets: 3, wall: true });
  it('filing', { name: 'Dokumentų spinta', grp: 'Kabinetas', w: 80, d: 42, h: 200, model: 'wardrobe', sym: 'wardrobe', price: 'BAL-10', mult: 1.2, colors: WOOD, wall: true });
  it('office-sofa', { name: 'Svečių sofa kabinetui', grp: 'Kabinetas', w: 150, d: 80, h: 80, model: 'sofa', sym: 'sofa', price: 'BAL-01', mult: 0.6, colors: FAB });
  // Vaikų kambarys
  it('kids-bed-house', { name: 'Vaikiška lova-namelis', grp: 'Vaikų kambarys', w: 100, d: 210, h: 170, model: 'bedHouse', sym: 'bed', price: 'BAL-23', mult: 1.4, colors: PLAY, sockets: 1, wall: true });
  it('loft-bed', { name: 'Lova-palėpė su darbo stalu', grp: 'Vaikų kambarys', w: 100, d: 210, h: 180, model: 'loftBed', sym: 'bed', price: 'BAL-24', mult: 1.2, colors: PLAY, sockets: 2, wall: true });
  it('toy-box', { name: 'Žaislų dėžė', grp: 'Vaikų kambarys', w: 80, d: 40, h: 45, model: 'dresser', sym: 'rect', price: 'BAL-38', colors: PLAY, wall: true });
  it('play-tent', { name: 'Žaidimų palapinė', grp: 'Vaikų kambarys', w: 120, d: 120, h: 150, model: 'tent', sym: 'tent', price: 'BAL-38', mult: 0.8, colors: PLAY });
  it('kids-table', { name: 'Vaikiškas staliukas su kėdutėmis', grp: 'Vaikų kambarys', w: 80, d: 60, h: 52, model: 'dining', seats: 4, sym: 'dining', price: 'BAL-38', mult: 1.5, colors: PLAY });
  it('changing-table', { name: 'Vystymo komoda', grp: 'Vaikų kambarys', w: 90, d: 50, h: 95, model: 'dresser', sym: 'rect', price: 'BAL-10', mult: 1.1, colors: PLAY, wall: true });
  it('kids-shelf', { name: 'Žemos knygų lentynėlės', grp: 'Vaikų kambarys', w: 120, d: 30, h: 80, model: 'shelf', sym: 'rect', price: 'BAL-22', mult: 0.6, colors: PLAY, wall: true });
  // Vonia
  it('bath-corner', { name: 'Kampinė vonia', grp: 'Vonia', w: 150, d: 150, h: 58, model: 'bathCorner', sym: 'bathCorner', price: 'VON-04', mult: 1.6, wall: true });
  it('shower-walkin', { name: 'Walk-in dušas (be durų)', grp: 'Vonia', w: 140, d: 90, h: 200, model: 'shower', sym: 'shower', price: 'VON-03', mult: 1.1, wall: true });
  it('toilet-floor', { name: 'Pastatomas unitazas', grp: 'Vonia', w: 38, d: 65, h: 78, model: 'toilet', sym: 'toilet', price: 'VON-01', mult: 0.7, wall: true });
  it('bidet', { name: 'Bidė', grp: 'Vonia', w: 38, d: 55, h: 40, model: 'toilet', sym: 'toilet', price: 'VON-21', wall: true });
  it('vanity-tall', { name: 'Aukšta vonios spintelė', grp: 'Vonia', w: 40, d: 35, h: 170, model: 'wardrobe', sym: 'rect', price: 'VON-22', colors: WOOD, wall: true });
  it('washer-column', { name: 'Skalbyklės ir džiovyklės kolona', grp: 'Vonia', w: 65, d: 65, h: 200, model: 'washerColumn', sym: 'washer', price: 'VON-07', mult: 2, sockets: 2, wall: true });
  it('laundry-sink', { name: 'Ūkinė kriauklė', grp: 'Vonia', w: 60, d: 50, h: 85, model: 'vanity', sym: 'sink', price: 'VON-02', mult: 0.6, colors: [['#f2f2ef', 'Balta'], ['#3b3f45', 'Grafito']], wall: true });
  it('bath-shelf', { name: 'Vonios lentyna', grp: 'Vonia', w: 60, d: 25, h: 25, z: 120, model: 'wallShelf', sym: 'thin', price: 'BAL-37', mult: 0.6, colors: WOOD, wall: true });
  // Pirtis
  F['sauna-bench'].grp = 'Pirtis';
  F['sauna-stove'].grp = 'Pirtis';
  it('sauna-bench-l', { name: 'Kampiniai pirties gultai', grp: 'Pirtis', w: 200, d: 200, h: 110, model: 'saunaBenchL', sym: 'deskL', price: 'INZ-08', mult: 0.5 });
  it('cold-plunge', { name: 'Šalto vandens kubilas', grp: 'Pirtis', w: 110, d: 110, h: 100, model: 'hotTub', sym: 'hottub', price: 'APL-41', mult: 0.35 });
  it('sauna-ir', { name: 'Infraraudonųjų spindulių kabina', grp: 'Pirtis', w: 120, d: 100, h: 200, model: 'irCabin', sym: 'rect', price: 'INZ-08', mult: 0.3, sockets: 1 });
  // Sportas
  it('treadmill', { name: 'Bėgimo takelis', grp: 'Sportas', w: 80, d: 180, h: 140, model: 'treadmill', sym: 'treadmill', price: 'BAL-39', sockets: 1 });
  it('ex-bike', { name: 'Treniruoklis dviratis', grp: 'Sportas', w: 55, d: 110, h: 130, model: 'exBike', sym: 'rect', price: 'BAL-39', mult: 0.5, sockets: 1 });
  it('weight-rack', { name: 'Jėgos stovas su štanga', grp: 'Sportas', w: 140, d: 130, h: 220, model: 'weightRack', sym: 'rect', price: 'BAL-39', mult: 0.9 });
  it('yoga-mat', { name: 'Jogos kilimėlis', grp: 'Sportas', w: 65, d: 185, h: 1, model: 'rug', sym: 'rug', price: 'BAL-27', mult: 0.15, colors: [['#6f7d5c', 'Alyvuogių'], ['#3e4a5c', 'Mėlynas'], ['#b0623f', 'Rūdžių'], ['#d8a0a6', 'Rožinis']] });
  it('rowing', { name: 'Irklavimo treniruoklis', grp: 'Sportas', w: 55, d: 220, h: 55, model: 'rowing', sym: 'rect', price: 'BAL-39', mult: 0.8 });
  // Techninė
  it('boiler-gas', { name: 'Dujinis kondensacinis katilas', grp: 'Techninė', w: 45, d: 35, h: 75, z: 110, model: 'boilerWall', sym: 'rect', price: 'INZ-22', sockets: 1, wall: true, kw: 'sildymas' });
  it('water-heater', { name: 'Vandens šildytuvas 200 l', grp: 'Techninė', w: 60, d: 60, h: 160, model: 'waterHeater', sym: 'circle', price: 'INZ-23', sockets: 1, kw: 'boileris' });
  it('buffer-tank', { name: 'Akumuliacinė talpa', grp: 'Techninė', w: 75, d: 75, h: 190, model: 'waterHeater', sym: 'circle', price: 'INZ-23', mult: 1.5 });
  it('water-filter', { name: 'Vandens filtrų sistema', grp: 'Techninė', w: 80, d: 40, h: 140, model: 'waterFilter', sym: 'rect', price: 'INZ-24', wall: true });
  it('elec-panel', { name: 'Elektros skydas', grp: 'Techninė', w: 50, d: 15, h: 80, z: 100, model: 'panelBox', sym: 'thin', price: 'ELE-05', mult: 0.3, wall: true });
  it('net-rack', { name: 'Tinklo (interneto) spinta', grp: 'Techninė', w: 60, d: 45, h: 60, z: 120, model: 'panelBox', sym: 'rect', price: 'ELE-21', sockets: 2, wall: true });
  it('tech-shelf', { name: 'Metalinės lentynos', grp: 'Techninė', w: 120, d: 45, h: 200, model: 'metalShelf', sym: 'rect', price: 'BAL-40', wall: true });
  // Garažas
  it('bikes', { name: 'Dviračiai (2 vnt.)', grp: 'Garažas', w: 70, d: 180, h: 105, model: 'bikes', sym: 'bikes', price: null, colors: [['#1d1e20', 'Juodi'], ['#c43d2e', 'Raudoni'], ['#2f6db5', 'Mėlyni']] });
  it('garage-shelf', { name: 'Garažo lentynos', grp: 'Garažas', w: 180, d: 50, h: 200, model: 'metalShelf', sym: 'rect', price: 'BAL-40', mult: 1.4, wall: true });
  it('tool-wall', { name: 'Įrankių siena', grp: 'Garažas', w: 200, d: 10, h: 120, z: 90, model: 'toolWall', sym: 'thin', price: 'BAL-40', mult: 0.6, wall: true });
  it('ev-charger', { name: 'Elektromobilio įkroviklis', grp: 'Garažas', w: 25, d: 15, h: 40, z: 110, model: 'evCharger', sym: 'thin', price: 'ELE-22', wall: true, kw: 'elektromobilis ikrovimas' });
  it('motorcycle', { name: 'Motociklas', grp: 'Garažas', w: 80, d: 210, h: 115, model: 'bikes', sym: 'bikes', price: null, colors: [['#1d1e20', 'Juodas'], ['#c43d2e', 'Raudonas']] });
  // Elektra
  it('spotlight', { name: 'Įleidžiamas taškinis šviestuvas', grp: 'Elektra', w: 10, d: 10, h: 3, model: 'spot', sym: 'light', price: 'ELE-04', mult: 0.6, ceiling: true });
  it('wall-light', { name: 'Sieninis šviestuvas', grp: 'Elektra', w: 25, d: 12, h: 25, z: 175, model: 'wallLight', sym: 'light', price: 'ELE-04', mult: 0.9, wall: true, colors: [['#111214', 'Juodas'], ['#f2f2ef', 'Baltas'], ['#d9b26a', 'Žalvaris']] });
  it('track-light', { name: 'Bėgelių šviestuvai', grp: 'Elektra', w: 200, d: 8, h: 15, model: 'trackLight', sym: 'light', price: 'ELE-04', mult: 2.5, ceiling: true, colors: [['#111214', 'Juodi'], ['#f2f2ef', 'Balti']] });
  it('smoke', { name: 'Dūmų detektorius', grp: 'Elektra', w: 10, d: 10, h: 4, model: 'smoke', sym: 'smoke', price: 'ELE-23', ceiling: true, kw: 'gaisras saugumas' });
  it('chandelier', { name: 'Sietynas', grp: 'Elektra', w: 70, d: 70, h: 70, model: 'chandelier', sym: 'light', price: 'ELE-04', mult: 3, ceiling: true, colors: [['#d9b26a', 'Žalvaris'], ['#111214', 'Juodas'], ['#e8eaec', 'Chromas']] });
  // Aplinka
  it('hot-tub', { name: 'Kubilas (SPA)', grp: 'Aplinka', w: 220, d: 220, h: 95, model: 'hotTub', sym: 'hottub', price: 'APL-41', outdoor: true, colors: [['#6e4a32', 'Medis'], ['#3b3f45', 'Grafito'], ['#8f8c88', 'Pilkas']], kw: 'dzakuzi' });
  it('greenhouse', { name: 'Šiltnamis', grp: 'Aplinka', w: 300, d: 400, h: 240, model: 'greenhouse', sym: 'greenhouse', price: 'APL-42', perM2: true, outdoor: true });
  it('playground', { name: 'Vaikų žaidimų aikštelė', grp: 'Aplinka', w: 400, d: 350, h: 300, model: 'playground', sym: 'rect', price: 'APL-43', outdoor: true, colors: [['#c9a27a', 'Medis'], ['#8f8c88', 'Pilkas']] });
  it('sandbox', { name: 'Smėlio dėžė', grp: 'Aplinka', w: 200, d: 200, h: 30, model: 'sandbox', sym: 'rect', price: 'APL-43', mult: 0.12, outdoor: true });
  it('bike-shelter', { name: 'Dviračių stoginė', grp: 'Aplinka', w: 250, d: 150, h: 210, model: 'bikeShelter', sym: 'carport', price: 'APL-44', outdoor: true, colors: [['#3b3f45', 'Grafito'], ['#c9a27a', 'Medis']] });
  it('solar-lamp', { name: 'Saulės šviestuvėlis', grp: 'Aplinka', w: 15, d: 15, h: 45, model: 'gardenLamp', sym: 'light', price: 'APL-09', mult: 0.3, outdoor: true });
  it('raised-bed', { name: 'Pakelta daržo lysvė', grp: 'Aplinka', w: 200, d: 100, h: 50, model: 'raisedBed', sym: 'rect', price: 'APL-45', outdoor: true, kw: 'darzas' });
  it('boulder', { name: 'Riedulys', grp: 'Aplinka', w: 120, d: 90, h: 70, model: 'boulder', sym: 'boulder', price: 'APL-46', outdoor: true, kw: 'akmuo' });
  it('birch', { name: 'Beržas', grp: 'Aplinka', w: 300, d: 300, h: 900, model: 'birch', sym: 'tree', price: 'APL-07', outdoor: true });
  it('pine', { name: 'Pušis', grp: 'Aplinka', w: 400, d: 400, h: 1100, model: 'pine', sym: 'tree', price: 'APL-07', mult: 1.4, outdoor: true });
  it('lilac', { name: 'Alyvų krūmas', grp: 'Aplinka', w: 200, d: 200, h: 250, model: 'bush', sym: 'bush', price: 'APL-08', mult: 3, outdoor: true });
  it('pergola', { name: 'Pergolė', grp: 'Aplinka', w: 400, d: 300, h: 260, model: 'pergola', sym: 'pergola', price: 'APL-47', outdoor: true, colors: [['#3b3f45', 'Grafito'], ['#c9a27a', 'Medis'], ['#f2f2ef', 'Balta']] });
  it('firepit', { name: 'Laužavietė', grp: 'Aplinka', w: 120, d: 120, h: 35, model: 'firepit', sym: 'firepit', price: 'APL-48', outdoor: true });
  it('out-sofa', { name: 'Lauko sofa', grp: 'Aplinka', w: 200, d: 85, h: 75, model: 'sofa', sym: 'sofa', price: 'BAL-13', mult: 1.2, outdoor: true, colors: [['#d8d0c4', 'Smėlio'], ['#3b3f45', 'Grafito'], ['#6f7d5c', 'Alyvuogių']] });
  it('parasol', { name: 'Skėtis nuo saulės', grp: 'Aplinka', w: 300, d: 300, h: 250, model: 'parasol', sym: 'parasol', price: 'APL-49', outdoor: true, colors: [['#e9e6df', 'Pieno'], ['#3b3f45', 'Grafito'], ['#b0623f', 'Terakota']] });
  it('rain-tank', { name: 'Lietaus vandens talpa (požeminė)', grp: 'Aplinka', w: 200, d: 120, h: 20, model: 'rainTank', sym: 'rect', price: 'APL-50', outdoor: true });
  it('bins', { name: 'Atliekų konteinerių stoginė', grp: 'Aplinka', w: 200, d: 90, h: 130, model: 'bins', sym: 'rect', price: 'APL-51', outdoor: true });
  it('pond', { name: 'Dekoratyvinis tvenkinys', grp: 'Aplinka', w: 350, d: 250, h: 10, model: 'pond', sym: 'pond', price: 'APL-52', outdoor: true });
  it('doghouse', { name: 'Šuns būda', grp: 'Aplinka', w: 90, d: 110, h: 95, model: 'doghouse', sym: 'rect', price: 'APL-53', outdoor: true, colors: [['#b88a5a', 'Medis'], ['#8f2f24', 'Raudona'], ['#3b3f45', 'Grafito']] });
  it('out-kitchen', { name: 'Lauko virtuvė', grp: 'Aplinka', w: 240, d: 70, h: 92, model: 'kitchenLow', sym: 'kitchen', price: 'APL-54', outdoor: true, colors: [['#3b3f45', 'Grafito'], ['#8f8c88', 'Betonas'], ['#c9a27a', 'Medis']] });
  it('hammock', { name: 'Hamakas su stovu', grp: 'Aplinka', w: 100, d: 350, h: 120, model: 'hammock', sym: 'rect', price: 'APL-16', mult: 0.5, outdoor: true });
  it('barrel-sauna', { name: 'Pirtis-statinė', grp: 'Aplinka', w: 220, d: 400, h: 230, model: 'barrelSauna', sym: 'shed', price: 'APL-55', outdoor: true });
  it('flowerpot-out', { name: 'Didelis lauko vazonas', grp: 'Aplinka', w: 70, d: 70, h: 120, model: 'plant', sym: 'plant', price: 'BAL-28', mult: 2, outdoor: true });

  /* ================= Dydžių šeimos =================
     sizes: [{k, name, w, d, h?, mult}] – kortelė viena, dydis pasirenkamas daikto panelyje. */
  const S = (id, sizes) => { if (F[id]) F[id].sizes = sizes; };
  S('sofa3', [{ k: '2', name: '2 vietų', w: 170, d: 90, mult: 0.75 }, { k: '3', name: '3 vietų', w: 220, d: 95, mult: 1 }, { k: '4', name: '4 vietų', w: 270, d: 100, mult: 1.3 }]);
  S('bed160', [{ k: '140', name: '140×200', w: 155, d: 215, mult: 0.85 }, { k: '160', name: '160×200', w: 175, d: 215, mult: 1 }, { k: '180', name: '180×200', w: 195, d: 215, mult: 1.2 }, { k: '200', name: '200×200', w: 215, d: 215, mult: 1.4 }]);
  S('bed90', [{ k: '80', name: '80×200', w: 90, d: 210, mult: 0.9 }, { k: '90', name: '90×200', w: 100, d: 210, mult: 1 }, { k: '120', name: '120×200', w: 130, d: 210, mult: 1.25 }]);
  S('bed-cont', [{ k: '160', name: '160×200', w: 170, d: 215, mult: 0.85 }, { k: '180', name: '180×200', w: 190, d: 215, mult: 1 }, { k: '200', name: '200×200', w: 210, d: 215, mult: 1.2 }]);
  S('dining6', [{ k: '4', name: '4 vietos', w: 140, d: 85, mult: 0.75 }, { k: '6', name: '6 vietos', w: 190, d: 95, mult: 1 }, { k: '8', name: '8 vietos', w: 250, d: 100, mult: 1.4 }, { k: '10', name: '10 vietų', w: 300, d: 105, mult: 1.8 }]);
  S('dining-round', [{ k: '4', name: '4 vietos, Ø120', w: 120, d: 120, mult: 1 }, { k: '6', name: '6 vietos, Ø150', w: 150, d: 150, mult: 1.3 }]);
  S('wardrobe', [100, 150, 200, 250, 300].map((w) => ({ k: String(w), name: w + ' cm', w, d: 60 })));
  S('wardrobe-slide', [150, 200, 250, 300].map((w) => ({ k: String(w), name: w + ' cm', w, d: 65 })));
  S('kit-base', [180, 240, 300, 360, 420].map((w) => ({ k: String(w), name: (w / 100).toString().replace('.', ',') + ' m', w, d: 62 })));
  S('kit-base-low', [120, 180, 240, 300].map((w) => ({ k: String(w), name: (w / 100).toString().replace('.', ',') + ' m', w, d: 62 })));
  S('kit-island', [{ k: 's', name: '160×90', w: 160, d: 90, mult: 0.8 }, { k: 'm', name: '200×100', w: 200, d: 100, mult: 1 }, { k: 'l', name: '260×110', w: 260, d: 110, mult: 1.3 }]);
  S('shelf', [80, 120, 160, 200].map((w) => ({ k: String(w), name: w + ' cm', w, d: 35, mult: w / 120 })));
  S('wardrobe-knee', [100, 160, 240].map((w) => ({ k: String(w), name: w + ' cm', w, d: 60 })));
  S('rug', [{ k: 's', name: '160×230', w: 160, d: 230, mult: 0.7 }, { k: 'm', name: '200×290', w: 200, d: 290, mult: 1.1 }, { k: 'l', name: '250×350', w: 250, d: 350, mult: 1.6 }, { k: 'r', name: 'Ø200', w: 200, d: 200, mult: 0.9 }]);
  S('car', [{ k: 'city', name: 'Mažas', w: 175, d: 400 }, { k: 'sedan', name: 'Sedanas', w: 185, d: 470 }, { k: 'suv', name: 'Visureigis', w: 200, d: 490, h: 175 }]);
  S('shower', [{ k: '90', name: '90×90', w: 90, d: 90, mult: 0.85 }, { k: '120', name: '120×90', w: 120, d: 90, mult: 1 }, { k: '140', name: '140×90', w: 140, d: 90, mult: 1.1 }, { k: '160', name: '160×90', w: 160, d: 90, mult: 1.2 }]);
  S('bathtub', [{ k: '150', name: '150×70', w: 150, d: 70, mult: 0.9 }, { k: '170', name: '170×75', w: 170, d: 75, mult: 1 }, { k: '180', name: '180×80', w: 180, d: 80, mult: 1.15 }]);
  S('sink', [60, 80, 100, 120].map((w) => ({ k: String(w), name: w + ' cm', w, d: 48, mult: w / 80 })));
  S('desk', [{ k: '120', name: '120×60', w: 120, d: 60, mult: 0.85 }, { k: '140', name: '140×70', w: 140, d: 70, mult: 1 }, { k: '160', name: '160×80', w: 160, d: 80, mult: 1.15 }, { k: '180', name: '180×80', w: 180, d: 80, mult: 1.3 }]);
  S('tv', [{ k: '160', name: '160 cm', w: 160, d: 45, mult: 0.85 }, { k: '200', name: '200 cm', w: 200, d: 45, mult: 1 }, { k: '240', name: '240 cm', w: 240, d: 45, mult: 1.2 }]);
  S('hall-wardrobe', [100, 150, 200].map((w) => ({ k: String(w), name: w + ' cm', w, d: 60, mult: w / 150 })));
  S('radiator', [60, 80, 100, 120, 160].map((w) => ({ k: String(w), name: w + ' cm', w, d: 10, mult: w / 100 })));
  S('hot-tub', [{ k: 'r', name: 'Apvalus Ø200', w: 200, d: 200, mult: 0.85 }, { k: 's', name: 'Kvadratinis 220×220', w: 220, d: 220, mult: 1 }]);
  S('greenhouse', [{ k: 's', name: '2×3 m', w: 200, d: 300 }, { k: 'm', name: '3×4 m', w: 300, d: 400 }, { k: 'l', name: '3×6 m', w: 300, d: 600 }]);
  // seni atskiri dydžiai paslepiami kataloge (šablonai juos vis dar naudoja)
  ['sofa2', 'bed180', 'dining4', 'dining8', 'shower-sq'].forEach((k) => { if (F[k]) F[k].hidden = true; });

  /** Daikto kainos daugiklis su pasirinktu dydžiu. */
  N.itemSize = (o) => { const c = F[o.cat]; return c && c.sizes && o.size ? c.sizes.find((s) => s.k === o.size) || null : null; };
  /** ARCHITEKTURA-v2 E1: vienintelis N.itemMult. Kiti moduliai (kat-import.js – KAT spalvos varianto kaina, kitchen.js – stalviršio ilgis)
      registruoja taisykles N.itemMultRules: (o, m) => m'; jos taikomos eilės tvarka po dydžio daugiklio. */
  N.itemMultRules = N.itemMultRules || [];
  N.itemMult = (o) => {
    const c = F[o.cat] || {}; const s = N.itemSize(o);
    let m = (c.mult || 1) * (s && s.mult != null ? s.mult : 1);
    for (const r of N.itemMultRules) m = r(o, m);
    return m;
  };
  N.itemName = (o) => { const c = F[o.cat] || {}; const s = N.itemSize(o); return (c.name || '') + (s ? ' – ' + s.name : ''); };

  /* ================= Populiarumas ================= */
  const POP = ['sofa3', 'sofaL', 'bed160', 'dining6', 'kit-base', 'wardrobe', 'coffee', 'tv', 'armchair', 'kit-island', 'fridge', 'nightstand', 'desk', 'sink', 'toilet', 'shower', 'bathtub', 'washer', 'rug', 'plant', 'chair', 'bed90', 'shelf', 'hall-wardrobe', 'ceiling-light', 'pendant', 'car', 'tree', 'hedge', 'out-table', 'lounger', 'grill', 'hot-tub', 'radiator'];
  POP.forEach((k, i) => { if (F[k]) F[k].pop = POP.length - i; });
  N.ITEM_GROUPS = ['Svetainė', 'Valgomasis', 'Virtuvė', 'Miegamasis', 'Prieškambaris', 'Kabinetas', 'Vaikų kambarys', 'Vonia', 'Pirtis', 'Sportas', 'Techninė', 'Garažas', 'Laiptai', 'Šviestuvai', 'Elektra', 'Dekoras', 'Aplinka'];

  /* ================= Paieška ================= */
  const strip = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const ENDS = ['iuose', 'iuje', 'ams', 'ims', 'oms', 'ems', 'ais', 'iai', 'ius', 'iui', 'iu', 'ys', 'as', 'is', 'us', 'os', 'es', 'ai', 'ei', 'ui', 'a', 'e', 'i', 'o', 'u', 'y'];
  const stem = (w) => { w = strip(w); for (const e of ENDS) if (w.length - e.length >= 3 && w.endsWith(e)) return w.slice(0, -e.length); return w; };
  const words = (s) => strip(s).split(/[^a-z0-9]+/).filter(Boolean).map(stem);
  const IDX = new Map();
  N.itemMatches = (itm, q) => {
    const qs = words(q);
    if (!qs.length) return true;
    let ws = IDX.get(itm.id);
    if (!ws) { ws = words([itm.name, itm.grp, itm.kw || ''].join(' ')); IDX.set(itm.id, ws); }
    return qs.every((x) => ws.some((w) => w.startsWith(x) || (x.length >= 4 && w.length >= 3 && x.startsWith(w))));
  };
})();
