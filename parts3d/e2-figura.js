
/* ================= E2 (KELIONE 7) + J8: figūrėlė – žmogaus formos „aura“ su procedūrine eisena =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. Figūrėlė be lyties ir kultūros ženklų, dalinai šviečianti
 * (savas švytėjimas + permatomas kraštų švytėjimas), spalvos: geltona / balta / juoda; mastelis – pagal ūgį (1,0–2,3 m).
 * Matoma vaizduose „Iš viršaus“ ir „Trečiu asmeniu“, nematoma „Pirmu asmeniu“.
 * Į sceną dedama tik įprastam kadrui (e-view.js _tick → _figPre), todėl nepatenka į nuotraukas, video ir eksportą.
 *
 * J8: kūnas sudalintas (dubuo, pilvas, krūtinė, galva su kaklu, žastai, dilbiai su plaštakomis, šlaunys, blauzdos, pėdos)
 * ir sujungtas procedūriniu skeletu (14 kaulų, be išorinių modelių ir failų). Visos dalys – viena geometrija (sukurta vieną
 * kartą) ir SkinnedMesh: 3 piešimo kvietimai (gylio paruošimas, kūnas, aura).
 * Animacija (kiekvienam kadrui, be naujų objektų):
 *  - eisenos fazė sukasi pagal nueitą atstumą (pėdos neslysta), žingsnio ilgis – pagal greitį (ėjimas → bėgimas sklandžiai);
 *  - pėdos „prikalamos“ prie paviršiaus: aukštis – _figTread (laiptuose – konkrečios pakopos paviršius, kaip nupiešta),
 *    laiptuose žingsnio taikinys perkeliamas, kad pėda būtų ant vienos pakopos (1–2 pakopos žingsniui);
 *  - kojos – dviejų kaulų IK (šlaunis + blauzda), kelias į pėdos pusę; dubuo nuleidžiamas, kad žemesnė pėda pasiektų;
 *    atsispiriant pakyla kulnas;
 *  - dubuo kyla / leidžiasi, sukasi ir svyra; krūtinė sukasi priešingai; rankos mojuoja priešfaziškai kojoms;
 *  - kūnas pasvyra į pagreitį ir į posūkį; sustojus – pėdos pristatomos (žingsnelis), stovint – kvėpavimas, svorio perkėlimas,
 *    galva pasisuka kameros žiūrėjimo kryptimi.
 * Įvestis – this.walk: x, y (cm), fy (m), level, yaw; jei yra – body (kūno kryptis), vx, vy (cm/s); kitaip kryptis ir greitis
 * skaičiuojami iš pozicijos pokyčio tarp kadrų (veikėjas sukasi į judėjimo kryptį). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (v) => v / 100;

  /** Spalvos: kūnas, savas švytėjimas (stiprumas) ir kraštų aura. */
  const FIG_COLORS = {
    yellow: { name: 'Geltona', body: '#ffd23f', em: '#ffb300', ei: 0.6, aura: '#ffe680' },
    white: { name: 'Balta', body: '#f4f6fa', em: '#ffffff', ei: 0.35, aura: '#ffffff' },
    black: { name: 'Juoda', body: '#17191e', em: '#000000', ei: 0, aura: '#9db2d0' },
  };
  N.FIG_COLORS = FIG_COLORS;

  /* ---------- Proporcijos (ūgio dalimis) ---------- */
  const HIP_Y = 0.53, HIP_W = 0.082, THIGH = 0.245, SHIN = 0.247, LEG = THIGH + SHIN;
  const BALL_X = 0.058, ANKLE_Y = 0.04; // pado „pagalvėlė“ – 5,8 % ūgio priekyje nuo kulkšnies, kulkšnis – 4 % virš pado
  const ABD_Y = 0.075, CHEST_Y = 0.085, SH_Y = 0.116, SH_W = 0.14, NECK_Y = 0.148, UARM = 0.175, FARM = 0.15;
  const B_PEL = 0, B_ABD = 1, B_CHEST = 2, B_HEAD = 3, B_UA = [4, 6], B_FA = [5, 7], B_TH = [8, 11], B_SH = [9, 12], B_FT = [10, 13], NB = 14;

  /* ---------- Aura: išpūstas apvalkalas su kraštų švytėjimu (su skeletu ir logaritminiu gyliu) ---------- */
  const AURA_VS = [
    '#include <common>', '#include <skinning_pars_vertex>', '#include <logdepthbuf_pars_vertex>',
    'uniform float grow; varying vec3 vN; varying vec3 vV;',
    'void main(){',
    '#include <beginnormal_vertex>', '#include <skinbase_vertex>', '#include <skinnormal_vertex>', '#include <begin_vertex>',
    'transformed += normal * grow;',
    '#include <skinning_vertex>',
    'vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = normalize(-mv.xyz);',
    'gl_Position = projectionMatrix * mv;',
    '#include <logdepthbuf_vertex>',
    '}',
  ].join('\n');
  const AURA_FS = [
    '#include <common>', '#include <logdepthbuf_pars_fragment>',
    'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV;',
    'void main(){', '#include <logdepthbuf_fragment>',
    'float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(col * f * k, f * k); }',
  ].join('\n');

  /* ---------- Geometrija (vieną kartą) ---------- */
  const _m4 = new T.Matrix4();
  /** Apvalių galų kūgis išilgai Y: nuo y0 (spindulys r0) iki y1 (r1). */
  function taper(y0, r0, y1, r1, seg) {
    const pts = [], n = 5;
    const lo = y1 > y0 ? [y0, r0] : [y1, r1], hi = y1 > y0 ? [y1, r1] : [y0, r0];
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * lo[1]), lo[0] + Math.sin(a) * lo[1])); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * hi[1]), hi[0] + Math.sin(a) * hi[1])); }
    return new T.LatheGeometry(pts, seg || 12);
  }
  /** Sukimosi forma pagal profilį [[r, y], ...] (iš apačios į viršų). */
  function lathe(prof, seg) {
    const pts = new T.SplineCurve(prof.map((q) => new T.Vector2(q[0], q[1]))).getPoints(prof.length * 4);
    pts[0].x = 1e-4; pts[pts.length - 1].x = 1e-4;
    return new T.LatheGeometry(pts, seg || 14);
  }
  function ellip(cx, cy, cz, rx, ry, rz, ws, hs) {
    const g = new T.SphereGeometry(1, ws || 14, hs || 10);
    g.applyMatrix4(_m4.makeScale(rx, ry, rz));
    g.applyMatrix4(_m4.makeTranslation(cx, cy, cz));
    return g;
  }
  /** Visos dalys → viena geometrija su skinIndex / skinWeight (kiekviena viršūnė priklauso vienam kaului). */
  function bodyGeo() {
    const parts = [];
    const add = (g, bone, sx, sz) => { if (sx || sz) g.applyMatrix4(_m4.makeScale(sx || 1, 1, sz || 1)); parts.push([g, bone]); };
    add(ellip(0, 0.03, 0, 0.07, 0.068, 0.1, 16, 12), B_PEL);
    add(lathe([[0.001, -0.03], [0.07, -0.025], [0.086, 0.01], [0.088, 0.06], [0.08, 0.1], [0.001, 0.11]]), B_ABD, 0.82, 1.08);
    add(lathe([[0.001, -0.02], [0.08, -0.012], [0.094, 0.04], [0.11, 0.095], [0.108, 0.125], [0.08, 0.145], [0.04, 0.156], [0.001, 0.16]], 16), B_CHEST, 0.74, 1.1);
    add(taper(0, 0.036, 0.07, 0.034, 10), B_HEAD);
    add(ellip(0.01, 0.097, 0, 0.062, 0.07, 0.055, 18, 14), B_HEAD);
    for (let s = 0; s < 2; s++) {
      add(taper(0, 0.03, -UARM, 0.025), B_UA[s]);
      add(taper(0, 0.025, -FARM, 0.018), B_FA[s]);
      add(ellip(0.004, -FARM - 0.042, 0, 0.024, 0.046, 0.014, 10, 8), B_FA[s]);
      add(taper(0, 0.054, -THIGH, 0.037), B_TH[s]);
      add(taper(0, 0.037, -SHIN, 0.023), B_SH[s]);
      add(ellip(0.028, -0.017, 0, 0.078, 0.023, 0.036, 14, 8), B_FT[s]);
    }
    let nv = 0, ni = 0;
    for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0, oi = 0;
    for (const [g, b] of parts) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, nn = g.attributes.normal, c = p.count;
      for (let i = 0; i < c; i++) {
        const k = (o + i) * 3;
        pos[k] = p.getX(i); pos[k + 1] = p.getY(i); pos[k + 2] = p.getZ(i);
        nor[k] = nn.getX(i); nor[k + 1] = nn.getY(i); nor[k + 2] = nn.getZ(i);
        si[(o + i) * 4] = b; sw[(o + i) * 4] = 1;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o;
      else for (let i = 0; i < c; i++) idx[oi++] = o + i;
      o += c;
      g.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    geo.setIndex(new T.BufferAttribute(idx, 1));
    return geo;
  }
  const BOX = new T.Box3(new T.Vector3(-0.2, 0, -0.26), new T.Vector3(0.2, 1, 0.26)); // stovinti figūrėlė (ūgio dalimis)
  function buildFigure() {
    const g = new T.Group();
    g.name = 'figura';
    g.userData.fig = true;
    const body = new T.Group(); // mastelis – ūgis (m)
    const bones = [];
    for (let i = 0; i < NB; i++) { const b = new T.Bone(); b.name = 'fig' + i; bones.push(b); body.add(b); }
    const skel = new T.Skeleton(bones, bones.map(() => new T.Matrix4()));
    const geo = bodyGeo();
    const mBody = new T.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.82 });
    // gylio paruošimas: permatomame kūne matomas tik artimiausias paviršius (ranka už liemens nepersišviečia)
    const mDepth = new T.MeshBasicMaterial({ colorWrite: false });
    const mAura = new T.ShaderMaterial({ uniforms: { col: { value: new T.Color('#ffe680') }, k: { value: 1.0 }, grow: { value: 0.009 } }, vertexShader: AURA_VS, fragmentShader: AURA_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const mk = (m, ro) => { const s = new T.SkinnedMesh(geo, m); s.bind(skel, new T.Matrix4()); s.boundingBox = BOX.clone(); s.renderOrder = ro; body.add(s); return s; };
    mk(mDepth, 1); mk(mBody, 2); const sAura = mk(mAura, 3);
    // žiedas po kojomis su kryptimi (matyti ir iš viršaus) – fiksuoto dydžio
    const mRing = new T.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide, fog: false });
    const ring = new T.Mesh(new T.RingGeometry(0.2, 0.27, 48), mRing);
    ring.rotation.x = -Math.PI / 2;
    const arrowGeo = new T.ShapeGeometry(new T.Shape([new T.Vector2(0.44, 0), new T.Vector2(0.31, 0.08), new T.Vector2(0.31, -0.08)]));
    const arrow = new T.Mesh(arrowGeo, mRing);
    arrow.rotation.x = -Math.PI / 2;
    const marks = new T.Group();
    marks.add(ring, arrow);
    marks.position.y = 0.02;
    ring.renderOrder = arrow.renderOrder = 2;
    g.add(body, marks);
    g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; });
    g.userData.parts = { body, marks, mBody, mAura, mRing, mDepth, bones, skel, sAura };
    return g;
  }

  /* ---------- Laiptų pakopos (kaip d-furn.js buildStairs: pakopa i kelio atkarpoje [i/n, (i+1)/n] – aukštyje (i+1)·h) ---------- */
  const STC = new WeakMap();
  function stairDesc(p, it, li) {
    const def = N.ITEMS[it.cat];
    if (!def || !def.stairs || !N.stairWorldPath) return null;
    const path = N.stairWorldPath(it), lv = N.getLevel(p, li);
    if (!path || path.length < 2 || !lv) return null;
    const dd = N.itemDims(it), z = M(N.levelZ(p, li)), up = N.getLevel(p, li + 1);
    const rise = up ? M(N.levelZ(p, li + 1)) - z : M(lv.height + lv.slab);
    let n = 0;
    try { const g = N.stairGeom ? N.stairGeom(it, p) : null; if (g && g.n && Math.abs(g.H - rise * 100) < 1) n = g.n; } catch (e) { n = 0; }
    if (!n) n = Math.max(3, Math.round(rise / 0.175));
    const segs = [];
    let tot = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const ax = path[i][0], ay = path[i][1], L = Math.hypot(path[i + 1][0] - ax, path[i + 1][1] - ay);
      if (L < 1e-6) continue;
      segs.push({ ax, ay, ux: (path[i + 1][0] - ax) / L, uy: (path[i + 1][1] - ay) / L, L, s: tot });
      tot += L;
    }
    if (!segs.length) return null;
    const a = ((it.rot || 0) * Math.PI) / 180;
    return { cx: it.x, cy: it.y, ca: Math.cos(a), sa: Math.sin(a), hw: dd.w / 2 + 5, hd: dd.d / 2 + 5, R: Math.min(dd.w, dd.d) / 2 + 5, spiral: def.stairs === 'spiral', lu: def.stairs === 'L' || def.stairs === 'U', wit: (def.stairs === 'Lw' || def.stairs === 'Uw') && N.stairWinderT ? it : null, lim: Math.min(dd.w, dd.d) * 0.4, segs, tot, n, z, rise, go: M(tot / n) };
  }
  function stairsOf(v, li) {
    const wl = v.wd && v.wd.get(li);
    if (!wl || !wl.stairs || !wl.stairs.length) return null;
    let a = STC.get(wl);
    if (!a) { a = wl.stairs.map((it) => stairDesc(v.p, it, li)).filter(Boolean); STC.set(wl, a); }
    return a;
  }
  /** Pažanga laiptais (neribota: < 0 – prieš pirmą pakopą, > 1 – už viršutinės) arba null, jei taškas ne laiptuose. */
  function stairT(d, x, y) {
    if (d.wit) return N.stairWinderT(d.wit, [x, y]); // pasukamos pakopos (stairs.js): pakopa pagal jos daugiakampį
    const dx = x - d.cx, dy = y - d.cy, lx = dx * d.ca + dy * d.sa, ly = -dx * d.sa + dy * d.ca;
    if (d.spiral) { if (Math.hypot(lx, ly) > d.R) return null; } else if (Math.abs(lx) > d.hw || Math.abs(ly) > d.hd) return null;
    let bd = Infinity, bs = 0;
    for (let i = 0; i < d.segs.length; i++) {
      const s = d.segs[i], px = x - s.ax, py = y - s.ay;
      let tc = px * s.ux + py * s.uy;
      const tcl = tc < 0 ? 0 : tc > s.L ? s.L : tc;
      const qd = Math.hypot(px - s.ux * tcl, py - s.uy * tcl);
      if (qd < bd) { bd = qd; if (!((i === 0 && tc < 0) || (i === d.segs.length - 1 && tc > s.L))) tc = tcl; bs = s.s + tc; }
    }
    if (d.lu && bd > d.lim) return null;
    return bs / d.tot;
  }
  /** Pėdos atramos aukštis (m) plano taške (cm): laiptuose – pakopos paviršius (kaip nupiešta), kitur – grindys / žemė. */
  P._figTread = function (x, y, level) {
    for (let li = level; li >= level - 1; li--) {
      const a = stairsOf(this, li);
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const d = a[k], t = stairT(d, x, y);
        if (t == null) continue;
        return t <= 0 ? d.z : d.z + Math.min(d.n, Math.floor(t * d.n) + 1) * (d.rise / d.n);
      }
    }
    return this._floorAt(x, y, level).y;
  };
  /** Laiptai po tašku (aprašas: n, rise, go – pakopos gylis m) arba null. */
  P._figStair = function (x, y, level) {
    for (let li = level; li >= level - 1; li--) {
      const a = stairsOf(this, li);
      if (a) for (let k = 0; k < a.length; k++) { const t = stairT(a[k], x, y); if (t != null && t > 0 && t < 1) return a[k]; }
    }
    return null;
  };

  /* ---------- Pagalbinės ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const adiff = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
  const frac = (v) => v - Math.floor(v);
  const TAU = Math.PI * 2;
  // laikini objektai (per kadrą naujų nekuriama)
  const _v = new T.Vector3(), _v2 = new T.Vector3(), _hip = [new T.Vector3(), new T.Vector3()], _ank = [new T.Vector3(), new T.Vector3()], _knee = new T.Vector3();
  const _pel = new T.Vector3(), _abd = new T.Vector3(), _chest = new T.Vector3(), _sh = new T.Vector3(), _pole = new T.Vector3(), _u = new T.Vector3();
  const _qP = new T.Quaternion(), _qA = new T.Quaternion(), _qC = new T.Quaternion(), _q = new T.Quaternion(), _e = new T.Euler(), _DOWN = new T.Vector3(0, -1, 0);
  const _snap = { x: 0, z: 0, y: 0 };

  function newFoot() { return { x: 0, z: 0, y: 0, yaw: 0, pa: 0, ly: 0, sw: false, t: 0, dur: 0, lock: false, fx: 0, fz: 0, fy: 0, fyaw: 0, tx: 0, tz: 0, ty: 0, tyaw: 0, rx: 1e9, rz: 1e9 }; }
  function newState() {
    return { init: false, x: 0, y: 0, level: 0, vx: 0, vy: 0, spd: 0, spd0: 0, acc: 0, body: 0, turn: 0, phase: 0, loco: false, mv: 0, run: 0,
      leanF: 0, leanR: 0, pyW: 0, look: 0, armL: 0, armR: 0, time: 0, still: 0, sf: 0.42, stepLen: 0.7, anim: 'idle', stair: null,
      feet: [newFoot(), newFoot()], out: [0, 0], ball: [[0, 0], [0, 0]] };
  }
  /** Laiptuose taikinys perkeliamas, kad pėdos atrama (nuo kulno iki pagalvėlės) būtų ant vienos pakopos. x, z – m. */
  function snapFoot(v, level, x, z, dx, dz, H) {
    const tr = (o) => v._figTread((x + dx * o) * 100, (z + dz * o) * 100, level);
    const a = -0.06 * H, b = 0.035 * H, h0 = tr(0);
    _snap.x = x; _snap.z = z; _snap.y = h0;
    if (Math.abs(tr(a) - h0) < 0.02 && Math.abs(tr(b) - h0) < 0.02) return _snap;
    for (let k = 1; k <= 6; k++) for (let sg = -1; sg <= 1; sg += 2) {
      const o = sg * k * 0.03, h = tr(o);
      if (Math.abs(tr(o + a) - h) < 0.02 && Math.abs(tr(o + b) - h) < 0.02) { _snap.x = x + dx * o; _snap.z = z + dz * o; _snap.y = h; return _snap; }
    }
    return _snap;
  }

  /** Figūrėlės spalva: 'yellow' | 'white' | 'black'. */
  P.setFigColor = function (c) {
    if (!FIG_COLORS[c]) return this.figColor;
    this.figColor = c;
    this._figApplyColor();
    this.dirty = true;
    return c;
  };
  P._figApplyColor = function () {
    const f = this._fig;
    if (!f) return;
    const C = FIG_COLORS[this.figColor] || FIG_COLORS.yellow, pr = f.userData.parts;
    pr.mBody.color.set(C.body); pr.mBody.emissive.set(C.em); pr.mBody.emissiveIntensity = C.ei;
    pr.mAura.uniforms.col.value.set(C.aura); pr.mAura.uniforms.k.value = this.figColor === 'black' ? 0.8 : 1.0;
    pr.mRing.color.set(C.aura);
    f.userData.color = this.figColor;
  };
  /** Ar figūrėlė rodoma: trečiu asmeniu – visada, iš viršaus – jei jau pastatyta (buvo vaikščiota), pirmu asmeniu – ne. */
  P._figWanted = function () {
    const w = this.walk;
    if (!this.p || !w || !w.placed) return false;
    if (this.mode === 'walk') return this.camType === 'third';
    if (this.cutaway && w.level > this.focus) return false;
    if (this.stage) return false; // N10: statybų peržiūroje (namas dar nebaigtas) figūrėlė nerodoma
    return this.figShow !== false;
  };

  /* ---------- Eisena ---------- */
  /** Ramios pėdos vieta (m): po kūnu, per klubų plotį į šoną (side: −1 kairė, 1 dešinė), ahead – į priekį judėjimo kryptimi. */
  function footHome(S, X, Z, side, H, ahead, mdx, mdz) {
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    _snap.x = X + cb * 0.03 * H + mdx * ahead - sb * side * HIP_W * H;
    _snap.z = Z + sb * 0.03 * H + mdz * ahead + cb * side * HIP_W * H;
    return _snap;
  }
  P._figReset = function (S, H) {
    const w = this.walk;
    S.x = w.x; S.y = w.y; S.level = w.level; S.vx = S.vy = S.spd = S.spd0 = S.acc = S.turn = 0;
    S.body = w.body != null ? w.body : w.yaw;
    S.loco = false; S.mv = S.run = S.leanF = S.leanR = 0; S.phase = 0; S.still = 0;
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    for (let i = 0; i < 2; i++) {
      const f = S.feet[i], h = footHome(S, M(w.x), M(w.y), i === 0 ? -1 : 1, H, 0, 0, 0);
      const s = snapFoot(this, w.level, h.x, h.z, cb, sb, H);
      f.x = s.x; f.z = s.z; f.y = s.y; f.yaw = S.body; f.sw = false; f.t = 0; f.pa = 0; f.lock = false;
    }
    S.pyW = w.fy + HIP_Y * H;
    S.init = true;
  };
  function startSwing(f, dur) {
    f.sw = true; f.t = 0; f.dur = dur; f.lock = false;
    f.fx = f.x; f.fz = f.z; f.fy = f.y; f.fyaw = f.yaw; f.tx = f.x; f.tz = f.z; f.ty = f.y; f.tyaw = f.yaw; f.rx = f.rz = 1e9;
  }
  /** Vienas kadras: eisenos būsena ir kaulų poza (dt – s). Grąžina, ar figūrėlė juda. */
  P._figAnim = function (dt) {
    const w = this.walk, bones = this._fig.userData.parts.bones;
    const H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    const S = this._figS || (this._figS = newState());
    if (!S.init || !this._figOn || Math.hypot(w.x - S.x, w.y - S.y) > 120 || Math.abs(w.level - S.level) > 1) this._figReset(S, H);
    S.time += dt;
    // --- greitis ir kryptis ---
    const ddx = w.x - S.x, ddy = w.y - S.y, dist = M(Math.hypot(ddx, ddy));
    S.x = w.x; S.y = w.y; S.level = w.level;
    const rvx = w.vx != null ? w.vx : dt > 0 ? ddx / dt : 0, rvy = w.vy != null ? w.vy : dt > 0 ? ddy / dt : 0;
    const kv = Math.min(1, dt * 10);
    S.vx += (rvx - S.vx) * kv; S.vy += (rvy - S.vy) * kv;
    const spd = Math.hypot(S.vx, S.vy);
    S.acc += ((dt > 0 ? (spd - S.spd0) / dt : 0) - S.acc) * Math.min(1, dt * 5); S.spd0 = spd; S.spd = spd;
    const b0 = S.body;
    if (w.body != null) S.body = w.body;
    else if (spd > 25) S.body += adiff(Math.atan2(S.vy, S.vx), S.body) * Math.min(1, dt * 9); // kaip GTA: sukasi į judėjimo kryptį
    S.turn += ((dt > 0 ? adiff(S.body, b0) / dt : 0) - S.turn) * Math.min(1, dt * 6);
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    const mdx = spd > 5 ? S.vx / spd : cb, mdz = spd > 5 ? S.vy / spd : sb;
    S.mv += (sstep(10, 60, spd) - S.mv) * Math.min(1, dt * 6);
    S.run += (sstep(190, 300, spd) - S.run) * Math.min(1, dt * 4);
    const mv = S.mv, run = S.run, X = M(w.x), Z = M(w.y);
    // --- žingsnio ilgis ir fazė (fazė sukasi pagal nueitą atstumą – pėdos neslysta) ---
    const stair = this._figStair(w.x, w.y, w.level);
    S.stair = stair;
    let stepLen = H * clamp(0.25 + 0.0012 * spd, 0.25, 0.72);
    if (stair && stair.go > 0.12) stepLen = clamp(Math.round(stepLen / stair.go), 1, 2) * stair.go; // 1–2 pakopos žingsniui
    const sf = 0.42 + 0.24 * run; // pėdos ore dalis (bėgant – ilgiau, su skrydžio faze)
    S.sf = sf; S.stepLen = stepLen;
    const loco = spd > 12 && dist > 0;
    const F = S.feet;
    if (loco && !S.loco && !F[0].sw && !F[1].sw) {
      // pradėti eiti: pirmiau žengia labiau atsilikusi pėda
      const d0 = (F[0].x - X) * mdx + (F[0].z - Z) * mdz, d1 = (F[1].x - X) * mdx + (F[1].z - Z) * mdz;
      const lead = d0 <= d1 ? 0 : 1;
      S.phase = lead === 0 ? 0 : 0.5;
      startSwing(F[lead], 0);
    }
    S.loco = loco;
    const dphi = loco ? dist / (2 * stepLen) : 0, ph0 = S.phase;
    S.phase = frac(ph0 + dphi);
    for (let i = 0; i < 2; i++) {
      const f = F[i], o = F[1 - i], side = i === 0 ? -1 : 1;
      if (loco && !f.sw && dphi > 0 && frac(S.phase + 0.5 * i) < frac(ph0 + 0.5 * i)) startSwing(f, 0);
      // per toli nutolusi atraminė pėda (slydimas palei sieną, staigus posūkis) – skubus žingsnis
      if (!f.sw && Math.hypot(f.x - X, f.z - Z) > 0.4 * H) startSwing(f, 0.18);
      if (!f.sw && !loco && !o.sw) {
        // stovint: pėdos pristatomos į ramią padėtį (sustojimo žingsnelis, posūkis vietoje)
        let h = footHome(S, X, Z, side, H, 0, 0, 0);
        const e = Math.hypot(f.x - h.x, f.z - h.z);
        h = footHome(S, X, Z, -side, H, 0, 0, 0);
        const eo = Math.hypot(o.x - h.x, o.z - h.z);
        if ((e > 0.07 * H && e >= eo) || Math.abs(adiff(f.yaw, S.body)) > 0.6) startSwing(f, 0.3);
      }
      if (!f.sw) continue;
      f.t += f.dur > 0 ? dt / f.dur : loco ? dphi / sf : dt / 0.2;
      // taikinys – kur pėda nusileis (paskutiniame trečdalyje nebekeičiamas)
      if (!f.lock) {
        const ahead = f.dur > 0 ? (loco ? (1 - sf) * stepLen * 0.5 : 0) : Math.max(0, 1 - f.t) * sf * 2 * stepLen + (1 - sf) * stepLen;
        const h = footHome(S, X, Z, side, H, ahead, mdx, mdz), tx = h.x, tz = h.z;
        if (Math.hypot(tx - f.rx, tz - f.rz) > 0.01) {
          let s = snapFoot(this, w.level, tx, tz, cb, sb, H), sx = s.x, sz = s.z, sy = s.y;
          // laiptų posūkyje (U su pasukamomis pakopomis, ĖJIMAS) taikinys „ahead“ kryptimi iššokdavo už laiptų galo (už sienos – apatinio
          // aukšto grindys, 1,4 m žemiau): pėda nepasiekiama, IK ištiesta – pėda ore. Taikinys traukiamas atgal, kol aukštis pasiekiamas.
          if (Math.abs(sy - w.fy) > 0.45 * H) for (let k = 1; k <= 6; k++) {
            const h2 = footHome(S, X, Z, side, H, ahead * (1 - k / 7), mdx, mdz);
            s = snapFoot(this, w.level, h2.x, h2.z, cb, sb, H);
            if (Math.abs(s.y - w.fy) <= 0.45 * H) { sx = s.x; sz = s.z; sy = s.y; break; }
          }
          f.rx = tx; f.rz = tz; f.tx = sx; f.tz = sz; f.ty = sy;
        }
        f.tyaw = S.body;
        if (f.t > 0.65) f.lock = true;
      }
      if (f.t >= 1) { f.sw = false; f.x = f.tx; f.z = f.tz; f.y = f.ty; f.yaw = f.tyaw; f.t = 0; }
    }
    // --- dubuo: kilimas / leidimasis, sukimas, svyravimas, pasvirimas į pagreitį ir posūkį ---
    const ph = S.phase, phm = (1 + sf) / 2;
    const c2 = Math.cos(2 * TAU * (ph - phm)), c1 = Math.cos(TAU * (ph - phm)), tw = Math.cos(TAU * (ph - sf / 2));
    const idle = 1 - mv, br = Math.sin((TAU * S.time) / 3.8), ws = Math.sin((TAU * S.time) / 7.3);
    S.leanF += (0.04 * mv + 0.14 * run + clamp(S.acc * 0.0003, -0.1, 0.14) - S.leanF) * Math.min(1, dt * 6);
    S.leanR += (clamp(((S.turn * spd) / 100) * 0.08, -0.22, 0.22) - S.leanR) * Math.min(1, dt * 6);
    const lean = S.leanF;
    const twist = -mv * (0.09 + 0.06 * run) * tw;
    const roll = -mv * 0.035 * (1 - run) * tw + S.leanR * 0.5 + idle * 0.025 * ws;
    const sway = -mv * 0.014 * (1 - run) * c1 + idle * 0.011 * ws;
    const bob = mv * (0.011 * (1 - run) - 0.02 * run) * c2 * H;
    const wantY = w.fy + H * (HIP_Y - 0.004 - 0.016 * mv - 0.035 * run) + bob;
    S.pyW += (wantY - S.pyW) * Math.min(1, dt * 12);
    _e.set(roll, twist, -lean * 0.4, 'YXZ'); _qP.setFromEuler(_e);
    // pėdos → kūno koordinatės (ūgio dalimis); atraminės pėdos kulnas kyla, kai dubuo jau toli priekyje
    let py = (S.pyW - w.fy) / H;
    const pyMin = py - 0.2;
    for (let i = 0; i < 2; i++) {
      const f = F[i];
      let bx, by, bz, yaw = f.yaw, pa = 0;
      if (f.sw) {
        const s = clamp(f.t, 0, 1), hs = s * s * (3 - 2 * s), dy = f.ty - f.fy;
        const ve = dy > 0.03 ? sstep(0, 0.6, s) : dy < -0.03 ? sstep(0.35, 1, s) : hs; // aukštyn – pirma pakelti, žemyn – vėliau nuleisti
        const lift = H * (f.dur > 0 ? 0.03 : 0.05 + 0.035 * run) + (Math.abs(dy) > 0.03 ? 0.035 : 0);
        bx = f.fx + (f.tx - f.fx) * hs; bz = f.fz + (f.tz - f.fz) * hs; by = f.fy + dy * ve + lift * Math.sin(Math.PI * s);
        yaw = f.fyaw + adiff(f.tyaw, f.fyaw) * hs;
        pa = Math.sin(Math.PI * s) * (-0.6 * (1 - s) + 0.4 * s) * (f.dur > 0 ? 0.4 : 1);
      } else { bx = f.x; by = f.y; bz = f.z; }
      const dx = bx - X, dz = bz - Z;
      _ank[i].set((dx * cb + dz * sb) / H, (by - w.fy) / H, (-dx * sb + dz * cb) / H);
      const ly = S.body - yaw, fx = Math.cos(ly), fz = -Math.sin(ly);
      _hip[i].set(0, 0, (i === 0 ? -1 : 1) * HIP_W).applyQuaternion(_qP); // klubas dubens atžvilgiu
      if (!f.sw) {
        const behind = (_hip[i].x - _ank[i].x) * fx + (_hip[i].z + sway - _ank[i].z) * fz;
        pa = -clamp((behind - 0.1) / 0.2, 0, 1) * 0.85;
      }
      f.pa = pa; f.ly = ly;
      // kulkšnis = pagalvėlė + pasuktas poslinkis (−BALL_X, ANKLE_Y)
      const c = Math.cos(pa), s2 = Math.sin(pa), ox = -BALL_X * c - ANKLE_Y * s2, oy = -BALL_X * s2 + ANKLE_Y * c;
      _ank[i].x += fx * ox; _ank[i].z += fz * ox; _ank[i].y += oy;
      // dubuo nuleidžiamas, kad atraminė pėda pasiektų
      if (!f.sw) {
        const hx = _hip[i].x - _ank[i].x, hz = _hip[i].z + sway - _ank[i].z, hd = Math.hypot(hx, hz), R = LEG * 0.995;
        if (hd < R) py = Math.min(py, _ank[i].y + Math.sqrt(R * R - hd * hd) - _hip[i].y);
      }
    }
    py = Math.max(py, pyMin);
    S.pyW = w.fy + py * H;
    _pel.set(0, py, sway);
    bones[B_PEL].position.copy(_pel); bones[B_PEL].quaternion.copy(_qP);
    // --- kojos: dviejų kaulų IK (šlaunis + blauzda), kelias – pėdos kryptimi ---
    for (let i = 0; i < 2; i++) {
      const hp = _hip[i].add(_pel), A = _ank[i], f = F[i];
      _u.subVectors(A, hp);
      let L = _u.length();
      if (L < 1e-5) { _u.set(0, -1, 0); L = 1e-5; } else _u.divideScalar(L);
      L = clamp(L, 0.25 * LEG, LEG * 0.9995);
      A.copy(hp).addScaledVector(_u, L);
      const xk = (THIGH * THIGH - SHIN * SHIN + L * L) / (2 * L), hk = Math.sqrt(Math.max(0, THIGH * THIGH - xk * xk));
      _pole.set(Math.cos(f.ly), 0.05, -Math.sin(f.ly) + (i === 0 ? -0.08 : 0.08));
      _pole.addScaledVector(_u, -_pole.dot(_u));
      if (_pole.lengthSq() < 1e-8) _pole.set(1, 0, 0); else _pole.normalize();
      _knee.copy(hp).addScaledVector(_u, xk).addScaledVector(_pole, hk);
      const th = bones[B_TH[i]], sh = bones[B_SH[i]], ft = bones[B_FT[i]];
      th.position.copy(hp); th.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(_knee, hp).normalize());
      sh.position.copy(_knee); sh.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(A, _knee).normalize());
      ft.position.copy(A); _e.set(0, f.ly, f.pa, 'YZX'); ft.quaternion.setFromEuler(_e);
      // tikroji pado pagalvėlės vieta (cm) ir aukštis (m) – figState, testams
      const c = Math.cos(f.pa), s2 = Math.sin(f.pa), bxl = BALL_X * c + ANKLE_Y * s2, byl = BALL_X * s2 - ANKLE_Y * c;
      const lx = A.x + Math.cos(f.ly) * bxl, lz = A.z - Math.sin(f.ly) * bxl;
      S.out[i] = w.fy + (A.y + byl) * H;
      S.ball[i][0] = w.x + (lx * cb - lz * sb) * H * 100; S.ball[i][1] = w.y + (lx * sb + lz * cb) * H * 100;
    }
    // --- liemuo (krūtinė sukasi priešingai dubeniui, kvėpavimas), galva (žiūri kameros kryptimi) ---
    _abd.set(0, ABD_Y, 0).applyQuaternion(_qP).add(_pel);
    _e.set(0, -twist * 0.85, -lean * 0.3, 'YXZ'); _q.setFromEuler(_e); _qA.multiplyQuaternions(_qP, _q);
    bones[B_ABD].position.copy(_abd); bones[B_ABD].quaternion.copy(_qA);
    _chest.set(0, CHEST_Y, 0).applyQuaternion(_qA).add(_abd);
    _e.set(-roll * 0.3, -twist * 0.85, -lean * 0.3 - 0.012 * br * idle, 'YXZ'); _q.setFromEuler(_e); _qC.multiplyQuaternions(_qA, _q);
    const cbn = bones[B_CHEST];
    cbn.position.copy(_chest); cbn.quaternion.copy(_qC); cbn.scale.set(1 + 0.022 * br * idle, 1 + 0.004 * br * idle, 1 + 0.01 * br * idle);
    let look = adiff(S.body, w.yaw);
    look = Math.abs(look) < 1.9 ? clamp(look, -0.75, 0.75) * 0.7 : 0;
    S.look += (look - S.look) * Math.min(1, dt * 4);
    const hb = bones[B_HEAD];
    hb.position.set(0, NECK_Y, 0).applyQuaternion(_qC).add(_chest);
    _e.set(-S.leanR * 0.3 - roll * 0.4, S.look, -0.4 * lean + 0.01 * c2 * mv, 'YXZ'); hb.quaternion.setFromEuler(_e);
    // --- rankos: mojuoja priešfaziškai kojoms (pagal tikrąją pėdų padėtį), bėgant – sulenktos per alkūnes ---
    const amp = mv * (0.42 + 0.33 * run), half = Math.max(0.08, (0.5 * stepLen) / H);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const fl = clamp((_ank[i].x + BALL_X - 0.03) / half, -1, 1);
      const want = -fl * amp + 0.12 * run + idle * 0.02 * br;
      if (i === 0) S.armL += (want - S.armL) * Math.min(1, dt * 12); else S.armR += (want - S.armR) * Math.min(1, dt * 12);
      const sw = i === 0 ? S.armL : S.armR;
      const el = 0.2 + 0.22 * mv * (1 - run) + 1.15 * run + 0.25 * Math.max(0, sw);
      const ab = (0.075 + 0.05 * run + 0.004 * br * idle) * -side;
      _sh.set(0, SH_Y, side * SH_W).multiply(cbn.scale).applyQuaternion(_qC).add(_chest);
      const ua = bones[B_UA[i]], fa = bones[B_FA[i]];
      _v.set(Math.sin(sw), -Math.cos(sw) * Math.cos(ab), -Math.cos(sw) * Math.sin(ab));
      ua.position.copy(_sh); ua.quaternion.setFromUnitVectors(_DOWN, _v);
      _v2.set(Math.sin(sw + el), -Math.cos(sw + el) * Math.cos(ab), -Math.cos(sw + el) * Math.sin(ab));
      fa.position.copy(_sh).addScaledVector(_v, UARM); fa.quaternion.setFromUnitVectors(_DOWN, _v2);
    }
    // --- būsena ---
    const moving = loco || F[0].sw || F[1].sw;
    S.anim = !loco && mv < 0.3 ? 'idle' : stair ? 'stairs' : run > 0.5 ? 'run' : 'walk';
    S.still = moving || mv > 0.02 ? 0 : S.still + dt;
    return moving;
  };
  /** Ar figūrėlei reikia kito kadro: eina, baigia žingsnį ar dar nusistovi; stovint – kvėpavimas ~15 k/s pirmas 15 s. */
  P._figBusy = function () {
    const S = this._figS;
    if (!this._figOn || !S || !S.init || this.mode !== 'walk') return false;
    if (S.loco || S.feet[0].sw || S.feet[1].sw || S.mv > 0.02 || Math.abs(S.leanF) > 0.004 || Math.abs(S.leanR) > 0.004) return true;
    if (S.still > 15) return false;
    const now = performance.now();
    if (now - (this._figIdleT || 0) < 66) return false;
    this._figIdleT = now;
    return true;
  };
  // e-view.js _walkStep grąžina, ar reikia perpiešti – figūrėlės animacijai kadrai prašomi ir stovint vietoje
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) { const r = _ws.call(this, dt); return this._figBusy() || r; };

  /** e-view.js _tick: prieš kadrą – figūrėlė į sceną (grąžinama, kad po kadro būtų išimta). dtSim – tik testams (fiksuotas žingsnis, s). */
  P._figPre = function (dtSim) {
    if (!this._figWanted()) { this._figOn = false; return null; }
    if (!this._fig) { this._fig = buildFigure(); this._figApplyColor(); }
    const f = this._fig, w = this.walk, H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    if (f.userData.color !== this.figColor) this._figApplyColor();
    // trečiu asmeniu kamera prie pat figūrėlės (nugara į sieną) – figūrėlė permatoma, kad neuždengtų vaizdo
    const fade = this.mode === 'walk' && this.third ? Math.max(N.clamp((this.third.cur - 0.2) / 0.5, 0, 1), N.clamp(((this.third.fpk || 0) - 0.2) / 0.4, 0, 1)) : 1; // ankštai kamera virš galvos – figūra lieka matoma (fpk)
    if (fade <= 0.02) { this._figOn = false; return null; }
    const pr = f.userData.parts;
    // užstota siena ar daiktu (e-view.js _figOcc) – aura matoma per sienas (rentgeno siluetas), kūnas – kaip įprasta
    const occ = this._figOcc === true;
    pr.mBody.opacity = 0.82 * fade; pr.mRing.opacity = 0.55 * fade; pr.mAura.uniforms.k.value = (this.figColor === 'black' ? 0.8 : 1.0) * fade * (occ ? 1.35 : 1);
    if (pr.mAura.depthTest === occ) { pr.mAura.depthTest = !occ; pr.sAura.renderOrder = occ ? 999 : 3; }
    const now = performance.now();
    const dt = dtSim > 0 ? Math.min(0.1, dtSim) : this._figT ? Math.min(0.1, Math.max(0, (now - this._figT) / 1000)) : 1 / 60;
    this._figT = now;
    try { this._figAnim(dt); } catch (e) { if (!this._figErr) { this._figErr = true; console.warn('figūrėlės animacija', e); } }
    const S = this._figS, body = S && S.init ? S.body : w.yaw;
    f.position.set(M(w.x), w.fy, M(w.y));
    f.rotation.y = -body;
    pr.marks.rotation.y = body - w.yaw; // rodyklė – žiūrėjimo kryptis
    pr.body.scale.setScalar(H);
    f.updateMatrixWorld(true);
    this.scene.add(f);
    this._figOn = true;
    return f;
  };
  /** Testams ir sąsajai: { shown, color, height (m), x, y, level, eye (m), type, anim: 'idle'|'walk'|'run'|'stairs',
   *  feet: [kairė, dešinė] – pado aukštis (m), stance: ar pėda atrama, ball: pado taškas plane (cm), body (rad), spd (cm/s),
   *  xray: aura matoma per sienas (užstota) }. */
  P.figState = function () {
    const w = this.walk, S = this._figS, ok = !!(S && S.init);
    const r3 = (v) => Math.round(v * 1000) / 1000;
    return { shown: this._figWanted(), color: this.figColor, height: Math.round(this.userHeight) / 100, x: Math.round(w.x), y: Math.round(w.y), level: w.level, eye: Math.round(this.userHeight * 0.93) / 100, type: this.camType,
      anim: ok ? S.anim : 'idle', feet: ok ? [r3(S.out[0]), r3(S.out[1])] : [r3(w.fy), r3(w.fy)], stance: ok ? [!S.feet[0].sw, !S.feet[1].sw] : [true, true],
      ball: ok ? S.ball.map((b) => [Math.round(b[0]), Math.round(b[1])]) : null, body: ok ? r3(S.body) : w.yaw, spd: ok ? Math.round(S.spd) : 0, xray: !!(this._fig && !this._fig.userData.parts.mAura.depthTest) };
  };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () {
    if (this._fig) {
      const pr = this._fig.userData.parts;
      this._fig.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      if (pr.skel) pr.skel.dispose();
      [pr.mBody, pr.mAura, pr.mRing, pr.mDepth].forEach((m) => m && m.dispose());
    }
    return _dispose.apply(this, arguments);
  };
})();
