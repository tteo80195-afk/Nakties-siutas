/* ================= 360° panoramos ir virtuali ekskursija =================
 * Savas IIFE, išplečia N.View3D.prototype. Failas rūšiuojamas po d2-kat.js, todėl atsiduria pagrindinio view3d.js IIFE
 * viduje ir naudoja tuos pačius kaupimo šeiderius kaip fotorealistinis vaizdas (QUAD_VS, ACC_FS, FINAL_FS, halton, sleep0).
 * N.View3D klasė apibrėžiama vėliau (e-view.js), todėl metodai prijungiami mikrotaske – kai visas view3d.js jau įvykdytas.
 *
 * Panorama: 6 kubo sienelės iš vieno taško (akių aukštis 1,6 m). Kiekviena sienelė piešiama su apsaugine juosta
 * (platesnis matymo kampas), kad ekrano erdvės šešėliavimas (SSAO) ir ryškinimas ties kraštais nesiskirtų;
 * tada šeideriu perkeliama į ekvidistantinę (equirectangular) 2:1 projekciją ir įrašoma JPG su XMP GPano žymomis.
 * „Kokybiškas“ režimas kiekvienai sienelei kviečia C1 kelių spindulių sekimą (renderPathTraced) su bendra ekspozicija.
 */
(() => {
  const EPS = 1e-4;
  // sienelės: walk yaw/pitch (kryptis three: x = cos yaw, z = sin yaw); pirmoji – plano „viršus“ (−z), panoramos centras
  const FACES = [
    { yaw: -Math.PI / 2, pitch: 0 }, { yaw: 0, pitch: 0 }, { yaw: Math.PI / 2, pitch: 0 }, { yaw: Math.PI, pitch: 0 },
    { yaw: -Math.PI / 2, pitch: Math.PI / 2 - EPS }, { yaw: -Math.PI / 2, pitch: -(Math.PI / 2 - EPS) },
  ];
  const PAD = 1.2; // apsauginė juosta: tan(pusė matymo kampo) = 1,2 vietoj 1 (sienelė 1,44 karto didesnė)
  const PROJ_FS = `
    uniform sampler2D tFace; uniform mat3 R; uniform float th; uniform vec3 fw[6]; uniform int face;
    varying vec2 vUv;
    void main(){
      float lon = (vUv.x - 0.5) * 6.28318531, lat = (vUv.y - 0.5) * 3.14159265;
      vec3 d = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
      float best = -2.0; int bi = 0;
      for (int i = 0; i < 6; i++) { float k = dot(fw[i], d); if (k > best) { best = k; bi = i; } }
      if (bi != face) discard;
      vec3 c = R * d;
      vec2 uv = (c.xy / -c.z) / th * 0.5 + 0.5;
      gl_FragColor = vec4(texture2D(tFace, uv).rgb, 1.0);
    }`;

  /* ---------- XMP GPano ---------- */
  const NS_XMP = 'http://ns.adobe.com/xap/1.0/\0';
  const utf8 = (s) => new TextEncoder().encode(s);
  function gpanoXmp(W, H, o = {}) {
    const a = {
      UsePanoramaViewer: 'True', ProjectionType: 'equirectangular', CaptureSoftware: 'Namo konfigūratorius', StitchingSoftware: 'Namo konfigūratorius',
      CroppedAreaImageWidthPixels: W, CroppedAreaImageHeightPixels: H, FullPanoWidthPixels: W, FullPanoHeightPixels: H,
      CroppedAreaLeftPixels: 0, CroppedAreaTopPixels: 0,
      PoseHeadingDegrees: (o.heading || 0).toFixed(1), PosePitchDegrees: '0.0', PoseRollDegrees: '0.0',
      InitialViewHeadingDegrees: Math.round(o.initHeading != null ? o.initHeading : o.heading || 0), InitialViewPitchDegrees: 0, InitialViewRollDegrees: 0, InitialHorizontalFOVDegrees: 75,
    };
    const attrs = Object.entries(a).map(([k, v]) => ` GPano:${k}="${v}"`).join('');
    return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"${attrs}/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  }
  /** Įterpia XMP (APP1) po SOI ir JFIF APP0. */
  function addXmp(u8, xmp) {
    if (u8[0] !== 0xff || u8[1] !== 0xd8) throw new Error('not-jpeg');
    const body = utf8(NS_XMP + xmp);
    const len = body.length + 2;
    if (len > 65535) throw new Error('xmp-too-long');
    let at = 2;
    if (u8[2] === 0xff && u8[3] === 0xe0) at = 4 + ((u8[4] << 8) | u8[5]);
    const out = new Uint8Array(u8.length + len + 2);
    out.set(u8.subarray(0, at), 0);
    out[at] = 0xff; out[at + 1] = 0xe1; out[at + 2] = len >> 8; out[at + 3] = len & 255;
    out.set(body, at + 4);
    out.set(u8.subarray(at), at + 4 + body.length);
    return out;
  }
  /** Perskaito GPano laukus ir JPEG matmenis iš baitų (patikrai). */
  function readGPano(u8) {
    const res = { jpeg: u8[0] === 0xff && u8[1] === 0xd8, gpano: null, w: 0, h: 0, xmpSegments: 0 };
    let i = 2;
    const dec = new TextDecoder();
    while (i + 4 < u8.length && u8[i] === 0xff) {
      const m = u8[i + 1];
      if (m === 0xd9 || m === 0xda) break;
      const L = (u8[i + 2] << 8) | u8[i + 3];
      if (m === 0xe1) {
        const s = dec.decode(u8.subarray(i + 4, i + 2 + L));
        if (s.startsWith(NS_XMP)) {
          res.xmpSegments++;
          const g = {};
          s.replace(/GPano:(\w+)="([^"]*)"/g, (_, k, v) => { g[k] = v; return ''; });
          res.gpano = g;
        }
      }
      if (m >= 0xc0 && m <= 0xc3) { res.h = (u8[i + 5] << 8) | u8[i + 6]; res.w = (u8[i + 7] << 8) | u8[i + 8]; }
      i += 2 + L;
    }
    return res;
  }
  const b64ToU8 = (url) => { const bin = atob(url.split(',')[1]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
  const u8ToB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };

  /* ---------- Ekskursijos planas ---------- */
  const SKIP = new Set(['wardrobe', 'storage', 'tech', 'garage', 'laundry', 'wc']);
  const roomName = (r) => (r && (r.name || (N.ROOM_TYPES[r.type] || {}).name)) || 'Patalpa';
  const isMain = (r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !SKIP.has(r.type) && G.absArea(r.pts) >= 3e4;
  /** Laisviausias kambario taškas (toliau nuo sienų ir baldų, arčiau vidurio) – kaip _walkShot. */
  function panoPoint(p, r) {
    let c0 = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
    if (!G.inPoly(c0, r.pts)) c0 = G.centroid(r.pts);
    const its = p.items.filter((it) => {
      const def = N.ITEMS[it.cat];
      return it.level === r.level && def && !def.ceiling && it.cat !== 'rug' && G.inPoly([it.x, it.y], r.pts);
    });
    const b = G.bbox(r.pts);
    let best = null;
    const st = Math.max(10, Math.min(20, Math.min(b.w, b.h) / 8));
    for (let x = b.x0 + 30; x <= b.x1 - 30; x += st) for (let y = b.y0 + 30; y <= b.y1 - 30; y += st) {
      const q = [x, y];
      if (!G.inPoly(q, r.pts)) continue;
      let clr = 1e9;
      for (let i = 0; i < r.pts.length; i++) clr = Math.min(clr, G.proj(r.pts[i], r.pts[(i + 1) % r.pts.length], q).d);
      for (const it of its) {
        const def = N.ITEMS[it.cat];
        const w = it.w || def.w, d = it.d || def.d, a = -((it.rot || 0) * Math.PI) / 180;
        const dx0 = x - it.x, dy0 = y - it.y;
        const lx = dx0 * Math.cos(a) - dy0 * Math.sin(a), ly = dx0 * Math.sin(a) + dy0 * Math.cos(a);
        clr = Math.min(clr, Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(ly) - d / 2)));
      }
      const score = Math.min(clr, 110) - 0.12 * G.dist(q, c0);
      if (!best || score > best.s) best = { s: score, q };
    }
    return best ? best.q : c0;
  }
  /** Kambariai, taškai, durų taškai (hotspots) ir mažasis planas. */
  function tourPlan(p, opts = {}) {
    const rooms = p.rooms.filter(isMain).filter((r) => !opts.rooms || opts.rooms.includes(r.id));
    const set = new Set(rooms.map((r) => r.id));
    const panos = rooms.map((r) => {
      const q = panoPoint(p, r);
      const c = G.centroid(r.pts);
      const b = G.bbox(r.pts);
      // pradinis žvilgsnis – į kambario vidurį (arba išilgai ilgesnės kraštinės)
      const look = G.dist(q, c) > 60 ? Math.atan2(c[0] - q[0], -(c[1] - q[1])) : b.w > b.h ? Math.PI / 2 : 0;
      return { id: r.id, name: roomName(r), level: r.level, x: Math.round(q[0]), y: Math.round(q[1]), eye: 160, look, hot: [] };
    });
    const byId = new Map(panos.map((x) => [x.id, x]));
    const levels = [...new Set(rooms.map((r) => r.level))].sort((a, b) => a - b);
    for (const li of levels) {
      const g = N.levelGeom(p, li);
      const lr = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      const roomAt = (pt) => lr.find((r) => G.inPoly(pt, r.pts));
      for (const at of g.openings) {
        if (!at.o || at.o.kind !== 'door' || !at.wall) continue;
        const w = at.wall, Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 30;
        const r1 = roomAt([c[0] + n[0] * off, c[1] + n[1] * off]), r2 = roomAt([c[0] - n[0] * off, c[1] - n[1] * off]);
        if (!r1 || !r2 || r1 === r2 || !set.has(r1.id) || !set.has(r2.id)) continue;
        const h = Math.min(110, ((at.o.h || 210) * 0.5));
        byId.get(r1.id).hot.push({ to: r2.id, x: Math.round(c[0]), y: Math.round(c[1]), z: h, door: at.o.id });
        byId.get(r2.id).hot.push({ to: r1.id, x: Math.round(c[0]), y: Math.round(c[1]), z: h, door: at.o.id });
      }
    }
    const plan = levels.map((li) => ({
      idx: li,
      name: N.levelName ? N.levelName(li) : li + 1 + ' aukštas',
      rooms: p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => ({ id: r.id, name: roomName(r), pts: r.pts.map((q) => [Math.round(q[0]), Math.round(q[1])]) })),
    }));
    return { title: p.name || 'Namas', north: (p.site && p.site.north) || 0, panos, plan };
  }

  /* ---------- Prijungimas prie N.View3D ---------- */
  function install() {
    if (!N.View3D || N.View3D.prototype.renderPano360) return;
    const P = N.View3D.prototype;
    /** Didžiausias panoramos plotis, kurį leidžia vaizdo plokštė (8192, 4096 arba 2048). */
    P.panoMaxWidth = function () {
      const r = this.renderer, gl = r.getContext();
      const tex = r.capabilities.maxTextureSize || 4096;
      const rb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096;
      const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096];
      const lim = Math.min(tex, rb, vp[0]);
      return lim >= 8192 ? 8192 : lim >= 4096 ? 4096 : 2048;
    };
    /**
     * 360° panorama iš plano taško. o: {x, y, level, eye (cm, 160), w (4096), frames (16), quality: 'fast'|'pt',
     * preset, heading, look, jpegQuality, maxSeconds (pt, visoms sienelėms), signal, stopSignal, onProgress(f, txt)}.
     * Grąžina {url (JPG su GPano), bytes, w, h, ms, faces}.
     */
    P.renderPano360 = async function (o = {}) {
      if (this._busy) throw new Error('busy');
      const p = this.p;
      if (!p) throw new Error('noproject');
      const r = this.renderer;
      const maxW = this.panoMaxWidth();
      const W = Math.min(maxW, Math.max(512, Math.round((o.w || 4096) / 256) * 256)), H = W / 2;
      const F = Math.ceil((W / 4) * 1.1 / 8) * 8; // vidinė sienelės dalis (taškais): ~10 % tankiau nei pusiaujyje
      const PS = Math.ceil((F * PAD) / 2) * 2;
      const th = PS / F; // tan(pusė matymo kampo) su juosta
      const fovPad = (2 * Math.atan(th) * 180) / Math.PI;
      const pt = o.quality === 'pt' && this.canPathTrace();
      const frames = Math.max(1, o.frames || 16);
      const eye = o.eye || 160;
      const t0 = performance.now();
      const prog = (f, txt) => { if (o.onProgress) try { o.onProgress(Math.min(1, f), txt); } catch (e) { N.reportError('pano.onProgress', e); } };
      // būsena, kurią grąžinsime
      const w = this.walk;
      const saved = { mode: this.mode, walk: { x: w.x, y: w.y, level: w.level, yaw: w.yaw, pitch: w.pitch, fy: w.fy, tfy: w.tfy }, fov: this.cam.fov, near: this.cam.near, aspect: this.cam.aspect, uh: this.userHeight, day: Object.assign({}, this.daylight), exp: r.toneMappingExposure };
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio(), oldAuto = r.autoClear;
      const sun = this.sun, oldMap = sun.shadow.mapSize.x;
      const rts = [], mats = [], texs = [];
      let quad = null;
      const fw = FACES.map(() => new T.Vector3());
      const Rs = FACES.map(() => new T.Matrix3());
      const level = o.level != null ? o.level : this.focus;
      try {
        if (this.mode !== 'walk') this.setMode('walk');
        w.keys.clear();
        w.x = o.x; w.y = o.y; w.level = level;
        w.fy = this._floorAt(o.x, o.y, level).y; w.tfy = w.fy;
        this.userHeight = eye / 0.93; // _applyWalkCam: akys = grindys + 0,93 × ūgis
        this.cam.fov = fovPad; this.cam.aspect = 1; this.cam.near = 0.05; this.cam.updateProjectionMatrix();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const camFor = (k) => {
          w.yaw = FACES[k].yaw; w.pitch = FACES[k].pitch;
          this._applyWalkCam();
          this.cam.updateMatrixWorld(true);
          this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert();
          Rs[k].setFromMatrix4(this.cam.matrixWorldInverse);
          fw[k].set(0, 0, -1).applyQuaternion(this.cam.quaternion);
        };
        FACES.forEach((_, k) => camFor(k));
        const eq = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false });
        eq.texture.wrapS = T.RepeatWrapping;
        rts.push(eq);
        const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const projMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: PROJ_FS, depthTest: false, depthWrite: false, uniforms: { tFace: { value: null }, R: { value: new T.Matrix3() }, th: { value: th }, fw: { value: fw }, face: { value: 0 } } });
        mats.push(projMat);
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), projMat);
        quad.frustumCulled = false;
        qs.add(quad);
        r.setRenderTarget(eq); r.setClearColor(0x000000, 1); r.clear();
        const project = (k, tex) => {
          projMat.uniforms.tFace.value = tex;
          projMat.uniforms.R.value.copy(Rs[k]);
          projMat.uniforms.face.value = k;
          quad.material = projMat;
          r.autoClear = false;
          r.setRenderTarget(eq);
          r.render(qs, qc);
          r.autoClear = oldAuto;
        };
        let samples = 0;
        if (pt) {
          // kiekvienai sienelei – C1 kelių spindulių sekimas; ekspozicija nustatoma pirmajai ir taikoma visoms (kitaip matytųsi siūlės)
          const perFace = Math.max(8, (o.maxSeconds || 180) / 6);
          let expo = null;
          for (let k = 0; k < 6; k++) {
            if (o.signal && o.signal.aborted) throw new Error('abort');
            camFor(k);
            let url = null;
            // sienelė be nė vieno mėginio būtų juoda: kartojame su dvigubai ilgesniu laiku, po to – klaida (sąsaja pereina į greitą režimą)
            for (let tryN = 0; tryN < 2; tryN++) {
              const lim = perFace * (tryN + 1);
              url = await this.renderPathTraced({
                w: PS, h: PS, maxSamples: o.maxSamples || 600, maxSeconds: lim, denoise: true, vignette: 0, sharp: 0,
                exposure: expo || undefined, signal: o.signal, stopSignal: o.stopSignal,
                onProgress: (q) => prog((k + Math.min(1, (q.seconds || 0) / lim)) / 6.3, `Sienelė ${k + 1} iš 6 · šviesos mėginiai: ${q.samples || 0}`),
              });
              if ((this.lastSamples || 0) >= 1) break;
              if (tryN === 1) throw new Error('pt-empty');
            }
            if (expo == null) expo = this.lastExposure || 1;
            samples += this.lastSamples || 0;
            const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = url; });
            const tex = new T.Texture(img);
            tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
            texs.push(tex);
            this._busy = true;
            project(k, tex);
            this._busy = false;
          }
          this._busy = true;
        } else {
          this._busy = true;
          if (this.lampLights.length) { camFor(0); this._assignLamps(); }
          const maxT = Math.min(r.capabilities.maxTextureSize || 4096, 8192);
          this._shadowSize(Math.min(4096, maxT));
          const b = this._bbox();
          this._fitSunAt(new T.Vector3(M((b.x0 + b.x1) / 2), this.cam.position.y, M((b.y0 + b.y1) / 2)), Math.max(10, M(Math.max(b.w, b.h)) / 2 + 3));
          const base = sun.position.clone().sub(sun.target.position);
          const dist = base.length();
          const dir0 = base.normalize();
          const uu = new T.Vector3().crossVectors(dir0, Math.abs(dir0.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
          const vv = new T.Vector3().crossVectors(dir0, uu);
          const cone = Math.tan(1.3 * D2R);
          const fr = new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: true, depthTexture: new T.DepthTexture(PS, PS) });
          const acc = [new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: false }), new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: false })];
          rts.push(fr, acc[0], acc[1]);
          const cam = this.cam.clone();
          const accMat = new T.ShaderMaterial({
            vertexShader: QUAD_VS, fragmentShader: ACC_FS, depthTest: false, depthWrite: false,
            uniforms: {
              tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
              proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(PS, PS) },
              weight: { value: 1 }, frame: { value: 0 }, radius: { value: 0.55 }, strength: { value: 0.95 }, aoOn: { value: o.ao === false ? 0 : 1 }, dbg: { value: 0 },
            },
          });
          mats.push(accMat);
          for (let k = 0; k < 6; k++) {
            camFor(k);
            cam.position.copy(this.cam.position); cam.quaternion.copy(this.cam.quaternion);
            cam.fov = fovPad; cam.aspect = 1; cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
            for (let i = 0; i < frames; i++) {
              if (o.signal && o.signal.aborted) throw new Error('abort');
              cam.setViewOffset(PS, PS, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, PS, PS);
              // saulės disko taškas – tas pats visoms sienelėms (šešėlių kraštai sutampa ties siūlėmis)
              const a = halton(i + 1, 5) * Math.PI * 2, rr = Math.sqrt(halton(i + 1, 7)) * cone;
              const d = dir0.clone().addScaledVector(uu, Math.cos(a) * rr).addScaledVector(vv, Math.sin(a) * rr).normalize();
              sun.position.copy(sun.target.position).addScaledVector(d, dist);
              sun.shadow.needsUpdate = true;
              this.sky.position.copy(cam.position);
              r.setRenderTarget(fr);
              r.render(this.scene, cam);
              accMat.uniforms.tPrev.value = acc[0].texture;
              accMat.uniforms.weight.value = 1 / (i + 1);
              accMat.uniforms.frame.value = i;
              quad.material = accMat;
              r.setRenderTarget(acc[1]);
              r.render(qs, qc);
              acc.reverse();
              samples++;
              prog((k * frames + i + 1) / (6 * frames) * 0.94, `Sienelė ${k + 1} iš 6 · kadras ${i + 1} iš ${frames}`);
              if ((i & 3) === 3) await sleep0();
            }
            cam.clearViewOffset();
            project(k, acc[0].texture);
            await sleep0();
          }
        }
        // tonai ir spalvų erdvė – į drobę, iš jos JPG
        prog(0.96, 'Įrašoma panorama');
        const finMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: eq.texture }, vig: { value: 0 }, sharp: { value: pt ? 0 : 0.3 }, res: { value: new T.Vector2(W, H) } } });
        finMat.toneMapped = !pt;
        mats.push(finMat);
        quad.material = finMat;
        r.setRenderTarget(null);
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        r.render(qs, qc);
        const jpg = r.domElement.toDataURL('image/jpeg', o.jpegQuality || 0.9);
        const north = (p.site && p.site.north) || 0;
        const heading = ((360 - north) % 360 + 360) % 360; // panoramos centras – plano „viršus“
        const initHeading = (heading + ((o.look || 0) * 180) / Math.PI + 360) % 360;
        const bytes = addXmp(b64ToU8(jpg), gpanoXmp(W, H, { heading, initHeading }));
        const ms = performance.now() - t0;
        this.lastPanoMs = ms;
        prog(1, 'Baigta');
        return { url: 'data:image/jpeg;base64,' + u8ToB64(bytes), bytes, w: W, h: H, ms, face: PS, samples, quality: pt ? 'pt' : 'fast' };
      } finally {
        r.setRenderTarget(null);
        r.autoClear = oldAuto;
        rts.forEach((t) => t.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
        if (quad) quad.geometry.dispose();
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        r.toneMappingExposure = saved.exp;
        this._shadowSize(oldMap);
        Object.assign(w, saved.walk);
        this.userHeight = saved.uh;
        this._busy = false;
        if (saved.mode !== 'walk') this.setMode(saved.mode);
        this.cam.fov = saved.mode === 'walk' ? saved.fov : this.cam.fov;
        this.cam.near = saved.mode === 'walk' ? saved.near : this.cam.near;
        this.cam.aspect = saved.aspect;
        this.cam.updateProjectionMatrix();
        if (o.preset) this.setDaylight(saved.day); else this._fitSun();
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        this.dirty = true;
      }
    };
    /**
     * Virtuali ekskursija: panorama kiekvienam pagrindiniam kambariui. o: kaip renderPano360 + rooms (id sąrašas), onRoom(i, n, name).
     * Grąžina tourPlan duomenis, kiekvienam kambariui pridėjus src (JPG dataURL) ir ms.
     */
    P.renderTour = async function (o = {}) {
      const plan = tourPlan(this.p, { rooms: o.rooms });
      const n = plan.panos.length;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        const pn = plan.panos[i];
        const res = await this.renderPano360(Object.assign({}, o, {
          x: pn.x, y: pn.y, level: pn.level, eye: pn.eye, look: pn.look,
          onProgress: (f, txt) => o.onProgress && o.onProgress((i + f) / n, `${pn.name} (${i + 1} iš ${n}) · ${txt}`),
        }));
        pn.src = res.url; pn.w = res.w; pn.h = res.h; pn.ms = Math.round(res.ms); pn.bytes = res.bytes.length;
      }
      plan.ms = Math.round(performance.now() - t0);
      return plan;
    };
  }
  N.Pano = Object.assign(N.Pano || {}, { tourPlan, panoPoint, isMain, gpanoXmp, addXmp, readGPano, b64ToU8, u8ToB64, FACES, PAD });
  if (typeof queueMicrotask === 'function') queueMicrotask(install); else Promise.resolve().then(install);
})();
