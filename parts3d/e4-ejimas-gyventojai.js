/* ================= ĖJIMAS 33: GYVAS NAMAS 2 – gyventojai ir augintinis (pasirenkama, numatyta išjungta) =================
 * Įjungiama mygtuku „Gyventojai“ ėjimo režime (N.Ejimas.lifeOn(true); išsaugoma 'nk-ej-gyvas'). Žemoje kokybėje – išjungta.
 *  - Gyventojai (1–2: suaugęs ir, jei yra vaikų kambarys, vaikas) eina ratu virtuvė → sofa → miegamasis tuo pačiu P maršrutų
 *    ieškikliu kaip „spustelėk ir eik“ (_routeIn: durų / baldų kampų grafas, kitaip A* tinklelis); į kitą aukštą – laiptais
 *    (N.stairWorldPath, aukštis – _floorAt). Kiekviena atkarpa patikrinama (_clearPath); jei nueiti negalima – rašoma klaida
 *    (N.Ejimas.lifeErrors, console.warn, užuomina ekrane) – tai kartu automatinis pasiekiamumo testas (N.Ejimas.lifeCheck).
 *    Vietoje: virtuvėje – „gamina“ (rankos prie stalviršio), ant sofos – sėdi, lovoje – guli (pozos – e4-ejimas-saveikos.js).
 *    Figūra – ta pati vientisa oda (e4-ejimas-oda.js) su savu skeletu, viena matinė spalva: 1 piešimo kvietimas gyventojui.
 *  - Augintinis (šuo arba katė, pagal projektą; N.Ejimas.petKind) kieme: klaidžioja (tiesiomis atkarpomis, ne per sienas, tvorą,
 *    baseiną ir ne į namą), kartais atbėga prie figūros, prigula. Procedūrinis, 7 kaulai, 1 piešimo kvietimas.
 *  - Gyventojai ir augintinis nepraeina pro figūrą: figūra pastumiama, gyventojas palaukia.
 * Į sceną dedama tik įprastam kadrui (_tick), kaip ir figūra – ne nuotraukose, video ir eksporte. Failų, licencijų – nėra. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const adiff = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
  const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const inPoly = (x, y, pts) => N.G.inPoly([x, y], pts);
  const EN = () => N.LANG === 'en';

  // e2-figura.js proporcijos (ūgio dalimis)
  const HIP_Y = 0.53, HIP_W = 0.082, THIGH = 0.245, SHIN = 0.247, ABD_Y = 0.075, CHEST_Y = 0.085, SH_Y = 0.116, SH_W = 0.14, NECK_Y = 0.148, UARM = 0.175, FARM = 0.15;

  /* ---------- Nustatymas ---------- */
  const KEY = 'nk-ej-gyvas';
  let ON = false;
  try { ON = localStorage.getItem(KEY) === '1'; } catch (e) { ON = false; }
  const views = new Set();
  E.lifeOn = function (on) {
    if (on == null) return ON;
    ON = !!on;
    try { localStorage.setItem(KEY, ON ? '1' : '0'); } catch (e) { /* privatus režimas */ }
    for (const v of views) { if (!ON) dropLife(v); v.dirty = true; }
    syncBtns();
    return ON;
  };
  E.lifeErrors = [];
  const wanted = (v) => ON && v.mode === 'walk' && v.walk && v.walk.placed && v.p && v.wd && (v._ejQ ? v._ejQ() : 'med') !== 'low';

  /* ---------- Atsitiktiniai skaičiai (pagal projektą – atkuriama) ---------- */
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* ---------- Maršrutai (P: _routeIn / _clearPath) ---------- */
  let NO_STAIRS = false; // ataskaitai: ar kelią užstoja laiptai (laiptų plotas – ne kliūtis)
  /** Maršrutas viename aukšte: taškų sąrašas (be pradžios) arba null, jei kelias užstotas. */
  function routeIn(v, from, to, li, back) {
    const r = routeOne(v, from, to, li);
    if (r || back === false) return r;
    // P _gridRoute pradžios langelį ieško tik 60 cm spinduliu (tikslą – 180 cm): ankštoje vietoje (prie laiptų apačios) – atvirkščiai
    const b = routeOne(v, to, from, li);
    if (!b) return null;
    return b.slice(0, -1).reverse().concat([to]);
  }
  function routeOne(v, from, to, li) {
    if (!v.wd || !v.wd.get(li)) return null;
    let pts;
    v._routing = !NO_STAIRS && !v._onStairs(from[0], from[1], li);
    try { pts = v._routeIn(to, li, 24, from); } catch (e) { pts = null; } finally { v._routing = false; }
    if (!pts || !pts.length) return null;
    // patikra: kiekviena atkarpa pro sienas / baldus / laiptus (P _routeIn negavęs kelio grąžina [to] – tiesiai per sieną)
    v._routing = !NO_STAIRS;
    try {
      let a = from;
      for (const b of pts) { if (!v._clearPath(a, b, li, 16)) return null; a = b; }
    } finally { v._routing = false; }
    const end = pts[pts.length - 1];
    if (Math.hypot(end[0] - to[0], end[1] - to[1]) > 40) return null;
    return pts;
  }
  /** Laiptai tarp aukštų a ir b (|a−b| = 1): { lo, hi, path, bot, top } arba null. */
  function stairLink(v, a, b) {
    const lo = Math.min(a, b), wd = v.wd.get(lo);
    if (!wd || !wd.stairs || !N.stairWorldPath) return null;
    let best = null;
    for (const it of wd.stairs) {
      const path = N.stairWorldPath(it);
      if (!path || path.length < 2) continue;
      const n = path.length, u0 = dir(path[0], path[1]), u1 = dir(path[n - 2], path[n - 1]);
      // išlipimo / įlipimo vieta: tiesiai už laiptų, o jei ten siena (laiptai iki sienos) – į šoną nuo kraštinės pakopos
      const dd = N.itemDims(it), hw = Math.min(dd.w, dd.d) / 2;
      const spot = (end, u, sg, li) => {
        const c = [[end[0] + sg * u[0] * 45, end[1] + sg * u[1] * 45]];
        for (const back of [30, 60]) for (const sd of [1, -1]) c.push([end[0] - sg * u[0] * back - u[1] * sd * (hw + 40), end[1] - sg * u[1] * back + u[0] * sd * (hw + 40)]);
        c.push([end[0] + sg * u[0] * 70, end[1] + sg * u[1] * 70]);
        return c.find((q) => freeAt(v, q, li)) || c[0];
      };
      const bot = spot(path[0], u0, -1, lo), top = spot(path[n - 1], u1, 1, lo + 1);
      (best = best || []).push({ it, lo, hi: lo + 1, path, bot, top });
    }
    return best; // visi laiptai (dvibutis – kiekvienas butas savo)
  }
  function dir(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; }
  /** Visas kelias iki tikslo (taškai { x, y, st }), per laiptus, jei kitas aukštas. Grąžina { wp } arba { err }. */
  function planLeg(v, from, li, tgt) {
    const wp = [];
    let cur = from, lv = li, guard = 0;
    while (lv !== tgt.level && guard++ < 4) {
      const nx = lv + Math.sign(tgt.level - lv), all = stairLink(v, lv, nx), up = nx > lv;
      if (!all) return { err: 'nėra laiptų į ' + (nx + 1) + ' aukštą' };
      // artimiausi pasiekiami laiptai (iš kurių – jei tai paskutinis aukštas – pasiekiamas ir tikslas)
      const near = (sl) => { const q = up ? sl.bot : sl.top; return Math.hypot(q[0] - cur[0], q[1] - cur[1]); };
      let sl = null, r = null;
      for (const c of all.slice().sort((a, b) => near(a) - near(b))) {
        const rr = routeIn(v, cur, up ? c.bot : c.top, lv);
        if (!rr) continue;
        if (nx === tgt.level && !routeIn(v, up ? c.top : c.bot, tgt.stand, nx)) { if (!sl) { sl = c; r = rr; } continue; }
        sl = c; r = rr; break;
      }
      if (!sl) return { err: 'nepasiekiami laiptai (' + (lv + 1) + ' aukštas)' };
      const entry = up ? sl.bot : sl.top, exit = up ? sl.top : sl.bot;
      r.forEach((q) => wp.push({ x: q[0], y: q[1] }));
      const sp = up ? sl.path : sl.path.slice().reverse();
      sp.forEach((q) => wp.push({ x: q[0], y: q[1], st: true }));
      wp.push({ x: exit[0], y: exit[1], st: true });
      cur = exit; lv = nx;
    }
    if (lv !== tgt.level) return { err: 'kitas aukštas nepasiekiamas' };
    const r = routeIn(v, cur, tgt.stand, lv);
    if (!r) return { err: 'kelias užstotas' };
    r.forEach((q) => wp.push({ x: q[0], y: q[1] }));
    return { wp };
  }

  /* ---------- Tikslai: virtuvė, sofa, lova ---------- */
  function L2P(it, lx, lz) { const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a); return [it.x + lx * ca - lz * sa, it.y + lx * sa + lz * ca]; }
  function frontYaw(it) { const a = ((it.rot || 0) * Math.PI) / 180; return Math.atan2(Math.cos(a), -Math.sin(a)); }
  function freeAt(v, q, li) {
    const c = v._collide(q[0], q[1], li);
    if (Math.hypot(c[0] - q[0], c[1] - q[1]) > 3) return false;
    if (v._onStairs(q[0], q[1], li)) return false;
    return v._insideAt(q[0], q[1], li);
  }
  const roomOf = (p, it) => p.rooms.find((r) => (r.level || 0) === (it.level || 0) && !N.isOutdoor(r) && r.pts && inPoly(it.x, it.y, r.pts));
  function lifeTargets(v) {
    const p = v.p, out = {};
    const its = p.items.filter((it) => N.ITEMS[it.cat]);
    // virtuvė: spintelės (prie sienos) arba sala – stovima priešais
    const kit = its.filter((it) => /^kit-(base|sink|cook|hob|island)/.test(it.cat)).sort((a, b) => (/island/.test(a.cat) ? 1 : 0) - (/island/.test(b.cat) ? 1 : 0));
    for (const it of kit) {
      const dd = N.itemDims(it), li = it.level || 0;
      for (const sd of [1, -1]) {
        const q = L2P(it, 0, sd * (dd.d / 2 + 36));
        if (!freeAt(v, q, li)) continue;
        out.kitchen = { name: EN() ? 'kitchen' : 'virtuvė', act: 'cook', level: li, stand: q, at: q, body: Math.atan2(it.y - q[1], it.x - q[0]) };
        break;
      }
      if (out.kitchen) break;
    }
    // sofa (kitaip – fotelis): sėdima priekyje, prieinama iš priekio
    const sofas = its.filter((it) => /^sofa/.test(it.cat)).concat(its.filter((it) => /^armchair/.test(it.cat)));
    for (const it of sofas) {
      const dd = N.itemDims(it), li = it.level || 0;
      // vieta sofos priekyje: centre arba šonuose (priešais gali būti kavos staliukas)
      for (const lx of [0, -0.3, 0.3, -0.4, 0.4]) {
        const x = lx * dd.w, at = L2P(it, x, dd.d / 2 - 28);
        const q = [L2P(it, x, dd.d / 2 + 42), L2P(it, x, dd.d / 2 + 30)].find((c) => freeAt(v, c, li));
        if (!q) continue;
        out.sofa = { name: EN() ? 'sofa' : 'sofa', act: 'sit', level: li, stand: q, at, body: frontYaw(it), h: 0.44 };
        break;
      }
      if (out.sofa) break;
    }
    // lovos: suaugusio – plačiausia miegamajame, vaiko – vaikų kambaryje
    const beds = its.filter((it) => /^bed/.test(it.cat)).map((it) => ({ it, dd: N.itemDims(it), r: roomOf(p, it) }));
    const bedT = (b, nm) => {
      const li = b.it.level || 0;
      for (const sd of [1, -1]) {
        const q = L2P(b.it, sd * (b.dd.w / 2 + 36), 20);
        if (!freeAt(v, q, li)) continue;
        return { name: nm, act: 'lie', level: li, stand: q, at: L2P(b.it, b.dd.w >= 140 ? (sd * b.dd.w) / 4 : 0, 12), body: frontYaw(b.it), h: 0.52 };
      }
      return null;
    };
    const adult = beds.filter((b) => b.dd.w >= 140).sort((a, b) => ((b.r && b.r.type === 'bedroom') ? 1 : 0) - ((a.r && a.r.type === 'bedroom') ? 1 : 0) || b.dd.w - a.dd.w);
    for (const b of adult) { const t = bedT(b, EN() ? 'bedroom' : 'miegamasis'); if (t) { out.bedA = t; break; } }
    const kids = beds.filter((b) => b.dd.w < 140 && b.r && b.r.type === 'kids');
    for (const b of kids) { const t = bedT(b, EN() ? 'kids room' : 'vaikų kambarys'); if (t) { out.bedK = t; break; } }
    return out;
  }

  /* ---------- Gyventojo figūra (vientisa oda, savas skeletas) ---------- */
  let SKIN_GEO = null;
  function restPos() {
    const R = [], ch = HIP_Y + ABD_Y + CHEST_Y;
    R[0] = [0, HIP_Y, 0]; R[1] = [0, HIP_Y + ABD_Y, 0]; R[2] = [0, ch, 0]; R[3] = [0, ch + NECK_Y, 0];
    for (let s = 0; s < 2; s++) {
      const sd = s === 0 ? -1 : 1, ua = s === 0 ? 4 : 6, th = s === 0 ? 8 : 11;
      R[ua] = [0, ch + SH_Y, sd * SH_W]; R[ua + 1] = [0, ch + SH_Y - UARM, sd * SH_W];
      R[th] = [0, HIP_Y, sd * HIP_W]; R[th + 1] = [0, HIP_Y - THIGH, sd * HIP_W]; R[th + 2] = [0, HIP_Y - THIGH - SHIN, sd * HIP_W];
    }
    return R;
  }
  function buildNpc(H, col) {
    if (!SKIN_GEO) SKIN_GEO = E._skinGeometry ? E._skinGeometry() : null;
    if (!SKIN_GEO) return null;
    const root = new T.Group(); root.name = 'ej-gyventojas'; root.userData.fig = true;
    const body = new T.Group(); body.scale.setScalar(H); root.add(body);
    const R = restPos(), bones = [];
    for (let i = 0; i < 14; i++) { const b = new T.Bone(); b.position.set(R[i][0], R[i][1], R[i][2]); bones.push(b); body.add(b); }
    const skel = new T.Skeleton(bones, R.map((q) => new T.Matrix4().makeTranslation(q[0], q[1], q[2]).invert()));
    const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.75, metalness: 0 });
    const mesh = new T.SkinnedMesh(SKIN_GEO, mat);
    mesh.bind(skel, new T.Matrix4());
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    body.add(mesh);
    return { root, body, bones, skel, mat, mesh };
  }
  const _q = new T.Quaternion(), _Z = new T.Vector3(0, 0, 1), _v = new T.Vector3(), _q2 = new T.Quaternion();
  /** Eisenos / stovėsenos poza (kūno koordinatėmis, ūgio dalimis): φ – fazė, m – eisenos stiprumas (0..1), cook – rankos prie stalviršio. */
  function walkPose(bones, ph, m, cook, t) {
    const A = 0.42 * m, ank = [0, 0], th = [0, 0], kb = [0, 0];
    for (let s = 0; s < 2; s++) {
      const f = ph + s * Math.PI;
      th[s] = A * Math.sin(f);
      kb[s] = m * (0.08 + 0.85 * Math.pow(Math.max(0, Math.cos(f)), 1.5));
      ank[s] = HIP_Y - THIGH * Math.cos(th[s]) - SHIN * Math.cos(th[s] - kb[s]);
    }
    const dy = 0.038 - Math.min(ank[0], ank[1]) + 0.004 * Math.sin(t * 1.6) * (1 - m); // kvėpavimas stovint
    const pel = HIP_Y + dy, sway = 0.05 * m * Math.sin(ph);
    _q.setFromAxisAngle(_v.set(0, 1, 0), sway * 0.6);
    bones[0].position.set(0, pel, 0); bones[0].quaternion.copy(_q);
    _q2.setFromAxisAngle(_v.set(0, 1, 0), -sway);
    bones[1].position.set(0, pel + ABD_Y, 0); bones[1].quaternion.identity();
    const ch = pel + ABD_Y + CHEST_Y;
    bones[2].position.set(0, ch, 0); bones[2].quaternion.copy(_q2);
    bones[3].position.set(cook ? 0.012 : 0, ch + NECK_Y, 0); bones[3].quaternion.setFromAxisAngle(_Z, cook ? -0.25 : 0);
    for (let s = 0; s < 2; s++) {
      const sd = s === 0 ? -1 : 1, ua = s === 0 ? 4 : 6, tb = s === 0 ? 8 : 11;
      // kojos
      const hx = 0, hy = pel, hz = sd * HIP_W;
      bones[tb].position.set(hx, hy, hz); bones[tb].quaternion.setFromAxisAngle(_Z, th[s]);
      const kx = hx + THIGH * Math.sin(th[s]), ky = hy - THIGH * Math.cos(th[s]);
      bones[tb + 1].position.set(kx, ky, hz); bones[tb + 1].quaternion.setFromAxisAngle(_Z, th[s] - kb[s]);
      const ax = kx + SHIN * Math.sin(th[s] - kb[s]), ay = ky - SHIN * Math.cos(th[s] - kb[s]);
      bones[tb + 2].position.set(ax, ay, hz); bones[tb + 2].quaternion.setFromAxisAngle(_Z, m > 0.1 ? 0.25 * Math.max(0, -Math.sin(ph + s * Math.PI)) * m : 0);
      // rankos: mojuoja priešfaziškai kojai; virtuvėje – dilbiai į priekį, lengvai juda
      const al = cook ? 0.35 + 0.08 * Math.sin(t * 3 + s * 2) : -0.55 * th[s] + 0.04, be = cook ? 1.15 + 0.15 * Math.sin(t * 2.3 + s) : 0.18 + 0.2 * m;
      const sx = 0, sy = ch + SH_Y, sz = sd * SH_W;
      bones[ua].position.set(sx, sy, sz); bones[ua].quaternion.setFromAxisAngle(_Z, al);
      const ex = sx + UARM * Math.sin(al), ey = sy - UARM * Math.cos(al);
      bones[ua + 1].position.set(ex, ey, sz); bones[ua + 1].quaternion.setFromAxisAngle(_Z, al + be);
    }
  }
  /** Iš e4-ejimas-saveikos.js pozos (sėdėjimo / gulėjimo) – sumaišoma su dabartine pagal k. */
  function blendPose(bones, SP, k) { if (!SP || k <= 0) return; for (let i = 0; i < 14; i++) { bones[i].position.lerp(SP[i].p, k); bones[i].quaternion.slerp(SP[i].q, k); } }

  /* ---------- Augintinis: procedūrinis šuo / katė (7 kaulai, spalvos viršūnėse) ---------- */
  const PET = {
    dog: { s: 1, body: '#a87443', dark: '#3b2a1f', tail: 0.24, tailUp: 0.75, ears: 'flop' },
    cat: { s: 0.62, body: '#8d8c88', dark: '#3c3b39', tail: 0.42, tailUp: 0.95, ears: 'up' },
  };
  const PET_REST = [[0, 0.42, 0], [0.3, 0.52, 0], [-0.3, 0.47, 0], [0.21, 0.4, 0.075], [0.21, 0.4, -0.075], [-0.21, 0.4, 0.075], [-0.21, 0.4, -0.075]];
  function petGeometry(kind) {
    const K = PET[kind] || PET.dog, cB = new T.Color(K.body), cD = new T.Color(K.dark), parts = [];
    const m4 = new T.Matrix4();
    const ell = (c, r, bone, col, ws) => { const g = new T.SphereGeometry(1, ws || 14, 10); g.applyMatrix4(m4.makeScale(r[0], r[1], r[2])); g.applyMatrix4(m4.makeTranslation(c[0], c[1], c[2])); parts.push([g, bone, col]); };
    const rod = (a, b, r0, r1, bone, col) => { // kūgis tarp taškų a → b
      const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
      const g = new T.CylinderGeometry(r1, r0, L, 10, 1);
      g.applyMatrix4(m4.makeTranslation(0, L / 2, 0));
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
      g.applyMatrix4(m4.makeTranslation(a[0], a[1], a[2]));
      parts.push([g, bone, col]);
    };
    ell([0, 0.42, 0], [0.31, 0.125, 0.11], 0, cB, 18);
    ell([0.17, 0.43, 0], [0.13, 0.14, 0.12], 0, cB);
    ell([-0.2, 0.43, 0], [0.12, 0.12, 0.11], 0, cB);
    ell([0.28, 0.5, 0], [0.075, 0.09, 0.07], 1, cB);
    const cat = kind === 'cat';
    if (cat) { // katė: apvali galva, trumpas snukutis
      ell([0.35, 0.58, 0], [0.11, 0.1, 0.105], 1, cB);
      ell([0.44, 0.555, 0], [0.04, 0.035, 0.05], 1, cB);
      ell([0.475, 0.565, 0], [0.014, 0.012, 0.016], 1, cD, 8);
    } else {
      ell([0.35, 0.57, 0], [0.095, 0.085, 0.08], 1, cB);
      ell([0.45, 0.545, 0], [0.075, 0.045, 0.045], 1, cB);
      ell([0.52, 0.556, 0], [0.018, 0.016, 0.02], 1, cD, 8);
    }
    for (const sz of [-1, 1]) {
      ell(cat ? [0.44, 0.605, sz * 0.045] : [0.43, 0.59, sz * 0.042], [0.013, 0.013, 0.013], 1, cD, 8);
      if (K.ears === 'up') rod([0.33, 0.65, sz * 0.055], [0.32, 0.74, sz * 0.065], 0.032, 0.004, 1, cD);
      else ell([0.33, 0.6, sz * 0.075], [0.03, 0.06, 0.018], 1, cD);
    }
    const tl = K.tail, tu = K.tailUp;
    rod([-0.3, 0.47, 0], [-0.3 - tl * Math.sqrt(1 - tu * tu), 0.47 + tl * tu, 0], 0.028, 0.012, 2, kind === 'cat' ? cB : cB);
    const L = [[3, 0.21, 0.075], [4, 0.21, -0.075], [5, -0.21, 0.075], [6, -0.21, -0.075]];
    for (const [b, x, z] of L) { rod([x, 0.44, z], [x, 0.045, z], 0.042, 0.027, b, cB); ell([x + 0.02, 0.025, z], [0.045, 0.025, 0.034], b, cD, 10); }
    // sujungimas: position, normal, color, skinIndex / skinWeight (viena viršūnė – vienas kaulas)
    let nv = 0, ni = 0;
    for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni);
    let o = 0, oi = 0;
    for (const [g, b, c] of parts) {
      g.computeVertexNormals();
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      for (let i = 0; i < n; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; si[(o + i) * 4] = b; sw[(o + i) * 4] = 1; }
      for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.getX(i) + o;
      o += n; oi += g.index.count; g.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    geo.setIndex(new T.BufferAttribute(idx, 1));
    return geo;
  }
  function buildPet(kind) {
    const K = PET[kind] || PET.dog;
    const root = new T.Group(); root.name = 'ej-augintinis';
    const body = new T.Group(); body.scale.setScalar(K.s); root.add(body);
    const bones = PET_REST.map((q) => { const b = new T.Bone(); b.position.set(q[0], q[1], q[2]); body.add(b); return b; });
    const skel = new T.Skeleton(bones, PET_REST.map((q) => new T.Matrix4().makeTranslation(q[0], q[1], q[2]).invert()));
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    const mesh = new T.SkinnedMesh(petGeometry(kind), mat);
    mesh.bind(skel, new T.Matrix4());
    mesh.frustumCulled = false;
    body.add(mesh);
    return { root, body, bones, skel, mat, mesh, kind };
  }
  /** Augintinio poza: φ – žingsnių fazė, m – eisena (0..1), lie – gulėjimas (0..1), wag – uodegos vizginimas. */
  function petPose(pt, ph, m, lie, t, wag) {
    const b = pt.bones, A = 0.5 * m, dy = -0.27 * lie + 0.012 * m * Math.abs(Math.sin(ph * 2));
    for (let i = 0; i < 7; i++) b[i].position.set(PET_REST[i][0], PET_REST[i][1] + dy, PET_REST[i][2]);
    b[0].quaternion.setFromAxisAngle(_Z, 0.03 * m * Math.sin(ph * 2));
    b[1].quaternion.setFromAxisAngle(_Z, 0.06 * Math.sin(ph * 2) * m + lie * 0.15 + 0.05 * Math.sin(t * 0.7) * (1 - m));
    const tw = (wag ? 0.55 : 0.18) * Math.sin(t * (wag ? 13 : 3));
    _q.setFromAxisAngle(_v.set(0, 1, 0), tw); _q2.setFromAxisAngle(_Z, -0.25 * lie + 0.1 * m); b[2].quaternion.copy(_q).multiply(_q2);
    const legs = [[3, 0], [4, Math.PI], [5, Math.PI], [6, 0]]; // risčia: įstrižos poros kartu
    for (const [i, o] of legs) {
      const front = i <= 4, lieA = front ? 1.45 : -1.45;
      const a = A * Math.sin(ph + o);
      b[i].quaternion.setFromAxisAngle(_Z, a * (1 - lie) + lieA * lie);
    }
  }

  /* ---------- Gyvybės būsena ---------- */
  function dropLife(v) {
    const L = v._ejLife;
    if (!L) return;
    if (L.grp.parent) L.grp.parent.remove(L.grp);
    if (v._ejLifeToast) v._ejLifeToast.style.display = 'none';
    for (const n of L.npcs) { n.fig.mat.dispose(); n.fig.skel.dispose(); }
    if (L.pet) { L.pet.fig.mat.dispose(); L.pet.fig.skel.dispose(); L.pet.fig.mesh.geometry.dispose(); }
    v._ejLife = null;
  }
  function warn(v, L, who, tgt, why) {
    const nm = who === 'vaikas' ? (EN() ? 'child' : 'vaikas') : EN() ? 'adult' : 'suaugęs';
    const msg = (EN() ? 'Resident cannot reach: ' : 'Gyventojas negali nueiti: ') + nm + ' → ' + tgt.name + ' (' + why + ')';
    const key = who + '|' + tgt.name + '|' + why;
    if (!L.errKeys.has(key)) {
      L.errKeys.add(key);
      E.lifeErrors.push({ who, to: tgt.name, level: tgt.level, why, at: tgt.stand.map(Math.round) });
      console.warn('ėjimo gyventojai: ' + msg);
      toast(v, msg);
    }
  }
  function makeLife(v) {
    dropLife(v);
    const p = v.p, R = rng(hash(String(p.id || p.name || 'namas')));
    const L = { p, wd: v.wd, grp: new T.Group(), npcs: [], pet: null, R, errKeys: new Set(), t: 0 };
    L.grp.name = 'ej-gyvybe';
    const tg = lifeTargets(v);
    L.targets = tg;
    const plans = [
      { id: 'suauges', H: 1.72, col: '#5f7f9f', spd: 115, plan: [tg.kitchen, tg.sofa, tg.bedA] },
      { id: 'vaikas', H: 1.25, col: '#d98b5f', spd: 135, plan: [tg.sofa, tg.bedK, tg.kitchen] },
    ];
    for (const pl of plans) {
      const plan = pl.plan.filter(Boolean);
      if (plan.length < 2) continue;
      if (pl.id === 'vaikas' && !tg.bedK) continue;
      const fig = buildNpc(pl.H, pl.col);
      if (!fig) continue;
      const t0 = plan[0];
      // pradžia – jau vietoje (pirmas tikslas), po 2–5 s eina toliau
      const n = { id: pl.id, H: pl.H, fig, plan, ti: 0, x: t0.at[0], y: t0.at[1], level: t0.level, fy: v._floorAt(t0.stand[0], t0.stand[1], t0.level).y, body: t0.body, spd: 0, vmax: pl.spd, ph: 0, m: 0,
        st: 'hold', k: 1, hold: 2 + R() * 3, wp: null, visits: [], wait: 0, t: R() * 10 };
      L.npcs.push(n);
      L.grp.add(fig.root);
    }
    // augintinis – kieme
    const kind = E.petKind || (hash(String(p.id || 'x')) % 2 ? 'cat' : 'dog');
    const st = petStart(v, R);
    if (st) {
      const fig = buildPet(kind);
      L.pet = { fig, kind, x: st[0], y: st[1], fy: v._floorAt(st[0], st[1], 0).y, yaw: R() * 6.28, spd: 0, ph: 0, m: 0, lie: 0, st: 'idle', tmr: 1 + R() * 2, tgt: null, t: 0, wag: false, moved: 0 };
      L.grp.add(fig.root);
    }
    v._ejLife = L;
    return L;
  }
  const isPool = (p, x, y) => p.rooms.some((r) => (r.level || 0) === 0 && N.isOutdoor(r) && /pool|baseinas/.test(r.type || '') && r.pts && inPoly(x, y, r.pts));
  function yardOk(v, x, y) {
    if (v._insideAt(x, y, 0) || isPool(v.p, x, y)) return false;
    const c = v._collide(x, y, 0);
    return Math.hypot(c[0] - x, c[1] - y) < 2;
  }
  function petStart(v, R) {
    const p = v.p, rs = p.rooms.filter((r) => (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
    if (!rs.length) return null;
    const ins = rs.filter((r) => !N.isOutdoor(r)), bb = N.G.bbox((ins.length ? ins : rs).flatMap((r) => r.pts));
    const ter = rs.find((r) => N.isOutdoor(r) && r.type === 'terrace');
    const c0 = ter ? N.G.bbox(ter.pts) : bb, cx = (c0.x0 + c0.x1) / 2, cy = (c0.y0 + c0.y1) / 2;
    let best = null;
    for (let i = 0; i < 160; i++) {
      const a = R() * Math.PI * 2, r = 150 + R() * 900, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (!yardOk(v, x, y)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (!best || d < best.d) best = { x, y, d };
    }
    return best ? [best.x, best.y] : null;
  }

  /* ---------- Žingsnis ---------- */
  function npcStep(v, L, n, dt) {
    const w = v.walk;
    n.t += dt;
    const tgt = n.plan[n.ti];
    if (n.st === 'go') {
      let q = n.wp && n.wp[0];
      if (!q) { n.st = 'in'; n.k = 0; n.x0 = n.x; n.y0 = n.y; n.b0 = n.body; }
      else {
        // figūra priekyje (≤ 60 cm, tame pačiame aukšte) – palaukiama (iki 3 s)
        const fx = Math.cos(n.body), fy = Math.sin(n.body), px = w.x - n.x, py = w.y - n.y, pd = Math.hypot(px, py);
        const block = w.level === n.level && pd < 62 && (px * fx + py * fy) > 10 && n.wait < 3;
        n.wait = block ? n.wait + dt : Math.max(0, n.wait - dt * 0.5);
        const vt = block ? 0 : q.st ? n.vmax * 0.7 : n.vmax;
        n.spd += clamp(vt - n.spd, -400 * dt, 260 * dt);
        let step = n.spd * dt;
        while (q && step > 0) {
          const dx = q.x - n.x, dy = q.y - n.y, d = Math.hypot(dx, dy);
          if (d > 1) n.body += adiff(Math.atan2(dy, dx), n.body) * Math.min(1, dt * (d < 40 ? 10 : 6));
          if (d <= step) { n.x = q.x; n.y = q.y; step -= d; n.wp.shift(); q = n.wp[0]; }
          else { n.x += (dx / d) * step; n.y += (dy / d) * step; step = 0; }
        }
        n.ph += (n.spd * dt) / (n.H * 100 * 0.8) * Math.PI; // ~2 žingsniai = 1,6·ūgio
      }
    } else if (n.st === 'in' || n.st === 'hold' || n.st === 'out') {
      n.spd = Math.max(0, n.spd - 400 * dt);
      if (n.st === 'in') {
        n.k = Math.min(1, n.k + dt / 0.9);
        const e = sm(n.k);
        n.body = n.b0 + adiff(tgt.body, n.b0) * e;
        n.x = n.x0 + (tgt.at[0] - n.x0) * e; n.y = n.y0 + (tgt.at[1] - n.y0) * e;
        if (n.k >= 1) { n.st = 'hold'; n.hold = n.hold || 5 + L.R() * 4; if (!n.visits.length || n.visits[n.visits.length - 1] !== tgt.name) n.visits.push(tgt.name); }
      } else if (n.st === 'hold') {
        n.hold -= dt;
        if (n.hold <= 0) { n.st = 'out'; n.hold = 0; }
      } else {
        n.k = Math.max(0, n.k - dt / 0.8);
        const e = sm(n.k);
        n.x = tgt.stand[0] + (tgt.at[0] - tgt.stand[0]) * e; n.y = tgt.stand[1] + (tgt.at[1] - tgt.stand[1]) * e;
        if (n.k <= 0) {
          // kitas tikslas
          for (let k = 1; k <= n.plan.length; k++) {
            const ni = (n.ti + k) % n.plan.length, nt = n.plan[ni];
            const r = planLeg(v, [n.x, n.y], n.level, nt);
            if (r.wp) { n.ti = ni; n.wp = r.wp; n.st = 'go'; n.wait = 0; break; }
            warn(v, L, n.id, nt, r.err);
          }
          if (n.st !== 'go') { n.st = 'hold'; n.hold = 6; } // niekur nenueinama – lieka vietoje
        }
      }
    }
    const fl = v._floorAt(n.x, n.y, n.level, n.fy);
    n.level = fl.level;
    n.fy += (fl.y - n.fy) * Math.min(1, dt * 14);
    n.m += (clamp(n.spd / 110, 0, 1) - n.m) * Math.min(1, dt * 8);
  }
  function npcApply(n) {
    const f = n.fig, tgt = n.plan[n.ti];
    walkPose(f.bones, n.ph, n.m, tgt && tgt.act === 'cook' && n.st !== 'go' ? sm(n.k) > 0.5 : false, n.t);
    if (tgt && n.st !== 'go' && n.k > 0) {
      if (tgt.act === 'sit') blendPose(f.bones, E._sitPose && E._sitPose(clamp(tgt.h / n.H, 0.15, 0.45)), sm(n.k));
      else if (tgt.act === 'lie') blendPose(f.bones, E._liePose && E._liePose(clamp(tgt.h / n.H, 0.12, 0.6), 0.17), sm(n.k));
    }
    f.root.position.set(M(n.x), n.fy, M(n.y));
    f.root.rotation.y = -n.body;
  }
  function petStep(v, L, a, dt) {
    const w = v.walk;
    a.t += dt;
    const outside = w.level === 0 && !v._insideAt(w.x, w.y, 0);
    const pd = Math.hypot(w.x - a.x, w.y - a.y);
    if (a.st === 'idle' || a.st === 'lie') {
      a.tmr -= dt;
      a.spd = Math.max(0, a.spd - 300 * dt);
      a.lie += ((a.st === 'lie' ? 1 : 0) - a.lie) * Math.min(1, dt * 2.5);
      if (a.tmr <= 0) {
        // naujas tikslas: prie figūros (jei ji kieme, arti) arba atsitiktinai 1,5–6 m
        let to = null;
        if (outside && pd < 1000 && pd > 160 && L.R() < 0.45) { const bx = w.x - ((w.x - a.x) / pd) * 90, by = w.y - ((w.y - a.y) / pd) * 90; if (yardOk(v, bx, by) && clearLine(v, [a.x, a.y], [bx, by])) { to = [bx, by]; a.wag = true; } }
        for (let i = 0; i < 14 && !to; i++) {
          const ang = L.R() * Math.PI * 2, r = 150 + L.R() * 450, x = a.x + Math.cos(ang) * r, y = a.y + Math.sin(ang) * r;
          if (yardOk(v, x, y) && clearLine(v, [a.x, a.y], [x, y])) { to = [x, y]; a.wag = false; }
        }
        if (to) { a.tgt = to; a.st = 'walk'; a.run = a.wag && pd > 400; }
        else { a.st = L.R() < 0.5 ? 'lie' : 'idle'; a.tmr = 2 + L.R() * 4; }
      }
    } else {
      a.lie = Math.max(0, a.lie - dt * 3);
      const dx = a.tgt[0] - a.x, dy = a.tgt[1] - a.y, d = Math.hypot(dx, dy);
      const block = pd < 55;
      const vt = block ? 0 : a.run ? 230 : 85;
      a.spd += clamp(vt - a.spd, -500 * dt, 300 * dt);
      if (d > 1) a.yaw += adiff(Math.atan2(dy, dx), a.yaw) * Math.min(1, dt * 6);
      const st = Math.min(d, a.spd * dt);
      if (d > 1) { a.x += (dx / d) * st; a.y += (dy / d) * st; a.moved += st; }
      a.ph += (a.spd * dt) / 55 * Math.PI;
      if (d < 4 || (block && a.wag)) { a.st = L.R() < 0.35 ? 'lie' : 'idle'; a.tmr = 1.5 + L.R() * (a.st === 'lie' ? 7 : 3); }
    }
    a.m += (clamp(a.spd / 85, 0, 1.3) - a.m) * Math.min(1, dt * 8);
    a.fy += (v._floorAt(a.x, a.y, 0, a.fy).y - a.fy) * Math.min(1, dt * 10);
  }
  function clearLine(v, a, b) { v._routing = true; try { return v._clearPath(a, b, 0, 22); } finally { v._routing = false; } }
  function petApply(a) {
    petPose(a.fig, a.ph, Math.min(1, a.m), a.lie, a.t, a.wag || a.st === 'walk' && a.run);
    a.fig.root.position.set(M(a.x), a.fy, M(a.y));
    a.fig.root.rotation.y = -a.yaw;
  }
  /** Figūra nepraeina pro gyventoją / augintinį – pastumiama (jei ten ne siena). */
  function pushPlayer(v, x, y, level, r) {
    const w = v.walk;
    if (w.level !== level) return;
    const dx = w.x - x, dy = w.y - y, d = Math.hypot(dx, dy);
    if (d >= r || d < 1e-3) return;
    const nx = x + (dx / d) * r, ny = y + (dy / d) * r, c = v._collide(nx, ny, w.level);
    if (Math.hypot(c[0] - nx, c[1] - ny) < 2) { w.x = nx; w.y = ny; }
  }
  function lifeStep(v, dt) {
    if (!wanted(v)) { if (v._ejLife) dropLife(v); return false; }
    views.add(v);
    let L = v._ejLife;
    if (!L || L.p !== v.p || L.wd !== v.wd) L = makeLife(v);
    L.t += dt;
    for (const n of L.npcs) { npcStep(v, L, n, dt); npcApply(n); pushPlayer(v, n.x, n.y, n.level, 44); }
    if (L.pet) { petStep(v, L, L.pet, dt); petApply(L.pet); pushPlayer(v, L.pet.x, L.pet.y, 0, 40 * PET[L.pet.kind].s + 8); }
    return L.npcs.length > 0 || !!L.pet;
  }

  /* ---------- Kabliukai ---------- */
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const r = _ws.call(this, dt);
    let mv = false;
    try { mv = lifeStep(this, dt); } catch (e) { if (!this._ejLifeErr) { this._ejLifeErr = true; console.warn('ėjimo gyventojai', e); } }
    if (this.mode === 'walk' && !this._ejLifeBtnOn) { this._ejLifeBtnOn = true; const b = lifeBtn(this); if (b) b.style.display = ''; }
    if (mv) this.dirty = true;
    return r || mv;
  };
  // tik įprastam kadrui (kaip figūra): prieš piešiant pridedama, po – išimama
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    if (this._ejLifeBtnOn && this.mode !== 'walk') { this._ejLifeBtnOn = false; if (this._ejLifeBtn) this._ejLifeBtn.style.display = 'none'; }
    const L = this._ejLife, on = L && wanted(this);
    if (on) this.scene.add(L.grp);
    try { return _tick.apply(this, arguments); } finally { if (on && L.grp.parent) L.grp.parent.remove(L.grp); }
  };
  /** Testams / kadrams: gyvybės grupė į sceną (true) ar iš jos (false). */
  E.lifeAttach = (v, on) => { const L = v && v._ejLife; if (!L) return false; if (on) v.scene.add(L.grp); else if (L.grp.parent) L.grp.parent.remove(L.grp); return true; };
  const _sp = P.setProject;
  if (_sp) P.setProject = function () { dropLife(this); return _sp.apply(this, arguments); };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () { dropLife(this); views.delete(this); if (this._ejLifeBtn) { btns.delete(this._ejLifeBtn); this._ejLifeBtn.remove(); this._ejLifeBtn = null; } return _dispose.apply(this, arguments); };

  /* ---------- Sąsaja: mygtukas ir pranešimas ---------- */
  const btns = new Set();
  function syncBtns() {
    for (const b of btns) {
      b.textContent = EN() ? (ON ? '👪 Residents: on' : '👪 Residents: off') : ON ? '👪 Gyventojai: įj.' : '👪 Gyventojai: išj.';
      b.setAttribute('aria-pressed', ON ? 'true' : 'false');
      b.title = EN() ? 'Family members walk between rooms, a pet in the yard (off on low quality)' : 'Šeimos nariai vaikšto tarp kambarių, augintinis kieme (žemoje kokybėje – išjungta)';
    }
  }
  function lifeBtn(v) {
    const el = v.renderer && v.renderer.domElement, host = el && el.parentElement;
    if (!host) return null;
    if (v._ejLifeBtn && v._ejLifeBtn.parentElement === host) return v._ejLifeBtn;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ej-gyventojai';
    b.style.cssText = 'position:absolute;left:12px;bottom:78px;z-index:6;font:12px/1.2 system-ui,sans-serif;padding:5px 9px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(20,22,28,.55);color:#fff;cursor:pointer;';
    b.addEventListener('click', (e) => { e.stopPropagation(); E.lifeOn(!ON); views.add(v); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(b);
    btns.add(b);
    v._ejLifeBtn = b;
    syncBtns();
    return b;
  }
  function toast(v, msg) {
    const el = v.renderer && v.renderer.domElement, host = el && el.parentElement;
    if (!host) return;
    let t = v._ejLifeToast;
    if (!t || t.parentElement !== host) {
      t = document.createElement('div'); t.className = 'ej-gyventojai-klaida';
      t.style.cssText = 'position:absolute;left:12px;bottom:112px;z-index:6;max-width:70%;font:12px/1.3 system-ui,sans-serif;padding:6px 10px;border-radius:8px;background:rgba(120,30,20,.78);color:#fff;pointer-events:none;';
      host.appendChild(t); v._ejLifeToast = t;
    }
    t.textContent = msg; t.style.display = '';
    clearTimeout(t._tm); t._tm = setTimeout(() => { t.style.display = 'none'; }, 6000);
  }

  /* ---------- Testams ---------- */
  /** Būsena: { on, npcs: [{ id, x, y, level, st, target, visits, k }], pet: { kind, x, y, st, moved, inside }, errors }. */
  E.lifeState = function (v) {
    const L = v && v._ejLife;
    if (!L) return { on: ON, npcs: [], pet: null, errors: E.lifeErrors.slice() };
    return {
      on: ON,
      npcs: L.npcs.map((n) => ({ id: n.id, x: Math.round(n.x), y: Math.round(n.y), level: n.level, fy: +n.fy.toFixed(2), st: n.st, target: n.plan[n.ti] && n.plan[n.ti].name, visits: n.visits.slice(), k: +n.k.toFixed(2), act: n.plan[n.ti] && n.plan[n.ti].act })),
      pet: L.pet ? { kind: L.pet.kind, x: Math.round(L.pet.x), y: Math.round(L.pet.y), st: L.pet.st, moved: Math.round(L.pet.moved), inside: v._insideAt(L.pet.x, L.pet.y, 0), pool: isPool(v.p, L.pet.x, L.pet.y), lie: +L.pet.lie.toFixed(2) } : null,
      errors: E.lifeErrors.slice(),
    };
  };
  /** Pasiekiamumas: kiekvienam gyventojui – kiekvienas tikslas iš kiekvieno kito ({ who, from, to, ok, why }). */
  E.lifeCheck = function (v) {
    const tg = lifeTargets(v), out = [];
    const sets = [['suauges', [tg.kitchen, tg.sofa, tg.bedA]], ['vaikas', [tg.sofa, tg.bedK, tg.kitchen]]];
    for (const [who, list] of sets) {
      const pl = list.filter(Boolean);
      for (const a of pl) for (const b of pl) {
        if (a === b) continue;
        const r = planLeg(v, a.stand, a.level, b);
        out.push({ who, from: a.name, to: b.name, ok: !!r.wp, why: r.err || '', n: r.wp ? r.wp.length : 0 });
      }
    }
    return { targets: Object.fromEntries(Object.entries(tg).map(([k, t]) => [k, t ? { name: t.name, level: t.level, stand: t.stand.map(Math.round) } : null])), routes: out };
  };
  E._lifeTargets = lifeTargets;

  /* ---------- Pasiekiamumo ataskaita (→ Kokybė): tas pats maršrutų ieškiklis, kuriuo eina gyventojai ir „spustelėk ir eik“ ---------- */
  /** Laisvas taškas kambaryje (arčiausiai centro), kur gali stovėti žmogus (ne siena, ne baldas, ne laiptai) – arba null. */
  function roomPoint(v, r) {
    const li = r.level || 0, bb = N.G.bbox(r.pts), cx = r.pts.reduce((a, q) => a + q[0], 0) / r.pts.length, cy = r.pts.reduce((a, q) => a + q[1], 0) / r.pts.length;
    const cand = [];
    for (let x = bb.x0 + 15; x <= bb.x1 - 15; x += 20) for (let y = bb.y0 + 15; y <= bb.y1 - 15; y += 20) if (inPoly(x, y, r.pts)) cand.push([x, y, Math.hypot(x - cx, y - cy)]);
    cand.sort((a, b) => a[2] - b[2]);
    for (let i = 0; i < cand.length && i < 1500; i++) { const q = [cand[i][0], cand[i][1]]; if (freeAt(v, q, li)) return q; }
    return null;
  }
  /** Įėjimai: lauko durys 0 aukšte – taškas viduje už 55 cm nuo sienos (pirmiausia ne garažo vartai). */
  function entries(v) {
    const p = v.p, out = [];
    let g = null;
    try { g = N.levelGeom(p, 0); } catch (e) { return out; }
    for (const at of g.openings) {
      if (!at.wall || at.o.kind !== 'door') continue;
      const w = at.wall, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const sides = [1, -1].map((sg) => [c[0] + n[0] * sg * (w.t / 2 + 55), c[1] + n[1] * sg * (w.t / 2 + 55)]);
      const ins = sides.filter((q) => p.rooms.some((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && r.pts && inPoly(q[0], q[1], r.pts)));
      if (ins.length !== 1) continue; // vidaus durys (abi pusės viduje) arba nė vienos
      const q = ins[0];
      if (!freeAt(v, q, 0)) continue;
      out.push({ id: at.o.id, gate: isGateO(at.o), q });
    }
    out.sort((a, b) => (a.gate ? 1 : 0) - (b.gate ? 1 : 0));
    return out;
  }
  const isGateO = (o) => !!(N.Arch && N.Arch.isGarageDoor && N.Arch.isGarageDoor(o));
  const legLen = (from, wp) => { let L = 0, a = from; for (const q of wp) { L += Math.hypot(q.x - a[0], q.y - a[1]); a = [q.x, q.y]; } return L; };
  /** Ataskaita: nuo įėjimo (lauko durys) iki kiekvieno vidaus kambario – { ok, why, m (kelio ilgis), kaltė: 'baldai' | 'planas' };
   *  plius gyventojų ratas (virtuvė ↔ sofa ↔ miegamasis). Nepasiekiama kartojama be baldų: tada pasiekiama → kaltė baldai, ne → planas. */
  E.reachReport = function (v) {
    const p = v.p, en = entries(v), start = en[0] || null, rooms = [];
    const skip = (r) => r.void || r.attic || r.secret || /void|attic|shaft/.test(r.type || '');
    const noFurn = (fn) => { const saved = new Map(); for (const [li, d] of v.wd) { saved.set(li, d.boxes); d.boxes = []; } try { return fn(); } finally { for (const [li, b] of saved) v.wd.get(li).boxes = b; } };
    let skipped = 0, flood = null;
    for (const r of p.rooms) {
      if (N.isOutdoor(r) || !r.pts || r.pts.length < 3) continue;
      if (skip(r)) { skipped++; continue; }
      const nm = r.name || (N.ROOM_TYPES[r.type] || {}).name || r.type, li = r.level || 0, area = Math.abs(r.pts.reduce((a, q, i) => { const b = r.pts[(i + 1) % r.pts.length]; return a + q[0] * b[1] - b[0] * q[1]; }, 0)) / 2e4;
      const row = { id: r.id, name: nm, type: r.type, level: li, area: +area.toFixed(1), ok: false, why: '', m: 0, blame: '' };
      if (!start) { row.why = 'nėra lauko durų (įėjimo)'; row.cause = 'nėra lauko durų'; row.owner = 'P'; rooms.push(row); continue; }
      const inStart = inPoly(start.q[0], start.q[1], r.pts) && li === 0;
      let q = roomPoint(v, r), qBare = null;
      if (!q) qBare = noFurn(() => roomPoint(v, r));
      if (!q && !qBare) { row.why = 'kambaryje nėra vietos stovėti (≥ 56 cm)'; row.blame = 'planas'; row.cause = 'planas'; row.owner = 'P'; rooms.push(row); continue; }
      if (inStart) { row.ok = true; rooms.push(row); continue; }
      // nuo bet kurio įėjimo (dvibutis – kiekvienas butas pro savo duris)
      const tryAll = (pt) => { let last = null; for (const e of en) { const res = planLeg(v, e.q, 0, { level: li, stand: pt, name: nm }); if (res.wp) return { res, e }; last = res; } return { res: last || { err: 'nėra įėjimo' } }; };
      if (q) {
        const t = tryAll(q);
        if (t.res.wp) { row.ok = true; row.m = +(legLen(t.e.q, t.res.wp) / 100).toFixed(1); if (t.e !== start) row.door = t.e.id; rooms.push(row); continue; }
        row.why = t.res.err;
      } else row.why = 'kambarys užstatytas baldais';
      const bare = noFurn(() => tryAll(q || qBare).res);
      row.blame = bare.wp ? 'baldai' : 'planas';
      if (!bare.wp) { // be laiptų ploto – pasiekiama? (laiptai užstoja koridorių / duris)
        NO_STAIRS = true;
        try { if (noFurn(() => tryAll(q || qBare).res).wp) row.why = li > 0 ? 'durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama)' : 'kelią užstoja laiptai (per laiptų plotą – pasiekiama)'; } finally { NO_STAIRS = false; }
      }
      try { diagnose(v, row, r, q || qBare, tryAll, noFurn, () => flood || (flood = floodOf(v, en))); } catch (e) { row.cause = row.cause || 'kita'; }
      rooms.push(row);
    }
    const life = E.lifeCheck(v);
    return { entry: start ? { door: start.id, garage: start.gate, at: start.q.map(Math.round) } : null, entries: en.length, rooms, skipped, life: life.routes, targets: life.targets };
  };
  E._planLeg = planLeg;
  E._noStairs = (b) => { NO_STAIRS = !!b; };
  const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2, 0, 1); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
  /** Platyn (15 cm, 8 kryptys) 0 aukšte nuo įėjimų per _collide – kaip žmogus (be laiptų ploto); ar ieškiklis nerado to, kas pasiekiama. */
  function floodOf(v, en) {
    const S = 15, seen = new Map(), Q = [];
    const rs = v.p.rooms.filter((r) => (r.level || 0) === 0 && r.pts && r.pts.length >= 3), bb = N.G.bbox(rs.flatMap((r) => r.pts));
    const key = (i, j) => i * 100003 + j;
    for (const e of en) { const i = Math.round(e.q[0] / S), j = Math.round(e.q[1] / S); if (!seen.has(key(i, j))) { seen.set(key(i, j), 1); Q.push([i, j]); } }
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let k = 0; k < Q.length && k < 300000; k++) {
      const [i, j] = Q[k];
      for (const d of D) {
        const a = i + d[0], b = j + d[1], x = a * S, y = b * S;
        if (x < bb.x0 - 200 || x > bb.x1 + 200 || y < bb.y0 - 200 || y > bb.y1 + 200 || seen.has(key(a, b))) continue;
        seen.set(key(a, b), 0);
        const c = v._collide(x, y, 0);
        if (Math.hypot(c[0] - x, c[1] - y) > 0.5 || v._onStairs(x, y, 0)) continue;
        if (!v._clearPath([i * S, j * S], [x, y], 0, 4)) continue; // ne per sieną (plona siena tarp langelių)
        seen.set(key(a, b), 1); Q.push([a, b]);
      }
    }
    return (q) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (seen.get(key(Math.round(q[0] / S) + a, Math.round(q[1] / S) + b)) === 1) return true; return false; };
  }
  /** Nepasiekiamo kambario priežastis (Kokybei): cause – 'baldas užstoja' | 'laiptai' | 'laiptų pabaiga' | 'nėra durų' | 'durys per siauros' |
   *  'ieškiklis' (platyn pasiekiama – maršruto klaida) | 'planas'; owner – 'Interjeras' | 'P' | 'ĖJIMAS'; item – užstojantis baldas. */
  function diagnose(v, row, r, pt, tryAll, noFurn, getFlood) {
    const p = v.p, li = row.level;
    if (row.blame === 'baldai') {
      row.cause = 'baldas užstoja'; row.owner = 'Interjeras';
      const cand = [];
      for (const [l, wd] of v.wd) for (const b of wd.boxes || []) cand.push({ wd, b, d: Math.hypot(b.c[0] - pt[0], b.c[1] - pt[1]) + (l === li ? 0 : 400) });
      cand.sort((a, b) => a.d - b.d);
      for (const c of cand.slice(0, 16)) {
        const keep = c.wd.boxes; c.wd.boxes = keep.filter((x) => x !== c.b);
        let ok = false;
        try { ok = !!tryAll(pt).res.wp; } finally { c.wd.boxes = keep; }
        if (ok) { const it = p.items.find((x) => x.id === c.b.id); row.item = it ? { id: it.id, cat: it.cat, name: (N.ITEMS[it.cat] || {}).name || it.cat, at: [Math.round(it.x), Math.round(it.y)] } : { id: c.b.id }; break; }
      }
      if (!row.item) row.why += ' (keli baldai)';
      return;
    }
    if (/laiptai/.test(row.why)) { row.cause = 'laiptai'; row.owner = 'P'; return; }
    if (/nepasiekiami laiptai|nėra laiptų/.test(row.why)) { row.cause = 'laiptų pabaiga'; row.owner = 'P'; return; }
    // durys: angos ant kambario kontūro
    let g = null;
    try { g = N.levelGeom(p, li); } catch (e) { g = null; }
    const doors = [];
    if (g) for (const at of g.openings) {
      if (!at.wall || at.o.kind !== 'door') continue;
      const w = at.wall, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, c = [w.a[0] + ((w.b[0] - w.a[0]) / L) * at.along, w.a[1] + ((w.b[1] - w.a[1]) / L) * at.along];
      let dmin = 1e9;
      for (let i = 0; i < r.pts.length; i++) dmin = Math.min(dmin, segD(c, r.pts[i], r.pts[(i + 1) % r.pts.length]));
      if (dmin < w.t / 2 + 12) doors.push(at.o);
    }
    // durys į laiptų angą (prie durų – laiptų plotas, kitame aukšte – anga su turėklu)
    const sb = (v.wd.get(li) && v.wd.get(li).sboxes) || [];
    const inSb = (q) => sb.some((b) => { const dx = q[0] - b.c[0], dy = q[1] - b.c[1], a = dx * b.u[0] + dy * b.u[1], c = -dx * b.u[1] + dy * b.u[0]; return Math.abs(a) < b.hw + 25 && Math.abs(c) < b.hd + 25; });
    if (doors.length && doors.every((o) => { const at = g.openings.find((x) => x.o === o), w = at.wall, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      return [1, -1].some((sg) => inSb([c[0] - u[1] * sg * (w.t / 2 + 20), c[1] + u[0] * sg * (w.t / 2 + 20)])); })) {
      row.cause = 'laiptai'; row.owner = 'P'; row.why = li > 0 ? 'durys į laiptų angą' : 'durys į laiptų plotą'; return;
    }
    const open = p.rooms.some((o) => o !== r && (o.level || 0) === li && !N.isOutdoor(o) && o.pts && sharesOpenEdge(r, o));
    if (!doors.length && !open) { row.cause = 'nėra durų'; row.owner = 'P'; return; }
    if (doors.length && Math.max(...doors.map((o) => o.w || 0)) < 70) { row.cause = 'durys per siauros'; row.owner = 'P'; row.why += ' (' + Math.max(...doors.map((o) => o.w || 0)) + ' cm)'; return; }
    if (li === 0 && getFlood()(pt)) { row.cause = 'ieškiklis'; row.owner = 'ĖJIMAS'; row.why += ' (platyn pasiekiama)'; return; }
    row.cause = 'planas'; row.owner = 'P';
  }
  /** Ar kambariai turi bendrą kraštą be sienos (atvira jungtis – „be durų“, bet praeinama). */
  function sharesOpenEdge(a, b) {
    for (let i = 0; i < a.pts.length; i++) {
      const p0 = a.pts[i], p1 = a.pts[(i + 1) % a.pts.length], m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      for (let j = 0; j < b.pts.length; j++) if (segD(m, b.pts[j], b.pts[(j + 1) % b.pts.length]) < 2) return !!a.open || !!b.open;
    }
    return false;
  }
})();
