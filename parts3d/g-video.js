/* ================= Video apžiūra: kadras po kadro (WebCodecs + WebM) =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype.
 * Kai naršyklė turi VideoEncoder, video kuriamas ne realiu laiku, o kadras po kadro: kiekvienas kadras
 * gauna tikslų laiko žymą, todėl lėtame kompiuteryje vaizdas nestringa ir kadrų nepraleidžiama,
 * galima 4K ir 60 kadrų/s. Kitaip lieka ankstesnis įrašas per MediaRecorder.
 * Maršrutai: 'orbit', 'tour' (apskridimas + visi aukštai), 'sun' (diena nuo ryto iki vakaro), 'keys' (savi kadrai).
 * Užrašai kadre: pradžioje projekto pavadinimas ir plotas, pabaigoje – preliminari kaina.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const G = N.G;
  const M = (cm) => cm / 100;
  const P = N.View3D.prototype;
  const t_ = (s, v) => (N.t ? N.t(s, v) : s);

  /* ---------- Maršrutai ---------- */
  const origShots = P._tourShots;
  const indoorLevels = (p) => p.levels.map((l) => l.idx)
    .filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts && r.pts.length >= 3))
    .sort((a, b) => a - b);
  P._tourShots = function (kind, seconds, aspect) {
    const p = this.p;
    if (!p) return [];
    if (kind === 'orbit') return origShots.call(this, kind, seconds, aspect);
    if (kind === 'sun') {
      const sh = this._orbitShot(seconds || 20, false, aspect);
      const at = sh.at;
      const h0 = this.daylight.month >= 4 && this.daylight.month <= 9 ? 5.5 : 8.2, h1 = this.daylight.month >= 4 && this.daylight.month <= 9 ? 21.8 : 16.6;
      return [Object.assign({}, sh, { at: (t) => Object.assign(at(t), { hour: h0 + (h1 - h0) * t }) })];
    }
    if (kind === 'build') { // statybų laiko skritulys (E11): apskriejama aplink namą, o statybos eina nuo pirmos iki paskutinės dienos (g-statyba.js)
      const sim = N.App && N.App.p === p && p.sim;
      if (!sim || !sim.stages || !N.Schedule || !N.Schedule.animPlan || !this.setBuildAnim) return [];
      const plan = N.Schedule.animPlan(sim), total = sim.total || Math.max(...plan.map((x) => x.t1));
      this._bTmp = !this.bAnim; this._bVid = true;
      this.setBuildAnim({ plan, day: 0, speed: 0, total });
      const sh = this._orbitShot(seconds || 36, false, aspect), at = sh.at;
      return [Object.assign({}, sh, { at: (t) => Object.assign(at(t), { day: total * t }) })];
    }
    if (kind === 'keys') return this._keyShots(p.camKeys || [], seconds);
    // 'tour': dalinis apskridimas ir ėjimas per kiekvieną aukštą su kambariais
    const shots = [this._orbitShot(9, true, aspect)];
    const lv = indoorLevels(p).filter((i) => i >= 0).concat(indoorLevels(p).filter((i) => i < 0));
    const per = seconds ? Math.max(6, (seconds - 9) / Math.max(1, lv.length)) : lv.length > 1 ? 16 : 20;
    for (const li of lv.slice(0, 4)) { const w = this._walkShot(per, li); if (w) shots.push(Object.assign(w, { cut: true })); }
    return shots;
  };

  /** Dabartinis vaizdas kaip kadras saviems maršrutams (metrai). */
  P.captureKey = function () {
    const c = this.cam.position;
    const walk = this.mode === 'walk';
    const look = walk ? c.clone().add(new T.Vector3(0, 0, -2).applyQuaternion(this.cam.quaternion)) : this.orbit.target.clone();
    return { pos: [c.x, c.y, c.z].map((v) => +v.toFixed(3)), look: [look.x, look.y, look.z].map((v) => +v.toFixed(3)), fov: Math.round(this.cam.fov), walk, level: walk ? this.walk.level : null };
  };
  /** Savi kadrai → glotnus kelias (Catmull-Rom per padėtis ir žiūrėjimo taškus), trukmė pagal atstumą. */
  P._keyShots = function (keys, seconds) {
    if (!keys || keys.length < 2) return [];
    const V = (a) => new T.Vector3(a[0], a[1], a[2]);
    const posC = new T.CatmullRomCurve3(keys.map((k) => V(k.pos)), false, 'centripetal');
    const lookC = new T.CatmullRomCurve3(keys.map((k) => V(k.look)), false, 'centripetal');
    const n = keys.length - 1;
    const segLen = [];
    for (let i = 0; i < n; i++) segLen.push(Math.max(V(keys[i].pos).distanceTo(V(keys[i + 1].pos)), 0.35 * V(keys[i].look).distanceTo(V(keys[i + 1].look)), 0.5));
    const walkSp = 1.0, flySp = 4.5;
    let durs = segLen.map((L, i) => Math.max(2, L / (keys[i].walk && keys[i + 1].walk ? walkSp : flySp)));
    const sum = durs.reduce((a, b) => a + b, 0);
    if (seconds) durs = durs.map((d) => (d * seconds) / sum);
    const shots = [];
    for (let i = 0; i < n; i++) {
      const a = keys[i], b = keys[i + 1];
      const walk = !!(a.walk && b.walk && a.level === b.level);
      shots.push({
        dur: durs[i], walk, level: a.level, fov: a.fov || (walk ? 68 : 42),
        at: (t) => {
          const e = n === 1 ? t * t * (3 - 2 * t) : i === 0 ? t * t * (2 - t) * 0.5 + t * 0.5 : i === n - 1 ? t * 0.5 + (1 - (1 - t) * (1 - t) * (1 + t)) * 0.5 : t;
          const u = (i + e) / n;
          return { pos: posC.getPoint(u), look: lookC.getPoint(u), fov: (a.fov || 42) + ((b.fov || 42) - (a.fov || 42)) * e };
        },
      });
    }
    return shots;
  };

  /* ---------- Užrašai kadre ---------- */
  function projectFacts(p) {
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    let area = rooms.reduce((s, r) => s + Math.abs(G.area(r.pts)) / 1e4, 0);
    try { const A = N.Norms && N.Norms.areas && N.Norms.areas(p); if (A && A.naud > 0) area = A.naud; } catch (e) { N.reportError('video.plotas', e); }
    const beds = rooms.filter((r) => /bed|kids/.test(r.type)).length;
    let price = null;
    try { const e = N.estimate && N.estimate(p); if (e && e.total > 0) price = e.total; } catch (e) { N.reportError('video.samata', e); }
    if (price && N.Pro && N.Pro.on && N.Pro.client) { try { price = N.Pro.client(price); } catch (e) { N.reportError('video.klientoKaina', e); } }
    return { name: p.name || t_('Mano namas'), area, beds, levels: indoorLevels(p).filter((i) => i >= 0).length, price };
  }
  const fmtN = (v, d = 0) => (N.fmtN ? N.fmtN(v, d) : (+v).toFixed(d));
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function overlay(ctx, W, H, t, total, F, titles) {
    const u = H / 1080;
    if (titles) {
      // pradžia: pavadinimas apačioje kairėje
      const short = total < 9;
      const a1 = ease(0.4, 1.0, t) * (1 - ease(short ? total - 1.2 : 3.2, short ? total - 0.6 : 3.8, t));
      if (a1 > 0.001) {
        ctx.save();
        ctx.globalAlpha = a1;
        const g = ctx.createLinearGradient(0, H * 0.62, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.62, W, H * 0.38);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
        ctx.font = `700 ${Math.round(64 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(F.name, 80 * u, H - 140 * u);
        const sub = [`${fmtN(F.area, 1)} m²`, F.beds ? t_('{n} miegamieji', { n: F.beds }) : null, F.levels > 1 ? t_('{n} aukštai', { n: F.levels }) : null].filter(Boolean).join(' · ');
        ctx.font = `500 ${Math.round(34 * u)}px Inter, system-ui, sans-serif`;
        ctx.globalAlpha = a1 * 0.92;
        ctx.fillText(sub, 80 * u, H - 84 * u);
        if (F.price && short) { ctx.textAlign = 'right'; ctx.font = `600 ${Math.round(38 * u)}px Inter, system-ui, sans-serif`; ctx.fillText('≈ ' + (N.fmtE ? N.fmtE(Math.round(F.price / 1000) * 1000) : Math.round(F.price) + ' €'), W - 80 * u, H - 84 * u); }
        ctx.restore();
      }
      // pabaiga: kaina viduryje
      const a2 = short ? 0 : ease(total - 3.4, total - 2.6, t);
      if (a2 > 0.001) {
        ctx.save();
        ctx.globalAlpha = a2;
        ctx.fillStyle = 'rgba(10,14,24,0.58)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
        ctx.font = `700 ${Math.round(72 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(F.name, W / 2, H / 2 - 30 * u);
        ctx.font = `500 ${Math.round(38 * u)}px Inter, system-ui, sans-serif`;
        const line = F.price ? t_('{a} m² · preliminari kaina ≈ {p}', { a: fmtN(F.area, 1), p: (N.fmtE ? N.fmtE(Math.round(F.price / 1000) * 1000) : Math.round(F.price) + ' €') }) : `${fmtN(F.area, 0)} m²`;
        ctx.fillText(line, W / 2, H / 2 + 40 * u);
        ctx.globalAlpha = a2 * 0.7;
        ctx.font = `400 ${Math.round(26 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(t_('Sukurta su Namo konfigūratoriumi'), W / 2, H - 70 * u);
        ctx.restore();
      }
    }
  }

  /* Kambario pavadinimas apačioje kairėje einant pro kambarius */
  function roomCaption(ctx, W, H, cap, a) {
    if (!cap || a < 0.002) return;
    const u = H / 1080;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `600 ${Math.round(46 * u)}px Inter, system-ui, sans-serif`;
    const w1 = ctx.measureText(cap.name).width;
    ctx.font = `400 ${Math.round(30 * u)}px Inter, system-ui, sans-serif`;
    const w2 = ctx.measureText(cap.sub).width;
    const x = 64 * u, y = H - 70 * u, pad = 26 * u, bw = Math.max(w1, w2) + pad * 2 + 8 * u, bh = 128 * u;
    ctx.fillStyle = 'rgba(12,16,26,0.55)';
    ctx.fillRect(x, y - bh, bw, bh);
    ctx.fillStyle = '#e8b04a'; ctx.fillRect(x, y - bh, 8 * u, bh);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${Math.round(46 * u)}px Inter, system-ui, sans-serif`;
    ctx.fillText(cap.name, x + pad + 8 * u, y - bh + 58 * u);
    ctx.globalAlpha = a * 0.85;
    ctx.font = `400 ${Math.round(30 * u)}px Inter, system-ui, sans-serif`;
    ctx.fillText(cap.sub, x + pad + 8 * u, y - 26 * u);
    ctx.restore();
  }
  function roomFinder(p) {
    const cache = new Map();
    return (li, xm, zm) => {
      if (!cache.has(li)) cache.set(li, p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3));
      const q = [xm * 100, zm * 100];
      const r = cache.get(li).find((rm) => G.inPoly(q, rm.pts));
      if (!r) return null;
      const nm = r.name || (N.ROOM_TYPES[r.type] || {}).name || t_('Patalpa');
      return { id: r.id, name: nm, sub: `${fmtN(Math.abs(G.area(r.pts)) / 1e4, 1)} m²` };
    };
  }

  /* Aukšta kokybė: kiekvienas video kadras = K sukauptų sub-kadrų (glotnūs kraštai + aplinkos užtamsinimas, kaip nuotraukoje).
     Mėginių seka ta pati kiekvienam kadrui, todėl triukšmas nemirga. */
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function makeHQ(view, W, H, K) {
    const S = N._photoShaders;
    if (!S || K < 2) return null;
    const mk = (depth) => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: depth, depthTexture: depth ? new T.DepthTexture(W, H) : null });
    const fr = mk(true), acc = [mk(false), mk(false)];
    const cam = view.cam;
    const accMat = new T.ShaderMaterial({
      vertexShader: S.QUAD_VS, fragmentShader: S.ACC_FS, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
        proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(W, H) },
        weight: { value: 1 }, frame: { value: 0 }, radius: { value: 1.1 }, strength: { value: 0.7 }, aoOn: { value: 1 }, dbg: { value: 0 },
      },
    });
    const finMat = new T.ShaderMaterial({
      vertexShader: S.QUAD_VS, fragmentShader: S.FINAL_FS, depthTest: false, depthWrite: false,
      uniforms: { tAcc: { value: acc[0].texture }, vig: { value: 0.15 }, sharp: { value: 0.3 }, res: { value: new T.Vector2(W, H) } },
    });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), accMat);
    quad.frustumCulled = false;
    const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    qs.add(quad);
    return {
      K,
      render(walk) {
        const r = view.renderer;
        accMat.uniforms.radius.value = walk ? 0.55 : 1.1;
        let a = acc;
        const sm = r.shadowMap, au = sm.autoUpdate; // šešėlių žemėlapis – vieną kartą kadrui, ne K kartų
        sm.autoUpdate = false; sm.needsUpdate = true;
        for (let i = 0; i < K; i++) {
          cam.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H);
          accMat.uniforms.proj.value = cam.projectionMatrix; accMat.uniforms.invProj.value = cam.projectionMatrixInverse;
          r.setRenderTarget(fr);
          r.render(view.scene, cam);
          quad.material = accMat;
          accMat.uniforms.tPrev.value = a[0].texture;
          accMat.uniforms.weight.value = 1 / (i + 1);
          accMat.uniforms.frame.value = i;
          r.setRenderTarget(a[1]);
          r.render(qs, qc);
          a = [a[1], a[0]];
        }
        sm.autoUpdate = au;
        cam.clearViewOffset();
        r.setRenderTarget(null);
        quad.material = finMat;
        finMat.uniforms.tAcc.value = a[0].texture;
        r.render(qs, qc);
      },
      dispose() { fr.dispose(); acc.forEach((t) => t.dispose()); accMat.dispose(); finMat.dispose(); quad.geometry.dispose(); },
    };
  }

  /* ---------- Įrašas kadras po kadro ---------- */
  const vp9Level = (w, h) => (w * h > 2.3e6 ? '51' : w * h > 1e6 ? '41' : '31');
  const avcLevel = (w, h) => (w * h > 2.3e6 ? '33' : w * h > 1e6 ? '28' : '1f');
  /** MP4 (H.264) – kai naršyklė jį koduoja (Chrome, Edge, Safari): tinka telefonams, PowerPoint, socialiniams tinklams. Kitaip WebM (VP9/VP8). */
  async function pickCodec(W, H, fps, bitrate, want) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || !window.isSecureContext) return null;
    const list = [];
    if (want !== 'webm') list.push([`avc1.64${avcLevel(W, H)}`, 'mp4', { avc: { format: 'avc' }, latencyMode: 'realtime' }], [`avc1.4d${avcLevel(W, H)}`, 'mp4', { avc: { format: 'avc' }, latencyMode: 'realtime' }]);
    list.push([`vp09.00.${vp9Level(W, H)}.08`, 'V_VP9', { latencyMode: 'quality' }], ['vp8', 'V_VP8', { latencyMode: 'quality' }]);
    for (const [codec, id, extra] of list) {
      const cfg = Object.assign({ codec, width: W, height: H, bitrate, framerate: fps }, extra);
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s && s.supported) return { cfg, id }; } catch (e) { /* kodeko konfigūracija nepalaikoma – bandoma kita */ }
    }
    return null;
  }
  P.canRecordFrames = function () { return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && !!window.isSecureContext; };
  const origCan = P.canRecord;
  P.canRecord = function () { return this.canRecordFrames() || origCan.call(this); };
  const origRecord = P.recordVideo;
  P.recordVideo = async function (o = {}) {
    const W = (o.w || 1280) & ~1, H = (o.h || 720) & ~1, fps = o.fps || 30;
    const bitrate = o.bitrate || Math.round(Math.min(40e6, (W * H * fps) / (1920 * 1080 * 30) * 10e6));
    const pick = o.realtime ? null : await pickCodec(W, H, fps, bitrate, o.format);
    if (!pick) {
      if (W > 1920 || fps > 30) { o = Object.assign({}, o, { w: Math.min(W, 1920), h: Math.min(H, 1080), fps: 30 }); }
      return origRecord.call(this, o);
    }
    if (this._busy) throw new Error('busy');
    const shots = this._tourShots(o.kind || 'tour', o.seconds, W / H);
    if (!shots.length) throw new Error(o.kind === 'keys' ? 'keys' : 'empty');
    const total = shots.reduce((s, x) => s + x.dur, 0);
    const nFrames = Math.max(1, Math.round(total * fps));
    const F = projectFacts(this.p);
    const findRoom = roomFinder(this.p);
    const r = this.renderer, el3 = r.domElement;
    // muzika generuojama prieš vaizdą (greita, < 1 s), kad klaida neišmestų jau sugaišto vaizdo
    let audio = null;
    if (o.music && o.music !== 'none' && N.VideoMusic) {
      try { audio = await N.VideoMusic.encode(await N.VideoMusic.render(total, { mood: o.music }), { want: pick.id === 'mp4' ? 'mp4' : 'webm' }); } catch (e) { console.warn('muzika', e); audio = null; }
    }
    this._busy = true;
    const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
    const keep = { mode: this.mode, cut: this.cutaway, fov: this.cam.fov, near: this.cam.near, asp: this.cam.aspect, pos: this.cam.position.clone(), q: this.cam.quaternion.clone(), level: this.walk.level, hour: this.daylight.hour };
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { alpha: false });
    const chunks = [];
    let err = null, avcC = null;
    const enc = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcC) { const ds = meta.decoderConfig.description; avcC = new Uint8Array(ds.buffer ? ds.buffer.slice(ds.byteOffset || 0, (ds.byteOffset || 0) + ds.byteLength) : ds); }
        const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); chunks.push({ ts: chunk.timestamp / 1000, key: chunk.type === 'key', d });
      },
      error: (e) => { err = e; },
    });
    const stats = { frames: 0, t0: performance.now() };
    let hq = null;
    try {
      enc.configure(pick.cfg);
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.cam.aspect = W / H;
      this.cutaway = false;
      hq = o.quality === 'fast' ? null : makeHQ(this, W, H, o.samples || 8);
      let cur = null, lastHour = null;
      const capOn = o.titles !== false && o.roomTitles !== false;
      let cap = null, capT = -9, capCand = null, capCandT = 0;
      const starts = [];
      { let s = 0; for (const sh of shots) { starts.push(s); s += sh.dur; } }
      for (let i = 0; i < nFrames; i++) {
        if (o.signal && o.signal.aborted) throw new Error('abort');
        if (err) throw err;
        const tg = i / fps;
        let k = 0;
        while (k < shots.length - 1 && tg >= starts[k + 1]) k++;
        const sh = shots[k], tl = tg - starts[k];
        if (cur !== sh) {
          cur = sh;
          this.mode = sh.walk ? 'walk' : 'orbit';
          if (sh.walk) this.walk.level = sh.level;
          this.cam.fov = sh.fov; this.cam.near = sh.walk ? 0.05 : 0.1;
          this._updateVisibility(); this._applyLight(); this._nightMats();
        }
        const f = sh.at(N.clamp(tl / sh.dur, 0, 1));
        if (f.hour != null && (lastHour == null || Math.abs(f.hour - lastHour) >= 0.08)) { this.setDaylight({ hour: f.hour }); lastHour = f.hour; }
        if (f.day != null && this.bAnim) { this.bAnim.day = f.day; this.bAnim.speed = 0; this.bAnim.t0 = performance.now(); this._bStep(true); }
        if (f.fov) this.cam.fov = f.fov;
        this.cam.position.copy(f.pos);
        this.cam.lookAt(f.look);
        this.cam.updateProjectionMatrix();
        if (this.lampLights.length) this._assignLamps();
        this.sky.position.copy(this.cam.position);
        if (hq) hq.render(!!sh.walk); else r.render(this.scene, this.cam);
        ctx.drawImage(el3, 0, 0, W, H);
        overlay(ctx, W, H, tg, total, F, o.titles !== false);
        if (capOn) {
          // kambario užrašas: rodomas, kai kamera kambaryje išbūna 0,4 s; 2,6 s, su įėjimu ir išėjimu
          const rm = sh.walk ? findRoom(sh.level, f.pos.x, f.pos.z) : null;
          if (!sh.walk) { cap = null; capCand = null; }
          else if (rm && (!cap || rm.id !== cap.id)) {
            if (!capCand || capCand.id !== rm.id) { capCand = rm; capCandT = tg; }
            else if (tg - capCandT >= 0.4) { cap = rm; capT = tg; capCand = null; }
          }
          if (cap) {
            const left = sh.dur - tl;
            const endA = total < 9 ? 0 : ease(total - 3.6, total - 3.0, tg); // pabaigos užrašas – kambario užrašą paslepiame
            const a = ease(capT, capT + 0.35, tg) * (1 - ease(capT + 2.6, capT + 3.0, tg)) * Math.min(1, left / 0.4) * (1 - endA);
            roomCaption(ctx, W, H, cap, a);
          }
        }
        // perėjimai per juodą: pradžia, pabaiga ir tarp aukštų
        let black = 1 - ease(0, 0.6, tg);
        black = Math.max(black, ease(total - 0.6, total - 1 / fps, tg));
        if (sh.cut && k > 0) black = Math.max(black, 1 - ease(0, 0.35, tl));
        if (k < shots.length - 1 && shots[k + 1].cut) black = Math.max(black, ease(sh.dur - 0.35, sh.dur, tl));
        if (black > 0.002) { ctx.fillStyle = `rgba(0,0,0,${black.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
        const vf = new VideoFrame(cv, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
        vf.close();
        stats.frames++;
        while (enc.encodeQueueSize > 4) await new Promise((res) => setTimeout(res, 2));
        if (o.onProgress) o.onProgress((i + 1) / nFrames, { frame: i + 1, frames: nFrames, shot: k, walk: !!sh.walk, level: sh.level });
        if (i % 2 === 1) await new Promise((res) => setTimeout(res, 0));
      }
      await enc.flush();
      if (err) throw err;
      let blob;
      if (pick.id === 'mp4') blob = N.MP4.build(chunks, { w: W, h: H, fps, avcC, audio }); // dekodavimo tvarka (be B kadrų – realtime režimas)
      else { chunks.sort((a, b) => a.ts - b.ts); blob = N.WebM.build(chunks, { w: W, h: H, fps, codecId: pick.id, durMs: total * 1000, audio: audio && audio.kind === 'opus' ? audio : null }); }
      stats.ms = performance.now() - stats.t0;
      this.lastVideoStats = Object.assign(stats, { w: W, h: H, fps, codec: pick.cfg.codec, seconds: total, bytes: blob.size, shots: shots.length, audio: audio ? audio.kind : null, samples: hq ? hq.K : 1 });
      return blob;
    } finally {
      if (this._bVid) { this._bVid = false; if (this._bTmp) { this._bTmp = false; this._bOff(); } else if (N.App && N.App.v3 === this && N.App.applyStage) N.App.applyStage(); } // grąžinama simuliacijos diena
      if (hq) { try { hq.dispose(); } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ } this.cam.clearViewOffset(); }
      try { if (enc.state !== 'closed') enc.close(); } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ }
      r.setPixelRatio(oldPR);
      r.setSize(oldSize.x, oldSize.y, false);
      this.mode = keep.mode; this.cutaway = keep.cut; this.walk.level = keep.level;
      this.cam.fov = keep.fov; this.cam.near = keep.near; this.cam.aspect = keep.asp;
      this.cam.position.copy(keep.pos); this.cam.quaternion.copy(keep.q);
      this.cam.updateProjectionMatrix();
      if (this.daylight.hour !== keep.hour) this.setDaylight({ hour: keep.hour });
      this._busy = false;
      this._updateVisibility(); this._applyLight(); this._nightMats();
      this.dirty = true;
    }
  };
})();
