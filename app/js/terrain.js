/* Namo konfigūratorius — sklypo reljefas ir stogo langai (be THREE, naudojama plane, 3D ir sąmatoje).
   Aukščiai – cm nuo ±0,00 (1 aukšto grindų). Natūralus lygus sklypas yra −45 cm.
   Modelis:
     p.site.points   = [{id, x, y, z}]   aukščio taškai (cm)
     p.site.slope    = 'flat' | 'street' | 'yard' | 'hill' | 'slope10' | 'slope20'   (paskutinis pasirinktas šablonas)
     p.site.street   = 'S' | 'N' | 'E' | 'W' | null   gatvės pusė (S = plano apačia, +y)
     p.site.neighbors= true | false      kaimyninių namų tūriai
     p.site.walkout  = true | false      rūsio išėjimas į kiemą (žemoje pusėje iškasama iki rūsio grindų)
     p.roof.windows  = [{id, x, y, preset, kind, w, h}]  stoglangiai / frontonėliai / kupolai (plano cm)
   Visi laukai neprivalomi: be jų sklypas lygus, stogas be langų. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const BASE = -45; // natūralios žemės aukštis lygiame sklype
  const MARGIN = 120; // horizontali aikštelė aplink namą, cm
  const RET = 100; // nuo tokio aukščių skirtumo statoma atraminė sienutė
  const WALKOUT = 450; // rūsio išėjimo kiemo gylis, cm
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  N.SLOPE_PRESETS = {
    flat: { name: 'Lygus' },
    street: { name: 'Nuolydis į gatvę' },
    yard: { name: 'Nuolydis į kiemą' },
    hill: { name: 'Kalva' },
    slope10: { name: 'Šlaitas 10 %' },
    slope20: { name: 'Šlaitas 20 %' },
  };
  N.STREET_SIDES = { S: 'Apačioje', N: 'Viršuje', W: 'Kairėje', E: 'Dešinėje' };

  /* ---------- Stogo langai ---------- */
  N.ROOF_WIN = {
    'sky-78x118': { kind: 'skylight', name: 'Stoglangis 78×118', short: '78×118', w: 78, h: 118, price: 'STD-10' },
    'sky-78x140': { kind: 'skylight', name: 'Stoglangis 78×140', short: '78×140', w: 78, h: 140, price: 'LAN-15' },
    'sky-114x118': { kind: 'skylight', name: 'Stoglangis 114×118', short: '114×118', w: 114, h: 118, price: 'STD-14' },
    'dormer-gable': { kind: 'dormer', style: 'gable', name: 'Frontonėlis su dvišlaičiu stogeliu', short: 'Dvišlaitis', w: 200, price: 'STO-08' },
    'dormer-shed': { kind: 'dormer', style: 'shed', name: 'Frontonėlis su vienšlaičiu stogeliu', short: 'Vienšlaitis', w: 260, price: 'STO-08', mult: 1.15 },
    'dome-100': { kind: 'flat-dome', name: 'Plokščio stogo stoglangis 100×100', short: '100×100', w: 100, h: 100, price: 'STD-15' },
    'dome-140': { kind: 'flat-dome', name: 'Plokščio stogo stoglangis 140×140', short: '140×140', w: 140, h: 140, price: 'STD-15', mult: 1.6 },
  };
  N.roofWindows = (p) => (p.roof && Array.isArray(p.roof.windows) ? p.roof.windows : []);
  /** Ar stogas tinka šiai stogo lango rūšiai. */
  N.roofWinAllowed = (p, kind) => {
    const rt = N.ROOF_TYPES[(p.roof || {}).type] || {};
    if (kind === 'flat-dome') return !!rt.flat && (p.roof.type !== 'green');
    return !rt.flat;
  };
  // 3D registruoja stogo plokštumas ir pritaikytas langų vietas – planas jas naudoja orientacijai.
  const planeReg = new WeakMap();
  N.setRoofPlanes = (p, data) => planeReg.set(p, Object.assign({ rev: p._rev }, data));
  N.getRoofPlanes = (p) => { const d = planeReg.get(p); return d && d.rev === p._rev ? d : null; };
  /** Nuolydžio kryptis plane taške (vienetinis vektorius žemyn šlaitu) arba null. */
  N.roofSlopeDir = (p, x, y) => {
    const d = planeReg.get(p);
    if (!d) return null;
    for (const pl of d.planes) if (pl.dir && G.inPoly([x, y], pl.poly)) return pl.dir;
    return null;
  };

  /* ---------- Sklypas ---------- */
  const polyOk = (q) => Array.isArray(q) && q.length >= 3 && q.every((v) => v && isFinite(v[0]) && isFinite(v[1]));
  /** Sklypo stačiakampis; jei sklypas daugiakampis – jo gaubiantis stačiakampis. */
  const siteOf = (p) => {
    const s = p.site || {};
    if (polyOk(s.poly)) { const b = G.bbox(s.poly); return { x: b.x0, y: b.y0, w: b.x1 - b.x0, d: b.y1 - b.y0 }; }
    return { x: s.x != null ? s.x : -900, y: s.y != null ? s.y : -700, w: s.w || 3000, d: s.d || 2400 };
  };
  /* ---------- Sklypo riba (p.site.poly – neprivaloma; be jos sklypas stačiakampis x,y,w,d) ---------- */
  /** Sklypo ribos taškai (plano cm, laikrodžio rodyklės kryptimi arba prieš – nesvarbu). */
  N.sitePolygon = (p) => {
    const s = p.site || {};
    if (polyOk(s.poly)) return s.poly.map((v) => [v[0], v[1]]);
    const S = siteOf(p);
    return G.rectPts(S.x, S.y, S.w, S.d);
  };
  N.siteIsPoly = (p) => polyOk((p.site || {}).poly);
  /** Sklypo plotas, m². */
  N.siteArea = (p) => G.absArea(N.sitePolygon(p)) / 1e4;
  /** Po ribos keitimo: x, y, w, d = ribos gaubiantis stačiakampis (seni skaičiavimai lieka teisingi apytiksliai). */
  N.siteSync = (p) => {
    const s = p.site || {};
    if (!polyOk(s.poly)) return;
    const b = G.bbox(s.poly);
    s.x = Math.round(b.x0); s.y = Math.round(b.y0); s.w = Math.round(b.x1 - b.x0); s.d = Math.round(b.y1 - b.y0);
  };
  /** Mažiausias atstumas nuo namo išorinio kontūro iki sklypo ribos, cm (neigiamas – namas išeina už ribos). null – namo nėra. */
  N.siteBoundaryDist = (p) => {
    const poly = N.sitePolygon(p);
    const e = ((p.settings && p.settings.extWall) || 40) / 2;
    const house = [];
    p.levels.forEach((l) => N.levelPolys(p, l.idx).forEach((q) => house.push(q)));
    if (!house.length) return null;
    let best = Infinity;
    const edgeD = (v) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, G.proj(poly[i], poly[(i + 1) % poly.length], v).d); return d; };
    house.forEach((q) => q.forEach((v) => {
      const d = edgeD(v) - e;
      best = Math.min(best, G.inPoly(v, poly) ? d : -Math.abs(d) - 2 * e);
    }));
    // įgaubti sklypo kampai, įlendantys į namą
    poly.forEach((v) => { if (house.some((q) => G.inPoly(v, q))) best = Math.min(best, -1); });
    return best;
  };

  /** Namo stačiakampis (išorinis sienų paviršius), įskaitant rūsius. */
  function houseRect(p) {
    const pts = [];
    p.levels.forEach((l) => { if (l.idx <= 0) N.levelPolys(p, l.idx).forEach((q) => q.forEach((v) => pts.push(v))); });
    if (!pts.length) return null;
    const b = G.bbox(pts), e = (p.settings && p.settings.extWall) / 2 || 20;
    return { x0: b.x0 - e, y0: b.y0 - e, x1: b.x1 + e, y1: b.y1 + e };
  }
  const distRect = (r, x, y) => {
    const dx = Math.max(r.x0 - x, 0, x - r.x1), dy = Math.max(r.y0 - y, 0, y - r.y1);
    return Math.hypot(dx, dy);
  };

  /** Mažiausių kvadratų plokštuma z = a·x + b·y + c. */
  function fitPlane(pts) {
    let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, sz = 0, sxz = 0, syz = 0;
    const n = pts.length;
    pts.forEach((q) => { sxx += q.x * q.x; sxy += q.x * q.y; syy += q.y * q.y; sx += q.x; sy += q.y; sz += q.z; sxz += q.x * q.z; syz += q.y * q.z; });
    const A = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], B = [sxz, syz, sz];
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(A);
    if (Math.abs(D) < 1e-6 * Math.max(1, Math.abs(sxx * syy))) return { a: 0, b: 0, c: sz / n };
    const col = (k) => A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)));
    return { a: det(col(0)) / D, b: det(col(1)) / D, c: det(col(2)) / D };
  }

  const cache = new WeakMap();
  /** Paruošti reljefo duomenys (kešuojami pagal p._rev). */
  function info(p) {
    const c = cache.get(p);
    if (c && c.rev === p._rev) return c;
    const s = p.site || {};
    const pts = (s.points || []).filter((q) => isFinite(q.x) && isFinite(q.y) && isFinite(q.z));
    const plane = pts.length >= 3 ? fitPlane(pts) : { a: 0, b: 0, c: BASE };
    const res = pts.map((q) => ({ x: q.x, y: q.y, r: q.z - (plane.a * q.x + plane.b * q.y + plane.c) }));
    const site = siteOf(p);
    const rect = houseRect(p);
    const basements = p.levels.filter((l) => l.idx < 0 && N.levelPolys(p, l.idx).length).map((l) => l.idx);
    const fnd = (p.exterior && p.exterior.foundation) || 'PAM-01';
    const I = { rev: p._rev, pts, plane, res, site, rect, basements, fnd, flat: !pts.length, lowSide: null, zb: null };
    cache.set(p, I);
    if (rect && basements.length && s.walkout) {
      const lo = Math.min(...basements);
      I.zb = N.levelZ(p, lo) - 5;
      const mid = (a, b) => (a + b) / 2;
      const nat = (x, y) => natural(p, x, y, I);
      const sides = {
        S: nat(mid(rect.x0, rect.x1), rect.y1 + 200), N: nat(mid(rect.x0, rect.x1), rect.y0 - 200),
        W: nat(rect.x0 - 200, mid(rect.y0, rect.y1)), E: nat(rect.x1 + 200, mid(rect.y0, rect.y1)),
      };
      I.lowSide = Object.keys(sides).sort((a, b) => sides[a] - sides[b])[0];
    }
    return I;
  }

  /** Natūrali žemė (be namo aikštelės), cm. Už sklypo ribų – kraštų aukščiai. */
  function natural(p, x, y, I) {
    I = I || info(p);
    if (I.flat) return BASE;
    const S = I.site;
    x = Math.max(S.x, Math.min(S.x + S.w, x));
    y = Math.max(S.y, Math.min(S.y + S.d, y));
    let z = I.plane.a * x + I.plane.b * y + I.plane.c;
    if (I.res.length) {
      let sw = 1 / (1000 * 1000), sr = 0;
      for (const q of I.res) {
        const d2 = (q.x - x) ** 2 + (q.y - y) ** 2;
        const w = 1 / (d2 + 80 * 80);
        sw += w; sr += w * q.r;
      }
      z += sr / sw;
    }
    return z;
  }

  /** Aikštelės aukštis prie namo, kai natūrali žemė – nat. */
  function platform(p, x, y, nat, I) {
    if (I.zb != null && I.lowSide) {
      const r = I.rect, ext = MARGIN;
      const onLow = { S: y > r.y1 && x > r.x0 - ext && x < r.x1 + ext, N: y < r.y0 && x > r.x0 - ext && x < r.x1 + ext, W: x < r.x0 && y > r.y0 - ext && y < r.y1 + ext, E: x > r.x1 && y > r.y0 - ext && y < r.y1 + ext }[I.lowSide];
      if (onLow) return Math.min(nat, I.zb);
    }
    if (I.fnd === 'PAM-02' && !I.basements.length) return Math.max(-45, Math.min(nat, -15));
    return Math.min(nat, -15);
  }

  /** Aikštelės stačiakampis: namas + paraštės (žemoje pusėje su rūsio išėjimu – platesnis kiemas). */
  function padRect(I) {
    const r = I.rect, m = { S: MARGIN, N: MARGIN, W: MARGIN, E: MARGIN };
    if (I.zb != null && I.lowSide) m[I.lowSide] = WALKOUT;
    return { x0: r.x0 - m.W, x1: r.x1 + m.E, y0: r.y0 - m.N, y1: r.y1 + m.S };
  }

  /** Suformuota žemė (su aikštele aplink namą), cm. */
  function ground(p, x, y) {
    const I = info(p);
    const nat = natural(p, x, y, I);
    if (!I.rect) return nat;
    if (I.flat && I.zb == null) return nat; // lygus sklypas: −45 visur (aikštelė sutampa)
    const P = I.pad || (I.pad = padRect(I));
    const d = distRect(P, x, y);
    const pl = platform(p, x, y, nat, I);
    if (d <= 0) return pl;
    const dz = nat - pl;
    if (Math.abs(dz) < 0.5) return nat;
    if (dz > RET) return nat; // atraminė sienutė ties aikštelės kraštu
    const t = smooth(d / (60 + 1.6 * Math.abs(dz)));
    return pl + dz * t;
  }

  /** Atraminės sienutės aikštelės kraštu: [{a, b, top:[za,zb], bot:[za,zb]}] (cm). */
  function retainingWalls(p) {
    const I = info(p);
    if (!I.rect || (I.flat && I.zb == null)) return [];
    const P = I.pad || (I.pad = padRect(I));
    const path = [];
    const edge = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 40)); for (let k = 0; k < n; k++) path.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); };
    edge(P.x1, P.y1, P.x0, P.y1); edge(P.x0, P.y1, P.x0, P.y0); edge(P.x0, P.y0, P.x1, P.y0); edge(P.x1, P.y0, P.x1, P.y1);
    const out = [];
    const n = path.length;
    // šiek tiek už krašto – ten jau natūrali žemė
    const zs = path.map(([x, y]) => { const nat = natural(p, x, y, I); const xi = Math.max(P.x0, Math.min(P.x1, x)), yi = Math.max(P.y0, Math.min(P.y1, y)); return { nat, pl: platform(p, xi, yi, natural(p, xi, yi, I), I) }; });
    for (let i = 0; i < n; i++) {
      const a = path[i], b = path[(i + 1) % n], za = zs[i], zb = zs[(i + 1) % n];
      if (za.nat - za.pl > RET || zb.nat - zb.pl > RET) out.push({ a, b, top: [za.nat, zb.nat], bot: [za.pl, zb.pl] });
    }
    return out;
  }

  /** Žemės darbai: iškasa ir užpylimas, m³ (be namo pėdsako). */
  function earthworks(p) {
    const I = info(p);
    if (!I.rect || (I.flat && I.zb == null)) return { cut: 0, fill: 0 };
    const S = I.site, st = 50;
    let cut = 0, fill = 0;
    const r = I.rect, R = MARGIN + 1000;
    const x0 = Math.max(S.x, r.x0 - R), x1 = Math.min(S.x + S.w, r.x1 + R), y0 = Math.max(S.y, r.y0 - R), y1 = Math.min(S.y + S.d, r.y1 + R);
    for (let x = x0 + st / 2; x < x1; x += st) {
      for (let y = y0 + st / 2; y < y1; y += st) {
        const inH = x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
        // po namu: rūsio iškasa skaičiuojama atskirai (PAM-04); po plokšte žemė lyginama iki −45, po juostiniais/poliais – nekeičiama
        if (inH && (I.basements.length || I.fnd !== 'PAM-02')) continue;
        const d = (inH ? BASE : ground(p, x, y)) - natural(p, x, y, I);
        if (d > 0) fill += d; else cut -= d;
      }
    }
    const k = (st * st) / 1e6; // cm³ → m³: (st² cm² · cm) / 1e6
    return { cut: (cut * k), fill: (fill * k) };
  }

  /** Šablonų taškai (3×3 tinklelis sklype). */
  function presetPoints(p, key) {
    const S = siteOf(p);
    const r = houseRect(p) || { x0: S.x + S.w / 2, x1: S.x + S.w / 2, y0: S.y + S.d / 2, y1: S.y + S.d / 2 };
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    const side = (p.site && p.site.street) || 'S';
    const dir = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[side];
    const depth = side === 'S' || side === 'N' ? S.d : S.w;
    let g = 0; // aukščio kritimas cm/cm link gatvės
    if (key === 'street') g = 150 / depth;
    else if (key === 'yard') g = -150 / depth;
    else if (key === 'slope10') g = 0.1;
    else if (key === 'slope20') g = 0.2;
    if (key === 'flat') return [];
    const out = [];
    for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
      const x = S.x + S.w * fx, y = S.y + S.d * fy;
      let z = BASE - g * ((x - cx) * dir[0] + (y - cy) * dir[1]);
      if (key === 'hill') {
        const ex = Math.abs(fx - 0.5) * 2, ey = Math.abs(fy - 0.5) * 2;
        z = BASE - 130 * Math.min(1, Math.hypot(ex, ey) / 1.2);
        if (fx === 0.5 && fy === 0.5) { out.push({ id: N.uid('e'), x: cx, y: cy, z: BASE }); continue; }
      }
      out.push({ id: N.uid('e'), x: Math.round(x), y: Math.round(y), z: Math.round(z / 5) * 5 });
    }
    return out;
  }

  /** Horizontalės (marching squares) natūraliai žemei sklype. */
  function contours(p) {
    const I = info(p);
    if (I.flat) return { step: 0, segs: [] };
    const S = I.site;
    const nx = 70, ny = Math.max(10, Math.round((70 * S.d) / S.w));
    const dx = S.w / nx, dy = S.d / ny;
    const Z = [];
    let zmin = Infinity, zmax = -Infinity;
    for (let j = 0; j <= ny; j++) {
      const row = [];
      for (let i = 0; i <= nx; i++) { const z = natural(p, S.x + i * dx, S.y + j * dy, I); row.push(z); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
      Z.push(row);
    }
    const range = zmax - zmin;
    const step = range > 600 ? 100 : range > 200 ? 50 : 25;
    const segs = [];
    for (let lv = Math.ceil(zmin / step) * step; lv <= zmax; lv += step) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const c = [Z[j][i], Z[j][i + 1], Z[j + 1][i + 1], Z[j + 1][i]];
        const P = [[S.x + i * dx, S.y + j * dy], [S.x + (i + 1) * dx, S.y + j * dy], [S.x + (i + 1) * dx, S.y + (j + 1) * dy], [S.x + i * dx, S.y + (j + 1) * dy]];
        const hits = [];
        for (let k = 0; k < 4; k++) {
          const a = c[k], b = c[(k + 1) % 4];
          if ((a < lv) !== (b < lv)) { const t = (lv - a) / (b - a); const A = P[k], B = P[(k + 1) % 4]; hits.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
        }
        if (hits.length === 2) segs.push([hits[0], hits[1], lv]);
        else if (hits.length === 4) { segs.push([hits[0], hits[1], lv]); segs.push([hits[2], hits[3], lv]); }
      }
    }
    if (polyOk((p.site || {}).poly)) {
      const poly = p.site.poly;
      return { step, segs: segs.filter(([a, b]) => G.inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], poly)), zmin, zmax };
    }
    return { step, segs, zmin, zmax };
  }

  const fmtZ = (z) => {
    const m = z / 100;
    const s = (m >= 0 ? '+' : '−') + Math.abs(m).toFixed(2).replace('.', ',');
    return Math.abs(m) < 0.005 ? '±0,00' : s;
  };

  N.Terrain = { BASE, MARGIN, info, padRect: (p) => { const I = info(p); return I.rect ? I.pad || (I.pad = padRect(I)) : null; }, natural: (p, x, y) => natural(p, x, y), ground, platform: (p, x, y) => { const I = info(p); return platform(p, x, y, natural(p, x, y, I), I); }, houseRect, retainingWalls, earthworks, presetPoints, contours, fmtZ, siteOf, isFlat: (p) => info(p).flat && info(p).zb == null };
})();
