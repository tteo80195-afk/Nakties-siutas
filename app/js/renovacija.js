/* Namo konfigūratorius — GRK-15: esamos būklės (remonto) režimas.
   1) Kambarys iš išmatuotų sienų ilgių ir 2 įstrižainių: keturkampis ABCD (AB, BC, CD, DA, AC, BD) – mažiausiųjų kvadratų sprendinys
      (Gauss–Newton, 6 matavimai, 5 nežinomieji); neatitikimas rodomas (įstrižainė BD, apskaičiuota iš kitų 5, ir likutinės paklaidos).
      Išmatuoti – vidiniai sienų paviršiai; kambario kontūras modelyje – sienų ašys (pastumiama per pusę sienos storio).
   2) Kiekvienai sienai ir angai – būsena: esama, griaunama, nauja (p.renov). Įjungus režimą viskas, kas jau nubraižyta, – „esama“;
      vėliau nubraižytos sienos ir angos – „nauja“; būseną keičia teptukas (įrankis „Būsena“). Plane ir brėžiniuose – LT praktika:
      griaunama – punktyru (be užpildo), nauja – užpildu (juoda), esama – kaip įprasta; lape – sutartinių ženklų legenda.
   3) Sąmatoje (režimas įjungtas) – du etapai: „Griovimas ir išvežimas“ (kiekiai m³ ir t iš elementų: ilgis × aukštis × storis − angos,
      tankis pagal medžiagą) ir „Nauja“ (naujos sienos, angos, sąramos, užmūrijimas).
   API: N.REN.solveQuad(m), N.REN.stateOf(p, li, wall|opening), N.REN.quantities(p), N.REN.enable(p). */
(function () {
  const N = window.N, G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const nf = (v, d) => N.fmtN(v, d);
  const REN = (N.REN = {});
  const STATES = { exist: 'Esama', demo: 'Griaunama', new: 'Nauja' };
  REN.STATES = STATES;

  /* ================= 1. Kambarys iš matavimų ================= */
  /** m: {ab, bc, cd, da, ac, bd} cm. Grąžina { ok, pts: [A,B,C,D] (vidiniai kampai, A=(0,0), B ant +x), bdCalc, dBD, resid, maxRes, err }. */
  REN.solveQuad = (m) => {
    const v = ['ab', 'bc', 'cd', 'da', 'ac', 'bd'].map((k) => +m[k]);
    if (v.some((x) => !(x > 0))) return { ok: false, err: t('Įveskite visus 6 matavimus.') };
    const [ab, bc, cd, da, ac, bd] = v;
    // pradinis – iš 5 matavimų (trikampiai ABC ir ACD)
    const cx = (ab * ab + ac * ac - bc * bc) / (2 * ab), cy2 = ac * ac - cx * cx;
    if (cy2 <= 0) return { ok: false, err: t('Trikampis AB–BC–AC neegzistuoja – patikrinkite matavimus.') };
    const C = [cx, Math.sqrt(cy2)];
    const u = [C[0] / ac, C[1] / ac], nrm = [-u[1], u[0]]; // nrm – į priešingą B pusę nuo AC (B yra y=0 pusėje)
    const along = (ac * ac + da * da - cd * cd) / (2 * ac), pd2 = da * da - along * along;
    if (pd2 <= 0) return { ok: false, err: t('Trikampis AC–CD–DA neegzistuoja – patikrinkite matavimus.') };
    const sB = ab * nrm[0]; // B = (ab, 0) padėtis normalės atžvilgiu
    const sg = sB > 0 ? -1 : 1;
    const D = [along * u[0] + sg * Math.sqrt(pd2) * nrm[0], along * u[1] + sg * Math.sqrt(pd2) * nrm[1]];
    const bdCalc = Math.hypot(D[0] - ab, D[1]);
    // Gauss–Newton: x = [Bx, Cx, Cy, Dx, Dy], A = (0,0), B = (Bx, 0)
    let x = [ab, C[0], C[1], D[0], D[1]];
    const P = (x) => [[0, 0], [x[0], 0], [x[1], x[2]], [x[3], x[4]]];
    const PAIRS = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    const idx = [null, [0, null], [1, 2], [3, 4]]; // taško koordinačių vieta x
    const res = (x) => { const p = P(x); return PAIRS.map(([i, j], k) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) - v[k]); };
    for (let it = 0; it < 20; it++) {
      const p = P(x), r = res(x);
      const J = PAIRS.map(([i, j]) => {
        const row = [0, 0, 0, 0, 0], d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) || 1;
        const gx = (p[i][0] - p[j][0]) / d, gy = (p[i][1] - p[j][1]) / d;
        const put = (pt, s) => { const ix = idx[pt]; if (!ix) return; if (ix[0] != null) row[ix[0]] += s * gx; if (ix[1] != null) row[ix[1]] += s * gy; };
        put(i, 1); put(j, -1);
        return row;
      });
      // (JᵀJ) δ = −Jᵀ r
      const A = [...Array(5)].map(() => Array(5).fill(0)), bv = Array(5).fill(0);
      J.forEach((row, k) => { for (let a = 0; a < 5; a++) { bv[a] -= row[a] * r[k]; for (let c = 0; c < 5; c++) A[a][c] += row[a] * row[c]; } });
      const dlt = gauss(A, bv);
      if (!dlt) break;
      x = x.map((xi, k) => xi + dlt[k]);
      if (Math.max(...dlt.map(Math.abs)) < 1e-7) break;
    }
    const r = res(x);
    const pts = P(x);
    return { ok: true, pts, bdCalc, dBD: bdCalc - bd, resid: { ab: r[0], bc: r[1], cd: r[2], da: r[3], ac: r[4], bd: r[5] }, maxRes: Math.max(...r.map(Math.abs)), mismatch: Math.abs(bdCalc - bd) };
  };
  function gauss(A, b) {
    const n = b.length, M = A.map((row, i) => row.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]];
      for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((row, i) => row[n] / row[i]);
  }
  /** Vidinis kontūras → sienų ašys (pastumiama į išorę per e). */
  function offsetOut(q, e) {
    const sg = G.area(q) > 0 ? 1 : -1;
    const nrm = (a, b) => { const l = G.dist(a, b) || 1; return [(sg * (b[1] - a[1])) / l, (-sg * (b[0] - a[0])) / l]; };
    return q.map((v, k) => {
      const w = q[(k + 1) % q.length], u = q[(k + q.length - 1) % q.length];
      const n1 = nrm(u, v), n2 = nrm(v, w), k12 = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      return k12 > 0.2 ? [v[0] + (e * (n1[0] + n2[0])) / k12, v[1] + (e * (n1[1] + n2[1])) / k12] : v.slice();
    });
  }
  REN.offsetOut = offsetOut;

  /* ================= 2. Būsenos ================= */
  const on = (p) => (p && p.renov && p.renov.on ? p.renov : null);
  REN.on = on;
  const segKey = (w) => [w.a, w.b];
  REN.enable = (p) => {
    if (p.renov && p.renov.base) { p.renov.on = true; return p.renov; }
    const base = { o: p.openings.map((o) => o.id), w: p.walls.map((w) => w.id), d: {} };
    p.levels.forEach((l) => { base.d[l.idx] = N.levelGeom(p, l.idx).walls.filter((w) => w.derived).map((w) => segKey(w).map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10])); });
    p.renov = { on: true, st: {}, seg: [], base, at: Date.now() };
    return p.renov;
  };
  // sienos vidurys ant atkarpos s ir lygiagreti
  const onSeg = (s, w) => {
    const L = G.dist(s[0], s[1]), Lw = G.dist(w.a, w.b);
    if (L < 1 || Lw < 1) return false;
    const u = [(s[1][0] - s[0][0]) / L, (s[1][1] - s[0][1]) / L], uw = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
    if (Math.abs(u[0] * uw[1] - u[1] * uw[0]) > 0.02) return false;
    const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], pr = G.proj(s[0], s[1], m);
    return pr.d < 3 && pr.t > -0.01 && pr.t < 1.01;
  };
  REN.stateOf = (p, li, x) => {
    const R = on(p);
    if (!R) return null;
    if (x.kind === 'window' || x.kind === 'door') return R.st['o:' + x.id] || (R.base.o.includes(x.id) ? 'exist' : 'new');
    if (!x.derived) return R.st['w:' + x.id] || (R.base.w.includes(x.id) ? 'exist' : 'new');
    for (let i = R.seg.length - 1; i >= 0; i--) { const s = R.seg[i]; if (s.li === li && onSeg([s.a, s.b], x)) return s.st; }
    return (R.base.d[li] || []).some((s) => onSeg(s, x)) ? 'exist' : 'new';
  };
  REN.setState = (p, li, x, st) => {
    const R = on(p); if (!R) return;
    if (x.kind === 'window' || x.kind === 'door') { R.st['o:' + x.id] = st; return; }
    if (!x.derived) { R.st['w:' + x.id] = st; return; }
    R.seg = R.seg.filter((s) => !(s.li === li && onSeg([s.a, s.b], x)));
    R.seg.push({ li, a: x.a.slice(), b: x.b.slice(), st });
  };

  /* ================= 3. Kiekiai ================= */
  // Tankiai t/m³ (prielaida – tikslinama): tuštaviduriai keraminiai blokeliai ~0,85; akytasis betonas ~0,5; silikatas ~1,8;
  // medinis karkasas su šiltinimu ~0,2; GK pertvaros (~30 kg/m², 12 cm) ~0,25; mūrinės pertvaros (plytos) ~1,6; šiltinimas ~0,05;
  // langai ir durys ~30 kg/m². Išvežamas (supurentas) tūris – ×1,5.
  const DENS = { 'SIE-01': 0.85, 'SIE-02': 0.5, 'SIE-03': 1.8, 'SIE-04': 0.2, 'SIE-05': 0.25, 'SIE-06': 1.6 }, DENS_INS = 0.05, UNIT_T = 0.03, LOOSE = 1.5;
  REN.DENS = DENS;
  const MASONRY = (m) => m !== 'SIE-04' && m !== 'SIE-05';
  const matOf = (p, w) => (w.ext ? p.exterior.structure || 'SIE-01' : (w.t || 0) >= N.BEARING_T ? 'SIE-06' : p.exterior.partition || 'SIE-05');
  const insOf = (p, w) => { if (!w.ext || (p.exterior.structure || 'SIE-01') === 'SIE-04') return 0; const ext = p.settings.extWall; return Math.max(0, Math.min(ext - 15, ext - 27 > 0 ? ext - 27 : 0)); };
  REN.quantities = (p) => {
    const R = on(p);
    const Q = { demo: { walls: [], openings: [], cuts: [] }, nw: { walls: [], openings: [], infill: [] }, tot: { vol: 0, mass: 0, loose: 0, n: 0, wallsM2: 0, newWallsM2: 0 } };
    if (!R) return Q;
    p.levels.forEach((l) => {
      const li = l.idx, g = N.levelGeom(p, li), H = (l.height || 280) / 100;
      g.walls.forEach((w) => {
        if (w.kind === 'fence') return;
        const st = REN.stateOf(p, li, w), L = G.dist(w.a, w.b) / 100;
        if (L < 0.01) return;
        const ops = g.openings.filter((x) => x.wall === w);
        const opA = ops.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
        const T = (w.t || 12) / 100, ins = insOf(p, w) / 100, mat = matOf(p, w);
        const area = Math.max(0, L * H - opA);
        if (st === 'demo') {
          const vol = area * T, mass = area * ((T - ins) * DENS[mat] + ins * DENS_INS);
          Q.demo.walls.push({ li, id: w.id, ext: !!w.ext, mat, L, H, T, area, vol, mass });
          ops.forEach((x) => { if (REN.stateOf(p, li, x.o) !== 'new') Q.demo.openings.push({ li, id: x.o.id, kind: x.o.kind, a: (x.o.w * x.o.h) / 1e4, mass: ((x.o.w * x.o.h) / 1e4) * UNIT_T, inDemoWall: true }); });
        } else if (st === 'new') {
          Q.nw.walls.push({ li, id: w.id, ext: !!w.ext, mat, L, H, T, area });
        }
        // angos esamose (ar naujose) sienose
        if (st !== 'demo') ops.forEach((x) => {
          const so = REN.stateOf(p, li, x.o), a = (x.o.w * x.o.h) / 1e4;
          if (so === 'demo') {
            Q.demo.openings.push({ li, id: x.o.id, kind: x.o.kind, a, mass: a * UNIT_T });
            if (st === 'exist') Q.nw.infill.push({ li, id: x.o.id, a, mat });
          } else if (so === 'new') {
            Q.nw.openings.push({ li, o: x.o, a, exist: st === 'exist' });
            if (st === 'exist') { const vol = a * T, mass = a * ((T - ins) * DENS[mat] + ins * DENS_INS); Q.demo.cuts.push({ li, id: x.o.id, a, vol, mass, mat, w: x.o.w / 100 }); }
          }
        });
      });
    });
    const all = Q.demo.walls.concat(Q.demo.cuts);
    Q.tot.vol = all.reduce((s, x) => s + x.vol, 0);
    Q.tot.mass = all.reduce((s, x) => s + x.mass, 0) + Q.demo.openings.reduce((s, x) => s + x.mass, 0);
    Q.tot.loose = Q.tot.vol * LOOSE;
    Q.tot.n = Q.demo.openings.length;
    Q.tot.wallsM2 = Q.demo.walls.reduce((s, x) => s + x.area, 0);
    Q.tot.newWallsM2 = Q.nw.walls.reduce((s, x) => s + x.area, 0);
    return Q;
  };

  /* ================= 4. Sąmata: „Griovimas ir išvežimas“ ir „Nauja“ ================= */
  const E = (m, d, h, u, name) => ({ m, d, h, u, name, src: 'est' }); // prielaida – tikslinama (rinkos vidurkis)
  const PR = {
    'DEM-01': E(0, 55, 2.5, 'm³', 'Mūrinių sienų griovimas'),
    'DEM-02': E(0, 7, 0.3, 'm²', 'Karkasinių sienų ir GK pertvarų išardymas'),
    'DEM-03': E(0, 25, 0.8, 'vnt', 'Langų ir durų išmontavimas'),
    'DEM-04': E(0, 95, 4, 'm³', 'Angų išpjovimas esamose sienose'),
    'DEM-05': E(30, 15, 0.15, 't', 'Statybinių atliekų išvežimas ir utilizavimas'),
    'DEM-06': E(28, 22, 0.9, 'm²', 'Angų užmūrijimas'),
  };
  Object.keys(PR).forEach((k) => { if (N.PRICES && !N.PRICES[k]) N.PRICES[k] = PR[k]; });
  if (N.STAGES && !N.STAGES.some((s) => s.key === 'demo')) N.STAGES.unshift({ key: 'demo', name: 'Griovimas ir išvežimas', crew: 3 }, { key: 'new', name: 'Nauja', crew: 3 });
  if (N.GROUP_NAMES) Object.assign(N.GROUP_NAMES, { demo: 'Griovimas ir išvežimas', new: 'Nauja' });
  const baseEstimate = N.estimate;
  if (baseEstimate) N.estimate = (p, eo) => {
    const base = baseEstimate(p, eo); // eo – sąmatos parinktys (pvz. {extras: false}, core/price-summary.js)
    if (!on(p)) return base;
    const Q = REN.quantities(p), lines = [];
    const add = (stage, id, qty, o = {}) => {
      if (!(qty > 0)) return;
      const pr = N.Core.PriceBook.get(id) || N.Core.PriceBook.missing(id, o.name); // E1: kainos nėra – eilutė lieka (0 €, src 'missing')
      const mult = o.mult == null ? 1 : o.mult, m = pr.m * mult * qty + (pr.src === 'missing' ? 0 : (o.add || 0) * qty), d = pr.d * mult * qty;
      lines.push({ stage, sub: null, id, name: o.name || pr.name, qty: +qty.toFixed(o.dec == null ? 2 : o.dec), unit: o.unit || pr.u, m, d, t: m + d, h: pr.h * qty, src: pr.src, level: o.level, mult, ren: o.ren || null });
    };
    const D = Q.demo, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
    const masV = sum(D.walls.filter((x) => MASONRY(x.mat)), (x) => x.vol), lightA = sum(D.walls.filter((x) => !MASONRY(x.mat)), (x) => x.area);
    add('demo', 'DEM-01', masV, { name: `Mūrinių sienų griovimas (${nf(sum(D.walls.filter((x) => MASONRY(x.mat)), (x) => x.mass), 2)} t)`, ren: 'walls' });
    add('demo', 'DEM-02', lightA, { ren: 'light' });
    add('demo', 'DEM-03', D.openings.length, { dec: 0, ren: 'openings' });
    add('demo', 'DEM-04', sum(D.cuts.filter((x) => MASONRY(x.mat)), (x) => x.vol), { name: `Angų išpjovimas esamose sienose (${D.cuts.length} vnt.)`, ren: 'cuts' });
    add('demo', 'DEM-02', sum(D.cuts.filter((x) => !MASONRY(x.mat)), (x) => x.a), { name: 'Angų išpjovimas karkasinėse sienose', ren: 'cuts' });
    add('demo', 'DEM-05', Q.tot.mass, { name: `Statybinių atliekų išvežimas ir utilizavimas (${nf(Q.tot.loose, 1)} m³ supurento)`, ren: 'waste' });
    // nauja
    const byMat = {};
    Q.nw.walls.forEach((x) => { const id = x.ext ? x.mat : x.mat === 'SIE-06' ? 'SIE-06' : p.exterior.partition || 'SIE-05'; byMat[id] = (byMat[id] || 0) + x.area; });
    Object.entries(byMat).forEach(([id, a]) => add('new', id, a, { name: (N.PRICES[id] || {}).name + ' (naujos)' }));
    Q.nw.openings.forEach(({ o, a, li, exist }) => {
      if (o.kind === 'window') {
        const st = N.WIN_STYLES[o.style] || N.WIN_STYLES.single, fr = N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc;
        add('new', st.price || fr.price, a, { name: `${fr.name} langas ${o.w}×${o.h} (naujas)`, level: li });
        add('new', 'LAN-06', a, { level: li });
      } else {
        const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
        if (dt.price) add('new', dt.price, 1, { mult: dt.mult || 1, name: dt.name + ` ${o.w}×${o.h} (naujos)`, unit: 'vnt', level: li, dec: 0 });
      }
      if (exist) add('new', 'SIE-07', o.w / 100 + 0.5, { name: 'Sąrama naujai angai esamoje sienoje', level: li });
    });
    add('new', 'DEM-06', sum(Q.nw.infill, (x) => x.a), { ren: 'infill' });
    const total = lines.reduce((s, l) => s + l.t, 0);
    const stages = ['demo', 'new'].map((k) => {
      const st = N.STAGES.find((s) => s.key === k), ls = lines.filter((l) => l.stage === k), h = ls.reduce((s, l) => s + l.h, 0);
      return Object.assign({}, st, { lines: ls, hours: h, cost: ls.reduce((s, l) => s + l.t, 0), days: ls.length ? Math.max(1, Math.ceil(h / (st.crew * 8))) : 0 });
    }).filter((s) => s.lines.length);
    return Object.assign({}, base, { lines, total, totalM: lines.reduce((s, l) => s + l.m, 0), totalD: lines.reduce((s, l) => s + l.d, 0), hours: lines.reduce((s, l) => s + l.h, 0), stages, estShare: 1, renov: { vol: Q.tot.vol, mass: Q.tot.mass, loose: Q.tot.loose, openings: Q.tot.n, newWallsM2: Q.tot.newWallsM2, baseTotal: base.total } });
  };

  /* ================= 5. Brėžiniai (LT praktika) ================= */
  const COL = { demo: '#c62828', new: '#16181d' };
  function wallRect(w, s0, s1, e) {
    const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
    const P = (s, k) => [w.a[0] + u[0] * s + n[0] * k, w.a[1] + u[1] * s + n[1] * k];
    return [P(s0, -e), P(s1, -e), P(s1, e), P(s0, e)];
  }
  function spans(g, w) { // dalys be angų
    const L = G.dist(w.a, w.b), ops = g.openings.filter((x) => x.wall === w).map((x) => [x.along - x.o.w / 2, x.along + x.o.w / 2]).sort((a, b) => a[0] - b[0]);
    const sp = []; let s0 = 0;
    ops.forEach(([a, b]) => { if (a > s0 + 0.5) sp.push([s0, a]); s0 = Math.max(s0, b); });
    if (L > s0 + 0.5) sp.push([s0, L]);
    return sp;
  }
  /** Lapo papildinys: griaunama – balta + punktyrinis kontūras, nauja – juodas užpildas; angos: griaunama – punktyrinis kryžius,
   *  nauja esamoje sienoje – storas kontūras; legenda po brėžiniu. */
  function planHook(r, p, li, S) {
    if (!on(p)) return;
    const out = r.out, Y = (q) => [q[0], -q[1]], g = N.levelGeom(p, li), u = (mm) => out.u(mm);
    const bb = out.bbox();
    let nD = 0, nN = 0;
    g.walls.forEach((w) => {
      if (w.kind === 'fence') return;
      const st = REN.stateOf(p, li, w), e = (w.t || 12) / 2, L = G.dist(w.a, w.b);
      if (st === 'demo') {
        nD++;
        out.pl(wallRect(w, 0, L, e).map(Y), 'none', { f: '#ffffff', L: 'GRIAUNAMA', noDxf: true });
        const q = wallRect(w, 0, L, e).map(Y);
        [[0, 1], [2, 3], [1, 2], [3, 0]].forEach(([i, j]) => out.ln(q[i], q[j], 'cut', { L: 'GRIAUNAMA', col: COL.demo, dash: true }));
      } else if (st === 'new') {
        nN++;
        spans(g, w).forEach(([a, b]) => { const q = wallRect(w, a, b, e).map(Y); out.pl(q, 'cut', { f: COL.new, col: COL.new, L: 'NAUJA' }); out.pl(q, 'none', { L: 'NAUJA', solid: true, dxfOnly: true }); });
      }
    });
    g.openings.forEach((x) => {
      if (!x.wall) return;
      const st = REN.stateOf(p, li, x.o), e = (x.wall.t || 12) / 2 + 2;
      const q = wallRect(x.wall, x.along - x.o.w / 2, x.along + x.o.w / 2, e).map(Y);
      if (st === 'demo') { nD++; out.ln(q[0], q[2], 'thin', { L: 'GRIAUNAMA', col: COL.demo, dash: true }); out.ln(q[1], q[3], 'thin', { L: 'GRIAUNAMA', col: COL.demo, dash: true }); out.pl(q, 'thin', { L: 'GRIAUNAMA', col: COL.demo, dash: true }); }
      else if (st === 'new' && REN.stateOf(p, li, x.wall) === 'exist') { nN++; out.pl(q, 'cut', { L: 'NAUJA', col: COL.new }); }
    });
    if (!nD && !nN && !(p.renov && p.renov.legendAlways)) return;
    // legenda
    const x0 = bb.x0, y0 = bb.y0 - u(10);
    out.tx(x0, y0, t('Remonto žymėjimas'), { h: 2.5, a: 'start', b: true, L: 'TEKSTAS' });
    const row = (k, draw, s) => { const y = y0 - u(4.5 + k * 4.5); draw(y); out.tx(x0 + u(16), y - u(0.9), s, { h: 2.2, a: 'start', L: 'TEKSTAS' }); };
    row(0, (y) => out.pl([[x0, y + u(1.2)], [x0 + u(12), y + u(1.2)], [x0 + u(12), y - u(1.2)], [x0, y - u(1.2)]], 'cut', { f: '#d9d4c7', pat: 'hatch45', L: 'TEKSTAS' }), t('Esama siena (paliekama)'));
    row(1, (y) => { const q = [[x0, y + u(1.2)], [x0 + u(12), y + u(1.2)], [x0 + u(12), y - u(1.2)], [x0, y - u(1.2)]]; [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([i, j]) => out.ln(q[i], q[j], 'cut', { L: 'GRIAUNAMA', col: COL.demo, dash: true })); }, t('Griaunama (punktyras)'));
    row(2, (y) => out.pl([[x0, y + u(1.2)], [x0 + u(12), y + u(1.2)], [x0 + u(12), y - u(1.2)], [x0, y - u(1.2)]], 'cut', { f: COL.new, col: COL.new, L: 'NAUJA' }), t('Nauja (užpildas)'));
    const Q = REN.quantities(p);
    out.tx(x0, y0 - u(19), t('Griaunama: {v} m³, ~{m} t; naujų sienų {a} m²', { v: nf(Q.tot.vol, 2), m: nf(Q.tot.mass, 2), a: nf(Q.tot.newWallsM2, 1) }), { h: 2, a: 'start', L: 'TEKSTAS', col: '#5d6573' });
    r.info = Object.assign({}, r.info, { renov: { demo: nD, nw: nN, legend: true } });
  }
  if (N.Drawings) { N.Drawings.planHooks = N.Drawings.planHooks || []; N.Drawings.planHooks.push(planHook); }

  /* ================= 6. Sąsaja ================= */
  const A = N.App, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!A || !P2) return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const esc = N.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  A.renBrush = 'demo';
  function block(app) {
    const p = app.p, R = on(p);
    let h = `<div><h2>${t('Remonto režimas')}</h2><label class="f"><span><input type="checkbox" id="f-renov" ${R ? 'checked' : ''}> ${t('Esama būklė: sienos ir angos – esama, griaunama ar nauja')}</span></label>`;
    if (R) {
      h += `<div class="chips">${Object.entries(STATES).map(([k, v]) => `<button class="chip${app.plan.tool === 'renstate' && app.renBrush === k ? ' on' : ''}" data-renb="${k}"><i style="display:inline-block;width:14px;height:8px;margin-right:5px;vertical-align:middle;${k === 'demo' ? 'border:1.5px dashed ' + COL.demo : k === 'new' ? 'background:' + COL.new : 'background:#d9d4c7;border:1px solid #888'}"></i>${t(v)}</button>`).join('')}</div>`;
      h += `<p class="mu">${app.plan.tool === 'renstate' ? t('Spustelėkite sieną ar angą – jai bus priskirta pasirinkta būsena. Esc – baigti.') : t('Pasirinkite būseną ir spustelėkite sienas ar angas plane. Vėliau nubraižytos sienos ir angos – naujos.')}</p>`;
      const Q = REN.quantities(p);
      h += `<table class="cmp"><tr><td>${t('Griaunama')}</td><td><b>${nf(Q.tot.vol, 2)} m³</b>, ~${nf(Q.tot.mass, 2)} t (${t('išvežti')} ~${nf(Q.tot.loose, 1)} m³)</td></tr><tr><td>${t('Išmontuojamos angos')}</td><td><b>${Q.tot.n}</b></td></tr><tr><td>${t('Naujos sienos')}</td><td><b>${nf(Q.tot.newWallsM2, 1)} m²</b></td></tr></table>`;
    }
    h += `<div class="row"><button class="btn" data-renroom="1">${t('Kambarys iš matavimų')}</button></div></div>`;
    return h;
  }
  wrap(A, 'panelLevel', function (orig) {
    const h = orig.call(this);
    if (this.prPrev && this.prPrev.level === this.level) return h; // plano atpažinimo peržiūra
    return typeof h === 'string' ? h + block(this) : h;
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button'), d = b ? b.dataset : {};
    if (!(d.renb || d.renroom)) return orig.call(this, e);
    if (this.locked) return this.lockedToast();
    if (d.renroom) return this.renRoomDialog();
    this.renBrush = d.renb;
    this.setTool('renstate');
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    if (e.target.id !== 'f-renov') return orig.call(this, e, live);
    if (this.locked) return this.lockedToast();
    if (e.target.checked) REN.enable(this.p); else if (this.p.renov) this.p.renov.on = false;
    if (!e.target.checked && this.plan.tool === 'renstate') this.setTool('select');
    this.commit();
    this.toast(e.target.checked ? t('Remonto režimas: visa, kas nubraižyta, – esama būklė. Pažymėkite, kas griaunama; nauji elementai bus „nauja“.') : t('Remonto režimas išjungtas.'));
  });
  A.renApply = function (w) {
    const p = this.p, li = this.level, g = N.levelGeom(p, li), s = this.plan.view.s;
    let best = null;
    g.openings.forEach((x) => {
      if (!x.wall) return;
      const pr = G.proj(x.wall.a, x.wall.b, w), along = pr.t * pr.L;
      if (Math.abs(along - x.along) <= x.o.w / 2 && pr.d <= (x.wall.t || 12) / 2 + 8 / s) { const d = pr.d * 0.5; if (!best || d < best.d) best = { d, x: x.o }; }
    });
    if (!best) g.walls.forEach((wl) => { if (wl.kind === 'fence') return; const pr = G.proj(wl.a, wl.b, w); if (pr.t >= 0 && pr.t <= 1 && pr.d <= (wl.t || 12) / 2 + 6 / s && (!best || pr.d < best.d)) best = { d: pr.d, x: wl }; });
    if (!best) return false;
    REN.setState(p, li, best.x, this.renBrush);
    this.commit();
    return true;
  };
  wrap(P2, 'down', function (orig, e) {
    if (this.tool === 'renstate' && e.button === 0 && !this.spaceDown) { if (!this.app.renApply(this.toWorld(e))) this.app.toast(t('Spustelėkite ant sienos ar angos.')); return; }
    return orig.call(this, e);
  });
  wrap(A, 'setTool', function (orig, tl, opt) {
    const r = orig.call(this, tl, opt);
    if (tl === 'renstate') this.setHint(t('Spustelėkite sieną ar angą – jai bus priskirta pasirinkta būsena. Esc – baigti.'), false);
    return r;
  });
  // planas: būsenų sluoksnis
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    const p = this.p;
    if (!on(p)) return;
    const gEl = this.svg.querySelector(':scope > g'); if (!gEl) return;
    const li = this.li, g = N.levelGeom(p, li), s = this.view.s;
    let h = '<g class="ren-layer" pointer-events="none">';
    g.walls.forEach((w) => {
      if (w.kind === 'fence') return;
      const st = REN.stateOf(p, li, w), e = (w.t || 12) / 2, L = G.dist(w.a, w.b);
      if (st === 'demo') h += `<polygon class="ren-demo" points="${wallRect(w, 0, L, e).map((q) => q.join(',')).join(' ')}" fill="rgba(255,255,255,.88)" stroke="${COL.demo}" stroke-width="${(1.6).toFixed(1)}" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
      else if (st === 'new') spans(g, w).forEach(([a, b]) => { h += `<polygon class="ren-new" points="${wallRect(w, a, b, e).map((q) => q.join(',')).join(' ')}" fill="${COL.new}" fill-opacity=".9" stroke="${COL.new}" stroke-width="1" vector-effect="non-scaling-stroke"/>`; });
    });
    g.openings.forEach((x) => {
      if (!x.wall) return;
      const st = REN.stateOf(p, li, x.o); if (st === 'exist') return;
      const q = wallRect(x.wall, x.along - x.o.w / 2, x.along + x.o.w / 2, (x.wall.t || 12) / 2 + 3);
      if (st === 'demo') h += `<g class="ren-odemo"><polygon points="${q.map((v) => v.join(',')).join(' ')}" fill="none" stroke="${COL.demo}" stroke-width="1.4" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/><line x1="${q[0][0]}" y1="${q[0][1]}" x2="${q[2][0]}" y2="${q[2][1]}" stroke="${COL.demo}" stroke-width="1.2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/><line x1="${q[1][0]}" y1="${q[1][1]}" x2="${q[3][0]}" y2="${q[3][1]}" stroke="${COL.demo}" stroke-width="1.2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/></g>`;
      else h += `<polygon class="ren-onew" points="${q.map((v) => v.join(',')).join(' ')}" fill="none" stroke="#2a8a3e" stroke-width="2.4" vector-effect="non-scaling-stroke"/>`;
    });
    gEl.insertAdjacentHTML('beforeend', h + '</g>');
    void s;
  });

  /* --- kambarys iš matavimų --- */
  const parseLen = (v) => { const raw = String(v || '').trim().toLowerCase().replace(/\s+/g, '').replace(',', '.'); const n = parseFloat(raw); if (!(n > 0)) return NaN; return /mm$/.test(raw) ? n / 10 : /cm$/.test(raw) ? n : n * 100; };
  function preview(R) {
    if (!R || !R.ok) return `<p class="warn">${esc(R ? R.err : '')}</p>`;
    const b = G.bbox(R.pts), pad = 60, k = (b.w + 2 * pad) / 300;
    const lab = ['A', 'B', 'C', 'D'];
    let s = `<svg viewBox="${b.x0 - pad} ${b.y0 - pad} ${b.w + 2 * pad} ${b.h + 2 * pad}" style="width:100%;max-height:220px;background:light-dark(#f6f7f8,#24272b);border-radius:8px"><polygon points="${R.pts.map((q) => q.join(',')).join(' ')}" fill="rgba(45,127,249,.12)" stroke="#2d7ff9" stroke-width="${2 * k}"/>`;
    s += `<line x1="${R.pts[0][0]}" y1="${R.pts[0][1]}" x2="${R.pts[2][0]}" y2="${R.pts[2][1]}" stroke="#8a8f98" stroke-dasharray="${6 * k} ${4 * k}" stroke-width="${k}"/><line x1="${R.pts[1][0]}" y1="${R.pts[1][1]}" x2="${R.pts[3][0]}" y2="${R.pts[3][1]}" stroke="${R.mismatch > 1 ? '#d62828' : '#8a8f98'}" stroke-dasharray="${6 * k} ${4 * k}" stroke-width="${k}"/>`;
    R.pts.forEach((q, i) => { s += `<text x="${q[0]}" y="${q[1]}" font-size="${14 * k}" font-weight="700" fill="#2d7ff9" dx="${-5 * k}" dy="${-5 * k}">${lab[i]}</text>`; });
    s += '</svg>';
    const ang = (i) => { const a = R.pts[(i + 3) % 4], o = R.pts[i], c = R.pts[(i + 1) % 4]; const v1 = [a[0] - o[0], a[1] - o[1]], v2 = [c[0] - o[0], c[1] - o[1]]; return (Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2))) * 180) / Math.PI; };
    s += `<p class="mu">${t('Kampai')}: A ${nf(ang(0), 1)}°, B ${nf(ang(1), 1)}°, C ${nf(ang(2), 1)}°, D ${nf(ang(3), 1)}°. ${t('Plotas')} ${nf(G.absArea(R.pts) / 1e4, 2)} m².</p>`;
    s += R.mismatch <= 1 ? `<div class="note" id="ren-mis" data-mis="${R.mismatch.toFixed(2)}">${t('Matavimai suderinti: įstrižainė BD iš kitų matavimų {c} cm, išmatuota {m} cm (skirtumas {d} cm ≤ 1 cm).', { c: nf(R.bdCalc, 1), m: nf(R.bdCalc - R.dBD, 1), d: nf(R.mismatch, 1) })}</div>`
      : `<div class="warn" id="ren-mis" data-mis="${R.mismatch.toFixed(2)}">${t('Neatitikimas: įstrižainė BD iš kitų matavimų {c} cm, išmatuota {m} cm – skirtumas {d} cm. Paklaida paskirstyta tolygiai (didžiausia {r} cm); geriau permatuokite.', { c: nf(R.bdCalc, 1), m: nf(R.bdCalc - R.dBD, 1), d: nf(R.mismatch, 1), r: nf(R.maxRes, 1) })}</div>`;
    return s;
  }
  A.renRoomDialog = function () {
    const app = this, F = [['ab', 'AB'], ['bc', 'BC'], ['cd', 'CD'], ['da', 'DA'], ['ac', t('Įstrižainė AC')], ['bd', t('Įstrižainė BD')]];
    const html = `<h2>${t('Kambarys iš matavimų')}</h2><p class="mu">${t('Išmatuokite 4 sienas (tarp vidinių paviršių, kampai A→B→C→D pagal laikrodžio rodyklę) ir 2 įstrižaines. Metrais (4,25) arba su vienetais (425 cm).')}</p>
      <div class="g2">${F.map(([k, l]) => `<label class="f">${l}<input id="rm-${k}" type="text" inputmode="decimal"></label>`).join('')}</div>
      <label class="f">${t('Pavadinimas')}<input id="rm-name" type="text" value="${esc(t('Kambarys'))}"></label>
      <div id="rm-prev"></div>
      <div class="row"><button class="btn pri" value="ok">${t('Sukurti kambarį')}</button><button class="btn" value="no">${t('Atšaukti')}</button></div>`;
    let last = null;
    const read = (f) => { const m = {}; F.forEach(([k]) => (m[k] = parseLen((f.querySelector('#rm-' + k) || {}).value))); return m; };
    this.dialog(html, (v, f) => {
      if (v !== 'ok') return;
      const R = REN.solveQuad(read(f));
      if (!R.ok) { app.toast(R.err); return; }
      app.renCreateRoom(R, (f.querySelector('#rm-name') || {}).value);
    });
    const f = document.getElementById('dlgf');
    if (f) f.oninput = () => { last = REN.solveQuad(read(f)); const pv = f.querySelector('#rm-prev'); if (pv) pv.innerHTML = Object.values(read(f)).every((x) => x > 0) ? preview(last) : ''; };
  };
  /** Kambarys iš sprendinio: vidinis kontūras → ašys (+ pusė išorinės sienos), padedamas plano vaizdo centre. */
  A.renCreateRoom = function (R, name) {
    const p = this.p, e = (p.settings.extWall || 40) / 2;
    let inner = R.pts.map((q) => q.slice());
    if (G.area(inner) < 0) inner = [inner[0], inner[3], inner[2], inner[1]];
    const axes = offsetOut(inner, e);
    const P = this.plan, r = P.svg.getBoundingClientRect();
    const cw = [(r.width / 2 - P.view.x) / P.view.s, (r.height / 2 - P.view.y) / P.view.s], c = G.centroid(axes);
    const snap = (v) => Math.round(v * 10) / 10;
    const pts = axes.map((q) => [snap(q[0] - c[0] + cw[0]), snap(q[1] - c[1] + cw[1])]);
    const room = { id: N.uid('r'), level: this.level, type: 'room', name: name || t('Kambarys'), pts: G.ccw(pts), measured: { inner: R.pts.map((q) => q.map((v) => Math.round(v * 10) / 10)), mismatch: +R.mismatch.toFixed(2) } };
    p.rooms.push(room);
    this.commit();
    this.select({ kind: 'room', id: room.id });
    this.toast(R.mismatch <= 1 ? t('Kambarys sukurtas pagal matavimus.') : t('Kambarys sukurtas, bet matavimų neatitikimas {d} cm – permatuokite.', { d: nf(R.mismatch, 1) }));
    return room;
  };
})();
