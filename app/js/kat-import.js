/* Baldų ir medžiagų katalogas su LT kainomis (KAT-…): duomenys iš kat-data.js prijungiami prie mūsų katalogo.
   – Baldai ir įranga → N.ITEMS (spalvų variantai – vienas daiktas su spalvomis; kiekvienas variantas turi savo KAT ID).
   – Grindys, sienų dangos, plytelės, stalviršiai → N.MAT; durys → N.DOOR_TYPES; rankenos → N.HANDLES;
     langai → N.WIN_FRAMES (tikslus dydis – tikslia KAT kaina); grindjuostės → patalpos pasirinkimas.
   – Kaina: N.PRICES['KAT-…'] (m – katalogo kaina su PVM; darbas d – iš artimiausios mūsų kainų pozicijos, kur montuojama).
   KAT ID – pastovūs raktai: išsaugotuose projektuose daiktas saugomas kaip cat = pirmojo varianto KAT ID.
   Kraunamas po prices.js. Lentelės tekstas – tik duomenys. */
(function () {
  const N = (window.N = window.N || {});
  const D = window.KAT_DATA;
  if (!D || !N.ITEMS || !N.MAT || !N.PRICES) return;
  const F = N.ITEMS, M = N.MAT, P = N.PRICES;
  const C = D.cols;
  const rows = D.rows.map((a) => { const o = {}; C.forEach((k, i) => (o[k] = a[i])); return o; });
  // S5: papildymas iš lapų „Produktų šeimos“ ir „Apdaila“ (data/catalog/kat-papildymas.json → kat-data-extra.js): tikros prekės su kaina ir šaltiniu
  const X = window.KAT_DATA_EXTRA;
  if (X && Array.isArray(X.rows)) X.rows.forEach((a) => { const o = {}; X.cols.forEach((k, i) => (o[k] = a[i])); if (!rows.some((r) => r.id === o.id)) rows.push(o); });
  const byId = {};
  rows.forEach((r) => (byId[r.id] = r));
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const low = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
  const UNIT = { 'vnt.': 'vnt', 'm²': 'm²', m: 'm', l: 'l', 'kompl.': 'kompl.' };
  const PAINT_COATS = 2, PAINT_COVER = 10; // m²/l vienam sluoksniui (lentelėje 7–12 m²/l)

  /* ---------- Spalvų variantai: pavadinimas be paskutinės dalies po kablelio, jei ji – spalva ---------- */
  function baseName(r) {
    const i = r.name.lastIndexOf(',');
    if (i < 0) return r.name;
    const suf = r.name.slice(i + 1).trim().toLowerCase(), col = String(r.color || '').trim().toLowerCase();
    if (col && (suf === col || suf.startsWith(col + ' ') || suf.startsWith(col + '('))) return r.name.slice(0, i).trim();
    return r.name;
  }
  const pre = (r) => r.id.slice(4, 7);

  /* ---------- Kainos ---------- */
  function setPrice(r, o = {}) {
    P[r.id] = {
      m: o.m != null ? o.m : r.price, d: o.d || 0, h: o.h || 0, u: o.u || UNIT[r.unit] || r.unit,
      name: o.name || r.name, src: 'kat', checked: r.status === 'Patikrinta',
      status: r.status, source: r.src, date: r.date, range: r.range, kat: r.price, katUnit: r.unit,
    };
  }
  /** Nuorodos į parduotuves (catalog-variants.js N.shopLinks) – tik jei šaltinyje nurodyta žinoma LT parduotuvė. */
  const shopHTML = (inf, r) => {
    const L = r && r.url ? [{ label: 'Parduotuvėje', url: r.url }] : N.shopLinks && r ? N.shopLinks(r.src, r.name, r.note) : [];
    return L.length ? `<p class="mu kat-shops">${L.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)} ↗</a>`).join(' · ')}</p>` : '';
  };
  const labour = (id) => { const p = P[id]; return p ? { d: p.d, h: p.h } : { d: 0, h: 0 }; };

  const map = {}; // KAT ID → { kind, ref }
  const mark = (r, kind, ref) => (map[r.id] = { kind, ref });

  /* ================= Baldai ir įranga ================= */
  const GRP = { SVE: 'Svetainė', VAL: 'Valgomasis', MIE: 'Miegamasis', VAI: 'Vaikų kambarys', DRB: 'Kabinetas', PRK: 'Prieškambaris', VIR: 'Virtuvė', SKL: 'Vonia', VON: 'Vonia', SVS: 'Elektra', LAU: 'Aplinka', DEK: 'Dekoras' };
  const KLOW = { t: 'kit-base-low', model: 'katKitLow', fx: 'none', h: 92, worktop: true };
  // [prefiksas, pavadinimo šablonas, mūsų daiktas arba modelis ir pakeitimai]
  const RULES = [
    ['SVE', /^Sofa 2/, { t: 'sofa2' }], ['SVE', /^Sofa 3 vietų lova/, { t: 'sofa-bed' }], ['SVE', /^Sofa 3/, { t: 'sofa3' }],
    ['SVE', /\(L\)/, { t: 'sofaL' }], ['SVE', /\(U\)/, { t: 'sofaU' }],
    ['SVE', /^Fotelis su pakoja/, { t: 'armchair-lounge' }], ['SVE', /^Fotelis/, { t: 'armchair' }], ['SVE', /^Pufas/, { t: 'pouf' }],
    ['SVE', /staliukas stačiakampis/, { t: 'coffee' }], ['SVE', /staliukas apvalus/, { t: 'coffee-round' }],
    ['SVE', /^TV spintelė/, { t: 'tv' }], ['SVE', /^Knygų lentyna/, { t: 'shelf' }], ['SVE', /^Lentyna žema/, { t: 'sideboard' }], ['SVE', /^Vitrina/, { t: 'china-cabinet' }],
    ['VAL', /^Valgomojo stalas 4/, { t: 'dining4' }], ['VAL', /^Valgomojo stalas 6/, { t: 'dining6' }], ['VAL', /^Valgomojo stalas 8/, { t: 'dining8' }],
    ['VAL', /^Išskleidžiamas/, { t: 'dining-ext' }], ['VAL', /^Apvalus stalas/, { t: 'dining-round' }], ['VAL', /^Baro kėdė/, { t: 'stool', grp: 'Virtuvė' }], ['VAL', /^Kėdė/, { t: 'chair' }],
    ['MIE', /lova.*\b90×200/i, { t: 'bed90' }], ['MIE', /lova.*\b120×200/i, { t: 'bed90' }], ['MIE', /lova/i, { t: 'bed160' }],
    ['MIE', /^Čiužinys/, { model: 'katMattress', sym: 'bed', wall: false }],
    ['MIE', /^Naktinė/, { t: 'nightstand' }], ['MIE', /^Komoda/, { t: 'dresser' }],
    ['MIE', /stumdomomis/, { t: 'wardrobe-slide' }], ['MIE', /^Įmontuojama spinta/, { t: 'wardrobe', perM: true }], ['MIE', /^Drabužinė/, { t: 'wardrobe' }],
    ['MIE', /^Tualetinis/, { t: 'dressing-table' }],
    ['VAI', /^Dviaukštė/, { t: 'bunk' }], ['VAI', /^Kūdikio/, { t: 'crib' }], ['VAI', /lova/i, { t: 'bed90' }], ['VAI', /stalas/, { t: 'desk' }],
    ['VAI', /lentyna/, { t: 'kids-shelf' }], ['VAI', /drabužinė/, { t: 'wardrobe' }], ['VAI', /^Vystymo/, { t: 'changing-table' }],
    ['DRB', /kampinis/, { t: 'desk-corner' }], ['DRB', /^Reguliuojamo/, { t: 'desk-standing' }], ['DRB', /^Darbo stalas/, { t: 'desk' }],
    ['DRB', /^Biuro kėdė/, { t: 'office-chair' }], ['DRB', /^Dokumentų spintelė/, { t: 'nightstand' }], ['DRB', /^Knygų spinta/, { t: 'filing' }],
    ['PRK', /^Batų spintelė/, { t: 'shoe-cabinet' }], ['PRK', /^Batų suolelis/, { t: 'shoe-bench' }], ['PRK', /kabykla/, { t: 'coat-rack' }],
    ['PRK', /^Veidrodis/, { t: 'hall-mirror' }], ['PRK', /spinta|komplektas/, { t: 'hall-wardrobe' }],
    ['VIR', /^Plautuvės spintelė/, Object.assign({}, KLOW, { fx: 'sink' })],
    ['VIR', /karuselė/, { t: 'kit-corner-unit-low', square: true, h: 92 }],
    ['VIR', /^(Apatinė|Stalčių|Kampinė apatinė|Orkaitės) spintelė|^Indaplovės fasadas|^Indaplovė integruojama/, KLOW],
    ['VIR', /^Viršutinė/, { t: 'kit-upper' }],
    ['VIR', /šaldytuvui|^Šaldytuvas integruojamas/, { t: 'pantry', sockets: 1 }], ['VIR', /^Aukšta/, { t: 'pantry' }],
    ['VIR', /side-by-side/, { t: 'fridge-side' }], ['VIR', /^Šaldytuvas/, { t: 'fridge' }],
    ['VIR', /^Kaitlentė su integruotu/, { model: 'katHob', sym: 'rect', z: 92, hood: true, sockets: 1 }], ['VIR', /^Kaitlentė/, { model: 'katHob', sym: 'rect', z: 92, sockets: 1 }],
    ['VIR', /^Orkaitė kompaktinė|^Mikrobangų/, { model: 'katOven', sym: 'rect', z: 100, wall: true, sockets: 1 }], ['VIR', /^Orkaitė/, { model: 'katOven', sym: 'rect', z: 10, wall: true, sockets: 1 }],
    ['VIR', /^Gartraukis įmontuojamas/, { model: 'katHood', hood: 'built', sym: 'thin', z: 150, wall: true }],
    ['VIR', /^Gartraukis salos/, { model: 'katHood', hood: 'island', sym: 'rect', z: 150 }], ['VIR', /^Gartraukis/, { model: 'katHood', hood: 'wall', sym: 'thin', z: 150, wall: true }],
    ['VIR', /^Plautuvė/, { model: 'katSink', sym: 'sink', z: 92 }], ['VIR', /maišytuvas/, { model: 'katTap', sym: 'circle', z: 92 }],
    ['SKL', /^Skalbimo/, { t: 'washer' }], ['SKL', /^Džiovyklė/, { t: 'dryer' }],
    ['VON', /rėmas su bakeliu/, { model: 'katBox', kshape: 'panel', sym: 'thin', wall: true }], ['VON', /^Unitazas pastatomas/, { t: 'toilet-floor' }],
    ['VON', /^Unitazas|^Pakabinamo unitazo/, { t: 'toilet' }], ['VON', /^Bidė/, { t: 'bidet' }],
    ['VON', /^Praustuvo spintelė/, { t: 'sink', z: 30 }], ['VON', /^(Dvigubas )?[Pp]raustuvas \d/, { model: 'katBasin', sym: 'sink', wall: true, zTop: 85 }],
    ['VON', /^Vonia kampinė/, { t: 'bath-corner' }], ['VON', /^Vonia laisvai/, { t: 'bath-free' }], ['VON', /^Vonia/, { t: 'bathtub' }],
    ['VON', /padėklas/, { model: 'katTray', sym: 'shower', wall: true }], ['VON', /^Dušo kabina/, { t: 'shower-sq' }],
    ['VON', /^Walk-in/, { model: 'katGlass', sym: 'thin', wall: false }], ['VON', /latakas/, { model: 'katDrain', sym: 'thin' }],
    ['VON', /^Potinkinė dušo/, { model: 'katShower', conceal: true, sym: 'thin', wall: true }], ['VON', /^Dušo sistema/, { model: 'katShower', sym: 'thin', wall: true }],
    ['VON', /^Praustuvo maišytuvas/, { model: 'katTap', sym: 'circle', z: 85, wall: true }], ['VON', /^Vonios maišytuvas/, { model: 'katTap', sym: 'circle', z: 60, wall: true }],
    ['VON', /^Gyvatukas elektrinis/, { t: 'towel' }], ['VON', /^Gyvatukas/, { t: 'towel', sockets: 0 }],
    ['VON', /^Veidrodis/, { t: 'mirror' }], ['VON', /^Veidrodinė/, { model: 'katMirrorCab', sym: 'thin', wall: true, z: 120, sockets: 1 }],
    ['VON', /^Pisuaras/, { model: 'katUrinal', sym: 'toilet', wall: true, z: 50 }],
    ['SVS', /^Lubinis|^Vonios šviestuvas/, { t: 'ceiling-light' }], ['SVS', /^Pakabinamas/, { t: 'pendant' }], ['SVS', /taškinis/, { t: 'spotlight' }],
    ['SVS', /^Lauko sieninis/, { t: 'wall-light', z: 200 }], ['SVS', /^Sieninis/, { t: 'wall-light' }], ['SVS', /^Toršeras/, { t: 'lamp-floor' }], ['SVS', /^Stalinis/, { t: 'lamp-table' }],
    ['SVS', /^LED juosta/, { model: 'katStrip', sym: 'thin', wall: true, z: 140, perM: true, light: true }],
    ['LAU', /stalas/, { t: 'out-table', model: 'table', sym: 'rect', seats: 0 }], ['LAU', /kėdė/, { t: 'chair', outdoor: true, grp: 'Aplinka' }],
    ['LAU', /poilsio komplektas/, { t: 'out-sofa' }], ['LAU', /^Gultas/, { t: 'lounger' }], ['LAU', /^Skėtis/, { t: 'parasol' }], ['LAU', /^Grilis/, { t: 'grill' }],
    ['LAU', /^Pergolė/, { t: 'pergola' }], ['LAU', /sandėliukas/, { t: 'shed' }], ['LAU', /smėlio/, { t: 'sandbox' }],
    ['LAU', /^Kompostinė/, { model: 'katBox', sym: 'rect', outdoor: true }],
    ['SVS', /pakabinamas|sietynas/i, { t: 'pendant' }],
    ['SVE', /sofa 3 vietų/i, { t: 'sofa3' }], ['SVE', /fotelis/i, { t: 'armchair' }], ['SVE', /lentyna/i, { t: 'shelf' }], ['SVE', /kavos staliukas/i, { t: 'coffee' }],
    ['VAL', /stalas 6/i, { t: 'dining6' }], ['VAL', /kėdė/i, { t: 'chair' }],
    ['VIR', /^Virtuvės baldai/, { t: 'kit-base', perM: true }],
    ['DEK', /užuolaidos/i, { t: 'curtain', perM: false }], ['DEK', /^Karnizas/, { model: 'katStrip', sym: 'thin', wall: true, z: 250, light: false }],
    ['DEK', /kilimas/i, { t: 'rug' }], ['DEK', /augalas/i, { t: 'plant-big' }],
  ];
  const COPY = ['model', 'sym', 'grp', 'wall', 'z', 'ceiling', 'outdoor', 'seats', 'sockets', 'worktop', 'kw'];

  function itemRule(r, base) {
    for (const [px, re, spec] of RULES) if (px === pre(r) && re.test(base)) return spec;
    return null;
  }
  const isMaterial = (r) => ['GRD', 'SNA'].includes(pre(r)) || (pre(r) === 'VIR' && (r.sub === 'Stalviršiai' || r.sub === 'Sienelės'));
  const isDoorish = (r) => pre(r) === 'DUR';
  const isWindow = (r) => pre(r) === 'LAN';

  // grupavimas: tas pats prefiksas, pavadinimas be spalvos ir matmenys
  const groups = new Map();
  rows.filter((r) => !isMaterial(r) && !isDoorish(r) && !isWindow(r)).forEach((r) => {
    const base = baseName(r);
    const key = pre(r) + '|' + base + '|' + [r.w, r.d, r.h].join('x');
    if (!groups.has(key)) groups.set(key, { base, rows: [] });
    groups.get(key).rows.push(r);
  });
  const unmapped = [];
  for (const { base, rows: vs } of groups.values()) {
    const r0 = vs[0];
    const spec = itemRule(r0, base);
    if (!spec) { vs.forEach((r) => unmapped.push(r.id)); continue; }
    const T = (spec.t && F[spec.t]) || {};
    const def = { id: r0.id, mult: 1, colors: null, sockets: 0 };
    COPY.forEach((k) => { if (T[k] !== undefined) def[k] = T[k]; });
    Object.keys(spec).forEach((k) => { if (!['t', 'square', 'zTop'].includes(k)) def[k] = spec[k]; });
    def.name = base;
    def.grp = spec.grp || GRP[pre(r0)] || T.grp || 'Svetainė';
    def.w = Math.round(r0.w / 10 * 10) / 10; def.d = Math.max(1, Math.round(r0.d / 10 * 10) / 10);
    if (!spec.h) def.h = Math.max(1, Math.round(r0.h / 10 * 10) / 10);
    if (spec.square) def.d = def.w;
    if (spec.zTop) def.z = Math.max(0, spec.zTop - def.h);
    if (T.price === 'ELE-04') def.light = true; // šviestuvas: patalpa laikoma apšviesta
    def.price = r0.id;
    def.colors = vs.map((r) => [r.hex || '#cccccc', cap(r.color || '')]);
    def.kat = { base: r0.price, vars: vs.map((r) => ({ id: r.id, hex: r.hex, color: r.color, price: r.price })) };
    def.kw = ((def.kw || '') + ' kat ' + vs.map((r) => r.id + ' ' + r.mat).join(' ')).trim();
    F[def.id] = def;
    vs.forEach((r) => { setPrice(r, { u: def.perM ? 'm' : 'vnt', name: r.name }); mark(r, 'item', def.id); });
  }

  /* ================= Medžiagos ================= */
  const pick = (group, re, fb) => N.matsOf(group).find((m) => re.test(m.name) || re.test(m.id)) || M[fb] || {};
  const MATR = [
    // [prefiksas, pogrupio / pavadinimo šablonas, grupė, šablonas, darbo kaina]
    ['GRD', /^Laminatas/, 'floor', () => pick('floor', /^fl-lam-oak$/), 'GRI-03'],
    ['GRD', /akmuo/, 'floor', () => M['fl-vinyl-stone'], 'GRI-04'],
    ['GRD', /^Vinilinės/, 'floor', () => M['fl-vinyl-oak'], 'GRI-04'],
    ['GRD', /^Parketlentė/, 'floor', () => M['fl-oak-natural'], 'GRI-05'],
    ['GRD', /^Eglutės/, 'floor', () => M['fl-vinyl-herring'] || M['fl-lam-herring'], 'GRI-04'],
    ['GRD', /^Terasinės/, 'out', () => M['out-slabs'], 'APL-03'],
    ['GRD', /marmuro/, 'floor', () => M['fl-tile-marble'], 'GRI-07'],
    ['GRD', /medžio imitacija/, 'floor', () => Object.assign({}, M['fl-tile-grey'], { tex: 'wood' }), 'GRI-07'],
    ['GRD', /^Akmens masės/, 'floor', () => M['fl-tile-grey'], 'GRI-07'],
    ['GRD', /^Teraco|^Travertino/, 'floor', () => M['fl-tile-marble'] || M['fl-tile-grey'], 'GRI-07'],
    ['GRD', /parketas eglute/i, 'floor', () => M['fl-vinyl-herring'] || M['fl-lam-herring'], 'GRI-05'],
    ['GRD', /^Mikrocementas/, 'floor', () => M['fl-micro-light'], null],
    ['GRD', /^Epoksidinės/, 'floor', () => M['fl-epoxy-grey'], null],
    ['SNA', /dažai/i, 'wall', () => M['paint-white'], 'SAP-02'],
    ['SNA', /^Keraminės|^Mozaika|metro/, 'tile', () => M['tile-white-big'], 'SAP-04'],
    ['SNA', /tapetai/, 'wall', () => M['wp-linen'], 'SAP-03'],
    ['SNA', /tinkas/, 'wall', () => M['deco-concrete'], 'SAP-05'],
    ['SNA', /lamelės/, 'wall', () => M['acoustic-oak'], 'SAP-08'],
    ['SNA', /plyta/, 'wall', () => M['clinker-red'], 'SAP-07'],
    ['VIR', /^Stalviršis/, 'worktop', null, 'VIR-02'],
    ['VIR', /sienelė/, 'tile', () => M['tile-white-big'], 'SAP-04'],
  ];
  const WT_TEX = [[/marmur/, 'marble'], [/ąžuol/, 'wood'], [/betono/, 'concrete'], [/kvarcinis/, 'stone'], [/kompaktinis/, 'plaster']];
  rows.filter(isMaterial).forEach((r) => {
    const rule = MATR.find(([px, re]) => px === pre(r) && re.test(r.name));
    if (!rule) return unmapped.push(r.id);
    const [, , group, tpl, lab] = rule;
    const t = (tpl && tpl()) || {};
    const base = baseName(r);
    const m = Object.assign({}, t, { id: r.id, group, color: r.hex || t.color || '#cccccc', price: r.id, mult: 1, kat: { base, color: r.color } });
    delete m.code;
    if (group === 'worktop') m.tex = (WT_TEX.find(([re]) => re.test(r.name)) || [0, 'plaster'])[1];
    const col = cap(r.color);
    m.name = group === 'worktop' ? 'Stalviršis – ' + low(r.name.replace(/^Stalviršis /, '')) : r.name;
    m.short = col + ' · ' + base.replace(/ AC\d\/\d\d/, '').replace(/^Vinilinės grindys SPC 4–5 mm/, 'SPC vinilas').replace(/^Parketlentė ąžuolo/, 'Parketlentė').replace(/^Eglutės raštas vinilas/, 'Eglutė, vinilas')
      .replace(/^(Akmens masės|Keraminės sienų) plytelės/, 'Plytelės').replace(/^Terasinės plytelės 60×60×20 mm/, 'Terasinės 60×60').replace(/^Stalviršis /, '');
    if (group === 'tile' && /metro/.test(r.name)) Object.assign(m, { tex: 'tile', look: 'metro', tile: 15, tileWH: [15, 7.5], lay: 'offset', tileJoint: 2.5 });
    if (group === 'tile' && /Mozaika/.test(r.name)) Object.assign(m, { tex: 'tile', tile: 10 });
    if (/stiklo/.test(r.name)) Object.assign(m, { tex: 'marble' });
    if (/120×60/.test(r.name)) m.tile = 60;
    let o = Object.assign({}, lab ? labour(lab) : {});
    if (/kvarcinis/.test(r.name)) o.d = 0; // kvarcas – su montavimu
    if (r.unit === 'l') {
      // dažai: €/l → €/m² (2 sluoksniai, 10 m²/l); spalva – apytikslis NCS atitikmuo
      const cm = /\((NCS [^)]+)\)/.exec(r.name);
      if (cm) m.code = cm[1];
      m.paint = true;
      m.name = 'Dažai – ' + low(r.color) + (/Plaunami/.test(r.name) ? ' (plaunami)' : ' (visiškai matiniai)');
      m.short = col + (/Plaunami/.test(r.name) ? ' (plaunami)' : '');
      o = Object.assign(o, { m: Math.round((r.price * PAINT_COATS) / PAINT_COVER * 100) / 100, u: 'm²', name: r.name + ' – dažymas 2 sluoksniais' });
    }
    M[r.id] = m;
    setPrice(r, o);
    mark(r, 'mat', r.id);
  });

  /* ================= Durys, rankenos, grindjuostės ================= */
  const doorGroups = new Map();
  rows.filter(isDoorish).forEach((r) => {
    if (r.sub === 'Durų rankenos') {
      N.HANDLES[r.id] = { name: 'Rankena su rozete – ' + low(r.color), add: r.price, price: r.id, kat: true };
      setPrice(r, { u: 'kompl.' });
      return mark(r, 'handle', r.id);
    }
    if (r.sub === 'Grindjuostės') {
      setPrice(r, Object.assign(labour('GRI-09'), { u: 'm', name: 'Grindjuostė MDF 80 mm – ' + low(r.color) }));
      return mark(r, 'skirting', r.id);
    }
    const key = baseName(r).replace(/\s\d{2,3}(?=\s|$)/, '').trim();
    if (!doorGroups.has(key)) doorGroups.set(key, []);
    doorGroups.get(key).push(r);
  });
  for (const [key, vs] of doorGroups) {
    const r0 = vs.find((r) => r.w === 800) || vs[0];
    const style = /stumdomos/i.test(key) ? 'sliding' : /Paslėptos/.test(key) ? 'hidden' : 'flat';
    const lab = style === 'sliding' ? 'DUR-07' : style === 'hidden' ? 'DUR-06' : 'DUR-05';
    const nm = key.replace(/^Vidaus durys /, '').replace(/ durys\b/, '').replace(/ su stakta ir apvadais/, ' (su stakta ir apvadais)');
    N.DOOR_TYPES[r0.id] = { name: 'Vidaus durys – ' + low(nm), price: r0.id, w: r0.w / 10, h: r0.h / 10, style, kat: { base: r0.price, vars: vs.map((r) => ({ id: r.id, w: r.w / 10, hex: r.hex, color: r.color, price: r.price })) } };
    vs.forEach((r) => { setPrice(r, Object.assign(labour(lab), { u: 'kompl.' })); mark(r, 'door', r0.id); });
  }

  /* ================= Langai ================= */
  const win = { B: [], A: [] };
  rows.filter(isWindow).forEach((r) => {
    const k = /A\+\+/.test(r.name) ? 'A' : 'B';
    win[k].push(r);
    setPrice(r, { u: 'vnt' });
    mark(r, 'window', k === 'A' ? 'kat-pvcA' : 'kat-pvc');
  });
  const winStatus = (vs) => (vs.every((r) => r.status !== 'TODO-patikrinti') ? 'Orientacinė' : 'TODO-patikrinti');
  const perM2 = (vs) => vs.reduce((s, r) => s + r.price / ((r.w * r.h) / 1e6), 0) / Math.max(1, vs.length);
  if (win.B.length) {
    P['KAT-LAN-B'] = { m: Math.round(perM2(win.B)), d: 0, h: 0, u: 'm²', name: 'PVC langas (biudžetinis, KAT vidurkis)', src: 'kat', status: winStatus(win.B), source: win.B[0].src, date: win.B[0].date };
    N.WIN_FRAMES['kat-pvc'] = { name: 'PVC biudžetinis (pagal kainyną)', price: 'KAT-LAN-B', kat: 'B' };
  }
  if (win.A.length) {
    P['KAT-LAN-A'] = { m: Math.round(perM2(win.A)), d: 0, h: 0, u: 'm²', name: 'PVC langas A++ (3 stiklai, KAT vidurkis)', src: 'kat', status: winStatus(win.A), source: win.A[0].src, date: win.A[0].date };
    N.WIN_FRAMES['kat-pvcA'] = { name: 'PVC A++, 3 stiklai (pagal kainyną)', price: 'KAT-LAN-A', kat: 'A' };
  }

  /* ================= Pagalbinės ================= */
  const hexDist = (a, b) => {
    const h = (x) => { x = String(x || '#000').replace('#', ''); const n = parseInt(x.length === 3 ? x.split('').map((c) => c + c).join('') : x, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const p = h(a), q = h(b);
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  };
  /** Pasirinktas KAT variantas (pagal spalvą; durims – pagal plotį ir spalvą). */
  function variant(def, o) {
    if (!def || !def.kat || !def.kat.vars) return null;
    const vs = def.kat.vars;
    let best = vs[0], bd = Infinity;
    for (const v of vs) {
      const d = (v.w != null && o.w ? Math.abs(v.w - o.w) * 1e5 : 0) + (o.color ? hexDist(v.hex, o.color) : vs.indexOf(v));
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  const baseName2 = N.itemName;
  // KAT spalvos varianto kaina – taisyklė vieninteliam N.itemMult (catalog-plus.js; ARCHITEKTURA-v2 E1)
  (N.itemMultRules = N.itemMultRules || []).push((o, m) => {
    const c = F[o.cat];
    if (!c || !c.kat) return m;
    const v = variant(c, o);
    return v && c.kat.base ? (m * v.price) / c.kat.base : m;
  });
  N.itemName = (o) => {
    const c = F[o.cat], nm = baseName2 ? baseName2(o) : (c && c.name) || '';
    if (!c || !c.kat || c.kat.vars.length < 2) return nm;
    const v = variant(c, o);
    return v ? nm + ', ' + low(v.color) : nm;
  };
  const info = (id) => {
    const r = byId[id];
    if (!r) return null;
    return { id, price: r.price, unit: r.unit, status: r.status, src: r.src, date: r.date, range: r.range, note: r.note, name: r.name, todo: r.status !== 'Orientacinė' && r.status !== 'Patikrinta' };
  };
  /** Tikslus KAT langas, jei lango dydis ir profilis sutampa su katalogo eilute. */
  N.katWindow = (o) => {
    const fr = N.WIN_FRAMES[o.frame];
    if (!fr || !fr.kat) return null;
    const r = win[fr.kat].find((x) => Math.abs(x.w / 10 - o.w) <= 1 && Math.abs(x.h / 10 - o.h) <= 1);
    return r ? { id: r.id, name: r.name } : null;
  };
  /** Patalpos grindjuostės (KAT) arba null – tada įprasta GRI-09. */
  N.katSkirting = (r) => (r && r.skirt && P[r.skirt] && map[r.skirt] && map[r.skirt].kind === 'skirting' ? { id: r.skirt, name: P[r.skirt].name } : null);
  const SKIRT = rows.filter((r) => map[r.id] && map[r.id].kind === 'skirting');

  /** Kortelės ženklelis: „Orientacinė“ (yra šaltinis ir data) arba „TODO-patikrinti“. */
  const stTxt = (s) => (/^TODO/i.test(s || '') ? 'prielaida – tikslinama' : s); // vartotojui – be kūrėjų žymų (CLAUDE.md)
  const badge = (inf) => (!inf ? '' : inf.todo ? '<i class="kat-b todo" title="Kaina – rinkos įvertis, dar nepatikrinta">prielaida – tikslinama</i>' : `<i class="kat-b ok" title="${esc(stTxt(inf.status))}">${esc(stTxt(inf.status))}</i>`);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const srcLine = (inf) => (!inf ? '' : inf.src ? `${inf.src}${inf.date ? ' · ' + inf.date : ''}` : 'šaltinis nenurodytas');

  N.KAT = {
    rows, byId, map, unmapped, info, variant, badge,
    /** Statistika ataskaitai ir testams. */
    stats() {
      const by = {};
      Object.values(map).forEach((x) => (by[x.kind] = (by[x.kind] || 0) + 1));
      return { rows: rows.length, mapped: Object.keys(map).length, unmapped: unmapped.length, byKind: by, items: Object.values(F).filter((d) => d.kat).length };
    },
    /** Kortelės papildinys katalogo sąraše. */
    cardExtra(def) {
      if (!def || !def.kat) return '';
      const inf = info(def.id);
      return badge(inf);
    },
    cardTitle(def) {
      if (!def || !def.kat) return '';
      const inf = info(def.id);
      if (!(document.body && document.body.classList.contains('v-builder'))) return inf.src ? ` · ${srcLine(inf)}` : ''; // paprastoje versijoje – be kodų ir būsenų
      return ` · ${def.id} · ${stTxt(inf.status)} · ${srcLine(inf)}${inf.range ? ' · intervalas ' + inf.range + ' €' : ''}`;
    },
    /** Daikto skydelio blokas (paprastam vartotojui): kaina ir, jei yra, parduotuvė su data ir nuoroda. Jokių vidinių kodų. */
    itemBlock(o, c) {
      if (!c || !c.kat) return '';
      const v = variant(c, o) || c.kat.vars[0], inf = info(v.id), r = byId[v.id];
      const real = !!(inf && inf.src && inf.date);
      return `<div class="kat-info"><p><b>${N.fmtT(inf.price)}${c.perM ? '/m' : ''}</b> su PVM${inf.todo ? ' · <i class="kat-b todo">prielaida – tikslinama</i>' : ''}</p>${real ? `<p class="mu">${esc(inf.src)} · ${esc(inf.date)}</p>` : ''}${shopHTML(inf, r)}</div>`;
    },
    /** Grindjuosčių pasirinkimas apdailos skydelyje. */
    skirtBlock(r) {
      if (!SKIRT.length) return '';
      const cur = r.skirt || '';
      return `<div><h2>Grindjuostės</h2><div class="cols"><button class="col cu-none${!cur ? ' on' : ''}" title="Įprastos (pagal grindis)" data-setskirt="-">✕</button>${SKIRT.map((x) => `<button class="col${cur === x.id ? ' on' : ''}" style="background:${x.hex}" title="${esc(P[x.id].name)} · ${N.fmtT(x.price)}/m" data-setskirt="${x.id}"></button>`).join('')}</div></div>`;
    },
  };

  /* Interjero katalogas (N.IK, interjeras-*.js): tipai, CSV importas, parametrinės šeimos ir duomenų failai (ik-data-*.js) kraunami iškart po šio failo,
     prieš catalog-variants.js (document.write – sinchroniškai, išlaikant eilę; tas pats kelias, kaip šis failas). Failų sąrašas – vienintelė vieta, kur jis keičiamas. */
  if (typeof document !== 'undefined' && document.currentScript && document.readyState === 'loading' && !window.__IK_LOADED) {
    window.__IK_LOADED = 1;
    const base = document.currentScript.src.replace(/[^/]*$/, '');
    ['interjeras-tipai.js', 'ik-data-sviestuvai.js', 'ik-data-baldai.js', 'ik-data-dekoras.js', 'interjeras-katalogas.js', 'interjeras-skydelis.js'].forEach((f) => document.write('<script src="' + base + f + '"><\/script>'));
  }
})();
