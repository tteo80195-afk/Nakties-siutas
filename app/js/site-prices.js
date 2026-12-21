/* V2-E8 (agentas S4): kainų lentelės lapas „Aplinka“ (prices-site.js, rev iš lentelės) → N.PRICES ir aplinkos produktų kodai.
   – Kiekviena lapo eilutė tampa kaina { m, d, h, u, name, src: 'sheet', checked, status, source, date, rev, tab: 'Aplinka' }.
     Valandų lape nėra: h = darbas € ÷ 30 €/h (prielaida – tikslinama), kad statybų grafikas turėtų aplinkos darbų trukmę.
   – Lauko daiktai, lauko medžiagos (zonų dangos) ir tvoros, kurių atitikmuo lape yra, gauna lapo kodą: katalogo kortelė, sąmata ir
     core/site.js kiekiai naudoja tą patį kodą (viena kaina, ARCHITEKTURA-v2 E1). Be atitikmens lieka „Katalogo“ lapo APL-* kodai.
   Kraunamas po prices.js (N.ITEMS, N.MAT, N.FENCES, N.PRICES jau yra). */
(function () {
  const N = window.N, ROWS = window.SHEET_SITE_PRICES, META = window.SHEET_SITE_PRICES_META || {};
  if (!N || !N.PRICES || !Array.isArray(ROWS)) return;
  const HOUR = 30; // €/h – valandų prielaida
  ROWS.forEach((r) => {
    if (!r || !r.id) return;
    N.PRICES[r.id] = {
      m: r.m || 0, d: r.d || 0, h: Math.round(((r.d || 0) / HOUR) * 100) / 100, u: r.u, name: r.name, par: r.par,
      src: 'sheet', checked: r.status === 'Užpildyta', status: r.status, source: r.src, date: r.date, rev: META.rev, tab: 'Aplinka', note: r.note,
    };
  });
  if (N.applyPriceRev) N.applyPriceRev(); // K: pataisos (prices.js N.PRICE_REV) – ir lapo „Aplinka“ kodams (DNG-01 …)
  const has = (id) => !!N.PRICES[id];
  /** Lauko daiktai: [katalogo id, lapo kodas, daugiklis (null – palikti esamą)]. */
  const ITEMS = [
    ['tree', 'AUG-01', 1], ['tree-small', 'AUG-01', 1], ['birch', 'AUG-01', 1], ['pine', 'AUG-02', 1],
    ['bush', 'AUG-04', 1], ['lilac', 'AUG-04', null], ['hedge', 'AUG-03', 1],
    ['lamp-out', 'LAP-01', 1], ['solar-lamp', 'LAP-01', null],
    ['gazebo', 'TER-06', 1], ['pergola', 'TER-07', 1], ['boulder', 'KIT-01', 1], ['pond', 'BAS-02', 1], ['out-table', 'LBA-02', 1],
  ];
  ITEMS.forEach(([id, code, mult]) => { const it = N.ITEMS && N.ITEMS[id]; if (it && has(code)) { it.price = code; if (mult != null) it.mult = mult; } });
  /** Lauko zonų dangos (medžiagos). */
  const MATS = [
    ['out-grass', 'AUG-05', 1], ['out-paving', 'DNG-01', null], ['out-paving-dark', 'DNG-01', null], ['out-paving-red', 'DNG-01', null], ['out-paving-mix', 'DNG-01', null], ['out-paving-herring', 'DNG-01', null], ['out-paving-herring-dark', 'DNG-01', null], ['out-paving-herring-red', 'DNG-01', null], // FABLE-B: raštas „eglutė“ – ta pati trinkelių kaina
   
    ['out-slabs', 'DNG-01', null], ['out-granite', 'DNG-03', 1], ['out-gravel', 'DNG-04', 1], ['out-bark', 'DNG-04', null],
    ['out-deck', 'TER-01', 1], ['out-deck-larch', 'TER-02', 1], ['out-deck-thermo', 'TER-02', 1], ['out-deck-grey', 'TER-03', 1], ['out-water', 'BAS-01', null],
  ];
  MATS.forEach(([id, code, mult]) => { const m = N.MAT && N.MAT[id]; if (m && has(code)) { m.price = code; if (mult != null) m.mult = mult; } });
  /** Tvoros: segmentinė – TVR-01 (m), lamelių – TVR-03 (m², kiekis = ilgis × aukštis), gyvatvorė – AUG-03 (m); medinė – lapo eilutės nėra (APL-01 × 1,6). */
  const F = N.FENCES || {};
  if (F['fence-panel'] && has('TVR-01')) Object.assign(F['fence-panel'], { price: 'TVR-01', mult: 1 });
  if (F['fence-slat'] && has('TVR-03')) Object.assign(F['fence-slat'], { price: 'TVR-03', mult: 1, perM2: true });
  if (F['fence-hedge'] && has('AUG-03')) Object.assign(F['fence-hedge'], { price: 'AUG-03', mult: 1 });
  /* ---- GRK-27: lapas „Augalų augimas“ (plants-growth.js) – kiekviena rūšis: kaina (sodinukas + sodinimas) ir katalogo augalas tuo pačiu kodu ----
     Sodinuko kaina – lapo „Sodinuko kaina €“ (src 'sheet'); jos nėra – grupės vidurkis iš lapo „Aplinka“ (krūmas AUG-04 12 €, medis AUG-01 60 €), src 'est'.
     Sodinimo darbas – lapo „Aplinka“ pastabos: medžiams ~20 € (AUG-01 „sodinimas su duobe, kuolais, laistymu ~20 €“), kitiems ~3 € (AUG-04 „sodinimas vid. 3 €“).
     Katalogo daikto matmenys – 20 m. dydis (lajos plotis × aukštis), 3D modelis pagal grupę; augimas pagal metus – core/site.js. */
  const PL = window.SHEET_PLANTS, PM = window.SHEET_PLANTS_META || {};
  if (Array.isArray(PL) && N.ITEMS) {
    const tree = (r) => /medis|Vaismedis/i.test(r.group || '');
    const model = (r) => (/Betula/.test(r.latin || '') ? 'birch' : /Spygliuotis medis/i.test(r.group || '') ? (/Pinus/.test(r.latin || '') ? 'pine' : 'conifer') : /medis|Vaismedis/i.test(r.group || '') ? 'tree' : /Spygliuotis( gyvatvorei)?$/i.test(r.group || '') ? 'thuja' : 'bush');
    const SYM = { birch: 'tree', pine: 'tree', tree: 'tree', conifer: 'conifer', thuja: 'conifer', bush: 'bush' };
    const COL = { bush: '#4f7a3a' };
    PL.forEach((r) => {
      if (!r || !r.id) return;
      const est = r.price == null;
      const m = est ? (tree(r) ? (N.PRICES['AUG-01'] || {}).m || 60 : (N.PRICES['AUG-04'] || {}).m || 12) : r.price;
      const d = tree(r) ? 20 : 3;
      N.PRICES[r.id] = {
        m, d, h: Math.round((d / HOUR) * 100) / 100, u: 'vnt', name: r.name + (r.size ? ' (' + r.size + ')' : ''), src: est ? 'est' : 'sheet', checked: !est && r.status === 'Užpildyta',
        status: r.status, source: r.priceSrc, date: r.date, rev: PM.rev, tab: 'Augalų augimas', note: est ? 'sodinuko kaina – grupės vidurkis (prielaida – tikslinama)' : 'sodinimas – lapo „Aplinka“ pastaba',
      };
      const md = model(r);
      N.ITEMS[r.id] = Object.assign(N.ITEMS[r.id] || {}, {
        id: r.id, name: r.name, grp: 'Aplinka', outdoor: true, model: md, sym: SYM[md], species: r.id, price: r.id, mult: 1, noSizes: true,
        w: Math.round((r.w20 || r.w10 || 1) * 100), d: Math.round((r.w20 || r.w10 || 1) * 100), h: Math.round((r.h20 || r.h10 || 1) * 100),
        kw: [r.latin, r.group, 'augalas sodinukas'].filter(Boolean).join(' '), colors: COL[md] ? [[COL[md], 'Žalia']] : undefined,
      });
    });
    N.SITE_PLANTS = { rev: PM.rev, rows: PL.length };
  }
  N.SITE_PRICES = { rev: META.rev, date: META.date, rows: ROWS.length };
})();
