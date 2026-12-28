/* N.Core.site (ARCHITEKTURA-v2 e) dalis ir E8, agentas S4): aplinkos objektai – geometrija, konfigūracija ir išvesti kiekiai.
   Objektas p.site.objects[i] = { id, kind, geom: { t: 'point'|'line'|'polygon', pts: [[x, y], …] (absoliutūs cm), closed? }, cfg: {…}, ref? }.
   Rūšys (kind): plant, hedge, lawn, bed, paving, deck, fence, wall, pool, light, furniture.
   v1 šaltiniai (sklypo tvora p.site.fence, lauko zonos p.rooms su lauko tipu, lauko daiktai p.items, likusio sklypo veja) – „susieti“
   objektai su ref ('fence' | 'room:<id>' | 'item:<id>' | 'lawn-rest'): jų geometrija kaskart imama iš v1 šaltinio (v1 UI, 3D ir planas
   jų nekeičia), o p.site.objects saugo id, rūšį, ref ir autoriaus cfg (pvz., pagrindo tipą, stulpų žingsnį). Laisvi objektai (be ref) –
   tik p.site.objects (kuria N.Core.site.add).
   Kiekiai (D): N.Core.site.derive(p, ctx?) → { objs: [{ id, kind, ref, geom, cfg, q: {…}, lines: [{ code, qty, unit, name, mult, basis, el, level, incl? }] }], lines }.
   Eilutės – sąmatos etapas „landscape“ (estimate.js jas prideda tiesiogiai; kitur kiekių nebeskaičiuojama).
   Kainos – kainų lentelės lapas „Aplinka“ (rev 65; prices-site.js → site-prices.js, kodai AUG-, DNG-, TVR-, TER-, BAS-, LAP-, LBA-, KIT-),
   kitur – „Katalogo“ lapas (PAR-06 gruntas, PAM-08 atraminė sienutė, ELE-41 kabelis, APL-…); be eilutės lape – APL-* įvertinimai
   (src 'est', GRK-06 intervalas). Kas įeina į lapo kainą, rodoma kaip komponento eilutė su kiekiu ir 0 € („kaina įskaičiuota: …“):
     dangos skalda ir smėlis – į DNG-02 (žvyro dangai – į DNG-04), terasos sijos – į TER-0x, sodinimo duobė – į augalo eilutę,
     tvoros stulpai – į TVR-01 (tik kiekis), baseino vonia, kraštas ir įranga – į BAS-01.
   Atskirai įkainojama (lapo pastabos „atskirai“): pagrindas trinkelėms DNG-02, bortai DNG-05, aplinkos iškasa APL-ZEM-01 (est – lape eilutės nėra; ne rūsio PAM-04), terasos poliai TER-04,
   vartų pamatas TVR-05 ir automatika TVR-06, augalinis gruntas PAR-06, šviestuvų kabelis ELE-41.
   Migracija: N.Core.site.migrate(p, note) – kviečiama iš core/migrate.js (kablys), idempotentiška; v1 laukai nekeičiami.
   Įkeliamas prieš model.js; N.G, N.sitePolygon, N.Core.itemLines, N.Core.areas skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const G = () => N.G;
  const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);
  const r2 = (v) => Math.round(v * 100) / 100;
  const nf = (v, d = 2) => (N.fmtN ? N.fmtN(v, d) : String(+(+v).toFixed(d)));

  const KINDS = {
    plant: { geom: 'point', name: 'Augalas' }, hedge: { geom: 'line', name: 'Gyvatvorė' }, lawn: { geom: 'polygon', name: 'Veja' },
    bed: { geom: 'polygon', name: 'Gėlynas' }, paving: { geom: 'polygon', name: 'Danga' }, deck: { geom: 'polygon', name: 'Terasa' },
    fence: { geom: 'line', name: 'Tvora' }, wall: { geom: 'line', name: 'Atraminė sienutė' }, pool: { geom: 'polygon', name: 'Baseinas' },
    light: { geom: 'point', name: 'Lauko šviestuvas' }, furniture: { geom: 'point', name: 'Lauko baldas' },
    garland: { geom: 'line', name: 'Girlianda' }, ramp: { geom: 'line', name: 'Įkasta nuovaža' }, raindrain: { geom: 'line', name: 'Lietaus nuvedimas' }, path: { geom: 'line', name: 'Takas' }, pond: { geom: 'polygon', name: 'Tvenkinys' }, // L (sodas): takas = linija + plotis; tvenkinys = laisvos formos poligonas
  };
  /** Numatytosios konfigūracijos (prielaidos – tikslinamos). Ilgiai – cm, storiai – cm. */
  const DEF = {
    plant: { cat: 'tree', mulchD: 100 },
    hedge: { price: 'AUG-03', mult: 1, density: 2, h: 160 },
    lawn: { type: 'sown', topsoil: 5 },
    bed: { density: 6, mulch: true },
    paving: { mat: 'out-paving', base: 'foot' },
    deck: { mat: 'out-deck', joist: 40, pile: 150, h: 30 },
    fence: { family: 'fence-panel', h: 150, step: 250, gates: [], auto: true },
    wall: { h: 60 },
    pool: { depth: 150, type: 'concrete', heat: false },
    light: { cat: 'lamp-out', watt: 10 },
    furniture: { cat: 'bench' },
    path: { w: 100, mat: 'out-paving', base: 'foot' },
    ramp: { w: 300, z1: -300, wall: true, mat: 'out-paving', base: 'foot' },
    pond: { depth: 80 },
    garland: { type: 'led', h: 250 },
    raindrain: { d: 110, depth: 80 },
  };
  /** Dangos pagrindas (cm): danga, smėlis, skalda. foot – pėsčiųjų, car – automobilių, gravel – birios dangos. */
  const BASE = { foot: { cover: 6, sand: 5, gravel: 20, name: 'pėsčiųjų' }, car: { cover: 8, sand: 5, gravel: 30, name: 'automobilių' }, gravel: { cover: 5, sand: 0, gravel: 15, name: 'birios dangos' } };
  /** Augalų sodinimo duobės (cm) ir mulčio skersmuo pagal 3D modelį. */
  const PLANT = { tree: [80, 80, 60, 100], conifer: [80, 80, 60, 100], bush: [40, 40, 40, 60], plant: [30, 30, 30, 40] };
  const plantType = (cat) => { const s = ((N.ITEMS || {})[cat] || {}).sym; return s === 'tree' || s === 'conifer' ? s : s === 'bush' ? 'bush' : 'plant'; };
  /** Kurie lauko daiktai yra kokios rūšies objektai (likę lauko daiktai – furniture). */
  const ITEM_KIND = (it, c) => (c.sym === 'tree' || c.sym === 'conifer' || c.sym === 'bush' || it.cat === 'flowerpot-out' ? 'plant' : it.cat === 'hedge' ? 'hedge' : it.cat === 'flowerbed' ? 'bed' : c.sym === 'light' ? 'light' : 'furniture');
  /** Lauko zona (v1 kambarys) → rūšis ir numatytoji konfigūracija. */
  const zoneKind = (r) => {
    const T = (N.ROOM_TYPES || {})[r.type] || {}, m = (N.MAT || {})[r.floor || T.floor] || {};
    if (r.type === 'lawn' || m.price === 'APL-05' || m.price === 'AUG-05') return ['lawn', {}];
    if (r.type === 'pool' || m.tex === 'water') return ['pool', {}];
    if (m.price === 'APL-06' || /^TER-0[1-3]$/.test(m.price || '') || m.tex === 'deck') return ['deck', {}];
    if (r.type === 'driveway') return ['paving', { base: 'car' }];
    if (r.type === 'gravel' || m.price === 'APL-04' || m.price === 'DNG-04') return ['paving', { base: 'gravel' }];
    return ['paving', { base: 'foot' }];
  };

  /* ---------- Geometrija ---------- */
  const lineLen = (pts, closed) => { let s = 0; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) s += G().dist(pts[i], pts[(i + 1) % pts.length]); return s; };
  const area = (pts) => G().absArea(pts) / 1e4;
  /** Taškas linijoje atstumu s (cm) nuo pradžios. */
  const pointAt = (pts, closed, s) => {
    const n = pts.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = G().dist(a, b);
      if (s <= L || i === n - 1) { const t = L ? Math.max(0, Math.min(1, s / L)) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      s -= L;
    }
    return pts[0];
  };
  /** Taško projekcija į liniją: atstumas nuo pradžios (cm). */
  const along = (pts, closed, q) => {
    let best = null, acc = 0;
    const n = pts.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = G().dist(a, b);
      const pr = G().proj(a, b, q);
      if (!best || pr.d < best.d) best = { d: pr.d, s: acc + pr.tc * L };
      acc += L;
    }
    return best ? best.s : 0;
  };
  /** Tvoros stulpai: linija dalijama vartais į ruožus, ruožai – lūžio taškais į tiesias atkarpas; kiekvienai atkarpai ⌈l / žingsnis⌉ + 1 stulpų
      (bendri galai skaičiuojami kartą; vartų kraštai – ruožų galai). Grąžina { L, gatesLen, runs: [[s0, s1]], posts: [s…] }. */
  function fencePosts(pts, closed, step, gates) {
    const L = lineLen(pts, closed);
    const gs = (gates || []).map((g) => [Math.max(0, g.at - g.w / 2), Math.min(L, g.at + g.w / 2)]).filter((g) => g[1] > g[0]).sort((a, b) => a[0] - b[0]);
    // ruožai be vartų
    let runs = [], cur = 0;
    gs.forEach(([a, b]) => { if (a > cur + 1) runs.push([cur, a]); cur = Math.max(cur, b); });
    if (cur < L - 1) runs.push([cur, L]);
    if (closed && runs.length > 1 && gs.length && runs[0][0] < 1 && runs[runs.length - 1][1] > L - 1) { const last = runs.pop(); runs[0] = [last[0] - L, runs[0][1]]; } // uždara linija: ruožas per pradžią
    // lūžio taškų atstumai
    const brk = [0];
    for (let i = 1; i < pts.length - (closed ? 0 : 1); i++) brk.push(brk[i - 1] + G().dist(pts[i - 1], pts[i]));
    const posts = new Set();
    const key = (s) => Math.round((closed ? ((s % L) + L) % L : s) * 10) / 10;
    runs.forEach(([s0, s1]) => {
      const cuts = [s0];
      brk.forEach((b) => { [b, b - L].forEach((bb) => { if (bb > s0 + 1 && bb < s1 - 1) cuts.push(bb); }); });
      cuts.push(s1);
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length - 1; i++) {
        const l = cuts[i + 1] - cuts[i], n = Math.max(1, Math.ceil(l / step - 1e-9));
        for (let k = 0; k <= n; k++) posts.add(key(cuts[i] + (l * k) / n));
      }
    });
    gs.forEach(([a, b]) => { posts.add(key(a)); posts.add(key(b)); });
    const gatesLen = gs.reduce((s, g) => s + g[1] - g[0], 0);
    return { L, gatesLen, runs, posts: [...posts].sort((a, b) => a - b) };
  }
  /** Vartų vieta prie sklypo ribos: įvažiavimo centras, kitaip lauko durys, kitaip namo pietinės sienos vidurys (tas pats 3D vaizde). */
  function gatePoint(p) {
    { const sg = p.site && p.site.gate; if (sg && isFinite(sg.x) && isFinite(sg.y)) return [sg.x, sg.y]; } // KIEMAS SKAIČIAIS: vartų vieta nurodyta ranka
    const drv = (p.rooms || []).find((r) => r.type === 'driveway' && r.pts && r.pts.length >= 3);
    if (drv) return G().centroid(drv.pts);
    try {
      const ground = N.groundLevels ? N.groundLevels(p) : [0];
      const g0 = N.levelGeom(p, ground.length ? ground[0] : 0);
      // naujas namas 40: įvažiavimas – prie garažo vartų (ar pravažiavimo), ne prie pirmų lauko durų (svetainės)
      const gd = g0.openings.find((at) => at.wall && at.o.kind === 'door' && ((N.DOOR_TYPES[at.o.cat || at.o.type] || {}).style === 'garage' || at.o.type === 'garage'));
      if (gd) return [gd.o.x, gd.o.y];
      const ed = g0.openings.find((at) => at.wall && at.o.kind === 'door' && N.DOOR_TYPES[at.o.cat] && N.DOOR_TYPES[at.o.cat].ext);
      if (ed) return [ed.o.x, ed.o.y];
    } catch (e) { /* be namo */ }
    const bb = N.houseBBox ? N.houseBBox(p) : { x0: 0, x1: 0, y1: 0 };
    return [(bb.x0 + bb.x1) / 2, bb.y1];
  }
  /** Mažiausias atstumas (cm) nuo taško iki namo kontūro (pirmo antžeminio aukšto patalpų kraštinės). */
  function distToHouse(p, q) {
    let best = Infinity;
    (p.rooms || []).filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => {
      if (G().inPoly(q, r.pts)) best = 0;
      for (let i = 0; i < r.pts.length; i++) best = Math.min(best, G().proj(r.pts[i], r.pts[(i + 1) % r.pts.length], q).d);
    });
    return isFinite(best) ? best : 0;
  }
  /** Daikto kontūras (pasuktas stačiakampis) ir ašis. */
  const itemRect = (it, dm) => {
    const a = ((it.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), hw = dm.w / 2, hd = dm.d / 2;
    const P = (x, y) => [it.x + x * c - y * s, it.y + x * s + y * c];
    return { poly: [P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)], axis: [P(-hw, 0), P(hw, 0)] };
  };

  /* ---------- Objektų sąrašas ---------- */
  /** v1 šaltinių susieti objektai (geometrija – iš v1, kaskart). */
  function v1Links(p) {
    const out = [], s = p.site || {};
    const F = (N.FENCES || {})[s.fence];
    if (F && F.price !== undefined && s.fence !== 'none' && N.sitePolygon) {
      const pts = N.sitePolygon(p);
      out.push({ ref: 'fence', kind: 'fence', geom: { t: 'line', pts, closed: true }, cfg: { family: s.fence, step: s.fenceStep || 250, h: s.fenceH || 150, product: s.fenceProduct, gateProduct: s.fenceGateProduct, gates: [{ at: along(pts, true, gatePoint(p)), w: (p.site && p.site.gateW) || 400, kind: F.style === 'hedge' ? 'gap' : 'gate' }].concat(p.site && p.site.wicket && isFinite(p.site.wicket.x) ? [{ at: along(pts, true, [p.site.wicket.x, p.site.wicket.y]), w: p.site.wicket.w || 100, kind: 'wicket' }] : []), gateType: s.fenceGate, auto: s.fenceAuto === false ? false : undefined } }); // X: gateType 'sliding' (numatyta) | 'swing'; auto – vartų automatika
    }
    (p.rooms || []).filter((r) => N.isOutdoor && N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => {
      const [kind, cfg] = zoneKind(r);
      out.push({ ref: 'room:' + r.id, kind, geom: { t: 'polygon', pts: r.pts.map((v) => [v[0], v[1]]) }, cfg, room: r });
    });
    (p.items || []).forEach((it) => {
      const c = (N.ITEMS || {})[it.cat];
      if (!c || !c.outdoor || c.stairs) return;
      const kind = ITEM_KIND(it, c), dm = N.itemDims ? N.itemDims(it) : { w: it.w || c.w, d: it.d || c.d, h: it.h || c.h };
      const R = itemRect(it, dm);
      const geom = kind === 'hedge' ? { t: 'line', pts: R.axis } : kind === 'bed' ? { t: 'polygon', pts: R.poly } : { t: 'point', pts: [[it.x, it.y]] };
      out.push({ ref: 'item:' + it.id, kind, geom, cfg: { cat: it.cat }, item: it, dm });
    });
    out.push({ ref: 'lawn-rest', kind: 'lawn', geom: { t: 'polygon', pts: N.sitePolygon ? N.sitePolygon(p) : [] }, cfg: { rest: true, topsoil: 0 } });
    return out;
  }
  const linkId = (ref) => 's-' + ref.replace(/[^A-Za-z0-9_-]/g, '-');
  /** Visi aplinkos objektai: laisvi (p.site.objects be ref) ir susieti (v1 šaltiniai + išsaugota jų cfg). p nekeičiamas. */
  function objects(p) {
    const stored = (p.site && Array.isArray(p.site.objects) ? p.site.objects : []).filter(isObj);
    const byRef = new Map(stored.filter((o) => o.ref).map((o) => [o.ref, o]));
    const res = [];
    v1Links(p).forEach((L) => {
      const st = byRef.get(L.ref);
      res.push(Object.assign({}, L, { id: st ? st.id : linkId(L.ref), cfg: Object.assign({}, DEF[L.kind], L.cfg, st && isObj(st.cfg) ? st.cfg : {}), linked: true }));
    });
    stored.filter((o) => !o.ref && KINDS[o.kind] && o.geom && Array.isArray(o.geom.pts) && o.geom.pts.length).forEach((o) => {
      const cfg = Object.assign({}, DEF[o.kind], o.cfg || {});
      if (o.kind === 'plant' && o.cfg && o.cfg.species && !o.cfg.cat && (N.ITEMS || {})[o.cfg.species]) cfg.cat = o.cfg.species; // GRK-27: lapo rūšis – katalogo daiktas tuo pačiu kodu
      res.push(Object.assign({}, o, { cfg, linked: false }));
    });
    return res;
  }

  /** Tako juosta: polilinija, išplėsta į abi puses per w/2 (cm) – poligonas (kairysis kraštas pirmyn, dešinysis atgal). Aštrių posūkių kampai – pagal vidurinę normalę. */
  function stripPoly(pts, w) {
    const h = (w || 100) / 2, n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      L.push([pts[i][0] - dy * h, pts[i][1] + dx * h]); R.push([pts[i][0] + dy * h, pts[i][1] - dx * h]);
    }
    return L.concat(R.reverse()).map((v) => [Math.round(v[0]), Math.round(v[1])]);
  }
  /** Objekto pėdsakas (poligonas cm): poligonai – patys, baldai ir kiti taškiniai – katalogo stačiakampis, linijos – juosta. */
  function footprint(o) {
    if (o.geom.t === 'polygon') return o.geom.pts;
    if ((o.kind === 'path' || o.kind === 'ramp') && o.geom.pts.length >= 2) return stripPoly(o.geom.pts, (o.cfg && o.cfg.w) || DEF[o.kind].w);
    const c = (N.ITEMS || {})[o.item ? o.item.cat : o.cfg.cat] || {};
    if (o.geom.t === 'point') {
      const it = o.item || { x: o.geom.pts[0][0], y: o.geom.pts[0][1], rot: o.cfg.rot || 0 }, dm = o.dm || { w: o.cfg.w || c.w || 50, d: o.cfg.d || c.d || 50 };
      return itemRect(it, dm).poly;
    }
    const a = o.geom.pts[0], b = o.geom.pts[o.geom.pts.length - 1], L2 = G().dist(a, b) || 1, w = o.kind === 'hedge' ? 70 : 20;
    const n = [(-(b[1] - a[1]) / L2) * (w / 2), ((b[0] - a[0]) / L2) * (w / 2)];
    return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
  }
  /** Dviejų poligonų sankirtos plotas, m² (taškų tinklelis ≤ 10 cm; kraštinės, lygiuotos su 10 cm tinkleliu, skaičiuojamos tiksliai). */
  function overlap(A, B) {
    const ba = G().bbox(A), bb = G().bbox(B);
    const x0 = Math.max(ba.x0, bb.x0), x1 = Math.min(ba.x1, bb.x1), y0 = Math.max(ba.y0, bb.y0), y1 = Math.min(ba.y1, bb.y1);
    if (x1 <= x0 || y1 <= y0) return 0;
    let st = 10;
    while (((x1 - x0) / st) * ((y1 - y0) / st) > 60000) st *= 2;
    let n = 0;
    for (let x = x0 + st / 2; x < x1; x += st) for (let y = y0 + st / 2; y < y1; y += st) if (G().inPoly([x, y], A) && G().inPoly([x, y], B)) n++;
    return (n * st * st) / 1e4;
  }

  /* ---------- Augalų biblioteka ir augimas (Modulis B) ----------
     Aukštis po t metų – logistinė kreivė h(t) = H / (1 + (H / h0 − 1) · e^(−r·t)), r = ln((H / h0 − 1) / (1 / 0,95 − 1)) / Y:
     h(0) = h0 (sodinimo aukštis), h(Y) = 0,95 · H (subrendęs), monotoniška. Lajos plotis auga proporcingai aukščiui: w(t) = W · h(t) / H.
     Dydžiai cm; Y – metai iki 95 % brandos; crown – brandaus lajos pločio ir aukščio santykis (prielaida – tikslinama). */
  const PLANTS = {
    liepa: { name: 'Liepa', cat: 'tree', plantH: 220, matureH: 2000, crown: 0.6, years: 40, deciduous: true },
    klevas: { name: 'Klevas', cat: 'tree', plantH: 200, matureH: 1500, crown: 0.7, years: 30, deciduous: true },
    berzas: { name: 'Beržas', cat: 'birch', plantH: 250, matureH: 1800, crown: 0.4, years: 25, deciduous: true },
    pusis: { name: 'Pušis', cat: 'pine', plantH: 300, matureH: 2000, crown: 0.4, years: 40 },
    egle: { name: 'Eglė', cat: 'conifer', plantH: 150, matureH: 2500, crown: 0.35, years: 40 },
    tuja: { name: 'Tuja „Smaragd“', cat: 'thuja', plantH: 120, matureH: 400, crown: 0.3, years: 15 },
    obelis: { name: 'Obelis', cat: 'tree-small', plantH: 180, matureH: 500, crown: 0.9, years: 15, deciduous: true },
    alyva: { name: 'Alyva', cat: 'lilac', plantH: 80, matureH: 350, crown: 0.8, years: 10, deciduous: true },
    hortenzija: { name: 'Šluotelinė hortenzija', cat: 'bush', plantH: 40, matureH: 180, crown: 1.0, years: 5, deciduous: true },
    gyvatvore: { name: 'Gyvatvorė (tujos)', cat: 'hedge', plantH: 110, matureH: 200, crown: 0.35, years: 8 },
  };
  const SPECIES_OF_CAT = { tree: 'liepa', 'tree-small': 'obelis', birch: 'berzas', pine: 'pusis', conifer: 'egle', thuja: 'tuja', lilac: 'alyva', bush: 'hortenzija', hedge: 'gyvatvore', 'flowerpot-out': 'hortenzija' };
  /** Aukštis (cm) po t metų. */
  function growH(h0, H, Y, t) {
    if (!(H > 0)) return h0;
    if (!(h0 > 0) || h0 >= 0.95 * H) { const a = Math.min(h0 || 0, H); return t <= 0 ? a : Math.max(a, 0.95 * H); }
    const r = Math.log((H / h0 - 1) / (1 / 0.95 - 1)) / Math.max(0.1, Y);
    return H / (1 + (H / h0 - 1) * Math.exp(-r * Math.max(0, t)));
  }
  /** Projekto rodomi metai: p.site.time.year (0–20) arba null – „kaip nubraižyta“ (brandūs augalai). */
  const yearOf = (p) => { const t = p && p.site && p.site.time; return t && t.year != null && isFinite(+t.year) ? +t.year : null; };
  const seasonOf = (p) => (p && p.site && p.site.time && p.site.time.season) || 'summer';
  /** Augalo parametrai: { species, h0, H, W, Y }. o – aplinkos objektas (susietas su daiktu arba laisvas). Susieto daikto nubraižytas dydis – brandus. */
  /* ---- Girliandos (L / sodas): komplektai su šaltiniu; kainos registruojamos N.PRICES (PriceBook skaito kvietimo metu).
     Kaina iš paieškos rezultatų puslapio (varle.lt, 2026-12-19) – būsena „Reikia patikrinti“; montavimas – savarankiškas (darbas 0 €, prielaida). */
  const GARLAND = {
    led: { code: 'APL-GIR-01', name: 'Lauko LED girlianda, 9,5 m (ProGarden)', len: 950, price: 28.99, solar: false, src: 'varle.lt: ProGarden lauko lempučių girlianda LED 9,5 m (10 vnt.) – 28,99 €', url: 'https://www.varle.lt/kaledines-girliandos/progarden-lauko-lempuciu-girlianda-led-95-m-10-vnt--41475015.html' },
    solar: { code: 'APL-GIR-02', name: 'Girlianda su saulės baterija, 10 m (LQWELL)', len: 1000, price: 21.99, solar: true, src: 'varle.lt: LQWELL lauko girliandos su saulės energija 10 m – 21,99 €', url: 'https://www.varle.lt/kaledines-girliandos/lqwell-lauko-girliandos-su-saules-energija-10-m--49832083.html' },
  };
  function regGarland() {
    if (!N.PRICES) return;
    Object.values(GARLAND).forEach((g) => {
      if (N.PRICES[g.code]) return;
      N.PRICES[g.code] = { m: g.price, d: 0, h: 0, u: 'kompl.', name: g.name, src: 'est', checked: false, status: 'Reikia patikrinti', source: g.src + ' (' + g.url + ')', date: '2026-12-19', tab: 'Aplinka (L)', note: 'kaina iš paieškos rezultato; montavimas savarankiškas – darbas 0 € (prielaida, tikslinama)' };
    });
  }
  /* ---- Tvorų gaminiai (X / Išorė: data/isore/tvoros.json → N.ISORE_DATA.tvoros, kraunama N.Isore.load('fences')) ----
     Gaminys keičia tik medžiagos dalį: kaina = gaminio medžiaga + bazinio kodo (APL-01, TVR-04, TVR-07) įrengimo darbas (prielaida – tikslinama). */
  const fenceRows = (kinds) => { const r = (N.ISORE_DATA && N.ISORE_DATA.tvoros && N.ISORE_DATA.tvoros.rows) || []; return kinds ? r.filter((x) => kinds.includes(x.kind)) : r; };
  const fenceRow = (id) => (id ? fenceRows().find((r) => r.id === id) || null : null);
  /** Medžiaga €/m tvoros: €/m – kaip yra; €/m² × aukštis; €/vnt segmentas ÷ segmento plotis. Kitaip – null (gaminio į tvorą nepaverčiame). */
  function fenceMatPerM(r, hm) {
    const P = (r && r.price) || {};
    if (P.material == null || !(P.material > 0)) return null;
    if (P.unit === '€/m') return P.material;
    if (P.unit === '€/m²') return P.material * hm;
    if (P.unit === '€/vnt' && r.kind === 'fence-panel' && r.dims && r.dims.plotis_mm) return P.material / (r.dims.plotis_mm / 1000);
    return null;
  }
  /** Vartų / vartelių gaminio kaina €/vnt (įranga – automatika – atmetama). */
  const gateMat = (r) => { const P = (r && r.price) || {}; return P.material > 0 && /vnt|kompl/.test(P.unit || '') && !/automatik/i.test(r.name || '') ? P.material : null; };
  const fenceProd = { rows: fenceRows, row: fenceRow, perM: fenceMatPerM, gate: gateMat };

  /* ---- GRK-27: lentelės lapas „Augalų augimas“ (plants-growth.js, window.SHEET_PLANTS) – rūšių dydžiai sodinant ir po 5, 10, 20 m. ----
     Tarp lentelės taškų – tiesinė interpoliacija (monotoniška, nes lentelės dydžiai nemažėja); po 20 m. – artėjimas prie suaugusio dydžio
     M − (M − v20)·e^(−k(t − 20)), k = (v20 − v10) / 10 / (M − v20) (tas pats nuolydis ties 20 m.). Dydžiai cm. */
  let SHEET_IDX = null;
  const sheetRows = () => (typeof window !== 'undefined' && Array.isArray(window.SHEET_PLANTS) ? window.SHEET_PLANTS : []);
  const sheetOf = (id) => { if (!id) return null; if (!SHEET_IDX || SHEET_IDX.n !== sheetRows().length) { SHEET_IDX = new Map(sheetRows().map((r) => [r.id, r])); SHEET_IDX.n = sheetRows().length; } return SHEET_IDX.get(id) || null; };
  /** „20–25 × 12 (…)“ → { h: 25, w: 12 } m (didesnė intervalo reikšmė); neskaitomas – null. */
  const parseMature = (t) => {
    const m = /([\d,.]+)(?:\s*[–-]\s*([\d,.]+))?\s*×\s*([\d,.]+)(?:\s*[–-]\s*([\d,.]+))?/.exec(String(t || ''));
    if (!m) return null;
    const f = (x) => (x == null ? null : parseFloat(String(x).replace(',', '.')));
    return { h: f(m[2]) || f(m[1]), w: f(m[4]) || f(m[3]) };
  };
  /** Rūšies kreivė: t metų → cm (key 'h' arba 'w'). */
  function sheetCurve(r, key, t) {
    const pts = [[0, r[key + '0']], [5, r[key + '5']], [10, r[key + '10']], [20, r[key + '20']]].filter((q) => q[1] != null).map((q) => [q[0], q[1] * 100]);
    if (!pts.length) return 0;
    t = Math.max(0, t);
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1); }
    const last = pts[pts.length - 1], prev = pts[pts.length - 2] || last;
    const mt = parseMature(r.mature), M = mt ? Math.max(last[1], (key === 'h' ? mt.h : mt.w) * 100) : last[1];
    let slope = (last[1] - prev[1]) / Math.max(1, last[0] - prev[0]);
    if (!(slope > 0)) slope = (last[1] - pts[0][1]) / Math.max(1, last[0] - pts[0][0]) / 4; // paskutinis ruožas plokščias – lėtas artėjimas (ketvirtis vidutinio greičio)
    if (!(M > last[1]) || !(slope > 0)) return last[1];
    return M - (M - last[1]) * Math.exp((-slope / (M - last[1])) * (t - last[0]));
  }
  const isTree = (r) => /medis/i.test(r.group || '') || /Vaismedis/i.test(r.group || '');
  /** Minimalus atstumas iki namo iš „Sodinimo atstumas“ („≥ 8 m nuo namo“) – tik medžiams; m arba null. */
  const houseRule = (r) => { const m = /≥\s*([\d,.]+)\s*m/.exec(r.spacing || ''); return m && isTree(r) ? parseFloat(m[1].replace(',', '.')) : null; };
  /** Lentelės rūšies sodinimo tankis gyvatvorei / bordiūrui (vnt./m) arba null. */
  const hedgeDensity = (r) => {
    const s = String((r && r.spacing) || '');
    let m = /([\d,.]+)\s*(?:[–-]\s*([\d,.]+))?\s*vnt\.?\s*\/\s*m/.exec(s);
    if (m) return Math.max(parseFloat(m[1].replace(',', '.')), parseFloat((m[2] || m[1]).replace(',', '.')));
    m = /([\d,.]+)\s*(?:[–-]\s*([\d,.]+))?\s*cm/.exec(s);
    if (m) return Math.ceil(100 / parseFloat(m[1].replace(',', '.')) * 100) / 100;
    return null;
  };
  /** Augalo parametrai: { species, sheet, h0, H, W, Y }. Lapo rūšis – cfg.species arba katalogo daikto species (GRK-27);
      kitiems v1 daiktams – PLANTS (nubraižytas dydis laikomas brandžiu). */
  function plantSpec(o) {
    const cat = o.item ? o.item.cat : o.cfg.cat;
    const c = (N.ITEMS || {})[cat] || {};
    const r = sheetOf((o.cfg && o.cfg.species) || c.species);
    if (r) {
      const mt = parseMature(r.mature);
      const H = Math.max(r.h20 || 0, mt ? mt.h : 0) * 100, W = Math.max(r.w20 || 0, mt ? mt.w : 0) * 100;
      return { sheet: r, species: { name: r.name, deciduous: /Lapuotis|Vaismedis|krūmas|Uogakrūmis|Vijoklis/i.test(r.group || '') && !/Spygliuotis|Visžalis/i.test(r.group || '') }, h0: (r.h0 || 0.3) * 100, H, W, Y: 20 };
    }
    const sp = PLANTS[(o.cfg && o.cfg.species) || SPECIES_OF_CAT[cat]] || null;
    if (o.item) {
      const dm = o.dm || (N.itemDims ? N.itemDims(o.item) : { w: o.item.w, h: o.item.h });
      const H = dm.h || (sp ? sp.matureH : 300);
      return { species: sp, H, W: dm.w || H * 0.6, h0: Math.min(sp ? sp.plantH : H * 0.3, H * 0.9), Y: sp ? sp.years : 15 };
    }
    const H = o.cfg.matureH || (sp ? sp.matureH : c.h || 300);
    return { species: sp, H, W: o.cfg.matureW || (sp ? sp.crown * H : c.w || H * 0.6), h0: o.cfg.plantH || (sp ? sp.plantH : H * 0.3), Y: o.cfg.years || (sp ? sp.years : 15) };
  }
  /** Augalo dydis rodomais (arba nurodytais) metais: { h, w, scale } (cm); scale – santykis su nubraižytu dydžiu.
      Lapo rūšims – lentelės kreivė; „kaip nubraižyta“ (null) – daikto matmenys (katalogo numatytasis – 20 m. dydis). */
  function plantDims(p, o, year) {
    const S = plantSpec(o), y = year !== undefined ? year : yearOf(p);
    if (S.sheet) {
      const c = (N.ITEMS || {})[o.item ? o.item.cat : o.cfg.cat] || {};
      const dm = o.item ? o.dm || (N.itemDims ? N.itemDims(o.item) : { w: o.item.w, h: o.item.h }) : { w: o.cfg.w || c.w || S.sheet.w20 * 100, h: o.cfg.h || c.h || S.sheet.h20 * 100 };
      if (y == null) return { h: dm.h, w: dm.w, scale: 1, species: S.species };
      const h = sheetCurve(S.sheet, 'h', y), w = sheetCurve(S.sheet, 'w', y);
      return { h, w, scale: h / (dm.h || h), species: S.species, sheet: true };
    }
    const h = y == null ? S.H : growH(S.h0, S.H, S.Y, y);
    return { h, w: (S.W * h) / S.H, scale: h / S.H, species: S.species };
  }
  /** GRK-27 įspėjimai: brandi laja arčiau namo ar sklypo ribos nei jos spindulys; medžio šaknys prie pamato (lentelės „≥ N m nuo namo“).
      → [{ code: 'crown-house'|'crown-boundary'|'roots', id, text, at, need, dist, fixes }] (prielaida – tikslinama). */
  function plantFindings(p) {
    const out = [], site = N.sitePolygon ? N.sitePolygon(p) : null;
    objects(p).filter((o) => o.kind === 'plant').forEach((o) => {
      const S = plantSpec(o), q = o.geom.pts[0], R = S.W / 2;
      const nm = S.sheet ? S.sheet.name : ((N.ITEMS || {})[o.item ? o.item.cat : o.cfg.cat] || {}).name || 'Augalas';
      const hasHouse = (p.rooms || []).some((r) => !N.isOutdoor(r) && (r.level || 0) === 0);
      const dH = hasHouse ? distToHouse(p, q) : Infinity;
      let dB = Infinity;
      if (site) for (let i = 0; i < site.length; i++) dB = Math.min(dB, G().proj(site[i], site[(i + 1) % site.length], q).d);
      const fx = ['perkelti toliau', 'rinktis mažesnio lajos pločio rūšį'];
      if (dH < R) out.push({ code: 'crown-house', id: o.id, item: o.item ? o.item.id : null, text: `${nm}: brandi laja (spindulys ~${nf(R / 100, 1)} m) siektų namą – iki sienos ${nf(dH / 100, 1)} m`, at: q, need: R, dist: dH, fixes: fx });
      if (dB < R) out.push({ code: 'crown-boundary', id: o.id, item: o.item ? o.item.id : null, text: `${nm}: brandi laja (spindulys ~${nf(R / 100, 1)} m) išeitų už sklypo ribos – iki ribos ${nf(dB / 100, 1)} m`, at: q, need: R, dist: dB, fixes: fx });
      const rule = S.sheet ? houseRule(S.sheet) : null;
      if (rule && dH < rule * 100) out.push({ code: 'roots', id: o.id, item: o.item ? o.item.id : null, text: `${nm}: šaknys prie pamato – rekomenduojama ≥ ${nf(rule, 0)} m nuo namo, yra ${nf(dH / 100, 1)} m${/šakn/i.test(S.sheet.note || '') ? ' (' + String(S.sheet.note).toLowerCase() + ')' : ''}`, at: q, need: rule * 100, dist: dH, fixes: fx });
    });
    return out;
  }

  /* ---- GRK-26: augalų filtrai – iš lapo „Augalų augimas“ (aukštis suaugus, šviesa, dirvožemis, atšiaurumo zona, visžalis / lapuotis, žydėjimas, kaina) ----
     Lape nėra atskirų dirvožemio ir žydėjimo laiko stulpelių: dirvožemis – iš pastabų („rūgštaus dirvožemio“), žydėjimas – iš grupės („Žydintis …“);
     žydėjimo mėnesių lape nėra (rodoma sąsajoje). */
  function plantFacets(r) {
    const mt = parseMature(r.mature), H = Math.max(mt ? mt.h : 0, r.h20 || 0);
    const L = String(r.light || '').toLowerCase();
    const light = { sun: /saulė/.test(L), half: /pusiau/.test(L) || /saulė\s*[–-]\s*pavėsis|pavėsis\s*[–-]\s*saulė/.test(L), shade: /pavėsis/.test(L.replace(/pusiau pavėsis/g, '')) };
    const z = parseFloat(String(r.zone == null ? '' : r.zone).replace(',', '.'));
    const pr = (typeof N !== 'undefined' && N.PRICES && N.PRICES[r.id]) || null;
    return {
      id: r.id, H, light, soil: /rūgšt/i.test(r.note || '') ? 'acid' : 'any', zone: isFinite(z) ? z : null,
      evergreen: /Spygliuotis|Visžalis/i.test(r.group || ''), flowering: /Žydintis/i.test(r.group || '') || /rož|alyv|jazmin|hortenz/i.test(r.name || ''),
      price: pr ? pr.m + pr.d : r.price, priceEst: !pr || pr.src !== 'sheet',
    };
  }
  /** Filtras f: { hMin, hMax (m), light: 'sun'|'half'|'shade', soil: 'acid'|'any', zoneMax (USDA – Lietuvoje 5–6), leaf: 'evergreen'|'deciduous', flowering: true, priceMax (€) }. */
  function plantFilter(f) {
    f = f || {};
    return sheetRows().filter((r) => {
      const F = plantFacets(r);
      if (f.hMin != null && F.H < f.hMin) return false;
      if (f.hMax != null && F.H > f.hMax) return false;
      if (f.light && !F.light[f.light]) return false;
      if (f.soil === 'acid' && F.soil !== 'acid') return false;
      if (f.soil === 'normal' && F.soil === 'acid') return false;
      if (f.zoneMax != null && !(F.zone != null && F.zone <= f.zoneMax)) return false;
      if (f.leaf === 'evergreen' && !F.evergreen) return false;
      if (f.leaf === 'deciduous' && F.evergreen) return false;
      if (f.flowering && !F.flowering) return false;
      if (f.priceMax != null && !(F.price != null && F.price <= f.priceMax)) return false;
      return true;
    });
  }

  /* ---- GRK-27: aplinkos pirkinių sąrašas iš N.Core.site.derive kiekių ir lapų „Aplinka“ / „Augalų augimas“ kainų ----
     Pirkimo vienetai (prielaidos – tikslinama): trinkelės – padėklais po 10 m² (+5 % atsarga); skalda, smėlis, gruntas – m³ × 1,2 (sutankinimas),
     apvalinta iki 0,5 m³; mulčias – 50 l maišais (5 cm sluoksnis); tvora – 2,5 m segmentai ir stulpai (kiekis – iš stulpų skaičiavimo); terasos lentos ir
     sijos +10 %; vejos sėklos – 30 g/m²; gyvatvorė AUG-03 – 2 sodinukai/m (lapo „Aplinka“ parametrai). „Trūksta kainos“ – kai lape eilutės nėra (est) arba kaina 0. */
  const SHOP_CAT = [
    [/^(AUG-[TSKV]\d|AUG-0[1-4]|APL-07|APL-08|APL-SOD)/, 'Augalai ir sodinukai'], [/^AUG-0[56]/, 'Veja'], [/^(DNG-0[1-4]|APL-PGR|APL-ZEM|APL-0[34]|DET-(NUO|GEO|AIK))/, 'Dangos ir pagrindas'], [/^DET-(LIE)/, 'Lietaus nuvedimas'],
    [/^(DNG-05|DNG-06|DET-BOR)/, 'Bortai ir dekoratyvinė skalda'], [/^(TVR|APL-01|APL-02|DET-(FOT|PD|STU|DOM|KON))/, 'Tvoros ir vartai'], [/^(TER|APL-06|APL-TER)/, 'Terasos'],
    [/^(PAR-06|APL-MUL|APL-GLN|APL-AUG)/, 'Gruntas, mulčias, gėlynai'], [/^(BAS|APL-11|APL-BAS|DET-BAS)/, 'Baseinai ir tvenkiniai'], [/^(LAP|ELE-41|APL-09|DET-KAB)/, 'Lauko apšvietimas'],
    [/^(PAM-08|APL-SNT)/, 'Atraminės sienutės'], [/./, 'Lauko baldai ir kita'],
  ];
  const catOf = (code) => (SHOP_CAT.find(([re]) => re.test(code)) || [0, 'Kita'])[1];
  const shopOf = (src) => { const m = /([a-z0-9-]+\.(?:lt|com|eu|cz|no|co\.uk))(\/lt)?/i.exec(String(src || '')); return m ? m[1].toLowerCase() + (m[2] || '') : ''; };
  const up = (v, st) => Math.ceil(v / st - 1e-9) * st;
  function buyOf(l) {
    const c = l.code, q = l.qty;
    if (/^DNG-0[13]$/.test(c)) return { buy: Math.ceil((q * 1.05) / 10 - 1e-9), unit: 'padėklai po 10 m²', note: '+5 % atsarga' };
    if (/^APL-PGR-0[12]$/.test(c) || c === 'PAR-06') return { buy: up(q * 1.2, 0.5), unit: 'm³', note: '× 1,2 sutankinimas' };
    if (c === 'DNG-04') return { buy: up(q * 0.05, 0.5), unit: 'm³ dekoratyvinio žvyro', note: '5 cm sluoksnis' };
    if (c === 'DNG-05') return { buy: Math.ceil(q - 1e-9), unit: 'borteliai po 1 m' };
    if (c === 'DNG-06') return { buy: up(q * 0.05, 0.5), unit: 'm³ skaldos', note: '5 cm sluoksnis' };
    if (c === 'APL-MUL-01') return { buy: Math.ceil((q * 0.05) / 0.05 - 1e-9), unit: 'maišai po 50 l', note: '5 cm sluoksnis' };
    if (c === 'AUG-05') return { buy: Math.ceil(q * 0.03 * 10) / 10, unit: 'kg sėklų', note: '30 g/m²' };
    if (c === 'AUG-06') return { buy: Math.ceil(q * 1.05 - 1e-9), unit: 'm² rulonų', note: '+5 %' };
    if (c === 'AUG-03') return { buy: Math.ceil(q * 2 - 1e-9), unit: 'sodinukai', note: '2 vnt./m' };
    if (c === 'BAS-01' && (l.mult || 1) < 1) return { buy: 1, unit: 'kompl.', note: `baseino zona ${nf(q, 1)} m²` };
    if (/^TER-0[123]$/.test(c)) return { buy: Math.ceil(q * 1.1 - 1e-9), unit: 'm² terasinių lentų', note: '+10 %' };
    if (c === 'APL-TER-01') return { buy: Math.ceil(q * 1.1 - 1e-9), unit: 'm sijų', note: '+10 %' };
    if (/^(TVR-01|TVR-02)$/.test(c)) return { buy: Math.ceil(q / 2.5 - 1e-9), unit: 'segmentai po 2,5 m' };
    if (c === 'TVR-03') return { buy: Math.ceil(q - 1e-9), unit: 'm² lamelių' };
    if (c === 'APL-01') return { buy: Math.ceil(q - 1e-9), unit: 'm tvoros', note: 'medinė – lentos pagal aukštį' };
    return { buy: /vnt|kompl/.test(l.unit || '') ? Math.ceil(q - 1e-9) : Math.round(q * 100) / 100, unit: l.unit || '' };
  }
  function shopping(p, D) {
    D = D || derive(p);
    const by = new Map();
    D.lines.forEach((l) => {
      const k = l.code + '|' + (l.mult || 1);
      if (!by.has(k)) by.set(k, Object.assign({}, l, { qty: 0, names: new Set() }));
      const a = by.get(k); a.qty = r2(a.qty + l.qty); a.names.add(l.name);
    });
    // kiti sąmatos „Aplinka“ etapo eilučių šaltiniai (pvz. nuovaža prie garažo vartų – fasado takeoff) – taip pat perkami
    try { ((N.estimate && N.estimate(p).lines) || []).filter((l) => l.stage === 'landscape' && l.origin === 'takeoff' && l.id).forEach((l) => { const k = l.id + '|' + (l.mult || 1); if (!by.has(k)) by.set(k, { code: l.id, name: l.name, unit: l.unit, mult: l.mult, qty: 0, names: new Set() }); const a = by.get(k); a.qty = r2(a.qty + l.qty); a.names.add(l.name); }); } catch (e) { /* be papildomų eilučių */ }
    // tvoros stulpai – kiekis iš stulpų skaičiavimo (TVR-01 kainoje, bet perkami atskirai)
    const posts = D.objs.filter((o) => o.kind === 'fence').reduce((t, o) => t + ((o.q && o.q.posts) || 0), 0);
    const rows = [];
    by.forEach((l) => {
      const pr = PRICE(l.code) || {}, mult = l.mult == null ? 1 : l.mult;
      const raw = (N.PRICES || {})[l.code] || {};
      const b = buyOf(l), incl = !!l.incl;
      const m = (pr.m || 0) * mult * l.qty, d = (pr.d || 0) * mult * l.qty;
      const missing = !incl && (raw.src === 'est' || raw.src == null || raw.src === 'missing' || (!raw.m && !raw.d));
      rows.push({
        code: l.code, cat: catOf(l.code), name: (raw.name || [...l.names][0] || l.code) + (raw.par ? ' (' + raw.par + ')' : ''), shop: shopOf(raw.source) || (raw.tab ? 'lapas „' + raw.tab + '“' : raw.src === 'sheet' ? 'kainų lentelė' : '—'),
        qty: l.qty, unit: l.unit || raw.u || '', buy: b.buy, buyUnit: b.unit, note: [b.note, incl ? 'kaina įskaičiuota į sistemos eilutę' : '', missing ? (raw.src === 'est' ? 'kaina – įvertinimas' : 'kainos nėra') : ''].filter(Boolean).join('; '),
        m, d, cost: m + d, incl, missing, src: raw.src || 'missing', date: raw.date || '',
      });
    });
    if (posts) rows.push({ code: 'TVR-STULP', cat: 'Tvoros ir vartai', name: 'Tvoros stulpai', shop: '—', qty: posts, unit: 'vnt', buy: posts, buyUnit: 'stulpai', note: 'kaina įskaičiuota į tvoros m (TVR-01)', m: 0, d: 0, cost: 0, incl: true, missing: false, src: 'incl', date: '' });
    const ORDER = SHOP_CAT.map((x) => x[1]);
    const groups = ORDER.map((cat) => ({ cat, rows: rows.filter((r) => r.cat === cat).sort((a, b) => a.code.localeCompare(b.code)) })).filter((g) => g.rows.length);
    groups.forEach((g) => { g.m = g.rows.reduce((t, r) => t + r.m, 0); g.cost = g.rows.reduce((t, r) => t + r.cost, 0); });
    return { groups, rows, total: rows.reduce((t, r) => t + r.cost, 0), materials: rows.reduce((t, r) => t + r.m, 0), missing: rows.filter((r) => r.missing) };
  }

  /* ---------- Nuolydžiai ir vandens nubėgimas (Modulis B) ----------
     Tinklelis 50 cm (didelio sklypo – stambesnis, ≤ 40 000 langelių), aukštis – N.Terrain.ground (arba opt.h(x, y) cm sintetiniams reljefams).
     Kryptis D8: stačiausio nuolydžio kaimynas; lokalūs minimumai, kurių sritis neliečia sklypo krašto, – balos; langelis ≤ 1 m nuo namo,
     kurio srautas artėja prie sienos (arba stovi prie jos), – „srautas į pamatą“. Kiekis – racionalusis metodas Q = C · i · A
     (i – projektinis lietaus intensyvumas, l/(s·ha), numatyta 130 – prielaida; C pagal dangą). Lietvamzdžiai – N.Core.facade.downpipes(p) (Modulis C), jei yra. */
  /** Žaliojo stogo dalis (0…1) nuo namo kontūro ploto: pagrindinis (p.roof.type 'green') ir atskiri stogai su apdaila 'green' (RoofGeo.quantities).
      Nuotėkio koeficientas žaliam stogui RUNOFF_C.green = 0,5 – PRIELAIDA (ekstensyvus stogas, substratas ~6–10 cm; literatūroje 0,3–0,7 pagal storį) – tikslinama. */
  function greenRoofShare(p, footA) {
    try {
      const RQ = N.RoofGeo && N.RoofGeo.quantities ? N.RoofGeo.quantities(p) : null;
      if (!RQ) return 0;
      const g = (RQ.main && RQ.main.finish === 'green' ? RQ.main.plan || 0 : 0) + (RQ.parts || []).reduce((t, q) => t + (q.finish === 'green' ? q.plan || 0 : 0), 0);
      return footA > 0 ? Math.max(0, Math.min(1, g / footA)) : 0;
    } catch (e) { return 0; }
  }
  const RUNOFF_C = { green: 0.5, roof: 0.9, paving: 0.8, gravel: 0.5, deck: 0.7, lawn: 0.15, bed: 0.2, pool: 1.0, pond: 1.0, path: 0.8, ramp: 0.9 };
  const RAIN_I = 130;
  function water(p, opt) {
    opt = opt || {};
    const site = opt.poly || (N.sitePolygon ? N.sitePolygon(p) : G().rectPts(p.site.x, p.site.y, p.site.w, p.site.d));
    const bb = G().bbox(site);
    let cell = opt.cell || 50;
    while ((bb.w / cell) * (bb.h / cell) > 40000) cell *= 2;
    const cols = Math.max(2, Math.ceil(bb.w / cell)), rows = Math.max(2, Math.ceil(bb.h / cell));
    const hf = opt.h || ((x, y) => { try { const g = N.Terrain.ground(p, x, y); return isFinite(g) ? g : 0; } catch (e) { return 0; } });
    const house = opt.house !== undefined ? opt.house : (p.rooms || []).filter((r) => (r.level || 0) === (N.groundLevels ? N.groundLevels(p)[0] || 0 : 0) && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).map((r) => r.pts);
    const n = cols * rows, z = new Float32Array(n), st = new Uint8Array(n); // st: 0 – laisvas, 1 – už sklypo, 2 – namas
    const cx = (i) => bb.x0 + ((i % cols) + 0.5) * cell, cy = (i) => bb.y0 + (Math.floor(i / cols) + 0.5) * cell;
    const distHouse = (q) => {
      let d = Infinity;
      for (const P of house) { if (G().inPoly(q, P)) return -1; for (let k = 0; k < P.length; k++) d = Math.min(d, G().proj(P[k], P[(k + 1) % P.length], q).d); }
      return d;
    };
    const dH = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const q = [cx(i), cy(i)];
      if (!G().inPoly(q, site)) { st[i] = 1; z[i] = NaN; dH[i] = Infinity; continue; }
      const d = house.length ? distHouse(q) : Infinity;
      dH[i] = d;
      if (d < 0) { st[i] = 2; z[i] = NaN; continue; }
      z[i] = hf(q[0], q[1]);
    }
    const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const dir = new Int32Array(n).fill(-1), edge = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (st[i]) continue;
      const c = i % cols, r = Math.floor(i / cols);
      let best = -1, bs = 0;
      NB.forEach(([dx, dy]) => {
        const c2 = c + dx, r2_ = r + dy;
        if (c2 < 0 || r2_ < 0 || c2 >= cols || r2_ >= rows) { edge[i] = 1; return; }
        const j = r2_ * cols + c2;
        if (st[j] === 1) { edge[i] = 1; return; }
        if (st[j] === 2) return;
        const s2 = (z[i] - z[j]) / (Math.hypot(dx, dy) * cell);
        if (s2 > bs + 1e-9) { bs = s2; best = j; }
      });
      dir[i] = best;
    }
    // balos: minimumų sritys (vienodas aukštis ±0,5 cm), neliečiančios sklypo krašto
    const seen = new Uint8Array(n), ponds = [];
    for (let i = 0; i < n; i++) {
      if (st[i] || dir[i] >= 0 || seen[i]) continue;
      const comp = [i], zi = z[i];
      seen[i] = 1;
      let touches = false;
      for (let k = 0; k < comp.length; k++) {
        const a = comp[k], c = a % cols, r = Math.floor(a / cols);
        if (edge[a]) touches = true;
        NB.forEach(([dx, dy]) => { const c2 = c + dx, r2_ = r + dy; if (c2 < 0 || r2_ < 0 || c2 >= cols || r2_ >= rows) return; const j = r2_ * cols + c2; if (!st[j] && !seen[j] && dir[j] < 0 && Math.abs(z[j] - zi) <= 0.5) { seen[j] = 1; comp.push(j); } });
      }
      if (touches) continue;
      const x = comp.reduce((t, a) => t + cx(a), 0) / comp.length, y = comp.reduce((t, a) => t + cy(a), 0) / comp.length;
      ponds.push({ x, y, cells: comp.length, area: r2((comp.length * cell * cell) / 1e4), z: zi, nearHouse: comp.some((a) => dH[a] <= 100) });
    }
    // srautas į pamatą: 1 m juostos langeliai, kurių srautas artėja prie namo arba stovi prie sienos
    const band = [], toHouse = [];
    if (house.length) for (let i = 0; i < n; i++) {
      if (st[i] || !(dH[i] <= 100)) continue;
      band.push(i);
      const j = dir[i];
      if (j >= 0 ? dH[j] < dH[i] - 1 : !edge[i] && dH[i] <= cell * 1.5) toHouse.push(i);
    }
    const findings = [];
    ponds.forEach((pd) => findings.push({ code: 'pond', text: `Galima bala ~${nf(pd.area, 1)} m²${pd.nearHouse ? ' prie pamato' : ''}`, at: [pd.x, pd.y], fixes: ['nuolydis (pakelti gruntą)', 'drenažas arba įgilinimas', 'lietaus talpa (APL-50)'] }));
    if (toHouse.length >= 3) {
      const x = toHouse.reduce((t, a) => t + cx(a), 0) / toHouse.length, y = toHouse.reduce((t, a) => t + cy(a), 0) / toHouse.length;
      findings.push({ code: 'foundation', text: `srautas į pamatą: ${toHouse.length} iš ${band.length} langelių 1 m juostoje nuteka link sienos`, at: [x, y], cells: toHouse.length, fixes: ['nuolydis ≥ 2 % nuo pamato 1,5 m ruože', 'linijinis latakas', 'lietaus talpa (APL-50)'] });
    }
    // rodyklės (retinamos iki ~600)
    const every = Math.max(1, Math.round(Math.sqrt(n / 600))), arrows = [];
    for (let r = 0; r < rows; r += every) for (let c = 0; c < cols; c += every) {
      const i = r * cols + c, j = dir[i];
      if (j < 0) continue;
      const a = [cx(i), cy(i)], b = [cx(j), cy(j)];
      arrows.push({ a, b: [a[0] + (b[0] - a[0]) * 0.8, a[1] + (b[1] - a[1]) * 0.8], dz: z[j] - z[i] });
    }
    // baseinai ir srautas Q = C · i · A
    const i_ = opt.i || RAIN_I, catchments = [];
    const Q = (C, A) => (C * i_ * A) / 1e4;
    const roofA = house.reduce((t, P) => t + G().absArea(P) / 1e4, 0);
    if (roofA > 0) {
      const gs = greenRoofShare(p, roofA), Cr = Math.round((RUNOFF_C.roof * (1 - gs) + RUNOFF_C.green * gs) * 1000) / 1000;
      catchments.push({ id: 'roof', kind: 'roof', name: gs > 0.99 ? 'Žalias stogas' : gs > 0.01 ? 'Stogas (dalis žalia)' : 'Stogas', C: Cr, A: r2(roofA), Q: Q(Cr, roofA), green: Math.round(gs * 100) / 100 });
    }
    // P nuovaža į požeminį garažą (p.ramps): atvira juosta renka lietų ir tekina jį į garažo vartus – reikia latako su grotelėmis apačioje (NUO-02, P)
    (p.ramps || []).forEach((r) => {
      try {
        const ax = r.pts && r.pts.length >= 2 ? r.pts : N.Nuovaza.path(r), L = ax.reduce((t, v, i) => (i ? t + Math.hypot(v[0] - ax[i - 1][0], v[1] - ax[i - 1][1]) : 0), 0), A = (L * (r.width || 300)) / 1e4;
        if (A > 0.5) {
          const Cn = RUNOFF_C.ramp, q = Q(Cn, A);
          catchments.push({ id: r.id || 'nuovaza', kind: 'garageRamp', name: 'Nuovaža į garažą', C: Cn, A: r2(A), Q: q });
          findings.push({ code: 'garage-ramp', text: `Nuovaža (${nf(A, 1)} m²) nuleidžia ~${nf(q, 1)} l/s į garažo vartus – apačioje reikia latako su grotelėmis ir nuvedimo (ne į pamatų drenažą)`, at: ax[0], fixes: ['linijinis latakas su grotelėmis apačioje (NUO-02)', 'siurblinis šulinys, jei nuovaža žemiau kanalizacijos'] });
        }
      } catch (e) { /* be nuovažos */ }
    });
    let objs = [];
    try { objs = opt.objs || derive(p).objs; } catch (e) { objs = []; }
    objs.filter((o) => (o.geom.t === 'polygon' || o.kind === 'path' || o.kind === 'ramp') && o.q).forEach((o) => {
      const gravel = o.kind === 'paving' && (o.cfg.base === 'gravel');
      const C = o.cfg.C != null ? o.cfg.C : gravel ? RUNOFF_C.gravel : RUNOFF_C[o.kind] != null ? RUNOFF_C[o.kind] : 0.5;
      const A = o.q.area || 0;
      if (A > 0) catchments.push({ id: o.id, kind: gravel ? 'gravel' : o.kind, name: o.room ? o.room.name || (N.ROOM_TYPES[o.room.type] || {}).name : (o.cfg && o.cfg.rest ? 'Likusi veja' : (KINDS[o.kind] || {}).name), C, A, Q: Q(C, A) });
    });
    let dps = [];
    try { const F = C.facade && C.facade.downpipes ? C.facade.downpipes(p) : null; if (Array.isArray(F)) dps = F.map((d) => (Array.isArray(d) ? { x: d[0], y: d[1] } : { x: d.x, y: d.y, id: d.id, area: d.area, kind: d.kind })).filter((d) => isFinite(d.x) && isFinite(d.y)); } catch (e) { dps = []; }
    const dpFrom = dps.length ? 'facade' : 'corners';
    if (!dps.length && house.length) { const hb = G().bbox(house.flat()); dps = [[hb.x0, hb.y0], [hb.x1, hb.y0], [hb.x1, hb.y1], [hb.x0, hb.y1]].map((v) => ({ x: v[0], y: v[1] })); }
    const roofQ = catchments.find((c) => c.kind === 'roof');
    // lietvamzdžio dalis – pagal jo surenkamą stogo plotą (Modulis C points[].area), kitaip po lygiai
    const aSum = dps.reduce((t, d) => t + (d.area > 0 ? d.area : 0), 0);
    dps.forEach((d) => (d.Q = roofQ ? (aSum > 0 ? (roofQ.Q * (d.area > 0 ? d.area : 0)) / aSum : roofQ.Q / dps.length) : 0));
    return { cell, cols, rows, x0: bb.x0, y0: bb.y0, z, dir, st, ponds, findings, arrows, band: band.length, toHouse: toHouse.length, catchments, Qtotal: catchments.reduce((t, c) => t + c.Q, 0), i: i_, downpipes: dps, downpipesFrom: dpFrom };
  }


  /* ---------- Lietaus vanduo nuo stogo → talpa (L): išeiga, rekomenduojama talpa, lietvamzdžių nuvedimas ----------
     rainHarvest(p, { mm }) → { roofA (m²), mm, yield (m³/m., = A × mm × 0,9 (stogas) × 0,9 (filtras)), need (m³ ~ 6 % metinės išeigos, ≥ 1), kits (kiek APL-50 komplektų ~3 m³ reikia), have (komplektai plane),
       tank {id,x,y}|null, pipes [{from, to, len cm}], total (m), connected (kiekvienas lietvamzdis turi nuvedimą), downFrom 'facade'|'corners' }.
     Kritulių kiekis – prielaida (650 mm/m., tikslinama; p.site.rainMm). Rezervuaro dydžio taisyklė – 6 % metinės išeigos (supaprastinta DIN 1989 praktika, prielaida).
     rainConnect(p) → talpa (jei nėra – pridedama žemiausioje pusėje 3 m nuo namo) ir po vieną „raindrain“ objektą nuo kiekvieno lietvamzdžio; idempotentiška; rainDisconnect(p) – pašalina nuvedimus. */
  const RAIN_MM = 650, RAIN_KIT = 3;
  function rainHarvest(p, opt) {
    opt = opt || {};
    const W = water(p, { cell: opt.cell || 100, objs: [] }), mm = opt.mm || (p.site && p.site.rainMm) || RAIN_MM;
    const roof = W.catchments.find((c) => c.kind === 'roof'), roofA = roof ? roof.A : 0;
    const yieldM3 = Math.round(((roofA * mm) / 1000) * (roof && roof.C > 0 ? roof.C : 0.9) * 0.9 * 10) / 10, need = Math.max(1, Math.round(yieldM3 * 0.06 * 10) / 10);
    const tanks = (p.items || []).filter((i) => i.cat === 'rain-tank'), tank = tanks[0] ? { id: tanks[0].id, x: tanks[0].x, y: tanks[0].y } : null;
    const drains = ((p.site && p.site.objects) || []).filter((o) => o.kind === 'raindrain');
    const pipes = tank ? W.downpipes.map((d) => ({ from: [d.x, d.y], to: [tank.x, tank.y], len: Math.round(Math.hypot(d.x - tank.x, d.y - tank.y)) })) : [];
    const connected = !!tank && W.downpipes.length > 0 && W.downpipes.every((d) => drains.some((o) => o.geom.pts[0] && Math.hypot(o.geom.pts[0][0] - d.x, o.geom.pts[0][1] - d.y) < 30 && Math.hypot(o.geom.pts[o.geom.pts.length - 1][0] - tank.x, o.geom.pts[o.geom.pts.length - 1][1] - tank.y) < 30));
    return { roofA, mm, yield: yieldM3, need, kits: Math.max(1, Math.ceil(need / RAIN_KIT - 1e-9)), have: tanks.length, tank, pipes, total: Math.round(pipes.reduce((t, x) => t + x.len, 0)) / 100, connected, drains: drains.length, downpipes: W.downpipes.length, downFrom: W.downpipesFrom, Qroof: roof ? roof.Q : 0 };
  }
  function rainDisconnect(p) { p.site.objects = (p.site.objects || []).filter((o) => !(o.kind === 'raindrain' && o.cfg && o.cfg.auto)); }
  function rainConnect(p) {
    const W = water(p, { cell: 100, objs: [] });
    if (!W.downpipes.length) return { ok: false, msg: 'Lietvamzdžių nėra – nėra kur nuvesti vandens.' };
    let tank = (p.items || []).find((i) => i.cat === 'rain-tank');
    if (!tank) {
      const T = N.Terrain, hb = (T && T.houseRect(p)) || N.houseBBox(p), cx = (hb.x0 + hb.x1) / 2, cy = (hb.y0 + hb.y1) / 2;
      const cands = [[cx, hb.y1 + 300], [cx, hb.y0 - 300], [hb.x0 - 300, cy], [hb.x1 + 300, cy]];
      const poly = N.sitePolygon ? N.sitePolygon(p) : null;
      const inside = cands.filter((q) => !poly || G().inPoly(q, poly)), use = inside.length ? inside : cands;
      const lowest = use.map((q) => ({ q, z: T ? T.ground(p, q[0], q[1]) : 0 })).sort((a, b) => a.z - b.z)[0].q; // vanduo teka žemyn
      tank = { id: N.uid('i'), level: 0, cat: 'rain-tank', x: Math.round(lowest[0]), y: Math.round(lowest[1]), rot: 0 };
      p.items = p.items || []; p.items.push(tank);
    }
    rainDisconnect(p);
    W.downpipes.forEach((d) => { add(p, { kind: 'raindrain', geom: { t: 'line', pts: [[Math.round(d.x), Math.round(d.y)], [tank.x, tank.y]] }, cfg: { auto: true } }); });
    p._rev = (p._rev || 0) + 1;
    return { ok: true, tank: tank.id, drains: W.downpipes.length };
  }

  /* ---------- Kiekiai ---------- */
  const PRICE = (code) => (C.PriceBook ? C.PriceBook.get(code) : (N.PRICES || {})[code]);
  const MKT = C.PriceBook && C.PriceBook.market ? C.PriceBook.market.price : 1; // 2026-12-20: rinka +10 % (core/pricebook.js)
  /** Projekto kontekstas (kaip estimate.js): pirmo aukšto plotas iki sienų ašių ir ar namas yra. */
  function ctxOf(p) {
    try {
      const ground = N.groundLevels(p), basements = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
      const ga = (i) => C.areas.levelArea(p, i).axis;
      const foot0 = ground.length ? ga(ground[0]) : 0;
      // TK-260: užstatymo plotas – pirmo aukšto išorinis sienų kontūras (A.footprint), ne plotas iki ašių
      const build0 = ground.length ? C.areas.levelArea(p, ground[0]).gross || foot0 : 0;
      return { foot0, build0, built: [...basements, ...ground].reduce((s, i) => s + ga(i), 0) > 0 };
    } catch (e) { return { foot0: 0, build0: 0, built: false }; }
  }
  /** Vienas objektas → { q, lines }. ctx: { foot0, build0 (užstatymo plotas – išorinis kontūras), built, others } (others – kitų poligonų plotas likusiai vejai). */
  function deriveOne(p, o, ctx) {
    const cfg = o.cfg || {}, el = o.room ? [{ k: 'room', id: o.room.id }] : o.item ? [{ k: 'item', id: o.item.id }] : [{ k: 'site', id: o.id }];
    const lv = o.room ? o.room.level : o.item ? o.item.level : 0;
    const lines = [], q = {};
    const L = (code, qty, unit, name, basis, extra) => { if (qty > 0 && PRICE(code)) lines.push(Object.assign({ code, qty, unit, name, basis, el, level: lv, mult: 1 }, extra || {})); };
    const inc = (code, qty, unit, name, basis, of, extra) => L(code, r2(qty), unit, name + ' (kaina įskaičiuota: ' + String((PRICE(of) || {}).name || of) + ')', basis, Object.assign({ incl: of }, extra || {}));
    const pts = o.geom.pts, isPath = o.kind === 'path' || o.kind === 'ramp', pathW = (cfg.w || DEF[o.kind === 'ramp' ? 'ramp' : 'path'].w) / 100, pathL = isPath ? lineLen(pts, false) / 100 : 0;
    const A = o.geom.t === 'polygon' ? area(pts) : isPath ? pathL * pathW : 0, per = o.geom.t === 'polygon' ? lineLen(pts, true) / 100 : isPath ? 2 * pathL : 0;
    const zoneName = o.room ? o.room.name || ((N.ROOM_TYPES || {})[o.room.type] || {}).name || o.room.type : KINDS[o.kind].name;
    const itemLines = (it) => (C.itemLines ? C.itemLines(p, it) : []).map((l) => ({ code: l.id, qty: l.qty, unit: l.unit, name: l.name, mult: l.mult, basis: l.b ? l.b.f : '', el: l.b ? l.b.el : el, level: l.level }));
    const inst = () => o.item || { id: o.id, cat: cfg.cat, level: 0, x: pts[0][0], y: pts[0][1], rot: cfg.rot || 0, w: cfg.w, d: cfg.d, h: cfg.h };
    /** Zonos dangos eilutė – kaip anksčiau estimate.js (pavadinimas, apvalinimas iki 0,1 m²). */
    const surface = () => {
      const T = o.room ? (N.ROOM_TYPES || {})[o.room.type] || {} : {}, m = (N.MAT || {})[o.room ? o.room.floor || T.floor : cfg.mat] || {};
      if (!m.price) return null;
      L(m.price, +A.toFixed(1), (PRICE(m.price) || {}).u || 'm²', zoneName + ': ' + String(m.short || m.name || '').toLowerCase(), `${zoneName}: plotas ${nf(A)} m²`, { mult: m.mult == null ? 1 : m.mult });
      return m.price;
    };
    switch (o.kind) {
      case 'path':
      case 'ramp':
      case 'paving': {
        if (isPath) q.len = r2(pathL), q.width = r2(pathW);
        const B = BASE[cfg.base] || BASE.foot, sys = surface() || 'DNG-01', bulk = cfg.base === 'gravel' || sys === 'DNG-04';
        q.area = r2(A); q.border = r2(per);
        q.gravel = r2((A * B.gravel) / 100); q.sand = r2((A * B.sand) / 100); q.excavation = r2((A * (B.cover + B.sand + B.gravel)) / 100);
        const f = `plotas ${nf(A)} m²`;
        // pagrindas: trinkelėms – DNG-02 (atskira lapo eilutė), birioms dangoms – įskaičiuotas į DNG-04
        if (!bulk) L('DNG-02', q.area, 'm²', zoneName + ': pagrindas', `${f}; ${B.name} pagrindas: skalda ${B.gravel} cm, smėlis ${B.sand} cm`);
        const bsys = bulk ? sys : 'DNG-02';
        inc('APL-PGR-01', q.gravel, 'm³', zoneName + ': skalda', `${f} × ${B.gravel} cm`, bsys);
        inc('APL-PGR-02', q.sand, 'm³', zoneName + ': smėlis', `${f} × ${B.sand} cm`, bsys);
        L('APL-ZEM-01', q.excavation, 'm³', zoneName + ': iškasa ir grunto išvežimas', `${f} × (danga ${B.cover} + smėlis ${B.sand} + skalda ${B.gravel}) cm`);
        L('DNG-05', q.border, 'm', zoneName + ': bortai', `perimetras ${nf(per)} m`);
        if (o.kind === 'ramp') { // įkastos nuovažos žemės darbai: trasos iškasa, šoninės sienutės (N.Terrain.rampInfo)
          const RI = N.Terrain && N.Terrain.rampInfo ? N.Terrain.rampInfo(p, o) : null;
          if (RI) {
            q.slope = RI.slope; q.cut = RI.cut; q.depth = RI.depth; q.wallArea = RI.wallArea; q.wallLen = RI.wallLen; if (RI.warn) q.warn = RI.warn;
            const fb = `ilgis ${nf(RI.len)} m, plotis ${nf(pathW)} m, gylis iki ${nf(RI.depth / 100)} m, nuolydis ${nf(RI.slope, 1)} %`;
            L('APL-ZEM-01', RI.cut, 'm³', zoneName + ': trasos iškasa ir grunto išvežimas', fb + (RI.wall ? '' : '; šlaitai 1 : 1,5'));
            if (RI.wall) {
              L('PAM-08', RI.wallArea, 'm²', zoneName + ': atraminės sienutės', `${nf(RI.wallLen)} m sienučių (abi pusės) × vid. aukštis ${nf(RI.wallLen > 0 ? RI.wallArea / RI.wallLen : 0)} m`);
              L('APL-SNT-02', RI.wallLen, 'm', zoneName + ': sienučių pamatas', `${nf(RI.wallLen)} m`);
            }
          }
        }
        break;
      }
      case 'deck': {
        const sys = surface() || 'TER-01', js = (cfg.joist || 40) / 100, ps = cfg.pile || 150, bb = G().bbox(pts);
        q.area = r2(A); q.joists = r2(A / js); q.piles = (Math.ceil(bb.w / ps - 1e-9) + 1) * (Math.ceil(bb.h / ps - 1e-9) + 1);
        inc('APL-TER-01', q.joists, 'm', zoneName + ': sijos', `plotas ${nf(A)} m² ÷ sijų žingsnis ${nf(js)} m`, sys);
        L('TER-04', q.piles, 'vnt', zoneName + ': poliai', `(⌈${nf(bb.w / 100)} m ÷ ${nf(ps / 100)} m⌉ + 1) × (⌈${nf(bb.h / 100)} m ÷ ${nf(ps / 100)} m⌉ + 1)`);
        break;
      }
      case 'lawn': {
        if (cfg.rest) {
          if (!ctx.built) break;
          const plot = N.siteArea ? N.siteArea(p) : ((p.site.w || 0) * (p.site.d || 0)) / 1e4;
          const bld = ctx.build0 != null ? ctx.build0 : ctx.foot0;
          const a = Math.max(0, plot - bld - ctx.others);
          q.area = +a.toFixed(0);
          L((PRICE('AUG-05') ? 'AUG-05' : 'APL-05'), q.area, 'm²', 'Likusio sklypo veja', `sklypo plotas ${nf(plot, 1)} m² − užstatymo plotas (išorinis sienų kontūras) ${nf(bld, 1)} m² − kietosios dangos ${nf(ctx.others, 1)} m²`, { el: [{ k: 'site' }] });
        } else if (o.room) {
          q.area = r2(A); surface();
        } else {
          // veja = poligono plotas − joje esančių objektų plotai (dangos, terasos, gėlynai, baseinai, lauko baldų pėdsakai)
          const sub = (ctx.objs || []).filter((x) => x !== o && !(x.cfg && x.cfg.rest) && x.kind !== 'lawn' && x.kind !== 'plant' && x.kind !== 'light')
            .map((x) => [x, overlap(pts, footprint(x))]).filter(([, a]) => a > 0.005);
          const cut = sub.reduce((t, [, a]) => t + a, 0);
          q.gross = r2(A); q.cut = r2(cut); q.area = r2(Math.max(0, A - cut));
          L(cfg.type === 'roll' ? 'AUG-06' : 'AUG-05', q.area, 'm²', zoneName + (cfg.type === 'roll' ? ': ritininė veja' : ': sėjama veja'), `poligono plotas ${nf(A)} m²${sub.length ? ' − objektai ' + sub.map(([x, a]) => ((KINDS[x.kind] || {}).name || x.kind).toLowerCase() + ' ' + nf(a)).join(', ') + ' m²' : ''}`);
        }
        q.topsoil = r2((q.area * (cfg.topsoil || 0)) / 100);
        L('PAR-06', q.topsoil, 'm³', (cfg.rest ? 'Likusio sklypo veja' : zoneName) + ': augalinis gruntas', `plotas ${nf(q.area)} m² × ${cfg.topsoil || 0} cm`);
        break;
      }
      case 'bed': {
        q.area = r2(o.item ? (o.dm.w * o.dm.d) / 1e4 : A); q.plants = Math.ceil(q.area * (cfg.density || 6) - 1e-9); q.border = r2(o.item ? (2 * (o.dm.w + o.dm.d)) / 100 : per);
        if (o.item) { lines.push(...itemLines(o.item)); break; } // v1 gėlyno daiktas: kaina – daikto eilutė, kiekiai – informacija
        L('APL-GLN-01', q.area, 'm²', zoneName + ': įrengimas', `plotas ${nf(q.area)} m²`);
        L('APL-AUG-01', q.plants, 'vnt', zoneName + ': augalai', `⌈plotas ${nf(q.area)} m² × ${cfg.density || 6} vnt/m²⌉`);
        L('DNG-05', q.border, 'm', zoneName + ': bortelis', `perimetras ${nf(q.border)} m`);
        if (cfg.mulch) L('DNG-06', q.area, 'm²', zoneName + ': dekoratyvinė skalda', `plotas ${nf(q.area)} m²`);
        break;
      }
      case 'pond': {
        // laisvos formos dekoratyvinis tvenkinys: BAS-02 – bazinio ~7 m² (3,5 × 2,0 m) tvenkinio komplektas; kaina proporcinga plotui (prielaida – tikslinama), iškasa atskirai
        const dep = (cfg.depth || 80) / 100;
        q.area = r2(A); q.excavation = r2(A * (dep + 0.15)); q.edge = r2(per);
        L('BAS-02', 1, 'kompl.', zoneName + ': dekoratyvinis tvenkinys', `plotas ${nf(A)} m² ÷ bazinis 7 m² – kaina proporcinga plotui (prielaida – tikslinama), mažiausiai 0,5 komplekto`, { mult: Math.max(0.5, r2(A / 7)) });
        L('APL-ZEM-01', q.excavation, 'm³', zoneName + ': iškasa ir grunto išvežimas', `plotas ${nf(A)} m² × (gylis ${nf(dep)} + 0,15) m`);
        break;
      }
      case 'pool': {
        const dep = (cfg.depth || 150) / 100;
        q.area = r2(A); q.excavation = r2(A * (dep + 0.3)); q.shell = r2(A + per * dep); q.edge = r2(per); q.equipment = 1;
        let sys = o.room ? surface() : null;
        // TK-264: baseino tipas (cfg.type) – kainų lapo „Aplinka“ BAS-01 yra kompozitinis baseinas; betoninio kodo lape nėra, todėl betoninis =
        // BAS-01 × 1,25 (senoji logika: kompozitinis = 0,8 × betoninio; prielaida – tikslinama)
        const conc = !sys && cfg.type !== 'composite', n0 = lines.length;
        if (!sys) { sys = 'BAS-01'; L('BAS-01', 1, 'kompl.', KINDS.pool.name + (conc ? ' (betoninis)' : ' (kompozitinis)'), conc ? '1 kompl.; betoninis – kompozitinio baseino kaina × 1,25 (prielaida – tikslinama: betoninio baseino kainos lape nėra)' : '1 kompl.', { mult: conc ? 1.25 : 1 }); }
        L('APL-ZEM-01', q.excavation, 'm³', zoneName + ': iškasa ir grunto išvežimas', `plotas ${nf(A)} m² × (gylis ${nf(dep)} + 0,3) m`);
        inc('APL-BAS-01', q.shell, 'm²', zoneName + ': vonia', `dugnas ${nf(A)} m² + perimetras ${nf(per)} m × gylis ${nf(dep)} m`, sys);
        inc('APL-BAS-02', q.edge, 'm', zoneName + ': kraštas', `perimetras ${nf(per)} m`, sys);
        inc('APL-BAS-03', 1, 'kompl.', zoneName + ': įranga' + (cfg.heat ? ' su šildymu' : ''), '1 kompl.', sys);
        if (conc) lines.slice(n0 + 1).forEach((l) => { if (l.incl === 'BAS-01') l.name = l.name.replace(/\(kaina įskaičiuota: [^)]*\)/, '(kaina įskaičiuota: betoninis baseinas)'); });
        break;
      }
      case 'fence': {
        const F = (N.FENCES || {})[cfg.family] || {}, closed = !!o.geom.closed;
        const P = fencePosts(pts, closed, cfg.step || 250, (cfg.gates || []).filter((g) => g && g.w > 0));
        q.len = r2(P.L / 100); q.fence = r2((P.L - P.gatesLen) / 100); q.posts = P.posts.length; q.step = cfg.step || 250;
        q.gates = (cfg.gates || []).filter((g) => g.kind === 'gate').length; q.wickets = (cfg.gates || []).filter((g) => g.kind === 'wicket').length;
        q.postsS = P.posts; q.postsAt = P.posts.map((s) => pointAt(pts, closed, s)); q.runs = P.runs; q.closed = closed;
        if (o.ref === 'fence' && !ctx.built) break; // sklypo tvora – sąmatoje, kai yra namas (kaip anksčiau)
        if (F.price) {
          const basis = o.ref === 'fence' ? `sklypo perimetras ${nf(q.len)} m − ${nf(P.gatesLen / 100)} m vartams; stulpų ${q.posts} (žingsnis ${nf(q.step / 100)} m)` : `ilgis ${nf(q.len)} m − vartai ${nf(P.gatesLen / 100)} m; stulpų ${q.posts} (⌈ruožas ÷ ${nf(q.step / 100)} m⌉ + 1)`;
          const hm = (cfg.h || 150) / 100, m2 = F.perM2 ? ` × aukštis ${nf(hm)} m` : '';
          const qq = F.perM2 ? r2(q.fence * hm) : o.ref === 'fence' ? +q.fence.toFixed(1) : q.fence;
          let mult = F.mult || 1, nm = F.name || KINDS.fence.name, bs = basis + m2;
          const pr = cfg.product && !F.perM2 && F.style !== 'hedge' ? fenceRow(cfg.product) : null, pm = pr ? fenceMatPerM(pr, hm) : null, bp = PRICE(F.price);
          if (pm != null && bp && (bp.m || 0) + (bp.d || 0) > 0) {
            mult = (pm * MKT + (bp.d || 0)) / ((bp.m || 0) + (bp.d || 0)); /* PriceBook jau su rinka +10 %: gaminio (parduotuvės) kaina – irgi × 1,1 */ nm = `${F.name || KINDS.fence.name}: ${pr.name}`; q.product = pr.id; q.productPerM = r2(pm);
            bs += `; gaminys „${pr.name}“ ${nf(pm)} €/m (medžiaga${pr.price.verified ? '' : ', nepatikrinta'}; ${pr.price.unit}) + įrengimas ${nf(bp.d || 0)} €/m (bazinio kodo darbas – prielaida, tikslinama)`;
          }
          const plinth = o.ref === 'fence' && p.site && p.site.fencePlinth && F.price === 'TVR-01' && PRICE('TVR-02') && !(pm != null);
          L(plinth ? 'TVR-02' : F.price, qq, F.perM2 ? 'm²' : 'm', plinth ? nm + ' su betoniniu pamatėliu' : nm, bs, { mult, el: o.ref === 'fence' ? [{ k: 'site' }] : el });
        }
        const gEl = { el: o.ref === 'fence' ? [{ k: 'site' }] : el };
        if (F.style !== 'hedge' && q.gates && cfg.gateType === 'swing' && PRICE('APL-02')) { // X: varstomi (dviveriai) vartai – APL-02 (su automatika); be automatikos – TVR-04 × 0,8 + pamatas
          q.gateType = 'swing';
          if (cfg.auto !== false) L('APL-02', q.gates, 'vnt', 'Varstomi (dviveriai) vartai su automatika', q.gates + ' vnt.', gEl);
          else if (PRICE('TVR-04')) { L('TVR-04', q.gates, 'vnt', 'Varstomi (dviveriai) vartai be automatikos', q.gates + ' vnt. (TVR-04 × 0,8 – prielaida)', Object.assign({ mult: 0.8 }, gEl)); L('TVR-05', q.gates, 'vnt', 'Vartų stulpų pamatai', q.gates + ' vnt.', gEl); }
          else L('APL-02', q.gates, 'vnt', 'Varstomi vartai', q.gates + ' vnt.', gEl);
        } else if (F.style !== 'hedge' && q.gates) {
          q.gateType = 'sliding';
          if (PRICE('TVR-04')) {
            const gr = fenceRow(cfg.gateProduct), gm = gr ? gateMat(gr) : null, g4 = PRICE('TVR-04'), gt = (g4.m || 0) + (g4.d || 0);
            if (gm != null && gt > 0) { q.gateProduct = gr.id; L('TVR-04', q.gates, 'vnt', 'Vartai: ' + gr.name, `${q.gates} vnt. × ${nf(gm)} € (gaminio kaina; įrengimas – pagal bazinį kodą, prielaida)`, Object.assign({ mult: (gm * MKT) / gt }, gEl)); }
            else L('TVR-04', q.gates, 'vnt', 'Stumdomi kiemo vartai', q.gates + ' vnt.', gEl);
            L('TVR-05', q.gates, 'vnt', 'Vartų pamatas', q.gates + ' vnt.', gEl);
            if (cfg.auto !== false) L('TVR-06', q.gates, 'kompl.', 'Vartų automatika', q.gates + ' kompl.', gEl);
          } else L('APL-02', q.gates, 'vnt', (PRICE('APL-02') || {}).name, q.gates + ' vnt.', gEl);
        }
        { const wr = fenceRow(cfg.wicketProduct), wm = wr ? gateMat(wr) : null, w7 = PRICE('TVR-07'), wt = w7 ? (w7.m || 0) + (w7.d || 0) : 0;
          if (wm != null && wt > 0) { q.wicketProduct = wr.id; L('TVR-07', q.wickets, 'vnt', 'Varteliai: ' + wr.name, `${q.wickets} vnt. × ${nf(wm)} € (gaminio kaina; įrengimas – pagal bazinį kodą, prielaida)`, { mult: (wm * MKT) / wt }); }
          else L('TVR-07', q.wickets, 'vnt', 'Varteliai', q.wickets + ' vnt.'); }
        break;
      }
      case 'hedge': {
        const len = o.item ? o.dm.w / 100 : lineLen(pts, false) / 100;
        q.len = r2(len); q.plants = Math.ceil(len * (cfg.density || 2) - 1e-9);
        if (o.item) lines.push(...itemLines(o.item));
        else if (sheetOf(cfg.species) && PRICE(cfg.species)) {
          // GRK-27: rūšies gyvatvorė – sodinukai pagal lapo tankį ir sodinuko kainą
          const r = sheetOf(cfg.species), dn = cfg.density || hedgeDensity(r) || 2;
          q.plants = Math.ceil(q.len * dn - 1e-9);
          L(cfg.species, q.plants, 'vnt', `${KINDS.hedge.name}: ${r.name}${r.size ? ' (' + r.size + ')' : ''}`, `⌈ilgis ${nf(q.len)} m × ${nf(dn, 2)} vnt/m⌉ = ${q.plants}`);
        } else L(cfg.price || 'AUG-03', q.len, 'm', KINDS.hedge.name, `ilgis ${nf(q.len)} m; augalų ⌈${nf(q.len)} m × ${cfg.density || 2} vnt/m⌉ = ${q.plants}`, { mult: cfg.mult || 1 });
        break;
      }
      case 'garland': {
        const g = GARLAND[cfg.type] || GARLAND.led, len = lineLen(pts, false) / 100;
        q.len = r2(len); q.sets = Math.max(len > 0 ? 1 : 0, Math.ceil(len / (g.len / 100) - 1e-9)); q.solar = g.solar; q.type = cfg.type in GARLAND ? cfg.type : 'led';
        regGarland();
        L(g.code, q.sets, 'kompl.', `${KINDS.garland.name}: ${g.name}`, `⌈ilgis ${nf(len)} m ÷ komplekto ${nf(g.len / 100)} m⌉ = ${q.sets} kompl.; ${g.src}`);
        if (!g.solar) { q.cable = r2(distToHouse(p, pts[0]) / 100); L('ELE-41', q.cable, 'm', 'Girliandos maitinimo kabelis 3×2,5 mm²', `atstumas nuo namo iki pirmo taško ${nf(q.cable)} m`, { agg: true }); }
        break;
      }
      case 'raindrain': {
        const len = lineLen(pts, false) / 100, dep = (cfg.depth || 80) / 100;
        q.len = r2(len); q.trench = r2(len * 0.4 * dep);
        L('INZ-63', q.len, 'm', `${KINDS.raindrain.name}: lietaus vamzdis PP Ø${cfg.d || 110}`, `ilgis ${nf(len)} m (nuo lietvamzdžio iki talpos; nuolydis ≥ 1 % – projektuotojui)`, { agg: true });
        L('APL-ZEM-01', q.trench, 'm³', `${KINDS.raindrain.name}: tranšėjos iškasa`, `${nf(len)} m × 0,4 m × ${nf(dep)} m`, { agg: true });
        break;
      }
      case 'wall': {
        const len = lineLen(pts, !!o.geom.closed) / 100, h = (cfg.h || 60) / 100;
        q.len = r2(len); q.area = r2(len * h); q.footing = r2(len);
        L('PAM-08', q.area, 'm²', KINDS.wall.name, `ilgis ${nf(len)} m × aukštis ${nf(h)} m`);
        L('APL-SNT-02', q.footing, 'm', KINDS.wall.name + ': pamatas', `ilgis ${nf(len)} m`);
        break;
      }
      case 'plant': {
        // sodinimo duobė ir mulčio ratas – pagal lajos plotį (prielaida – tikslinama): duobės kraštinė 0,3 × laja (30–80 cm),
        // gylis medžiams 60 cm, kitiems 40 cm; mulčio skersmuo 0,6 × laja (40–120 cm)
        const it = inst(), ty = plantType(it.cat), c = (N.ITEMS || {})[it.cat] || {}, w = (N.itemDims ? N.itemDims(it).w : it.w || c.w) || 100;
        const side = Math.max(30, Math.min(80, Math.round(w * 0.3))), dep = ty === 'tree' || ty === 'conifer' ? 60 : 40;
        const md = cfg.mulchD && o.ref == null ? cfg.mulchD : Math.max(40, Math.min(120, Math.round(w * 0.6)));
        lines.push(...itemLines(it));
        q.count = 1; q.pit = r2((side * side * dep) / 1e6); q.mulch = r2(Math.PI * Math.pow(md / 200, 2));
        const PS = plantSpec(o); q.species = PS.species ? PS.species.name : null; q.plantH = Math.round(PS.h0); q.matureH = Math.round(PS.H); q.matureW = Math.round(PS.W);
        if (PS.sheet) { q.code = PS.sheet.id; q.size = PS.sheet.size; }
        const sys = (lines[0] && lines[0].code) || 'AUG-01';
        inc('APL-SOD-01', q.pit, 'm³', 'Sodinimo duobės', `${c.name || 'augalas'}: ${side} × ${side} × ${dep} cm`, sys, { agg: true });
        L('APL-MUL-01', q.mulch, 'm²', 'Mulčias aplink augalus', `${c.name || 'augalas'}: π × (${nf(md / 200)} m)²`, { agg: true });
        break;
      }
      case 'light': {
        const it = inst(), c = (N.ITEMS || {})[it.cat] || {};
        lines.push(...itemLines(it));
        const solar = cfg.solar != null ? cfg.solar : /solar/.test(it.cat);
        q.count = 1; q.watt = solar ? 0 : cfg.watt || 10; q.cable = solar ? 0 : r2(distToHouse(p, pts[0]) / 100);
        L('ELE-41', q.cable, 'm', 'Lauko šviestuvų kabelis 3×2,5 mm² (tranšėja – šviestuvo kainoje)', `${c.name || KINDS.light.name}: atstumas iki namo ${nf(q.cable)} m`, { agg: true });
        break;
      }
      default: { // furniture
        lines.push(...itemLines(inst()));
        q.count = 1;
      }
    }
    return { q, lines };
  }

  /** Visų objektų kiekiai. ctx (neprivaloma): { foot0, built } – iš estimate.js, kad sutaptų su kitomis eilutėmis. */
  function derive(p, ctx) {
    const X = Object.assign(ctxOf(p), ctx || {});
    const objs = objects(p);
    // likusi veja: atimamos visos poligonų zonos (v1 lauko zonos ir laisvi poligonai, išskyrus pačią likusią veją)
    X.others = objs.filter((o) => (o.geom.t === 'polygon' || ((o.kind === 'path' || o.kind === 'ramp') && o.geom.pts.length >= 2)) && !(o.cfg && o.cfg.rest) && !o.item).reduce((s, o) => s + (o.kind === 'path' || o.kind === 'ramp' ? (lineLen(o.geom.pts, false) / 100) * ((o.cfg.w || DEF.path.w) / 100) : area(o.geom.pts)), 0);
    X.objs = objs;
    const res = objs.map((o) => Object.assign(o, deriveOne(p, o, X)));
    // smulkių komponentų eilutės (agg: duobės, mulčias, kabelis) sąmatoje sujungiamos pagal kodą ir pavadinimą; objekto eilutės lieka objs[i].lines
    const lines = [], agg = new Map();
    res.forEach((o) => o.lines.forEach((l) => {
      if (!l.agg) return lines.push(l);
      const k = l.code + '|' + l.name + '|' + (l.mult || 1);
      let a = agg.get(k);
      if (!a) { a = Object.assign({}, l, { qty: 0, el: [], parts: [], n: 0 }); agg.set(k, a); lines.push(a); }
      a.qty = r2(a.qty + l.qty); a.el = a.el.concat(l.el || []); a.n++;
      if (a.parts.length < 6) a.parts.push(l.basis);
    }));
    agg.forEach((a) => { a.basis = `Σ ${a.n} obj.: ${a.parts.join('; ')}${a.n > a.parts.length ? '; …' : ''}`; delete a.parts; delete a.n; });
    try { detailLines(p, X).forEach((l) => lines.push(l)); } catch (e) { console.error('sklypo detalės (sąmata)', e); }
    return { objs: res, lines, byId: new Map(res.map((o) => [o.id, o])) };
  }

  /* ---------- Migracija ir redagavimas ---------- */
  /** v1 → site.objects: susietiems šaltiniams įrašomi tik { id, kind, ref, cfg } (geometrija – iš v1 kaskart); dingusių šaltinių įrašai pašalinami.
      Idempotentiška; v1 laukai nekeičiami. note(m) – žurnalui. */
  function migrate(p, note) {
    if (!isObj(p) || !isObj(p.site)) return p; // be sklypo – nieko nesiejama (toV1(migrate(v1)) = v1)
    const S = p.site;
    if (!Array.isArray(S.objects)) { S.objects = []; if (note) note('site.objects sukurta'); }
    const links = v1Links(p), refs = new Set(links.map((l) => l.ref));
    const before = S.objects.length;
    S.objects = S.objects.filter((o) => isObj(o) && (!o.ref || refs.has(o.ref)));
    if (note && S.objects.length < before) note('site.objects − ' + (before - S.objects.length) + ' (dingo v1 šaltinis)');
    const byRef = new Map(S.objects.filter((o) => o.ref).map((o) => [o.ref, o]));
    links.forEach((l) => {
      let o = byRef.get(l.ref);
      if (!o) { o = { id: linkId(l.ref), kind: l.kind, ref: l.ref, cfg: {} }; S.objects.push(o); if (note) note('site.objects + ' + o.id); }
      o.kind = l.kind;
      delete o.geom; // susietų objektų geometrija – tik iš v1 šaltinio (derive), nesaugoma
      if (!isObj(o.cfg)) o.cfg = {};
    });
    return p;
  }
  /** v2 → v1 vaizdas (kviečia core/migrate.js toV1): pašalinami migracijos sukurti susieti įrašai be autoriaus cfg; jei nieko nelieka – ir site.objects. */
  function toV1(q) {
    const S = q && q.site;
    if (!S || !Array.isArray(S.objects)) return q;
    S.objects = S.objects.filter((o) => isObj(o) && (!o.ref || (isObj(o.cfg) && Object.keys(o.cfg).length)));
    if (!S.objects.length) delete S.objects;
    return q;
  }
  let seq = 0;
  /** Naujas laisvas objektas. o: { kind, geom: {t, pts, closed?}, cfg? } → įrašytas objektas. */
  function add(p, o) {
    if (!KINDS[o.kind]) throw new Error('Nežinoma aplinkos objekto rūšis: ' + o.kind);
    p.site = p.site || {};
    if (!Array.isArray(p.site.objects)) p.site.objects = [];
    const ids = new Set(p.site.objects.map((x) => x.id));
    let id = o.id || 's' + o.kind[0] + Date.now().toString(36) + (seq++).toString(36);
    while (ids.has(id)) id += 'x';
    const rec = { id, kind: o.kind, geom: { t: o.geom.t || KINDS[o.kind].geom, pts: o.geom.pts.map((v) => [v[0], v[1]]) }, cfg: Object.assign({}, o.cfg || {}) };
    if (o.geom.closed) rec.geom.closed = true;
    p.site.objects.push(rec);
    p._rev = (p._rev || 0) + 1;
    return rec;
  }
  function remove(p, id) {
    const S = p.site || {};
    if (!Array.isArray(S.objects)) return false;
    const n = S.objects.length;
    S.objects = S.objects.filter((o) => o.id !== id || o.ref); // susieti – trinami per v1 šaltinį
    p._rev = (p._rev || 0) + 1;
    return S.objects.length < n;
  }


  /* ---------- KIEMAS SKAIČIAIS („Aruodo kopija“): tvora, vartai, takai ir automobilių aikštelė įvedami matmenimis (m) nuo kairio sklypo kampo žiūrint iš gatvės ----------
     spec (m): { street:'S'|'N'|'E'|'W', fence:{family,h,step}, gate:{at,w}, wicket:{at,w}, parking:{at,setback,w,d,spots,mat}, paths:[{name,from:'gate'|'wicket'|[s,t],to:'door'|[s,t],via:[[s,t]…],w,mat}] }.
     s – atstumas palei gatvės ribą nuo kairio kampo, t – gylis nuo gatvės ribos į sklypą. Sugeneruoti objektai žymimi yard:true, perskaičiuojami be dublikatų. */
  function streetFrame(p, side) {
    const poly = N.sitePolygon(p), want = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[side] || [0, 1], g = G();
    const c = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], L = g.dist(a, b); if (L < 100) continue;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [-u[1], u[0]]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const sc = n[0] * want[0] + n[1] * want[1] + L / 1e6; if (!best || sc > best.sc) best = { a, b, L, n, sc };
    }
    if (!best) return null;
    const inw = [-best.n[0], -best.n[1]], right = [-inw[1], inw[0]]; // žiūrint į sklypą: dešinė = (−my, mx)
    const along0 = (v) => (v[0] - best.a[0]) * right[0] + (v[1] - best.a[1]) * right[1];
    const sa = along0(best.a), sb = along0(best.b), left = sa < sb ? best.a : best.b, W = Math.abs(sb - sa);
    return { o: left, r: right, m: inw, n: [-inw[0], -inw[1]], W, at: (s, t) => [left[0] + right[0] * s * 100 + inw[0] * t * 100, left[1] + right[1] * s * 100 + inw[1] * t * 100], inv: (q) => [((q[0] - left[0]) * right[0] + (q[1] - left[1]) * right[1]) / 100, ((q[0] - left[0]) * inw[0] + (q[1] - left[1]) * inw[1]) / 100] };
  }
  function doorPoint(p) {
    try { // lauko durys (pirmas aukštas): artimiausios gatvei imamos vėliau (doorInFrame); čia – pirmos rastos
      const ext = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === 0 && N.DOOR_TYPES && N.DOOR_TYPES[o.type || o.cat] && N.DOOR_TYPES[o.type || o.cat].ext && isFinite(o.x) && isFinite(o.y));
      if (ext.length) return [ext[0].x, ext[0].y, 'door', ext];
    } catch (e) { /* be namo */ }
    try { // namo kontūras – tik vidaus patalpos (be terasų, aikštelių)
      const pts = []; (p.rooms || []).filter((r) => (r.level || 0) === 0 && !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3).forEach((r) => r.pts.forEach((v) => pts.push(v)));
      if (pts.length) { const x0 = Math.min(...pts.map((v) => v[0])), x1 = Math.max(...pts.map((v) => v[0])), y0 = Math.min(...pts.map((v) => v[1])), y1 = Math.max(...pts.map((v) => v[1])); return [(x0 + x1) / 2, (y0 + y1) / 2, 'bbox', [x0, y0, x1, y1]]; }
    } catch (e) { /* be namo */ }
    return null;
  }
  const rectPts = (F, s0, t0, s1, t1) => [F.at(s0, t0), F.at(s1, t0), F.at(s1, t1), F.at(s0, t1)].map((v) => [Math.round(v[0]), Math.round(v[1])]);
  /** Durų taškas tako rėmelyje (s,t); jei durų nėra – namo kontūro vidurys gatvės pusėje. */
  function doorInFrame(p, F, from) {
    const d = doorPoint(p); if (!d) return null;
    if (d[2] === 'door') { // iš kelių lauko durų – arčiausia šiam taškui (s), kitaip gatvei
      const cand = d[3].map((o) => F.inv([o.x, o.y])); cand.sort((a, b) => (from ? Math.abs(a[0] - from[0]) - Math.abs(b[0] - from[0]) : a[1] - b[1])); return cand[0];
    }
    const bb = d[3], q = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]].map((v) => F.inv(v)), tmin = Math.min(...q.map((v) => v[1])), c = F.inv([d[0], d[1]]);
    return [c[0], tmin]; // namo fasadas gatvės pusėje
  }
  function yardClear(p) {
    p.rooms = (p.rooms || []).filter((r) => !r.yard);
    if (p.site && Array.isArray(p.site.objects)) p.site.objects = p.site.objects.filter((o) => !(o.cfg && o.cfg.yard));
  }
  /** Pritaiko spec: grąžina { ok, gate, wicket, parking, paths, warn[] }. */
  function yardApply(p, spec) {
    const rep = { ok: false, warn: [], paths: 0, parking: null }; spec = spec || {};
    p.site = p.site || {}; const s = p.site;
    const F = streetFrame(p, spec.street || s.street || 'S'); if (!F) { rep.warn.push('Sklypo gatvės pusė nerasta'); return rep; }
    s.street = spec.street || s.street || 'S'; s.yard = JSON.parse(JSON.stringify(spec));
    yardClear(p);
    const num = (v, d) => (isFinite(+v) && v !== '' && v !== null ? +v : d);
    if (spec.details && typeof spec.details === 'object') s.details = Object.assign({}, s.details || {}, spec.details); // nuogrinda, konteineriai, … (žr. detCfg)
    if (spec.fencePlinth != null) { if (spec.fencePlinth) s.fencePlinth = true; else delete s.fencePlinth; }
    // tvora
    if (spec.fence) {
      if (spec.fence.family && (N.FENCES || {})[spec.fence.family]) s.fence = spec.fence.family; else if (spec.fence.family === 'none') s.fence = 'none';
      if (isFinite(spec.fence.h)) s.fenceH = Math.round(spec.fence.h * 100);
      if (isFinite(spec.fence.step)) { s.fenceStep = Math.round(spec.fence.step * 100); }
    }
    // vartai
    if (spec.gate && isFinite(spec.gate.at)) {
      const gw = num(spec.gate.w, 4); if (spec.gate.at - gw / 2 < -0.01 || spec.gate.at + gw / 2 > F.W / 100 + 0.01) rep.warn.push('Vartai išeina už sklypo gatvės ribos (' + (F.W / 100).toFixed(1) + ' m)');
      const q = F.at(num(spec.gate.at, 3), 0); s.gate = { x: Math.round(q[0]), y: Math.round(q[1]) }; s.gateW = Math.round(gw * 100); rep.gate = { at: spec.gate.at, w: gw };
    } else { delete s.gate; delete s.gateW; }
    if (spec.wicket && isFinite(spec.wicket.at)) { const q = F.at(spec.wicket.at, 0); s.wicket = { x: Math.round(q[0]), y: Math.round(q[1]), w: Math.round(num(spec.wicket.w, 1) * 100) }; rep.wicket = { at: spec.wicket.at, w: num(spec.wicket.w, 1) }; } else delete s.wicket;
    // automobilių aikštelė
    const mkRoom = (type, name, pts, floor) => { const r = { id: N.uid('r'), level: 0, type, name, pts, yard: true }; if (floor) r.floor = floor; p.rooms.push(r); return r; };
    const pk = spec.parking;
    if (pk && num(pk.w, 0) > 0) { const n0 = p.rooms.length; p.rooms = p.rooms.filter((r) => !(r.type === 'driveway' && !r.yard && (r.level || 0) === 0)); if (p.rooms.length < n0) rep.removed = (rep.removed || 0) + n0 - p.rooms.length; } // numatytasis įvažiavimas keičiamas nurodyta aikštele
    if ((spec.paths || []).length) { const n0 = p.rooms.length; p.rooms = p.rooms.filter((r) => !(r.type === 'patio' && r.name === 'Takas' && !r.yard)); if (p.rooms.length < n0) rep.removed = (rep.removed || 0) + n0 - p.rooms.length; } // numatytas takas – taip pat
    if (pk && num(pk.w, 0) > 0 && num(pk.d, 0) > 0) {
      const s0 = num(pk.at, 0), t0 = num(pk.setback, 0), w = num(pk.w, 5), d = num(pk.d, 6), n = Math.max(1, Math.round(num(pk.spots, Math.floor(w / 2.5))));
      if (s0 < 0 || s0 + w > F.W / 100 + 0.01) rep.warn.push('Automobilių aikštelė išeina už sklypo gatvės ribos');
      mkRoom('driveway', 'Automobilių aikštelė (' + n + ' vt.)', rectPts(F, s0, t0, s0 + w, t0 + d), pk.mat || 'out-paving-dark');
      for (let i = 1; i < n; i++) { const x = s0 + i * w / n; mkRoom('patio', 'Vietos žymėjimas', rectPts(F, x - 0.04, t0 + 0.2, x + 0.04, t0 + d - 0.2), 'out-paving-dark'); }
      rep.parking = { spots: n, spotW: +(w / n).toFixed(2), d };
    }
    // takai
    const pt = (v, from) => (v === 'gate' ? F.inv(F.at(num((spec.gate || {}).at, 3), 0)) : v === 'wicket' ? F.inv(F.at(num((spec.wicket || {}).at, 1), 0)) : v === 'door' ? doorInFrame(p, F, from) : Array.isArray(v) ? [num(v[0], 0), num(v[1], 0)] : null);
    (spec.paths || []).forEach((pa, i) => {
      const A = pt(pa.from || 'gate'), Bp = pt(pa.to || 'door', A); if (!A || !Bp) { rep.warn.push('Tako „' + (pa.name || i + 1) + '“ galų nėra (įveskite koordinates arba pridėkite duris)'); return; }
      let route = [A].concat((pa.via || []).map((v) => [num(v[0], 0), num(v[1], 0)]));
      if (!(pa.via && pa.via.length)) { const dt = Bp[1] - A[1]; if (Math.abs(Bp[0] - A[0]) > 0.3 && Math.abs(dt) > 0.5) { const tm = Math.max(A[1] + 0.6, Bp[1] - Math.min(1.2, Math.abs(dt) * 0.5)); route.push([A[0], tm]); route.push([Bp[0], tm]); } }
      route.push([Bp[0], Bp[1] - (Bp[1] > A[1] ? 0.0 : 0)]);
      const w = num(pa.w, 1.2), name = pa.name || 'Takas';
      for (let k = 0; k < route.length - 1; k++) {
        const a = route[k], b = route[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
        const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, e = k === 0 ? 0 : w / 2, f = k === route.length - 2 ? 0 : w / 2; // ties posūkiais – persidengimas, kad nebūtų plyšių
        const A2 = [a[0] - ux * e, a[1] - uy * e], B2 = [b[0] + ux * f, b[1] + uy * f], nx = -uy * w / 2, ny = ux * w / 2;
        mkRoom('patio', name, [[A2[0] + nx, A2[1] + ny], [B2[0] + nx, B2[1] + ny], [B2[0] - nx, B2[1] - ny], [A2[0] - nx, A2[1] - ny]].map((v) => { const q = F.at(v[0], v[1]); return [Math.round(q[0]), Math.round(q[1])]; }), pa.mat || 'out-paving');
      }
      rep.paths++;
    });
    p._rev = (p._rev || 0) + 1; rep.ok = true; return rep;
  }
  function yardSpecOf(p) { return (p.site && p.site.yard) || null; }


  /* ---------- SKLYPO DETALĖS („kiemas kaip tikro sklypo“): nuogrinda, pašto dėžutė su domofonu, konteinerių aikštelė, vartų įranga, lietaus nuvedimas, apšvietimas, baseino
     techninė dėžė. Vienas šaltinis: geometriją (atkarpos, taškai) skaičiuoja šios funkcijos – 3D (parts3d/i-sklypas-realumas.js) piešia tą patį, sąmata (detailLines) skaičiuoja tą patį.
     Nustatymai p.site.details (numatytieji žemiau; išjungti – false). Kainos – prielaida (src 'est', DET-*) – tikslinti K. ---------- */
  const DET_DEF = { blind: { type: 'concrete', w: 60 }, pots: true, mailbox: true, bins: 3, gateHW: true, rainGround: true, wallLamps: true, poolTech: true, edging: true };
  const DET_PRICES = {
    'DET-NUO-B': ['m²', 21, 19, 'Nuogrinda – betoninė juosta (60 cm, armuota, su pagrindu ir kraštu)'],
    'DET-GEO-01': ['m²', 1.1, 0.9, 'Geotekstilė po žvyro nuogrinda'],
    'DET-PD-01': ['vnt', 55, 25, 'Pašto dėžutė (plieninė, su namo numeriu)'],
    'DET-STU-01': ['vnt', 140, 160, 'Stulpelis pašto dėžutei ir domofonui (betoninis / plytų, su pamatu)'],
    'DET-DOM-01': ['kompl.', 230, 90, 'Vaizdo domofonas su vartų atidarymu (lauko panelė ir vidaus monitorius)'],
    'DET-AIK-01': ['m²', 27, 25, 'Konteinerių aikštelė: trinkelės su skaldos pagrindu'],
    'DET-KON-01': ['vnt', 42, 0, 'Šiukšlių konteineris 240 l'],
    'DET-KON-02': ['vnt', 190, 90, 'Konteinerių aptvaras (lentelių sienelė)'],
    'DET-FOT-01': ['kompl.', 65, 40, 'Vartų fotoelementai ir signalinė lempa'],
    'DET-KAB-01': ['m', 3.2, 6.5, 'Kabelis su apsauginiu vamzdžiu ir tranšėja (automatikai, apšvietimui)'],
    'DET-LIE-01': ['vnt', 24, 26, 'Lietvamzdžio prijungimas: smėlio gaudyklė su grotelėmis'],
    'DET-LIE-02': ['m', 7.5, 13, 'Lietaus kanalizacijos vamzdis Ø110 su tranšėja'],
    'DET-LIE-04': ['m', 38, 24, 'Vandens latakas su grotelėmis prie vartų'],
    'DET-LIE-03': ['vnt', 160, 120, 'Sugerties šulinys su dangčiu'],
    'DET-BAS-01': ['vnt', 280, 110, 'Baseino techninė dėžė (apvalkalas įrangai, su ventiliacija)'],
    'DET-BOR-01': ['m', 6.5, 8, 'Vejos kraštas: plieninis / betoninis apvadas'],
    'DET-VAZ-01': ['vnt', 38, 6, 'Vazonas su augalu prie durų'],
    'DET-PAM-01': ['vnt', 0, 0, 'Tvoros stulpo betoninis pamatas su apykakle virš žemės (kaina – tvoros kode)'],
  };
  const regDetPrices = () => Object.keys(DET_PRICES).forEach((k) => { const v = DET_PRICES[k]; if (N.PRICES && !N.PRICES[k]) N.PRICES[k] = { m: v[1], d: v[2], h: Math.round(v[2] / 30 * 100) / 100, u: v[0], name: v[3], src: 'est', note: 'prielaida – tikslinama (K)' }; });
  regDetPrices();
  const detCfg = (p) => { const u = (p.site && p.site.details) || {}, o = {}; Object.keys(DET_DEF).forEach((k) => { const d = DET_DEF[k], x = u[k]; o[k] = typeof d === 'object' ? (x === false ? null : Object.assign({}, d, x && typeof x === 'object' ? x : {})) : x == null ? d : x; }); return o; };
  const outdoorBlock = (p) => (p.rooms || []).filter((r) => N.isOutdoor && N.isOutdoor(r) && (r.level || 0) === 0 && r.type !== 'lawn' && r.pts && r.pts.length >= 3);
  /** Nuogrinda: išorinių pirmo aukšto sienų ruožai (ne prie durų, terasų, takų, įvažiavimo). Grąžina [{ a, b, nn (į išorę), L, w }] – kiekvienas ≤ 60 cm. */
  const BLIND_C = new WeakMap(); // talpykla ne ant projekto (p JSON nekeičiamas – perjungus Paprasta ↔ Statybininkams projektas tas pats)
  function blindSegs(p, w0) {
    const ck = p._rev + '|' + (w0 || 60) + '|' + (p.openings || []).length + '|' + (p.rooms || []).length, c0 = BLIND_C.get(p); if (c0 && c0.k === ck) return c0.v;
    const res = blindSegs0(p, w0); BLIND_C.set(p, { k: ck, v: res }); return res;
  }
  function blindSegs0(p, w0) {
    const out = []; if (!p.levels || !N.levelGeom) return out;
    let g0, houses; try { g0 = N.levelGeom(p, 0); houses = N.levelPolys(p, 0); } catch (e) { return out; }
    if (!g0 || !houses || !houses.length) return out;
    const g = G(), zones = outdoorBlock(p).map((r) => r.pts), doors = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === 0 && N.DOOR_TYPES && N.DOOR_TYPES[o.type || o.cat] && N.DOOR_TYPES[o.type || o.cat].ext);
    const inside = (q) => houses.some((pg) => g.inPoly(q, pg)), inZone = (q) => zones.some((pg) => g.inPoly(q, pg));
    (g0.walls || []).filter((w) => w.ext && g.dist(w.a, w.b) > 40).forEach((w) => {
      const L = g.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], t = w.t || 30;
      let nn = [-u[1], u[0]]; const mp = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      if (inside([mp[0] + nn[0] * (t / 2 + 25), mp[1] + nn[1] * (t / 2 + 25)])) nn = [-nn[0], -nn[1]];
      if (inside([mp[0] + nn[0] * (t / 2 + 25), mp[1] + nn[1] * (t / 2 + 25)])) return;
      const k2 = Math.max(1, Math.ceil(L / 60));
      for (let j = 0; j < k2; j++) {
        const s0 = (L * j) / k2, s1 = (L * (j + 1)) / k2, sm = (s0 + s1) / 2, mid = [w.a[0] + u[0] * sm, w.a[1] + u[1] * sm], out2 = [mid[0] + nn[0] * (t / 2 + (w0 || 60) / 2), mid[1] + nn[1] * (t / 2 + (w0 || 60) / 2)];
        if (inZone(out2) || doors.some((d) => Math.hypot(mid[0] - d.x, mid[1] - d.y) < 110)) continue;
        const a = [w.a[0] + u[0] * s0 + nn[0] * (t / 2), w.a[1] + u[1] * s0 + nn[1] * (t / 2)], b = [w.a[0] + u[0] * s1 + nn[0] * (t / 2), w.a[1] + u[1] * s1 + nn[1] * (t / 2)];
        out.push({ a, b, nn, u, L: s1 - s0 });
      }
    });
    return out;
  }
  /** Pašto dėžutės ir domofono stulpelis (gatvės riboje, šalia vartelių / vartų) ir konteinerių aikštelė (vidinėje pusėje, prie vartų). */
  function frontDetails(p) {
    const s = p.site || {}, F = streetFrame(p, s.street || 'S'); if (!F) return null;
    const gate = s.gate ? F.inv([s.gate.x, s.gate.y]) : null, gw = (s.gateW || 440) / 100, wk = s.wicket ? F.inv([s.wicket.x, s.wicket.y]) : null;
    let ps; if (wk) ps = wk[0] + ((s.wicket.w || 100) / 100) / 2 + 0.45; else if (gate) ps = gate[0] + gw / 2 + 0.7; else ps = Math.min(F.W / 100 - 0.6, 2.2);
    ps = Math.max(0.5, Math.min(F.W / 100 - 0.5, ps));
    // konteinerių aikštelė 2,6 × 1,0 m: arčiausia vietą prie vartų, kuri neužlipa vartų angos, vartelių, stulpelio, zonų (aikštelė, takai, terasos) ir namo
    const zones = outdoorBlock(p).map((r) => r.pts), houses = N.levelPolys ? N.levelPolys(p, 0) : [], g = G(), W = F.W / 100;
    const hit = (s0) => {
      const s1 = s0 + 2.6, t0 = 0.5, t1 = 1.5;
      if (s0 < 0.5 || s1 > W - 0.5) return true;
      if (gate && s1 > gate[0] - gw / 2 - 0.3 && s0 < gate[0] + gw / 2 + 0.3) return true;
      if (wk && s1 > wk[0] - 0.8 && s0 < wk[0] + 0.8) return true;
      if (s1 > ps - 0.6 && s0 < ps + 0.6) return true;
      const pts = []; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 2; b++) pts.push(F.at(s0 + 0.65 * a, t0 + 0.5 * b));
      return pts.some((q) => zones.some((pg) => g.inPoly(q, pg)) || houses.some((pg) => g.inPoly(q, pg)));
    };
    const ref = gate ? gate[0] : ps; let bs = null;
    for (let d = 0; d < W && bs == null; d += 0.4) { for (const sg of [-1, 1]) { const s0 = ref + sg * (gw / 2 + 2.6 / 2 + 0.5 + d) - 1.3; if (!hit(s0)) { bs = s0; break; } } }
    if (bs == null) bs = Math.max(0.6, Math.min(W - 3.2, ps + 1.8));
    return { F, pillar: { s: ps, t: 0.3, at: F.at(ps, 0.3), u: F.r, n: F.m }, bins: { s0: bs, s1: bs + 2.6, t0: 0.5, t1: 1.5, at: F.at(bs + 1.3, 1.0) } };
  }

  /* ---------- GARAŽO VARTAI ↔ ĮVAŽIAVIMAS (kritika S10): danga iki pat vartų, plotis = vartai + 0,5 m, vandens latakas prieš vartus ---------- */
  function garageDoors(p) {
    const out = [], g = G(); if (!N.levelGeom || !(p.levels || []).length) return out;
    let g0; try { g0 = N.levelGeom(p, 0); } catch (e) { return out; }
    const ee = ((p.settings && p.settings.extWall) || 40) / 2, houses = N.levelPolys ? N.levelPolys(p, 0) : [], garages = (p.rooms || []).filter((r) => r.type === 'garage' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
    ((g0 && g0.openings) || []).forEach((at) => {
      const o = at.o, dt = N.DOOR_TYPES && N.DOOR_TYPES[o.type]; if (!at.wall || o.kind !== 'door') return;
      const w = at.wall, Lw = g.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], t0 = (w.t || ee * 2) / 2;
      let n = [-u[1], u[0]]; const mp = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      if (houses.some((pg) => g.inPoly([mp[0] + n[0] * (t0 + 30), mp[1] + n[1] * (t0 + 30)], pg))) n = [-n[0], -n[1]];
      const gar = (dt && dt.style === 'garage') || ((o.w || 0) >= 220 && garages.some((r) => g.inPoly([mp[0] - n[0] * (t0 + 40), mp[1] - n[1] * (t0 + 40)], r.pts)));
      if (!gar) return;
      out.push({ id: o.id, c: [mp[0] + n[0] * t0, mp[1] + n[1] * t0], u, n, W: (o.w || 250) + 50 });
    });
    return out;
  }
  /** Prideda zonas „Įvažiavimas prie garažo“ nuo vartų iki esamos kietos dangos (įvažiavimas / terasa / takas / žvyras) arba – jei dangos nėra – iki sklypo ribos (gatvės).
      Idempotentiška (zonos žymimos link:true). Grąžina pridėtų skaičių. */
  function garageLinkApply(p) {
    const g = G(), graded = (p.rooms || []).some((r) => r.link && r.grade != null); p.rooms = (p.rooms || []).filter((r) => !r.link); let n = 0;
    if (graded) p._rev = (p._rev || 0) + 1; // reljefo talpykla pagal _rev – be senos aikštelės
    const hard = (p.rooms || []).filter((r) => N.isOutdoor && N.isOutdoor(r) && (r.level || 0) === 0 && /driveway|patio|terrace|gravel/.test(r.type) && r.pts && r.pts.length >= 3 && !r.yard);
    const poly = N.sitePolygon ? N.sitePolygon(p) : null, houses = N.levelPolys ? N.levelPolys(p, 0) : [];
    garageDoors(p).forEach((d) => {
      let d0 = null; for (let s = 5; s <= 3000; s += 10) { const q = [d.c[0] + d.n[0] * s, d.c[1] + d.n[1] * s]; if (hard.some((r) => g.inPoly(q, r.pts))) { d0 = s; break; } if (houses.some((pg) => g.inPoly(q, pg))) break; }
      if (d0 != null && d0 < 30) return; // jau susijungia
      let L;
      if (d0 != null) L = d0 + 40;
      else { let sb = null; if (poly) for (let s = 20; s <= 3000; s += 10) { const q = [d.c[0] + d.n[0] * s, d.c[1] + d.n[1] * s]; if (!g.inPoly(q, poly)) { sb = s; break; } } if (sb == null || sb < 150) return; L = sb - 15; } // be įvažiavimo – iki sklypo ribos
      const a = [d.c[0] - d.u[0] * d.W / 2, d.c[1] - d.u[1] * d.W / 2], b = [d.c[0] + d.u[0] * d.W / 2, d.c[1] + d.u[1] * d.W / 2];
      const pts = [a, b, [b[0] + d.n[0] * L, b[1] + d.n[1] * L], [a[0] + d.n[0] * L, a[1] + d.n[1] * L]].map((v) => [Math.round(v[0]), Math.round(v[1])]);
      p.rooms.push({ id: N.uid('r'), level: 0, type: 'driveway', name: 'Įvažiavimas prie garažo', pts: g.area(pts) > 0 ? pts : pts.reverse(), floor: 'out-paving-dark', link: true }); n++;
      // šlaite žemė prieš vartus nebūtinai ties namo pagrindu (garažo grindys – ten): aikštelė išlyginama (žemės darbai įeina į sąmatą)
      const T = N.Terrain; if (T && T.ground && Math.abs(T.ground(p, d.c[0] + d.n[0] * 80, d.c[1] + d.n[1] * 80) - T.BASE) > 5) p.rooms[p.rooms.length - 1].grade = T.BASE;
    });
    if (n) p._rev = (p._rev || 0) + 1;
    return n;
  }
  /** Visų šablonų build() papildomas garažo jungtimi (kritika K24) – kad ir plano testai, ir auksiniai vaizdai matytų pilną įvažiavimą. */
  function hookTemplates() {
    const list = (N.TEMPLATES || []).concat(N.TplPlus && N.TplPlus.all ? N.TplPlus.all() : []);
    list.forEach((t) => { if (!t || t._glHook || typeof t.build !== 'function') return; t._glHook = true; const b = t.build; t.build = function (...a) { const p = b.apply(this, a); try { if (p && Array.isArray(p.rooms)) garageLinkApply(p); } catch (e) { console.error('garažo jungtis', e); } return p; }; });
  }
  if (typeof document !== 'undefined') { document.addEventListener('DOMContentLoaded', () => { try { hookTemplates(); } catch (e) { /* šablonai dar neįkelti */ } }); }
  /** Deterministiniai (nuo 3D nepriklausomi) kiekiai tokiems dalykams, kuriuos 3D piešia pagal maršrutą: takų šviestuvai, bortai, vejos kraštai, tvoros juosta, vazonai.
      Svarbu: sąmata negali priklausyti nuo to, ar 3D jau sukurtas (Paprasta ↔ Statybininkams kaina ta pati). Tikslumas ±~25 % nuo 3D (tikrinama testu). */
  function detStats(p, c) {
    const g = G(), s = p.site || {}; let R = 0, E = null, gp = null;
    try { E = N.Terrain && N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null; gp = gatePoint(p); } catch (e) { E = null; }
    if (E && E.c && gp) R = (g.dist(E.c, gp) * 1.2) / 100;
    const out = { lamps: R > 0 ? Math.round(R / 1.62) : 0, routeLen: R, lampCable: R * 1.15, kerbs: R > 0 ? 2 * R : 0, edgeStrip: 0, edging: 0, pots: E ? 4 : 0 };
    (p.rooms || []).filter((r) => r.type === 'driveway' && !r.yard && !r.link && (r.level || 0) === 0 && r.pts && r.pts.length >= 3).forEach((r) => { out.kerbs += (lineLen(r.pts, true) / 100) * 0.55; });
    try { const poly = N.sitePolygon(p); if (poly && poly.length >= 3 && N.FENCES && N.FENCES[s.fence] && s.fence !== 'none') out.edgeStrip = Math.max(0, (lineLen(poly, true) - (s.gateW || 440)) / 100) * 0.14; } catch (e) { /* be tvoros */ }
    if (c && c.edging) (p.rooms || []).filter((r) => /^(patio|terrace)$/.test(r.type) && (r.level || 0) === 0 && N.isOutdoor && N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => { out.edging += (lineLen(r.pts, true) / 100) * 0.55; });
    Object.keys(out).forEach((k) => { out[k] = Math.round(out[k] * 10) / 10; });
    return out;
  }
  /** Sąmatos eilutės „sklypo detalės“ (tos pačios, kas piešiama 3D); stats – 3D išmatuoti kiekiai (p._detailStats), jei yra. */
  function detailLines(p, X) {
    regDetPrices();
    const out = [], c = detCfg(p), nf = (v) => (N.fmtN ? N.fmtN(v, 1) : String(+v.toFixed(1))), r1 = (v) => Math.round(v * 10) / 10;
    const el = [{ k: 'site', id: 'site-details' }], add = (code, qty, unit, name, basis, extra) => { if (qty > 0 && PRICE(code)) out.push(Object.assign({ code, qty: r1(qty), unit, name, basis, el, level: 0, mult: 1 }, extra || {})); };
    if (!X || !X.built) return out;
    const s = p.site || {};
    if (c.blind) {
      const sg = blindSegs(p, c.blind.w), len = sg.reduce((t, x) => t + x.L, 0) / 100, w = c.blind.w / 100, A = len * w;
      if (A > 0) {
        const tp = c.blind.type, bs = `ruožų ilgis ${nf(len)} m × ${nf(w)} m`;
        if (tp === 'gravel') { add('DNG-04', A, 'm²', 'Nuogrinda: žvyras', bs); add('DET-GEO-01', A, 'm²', 'Nuogrinda: geotekstilė', bs); }
        else if (tp === 'paving') { add('DNG-01', A, 'm²', 'Nuogrinda: trinkelės', bs); add('DNG-02', A, 'm²', 'Nuogrinda: pagrindas', bs); }
        else add('DET-NUO-B', A, 'm²', 'Nuogrinda: betoninė juosta', bs);
        if (c.edging) add('DET-BOR-01', len, 'm', 'Nuogrinda: išorinis apvadas', `ruožų ilgis ${nf(len)} m`);
      }
    }
    const fd = frontDetails(p);
    if (c.mailbox && fd) {
      add('DET-STU-01', 1, 'vnt', 'Pašto dėžutės stulpelis', 'prie vartelių / vartų');
      add('DET-PD-01', 1, 'vnt', 'Pašto dėžutė', '1 vnt.');
      if (c.gateHW) add('DET-DOM-01', 1, 'kompl.', 'Domofonas su vaizdo kamera', 'stulpelyje');
    }
    if (c.bins && fd) {
      const n = Math.max(1, Math.round(+c.bins || 3));
      add('DET-AIK-01', (fd.bins.s1 - fd.bins.s0) * (fd.bins.t1 - fd.bins.t0), 'm²', 'Konteinerių aikštelė: trinkelės ir pagrindas', 'aikštelė ' + nf(fd.bins.s1 - fd.bins.s0) + ' × ' + nf(fd.bins.t1 - fd.bins.t0) + ' m');
      add('DET-KON-01', n, 'vnt', 'Šiukšlių konteineriai 240 l', n + ' vnt.');
      add('DET-KON-02', 1, 'vnt', 'Konteinerių aptvaras', '1 vnt.');
    }
    if (c.gateHW && s.gate && (s.fenceGate !== 'swing') && PRICE('TVR-06')) {
      add('DET-FOT-01', 1, 'kompl.', 'Vartų fotoelementai ir signalinė lempa', 'prie stumdomų vartų');
      let hc = null; try { hc = N.Core.site.gatePoint(p); } catch (e) { /* be namo */ }
      const hp = (N.houseBBox && N.houseBBox(p)) || null;
      if (hc && hp) { const d = Math.hypot(hc[0] - (hp.x0 + hp.x1) / 2, hc[1] - (hp.y0 + hp.y1) / 2) / 100; add('DET-KAB-01', d + 6, 'm', 'Vartų automatikos kabelis', `atstumas iki namo ~${nf(d)} m + 6 m`); }
    }
    if (c.rainGround && PRICE('DET-LIE-04')) garageDoors(p).forEach((d) => add('DET-LIE-04', d.W / 100 - 0.1, 'm', 'Latakas su grotelėmis prieš garažo vartus', `vartų plotis ${nf(d.W / 100 - 0.5)} m + 0,5 m`));
    if (c.rainGround && s.gate && PRICE('DET-LIE-04')) add('DET-LIE-04', (s.gateW || 440) / 100 - 0.04, 'm', 'Latakas su grotelėmis per vartų angą', `vartų plotis ${nf((s.gateW || 440) / 100)} m`);
    if (c.rainGround) {
      let pts = []; try { pts = (N.Core.facade && N.Core.facade.downpipes ? N.Core.facade.downpipes(p) : []); } catch (e) { pts = []; }
      if (pts.length) {
        const pits = Math.max(1, Math.ceil(pts.length / 4)); let len = 0; const hb = N.houseBBox ? N.houseBBox(p) : null;
        pts.forEach((q) => { const px = q.x != null ? q.x : q[0], py = q.y != null ? q.y : q[1]; len += hb ? Math.min(Math.abs(py - hb.y0), Math.abs(py - hb.y1), Math.abs(px - hb.x0), Math.abs(px - hb.x1)) / 100 + 6 : 8; });
        add('DET-LIE-01', pts.length, 'vnt', 'Lietvamzdžių prijungimas (smėlio gaudyklės su grotelėmis)', pts.length + ' lietvamzdžiai');
        add('DET-LIE-02', len, 'm', 'Lietaus kanalizacijos vamzdis su tranšėja', 'iki sugerties šulinio ~6 m + atstumas iki sienos');
        add('DET-LIE-03', pits, 'vnt', 'Sugerties šuliniai', `⌈${pts.length} lietvamzdžiai ÷ 4⌉`);
      }
    }
    if (c.wallLamps) { const doors = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === 0 && N.DOOR_TYPES && N.DOOR_TYPES[o.type || o.cat] && N.DOOR_TYPES[o.type || o.cat].ext).length; add('LAP-02', doors + (c.mailbox && fd ? 1 : 0), 'vnt', 'Sieniniai lauko šviestuvai (prie durų, stulpelyje)', `${doors} durys + stulpelis`); }
    { const fo = (X.objs || []).find((o) => o.kind === 'fence' && o.ref === 'fence'); if (fo && fo.q && fo.q.posts) add('DET-PAM-01', fo.q.posts, 'vnt', 'Tvoros stulpų pamatai (apykaklės)', `${fo.q.posts} stulpų – kaip 3D`, { incl: 'TVR-01' }); }
    const st = detStats(p, c);
    if (st) {
      add('LAP-01', st.lamps, 'vnt', 'Takų šviestuvai (stulpeliai)', `${st.lamps} vnt. – kaip 3D`);
      add('DET-KAB-01', st.lampCable, 'm', 'Takų apšvietimo kabelis su tranšėja', `takas ${nf(st.routeLen)} m`);
      if (c.edging) add('DET-BOR-01', st.edging, 'm', 'Vejos kraštas prie trinkelių (apvadas)', 'terasų, takų ir aikštelių kraštai prie vejos');
      add('DNG-05', st.kerbs, 'm', 'Takų ir įvažiavimo bortai', 'tiek, kiek nupiešta');
      add('DNG-04', st.edgeStrip, 'm²', 'Tvoros kraštų juosta (žvyras / skalda)', 'palei tvorą');
    }
    if (c.pots && st) add('DET-VAZ-01', st.pots, 'vnt', 'Vazonai su augalais prie durų', `${st.pots} vnt. – kaip 3D`);
    if (c.poolTech) { const n = (p.items || []).filter((i) => /^sk-baseinas/.test(i.cat)).length + (p.rooms || []).filter((r) => r.type === 'pool' && (r.level || 0) === 0).length; add('DET-BAS-01', n, 'vnt', 'Baseino techninė dėžė', n + ' baseinas(-ai)'); }
    return out;
  }

  C.site = { detStats, garageDoors, garageLinkApply, hookTemplates, DET_DEF, detCfg, blindSegs, frontDetails, detailLines, yardApply, yardClear, yardSpecOf, streetFrame, doorPoint, defaultNorth: (p) => (N.Terrain && N.Terrain.defaultNorth ? N.Terrain.defaultNorth(p) : 180), rainHarvest, rainConnect, rainDisconnect, GARLAND, fenceProd, stripPoly, toV1, KINDS, DEF, BASE, PLANTS, SPECIES_OF_CAT, RUNOFF_C, RAIN_I, objects, derive, migrate, add, remove, fencePosts, gatePoint, ctxOf, pointAt, lineLen, growH, plantSpec, plantDims, plantFindings, plantFacets, plantFilter, shopping, sheetCurve, sheetOf, parseMature, hedgeDensity, yearOf, seasonOf, water, overlap, footprint };
})();
