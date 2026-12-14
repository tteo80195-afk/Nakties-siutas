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
   kitur – „Katalogo“ lapas (PAM-04 iškasa, PAR-06 gruntas, PAM-08 atraminė sienutė, ELE-41 kabelis, APL-…); be eilutės lape – APL-* įvertinimai
   (src 'est', GRK-06 intervalas). Kas įeina į lapo kainą, rodoma kaip komponento eilutė su kiekiu ir 0 € („kaina įskaičiuota: …“):
     dangos skalda ir smėlis – į DNG-02 (žvyro dangai – į DNG-04), terasos sijos – į TER-0x, sodinimo duobė – į augalo eilutę,
     tvoros stulpai – į TVR-01 (tik kiekis), baseino vonia, kraštas ir įranga – į BAS-01.
   Atskirai įkainojama (lapo pastabos „atskirai“): pagrindas trinkelėms DNG-02, bortai DNG-05, iškasa PAM-04, terasos poliai TER-04,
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
    const drv = (p.rooms || []).find((r) => r.type === 'driveway' && r.pts && r.pts.length >= 3);
    if (drv) return G().centroid(drv.pts);
    try {
      const ground = N.groundLevels ? N.groundLevels(p) : [0];
      const g0 = N.levelGeom(p, ground.length ? ground[0] : 0);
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
      out.push({ ref: 'fence', kind: 'fence', geom: { t: 'line', pts, closed: true }, cfg: { family: s.fence, h: s.fenceH || 150, gates: [{ at: along(pts, true, gatePoint(p)), w: 400, kind: F.style === 'hedge' ? 'gap' : 'gate' }] } });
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
    stored.filter((o) => !o.ref && KINDS[o.kind] && o.geom && Array.isArray(o.geom.pts) && o.geom.pts.length).forEach((o) => res.push(Object.assign({}, o, { cfg: Object.assign({}, DEF[o.kind], o.cfg || {}), linked: false })));
    return res;
  }

  /* ---------- Kiekiai ---------- */
  const PRICE = (code) => (C.PriceBook ? C.PriceBook.get(code) : (N.PRICES || {})[code]);
  /** Projekto kontekstas (kaip estimate.js): pirmo aukšto plotas iki sienų ašių ir ar namas yra. */
  function ctxOf(p) {
    try {
      const ground = N.groundLevels(p), basements = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
      const ga = (i) => C.areas.levelArea(p, i).axis;
      const foot0 = ground.length ? ga(ground[0]) : 0;
      return { foot0, built: [...basements, ...ground].reduce((s, i) => s + ga(i), 0) > 0 };
    } catch (e) { return { foot0: 0, built: false }; }
  }
  /** Vienas objektas → { q, lines }. ctx: { foot0, built, others } (others – kitų poligonų plotas likusiai vejai). */
  function deriveOne(p, o, ctx) {
    const cfg = o.cfg || {}, el = o.room ? [{ k: 'room', id: o.room.id }] : o.item ? [{ k: 'item', id: o.item.id }] : [{ k: 'site', id: o.id }];
    const lv = o.room ? o.room.level : o.item ? o.item.level : 0;
    const lines = [], q = {};
    const L = (code, qty, unit, name, basis, extra) => { if (qty > 0 && PRICE(code)) lines.push(Object.assign({ code, qty, unit, name, basis, el, level: lv, mult: 1 }, extra || {})); };
    const inc = (code, qty, unit, name, basis, of, extra) => L(code, r2(qty), unit, name + ' (kaina įskaičiuota: ' + String((PRICE(of) || {}).name || of) + ')', basis, Object.assign({ incl: of }, extra || {}));
    const pts = o.geom.pts, A = o.geom.t === 'polygon' ? area(pts) : 0, per = o.geom.t === 'polygon' ? lineLen(pts, true) / 100 : 0;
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
      case 'paving': {
        const B = BASE[cfg.base] || BASE.foot, sys = surface() || 'DNG-01', bulk = cfg.base === 'gravel' || sys === 'DNG-04';
        q.area = r2(A); q.border = r2(per);
        q.gravel = r2((A * B.gravel) / 100); q.sand = r2((A * B.sand) / 100); q.excavation = r2((A * (B.cover + B.sand + B.gravel)) / 100);
        const f = `plotas ${nf(A)} m²`;
        // pagrindas: trinkelėms – DNG-02 (atskira lapo eilutė), birioms dangoms – įskaičiuotas į DNG-04
        if (!bulk) L('DNG-02', q.area, 'm²', zoneName + ': pagrindas', `${f}; ${B.name} pagrindas: skalda ${B.gravel} cm, smėlis ${B.sand} cm`);
        const bsys = bulk ? sys : 'DNG-02';
        inc('APL-PGR-01', q.gravel, 'm³', zoneName + ': skalda', `${f} × ${B.gravel} cm`, bsys);
        inc('APL-PGR-02', q.sand, 'm³', zoneName + ': smėlis', `${f} × ${B.sand} cm`, bsys);
        L('PAM-04', q.excavation, 'm³', zoneName + ': iškasa ir grunto išvežimas', `${f} × (danga ${B.cover} + smėlis ${B.sand} + skalda ${B.gravel}) cm`);
        L('DNG-05', q.border, 'm', zoneName + ': bortai', `perimetras ${nf(per)} m`);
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
          const a = Math.max(0, plot - ctx.foot0 - ctx.others);
          q.area = +a.toFixed(0);
          L((PRICE('AUG-05') ? 'AUG-05' : 'APL-05'), q.area, 'm²', 'Likusio sklypo veja', `sklypo plotas ${nf(plot, 1)} m² − pirmo aukšto plotas iki sienų ašių ${nf(ctx.foot0, 1)} m² − kietosios dangos ${nf(ctx.others, 1)} m²`, { el: [{ k: 'site' }] });
        } else {
          q.area = r2(A);
          if (o.room) surface(); else L(cfg.type === 'roll' ? 'AUG-06' : 'AUG-05', q.area, 'm²', zoneName + (cfg.type === 'roll' ? ': ritininė veja' : ': sėjama veja'), `plotas ${nf(A)} m²`);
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
      case 'pool': {
        const dep = (cfg.depth || 150) / 100;
        q.area = r2(A); q.excavation = r2(A * (dep + 0.3)); q.shell = r2(A + per * dep); q.edge = r2(per); q.equipment = 1;
        let sys = o.room ? surface() : null;
        if (!sys) { sys = 'BAS-01'; L('BAS-01', 1, 'kompl.', KINDS.pool.name, '1 kompl.'); }
        L('PAM-04', q.excavation, 'm³', zoneName + ': iškasa ir grunto išvežimas', `plotas ${nf(A)} m² × (gylis ${nf(dep)} + 0,3) m`);
        inc('APL-BAS-01', q.shell, 'm²', zoneName + ': vonia', `dugnas ${nf(A)} m² + perimetras ${nf(per)} m × gylis ${nf(dep)} m`, sys);
        inc('APL-BAS-02', q.edge, 'm', zoneName + ': kraštas', `perimetras ${nf(per)} m`, sys);
        inc('APL-BAS-03', 1, 'kompl.', zoneName + ': įranga' + (cfg.heat ? ' su šildymu' : ''), '1 kompl.', sys);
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
          L(F.price, qq, F.perM2 ? 'm²' : 'm', F.name || KINDS.fence.name, basis + m2, { mult: F.mult || 1, el: o.ref === 'fence' ? [{ k: 'site' }] : el });
        }
        const gEl = { el: o.ref === 'fence' ? [{ k: 'site' }] : el };
        if (F.style !== 'hedge' && q.gates) {
          if (PRICE('TVR-04')) {
            L('TVR-04', q.gates, 'vnt', 'Stumdomi kiemo vartai', q.gates + ' vnt.', gEl);
            L('TVR-05', q.gates, 'vnt', 'Vartų pamatas', q.gates + ' vnt.', gEl);
            if (cfg.auto !== false) L('TVR-06', q.gates, 'kompl.', 'Vartų automatika', q.gates + ' kompl.', gEl);
          } else L('APL-02', q.gates, 'vnt', (PRICE('APL-02') || {}).name, q.gates + ' vnt.', gEl);
        }
        L('TVR-07', q.wickets, 'vnt', 'Varteliai', q.wickets + ' vnt.');
        break;
      }
      case 'hedge': {
        const len = o.item ? o.dm.w / 100 : lineLen(pts, false) / 100;
        q.len = r2(len); q.plants = Math.ceil(len * (cfg.density || 2) - 1e-9);
        if (o.item) lines.push(...itemLines(o.item));
        else L(cfg.price || 'AUG-03', q.len, 'm', KINDS.hedge.name, `ilgis ${nf(q.len)} m; augalų ⌈${nf(q.len)} m × ${cfg.density || 2} vnt/m⌉ = ${q.plants}`, { mult: cfg.mult || 1 });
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
    X.others = objs.filter((o) => o.geom.t === 'polygon' && !(o.cfg && o.cfg.rest) && !o.item).reduce((s, o) => s + area(o.geom.pts), 0);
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
    return { objs: res, lines, byId: new Map(res.map((o) => [o.id, o])) };
  }

  /* ---------- Migracija ir redagavimas ---------- */
  /** v1 → site.objects: susietiems šaltiniams įrašomi { id, kind, ref, geom (momentinė kopija), cfg }; dingusių šaltinių įrašai pašalinami.
      Idempotentiška; v1 laukai nekeičiami. note(m) – žurnalui. */
  function migrate(p, note) {
    if (!isObj(p)) return p;
    p.site = isObj(p.site) ? p.site : {};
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
      o.geom = { t: l.geom.t, pts: l.geom.pts.map((v) => [Math.round(v[0] * 10) / 10, Math.round(v[1] * 10) / 10]) };
      if (l.geom.closed) o.geom.closed = true;
      if (!isObj(o.cfg)) o.cfg = {};
    });
    return p;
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

  C.site = { KINDS, DEF, BASE, objects, derive, migrate, add, remove, fencePosts, gatePoint, ctxOf, pointAt, lineLen };
})();
