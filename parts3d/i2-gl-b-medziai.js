/* ================= GRAFIKA-L 2: medžiai su lapais ir krūmai (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Po kiekvieno N.View3D.rebuild i-env.js miško juostos („env-forest“, briaunuoti kūgiai / ikosaedrai)
 * pakeičiami tikroviškesniais medžiais toje pačioje vietoje (padėtis, posūkis, mastelis, spalva – iš jų instanceMatrix / instanceColor):
 *  – lapuočiai: kūgiškas kamienas + 4 šakos + lapų kortelės (alpha-test, procedūrinė lapų tekstūra), normalės nuo vainiko centro (minkštas apšvietimas);
 *  – spygliuočiai: kamienas + pakopomis žemyn nulinkusios šakų kortelės;
 *  – toli – impostoriai (2 sukryžiuotos kortelės su nupieštu medžiu), vėjas – lapų kortelių siūbavimas viršūnių šešėliuoklėje;
 *  – krūmai prie miško krašto (lapų kortelių kamuoliai).
 * Viskas InstancedMesh: ≤ 5 piešimo kvietimai miškui. Lygiai: Žema – 14 kortelių, artimieji ≤ 90 m, be vėjo; Vidutinė – 26, ≤ 150 m;
 * Aukšta – 40, ≤ 220 m. Tekstūros – savos (canvas), licencijų nereikia. Išjungti: N.GL_MEDZIAI_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const LVQ = { low: { cards: 14, near: 90, wind: false, bush: 0.25 }, med: { cards: 26, near: 150, wind: true, bush: 0.5 }, high: { cards: 40, near: 220, wind: true, bush: 0.8 } };
  const U = { uT: { value: 0 } };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- tekstūros (canvas, kartą) ---------- */
  const TX = {};
  function canvasTex(w, h, draw, key) {
    if (TX[key]) return TX[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return (TX[key] = t);
  }
  /** Lapų kekė: 7 smulkesnės kekės (netaisyklingas kraštas), šviesesnis viršus, šešėlis apačioje. Balsva žalia – instanceColor dažo. */
  const leafTex = (v) => canvasTex(256, 256, (g, w, h) => {
    const r = rng(7 + (v === 'S' ? 5 : v === 'F' ? 9 : 0)), small = v === 'S';
    const cl = [[0.5, 0.5, 0.3]]; for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = 0.18 + r() * 0.16; cl.push([0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 0.12 + r() * 0.1]); }
    cl.forEach(([cx, cy, cr], ci) => {
      for (let i = 0; i < 150; i++) {
        const a = r() * Math.PI * 2, rr = Math.pow(r(), 0.7) * cr, x = (cx + Math.cos(a) * rr) * w, y = (cy + Math.sin(a) * rr) * h;
        if (small && r() < 0.35) continue;
        const L = (small ? 3.5 : 5) + r() * (small ? 3.5 : 6), top = 1 - (Math.sin(a) * rr / cr + 1) * 0.5, li = 0.55 + 0.35 * top + r() * 0.2 - (ci ? 0 : 0.12);
        const gch = Math.round(105 + 130 * Math.min(1, li)), rch = Math.round(gch * (0.78 + r() * 0.14)), bch = Math.round(gch * (0.55 + r() * 0.1));
        g.fillStyle = `rgb(${rch},${gch},${bch})`;
        g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2); g.beginPath(); g.ellipse(0, 0, L, L * 0.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    });
    if (v === 'F') for (let i = 0; i < 26; i++) { // obuoliai: raudoni / gelsvi taškai su blizgesiu
      const a = r() * 6.28, rr = Math.pow(r(), 0.6) * 0.4, x = (0.5 + Math.cos(a) * rr) * w, y = (0.5 + Math.sin(a) * rr) * h, R = 5 + r() * 3;
      g.fillStyle = r() < 0.7 ? 'rgb(255,120,95)' : 'rgb(255,215,120)'; g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - R * 0.35, y - R * 0.35, R * 0.3, 0, 6.283); g.fill();
    }
  }, 'leaf' + (v || ''));
  /** Pušies spyglių kuokštai: spinduliški spygliai nuo kelių centrų. */
  const pineTex = () => canvasTex(256, 256, (g, w, h) => {
    const r = rng(19); g.lineCap = 'round';
    for (let c = 0; c < 9; c++) {
      const cx = w * (0.25 + r() * 0.5), cy = h * (0.25 + r() * 0.5), R = w * (0.12 + r() * 0.1);
      for (let i = 0; i < 90; i++) {
        const a = r() * 6.283, L = R * (0.5 + r() * 0.5), sh = 120 + Math.round(r() * 110);
        g.strokeStyle = `rgb(${Math.round(sh * 0.6)},${sh},${Math.round(sh * 0.62)})`; g.lineWidth = 1.5 + r();
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.8); g.stroke();
      }
    }
  }, 'pine');
  /** Eglės šakos kortelė: stiebas išilgai, tankūs spygliai abiem pusėm, siaurėja į galą (u – nuo kamieno į galą). */
  const needleTex = () => canvasTex(512, 256, (g, w, h) => {
    // eglės šaka (kartelė: ne „šepetys“): stiebas išilgai u, šoninės šakelės „eglute“ (nusvirę galai), ant jų spyglių kuokštai;
    // prie stiebo tamsiau, šakelių galai – šviesesni jauni ūgliai; tarp šakelių – tarpai (alpha)
    const r = rng(11), y0 = h / 2;
    g.lineCap = 'round';
    const needles = (x0, y0b, x1, y1, len, base, tipL) => {
      const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0b) / 1.5));
      for (let i = 0; i < n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0b + (y1 - y0b) * t, L = len * (1 - t * 0.45) * (0.7 + r() * 0.5);
        const li = base + (tipL - base) * Math.pow(t, 1.6) + (r() - 0.5) * 0.12, gg = Math.round(200 * Math.max(0.25, Math.min(1.05, li)));
        g.strokeStyle = `rgb(${Math.round(gg * 0.52)},${gg},${Math.round(gg * 0.62)})`; g.lineWidth = 2 + r() * 1.2;
        const ang = Math.atan2(y1 - y0b, x1 - x0);
        [-1, 1].forEach((sd) => { const a = ang + sd * (0.75 + r() * 0.35); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); });
      }
    };
    const side = 14;
    for (let k = 0; k < side; k++) {
      const t = 0.06 + (k / side) * 0.86, x0 = 6 + t * (w * 0.9), half = (1 - t * 0.7) * h * 0.44;
      [-1, 1].forEach((sd) => {
        if (r() < 0.04) return; // tarpas
        const L = half * (0.7 + r() * 0.3), x1 = x0 + L * (0.55 + r() * 0.2), y1 = y0 + sd * L * (0.85 + r() * 0.1) + L * 0.15;
        g.strokeStyle = 'rgb(105,85,62)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (x1 - x0) * 0.4, y0 + (y1 - y0) * 0.75, x1, y1); g.stroke();
        needles(x0, y0, x1, y1, 15 + r() * 5, 0.66, 1.05);
      });
      needles(x0 - 6, y0, x0 + 18, y0, 13, 0.6, 0.72);
    }
    g.strokeStyle = 'rgb(110,90,66)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y0); g.lineTo(w * 0.93, y0); g.stroke();
    needles(w * 0.86, y0, w * 0.99, y0, 10, 0.75, 1.05); // viršūnės ūglis
  }, 'needle2');
  /** Impostorius: visas medis vienoje kortelėje (kamienas + kekės / pakopos). */
  const impTex = (kind) => canvasTex(128, 256, (g, w, h) => {
    const r = rng(kind ? 5 : 3);
    g.fillStyle = 'rgb(92,74,58)';
    if (kind === 1) {
      g.fillRect(w / 2 - 4, h * 0.55, 8, h * 0.45);
      for (let i = 0; i < 90; i++) {
        const a = r() * Math.PI * 2, rr = Math.pow(r(), 0.5), x = w / 2 + Math.cos(a) * rr * w * 0.42, y = h * 0.38 + Math.sin(a) * rr * h * 0.3;
        const li = 0.6 + 0.4 * (1 - (y / h) * 1.6) * 0.8 + (x < w / 2 ? 0.08 : -0.08) + r() * 0.15;
        const gg = Math.round(200 * Math.max(0.35, Math.min(1.15, li)));
        g.fillStyle = `rgb(${Math.round(gg * 0.7)},${gg},${Math.round(gg * 0.5)})`; g.beginPath(); g.arc(x, y, 7 + r() * 9, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 2 || kind === 3) {
      // 2 – beržas (balta žievė, siauras vainikas), 3 – pušis (aukštas kamienas, vainikas viršuje)
      g.fillStyle = kind === 2 ? 'rgb(235,232,225)' : 'rgb(170,105,70)'; g.fillRect(w / 2 - 3, h * (kind === 2 ? 0.35 : 0.3), 6, h * 0.7);
      for (let i = 0; i < 130; i++) {
        const a = r() * 6.283, rr = Math.pow(r(), 0.5), x = w / 2 + Math.cos(a) * rr * w * (kind === 2 ? 0.34 : 0.46), y = h * (kind === 2 ? 0.3 : 0.24) + Math.sin(a) * rr * h * (kind === 2 ? 0.26 : 0.19);
        const gg = Math.round(200 * Math.max(0.4, Math.min(1.1, 0.75 + (x < w / 2 ? 0.1 : -0.1) + r() * 0.2 - (y / h))));
        g.fillStyle = kind === 2 ? `rgb(${Math.round(gg * 0.78)},${gg},${Math.round(gg * 0.52)})` : `rgb(${Math.round(gg * 0.5)},${Math.round(gg * 0.85)},${Math.round(gg * 0.55)})`;
        g.beginPath(); g.arc(x, y, 5 + r() * 7, 0, 6.283); g.fill();
      }
    } else {
      g.fillRect(w / 2 - 3, h * 0.8, 6, h * 0.2);
      for (let k = 0; k < 11; k++) {
        const t = k / 11, y = h * (0.06 + t * 0.78), hw = w * (0.08 + 0.4 * t);
        const gg = Math.round(170 * (1.05 - t * 0.35));
        g.fillStyle = `rgb(${Math.round(gg * 0.55)},${gg},${Math.round(gg * 0.62)})`;
        g.beginPath(); g.moveTo(w / 2, y - h * 0.04); g.lineTo(w / 2 + hw, y + h * 0.09); g.lineTo(w / 2 - hw, y + h * 0.09); g.closePath(); g.fill();
      }
    }
  }, 'imp' + kind);

  /* ---------- medžiagos (talpykloje; vėjas – onBeforeCompile) ---------- */
  const MAT = {};
  // lapų peršvietimas prieš saulę (atmosferos „translucency“): uSunDir / uSunCol atnaujinami kas kadrą
  const SUN = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(1, 1, 1) }, uSnow: { value: 0 } };
  function foliageMat(key, map, wind) {
    const k = key + (wind ? 'w' : '');
    if (MAT[k]) return MAT[k];
    const m = new T.MeshStandardMaterial({ map, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.85, metalness: 0, vertexColors: true });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = U.uT; sh.uniforms.uSunDir = SUN.uSunDir; sh.uniforms.uSunCol = SUN.uSunCol; sh.uniforms.uSnow = SUN.uSnow;
      sh.vertexShader = 'uniform float uT;\nattribute float aw;\nvarying vec3 vWpT;\nvarying float vUpN;\nvarying float vAwT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vAwT = clamp(aw, 0.0, 1.0);
          ${wind ? `#ifdef USE_INSTANCING
          { float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23; float wy = max(0.0, position.y - 1.6) * aw * 0.5;
            transformed.x += (sin(uT * 1.3 + ph + position.y * 0.4) * 0.6 + sin(uT * 3.1 + ph * 2.0 + position.z) * 0.25) * 0.05 * wy;
            transformed.z += (cos(uT * 1.1 + ph * 1.3) * 0.5 + sin(uT * 2.7 + position.x) * 0.25) * 0.04 * wy; }
          #endif` : ''}
          { vec4 wq = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
            #endif
            vWpT = (modelMatrix * wq).xyz;
            vec4 nq = vec4(normal, 0.0);
            #ifdef USE_INSTANCING
            nq = instanceMatrix * nq;
            #endif
            vUpN = normalize((modelMatrix * nq).xyz).y; }`);
      sh.fragmentShader = 'uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSnow; varying vec3 vWpT; varying float vUpN; varying float vAwT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
          { vec3 vd = normalize(vWpT - cameraPosition); float bk = max(0.0, dot(vd, uSunDir)), tr = pow(bk, 3.0) * 0.75 + pow(bk, 12.0) * 0.6;
            // prašvietimas: prieš saulę lapai švyti gelsvai žaliai (plonas lapas praleidžia šviesą), gilesni (tamsesni viršūnėse) – mažiau
            outgoingLight += diffuseColor.rgb * vec3(1.05, 1.18, 0.62) * uSunCol * (0.07 + tr * vAwT);
            float sn = uSnow * smoothstep(0.15, 0.6, vUpN) * (0.75 + 0.25 * fract(sin(dot(floor(vWpT.xz * 7.0), vec2(12.9, 78.2))) * 43758.5));
            outgoingLight = mix(outgoingLight, vec3(0.86, 0.89, 0.93) * (0.55 + 0.45 * max(0.0, vUpN)) * (totalDiffuse.r + totalDiffuse.g + totalDiffuse.b + 0.6) / 2.2, sn * 0.9); }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'gl-foliage' + (wind ? '-wind' : '');
    m.userData.cached = true;
    return (MAT[k] = m);
  }
  /** Žievės tekstūra ir normal žemėlapis (iš aukščio, Sobel): 'oak' – išilginiai plyšiai, 'birch' – balta su juodais brūkšniais, 'pine' – rusvos plokštelės. */
  const BT = {};
  function barkTex(kind) {
    if (BT[kind]) return BT[kind];
    const W = 128, H = 256, hc = document.createElement('canvas'); hc.width = W; hc.height = H; const g = hc.getContext('2d'), r = rng(kind.length * 17 + 3);
    const cc = document.createElement('canvas'); cc.width = W; cc.height = H; const c = cc.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    if (kind === 'birch') {
      c.fillStyle = '#ebe8e1'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, w = 6 + r() * 26, h = 1.5 + r() * 3.5; c.fillStyle = `rgba(30,28,26,${0.6 + r() * 0.4})`; c.fillRect(x, y, w, h); c.fillRect(x - W, y, w, h); g.fillStyle = '#404040'; g.fillRect(x, y, w, h); g.fillRect(x - W, y, w, h); }
      for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(180,170,150,${r() * 0.3})`; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
    } else if (kind === 'pine') {
      c.fillStyle = '#9a5a3a'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H, w = 10 + r() * 18, h = 14 + r() * 26, l = 0.75 + r() * 0.5; c.fillStyle = `rgb(${Math.round(170 * l)},${Math.round(98 * l)},${Math.round(62 * l)})`; c.fillRect(x, y, w, h); c.fillRect(x - W, y, w, h); const gv = Math.round(150 + r() * 60); g.fillStyle = `rgb(${gv},${gv},${gv})`; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillRect(x + 1 - W, y + 1, w - 2, h - 2); }
      c.strokeStyle = 'rgba(50,30,20,0.7)'; for (let i = 0; i < 60; i++) { const x = r() * W; c.lineWidth = 1 + r() * 2; c.beginPath(); c.moveTo(x, r() * H); c.lineTo(x + (r() - 0.5) * 6, r() * H); c.stroke(); }
    } else {
      c.fillStyle = '#6b5a4a'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { // išilginiai plyšiai
        let x = r() * W; const w = 2 + r() * 4, l = 0.6 + r() * 0.5; c.strokeStyle = `rgb(${Math.round(60 * l)},${Math.round(50 * l)},${Math.round(40 * l)})`; c.lineWidth = w; g.strokeStyle = '#303030'; g.lineWidth = w;
        let y = r() * H; const L = 40 + r() * 140; c.beginPath(); g.beginPath(); c.moveTo(x, y); g.moveTo(x, y);
        for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 8; y += L / 8; c.lineTo(x, y); g.lineTo(x, y); } c.stroke(); g.stroke();
      }
      for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(${150 + r() * 60},${130 + r() * 50},${100 + r() * 40},${r() * 0.25})`; c.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 6); }
    }
    // normal žemėlapis iš aukščio
    const hd = g.getImageData(0, 0, W, H).data, nc = document.createElement('canvas'); nc.width = W; nc.height = H; const nx = nc.getContext('2d'), nd = nx.createImageData(W, H);
    const Hh = (x, y) => hd[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * 2.5, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * 2.5, l = Math.hypot(dx, dy, 1), k = (y * W + x) * 4;
      nd.data[k] = (-dx / l * 0.5 + 0.5) * 255; nd.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; nd.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[k + 3] = 255;
    }
    nx.putImageData(nd, 0, 0);
    const map = new T.CanvasTexture(cc), nrm = new T.CanvasTexture(nc);
    [map, nrm].forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(kind === 'pine' ? 2 : 1, 0.45); t.anisotropy = 4; });
    map.colorSpace = T.SRGBColorSpace;
    return (BT[kind] = { map, nrm });
  }
  const barkMat = (col, sp) => {
    const kind = sp === 'berzas' ? 'birch' : sp === 'pusis' ? 'pine' : 'oak', key = 'bark' + kind;
    if (MAT[key]) return MAT[key];
    const bt = barkTex(kind);
    const m = new T.MeshStandardMaterial({ color: '#ffffff', map: bt.map, normalMap: bt.nrm, normalScale: new T.Vector2(1.2, 1.2), roughness: 0.92, vertexColors: true });
    // žievei instancijos (lapų) spalva netaikoma
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#if defined( USE_COLOR )\n vColor = vec3( 1.0 ); vColor *= color.xyz;\n#endif'); };
    m.customProgramCacheKey = () => 'gl-bark';
    m.userData.cached = true;
    return (MAT[key] = m);
  };

  /* ---------- geometrija (kartą lygiui) ---------- */
  // atributai: color – šviesumo daugiklis (vidurys tamsesnis), aw – vėjo svoris (0 kamienui); medžiaga dažo instanceColor
  function Geo() { this.p = []; this.n = []; this.uv = []; this.c = []; this.w = []; this.i = []; }
  Geo.prototype.v = function (x, y, z, nx, ny, nz, u, v, w, sh) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v); this.c.push(sh, sh, sh); this.w.push(w); return this.p.length / 3 - 1; };
  Geo.prototype.card = function (cx, cy, cz, ax, ay, bx, by, bz, axz, nrm, w, sh, uv) {
    // kortelė: centras, du kraštų vektoriai a=(ax, ay, axz), b=(bx, by, bz)
    const A = [ax, ay, axz], B = [bx, by, bz], u0 = uv ? uv[0] : 0, u1 = uv ? uv[1] : 1;
    const q = [[-1, -1, u0, 0], [1, -1, u1, 0], [1, 1, u1, 1], [-1, 1, u0, 1]].map(([s, t, u, v]) => this.v(cx + A[0] * s + B[0] * t, cy + A[1] * s + B[1] * t, cz + A[2] * s + B[2] * t, nrm[0], nrm[1], nrm[2], u, v, w, sh));
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  Geo.prototype.build = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aw', new T.Float32BufferAttribute(this.w, 1)); g.setIndex(this.i);
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  };
  function trunk(G, r0, r1, h, seg, x0 = 0, z0 = 0, x1 = 0, z1 = 0, y0 = 0) {
    const base = G.p.length / 3;
    for (let k = 0; k <= 1; k++) for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, r = k ? r1 : r0, x = (k ? x1 : x0) + Math.cos(a) * r, z = (k ? z1 : z0) + Math.sin(a) * r;
      G.v(x, y0 + k * h, z, Math.cos(a), 0.2, Math.sin(a), s / seg, k * h, 0, 0.75 + 0.1 * k);
    }
    for (let s = 0; s < seg; s++) { const a = base + s, b = a + 1, c = a + seg + 1, d = c + 1; G.i.push(a, c, b, b, c, d); }
  }
  const GEO = {};
  /** Atsitiktinė ortonormali pora (kortelės kraštų kryptys). */
  function randBasis(r) {
    const u = r() * 2 - 1, a = r() * 6.28, s = Math.sqrt(1 - u * u), n = [s * Math.cos(a), u, s * Math.sin(a)];
    const t = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let e1 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const l = Math.hypot(...e1); e1 = e1.map((x) => x / l);
    const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    return [e1, e2];
  }
  /** Lapuotis: kamienas 0..~3,2 m, vainiko centras ~5,2 m, spinduliai 2,7 × 2,3 (kaip i-env ikosaedras, mastelis instancijoje). */
  function decidGeo(n) {
    const k = 'd' + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(31 + n), cy = 5.2, R = 2.8, RY = 2.3;
    n = Math.round(n * 1.5);
    trunk(G, 0.26, 0.15, 3.6, 7);
    [[1.4, 0.5], [-1.1, 1.0], [0.3, -1.3], [-0.6, -0.9]].forEach(([x, z], i) => trunk(G, 0.09, 0.04, 1.6, 4, 0, 0, x, z, 2.8 + i * 0.25));
    for (let i = 0; i < n; i++) {
      // taškai vainike, daugiau paviršiuje (kortelės vidury – tamsesnės)
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = 0.45 + 0.55 * Math.pow(r(), 0.5);
      const dx = s * Math.cos(a), dy = u, dz = s * Math.sin(a);
      const x = dx * R * rr, y = cy + dy * RY * rr - 0.2, z = dz * R * rr;
      const sz = 0.95 + r() * 0.5;
      const [e1, e2] = randBasis(r);
      const ax = e1[0] * sz, ay = e1[1] * sz, az = e1[2] * sz, bx = e2[0] * sz, by = e2[1] * sz, bz = e2[2] * sz;
      const nl = Math.hypot(dx, dy + 0.35, dz) || 1;
      G.card(x, y, z, ax, ay, bx, by, bz, az, [dx / nl, (dy + 0.35) / nl, dz / nl], 1, 0.7 + 0.3 * rr + 0.15 * dy);
    }
    return (GEO[k] = G.build());
  }
  /** Spygliuotis: kamienas, pakopos (žemyn nulinkusios šakų kortelės), viršūnė ~10 m. */
  function conifGeo(n) {
    const k = 'c' + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(53 + n), H = 10.2, layers = Math.max(5, Math.round(n / 4));
    trunk(G, 0.22, 0.05, H, 6);
    let made = 0;
    for (let l = 0; l < layers; l++) {
      const t = l / (layers - 1), y = 1.4 + t * (H - 2.0), rad = 2.0 * (1 - t) + 0.35, per = Math.max(3, Math.round((n / layers) * (1.3 - t * 0.6)));
      for (let j = 0; j < per && made < n * 1.3; j++, made++) {
        const a = (j / per) * Math.PI * 2 + r() * 0.6 + l * 0.7, ca = Math.cos(a), sa = Math.sin(a);
        const L = rad * 0.55 + 0.15, droop = 0.35 + 0.25 * t;
        // dvi sukryžiuotos kortelės išilgai šakos (nuo kamieno į išorę, žemyn): gulsčia (normalė aukštyn) ir stati (normalė į šoną)
        const cx = ca * L, cz = sa * L, cyy = y - droop * L * 0.5, W = L * 0.75;
        G.card(cx, cyy, cz, ca * L, -droop * L * 0.5, -sa * W, 0.06 * W, ca * W, sa * L, [ca * 0.45, 0.85, sa * 0.45], 1, 0.8 + 0.3 * t);
        G.card(cx, cyy, cz, ca * L, -droop * L * 0.5, 0, W * 0.8, 0, sa * L, [ca * 0.8, 0.4, sa * 0.8], 1, 0.7 + 0.3 * t);
      }
    }
    return (GEO[k] = G.build());
  }
  function bushGeo(n) {
    const k = 'b' + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(77 + n);
    for (let i = 0; i < n; i++) {
      const u = r() * 1.4 - 0.4, a = r() * Math.PI * 2, s = Math.sqrt(Math.max(0, 1 - u * u)), rr = 0.5 + 0.5 * r();
      const dx = s * Math.cos(a), dy = u, dz = s * Math.sin(a), sz = 0.45 + r() * 0.25, [e1, e2] = randBasis(r);
      G.card(dx * 0.9 * rr, 0.55 + dy * 0.55 * rr, dz * 0.9 * rr, e1[0] * sz, e1[1] * sz, e2[0] * sz, e2[1] * sz, e2[2] * sz, e1[2] * sz, [dx, dy + 0.5, dz], 0.6, 0.75 + 0.3 * rr);
    }
    return (GEO[k] = G.build());
  }
  /** Lapuočio vainikas pagal parametrus (ąžuolas / klevas, beržas, obelis): kamienas, šakos, lapų kortelės elipsoide. */
  function crownGeo(key, n, o) {
    const k = 'cr' + key + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(o.seed + n);
    n = Math.round(n * (o.mul || 1.5));
    trunk(G, o.r0, o.r1, o.th, 7);
    o.br.forEach(([x, z, y]) => trunk(G, o.r1 * 0.6, 0.035, Math.hypot(x, z) * 1.1 + 0.4, 4, 0, 0, x, z, y));
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, sq = Math.sqrt(1 - u * u), rr = 0.45 + 0.55 * Math.pow(r(), 0.5);
      const dx = sq * Math.cos(a), dy = u, dz = sq * Math.sin(a), sz = o.sz0 + r() * (o.sz1 - o.sz0), [e1, e2] = randBasis(r);
      const nl = Math.hypot(dx, dy + 0.35, dz) || 1;
      G.card(dx * o.R * rr, o.cy + dy * o.RY * rr * (dy < 0 ? (o.flatB || 1) : 1), dz * o.R * rr, e1[0] * sz, e1[1] * sz, e2[0] * sz, e2[1] * sz, e2[2] * sz, e1[2] * sz, [dx / nl, (dy + 0.35) / nl, dz / nl], 1, 0.7 + 0.3 * rr + 0.15 * dy);
    }
    return (GEO[k] = G.build());
  }
  /** Pušis: aukštas plikas kamienas, kelios šakos viršuje, netaisyklingi spyglių kuokštų debesėliai. */
  function pineGeo(n) {
    const k = 'pi' + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(91 + n);
    trunk(G, 0.24, 0.1, 9.2, 7);
    const cl = [[0, 9.5, 0, 1.5]]; for (let i = 0; i < 8; i++) { const a = i * 0.9 + r(), d = 0.9 + r() * 1.1; cl.push([Math.cos(a) * d, 5.6 + (i / 7) * 3.4 + r() * 0.5, Math.sin(a) * d, 1.0 + r() * 0.6]); } // ilgesnis vainikas (ne „lazdelė su kamuoliu“)
    cl.slice(1).forEach(([x, y, z]) => trunk(G, 0.07, 0.03, Math.hypot(x, z) + 0.3, 4, 0, 0, x, z, y - 0.6));
    const per = Math.max(3, Math.round((n * 1.2) / cl.length));
    cl.forEach(([x, y, z, R]) => { for (let i = 0; i < per; i++) {
      const a = r() * 6.283, u = r() * 1.2 - 0.4, sq = Math.sqrt(Math.max(0, 1 - u * u)), dx = sq * Math.cos(a), dz = sq * Math.sin(a), sz = 0.6 + r() * 0.4;
      const th = r() * 6.283, tl = (r() - 0.5) * 0.8; // beveik gulsčios kortelės
      G.card(x + dx * R * 0.6, y + u * R * 0.35, z + dz * R * 0.6, Math.cos(th) * sz, Math.sin(tl) * sz, -Math.sin(th) * sz * Math.cos(tl), 0.15 * sz, Math.cos(th) * sz * Math.cos(tl), Math.sin(th) * sz, [dx * 0.4, 0.9, dz * 0.4], 1, 0.75 + 0.3 * (u + 0.4));
    } });
    return (GEO[k] = G.build());
  }
  /** Gyvatvorės atkarpa: 1 m ilgio (x −0,5…0,5), 1,3 m aukščio, 0,7 m pločio „dėžė“ iš lapų kortelių (instancijos mastelis x – ilgis). */
  function hedgeGeo(n) {
    const k = 'h' + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(63 + n), m = Math.round(n * 1.6);
    for (let i = 0; i < m; i++) {
      // kirpta: kortelės beveik lygiagrečios paviršiui (šonai, viršus), nedidelis pasvirimas
      const f = r(), sz = 0.26 + r() * 0.12, tl = (r() - 0.5) * 0.5, tw = (r() - 0.5) * 0.5;
      const x = r() - 0.5;
      if (f < 0.28) { const z = (r() - 0.5) * 0.62, y = 1.27 + r() * 0.05; G.card(x, y, z, sz * Math.cos(tw), Math.sin(tl) * sz, 0, 0.06 * sz, sz * Math.cos(tl), sz * Math.sin(tw), [0, 1, 0], 0.25, 1.0); }
      else { const sd = r() < 0.5 ? -1 : 1, y = 0.12 + r() * 1.12, z = sd * (0.3 + r() * 0.06); G.card(x, y, z, sz * Math.cos(tw), Math.sin(tw) * 0.2 * sz, 0, sz * Math.cos(tl), Math.sin(tl) * sz, Math.sin(tw) * sz * 0.3, [0, 0.25, sd], 0.25, 0.68 + 0.32 * (y / 1.3)); }
    }
    return (GEO[k] = G.build());
  }
  /* ---------- šakoti lapuočiai (kartelė: ne „kamuoliai“) – šakų skeletas + lapų klasteriai šakelių galuose ----------
   * Lapų klasteris – 3 sukryžiuotos kortelės su šakelės tekstūra (atskiri lapai, tarpai – alpha), kortelė prasideda prie šakelės galo
   * ir eina į išorę; normalės – nuo vainiko centro (tūris, minkštas apšvietimas), viršūnių šešėlis – gilyn į lają tamsiau. */
  /** Lapo kontūras (kelias): 'maple' – 5 skiautės, 'birch' – kiaušiniškas dantytas, 'apple' – ovalus. Lapo ilgis – L, pamatas (0,0), viršūnė (0,−L). */
  function leafPath(g, kind, L) {
    g.beginPath();
    if (kind === 'maple') {
      const lobes = [[0, 1], [-0.62, 0.78], [0.62, 0.78], [-0.92, 0.36], [0.92, 0.36]];
      g.moveTo(0, 0);
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const a = -Math.PI * 0.95 + (i / 24) * Math.PI * 1.9, base = 0.42;
        let rr = base; lobes.forEach(([lx, ly]) => { const la = Math.atan2(lx, ly), d = Math.abs(((a - la + Math.PI) % (2 * Math.PI)) - Math.PI); rr = Math.max(rr, base + 0.58 * Math.max(0, 1 - d / 0.33) * Math.hypot(lx, ly)); });
        pts.push([Math.sin(a) * rr * L * 0.55, -0.42 * L - Math.cos(a) * rr * L * 0.6]);
      }
      pts.forEach((q) => g.lineTo(q[0], q[1])); g.closePath();
    } else {
      const w = kind === 'birch' ? 0.36 : 0.3, n = 18;
      g.moveTo(0, 0);
      for (let i = 0; i <= n; i++) { const t = i / n, x = Math.sin(t * Math.PI) * Math.pow(1 - t, kind === 'birch' ? 0.35 : 0.2) * w * L * (kind === 'birch' && i % 2 ? 0.92 : 1); g.lineTo(x, -t * L); }
      for (let i = n; i >= 0; i--) { const t = i / n, x = Math.sin(t * Math.PI) * Math.pow(1 - t, kind === 'birch' ? 0.35 : 0.2) * w * L * (kind === 'birch' && i % 2 ? 0.92 : 1); g.lineTo(-x, -t * L); }
      g.closePath();
    }
  }
  /** Šakelės kortelė (512 × 512): stiebas nuo apačios vidurio į viršų, šoninės šakelės, ant jų atskiri lapai (spalva – balsva žalia, dažo instanceColor). */
  const twigTex = (kind) => canvasTex(512, 512, (g, w, h) => {
    const r = rng(kind === 'maple' ? 131 : kind === 'birch' ? 137 : 139);
    const leafN = kind === 'birch' ? 150 : kind === 'maple' ? 46 : 80, Lm = kind === 'birch' ? 40 : kind === 'maple' ? 96 : 62;
    const stems = []; // [x0, y0, x1, y1]
    const main = [[w * 0.5, h * 0.99], [w * (0.5 + (r() - 0.5) * 0.1), h * 0.55], [w * (0.5 + (r() - 0.5) * 0.16), h * 0.06]];
    g.lineCap = 'round'; g.strokeStyle = kind === 'birch' ? 'rgb(92,70,58)' : 'rgb(98,82,62)';
    g.lineWidth = kind === 'birch' ? 4 : 6; g.beginPath(); g.moveTo(...main[0]); g.quadraticCurveTo(...main[1], ...main[2]); g.stroke();
    const onMain = (t) => { const a = main[0], b = main[1], c = main[2], u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
    const side = kind === 'birch' ? 7 : 5;
    for (let i = 0; i < side; i++) {
      const t = 0.18 + (i / side) * 0.72 + r() * 0.05, p0 = onMain(t), sd = i % 2 ? 1 : -1, len = w * (0.22 + r() * 0.16) * (1 - t * 0.4);
      const droop = kind === 'birch' ? 0.65 : -0.35, p1 = [p0[0] + sd * len, p0[1] + len * droop * (0.5 + r() * 0.5) - len * 0.25];
      g.lineWidth = kind === 'birch' ? 2 : 3; g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(p0[0] + sd * len * 0.5, p0[1] - len * 0.2, p1[0], p1[1]); g.stroke();
      stems.push([p0[0], p0[1], p1[0], p1[1]]);
    }
    stems.push([main[0][0], main[0][1] * 0.6, main[2][0], main[2][1]]);
    for (let i = 0; i < leafN; i++) {
      // pirmi ~35 % – apatinis (tamsesnis) sluoksnis; lapas nukreiptas nuo šakelės į išorę (ne visi į vieną pusę)
      const s = stems[Math.floor(r() * stems.length)], t = 0.2 + r() * 0.8, x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t;
      const L = Lm * (0.7 + r() * 0.5), sa = Math.atan2(s[3] - s[1], s[2] - s[0]), out = x < w / 2 ? -1 : 1;
      const dir = sa + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.9), ang = Math.atan2(Math.sin(dir) + (kind === 'birch' ? 0.8 : -0.2), Math.cos(dir) + out * 0.4) + Math.PI / 2;
      const under = i < leafN * 0.35, li = (under ? 0.35 : 0.62) + r() * 0.38, gch = Math.round(150 + 95 * li), rch = Math.round(gch * (0.74 + r() * 0.14)), bch = Math.round(gch * (0.46 + r() * 0.12));
      g.save(); g.translate(x, y); g.rotate(ang);
      // lapkotis
      g.strokeStyle = 'rgb(110,120,70)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * 0.18); g.stroke(); g.translate(0, -L * 0.15);
      leafPath(g, kind, L);
      const gr = g.createLinearGradient(-L * 0.3, 0, L * 0.3, -L);
      gr.addColorStop(0, `rgb(${Math.round(rch * 0.82)},${Math.round(gch * 0.84)},${Math.round(bch * 0.8)})`); gr.addColorStop(1, `rgb(${rch},${gch},${bch})`);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = `rgba(40,60,20,0.35)`; g.lineWidth = 1.2; g.stroke();
      // gyslos
      g.strokeStyle = `rgba(235,245,200,0.35)`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * 0.85);
      if (kind === 'maple') { [[-0.5, 0.55], [0.5, 0.55], [-0.75, 0.25], [0.75, 0.25]].forEach(([lx, ly]) => { g.moveTo(0, -L * 0.1); g.lineTo(lx * L * 0.5, -L * ly); }); }
      else for (let k = 1; k < 5; k++) { g.moveTo(0, -L * k * 0.17); g.lineTo(L * 0.14, -L * (k * 0.17 + 0.1)); g.moveTo(0, -L * k * 0.17); g.lineTo(-L * 0.14, -L * (k * 0.17 + 0.1)); }
      g.stroke(); g.restore();
    }
    if (kind === 'apple') for (let i = 0; i < 9; i++) { // obuoliai
      const s = stems[Math.floor(r() * stems.length)], t = 0.4 + r() * 0.6, x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t + 14, R = 13 + r() * 6;
      const gg = g.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); gg.addColorStop(0, r() < 0.7 ? 'rgb(255,150,120)' : 'rgb(255,230,140)'); gg.addColorStop(1, r() < 0.7 ? 'rgb(190,40,30)' : 'rgb(200,160,50)');
      g.fillStyle = gg; g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill();
    }
  }, 'twig' + kind);
  /** Vamzdis (šaka) tarp a ir b, spinduliai ra → rb, seg kraštinių; žievės uv – išilgai. */
  function tube(G, a, b, ra, rb, seg) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, z = d.map((x) => x / L);
    const t = Math.abs(z[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
    let x = [t[1] * z[2] - t[2] * z[1], t[2] * z[0] - t[0] * z[2], t[0] * z[1] - t[1] * z[0]]; const xl = Math.hypot(...x); x = x.map((q) => q / xl);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const base = G.p.length / 3;
    for (let k = 0; k <= 1; k++) for (let s = 0; s <= seg; s++) {
      const an = (s / seg) * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an), r = k ? rb : ra, o = k ? b : a;
      const nx = x[0] * c + y[0] * sn, ny = x[1] * c + y[1] * sn, nz = x[2] * c + y[2] * sn;
      G.v(o[0] + nx * r, o[1] + ny * r, o[2] + nz * r, nx, ny + 0.15, nz, s / seg, k * L, 0, 0.72 + 0.1 * k);
    }
    for (let s = 0; s < seg; s++) { const a0 = base + s, b0 = a0 + 1, c0 = a0 + seg + 1, d0 = c0 + 1; G.i.push(a0, c0, b0, b0, c0, d0); }
  }
  /** Spindulio ir elipsoido (centras (0, cy, 0), pusašės R, RY, R) sankirta: atstumas nuo p kryptimi d (p – viduje). */
  function toShell(p, d, cy, R, RY) {
    const ox = p[0] / R, oy = (p[1] - cy) / RY, oz = p[2] / R, dx = d[0] / R, dy = d[1] / RY, dz = d[2] / R;
    const A = dx * dx + dy * dy + dz * dz, B = 2 * (ox * dx + oy * dy + oz * dz), C = ox * ox + oy * oy + oz * oz - 1, D = B * B - 4 * A * C;
    return D <= 0 ? 0.5 : Math.max(0.3, (-B + Math.sqrt(D)) / (2 * A));
  }
  const nrm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** Šakotas lapuotis. o: seed, H (aukštis), th (lajos pradžia), r0 (kamieno spindulys), cy, R, RY (laja – elipsoidas), e0/e1 (pirminių šakų pakilimas
   *  apačioje / viršuje, rad), tw (antrinių šakų skaičius), cs (klasterio kortelės pusė, m), droop (beržo nusvirimas), lean. Klasterių ≈ n. */
  function branchGeo(key, n, o) {
    const k = 'bt' + key + n; if (GEO[k]) return GEO[k];
    const G = new Geo(), r = rng(o.seed + n * 7), cl = [];
    const tw = o.tw || 2, nb = Math.max(4, Math.round(n / (tw + 1.4))), lean = o.lean || 0.15;
    const top = [lean * 0.6, o.H * 0.97, lean * 0.3];
    // kamienas: dvi atkarpos (lajos pradžia, viršūnė), lengvas pasvirimas
    const mid = [lean * 0.35, o.th, lean * 0.15];
    tube(G, [0, 0, 0], mid, o.r0, o.r0 * 0.72, 8); tube(G, mid, top, o.r0 * 0.72, o.r0 * 0.12, 7);
    const onTrunk = (y) => { if (y <= o.th) { const t = y / o.th; return [mid[0] * t, y, mid[2] * t]; } const t = (y - o.th) / (top[1] - o.th); return [mid[0] + (top[0] - mid[0]) * t, y, mid[2] + (top[2] - mid[2]) * t]; };
    const cluster = (c, d, sz, depth) => {
      const cn = nrm3([c[0] / o.R, (c[1] - o.cy) / o.RY + 0.35, c[2] / o.R]);
      cl.push({ c, d: nrm3([d[0] * 0.6 + cn[0] * 0.4, d[1] * 0.6 + cn[1] * 0.4 + (o.droop ? -o.droop * 0.5 : 0.1), d[2] * 0.6 + cn[2] * 0.4]), sz, cn, depth });
    };
    for (let i = 0; i < nb; i++) {
      const f = nb > 1 ? i / (nb - 1) : 0.5, y = o.th + (top[1] - o.th) * (0.05 + 0.82 * Math.pow(f, 0.85)) + (r() - 0.5) * 0.3;
      const az = i * 2.39996 + r() * 0.5, el = o.e0 + (o.e1 - o.e0) * f + (r() - 0.5) * 0.2;
      const p0 = onTrunk(Math.min(y, top[1] - 0.4)), d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
      const L = toShell(p0, d, o.cy, o.R, o.RY) * (0.82 + r() * 0.12), p1 = [p0[0] + d[0] * L, p0[1] + d[1] * L - (o.droop || 0) * L * 0.25, p0[2] + d[2] * L];
      const rb = o.r0 * (0.42 - 0.18 * f);
      tube(G, p0, p1, rb, rb * 0.22, 5);
      cluster(p1, d, o.cs * (1.05 + r() * 0.2), 0);
      for (let j = 0; j < tw; j++) {
        const t = 0.4 + (j + r() * 0.7) / (tw + 0.7) * 0.5, q0 = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t];
        const sd = j % 2 ? 1 : -1, side = nrm3(cross3(d, [0, 1, 0])), up = o.droop ? -o.droop * 0.6 : 0.45;
        const d2 = nrm3([d[0] * 0.55 + side[0] * sd * 0.7 + (r() - 0.5) * 0.3, d[1] * 0.55 + up + (r() - 0.5) * 0.2, d[2] * 0.55 + side[2] * sd * 0.7 + (r() - 0.5) * 0.3]);
        const L2 = Math.min(L * 0.6, toShell(q0, d2, o.cy, o.R, o.RY) * 0.9), q1 = [q0[0] + d2[0] * L2, q0[1] + d2[1] * L2, q0[2] + d2[2] * L2];
        tube(G, q0, q1, rb * 0.4, rb * 0.08, 4);
        cluster(q1, d2, o.cs * (0.9 + r() * 0.2), 0); cluster([q0[0] + (q1[0] - q0[0]) * 0.5, q0[1] + (q1[1] - q0[1]) * 0.5, q0[2] + (q1[2] - q0[2]) * 0.5], d2, o.cs * 0.75, 1);
      }
      // vidinis klasteris – laja ne tuščiavidurė
      if (r() < 0.6) cluster([p0[0] + (p1[0] - p0[0]) * 0.55, p0[1] + (p1[1] - p0[1]) * 0.55 + 0.2, p0[2] + (p1[2] - p0[2]) * 0.55], d, o.cs * 0.85, 1);
    }
    cluster([top[0], top[1] - 0.2, top[2]], [0, 1, 0], o.cs * 0.95, 0);
    // lapų kortelės: 3 klasteryje – dvi stačios išilgai šakelės (sukryžiuotos), viena beveik gulsčia
    cl.forEach((q, ci) => {
      const d = q.d, s1 = nrm3(cross3(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), s2 = nrm3(cross3(d, s1)), sz = q.sz;
      const rad = Math.min(1, Math.hypot(q.c[0] / o.R, (q.c[1] - o.cy) / o.RY, q.c[2] / o.R)), sh = (0.5 + 0.42 * rad + 0.12 * q.cn[1]) * (q.depth ? 0.82 : 1);
      const rot = ci * 1.7, ca = Math.cos(rot), sa = Math.sin(rot);
      const a1 = [s1[0] * ca + s2[0] * sa, s1[1] * ca + s2[1] * sa, s1[2] * ca + s2[2] * sa], a2 = cross3(d, a1);
      const c0 = [q.c[0] + d[0] * sz * 0.55, q.c[1] + d[1] * sz * 0.55, q.c[2] + d[2] * sz * 0.55];
      const ww = (0.3 + 0.7 * rad) * (q.depth ? 0.6 : 1); // vėjo svoris ir prašvietimas: išoriniai klasteriai – daugiau
      [[a1, d], [a2, d]].forEach(([A, B]) => G.card(c0[0], c0[1], c0[2], A[0] * sz, A[1] * sz, B[0] * sz, B[1] * sz, B[2] * sz, A[2] * sz, q.cn, ww, sh));
      const hz = nrm3([d[0], 0.25, d[2]]), hs = nrm3(cross3(hz, [0, 1, 0]));
      G.card(c0[0], c0[1] + 0.05, c0[2], hs[0] * sz * 0.9, hs[1] * sz * 0.9, hz[0] * sz * 0.9, hz[1] * sz * 0.9 - 0.12 * sz, hz[2] * sz * 0.9, hs[2] * sz * 0.9, [q.cn[0] * 0.5, 0.85, q.cn[2] * 0.5], ww, sh * 1.05);
    });
    return (GEO[k] = G.build());
  }
  /** Rūšys: geometrija, žievė, lapų tekstūra (medžiagos raktas), impostorius toli, ar numeta lapus. */
  const SP = {
    // klevas (raktas „azuolas“ – suderinamumui su sąrašais): plati apvali laja, 5 skiaučių lapai; aukštis ~8,4 m (kaip ankstesnis vainikas)
    azuolas: { geo: (n) => branchGeo('klevas', n, { seed: 31, H: 8.2, th: 2.9, r0: 0.24, cy: 5.3, R: 3.0, RY: 2.6, e0: 0.35, e1: 1.05, tw: 2, cs: 0.95 }), bark: '#5f5144', leaf: 'leafMaple', tex: () => twigTex('maple'), imp: 1, dec: true },
    // beržas: aukštas siauras, nusvirusios šakelės, smulkūs lapai, balta žievė
    berzas: { geo: (n) => branchGeo('berzas', n, { seed: 41, H: 9.6, th: 3.8, r0: 0.17, cy: 6.4, R: 1.9, RY: 3.1, e0: 0.55, e1: 1.2, tw: 3, cs: 0.78, droop: 0.55, lean: 0.25 }), bark: '#e9e6df', leaf: 'leafBirch', tex: () => twigTex('birch'), imp: 2, dec: true },
    obelis: { geo: (n) => branchGeo('obelis', n, { seed: 47, H: 4.4, th: 1.4, r0: 0.16, cy: 2.9, R: 2.5, RY: 1.55, e0: 0.3, e1: 0.9, tw: 2, cs: 0.78 }), bark: '#6a5848', leaf: 'leafApple', tex: () => twigTex('apple'), imp: 1, dec: true },
    egle: { geo: (n) => conifGeo(n), bark: '#5f5144', leaf: 'needle', tex: () => needleTex(), imp: 0 },
    pusis: { geo: (n) => pineGeo(n), bark: '#9a5a3a', leaf: 'pine', tex: () => pineTex(), imp: 3 },
    krumas: { geo: (n) => bushGeo(Math.round(n * 0.9)), leaf: 'leaf', tex: () => leafTex(), noBark: true, dec: true },
    gyvatvore: { geo: (n) => hedgeGeo(n), leaf: 'hedge', tex: () => leafTex('S'), noBark: true },
  };
  SP.klevas = SP.azuolas;
  const SP_NUM = { 1: 'azuolas', 0: 'egle', 2: 'krumas' };
  /** Rūšies geometrija (medžiams – dvi grupės: žievė / lapai) ir medžiagos. */
  function spGeo(sp, n) {
    const S = SP[sp], k = 'sp' + sp + n; if (GEO[k]) return GEO[k];
    const g0 = S.geo(n); if (S.noBark) return (GEO[k] = g0);
    const ib = g0.index.array, pw = g0.attributes.aw.array;
    let cut = 0; for (let i = 0; i < ib.length; i += 6) { if (pw[ib[i]] > 0) break; cut = i + 6; }
    const g = g0.clone(); g.clearGroups(); g.addGroup(0, cut, 0); g.addGroup(cut, ib.length - cut, 1);
    return (GEO[k] = g);
  }
  function spMat(sp, wind) { const S = SP[sp], f = foliageMat(S.leaf, S.tex(), wind); return S.noBark ? f : [barkMat(S.bark, sp), f]; }
  function impGeo(kind) {
    const k = 'i' + kind; if (GEO[k]) return GEO[k];
    const G = new Geo(), H = [10.6, 8.0, 9.2, 11.0][kind], W = [2.4, 3.2, 2.0, 2.6][kind];
    G.card(0, H / 2, 0, W, 0, 0, H / 2, 0, 0, [0, 0.3, 1], 0, 1); G.card(0, H / 2, 0, 0, 0, 0, H / 2, 0, W, [1, 0.3, 0], 0, 1);
    return (GEO[k] = G.build());
  }
  const merge = (a, b) => { // du indeksuoti tinklai → vienas (kamienas + lapai su ta pačia medžiaga netinka – skirtingos medžiagos per groups)
    const g = new T.BufferGeometry(), na = a.attributes.position.count;
    ['position', 'normal', 'uv', 'color'].forEach((n) => { const s = a.attributes[n].itemSize; const arr = new Float32Array((na + b.attributes[n].count) * s); arr.set(a.attributes[n].array); arr.set(b.attributes[n].array, na * s); g.setAttribute(n, new T.BufferAttribute(arr, s)); });
    const ia = a.index.array, ib = b.index.array, idx = new Uint32Array(ia.length + ib.length); idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + na;
    g.setIndex(new T.BufferAttribute(idx, 1)); g.addGroup(0, ia.length, 0); g.addGroup(ia.length, ib.length, 1);
    g.computeBoundingSphere(); return g;
  };

  /** Kamienas + lapai – viena geometrija su dviem grupėmis (žievė / lapai). kind: 1 lapuotis, 0 eglė. */
  function treeGeo(kind, n) {
    const k = 't' + kind + n; if (GEO[k]) return GEO[k];
    const leaves = kind ? decidGeo(n) : conifGeo(n), ib = leaves.index.array, pw = leaves.attributes.aw.array;
    let cut = 0; for (let i = 0; i < ib.length; i += 6) { if (pw[ib[i]] > 0) break; cut = i + 6; }
    const g = leaves.clone(); g.clearGroups(); g.addGroup(0, cut, 0); g.addGroup(cut, ib.length - cut, 1);
    return (GEO[k] = g);
  }
  /** Kitiems GRAFIKA-L failams (kaimynų sodai): list – { x, y, z (m), rot, s, k: 1 lapuotis / 0 eglė / 2 krūmas, c: T.Color }; grąžina InstancedMesh'us (nepridėtus). */
  function plant(view, list) {
    const lv = LVQ[view.gfxLevel] || LVQ.med, out = [], n = lv.cards, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(), ps = new T.Vector3();
    const LOWMAP = { berzas: 'azuolas', obelis: 'azuolas', pusis: 'egle' }; // Žema: mažiau rūšių – mažiau piešimo kvietimų
    const by = {}; list.forEach((t) => { let sp = SP[t.k] ? t.k : SP_NUM[t.k]; if (sp && view.gfxLevel === 'low' && LOWMAP[sp]) sp = LOWMAP[sp]; if (sp) (by[sp] = by[sp] || []).push(t); });
    Object.keys(by).forEach((sp) => {
      const L = by[sp], S = SP[sp];
      const im = new T.InstancedMesh(spGeo(sp, n), spMat(sp, lv.wind), L.length);
      L.forEach((t, i) => { q.setFromAxisAngle(up, t.rot || 0); sc.set(t.s * (t.sx || 1), t.s, t.s * (t.sz || 1)); ps.set(t.x, t.y, t.z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); im.setColorAt(i, t.c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = view.gfxLevel !== 'low' && sp !== 'krumas'; im.receiveShadow = true; im.frustumCulled = false;
      if (im.castShadow) im.customDepthMaterial = depthMat(S.tex());
      Object.assign(im.userData, { sharedGeo: true, stage: 'ground', part: 'gl-gardens', glL: 1, species: sp });
      out.push(im);
    });
    // kontaktinis AO po medžiais / krūmais
    if (N.GL.ao) { const sm = N.GL.ao.spots('radial', list.filter((t) => t.k !== 'gyvatvore').map((t) => ({ x: t.x, y: t.y, z: t.z, r: (t.k === 'krumas' || t.k === 2 ? 0.9 : 2.0) * t.s }))); if (sm) out.push(sm); }
    return out;
  }
  /** Šešėlio gylio medžiaga su alpha-test (lapų kortelių šešėliai – lapų forma, ne kvadratai). */
  function depthMat(map) {
    const k = 'depth' + map.uuid; if (MAT[k]) return MAT[k];
    const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: 0.42, side: T.DoubleSide });
    m.userData.cached = true; return (MAT[k] = m);
  }

  /* ---------- impostoriai iš tikro 3D medžio (render-to-texture, kartą rūšiai) ---------- */
  const RTI = {};
  function rttImp(view, sp) {
    if (RTI[sp]) return RTI[sp];
    const r = view.renderer; if (!r) return null;
    const S = SP[sp], geo = spGeo(sp, 40); geo.computeBoundingBox();
    const bb = geo.boundingBox, hw = Math.max(Math.abs(bb.min.x), bb.max.x, Math.abs(bb.min.z), bb.max.z) * 1.04, H = bb.max.y * 1.02;
    const fw = Math.max(hw * 2, H * 0.5), fh = fw * 2; // 1:2 kadras
    const lm = new T.MeshBasicMaterial({ map: S.tex(), alphaTest: 0.42, side: T.DoubleSide, vertexColors: true });
    const bm = new T.MeshBasicMaterial({ color: new T.Color(S.bark || '#5f5144').multiplyScalar(0.9), vertexColors: true });
    const sc = new T.Scene(), mesh = new T.Mesh(geo, S.noBark ? lm : [bm, lm]); sc.add(mesh); sc.userData.bePBR = true; // a-pbr.js: šiam vaizdui namo tekstūrų užbaigti nereikia (0,6 s)
    const cam = new T.OrthographicCamera(-fw / 2, fw / 2, fh, 0, -50, 50); cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0);
    const rt = new T.WebGLRenderTarget(256, 512, { depthBuffer: true });
    rt.texture.generateMipmaps = true; rt.texture.minFilter = T.LinearMipmapLinearFilter; rt.texture.magFilter = T.LinearFilter;
    const prevT = r.getRenderTarget(), prevC = r.getClearColor(new T.Color()), prevA = r.getClearAlpha(), prevTM = r.toneMapping;
    try { r.toneMapping = T.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(sc, cam); }
    finally { r.setRenderTarget(prevT); r.setClearColor(prevC, prevA); r.toneMapping = prevTM; lm.dispose(); bm.dispose(); }
    // dvi sukryžiuotos kortelės, kadro dydžio
    const G = new Geo();
    G.card(0, fh / 2, 0, fw / 2, 0, 0, fh / 2, 0, 0, [0, 0.35, 1], 0, 1); G.card(0, fh / 2, 0, 0, 0, 0, fh / 2, 0, fw / 2, [1, 0.35, 0], 0, 1);
    return (RTI[sp] = { tex: rt.texture, geo: G.build(), rt });
  }

  /* ---------- miško pakeitimas ---------- */
  function collect(view) {
    const out = [], old = view.root.children.filter((o) => o.isInstancedMesh && o.userData.part === 'env-forest' && !o.userData.glL);
    const m4 = new T.Matrix4(), ps = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(), col = new T.Color();
    old.forEach((im) => {
      if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
      const conif = im.geometry.boundingBox.max.y > 8.3;
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); m4.decompose(ps, q, sc); if (im.instanceColor) im.getColorAt(i, col); else col.set('#5e8a3e'); const h = Math.abs(Math.sin(ps.x * 12.9898 + ps.z * 78.233) * 43758.5453) % 1;
        const sp = conif ? (h < 0.35 ? 'pusis' : 'egle') : (h < 0.28 ? 'berzas' : 'azuolas');
        const c = col.clone().multiplyScalar(conif ? 1.6 : 1.1); if (sp === 'berzas') c.set('#86a84f').offsetHSL((h - 0.5) * 0.1, 0, 0); if (sp === 'pusis') c.set('#557a4e').offsetHSL(0, 0, (h - 0.5) * 0.1); if (sp === 'azuolas' && h > 0.8) c.set('#7f9a3e'); // klevas – gelsvesnis
        out.push({ p: ps.clone(), q: q.clone(), s: sc.clone(), c, k: conif ? 0 : 1, sp, imp: SP[sp].imp }); }
    });
    return { old, trees: out };
  }
  function build(view) {
    view._glTrees && view._glTrees.forEach((o) => { view.root.remove(o); o.geometry && !o.userData.sharedGeo && o.geometry.dispose(); });
    view._glTrees = [];
    if (N.GL_MEDZIAI_OFF) return;
    const { old, trees } = collect(view);
    if (!trees.length && !view._glTreeData) return;
    if (trees.length) { old.forEach((o) => { view.root.remove(o); o.geometry.dispose(); o.dispose && o.dispose(); }); view._glTreeData = trees; }
    const data = view._glTreeData; if (!data || !data.length) return;
    const lv = LVQ[view.gfxLevel] || LVQ.med;
    // centras: sklypo vidurys (kamera beveik visada prie namo)
    const S = N.Terrain && N.Terrain.siteOf ? N.Terrain.siteOf(view.p) : null;
    const cx = S ? (S.x + S.w / 2) / 100 : 0, cz = S ? (S.y + S.d / 2) / 100 : 0;
    const groups = { near: {}, mid: {}, far: {}, b: [] }, r = rng(data.length * 13 + 5);
    data.forEach((t) => {
      const dd = Math.hypot(t.p.x - cx, t.p.z - cz), near = dd < lv.near, mid = !near && dd < lv.near * (lv.mid || 1); // vidutinis LOD išjungtas (kvietimų biudžetas), paliekamas parametras
      const fsp = view.gfxLevel === 'low' ? ({ berzas: 'azuolas', obelis: 'azuolas', pusis: 'egle' }[t.sp] || t.sp) : t.sp; // Žema: 2 impostorių rūšys
      if (near) (groups.near[t.sp] = groups.near[t.sp] || []).push(t); else if (mid) (groups.mid[t.sp] = groups.mid[t.sp] || []).push(t); else (groups.far[fsp] = groups.far[fsp] || []).push(t);
      if (near && r() < lv.bush) for (let j = 0, nb = 1 + Math.floor(r() * 2); j < nb; j++) {
        const a = r() * 6.28, d = 2.5 + r() * 3.5;
        groups.b.push({ p: new T.Vector3(t.p.x + Math.cos(a) * d, t.p.y + 0.02, t.p.z + Math.sin(a) * d), q: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), r() * 6.28), s: new T.Vector3(1, 1, 1).multiplyScalar(0.7 + r() * 0.9), c: new T.Color('#6c8f45').offsetHSL((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.1), k: 2 });
      }
    });
    const mk = (list, geo, mats, part, shared) => {
      if (!list.length) return;
      const im = new T.InstancedMesh(geo, mats, list.length), m4 = new T.Matrix4();
      list.forEach((t, i) => { m4.compose(t.p, t.q, t.s); im.setMatrixAt(i, m4); im.setColorAt(i, t.c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = false; im.receiveShadow = view.gfxLevel !== 'low'; im.frustumCulled = false;
      Object.assign(im.userData, { disposable: false, sharedGeo: shared, stage: 'ground', part: 'env-forest', glL: part });
      view.root.add(im); view._glTrees.push(im);
    };
    const n = lv.cards, wind = lv.wind;
    Object.keys(groups.near).forEach((sp) => { mk(groups.near[sp], spGeo(sp, n), spMat(sp, wind), 'gl-forest-near', true); const last = view._glTrees[view._glTrees.length - 1]; if (last) last.userData.species = sp; });
    // vidutinis LOD: tas pats medis, perpus mažiau kortelių, be vėjo
    Object.keys(groups.mid).forEach((sp) => { mk(groups.mid[sp], spGeo(sp, SP[sp].imp === 0 || SP[sp].imp === 3 ? Math.max(12, Math.round(n / 2)) : Math.max(6, Math.round(n / 3))), spMat(sp, false), 'gl-forest-mid', true); const last = view._glTrees[view._glTrees.length - 1]; if (last) last.userData.species = sp; });
    // toli – impostorius iš tikro medžio (render-to-texture); jei nepavyko – pieštas
    Object.keys(groups.far).forEach((sp) => {
      let ri = null; try { ri = rttImp(view, sp); } catch (e) { ri = null; }
      const L = groups.far[sp].map((t) => Object.assign({}, t, { c: t.c.clone().lerp(new T.Color(1, 1, 1), 0.35) }));
      if (ri) mk(L, ri.geo, foliageMat('impR' + sp, ri.tex, false), 'gl-forest-far', true);
      else mk(groups.far[sp], impGeo(SP[sp].imp), foliageMat('imp' + SP[sp].imp, impTex(SP[sp].imp), false), 'gl-forest-far', true);
    });
    mk(groups.b, spGeo('krumas', n), spMat('krumas', wind), 'gl-bushes', true);
    if (N.GL.ao) { const near = Object.values(groups.near).flat(); const sm = N.GL.ao.spots('radial', near.map((t) => ({ x: t.p.x, y: t.p.y + 0.1, z: t.p.z, r: 2.2 * t.s.x })).concat(groups.b.map((t) => ({ x: t.p.x, y: t.p.y, z: t.p.z, r: 0.9 * t.s.x })))); if (sm) { view.root.add(sm); view._glTrees.push(sm); } }
    if (N.GL.season) N.GL.season(view);
    const cnt = (o) => Object.values(o).reduce((a2, l) => a2 + l.length, 0);
    view._glForest = { near: cnt(groups.near), mid: cnt(groups.mid), far: cnt(groups.far), bushes: groups.b.length, cards: n, species: Object.keys(groups.near).concat(Object.keys(groups.mid).map((k2) => 'mid-' + k2), Object.keys(groups.far).map((k2) => 'imp-' + k2)) };
  }
  /* ---------- sklypo krūmai (katalogo 'bush' – briaunoti rutuliai) → lapų kortelių krūmai ----------
     Originalai (I / d-furn) lieka scenoje pasirinkimui (spindulys visible netikrina), bet nepiešiami; dydis – iš jų ribinės dėžės. */
  function replaceBushes(view) {
    (view._glBushes || []).forEach((o) => { view.root.remove(o); if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    (view._glBushSrc || []).forEach((o) => { delete o.userData.glBushRep; o.visible = o.userData.viewVis !== false; });
    view._glBushes = []; view._glBushSrc = [];
    const p = view.p; if (N.GL_MEDZIAI_OFF || !p || !p.items) return;
    const ids = new Set(p.items.filter((i) => i.cat === 'bush' || i.cat === 'plant' || /krum|krūm|shrub/i.test(i.model || '')).map((i) => String(i.id)));
    const per = new Map(); view.root.updateMatrixWorld(true);
    view.root.children.forEach((o) => {
      const u = o.userData || {}; if (!o.isMesh || !(u.instIds || []).length) return;
      const mine = u.instIds.map(String).filter((id) => ids.has(id)); if (!mine.length || mine.length !== u.instIds.length) return;
      const mc = o.material && o.material.color, green = mc && mc.g > mc.r * 1.15 && mc.g > mc.b * 1.15;
      if (!(o.material && ((o.material.userData && o.material.userData.leaf) || green))) return; // tik lapija (vazonas, kamienas lieka)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const gb = o.geometry.boundingBox, im = new T.Matrix4();
      u.instIds.map(String).forEach((id, k) => {
        if (!per.has(id)) per.set(id, { box: new T.Box3(), src: [], col: null });
        const e = per.get(id);
        if (o.isInstancedMesh) { o.getMatrixAt(k, im); im.premultiply(o.matrixWorld); } else im.copy(o.matrixWorld);
        e.box.union(gb.clone().applyMatrix4(im)); // tik šios kopijos dėžė
        if (!e.src.includes(o)) e.src.push(o);
        if (!e.col && o.material && o.material.color) e.col = o.material.color.clone();
      });
    });
    // Aplinkos vazonai prie durų (i-sklypas.js „det-pot“): žalia lapija – kiekvienas tinklas atskirai
    view.root.children.forEach((o, k) => {
      const u = o.userData || {}, mc = o.material && !Array.isArray(o.material) && o.material.color;
      if (!o.isMesh || u.part !== 'det-pot' || !mc || !(mc.g > mc.r * 1.15 && mc.g > mc.b * 1.15)) return;
      const id = 'det-pot:' + k, e = { box: new T.Box3().setFromObject(o), src: [o], col: mc.clone() };
      per.set(id, e);
    });
    // katalogo medžiai (d-furn „tree“ – briaunoti lapų kamuoliai): visas daiktas (kamienas + laja) pakeičiamas šakotu medžiu, dydis – iš ribinės dėžės
    const TSP = { tree: 'azuolas', 'tree-small': 'obelis', birch: 'berzas', pine: 'pusis', conifer: 'egle' };
    const TCOL = { azuolas: '#6f9a45', obelis: '#7aa24c', berzas: '#8fb257', pusis: '#5c814f', egle: '#4f7a4c' };
    const tIt = new Map(p.items.filter((i) => TSP[i.cat] || /^(tree|birch|pine|conifer)$/.test(i.model || '')).map((i) => [String(i.id), i]));
    const tper = new Map();
    if (tIt.size) view.root.children.forEach((o) => {
      const u = o.userData || {}; if (!o.isMesh || !(u.instIds || []).length) return;
      const ii = u.instIds.map(String); if (!ii.every((id) => tIt.has(id))) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const im = new T.Matrix4();
      ii.forEach((id, k) => { if (!tper.has(id)) tper.set(id, { box: new T.Box3(), src: [] }); const e = tper.get(id); if (o.isInstancedMesh) { o.getMatrixAt(k, im); im.premultiply(o.matrixWorld); } else im.copy(o.matrixWorld); e.box.union(o.geometry.boundingBox.clone().applyMatrix4(im)); if (!e.src.includes(o)) e.src.push(o); });
    });
    const tlist = [], nC = (LVQ[view.gfxLevel] || LVQ.med).cards;
    tper.forEach((e, id) => {
      if (e.box.isEmpty()) return;
      const it = tIt.get(id), sp0 = TSP[it.cat] || (it.model === 'birch' ? 'berzas' : it.model === 'pine' ? 'pusis' : it.model === 'conifer' ? 'egle' : 'azuolas');
      const sp = view.gfxLevel === 'low' ? ({ berzas: 'azuolas', obelis: 'azuolas', pusis: 'egle' }[sp0] || sp0) : sp0;
      const gb = spGeo(sp, nC).boundingBox || (spGeo(sp, nC).computeBoundingBox(), spGeo(sp, nC).boundingBox);
      const sz = e.box.getSize(new T.Vector3()), c = e.box.getCenter(new T.Vector3());
      const sy = sz.y / Math.max(1, gb.max.y), gw = Math.max(gb.max.x - gb.min.x, gb.max.z - gb.min.z) || 1, sxz = N.clamp((Math.max(sz.x, sz.z) / gw) / sy, 0.7, 1.5);
      const h = Math.abs(Math.sin(c.x * 12.9898 + c.z * 78.233) * 43758.5453) % 1;
      tlist.push({ x: c.x, y: e.box.min.y, z: c.z, rot: h * 6.28, s: sy, sx: sxz, sz: sxz, k: sp, c: new T.Color(TCOL[sp] || '#6f9a45').offsetHSL((h - 0.5) * 0.04, 0, (h - 0.5) * 0.08) });
      e.src.forEach((o) => { o.userData.glBushRep = true; o.visible = false; view._glBushSrc.push(o); });
    });
    if (tlist.length) plant(view, tlist).forEach((m) => { Object.assign(m.userData, { part: 'gl-bush', stage: 'landscape', glTree: 1 }); view.root.add(m); view._glBushes.push(m); });
    const list = [], lv = view.gfxLevel;
    per.forEach((e) => {
      if (e.box.isEmpty()) return;
      const sz = e.box.getSize(new T.Vector3()), c = e.box.getCenter(new T.Vector3());
      const r = Math.max(0.2, Math.max(sz.x, sz.z) / 2), sc = r / 0.95, sy = Math.max(0.3, sz.y / 1.1) / sc;
      list.push({ x: c.x, y: e.box.min.y, z: c.z, rot: (c.x * 7.1 + c.z * 3.3) % 6.28, s: sc, sy, k: 'krumas', c: (e.col || new T.Color('#5f8a3f')).clone().multiplyScalar(1.15) });
      e.src.forEach((o) => { o.userData.glBushRep = true; o.visible = false; view._glBushSrc.push(o); });
    });
    view._glTreeItems = tlist.length;
    if (!list.length) return;
    plant(view, list).forEach((m) => {
      if (m.isInstancedMesh && m.userData.species === 'krumas') { const m4 = new T.Matrix4(), q = new T.Quaternion(), ps = new T.Vector3(), sc2 = new T.Vector3(); list.forEach((t, i) => { m.getMatrixAt(i, m4); m4.decompose(ps, q, sc2); sc2.y *= t.sy; m4.compose(ps, q, sc2); m.setMatrixAt(i, m4); }); m.instanceMatrix.needsUpdate = true; }
      Object.assign(m.userData, { part: 'gl-bush', stage: 'landscape' }); view.root.add(m); view._glBushes.push(m);
    });
    view._glBushInfo = { bushes: list.length, lv };
  }
  /* ---------- horizontas: miško siena (2 žiedai, viena geometrija, 1 piešimo kvietimas) – tarp miško juostos ir Aplinkos kalvų ---------- */
  let HT = null;
  function treelineTex() {
    if (HT) return HT;
    const W = 1024, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), r = rng(101);
    const draw = (x, base, h, conif, sh) => {
      const col = (k) => `rgb(${Math.round(sh * 0.42 * k)},${Math.round(sh * 0.62 * k)},${Math.round(sh * 0.45 * k)})`;
      if (conif) { for (let t = 0; t < 7; t++) { const f = t / 7, y = base - h * (0.12 + f * 0.86), w = h * 0.2 * (1 - f * 0.8); g.fillStyle = col(0.85 + f * 0.35); g.beginPath(); g.moveTo(x, y - h * 0.16); g.lineTo(x + w, y + h * 0.05); g.lineTo(x - w, y + h * 0.05); g.closePath(); g.fill(); } }
      else { for (let t = 0; t < 9; t++) { const a = r() * 6.283, rr = Math.sqrt(r()) * h * 0.26; g.fillStyle = col(0.85 + 0.35 * (1 - (Math.sin(a) * rr / (h * 0.26) + 1) / 2)); g.beginPath(); g.arc(x + Math.cos(a) * rr, base - h * 0.58 + Math.sin(a) * rr * 0.8, h * (0.12 + r() * 0.1), 0, 6.283); g.fill(); } }
    };
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 140; i++) {
      const x = r() * W, h = H * (0.45 + r() * 0.5) * (pass === 2 ? 0.85 : 1), conif = r() < 0.55, sh = 150 + r() * 70 - pass * 18;
      [x, x - W, x + W].forEach((xx) => draw(xx, H, h, conif, sh));
    }
    g.fillStyle = 'rgb(46,62,44)'; g.fillRect(0, H - 14, W, 14); // pagrindas – be tarpų
    HT = new T.CanvasTexture(cv); HT.colorSpace = T.SRGBColorSpace; HT.wrapS = T.RepeatWrapping; HT.anisotropy = 4;
    return HT;
  }
  let HM = null;
  function buildHorizon(view) {
    if (view._glHor) { view.root.remove(view._glHor); view._glHor.geometry.dispose(); view._glHor = null; }
    const p = view.p; if (N.GL_MEDZIAI_OFF || !p || !N.Terrain || !N.Terrain.siteOf) return;
    const S = N.Terrain.siteOf(p), cx = S.x + S.w / 2, cy = S.y + S.d / 2, half = Math.max(S.w, S.d) / 2;
    const pos = [], uv = [], nor = [], idx = [], SEG = 144;
    [[half + 22000, 17, 0], [half + 25500, 24, 0.37]].forEach(([R, Hm, uo]) => {
      const o = pos.length / 3, rep = Math.round((2 * Math.PI * R / 100) / 34);
      for (let k = 0; k <= SEG; k++) {
        const a = (k / SEG) * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, gy = ((N.Terrain.ground(p, x, y) || 0) / 100) - 0.4;
        const u = (k / SEG) * rep + uo;
        pos.push(x / 100, gy, y / 100, x / 100, gy + Hm, y / 100); uv.push(u, 0, u, 1);
        nor.push(-Math.cos(a), 0.25, -Math.sin(a), -Math.cos(a), 0.25, -Math.sin(a));
      }
      for (let k = 0; k < SEG; k++) { const b = o + k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
    HM = HM || Object.assign(new T.MeshLambertMaterial({ map: treelineTex(), alphaTest: 0.5, side: T.DoubleSide }), { userData: { cached: true } });
    const m = new T.Mesh(g, HM); m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.frustumCulled = false;
    Object.assign(m.userData, { stage: 'ground', part: 'gl-horizon', glL: 1, noPick: true });
    view.root.add(m); view._glHor = m;
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    this._glHor = null; try { buildHorizon(this); } catch (e) { console.error('GRAFIKA-L horizontas', e); }
    this._glBushes = []; this._glBushSrc = [];
    try { replaceBushes(this); } catch (e) { console.error('GRAFIKA-L krūmai', e); }
    this._glTreeData = null;
    try { build(this); } catch (e) { console.error('GRAFIKA-L medžiai', e); }
    return r;
  };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) {
    const prev = this.gfxLevel, r = al0.apply(this, arguments);
    try { if (prev && prev !== lv && this.root && this._glTreeData) build(this); if (prev && prev !== lv && this.root) replaceBushes(this); } catch (e) { console.error('GRAFIKA-L medžiai', e); }
    return r;
  };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view, now) => {
    U.uT.value = now / 1000;
    if (view._glBushSrc && view._glBushSrc.length) { const vis = view._glBushSrc.some((o) => o.userData.viewVis !== false); view._glBushSrc.forEach((o) => { o.visible = false; }); (view._glBushes || []).forEach((m) => { m.visible = vis; }); }
    if (view.sunDir) SUN.uSunDir.value.copy(view.sunDir);
    if (view.sun) SUN.uSunCol.value.copy(view.sun.color).multiplyScalar(Math.min(1.2, (view.sun.intensity || 0) / 2.4));
  });
  /** Sezonas (kaip i-site.js setTime: p.site.time.season): pavasaris – šviesesni, ruduo – gelsvi / rusvi lapai, žiemą lapuočiai be lapų (lieka kamienas ir šakos). */
  const SEAS = { spring: '#e6ffd0', summer: '#ffffff', autumn: '#f0a248', winter: '#ffffff' };
  function season(s) {
    Object.keys(MAT).forEach((k) => {
      const m = MAT[k]; if (!m || !m.color) return;
      if (k.startsWith('leaf') || k.startsWith('imp1') || k.startsWith('imp2') || /^impR(azuolas|berzas|obelis|krumas)/.test(k)) {
        if (s === 'autumn') m.color.setRGB(3.6, 1.15, 0.25, T.LinearSRGBColorSpace); else m.color.set(SEAS[s] || "#ffffff"); // ruduo: žalia × (3,6; 1,15; 0,25) → oranžinė / gelsva
        m.visible = !(s === 'winter' && k.startsWith('leaf'));
      }
      if ((k.startsWith('imp1') || k.startsWith('imp2')) && s === 'winter') m.color.set('#9a8c7c');
    });
  }
  if (N.Site3D && N.Site3D.setTime) { const st0 = N.Site3D.setTime; N.Site3D.setTime = function (view) { const r = st0.apply(this, arguments); try { if (view) replaceBushes(view); } catch (e) { console.error('GRAFIKA-L krūmai', e); } return r; }; }
  N.GL.trees = { build, plant, LVQ, season, SP, replaceBushes, SUN };
})();
