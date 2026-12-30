
/* ================= Grafikos kokybė ir realaus laiko apdorojimas (P, 2 dalis) =================
 * Kokybės lygiai „Žema / Vidutinė / Aukšta“ ir „Automatinė“ (pagal vaizdo plokštę ir matuojamą kadrų dažnį):
 *  – Žema: tiesioginis piešimas, raiška 0,75, šešėliai 1024 (paprasti PCF), LOD – daiktai < 7 px ekrane nepiešiami;
 *  – Vidutinė: kadras į HDR tekstūrą → SSAO (pusė raiškos, su glotninimu) → švelnus „bloom“ → ACES / pasirinkti tonai → FXAA;
 *    šešėliai 2048 minkšti + 2-oji kaskada (1024) aplink figūrėlę / kameros tikslą (aštresni šešėliai arti);
 *  – Aukšta: tas pats, raiška iki 2×, šešėliai 4096, stipresnis SSAO, be LOD (Vidutinė – < 3 px).
 * Automatinė: pradinis lygis pagal vaizdo plokštę (programinis WebGL → Žema; integruota (Intel, Mali, Adreno…) → Vidutinė; kita → Aukšta),
 * tada kas 2 s: jei kadrų dažnis < 50 FPS (vaizdas piešiamas nepertraukiamai) – lygis žemyn; jei laikomas ekrano dažnis (~60) 12 s –
 * bandoma aukštyn (ne dažniau kaip kas 60 s ir ne į lygį, nuo kurio ką tik nusileista).
 * Nuotraukos, video, PDF vaizdai piešiami savais keliais (e-view.js) – šis failas jų nekeičia. FXAA – pagal NVIDIA FXAA 3.11
 * (three.js examples/jsm/shaders/FXAAShader.js, MIT), „bloom“ – dvigubo filtro (dual Kawase) schema, SSAO – savas (kaip ACC_FS).
 */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (v) => v / 100;

  const Q = {
    low: { name: 'Žema', pr: 0.75, shadow: 1024, soft: false, post: false, ao: 0, bloom: 0, lodPx: 7 },
    med: { name: 'Vidutinė', pr: 1, shadow: 2048, soft: true, post: true, ao: 0.6, bloom: 0.06, lodPx: 3, near: 7, nearMap: 1024 },
    high: { name: 'Aukšta', pr: 2, shadow: 4096, soft: true, post: true, ao: 0.75, bloom: 0.08, lodPx: 0, near: 9, nearMap: 2048 },
  };
  const ORDER = ['low', 'med', 'high'];
  N.GFX_LEVELS = Q;

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // SSAO: normalė iš gylio, 12 mėginių pusrutulyje, stabilus 4×4 triukšmas (išlyginamas glotninimu)
  const AO_FS = `
    uniform sampler2D tDepth; uniform mat4 proj; uniform mat4 invProj; uniform vec2 res; uniform float radius;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    float bayer(vec2 p){ p = mod(floor(p), 4.0); return mod(p.x * 4.0 + p.y * 7.0 + p.x * p.y * 3.0, 16.0) / 16.0; }
    void main(){
      float d = texture2D(tDepth, vUv).x;
      if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec2 px = 1.0 / res;
      vec3 Pp = viewPos(vUv);
      vec3 pr = viewPos(vUv + vec2(px.x, 0.0)) - Pp, pl = Pp - viewPos(vUv - vec2(px.x, 0.0));
      vec3 pu = viewPos(vUv + vec2(0.0, px.y)) - Pp, pd = Pp - viewPos(vUv - vec2(0.0, px.y));
      vec3 dx = abs(pr.z) < abs(pl.z) ? pr : pl, dy = abs(pu.z) < abs(pd.z) ? pu : pd;
      vec3 Nn = normalize(cross(dx, dy));
      if (dot(Nn, Pp) > 0.0) Nn = -Nn;
      float seed = bayer(gl_FragCoord.xy);
      vec3 t1 = normalize(abs(Nn.y) < 0.9 ? cross(Nn, vec3(0.0, 1.0, 0.0)) : cross(Nn, vec3(1.0, 0.0, 0.0)));
      vec3 t2 = cross(Nn, t1);
      vec3 Pb = Pp + Nn * (0.003 * abs(Pp.z));
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float r1 = fract(seed + fi * 0.618034), ph = 6.2831853 * fract(seed * 7.0 + fi * 0.381966);
        float st = sqrt(r1), ct = sqrt(1.0 - r1);
        vec3 dir = t1 * cos(ph) * st + t2 * sin(ph) * st + Nn * ct;
        float s = (fi + 1.0) / 12.0; s = mix(0.12, 1.0, s * s);
        vec3 S = Pb + dir * radius * s;
        vec4 c = proj * vec4(S, 1.0);
        vec2 suv = c.xy / c.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
        float sz = viewPos(suv).z;
        float range = smoothstep(0.0, 1.0, radius / max(1e-4, abs(Pp.z - sz)));
        occ += (sz >= S.z + 0.01 + 0.003 * abs(Pp.z) ? 1.0 : 0.0) * range;
      }
      float ao = clamp(1.0 - occ / 12.0, 0.0, 1.0);
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }`;
  // gylį gerbiantis glotninimas (4×4 triukšmui išlyginti), dir – (1,0) arba (0,1)
  const BLUR_FS = `
    uniform sampler2D tAo; uniform sampler2D tDepth; uniform vec2 res; uniform vec2 dir; uniform float near; uniform float far;
    varying vec2 vUv;
    float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    void main(){
      float z0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
      for (int i = -3; i <= 3; i++) {
        vec2 uv = vUv + dir * float(i) / res;
        float z = lin(texture2D(tDepth, uv).x);
        float w = exp(-abs(z - z0) / (0.04 * z0 + 0.02)) * (1.0 - abs(float(i)) / 4.5);
        sum += texture2D(tAo, uv).r * w; wsum += w;
      }
      float a = sum / max(wsum, 1e-4);
      gl_FragColor = vec4(a, a, a, 1.0);
    }`;
  // bloom: šviesių vietų atranka (minkštas slenkstis) + dvigubo filtro mažinimas / didinimas
  const PRE_FS = `
    uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
    void main(){
      vec3 c = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25;
      float l = max(c.r, max(c.g, c.b));
      float k = clamp(l - thr * 0.6, 0.0, thr * 0.8); k = k * k / (4.0 * thr * 0.8 + 1e-4);
      float w = max(k, l - thr) / max(l, 1e-4);
      gl_FragColor = vec4(min(c * w, vec3(30.0)), 1.0);
    }`;
  const DOWN_FS = `
    uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb;
      gl_FragColor = vec4(c / 8.0, 1.0);
    }`;
  const UP_FS = `
    uniform sampler2D t; uniform sampler2D tAdd; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv + vec2(-px.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb * 2.0 + texture2D(t, vUv + vec2(0.0, px.y * 2.0)).rgb
        + texture2D(t, vUv + vec2(px.x, px.y)).rgb * 2.0 + texture2D(t, vUv + vec2(px.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb * 2.0
        + texture2D(t, vUv + vec2(0.0, -px.y * 2.0)).rgb + texture2D(t, vUv + vec2(-px.x, -px.y)).rgb * 2.0;
      gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
    }`;
  // sudėjimas: spalva × AO + bloom → tonai (pasirinktas režimas, ekspozicija) → sRGB; švelni vinjetė
  const COMP_FS = `
    #include <tonemapping_pars_fragment>
    uniform sampler2D tColor; uniform sampler2D tAo; uniform sampler2D tBloom; uniform float aoK; uniform float bloomK; uniform float vig; uniform float tm;
    varying vec2 vUv;
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
    void main(){
      vec3 c = texture2D(tColor, vUv).rgb;
      if (aoK > 0.0) { float a = texture2D(tAo, vUv).r; c *= mix(1.0, a, aoK); }
      if (bloomK > 0.0) c += texture2D(tBloom, vUv).rgb * bloomK;
      c = tm < 0.5 ? NamasNeutral(c) : tm < 1.5 ? NamasAgX(c) : ACESFilmicToneMapping(c);
      vec2 q = vUv - 0.5; c *= 1.0 - vig * pow(length(q) * 1.35, 2.6);
      c = srgb(clamp(c, 0.0, 1.0));
      gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); // alfa – šviesis FXAA
    }`;
  // FXAA (NVIDIA FXAA 3.11 „quality“ supaprastinta, pagal three.js FXAAShader, MIT)
  const FXAA_FS = `
    uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    float L(vec2 uv){ return texture2D(t, uv).a; }
    void main(){
      vec4 c = texture2D(t, vUv);
      float lM = c.a, lN = L(vUv + vec2(0.0, px.y)), lS = L(vUv - vec2(0.0, px.y)), lE = L(vUv + vec2(px.x, 0.0)), lW = L(vUv - vec2(px.x, 0.0));
      float mx = max(lM, max(max(lN, lS), max(lE, lW))), mn = min(lM, min(min(lN, lS), min(lE, lW))), rng = mx - mn;
      if (rng < max(0.0312, mx * 0.125)) { gl_FragColor = vec4(c.rgb, 1.0); return; }
      float lNW = L(vUv + vec2(-px.x, px.y)), lNE = L(vUv + px), lSW = L(vUv - px), lSE = L(vUv + vec2(px.x, -px.y));
      float eH = abs(lNW + lNE - 2.0 * lN) + 2.0 * abs(lW + lE - 2.0 * lM) + abs(lSW + lSE - 2.0 * lS);
      float eV = abs(lNW + lSW - 2.0 * lW) + 2.0 * abs(lN + lS - 2.0 * lM) + abs(lNE + lSE - 2.0 * lE);
      bool hor = eH >= eV;
      float l1 = hor ? lS : lW, l2 = hor ? lN : lE;
      float g1 = abs(l1 - lM), g2 = abs(l2 - lM);
      float step = hor ? px.y : px.x;
      float lAvg; if (g1 >= g2) { step = -step; lAvg = 0.5 * (l1 + lM); } else lAvg = 0.5 * (l2 + lM);
      float gS = 0.25 * max(g1, g2);
      vec2 uv = vUv; if (hor) uv.y += step * 0.5; else uv.x += step * 0.5;
      vec2 off = hor ? vec2(px.x, 0.0) : vec2(0.0, px.y);
      vec2 u1 = uv - off, u2 = uv + off;
      float e1 = L(u1) - lAvg, e2 = L(u2) - lAvg; bool r1 = abs(e1) >= gS, r2 = abs(e2) >= gS;
      for (int i = 0; i < 8; i++) {
        if (r1 && r2) break;
        float q = i < 3 ? 1.0 : (i < 6 ? 2.0 : 4.0);
        if (!r1) { u1 -= off * q; e1 = L(u1) - lAvg; r1 = abs(e1) >= gS; }
        if (!r2) { u2 += off * q; e2 = L(u2) - lAvg; r2 = abs(e2) >= gS; }
      }
      float d1 = hor ? vUv.x - u1.x : vUv.y - u1.y, d2 = hor ? u2.x - vUv.x : u2.y - vUv.y;
      bool near1 = d1 < d2; float dm = min(d1, d2), tot = d1 + d2;
      bool lMs = lM < lAvg; bool good = ((near1 ? e1 : e2) < 0.0) != lMs;
      float po = good ? -dm / tot + 0.5 : 0.0;
      float la = (2.0 * (lN + lS + lE + lW) + lNW + lNE + lSW + lSE) / 12.0;
      float sub = clamp(abs(la - lM) / rng, 0.0, 1.0); sub = (-2.0 * sub + 3.0) * sub * sub; sub = sub * sub * 0.75;
      po = max(po, sub);
      vec2 fuv = vUv; if (hor) fuv.y += po * step; else fuv.x += po * step;
      gl_FragColor = vec4(texture2D(t, fuv).rgb, 1.0);
    }`;

  function quadPass(fs, uniforms, defines) {
    const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines: defines || {}, depthTest: false, depthWrite: false });
    m.toneMapped = false;
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m);
    q.frustumCulled = false;
    const sc = new T.Scene(); sc.add(q);
    return { m, sc, u: uniforms };
  }
  const OCAM = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /** Vaizdo plokštės klasė: 'soft' (programinis), 'igpu' (integruota / telefonas), 'gpu'. */
  function gpuClass(r) {
    try {
      const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      const s = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
      if (/swiftshader|llvmpipe|software|softpipe|basic render/.test(s)) return 'soft';
      if (/intel|mali|adreno|powervr|apple gpu|videocore|uhd|iris/.test(s) && !/arc\b/.test(s)) return 'igpu';
      return 'gpu';
    } catch (e) { return 'igpu'; }
  }
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* privatus režimas */ } return null; };

  /** Kokybės nustatymas: 'auto' | 'low' | 'med' | 'high'. Grąžina faktinį lygį. */
  P.setQuality = function (q) {
    if (!['auto', 'low', 'med', 'high'].includes(q)) q = 'auto';
    this.gfxPref = q;
    LS('nk-gfx', q);
    const g = this._gfx || (this._gfx = { iv: [], lastDown: 0, downFrom: null, okT: 0, t: 0 });
    if (q === 'auto') { if (!g.autoLevel) g.autoLevel = { soft: 'low', igpu: 'med', gpu: 'high' }[gpuClass(this.renderer)]; this._applyLevel(g.autoLevel); }
    else this._applyLevel(q);
    return this.gfxLevel;
  };
  P.getQuality = function () { return { pref: this.gfxPref || 'auto', level: this.gfxLevel, name: Q[this.gfxLevel] ? Q[this.gfxLevel].name : '', fps: this._gfx ? Math.round(this._gfx.fps || 0) : 0, gpu: gpuClass(this.renderer) }; };
  P._applyLevel = function (lv) {
    const q = Q[lv] || Q.med, r = this.renderer, prev = this.gfxLevel;
    this.gfxLevel = lv;
    const dpr = window.devicePixelRatio || 1;
    r.setPixelRatio(Math.min(q.pr, lv === 'high' ? Math.max(1, dpr) : q.pr));
    const sun = this.sun;
    if (sun && sun.shadow.mapSize.x !== q.shadow) {
      sun.shadow.mapSize.set(q.shadow, q.shadow);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    const st = q.soft ? T.PCFSoftShadowMap : T.PCFShadowMap;
    if (r.shadowMap.type !== st) {
      r.shadowMap.type = st;
      this._recompile();
    }
    // I prašymas: artimiausias šviestuvas meta šešėlį (tik „Aukšta“; pasikeitus šviestuvui – perpiešiamas)
    const L0 = this.lampLights && this.lampLights[0], ls = lv === 'high';
    if (L0 && L0.castShadow !== ls) { L0.castShadow = ls; if (ls) { L0.shadow.mapSize.set(512, 512); L0.shadow.bias = -0.002; L0.shadow.autoUpdate = false; L0.shadow.needsUpdate = true; } this._recompile(); }
    if (this.setHighQuality && (lv === 'high') !== !!this.hq) this.setHighQuality(lv === 'high'); // R2: nuotraukinės (skenuotos) medžiagos – tik „Aukšta“
    if (prev !== lv && this.opts && this.opts.onQuality) { try { this.opts.onQuality(lv); } catch (e) { console.error(e); } }
    this.resize();
    this.dirty = true;
  };

  /* ---------- LOD: smulkūs daiktai toli – nepiešiami (tik šiame kadre; nuotraukos, video – visi) ---------- */
  P._lodList = function () {
    const ctx = this.ctx;
    if (this._lod && this._lod.ctx === ctx) return this._lod;
    const items = [];
    for (const o of this.root.children) {
      const pk = o.userData && o.userData.pick;
      if (!(pk && pk.kind === 'item') && o.userData.part !== 'item') continue;
      const b = new T.Box3().setFromObject(o);
      if (b.isEmpty()) continue;
      const s = b.getBoundingSphere(new T.Sphere());
      items.push({ o, c: s.center, r: s.radius });
    }
    this._lod = { ctx, items, hide: [], t: 0 };
    return this._lod;
  };
  P._lodPre = function (now) {
    const q = Q[this.gfxLevel];
    if (!q || !q.lodPx || !this.p) return null;
    const L = this._lodList();
    if (now - L.t > 250) {
      L.t = now;
      // ekrano dydžio kriterijus: daiktas, kurio skersmuo ekrane < q.lod pikselių dalies, nepiešiamas (smulkmenos toli)
      const c = this.cam.position, out = [], H = this.renderer.domElement.height || 800;
      const k = H / (2 * Math.tan(((this.cam.fov || 50) * Math.PI) / 360));
      for (const it of L.items) {
        if (!it.o.visible) continue;
        const d = Math.max(0.01, c.distanceTo(it.c) - it.r);
        if ((2 * it.r * k) / d < q.lodPx) out.push(it.o);
      }
      L.hide = out;
    }
    const hid = [];
    for (const o of L.hide) if (o.visible) { o.visible = false; hid.push(o); }
    return hid;
  };

  /* ---------- Kaskadiniai šešėliai (2 kaskados) ----------
   * Kaskada 0 – visas namas ir sklypas (e-view.js _fitSun, saulė); kaskada 1 – aplink figūrėlę ar kameros tikslą (spindulys 7–9 m,
   * didelės raiškos). Antra kryptinė šviesa „sunNear“ (stiprumas 0) tik piešia savo šešėlių žemėlapį; šviesos skaičiavime (lights_fragment_begin)
   * saulės šešėlis imamas iš artimos kaskados, jei taškas joje (kraštuose – sklandus perėjimas), kitaip – iš tolimos. */
  (function patchCascade() {
    const S = T.ShaderChunk, c = S && S.lights_fragment_begin;
    if (!c || c.includes('nkCasc')) return;
    const line = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
    if (!c.includes(line)) { console.warn('Kaskadinių šešėlių šešėliuoklė nepakeista'); return; }
    const rep = `#if NUM_DIR_LIGHT_SHADOWS > 1
		if ( UNROLLED_LOOP_INDEX == 0 && directLight.visible && receiveShadow ) { // nkCasc
			vec4 nkC = vDirectionalShadowCoord[ 1 ]; vec3 nkP = nkC.xyz / nkC.w;
			float nkE = ( nkP.z <= 1.0 && nkP.z >= 0.0 ) ? min( min( nkP.x, 1.0 - nkP.x ), min( nkP.y, 1.0 - nkP.y ) ) : -1.0;
			float nkS;
			if ( nkE > 0.06 ) nkS = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, nkC );
			else {
				nkS = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
				if ( nkE > 0.0 ) nkS = mix( nkS, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, nkC ), nkE / 0.06 );
			}
			directLight.color *= nkS;
		} else if ( UNROLLED_LOOP_INDEX > 1 ) { // 1 – artimos kaskados šviesa (stiprumas 0): šešėlio jai skaičiuoti nereikia
			${line}
		}
		#else
		${line}
		#endif`;
    S.lights_fragment_begin = c.replace(line, rep);
  })();
  P._nearLight = function () {
    if (this.sunNear || !this.sun) return this.sunNear;
    const L = (this.sunNear = new T.DirectionalLight('#ffffff', 0));
    L.castShadow = !!(Q[this.gfxLevel] && Q[this.gfxLevel].near); // kaip lygis – be perkompiliavimo pirmame kadre
    L.shadow.bias = this.sun.shadow.bias; L.shadow.normalBias = this.sun.shadow.normalBias * 0.6;
    L.shadow.mapSize.set(2048, 2048);
    L.shadow.autoUpdate = false;
    L.name = 'saule-arti';
    // po saulės – kad būtų antras šešėlį metantis kryptinis šaltinis (indeksas 1)
    const sc = this.scene, i = sc.children.indexOf(this.sun);
    sc.add(L, L.target);
    if (i >= 0) { sc.children.splice(sc.children.indexOf(L), 1); sc.children.splice(i + 1, 0, L); }
    return L;
  };
  P._shadowNear = function () {
    const q = Q[this.gfxLevel], sun = this.sun, L = this.sunNear;
    if (!sun || !L || !this.p) return;
    const on = !!(q && q.near);
    if (L.castShadow !== on) { L.castShadow = on; this._recompile(); }
    if (!on) return;
    const R = q.near;
    const w = this.walk, walk = this.mode === 'walk' && w.placed;
    const ctr = walk ? new T.Vector3(M(w.x), w.fy + 1, M(w.y)) : this.orbit.target.clone();
    // tolimas vaizdas (didelis orbitos spindulys) – kaskada aplink tikslą, bet didesnė
    const RR = walk ? R : N.clamp(this.orbit.radius * 0.45, R, R * 2.5);
    const dir = this.sunDir.clone().normalize();
    if (L.shadow.mapSize.x !== q.nearMap) { L.shadow.mapSize.set(q.nearMap, q.nearMap); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } this._shC = null; }
    // perpiešiama tik nutolus > 1/3 spindulio nuo kaskados centro, pasikeitus dydžiui ar saulės krypčiai (ne kiekvienu žingsniu)
    if (this._shC && this._shC.distanceTo(ctr) < RR / 3 && this._shR === RR && this._shD && this._shD.distanceTo(dir) < 1e-4) return;
    // centras apvalinamas šviesos erdvės tekselio tinkleliu – perpiešiant šešėlių kraštai „nešokinėja“
    const tex = (2 * RR) / L.shadow.mapSize.x;
    const up = Math.abs(dir.y) > 0.99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const ax = new T.Vector3().crossVectors(up, dir).normalize(), ay = new T.Vector3().crossVectors(dir, ax);
    const u = Math.round(ctr.dot(ax) / tex) * tex, v = Math.round(ctr.dot(ay) / tex) * tex, d = ctr.dot(dir);
    const snapped = ax.multiplyScalar(u).add(ay.multiplyScalar(v)).add(dir.clone().multiplyScalar(d));
    this._shC = ctr.clone(); this._shR = RR; this._shD = dir.clone();
    const sc = L.shadow.camera;
    sc.left = -RR; sc.right = RR; sc.top = RR; sc.bottom = -RR; sc.near = 0.5; sc.far = 150;
    sc.updateProjectionMatrix();
    L.position.copy(snapped).addScaledVector(dir, 70);
    L.target.position.copy(snapped);
    L.target.updateMatrixWorld(); L.updateMatrixWorld();
    L.shadow.needsUpdate = true;
  };
  P._recompile = function () { this.scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); }); };

  // kokybė ir šešėlių tipas nustatomi PRIEŠ pirmą scenos statybą – kitaip pirmame kadre visos medžiagos perkompiliuojamos (ilga užduotis ~1 s)
  { const sp = P.setProject; P.setProject = function () { if (!this.gfxLevel) this.setQuality(LS('nk-gfx') || 'auto'); this._nearLight(); return sp.apply(this, arguments); }; }
  /* ---------- Šešėlių žemėlapis – ne kiekvieną kadrą (sparta) ----------
   * Anksčiau šešėliai buvo perpiešiami kiekvienam kadrui (visa scena dar kartą). Dabar – tik kai kas nors pasikeitė: perstatyta scena,
   * šviesa / saulė, matomi aukštai, šešėlių kaskada pasislinko; be to, kol vaizdas keičiasi, ne dažniau kaip kas 0,7 s (daiktų tempimas ir pan.). */
  ['rebuild', '_fitSun', '_updateVisibility', '_applyLight', 'setFocusLevel', 'setCutaway'].forEach((fn) => {
    const o = P[fn];
    if (typeof o !== 'function') return;
    P[fn] = function () { this._shDirty = true; return o.apply(this, arguments); };
  });
  P._shadowSched = function (now) {
    // saulės šešėlis: LightShadow.autoUpdate = false – kitos vietos (nuotraukos, video) pačios nustato sun.shadow.needsUpdate
    const sh = this.sun && this.sun.shadow;
    if (!sh) return;
    if (sh.autoUpdate) sh.autoUpdate = false;
    // ėjimo režime niekas neredaguojama – tik pažymėti pokyčiai (kaskados poslinkis); kitur – dar ir kas 0,7 s (tempimas, statybų eiga)
    if (this._shDirty || this.ctx !== this._shCtx || (this.mode !== 'walk' && now - (this._shT || 0) > 700)) {
      this._shDirty = false; this._shCtx = this.ctx; this._shT = now;
      sh.needsUpdate = true;
    }
  };
  /* ---------- Atspindžiai viduje: aukšto atspindžių zondas (kubinė kamera → PMREM) ----------
   * Lauke aplinkos žemėlapis – dangus (e-view.js). Vaikštant name (Vidutinė / Aukšta) – to aukšto zondas: namo vidus su langais,
   * todėl grindys, stiklas, chromas atspindi kambarį, o ne dangų. Kuriamas vieną kartą aukštui (128 px), perkuriamas pasikeitus
   * scenai ar šviesai. */
  P._probeEnv = function () {
    const q = Q[this.gfxLevel], w = this.walk;
    const sky = this.envRT ? this.envRT.texture : null;
    let want = sky;
    if (q && q.post && this.mode === 'walk' && w.placed && this.p && this._insideAt && this._insideAt(w.x, w.y, w.level)) {
      const key = this.ctx && (this._envKey || '') + '|' + w.level;
      const pr = (this._probes = this._probes || new Map());
      if (this._probeCtx !== this.ctx) { pr.forEach((t) => t.dispose()); pr.clear(); this._probeCtx = this.ctx; }
      let t = pr.get(key);
      if (!t && !this._probeBusy) t = this._probeMake(w.level, key);
      if (t) want = t.texture;
    }
    if (want && this.scene.environment !== want) this.scene.environment = want;
  };
  P._probeMake = function (li, key) {
    const p = this.p, b = this._bbox ? this._bbox() : null;
    if (!b || !isFinite(b.x0)) return null;
    this._probeBusy = true;
    try {
      const r = this.renderer;
      const crt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
      const cc = new T.CubeCamera(0.1, 80, crt);
      cc.position.set(M((b.x0 + b.x1) / 2), M(N.levelZ(p, li)) + 1.5, M((b.y0 + b.y1) / 2));
      const env0 = this.scene.environment, prevT = r.getRenderTarget(), fig = this._fig, fv = fig && fig.visible;
      this.scene.environment = this.envRT ? this.envRT.texture : null;
      if (fig) fig.visible = false; // figūrėlė zonde neatsispindi
      try { cc.update(r, this.scene); } finally { if (fig) fig.visible = fv; }
      this.scene.environment = env0;
      r.setRenderTarget(prevT);
      this._pm = this._pm || new T.PMREMGenerator(r);
      const t = this._pm.fromCubemap(crt.texture);
      crt.dispose();
      for (const [k, v] of this._probes) if (k.endsWith('|' + li)) { v.dispose(); this._probes.delete(k); } // senas to aukšto zondas
      this._probes.set(key, t);
      return t;
    } catch (e) { console.warn('zondas', e); return null; } finally { this._probeBusy = false; }
  };

  /* ---------- Saulė pro langus (grafikos ratas 2) ----------
   * Įėjus į ėjimo režimą name (Vidutinė / Aukšta) parenkama tos pačios dienos valanda, kai saulė (15–45° aukštyje) šviečia pro to kambario
   * langus – ant grindų krenta saulės dėmės su baldų šešėliais. Išėjus – grąžinamas ankstesnis paros laikas. Išjungti: p.settings.sunLock = true. */
  P.walkSunHour = function () {
    const p = this.p, w = this.walk;
    if (!p || !w.placed) return null;
    const r = p.rooms.find((q) => q.level === w.level && !N.isOutdoor(q) && q.pts && q.pts.length >= 3 && N.G.inPoly([w.x, w.y], q.pts));
    if (!r) return null;
    let g; try { g = N.levelGeom(p, w.level); } catch (e) { return null; }
    const wins = [];
    for (const at of g.openings) {
      if (!at.wall || !at.wall.ext || (at.o.kind !== 'window' && !/glass|alu|slid|terr/.test(String(at.o.type || at.o.style || '')))) continue;
      const wl = at.wall, L = N.G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
      let n = [-u[1], u[0]];
      const inside = [c[0] - n[0] * 40, c[1] - n[1] * 40], outside = [c[0] + n[0] * 40, c[1] + n[1] * 40];
      if (N.G.inPoly(outside, r.pts)) n = [-n[0], -n[1]]; else if (!N.G.inPoly(inside, r.pts)) continue; // ne šio kambario
      wins.push({ n, a: (at.o.w || 100) * (at.o.h || 120) });
    }
    if (!wins.length) return null;
    const month = this.daylight.month || 6;
    let best = null;
    for (let h = 7; h <= 19.5; h += 0.25) {
      const sv = this.sunVector(h, month);
      if (sv.alt < 12 || sv.alt > 50) continue;
      const sh = [sv.v.x, sv.v.z], L = Math.hypot(sh[0], sh[1]) || 1;
      let sc = 0;
      for (const q of wins) sc += q.a * Math.max(0, (sh[0] * q.n[0] + sh[1] * q.n[1]) / L);
      sc *= 1 - Math.abs(sv.alt - 28) / 60; // ~28° – dėmė gili, bet ne horizontali
      if (sc > 0 && (!best || sc > best.s)) best = { s: sc, h };
    }
    return best ? best.h : null;
  };
  { const sm0 = P.setMode; P.setMode = function (m) {
    const was = this.mode, r = sm0.apply(this, arguments);
    const q = Q[this.gfxLevel];
    if (m === 'walk' && was !== 'walk' && q && q.post && this.p && !(this.p.settings && this.p.settings.sunLock)) {
      // walkStart dar nevyko – valanda parenkama po jo (kitą kadrą)
      setTimeout(() => { if (this.mode !== 'walk') return; const h = this.walkSunHour(); if (h != null && Math.abs(h - this.daylight.hour) > 0.2) { this._dl0 = Object.assign({}, this.daylight); this.setDaylight({ hour: h }); } }, 0);
    } else if (m !== 'walk' && was === 'walk' && this._dl0) { const d = this._dl0; this._dl0 = null; this.setDaylight({ hour: d.hour, month: d.month }); }
    return r;
  }; }

  /* ---------- Kadrų dažnis ir automatinis lygis ---------- */
  P._gfxTick = function (now) {
    const g = this._gfx;
    if (!g) return;
    const dt = now - (g.last || 0);
    g.last = now;
    const idle = this._idleT || 0; this._idleT = 0;
    // pertrauka (tarp kadrų buvo „tuščių“ ciklų – vaizdas nesikeitė) ≠ lėtas kadras (piešiama nepertraukiamai, bet lėtai)
    if (dt > 0 && dt < 2000 && idle <= 1) { g.iv.push(dt); if (g.iv.length > 90) g.iv.shift(); }
    else { g.iv.length = 0; return; }
    const span = g.iv.reduce((a, b) => a + b, 0);
    if ((g.iv.length < 45 && !(g.iv.length >= 6 && span > 2500)) || now - g.t < 2000) return; // lėtame – pakanka ~2,5 s kadrų
    g.t = now;
    const s = g.iv.slice().sort((a, b) => a - b), med = s[s.length >> 1];
    g.fps = 1000 / med;
    if (this.gfxPref !== 'auto') return;
    const i = ORDER.indexOf(this.gfxLevel);
    if (g.fps < 50 && i > 0) {
      g.downFrom = this.gfxLevel; g.lastDown = now; g.okT = 0; g.iv.length = 0;
      g.autoLevel = ORDER[i - 1]; this._applyLevel(g.autoLevel);
    } else if (g.fps >= 57 && i < ORDER.length - 1) {
      g.okT = g.okT || now;
      if (now - g.okT > 12000 && now - g.lastDown > 60000 && ORDER[i + 1] !== g.downFrom) { g.okT = 0; g.iv.length = 0; g.autoLevel = ORDER[i + 1]; this._applyLevel(g.autoLevel); }
    } else g.okT = 0;
  };

  /* ---------- Pagrindinis kadras ---------- */
  P._renderMain = function () {
    const now = performance.now();
    if (!this.gfxLevel) this.setQuality(LS('nk-gfx') || 'auto');
    this._gfxTick(now);
    this._shadowNear();
    this._shadowSched(now);
    this._probeEnv();
    const hid = this._lodPre(now);
    try {
      const q = Q[this.gfxLevel];
      if (this._slowMs) { const t0 = performance.now(); while (performance.now() - t0 < this._slowMs); } // testams: lėtos plokštės imitacija
      if (!q || !q.post || this._noPost) { this.renderer.render(this.scene, this.cam); this._stat(); return; }
      this._post(q);
    } finally { if (hid) for (const o of hid) o.visible = true; }
  };
  /** Paskutinio scenos kadro piešimo kvietimai ir trikampiai (be apdorojimo pasų) – FPS testui ir rodikliui. */
  P._stat = function () { const i = this.renderer.info.render; this._gfxStats = { calls: i.calls, tris: i.triangles }; };
  P._postInit = function (W, H) {
    const pp = this._pp || (this._pp = {});
    if (pp.W === W && pp.H === H) return pp;
    ['rt', 'ao', 'ao2', 'ldr'].forEach((k) => pp[k] && pp[k].dispose());
    (pp.bl || []).forEach((r) => r.dispose());
    pp.W = W; pp.H = H;
    const dt = new T.DepthTexture(W, H); dt.type = T.UnsignedIntType;
    pp.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthTexture: dt, depthBuffer: true });
    const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    pp.ao = new T.WebGLRenderTarget(hw, hh, { type: T.UnsignedByteType, depthBuffer: false });
    pp.ao2 = new T.WebGLRenderTarget(hw, hh, { type: T.UnsignedByteType, depthBuffer: false });
    pp.ldr = new T.WebGLRenderTarget(W, H, { type: T.UnsignedByteType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    pp.bl = [];
    let w = hw, h = hh;
    for (let i = 0; i < 5; i++) { pp.bl.push(new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: T.HalfFloatType, depthBuffer: false })); w >>= 1; h >>= 1; }
    if (!pp.aoP) {
      pp.aoP = quadPass(AO_FS, { tDepth: { value: null }, proj: { value: new T.Matrix4() }, invProj: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, radius: { value: 0.45 } });
      pp.blurP = quadPass(BLUR_FS, { tAo: { value: null }, tDepth: { value: null }, res: { value: new T.Vector2() }, dir: { value: new T.Vector2() }, near: { value: 0.1 }, far: { value: 100 } });
      pp.preP = quadPass(PRE_FS, { t: { value: null }, px: { value: new T.Vector2() }, thr: { value: 1.0 } });
      pp.downP = quadPass(DOWN_FS, { t: { value: null }, px: { value: new T.Vector2() } });
      pp.upP = quadPass(UP_FS, { t: { value: null }, tAdd: { value: null }, px: { value: new T.Vector2() } });
      pp.compP = quadPass(COMP_FS, { tColor: { value: null }, tAo: { value: null }, tBloom: { value: null }, aoK: { value: 0 }, bloomK: { value: 0 }, vig: { value: 0.12 }, tm: { value: 2 }, toneMappingExposure: { value: 1 } });
      pp.fxP = quadPass(FXAA_FS, { t: { value: null }, px: { value: new T.Vector2() } });
      pp.black = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); pp.black.needsUpdate = true;
    }
    return pp;
  };
  /** Taikinys, į kurį piešiama pagrindinė scena (šešėliuoklių paruošimui, a-pbr.js): „Žema“ – ekranas, kitur – apdorojimo buferis. */
  P._mainRT = function () {
    const q = Q[this.gfxLevel];
    if (!q || !q.post || this._noPost) return null;
    const sz = this.renderer.getDrawingBufferSize(new T.Vector2());
    return this._postInit(sz.x, sz.y).rt;
  };
  P._post = function (q) {
    const r = this.renderer, cam = this.cam;
    const sz = r.getDrawingBufferSize(new T.Vector2());
    const pp = this._postInit(sz.x, sz.y);
    const prevT = r.getRenderTarget(), tm0 = r.toneMapping;
    r.setRenderTarget(pp.rt);
    r.render(this.scene, cam);
    this._stat();
    // SSAO (pusė raiškos) + glotninimas
    const hw = pp.ao.width, hh = pp.ao.height;
    if (q.ao > 0) {
      const u = pp.aoP.u;
      u.tDepth.value = pp.rt.depthTexture; u.proj.value.copy(cam.projectionMatrix); u.invProj.value.copy(cam.projectionMatrixInverse); u.res.value.set(hw, hh);
      u.radius.value = this.mode === 'walk' ? 0.4 : 0.9;
      r.setRenderTarget(pp.ao); r.render(pp.aoP.sc, OCAM);
      const b = pp.blurP.u; b.tDepth.value = pp.rt.depthTexture; b.res.value.set(hw, hh); b.near.value = cam.near; b.far.value = cam.far;
      b.tAo.value = pp.ao.texture; b.dir.value.set(1, 0); r.setRenderTarget(pp.ao2); r.render(pp.blurP.sc, OCAM);
      b.tAo.value = pp.ao2.texture; b.dir.value.set(0, 1); r.setRenderTarget(pp.ao); r.render(pp.blurP.sc, OCAM);
    }
    // bloom
    if (q.bloom > 0) {
      const bl = pp.bl;
      pp.preP.u.t.value = pp.rt.texture; pp.preP.u.px.value.set(1 / sz.x, 1 / sz.y); pp.preP.u.thr.value = 1.0 / Math.max(0.2, r.toneMappingExposure);
      r.setRenderTarget(bl[0]); r.render(pp.preP.sc, OCAM);
      for (let i = 1; i < bl.length; i++) { pp.downP.u.t.value = bl[i - 1].texture; pp.downP.u.px.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); r.setRenderTarget(bl[i]); r.render(pp.downP.sc, OCAM); }
      for (let i = bl.length - 1; i > 0; i--) {
        // grandinė: acc(i-1) = didinimas(acc(i)) + bl[i-1]; acc(paskutinis) = bl[paskutinis]
        const src = i === bl.length - 1 ? bl[i] : this._blTmp(pp, i);
        pp.upP.u.t.value = src.texture; pp.upP.u.tAdd.value = bl[i - 1].texture; pp.upP.u.px.value.set(0.5 / src.width, 0.5 / src.height);
        r.setRenderTarget(this._blTmp(pp, i - 1)); r.render(pp.upP.sc, OCAM);
      }
    }
    // sudėjimas → LDR → FXAA į ekraną
    const c = pp.compP.u;
    c.tColor.value = pp.rt.texture; c.tAo.value = q.ao > 0 ? pp.ao.texture : pp.black; c.aoK.value = q.ao;
    c.tBloom.value = q.bloom > 0 ? this._blTmp(pp, 0).texture : pp.black; c.bloomK.value = q.bloom > 0 ? q.bloom : 0;
    const tmode = this.getTone ? this.getTone().mode : 'aces';
    c.tm.value = tmode === 'neutral' ? 0 : tmode === 'agx' ? 1 : 2;
    c.toneMappingExposure.value = r.toneMappingExposure;
    c.vig.value = this.mode === 'walk' ? 0.14 : 0.08;
    r.setRenderTarget(pp.ldr); r.render(pp.compP.sc, OCAM);
    pp.fxP.u.t.value = pp.ldr.texture; pp.fxP.u.px.value.set(1 / sz.x, 1 / sz.y);
    r.toneMapping = T.NoToneMapping;
    r.setRenderTarget(null);
    try { r.render(pp.fxP.sc, OCAM); } finally { r.toneMapping = tm0; r.setRenderTarget(prevT === pp.rt ? null : prevT); }
  };
  /** Bloom didinimo rezultatų tekstūros (atskiros nuo mažinimo grandinės). */
  P._blTmp = function (pp, i) {
    pp.blU = pp.blU || [];
    const src = pp.bl[i];
    let t = pp.blU[i];
    if (!t || t.width !== src.width || t.height !== src.height) { if (t) t.dispose(); t = pp.blU[i] = new T.WebGLRenderTarget(src.width, src.height, { type: T.HalfFloatType, depthBuffer: false }); }
    return t;
  };
  const _dispose = P.dispose;
  P.dispose = function () {
    const pp = this._pp;
    if (pp) { ['rt', 'ao', 'ao2', 'ldr'].forEach((k) => pp[k] && pp[k].dispose()); (pp.bl || []).concat(pp.blU || []).forEach((t) => t && t.dispose()); }
    if (this._probes) { this._probes.forEach((t) => t.dispose()); this._probes.clear(); }
    return _dispose ? _dispose.apply(this, arguments) : undefined;
  };
})();
