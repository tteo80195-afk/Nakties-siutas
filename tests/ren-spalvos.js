// REN-01 / REN-02: spalvų valdymas (katalogo spalva neutralioje 6500 K šviesoje ΔE2000 ≤ 5), tekstūrų spalvų erdvės,
// EV valdymas ir trys tonų atvaizdavimo režimai (Neutral numatytasis, AgX, ACES) – be šešėliuoklių klaidų.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : p.endsWith('.hdr') ? 'application/octet-stream' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && /Shader|WebGL/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await pg.goto('http://localhost:' + srv.address().port + '/test3d.html?t=seimos-100');
  await pg.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const res = await pg.evaluate(async () => {
    const T = THREE, v = window.V, r = v.renderer;
    // CIEDE2000
    const lab = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
      const X = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047, Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], Z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883;
      const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
      return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
    };
    const de2000 = (a, b) => {
      const [L1, a1, b1] = a, [L2, a2, b2] = b, d = Math.PI / 180;
      const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Math.pow(Cm, 7) / (Math.pow(Cm, 7) + Math.pow(25, 7))));
      const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
      const h = (x, y) => { const t = Math.atan2(y, x) / d; return t < 0 ? t + 360 : t; };
      const h1p = h(a1p, b1), h2p = h(a2p, b2), dL = L2 - L1, dC = C2p - C1p;
      let dh = h2p - h1p; if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
      const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * d), Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
      let hm = h1p + h2p; if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360; hm /= 2; }
      const Tt = 1 - 0.17 * Math.cos((hm - 30) * d) + 0.24 * Math.cos(2 * hm * d) + 0.32 * Math.cos((3 * hm + 6) * d) - 0.2 * Math.cos((4 * hm - 63) * d);
      const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * Tt;
      const RT = -2 * Math.sqrt(Math.pow(Cmp, 7) / (Math.pow(Cmp, 7) + Math.pow(25, 7))) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * d);
      return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
    };
    // neutralus režimas (Khronos „baltoji krosnis“): tolygi balta (D65 = 6500 K) aplinka, šviesumas 1 →
    // difuzinė spinduliuotė = albedo, plius ~0,04 dielektriko atspindys, kurį Neutral ir kompensuoja
    const pm = new T.PMREMGenerator(r), ws = new T.Scene(); ws.background = new T.Color(1, 1, 1);
    const env = pm.fromScene(ws, 0).texture;
    const sw = (hex, mode) => {
      const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 10);
      cam.position.set(0, 0, 3); cam.lookAt(0, 0, 0);
      const m = new T.MeshStandardMaterial({ color: hex, roughness: 0.6, metalness: 0 });
      sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m));
      sc.environment = env;
      const rt = new T.WebGLRenderTarget(16, 16);
      const tm0 = r.toneMapping, ex0 = r.toneMappingExposure;
      // atvaizduojame į ekraną (sRGB išvestis + tonų atvaizdavimas taikomi tik ekranui) ir nuskaitome centrą
      const sz = r.getSize(new T.Vector2());
      r.toneMapping = { neutral: T.CustomToneMapping, agx: T.ReinhardToneMapping, aces: T.ACESFilmicToneMapping }[mode];
      r.toneMappingExposure = 1;
      r.setRenderTarget(null); r.render(sc, cam);
      const gl = r.getContext(), px = new Uint8Array(4);
      gl.readPixels(Math.floor(r.domElement.width / 2), Math.floor(r.domElement.height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      r.toneMapping = tm0; r.toneMappingExposure = ex0; rt.dispose(); m.dispose();
      const got = '#' + [px[0], px[1], px[2]].map((x) => x.toString(16).padStart(2, '0')).join('');
      return { got, de: +de2000(lab(hex), lab(got)).toFixed(2) };
    };
    const out = { swatches: {} };
    for (const hex of ['#C8A97E', '#8B5A3C', '#E8E4DA', '#4A5D6A', '#B23A2E']) out.swatches[hex] = { neutral: sw(hex, 'neutral'), agx: sw(hex, 'agx'), aces: sw(hex, 'aces') };
    out.defaultMode = v.getTone().mode;
    out.defaultTM = r.toneMapping === T.CustomToneMapping;
    // EV: +1 – dvigubai šviesiau
    const e0 = r.toneMappingExposure; v.setTone(null, 1); const e1 = r.toneMappingExposure; v.setTone(null, 0);
    out.evRatio = +(e1 / e0).toFixed(3);
    // visi trys režimai – tikroje scenoje be klaidų
    for (const m of ['agx', 'aces', 'neutral']) { v.setTone(m); v.dirty = true; await new Promise((z) => setTimeout(z, 600)); }
    // tekstūrų spalvų erdvės
    let bad = [];
    v.scene.traverse((o) => { if (!o.material) return; [].concat(o.material).forEach((mm) => {
      if (mm.map && mm.map.colorSpace !== T.SRGBColorSpace && !mm.map.isRenderTargetTexture && !mm.map.isDataTexture) bad.push('map ' + (mm.name || mm.type));
      for (const k of ['normalMap', 'roughnessMap', 'aoMap', 'metalnessMap']) if (mm[k] && mm[k].colorSpace === T.SRGBColorSpace) bad.push(k + ' ' + (mm.name || mm.type));
    }); });
    out.colorSpaceBad = [...new Set(bad)].slice(0, 5);
    out.output = r.outputColorSpace;
    v.setTone('neutral', 0);
    return out;
  });
  // REN-02: režimo keitimas be perrenderinimo – paskutinis vaizdas (greitas ir kelio sekimo) perskaičiuojamas tik baigiamuoju apdorojimu
  const rt = await pg.evaluate(async () => {
    const v = window.V;
    const px = (url) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 36); ok(x.getImageData(0, 0, 64, 36).data); }; im.src = url; });
    const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length / 4) / 3; };
    const out = {};
    for (const kind of ['fast', 'pt']) {
      const url0 = kind === 'fast' ? await v.renderPhoto({ w: 320, h: 180, frames: 4 }) : await v.renderPathTraced({ w: 192, h: 108, maxSamples: 2, maxSeconds: 120, hdri: false });
      const ms0 = v.lastRenderMs;
      let calls = 0; const o1 = v.renderPhoto, o2 = v.renderPathTraced; v.renderPhoto = v.renderPathTraced = () => { calls++; };
      const t0 = performance.now();
      const same = v.retone({ mode: 'neutral', ev: 0 }), agx = v.retone({ mode: 'agx' }), aces = v.retone({ mode: 'aces' }), ev1 = v.retone({ mode: 'neutral', ev: 1 });
      const ms = (performance.now() - t0) / 4;
      v.renderPhoto = o1; v.renderPathTraced = o2;
      const [p0, pS, pA, pC, pE] = await Promise.all([url0, same, agx, aces, ev1].map(px));
      const lum = (p) => { let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; return s / p.length; };
      out[kind] = { same: +diff(p0, pS).toFixed(2), agx: +diff(p0, pA).toFixed(1), aces: +diff(p0, pC).toFixed(1), evBrighter: lum(pE) > lum(pS) * 1.15, ms: Math.round(ms), renderMs: Math.round(ms0), calls };
    }
    v.dropPhotoHdr();
    return out;
  });
  const fails = [];
  for (const [hex, m] of Object.entries(res.swatches)) if (!(m.neutral.de <= 5)) fails.push(`${hex}: Neutral ΔE2000 ${m.neutral.de} (gauta ${m.neutral.got})`);
  if (res.defaultMode !== 'neutral' || !res.defaultTM) fails.push('numatytasis režimas ne Neutral');
  if (Math.abs(res.evRatio - 2) > 0.01) fails.push('EV +1 ≠ ×2 (' + res.evRatio + ')');
  if (res.colorSpaceBad.length) fails.push('spalvų erdvės: ' + res.colorSpaceBad.join(', '));
  if (res.output !== 'srgb') fails.push('išvestis ne sRGB');
  for (const [k, x] of Object.entries(rt)) {
    if (x.calls) fails.push(`${k}: retone perrenderino`);
    if (!(x.same <= 2)) fails.push(`${k}: tas pats režimas skiriasi ${x.same}`);
    if (!(x.agx >= 2 && x.aces >= 2)) fails.push(`${k}: AgX / ACES nepakeitė vaizdo (${x.agx}, ${x.aces})`);
    if (!x.evBrighter) fails.push(`${k}: EV +1 nešviesesnis`);
    if (!(x.ms < x.renderMs)) fails.push(`${k}: retone ${x.ms} ms ne greitesnis už renderį ${x.renderMs} ms`);
  }
  if (errs.length) fails.push(...errs.slice(0, 3));
  const rtt = Object.entries(rt).map(([k, x]) => `${k}: retone ${x.ms} ms vs renderis ${x.renderMs} ms, Δ(tas pats) ${x.same}, Δ AgX ${x.agx}, Δ ACES ${x.aces}`).join(' · ');
  const tbl = Object.entries(res.swatches).map(([h, m]) => `${h}: Neutral ${m.neutral.de}, AgX ${m.agx.de}, ACES ${m.aces.de}`).join(' · ');
  console.log(fails.length ? 'REN-01/02 NEPAVYKO: ' + fails.join('; ') + ' | ' + tbl : 'REN-01/02 OK – ΔE2000 ' + tbl + ' · EV+1 ×' + res.evRatio + ' · 3 režimai be klaidų · be perrenderinimo – ' + rtt);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
