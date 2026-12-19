
/* ================= E2 (KELIONE 7): figūrėlė – žmogaus formos „aura“ =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. Figūrėlė – apvalus sukimosi kūnas (be lyties ir kultūros ženklų)
 * su galva, dalinai šviečianti (savas švytėjimas + permatomas kraštų švytėjimas), spalvos: geltona / balta / juoda;
 * mastelis – pagal ūgį (1,0–2,3 m). Matoma vaizduose „Iš viršaus“ ir „Trečiu asmeniu“, nematoma „Pirmu asmeniu“.
 * Į sceną dedama tik įprastam kadrui (e-view.js _tick → _figPre), todėl nepatenka į nuotraukas, video ir eksportą. */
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

  // kūno profilis (spindulys, aukštis) ūgio dalimis: pėdos → keliai → klubai → liemuo → pečiai → kaklas
  const PROFILE = [[0.001, 0], [0.05, 0.004], [0.066, 0.03], [0.07, 0.14], [0.078, 0.3], [0.098, 0.46], [0.104, 0.52], [0.094, 0.62], [0.104, 0.7], [0.122, 0.76], [0.118, 0.8], [0.075, 0.832], [0.036, 0.846], [0.033, 0.862], [0.001, 0.866]];
  const HEAD_Y = 0.925, HEAD_R = 0.068;

  const AURA_VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const AURA_FS = 'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(col * f * k, f * k); }';

  function bodyGeo() {
    const pts = new T.SplineCurve(PROFILE.map((q) => new T.Vector2(q[0], q[1]))).getPoints(48);
    pts[0].x = 0.001; pts[pts.length - 1].x = 0.001;
    const g = new T.LatheGeometry(pts, 32);
    g.computeVertexNormals();
    return g;
  }
  function buildFigure() {
    const g = new T.Group();
    g.name = 'figura';
    g.userData.fig = true;
    const body = new T.Group(); // mastelis – ūgis (m)
    const mBody = new T.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.82 });
    const mAura = new T.ShaderMaterial({ uniforms: { col: { value: new T.Color('#ffe680') }, k: { value: 1.0 } }, vertexShader: AURA_VS, fragmentShader: AURA_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const bg = bodyGeo(), hg = new T.SphereGeometry(HEAD_R, 28, 18);
    const b = new T.Mesh(bg, mBody), h = new T.Mesh(hg, mBody);
    h.position.y = HEAD_Y;
    const ab = new T.Mesh(bg, mAura), ah = new T.Mesh(hg, mAura);
    ab.scale.set(1.16, 1.02, 1.16); ab.position.y = -0.005;
    ah.scale.setScalar(1.2); ah.position.y = HEAD_Y;
    ab.renderOrder = ah.renderOrder = 3;
    body.add(b, h, ab, ah);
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
    g.userData.parts = { body, marks, mBody, mAura, mRing };
    return g;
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
    return this.figShow !== false;
  };
  /** e-view.js _tick: prieš kadrą – figūrėlė į sceną (grąžinama, kad po kadro būtų išimta). */
  P._figPre = function () {
    if (!this._figWanted()) { this._figOn = false; return null; }
    if (!this._fig) { this._fig = buildFigure(); this._figApplyColor(); }
    const f = this._fig, w = this.walk, H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    if (f.userData.color !== this.figColor) this._figApplyColor();
    // trečiu asmeniu kamera prie pat figūrėlės (nugara į sieną) – figūrėlė permatoma, kad neuždengtų vaizdo
    const fade = this.mode === 'walk' && this.third ? N.clamp((this.third.cur - 0.2) / 0.5, 0, 1) : 1;
    if (fade <= 0.02) { this._figOn = false; return null; }
    const pr = f.userData.parts;
    pr.mBody.opacity = 0.82 * fade; pr.mRing.opacity = 0.55 * fade; pr.mAura.uniforms.k.value = (this.figColor === 'black' ? 0.8 : 1.0) * fade;
    f.position.set(M(w.x), w.fy, M(w.y));
    f.rotation.y = -w.yaw;
    f.userData.parts.body.scale.setScalar(H);
    f.updateMatrixWorld(true);
    this.scene.add(f);
    this._figOn = true;
    return f;
  };
  /** Testams ir sąsajai: { shown, color, height (m), x, y, level, eye (m – akių aukštis virš grindų) }. */
  P.figState = function () {
    const w = this.walk;
    return { shown: this._figWanted(), color: this.figColor, height: Math.round(this.userHeight) / 100, x: Math.round(w.x), y: Math.round(w.y), level: w.level, eye: Math.round(this.userHeight * 0.93) / 100, type: this.camType };
  };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () {
    if (this._fig) this._fig.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    return _dispose.apply(this, arguments);
  };
})();
