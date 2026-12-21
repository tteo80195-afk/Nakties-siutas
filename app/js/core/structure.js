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
  /** Kolonos lentelės eilutė; su projektu p – TK-603 parinkta pagal apkrovą (ne mažesnė už nurodytą c.product). */
  const colRow = (c, p) => (p && c.id && colLoads(p).get(c.id) ? colLoads(p).get(c.id).row : null) || (((RU().column || {}).rows || []).find((r) => r.id === c.product)) || { id: c.product, name: c.product, bMm: 100, kgm: 14.7, price: 'KOL-01' };
  const lvls = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);

  /** Perdangos lentelės eilutė pagal tipą ir konstrukcinį storį (mm): didžiausia, kurios storis ≤ turimo.
   *  T44: plonesnei už lentelės minimumą – null (tarpatramio riba nežinoma; radinys „Netinkamas konstrukcinis storis“, ne mažiausia eilutė). */
  function slabRow(type, tMm) {
    const rows = ((RU().slab || {}).rows || []).filter((r) => r.type === type).sort((a, b) => a.tMm - b.tMm);
    if (!rows.length) return null;
    return rows.filter((r) => r.tMm <= tMm + 0.5).pop() || null;
  }
  /** T44: mažiausia lentelės eilutė tipui (null – tipui lentelės nėra). */
  const slabMinRow = (type) => ((RU().slab || {}).rows || []).filter((r) => r.type === type).sort((a, b) => a.tMm - b.tMm)[0] || null;

  /** Tikrinamos perdangos: [{li, kind: 'mid'|'top'|'roof', type, tMm, row}] – li: aukštas, virš kurio perdanga. */
  const slabs = (p) => slabList(p).filter((s) => s.row);
  /** T77 (savininko sprendimas): viršutinio aukšto lubų perdanga po šlaitiniu stogu – numatyta g/b plokštė; pasirinktinai – medinės sijos
   *  su šiltinimu (aukšto laukas ceil: 'timber'; kaina PER-03, mediena – slab.qty['PER-03']). */
  const ceilTimber = (p, li) => ((N.getLevel(p, li) || {}).ceil === 'timber');
  /** T44: perdangos, kurių konstrukcinis storis mažesnis už lentelės minimumą: [{li, kind, type, tMm, row: null, min}]. */
  const thinSlabs = (p) => slabList(p).filter((s) => !s.row && s.min);
  function slabList(p) {
    const lv = lvls(p), att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    const rt = (N.ROOF_TYPES || {})[(p.roof || {}).type] || {};
    const fin = (RU().slab || {}).finishMm || 80;
    const out = [];
    lv.forEach((li) => {
      if (att && att.li === li) return; // pastogė: lubos – sąvaržos, stogas remiasi į išorines sienas
      const kind = lv.includes(li + 1) ? 'mid' : rt.flat ? 'roof' : 'top';
      // T77: viršutinio aukšto lubos – g/b plokštė (numatyta) arba medinės sijos su šiltinimu (L.ceil === 'timber' – tarpatramis pagal PER-02 lentelę)
      const type = kind === 'roof' ? 'PER-01' : kind === 'top' && ceilTimber(p, li) ? 'PER-02' : (p.exterior && p.exterior.slabType) || 'PER-01';
      const L = N.getLevel(p, li) || { slab: 30 };
      const tMm = (L.slab || 30) * 10 - fin;
      const row = slabRow(type, tMm), min = row ? null : slabMinRow(type);
      if (row || min) out.push({ li, kind, type, tMm, row, min, terr: !!rt.terrace });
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
  const stairHoles = (p, li) => p.items.filter((it) => it.level === li && (N.ITEMS[it.cat] || {}).stairs).flatMap((it) => (N.stairHoleParts ? N.stairHoleParts(it, 20) : ((d) => [G.itemPts(it, d.w + 20, d.d + 20)])(N.itemDims(it)))).concat(N.Nuovaza && N.Nuovaza.holes ? N.Nuovaza.holes(p, li) : []);

  /** V2-E5: plokščių (perdangos) kryptis patalpoje – r.slabDir: 'x' | 'y' (tarpatramis matuojamas ta kryptimi); be jo – trumpesnė kryptis. */
  const dirRooms = (p, li) => p.rooms.filter((r) => r.level === li && (r.slabDir === 'x' || r.slabDir === 'y') && r.pts && r.pts.length >= 3);
  function spanPick(SP, pt, DR) {
    const rx = ray(SP, pt, 0), ry = ray(SP, pt, 1), r = (DR || []).find((q) => G.inPoly(pt, q.pts));
    if (r) { const ax = r.slabDir === 'x' ? 0 : 1, g = ax ? ry : rx; return Object.assign({ axis: ax, other: ax ? rx.span : ry.span, forced: true }, g); }
    return rx.span <= ry.span ? Object.assign({ axis: 0, other: ry.span }, rx) : Object.assign({ axis: 1, other: rx.span }, ry);
  }
  /** Tarpatramis taške (perdanga virš aukšto li): {span, axis, A, B, other, forced}. */
  const spanAt = (p, li, pt) => spanPick(supports(p, li), pt, dirRooms(p, li));
  /** Vienos perdangos tinklelis ir laukai, kuriuose tarpatramis viršija ribą. */
  function slabBays(p, sl) {
    const li = sl.li, SP = supports(p, li), polys = N.levelPolys(p, li);
    const res = { sl, bays: [], max: 0, cells: [], free: [] };
    if (!polys.length) return res;
    const holes = sl.kind === 'mid' || (sl.kind === 'roof' && sl.terr) ? stairHoles(p, li) : [];
    const step = (RU().span || {}).gridCm || 40;
    const bb = G.bbox(polys.flat());
    const nx = Math.max(1, Math.round(bb.w / step)), ny = Math.max(1, Math.round(bb.h / step)), sx = bb.w / nx, sy = bb.h / ny;
    const grid = new Map(), DR = dirRooms(p, li);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const pt = [bb.x0 + (i + 0.5) * sx, bb.y0 + (j + 0.5) * sy];
      if (!polys.some((q) => G.inPoly(pt, q)) || holes.some((q) => G.inPoly(pt, q))) continue;
      if (SP.some((s) => G.proj(s.a, s.b, pt).d <= s.half + 0.5)) continue; // taškas ant atramos (sienos ar sijos)
      const g = spanPick(SP, pt, DR);
      if (!isFinite(g.span)) { res.free.push(pt); continue; } // T75: nė viena kryptimi nėra atramų abiejose pusėse
      const c = { i, j, pt, span: g.span, axis: g.axis, A: g.A, B: g.B, other: g.other, forced: g.forced };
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
  /** Visų perdangų laukai, kuriuose tarpatramis viršija ribą (ir T75 – perdangos ar jų dalys be atramų: ns). */
  function scan(p) {
    const m = memo.get(p);
    if (m && m.rev === (p._rev || 0)) return m;
    const v = [], ns = [], dir = [];
    slabs(p).forEach((sl) => {
      const R = slabBays(p, sl);
      R.bays.forEach((b) => v.push(b));
      if (R.free.length) ns.push({ li: sl.li, kind: sl.kind, type: sl.type, none: !supports(p, sl.li).length, pts: R.free, n: R.free.length, all: R.free.length + R.cells.length });
      // T67: klojimo kryptis modelyje nenurodoma – priimama trumpesnė; kur ilgesnė kryptis viršija ribą, o trumpesnė – ne, tai prielaida
      const lim = sl.row.maxSpanCm + 0.5, as = R.cells.filter((c) => c.span <= lim && c.other > lim);
      if (as.length) {
        const w = as.reduce((a, c) => (c.span > a.span + 1 || (Math.abs(c.span - a.span) <= 1 && c.other > a.other) ? c : a));
        dir.push({ li: sl.li, kind: sl.kind, type: sl.type, row: sl.row, span: w.span, other: w.other, at: w.pt, A: w.A, B: w.B, n: as.length });
      }
    });
    const o = { rev: p._rev || 0, v, ns, dir };
    memo.set(p, o);
    return o;
  }
  const bays = (p) => scan(p).v;
  /** T67: informacinis radinys (unverified: true) – perdangos klojimo kryptis nenurodyta, priimta trumpesnė, o ilgesnė viršija ribą.
   *  Normų būsena „Nepatikrinta“ – pagal lauką unverified (norms.js). */
  function dirFindings(p, skip) {
    return scan(p).dir.filter((d) => !(skip && skip.has(d.li + '|' + d.kind))).map((d) => ({
      severity: 'patarimas', code: 'str-dir', str: true, unverified: true, level: d.li, roomId: null,
      title: t('Nepatikrinta: perdangos klojimo kryptis nenurodyta – priimta trumpesnė ({s} m)', { s: f1(d.span / 100) }),
      text: t('Nepatikrinta: {sl} – klojimo kryptis modelyje nenurodyta, todėl tarpatramis tikrintas trumpesne kryptimi (~{s} m ≤ {m} m). Kita kryptimi tarpatramis ~{o} m viršija ribą {m} m ({n}, {th} mm): jei plokštės ar sijos klojamos ilgesne kryptimi, reikia papildomų atramų.', { sl: slabName(d).toLowerCase(), s: f1(d.span / 100), o: isFinite(d.other) ? f1(d.other / 100) : '–', m: f1(d.row.maxSpanCm / 100), n: t(d.row.name).toLowerCase(), th: Math.round(d.row.tMm) }),
      fix: t('Patikrinti konstruktoriui') + ': ' + t('nurodykite perdangos klojimo kryptį (plokštės ar sijos – trumpesne kryptimi) perdangos plane.'),
      val: t('priimta {s} m', { s: f1(d.span / 100) }), lim: '≤ ' + f1(d.row.maxSpanCm / 100) + ' m', at: d.at,
      els: [{ k: 'pt', li: d.li, x: d.at[0], y: d.at[1] }, { k: 'seg', li: d.li, a: d.A, b: d.B, t: 8 }],
    }));
  }
  /** T75: perdangos (ar jų dalys), kurių taškams nėra atramų nė viena kryptimi – radinys „Perdanga neturi atramų“, ne tylus praleidimas. */
  function noSupportFindings(p) {
    return scan(p).ns.map((s) => {
      const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
      const share = Math.round((s.n / Math.max(1, s.all)) * 100);
      return {
        severity: 'klaida', code: 'str-nosupport', str: true, level: s.li, roomId: null,
        title: t('Perdanga neturi atramų: {sl} (patikrinti konstruktoriui)', { sl: slabName(s).toLowerCase() }),
        text: s.none ? t('{sl}: aukšte nėra nė vienos laikančios sienos ar sijos, į kurią remtųsi perdanga – tarpatramio patikrinti negalima.', { sl: slabName(s) })
          : t('{sl}: ~{k} % perdangos ploto nė viena kryptimi neturi atramų abiejose pusėse – tarpatramio patikrinti negalima.', { sl: slabName(s), k: share }),
        fix: t('Patikrinti konstruktoriui') + ': ' + t('numatykite laikančias sienas (išorinės sienos, vidinės ≥ 15 cm) arba sijas, į kurias remiasi perdanga.'),
        val: s.none ? t('0 atramų') : share + ' %', lim: t('atramos abiejose pusėse'), at: c, els: [{ k: 'pt', li: s.li, x: c[0], y: c[1] }],
      };
    });
  }
  const rectPts = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  const lvGen = (i) => (i < 0 ? t('rūsio') : t('{n} aukšto', { n: i + 1 }));
  const slabName = (b) => (b.kind === 'mid' ? t('Perdanga virš {lv}', { lv: lvGen(b.li) }) : b.kind === 'roof' ? t('Plokščio stogo g/b plokštė virš {lv}', { lv: lvGen(b.li) }) : t('Lubų perdanga virš {lv} (po stogu)', { lv: lvGen(b.li) }));

  /** T44: konstrukcinis storis mažesnis už lentelės minimumą – klaida (tarpatramio patikra tai perdangai negalima). */
  function thinFindings(p) {
    const fin = (RU().slab || {}).finishMm || 80;
    return thinSlabs(p).map((s) => ({
      severity: 'klaida', code: 'str-thick', str: true, level: s.li, roomId: null,
      title: t('Netinkamas konstrukcinis storis: {sl} {th} mm < {m} mm (patikrinti konstruktoriui)', { sl: slabName(s).toLowerCase(), th: Math.round(s.tMm), m: s.min.tMm }),
      text: t('{sl}: konstrukcinis storis {th} mm (perdangos storis {d} cm − {f} mm grindų sluoksniai) mažesnis už mažiausią lentelės storį ({n} – {m} mm, iki {s} m; {src}). Tarpatramio patikrinti negalima.', { sl: slabName(s), th: Math.round(s.tMm), d: f1((s.tMm + fin) / 10), f: fin, n: t(s.min.name).toLowerCase(), m: s.min.tMm, s: f1(s.min.maxSpanCm / 100), src: vis(s.min.src).split(':')[0] }),
      fix: t('Patikrinti konstruktoriui') + ': ' + t('padidinkite perdangos storį aukšto nustatymuose iki ne mažiau kaip {c} cm (konstrukcija {m} mm + {f} mm grindų sluoksniai) arba pasirinkite kitą perdangos tipą.', { c: Math.ceil((s.min.tMm + fin) / 10), m: s.min.tMm, f: fin }),
      val: Math.round(s.tMm) + ' mm', lim: '≥ ' + s.min.tMm + ' mm', els: [],
    }));
  }

  /** Radiniai normų formatu (structcheck.js kviečia vietoj senosios vienos perdangos patikros). */
  /* S5 (kritika, 2026-12-21): vienai perdangai – vienas tarpatramio pranešimas su viena klojimo krypties prielaida: kelių laukų ir „kryptis nenurodyta“
     radiniai sujungiami (rodomas didžiausias laukas; po jo sutvarkymo parodomas kitas – pasiūlymai tie patys). */
  function findings(p) {
    const grp = new Map();
    bays(p).forEach((b) => { const k = b.li + '|' + b.kind, g = grp.get(k); if (!g) grp.set(k, { b, n: 1, k }); else { g.n++; if (b.span > g.b.span) g.b = b; } });
    const dirOf = new Map(scan(p).dir.map((d) => [d.li + '|' + d.kind, d]));
    const skip = new Set(grp.keys());
    return thinFindings(p).concat(noSupportFindings(p), dirFindings(p, skip), [...grp.values()].map((g) => { const f = spanFinding(p, g.b), ex = []; if (g.n > 1) ex.push(t('Tokių laukų šioje perdangoje: {n}; rodomas didžiausias.', { n: g.n })); if (dirOf.has(g.k)) ex.push(t('Prielaida: perdangos klojimo kryptis modelyje nenurodyta, todėl tikrinta trumpesne kryptimi.')); if (ex.length) f.text += ' ' + ex.join(' '); return f; }), colFindings(p), bigOpenFindings(p)); // TK-603 kolonos, TK-605 didelės angos
  }
  function spanFinding(p, b) {
    {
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
    }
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
  const strCount = (L) => { const m = {}; L.forEach((f) => { if (f.str && !f.unverified && !f.big && f.code !== 'str-span') m[f.code] = (m[f.code] || 0) + 1; }); return m; }; // TK-605: didelės angos (big) – ne pablogėjimas // T67: informaciniai (unverified) – ne pablogėjimas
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
      // K3: laikanti vidinė siena – mūrinė ≥ 15 cm (pamatas po ja, N.BEARING_T): lengvai pertvarai (be pasirinkto rinkinio, plonesnei nei
      // 15 cm) priskiriamas laikančios mūrinės sienos rinkinys ASM-INT-SIL175; nuėmus laikančią – grąžinama (bearAsm žymė)
      const thin = !P.asm && !P.set && W.segT && W.segT(p, k, false) < (N.BEARING_T || 15) && W.asm && W.asm('ASM-INT-SIL175');
      if (on) { P.bearing = true; if (thin) { P.asm = 'ASM-INT-SIL175'; P.bearAsm = true; } } else { delete P.bearing; if (P.bearAsm) { delete P.asm; delete P.bearAsm; } }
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
  /** V2-E5: sijos perstatymas (tempiant plane): ta pati kryptis, naujas vidurio taškas mid – galai vėl ant artimiausių laikančių sienų
   *  ašių, laisvas tarpatramis perskaičiuojamas; jos kolonos (ir kolonos po jomis žemesniuose aukštuose) išdėstomos tolygiai iš naujo.
   *  Grąžina true, jei pavyko (tarp sienų rasta atrama abiejuose galuose); kitaip sija nekeičiama. */
  function refitBeam(p, b, mid) {
    const u = unit(b.a, b.b), ax = Math.abs(u[0]) > 0.9 ? 1 : Math.abs(u[1]) > 0.9 ? 0 : -1;
    if (ax < 0) return false;
    const q = [Math.round(mid[0] / 5) * 5, Math.round(mid[1] / 5) * 5];
    const ln = beamLine(p, b.level, q, ax);
    if (!ln || ln.clear < 50) return false;
    b.a = ln.a; b.b = ln.b; b.clear = Math.round(ln.clear);
    const cols = allCols(p).filter((c) => c.beam === b.id), n = cols.length;
    if (n) {
      const L = G.dist(b.a, b.b), e = unit(b.a, b.b), off = (L - ln.clear) / 2;
      cols.forEach((c, k) => {
        const s = off + (ln.clear * (k + 1)) / (n + 1), x = Math.round(b.a[0] + e[0] * s), y = Math.round(b.a[1] + e[1] * s);
        allCols(p).filter((d) => d.under === b.id && d.x === c.x && d.y === c.y).forEach((d) => { d.x = x; d.y = y; });
        c.x = x; c.y = y;
      });
    }
    return true;
  }
  /** V2-E5: sija ranka (įrankis „Sija“): per tašką pt, statmenai perdangos tarpatramiui tame taške (flip – kita kryptimi),
   *  galai – ant artimiausių laikančių sienų ašių; profilis – mažiausias plieninis, kurio tipinis tarpatramis ≥ sijos (jei nėra – didžiausias,
   *  tada GRK-14 perspės „profilis per silpnas“). Grąžina sijos objektą (dar neįrašytą) arba null. */
  function manualBeam(p, li, pt, flip) {
    const g = spanAt(p, li, pt);
    let ax = isFinite(g.span) ? g.axis : 0;
    if (flip) ax = 1 - ax;
    const ln = beamLine(p, li, [Math.round(pt[0] / 5) * 5, Math.round(pt[1] / 5) * 5], ax);
    if (!ln || ln.clear < 50) return null;
    const st = BEAMS().filter((x) => x.mat === 'steel').sort((x, y) => x.maxSpanCm - y.maxSpanCm), sec = st.find((x) => x.maxSpanCm >= ln.clear) || st[st.length - 1];
    return { id: nid('s'), kind: 'beam', level: li, a: ln.a, b: ln.b, mat: sec.mat, product: sec.id, slab: 'manual', clear: Math.round(ln.clear) };
  }
  /** Kolona ranka (įrankis „Kolona“): ant artimiausios sijos (≤ 40 cm nuo jos ašies) to paties aukšto; virš aukštesnio aukšto – ir kolonos
   *  žemiau iki pamato (jei ten nėra laikančios sienos). Grąžina naujų kolonų sąrašą arba null. */
  function manualColumn(p, li, pt) {
    let best = null;
    beamsOf(p, li).forEach((b) => { const pr = G.proj(b.a, b.b, pt); if (pr.d <= 40 && pr.tc > 0.03 && pr.tc < 0.97 && (!best || pr.d < best.d)) best = { b, q: pr.q, d: pr.d }; });
    if (!best) return null;
    const xy = [Math.round(best.q[0]), Math.round(best.q[1])], id = nid('k'), out = [{ id, kind: 'column', level: li, x: xy[0], y: xy[1], product: 'SHS100', beam: best.b.id }];
    lvls(p).filter((l) => l < li).forEach((l) => {
      if (!N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp)) || N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5)) return;
      out.push({ id: nid('k'), kind: 'column', level: l, x: xy[0], y: xy[1], product: 'SHS100', under: best.b.id });
    });
    return out;
  }
  /** V2-E5: padiniai pamatai – po kiekviena apatine kolona (žemiau jos toje vietoje nėra kitos kolonos):
   *  [{ col, x, y, level, size (cm), z0, z1 (cm, pado apačia ir viršus) }]. Matmenys – column.rows padCm / padDepthCm. */
  function pads(p) {
    const C = allCols(p);
    return C.filter((c) => !C.some((d) => d !== c && d.level < c.level && Math.hypot(d.x - c.x, d.y - c.y) < 3)).map((c) => {
      const R = colRow(c), size = R.padCm || 80, h = R.padDepthCm || 60;
      const zf = c.level < 0 ? N.levelZ(p, c.level) - 25 : -30; // grindų plokštės apačia (rūsyje – rūsio plokštė)
      const z0 = c.level < 0 ? zf - h : -150; // įšalo gylis kaip juostiniams pamatams (pjūvio prielaida)
      return { col: c, x: c.x, y: c.y, level: c.level, size, z0, z1: z0 + h };
    });
  }
  const pickSec = (mat, span) => BEAMS().filter((x) => x.mat === mat).sort((x, y) => x.maxSpanCm - y.maxSpanCm).find((x) => x.maxSpanCm >= span);

  /* ---------- TK-603 / TK-604 / TK-605: apkrovų įverčiai, kolonų ir plieninių sijų parinkimas (prielaida – tikslina konstruktorius) ----------
     Lentelės – lt-konstrukcijos.json: loads (apkrovos, deriniai), steel (S355 – kaip medžiagų žiniaraštyje), sections (EN 10365 Iy, Wpl),
     column.rows (EN 10210-2 A, i), bigOpening. */
  const LD = () => RU().loads || { gG: 1.35, gQ: 1.5 };
  const STL = () => Object.assign({ grade: 'S355', fy: 355, gM0: 1, gM1: 1, E: 210000, deflL: 250 }, RU().steel || {});
  const SECS = () => ((RU().sections || {}).rows || []);
  const secOf = (id) => SECS().find((s) => s.id === id) || null;
  const areaLd = (sl) => (sl ? (sl.kind === 'roof' ? LD().roof : LD()[sl.type]) : null) || { g: 0, q: 0 };
  const storeyCm = (p, l) => { const L = N.getLevel(p, l) || { height: 280, slab: 30 }; return (L.height || 280) + (L.slab || 30); };
  /** Plieninė sija: L (cm, skaičiuojamasis), ld {g, q} kN/m be savojo svorio, P – profilis (sections) → {gk, qk, qd, M kNm, Wreq cm³, Ireq cm⁴}. */
  function steelNeed(Lcm, ld, P) {
    const S = STL(), K = LD(), gk = ld.g + (P ? (P.kgm || 0) * 9.81 / 1000 : 0), qk = ld.q, qd = K.gG * gk + K.gQ * qk, Lm = Lcm / 100, M = (qd * Lm * Lm) / 8;
    return { gk, qk, qd, M, Wreq: (M * 1e3) / (S.fy / S.gM0), Ireq: (5 * (gk + qk) * Math.pow(Lcm * 10, 3) * S.deflL) / (384 * S.E) / 1e4 };
  }
  const steelFits = (Lcm, ld, P) => { const n = steelNeed(Lcm, ld, P); return !!P && P.Wpl >= n.Wreq - 1e-9 && P.Iy >= n.Ireq - 1e-9; };
  /** Lengviausias tinkamas profilis iš sąrašo (pagal masę). */
  const pickSteel = (Lcm, ld, list) => list.slice().sort((x, y) => x.kgm - y.kgm || x.hMm - y.hMm).find((P) => steelFits(Lcm, ld, P)) || null;
  /** Perdangos virš aukšto li krovinio plotis linijai (siena ar sija) taške pt: abiejose pusėse, jei plokštė ten klojama statmenai linijai
   *  (tarpatramis – nuo šios linijos iki kitos atramos), pusė ašių atstumo. extra – papildomos atramos (pvz., dar nepridėta sija). */
  function tribAt(p, li, pt, u, half, extra) {
    const sl = slabList(p).find((s) => s.li === li) || null;
    if (!sl) return { b: 0, sl: null };
    const SP = supports(p, li).concat(extra || []), DR = dirRooms(p, li), polys = N.levelPolys(p, li), nrm = [-u[1], u[0]];
    const ax = Math.abs(nrm[0]) > 0.99 ? 0 : Math.abs(nrm[1]) > 0.99 ? 1 : -1;
    if (ax < 0) return { b: 0, sl };
    let b = 0;
    [-1, 1].forEach((sg) => {
      const q = [pt[0] + nrm[0] * sg * (half + 15), pt[1] + nrm[1] * sg * (half + 15)];
      if (!polys.some((P) => G.inPoly(q, P))) return;
      const g = spanPick(SP, q, DR);
      if (isFinite(g.span) && g.axis === ax) b += G.dist(g.A, g.B) / 200;
    });
    return { b, sl };
  }
  const wallKN = (w) => (w.ext ? LD().extWallKNm2 || 4.8 : ((w.t || 12) / 100) * (LD().wallKNm3 || 18)); // kN/m² sienos ploto
  /** Ar išorinė siena po stogo karnizu (šlaitinis stogas remiasi į ją): lygiagreti karnizo linija ≤ t/2 + iškyša + 40 cm. */
  function eavesWall(p, w, pt) {
    let M = null;
    try { M = N.RoofGeo && N.RoofGeo.model ? N.RoofGeo.model(p) : null; } catch (e) { M = null; }
    if (!M) return true; // stogo modelio nėra – atsargiai
    const u = unit(w.a, w.b), lim = (w.t || 40) / 2 + ((p.roof || {}).overhang || 0) + 40;
    return (M.roofs || []).some((r) => r.pitched && ((r.lines || {}).eave || []).some((e) => {
      const v = unit(e.a, e.b);
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.1) return false;
      const pr = G.proj(e.a, e.b, pt);
      return pr.t >= -0.01 && pr.t <= 1.01 && pr.d <= lim; // t – neapribota projekcija (tc ribojama 0…1)
    }));
  }
  /** Linijinė apkrova {g, q, f: [tekstai]} kN/m, kurią laikanti siena w aukšte li perduoda žemyn taške pt (be pačios sienos aukšte li):
   *  perdanga virš li (krovinio plotis) + aukštesnio aukšto siena toje pačioje linijoje ir jos apkrova (rekursiškai) + šlaitinis stogas virš
   *  išorinės sienos po karnizu (jei aukščiau sienos nėra). */
  function lineLoad(p, li, w, pt, depth) {
    const out = { g: 0, q: 0, f: [] };
    const tr = tribAt(p, li, pt, unit(w.a, w.b), (w.t || 20) / 2);
    if (tr.b > 0.05) { const a = areaLd(tr.sl); out.g += a.g * tr.b; out.q += a.q * tr.b; out.f.push(t('{sl}: {b} m × ({g} + {q} kN/m²)', { sl: slabName(tr.sl).toLowerCase(), b: f2(tr.b), g: N.fmtN(a.g, 2), q: N.fmtN(a.q, 2) })); }
    const up = (depth || 0) < 6 && lvls(p).includes(li + 1) ? N.bearingWalls(p, li + 1).find((v) => Math.abs(unit(v.a, v.b)[0] * unit(w.a, w.b)[1] - unit(v.a, v.b)[1] * unit(w.a, w.b)[0]) < 0.05 && G.proj(v.a, v.b, pt).d <= ((RU().wallOffset || {}).maxCm || 10) + 0.5 && G.proj(v.a, v.b, pt).t > 0 && G.proj(v.a, v.b, pt).t < 1) : null;
    if (up) {
      const h = (N.getLevel(p, li + 1) || { height: 280 }).height / 100, gw = wallKN(up) * h;
      out.g += gw; out.f.push(t('{lv} siena {k} kN/m² × {h} m', { lv: N.levelName(li + 1), k: N.fmtN(wallKN(up), 2), h: f2(h) }));
      const U = lineLoad(p, li + 1, up, G.proj(up.a, up.b, pt).q, (depth || 0) + 1);
      out.g += U.g; out.q += U.q; out.f = out.f.concat(U.f);
    } else if (w.ext && !((N.ROOF_TYPES || {})[(p.roof || {}).type] || {}).flat && eavesWall(p, w, pt)) {
      const L = LD(), R = L.pitchedRoof || { gSlope: 1.0, snow: 1.28 }, pitch = ((p.roof || {}).pitch || 35) * Math.PI / 180, ov = ((p.roof || {}).overhang || 0) / 100;
      // pastato gylis statmenai sienai: iki artimiausios lygiagrečios išorinės sienos per pastatą (vidurio taškas – aukšto kontūre)
      const u = unit(w.a, w.b), polys = N.levelPolys(p, li);
      const d = N.bearingWalls(p, li).filter((v) => v.ext && v !== w && Math.abs(unit(v.a, v.b)[0] * u[1] - unit(v.a, v.b)[1] * u[0]) < 0.05).reduce((m, v) => {
        const pr = G.proj(v.a, v.b, pt), mid = [(pt[0] + pr.q[0]) / 2, (pt[1] + pr.q[1]) / 2];
        return pr.t > -0.01 && pr.t < 1.01 && pr.d > 30 && pr.d < m && polys.some((P) => G.inPoly(mid, P)) ? pr.d : m;
      }, Infinity);
      const b = (isFinite(d) ? d / 200 : 0) + ov, g = R.gSlope / Math.cos(pitch);
      if (b > 0.05) { out.g += g * b; out.q += R.snow * b; out.f.push(t('šlaitinis stogas {b} m × ({g} + sniegas {s} kN/m²)', { b: f2(b), g: N.fmtN(g, 2), s: N.fmtN(R.snow, 2) })); }
    }
    return out;
  }

  /** TK-605: angos > bigOpening.minCm laikančiose sienose – apkrova ir siūlomas plieninis profilis (talpykla pagal projektą ir _rev). */
  const bomemo = new WeakMap();
  function bigOpenings(p) {
    const m = bomemo.get(p);
    if (m && m.rev === (p._rev || 0)) return m.v;
    const BO = RU().bigOpening || {}, min = BO.minCm || 240, out = [];
    lvls(p).filter((li) => li >= 0).forEach((li) => N.levelGeom(p, li).openings.forEach((x) => { // kaip SIE-07 (core/takeoff.js) – antžeminiai aukštai
      const w = x.wall;
      if (!w || w.kind === 'fence' || w.kind === 'rail' || !N.isBearingWall(w) || !(x.o.w > min + 0.5)) return;
      const Lw = G.dist(w.a, w.b) || 1, pt = [w.a[0] + ((w.b[0] - w.a[0]) * x.along) / Lw, w.a[1] + ((w.b[1] - w.a[1]) * x.along) / Lw];
      const H = (N.getLevel(p, li) || { height: 280 }).height, hOver = Math.max(0, H - (x.o.sill || 0) - (x.o.h || 210)) / 100;
      const own = wallKN(w) * hOver, LL = lineLoad(p, li, w, pt);
      const ld = { g: own + LL.g, q: LL.q }, Lc = x.o.w + (BO.bearingCm || 25);
      const heb = pickSteel(Lc, ld, SECS().filter((s) => /^HEB/.test(s.id))), ipe = pickSteel(Lc, ld, SECS().filter((s) => /^IPE/.test(s.id)));
      const n = steelNeed(Lc, ld, heb);
      // K3: suprojektuota plieninė sąrama (o.lintel – profilio id, pvz. HEB160): jei profilis atlaiko apkrovą – anga su tinkama sąrama (be radinio)
      const lsec = x.o.lintel ? secOf(x.o.lintel) : null, lintOk = !!lsec && steelFits(Lc, ld, lsec);
      out.push({ li, o: x.o, wall: w, pt, L: Lc, own: lsec, lintOk, len: (x.o.w + 2 * (BO.bearingCm || 25)) / 100, ld, need: n, heb, ipe,
        f: [t('mūras virš angos {k} kN/m² × {h} m', { k: N.fmtN(wallKN(w), 2), h: f2(hOver) })].concat(LL.f) });
    }));
    bomemo.set(p, { rev: p._rev || 0, v: out });
    return out;
  }
  const secName = (P) => (P ? P.id.replace(/^(HEB|IPE)/, '$1 ') : '–');
  function bigOpenFindings(p) {
    const S = STL();
    return bigOpenings(p).filter((q) => !q.lintOk).map((q) => ({
      severity: 'įspėjimas', code: 'str-bigopen', str: true, big: true, level: q.li, roomId: null,
      title: t('Didelė anga laikančioje sienoje – reikia plieninės sąramos/sijos (patikrinti konstruktoriui)'),
      text: t('{kind} {w} cm {wall} sienoje: anga > {m} m, tipinės g/b sąramos (SIE-07) nepakanka. Apkrova (prielaida – tikslina konstruktorius): {f} → gk = {gk}, qk = {qk} kN/m; L = {L} m, M_Ed = qd·L²/8 = {M} kNm, Wreq = {W} cm³ ({st}), Ireq (L/{dl}) = {I} cm⁴ → siūloma {heb}{ipe}.', {
        kind: q.o.kind === 'window' ? t('Langas') : t('Durys'), w: q.o.w, wall: q.wall.ext ? t('išorinėje laikančioje') : t('vidinėje laikančioje'), m: f1((RU().bigOpening || {}).minCm / 100 || 2.4), f: q.f.join(' + '),
        gk: f1(q.need.gk), qk: f1(q.need.qk), L: f2(q.L / 100), M: f1(q.need.M), W: Math.round(q.need.Wreq), st: S.grade, dl: S.deflL, I: Math.round(q.need.Ireq),
        heb: q.heb ? secName(q.heb) : t('profilis didesnis už lentelę'), ipe: q.ipe ? t(' (arba {s})', { s: secName(q.ipe) }) : '' }),
      fix: t('Patikrinti konstruktoriui') + ': ' + t('numatykite plieninę siją virš angos (sąmatoje – SIJ-01 {s}, {l} m vietoj SIE-07) arba siaurinkite angą iki {m} m.', { s: secName(q.heb), l: f2(q.len), m: f1(((RU().bigOpening || {}).minCm || 240) / 100) }),
      val: f2(q.o.w / 100) + ' m', lim: '≤ ' + f1(((RU().bigOpening || {}).minCm || 240) / 100) + ' m', at: q.pt,
      els: [{ k: 'opening', id: q.o.id }, { k: 'seg', li: q.li, a: q.wall.a, b: q.wall.b, t: q.wall.t, wallId: q.wall.id }],
    }));
  }
  /** TK-605: sąmatos eilutės – SIJ-01 kiekvienai didelei angai (core/takeoff.js jas išskiria iš SIE-07). */
  function lintelLines(p, add, B) {
    bigOpenings(p).forEach((q) => {
      const P = (q.lintOk && q.own) || q.heb || SECS().filter((s) => /^HEB/.test(s.id)).pop();
      if (!P) return;
      add('shell', 'SIJ-01', +q.len.toFixed(2), { mult: +(P.kgm / 61.3).toFixed(3), level: q.li, sub: 'shell:' + q.li, name: t('Plieninė sija virš angos {w} cm {s} – {lv}', { w: q.o.w, s: secName(P), lv: N.levelName(q.li) }),
        b: B(t('anga {w} m > {m} m laikančioje sienoje – plieninė sija vietoj SIE-07: ilgis {w} + 2 × {a} m atramos = {L} m; {s} {kg} kg/m (M_Ed ≈ {M} kNm, {st}; prielaida – tikslina konstruktorius)', { w: f2(q.o.w / 100), m: f1(((RU().bigOpening || {}).minCm || 240) / 100), a: f2(((RU().bigOpening || {}).bearingCm || 25) / 100), L: f2(q.len), s: secName(P), kg: f1(P.kgm), M: f1(q.need.M), st: STL().grade }), [{ k: 'opening', id: q.o.id }, { k: 'seg', li: q.li, a: q.wall.a, b: q.wall.b, t: q.wall.t }]) }); // angos ir sienos žymė – ne angos kainos eilutė (angų žiniaraštis)
    });
  }

  /** TK-603: sijos linijinė apkrova {g, q} kN/m be savojo svorio – perduodančiajai sijai įrašyta (wl), kitoms – krovinio plotis × perdangos apkrova. */
  function beamLoad(p, b) {
    if (b.wl) return b.wl;
    const sl = slabList(p).find((s) => s.li === b.level) || null, a = areaLd(sl);
    const tr = b.trib != null ? b.trib : tribAt(p, b.level, [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], unit(b.a, b.b), (beamRow(b).bMm || 200) / 20).b;
    return { g: a.g * tr, q: a.q * tr, trib: tr };
  }
  const COLS = () => (((RU().column || {}).rows || []).slice().sort((x, y) => (x.A || 0) - (y.A || 0)));
  /** Kolonos klupumas (LST EN 1993-1-1 6.3.1): N_b,Rd kN; Lcr cm. */
  function colCap(R, Lcr) {
    const S = STL(), l1 = 93.9 * Math.sqrt(235 / S.fy), lam = Lcr / ((R.i || 1) * l1), al = (RU().column || {}).alpha || 0.21;
    const phi = 0.5 * (1 + al * (lam - 0.2) + lam * lam), chi = Math.min(1, 1 / (phi + Math.sqrt(Math.max(0, phi * phi - lam * lam))));
    return { lam, chi, N: (chi * (R.A || 0) * 100 * S.fy) / S.gM1 / 1000 };
  }
  /** TK-603: kolonų apkrovos ir parinkimas: Map(id → {N, row, cap, over, n, Lcr}) – talpykla pagal projektą ir _rev. */
  const cmemo = new WeakMap();
  function colLoads(p) {
    const m = cmemo.get(p);
    if (m && m.rev === (p._rev || 0)) return m.v;
    const C = allCols(p), K = LD(), reac = new Map(), res = new Map(), brg = ((RU().beam || {}).bearingCm || 20) / 2;
    const CT = K.contReaction || [1.25, 1.1, 1.143];
    allBeams(p).forEach((b) => {
      const own = C.filter((c) => c.beam === b.id);
      if (!own.length) return;
      const e = unit(b.a, b.b), s = (c) => (c.x - b.a[0]) * e[0] + (c.y - b.a[1]) * e[1];
      own.sort((x, y) => s(x) - s(y));
      const Lax = G.dist(b.a, b.b), off = (Lax - (b.clear || Lax)) / 2, pts = [off - brg].concat(own.map(s), [Lax - off + brg]);
      const sp = pts.slice(1).map((v, i) => v - pts[i]), ld = beamLoad(p, b), qd = K.gG * (ld.g + (beamRow(b).kgm || 0) * 9.81 / 1000) + K.gQ * ld.q;
      own.forEach((c, i) => reac.set(c.id, (CT[Math.min(own.length, CT.length) - 1] * qd * (sp[i] + sp[i + 1])) / 200));
    });
    const rows = COLS();
    C.forEach((c) => {
      let R0 = 0, n = 0, H = 0;
      for (let l = c.level; l < c.level + 12; l++) {
        const d = C.filter((x) => x.level === l && Math.hypot(x.x - c.x, x.y - c.y) <= 5);
        if (!d.length) break;
        d.forEach((x) => { if (reac.has(x.id)) { R0 += reac.get(x.id); n++; } });
        H += storeyCm(p, l);
      }
      const Lcr = storeyCm(p, c.level), i0 = Math.max(0, rows.findIndex((r) => r.id === c.product));
      const NEd = (R) => R0 + (K.gG * (R.kgm || 0) * 9.81 / 1000) * (H / 100);
      let pick = null;
      for (let k = i0; k < rows.length && !pick; k++) { const cap = colCap(rows[k], Lcr); if (cap.N >= NEd(rows[k]) - 1e-6) pick = { row: rows[k], cap }; }
      const over = !pick, row = pick ? pick.row : rows[rows.length - 1] || colRow(c);
      res.set(c.id, { N: NEd(row), row, cap: pick ? pick.cap : colCap(row, Lcr), over, n, Lcr });
    });
    cmemo.set(p, { rev: p._rev || 0, v: res });
    return res;
  }
  /** TK-603: kolona, kuriai netinka net didžiausia lentelės eilutė. */
  function colFindings(p) {
    const L = colLoads(p);
    return allCols(p).filter((c) => (L.get(c.id) || {}).over).map((c) => {
      const q = L.get(c.id), k = allCols(p).indexOf(c) + 1;
      return { severity: 'įspėjimas', code: 'str-col', str: true, level: c.level, roomId: null,
        title: t('Kolonos apkrova viršija lentelę – patikrinti konstruktoriui'),
        text: t('Kolona K-{k} ({lv}): N_Ed ≈ {n} kN ({s} sijų atramų reakcijos ir kolonos virš jos) > N_b,Rd {c} kN didžiausiai lentelės kolonai {r} ({st}, Lcr = {l} m; prielaida – tikslina konstruktorius).', { k, lv: N.levelName(c.level), n: Math.round(q.N), s: q.n, c: Math.round(q.cap.N), r: t(q.row.name).replace(/^Plieninė kolona | su padu ir inkarais$/g, ''), st: STL().grade, l: f2(q.Lcr / 100) }),
        fix: t('Patikrinti konstruktoriui') + ': ' + t('pridėkite daugiau kolonų po sija (trumpesni tarpatramiai) arba numatykite didesnio skerspjūvio koloną pagal skaičiavimą.'),
        val: Math.round(q.N) + ' kN', lim: '≤ ' + Math.round(q.cap.N) + ' kN', at: [c.x, c.y], els: [{ k: 'pt', li: c.level, x: c.x, y: c.y }] };
    });
  }
  /** TK-604: perduodančiosios sijos linijinė apkrova po viršutinio aukšto laikančia siena (aukštas li, siena wall {a, b, t, wallId}):
   *  siena × aukštis + jos nešama apkrova (lineLoad) + žemesnio aukšto perdanga, jei ji (pagal trumpesnės krypties prielaidą) remiasi į siją. */
  function transferLoad(p, li, wall, A, B) {
    const w = N.bearingWalls(p, li).find((v) => v.id === wall.wallId) || Object.assign({ ext: false, t: wall.t || 12 }, wall);
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ptW = G.proj(w.a, w.b, mid).q, h = (N.getLevel(p, li) || { height: 280 }).height / 100;
    const own = wallKN(w) * h, LL = lineLoad(p, li, w, ptW);
    const lo = tribAt(p, li - 1, mid, unit(A, B), 15, [{ a: A, b: B, half: 15, k: 'beam' }]), a = areaLd(lo.sl);
    return { g: +(own + LL.g + a.g * lo.b).toFixed(2), q: +(LL.q + a.q * lo.b).toFixed(2) };
  }
  /** TK-604: lengviausias sijų lentelės plieninis profilis (su sections Iy, Wpl), tinkamas skaičiuojamajam tarpatramiui Lcm ir apkrovai ld. */
  const pickBeamRow = (Lcm, ld) => BEAMS().filter((r) => r.mat === 'steel' && secOf(r.id)).sort((x, y) => x.kgm - y.kgm).find((r) => steelFits(Lcm, ld, secOf(r.id))) || null;
  /** TK-602: sijų lentelės krovinio plotis (beam.note – „krovinio plotis ≤ 5 m“); platesniam – reikalingas tarpatramis × √(b / 5)
   *  (stiprumas ∝ qL², įlinkis ∝ qL³ – kvadratinė šaknis apima abu). */
  const BW0 = () => (RU().beam || {}).loadWidthM || 5;
  const tribK = (m) => Math.max(1, Math.sqrt((m || 0) / BW0()));
  /** TK-601: kolona tame aukšte ir taške jau yra (≤ 5 cm) – žemesnio aukšto kolona tęsiasi po aukštesnio aukšto sija, antra nededama. */
  const colAt = (p, l, xy, extra) => allCols(p).concat(extra || []).some((c) => c.level === l && Math.hypot(c.x - xy[0], c.y - xy[1]) <= 5);
  /** Kiek sijų reikia, kad laukas būtų ≤ ribos, ir jų padėtys tarpatramio atkarpoje. */
  function beamPositions(r, lim, bw) {
    let n = 1;
    while (n < 4 && (r.span - n * bw) / (n + 1) > lim - 10) n++;
    const out = [];
    for (let k = 1; k <= n; k++) { const u = k / (n + 1); out.push([r.A[0] + (r.B[0] - r.A[0]) * u, r.A[1] + (r.B[1] - r.A[1]) * u]); }
    return out;
  }
  /** K3 (Kokybė: kolona per valgomojo stalą): kolonų vietos sijoje A–B – tik ten, kur sija kerta sieną ar pertvarą (arba ≤ 30 cm nuo jos)
   *  ir ne laisvame gyvenamojo kambario plote nė viename aukšte, kuriame kolona stovi (li ir žemesni iki pamato). Mažiausias kolonų
   *  skaičius, kad kiekviena sijos atkarpa ≤ maxSpan (godžiai – toliausia tinkama vieta). null – tinkamų vietų nėra. */
  const LIVE = ['living', 'bedroom', 'kids', 'kitchen', 'dining', 'office', 'bath', 'wc', 'sauna']; // + šlapios patalpos (Interjeras: kolona vonioje per dušą)
  function colPlaces(p, li, A, B, clear, maxSpan) {
    const L = G.dist(A, B) || 1, u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], off = (L - clear) / 2, lv = lvls(p).filter((l) => l <= li);
    const nearWall = (l, xy) => N.levelGeom(p, l).walls.some((w) => w.kind !== 'fence' && G.proj(w.a, w.b, xy).d <= (w.t || 12) / 2 + 30);
    const freeLive = (l, xy) => p.rooms.some((r) => r.level === l && LIVE.includes(r.type) && r.pts && r.pts.length >= 3 && G.inPoly(xy, r.pts)) && !nearWall(l, xy);
    // ne ant laiptų pėdsako ir ne laiptų angoje (Kokybė: kolonos laiptuose) – su 15 cm atsarga
    const onStairs = (l, xy) => p.items.some((it) => (N.ITEMS[it.cat] || {}).stairs && (it.level === l || it.level === l - 1) && N.stairHoleParts(it, 30).some((pp) => G.inPoly(xy, pp)));
    const okAt = (xy) => lv.every((l) => !N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp)) || (!freeLive(l, xy) && !onStairs(l, xy)));
    // kandidatai – sijos sankirtos su šio aukšto sienomis (ir kas 10 cm, jei taškas tinka – pvz. ne gyvenamosios patalpos)
    const cand = [];
    for (let s = off + 30; s <= off + clear - 30; s += 10) { const xy = [Math.round(A[0] + u[0] * s), Math.round(A[1] + u[1] * s)]; if (okAt(xy)) cand.push({ s, xy }); }
    const out = [];
    let cur = off;
    while (off + clear - cur > maxSpan) {
      const nx = cand.filter((c) => c.s > cur + 30 && c.s - cur <= maxSpan).pop();
      if (!nx) return strictCols.on ? null : evenPlaces(A, u, off, clear, maxSpan);
      out.push(nx.xy); cur = nx.s;
    }
    return out;
  }
  /** Kai prie sienų vietų nėra: kolonos tolygiai (ankstesnis būdas; baldai jas apeina – autofurnish). Šablonų pataisoms (strictCols.on,
   *  tools/sablonai-lib.js) – neleidžiama: tada pasiūlymo nėra. */
  const strictCols = { on: false };
  function evenPlaces(A, u, off, clear, maxSpan) {
    const n = Math.max(1, Math.ceil(clear / maxSpan) - 1), out = [];
    for (let k = 1; k <= n; k++) { const s = off + (clear * k) / (n + 1); out.push([Math.round(A[0] + u[0] * s), Math.round(A[1] + u[1] * s)]); }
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
    const pos = beamPositions(r, b.row.maxSpanCm, 20);
    const trib = G.dist(r.A, r.B) / (pos.length + 1) / 100, kb = tribK(trib); // TK-602: krovinio plotis tarp gretimų atramų ašių, m
    for (const q0 of pos) {
      const q = snap(q0);
      const ln = beamLine(p, b.li, q, ax);
      if (!ln || ln.clear < 50) return null;
      if (!withCols) {
        const sec = pickSec('steel', ln.clear * kb);
        if (!sec) return null;
        beams.push({ id: nid('s'), kind: 'beam', level: b.li, a: ln.a, b: ln.b, mat: sec.mat, product: sec.id, slab: b.kind, clear: Math.round(ln.clear), trib: +trib.toFixed(2) });
      } else {
        // K3: kolonos – tik ties sienomis / pertvaromis (colPlaces), atkarpos ≤ didžiausio profilio tarpatramio
        // tarpatramių laiptai: kuo mažesnis profilis (HEB 200 – 4,5 m), tuo daugiau kolonų; pirmas, kuriam randamos vietos
        const spans = BEAMS().filter((x) => x.mat === 'steel' && x.maxSpanCm >= ((pickSec('steel', 450) || {}).maxSpanCm || 450)).map((x) => x.maxSpanCm).sort((x, y) => x - y);
        let P = null;
        for (const ms of spans) { P = colPlaces(p, b.li, ln.a, ln.b, ln.clear, ms / kb); if (P && P.length) break; }
        if (!P || !P.length) return null;
        const u = unit(ln.a, ln.b), L = G.dist(ln.a, ln.b), off = (L - ln.clear) / 2, sOf = (xy) => (xy[0] - ln.a[0]) * u[0] + (xy[1] - ln.a[1]) * u[1];
        const ss = [off].concat(P.map(sOf), [off + ln.clear]), maxSeg = Math.max(...ss.slice(1).map((v, i) => v - ss[i]));
        const n = P.length;
        const sec = pickSec('steel', maxSeg * kb);
        if (!sec) return null;
        const id = nid('s');
        beams.push({ id, kind: 'beam', level: b.li, a: ln.a, b: ln.b, mat: sec.mat, product: sec.id, slab: b.kind, clear: Math.round(ln.clear), cols: n, trib: +trib.toFixed(2) });
        for (const xy of P) {
          cols.push({ id: nid('k'), kind: 'column', level: b.li, x: xy[0], y: xy[1], product: 'SHS100', beam: id });
          // virš aukštesnio aukšto – kolona per visus žemesnius aukštus iki pamato (jei ten nėra laikančios sienos)
          lv.filter((l) => l < b.li).forEach((l) => {
            if (!N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp))) return;
            if (N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5)) return;
            if (colAt(p, l, xy, cols)) return; // TK-601: kolona jau yra (žemesnio aukšto sijos kolona) – tęsiasi ta pati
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
  /** V2-E5: „Laikanti siena be atramos apačioje“ (GRK-14 str-offset) – pasiūlymas generatoriui:
   *  i) žemesnio aukšto pertvaros toje pačioje linijoje (≤ 10 cm) – laikančios (su tąsa žemyn); ii) kitaip – sija po siena tarp
   *  žemesnio aukšto laikančių sienų (perduodančioji sija – vienu profiliu didesnė, nei perdangos lentelė duotų tam tarpatramiui);
   *  iii) jei tokios sijos nėra – sija su kolonomis. Priimama, jei šių radinių sumažėja ir kitų konstrukcijų radinių nepadaugėja. */
  function offsetFix(p, f) {
    const wall = f.els && f.els[0], seg = f.els && f.els[1], li = f.level, below = li - 1;
    if (!wall || !seg) return null;
    const L = G.dist(wall.a, wall.b) || 1, u = [(wall.b[0] - wall.a[0]) / L, (wall.b[1] - wall.a[1]) / L];
    const lv = lvls(p), WO = (RU().wallOffset || {}).maxCm || 10;
    const codes = (P) => { const m = {}; strCheck(P).forEach((x) => { if (x.str && !x.big) m[x.code] = (m[x.code] || 0) + 1; }); return m; };
    const c0 = codes(light(p));
    const accept = (ops) => {
      const c = light(p); applyOps(c, ops);
      const c1 = codes(c);
      return (c1['str-offset'] || 0) < (c0['str-offset'] || 0) && Object.keys(c1).every((k) => k === 'str-offset' || c1[k] <= (c0[k] || 0)) ? ops : null;
    };
    const s0 = (v) => ((v[0] - wall.a[0]) * u[0] + (v[1] - wall.a[1]) * u[1]);
    const segLo = Math.min(s0(seg.a), s0(seg.b)), segHi = Math.max(s0(seg.a), s0(seg.b));
    // i) pertvaros po siena
    const parts = N.levelGeom(p, below).walls.filter((v) => !v.ext && v.kind !== 'fence' && !N.isBearingWall(v) && Math.abs(unit(v.a, v.b)[0] * u[1] - unit(v.a, v.b)[1] * u[0]) < 0.05
      && G.lineDist(wall.a, wall.b, v.a) <= WO + 0.5 && G.lineDist(wall.a, wall.b, v.b) <= WO + 0.5 && Math.min(segHi, Math.max(s0(v.a), s0(v.b))) - Math.max(segLo, Math.min(s0(v.a), s0(v.b))) > 30);
    if (parts.length) {
      const bear = [];
      parts.forEach((v) => {
        bear.push({ level: below, keys: keysOf(v) });
        lv.filter((l) => l < below).forEach((l) => N.levelGeom(p, l).walls.forEach((x) => { if (!x.ext && x.kind !== 'fence' && !N.isBearingWall(x) && onLine({ a: v.a, b: v.b }, x)) bear.push({ level: l, keys: keysOf(x) }); }));
      });
      const ok = accept({ bear });
      if (ok) return { k: 'bear', ops: ok };
    }
    // ii) sija po siena (tik ašinėms sienoms)
    const ax = Math.abs(u[0]) > 0.999 ? 0 : Math.abs(u[1]) > 0.999 ? 1 : -1;
    if (ax < 0) return null;
    // nesuremtą atkarpą dengia viena ar kelios sijos – nuo vienos laikančios sienos iki kitos
    const W = N.bearingWalls(p, below).map((w) => ({ a: w.a, b: w.b, half: (w.t || 20) / 2 }));
    const R = (q) => [Math.round(q[0]), Math.round(q[1])];
    const at = (s) => [wall.a[0] + u[0] * s, wall.a[1] + u[1] * s];
    const pieces = [];
    for (let pos = segLo + 5, k = 0; pos < segHi - 5 && k < 6; k++) {
      const r = ray(W, at(pos), ax);
      if (!isFinite(r.span) || r.span < 30) return null;
      pieces.push(r);
      pos = Math.max(s0(r.A), s0(r.B)) + r.hi.half + 5;
    }
    if (!pieces.length) return null;
    const make = (withCols) => {
      const sup = [];
      for (const r of pieces) {
        const A = R(r.A), B = R(r.B);
        // TK-604: apkrova – siena ir jos nešama perdanga (+ žemesnio aukšto perdanga), ne „perdangos sija × 1,15“; plienas – steel (S355)
        const wl = transferLoad(p, li, wall, A, B), brg = ((RU().beam || {}).bearingCm || 20) / 2;
        if (!withCols) {
          const sec = pickBeamRow(r.span + 2 * brg, wl);
          if (!sec) return null;
          sup.push({ id: nid('s'), kind: 'beam', level: below, a: A, b: B, mat: sec.mat, product: sec.id, slab: 'wall', clear: Math.round(r.span), wl });
          continue;
        }
        // K3: kolonos – tik ties sienomis / pertvaromis žemesniame aukšte (colPlaces), ne laisvame gyvenamojo kambario plote
        const spans = BEAMS().filter((x) => x.mat === 'steel' && x.maxSpanCm >= ((pickSec('steel', 450) || {}).maxSpanCm || 450)).map((x) => x.maxSpanCm).sort((x, y) => x - y);
        let P = null;
        for (const ms of spans) { P = colPlaces(p, below, A, B, r.span, ms); if (P && P.length) break; }
        if (!P || !P.length) return null;
        const n = P.length, Lb = G.dist(A, B), ub = unit(A, B), off = (Lb - r.span) / 2, sOf = (xy) => (xy[0] - A[0]) * ub[0] + (xy[1] - A[1]) * ub[1];
        const ss = [off].concat(P.map(sOf), [off + r.span]), maxSeg = Math.max(...ss.slice(1).map((v, i) => v - ss[i]));
        const sec = pickBeamRow(maxSeg + brg, wl); // kraštinis tarpatramis: nuo atramos centro iki kolonos centro
        if (!sec) return null;
        const id = nid('s');
        sup.push({ id, kind: 'beam', level: below, a: A, b: B, mat: sec.mat, product: sec.id, slab: 'wall', clear: Math.round(r.span), cols: n, wl });
        for (const xy of P) {
          sup.push({ id: nid('k'), kind: 'column', level: below, x: xy[0], y: xy[1], product: 'SHS100', beam: id });
          lv.filter((l) => l < below).forEach((l) => { if (N.levelPolys(p, l).some((pp) => G.inPoly(xy, pp)) && !N.bearingWalls(p, l).some((w) => G.proj(w.a, w.b, xy).d <= (w.t || 20) / 2 + 5) && !colAt(p, l, xy, sup)) sup.push({ id: nid('k'), kind: 'column', level: l, x: xy[0], y: xy[1], product: 'SHS100', under: id }); });
        }
      }
      return sup;
    };
    for (const wc of [false, true]) { const sup = make(wc); const ok = sup && accept({ supports: sup }); if (ok) return { k: wc ? 'col' : 'beam', ops: ok }; }
    return null;
  }
  /** Generatoriui: kol yra laukų virš ribos – taikomas pirmas tinkamas pasiūlymas (a → b → c). Grąžina pritaikytų sąrašą. */
  function autoSupport(p, max = 8) {
    const done = [];
    for (let i = 0; i < max; i++) {
      p._rev = (p._rev || 0) + 1;
      const F = findings(p).filter((f) => f.bay); // T44: storio radinys – be lauko ir pasiūlymų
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
    // V2-E5: viršutinio aukšto laikančios sienos be atramos apačioje (str-offset)
    for (let i = 0; i < max; i++) {
      p._rev = (p._rev || 0) + 1;
      const F = (N.Struct ? N.Struct.check(light(p)) : []).filter((f) => f.code === 'str-offset');
      let ok = false;
      for (const f of F) {
        const pr = offsetFix(p, f);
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

  /** V2-E5: sija, kurios profilio tipinis tarpatramis mažesnis už jos tarpatramį (tarp atramų ar kolonų) – pvz., naudotojas pakeitė profilį. */
  function beamFindings(p) {
    return allBeams(p).map((b) => {
      const R = beamRow(b), nc = allCols(p).filter((c) => c.beam === b.id).length, span = (b.clear || G.dist(b.a, b.b)) / (nc + 1);
      if (b.wl && secOf(b.product)) { // TK-604: perduodančioji sija – pagal apkrovą (Wpl, Iy, steel.fy)
        const Lc = span + ((nc ? 1 : 2) * ((RU().beam || {}).bearingCm || 20)) / 2, P = secOf(b.product), nd = steelNeed(Lc, b.wl, P);
        if (steelFits(Lc, b.wl, P)) return null;
        const n = allBeams(p).indexOf(b) + 1;
        return { severity: 'įspėjimas', code: 'str-beam', str: true, level: b.level, roomId: null,
          title: t('Sijos S-{n} profilis per silpnas – patikrinti konstruktoriui', { n }),
          text: t('{s} (perduodančioji, po siena): L = {l} m, gk = {g}, qk = {q} kN/m, M_Ed = {M} kNm – Wreq {W} cm³ (profilio {Wp}), Ireq {I} cm⁴ (profilio {Ip}; {st}, L/{d}; prielaida – tikslina konstruktorius).', { s: t(R.name), l: f2(Lc / 100), g: f1(nd.gk), q: f1(nd.qk), M: f1(nd.M), W: Math.round(nd.Wreq), Wp: Math.round(P.Wpl), I: Math.round(nd.Ireq), Ip: Math.round(P.Iy), st: STL().grade, d: STL().deflL }),
          fix: t('Patikrinti konstruktoriui') + ': ' + t('pažymėkite siją plane ar 3D ir parinkite stipresnį profilį arba pridėkite koloną.'),
          val: Math.round(nd.M) + ' kNm', lim: '≤ ' + f1((P.Wpl * STL().fy) / STL().gM0 / 1e3) + ' kNm', at: [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], els: [{ k: 'seg', li: b.level, a: b.a, b: b.b, t: (R.bMm || 200) / 10 }] };
      }
      const need = (b.slab === 'wall' ? span * 1.15 : span) * tribK(b.trib); // TK-602: krovinio plotis > 5 m
      if (!R.maxSpanCm || need <= R.maxSpanCm + 0.5) return null;
      const n = allBeams(p).indexOf(b) + 1;
      return { severity: 'įspėjimas', code: 'str-beam', str: true, level: b.level, roomId: null,
        title: t('Sijos S-{n} profilis per silpnas – patikrinti konstruktoriui', { n }),
        text: t('{s}: tarpatramis ~{l} m, o profilio tipinis tarpatramis – iki {m} m ({src}).', { s: t(R.name), l: f1(span / 100), m: f1(R.maxSpanCm / 100), src: vis(R.src).split(':')[0] }),
        fix: t('Patikrinti konstruktoriui') + ': ' + t('pažymėkite siją plane ar 3D ir parinkite stipresnį profilį arba pridėkite koloną.'),
        val: f1(span / 100) + ' m', lim: '≤ ' + f1(R.maxSpanCm / 100) + ' m', at: [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], els: [{ k: 'seg', li: b.level, a: b.a, b: b.b, t: (R.bMm || 200) / 10 }] };
    }).filter(Boolean);
  }

  /* ---------- Perdangos kaip objektai (ARCHITEKTURA-v2 „Perdanga“): D.slabs ---------- */
  /** Visos perdangos su kiekiais ir tarpatramio būsena:
   *  [{ id, kind: 'mid'|'top'|'roof'|'part', li (aukštas, virš kurio), code (PER-01|PER-02), area m² (iki sienų ašių, core/areas.js),
   *     tMm (konstrukcinis storis), concrete m³, rebarKg, timberM3, maxSpan cm, limit cm, ok, bays }].
   *  mid – tarpaukštinė (plotas – aukštesnio aukšto, kaip iki šiol sąmatoje; „virš rūsio“ – rūsio plotas);
   *  top – viršutinio aukšto lubų perdanga po šlaitiniu stogu (be pastogės); roof – plokščio stogo g/b plokštė (visada PER-01);
   *  part – žemesnio aukšto dalis, virš kurios nėra aukštesnio aukšto (atvira dalis, priestatas). Pastogės lubos (sąvaržos) – stogo kainoje.
   *  Kiekių koeficientai – lentelė slab.qty (lt-konstrukcijos.json, TODO-patikrinti). */
  const QF = () => ((RU().slab || {}).qty || {});
  function slabsD(p) {
    const lv = lvls(p), att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    const rt = (N.ROOF_TYPES || {})[(p.roof || {}).type] || {};
    const type = (p.exterior && p.exterior.slabType) || 'PER-01', fin = (RU().slab || {}).finishMm || 80;
    const A = (i) => (N.Core.areas && N.Core.areas.levelArea ? N.Core.areas.levelArea(p, i).axis : N.levelPolys(p, i).reduce((s, q) => s + G.absArea(q), 0) / 1e4);
    const ground = lv.filter((i) => i >= 0);
    const out = [];
    // cover: 'flat' – virš perdangos plokščias stogas ar terasa (monolitinė g/b plokštė PER-01), 'pitched' – šlaitinis stogas (lubų perdanga)
    const push = (kind, li, code, area, cover) => {
      if (!(area > 0.05)) return;
      const L = N.getLevel(p, kind === 'mid' ? li + 1 : li) || N.getLevel(p, li) || { slab: 30 };
      const Lb = N.getLevel(p, li) || L;
      const mono = kind === 'roof' || cover === 'flat';
      const tMm = Math.max(0, (Lb.slab || 30) * 10 - fin), q = QF()[mono ? 'roof' : code] || {};
      const concrete = code === 'PER-01' ? area * (tMm / 1000) * (q.solid != null ? q.solid : 1) : 0;
      out.push({ id: 'slab:' + kind + ':' + li + (cover ? ':' + cover : ''), kind, li, code, area, cover: cover || (kind === 'roof' ? 'flat' : kind === 'top' ? 'pitched' : null), mono, tMm, concrete, rebarKg: code === 'PER-01' ? (q.rebarKgM2 ? area * q.rebarKgM2 : concrete * (q.rebarKgM3 || 0)) : 0, timberM3: code === 'PER-02' || code === 'PER-03' ? area * (q.timberM3M2 || 0) : 0 });
    };
    // T48 (TIKSLUMAS): laiptų anga perdangoje virš aukšto i − 1 (laiptai aukšte i − 1, centras aukšto i patalpoje, anga w × d – kaip core/areas.js)
    const hole = (i) => p.items.filter((it) => (it.level || 0) === i - 1 && (N.ITEMS[it.cat] || {}).stairs && N.levelPolys(p, i).some((P) => G.inPoly([it.x, it.y], P)))
      .reduce((s, it) => { const dm = N.itemDims(it); return s + (dm.w * dm.d) / 1e4; }, 0);
    const pushMid = (li, a, h) => { push('mid', li, type, Math.max(0, a - h)); const d = out[out.length - 1]; if (d && d.kind === 'mid' && d.li === li) { d.hole = h; d.gross = a; } };
    // atskiri stogai (N.RoofGeo.parts – pvz., garažo dvišlaitis): jų patalpų plotas skiriamas pagal stogo tipą
    const RP = N.RoofGeo && N.RoofGeo.parts ? N.RoofGeo.parts(p) : [];
    const rtOf = (R) => (N.ROOF_TYPES || {})[(R || {}).type] || {};
    const partArea = (li, flat, minus) => RP.filter((q) => q.level === li && !!rtOf(q.R).flat === flat).reduce((s, q) => s + (minus && minus.length
      ? N.coverRects(q.rooms.map((r) => r.pts), minus).reduce((a, r) => a + (r[2] - r[0]) * (r[3] - r[1]), 0) / 1e4
      : q.rooms.reduce((a, r) => a + G.absArea(r.pts), 0) / 1e4), 0);
    ground.forEach((i) => { if (i > 0) pushMid(i - 1, A(i), hole(i)); });
    if (ground.length && lv.includes(-1)) pushMid(-1, A(-1), hole(0));
    lv.filter((li) => li >= 0 && !(att && att.li === li)).forEach((li) => {
      if (lv.includes(li + 1)) {
        // žemesnio aukšto dalis be aukštesnio aukšto: po atskiru šlaitiniu stogu – lubų perdanga (projekto tipas), kita (atvira dalis –
        // plokščias stogas ar terasa, N.RoofGeo.exposed; plokščias atskiras stogas) – monolitinė g/b plokštė PER-01
        // TK-310 / TK-702 (TIKSLUMAS): neuždengtas aukštesniu aukštu plotas (ašimis), ne plotų skirtumas – kai aukštesnis aukštas išsikiša
        // (konsolė), skirtumas A(li) − A(li + 1) sumažina perdangą per konsolės plotą (du-aukstai-poslinkis: 14 vietoj 28 m²)
        const unc = N.coverRects(N.levelPolys(p, li), N.levelPolys(p, li + 1)).reduce((s2, r) => s2 + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
        const tot = unc > 1 ? unc : 0;
        const pit = Math.min(tot, partArea(li, false, N.levelPolys(p, li + 1)));
        push('part', li, type, pit, 'pitched');
        push('part', li, 'PER-01', tot - pit, 'flat');
      } else {
        // viršutinis aukštas: pagrindinis stogas ir atskiri stogai (šlaitiniai – lubų perdanga, plokšti – g/b plokštė)
        // E13b: tuštuma (p-erdves.js) – ne perdanga po ja (A be jos), bet lubos virš jos yra (dvigubo aukščio erdvės lubos)
        const vA = p.rooms.filter((r) => r.level === li && N.isVoid && N.isVoid(r) && r.pts.length >= 3).reduce((s, r) => s + G.absArea(r.pts), 0) / 1e4;
        const fl = partArea(li, true), pi = partArea(li, false), main = Math.max(0, A(li) + vA - fl - pi);
        push('roof', li, 'PER-01', (rt.flat ? main : 0) + fl);
        push('top', li, ceilTimber(p, li) ? 'PER-03' : type, (rt.flat ? 0 : main) + pi);
      }
    });
    // tarpatramio būsena: laukai virš ribos (bays) tai pačiai perdangai (aukštas li; tarpaukštinė, lubų ar plokščio stogo)
    const SL = slabs(p), TH = thinSlabs(p);
    out.forEach((d) => {
      const sl = SL.find((x) => x.li === d.li && (d.kind === 'part' ? x.kind === 'mid' : x.kind === d.kind)) || (d.kind !== 'part' && d.kind !== 'mid' ? SL.find((x) => x.li === d.li && x.kind !== 'mid') : null);
      if (!sl && TH.some((x) => x.li === d.li && (d.kind === 'part' ? x.kind === 'mid' : x.kind === d.kind))) { d.ok = false; d.thin = true; d.bays = 0; return; } // T44: plonesnė už lentelės minimumą
      if (!sl) { d.ok = true; d.bays = 0; return; }
      const R = slabBays(p, sl);
      Object.assign(d, { limit: sl.row.maxSpanCm, maxSpan: Math.round(R.max), bays: R.bays.length, ok: !R.bays.length, row: sl.row.name });
    });
    return out;
  }
  const dmemo = new WeakMap();
  /** D.slabs (talpykla pagal projektą ir _rev). */
  function derive(p) {
    const m = dmemo.get(p);
    if (m && m.rev === (p._rev || 0)) return m.v;
    const v = { slabs: slabsD(p), supports: (p.supports || []).slice() };
    dmemo.set(p, { rev: p._rev || 0, v });
    return v;
  }
  /** Perdangų sąmatos eilutės (core/takeoff.js shell kviečia su savo add ir B). Tarpaukštinės ir „virš rūsio“ – kaip iki V2-E5
   *  (tas pats kodas, kiekis, pavadinimas, sub ir pagrindimas); naujos – viršutinio aukšto lubos, plokščio stogo plokštė, atviros dalys. */
  function slabLines(p, add, B) {
    const nf = (v, d = 2) => N.fmtN(v, d);
    slabsD(p).forEach((d) => {
      const nmT = (N.SLABS || {})[d.code] || 'Perdanga', lvN = N.levelName(d.li), q = +d.area.toFixed(1);
      const extra = (d.code === 'PER-01' ? `; betonas ~${nf(d.concrete, 1)} m³, armatūra ~${nf(d.rebarKg, 0)} kg` : d.timberM3 ? `; mediena ~${nf(d.timberM3, 2)} m³` : '') + ` (${Math.round(d.tMm)} mm)`;
      const hT = d.hole > 0 ? `${nf(d.gross)} m² − laiptų anga ${nf(d.hole)} m² = ${nf(d.area)} m²` : `${nf(d.area)} m²`; // T48
      if (d.kind === 'mid' && d.li >= 0) add('shell', d.code, q, { sub: 'slab:' + (d.li + 1), level: d.li + 1, name: nmT + ' po ' + N.levelName(d.li + 1).toLowerCase(), b: B(`${N.levelName(d.li + 1)} – plotas iki sienų ašių ${hT}`, [{ k: 'level', li: d.li + 1 }]) });
      else if (d.kind === 'mid') add('found', d.code, q, { name: 'Perdanga virš rūsio', level: d.li, b: B(`rūsio plotas iki sienų ašių ${hT}`, [{ k: 'level', li: d.li }]) });
      else if (d.kind === 'top') add('shell', d.code, q, { sub: 'shell:' + d.li, level: d.li, name: (d.code === 'PER-03' ? t('Medinės lubų sijos su šiltinimu') : nmT) + ' – lubos virš ' + lvGen(d.li) + ' (po stogu)', b: B(`viršutinio aukšto lubų perdanga (pjūviai, mazgas M-6): ${lvN} – plotas iki sienų ašių ${nf(d.area)} m²${extra}`, [{ k: 'level', li: d.li }]) });
      else if (d.kind === 'roof') add('shell', d.code, q, { sub: 'shell:' + d.li, level: d.li, tag: 'mono', name: 'Gelžbetoninė perdanga – plokščio stogo plokštė virš ' + lvGen(d.li), b: B(`plokščio stogo g/b plokštė (stogo sluoksniai – stogo eilutėse): ${lvN} – plotas iki sienų ašių ${nf(d.area)} m²${extra}`, [{ k: 'level', li: d.li }]) });
      else add('shell', d.code, q, { sub: 'shell:' + d.li, level: d.li, tag: d.mono ? 'mono' : undefined, name: (d.mono ? 'Gelžbetoninė perdanga' : nmT) + ' – ' + lvGen(d.li) + ' dalis be aukštesnio aukšto' + (d.cover === 'flat' ? ' (po plokščiu stogu ar terasa)' : ' (po šlaitiniu stogu)'), b: B(`${lvN} plotas iki sienų ašių ${nf(d.area + (N.Core.areas ? N.Core.areas.levelArea(p, d.li + 1).axis : 0))} m² − ${N.levelName(d.li + 1).toLowerCase()} plotas = ${nf(d.area)} m² (virš šios dalies – stogas ar terasa)${extra}`, [{ k: 'level', li: d.li }]) });
    });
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
      // TK-603: kolonos parenkamos pagal apkrovą (colLoads); eilutė – aukštui ir profiliui, kaina × masės santykis su □100×100×5 (kaip SIJ)
      const by = {}, CL = colLoads(p), base = (((RU().column || {}).rows || [])[0] || {}).kgm || 14.7;
      cols.forEach((c) => { const r = colRow(c, p), k = c.level + '|' + r.id; (by[k] = by[k] || { li: c.level, r, cs: [] }).cs.push(c); });
      Object.values(by).sort((x, y) => x.li - y.li || (x.r.A || 0) - (y.r.A || 0)).forEach(({ li, r, cs }) => {
        const mult = +((r.kgm || base) / base).toFixed(3), Nmax = Math.max(...cs.map((c) => (CL.get(c.id) || {}).N || 0)), cap = Math.min(...cs.map((c) => ((CL.get(c.id) || {}).cap || {}).N || 0));
        const sh = t(r.name).replace(/^Plieninė kolona | su padu ir inkarais$/g, '');
        add('shell', r.price || 'KOL-01', cs.length, { mult, level: li, sub: 'shell:' + li, name: t('Kolonos – {lv}', { lv: N.levelName(li) }) + (r.id !== ((RU().column || {}).rows || [{}])[0].id ? ' ' + sh : ''),
          b: B(t('{n} kolonos {s} (po sija ar žemesnio aukšto kolona); apkrova N_Ed iki {N} kN {rel} N_b,Rd {c} kN ({st}, klupumo ilgis {l} m; prielaida – tikslina konstruktorius){m}', { n: cs.length, s: t(r.name), N: Math.round(Nmax), rel: Nmax <= cap + 0.5 ? '≤' : '>', c: Math.round(cap), st: STL().grade, l: f2(storeyCm(p, li) / 100), m: mult !== 1 ? t('; kaina × {k} pagal masę {kg} kg/m', { k: N.fmtN(mult, 3), kg: f1(r.kgm) }) : '' }), cs.map((c) => ({ k: 'pt', li, x: c.x, y: c.y }))) });
      });
      // V2-E5: padinis pamatas – atskira eilutė tik po apatinėmis kolonomis (virš kitos kolonos stovinti kolona pamato neturi)
      const P = pads(p);
      if (P.length) {
        const R0 = colRow(P[0].col), fp = R0.padPrice || 'KOL-02';
        add('found', fp, P.length, { name: t('Padiniai pamatai po kolonomis ({s} cm)', { s: R0.padCm + '×' + R0.padCm + '×' + R0.padDepthCm }), b: B(t('{n} padiniai pamatai – po kiekviena apatine kolona (virš kitos kolonos stovinčioms – nėra)', { n: P.length }), P.map((q) => ({ k: 'pt', li: q.level, x: q.x, y: q.y }))) });
      }
    }
  }

  N.Core.Structure = { colPlaces, strictCols, ceilTimber, bigOpenings, lintelLines, colLoads, lineLoad, transferLoad, steelNeed, spanAt, manualBeam, manualColumn, pads, refitBeam, beamLine, beamFindings, offsetFix, derive, slabsD, slabLines, setBearing, keysOf, slabs, thinSlabs, supports, bays, findings, proposals, firstProposal, applyOps, auto: autoSupport, autoSupport, estLines, slabRow, beamRow, colRow, beamsOf, colsOf, allBeams, allCols, ray };
})();
