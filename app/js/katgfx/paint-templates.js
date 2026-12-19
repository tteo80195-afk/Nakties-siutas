/* KatGfx generatoriai: dažai (spalvų kortelė + kambario kampo peržiūra dienos / vakaro šviesoje), santechnika, durys, baldai,
   tekstilė, dekoras ir sodas. Viskas procedūriškai iš prekės parametrų (sub, pavadinimas, matmenys mm, spalva, medžiaga).
   Miniatiūros – vektorinis 2D piešimas (be getImageData), tekstūros – mažos plytelės talpykloje (pattern).
   Atsitiktinumas – tik per R.rng (pradedamas nuo prekės ID), todėl tas pats ID → tas pats vaizdas. */
(function () {
  const N = window.N, K = N.KatGfx;

  /* ================= Bendri įrankiai ================= */
  const TXT = new WeakMap();
  const txt = (it) => { let t = TXT.get(it); if (t == null) { t = (it.sub + ' ' + it.name + ' ' + it.material).toLowerCase(); TXT.set(it, t); } return t; };
  const has = (it, re) => re.test(txt(it));
  const given = (it) => !!String(it.color || '').trim();
  const col = (it, def) => (given(it) ? it.hex : def);
  /** Numatytoji spalva: medinėms prekėms be spalvos – ąžuolo atspalvis. */
  const defc = (it, def) => (given(it) ? it.hex : K.R.matClass(it.material) === 'wood' ? '#b8925c' : def);
  const dv = (v, def) => (v > 0 ? v : def);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Saugūs lankai: spindulys niekada neigiamas / nulinis (kitaip IndexSizeError). */
  const ell = (ctx, x, y, rx, ry, rot, a0, a1, ccw) => ctx.ellipse(x, y, Math.max(0.5, rx || 0), Math.max(0.5, ry || 0), rot, a0, a1, ccw);
  const arc = (ctx, x, y, r, a0, a1, ccw) => ctx.arc(x, y, Math.max(0.5, r || 0), a0, a1, ccw);
  const rrect = (ctx, x, y, w, h, r) => K.R.rrect(ctx, x, y, Math.max(1, w || 0), Math.max(1, h || 0), Math.max(0, r || 0));
  const shadow = (ctx, cx, cy, rx, ry, a) => K.R.floorShadow(ctx, cx, cy, Math.max(0.5, rx || 0), Math.max(0.5, ry || 0), a);
  const rg = (ctx, x0, y0, r0, x1, y1, r1) => ctx.createRadialGradient(x0, y0, Math.max(0, r0 || 0), x1, y1, Math.max(0.5, r1 || 0));
  /** Matmenys: apvaliems daiktams („Ø800×25“) antrasis skaičius dažnai – gylis/storis, ne aukštis → abi ašys = skersmuo. */
  const dimsOf = (it) => { const d = it.dims || { w: 0, h: 0, d: 0 }; if (d.round && d.w > 0 && d.h > 0 && d.h < d.w * 0.5) return { w: d.w, h: d.w, d: d.d || d.h, round: true }; return d; };

  /** Mažos tekstūrų plytelės (pusiau permatomos juodos/baltos dėmės) – talpykla pagal raktą. */
  const PAT = {};
  const mkCanvas = (w, h) => { if (typeof document !== 'undefined') return Object.assign(document.createElement('canvas'), { width: w, height: h }); return new OffscreenCanvas(w, h); };
  const patSrc = (key) => {
    if (PAT[key]) return PAT[key];
    const n = key === 'weave' ? 8 : key === 'terry' ? 12 : 32, c = mkCanvas(n, n), x = c.getContext('2d'), r = K.rng('pat-' + key);
    if (key === 'weave') { // drobinis pynimas
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const on = (i + (j >> 1)) % 2; x.fillStyle = on ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.13)'; x.fillRect(i, j, 1, 1); }
    } else if (key === 'terry') { // kilpinis audinys
      for (let i = 0; i < n * n * 0.7; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(r() * n, r() * n, 0.8 + r(), 0, 6.3); x.fill(); }
    } else { // triukšmas (tinkas, oda, akmuo)
      const nz = K.R.noise2(K.hash(key) & 0xffff);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = K.R.fbm(nz, i / 6, j / 6, 3) - 0.5 + (r() - 0.5) * 0.5; x.fillStyle = v > 0 ? `rgba(255,255,255,${Math.min(0.5, v * 0.6)})` : `rgba(0,0,0,${Math.min(0.5, -v * 0.6)})`; x.fillRect(i, j, 1, 1); }
    }
    return (PAT[key] = c);
  };
  /** Užpildo dabartinį kelią tekstūra (po pagrindinės spalvos). */
  const texFill = (ctx, key, a) => { const p = ctx.createPattern(patSrc(key), 'repeat'); if (!p) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p; ctx.fill(); ctx.restore(); };
  const poly = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };

  /** Metalo paviršius pagal medžiagą / pavadinimą. */
  const metalOf = (it, def) => {
    const t = txt(it);
    if (/juod|black|matt?inė juod|grafit/.test(t)) return { base: '#2b2b2e', hi: '#5a5a60', lo: '#141416' };
    if (/chrom/.test(t)) return { base: '#bfc3c8', hi: '#ffffff', lo: '#6d7178' }; // chromuotas žalvaris – chromo spalvos
    if (/žalvar|brass|aukso|auksin|gold|bronz/.test(t)) return { base: '#b8924a', hi: '#f0d896', lo: '#7a5a22' };
    if (/vari|copper/.test(t)) return { base: '#b06f48', hi: '#eab08a', lo: '#6e3d22' };
    if (/nerūd|šlifuot|brushed|inox/.test(t)) return { base: '#a8abb0', hi: '#d9dbde', lo: '#75787d' };
    return def || { base: '#bfc3c8', hi: '#ffffff', lo: '#6d7178' }; // chromas
  };
  const metalGrad = (ctx, m, x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, m.lo); g.addColorStop(0.35, m.hi); g.addColorStop(0.55, m.base); g.addColorStop(1, m.lo); return g; };

  /** Fonas: studija + grindų linija. */
  const studio = (ctx, s, R) => R.studio(ctx, s);

  /** Įstrižinė (kabineto) projekcija: x – plotis, y – gylis (į galą), z – aukštis. Mastelis iš matmenų. */
  const OX = 0.42, OY = 0.26;
  const projFor = (s, W, Dd, H, margin = 0.78) => {
    const bw = W + Dd * OX, bh = H + Dd * OY, k = (s * margin) / Math.max(bw, bh, 1);
    const X0 = (s - bw * k) / 2, Y0 = Math.min(s * 0.93, (s + bh * k) / 2 + s * 0.03);
    const P = (x, y, z) => [X0 + (x + y * OX) * k, Y0 - (z + y * OY) * k];
    P.k = k; P.W = W; P.D = Dd; P.H = H; return P;
  };
  /** Medžiagos paviršiaus nustatymai baldams / lauko baldams. */
  const surf = (it, hex) => {
    const t = txt(it), m = K.R.matClass(it.material);
    if (/\boda\b|odinė|odos|leather|ekoda/.test(t)) return { hex, kind: 'leather' };
    if (/ratan|\bpint|wicker/.test(t)) return { hex, kind: 'rattan' };
    if (m === 'fabric' || /audin|bouclé|boucle/.test(t)) return { hex, kind: 'fabric' };
    if (m === 'wood') return { hex, kind: 'wood' };
    if (m === 'metal') return { hex, kind: 'metal' };
    if (m === 'glass') return { hex, kind: 'glass' };
    return { hex, kind: m === 'gloss' ? 'gloss' : 'matt' };
  };
  /** Dėžė įstrižinėje projekcijoje (priekis, viršus, dešinė pusė). */
  const box = (ctx, P, R, x, y, z, w, d, h, sf, opt = {}) => {
    if (w <= 0 || d <= 0 || h <= 0) return;
    const a = P(x, y, z), b = P(x + w, y, z), c = P(x + w, y, z + h), e = P(x, y, z + h), f = P(x, y + d, z + h), g = P(x + w, y + d, z + h), m = P(x + w, y + d, z);
    const hex = sf.hex, kind = sf.kind;
    ctx.save();
    if (kind === 'glass') ctx.globalAlpha = 0.45;
    // viršus
    poly(ctx, [e, c, g, f]); ctx.fillStyle = K.shade(hex, kind === 'metal' ? 0.25 : 0.14); ctx.fill();
    if (kind === 'fabric') texFill(ctx, 'weave', 0.5); else if (kind === 'rattan') texFill(ctx, 'weave', 0.9);
    // dešinė pusė
    poly(ctx, [b, m, g, c]); ctx.fillStyle = K.shade(hex, -0.24); ctx.fill();
    if (kind === 'fabric') texFill(ctx, 'weave', 0.4); else if (kind === 'rattan') texFill(ctx, 'weave', 0.9);
    // priekis
    poly(ctx, [a, b, c, e]);
    if (kind === 'wood' && !opt.noGrain && b[0] - a[0] > 3 && a[1] - e[1] > 3) { ctx.restore(); ctx.save(); R.wood(ctx, a[0], e[1], b[0] - a[0], a[1] - e[1], hex, R.rng, Math.max(0.4, P.k * 120)); poly(ctx, [a, b, c, e]); }
    else if (kind === 'metal') { ctx.fillStyle = metalGrad(ctx, opt.metal || { base: hex, hi: K.shade(hex, 0.5), lo: K.shade(hex, -0.4) }, a[0], 0, b[0], 0); ctx.fill(); }
    else if (kind === 'leather') { const gg = ctx.createLinearGradient(a[0], e[1], a[0] + (b[0] - a[0]) * 0.3, a[1]); gg.addColorStop(0, K.shade(hex, 0.22)); gg.addColorStop(0.4, hex); gg.addColorStop(1, K.shade(hex, -0.22)); ctx.fillStyle = gg; ctx.fill(); }
    else { ctx.fillStyle = R.litFill(ctx, hex, a[0], e[1], b[0] - a[0], a[1] - e[1], kind === 'gloss' ? 0.16 : 0.08); ctx.fill(); if (kind === 'fabric') texFill(ctx, 'weave', 0.45); else if (kind === 'rattan') texFill(ctx, 'weave', 0.9); }
    if (opt.edge !== false) { ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = Math.max(0.5, P.k * 6); poly(ctx, [a, b, m, g, f, e]); ctx.stroke(); }
    ctx.restore();
  };
  const shadowUnder = (ctx, P, R, a = 0.28) => { const c = P(P.W / 2, P.D / 2, 0), rx = (P.W + P.D * OX) * P.k * 0.62; shadow(ctx, c[0], c[1], rx, Math.max(3, rx * 0.22 + P.D * OY * P.k * 0.5), a); };
  const leg = (ctx, P, R, x, y, h, t, hex) => box(ctx, P, R, x, y, 0, t, t, h, { hex, kind: 'matt' }, { edge: false });

  /* ================= DAŽAI ================= */
  const GLOSS = [
    { re: /pusiau\s*blizg|semi-?gloss|pusblizg/, i: 2, t: 'Pusiau blizgūs' },
    { re: /pusiau\s*mat|satin|šilk|eggshell|pusmat/, i: 1, t: 'Pusiau matiniai' },
    { re: /visiškai\s*mat|giliai\s*mat|dead\s*mat/, i: 0, t: 'Visiškai matiniai' },
    { re: /blizg|gloss|lak/, i: 3, t: 'Blizgūs' },
  ];
  const glossOf = (it) => { const m = it.material + ' ' + it.name.toLowerCase(); for (const g of GLOSS) if (g.re.test(m)) return g; return { i: 0, t: 'Matiniai' }; };
  const codeOf = (it) => {
    const raw = String(it.color || '').trim(), m = raw.toUpperCase().match(/S?\s*\d{4}-(N|[RGBY](\d{2}[RGBY])?)/);
    if (m) return 'NCS S ' + m[0].replace(/^S?\s*/, '');
    return it.hex.toUpperCase();
  };
  const fitText = (ctx, t, maxW) => { if (ctx.measureText(t).width <= maxW) return t; let lo = 0, hi = t.length; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (ctx.measureText(t.slice(0, mid) + '…').width <= maxW) lo = mid; else hi = mid - 1; } return t.slice(0, lo) + '…'; };

  function paintCard(ctx, it, s, R) {
    studio(ctx, s, R);
    const cx = s * 0.1, cy = s * 0.05, cw = s * 0.8, ch = s * 0.88, g = glossOf(it), hex = it.hex;
    shadow(ctx, s / 2, cy + ch, cw * 0.55, s * 0.05, 0.3);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cx + s * 0.012, cy + s * 0.014, cw, ch);
    ctx.fillStyle = '#fbfbf9'; ctx.fillRect(cx, cy, cw, ch);
    const fx = cx + s * 0.03, fy = cy + s * 0.03, fw = cw - s * 0.06, fh = ch * 0.7;
    ctx.fillStyle = hex; ctx.fillRect(fx, fy, fw, fh);
    // tinkas / glaistas – reljefas (vidurkis ~ 0, spalva nepakinta)
    if (has(it, /tink|glaist|dekoratyv|struktūr/)) { ctx.beginPath(); ctx.rect(fx, fy, fw, fh); texFill(ctx, 'noise', 0.35); }
    // blizgumas – atspindžio juosta viršutiniame kairiajame kampe (centro neliečia)
    if (g.i > 0) {
      const gr = ctx.createLinearGradient(fx, fy, fx + fw * 0.42, fy + fh * 0.42);
      const a = [0, 0.1, 0.2, 0.34][g.i];
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(g.i === 3 ? 0.35 : 0.7, `rgba(255,255,255,${a * 0.35})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(fx, fy, fw * 0.42, fh * 0.42);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1; ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
    // tekstas apačioje
    const ty = fy + fh, fs = Math.max(6, Math.round(s * 0.072));
    ctx.fillStyle = '#26262a'; ctx.textBaseline = 'top'; ctx.font = `600 ${fs}px sans-serif`;
    ctx.fillText(fitText(ctx, codeOf(it), fw), fx, ty + s * 0.02);
    if (s >= 96) { ctx.font = `${Math.max(6, Math.round(s * 0.058))}px sans-serif`; ctx.fillStyle = '#5c5c62'; ctx.fillText(fitText(ctx, it.name || 'Dažai', fw), fx, ty + s * 0.02 + fs * 1.15); }
    // blizgumo žyma (4 taškai) + tekstas
    const by = cy + ch - s * 0.055, r = Math.max(1.5, s * 0.016);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); arc(ctx, fx + r + i * r * 2.8, by, r, 0, 6.3); ctx.fillStyle = i <= g.i ? '#3a3a40' : '#d4d3cf'; ctx.fill(); }
    if (s >= 96) { ctx.font = `${Math.max(6, Math.round(s * 0.05))}px sans-serif`; ctx.fillStyle = '#4a4a50'; ctx.textBaseline = 'middle'; ctx.fillText(g.t, fx + r * 12, by); }
  }

  /* --- Kambario kampo peržiūra (taškinis apšvietimo skaičiavimas linijinėje erdvėje) --- */
  const S2L = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; S2L[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const L2S = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) { const c = i / 4095; L2S[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
  const toS = (v) => L2S[v <= 0 ? 0 : v >= 1 ? 4095 : (v * 4095) | 0];
  const lin = (hex) => (K.hexToRgb(hex) || [128, 128, 128]).map((v) => S2L[v]);
  /** Šviesos spalva pagal temperatūrą (aproksimacija, Tanner Helland formulės) → linijinė, normuota į žalią = 1. */
  const kelvin = (T) => { const t = T / 100; const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332); const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755); const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; const L = [r, g, b].map((v) => S2L[clamp(Math.round(v), 0, 255)]); return L.map((v) => v / L[1]); };

  /** Grąžina canvas S×S: kambario kampas (kairė siena su langu, dešinė siena, grindys, lubos), sienos – nurodytos spalvos. */
  function paintRoom(hex, glossI, mode, S) {
    S = S || 512;
    const c = mkCanvas(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data;
    const A = lin(hex), FL = lin('#b89a76'), CE = lin('#f4f3ef'), BB = lin('#f2f1ec');
    const day = mode === 'day', Lc = day ? kelvin(5500) : kelvin(2700), Sky = [0.78, 0.86, 1.0];
    const g = [0.02, 0.07, 0.18, 0.42][glossI], sharp = [1.5, 3, 9, 30][glossI];
    const cx = S * 0.58, ct = S * 0.24, cb = S * 0.7;
    const lT = [0, S * 0.02], lB = [0, S * 0.98], rT = [S, S * 0.06], rB = [S, S * 0.92];
    const hc = cb - ct, hl = lB[1] - lT[1], hr = rB[1] - rT[1];
    const nz = K.R.noise2(K.hash(hex) & 0xffff);
    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        let R = 0, G = 0, B = 0, surf;
        const left = px < cx, t = left ? (cx - px) / cx : (px - cx) / (S - cx);
        const yT = left ? ct + (lT[1] - ct) * t : ct + (rT[1] - ct) * t, yB = left ? cb + (lB[1] - cb) * t : cb + (rB[1] - cb) * t;
        if (py < yT) surf = 'ceil'; else if (py > yB) surf = 'floor'; else surf = left ? 'L' : 'R';
        if (surf === 'L' || surf === 'R') {
          const h = yB - yT, h0 = left ? hl : hr, w = (1 / hc - 1 / h) / (1 / hc - 1 / h0); // tikrasis atstumas nuo kampo [0..1]
          const v = (yB - py) / h; // aukštis [0..1]
          // langas kairėje sienoje
          if (left && w > 0.38 && w < 0.78 && v > 0.32 && v < 0.86) {
            const frame = Math.abs(w - 0.58) < 0.012 || Math.abs(v - 0.62) < 0.012 || w < 0.395 || w > 0.765 || v < 0.335 || v > 0.845;
            if (frame) { const k = day ? 0.55 : 0.05; R = 0.92 * k; G = 0.92 * k; B = 0.9 * k; }
            else if (day) { const k = 1.15 - v * 0.35; R = Sky[0] * k; G = Sky[1] * k; B = Sky[2] * k; }
            else { const k = 0.012 + (1 - v) * 0.01; R = k * 0.6; G = k * 0.8; B = k * 1.6; }
          } else {
            const base = v < 0.035 ? BB : A;
            const ao = 1 - 0.38 * Math.exp(-w / 0.07) - 0.22 * Math.exp(-v / 0.05) - 0.16 * Math.exp(-(1 - v) / 0.05);
            let E, sp = 0;
            if (day) {
              if (left) { E = 0.34 + 0.14 * Math.exp(-((w - 0.58) ** 2) / 0.02) * (v > 0.86 ? 0.6 : 1); sp = g * 0.3 * Math.exp(-((w - 0.2) ** 2 + (v - 0.5) ** 2) * sharp * 4); }
              else { E = 0.62 + 0.42 * Math.exp(-((w - 0.5) ** 2) / 0.09) * (0.75 + 0.25 * v); sp = g * Math.exp(-(((w - 0.3) ** 2) * 2 + ((v - 0.58) ** 2) * 0.6) * sharp * 6); }
            } else {
              if (left) { E = 0.12 + 0.3 * Math.exp(-((w - 0.25) ** 2) / 0.05 - ((v - 0.8) ** 2) / 0.12); sp = g * 0.8 * Math.exp(-((w - 0.22) ** 2 + (v - 0.78) ** 2) * sharp * 8); }
              else { E = 0.16 + 0.72 * Math.exp(-((w - 0.62) ** 2) / 0.04 - ((v - 0.78) ** 2) / 0.1); sp = g * 0.5 * Math.exp(-((w - 0.45) ** 2 + (v - 0.6) ** 2) * sharp * 6); }
            }
            const n = 1 + (nz(px / 9, py / 9) - 0.5) * 0.02 * (glossI < 2 ? 1 : 0.4);
            const e = E * ao * n;
            if (day && !left) { R = base[0] * e * Lc[0]; G = base[1] * e * Lc[1]; B = base[2] * e * Lc[2]; }
            else if (day) { R = base[0] * e * Sky[0]; G = base[1] * e * Sky[1]; B = base[2] * e * Sky[2]; }
            else { R = base[0] * e * Lc[0]; G = base[1] * e * Lc[1]; B = base[2] * e * Lc[2]; }
            // atspindėta spalvota šviesa nuo kitos sienos (bounce)
            const bo = 0.05 * Math.exp(-w / 0.15);
            R += base[0] * A[0] * bo; G += base[1] * A[1] * bo; B += base[2] * A[2] * bo;
            R += sp * Lc[0]; G += sp * Lc[1]; B += sp * Lc[2];
          }
        } else if (surf === 'floor') {
          const fy = (py - cb) / (S - cb), fx = px / S;
          let E = day ? 0.45 + 0.25 * fy : 0.12 + 0.35 * Math.exp(-((fx - 0.75) ** 2) / 0.05 - ((fy - 0.5) ** 2) / 0.2);
          if (day) { const pu = (fx - 0.12 - fy * 0.2), pv = fy; if (pu > 0.05 && pu < 0.38 && pv > 0.25 && pv < 0.85) E += 0.55 * Math.min(1, Math.min(pu - 0.05, 0.38 - pu, pv - 0.25, 0.85 - pv) * 25); }
          const near = Math.min(Math.abs(py - (px < cx ? cb + (lB[1] - cb) * ((cx - px) / cx) : cb + (rB[1] - cb) * ((px - cx) / (S - cx)))) / S, 1);
          E *= 1 - 0.3 * Math.exp(-near / 0.02);
          const plank = ((px + py * 1.6) / (S * 0.07)) % 1 < 0.02 ? 0.85 : 1, n = 0.92 + nz(px / 40, py / 4) * 0.16;
          const L = day ? [1, 0.98, 0.96] : Lc;
          R = FL[0] * E * plank * n * L[0]; G = FL[1] * E * plank * n * L[1]; B = FL[2] * E * plank * n * L[2];
        } else {
          const E = day ? 0.55 + 0.1 * (py / ct) : 0.1 + 0.25 * Math.exp(-((px / S - 0.7) ** 2) / 0.04), L = day ? [0.95, 0.97, 1] : Lc;
          R = CE[0] * E * L[0]; G = CE[1] * E * L[1]; B = CE[2] * E * L[2];
        }
        const o = (py * S + px) * 4; d[o] = toS(R); d[o + 1] = toS(G); d[o + 2] = toS(B); d[o + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // kampo linija – lengvas sutemimas
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, ct); x.lineTo(cx, cb); x.stroke();
    return c;
  }
  K.paintRoom = paintRoom;

  K.register('paint', {
    label: 'Dažai',
    thumb(ctx, it, s, R) {
      if (it.view === 'wall') { const c = paintRoom(it.hex, glossOf(it).i, 'day', s); ctx.drawImage(c, 0, 0); return; }
      paintCard(ctx, it, s, R);
    },
    detail(host, it) {
      const wrap = document.createElement('div'); wrap.className = 'kg-paint-detail'; wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
      const g = glossOf(it), canv = [];
      [['day', 'Dienos šviesa iš lango (~5500 K)'], ['eve', 'Vakaro šviesa (2700 K)']].forEach(([m, label]) => {
        const fig = document.createElement('figure'); fig.style.cssText = 'margin:0;font:12px sans-serif;color:#444';
        const c = paintRoom(it.hex, g.i, m, 512); c.dataset.mode = m; c.style.cssText = 'width:256px;height:256px;display:block;border-radius:4px';
        const cap = document.createElement('figcaption'); cap.textContent = label + ' · ' + g.t.toLowerCase(); cap.style.marginTop = '4px';
        fig.appendChild(c); fig.appendChild(cap); wrap.appendChild(fig); canv.push(c);
      });
      host.appendChild(wrap);
      return { el: wrap, canvases: canv, dispose() { canv.forEach((c) => { c.width = c.height = 0; }); wrap.remove(); } };
    },
  });

  /* ================= SANTECHNIKA ================= */
  const CERAMIC = '#f5f5f2';
  /** Mastelis frontaliam vaizdui: W×H mm į kvadratą, pagrindo linija. */
  const fitFront = (s, W, H, margin = 0.76, base = 0.88) => { const k = (s * margin) / Math.max(W, H, 1); const x0 = (s - W * k) / 2, y0 = Math.min(s * base, (s + H * k) / 2 + s * 0.02); return { k, x0, y0, W, H }; };
  const ceramicFill = (ctx, hex, x, y, w, h) => { const g = ctx.createLinearGradient(x, y, x + w, y + h * 0.4); g.addColorStop(0, K.shade(hex, 0.3)); g.addColorStop(0.5, hex); g.addColorStop(1, K.shade(hex, -0.14)); return g; };
  const wallTile = (ctx, s, y0) => { // užuominos: plytelių siena už santechnikos
    ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 1; const st = s / 6;
    for (let y = y0; y > 0; y -= st) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
    for (let x = st / 2; x < s; x += st) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y0); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.04)'; ctx.fillRect(0, y0, s, s - y0); ctx.restore();
  };
  const faucetShape = (ctx, x, y, h, k, m, kind) => { // x – pagrindo centras, y – montavimo paviršius
    const sw = Math.max(1.5, 14 * k);
    ctx.fillStyle = metalGrad(ctx, m, x - sw, 0, x + sw, 0);
    if (kind === 'high') { // virtuvės: aukšta arka
      ctx.fillRect(x - sw / 2, y - h * 0.7, sw, h * 0.7); ctx.strokeStyle = m.base; ctx.lineWidth = sw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y - h * 0.7); arc(ctx, x + h * 0.22, y - h * 0.7, h * 0.22, Math.PI, 0); ctx.lineTo(x + h * 0.44, y - h * 0.48); ctx.stroke();
      ctx.strokeStyle = m.hi; ctx.lineWidth = sw * 0.3; ctx.beginPath(); arc(ctx, x + h * 0.22, y - h * 0.7, h * 0.22, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
    } else {
      rrect(ctx, x - sw * 0.9, y - h, sw * 1.8, h, sw * 0.6); ctx.fill();
      ctx.fillRect(x, y - h * 0.92, h * 0.55, sw * 0.9); // snapas
      ctx.fillStyle = m.lo; ctx.fillRect(x + h * 0.5, y - h * 0.92 + sw * 0.9, sw * 0.8, sw * 0.3);
      ctx.fillStyle = metalGrad(ctx, m, x - sw, 0, x + sw, 0); ctx.fillRect(x - sw * 0.4, y - h - sw * 0.2, h * 0.4, sw * 0.7); // svirtis
    }
  };
  const R0 = K.R;

  function sanitary(ctx, it, s, R) {
    studio(ctx, s, R);
    const t = txt(it), D0 = dimsOf(it), m = metalOf(it), cer = col(it, CERAMIC);
    const isMetalItem = /maišytuv|čiaup|faucet|mixer|džiovintuv|rankšluosč/.test(t);
    const basinItem = /praustuv|plautuv|kriaukl|basin|sink/.test(it.sub + ' ' + it.name.split(/\s+su\s+/)[0].toLowerCase()) && !/maišytuv/.test(it.sub);
    if (/plautuv|kriaukl|kitchen sink/.test(t) && basinItem) return kitchenSink(ctx, it, s, R, m);
    if (!basinItem && /maišytuv|čiaup|faucet|mixer|dušo sistem|dušo kompl/.test(t)) {
      const kind = /virtuv|kitchen|aukšt/.test(t) ? 'high' : /dušo|vonios|sienin|potinkin/.test(t) ? 'wall' : 'basin';
      const H = dv(D0.h, kind === 'high' ? 380 : kind === 'wall' ? 220 : 170), W = dv(D0.w, kind === 'wall' ? 300 : 150);
      const F = fitFront(s, Math.max(W, H * 0.6), H, 0.7);
      if (kind === 'wall' && /lietaus|stov|kolon|rain/.test(t)) { // dušo stovas: vamzdis, lietaus galva viršuje, termostatinis maišytuvas apačioje
        wallTile(ctx, s, s * 0.95);
        const Hc = Math.max(dv(D0.h !== D0.w ? D0.h : 0, 1100), 900), Dh = dv(D0.w, 250), Fc = fitFront(s, Math.max(Dh * 1.6, Hc * 0.5), Hc * 1.12, 0.82, 0.92), kc = Fc.k, cx = s * 0.42, by = Fc.y0, top = by - Hc * kc, pw = Math.max(2, 22 * kc);
        ctx.fillStyle = metalGrad(ctx, m, cx - pw, 0, cx + pw, 0); ctx.fillRect(cx - pw / 2, top, pw, Hc * kc); // vamzdis
        ctx.fillRect(cx, top, Dh * kc * 0.75, pw); // gembė
        const hx = cx + Dh * kc * 0.75; ctx.fillStyle = metalGrad(ctx, m, hx - Dh * kc / 2, 0, hx + Dh * kc / 2, 0); ctx.beginPath(); ell(ctx, hx, top + pw * 1.6, Dh * kc / 2, Math.max(2, Dh * kc * 0.09), 0, 0, 6.3); ctx.fill(); // lietaus galva
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(hx - Dh * kc / 2, top + pw * 1.6, Dh * kc, Math.max(1, pw * 0.3));
        const my = by - Hc * kc * 0.12; ctx.fillStyle = metalGrad(ctx, m, 0, my - pw, 0, my + pw); rrect(ctx, cx - Dh * kc * 0.55, my - pw * 1.1, Dh * kc * 1.1, pw * 2.2, pw); ctx.fill(); // termostatas
        ctx.fillStyle = m.lo; [-0.42, 0.42].forEach((f) => { ctx.beginPath(); arc(ctx, cx + Dh * kc * f, my, pw * 1.3, 0, 6.3); ctx.fill(); });
        ctx.fillStyle = metalGrad(ctx, m, 0, 0, pw * 3, 0); rrect(ctx, cx + pw * 1.5, by - Hc * kc * 0.62, pw * 1.3, Hc * kc * 0.2, pw * 0.6); ctx.fill(); // rankinis dušas
        return;
      }
      if (kind === 'wall') {
        wallTile(ctx, s, s * 0.95);
        const cx = s / 2, cy = s * 0.5, r = Math.max(4, W * F.k * 0.35);
        ctx.fillStyle = metalGrad(ctx, m, cx - r, cy - r, cx + r, cy + r); ctx.beginPath(); arc(ctx, cx, cy, r, 0, 6.3); ctx.fill(); // rozetė
        ctx.fillStyle = metalGrad(ctx, m, cx - r * 0.2, 0, cx + r * 0.2, 0); rrect(ctx, cx - r * 0.18, cy - r * 0.9, r * 0.36, r * 0.9, r * 0.1); ctx.fill(); // rankenėlė
        ctx.fillRect(cx - r * 0.12, cy + r * 0.6, r * 0.24, r * 1.1); ctx.fillRect(cx - r * 0.12, cy + r * 1.6, r * 1.3, r * 0.22); // snapas
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); arc(ctx, cx, cy, r * 0.12, 0, 6.3); ctx.fill();
      } else {
        const by = F.y0, x = s * 0.42;
        shadow(ctx, x + s * 0.06, by, s * 0.3, s * 0.035, 0.3);
        ctx.fillStyle = '#ecebe7'; ctx.fillRect(0, by, s, s - by); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, by, s, 1);
        faucetShape(ctx, x, by, H * F.k, F.k, m, kind);
      }
      return;
    }
    if (/džiovintuv|gyvatuk/.test(t)) {
      const W = dv(D0.w, 500), H = dv(D0.h, 800), F = fitFront(s, W, H, 0.74); wallTile(ctx, s, s * 0.95);
      const x0 = F.x0, y0 = F.y0 - H * F.k, w = W * F.k, h = H * F.k, tw = Math.max(2, 28 * F.k), mm = given(it) && !/chrom|žalvar|juod|brass|nerūd/.test(t) ? { base: it.hex, hi: K.shade(it.hex, 0.5), lo: K.shade(it.hex, -0.35) } : m;
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x0 + tw * 0.6, y0 + tw * 0.6, w, h);
      ctx.fillStyle = metalGrad(ctx, mm, x0, 0, x0 + tw, 0); ctx.fillRect(x0, y0, tw, h);
      ctx.fillStyle = metalGrad(ctx, mm, x0 + w - tw, 0, x0 + w, 0); ctx.fillRect(x0 + w - tw, y0, tw, h);
      const n = Math.max(5, Math.round(H / 75)), bh = Math.max(1.5, 18 * F.k);
      for (let i = 0; i < n; i++) { const yy = y0 + h * 0.04 + i * (h * 0.92) / (n - 1) - bh / 2; ctx.fillStyle = metalGrad(ctx, mm, 0, yy, 0, yy + bh); ctx.fillRect(x0 + tw * 0.5, yy, w - tw, bh); }
      return;
    }
    if (/veidrod|mirror/.test(t)) return mirror(ctx, it, s, R, /led|apšviet/.test(t));
    if (/dušo kabin|\bkabina\b|dušo sienel|stiklo sienel|walk-?in|padėkl|dušo pad/.test(t)) {
      const tray = /padėkl|pad\.|tray/.test(t) && !/kabin/.test(t), panel = /sienel|walk/.test(t);
      const W = dv(D0.w, 900), Dd = dv(tray ? D0.h : D0.d, tray ? 900 : 900), H = tray ? dv(D0.d || (D0.h < 300 ? D0.h : 0), 40) : dv(D0.h, 2000);
      const P = projFor(s, W, panel ? 120 : Dd, tray ? Math.max(H, W * 0.18) : H, 0.76);
      shadowUnder(ctx, P, R, 0.22);
      if (tray) {
        box(ctx, P, R, 0, 0, 0, W, Dd, H, { hex: cer, kind: 'gloss' });
        const c = P(W / 2, Dd / 2, H); ctx.fillStyle = m.base; ctx.beginPath(); ell(ctx, c[0], c[1], Math.max(2, 50 * P.k), Math.max(1, 25 * P.k), 0, 0, 6.3); ctx.fill();
        ctx.strokeStyle = m.lo; ctx.lineWidth = 0.8; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(c[0] - 40 * P.k, c[1] + i * 7 * P.k); ctx.lineTo(c[0] + 40 * P.k, c[1] + i * 7 * P.k); ctx.stroke(); }
        return;
      }
      if (!panel) box(ctx, P, R, 0, 0, 0, W, Dd, 50, { hex: cer, kind: 'gloss' });
      const glass = (pts) => { poly(ctx, pts); ctx.fillStyle = 'rgba(190,215,225,0.28)'; ctx.fill(); ctx.strokeStyle = metalGrad(ctx, m, pts[0][0], 0, pts[1][0], 0); ctx.lineWidth = Math.max(1, 20 * P.k); ctx.stroke(); };
      const z0 = panel ? 0 : 50, ht = H - z0;
      if (!panel) glass([P(0, Dd, z0), P(W, Dd, z0), P(W, Dd, z0 + ht), P(0, Dd, z0 + ht)]); // galinė (siena)
      if (!panel) glass([P(0, 0, z0), P(0, Dd, z0), P(0, Dd, z0 + ht), P(0, 0, z0 + ht)]);
      glass([P(0, panel ? 60 : 0, z0), P(W, panel ? 60 : 0, z0), P(W, panel ? 60 : 0, z0 + ht), P(0, panel ? 60 : 0, z0 + ht)]);
      if (!panel) glass([P(W, 0, z0), P(W, Dd, z0), P(W, Dd, z0 + ht), P(W, 0, z0 + ht)]);
      if (panel) { ctx.strokeStyle = m.base; ctx.lineWidth = Math.max(1, 15 * P.k); const a = P(W, 60, ht), b = P(W, 900, ht + 10); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      // atspindžio dryžiai
      const a = P(W * 0.2, 0, z0 + ht * 0.9), b = P(W * 0.45, 0, z0 + ht * 0.2); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, 30 * P.k); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (!panel) { const hd = P(W * 0.55, 0, z0 + ht * 0.5); ctx.fillStyle = m.base; ctx.fillRect(hd[0], hd[1] - 150 * P.k, Math.max(1.5, 14 * P.k), 300 * P.k); }
      return;
    }
    if (/vonia|vonios|bath/.test(t) && !/spintel|bald|vanity|praustuv/.test(t)) {
      const free = /laisvai|ovali|freestand|pastatom/.test(t);
      const W = dv(D0.w, free ? 1700 : 1700), H = dv(D0.h, free ? 600 : 560), Dd = dv(D0.d, 750);
      if (free) {
        const F = fitFront(s, W, H * 1.4, 0.8); const x0 = F.x0, by = F.y0, w = W * F.k, h = H * F.k;
        shadow(ctx, s / 2, by, w * 0.55, s * 0.04, 0.32);
        ctx.beginPath(); ctx.moveTo(x0, by - h); ctx.bezierCurveTo(x0 + w * 0.02, by - h * 0.25, x0 + w * 0.18, by, x0 + w * 0.3, by); ctx.lineTo(x0 + w * 0.7, by); ctx.bezierCurveTo(x0 + w * 0.82, by, x0 + w * 0.98, by - h * 0.25, x0 + w, by - h); ctx.closePath();
        ctx.fillStyle = ceramicFill(ctx, cer, x0, by - h, w, h); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ell(ctx, s / 2, by - h, w / 2, h * 0.18, 0, 0, 6.3); ctx.fillStyle = K.shade(cer, 0.25); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ell(ctx, s / 2, by - h + h * 0.02, w / 2 * 0.92, h * 0.13, 0, 0, 6.3); ctx.fillStyle = K.shade(cer, -0.1); ctx.fill();
        // laisvai pastatomas maišytuvas
        ctx.fillStyle = metalGrad(ctx, m, x0 + w + 4, 0, x0 + w + 4 + 22 * F.k, 0); ctx.fillRect(Math.min(s - 6, x0 + w + 6), by - h * 1.3, Math.max(2, 22 * F.k), h * 1.3);
        ctx.fillRect(Math.min(s - 6, x0 + w + 6) - h * 0.3, by - h * 1.3, h * 0.32, Math.max(2, 20 * F.k));
      } else {
        const P = projFor(s, W, Dd, H, 0.84); shadowUnder(ctx, P, R, 0.2);
        box(ctx, P, R, 0, 0, 0, W, Dd, H, { hex: cer, kind: 'gloss' });
        const a = P(60, 60, H), b = P(W - 60, 60, H), c = P(W - 60, Dd - 60, H), e = P(60, Dd - 60, H);
        poly(ctx, [a, b, c, e]); ctx.fillStyle = K.shade(cer, -0.12); ctx.fill();
        const dr = P(W - 160, Dd / 2, H); ctx.fillStyle = m.base; ctx.beginPath(); ell(ctx, dr[0], dr[1], Math.max(1.5, 30 * P.k), Math.max(1, 15 * P.k), 0, 0, 6.3); ctx.fill();
      }
      return;
    }
    if (/unitaz|klozet|wc\b|tualet/.test(t)) {
      const hung = /pakab|sienin|wall/.test(t), W = dv(D0.w, 360), H = dv(D0.h, hung ? 350 : 780), Dd = dv(D0.d, hung ? 520 : 650);
      // šoninis profilis: gylis – horizontaliai
      const F = fitFront(s, Dd + 60, hung ? 900 : H, 0.78, 0.9), k = F.k, wallX = F.x0, by = F.y0;
      ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(0, 0, wallX, s); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(wallX - 1, 0, 1.5, by);
      const seatZ = hung ? 400 : Math.min(H, 420), x0 = wallX + 20 * k, bowlTop = by - seatZ * k, d = Dd * k;
      shadow(ctx, x0 + d * 0.5, by, d * 0.55, s * 0.03, hung ? 0.12 : 0.3);
      ctx.fillStyle = ceramicFill(ctx, cer, x0, bowlTop, d, seatZ * k);
      ctx.beginPath(); ctx.moveTo(x0, bowlTop);
      ctx.lineTo(x0 + d, bowlTop); ctx.bezierCurveTo(x0 + d * 1.02, bowlTop + 120 * k, x0 + d * 0.8, bowlTop + 260 * k, x0 + d * 0.55, bowlTop + 300 * k);
      if (hung) { ctx.lineTo(x0, bowlTop + 340 * k); }
      else { ctx.lineTo(x0 + d * 0.5, by); ctx.lineTo(x0 + d * 0.1, by); ctx.lineTo(x0 + d * 0.12, bowlTop + 300 * k); ctx.lineTo(x0, bowlTop + 300 * k); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = K.shade(cer, 0.2); rrect(ctx, x0 + d * 0.06, bowlTop - 30 * k, d * 0.96, Math.max(2, 30 * k), 6 * k); ctx.fill(); ctx.stroke(); // dangtis
      if (hung) { // nuleidimo mygtukas ant sienos
        ctx.fillStyle = metalGrad(ctx, m, 0, by - 1050 * k, 0, by - 900 * k); rrect(ctx, wallX - 2, by - 1000 * k - 140 * k, Math.max(3, 30 * k), 140 * k, 4 * k); ctx.fill();
      } else { // bakelis
        ctx.fillStyle = ceramicFill(ctx, cer, x0, by - H * k, d * 0.35, (H - seatZ) * k); rrect(ctx, x0, by - H * k, d * 0.32, (H - seatZ + 10) * k, 10 * k); ctx.fill(); ctx.stroke();
        ctx.fillStyle = m.base; ctx.fillRect(x0 + d * 0.12, by - H * k - 3, d * 0.08, 3);
      }
      return;
    }
    // praustuvas (numatytasis)
    const cab = /spintel|vanity|su spint|ant spint/.test(t), counter = /stalviršio|ant stalv|pastatom|countertop|dubens|indo form/.test(t) && !cab, wallh = !cab && !counter;
    const W = dv(D0.w, cab ? 800 : counter ? 450 : 600), Hb = counter ? dv(D0.h, 140) : dv(cab ? 160 : D0.h, 160);
    const tot = cab ? dv(D0.h, 850) : counter ? 700 : 900;
    const F = fitFront(s, W * (counter ? 1.8 : cab ? 1.15 : 1.4), tot, 0.8, 0.9), k = F.k, by = F.y0, cx = s / 2, w = W * k;
    wallTile(ctx, s, by);
    if (cab) {
      const top = by - tot * k, wood = surf(it, col(it, '#d9d4cb'));
      shadow(ctx, cx, by, w * 0.6, s * 0.03, 0.12);
      const body = { x: cx - w / 2, y: top + Hb * k * 0.6, w, h: (tot - Hb * 0.6 - 150) * k };
      if (wood.kind === 'wood') R.wood(ctx, body.x, body.y, body.w, body.h, wood.hex, R.rng, 0.8); else { ctx.fillStyle = R.litFill(ctx, wood.hex, body.x, body.y, body.w, body.h, 0.1); ctx.fillRect(body.x, body.y, body.w, body.h); }
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1; ctx.strokeRect(body.x + 0.5, body.y + 0.5, body.w - 1, body.h - 1);
      const drawers = W >= 700 ? 2 : 1; for (let i = 1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(body.x, body.y + body.h / 2); ctx.lineTo(body.x + body.w, body.y + body.h / 2); ctx.stroke(); }
      if (drawers === 2) { /* dvi stalčių eilės */ }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; [0.25, 0.75].forEach((f) => ctx.fillRect(cx - w * 0.15, body.y + body.h * f - 1, w * 0.3, Math.max(1, 1.5)));
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(body.x, body.y + body.h, body.w, 150 * k);
      // praustuvas ant viršaus
      ctx.fillStyle = ceramicFill(ctx, CERAMIC, cx - w / 2 - 4, top, w + 8, Hb * k); rrect(ctx, cx - w / 2 - 3 * k, top + Hb * k * 0.4, w + 6 * k, Hb * k * 0.6, 8 * k); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.stroke();
      faucetShape(ctx, cx, top + Hb * k * 0.4, 170 * k, k, m, 'basin');
      return;
    }
    if (counter) {
      const ctop = by - 260 * k, cw = Math.min(s * 0.94, w * 1.8);
      const oak = R.matClass(it.material) === 'wood' ? it.hex : '#a88760';
      R.wood(ctx, cx - cw / 2, ctop, cw, Math.max(3, 40 * k), oak, R.rng, 0.5);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cx - cw / 2, ctop + 40 * k, cw, Math.max(2, 8 * k));
      const round = D0.round || /apval|round|dubuo/.test(t), bh = Hb * k;
      ctx.beginPath(); if (round) { ctx.moveTo(cx - w / 2, ctop - bh); ctx.bezierCurveTo(cx - w / 2, ctop + bh * 0.1, cx - w * 0.2, ctop, cx, ctop); ctx.bezierCurveTo(cx + w * 0.2, ctop, cx + w / 2, ctop + bh * 0.1, cx + w / 2, ctop - bh); }
      else { rrect(ctx, cx - w / 2, ctop - bh, w, bh, 10 * k); }
      ctx.closePath(); ctx.fillStyle = ceramicFill(ctx, cer, cx - w / 2, ctop - bh, w, bh); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.stroke();
      ctx.beginPath(); ell(ctx, cx, ctop - bh, w / 2, Math.max(2, bh * 0.16), 0, 0, 6.3); ctx.fillStyle = K.shade(cer, -0.08); ctx.fill(); ctx.stroke();
      faucetShape(ctx, cx + w / 2 + 40 * k, ctop, 300 * k, k, m, 'basin');
      return;
    }
    // pakabinamas praustuvas su sifonu
    const top = by - 850 * k;
    ctx.fillStyle = m.base; ctx.fillRect(cx - Math.max(1.5, 16 * k), top + Hb * k, Math.max(3, 32 * k), 260 * k); ctx.fillRect(cx - 60 * k, top + Hb * k + 250 * k, 60 * k, Math.max(2, 24 * k));
    shadow(ctx, cx, top + Hb * k + 4, w * 0.5, Math.max(2, s * 0.025), 0.15);
    ctx.beginPath(); ctx.moveTo(cx - w / 2, top); ctx.lineTo(cx + w / 2, top); ctx.bezierCurveTo(cx + w / 2, top + Hb * k * 0.8, cx + w * 0.3, top + Hb * k, cx, top + Hb * k); ctx.bezierCurveTo(cx - w * 0.3, top + Hb * k, cx - w / 2, top + Hb * k * 0.8, cx - w / 2, top); ctx.closePath();
    // šviesus praustuvas ant šviesaus fono: šešėlis ant sienos ir aiškus kontūras, kad forma matytųsi
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = Math.max(2, s * 0.03); ctx.shadowOffsetY = Math.max(1, s * 0.012);
    ctx.fillStyle = ceramicFill(ctx, cer, cx - w / 2, top, w, Hb * k); ctx.fill(); ctx.restore();
    ctx.strokeStyle = K.lum(cer) > 0.6 ? 'rgba(60,62,66,0.55)' : 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(1, s / 200); ctx.stroke();
    ctx.fillStyle = K.shade(cer, 0.2); ctx.fillRect(cx - w / 2 - 2, top - 3, w + 4, 4); ctx.strokeRect(cx - w / 2 - 2, top - 3, w + 4, 4);
    faucetShape(ctx, cx, top - 2, 160 * k, k, m, 'basin');
    void wallh; void isMetalItem;
  }
  /** Virtuvinė plautuvė: įleista į stalviršį (vaizdas iš viršaus kampu), metalo arba granito spalvos dubuo, aukštas maišytuvas. */
  function kitchenSink(ctx, it, s, R, m) {
    const t = txt(it), D0 = dimsOf(it), W = dv(D0.w, 780), Dd = dv(D0.d || (D0.h > 300 ? D0.h : 0), 500), depth = dv(D0.d ? D0.h : 0, 200);
    const metal = /nerūd|plien|inox|steel|metal/.test(t) || R.matClass(it.material) === 'metal';
    const sm = metal ? (given(it) ? { base: it.hex, hi: K.shade(it.hex, 0.55), lo: K.shade(it.hex, -0.4) } : { base: '#a8abb0', hi: '#e2e4e7', lo: '#6f7277' }) : { base: col(it, '#3a3a3c'), hi: K.shade(col(it, '#3a3a3c'), 0.25), lo: K.shade(col(it, '#3a3a3c'), -0.3) };
    const CW = W * 1.4, CD = Math.max(Dd * 1.2, 600), P = projFor(s, CW, CD, 380, 0.9), x0 = (CW - W) / 2, y0 = (CD - Dd) / 2 - 40, TH = 40;
    // stalviršis (šviesus akmuo / laminatas) ir spintelės priekis
    box(ctx, P, R, 0, 0, 0, CW, CD, 340, { hex: '#d8d3ca', kind: 'matt' });
    box(ctx, P, R, 0, 0, 340, CW, CD, TH, { hex: '#efece6', kind: 'stone' });
    const Z = 340 + TH, q = (x, y) => P(x, y, Z);
    // plautuvės rėmas (metalas) ir dubuo
    poly(ctx, [q(x0, y0), q(x0 + W, y0), q(x0 + W, y0 + Dd), q(x0, y0 + Dd)]);
    const a = q(x0, y0 + Dd), b = q(x0 + W, y0);
    ctx.fillStyle = metalGrad(ctx, sm, a[0], a[1], b[0], b[1]); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    const bw = W * (/dviej|2 dub|double/.test(t) ? 0.42 : 0.6), bx = x0 + 50, by0 = y0 + 50, bd = Dd - 100, ins = Math.min(depth, 220) * 0.55;
    poly(ctx, [q(bx, by0), q(bx + bw, by0), q(bx + bw, by0 + bd), q(bx, by0 + bd)]);
    const g = ctx.createLinearGradient(q(bx, by0 + bd)[0], q(bx, by0 + bd)[1] - ins * P.k, q(bx + bw, by0)[0], q(bx + bw, by0)[1]);
    g.addColorStop(0, K.shade(sm.base, -0.35)); g.addColorStop(0.55, sm.base); g.addColorStop(1, K.shade(sm.base, -0.15)); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.stroke();
    // vidinė galinė sienelė (gylis)
    const p1 = q(bx, by0 + bd), p2 = q(bx + bw, by0 + bd); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(p1[0], p1[1], p2[0] - p1[0], Math.max(2, ins * P.k * 0.5));
    const dr = q(bx + bw / 2, by0 + bd / 2); ctx.fillStyle = sm.lo; ctx.beginPath(); ell(ctx, dr[0], dr[1] + ins * P.k * 0.2, Math.max(2, 32 * P.k), Math.max(1, 14 * P.k), 0, 0, 6.3); ctx.fill();
    // nuvarvėjimo zona – grioveliai
    if (!/dviej|double/.test(t)) { ctx.strokeStyle = sm.lo; ctx.lineWidth = Math.max(0.6, s / 300); for (let i = 1; i < 6; i++) { const xx = bx + bw + 30 + (i * (W - bw - 110)) / 6, c1 = q(xx, by0 + 30), c2 = q(xx, by0 + bd - 30); ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke(); } }
    // maišytuvas už dubens
    const fm = /juod|black/.test(t) ? metalOf(it) : { base: '#bfc3c8', hi: '#ffffff', lo: '#6d7178' }, fb = q(bx + bw / 2, y0 + Dd - 25);
    faucetShape(ctx, fb[0] - 0.22 * 300 * P.k, fb[1], 300 * P.k, P.k, fm, 'high');
  }
  function mirror(ctx, it, s, R, led) {
    const D0 = dimsOf(it), W = dv(D0.w, 600), H = dv(D0.h, D0.round ? W : 800), F = fitFront(s, W, H, 0.74, 0.5 + (H / Math.max(W, H)) * 0.37);
    const x0 = F.x0, y0 = F.y0 - H * F.k, w = W * F.k, h = H * F.k, round = D0.round || /apval|round/.test(txt(it)), fr = /rėm|frame/.test(txt(it)) || given(it);
    const shape = (pad) => { ctx.beginPath(); if (round) ell(ctx, x0 + w / 2, y0 + h / 2, w / 2 - pad, h / 2 - pad, 0, 0, 6.3); else rrect(ctx, x0 + pad, y0 + pad, w - 2 * pad, h - 2 * pad, Math.max(1, Math.min(w, h) * 0.04)); };
    ctx.save(); ctx.shadowColor = led ? 'rgba(255,240,200,0.9)' : 'rgba(0,0,0,0.25)'; ctx.shadowBlur = s * (led ? 0.08 : 0.04); ctx.shadowOffsetY = led ? 0 : s * 0.015;
    shape(0); ctx.fillStyle = fr ? (given(it) ? it.hex : '#2b2b2e') : '#c6cdd0'; ctx.fill(); ctx.restore();
    shape(fr ? Math.max(2, 30 * F.k) : 1); const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, '#e8eef0'); g.addColorStop(0.45, '#aebbc0'); g.addColorStop(0.5, '#cfd9dc'); g.addColorStop(1, '#8c9a9f'); ctx.fillStyle = g; ctx.fill();
    ctx.save(); shape(2); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(2, w * 0.06); ctx.beginPath(); ctx.moveTo(x0 + w * 0.2, y0 + h); ctx.lineTo(x0 + w * 0.65, y0); ctx.stroke(); ctx.lineWidth = Math.max(1, w * 0.02); ctx.beginPath(); ctx.moveTo(x0 + w * 0.36, y0 + h); ctx.lineTo(x0 + w * 0.81, y0); ctx.stroke(); ctx.restore();
  }
  K.register('sanitary', { label: 'Santechnika', thumb: sanitary });

  /* ================= DURYS ================= */
  function doors(ctx, it, s, R) {
    studio(ctx, s, R);
    const t = txt(it), D0 = dimsOf(it), ext = /lauko|įėjim|exterior|šarvuot|front/.test(t);
    const W = dv(D0.w < 300 && D0.w > 0 ? D0.w * 10 : D0.w, ext ? 900 : 800), H = dv(D0.h < 300 && D0.h > 0 ? D0.h * 10 : (D0.h === D0.w ? 0 : D0.h), ext ? 2100 : 2000);
    const slide = /stumdom|slankioj|slide|sliding/.test(t), fr = ext ? 90 : 60, frameW = W + fr * 2 + (slide ? W * 0.9 : 0);
    const k = (s * 0.8) / Math.max(frameW, H + fr + 60), cx = s / 2, by = Math.min(s * 0.93, (s + (H + fr) * k) / 2 + s * 0.02);
    const sf = surf(it, defc(it, ext ? '#3d3f43' : '#f3f2ee'));
    // grindys ir siena
    ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(0, by, s, s - by);
    shadow(ctx, cx, by, (W + fr * 2) * k * 0.7, s * 0.03, 0.22);
    const w = W * k, h = H * k, x0 = cx - w / 2 - (slide ? w * 0.22 : 0), y0 = by - h, f = fr * k;
    if (slide) { // bėgelis ir siena-anga
      const op = { x: cx - w / 2 + w * 0.25, w: w * 0.95 };
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(op.x, y0, op.w, h); // anga (tamsesnė)
      ctx.fillStyle = '#b5b7ba'; ctx.fillRect(x0 - w * 0.05, y0 - Math.max(3, 50 * k), w * 2.1, Math.max(2, 40 * k)); // bėgelis
    } else { // stakta
      ctx.fillStyle = ext ? K.shade(sf.hex, -0.15) : K.shade(sf.kind === 'wood' ? sf.hex : '#f3f2ee', -0.04);
      ctx.fillRect(x0 - f, y0 - f, w + 2 * f, h + f);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 1);
    }
    // varčia
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = s * 0.02; ctx.shadowOffsetX = slide ? s * 0.01 : 0;
    ctx.fillStyle = sf.hex; ctx.fillRect(x0, y0, w, h); ctx.restore();
    const glassAll = sf.kind === 'glass' || /stiklin|visa stikl/.test(t);
    if (sf.kind === 'wood') { ctx.save(); ctx.translate(x0, y0 + h); ctx.rotate(-Math.PI / 2); R.wood(ctx, 0, 0, h, w, sf.hex, R.rng, Math.max(0.5, k * 90)); ctx.restore(); }
    else if (glassAll) { const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, 'rgba(200,220,228,0.9)'); g.addColorStop(0.5, 'rgba(160,185,195,0.8)'); g.addColorStop(1, 'rgba(120,145,155,0.85)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = metalOf(it, { base: '#3a3a3e', hi: '#777', lo: '#222' }).base; ctx.lineWidth = Math.max(1.5, 30 * k); ctx.strokeRect(x0, y0, w, h); }
    else { ctx.fillStyle = R.litFill(ctx, sf.hex, x0, y0, w, h, 0.07); ctx.fillRect(x0, y0, w, h); }
    // frezuotos plokštės / stiklas
    const panel = (px, py, pw, ph, glass) => {
      if (glass) { const g = ctx.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, '#dce7ea'); g.addColorStop(0.6, '#a9bcc2'); g.addColorStop(1, '#8ea2a8'); ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(1, pw * 0.05); ctx.beginPath(); ctx.moveTo(px + pw * 0.2, py + ph); ctx.lineTo(px + pw * 0.7, py); ctx.stroke(); }
      const e = Math.max(1, 12 * k); ctx.lineWidth = e; ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px, py); ctx.lineTo(px + pw, py); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(px + pw, py); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph); ctx.stroke();
    };
    const m = w * 0.16, n4 = /4\s*plokšt|keturi|4 frez/.test(t), n2 = /2\s*plokšt|dvi plokšt|2 frez/.test(t), wg = /su stikl|stiklo intar|įstiklint|with glass/.test(t);
    if (!glassAll) {
      if (n4) { const pw = (w - 3 * m * 0.7) / 2, ph = (h - m * 2.6) / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) panel(x0 + m * 0.7 + i * (pw + m * 0.7), y0 + m * 0.9 + j * (ph + m * 0.8), pw, ph, false); }
      else if (n2) { const pw = w - 2 * m, ph = (h - m * 3) / 2; panel(x0 + m, y0 + m, pw, ph * 0.85, false); panel(x0 + m, y0 + m * 2 + ph * 0.85, pw, ph * 1.15, false); }
      else if (wg) { const pw = w - 2 * m; panel(x0 + m, y0 + m, pw, h * 0.55, true); panel(x0 + m, y0 + h * 0.55 + m * 2, pw, h * 0.45 - m * 3, false); }
      else if (ext) { panel(x0 + w * 0.62, y0 + h * 0.1, w * 0.18, h * 0.62, true); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1; for (let i = 1; i < 6; i++) { const yy = y0 + (h * i) / 6; ctx.beginPath(); ctx.moveTo(x0 + w * 0.08, yy); ctx.lineTo(x0 + w * 0.5, yy); ctx.stroke(); } }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    // rankena
    const hm = metalOf(it, /juod|black/.test(t) ? null : { base: '#9ea2a7', hi: '#e5e7ea', lo: '#5f6267' }), hy = y0 + h - 1050 * k, left = R.rng() < 0.5;
    const hx = slide ? x0 + w - Math.max(3, 60 * k) : left ? x0 + w - Math.max(3, 70 * k) : x0 + Math.max(3, 70 * k), dir = left ? -1 : 1;
    if (slide) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, hx - Math.max(1.5, 15 * k), hy - 120 * k, Math.max(3, 30 * k), 240 * k, 10 * k); ctx.fill(); }
    else if (ext) { ctx.fillStyle = metalGrad(ctx, hm, hx - 4, 0, hx + 4, 0); ctx.fillRect(hx - Math.max(1.5, 15 * k), hy - 500 * k, Math.max(3, 30 * k), 1000 * k); }
    else if (/rozet/.test(t) || !/minimal/.test(t) && R.rng() < 0.5) {
      const rr = Math.max(2, 26 * k); ctx.fillStyle = metalGrad(ctx, hm, hx - rr, hy - rr, hx + rr, hy + rr); ctx.beginPath(); arc(ctx, hx, hy, rr, 0, 6.3); ctx.fill();
      ctx.lineCap = 'round'; ctx.strokeStyle = hm.base; ctx.lineWidth = Math.max(1.5, 20 * k); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * 130 * k, hy); ctx.stroke();
      ctx.beginPath(); arc(ctx, hx, hy + 120 * k, rr * 0.8, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(hx - 1, hy + 110 * k, 1.5, 20 * k);
    } else { // minimalistinė: plona L rankena ant kvadratinės plokštelės
      const q = Math.max(2, 22 * k); ctx.fillStyle = hm.base; ctx.fillRect(hx - q, hy - q, q * 2, q * 2);
      ctx.fillStyle = metalGrad(ctx, hm, 0, hy - q * 0.4, 0, hy + q * 0.4); ctx.fillRect(Math.min(hx, hx + dir * 140 * k), hy - Math.max(1, 8 * k), 140 * k, Math.max(2, 16 * k));
    }
    // vyriai
    if (!slide) { ctx.fillStyle = 'rgba(80,80,85,0.7)'; const vx = left ? x0 : x0 + w - 2; [0.12, 0.85].forEach((fy) => ctx.fillRect(vx, y0 + h * fy, 2, Math.max(2, 100 * k))); }
  }
  K.register('doors', { label: 'Durys', thumb: doors });

  /* ================= BALDAI ================= */
  const FTYPES = [
    ['sofa', /sofa|kampas|sofos|couch/], ['armchair', /fotel|armchair/], ['bed', /lova|bed\b|čiužin/], ['desk', /rašomas|darbo stal|desk/], ['tv', /tv|televiz/],
    ['wardrobe', /spinta|wardrobe|drabužin/], ['dresser', /komod|dresser|stalči/], ['shelf', /lentyn|stelaž|shelf|knyg/], ['chair', /kėdė|kede|taburet|chair|suoliuk|suolas/],
    ['table', /stal|table/], ['lounger', /gult|šezlong|lounger/], ['bench', /suol|bench/],
  ];
  const ftype = (it) => { const t = txt(it); for (const [k, re] of FTYPES) if (re.test(t)) return k; return 'dresser'; };
  const DEF = { sofa: [2100, 900, 850], armchair: [800, 850, 850], chair: [450, 520, 850], table: [1600, 900, 750], desk: [1200, 600, 750], wardrobe: [1000, 600, 2100], dresser: [800, 450, 850], bed: [1600, 2000, 1000], shelf: [800, 300, 1800], tv: [1600, 400, 500], lounger: [700, 1900, 400], bench: [1400, 450, 450] };
  const DARK = '#2c2c2e';
  function furnitureDraw(ctx, it, s, R, typeOverride) {
    const type = typeOverride || ftype(it);
    if (type === 'lounger') return lounger(ctx, it, s, R);
    studio(ctx, s, R);
    const def = DEF[type] || DEF.dresser, D0 = dimsOf(it);
    // dims: trys skaičiai gali būti P×G×A arba P×A×G (katalogai rašo abiem būdais) – parenkama tvarka, artimesnė tipo įprastiems matmenims;
    // jei pateikti tik du – w × h
    const W = dv(D0.w, def[0]);
    let Dd = D0.d ? dv(D0.h, def[1]) : D0.round && D0.w ? D0.w : def[1], H = D0.d ? D0.d : dv(D0.h !== D0.w ? D0.h : 0, def[2]);
    if (D0.d && D0.h) { const L = Math.log, eA = Math.abs(L(D0.h / def[1])) + Math.abs(L(D0.d / def[2])), eB = Math.abs(L(D0.d / def[1])) + Math.abs(L(D0.h / def[2])); if (eB < eA) { Dd = D0.d; H = D0.h; } }
    const t = txt(it), mc = R.matClass(it.material);
    const defCol = { sofa: '#8a8f94', armchair: '#b7a48a', chair: '#c9b28c', table: '#b8925c', desk: '#e9e6df', wardrobe: '#efede8', dresser: '#d9cdb8', bed: '#9aa3a8', shelf: '#b8925c', tv: '#3b3c3f', lounger: '#a88b64', bench: '#a88b64' }[type];
    const sf = surf(it, defc(it, defCol)), legCol = /juod|metal|plien/.test(t) ? DARK : mc === 'wood' || sf.kind === 'wood' ? K.shade(sf.hex, -0.3) : '#6b5a46';
    const P = projFor(s, W, Dd, H); shadowUnder(ctx, P, R, 0.3);
    const k = P.k, lt = Math.max(30, Math.min(W, Dd) * 0.05);
    if (type === 'sofa' || type === 'armchair') {
      const arm = Math.min(W * 0.14, 200), seatH = H * 0.5, legH = 80, backD = Dd * 0.25;
      [[0, 0], [W - lt, 0]].forEach(([x]) => { leg(ctx, P, R, x + lt * 0.5, Dd - lt * 1.5, legH, lt, legCol); });
      box(ctx, P, R, 0, Dd - backD, legH, W, backD, H - legH, sf); // atlošas
      box(ctx, P, R, 0, 0, legH, arm, Dd - backD, H * 0.68 - legH, sf); // kairys porankis
      const n = type === 'armchair' ? 1 : W > 1900 ? 3 : 2, cw = (W - 2 * arm) / n;
      box(ctx, P, R, arm, 0, legH, W - 2 * arm, Dd - backD, seatH - legH - 100, { hex: K.shade(sf.hex, -0.06), kind: sf.kind });
      for (let i = 0; i < n; i++) box(ctx, P, R, arm + i * cw + 6, 10, seatH - 100, cw - 12, Dd - backD - 20, 110, sf); // pagalvės
      for (let i = 0; i < n; i++) box(ctx, P, R, arm + i * cw + 10, Dd - backD - 150, seatH, cw - 20, 150, (H - seatH) * 0.82, { hex: K.shade(sf.hex, 0.04), kind: sf.kind }); // atlošo pagalvės
      box(ctx, P, R, W - arm, 0, legH, arm, Dd - backD, H * 0.68 - legH, sf);
      leg(ctx, P, R, lt * 0.5, lt * 0.3, legH, lt, legCol); leg(ctx, P, R, W - lt * 1.5, lt * 0.3, legH, lt, legCol);
    } else if (type === 'chair' || type === 'bench') {
      const seatZ = type === 'bench' ? H - 40 : Math.min(470, H * 0.55), th = 40, lt2 = Math.max(25, W * 0.06);
      const lsf = sf.kind === 'fabric' || sf.kind === 'leather' ? { hex: legCol, kind: /metal|plien/.test(t) ? 'metal' : 'wood' } : sf;
      leg(ctx, P, R, 20, Dd - lt2 - 20, seatZ, lt2, lsf.kind === 'metal' ? DARK : K.shade(lsf.hex, -0.1)); leg(ctx, P, R, W - lt2 - 20, Dd - lt2 - 20, seatZ, lt2, lsf.kind === 'metal' ? DARK : K.shade(lsf.hex, -0.1));
      if (type === 'chair') { box(ctx, P, R, 20, Dd - lt2 - 20, seatZ, lt2, lt2, H - seatZ, lsf, { noGrain: true }); box(ctx, P, R, W - lt2 - 20, Dd - lt2 - 20, seatZ, lt2, lt2, H - seatZ, lsf, { noGrain: true }); box(ctx, P, R, 20, Dd - lt2 - 10, H - 220, W - 40, 25, 200, sf); }
      box(ctx, P, R, 0, 0, seatZ, W, Dd, th, sf);
      leg(ctx, P, R, 20, 20, seatZ, lt2, lsf.kind === 'metal' ? DARK : K.shade(lsf.hex, -0.15)); leg(ctx, P, R, W - lt2 - 20, 20, seatZ, lt2, lsf.kind === 'metal' ? DARK : K.shade(lsf.hex, -0.15));
    } else if (type === 'table' || type === 'desk') {
      const th = Math.max(25, Math.min(50, H * 0.05)), round = D0.round || /apval|round/.test(t);
      if (round) {
        const c = P(W / 2, Dd / 2, 0), top = P(W / 2, Dd / 2, H - th), rx = W * k / 2 * 1.05, ry = Dd * k * OY * 1.2 + 2;
        ctx.fillStyle = legCol; ctx.fillRect(c[0] - lt * k, top[1], lt * 2 * k, c[1] - top[1]); ctx.beginPath(); ell(ctx, c[0], c[1], W * k * 0.25, ry * 0.4, 0, 0, 6.3); ctx.fill();
        ctx.fillStyle = K.shade(sf.hex, -0.2); ctx.beginPath(); ell(ctx, top[0], top[1], rx, ry, 0, 0, Math.PI); ctx.lineTo(top[0] - rx, top[1] - th * k); ell(ctx, top[0], top[1] - th * k, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
        ctx.fillStyle = K.shade(sf.hex, 0.12); ctx.beginPath(); ell(ctx, top[0], top[1] - th * k, rx, ry, 0, 0, 6.3); ctx.fill();
        if (sf.kind === 'wood') texFill(ctx, 'noise', 0.25);
      } else {
        const lsf = sf.kind === 'glass' ? { hex: DARK, kind: 'metal' } : { hex: legCol, kind: sf.kind === 'wood' ? 'wood' : 'matt' };
        leg(ctx, P, R, 40, Dd - lt - 40, H - th, lt, lsf.hex); leg(ctx, P, R, W - lt - 40, Dd - lt - 40, H - th, lt, lsf.hex);
        if (type === 'desk') { box(ctx, P, R, 0, 20, 0, W * 0.33, Dd - 40, H - th, { hex: K.shade(sf.hex, -0.02), kind: sf.kind }); const dz = [0.25, 0.55, 0.85]; dz.forEach((f) => { const a = P(W * 0.05, 20, (H - th) * f), b = P(W * 0.28, 20, (H - th) * f); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(a[0] + (b[0] - a[0]) * 0.35, a[1], (b[0] - a[0]) * 0.3, Math.max(1, 1.2)); }); }
        else leg(ctx, P, R, 40, 40, H - th, lt, lsf.hex);
        leg(ctx, P, R, W - lt - 40, 40, H - th, lt, lsf.hex);
        box(ctx, P, R, 0, 0, H - th, W, Dd, th, sf);
      }
    } else if (type === 'bed') {
      const baseH = Math.min(380, H * 0.35), headD = 80, mat = 200;
      box(ctx, P, R, 0, Dd - headD, 0, W, headD, H, sf); // galvūgalis
      box(ctx, P, R, 0, 0, 60, W, Dd - headD, baseH - 60, sf);
      box(ctx, P, R, 20, 20, baseH, W - 40, Dd - headD - 30, mat, { hex: '#f4f2ee', kind: 'fabric' }, { edge: true });
      const pw = (W - 120) / 2; [0, 1].forEach((i) => box(ctx, P, R, 40 + i * (pw + 40), Dd - headD - 450, baseH + mat, pw, 380, 120, { hex: '#fbfaf7', kind: 'fabric' }));
      const duv = R.mix(sf.hex, R.rng() < 0.5 ? '#d9d2c4' : '#7d8a94', 0.6);
      box(ctx, P, R, 10, 0, baseH - 20, W - 20, (Dd - headD) * 0.62, mat + 60, { hex: duv, kind: 'fabric' });
    } else if (type === 'shelf') {
      const th = Math.min(22, W * 0.1, H * 0.05), n = clamp(Math.round(H / 380), 2, 8), gap = (H - th) / n;
      box(ctx, P, R, 0, 0, 0, th, Dd, H, sf); // kairė
      box(ctx, P, R, th, Dd - 8, 0, W - 2 * th, 8, H, { hex: K.shade(sf.hex, -0.12), kind: 'matt' }); // galinė sienelė
      for (let i = 0; i <= n; i++) {
        const z = i * gap; box(ctx, P, R, th, 0, z, W - 2 * th, Dd - 8, th, sf);
        if (i < n) { // daiktai: knygos, dėžutė
          let x = th + 20; const r = R.rng, bk = Math.max(1, W / 1200); while (x < W - th - 80) { const bw = (25 + r() * 35) * bk, bh = Math.min(gap - th - 20, gap * (0.55 + r() * 0.35)); if (r() < 0.15) { x += (60 + r() * 80) * bk; continue; } box(ctx, P, R, x, Dd * 0.25, z + th, bw, Dd * 0.6, bh, { hex: ['#8b4b3e', '#3e5a74', '#c8b07a', '#5e6e55', '#e6e1d6', '#4a4a4f'][(r() * 6) | 0], kind: 'matt' }, { edge: false }); x += bw + 3 * bk; }
        }
      }
      box(ctx, P, R, W - th, 0, 0, th, Dd, H, sf);
    } else { // dėžiniai: spinta, komoda, TV spintelė
      const legH = type === 'wardrobe' ? 0 : type === 'tv' ? 120 : 100;
      if (legH) { leg(ctx, P, R, 40, Dd - lt - 40, legH, lt, legCol); leg(ctx, P, R, W - lt - 40, Dd - lt - 40, legH, lt, legCol); leg(ctx, P, R, 40, 30, legH, lt, legCol); leg(ctx, P, R, W - lt - 40, 30, legH, lt, legCol); }
      box(ctx, P, R, 0, 0, legH, W, Dd, H - legH, sf);
      const a = P(0, 0, legH), b = P(W, 0, H), fw = b[0] - a[0], fh = a[1] - b[1];
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(0.6, k * 6);
      const hndl = (x, y, vert) => { ctx.fillStyle = /juod|black/.test(t) || sf.kind !== 'wood' && R.lum(sf.hex) > 0.5 ? '#3a3a3c' : '#d9d6cf'; if (vert) ctx.fillRect(x - 1, y - fh * 0.06, Math.max(1.5, k * 14), fh * 0.12); else ctx.fillRect(x - fw * 0.06, y - 1, fw * 0.12, Math.max(1.5, k * 14)); };
      if (type === 'wardrobe') {
        const n = Math.max(2, Math.round(W / 500)); for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(a[0] + (fw * i) / n, b[1]); ctx.lineTo(a[0] + (fw * i) / n, a[1]); ctx.stroke(); }
        for (let i = 0; i < n; i++) hndl(a[0] + (fw * (i + (i % 2 ? 0.12 : 0.88))) / n, b[1] + fh * 0.48, true);
        if (/veidrod|mirror|stikl/.test(t)) { const g = ctx.createLinearGradient(a[0], b[1], a[0] + fw / n, a[1]); g.addColorStop(0, '#dfe7ea'); g.addColorStop(1, '#93a3a8'); ctx.fillStyle = g; ctx.fillRect(a[0] + fw * 0.03 / n, b[1] + fh * 0.03, fw / n * 0.94, fh * 0.94); }
      } else if (type === 'tv') {
        const n = W > 1400 ? 3 : 2; for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(a[0] + (fw * i) / n, b[1]); ctx.lineTo(a[0] + (fw * i) / n, a[1]); ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(a[0] + fw / n + 3, b[1] + 3, fw / n - 6, fh * 0.45); // atvira niša
        for (let i = 0; i < n; i++) if (i !== 1) hndl(a[0] + (fw * (i + 0.5)) / n, b[1] + fh * 0.2, false);
      } else {
        const n = Math.max(2, Math.min(6, Math.round((H - legH) / 220))), cols = W > 1100 ? 2 : 1;
        for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(a[0], b[1] + (fh * i) / n); ctx.lineTo(a[0] + fw, b[1] + (fh * i) / n); ctx.stroke(); }
        if (cols === 2) { ctx.beginPath(); ctx.moveTo(a[0] + fw / 2, b[1]); ctx.lineTo(a[0] + fw / 2, a[1]); ctx.stroke(); }
        for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) hndl(a[0] + (fw * (j + 0.5)) / cols, b[1] + (fh * (i + 0.45)) / n, false);
      }
    }
  }
  K.register('furniture', { label: 'Baldai', thumb: (ctx, it, s, R) => furnitureDraw(ctx, it, s, R) });

  /* ================= TEKSTILĖ ================= */
  function rugPattern(ctx, it, R, x, y, w, h, hex, round) {
    const t = txt(it), r = R.rng, c2 = K.shade(hex, R.lum(hex) > 0.55 ? -0.35 : 0.45), c3 = R.mix(hex, '#c9a36a', 0.5);
    ctx.save(); ctx.beginPath(); if (round) ell(ctx, x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 6.3); else ctx.rect(x, y, w, h);
    ctx.fillStyle = hex; ctx.fill(); ctx.clip();
    if (/juost|dryž|stripe/.test(t)) { const n = 5 + ((r() * 6) | 0); for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? c2 : c3; const yy = y + (h * (i + 0.5)) / n; ctx.fillRect(x, yy - h * 0.025, w, h * (0.02 + r() * 0.04)); } }
    else if (/berber|romb|marok|diamond/.test(t)) { const cw = Math.max(w / (3 + ((r() * 3) | 0)), h / 20, 2), ch = cw * 1.4; ctx.strokeStyle = c2; ctx.lineWidth = Math.max(1, cw * 0.06); ctx.beginPath(); for (let yy = y - ch; yy < y + h + ch; yy += ch) for (let xx = x - cw; xx < x + w + cw; xx += cw) { ctx.moveTo(xx, yy + ch / 2); ctx.lineTo(xx + cw / 2, yy); ctx.lineTo(xx + cw, yy + ch / 2); ctx.lineTo(xx + cw / 2, yy + ch); ctx.closePath(); } ctx.stroke(); }
    else if (/geometr|trikamp|kvadrat|abstr|rašt/.test(t)) { const n = 4 + ((r() * 3) | 0), cw = w / n, ch = h / clamp(Math.round(h / cw), 2, 16); for (let yy = y; yy < y + h; yy += ch) for (let xx = x; xx < x + w; xx += cw) { const q = r(); ctx.fillStyle = q < 0.33 ? c2 : q < 0.66 ? c3 : hex; ctx.beginPath(); if (r() < 0.5) { ctx.moveTo(xx, yy); ctx.lineTo(xx + cw, yy); ctx.lineTo(xx, yy + ch); } else { ctx.moveTo(xx + cw, yy + ch); ctx.lineTo(xx + cw, yy); ctx.lineTo(xx, yy + ch); } ctx.fill(); } }
    else if (!round) { ctx.strokeStyle = K.shade(hex, -0.15); ctx.lineWidth = Math.max(1, w * 0.02); ctx.strokeRect(x + w * 0.06, y + h * 0.05, w * 0.88, h * 0.9); }
    else { ctx.strokeStyle = K.shade(hex, -0.15); ctx.lineWidth = Math.max(1, w * 0.02); ctx.beginPath(); ell(ctx, x + w / 2, y + h / 2, w * 0.4, h * 0.4, 0, 0, 6.3); ctx.stroke(); }
    ctx.beginPath(); ctx.rect(x, y, w, h); texFill(ctx, /kilpin|aukšto|shaggy|plauk/.test(t) ? 'terry' : 'weave', 0.55);
    ctx.restore();
  }
  function textile(ctx, it, s, R) {
    studio(ctx, s, R);
    const t = txt(it), D0 = dimsOf(it), hex = col(it, '#c9bfae'), r = R.rng;
    if (/užuolaid|portjer|curtain|užuol/.test(t)) {
      const W = dv(D0.w, 1400), H = dv(D0.h, 2600), F = fitFront(s, W * 1.15, H, 0.82, 0.92), w = W * F.k, h = H * F.k, x0 = (s - w) / 2, y0 = F.y0 - h;
      ctx.fillStyle = '#6e6f72'; ctx.fillRect(x0 - w * 0.08, y0 - 3, w * 1.16, Math.max(2, 3)); // karnizas
      const panels = /vienas|1 vnt/.test(t) ? 1 : 2, pw = w / panels / (panels === 2 ? 1.05 : 1), sheer = /permatom|tiul|šifon|sheer|lin/.test(t);
      for (let p = 0; p < panels; p++) {
        const px = p === 0 ? x0 : x0 + w - pw, g = ctx.createLinearGradient(px, 0, px + pw, 0), folds = Math.max(4, Math.round(pw / (s * 0.045)));
        for (let i = 0; i <= folds * 2; i++) g.addColorStop(i / (folds * 2), i % 2 ? K.shade(hex, -0.2) : K.shade(hex, 0.12));
        ctx.save(); ctx.globalAlpha = sheer ? 0.75 : 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px + pw, y0); ctx.lineTo(px + pw + (p ? 0 : -pw * 0.05), y0 + h); ctx.lineTo(px + (p ? pw * 0.05 : 0), y0 + h); ctx.closePath(); ctx.fill(); texFill(ctx, 'weave', 0.3); ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(px, y0 + h - Math.max(2, h * 0.025), pw, Math.max(2, h * 0.025));
        for (let i = 0; i < folds; i++) { ctx.fillStyle = '#8b8c90'; ctx.fillRect(px + (pw * (i + 0.5)) / folds - 1, y0 - 4, 2, 4); }
      }
      return;
    }
    if (/pagalv|cushion|pillow/.test(t) && !/patalyn|užval/.test(t)) return cushion(ctx, it, s, R, hex);
    if (/rankšluos|towel/.test(t)) {
      const W = dv(D0.w, 500), H = dv(D0.h, 900), n = 3, fw = W * 0.6, fh = Math.max(40, H * 0.08), F = fitFront(s, fw * 1.2, fh * n * 1.15, 0.7, 0.85), k = F.k, w = fw * k, bh = fh * k;
      shadow(ctx, s / 2, F.y0, w * 0.65, s * 0.035, 0.3);
      for (let i = 0; i < n; i++) {
        const y = F.y0 - (i + 1) * bh * 1.05, x = s / 2 - w / 2 + (r() - 0.5) * w * 0.06, c = i === 1 && /rinkin|komplekt/.test(t) ? K.shade(hex, -0.15) : hex;
        rrect(ctx, x, y, w, bh, bh * 0.45); ctx.fillStyle = R.litFill(ctx, c, x, y, w, bh, 0.15); ctx.fill(); texFill(ctx, 'terry', 0.3);
        ctx.fillStyle = K.shade(c, -0.12); ctx.fillRect(x + w * 0.15, y + bh * 0.2, w * 0.05, bh * 0.6); ctx.fillRect(x + w * 0.24, y + bh * 0.2, w * 0.02, bh * 0.6);
      }
      return;
    }
    if (/patalyn|antklod|užval|pled|bedding|paklod/.test(t)) {
      const W = dv(D0.w, 2000), H = dv(D0.h, 2200), F = fitFront(s, W, H, 0.78, 0.9), w = W * F.k, h = H * F.k, x0 = (s - w) / 2, y0 = F.y0 - h;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = s * 0.03; ctx.shadowOffsetY = s * 0.01; ctx.fillStyle = hex; rrect(ctx, x0, y0, w, h, w * 0.03); ctx.fill(); ctx.restore();
      rugPattern(ctx, it, R, x0, y0 + h * 0.3, w, h * 0.7, hex, false);
      ctx.fillStyle = K.shade(hex, 0.18); rrect(ctx, x0, y0 + h * 0.22, w, h * 0.14, h * 0.03); ctx.fill(); texFill(ctx, 'weave', 0.4); // atlenkimas
      const pc = /pled/.test(t) ? null : K.shade(hex, 0.1);
      if (pc) [0, 1].forEach((i) => { const px = x0 + w * 0.06 + i * w * 0.47, pw = w * 0.41; rrect(ctx, px, y0 + h * 0.03, pw, h * 0.16, h * 0.05); ctx.fillStyle = R.litFill(ctx, pc, px, y0, pw, h * 0.16, 0.12); ctx.fill(); texFill(ctx, 'weave', 0.35); });
      if (/pled/.test(t)) { ctx.strokeStyle = K.shade(hex, -0.2); ctx.lineWidth = 1; for (let x = x0; x < x0 + w; x += 3) { ctx.beginPath(); ctx.moveTo(x, y0 + h); ctx.lineTo(x, y0 + h + s * 0.03); ctx.stroke(); } }
      return;
    }
    // kilimas (numatytasis)
    const round = D0.round || /apval|round/.test(t), W = dv(D0.w, 1600), H = round ? dv(D0.h, W) : dv(D0.h, 2300);
    const F = fitFront(s, W, H, 0.8, 0.9), w = W * F.k, h = H * F.k, x0 = (s - w) / 2, y0 = (s - h) / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = s * 0.03; ctx.shadowOffsetY = s * 0.012; ctx.fillStyle = hex; ctx.beginPath(); if (round) ell(ctx, s / 2, s / 2, w / 2, h / 2, 0, 0, 6.3); else ctx.rect(x0, y0, w, h); ctx.fill(); ctx.restore();
    rugPattern(ctx, it, R, x0, y0, w, h, hex, round);
    if (!round && /berber|kutas|fringe|marok/.test(t)) { ctx.strokeStyle = K.shade(hex, 0.25); ctx.lineWidth = 1; for (let x = x0 + 1; x < x0 + w; x += 2.5) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 - s * 0.025); ctx.moveTo(x, y0 + h); ctx.lineTo(x, y0 + h + s * 0.025); ctx.stroke(); } }
  }
  function cushion(ctx, it, s, R, hex) {
    const D0 = dimsOf(it), W = dv(D0.w, 450), H = dv(D0.h, W), F = fitFront(s, W, H, 0.66, 0.84), w = W * F.k, h = H * F.k, x0 = (s - w) / 2, y0 = F.y0 - h, b = Math.min(w, h) * 0.1;
    shadow(ctx, s / 2, F.y0, w * 0.6, s * 0.04, 0.3);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(s / 2, y0 + b, x0 + w, y0); ctx.quadraticCurveTo(x0 + w - b, y0 + h / 2, x0 + w, y0 + h); ctx.quadraticCurveTo(s / 2, y0 + h - b, x0, y0 + h); ctx.quadraticCurveTo(x0 + b, y0 + h / 2, x0, y0); ctx.closePath();
    const g = rg(ctx, s / 2 - w * 0.15, y0 + h * 0.35, 0, s / 2, y0 + h / 2, w * 0.7); g.addColorStop(0, K.shade(hex, 0.18)); g.addColorStop(1, K.shade(hex, -0.25)); ctx.fillStyle = g; ctx.fill();
    if (/juost|dryž|stripe/.test(txt(it))) { ctx.save(); ctx.clip(); ctx.fillStyle = K.shade(hex, -0.3); for (let i = 1; i < 6; i += 2) ctx.fillRect(x0, y0 + (h * i) / 6, w, h / 12); ctx.restore(); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(s / 2, y0 + b, x0 + w, y0); ctx.quadraticCurveTo(x0 + w - b, y0 + h / 2, x0 + w, y0 + h); ctx.quadraticCurveTo(s / 2, y0 + h - b, x0, y0 + h); ctx.quadraticCurveTo(x0 + b, y0 + h / 2, x0, y0); ctx.closePath(); }
    texFill(ctx, R.matClass(it.material) === 'fabric' && /aksom|velvet/.test(txt(it)) ? 'noise' : 'weave', 0.5);
    ctx.strokeStyle = K.shade(hex, -0.3); ctx.lineWidth = Math.max(1, s * 0.012); ctx.stroke();
  }
  K.register('textile', { label: 'Tekstilė', thumb: textile });

  /* ================= DEKORAS ================= */
  /** Sukimosi kūno siluetas: profilis [[aukštis 0..1, spindulys 0..1]], cilindrinis apšvietimas. */
  function lathe(ctx, cx, by, w, h, prof, hex, kind) {
    const pts = prof.map(([z, r]) => [r * w / 2, by - z * h]);
    ctx.beginPath(); ctx.moveTo(cx - pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i], my = (p0[1] + p1[1]) / 2; ctx.bezierCurveTo(cx - p0[0], my, cx - p1[0], my, cx - p1[0], p1[1]); }
    ctx.lineTo(cx + pts[pts.length - 1][0], pts[pts.length - 1][1]);
    for (let i = pts.length - 1; i > 0; i--) { const p0 = pts[i], p1 = pts[i - 1], my = (p0[1] + p1[1]) / 2; ctx.bezierCurveTo(cx + p0[0], my, cx + p1[0], my, cx + p1[0], p1[1]); }
    ctx.closePath();
    const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0), gl = kind === 'gloss' || kind === 'glass';
    g.addColorStop(0, K.shade(hex, -0.35)); g.addColorStop(0.28, K.shade(hex, gl ? 0.35 : 0.12)); g.addColorStop(0.36, K.shade(hex, gl ? 0.12 : 0.08)); g.addColorStop(1, K.shade(hex, -0.42));
    ctx.save(); if (kind === 'glass') ctx.globalAlpha = 0.6; ctx.fillStyle = g; ctx.fill(); if (kind === 'concrete' || kind === 'stone' || kind === 'matt') texFill(ctx, 'noise', 0.25); ctx.restore();
    const top = pts[pts.length - 1]; ctx.beginPath(); ell(ctx, cx, top[1], top[0], Math.max(1, top[0] * 0.25), 0, 0, 6.3); ctx.fillStyle = K.shade(hex, -0.5); ctx.fill();
  }
  function plant(ctx, R, cx, by, w, h, hex, kind) {
    const r = R.rng, g1 = hex || '#4f7a45', n = kind === 'tall' ? 14 : 22;
    if (kind === 'tall') { ctx.strokeStyle = '#6b5236'; ctx.lineWidth = Math.max(1, w * 0.04); ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + w * 0.03, by - h * 0.7); ctx.stroke(); }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * (kind === 'tall' ? 2.2 : 2.8), len = h * (0.35 + r() * 0.55), ox = cx + (kind === 'tall' ? (r() - 0.5) * w * 0.3 : 0), oy = kind === 'tall' ? by - h * (0.35 + r() * 0.5) : by;
      const ex = ox + Math.cos(a) * len * (kind === 'tall' ? 0.5 : 0.7), ey = oy + Math.sin(a) * len * (kind === 'tall' ? 0.5 : 1);
      ctx.fillStyle = K.shade(g1, (r() - 0.5) * 0.4); ctx.beginPath(); ctx.moveTo(ox, oy);
      const nx = -(ey - oy) * 0.18, ny = (ex - ox) * 0.18; ctx.quadraticCurveTo((ox + ex) / 2 + nx, (oy + ey) / 2 + ny, ex, ey); ctx.quadraticCurveTo((ox + ex) / 2 - nx, (oy + ey) / 2 - ny, ox, oy); ctx.fill();
    }
  }
  function decor(ctx, it, s, R) {
    studio(ctx, s, R);
    const t = txt(it), D0 = dimsOf(it), mc = R.matClass(it.material), r = R.rng;
    if (/veidrod|mirror/.test(t)) return mirror(ctx, it, s, R, /led/.test(t));
    if (/pagalv|cushion/.test(t)) return cushion(ctx, it, s, R, col(it, '#c9bfae'));
    if (/laikrod|clock/.test(t)) {
      const W = dv(D0.w, 400), rr = s * 0.36 * Math.min(1, 0.6 + W / 1000), cx = s / 2, cy = s * 0.48, hex = col(it, '#2b2b2e');
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = s * 0.04; ctx.shadowOffsetY = s * 0.015; ctx.beginPath(); arc(ctx, cx, cy, rr, 0, 6.3); ctx.fillStyle = mc === 'wood' ? hex : K.shade(hex, -0.1); ctx.fill(); ctx.restore();
      if (mc === 'wood') { ctx.save(); ctx.beginPath(); arc(ctx, cx, cy, rr, 0, 6.3); ctx.clip(); R.wood(ctx, cx - rr, cy - rr, rr * 2, rr * 2, hex, R.rng, 0.6); ctx.restore(); }
      const face = R.lum(hex) < 0.35 && mc !== 'wood' ? '#f4f2ec' : '#fbfaf6'; ctx.beginPath(); arc(ctx, cx, cy, rr * 0.88, 0, 6.3); ctx.fillStyle = face; ctx.fill();
      ctx.strokeStyle = '#2b2b2e'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, l = i % 3 ? 0.08 : 0.15; ctx.lineWidth = i % 3 ? Math.max(0.8, s * 0.008) : Math.max(1.2, s * 0.016); ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * rr * 0.8, cy - Math.cos(a) * rr * 0.8); ctx.lineTo(cx + Math.sin(a) * rr * (0.8 - l), cy - Math.cos(a) * rr * (0.8 - l)); ctx.stroke(); }
      const hh = (r() * 12) | 0, mm = (r() * 60) | 0, ha = ((hh + mm / 60) / 12) * Math.PI * 2, ma = (mm / 60) * Math.PI * 2; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, s * 0.022); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * rr * 0.45, cy - Math.cos(ha) * rr * 0.45); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.014); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * rr * 0.7, cy - Math.cos(ma) * rr * 0.7); ctx.stroke();
      ctx.strokeStyle = '#b8403a'; ctx.lineWidth = Math.max(0.7, s * 0.006); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma + 2) * rr * 0.75, cy - Math.cos(ma + 2) * rr * 0.75); ctx.stroke();
      return;
    }
    if (/žvak|candle/.test(t)) {
      const H = dv(D0.h !== D0.w ? D0.h : 0, 250), W = dv(D0.w, 100), F = fitFront(s, Math.max(W, H * 0.5), H + 120, 0.72, 0.88), k = F.k, cx = s / 2, by = F.y0, m = /metal|žalvar|aukso|juod|chrom/.test(t) ? metalOf(it) : null, hex = col(it, m ? m.base : '#e8e2d6');
      shadow(ctx, cx, by, W * k * 0.8, s * 0.03, 0.3);
      lathe(ctx, cx, by, W * k, H * k, [[0, 1], [0.08, 0.95], [0.14, 0.35], [0.7, 0.25], [0.85, 0.55], [1, 0.6]], hex, m ? 'gloss' : mc);
      const cw = W * k * 0.42, ch = 110 * k, ty = by - H * k; ctx.fillStyle = R.litFill(ctx, '#f6f1e6', cx - cw / 2, ty - ch, cw, ch, 0.1); ctx.fillRect(cx - cw / 2, ty - ch, cw, ch);
      const fl = rg(ctx, cx, ty - ch - s * 0.03, 0, cx, ty - ch - s * 0.03, s * 0.09); fl.addColorStop(0, 'rgba(255,220,140,0.65)'); fl.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = fl; ctx.fillRect(cx - s * 0.1, ty - ch - s * 0.13, s * 0.2, s * 0.2);
      ctx.fillStyle = '#ffb030'; ctx.beginPath(); ell(ctx, cx, ty - ch - s * 0.025, Math.max(1, s * 0.012), Math.max(2, s * 0.028), 0, 0, 6.3); ctx.fill();
      return;
    }
    if (/augal|vazon|gėl|plant|monster|fikus|kaktus/.test(t) && !/vaza\b/.test(t)) {
      const H = dv(D0.h !== D0.w ? D0.h : 0, 700), W = dv(D0.w, 300), F = fitFront(s, Math.max(W * 1.6, H * 0.6), H, 0.82, 0.9), k = F.k, cx = s / 2, by = F.y0, ph = Math.min(H * 0.4, W * 1.0) * k;
      shadow(ctx, cx, by, W * k * 0.7, s * 0.03, 0.32);
      const tall = H > W * 2.5 || /fikus|medel|palm/.test(t), kakt = /kaktus/.test(t);
      if (kakt) { ctx.fillStyle = '#5c8a4f'; rrect(ctx, cx - W * k * 0.2, by - H * k, W * k * 0.4, H * k - ph * 0.6, W * k * 0.2); ctx.fill(); ctx.strokeStyle = '#46703c'; ctx.lineWidth = 1; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * W * k * 0.1, by - H * k + 5); ctx.lineTo(cx + i * W * k * 0.1, by - ph); ctx.stroke(); } }
      else plant(ctx, R, cx, by - ph * 0.9, W * k * 1.6, H * k - ph * 0.8, null, tall ? 'tall' : 'bush');
      const pot = given(it) ? it.hex : '#d8d2c8'; lathe(ctx, cx, by, W * k, ph, [[0, 0.75], [0.9, 1], [1, 1]], pot, mc === 'matt' ? 'concrete' : mc);
      ctx.beginPath(); ell(ctx, cx, by - ph, W * k * 0.46, Math.max(1, W * k * 0.1), 0, 0, 6.3); ctx.fillStyle = '#4a3a2c'; ctx.fill();
      return;
    }
    if (/krepš|pintin|basket/.test(t)) {
      const W = dv(D0.w, 400), H = dv(D0.h !== D0.w ? D0.h : 0, 350), F = fitFront(s, W, H * 1.25, 0.72, 0.88), k = F.k, cx = s / 2, by = F.y0, w = W * k, h = H * k, hex = col(it, '#c5a77a');
      shadow(ctx, cx, by, w * 0.6, s * 0.035, 0.3);
      ctx.strokeStyle = K.shade(hex, -0.2); ctx.lineWidth = Math.max(2, s * 0.025); ctx.beginPath(); ell(ctx, cx, by - h, w * 0.32, h * 0.32, 0, Math.PI, 0); ctx.stroke(); // rankena
      ctx.beginPath(); ctx.moveTo(cx - w / 2, by - h); ctx.lineTo(cx + w / 2, by - h); ctx.lineTo(cx + w * 0.4, by); ctx.lineTo(cx - w * 0.4, by); ctx.closePath();
      ctx.fillStyle = R.litFill(ctx, hex, cx - w / 2, by - h, w, h, 0.15); ctx.fill(); ctx.save(); ctx.clip();
      ctx.strokeStyle = K.shade(hex, -0.25); ctx.lineWidth = 1; const st = Math.max(3, h / 9); for (let y = by - h; y < by; y += st) { ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx + w / 2, y); ctx.stroke(); }
      for (let x = cx - w / 2; x < cx + w / 2; x += st * 1.2) for (let y = by - h, i = 0; y < by; y += st, i++) { ctx.fillStyle = (i + Math.round(x / st)) % 2 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(x, y, st * 0.6, st); }
      ctx.restore(); ctx.beginPath(); ell(ctx, cx, by - h, w / 2, Math.max(1, h * 0.08), 0, 0, 6.3); ctx.fillStyle = K.shade(hex, -0.35); ctx.fill();
      return;
    }
    // vaza (numatytoji): siluetas iš proporcijų
    const H = dv(D0.h !== D0.w ? D0.h : 0, 300), W = dv(D0.w, 160), F = fitFront(s, W * 1.15, H, 0.74, 0.88), k = F.k, cx = s / 2, by = F.y0;
    const hex = col(it, ['#d9d3c7', '#6f8a8a', '#b86a4a', '#2f3338'][(r() * 4) | 0]), slim = H / W;
    const belly = 0.25 + r() * 0.35, neck = slim > 2 ? 0.35 + r() * 0.2 : 0.55 + r() * 0.3, lip = neck + 0.05 + r() * 0.15;
    const prof = /cilindr|tiesi/.test(t) ? [[0, 0.95], [1, 0.95]] : /butel|bottle/.test(t) ? [[0, 0.85], [0.55, 1], [0.75, 0.3], [1, 0.32]] : [[0, 0.55 + r() * 0.2], [belly, 1], [0.8, neck], [1, lip]];
    shadow(ctx, cx, by, W * k * 0.7, s * 0.03, 0.32);
    lathe(ctx, cx, by, W * k, H * k, prof, hex, mc === 'matt' && /keram|porcel/.test(t) ? 'gloss' : mc);
    if (/šak|gėl|flower/.test(t)) { ctx.strokeStyle = '#6b5a3c'; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(cx, by - H * k); ctx.lineTo(cx + (r() - 0.5) * W * k * 1.5, by - H * k * (1.4 + r() * 0.4)); ctx.stroke(); } }
  }
  K.register('decor', { label: 'Dekoras', thumb: decor });

  /* ================= SODAS ================= */
  function paving(ctx, it, s, R) {
    const t = txt(it), hex = col(it, '#9a948a'), r = R.rng, D0 = dimsOf(it), U = dv(D0.w, 200), V = dv(D0.h !== D0.w ? D0.h : 0, /kvadrat|square/.test(t) ? U : U / 2);
    const sc = s / (U * 4.5), u = clamp(U * sc, s / 40, s), v = clamp(V * sc, s / 40, s), joint = Math.max(1, s * 0.008);
    ctx.fillStyle = K.shade(hex, -0.45); ctx.fillRect(0, 0, s, s);
    const stone = (x, y, w, h) => { const c = K.shade(hex, (r() - 0.5) * 0.22); ctx.fillStyle = c; rrect(ctx, x + joint / 2, y + joint / 2, w - joint, h - joint, Math.max(0.5, joint)); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + joint / 2, y + joint / 2, w - joint, Math.max(1, joint * 0.7)); };
    if (/eglut|herring/.test(t)) {
      ctx.save(); ctx.translate(s / 2, s / 2); ctx.rotate(Math.PI / 4);
      for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) { const x = i * v + j * v, y = j * v - i * v; stone(x, y, u, v); stone(x + u - v, y + v - u, v, u); }
      ctx.restore();
    } else if (/senamiest|atsitikt|random|įvair|nereguliar/.test(t)) {
      for (let y = 0; y < s; y += v) { let x = -r() * u; while (x < s) { const w = u * (0.5 + r() * 0.9); stone(x, y, w, v); x += w; } }
    } else if (/kvadrat|plokšt|square/.test(t)) {
      for (let y = 0; y < s; y += v) for (let x = 0; x < s; x += u) stone(x, y, u, v);
    } else { // perrišta (pusplytė)
      for (let y = 0, row = 0; y < s; y += v, row++) for (let x = row % 2 ? -u / 2 : 0; x < s; x += u) stone(x, y, u, v);
    }
    const g = ctx.createLinearGradient(0, 0, s, s); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.15)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  }
  function garden(ctx, it, s, R) {
    const t = txt(it), D0 = dimsOf(it), r = R.rng, mc = R.matClass(it.material);
    if (/trinkel|grindini|plytel|plokšt.*(takui|tak)|paving/.test(t)) return paving(ctx, it, s, R);
    if (/teras\S* lent|terasin|deck/.test(t)) return decking(ctx, it, s, R);
    if (/gult|šezlong|lounger/.test(t)) return lounger(ctx, it, s, R);
    if (/kėdė|kede|fotel|chair/.test(t)) return furnitureDraw(ctx, it, s, R, /fotel/.test(t) ? 'armchair' : 'chair');
    if (/suol|bench/.test(t)) return furnitureDraw(ctx, it, s, R, 'bench');
    if (/stal|table/.test(t)) return furnitureDraw(ctx, it, s, R, 'table');
    if (/sofa|baldų kompl|komplekt/.test(t)) return furnitureDraw(ctx, it, s, R, 'sofa');
    studio(ctx, s, R, '#eef2ee', '#dfe5dc');
    if (/pavėsin|pergol|gazebo/.test(t)) return pergola(ctx, it, s, R);
    if (/šiltnam|greenhouse/.test(t)) {
      const W = dv(D0.w, 3000), Dd = dv(D0.h !== D0.w ? D0.h : 0, 2000), H = dv(D0.d, 2200), P = projFor(s, W, Dd, H * 1.0, 0.8), wall = H * 0.62;
      shadowUnder(ctx, P, R, 0.2);
      const fr = metalOf(it, given(it) ? { base: it.hex, hi: K.shade(it.hex, 0.4), lo: K.shade(it.hex, -0.3) } : { base: '#4a5a4a', hi: '#8a9a8a', lo: '#2a352a' });
      const glass = (pts) => { poly(ctx, pts); ctx.fillStyle = 'rgba(200,230,230,0.35)'; ctx.fill(); ctx.strokeStyle = fr.base; ctx.lineWidth = Math.max(1, 30 * P.k); ctx.stroke(); };
      // galinė, kairė, stogas, priekis, dešinė
      glass([P(0, Dd, 0), P(W, Dd, 0), P(W, Dd, wall), P(0, Dd, wall)]);
      glass([P(0, 0, 0), P(0, Dd, 0), P(0, Dd, wall), P(0, Dd / 2, H), P(0, 0, wall)].map((p, i) => (i === 3 ? P(0, Dd / 2, H) : p)));
      plant(ctx, R, P(W * 0.3, Dd * 0.4, 0)[0], P(0, Dd * 0.4, 0)[1], W * P.k * 0.3, wall * P.k * 0.6, '#5f8f4f', 'bush');
      plant(ctx, R, P(W * 0.7, Dd * 0.4, 0)[0], P(0, Dd * 0.4, 0)[1], W * P.k * 0.3, wall * P.k * 0.5, '#6f9a52', 'bush');
      glass([P(0, Dd, wall), P(W, Dd, wall), P(W, Dd / 2, H), P(0, Dd / 2, H)]);
      glass([P(0, 0, wall), P(W, 0, wall), P(W, Dd / 2, H), P(0, Dd / 2, H)]);
      const n = Math.max(2, Math.round(W / 700)); for (let i = 0; i < n; i++) glass([P((W * i) / n, 0, 0), P((W * (i + 1)) / n, 0, 0), P((W * (i + 1)) / n, 0, wall), P((W * i) / n, 0, wall)]);
      glass([P(W, 0, 0), P(W, Dd, 0), P(W, Dd, wall), P(W, Dd / 2, H), P(W, 0, wall)]);
      return;
    }
    if (/tvor|fence|segment/.test(t)) {
      const W = dv(D0.w, 2000), H = dv(D0.h !== D0.w ? D0.h : 0, 1500), F = fitFront(s, W * 1.1, H, 0.86, 0.9), k = F.k, x0 = (s - W * k) / 2, by = F.y0, w = W * k, h = H * k, hex = col(it, mc === 'metal' ? '#3c3f42' : '#8c6a48');
      ctx.fillStyle = '#c8d3bf'; ctx.fillRect(0, by, s, s - by);
      const post = Math.max(3, 90 * k); ctx.fillStyle = K.shade(hex, -0.25);
      if (/tinkl|3d|panel|segmentin/.test(t) || mc === 'metal' && !/lamel|lent/.test(t)) { // 3D tinklo segmentas
        ctx.strokeStyle = hex; ctx.lineWidth = Math.max(1, 6 * k); const st = Math.max(3, 200 * k * 0.5); for (let x = x0; x <= x0 + w; x += st) { ctx.beginPath(); ctx.moveTo(x, by - h); ctx.lineTo(x, by); ctx.stroke(); } for (let y = by - h; y <= by; y += st * 2.5) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke(); }
        ctx.lineWidth = Math.max(1, 10 * k); [0.3, 0.75].forEach((f) => { ctx.beginPath(); ctx.moveTo(x0, by - h * f); for (let x = x0; x <= x0 + w; x += st) ctx.lineTo(x, by - h * f + (((x - x0) / st) % 2 ? st * 0.2 : 0)); ctx.stroke(); });
      } else if (/horizont|lamel|žaliuz/.test(t)) {
        const n = Math.max(5, Math.round(H / 120)), bh = (h / n) * 0.82; for (let i = 0; i < n; i++) { const y = by - h + (i * h) / n; if (mc === 'wood' || !given(it)) R.wood(ctx, x0, y, w, bh, hex, R.rng, 0.5); else { ctx.fillStyle = R.litFill(ctx, hex, x0, y, w, bh, 0.12); ctx.fillRect(x0, y, w, bh); } }
      } else {
        const bw = Math.max(3, 100 * k), gap = Math.max(1, 25 * k); for (let x = x0; x < x0 + w - bw / 2; x += bw + gap) { ctx.save(); ctx.translate(x, by); ctx.rotate(-Math.PI / 2); R.wood(ctx, 0, 0, h * (0.97 + r() * 0.03), bw, hex, R.rng, 0.4); ctx.restore(); }
        ctx.fillStyle = K.shade(hex, -0.15); [0.18, 0.78].forEach((f) => ctx.fillRect(x0, by - h * f, w, Math.max(2, 50 * k)));
      }
      ctx.fillStyle = K.shade(hex, -0.3); ctx.fillRect(x0 - post / 2, by - h * 1.04, post, h * 1.04); ctx.fillRect(x0 + w - post / 2, by - h * 1.04, post, h * 1.04);
      return;
    }
    if (/grili|grill|bbq|kepsn/.test(t)) {
      const gas = /duj|gas/.test(t), W = dv(D0.w, gas ? 1200 : 570), H = dv(D0.h !== D0.w ? D0.h : 0, gas ? 1150 : 950), Dd = dv(D0.d, gas ? 550 : 570), hex = col(it, '#232426');
      if (gas) { const P = projFor(s, W, Dd, H); shadowUnder(ctx, P, R); const sf = { hex, kind: 'matt' }; box(ctx, P, R, W * 0.2, 0, 0, W * 0.6, Dd, H * 0.75, sf); box(ctx, P, R, 0, 0, H * 0.72, W, Dd, 40, { hex: '#9fa3a8', kind: 'metal' }); box(ctx, P, R, W * 0.2, 0, H * 0.75, W * 0.6, Dd, H * 0.25, { hex: '#b5b8bc', kind: 'metal' }); const a = P(W * 0.3, 0, H * 0.92), b = P(W * 0.7, 0, H * 0.92); ctx.strokeStyle = '#ddd'; ctx.lineWidth = Math.max(1.5, 20 * P.k); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); return; }
      const F = fitFront(s, W * 1.2, H, 0.8, 0.9), k = F.k, cx = s / 2, by = F.y0, rr = W * k / 2, cy = by - H * k * 0.62;
      shadow(ctx, cx, by, rr * 1.2, s * 0.035, 0.3);
      ctx.strokeStyle = '#5e6166'; ctx.lineWidth = Math.max(1.5, 20 * k); [-0.7, 0, 0.7].forEach((f) => { ctx.beginPath(); ctx.moveTo(cx + f * rr * 0.5, cy + rr * 0.5); ctx.lineTo(cx + f * rr * 1.05, by); ctx.stroke(); });
      ctx.fillStyle = '#c0c3c7'; ctx.beginPath(); ell(ctx, cx, by - H * k * 0.12, rr * 0.55, rr * 0.08, 0, 0, 6.3); ctx.fill();
      const g = rg(ctx, cx - rr * 0.4, cy - rr * 0.5, rr * 0.1, cx, cy, rr * 1.2); g.addColorStop(0, K.shade(hex, 0.45)); g.addColorStop(1, K.shade(hex, -0.3)); ctx.fillStyle = g;
      ctx.beginPath(); arc(ctx, cx, cy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, s * 0.006); ctx.beginPath(); ctx.moveTo(cx - rr, cy); ctx.lineTo(cx + rr, cy); ctx.stroke();
      ctx.fillStyle = '#c0c3c7'; ctx.fillRect(cx - rr * 0.2, cy - rr * 1.08, rr * 0.4, Math.max(2, rr * 0.08));
      return;
    }
    if (/šviestuv|žibint|lempa|light|lamp|stulpel/.test(t)) {
      const wallm = /sienin|fasad/.test(t), H = dv(D0.h !== D0.w ? D0.h : 0, wallm ? 300 : 700), W = dv(D0.w, wallm ? 150 : 160), F = fitFront(s, Math.max(W * 2.2, H * 0.5), H, 0.78, wallm ? 0.75 : 0.9), k = F.k, cx = s / 2, by = F.y0;
      const m = metalOf(it, { base: col(it, '#2f3134'), hi: K.shade(col(it, '#2f3134'), 0.35), lo: '#151617' }), w = W * k, h = H * k;
      const glow = rg(ctx, cx, by - h * 0.85, 0, cx, by - h * 0.85, s * 0.35); glow.addColorStop(0, 'rgba(255,214,140,0.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, s, s);
      if (wallm) { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(cx - w * 0.3, by - h, w * 0.6, h); }
      else shadow(ctx, cx, by, w * 0.9, s * 0.03, 0.3);
      ctx.fillStyle = metalGrad(ctx, m, cx - w / 2, 0, cx + w / 2, 0); ctx.fillRect(cx - w / 2, by - h, w, h * 0.12); // dangtelis
      ctx.fillStyle = '#ffe9b8'; ctx.fillRect(cx - w * 0.42, by - h * 0.88, w * 0.84, h * 0.2); // šviečianti dalis
      ctx.fillStyle = metalGrad(ctx, m, cx - w / 2, 0, cx + w / 2, 0); ctx.fillRect(cx - w / 2, by - h * 0.68, w, h * (wallm ? 0.2 : 0.68)); // korpusas
      return;
    }
    if (/medis|medel|tree|tuj|eglė|pušis|krūm|bush|gyvatvor|augal|plant|žol/.test(t) && !/vazon/.test(t)) {
      const H = dv(D0.h !== D0.w ? D0.h : 0, /krūm|bush|žol/.test(t) ? 1000 : 4000), W = dv(D0.w, H * 0.6), F = fitFront(s, W, H, 0.82, 0.9), k = F.k, cx = s / 2, by = F.y0, w = W * k, h = H * k, green = col(it, '#4f7a45');
      shadow(ctx, cx, by, w * 0.55, s * 0.04, 0.3);
      const blob = (x, y, rr, c) => { const g = rg(ctx, x - rr * 0.3, y - rr * 0.4, rr * 0.1, x, y, rr); g.addColorStop(0, K.shade(c, 0.2)); g.addColorStop(1, K.shade(c, -0.3)); ctx.fillStyle = g; ctx.beginPath(); arc(ctx, x, y, rr, 0, 6.3); ctx.fill(); };
      if (/tuj|eglė|kūgi|conifer|kadag/.test(t)) { ctx.fillStyle = '#5b4632'; ctx.fillRect(cx - w * 0.04, by - h * 0.1, w * 0.08, h * 0.1); const n = 7; for (let i = 0; i < n; i++) { const y1 = by - h * 0.08 - (h * 0.92 * i) / n, ww = w * (1 - i / n) * 0.55; ctx.fillStyle = K.shade(green, -0.2 + i * 0.04); ctx.beginPath(); ctx.moveTo(cx - ww, y1); ctx.lineTo(cx, y1 - h * 0.3); ctx.lineTo(cx + ww, y1); ctx.closePath(); ctx.fill(); } return; }
      if (/medis|medel|tree/.test(t)) { ctx.fillStyle = '#6a5038'; ctx.beginPath(); ctx.moveTo(cx - w * 0.05, by); ctx.lineTo(cx - w * 0.025, by - h * 0.5); ctx.lineTo(cx + w * 0.025, by - h * 0.5); ctx.lineTo(cx + w * 0.05, by); ctx.fill(); for (let i = 0; i < 16; i++) blob(cx + (r() - 0.5) * w * 0.6, by - h * (0.55 + r() * 0.3), w * (0.14 + r() * 0.1), green); return; }
      for (let i = 0; i < 14; i++) blob(cx + (r() - 0.5) * w * 0.7, by - h * (0.25 + r() * 0.45), Math.min(w, h) * (0.18 + r() * 0.12), green);
      if (/žyd|gėl|rož|flower|hortenz/.test(t)) for (let i = 0; i < 18; i++) { ctx.fillStyle = r() < 0.5 ? '#e8a0b4' : '#f4f0f2'; ctx.beginPath(); arc(ctx, cx + (r() - 0.5) * w * 0.8, by - h * (0.3 + r() * 0.55), Math.max(1, w * 0.03), 0, 6.3); ctx.fill(); }
      return;
    }
    // vazonas (numatytasis)
    const W = dv(D0.w, 500), H = dv(D0.h !== D0.w ? D0.h : 0, 450), F = fitFront(s, W * 1.3, H * 1.6, 0.8, 0.9), k = F.k, cx = s / 2, by = F.y0, hex = col(it, mc === 'concrete' ? '#a3a19c' : '#b5643f');
    shadow(ctx, cx, by, W * k * 0.7, s * 0.035, 0.32);
    plant(ctx, R, cx, by - H * k * 0.95, W * k * 1.3, H * k * 0.7, null, 'bush');
    if (/kvadrat|stačiakamp|square|lovel|kub|cube/.test(t)) { const P = projFor(s, W, /kub|cube/.test(t) ? W : W * 0.8, H, 0.6); box(ctx, P, R, 0, 0, 0, W, W * 0.8, H, { hex, kind: mc === 'wood' ? 'wood' : 'matt' }); }
    else lathe(ctx, cx, by, W * k, H * k, [[0, 0.7], [0.88, 1], [1, 1.04]], hex, mc === 'gloss' ? 'gloss' : 'concrete');
  }
  /** Terasos lentos: lentų eilės su grioveliais (vaizdas iš viršaus), ilgis – išilgai. */
  function decking(ctx, it, s, R) {
    const t = txt(it), D0 = dimsOf(it), hex = defc(it, '#7d5b3e'), r = R.rng, ds = [D0.w, D0.h, D0.d].filter((v) => v > 0).sort((a, b) => b - a);
    const L = ds[0] || 4000, Wb = ds.length >= 2 ? (ds.length === 3 ? ds[1] : ds[1]) : 145, k = s / 1400, bw = Math.max(4, Wb * k), gap = Math.max(1, 6 * k), grooved = /rievėt|griovel|rievė/.test(t);
    ctx.fillStyle = K.shade(hex, -0.6); ctx.fillRect(0, 0, s, s);
    for (let y = 0, row = 0; y < s; y += bw + gap, row++) {
      let x = -r() * L * k;
      while (x < s) { const len = L * k; ctx.save(); ctx.beginPath(); ctx.rect(x, y, len - gap, bw); ctx.clip();
        if (/kompoz|wpc|plastik/.test(t)) { ctx.fillStyle = K.shade(hex, (r() - 0.5) * 0.12); ctx.fillRect(x, y, len, bw); } else R.wood(ctx, x, y, len, bw, K.shade(hex, (r() - 0.5) * 0.12), r, 0.5);
        if (grooved) { ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = Math.max(0.5, s / 400); for (let g = 1; g < 6; g++) { const yy = y + (g * bw) / 6; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + len, yy); ctx.stroke(); } }
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x, y, len, Math.max(1, bw * 0.12)); ctx.restore(); x += len; }
    }
    const g = ctx.createLinearGradient(0, 0, s, s); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.14)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  }
  /** Pavėsinė / pergolė: keturi stulpai, rėmas ir stogo lamelės (įstrižinė projekcija). */
  function pergola(ctx, it, s, R) {
    const D0 = dimsOf(it), W = dv(D0.w, 3000), H = dv(D0.d ? D0.h : 0, 2500), Dd = dv(D0.d || (D0.h !== D0.w ? D0.h : 0), 3000), hex = col(it, '#3a3d42');
    const P = projFor(s, W, Dd, H, 0.8), sf = { hex, kind: R.matClass(it.material) === 'wood' ? 'wood' : 'metal' }, pw = Math.max(90, W * 0.035), bh = Math.max(150, H * 0.08);
    shadowUnder(ctx, P, R, 0.22);
    const post = (x, y) => box(ctx, P, R, x, y, 0, pw, pw, H - bh, sf, { noGrain: true });
    post(0, Dd - pw); post(W - pw, Dd - pw);
    box(ctx, P, R, 0, Dd - pw, H - bh, W, pw, bh, sf, { noGrain: true }); // galinė sija
    box(ctx, P, R, 0, 0, H - bh, pw, Dd, bh, sf, { noGrain: true }); // kairė sija
    const n = Math.max(6, Math.round(Dd / 220)), lw = (Dd - 2 * pw) / n;
    for (let i = 0; i < n; i++) box(ctx, P, R, pw, Dd - pw - (i + 1) * lw + lw * 0.2, H - bh * 0.7, W - 2 * pw, lw * 0.6, bh * 0.45, { hex: K.shade(hex, 0.12), kind: sf.kind }, { noGrain: true }); // lamelės
    box(ctx, P, R, W - pw, 0, H - bh, pw, Dd, bh, sf, { noGrain: true }); // dešinė sija
    post(0, 0); post(W - pw, 0);
    box(ctx, P, R, 0, 0, H - bh, W, pw, bh, sf, { noGrain: true }); // priekinė sija
  }
  function lounger(ctx, it, s, R) { // gultas: žema rėmo plokštuma su pakeltu atlošu
    studio(ctx, s, R);
    const D0 = dimsOf(it), sf = surf(it, col(it, '#a88b64'));
    // ilgiausias matmuo – ilgis, trumpiausias – aukštis (gulto matmenys rašomi įvairia tvarka)
    const ds = [D0.w, D0.h !== D0.w ? D0.h : 0, D0.d].filter((v) => v > 0).sort((a, b) => b - a);
    const L = ds.length >= 2 ? ds[0] : dv(ds[0], 1900), W = ds.length === 3 ? ds[1] : 700, H = ds.length === 3 ? Math.min(ds[2], 500) : 400;
    const P = projFor(s, L, W, H + 500); shadowUnder(ctx, P, R);
    leg(ctx, P, R, 60, W - 100, H - 60, 50, K.shade(sf.hex, -0.3)); leg(ctx, P, R, L - 110, W - 100, H - 60, 50, K.shade(sf.hex, -0.3));
    box(ctx, P, R, L * 0.3, 0, H - 60, L * 0.7, W, 60, sf);
    // atlošas (pasvirusi plokštuma)
    const a = P(0, 0, H + 480), b = P(L * 0.3, 0, H), c = P(L * 0.3, W, H), d = P(0, W, H + 480);
    poly(ctx, [a, b, c, d]); ctx.fillStyle = K.shade(sf.hex, 0.08); ctx.fill(); if (sf.kind === 'fabric' || sf.kind === 'rattan') texFill(ctx, 'weave', 0.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1; ctx.stroke();
    leg(ctx, P, R, 60, 50, H - 60, 50, K.shade(sf.hex, -0.3)); leg(ctx, P, R, L - 110, 50, H - 60, 50, K.shade(sf.hex, -0.3));
  }
  K.register('garden', { label: 'Sodas', thumb: garden });

  /* ---- Didesnė peržiūra (512 px miniatiūra) kategorijoms be atskiro 3D ---- */
  ['sanitary', 'doors', 'furniture', 'textile', 'decor', 'garden'].forEach((cat) => {
    const gen = K.generator({ cat }); if (!gen || gen.detail) return;
    gen.detail = (host, it) => {
      const c = document.createElement('canvas'); c.width = c.height = 512; c.style.cssText = 'width:256px;height:256px;display:block;border-radius:4px';
      const ctx = c.getContext('2d'); gen.thumb(ctx, it, 512, Object.assign({ rng: K.rng(it.id), size: 512, hex: it.hex }, K.R));
      host.appendChild(c); return { el: c, dispose() { c.width = c.height = 0; c.remove(); } };
    };
  });
})();
