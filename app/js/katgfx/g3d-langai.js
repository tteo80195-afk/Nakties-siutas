/* KatGfx: langai ('windows') – 2D miniatiūra (thumb) ir parametrinis 3D modelis (build).
   Parametrai iš pavadinimo / subkategorijos / medžiagos / matmenų: rėmo medžiaga (PVC, medis, aliuminis, medis–aliuminis),
   profilio plotis (mm), varčių skaičius ir skaidymas, atidarymo tipas, stiklo paketas (2/3 stiklų), palangės, stogo langai.
   3D: metrai, y aukštyn, pagrindas y = 0, centras x = z = 0; +z – lauko pusė. Viskas procedūriškai (be išorinių išteklių). */
(function () {
  const N = (window.N = window.N || {});
  const K = N.KatGfx;
  if (!K) return;

  const DEF_COL = { pvc: '#f3f3f0', wood: '#a8784a', alu: '#3b3e43', woodalu: '#a8784a' };
  const ALU_OUT = '#3b3e43';

  /* ---------- Parametrai ---------- */
  const params = (it) => {
    const name = String(it.name || '').toLowerCase(), sub = String(it.sub || '').toLowerCase(), mat = String(it.material || '').toLowerCase();
    const t = name + ' ' + sub + ' ' + mat;
    const roof = /stogo|mansard|stoglang/.test(sub + ' ' + name);
    // rėmas
    let frame = 'pvc';
    if (/med(?:i|ž)\S*\s*[-\u2013\u2014/+ ]\s*alium|wood\s*[-\u2013/ ]?\s*alu|medis-alu|mediena-alu/.test(t)) frame = 'woodalu';
    else if (/alium|alu\b|aluminum|aluminium/.test(t)) frame = 'alu';
    else if (/medi|medž|ąžuol|pušie|pušis|eglė|maumed|wood|klijuoto|sosn/.test(t)) frame = 'wood';
    else if (/pvc|plast/.test(t)) frame = 'pvc';
    // stiklo paketas
    let glass = 2;
    const gm = t.match(/(\d)\s*(?:-?ių|-?ų|x)?\s*stikl/);
    if (gm) glass = Math.max(1, Math.min(4, +gm[1]));
    else if (/trij\S* stikl|trigub|triple/.test(t)) glass = 3;
    else if (/vien\S* stikl|viengub|single/.test(t)) glass = 1;
    // profilio plotis mm (50–130 mm intervale; kiti mm skaičiai – ne profilis)
    let profile = 0;
    for (const m of t.matchAll(/(\d{2,3})\s*mm/g)) { const v = +m[1]; if (v >= 50 && v <= 130) { profile = v; break; } }
    if (!profile) { const pm = t.match(/profil\S*\s*(\d{2,3})/); if (pm && +pm[1] >= 50 && +pm[1] <= 130) profile = +pm[1]; }
    if (!profile) profile = roof ? 70 : glass >= 3 ? 82 : 70;
    // atidarymo tipas
    let opening = 'tiltturn';
    if (/\bhst\b|pakeliam\S*[- ]stumdom|lift/.test(t)) opening = 'hst';
    else if (/stumdom|slid/.test(t)) opening = 'slide';
    else if (/atverčiam\S*[- ]+varstom|varstom\S*[- ]+atverčiam|atverčiamas-varstomas/.test(t)) opening = 'tiltturn';
    else if (/fiksuot\S*\s*\+|\+\s*fiksuot|fiksuot\S* ir varstom/.test(t)) opening = 'tiltturn';
    else if (/atverčiam|tilt/.test(t)) opening = 'tilt';
    else if (/fiksuot|nevarstom|aklin|fixed/.test(t)) opening = 'fixed';
    else if (/varstom|turn/.test(t)) opening = 'turn';
    if (roof && !/fiksuot|atverčiam|varstom/.test(t)) opening = 'pivot';
    // varčių skaičius
    let n = 0;
    const nm = t.match(/(\d)\s*(?:-?ių|-?ų)?\s*(?:varč|dali|sekcij|laukų)/);
    if (nm) n = +nm[1];
    else if (/vienvėr|vienvarč|vienos varč/.test(t)) n = 1;
    else if (/dvivėr|dvivarč|dviej\S* varč|dvi varč/.test(t)) n = 2;
    else if (/trivarč|trij\S* varč/.test(t)) n = 3;
    const mixFixed = /fiksuot\S*\s*\+|\+\s*fiksuot|fiksuot\S* ir varstom/.test(t);
    if (!n) n = mixFixed ? 2 : (opening === 'hst' || opening === 'slide') ? 2 : 1;
    n = Math.max(1, Math.min(6, n));
    // dalys (kiekviena: tipas, vyrių pusė)
    const parts = [];
    for (let i = 0; i < n; i++) {
      let type = opening;
      if (mixFixed && i === 0) type = 'fixed';
      else if (opening === 'tiltturn' && n >= 2 && !mixFixed && i > 0 && i < n - 1) type = 'fixed';
      else if (opening === 'tiltturn' && n === 2 && !mixFixed && i === 0) type = 'turn';
      else if ((opening === 'hst' || opening === 'slide') && n >= 2 && i !== n - 1 && i !== 0) type = 'fixed';
      const hinge = n === 1 ? 'left' : i < n / 2 ? 'left' : 'right';
      parts.push({ type, hinge });
    }
    if ((opening === 'hst' || opening === 'slide') && n >= 2) parts[n - 1].type = 'fixed';
    const transom = /skersin|viršutin\S* (?:dal|fiksuot)|su viršlang|fram(?:uga|ug)/.test(t);
    // palangės
    const inner = /vidin\S* palang|palang\S* vidin|palangė vid/.test(t);
    const outer = /išorin\S* palang|palang\S* išorin|nuolaj|lauko palang/.test(t);
    const sillIn = inner || (/palang/.test(t) && !outer);
    const sillOut = outer || /abi palang|palangės abi|abiem pus/.test(t);
    // matmenys (mm)
    let w = it.dims && it.dims.w || 0, h = it.dims && it.dims.h || 0;
    if (!w) w = roof ? 780 : n * 600;
    if (!h) h = roof ? 980 : 1400;
    let pitch = 40;
    const am = t.match(/(\d{2})\s*°/); if (roof && am && +am[1] >= 15 && +am[1] <= 90) pitch = +am[1];
    const hasCol = String(it.color || '').trim() !== '';
    const color = hasCol ? it.hex : DEF_COL[frame];
    return { frame, profile, glass, opening, sashes: n, parts, transom, sillIn, sillOut, roof, pitch, w, h, color };
  };

  /* ---------- 2D miniatiūra ---------- */
  const thumb = (ctx, it, s, R) => {
    const P = params(it);
    R.studio(ctx, s, '#f4f6f8', '#dfe3e7');
    const col = P.color, dark = K.shade(col, -0.35);
    const glassFill = (x, y, w, h) => { const g = ctx.createLinearGradient(x, y, x + w, y + h); const a = R.rng() * 0.15; g.addColorStop(0, '#cfe3ee'); g.addColorStop(0.45 + a, '#9fbfd2'); g.addColorStop(0.5 + a, '#d9eaf2'); g.addColorStop(1, '#88a9bd'); return g; };
    if (P.roof) {
      // stogo langas: perspektyvinė pasvirusi plokštuma su apskarda
      const m = s * 0.12, W = s - 2 * m, ar = Math.min(1.6, Math.max(0.5, P.h / P.w));
      const wTop = W * 0.72, wBot = W, hh = Math.min(s - 2 * m, W * ar * 0.75);
      const cx = s / 2, y0 = (s - hh) / 2 + s * 0.03, y1 = y0 + hh;
      ctx.fillStyle = '#b4573f'; ctx.fillRect(0, s * 0.18, s, s * 0.82); // čerpių fonas
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = Math.max(1, s / 128);
      for (let y = s * 0.24; y < s; y += s / 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
      const quad = (k, fill) => { const dt = (wBot - wTop) / 2; const e = k; ctx.beginPath(); ctx.moveTo(cx - wTop / 2 - e, y0 - e); ctx.lineTo(cx + wTop / 2 + e, y0 - e); ctx.lineTo(cx + wBot / 2 + e + dt * 0, y1 + e); ctx.lineTo(cx - wBot / 2 - e, y1 + e); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
      R.floorShadow(ctx, cx, y1 + s * 0.03, wBot * 0.6, s * 0.04, 0.3);
      quad(s * 0.05, '#3a3d41'); // apskarda
      quad(s * 0.02, K.shade('#3a3d41', 0.25));
      quad(0, col);
      const fw = s * 0.07, gx0t = cx - wTop / 2 + fw * 0.8, gx1t = cx + wTop / 2 - fw * 0.8, gx0b = cx - wBot / 2 + fw, gx1b = cx + wBot / 2 - fw;
      ctx.beginPath(); ctx.moveTo(gx0t, y0 + fw * 0.8); ctx.lineTo(gx1t, y0 + fw * 0.8); ctx.lineTo(gx1b, y1 - fw); ctx.lineTo(gx0b, y1 - fw); ctx.closePath();
      ctx.fillStyle = glassFill(gx0t, y0, gx1b - gx0b, hh); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, s / 160); ctx.stroke();
      // rankena viršuje
      ctx.fillStyle = dark; ctx.fillRect(cx - s * 0.08, y0 + fw * 0.15, s * 0.16, Math.max(1, s * 0.02));
      return;
    }
    const sillH = P.sillIn || P.sillOut ? s * 0.05 : 0;
    const box = s * 0.8, ar = P.w / P.h;
    let W = ar >= 1 ? box : box * ar, H = ar >= 1 ? box / ar : box;
    H = Math.min(H, s * 0.8 - sillH);
    const x0 = (s - W) / 2, y0 = (s - H - sillH) / 2;
    R.floorShadow(ctx, s / 2, y0 + H + sillH + s * 0.02, W * 0.6, s * 0.035, 0.22);
    // rėmas
    const k = Math.min(W, H);
    const ff = k * (P.frame === 'alu' ? 0.045 : P.frame === 'wood' ? 0.065 : 0.055) * (P.profile / 70) ** 0.3;
    ctx.fillStyle = R.litFill(ctx, col, x0, y0, W, H, 0.08); ctx.fillRect(x0, y0, W, H);
    if (P.frame === 'woodalu') { ctx.strokeStyle = ALU_OUT; ctx.lineWidth = Math.max(1, ff * 0.35); ctx.strokeRect(x0 + ctx.lineWidth / 2, y0 + ctx.lineWidth / 2, W - ctx.lineWidth, H - ctx.lineWidth); }
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, s / 200); ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
    let ix = x0 + ff, iy = y0 + ff, iw = W - 2 * ff, ih = H - 2 * ff;
    if (P.transom) { const th = ih * 0.25; drawPart(ctx, R, P, { type: 'fixed', hinge: 'left' }, ix, iy, iw, th - ff * 0.4, col, dark, glassFill, k); iy += th + ff * 0.4; ih -= th + ff * 0.4; }
    const n = P.parts.length, mull = ff * 0.9, pw = (iw - mull * (n - 1)) / n;
    for (let i = 0; i < n; i++) drawPart(ctx, R, P, P.parts[i], ix + i * (pw + mull), iy, pw, ih, col, dark, glassFill, k);
    if (sillH) {
      ctx.fillStyle = P.sillOut ? '#9aa0a6' : '#f1efea';
      ctx.fillRect(x0 - s * 0.03, y0 + H, W + s * 0.06, sillH * 0.55);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(x0 - s * 0.03 + 0.5, y0 + H + 0.5, W + s * 0.06 - 1, sillH * 0.55 - 1);
    }
    // stiklų skaičius – brūkšneliai apatiniame dešiniajame kampe
    ctx.fillStyle = 'rgba(30,40,50,0.55)';
    for (let g = 0; g < P.glass; g++) ctx.fillRect(x0 + W - ff * 0.5 - (g + 1) * Math.max(2, s / 48), y0 + H - ff * 0.75, Math.max(1, s / 128), ff * 0.5);
  };
  function drawPart(ctx, R, P, part, x, y, w, h, col, dark, glassFill, k) {
    const sf = part.type === 'fixed' ? k * 0.012 : k * 0.045; // varčios rėmas (fiksuotam – tik glazūros juostelė)
    ctx.fillStyle = K.shade(col, 0.04); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, k / 260); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const gx = x + sf, gy = y + sf, gw = w - 2 * sf, gh = h - 2 * sf;
    ctx.fillStyle = glassFill(gx, gy, gw, gh); ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    // atidarymo ženklai (trikampės linijos: viršūnė – vyrių pusėje)
    ctx.save(); ctx.strokeStyle = 'rgba(25,30,40,0.75)'; ctx.lineWidth = Math.max(1, k / 180); ctx.setLineDash([]);
    const L = gx, Rr = gx + gw, T = gy, B = gy + gh, mx = gx + gw / 2, my = gy + gh / 2;
    const turn = () => { ctx.beginPath(); if (part.hinge === 'left') { ctx.moveTo(Rr, T); ctx.lineTo(L, my); ctx.lineTo(Rr, B); } else { ctx.moveTo(L, T); ctx.lineTo(Rr, my); ctx.lineTo(L, B); } ctx.stroke(); };
    const tilt = () => { ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(mx, B); ctx.lineTo(Rr, T); ctx.stroke(); };
    const arrow = (lift) => { const ay = gy + gh * 0.62, a0 = gx + gw * 0.2, a1 = gx + gw * 0.8, dir = part.hinge === 'left' ? 1 : -1, s0 = dir > 0 ? a0 : a1, s1 = dir > 0 ? a1 : a0, hs = Math.max(3, gw * 0.08);
      ctx.beginPath(); if (lift) { ctx.moveTo(s0, ay + hs); ctx.lineTo(s0, ay); } else ctx.moveTo(s0, ay); ctx.lineTo(s1, ay); ctx.moveTo(s1 - dir * hs, ay - hs * 0.6); ctx.lineTo(s1, ay); ctx.lineTo(s1 - dir * hs, ay + hs * 0.6); ctx.stroke(); };
    if (part.type === 'turn') turn();
    else if (part.type === 'tilt') tilt();
    else if (part.type === 'tiltturn') { turn(); ctx.setLineDash([Math.max(2, k / 40), Math.max(2, k / 60)]); tilt(); }
    else if (part.type === 'slide') arrow(false);
    else if (part.type === 'hst') arrow(true);
    else if (part.type === 'pivot') { ctx.beginPath(); ctx.moveTo(L, my); ctx.lineTo(Rr, my); ctx.stroke(); }
    ctx.restore();
    // rankena
    if (part.type !== 'fixed') {
      ctx.fillStyle = K.lum(col) > 0.5 ? '#c9ccd1' : '#e9e9e6';
      const hx = part.type === 'tilt' ? x + w / 2 - sf * 0.8 : part.hinge === 'left' ? x + w - sf * 0.7 : x + sf * 0.3, hy = part.type === 'tilt' ? y + sf * 0.25 : y + h * 0.5 - sf;
      if (part.type === 'tilt') ctx.fillRect(hx, hy, sf * 1.6, Math.max(1, sf * 0.4)); else ctx.fillRect(hx, hy, Math.max(1, sf * 0.4), sf * 2);
    }
  }

  K.register('windows', { label: 'Langai', thumb, params });

  /* ---------- 3D ---------- */
  const woodTex = (THREE, hex) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, 64, 256);
    const r = K.rng('langai-mediena' + hex);
    for (let i = 0; i < 40; i++) { x.strokeStyle = K.shade(hex, (r() - 0.5) * 0.3); x.globalAlpha = 0.5; x.lineWidth = 0.5 + r() * 1.5; const px = r() * 64; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (r() - 0.5) * 8, 80, px + (r() - 0.5) * 8, 170, px + (r() - 0.5) * 6, 256); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const build = (it, THREE) => {
    const P = params(it);
    const root = new THREE.Group(); root.name = 'langas-' + (it.id || '');
    root.userData.params = P;
    const W = P.w / 1000, H = P.h / 1000, D = P.profile / 1000;
    const mats = [];
    const M = (o) => { const m = new THREE.MeshStandardMaterial(o); mats.push(m); return m; };
    const isWood = P.frame === 'wood' || P.frame === 'woodalu';
    const frameMat = M(isWood ? { color: '#ffffff', map: woodTex(THREE, P.color), roughness: 0.62, metalness: 0 }
      : P.frame === 'alu' ? { color: P.color, roughness: 0.38, metalness: 0.75 } : { color: P.color, roughness: 0.42, metalness: 0 });
    const aluMat = M({ color: ALU_OUT, roughness: 0.38, metalness: 0.75 });
    const glassMat = M({ color: '#cfe6ef', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
    const sealMat = M({ color: '#1b1c1e', roughness: 0.8 });
    const handleMat = M({ color: '#d9dbde', roughness: 0.3, metalness: 0.85 });
    const box = (parent, w, h, d, x, y, z, mat, name) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (name) m.name = name; parent.add(m); return m; };
    const rectFrame = (parent, x, y, w, h, f, d, z, mat) => { // stačiakampis rėmas iš 4 tašelių; (x,y) – apatinis kairys kampas
      box(parent, w, f, d, x + w / 2, y + f / 2, z, mat); box(parent, w, f, d, x + w / 2, y + h - f / 2, z, mat);
      box(parent, f, h - 2 * f, d, x + f / 2, y + h / 2, z, mat); box(parent, f, h - 2 * f, d, x + w - f / 2, y + h / 2, z, mat); };
    // langas plokštumoje XY: x ∈ [-W/2, W/2], y ∈ [0, H], z ∈ [-D/2, D/2]
    const win = new THREE.Group(); win.name = 'langas';
    const remas = new THREE.Group(); remas.name = 'remas'; win.add(remas);
    const ff = P.frame === 'alu' ? 0.05 : P.frame === 'wood' ? 0.068 : 0.062;
    rectFrame(remas, -W / 2, 0, W, H, ff, D, 0, frameMat);
    if (P.frame === 'woodalu') rectFrame(remas, -W / 2, 0, W, H, ff * 0.9, 0.012, D / 2 + 0.006 - 0.012, aluMat); // aliuminio apdaila lauko pusėje (rėmo gylio ribose)
    const glassPanes = (parent, x, y, w, h, zc, dz) => { // stiklo paketas: P.glass stiklų su tarpikliu
      const gap = Math.min(0.016, dz / (P.glass + 1));
      for (let g = 0; g < P.glass; g++) { const z = zc + (g - (P.glass - 1) / 2) * gap; box(parent, w, h, 0.004, x + w / 2, y + h / 2, z, glassMat, 'stiklas'); }
      rectFrame(parent, x, y, w, h, 0.008, gap * (P.glass - 1) + 0.006, zc, sealMat);
    };
    const sashDepth = D * 0.88;
    const part3d = (part, x, y, w, h, zOff) => {
      const g = new THREE.Group(); g.name = 'varcia'; g.userData.type = part.type; g.userData.hinge = part.hinge;
      if (part.type === 'fixed') { glassPanes(g, x + 0.012, y + 0.012, w - 0.024, h - 0.024, zOff, D * 0.6); rectFrame(g, x, y, w, h, 0.014, D * 0.5, zOff - D * 0.2, frameMat); }
      else {
        const sf = P.frame === 'alu' ? 0.05 : 0.068;
        rectFrame(g, x, y, w, h, sf, sashDepth, zOff - D * 0.04, frameMat);
        glassPanes(g, x + sf * 0.85, y + sf * 0.85, w - sf * 1.7, h - sf * 1.7, zOff, sashDepth * 0.7);
        // rankena vidaus pusėje (−z)
        const hz = zOff - D * 0.04 - sashDepth / 2 - 0.012;
        const hx = part.type === 'tilt' || part.type === 'pivot' ? x + w / 2 : part.hinge === 'left' ? x + w - sf / 2 : x + sf / 2;
        const hy = part.type === 'tilt' || part.type === 'pivot' ? y + h - sf / 2 : y + h / 2;
        box(g, 0.03, 0.07, 0.012, hx, hy, hz + 0.004, handleMat, 'rankena');
        const lever = box(g, 0.022, 0.13, 0.018, hx, hy - 0.05, hz - 0.012, handleMat);
        if (part.type === 'tilt' || part.type === 'pivot') { lever.rotation.z = Math.PI / 2; lever.position.set(hx + 0.05, hy, hz - 0.012); }
      }
      win.add(g); return g;
    };
    let ix = -W / 2 + ff, iy = ff, iw = W - 2 * ff, ih = H - 2 * ff;
    if (P.transom) { const th = ih * 0.25; part3d({ type: 'fixed', hinge: 'left' }, ix, iy + ih - th, iw, th, 0); box(remas, iw, ff * 0.8, D, 0, iy + ih - th - ff * 0.4, 0, frameMat, 'skersinis'); ih -= th + ff * 0.8; }
    const n = P.parts.length, slide = P.opening === 'hst' || P.opening === 'slide';
    const mull = slide ? 0 : ff * 0.9;
    const pw = slide ? (iw + (n - 1) * 0.06) / n : (iw - mull * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const px = slide ? ix + i * (pw - 0.06) : ix + i * (pw + mull);
      const z = slide ? (P.parts[i].type === 'fixed' ? D * 0.2 : -D * 0.2) : 0;
      part3d(P.parts[i], px, iy, pw, ih, z);
      if (!slide && i < n - 1) box(remas, mull, ih, D, px + pw + mull / 2, iy + ih / 2, 0, frameMat, 'stulpelis');
    }
    // palangės (rėmo pločio – modelio gabaritas lieka lygus prekės matmenims)
    if (P.sillIn && !P.roof) { const s = box(win, W, 0.02, 0.25, 0, 0.01, -D / 2 - 0.125, M({ color: '#f1efea', roughness: 0.5 }), 'palange-vidine'); s.userData.sill = 'in'; }
    if (P.sillOut && !P.roof) { const s = box(win, W, 0.012, 0.2, 0, 0.006, D / 2 + 0.1, aluMat, 'palange-isorine'); s.userData.sill = 'out'; }
    if (!P.roof) { root.add(win); }
    else {
      // stogo langas: pasvirusi plokštuma su apskarda; lango pagrindas ant y = 0
      const a = P.pitch * Math.PI / 180;
      const tilt = new THREE.Group(); tilt.name = 'nuolydis';
      win.position.z = -D / 2; // apatinis lango kraštas – sukimosi ašyje
      const flash = new THREE.Group(); flash.name = 'apskarda';
      const fm = M({ color: '#3a3d41', roughness: 0.45, metalness: 0.6 });
      const e = 0.045, ft = 0.0015;
      box(flash, W + 2 * e, e, ft + 0.03, 0, -e / 2, -D / 2 + 0.01, fm); // apatinė (prijuostė)
      box(flash, W + 2 * e, e, 0.03, 0, H + e / 2, -D / 2 - 0.005, fm); // viršutinė
      box(flash, e, H, 0.03, -W / 2 - e / 2, H / 2, -D / 2 - 0.005, fm); box(flash, e, H, 0.03, W / 2 + e / 2, H / 2, -D / 2 - 0.005, fm);
      box(flash, W + 0.01, 0.012, D * 0.4, 0, H - 0.006, -D * 0.1, fm, 'virsutine-apskarda'); // viršutinis gaubtas
      win.add(flash);
      tilt.add(win);
      tilt.rotation.x = -(Math.PI / 2 - a); // plokštuma pasvirusi nuo vertikalės
      root.add(tilt);
      root.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(root);
      tilt.position.y -= bb.min.y; tilt.position.z -= (bb.min.z + bb.max.z) / 2;
    }
    root.userData.dispose = () => { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); } };
    return root;
  };
  if (K.register3d) K.register3d('windows', { label: 'Langai', params, build });
  K.LangaiGfx = { params, build, thumb };
})();
