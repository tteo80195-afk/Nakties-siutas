/* N.Core.Structure (ARCHITEKTURA-v2 E5; T34, agentas S1): perdangų laukai, atramos ir pasiūlymai – be UI.
   Tikrinamos visos perdangos, kurias rodo pjūviai: tarpaukštinė (virš aukšto, virš kurio yra kitas aukštas), viršutinio aukšto
   lubų perdanga po šlaitiniu stogu (be pastogės) ir plokščio stogo g/b plokštė. Pastogės lubos (sąvaržos) netikrinamos.
   Atramos: laikančios sienos (tik N.isBearingWall – išorinės, ≥ 15 cm, wallProps[raktas].bearing) ir sijos (p.supports kind 'beam');
   kolonos (p.supports kind 'column') remia sijas. Laisvas tarpatramis taške – trumpesnė kryptis tarp atramų paviršių (vienkryptė
   plokštė klojama trumpesne kryptimi); taškai, kur jis viršija ribą, jungiami į laukus (nekertant atramų) – kiekvienam laukui vienas radinys.
   Ribos – data/rules/structure/lt-konstrukcijos.json (slab.rows pagal tipą ir storį; sijos ir kolonos – beam.rows, column.rows;
   span.mode: šablonams „warn“ su „Pataisyti“, generatoriui „auto“).
   Pasiūlymai (bandomi kopijoje: laukas turi išnykti, kitų konstrukcijų radinių neturi atsirasti; kainos pokytis – N.estimate):
     a) tinkamą vidinę pertvarą padaryti laikančia (p.wallProps[raktas].bearing = true, core/walls.js – keičiasi tik tipas; pamatai po ja – pagal T26);
     b) sija (-os) per lauką (p.supports: medžiaga, profilis product, ilgis) – sąmatoje SIJ-*;
     c) sija su kolona (-omis) (virš aukštesnio aukšto – kolonos per visus žemesnius aukštus iki pamato) – SIJ-* + KOL-01.
   Duomenys: p.supports [{id, kind: 'beam'|'column', level, a, b | x, y, product, slab}] – absoliučios koordinatės; laikanti siena – tik
   wallProps (stabilūs sienų raktai, E3). Ankstesnis p.bearing [{level, a, b}] – tik migracijos šaltinis (core/migrate.js → wallProps).
   API: N.Core.Structure.slabs(p) · supports(p, li) · bays(p) · findings(p) · proposals(p, f) · firstProposal(p, f) · applyOps(p, ops) ·
        auto(p) (generatorius) · estLines(p, add, B) (sąmata) · beamRow(s) · colRow(s) · allBeams(p) · allCols(p).
   UI (planas, pjūviai, normų sąrašo mygtukai) – app/js/tarpatramis.js (N.Span). */
(function () {
  const N = (window.N = window.N || {});
  N.Core = N.Core || {};
  const G = new Proxy({}, { get: (o, k) => N.G[k] }); // core/ įkeliamas prieš model.js – N.G imamas kvietimo metu
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const f1 = (v) => N.fmtN(v, 1), f2 = (v) => N.fmtN(v, 2);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RU = () => N.STRUCT_RULES || {};
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const money = (v) => (v >= 0 ? '+' : '−') + (N.fmtE ? N.fmtE(Math.abs(v)) : Math.round(Math.abs(v)) + ' €');

  // ARCHITEKTURA-v2 E5: sijos ir kolonos – p.supports [{id, kind: 'beam'|'column', level, a, b | x, y, product, slab}], absoliučios koordinatės;
  // vidinės sienos, padarytos laikančiomis – p.wallProps[stabilus raktas].bearing (ne levelGeom id d0_5, kuris keičiasi pakeitus planą)
  const allBeams = (p) => (p.supports || []).filter((s) => s.kind === 'beam');
  const allCols = (p) => (p.supports || []).filter((s) => s.kind === 'column');
  const beamsOf = (p, li) => allBeams(p).filter((b) => b.level === li);
  const colsOf = (p, li) => allCols(p).filter((c) => c.level === li);
  const BEAMS = () => ((RU().beam || {}).rows || []);
  const beamRow = (b) => BEAMS().find((r) => r.id === b.product) || { id: b.product, name: b.product, mat: 'steel', bMm: 200, hMm: 300, kgm: 61.3, maxSpanCm: 0, price: 'SIJ-01' };
  const colRow = (c) => (((RU().column || {}).rows || []).find((r) => r.id === c.product)) || { id: c.product, name: c.product, bMm: 100, price: 'KOL-01' };
  const lvls = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);

  /** Perdangos lentelės eilutė pagal tipą ir konstrukcinį storį (mm): didžiausia, kurios storis ≤ turimo; plonesnei – mažiausia. */
  function slabRow(type, tMm) {
    const rows = ((RU().slab || {}).rows || []).filter((r) => r.type === type).sort((a, b) => a.tMm - b.tMm);
    if (!rows.length) return null;
    return rows.filter((r) => r.tMm <= tMm + 0.5).pop() || rows[0];
  }

  /** Tikrinamos perdangos: [{li, kind: 'mid'|'top'|'roof', type, tMm, row}] – li: aukštas, virš kurio perdanga. */
  function slabs(p) {
    const lv = lvls(p), att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    const rt = (N.ROOF_TYPES || {})[(p.roof || {}).type] || {};
    const fin = (RU().slab || {}).finishMm || 80;
    const out = [];
    lv.forEach((li) => {
      if (att && att.li === li) return; // pastogė: lubos – sąvaržos, stogas remiasi į išorines sienas
      const kind = lv.includes(li + 1) ? 'mid' : rt.flat ? 'roof' : 'top';
      const type = kind === 'roof' ? 'PER-01' : (p.exterior && p.exterior.slabType) || 'PER-01';
      const L = N.getLevel(p, li) || { slab: 30 };
      const tMm = (L.slab || 30) * 10 - fin;
      const row = slabRow(type, tMm);
      if (row) out.push({ li, kind, type, tMm, row, terr: !!rt.terrace });
    });
    return out;
  }

  /** Perdangos virš aukšto li atramos: laikančios sienos ir sijos (atkarpos su puse pločio). */
  function supports(p, li) {
    const W = N.bearingWalls(p, li).map((w) => ({ a: w.a, b: w.b, half: (w.t || 20) / 2, k: 'wall', id: w.id }));
    const B = beamsOf(p, li).map((b) => ({ a: b.a, b: b.b, half: (beamRow(b).bMm || 200) / 20, k: 'beam', id: b.id }));
    return W.concat(B);
  }
  /** Spindulys iš taško ašies kryptimi (0 – x, 1 – y) iki artimiausių atramų abiejose pusėse. */
  function ray(SP, pt, axis) {
    let lo = null, hi = null;
    for (const s of SP) {
      const a = s.a, b = s.b, c0 = axis ? a[0] : a[1], c1 = axis ? b[0] : b[1], q0 = axis ? a[1] : a[0], q1 = axis ? b[1] : b[0];
      const pc = axis ? pt[0] : pt[1], pq = axis ? pt[1] : pt[0];
      if (Math.abs(c1 - c0) < 1) continue; // lygiagreti spinduliui
      if (pc < Math.min(c0, c1) - 0.5 || pc > Math.max(c0, c1) + 0.5) continue;
      const q = q0 + ((pc - c0) * (q1 - q0)) / (c1 - c0), d = q - pq;
      if (d < 0 && (!lo || -d < lo.d)) lo = { d: -d, half: s.half, s };
      if (d > 0 && (!hi || d < hi.d)) hi = { d, half: s.half, s };
    }
    if (!lo || !hi) return { span: Infinity };
    const A = axis ? [pt[0], pt[1] - lo.d] : [pt[0] - lo.d, pt[1]], B = axis ? [pt[0], pt[1] + hi.d] : [pt[0] + hi.d, pt[1]];
    return { span: lo.d + hi.d - lo.half - hi.half, A, B, lo, hi };
  }
  const stairHoles = (p, li) => p.items.filter((it) => it.level === li && (N.ITEMS[it.cat] || {}).stairs).map((it) => { const d = N.itemDims(it); return G.itemPts(it, d.w + 20, d.d + 20); });

  /** Vienos perdangos tinklelis ir laukai, kuriuose tarpatramis viršija ribą. */
  function slabBays(p, sl) {
    const li = sl.li, SP = supports(p, li), polys = N.levelPolys(p, li);
    const res = { sl, bays: [], max: 0, cells: [] };
    if (!polys.length) return res;
    const holes = sl.kind === 'mid' || (sl.kind === 'roof' && sl.terr) ? stairHoles(p, li) : [];
    const step = (RU().span || {}).gridCm || 40;
    const bb = G.bbox(polys.flat());
    const nx = Math.max(1, Math.round(bb.w / step)), ny = Math.max(1, Math.round(bb.h / step)), sx = bb.w / nx, sy = bb.h / ny;
    const grid = new Map();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const pt = [bb.x0 + (i + 0.5) * sx, bb.y0 + (j + 0.5) * sy];
      if (!polys.some((q) => G.inPoly(pt, q)) || holes.some((q) => G.inPoly(pt, q))) continue;
      if (SP.some((s) => G.proj(s.a, s.b, pt).d <= s.half + 0.5)) continue; // taškas ant atramos (sienos ar sijos)
      const rx = ray(SP, pt, 0), ry = ray(SP, pt, 1), g = rx.span <= ry.span ? Object.assign({ axis: 0 }, rx) : Object.assign({ axis: 1 }, ry);
      if (!isFinite(g.span)) continue;
      const c = { i, j, pt, span: g.span, axis: g.axis, A: g.A, B: g.B, other: g.axis ? rx.span : ry.span };
      grid.set(i + ',' + j, c);
      res.cells.push(c);
      if (g.span > res.max) res.max = g.span;
    }
    const lim = sl.row.maxSpanCm + 0.5, seen = new Set();
    const crosses = (a, b) => SP.some((s) => G.segInter(a.pt, b.pt, s.a, s.b));
    res.cells.filter((c) => c.span > lim).forEach((c0) => {
      const k0 = c0.i + ',' + c0.j;
      if (seen.has(k0)) return;
      const cl = [], st = [c0];
      seen.add(k0);
      while (st.length) {
        const c = st.pop();
        cl.push(c);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => {
          const k = c.i + di + ',' + (c.j + dj), n = grid.get(k);
          if (!n || seen.has(k) || n.span <= lim || crosses(c, n)) return;
          seen.add(k); st.push(n);
        });
      }
      const xs = cl.map((c) => c.pt[0]), ys = cl.map((c) => c.pt[1]);
      const rect = { x0: Math.min(...xs) - sx / 2, y0: Math.min(...ys) - sy / 2, x1: Math.max(...xs) + sx / 2, y1: Math.max(...ys) + sy / 2 };
      const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2;
      let w = null;
      cl.forEach((c) => { const dc = Math.hypot(c.pt[0] - cx, c.pt[1] - cy); if (!w || c.span > w.span + 1 || (Math.abs(c.span - w.span) <= 1 && dc < w.dc)) w = Object.assign({ dc }, c); });
      res.bays.push({ li, kind: sl.kind, type: sl.type, tMm: sl.tMm, row: sl.row, span: w.span, other: w.other, axis: w.axis, A: w.A, B: w.B, pt: [(w.A[0] + w.B[0]) / 2, (w.A[1] + w.B[1]) / 2], at: w.pt, rect, n: cl.length });
    });
    return res;
  }

  const memo = new WeakMap();
  /** Visų perdangų laukai, kuriuose tarpatramis viršija ribą. */
  function bays(p) {
    const m = memo.get(p);
    if (m && m.rev === (p._rev || 0)) return m.v;
    const v = [];
    slabs(p).forEach((sl) => slabBays(p, sl).bays.forEach((b) => v.push(b)));
    memo.set(p, { rev: p._rev || 0, v });
    return v;
  }
  const rectPts = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  const lvGen = (i) => (i < 0 ? t('rūsio') : t('{n} aukšto', { n: i + 1 }));
  const slabName = (b) => (b.kind === 'mid' ? t('Perdanga virš {lv}', { lv: lvGen(b.li) }) : b.kind === 'roof' ? t('Plokščio stogo g/b plokštė virš {lv}', { lv: lvGen(b.li) }) : t('Lubų perdanga virš {lv} (po stogu)', { lv: lvGen(b.li) }));

  /** Radiniai normų formatu (structcheck.js kviečia vietoj senosios vienos perdangos patikros). */
  function findings(p) {
    return bays(p).map((b) => {
      // patalpa nurodoma, jei laukas – vienoje patalpoje (kitaip – visas aukštas)
      const inR = p.rooms.filter((r) => { if (r.level !== b.li || N.isOutdoor(r) || r.pts.length < 3) return false; const q = G.bbox(r.pts); return q.x0 < b.rect.x1 - 30 && q.x1 > b.rect.x0 + 30 && q.y0 < b.rect.y1 - 30 && q.y1 > b.rect.y0 + 30; });
      const room = inR.length === 1 ? inR[0] : null;
      const rn = room ? room.name || (N.ROOM_TYPES[room.type] || {}).name : '';
      const nx = ((RU().slab || {}).rows || []).filter((r) => r.type === b.type && r.maxSpanCm >= b.span).sort((x, y) => x.tMm - y.tMm)[0];
      return {
        severity: 'įspėjimas', code: 'str-span', str: true, span: true, level: b.li, roomId: room ? room.id : null,
        title: t('Tarpatramis {s} m > {m} m – reikia laikančios sienos, sijos arba kolonos (patikrinti konstruktoriui)', { s: f1(b.span / 100), m: f1(b.row.maxSpanCm / 100) }),
        text: t('{sl}{room}: laisvas tarpatramis tarp atramų ~{s} m trumpesne kryptimi{o}, o {n} ({th} mm) – rekomenduojama iki {m} m ({src}). Atramos – tik laikančios sienos ir sijos; pertvaros (< 15 cm) perdangos nelaiko.', { sl: slabName(b), room: rn ? ' (' + rn + ')' : '', o: isFinite(b.other) && b.other > b.span + 20 ? t(' (kita kryptimi – {l} m)', { l: f1(b.other / 100) }) : '', s: f1(b.span / 100), n: t(b.row.name).toLowerCase(), th: Math.round(b.tMm), m: f1(b.row.maxSpanCm / 100), src: vis(b.row.src).split(':')[0] }),
        fix: t('Patikrinti konstruktoriui') + ': ' + (nx ? t('pasirinkite pasiūlymą žemiau (laikanti siena, sija arba sija su kolona) arba storesnę perdangą (pvz., {n} {th} mm – iki {m} m).', { n: t(nx.name).toLowerCase(), th: nx.tMm, m: f1(nx.maxSpanCm / 100) }) : t('pasirinkite pasiūlymą žemiau – laikanti siena, sija arba sija su kolona; tokiam tarpatramiui tipinės perdangos neužtenka.')),
        val: f1(b.span / 100) + ' m', lim: '≤ ' + f1(b.row.maxSpanCm / 100) + ' m', at: b.pt, bay: b,
        els: [{ k: 'pt', li: b.li, x: b.pt[0], y: b.pt[1] }, { k: 'seg', li: b.li, a: b.A, b: b.B, t: 8 }].concat(inR.map((r) => ({ k: 'room', id: r.id }))), // lauko patalpos – plane ir 3D
      };
    });
  }

  /* ---------- Pasiūlymai ---------- */
  const unit = (a, b) => { const L = G.dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  /** Ar siena w guli ant linijos q (abu galai ≤ 2 cm nuo tiesės ir sutampa ≥ 50 % sienos ilgio) – N.onBearLine (model.js). */
  const onLine = (q, w) => (N.onBearLine ? N.onBearLine(q, w) : false);
  /** Pakeitimai kopijai ar projektui: {bear: [{level, keys}] → p.wallProps[raktas].bearing = true, supports: [...] → p.supports} */
  function applyOps(p, ops) {
    if (ops.bear && ops.bear.length) setBearing(p, ops.bear.flatMap((q) => q.keys || []), true);
    if (ops.supports && ops.supports.length) p.supports = (p.supports || []).concat(JSON.parse(JSON.stringify(ops.supports)));
    p._rev = (p._rev || 0) + 1;
  }
  /** Lauko likęs didžiausias tarpatramis po pakeitimų (tik ta pati perdanga ir lauko stačiakampis). */
  function remain(c, b) {
    const sl = slabs(c).find((s) => s.li === b.li && s.kind === b.kind);
    if (!sl) return 0;
    const r = b.rect, R = slabBays(c, sl);
    return R.cells.filter((x) => x.pt[0] >= r.x0 && x.pt[0] <= r.x1 && x.pt[1] >= r.y0 && x.pt[1] <= r.y1).reduce((m, x) => Math.max(m, x.span), 0);
  }
  const strCount = (L) => { const m = {}; L.forEach((f) => { if (f.str && f.code !== 'str-span') m[f.code] = (m[f.code] || 0) + 1; }); return m; };
  /** Lengva bandomoji kopija: nauji tik atramų masyvai ir objektas (levelGeom ir patikrų talpyklos – pagal objektą); be inžinerijos
   *  (vamzdžių kolizijos atramų pasiūlymams neaktualios, o jų skaičiavimas brangus). Patalpos, sienos ir angos – tik skaitomos. */
  const light = (p) => Object.assign({}, p, { eng: null, wallProps: Object.assign({}, p.wallProps || {}), supports: (p.supports || []).slice(), _rev: (p._rev || 0) + 1 });
  const strCheck = (c) => (N.Struct ? N.Struct.check(c) : findings(c));
  /** Sienos stabilūs raktai (E3: sujungtos sienos – visų atkarpų raktai). */
  const keysOf = (w) => (w && (w.keys || (w.key ? [w.key] : []))) || [];
  /** wallProps[raktas].bearing (kiti sienos sprendimai – asm, set – išlieka); on = false – pašalina. */
  function setBearing(p, keys, on) {
    const W = N.Core.walls;
    if (!W) return;
    p.wallProps = Object.assign({}, p.wallProps || {});
    keys.forEach((k) => {
      const P = Object.assign({}, (p.wallProps || {})[k] || {});
      if (on) P.bearing = true; else delete P.bearing;
      W.setProps(p, k, Object.keys(P).length ? P : null);
    });
  }
  const overlaps = (a, b) => a.x0 < b.x1 - 5 && a.x1 > b.x0 + 5 && a.y0 < b.y1 - 5 && a.y1 > b.y0 + 5;
  /** Bandymas kopijoje: ar laukas išnyko ir neatsirado naujų konstrukcijų radinių; kainos pokytis. */
  function trial(p, b, ops, base) {
    const c = light(p);
    applyOps(c, ops);
    const after = strCheck(c);
    const left = after.filter((f) => f.code === 'str-span' && f.level === b.li && f.bay && f.bay.kind === b.kind && overlaps(f.bay.rect, b.rect));
    const s0 = strCount(base.list), s1 = strCount(after);
    const worse = Object.keys(s1).filter((k) => s1[k] > (s0[k] || 0));
    let cost = 0;
    if (!base.noCost) try { cost = N.estimate(c).total - base.total; } catch (e) { cost = 0; }
    return { ok: !left.length && !worse.length, left: left.length, worse, cost, c };
  }

  /** a) vidinės pertvaros, kurias padarius laikančiomis laukas išnyksta (centriškiausia / storiausia; iki 3 sienų). */
  function propBear(p, b, base) {
    const lim = b.row.maxSpanCm, e = b.axis ? [0, 1] : [1, 0], mid = b.pt, r = b.rect;
    const lv = lvls(p);
    const cand = N.levelGeom(p, b.li).walls.filter((w) => {
      if (w.ext || w.kind === 'fence' || N.isBearingWall(w)) return false;
      const L = G.dist(w.a, w.b);
      if (L < 100) return false;
      const u = unit(w.a, w.b);
      if (Math.abs(u[0] * e[0] + u[1] * e[1]) > 0.3 && Math.abs(u[0] * e[1] - u[1] * e[0]) > 0.3) return false; // ašinė (x arba y kryptimi)
      const bbw = G.bbox([w.a, w.b]);
      return bbw.x1 >= r.x0 + 30 && bbw.x0 <= r.x1 - 30 && bbw.y1 >= r.y0 + 30 && bbw.y0 <= r.y1 - 30; // kerta lauką
    });
    if (!cand.length) return null;
    // laikančios sienos tąsa žemesniuose aukštuose (apkrovos kelias iki pamato): ta pačia linija einančios vidinės sienos
    const opsFor = (ws) => {
      const bear = [];
      ws.forEach((w) => {
        bear.push({ level: b.li, keys: keysOf(w) });
        lv.filter((l) => l < b.li).forEach((l) => N.levelGeom(p, l).walls.forEach((v) => { if (!v.ext && v.kind !== 'fence' && !N.isBearingWall(v) && onLine({ a: w.a, b: w.b }, v)) bear.push({ level: l, keys: keysOf(v) }); }));
      });
      return { bear };
    };
    let pick = [];
    for (let round = 0; round < 3; round++) {
      let best = null;
      cand.filter((w) => !pick.includes(w)).forEach((w) => {
        const c = light(p);
        applyOps(c, opsFor(pick.concat([w])));
        const rem = remain(c, b), m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
        const dc = Math.hypot(m[0] - mid[0], m[1] - mid[1]);
        const sc = { w, rem, dc, t: w.t || 0, L: G.dist(w.a, w.b) };
        if (!best || sc.rem < best.rem - 1 || (Math.abs(sc.rem - best.rem) <= 1 && (sc.t > best.t || (sc.t === best.t && (sc.dc < best.dc - 1 || (Math.abs(sc.dc - best.dc) <= 1 && sc.L > best.L)))))) best = sc;
      });
      if (!best) break;
      pick.push(best.w);
      if (best.rem <= lim + 0.5) break;
    }
    if (!pick.length) return null;
    const ops = opsFor(pick), T = trial(p, b, ops, base);
    if (!T.ok) return null;
    const len = pick.reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
    const nm = (w) => { const rs = (w.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).filter(Boolean).map((r) => r.name || (N.ROOM_TYPES[r.type] || {}).name); return rs.length === 2 ? t('tarp „{a}“ ir „{b}“', { a: rs[0], b: rs[1] }) : ''; };
    return { k: 'bear', ops, cost: T.cost, label: pick.length === 1 ? t('Laikanti siena {w} ({l} m, {c})', { w: nm(pick[0]) || t('vietoj pertvaros'), l: f1(len), c: money(T.cost) }) : t('{n} vidinės sienos – laikančios ({l} m, {c})', { n: pick.length, l: f1(len), c: money(T.cost) }), walls: pick.map((w) => ({ a: w.a, b: w.b })) };
  }

  /** Sijos linija statmenai tarpatramiui per tašką pt: galai – ant artimiausių laikančių sienų ašių. */
  function beamLine(p, li, pt, axis) {
    const W = N.bearingWalls(p, li).map((w) => ({ a: w.a, b: w.b, half: (w.t || 20) / 2 }));
    const r = ray(W, pt, axis ? 0 : 1); // statmena kryptis
    if (!isFinite(r.span)) return null;
    const R = (q) => [Math.round(q[0]), Math.round(q[1])];
    return { a: R(r.A), b: R(r.B), clear: r.span };
  }
  const pickSec = (mat, span) => BEAMS().filter((x) => x.mat === mat).sort((x, y) => x.maxSpanCm - y.maxSpanCm).find((x) => x.maxSpanCm >= span);
  /** Kiek sijų reikia, kad laukas būtų ≤ ribos, ir jų padėtys tarpatramio atkarpoje. */
  function beamPositions(r, lim, bw) {
    let n = 1;
    while (n < 4 && (r.span - n * bw) / (n + 1) > lim - 10) n++;
    const out = [];
    for (let k = 1; k <= n; k++) { const u = k / (n + 1); out.push([r.A[0] + (r.B[0] - r.A[0]) * u, r.A[1] + (r.B[1] - r.A[1]) * u]); }
    return out;
  }
  let seq = 0;
  const nid = (pfx) => pfx + Date.now().toString(36).slice(-4) + (++seq).toString(36) + Math.random().toString(36).slice(2, 5);
  /** b) tik sijos (plieninės HEB) per visą lauką; c) sija su kolonomis (mažesnis profilis). Bandomos abi sijų kryptys:
   *  pirmiausia statmenai trumpesniam tarpatramiui, paskui – skaidant ilgesnę kryptį; b – pigesnis tinkamas, c – pirmas tinkamas. */
  function propBeam(p, b, base, withCols) {
    const SP = supports(p, b.li);
    let best = null;
    for (const ax of [b.axis, 1 - b.axis]) {
      const r = ax === b.axis ? { span: b.span, A: b.A, B: b.B } : ray(SP, b.at, ax);
      if (!isFinite(r.span)) continue;
      const res = beamsFor(p, b, base, withCols, ax, r);
      if (res && (!best || res.cost < best.cost)) best = res;
      if (best && withCols) break;
    }
    return best;
  }
  function beamsFor(p, b, base, withCols, ax, r) {
    const lv = lvls(p), beams = [], cols = [];
    // sija – virš pertvaros, jei ji arčiau nei 60 cm nuo skaičiuotinės padėties (paslepiama sienoje), kitaip – suapvalinta iki 5 cm
    const e = ax ? [0, 1] : [1, 0], IW = N.levelGeom(p, b.li).walls.filter((w) => !w.ext && w.kind !== 'fence' && Math.abs(unit(w.a, w.b)[ax]) < 0.05);
    const snap = (q) => {
      const c = q[0] * e[0] + q[1] * e[1];
      let best = null;
      IW.forEach((w) => { const cw = w.a[0] * e[0] + w.a[1] * e[1], d = Math.abs(cw - c); if (d <= 60 && G.proj(w.a, w.b, [q[0] + e[0] * (cw - c), q[1] + e[1] * (cw - c)]).d < 1 && (!best || d < best.d)) best = { d, cw }; });
      const c2 = best ? best.cw : Math.round(c / 5) * 5;
      return [q[0] + e[0] * (c2 - c), q[1] + e[1] * (c2 - c)];
    };
    for (const q0 of beamPositions(r, b.row.maxSpanCm, 20)) {
      const q = snap(q0);
      const ln = beamLine(p, b.li, q, ax);
      if (!ln || ln.clear < 50) return null;
      if (!withCols) {
        const sec = pickSec('steel', ln.clear);
        if (!sec) return null;
        beams.push({ id: nid('s'), kind: 'beam', level: b.li, a: ln.a, b: ln.b, mat: sec.mat, product: sec.id, slab: b.kind, clear: Math.round(ln.clear) });
      } else {
        const ref = pickSec('steel', 450) || BEAMS()[0];
        const n = Math.max(1, Math.ceil(ln.clear / ref.maxSpanCm) - 1);
        const cw = (colRow({ product: 'SHS100' }).bMm || 100) / 10;
        const sec = pickSec('steel', (ln.clear - n * cw) / (n + 1));
        if (!sec) return null;
        const id = nid('s');
        beams.push({ id, kind: 'beam', level: b.li, a: ln.a, b: ln.b, mat: sec.mat, product: sec.id, slab: b.kind, clear: Math.round(ln.clear), cols: n });
        const u = unit(ln.a, ln.b), L = G.dist(ln.a, ln.b), off = (L - ln.clear) / 2;
        for (let k = 1; k <= n; k++) {
          const s = off + (ln.clear * k) / (n + 1), xy = [Math.round(ln.a[0] + u[0] * s), Math.round(ln.a[1] + u[1] * s)];
          cols.push({ id: nid('k'), kind: 'column', level: b.li, x: xy[0], y: xy[1], product: 'SHS100', beam: id });
          // virš aukštesnio aukšto – kolona per visus žemesnius aukštus iki pamato (jei ten nėra laikančios sienos)
          lv.filter((l) => l < b.li).forEach((l) => {
            if (!N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp))) return;
            if (N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5)) return;
            cols.push({ id: nid('k'), kind: 'column', level: l, x: xy[0], y: xy[1], product: 'SHS100', under: id });
          });
        }
      }
    }
    if (!beams.length) return null;
    const ops = { supports: beams.concat(cols) }, T = trial(p, b, ops, base);
    if (!T.ok) return null;
    const sec = beamRow(beams[0]);
    const Ltxt = f1(beams.reduce((s, x) => s + x.clear, 0) / 100 / beams.length);
    const nc = cols.filter((c) => c.level === b.li).length;
    const nm = (beams.length > 1 ? beams.length + ' × ' : '') + t(sec.name);
    const label = withCols ? t('{sec} su kolonomis: {n} vnt. ({c})', { sec: nm, n: nc, c: money(T.cost) }) : t('{sec}, L = {l} m ({c})', { sec: nm, l: Ltxt, c: money(T.cost) });
    return { k: withCols ? 'col' : 'beam', ops, cost: T.cost, label };
  }

  const pmemo = new WeakMap();
  /** Lauko pasiūlymai (talpykla pagal projektą, versiją ir lauką). */
  function proposals(p, f) {
    const b = f && f.bay;
    if (!b) return [];
    const key = b.li + ':' + b.kind + ':' + Math.round(b.pt[0]) + ',' + Math.round(b.pt[1]);
    let m = pmemo.get(p);
    if (!m || m.rev !== (p._rev || 0)) { m = { rev: p._rev || 0, v: {} }; pmemo.set(p, m); }
    if (m.v[key]) return m.v[key];
    const base = { list: strCheck(light(p)), total: 0 };
    try { base.total = N.estimate(p).total; } catch (e) { base.total = 0; }
    const out = [];
    try { const a = propBear(p, b, base); if (a) out.push(a); } catch (e) { console.warn('T34 a', e); }
    try { const s = propBeam(p, b, base, false); if (s) out.push(s); } catch (e) { console.warn('T34 b', e); }
    try { const c = propBeam(p, b, base, true); if (c) out.push(c); } catch (e) { console.warn('T34 c', e); }
    m.v[key] = out;
    return out;
  }

  /** Pirmas tinkamas pasiūlymas (a → b → c) – generatoriui, be visų trijų bandymų. */
  function firstProposal(p, f) {
    const b = f.bay, base = { list: strCheck(light(p)), total: 0, noCost: true }; // generatoriui kainos pokyčio nereikia
    return propBear(p, b, base) || propBeam(p, b, base, false) || propBeam(p, b, base, true);
  }
  /** Generatoriui: kol yra laukų virš ribos – taikomas pirmas tinkamas pasiūlymas (a → b → c). Grąžina pritaikytų sąrašą. */
  function autoSupport(p, max = 8) {
    const done = [];
    for (let i = 0; i < max; i++) {
      p._rev = (p._rev || 0) + 1;
      const F = findings(p);
      if (!F.length) break;
      let ok = false;
      for (const f of F) {
        const pr = firstProposal(p, f);
        if (!pr) continue;
        applyOps(p, pr.ops);
        done.push(pr.k);
        ok = true;
        break;
      }
      if (!ok) break;
    }
    p._rev = (p._rev || 0) + 1;
    return done;
  }

  /* ---------- Sąmata ---------- */
  /** Sijų ir kolonų eilutės (estimate.js kviečia su savo add ir B). */
  function estLines(p, add, B) {
    allBeams(p).forEach((b, i) => {
      const r = beamRow(b), L = +(G.dist(b.a, b.b) / 100).toFixed(2);
      const mult = r.price === 'SIJ-02' ? (r.m3m || 0.0504) / 0.0504 : (r.kgm || 61.3) / 61.3;
      add('shell', r.price || 'SIJ-01', L, { mult: +mult.toFixed(3), level: b.level, sub: 'shell:' + b.level, name: t('Sija S-{n} {s} – {lv}', { n: i + 1, s: t(r.name).replace(/^(Plieninė|Klijuotos medienos) sija /, ''), lv: N.levelName(b.level) }),
        b: B(t('sijos ilgis tarp laikančių sienų ašių {L} m (laisvas tarpatramis {c} m + atramos sienose); {s}{kg}', { L: f2(L), c: f2((b.clear || 0) / 100), s: t(r.name), kg: r.kgm ? ', ' + f1(r.kgm) + ' kg/m' : '' }), [{ k: 'seg', li: b.level, a: b.a, b: b.b, t: (r.bMm || 200) / 10 }]) });
    });
    const cols = allCols(p);
    if (cols.length) {
      const by = {};
      cols.forEach((c) => { (by[c.level] = by[c.level] || []).push(c); });
      Object.keys(by).forEach((li) => {
        const cs = by[li], r = colRow(cs[0]);
        add('shell', r.price || 'KOL-01', cs.length, { level: +li, sub: 'shell:' + li, name: t('Kolonos – {lv}', { lv: N.levelName(+li) }), b: B(t('{n} kolonos {s} (po sija ar žemesnio aukšto kolona)', { n: cs.length, s: t(r.name) }), cs.map((c) => ({ k: 'pt', li: +li, x: c.x, y: c.y }))) });
      });
    }
  }

  N.Core.Structure = { setBearing, keysOf, slabs, supports, bays, findings, proposals, firstProposal, applyOps, auto: autoSupport, autoSupport, estLines, slabRow, beamRow, colRow, beamsOf, colsOf, allBeams, allCols, ray };
})();
