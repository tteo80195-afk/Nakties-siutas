/* ================= GRAFIKA-L 4: kaimynų namai ir gatvės detalės (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Po kiekvieno N.View3D.rebuild i-env.js kaimynų tūriai („env-neighbors“ – dėžės su plokščiais langais)
 * pakeičiami namais toje pačioje vietoje (ta pati vietų seka kaip i-env.js buildNeighbours; jei i-env pateikia view.env.houses – naudojamas jis):
 *  – cokolis, sienos, langai su rėmais, stiklu (atspindžiai), palangėmis ir (Vid./Aukšta) skaidymu, lauko durys su stogeliu ir laipteliu,
 *    garažo vartai su segmentais, stogas su storiu (vėjalentės, pakalimas), kraigo juosta, kaminas su gaubtu, (Vid./Aukšta) latakai ir lietvamzdžiai;
 *  – gatvė: šviestuvai (lenktas gembinis stulpas, šviečiantis gaubtas naktį) vietoj dėžinių, keli pastatyti automobiliai, kelio ženklai,
 *    pašto dėžutė prie vartų, šiukšlių konteineriai.
 * Viskas sujungta pagal medžiagą (vienas tinklas medžiagai) – ~14 piešimo kvietimų visiems kaimynams ir gatvės detalėms; automobiliai – InstancedMesh.
 * Išjungti: N.GL_KAIMYNAI_OFF = true (tada lieka i-env.js tūriai). */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const M = (cm) => cm / 100, UP = [0, 1, 0];
  const WALLS = ['#e8dfcf', '#d3d9db', '#d9c9b0', '#bcc7b4', '#ebe6de', '#a79c90', '#f0ebe0'];
  const ROOFS = [['#7a3f31', 'rooftile'], ['#4a4d52', 'seam'], ['#5b4a42', 'rooftile'], ['#6b6e72', 'rooftile']];
  const ground = (p, x, y) => { try { const g = N.Terrain.ground(p, x, y); return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const SPC = { azuolas: '#678f45', berzas: '#86a84f', obelis: '#6f9a45', egle: '#4b8a5c', pusis: '#557a4e', krumas: '#6f9448', gyvatvore: '#4f7d3c' };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const PM = new Map();
  const plain = (col, o) => {
    const k = col + JSON.stringify(o || {});
    if (!PM.has(k)) {
      const oo = Object.assign({}, o || {}), off = oo.off; delete oo.off;
      const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.8, metalness: 0 }, oo));
      if (off) { m.polygonOffset = true; m.polygonOffsetFactor = off[0]; m.polygonOffsetUnits = off[1]; }
      m.userData.cached = true; PM.set(k, m);
    }
    return PM.get(k);
  };
  const tm = (m, fb) => { try { return N._matOf ? N._matOf(m, { overlay: false }) : plain(fb); } catch (e) { return plain(fb); } };

  /** Šviečiančių langų medžiaga: emisija dauginama iš viršūnių spalvos (kiekvienas langas – savo atspalvis, vienas kvietimas). */
  function litMat(k, em) {
    const key = 'litmat-' + k;
    if (!PM.has(key)) {
      const m = new T.MeshStandardMaterial({ color: new T.Color('#26323a'), roughness: 0.05, metalness: 0.7, emissive: new T.Color(em), emissiveIntensity: 0, vertexColors: k === 'lit' });
      m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
      if (k === 'lit') {
        // lango gylis: viršuje šviesiau (lubų šviestuvas), apačioje tamsiau (baldai, palangė); uv – metrais nuo palangės
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = 'varying vec2 vWinUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWinUv = uv;');
          sh.fragmentShader = 'varying vec2 vWinUv;\n' + sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined( USE_COLOR )\n totalEmissiveRadiance *= vColor.rgb * (0.55 + 0.5 * smoothstep(0.0, 1.1, vWinUv.y));\n#endif');
        };
        m.customProgramCacheKey = () => 'gl-lit-win';
      }
      m.userData.cached = true; PM.set(key, m);
    }
    return PM.get(key);
  }
  /* ---------- kaupiklis ---------- */
  function Acc(colored) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = colored ? [] : null; this.cur = [1, 1, 1]; }
  /** Atspalvinta nuoroda į bendrą (spalvotą) kaupiklį – kelios „medžiagos“ vienu tinklu ir vienu piešimo kvietimu (našumo biudžetas). */
  const tint = (base, hex) => { const c = new T.Color(hex), cc = [c.r, c.g, c.b]; return { quad: (...a) => { base.cur = cc; base.quad(...a); }, tri: (...a) => { base.cur = cc; base.tri(...a); } }; };
  Acc.prototype.quad = function (a, b, c, d, n) {
    const o = this.pos.length / 3;
    [a, b, c, d].forEach((v) => { this.pos.push(v[0], v[1], v[2]); this.uv.push(v[3] || 0, v[4] || 0); this.nor.push(n[0], n[1], n[2]); if (this.col) this.col.push(this.cur[0], this.cur[1], this.cur[2]); });
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  };
  Acc.prototype.tri = function (a, b, c, n) {
    const o = this.pos.length / 3;
    [a, b, c].forEach((v) => { this.pos.push(v[0], v[1], v[2]); this.uv.push(v[3] || 0, v[4] || 0); this.nor.push(n[0], n[1], n[2]); if (this.col) this.col.push(this.cur[0], this.cur[1], this.cur[2]); });
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) this.idx.push(o, o + 1, o + 2); else this.idx.push(o, o + 2, o + 1);
  };
  Acc.prototype.geo = function () {
    if (!this.idx.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.uv), 2));
    if (this.col) g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.pos.length / 3 > 65000 ? new T.Uint32BufferAttribute(this.idx, 1) : new T.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  };
  /** Dėžė rėme: a – plano taškas (cm), u, nn – plano vienetiniai vektoriai; s0..s1 išilgai u, o0..o1 išilgai nn (cm), y0..y1 (m). */
  function obox(acc, a, u, nn, s0, s1, o0, o1, y0, y1, faces) {
    const Pp = (s, o, y) => [M(a[0] + u[0] * s + nn[0] * o), y, M(a[1] + u[1] * s + nn[1] * o)];
    const q = (p0, p1, p2, p3, n, uv) => acc.quad(p0.concat(uv[0]), p1.concat(uv[1]), p2.concat(uv[2]), p3.concat(uv[3]), n);
    const nU = [u[0], 0, u[1]], nN = [nn[0], 0, nn[1]], L = (s1 - s0) / 100, W = (o1 - o0) / 100, H = y1 - y0, f = faces || 'nNuUtb';
    if (f.includes('n')) q(Pp(s0, o1, y0), Pp(s1, o1, y0), Pp(s1, o1, y1), Pp(s0, o1, y1), nN, [[0, 0], [L, 0], [L, H], [0, H]]);
    if (f.includes('N')) q(Pp(s0, o0, y0), Pp(s1, o0, y0), Pp(s1, o0, y1), Pp(s0, o0, y1), [-nN[0], 0, -nN[2]], [[0, 0], [L, 0], [L, H], [0, H]]);
    if (f.includes('u')) q(Pp(s1, o0, y0), Pp(s1, o1, y0), Pp(s1, o1, y1), Pp(s1, o0, y1), nU, [[0, 0], [W, 0], [W, H], [0, H]]);
    if (f.includes('U')) q(Pp(s0, o0, y0), Pp(s0, o1, y0), Pp(s0, o1, y1), Pp(s0, o0, y1), [-nU[0], 0, -nU[2]], [[0, 0], [W, 0], [W, H], [0, H]]);
    if (f.includes('t')) q(Pp(s0, o0, y1), Pp(s1, o0, y1), Pp(s1, o1, y1), Pp(s0, o1, y1), UP, [[0, 0], [L, 0], [L, W], [0, W]]);
    if (f.includes('b')) q(Pp(s0, o0, y0), Pp(s1, o0, y0), Pp(s1, o1, y0), Pp(s0, o1, y0), [0, -1, 0], [[0, 0], [L, 0], [L, W], [0, W]]);
  }

  /* ---------- kaimynų vietos (kaip i-env.js buildNeighbours – ta pati rnd seka) ---------- */
  function ctxOf(p) {
    const F = N.Terrain.streetFrame(p); if (!F) return null;
    const poly = N.sitePolygon(p);
    let tmin = 1e9, tmax = -1e9, dmin = 0;
    poly.forEach((q) => { const t = (q[0] - F.o[0]) * F.u[0] + (q[1] - F.o[1]) * F.u[1], d = (q[0] - F.o[0]) * F.n[0] + (q[1] - F.o[1]) * F.n[1]; tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); dmin = Math.min(dmin, d); });
    const S = N.Terrain.siteOf(p);
    return { p, F, tmin, tmax, depth: -dmin, S, at: (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d] };
  }
  function houses(c) {
    const { F } = c, rnd = rng(Math.round(c.S.w * 7 + c.S.d * 13 + c.tmin)), list = [];
    const gap = () => 700 + rnd() * 400, sideT = (side) => (side < 0 ? c.tmin - gap() : c.tmax + gap()), dep = c.depth;
    const mk = (tc, dc, face, near2) => {
      const w = 900 + Math.round(rnd() * 500), d = 800 + Math.round(rnd() * 250), floors = rnd() < 0.35 ? 2 : 1, hip = rnd() < 0.35;
      list.push({ tc, dc, w, d, floors, hip, face, wi: Math.floor(rnd() * WALLS.length), ri: Math.floor(rnd() * ROOFS.length), gar: rnd() < 0.5, near: near2 });
    };
    [-1, 1].forEach((sd) => {
      const t0 = sideT(sd), tc = t0 + sd * 500;
      mk(tc, -Math.min(dep * 0.4, 1500) - 450, 1, true);
      if (dep > 3200) mk(sd < 0 ? c.tmin - gap() - 700 : c.tmax + gap() + 700, -dep + 800 + rnd() * 400, 1, false);
    });
    mk((c.tmin + c.tmax) / 2 + (rnd() - 0.5) * 600, -dep - 1400 - rnd() * 600, 1, false);
    mk(F.tg - 1700 - rnd() * 500, 1140 + 1700, -1, true);
    mk(F.tg + 1500 + rnd() * 700, 1140 + 1800 + rnd() * 400, -1, true);
    mk(F.tg - 5200 - rnd() * 800, 1140 + 1700, -1, false);
    mk(F.tg + 5000 + rnd() * 800, 1140 + 1700, -1, false);
    return list;
  }

  /* ---------- namas ---------- */
  function house(c, h, A, lv) {
    const { p, F } = c, u = F.u, n = F.n, C0 = c.at(h.tc, h.dc), gc = ground(p, C0[0], C0[1]);
    const y0 = M(gc) - 0.25, wallH = h.floors === 2 ? 5.4 : 2.9, y1 = y0 + wallH, W = h.w, Dd = h.d, det = lv !== 'low';
    const at = (s, od) => [C0[0] + u[0] * s + n[0] * od, C0[1] + u[1] * s + n[1] * od];
    // įvairovė (deterministiškai pagal vietą): fasadas, modernus plokščiastogis, saulės moduliai, balkonas, įvažiavimas
    const hs = (k) => { const v = Math.sin(h.tc * 0.0173 + h.dc * 0.0291 + k * 7.31) * 43758.5453; return v - Math.floor(v); };
    const mod = hs(1) < 0.28, mans = !mod && !h.hip && h.floors === 1 && hs(12) < 0.5; // stiliai: klasikinis / modernus / mansardinis su stoglangiais
    const PW = ['#e8dfcf', '#d3d9db', '#e8d9a8', '#f5f3ee', '#c9d3c4', '#d7b8a0', '#e3cfc9', '#b9a48e', '#dfe4e8', '#efe3c4'];
    const wa = hs(2) < 0.22 ? A.wallOf('brick' + (hs(3) < 0.5 ? 0 : 1)) : hs(2) < 0.36 ? A.wallOf(mod ? 'woodD' : 'wood') : A.wallTint(PW[Math.floor(hs(11) * PW.length)]);
    const fr = mod ? A.frameD : h.wi % 2 ? A.frameW : A.frameD;
    // kontaktinio AO kontūras (su garažu)
    if (c.aoPolys) { const gw2 = h.gar && h.floors === 1 ? 380 : 0, sL = -W / 2 - (h.face < 0 ? gw2 : 0), sR = W / 2 + (h.face > 0 ? gw2 : 0); c.aoPolys.push([at(sL, -Dd / 2), at(sR, -Dd / 2), at(sR, Dd / 2), at(sL, Dd / 2)]); }
    // cokolis + sienos
    obox(A.plinth, C0, u, n, -W / 2 - 3, W / 2 + 3, -Dd / 2 - 3, Dd / 2 + 3, y0, y0 + 0.65, 'nNuU');
    obox(wa, C0, u, n, -W / 2, W / 2, -Dd / 2, Dd / 2, y0 + 0.65, y1, 'nNuU');
    // stogas
    const RT = ['#7a3f31', '#5b4a42', '#8b3a2b', '#3c3f44', '#6e4b3a', '#9a4a32'], RS = ['#4a4d52', '#2f3a33', '#5a2e2a', '#6b6e72', '#273038'];
    const ra = mod ? A.roof[1] : hs(14) < 0.4 ? A.roofTint('seam', RS[Math.floor(hs(15) * RS.length)]) : A.roofTint('tile', RT[Math.floor(hs(15) * RT.length)]);
    const ov = 45, th = 0.2, slope = mans ? 0.86 : h.hip ? 0.55 : 0.6 + (hs(13) - 0.5) * 0.16, hh = Math.tan(slope) * (Dd / 2 + ov) / 100, ye = y1 - Math.tan(slope) * ov / 100, yr = ye + hh;
    const Pq = (s, od, y) => { const q = at(s, od); return [M(q[0]), y, M(q[1]), s / 100, od / 100]; };
    const nUp = (sg) => { const k = Math.cos(slope), s = Math.sin(slope); return [n[0] * sg * s, k, n[1] * sg * s]; };
    const Wx = W / 2 + ov, Dx = Dd / 2 + ov;
    if (mod) {
      // plokščias stogas: parapetas, danga, vėdinimo kaminėlis
      obox(A.roof[1], C0, u, n, -W / 2, W / 2, -Dd / 2, Dd / 2, y1 + 0.18, y1 + 0.2, 't');
      [[-W / 2 - 4, W / 2 + 4, -Dd / 2 - 4, -Dd / 2 + 18], [-W / 2 - 4, W / 2 + 4, Dd / 2 - 18, Dd / 2 + 4], [-W / 2 - 4, -W / 2 + 18, -Dd / 2, Dd / 2], [W / 2 - 18, W / 2 + 4, -Dd / 2, Dd / 2]].forEach(([a0, a1, b0, b1]) => obox(A.coping, C0, u, n, a0, a1, b0, b1, y1, y1 + 0.45, 'nNuUt'));
      if (det) obox(A.metal, C0, u, n, W * 0.2 - 20, W * 0.2 + 20, -20, 20, y1 + 0.2, y1 + 0.8, 'nNuUt');
      // tamsios medinės apdailos intarpas priekiniame fasade (trečdalis pločio, per visą aukštį) ir galinėje sienoje
      const ab = at(0, h.face * Dd / 2), AN = [n[0] * h.face, n[1] * h.face], a0 = hs(8) < 0.5 ? -W / 2 : W / 6;
      obox(A.wallOf('woodD'), ab, u, AN, a0, a0 + W / 3, 0, 3, y0 + 0.65, y1 + 0.45, 'nuU'); // be viršaus: sutaptų su parapeto viršumi (z-fighting)
    } else if (!h.hip) {
      [-1, 1].forEach((sg) => {
        ra.quad(Pq(-Wx, sg * Dx, ye), Pq(Wx, sg * Dx, ye), Pq(Wx, 0, yr), Pq(-Wx, 0, yr), nUp(sg));
        A.fascia.quad(Pq(-Wx, sg * Dx, ye - th), Pq(Wx, sg * Dx, ye - th), Pq(Wx, 0, yr - th), Pq(-Wx, 0, yr - th), [0, -1, 0]); // pakalimas
        A.fascia.quad(Pq(-Wx, sg * Dx, ye - th), Pq(Wx, sg * Dx, ye - th), Pq(Wx, sg * Dx, ye), Pq(-Wx, sg * Dx, ye), [n[0] * sg, 0, n[1] * sg]); // vėjalentė
        // frontonai ir vėjalentės galuose
        wa.tri(Pq(sg * W / 2, -Dd / 2, y1), Pq(sg * W / 2, Dd / 2, y1), Pq(sg * W / 2, 0, yr - th), [u[0] * sg, 0, u[1] * sg]);
        [-1, 1].forEach((sd) => A.fascia.quad(Pq(sg * Wx, sd * Dx, ye - th), Pq(sg * Wx, 0, yr - th), Pq(sg * Wx, 0, yr + 0.02), Pq(sg * Wx, sd * Dx, ye + 0.02), [u[0] * sg, 0, u[1] * sg]));
      });
      obox(ra, C0, u, n, -Wx - 2, Wx + 2, -12, 12, yr - 0.02, yr + 0.08);
    } else {
      const rl = Math.max(0, W / 2 - Dd / 2);
      [-1, 1].forEach((sg) => {
        ra.quad(Pq(-Wx, sg * Dx, ye), Pq(Wx, sg * Dx, ye), Pq(rl, 0, yr), Pq(-rl, 0, yr), nUp(sg));
        A.fascia.quad(Pq(-Wx, sg * Dx, ye - th), Pq(Wx, sg * Dx, ye - th), Pq(Wx, sg * Dx, ye), Pq(-Wx, sg * Dx, ye), [n[0] * sg, 0, n[1] * sg]);
        ra.tri(Pq(sg * Wx, -Dx, ye), Pq(sg * Wx, Dx, ye), Pq(sg * rl, 0, yr), [u[0] * sg * 0.6, 0.8, u[1] * sg * 0.6]);
        A.fascia.quad(Pq(sg * Wx, -Dx, ye - th), Pq(sg * Wx, Dx, ye - th), Pq(sg * Wx, Dx, ye), Pq(sg * Wx, -Dx, ye), [u[0] * sg, 0, u[1] * sg]);
      });
      obox(A.fascia, C0, u, n, -Wx, Wx, -Dx, Dx, ye - th, ye - th + 0.01, 'b');
      if (rl > 0) obox(ra, C0, u, n, -rl, rl, -10, 10, yr - 0.02, yr + 0.07);
    }
    // latakai ir lietvamzdžiai
    if (det && !mod) [-1, 1].forEach((sg) => {
      obox(A.metal, C0, u, n, -Wx, Wx, sg * (Dx + 2) - 7, sg * (Dx + 2) + 7, ye - th - 0.06, ye - th + 0.06);
      [-1, 1].forEach((sd) => { if (sd !== sg) return; obox(A.metal, C0, u, n, sd * (W / 2 - 25) - 5, sd * (W / 2 - 25) + 5, sg * (Dd / 2 + 8) - 5, sg * (Dd / 2 + 8) + 5, y0 + 0.1, ye - th); });
    });
    // kaminas
    const chs = W * 0.2, cho = Dd * 0.12;
    if (!mod) obox(A.brick, C0, u, n, chs - 28, chs + 28, cho - 28, cho + 28, yr - 1.2, yr + 0.9, 'nNuUt');
    if (!mod) obox(A.metal, C0, u, n, chs - 34, chs + 34, cho - 34, cho + 34, yr + 0.9, yr + 0.96);
    // saulės moduliai (dvišlaitis, ~40 %): 2 eilės ant vieno šlaito
    if (det && !mod && !h.hip && hs(4) < 0.4) {
      const sg = hs(5) < 0.5 ? -1 : 1, nu = nUp(sg), yAt = (od) => ye + (yr - ye) * (1 - Math.abs(od) / Dx) + 0.07;
      for (let sx = -W / 2 + 60; sx + 100 <= W / 2 - 40; sx += 106) [[0.25, 0.52], [0.56, 0.83]].forEach(([f0, f1]) => {
        const o0 = sg * Dx * (1 - f1), o1 = sg * Dx * (1 - f0);
        A.solar.quad(Pq(sx, o0, yAt(o0)), Pq(sx + 100, o0, yAt(o0)), Pq(sx + 100, o1, yAt(o1)), Pq(sx, o1, yAt(o1)), nu);
      });
    }
    // langai: ilgieji fasadai
    const win = (fa, s, yy0, ww, hh2, sd, gable) => {
      // fa: fasado plokštuma (od – atstumas nuo centro išilgai n arba s – išilgai u), sd – pusė (+1 / −1)
      const AX = gable ? n : u, NN = gable ? [u[0] * sd, u[1] * sd] : [n[0] * sd, n[1] * sd], base = gable ? at(sd * W / 2, 0) : at(0, sd * Dd / 2);
      if (mod && !gable) { ww = Math.min(ww * 1.7, W / nw - 60); hh2 *= 1.3; yy0 -= 0.35; }
      const fz = 6, s0 = s - ww / 2, s1 = s + ww / 2, y2 = yy0 + hh2;
      const box = (acc, a0, a1, b0, b1, c0, c1, f) => obox(acc, base, AX, NN, a0, a1, b0, b1, c0, c1, f);
      box(A.win(), s0, s1, -2, 1.2, yy0, y2, 'n');
      box(fr, s0 - 7, s0, -1, fz, yy0, y2, 'nuUt'); box(fr, s1, s1 + 7, -1, fz, yy0, y2, 'nuUt');
      box(fr, s0 - 7, s1 + 7, -1, fz, y2, y2 + 0.07, 'nuUtb'); box(fr, s0 - 7, s1 + 7, -1, fz, yy0 - 0.06, yy0, 'nuUt');
      box(A.sill, s0 - 12, s1 + 12, -1, 9, yy0 - 0.1, yy0 - 0.06, 'nuUtb');
      if (det && ww > 90) box(fr, s - 3, s + 3, 0, 4, yy0, y2, 'nuU');
      if (det && lv === 'high') box(fr, s0, s1, 0, 4, yy0 + hh2 * 0.68, yy0 + hh2 * 0.68 + 0.05, 'nt');
    };
    const nw = Math.max(2, Math.round(W / 320));
    [-1, 1].forEach((sd) => {
      const front = sd === h.face;
      for (let k = 0; k < nw; k++) for (let fl = 0; fl < h.floors; fl++) {
        const sc = -W / 2 + (W * (k + 0.5)) / nw;
        if (front && fl === 0 && k === 0) continue; // durys
        win(0, sc, y0 + 1.5 + fl * 2.6, fl === 0 && !front && k === nw - 1 ? 200 : 120, fl === 0 && !front && k === nw - 1 ? 1.75 : 1.3, sd, false);
      }
    });
    // mansardinis: 2–3 stoglangiai priekiniame šlaite (sienelė su langu, mažas dvišlaitis stogelis)
    if (mans && det) {
      const sg = h.face, nd = W > 1150 ? 3 : 2, yAt = (od) => ye + (yr - ye) * (1 - Math.abs(od) / Dx);
      for (let k = 0; k < nd; k++) {
        const sc = -W / 2 + (W * (k + 0.5)) / nd, f0 = sg * (Dd / 2 - 25), f1 = sg * (Dd / 2 - 175), yb = yAt(f0), yt = yb + 1.25, hw2 = 70;
        const base = at(0, 0);
        obox(wa, base, u, n, sc - hw2, sc + hw2, Math.min(f0, f1), Math.max(f0, f1), yb - 0.3, yt, sg > 0 ? 'nuU' : 'NuU');
        const Pd = (s2, od, y) => { const q = at(s2, od); return [M(q[0]), y, M(q[1]), s2 / 100, od / 100]; };
        [-1, 1].forEach((e) => ra.quad(Pd(sc + e * (hw2 + 12), f0 + sg * 12, yt), Pd(sc + e * (hw2 + 12), f1, yt), Pd(sc, f1, yt + 0.55), Pd(sc, f0 + sg * 12, yt + 0.55), [u[0] * e * 0.6, 0.8, u[1] * e * 0.6]));
        wa.tri(Pd(sc - hw2, f0, yt), Pd(sc + hw2, f0, yt), Pd(sc, f0, yt + 0.5), [n[0] * sg, 0, n[1] * sg]);
        const fb = at(0, f0), NN2 = [n[0] * sg, n[1] * sg];
        obox(A.win(), fb, u, NN2, sc - 45, sc + 45, 0, 1.2, yb + 0.15, yt - 0.15, 'n');
        obox(A.frameW, fb, u, NN2, sc - 52, sc + 52, -1, 5, yb + 0.08, yb + 0.15, 'nt'); obox(A.frameW, fb, u, NN2, sc - 52, sc + 52, -1, 5, yt - 0.15, yt - 0.08, 'nb');
        [-1, 1].forEach((e) => obox(A.frameW, fb, u, NN2, sc + e * 48.5 - 3.5, sc + e * 48.5 + 3.5, -1, 5, yb + 0.15, yt - 0.15, 'nuU'));
      }
    }
    // galai: po langą aukšte
    [-1, 1].forEach((sd) => { for (let fl = 0; fl < h.floors; fl++) win(0, (sd * 37) % 150, y0 + 1.5 + fl * 2.6, 90, 1.2, sd, true); if (!h.hip && !mod && h.floors === 1) win(0, 0, y1 + (mans ? 0.55 : 0.35), mans ? 100 : 70, mans ? 1.1 : 0.8, sd, true); });
    // balkonas (2 aukštų dvišlaitis, ~50 %): plokštė, stiklo turėklas, porankis
    if (det && h.floors === 2 && !h.hip && hs(6) < 0.5) {
      const bs = W * 0.18, bb = at(0, h.face * Dd / 2), BN = [n[0] * h.face, n[1] * h.face], yb = y0 + 3.15;
      obox(A.coping, bb, u, BN, bs - 140, bs + 140, 0, 120, yb - 0.16, yb, 'nNuUtb');
      obox(A.glass, bb, u, BN, bs - 136, bs + 136, 112, 116, yb, yb + 1.0, 'nN'); [-1, 1].forEach((e) => obox(A.glass, bb, u, BN, bs + e * 136 - 2, bs + e * 136 + 2, 0, 116, yb, yb + 1.0, 'uU'));
      obox(A.metal, bb, u, BN, bs - 140, bs + 140, 110, 118, yb + 1.0, yb + 1.05);
    }
    // lauko durys su stogeliu ir laipteliu
    const sd = h.face, ds = -W / 2 + W / nw / 2, base = at(0, sd * Dd / 2), NN = [n[0] * sd, n[1] * sd];
    obox(A.door, base, u, NN, ds - 50, ds + 50, -2, 1.5, y0 + 0.65, y0 + 2.75, 'n');
    obox(fr, base, u, NN, ds - 58, ds - 50, -1, 6, y0 + 0.65, y0 + 2.8, 'nuUt'); obox(fr, base, u, NN, ds + 50, ds + 58, -1, 6, y0 + 0.65, y0 + 2.8, 'nuUt'); obox(fr, base, u, NN, ds - 58, ds + 58, -1, 6, y0 + 2.75, y0 + 2.83, 'nuUt');
    obox(A.metal, base, u, NN, ds + 30, ds + 42, 1, 6, y0 + 1.7, y0 + 1.74, 'nuUtb');
    // prieangio šviestuvas (naktį šviečia ~70 % namų): gaubtas šalia durų, šviesos dėmė ant sienos ir laiptelio / žemės
    if (A.porchOn()) {
      const ls2 = ds + 78, ly = y0 + 2.3;
      obox(A.frameD, base, u, NN, ls2 - 8, ls2 + 8, 0, 14, ly - 0.02, ly + 0.26, 'nuUtb'); obox(A.porchLamp, base, u, NN, ls2 - 6, ls2 + 6, 1, 15, ly, ly + 0.2, 'nuUb');
      const B = (s2, o, y, uu, vv) => { const q = [base[0] + u[0] * s2 + NN[0] * o, base[1] + u[1] * s2 + NN[1] * o]; return [M(q[0]), y, M(q[1]), uu, vv]; };
      A.porch.quad(B(ls2 - 170, 3, ly - 1.7, 0, 0), B(ls2 + 170, 3, ly - 1.7, 1, 0), B(ls2 + 170, 3, ly + 1.7, 1, 1), B(ls2 - 170, 3, ly + 1.7, 0, 1), [NN[0], 0, NN[1]]);
      const G = (s2, o, y) => B(s2, o, y, (s2 - ls2 + 220) / 440, (o + 40) / 440); // ta pati radiali dėmė ant žemės ir laiptelio
      A.porch.quad(G(ls2 - 220, -40, y0 + 0.03), G(ls2 + 220, -40, y0 + 0.03), G(ls2 + 220, 400, y0 + 0.03), G(ls2 - 220, 400, y0 + 0.03), UP);
      A.porch.quad(G(ds - 80, 0, y0 + 0.505), G(ds + 80, 0, y0 + 0.505), G(ds + 80, 90, y0 + 0.505), G(ds - 80, 90, y0 + 0.505), UP);
    }
    obox(A.step, base, u, NN, ds - 80, ds + 80, 0, 90, y0, y0 + 0.5, 'nuUt'); obox(A.step, base, u, NN, ds - 80, ds + 80, 90, 125, y0, y0 + 0.33, 'nuUt');
    if (det) { obox(A.fascia, base, u, NN, ds - 90, ds + 90, 0, 110, y0 + 3.05, y0 + 3.17); }
    // garažas
    if (h.gar && h.floors === 1) {
      const gw = 380, gd = Dd - 120, s0 = h.face > 0 ? W / 2 : -W / 2 - gw, gy = y0 + 2.6;
      obox(wa, C0, u, n, s0, s0 + gw, -gd / 2, gd / 2, y0, gy, 'nNuU');
      obox(A.fascia, C0, u, n, s0 - 10, s0 + gw + 10, -gd / 2 - 10, gd / 2 + 10, gy, gy + 0.22);
      obox(A.roof[1], C0, u, n, s0 - 5, s0 + gw + 5, -gd / 2 - 5, gd / 2 + 5, gy + 0.22, gy + 0.24, 't');
      const gb = at(0, h.face * gd / 2), GN = [n[0] * h.face, n[1] * h.face], gs = s0 + gw / 2;
      obox(A.gdoor, gb, u, GN, gs - 130, gs + 130, -2, 1.5, y0 + 0.05, y0 + 2.15, 'n');
      if (det) for (let k = 1; k < 5; k++) obox(A.frameD, gb, u, GN, gs - 130, gs + 130, 0, 2.2, y0 + 0.05 + k * 0.42, y0 + 0.07 + k * 0.42, 'nt');
      // įvažiavimas iki gatvės ir (≈ 55 %) automobilis jame
      const lineD = h.face > 0 ? -40 : 1180, len = Math.abs(lineD - (h.dc + h.face * gd / 2));
      if (len > 200 && len < 3500) {
        const st = 300, mine = N.sitePolygon(p), our = (o0, o1) => [-160, 0, 160].some((ds2) => [o0, (o0 + o1) / 2, o1].some((o) => N.G.inPoly(at(gs + ds2, h.face * (gd / 2 + o)), mine)));
        let run = 0; while (run < len - 1 && !our(run, Math.min(len, run + st))) run = Math.min(len, run + st); // kaimyno įvažiavimas neina per mūsų sklypą (ir namą)
        for (let o = 0; o < run - 1; o += st) { const o1 = Math.min(run, o + st), qm = at(gs, h.face * (gd / 2 + (o + o1) / 2)), gy = M(ground(p, qm[0], qm[1])) + 0.05; obox(A.drive, gb, u, GN, gs - 150, gs + 150, o, o1, gy - 0.05, gy, 'tnNuU'); }
        const g0 = at(gs - 160, h.face * gd / 2), g1 = at(gs + 160, h.face * gd / 2), g2 = at(gs + 160, h.face * (gd / 2 + run)), g3 = at(gs - 160, h.face * (gd / 2 + run));
        if (run > 0) c.driveKeep.push({ pts: [g0, g1, g2, g3], pad: 10 });
        if (hs(7) < 0.85 && run >= 600) { const q = at(gs, h.face * (gd / 2 + 320)); c.driveCars.push({ q, yaw: Math.atan2(-GN[1], GN[0]) }); }
      }
    }
    // pašto dėžutė prie sklypo ribos
    if (det) { const lineD = h.face > 0 ? -60 : 1200, mq = at(ds + 140, lineD - h.dc), mg2 = M(ground(p, mq[0], mq[1])); obox(A.metal, mq, u, n, -3, 3, -3, 3, mg2, mg2 + 1.05, 'nNuU'); obox(A.mail, mq, u, n, -18, 18, -14, 14, mg2 + 1.05, mg2 + 1.4); }
  }

  /* ---------- gatvės detalės ---------- */
  function carGeo() {
    // 4,4 × 1,8 m, ašis +x; dalys: kėbulas (instanceColor), stiklai, ratai, žibintai
    const body = new Acc(), glass = new Acc(), tyre = new Acc(), lamp = new Acc(), trim = new Acc(), rim = new Acc(), tail = new Acc(), o = [0, 0], ux = [1, 0], nz = [0, 1];
    // kėbulas iš šoninio profilio (užpakalinis buferis → bagažinė → kapotas → priekis), suapvalinti galai plane
    const OUT = [[-2.27, 0.36], [-2.31, 0.6], [-2.24, 0.84], [-1.95, 0.93], [1.0, 0.93], [1.85, 0.84], [2.24, 0.72], [2.31, 0.52], [2.26, 0.36]];
    const hw = (x) => 0.88 - 0.1 * Math.max(0, (Math.abs(x) - 1.95) / 0.36), YB = 0.3;
    for (let i = 0; i + 1 < OUT.length; i++) {
      const [x0, y0] = OUT[i], [x1, y1] = OUT[i + 1], w0 = hw(x0), w1 = hw(x1), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
      body.quad([x0, y0, -w0], [x1, y1, -w1], [x1, y1, w1], [x0, y0, w0], [-dy / L, dx / L, 0]); // viršus / galai
      [-1, 1].forEach((sg) => body.quad([x0, YB, sg * w0], [x1, YB, sg * w1], [x1, y1, sg * w1], [x0, y0, sg * w0], [0, 0, sg])); // šonai
    }
    obox(trim, o, ux, nz, -228, 228, -84, 84, 0.24, 0.32, 'nNuU'); // dugnas / slenksčiai
    obox(trim, o, ux, nz, 222, 233, -80, 80, 0.33, 0.47, 'nNuUt'); obox(trim, o, ux, nz, -233, -222, -80, 80, 0.33, 0.47, 'nNuUt'); // buferiai
    [-1, 1].forEach((sg) => obox(trim, o, ux, nz, 82, 96, sg > 0 ? 86 : -98, sg > 0 ? 98 : -86, 1.0, 1.09)); // veidrodėliai
    // salonas: priekinis ir galinis stiklai, šoniniai langai, stogas (kėbulo spalvos), B statramstis
    const Pq = (x, z, y) => [x / 100, y, z / 100, 0, 0];
    const yb = 0.93, yt = 1.42, xa = -185, xb = -105, xc = 35, xd = 100, zw = 80, zt = 64;
    glass.quad(Pq(xd, -zw, yb), Pq(xd, zw, yb), Pq(xc, zt, yt), Pq(xc, -zt, yt), [0.62, 0.78, 0]);
    glass.quad(Pq(xa, -zw, yb), Pq(xa, zw, yb), Pq(xb, zt, yt), Pq(xb, -zt, yt), [-0.55, 0.83, 0]);
    [-1, 1].forEach((sg) => { glass.quad(Pq(xa, sg * zw, yb), Pq(xd, sg * zw, yb), Pq(xc, sg * zt, yt), Pq(xb, sg * zt, yt), [0, 0.2, sg]); trim.quad(Pq(-38, sg * (zw + 0.5), yb), Pq(-30, sg * (zw + 0.5), yb), Pq(-30, sg * (zt + 0.5), yt), Pq(-38, sg * (zt + 0.5), yt), [0, 0.2, sg]); });
    body.quad(Pq(xb, -zt, yt), Pq(xc, -zt, yt), Pq(xc, zt, yt), Pq(xb, zt, yt), [0, 1, 0]);
    obox(tail, o, ux, nz, -233, -229, -80, -48, 0.66, 0.78, 'U'); obox(tail, o, ux, nz, -233, -229, 48, 80, 0.66, 0.78, 'U');
    // ratai: aštuoniakampės prizmės
    [[-140, -80], [-140, 80], [140, -80], [140, 80]].forEach(([x, z]) => {
      const R = 0.33, K = 10;
      for (let i = 0; i < K; i++) {
        const a0 = (i / K) * 6.283, a1 = ((i + 1) / K) * 6.283;
        const v = (a, zz) => [x / 100 + Math.cos(a) * R, 0.33 + Math.sin(a) * R, zz, 0, 0];
        tyre.quad(v(a0, (z - 12) / 100), v(a1, (z - 12) / 100), v(a1, (z + 12) / 100), v(a0, (z + 12) / 100), [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0]);
        [-1, 1].forEach((s) => tyre.tri([x / 100, 0.33, (z + s * 12) / 100, 0, 0], v(a0, (z + s * 12) / 100), v(a1, (z + s * 12) / 100), [0, 0, s]));
        const so = z > 0 ? 1 : -1, zr = (z + so * 12.5) / 100, vr = (a) => [x / 100 + Math.cos(a) * 0.2, 0.33 + Math.sin(a) * 0.2, zr, 0, 0];
        rim.tri([x / 100, 0.33, zr, 0, 0], vr(a0), vr(a1), [0, 0, so]);
      }
    });
    obox(lamp, o, ux, nz, 229, 232, -76, -46, 0.6, 0.7, 'u'); obox(lamp, o, ux, nz, 229, 232, 46, 76, 0.6, 0.7, 'u');
    return { body: body.geo(), glass: glass.geo(), tyre: tyre.geo(), lamp: lamp.geo(), trim: trim.geo(), rim: rim.geo(), tail: tail.geo() };
  }
  let CAR = null; // perkuriama, jei pasikeitė dalių sąrašas
  const crossTex = (() => { let t = null; return () => {
    if (t) return t;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1f5fb4'; g.fillRect(5, 5, 118, 118);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 108); g.lineTo(12, 108); g.closePath(); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(66, 44, 7, 0, 6.283); g.fill(); g.lineWidth = 6; g.strokeStyle = '#111'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(64, 54); g.lineTo(58, 76); g.lineTo(48, 96); g.moveTo(58, 76); g.lineTo(70, 96); g.moveTo(62, 60); g.lineTo(76, 70); g.stroke();
    for (let i = 0; i < 4; i++) g.fillRect(30 + i * 18, 100, 10, 5);
    t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }; })();
  const signTex = (() => { let t = null; return () => {
    if (t) return t;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, 6.283); g.fill();
    g.strokeStyle = '#d0202a'; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 54, 0, 6.283); g.stroke();
    g.fillStyle = '#111'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('50', 64, 68);
    t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }; })();
  function street(c, A, lv, R) {
    const { p, F } = c, add = (m) => { if (m) R.push(m); };
    const G = (q) => M(ground(p, q[0], q[1]));
    // šviestuvai: stulpas (6 briaunų, siaurėjantis), lenkta gembė (3 segmentai), gaubtas, šviečiantis stiklas
    const T0 = (() => { const S = c.S, ts = [[S.x - 19800, S.y - 19800], [S.x + S.w + 19800, S.y - 19800], [S.x + S.w + 19800, S.y + S.d + 19800], [S.x - 19800, S.y + S.d + 19800]].map((q) => (q[0] - F.o[0]) * F.u[0] + (q[1] - F.o[1]) * F.u[1]); return [Math.min(...ts), Math.max(...ts)]; })();
    const lamps = [];
    for (let t = T0[0] + 600; t < T0[1] - 600; t += 3600) { const q = c.at(t, 218); if (Math.abs(t - (c.tmin + c.tmax) / 2) < 25000) lamps.push(q); }
    const pole = new Acc(), lens = new Acc(), pools = new Acc(); c.view._glStreetLamps = [];
    lamps.forEach((q) => {
      const g = G(q), x = M(q[0]), z = M(q[1]), K = 6, ax = -F.n[0], az = -F.n[1]; // gembė – į gatvę
      for (let i = 0; i < K; i++) {
        const a0 = (i / K) * 6.283, a1 = ((i + 1) / K) * 6.283, r0 = 0.09, r1 = 0.05;
        const v = (a, r, y) => [x + Math.cos(a) * r, g + y, z + Math.sin(a) * r, 0, 0];
        pole.quad(v(a0, r0, 0), v(a1, r0, 0), v(a1, r1, 6.6), v(a0, r1, 6.6), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]);
      }
      const pts = [[0, 6.6], [0.35, 6.95], [0.9, 7.08], [1.6, 7.05]];
      for (let i = 0; i < 3; i++) {
        const [d0, h0] = pts[i], [d1, h1] = pts[i + 1], w = 0.04;
        const P0 = [x + ax * d0, g + h0, z + az * d0], P1 = [x + ax * d1, g + h1, z + az * d1], px = -az * w, pz = ax * w;
        pole.quad([P0[0] - px, P0[1] + w, P0[2] - pz], [P0[0] + px, P0[1] + w, P0[2] + pz], [P1[0] + px, P1[1] + w, P1[2] + pz], [P1[0] - px, P1[1] + w, P1[2] - pz], UP);
        pole.quad([P0[0] - px, P0[1] - w, P0[2] - pz], [P1[0] - px, P1[1] - w, P1[2] - pz], [P1[0] - px, P1[1] + w, P1[2] - pz], [P0[0] - px, P0[1] + w, P0[2] - pz], [-az, 0, ax]);
        pole.quad([P0[0] + px, P0[1] - w, P0[2] + pz], [P1[0] + px, P1[1] - w, P1[2] + pz], [P1[0] + px, P1[1] + w, P1[2] + pz], [P0[0] + px, P0[1] + w, P0[2] + pz], [az, 0, -ax]);
      }
      const hc = [M(q[0]) + ax * 1.75, M(q[1]) + az * 1.75];
      obox(pole, [hc[0] * 100, hc[1] * 100], [ax, az], [-az, ax], -35, 35, -16, 16, g + 6.98, g + 7.1, 'nNuUt');
      obox(lens, [hc[0] * 100, hc[1] * 100], [ax, az], [-az, ax], -30, 30, -12, 12, g + 6.96, g + 6.98, 'b');
      (c.view._glStreetLamps = c.view._glStreetLamps || []).push([hc[0], g + 6.95, hc[1]]);
      const gp = G([hc[0] * 100, hc[1] * 100]) + 0.06, RP = 5.5; // naktinė šviesos dėmė ant gatvės
      pools.quad([hc[0] - RP, gp, hc[1] - RP, 0, 0], [hc[0] + RP, gp, hc[1] - RP, 1, 0], [hc[0] + RP, gp, hc[1] + RP, 1, 1], [hc[0] - RP, gp, hc[1] + RP, 0, 1], UP);
    });
    const old = c.view.root.children.filter((o) => o.userData && o.userData.part === 'env-lamps' && !o.userData.glL);
    const had = c.view._glNbHad; if (old.length) had.lamps = true;
    if (lamps.length && had.lamps) { old.forEach((o) => { c.view.root.remove(o); o.geometry && o.geometry.dispose(); }); add(mesh(pole.geo(), A.mPole, 'env-lamps')); add(mesh(lens.geo(), A.mLens, 'env-lamps'));
      const pm = mesh(pools.geo(), A.mPool, 'gl-street'); if (pm) { pm.castShadow = pm.receiveShadow = false; pm.renderOrder = 2; add(pm); } }
    // elektros stulpai (mediniai, skersinis, izoliatoriai) priešingoje pusėje ir 3 įlinkę laidai tarp jų; pėsčiųjų perėja su ženklais
    const poleT = [], tz = F.tg + 1700;
    for (let t = c.tmin - 9000 + (F.tg % 4000); t < c.tmax + 9000; t += 4000) poleT.push(t);
    {
      const pw = new Acc(), wire = new Acc(), PD = 1125, top = 8.6, offs = [-75, 0, 75];
      const PT = poleT.map((t) => { const q = c.at(t, PD); return { t, q, g: G(q) }; });
      PT.forEach(({ q, g }) => {
        const x = M(q[0]), z = M(q[1]), K = 6;
        for (let i = 0; i < K; i++) { const a0 = (i / K) * 6.283, a1 = ((i + 1) / K) * 6.283, v = (a, r, y) => [x + Math.cos(a) * r, g + y, z + Math.sin(a) * r, i / K, y]; pw.quad(v(a0, 0.14, 0), v(a1, 0.14, 0), v(a1, 0.1, top + 0.4), v(a0, 0.1, top + 0.4), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]); }
        obox(pw, q, F.u, F.n, -6, 6, -95, 95, g + top - 0.06, g + top + 0.06);
        offs.forEach((o) => obox(pw, q, F.u, F.n, -3, 3, o - 3, o + 3, g + top + 0.06, g + top + 0.2));
      });
      if (lv !== 'low') for (let i = 0; i + 1 < PT.length; i++) offs.forEach((o) => {
        const a = PT[i], b = PT[i + 1], NS = 10, w = 0.012;
        for (let k = 0; k < NS; k++) {
          const f0 = k / NS, f1 = (k + 1) / NS, P0 = c.at(a.t + (b.t - a.t) * f0, PD + o), P1 = c.at(a.t + (b.t - a.t) * f1, PD + o);
          const y0 = a.g + (b.g - a.g) * f0 + top + 0.2 - 0.9 * 4 * f0 * (1 - f0), y1 = a.g + (b.g - a.g) * f1 + top + 0.2 - 0.9 * 4 * f1 * (1 - f1);
          const x0 = M(P0[0]), z0 = M(P0[1]), x1 = M(P1[0]), z1 = M(P1[1]), nx = F.n[0] * w, nz = F.n[1] * w;
          wire.quad([x0 - nx, y0, z0 - nz], [x1 - nx, y1, z1 - nz], [x1 + nx, y1, z1 + nz], [x0 + nx, y0, z0 + nz], UP);
          wire.quad([x0, y0 - w, z0], [x1, y1 - w, z1], [x1, y1 + w, z1], [x0, y0 + w, z0], [F.n[0], 0, F.n[1]]);
        }
      });
      add(mesh(pw.geo(), A.mWood, 'gl-street')); const wm = mesh(wire.geo(), A.mWire, 'gl-street'); if (wm) { wm.castShadow = false; add(wm); }
      // perėja: 4 m ilgio, 0,5 m pločio juostos per važiuojamąją dalį
      const zb = new Acc();
      for (let d = 265; d + 50 <= 905; d += 100) {
        const V = (t, dd) => { const q = c.at(t, dd); return [M(q[0]), G(q) + 0.034, M(q[1]), 0, 0]; };
        zb.quad(V(tz - 200, d), V(tz + 200, d), V(tz + 200, d + 50), V(tz - 200, d + 50), UP);
      }
      const zm = mesh(zb.geo(), A.mZebra, 'gl-street'); if (zm) { zm.castShadow = false; zm.renderOrder = 1; add(zm); }
      const zp = new Acc(), zpl = new Acc();
      [[tz - 260, 205, 1], [tz + 260, 960, -1]].forEach(([t, d, sg]) => {
        const q = c.at(t, d), g = G(q); obox(zp, q, F.u, F.n, -3, 3, -3, 3, g, g + 2.6, 'nNuU');
        const pq = c.at(t, d + sg * 4), cx = M(pq[0]), cz = M(pq[1]), hw = 0.3, nn = [F.n[0] * sg, 0, F.n[1] * sg];
        const V = (a, b2, uu, vv) => [cx + F.u[0] * a, g + 2.3 + b2, cz + F.u[1] * a, uu, vv];
        zpl.quad(V(-hw * sg, -hw, 0, 0), V(hw * sg, -hw, 1, 0), V(hw * sg, hw, 1, 1), V(-hw * sg, hw, 0, 1), nn);
      });
      add(mesh(zp.geo(), A.mPole, 'gl-street')); add(mesh(zpl.geo(), A.mCross, 'gl-street'));
    }
    // gatvės medžių eilė priešingoje vejos juostoje (ne prie šviestuvų ir ne priešais vartus)
    if (N.GL.trees && N.GL.trees.plant) {
      const tr = rng(Math.round(c.S.w * 11 + c.S.d * 3)), pl = [], lampT = [];
      for (let t = T0[0] + 600; t < T0[1] - 600; t += 3600) lampT.push(t);
      for (let t = c.tmin - 6000; t < c.tmax + 6000; t += 1100 + tr() * 300) {
        if (lampT.some((lt) => Math.abs(lt - t) < 350) || Math.abs(t - F.tg) < 500 || poleT.some((pt) => Math.abs(pt - t) < 300) || Math.abs(t - tz) < 500) continue;
        const q = c.at(t, 1040 + (tr() - 0.5) * 30);
        pl.push({ x: M(q[0]), y: G(q) - 0.05, z: M(q[1]), rot: tr() * 6.28, s: 0.62 + tr() * 0.15, k: 1, c: new T.Color('#6a9146').offsetHSL((tr() - 0.5) * 0.04, 0, (tr() - 0.5) * 0.06) });
      }
      N.GL.trees.plant(c.view, pl).forEach((m) => add(m));
    }
    // automobiliai: pastatyti prie priešingo šaligatvio ir šalia vartų (ne vartuose)
    const cars = [], rnd = rng(Math.round(c.S.w * 3 + c.S.d * 5));
    const COLS = ['#9aa3ad', '#1d2430', '#7d1d22', '#e9ecef', '#3b4f63', '#4a4a4a', '#2e5a3e'];
    const nCar = lv === 'low' ? 3 : lv === 'med' ? 5 : 7;
    for (let i = 0; i < nCar; i++) {
      const side = i % 2, t = F.tg + (i < 2 ? (i ? 900 : -1100) : (rnd() - 0.5) * 9000), d = side ? 820 : 350;
      if (!side && Math.abs(t - F.tg) < 450) continue;
      if (cars.some((o) => o.side === side && Math.abs(o.t - t) < 600)) continue; // tarpas tarp pastatytų automobilių
      const q = c.at(t, d);
      cars.push({ q, t, side, yaw: Math.atan2(F.u[1], F.u[0]) * -1 + (side ? Math.PI : 0), col: COLS[Math.floor(rnd() * COLS.length)] });
    }
    (c.driveCars || []).forEach((dc2) => cars.push(Object.assign({ col: COLS[Math.floor(rnd() * COLS.length)] }, dc2)));
    if (cars.length) {
      CAR = CAR || carGeo();
      const parts = [['body', A.mCar], ['glass', A.mCarGlass], ['tyre', A.mTyre], ['lamp', A.mCarLamp], ['trim', A.mTyre], ['rim', plain('#c3c7cb', { roughness: 0.3, metalness: 0.85 })], ['tail', plain('#9a1414', { emissive: new T.Color('#ff2010'), emissiveIntensity: 0.25, roughness: 0.3 })]];
      if (lv === 'low') parts.splice(3); // Žema: kėbulas, stiklai, padangos
      const VS = [[1, 1, 1], [0.88, 1.03, 0.97], [1.04, 1.2, 1.06]]; // sedanas, kompaktinis, visureigis
      const m4 = new T.Matrix4(), qq = new T.Quaternion(), sc = new T.Vector3(1, 1, 1), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0), col = new T.Color();
      parts.forEach(([k, mat]) => {
        const im = new T.InstancedMesh(CAR[k], mat, cars.length);
        cars.forEach((cr, i) => { qq.setFromAxisAngle(up, cr.yaw); ps.set(M(cr.q[0]), G(cr.q) + 0.02, M(cr.q[1])); const vs = VS[i % 3]; sc.set(vs[0], vs[1], vs[2]); m4.compose(ps, qq, sc); im.setMatrixAt(i, m4); if (k === 'body') im.setColorAt(i, col.set(cr.col)); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = k === 'body' && lv !== 'low'; im.receiveShadow = true; im.frustumCulled = false;
        Object.assign(im.userData, { sharedGeo: true, stage: 'ground', part: 'gl-cars' });
        add(im);
      });
      if (N.GL.ao && lv !== 'low') { const sm = N.GL.ao.spots('box', cars.map((cr) => ({ x: M(cr.q[0]), y: G(cr.q), z: M(cr.q[1]), sx: 2.75, sz: 1.25, rot: cr.yaw }))); if (sm) add(sm); }
    }
    // kelio ženklai, pašto dėžutė, konteineriai prie vartų
    if (F.gateOk) {
      const post = new Acc(), plate = new Acc(), box = new Acc(), bin = new Acc();
      [[F.tg - 900, 205], [F.tg + 2600, 960]].forEach(([t, d], i) => {
        const q = c.at(t, d), g = G(q);
        obox(post, q, F.u, F.n, -3, 3, -3, 3, g, g + 2.5, 'nNuU');
        const sg = i ? -1 : 1, pq = c.at(t, d + sg * 4), cx = M(pq[0]), cz = M(pq[1]), rr = 0.32, nn = [F.n[0] * sg, 0, F.n[1] * sg];
        const K = 16; for (let k = 0; k < K; k++) { const a0 = (k / K) * 6.283, a1 = ((k + 1) / K) * 6.283; const v = (a) => [cx + F.u[0] * Math.cos(a) * rr, g + 2.2 + Math.sin(a) * rr, cz + F.u[1] * Math.cos(a) * rr, 0.5 + 0.5 * Math.cos(a) * -sg, 0.5 + 0.5 * Math.sin(a)]; plate.tri([cx, g + 2.2, cz, 0.5, 0.5], v(a0), v(a1), nn); }
      });
      const mq = c.at(F.tg - 290, -40), mg = G(mq);
      obox(post, mq, F.u, F.n, -3, 3, -3, 3, mg, mg + 1.0, 'nNuU'); obox(box, mq, F.u, F.n, -20, 20, -16, 16, mg + 1.0, mg + 1.38);
      // FABLE-A (BAIGTA 10, z-fighting ground/det-bin ↔ ground/gl-street): sklypo detalės (i-sklypas.js) prie vartų jau stato du
      // konteinerius toje pačioje vietoje – gatvės konteineriai tada nededami (dvi dėžės viena kitoje, sutampančios sienelės)
      const siteBins = !!(c.view && c.view.detail && c.view.detail.bins > 0);
      if (!siteBins) [0, 1].forEach((k) => { const bq = c.at(F.tg + 300 + k * 75, -60), bg = G(bq); obox(bin, bq, F.u, F.n, -30, 30, -35, 35, bg, bg + 1.05, 'nNuUt'); });
      add(mesh(post.geo(), A.mPole, 'gl-street')); add(mesh(plate.geo(), A.mSign, 'gl-street')); add(mesh(box.geo(), A.mMail, 'gl-street')); if (!siteBins) add(mesh(bin.geo(), A.mBin, 'gl-street'));
    }
  }
  function mesh(g, mat, part) {
    if (!g) return null;
    const m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
    Object.assign(m.userData, { disposable: true, stage: 'ground', part, glL: 1 });
    return m;
  }

  function build(view) {
    (view._glNb || []).forEach((o) => { view.root.remove(o); if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    view._glNb = [];
    const p = view.p;
    if (N.GL_KAIMYNAI_OFF || !p || !p.site || p.site.env === false || !N.Terrain || !N.Terrain.streetFrame) return;
    const c = ctxOf(p); if (!c) return;
    c.view = view; c.driveCars = []; c.driveKeep = []; c.aoPolys = [];
    const lv = view.gfxLevel || 'med', R = view._glNb;
    const lr = rng(Math.round((c.S.w + 3) * (c.S.d + 7)));
    const WALLAcc = new Acc(true), PLAINAcc = new Acc(true), RTAcc = new Acc(true), RSAcc = new Acc(true), LITAcc = new Acc(true);
    const A = {
      lit: () => lr() < 0.38,
      // langai naktį: ~42 % šviečia – įvairi šviesa (šilta kaitrinė, oranžinė, neutrali, šalta LED, mėlynas TV mirgėjimas)
      win: () => { if (lr() >= 0.42) return A.glass; const r = lr(); if (r < 0.09) return lv === 'low' ? A.litC[3] : A.glassTV; return A.litC[r < 0.55 ? 0 : r < 0.72 ? 1 : r < 0.88 ? 2 : 3]; },
      porchOn: () => lr() < 0.7,
      wallAll: WALLAcc, plainAll: PLAINAcc, roofTile: RTAcc, roofSeam: RSAcc,
      wall: WALLS.map((h) => tint(WALLAcc, h)), wallX: {}, coping: tint(PLAINAcc, '#d9d7d2'), solar: new Acc(), drive: new Acc(), mail: tint(PLAINAcc, '#2f5d3a'),
      wallTint: (hex) => tint(WALLAcc, hex), roofTint: (k, hex) => tint(k === 'seam' ? RSAcc : RTAcc, hex),
      wallOf: (k) => (typeof k === 'number' ? A.wall[k] : (A.wallX[k] = A.wallX[k] || new Acc())), roof: ROOFS.map(([h, t]) => tint(t === 'seam' ? RSAcc : RTAcc, h)), plinth: tint(PLAINAcc, '#5b5d60'), glass: new Acc(), frameW: tint(PLAINAcc, '#f1f1ee'), frameD: tint(PLAINAcc, '#353a3f'),
      sill: tint(PLAINAcc, '#c9c6c0'), glassLit: LITAcc, glassTV: new Acc(), porch: new Acc(), porchLamp: tint(LITAcc, '#fff1d6'),
      litC: ['#ffb260', '#ff9440', '#ffdcae', '#d6e4ff'].map((h) => tint(LITAcc, h)), door: tint(PLAINAcc, '#6a4630'), gdoor: tint(PLAINAcc, '#c8c8c4'), fascia: tint(PLAINAcc, '#e4e0d8'), metal: tint(PLAINAcc, '#8b8f93'), brick: new Acc(), step: tint(PLAINAcc, '#a9a6a0'),
      mPole: plain('#3d4246', { roughness: 0.45, metalness: 0.7 }), mLens: plain('#fff6dc', { emissive: new T.Color('#ffe2a8'), emissiveIntensity: 0, roughness: 0.3 }),
      mCar: plain('#ffffff', { roughness: 0.25, metalness: 0.55 }), mCarGlass: plain('#141b22', { roughness: 0.05, metalness: 0.8 }), mTyre: plain('#1b1b1c', { roughness: 0.9 }), mCarLamp: plain('#f2f2ea', { emissive: new T.Color('#fff0d0'), emissiveIntensity: 0.2 }),
      mSign: (() => { const k = 'sign'; if (!PM.has(k)) { const m = new T.MeshStandardMaterial({ map: signTex(), roughness: 0.4, side: T.DoubleSide }); m.userData.cached = true; PM.set(k, m); } return PM.get(k); })(),
      mLit: litMat('lit', '#ffffff'), mTV: litMat('tv', '#6f98ff'),
      mPool: (() => { const k = 'pool'; if (!PM.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr2 = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr2.addColorStop(0, 'rgba(255,214,150,1)'); gr2.addColorStop(0.45, 'rgba(255,190,120,0.45)'); gr2.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr2; g.fillRect(0, 0, 128, 128); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); m.userData.cached = true; PM.set(k, m); } return PM.get(k); })(),
      mFence: plain('#7b6248', { roughness: 0.9 }),
      mWood: plain('#5c4a3a', { roughness: 0.95 }), mWire: plain('#1c1c1e', { roughness: 0.6 }), mZebra: plain('#eeeeea', { roughness: 0.75, off: [-3, -6] }),
      mCross: (() => { const k = 'cross'; if (!PM.has(k)) { const m = new T.MeshStandardMaterial({ map: crossTex(), roughness: 0.4, side: T.DoubleSide }); m.userData.cached = true; PM.set(k, m); } return PM.get(k); })(),
      mMail: plain('#2f5d3a', { roughness: 0.5, metalness: 0.4 }), mBin: plain('#3e4a3f', { roughness: 0.7 }),
    };
    const old = view.root.children.filter((o) => o.userData && o.userData.part === 'env-neighbors' && !o.userData.glL);
    const had = view._glNbHad || (view._glNbHad = {}); if (old.length) had.nb = true;
    if (had.nb) {
      const list = ((view.env && view.env.houses) || houses(c)).map((h) => Object.assign({}, h));
      // persidengiantys namai (i-env vietos šone) atstumiami vienas nuo kito išilgai gatvės – tolyn nuo sklypo
      const mid = (c.tmin + c.tmax) / 2;
      for (let pass = 0; pass < 3; pass++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a2 = list[i], b2 = list[j], gw = (o) => o.w / 2 + (o.gar ? 400 : 0) + 250;
        if (Math.abs(a2.dc - b2.dc) < (a2.d + b2.d) / 2 + 300 && Math.abs(a2.tc - b2.tc) < gw(a2) + gw(b2)) {
          const mv = Math.abs(b2.tc - mid) >= Math.abs(a2.tc - mid) ? b2 : a2, o2 = mv === b2 ? a2 : b2, sg = mv.tc >= mid ? 1 : -1;
          mv.tc = o2.tc + sg * (gw(a2) + gw(b2) + 50);
        }
      }
      list.forEach((h) => { try { house(c, h, A, lv); } catch (e) { console.error('GRAFIKA-L namas', e); } });
      // sodai: priekyje medis ir krūmai prie fasado, gale – medis / eglė (N.GL.trees)
      if (N.GL.trees && N.GL.trees.plant) {
        const gr = rng(list.length * 31 + Math.round(c.tmin)), pl = [], F = c.F, sitePoly = N.sitePolygon(p), fence = new Acc();
        list.forEach((h) => {
          const at = (s2, od) => { const q = c.at(h.tc + s2, h.dc + od); return [M(q[0]), M(ground(p, q[0], q[1])), M(q[1])]; };
          const put = (s2, od, k, sc, sx, rot) => {
            // ne ant kito namo (i-env vietos kartais greta / persidengia) ir ne sklype
            const tt = h.tc + s2, dd = h.dc + od, R0 = k === 'krumas' || k === 'gyvatvore' ? 50 : 260;
            if (list.some((o) => Math.abs(tt - o.tc) < o.w / 2 + R0 + (o.gar ? 400 : 0) && Math.abs(dd - o.dc) < o.d / 2 + R0)) return;
            if (N.G.inPoly(c.at(tt, dd), sitePoly)) return;
            const [x, y, z] = at(s2, od); pl.push({ x, y: y - 0.05, z, rot: rot != null ? rot : gr() * 6.28, s: sc, sx, k, c: new T.Color(SPC[k] || '#6f9448').offsetHSL((gr() - 0.5) * 0.05, 0, (gr() - 0.5) * 0.08) }); };
          const fd = h.face * (h.d / 2 + 380);
          const fsp = ['azuolas', 'berzas', 'obelis', 'obelis'][Math.floor(gr() * 4)];
          put((gr() < 0.5 ? -1 : 1) * h.w * 0.32, fd, fsp, fsp === 'obelis' ? 0.9 + gr() * 0.3 : 0.7 + gr() * 0.25);
          const nb = lv === 'low' ? 2 : 4;
          for (let i = 0; i < nb; i++) put(-h.w / 2 + 120 + (i + 0.5) * (h.w - 240) / nb + (gr() - 0.5) * 60, h.face * (h.d / 2 + 85), 'krumas', 0.55 + gr() * 0.3);
          // gyvatvorė sklypo priekyje (≈ 60 % namų), su tarpu takui ties durimis; Žemoje – kas antram
          if (gr() < (lv === 'low' ? 0.3 : 0.6)) {
            const lineD = h.face > 0 ? -75 : 1215, od = lineD - h.dc, ds = -h.w / 2 + h.w / Math.max(2, Math.round(h.w / 320)) / 2, hs = 0.85 + gr() * 0.35;
            for (let s2 = -h.w / 2 - 250; s2 < h.w / 2 + 250; s2 += 200) if (Math.abs(s2 + 100 - ds) > 170) put(s2 + 100, od, 'gyvatvore', hs, 2.02, Math.atan2(-F.u[1], F.u[0]));
          }
          // šoninės sklypo tvoros (mediniai stulpeliai + 2 skersiniai), Vid. / Aukšta
          if (lv !== 'low') {
            const lineD = h.face > 0 ? -60 : 1200, back = h.dc - h.face * (h.d / 2 + 900), C0 = c.at(h.tc, h.dc);
            [-1, 1].forEach((sg) => {
              const sS = sg * (h.w / 2 + 320 + (h.gar && sg === h.face ? 380 : 0)), oa = lineD - h.dc, ob = back - h.dc, n2 = Math.ceil(Math.abs(ob - oa) / 250);
              for (let k2 = 0; k2 < n2; k2++) {
                const o0 = oa + (ob - oa) * (k2 / n2), o1 = oa + (ob - oa) * ((k2 + 1) / n2), mq = c.at(h.tc + sS, (h.dc + o0 + h.dc + o1) / 2);
                if (N.G.inPoly(mq, sitePoly) || list.some((o) => o !== h && Math.abs(h.tc + sS - o.tc) < o.w / 2 + 100 && Math.abs((h.dc + o0 + h.dc + o1) / 2 - o.dc) < o.d / 2 + 100)) continue;
                const pq = c.at(h.tc + sS, h.dc + o0), gp = M(ground(p, pq[0], pq[1])), gm = M(ground(p, mq[0], mq[1]));
                obox(fence, C0, F.u, F.n, sS - 5, sS + 5, o0 - 5, o0 + 5, gp - 0.05, gp + 1.15, 'nNuUt');
                [0.45, 0.95].forEach((hy) => obox(fence, C0, F.u, F.n, sS - 2.5, sS + 2.5, Math.min(o0, o1), Math.max(o0, o1), gm + hy, gm + hy + 0.09, 'uUtb'));
              }
            });
          }
          put((gr() - 0.5) * h.w * 0.6, -h.face * (h.d / 2 + 450 + gr() * 200), ['egle', 'pusis', 'obelis', 'azuolas', 'berzas'][Math.floor(gr() * 5)], 0.65 + gr() * 0.3);
          if (lv !== 'low' && gr() < 0.6) put((gr() - 0.5) * h.w, -h.face * (h.d / 2 + 300), 'obelis', 0.8 + gr() * 0.3);
        });
        N.GL.trees.plant(view, pl).forEach((m) => { view.root.add(m); R.push(m); });
        const fm = mesh(fence.geo(), A.mFence, 'gl-gardens'); if (fm) { view.root.add(fm); R.push(fm); }
      }
      old.forEach((o) => { view.root.remove(o); o.geometry && o.geometry.dispose(); });
      if (N.GL.ao && c.aoPolys.length) { const am = N.GL.ao.stripMesh(p, c.aoPolys, 100, 2, view); if (am) { view.root.add(am); R.push(am); } }
      const put = (acc, mat) => { const m = mesh(acc.geo(), mat, 'env-neighbors'); if (m) { view.root.add(m); R.push(m); } };
      const vc = (m, o) => { const k = 'vc-' + m.uuid; if (!PM.has(k)) { const c2 = m.clone(); c2.vertexColors = true; c2.color = new T.Color(1, 1, 1); Object.assign(c2, o || {}); c2.userData = Object.assign({}, m.userData, { cached: true }); PM.set(k, c2); } return PM.get(k); };
      put(A.wallAll, vc(tm({ tex: 'plaster', color: '#ffffff', id: 'gl-wall-w' }, '#ffffff')));
      const putR = (acc, mat) => { const m = mesh(acc.geo(), mat, 'env-neighbors'); if (m) { m.userData.glRoof = 1; view.root.add(m); R.push(m); } };
      putR(A.roofTile, vc(tm({ tex: 'rooftile', color: '#ffffff', id: 'gl-roof-tile-w' }, '#ffffff')));
      putR(A.roofSeam, vc(tm({ tex: 'seam', color: '#ffffff', id: 'gl-roof-seam-w' }, '#ffffff'), { roughness: 0.6, metalness: 0.55 })); // skarda – matomas dangaus atspindys (buvo šiurkštumas 1,0 – plokščia)
      put(A.plainAll, (() => { const k = 'plainAll'; if (!PM.has(k)) { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 }); m.userData.cached = true; PM.set(k, m); } return PM.get(k); })());
      const FX = { brick0: ['brick', '#9b5a44'], brick1: ['brick', '#b38a6a'], wood: ['wood', '#8a6a4a'], woodD: ['wood', '#4e4a45'] };
      Object.keys(A.wallX).forEach((k) => put(A.wallX[k], tm({ tex: FX[k][0], color: FX[k][1], id: 'gl-fac-' + k }, FX[k][1])));
      put(A.solar, plain('#1b2540', { roughness: 0.15, metalness: 0.6, off: [-2, -4] }));
      put(A.drive, tm({ tex: 'paving', color: '#a39e95', id: 'gl-drive' }, '#a39e95')); 
      put(A.glass, plain('#2f4352', { roughness: 0.03, metalness: 0.9, envMapIntensity: 1.6, off: [-2, -4] })); put(A.glassLit, A.mLit); put(A.glassTV, A.mTV);
      { const pm = mesh(A.porch.geo(), A.mPool, 'env-neighbors'); if (pm) { pm.castShadow = pm.receiveShadow = false; pm.renderOrder = 2; view.root.add(pm); R.push(pm); } }
      put(A.brick, tm({ tex: 'brick', color: '#8a5a48', id: 'env-brick' }, '#8a5a48'));
    }
    const SR = [];
    try { street(c, A, lv, SR); } catch (e) { console.error('GRAFIKA-L gatvė', e); }
    SR.forEach((m) => { view.root.add(m); R.push(m); });
    view._glLens = A.mLens; view._glLit = A.mLit; view._glTV = A.mTV; view._glPool = A.mPool;
    // įvažiavimai – į tankios žolės kaukę (žemėlapis perstatomas vieną kartą po rebuild)
    view._glDriveKeep = c.driveKeep;
    if (c.driveKeep.length && view._glGrassMap && !view._glGrassMap.drive && N.GL.grass) { try { view._glGrassMap.tex.dispose(); view._glGrassMap = null; N.GL.grass.build(view); if (view._glGrassMap) view._glGrassMap.drive = true; } catch (e) { console.error('GRAFIKA-L įvažiavimai', e); } }
    if (N.GL.season) N.GL.season(view);
    view._glNbInfo = { houses: had.nb, meshes: R.length };
  }
  P.rebuild = function (...a) {
    this._glDriveKeep = null; // ankstesnio projekto įvažiavimai – ne į naują žolės kaukę
    const r = _rebuild.apply(this, a);
    this._glNb = []; this._glNbHad = null;
    try { build(this); } catch (e) { console.error('GRAFIKA-L kaimynai', e); }
    return r;
  };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) {
    const prev = this.gfxLevel, r = al0.apply(this, arguments);
    try { if (prev && prev !== lv && this.root && this._glNb && this._glNb.length) { build(this); } } catch (e) { console.error('GRAFIKA-L kaimynai', e); }
    return r;
  };
  // naktį šviestuvų gaubtai šviečia
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view) => { const m = view._glLens; if (!m) return; const nt = view.ls ? view.ls.night : 0, e = nt > 0.25 ? 2.2 * nt : 0; if (m.emissiveIntensity !== e) m.emissiveIntensity = e; const L = view._glLit, el = Math.max(0, (nt - 0.15) / 0.85) * 1.1; if (L && L.emissiveIntensity !== el) L.emissiveIntensity = el;
    const TV = view._glTV; if (TV) { const t = performance.now() / 1000, f = el > 0 ? el * 0.75 * (0.55 + 0.25 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.2 * Math.sin(t * 13.7 + Math.sin(t * 0.7) * 3)) : 0; TV.emissiveIntensity = f; } /* be priverstinio perpiešimo – mirga, kai vaizdas ir taip piešiamas */ const Pp = view._glPool, op = Math.max(0, (nt - 0.3) / 0.7) * 0.55; if (Pp) { Pp.opacity = op; Pp.visible = op > 0.01; } });
  N.GL.neighbours = { build, houses };
})();
