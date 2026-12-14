/* Interjero stiliaus paketai (STY-01…06): data/styles/*.json → N.STYLE_DATA (style-data.js, node tools/styles-gen.js).
   – Paketas = katalogo ID (KAT-…) ir kiekiai; kainos imamos tik iš katalogo (N.KAT.byId[id].price), todėl pakeitus kainą kataloge
     paketo kaina programoje pasikeičia be failo keitimo (STY-01).
   – „Taikyti“ keičia tik numatytas (šablono, programos) ir autopiloto (apstatymas, virtuvė, ankstesnis paketas) reikšmes; žmogaus
     pasirinktos lieka, nebent pažymėta „Perrašyti ir mano pasirinkimus“. Kilmė (N.Prov): sisteminės reikšmės įrašomos p.prov;
     reikšmė, kuri nuo įrašo skiriasi, – žmogaus. Prieš taikant išsaugoma versija, visa operacija – vienas atšaukimo žingsnis (STY-02).
   – Kortelė: 6 paletės spalvos (katalogo HEX), programos renderio miniatiūra, viso namo kainos pokytis (N.estimate) ir 4 patalpų
     kainos pagal dokumento etalonines patalpas; jei dalies elementų kainos neprieinamos patikrintos – „preliminari kaina“ (STY-03).
   – Spalvų patikra: elementas, kurio HEX nuo artimiausios paletės spalvos skiriasi ΔE2000 > 25 ir nėra neutralus, – „Nesiderina su
     stiliumi“ ir 3 alternatyvos iš paketo (STY-04).
   – Kambariai be paketo baldų (vaikų, prieškambaris, kabinetas…) gauna paketo grindis, sienas, duris, grindjuostes ir šviestuvus (STY-05).
   – Peržiūros – programos renderis (tools/style-previews.js → data/styles/previews/, STY-06). */
(function () {
  const N = (window.N = window.N || {});
  const D = N.STYLE_DATA;
  if (!D || !D.packs) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const row = (id) => (N.KAT && N.KAT.byId[id]) || null;
  const priceOf = (id) => { const r = row(id); return r && r.price != null ? +r.price : 0; };
  const hexOf = (id) => { const r = row(id); return r && r.hex ? r.hex.toLowerCase() : null; };
  const mapOf = (id) => (N.KAT && N.KAT.map[id]) || null;
  const isTodo = (id) => { const r = row(id); return !r || /^TODO/i.test(r.status || ''); };
  const r0 = (v) => Math.round(v);

  /* ================= Paketo duomenys ================= */
  const get = (id) => D.packs[id] || null;
  /** Visi paketo katalogo ID (su kiekiais, jei yra). */
  function allIds(S) {
    const out = [];
    const walk = (o) => { if (typeof o === 'string' && /^KAT-/.test(o)) out.push(o); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if (k !== 'palette') walk(v); }); };
    walk(S);
    S.palette.forEach((x) => out.push(x.id));
    return [...new Set(out)];
  }
  const palette = (id) => { const S = get(id); return S ? S.palette.map((x) => ({ role: x.role, id: x.id, hex: hexOf(x.id) })) : []; };

  /* ================= Etaloninių patalpų kainos (dokumento lentelė) =================
     Svetainė su valgomuoju: 25 m² grindų, 48 m² sienų, 2 langai, 1 durys; miegamasis: 14 m², 36 m², 1 langas; virtuvė: 3,6 m baldų
     linija, 2,2 m² sienelė (technika ir plautuvė neįskaičiuotos); vonia: 6 m² grindų, 20 m² sienų plytelių. Dažai 0,2 l/m²
     (2 sluoksniai), grindų atsarga +8 %, plytelių +10 %. Darbai: dažymas, lentų / laminato klojimas, plytelės – iš kainų lentelės
     (SAP-02, GRI-05, GRI-07), virtuvės montavimas 12 % baldų kainos, akcentinės sienos apdaila 20 €/m², moldingai 8 €/m. */
  const REF = { living: { floor: 25, walls: 48, windows: 2, skirt: 20 }, bedroom: { floor: 14, walls: 36, windows: 1, skirt: 15 }, kitchen: { line: 3.6, splash: 2.2 }, bath: { floor: 6, walls: 20 } };
  const PAINT_L = 0.2, FLOOR_RES = 1.08, TILE_RES = 1.1;
  const labour = () => {
    const d = (id, fb) => (N.PRICES && N.PRICES[id] && N.PRICES[id].d) || fb;
    return { paint: d('SAP-02', 16), boards: d('GRI-05', 9), tiles: d('GRI-07', 24), accent: 20, molding: 8, kitchen: 0.12 };
  };
  const isTileFloor = (id) => /plytel|teraco|travertin|mikrocement/i.test((row(id) || {}).name || '');
  const qty = (x) => (x.qty != null ? +x.qty : 1);
  const sumItems = (list) => (list || []).reduce((s, x) => s + priceOf(x.id) * qty(x), 0);
  function roomPrices(id) {
    const S = get(id);
    if (!S) return null;
    const L = labour();
    const paintM2 = (pid) => { const r = row(pid); return r && r.unit === 'l' ? priceOf(pid) * PAINT_L : priceOf(pid); };
    const flLab = (fid) => (isTileFloor(fid) ? L.tiles : L.boards);
    const tex = (living) => S.textile.filter((x) => living || !x.livingOnly).reduce((s, x) => s + priceOf(x.id), 0);
    const door = priceOf(S.door) + priceOf(S.handle);
    // svetainė su valgomuoju
    let accA = 0, accM = 0, accD = 0;
    if (S.accent) {
      const a = S.accent, u = (row(a.id) || {}).unit;
      if (u === 'l') { accA = a.qty; accM = a.qty * paintM2(a.id); accD = a.qty * L.paint; }
      else if (u === 'm²') { accA = a.qty; accM = a.qty * priceOf(a.id); accD = a.qty * L.accent; }
      else { accM = a.qty * priceOf(a.id); accD = a.qty * L.molding; } // moldingai (m) – siena dažoma visa
    }
    const R1 = REF.living, pa = R1.walls - accA;
    const livM = pa * paintM2(S.walls) + accM + R1.floor * FLOOR_RES * priceOf(S.floor) + door + R1.skirt * priceOf(S.skirting) + R1.windows * tex(true) + sumItems(S.living) + sumItems(S.dining);
    const livD = pa * L.paint + accD + R1.floor * flLab(S.floor);
    // miegamasis (plytelių stiliuose – miegamojo grindys floorNight)
    const R2 = REF.bedroom, bf = S.floorNight || S.floor;
    const bedM = R2.walls * paintM2(S.walls) + R2.floor * FLOOR_RES * priceOf(bf) + door + R2.skirt * priceOf(S.skirting) + R2.windows * tex(false) + sumItems(S.bedroom);
    const bedD = R2.walls * L.paint + R2.floor * flLab(bf);
    // virtuvė
    const K = S.kitchen;
    const kitM = sumItems(K.fronts) + REF.kitchen.line * priceOf(K.worktop) + REF.kitchen.splash * priceOf(K.splash) + 3 * priceOf(K.led);
    const kitD = kitM * L.kitchen + REF.kitchen.splash * L.tiles;
    // vonia
    const B = S.bath, R4 = REF.bath;
    const bathM = R4.walls * TILE_RES * priceOf(B.walls) + R4.floor * TILE_RES * priceOf(B.floor) + sumItems(B.items);
    const bathD = (R4.walls + R4.floor) * L.tiles;
    const mk = (m, d) => ({ m: r0(m), d: r0(d), t: r0(m + d) });
    const rooms = { living: mk(livM, livD), bedroom: mk(bedM, bedD), kitchen: mk(kitM, kitD), bath: mk(bathM, bathD) };
    const ids = allIds(S);
    return Object.assign(rooms, { total: rooms.living.t + rooms.bedroom.t + rooms.kitchen.t + rooms.bath.t, todo: ids.filter(isTodo).length, items: ids.length });
  }
  const ROOM_LABEL = [['living', 'Svetainė su valgomuoju 25 m²'], ['bedroom', 'Miegamasis 14 m²'], ['kitchen', 'Virtuvė 3,6 m'], ['bath', 'Vonia 6 m²']];

  /* ================= Kilmė (STY-02): numatyta / autopilotas / žmogus ================= */
  const RK = ['floor', 'wall', 'accent', 'tile', 'skirt'], OK_ = ['type', 'color', 'handle'], IK = ['cat', 'color', 'top'];
  const val = (o, k) => JSON.stringify(o[k] == null ? null : o[k]);
  const recOf = (o, keys) => { const r = {}; keys.forEach((k) => (r[k] = val(o, k))); return r; };
  const Prov = {
    /** Visa dabartinė būsena – sisteminė (šablonas, naujas projektas, senas failas be kilmės). */
    baseline(p) {
      p.prov = { v: 1, r: {}, o: {}, i: {} };
      p.rooms.forEach((r) => (p.prov.r[r.id] = recOf(r, RK)));
      p.openings.forEach((o) => { if (o.kind === 'door') p.prov.o[o.id] = recOf(o, OK_); });
      p.items.forEach((it) => (p.prov.i[it.id] = recOf(it, IK)));
      return p.prov;
    },
    /** Nauji objektai: patalpos ir durys – programos numatytos; daiktai – autopiloto (auto, virtuvė) arba žmogaus padėti. */
    sync(p) {
      if (!p) return;
      if (!p.prov || p.prov.v !== 1) return Prov.baseline(p);
      const P = p.prov;
      p.rooms.forEach((r) => { if (!P.r[r.id]) P.r[r.id] = recOf(r, RK); });
      p.openings.forEach((o) => { if (o.kind === 'door' && !P.o[o.id]) P.o[o.id] = recOf(o, OK_); });
      p.items.forEach((it) => { if (!P.i[it.id]) P.i[it.id] = it.auto || it.kg || it.km ? recOf(it, IK) : 'u'; });
    },
    /** Ar objekto laukas (ar daiktas) – žmogaus pasirinkimas. */
    isUser(p, kind, o, key) {
      const P = p.prov && p.prov[kind];
      const rec = P && P[o.id];
      if (rec === 'u') return true;
      if (!rec) return false;
      if (kind === 'i') return IK.some((k) => rec[k] !== undefined && rec[k] !== val(o, k));
      return rec[key] !== undefined && rec[key] !== val(o, key);
    },
    mark(p, kind, o, keys) { const P = p.prov[kind]; if (P[o.id] === 'u' || !P[o.id]) P[o.id] = {}; keys.forEach((k) => (P[o.id][k] = val(o, k))); },
  };
  N.Prov = Prov;

  /* ================= Pritaikymas ================= */
  const KITCHEN = new Set(['kitchenCorner', 'kitchenCornerLow', 'kitchen', 'kitchenLow', 'kitchenTall', 'island', 'islandSeat', 'kitchenL', 'kitchenUpper', 'katKitLow']);
  const NO_TOP = new Set(['kitchenTall', 'kitchenUpper']);
  const NO_SWAP = new Set(['floorLamp', 'tableLamp']); // laisvai stovintys šviestuvai – tik spalva (baldų patikra jiems taiko kitas taisykles)
  const DRY_NIGHT = new Set(['bedroom', 'kids', 'office', 'wardrobe', 'gym', 'cinema']);
  const SKIP_ROOM = new Set(['garage', 'sauna']);
  const UTIL = new Set(['tech', 'storage']);
  const LISTS = { living: ['living', 'dining'], kitchen: ['dining', 'living'], dining: ['dining', 'living'], room: ['living', 'dining'], bedroom: ['bedroom'], bath: ['bath'], wc: ['bath'], laundry: ['bath'] };
  const listOf = (S, k) => (k === 'bath' ? S.bath.items : S[k] || []);
  const modelOf = (cat) => (N.ITEMS[cat] || {}).model;
  /** Kurioje patalpoje daiktas. */
  const roomAt = (p, it) => p.rooms.find((r) => r.level === (it.level || 0) && !N.isOutdoor(r) && r.pts.length >= 3 && N.G.inPoly([it.x, it.y], r.pts));
  /** Pirmas paketo elementas su tokiu pat 3D modeliu (sofa → sofa, lova → lova…). */
  // giminingi modeliai: kampinei sofai, apvaliam staliukui ir pan. paketo elementas nekeičiamas, bet perimama jo spalva
  const FAMILY = { sofaL: 'sofa', sofaU: 'sofa', roundTable: 'table', table: 'roundTable', diningRound: 'dining', dining: 'diningRound', loungeChair: 'armchair', armchair: 'loungeChair', ceilingLight: 'pendant', pendant: 'ceilingLight' };
  function packItemFor(S, model, rtype, fam) {
    const keys = LISTS[rtype] || [];
    for (const want of fam ? [model, FAMILY[model]] : [model]) {
      if (!want) continue;
      for (const k of keys) for (const x of listOf(S, k)) { const m = mapOf(x.id); if (m && m.kind === 'item' && modelOf(m.ref) === want) return { id: x.id, ref: m.ref, family: want !== model }; }
    }
    return null;
  }
  /** Lubinis šviestuvas kambariams be paketo baldų (STY-05): miegamojo, tada vonios lubinis; jei paketas jo neturi – pakabinamas. */
  function packLight(S, model) {
    const all = [].concat(S.bedroom, S.bath.items, S.living, S.dining);
    const by = (mod) => all.map((x) => ({ id: x.id, m: mapOf(x.id) })).find((x) => x.m && x.m.kind === 'item' && modelOf(x.m.ref) === mod);
    return by(model) || by('ceilingLight') || by('pendant') || by('spot');
  }
  const doorSkip = (o) => { const dt = N.DOOR_TYPES[o.type] || {}; return o.type === 'opening' || dt.ext || dt.style === 'garage' || dt.style === 'sliding' || dt.style === 'double' || o.type === 'int-sauna'; };

  function apply(p, id, opts = {}) {
    const S = get(id);
    if (!S) return null;
    if (!p.prov || p.prov.v !== 1) Prov.baseline(p);
    else Prov.sync(p);
    const over = !!opts.override;
    const res = { changed: 0, kept: 0, keptItems: 0, rooms: 0, items: 0, doors: 0 };
    const M = N.MAT;
    const setR = (r, k, v) => {
      const cur = val(r, k), nv = JSON.stringify(v == null ? null : v);
      if (cur === nv) return false;
      if (!over && Prov.isUser(p, 'r', r, k)) { res.kept++; return false; }
      if (v == null) delete r[k]; else r[k] = v;
      Prov.mark(p, 'r', r, [k]); res.changed++;
      return true;
    };
    const skirt = mapOf(S.skirting) && mapOf(S.skirting).kind === 'skirting' ? S.skirting : null;
    p.rooms.forEach((r) => {
      if (N.isOutdoor(r) || SKIP_ROOM.has(r.type)) return;
      const T = N.ROOM_TYPES[r.type] || {};
      const wet = !!T.wet || r.type === 'bath' || r.type === 'wc' || r.type === 'laundry';
      const fl = wet || UTIL.has(r.type) ? S.bath.floor : DRY_NIGHT.has(r.type) ? S.floorNight || S.floor : S.floor;
      let n = 0;
      if (M[fl] && setR(r, 'floor', fl)) n++;
      if (M[S.walls] && setR(r, 'wall', S.walls)) n++;
      if (r.type === 'living') { const a = S.accent && M[S.accent.id] ? S.accent.id : null; if (setR(r, 'accent', a)) n++; }
      else if (r.type === 'bedroom') { const a = S.accentBedroom && M[S.accentBedroom] ? S.accentBedroom : null; if (setR(r, 'accent', a)) n++; }
      if (wet && M[S.bath.walls]) { const t = Object.assign({ h: r.type === 'bath' ? 'full' : 120 }, r.tile || {}, { mat: S.bath.walls }); if (setR(r, 'tile', t)) n++; }
      if (skirt && !wet && setR(r, 'skirt', skirt)) n++;
      if (n) res.rooms++;
    });
    // durys: tipas, spalva (katalogo variantas) ir rankena
    const dm = mapOf(S.door), dType = dm && dm.kind === 'door' ? dm.ref : null, dHex = hexOf(S.door);
    const hdl = mapOf(S.handle) && N.HANDLES && N.HANDLES[S.handle] ? S.handle : null;
    p.openings.forEach((o) => {
      if (o.kind !== 'door' || doorSkip(o)) return;
      const want = { type: dType || o.type, color: dHex || o.color, handle: hdl || o.handle };
      if (OK_.every((k) => val(o, k) === JSON.stringify(want[k]))) return;
      if (!over && OK_.some((k) => Prov.isUser(p, 'o', o, k))) { res.kept++; return; }
      Object.assign(o, want);
      Prov.mark(p, 'o', o, OK_); res.changed++; res.doors++;
    });
    // daiktai: virtuvės fasadai ir stalviršis, paketo baldai ir šviestuvai, užuolaidos
    const front = S.kitchen.fronts[0] && hexOf(S.kitchen.fronts[0].id);
    const wt = M[S.kitchen.worktop] ? S.kitchen.worktop : null;
    const curtain = S.textile[0] && mapOf(S.textile[0].id);
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || c.outdoor || c.stairs) return;
      const model = c.model;
      const r = roomAt(p, it);
      if (!r || SKIP_ROOM.has(r.type)) return;
      let want = null;
      if (KITCHEN.has(model)) {
        want = { cat: it.cat, color: front || it.color, top: !NO_TOP.has(model) && wt ? wt : it.top };
      } else {
        let pk = packItemFor(S, model, r.type, true);
        if (!pk && (model === 'ceilingLight' || model === 'pendant') && !LISTS[r.type]) { const l = packLight(S, model); if (l) pk = { id: l.id, ref: l.m.ref }; }
        if (!pk && model === 'curtain' && curtain && curtain.kind === 'item') pk = { id: S.textile[0].id, ref: curtain.ref };
        if (!pk) return;
        const nd = N.ITEMS[pk.ref], cur = N.itemDims(it);
        // tas pats modelis ir ne didesnis (iki 15 cm mažesnis) – keičiamas pats katalogo elementas (nugarėlė lieka prie sienos);
        // didesnis įlįstų į sieną ar kitą baldą – tada tik spalva iš paketo
        const close = nd && !pk.family && !NO_SWAP.has(model) && nd.w <= cur.w + 1 && nd.d <= cur.d + 1 && nd.w >= cur.w - 15 && nd.d >= cur.d - 15;
        want = close ? { cat: pk.ref, color: hexOf(pk.id), top: it.top, dd: cur.d - nd.d } : { cat: it.cat, color: hexOf(pk.id), top: it.top };
      }
      if (IK.every((k) => val(it, k) === JSON.stringify(want[k] == null ? null : want[k]))) return;
      if (!over && Prov.isUser(p, 'i', it, 'cat')) { res.kept++; res.keptItems++; return; }
      if (want.cat !== it.cat) {
        it.cat = want.cat; delete it.w; delete it.d; delete it.size;
        if (want.dd > 0.5) { const v = N.G.rot([0, -want.dd / 2], ((it.rot || 0) * Math.PI) / 180); it.x = Math.round((it.x + v[0]) * 10) / 10; it.y = Math.round((it.y + v[1]) * 10) / 10; }
      }
      if (want.color) it.color = want.color;
      if (want.top) it.top = want.top;
      Prov.mark(p, 'i', it, IK); res.changed++; res.items++;
    });
    p.stylePack = id;
    return res;
  }

  /** Viso namo kainos pokytis (T) pritaikius paketą – tas pats skaičiavimas kaip sąmata (N.estimate). */
  function delta(p, id, opts = {}, base) {
    try {
      const q = N.clone(p);
      q._rev = (p._rev || 0) + 200000 + Math.floor(Math.random() * 1e6);
      apply(q, id, opts);
      const a = base != null ? base : N.estimate(p).total;
      return N.estimate(q).total - a;
    } catch (e) { console.warn(e); return null; }
  }

  /* ================= ΔE2000 (STY-04) ================= */
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lab(hex) {
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const [R, G_, B] = hexRgb(hex).map(lin);
    const X = (R * 0.4124 + G_ * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G_ * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G_ * 0.1192 + B * 0.9505) / 1.08883;
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const fx = f(X), fy = f(Y), fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  /** CIEDE2000 (Sharma, Wu, Dalal 2005). */
  function dE2000(h1, h2) {
    const [L1, a1, b1] = lab(h1), [L2, a2, b2] = lab(h2);
    const rad = Math.PI / 180, deg = 180 / Math.PI;
    const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
    const G7 = Math.pow(Cm, 7), Gf = 0.5 * (1 - Math.sqrt(G7 / (G7 + Math.pow(25, 7))));
    const a1p = a1 * (1 + Gf), a2p = a2 * (1 + Gf);
    const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
    const hp = (a, b) => (a === 0 && b === 0 ? 0 : ((Math.atan2(b, a) * deg) + 360) % 360);
    const h1p = hp(a1p, b1), h2p = hp(a2p, b2);
    const dL = L2 - L1, dC = C2p - C1p;
    let dh = 0;
    if (C1p * C2p !== 0) { dh = h2p - h1p; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
    const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
    let hm = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360; hm /= 2; }
    const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
    const dTh = 30 * Math.exp(-Math.pow((hm - 275) / 25, 2));
    const Rc = 2 * Math.sqrt(Math.pow(Cmp, 7) / (Math.pow(Cmp, 7) + Math.pow(25, 7)));
    const Sl = 1 + (0.015 * Math.pow(Lm - 50, 2)) / Math.sqrt(20 + Math.pow(Lm - 50, 2)), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
    const Rt = -Math.sin(2 * dTh * rad) * Rc;
    return Math.sqrt(Math.pow(dL / Sl, 2) + Math.pow(dC / Sc, 2) + Math.pow(dH / Sh, 2) + Rt * (dC / Sc) * (dH / Sh));
  }
  const DE_MAX = 25, NEUTRAL_C = 10; // neutralus – maža chroma C*ab (baltos, pilkos, juodos)
  const chroma = (hex) => { const [, a, b] = lab(hex); return Math.hypot(a, b); };
  const itemHex = (it) => { const c = N.ITEMS[it.cat] || {}; return (it.color || c.color || (c.colors && c.colors[0] && c.colors[0][0]) || '').toLowerCase() || null; };
  /** Elemento spalvos patikra su projekto paketu: null – paketo nėra arba spalva netaikoma. */
  function check(p, it, packId) {
    const id = packId || (p && p.stylePack);
    const S = get(id);
    const c = it && N.ITEMS[it.cat];
    if (!S || !c || c.stairs || c.outdoor || c.ceiling) return null;
    const hex = itemHex(it);
    if (!hex || !/^#[0-9a-f]{3,6}$/.test(hex)) return null;
    const pal = palette(id);
    let best = null;
    pal.forEach((x) => { const d = dE2000(hex, x.hex); if (!best || d < best.dE) best = { dE: d, role: x.role, hex: x.hex, id: x.id }; });
    const neutral = chroma(hex) < NEUTRAL_C;
    const ok = neutral || best.dE <= DE_MAX;
    return { ok, neutral, hex, dE: Math.round(best.dE * 10) / 10, nearest: best, pack: id, name: S.name, alts: ok ? [] : alternatives(p, it, id) };
  }
  /** 3 alternatyvos iš paketo: paketo to paties tipo elementai, šio elemento spalvos, kurios dera, paletės spalva. */
  function alternatives(p, it, id) {
    const S = get(id), c = N.ITEMS[it.cat] || {};
    const out = [], seen = new Set();
    const pal = palette(id);
    const fits = (hex) => chroma(hex) < NEUTRAL_C || pal.some((x) => dE2000(hex, x.hex) <= DE_MAX);
    const push = (o) => { const k = o.cat + '|' + o.color; if (seen.has(k) || out.length >= 3) return; seen.add(k); out.push(o); };
    const r = roomAt(p, it);
    const lists = [].concat(...Object.keys(LISTS).map((k) => LISTS[k]).flat().filter((v, i, a) => a.indexOf(v) === i).map((k) => listOf(S, k)), S.textile);
    // 1) paketo elementai su tuo pačiu 3D modeliu (pirmiausia – šios patalpos sąrašas)
    const pref = r && LISTS[r.type] ? [].concat(...LISTS[r.type].map((k) => listOf(S, k))) : [];
    pref.concat(lists).forEach((x) => { const m = mapOf(x.id); if (m && m.kind === 'item' && (modelOf(m.ref) === c.model || modelOf(m.ref) === FAMILY[c.model])) push({ cat: m.ref, color: hexOf(x.id), id: x.id, name: (row(x.id) || {}).name, price: priceOf(x.id), kind: 'pack' }); });
    // 2) to paties elemento spalvų variantai, kurie dera su palete
    (c.colors || []).map(([h, nm]) => ({ h: h.toLowerCase(), nm })).filter((x) => fits(x.h)).sort((a, b) => Math.min(...pal.map((q) => dE2000(a.h, q.hex))) - Math.min(...pal.map((q) => dE2000(b.h, q.hex))))
      .forEach((x) => { const v = c.kat && c.kat.vars ? c.kat.vars.find((q) => (q.hex || '').toLowerCase() === x.h) : null; push({ cat: it.cat, color: x.h, id: v ? v.id : null, name: (c.name || it.cat) + ', ' + String(x.nm || '').toLowerCase(), price: v ? v.price : null, kind: 'color' }); });
    // 3) paletės spalvos (tekstilė, medis, akcentas)
    pal.forEach((x) => push({ cat: it.cat, color: x.hex, id: x.id, name: (c.name || it.cat) + ' – ' + x.role.toLowerCase() + ' spalva', price: null, kind: 'palette' }));
    return out;
  }

  /* ================= Kortelės ir skydelis ================= */
  let cache = { k: null, v: {}, base: null };
  function deltaCached(p, id) {
    const k = (p.id || '') + '|' + p._rev;
    if (cache.k !== k) cache = { k, v: {}, base: null };
    if (!(id in cache.v)) {
      if (cache.base == null) cache.base = N.estimate(p).total;
      cache.v[id] = delta(p, id, {}, cache.base);
    }
    return cache.v[id];
  }
  /** Viso namo pokyčiai skaičiuojami po vieną fone (kiekvienas – visa sąmata), kad apdailos skydelis nestrigtų po kiekvieno pakeitimo. */
  let timer = null;
  function fillDeltas(p) {
    if (timer) return;
    const step = () => {
      timer = null;
      const app = N.App;
      if (!app || app.p !== p || !document.querySelector('.sp-card')) return;
      const k = (p.id || '') + '|' + p._rev;
      if (cache.k !== k) cache = { k, v: {}, base: null };
      const id = D.order.find((x) => !(x in cache.v));
      if (!id) return;
      deltaCached(p, id);
      const el = document.querySelector(`.sp-card[data-pack-card="${id}"] .sp-delta`);
      if (el) { const dv = cache.v[id]; el.className = 'sp-delta ' + (dv > 0 ? 'up' : dv < 0 ? 'dn' : ''); el.dataset.packDelta = dv == null ? '' : r0(dv); el.textContent = tr('Visas namas') + ': ' + fmtD(dv); }
      timer = setTimeout(step, 20);
    };
    timer = setTimeout(step, 30);
  }
  const fmtT = (v) => (N.fmtT ? N.fmtT(v) : r0(v) + ' €');
  const fmtD = (v) => (v == null ? '—' : Math.abs(v) < 1 ? tr('kaina nesikeičia') : (v > 0 ? '+' : '−') + fmtT(Math.abs(v)).replace(/^[−-]/, ''));
  const CSS = `.sp-cards{display:grid;grid-template-columns:1fr;gap:10px}.sp-card{border:1px solid var(--line,#e2e2e2);border-radius:10px;padding:8px;background:var(--card,#fff)}
.sp-card.on{border-color:var(--acc,#2f6fde);box-shadow:0 0 0 1px var(--acc,#2f6fde) inset}.sp-img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px;background:#eee}
.sp-pal{display:flex;height:14px;border-radius:4px;overflow:hidden;margin:6px 0;border:1px solid rgba(0,0,0,.12)}.sp-badge{font-style:normal;font-size:11px;padding:1px 7px;border-radius:9px;background:#fff3bf;color:#7a5b00}.sp-pal i{flex:1}.sp-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.sp-rooms{width:100%;font-size:12px;border-collapse:collapse;margin:4px 0}.sp-rooms td{padding:1px 0}.sp-rooms td:last-child{text-align:right;white-space:nowrap}
.sp-delta{font-weight:600;margin:4px 0}.sp-delta.up{color:var(--bad,#c92a2a)}.sp-delta.dn{color:var(--ok,#2b8a3e)}.sp-warn{border-left:3px solid var(--warn,#e8590c);padding:4px 8px;background:rgba(232,89,12,.06)}
.sp-alts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.sp-alts button{display:flex;align-items:center;gap:6px}.sp-alts i{width:14px;height:14px;border-radius:3px;display:inline-block;border:1px solid rgba(0,0,0,.15)}`;
  function injectCss() { if (document.getElementById('sp-css')) return; const s = document.createElement('style'); s.id = 'sp-css'; s.textContent = CSS; document.head.appendChild(s); }
  function card(p, id) {
    const k = (p.id || '') + '|' + p._rev, known = cache.k === k && id in cache.v;
    const S = get(id), rp = roomPrices(id), dv = known ? cache.v[id] : undefined, th = N.STYLE_THUMBS && N.STYLE_THUMBS[id];
    const on = p.stylePack === id;
    let h = `<div class="sp-card${on ? ' on' : ''}" data-pack-card="${id}">`;
    if (th) h += `<img class="sp-img" src="${th}" alt="${esc(tr('Programos renderis: {n}', { n: S.name }))}">`;
    h += `<div class="sp-pal" title="${esc(tr('Paletė'))}">${palette(id).map((x) => `<i style="background:${x.hex}" title="${esc(x.role + ' · ' + x.hex.toUpperCase() + ' · ' + x.id)}"></i>`).join('')}</div>`;
    h += `<div class="sp-head"><b>${esc(S.name)}</b>${rp.todo ? `<i class="sp-badge" title="${esc(tr('{n} iš {m} elementų kainos – rinkos įvertis, dar tikslinamos', { n: rp.todo, m: rp.items }))}">${tr('preliminari kaina')}</i>` : ''}</div>`;
    h += `<p class="mu" style="margin:2px 0">${esc(S.note)}</p>`;
    h += dv === undefined ? `<div class="sp-delta" data-pack-wait="1">${tr('Visas namas')}: ${tr('skaičiuojama…')}</div>` : `<div class="sp-delta ${dv > 0 ? 'up' : dv < 0 ? 'dn' : ''}" data-pack-delta="${dv == null ? '' : r0(dv)}">${tr('Visas namas')}: ${fmtD(dv)}</div>`;
    h += `<table class="sp-rooms">${ROOM_LABEL.map(([k, nm]) => `<tr><td>${tr(nm)}</td><td data-pack-room="${k}">${fmtT(rp[k].t)}</td></tr>`).join('')}</table>`;
    h += `<button class="btn sm${on ? '' : ' pri'}" data-pack="${id}">${on ? tr('Pritaikytas ✓ – taikyti dar kartą') : tr('Taikyti')}</button></div>`;
    return h;
  }
  function packBlock(app) {
    injectCss();
    const p = app.p;
    let h = `<div class="sp-block"><h2>${tr('Interjero stiliaus paketai')}</h2><p class="mu">${tr('Paketas pakeičia numatytas ir autopiloto parinktas grindis, sienas, duris, grindjuostes, baldus, šviestuvus ir virtuvės fasadus konkrečiais katalogo elementais. Jūsų pačių pasirinkimai lieka. Prieš taikant išsaugoma versija, atšaukti – Ctrl+Z.')}</p>`;
    h += `<label class="cu-chk"><input type="checkbox" id="sp-over"${app._spOver ? ' checked' : ''}> ${tr('Perrašyti ir mano pasirinkimus')}</label>`;
    h += `<p class="mu" style="margin:4px 0">${tr('Patalpų kainos – etaloninės patalpos (medžiagos ir baldai + darbai, su PVM), viso namo pokytis – pagal šio projekto sąmatą.')}</p>`;
    h += `<div class="sp-cards">${D.order.map((id) => card(p, id)).join('')}</div></div>`;
    fillDeltas(p);
    return h;
  }
  /** Spalvų patikros blokas daikto skydelyje. */
  function warnBlock(app, o) {
    const r = check(app.p, o);
    if (!r || r.ok) return '';
    let h = `<div class="sp-warn" data-sp-warn="1"><h2>${tr('Nesiderina su stiliumi')}</h2><p class="mu" style="margin:0">${esc(tr('Spalva {hex} toli nuo paketo „{n}“ paletės: ΔE2000 = {d} (> 25) iki artimiausios spalvos „{r}“.', { hex: r.hex.toUpperCase(), n: r.name, d: String(r.dE).replace('.', ','), r: r.nearest.role }))}</p>`;
    if (r.alts.length) h += `<p class="mu" style="margin:6px 0 0">${tr('Alternatyvos iš paketo:')}</p><div class="sp-alts">${r.alts.map((a, i) => `<button class="btn sm" data-packalt="${i}" title="${esc(a.id || '')}"><i style="background:${a.color}"></i>${esc(a.name || a.cat)}${a.price ? ' · ' + fmtT(a.price) : ''}</button>`).join('')}</div>`;
    return h + '</div>';
  }

  N.StylePacks = { data: D, get, list: () => D.order.slice(), allIds, palette, roomPrices, apply, delta, check, alternatives, dE2000, lab, chroma, REF, DE_MAX, NEUTRAL_C, packBlock, warnBlock, _cache: () => cache };

  /* ================= Kabliai: kilmė per commit, kortelės stiliaus bloke, įspėjimas daikto skydelyje ================= */
  function hook() {
    const A = N.App;
    if (!A || A._spHooked) return !!A;
    A._spHooked = true;
    const c0 = A.commit, s0 = A.setProject;
    A.commit = function () { try { Prov.sync(this.p); } catch (e) { console.warn(e); } return c0.apply(this, arguments); };
    A.setProject = function (p, fresh) { const r = s0.apply(this, arguments); try { if (this.p && (!this.p.prov || this.p.prov.v !== 1)) { Prov.baseline(this.p); this.hist.reset(this.p); } } catch (e) { console.warn(e); } return r; };
    if (A.p && !A.p.prov) Prov.baseline(A.p);
    const U = N.CatUI;
    if (!U) return true;
    const sb = U.styleBlock, ie = U.itemExtra, ck = U.click, oa = U.onAdd, inp = U.input;
    U.styleBlock = function (app) { return packBlock(app) + sb.apply(this, arguments); };
    U.itemExtra = function (app, o, c) { return warnBlock(app, o) + ie.apply(this, arguments); };
    U.onAdd = function (o, c) {
      const r = oa.apply(this, arguments);
      try { const app = N.App, k = app.p && check(app.p, o); if (k && !k.ok) setTimeout(() => app.toast(tr('Nesiderina su stiliumi „{n}“: spalva toli nuo paletės (ΔE2000 {d}). Alternatyvos – daikto skydelyje.', { n: k.name, d: String(k.dE).replace('.', ',') })), 50); } catch (e) { console.warn(e); }
      return r;
    };
    if (inp) U.input = function (app, el) { if (el && el.id === 'sp-over') { app._spOver = el.checked; return true; } return inp.apply(this, arguments); };
    U.click = function (app, b) {
      const d = b.dataset, p = app.p;
      if (d.pack) {
        if (app.locked) { app.lockedToast(); return true; }
        const S = get(d.pack);
        const chk = document.getElementById('sp-over');
        const over = chk ? chk.checked : !!app._spOver;
        const dv = over ? null : deltaCached(p, d.pack);
        if (N.Store && N.Store.saveVersion) { try { N.Store.saveVersion(p, tr('Prieš stiliaus paketą „{n}“', { n: S.name }), false); } catch (e) { console.warn(e); } }
        const res = apply(p, d.pack, { override: over });
        p._rev = (p._rev || 0) + 1;
        app.toast(tr('Pritaikytas paketas „{n}“: pakeista {c}', { n: S.name, c: res.changed }) + (res.kept ? tr(', jūsų pasirinkimų palikta {k}', { k: res.kept }) : '') + (dv != null && Math.abs(dv) >= 1 ? tr(', sąmata {d}', { d: fmtD(dv) }) : '') + '. ' + tr('Atšaukti – Ctrl+Z.'));
        app.commit();
        return true;
      }
      if (d.packalt != null && app.sel && app.sel.kind === 'item') {
        if (app.locked) { app.lockedToast(); return true; }
        const o = app.selObj(), k = o && check(p, o), a = k && k.alts[+d.packalt];
        if (!a) return true;
        if (a.cat !== o.cat) { o.cat = a.cat; delete o.w; delete o.d; delete o.size; }
        o.color = a.color;
        app.commit();
        return true;
      }
      return ck.apply(this, arguments);
    };
    return true;
  }
  if (!hook()) window.addEventListener('DOMContentLoaded', hook);
})();
