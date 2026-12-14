/* T34. Perdangos tarpatramis kiekvienam perdangos laukui ir pasiūlymai vienu paspaudimu (agentas S1).
   Tikrinamos visos perdangos, kurias rodo pjūviai: tarpaukštinė (virš aukšto, virš kurio yra kitas aukštas), viršutinio aukšto
   lubų perdanga po šlaitiniu stogu (be pastogės) ir plokščio stogo g/b plokštė. Pastogės lubos (sąvaržos) netikrinamos.
   Atramos: laikančios sienos (N.isBearingWall – išorinės, ≥ 15 cm, pažymėtos laikančiomis) ir sijos (p.struct.beams);
   kolonos (p.struct.cols) remia sijas. Laisvas tarpatramis taške – trumpesnė kryptis tarp atramų paviršių (vienkryptė plokštė
   klojama trumpesne kryptimi); taškai, kur jis viršija ribą, jungiami į laukus (nekertant atramų) – kiekvienam laukui vienas radinys.
   Ribos – data/rules/structure/lt-konstrukcijos.json (slab.rows pagal tipą ir storį; sijos ir kolonos – beam.rows, column.rows).
   Pasiūlymai (kiekvienas – vienas app.commit(), t. y. vienas atšaukimo žingsnis; sąmata atsinaujina):
     a) tinkamą vidinę pertvarą padaryti laikančia (p.struct.bear – keičiasi tik tipas; pamatai po ja atsiranda pagal T26);
     b) sija (-os) per lauką (p.struct.beams: medžiaga, skerspjūvis, ilgis) – plane punktyru, pjūviuose, sąmatoje SIJ-*;
     c) sija su kolona (-omis) (p.struct.cols; virš aukštesnio aukšto – kolonos per visus žemesnius aukštus iki pamato).
   Pasiūlymas rodomas tik jei bandomojoje kopijoje laukas išnyksta ir neatsiranda naujų konstrukcijų radinių.
   API: N.Span.findings(p) · bays(p) · slabs(p) · proposals(p, f) · apply(app, f, k) · autoSupport(p) (generatorius) ·
        planOverlay(p, li, s) · focus(app, f) · showSection(app, f) · estLines(p, add, B) · buttonsHTML(p, f, list, i) · click(app, d). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const f1 = (v) => N.fmtN(v, 1), f2 = (v) => N.fmtN(v, 2);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RU = () => N.STRUCT_RULES || {};
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const money = (v) => (v >= 0 ? '+' : '−') + (N.fmtE ? N.fmtE(Math.abs(v)) : Math.round(Math.abs(v)) + ' €');
  const COL = '#e8590c';

  const SD = (p) => p.struct || {};
  const beamsOf = (p, li) => (SD(p).beams || []).filter((b) => b.level === li);
  const colsOf = (p, li) => (SD(p).cols || []).filter((c) => c.level === li);
  const BEAMS = () => ((RU().beam || {}).rows || []);
  const beamRow = (b) => BEAMS().find((r) => r.id === b.sec) || { id: b.sec, name: b.sec, mat: 'steel', bMm: 200, hMm: 300, kgm: 61.3, maxSpanCm: 0, price: 'SIJ-01' };
  const colRow = (c) => (((RU().column || {}).rows || []).find((r) => r.id === c.sec)) || { id: c.sec, name: c.sec, bMm: 100, price: 'KOL-01' };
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
      const rx = ray(SP, pt, 0), ry = ray(SP, pt, 1), g = rx.span <= ry.span ? Object.assign({ axis: 0 }, rx) : Object.assign({ axis: 1 }, ry);
      if (!isFinite(g.span)) continue;
      const c = { i, j, pt, span: g.span, axis: g.axis, A: g.A, B: g.B };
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
      res.bays.push({ li, kind: sl.kind, type: sl.type, tMm: sl.tMm, row: sl.row, span: w.span, axis: w.axis, A: w.A, B: w.B, pt: [(w.A[0] + w.B[0]) / 2, (w.A[1] + w.B[1]) / 2], at: w.pt, rect, n: cl.length });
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
  const slabName = (b) => (b.kind === 'mid' ? t('Perdanga virš {lv}', { lv: N.levelName(b.li).toLowerCase() }) : b.kind === 'roof' ? t('Plokščio stogo g/b plokštė virš {lv}', { lv: N.levelName(b.li).toLowerCase() }) : t('Lubų perdanga virš {lv} (po stogu)', { lv: N.levelName(b.li).toLowerCase() }));

  /** Radiniai normų formatu (structcheck.js kviečia vietoj senosios vienos perdangos patikros). */
  function findings(p) {
    return bays(p).map((b) => {
      const room = p.rooms.find((r) => r.level === b.li && !N.isOutdoor(r) && G.inPoly(b.at, r.pts));
      const rn = room ? room.name || (N.ROOM_TYPES[room.type] || {}).name : '';
      const nx = ((RU().slab || {}).rows || []).filter((r) => r.type === b.type && r.maxSpanCm >= b.span).sort((x, y) => x.tMm - y.tMm)[0];
      return {
        severity: 'įspėjimas', code: 'str-span', str: true, span: true, level: b.li, roomId: room ? room.id : null,
        title: t('Tarpatramis {s} m > {m} m – reikia laikančios sienos, sijos arba kolonos (patikrinti konstruktoriui)', { s: f1(b.span / 100), m: f1(b.row.maxSpanCm / 100) }),
        text: t('{sl}{room}: laisvas tarpatramis tarp atramų ~{s} m, o {n} ({th} mm) – rekomenduojama iki {m} m ({src}). Atramos – tik laikančios sienos ir sijos; pertvaros (< 15 cm) perdangos nelaiko.', { sl: slabName(b), room: rn ? ' (' + rn + ')' : '', s: f1(b.span / 100), n: t(b.row.name).toLowerCase(), th: Math.round(b.tMm), m: f1(b.row.maxSpanCm / 100), src: vis(b.row.src).split(':')[0] }),
        fix: t('Patikrinti konstruktoriui') + ': ' + (nx ? t('pasirinkite pasiūlymą žemiau (laikanti siena, sija arba sija su kolona) arba storesnę perdangą (pvz., {n} {th} mm – iki {m} m).', { n: t(nx.name).toLowerCase(), th: nx.tMm, m: f1(nx.maxSpanCm / 100) }) : t('pasirinkite pasiūlymą žemiau – laikanti siena, sija arba sija su kolona; tokiam tarpatramiui tipinės perdangos neužtenka.')),
        val: f1(b.span / 100) + ' m', lim: '≤ ' + f1(b.row.maxSpanCm / 100) + ' m', at: b.pt, bay: b,
        els: [{ k: 'pt', li: b.li, x: b.pt[0], y: b.pt[1] }, { k: 'seg', li: b.li, a: b.A, b: b.B, t: 8 }].concat(room ? [{ k: 'room', id: room.id }] : []),
      };
    });
  }

  /* ---------- Pasiūlymai ---------- */
  const unit = (a, b) => { const L = G.dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  /** Ar siena w guli ant linijos q (abu galai ≤ 2 cm nuo tiesės ir sutampa ≥ 50 % sienos ilgio) – N.onBearLine (model.js). */
  const onLine = (q, w) => (N.onBearLine ? N.onBearLine(q, w) : false);
  /** Pakeitimai kopijai ar projektui: {bear: [{level, a, b}], beams: [...], cols: [...]} */
  function applyOps(p, ops) {
    const S = (p.struct = Object.assign({ bear: [], beams: [], cols: [] }, p.struct || {}));
    ['bear', 'beams', 'cols'].forEach((k) => { if (ops[k] && ops[k].length) S[k] = (S[k] || []).concat(JSON.parse(JSON.stringify(ops[k]))); });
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
  const overlaps = (a, b) => a.x0 < b.x1 - 5 && a.x1 > b.x0 + 5 && a.y0 < b.y1 - 5 && a.y1 > b.y0 + 5;
  /** Bandymas kopijoje: ar laukas išnyko ir neatsirado naujų konstrukcijų radinių; kainos pokytis. */
  function trial(p, b, ops, base) {
    const c = N.clone(p);
    c._rev = (p._rev || 0) + 1;
    applyOps(c, ops);
    const after = N.Struct ? N.Struct.check(c) : findings(c);
    const left = after.filter((f) => f.code === 'str-span' && f.level === b.li && f.bay && f.bay.kind === b.kind && overlaps(f.bay.rect, b.rect));
    const s0 = strCount(base.list), s1 = strCount(after);
    const worse = Object.keys(s1).filter((k) => s1[k] > (s0[k] || 0));
    let cost = 0;
    try { cost = N.estimate(c).total - base.total; } catch (e) { cost = 0; }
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
      if (Math.abs(u[0] * e[0] + u[1] * e[1]) > 0.3) return false; // turi kirsti tarpatramį (statmena jo krypčiai)
      const c = (w.a[0] + w.b[0]) / 2 * e[0] + (w.a[1] + w.b[1]) / 2 * e[1];
      const a0 = b.A[0] * e[0] + b.A[1] * e[1], b0 = b.B[0] * e[0] + b.B[1] * e[1];
      if (c < Math.min(a0, b0) + 60 || c > Math.max(a0, b0) - 60) return false;
      const bbw = G.bbox([w.a, w.b]);
      return bbw.x1 >= r.x0 - 1 && bbw.x0 <= r.x1 + 1 && bbw.y1 >= r.y0 - 1 && bbw.y0 <= r.y1 + 1;
    });
    if (!cand.length) return null;
    // laikančios sienos tąsa žemesniuose aukštuose (apkrovos kelias iki pamato): ta pačia linija einančios vidinės sienos
    const opsFor = (ws) => {
      const bear = [];
      ws.forEach((w) => {
        bear.push({ level: b.li, a: w.a.slice(), b: w.b.slice() });
        lv.filter((l) => l < b.li).forEach((l) => N.levelGeom(p, l).walls.forEach((v) => { if (!v.ext && v.kind !== 'fence' && !N.isBearingWall(v) && onLine({ a: w.a, b: w.b }, v)) bear.push({ level: l, a: v.a.slice(), b: v.b.slice() }); }));
      });
      return { bear };
    };
    let pick = [];
    for (let round = 0; round < 3; round++) {
      let best = null;
      cand.filter((w) => !pick.includes(w)).forEach((w) => {
        const c = N.clone(p); c._rev = (p._rev || 0) + 1;
        applyOps(c, opsFor(pick.concat([w])));
        const rem = remain(c, b), m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
        const dc = Math.abs((m[0] - mid[0]) * e[0] + (m[1] - mid[1]) * e[1]);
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
    return { a: r.A, b: r.B, clear: r.span };
  }
  const pickSec = (mat, span) => BEAMS().filter((x) => x.mat === mat).sort((x, y) => x.maxSpanCm - y.maxSpanCm).find((x) => x.maxSpanCm >= span);
  /** Kiek sijų reikia, kad laukas būtų ≤ ribos, ir jų padėtys tarpatramio atkarpoje. */
  function beamPositions(b, bw) {
    const lim = b.row.maxSpanCm - 10;
    let n = 1;
    while (n < 4 && (b.span - n * bw) / (n + 1) > lim) n++;
    const out = [];
    for (let k = 1; k <= n; k++) { const u = k / (n + 1); out.push([b.A[0] + (b.B[0] - b.A[0]) * u, b.A[1] + (b.B[1] - b.A[1]) * u]); }
    return out;
  }
  let seq = 0;
  const nid = (pfx) => pfx + Date.now().toString(36).slice(-4) + (++seq).toString(36) + Math.random().toString(36).slice(2, 5);
  /** b) tik sijos (plieninės HEB) per visą lauką; c) sija su kolonomis (mažesnis profilis). */
  function propBeam(p, b, base, withCols) {
    const lv = lvls(p), beams = [], cols = [];
    const pos = beamPositions(b, 20);
    for (const q of pos) {
      const ln = beamLine(p, b.li, q, b.axis);
      if (!ln || ln.clear < 50) return null;
      if (!withCols) {
        const sec = pickSec('steel', ln.clear);
        if (!sec) return null;
        beams.push({ id: nid('s'), level: b.li, a: ln.a, b: ln.b, mat: sec.mat, sec: sec.id, clear: Math.round(ln.clear) });
      } else {
        const ref = pickSec('steel', 450) || BEAMS()[0];
        const n = Math.max(1, Math.ceil(ln.clear / ref.maxSpanCm) - 1);
        const cw = (colRow({ sec: 'SHS100' }).bMm || 100) / 10;
        const sub = (ln.clear - n * cw) / (n + 1);
        const sec = pickSec('steel', sub);
        if (!sec) return null;
        const id = nid('s');
        beams.push({ id, level: b.li, a: ln.a, b: ln.b, mat: sec.mat, sec: sec.id, clear: Math.round(ln.clear), cols: n });
        const u = unit(ln.a, ln.b), L = G.dist(ln.a, ln.b), off = (L - ln.clear) / 2;
        for (let k = 1; k <= n; k++) {
          const s = off + (ln.clear * k) / (n + 1), xy = [Math.round(ln.a[0] + u[0] * s), Math.round(ln.a[1] + u[1] * s)];
          cols.push({ id: nid('k'), level: b.li, x: xy[0], y: xy[1], sec: 'SHS100', beam: id });
          // virš aukštesnio aukšto – kolona per visus žemesnius aukštus iki pamato (jei ten nėra laikančios sienos)
          lv.filter((l) => l < b.li).forEach((l) => {
            if (!N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp))) return;
            if (N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5)) return;
            cols.push({ id: nid('k'), level: l, x: xy[0], y: xy[1], sec: 'SHS100', under: id });
          });
        }
      }
    }
    const ops = { beams, cols }, T = trial(p, b, ops, base);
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
    const base = { list: N.Struct ? N.Struct.check(p) : findings(p), total: 0 };
    try { base.total = N.estimate(p).total; } catch (e) { base.total = 0; }
    const out = [];
    try { const a = propBear(p, b, base); if (a) out.push(a); } catch (e) { console.warn('T34 a', e); }
    try { const s = propBeam(p, b, base, false); if (s) out.push(s); } catch (e) { console.warn('T34 b', e); }
    try { const c = propBeam(p, b, base, true); if (c) out.push(c); } catch (e) { console.warn('T34 c', e); }
    m.v[key] = out;
    return out;
  }

  /** Pritaiko pasiūlymą: vienas app.commit() – vienas atšaukimo žingsnis. */
  function apply(app, f, k) {
    if (!app || app.locked || !f || !f.bay) return false;
    const pr = proposals(app.p, f).find((x) => x.k === k);
    if (!pr) return false;
    const S = (app.p.struct = Object.assign({ bear: [], beams: [], cols: [] }, app.p.struct || {}));
    ['bear', 'beams', 'cols'].forEach((q) => { if (pr.ops[q] && pr.ops[q].length) S[q] = (S[q] || []).concat(JSON.parse(JSON.stringify(pr.ops[q]))); });
    N.Span.hi = null;
    app.commit();
    if (app.toast) app.toast(t('Pritaikyta: {l}. Atšaukti – Ctrl+Z.', { l: pr.label }));
    return true;
  }

  /** Generatoriui: kol yra laukų virš ribos – taikomas pirmas tinkamas pasiūlymas (a → b → c). Grąžina pritaikytų sąrašą. */
  function autoSupport(p, max = 8) {
    const done = [];
    for (let i = 0; i < max; i++) {
      p._rev = (p._rev || 0) + 1;
      const F = (N.Struct ? N.Struct.check(p) : findings(p)).filter((f) => f.code === 'str-span' && f.bay);
      if (!F.length) break;
      let ok = false;
      for (const f of F) {
        const pr = proposals(p, f)[0];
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
    const S = SD(p);
    (S.beams || []).forEach((b, i) => {
      const r = beamRow(b), L = +(G.dist(b.a, b.b) / 100).toFixed(2);
      const mult = r.price === 'SIJ-02' ? (r.m3m || 0.0504) / 0.0504 : (r.kgm || 61.3) / 61.3;
      add('shell', r.price || 'SIJ-01', L, { mult: +mult.toFixed(3), level: b.level, sub: 'shell:' + b.level, name: t('Sija S-{n} {s} – {lv}', { n: i + 1, s: t(r.name).replace(/^(Plieninė|Klijuotos medienos) sija /, ''), lv: N.levelName(b.level) }),
        b: B(t('sijos ilgis tarp laikančių sienų ašių {L} m (laisvas tarpatramis {c} m + atramos sienose); {s}{kg}', { L: f2(L), c: f2((b.clear || 0) / 100), s: t(r.name), kg: r.kgm ? ', ' + f1(r.kgm) + ' kg/m' : '' }), [{ k: 'seg', li: b.level, a: b.a, b: b.b, t: (r.bMm || 200) / 10 }]) });
    });
    const cols = S.cols || [];
    if (cols.length) {
      const by = {};
      cols.forEach((c) => { (by[c.level] = by[c.level] || []).push(c); });
      Object.keys(by).forEach((li) => {
        const cs = by[li], r = colRow(cs[0]);
        add('shell', r.price || 'KOL-01', cs.length, { level: +li, sub: 'shell:' + li, name: t('Kolonos – {lv}', { lv: N.levelName(+li) }), b: B(t('{n} kolonos {s} (po sija ar žemesnio aukšto kolona)', { n: cs.length, s: t(r.name) }), cs.map((c) => ({ k: 'pt', li: +li, x: c.x, y: c.y }))) });
      });
    }
  }

  /* ---------- Planas (programoje) ---------- */
  /** Sijos – punktyras, kolonos – juodi kvadratai, laikančios vidinės sienos – štrichuotė; paryškintas laukas. */
  function planOverlay(p, li, s) {
    const px = (v) => (v / s).toFixed(2);
    let h = '<g class="t34" pointer-events="none">';
    N.levelGeom(p, li).walls.forEach((w) => {
      if (w.ext || w.kind === 'fence' || !N.isBearingWall(w)) return;
      h += `<line x1="${w.a[0]}" y1="${w.a[1]}" x2="${w.b[0]}" y2="${w.b[1]}" stroke="#111317" stroke-width="${((w.t || 12) * 0.55).toFixed(1)}" stroke-dasharray="${px(3)} ${px(3)}" stroke-opacity="0.85"/>`;
    });
    beamsOf(p, li).forEach((b, i) => {
      const r = beamRow(b), hw = (r.bMm || 200) / 20, u = unit(b.a, b.b), n = [-u[1] * hw, u[0] * hw];
      [1, -1].forEach((sg) => { h += `<line x1="${(b.a[0] + n[0] * sg).toFixed(1)}" y1="${(b.a[1] + n[1] * sg).toFixed(1)}" x2="${(b.b[0] + n[0] * sg).toFixed(1)}" y2="${(b.b[1] + n[1] * sg).toFixed(1)}" stroke="#7a2e8e" stroke-width="${px(1.6)}" stroke-dasharray="${px(7)} ${px(4)}"/>`; });
      const m = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI, a2 = ang > 90 || ang < -90 ? ang + 180 : ang;
      h += `<text x="${m[0].toFixed(1)}" y="${(m[1] - hw - 4).toFixed(1)}" font-size="${px(11)}" fill="#7a2e8e" text-anchor="middle" transform="rotate(${a2.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})">S-${(SD(p).beams || []).indexOf(b) + 1} ${esc(r.id)}</text>`;
    });
    colsOf(p, li).forEach((c) => { const hw = (colRow(c).bMm || 100) / 20 + 2; h += `<rect x="${c.x - hw}" y="${c.y - hw}" width="${2 * hw}" height="${2 * hw}" fill="#111317"/>`; });
    const H = N.Span.hi;
    if (H && H.p === p && H.li === li) h += `<polygon points="${rectPts(H.rect).map((v) => v.join(',')).join(' ')}" fill="${COL}" fill-opacity="0.14" stroke="${COL}" stroke-width="${px(2.5)}" stroke-dasharray="${px(9)} ${px(5)}"/><line x1="${H.A[0]}" y1="${H.A[1]}" x2="${H.B[0]}" y2="${H.B[1]}" stroke="${COL}" stroke-width="${px(2.5)}"/>`;
    return h + '</g>';
  }

  /* ---------- Brėžiniai: plano lapas ir pjūviai ---------- */
  const Yf = (q) => [q[0], -q[1]];
  function planHook(r, p, li, S) {
    const out = r.out, bm = beamsOf(p, li), cs = colsOf(p, li);
    if (!bm.length && !cs.length) return;
    const u = (mm) => (mm * S) / 10;
    bm.forEach((b) => {
      const R = beamRow(b), hw = (R.bMm || 200) / 20, e = unit(b.a, b.b), n = [-e[1] * hw, e[0] * hw];
      const q = [[b.a[0] + n[0], b.a[1] + n[1]], [b.b[0] + n[0], b.b[1] + n[1]], [b.b[0] - n[0], b.b[1] - n[1]], [b.a[0] - n[0], b.a[1] - n[1]]].map(Yf);
      out.ln(q[0], q[1], 'hid', { L: 'KONSTRUKCIJOS', dash: true, col: '#111317' });
      out.ln(q[3], q[2], 'hid', { L: 'KONSTRUKCIJOS', dash: true, col: '#111317' });
      const m = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], ang = (Math.atan2(-e[1], e[0]) * 180) / Math.PI, a2 = ang > 90 || ang < -90 ? ang + 180 : ang;
      out.tx(m[0] - n[0] * 1.6, -(m[1] - n[1] * 1.6) + u(0.8), 'S-' + ((SD(p).beams || []).indexOf(b) + 1) + ' ' + R.id + ', L = ' + Math.round(G.dist(b.a, b.b) * 10) + ' mm', { h: 1.9, rot: a2, L: 'KONSTRUKCIJOS', halo: true });
    });
    cs.forEach((c) => { const hw = (colRow(c).bMm || 100) / 20; out.rect(c.x - hw, -(c.y - hw), c.x + hw, -(c.y + hw), 'cut', { f: '#111317', L: 'KONSTRUKCIJOS' }); out.tx(c.x + hw + u(1), -c.y - u(2.6), 'K-' + ((SD(p).cols || []).indexOf(c) + 1), { h: 1.8, a: 'start', L: 'KONSTRUKCIJOS', halo: true }); });
  }
  /** Pjūvis: perkirstos sijos – užpildyti stačiakampiai po perdanga, matomos – kontūras; kolonos; paryškintas laukas (tik programoje). */
  function sectHook(r, p, sec, S, o) {
    const out = r.out, D = N.Drawings, fr = D.secFrame(sec);
    const lv = lvls(p);
    const u = (mm) => (mm * S) / 10;
    const zTop = (li) => { const L = N.getLevel(p, li) || { height: 280, slab: 30 }; return N.levelZ(p, li) + L.height; };
    (SD(p).beams || []).forEach((b, i) => {
      if (!lv.includes(b.level)) return;
      const R = beamRow(b), z1 = zTop(b.level), z0 = z1 - (R.hMm || 200) / 10, hw = (R.bMm || 200) / 20;
      const da = fr.d(b.a[0], b.a[1]) - fr.d0, db = fr.d(b.b[0], b.b[1]) - fr.d0;
      const fill = R.mat === 'glulam' ? { f: '#e9d6a8', pat: 'wood' } : { f: '#4b505a' };
      if (da * db < 0) { // perkirsta
        const tt = da / (da - db), q = [b.a[0] + (b.b[0] - b.a[0]) * tt, b.a[1] + (b.b[1] - b.a[1]) * tt], h = fr.h(q[0], q[1]);
        const e = unit(b.a, b.b), k = Math.abs(e[0] * fr.hx[0] + e[1] * fr.hx[1]), w = k > 0.9 ? G.dist(b.a, b.b) / 2 : hw / Math.max(0.2, Math.sqrt(1 - k * k));
        out.rect(h - w, z0, h + w, z1, 'cut', Object.assign({ L: 'PJUVIAI' }, fill));
        out.tx(h, z0 - u(3), 'S-' + (i + 1) + ' ' + R.id, { h: 1.8, L: 'MATMENYS', halo: true });
      } else if (Math.max(da, db) < 0) { // už pjūvio plokštumos – matoma
        const ha = fr.h(b.a[0], b.a[1]), hb = fr.h(b.b[0], b.b[1]);
        if (Math.abs(ha - hb) < 1) out.rect(ha - hw, z0, ha + hw, z1, 'thin', { L: 'PJUVIAI', dash: true });
        else out.rect(Math.min(ha, hb), z0, Math.max(ha, hb), z1, 'hid', { L: 'PJUVIAI' });
      }
    });
    (SD(p).cols || []).forEach((c, i) => {
      if (!lv.includes(c.level)) return;
      const R = colRow(c), hw = (R.bMm || 100) / 20, d = fr.d(c.x, c.y) - fr.d0, h = fr.h(c.x, c.y), z0 = N.levelZ(p, c.level);
      const bm = (SD(p).beams || []).find((b) => b.id === c.beam || b.id === c.under), zt = c.beam && bm ? zTop(c.level) - (beamRow(bm).hMm || 200) / 10 : zTop(c.level);
      if (Math.abs(d) <= hw) out.rect(h - hw, z0, h + hw, zt, 'cut', { f: '#4b505a', L: 'PJUVIAI' });
      else if (d < 0) out.rect(h - hw, z0, h + hw, zt, 'thin', { L: 'PJUVIAI' });
      else return;
      out.tx(h, z0 + u(2), 'K-' + (i + 1), { h: 1.7, L: 'MATMENYS', halo: true });
    });
    const H = N.Span.hi;
    if (o && o.hi && H && H.p === p) {
      const iv = D._internal.cutInterval(rectPts(H.rect), sec);
      const L = N.getLevel(p, H.li) || { height: 280, slab: 30 }, z0 = N.levelZ(p, H.li) + L.height;
      iv.forEach(([h0, h1]) => {
        out.rect(h0, z0 - 12, h1, z0 + L.slab + 12, 'thin', { f: COL, op: 0.28, col: COL, L: 'MATMENYS' });
        out.tx((h0 + h1) / 2, z0 + L.slab + u(5), t('Tarpatramis {s} m > {m} m', { s: f1(H.span / 100), m: f1(H.lim / 100) }), { h: 2.4, b: true, col: COL, L: 'MATMENYS', halo: true });
      });
    }
  }
  if (N.Drawings) {
    N.Drawings.planHooks = N.Drawings.planHooks || [];
    N.Drawings.planHooks.push(planHook);
    N.Drawings.sectHooks = N.Drawings.sectHooks || [];
    N.Drawings.sectHooks.push(sectHook);
  }

  /* ---------- Normų sąrašas: vieta, pjūvis, pasiūlymų mygtukai ---------- */
  function setHi(app, f) {
    const b = f.bay;
    N.Span.hi = { p: app.p, li: b.li, rect: b.rect, A: b.A, B: b.B, span: b.span, lim: b.row.maxSpanCm, axis: b.axis };
  }
  function focus(app, f) {
    setHi(app, f);
    if (N.Struct && N.Struct.focus) N.Struct.focus(app, Object.assign({}, f, { span: false }));
    else if (app.plan) app.plan.render();
  }
  /** Pjūvis per lauką tarpatramio kryptimi (A–A, jei naudotojas nenubrėžė savų pjūvio linijų) ir brėžinių langas. */
  function showSection(app, f) {
    setHi(app, f);
    const b = f.bay, D = N.Drawings, UI = N.DrawingsUI;
    if (!D || !UI) return false;
    const st = UI.state(app.p);
    const axis = b.axis ? 'y' : 'x'; // tarpatramis išilgai x → horizontali pjūvio linija (y = const)
    st.A = { axis, pos: Math.round(axis === 'x' ? b.at[1] : b.at[0]) };
    UI.sec = 'A';
    UI.open(app, 'sect');
    return true;
  }
  const LISTS = { nf: '_nf', nfr: '_nfr' };
  /** Pasiūlymų mygtukai po radiniu (norms.js findingExtra). list – 'nf' | 'nfr', i – radinio indeksas. */
  function buttonsHTML(p, f, list, i) {
    if (!f || !f.bay) return '';
    const P = proposals(p, f);
    let h = `<div class="nspan"><small>${esc(t('Pasiūlymai (vienas atšaukimo žingsnis, sąmata atsinaujina):'))}</small>`;
    P.forEach((x) => { h += `<button class="btn sm nfix" data-nspan="${list}:${i}:${x.k}" title="${esc(t('Vienas atšaukimo žingsnis (Ctrl+Z)'))}">${esc(x.label)}</button>`; });
    if (!P.length) h += `<small>${esc(t('Tinkamo automatinio pasiūlymo nėra – sprendimą parinks konstruktorius.'))}</small>`;
    h += `<button class="btn sm" data-nspansec="${list}:${i}">${esc(t('Rodyti pjūvyje'))}</button></div>`;
    return h;
  }
  function click(app, d) {
    const raw = d.nspan != null ? d.nspan : d.nspansec;
    if (raw == null) return false;
    const [list, i, k] = String(raw).split(':');
    const f = (app[LISTS[list] || '_nf'] || [])[+i];
    if (!f || !f.bay) return true;
    if (d.nspansec != null) { showSection(app, f); return true; }
    apply(app, f, k);
    return true;
  }

  /* ---------- Sienos skydelis: laikanti siena / pertvara ranka ---------- */
  function wallPanelHTML(app, w) {
    if (!w || w.ext || w.kind === 'fence') return '';
    const li = app.level, cur = N.levelGeom(app.p, li).walls.find((v) => G.dist(v.a, w.a) < 1 && G.dist(v.b, w.b) < 1) || w;
    const ov = (SD(app.p).bear || []).some((q) => q.level === li && onLine(q, cur));
    const bear = N.isBearingWall(cur);
    if (bear && !ov) return `<p class="mu">${esc(t('Laikanti siena (storis ≥ 15 cm) – po ja juostinis pamatas.'))}</p>`;
    return `<p class="mu">${esc(bear ? t('Laikanti siena (mūrinė) – po ja juostinis pamatas; remia perdangą.') : t('Pertvara – perdangos nelaiko, stovi ant grindų plokštės.'))}</p><div class="row"><button class="btn sm" data-spanbear="1">${esc(bear ? t('Padaryti pertvara (nelaikanti)') : t('Padaryti laikančia siena'))}</button></div>`;
  }
  function toggleBear(app, w) {
    if (!w || app.locked) return true;
    const p = app.p, li = app.level, cur = N.levelGeom(p, li).walls.find((v) => G.dist(v.a, w.a) < 1 && G.dist(v.b, w.b) < 1) || w;
    const S = (p.struct = Object.assign({ bear: [], beams: [], cols: [] }, p.struct || {}));
    const has = (S.bear || []).filter((q) => q.level === li && onLine(q, cur));
    if (has.length) S.bear = S.bear.filter((q) => !has.includes(q));
    else S.bear = (S.bear || []).concat([{ level: li, a: cur.a.slice(), b: cur.b.slice() }]);
    app.commit();
    if (app.toast) app.toast(has.length ? t('Siena – pertvara (nelaikanti). Atšaukti – Ctrl+Z.') : t('Siena – laikanti (mūrinė, su pamatu). Atšaukti – Ctrl+Z.'));
    return true;
  }

  N.Span = { wallPanelHTML, toggleBear, slabs, supports, bays, findings, proposals, apply, applyOps, autoSupport, estLines, planOverlay, planHook, sectHook, focus, showSection, buttonsHTML, click, slabRow, hi: null };
})();
