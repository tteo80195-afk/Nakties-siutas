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

  /* ---------- WebM (Matroska) rašymas ---------- */
  const cat = (arrs) => {
    let n = 0;
    for (const a of arrs) n += a.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const a of arrs) { o.set(a, k); k += a.length; }
    return o;
  };
  const idB = (id) => { const b = []; while (id > 0) { b.unshift(id & 255); id = Math.floor(id / 256); } return new Uint8Array(b); };
  const vint = (n) => {
    let L = 1;
    while (L < 8 && n >= 2 ** (7 * L) - 1) L++;
    const b = new Uint8Array(L);
    let v = n;
    for (let i = L - 1; i >= 0; i--) { b[i] = v % 256; v = Math.floor(v / 256); }
    b[0] |= 1 << (8 - L);
    return b;
  };
  const uint = (n, fixed) => {
    const b = [];
    let v = Math.round(n);
    do { b.unshift(v % 256); v = Math.floor(v / 256); } while (v > 0);
    while (fixed && b.length < fixed) b.unshift(0);
    return new Uint8Array(b);
  };
  const f64 = (x) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, x); return b; };
  const str = (s) => new TextEncoder().encode(s);
  const el = (id, body) => { const d = Array.isArray(body) ? cat(body) : body; return cat([idB(id), vint(d.length), d]); };

  /** frames: [{ts (ms), key, d: Uint8Array}] → WebM Blob (vienas vaizdo takelis, klasteris prie kiekvieno raktinio kadro, Cues paieškai). */
  function webm(frames, o) {
    const ebml = el(0x1a45dfa3, [el(0x4286, uint(1)), el(0x42f7, uint(1)), el(0x42f2, uint(4)), el(0x42f3, uint(8)), el(0x4282, str('webm')), el(0x4287, uint(4)), el(0x4285, uint(2))]);
    const info = el(0x1549a966, [el(0x2ad7b1, uint(1e6)), el(0x4d80, str('Namo konfiguratorius')), el(0x5741, str('Namo konfiguratorius')), el(0x4489, f64(o.durMs))]);
    const tracks = el(0x1654ae6b, el(0xae, [el(0xd7, uint(1)), el(0x73c5, uint(1)), el(0x9c, uint(0)), el(0x83, uint(1)), el(0x86, str(o.codecId)),
      el(0x23e383, uint(Math.round(1e9 / o.fps))), el(0xe0, [el(0xb0, uint(o.w)), el(0xba, uint(o.h))])]));
    // klasteriai
    const groups = [];
    for (const f of frames) {
      if (!groups.length || f.key || f.ts - groups[groups.length - 1].ts > 30000) groups.push({ ts: f.ts, fr: [] });
      groups[groups.length - 1].fr.push(f);
    }
    const clusters = groups.map((g) => el(0x1f43b675, [el(0xe7, uint(g.ts)), ...g.fr.map((f) => {
      const rel = Math.round(f.ts - g.ts);
      const h = new Uint8Array(4);
      h[0] = 0x81; h[1] = (rel >> 8) & 255; h[2] = rel & 255; h[3] = f.key ? 0x80 : 0;
      return el(0xa3, cat([h, f.d]));
    })]));
    // Cues su fiksuoto ilgio pozicijomis (dydis nepriklauso nuo pozicijų), dedami prieš klasterius
    const cuesFor = (pos) => el(0x1c53bb6b, groups.map((g, i) => el(0xbb, [el(0xb3, uint(g.ts, 4)), el(0xb7, [el(0xf7, uint(1)), el(0xf1, uint(pos[i], 8))])])));
    const head = info.length + tracks.length;
    const cuesLen = cuesFor(groups.map(() => 0)).length;
    const pos = [];
    let at = head + cuesLen;
    for (const c of clusters) { pos.push(at); at += c.length; }
    const cues = cuesFor(pos);
    const segLen = head + cues.length + clusters.reduce((s, c) => s + c.length, 0);
    const seg = cat([idB(0x18538067), vint(segLen)]);
    return new Blob([ebml, seg, info, tracks, cues, ...clusters], { type: 'video/webm' });
  }
  N.WebM = { build: webm };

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
    try { const A = N.Norms && N.Norms.areas && N.Norms.areas(p); if (A && A.naud > 0) area = A.naud; } catch (e) {}
    const beds = rooms.filter((r) => /bed|kids/.test(r.type)).length;
    let price = null;
    try { const e = N.estimate && N.estimate(p); if (e && e.total > 0) price = e.total; } catch (e) {}
    if (price && N.Pro && N.Pro.on && N.Pro.client) { try { price = N.Pro.client(price); } catch (e) {} }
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

  /* ---------- Įrašas kadras po kadro ---------- */
  const vp9Level = (w, h) => (w * h > 2.3e6 ? '51' : w * h > 1e6 ? '41' : '31');
  async function pickCodec(W, H, fps, bitrate) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || !window.isSecureContext) return null;
    for (const [codec, id] of [[`vp09.00.${vp9Level(W, H)}.08`, 'V_VP9'], ['vp8', 'V_VP8']]) {
      const cfg = { codec, width: W, height: H, bitrate, framerate: fps, latencyMode: 'quality' };
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s && s.supported) return { cfg, id }; } catch (e) {}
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
    const pick = o.realtime ? null : await pickCodec(W, H, fps, bitrate);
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
    const r = this.renderer, el3 = r.domElement;
    this._busy = true;
    const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
    const keep = { mode: this.mode, cut: this.cutaway, fov: this.cam.fov, near: this.cam.near, asp: this.cam.aspect, pos: this.cam.position.clone(), q: this.cam.quaternion.clone(), level: this.walk.level, hour: this.daylight.hour };
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { alpha: false });
    const chunks = [];
    let err = null;
    const enc = new VideoEncoder({
      output: (chunk) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); chunks.push({ ts: chunk.timestamp / 1000, key: chunk.type === 'key', d }); },
      error: (e) => { err = e; },
    });
    const stats = { frames: 0, t0: performance.now() };
    try {
      enc.configure(pick.cfg);
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.cam.aspect = W / H;
      this.cutaway = false;
      let cur = null, lastHour = null;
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
        if (f.fov) this.cam.fov = f.fov;
        this.cam.position.copy(f.pos);
        this.cam.lookAt(f.look);
        this.cam.updateProjectionMatrix();
        if (this.lampLights.length) this._assignLamps();
        this.sky.position.copy(this.cam.position);
        r.render(this.scene, this.cam);
        ctx.drawImage(el3, 0, 0, W, H);
        overlay(ctx, W, H, tg, total, F, o.titles !== false);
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
      chunks.sort((a, b) => a.ts - b.ts);
      const blob = webm(chunks, { w: W, h: H, fps, codecId: pick.id, durMs: total * 1000 });
      stats.ms = performance.now() - stats.t0;
      this.lastVideoStats = Object.assign(stats, { w: W, h: H, fps, codec: pick.cfg.codec, seconds: total, bytes: blob.size, shots: shots.length });
      return blob;
    } finally {
      try { if (enc.state !== 'closed') enc.close(); } catch (e) {}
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
