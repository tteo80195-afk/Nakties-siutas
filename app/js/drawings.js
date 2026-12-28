/* Namo konfigūratorius — darbo brėžiniai: fasadai, pjūviai, planai su matmenimis.
   Visi brėžiniai sudaromi iš bendro primityvų sąrašo (cm, y aukštyn), kurį naudoja
   SVG (ekranas, PNG, PDF) ir DXF eksportas. */
(function () {
  const N = window.N;
  const G = N.G;
  const DR = (N.Drawings = {});
  const TER = -45; // žemės paviršius (cm), kaip 3D vaizde

  /* ================= Pagalbinės ================= */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r2 = (v) => Math.round(v * 100) / 100;
  const mmTxt = (cm) => String(Math.round(cm * 10));
  const lvTxt = (cm) => {
    if (Math.abs(cm) < 0.5) return '±0,000';
    return (cm > 0 ? '+' : '−') + (Math.abs(cm) / 100).toFixed(3).replace('.', ',');
  };
  const hex = (c) => {
    const s = String(c || '#888').replace('#', '');
    const f = s.length === 3 ? s.split('').map((x) => x + x).join('') : s.padEnd(6, '0');
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
  };
  const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (c, t, to = '#ffffff') => { const a = hex(c), b = hex(to); return toHex(a.map((v, i) => v + (b[i] - v) * t)); };
  const lum = (c) => { const a = hex(c); return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255; };
  const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];

  const LVL = (p, idx) => N.getLevel(p, idx) || { idx, height: 280, slab: 30 };
  const zOf = (p, idx) => N.levelZ(p, idx);
  const levelsWithRooms = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
  const roomsAt = (p, li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
  const isStairs = (it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs;
  const itemFoot = (it) => { const d = N.itemDims(it); return G.itemPts(it, d.w, d.d); };

  /* Projekcijos: h – horizontali ašis brėžinyje, d – gylis (didesnis = arčiau žiūrovo). */
  const PROJ = {
    S: { h: (x, y) => x, d: (x, y) => y, v: [0, 1], name: 'Pietų fasadas', short: 'P' },
    N: { h: (x, y) => -x, d: (x, y) => -y, v: [0, -1], name: 'Šiaurės fasadas', short: 'Š' },
    E: { h: (x, y) => -y, d: (x, y) => x, v: [1, 0], name: 'Rytų fasadas', short: 'R' },
    W: { h: (x, y) => y, d: (x, y) => -x, v: [-1, 0], name: 'Vakarų fasadas', short: 'V' },
  };
  DR.SIDES = ['S', 'E', 'N', 'W'];
  DR.sideName = (s) => PROJ[s].name;

  /* Linijų storiai popieriuje (mm) ir teksto aukščiai */
  const LW = { cut: 0.5, view: 0.25, thin: 0.13, dim: 0.18, hid: 0.18, gr: 0.7, cover: 0.35, axis: 0.13 };
  const TXT = { s: 2.0, m: 2.5, l: 3.5, xl: 5 };

  /* ================= Primityvai ================= */
  // {t:'pl', pts:[[x,y]], c:uždaras, st, f:užpildas, L:sluoksnis, op:permatomumas, col}
  // {t:'tx', x, y, s, h(mm popieriuje), a:'start'|'middle'|'end', rot, b, L, col}
  class Out {
    constructor(S) { this.S = S; this.a = []; }
    u(mm) { return (mm * this.S) / 10; } // popieriaus mm → cm brėžinyje
    pl(pts, st = 'view', o = {}) { if (pts.length >= 2) this.a.push(Object.assign({ t: 'pl', pts, c: true, st, L: '0' }, o)); return this; }
    ln(a, b, st = 'view', o = {}) { return this.pl([a, b], st, Object.assign({ c: false }, o)); }
    tx(x, y, s, o = {}) { this.a.push(Object.assign({ t: 'tx', x, y, s: String(s), h: TXT.m, a: 'middle', rot: 0, L: 'TEKSTAS' }, o)); return this; }
    rect(x0, y0, x1, y1, st, o) { return this.pl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], st, o); }
    bbox(onlyGeo) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const e of this.a) {
        if (e.t === 'pl') for (const q of e.pts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
        else if (!onlyGeo) {
          const w = this.u(e.h) * 0.6 * e.s.length, hh = this.u(e.h);
          const vert = Math.abs(Math.abs(e.rot) - 90) < 1;
          const ex = vert ? hh : w, ey = vert ? w : hh;
          x0 = Math.min(x0, e.x - ex); x1 = Math.max(x1, e.x + ex); y0 = Math.min(y0, e.y - ey); y1 = Math.max(y1, e.y + ey);
        }
      }
      if (x0 === Infinity) return { x0: 0, y0: 0, x1: 100, y1: 100, w: 100, h: 100 };
      return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
    }
  }

  /* Matmenų grandinė. dir 'h': linija horizontali ties y=at, žymės x; 'v': vertikali ties x=at, žymės y.
     from – iš kur traukiamos iškėlimo linijos (kita koordinatė), side – teksto pusė (+1/-1). */
  /** Ar grandinės tekstai netelpa dviejose eilutėse (tada geriau rodyti mažiau matmenų). */
  function chainCrowded(out, ticks, h) {
    const t = [...new Set(ticks.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
    const tk = [];
    t.forEach((v) => { if (!tk.length || v - tk[tk.length - 1] > 0.6) tk.push(v); });
    const rowEnd = [-Infinity, -Infinity], sp = out.u(0.6);
    for (let i = 1; i < tk.length; i++) {
      const len = tk[i] - tk[i - 1], tw = out.u(h || TXT.s) * 0.58 * mmTxt(len).length, pos = (tk[i] + tk[i - 1]) / 2;
      const r = rowEnd.findIndex((e) => pos - tw / 2 >= e + sp);
      if (r < 0) return true;
      rowEnd[r] = pos + tw / 2;
    }
    return false;
  }
  function chain(out, ticks, o) {
    const t = [...new Set(ticks.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
    const tk = [];
    t.forEach((v) => { if (!tk.length || v - tk[tk.length - 1] > 0.6) tk.push(v); });
    if (tk.length < 2) return;
    const L = 'MATMENYS', side = o.side || 1, at = o.at;
    const ext = out.u(2), tl = out.u(1.3), gap = out.u(1);
    const P = (a, b) => (o.dir === 'h' ? [a, b] : [b, a]);
    // DXF gauna tikrus DIMENSION objektus (prim. dim), todėl linijos ir tekstai DXF praleidžiami
    out.ln(P(tk[0] - ext, at), P(tk[tk.length - 1] + ext, at), 'dim', { L, noDxf: true });
    const rowEnd = [-Infinity, -Infinity], f0 = o.from != null ? o.from : at;
    tk.forEach((v, i) => {
      if (o.from != null) out.ln(P(v, o.from), P(v, at + side * out.u(1.5)), 'dim', { L, noDxf: true });
      out.ln(P(v - tl / 2, at - tl / 2), P(v + tl / 2, at + tl / 2), 'dimk', { L, noDxf: true });
      if (i === 0) return;
      const a = tk[i - 1], len = v - a, s = mmTxt(len);
      const tw = out.u(o.h || TXT.s) * 0.58 * s.length;
      const sp = out.u(0.6);
      let pos = (a + v) / 2;
      // netelpantis kraštinis tekstas – už grandinės galo
      if (tw + sp > len && tk.length > 2 && i === 1) pos = a - tw / 2 - out.u(1.2);
      else if (tw + sp > len && tk.length > 2 && i === tk.length - 1) pos = v + tw / 2 + out.u(1.2);
      // pirmoji eilutė, kurioje tekstas nesikerta su ankstesniu; kitaip – ta, kurioje persidengimas mažiausias
      let bump = rowEnd.findIndex((e) => pos - tw / 2 >= e + sp);
      if (bump < 0) bump = rowEnd[0] <= rowEnd[1] ? 0 : 1;
      const off = side * (gap + bump * out.u(3)) + (side < 0 ? -out.u(o.h || TXT.s) * 0.8 : 0);
      rowEnd[bump] = pos + tw / 2;
      const halo = pos < a || pos > v;
      const th = out.u(o.h || TXT.s);
      if (o.dir === 'h') out.tx(pos, at + off, s, { h: o.h || TXT.s, L, halo, noDxf: true });
      else out.tx(at - off, pos, s, { h: o.h || TXT.s, rot: 90, L, halo, noDxf: true });
      // taškai: 2 iškėlimo pradžios, 2 matmens linijos galai, teksto vidurys
      const tp = o.dir === 'h' ? [pos, at + off + th * 0.36] : [at - off - th * 0.36, pos];
      out.pl([P(a, f0), P(v, f0), P(a, at), P(v, at), tp], 'none', { c: false, L, dxfOnly: true, dim: { h: o.h || TXT.s, dir: o.dir, side, ext: o.from != null } });
    });
  }

  /* Aukščio žymė (trikampis + tekstas). */
  function levelMark(out, x, z, label, right = true, note) {
    const s = out.u(1.6);
    out.pl([[x - s, z + s * 1.2], [x + s, z + s * 1.2], [x, z]], 'thin', { f: '#111', L: 'MATMENYS' });
    out.ln([x - s * 2, z], [x + (right ? out.u(16) : -out.u(16)), z], 'dim', { L: 'MATMENYS' });
    out.tx(x + (right ? s * 1.6 : -s * 1.6), z + out.u(0.7), label, { h: TXT.s, a: right ? 'start' : 'end', L: 'MATMENYS', b: true });
    if (note) out.tx(x + (right ? s * 1.6 + out.u(11) : -s * 1.6 - out.u(11)), z + out.u(0.7), note, { h: 1.8, a: right ? 'start' : 'end', L: 'MATMENYS', col: '#5d6573' });
  }

  /** Aukščio žymos: ±0,000 svarbiausia; jei žymos per arti – antra kolona dešiniau, kitaip praleidžiama. */
  function placeMarks(out, marks, x) {
    const cols = [[], []];
    const order = marks.slice().sort((a, b) => (Math.abs(a.z) < 0.5 ? -1 : 0) - (Math.abs(b.z) < 0.5 ? -1 : 0) || a.z - b.z);
    order.forEach((m) => {
      for (let c = 0; c < 2; c++) {
        if (cols[c].some((z) => Math.abs(z - m.z) < out.u(3.2))) continue;
        cols[c].push(m.z);
        levelMark(out, x + c * out.u(34), m.z, lvTxt(m.z), true, m.t);
        return;
      }
    });
  }

  /* ================= 3D paviršių modelis ================= */
  function newell(P) {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }
  const cen3 = (P) => P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length, s[2] + q[2] / P.length], [0, 0, 0]);

  function facadeMat(p, li) {
    const id = li >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    return N.MAT[id] || { color: '#eeeeee', tex: 'plaster', name: '' };
  }
  let COLOR = false; // „Spalvoti fasadai“: tikros medžiagų spalvos, ryškesni raštai ir 45° šešėliai
  function facFill(m) {
    const base = COLOR ? m.color : mix(m.color, lum(m.color) < 0.35 ? 0.15 : 0.08);
    const pat = { brick: 'brick', sidingH: 'sidH', sidingV: 'sidV', panel: 'panel', stone: 'stone', wood: 'sidH', block: 'brick' }[m.tex] || (COLOR && m.tex === 'plaster' ? 'plaster' : COLOR && m.tex === 'concrete' ? 'conc' : undefined);
    return { f: base, pat };
  }
  function roofFill(id) {
    const m = N.MAT[id] || { color: '#3b3f45', tex: 'rooftile' };
    return { f: COLOR ? m.color : mix(m.color, lum(m.color) < 0.25 ? 0.22 : 0.08), pat: m.tex === 'rooftile' ? 'tile' : m.tex === 'seam' ? 'seam' : null };
  }

  /* Išorės kontūrų briaunos su išoriniu poslinkiu t/2. */
  function outerEdges(p, li) {
    const g = N.levelGeom(p, li);
    const t = p.settings.extWall;
    const rooms = g.rooms;
    const inRoom = (pt) => rooms.some((r) => G.inPoly(pt, r.pts));
    const res = [];
    for (const loop of g.loops) {
      const n = loop.length;
      const E = [];
      for (let i = 0; i < n; i++) {
        const a = loop[i], b = loop[(i + 1) % n];
        const L = G.dist(a, b);
        if (L < 0.5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        const nn = [-u[1], u[0]];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const o = inRoom([mid[0] + nn[0] * 12, mid[1] + nn[1] * 12]) ? [-nn[0], -nn[1]] : nn;
        E.push({ a, b, u, o, L });
      }
      const m = E.length;
      const off = (e) => [e.a[0] + e.o[0] * t / 2, e.a[1] + e.o[1] * t / 2];
      const isect = (p1, d1, p2, d2) => {
        const den = d1[0] * d2[1] - d1[1] * d2[0];
        if (Math.abs(den) < 1e-6) return null;
        const s = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
        return [p1[0] + d1[0] * s, p1[1] + d1[1] * s];
      };
      const V = E.map((e, i) => {
        const pv = E[(i - 1 + m) % m];
        const q = isect(off(pv), pv.u, off(e), e.u);
        return q || off(e);
      });
      E.forEach((e, i) => res.push(Object.assign(e, { a2: V[i], b2: V[(i + 1) % m], li })));
    }
    return res;
  }

  /** Išorinių kontūrų poslinkiai: kiekvienam kontūrui – daugiakampiai, pastumti per d (cm, + į lauką). */
  function loopOffsets(p, li, ds) {
    const g = N.levelGeom(p, li);
    const inRoom = (pt) => g.rooms.some((r) => G.inPoly(pt, r.pts));
    const isect = (p1, d1, p2, d2) => {
      const den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 1e-6) return null;
      const s = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
      return [p1[0] + d1[0] * s, p1[1] + d1[1] * s];
    };
    return g.loops.map((loop) => {
      const E = [];
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i], b = loop[(i + 1) % loop.length];
        const L = G.dist(a, b);
        if (L < 0.5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        E.push({ a, u, o: inRoom([mid[0] + nn[0] * 12, mid[1] + nn[1] * 12]) ? [-nn[0], -nn[1]] : nn });
      }
      return ds.map((d) => E.map((e, i) => {
        const pv = E[(i - 1 + E.length) % E.length];
        const op = (x) => [x.a[0] + x.o[0] * d, x.a[1] + x.o[1] * d];
        return isect(op(pv), pv.u, op(e), e.u) || op(e);
      }));
    });
  }

  /* Langai/durys ant briaunos */
  function openingsOnEdge(p, li, e) {
    const g = N.levelGeom(p, li);
    const out = [];
    for (const at of g.openings) {
      if (!at.wall || !at.wall.ext) continue;
      const fr = N.openingFrame(at);
      const pr = G.proj(e.a, e.b, fr.c);
      if (pr.d > 2 || pr.t < -0.01 || pr.t > 1.01) continue;
      out.push({ at, o: at.o, s: pr.t * e.L });
    }
    return out;
  }

  /* Visi išoriniai paviršiai (fasadas, cokolis, parapetai, stogas, angos). */
  function exteriorFaces(p) {
    const F = [];
    const S = p.settings;
    const levels = levelsWithRooms(p);
    if (!levels.length) return { faces: F, slabs: [], levels };
    const top = N.topLevel(p);
    const R = p.roof || {};
    const rtype = N.ROOF_TYPES[R.type] ? R.type : 'gable';
    const rdef = N.ROOF_TYPES[rtype];
    const terr = R.exposed === 'terrace';
    const frameCol = p.exterior.frame || '#2f3338';
    const vface = (a2, b2, z0, z1, o, extra) => {
      const P = [[a2[0], a2[1], z0], [b2[0], b2[1], z0], [b2[0], b2[1], z1], [a2[0], a2[1], z1]];
      return Object.assign({ P, n: [o[0], o[1], 0], kind: 'wall', st: 'view', L: 'FASADAI' }, extra);
    };
    for (const li of levels) {
      const Lv = LVL(p, li);
      const z0 = zOf(p, li);
      const fm = facFill(facadeMat(p, li));
      const above = li < top ? N.levelPolys(p, li + 1) : [];
      for (const e of outerEdges(p, li)) {
        const zTop = z0 + Lv.height + Lv.slab;
        const AKe = N.Attic && N.Attic.info(p);
        if (AKe && AKe.li === li) {
          // pastogė: fasadas tik iki stogo apačios (frontonai – iki h, aukščiau – stogo frontonas)
          const L2 = G.dist(e.a2, e.b2), pr = N.Attic.wallProfile(p, e.a2, e.b2, 0, zTop - z0, 0, L2, 'under');
          const P = [[e.a2[0], e.a2[1], z0], [e.b2[0], e.b2[1], z0]].concat(pr.slice().reverse().map((q) => [e.a2[0] + e.u[0] * q.s, e.a2[1] + e.u[1] * q.s, z0 + q.top]));
          F.push({ P, n: [e.o[0], e.o[1], 0], kind: 'wall', st: 'view', L: 'FASADAI', f: fm.f, pat: fm.pat, li, base: false });
        } else {
          // Modulis C: fasado zonos (N.Core.facade) – kraštinė dalijama pagal sienų medžiagas (akcentai), cokolis gali užeiti ant sienos
          const FZ = N.Core && N.Core.facade;
          const segs = FZ && li >= 0 ? FZ.edgeSegs(p, li, e) : [{ s0: 0, s1: e.L, mat: null, role: 'main' }];
          const PI = FZ && li === 0 ? FZ.plinthInfo(p) : null, zp = PI && PI.ext > 0 ? PI.ext : 0;
          const sA = (e.a2[0] - e.a[0]) * e.u[0] + (e.a2[1] - e.a[1]) * e.u[1], sB = (e.b2[0] - e.a[0]) * e.u[0] + (e.b2[1] - e.a[1]) * e.u[1];
          const at = (sv) => [e.a[0] + e.u[0] * sv + e.o[0] * S.extWall / 2, e.a[1] + e.u[1] * sv + e.o[1] * S.extWall / 2];
          segs.forEach((sg, k) => {
            const pa = k === 0 ? e.a2 : at(sg.s0), pb = k === segs.length - 1 ? e.b2 : at(sg.s1);
            const ff = sg.mat ? facFill(N.MAT[sg.mat] || facadeMat(p, li)) : fm;
            F.push(vface(pa, pb, z0 + zp, zTop, e.o, { f: ff.f, pat: ff.pat, li, base: li < 0, zone: sg.role, mat: sg.mat }));
            if (li === 0) {
              const P2 = FZ ? FZ.plinthInfo(p, sg.mat) : null;
              const pf = P2 && P2.mat ? facFill(N.MAT[P2.mat]) : { f: mix((P2 && P2.color) || p.exterior.plinth || '#55595f', 0.12) };
              F.push(vface(pa, pb, TER, zp, e.o, { f: pf.f, pat: pf.pat, kind: 'plinth', li, zone: 'plinth', mat: P2 ? P2.mat : null }));
            }
          });
          void sA; void sB;
        }
        // angos
        for (const op of openingsOnEdge(p, li, e)) {
          const o = op.o;
          const w = Math.min(o.w, e.L);
          const s0 = op.s - w / 2, s1 = op.s + w / 2;
          const A = [e.a2[0] + e.u[0] * (s0 + (G.dot ? 0 : 0)), e.a2[1] + e.u[1] * s0];
          // a2 yra pasislinkęs nuo a išilgai u dėl kampų; perskaičiuojame nuo a
          const base = [e.a[0] + e.o[0] * S.extWall / 2 + e.o[0] * 0.6, e.a[1] + e.o[1] * S.extWall / 2 + e.o[1] * 0.6];
          const pa = [base[0] + e.u[0] * s0, base[1] + e.u[1] * s0], pb = [base[0] + e.u[0] * s1, base[1] + e.u[1] * s1];
          const sill = Math.max(0, o.sill || 0);
          const zz0 = z0 + sill, zz1 = Math.min(z0 + Lv.height, z0 + sill + o.h);
          void A;
          F.push(vface(pa, pb, zz0, zz1, e.o, { kind: o.kind === 'window' ? 'win' : 'door', o, frame: o.color || frameCol, li, base: li < 0 }));
          // išorinė palangė (skarda) – kaip 3D (view3d.js buildWindow): ±3 cm už angos, 4,4 cm už fasado, 2,5 cm stora
          if (o.kind === 'window' && sill > 5 && li >= 0) {
            const dO = S.extWall / 2 + 5 - (S.extWall / 2 + 0.6), sa = s0 - 3, sb = s1 + 3, zs0 = zz0 - 4.5, zs1 = zz0 - 2;
            const at = (sv, dv) => [base[0] + e.u[0] * sv + e.o[0] * dv, base[1] + e.u[1] * sv + e.o[1] * dv];
            const sf = { kind: 'sill', f: '#4b4f55', li, trim: true };
            F.push(vface(at(sa, dO), at(sb, dO), zs0, zs1, e.o, sf));
            F.push(vface(at(sa, 0), at(sa, dO), zs0, zs1, [-e.u[0], -e.u[1]], sf));
            F.push(vface(at(sb, dO), at(sb, 0), zs0, zs1, e.u, sf));
          }
        }
        // parapetai virš žemesnio aukšto atvirų stogų
        if (li < top && above.length) {
          const zP = z0 + Lv.height + Lv.slab;
          const step = 10;
          let run = null;
          const flush = (sEnd) => {
            if (run === null) return;
            const pa = [e.a2[0] + e.u[0] * run, e.a2[1] + e.u[1] * run];
            const L2 = G.dist(e.a2, e.b2);
            const pb = [e.a2[0] + e.u[0] * Math.min(L2, sEnd), e.a2[1] + e.u[1] * Math.min(L2, sEnd)];
            if (terr) {
              F.push(vface(pa, pb, zP, zP + 18, e.o, { f: fm.f, pat: fm.pat, kind: 'parapet', li }));
              F.push(vface(pa, pb, zP + 18, zP + 110, e.o, { f: '#dce9f2', op: 0.55, kind: 'rail', li }));
            } else F.push(vface(pa, pb, zP, zP + 35, e.o, { f: fm.f, pat: fm.pat, kind: 'parapet', li }));
            run = null;
          };
          const L2 = G.dist(e.a2, e.b2);
          for (let s = 0; s <= L2; s += step) {
            const q = [e.a2[0] + e.u[0] * Math.min(s + step / 2, L2) - e.o[0] * (S.extWall + 15), e.a2[1] + e.u[1] * Math.min(s + step / 2, L2) - e.o[1] * (S.extWall + 15)];
            const covered = above.some((poly) => G.inPoly(q, poly)) || !!(N.RoofGeo && N.RoofGeo.inPart(p, li, q));
            if (!covered && run === null) run = s;
            if (covered && run !== null) flush(s);
          }
          flush(L2);
        }
      }
    }
    const slabs = [];
    roofFaces(p, F, slabs, { top, rtype, rdef });
    // atvirų žemesnių stogų plokštės (pjūviams, fasadams, stogo planui) – V2-E9: tie patys įrašai kaip 3D ir sąmatoje (N.RoofGeo.exposed)
    const pushEx = (L, r) => { const z = zOf(p, L + 1); slabs.push({ pts: G.rectPts(r[0], r[1], r[2] - r[0], r[3] - r[1]).map((q) => [q[0], q[1], z + (terr ? 8 : 4)]), thick: terr ? 8 : 4, kind: 'exposed', terr, level: L }); };
    if (N.RoofGeo && N.RoofGeo.exposed) N.RoofGeo.exposed(p).forEach((E) => { if (levels.includes(E.level)) E.rects.forEach((X) => pushEx(E.level, X.r)); });
    else for (const L of levels) {
      if (L >= top) continue;
      const lo = N.levelPolys(p, L), up = N.levelPolys(p, L + 1);
      if (!lo.length || !up.length) continue;
      for (const r of N.coverRects(lo, up)) pushEx(L, r);
    }
    (DR.faceHooks || []).forEach((h) => { try { h(p, F); } catch (e) { console.error('fasado papildinys', e); } }); // EKRANAS (KRITIKA 1330 #7): priestatai fasade (ekranas-arch.js)
    return { faces: F, slabs, levels, top };
  }

  /* Stogas – ta pati logika kaip view3d.js (cm). */
  function roofFaces(p, F, slabs, { top, rtype }) {
    const polys = N.RoofGeo ? N.RoofGeo.mainPolys(p) : N.levelPolys(p, top); // be atskirų stogų patalpų (roofgeo.js)
    if (!polys.length && !(N.RoofGeo && N.RoofGeo.parts(p).length)) return;
    const Lt = LVL(p, top);
    const AKr = N.Attic && N.Attic.info(p); // pastogė: stogas nuleistas iki pusaukštės sienelės (attic.js, kaip 3D)
    const yb = AKr && AKr.li === top ? zOf(p, top) + AKr.base : zOf(p, top) + Lt.height + Lt.slab;
    const R = p.roof || {};
    const type = rtype;
    const def = N.ROOF_TYPES[type];
    const ext = p.settings.extWall;
    let coverId = N.MAT[R.cover] ? R.cover : 'roof-concrete-graphite';
    const fm = facFill(facadeMat(p, top));
    const rects = N.coverRects(polys);
    const inside = (pt) => polys.some((q) => G.inPoly(pt, q));
    const fascia = '#3a3d41';
    const hc = (() => { const b = G.bbox(polys.flat()); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; })();

    const slab = (pts, thick, rf, opts = {}) => {
      const top3 = pts;
      const bot = pts.map((q) => [q[0], q[1], q[2] - thick]);
      let n = newell(top3);
      if (n[2] < 0) n = n.map((v) => -v);
      F.push({ P: top3, n, kind: 'roof', f: rf.f, pat: rf.pat, st: 'view', L: 'FASADAI' });
      F.push({ P: bot.slice().reverse(), n: n.map((v) => -v), kind: 'roofbot', f: '#d8c8ac', st: 'thin', L: 'FASADAI' });
      const c = cen3(top3);
      for (let i = 0; i < pts.length; i++) {
        const a = top3[i], b = top3[(i + 1) % pts.length], a2 = bot[i], b2 = bot[(i + 1) % pts.length];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        let o = [mid[0] - c[0], mid[1] - c[1]];
        const l = Math.hypot(o[0], o[1]) || 1;
        o = [o[0] / l, o[1] / l];
        F.push({ P: [a, b, b2, a2], n: [o[0], o[1], 0], kind: 'fascia', f: opts.edge || fascia, st: 'view', L: 'FASADAI' });
      }
      slabs.push({ pts: top3, thick, kind: opts.kind || 'roof', cover: rf.f });
    };
    const gab = (pts, rlevel, notGable) => {
      let n = newell(pts);
      const c = cen3(pts);
      if ((c[0] - hc[0]) * n[0] + (c[1] - hc[1]) * n[1] < 0) n = n.map((v) => -v);
      // Modulis C: frontono zona (akcentas ant frontonų – N.Core.facade.gableMat, tas pats kaip 3D ir sąmatoje)
      const gm = !notGable && N.Core && N.Core.facade ? N.Core.facade.gableMat(p, rlevel == null ? top : rlevel) : null;
      const gf = gm ? facFill(N.MAT[gm.mat] || facadeMat(p, top)) : fm;
      F.push({ P: pts, n: [n[0], n[1], 0], kind: 'wall', f: gf.f, pat: gf.pat, st: 'view', L: 'FASADAI', zone: gm ? 'gable' : 'main', mat: gm ? gm.mat : null });
    };
    const vbox = (pts, z0, z1, f, pat) => {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const L = G.dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        let o = [-u[1], u[0]];
        const c = G.centroid(pts);
        if ((a[0] + b[0]) / 2 - c[0] < 0 && o[0] > 0 || 0) { /* noop */ }
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if ((mid[0] - c[0]) * o[0] + (mid[1] - c[1]) * o[1] < 0) o = [-o[0], -o[1]];
        F.push({ P: [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], n: [o[0], o[1], 0], kind: 'wall', f, pat, st: 'view', L: 'FASADAI' });
      }
    };

    // N.RoofGeo: tas pats stogų modelis kaip 3D (kraštinės, atskiri stogai, parapetai); legacy – tik barnhouse / drugelis / mansarda
    const RG = N.RoofGeo ? N.RoofGeo.drawInto(p, { F, slabs, slab, gab, roofFill, fm }) : false;
    if (!polys.length) return;
    if (def.flat) {
      const slabTop = yb + 25;
      const rf = roofFill(type === 'green' ? 'roof-green' : 'roof-bitumen');
      if (!RG) for (const r of rects) {
        const pts = G.rectPts(r[0] - ext / 2, r[1] - ext / 2, r[2] - r[0] + ext, r[3] - r[1] + ext).map((q) => [q[0], q[1], slabTop]);
        slabs.push({ pts, thick: 25, kind: 'flat', cover: rf.f });
      }
      if (!RG) for (const e of outerEdges(p, top)) {
        if (type === 'terrace') {
          F.push({ P: [[e.a2[0], e.a2[1], yb], [e.b2[0], e.b2[1], yb], [e.b2[0], e.b2[1], slabTop + 15], [e.a2[0], e.a2[1], slabTop + 15]], n: [e.o[0], e.o[1], 0], kind: 'parapet', f: fm.f, pat: fm.pat, st: 'view', L: 'FASADAI' });
          F.push({ P: [[e.a2[0], e.a2[1], slabTop + 15], [e.b2[0], e.b2[1], slabTop + 15], [e.b2[0], e.b2[1], slabTop + 110], [e.a2[0], e.a2[1], slabTop + 110]], n: [e.o[0], e.o[1], 0], kind: 'rail', f: '#dce9f2', op: 0.55, st: 'view', L: 'FASADAI' });
        } else {
          F.push({ P: [[e.a2[0], e.a2[1], yb], [e.b2[0], e.b2[1], yb], [e.b2[0], e.b2[1], slabTop + 45], [e.a2[0], e.a2[1], slabTop + 45]], n: [e.o[0], e.o[1], 0], kind: 'parapet', f: fm.f, pat: fm.pat, st: 'view', L: 'FASADAI' });
        }
      }
      if (type === 'terrace') {
        for (const it of p.items.filter((x) => x.level === top && isStairs(x))) {
          const bb = G.bbox(itemFoot(it));
          const pts = G.rectPts(bb.x0 - 25, bb.y0 - 25, bb.w + 50, bb.h + 50);
          vbox(pts, slabTop, slabTop + 250, fm.f, fm.pat);
          slabs.push({ kind: 'exitwalls', rect: pts, z0: slabTop, z1: slabTop + 250, pts: [] });
          slab(G.rectPts(bb.x0 - 45, bb.y0 - 45, bb.w + 90, bb.h + 90).map((q) => [q[0], q[1], slabTop + 265]), 15, roofFill('roof-bitumen'), { kind: 'exit' });
        }
      }
      return;
    }
    if (RG) return;

    if (N.MAT[coverId] && N.MAT[coverId].flat) coverId = 'roof-concrete-graphite';
    const rf = roofFill(coverId);
    let pitch = Math.max(5, Math.min(60, +R.pitch || 35));
    if (type === 'barn') pitch = Math.max(pitch, 40);
    if (type === 'shed') pitch = Math.min(pitch, 22);
    if (type === 'butterfly') pitch = Math.min(pitch, 15);
    const ov = type === 'barn' ? 5 : Math.max(0, +R.overhang || 0);
    const tan = Math.tan((pitch * Math.PI) / 180);
    const cosP = Math.cos((pitch * Math.PI) / 180);
    const thick = type === 'barn' ? 10 : 18;
    const ybOuter = yb;
    for (const r of rects) {
      const ybR = type === 'mansard' ? ybOuter : ybOuter + thick / cosP;
      const [x0, y0, x1, y1] = r;
      const edgeIn = (side) => {
        const s = [];
        for (const f of [0.2, 0.5, 0.8]) {
          if (side === 'x0') s.push([x0 - 20, y0 + (y1 - y0) * f]);
          if (side === 'x1') s.push([x1 + 20, y0 + (y1 - y0) * f]);
          if (side === 'y0') s.push([x0 + (x1 - x0) * f, y0 - 20]);
          if (side === 'y1') s.push([x0 + (x1 - x0) * f, y1 + 20]);
        }
        return s.filter(inside).length >= 2;
      };
      const inn = { x0: edgeIn('x0'), x1: edgeIn('x1'), y0: edgeIn('y0'), y1: edgeIn('y1') };
      let axis;
      if ((inn.x0 || inn.x1) && !(inn.y0 || inn.y1)) axis = 'x';
      else if ((inn.y0 || inn.y1) && !(inn.x0 || inn.x1)) axis = 'y';
      else axis = x1 - x0 >= y1 - y0 ? 'x' : 'y';
      const A = axis === 'x' ? { al0: x0, al1: x1, ac0: y0, ac1: y1, e0: inn.x0, e1: inn.x1, s0: inn.y0, s1: inn.y1 } : { al0: y0, al1: y1, ac0: x0, ac1: x1, e0: inn.y0, e1: inn.y1, s0: inn.x0, s1: inn.x1 };
      const W0 = A.ac1 - A.ac0;
      const depthBeyond = (dir) => {
        let d = 0;
        while (d < 3000) {
          const al = dir < 0 ? A.al0 - d - 10 : A.al1 + d + 10;
          const ac = (A.ac0 + A.ac1) / 2;
          const pt = axis === 'x' ? [al, ac] : [ac, al];
          if (!inside(pt)) break;
          d += 10;
        }
        return d;
      };
      const wr = {
        al0: A.e0 ? A.al0 - Math.min(depthBeyond(-1), W0 / 2 + ext) : A.al0 - ext / 2,
        al1: A.e1 ? A.al1 + Math.min(depthBeyond(1), W0 / 2 + ext) : A.al1 + ext / 2,
        ac0: A.ac0 - ext / 2, ac1: A.ac1 + ext / 2,
      };
      const rr = {
        al0: A.e0 ? wr.al0 : wr.al0 - ov, al1: A.e1 ? wr.al1 : wr.al1 + ov,
        ac0: A.s0 ? wr.ac0 : wr.ac0 - ov, ac1: A.s1 ? wr.ac1 : wr.ac1 + ov,
      };
      const V = (al, ac, z) => (axis === 'x' ? [al, ac, z] : [ac, al, z]);
      const W = wr.ac1 - wr.ac0, mid = (wr.ac0 + wr.ac1) / 2;
      const slope = (d) => d * tan;
      const yEave0 = ybR - slope(wr.ac0 - rr.ac0), yEave1 = ybR - slope(rr.ac1 - wr.ac1);
      const yR = ybR + slope(W / 2);
      const sl = (pts, th = thick) => slab(pts, th, rf);

      if (type === 'gable' || type === 'barn') {
        sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(rr.al1, mid, yR), V(rr.al0, mid, yR)]);
        sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(rr.al0, mid, yR), V(rr.al1, mid, yR)]);
        if (!A.e0) gab([V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, mid, yR - thick / cosP)]);
        if (!A.e1) gab([V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, mid, yR - thick / cosP)]);
      } else if (type === 'hip') {
        const Wr = rr.ac1 - rr.ac0;
        let r0 = A.e0 ? rr.al0 : rr.al0 + Wr / 2, r1 = A.e1 ? rr.al1 : rr.al1 - Wr / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        const yRr = yEave0 + slope(Wr / 2);
        if (r1 - r0 > 1) {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r1, mid, yRr), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr), V(r1, mid, yRr)]);
        } else {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr)]);
        }
        if (!A.e0) sl([V(rr.al0, rr.ac1, yEave1), V(rr.al0, rr.ac0, yEave0), V(r0, mid, yRr)]);
        if (!A.e1) sl([V(rr.al1, rr.ac0, yEave0), V(rr.al1, rr.ac1, yEave1), V(r1, mid, yRr)]);
      } else if (type === 'shed') {
        const yHiW = ybR + slope(W);
        sl([V(rr.al0, rr.ac0, ybR - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac0, ybR - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac1, ybR + slope(rr.ac1 - wr.ac0)), V(rr.al0, rr.ac1, ybR + slope(rr.ac1 - wr.ac0))]);
        if (!A.e0) gab([V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null, true);
        if (!A.e1) gab([V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP)], null, true);
        if (!A.s1) gab([V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null, true);
      } else if (type === 'butterfly') {
        const yHiW = ybR + slope(W / 2);
        sl([V(rr.al0, rr.ac0, ybR + slope(mid - rr.ac0)), V(rr.al1, rr.ac0, ybR + slope(mid - rr.ac0)), V(rr.al1, mid, ybR), V(rr.al0, mid, ybR)]);
        sl([V(rr.al1, rr.ac1, ybR + slope(rr.ac1 - mid)), V(rr.al0, rr.ac1, ybR + slope(rr.ac1 - mid)), V(rr.al0, mid, ybR), V(rr.al1, mid, ybR)]);
        for (const [al, e] of [[wr.al0, A.e0], [wr.al1, A.e1]]) {
          if (e) continue;
          gab([V(al, wr.ac0, ybOuter), V(al, mid, ybOuter), V(al, wr.ac0, yHiW - thick / cosP)], null, true);
          gab([V(al, mid, ybOuter), V(al, wr.ac1, ybOuter), V(al, wr.ac1, yHiW - thick / cosP)], null, true);
        }
        if (!A.s0) gab([V(wr.al0, wr.ac0, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac0, yHiW - thick / cosP), V(wr.al0, wr.ac0, yHiW - thick / cosP)], null, true);
        if (!A.s1) gab([V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null, true);
      } else if (type === 'mansard') {
        const steep = Math.tan((72 * Math.PI) / 180);
        const h1 = (AKr && AKr.li === top ? N.Attic.mansardH1(p, W) * 100 : 0) || Math.min(170, (W / 2) * steep * 0.6);
        const ins = h1 / steep;
        const lo = { al0: wr.al0 - (A.e0 ? 0 : 15), al1: wr.al1 + (A.e1 ? 0 : 15), ac0: wr.ac0 - (A.s0 ? 0 : 15), ac1: wr.ac1 + (A.s1 ? 0 : 15) };
        const hi = { al0: A.e0 ? lo.al0 : lo.al0 + ins + 15, al1: A.e1 ? lo.al1 : lo.al1 - ins - 15, ac0: A.s0 ? lo.ac0 : lo.ac0 + ins + 15, ac1: A.s1 ? lo.ac1 : lo.ac1 - ins - 15 };
        const ylo = ybR - 5, yhi = ybR + h1;
        const s1 = (pts) => sl(pts, 12);
        if (!A.s0) s1([V(lo.al0, lo.ac0, ylo), V(lo.al1, lo.ac0, ylo), V(hi.al1, hi.ac0, yhi), V(hi.al0, hi.ac0, yhi)]);
        if (!A.s1) s1([V(lo.al1, lo.ac1, ylo), V(lo.al0, lo.ac1, ylo), V(hi.al0, hi.ac1, yhi), V(hi.al1, hi.ac1, yhi)]);
        if (!A.e0) s1([V(lo.al0, lo.ac1, ylo), V(lo.al0, lo.ac0, ylo), V(hi.al0, hi.ac0, yhi), V(hi.al0, hi.ac1, yhi)]);
        if (!A.e1) s1([V(lo.al1, lo.ac0, ylo), V(lo.al1, lo.ac1, ylo), V(hi.al1, hi.ac1, yhi), V(hi.al1, hi.ac0, yhi)]);
        const t2 = Math.tan((18 * Math.PI) / 180);
        const Wh = hi.ac1 - hi.ac0, mh = (hi.ac0 + hi.ac1) / 2;
        const ov2 = 20;
        const u0 = hi.al0 - (A.e0 ? 0 : ov2), u1 = hi.al1 + (A.e1 ? 0 : ov2), v0 = hi.ac0 - ov2, v1 = hi.ac1 + ov2;
        const ye = yhi - ov2 * t2, yr = yhi + (Wh / 2) * t2;
        let r0 = A.e0 ? u0 : u0 + (v1 - v0) / 2, r1 = A.e1 ? u1 : u1 - (v1 - v0) / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        s1([V(u0, v0, ye), V(u1, v0, ye), V(r1, mh, yr), V(r0, mh, yr)]);
        s1([V(u1, v1, ye), V(u0, v1, ye), V(r0, mh, yr), V(r1, mh, yr)]);
        if (!A.e0) s1([V(u0, v1, ye), V(u0, v0, ye), V(r0, mh, yr)]);
        if (!A.e1) s1([V(u1, v0, ye), V(u1, v1, ye), V(r1, mh, yr)]);
      }
    }
  }

  /* Vidaus sienų paviršiai (pjūvio „matomai“ daliai). */
  function interiorFaces(p) {
    const F = [];
    for (const li of levelsWithRooms(p)) {
      const g = N.levelGeom(p, li);
      const Lv = LVL(p, li);
      const z0 = zOf(p, li);
      const byWall = new Map();
      for (const at of g.openings) { if (!at.wall) continue; if (!byWall.has(at.wall)) byWall.set(at.wall, []); byWall.get(at.wall).push(at); }
      for (const w of g.walls) {
        if (w.kind === 'fence') continue;
        const L = G.dist(w.a, w.b);
        if (L < 2) continue;
        const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
        const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
        for (const sg of [1, -1]) {
          const q = [mid[0] + n[0] * sg * (w.t / 2 + 15), mid[1] + n[1] * sg * (w.t / 2 + 15)];
          if (!g.rooms.some((r) => G.inPoly(q, r.pts))) continue;
          const off = sg * (w.t / 2 + 0.3);
          const a = [w.a[0] + n[0] * off, w.a[1] + n[1] * off], b = [w.b[0] + n[0] * off, w.b[1] + n[1] * off];
          const AKi = N.Attic && N.Attic.info(p), prI = AKi && AKi.li === li ? N.Attic.wallProfile(p, a, b, 0, Lv.height, 0, L, 'ceil') : null; // pastogė: iki nuožulnių lubų
          const Pi = prI ? [[a[0], a[1], z0], [b[0], b[1], z0]].concat(prI.slice().reverse().map((q) => [a[0] + u[0] * q.s, a[1] + u[1] * q.s, z0 + q.top])) : [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z0 + Lv.height], [a[0], a[1], z0 + Lv.height]];
          F.push({ P: Pi, n: [n[0] * sg, n[1] * sg, 0], kind: 'iwall', f: '#ffffff', st: 'thin', L: 'PJUVIAI' });
          for (const at of byWall.get(w) || []) {
            const o = at.o;
            const s0 = at.along - o.w / 2, s1 = at.along + o.w / 2;
            const off2 = off + sg * 0.6;
            const pa = [w.a[0] + u[0] * s0 + n[0] * off2, w.a[1] + u[1] * s0 + n[1] * off2], pb = [w.a[0] + u[0] * s1 + n[0] * off2, w.a[1] + u[1] * s1 + n[1] * off2];
            const sill = Math.max(0, o.sill || 0);
            F.push({ P: [[pa[0], pa[1], z0 + sill], [pb[0], pb[1], z0 + sill], [pb[0], pb[1], z0 + Math.min(Lv.height, sill + o.h)], [pa[0], pa[1], z0 + Math.min(Lv.height, sill + o.h)]], n: [n[0] * sg, n[1] * sg, 0], kind: o.kind === 'window' ? 'win' : 'door', o, frame: o.kind === 'window' ? '#f4f4f2' : (o.color || '#f5f5f2'), inner: true, st: 'thin', L: 'PJUVIAI' });
          }
        }
      }
    }
    return F;
  }

  /* ---------- Projekcija ir piešimas ---------- */
  function projFace(f, pr) { return f.P.map((q) => [pr.h(q[0], q[1]), q[2]]); }
  function faceDepth(f, pr) { return f.P.reduce((s, q) => s + pr.d(q[0], q[1]), 0) / f.P.length; }

  function clipFace(P, pr, dMax) {
    // Sutherland–Hodgman: paliekame d <= dMax
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const da = pr.d(a[0], a[1]) - dMax, db = pr.d(b[0], b[1]) - dMax;
      if (da <= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      }
    }
    return out;
  }
  function clipZ(P2, zMin) {
    const out = [];
    for (let i = 0; i < P2.length; i++) {
      const a = P2[i], b = P2[(i + 1) % P2.length];
      const da = a[1] - zMin, db = b[1] - zMin;
      if (da >= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, zMin]); }
    }
    return out;
  }

  /* Lango / durų vaizdas stačiakampyje [h0,h1]×[z0,z1]. */
  function drawOpening(out, f, h0, h1, z0, z1, L) {
    const o = f.o;
    const fc = f.frame;
    const ft = 6.5;
    const st = f.inner ? 'thin' : 'view';
    if (h1 - h0 < 2) return;
    if (o.kind === 'window') {
      const ws = N.WIN_STYLES[o.style] || N.WIN_STYLES.single;
      out.rect(h0, z0, h1, z1, st, { f: fc, L });
      const cols = ws.cols || 1, rows = ws.rows || 1;
      const iw = (h1 - h0 - ft * 2), ih = (z1 - z0 - ft * 2);
      const tr = rows > 1 ? Math.min(45, ih * 0.3) : 0;
      for (let c = 0; c < cols; c++) {
        const a = h0 + ft + (iw * c) / cols + (c ? ft / 3 : 0), b = h0 + ft + (iw * (c + 1)) / cols - (c < cols - 1 ? ft / 3 : 0);
        const gz0 = z0 + ft, gz1 = z1 - ft - (tr ? tr + ft / 2 : 0);
        out.rect(a, gz0, b, gz1, 'thin', { f: f.inner ? '#e8f1f8' : '#b9cfdf', L });
        // varstymo ženklai (vienas iš atidaromų sąvarų)
        if (ws.opens && c < ws.opens && !f.inner) {
          const hinge = c % 2 === 0 ? a : b, far = c % 2 === 0 ? b : a;
          out.pl([[far, gz0], [hinge, (gz0 + gz1) / 2], [far, gz1]], 'hid', { c: false, L });
          out.pl([[a, gz0], [(a + b) / 2, gz1], [b, gz0]], 'hid', { c: false, L, col: '#7b8794' });
        }
        if (tr) out.rect(a, z1 - ft - tr, b, z1 - ft, 'thin', { f: f.inner ? '#e8f1f8' : '#b9cfdf', L });
      }
      if (!f.inner && (o.sill || 0) > 5) out.rect(h0 - 3, z0 - 4, h1 + 3, z0, 'thin', { f: '#9aa0a6', L });
      return;
    }
    const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES[o.cat] || {};
    const style = dt.style || 'flat';
    if (style === 'opening') { out.rect(h0, z0, h1, z1, 'hid', { L }); return; }
    const lf = f.inner ? (o.color || '#f2efe9') : (o.color || (dt.ext ? '#2f3338' : '#f5f5f2'));
    out.rect(h0, z0, h1, z1, st, { f: style === 'hidden' ? '#ffffff' : mix(lf, 0.05, '#000'), L });
    const jt = style === 'hidden' ? 1 : 5;
    const a = h0 + jt, b = h1 - jt, t1 = z1 - jt;
    if (style === 'garage') {
      out.rect(a, z0, b, t1, 'thin', { f: mix(lf, 0.1), L });
      for (let z = z0 + 45; z < t1 - 10; z += 50) out.ln([a, z], [b, z], 'thin', { L });
      return;
    }
    const leaves = style === 'double' ? 2 : 1;
    let la = a, lb = b;
    if (style === 'side') {
      const sw = (b - a) * 0.32;
      out.rect(b - sw, z0 + 4, b - 4, t1 - 4, 'thin', { f: '#b9cfdf', L });
      lb = b - sw - 4;
    }
    for (let k = 0; k < leaves; k++) {
      const x0 = leaves === 2 ? (k ? (la + lb) / 2 + 0.5 : la) : la, x1 = leaves === 2 ? (k ? lb : (la + lb) / 2 - 0.5) : lb;
      out.rect(x0, z0, x1, t1, 'thin', { f: lf, L });
      const w = x1 - x0;
      if (style === 'glass') out.rect(x0 + w * 0.22, z0 + (t1 - z0) * 0.35, x1 - w * 0.22, t1 - (t1 - z0) * 0.08, 'thin', { f: '#b9cfdf', L });
      if (style === 'classic' || style === 'panel') {
        out.rect(x0 + w * 0.15, z0 + (t1 - z0) * 0.55, x1 - w * 0.15, t1 - (t1 - z0) * 0.08, 'thin', { L });
        out.rect(x0 + w * 0.15, z0 + (t1 - z0) * 0.08, x1 - w * 0.15, z0 + (t1 - z0) * 0.47, 'thin', { L });
      }
      if (style === 'groove') for (let i = 1; i < 6; i++) out.ln([x0 + 4, z0 + ((t1 - z0) * i) / 6], [x1 - 4, z0 + ((t1 - z0) * i) / 6], 'thin', { L });
      if (style === 'pivot') out.ln([x0 + w * 0.82, z0 + (t1 - z0) * 0.3], [x0 + w * 0.82, z0 + (t1 - z0) * 0.7], 'view', { L, col: '#b8bcc2' });
      else if (style !== 'sliding') {
        const hx = leaves === 2 ? (k ? x0 + 6 : x1 - 6) : (o.hinge === 'r' ? x0 + 7 : x1 - 7);
        out.ln([hx, z0 + 100], [hx + (hx > (x0 + x1) / 2 ? -9 : 9), z0 + 100], 'view', { L, col: '#b8bcc2' });
      }
    }
  }

  function drawFace(out, f, P2, L) {
    if (P2.length < 3) return;
    if (f.kind === 'win' || f.kind === 'door') {
      const hs = P2.map((q) => q[0]), zs = P2.map((q) => q[1]);
      const h0 = Math.min(...hs), h1 = Math.max(...hs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      drawOpening(out, f, h0, h1, z0, z1, L);
      // angokraščio šešėlis (viršus ir kairė), kai fasadas spalvotas
      if (COLOR && !f.inner && h1 - h0 > 20) { const r = 10; out.pl([[h0, z1], [h1, z1], [h1, z1 - r], [h0 + r, z1 - r], [h0 + r, z0], [h0, z0]], 'none', SHADOW); }
      return;
    }
    out.pl(P2, f.st || 'view', { f: f.f, pat: f.pat, op: f.op, L: L || f.L });
    if (f.kind === 'rail') {
      const zs = P2.map((q) => q[1]), hs = P2.map((q) => q[0]);
      const zt = Math.max(...zs);
      out.ln([Math.min(...hs), zt], [Math.max(...hs), zt], 'cover', { L: L || f.L, col: '#5b5f66' });
    }
  }

  /* ================= FASADAS ================= */
  /* Spalvotas fasadas: paviršiai piešiami nuo tolimiausio; kiekvienam vertikaliam paviršiui (siena, cokolis, parapetas)
     – arčiau esančių paviršių šešėliai, pastumti 45° kampu žemyn į dešinę per gylių skirtumą (šviesa iš viršaus kairės). */
  const SHADOW = { f: '#16202c', op: 0.24, noDxf: true, L: 'FASADAI' };
  function convex2(P) {
    let sg = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], c = P[(i + 2) % P.length];
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cr) < 1e-6) continue;
      if (sg && Math.sign(cr) !== sg) return false;
      sg = Math.sign(cr);
    }
    return true;
  }
  function clipConvex(P, C) {
    // Sutherland–Hodgman: P apkerpamas iškiliuoju C
    const ccw = area2s(C) > 0;
    let res = P;
    for (let i = 0; i < C.length && res.length; i++) {
      const a = C[i], b = C[(i + 1) % C.length];
      const inside = (q) => { const cr = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); return ccw ? cr >= -1e-7 : cr <= 1e-7; };
      const nx = [];
      for (let j = 0; j < res.length; j++) {
        const p0 = res[j], p1 = res[(j + 1) % res.length], i0 = inside(p0), i1 = inside(p1);
        if (i0) nx.push(p0);
        if (i0 !== i1) {
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1], ex = b[0] - a[0], ey = b[1] - a[1];
          const den = dx * ey - dy * ex;
          if (Math.abs(den) > 1e-12) { const t = ((a[0] - p0[0]) * ey - (a[1] - p0[1]) * ex) / den; nx.push([p0[0] + dx * t, p0[1] + dy * t]); }
        }
      }
      res = nx;
    }
    return res;
  }
  const area2s = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function drawShadowed(out, list, pr) {
    const items = list.map(({ f }) => {
      const P2 = projFace(f, pr), ds = f.P.map((q) => pr.d(q[0], q[1]));
      return { f, P2, d: ds.reduce((a, b) => a + b, 0) / ds.length, dMax: Math.max(...ds), flat: Math.max(...ds) - Math.min(...ds) < 1 };
    });
    const recv = (it) => it.flat && (it.f.kind === 'wall' || it.f.kind === 'plinth' || it.f.kind === 'parapet') && convex2(it.P2);
    const casters = items.filter((it) => it.f.kind !== 'win' && it.f.kind !== 'door' && it.f.kind !== 'rail');
    let pend = [];
    const flush = () => {
      pend.forEach((B) => {
        casters.forEach((C) => {
          const dl = C.dMax - B.d;
          if (dl < 3 || C === B) return;
          const sh = clipConvex(C.P2.map((q) => [q[0] + dl, q[1] - dl]), B.P2);
          if (sh.length >= 3 && Math.abs(area2s(sh)) > 4) out.pl(sh, 'none', SHADOW);
        });
      });
      pend = [];
    };
    for (const it of items) {
      if (pend.length && it.d > pend[0].d + 1) flush();
      drawFace(out, it.f, it.P2, 'FASADAI');
      if (recv(it)) pend.push(it);
    }
    flush();
  }
  function elevationOut(p, side, S, o = {}) {
    const out = new Out(S);
    const pr = PROJ[side];
    const { faces, levels, top } = exteriorFaces(p);
    if (!levels.length) { out.tx(0, 0, 'Plane dar nėra patalpų', { h: TXT.l }); return { out, info: {} }; }
    const vis = [];
    for (const f of faces) {
      const nd = f.n[0] * pr.v[0] + f.n[1] * pr.v[1];
      if (nd <= 0.02) continue;
      vis.push({ f, d: faceDepth(f, pr) + (f.kind === 'win' || f.kind === 'door' ? 0.4 : 0) + (f.kind === 'fascia' ? 0.2 : 0) });
    }
    vis.sort((a, b) => a.d - b.d);
    // ribos
    let hMin = Infinity, hMax = -Infinity, zMax = 0;
    vis.forEach(({ f }) => projFace(f, pr).forEach((q) => { if (f.base || f.trim) return; hMin = Math.min(hMin, q[0]); hMax = Math.max(hMax, q[0]); zMax = Math.max(zMax, q[1]); }));
    if (hMin === Infinity) { hMin = 0; hMax = 1000; }
    // žemė
    const gx0 = hMin - out.u(14), gx1 = hMax + out.u(14);
    // PP (8 priedo 2.3): esamas (punktyru) ir projektinis žemės paviršius prie fasado iš reljefo modelio, vidutinė statinio zonos žemė
    let gMean = null, prof = null;
    if (o.groundProfile && N.Terrain && N.Terrain.houseRect) {
      const hr = N.Terrain.houseRect(p);
      if (hr) {
        const C = [[hr.x0, hr.y0], [hr.x1, hr.y0], [hr.x1, hr.y1], [hr.x0, hr.y1]];
        const dF = Math.max(...C.map((q) => pr.d(q[0], q[1]))) + 30;
        const inv = { S: (h, d) => [h, d], N: (h, d) => [-h, -d], E: (h, d) => [d, -h], W: (h, d) => [-d, h] }[side];
        const n = 48, ex = [], nw = [];
        for (let i = 0; i <= n; i++) { const h = gx0 + ((gx1 - gx0) * i) / n, q = inv(h, dF); ex.push([h, N.Terrain.natural(p, q[0], q[1])]); nw.push([h, N.Terrain.ground(p, q[0], q[1])]); }
        const flat = ex.every((q, i) => Math.abs(q[1] - TER) < 1 && Math.abs(nw[i][1] - TER) < 1);
        prof = { ex, nw, flat, n, dF };
        const zs = C.map((q) => N.Terrain.ground(p, q[0], q[1]));
        gMean = zs.reduce((a, b) => a + b, 0) / zs.length;
      }
    }
    if (prof && !prof.flat) {
      const bot = Math.min(...prof.nw.map((q) => q[1])) - out.u(4);
      out.pl(prof.nw.concat([[gx1, bot], [gx0, bot]]), 'none', { f: 'url(#pat-earth)', pat: 'earth', L: 'FASADAI' });
    } else out.rect(gx0, TER - out.u(4), gx1, TER, 'none', { f: 'url(#pat-earth)', pat: 'earth', L: 'FASADAI' });
    // požeminės dalys – punktyru
    vis.forEach(({ f }) => {
      if (!f.base || f.kind === 'win' || f.kind === 'door') return;
      const P2 = projFace(f, pr).map((q) => [q[0], Math.min(q[1], TER)]);
      out.pl(P2, 'hid', { L: 'FASADAI' });
    });
    if (!COLOR) {
      for (const { f } of vis) {
        if (f.base) continue;
        drawFace(out, f, projFace(f, pr), 'FASADAI');
      }
    } else drawShadowed(out, vis.filter((x) => !x.f.base), pr);
    if (prof && !prof.flat) {
      // atidengta cokolio / pamato dalis, kur projektinė žemė žemiau −0,45
      let w0 = Infinity, w1 = -Infinity;
      vis.forEach(({ f }) => { if (f.kind === 'wall' || f.base) projFace(f, pr).forEach((q) => { w0 = Math.min(w0, q[0]); w1 = Math.max(w1, q[0]); }); });
      if (w0 === Infinity) { w0 = hMin; w1 = hMax; }
      const seg = [[w0, 0]].concat(prof.nw.filter((q) => q[0] > w0 && q[0] < w1), [[w1, 0]]).map((q, i, A) => (i === 0 || i === A.length - 1 ? [q[0], N.Terrain.ground(p, ...({ S: (h, d) => [h, d], N: (h, d) => [-h, -d], E: (h, d) => [d, -h], W: (h, d) => [-d, h] }[side])(q[0], prof.dF))] : q));
      if (seg.length > 1 && seg.some((q) => q[1] < TER - 1)) out.pl([[seg[0][0], TER]].concat(seg.map((q) => [q[0], Math.min(q[1], TER)])).concat([[seg[seg.length - 1][0], TER]]), 'thin', { f: '#7d8188', L: 'FASADAI' });
      out.pl(prof.nw, 'gr', { L: 'FASADAI', c: false });
      out.pl(prof.ex, 'thin', { L: 'FASADAI', c: false, dash: true, col: '#6b7280' });
      const { ex, nw, n } = prof;
      out.tx(ex[2][0] + out.u(1), ex[2][1] + out.u(1.6), 'Esamas žemės paviršius (punktyras)', { h: 1.6, L: 'TEKSTAS', a: 'start', col: '#5d6573', halo: true });
      out.tx(nw[n - 2][0] - out.u(1), nw[n - 2][1] - out.u(3.4), 'Projektinis žemės paviršius', { h: 1.6, L: 'TEKSTAS', a: 'end', col: '#5d6573', halo: true });
    } else {
      out.ln([gx0, TER], [gx1, TER], 'gr', { L: 'FASADAI' });
      if (prof) out.tx(gx0 + out.u(1), TER + out.u(1.6), 'Esamas = projektinis žemės paviršius', { h: 1.6, L: 'TEKSTAS', a: 'start', col: '#5d6573', halo: true });
    }
    /* --- matmenys --- */
    // aukščiai
    const z0abs = p.site && p.site.z0 !== '' && p.site.z0 != null && isFinite(+p.site.z0) ? +p.site.z0 : null;
    const marks = gMean != null && Math.abs(gMean - TER) > 1 ? [{ z: gMean, t: 'Vid. žemė' + (z0abs != null ? ' ' + (z0abs + gMean / 100).toFixed(2).replace('.', ',') : '') }, { z: 0, t: '1 a. grindys' + (z0abs != null ? ' ' + z0abs.toFixed(2).replace('.', ',') : '') }]
      : [{ z: TER, t: gMean != null ? 'Vid. žemė' + (z0abs != null ? ' ' + (z0abs + TER / 100).toFixed(2).replace('.', ',') : '') : 'Žemė' }, { z: 0, t: '1 a. grindys' + (gMean != null && z0abs != null ? ' ' + z0abs.toFixed(2).replace('.', ',') : '') }];
    levels.filter((l) => l > 0).forEach((l) => marks.push({ z: zOf(p, l), t: N.levelShort(l) + ' a. grindys' }));
    const roofZ = [];
    vis.forEach(({ f }) => { if (f.kind === 'roof' || f.kind === 'fascia' || f.kind === 'parapet' || f.kind === 'rail') f.P.forEach((q) => roofZ.push(q[2])); });
    const Lt = LVL(p, top);
    const yb = zOf(p, top) + Lt.height + Lt.slab;
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    let eave = null, ridge = null;
    const roofTops = faces.filter((f) => f.kind === 'roof');
    if (rt.flat) {
      const pz = faces.filter((f) => f.kind === 'parapet' || f.kind === 'rail').flatMap((f) => f.P.map((q) => q[2]));
      if (pz.length) ridge = Math.max(...pz);
      if (roofTops.length) marks.push({ z: Math.max(...roofTops.flatMap((f) => f.P.map((q) => q[2]))), t: 'Išėjimas į stogą' });
    } else if (roofTops.length) {
      const zs = roofTops.flatMap((f) => f.P.map((q) => q[2]));
      eave = Math.min(...zs); ridge = Math.max(...zs);
    }
    if (eave != null) marks.push({ z: eave, t: 'Karnizas' });
    if (ridge != null) marks.push({ z: ridge, t: rt.flat ? (p.roof.type === 'terrace' ? 'Turėklai' : 'Parapetas') : 'Kraigas' });
    marks.sort((a, b) => a.z - b.z);
    placeMarks(out, marks, hMax + out.u(9));
    chain(out, marks.map((m) => m.z), { dir: 'v', at: hMin - out.u(9), from: hMin - out.u(3), side: 1 });
    // angų grandinė
    const tkOf = (only) => {
      const t = [];
      vis.forEach(({ f }) => {
        if (f.base || (only != null && f.li !== only)) return;
        if (f.kind === 'win' || f.kind === 'door') { projFace(f, pr).forEach((q) => t.push(q[0])); }
        if (f.kind === 'wall' && f.P.length === 4 && Math.abs(f.P[0][2] - f.P[3][2]) > 1) { const P2 = projFace(f, pr); t.push(P2[0][0], P2[1][0]); }
      });
      return t.filter((v) => v >= hMin - 1 && v <= hMax + 1).concat([hMin, hMax]);
    };
    // angų grandinės: apačioje – žemiausio aukšto angos, viršuje – kiekvieno aukštesnio aukšto angos atskira eilute;
    // tekstai netelpa – mažesnis šriftas (grandinė nepraleidžiama)
    const opLv = [...new Set(vis.filter(({ f }) => !f.base && (f.kind === 'win' || f.kind === 'door')).map(({ f }) => f.li))].sort((a2, b2) => a2 - b2);
    const lv0 = opLv.length ? opLv[0] : 0;
    let tk = tkOf(lv0);
    const tkH = chainCrowded(out, tk) ? 1.6 : TXT.s;
    const upRows = [];
    opLv.slice(1).forEach((li, k) => {
      const t2 = tkOf(li);
      if (t2.length <= 2) return;
      const at = zMax + out.u(9 + 7 * k);
      chain(out, t2, { dir: 'h', at, from: zMax + out.u(2), side: 1, h: chainCrowded(out, t2) ? 1.6 : TXT.s });
      upRows.push({ li, ticks: [...new Set(t2.map((v) => Math.round(v)))] });
    });
    // angų aukščiai (palangės ir sąramos) – atskira vertikali grandinė kairėje
    const zOp = [TER];
    vis.forEach(({ f }) => {
      if (f.base || (f.kind !== 'win' && f.kind !== 'door')) return;
      const zs = f.P.map((q) => q[2]), z0 = Math.min(...zs), z1 = Math.max(...zs), zf = zOf(p, f.li);
      zOp.push(zf, z1); if (z0 - zf > 1) zOp.push(z0);
    });
    const opsInfo = vis.filter(({ f }) => !f.base && (f.kind === 'win' || f.kind === 'door')).map(({ f }) => { const P2 = projFace(f, pr), zs = f.P.map((q) => q[2]); return { li: f.li, h0: Math.round(Math.min(...P2.map((q) => q[0]))), h1: Math.round(Math.max(...P2.map((q) => q[0]))), z0: Math.round(Math.min(...zs)), z1: Math.round(Math.max(...zs)), zf: Math.round(zOf(p, f.li)) }; }).filter((o) => o.h0 >= hMin - 1 && o.h1 <= hMax + 1);
    const zOpU = [];
    zOp.map((v) => Math.round(v)).sort((a2, b2) => a2 - b2).forEach((v) => { if (!zOpU.length || v - zOpU[zOpU.length - 1] > 6) zOpU.push(v); }); // artimesni nei 6 cm – viena žyma
    if (zOpU.length > 2) chain(out, zOpU, { dir: 'v', at: hMin - out.u(18), from: hMin - out.u(12), side: 1, h: 1.8 });
    let zLow = TER;
    vis.forEach(({ f }) => { if (f.base) f.P.forEach((q) => { zLow = Math.min(zLow, q[2]); }); });
    if (prof && !prof.flat) zLow = Math.min(zLow, ...prof.nw.map((q) => q[1]), ...prof.ex.map((q) => q[1])) - out.u(3);
    if (zLow < TER) zLow -= out.u(2);
    chain(out, tk, { dir: 'h', at: zLow - out.u(9), from: zLow - out.u(1.5), side: -1, h: tkH });
    chain(out, [hMin, hMax], { dir: 'h', at: zLow - out.u(16), from: zLow - out.u(1.5), side: -1, h: TXT.m });
    return { out, info: { hMin, hMax, zMax, eave, ridge, gMean, openChains: { lv0, bottom: [...new Set(tk.map((v) => Math.round(v)))], up: upRows, vert: zOpU, ops: opsInfo } } };
  }

  /* ================= PJŪVIS ================= */
  /* Pjūvio rėmas: v – kryptis į žiūrovą (paviršiaus normalė), d0 – pjūvio plokštumos gylis,
     h(x,y) – horizontali brėžinio ašis, d(x,y) – gylis. Seni pjūviai {axis,pos}, naudotojo – {a,b,dir}. */
  function secFrame(sec) {
    let v, d0;
    if (sec.a && sec.b) {
      const L = G.dist(sec.a, sec.b) || 1, t = [(sec.b[0] - sec.a[0]) / L, (sec.b[1] - sec.a[1]) / L];
      const lk = sec.dir < 0 ? [-t[1], t[0]] : [t[1], -t[0]]; // numatyta – žiūrima į kairę nuo brėžimo krypties
      v = [-lk[0], -lk[1]];
      d0 = sec.a[0] * v[0] + sec.a[1] * v[1];
    } else { v = sec.axis === 'x' ? [0, 1] : [1, 0]; d0 = sec.pos; }
    return { v, d0, look: [-v[0], -v[1]], hx: [v[1], -v[0]], h: (x, y) => x * v[1] - y * v[0], d: (x, y) => x * v[0] + y * v[1] };
  }
  DR.secFrame = secFrame;
  const WINDS = ['rytus', 'šiaurės rytus', 'šiaurę', 'šiaurės vakarus', 'vakarus', 'pietvakarius', 'pietus', 'pietryčius'];
  DR.lookName = (sec) => { const l = secFrame(sec).look; const a = (Math.atan2(-l[1], l[0]) * 180) / Math.PI; return 'žiūrima į ' + WINDS[((Math.round(a / 45) % 8) + 8) % 8]; };
  function cutInterval(poly, sec) {
    // linijos ir daugiakampio sankirtos intervalai h ašyje
    const xs = [];
    const n = poly.length;
    const fr = secFrame(sec);
    const pos = fr.d0 + 0.013;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      const ka = fr.d(a[0], a[1]), kb = fr.d(b[0], b[1]);
      if ((ka - pos) * (kb - pos) < 0) {
        const t = (pos - ka) / (kb - ka);
        const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        xs.push(fr.h(x, y));
      }
    }
    xs.sort((a, b) => a - b);
    const iv = [];
    for (let i = 0; i + 1 < xs.length; i += 2) iv.push([xs[i], xs[i + 1]]);
    return iv;
  }
  function mergeIv(list, tol = 0.6) {
    const s = list.slice().sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const v of s) {
      const l = out[out.length - 1];
      if (l && v[0] <= l[1] + tol) l[1] = Math.max(l[1], v[1]);
      else out.push([v[0], v[1]]);
    }
    return out;
  }
  function subIv(A, B) {
    let res = A.map((v) => v.slice());
    for (const b of B) {
      const nx = [];
      for (const a of res) {
        if (b[1] <= a[0] || b[0] >= a[1]) { nx.push(a); continue; }
        if (b[0] > a[0]) nx.push([a[0], b[0]]);
        if (b[1] < a[1]) nx.push([b[1], a[1]]);
      }
      res = nx;
    }
    return res.filter((v) => v[1] - v[0] > 0.5);
  }
  const inIv = (iv, h) => iv.some((v) => h > v[0] && h < v[1]);

  DR.defaultSection = (p, axis = 'x') => {
    const lv = levelsWithRooms(p);
    const li0 = lv.includes(0) ? 0 : lv[0];
    const pts = [];
    roomsAt(p, li0).forEach((r) => r.pts.forEach((v) => pts.push(v)));
    if (!pts.length) return { axis, pos: 0 };
    const bb = G.bbox(pts);
    let pos = axis === 'x' ? (bb.y0 + bb.y1) / 2 : (bb.x0 + bb.x1) / 2;
    const st = p.items.find((it) => isStairs(it) && it.level >= 0);
    if (st && N.ITEMS[st.cat].stairs === 'straight') {
      const rot = (((st.rot || 0) % 180) + 180) % 180;
      const runAlongY = rot < 45 || rot > 135;
      // pjūvis per laiptus, kai jų žygis eina išilgai pjūvio linijos
      if ((axis === 'x' && !runAlongY) || (axis === 'y' && runAlongY)) pos = axis === 'x' ? st.y : st.x;
    }
    // nekirsti išilgai sienos
    const allW = lv.flatMap((l) => N.levelGeom(p, l).walls);
    for (let k = 0; k < 12; k++) {
      const hit = allW.some((w) => {
        const par = axis === 'x' ? Math.abs(w.a[1] - w.b[1]) < 1 : Math.abs(w.a[0] - w.b[0]) < 1;
        const c = axis === 'x' ? w.a[1] : w.a[0];
        return par && Math.abs(c - pos) < w.t / 2 + 25;
      });
      if (!hit) break;
      pos += 35;
    }
    return { axis, pos: Math.round(pos) };
  };
  DR.sectionRange = (p, axis) => {
    const pts = [];
    p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
    const bb = pts.length ? G.bbox(pts) : { x0: 0, x1: 1000, y0: 0, y1: 800 };
    return axis === 'x' ? [Math.ceil(bb.y0 + 5), Math.floor(bb.y1 - 5)] : [Math.ceil(bb.x0 + 5), Math.floor(bb.x1 - 5)];
  };

  function sectionOut(p, sec, S) {
    const out = new Out(S);
    const L = 'PJUVIAI';
    const pr = secFrame(sec);
    const dCut = pr.d0;
    const levels = levelsWithRooms(p);
    if (!levels.length) { out.tx(0, 0, 'Plane dar nėra patalpų', { h: TXT.l }); return { out, info: {} }; }
    const ext = p.settings.extWall;
    const top = N.topLevel(p);
    const lowest = levels[0];
    const ex = exteriorFaces(p);
    const struct = p.exterior.structure || 'SIE-01';
    const found = p.exterior.foundation || 'PAM-01';

    // intervalai pagal aukštus
    const roomIv = {};
    const lvlIv = {};
    levels.forEach((li) => {
      roomIv[li] = roomsAt(p, li).map((r) => ({ r, iv: cutInterval(r.pts, sec) })).filter((x) => x.iv.length);
      lvlIv[li] = mergeIv(roomIv[li].flatMap((x) => x.iv));
    });
    let hMin = Infinity, hMax = -Infinity;
    levels.forEach((li) => lvlIv[li].forEach((v) => { hMin = Math.min(hMin, v[0] - ext / 2); hMax = Math.max(hMax, v[1] + ext / 2); }));
    if (hMin === Infinity) { // pjūvio linija nekerta namo
      out.tx(0, 0, 'Pjūvio linija nekerta namo – pakeiskite padėtį', { h: TXT.l });
      return { out, info: {} };
    }
    // pamatų gylis
    // CED-02 (C2): juostinių pamatų padas pagal reljefą ir įšalą – N.Terrain.foundation (pakopos po 30 cm)
    let FD = null;
    try { FD = lowest >= 0 && found === 'PAM-01' && N.Terrain && N.Terrain.foundation ? N.Terrain.foundation(p) : null; } catch (e) { FD = null; }
    if (FD && !(FD.profile && FD.profile.length && FD.profile[0].base != null)) FD = null;
    const fdNear = (x, y) => { let b = null, dm = Infinity; for (const q of FD.profile) { const d = (q.q[0] - x) ** 2 + (q.q[1] - y) ** 2; if (d < dm) { dm = d; b = q; } } return b; };
    const planAt = (h) => [h * pr.hx[0] + dCut * pr.v[0], h * pr.hx[1] + dCut * pr.v[1]];
    // T58: šiltintos pamatų plokštės (PAM-02) aukščiai: zB – plokštės apačia, zE – sustorinto krašto apačia, ins – EPS storis, bot – skaldos apačia po kraštu
    const SPP = () => {
      const FL = N.Layers ? N.Layers.floor(p) : null, ins = N.insulOf(p).floor;
      const zB = FL ? -(FL[0].t + FL[1].t) : -11.5, base = FL ? FL[FL.length - 1].t : 20, zE = zB - 20;
      return { zB, zE, ins, base, bot: zE - ins - base };
    };
    const zBottomFound = lowest < 0 ? zOf(p, lowest) - 25 - 40 : found === 'PAM-03' ? -450 : found === 'PAM-02' ? SPP().bot - 5 : FD ? Math.min(-150, FD.baseMin) : -150;

    // 1. žemė
    const gx0 = hMin - out.u(16), gx1 = hMax + out.u(16);
    // T73: žemės paviršius pjūvio linijoje iš reljefo modelio – projektinis N.Terrain.ground, esamas N.Terrain.natural (punktyru), kaip fasaduose
    let gProf = null;
    if (N.Terrain && N.Terrain.ground && N.Terrain.natural) {
      const n = 96, hs = [hMin, hMax];
      for (let i = 0; i <= n; i++) hs.push(gx0 + ((gx1 - gx0) * i) / n);
      const H = [...new Set(hs)].sort((a, b) => a - b), at = (f) => H.map((h) => { const q = planAt(h); return [h, f(p, q[0], q[1])]; });
      const nw = at(N.Terrain.ground), exN = at(N.Terrain.natural);
      gProf = { nw, ex: exN, flat: nw.every((q, i) => Math.abs(q[1] - TER) < 1 && Math.abs(exN[i][1] - TER) < 1), same: nw.every((q, i) => Math.abs(q[1] - exN[i][1]) < 1) };
      const gz = (h) => { const q = planAt(h); return N.Terrain.ground(p, q[0], q[1]); };
      gProf.mark = (gz(hMin) + gz(hMax)) / 2;
    }
    if (gProf && !gProf.flat) {
      const bot = Math.min(zBottomFound - 60, ...gProf.nw.map((q) => q[1] - 60));
      out.pl(gProf.nw.concat([[gx1, bot], [gx0, bot]]), 'none', { f: 'url(#pat-earth)', pat: 'earth', L });
    } else out.rect(gx0, zBottomFound - 60, gx1, TER, 'none', { f: 'url(#pat-earth)', pat: 'earth', L });
    // 2. balti patalpų fonai
    levels.forEach((li) => {
      const z0 = zOf(p, li), h = LVL(p, li).height;
      lvlIv[li].forEach((v) => out.rect(v[0], z0 - (li < 0 ? 25 : 0), v[1], z0 + h, 'none', { f: '#ffffff', L }));
    });
    // 3. matomi paviršiai už pjūvio
    const faces = ex.faces.filter((f) => !(f.li < 0)).concat(interiorFaces(p));
    const vis = [];
    for (const f of faces) {
      const nd = f.n[0] * pr.v[0] + f.n[1] * pr.v[1];
      if (nd <= 0.02) continue;
      const P = clipFace(f.P, pr, dCut - 0.5);
      if (P.length < 3) continue;
      vis.push({ f, P, d: P.reduce((s, q) => s + pr.d(q[0], q[1]), 0) / P.length + (f.kind === 'win' || f.kind === 'door' ? 0.4 : 0) });
    }
    vis.sort((a, b) => a.d - b.d);
    for (const { f, P } of vis) {
      let P2 = P.map((q) => [pr.h(q[0], q[1]), q[2]]);
      if (!f.kind.startsWith('i') && f.kind !== 'win' && f.kind !== 'door') P2 = clipZ(P2, TER);
      if (P2.length < 3) continue;
      const ff = Object.assign({}, f);
      if (!f.inner && !f.kind.startsWith('i') && f.kind !== 'win' && f.kind !== 'door') { ff.f = mix(f.f || '#ffffff', 0.45); ff.pat = null; ff.st = 'thin'; }
      drawFace(out, ff, P2, L);
    }

    // 4. pjaunami elementai
    const CUT_EXT = '#6b7079', CUT_INT = '#b3b7bd', SLAB = '#9ba0a8', CONC = '#8a8f97';
    const insT = struct === 'SIE-04' ? ext - 4 : Math.max(0, ext - 27);
    // perdangos
    const stairsHoles = (li) => mergeIv(p.items.filter((it) => it.level === li && isStairs(it) && !(N.stairPartial && N.stairPartial(it))).flatMap((it) => cutInterval(N.stairHoleOutline ? N.stairHoleOutline(it) : itemFoot(it), sec)));
    const slabOf = (li) => {
      const Lv = LVL(p, li), z0 = zOf(p, li);
      // ties išorinėmis sienomis plokštė tęsiasi iki sienos vidurio + t/2
      return mergeIv(lvlIv[li].map((v) => [v[0] - ext / 2 + 0.1, v[1] + ext / 2 - 0.1])).map((v) => ({ v, z0: z0 + Lv.height, z1: z0 + Lv.height + Lv.slab }));
    };
    // pastogė (attic.js): perdanga tik virš horizontalių lubų, nuožulnios lubos – linija, sienos – iki stogo / lubų
    const AKs = N.Attic && N.Attic.info(p);
    const secPt = (h) => [pr.v[0] * pr.d0 + pr.hx[0] * h, pr.v[1] * pr.d0 + pr.hx[1] * h]; // plano taškas pjūvio linijoje
    const atticLow = (li) => {
      if (!AKs || AKs.li !== li || !lvlIv[li]) return [];
      const res = [];
      lvlIv[li].forEach(([a, b]) => {
        let run = null;
        for (let h = a - ext / 2; h <= b + ext / 2 + 0.1; h += 5) {
          const low = N.Attic.ceilAt(p, ...secPt(h)) < AKs.H - 0.5;
          if (low && run === null) run = h;
          if (!low && run !== null) { res.push([run, h]); run = null; }
        }
        if (run !== null) res.push([run, b + ext / 2]);
      });
      return res;
    };
    if (AKs && lvlIv[AKs.li]) {
      const z0a = zOf(p, AKs.li);
      lvlIv[AKs.li].forEach(([a, b]) => {
        let prev = null;
        for (let h = a; h <= b + 0.1; h += 5) {
          const q = secPt(h), c = N.Attic.inWall(p, ...q) ? null : N.Attic.ceilAt(p, ...q);
          const cur = c != null && c < AKs.H - 0.5 ? [h, z0a + Math.max(0, c)] : null;
          if (prev && cur) out.ln(prev, cur, 'cut', { L, col: '#6b7079' });
          prev = cur;
        }
      });
    }
    const atticTop = (li, w, h0, h1, zt) => {
      if (!AKs || AKs.li !== li) return null;
      const z0a = zOf(p, li), f = (h) => (w.ext ? Math.min(zt - z0a, N.Attic.under(p, ...secPt(h))) : Math.min(AKs.H, N.Attic.ceilAt(p, ...secPt(h))));
      return [z0a + Math.max(0, f(h0)), z0a + Math.max(0, f(h1))];
    };
    // T57: perdangos tipas pjūvio vietoje – kaip core/structure.js slabsD: tarpaukštinė, viršutinio aukšto lubos po šlaitiniu stogu ir dalis po atskiru
    // šlaitiniu stogu – projekto tipas (p.exterior.slabType); plokščias stogas, terasa ir atvira dalis – monolitinė g/b PER-01; pastogė – sąvaržos
    const slabType = (p.exterior && p.exterior.slabType) || 'PER-01', rtS = (N.ROOF_TYPES || {})[p.roof.type] || {};
    const RPs = N.RoofGeo && N.RoofGeo.parts ? N.RoofGeo.parts(p) : [];
    const upIv = (li) => mergeIv((lvlIv[li + 1] || []).map((v) => [v[0] - ext, v[1] + ext]));
    const slabCode = (li, h) => {
      if (AKs && AKs.li === li) return 'attic';
      if (inIv(upIv(li), h)) return slabType;
      const q = secPt(h), rp = RPs.find((x) => x.level === li && x.rooms.some((r) => G.inPoly(q, r.pts)));
      if (rp) return ((N.ROOF_TYPES || {})[(rp.R || {}).type] || {}).flat ? 'PER-01' : slabType;
      if (li < top || rtS.flat) return 'PER-01';
      return N.Core && N.Core.Structure && N.Core.Structure.ceilTimber && N.Core.Structure.ceilTimber(p, li) ? 'PER-03' : slabType; // T77: medinės lubos – tik pasirinkus
    };
    const slabRuns = (li, w) => {
      const bp = [w[0], w[1]];
      upIv(li).forEach((v) => bp.push(v[0], v[1]));
      RPs.filter((x) => x.level === li).forEach((x) => x.rooms.forEach((r) => cutInterval(r.pts, sec).forEach((v) => bp.push(v[0], v[1]))));
      const s = [...new Set(bp.filter((b) => b >= w[0] && b <= w[1]))].sort((a, b) => a - b), runs = [];
      for (let i = 0; i + 1 < s.length; i++) {
        if (s[i + 1] - s[i] < 0.5) continue;
        const code = slabCode(li, (s[i] + s[i + 1]) / 2), l = runs[runs.length - 1];
        if (l && l.code === code) l.v[1] = s[i + 1]; else runs.push({ v: [s[i], s[i + 1]], code });
      }
      return runs;
    };
    // sluoksniai – details.js N.Layers (medinė perdanga: grindys, OSB, sijos su vata, tašai, GK; laikantis sluoksnis užpildo likusį storį)
    const LAYST = { floor: ['#e2c597', 'wood'], wood: ['#ecd9ae', 'wood'], wool: ['#f5ecbd', 'ins'], eps: ['#f7f2cf', 'eps'], screed: ['#e0e1e4', null], rc: [SLAB, 'conc'], air: ['#ffffff', null], gk: ['#fafafa', null], plaster: ['#f4efe6', null] };
    const drawSlab = (li, w, z0, z1, code) => {
      if (code === 'PER-01' || !N.Layers) return out.rect(w[0], z0, w[1], z1, 'cut', code === 'PER-01' ? { f: SLAB, pat: 'conc', L, slab: code } : { f: '#ecd9ae', pat: 'wood', L, slab: code });
      const pp = Object.assign({}, p, { exterior: Object.assign({}, p.exterior, { slabType: 'PER-02' }) });
      const Ls = (code === 'attic' ? N.Layers.ceiling(p, li) : N.Layers.slab(pp, li)).filter((x) => x.t > 0);
      const rest = Ls.filter((x) => x.k !== 'str').reduce((s2, x) => s2 + x.t, 0);
      const T = Ls.map((x) => (x.k === 'str' && code !== 'attic' ? Math.max(0, z1 - z0 - rest) : x.t));
      let z = code === 'attic' ? Math.min(z1, z0 + T.reduce((a, b) => a + b, 0)) : z1; // pastogės sąvaržos – nuo lubų aukščio į viršų
      const zTop = z;
      Ls.forEach((x, i) => {
        const zb = Math.max(z0, z - T[i]);
        if (z - zb > 0.05) { const st = LAYST[x.m] || ['#ffffff', null]; out.rect(w[0], zb, w[1], z, 'thin', { f: st[0], pat: st[1], L, slab: code, mat: x.m }); }
        z = zb;
      });
      out.rect(w[0], z0, w[1], zTop, 'cut', { L, slab: code });
    };
    levels.forEach((li) => {
      const holes = (li < top || p.roof.type === 'terrace' ? stairsHoles(li) : []).concat(atticLow(li));
      slabOf(li).forEach(({ v, z0, z1 }) => {
        subIv([v], holes).forEach((w) => slabRuns(li, w).forEach((r) => drawSlab(li, r.v, z0, z1, r.code)));
      });
    });
    // grindų plokštė ant grunto / rūsio grindys
    const baseIv = mergeIv(lvlIv[lowest].map((v) => [v[0] - ext / 2, v[1] + ext / 2]));
    if (lowest < 0) {
      const zb = zOf(p, lowest);
      baseIv.forEach((v) => {
        out.rect(v[0], zb - 25, v[1], zb, 'cut', { f: CONC, pat: 'conc', L });
        out.rect(v[0] - 20, zb - 25 - 40, v[1] + 20, zb - 25, 'cut', { f: CONC, pat: 'conc', L });
      });
      // 1 aukšto grindys virš rūsio dengia rūsio perdanga; likusioje dalyje – plokštė ant grunto
      if (lvlIv[0]) {
        const rest = subIv(mergeIv(lvlIv[0].map((v) => [v[0] - ext / 2, v[1] + ext / 2])), baseIv);
        rest.forEach((v) => out.rect(v[0], -30, v[1], 0, 'cut', { f: SLAB, pat: 'conc', L }));
      }
    } else {
      baseIv.forEach((v) => {
        if (found === 'PAM-02') {
          // T58: ŠPP sluoksniai iš N.Layers.floor (kaip mazge M-1): grindų danga + g/b plokštė, EPS = N.insulOf(p).floor, skalda; kraštas sustorintas 20 cm
          const P2 = SPP(), ew = Math.min(60, (v[1] - v[0]) / 2);
          out.rect(v[0], P2.zB, v[1], 0, 'cut', { f: CONC, pat: 'conc', L });
          if (v[1] - v[0] > 2 * ew + 0.5) {
            out.rect(v[0] + ew, P2.zB - P2.ins, v[1] - ew, P2.zB, 'cut', { f: '#f1e6a6', pat: 'ins', L, insul: P2.ins });
            out.rect(v[0] + ew, P2.zB - P2.ins - P2.base, v[1] - ew, P2.zB - P2.ins, 'thin', { f: '#e9e3d6', pat: 'gravel', L });
          }
          [[v[0], v[0] + ew], [v[1] - ew, v[1]]].forEach(([a, b]) => {
            out.rect(a, P2.zE, b, P2.zB, 'cut', { f: CONC, pat: 'conc', L });
            out.rect(a, P2.zE - P2.ins, b, P2.zE, 'cut', { f: '#f1e6a6', pat: 'ins', L, insul: P2.ins });
            out.rect(a, P2.zE - P2.ins - P2.base, b, P2.zE - P2.ins, 'thin', { f: '#e9e3d6', pat: 'gravel', L });
          });
        } else {
          out.rect(v[0], -15, v[1], 0, 'cut', { f: SLAB, pat: 'conc', L });
          out.rect(v[0], -30, v[1], -15, 'cut', { f: '#f1e6a6', pat: 'ins', L });
        }
      });
    }
    // sienos
    const hydroH = [];
    levels.forEach((li) => {
      const g = N.levelGeom(p, li);
      const Lv = LVL(p, li), z0 = zOf(p, li);
      const inside = (h) => inIv(lvlIv[li], h);
      for (const w of g.walls) {
        if (w.kind === 'fence') continue;
        const Lw = G.dist(w.a, w.b);
        if (Lw < 2) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const e = w.t / 2;
        const A = [w.a[0] - u[0] * e, w.a[1] - u[1] * e], B = [w.b[0] + u[0] * e, w.b[1] + u[1] * e];
        const rect = [[A[0] + n[0] * e, A[1] + n[1] * e], [B[0] + n[0] * e, B[1] + n[1] * e], [B[0] - n[0] * e, B[1] - n[1] * e], [A[0] - n[0] * e, A[1] - n[1] * e]];
        const iv = cutInterval(rect, sec);
        if (!iv.length) continue;
        // kur linija kerta ašį
        const ci = cutInterval([w.a, w.b, [w.b[0] + n[0] * 0.01, w.b[1] + n[1] * 0.01], [w.a[0] + n[0] * 0.01, w.a[1] + n[1] * 0.01]], sec);
        // atstumas išilgai sienos nuo a iki pjūvio linijos
        let sAlong = null;
        if (ci.length) {
          const uv = u[0] * pr.v[0] + u[1] * pr.v[1];
          if (Math.abs(uv) > 0.05) sAlong = (dCut - (w.a[0] * pr.v[0] + w.a[1] * pr.v[1])) / uv;
        }
        const zTop0 = z0 + (w.ext ? Lv.height + Lv.slab : Lv.height);
        let op = null;
        if (sAlong != null) for (const at of g.openings) if (at.wall === w && Math.abs(sAlong - at.along) < at.o.w / 2) op = at.o;
        for (const [h0, h1] of iv) {
          const AT2 = atticTop(li, w, h0, h1, zTop0), zTop = AT2 ? Math.min(...AT2) : zTop0;
          if (AT2 && Math.abs(AT2[0] - AT2[1]) > 0.5) out.pl([[h0, zTop], [h1, zTop], [h1, AT2[1]], [h0, AT2[0]]], 'cut', { f: w.ext ? CUT_EXT : CUT_INT, L });
          const segs = [];
          if (op) {
            const sill = Math.max(0, op.sill || 0), head = Math.min(Lv.height, sill + op.h);
            if (sill > 0.5) segs.push([z0, z0 + sill]);
            if (zTop > z0 + head + 0.5) segs.push([z0 + head, zTop]);
          } else segs.push([z0, zTop]);
          const outerLeft = w.ext && !inside(h0 - 12), outerRight = w.ext && !inside(h1 + 12);
          for (const [za, zb] of segs) {
            if (w.ext) {
              out.rect(h0, za, h1, zb, 'cut', { f: CUT_EXT, pat: struct === 'SIE-04' ? null : 'block', L });
              if (insT > 0 && li >= 0) {
                if (outerLeft) out.rect(h0, za, h0 + insT, zb, 'thin', { f: '#f1e6a6', pat: 'ins', L });
                if (outerRight) out.rect(h1 - insT, za, h1, zb, 'thin', { f: '#f1e6a6', pat: 'ins', L });
                out.rect(h0, za, h1, zb, 'cut', { L });
              }
            } else out.rect(h0, za, h1, zb, 'cut', N.isBearingWall(w) ? { f: '#d6a99c', pat: 'hatch45', L } : { f: CUT_INT, L }); // T34: laikanti vidinė – mūras
          }
          if (op) {
            const sill = Math.max(0, op.sill || 0), head = Math.min(Lv.height, sill + op.h);
            if (op.kind === 'window') {
              const m = (h0 + h1) / 2;
              out.rect(m - 4, z0 + sill, m + 4, z0 + head, 'thin', { f: '#ffffff', L });
              out.ln([m, z0 + sill + 4], [m, z0 + head - 4], 'thin', { L, col: '#4f9de0' });
              if (sill > 5 && w.ext) {
                const outer = outerLeft ? h0 : outerRight ? h1 : null;
                if (outer != null) out.rect(outerLeft ? outer - 5 : outer, z0 + sill - 4, outerLeft ? outer + 4 : outer + 5, z0 + sill, 'thin', { f: '#9aa0a6', L });
              }
            } else out.rect(h0 + w.t * 0.3, z0 + head - 3, h1 - w.t * 0.3, z0 + head, 'thin', { f: '#ffffff', L });
            // angos apačios ir viršaus aukščio žymos lauko pusėje
            if (w.ext && (outerLeft || outerRight)) {
              const xo = outerLeft ? h0 : h1, dir = outerLeft ? -1 : 1, Lm = out.u(7.5);
              const mk = (z, top) => {
                out.ln([xo, z], [xo + dir * Lm, z], 'dim', { L: 'MATMENYS' });
                out.ln([xo + dir * Lm * 0.82, z], [xo + dir * Lm * 0.82 - dir * out.u(0.9), z + out.u(0.9)], 'dim', { L: 'MATMENYS' });
                out.tx(xo + dir * out.u(0.8), z + (top ? out.u(0.6) : -out.u(2.2)), lvTxt(z), { h: 1.7, a: dir > 0 ? 'start' : 'end', L: 'MATMENYS', halo: true });
              };
              if (op.kind === 'window' && sill > 5) mk(z0 + sill, false);
              mk(z0 + head, true);
            }
          }
          // pamatai po apatinio aukšto sienomis
          const overBase = lowest < 0 && li === 0 && inIv(mergeIv(lvlIv[lowest].map((v) => [v[0] - ext, v[1] + ext])), (h0 + h1) / 2);
          const bearW = !N.isBearingWall || N.isBearingWall(w); // T26: pertvaros (< 15 cm) – be pamato, ant grindų plokštės
          if (bearW && (li === lowest || (li === 0 && lowest < 0 && !overBase))) {
            if (li < 0) {
              if (w.ext) hydroH.push(outerLeft ? h0 : outerRight ? h1 : null);
            } else if (found === 'PAM-01') {
              // pado gylis pjūvio vietoje: išorinė siena – artimiausias pamatų profilio taškas, vidinė – sekliausia pakopa
              let zb = -150;
              if (FD) {
                const P = sAlong != null ? [w.a[0] + u[0] * sAlong, w.a[1] + u[1] * sAlong] : [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
                zb = w.ext ? fdNear(P[0], P[1]).base : FD.baseMax;
              }
              out.rect(h0, zb + 30, h1, z0 - (w.ext ? 0 : 15), 'cut', { f: CONC, pat: 'conc', L });
              out.rect(h0 - 15, zb, h1 + 15, zb + 30, 'cut', { f: CONC, pat: 'conc', L });
            } else if (found === 'PAM-03') {
              out.rect(h0, -90, h1, z0 - 15, 'cut', { f: CONC, pat: 'conc', L }); // rostverkas; poliai – žemiau, iš N.Core.piles (T60)
            }
          }
        }
      }
    });
    // T60: poliai – tikras išdėstymas N.Core.piles (tas pats sąmatoje, pamatų plane ir 3D). Polis, kurį kerta pjūvio plokštuma (|d − d0| ≤ 15 cm), –
    // pjūvis; už plokštumos (žiūrimoje pusėje) – nematomas kontūras punktyru, kiekvienoje vietoje tik artimiausias plokštumai
    if (found === 'PAM-03' && lowest >= 0 && N.Core && N.Core.piles) {
      const PR = 15, cutH = [], behind = [];
      N.Core.piles(p).list.forEach((o) => {
        const d = pr.d(o.x, o.y) - dCut, h = pr.h(o.x, o.y);
        if (h < hMin - PR || h > hMax + PR) return;
        if (Math.abs(d) <= PR) cutH.push(h);
        else if (d < 0) { const b = behind.find((x) => Math.abs(x.h - h) < 2 * PR); if (!b) behind.push({ h, d }); else if (d > b.d) Object.assign(b, { h, d }); }
      });
      behind.filter((b) => !cutH.some((h) => Math.abs(h - b.h) < 2 * PR)).forEach((b) => out.rect(b.h - PR, -450, b.h + PR, -90, 'hid', { L, pile: 'behind' }));
      cutH.forEach((m) => {
        out.rect(m - PR, -450, m + PR, -90, 'cut', { f: CONC, pat: 'conc', L, pile: 'cut' });
        const zz = -450, s = 8;
        out.pl([[m - 25, zz], [m - 8, zz], [m - 3, zz + s], [m + 3, zz - s], [m + 8, zz], [m + 25, zz]], 'thin', { c: false, L, f: 'none' });
      });
    }
    // hidroizoliacija rūsio išorėje
    if (lowest < 0) {
      const zb = zOf(p, lowest) - 25;
      hydroH.filter((h) => h != null).forEach((h) => {
        const left = !inIv(lvlIv[lowest], h - 12);
        out.rect(left ? h - 1.5 : h, zb, left ? h : h + 1.5, TER + 15, 'none', { f: '#111317', L });
      });
    }
    // pakopinis pamatų padas už pjūvio plokštumos (artimiausia lygiagreti išorinė siena) ir įšalo riba
    if (FD) {
      if (FD.stepped) {
        let best = null;
        FD.profile.forEach((q) => {
          const d = pr.d(q.q[0], q.q[1]) - dCut;
          if (d >= -2) return; // tik už pjūvio (žiūrima į -v)
          (best = best || new Map());
          const k = Math.round(d / 20);
          if (!best.has(k)) best.set(k, []);
          best.get(k).push(q);
        });
        if (best) {
          // eilė, lygiagreti pjūviui, arčiausiai plokštumos ir apimanti didžiausią pločio dalį
          const rng = (a) => Math.max(...a.map((q) => q.base)) - Math.min(...a.map((q) => q.base));
          const cand = [...best.entries()].filter(([, a]) => a.length >= 3).sort((a, b) => rng(b[1]) - rng(a[1]) || b[0] - a[0])[0];
          if (cand) {
            const pts = cand[1].map((q) => ({ h: pr.h(q.q[0], q.q[1]), b: q.base, len: q.len })).sort((a, b) => a.h - b.h);
            const line = [];
            pts.forEach((q, i) => {
              const h0 = i ? (pts[i - 1].h + q.h) / 2 : q.h - q.len / 2, h1 = i < pts.length - 1 ? (q.h + pts[i + 1].h) / 2 : q.h + q.len / 2;
              if (line.length && line[line.length - 1][1] !== q.b) line.push([h0, q.b]); else if (!line.length) line.push([h0, q.b]);
              line.push([h1, q.b]);
            });
            const cl = line.map((q) => [Math.max(gx0, Math.min(gx1, q[0])), q[1]]).filter((q, i, A) => !i || q[0] !== A[i - 1][0] || q[1] !== A[i - 1][1]);
            out.pl(cl, 'hid', { c: false, L, dash: true, col: '#5d6573' });
            // užrašas virš ilgiausios pakopos vidurio
            let dp = null;
            for (let i = 1; i < cl.length; i++) if (cl[i][1] === cl[i - 1][1] && (!dp || cl[i][0] - cl[i - 1][0] > dp[2])) dp = [(cl[i][0] + cl[i - 1][0]) / 2, cl[i][1], cl[i][0] - cl[i - 1][0]];
            const lo = dp ? [dp[0], dp[1] + out.u(1.6)] : [(cl[0][0] + cl[cl.length - 1][0]) / 2, Math.min(...cl.map((q) => q[1])) - out.u(3.2)];
            out.tx(lo[0], lo[1], 'Pakopinis pamatų padas (už pjūvio), pakopos po 300 mm', { h: 1.8, a: 'middle', L: 'MATMENYS', col: '#5d6573', halo: true });
          }
        }
      }
      // įšalo riba: Hf žemiau gretimos žemės, už namo kontūro
      const seg = (ha, hb) => {
        const n = Math.max(2, Math.ceil(Math.abs(hb - ha) / 50)), P = [];
        for (let i = 0; i <= n; i++) { const h = ha + ((hb - ha) * i) / n, q = planAt(h); P.push([h, N.Terrain.ground(p, q[0], q[1]) - FD.Hf]); }
        out.pl(P, 'thin', { c: false, L, dash: true, col: '#2a6fb0' });
      };
      seg(gx0, hMin - 5); seg(hMax + 5, gx1);
      const zl = N.Terrain.ground(p, ...planAt(gx0)) - FD.Hf;
      out.tx(gx0 - out.u(1), zl - out.u(0.6), 'įšalo riba (' + N.fmtN(FD.Hf / 100, 1) + ' m)', { h: 1.8, a: 'end', L: 'MATMENYS', col: '#2a6fb0', halo: true });
    }
    // laiptai
    const terrTop = p.roof.type === 'terrace';
    const stairCut = []; // laiptų pjūviui (DR.kinds.stairs): nubraižytų laiptų profilis
    levels.forEach((li) => {
      if (li > top || (li === top && !terrTop)) return;
      const LtS = LVL(p, top);
      const z0 = zOf(p, li), z1 = li < top ? zOf(p, li + 1) : zOf(p, top) + LtS.height + LtS.slab + 25;
      p.items.filter((it) => it.level === li && isStairs(it)).forEach((it) => {
        const iv = cutInterval(itemFoot(it), sec);
        if (!iv.length) return;
        const [h0, h1] = iv[0];
        const rise = z1 - z0;
        const n = Math.max(3, Math.round(rise / 17.5));
        const rot = (((it.rot || 0) % 180) + 180) % 180;
        const runAlongY = rot < 45 || rot > 135;
        const parallel = Math.abs(runAlongY ? pr.hx[1] : pr.hx[0]) > 0.7;
        const kindS = N.ITEMS[it.cat].stairs;
        // laiptų pjūvis per pirmą L / U maršą: atskiras L–L arba esamas pjūvis, kuris jau eina išilgai to maršo (DR.stairSection → existing)
        const flight = (kindS === 'L' || kindS === 'U' || kindS === 'Lw' || kindS === 'Uw') && (sec.stairs === it.id || (!sec.stairs && sec.name && ((st0) => st0 && st0.stairs === it.id && st0.existing === sec.name)(DR.stairSection(p))));
        if (!flight && (!parallel || kindS !== 'straight')) {
          out.rect(h0, z0, h1, z1, 'hid', { L });
          out.ln([h0, z0], [h1, z1], 'hid', { L });
          return;
        }
        // N.stairGeom (stairs.js): pakopų skaičius, aukštis ir gylis – tie patys kaip normų patikroje; lipama −y kryptimi (vietinė ašis)
        const sgm = N.stairGeom ? N.stairGeom(it, p) : null;
        const ang = ((it.rot || 0) * Math.PI) / 180, uy = [-Math.sin(ang), Math.cos(ang)], dmS = N.itemDims(it);
        const hAt = (q) => q[0] * pr.hx[0] + q[1] * pr.hx[1];
        const hBot = hAt([it.x + uy[0] * dmS.d / 2, it.y + uy[1] * dmS.d / 2]), dirH = hAt([it.x - uy[0] * dmS.d / 2, it.y - uy[1] * dmS.d / 2]) >= hBot ? 1 : -1;
        const nS = sgm ? sgm.n : n, rh = rise / nS, run = sgm ? sgm.b : (h1 - h0) / nS;
        const hb = Math.max(h0, Math.min(h1, hBot)) === hBot ? hBot : dirH > 0 ? h0 : h1;
        const X = (k) => hb + dirH * k;
        // L / U: pjūvyje matomas pirmas maršas (kiek telpa iki aikštelės / posūkio), likusi dalis – punktyru
        const nV = flight ? Math.max(2, Math.min(nS, Math.floor((h1 - h0 - 10) / Math.max(1, run)) + 1)) : nS;
        const pts = [[X(0), z0]];
        for (let i = 0; i < nV; i++) { pts.push([X(i * run), z0 + (i + 1) * rh]); if (i < nV - 1) pts.push([X((i + 1) * run), z0 + (i + 1) * rh]); }
        const span = (nS - 1) * run, waist = 15 / Math.cos(Math.atan2(rise, Math.max(1, span)));
        if (nV < nS) {
          const sV = (nV - 1) * run, zV = z0 + nV * rh;
          pts.push([X(sV + 10), zV]); pts.push([X(sV + 10), zV - waist]); pts.push([X(run), z0 - waist + rh * 0.2]);
          out.pl(pts, 'cut', { f: CUT_INT, L });
          out.ln([X(sV + 10), zV], [X(sV + 10), z1], 'hid', { L }); out.tx(X(sV + 14), (zV + z1) / 2, 'posūkis / aikštelė', { h: 1.6, a: dirH > 0 ? 'start' : 'end', L: 'TEKSTAS', col: '#5d6573', halo: true });
        } else {
          pts.push([X(span + 8), z1]); pts.push([X(span + 8), z1 - waist]); pts.push([X(run), z0 - waist + rh * 0.2]);
          out.pl(pts, 'cut', { f: CUT_INT, L });
        }
        // turėklas (stairGeom().rail.h, numatyta 90 cm) – virš pakopų briaunų linijos
        const railH = sgm && sgm.rail && sgm.rail.h ? sgm.rail.h : 90;
        const spanV = (nV - 1) * run, zTopV = z0 + nV * rh;
        out.ln([X(run / 2), z0 + rh + railH], [X(Math.max(run / 2, spanV - run / 2)), zTopV - rh + railH], 'view', { L });
        stairCut.push({ it, sg: sgm, li, z0, z1: nV < nS ? zTopV : z1, rise, rh, run, n: nS, nV, X, dirH, hb, span: spanV, railH });
      });
    });
    // stogas
    const topHoles = terrTop ? mergeIv(p.items.filter((it) => it.level === top && isStairs(it)).flatMap((it) => cutInterval(itemFoot(it), sec)).map((v) => [v[0] - 15, v[1] + 15])) : [];
    const roofSegs = [];
    ex.slabs.forEach((s) => {
      if (s.kind === 'exitwalls') {
        cutInterval(s.rect, sec).forEach((v) => [v[0], v[1]].forEach((hh) => out.rect(hh - 10, s.z0, hh + 10, s.z1, 'cut', { f: CUT_EXT, L })));
        return;
      }
      // plokštumos ir viršutinio daugiakampio sankirta
      const P = s.pts;
      const hits = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        const da = pr.d(a[0], a[1]) - dCut - 0.013, db = pr.d(b[0], b[1]) - dCut - 0.013;
        if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
          const t = da / (da - db);
          const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
          hits.push([pr.h(q[0], q[1]), q[2]]);
        }
      }
      if (hits.length < 2) return;
      hits.sort((a, b) => a[0] - b[0]);
      const A = hits[0], B = hits[hits.length - 1];
      const th = s.thick;
      if (s.kind === 'exposed') {
        out.rect(A[0], A[1] - th, B[0], A[1], 'cut', { f: s.terr ? '#c9b08a' : '#2f3236', L });
        return;
      }
      if (s.kind === 'flat' && topHoles.length) {
        subIv([[A[0], B[0]]], topHoles).forEach((v) => {
          out.rect(v[0], A[1] - th, v[1], A[1], 'cut', { f: '#f1e6a6', pat: 'ins', L });
          out.ln([v[0], A[1]], [v[1], A[1]], 'gr', { L, col: s.cover || '#3b3f45' });
        });
        return;
      }
      roofSegs.push({ A, B, th, cover: s.cover });
    });
    // šlaitų pjūviai: rodoma tik viršutinė gaubtinė (L formos namo sparnų stogai susikerta slėnyje, o ne kryžmai)
    {
      const zAtS = (g, h) => g.A[1] + ((g.B[1] - g.A[1]) * (h - g.A[0])) / ((g.B[0] - g.A[0]) || 1);
      roofSegs.forEach((g) => {
        let vis = [[g.A[0], g.B[0]]];
        roofSegs.forEach((o) => {
          if (o === g) return;
          const h0 = Math.max(g.A[0], o.A[0]), h1 = Math.min(g.B[0], o.B[0]);
          if (h1 - h0 < 1) return;
          const f0 = zAtS(g, h0) - zAtS(o, h0), f1 = zAtS(g, h1) - zAtS(o, h1), tol = -2;
          if (f0 >= tol && f1 >= tol) return;
          if (f0 < tol && f1 < tol) { vis = subIv(vis, [[h0, h1]]); return; }
          const hx = h0 + ((h1 - h0) * (tol - f0)) / (f1 - f0);
          vis = subIv(vis, [f0 < tol ? [h0, hx] : [hx, h1]]);
        });
        vis.forEach(([a, b]) => {
          const A2 = [a, zAtS(g, a)], B2 = [b, zAtS(g, b)];
          out.pl([A2, B2, [B2[0], B2[1] - g.th], [A2[0], A2[1] - g.th]], 'cut', { f: '#f1e6a6', pat: 'ins', L });
          out.ln(A2, B2, 'gr', { L, col: g.cover || '#3b3f45' });
        });
      });
    }
    // parapetai plokščiam stogui
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    if (rt.flat) {
      const Lt = LVL(p, top), yb = zOf(p, top) + Lt.height + Lt.slab;
      const terr = p.roof.type === 'terrace';
      lvlIv[top].forEach((v) => {
        [v[0], v[1]].forEach((hh) => {
          out.rect(hh - ext / 2, yb, hh + ext / 2, yb + (terr ? 40 : 70), 'cut', { f: CUT_EXT, L });
          if (terr) out.ln([hh, yb + 40], [hh, yb + 135], 'cover', { L, col: '#5b5f66' });
        });
      });
    }
    // atvirų stogų parapetai – tik ten, kur pjūvis kerta atvirą dalį (N.RoofGeo.exposed, kaip 3D: ne po atskiru stogu, ne rūsio danga)
    const EXP = N.RoofGeo && N.RoofGeo.exposed ? N.RoofGeo.exposed(p) : null;
    const onExposed = (li, hh, inward) => {
      if (!EXP) return true;
      const h2 = hh + inward * 5, q = [pr.hx[0] * h2 + pr.v[0] * dCut, pr.hx[1] * h2 + pr.v[1] * dCut];
      return EXP.some((E) => E.level === li && !E.ground && E.rects.some((X) => q[0] >= X.r[0] - 1 && q[0] <= X.r[2] + 1 && q[1] >= X.r[1] - 1 && q[1] <= X.r[3] + 1));
    };
    levels.forEach((li) => {
      if (li >= top) return;
      const ivU = lvlIv[li + 1] || [];
      const z = zOf(p, li + 1);
      const terr = p.roof.exposed === 'terrace';
      lvlIv[li].forEach((v) => [v[0], v[1]].forEach((hh) => {
        if (inIv(mergeIv(ivU.map((q) => [q[0] - ext, q[1] + ext])), hh)) return;
        if (!onExposed(li, hh, hh === v[0] ? 1 : -1)) return;
        out.rect(hh - ext / 2, z, hh + ext / 2, z + (terr ? 18 : 35), 'cut', { f: CUT_EXT, L });
        if (terr) out.ln([hh, z + 18], [hh, z + 110], 'cover', { L, col: '#5b5f66' });
      }));
    });
    if (gProf && !gProf.flat) {
      out.pl(gProf.nw, 'gr', { L, c: false, ground: 'design' });
      if (!gProf.same) out.pl(gProf.ex, 'thin', { L, c: false, dash: true, col: '#6b7280', ground: 'natural' });
    } else out.ln([gx0, TER], [gx1, TER], 'gr', { L });

    // kambarių pavadinimai ir aukščiai
    levels.forEach((li) => {
      const z0 = zOf(p, li), h = LVL(p, li).height;
      const seen = new Set();
      roomIv[li].forEach(({ r, iv }) => {
        iv.forEach((v) => {
          if (v[1] - v[0] < out.u(14)) return;
          const key = r.id;
          if (seen.has(key)) return;
          seen.add(key);
          const m = (v[0] + v[1]) / 2;
          const name = r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
          out.tx(m, z0 + h * 0.52, name, { h: TXT.s, b: true, L: 'TEKSTAS', halo: true });
          out.tx(m, z0 + h * 0.52 - out.u(3.6), 'h = ' + (h / 100).toFixed(2).replace('.', ',') + ' m', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
        });
      });
    });

    // matmenys
    const marks = [{ z: gProf && !gProf.flat ? Math.round(gProf.mark) : TER, t: gProf && !gProf.flat ? 'Vid. žemė' : 'Žemė' }];
    levels.forEach((li) => {
      marks.push({ z: zOf(p, li), t: N.levelShort(li) + (li < 0 ? ' rūsio grindys' : ' a. grindys') });
      marks.push({ z: zOf(p, li) + LVL(p, li).height, t: N.levelShort(li) + (li < 0 ? ' rūsio lubos' : ' a. lubos') });
    });
    const rz = ex.slabs.filter((s) => s.kind === 'roof' || s.kind === 'flat').flatMap((s) => s.pts.map((q) => q[2]));
    if (rz.length) marks.push({ z: Math.max(...rz), t: rt.flat ? 'Stogas' : 'Kraigas' });
    if (lowest >= 0 && FD) { marks.push({ z: FD.baseMin, t: 'Pamatų padas' + (FD.stepped ? ' (žemiausia pakopa)' : '') }); if (FD.stepped && FD.baseMax !== FD.baseMin) marks.push({ z: FD.baseMax, t: 'Aukščiausia pakopa' }); }
    else if (lowest >= 0) marks.push({ z: found === 'PAM-03' ? -450 : found === 'PAM-02' ? SPP().bot : -150, t: 'Pamatų padas' });
    else marks.push({ z: zOf(p, lowest) - 65, t: 'Pamatų padas' });
    marks.sort((a, b) => a.z - b.z);
    chain(out, marks.map((m) => m.z), { dir: 'v', at: hMin - out.u(9), from: hMin - out.u(3), side: 1 });
    placeMarks(out, marks, hMax + out.u(9));
    // horizontali grandinė – sienų kraštai pirmame (arba žemiausiame antžeminiame) aukšte
    const lh = levels.includes(0) ? 0 : lowest;
    const tk = [];
    const g0 = N.levelGeom(p, lh);
    for (const w of g0.walls) {
      if (w.kind === 'fence') continue;
      const Lw = G.dist(w.a, w.b); if (Lw < 2) continue;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]], e = w.t / 2;
      const rect = [[w.a[0] + n[0] * e, w.a[1] + n[1] * e], [w.b[0] + n[0] * e, w.b[1] + n[1] * e], [w.b[0] - n[0] * e, w.b[1] - n[1] * e], [w.a[0] - n[0] * e, w.a[1] - n[1] * e]];
      cutInterval(rect, sec).forEach((v) => tk.push(v[0], v[1]));
    }
    const zDim = zBottomFound - out.u(8);
    chain(out, tk, { dir: 'h', at: zDim, from: zBottomFound - out.u(1), side: -1 });
    chain(out, [hMin, hMax], { dir: 'h', at: zDim - out.u(7), from: zBottomFound - out.u(1), side: -1, h: TXT.m });
    // laiptų pjūvis: pakopos, h/b, prošvaisa virš laiptų ir turėklo aukštis (N.stairGeom)
    let stairInfo = null;
    const stS = sec.stairs ? null : stairCut.length ? DR.stairSection(p) : null;
    if ((sec.stairs || (stS && stS.existing && stS.existing === sec.name)) && stairCut.length) {
      const S0 = stairCut.find((x) => x.it.id === (sec.stairs || (stS && stS.stairs))) || stairCut[0];
      const { sg, li, z0, z1, rh, run, n, X, span, railH } = S0;
      const Lv = LVL(p, li), zUnder = z0 + Lv.height; // perdangos virš laiptų apačia
      const holes = stairsHoles(li).map((v) => [v[0] - 0.5, v[1] + 0.5]);
      const nextCeil = li + 1 <= top ? zOf(p, li + 1) + LVL(p, li + 1).height : zUnder + 300;
      // prošvaisa: vertikalus atstumas nuo pakopų briaunų linijos iki perdangos (angoje – iki aukštesnio aukšto lubų)
      let head = Infinity, hAtMin = null;
      for (let k = 0; k <= 40; k++) {
        const t = k / 40, hh = X(t * span), zNose = z0 + rh + t * (z1 - rh - z0 - rh); // briaunų linija
        const zObs = inIv(holes, hh) ? nextCeil : zUnder;
        const d = zObs - zNose;
        if (d < head) { head = d; hAtMin = { h: hh, z: zNose, zObs }; }
      }
      const HEAD_MIN = 200; // prielaida – tikslinama (įprasta praktika ≥ 2,0 m)
      if (hAtMin && isFinite(head)) {
        out.ln([hAtMin.h, hAtMin.z], [hAtMin.h, hAtMin.zObs], 'dim', { L: 'MATMENYS', col: head < HEAD_MIN ? '#d4351c' : undefined });
        out.tx(hAtMin.h + out.u(1.2), (hAtMin.z + hAtMin.zObs) / 2, 'prošvaisa ' + mmTxt(head), { h: TXT.s, a: 'start', L: 'MATMENYS', b: true, col: head < HEAD_MIN ? '#d4351c' : '#111317', halo: true });
      }
      // turėklo aukščio matmuo (vidurinė pakopa)
      const nVis = S0.nV || n, km = Math.floor(nVis / 2), hm = X(km * run + run / 2), zm = z0 + (km + 1) * rh;
      out.ln([hm, zm], [hm, zm + railH], 'dim', { L: 'MATMENYS' });
      out.tx(hm - out.u(1.2), zm + railH / 2, 'turėklas ' + mmTxt(railH), { h: TXT.s, a: 'end', L: 'MATMENYS', halo: true });
      // pakopų grandinė (vertikali) ir užrašas
      const ticks = []; for (let i = 0; i <= nVis; i++) ticks.push(z0 + i * rh);
      chain(out, ticks, { dir: 'v', at: X(-out.u(10)), from: X(-out.u(2)), side: 1, h: 1.6 });
      const f1v = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
      const lines = [
        `Laiptai: ${n} pakopų, h × b = ${f1v(sg ? sg.h : rh)} × ${f1v(sg ? sg.b : run)} cm, 2h + b = ${f1v(sg ? sg.rule : 2 * rh + run)} cm` + (sg && !sg.ok ? ' – NETINKA (60–65 cm)' : ''),
        `Įveikiamas aukštis ${mmTxt(S0.rise || z1 - z0)} (aukštas + perdanga); turėklas ${mmTxt(railH)}` + (sg && sg.rail && railH < sg.rail.hMin ? ' – per žemas' : ' (≥ 900)'),
        `Prošvaisa virš laiptų ${mmTxt(head)} – ${head >= HEAD_MIN ? 'ne mažiau kaip 2000' : 'MAŽIAU NEI 2000'} (prielaida – tikslinama)`,
      ];
      stairInfo = { lines, id: S0.it.id, n, h: sg ? sg.h : rh, b: sg ? sg.b : run, rule: sg ? sg.rule : null, ok: sg ? sg.ok : null, rail: railH, railMin: sg && sg.rail ? sg.rail.hMin : 90, head: Math.round(head), headMin: HEAD_MIN, rise: S0.rise || z1 - z0 };
    }
    return { out, info: { hMin, hMax, stairs: stairInfo } };
  }
  /** Laiptų pjūvio linija: per pirmus laiptus (žemiausias aukštas su aukštesniu), išilgai žygio (L / U – per pirmą maršą). */
  DR.stairSection = (p) => {
    const it = p.items.filter((x) => isStairs(x) && x.level >= 0 && N.getLevel(p, x.level + 1)).sort((a, b) => a.level - b.level)[0];
    if (!it) return null;
    const kind = N.ITEMS[it.cat].stairs, dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180;
    const ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
    const fw = Math.min(110, dm.w / 2), off = kind === 'L' || kind === 'U' || kind === 'Lw' || kind === 'Uw' ? -dm.w / 2 + fw / 2 : 0; // Lw / Uw – su pasukamomis pakopomis
    const c = [it.x + ux[0] * off, it.y + ux[1] * off], R = 3000;
    // jei esamas pjūvis (A–A / B–B / naudotojo) jau eina išilgai šių laiptų – laiptų duomenys žymimi jame, atskiro L–L nėra
    const ex = DR.sectionsFor(p).find((sc) => { const fr = secFrame(sc); return Math.abs(fr.hx[0] * uy[0] + fr.hx[1] * uy[1]) > 0.95 && Math.abs(fr.d(c[0], c[1]) - fr.d0) < Math.min(fw, dm.w) / 2; });
    return { a: [c[0] - uy[0] * R, c[1] - uy[1] * R], b: [c[0] + uy[0] * R, c[1] + uy[1] * R], dir: 1, name: 'L', stairs: it.id, existing: ex ? ex.name : null };
  };
  DR.kinds = DR.kinds || {};
  DR.kinds.stairs = {
    list: (p) => { const s2 = DR.stairSection(p); return s2 && !s2.existing ? [0] : []; },
    title: () => 'Laiptų pjūvis L–L',
    num: () => 'B-39',
    scales: [50, 75, 100],
    sub: 'Matmenys milimetrais, aukščiai metrais nuo ±0,000',
    build: (p, arg, S) => { const sec = DR.stairSection(p); return sec ? sectionOut(p, sec, S) : { out: new Out(S), info: {} }; },
    notes: (p, arg, info) => {
      const I = info && info.stairs;
      return I ? I.lines.concat([`Pjūvis per laiptus išilgai žygio; pakopų aukštis ir gylis – tie patys kaip normų patikroje. Turėklas ne žemesnis kaip 0,9 m (STR 2.02.12:2026 35.3, 71.1 p.).`]) : ['Laiptų projekte nėra.'];
    },
  };

  /* ================= PLANAS SU MATMENIMIS ================= */
  // y – plano koordinatė; brėžinyje naudojame Y = -y

  /* ================= Plano sienos su sluoksniais ================= */
  // atkarpos p0→p1 parametrų intervalas iškiliojo daugiakampio viduje (Cyrus–Beck); eps – įtrauka cm
  function segIn(p0, p1, poly, eps) {
    let t0 = 0, t1 = 1;
    const d = [p1[0] - p0[0], p1[1] - p0[1]];
    const cen = poly.reduce((a, q) => [a[0] + q[0] / poly.length, a[1] + q[1] / poly.length], [0, 0]);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const el = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let n = [-(b[1] - a[1]) / el, (b[0] - a[0]) / el];
      if (n[0] * (cen[0] - a[0]) + n[1] * (cen[1] - a[1]) < 0) n = [-n[0], -n[1]];
      const num = n[0] * (p0[0] - a[0]) + n[1] * (p0[1] - a[1]) - eps, den = n[0] * d[0] + n[1] * d[1];
      if (Math.abs(den) < 1e-9) { if (num <= 0) return null; continue; }
      const t = -num / den;
      if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 >= t1) return null;
    }
    return [t0, t1];
  }
  // atkarpos dalys, nepatenkančios į kitus daugiakampius
  function visibleParts(p0, p1, polys, eps = 0.4) {
    const cut = [];
    polys.forEach((q) => { const iv = segIn(p0, p1, q, eps); if (iv) cut.push(iv); });
    cut.sort((a, b) => a[0] - b[0]);
    const res = [];
    let t = 0;
    for (const [a, b] of cut) { if (a > t + 1e-4) res.push([t, a]); t = Math.max(t, b); }
    if (t < 1 - 1e-4) res.push([t, 1]);
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    return res.filter(([a, b]) => (b - a) * L > 0.3).map(([a, b]) => [[p0[0] + (p1[0] - p0[0]) * a, p0[1] + (p1[1] - p0[1]) * a], [p0[0] + (p1[0] - p0[0]) * b, p0[1] + (p1[1] - p0[1]) * b]]);
  }
  const WALL_STYLE = {
    'SIE-01': { f: '#c9897a', pat: 'hatch45' }, // keraminiai blokeliai
    'SIE-02': { f: '#d9d4c7', pat: 'dots' }, // akytasis betonas
    'SIE-03': { f: '#d7d9dc', pat: 'hatch45' }, // silikatas
    'SIE-04': { f: '#e9d6a8', pat: 'ins' }, // medinis karkasas
  };
  /** Sienos (sluoksniai: mūras + šiltinimas), angos su staktomis, palangėmis ir durų varčių lankais. Plano koordinatės (y žemyn). */
  function planWalls(out, p, li, g, rooms) {
    const struct = p.exterior.structure || 'SIE-01';
    const part = p.exterior.partition || 'SIE-05';
    const ext = p.settings.extWall;
    const insT = struct === 'SIE-04' ? 0 : Math.max(0, Math.min(ext - 15, ext - 27 > 0 ? ext - 27 : 0));
    const inside = (q) => rooms.some((r) => G.inPoly(q, r.pts));
    const W = [];
    g.walls.forEach((w) => {
      const Lw = G.dist(w.a, w.b); if (Lw < 1) return;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      let n = [-u[1], u[0]];
      const e = w.t / 2;
      let outer = 0;
      if (w.ext) {
        const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
        const pIn = inside([m[0] + n[0] * (e + 8), m[1] + n[1] * (e + 8)]), mIn = inside([m[0] - n[0] * (e + 8), m[1] - n[1] * (e + 8)]);
        outer = pIn && !mIn ? -1 : !pIn && mIn ? 1 : 0; // n kryptis į lauką = outer
      }
      const P = (s, k) => [w.a[0] + u[0] * s + n[0] * k, w.a[1] + u[1] * s + n[1] * k];
      const rect = (s0, s1, k0, k1) => [P(s0, k0), P(s1, k0), P(s1, k1), P(s0, k1)];
      const ops = g.openings.filter((x) => x.wall === w).map((x) => [x.along - x.o.w / 2, x.along + x.o.w / 2, x]).sort((a, b) => a[0] - b[0]);
      W.push({ w, Lw, u, n, e, outer, P, rect, ops, full: rect(-e, Lw + e, -e, e) });
    });
    const intW = W.filter((x) => !x.w.ext);
    // solid dalys (be angų)
    const solidSpans = (x) => {
      const sp = [];
      let s0 = -x.e;
      x.ops.forEach(([a, b]) => { if (a > s0 + 0.5) sp.push([s0, a]); s0 = Math.max(s0, b); });
      if (x.Lw + x.e > s0 + 0.5) sp.push([s0, x.Lw + x.e]);
      return sp;
    };
    // T34: laikanti vidinė siena (N.isBearingWall – pažymėta ar ≥ 15 cm) – mūro užpildas net kai pertvaros GK
    const istOf = (w) => (part === 'SIE-06' || N.isBearingWall(w) ? { f: '#d6a99c', pat: 'hatch45' } : { f: '#e4e6ea', pat: null });
    const est = WALL_STYLE[struct] || WALL_STYLE['SIE-01'];
    const e2 = ext / 2;
    const rings = loopOffsets(p, li, [e2, e2 - insT, -e2]);
    const opRects = W.filter((x) => x.w.ext).flatMap((x) => x.ops.map(([a, b]) => x.rect(a, b, -x.e - 2, x.e + 2)));
    // 1. užpildai: pertvaros → mūras (žiedas) → šiltinimas (žiedas) → angų tarpai
    intW.forEach((x) => { const ist = istOf(x.w); solidSpans(x).forEach(([a, b]) => out.pl(x.rect(a, b, -x.e, x.e).map(Y), 'none', { f: ist.f, pat: ist.pat, L: 'UZPILDAS', solid: true })); });
    rings.forEach(([o, m, i]) => {
      if (insT > 0) {
        out.pl(o.map(Y), 'none', { f: '#f3e9b5', pat: 'ins', holes: [m.map(Y)], L: 'SIENOS', noDxf: true });
        out.pl(m.map(Y), 'none', { f: est.f, pat: est.pat, holes: [i.map(Y)], L: 'SIENOS', noDxf: true });
      } else out.pl(o.map(Y), 'none', { f: est.f, pat: est.pat, holes: [i.map(Y)], L: 'SIENOS', noDxf: true });
    });
    W.filter((x) => x.w.ext).forEach((x) => x.ops.forEach(([a, b]) => out.pl(x.rect(a, b, -x.e - 0.3, x.e + 0.3).map(Y), 'none', { f: '#ffffff', L: 'ANGOS', noDxf: true })));
    W.filter((x) => x.w.ext).forEach((x) => solidSpans(x).forEach(([a, b]) => out.pl(x.rect(a, b, -x.e, x.e).map(Y), 'none', { L: 'UZPILDAS', solid: true, dxfOnly: true })));
    // 2. kontūrai
    const lines = (p0, p1, polys, st, o) => visibleParts(p0, p1, polys).forEach(([a, b]) => out.ln(Y(a), Y(b), st, o));
    const ringLines = (poly, st, extra) => poly.forEach((q, k) => lines(q, poly[(k + 1) % poly.length], opRects.concat(extra || []), st, { L: 'SIENOS' }));
    const intRects = intW.map((x) => x.full);
    rings.forEach(([o, m, i]) => { ringLines(o, 'cut'); ringLines(i, 'cut', intRects); if (insT > 0) ringLines(m, 'thin'); });
    const extRects = W.filter((x) => x.w.ext).map((x) => x.full);
    // angų staktų linijos išorinėse sienose
    W.filter((x) => x.w.ext).forEach((x) => x.ops.forEach(([a, b]) => { [a, b].forEach((s0) => out.ln(Y(x.P(s0, -x.e)), Y(x.P(s0, x.e)), 'cut', { L: 'SIENOS' })); }));
    intW.forEach((x, i) => {
      const others = intRects.filter((_, j) => j !== i).concat(extRects);
      const ws = part === 'SIE-06' || N.isBearingWall(x.w) ? 'cut' : 'view';
      solidSpans(x).forEach(([a, b]) => {
        lines(x.P(a, -x.e), x.P(b, -x.e), others, ws, { L: 'SIENOS' });
        lines(x.P(a, x.e), x.P(b, x.e), others, ws, { L: 'SIENOS' });
        lines(x.P(a, -x.e), x.P(a, x.e), others, ws, { L: 'SIENOS' });
        lines(x.P(b, -x.e), x.P(b, x.e), others, ws, { L: 'SIENOS' });
      });
    });
    W.forEach((x) => { if (x.w.ext && insT > 0 && x.outer) x.insK = x.outer > 0 ? x.e - insT : -x.e + insT; });
    // 3. angos
    W.forEach((x) => x.ops.forEach(([s0, s1, at]) => {
      const o = at.o, t = x.w.t, e = x.e;
      const outerK = x.outer ? x.outer * e : e; // lauko pusės paviršius
      const sg = x.outer || 1;
      if (o.kind === 'window') {
        // stakta (rėmas 7 cm) ties šiltinimo riba
        const kc = x.insK != null ? x.insK - sg * 5 : 0;
        const k0 = kc - 3.5, k1 = kc + 3.5;
        out.pl(x.rect(s0, s1, k0, k1).map(Y), 'view', { f: '#ffffff', L: 'ANGOS' });
        out.ln(Y(x.P(s0, kc)), Y(x.P(s1, kc)), 'thin', { L: 'ANGOS', col: '#4f9de0' });
        const st = N.WIN_STYLES[o.style] || {};
        for (let i = 1; i < (st.cols || 1); i++) { const m = s0 + ((s1 - s0) * i) / st.cols; out.ln(Y(x.P(m, k0)), Y(x.P(m, k1)), 'thin', { L: 'ANGOS' }); }
        // išorinė palangė (skarda, išsikiša 4 cm už fasado) ir vidinė palangė (2 cm į patalpą)
        if (x.w.ext && x.outer && (o.sill || 0) > 5) {
          const ko = x.outer * (e + 4), kf = kc + x.outer * 3.5, ki = kc - x.outer * 3.5, kin = -x.outer * (e + 2);
          out.pl(x.rect(s0 - 3, s1 + 3, kf, ko).map(Y), 'thin', { L: 'ANGOS', f: '#ffffff' });
          out.pl(x.rect(s0 - 2, s1 + 2, ki, kin).map(Y), 'thin', { L: 'ANGOS', f: '#ffffff' });
        }
        return;
      }
      const dt = N.DOOR_TYPES[o.type] || {};
      const kc = x.w.ext && x.insK != null ? x.insK - sg * 5 : 0;
      // slenkstis / stakta
      out.ln(Y(x.P(s0, kc)), Y(x.P(s1, kc)), 'thin', { L: 'ANGOS', dash: dt.style === 'opening' || dt.style === 'garage' });
      if (dt.style === 'opening') return;
      const sd = o.flip ? -1 : 1; // varčia atsidaro į n*sd pusę
      const hingeS = o.hinge === 'r' ? (sd > 0 ? s0 : s1) : (sd > 0 ? s1 : s0);
      const otherS = hingeS === s0 ? s1 : s0;
      const ow = s1 - s0;
      if (dt.style === 'sliding') {
        out.pl(x.rect(s0 - ow * 0.05, s0 + ow * 0.55, kc, kc + sd * 4).map(Y), 'view', { L: 'ANGOS', f: '#fff' });
        out.pl(x.rect(s0 + ow * 0.45, s1 + ow * 0.05, kc - sd * 4, kc).map(Y), 'view', { L: 'ANGOS', f: '#fff' });
        return;
      }
      if (dt.style === 'garage') {
        out.ln(Y(x.P(s0, kc + sd * 6)), Y(x.P(s1, kc + sd * 6)), 'hid', { L: 'ANGOS', dash: true });
        return;
      }
      const leaf = (hs, os, L2) => {
        const k = kc + (sd > 0 ? e - kc : -e - kc) * 0; // varčia nuo staktos
        const hp = x.P(hs, kc), tip = [hp[0] + x.n[0] * sd * L2, hp[1] + x.n[1] * sd * L2];
        out.pl([hp, tip, [tip[0] + x.u[0] * (os > hs ? 4 : -4), tip[1] + x.u[1] * (os > hs ? 4 : -4)], [hp[0] + x.u[0] * (os > hs ? 4 : -4), hp[1] + x.u[1] * (os > hs ? 4 : -4)]].map(Y), 'view', { L: 'ANGOS', f: '#ffffff' });
        const a0 = Math.atan2(tip[1] - hp[1], tip[0] - hp[0]);
        const op = x.P(hs + (os > hs ? L2 : -L2), kc);
        let d = Math.atan2(op[1] - hp[1], op[0] - hp[0]) - a0;
        while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const arc = [];
        for (let i = 0; i <= 16; i++) { const an = a0 + (d * i) / 16; arc.push(Y([hp[0] + Math.cos(an) * L2, hp[1] + Math.sin(an) * L2])); }
        out.pl(arc, 'thin', { c: false, L: 'ANGOS' });
      };
      if (dt.style === 'double') { leaf(s0, s1, ow / 2); leaf(s1, s0, ow / 2); }
      else leaf(hingeS, otherS, ow);
    }));
  }
  const Y = (pt) => [pt[0], -pt[1]];
  /** P2D-08: prie kiekvienos angos – tipo žymuo (L1, D1…) ir „1200×1500, h=900“; patalpos pusėje (langai) arba
      priešingoje varčios atsidarymui pusėje (durys), lygiagrečiai sienai. Grąžina [{mark, txt, id}] testams. */
  function openingTags(out, p, li, g, rooms) {
    const OS = N.OpenSched;
    if (!OS) return [];
    const M = OS.marks(p), res = [];
    const inside = (q) => rooms.some((r) => G.inPoly(q, r.pts));
    const H1 = 2.2, H2 = 1.8, CW = 0.58; // teksto aukščiai (mm) ir vid. simbolio plotis (h dalimis)
    // kliūtys – jau esami tekstai (patalpų numeriai, pavadinimai, vidaus matmenys) ir jau padėti angų užrašai (AABB, brėžinio koordinatės)
    const boxes = out.a.filter((e) => e.t === 'tx').map((e) => {
      const w = out.u(e.h) * CW * e.s.length, hh = out.u(e.h);
      const vert = Math.abs(Math.abs(e.rot || 0) - 90) < 1;
      const ex = (vert ? hh : w) / 2, ey = (vert ? w : hh) / 2;
      const cx = e.x + (vert ? 0 : e.a === 'start' ? ex : e.a === 'end' ? -ex : 0), cy = e.y + (vert ? 0 : hh * 0.35);
      return [cx - ex, cy - ey, cx + ex, cy + ey];
    });
    const hit = (bx) => boxes.some((q) => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1]);
    const list = g.openings.filter((x) => x.wall && M.of(x.o)).sort((a, b) => (a.o.kind === b.o.kind ? 0 : a.o.kind === 'window' ? -1 : 1));
    list.forEach((x) => {
      const ty = M.of(x.o);
      const w = x.wall, Lw = G.dist(w.a, w.b); if (Lw < 1) return;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]], e = w.t / 2;
      const P = (s, k) => [w.a[0] + u[0] * s + n[0] * k, w.a[1] + u[1] * s + n[1] * k];
      const m = P(x.along, 0);
      // langai – patalpos pusėje; durys – priešingoje varčios atsidarymui pusėje (varčia – į n·(flip ? −1 : 1), žr. planWalls)
      const side0 = x.o.kind === 'window' ? (inside([m[0] + n[0] * (e + 8), m[1] + n[1] * (e + 8)]) ? 1 : -1) : x.o.flip ? 1 : -1;
      let ang = (Math.atan2(-u[1], u[0]) * 180) / Math.PI;
      if (ang > 90.5) ang -= 180; else if (ang <= -89.5) ang += 180;
      const txt = OS.sizeTxt(x.o);
      const halfW = (out.u(H2) * CW * txt.length) / 2, bh = out.u(H1 + H2 + 1.2);
      // bloko AABB: išilgai sienos ±halfW, statmenai [k0, k0 + side·bh]
      const box = (side, k0, ds) => {
        const c = [[-halfW, k0], [halfW, k0], [-halfW, k0 + side * bh], [halfW, k0 + side * bh]].map(([a, k]) => Y(P(x.along + ds + a, k)));
        return [Math.min(...c.map((q) => q[0])), Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), Math.max(...c.map((q) => q[1]))];
      };
      // vietų eilė: prie sienos → toliau nuo jos → (durims) kita sienos pusė → pastumta išilgai
      const cand = [];
      const sides = x.o.kind === 'window' ? [side0] : [side0, -side0];
      sides.forEach((sd) => [0, 1, 2].forEach((k) => cand.push({ sd, k0: sd * (e + out.u(0.8) + k * bh), ds: 0 })));
      [1, -1].forEach((dir) => cand.push({ sd: side0, k0: side0 * (e + out.u(0.8)), ds: dir * (halfW + x.o.w / 2) }));
      let pick = cand.find((c) => !hit(box(c.sd, c.k0, c.ds))) || cand[0];
      const bx = box(pick.sd, pick.k0, pick.ds);
      boxes.push(bx);
      const k1 = pick.k0 + pick.sd * out.u(0.2 + H1 / 2), k2 = pick.k0 + pick.sd * out.u(0.2 + H1 + 0.8 + H2 / 2);
      const a1 = Y(P(x.along + pick.ds, k1)), a2 = Y(P(x.along + pick.ds, k2));
      // teksto bazinė linija ~0,35 h žemiau centro (statmenai tekstui)
      const rr = (ang * Math.PI) / 180, dn = [Math.sin(rr), -Math.cos(rr)];
      const at = (q, h) => [q[0] + dn[0] * out.u(h * 0.35), q[1] + dn[1] * out.u(h * 0.35)];
      const b1 = at(a1, H1), b2 = at(a2, H2);
      out.tx(b1[0], b1[1], ty.mark, { h: H1, b: true, col: '#2340ff', rot: ang, L: 'ANGU_ZYMES', halo: true });
      out.tx(b2[0], b2[1], txt, { h: H2, rot: ang, L: 'ANGU_ZYMES', halo: true, col: '#33363d' });
      if (pick.ds) out.ln(Y(P(x.along, pick.k0)), Y(P(x.along + pick.ds - Math.sign(pick.ds) * halfW, pick.k0 + pick.sd * out.u(1))), 'thin', { L: 'ANGU_ZYMES' }); // nuoroda į angą
      res.push({ mark: ty.mark, txt, id: x.o.id, li, box: bx });
    });
    return res;
  }
  function planOut(p, li, S, opts = {}) {
    const out = new Out(S);
    const g = N.levelGeom(p, li);
    const ext = p.settings.extWall;
    const rooms = roomsAt(p, li);
    if (!rooms.length) { out.tx(0, 0, 'Šiame aukšte patalpų nėra', { h: TXT.l }); return { out, info: {} }; }
    const geo = opts.geometry !== false;
    if (geo) {
      // lauko zonos
      p.rooms.filter((r) => r.level === li && N.isOutdoor(r)).forEach((r) => out.pl(r.pts.map(Y), 'thin', { L: 'APLINKA', f: (N.ROOM_TYPES[r.type] || {}).c }));
    }
    if (geo || opts.walls) planWalls(out, p, li, g, rooms);
    if (geo) {
      // daiktai
      p.items.filter((it) => it.level === li && N.ITEMS[it.cat]).forEach((it) => {
        const c = N.ITEMS[it.cat];
        const fp = itemFoot(it).map(Y);
        out.pl(fp, 'thin', { L: c.outdoor ? 'APLINKA' : 'BALDAI' });
        if (c.stairs) {
          out.ln(fp[0], fp[2], 'thin', { L: 'BALDAI' });
        }
      });
    }
    // kambarių etiketės su numeriais
    const ordered = rooms.slice().sort((a, b) => { const ca = G.centroid(a.pts), cb = G.centroid(b.pts); return ca[1] - cb[1] || ca[0] - cb[0]; });
    const table = [];
    ordered.forEach((r, i) => {
      const nr = (li < 0 ? 'R' + (-li) : li + 1) + '.' + String(i + 1).padStart(2, '0');
      const c = N.labelPoint(r.pts);
      const bb = G.bbox(r.pts);
      const name = r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
      const area = N.Core.areas.roomArea(p, r); // plotas kaip plano užraše ir PDF žiniaraštyje (be dalies žemiau 1,6 m)
      table.push({ nr, name, area, id: r.id, type: r.type });
      const big = Math.min(bb.w, bb.h) > out.u(16);
      out.tx(c[0], -c[1] + out.u(1.2), nr, { h: TXT.s, L: 'TEKSTAS', col: '#2340ff', b: true, halo: true });
      if (big) {
        out.tx(c[0], -c[1] - out.u(2), name, { h: TXT.s, L: 'TEKSTAS', b: true, halo: true });
        out.tx(c[0], -c[1] - out.u(5), (Math.round(area * 100 + 1e-7) / 100).toFixed(2).replace('.', ',') + ' m²' /* TIKSLUMAS: pusė – aukštyn, kaip plotų lentelėje (toFixed: 37,455 → 37,45) */, { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
      }
      // vidaus matmenys (stačiakampėms patalpoms)
      if (r.pts.length === 4 && bb.w > 140 && bb.h > 140 && Math.abs(G.absArea(r.pts) - bb.w * bb.h) < 1) {
        const th = (pt) => { const w = g.walls.find((w) => G.proj(w.a, w.b, pt).d < 1); return w ? w.t : p.settings.intWall; };
        const tl = th([bb.x0, (bb.y0 + bb.y1) / 2]), trr = th([bb.x1, (bb.y0 + bb.y1) / 2]);
        const tt = th([(bb.x0 + bb.x1) / 2, bb.y0]), tb = th([(bb.x0 + bb.x1) / 2, bb.y1]);
        const x0 = bb.x0 + tl / 2, x1 = bb.x1 - trr / 2, y0 = bb.y0 + tt / 2, y1 = bb.y1 - tb / 2;
        const inset = out.u(3.5);
        chain(out, [x0, x1], { dir: 'h', at: -(y1 - inset), side: 1, h: 1.8 });
        chain(out, [-y1, -y0], { dir: 'v', at: x0 + inset, side: -1, h: 1.8 });
      }
    });
    // P2D-08: angų žymenys (L1, D1…) ir dydis su palange – opening-sched.js
    const opTags = opts.tags === false ? [] : openingTags(out, p, li, g, rooms);
    // išorinės grandinės
    const edges = outerEdges(p, li);
    const allV = edges.map((e) => e.a2);
    const bb = G.bbox(allV.length ? allV : rooms.flatMap((r) => r.pts));
    const sides = [
      { key: 'top', o: [0, -1], dir: 'h', base: -bb.y0, sg: 1, coord: (q) => q[0] },
      { key: 'bot', o: [0, 1], dir: 'h', base: -bb.y1, sg: -1, coord: (q) => q[0] },
      { key: 'lef', o: [-1, 0], dir: 'v', base: bb.x0, sg: -1, coord: (q) => -q[1] },
      { key: 'rig', o: [1, 0], dir: 'v', base: bb.x1, sg: 1, coord: (q) => -q[1] },
    ];
    for (const sd of sides) {
      const t1 = [], t2 = [];
      edges.forEach((e) => {
        t2.push(sd.coord(e.a2), sd.coord(e.b2));
        if (dot2(e.o, sd.o) > 0.7) {
          t1.push(sd.coord(e.a2), sd.coord(e.b2));
          openingsOnEdge(p, li, e).forEach((op) => {
            const w = op.o.w;
            const c0 = [e.a[0] + e.u[0] * (op.s - w / 2), e.a[1] + e.u[1] * (op.s - w / 2)];
            const c1 = [e.a[0] + e.u[0] * (op.s + w / 2), e.a[1] + e.u[1] * (op.s + w / 2)];
            t1.push(sd.coord(c0), sd.coord(c1));
          });
        }
      });
      const all = t2;
      const lo = Math.min(...all), hi = Math.max(...all);
      const at = (k) => sd.base + sd.sg * out.u(k);
      const from = sd.base + sd.sg * out.u(2);
      if (t1.length > 2) chain(out, t1, { dir: sd.dir, at: at(8), from, side: sd.dir === 'v' ? -sd.sg : sd.sg });
      if (new Set(all.map((v) => Math.round(v))).size > 2) chain(out, all, { dir: sd.dir, at: at(15), from, side: sd.dir === 'v' ? -sd.sg : sd.sg });
      chain(out, [lo, hi], { dir: sd.dir, at: at(22), from, side: sd.dir === 'v' ? -sd.sg : sd.sg, h: TXT.m });
    }
    // konstrukcijų ašys (tik kai prašoma – PP paketas): išorinių ir ilgų vidaus sienų ašys, burbulai už matmenų grandinių
    const clipNoAxes = opts.axes ? out.bbox() : null;
    let axN = null;
    if (opts.axes) {
      const LET = 'ABCDEFGHIJKLMNOPRSTUVZ';
      const uniq = (arr) => { const A = arr.sort((a, b) => a - b), r = []; A.forEach((v) => { if (!r.length || v - r[r.length - 1] > 60) r.push(v); }); return r; };
      const W = g.walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 100 && (w.ext || G.dist(w.a, w.b) > 300));
      const xs = uniq(W.filter((w) => Math.abs(w.a[0] - w.b[0]) < 1).map((w) => (w.a[0] + w.b[0]) / 2));
      const ys = uniq(W.filter((w) => Math.abs(w.a[1] - w.b[1]) < 1).map((w) => (w.a[1] + w.b[1]) / 2));
      const R0 = out.u(3.5), top = -bb.y0, bot = -bb.y1, left = bb.x0, right = bb.x1;
      const bub = (c, txt) => { out.pl(circ(c, R0), 'thin', { f: '#ffffff', L: 'MATMENYS' }); out.tx(c[0], c[1] - out.u(1.2), txt, { h: TXT.l, L: 'MATMENYS', b: true }); };
      xs.forEach((x, i) => {
        out.ln([x, top + out.u(28.5)], [x, bot - out.u(28.5)], 'axis', { L: 'MATMENYS', dash: 'dot', col: '#9aa0a8' });
        bub([x, top + out.u(32)], String(i + 1)); bub([x, bot - out.u(32)], String(i + 1));
      });
      ys.forEach((y, i) => {
        out.ln([left - out.u(28.5), -y], [right + out.u(28.5), -y], 'axis', { L: 'MATMENYS', dash: 'dot', col: '#9aa0a8' });
        bub([left - out.u(32), -y], LET[i % LET.length]); bub([right + out.u(32), -y], LET[i % LET.length]);
      });
      axN = { x: xs.length, y: ys.length };
      if (xs.length > 1) chain(out, xs, { dir: 'h', at: bot - out.u(27), from: bot - out.u(24), side: -1 });
      if (ys.length > 1) chain(out, ys.map((y) => -y), { dir: 'v', at: right + out.u(27), from: right + out.u(24), side: 1 });
    }
    // pjūvių linijos
    if (opts.sections) {
      opts.sections.forEach((sec, i) => {
        const nm = sec.name || (i ? 'B' : 'A');
        const ext2 = out.u(12);
        const fr = secFrame(sec);
        const hs = [[bb.x0, bb.y0], [bb.x1, bb.y0], [bb.x1, bb.y1], [bb.x0, bb.y1]].map((q) => q[0] * fr.hx[0] + q[1] * fr.hx[1]);
        const P0 = [fr.v[0] * fr.d0, fr.v[1] * fr.d0];
        const at = (hh) => Y([P0[0] + fr.hx[0] * hh, P0[1] + fr.hx[1] * hh]);
        const A = at(Math.min(...hs) - ext2), B = at(Math.max(...hs) + ext2);
        const dir = [fr.look[0], -fr.look[1]]; // žiūrėjimo kryptis brėžinio koordinatėmis
        out.ln(A, B, 'axis', { L: 'PJUVIAI', dash: 'dot', col: '#d4351c' });
        [A, B].forEach((q) => {
          const s = out.u(2.2);
          out.ln(q, [q[0] + dir[0] * s * 2.2, q[1] + dir[1] * s * 2.2], 'cut', { L: 'PJUVIAI', col: '#d4351c' });
          out.pl([[q[0] + dir[0] * s * 2.2 - dir[1] * s * 0.7, q[1] + dir[1] * s * 2.2 + dir[0] * s * 0.7], [q[0] + dir[0] * s * 3.2, q[1] + dir[1] * s * 3.2], [q[0] + dir[0] * s * 2.2 + dir[1] * s * 0.7, q[1] + dir[1] * s * 2.2 - dir[0] * s * 0.7]], 'thin', { f: '#d4351c', L: 'PJUVIAI' });
          out.tx(q[0] - dir[0] * s * 1.2, q[1] - dir[1] * s * 1.6 - out.u(1.6), nm, { h: TXT.l, b: true, col: '#d4351c', L: 'PJUVIAI' });
        });
      });
    }
    const clipBB = clipNoAxes || out.bbox(); // su ašimis aplinka apkarpoma kaip be jų
    // šiaurės rodyklė
    const na = [bb.x1 + out.u(opts.axes ? 44 : 30), -bb.y0 + out.u(5)];
    const s = out.u(4);
    out.pl([[na[0], na[1] + s], [na[0] + s * 0.45, na[1] - s * 0.6], [na[0], na[1] - s * 0.25], [na[0] - s * 0.45, na[1] - s * 0.6]], 'thin', { f: '#111317', L: 'TEKSTAS' });
    out.tx(na[0], na[1] + s + out.u(1.5), 'Š', { h: TXT.m, b: true });
    return { out, info: { table, bb, clip: clipBB, axes: axN, opTags } };
  }

  /* ================= Stogo planas ================= */
  const circ = (c, r, n = 20) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * 2 * Math.PI) * r, c[1] + Math.sin((i / n) * 2 * Math.PI) * r]);
  function arrowPl(out, a, b, st, o) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]];
    const h = out.u(2.2), w = out.u(0.9);
    out.ln(a, [b[0] - d[0] * h * 0.6, b[1] - d[1] * h * 0.6], st, o);
    out.pl([b, [b[0] - d[0] * h + n[0] * w, b[1] - d[1] * h + n[1] * w], [b[0] - d[0] * h - n[0] * w, b[1] - d[1] * h - n[1] * w]], 'thin', Object.assign({}, o, { f: o.col || '#111317' }));
  }
  function northArrow(out, x, y) {
    const s = out.u(4);
    out.pl([[x, y + s], [x + s * 0.45, y - s * 0.6], [x, y - s * 0.25], [x - s * 0.45, y - s * 0.6]], 'thin', { f: '#111317', L: 'TEKSTAS' });
    out.tx(x, y + s + out.u(1.5), 'Š', { h: TXT.m, b: true });
  }
  // plokštuma z = a·x + b·y + c per tris taškus
  function planeOf(P) {
    const [p0, p1, p2] = [P[0], P[1], P.find((q, i) => i > 1 && Math.abs((P[1][0] - P[0][0]) * (q[1] - P[0][1]) - (P[1][1] - P[0][1]) * (q[0] - P[0][0])) > 1) || P[2]];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.abs(nz) < 1e-6) return null;
    const a = -nx / nz, b = -ny / nz;
    return { a, b, c: p0[2] - a * p0[0] - b * p0[1] };
  }
  const zAt = (pl, q) => pl.a * q[0] + pl.b * q[1] + pl.c;
  function clipHalf(P, fn) {
    const res = [];
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length], fa = fn(A), fb = fn(B);
      if (fa >= 0) res.push(A);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); res.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
    }
    return res;
  }
  const area2 = (P) => (P.length < 3 ? 0 : G.absArea(P));
  function convexHalfs(C) {
    const cen = C.reduce((s, q) => [s[0] + q[0] / C.length, s[1] + q[1] / C.length], [0, 0]);
    return C.map((a, i) => {
      const b = C[(i + 1) % C.length];
      let n = [-(b[1] - a[1]), b[0] - a[0]];
      const l = Math.hypot(n[0], n[1]) || 1; n = [n[0] / l, n[1] / l];
      if (n[0] * (cen[0] - a[0]) + n[1] * (cen[1] - a[1]) < 0) n = [-n[0], -n[1]];
      return (q) => n[0] * (q[0] - a[0]) + n[1] * (q[1] - a[1]);
    });
  }
  /** Stogo plokštumų matomos dalys ir linijos plane. */
  function roofVisible(roofs) {
    const F = roofs.map((f) => ({ f, P2: f.P.map((q) => [q[0], q[1]]), pl: planeOf(f.P) })).filter((x) => x.pl && area2(x.P2) > 1);
    const EPS = 0.8;
    return F.map((A) => {
      let pieces = [A.P2];
      const covers = [];
      F.forEach((B) => {
        if (B === A) return;
        if (Math.abs(B.pl.a - A.pl.a) < 1e-4 && Math.abs(B.pl.b - A.pl.b) < 1e-4 && Math.abs(B.pl.c - A.pl.c) < 0.5) return;
        const C = clipHalf(B.P2, (q) => zAt(B.pl, q) - zAt(A.pl, q) - EPS);
        if (area2(C) < 4) return;
        covers.push(C);
        const H = convexHalfs(C);
        pieces = pieces.flatMap((P) => {
          const res = [];
          let cur = P;
          for (const h of H) {
            const o = clipHalf(cur, (q) => -h(q));
            if (area2(o) > 1) res.push(o);
            cur = clipHalf(cur, h);
            if (area2(cur) < 1) break;
          }
          return res;
        });
      });
      const lines = [];
      A.P2.forEach((a, i) => visibleParts(a, A.P2[(i + 1) % A.P2.length], covers, 0.3).forEach((s2) => lines.push(s2)));
      // slėniai: plokštumų sankirta abiejų daugiakampių viduje
      F.forEach((B) => {
        if (B === A) return;
        const da = A.pl.a - B.pl.a, db = A.pl.b - B.pl.b, dc = A.pl.c - B.pl.c;
        if (Math.hypot(da, db) < 1e-4) return;
        let seg = clipHalf(A.P2, (q) => 1).length ? null : null;
        // tiesė da·x + db·y + dc = 0, apkerpama abiem daugiakampiais
        const nrm = Math.hypot(da, db), dir = [-db / nrm, da / nrm], q0 = [(-dc * da) / (nrm * nrm), (-dc * db) / (nrm * nrm)];
        const far = 1e5, p0 = [q0[0] - dir[0] * far, q0[1] - dir[1] * far], p1 = [q0[0] + dir[0] * far, q0[1] + dir[1] * far];
        const ia = segIn(p0, p1, A.P2, -0.3), ib = segIn(p0, p1, B.P2, -0.3);
        if (!ia || !ib) return;
        const t0 = Math.max(ia[0], ib[0]), t1 = Math.min(ia[1], ib[1]);
        if ((t1 - t0) * 2 * far < 5) return;
        seg = [[p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0], [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1]];
        lines.push(seg);
      });
      return { f: A.f, pieces, lines };
    });
  }
  function roofPlanOut(p, S) {
    const out = new Out(S);
    const levels = levelsWithRooms(p).filter((li) => li >= 0);
    if (!levels.length) { out.tx(0, 0, 'Nėra antžeminių aukštų', { h: TXT.l }); return { out, info: {} }; }
    const ex = exteriorFaces(p);
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    // aukštų išorinis kontūras (punktyras – po stogu)
    levels.forEach((li) => outerEdges(p, li).forEach((e) => out.ln(Y(e.a2), Y(e.b2), 'hid', { L: 'FASADAI' })));
    const all = [];
    // žemesni atviri stogai / terasos
    ex.slabs.filter((sl) => sl.kind === 'exposed').forEach((sl) => {
      const P2 = sl.pts.map((q) => Y(q)); all.push(...P2);
      out.pl(P2, 'view', { f: sl.terr ? '#efe4cf' : '#e4e6ea', L: 'FASADAI' });
      const c = G.centroid(sl.pts.map((q) => [q[0], q[1]]));
      out.tx(c[0], -c[1] + out.u(0.8), sl.terr ? 'Terasa ant stogo' : 'Plokščias stogas', { h: 1.9, L: 'TEKSTAS', halo: true });
      out.tx(c[0], -c[1] - out.u(2.2), 'nuolydis ≥ 2 %', { h: 1.7, L: 'TEKSTAS', col: '#5d6573', halo: true });
    });
    const flats = ex.slabs.filter((sl) => sl.kind === 'flat').map((sl) => sl.pts.map((q) => [q[0], q[1]]));
    flats.forEach((P) => { all.push(...P.map(Y)); out.pl(P.map(Y), 'none', { f: p.roof.type === 'green' ? '#cfe3c0' : '#e6e6e4', pat: p.roof.type === 'green' ? 'gravel' : null, L: 'FASADAI', noDxf: true }); });
    flats.forEach((P, i) => { const others = flats.filter((_, j) => j !== i); P.forEach((q, k) => visibleParts(q, P[(k + 1) % P.length], others).forEach(([a, b]) => out.ln(Y(a), Y(b), 'view', { L: 'FASADAI' }))); });
    if (flats.length) {
      const big = flats.slice().sort((a, b) => G.absArea(b) - G.absArea(a))[0];
      const c = G.centroid(big);
      out.tx(c[0], -c[1] + out.u(3), p.roof.type === 'terrace' ? 'Eksploatuojamas stogas (terasa)' : p.roof.type === 'green' ? 'Žalias stogas' : 'Plokščias stogas', { h: 2.2, L: 'TEKSTAS', b: true, halo: true });
      out.tx(c[0], -c[1] - out.u(0.5), 'nuolydis ≥ 2 % į vidinius įlajus', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
      // įlajos (lietaus vandens surinkimas) – 1 per ~150 m²
      const nIn = Math.max(2, Math.ceil(flats.reduce((s2, P) => s2 + G.absArea(P), 0) / 1.5e6));
      const bb = G.bbox(big);
      if (!N.RoofGeo) for (let i = 0; i < nIn; i++) {
        const q = [bb.x0 + (bb.w * (i + 1)) / (nIn + 1), (bb.y0 + bb.y1) / 2 + bb.h * 0.25];
        out.pl(circ(q, 8).map(Y), 'view', { f: '#ffffff', L: 'FASADAI' });
        out.ln(Y([q[0] - 5, q[1]]), Y([q[0] + 5, q[1]]), 'thin', { L: 'FASADAI' });
      }
    }
    // plokščių stogų įlajos, nuolydžio kryptis ir atskirų stogų užrašai (roofgeo.js – kaip 3D)
    if (N.RoofGeo) N.RoofGeo.model(p).roofs.forEach((r) => {
      if (r.flat) {
        (r.drains || []).forEach((q) => { out.pl(circ(q, 8).map(Y), 'view', { f: '#ffffff', L: 'FASADAI' }); out.ln(Y([q[0] - 5, q[1]]), Y([q[0] + 5, q[1]]), 'thin', { L: 'FASADAI' }); });
        (r.arrows || []).forEach((a) => {
          arrowPl(out, Y(a.a), Y(a.b), 'thin', { L: 'TEKSTAS', col: '#3a6fb0' });
          out.tx((a.a[0] + a.b[0]) / 2 + out.u(1.6), -(a.a[1] + a.b[1]) / 2, N.RoofGeo.FALL_PCT + ' %', { h: 1.6, L: 'TEKSTAS', col: '#3a6fb0', halo: true });
        });
      }
      if (r.part && (r.slabs || r.faces || []).length) {
        const P = r.flat ? r.slabs[0].pts : r.faces[0].pts.map((q) => [q[0], q[1]]);
        const c = G.centroid(P);
        out.tx(c[0], -c[1] - out.u(3.6), r.flat ? N.RoofGeo.FINISHES[r.finish] || 'Plokščias stogas' : N.RoofGeo.PART_TYPES[r.type], { h: 1.8, L: 'TEKSTAS', halo: true, b: true });
      }
      ((r.lines && r.lines.flash) || []).forEach((L) => out.ln(Y(L.a), Y(L.b), 'cut', { L: 'FASADAI', col: '#6b7280' }));
    });
    const roofs = ex.faces.filter((f) => f.kind === 'roof');
    // matomos stogo plokštumų dalys iš viršaus (kertasi slėniuose)
    const vis = roofVisible(roofs);
    vis.forEach(({ f, pieces }) => { all.push(...f.P.map((q) => Y(q))); pieces.forEach((pc) => out.pl(pc.map(Y), 'none', { f: mix(f.f || '#999999', 0.62), pat: f.pat, L: 'FASADAI', noDxf: true })); });
    vis.forEach(({ lines }) => lines.forEach(([a, b]) => out.ln(Y(a), Y(b), 'view', { L: 'FASADAI' })));
    ex.faces.filter((f) => f.kind === 'parapet').forEach((f) => out.ln(Y(f.P[0]), Y(f.P[1]), 'cut', { L: 'FASADAI' }));
    ex.faces.filter((f) => f.kind === 'rail').forEach((f) => out.ln(Y(f.P[0]), Y(f.P[1]), 'view', { L: 'FASADAI', col: '#4f9de0' }));
    // nuolydžio rodyklės ir užrašai
    let zMax = -Infinity, zMin = Infinity, ridgeAt = null;
    roofs.forEach((f) => {
      const P = f.P;
      P.forEach((q) => { if (q[2] > zMax) zMax = q[2]; if (q[2] < zMin) zMin = q[2]; });
      let n = newell(P); if (n[2] < 0) n = n.map((v) => -v);
      const tilt = (Math.acos(Math.min(1, n[2])) * 180) / Math.PI;
      const P2 = P.map((q) => [q[0], q[1]]);
      const A = G.absArea(P2);
      if (tilt < 3 || A < out.u(14) * out.u(14)) return;
      const hl = Math.hypot(n[0], n[1]) || 1, d = [n[0] / hl, n[1] / hl];
      const c = N.labelPoint ? N.labelPoint(P2) : G.centroid(P2);
      const L = out.u(11);
      arrowPl(out, Y([c[0] - d[0] * L / 2, c[1] - d[1] * L / 2]), Y([c[0] + d[0] * L / 2, c[1] + d[1] * L / 2]), 'view', { L: 'TEKSTAS', col: '#111317' });
      const pct = Math.round(Math.tan((tilt * Math.PI) / 180) * 100);
      const off = [-d[1] * out.u(3.2), -d[0] * out.u(3.2)];
      out.tx(c[0] + off[0], -(c[1] + off[1]) - out.u(0.7), Math.round(tilt) + '° (' + pct + ' %)', { h: 1.9, L: 'TEKSTAS', b: true, halo: true });
    });
    roofs.forEach((f) => {
      for (let i = 0; i < f.P.length; i++) {
        const a = f.P[i], b = f.P[(i + 1) % f.P.length];
        if (Math.abs(a[2] - zMax) < 1 && Math.abs(b[2] - zMax) < 1 && G.dist(a, b) > 20 && !ridgeAt) ridgeAt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      }
    });
    if (ridgeAt && !rt.flat) { out.tx(ridgeAt[0], -ridgeAt[1] + out.u(1.2), 'Kraigas ' + lvTxt(zMax), { h: 1.9, L: 'TEKSTAS', halo: true, col: '#2340ff', b: true }); }
    // stoglangiai ir frontonėliai
    N.roofWindows(p).forEach((w) => {
      const f = roofs.find((r) => G.inPoly([w.x, w.y], r.P.map((q) => [q[0], q[1]])));
      const def = (N.ROOF_WIN || {})[w.preset] || {};
      const kind = def.kind || w.kind || 'skylight';
      let d = [0, 1], tilt = 0;
      if (f) { let n = newell(f.P); if (n[2] < 0) n = n.map((v) => -v); const hl = Math.hypot(n[0], n[1]); if (hl > 0.05) d = [n[0] / hl, n[1] / hl]; tilt = Math.acos(Math.min(1, n[2])); }
      const ww = +w.w || def.w || 78, hh = (+w.h || def.h || 118) * Math.cos(tilt);
      const u = [-d[1], d[0]];
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => Y([w.x + u[0] * a * ww / 2 + d[0] * b * hh / 2, w.y + u[1] * a * ww / 2 + d[1] * b * hh / 2]));
      out.pl(P, 'view', { f: kind === 'dormer' ? '#f4f4f2' : '#cfe3f3', L: 'ANGOS' });
      if (kind !== 'dormer') out.ln(P[0], P[2], 'thin', { L: 'ANGOS' });
      out.tx(w.x, -w.y - out.u(1), kind === 'dormer' ? 'Frontonėlis' : 'Stoglangis', { h: 1.6, L: 'TEKSTAS', halo: true });
    });
    // matmenys: stogo kraštai ir sienos
    const wE = levels.flatMap((li) => outerEdges(p, li).map((e) => e.a2));
    if (!all.length || !wE.length) return { out, info: {} };
    const rb = { x0: Math.min(...all.map((q) => q[0])), x1: Math.max(...all.map((q) => q[0])), y0: Math.min(...all.map((q) => q[1])), y1: Math.max(...all.map((q) => q[1])) };
    const wb = G.bbox(wE);
    const bot = rb.y0 - out.u(4);
    chain(out, [rb.x0, wb.x0, wb.x1, rb.x1], { dir: 'h', at: bot - out.u(6), from: bot, side: -1 });
    chain(out, [rb.x0, rb.x1], { dir: 'h', at: bot - out.u(13), from: bot, side: -1, h: TXT.m });
    const rgt = rb.x1 + out.u(4);
    chain(out, [rb.y0, -wb.y1, -wb.y0, rb.y1], { dir: 'v', at: rgt + out.u(6), from: rgt, side: -1 });
    chain(out, [rb.y0, rb.y1], { dir: 'v', at: rgt + out.u(13), from: rgt, side: -1, h: TXT.m });
    northArrow(out, rb.x1 + out.u(28), rb.y1);
    return { out, info: { zMax, zMin, tilt: p.roof.pitch } };
  }

  /* ================= Pamatų planas ================= */
  function foundPlanOut(p, S) {
    const out = new Out(S);
    const levels = levelsWithRooms(p);
    if (!levels.length) { out.tx(0, 0, 'Nėra patalpų', { h: TXT.l }); return { out, info: {} }; }
    const found = p.exterior.foundation || 'PAM-01';
    const lowest = levels[0];
    const g = N.levelGeom(p, lowest);
    // T26: pamatai tik po laikančiomis sienomis (N.isBearingWall: išorinės, pažymėtos, ≥ 15 cm); lengvos pertvaros stovi ant grindų plokštės
    const bear = (w) => (N.isBearingWall ? N.isBearingWall(w) : w.ext || (w.t || 0) >= 15);
    const walls = g.walls.filter((w) => w.kind !== 'fence' && G.dist(w.a, w.b) > 1 && bear(w)).map((w) => ({ w, li: lowest }));
    if (lowest < 0 && levels.includes(0)) {
      // T59: dalinis rūsys – 1 aukšto išorinė siena dalijama ties rūsio kontūru; pamatas – tik dalims už rūsio (virš rūsio – rūsio sienos)
      const base = N.levelPolys(p, lowest);
      const over = (m) => base.some((q) => G.inPoly(m, q) || q.some((v, i) => G.proj(v, q[(i + 1) % q.length], m).d < 1));
      N.levelGeom(p, 0).walls.forEach((w) => {
        if (!w.ext) return;
        const Lw = G.dist(w.a, w.b), at = (t) => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t], ts = [0, 1];
        if (Lw < 1) return;
        base.forEach((q) => q.forEach((v, i) => { const x = G.segInter(w.a, w.b, v, q[(i + 1) % q.length]); if (x) ts.push(G.dist(w.a, x) / Lw); }));
        ts.sort((x, y) => x - y);
        const runs = [];
        for (let i = 0; i + 1 < ts.length; i++) {
          if ((ts[i + 1] - ts[i]) * Lw < 1 || over(at((ts[i] + ts[i + 1]) / 2))) continue;
          const l = runs[runs.length - 1];
          if (l && Math.abs(l[1] - ts[i]) < 1e-9) l[1] = ts[i + 1]; else runs.push([ts[i], ts[i + 1]]);
        }
        runs.forEach(([t0, t1]) => walls.push({ w: t0 === 0 && t1 === 1 ? w : Object.assign({}, w, { a: at(t0), b: at(t1) }), li: 0 }));
      });
    }
    const CONC = '#b9bdc3';
    let pileN = 0; // S5: polių skaičius (PAM-03) – info.piles
    const R = walls.map(({ w }) => {
      const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const rect = (e, k) => [[w.a[0] - u[0] * e + n[0] * k, w.a[1] - u[1] * e + n[1] * k], [w.b[0] + u[0] * e + n[0] * k, w.b[1] + u[1] * e + n[1] * k], [w.b[0] + u[0] * e - n[0] * k, w.b[1] + u[1] * e - n[1] * k], [w.a[0] - u[0] * e - n[0] * k, w.a[1] - u[1] * e - n[1] * k]];
      return { w, Lw, u, n, rect };
    });
    const outline = (rects, st, o) => rects.forEach((r, i) => {
      const others = rects.filter((_, j) => j !== i);
      r.forEach((q, k) => visibleParts(q, r[(k + 1) % 4], others).forEach(([a, b]) => out.ln(Y(a), Y(b), st, o)));
    });
    if (found === 'PAM-02') {
      const e2 = p.settings.extWall / 2;
      const rings = loopOffsets(p, lowest, [e2, e2 - 20, -e2 - 10]);
      rings.forEach(([o]) => out.pl(o.map(Y), 'cut', { f: '#e3e5e8', pat: 'conc', L: 'SIENOS' }));
      rings.forEach(([, m, i]) => { out.pl(m.map(Y), 'hid', { L: 'SIENOS' }); out.pl(i.map(Y), 'hid', { L: 'SIENOS' }); });
      const iw = R.filter((r) => !r.w.ext);
      outline(iw.map((r) => r.rect(r.w.t / 2, r.w.t / 2 + 15)), 'hid', { L: 'SIENOS' });
    } else {
      const strips = R.map((r) => r.rect(r.w.t / 2, r.w.t / 2));
      if (found === 'PAM-01') {
        const foots = R.map((r) => r.rect(r.w.t / 2 + 15, r.w.t / 2 + 15));
        outline(foots, 'hid', { L: 'SIENOS' });
      }
      strips.forEach((q) => out.pl(q.map(Y), 'none', { f: CONC, pat: 'conc', L: 'UZPILDAS', solid: true }));
      outline(strips, 'cut', { L: 'SIENOS' });
      if (found === 'PAM-03') {
        // S5: polių išdėstymas – vienas šaltinis su sąmata ir 3D (core/foundation.js N.Core.piles)
        const piles = N.Core.piles(p).list.map((o) => [o.x, o.y]);
        pileN = piles.length;
        piles.forEach((q) => { out.pl(circ(q, 15).map(Y), 'view', { f: '#ffffff', L: 'SIENOS' }); out.ln(Y([q[0] - 21, q[1]]), Y([q[0] + 21, q[1]]), 'axis', { L: 'SIENOS' }); out.ln(Y([q[0], q[1] - 21]), Y([q[0], q[1] + 21]), 'axis', { L: 'SIENOS' }); });
      }
    }
    // ašys ir matmenų grandinės
    const ext = R.filter((r) => r.w.ext);
    const bbAll = G.bbox(R.flatMap((r) => r.rect(r.w.t / 2 + (found === 'PAM-01' ? 15 : 0), r.w.t / 2 + (found === 'PAM-01' ? 15 : 0))));
    const uniq = (arr) => { const A = arr.sort((a, b) => a - b), r = []; A.forEach((v) => { if (!r.length || v - r[r.length - 1] > 60) r.push(v); }); return r; };
    const xs = uniq(R.filter((r) => Math.abs(r.u[0]) < 0.05 && r.Lw > 100).map((r) => r.w.a[0]));
    const ys = uniq(R.filter((r) => Math.abs(r.u[1]) < 0.05 && r.Lw > 100).map((r) => r.w.a[1]));
    const top = -bbAll.y0, left = bbAll.x0;
    const LET = 'ABCDEFGHIJKLMNOPRSTUVZ';
    xs.forEach((x, i) => {
      const yb = top + out.u(31);
      out.ln([x, top + out.u(2)], [x, yb - out.u(3.5)], 'axis', { L: 'MATMENYS' });
      out.pl(circ([x, yb], out.u(3.5)), 'thin', { f: '#ffffff', L: 'MATMENYS' });
      out.tx(x, yb - out.u(1.2), String(i + 1), { h: TXT.l, L: 'MATMENYS', b: true });
    });
    ys.forEach((y, i) => {
      const xb = left - out.u(31);
      out.ln([left - out.u(2), -y], [xb + out.u(3.5), -y], 'axis', { L: 'MATMENYS' });
      out.pl(circ([xb, -y], out.u(3.5)), 'thin', { f: '#ffffff', L: 'MATMENYS' });
      out.tx(xb, -y - out.u(1.2), LET[i % LET.length], { h: TXT.l, L: 'MATMENYS', b: true });
    });
    const outerX = [bbAll.x0, bbAll.x1], outerY = [-bbAll.y1, -bbAll.y0];
    if (xs.length > 1) chain(out, xs, { dir: 'h', at: top + out.u(9), from: top + out.u(2), side: 1 });
    chain(out, outerX, { dir: 'h', at: top + out.u(17), from: top + out.u(2), side: 1, h: TXT.m });
    if (ys.length > 1) chain(out, ys.map((y) => -y), { dir: 'v', at: left - out.u(9), from: left - out.u(2), side: 1 });
    chain(out, outerY, { dir: 'v', at: left - out.u(17), from: left - out.u(2), side: 1, h: TXT.m });
    // pamatų pločiai – ant pirmos išorinės sienos
    if (ext.length && found !== 'PAM-02') {
      const r = ext.slice().sort((a, b) => b.Lw - a.Lw)[0];
      const m = [r.w.a[0] + r.u[0] * r.Lw * 0.3, r.w.a[1] + r.u[1] * r.Lw * 0.3];
      const k = r.w.t / 2 + (found === 'PAM-01' ? 15 : 0);
      const A = [m[0] - r.n[0] * k, m[1] - r.n[1] * k], B = [m[0] + r.n[0] * k, m[1] + r.n[1] * k];
      out.ln(Y(A), Y(B), 'dim', { L: 'MATMENYS' });
      [A, B].forEach((q) => out.ln(Y([q[0] - out.u(0.65) * (r.u[0] + r.n[0]), q[1] - out.u(0.65) * (r.u[1] + r.n[1])]), Y([q[0] + out.u(0.65) * (r.u[0] + r.n[0]), q[1] + out.u(0.65) * (r.u[1] + r.n[1])]), 'dimk', { L: 'MATMENYS' }));
      out.tx(m[0] + r.u[0] * out.u(2.5), -(m[1] + r.u[1] * out.u(2.5)), mmTxt(2 * k), { h: TXT.s, L: 'MATMENYS', halo: true });
    }
    northArrow(out, bbAll.x1 + out.u(14), -bbAll.y0 + out.u(14));
    return { out, info: { found, piles: pileN, len: R.reduce((a, r) => a + r.Lw, 0) / 100, minT: R.length ? Math.min(...R.map((r) => r.w.t || 0)) : null, n: R.length } };
  }

  /* ================= SIENŲ IŠKLOTINĖS (virtuvė, vonia) ================= */
  const WET_GRP = { 'Virtuvė': 1, 'Vonia': 1 };
  const INT_TYPES = { kitchen: 1, bath: 1, wc: 1, laundry: 1, sauna: 1 };
  /** Patalpos, kurioms verta braižyti išklotines: virtuvės, vonios, WC, skalbyklos ir patalpos su virtuvės ar vonios įranga. */
  DR.intRooms = (p) => p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && (INT_TYPES[r.type] ||
    p.items.some((it) => it.level === r.level && N.ITEMS[it.cat] && WET_GRP[N.ITEMS[it.cat].grp] && !N.ITEMS[it.cat].stairs && G.inPoly([it.x, it.y], r.pts))))
    .sort((a, b) => a.level - b.level || (INT_TYPES[a.type] ? 0 : 1) - (INT_TYPES[b.type] ? 0 : 1));
  const tileOf = (r) => {
    const t = N.ROOM_TYPES[r.type] || {};
    if (r.tile) return r.tile;
    if (!t.wet || r.type === 'sauna') return null;
    return r.type === 'bath' ? { mat: 'tile-white-big', h: 'full' } : { mat: 'tile-white-big', h: 120 };
  };
  const tileSize = (m) => {
    const mm = /(\d+(?:[.,]\d+)?)\s*×\s*(\d+(?:[.,]\d+)?)/.exec((m && m.name) || '');
    if (!mm) return [20, 20];
    const a = parseFloat(mm[1].replace(',', '.')), b = parseFloat(mm[2].replace(',', '.'));
    return [Math.max(a, b), Math.min(a, b)];
  };
  // Vidinis patalpos kontūras: kraštinės pastumtos į vidų per pusę sienos storio
  function roomInner(p, r) {
    const g = N.levelGeom(p, r.level);
    const P = r.pts, n = P.length;
    const E = P.map((a, i) => {
      const b = P[(i + 1) % n], L = G.dist(a, b) || 1;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let nIn = [-u[1], u[0]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!G.inPoly([m[0] + nIn[0] * 3, m[1] + nIn[1] * 3], P)) nIn = [-nIn[0], -nIn[1]];
      let w = null;
      for (const q of g.walls) {
        if (q.kind === 'fence') continue;
        const pa = G.proj(q.a, q.b, a), pb = G.proj(q.a, q.b, b), pm = G.proj(q.a, q.b, m);
        if (pm.d < 2 && pm.t > -0.01 && pm.t < 1.01 && pa.d < 3 && pb.d < 3) { w = q; break; }
      }
      const t = w ? w.t : p.settings.intWall;
      return { a, b, u, nIn, L, t, w, ext: !!(w && w.ext), o: [a[0] + nIn[0] * t / 2, a[1] + nIn[1] * t / 2] };
    });
    const inter = (e1, e2) => {
      const d = e1.u[0] * e2.u[1] - e1.u[1] * e2.u[0];
      if (Math.abs(d) < 1e-6) return [e2.o[0], e2.o[1]];
      const dx = e2.o[0] - e1.o[0], dy = e2.o[1] - e1.o[1];
      const s = (dx * e2.u[1] - dy * e2.u[0]) / d;
      return [e1.o[0] + e1.u[0] * s, e1.o[1] + e1.u[1] * s];
    };
    E.forEach((e, i) => { e.A = inter(E[(i - 1 + n) % n], e); });
    E.forEach((e, i) => { e.B = E[(i + 1) % n].A; e.W = G.dist(e.A, e.B); e.prev = E[(i - 1 + n) % n]; e.next = E[(i + 1) % n]; });
    return { E, g };
  }
  // Baldų ir įrangos priekiai: x0..x1 – plotis, zb – apačia, H – aukštis (cm nuo grindų)
  function drawFront(out, it, c, x0, x1, side, Hroom) {
    const L = 'BALDAI', W = x1 - x0, m = (x0 + x1) / 2;
    const dm = N.itemDims(it);
    const col = it.color && /^#/.test(it.color) ? mix(it.color, 0.55) : '#ffffff';
    const R = (a, b, c2, d, o) => out.rect(a, b, c2, d, (o && o.st) || 'view', Object.assign({ f: col, L }, o || {}));
    const doors = (a, b, z0, z1, hz) => {
      const nn = Math.max(1, Math.round((b - a) / 60)), dw = (b - a) / nn;
      for (let i = 0; i < nn; i++) {
        const xa = a + i * dw, xb = xa + dw;
        R(xa + 0.3, z0, xb - 0.3, z1, { st: 'thin' });
        const hx = i % 2 ? xa + 4 : xb - 4;
        if (hz != null) out.ln([xa + dw * 0.3, hz], [xb - dw * 0.3, hz], 'view', { L, col: '#6b7079' });
        else out.ln([hx, (z0 + z1) / 2 - 8], [hx, (z0 + z1) / 2 + 8], 'view', { L, col: '#6b7079' });
      }
    };
    const z = it.z != null ? it.z : c.z != null ? c.z : 0;
    const top = (h) => Math.min(Hroom - 2, h);
    if (side && c.model === 'shower') { out.rect(x0, 0, x1, 4, 'view', { f: '#e4e6ea', L }); out.rect(x0, 4, x1, 200, 'hid', { L }); return; }
    if (side) { // šonas
      const zb = c.model === 'mirror' ? (it.z || c.z || 110) : c.model === 'towel' ? 50 : z;
      R(x0, zb, x1, top(zb + dm.h));
      if (c.model === 'kitchen' || c.model === 'kitchenLow') { out.rect(x0, 86, x1, 90, 'thin', { f: '#d9d4c7', L }); if (c.model === 'kitchen') { out.rect(x0, 10, x1, 86, 'thin', { f: col, L }); out.rect(x1 - 35, 145, x1, top(215), 'view', { f: col, L }); } }
      return;
    }
    // virtuvės planuotojo moduliai (kitchen.js: km-… daiktai) – fasadai: durys, stalčiai, prietaisai
    if (/^km/.test(c.model || '')) { kmFront(out, it, c, x0, x1, z, dm, col, top, R, doors); return; }
    switch (c.model) {
      case 'kitchen': case 'kitchenLow': case 'island': {
        out.rect(x0 + 5, 0, x1 - 5, 10, 'thin', { f: '#6b7079', L });
        doors(x0, x1, 10, 86, 80);
        out.rect(x0 - 1, 86, x1 + 1, 90, 'view', { f: '#d9d4c7', L });
        if (c.model === 'kitchen') {
          doors(x0, x1, 145, top(Math.min(dm.h, 215)), 150);
          // gartraukis virš vidurio
          if (W >= 120) { out.pl([[m - 30, 145], [m + 30, 145], [m + 12, 175], [m - 12, 175]], 'view', { f: '#c9ccd1', L }); out.rect(m - 30, 140, m + 30, 145, 'thin', { f: '#9aa0a6', L }); }
        }
        break;
      }
      case 'kitchenTall': {
        const h = top(dm.h);
        out.rect(x0 + 5, 0, x1 - 5, 10, 'thin', { f: '#6b7079', L });
        const half = W > 90 ? m : x1;
        R(x0, 10, half, h, { st: 'thin' }); out.ln([half - 4, 90], [half - 4, 120], 'view', { L, col: '#6b7079' });
        if (half < x1) {
          R(half, 10, x1, 85, { st: 'thin' });
          out.rect(half, 85, x1, 145, 'view', { f: '#2f3236', L }); out.rect(half + 6, 92, x1 - 6, 132, 'thin', { f: '#4a4f57', L });
          out.rect(half, 145, x1, 185, 'view', { f: '#2f3236', L }); out.rect(half + 6, 150, x1 - 14, 180, 'thin', { f: '#4a4f57', L });
          R(half, 185, x1, h, { st: 'thin' });
        }
        break;
      }
      case 'fridge': {
        const h = top(dm.h);
        R(x0, 0, x1, h); out.ln([x0, h * 0.62], [x1, h * 0.62], 'thin', { L });
        out.ln([x0 + 6, h * 0.62 + 12], [x0 + 6, h * 0.62 + 50], 'view', { L, col: '#6b7079' });
        out.ln([x0 + 6, h * 0.62 - 12], [x0 + 6, h * 0.62 - 50], 'view', { L, col: '#6b7079' });
        break;
      }
      case 'toilet': {
        out.rect(m - 25, 0, m + 25, 112, 'hid', { L });
        out.pl([[m - 18, 40], [m + 18, 40], [m + 15, 26], [m + 8, 18], [m - 8, 18], [m - 15, 26]], 'view', { f: '#ffffff', L });
        out.rect(m - 19, 40, m + 19, 43, 'thin', { f: '#ffffff', L });
        out.rect(m - 12, 100, m + 12, 115, 'thin', { f: '#e4e6ea', L }); out.ln([m, 102], [m, 113], 'thin', { L });
        break;
      }
      case 'vanity': {
        R(x0, 45, x1, 80, { st: 'view' }); out.ln([x0 + 5, 62], [x1 - 5, 62], 'thin', { L });
        out.rect(x0 - 1, 80, x1 + 1, 86, 'view', { f: '#ffffff', L });
        const nb = W > 110 ? 2 : 1;
        for (let k = 0; k < nb; k++) { const cx = x0 + (W * (k + 0.5)) / nb; out.pl([[cx - 2, 86], [cx - 2, 100], [cx + 9, 100], [cx + 9, 97], [cx + 2, 97], [cx + 2, 86]], 'thin', { f: '#c9ccd1', L }); }
        break;
      }
      case 'shower': {
        out.rect(x0, 0, x1, 4, 'view', { f: '#e4e6ea', L });
        out.rect(x0 + 2, 4, x1 - 2, 200, 'hid', { L });
        out.ln([x0 + 18, 95], [x0 + 18, 205], 'view', { L, col: '#6b7079' });
        out.pl([[x0 + 10, 205], [x0 + 36, 205], [x0 + 32, 210], [x0 + 14, 210]], 'thin', { f: '#c9ccd1', L });
        out.rect(x0 + 14, 105, x0 + 22, 115, 'thin', { f: '#c9ccd1', L });
        break;
      }
      case 'bathtub': case 'bathFree': {
        const h = dm.h || 58;
        if (c.model === 'bathFree') out.pl([[x0, h], [x1, h], [x1 - 8, 12], [x1 - 22, 4], [x0 + 22, 4], [x0 + 8, 12]], 'view', { f: '#ffffff', L });
        else { R(x0, 0, x1, h, { f: '#ffffff' }); out.rect(x0, 0, x1, 8, 'thin', { f: '#e4e6ea', L }); out.rect(x0 - 1, h - 4, x1 + 1, h, 'thin', { f: '#ffffff', L }); }
        out.pl([[m - 2, h], [m - 2, h + 14], [m + 10, h + 14], [m + 10, h + 11], [m + 2, h + 11], [m + 2, h]], 'thin', { f: '#c9ccd1', L });
        break;
      }
      case 'washer': {
        const h = top(dm.h);
        R(x0, 0, x1, h, { f: '#ffffff' }); out.ln([x0, h - 12], [x1, h - 12], 'thin', { L });
        out.pl(circ([m, (h - 12) / 2 + 4], Math.min(W, h) * 0.3, 24), 'thin', { f: '#e4e6ea', L });
        out.rect(x0 + 4, h - 9, x0 + 16, h - 3, 'thin', { f: '#ffffff', L });
        break;
      }
      case 'towel': {
        out.ln([x0 + 3, 50], [x0 + 3, 160], 'view', { L }); out.ln([x1 - 3, 50], [x1 - 3, 160], 'view', { L });
        for (let zz = 56; zz < 158; zz += 12) out.ln([x0 + 3, zz], [x1 - 3, zz], 'thin', { L });
        break;
      }
      case 'mirror': {
        const zb = it.z || c.z || 110, h = Math.min(dm.h, Hroom - zb - 5);
        out.rect(x0, zb, x1, zb + h, 'view', { f: '#e8f1f8', L });
        out.ln([x0 + W * 0.2, zb + h * 0.75], [x0 + W * 0.4, zb + h * 0.92], 'thin', { L, col: '#9bb5c9' });
        break;
      }
      case 'socket': {
        out.rect(m - 4, z - 4, m + 4, z + 4, 'thin', { f: '#ffffff', L: 'ANGOS' });
        if (c.sym === 'switch') out.ln([m - 2, z + 2], [m + 2, z - 2], 'thin', { L: 'ANGOS' }); else out.pl(circ([m, z], 2.2, 12), 'thin', { f: 'none', L: 'ANGOS' });
        break;
      }
      case 'wardrobe': case 'shelf': case 'dresser': case 'boiler': case 'desk': case 'nightstand': {
        const h = top(z + dm.h);
        if (c.model === 'desk') { out.rect(x0, 72, x1, 75, 'view', { f: col, L }); out.ln([x0 + 3, 0], [x0 + 3, 72], 'view', { L }); out.ln([x1 - 3, 0], [x1 - 3, 72], 'view', { L }); break; }
        doors(x0, x1, z, h, null);
        break;
      }
      default: {
        const h = top(z + dm.h);
        R(x0, z, x1, h, { st: 'thin' });
      }
    }
  }
  /** Virtuvės modulio fasadas išklotinėje (kitchen.js moduliai: km, sub). */
  function kmFront(out, it, c, x0, x1, z, dm, col, top, R, doors) {
    const L = 'BALDAI', W = x1 - x0, m = (x0 + x1) / 2, H = '#6b7079', DARK = '#2f3236', GLASS = '#4a4f57';
    const plinth = () => out.rect(x0 + 1, 0, x1 - 1, 10, 'thin', { f: H, L });
    const drawers = (z0, z1, k) => { // k stalčių: apatinis aukščiausias
      const parts = k === 3 ? [0.42, 0.33, 0.25] : k === 2 ? [0.55, 0.45] : [1];
      let zz = z0;
      parts.forEach((t) => { const z2 = zz + (z1 - z0) * t; R(x0 + 0.3, zz + 0.3, x1 - 0.3, z2 - 0.3, { st: 'thin' }); out.ln([m - Math.min(15, W * 0.25), z2 - 4], [m + Math.min(15, W * 0.25), z2 - 4], 'view', { L, col: H }); zz = z2; });
    };
    const appliance = (z0, z1, glass) => { out.rect(x0 + 0.5, z0, x1 - 0.5, z1, 'view', { f: DARK, L }); if (glass) out.rect(x0 + 6, z0 + 5, x1 - 6, z1 - (z1 - z0) * 0.28, 'thin', { f: GLASS, L }); out.ln([x0 + 8, z1 - 4], [x1 - 8, z1 - 4], 'thin', { L, col: '#c9ccd1' }); };
    const base = z + Math.min(dm.h || 87, 87);
    switch (c.km) {
      case 'base': case 'corner': plinth(); doors(x0, x1, 10, base, base - 6); break;
      case 'drawer': plinth(); drawers(10, base, 3); break;
      case 'sink': {
        plinth(); doors(x0, x1, 10, base, base - 6);
        out.pl([[m - 2, 90], [m - 2, 106], [m + 11, 106], [m + 11, 102], [m + 2, 102], [m + 2, 90]], 'thin', { f: '#c9ccd1', L }); // maišytuvas
        break;
      }
      case 'dish': {
        plinth(); R(x0 + 0.3, 10, x1 - 0.3, base - 0.3, { st: 'thin' });
        out.rect(x0 + 4, 12, x1 - 4, base - 4, 'hid', { L }); out.ln([m - 15, base - 5], [m + 15, base - 5], 'view', { L, col: H });
        out.tx(m, 40, 'indaplovė', { h: 1.4, L: 'TEKSTAS', col: '#8a9098' });
        break;
      }
      case 'hob': {
        plinth();
        if (c.sub === 'oven') { R(x0 + 0.3, 10, x1 - 0.3, 22, { st: 'thin' }); out.ln([m - 15, 18], [m + 15, 18], 'view', { L, col: H }); appliance(22, base - 2, true); }
        else drawers(10, base, 2);
        out.rect(x0 + 3, 90, x1 - 3, 91.5, 'thin', { f: '#111317', L }); // kaitlentė
        break;
      }
      case 'tall': {
        const h = top(z + dm.h);
        plinth();
        if (c.sub === 'fridge') { R(x0 + 0.3, 10, x1 - 0.3, 95, { st: 'thin' }); R(x0 + 0.3, 95, x1 - 0.3, 188, { st: 'thin' }); R(x0 + 0.3, 188, x1 - 0.3, h, { st: 'thin' }); out.ln([x1 - 5, 70], [x1 - 5, 90], 'view', { L, col: H }); out.ln([x1 - 5, 100], [x1 - 5, 120], 'view', { L, col: H }); out.tx(m, 60, 'šaldytuvas', { h: 1.4, L: 'TEKSTAS', col: '#8a9098' }); }
        else if (c.sub === 'oven') { R(x0 + 0.3, 10, x1 - 0.3, 82, { st: 'thin' }); out.ln([m - 15, 76], [m + 15, 76], 'view', { L, col: H }); appliance(82, 142, true); appliance(142, 180, true); R(x0 + 0.3, 180, x1 - 0.3, h, { st: 'thin' }); }
        else { R(x0 + 0.3, 10, x1 - 0.3, 130, { st: 'thin' }); R(x0 + 0.3, 130, x1 - 0.3, h, { st: 'thin' }); out.ln([x1 - 5, 110], [x1 - 5, 128], 'view', { L, col: H }); out.ln([x1 - 5, 132], [x1 - 5, 150], 'view', { L, col: H }); }
        break;
      }
      case 'upper': doors(x0, x1, z, top(z + dm.h), z + 5); break;
      case 'hood': {
        const z1 = top(z + dm.h);
        if (c.sub === 'built') { doors(x0, x1, z + 8, z1, z + 13); out.rect(x0 + 0.5, z, x1 - 0.5, z + 8, 'view', { f: '#9aa0a6', L }); }
        else { out.pl([[x0, z], [x1, z], [m + 14, z + 22], [m - 14, z + 22]], 'view', { f: '#c9ccd1', L }); out.rect(m - 14, z + 22, m + 14, z1, 'view', { f: '#d5d8dc', L }); }
        break;
      }
      case 'top': out.rect(x0, z, x1, z + Math.max(3, dm.h || 3), 'view', { f: (c.topColor && /^#/.test(c.topColor) ? c.topColor : '#d9d4c7'), L }); break;
      case 'filler': out.rect(x0, 10, x1, base, 'thin', { f: col, L }); plinth(); break;
      default: R(x0, z, x1, top(z + dm.h), { st: 'thin' });
    }
  }
  /** Vienos sienos išklotinė į out; ox – poslinkis. Grąžina {w, h}. */
  function wallElev(out, p, r, e, k, ox, oy, g, Hroom, slab) {
    const L = 'PJUVIAI';
    const right = [e.nIn[1], -e.nIn[0]]; // žiūrint į sieną iš patalpos – dešinė
    const hA = e.A[0] * right[0] + e.A[1] * right[1], hB = e.B[0] * right[0] + e.B[1] * right[1];
    const h0 = Math.min(hA, hB), W = Math.abs(hB - hA);
    const H = (q) => q[0] * right[0] + q[1] * right[1] - h0;
    const X = (x) => ox + x, Z = (z) => oy + z;
    const leftE = hA < hB ? e.prev : e.next, rightE = hA < hB ? e.next : e.prev;
    const tile = tileOf(r), tm = tile && (N.MAT[tile.mat] || N.MAT['tile-white-big']);
    const tH = tile ? (tile.h === 'full' ? Hroom : Math.min(Hroom, +tile.h || 0)) : 0;
    // fonas
    out.rect(X(0), Z(0), X(W), Z(Hroom), 'none', { f: '#ffffff', L });
    // angos šioje sienoje
    const ops = [];
    g.openings.forEach((x) => {
      if (!x.wall || x.wall !== e.w) return;
      const fr = N.openingFrame(x);
      const c = H(fr.c);
      if (c < -x.o.w / 2 || c > W + x.o.w / 2) return;
      const sill = Math.max(0, x.o.sill || 0);
      ops.push({ o: x.o, a: Math.max(0, c - x.o.w / 2), b: Math.min(W, c + x.o.w / 2), z0: sill, z1: Math.min(Hroom, sill + x.o.h) });
    });
    // baldai prie sienos
    const its = [];
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || it.level !== r.level || c.stairs || c.ceiling || c.outdoor) return;
      if (!G.inPoly([it.x, it.y], r.pts)) return;
      const dm = N.itemDims(it);
      const F = G.itemPts(it, dm.w, dm.d);
      const dist = Math.min(...F.map((q) => (q[0] - e.A[0]) * e.nIn[0] + (q[1] - e.A[1]) * e.nIn[1]));
      if (dist > 30) return;
      const hs = F.map(H);
      const a = Math.max(0, Math.min(...hs)), b = Math.min(W, Math.max(...hs));
      if (b - a < 3) return;
      const ang = ((it.rot || 0) * Math.PI) / 180, dax = [-Math.sin(ang), Math.cos(ang)];
      const side = Math.abs(dax[0] * e.nIn[0] + dax[1] * e.nIn[1]) < 0.7;
      its.push({ it, c, a, b, side, dist });
    });
    // Modulis A: gamintojų virtuvės linija (pf-metod, ENHET, VENTO) – kiekvienas modulis atskirai: fasadai, matmenys, stalviršis, sieninės
    if (N.Interior && N.Interior.elevModules) for (let i = its.length - 1; i >= 0; i--) { const x = its[i]; if (x.side) continue; const sub = N.Interior.elevModules(x.it, x.a, x.b, right); if (sub) its.splice(i, 1, ...sub.map((q) => Object.assign({ side: false, dist: x.dist }, q))); }
    // plytelės
    const tileIv = [];
    if (tH > 0) tileIv.push([0, W, 0, tH, tm]);
    its.forEach((x) => { if (!x.side && (x.c.model === 'kitchen' || x.c.model === 'kitchenLow')) tileIv.push([x.a, x.b, 90, x.c.model === 'kitchen' ? 145 : 150, N.MAT['tile-white-metro'] || tm, true]); });
    tileIv.forEach(([a, b, z0, z1, m]) => {
      const [tw, th] = tileSize(m);
      out.rect(X(a), Z(z0), X(b), Z(z1), 'none', { f: mix((m && m.color) || '#f1f0ed', 0.35), L });
      for (let zz = z0 + th; zz < z1 - 0.5; zz += th) out.ln([X(a), Z(zz)], [X(b), Z(zz)], 'thin', { L, col: '#b9bec5' });
      let row = 0;
      for (let zz = z0; zz < z1 - 0.5; zz += th, row++) {
        const sh = row % 2 ? tw / 2 : 0;
        for (let xx = a + sh + tw; xx < b - 0.5; xx += tw) out.ln([X(xx), Z(zz)], [X(xx), Z(Math.min(z1, zz + th))], 'thin', { L, col: '#b9bec5' });
      }
      if (z1 < Hroom - 1) out.ln([X(a), Z(z1)], [X(b), Z(z1)], 'view', { L });
    });
    // angos
    ops.forEach((q) => {
      out.rect(X(q.a), Z(q.z0), X(q.b), Z(q.z1), 'view', { f: '#ffffff', L: 'ANGOS' });
      if (q.o.kind === 'window') {
        out.rect(X(q.a + 5), Z(q.z0 + 5), X(q.b - 5), Z(q.z1 - 5), 'thin', { f: '#e8f1f8', L: 'ANGOS' });
        if (q.z0 > 5) out.rect(X(q.a - 2), Z(q.z0 - 3), X(q.b + 2), Z(q.z0), 'thin', { f: '#ffffff', L: 'ANGOS' });
      } else {
        out.rect(X(q.a + 4), Z(q.z0), X(q.b - 4), Z(q.z1 - 4), 'thin', { f: mix(q.o.color || '#f5f5f2', 0.2), L: 'ANGOS' });
        const hx = q.o.hinge === 'r' ? q.a + 10 : q.b - 10;
        out.ln([X(hx), Z(100)], [X(hx + (hx > (q.a + q.b) / 2 ? -9 : 9)), Z(100)], 'view', { L: 'ANGOS' });
      }
    });
    // baldai: šonai pirmiau, priekiai virš jų
    its.sort((u, v) => (u.side ? 0 : 1) - (v.side ? 0 : 1) || v.dist - u.dist).forEach((x) => {
      const sub = new Out(out.S);
      drawFront(sub, x.it, x.c, x.a, x.b, x.side, Hroom);
      sub.a.forEach((pr) => { if (pr.t === 'pl') pr.pts = pr.pts.map((q) => [X(q[0]), Z(q[1])]); else { pr.x = X(pr.x); pr.y = Z(pr.y); } out.a.push(pr); });
    });
    // kontūras: grindys, lubos, gretimos sienos (pjūvis)
    const tl = leftE.t, tr = rightE.t;
    const wallPat = (ee) => (ee.ext ? 'block' : (p.exterior.partition === 'SIE-06' ? 'hatch45' : null));
    out.rect(X(-tl), Z(-12), X(0), Z(Hroom + slab), 'cut', { f: leftE.ext ? '#6b7079' : '#b3b7bd', pat: wallPat(leftE), L });
    out.rect(X(W), Z(-12), X(W + tr), Z(Hroom + slab), 'cut', { f: rightE.ext ? '#6b7079' : '#b3b7bd', pat: wallPat(rightE), L });
    out.rect(X(-tl), Z(-12), X(W + tr), Z(0), 'cut', { f: '#9ba0a8', pat: 'conc', L });
    out.rect(X(-tl), Z(Hroom), X(W + tr), Z(Hroom + slab), 'cut', { f: '#9ba0a8', pat: 'conc', L });
    out.rect(X(0), Z(0), X(W), Z(Hroom), 'view', { L });
    // pastogė: virš nuožulnių lubų – stogo konstrukcija (attic.js profilis)
    const AK = N.Attic && N.Attic.info(p);
    let topMax = Hroom, pMin = Hroom;
    if (AK && AK.li === r.level) {
      const pf = N.Attic.wallProfile(p, e.A, e.B, 0, Hroom, 0, e.W, 'ceil').map((q) => [hA < hB ? q.s : e.W - q.s, q.top]).sort((u, v) => u[0] - v[0]);
      if (pf.some((q) => q[1] < Hroom - 1)) {
        const poly = pf.map((q) => [X(Math.max(0, Math.min(W, q[0]))), Z(q[1])]).concat([[X(W), Z(Hroom + slab)], [X(0), Z(Hroom + slab)]]);
        out.pl(poly, 'none', { f: '#f1e6a6', pat: 'ins', L });
        out.pl(pf.map((q) => [X(Math.max(0, Math.min(W, q[0]))), Z(q[1])]), 'cut', { c: false, L });
        topMax = Math.max(...pf.map((q) => q[1])); pMin = Math.min(...pf.map((q) => q[1]));
        out.tx(X(W / 2), Z(Math.min(Hroom, topMax) + out.u(2)), 'nuožulnios lubos', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
      }
    }
    // matmenys
    const tkH = [0, W];
    ops.forEach((q) => tkH.push(q.a, q.b));
    // viršutinės spintelės ir gartraukiai (z ≥ 120 cm) – atskira matmenų linija viršuje; apačioje – grindų moduliai
    const isUp = (x) => { const zz = x.it.z != null ? x.it.z : x.c.z != null ? x.c.z : 0; return zz >= 120 && x.c.model !== 'socket' && x.c.model !== 'mirror'; };
    const tkI = [0, W], tkU = [0, W];
    its.forEach((x) => { if (x.side || x.c.model === 'socket' || x.c.km === 'top') return; (isUp(x) ? tkU : tkI).push(x.a, x.b); });
    if (tkI.length > 2) chain(out, tkI.map(X), { dir: 'h', at: Z(-12 - out.u(6)), from: Z(-12 - out.u(1)), side: -1 });
    const upChain = tkU.length > 2;
    if (upChain) chain(out, tkU.map(X), { dir: 'h', at: Z(Hroom + slab + out.u(5)), from: Z(Hroom + slab + out.u(1)), side: 1 });
    chain(out, tkH.map(X), { dir: 'h', at: Z(-12 - out.u(tkI.length > 2 ? 13 : 6)), from: Z(-12 - out.u(1)), side: -1 });
    // vertikalios žymos pagal svarbą; per arti esančios praleidžiamos
    const cand = [0, Hroom];
    ops.forEach((q) => { if (q.z0 > 1) cand.push(q.z0); cand.push(q.z1); });
    if (pMin < Hroom - 1) cand.push(pMin);
    if (tH > 0 && tH < Math.min(Hroom, topMax) - 1) cand.push(tH);
    if (its.some((x) => !x.side && /^kitchen|island/.test(x.c.model))) cand.push(90, ...(its.some((x) => !x.side && x.c.model === 'kitchen') ? [145] : []));
    if (its.some((x) => !x.side && ['base', 'drawer', 'sink', 'dish', 'hob', 'corner'].includes(x.c.km))) cand.push(90); // stalviršio viršus (kitchen.js: 87 + 3)
    its.filter((x) => !x.side && x.c.km === 'upper').slice(0, 1).forEach((x) => { const zz = x.it.z != null ? x.it.z : x.c.z; cand.push(zz, zz + N.itemDims(x.it).h); });
    const tkV = [];
    cand.forEach((z) => { if (!tkV.some((v) => Math.abs(v - z) < out.u(3.4))) tkV.push(z); });
    chain(out, tkV.map(Z), { dir: 'v', at: X(W + tr + out.u(7)), from: X(W + tr + out.u(1)), side: 1 });
    // pavadinimas ir pastabos
    const f = [-e.nIn[0], -e.nIn[1]];
    const ang = (Math.atan2(-f[1], f[0]) * 180) / Math.PI;
    const wn = ['rytinė', 'šiaurės rytų', 'šiaurinė', 'šiaurės vakarų', 'vakarinė', 'pietvakarių', 'pietinė', 'pietryčių'][((Math.round(ang / 45) % 8) + 8) % 8];
    const ty = Z(Hroom + slab + out.u(upChain ? 14 : 5));
    out.pl(circ([X(out.u(3)), ty + out.u(1)], out.u(3), 18), 'view', { f: '#ffffff', L: 'TEKSTAS' });
    out.tx(X(out.u(3)), ty, String(k + 1), { h: TXT.m, b: true });
    out.tx(X(out.u(8)), ty, (e.ext ? 'Išorinė' : 'Vidinė') + ' siena · ' + wn + (e.ext ? '' : ''), { h: TXT.m, a: 'start', b: true, L: 'TEKSTAS' });
    if (tile && tH > 0 && W > out.u(40)) out.tx(X(out.u(2)), Z(Math.min(tH, pMin) - out.u(3.5)), 'Plytelės ' + ((tm && tm.short) || '').toLowerCase() + ', iki ' + mmTxt(tH), { h: 1.8, a: 'start', L: 'TEKSTAS', col: '#2f3236', halo: true });
    return { w: W + tl + tr, h: Hroom + slab + 12, up: upChain ? new Set(tkU.map((v) => Math.round(v))).size - 1 : 0 };
  }
  function intElevOut(p, rid, S, widthMm, limMm) {
    const out = new Out(S);
    const r = p.rooms.find((q) => q.id === rid) || DR.intRooms(p)[0];
    if (!r) { out.tx(0, 0, 'Nėra virtuvės ar vonios patalpų', { h: TXT.l }); return { out, info: {} }; }
    const Lv = LVL(p, r.level), Hroom = Lv.height, slab = Lv.slab;
    const { E, g } = roomInner(p, r);
    const walls = E.map((e, k) => ({ e, k })).filter((x) => x.e.W > 30);
    const hasUp = p.items.some((it) => it.level === r.level && N.ITEMS[it.cat] && (N.ITEMS[it.cat].km === 'upper' || N.ITEMS[it.cat].km === 'hood') && G.inPoly([it.x, it.y], r.pts)); // viršutinių spintelių matmenų linija
    const gapX = out.u(22), rowH = Hroom + slab + 12 + out.u(hasUp ? 41 : 31);

    // schema
    const kp = r.pts;
    const bb = G.bbox(kp);
    const ks = Math.min(1, (Hroom * 0.9) / Math.max(bb.w, bb.h));
    const kx0 = -(bb.w * ks) - out.u(24), ky0 = 0;
    const KP = (q) => [kx0 + (q[0] - bb.x0) * ks, ky0 + (bb.y1 - q[1]) * ks];
    out.pl(kp.map(KP), 'cut', { f: mix((N.ROOM_TYPES[r.type] || {}).c || '#eeeeee', 0.4), L: 'PJUVIAI' });
    p.items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || it.level !== r.level || c.stairs || c.ceiling || c.outdoor || c.model === 'socket' || !G.inPoly([it.x, it.y], r.pts)) return;
      const dm = N.itemDims(it);
      out.pl(G.itemPts(it, dm.w, dm.d).map(KP), 'thin', { f: '#ffffff', L: 'BALDAI' });
    });
    walls.forEach(({ e, k }) => {
      const m = [(e.A[0] + e.B[0]) / 2 + e.nIn[0] * 30 / ks, (e.A[1] + e.B[1]) / 2 + e.nIn[1] * 30 / ks];
      const c = KP(m);
      out.pl(circ(c, out.u(2.6), 16), 'view', { f: '#ffffff', L: 'TEKSTAS' });
      out.tx(c[0], c[1] - out.u(0.9), String(k + 1), { h: TXT.s, b: true });
      // žiūrėjimo rodyklė link sienos
      const tip = KP([(e.A[0] + e.B[0]) / 2 + e.nIn[0] * 10 / ks, (e.A[1] + e.B[1]) / 2 + e.nIn[1] * 10 / ks]);
      const dx = tip[0] - c[0], dy = tip[1] - c[1], dl = Math.hypot(dx, dy) || 1;
      const ux = dx / dl, uy = dy / dl, s0 = out.u(2.6), s1 = Math.max(s0 + out.u(1.5), dl);
      out.pl([[c[0] + ux * s1, c[1] + uy * s1], [c[0] + ux * s0 - uy * out.u(1.3), c[1] + uy * s0 + ux * out.u(1.3)], [c[0] + ux * s0 + uy * out.u(1.3), c[1] + uy * s0 - ux * out.u(1.3)]], 'thin', { f: '#111317', L: 'TEKSTAS' });
    });
    const area = N.Core.areas.roomArea(p, r);
    out.tx(kx0, ky0 - out.u(7), (r.name || 'Patalpa') + ' · ' + (Math.round(area * 10 + 1e-7) / 10).toFixed(1).replace('.', ',') + ' m²', { h: TXT.m, a: 'start', b: true, L: 'TEKSTAS' });
    out.tx(kx0, ky0 - out.u(11), 'Schema be mastelio · h = ' + (Hroom / 100).toFixed(2).replace('.', ',') + ' m', { h: 1.8, a: 'start', L: 'TEKSTAS', col: '#5d6573' });
    // sienos dedamos eilėmis, kol telpa į A3 braižymo plotį (schema – pirmos eilės kairėje)
    const limit = out.u(limMm || widthMm || 325) - (bb.w * ks + out.u(24));
    let x = 0, rr = 0;
    const upDims = []; // viršutinių spintelių matmenų linijos (testams)
    walls.forEach(({ e, k }) => {
      const w = e.W + e.prev.t + e.next.t + out.u(12);
      if (x > 0 && x + w > limit) { x = 0; rr++; }
      const we = wallElev(out, p, r, e, k, x + e.prev.t, -rr * rowH, g, Hroom, slab);
      if (we.up) upDims.push(we.up);
      x += w + gapX;
    });
    // jei matmenys/užrašai išlindo už lapo pločio – dėliojama siauriau
    const lm = limMm || widthMm || 325;
    if (widthMm && rr < walls.length - 1 && out.bbox().w > out.u(widthMm) && lm > 80) return intElevOut(p, rid, S, widthMm, lm - 12);
    return { out, info: { room: r, upDims } };
  }

  /* ================= SVG ================= */
  function patDefs(S) {
    const k = S / 100; // tankumą laikome pastovų popieriuje
    const P = (id, w, h, body, extra = '') => `<pattern id="pat-${id}" patternUnits="userSpaceOnUse" width="${w * k}" height="${h * k}" ${extra}><g transform="scale(${k})">${body}</g></pattern>`;
    return `<defs>
${P('earth', 30, 30, '<path d="M0 30L30 0M-8 8L8 -8M22 38L38 22" stroke="#8a6a4a" stroke-width="1.2"/>')}
${P('brick', 24, 15, '<path d="M0 7.5H24M0 15H24M6 0V7.5M18 7.5V15" stroke="rgba(0,0,0,.28)" stroke-width="0.8" fill="none"/>')}
${P('sidH', 20, 20, '<path d="M0 19.5H20" stroke="rgba(0,0,0,.28)" stroke-width="1" fill="none"/>')}
${P('sidV', 15, 20, '<path d="M14.5 0V20" stroke="rgba(0,0,0,.28)" stroke-width="1" fill="none"/>')}
${P('panel', 120, 100, '<path d="M0 99.5H120M119.5 0V100" stroke="rgba(0,0,0,.3)" stroke-width="1" fill="none"/>')}
${P('stone', 40, 22, '<path d="M0 11H40M0 22H40M14 0V11M30 11V22" stroke="rgba(0,0,0,.25)" stroke-width="0.8" fill="none"/>')}
${P('tile', 30, 32, '<path d="M0 31.5H30M7 31.5Q15 25 23 31.5" stroke="rgba(0,0,0,.3)" stroke-width="1" fill="none"/>')}
${P('seam', 50, 50, '<path d="M49.5 0V50" stroke="rgba(255,255,255,.25)" stroke-width="1.6" fill="none"/>')}
${P('conc', 30, 30, '<circle cx="6" cy="7" r="1.1" fill="rgba(0,0,0,.35)"/><circle cx="20" cy="18" r="1.4" fill="rgba(0,0,0,.3)"/><path d="M12 26l3-3" stroke="rgba(0,0,0,.35)"/>')}
${P('block', 25, 25, '<path d="M0 25L25 0" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>')}
${P('ins', 20, 20, '<path d="M0 10Q5 0 10 10T20 10" stroke="rgba(120,90,20,.6)" stroke-width="1" fill="none"/>')}
${P('hatch45', 12, 12, '<path d="M0 12L12 0M-3 3L3 -3M9 15L15 9" stroke="rgba(0,0,0,.45)" stroke-width="0.7"/>')}
${P('dots', 14, 14, '<circle cx="3.5" cy="3.5" r="0.9" fill="rgba(0,0,0,.4)"/><circle cx="10.5" cy="10.5" r="0.9" fill="rgba(0,0,0,.4)"/>')}
${P('plaster', 18, 18, '<circle cx="4" cy="5" r="0.7" fill="rgba(0,0,0,.18)"/><circle cx="13" cy="12" r="0.6" fill="rgba(0,0,0,.15)"/><circle cx="9" cy="16" r="0.5" fill="rgba(255,255,255,.35)"/>')}
${P('eps', 16, 16, '<circle cx="4" cy="4" r="2.2" fill="none" stroke="rgba(110,90,30,.45)" stroke-width="0.6"/><circle cx="12" cy="12" r="2.2" fill="none" stroke="rgba(110,90,30,.45)" stroke-width="0.6"/>')}
${P('xps', 12, 12, '<path d="M0 12L12 0M0 0L12 12" stroke="rgba(30,80,140,.35)" stroke-width="0.6"/>')}
${P('wood', 40, 12, '<path d="M0 4Q10 1 20 4T40 4M0 9Q12 7 22 9T40 9" stroke="rgba(110,70,20,.4)" stroke-width="0.6" fill="none"/>')}
${P('gravel', 20, 20, '<circle cx="5" cy="6" r="2" fill="none" stroke="rgba(0,0,0,.35)"/><circle cx="15" cy="15" r="2.5" fill="none" stroke="rgba(0,0,0,.35)"/>')}
</defs>`;
  }
  function svgStyle(S) {
    const w = (mm) => r2((mm * S) / 10);
    return `<style>
.st-cut{stroke:#111317;stroke-width:${w(LW.cut)};stroke-linejoin:round}
.st-view{stroke:#22252a;stroke-width:${w(LW.view)};stroke-linejoin:round}
.st-thin{stroke:#33373d;stroke-width:${w(LW.thin)};stroke-linejoin:round}
.st-dim,.st-dimk{stroke:#22252a;stroke-width:${w(LW.dim)};fill:none}
.st-dimk{stroke-width:${w(0.35)}}
.st-hid{stroke:#5d6573;stroke-width:${w(LW.hid)};stroke-dasharray:${w(2)} ${w(1.2)};fill:none}
.st-gr{stroke:#111317;stroke-width:${w(LW.gr)};fill:none;stroke-linecap:round}
.st-cover{stroke:#22252a;stroke-width:${w(LW.cover)};fill:none}
.st-axis{stroke:#d4351c;stroke-width:${w(0.25)};stroke-dasharray:${w(6)} ${w(1.5)} ${w(1)} ${w(1.5)};fill:none}
.st-none{stroke:none}
text{font-family:Helvetica,Arial,sans-serif;fill:#111317}
</style>`;
  }
  function primsSVG(out) {
    const S = out.S;
    let s = '';
    for (const e of out.a) {
      if (e.dxfOnly) continue;
      if (e.t === 'pl') {
        const pts = e.pts.map((q) => r2(q[0]) + ',' + r2(-q[1])).join(' ');
        const fill = e.pat ? `url(#pat-${e.pat})` : e.f || 'none';
        let st = `class="st-${e.st}"`;
        let style = '';
        if (e.col) style += `stroke:${e.col};`;
        if (e.op != null) style += `fill-opacity:${e.op};`;
        if (e.dash === true) style += `stroke-dasharray:${r2(S * 0.15)} ${r2(S * 0.1)};`;
        if (Array.isArray(e.dash)) style += `stroke-dasharray:${e.dash.map((v) => r2((v * S) / 10)).join(' ')};`; // mm popieriuje (STATYB inžinerijos lapai)
        if (e.w) style += `stroke-width:${r2((e.w * S) / 10)};stroke-linecap:round;stroke-linejoin:round;`; // linijos storis, mm popieriuje
        if (e.holes) {
          const ring = (P) => 'M' + P.map((q) => r2(q[0]) + ' ' + r2(-q[1])).join('L') + 'Z';
          const d = ring(e.pts) + e.holes.map(ring).join('');
          if (e.pat && e.f) s += `<path d="${d}" fill="${e.f}" fill-rule="evenodd" stroke="none"/>`;
          s += `<path d="${d}" ${st} fill="${fill}" fill-rule="evenodd"${style ? ` style="${style}"` : ''}/>`;
          continue;
        }
        const tag = e.c ? 'polygon' : 'polyline';
        if (e.pat && e.f) s += `<${tag} points="${pts}" fill="${e.f}" stroke="none"${e.op != null ? ` fill-opacity="${e.op}"` : ''}/>`;
        s += `<${tag} points="${pts}" ${st} fill="${e.c ? fill : 'none'}"${style ? ` style="${style}"` : ''}/>`;
      } else {
        const fs = r2((e.h * S) / 10);
        const anchor = e.a === 'start' ? 'start' : e.a === 'end' ? 'end' : 'middle';
        const tr = e.rot ? ` transform="rotate(${-e.rot} ${r2(e.x)} ${r2(-e.y)})"` : '';
        const sty = (e.col ? `fill:${e.col};` : '') + (e.halo ? `paint-order:stroke;stroke:#fff;stroke-width:${r2(fs * 0.28)};stroke-linejoin:round;` : '');
        s += `<text x="${r2(e.x)}" y="${r2(-e.y)}" font-size="${fs}" text-anchor="${anchor}"${e.b ? ' font-weight="700"' : ''}${sty ? ` style="${sty}"` : ''}${tr}>${esc(e.s)}</text>`;
      }
    }
    return s;
  }

  /* Plano CSS spaudai (drawLevel klasės). */
  const PLAN_CSS = (S) => {
    const w = (mm) => r2((mm * S) / 10);
    return `.room{stroke:none;fill-opacity:.45}.zone{opacity:.55}.we{fill:#1b1d22}.wi{fill:#4b505a}.cut{fill:#fff}.ol{fill:none;stroke:#424955;stroke-width:${w(0.18)}}.lf{stroke-width:${w(0.3)}}.oa{fill:none;stroke:#424955;stroke-width:${w(0.13)};stroke-dasharray:${w(1.2)} ${w(0.8)}}.og2{stroke:#4f9de0;stroke-width:${w(0.2)}}.fs{fill:#fff;stroke:#424955;stroke-width:${w(0.13)}}.fl2{fill:none;stroke:#424955;stroke-width:${w(0.1)}}.gl2{stroke:#4f9de0;stroke-width:${w(0.25)}}.rug{fill:rgba(0,0,0,.04);stroke:#424955;stroke-width:${w(0.1)};stroke-dasharray:${w(0.8)} ${w(0.5)}}.tree{fill:rgba(79,138,58,.3);stroke:#4f8a3a}.tree2{fill:rgba(79,138,58,.2)}.tl{stroke:#4f8a3a;stroke-width:${w(0.1)}}.roofs{fill:rgba(90,90,90,.1);stroke:#424955}.el{fill:#fff;stroke:#ff5a1f;stroke-width:${w(0.13)}}.elw{stroke:#ff5a1f;stroke-width:${w(0.13)}}.lt{fill:rgba(255,200,60,.25);stroke:#c99a1c}.arr{fill:none;stroke:#111;stroke-width:${w(0.2)}}.void rect{fill:none;stroke:#424955;stroke-width:${w(0.13)};stroke-dasharray:${w(1.5)} ${w(1)}}.void line{stroke:#424955;stroke-width:${w(0.13)};stroke-dasharray:${w(1.5)} ${w(1)}}.ghost{display:none}.orph{display:none}.wl,.op,.lt{display:none}.it .fs,.it rect,.it path,.it circle,.it polygon,.it line{vector-effect:none}`;
  };

  let clipN = 0;
  function planGroup(p, li, S, bb) {
    const id = 'pc' + ++clipN;
    const pad = 0;
    return `<clipPath id="${id}"><rect x="${r2(bb.x0 - pad)}" y="${r2(-bb.y1 - pad)}" width="${r2(bb.w + pad * 2)}" height="${r2(bb.h + pad * 2)}"/></clipPath><g class="plan" clip-path="url(#${id})"><style>${PLAN_CSS(S)}</style>${N.drawLevel(p, li, { scale: 1, labels: false, mono: true })}</g>`;
  }

  /* ================= Viešas API ================= */
  const SCALES = [50, 100, 150, 200, 250, 300, 400];
  const AREA = { x0: 24, y0: 14, x1: 406, y1: 240 }; // A3 lapo braižymo zona (mm)

  /* Papildomi lapų tipai iš kitų modulių (pvz. details.js – mazgai): DR.kinds[kind] = {build, title, num, notes, list, scales, sub} */
  DR.kinds = DR.kinds || {};
  function build(kind, p, arg, S, o) {
    const r = build0(kind, p, arg, S, o);
    if (N.Changes && p.revisions && p.revisions.length) N.Changes.decorate(p, kind, arg, r, S); // GRK-10: debesėliai ant paskutinės revizijos pakeitimų
    if (kind === 'plan') planHooks(r, p, arg, S);
    if (kind === 'found') DR.foundHooks.forEach((h) => { try { h(r, p, S, o || {}); } catch (e) { console.error('pamatų plano papildinys', e); } }); // V2-E5: padiniai pamatai po kolonomis
    if (kind === 'sect') DR.sectHooks.forEach((h) => { try { h(r, p, arg, S, o || {}); } catch (e) { console.error('pjūvio papildinys', e); } }); // T34: sijos, kolonos (tarpatramis.js)
    return r;
  }
  /** Plano lapo papildiniai (r, p, li, S) => void – primityvai į r.out (SVG, PDF ir DXF); pvz., GRK-15 remonto būsenos (renovacija.js). */
  DR.planHooks = DR.planHooks || [];
  /** Fasado paviršių papildiniai (p, F) => void – papildomi 3D paviršiai { P: [[x, y, z]…], n: [nx, ny, 0], kind, f, st, L } (fasadai, pjūviai). */
  DR.faceHooks = DR.faceHooks || [];
  /** Pjūvio lapo papildiniai (r, p, sec, S, o) => void; o.hi – programos peržiūra (paryškinimai ne PDF). */
  DR.sectHooks = DR.sectHooks || [];
  /** Pamatų plano papildiniai (r, p, S, o) => void. */
  DR.foundHooks = DR.foundHooks || [];
  const planHooks = (r, p, li, S) => DR.planHooks.forEach((h) => { try { h(r, p, li, S); } catch (e) { console.error('plano papildinys', e); } });
  function build0(kind, p, arg, S, o) {
    if (DR.kinds[kind]) return DR.kinds[kind].build(p, arg, S, o || {});
    if (kind === 'elev') { COLOR = !!(o && o.color); try { return elevationOut(p, arg, S, o || {}); } finally { COLOR = false; } }
    if (kind === 'int') return intElevOut(p, arg, S, o && o.widthMm);
    if (kind === 'sect') return sectionOut(p, arg, S);
    if (kind === 'roof') return roofPlanOut(p, S);
    if (kind === 'found') return foundPlanOut(p, S);
    return planOut(p, arg, S, { geometry: false, walls: true, sections: DR.sectionsFor(p).concat([DR.stairSection(p)].filter((x) => x && !x.existing)), axes: !!(o && o.axes) }); // axes – PP paketui (pdf-pp.js)
  }
  function pickScale(kind, p, arg, area, o) {
    for (const S of DR.kinds[kind] ? DR.kinds[kind].scales || SCALES : kind === 'int' ? [20, 25, 50, 75].concat(SCALES.slice(1)) : SCALES) {
      const { out } = build(kind, p, arg, S, o);
      const bb = out.bbox();
      const k = 10 / S;
      if (bb.w * k <= area.w && bb.h * k <= area.h) return S;
    }
    return SCALES[SCALES.length - 1];
  }
  const SEC_LET = 'ABCDEFGHIJKLMNOPRSTUVZ';
  /** Naudotojo pjūvio linijos (p.sections) – su vardais; tuščias sąrašas, jei jų nėra. */
  DR.userSections = (p) => (Array.isArray(p.sections) ? p.sections : []).filter((s) => s && s.a && s.b && G.dist(s.a, s.b) > 20).map((s, i) => Object.assign({}, s, { name: s.name || SEC_LET[i % SEC_LET.length] }));
  DR.nextSectionName = (p) => { const used = new Set((p.sections || []).map((s) => s.name)); for (const c of SEC_LET) if (!used.has(c)) return c; return 'Z' + ((p.sections || []).length + 1); };
  DR.sectionsFor = (p) => {
    const us = DR.userSections(p);
    if (us.length) return us;
    const st = DR.state && DR.state.pid === p.id ? DR.state : null;
    return [st ? st.A : DR.defaultSection(p, 'x'), st ? st.B : DR.defaultSection(p, 'y')].map((s, i) => Object.assign({ name: i ? 'B' : 'A' }, s));
  };

  function titleOf(kind, p, arg) {
    if (DR.kinds[kind]) return DR.kinds[kind].title(p, arg);
    if (kind === 'elev') return PROJ[arg].name;
    if (kind === 'sect') return 'Pjūvis ' + (arg.name || 'A') + '–' + (arg.name || 'A');
    if (kind === 'roof') return 'Stogo planas';
    if (kind === 'found') return 'Pamatų planas';
    if (kind === 'int') { const r = p.rooms.find((q) => q.id === arg); return 'Sienų išklotinės – ' + ((r && r.name) || 'patalpa'); }
    return N.levelName(arg) + ' – planas su matmenimis';
  }

  /** Turinio SVG be lapo rėmelio (PDF, miniatiūros). */
  DR.contentSVG = (p, kind, arg, opts = {}) => {
    const S = opts.S || 100;
    const r = build(kind, p, arg, S, opts);
    const out = r.out;
    let body = primsSVG(out);
    let bb = out.bbox();
    if (kind === 'plan') {
      body = planGroup(p, arg, S, r.info.clip || bb) + body;
    }
    const pad = (S * (opts.padMm != null ? opts.padMm : 6)) / 10;
    const vb = [bb.x0 - pad, -bb.y1 - pad, bb.w + pad * 2, bb.h + pad * 2];
    const pxPerCm = opts.pxPerCm || 0.6;
    const W = Math.round(vb[2] * pxPerCm), H = Math.round(vb[3] * pxPerCm);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r2).join(' ')}" width="${W}" height="${H}">${patDefs(S)}${svgStyle(S)}<rect x="${r2(vb[0])}" y="${r2(vb[1])}" width="${r2(vb[2])}" height="${r2(vb[3])}" fill="#fff"/>${body}</svg>`;
    return { svg, w: W, h: H, info: r.info };
  };

  /** A3 lapas su rėmeliu ir spaudu. Grąžina {svg, w:420, h:297 (mm), S}. */
  DR.sheetSVG = (p, kind, arg, opts = {}) => {
    const rev = !opts.noRev && N.Changes && N.Changes.revSVG ? N.Changes.revSVG(p) : null; // GRK-10: revizijų lentelė virš spaudo
    const revH = rev ? rev.h + 2 : 0;
    const area = { w: AREA.x1 - AREA.x0, h: AREA.y1 - AREA.y0 - revH };
    if (kind === 'int' && !opts.widthMm) opts = Object.assign({}, opts, { widthMm: area.w - 4 });
    const S = opts.S || pickScale(kind, p, arg, area, opts);
    const r = build(kind, p, arg, S, opts);
    const out = r.out;
    let body = primsSVG(out);
    let bb = out.bbox();
    if (kind === 'plan') {
      body = planGroup(p, arg, S, r.info.clip || bb) + body;
    }
    const k = 10 / S;
    const cx = (AREA.x0 + AREA.x1) / 2, cy = (AREA.y0 + AREA.y1 - revH) / 2;
    const bcx = (bb.x0 + bb.x1) / 2, bcy = -(bb.y0 + bb.y1) / 2;
    const tr = `translate(${r2(cx)} ${r2(cy)}) scale(${k}) translate(${r2(-bcx)} ${r2(-bcy)})`;
    const title = opts.title || titleOf(kind, p, arg);
    const num = opts.num || (DR.kinds[kind] ? DR.kinds[kind].num(p, arg) : kind === 'found' ? 'B-10' : kind === 'roof' ? 'B-19' : kind === 'plan' ? 'B-1' + (arg + 1) : kind === 'elev' ? 'B-2' + (DR.SIDES.indexOf(arg) + 1) : kind === 'int' ? 'B-4' + (Math.max(0, DR.intRooms(p).findIndex((r) => r.id === arg)) + 1) : 'B-3' + (Math.max(0, DR.sectionsFor(p).findIndex((q) => q.name === arg.name)) + 1));
    const date = new Date().toLocaleDateString(N.LOCALE);
    const notes = sheetNotes(p, kind, arg, r.info);
    const tb = titleBlock(p, title, S, date, num, kind);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm">${patDefs(S).replace(/<pattern /g, '<pattern ')}
<rect width="420" height="297" fill="#fff"/>
<rect x="20" y="10" width="390" height="277" fill="none" stroke="#111317" stroke-width="0.5"/>
<g transform="${tr}">${svgStyle(S)}${body}</g>
${opts.noNotes ? '' : notes}${opts.noTitleBlock ? '' : tb}${rev ? rev.svg : ''}</svg>`;
    // noNotes / noTitleBlock – kai pastabas ir spaudą piešia PDF modulis (pdf-pp.js: vektorinis spaudas su stadija)
    return { svg, w: 420, h: 297, S, title, info: r.info, rev: rev ? rev.last : null };
  };

  function sheetNotes(p, kind, arg, info) {
    const lines = DR.kinds[kind] && DR.kinds[kind].notes ? DR.kinds[kind].notes(p, arg, info) : [];
    const fac = N.MAT[p.exterior.facade];
    const up = p.exterior.upper && N.MAT[p.exterior.upper];
    const cov = N.MAT[p.roof.cover];
    const rt = N.ROOF_TYPES[p.roof.type];
    if (kind === 'elev') {
      lines.push('Fasadas: ' + (fac ? fac.name : '') + (up ? '; viršutinė dalis: ' + up.name : ''));
      lines.push('Stogas: ' + (rt ? rt.name : '') + (rt && !rt.flat ? ', ' + p.roof.pitch + '°, ' + (cov ? cov.name : '') : ''));
      lines.push('Cokolis – iki ±0,000. Šiaurė – plano viršus.');
    } else if (kind === 'sect') {
      lines.push('Sienos: ' + ((N.STRUCTURES || {})[p.exterior.structure] || 'Keraminiai blokeliai') + ', su šiltinimu (' + p.settings.extWall + ' cm)');
      lines.push('Pamatai: ' + ((N.FOUNDATIONS || {})[p.exterior.foundation] || 'Juostiniai pamatai') + '. Perdangos: ' + ((N.SLABS || {})[p.exterior.slabType] || 'Gelžbetoninė perdanga'));
      lines.push('Pertvaros: ' + ((N.PARTITIONS || {})[p.exterior.partition] || 'Gipso kartono pertvaros') + ' (' + p.settings.intWall + ' cm)');
      if (info && info.stairs) lines.push(...info.stairs.lines.slice(0, 2)); // pjūvis eina per laiptus – pakopos, h/b, turėklas
    } else if (kind === 'roof') {
      lines.push('Stogas: ' + (rt ? rt.name : '') + (rt && !rt.flat ? ', nuolydis ' + p.roof.pitch + '°, iškyša ' + (p.roof.overhang != null ? p.roof.overhang : 50) + ' cm' : '') + '. Danga: ' + (rt && rt.flat ? (p.roof.type === 'green' ? 'žalias stogas' : 'bituminė membrana') : cov ? cov.name : ''));
      lines.push('Rodyklės – vandens nuotėkio kryptis. Punktyru – išorinių sienų kontūras po stogu.');
      lines.push('Lietvamzdžiai – kas ≤ 10 m karnizo; stoglangiai ir frontonėliai – pagal 3D modelį.');
    } else if (kind === 'int' && info && info.room) {
      const r = info.room, tl = tileOf(r), tm = tl && N.MAT[tl.mat];
      const Lv = LVL(p, r.level);
      lines.push('Patalpa: ' + (r.name || '') + ', ' + N.levelName(r.level).toLowerCase() + ', grindys–lubos ' + Lv.height * 10 + ' mm. Aukščiai – nuo švarių grindų.');
      const kit = p.items.some((it) => it.level === r.level && N.ITEMS[it.cat] && /^kitchen/.test(N.ITEMS[it.cat].model || '') && G.inPoly([it.x, it.y], r.pts));
      lines.push((tl ? 'Sienų plytelės: ' + (tm ? tm.name : '') + ', iki ' + (tl.h === 'full' ? 'lubų' : tl.h * 10 + ' mm') : 'Sienos: ' + ((N.MAT[r.wall || (N.ROOM_TYPES[r.type] || {}).wall] || {}).name || 'dažytos')) + (kit ? '; virtuvės prijuostė – plytelės 900…1450 mm.' : '.'));
      lines.push('Baldai ir įranga – pagal planą; pastatoma vieta tikslinama baldų gamintojo. Rozetės ir jungikliai – pagal elektros planą.');
    } else if (kind === 'found') {
      const fd = p.exterior.foundation || 'PAM-01';
      lines.push('Pamatai: ' + ((N.FOUNDATIONS || {})[fd] || '') + (fd === 'PAM-01' ? ' – g/b juosta ' + p.settings.extWall * 10 + ' mm, padas +150 mm į abi puses (punktyru), pado altitudė −1,500' : fd === 'PAM-02' ? ' – g/b plokštė 100 mm ant 300 mm EPS, sustorinti kraštai po sienomis (punktyru), pagrindas – sutankinta skalda' : ' – poliai Ø300, ilgis ~4,5 m, žingsnis ≤ 2,5 m; g/b rostverkas po sienomis'));
      lines.push('Betonas C25/30, armatūra B500B. Hidroizoliacija – bituminė; drenažas pagal geologinius tyrimus.');
      lines.push('Pamatai – tik po laikančiomis sienomis (išorinės ir vidinės ≥ 15 cm); lengvos pertvaros statomos ant grindų plokštės.');
      lines.push('Ašys: 1, 2, 3… – vertikalios, A, B, C… – horizontalios. Matmenys tarp ašių – sienų ašimis.');
    } else if (info && info.table) {
      const tot = info.table.reduce((s, x) => s + x.area, 0);
      const cols = 3;
      const per = Math.ceil(info.table.length / cols);
      let s = '';
      info.table.forEach((x, i) => {
        const c = Math.floor(i / per), rr = i % per;
        const x0 = 24 + c * 70, y0 = 252 + rr * 3.6;
        s += `<text x="${x0}" y="${y0}" font-size="2.4" font-family="Helvetica,Arial,sans-serif" fill="#2340ff" font-weight="700">${esc(x.nr)}</text><text x="${x0 + 9}" y="${y0}" font-size="2.4" font-family="Helvetica,Arial,sans-serif">${esc(x.name.length > 26 ? x.name.slice(0, 25) + '…' : x.name)}</text><text x="${x0 + 64}" y="${y0}" font-size="2.4" font-family="Helvetica,Arial,sans-serif" text-anchor="end">${x.area.toFixed(2).replace('.', ',')}</text>`;
      });
      if (per > 9) s = '';
      return `<g><text x="24" y="247" font-size="3" font-weight="700" font-family="Helvetica,Arial,sans-serif">Patalpų eksplikacija (m²) – iš viso ${tot.toFixed(2).replace('.', ',')} m²</text>${s}</g>`;
    }
    return `<g font-family="Helvetica,Arial,sans-serif">${lines.map((t, i) => `<text x="24" y="${250 + i * 5}" font-size="2.8">${esc(t)}</text>`).join('')}</g>`;
  }

  function titleBlock(p, title, S, date, num, kind) {
    const x = 245, y = 247, w = 165, h = 40;
    const t = (tx, ty, s, size, b, col) => `<text x="${tx}" y="${ty}" font-size="${size}" font-family="Helvetica,Arial,sans-serif"${b ? ' font-weight="700"' : ''}${col ? ` fill="${col}"` : ''}>${esc(s)}</text>`;
    return `<g>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#111317" stroke-width="0.5"/>
<line x1="${x}" y1="${y + 10}" x2="${x + w}" y2="${y + 10}" stroke="#111317" stroke-width="0.25"/>
<line x1="${x}" y1="${y + 26}" x2="${x + w}" y2="${y + 26}" stroke="#111317" stroke-width="0.25"/>
<line x1="${x + 115}" y1="${y + 26}" x2="${x + 115}" y2="${y + h}" stroke="#111317" stroke-width="0.25"/>
<line x1="${x + 140}" y1="${y + 26}" x2="${x + 140}" y2="${y + h}" stroke="#111317" stroke-width="0.25"/>
<rect x="${x}" y="${y}" width="5" height="10" fill="#2340ff"/><rect x="${x + 5}" y="${y}" width="2" height="10" fill="#ff5a1f"/>
${t(x + 10, y + 6.6, 'Namo konfigūratorius · ' + (p.name || 'Mano namas'), 3.4, true)}
${t(x + 4, y + 17, title, 4.4, true)}
${t(x + 4, y + 23, DR.kinds[kind] && DR.kinds[kind].sub ? DR.kinds[kind].sub : kind === 'plan' ? 'Matmenys milimetrais, plotai m²' : 'Matmenys milimetrais, aukščiai metrais nuo ±0,000', 2.3, false, '#5d6573')}
${t(x + 4, y + 31, 'Projektas', 2, false, '#5d6573')}${t(x + 4, y + 36.5, (p.name || 'Mano namas').slice(0, 44), 2.9, true)}
${t(x + 118, y + 31, 'Mastelis', 2, false, '#5d6573')}${t(x + 118, y + 36.5, DR.kinds[kind] && DR.kinds[kind].noScale ? 'be mastelio' : '1:' + S, DR.kinds[kind] && DR.kinds[kind].noScale ? 2.9 : 3.2, true)}
${t(x + 143, y + 31, 'Lapas', 2, false, '#5d6573')}${t(x + 143, y + 36.5, num, 3.2, true)}
${t(x + w - 2, y + 6.6, date, 2.4, false, '#5d6573').replace('<text ', '<text text-anchor="end" ')}
</g>`;
  }

  /* Visas brėžinių komplektas (DXF, PDF). */
  DR.sheetList = (p) => {
    const L = [];
    if (levelsWithRooms(p).length) L.push({ kind: 'found', arg: 0 });
    levelsWithRooms(p).forEach((li) => L.push({ kind: 'plan', arg: li }));
    if (levelsWithRooms(p).some((li) => li >= 0)) L.push({ kind: 'roof', arg: 0 });
    DR.SIDES.forEach((s) => L.push({ kind: 'elev', arg: s }));
    DR.sectionsFor(p).forEach((s) => L.push({ kind: 'sect', arg: s }));
    DR.intRooms(p).forEach((r) => L.push({ kind: 'int', arg: r.id }));
    Object.keys(DR.kinds).forEach((k) => (DR.kinds[k].list ? DR.kinds[k].list(p) : []).forEach((a) => L.push({ kind: k, arg: a })));
    return L;
  };

  /* Primityvai DXF (planams su geometrija). */
  DR.primsFor = (p, kind, arg, S = 100) => {
    if (kind === 'plan') { const r = planOut(p, arg, S, { geometry: true, sections: DR.sectionsFor(p).concat([DR.stairSection(p)].filter((x) => x && !x.existing)) }); if (N.Changes && p.revisions && p.revisions.length) N.Changes.decorate(p, kind, arg, r, S); planHooks(r, p, arg, S); return r.out; }
    return build(kind, p, arg, S).out;
  };
  DR.titleOf = titleOf;
  // bendri įrankiai kitiems brėžinių moduliams
  DR.lib = { Out, circ, chain, levelMark, mmTxt, lvTxt, mix, esc, TXT, LW, TER, AREA, PLAN_CSS };
  DR._internal = { exteriorFaces, interiorFaces, outerEdges, cutInterval };
})();
