
/* ================= ĖJIMAS 33: orai – sniegas ir lietus po kojomis (GRAFIKA LAUKAS: N.GL.weather) =================
 * Orų būsena – N.GL.weather.wx(v) = { sky: 'giedra' | 'debesuota' | 'lietus', snow } (parts3d/i2-gl-h-orai.js); be jos – nieko nedaroma
 * (testams – N.Ejimas.weatherTest). Taikoma tik lauke (ne pastate, _insideAt):
 *  - sniegas: žingsnis girgžda (garsas 'sniegas', e4-ejimas-garsai.js), lieka pėdsakas (vienas InstancedMesh, 80 vietų, pėdos forma, kryptis
 *    pagal pėdą), kuris per ~25 s išblunka iki sniego spalvos ir išnyksta;
 *  - lietus: kiekvienas žingsnis – pliūkštelėjimas per balą ir raibuliai (žiedas, ~1,2 s); fonas – lietaus garsas: lauke garsesnis,
 *    viduje tylesnis ir prislopintas (lašai į stogą / langus), sklandžiai keičiasi įeinant / išeinant.
 * Kabliukas: N.Ejimas.stepFx(v, x, y, level, yaw, danga, greitis) → danga (iš e4-ejimas-figura.js ir pirmo asmens žingsnių). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const FP_N = 80, FP_LIFE = 25, RP_N = 24, RP_LIFE = 1.2;

  /** Orai: { sky, snow } arba null. */
  E.weather = (v) => {
    if (E.weatherTest) return E.weatherTest;
    try { if (N.GL && N.GL.weather && N.GL.weather.wx) return N.GL.weather.wx(v); } catch (e) { /* GRAFIKA-L nėra */ }
    return null;
  };
  const outdoors = (v, x, y, level) => !(v._insideAt && v._insideAt(x, y, level));

  /* ---------- Pėdsakai ir raibuliai (InstancedMesh) ---------- */
  function footGeo() {
    const sh = new T.Shape();
    sh.absellipse(0.035, 0, 0.055, 0.04, 0, Math.PI * 2, false, 0); // pado priekis
    const heel = new T.Path(); heel.absellipse(-0.075, 0, 0.035, 0.032, 0, Math.PI * 2, false, 0);
    const g1 = new T.ShapeGeometry(sh, 12), g2 = new T.ShapeGeometry(new T.Shape(heel.getPoints(12)), 1);
    const merge = (a, b) => { const pa = [...a.attributes.position.array, ...b.attributes.position.array], ia = [...a.index.array, ...Array.from(b.index.array, (i) => i + a.attributes.position.count)]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pa, 3)); g.setIndex(ia); return g; };
    const g = merge(g1, g2); g.rotateX(-Math.PI / 2); g1.dispose(); g2.dispose();
    return g;
  }
  function decals(v) {
    if (v._ejWx) return v._ejWx;
    const mk = (geo, n, col, op) => {
      const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n);
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      m.frustumCulled = false; m.renderOrder = 3; m.userData.ejFront = true; m.count = n;
      const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, z);
      v.scene.add(m);
      return { m, t: new Float64Array(n).fill(-1e9), pos: new Float32Array(n * 4), i: 0, n, col: new T.Color(col) };
    };
    v._ejWx = { fp: mk(footGeo(), FP_N, '#8d98aa', 0.75), rp: mk(new T.RingGeometry(0.8, 1, 24).rotateX(-Math.PI / 2), RP_N, '#cfd8e2', 0.6) };
    return v._ejWx;
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _Y = new T.Vector3(0, 1, 0), _c = new T.Color(), WHITE = new T.Color('#ffffff');
  const now_ = () => performance.now() / 1000 + (E.wxShift || 0); // wxShift – testams (laiko pastūmimas)
  function put(D, x, y, z, yaw) { const i = D.i; D.i = (D.i + 1) % D.n; D.t[i] = now_(); D.pos[i * 4] = x; D.pos[i * 4 + 1] = y; D.pos[i * 4 + 2] = z; D.pos[i * 4 + 3] = yaw; return i; }
  /** Kas ~0,25 s: išblukinimas (spalva → sniego / balta), seni – paslepiami; raibuliai plečiasi. */
  function tick(v, force) {
    const W = v._ejWx;
    if (!W) return;
    const now = now_();
    if (!force && now - (W.last || 0) < 0.12) return;
    W.last = now;
    let busy = false;
    for (const [D, life, ring] of [[W.fp, FP_LIFE, false], [W.rp, RP_LIFE, true]]) {
      let ch = false;
      for (let i = 0; i < D.n; i++) {
        const age = now - D.t[i];
        if (age > life + 0.5) { if (D.t[i] > -1e8) { D.t[i] = -1e9; _m.makeScale(0, 0, 0); D.m.setMatrixAt(i, _m); ch = true; } continue; }
        const k = Math.max(0, Math.min(1, age / life));
        _q.setFromAxisAngle(_Y, -D.pos[i * 4 + 3]);
        const sc = ring ? 0.06 + 0.3 * k : 1;
        _s.set(sc, 1, sc); _p.set(D.pos[i * 4], D.pos[i * 4 + 1], D.pos[i * 4 + 2]);
        _m.compose(_p, _q, _s); D.m.setMatrixAt(i, _m);
        _c.copy(D.col).lerp(WHITE, ring ? k : k * k); D.m.setColorAt(i, _c);
        ch = true; busy = true;
      }
      if (ch) { D.m.instanceMatrix.needsUpdate = true; if (D.m.instanceColor) D.m.instanceColor.needsUpdate = true; v.dirty = true; }
      D.m.material.opacity = ring ? 0.6 : 0.75;
    }
    W.busy = busy;
  }

  /** Žingsnio kabliukas: sniegas – girgžda + pėdsakas; lietus – pliūkštelėjimas + raibuliai. Grąžina dangą garsui. */
  E.stepFx = function (v, x, y, level, yaw, sf, spd) {
    const W = E.weather(v);
    if (!W || sf === 'laiptai' || !outdoors(v, x, y, level)) return sf;
    const gy = v._floorAt ? v._floorAt(x, y, level).y : 0;
    if (W.snow) { const D = decals(v); put(D.fp, M(x), gy + 0.035, M(y), yaw); tick(v, true); v._ejWxSteps = (v._ejWxSteps || 0) + 1; return 'sniegas'; }
    if (W.sky === 'lietus') {
      const D = decals(v); put(D.rp, M(x), gy + 0.03, M(y), 0); tick(v, true);
      if (N.EjimasGarsai && N.EjimasGarsai.splash) N.EjimasGarsai.splash(Math.min(0.4, 0.1 + (spd || 0) / 1500));
      v._ejWxSteps = (v._ejWxSteps || 0) + 1;
    }
    return sf;
  };
  E.footprints = (v) => { const W = v && v._ejWx; if (!W) return 0; const now = now_(); let n = 0; for (let i = 0; i < W.fp.n; i++) if (now - W.fp.t[i] < FP_LIFE) n++; return n; };

  // kiekvienam ėjimo žingsniui: išblukinimas ir lietaus fonas (lauke garsiau, viduje – tyliau ir prislopinta)
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const r = _ws.call(this, dt);
    if (this.mode !== 'walk') return r;
    tick(this, false);
    const W = E.weather(this), G = N.EjimasGarsai, w = this.walk;
    if (G && G.ambient) {
      const rain = !!(W && W.sky === 'lietus' && !W.snow), inside = rain && !outdoors(this, w.x, w.y, w.level);
      const want = rain ? (inside ? 0.12 : 0.35) : 0, lp = inside ? 900 : 7000;
      if (!this._ejRain || this._ejRain.g !== want || this._ejRain.lp !== lp) { this._ejRain = { g: want, lp }; G.ambient('lietus', want, lp); }
    }
    return r || !!(this._ejWx && this._ejWx.busy);
  };
  // išėjus iš ėjimo – lietaus fonas tyla
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    if (this.mode !== 'walk' && this._ejRain && this._ejRain.g > 0 && N.EjimasGarsai && N.EjimasGarsai.ambient) { this._ejRain = { g: 0, lp: 7000 }; N.EjimasGarsai.ambient('lietus', 0, 7000); }
    return _tick.apply(this, arguments);
  };
  // naujas projektas – pėdsakai išvalomi
  const _sp = P.setProject;
  if (_sp) P.setProject = function () {
    const W = this._ejWx;
    if (W) { for (const D of [W.fp, W.rp]) { D.t.fill(-1e9); _m.makeScale(0, 0, 0); for (let i = 0; i < D.n; i++) D.m.setMatrixAt(i, _m); D.m.instanceMatrix.needsUpdate = true; } }
    return _sp.apply(this, arguments);
  };
})();
