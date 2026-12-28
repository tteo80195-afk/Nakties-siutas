/* Namo konfigūratorius — statybiniai mazgai (M-1…M-5), 1:10.
   Sluoksniai imami iš projekto konstrukcijų (N.Layers: siena, grindys ant grunto, perdanga, stogas) –
   tie patys storiai kaip šiltinimo (N.insulOf) ir energinio skaičiavimo (N.Norms.energy) duomenys.
   Brėžiniai – bendri drawings.js primityvai (SVG, PNG, PDF, DXF). */
(function () {
  const N = window.N;
  const DR = N.Drawings;
  if (!DR || !DR.lib) return;
  const { Out, circ, chain, levelMark, lvTxt, TXT, TER } = DR.lib;

  /* ================= Sluoksniai ================= */
  // m – medžiagos stilius brėžinyje, k – paskirtis: fin apdaila, ins šiltinimas, str laikanti, air oro tarpas, mem plėvelė (0 mm), base pagrindas
  const Lr = (n, t, m, k = 'fin') => ({ n, t, m, k });
  const MEM = (n) => ({ n, t: 0, m: 'mem', k: 'mem' });
  const STRUCT = {
    'SIE-01': ['Keraminiai blokeliai', 25, 'cer'],
    'SIE-02': ['Akytojo betono blokeliai', 30, 'aer'],
    'SIE-03': ['Silikatiniai blokeliai', 17.5, 'sil'],
  };
  const insName = (type, where) => {
    const T = N.INSUL_TYPES[type] || { name: 'Šiltinimas' };
    return T.name + (where ? ' ' + where : '');
  };
  const lvl = (p, i) => N.getLevel(p, i) || { idx: i, height: 280, slab: 30 };
  const hasAttic = (p) => { const A = N.Attic && N.Attic.info(p); return !!(A && A.li === N.topLevel(p)); };
  const roofType = (p) => N.ROOF_TYPES[(p.roof || {}).type] || N.ROOF_TYPES.gable;

  N.Layers = {
    /** Išorinė siena iš lauko į vidų. */
    wall(p, li = 0) {
      const ex = p.exterior || {}, st = ex.structure || 'SIE-01';
      const fm = N.MAT[(li >= 1 && ex.upper) || ex.facade] || {};
      const fp = fm.price || 'FAS-01';
      const I = N.insulOf(p, fp);
      const L = [];
      if (fp === 'FAS-01') L.push(Lr('Plonasluoksnis tinkas su armuotu klijų sluoksniu', 1, 'render'));
      else {
        L.push(fp === 'FAS-02' ? Lr('Medinė dailylentė', 2, 'wood') : fp === 'FAS-03' ? Lr('Klinkerio plytelės ant karkaso', 2, 'clinker') : fp === 'FAS-04' ? Lr('Fibrocementinės plokštės', 1, 'fibro') : Lr(fm.short || 'Fasado apdaila', 2, 'fibro'));
        L.push(Lr('Vėdinamas tarpas, tašai 25×50', 2.5, 'air', 'air'), MEM('Vėjo izoliacinė plėvelė'));
      }
      L.push(Lr(insName(I.type, fp === 'FAS-01' ? 'fasadui' : 'fasadui (vėdinamam)'), I.wall, I.type, 'ins'));
      if (st === 'SIE-04') {
        L.push(Lr('OSB plokštė', 1.5, 'wood', 'str'), Lr('Medinis karkasas 45×150 su mineraline vata', 15, 'wool', 'str'), MEM('Garo izoliacinė plėvelė'), Lr('Instaliacinis sluoksnis su mineraline vata', 5, 'wool'), Lr('Gipso kartono plokštė', 1.25, 'gk'));
      } else {
        const s = STRUCT[st] || STRUCT['SIE-01'];
        L.push(Lr(s[0], s[1], s[2], 'str'), Lr('Vidinis kalkių-cementinis tinkas', 1.5, 'plaster'));
      }
      return L;
    },
    /** Grindys ant grunto iš viršaus į apačią. */
    floor(p) {
      const fnd = (p.exterior || {}).foundation || 'PAM-01';
      const I = N.insulOf(p);
      const hs = N.HEATING[(p.utilities || {}).heat || 'INZ-02'];
      const uf = !(hs && hs.noFloor);
      if (fnd === 'PAM-02') return [Lr('Grindų danga (parketas / plytelės)', 1.5, 'floor'), Lr('G/b plokštė C25/30' + (uf ? ' su grindinio šildymo vamzdžiais' : ''), 10, 'rc', 'str'), MEM('Hidroizoliacinė plėvelė'), Lr('EPS 150 po plokšte', I.floor, 'eps', 'ins'), MEM('Geotekstilė'), Lr('Sutankinta skalda 16/32', 20, 'gravel', 'base')];
      return [Lr('Grindų danga (parketas / plytelės)', 1.5, 'floor'), Lr('Cementinis išlyginamasis sluoksnis' + (uf ? ' su grindiniu šildymu' : ''), 6.5, 'screed'), MEM('Polietileno plėvelė'), Lr('EPS 100 šiltinimas', I.floor, 'eps', 'ins'), MEM('Hidroizoliacija – bituminė membrana'), Lr('Betono pagrindas C16/20', 10, 'conc', 'str'), Lr('Sutankinta skalda 16/32', 15, 'gravel', 'base')];
    },
    /** Tarpaukštinė perdanga iš viršaus į apačią; bendras storis = aukšto perdangos storis modelyje. */
    slab(p, li = 0) {
      const LS = lvl(p, li).slab || 30;
      if ((p.exterior || {}).slabType === 'PER-02') return [Lr('Grindų danga', 2, 'floor'), Lr('OSB plokštė 22 mm', 2.2, 'wood'), Lr('Medinės sijos 50×200 su mineraline vata', Math.max(15, +(LS - 7.95).toFixed(2)), 'wool', 'str'), Lr('Lubų tašai 25×50', 2.5, 'air', 'air'), Lr('Gipso kartono plokštė', 1.25, 'gk')];
      return [Lr('Grindų danga', 1.5, 'floor'), Lr('Cementinis išlyginamasis sluoksnis', 5, 'screed'), Lr('Smūginio garso izoliacija EPS T', 3, 'eps', 'ins'), Lr('Gelžbetoninė perdanga', Math.max(16, +(LS - 10.5).toFixed(2)), 'rc', 'str'), Lr('Lubų glaistas', 1, 'plaster')];
    },
    /** Stogas iš viršaus į apačią (šlaitiniam – statmenai šlaitui). */
    roof(p) {
      const R = p.roof || {}, rt = roofType(p);
      const I = N.insulOf(p);
      if (rt.flat) {
        const L = [];
        if (rt.green) L.push(Lr('Substratas su augalais', 8, 'green'), Lr('Drenažinis sluoksnis', 2, 'gravel'));
        if (rt.terrace) L.push(Lr('Terasos plytelės ant atramų', 6, 'conc'));
        L.push(MEM(rt.green ? 'Šaknims atspari hidroizoliacija' : 'PVC membrana'), Lr('EPS / PIR šiltinimas su nuolydžiu', I.roof, 'eps', 'ins'), MEM('Garo izoliacija'), Lr('Gelžbetoninė perdanga', Math.max(16, +((lvl(p, N.topLevel(p)).slab || 30) - 10).toFixed(2)), 'rc', 'str'), Lr('Lubų glaistas', 1, 'plaster'));
        return L;
      }
      const cov = N.MAT[R.cover] || N.MAT['roof-concrete-graphite'] || {};
      const seam = cov.tex === 'seam' || /skard/i.test(cov.name || '');
      const L = seam ? [Lr(cov.short || 'Skardinė danga', 0.6, 'metal'), Lr('Ištisinis lentų paklotas', 2.5, 'wood')] : [Lr(cov.short || 'Čerpės', 2.5, 'tile'), Lr('Grebėstai 40×50', 4, 'air', 'air')];
      L.push(Lr('Kontragrebėstai 25×50 (vėdinamas tarpas)', 2.5, 'air', 'air'), MEM('Difuzinė plėvelė'));
      const rf = Math.min(20, I.roof);
      L.push(Lr('Gegnės 50×' + rf * 10 + ' su mineraline vata', rf, 'wool', 'ins'));
      if (I.roof > rf) L.push(Lr('Papildomas šiltinimas – mineralinė vata', I.roof - rf, 'wool', 'ins'));
      L.push(MEM('Garo izoliacinė plėvelė'));
      if (hasAttic(p)) L.push(Lr('Tašai 25×50 (instaliacinis tarpas)', 2.5, 'air', 'air'), Lr('Gipso kartono plokštė', 1.25, 'gk'));
      return L;
    },
    /** Viršutinio aukšto lubos iš viršaus į apačią (M-6): tikroji perdanga (PER-01 g/b / PER-02 medinė; plokščiame stoge ji – stogo
     *  sluoksniuose), pastogėje – sąvaržos, ir lubų apdaila pagal patalpų lubų tipą (r.ceil: GK / įtempiamos / medinės). */
    ceiling(p, li) {
      const top = li == null ? N.topLevel(p) : li, rt = roofType(p), LS = lvl(p, top).slab || 30;
      const ct = ceilType(p, top), timber = (p.exterior || {}).slabType === 'PER-02' || !!(N.Core && N.Core.Structure && N.Core.Structure.ceilTimber && N.Core.Structure.ceilTimber(p, top)); // T77: medinės lubų sijos
      const fin = ct.price === 'LUB-02' ? [Lr('Ertmė iki įtempiamų lubų (perimetro profilis)', 5, 'air', 'air'), Lr('Įtempiamų lubų plėvelė', 0.1, 'gk')]
        : ct.price === 'LUB-03' ? [Lr('Tašai 25×50', 2.5, 'air', 'air'), Lr('Medinės dailylentės', 2, 'wood')]
        : timber || hasAttic(p) ? [Lr('Lubų tašai 25×50', 2.5, 'air', 'air'), Lr('Gipso kartono plokštė', 1.25, 'gk')]
        : [Lr('Pakabinamų lubų profiliai CD60 (instaliacinis tarpas)', 5, 'air', 'air'), Lr('Gipso kartono plokštė', 1.25, 'gk')];
      if (rt.flat) return fin; // perdanga – stogo sluoksnių dalis
      if (hasAttic(p)) return [Lr('Sąvaržos 50×150 (horizontalios lubos)', 15, 'wood', 'str')].concat(fin);
      if (timber) return [Lr('OSB plokštė 22 mm (pastogės paklotas)', 2.2, 'wood'), Lr('Medinės sijos 50×200 su mineraline vata', Math.max(15, +(LS - 7.95).toFixed(2)), 'wool', 'str'), MEM('Garo izoliacinė plėvelė')].concat(fin);
      return [Lr('Gelžbetoninė perdanga', Math.max(16, +(LS - 10.5).toFixed(2)), 'rc', 'str')].concat(fin);
    },
    sum: (L) => +L.reduce((s, x) => s + x.t, 0).toFixed(2),
  };
  /** Vyraujantis viršutinio aukšto patalpų lubų tipas (pagal plotą). */
  function ceilType(p, li) {
    const acc = {};
    (p.rooms || []).filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => { const k = r.ceil || 'ceil-gk-white'; acc[k] = (acc[k] || 0) + N.G.absArea(r.pts); });
    const id = Object.keys(acc).sort((a, b) => acc[b] - acc[a])[0] || 'ceil-gk-white';
    return Object.assign({ id }, N.MAT[id] || { name: 'Gipso kartono lubos', price: 'LUB-01' });
  }
  N.Layers.ceilType = ceilType;

  /* ================= Braižymo pagalbinės ================= */
  const ST = {
    render: { f: '#f1ece3', pat: 'plaster' }, plaster: { f: '#f4efe6', pat: 'plaster' },
    cer: { f: '#d39b8c', pat: 'hatch45' }, aer: { f: '#dedad0', pat: 'dots' }, sil: { f: '#dcdee1', pat: 'hatch45' },
    eps: { f: '#f7f2cf', pat: 'eps' }, wool: { f: '#f5ecbd', pat: 'ins' }, pir: { f: '#f0e3bf', pat: 'eps' }, xps: { f: '#dde9f4', pat: 'xps' },
    conc: { f: '#cfd2d6', pat: 'conc' }, rc: { f: '#bfc3c9', pat: 'conc' }, screed: { f: '#e0e1e4', pat: 'dots' },
    wood: { f: '#ecd9ae', pat: 'wood' }, gk: { f: '#fafafa' }, air: { f: '#ffffff' }, gravel: { f: '#efebe2', pat: 'gravel' },
    sand: { f: '#f4eddb', pat: 'dots' }, earth: { f: '#efe6d8', pat: 'earth' }, floor: { f: '#e2c597', pat: 'wood' },
    tile: { f: '#a5644e' }, metal: { f: '#6b7078' }, clinker: { f: '#b2694c', pat: 'brick' }, fibro: { f: '#a9afb5' },
    green: { f: '#9cc17c', pat: 'dots' }, frame: { f: '#ffffff' }, glass: { f: '#e3f0fa' },
  };
  const LAY = 'PJUVIAI';
  const fmtMM = (cm) => String(Math.round(cm * 10));
  const label = (l) => l.n + (l.t > 0 ? ' – ' + fmtMM(l.t) + ' mm' : '');

  function box(out, x0, z0, x1, z1, m, o = {}) {
    const s = ST[m] || ST.air;
    out.rect(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), o.st || 'thin', Object.assign({ f: s.f, pat: s.pat, L: LAY }, o));
  }
  function poly(out, pts, m, o = {}) {
    const s = ST[m] || ST.air;
    out.pl(pts, o.st || 'thin', Object.assign({ f: s.f, pat: s.pat, L: LAY }, o));
  }
  /** Sluoksnių juosta: B – pradžia, u – išilgai, n – kryptis, į kurią krauna sluoksnius; rng(i) – [s0, s1] išilgai.
      Grąžina sluoksnių ribas (poslinkius nuo B išilgai n). meta – testui (sluoksnio storis matuojamas pagal n). */
  function band(out, layers, B, u, n, rng, tag, o0 = 0, imap) {
    const P = (s, k) => [B[0] + u[0] * s + n[0] * k, B[1] + u[1] * s + n[1] * k];
    const offs = [o0];
    layers.forEach((l, i) => {
      const o = offs[i], r = rng(i, l);
      offs.push(o + l.t);
      if (!r) return;
      const [s0, s1] = r;
      if (l.k === 'mem') { out.ln(P(s0, o), P(s1, o), 'cover', { L: LAY, col: '#1f4e9c' }); return; }
      const s = ST[l.m] || ST.air;
      out.pl([P(s0, o), P(s1, o), P(s1, o + l.t), P(s0, o + l.t)], l.k === 'str' ? 'cut' : 'thin', { f: s.f, pat: s.pat, L: LAY, meta: tag ? { a: tag, i: imap ? imap(i) : i, t: l.t, n } : undefined });
    });
    return offs;
  }
  /** Lūžio linija tarp taškų a ir b. */
  function brk(out, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = Math.min(3, L / 6);
    const e = 4;
    out.pl([[a[0] - ux * e, a[1] - uy * e], [m[0] - ux * k, m[1] - uy * k], [m[0] - ux * k * 0.4 - uy * k, m[1] - uy * k * 0.4 + ux * k], [m[0] + ux * k * 0.4 + uy * k, m[1] + uy * k * 0.4 - ux * k], [m[0] + ux * k, m[1] + uy * k], [b[0] + ux * e, b[1] + uy * e]], 'thin', { c: false, L: LAY });
  }
  /** Nuoroda: linija per taškus dots iki end, lentynėlė ir teksto eilutės (side +1 – į dešinę, −1 – į kairę). */
  function callout(out, dots, end, lines, side = 1, o = {}) {
    const all = dots.concat([end]);
    out.pl(all, 'thin', { c: false, L: 'TEKSTAS' });
    dots.forEach((d) => out.pl(circ(d, out.u(0.5), 8), 'thin', { f: '#111317', L: 'TEKSTAS' }));
    const sh = [end[0] + side * out.u(4), end[1]];
    out.ln(end, sh, 'thin', { L: 'TEKSTAS' });
    const h = o.h || TXT.s, step = out.u(h * 1.55);
    lines.forEach((t, i) => out.tx(sh[0] + side * out.u(1), end[1] - out.u(h * 0.35) - i * step + (lines.length > 1 ? out.u(h * 0.35) : 0) - (i ? 0 : 0), t, { h, a: side > 0 ? 'start' : 'end', L: 'TEKSTAS', b: o.b && i === 0, col: o.col && i === 0 ? o.col : undefined }));
  }
  /** Šilumos tiltelio žymė. */
  /* R24: raudona – tik kai nuostolis dar spręstinas; calm – kai jis jau įskaičiuotas į reikalavimą atitinkančią energinę klasę. */
  const CALM = '#1f4e9c';
  function bridgeMark(out, c, r, txt, side = 1, down = false, calm = false) {
    const col = calm ? CALM : '#d4351c';
    out.pl(circ(c, r, 28), 'hid', { L: 'TEKSTAS', col });
    const vy = down ? -1 : 1;
    const e = [c[0] + side * (r + out.u(6)), c[1] + vy * (r + out.u(down ? 10 : 4))];
    out.ln([c[0] + side * r * 0.7, c[1] + vy * r * 0.7], e, 'thin', { L: 'TEKSTAS', col });
    out.ln(e, [e[0] + side * out.u(3), e[1]], 'thin', { L: 'TEKSTAS', col });
    txt.forEach((t, i) => out.tx(e[0] + side * out.u(4), e[1] - out.u(0.7) - i * out.u(3.1), t, { h: i ? 1.8 : TXT.s, a: side > 0 ? 'start' : 'end', b: !i, L: 'TEKSTAS', col }));
  }
  function infoBox(out, x, z, lines) {
    const w = Math.max(...lines.map((t) => t.length)) * out.u(1.15) + out.u(4), h = lines.length * out.u(3.6) + out.u(2.4);
    out.rect(x, z - h, x + w, z, 'thin', { f: '#f4f7ff', L: 'TEKSTAS' });
    lines.forEach((t, i) => out.tx(x + out.u(2), z - out.u(3.6) - i * out.u(3.6) + out.u(0.6), t, { h: i ? TXT.s : 2.3, a: 'start', b: !i, L: 'TEKSTAS' }));
  }
  const offsOf = (L) => { const o = [0]; L.forEach((l) => o.push(o[o.length - 1] + l.t)); return o; };
  const mids = (L, offs) => L.map((l, i) => offs[i] + l.t / 2);

  /* Sienos kontekstas: x – nuo išorinio paviršiaus (0) į vidų. */
  function wallCtx(p, li = 0) {
    const W = N.Layers.wall(p, li);
    const xs = offsOf(W);
    const iIns = W.findIndex((l) => l.k === 'ins');
    const iStr = W.findIndex((l) => l.k === 'str');
    let iStrEnd = iStr; while (W[iStrEnd + 1] && W[iStrEnd + 1].k === 'str') iStrEnd++;
    return { W, xs, iIns, iStr, iStrEnd, xI0: xs[iIns], xS0: xs[iStr], xS1: xs[iStrEnd + 1], T: xs[xs.length - 1], frame: (p.exterior || {}).structure === 'SIE-04' };
  }
  /** Sienos juosta tarp z0 ir z1; zr(i) – individualūs aukščių rėžiai. */
  function drawWall(out, c, z0, z1, zr) {
    return band(out, c.W, [0, z0], [0, 1], [1, 0], (i, l) => { const r = zr ? zr(i, l) : null; if (r === null) return null; const [a, b] = r || [z0, z1]; return b - a > 0.05 ? [a - z0, b - z0] : null; }, 'wall');
  }
  function wallCallout(out, c, z, xEnd, extra) {
    const m = mids(c.W, c.xs);
    callout(out, c.W.map((l, i) => [m[i], z]).reverse(), [xEnd, z], c.W.map((l, i) => (i + 1) + '. ' + label(l)).concat(extra || []), -1);
    c.W.forEach((l, i) => out.tx(m[i], z + out.u(1.2), String(i + 1), { h: 1.6, L: 'TEKSTAS', halo: true }));
  }
  function wallDims(out, c, z, from) {
    const tk = c.xs.filter((x, i) => i === 0 || c.W[i - 1].t > 0);
    chain(out, tk, { dir: 'h', at: z, from, side: 1, h: 1.8 });
    chain(out, [0, c.T], { dir: 'h', at: z + out.u(6), from: z, side: 1, h: 1.8 });
  }
  function stackCallout(out, L, offs, x, zTop, end, side = 1, sign = -1) {
    // vertikali nuoroda per horizontalius sluoksnius (zTop – viršus, sluoksniai žemyn)
    const m = mids(L, offs);
    callout(out, L.map((l, i) => [x, zTop + sign * m[i]]).reverse(), end, L.map((l, i) => (i + 1) + '. ' + label(l)), side);
    L.forEach((l, i) => { if (l.t >= 2.5) out.tx(x + out.u(2.2), zTop + sign * m[i] - out.u(0.6), String(i + 1), { h: 1.6, L: 'TEKSTAS', halo: true }); });
  }
  function vDims(out, L, offs, zTop, x, from) {
    const tk = offs.filter((o, i) => i === 0 || L[i - 1].t > 0).map((o) => zTop - o);
    chain(out, tk, { dir: 'v', at: x, from, side: 1, h: 1.8 });
  }
  const energyOf = (p) => { try { return (N.Norms && N.Norms.energy(p)) || null; } catch (e) { return null; } };
  const fU = (u) => (u == null ? '–' : u.toFixed(3).replace('.', ','));
  const PSI = { 'PAM-01': 0.1, 'PAM-02': 0.02, 'PAM-03': 0.05 };
  /** R24: ar namas atitinka privalomą A++ kartu su šio mazgo nuostoliu (perimetras × Ψ yra energiniame skaičiavime – el.edge). */
  const inClass = (e) => !!(e && e.passA && e.el && e.el.edge && e.el.edge.ua > 0);
  const inTxt = (e) => (e.found && e.found.id === 'basement' ? 'Namo su rūsiu pamatų nuostolis (palei rūsį Ψ ≈ 0,08 W/(m·K))' : 'Šis šilumos nuostolis') + ' jau įskaičiuotas į namo energinę klasę – namas atitinka ' + e.cls + ', papildomai daryti nieko nebūtina.';

  /* ===== Pamatas, cokolis ir grindys ant grunto (bendra M-1 ir M-5 dalis) ===== */
  function foundation(out, p, c, o) {
    const fnd = (p.exterior || {}).foundation || 'PAM-01';
    const FL = N.Layers.floor(p), fo = offsOf(FL);
    const iBase = FL.length - 1, tBase = FL[iBase].t;
    const zNB = fo[iBase]; // grindų sluoksniai be pagrindo
    const xE = o.xE, xL = o.xL, zBot = -158, zG = o.door ? -32 : TER;
    const fw = Math.max(c.xS1 - c.xS0, 25);
    const res = { fnd, FL, fo, zW0: -zNB, fw };
    if (fnd === 'PAM-02') {
      // šiltinta pamatų plokštė: plokštė po siena, sustorintas kraštas, EPS po visa plokšte ir L elementas krašte
      const zT = -FL[0].t, zB = zT - FL[1].t, th = 20, tE = FL[3].t, xEdge = c.xS1 + 25;
      const zWB = zT; res.zW0 = zWB;
      const zE = zB - th - tE, zBot2 = zE - tBase - 25;
      box(out, xL, zBot2, c.xI0, TER, 'earth', { st: 'none' });
      box(out, c.xI0, zBot2, xE, zB - tE - tBase, 'earth', { st: 'none' });
      // skalda po EPS
      poly(out, [[c.xI0 - 15, zE - tBase], [xEdge, zE - tBase], [xEdge + 10, zB - tE - tBase], [xE, zB - tE - tBase], [xE, zB - tE], [xEdge + 10, zB - tE], [xEdge, zE], [c.xI0 - 15, zE]], 'gravel');
      // EPS po plokšte ir krašto L elementas
      poly(out, [[c.xI0, zE], [xEdge, zE], [xEdge + 10, zB - tE], [xE, zB - tE], [xE, zB], [xEdge + 10, zB], [xEdge, zB - th], [c.xS0, zB - th], [c.xS0, zT], [c.xI0, zT]], 'eps');
      // plokštė su sustorintu kraštu
      poly(out, [[c.xS0, zT], [xE, zT], [xE, zB], [xEdge + 10, zB], [xEdge, zB - th], [c.xS0, zB - th]], 'rc', { st: 'cut' });
      // sluoksniai testui: grindų juosta tarp sienos ir lūžio
      band(out, FL, [c.xS1, 0], [1, 0], [0, -1], (i) => (i === 1 || i === 3 ? [xEdge + 12 - c.xS1, xE - c.xS1] : i === 0 ? (o.door ? [c.xS0 - c.xS1, xE - c.xS1] : [0, xE - c.xS1]) : i === 5 ? [xEdge + 14 - c.xS1, xE - c.xS1] : [xEdge + 12 - c.xS1, xE - c.xS1]), 'floor');
      out.ln([c.xI0, zT], [c.xI0, zB - th - tE], 'cover', { L: LAY, col: '#1f4e9c' });
      res.zXb = zB - th - tE; res.zFoot = zB - th;
      out.tx(xEdge + 2, zB - th - out.u(4), 'Sustorintas plokštės kraštas po siena', { h: 1.8, a: 'start', L: 'TEKSTAS', halo: true });
      res.marks = [{ z: zB - th - tE - tBase, t: 'pagrindo apačia' }];
      res.dimsV = [0, zT, zB, zB - th, zB - th - tE];
      return res;
    }
    const zW0 = -zNB;
    const zFt = fnd === 'PAM-03' ? zW0 - 45 : -120;
    // gruntas
    box(out, xL, zBot, c.xI0, zG, 'earth', { st: 'none' });
    box(out, c.xI0, zBot, xE, zW0 - tBase, 'earth', { st: 'none' });
    // nuogrinda
    if (!o.door) {
      box(out, xL + 10, TER - 10, c.xI0 - 1, TER, 'gravel');
      callout(out, [[xL + 30, TER - 5]], [xL - 4, TER - 22], ['Nuogrinda – skalda ant geotekstilės, 500 mm'], -1);
      out.ln([xL, TER], [c.xI0 - 1, TER], 'gr', { L: LAY });
    }
    // pamatas
    if (fnd === 'PAM-03') {
      box(out, c.xS0 + fw / 2 - 15, zBot, c.xS0 + fw / 2 + 15, zFt, 'rc', { st: 'cut' });
      box(out, c.xS0, zFt, c.xS0 + fw, zW0, 'rc', { st: 'cut' });
      out.tx(c.xS0 + fw / 2 + 17, zBot + 12, 'Gręžtinis polis Ø300', { h: 1.8, a: 'start', L: 'TEKSTAS', halo: true });
      out.tx(c.xS0 + fw + 2, zFt + 6, 'G/b rostverkas', { h: 1.8, a: 'start', L: 'TEKSTAS', halo: true });
    } else {
      box(out, c.xS0 - 20, -150, c.xS0 + fw + 20, zFt, 'rc', { st: 'cut' });
      box(out, c.xS0, zFt, c.xS0 + fw, zW0, 'conc', { st: 'cut' });
      out.pl(circ([c.xS0 - 34, -143], 5.5, 20), 'thin', { f: '#ffffff', L: LAY });
      out.tx(c.xS0 - 34, -158, 'Drenažas Ø110', { h: 1.8, L: 'TEKSTAS', halo: true });
      out.tx(c.xS0 + fw + 22, -137, 'G/b padas C25/30 ' + fmtMM(fw + 40) + '×300', { h: 1.8, a: 'start', L: 'TEKSTAS', halo: true });
      out.tx(c.xS0 + fw / 2, (zFt + zW0) / 2, 'Pamatų siena', { h: 1.8, rot: 90, L: 'TEKSTAS', halo: true });
    }
    // pagrindas ir grindys
    box(out, c.xS0 + fw, zW0 - tBase, xE, zW0, 'gravel');
    const x0F = o.door ? c.xS0 : c.xS1;
    band(out, FL, [x0F, 0], [1, 0], [0, -1], (i) => (i === iBase ? [Math.max(0, c.xS0 + fw - x0F), xE - x0F] : [0, xE - x0F]), 'floor');
    // hidroizoliacija
    out.ln([c.xS0, zW0], [c.xS0 + fw, zW0], 'cover', { L: LAY, col: '#1f4e9c' });
    out.ln([c.xS0, zFt], [c.xS0, zW0], 'cover', { L: LAY, col: '#1f4e9c' });
    res.zXb = zFt; res.zFoot = zFt;
    res.marks = [{ z: fnd === 'PAM-03' ? zFt : -150, t: fnd === 'PAM-03' ? 'rostverko apačia' : 'pado apačia' }];
    res.dimsV = fnd === 'PAM-03' ? [0, zW0, zFt] : [0, zW0, zFt, -150];
    return res;
  }

  /* ================= M-1: pamatas–siena–grindys ================= */
  function dFound(p, S) {
    const out = new Out(S), c = wallCtx(p, 0), warn = [];
    const xE = c.T + 95, xL = -70, zTop = 32;
    const F = foundation(out, p, c, { xE, xL });
    const zPl = Math.max(TER + 30, F.zW0 + 5);
    // cokolio XPS ir apdaila
    box(out, c.xI0, F.zXb, c.xS0, zPl, 'xps');
    box(out, c.xI0 - 1, TER, c.xI0, zPl, 'render');
    out.ln([c.xI0 - 0.4, F.zXb], [c.xI0 - 0.4, TER], 'hid', { L: LAY });
    // siena
    drawWall(out, c, F.zW0, zTop, (i, l) => (i < c.iIns ? [zPl, zTop] : i === c.iIns ? [zPl, zTop] : i > c.iStrEnd ? [0, zTop] : [F.zW0, zTop]));
    brk(out, [-6, zTop], [c.T + 4, zTop]);
    brk(out, [xE, 6], [xE, F.zW0 - 30]);
    // nuorodos
    wallCallout(out, c, zTop - 12, xL - 4);
    stackCallout(out, F.FL, F.fo, c.T + 62, 0, [c.T + 62 + 6, Math.max(zTop + 4, F.FL.length * out.u(3.1) + out.u(6))], 1); // sąrašas virš grindų lygio žymos ir matmenų
    const zH = Math.min(F.zW0 + 2, zTop - 12 - c.W.length * out.u(3.1) - out.u(4));
    if (F.fnd !== 'PAM-02') callout(out, [[c.xS0, F.zW0]], [xL - 4, zH], ['Horizontali ir vertikali', 'hidroizoliacija'], -1);
    const zC = Math.min((F.zXb + TER) / 2 + 8, zH - out.u(F.fnd !== 'PAM-02' ? 12 : 0));
    callout(out, [[c.xI0 + (c.xS0 - c.xI0) / 2, Math.min(TER - 10, zC)]], [xL - 4, zC], ['Cokolio šiltinimas XPS ' + fmtMM(c.xS0 - c.xI0) + ' mm', 'iki ' + (F.fnd === 'PAM-02' ? 'plokštės apačios' : 'pamato pado')], -1);
    // šilumos tiltelis
    const psi = PSI[F.fnd], e = energyOf(p), calm = inClass(e), note = [];
    if (F.fnd === 'PAM-01') {
      bridgeMark(out, [c.xS1, F.zW0 + 4], 17, [calm ? 'Šilumos tiltelis – įskaičiuotas' : '! ŠILUMOS TILTELIS', 'Grindų šiltinimas nutrūksta ties pamato siena,', 'Ψ ≈ ' + psi.toFixed(2).replace('.', ',') + ' W/(m·K)'], 1, true, calm);
      if (calm) note.push('Prie pamato sienos grindų šiltinimas nutrūksta – taip yra kiekviename juostiniame pamate. ' + inTxt(e), 'Norint nuostolį sumažinti: pirma blokelių eilė iš šilto blokelio (šilumos laidumas iki 0,12 W/(m·K)) arba šiltinta pamatų plokštė.');
      else warn.push('Šilumos tiltelis ties pamatu: grindų šiltinimas nutrūksta prie pamato sienos (Ψ ≈ 0,10 W/(m·K)). Rekomenduojama pirmą blokelių eilę mūryti iš šilto blokelio (λ ≤ 0,12) arba rinktis šiltintą pamatų plokštę.');
    } else if (F.fnd === 'PAM-03') {
      bridgeMark(out, [c.xS1, F.zW0 + 4], 15, [calm ? 'Šilumos tiltelis – įskaičiuotas' : '! ŠILUMOS TILTELIS', 'Rostverkas po siena,', 'Ψ ≈ 0,05 W/(m·K)'], 1, true, calm);
      if (calm) note.push('Ties rostverku grindų šiltinimas nutrūksta. ' + inTxt(e), 'Rostverką šiltinti iš lauko iki apačios.');
      else warn.push('Šilumos tiltelis ties rostverku (Ψ ≈ 0,05 W/(m·K)): rostverką šiltinti iš lauko iki apačios.');
    }
    // matmenys ir žymos
    wallDims(out, c, zTop + 8, zTop);
    vDims(out, F.FL.slice(0, F.FL.length), F.fo, 0, xE + 10, xE);
    chain(out, F.dimsV.concat([TER]), { dir: 'v', at: xL - 2, from: c.xI0 - 2, side: -1, h: 1.8 });
    levelMark(out, c.T + 30, 0, '±0,000', true, 'švarios grindys');
    levelMark(out, xL + 8, TER, lvTxt(TER), true);
    F.marks.forEach((m) => levelMark(out, c.xS0 + F.fw + 26, m.z, lvTxt(m.z), true, m.t));
    infoBox(out, xL + 3, -84, ['Šilumos perdavimas', 'Siena U = ' + fU(e && e.uWall) + ' W/(m²·K)', 'Grindys U = ' + fU(e && e.uFloor) + ' W/(m²·K)', 'Pamato mazgas Ψ ≈ ' + (psi != null ? psi.toFixed(2).replace('.', ',') : '–') + ' W/(m·K)']);
    return { out, info: { warn, note, e, layers: { wall: c.W, floor: F.FL } } };
  }

  /* ================= M-2: siena–perdanga ================= */
  function dSlab(p, S) {
    const out = new Out(S), warn = [];
    const lvs = N.groundLevels(p);
    const li = lvs.length > 1 ? lvs[0] : lvs[0] || 0;
    const c = wallCtx(p, lvs.length > 1 ? lvs[1] : li);
    const SL = N.Layers.slab(p, li), so = offsOf(SL), LS = so[so.length - 1];
    const iS = SL.findIndex((l) => l.k === 'str');
    const zs1 = -so[iS], zs0 = -so[iS + 1];
    const xE = c.T + 95, zTop = 50, zBot = -LS - 60;
    const edge = c.frame ? 0 : 5;
    // siena: laikantis sluoksnis nutrūksta ties perdanga
    drawWall(out, c, zBot, zTop, (i, l) => (i > c.iStrEnd ? (l ? [0, zTop] : null) : null));
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i < c.iStr ? [0, zTop - zBot] : i <= c.iStrEnd ? [0, zs0 - zBot] : null), 'wall');
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i >= c.iStr && i <= c.iStrEnd ? [zs1 - zBot, zTop - zBot] : null), 'wall');
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i > c.iStrEnd ? [0, -LS - zBot] : null), 'wall');
    // perdangos kraštas
    if (edge) box(out, c.xS0, zs0, c.xS0 + edge, zs1, 'eps');
    else box(out, c.xS0, zs0, c.xS0 + 5, zs1, 'wood', { st: 'cut' });
    band(out, SL, [c.xS1, 0], [1, 0], [0, -1], (i) => (i === iS ? [c.xS0 + 5 - c.xS1, xE - c.xS1] : [0, xE - c.xS1]), 'slab');
    brk(out, [-6, zTop], [c.T + 4, zTop]); brk(out, [-6, zBot], [c.T + 4, zBot]); brk(out, [xE, 6], [xE, -LS - 6]);
    wallCallout(out, c, zTop - 14, -40);
    stackCallout(out, SL, so, c.T + 60, 0, [c.T + 66, zTop + 2], 1);
    callout(out, [[c.xS0 + 2.5, (zs0 + zs1) / 2]], [-40, (zs0 + zs1) / 2 - 18], edge ? ['Perdangos krašto šiltinimas', 'EPS ' + fmtMM(edge) + ' mm'] : ['Apvadinė sija 50 mm'], -1);
    wallDims(out, c, zTop + 8, zTop);
    vDims(out, SL, so, 0, xE + 10, xE);
    const z1 = lvs.length > 1 ? N.levelZ(p, lvs[1]) : N.levelZ(p, li) + lvl(p, li).height + LS;
    levelMark(out, c.T + 30, 0, lvTxt(z1), true, 'švarios grindys');
    levelMark(out, c.T + 30, -LS, lvTxt(z1 - LS), true, 'lubos');
    const e = energyOf(p);
    infoBox(out, c.T + 8, -LS - 14, ['Šilumos perdavimas', 'Siena U = ' + fU(e && e.uWall) + ' W/(m²·K)', 'Šiltinimas ištisinis – tiltelio nėra']);
    const note = lvs.length < 2 ? ['Projekte vienas aukštas – šis mazgas reikalingas tik antresolei ar pastogės perdangai.'] : [];
    return { out, info: { warn, note, e, layers: { wall: c.W, slab: SL } } };
  }

  /* ================= M-3: siena–stogas (karnizas / parapetas) ================= */
  function dEave(p, S) {
    const out = new Out(S), warn = [];
    const top = N.topLevel(p);
    const c = wallCtx(p, top);
    const R = p.roof || {}, rt = roofType(p), RL = N.Layers.roof(p), ro = offsOf(RL);
    const e = energyOf(p);
    const attic = hasAttic(p);
    const zTopAbs = N.levelZ(p, top) + lvl(p, top).height;
    if (rt.flat) {
      // plokščias stogas su parapetu
      const iS = RL.findIndex((l) => l.k === 'str');
      const zR = ro[iS]; // šiltinimo storis virš perdangos
      const zS0 = -(ro[iS + 1] - ro[iS]); // perdangos apačia (perdangos viršus 0)
      const zP = zR + 30, xE = c.T + 100, zBot = zS0 - 70;
      const capT = 5, calm = !!(e && e.passA && e.Hbridge > 0), note = []; // tiltelių priedas – N.Norms.U.bridge
      drawWall(out, c, zBot, zP, (i, l) => (i > c.iStrEnd ? [zBot, zS0 - RL[RL.length - 1].t] : null));
      band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i < c.iStr ? [0, zP - zBot] : i <= c.iStrEnd ? [0, zS0 - zBot] : null), 'wall');
      band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i >= c.iStr && i <= c.iStrEnd ? [0 - zBot, zP - zBot] : null), 'wall');
      box(out, c.xS0, zS0, c.xS0 + 5, 0, 'eps');
      band(out, RL, [c.xS1, zR], [1, 0], [0, -1], (i, l) => (l.k === 'str' ? [c.xS0 + 5 - c.xS1, xE - c.xS1] : i > iS || l.k === 'ins' ? [0, xE - c.xS1] : [10, xE - c.xS1]), 'roof');
      // parapeto šiltinimas iš vidaus ir viršaus, skarda
      const zIt = zR - RL.slice(0, iS).filter((l) => l.k !== 'ins').reduce((q, l) => q + l.t, 0); // šiltinimo viršus
      box(out, c.xS1, zIt, c.xS1 + 10, zP, 'eps');
      box(out, c.xI0, zP, c.xS1 + 10, zP + capT, 'eps');
      // hidroizoliacija: nuo šiltinimo viršaus nepertraukiamai užleidžiama ant parapeto šiltinimo iki skardos;
      // garo izoliacija užleidžiama ant parapeto mūro vidinio paviršiaus virš šiltinimo (kaip statoma)
      out.pl([[c.xS1 + 18, zIt], [c.xS1 + 10, zIt], [c.xS1 + 10, zP + capT]], 'cover', { c: false, L: LAY, col: '#1f4e9c' });
      const iIn = RL.findIndex((l) => l.k === 'ins'), iVb = RL.findIndex((l, j) => j > iIn && l.k === 'mem');
      const zVb = zIt - (iVb > 0 ? RL.slice(iIn, iVb).reduce((q, l) => q + l.t, 0) : 0); // garo izoliacijos lygis
      out.pl([[c.xS1 + 8, zVb], [c.xS1 + 0.4, zVb], [c.xS1 + 0.4, zIt + 12]], 'cover', { c: false, L: LAY, col: '#1f4e9c', dash: true });
      out.pl([[-5, zP - 6], [-5, zP + capT + 1.5], [c.xS1 + 15, zP + capT + 3], [c.xS1 + 15, zP + capT - 4]], 'cut', { c: false, L: LAY, col: '#4b5059' });
      brk(out, [-6, zBot], [c.T + 4, zBot]); brk(out, [xE, zR + 6], [xE, zS0 - 6]);
      wallCallout(out, c, zBot + 18, -40);
      stackCallout(out, RL, ro, c.T + 60, zR, [c.T + 66, zP + 22], 1);
      callout(out, [[c.xS1 + 5, zP - 8]], [c.T + 30, zP + 40], ['Parapeto šiltinimas iš vidaus ir viršaus EPS 100 / 50 mm', 'Hidroizoliacija nepertraukiamai užleista iki skardos', 'Garo izoliacija užleista ant mūro', 'Parapeto skarda su lašeliais, nuolydis į stogą'], 1);
      bridgeMark(out, [c.xS1 - 4, zR / 2], 16, [calm ? 'Šilumos tiltelis – įskaičiuotas' : '! ŠILUMOS TILTELIS', 'Parapeto mūras kerta šiltinimo plokštumą,', 'Ψ ≈ 0,05–0,10 W/(m·K)'], -1, false, calm);
      if (calm) note.push('Parapeto mūras kerta šiltinimą, todėl jį apšiltinti iš vidaus ir viršaus (100 / 50 mm), kaip parodyta brėžinyje. Šiluminių tiltelių nuostolis įskaičiuotas bendru priedu – namas atitinka ' + e.cls + '.');
      else warn.push('Parapetas kerta stogo šiltinimo plokštumą: parapetą šiltinti iš vidaus ir viršaus (ne mažiau kaip 100 / 50 mm) arba mūryti iš šilto blokelio.');
      wallDims(out, c, zP + 14, zP + capT + 4);
      vDims(out, RL, ro, zR, xE + 10, xE);
      levelMark(out, c.T + 30, 0, lvTxt(zTopAbs + (zS0 < 0 ? -zS0 : 0)), true, 'perdangos viršus');
      levelMark(out, -30, zP + capT + 3, lvTxt(zTopAbs - zS0 + zP + capT + 3), false, 'parapeto viršus');
      infoBox(out, c.T + 8, zS0 - 16, ['Šilumos perdavimas', 'Stogas U = ' + fU(e && e.uRoof) + ' W/(m²·K)', 'Siena U = ' + fU(e && e.uWall) + ' W/(m²·K)']);
      return { out, info: { warn, note, e, layers: { wall: c.W, roof: RL } } };
    }
    // šlaitinis stogas
    const pitch = R.type === 'mansard' ? 72 : Math.max(5, Math.min(60, R.pitch || 35));
    const a = (pitch * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), ta = Math.tan(a);
    const steep = pitch > 50; // mansardos apatinis šlaitas – gegnės remiasi į išorinį sienos kraštą
    const ov = R.type === 'barn' ? 0 : steep ? 10 : Math.min(120, R.overhang != null ? R.overhang : 50);
    const iR = RL.findIndex((l) => /^Gegnės/.test(l.n));
    const ringH = c.frame ? 4.5 : 25;
    const mw = 15, xm0 = steep ? c.xS0 : c.xS1 - 3 - mw, zM = 15; // murlatas
    const zb = (x) => zM + (x - xm0) * ta; // gegnės apačia
    const u = [ca, sa], n = [-sa, ca];
    const B = [xm0, zM];
    const sAt = (x) => (x - xm0) / ca;
    const xEnd = -ov, xIn = c.T + 60;
    const sEnd = sAt(xEnd), sIn = Math.min(sAt(xIn), steep ? 75 : 105), sFace = sAt(0), sIns = sAt(c.xS1);
    const LS = attic ? 0 : lvl(p, top).slab || 30;
    const zBot = Math.min(-LS - 55, zb(xEnd) - 30);
    // siena ir žiedinis rąstas / perdanga
    const zIns = (x) => zb(x); // sienos šiltinimas iki gegnių apačios
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i < c.iIns ? [0, zb(0) - 3 - zBot] : null), 'wall');
    poly(out, [[c.xI0, zBot], [c.xS0, zBot], [c.xS0, zIns(c.xS0)], [c.xI0, zIns(c.xI0)]], c.W[c.iIns].m);
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i < c.iIns ? null : i === c.iIns ? [0, Math.min(0, zb(c.xI0)) - zBot] : null), 'wall');
    band(out, c.W, [0, zBot], [0, 1], [1, 0], (i) => (i >= c.iStr && i <= c.iStrEnd ? [0, -ringH - (attic ? 0 : 0) - zBot] : i > c.iStrEnd ? [0, (attic ? zb(c.T) - 6 : -LS) - zBot] : null), 'wall');
    box(out, c.xS0, -ringH, c.xS1, 0, c.frame ? 'wood' : 'rc', { st: 'cut' });
    if (!c.frame) out.tx((c.xS0 + c.xS1 - (attic ? 0 : 10)) / 2, -ringH / 2 - out.u(0.6), 'Žiedinis rąstas', { h: 1.3, L: 'TEKSTAS', halo: true });
    if (!attic) {
      const SL = N.Layers.slab(p, top), so = offsOf(SL);
      // viršutinė perdanga remiasi į sieną; stogo šiltinimas – gegnėse
      band(out, SL, [c.xS1 - 10, 0], [1, 0], [0, -1], (i, l) => (l.k === 'str' ? [0, xIn - c.xS1 + 10] : [10, xIn - c.xS1 + 10]));
      out.tx(c.T + 40, -LS / 2 - out.u(0.8), 'Perdanga (žr. M-2)', { h: 1.8, L: 'TEKSTAS', halo: true });
    }
    // užpildas tarp sienos viršaus ir gegnių
    poly(out, [[c.xS0, 0], [c.xS1, 0], [c.xS1, zb(c.xS1)], [c.xS0, zb(c.xS0)]], 'wool');
    box(out, xm0, 0, xm0 + mw, zM, 'wood', { st: 'cut' });
    out.ln([xm0, 0], [xm0 + mw, zM], 'thin', { L: LAY }); out.ln([xm0 + mw, 0], [xm0, zM], 'thin', { L: LAY });
    // stogo sluoksniai: virš gegnių – nuo karnizo; gegnės lauke – tik mediena; po gegnėmis – nuo vidinio sienos paviršiaus
    const o0 = -(ro[ro.length - 1] - ro[iR + 1]); // apatinio sluoksnio poslinkis nuo gegnės apačios
    const rev = RL.slice().reverse();
    const offR = band(out, rev, B, u, n, (j, l) => {
      const i = RL.length - 1 - j;
      if (i < iR) return [sEnd - (i === 0 ? 4 : 0), sIn];
      if (i === iR) return [sFace, sIn];
      return [sIns + 3, sIn];
    }, 'roof', o0, (j) => RL.length - 1 - j);
    const kR = offR[RL.length - 1 - iR]; // gegnės apačia
    // gegnės lauke
    const P = (s, k) => [B[0] + u[0] * s + n[0] * k, B[1] + u[1] * s + n[1] * k];
    out.pl([P(sEnd, kR), P(sFace, kR), P(sFace, kR + RL[iR].t), P(sEnd, kR + RL[iR].t)], 'thin', { f: ST.wood.f, pat: 'wood', L: LAY });
    // vėjalentė, pakalimas, latakas
    const zRB = P(sEnd, kR)[1];
    const zTopEnd = P(sEnd, kR + RL[iR].t)[1];
    if (ov > 0 && !steep) {
      box(out, xEnd - 2.5, zRB - 6, xEnd, zTopEnd + 2, 'wood');
      box(out, xEnd, zRB - 2, -0.5, zRB, 'wood');
      out.tx((xEnd + 0) / 2, zRB - out.u(3.6), 'Pakalimas su vėdinimo grotelėmis', { h: 1.8, L: 'TEKSTAS' });
    } else {
      out.pl([[xEnd - 1, zRB - 6], [xEnd - 1, zTopEnd + 6]], 'cut', { c: false, L: LAY, col: '#4b5059' });
    }
    const gx = xEnd - 9;
    out.pl(Array.from({ length: 13 }, (_, i) => [gx + Math.cos(Math.PI + (i / 12) * Math.PI) * 6.5, zRB - 3 + Math.sin(Math.PI + (i / 12) * Math.PI) * 6.5]), 'cut', { c: false, L: LAY, col: '#4b5059' });
    out.tx(gx - 8, zRB - 6, 'Latakas Ø125', { h: 1.8, a: 'end', L: 'TEKSTAS', halo: true });
    // lūžiai
    brk(out, P(sIn, o0 - 1), P(sIn, offR[offR.length - 1] + 1));
    brk(out, [-6, zBot], [c.T + 4, zBot]);
    // nuorodos
    wallCallout(out, c, zBot + 16, -ov - 30);
    const sC = sIn - 30;
    const mR = mids(rev, offR.slice(0, -1).map((v, j) => v));
    const dots = rev.map((l, j) => P(sC, offR[j] + l.t / 2)).filter((d, j) => { const i = RL.length - 1 - j; return true; });
    const endP = P(sC, offR[offR.length - 1] + 16);
    callout(out, dots, endP, RL.map((l, i) => (i + 1) + '. ' + label(l)), -1);
    rev.forEach((l, j) => { if (l.t >= 2.5) { const q = P(sC + 6, offR[j] + l.t / 2); out.tx(q[0], q[1] - out.u(0.6), String(RL.length - j), { h: 1.6, L: 'TEKSTAS', halo: true }); } });
    callout(out, [[xm0 + mw / 2, zM / 2]], [c.T + 30, zM + 22], ['Murlatas 150×150, ankeriuotas į žiedinį rąstą', 'Užpildas – mineralinė vata (šiltinimas ištisinis)'], 1);
    // nuolydis
    const ar = 22, Q = P(sEnd + 25, offR[offR.length - 1]);
    out.pl(Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * a; return [Q[0] + Math.cos(t) * ar, Q[1] + Math.sin(t) * ar]; }), 'thin', { c: false, L: 'MATMENYS' });
    out.ln(Q, [Q[0] + ar + 6, Q[1]], 'thin', { L: 'MATMENYS' });
    out.tx(Q[0] + ar + 3, Q[1] + 4, pitch + '°', { h: TXT.s, a: 'start', L: 'MATMENYS', b: true, halo: true });
    // matmenys
    if (ov > 0 && !steep) chain(out, [xEnd, 0], { dir: 'h', at: zRB - 26, from: zRB - 8, side: -1, h: 1.8 });
    wallDims(out, c, zBot - 14, zBot);
    if (!attic) levelMark(out, c.T + 26, 0, lvTxt(zTopAbs), true, 'lubos / perdanga');
    infoBox(out, c.T + 8, zBot + 40, ['Šilumos perdavimas', 'Stogas U = ' + fU(e && e.uRoof) + ' W/(m²·K)', 'Siena U = ' + fU(e && e.uWall) + ' W/(m²·K)', 'Šiltinimas ištisinis per murlatą']);
    if (I0(p).wall < 10) warn.push('Plonas sienos šiltinimas – mazge šiltinimą tęsti iki gegnių.');
    return { out, info: { warn, e, layers: { wall: c.W, roof: RL } } };
  }
  const I0 = (p) => N.insulOf(p);

  /* ================= M-4: langas–siena ================= */
  const FRAME_D = { pvc: 7.6, pvcl: 7.6, pvc2: 7, pvcAnt: 7.6, pvcA: 8.2, woodal: 9.2, alu: 7.5, wood: 7.8 };
  function firstExt(p, kind) {
    const lv = N.groundLevels(p);
    for (const li of lv) {
      const g = N.levelGeom(p, li);
      const x = g.openings.find((q) => q.wall && q.wall.ext && q.o.kind === kind && (kind !== 'door' || q.o.type !== 'garage'));
      if (x) return { o: x.o, li };
    }
    return null;
  }
  function dWindow(p, S) {
    const out = new Out(S), warn = [];
    const W0 = firstExt(p, 'window') || { o: { sill: 90, h: 140, frame: 'pvc' }, li: 0 };
    const o = W0.o, c = wallCtx(p, W0.li);
    const fd = FRAME_D[o.frame] || 7.6;
    const fr = (N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc || { name: 'PVC' }).name;
    const insT = c.xS0 - c.xI0;
    const fx0 = c.xS0 - Math.min(fd, insT), fx1 = fx0 + fd; // langas šiltinimo sluoksnyje, vidinė pusė – ties mūro paviršiumi
    const H = 72, top = H + 40, bot = -40; // vaizdas suspaustas: angos viršus brėžinyje 72 cm virš palangės
    const slope = Math.tan((7 * Math.PI) / 180);
    const zs = (x) => -1 - (fx0 - x) * slope; // išorinės palangės viršus
    // apatinė dalis
    drawWall(out, c, bot, 0, (i, l) => (i < c.iIns ? [bot, zs(c.xs[i + 1]) - 1.2] : i === c.iIns ? null : i <= c.iStrEnd ? [bot, -4] : [bot, -4]));
    poly(out, [[c.xI0, bot], [c.xS0, bot], [c.xS0, -3], [fx0, -3], [fx0, zs(fx0) - 1.2], [c.xI0, zs(c.xI0) - 1.2]], c.W[c.iIns].m);
    box(out, fx0, -3, c.xS0 + (fx1 > c.xS0 ? fx1 - c.xS0 : 0), 0, 'xps');
    // išorinė palangė
    out.pl([[fx0 + 1, 0.2], [fx0, -1], [-4, zs(-4)], [-4, zs(-4) - 3]], 'cut', { c: false, L: LAY, col: '#4b5059' });
    // vidinė palangė
    box(out, Math.max(fx1, c.xS0), -3, c.T + 4, 0, 'wood');
    // viršutinė dalis
    const lin = 20;
    drawWall(out, c, H - 3, top, (i, l) => (i < c.iIns ? [H - 3, top] : i === c.iIns ? null : i <= c.iStrEnd ? [H + 2 + lin, top] : [H + 2, top]));
    box(out, c.xI0, H + 2, c.xS0, top, c.W[c.iIns].m, { meta: { a: 'wall', i: c.iIns, t: c.W[c.iIns].t, n: [1, 0] } });
    box(out, c.xI0, H - 3, fx0, H + 2, c.W[c.iIns].m);
    box(out, c.xS0, H + 2, c.xS1, H + 2 + lin, 'rc', { st: 'cut' });
    out.tx((c.xS0 + c.xS1) / 2, H + 2 + lin / 2 - out.u(0.8), 'G/b sąrama', { h: 1.6, L: 'TEKSTAS', halo: true });
    box(out, fx0, H, Math.max(fx1, c.xS0), H + 2, 'air');
    out.tx(fx0 + fd / 2, H + 1 - out.u(0.6), 'PUR', { h: 1.3, L: 'TEKSTAS' });
    // langas: rėmas, varčia, stiklo paketas
    const frameBox = (z0, z1) => box(out, fx0, z0, fx1, z1, 'frame', { st: 'view' });
    frameBox(0, 7); box(out, fx0 + 0.8, 7, fx1 - 0.5, 13, 'frame', { st: 'view' });
    frameBox(H - 7, H); box(out, fx0 + 0.8, H - 13, fx1 - 0.5, H - 7, 'frame', { st: 'view' });
    const gx0 = fx0 + fd / 2 - 2.2, gx1 = fx0 + fd / 2 + 2.2;
    box(out, gx0, 11, gx1, 28, 'glass', { st: 'thin' }); box(out, gx0, H - 28, gx1, H - 11, 'glass', { st: 'thin' });
    [gx0 + 0.4, (gx0 + gx1) / 2, gx1 - 0.4].forEach((x) => out.ln([x, 11], [x, 28], 'thin', { L: LAY }));
    [gx0 + 0.4, (gx0 + gx1) / 2, gx1 - 0.4].forEach((x) => out.ln([x, H - 28], [x, H - 11], 'thin', { L: LAY }));
    brk(out, [-8, 33], [c.T + 6, 33]); brk(out, [-8, 39], [c.T + 6, 39]);
    // sandarinimo juostos
    out.pl([[fx1, 0], [fx1, -3], [c.xS0 + 0.3, -3.3]], 'cover', { c: false, L: LAY, col: '#1f4e9c' });
    out.pl([[fx1, H], [fx1, H + 2]], 'cover', { c: false, L: LAY, col: '#1f4e9c' });
    brk(out, [-6, bot], [c.T + 4, bot]); brk(out, [-6, top], [c.T + 4, top]);
    // nuorodos
    wallCallout(out, c, bot + 14, -36);
    callout(out, [[fx0 + fd / 2, 4]], [c.T + 30, 22], ['Langas: ' + fr + ', rėmo gylis ' + fmtMM(fd) + ' mm, 3 stiklų paketas', 'montuojamas šiltinimo sluoksnyje ant kronšteinų'], 1);
    callout(out, [[fx0 + 1, -1.5]], [c.T + 30, -18], ['Pakloto profilis XPS / PUR 30 mm', 'Išorinė palangė – skarda, nuolydis ≥ 5°, iškyša 40 mm'], 1);
    callout(out, [[c.T, -1.5]], [c.T + 30, -32], ['Vidinė palangė'], 1);
    callout(out, [[fx1, H + 1], [fx1, -2]], [c.T + 30, H + 22], ['Vidinė garų izoliacinė juosta, PUR putos,', 'išorinė difuzinė juosta (RAL montavimas)'], 1);
    callout(out, [[c.xI0 + 2, H - 1]], [-36, H + 18], ['Šiltinimas užleidžiamas ant rėmo 30 mm'], -1);
    // matmenys
    wallDims(out, c, top + 8, top);
    chain(out, [c.xI0, fx0, fx1], { dir: 'h', at: bot - 10, from: bot, side: -1, h: 1.8 });
    const z0 = N.levelZ(p, W0.li);
    levelMark(out, -14, 0, lvTxt(z0 + (o.sill || 0)), false, 'palangė');
    levelMark(out, -14, H, lvTxt(z0 + (o.sill || 0) + (o.h || 140)), false, 'angos viršus');
    out.tx(c.T + 30, 36, 'Lango aukštis ' + fmtMM(o.h || 140) + ' mm (vaizdas suspaustas)', { h: 1.8, a: 'start', L: 'TEKSTAS', col: '#5d6573' });
    const e = energyOf(p);
    infoBox(out, c.T + 30, bot + 4 + 36, ['Šilumos perdavimas', 'Siena U = ' + fU(e && e.uWall) + ' W/(m²·K)', 'Langas Uw ≈ 0,8 W/(m²·K)']);
    if (insT < fd) warn.push('Šiltinimas plonesnis už lango rėmą – langas iš dalies mūro plokštumoje, ties rėmu galimas šilumos tiltelis.');
    if (insT < fd) bridgeMark(out, [c.xS0, 3], 10, ['! ŠILUMOS TILTELIS', 'Rėmas ne šiltinimo sluoksnyje'], -1);
    return { out, info: { warn, e, layers: { wall: c.W } } };
  }

  /* ================= M-5: durys–slenkstis ================= */
  function dDoor(p, S) {
    const out = new Out(S), warn = [];
    const D0 = firstExt(p, 'door') || { o: { h: 210, w: 100 }, li: 0 };
    const c = wallCtx(p, D0.li);
    const fd = 9;
    const xE = c.T + 95, xL = -90;
    const F = foundation(out, p, c, { xE, xL, door: true });
    const fx0 = c.xS0 - Math.min(fd, c.xS0 - c.xI0), fx1 = fx0 + fd;
    // perimetrinis šiltinimas ir slenksčio atrama
    box(out, c.xI0, F.zXb, c.xS0, F.zW0, 'xps');
    box(out, c.xI0, F.zW0, fx0, -12, 'xps');
    box(out, fx0, F.zW0, Math.max(fx1, c.xS0), 0, 'xps');
    out.tx(fx0 + fd / 2, (F.zW0) / 2, 'PUR blokas', { h: 1.4, rot: 90, L: 'TEKSTAS', halo: true });
    // lauko aikštelė
    box(out, xL + 4, -32, c.xI0, -10, 'gravel');
    box(out, xL + 4, -10, fx0 - 3, -2, 'conc', { st: 'cut' });
    out.ln([xL, -2], [fx0 - 3, -2], 'thin', { L: LAY });
    // slenkstis ir durys
    out.pl([[fx0 - 4, -2], [fx0 - 4, 0.5], [fx0 + 1, 2], [Math.max(fx1, c.xS0) + 1, 2], [Math.max(fx1, c.xS0) + 1, 0]], 'cut', { c: true, f: '#d6d9de', L: LAY });
    box(out, fx0, 2, fx1, 40, 'frame', { st: 'view' });
    box(out, fx0 + 1.2, 3.5, fx1 - 1.2, 40, 'wood', { st: 'view' });
    brk(out, [fx0 - 8, 40], [c.T + 4, 40]);
    brk(out, [xE, 6], [xE, F.zW0 - 30]);
    // nuorodos
    stackCallout(out, F.FL, F.fo, c.T + 62, 0, [c.T + 68, Math.max(44, F.FL.length * out.u(3.1) + out.u(6))], 1);
    callout(out, [[fx0 + 2, 1.5]], [xL, 30], ['Šiltas aliuminio slenkstis, aukštis ≤ 20 mm', '(be laiptelio – pritaikyta neįgaliesiems)'], -1);
    callout(out, [[fx0 + fd / 2, 20]], [xL, 48], ['Lauko durys, staktos gylis ' + fmtMM(fd) + ' mm,', 'montuojamos šiltinimo sluoksnyje'], -1);
    callout(out, [[fx0 + fd / 2, F.zW0 / 2]], [xL, 14], ['Slenksčio atrama – PUR / XPS blokas', '(šiltinimas ištisinis po slenksčiu)'], -1);
    callout(out, [[(xL + fx0) / 2, -6]], [xL, -16 + 30 - 30], ['Įėjimo aikštelė – trinkelės ant skaldos,', 'nuolydis nuo durų ≥ 1 %'], -1);
    callout(out, [[c.xI0 + 4, -60]], [xL, -64], ['Perimetrinis šiltinimas XPS ' + fmtMM(c.xS0 - c.xI0) + ' mm'], -1);
    const e = energyOf(p), calm = inClass(e), note = [];
    if (F.fnd === 'PAM-01' || F.fnd === 'PAM-03') {
      bridgeMark(out, [c.xS0 + F.fw, F.zW0 - 3], 14, [calm ? 'Šilumos tiltelis – įskaičiuotas' : '! ŠILUMOS TILTELIS', 'Pamato siena po grindų pagrindu, Ψ ≈ ' + PSI[F.fnd].toFixed(2).replace('.', ',') + ' W/(m·K)'], 1, true, calm);
      if (calm) note.push('Ties durimis pamato siena liečiasi su grindų betono pagrindu. ' + inTxt(e), 'Šiltinimą po slenksčiu tęsti iki pamato pado (perimetrinis XPS), kaip parodyta brėžinyje.');
      else warn.push('Ties durimis pamato siena liečiasi su grindų betono pagrindu: šiltinimą po slenksčiu tęsti iki pamato pado (perimetrinis XPS) arba rinktis šiltintą pamatų plokštę.');
    }
    vDims(out, F.FL, F.fo, 0, xE + 10, xE);
    chain(out, [fx0 - 4, fx0, fx1, c.xS0 + F.fw], { dir: 'h', at: 52, from: 40, side: 1, h: 1.8 });
    levelMark(out, c.T + 30, 0, '±0,000', true, 'švarios grindys');
    levelMark(out, xL + 30, -2, lvTxt(-2), false, 'aikštelė');
    F.marks.forEach((m) => levelMark(out, c.xS0 + F.fw + 26, m.z, lvTxt(m.z), true, m.t));
    infoBox(out, c.T + 8, -95, ['Šilumos perdavimas', 'Grindys U = ' + fU(e && e.uFloor) + ' W/(m²·K)', 'Durys Ud ≈ 1,0 W/(m²·K)']);
    return { out, info: { warn, note, e, layers: { floor: F.FL } } };
  }

  /* ================= M-6: stogas–lubos (tikroji perdanga ir lubų tipas) ================= */
  function dRoofCeil(p, S) {
    const out = new Out(S), warn = [];
    const top = N.topLevel(p), rt = roofType(p), attic = hasAttic(p);
    const RL = N.Layers.roof(p), ro = offsOf(RL), TR = ro[ro.length - 1];
    const CL = N.Layers.ceiling(p, top), co = offsOf(CL), TC = co[co.length - 1];
    const ct = ceilType(p, top), e = energyOf(p);
    const AK = attic && N.Attic ? N.Attic.info(p) : null;
    const zCeilAbs = N.levelZ(p, top) + (AK && AK.H ? AK.H : lvl(p, top).height); // lubų apačia nuo ±0,000
    const W = 210;
    if (rt.flat) {
      // plokščias stogas: stogo sluoksniai su g/b perdanga, po ja – lubų apdaila
      band(out, RL, [0, TR], [1, 0], [0, -1], () => [0, W], 'roof');
      band(out, CL, [0, 0], [1, 0], [0, -1], () => [0, W], 'ceiling');
      brk(out, [0, TR + 6], [0, -TC - 6]); brk(out, [W, TR + 6], [W, -TC - 6]);
      stackCallout(out, RL, ro, 40, TR, [-30, TR + 30], -1);
      stackCallout(out, CL, co, 150, 0, [W + 20, -TC - 24], 1);
      vDims(out, RL.concat(CL), offsOf(RL.concat(CL)), TR, W + 12, W);
      levelMark(out, 90, -TC, lvTxt(zCeilAbs), true, 'lubos');
    } else {
      const a = ((p.roof && +p.roof.pitch) || 30) * Math.PI / 180, ta = Math.tan(a), u = [Math.cos(a), Math.sin(a)], n = [Math.sin(a), -Math.cos(a)];
      if (attic) {
        // pastogė: nuožulnios lubos (stogo sluoksniai su GK) susikerta su horizontaliomis lubomis po sąvaržomis
        const xk = 90, zIn = (x) => -TC + (x - xk) * ta; // stogo vidinis paviršius (GK apačia)
        const x0 = -20, x1 = W, s1 = (x1 - x0) / u[0];
        const Pin = [x0, zIn(x0)], B = [Pin[0] - n[0] * TR, Pin[1] - n[1] * TR];
        band(out, RL, B, u, n, () => [0, s1], 'roof');
        band(out, CL, [xk, 0], [1, 0], [0, -1], (i) => { const o = co[i]; const xs = xk + Math.max(0, (TC - o)) / ta + 2; return xs < x1 - 10 ? [xs - xk, x1 - xk] : null; }, 'ceiling');
        // ertmė virš horizontalių lubų
        out.tx(x1 - 40, 18, 'Ertmė virš sąvaržų', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
        brk(out, [x1, zIn(x1) + 6], [x1, -TC - 6]);
        const sm = s1 * 0.25, Pm = [B[0] + u[0] * sm, B[1] + u[1] * sm];
        const dots = RL.map((l, i) => [Pm[0] + n[0] * (ro[i] + l.t / 2), Pm[1] + n[1] * (ro[i] + l.t / 2)]);
        callout(out, dots.slice().reverse(), [Pm[0] - 60, Pm[1] + 40], RL.map((l, i) => (i + 1) + '. ' + label(l)), -1);
        stackCallout(out, CL, co, x1 - 30, 0, [x1 + 20, -TC - 30], 1);
        vDims(out, CL, co, 0, x1 + 12, x1);
        levelMark(out, xk + 30, -TC, lvTxt(zCeilAbs), true, 'horizontalios lubos');
        out.tx(xk - 40, -TC - 26, 'Nuožulnios lubos ' + Math.round(a * 180 / Math.PI) + '°', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
      } else {
        // šlaitinis stogas virš nešildomos ertmės: lubos – tikroji perdanga su apdaila
        const zU0 = 30, zIn = (x) => zU0 + x * ta, x0 = -10, x1 = W, s1 = (x1 - x0) / u[0];
        const Pin = [x0, zIn(x0)], B = [Pin[0] - n[0] * TR, Pin[1] - n[1] * TR];
        band(out, RL, B, u, n, () => [0, s1], 'roof');
        band(out, CL, [0, 0], [1, 0], [0, -1], () => [0, W], 'ceiling');
        brk(out, [0, 6], [0, -TC - 6]); brk(out, [W, zIn(W) + 6], [W, -TC - 6]);
        out.tx(110, zU0 * 0.55 + 40, 'Ertmė virš perdangos (šiltinimas – stogo šlaite)', { h: 1.8, L: 'TEKSTAS', col: '#5d6573', halo: true });
        const sm = s1 * 0.3, Pm = [B[0] + u[0] * sm, B[1] + u[1] * sm];
        const dots = RL.map((l, i) => [Pm[0] + n[0] * (ro[i] + l.t / 2), Pm[1] + n[1] * (ro[i] + l.t / 2)]);
        callout(out, dots.slice().reverse(), [Pm[0] - 50, Pm[1] + 40], RL.map((l, i) => (i + 1) + '. ' + label(l)), -1);
        stackCallout(out, CL, co, 150, 0, [W + 20, -TC - 24], 1);
        vDims(out, CL, co, 0, W + 12, W);
        levelMark(out, 60, -TC, lvTxt(zCeilAbs), true, 'lubos');
      }
    }
    const slabName = rt.flat ? 'g/b perdanga – stogo dalis' : attic ? 'sąvaržos (pastogė)' : ((N.SLABS || {})[(p.exterior || {}).slabType || 'PER-01'] || 'Perdanga').toLowerCase() + ' ' + fmtMM(lvl(p, top).slab || 30) + ' mm (modelyje)';
    infoBox(out, attic && !rt.flat ? 120 : -40, attic && !rt.flat ? -TC - 70 : -TC - 40, ['Lubos ir stogas', 'Lubų tipas: ' + (ct.name || 'GK'), 'Laikanti dalis: ' + slabName, 'Stogas U = ' + fU(e && e.uRoof) + ' W/(m²·K)']);
    return { out, info: { warn, e, ceil: ct.id, slabType: (p.exterior || {}).slabType || 'PER-01', attic, flat: !!rt.flat, layers: { roof: RL, ceiling: CL } } };
  }

  /* ================= Registracija ================= */
  const DEF = [
    { k: 'found', no: 1, t: 'Pamatas–siena–grindys ant grunto', f: dFound },
    { k: 'slab', no: 2, t: 'Siena–perdanga', f: dSlab },
    { k: 'eave', no: 3, t: 'Siena–stogas', f: dEave },
    { k: 'window', no: 4, t: 'Langas–siena', f: dWindow },
    { k: 'door', no: 5, t: 'Durys–slenkstis', f: dDoor },
    { k: 'roofceil', no: 6, t: 'Stogas–lubos', f: dRoofCeil },
  ];
  const byK = (k) => DEF.find((d) => d.k === k) || DEF[0];
  N.Details = {
    LIST: DEF,
    list: (p) => (N.groundLevels(p).length ? DEF.map((d) => d.k) : []),
    title: (p, k) => {
      const d = byK(k);
      let t = d.t;
      if (k === 'roofceil') t = roofType(p).flat ? 'Plokščias stogas–lubos' : hasAttic(p) ? 'Nuožulnios ir horizontalios pastogės lubos' : 'Stogas–lubos (perdanga po stogu)';
      if (k === 'eave') t = roofType(p).flat ? 'Siena–plokščias stogas (parapetas)' : (p.roof || {}).type === 'barn' ? 'Siena–stogas (be karnizo)' : 'Siena–stogas (karnizas)';
      return 'Mazgas M-' + d.no + ': ' + t;
    },
  };
  DR.kinds.det = {
    scales: [10, 15, 20],
    sub: 'Matmenys milimetrais, aukščiai metrais nuo ±0,000',
    list: (p) => N.Details.list(p),
    title: (p, k) => N.Details.title(p, k),
    num: (p, k) => 'M-' + byK(k).no,
    build: (p, k, S) => byK(k).f(p, S || 10),
    notes: (p, k, info) => {
      const L = [];
      const W = N.Layers.wall(p, 0), tW = N.Layers.sum(W);
      if (k !== 'door') L.push('Siena: ' + ((N.STRUCTURES || {})[(p.exterior || {}).structure] || 'Keraminiai blokeliai').toLowerCase() + ', iš viso ' + fmtMM(tW) + ' mm' + (Math.abs(tW - p.settings.extWall) > 2 ? ' (plane braižoma ' + fmtMM(p.settings.extWall) + ' mm – tikslinti)' : '') + '. Sluoksniai ir storiai – pagal projekto konstrukcijas ir šiltinimą.');
      const wrap = (t, n = 125) => { const r = []; let cur = ''; t.split(' ').forEach((w) => { if ((cur + ' ' + w).trim().length > n) { r.push(cur); cur = '   ' + w; } else cur = (cur + ' ' + w).trim() === '' ? w : cur ? cur + ' ' + w : w; }); if (cur) r.push(cur); return r; };
      (info && info.warn || []).forEach((w) => L.push(...wrap('⚠ ' + w)));
      (info && info.note || []).forEach((w) => L.push(...wrap(w)));
      L.push('U vertės – iš energinio skaičiavimo (Normos → Energija). Mazgas tipinis: tikslinti konstruktoriui.');
      return L;
    },
  };
})();
