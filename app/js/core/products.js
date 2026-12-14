/* ARCHITEKTURA-v2 c dalis, Modulis A (agentas MA). Produktų šeimos ir konfigūracijos sprendimas.
   N.Core.resolve(family, cfg) → {family, sku, name, dims: {w, d, h}, parts: [{code, name, qty}], lines: [{code, qty, unit, mult, name, m, d, t, h, src}],
                                  price (Σ t), points: [inžineriniai taškai], violations: [taisyklių pažeidimai]}.
   Šeimos (N.Core.Products.families):
     catalog         – bet kuris katalogo daiktas (N.ITEMS + dydis / spalva / stalviršis); eilutės – N.Core.itemLines (vienas šaltinis su sąmata).
     kitchen-module  – virtuvės modulis (kitchen.js N.Kitchen.MODS, kodas KM-…); eilutės – N.Core.itemLines; taškai pagal modulio paskirtį.
     wardrobe        – spinta: 3 formos (straight – tiesi, corner – kampinė, niche – niša), 6 vidaus užpildymo tipai, stumdomos ir varstomos durys;
                       moduliai – linijos sprendiklis (core/runs.js), kainos – kainynas (N.Core.PriceBook: BAL-03 spinta, BAL-36 vidaus sistema).
   Spintos daiktas plane: N.ITEMS 'wr-straight' | 'wr-corner' | 'wr-niche' (family: 'wardrobe'), konfigūracija it.wr = {door, fill, fills, dep, h}.
   Jo sąmatos eilutės (N.Core.itemLines / itemQuote) – iš resolve, todėl kortelė = konfigūratorius = sąmata.
   Inžineriniai taškai (D.points): N.Core.Points.module(it) – modulio taškai (plautuvė: šaltas, karštas vanduo, nuotekos DN50 ir t. t.),
     N.Core.Points.room(p, r, mods) – patalpos virtuvės taškai su stalviršio rozetėmis (2 lizdai kas 120 cm, ≥ 60 cm nuo plautuvės krašto arba IP44),
     N.Core.points(p) – visi projekto taškai. engineering.js juos naudoja vietoj euristikų.
   Kraunamas prieš model.js (po core/takeoff-items.js, core/runs.js, core/rules.js); N.ITEMS, N.PRICES, N.Kitchen skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  const nf = (v, d = 2) => (N.fmtN ? N.fmtN(v, d) : String(+(+v).toFixed(d)));

  /* ================= Kainos eilutės (PriceBook) ================= */
  function priceLine(l) {
    const pr = C.PriceBook.get(l.code) || C.PriceBook.missing(l.code, l.name);
    const mult = l.mult == null ? 1 : l.mult;
    const m = pr.m * mult * l.qty, d = pr.d * mult * l.qty;
    return Object.assign({}, l, { mult, m, d, t: m + d, h: pr.h * l.qty, src: pr.src, unit: l.unit || pr.u, name: l.name || pr.name });
  }
  const fromItemLines = (ls) => ls.map((l) => ({ code: l.id, qty: l.qty, unit: l.unit, mult: l.mult, name: l.name, m: l.m, d: l.d, t: l.t, h: l.h, src: l.src, b: l.b }));
  const total = (ls) => ls.reduce((s, l) => s + l.t, 0);

  const FAM = {};
  function register(id, def) { FAM[id] = def; return def; }

  /** Vienas sprendimas visoms šeimoms. */
  function resolve(family, cfg) {
    const F = FAM[family];
    if (!F) throw new Error('Nežinoma produkto šeima: ' + family);
    const r = F.resolve(cfg || {});
    r.family = family;
    r.price = total(r.lines);
    if (!r.violations) r.violations = F.facts && C.Rules ? C.Rules.evaluate(C.Rules.list(F.scope || family), F.facts(r)) : [];
    return r;
  }

  /* ================= Katalogo daiktas ================= */
  const synth = (cfg) => Object.assign({ id: cfg.id || '§resolve', level: cfg.level || 0, x: 0, y: 0, rot: 0 }, cfg);
  register('catalog', {
    resolve(cfg) {
      const it = synth(cfg), c = (N.ITEMS && N.ITEMS[it.cat]) || {};
      const lines = fromItemLines(C.itemLines(null, it));
      return { sku: c.kat || c.price || it.cat, name: N.itemName ? N.itemName(it) : c.name, dims: N.itemDims(it), parts: [{ code: c.price, name: c.name, qty: 1 }], lines, points: [] };
    },
  });

  /* ================= Virtuvės modulis ================= */
  // inžinerinių taškų šablonai pagal modulio paskirtį (aukščiai – prielaida, tikslinama). f – vieta išilgai modulio galinės sienelės (dalis pločio nuo centro).
  const PT = {
    sink: () => [{ t: 'cold', z: 55, fix: 'ksink' }, { t: 'hot', z: 55, fix: 'ksink' }, { t: 'drain', z: 45, dn: 50, fix: 'ksink' }],
    dish: () => [{ t: 'ded', key: 'dw', z: 30 }, { t: 'cold', z: 40, fix: 'dw' }, { t: 'drain', z: 40, dn: 50, fix: 'dw' }],
    hob: (sub) => [{ t: 'ded', key: 'hob', z: 50, f: 0.3 }].concat(sub === 'oven' ? [{ t: 'ded', key: 'oven', z: 50, f: -0.3 }] : []),
    tall: (sub) => (sub === 'oven' ? [{ t: 'ded', key: 'oven', z: 50 }, { t: 'socket', n: 1, z: 200, lab: 'MB', maxD: 120 }] : sub === 'fridge' ? [{ t: 'socket', n: 1, z: 200, lab: 'ŠD', maxD: 120 }] : []),
    hood: (sub) => [{ t: 'socket', n: 1, z: sub === 'island' ? 230 : 200, lab: 'GT', maxD: 120, floor: sub === 'island' }, { t: 'duct', z: sub === 'island' ? 240 : 220, d: 125 }],
  };
  const backOf = (it) => {
    const G = N.G, dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    const v = G.rot([0, -dm.d / 2], a);
    return { p: [it.x + v[0], it.y + v[1]], dir: G.rot([1, 0], a), fwd: G.rot([0, 1], a), dm };
  };
  /** Vieno modulio taškai (pasaulio koordinatės; engineering.js prisega prie artimiausios sienos). */
  function modulePoints(it) {
    const c = (N.ITEMS && N.ITEMS[it.cat]) || {};
    const km = it.km || c.km, tpl = PT[km];
    if (!tpl) return [];
    const b = backOf(it), isl = it.kr === 'i';
    return tpl(c.sub).map((q, i) => {
      let pos;
      if (q.floor || (isl && q.t !== 'socket')) pos = [it.x, it.y];
      else if (q.fix) pos = isl ? [it.x, it.y] : [b.p[0] + b.fwd[0] * 6, b.p[1] + b.fwd[1] * 6];
      else { const f = q.f || 0; pos = [b.p[0] + b.dir[0] * f * b.dm.w, b.p[1] + b.dir[1] * f * b.dm.w]; }
      return Object.assign({ item: it.id, km, grp: 'kitchen', level: it.level, isl, x: pos[0], y: pos[1] }, q, { pid: it.id + ':' + i }); // pid – taško raktas (pov), key – išvado rūšis
    });
  }
  register('kitchen-module', {
    resolve(cfg) {
      const M = (N.Kitchen && N.Kitchen.MODS && N.Kitchen.MODS[cfg.code]) || null;
      if (!M) throw new Error('Nežinomas virtuvės modulis: ' + cfg.code);
      const it = synth(Object.assign({ cat: 'km-' + cfg.code.toLowerCase(), kg: '§', km: M.km, color: cfg.front }, cfg.w ? { w: cfg.w } : {}));
      delete it.code;
      const lines = fromItemLines(C.itemLines(null, it));
      const parts = (M.ids || []).map((id) => ({ code: id, name: (N.KAT && N.KAT.byId && N.KAT.byId[id] && N.KAT.byId[id].name) || id, qty: 1 })).concat((M.miss || []).map((x) => ({ code: null, name: x, qty: 1, est: true })));
      const pts = PT[M.km] ? PT[M.km](M.sub).map((q) => Object.assign({ km: M.km }, q)) : [];
      return { sku: 'KM-' + cfg.code, name: M.name, dims: N.itemDims(it), parts, lines, points: pts };
    },
  });

  /* ================= Spinta ================= */
  const WR = {
    shapes: { straight: 'Tiesi', corner: 'Kampinė', niche: 'Įmontuota į nišą' },
    doors: { hinged: { name: 'Varstomos durys', k: 1 }, sliding: { name: 'Stumdomos durys', k: 1.25 } }, // k – kaip katalogo „Spinta su stumdomomis durimis“ (mult 1,25)
    // vidaus užpildymo tipai: k – BAL-36 (drabužinės sistema, €/m) daugiklis (prielaida, tikslinama); rails – skersinių aukščiai nuo grindų, long – ilgiems drabužiams
    fills: {
      shelves: { name: 'Lentynos', k: 0.3, rails: [], long: false },
      rail: { name: 'Ilgas skersinis (ilgiems drabužiams)', k: 0.6, rails: [180], long: true },
      rail2: { name: 'Du skersiniai (trumpiems drabužiams)', k: 0.8, rails: [100, 200], long: false },
      drawers: { name: 'Stalčiai ir lentynos', k: 1.6, rails: [], long: false },
      shoes: { name: 'Batų lentynos', k: 0.9, rails: [], long: false },
      mixed: { name: 'Skersinis ir lentynos', k: 1.0, rails: [200], long: false },
    },
    widths: [40, 50, 60, 80, 100],
    pen: { 50: 1, 60: 0, 80: 1, 100: 2, 40: 3 },
    nicheK: 0.92, // nišoje nėra šoninių sienelių (prielaida, tikslinama)
    cornerK: 1.4, // kampinis modulis su kampine furnitūra (prielaida, tikslinama)
    DEF: { shape: 'straight', w: 240, w2: 180, d: 60, h: 240, door: 'hinged', fill: 'rail', fills: null, front: '#f2f2ef' },
  };
  function wrCfg(cfg) {
    const c = Object.assign({}, WR.DEF, cfg || {});
    if (!WR.shapes[c.shape]) c.shape = 'straight';
    if (!WR.doors[c.door]) c.door = 'hinged';
    if (!WR.fills[c.fill]) c.fill = 'mixed';
    c.w = Math.max(40, +c.w || WR.DEF.w); c.w2 = Math.max(c.d + 40, +c.w2 || WR.DEF.w2);
    c.d = Math.max(30, +c.d || WR.DEF.d); c.h = Math.max(100, +c.h || WR.DEF.h);
    return c;
  }
  function wrModules(c) {
    const legs = c.shape === 'corner' ? [['A', c.w - c.d], ['B', c.w2 - c.d]] : [['A', c.w]];
    const out = [];
    let fillers = 0;
    legs.forEach(([leg, L]) => {
      const f = C.Runs.fill(L, { widths: WR.widths, pen: WR.pen, maxFill: 5 });
      if (!f.ok) return;
      f.widths.forEach((w) => out.push({ leg, w }));
      if (f.filler > 0.05) { fillers += f.filler; out.push({ leg, w: f.filler, filler: true }); }
    });
    let k = 0;
    out.forEach((m) => {
      if (m.filler) return;
      const ft = (c.fills && c.fills[k]) || c.fill;
      m.fill = WR.fills[ft] ? ft : c.fill;
      const F = WR.fills[m.fill];
      m.rails = F.rails.slice(); m.longHang = !!F.long && Math.max(0, ...F.rails) >= 160; m.railZ = F.rails.length ? Math.max(...F.rails) : 0;
      m.i = k++;
    });
    return { mods: out, fillers };
  }
  function wrFacts(r) {
    const c = r.cfg;
    return { shape: c.shape, door: c.door, d: c.d, h: c.h, w: c.w, w2: c.w2, modules: r.modules.filter((m) => !m.filler), fillers: r.fillers };
  }
  register('wardrobe', {
    scope: 'wardrobe',
    facts: wrFacts,
    resolve(cfg0) {
      const c = wrCfg(cfg0);
      const { mods, fillers } = wrModules(c);
      const real = mods.filter((m) => !m.filler);
      const lin = mods.reduce((s, m) => s + m.w, 0) / 100; // m
      const hk = c.h / 240, dk = WR.doors[c.door].k;
      const lines = [];
      const nm = WR.shapes[c.shape].toLowerCase();
      lines.push(priceLine({ code: 'BAL-03', qty: lin, unit: 'm', mult: r2(hk * dk * (c.shape === 'niche' ? WR.nicheK : 1)), name: `Spinta (${nm}) ${Math.round(c.d)} cm gylio, ${Math.round(c.h)} cm aukščio – korpusas, ${WR.doors[c.door].name.toLowerCase()}`, f: `ilgis ${nf(lin)} m` }));
      if (c.shape === 'corner') lines.push(priceLine({ code: 'BAL-03', qty: c.d / 100, unit: 'm', mult: r2(hk * dk * WR.cornerK), name: 'Kampinis spintos modulis su kampine furnitūra', f: `kampas ${nf(c.d / 100)} m` }));
      const byFill = {};
      real.forEach((m) => (byFill[m.fill] = (byFill[m.fill] || 0) + m.w));
      Object.keys(WR.fills).forEach((ft) => {
        if (!byFill[ft]) return;
        const q = byFill[ft] / 100;
        lines.push(priceLine({ code: 'BAL-36', qty: q, unit: 'm', mult: r2(WR.fills[ft].k * hk), name: 'Spintos vidus: ' + WR.fills[ft].name.toLowerCase(), f: `modulių plotis ${nf(q)} m` }));
      });
      // durys (detalės)
      const doors = c.door === 'sliding' ? (c.shape === 'corner' ? [c.w - c.d, c.w2 - c.d] : [c.w]).reduce((s, L) => s + Math.max(2, Math.round(L / 100)), 0) : real.reduce((s, m) => s + (m.w > 60 ? 2 : 1), 0);
      const parts = real.map((m) => ({ code: 'WR-M' + m.w, name: `Modulis ${m.w} cm – ${WR.fills[m.fill].name.toLowerCase()}`, qty: 1, leg: m.leg }))
        .concat([{ code: c.door === 'sliding' ? 'WR-DS' : 'WR-DH', name: WR.doors[c.door].name, qty: doors }])
        .concat(c.shape === 'corner' ? [{ code: 'WR-C', name: 'Kampinis modulis', qty: 1 }] : [])
        .concat(fillers > 0.05 ? [{ code: 'WR-F', name: `Užpildo juostos ${r1(fillers)} cm`, qty: 1 }] : []);
      const dims = c.shape === 'corner' ? { w: c.w, d: c.w2, h: c.h, dep: c.d } : { w: c.w, d: c.d, h: c.h };
      return { sku: 'WR-' + c.shape.toUpperCase(), name: `Spinta – ${nm}`, dims, parts, lines, points: [], cfg: c, modules: mods, fillers };
    },
  });

  /* ================= Spintos daiktai plane ================= */
  const WR_CAT = { straight: 'wr-straight', corner: 'wr-corner', niche: 'wr-niche' };
  function defineWardrobeItems() {
    if (!N.ITEMS || N.ITEMS['wr-straight']) return;
    const WOOD = (N.ITEMS.wardrobe && N.ITEMS.wardrobe.colors) || [['#f2f2ef', 'Balta']];
    const base = { grp: 'Miegamasis', h: 240, sym: 'wardrobe', price: 'BAL-03', family: 'wardrobe', hidden: true, colors: WOOD, wall: true, noSizes: true };
    N.ITEMS['wr-straight'] = Object.assign({}, base, { name: 'Spinta (konfigūruojama, tiesi)', w: 240, d: 60, model: 'wardrobe', wrShape: 'straight' });
    N.ITEMS['wr-niche'] = Object.assign({}, base, { name: 'Spinta (konfigūruojama, nišoje)', w: 240, d: 60, model: 'wardrobe', wrShape: 'niche' });
    N.ITEMS['wr-corner'] = Object.assign({}, base, { name: 'Spinta (konfigūruojama, kampinė)', w: 240, d: 180, model: 'wardrobeL', sym: 'deskL', wrShape: 'corner' });
  }
  /** Daikto → spintos konfigūracija. */
  function wardrobeCfg(it) {
    const c = (N.ITEMS && N.ITEMS[it.cat]) || {}, o = it.wr || {}, dm = N.itemDims(it);
    const shape = c.wrShape || 'straight';
    return shape === 'corner' ? Object.assign({}, o, { shape, w: dm.w, w2: dm.d, d: o.dep || 60, h: dm.h }) : Object.assign({}, o, { shape, w: dm.w, d: dm.d, h: dm.h });
  }
  /** Spintos konfigūracija → daiktas (naujas arba atnaujinamas). */
  function wardrobeItem(cfg, base) {
    defineWardrobeItems();
    const c = wrCfg(cfg);
    const it = Object.assign(base || { id: N.uid ? N.uid('i') : 'wr' + Date.now(), level: 0, x: 0, y: 0, rot: 0 }, { cat: WR_CAT[c.shape], w: c.w, h: c.h, color: c.front });
    it.d = c.shape === 'corner' ? c.w2 : c.d;
    it.wr = { door: c.door, fill: c.fill, fills: c.fills ? c.fills.slice() : null, dep: c.shape === 'corner' ? c.d : undefined };
    if (it.wr.dep === undefined) delete it.wr.dep;
    if (!it.wr.fills) delete it.wr.fills;
    return it;
  }

  /* ================= Viena daikto kaina: šeimų daiktai ================= */
  // N.Core.itemLines / itemQuote (core/takeoff-items.js) – šeimos daiktams eilutės iš resolve (tas pats skaičius kortelėje, sąmatoje ir konfigūratoriuje)
  if (C.itemLines && !C.itemLines.familyAware) {
    const baseLines = C.itemLines, baseQuote = C.itemQuote;
    const famOf = (it) => { const c = N.ITEMS && N.ITEMS[it && it.cat]; return c && c.family && FAM[c.family] ? c : null; };
    const familyLines = (p, it) => {
      const c = famOf(it);
      const F = FAM[c.family];
      const r = resolve(c.family, c.family === 'wardrobe' ? wardrobeCfg(it) : F.cfgOf ? F.cfgOf(it) : it);
      const el = [{ k: 'item', id: it.id }];
      return r.lines.map((l) => ({ stage: 'furniture', id: l.code, qty: l.qty, mult: l.mult, name: l.name, level: it.level, unit: l.unit, b: { f: l.f || '', el }, m: l.m, d: l.d, t: l.t, h: l.h, src: l.src }));
    };
    C.itemLines = (p, it) => (famOf(it) ? familyLines(p, it) : baseLines(p, it));
    C.itemLines.familyAware = true;
    C.itemQuote = (p, it) => (famOf(it) ? total(familyLines(p, it)) : baseQuote(p, it));
  }

  /* ================= Inžineriniai taškai (D.points) ================= */
  const kmOf = (it) => (/^km-/.test(it.cat) && (it.km || ((N.ITEMS && N.ITEMS[it.cat]) || {}).km)) || null;
  const TOP_KM = new Set(['base', 'drawer', 'corner', 'dish']);
  const UNDER_TOP = new Set(['base', 'drawer', 'corner', 'dish', 'sink', 'hob', 'filler']);
  const segDist = (q, a, b) => N.G.proj(a, b, q).d;
  const backSeg = (it) => { const b = backOf(it), h = b.dm.w / 2; return [[b.p[0] - b.dir[0] * h, b.p[1] - b.dir[1] * h], [b.p[0] + b.dir[0] * h, b.p[1] + b.dir[1] * h]]; };
  const WET_MIN = 60; // R-KIT-WET-SOCKET: rozetė ≥ 60 cm nuo plautuvės krašto horizontaliai, kitaip IP44 (prielaida, tikslinama)
  const PER_SOCK = 120; // stalviršio zona: 2 lizdai (dviguba rozetė) kas 120 cm stalviršio
  /** Stalviršio rozetės vienoje patalpoje (sieninės eilės). */
  function worktopSockets(mods, ov) {
    const out = [];
    const G = N.G;
    const sinks = mods.filter((it) => kmOf(it) === 'sink');
    const hobs = mods.filter((it) => kmOf(it) === 'hob');
    const roles = {};
    mods.forEach((it) => { if (it.kr && it.kr !== 'i' && UNDER_TOP.has(kmOf(it))) (roles[it.kr] = roles[it.kr] || []).push(it); });
    Object.keys(roles).sort().forEach((role) => {
      const list = roles[role];
      const L = list.reduce((s, it) => s + (kmOf(it) === 'corner' ? 90 : N.itemDims(it).w), 0);
      const n = Math.max(1, Math.round(L / PER_SOCK));
      // kandidatai: modulių galinė sienelė (−¼, 0, +¼ pločio)
      const cand = [];
      list.forEach((it) => {
        if (!TOP_KM.has(kmOf(it))) return;
        const b = backOf(it);
        [-0.25, 0, 0.25].forEach((f) => {
          const q = [b.p[0] + b.dir[0] * f * b.dm.w, b.p[1] + b.dir[1] * f * b.dm.w];
          const ds = sinks.length ? Math.min(...sinks.map((s) => { const [a, bb] = backSeg(s); return segDist(q, a, bb); })) : 999;
          const dh = hobs.length ? Math.min(...hobs.map((h) => G.dist(backOf(h).p, q) - N.itemDims(h).w / 2)) : 999;
          cand.push({ q, ds, dh, ok: ds >= WET_MIN - 0.01 && dh >= 15 });
        });
      });
      if (!cand.length) return;
      // tolygiai paskirstyti tikslai išilgai eilės (pagal kandidatų tvarką)
      const okC = cand.filter((x) => x.ok);
      const chosen = [];
      if (okC.length) {
        for (let k = 0; k < n; k++) {
          const ti = Math.min(okC.length - 1, Math.round(((k + 0.5) / n) * okC.length - 0.5));
          const order = okC.map((x, i) => ({ x, d: Math.abs(i - ti) })).sort((a, b) => a.d - b.d);
          const pick = order.find(({ x }) => !chosen.includes(x) && chosen.every((y) => G.dist(y.q, x.q) >= 60));
          if (pick) chosen.push(pick.x);
        }
      } else {
        const best = cand.slice().sort((a, b) => b.ds - a.ds)[0];
        chosen.push(Object.assign({}, best, { ip: true }));
      }
      chosen.forEach((x, k) => {
        const key = 'top:' + role + ':' + k;
        const o = (ov && ov[key]) || {};
        out.push({ key, pid: key, t: 'socket', n: 2, z: 110, grp: 'kitchen', lab: null, top: true, role, x: o.x != null ? o.x : x.q[0], y: o.y != null ? o.y : x.q[1], ip: !!(o.ip || x.ip) });
      });
    });
    return out;
  }
  /** T78: gamintojų virtuvės (METOD, ENHET, VENTO, gamyba pagal užsakymą) – virtualūs modulio daiktai toje pačioje linijos vietoje
      (plautuvė, indaplovė, kaitlentė su orkaite, spintelės), kad D.points ir engineering.js juos tvarkytų kaip planuotojo km modulius.
      Daikto vietinė x ašis – linijos kryptis, modulių nugara – daikto nugaroje. */
  const KM_CAT = { sink: (w) => (w >= 80 ? 'km-s80' : 'km-s60'), dw: (w) => (w <= 45 ? 'km-w45' : 'km-w60'), hob: () => 'km-h60', tall: () => 'km-ts60', base: (w) => ('km-b' + ([30, 40, 45, 60, 80, 90].includes(w) ? w : 60)), filler: () => 'km-f' };
  const KM_OF = { sink: 'sink', dw: 'dish', hob: 'hob', tall: 'tall', base: 'base', filler: 'filler', corner: 'corner' };
  function familyModules(it) {
    const c = N.ITEMS && N.ITEMS[it.cat];
    const F = c && c.family && FAM[c.family];
    const kind = c && c.family && N.PRODUCT_FAMILIES && N.PRODUCT_FAMILIES[c.family] && N.PRODUCT_FAMILIES[c.family].kind;
    if (!F || !F.cfgOf || !['kitchen', 'run', 'perMeter'].includes(kind)) return [];
    let mods;
    try { mods = resolve(c.family, F.cfgOf(it)).modules || []; } catch (e) { return []; }
    if (kind === 'perMeter') { // be modulių: plautuvė ¼ ilgio, greta indaplovė, kaitlentė ~¾ (prielaida)
      const L = mods.reduce((a, m) => a + m.w, 0) || N.itemDims(it).w;
      const q = Math.max(0, Math.round((L * 0.25 - 30) / 5) * 5), h = Math.max(q + 180, Math.round((L * 0.72 - 30) / 5) * 5);
      mods = [{ t: 'base', w: q }, { t: 'sink', w: 60 }, { t: 'dw', w: 60 }, { t: 'base', w: Math.max(0, h - q - 120) }, { t: 'hob', w: 60 }, { t: 'base', w: Math.max(0, L - h - 60) }].filter((m) => m.w > 0);
    }
    const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    const dir = N.G.rot([1, 0], a), fwd = N.G.rot([0, 1], a);
    const len = mods.reduce((s2, m) => s2 + m.w, 0) || 1, k = dm.w / len;
    const back = [it.x - fwd[0] * dm.d / 2, it.y - fwd[1] * dm.d / 2];
    let x = -dm.w / 2;
    const out = [];
    mods.forEach((m, i) => {
      const w = m.w * k, cx = x + w / 2; x += w;
      const t = m.role || m.t;
      if (t === 'filler' || !KM_OF[t]) return;
      const cat = (KM_CAT[t] || KM_CAT.base)(Math.round(m.w));
      if (!N.ITEMS[cat]) return;
      const pos = [back[0] + dir[0] * cx + fwd[0] * 30, back[1] + dir[1] * cx + fwd[1] * 30];
      out.push({ id: it.id + '#' + i, cat, km: KM_OF[t], w, d: 60, x: pos[0], y: pos[1], rot: it.rot || 0, level: it.level, kr: 'pf' + it.id, virtual: true, src: it.id });
    });
    return out;
  }
  /** Patalpos (ar bet kurio daiktų sąrašo) gamintojų virtuvių virtualūs moduliai. */
  const virtualModules = (items) => (items || []).reduce((a, it) => a.concat(familyModules(it)), []);
  /** Patalpos virtuvės taškai: modulių taškai (modulių tvarka), stalviršio rozetės, salos grindų rozetė. */
  function roomPoints(p, r, mods0) {
    const mods = (mods0 || p.items.filter((it) => it.kg === r.id && kmOf(it))).filter(kmOf);
    const k = r.kitchen || {}, ov = k.pov || {};
    const out = [];
    mods.forEach((it) => modulePoints(it).forEach((q) => { const o = ov[q.pid]; out.push(o ? Object.assign(q, o) : q); }));
    worktopSockets(mods, ov).forEach((q) => out.push(q));
    const ii = mods.filter((it) => it.kr === 'i');
    if (ii.length) out.push({ key: 'isl:floor', pid: 'isl:floor', t: 'socket', n: 2, z: 30, grp: 'kitchen', floor: true, x: ii.reduce((a, it) => a + it.x, 0) / ii.length, y: ii.reduce((a, it) => a + it.y, 0) / ii.length });
    out.forEach((q) => { q.room = r.id; q.level = r.level; });
    return out;
  }
  /** D.points: visi projekto taškai iš produktų (virtuvės modulių). */
  function points(p) {
    const out = [];
    (p.rooms || []).forEach((r) => {
      const fam = virtualModules((p.items || []).filter((it) => it.level === r.level && !it.kg && N.G.inPoly([it.x, it.y], r.pts)));
      const km = p.items.filter((it) => it.kg === r.id && kmOf(it));
      if (km.length || fam.length) roomPoints(p, r, km.concat(fam)).forEach((q) => out.push(q));
    });
    return out;
  }
  /** Vandens taškų grupės → inžinerijos prietaisai (ksink, dw): [{fix, x, y, item, n}] */
  function fixtures(pts) {
    const g = new Map();
    pts.forEach((q) => { if (!q.fix) return; const k = q.item + '|' + q.fix; if (!g.has(k)) g.set(k, { fix: q.fix, x: q.x, y: q.y, item: q.item, pts: [] }); g.get(k).pts.push(q); });
    return [...g.values()];
  }

  C.Products = { families: FAM, register, resolve, WR, wrCfg, wardrobeCfg, wardrobeItem, defineWardrobeItems, priceLine, WR_CAT };
  C.resolve = resolve;
  C.Points = { familyModules, virtualModules, module: modulePoints, room: roomPoints, all: points, fixtures, worktop: worktopSockets, WET_MIN, PER_SOCK, TEMPLATES: PT };
  C.points = points;
})();
