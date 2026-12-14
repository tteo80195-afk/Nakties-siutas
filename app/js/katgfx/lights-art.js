/* KatGfx generatoriai: 'lights' (šviestuvai) ir 'art' (paveikslai).
   Viskas procedūriškai – jokių nuotraukų ar realių kūrinių kopijų.
   Šviestuvai: tipas iš subkategorijos / pavadinimo (pakabinamas, lubinis, sieninis, stalinis, įleidžiamas, LED juosta, toršeras),
     gaubto forma (kupolas, cilindras, kūgis, rutulys, „industrial“), matmenys (Ø / aukštis) iš dims, korpuso spalva – hex,
     medžiaga (metalas – blizgesio juosta, stiklas – permatomas, audinys – matinis), šviesos spalva iš „2700K“ / „šilta“ ir pan.,
     spindulio kampas iš „36°“. thumb – 2D vektorinis piešinys su švytėjimu ir šviesos kūgiu; detail – three.js 3D modelis su šviesa.
   Paveikslai: rėmas (ąžuolas, juodas metalas, auksas, baltas, be rėmo / drobė ant porėmio), paspartas, proporcijos iš dims (w×h),
     abstraktus pakaitinis vaizdas deterministiškai pagal ID ir spalvą (abstrakcija, geometrinis, peizažas, botaninis, fotografija,
     tipografija – be tikro teksto), pakabintas ant sienos su šešėliu. */
(function () {
  const K = window.N.KatGfx;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  /* ---------- Bendri spalvų įrankiai ---------- */
  const rgbHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l]; };
  const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1); const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((h / 60) % 2) - 1)), M = l - C / 2;
    const [r, g, b] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
    return K.rgbToHex([(r + M) * 255, (g + M) * 255, (b + M) * 255]); };
  const rgba = (rgb, a) => `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a})`;
  const txt = (it) => (it.sub + ' ' + it.name + ' ' + it.material).toLowerCase();
  const dimCount = (it) => (String(it.dimsRaw || '').match(/\d+(?:[.,]\d+)?/g) || []).length;

  /* =====================================================================
     ŠVIESTUVAI
     ===================================================================== */
  /** Spalvinė temperatūra (K) → RGB (T. Helland aproksimacija, 1000–12000 K). */
  const kelvinRgb = (k) => { const t = clamp(k, 1000, 12000) / 100;
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)]; };

  const LTYPES = { pendant: 'Pakabinamas', ceiling: 'Lubinis', wall: 'Sieninis', table: 'Stalinis', recessed: 'Įleidžiamas', strip: 'LED juosta', floor: 'Toršeras' };
  const BEAM0 = { pendant: 90, ceiling: 120, wall: 60, table: 80, recessed: 38, strip: 120, floor: 100 };
  /** Šviestuvo parametrai iš prekės aprašo (naudojama ir thumb, ir detail). */
  const lightInfo = (it) => {
    const t = txt(it), st = (it.sub + ' ' + it.name).toLowerCase();
    const type = /led\s*juost|juosta|profil|strip|linij/.test(st) ? 'strip'
      : /toršer|torser|grindin|floor\s*lamp|stovin/.test(st) ? 'floor'
      : /stalin|table|desk|naktin/.test(st) ? 'table'
      : /sienin|\bbra\b|wall/.test(st) ? 'wall'
      : /įleidž|ileidz|įmontuo|taškin|taskin|downlight|recessed|spot/.test(st) ? 'recessed'
      : /pakabin|pendant|kabam|liustr/.test(st) ? 'pendant'
      : /lubin|plafon|ceiling/.test(st) ? 'ceiling' : 'pendant';
    const shape = /industr|loft/.test(t) ? 'industrial' : /rutul|sfer|globe|burbul|kamuol|ball/.test(t) ? 'globe'
      : /cilindr|cylind|vamzd/.test(t) ? 'cylinder' : /kūg|kug|cone|kūgin/.test(t) ? 'cone' : /kupol|dome|pusrutul/.test(t) ? 'dome' : '';
    const km = t.match(/(\d{4})\s*k\b/);
    const kelvin = km ? clamp(+km[1], 1800, 9000) : /šilt|silt|warm/.test(t) ? 2700 : /neutral/.test(t) ? 4000 : /šalt|salt|cold|cool|dienos\s*šv/.test(t) ? 5700 : 3000;
    const bm = t.match(/(\d{1,3})\s*(?:°|º|laipsn|deg)/);
    const beam = bm ? clamp(+bm[1], 8, 170) : BEAM0[type];
    const mat = K.R.matClass(it.material);
    const square = type === 'recessed' && /kvadrat|square|stačiakamp/.test(t);
    const d = it.dims || {};
    const two = dimCount(it) >= 2;
    return { type, shape, kelvin, beam, mat, square, rgb: kelvinRgb(kelvin), w: d.w || 0, h: two ? d.h || 0 : 0, two };
  };
  K.lightInfo = lightInfo; K.kelvinRgb = kelvinRgb;

  /* ----- 2D piešimo pagalbinės ----- */
  // Šviesos kūgis: nuo (x, y) kryptimi dir (+1 žemyn, -1 aukštyn), ilgis len, pusės kampas half (°), pradžios plotis w0.
  const cone = (ctx, L, x, y, len, half, w0, dir = 1, a = 0.42) => {
    const spread = len * Math.tan((Math.min(half, 82) * Math.PI) / 180);
    const g = ctx.createLinearGradient(0, y, 0, y + len * dir);
    g.addColorStop(0, rgba(L.rgb, a)); g.addColorStop(0.55, rgba(L.rgb, a * 0.35)); g.addColorStop(1, rgba(L.rgb, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w0, y); ctx.lineTo(x + w0, y); ctx.lineTo(x + w0 + spread, y + len * dir); ctx.lineTo(x - w0 - spread, y + len * dir); ctx.closePath(); ctx.fill();
  };
  const glow = (ctx, L, x, y, r, a = 0.9) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(K.hexToRgb(K.mix(K.rgbToHex(L.rgb), '#ffffff', 0.55)), a)); g.addColorStop(0.25, rgba(L.rgb, a * 0.55)); g.addColorStop(1, rgba(L.rgb, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const pool = (ctx, L, cx, cy, rx, ry, a = 0.5) => { // šviesos dėmė ant paviršiaus
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgba(L.rgb, a)); g.addColorStop(0.6, rgba(L.rgb, a * 0.35)); g.addColorStop(1, rgba(L.rgb, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
  };
  /** Korpuso užpildas pagal medžiagą (kelias jau sukurtas). x..x+w – plotis blizgesio juostai. */
  const body = (ctx, L, hex, x, y, w, h) => {
    if (L.mat === 'metal' || L.mat === 'gloss') {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, K.shade(hex, -0.35)); g.addColorStop(0.28, K.shade(hex, 0.1)); g.addColorStop(0.36, K.shade(hex, 0.6)); g.addColorStop(0.46, K.shade(hex, 0.05)); g.addColorStop(1, K.shade(hex, -0.45));
      ctx.fillStyle = g; ctx.fill();
    } else if (L.mat === 'glass') {
      ctx.fillStyle = rgba(K.hexToRgb(hex), 0.32); ctx.fill();
      ctx.strokeStyle = rgba(K.hexToRgb(K.shade(hex, 0.5)), 0.8); ctx.lineWidth = Math.max(1, w * 0.03); ctx.stroke();
    } else if (L.mat === 'fabric') {
      ctx.fillStyle = hex; ctx.fill();
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(1, rgba(L.rgb, 0.35)); // audinys prašviečia
      ctx.fillStyle = g; ctx.fill();
    } else { ctx.fillStyle = R0.litFill(ctx, hex, x, y, w, h, 0.22); ctx.fill(); }
  };
  let R0 = K.R;

  // Gaubtas: viršus top, apačia by, plotis W, centras cx. Grąžina angos pusplotį.
  const shadePath = (ctx, shape, cx, top, W, H) => {
    const by = top + H, hw = W / 2; ctx.beginPath();
    if (shape === 'cylinder') { ctx.rect(cx - hw, top, W, H); return hw; }
    if (shape === 'cone') { ctx.moveTo(cx - hw * 0.28, top); ctx.lineTo(cx + hw * 0.28, top); ctx.lineTo(cx + hw, by); ctx.lineTo(cx - hw, by); ctx.closePath(); return hw; }
    if (shape === 'globe') { ctx.arc(cx, top + hw, hw, 0, TAU); return hw * 0.5; }
    if (shape === 'industrial') { const n = hw * 0.2; ctx.moveTo(cx - n, top); ctx.lineTo(cx + n, top); ctx.lineTo(cx + n, top + H * 0.32); ctx.quadraticCurveTo(cx + hw, top + H * 0.42, cx + hw, by); ctx.lineTo(cx - hw, by); ctx.quadraticCurveTo(cx - hw, top + H * 0.42, cx - n, top + H * 0.32); ctx.closePath(); return hw; }
    ctx.ellipse(cx, by, hw, H, 0, Math.PI, TAU); ctx.closePath(); return hw; // kupolas
  };
  const opening = (ctx, L, cx, by, hw, u) => { // apatinė anga – šviečianti elipsė
    ctx.fillStyle = rgba(K.hexToRgb(K.mix(K.rgbToHex(L.rgb), '#ffffff', 0.45)), 0.95);
    ctx.beginPath(); ctx.ellipse(cx, by, hw * 0.96, Math.max(1, u * 1.6), 0, 0, TAU); ctx.fill();
  };

  const LDRAW = {
    pendant(ctx, it, s, R, L, u) {
      const shape = L.shape || 'dome', W = clamp(14 + L.w * 0.06, 20, 58) * u;
      const H = (L.h && L.h < 1200 ? clamp(L.h / Math.max(L.w, 1), 0.3, 1.5) : shape === 'cylinder' ? 0.8 : shape === 'cone' ? 0.75 : shape === 'industrial' ? 0.7 : shape === 'globe' ? 1 : 0.55) * W;
      const cx = 50 * u, top = (22 + R.rng() * 6) * u, by = shape === 'globe' ? top + W : top + H;
      ctx.strokeStyle = '#111214'; ctx.lineWidth = Math.max(1, u * 0.7); ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, top + 1); ctx.stroke(); // laidas
      ctx.fillStyle = K.shade(it.hex, -0.3); ctx.fillRect(cx - 2.5 * u, 0, 5 * u, 1.6 * u); // lubų taurelė
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, by, s - by, L.beam / 2, W * (shape === 'globe' ? 0.3 : 0.46));
      pool(ctx, L, cx, 95 * u, W * 0.5 + (s - by) * Math.tan((Math.min(L.beam, 160) / 2) * Math.PI / 180) * 0.8, 6 * u, 0.45);
      glow(ctx, L, cx, by - (shape === 'globe' ? W / 2 : 2 * u), W * 0.9, shape === 'globe' || L.mat === 'glass' ? 0.95 : 0.6);
      ctx.globalCompositeOperation = 'source-over';
      if (shape === 'cylinder' || shape === 'cone') { ctx.fillStyle = '#111214'; ctx.fillRect(cx - u, top - 1, 2 * u, 2); }
      const hw = shadePath(ctx, shape, cx, top, W, shape === 'globe' ? W : H);
      body(ctx, L, it.hex, cx - W / 2, top, W, by - top);
      if (shape === 'globe') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, L, cx, top + W / 2, W * 0.32, 0.9); ctx.globalCompositeOperation = 'source-over'; }
      else opening(ctx, L, cx, by, hw, u);
    },
    ceiling(ctx, it, s, R, L, u) {
      const g = ctx.createLinearGradient(0, 0, 0, 12 * u); g.addColorStop(0, '#55585e'); g.addColorStop(1, '#45474c'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, 12 * u);
      const W = clamp(24 + L.w * 0.07, 30, 74) * u, H = clamp(L.h ? (L.h / Math.max(L.w, 1)) * W * 0.6 : 9 * u, 5 * u, 16 * u), cx = 50 * u, top = 12 * u, by = top + H;
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, by, s - by, L.beam / 2, W * 0.45, 1, 0.34);
      pool(ctx, L, cx, 95 * u, 48 * u, 6 * u, 0.4);
      glow(ctx, L, cx, by, W * 0.7, 0.55);
      ctx.globalCompositeOperation = 'source-over';
      R.rrect(ctx, cx - W / 2, top, W, H, H * 0.45); body(ctx, L, it.hex, cx - W / 2, top, W, H);
      ctx.fillStyle = K.shade(it.hex, -0.4); ctx.fillRect(cx - W / 2 + H * 0.3, top, W - H * 0.6, Math.max(1, u * 0.8)); // tvirtinimo siūlė
      opening(ctx, L, cx, by - u * 0.4, W * 0.46, u);
    },
    wall(ctx, it, s, R, L, u) {
      const px = 26 * u, py = 50 * u, cx = 58 * u, W = clamp(10 + L.w * 0.05, 14, 32) * u, H = clamp(L.h ? L.h * 0.07 : 22, 14, 36) * u;
      const top = py - H / 2, by = py + H / 2, up = !/žemyn|down/.test(txt(it));
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, top, top, L.beam / 2, W * 0.42, -1, 0.38);
      if (up) cone(ctx, L, cx, by, s - by, L.beam / 2, W * 0.42, 1, 0.3);
      pool(ctx, L, cx, top * 0.35, W * 0.9 + top * 0.5, 6 * u, 0.3);
      glow(ctx, L, cx, py, W * 1.1, 0.45);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = K.shade(it.hex, -0.25); R.rrect(ctx, px - 3 * u, py - 7 * u, 6 * u, 14 * u, 1.5 * u); ctx.fill(); // sieninė plokštelė
      ctx.strokeStyle = K.shade(it.hex, -0.15); ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx - W / 2, py); ctx.stroke(); // laikiklis
      const shape = L.shape || 'cylinder';
      shadePath(ctx, shape === 'globe' ? 'globe' : shape === 'cone' ? 'cone' : 'cylinder', cx, top, W, shape === 'globe' ? W : H);
      body(ctx, L, it.hex, cx - W / 2, top, W, H);
      ctx.fillStyle = rgba(K.hexToRgb(K.mix(K.rgbToHex(L.rgb), '#ffffff', 0.4)), 0.95);
      ctx.beginPath(); ctx.ellipse(cx, top, W * 0.47, Math.max(1, u * 1.3), 0, 0, TAU); ctx.fill();
      if (up) { ctx.beginPath(); ctx.ellipse(cx, by, W * 0.47, Math.max(1, u * 1.3), 0, 0, TAU); ctx.fill(); }
    },
    table(ctx, it, s, R, L, u) {
      const g = ctx.createLinearGradient(0, 82 * u, 0, s); g.addColorStop(0, '#4a3f36'); g.addColorStop(1, '#2c2621'); ctx.fillStyle = g; ctx.fillRect(0, 82 * u, s, s - 82 * u);
      const cx = 50 * u, Hall = L.h ? clamp(L.h * 0.11, 40, 72) : 58, W = clamp(14 + L.w * 0.07, 22, 50) * u;
      const shTop = (82 - Hall) * u, shH = Hall * 0.36 * u, shBy = shTop + shH;
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, shBy, 82 * u - shBy, L.beam / 2, W / 2, 1, 0.36);
      pool(ctx, L, cx, 84 * u, W * 0.5 + (82 * u - shBy) * Math.tan(L.beam / 2 * Math.PI / 180), 4.5 * u, 0.55);
      cone(ctx, L, cx, shTop, shTop, 18, W * 0.2, -1, 0.18);
      glow(ctx, L, cx, shBy - shH * 0.3, W * 0.8, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      R.floorShadow(ctx, cx, 82.5 * u, 12 * u, 2.5 * u, 0.4);
      ctx.fillStyle = K.shade(it.hex, -0.15); ctx.beginPath(); ctx.ellipse(cx, 81 * u, 9 * u, 2.4 * u, 0, 0, TAU); ctx.fill(); // pagrindas
      ctx.fillRect(cx - 4 * u, 79 * u, 8 * u, 2 * u);
      ctx.fillStyle = K.shade(it.hex, -0.05); ctx.fillRect(cx - 0.9 * u, shBy - u, 1.8 * u, 79 * u - shBy + u); // kojelė
      const shape = L.shape || 'cone';
      const hw = shadePath(ctx, shape === 'cone' ? 'cone' : shape, cx, shTop, W, shape === 'globe' ? W : shH);
      body(ctx, L, it.hex, cx - W / 2, shTop, W, shH);
      if (shape !== 'globe') opening(ctx, L, cx, shBy, hw, u * 0.8);
    },
    recessed(ctx, it, s, R, L, u) {
      const g = ctx.createLinearGradient(0, 0, 0, 30 * u); g.addColorStop(0, '#606369'); g.addColorStop(1, '#4b4d52'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, 30 * u);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 30 * u, s, Math.max(1, u * 0.6)); // lubų kraštas
      const cx = 50 * u, cy = 17 * u, W = clamp(10 + L.w * 0.12, 12, 30) * u, ry = W * 0.32;
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, cy, s - cy, L.beam / 2, W * 0.32, 1, 0.45);
      pool(ctx, L, cx, 94 * u, W * 0.4 + (s - cy) * Math.tan(L.beam / 2 * Math.PI / 180) * 0.85, 5 * u, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath(); // rėmelis lubose
      if (L.square) { ctx.moveTo(cx - W * 0.42, cy - ry); ctx.lineTo(cx + W * 0.58, cy - ry); ctx.lineTo(cx + W * 0.42, cy + ry); ctx.lineTo(cx - W * 0.58, cy + ry); ctx.closePath(); }
      else ctx.ellipse(cx, cy, W / 2, ry, 0, 0, TAU);
      body(ctx, L, it.hex, cx - W / 2, cy - ry, W, ry * 2);
      ctx.fillStyle = rgba(K.hexToRgb(K.mix(K.rgbToHex(L.rgb), '#ffffff', 0.5)), 1); ctx.beginPath();
      if (L.square) { const k = 0.62; ctx.moveTo(cx - W * 0.42 * k, cy - ry * k); ctx.lineTo(cx + W * 0.58 * k, cy - ry * k); ctx.lineTo(cx + W * 0.42 * k, cy + ry * k); ctx.lineTo(cx - W * 0.58 * k, cy + ry * k); ctx.closePath(); }
      else ctx.ellipse(cx, cy, W * 0.3, ry * 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, L, cx, cy, W * 0.9, 0.6); ctx.globalCompositeOperation = 'source-over';
    },
    strip(ctx, it, s, R, L, u) {
      const len = clamp(L.w ? L.w / 2000 * 84 : 70, 34, 86) * u, x0 = 50 * u - len / 2;
      ctx.fillStyle = '#2b241f'; ctx.fillRect(0, 12 * u, s, 16 * u); // spintelė / lentyna
      ctx.fillStyle = '#3a312a'; ctx.fillRect(0, 26 * u, s, 2 * u);
      const g = ctx.createLinearGradient(0, 84 * u, 0, s); g.addColorStop(0, '#5d5a55'); g.addColorStop(1, '#3a3834'); ctx.fillStyle = g; ctx.fillRect(0, 84 * u, s, s - 84 * u); // stalviršis
      const py = 28 * u, ph = 3.2 * u;
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, 50 * u, py + ph, 84 * u - py - ph, L.beam / 2 * 0.25, len / 2, 1, 0.42);
      pool(ctx, L, 50 * u, 85 * u, len * 0.62, 3.5 * u, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath(); ctx.rect(x0, py, len, ph); body(ctx, Object.assign({}, L, { mat: L.mat === 'matt' ? 'metal' : L.mat }), it.hex, x0, py, len, ph); // aliuminio profilis
      ctx.fillStyle = rgba(K.hexToRgb(K.mix(K.rgbToHex(L.rgb), '#ffffff', 0.5)), 1); ctx.fillRect(x0 + u * 0.5, py + ph - 1.2 * u, len - u, 1.2 * u); // sklaidytuvas
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createLinearGradient(0, py, 0, py + ph + 8 * u); gg.addColorStop(0, rgba(L.rgb, 0)); gg.addColorStop(0.3, rgba(L.rgb, 0.6)); gg.addColorStop(1, rgba(L.rgb, 0));
      ctx.fillStyle = gg; ctx.fillRect(x0 - 3 * u, py, len + 6 * u, ph + 8 * u);
      ctx.globalCompositeOperation = 'source-over';
    },
    floor(ctx, it, s, R, L, u) {
      const g = ctx.createLinearGradient(0, 88 * u, 0, s); g.addColorStop(0, '#3d342c'); g.addColorStop(1, '#241f1b'); ctx.fillStyle = g; ctx.fillRect(0, 88 * u, s, s - 88 * u);
      const cx = 50 * u, W = clamp(12 + L.w * 0.05, 18, 40) * u, shTop = 8 * u, shH = W * 0.6, shBy = shTop + shH;
      const upl = /aukštyn|uplight|dubu|bowl/.test(txt(it));
      ctx.globalCompositeOperation = 'lighter';
      cone(ctx, L, cx, shTop, shTop, L.beam / 2, W * 0.45, -1, 0.4);
      if (!upl) { cone(ctx, L, cx, shBy, 88 * u - shBy, L.beam / 2 * 0.5, W * 0.45, 1, 0.3); pool(ctx, L, cx, 90 * u, 30 * u, 4 * u, 0.4); }
      glow(ctx, L, cx, shTop + shH * 0.4, W, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      R.floorShadow(ctx, cx, 89 * u, 13 * u, 2.4 * u, 0.45);
      ctx.fillStyle = K.shade(it.hex, -0.2); ctx.beginPath(); ctx.ellipse(cx, 88 * u, 10 * u, 2.2 * u, 0, 0, TAU); ctx.fill(); // pagrindas
      ctx.fillStyle = K.shade(it.hex, 0); ctx.fillRect(cx - 0.8 * u, shBy - u, 1.6 * u, 88 * u - shBy); // stovas
      if (upl) { ctx.beginPath(); ctx.moveTo(cx - W / 2, shTop); ctx.quadraticCurveTo(cx, shTop + shH * 1.6, cx + W / 2, shTop); ctx.closePath(); body(ctx, L, it.hex, cx - W / 2, shTop, W, shH); opening(ctx, L, cx, shTop, W / 2, u); }
      else { const shape = L.shape || 'cylinder'; const hw = shadePath(ctx, shape, cx, shTop, W, shape === 'globe' ? W : shH); body(ctx, L, it.hex, cx - W / 2, shTop, W, shH); if (shape !== 'globe') opening(ctx, L, cx, shBy, hw, u); }
    },
  };

  const lightThumb = (ctx, it, s, R) => {
    R0 = R; const L = lightInfo(it), u = s / 100;
    const v = (R.rng() - 0.5) * 0.06; // nedidelis sienos atspalvio skirtumas pagal ID
    const g = ctx.createLinearGradient(0, 0, 0, s); g.addColorStop(0, K.shade('#3a3c42', v)); g.addColorStop(1, K.shade('#1f2125', v)); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.lineJoin = 'round';
    LDRAW[L.type](ctx, it, s, R, L, u);
  };

  /* ----- 3D peržiūra (three.js) ----- */
  const lightDetail = (host, it, R) => {
    const L = lightInfo(it), T = window.THREE;
    const size = Math.max(160, Math.min(1024, host.clientWidth || 512)), hgt = Math.max(160, host.clientHeight || size);
    let renderer;
    try { if (!T) throw new Error('no three'); renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); }
    catch (e) { return fallback2D(host, it, size); }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(size, hgt);
    renderer.shadowMap.enabled = true;
    renderer.domElement.className = 'katgfx-3d'; host.appendChild(renderer.domElement);
    const scene = new T.Scene(); scene.background = new T.Color('#202226');
    const lc = new T.Color(L.rgb[0] / 255, L.rgb[1] / 255, L.rgb[2] / 255);
    const mm = (v, d) => (v > 0 ? v : d) / 1000;
    const wallM = new T.MeshStandardMaterial({ color: '#d9d6d0', roughness: 0.95 });
    const floorM = new T.MeshStandardMaterial({ color: '#8a7560', roughness: 0.8 });
    const WALLZ = -1.2, CEIL = 2.6;
    const room = new T.Group(); scene.add(room);
    const fl = new T.Mesh(new T.PlaneGeometry(8, 6), floorM); fl.rotation.x = -Math.PI / 2; fl.position.z = 1.8; fl.receiveShadow = true; room.add(fl);
    const wl = new T.Mesh(new T.PlaneGeometry(8, 4), wallM); wl.position.set(0, 2, WALLZ); wl.receiveShadow = true; room.add(wl);
    const cl = new T.Mesh(new T.PlaneGeometry(8, 6), wallM); cl.rotation.x = Math.PI / 2; cl.position.set(0, CEIL, 1.8); room.add(cl);
    scene.add(new T.HemisphereLight(0xffffff, 0x303030, 0.55));
    const fill = new T.DirectionalLight(0xffffff, 0.9); fill.position.set(1.5, 2, 4); scene.add(fill); // silpnas priekinis užpildas, kad matytųsi korpusas
    const bodyM = new T.MeshStandardMaterial({ color: it.hex, side: T.DoubleSide,
      metalness: L.mat === 'metal' ? 0.85 : 0.05, roughness: L.mat === 'metal' || L.mat === 'gloss' ? 0.28 : L.mat === 'fabric' ? 0.95 : 0.6,
      transparent: L.mat === 'glass', opacity: L.mat === 'glass' ? 0.4 : 1, emissive: L.mat === 'fabric' || L.mat === 'glass' ? lc : new T.Color(0), emissiveIntensity: L.mat === 'glass' ? 0.5 : 0.25 });
    const bulbM = new T.MeshBasicMaterial({ color: lc.clone().lerp(new T.Color(1, 1, 1), 0.5) });
    const darkM = new T.MeshStandardMaterial({ color: '#151515', roughness: 0.6 });
    const fix = new T.Group(); scene.add(fix);
    const add = (geo, mat, x = 0, y = 0, z = 0, par = fix) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = mat !== bulbM; par.add(m); return m; };
    const spot = (x, y, z, tx, ty, tz, angDeg, inten, shadow) => { const sl = new T.SpotLight(lc, inten, 0, clamp(angDeg / 2, 4, 80) * Math.PI / 180, 0.4, 2); sl.position.set(x, y, z); sl.target.position.set(tx, ty, tz); sl.castShadow = !!shadow; if (shadow) sl.shadow.mapSize.set(512, 512); scene.add(sl, sl.target); return sl; };
    const shadeGeo = (shape, r, h) => {
      if (shape === 'cylinder') return new T.CylinderGeometry(r, r, h, 48, 1, true);
      if (shape === 'cone') return new T.CylinderGeometry(r * 0.28, r, h, 48, 1, true);
      if (shape === 'globe') return new T.SphereGeometry(r, 40, 24);
      const pts = [];
      if (shape === 'industrial') { [[r * 0.2, h], [r * 0.2, h * 0.68], [r * 0.55, h * 0.55], [r * 0.85, h * 0.3], [r, 0]].forEach((p) => pts.push(new T.Vector2(p[0], p[1] - h / 2))); }
      else for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r + 0.001, Math.sin(a) * h - h / 2)); } // kupolas
      return new T.LatheGeometry(pts, 48);
    };
    let cam = [0, 1.4, 3.2], look = [0, 1.3, 0], spin = true;
    const t = L.type, shape = L.shape;
    if (t === 'pendant') {
      const sh = shape || 'dome', r = clamp(mm(L.w, 300) / 2, 0.06, 0.45), h = sh === 'globe' ? r * 2 : L.h && L.h < 1200 ? clamp(mm(L.h, 0), 0.05, 0.8) : r * ({ cylinder: 1.6, cone: 1.5, industrial: 1.4 }[sh] || 1.1);
      const yb = 1.6, yc = yb + h / 2;
      add(new T.CylinderGeometry(0.004, 0.004, CEIL - yc - h / 2, 6), darkM, 0, (CEIL + yc + h / 2) / 2);
      add(new T.CylinderGeometry(0.05, 0.05, 0.02, 24), bodyM, 0, CEIL - 0.01);
      add(shadeGeo(sh, r, h), bodyM, 0, sh === 'globe' ? yb + r : yc);
      add(new T.SphereGeometry(0.03, 16, 12), bulbM, 0, sh === 'globe' ? yb + r : yb + 0.04);
      spot(0, yb + 0.05, 0, 0, 0, 0, L.beam, 40, true);
      const pl = new T.PointLight(lc, 1.5, 0, 2); pl.position.set(0, yb + h * 0.4, 0); scene.add(pl);
      look = [0, 1.2, 0];
    } else if (t === 'ceiling') {
      const r = clamp(mm(L.w, 400) / 2, 0.1, 0.5), h = clamp(mm(L.h, 90), 0.03, 0.2);
      add(new T.CylinderGeometry(r, r * 0.92, h, 48), bodyM, 0, CEIL - h / 2);
      add(new T.CylinderGeometry(r * 0.88, r * 0.88, 0.004, 48), bulbM, 0, CEIL - h - 0.002);
      spot(0, CEIL - h - 0.01, 0, 0, 0, 0, L.beam, 45, true);
      cam = [0, 1.1, 3.0]; look = [0, 1.9, 0];
    } else if (t === 'recessed') {
      const r = clamp(mm(L.w, 90) / 2, 0.03, 0.15), z = WALLZ + 0.4;
      add(L.square ? new T.BoxGeometry(r * 2, 0.01, r * 2) : new T.CylinderGeometry(r, r, 0.01, 40), bodyM, 0, CEIL - 0.005, z);
      add(L.square ? new T.BoxGeometry(r * 1.3, 0.004, r * 1.3) : new T.CylinderGeometry(r * 0.65, r * 0.65, 0.004, 32), bulbM, 0, CEIL - 0.011, z);
      spot(0, CEIL - 0.02, z, 0, 0, WALLZ + 0.15, L.beam, 50, true); // šviesos „arka“ ant sienos
      cam = [0.6, 1.2, 2.6]; look = [0, 1.5, WALLZ]; spin = false;
    } else if (t === 'wall') {
      const r = clamp(mm(L.w, 140) / 2, 0.04, 0.2), h = clamp(mm(L.h, 220), 0.08, 0.5), y = 1.7, z = WALLZ + 0.18;
      add(new T.BoxGeometry(0.08, 0.14, 0.02), bodyM, 0, y, WALLZ + 0.01);
      const arm = add(new T.CylinderGeometry(0.008, 0.008, 0.18, 8), bodyM, 0, y, WALLZ + 0.09); arm.rotation.x = Math.PI / 2;
      add(shadeGeo(shape === 'cone' || shape === 'globe' ? shape : 'cylinder', r, shape === 'globe' ? r * 2 : h), bodyM, 0, y, z);
      add(new T.SphereGeometry(0.02, 12, 8), bulbM, 0, y, z);
      spot(0, y + h / 2 - 0.02, z, 0, CEIL, WALLZ + 0.05, L.beam, 25, false);
      if (!/žemyn|down/.test(txt(it))) spot(0, y - h / 2 + 0.02, z, 0, 0, WALLZ + 0.05, L.beam, 25, false);
      cam = [1.2, 1.5, 2.4]; look = [0, 1.6, WALLZ]; spin = false;
    } else if (t === 'table') {
      const tbl = new T.Group(); scene.add(tbl);
      add(new T.BoxGeometry(1.2, 0.04, 0.7), new T.MeshStandardMaterial({ color: '#6b4a32', roughness: 0.6 }), 0, 0.73, 0, tbl).receiveShadow = true;
      const H = clamp(mm(L.h, 450), 0.25, 0.8), r = clamp(mm(L.w, 300) / 2, 0.08, 0.3), sh = shape || 'cone', shh = H * 0.38;
      add(new T.CylinderGeometry(0.08, 0.09, 0.02, 32), bodyM, 0, 0.76);
      add(new T.CylinderGeometry(0.008, 0.008, H - shh, 12), bodyM, 0, 0.75 + (H - shh) / 2);
      add(shadeGeo(sh, r, sh === 'globe' ? r * 2 : shh), bodyM, 0, 0.75 + H - shh / 2);
      add(new T.SphereGeometry(0.025, 12, 8), bulbM, 0, 0.75 + H - shh * 0.6);
      spot(0, 0.75 + H - shh * 0.7, 0, 0, 0.75, 0, L.beam, 12, true);
      const pl = new T.PointLight(lc, 0.8, 0, 2); pl.position.set(0, 0.75 + H - shh / 2, 0); scene.add(pl);
      cam = [0, 1.3, 2.1]; look = [0, 0.95, 0];
    } else if (t === 'floor') {
      const H = clamp(mm(L.h, 1600), 1, 2.1), r = clamp(mm(L.w, 400) / 2, 0.1, 0.35), shh = r * 1.1, upl = /aukštyn|uplight|dubu|bowl/.test(txt(it));
      add(new T.CylinderGeometry(0.15, 0.16, 0.025, 40), bodyM, 0, 0.012);
      add(new T.CylinderGeometry(0.01, 0.01, H - shh, 12), bodyM, 0, (H - shh) / 2);
      add(upl ? new T.SphereGeometry(r, 40, 12, 0, TAU, Math.PI / 2, Math.PI / 2) : shadeGeo(shape || 'cylinder', r, shh), bodyM, 0, upl ? H - shh / 2 : H - shh / 2);
      add(new T.SphereGeometry(0.03, 12, 8), bulbM, 0, H - shh / 2);
      spot(0, H - shh / 2, 0, 0, CEIL, 0, L.beam, 30, false);
      if (!upl) spot(0, H - shh, 0, 0, 0, 0, L.beam * 0.6, 20, true);
      cam = [0, 1.2, 3.4]; look = [0, 1.15, 0];
    } else { // LED juosta / profilis po lentyna
      const len = clamp(mm(L.w, 1200), 0.3, 2.4), y = 1.45;
      add(new T.BoxGeometry(len + 0.4, 0.04, 0.35), new T.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.7 }), 0, y + 0.02, WALLZ + 0.175);
      add(new T.BoxGeometry(len, 0.012, 0.018), L.mat === 'matt' ? new T.MeshStandardMaterial({ color: it.hex, metalness: 0.8, roughness: 0.35 }) : bodyM, 0, y - 0.006, WALLZ + 0.25);
      add(new T.BoxGeometry(len - 0.01, 0.002, 0.012), bulbM, 0, y - 0.013, WALLZ + 0.25);
      add(new T.BoxGeometry(len + 0.6, 0.04, 0.6), new T.MeshStandardMaterial({ color: '#7d7a74', roughness: 0.4 }), 0, 0.9, WALLZ + 0.3).receiveShadow = true;
      const n = 4; for (let i = 0; i < n; i++) spot(-len / 2 + len * (i + 0.5) / n, y - 0.02, WALLZ + 0.25, -len / 2 + len * (i + 0.5) / n, 0.9, WALLZ + 0.1, L.beam, 6, false);
      cam = [0.5, 1.35, 1.6]; look = [0, 1.15, WALLZ]; spin = false;
    }
    const camera = new T.PerspectiveCamera(45, size / hgt, 0.05, 30);
    let raf = 0, ang = 0, alive = true;
    const base = new T.Vector3(...cam), tgt = new T.Vector3(...look);
    const frame = () => {
      if (!alive) return;
      ang += 0.006;
      if (spin) { fix.rotation.y = ang; camera.position.copy(base); }
      else { const a = Math.sin(ang * 0.6) * 0.35, dx = base.x - tgt.x, dz = base.z - tgt.z; camera.position.set(tgt.x + dx * Math.cos(a) - dz * Math.sin(a), base.y, tgt.z + dx * Math.sin(a) + dz * Math.cos(a)); }
      camera.lookAt(tgt); renderer.render(scene, camera); raf = requestAnimationFrame(frame);
    };
    frame();
    return {
      canvas: renderer.domElement, renderer, webgl: true, info: L,
      dispose() {
        if (!alive) return null; alive = false; cancelAnimationFrame(raf);
        const geos = new Set(), mats = new Set();
        scene.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); if (o.dispose && o.isLight) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
        const left = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
        renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { /* kontekstas jau prarastas */ }
        renderer.domElement.remove(); scene.clear();
        return { geometries: geos.size, materials: mats.size, left };
      },
    };
  };

  const fallback2D = (host, it, size) => { // be WebGL / three.js – didelė 2D miniatiūra
    const c = document.createElement('canvas'); c.className = 'katgfx-2d';
    K.drawThumb(it, size, c); host.appendChild(c);
    return { canvas: c, webgl: false, dispose() { c.width = c.height = 0; c.remove(); return { geometries: 0, materials: 0 }; } };
  };

  K.register('lights', { label: 'Šviestuvai', types: LTYPES, thumb: lightThumb, detail: lightDetail });

  /* =====================================================================
     PAVEIKSLAI
     ===================================================================== */
  const STYLES = { abstract: 'Abstrakcija', geometric: 'Geometrinis', landscape: 'Peizažas', botanical: 'Botaninis', photo: 'Fotografija', typo: 'Tipografija' };
  const artInfo = (it) => {
    const t = txt(it), st = (it.sub + ' ' + it.name).toLowerCase();
    let style = /geometr|figūr|bauhaus|linij/.test(st) ? 'geometric' : /peiza|gamt|landscape|kaln|jūr|miško|horizont/.test(st) ? 'landscape'
      : /botan|augal|lap|gėl|floral|plant|žied/.test(st) ? 'botanical' : /foto|photo|nuotrauk/.test(st) ? 'photo'
      : /tipogr|typo|tekst|citat|užraš|raid|letter/.test(st) ? 'typo' : /abstrak|abstract/.test(st) ? 'abstract' : '';
    if (!style) style = Object.keys(STYLES)[K.hash('st' + it.id) % 6];
    const frame = /be rėm|be rem|drob|porėm|porem|canvas/.test(t) ? 'none' : /auks|aukso|gold|žalvar|brass|bronz/.test(t) ? 'gold'
      : /balt|white/.test(t) && !/balint/.test(t) ? 'white' : /ąžuol|azuol|oak|medi|wood|uosi|riešut|pušy|beržo|balint/.test(t) ? 'wood' : 'black';
    const woodHex = /riešut|walnut|tamsi/.test(t) ? '#6b4a32' : /balint|šviesi|beržo|pušy/.test(t) ? '#d6bf98' : '#b8925c';
    const mat = /paspart|passe/.test(t);
    const thick = /plon|thin|siaur/.test(t) ? 0.6 : /plat|stor|wide|mas/.test(t) ? 1.6 : 1;
    const d = it.dims || {};
    const w = d.w || 400, h = dimCount(it) >= 2 ? d.h || w : (/horizont|landscape|panoram/.test(t) ? w * 0.7 : w * 1.25);
    return { style, frame, woodHex, mat, thick, w, h };
  };
  K.artInfo = artInfo;

  const palette = (hex, rng) => {
    const [h, s0, l0] = rgbHsl(K.hexToRgb(hex) || [128, 128, 128]), s = Math.max(0.25, s0), l = clamp(l0, 0.3, 0.7);
    const d1 = 18 + rng() * 25, d2 = 160 + rng() * 40;
    return { base: hex, a: hsl(h + d1, s, l + 0.15), b: hsl(h + d2, s * 0.8, l), c: hsl(h, s, l - 0.25), d: hsl(h - d1, s * 0.9, l + 0.05),
      paper: hsl(h + 30, 0.18, 0.93), dark: hsl(h, s * 0.5, 0.14), mid: hsl(h + d1 * 0.5, s * 0.6, 0.62), h, s, l };
  };

  let grain = null; // vienas deterministinis grūdėtumo raštas (64×64), kuriamas vieną kartą
  const grainCanvas = () => {
    if (grain) return grain;
    const n = 64, c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n });
    const x = c.getContext('2d'), im = x.createImageData(n, n), r = K.rng('katgfx-grain');
    for (let i = 0; i < n * n; i++) { const v = (r() * 255) | 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return (grain = c);
  };

  const ART = {
    abstract(ctx, x, y, w, h, P, rng) {
      ctx.fillStyle = P.paper; ctx.fillRect(x, y, w, h);
      const cols = [P.base, P.a, P.b, P.c, P.d, P.mid], n = 5 + ((rng() * 4) | 0);
      for (let i = 0; i < n; i++) {
        const cx = x + rng() * w, cy = y + rng() * h, r = (0.12 + rng() * 0.3) * Math.min(w, h) * 1.3;
        ctx.globalAlpha = 0.6 + rng() * 0.35; ctx.fillStyle = cols[(rng() * cols.length) | 0];
        ctx.beginPath(); const k = 5 + ((rng() * 3) | 0); const ph = rng() * TAU;
        for (let j = 0; j <= k; j++) { const a = ph + (j / k) * TAU, rr = r * (0.7 + rng() * 0.5), px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.8; if (!j) ctx.moveTo(px, py); else ctx.quadraticCurveTo(cx + Math.cos(a - Math.PI / k) * rr * 1.25, cy + Math.sin(a - Math.PI / k) * rr, px, py); }
        ctx.fill();
      }
      ctx.globalAlpha = 0.8; ctx.strokeStyle = P.dark; ctx.lineWidth = Math.max(1, w * 0.02); ctx.lineCap = 'round'; // teptuko potėpiai
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(x + rng() * w, y + rng() * h); ctx.bezierCurveTo(x + rng() * w, y + rng() * h, x + rng() * w, y + rng() * h, x + rng() * w, y + rng() * h); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
    geometric(ctx, x, y, w, h, P, rng) {
      ctx.fillStyle = P.paper; ctx.fillRect(x, y, w, h);
      const cols = [P.base, P.a, P.b, P.c, P.dark, P.d], cx = 2 + ((rng() * 2) | 0), cy = Math.max(2, Math.round(cx * h / w));
      const cw = w / cx, ch = h / cy;
      for (let i = 0; i < cx; i++) for (let j = 0; j < cy; j++) {
        if (rng() < 0.18) continue;
        const X = x + i * cw, Y = y + j * ch, c = cols[(rng() * cols.length) | 0], kind = (rng() * 4) | 0; ctx.fillStyle = c; ctx.beginPath();
        if (kind === 0) ctx.rect(X + cw * 0.08, Y + ch * 0.08, cw * 0.84, ch * 0.84);
        else if (kind === 1) ctx.arc(X + cw / 2, Y + ch / 2, Math.min(cw, ch) * 0.4, 0, TAU);
        else if (kind === 2) { const r = (rng() * 4) | 0, c4 = [[X, Y], [X + cw, Y], [X + cw, Y + ch], [X, Y + ch]]; ctx.moveTo(...c4[r]); ctx.lineTo(...c4[(r + 1) % 4]); ctx.lineTo(...c4[(r + 2) % 4]); }
        else { const r = Math.min(cw, ch), q = (rng() * 4) | 0, ox = X + (q & 1 ? cw : 0), oy = Y + (q & 2 ? ch : 0); ctx.moveTo(ox, oy); ctx.arc(ox, oy, r, 0, TAU); }
        ctx.fill();
      }
      ctx.strokeStyle = P.dark; ctx.lineWidth = Math.max(1, w * 0.012); ctx.beginPath(); ctx.moveTo(x + w * (0.2 + rng() * 0.6), y); ctx.lineTo(x + w * (0.2 + rng() * 0.6), y + h); ctx.stroke();
    },
    landscape(ctx, x, y, w, h, P, rng) {
      const hz = y + h * (0.42 + rng() * 0.18);
      const sky = ctx.createLinearGradient(0, y, 0, hz); sky.addColorStop(0, hsl(P.h + 180, 0.35, 0.78)); sky.addColorStop(1, hsl(P.h + 20, 0.55, 0.86)); ctx.fillStyle = sky; ctx.fillRect(x, y, w, hz - y + 1);
      ctx.fillStyle = hsl(P.h + 25, 0.7, 0.75); ctx.beginPath(); ctx.arc(x + w * (0.2 + rng() * 0.6), hz - h * (0.08 + rng() * 0.15), Math.min(w, h) * 0.08, 0, TAU); ctx.fill(); // saulė
      const layers = 4;
      for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1), base = hz + (y + h - hz) * t * 0.75, amp = h * (0.08 - t * 0.03), f = 1.5 + rng() * 2, ph = rng() * TAU;
        ctx.fillStyle = K.mix(K.mix(P.base, '#ffffff', 0.55), P.c, t); ctx.beginPath(); ctx.moveTo(x, y + h);
        for (let k = 0; k <= 12; k++) { const px = x + (k / 12) * w; ctx.lineTo(px, base - amp * (0.5 + 0.5 * Math.sin(ph + (k / 12) * f * TAU)) - amp * 0.4 * Math.sin(ph * 2 + k * 0.9)); }
        ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      }
    },
    botanical(ctx, x, y, w, h, P, rng) {
      ctx.fillStyle = P.paper; ctx.fillRect(x, y, w, h);
      const n = 3 + ((rng() * 3) | 0), bx = x + w / 2, by = y + h * 1.02, cols = [P.base, P.c, P.d, K.shade(P.base, -0.2)];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * (0.5 + rng() * 0.2), len = h * (0.55 + rng() * 0.35);
        const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
        ctx.strokeStyle = P.c; ctx.lineWidth = Math.max(0.8, w * 0.008); ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + (ex - bx) * 0.4 + w * 0.05 * (rng() - 0.5), by + (ey - by) * 0.6, ex, ey); ctx.stroke();
        const leaves = 3 + ((rng() * 3) | 0);
        for (let j = 0; j <= leaves; j++) {
          const t = 0.35 + (j / leaves) * 0.65, lx = bx + (ex - bx) * t, ly = by + (ey - by) * t, side = j === leaves ? 0 : j % 2 ? 1 : -1;
          const la = a + side * (0.7 + rng() * 0.3), ll = Math.min(w, h) * (0.12 + rng() * 0.08) * (j === leaves ? 1.2 : 1);
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(la); ctx.fillStyle = cols[(rng() * cols.length) | 0];
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ll * 0.5, -ll * 0.32, ll, 0); ctx.quadraticCurveTo(ll * 0.5, ll * 0.32, 0, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(0.5, ll * 0.03); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ll * 0.9, 0); ctx.stroke(); ctx.restore();
        }
      }
    },
    photo(ctx, x, y, w, h, P, rng) {
      const g = ctx.createLinearGradient(x, y, x + w * (rng() * 0.6), y + h);
      g.addColorStop(0, K.shade(P.a, 0.25)); g.addColorStop(0.55, P.base); g.addColorStop(1, K.shade(P.c, -0.25)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      const sx = x + w * (0.25 + rng() * 0.5), sy = y + h * (0.3 + rng() * 0.4), r = Math.min(w, h) * (0.3 + rng() * 0.2); // neryškus objektas (bokeh)
      const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); rg.addColorStop(0, rgba(K.hexToRgb(K.shade(P.d, 0.45)), 0.85)); rg.addColorStop(1, rgba(K.hexToRgb(P.d), 0)); ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.18 + rng() * 0.2; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + rng() * w, y + rng() * h * 0.6, Math.min(w, h) * (0.03 + rng() * 0.05), 0, TAU); ctx.fill(); }
      const pat = ctx.createPattern(grainCanvas(), 'repeat'); // grūdėtumas
      ctx.save(); ctx.globalAlpha = 0.13; ctx.globalCompositeOperation = 'overlay'; ctx.translate(-((rng() * 64) | 0), -((rng() * 64) | 0)); ctx.fillStyle = pat; ctx.fillRect(x + 64, y + 64, w, h); ctx.restore();
      const v = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = v; ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    },
    typo(ctx, x, y, w, h, P, rng) {
      const dark = rng() < 0.35; ctx.fillStyle = dark ? P.dark : P.paper; ctx.fillRect(x, y, w, h);
      const ink = dark ? P.paper : P.dark, m = w * 0.12; let yy = y + h * 0.12;
      ctx.fillStyle = P.base; if (rng() < 0.6) { ctx.beginPath(); ctx.arc(x + w * (0.55 + rng() * 0.25), y + h * (0.55 + rng() * 0.2), Math.min(w, h) * 0.22, 0, TAU); ctx.fill(); } else ctx.fillRect(x, y + h * 0.7, w, h * 0.12);
      ctx.fillStyle = ink; const big = 2 + ((rng() * 2) | 0), bh = h * 0.085;
      for (let i = 0; i < big; i++) { ctx.fillRect(x + m, yy, (w - 2 * m) * (0.55 + rng() * 0.45), bh); yy += bh * 1.45; } // antraštės juostos
      yy += h * 0.04; const lh = Math.max(1, h * 0.022);
      for (let i = 0; i < 5 && yy < y + h * 0.88; i++) { ctx.globalAlpha = 0.75; ctx.fillRect(x + m, yy, (w - 2 * m) * (0.4 + rng() * 0.6), lh); yy += lh * 2.4; }
      ctx.globalAlpha = 1; ctx.fillStyle = P.a; ctx.fillRect(x + m, y + h * 0.9, w * 0.18, Math.max(1, h * 0.012));
    },
  };

  const FRAME = { wood: 0.055, black: 0.024, gold: 0.07, white: 0.045, none: 0 };
  /** Rėmas iš 4 nuožulnių kraštinių (apšvietimas iš viršaus kairės). */
  const drawFrame = (ctx, x, y, w, h, t, hex, kind, rng) => {
    const sides = [[[x, y], [x + w, y], [x + w - t, y + t], [x + t, y + t], 0.22], [[x, y], [x + t, y + t], [x + t, y + h - t], [x, y + h], 0.1],
      [[x + w, y], [x + w, y + h], [x + w - t, y + h - t], [x + w - t, y + t], -0.18], [[x, y + h], [x + t, y + h - t], [x + w - t, y + h - t], [x + w, y + h], -0.3]];
    sides.forEach(([a, b, c, d, k], i) => {
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath();
      if (kind === 'gold') { const horiz = i === 0 || i === 3, g = horiz ? ctx.createLinearGradient(0, a[1], 0, c[1]) : ctx.createLinearGradient(a[0], 0, c[0], 0);
        g.addColorStop(0, K.shade(hex, k - 0.25)); g.addColorStop(0.45, K.shade(hex, k + 0.35)); g.addColorStop(1, K.shade(hex, k - 0.3)); ctx.fillStyle = g; }
      else ctx.fillStyle = K.shade(hex, k);
      ctx.fill();
      if (kind === 'wood' && t > 3) { // kelios rievės išilgai kraštinės
        ctx.save(); ctx.clip(); ctx.strokeStyle = K.shade(hex, -0.25); ctx.globalAlpha = 0.45; ctx.lineWidth = Math.max(0.5, t * 0.08);
        const horiz = i === 0 || i === 3;
        for (let j = 0; j < 3; j++) { const o = (0.2 + j * 0.3 + (rng() - 0.5) * 0.1) * t; ctx.beginPath();
          if (horiz) { const yy = i === 0 ? y + o : y + h - o; ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + w * rng(), yy + (rng() - 0.5) * t * 0.4, x + w, yy); }
          else { const xx = i === 1 ? x + o : x + w - o; ctx.moveTo(xx, y); ctx.quadraticCurveTo(xx + (rng() - 0.5) * t * 0.4, y + h * rng(), xx, y + h); } ctx.stroke(); }
        ctx.restore();
      }
    });
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + t - 0.5, y + t - 0.5, w - 2 * t + 1, h - 2 * t + 1);
  };

  const artThumb = (ctx, it, s, R) => {
    const A = artInfo(it), rng = R.rng, u = s / 100;
    const v = (rng() - 0.5) * 0.04; // sienos atspalvis pagal ID
    const wg = ctx.createLinearGradient(0, 0, 0, s); wg.addColorStop(0, K.shade('#eeebe5', v)); wg.addColorStop(1, K.shade('#d9d4cb', v)); ctx.fillStyle = wg; ctx.fillRect(0, 0, s, s);
    const k = Math.min((s * 0.72) / A.w, (s * 0.76) / A.h), fw = A.w * k, fh = A.h * k, fx = (s - fw) / 2, fy = s * 0.54 - fh / 2;
    const t = Math.max(A.frame === 'none' ? 0 : 1.5, FRAME[A.frame] * A.thick * Math.max(fw, fh));
    // pakabinimas: vinis ir viela
    const ny = Math.max(2 * u, fy - s * 0.07);
    ctx.strokeStyle = 'rgba(40,36,30,.45)'; ctx.lineWidth = Math.max(0.6, u * 0.4); ctx.beginPath(); ctx.moveTo(fx + fw * 0.22, fy + 2); ctx.lineTo(s / 2, ny); ctx.lineTo(fx + fw * 0.78, fy + 2); ctx.stroke();
    ctx.fillStyle = '#6d665c'; ctx.beginPath(); ctx.arc(s / 2, ny, Math.max(1, u * 0.9), 0, TAU); ctx.fill();
    // šešėlis
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = Math.max(2, s * 0.035); ctx.shadowOffsetX = s * 0.012; ctx.shadowOffsetY = s * 0.022;
    ctx.fillStyle = '#777'; ctx.fillRect(fx, fy, fw, fh); ctx.restore();
    // vaizdo plotas
    let ix = fx + t, iy = fy + t, iw = fw - 2 * t, ih = fh - 2 * t;
    if (A.mat) { // paspartas
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(ix, iy, iw, ih);
      const m = Math.min(iw, ih) * 0.13; ix += m; iy += m; iw -= 2 * m; ih -= 2 * m;
      ctx.fillStyle = '#d9d4ca'; ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2); // nuožulnus pjūvis
    }
    const P = palette(it.hex, rng);
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
    ART[A.style](ctx, ix, iy, iw, ih, P, rng);
    ctx.restore();
    if (A.frame === 'none') { // drobė ant porėmio: šoninis kraštas
      const d = Math.max(1.5, Math.min(fw, fh) * 0.035);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.moveTo(fx + fw, fy); ctx.lineTo(fx + fw + d, fy + d); ctx.lineTo(fx + fw + d, fy + fh + d); ctx.lineTo(fx + fw, fy + fh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.moveTo(fx, fy + fh); ctx.lineTo(fx + fw, fy + fh); ctx.lineTo(fx + fw + d, fy + fh + d); ctx.lineTo(fx + d, fy + fh + d); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
    } else {
      const fhex = A.frame === 'wood' ? A.woodHex : A.frame === 'gold' ? '#c8a24a' : A.frame === 'white' ? '#f1efe9' : '#232325';
      drawFrame(ctx, fx, fy, fw, fh, t, fhex, A.frame, rng);
      if (A.frame !== 'none') { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(ix, iy, iw, ih * 0.4); } // stiklo atspindys
    }
  };

  const artDetail = (host, it) => {
    const size = Math.max(256, Math.min(1024, host.clientWidth || 512));
    return fallback2D(host, it, size);
  };

  K.register('art', { label: 'Paveikslai', styles: STYLES, thumb: artThumb, detail: artDetail });
})();
