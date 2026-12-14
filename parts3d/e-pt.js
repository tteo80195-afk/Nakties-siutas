
  /* ================= Kelių spindulių sekimo pagalbininkai (C1) =================
     Kraštus išlaikantis triukšmo šalinimas (à-trous / SVGF be laiko istorijos):
     albedo, normalių ir gylio buferiai nupiešiami vieną kartą tuo pačiu kampu, spalva padalijama iš albedo,
     filtruojama 5 kartus didėjančiu žingsniu (1…16 px) su normalės, gylio ir šviesumo/dispersijos svoriais,
     tada vėl padauginama iš albedo. */
  const PTD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // albedo – vienas mėginys pikselio centre (su mip lygiais, kaip PT tekstūros);
  // normalės ir gylis sukaupti iš 8 subpikselinių poslinkių: tN.rgb – supakuotų normalių suma, .a – skaičius;
  // tZ.r – gylio suma, .g – skaičius, .b – (1/gylis)² suma, .a – 1/gylis suma. Iš jų atpažįstami kraštai (pikselyje kelios
  // plokštumos), kur PT vaizdas jau sumaišytas su kraštų glotninimu – ten filtruoto rezultato nenaudojame. 1/gylis plokštumoje
  // kinta tiesiškai, todėl įstrižai matoma siena (didelis gylio gradientas) kraštu nelaikoma.
  const PTD_COMMON = `
    uniform sampler2D tAlb; uniform sampler2D tN; uniform sampler2D tZ; uniform vec2 px; uniform float invJ;
    varying vec2 vUv;
    float lumi(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    vec4 albAt(vec2 q){ return texture2D(tAlb, q); }
    float iz(vec2 q){ vec4 z = texture2D(tZ, q); return z.a / max(z.y, 1e-3); }
    float edgeAt(vec2 q){
      vec4 n = texture2D(tN, q); vec4 z = texture2D(tZ, q);
      float cov = z.y * invJ;
      float nl = length(n.rgb / max(n.a, 1e-3) * 2.0 - 1.0);
      float wc = z.a / max(z.y, 1e-3), ws = sqrt(max(0.0, z.b / max(z.y, 1e-3) - wc * wc));
      // tikėtinas 1/z išsibarstymas pikselyje plokštumoje: vienpusis gradientas × σ(tolygaus poslinkio) = 0,29
      float gx = min(abs(iz(q + vec2(px.x, 0.0)) - wc), abs(wc - iz(q - vec2(px.x, 0.0))));
      float gy = min(abs(iz(q + vec2(0.0, px.y)) - wc), abs(wc - iz(q - vec2(0.0, px.y))));
      float e = (ws - 1.5 * 0.29 * length(vec2(gx, gy))) / max(wc, 1e-6);
      return clamp(max(max((1.0 - cov) * 4.0, (0.995 - nl) * 40.0), (e - 0.004) * 150.0), 0.0, 1.0);
    }
    vec4 geoAt(vec2 q){ vec4 n = texture2D(tN, q); vec2 z = texture2D(tZ, q).rg; return vec4(normalize(n.rgb / max(n.a, 1e-3) * 2.0 - 1.0), z.x / max(z.y, 1e-3)); }
  `;
  // 0: demoduliacija + erdvinė dispersija + pavienių šviesių taškų (fireflies) apkarpymas
  const PTD_DEMOD = PTD_COMMON + `
    uniform sampler2D tColor;
    void main(){
      vec4 a = albAt(vUv);
      vec3 c = texture2D(tColor, vUv).rgb;
      if (a.a < 0.5) { gl_FragColor = vec4(c, 0.0); return; }
      vec4 g = geoAt(vUv);
      vec3 irr = c / max(a.rgb, vec3(0.03));
      float lc = lumi(irr);
      float s1 = 0.0, s2 = 0.0, sw = 0.0, n1 = 0.0, n2 = 0.0, nw = 0.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 q = vUv + vec2(float(x), float(y)) * px;
        vec4 aq = albAt(q);
        if (aq.a < 0.5) continue;
        vec4 gq = geoAt(q);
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
      vec4 a = albAt(vUv);
      vec4 cp = texture2D(tIn, vUv);
      if (a.a < 0.5) { gl_FragColor = cp; return; }
      vec4 g = geoAt(vUv);
      float lp = lumi(cp.rgb);
      // dispersija – šiek tiek suvidurkinta (kaip SVGF)
      float vs = 0.0, vw = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        float k = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25);
        vs += k * texture2D(tIn, vUv + vec2(float(x), float(y)) * px).a; vw += k;
      }
      float sd = sqrt(max(0.0, vs / vw));
      // 1/gylis plokštumoje kinta tiesiškai: numatome jį kaimyne pagal gradientą (vienpusis – kraštuose nesusimaišo),
      // todėl įstrižai matoma siena filtruojama vienodai visomis kryptimis (be vertikalių ruožų)
      float wp = iz(vUv);
      float gl = wp - iz(vUv - vec2(px.x, 0.0)), gr = iz(vUv + vec2(px.x, 0.0)) - wp;
      float gd = wp - iz(vUv - vec2(0.0, px.y)), gu = iz(vUv + vec2(0.0, px.y)) - wp;
      vec2 gw = vec2(abs(gl) < abs(gr) ? gl : gr, abs(gd) < abs(gu) ? gd : gu);
      vec3 sc = vec3(0.0); float sw = 0.0, sv = 0.0;
      float h[5]; h[0] = 1.0/16.0; h[1] = 1.0/4.0; h[2] = 3.0/8.0; h[3] = 1.0/4.0; h[4] = 1.0/16.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 o = vec2(float(x), float(y)) * stepW;
        vec2 q = vUv + o * px;
        if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
        vec4 aq = albAt(q);
        if (aq.a < 0.5) continue;
        vec4 cq = texture2D(tIn, q);
        vec4 gq = geoAt(q);
        float wn = pow(max(0.0, dot(g.xyz, gq.xyz)), 64.0);
        float wz = exp(-abs(iz(q) - (wp + dot(gw, o))) / (0.006 * wp + 1e-6));
        float wl = exp(-abs(lp - lumi(cq.rgb)) / (sigL * sd + 1e-3));
        float w = h[x + 2] * h[y + 2] * wn * wz * wl;
        sc += cq.rgb * w; sw += w; sv += w * w * cq.a;
      }
      sw = max(sw, 1e-5);
      gl_FragColor = vec4(sc / sw, sv / (sw * sw));
    }`;
  // pabaiga: vėl padauginame iš albedo
  const PTD_REMOD = PTD_COMMON + `
    uniform sampler2D tIn; uniform sampler2D tColor; uniform float edgeMix; uniform float edgeBlur;
    void main(){
      vec4 a = albAt(vUv);
      vec3 f = texture2D(tIn, vUv).rgb;
      vec3 raw = texture2D(tColor, vUv).rgb;
      float e = a.a < 0.5 ? 0.0 : edgeAt(vUv) * edgeMix;
      if (e > 0.0 && edgeBlur > 0.0) {
        // kraštuose – ne nefiltruota spalva, o švelnus 3×3 vidurkis (≈ kraštų glotninimas, triukšmas ~2,5 karto mažesnis);
        // kai mėginių daug, kraštai jau švarūs – tada vidurkis tik suliestų smulkmenas (edgeBlur → 0)
        vec3 b = vec3(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) b += texture2D(tColor, vUv + vec2(float(x), float(y)) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
        raw = mix(raw, b / 16.0, edgeBlur);
      }
      gl_FragColor = vec4(a.a < 0.5 ? texture2D(tColor, vUv).rgb : mix(f * max(a.rgb, vec3(0.03)), raw, e), 1.0);
    }`;
  const PTD_Z_VS = `
    varying float vD;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const PTD_Z_FS = `varying float vD; void main(){ float w = 1.0 / max(vD, 1e-4); gl_FragColor = vec4(vD, 1.0, w * w, w); }`;

  function ptHalton(i, b) { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; }
  /** Sukuria triukšmo šalintuvą PT vaizdui. view – N.View3D, cam – PT kamera; paslėpti stiklą (pro jį matosi kas už jo). */
  function ptMakeDenoiser(view, r, cam, W, H) {
    const T3 = T;
    const opt = { type: T3.HalfFloatType, depthBuffer: false, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
    const nearest = { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
    const albRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.HalfFloatType }, nearest));
    const nRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.HalfFloatType }, nearest));
    const zRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.FloatType }, nearest));
    const ping = [new T3.WebGLRenderTarget(W, H, opt), new T3.WebGLRenderTarget(W, H, opt)];
    const outRT = new T3.WebGLRenderTarget(W, H, opt);
    const scene = view.scene;
    const J = 8;
    // --- pagalbiniai buferiai (albedo, normalės, gylis) ---
    const glassMats = new Set([MATS.glass(), view._litGlass].filter(Boolean));
    const isGlass = (m) => glassMats.has(m) || (m.transmission || 0) > 0.5 || (m.transparent && m.opacity < 0.5);
    // sumavimas be daugybos iš alfa (ONE, ONE) – alfa kanale saugoma 1/z suma
    const sumBlend = (m) => Object.assign(m, { blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneFactor });
    const objs = [], hidden = [], albCache = new Map(), nCache = new Map();
    scene.traverseVisible((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints)) return;
      const m = o.material;
      // linijų ir taškų PT nepiešia, stiklas – permatomas
      if (!o.isMesh || Array.isArray(m) || !m || isGlass(m)) { hidden.push(o); return; }
      let am = albCache.get(m), nm = nCache.get(m);
      if (!am) {
        am = new T3.MeshBasicMaterial({ color: m.color ? m.color.clone() : new T3.Color(1, 1, 1), map: m.map || null, side: m.side, alphaTest: m.alphaTest || 0, alphaMap: m.alphaMap || null });
        am.toneMapped = false;
        albCache.set(m, am);
        // geometrinės normalės (be normalių žemėlapio – jo smulkmenos sustabdytų filtrą)
        nm = new T3.MeshNormalMaterial({ side: m.side, flatShading: !!m.flatShading, alphaTest: m.alphaTest || 0 });
        nCache.set(m, nm);
      }
      objs.push([o, m, am, nm]);
    });
    const oldBg = scene.background, oldOv = scene.overrideMaterial, oldClear = r.getClearColor(new T3.Color()), oldA = r.getClearAlpha();
    const zm = new T3.ShaderMaterial({ vertexShader: PTD_Z_VS, fragmentShader: PTD_Z_FS, side: T3.DoubleSide });
    // kiekvienas poslinkis piešiamas atskirai (gylio testas išsprendžia uždengimą), tada pridedamas prie sumos
    const tmpRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.FloatType }, nearest));
    const addMat = sumBlend(new T3.ShaderMaterial({ vertexShader: PTD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }', uniforms: { t: { value: tmpRT.texture } }, depthTest: false, depthWrite: false }));
    const addScene = new T3.Scene(), addCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const addQuad = new T3.Mesh(new T3.PlaneGeometry(2, 2), addMat);
    addQuad.frustumCulled = false;
    addScene.add(addQuad);
    const accum = (rt, n) => {
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      if (n === 1) { r.render(scene, cam); return; }
      const ac = r.autoClear;
      r.autoClear = false;
      for (let j = 0; j < n; j++) {
        const jx = ptHalton(j + 1, 2) - 0.5, jy = ptHalton(j + 1, 3) - 0.5;
        cam.setViewOffset(W, H, jx, jy, W, H);
        r.setRenderTarget(tmpRT);
        r.clear();
        r.render(scene, cam);
        r.setRenderTarget(rt);
        r.render(addScene, addCam);
      }
      r.autoClear = ac;
      cam.clearViewOffset();
    };
    try {
      scene.background = null;
      hidden.forEach((o) => (o.visible = false));
      objs.forEach(([o, m, am]) => (o.material = am));
      accum(albRT, 1);
      objs.forEach(([o, m, am, nm]) => (o.material = nm));
      accum(nRT, J);
      objs.forEach(([o, m]) => (o.material = m));
      scene.overrideMaterial = zm;
      accum(zRT, J);
    } finally {
      cam.clearViewOffset();
      objs.forEach(([o, m]) => (o.material = m));
      hidden.forEach((o) => (o.visible = true));
      scene.overrideMaterial = oldOv;
      scene.background = oldBg;
      r.setClearColor(oldClear, oldA);
      r.setRenderTarget(null);
      albCache.forEach((x) => x.dispose());
      nCache.forEach((x) => x.dispose());
      zm.dispose();
      tmpRT.dispose();
      addMat.dispose();
      addQuad.geometry.dispose();
    }
    // --- filtras ---
    const px = new T3.Vector2(1 / W, 1 / H);
    const mk = (fs, extra) => {
      const m = new T3.ShaderMaterial({ vertexShader: PTD_VS, fragmentShader: fs, depthTest: false, depthWrite: false, blending: T3.NoBlending, uniforms: Object.assign({ tAlb: { value: albRT.texture }, tN: { value: nRT.texture }, tZ: { value: zRT.texture }, px: { value: px }, invJ: { value: 1 / J } }, extra) });
      m.toneMapped = false;
      return m;
    };
    const mDemod = mk(PTD_DEMOD, { tColor: { value: null } });
    const mAt = mk(PTD_ATROUS, { tIn: { value: null }, stepW: { value: 1 }, sigL: { value: 4 } });
    const mRe = mk(PTD_REMOD, { tIn: { value: null }, tColor: { value: null }, edgeMix: { value: 1 }, edgeBlur: { value: 1 } });
    const qs = new T3.Scene(), qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), mDemod);
    quad.frustumCulled = false;
    qs.add(quad);
    const pass = (mat, target) => { quad.material = mat; r.setRenderTarget(target); r.render(qs, qc); };
    return {
      albedo: albRT.texture,
      /** Grąžina išvalytą tiesinę spalvą (tekstūra). */
      /** spp – sukauptų mėginių skaičius: kuo jų daugiau, tuo švelnesnis filtras (mažesnis poslinkis nuo tikrojo vaizdo;
          parinkta pagal PSNR/SSIM matavimus, žr. docs/reports/renderis.md). */
      run(src, spp = 8, ov = null) {
        // interjere (lėtai konverguoja, didelės vienspalvės sienos) – daugiau žingsnių (iki 64 px), kad neliktų dėmių
        const walk = view.mode === 'walk';
        const iters = (ov && ov.iters) || (walk ? (spp < 48 ? 7 : spp < 96 ? 5 : 4) : spp >= 48 ? 4 : 5);
        mRe.uniforms.edgeBlur.value = walk ? 1 : Math.min(1, Math.max(0, (64 - spp) / 32));
        const sig0 = (ov && ov.sig) || Math.max(2, 4 * Math.sqrt(8 / Math.max(1, spp)));
        // interjere su labai mažai mėginių (< 24) didesniais žingsniais leidžiama didesnė šviesumo riba – lieka mažiau žemo dažnio dėmių
        // (matuota: 16 spp −0,3 dB PSNR, bet SSIM +0,004 ir vizualiai lygiau)
        const grow = (ov && ov.grow) || (walk && spp < 24 ? 1.25 : 1);
        const sc = r.getScissorTest();
        r.setScissorTest(false);
        mDemod.uniforms.tColor.value = src;
        pass(mDemod, ping[0]);
        let cur = 0;
        for (let i = 0; i < iters; i++) {
          mAt.uniforms.tIn.value = ping[cur].texture;
          mAt.uniforms.stepW.value = 1 << i;
          mAt.uniforms.sigL.value = sig0 * Math.pow(grow, i);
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
        [albRT, nRT, zRT, ping[0], ping[1], outRT].forEach((t) => t.dispose());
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
  /** Šviesos šaltinio parinkimas pagal galią ÷ atstumą² (pusė tikimybės – tolygiai, kad nė vienas šaltinis neliktų nepaimtas),
      vietoje bibliotekos tolygaus parinkimo. Daug silpnų lempų naktį → kur kas mažiau triukšmo. Iki 16 šaltinių. */
  function ptPatchLightPick(pt) {
    const m = pt._pathTracer && pt._pathTracer.material;
    if (!m || !m.fragmentShader || m.fragmentShader.includes('randomLightSampleU')) return false;
    let fs = m.fragmentShader;
    const head = 'LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {';
    const pick = /uint l = uint\( ruv\.x \* float\( lightCount \) \);/;
    const i0 = fs.indexOf(head);
    if (i0 < 0 || !pick.test(fs.slice(i0, i0 + 400))) return false;
    const iArea = fs.indexOf('result = randomAreaLightSample', i0);
    const iRet = fs.indexOf('return result;', iArea);
    const iEnd = fs.indexOf('}', iRet) + 1;
    if (iArea < 0 || iRet < 0 || iEnd <= 0) return false;
    let fn = fs.slice(i0, iEnd);
    fn = fn.replace(head, 'LightRecord randomLightSampleU( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv, uint ptL ) {').replace(pick, 'uint l = ptL;');
    const add = `
	LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {
		uint l = min( uint( ruv.x * float( lightCount ) ), lightCount - 1u );
		float pSel = 1.0 / float( lightCount );
		if ( lightCount > 1u && lightCount <= 16u ) {
			float w[ 16 ]; float sum = 0.0;
			for ( uint k = 0u; k < 16u; k ++ ) {
				if ( k >= lightCount ) break;
				Light lk = readLightInfo( lights, k );
				vec3 dd = lk.position - rayOrigin;
				float wk = lk.intensity * dot( lk.color, vec3( 0.2126, 0.7152, 0.0722 ) ) / ( lk.type == DIR_LIGHT_TYPE ? 1.0 : max( dot( dd, dd ), 0.25 ) );
				w[ int( k ) ] = wk; sum += wk;
			}
			if ( sum > 0.0 ) {
				float acc = 0.0; float u = 1.0 / float( lightCount );
				for ( uint k = 0u; k < 16u; k ++ ) {
					if ( k >= lightCount ) break;
					float pk = 0.5 * u + 0.5 * w[ int( k ) ] / sum;
					l = k; pSel = pk; acc += pk;
					if ( ruv.x < acc ) break;
				}
			}
		}
		LightRecord r = randomLightSampleU( lights, iesProfiles, lightCount, rayOrigin, ruv, l );
		// biblioteka daro prielaidą, kad tikimybė = 1 / šaltinių skaičius – pataisome
		r.pdf *= pSel * float( lightCount );
		return r;
	}
`;
    m.fragmentShader = fs.slice(0, i0) + fn + add + fs.slice(iEnd);
    m.needsUpdate = true;
    return true;
  }

  /* ---- Fotografiniai dangūs (HDRI, Poly Haven, CC0 – docs/licencijos.md) spindulių sekimui (REN-03) ----
     Šeši 2k dangūs (RGBE PNG, kiekvienas ≤ 2,3 MB; šaltiniai .hdr – tools/hdri/), įkeliami tik kuriant fotorealistinį vaizdą (ne 3D peržiūrai, ne pradiniam kodui).
     Saulės diskas iš HDRI pašalinamas – saulė lieka mūsų tikras šviestuvas pagal paros laiką, metų laiką ir projekto šiaurę;
     dangus pasukamas taip, kad HDRI saulė (šviesiausias taškas, randamas įkeliant) sutaptų su mūsų saulės azimutu, ir
     pritaikomas prie procedūrinio dangaus šviesumo (× skyK). Debesuotuose dangūse tiesioginė saulė silpnesnė (sunK).
     minAlt – žemiausias saulės aukštis (°), kuriam dangus tinka. */
  const PT_HDRIS = {
    partly: { file: 'kloofendal_48d_partly_cloudy_puresky_2k.rgbe.png', name: 'Saulėta su debesėliais', sunK: 1, skyK: 1, minAlt: 8 },
    clear: { file: 'kloofendal_43d_clear_puresky_2k.rgbe.png', name: 'Giedra', sunK: 1, skyK: 1, minAlt: 8 },
    overcast: { file: 'kloofendal_overcast_puresky_2k.rgbe.png', name: 'Debesuota', sunK: 0.12, skyK: 2.2, minAlt: 2 },
    golden: { file: 'qwantani_sunset_puresky_2k.rgbe.png', name: 'Auksinė valanda', sunK: 1, skyK: 1, minAlt: 0 },
    dusk: { file: 'qwantani_dusk_2_puresky_2k.rgbe.png', name: 'Prieblanda', sunK: 0.3, skyK: 1.2, minAlt: -6 },
    winter: { file: 'snow_field_puresky_2k.rgbe.png', name: 'Žiemos debesuota', sunK: 0.25, skyK: 1.8, minAlt: 2 },
  };
  for (const k in PT_HDRIS) Object.assign(PT_HDRIS[k], { url: 'assets/hdri/' + PT_HDRIS[k].file, sunU: 0.5, data: null, W: 0, H: 0, p: null });
  N.PT_HDRIS = PT_HDRIS;
  /** Dangus pagal saulės aukštį ir mėnesį ('auto') arba pasirinktas; null – procedūrinis (naktis / netinka). */
  function ptHdriPick(view, want) {
    const alt = view.sunPos ? view.sunPos.alt : 45, m = (view.daylight && view.daylight.month) || 6;
    let k = want && want !== 'auto' && PT_HDRIS[want] ? want : null;
    if (!k) k = alt < 2 ? 'dusk' : m === 12 || m <= 2 ? 'winter' : alt < 14 ? 'golden' : 'partly';
    return alt >= PT_HDRIS[k].minAlt ? k : alt >= PT_HDRIS.dusk.minAlt ? 'dusk' : null;
  }
  /** RGBE PNG (*.rgbe.png: R, G, B, E baitai PNG RGBA kanaluose, be nuostolių – tools/hdri-rgbe-png.py) → Float32 RGB.
      PNG iškoduojamas čia (DecompressionStream + eilučių filtrai), ne per drobę: drobė dalintų iš alfa (E) ir prarastų tikslumą. */
  async function ptDecodeRgbePng(buf) {
    const b = new Uint8Array(buf), dv = new DataView(buf);
    if (b[0] !== 137 || b[1] !== 80 || b[2] !== 78 || b[3] !== 71) throw new Error('ne PNG');
    let pos = 8, W = 0, H = 0;
    const idat = [];
    while (pos + 8 <= b.length) {
      const len = dv.getUint32(pos), type = String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]);
      if (type === 'IHDR') {
        W = dv.getUint32(pos + 8); H = dv.getUint32(pos + 12);
        if (b[pos + 16] !== 8 || b[pos + 17] !== 6 || b[pos + 20] !== 0) throw new Error('RGBE PNG turi būti 8 bitų RGBA be persipynimo');
      } else if (type === 'IDAT') idat.push(b.subarray(pos + 8, pos + 8 + len));
      else if (type === 'IEND') break;
      pos += 12 + len;
    }
    if (!W || !idat.length || typeof DecompressionStream !== 'function') throw new Error('RGBE PNG neiškoduojamas');
    const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const st = W * 4, px = new Uint8Array(st * H);
    if (raw.length < (st + 1) * H) throw new Error('RGBE PNG per trumpas');
    for (let y = 0, p = 0; y < H; y++) {
      const f = raw[p++], o = y * st, u = o - st;
      for (let x = 0; x < st; x++, p++) {
        const a = x >= 4 ? px[o + x - 4] : 0, up = y ? px[u + x] : 0, c = y && x >= 4 ? px[u + x - 4] : 0;
        let v = raw[p];
        if (f === 1) v += a;
        else if (f === 2) v += up;
        else if (f === 3) v += (a + up) >> 1;
        else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
        px[o + x] = v;
      }
    }
    const out = new Float32Array(W * H * 3);
    for (let i = 0, n = W * H; i < n; i++) {
      const e = px[i * 4 + 3], k = e ? Math.pow(2, e - 136) : 0;
      out[i * 3] = px[i * 4] * k; out[i * 3 + 1] = px[i * 4 + 1] * k; out[i * 3 + 2] = px[i * 4 + 2] * k;
    }
    return { data: out, W, H };
  }
  function ptLoadHdri(key = 'partly') {
    const PT_HDRI = PT_HDRIS[key];
    if (!PT_HDRI) return Promise.resolve(false);
    if (PT_HDRI.data) return Promise.resolve(true);
    if (!PT_HDRI.p) {
      PT_HDRI.p = fetch(PT_HDRI.url).then((r) => { if (!r.ok) throw new Error('HDRI ' + r.status); return r.arrayBuffer(); }).then(ptDecodeRgbePng).then((h) => {
        // HDRI saulės vieta (šviesiausias viršutinio pusrutulio taškas) – pagal ją dangus pasukamas į mūsų saulės azimutą
        // (šviesumu svertinis pikselių, šviesesnių nei pusė maksimumo, centras; u – apskritiminis vidurkis): diskas arba,
        // debesuotame danguje, šviesiausia dangaus vieta
        const d = h.data, n2 = (h.W * h.H) / 2, Lum = new Float32Array(n2);
        let best = 0;
        for (let i = 0; i < n2; i++) { Lum[i] = 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2]; if (Lum[i] > best) best = Lum[i]; }
        let sx = 0, sz = 0, sy = 0, sw = 0;
        for (let i = 0; i < n2; i++) {
          if (Lum[i] < best * 0.5) continue;
          const a = (((i % h.W) + 0.5) / h.W) * 2 * Math.PI, w = Lum[i];
          sx += Math.cos(a) * w; sz += Math.sin(a) * w; sy += (Math.floor(i / h.W) + 0.5) * w; sw += w;
        }
        h.sunU = ((Math.atan2(sz, sx) / (2 * Math.PI)) + 1) % 1;
        h.sunAlt = 90 - (sy / sw / h.H) * 180;
        // saulės disko pašalinimas: šviesumas apribojamas iki 4 (debesų viršūnės ~2–3; diskas ~70 000)
        for (let i = 0; i < d.length; i += 3) {
          const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (L > 4) { const k = 4 / L; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
        }
        Object.assign(PT_HDRI, h);
        return true;
      }).catch((e) => { console.warn('HDRI dangus neįkeltas – naudojamas procedūrinis', e); PT_HDRI.p = null; return false; });
    }
    return PT_HDRI.p;
  }
  /** Spindulių sekimo aplinkos žemėlapis iš HDRI (tik dieną). Grąžina null, jei HDRI nėra arba naktis / prieblanda. */
  function ptHdriSky(view, PT, key = 'partly', W = 1024, H = 512) {
    const PT_HDRI = PT_HDRIS[key];
    if (!PT_HDRI || !PT_HDRI.data || !view.sunPos || view.sunPos.alt < PT_HDRI.minAlt) return null;
    const su = view.sky.material.uniforms;
    const U = { top: su.top.value, hor: su.hor.value, gnd: su.gnd.value, sunDir: su.sunDir.value, sunCol: su.sunCol.value, glow: su.glow.value, clouds: su.clouds.value, night: su.night.value };
    const sd = U.sunDir, hd = PT_HDRI.data, HW = PT_HDRI.W, HH = PT_HDRI.H;
    // pasukimas: HDRI saulės azimutas → mūsų saulės azimutas (three.js equirect: u = atan2(z, x) / 2π + 0,5)
    // tikrasis saulės azimutas su projekto šiaure (sunDir po horizontu rodo mėnulį – prieblandos dangui netinka)
    const beta = ((view.sunPos.az + ((view.daylight && view.daylight.north) || 0)) * Math.PI) / 180;
    const rot = Math.atan2(-Math.cos(beta), Math.sin(beta)) / (2 * Math.PI) + 0.5 - PT_HDRI.sunU;
    const look = (dx, dy, dz, c) => {
      let u = Math.atan2(dz, dx) / (2 * Math.PI) + 0.5 - rot;
      u -= Math.floor(u);
      const v = Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI;
      const x = Math.min(HW - 1, Math.floor(u * HW)), y = Math.min(HH - 1, Math.floor(v * HH)), o = (y * HW + x) * 3;
      c[0] = hd[o]; c[1] = hd[o + 1]; c[2] = hd[o + 2];
      return c;
    };
    // šviesumo pritaikymas: viršutinio pusrutulio vidurkis = procedūrinio dangaus vidurkis
    const c = [0, 0, 0], dir = new T.Vector3();
    let lp = 0, lh = 0;
    for (let i = 0; i < 400; i++) {
      const y = (i % 20 + 0.5) / 20, ph = Math.floor(i / 20) / 20 * 2 * Math.PI, r = Math.sqrt(1 - y * y);
      dir.set(r * Math.cos(ph), y, r * Math.sin(ph));
      skyColJS(dir, U, c); lp += 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      look(dir.x, dir.y, dir.z, c); lh += 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    const k = (lh > 0 ? lp / lh : 1) * PT_HDRI.skyK;
    const tex = new PT.ProceduralEquirectTexture(W, H);
    tex.isHdri = key;
    tex.hdriRot = rot; // testams: HDRI saulės azimutas po pasukimo = mūsų saulės azimutas
    tex.generationCallback = (polar, uv, coord, color) => {
      const s = Math.sin(polar.phi);
      dir.set(s * Math.cos(polar.theta), Math.cos(polar.phi), s * Math.sin(polar.theta));
      if (dir.y >= 0.02) { look(dir.x, dir.y, dir.z, c); color.setRGB(c[0] * k, c[1] * k, c[2] * k); return; }
      // žemiau horizonto – procedūrinė žemė, sklandžiai sujungta
      const g = [0, 0, 0];
      skyColJS(dir, U, g);
      if (dir.y > -0.02) { look(dir.x, 0.02, dir.z, c); const t = (dir.y + 0.02) / 0.04; color.setRGB(g[0] + (c[0] * k - g[0]) * t, g[1] + (c[1] * k - g[1]) * t, g[2] + (c[2] * k - g[2]) * t); } else color.setRGB(g[0], g[1], g[2]);
    };
    tex.update();
    tex.needsUpdate = true;
    return tex;
  }
  N._ptHdri = { pick: ptHdriPick, load: ptLoadHdri, sky: ptHdriSky, decode: ptDecodeRgbePng }; // testams (REN-03)
