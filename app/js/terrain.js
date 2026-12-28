/* Namo konfigūratorius — sklypo reljefas ir stogo langai (be THREE, naudojama plane, 3D ir sąmatoje).
   Aukščiai – cm nuo ±0,00 (1 aukšto grindų). Natūralus lygus sklypas yra −45 cm.
   Modelis:
     p.site.points   = [{id, x, y, z, src?}]   aukščio taškai (cm); src 'grid' – visi taškai sudaro stačiakampį tinklelį → glotni interpoliacija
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
  const TOPSOIL = 25; // augalinio sluoksnio storis, cm (savininko sprendimas D3-B 2026-12-20; LT tipinė vertė – prielaida)
  const MARGIN = 120; // horizontali aikštelė aplink namą, cm
  const EMBED_MIN = 35; // cm: žemė 2 m nuo namo aukščiau grindų pagrindo (−15) bent per tiek – pusė laikoma įkasta, kai įjungta p.site.embed
  const RET = 30; // CED-02: aukščių skirtumas > 30 cm → atraminė sienelė (p.site.talus – šlaitai iki 1 m)
  const RET_TALUS = 100;
  /* CED-02 pamatai ir įšalas. Įšalo gylis Lietuvoje 1,0–1,2 m (RSN 156-94 „Statybinė klimatologija“ – grunto įšalo gyliai;
     pamato pado gylio reikalavimas – LST EN 1997-1 „Eurokodas 7“, 6.4 p.). TODO-patikrinti: konkretų įšalo gylį vietovei ir šildomo pastato mažinimą. */
  const FROST_DEF = 120;
  N.FROST_SRC = 'LT įšalo gylis 1,0–1,2 m (RSN 156-94 „Statybinė klimatologija“; pado gylis – LST EN 1997-1, 6.4 p.) – prielaida, tikslinama'; // TODO-patikrinti vietovės įšalo gylį
  const STEP_H = 30; // pakopinių pamatų pakopos aukštis, cm
  const STEP_L = 100; // mažiausias pakopos ilgis, cm
  /** „1 pakopa, 2 pakopos, 10 pakopų“ (lietuvių k. daugiskaita). */
  N.ltPlural = N.ltPlural || ((n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 9 && (m100 < 11 || m100 > 19) ? few : many; });
  const WALKOUT = 450; // rūsio išėjimo kiemo gylis, cm
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  N.SLOPE_PRESETS = {
    flat: { name: 'Lygus' },
    street: { name: 'Nuolydis į gatvę' },
    yard: { name: 'Nuolydis į kiemą' },
    hill: { name: 'Kalva' },
    slope: { name: 'Šlaitas' },
    bowl: { name: 'Dauba' },
    terraces: { name: 'Terasos' },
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
    const zones = (p.rooms || []).filter((r) => (r.level || 0) === 0 && isFinite(r.grade) && r.grade !== null && r.pts && r.pts.length >= 3 && N.isOutdoor && N.isOutdoor(r))
      .map((r) => ({ id: r.id, name: r.name, pts: r.pts, z: +r.grade, bb: G.bbox(r.pts) }));
    // garažo grindys (nuleistos iki žemės) guli ant užpilo: šlaite po jomis žemė – ties namo pagrindu (be rūsio po namu)
    const garages = basements.length || !N.Arch ? [] : (p.rooms || []).filter((r) => (r.level || 0) === 0 && r.type === 'garage' && r.pts && r.pts.length >= 3 && N.Arch.floorOff(p, r) === N.Arch.GARAGE_DROP).map((r) => r.pts);
    const I = { rev: p._rev, pts, plane, res, site, rect, basements, garages, fnd, flat: !pts.length, lowSide: null, zb: null, zones, ret: s.talus ? RET_TALUS : RET, lat: lattice(pts) };
    cache.set(p, I);
    try { I.zIn = basements.length ? N.levelZ(p, Math.min(...basements)) - 40 : -45; } catch (e) { I.zIn = -45; } // žemė po namu: žemiau žemiausio rūsio grindų (KRITIKA K18 / K23)
    I.ramps = [];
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
    // Namas įkastas į šlaitą (p.site.embed): pakiloje pusėje aikštelės ir atraminės sienelės nėra – gruntas remiasi į namo sieną (rūsys / cokolis = atraminė siena)
    if (rect && s.embed && !(I.flat && I.zb == null)) {
      const mid = (a, b) => (a + b) / 2, nat = (x, y) => natural(p, x, y, I);
      const hi = { S: nat(mid(rect.x0, rect.x1), rect.y1 + 200), N: nat(mid(rect.x0, rect.x1), rect.y0 - 200), W: nat(rect.x0 - 200, mid(rect.y0, rect.y1)), E: nat(rect.x1 + 200, mid(rect.y0, rect.y1)) };
      const em = {}; let any = false;
      Object.keys(hi).forEach((k) => { if (hi[k] > -15 + EMBED_MIN) { em[k] = hi[k]; any = true; } });
      I.embed = any ? em : null;
    }
    I.ramps = rampsOf(p, I);
    return I;
  }

  /* ---------- Taškų tinklelis (src: 'grid') – glotni interpoliacija ----------
     Visi aukščio taškai pažymėti src 'grid' ir sudaro pilną (nebūtinai tolygų) stačiakampį tinklelį → paviršius eina per kiekvieną tašką
     (kubinė monotoninė Ermito kreivė pagal x, paskui y; liestinės – baigtiniai skirtumai). Kitų taškų (rankiniai, geodezija) IDW elgsena nekeičiama. */
  function lattice(pts) {
    if (pts.length < 4 || !pts.every((q) => q.src === 'grid')) return null;
    const xs = [...new Set(pts.map((q) => Math.round(q.x)))].sort((a, b) => a - b), ys = [...new Set(pts.map((q) => Math.round(q.y)))].sort((a, b) => a - b);
    if (xs.length < 2 || ys.length < 2 || xs.length * ys.length !== pts.length) return null;
    const z = ys.map(() => xs.map(() => null));
    for (const q of pts) { const i = xs.indexOf(Math.round(q.x)), j = ys.indexOf(Math.round(q.y)); if (z[j][i] != null) return null; z[j][i] = q.z; }
    return { xs, ys, z };
  }
  /** Kubinė Ermito interpoliacija vienoje ašyje (nelygiais žingsniais). */
  function herm(ts, vs, t) {
    const n = ts.length;
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    const d = (k) => (vs[k + 1] - vs[k]) / (ts[k + 1] - ts[k]);
    const m = (k) => { // monotoninė (Fritsch–Carlson) liestinė: plokščiose vietose 0, be peršaudymo; tiesėje – tikslus nuolydis
      if (k <= 0) return d(0);
      if (k >= n - 1) return d(n - 2);
      const d0 = d(k - 1), d1 = d(k);
      if (d0 * d1 <= 0) return 0;
      const h0 = ts[k] - ts[k - 1], h1 = ts[k + 1] - ts[k], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / d0 + w2 / d1);
    };
    return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * m(i + 1);
  }
  /** Tinklelio langas aplink t: tik 4 gretimi mazgai kiekvienoje ašyje (+ jų kaimynai liestinėms) – O(1) net su 1 m tinkleliu. */
  function seg(ts, t) { if (t <= ts[0]) return 0; let lo = 0, hi = ts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] <= t) lo = m; else hi = m; } return lo; }
  function latticeZ(L, x, y) {
    const j = seg(L.ys, y), i = seg(L.xs, x), ya = Math.max(0, j - 1), yb = Math.min(L.ys.length, j + 3), xa = Math.max(0, i - 1), xb = Math.min(L.xs.length, i + 3);
    const xs = L.xs.slice(xa, xb), vs = [];
    for (let r = ya; r < yb; r++) vs.push(herm(xs, L.z[r].slice(xa, xb), x));
    return herm(L.ys.slice(ya, yb), vs, y);
  }

  /** Natūrali žemė (be namo aikštelės), cm. Už sklypo ribų – kraštų aukščiai. */
  function natural(p, x, y, I) {
    I = I || info(p);
    if (I.flat) return BASE;
    const S = I.site;
    x = Math.max(S.x, Math.min(S.x + S.w, x));
    y = Math.max(S.y, Math.min(S.y + S.d, y));
    if (I.lat) return latticeZ(I.lat, x, y);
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
      const e0 = 45; // KRITIKA K23: nuleistas gruntas prasideda nuo pat sienos paviršiaus (anksčiau – po ~1–20 cm: žolė uždengdavo rūsio langus)
      const onLow = { S: y > r.y1 - e0 && x > r.x0 - ext && x < r.x1 + ext, N: y < r.y0 + e0 && x > r.x0 - ext && x < r.x1 + ext, W: x < r.x0 + e0 && y > r.y0 - ext && y < r.y1 + ext, E: x > r.x1 - e0 && y > r.y0 - ext && y < r.y1 + ext }[I.lowSide];
      if (onLow) return Math.min(nat, I.zb);
    }
    if (I.garages.length && I.garages.some((q) => G.inPoly([x, y], q))) return BASE;
    if (I.rect && inRect(I.rect, x, y)) return Math.min(nat, I.zIn != null ? I.zIn : -45); // KRITIKA K18: po namu žemė visada žemiau grindų pagrindo (garaže neauga žolė)
    if (I.fnd === 'PAM-02' && !I.basements.length) return Math.max(-45, Math.min(nat, -15));
    return Math.min(nat, -15);
  }

  /** Aikštelės stačiakampis: namas + paraštės (žemoje pusėje su rūsio išėjimu – platesnis kiemas). */
  function padRect(I) {
    const r = I.rect, m = { S: MARGIN, N: MARGIN, W: MARGIN, E: MARGIN };
    if (I.zb != null && I.lowSide) m[I.lowSide] = WALKOUT;
    if (I.embed) Object.keys(I.embed).forEach((k) => { if (k !== I.lowSide) m[k] = 0; });
    return { x0: r.x0 - m.W, x1: r.x1 + m.E, y0: r.y0 - m.N, y1: r.y1 + m.S };
  }

  const inRect = (r, x, y) => r && x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
  const inBB = (b, x, y, m) => x >= b.x0 - m && x <= b.x1 + m && y >= b.y0 - m && y <= b.y1 + m;
  const polyDist = (pts, q) => { let d = Infinity; for (let i = 0; i < pts.length; i++) d = Math.min(d, G.proj(pts[i], pts[(i + 1) % pts.length], q).d); return d; };
  /** Lyginta zona, kurioje yra taškas (ne po namu), arba null. */
  function zoneAt(I, x, y) {
    if (!I.zones.length || inRect(I.rect, x, y)) return null;
    for (let k = I.zones.length - 1; k >= 0; k--) { const Z = I.zones[k]; if (inBB(Z.bb, x, y, 0) && G.inPoly([x, y], Z.pts)) return Z; }
    return null;
  }
  /** Suformuota žemė su lygintomis zonomis (p.rooms[].grade): zonoje – jos lygis; prie krašto, kai skirtumas ≤ RET, – šlaitelis. */
  function ground(p, x, y) {
    const I = info(p), g = ground1(p, x, y, I);
    return I.ramps && I.ramps.length ? applyRamps(I, x, y, g) : g;
  }
  function ground1(p, x, y, I) {
    if (!I.zones.length) return ground0(p, x, y, I);
    const Z = zoneAt(I, x, y);
    if (Z) return Z.z;
    let g = ground0(p, x, y, I);
    if (inRect(I.rect, x, y)) return g;
    for (const Q of I.zones) {
      const w0 = 60 + 1.6 * I.ret;
      if (!inBB(Q.bb, x, y, w0)) continue;
      const dz = g - Q.z;
      if (Math.abs(dz) > I.ret || Math.abs(dz) < 0.5) continue;
      const d = polyDist(Q.pts, [x, y]), w = 60 + 1.6 * Math.abs(dz);
      if (d < w) g = Q.z + dz * smooth(d / w);
    }
    return g;
  }
  /** Žemė be zonų (natūrali + namo aikštelė), cm. */
  function ground0(p, x, y, I) {
    const nat = natural(p, x, y, I);
    if (!I.rect) return nat;
    if (I.flat && I.zb == null) return nat; // lygus sklypas: −45 visur (aikštelė sutampa)
    const P = I.pad || (I.pad = padRect(I));
    const d = distRect(P, x, y);
    const pl = platform(p, x, y, nat, I);
    if (d <= 0) return pl;
    const dz = nat - pl;
    if (Math.abs(dz) < 0.5) return nat;
    if (dz > I.ret || dz < -I.ret) return nat; // atraminė sienutė ties aikštelės kraštu
    const t = smooth(d / (60 + 1.6 * Math.abs(dz)));
    return pl + dz * t;
  }


  /* ---------- Įkastos nuovažos (požeminio garažo, rūsio įvažiavimo): p.site.objects kind 'ramp' ----------
     geom.pts – ašis nuo įvažiavimo (žemės lygyje) iki garažo durų; cfg: w (plotis, cm, numatyta 300), z1 (grindų aukštis gale, cm nuo ±0,00), z0 (pradžios aukštis; nėra – žemė pradžioje),
     wall (true – atraminės sienutės šonuose, false – šlaitai 1 : talus), talus (horizontalus ilgis vienam aukščio vienetui, 1,5).
     Žemė (N.Terrain.ground) koridoriuje = nuovažos paviršius (z0 → z1 tiesiškai pagal ilgį), už koridoriaus pereina į natūralią žemę (sienutė ~12 cm, šlaitas – talus × gylis).
     N.Terrain.rampCut(p, { from, to | dir + length, w, floorZ, wall, mat }) – sukuria nuovažą (viena funkcija iš P E3); N.Terrain.rampInfo(p, obj) – kiekiai ir nuolydis. */
  function rampsOf(p, I) {
    const objs = ((p.site && p.site.objects) || []).filter((o) => o.kind === 'ramp' && o.geom && Array.isArray(o.geom.pts) && o.geom.pts.length >= 2 && o.geom.pts.every((v) => v && isFinite(v[0]) && isFinite(v[1])));
    return objs.map((o) => {
      const P = o.geom.pts, cum = [0];
      for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + G.dist(P[i - 1], P[i]));
      const c = o.cfg || {}, L = cum[cum.length - 1];
      if (!(L > 20)) return null;
      const z0 = c.z0 != null && isFinite(c.z0) ? +c.z0 : ground1(p, P[0][0], P[0][1], I), z1 = c.z1 != null && isFinite(c.z1) ? +c.z1 : z0 - L * 0.12;
      const wall = c.wall !== false && !(p.site && p.site.talus && c.wall == null);
      return { id: o.id, P, cum, L, w: Math.max(150, Math.min(800, c.w || 300)), z0, z1, wall, talus: c.talus > 0 ? c.talus : 1.5 };
    }).filter(Boolean);
  }
  /** Artimiausias ašies taškas: { d, s (atstumas išilgai, cm), z (nuovažos grindys) }. */
  function rampNear(R, x, y) {
    let best = null;
    for (let i = 0; i < R.P.length - 1; i++) {
      const a = R.P[i], b = R.P[i + 1], pr = G.proj(a, b, [x, y]);
      if (!best || pr.d < best.d) best = { d: pr.d, s: R.cum[i] + pr.tc * (R.cum[i + 1] - R.cum[i]), i };
    }
    best.z = R.z0 + (R.z1 - R.z0) * (best.s / R.L);
    return best;
  }
  function applyRamps(I, x, y, g) {
    if (I.rect && inRect(I.rect, x, y)) return g; // po namu – namo žemės darbai
    for (const R of I.ramps) {
      const b = rampNear(R, x, y), hw = R.w / 2;
      if (b.d <= hw) { g = b.z; continue; }
      const run = R.wall ? 12 : Math.max(20, Math.abs(g - b.z) * R.talus), du = b.d - hw;
      if (du < run) g = b.z + (g - b.z) * (du / run);
    }
    return g;
  }
  /** Nuovažos kiekiai: { len, slope (%), cut (m³ iškasos su grunto išvežimu), wallLen (m), wallArea (m²), area (m² dangos), depth (cm, giliausias), warn }. */
  function rampInfo(p, o) {
    const I = info(p), R = I.ramps.find((r) => r.id === (o && o.id || o));
    if (!R) return null;
    const step = 25, n = Math.max(2, Math.ceil(R.L / step)), ds = R.L / n, hw = R.w / 2;
    let cut = 0, wallL = 0, wallA = 0, depth = 0;
    const at = (s) => { // taškas ir kryptis ašyje
      let i = 0; while (i < R.P.length - 2 && R.cum[i + 1] < s) i++;
      const a = R.P[i], b = R.P[i + 1], l = R.cum[i + 1] - R.cum[i] || 1, t = Math.max(0, Math.min(1, (s - R.cum[i]) / l)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      return { c: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u };
    };
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * ds, q = at(s), fl = R.z0 + (R.z1 - R.z0) * (s / R.L), nat = [1, -1].map((sg) => ground1(p, q.c[0] - sg * q.u[1] * (hw + 15), q.c[1] + sg * q.u[0] * (hw + 15), I));
      const nc = ground1(p, q.c[0], q.c[1], I), hc = Math.max(0, nc - fl);
      depth = Math.max(depth, hc);
      let area = R.w * hc;
      nat.forEach((ng) => {
        const h = Math.max(0, ng - fl);
        if (R.wall) { if (h > 0.5) { wallL += ds / 100; wallA += (h * ds) / 1e4; } } else area += 0.5 * h * h * R.talus;
      });
      cut += (area * ds) / 1e6;
    }
    return { len: Math.round(R.L) / 100, slope: Math.round(((R.z0 - R.z1) / R.L) * 1000) / 10, cut: Math.round(cut * 100) / 100, wallLen: Math.round(wallL * 100) / 100, wallArea: Math.round(wallA * 100) / 100, area: Math.round(((R.L * R.w) / 1e4) * 100) / 100, depth: Math.round(depth), z0: Math.round(R.z0), z1: Math.round(R.z1), wall: R.wall,
      warn: Math.abs((R.z0 - R.z1) / R.L) > 0.15 ? 'Nuolydis > 15 % – nuovažai statu (įprasta riba ~15 %; tikslina projektuotojas): ilginkite nuovažą arba mažinkite gylį.' : null };
  }
  const RAMP_MAX_SLOPE = 0.15;
  /** Sukuria nuovažos objektą (kviečia P E3 požeminiam garažui): opts { from:[x,y] (įvažiavimo pradžia), to:[x,y] arba dir:[dx,dy] + length (cm), w (cm, 300), floorZ (cm nuo ±0,00; numatyta −300), wall (true), mat }.
      Grąžina { ok, id, obj, info } arba { ok:false, msg }. Vienas p._rev padidinimas; commit kviečia kvietėjas (N.App.commit()). */
  function rampCut(p, opts) {
    const o = opts || {}, S = N.Core && N.Core.site;
    if (!S || !o.from || !isFinite(o.from[0])) return { ok: false, msg: 'Reikia pradžios taško from: [x, y] (cm).' };
    const fz = o.floorZ != null ? +o.floorZ : -300;
    let to = o.to;
    if (!to) {
      const d = o.dir || [0, 1], l = Math.hypot(d[0], d[1]) || 1, I0 = info(p), z0 = ground1(p, o.from[0], o.from[1], I0);
      const len = o.length > 0 ? o.length : Math.ceil(Math.abs(z0 - fz) / RAMP_MAX_SLOPE / 10) * 10; // ilgis pagal 15 % ribą
      to = [o.from[0] + (d[0] / l) * len, o.from[1] + (d[1] / l) * len];
    }
    const obj = S.add(p, { kind: 'ramp', geom: { t: 'line', pts: [o.from.slice(0, 2), to.slice(0, 2)] }, cfg: Object.assign({ w: o.w || 300, z1: fz, wall: o.wall !== false }, o.mat ? { mat: o.mat } : {}) });
    p._rev = (p._rev || 0) + 1;
    return { ok: true, id: obj.id, obj, info: rampInfo(p, obj), to };
  }

  /** Atraminės sienelės: aikštelės kraštu ir lygintų zonų kraštais, kur aukščių skirtumas > RET.
      [{a, b, top:[za,zb], bot:[za,zb], n (į aukštesnę pusę), zone, h (vid. aukštis cm), L (cm)}] */
  function retainingWalls(p) {
    const I = info(p);
    if (I.rw) return I.rw;
    const out = [], emb = { L: 0, A: 0, hMax: 0 };
    const push = (a, b, za, zb, nIn) => {
      const L = G.dist(a, b); if (L < 1) return;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let n = [-u[1], u[0]];
      if (n[0] * nIn[0] + n[1] * nIn[1] < 0) n = [-n[0], -n[1]]; // n – į aukštesnę pusę
      const top = [Math.max(za[0], za[1]), Math.max(zb[0], zb[1])], bot = [Math.min(za[0], za[1]), Math.min(zb[0], zb[1])];
      out.push({ a, b, top, bot, n, zone: za[2] || null, h: (top[0] - bot[0] + top[1] - bot[1]) / 2, L });
    };
    if (I.rect && !(I.flat && I.zb == null)) {
      const P = I.pad || (I.pad = padRect(I));
      const cx = (P.x0 + P.x1) / 2, cy = (P.y0 + P.y1) / 2;
      const path = [];
      const edge = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 40)); for (let k = 0; k < n; k++) path.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); };
      edge(P.x1, P.y1, P.x0, P.y1); edge(P.x0, P.y1, P.x0, P.y0); edge(P.x0, P.y0, P.x1, P.y0); edge(P.x1, P.y0, P.x1, P.y1);
      const n = path.length;
      const zs = path.map(([x, y]) => { const nat = natural(p, x, y, I); const xi = Math.max(P.x0, Math.min(P.x1, x)), yi = Math.max(P.y0, Math.min(P.y1, y)); return { nat, pl: platform(p, xi, yi, natural(p, xi, yi, I), I) }; });
      for (let i = 0; i < n; i++) {
        let a = path[i], b = path[(i + 1) % n], za = zs[i], zb = zs[(i + 1) % n];
        const ea = Math.abs(za.nat - za.pl) - I.ret, eb = Math.abs(zb.nat - zb.pl) - I.ret;
        if (ea > 0 || eb > 0) {
          // TK-263: kai slenkstį (RET) viršija tik vienas atkarpos galas – sienelė iki tiesiškai interpoliuoto slenksčio taško, ne visa 40 cm atkarpa
          if (ea <= 0 || eb <= 0) {
            const t = ea / (ea - eb); // 0…1 nuo a iki slenksčio taško
            const lerp = (u, v) => u + (v - u) * t;
            const c = [lerp(a[0], b[0]), lerp(a[1], b[1])], zc = { nat: lerp(za.nat, zb.nat), pl: lerp(za.pl, zb.pl) };
            if (ea > 0) { b = c; zb = zc; } else { a = c; za = zc; }
          }
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], outw = [m[0] - cx, m[1] - cy];
          if (I.embed) { // įkasta pusė – tai namo siena: sienelė nestatoma, kaupiamas įkastos sienos ilgis ir aukštis
            const sd = Math.abs(m[1] - P.y1) < 1 ? 'S' : Math.abs(m[1] - P.y0) < 1 ? 'N' : Math.abs(m[0] - P.x0) < 1 ? 'W' : Math.abs(m[0] - P.x1) < 1 ? 'E' : null;
            if (sd && I.embed[sd]) { const hh = ((za.nat - za.pl) + (zb.nat - zb.pl)) / 2, L2 = G.dist(a, b); emb.L += L2 / 100; emb.A += (L2 / 100) * Math.max(0, hh) / 100; emb.hMax = Math.max(emb.hMax, za.nat - za.pl, zb.nat - zb.pl); continue; }
          }
          const cutSide = za.nat + zb.nat > za.pl + zb.pl; // natūrali žemė aukščiau – laikoma išorė
          push(a, b, [za.nat, za.pl], [zb.nat, zb.pl], cutSide ? outw : [-outw[0], -outw[1]]);
        }
      }
    }
    // lygintų zonų kraštai
    I.zones.forEach((Z) => {
      const P = Z.pts, cw = G.area(P) > 0;
      for (let i = 0; i < P.length; i++) {
        const a0 = P[i], b0 = P[(i + 1) % P.length], L = G.dist(a0, b0); if (L < 5) continue;
        const u = [(b0[0] - a0[0]) / L, (b0[1] - a0[1]) / L];
        let no = [-u[1], u[0]];
        const mq = [(a0[0] + b0[0]) / 2 + no[0] * 2, (a0[1] + b0[1]) / 2 + no[1] * 2];
        if (G.inPoly(mq, P)) no = [-no[0], -no[1]];
        const k = Math.max(1, Math.ceil(L / 40));
        const pt = (t) => [a0[0] + u[0] * L * t, a0[1] + u[1] * L * t];
        const outZ = (q) => { const qo = [q[0] + no[0] * 3, q[1] + no[1] * 3]; if (inRect(I.rect, qo[0], qo[1])) return null; const Zo = zoneAt(I, qo[0], qo[1]); return Zo ? Zo.z : ground0(p, qo[0], qo[1], I); };
        for (let j = 0; j < k; j++) {
          let a = pt(j / k), b = pt((j + 1) / k);
          let ga = outZ(a), gb = outZ(b);
          if (ga == null || gb == null) continue;
          const ea = Math.abs(Z.z - ga) - I.ret, eb = Math.abs(Z.z - gb) - I.ret;
          if (ea <= 0 && eb <= 0) continue;
          if (ea <= 0 || eb <= 0) { // TK-263: iki interpoliuoto slenksčio taško
            const t = ea / (ea - eb), c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], gc = ga + (gb - ga) * t;
            if (ea > 0) { b = c; gb = gc; } else { a = c; ga = gc; }
          }
          const hiIn = Z.z * 2 > ga + gb;
          push(a, b, [Z.z, ga, Z.id], [Z.z, gb], hiIn ? [-no[0], -no[1]] : no);
        }
        void cw;
      }
    });
    (I.ramps || []).filter((R) => R.wall).forEach((R) => { // nuovažų šoninės sienutės: nuo natūralios žemės iki nuovažos grindų
      const hw = R.w / 2, n = Math.max(1, Math.ceil(R.L / 40));
      const pt = (s) => { let i = 0; while (i < R.P.length - 2 && R.cum[i + 1] < s) i++; const a = R.P[i], b = R.P[i + 1], l = R.cum[i + 1] - R.cum[i] || 1, t = (s - R.cum[i]) / l; return { c: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
      [1, -1].forEach((sg) => {
        for (let j = 0; j < n; j++) {
          const A = pt((R.L * j) / n), B = pt((R.L * (j + 1)) / n), off = (q, d) => [q.c[0] - sg * q.u[1] * d, q.c[1] + sg * q.u[0] * d];
          const fa = R.z0 + (R.z1 - R.z0) * (j / n), fb = R.z0 + (R.z1 - R.z0) * ((j + 1) / n);
          const ga = ground1(p, off(A, hw + 15)[0], off(A, hw + 15)[1], I), gb = ground1(p, off(B, hw + 15)[0], off(B, hw + 15)[1], I);
          if (ga - fa <= I.ret && gb - fb <= I.ret) continue;
          push(off(A, hw), off(B, hw), [ga, fa], [gb, fb], [-sg * A.u[1], sg * A.u[0]]);
        }
      });
    });
    I.embedInfo = I.embed ? { L: emb.L, A: emb.A, hMax: Math.max(0, emb.hMax), hAvg: emb.L > 0 ? (emb.A / emb.L) * 100 : 0, sides: Object.keys(I.embed) } : null;
    I.rw = out;
    return out;
  }
  /** Atraminių sienelių suvestinė: ilgis m, plotas m² (su 30 cm pagrindu), didžiausias aukštis cm. */
  function wallSummary(p) {
    const rw = retainingWalls(p);
    let L = 0, A = 0, hMax = 0;
    rw.forEach((w) => { L += w.L / 100; A += (w.L / 100) * ((w.h + 30) / 100); hMax = Math.max(hMax, w.top[0] - w.bot[0], w.top[1] - w.bot[1]); });
    const em = info(p).embedInfo; // įkastos namo sienos dalis kainuojama kaip atraminė (gruntinio slėgio, hidroizoliacijos ir drenažo reikalavimai)
    if (em && em.A > 0) { L += em.L; A += em.A + (em.L * 30) / 100; hMax = Math.max(hMax, em.hMax); }
    return { n: rw.length + (em && em.L > 0 ? 1 : 0), L, A, hMax, hAvg: L > 0 ? (A / L) * 100 - 30 : 0, embed: em || null };
  }

  /** Ašies padalijimas integravimui: [a0, a1] skaidomas lūžio taškais (namo, aikštelės, zonų kraštai), kiekvienas intervalas –
      į lygius ≤ st langelius. → [[centras, plotis]]. TK-261: langeliai suderinti su kraštais (anksčiau 50 cm tinklelis nuo sklypo
      kampo kirto namo ir aikštelės kraštus – šlaito pavyzdyje +21,6 %). */
  function cells1(a0, a1, brk, st) {
    const b = [a0, a1].concat(brk.filter((v) => isFinite(v) && v > a0 + 0.5 && v < a1 - 0.5)).sort((u, v) => u - v);
    const out = [];
    for (let i = 0; i + 1 < b.length; i++) {
      const L = b[i + 1] - b[i]; if (L < 0.5) continue;
      const n = Math.max(1, Math.ceil(L / st - 1e-9)), w = L / n;
      for (let k = 0; k < n; k++) out.push([b[i] + w * (k + 0.5), w]);
    }
    return out;
  }
  /** Žemės darbai: iškasa ir užpylimas, m³.
      cut / fill – aikštelė, perėjimai ir lygintos zonos (be namo pėdsako); house – po namu (grindys ant grunto: plokštė PAM-02 ir
      juostiniai pamatai PAM-01 – žemė lyginama iki grindų pagrindo −45 cm; poliai ir rūsys – atskirai); cutAll / fillAll – visa suma.
      Lygintos zonos integruojamos 10 cm tinkleliu zonos viduje, likusi dalis – ≤ 25 cm langeliais,
      suderintais su namo, aikštelės ir zonų kraštais. */
  function earthworks(p) {
    const I = info(p);
    if (I.ew) return I.ew;
    const res = { cut: 0, fill: 0, zones: [], pad: { cut: 0, fill: 0 }, house: { cut: 0, fill: 0, topsoil: 0 }, cutAll: 0, fillAll: 0 };
    I.ew = res;
    if (!I.rect && !I.zones.length) return res;
    const S = I.site;
    // zonos
    I.zones.forEach((Z) => {
      const st = 10, b = Z.bb;
      let c = 0, f = 0;
      for (let x = Math.floor(b.x0 / st) * st + st / 2; x < b.x1; x += st) {
        for (let y = Math.floor(b.y0 / st) * st + st / 2; y < b.y1; y += st) {
          if (zoneAt(I, x, y) !== Z) continue;
          const d = Z.z - natural(p, x, y, I);
          if (d > 0) f += d; else c -= d;
        }
      }
      const k = (st * st) / 1e6;
      res.zones.push({ id: Z.id, name: Z.name, z: Z.z, cut: c * k, fill: f * k, area: G.absArea(Z.pts) / 1e4 });
    });
    // aikštelė, perėjimai ir po namu
    const flatNoPad = I.flat && I.zb == null;
    if (!(flatNoPad && !I.zones.length)) {
      const st = 25;
      let cut = 0, fill = 0, hc = 0, hf = 0, ht = 0;
      const r = I.rect, R = MARGIN + 1000;
      let x0 = S.x, x1 = S.x + S.w, y0 = S.y, y1 = S.y + S.d;
      if (!I.zones.length && r) { x0 = Math.max(S.x, r.x0 - R); x1 = Math.min(S.x + S.w, r.x1 + R); y0 = Math.max(S.y, r.y0 - R); y1 = Math.min(S.y + S.d, r.y1 + R); }
      const P = r ? I.pad || (I.pad = padRect(I)) : null;
      const bx = [], by = [];
      if (r) bx.push(r.x0, r.x1, P.x0, P.x1), by.push(r.y0, r.y1, P.y0, P.y1);
      I.zones.forEach((Z) => { bx.push(Z.bb.x0, Z.bb.x1); by.push(Z.bb.y0, Z.bb.y1); });
      const CX = cells1(x0, x1, bx, st), CY = cells1(y0, y1, by, st);
      // TK-262: po namu su grindimis ant grunto (PAM-02 ir PAM-01) žemė lyginama iki grindų pagrindo −45 cm; poliai – nekeičiama, rūsys – PAM-04 atskirai
      const levelUnder = !I.basements.length && (I.fnd === 'PAM-02' || I.fnd === 'PAM-01');
      for (const [x, wx] of CX) {
        for (const [y, wy] of CY) {
          if (zoneAt(I, x, y)) continue;
          const inH = inRect(r, x, y);
          if (inH && !levelUnder) continue;
          const nat = natural(p, x, y, I);
          const d = ((inH ? (flatNoPad ? nat : BASE) : ground(p, x, y)) - nat) * wx * wy;
          if (inH) {
            if (d > 0) hf += d;
            else {
              // D3 (savininko sprendimas, variantas B): po namu iškasamas ir augalinis sluoksnis, kurį jau nuima PAR-04 – iškasos tūris
              // mažinamas sluoksnio tūriu (ne daugiau nei iškasos gylis toje vietoje)
              const dep = -d / (wx * wy), tv = Math.min(dep, TOPSOIL) * wx * wy;
              hc += -d - tv; ht += tv;
            }
          } else if (d > 0) fill += d; else cut -= d;
        }
      }
      res.pad = { cut: cut / 1e6, fill: fill / 1e6 }; // cm³ → m³
      res.house = { cut: hc / 1e6, fill: hf / 1e6, topsoil: ht / 1e6 }; // topsoil – augalinio sluoksnio tūris (m³), jau išskaičiuotas iš cut (PAR-04 jį nuima)
    }
    res.cut = res.pad.cut + res.zones.reduce((a, z) => a + z.cut, 0);
    res.fill = res.pad.fill + res.zones.reduce((a, z) => a + z.fill, 0);
    res.cutAll = res.cut + res.house.cut;
    res.fillAll = res.fill + res.house.fill;
    return res;
  }

  /** Išorinių sienų ašių kilpos (eilės tvarka aplink namą). */
  function extLoops(p, li) {
    const segs = N.levelGeom(p, li).walls.filter((w) => w.ext && G.dist(w.a, w.b) > 1).map((w) => [w.a, w.b]);
    const near = (u, v) => Math.abs(u[0] - v[0]) < 3 && Math.abs(u[1] - v[1]) < 3;
    const used = new Array(segs.length).fill(false), loops = [];
    for (let i0 = 0; i0 < segs.length; i0++) {
      if (used[i0]) continue;
      used[i0] = true;
      const loop = [segs[i0][0]];
      let end = segs[i0][1];
      for (let guard = 0; guard < segs.length; guard++) {
        if (near(end, loop[0])) break;
        let k = -1, rev = false;
        for (let j = 0; j < segs.length; j++) { if (used[j]) continue; if (near(segs[j][0], end)) { k = j; break; } if (near(segs[j][1], end)) { k = j; rev = true; break; } }
        if (k < 0) break;
        used[k] = true; loop.push(end); end = rev ? segs[k][0] : segs[k][1];
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return loops;
  }
  /** Juostinio pamato skerspjūvis, m³/m: siena (plotis w m) nuo pado viršaus iki zTop + padas (w + 0,3 m) × 0,3 m (pado altitudė b, cm).
      Inžinerinė prielaida (tipinis pamatas, kaip pjūvyje drawings.js) – tikslinama konstruktoriaus. */
  const FOOT_H = 30, FOOT_W = 30;
  function stripSection(zTop, b, w) { return (Math.max(0, zTop - b - FOOT_H) / 100) * w + (w + FOOT_W / 100) * (FOOT_H / 100); }
  /** Pamatai pagal reljefą ir įšalo gylį (CED-02).
      Taisyklė: pamato padas ≥ Hf žemiau žemiausios gretimos žemės (Hf – p.site.frost, numatyta 120 cm).
      Juostiniai pamatai, kai natūrali žemė po namu skiriasi > 50 cm, – pakopiniai (pakopa 30 cm, ilgis ≥ 1 m). */
  function foundation(p) {
    const I = info(p);
    if (I.fd) return I.fd;
    const s = p.site || {};
    const Hf = [100, 110, 120].includes(+s.frost) ? +s.frost : FROST_DEF;
    const fnd = I.fnd;
    const lo = I.basements.length ? Math.min(...I.basements) : 0;
    const R = { fnd, Hf, lo, rule: `Pamato padas – ne mažiau kaip ${N.fmtN ? N.fmtN(Hf / 100, 1) : Hf / 100} m žemiau žemiausio gretimo žemės paviršiaus. ${N.FROST_SRC}.`, segs: [], profile: [], ok: true, msgs: [], stepped: false, steps: 0, natVar: 0, extraAvg: 0, concrete: 0, concreteFlat: 0, L: 0 };
    I.fd = R;
    if (!N.levelGeom || !N.levelPolys(p, lo).length) return R;
    const zTop = lo < 0 ? N.levelZ(p, lo) - 25 : -20;
    const base0 = lo < 0 ? N.levelZ(p, lo) - 65 : fnd === 'PAM-02' ? -80 : fnd === 'PAM-03' ? -450 : -150;
    const ew = ((p.settings && p.settings.extWall) || 40), width = ew / 100;
    R.base0 = base0; R.zTop = zTop;
    // gretima žemė prie išorinio kontūro (eilės tvarka aplink namą, kas ≤ 50 cm)
    let natMin = Infinity, natMax = -Infinity, sAt = 0;
    extLoops(p, lo).forEach((P) => {
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], L = G.dist(a, b); if (L < 10) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        let n = [u[1], -u[0]];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (G.inPoly([m[0] + n[0] * 5, m[1] + n[1] * 5], P)) n = [-n[0], -n[1]];
        const k = Math.max(1, Math.ceil(L / 50)), off = ew / 2 + 30;
        for (let j = 0; j < k; j++) {
          const t = (j + 0.5) / k, q = [a[0] + u[0] * L * t, a[1] + u[1] * L * t];
          const qo = [q[0] + n[0] * off, q[1] + n[1] * off];
          const gr = ground(p, qo[0], qo[1]), nat = natural(p, q[0], q[1], I);
          natMin = Math.min(natMin, nat); natMax = Math.max(natMax, nat);
          R.profile.push({ s: sAt + L * t, len: L / k, g: gr, nat, zr: gr - Hf, q });
        }
        sAt += L;
      }
    });
    R.L = sAt / 100;
    if (!R.profile.length) return R;
    R.natVar = natMax - natMin;
    const zrMin = Math.min(...R.profile.map((q) => q.zr));
    if (fnd === 'PAM-03' && lo >= 0) {
      R.profile.forEach((q) => (q.base = base0));
      R.msgs.push('Poliai ~4,5 m – pado gylis gerokai žemiau įšalo; rostverkas virš žemės – su šiltinimu.');
    } else if (fnd === 'PAM-02' && lo >= 0) {
      R.profile.forEach((q) => (q.base = base0));
      R.frostProtected = true;
      R.msgs.push('Šiltinta plokštė – sekli, įšalo apsauga horizontaliu XPS sparnu aplink pastatą (LST EN ISO 13793; prielaida – tikslinama); gylio taisyklė netaikoma.');
      if (R.natVar > 50) { R.ok = false; R.msgs.push(`Žemė po namu skiriasi ${N.fmtN(R.natVar / 100, 2)} m – plokštei reikės aukšto užpylimo. Šlaite tinkamesni juostiniai (pakopiniai) pamatai.`); }
    } else {
      // juostiniai arba rūsio sienų pamatai
      R.stepped = R.natVar > 50;
      if (!R.stepped) {
        const b = Math.min(base0, Math.floor(zrMin / 10) * 10);
        R.profile.forEach((q) => (q.base = b));
      } else {
        R.profile.forEach((q) => (q.base = Math.min(base0, Math.floor(q.zr / STEP_H) * STEP_H)));
        // pakopa ne trumpesnė nei STEP_L: imame gilesnį lygį slankiajame lange
        const P = R.profile, nP = P.length, win = Math.max(1, Math.round(STEP_L / 50 / 2));
        const raw = P.map((q) => q.base);
        P.forEach((q, i) => { let b = raw[i]; for (let d = -win; d <= win; d++) b = Math.min(b, raw[(i + d + nP) % nP]); q.base = b; });
        // gretimų pakopų skirtumas ≤ STEP_H
        for (let it = 0; it < 6; it++) P.forEach((q, i) => { const nb = P[(i + 1) % nP], pb = P[(i - 1 + nP) % nP]; q.base = Math.min(q.base, nb.base + STEP_H, pb.base + STEP_H); });
      }
      const P = R.profile;
      R.steps = R.stepped ? P.reduce((a, q, i) => a + (q.base !== P[(i + 1) % P.length].base ? 1 : 0), 0) : 0;
      if (lo < 0 && P.some((q) => q.base < base0)) R.msgs.push('Rūsio išėjimo pusėje pamatai pagilinti iki įšalo gylio.');
    }
    const P = R.profile;
    P.forEach((q) => { q.ok = q.base <= q.zr + 0.5 || R.frostProtected || (fnd === 'PAM-03' && lo >= 0); });
    if (P.some((q) => !q.ok)) R.ok = false;
    R.baseMin = Math.min(...P.map((q) => q.base)); R.baseMax = Math.max(...P.map((q) => q.base));
    // betonas: pamato siena (plotis = išorinės sienos storis) nuo pado viršaus iki zTop + padas (plotis + 0,3 m, aukštis 0,3 m) – tas pats
    // skerspjūvis kaip pjūvyje (drawings.js: siena zb + 30 … , padas zb … zb + 30, ±15 cm). TK-107: anksčiau sienos aukštis imtas iki pado
    // apačios, t. y. pado sluoksnis 0,3 × plotis skaičiuotas du kartus. Inžinerinė prielaida (tipinis skerspjūvis) – tikslinama konstruktoriaus.
    const sect = (b, wd) => stripSection(zTop, b, wd || width);
    const vol = (bf) => P.reduce((a, q) => a + (q.len / 100) * sect(bf(q)), 0);
    R.section = sect; // m³/m skerspjūvis pagal pado altitudę ir sienos storį m (numatyta – išorinė siena; N.BOM betonui)
    R.concrete = vol((q) => q.base);
    R.concreteFlat = vol(() => R.baseMin);
    R.concrete0 = vol(() => base0);
    R.extraAvg = P.reduce((a, q) => a + (base0 - q.base) * q.len, 0) / (sAt || 1);
    if (lo < 0 && fnd === 'PAM-01') R.strip = stripPart(p, I, Hf);
    return R;
  }
  /** TK-110 (TIKSLUMAS): namas su daliniu rūsiu – pirmo aukšto išorinių sienų dalis, kuri NEsiremia į rūsio sienas, stovi ant juostinių
      pamatų (−150 cm padas), gilinamų iki įšalo kaip namo be rūsio: {L (m), extraAvg (cm), segs}. Rūsio sienų ruožai – rūsio pamatai (PAM-05). */
  function stripPart(p, I, Hf) {
    const g0 = N.groundLevels(p)[0];
    const res = { L: 0, extraAvg: 0, base: -150, base0: -150 };
    if (g0 == null) return res;
    const bw = [];
    I.basements.forEach((li) => N.levelGeom(p, li).walls.forEach((w) => { if (w.kind !== 'fence' && w.kind !== 'rail') bw.push(w); }));
    const onBase = (q, u) => bw.some((w) => { const L = G.dist(w.a, w.b); if (L < 1) return false; const v = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; return Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.02 && G.proj(w.a, w.b, q).d < 2; });
    const ew = (p.settings && p.settings.extWall) || 40, P = [];
    extLoops(p, g0).forEach((Lp) => {
      for (let i = 0; i < Lp.length; i++) {
        const a = Lp[i], b = Lp[(i + 1) % Lp.length], L = G.dist(a, b); if (L < 10) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        let n = [u[1], -u[0]];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (G.inPoly([m[0] + n[0] * 5, m[1] + n[1] * 5], Lp)) n = [-n[0], -n[1]];
        const k = Math.max(1, Math.ceil(L / 50)), off = ew / 2 + 30;
        for (let j = 0; j < k; j++) {
          const t = (j + 0.5) / k, q = [a[0] + u[0] * L * t, a[1] + u[1] * L * t];
          if (onBase(q, u)) continue;
          P.push({ len: L / k, zr: ground(p, q[0] + n[0] * off, q[1] + n[1] * off) - Hf });
        }
      }
    });
    const len = P.reduce((a, q) => a + q.len, 0);
    if (!len) return res;
    const b = Math.min(res.base0, Math.floor(Math.min(...P.map((q) => q.zr)) / 10) * 10);
    return Object.assign(res, { L: len / 100, base: b, extraAvg: res.base0 - b });
  }

  /* ---------- Tikslus režimas (4 užduotis): tinklelis kas 1–20 m su taškų aukščiais ----------
     p.site.grid = { step (cm) }; taškai – p.site.points (src 'grid'), pradinės reikšmės paimtos iš dabartinio paviršiaus (šablono, geodezijos ar ankstesnio tinklelio). */
  const GRID_MAX = 2500;
  function gridNodes(a0, len, step) { const o = []; for (let c = a0; c < a0 + len - step * 0.25; c += step) o.push(Math.round(c)); o.push(Math.round(a0 + len)); return o; }
  /** Tinklelio mazgų skaičius žingsniui (cm). */
  function gridCount(p, step) { const S = siteOf(p); return gridNodes(S.x, S.w, step).length * gridNodes(S.y, S.d, step).length; }
  /** Nauji tinklelio taškai žingsniu step (cm); null – per tankus (> GRID_MAX). */
  function gridPoints(p, step) {
    step = Math.max(100, Math.min(2000, Math.round(step)));
    if (gridCount(p, step) > GRID_MAX) return null;
    const S = siteOf(p), I = info(p), px = gridNodes(S.x, S.w, step), py = gridNodes(S.y, S.d, step), o = [];
    py.forEach((y) => px.forEach((x) => o.push({ id: N.uid('e'), x, y, z: Math.round(natural(p, x, y, I)), src: 'grid' })));
    return o;
  }
  /** Tinklelio ašys, jei visi taškai sudaro pilną tinklelį: { xs, ys, nx, ny, step } arba null. */
  function gridInfo(p) { const I = info(p); return I.lat ? { xs: I.lat.xs, ys: I.lat.ys, nx: I.lat.xs.length, ny: I.lat.ys.length, step: (p.site.grid && p.site.grid.step) || null } : null; }

  /* ---------- Reljefo šablonai (3 užduotis): lygus, šlaitas, kalva, dauba, terasos + aukščių skirtumas (dz, cm) + kryptis ----------
     p.site.relief = { key, dz, dir }: dir – laipsniai pagal laikrodžio rodyklę nuo plano viršaus, ĮKALNĖS → žemyn kryptis (0 = į planą viršuje, 180 = į apačią).
     Kalva ir dauba krypties neturi; terasos – tik 0 / 90 / 180 / 270. Namas lieka ant natūralaus (−0,45) lygio: žemė aukštyn ar žemyn nuo jo. */
  N.RELIEF = {
    flat: { name: 'Lygus', dz: 0, dir: false },
    slope: { name: 'Šlaitas', dz: 150, dir: 8, dir0: 180 },
    hill: { name: 'Kalva', dz: 150, dir: false },
    bowl: { name: 'Dauba', dz: 100, dir: false },
    terraces: { name: 'Terasos', dz: 180, dir: 4, dir0: 180 },
  };
  const dirVec = (deg) => { const a = (deg * Math.PI) / 180; return [Math.sin(a), -Math.cos(a)]; };
  /** Namo centras ir sklypo mazgai (tinklelio ašys eina per namo centrą). */
  function reliefNodes(S, cx, cy) {
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    cx = clamp(cx, S.x + 200, S.x + S.w - 200); cy = clamp(cy, S.y + 200, S.y + S.d - 200);
    const mid = (a, b) => Math.round((a + b) / 2);
    return { cx, cy, px: [S.x, mid(S.x, cx), Math.round(cx), mid(cx, S.x + S.w), S.x + S.w], py: [S.y, mid(S.y, cy), Math.round(cy), mid(cy, S.y + S.d), S.y + S.d] };
  }
  const gridPts = (px, py, zf) => { const o = []; py.forEach((y) => px.forEach((x) => o.push({ id: N.uid('e'), x, y, z: Math.round(zf(x, y) / 5) * 5, src: 'grid' }))); return o; };
  /** Aukščio taškai (tinklelis, src 'grid') pagal šabloną. */
  function reliefPoints(p, o) {
    const key = o.key, D = N.RELIEF[key];
    if (!D || key === 'flat') return [];
    const S = siteOf(p), r = houseRect(p) || { x0: S.x + S.w / 2, x1: S.x + S.w / 2, y0: S.y + S.d / 2, y1: S.y + S.d / 2 };
    const dz = Math.max(0, o.dz != null && isFinite(+o.dz) ? +o.dz : D.dz);
    const { cx, cy, px, py } = reliefNodes(S, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
    if (key === 'hill' || key === 'bowl') {
      const Rx = Math.max(cx - S.x, S.x + S.w - cx, 1), Ry = Math.max(cy - S.y, S.y + S.d - cy, 1), sg = key === 'hill' ? -1 : 1;
      return gridPts(px, py, (x, y) => BASE + sg * (dz * (1 - Math.cos(Math.PI * Math.min(1, Math.hypot((x - cx) / Rx, (y - cy) / Ry))))) / 2);
    }
    let deg = o.dir != null && isFinite(+o.dir) ? +o.dir : D.dir0;
    if (key === 'terraces') deg = Math.round(deg / 90) * 90;
    const v = dirVec(deg);
    if (key === 'slope') {
      const L = Math.max(1, Math.abs(S.w * v[0]) + Math.abs(S.d * v[1])), g = dz / L;
      return gridPts(px, py, (x, y) => BASE - g * ((x - cx) * v[0] + (y - cy) * v[1]));
    }
    // terasos: lygūs ruožai ir ~60 cm pločio šlaitai tarp jų; namas – viename ruože (lygis −0,45)
    const horiz = Math.abs(v[0]) > 0.5, sg = horiz ? v[0] : v[1];
    const L = horiz ? S.w : S.d, a0 = horiz ? S.x : S.y, ah = horiz ? cx : cy;
    const hw = horiz ? (r.x1 - r.x0) / 2 : (r.y1 - r.y0) / 2;
    const u = (c) => (sg > 0 ? c - a0 : a0 + L - c); // atstumas nuo viršutinio krašto žemyn
    const uH = u(ah), n = Math.max(2, Math.min(6, Math.round(dz / 60))), h = dz / (n - 1);
    let b = []; for (let k = 1; k < n; k++) b.push((L * k) / n);
    b = b.map((x) => (x > uH - hw - 150 && x < uH + hw + 150 ? (uH - x < 0 ? uH + hw + 150 : uH - hw - 150) : x)).sort((x, y) => x - y);
    b = b.filter((x, i) => x > 60 && x < L - 60 && (!i || x - b[i - 1] > 130));
    const tread = (uu) => b.filter((x) => uu > x).length, iH = tread(uH);
    const nodes = [0]; b.forEach((x) => nodes.push(x - 30, x + 30)); nodes.push(L);
    const zOf = (uu) => BASE + (iH - tread(uu)) * h;
    const coord = (uu) => Math.round(sg > 0 ? a0 + uu : a0 + L - uu);
    const along = [...new Set(nodes.map(coord))].sort((x, y) => x - y);
    const across = horiz ? [S.y, S.y + S.d] : [S.x, S.x + S.w];
    const val = (c) => zOf(sg > 0 ? c - a0 : a0 + L - c);
    return horiz ? gridPts(along, across, (x) => val(x)) : gridPts(across, along, (x, y) => val(y));
  }

  /** Šablonų taškai (3×3 tinklelis sklype). */
  function presetPoints(p, key, opts) {
    opts = opts || {};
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
    if (N.RELIEF[key]) return reliefPoints(p, Object.assign({ key }, opts));
    const out = [];
    for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
      const x = S.x + S.w * fx, y = S.y + S.d * fy;
      let z = BASE - g * ((x - cx) * dir[0] + (y - cy) * dir[1]);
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

  N.Terrain = { BASE, MARGIN, TOPSOIL, info, padRect: (p) => { const I = info(p); return I.rect ? I.pad || (I.pad = padRect(I)) : null; }, natural: (p, x, y) => natural(p, x, y), ground, platform: (p, x, y) => { const I = info(p); return platform(p, x, y, natural(p, x, y, I), I); }, houseRect, retainingWalls, wallSummary, earthworks, foundation, stripSection, zoneAt: (p, x, y) => zoneAt(info(p), x, y), presetPoints, contours, fmtZ, siteOf, RET, isFlat: (p) => info(p).flat && info(p).zb == null && !info(p).zones.length && !(info(p).ramps || []).length, rampCut, rampInfo, rampsOf: (p) => info(p).ramps };
  /* ---------- Sklypo paruošimo pasiūlymai be AI (6 užduotis) ----------
     Taisyklės pagal natūralaus reljefo aukščių skirtumą po namu (dz): A – aikštelė išlyginama iki grindų pagrindo (−45) su atraminėmis sienutėmis;
     B – cokolinis aukštas: žemė keičiama tik po namu, žemoje pusėje aukštesnis cokolis ir gilesni pamatai; C – aukšti pamatai: poliai, žemė nekeičiama,
     po namu lieka oro tarpas. Kainos – iš tų pačių kainų kodų kaip sąmata (APL-ZEM-01 iškasa, PAR-06 užpylimas, PAM-08 sienutės, PAM-01 / PAM-03 pamatai).
     Kiekviena eilutė: { code, label, qty, unit, eur }. apply = { foundation, talus } (A.applyPrep). */
  const prepPrice = (code, q) => { const pr = (N.PRICES || {})[code]; return pr ? (pr.m + pr.d) * q : 0; };
  function prepOptions(p) {
    const I = info(p), r = I.rect;
    if (!r) return null;
    const Pd = I.pad || (I.pad = padRect(I)), nat = (x, y) => natural(p, x, y, I), L0 = BASE;
    const cells = (R) => { const o = []; for (let y = R.y0 + 25; y < R.y1; y += 50) for (let x = R.x0 + 25; x < R.x1; x += 50) o.push([x, y]); return o; };
    const edge = (R) => { const o = []; for (let x = R.x0 + 25; x < R.x1; x += 50) o.push([x, R.y0], [x, R.y1]); for (let y = R.y0 + 25; y < R.y1; y += 50) o.push([R.x0, y], [R.x1, y]); return o; };
    const cf = (R) => { let cut = 0, fill = 0; cells(R).forEach(([x, y]) => { const d = nat(x, y) - L0; if (d > 0) cut += (d * 2500) / 1e6; else fill += (-d * 2500) / 1e6; }); return { cut, fill }; };
    const zs = cells(r).map(([x, y]) => nat(x, y));
    const dz = Math.round(Math.max(...zs) - Math.min(...zs));
    const out = { dz, basement: I.basements.length > 0, options: [] };
    if (dz < 15 || out.basement) return out;
    const FD = foundation(p), Lstrip = FD.L || 0; // pamatų juostos ilgis – iš foundation()
    const L = (code, label, qty, unit) => ({ code, label, qty: Math.round(qty * 100) / 100, unit, eur: Math.round(prepPrice(code, qty)) });
    const fin = (o) => { o.lines = o.lines.filter((x) => x.qty > 0.005); o.cost = o.lines.reduce((a, x) => a + x.eur, 0); return o; };
    // A
    const a = cf(Pd);
    let wl = 0, wa = 0; edge(Pd).forEach(([x, y]) => { const d = Math.abs(nat(x, y) - L0); if (d > RET) { wl += 0.5; wa += (0.5 * (d + 30)) / 100; } });
    out.options.push(fin({ id: 'A', name: 'Išlyginti aikštelę su atraminėmis sienutėmis', apply: { foundation: 'PAM-01', talus: false },
      lines: [L('APL-ZEM-01', 'Iškasa ir išvežimas', a.cut, 'm³'), L('PAR-06', 'Užpylimas ir sutankinimas', a.fill, 'm³'), L('PAM-08', 'Atraminės sienutės', wa, 'm²'), L('APL-SNT-02', 'Sienučių pamatas', wl, 'm'), L('PAM-01', 'Juostiniai pamatai', Lstrip, 'm')],
      pros: ['Lygi aikštelė aplink namą, paprasti pamatai', 'Namas pastatomas ant vienodo grunto'], cons: ['Daugiausia žemės darbų', `Atraminės sienelės ${N.fmtN ? N.fmtN(wl, 1) : wl} m`], q: { cut: a.cut, fill: a.fill, walls: wl } }));
    // B
    const b = cf(r);
    let pa = 0; edge(r).forEach(([x, y]) => { const ex = Math.max(0, -nat(x, y) - 45); if (ex > 0) pa += (0.5 * ex) / 100; });
    const ext = FD.extraAvg >= 5 ? (Lstrip * FD.extraAvg) / 130 : 0;
    out.options.push(fin({ id: 'B', name: 'Cokolinis aukštas (žemė keičiama tik po namu)', apply: { foundation: 'PAM-01', talus: true },
      lines: [L('APL-ZEM-01', 'Iškasa po namu', b.cut, 'm³'), L('PAR-06', 'Užpylimas po namu', b.fill, 'm³'), L('PAM-08', 'Aukštesnis cokolis žemoje pusėje', pa, 'm²'), L('PAM-01', 'Juostiniai pamatai', Lstrip, 'm'), L('PAM-01', 'Pamatų gilinimas (įšalas, pakopos)', ext, 'm')],
      pros: ['Mažai žemės darbų', 'Natūralus sklypo reljefas aplink namą'], cons: [`Aukštas cokolis žemoje pusėje (+${N.fmtN ? N.fmtN(pa, 1) : pa} m²)`, 'Gilesni pamatai'], q: { cut: b.cut, fill: b.fill, plinth: pa } }));
    // C
    const piles = N.Core && N.Core.piles ? N.Core.piles(p).list.length : 0;
    if (piles) {
      const L0s = (p.levels.find((l) => l.idx === 0) || {}).slab || 30;
      let air = 0, amax = 0; cells(r).forEach(([x, y]) => { const g = Math.max(0, -L0s - nat(x, y)); air += (g * 2500) / 1e6; amax = Math.max(amax, g); });
      out.options.push(fin({ id: 'C', name: 'Aukšti pamatai (poliai, žemė nekeičiama)', apply: { foundation: 'PAM-03', talus: true },
        lines: [L('PAM-03', 'Poliniai pamatai su rostverku', piles, 'vnt')],
        pros: ['Beveik jokių žemės darbų', 'Tinka stačiam šlaitui'], cons: [`Po namu lieka oro tarpas iki ${N.fmtN ? N.fmtN(amax / 100, 2) : amax / 100} m (${N.fmtN ? N.fmtN(air, 1) : air} m³) – uždengti cokolio juosta`], q: { piles, air, airMax: amax } }));
    }
    const best = out.options.reduce((x, y) => (y.cost < x.cost ? y : x));
    out.cheapest = best.id;
    out.options.forEach((o) => { o.cheapest = o.id === best.id; });
    return out;
  }

  /* ---------- Oro tarpas po namu (5 užduotis) ----------
     Tarpas = atstumas nuo grindų konstrukcijos apačios iki žemės po namo kontūru (ten, kur žemė žemesnė). Grindų konstrukcijos apačia: ant grunto
     (PAM-01 / PAM-02) – grindų pagrindas −45 cm, ant polių (PAM-03) – perdangos apačia (−plokštės storis). Rūsio namui tarpo nėra (rūsio sienos).
     { max, avg (tik ≥ 10 cm vietose), area (m²), vol (m³), bottom, piles, cells: [{x, y, gap}] (40 cm tinklelis, 3D žymėjimui), sides: {N,E,S,W} didžiausias tarpas prie sienos } */
  const gapCache = new WeakMap();
  function airGap(p) {
    const c = gapCache.get(p);
    if (c && c.rev === p._rev) return c.v;
    const I = info(p);
    let v = null;
    const lv = p.levels.map((l) => l.idx).filter((i) => i >= 0 && N.levelPolys(p, i).length).sort((a, b) => a - b);
    if (I.rect && lv.length && !I.basements.length) {
      const polys = N.levelPolys(p, lv[0]), piles = I.fnd === 'PAM-03';
      const L0 = p.levels.find((l) => l.idx === 0) || {};
      const bottom = piles ? -(L0.slab || 30) : BASE, ST = 40, r = I.rect;
      const cells = []; let sum = 0, area = 0, vol = 0, max = 0;
      const sides = { N: 0, E: 0, S: 0, W: 0 };
      for (let y = r.y0 + ST / 2; y < r.y1; y += ST) for (let x = r.x0 + ST / 2; x < r.x1; x += ST) {
        if (!polys.some((q) => G.inPoly([x, y], q))) continue;
        const gap = Math.max(0, bottom - ground(p, x, y));
        if (gap < 10) continue;
        cells.push({ x, y, gap });
        sum += gap; area += (ST * ST) / 1e4; vol += (gap * ST * ST) / 1e6; max = Math.max(max, gap);
        if (y < r.y0 + ST) sides.N = Math.max(sides.N, gap);
        if (y > r.y1 - ST) sides.S = Math.max(sides.S, gap);
        if (x < r.x0 + ST) sides.W = Math.max(sides.W, gap);
        if (x > r.x1 - ST) sides.E = Math.max(sides.E, gap);
      }
      v = { max: Math.round(max), avg: cells.length ? Math.round(sum / cells.length) : 0, area: Math.round(area * 10) / 10, vol: Math.round(vol * 10) / 10, bottom, piles, cells, sides };
    }
    gapCache.set(p, { rev: p._rev, v });
    return v;
  }

  /* ---------- Lauko zonos ir namo kontūras (Kritikas 1, KRITINĖ) ----------
     Lauko zona (trinkelės, terasa, veja ...) negali dengti namo kambarių: persidengimas = zonos ploto dalis, kuri patenka į bet kurio aukšto
     (rūsio ir antžeminių) kambario poligoną. Tikrinama mėginių tinkleliu (≥ 10 cm); iki 0,3 m² (prisišliejimas prie sienos ašies) – leidžiama. */
  const OVERLAP_OK = 0.3; // m²
  /** Zonos taškų persidengimo su namo kambariais plotas, m². */
  function zoneOverlap(p, pts, level) {
    if (!polyOk(pts)) return 0;
    const house = [];
    // Aruodas (06, 07): terasa viršutiniame aukšte (ant garažo / 1 a. stogo) – tikrinami tik to paties aukšto kambariai
    (p.rooms || []).forEach((r) => { if (!N.isOutdoor(r) && polyOk(r.pts) && !(level > 0 && (r.level || 0) !== level)) house.push({ pts: r.pts, bb: G.bbox(r.pts) }); });
    if (!house.length) return 0;
    const zb = G.bbox(pts);
    const hit = house.filter((h) => h.bb.x0 < zb.x1 && h.bb.x1 > zb.x0 && h.bb.y0 < zb.y1 && h.bb.y1 > zb.y0);
    if (!hit.length) return 0;
    const x0 = Math.max(zb.x0, Math.min(...hit.map((h) => h.bb.x0))), x1 = Math.min(zb.x1, Math.max(...hit.map((h) => h.bb.x1)));
    const y0 = Math.max(zb.y0, Math.min(...hit.map((h) => h.bb.y0))), y1 = Math.min(zb.y1, Math.max(...hit.map((h) => h.bb.y1)));
    const step = Math.max(10, Math.sqrt(((x1 - x0) * (y1 - y0)) / 9000));
    let n = 0;
    for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) {
      const q = [x, y];
      if (hit.some((h) => x > h.bb.x0 && x < h.bb.x1 && y > h.bb.y0 && y < h.bb.y1 && G.inPoly(q, h.pts)) && G.inPoly(q, pts)) n++;
    }
    return (n * step * step) / 1e4;
  }
  /** Lauko zonos, kurios dengia namo kambarius: [{ id, name, area (m²) }]. */
  function zoneConflicts(p) {
    const out = [];
    (p.rooms || []).forEach((r) => {
      if (!N.isOutdoor(r) || !polyOk(r.pts)) return;
      const a = zoneOverlap(p, r.pts, r.level || 0);
      if (a > OVERLAP_OK) out.push({ id: r.id, level: r.level || 0, name: r.name || (N.ROOM_TYPES[r.type] || {}).name || r.type, area: Math.round(a * 10) / 10 });
    });
    return out;
  }
  N.Terrain.reliefPoints = reliefPoints; N.Terrain.airGap = airGap; N.Terrain.prepOptions = prepOptions; N.Terrain.gridPoints = gridPoints; N.Terrain.gridCount = gridCount; N.Terrain.gridInfo = gridInfo; N.Terrain.GRID_MAX = GRID_MAX;

  /** Įėjimo laiptai sklype: nuo lauko durų slenksčio (±0,00) iki žemės. Aukštis > 8 cm → pakopos ≤ 17 cm (LT: pakopos 15–17 cm, protakis ≥ 30 cm) + aikštelė.
      Grąžina { x, y, n:[nx,ny] (į lauką), w, rise, steps, riser, tread, landing, vol (m³ betono), cx, cy } arba null (nėra durų / aukštis mažas). Be AI, taisyklės. */
  const ST_RISER = 17, ST_TREAD = 30, ST_LAND = 110, ST_MIN = 8;
  function entranceStairs(p) {
    if (!p || !p.openings || !p.levels) return null;
    let g0; try { g0 = N.levelGeom(p, 0); } catch (e) { return null; }
    if (!g0 || !g0.openings) return null;
    const polys = N.levelPolys(p, 0);
    if (!polys.length) return null;
    const at = g0.openings.find((a) => a.wall && a.o.kind === 'door' && N.DOOR_TYPES && N.DOOR_TYPES[a.o.cat || a.o.type] && N.DOOR_TYPES[a.o.cat || a.o.type].ext);
    if (!at) return null;
    const w = at.wall, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
    const pr = G.proj(w.a, w.b, [at.o.x, at.o.y]);
    const c = [w.a[0] + u[0] * pr.t * L, w.a[1] + u[1] * pr.t * L];
    let nrm = [-u[1], u[0]];
    const inside = (q) => polys.some((pg) => G.inPoly(q, pg));
    const probe = (n) => [c[0] + n[0] * ((w.t || 30) / 2 + 40), c[1] + n[1] * ((w.t || 30) / 2 + 40)];
    if (inside(probe(nrm)) && !inside(probe([-nrm[0], -nrm[1]]))) nrm = [-nrm[0], -nrm[1]];
    else if (inside(probe(nrm))) return null;
    const out = (d) => [c[0] + nrm[0] * ((w.t || 30) / 2 + d), c[1] + nrm[1] * ((w.t || 30) / 2 + d)];
    const foot = out(ST_LAND + 30), gz = ground(p, foot[0], foot[1]);
    const rise = -gz; // slenkstis 0
    if (!(rise > ST_MIN) || rise > 400) return null;
    const steps = Math.ceil(rise / ST_RISER - 1e-9), riser = rise / steps;
    const cs = (p.site && p.site.stairs) || {}, wd = cs.w > 0 ? Math.max(60, Math.min(400, Math.round(cs.w))) : Math.max(120, (at.o.w || 100) + 40), depth = ST_LAND + (steps - 1) * ST_TREAD;
    const vol = (wd * ST_LAND * (rise - riser / 2) + wd * ST_TREAD * riser * ((steps - 1) * steps / 2)) / 1e6;
    return { x: c[0], y: c[1], n: nrm, w: wd, rise: Math.round(rise * 10) / 10, steps, riser: Math.round(riser * 10) / 10, tread: ST_TREAD, landing: ST_LAND, depth, vol: Math.round(vol * 100) / 100, door: at.o.id, t: (w.t || 30) / 2 };
  }
  /** Pagrindinių lauko durų išorinė normalė (plano vienetinis vektorius) arba null – numatytajai šiaurei (defaultNorth). */
  function entranceNormal(p, want) {
    if (!p || !p.openings || !p.levels) return null;
    let g0; try { g0 = N.levelGeom(p, 0); } catch (e) { return null; }
    if (!g0 || !g0.openings) return null;
    const polys = N.levelPolys(p, 0);
    const at = g0.openings.find((a) => a.wall && a.o.kind === 'door' && N.DOOR_TYPES && N.DOOR_TYPES[a.o.cat || a.o.type] && N.DOOR_TYPES[a.o.cat || a.o.type].ext);
    if (!at || !polys.length) return null;
    const w = at.wall, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
    const pr = G.proj(w.a, w.b, [at.o.x, at.o.y]);
    const c = [w.a[0] + u[0] * pr.t * L, w.a[1] + u[1] * pr.t * L];
    let nrm = [-u[1], u[0]];
    const inside = (q) => polys.some((pg) => G.inPoly(q, pg));
    const probe = (n) => [c[0] + n[0] * ((w.t || 30) / 2 + 40), c[1] + n[1] * ((w.t || 30) / 2 + 40)];
    if (inside(probe(nrm)) && !inside(probe([-nrm[0], -nrm[1]]))) nrm = [-nrm[0], -nrm[1]];
    else if (inside(probe(nrm))) return null;
    return want === 'info' ? { n: nrm, c, door: [at.o.x, at.o.y], wall: w } : nrm;
  }
  /** Numatytoji šiaurės kryptis (° pagal laikrodžio rodyklę nuo plano viršaus): įėjimas iš šiaurės (savininko sprendimas 2026-12-20) – pagrindinių durų pusė
      (arba sklypo gatvės pusė p.site.street) žiūri į šiaurę, sodo pusė – į pietus. Įėjimas apačioje (plano +y) → 180°, viršuje → 0°, dešinėje → 90°, kairėje → 270°. */
  function defaultNorth(p) {
    const st = p && p.site && p.site.street;
    const byStreet = { N: 0, E: 90, S: 180, W: 270 };
    if (st && byStreet[st] != null) return byStreet[st];
    const n = entranceNormal(p);
    if (!n) return 180; // be durų – gatvė apačioje (numatyta p.site.street = 'S')
    if (Math.abs(n[0]) > Math.abs(n[1])) return n[0] > 0 ? 90 : 270;
    return n[1] > 0 ? 180 : 0;
  }
  /** G2: gatvės kraštinė (3D aplinka, parts3d/i-env.js): {side, o, u, n, L, gate, tg, guessed}. o – kraštinės pradžia, u – kryptis, n – vienetinė normalė į išorę,
      gate – vartų taškas ant kraštinės (tg – atstumas nuo o). Pusė: p.site.street (N/E/S/W), kitaip – kraštinė arčiausiai vartų (įvažiavimas / lauko durys,
      core/site.js gatePoint – ta pati kaip tvoros tarpas c-roof.js), kitaip apačia. Daugiakampiam sklypui – kraštinė, geriausiai atsukta į pusę. */
  function streetFrame(p) {
    if (!p || !N.sitePolygon) return null;
    let poly; try { poly = N.sitePolygon(p); } catch (e) { return null; }
    if (!poly || poly.length < 3) return null;
    const c = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
    const VEC = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    const sd = p.site && p.site.street, want = sd && VEC[sd] ? VEC[sd] : null;
    let gp = null; try { gp = N.Core && N.Core.site && N.Core.site.gatePoint ? N.Core.site.gatePoint(p) : null; } catch (e) { gp = null; }
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]);
      if (L < 100) continue;
      const u = [(q[0] - a[0]) / L, (q[1] - a[1]) / L];
      let n = [-u[1], u[0]];
      if (((a[0] + q[0]) / 2 - c[0]) * n[0] + ((a[1] + q[1]) / 2 - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
      let sc;
      if (want) sc = n[0] * want[0] + n[1] * want[1] + L / 1e6;
      else if (gp) sc = -G.proj(a, q, gp).d;
      else sc = n[0] * 0 + n[1] * 1 + L / 1e6; // apačia
      if (!best || sc > best.sc) best = { sc, a, u, n, L };
    }
    if (!best) return null;
    const dom = Math.abs(best.n[0]) > Math.abs(best.n[1]) ? (best.n[0] > 0 ? 'E' : 'W') : (best.n[1] > 0 ? 'S' : 'N');
    const g = gp || [best.a[0] + best.u[0] * best.L / 2, best.a[1] + best.u[1] * best.L / 2];
    const tg = N.clamp(((g[0] - best.a[0]) * best.u[0] + (g[1] - best.a[1]) * best.u[1]), 0, best.L);
    // vartų tarpas tvoroje (c-roof.js) yra kraštinėje, arčiausiai vartų taško; jei gatvė nurodyta kita pusė – vartai gatvės kraštinėje neįrengti (gateOk=false)
    let near = null;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], q = poly[(i + 1) % poly.length]; if (Math.hypot(q[0] - a[0], q[1] - a[1]) < 1) continue; const d = G.proj(a, q, g).d; if (!near || d < near.d) near = { d, a }; }
    const gateOk = !!near && near.a === best.a;
    return { side: want ? sd : dom, o: best.a, u: best.u, n: best.n, L: best.L, tg, gate: [best.a[0] + best.u[0] * tg, best.a[1] + best.u[1] * tg], guessed: !want, gateOk };
  }
  /** Turėklai: p.site.stairs.rail 'on' | 'off' | 'auto' (numatyta – kai kritimas > 50 cm). */
  const entranceStairsR = (p) => { const S = entranceStairs(p); if (!S) return S; const m = ((p.site && p.site.stairs) || {}).rail; S.rail = m === 'on' ? true : m === 'off' ? false : S.rise > 50; return S; };
  N.Terrain.entranceStairs = entranceStairsR;
  N.Terrain.zoneOverlap = zoneOverlap;
  N.Terrain.entranceNormal = entranceNormal;
  N.Terrain.embedInfo = (p) => { retainingWalls(p); return info(p).embedInfo || null; };
  N.Terrain.entranceInfo = (p) => entranceNormal(p, 'info');
  N.Terrain.streetFrame = streetFrame;
  N.Terrain.defaultNorth = defaultNorth;
  N.Terrain.zoneConflicts = zoneConflicts;
  N.Terrain.ZONE_OVERLAP_OK = OVERLAP_OK;
})();
