/* ================= GRAFIKA-L 1: dangus su debesimis ir tolio migla (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). e-view.js dangaus sferos medžiagai (this.sky) pakeičia tik fragmentų šešėliuoklę, uniformos tos pačios
 * (top / hor / gnd / sunDir / sunCol / sunDisc / glow / clouds / night – jas ir toliau nustato e-view.js setDaylight pagal paros laiką ir mėnesį),
 * pridedamos uT (debesų dreifas, s – kaupiamas tik piešiant) ir uQ (kokybės lygis 0 / 1 / 2):
 *  – sodresnis zenitas, šviesesnė horizonto juosta, Mie aureolė aplink saulę (paros laikas – iš setDaylight spalvų);
 *  – kamuoliniai debesys (fbm su lauko iškraipymu): savišešėlis žvelgiant į saulę (Žema – 1 mėginys, Vidutinė – 1, Aukšta – 2),
 *    pilkšvai melsvi pagrindai, šviesūs kraštai prieš saulę („sidabrinis kraštas“), auksinę valandą – nusidažo saulės spalva;
 *  – plunksniniai debesys aukštai (Vidutinė / Aukšta);
 *  – saulės diskas uždengiamas debesų; dithering prieš juostas.
 * Migla: Žema – tiesinė (kaip buvo), Vidutinė / Aukšta – eksponentinė (tolis susilieja su horizontu tolygiai, arti – švaru).
 * Nuotraukų / kelių spindulių sekimo dangus (_ptSky, skyColJS) nekeičiamas – tik realaus laiko vaizdas. Išjungti: N.GL_DANGUS_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const LV = { low: 0, med: 1, high: 2 };
  const FS = `
    uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunDir; uniform vec3 sunCol;
    uniform float sunDisc; uniform float glow; uniform float clouds; uniform float night; uniform float uT; uniform float uQ; uniform float uOvc; uniform float uMoon;
    varying vec3 vP;
    float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p, float oct){ float a = 0.5, s = 0.0, w = 0.0;
      for (int i = 0; i < 7; i++) { if (float(i) >= oct) break; s += a * vn(p); w += a; p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(17.1, 9.2); a *= 0.5; }
      return s / w; }
    void main(){
      vec3 d = normalize(vP);
      float h = d.y, hp = max(h, 0.0);
      float sdr = dot(d, sunDir), sd = max(0.0, sdr);
      // pagrindas: sodresnis zenitas, šviesi horizonto juosta (daugkartinė sklaida), žemiau horizonto – migla į žemę
      vec3 zen = top * vec3(0.80, 0.93, 1.10);
      vec3 c = mix(hor, zen, pow(min(1.0, hp * 1.7), 0.5));
      c += hor * 0.10 * exp(-hp * 16.0) * (1.0 - night);
      if (h < 0.0) c = mix(hor, gnd, smoothstep(0.0, 0.3, -h));
      // Mie aureolė
      c += sunCol * glow * (0.07 * pow(sd, 3.0) + 0.22 * pow(sd, 14.0) + 0.55 * pow(sd, 160.0)) * (1.0 - 0.85 * uOvc);
      c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.93, 0.96, 1.0), uOvc * 0.75) * (1.0 - 0.22 * uOvc); // apsiniaukę – pilkas, tamsesnis
      float cov = 0.0;
      if (h > 0.0 && clouds > 0.0) {
        vec2 wind = vec2(uT * 0.0045, uT * 0.0018);
        // plunksniniai (aukšti, ištempti)
        if (uQ > 0.5) {
          vec2 qc = d.xz / (h + 0.05) * 0.32 + wind * 0.5;
          float ci = fbm(vec2(qc.x * 0.55 + qc.y * 0.3, qc.y * 2.6), 4.0);
          float cc = smoothstep(0.56, 0.82, ci) * smoothstep(0.02, 0.3, h) * 0.5 * clamp(clouds * 1.8, 0.0, 1.0);
          c = mix(c, mix(hor, vec3(1.02), 0.75) * (1.0 - 0.85 * night) + sunCol * glow * 0.3 * pow(sd, 6.0), cc);
        }
        // kamuoliniai
        float oc = uQ > 1.5 ? 6.0 : (uQ > 0.5 ? 5.0 : 4.0);
        vec2 q = d.xz / (h + 0.11) * 1.5 + wind;
        float wp = fbm(q * 0.45 + vec2(7.3, 2.9), 3.0);
        vec2 qw = q + vec2(3.1, 1.7) + 1.45 * wp;
        float n = fbm(qw, oc);
        // kraštų erozija smulkiu triukšmu (Vid. / Aukšta) – „kamuoliniai“ kraštai vietoj suliejimų
        if (uQ > 0.5) { float er = fbm(qw * 3.7 + vec2(wind.y * 3.0, 1.3), 3.0); n -= (1.0 - smoothstep(0.45, 0.75, n)) * (er - 0.45) * 0.22; }
        float thr = 0.58 - 0.24 * clouds - 0.3 * uOvc;
        cov = smoothstep(thr, thr + 0.07, n) * smoothstep(0.0, 0.09, h);
        if (cov > 0.002) {
          vec2 st = normalize(sunDir.xz + vec2(1e-4)) * 0.16 * (1.0 - 0.6 * sunDir.y);
          float n2 = fbm(qw + st, oc - 1.0);
          float occ = n2 - n;
          if (uQ > 1.5) occ = 0.6 * occ + 0.4 * (fbm(qw + st * 2.2, oc - 2.0) - n);
          float lit = clamp(0.6 - occ * 9.0, 0.0, 1.0);
          float thick = smoothstep(thr, thr + 0.3, n);
          vec3 shadowC = mix(hor * 0.8, vec3(0.5, 0.56, 0.68), 0.6) * (0.98 - 0.3 * thick);
          vec3 litC = mix(vec3(1.07, 1.05, 1.02), vec3(0.78, 0.8, 0.84), uOvc);
          vec3 cc = mix(shadowC, litC, lit);
          cc *= mix(vec3(1.0), sunCol, 0.25 + 0.4 * glow * 0.4);
          cc += sunCol * glow * pow(sd, 9.0) * (1.0 - thick) * 0.8; // sidabrinis kraštas
          cc = mix(cc, mix(top, hor, 0.5) * 0.55 + sunCol * glow * 0.6 * pow(sd, 6.0), night * 0.92); // naktį – tamsūs, mėnulio pusėje šviesesni kraštai
          float hz = smoothstep(0.0, 0.22, h);
          cc = mix(mix(hor, cc, 0.45), cc, hz); // prie horizonto – miglotesni
          cc = mix(cc, vec3(dot(cc, vec3(0.3, 0.59, 0.11))) * vec3(0.86, 0.88, 0.92), uOvc * 0.6); // apsiniaukę – tolygesni pilki debesys
          c = mix(c, cc, cov * 0.96);
        }
      }
      // žvaigždės (naktį, ne už debesų)
      if (night > 0.3 && h > 0.0) {
        vec2 sq = d.xz / (h + 0.35) * 220.0; vec2 si = floor(sq); float sr = h21(si);
        float st = step(0.985, sr) * smoothstep(0.42, 0.05, length(fract(sq) - 0.5)) * (0.4 + 0.6 * h21(si + 7.0)) * (0.75 + 0.25 * sin(uT * 2.0 + sr * 60.0));
        c += vec3(0.85, 0.9, 1.0) * st * smoothstep(0.3, 0.9, night) * smoothstep(0.0, 0.15, h) * (1.0 - cov) * 1.4;
      }
      // Paukščių Takas (Vidutinė / Aukšta): blanki juosta per dangų, su tamsiomis dulkių dėmėmis
      if (uQ > 0.5 && night > 0.5 && h > 0.0) {
        vec3 gn = normalize(vec3(0.42, 0.35, 0.84)); float gb = dot(d, gn);
        float mw = exp(-gb * gb * 34.0) * (0.55 + 0.45 * fbm(d.xz / (h + 0.4) * 7.0, 4.0)) * (1.0 - 0.7 * smoothstep(0.55, 0.8, fbm(d.xz / (h + 0.4) * 13.0 + 3.0, 3.0)));
        c += vec3(0.55, 0.6, 0.75) * 0.05 * mw * smoothstep(0.5, 1.0, night) * smoothstep(0.0, 0.25, h) * (1.0 - cov);
      }
      if (uMoon > 0.5 && night > 0.3) {
        // mėnulis: didesnis už saulės diską, su jūromis (tamsios dėmės), kraštų patamsėjimu ir švelnia aureole
        float ma = acos(clamp(sdr, -1.0, 1.0)), mr = 0.014;
        vec3 mt = normalize(cross(sunDir, vec3(0.0, 1.0, 0.0))), mb = cross(mt, sunDir);
        vec2 mq = vec2(dot(d, mt), dot(d, mb)) / mr;
        float md = smoothstep(1.0, 0.93, length(mq)), mare = smoothstep(0.45, 0.7, fbm(mq * 2.2 + 4.0, 4.0));
        vec3 mcol = sunCol * (1.25 - 0.45 * mare) * (1.0 - 0.25 * dot(mq, mq));
        float mv = smoothstep(0.3, 0.8, night) * (1.0 - cov * 0.9) * (1.0 - uOvc);
        c += sunCol * 0.05 * exp(-ma / 0.06) * mv;
        c = mix(c, mcol, md * mv);
      } else if (sunDisc > 0.0) c = mix(c, sunCol * sunDisc, smoothstep(0.99975, 0.99987, sdr) * (1.0 - cov) * (1.0 - uOvc));
      c += (h21(gl_FragCoord.xy + fract(uT)) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  function upgrade(view) {
    if (N.GL_DANGUS_OFF || !view.sky || !view.sky.material || !view.sky.material.uniforms) return false;
    const m = view.sky.material, u = m.uniforms;
    if (m.userData.glL === 1) return true;
    u.uT = { value: 0 }; u.uOvc = { value: 0 }; u.uMoon = { value: 0 }; u.uQ = { value: LV[view.gfxLevel] != null ? LV[view.gfxLevel] : 1 };
    m.fragmentShader = FS; m.userData.glL = 1; m.needsUpdate = true;
    return true;
  }
  /** Migla pagal lygį: Žema – tiesinė 90–520 m, Vidutinė / Aukšta – eksponentinė (tolis tolygiai į horizontą). */
  function fog(view) {
    const sc = view.scene; if (!sc || !sc.fog || N.GL_DANGUS_OFF) return;
    // šiltesnė oro perspektyva (koordinatorius): horizonto spalva + saulės atspalvis, retesnė migla
    const lv = view.gfxLevel || 'med', ls = view.ls, col = ls && ls.hor ? ls.hor.clone() : sc.fog.color.clone();
    if (ls && ls.sunC) col.lerp(ls.sunC, 0.2 * (1 - (ls.night || 0))).multiplyScalar(1.02);
    sc.fog.color.copy(col);
    if (lv === 'low') { if (!sc.fog.isFog) sc.fog = new T.Fog(col, 150, 720); else { sc.fog.near = 150; sc.fog.far = 720; } }
    else {
      const den = lv === 'high' ? 0.00145 : 0.0016;
      if (!sc.fog.isFogExp2) sc.fog = new T.FogExp2(col, den); else sc.fog.density = den;
    }
  }
  const sd0 = P.setDaylight;
  P.setDaylight = function () {
    const r = sd0.apply(this, arguments);
    try { if (upgrade(this)) this.sky.material.uniforms.uMoon.value = this._moon ? 1 : 0; fog(this); } catch (e) { console.error('GRAFIKA-L dangus', e); }
    return r;
  };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) {
    const r = al0.apply(this, arguments);
    try { if (upgrade(this)) this.sky.material.uniforms.uQ.value = LV[lv] != null ? LV[lv] : 1; fog(this); } catch (e) { console.error('GRAFIKA-L dangus', e); }
    return r;
  };
  // debesų dreifas: laikas kaupiamas tik piešiant (be priverstinio perpiešimo – ramiai stovint vaizdas nekinta)
  const rm0 = P._renderMain;
  if (rm0) P._renderMain = function () {
    const now = performance.now(), u = this.sky && this.sky.material && this.sky.material.uniforms;
    if (u && u.uT) { const dt = Math.min(0.1, Math.max(0, (now - (this._glSkyT || now)) / 1000)); u.uT.value += dt; }
    this._glSkyT = now;
    if (N.GL && N.GL.frame) N.GL.frame(this, now);
    try { return rm0.apply(this, arguments); } finally { if (N.GL && N.GL.post) N.GL.post(this); }
  };
  // bendras kas-kadro kabliukas kitiems GRAFIKA-L failams (žolė, vėjas): N.GL.hooks.push((view, now) => …)
  N.GL = N.GL || { hooks: [] };
  // N.GL.after – po realaus laiko kadro (pvz. žolė paslepiama, kad jos nematytų nuotraukų / kelių spindulių sekimo keliai)
  N.GL.after = N.GL.after || [];
  N.GL.post = (view) => { for (const f of N.GL.after) { try { f(view); } catch (e) { console.error('GRAFIKA-L po kadro', e); } } };
  N.GL.frame = (view, now) => { for (const f of N.GL.hooks) { try { f(view, now); } catch (e) { console.error('GRAFIKA-L kadras', e); } } };
  N.GL.sky = { upgrade, fog };
})();
