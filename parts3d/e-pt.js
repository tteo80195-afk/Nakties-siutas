
  /* ================= Kelių spindulių sekimo pagalbininkai (C1) =================
     Kraštus išlaikantis triukšmo šalinimas (à-trous / SVGF be laiko istorijos):
     albedo, normalių ir gylio buferiai nupiešiami vieną kartą tuo pačiu kampu, spalva padalijama iš albedo,
     filtruojama 5 kartus didėjančiu žingsniu (1…16 px) su normalės, gylio ir šviesumo/dispersijos svoriais,
     tada vėl padauginama iš albedo. */
  const PTD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const PTD_COMMON = `
    uniform sampler2D tAlb; uniform sampler2D tG; uniform vec2 px;
    varying vec2 vUv;
    float lumi(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  `;
  // 0: demoduliacija + erdvinė dispersija + pavienių šviesių taškų (fireflies) apkarpymas
  const PTD_DEMOD = PTD_COMMON + `
    uniform sampler2D tColor;
    void main(){
      vec4 a = texture2D(tAlb, vUv);
      vec3 c = texture2D(tColor, vUv).rgb;
      if (a.a < 0.5) { gl_FragColor = vec4(c, 0.0); return; }
      vec4 g = texture2D(tG, vUv);
      vec3 irr = c / max(a.rgb, vec3(0.03));
      float lc = lumi(irr);
      float s1 = 0.0, s2 = 0.0, sw = 0.0, n1 = 0.0, n2 = 0.0, nw = 0.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 q = vUv + vec2(float(x), float(y)) * px;
        vec4 aq = texture2D(tAlb, q);
        if (aq.a < 0.5) continue;
        vec4 gq = texture2D(tG, q);
        float w = pow(max(0.0, dot(g.xyz, gq.xyz)), 16.0) * exp(-abs(g.w - gq.w) / (0.02 * g.w + 1e-3));
        float l = lumi(texture2D(tColor, q).rgb / max(aq.rgb, vec3(0.03)));
        s1 += w * l; s2 += w * l * l; sw += w;
        if ((x != 0 || y != 0) && abs(x) <= 1 && abs(y) <= 1) { n1 += w * l; n2 += w * l * l; nw += w; }
      }
      float m = s1 / max(sw, 1e-4);
      float v = max(0.0, s2 / max(sw, 1e-4) - m * m);
      // pavienis šviesus taškas: apkarpome iki kaimynų vidurkio + 2,5σ
      if (nw > 0.5) {
        float nm = n1 / nw, ns = sqrt(max(0.0, n2 / nw - nm * nm));
        float lim = nm + 2.5 * ns + 0.02;
        if (lc > lim) { irr *= lim / lc; }
      }
      gl_FragColor = vec4(irr, v);
    }`;
  // 1…5: à-trous žingsnis
  const PTD_ATROUS = PTD_COMMON + `
    uniform sampler2D tIn; uniform float stepW; uniform float sigL;
    void main(){
      vec4 a = texture2D(tAlb, vUv);
      vec4 cp = texture2D(tIn, vUv);
      if (a.a < 0.5) { gl_FragColor = cp; return; }
      vec4 g = texture2D(tG, vUv);
      float lp = lumi(cp.rgb);
      // dispersija – šiek tiek suvidurkinta (kaip SVGF)
      float vs = 0.0, vw = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        float k = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25);
        vs += k * texture2D(tIn, vUv + vec2(float(x), float(y)) * px).a; vw += k;
      }
      float sd = sqrt(max(0.0, vs / vw));
      vec3 sc = vec3(0.0); float sw = 0.0, sv = 0.0;
      float h[5]; h[0] = 1.0/16.0; h[1] = 1.0/4.0; h[2] = 3.0/8.0; h[3] = 1.0/4.0; h[4] = 1.0/16.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 o = vec2(float(x), float(y)) * stepW;
        vec2 q = vUv + o * px;
        if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
        vec4 aq = texture2D(tAlb, q);
        if (aq.a < 0.5) continue;
        vec4 cq = texture2D(tIn, q);
        vec4 gq = texture2D(tG, q);
        float wn = pow(max(0.0, dot(g.xyz, gq.xyz)), 64.0);
        float wz = exp(-abs(g.w - gq.w) / (0.004 * g.w * max(1.0, length(o)) + 1e-3));
        float wl = exp(-abs(lp - lumi(cq.rgb)) / (sigL * sd + 1e-3));
        float w = h[x + 2] * h[y + 2] * wn * wz * wl;
        sc += cq.rgb * w; sw += w; sv += w * w * cq.a;
      }
      sw = max(sw, 1e-5);
      gl_FragColor = vec4(sc / sw, sv / (sw * sw));
    }`;
  // pabaiga: vėl padauginame iš albedo
  const PTD_REMOD = PTD_COMMON + `
    uniform sampler2D tIn; uniform sampler2D tColor;
    void main(){
      vec4 a = texture2D(tAlb, vUv);
      vec3 f = texture2D(tIn, vUv).rgb;
      gl_FragColor = vec4(a.a < 0.5 ? texture2D(tColor, vUv).rgb : f * max(a.rgb, vec3(0.03)), 1.0);
    }`;
  const PTD_GBUF_VS = `
    varying vec3 vN; varying float vD;
    void main(){
      vN = normalize(mat3(modelMatrix) * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const PTD_GBUF_FS = `
    varying vec3 vN; varying float vD;
    void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n, vD); }`;

  /** Sukuria triukšmo šalintuvą PT vaizdui. view – N.View3D, cam – PT kamera; paslėpti stiklą (pro jį matosi kas už jo). */
  function ptMakeDenoiser(view, r, cam, W, H) {
    const T3 = T;
    const opt = { type: T3.HalfFloatType, depthBuffer: false, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
    const albRT = new T3.WebGLRenderTarget(W, H, { type: T3.HalfFloatType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
    const gRT = new T3.WebGLRenderTarget(W, H, { type: T3.FloatType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
    const ping = [new T3.WebGLRenderTarget(W, H, opt), new T3.WebGLRenderTarget(W, H, opt)];
    const outRT = new T3.WebGLRenderTarget(W, H, opt);
    const scene = view.scene;
    // --- pagalbiniai buferiai ---
    const glassMats = new Set([MATS.glass(), view._litGlass].filter(Boolean));
    const isGlass = (m) => glassMats.has(m) || (m.transmission || 0) > 0.5 || (m.transparent && m.opacity < 0.5);
    const swaps = [], hidden = [], albCache = new Map();
    scene.traverseVisible((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints)) return;
      const m = o.material;
      if (Array.isArray(m) || !m) { hidden.push(o); return; }
      if (isGlass(m)) { hidden.push(o); return; }
      let am = albCache.get(m);
      if (!am) {
        am = o.isMesh ? new T3.MeshBasicMaterial({ color: m.color ? m.color.clone() : new T3.Color(1, 1, 1), map: m.map || null, side: m.side, alphaTest: m.alphaTest || 0, alphaMap: m.alphaMap || null })
          : new T3.LineBasicMaterial({ color: m.color ? m.color.clone() : new T3.Color(1, 1, 1) });
        am.toneMapped = false;
        if (m.map && am.map) am.map = m.map;
        albCache.set(m, am);
      }
      swaps.push([o, m, am]);
    });
    const oldBg = scene.background, oldOv = scene.overrideMaterial, oldClear = r.getClearColor(new T3.Color()), oldA = r.getClearAlpha();
    const oldTM = r.toneMapping;
    try {
      scene.background = null;
      hidden.forEach((o) => (o.visible = false));
      swaps.forEach(([o, m, am]) => (o.material = am));
      r.setClearColor(0x000000, 0);
      r.setRenderTarget(albRT); r.clear(); r.render(scene, cam);
      swaps.forEach(([o, m]) => (o.material = m));
      const gm = new T3.ShaderMaterial({ vertexShader: PTD_GBUF_VS, fragmentShader: PTD_GBUF_FS, side: T3.DoubleSide });
      scene.overrideMaterial = gm;
      r.setRenderTarget(gRT); r.clear(); r.render(scene, cam);
      gm.dispose();
    } finally {
      swaps.forEach(([o, m]) => (o.material = m));
      hidden.forEach((o) => (o.visible = true));
      scene.overrideMaterial = oldOv;
      scene.background = oldBg;
      r.setClearColor(oldClear, oldA);
      r.toneMapping = oldTM;
      r.setRenderTarget(null);
      albCache.forEach((am) => am.dispose());
    }
    // --- filtras ---
    const px = new T3.Vector2(1 / W, 1 / H);
    const mk = (fs, extra) => {
      const m = new T3.ShaderMaterial({ vertexShader: PTD_VS, fragmentShader: fs, depthTest: false, depthWrite: false, blending: T3.NoBlending, uniforms: Object.assign({ tAlb: { value: albRT.texture }, tG: { value: gRT.texture }, px: { value: px } }, extra) });
      m.toneMapped = false;
      return m;
    };
    const mDemod = mk(PTD_DEMOD, { tColor: { value: null } });
    const mAt = mk(PTD_ATROUS, { tIn: { value: null }, stepW: { value: 1 }, sigL: { value: 4 } });
    const mRe = mk(PTD_REMOD, { tIn: { value: null }, tColor: { value: null } });
    const qs = new T3.Scene(), qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), mDemod);
    quad.frustumCulled = false;
    qs.add(quad);
    const pass = (mat, target) => { quad.material = mat; r.setRenderTarget(target); r.render(qs, qc); };
    return {
      albedo: albRT.texture,
      gbuf: gRT.texture,
      /** Grąžina išvalytą tiesinę spalvą (tekstūra). */
      run(src, iters = 5) {
        const sc = r.getScissorTest();
        r.setScissorTest(false);
        mDemod.uniforms.tColor.value = src;
        pass(mDemod, ping[0]);
        let cur = 0;
        for (let i = 0; i < iters; i++) {
          mAt.uniforms.tIn.value = ping[cur].texture;
          mAt.uniforms.stepW.value = 1 << i;
          pass(mAt, ping[1 - cur]);
          cur = 1 - cur;
        }
        mRe.uniforms.tIn.value = ping[cur].texture;
        mRe.uniforms.tColor.value = src;
        pass(mRe, outRT);
        r.setRenderTarget(null);
        r.setScissorTest(sc);
        return outRT.texture;
      },
      dispose() {
        [albRT, gRT, ping[0], ping[1], outRT].forEach((t) => t.dispose());
        [mDemod, mAt, mRe].forEach((m) => m.dispose());
        quad.geometry.dispose();
      },
    };
  }
  /** Vieno mėginio spinduliuotės riba (fireflies) – įterpiama į bibliotekos šešėliuoklę. */
  function ptPatchClamp(pt, maxRad) {
    const m = pt._pathTracer && pt._pathTracer.material;
    if (!m || !m.fragmentShader || m.fragmentShader.includes('ptMaxRad')) return;
    const key = 'gl_FragColor.a *= opacity;';
    if (!m.fragmentShader.includes(key)) return;
    m.uniforms.ptMaxRad = { value: maxRad };
    m.fragmentShader = m.fragmentShader.replace('uniform float opacity;', 'uniform float opacity; uniform float ptMaxRad;')
      .replace(key, '{ float mx = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (mx > ptMaxRad) gl_FragColor.rgb *= ptMaxRad / mx; }\n' + key);
    m.needsUpdate = true;
  }
