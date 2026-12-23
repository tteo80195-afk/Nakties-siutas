/* ================= SKLYPAS, 9c dalis (agentas L, GRAFIKOS KARTELĖ): augalų 3D formos pagal grupes =================
 * Variantai susiejo ~150 augalų rūšių su lapu „Augalų augimas“ – iki šiol visi krūmai/žolės/gėlės buvo vienas „bush“. Čia – formos pagal grupę:
 *   japoninė pušis (niwaki), hortenzijos (didelės žiedynų galvos), dekoratyvinės žolės (kupstai + plunksnos), daugiametės gėlės (lapų kupstas + žiedai),
 *   vijokliai (tinkleliai/obeliskas su lapais ir žiedais), vaismedžiai (šakota laja + vaisiai), žydintys krūmai, uogakrūmiai, dengiamieji, kadagiai.
 * Pigu: kortelės (alpha) su instancing, tier 'med'/'high' – papildomos kortelės (taikomi tik aukštesniems kokybės lygiams). Be „kamuolių“.
 * Pririšimas: `SK.plantForms.remap()` – po site-prices.js perrašo N.ITEMS[id].model/sym pagal grupę/lotynišką pavadinimą. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.plant || !N.SkDaiktai.garden) return;
  const SK = N.SkDaiktai, P = SK.plant, G = SK.garden, { mat, lighten } = SK.kit, rng = P.rng;
  const SPH = (g, m, x, y, z, r) => { const me = new T.Mesh(new T.SphereGeometry(r, 8, 6), m); me.position.set(x, y, z); g.add(me); return me; }; // vaisiai/uogos: pigūs (96 trikampių)
  const hashStr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const recOf = (it) => { const L = window.SHEET_PLANTS; return (Array.isArray(L) && it && L.find((r) => r.id === (it.cat || it.species || it.id))) || {}; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Lapų debesis: bazė (visada) + „med“ (šviesesnė) papildoma kortelių dalis. */
  const sat = (c, k) => { const o = new T.Color(c), h = {}; o.getHSL(h); o.setHSL(h.h, Math.min(1, h.s * (k || 1.25)), h.l); return '#' + o.getHexString(); };
  const crown = (g, cx, cy, cz, rx, ry, rz, n, size, col0, seed, needle) => {
    const col = sat(col0, 1.3);
    P.cardCloud(g, cx, cy, cz, rx, ry, rz, n, size, P.foliageMat(col, needle), seed);
    P.cardCloud(g, cx, cy + ry * 0.12, cz, rx * 1.02, ry * 0.9, rz * 1.02, Math.round(n * 0.6), size * 0.95, P.cardMat(P.foliageTex(needle), sat(lighten(col, 0.07), 1.2), 'med', 'pf' + (needle ? 1 : 0)), seed + 91);
    P.cardCloud(g, cx, cy, cz, rx * 0.98, ry * 0.98, rz * 0.98, Math.round(n * 0.5), size * 0.8, P.cardMat(P.foliageTex(needle), lighten(col, -0.1), 'high', 'pg' + (needle ? 1 : 0)), seed + 191);
  };
  const bark = () => P.wood('#5a4634', 'pbark');

  /* ---------- spalvų/žiedų lentelė pagal lotynišką pavadinimą ---------- */
  // [kind(0 ramunė,1 taurė,2 rožė,3 smaigalys,4 rutulys), žiedo spalva, žiedų aukštis (santykis), lapų spalva, tipas]
  const PER = {
    Hylotelephium: [4, '#d9728f', 0.95, '#7fa06a', 'fleshy'], Heuchera: [3, '#e6c8c4', 1.0, '#5b2a3c', 'mound'], Astilbe: [3, '#e07aa8', 1.0, '#4f8a4a', 'mound'], Paeonia: [2, '#ec7fa4', 0.85, '#4a8040', 'mound'],
    Echinacea: [0, '#d86fa0', 0.95, '#5a8a40', 'mound'], Phlox: [4, '#c868b8', 0.95, '#548a46', 'mound'], Hosta: [3, '#b8a6e0', 1.0, '#5f9a58', 'hosta'], Nepeta: [3, '#8a7ad0', 0.8, '#80a08a', 'mound'],
    Lavandula: [3, '#7a62c0', 0.95, '#8aa088', 'mound'], Perovskia: [3, '#9aa4dc', 1.0, '#9fb0a0', 'airy'], Melissa: [0, '#f4f0e0', 0.5, '#6aa045', 'mound'], Anemone: [0, '#f4eef0', 1.0, '#4e8240', 'mound'],
    Rudbeckia: [0, '#f0b81c', 0.9, '#5c8a3e', 'mound'], Helenium: [0, '#d8661c', 0.95, '#5c8a3e', 'mound'], Iris: [1, '#6a5ac0', 0.9, '#6a9a58', 'blade'], Geranium: [1, '#6e7fd8', 0.6, '#5f9048', 'mound'],
    Salvia: [3, '#6a5ac8', 0.95, '#80a082', 'mound'], Hemerocallis: [1, '#f0a020', 0.9, '#6aa04a', 'blade'],
  };
  const genusOf = (r) => ((r.latin || '').split(/[ '(]/)[0] || '').trim();

  /* ================= Daugiametės gėlės ================= */
  const perennial = (g, w, d, h, c, def, it) => {
    const r = recOf(it), sp = PER[genusOf(r)] || [0, '#e8b0c0', 0.9, '#5c8a3e', 'mound'], seed = hashStr(it.id || 'per'), R = rng(seed);
    const [kind, fc, fh, lc, typ] = sp, rad = Math.min(w, d) * 0.5, mh = h * (typ === 'hosta' ? 0.7 : typ === 'blade' ? 0.62 : 0.55);
    if (typ === 'blade') { G.clump(g, 0, 0, mh * 1.05, rad * 0.9, 34, lc, seed, null); G.clump(g, 0, 0, mh * 1.05, rad * 0.9, 20, lighten(lc, 0.1), seed + 3, 'high'); }
    else if (typ === 'hosta') {
      const fm = P.foliageMat(lc, false);
      for (let k = 0; k < 4; k++) P.cardCloud(g, 0, mh * (0.38 + k * 0.1), 0, rad * (1.0 - k * 0.12), mh * 0.35, rad * (1.0 - k * 0.12), 22, Math.max(0.26, rad * 0.55), fm, seed + k);
      P.cardCloud(g, 0, mh * 0.5, 0, rad * 0.95, mh * 0.4, rad * 0.95, 26, Math.max(0.26, rad * 0.5), P.cardMat(P.foliageTex(false), lighten(lc, 0.22), 'med', 'hos'), seed + 8);
    } else { // keli lapų kuokštai (ne vienas rutulys)
      const nl = typ === 'airy' ? 4 : 5, sz = Math.max(0.11, rad * 0.3);
      for (let i = 0; i < nl; i++) { const a = (i / nl) * Math.PI * 2 + R() * 0.8, l = rad * (0.42 + R() * 0.2); crown(g, Math.cos(a) * l, mh * (0.3 + R() * 0.12), Math.sin(a) * l, rad * 0.55, mh * 0.34, rad * 0.55, 34, sz, lc, seed + i * 5, false); }
      crown(g, 0, mh * 0.42, 0, rad * 0.5, mh * 0.4, rad * 0.5, 30, sz, lc, seed + 41, false);
    }
    // žiedai ant stiebų
    const n = cl(Math.round(rad * rad * (typ === 'airy' ? 70 : kind === 3 ? 26 : 90)), 8, 60), sz = kind === 3 ? 0.3 : kind === 2 ? 0.2 : 0.15 + rad * 0.05, list = [], st = [];
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * rad * 0.85, y = Math.max(mh * 0.85, h * fh * (0.7 + R() * 0.2)), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      list.push([x, y, z, sz * (0.8 + R() * 0.45), 0]); if (kind !== 3) st.push([x, y, z, 0.1, 0]);
    }
    if (kind === 3) { // smaigaliai auga iš kupsto – stiebas ne reikalingas (kortelė nuo y)
      list.forEach((q) => { q[1] = mh * 0.5 + R() * 0.1; q[3] = h * fh * 0.6 * (0.7 + R() * 0.4); });
      G.heads(g, list, 3, fc, null, seed + 5); G.heads(g, list.slice(0, Math.ceil(n * 0.5)).map((q) => [q[0] + 0.04, q[1], q[2] - 0.03, q[3] * 0.85, 0]), 3, lighten(fc, 0.06), 'med', seed + 6);
    } else {
      G.stemsAt(g, st.map((q) => [q[0], q[1] - 0.02, q[2], 0, 0.05]), lighten(lc, -0.1), null);
      G.heads(g, list, kind, fc, null, seed + 5);
      G.heads(g, list.slice(0, Math.ceil(n * 0.5)).map((q) => [q[0] + 0.06, q[1] - 0.12 - R() * 0.08, q[2] + 0.04, q[3] * 0.85, 0]), kind, lighten(fc, 0.08), 'med', seed + 6);
    }
  };

  /* ================= Dekoratyvinės žolės ================= */
  const GR = { Miscanthus: [1.0, '#b9a85a', 'plume', 0.55], Calamagrostis: [1.0, '#c9b26a', 'plume', 0.3], Panicum: [0.95, '#8aa05a', 'plume', 0.45], Pennisetum: [0.7, '#9ab060', 'plume', 0.4],
    Hakonechloa: [0.55, '#9fc050', 'arch', 0], Festuca: [0.3, '#7fa0b8', 'dome', 0], Deschampsia: [0.65, '#8fb25c', 'plume', 0.4], Carex: [0.5, '#4f7a3c', 'dome', 0] };
  const grass = (g, w, d, h, c, def, it) => {
    const r = recOf(it), sp = GR[genusOf(r)] || [0.8, '#8aa05a', 'plume', 0.4], seed = hashStr(it.id || 'gr'), rad = Math.min(w, d) * 0.5;
    const col = sp[1], blade = sp[0] * h;
    if (sp[2] === 'dome') { G.clump(g, 0, 0, blade, rad, 90, col, seed, null); G.clump(g, 0, 0, blade, rad, 50, lighten(col, 0.12), seed + 2, 'high'); return; }
    if (sp[2] === 'arch') { G.clump(g, 0, 0, blade, rad * 1.3, 70, col, seed, null); G.clump(g, 0, 0, blade * 0.9, rad * 1.3, 45, lighten(col, 0.16), seed + 3, 'med'); return; }
    G.clump(g, 0, 0, blade * 0.62, rad, 80, lighten(col, -0.18), seed, null); G.clump(g, 0, 0, blade * 0.62, rad, 40, lighten(col, -0.05), seed + 1, 'high');
    G.plumes(g, 0, 0, h * 0.82, rad, Math.round(cl(rad * rad * 90, 10, 34)), lighten(col, 0.06), seed + 2, null);
    G.plumes(g, 0, 0, h * 0.74, rad * 0.9, Math.round(cl(rad * rad * 40, 6, 18)), lighten(col, 0.2), seed + 7, 'med');
  };

  /* ================= Hortenzijos ================= */
  const hydrangea = (g, w, d, h, c, def, it) => {
    const r = recOf(it), seed = hashStr(it.id || 'hy'), R = rng(seed), arb = /arborescens/.test(r.latin || ''), rad = Math.min(w, d) * 0.5;
    const fc = arb ? '#f2f4e6' : /paniculata/.test(r.latin || '') ? '#f4eaf0' : '#a9b8ee';
    const tr = 0.012 + h * 0.008;
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + R(), l = rad * 0.55 * (0.5 + R() * 0.5); P.taperTube(g, [[Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02], [Math.cos(a) * l * 0.5, h * 0.45, Math.sin(a) * l * 0.5], [Math.cos(a) * l, h * 0.8, Math.sin(a) * l]], tr, tr * 0.5, bark(), 5, 8); }
    crown(g, 0, h * 0.5, 0, rad * 0.95, h * 0.5, rad * 0.95, 130, Math.max(0.2, h * 0.17), '#4f8a3e', seed, false);
    const list = [], n = cl(Math.round(rad * rad * 90), 18, 80), big = Math.max(0.24, h * 0.17);
    for (let i = 0; i < n; i++) { const u = R(), ph = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u) * rad * 0.95; list.push([Math.cos(ph) * rr, h * (0.52 + Math.abs(u) * 0.45), Math.sin(ph) * rr, big * (0.8 + R() * 0.5), 0]); }
    G.heads(g, list, 4, fc, null, seed + 3);
    G.heads(g, list.slice(0, Math.ceil(n * 0.55)).map((q) => [q[0] * 0.96, q[1] - 0.03, q[2] * 0.96, q[3] * 0.85, 0]), 4, lighten(fc, 0.08), 'med', seed + 4);
  };

  /* ================= Vijokliai (tinklelis / obeliskas) ================= */
  const CLM = { Clematis: [1, '#7a4fc0', '#4f7f3c'], Wisteria: [3, '#a58ae0', '#5a8a3e'], Rosa: [2, '#ec6f8e', '#4a7a38'], Hedera: [-1, '', '#2f5f34'], Parthenocissus: [-1, '', '#4f8a3a'], Vitis: [-1, '', '#5a8a38'],
    Actinidia: [-1, '', '#6a9a4a'], Hydrangea: [4, '#f2f0e6', '#4f8a3e'] };
  const climber = (g, w, d, h, c, def, it) => {
    const r = recOf(it), sp = CLM[genusOf(r)] || [-1, '', '#5a8a38'], seed = hashStr(it.id || 'cl'), R = rng(seed), vh = Math.min(h, 2.4), vw = Math.max(0.7, Math.min(w, 1.8));
    const wood = P.wood('#7a5a3c', 'pcl'), dk = P.wood('#5a4026', 'pcld');
    const px = vw / 2 - 0.03;
    for (const sx of [-1, 1]) { const pm = new T.Mesh(new T.BoxGeometry(0.06, vh + 0.1, 0.06), wood); pm.position.set(sx * px, vh / 2 - 0.05, 0); pm.castShadow = true; g.add(pm); }
    for (let k = 1; k <= 5; k++) { const bm = new T.Mesh(new T.BoxGeometry(vw - 0.04, 0.025, 0.025), dk); bm.position.set(0, vh * k / 5.6, 0); g.add(bm); }
    for (let k = -2; k <= 2; k++) { const bm = new T.Mesh(new T.BoxGeometry(0.02, vh, 0.02), dk); bm.position.set(k * vw / 5, vh / 2, 0.01); g.add(bm); }
    const lc = sp[2];
    // lapija: plokščias debesis ant tinklelio (z ≈ 0)
    crown(g, 0, vh * 0.55, 0.0, vw * 0.5, vh * 0.46, 0.05, 150, Math.max(0.13, vw * 0.1), lc, seed, false);
    if (sp[0] >= 0) {
      const list = []; for (let i = 0; i < 26; i++) list.push([(R() - 0.5) * vw * 0.9, vh * (0.25 + R() * 0.7), (R() - 0.5) * 0.14, sp[0] === 3 ? 0.36 : 0.15 + R() * 0.06, 0]);
      if (sp[0] === 3) list.forEach((q) => { q[1] = vh * (0.55 + R() * 0.4); }); // visterija: kabantys žiedynai
      G.heads(g, list, sp[0] === 3 ? 3 : sp[0], sp[1], null, seed + 4);
    }
  };

  /* ================= Vaismedžiai ================= */
  const FR = { Malus: ['#c8362c', 0.1, '#5f8a3a'], Pyrus: ['#cdd25a', 0.1, '#5f8a3a'], Prunus: ['#7a2f6a', 0.06, '#5a8a3a'], Juglans: ['', 0, '#5a8238'], Corylus: ['', 0, '#5a8a3a'] };
  const fruitTree = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'ft'), R = rng(seed), nm = (r.name || '');
    const fr = FR[gn] || ['', 0, '#5f8a3a'];
    let fcol = fr[0], fs = fr[1];
    if (gn === 'Malus') fcol = /Antonov|Auksin/i.test(nm) ? '#cfc84a' : fcol; if (gn === 'Prunus') { fcol = /cerasus/.test(r.latin) ? '#b21f2c' : /armeniaca|persica/.test(r.latin) ? '#f0a032' : '#6b2f78'; fs = /cerasus/.test(r.latin) ? 0.035 : 0.05; }
    const tr = cl(0.025 + h * 0.012, 0.04, 0.18), th = h * 0.36, rx = Math.max(0.5, w * 0.48), cy = h * 0.66;
    P.taperTube(g, [[0, 0, 0], [0.03 * h, th * 0.5, 0.01 * h], [-0.02 * h, th, 0.0]], tr, tr * 0.72, bark(), 9, 8);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + R() * 0.7, l = rx * (0.55 + R() * 0.3); P.taperTube(g, [[0, th * 0.9, 0], [Math.cos(a) * l * 0.4, th * 1.2, Math.sin(a) * l * 0.4], [Math.cos(a) * l * 0.8, cy + R() * 0.2, Math.sin(a) * l * 0.8]], tr * 0.5, tr * 0.18, bark(), 6, 8); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + R() * 0.5, l = rx * 0.5, cyy = cy + (R() - 0.5) * h * 0.08; crown(g, Math.cos(a) * l, cyy, Math.sin(a) * l, rx * 0.58, h * 0.2, rx * 0.58, 70, Math.max(0.22, rx * 0.22), fr[2], seed + i * 7, false); }
    crown(g, 0, cy + h * 0.1, 0, rx * 0.6, h * 0.16, rx * 0.6, 60, Math.max(0.22, rx * 0.22), fr[2], seed + 77, false);
    if (fcol && fs) {
      const fm = mat(fcol, { roughness: 0.4 }); // vaisiai – kietos sferos, d-furn sujungia pagal medžiagą
      const n = Math.round(cl(rx * 14, 10, 34));
      for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, rr = rx * (0.55 + R() * 0.4); const m = SPH(g, fm, Math.cos(a) * rr, cy - R() * h * 0.12, Math.sin(a) * rr, fs, 1, 1, 1); m.castShadow = false; }
    }
  };

  /* ================= Žydintys krūmai ================= */
  const FL = { Syringa: [3, '#b49ad8'], Philadelphus: [0, '#f6f2e6'], Spiraea: [4, '#f4ecee'], Viburnum: [4, '#f2f4ea'], Rosa: [2, '#e4607e'], Rhododendron: [4, '#d46aa8'], Buddleja: [3, '#8a62c0'], Deutzia: [4, '#f6e8ee'],
    Forsythia: [0, '#f2d41c'], Kerria: [0, '#f0c21c'], Potentilla: [0, '#f4d83a'], Chaenomeles: [1, '#e0502a'], Weigela: [1, '#e870a0'] };
  /** Dekoratyviniai krūmai: lapų spalva, žiedų (kind,spalva) arba be žiedų, stiebų spalva. */
  const FOL = { Berberis: ['#7a2f46', null, null], Cotinus: ['#6f3a58', [4, '#c9a0b8'], null], Physocarpus: ['#5a2a3a', [4, '#f3e6e8'], null], Cornus: ['#9bb07c', null, '#b3262a'], Sambucus: ['#4a3552', [4, '#f2eedc'], null],
    Ligustrum: ['#3f7a3a', null, null], Pieris: ['#3a7040', [4, '#f5f2ea'], null], Kalmia: ['#3a7040', [4, '#e8a0b8'], null], Mahonia: ['#2f6038', [3, '#f0d030'], null] };
  const flowering = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'fl'), R = rng(seed), sp = FL[gn] || [4, '#e8b0c0'], rad = Math.min(w, d) * 0.5, jap = /japonica/.test(r.latin || '');
    const col = /Spiraea japonica/.test(r.latin || '') ? '#d96a98' : sp[1];
    const tr = 0.012 + h * 0.007, arch = gn === 'Forsythia' || gn === 'Buddleja' || gn === 'Weigela';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + R(), l = rad * (0.5 + R() * 0.5) * (arch ? 1.2 : 0.8); P.taperTube(g, [[Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02], [Math.cos(a) * l * 0.4, h * 0.55, Math.sin(a) * l * 0.4], [Math.cos(a) * l, h * (arch ? 0.8 : 0.95), Math.sin(a) * l]], tr, tr * 0.4, bark(), 5, 8); }
    const lc = FOL[gn] ? FOL[gn][0] : gn === 'Forsythia' ? '#6c9a40' : '#4f8038';
    if (FOL[gn] && FOL[gn][2]) { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + R(), l = rad * 0.5; P.taperTube(g, [[Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02], [Math.cos(a) * l * 0.5, h * 0.6, Math.sin(a) * l * 0.5], [Math.cos(a) * l, h * 0.9, Math.sin(a) * l]], tr, tr * 0.4, mat(FOL[gn][2], { roughness: 0.6 }), 5, 8); } } // spalvoti stiebai (Cornus)
    crown(g, 0, h * 0.52, 0, rad * 1.0, h * 0.48, rad * 1.0, 120, Math.max(0.16, h * 0.14), lc, seed, false);
    const n = cl(Math.round(rad * rad * 120), 20, 90), list = [], sz = sp[0] === 3 ? cl(h * 0.12, 0.28, 0.45) : sp[0] === 4 ? Math.max(0.14, h * 0.1) : Math.max(0.1, h * 0.065);
    for (let i = 0; i < n; i++) { const u = R(), ph = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u) * rad * 1.02; list.push([Math.cos(ph) * rr, h * (0.4 + Math.abs(u) * 0.58), Math.sin(ph) * rr, sz * (0.75 + R() * 0.5), 0]); }
    const fk = FOL[gn] ? FOL[gn][1] : [sp[0], col];
    if (fk) { G.heads(g, list, fk[0], fk[1], null, seed + 3);
      G.heads(g, list.slice(0, Math.ceil(n * 0.5)).map((q) => [q[0] * 0.95, q[1] - 0.04, q[2] * 0.95, q[3] * 0.9, 0]), fk[0], lighten(fk[1], 0.08), 'med', seed + 4); }
  };

  /* ================= Visžaliai krūmai (buksmedis – genėtas kupolas; rododendras ir kt. – lakštiniai kupstai) ================= */
  const evergreen = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'ev'), rad = Math.min(w, d) * 0.5, col = gn === 'Buxus' ? '#2f6a38' : gn === 'Rhododendron' ? '#2f6a3a' : '#35703c';
    if (gn === 'Buxus') { // genėtas kupolas: tankūs smulkūs lapeliai, lygus siluetas
      core(g, '#27552e', rad * 0.92, h * 0.46, h * 0.46);
      P.cardCloud(g, 0, h * 0.46, 0, rad, h * 0.46, rad, 160, Math.max(0.07, rad * 0.14), P.foliageMat(col, false), seed);
      P.cardCloud(g, 0, h * 0.5, 0, rad, h * 0.44, rad, 100, Math.max(0.07, rad * 0.14), P.cardMat(P.foliageTex(false), '#4f8a52', 'med', 'bux'), seed + 3);
      return;
    }
    crown(g, 0, h * 0.45, 0, rad, h * 0.45, rad, 110, Math.max(0.18, h * 0.2), col, seed, false);
    if (gn === 'Rhododendron') { const R = rng(seed + 5), list = []; for (let i = 0; i < 26; i++) { const u = R(), ph = R() * 6.28, rr = Math.sqrt(1 - u * u) * rad; list.push([Math.cos(ph) * rr, h * (0.45 + u * 0.5), Math.sin(ph) * rr, Math.max(0.16, h * 0.14), 0]); } G.heads(g, list, 4, '#d46aa8', null, seed + 6); }
  };

  /* ================= Lapuočiai medžiai (pagal gentį: ąžuolas, klevas, liepa, beržas, bukas, ginkmedis, kaštonas, magnolija, šermukšnis …) ================= */
  const TB = { Quercus: { cr: '#4a7a34', shape: 'wide', lobes: 7, base: 0.4, tr: '#5a4a3a', th: 1.5 }, Acer: { cr: '#4f8a38', shape: 'dome', lobes: 6, base: 0.42, tr: '#6a5a4a', th: 1.0 },
    Tilia: { cr: '#4f8a3c', shape: 'oval', lobes: 6, base: 0.34, tr: '#5a4a3a', th: 1.0 }, Betula: { cr: '#86b552', shape: 'oval', lobes: 5, base: 0.4, tr: '#eeeae0', th: 0.55, birch: true },
    Fagus: { cr: '#3f7a34', shape: 'wide', lobes: 7, base: 0.34, tr: '#8a8378', th: 1.2 }, Ginkgo: { cr: '#9bc24a', shape: 'cone', lobes: 5, base: 0.3, tr: '#6a5a48', th: 0.8 },
    Aesculus: { cr: '#3f7a30', shape: 'dome', lobes: 7, base: 0.34, tr: '#5a4a3a', th: 1.2, flower: [3, '#f4eee8', 0.32] }, Magnolia: { cr: '#5a8a3e', shape: 'oval', lobes: 4, base: 0.2, tr: '#7a6a5a', th: 0.6, flower: [0, '#f8f4f2', 0.2] },
    Sorbus: { cr: '#5a8a3e', shape: 'oval', lobes: 5, base: 0.38, tr: '#6a5a4a', th: 0.8, fruit: ['#d8402a', 0.035] }, Liriodendron: { cr: '#5a9a3a', shape: 'column', lobes: 5, base: 0.3, tr: '#6a5a48', th: 1.0 },
    Prunus: { cr: '#4f8a3c', shape: 'oval', lobes: 5, base: 0.36, tr: '#4a3a30', th: 0.8, flower: [3, '#f6f0f0', 0.22] }, Cercidiphyllum: { cr: '#7aa646', shape: 'dome', lobes: 5, base: 0.3, tr: '#6a5a4a', th: 0.8 },
    Morus: { cr: '#6a9a40', shape: 'dome', lobes: 5, base: 0.38, tr: '#6a5a48', th: 0.9 }, Ulmus: { cr: '#4f8038', shape: 'wide', lobes: 6, base: 0.4, tr: '#5a4a3a', th: 1.0 } };
  const broadTree = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), sp = Object.assign({}, TB[gn] || TB.Acer), seed = hashStr(it.id || 'bt'), R = rng(seed);
    if (/palmatum/.test(r.latin || '')) Object.assign(sp, { cr: '#8f2f2c', shape: 'tiers', lobes: 5, base: 0.28 });
    const trh = h * sp.base * (sp.birch ? 1.25 : 1.1), tr = cl(0.03 + h * 0.011 * sp.th, 0.04, 0.35), rx = Math.max(0.7, w * 0.5), crH = h - trh * 0.8, cy = trh + crH * 0.46;
    const bk = mat(sp.tr, { roughness: sp.birch ? 0.7 : 0.95 });
    P.taperTube(g, [[0, 0, 0], [0.02 * h * (R() - 0.5), trh * 0.5, 0.02 * h * (R() - 0.5)], [0, trh, 0]], tr, tr * 0.6, bk, 9, 8);
    if (sp.birch) for (let i = 0; i < 9; i++) { const a = R() * 6.28, ry = R() * trh * 0.9; const mk = new T.Mesh(new T.BoxGeometry(tr * 0.9, 0.025, 0.02), mat('#2a2a28', { roughness: 0.8 })); mk.position.set(Math.cos(a) * tr * 0.7, ry, Math.sin(a) * tr * 0.7); mk.rotation.y = -a; g.add(mk); }
    const nb = sp.lobes, big = sp.shape === 'wide' ? 0.62 : sp.shape === 'column' ? 0.4 : 0.5;
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2 + R() * 0.5, lr = sp.shape === 'column' ? rx * 0.25 : rx * (0.45 + R() * 0.15), lcy = sp.shape === 'tiers' ? trh + (i / nb) * crH * 0.7 : cy + (R() - 0.5) * crH * 0.3 + (sp.shape === 'cone' ? (0.4 - i / nb) * crH * 0.3 : 0);
      P.taperTube(g, [[0, trh * 0.9, 0], [Math.cos(a) * lr * 0.4, trh + crH * 0.2, Math.sin(a) * lr * 0.4], [Math.cos(a) * lr * 0.8, lcy - crH * 0.1, Math.sin(a) * lr * 0.8]], tr * 0.45, tr * 0.15, bk, 6, 8);
      crown(g, Math.cos(a) * lr, lcy, Math.sin(a) * lr, rx * big, crH * (sp.shape === 'tiers' ? 0.16 : sp.shape === 'column' ? 0.26 : 0.27), rx * big, sp.birch ? 55 : 70, Math.max(0.22, rx * 0.2), sp.cr, seed + i * 7, false);
    }
    crown(g, 0, cy + crH * 0.14, 0, rx * big * 0.95, crH * 0.2, rx * big * 0.95, 55, Math.max(0.22, rx * 0.2), sp.cr, seed + 99, false);
    if (sp.flower) { const list = [], n = Math.round(cl(rx * 14, 10, 40)); for (let i = 0; i < n; i++) { const u = R(), ph = R() * 6.28, rr = Math.sqrt(1 - u * u) * rx * 0.85; list.push([Math.cos(ph) * rr, cy + (R() - 0.2) * crH * 0.4 + crH * 0.15, Math.sin(ph) * rr, sp.flower[2], 0]); } G.heads(g, list, sp.flower[0], sp.flower[1], null, seed + 5); }
    if (sp.fruit) { const fm = mat(sp.fruit[0], { roughness: 0.4 }); for (let i = 0; i < 24; i++) { const a = R() * 6.28, rr = rx * (0.4 + R() * 0.5); SPH(g, fm, Math.cos(a) * rr, cy - R() * crH * 0.15, Math.sin(a) * rr, sp.fruit[1]).castShadow = false; } }
  };
  /* ================= Spygliuočiai medžiai: eglė / kėnis – pakopinis kūgis; pušis – plika liemens dalis ir plokščia laja ================= */
  const coniferTree = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'ct'), R = rng(seed), rx = Math.max(0.6, w * 0.5), blue = /pungens/.test(r.latin || ''), col = blue ? '#4f7f8a' : gn === 'Abies' ? '#2f6a44' : gn === 'Pinus' ? '#3f6a3a' : '#2c6038';
    const tr = cl(0.03 + h * 0.01, 0.04, 0.3), bk = mat('#5a4636', { roughness: 0.95 });
    if (gn === 'Pinus') {
      const th = h * 0.55; P.taperTube(g, [[0, 0, 0], [0.02 * h, th * 0.5, 0], [-0.01 * h, th, 0.01 * h]], tr, tr * 0.6, mat('#7a5a40', { roughness: 0.9 }), 9, 8);
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + R(), cyy = th + (i / 4) * h * 0.4; core(g, '#2f5a30', rx * 0.28, h * 0.035, cyy); crown(g, Math.cos(a) * rx * 0.3, cyy, Math.sin(a) * rx * 0.3, rx * 0.7 * (1 - i * 0.12), h * 0.055, rx * 0.7 * (1 - i * 0.12), 55, Math.max(0.2, rx * 0.16), col, seed + i * 3, true); }
      return;
    }
    cyl(g, bk, 0, 0, 0, tr, h * 0.12, 8);
    const tiersN = Math.min(12, Math.max(6, Math.round(h * 1.4)));
    for (let i = 0; i < tiersN; i++) { const f = i / (tiersN - 1), ry = h * (0.1 + f * 0.86), rr = rx * (1 - f * 0.93) * (1 + R() * 0.08);
      core(g, '#25502c', rr * 0.55, h * 0.018, ry - h * 0.005);
      P.cardCloud(g, 0, ry, 0, rr, h * 0.045, rr, Math.round(30 + 30 * (1 - f)), Math.max(0.18, rr * 0.28), P.foliageMat(col, true), seed + i * 5); }
    P.cardCloud(g, 0, h * 0.97, 0, rx * 0.06, h * 0.04, rx * 0.06, 12, 0.16, P.foliageMat(col, true), seed + 77);
  };
  const columnShrub = (g, w, d, h, c, def, it) => { // tujos / kukmedžiai gyvatvorei – kolona
    const r = recOf(it), seed = hashStr(it.id || 'cs'), rx = Math.max(0.25, Math.min(w, d) * 0.5), col = /Taxus/.test(r.latin || '') ? '#264f2c' : '#2f6a38';
    core(g, '#24502c', rx * 0.7, h * 0.46, h * 0.46); P.cardCloud(g, 0, h * 0.5, 0, rx, h * 0.48, rx, 150, Math.max(0.12, rx * 0.35), P.foliageMat(col, true), seed); P.cardCloud(g, 0, h * 0.55, 0, rx * 1.02, h * 0.42, rx * 1.02, 70, Math.max(0.12, rx * 0.3), P.cardMat(P.foliageTex(true), lighten(col, 0.18), 'med', 'col'), seed + 3);
  };

  /* ================= Uogakrūmiai ================= */
  const BER = { Vaccinium: ['#3a4f8a', 0.012], Ribes: ['#b21f2c', 0.012], Aronia: ['#2c1f3a', 0.011], Rubus: ['#a82a3c', 0.014], Lonicera: ['#3a4a8a', 0.012] };
  const berry = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'be'), R = rng(seed), rad = Math.min(w, d) * 0.5, bs = BER[gn] || ['#8a2a3a', 0.012];
    let bc = bs[0]; if (/nigrum/.test(r.latin || '')) bc = '#20182c'; if (/uva-crispa/.test(r.latin || '')) bc = '#b6c25a'; if (/fruticosus/.test(r.latin || '')) bc = '#2a1a34';
    const tr = 0.01 + h * 0.005, cane = gn === 'Rubus';
    for (let i = 0; i < (cane ? 9 : 7); i++) { const a = (i / 8) * Math.PI * 2 + R(), l = rad * (0.35 + R() * 0.6); P.taperTube(g, [[Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03], [Math.cos(a) * l * 0.3, h * 0.5, Math.sin(a) * l * 0.3], [Math.cos(a) * l * (cane ? 0.9 : 0.6), h * (0.8 + R() * 0.2), Math.sin(a) * l * (cane ? 0.9 : 0.6)]], tr, tr * 0.4, bark(), 5, 8); }
    crown(g, 0, h * 0.55, 0, rad * 0.95, h * 0.45, rad * 0.95, 110, Math.max(0.16, h * 0.14), '#548a3a', seed, false);
    const fm = mat(bc, { roughness: 0.3 });
    for (let i = 0; i < 26; i++) { const u = R() * 2 - 1, ph = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u) * rad * (0.6 + R() * 0.4); const m = SPH(g, fm, Math.cos(ph) * rr, h * (0.55 + u * 0.38), Math.sin(ph) * rr, bs[1], 1, 1, 1); m.castShadow = false; }
  };

  /* ================= Dengiamieji ================= */
  const ground = (g, w, d, h, c, def, it) => {
    const r = recOf(it), gn = genusOf(r), seed = hashStr(it.id || 'gc'), rad = Math.min(w, d) * 0.5, hh = Math.max(0.06, Math.min(h, 0.4));
    const col = gn === 'Thymus' ? '#6a8a58' : gn === 'Ajuga' ? '#5a3a58' : gn === 'Euonymus' ? '#8aa05a' : '#4f8a42';
    const fc = gn === 'Vinca' ? '#6a7ad8' : gn === 'Thymus' ? '#e0a0d0' : gn === 'Ajuga' ? '#6a6ad0' : '';
    P.cardCloud(g, 0, hh * 0.45, 0, rad * 1.05, hh * 0.5, rad * 1.05, 80, Math.max(0.1, rad * 0.28), P.foliageMat(col, gn === 'Thymus'), seed);
    P.cardCloud(g, 0, hh * 0.55, 0, rad, hh * 0.45, rad, 50, Math.max(0.1, rad * 0.25), P.cardMat(P.foliageTex(false), lighten(col, 0.16), 'med', 'gcm'), seed + 3);
    if (fc) { const R = rng(seed + 9), list = []; for (let i = 0; i < 22; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * rad * 0.95; list.push([Math.cos(a) * rr, hh * 0.9, Math.sin(a) * rr, 0.08, 0]); } G.heads(g, list, 1, fc, null, seed + 4); }
  };

  /* ================= Kadagiai / spygliuočiai krūmai ================= */
  /** Tamsus plokščias „šerdies“ kupolas po kortelėmis (užpildo plyšius, bet nematomas – po lapais). */
  const core = (g, col, rx, ry, y) => { const me = new T.Mesh(new T.SphereGeometry(1, 12, 7), mat(col, { roughness: 1 })); me.scale.set(rx, ry, rx); me.position.y = y; me.castShadow = true; g.add(me); };
  const juniper = (g, w, d, h, c, def, it) => {
    const r = recOf(it), seed = hashStr(it.id || 'ju'), R = rng(seed), lat = r.latin || '', rad = Math.min(w, d) * 0.5;
    const col = /squamata/.test(lat) ? '#5f8a9a' : /horizontalis/.test(lat) ? '#6a8a6a' : '#3f6a46', fm = P.foliageMat(col, true);
    if (/Pinus mugo/.test(lat)) { // kalninė pušis: sluoksniuotas plokščias kupolas su šviesiais jaunais ūgliais
      const mc = '#3c6a3a', mm = P.foliageMat(mc, true), hh = Math.max(0.4, h);
      core(g, '#2f5030', rad * 0.5, hh * 0.22, hh * 0.3);
      for (let k = 0; k < 4; k++) P.cardCloud(g, (R() - 0.5) * 0.1, hh * (0.2 + k * 0.2), (R() - 0.5) * 0.1, rad * (1.0 - k * 0.2), hh * 0.17, rad * (1.0 - k * 0.2), 150, Math.max(0.24, rad * 0.3), mm, seed + k);
      P.cardCloud(g, 0, hh * 0.5, 0, rad * 0.8, hh * 0.4, rad * 0.8, 60, 0.18, P.cardMat(P.foliageTex(true), '#9cc060', 'med', 'mugo'), seed + 9); return;
    }
    if (/horizontalis|squamata|sabina/.test(lat)) { // žemai plintantys šakų šluotos
      const hh = Math.max(0.2, h);
      core(g, '#2f5030', rad * 0.4, hh * 0.18, hh * 0.25);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + R() * 0.4, L = rad * (0.6 + R() * 0.4); P.cardCloud(g, Math.cos(a) * L * 0.5, hh * 0.35, Math.sin(a) * L * 0.5, L * 0.55, hh * 0.35, L * 0.4, 46, 0.2, fm, seed + i); }
      P.cardCloud(g, 0, hh * 0.45, 0, rad * 0.55, hh * 0.45, rad * 0.55, 40, 0.2, P.cardMat(P.foliageTex(true), lighten(col, 0.15), 'med', 'jun'), seed + 9);
    } else { // kolonėlė
      const rx = Math.max(0.12, rad * 0.55);
      P.cardCloud(g, 0, h * 0.5, 0, rx, h * 0.5, rx, 150, 0.22, fm, seed); P.cardCloud(g, 0, h * 0.55, 0, rx * 1.02, h * 0.45, rx * 1.02, 90, 0.2, P.cardMat(P.foliageTex(true), lighten(col, 0.14), 'med', 'jun'), seed + 4);
    }
  };

  /* ================= Japoninė pušis (niwaki) ================= */
  const nPine = (g, w, d, h, c, def, it) => { const s = cl(h / 1.7, 0.5, 6), seed = hashStr(it.id || 'jp') % 97 + 3; G.niwaki(g, 0, 0, s, 0, '#355c34', seed); };

  /* ================= registracija ================= */
  const FX = { 'bush-perennial': perennial, 'bush-grass': grass, 'bush-hydrangea': hydrangea, 'bush-climber': climber, 'tree-fruit': fruitTree, 'bush-flowering': flowering, 'bush-berry': berry, 'bush-ground': ground, 'bush-juniper': juniper, 'bush-evergreen': evergreen, 'tree-broad': broadTree, 'tree-conifer': coniferTree, 'bush-column': columnShrub, 'tree-japan-pine': nPine };
  N.FURN_EXT = N.FURN_EXT || {};
  Object.keys(FX).forEach((k) => { N.FURN_EXT[k] = (g, w, d, h, col, def, it) => FX[k](g, w, d, h, col, def, it || {}); });

  const SYMM = { 'bush-perennial': 'plant', 'bush-grass': 'plant', 'bush-hydrangea': 'bush', 'bush-climber': 'plant', 'tree-fruit': 'tree', 'bush-flowering': 'bush', 'bush-berry': 'bush', 'bush-ground': 'plant', 'bush-juniper': 'bush', 'bush-evergreen': 'bush', 'tree-broad': 'tree', 'tree-conifer': 'conifer', 'bush-column': 'conifer', 'tree-japan-pine': 'tree' };
  const formOf = (r) => {
    const grp = r.group || '', lat = r.latin || '';
    if (/Pinus (thunbergii|parviflora)/.test(lat)) return 'tree-japan-pine';
    if (/^Lapuotis medis$/i.test(grp)) return 'tree-broad';
    if (/^Spygliuotis medis/i.test(grp)) return 'tree-conifer';
    if (/^Spygliuotis gyvatvorei/i.test(grp)) return 'bush-column';
    if (/Hydrangea (paniculata|arborescens|macrophylla)/.test(lat)) return 'bush-hydrangea';
    if (/Hydrangea petiolaris/.test(lat) || /^Vijoklis/i.test(grp)) return 'bush-climber';
    if (/^Dekoratyvinė žolė/i.test(grp)) return 'bush-grass';
    if (/^Daugiametė/i.test(grp)) return 'bush-perennial';
    if (/^Vaismedis/i.test(grp) && !/Juglans|Corylus/.test(lat)) return 'tree-fruit';
    if (/^Žydintis krūmas/i.test(grp) || /^Dekoratyvinis krūmas/i.test(grp)) return 'bush-flowering';
    if (/^Visžalis krūmas/i.test(grp)) return /Buxus|Rhododendron/.test(lat) ? 'bush-evergreen' : 'bush-flowering';
    if (/^Uogakrūmis/i.test(grp)) return 'bush-berry';
    if (/^Dengiamasis/i.test(grp)) return 'bush-ground';
    if (/^Spygliuotis krūmas/i.test(grp) && /Juniperus|Pinus mugo/.test(lat)) return 'bush-juniper';
    return null;
  };
  /** Perrašo augalų katalogo modelius pagal grupę (kviečiama po site-prices.js). Grąžina pakeistų skaičių. */
  const remap = () => {
    const L = window.SHEET_PLANTS; let n = 0; if (!Array.isArray(L) || !N.ITEMS) return 0;
    L.forEach((r) => { const it = r && N.ITEMS[r.id]; if (!it) return; const f = formOf(r); if (f && FX[f]) { if (it.model !== f) { it.model = f; it.sym = SYMM[f]; } n++; } });
    return n;
  };
  SK.plantForms = { FX, formOf, remap, count: 0 };
  const run = () => { try { SK.plantForms.count = remap(); } catch (e) { /* augalų lapas dar neįkeltas */ } };
  run();
  if (typeof document !== 'undefined') { document.addEventListener('DOMContentLoaded', run); window.addEventListener('load', run); }
})();
