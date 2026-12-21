/* VARIANTAI: savos procedūrinės miniatiūros tiems variantams, kurių N.KatGfx generatoriai neparodo skirtumų:
   laiptai (forma, medžiaga, turėklo tipas), virtuvės (išdėstymas, fasado rūšis, stalviršis), vonios (komplektas, dušas / vonia, armatūra),
   stogai (forma + dangos raštas). Izometrinis piešinys ant 2D canvas – be nuotraukų, be išorinių išteklių, deterministinis.
   N.VariantaiVaizdai.draw(rec, canvas, size) → true, jei nupiešė (kitaip kvieskite N.KatGfx). Tik procedūriniai variantai (saltinis.tipas 'procedurinis'). */
(function () {
  const N = (window.N = window.N || {});
  const VV = (N.VariantaiVaizdai = N.VariantaiVaizdai || {});
  const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

  /* ---------- spalvų pagalbinės ---------- */
  const hx = (h) => { h = String(h || '#999999').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const sh = (h, k) => { const c = hx(h).map((v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))))); return 'rgb(' + c.join(',') + ')'; };
  const lum = (h) => { const [r, g, b] = hx(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

  /* ---------- izometrija: (X – į dešinę-žemyn, Z – į kairę-žemyn, Y – aukštyn) ---------- */
  function mkIso(ctx, S, ox, oy, u) {
    const P = (X, Y, Z) => [ox + (X - Z) * C30 * u, oy + (X + Z) * S30 * u - Y * u];
    const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.6; ctx.stroke(); } };
    /* kvadras: viršus + dvi matomos sienos (X+ ir Z+); deco(face, quad) – papildomas piešinys ant sienų */
    const box = (X, Y, Z, w, h, d, col, o) => {
      o = o || {};
      const a = P(X, Y + h, Z), b = P(X + w, Y + h, Z), c = P(X + w, Y + h, Z + d), e = P(X, Y + h, Z + d);
      const r0 = P(X + w, Y, Z), r1 = P(X + w, Y, Z + d), l1 = P(X, Y, Z + d);
      const top = o.top || sh(col, 0.18);
      ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
      poly([a, b, c, e], top, o.line === false ? null : 'rgba(0,0,0,.18)');
      poly([e, c, r1, l1], sh(col, -0.1), o.line === false ? null : 'rgba(0,0,0,.2)');   // priekis (Z+), kairė
      poly([b, c, r1, r0], sh(col, -0.24), o.line === false ? null : 'rgba(0,0,0,.2)');  // šonas (X+), dešinė
      ctx.globalAlpha = 1;
      if (o.deco) { o.deco('Z', [e, c, r1, l1]); o.deco('X', [b, c, r1, r0]); }
    };
    return { P, poly, box };
  }
  /* bilinear taškas keturkampyje [tl, tr, br, bl] */
  const bl = (q, s, t) => { const x1 = q[0][0] + (q[1][0] - q[0][0]) * s, y1 = q[0][1] + (q[1][1] - q[0][1]) * s, x2 = q[3][0] + (q[2][0] - q[3][0]) * s, y2 = q[3][1] + (q[2][1] - q[3][1]) * s; return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; };
  const line = (ctx, a, b, col, w) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.stroke(); };
  const bg = (ctx, S) => { const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#f6f4ef'); g.addColorStop(1, '#e4e1da'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); };
  const shadow = (ctx, S, cx, cy, rx) => { ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * 0.32, 0, 0, 7); ctx.fill(); };

  /* ============================ LAIPTAI ============================ */
  function laiptai(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, col = rec.vizualas.spalva || '#c9a27a', type = p.type || 'straight', st = p.structure || 'wood';
    const dark = '#3b3f45';
    const u = S / 8.2, I = mkIso(ctx, S, S * 0.5, S * 0.84, u), box = I.box, P = I.P;
    const R = 0.26, T = 0.28, W = 1.0; // pakopos aukštis, gylis, plotis
    const tread = (x, y, z, w, d) => { // viena pakopa pagal struktūrą
      if (st === 'concrete') box(x, 0, z, w, y + 0.06, d, p.tread === 'betonas' ? '#8f8c88' : col, { top: sh(col, 0.2) });
      else if (st === 'steel-wood') box(x, y, z, w, 0.07, d, col);
      else { box(x, y - R, z, w, R, d, sh(col, -0.05)); box(x, y, z, w, 0.06, d, col); }
    };
    const rails = []; // [A, B] viršutinės turėklo linijos taškai (3D)
    const flight = (x0, z0, dir, n, y0) => { // dir: 'x' arba '-x' arba 'z'
      for (let i = 0; i < n; i++) {
        const y = y0 + (i + 1) * R;
        if (dir === 'x') tread(x0 + i * T, y, z0, T, W);
        else if (dir === '-x') tread(x0 - (i + 1) * T, y, z0, T, W);
        else tread(x0, y, z0 + i * T, W, T);
      }
      return y0 + n * R;
    };
    let top = 0;
    const FL = type === 'floating';
    if (type === 'spiral') {
      const n = 11, cx = 2, cz = 2, rr = 1.35;
      box(cx - 0.09, 0, cz - 0.09, 0.18, n * R + 0.6, 0.18, dark);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2.1 + 0.4, a1 = a0 + 0.62, y = (i + 1) * R * 0.95;
        const pts = [P(cx, y, cz), P(cx + Math.cos(a0) * rr, y, cz + Math.sin(a0) * rr), P(cx + Math.cos((a0 + a1) / 2) * rr * 1.04, y, cz + Math.sin((a0 + a1) / 2) * rr * 1.04), P(cx + Math.cos(a1) * rr, y, cz + Math.sin(a1) * rr)];
        I.poly(pts, sh(col, 0.05 + (i % 2) * 0.1), 'rgba(0,0,0,.25)');
        const q = [P(cx + Math.cos(a0) * rr, y, cz + Math.sin(a0) * rr), P(cx + Math.cos(a1) * rr, y, cz + Math.sin(a1) * rr), P(cx + Math.cos(a1) * rr, y - 0.06, cz + Math.sin(a1) * rr), P(cx + Math.cos(a0) * rr, y - 0.06, cz + Math.sin(a0) * rr)];
        I.poly(q, sh(col, -0.25));
      }
      top = n * R;
      const sx = 0, rl = (i, a) => P(cx + Math.cos(a) * rr * 0.97, (i + 1) * R * 0.95 + 0.9, cz + Math.sin(a) * rr * 0.97);
      for (let i = 0; i < n; i += 1) { const a0 = (i / n) * Math.PI * 2.1 + 0.4 + 0.5; railDraw(ctx, p.rail, P(cx + Math.cos(a0) * rr * 0.97, (i + 1) * R * 0.95, cz + Math.sin(a0) * rr * 0.97), 0.9 * u, col, i === 0 ? 'first' : ''); }
      void sx; void rl;
    } else if (type === 'straight' || FL) {
      if (FL) box(-0.3, -0.1, -0.15, 0.3, 2.9, 1.3, '#d9d6d0');            // siena, į kurią kabinami laiptai
      if (st !== 'concrete' && !FL) box(0, 0, 0.48, 7 * T + 0.05, 0.12, 0.04, dark, { line: false }); // vidurinė sija (po pakopomis)
      top = flight(0, 0, 'x', 8, 0);
      rails.push([[0, 0, W + 0.02], [8 * T, top, W + 0.02]]);
    } else if (type === 'L-landing' || type === 'L-winder') {
      const n1 = 4, y1 = flight(0, 0, 'x', n1, 0);
      const lx = n1 * T;
      if (type === 'L-landing') { tread(lx, y1 + R, 0, W, W); top = flight(lx, W, 'z', 4, y1 + R); rails.push([[0, 0, W + 0.02], [lx, y1, W + 0.02]], [[lx + W + 0.02, y1 + R, W], [lx + W + 0.02, top, W + 4 * T]]); }
      else { for (let i = 0; i < 3; i++) tread(lx, y1 + (i + 1) * R, i * (W / 3), W, W / 3 + 0.04); top = flight(lx, W, 'z', 3, y1 + 3 * R); rails.push([[0, 0, W + 0.02], [lx, y1, W + 0.02]], [[lx + W + 0.02, y1 + 3 * R, W], [lx + W + 0.02, top, W + 3 * T]]); }
    } else { // U
      const n1 = 4, y1 = flight(0, 0, 'x', n1, 0), lx = n1 * T;
      tread(lx, y1 + R, 0, W, 2 * W + 0.12); top = flight(lx, 0, '-x', 4, y1 + R) && 0;
      let y = y1 + R; for (let i = 0; i < 4; i++) { y += R; tread(lx - (i + 1) * T, y, W + 0.12, T, W); } top = y;
      rails.push([[0, 0, W + 0.02], [lx, y1, W + 0.02]], [[lx, y1 + R, 2 * W + 0.14], [0, top, 2 * W + 0.14]]);
    }
    rails.forEach(([a, b]) => railLine(ctx, P, a, b, p.rail, u, col));
    if (type !== 'spiral' && type !== 'floating') { /* pakopų pagrindas */ }
  }
  /* turėklas tarp dviejų 3D taškų: a = [X,Y,Z] apačia, b = viršus */
  function railLine(ctx, P, a, b, kind, u, col) {
    const H = 0.85, N = 9;
    const A = P(a[0], a[1] + H, a[2]), B = P(b[0], b[1] + H, b[2]);
    const frame = kind === 'wood-balusters' ? '#9a7048' : '#2d2f33';
    if (kind === 'glass') {
      const A0 = P(a[0], a[1] + 0.1, a[2]), B0 = P(b[0], b[1] + 0.1, b[2]);
      ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(B0[0], B0[1]); ctx.closePath(); ctx.fillStyle = 'rgba(150,205,225,.38)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
    } else if (kind === 'horizontal-rods') {
      [0.25, 0.5, 0.75].forEach((t) => line(ctx, P(a[0], a[1] + H * t, a[2]), P(b[0], b[1] + H * t, b[2]), frame, 1.2));
      line(ctx, P(a[0], a[1], a[2]), P(a[0], a[1] + H, a[2]), frame, 2); line(ctx, P(b[0], b[1], b[2]), P(b[0], b[1] + H, b[2]), frame, 2);
    } else {
      for (let i = 0; i <= N; i++) { const t = i / N; line(ctx, P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + H, a[2] + (b[2] - a[2]) * t), frame, kind === 'wood-balusters' ? 2 : 1); }
    }
    line(ctx, A, B, kind === 'wood-balusters' ? '#7a5632' : '#1f2124', 2.4);
  }
  function railDraw(ctx, kind, base, h, col, first) { const frame = kind === 'wood-balusters' ? '#9a7048' : kind === 'glass' ? 'rgba(150,205,225,.8)' : '#2d2f33'; line(ctx, base, [base[0], base[1] - h], frame, kind === 'horizontal-rods' ? 1 : 1.4); if (first === 'first') ctx.fillStyle = frame; }

  /* ============================ VIRTUVĖS ============================ */
  function virtuves(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, col = rec.vizualas.spalva || '#dddddd', layout = p.layout || 'straight', front = p.front || 'laminate', wt = p.worktop || 'laminate';
    const u = S / 8.4, I = mkIso(ctx, S, S * 0.5, S * 0.66, u), box = I.box, P = I.P;
    const D = 0.62, H = 0.88, TH = 0.05;
    // grindys
    I.poly([P(-0.3, 0, -0.3), P(4.6, 0, -0.3), P(4.6, 0, 3.6), P(-0.3, 0, 3.6)], '#e9e5dc', 'rgba(0,0,0,.1)');
    const WTC = { laminate: lum(col) > 0.5 ? '#f1f0ec' : '#3b3d40', quartz: '#ecebe6', granite: '#2a2b2e', oak: '#b88a58', steel: '#c9ccce', concrete: '#a9a7a2' }[wt] || '#ddd';
    const deco = (face, q) => {
      const cols = face === 'Z' ? 3 : 2;
      for (let i = 0; i < cols; i++) {
        const s0 = i / cols + 0.02, s1 = (i + 1) / cols - 0.02;
        const door = [bl(q, s0, 0.06), bl(q, s1, 0.06), bl(q, s1, 0.94), bl(q, s0, 0.94)];
        ctx.beginPath(); door.forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath(); ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 0.7; ctx.stroke();
        if (front === 'shaker') { const inn = [bl(q, s0 + 0.06 / cols, 0.2), bl(q, s1 - 0.06 / cols, 0.2), bl(q, s1 - 0.06 / cols, 0.8), bl(q, s0 + 0.06 / cols, 0.8)]; ctx.beginPath(); inn.forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath(); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.1; ctx.stroke(); }
        if (front === 'veneer' || front === 'solid-oak') for (let g = 1; g < 5; g++) line(ctx, bl(q, s0 + 0.03, g / 5), bl(q, s1 - 0.03, g / 5 + 0.02), 'rgba(90,55,25,.35)', 0.7);
        if (front === 'acrylic-gloss') line(ctx, bl(q, s0 + 0.1 / cols, 0.1), bl(q, s0 + 0.5 / cols, 0.55), 'rgba(255,255,255,.7)', 1.6);
        if (front === 'concrete-look') for (let g = 0; g < 8; g++) { const t = bl(q, s0 + ((g * 37) % 10) / 10 / cols, ((g * 53) % 10) / 10); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(t[0], t[1], 1.6, 1.6); }
        const hd = bl(q, s1 - 0.12 / cols, 0.2), he = bl(q, s1 - 0.12 / cols, 0.34);
        line(ctx, hd, he, front === 'fenix' ? 'rgba(0,0,0,.55)' : '#555', 1.6);
      }
    };
    const run = (x, z, w, d) => { box(x, 0, z, w, H, d, col, { deco }); box(x - 0.01, H, z - 0.01, w + 0.02, TH, d + 0.02, WTC, { top: sh(WTC, 0.08) }); };
    const L = 4.4;
    if (layout === 'galley') { run(0, 0, L, D); run(0, 2.55, L, D); }
    else if (layout === 'island') { run(0, 0, L, D); run(1.1, 1.7, 2.2, 0.95); }
    else if (layout === 'peninsula') { run(0, 0, L, D); run(L - 0.9, D, 0.9, 1.5); }
    else if (layout === 'L') { run(0, 0, L, D); run(0, D, D, 2.8); }
    else if (layout === 'U') { run(0, 0, L, D); run(0, D, D, 2.8); run(L - D, D, D, 2.8); }
    else run(0, 0, L, D);
    if (layout !== 'island' && layout !== 'peninsula') for (let i = 0; i < 4; i++) box(0.15 + i * 1.06, 1.5, 0.0, 0.98, 0.75, 0.36, col, { deco });
    // aukšta spinta kampe (aukštos spintos – visiems išdėstymams)
    box(L, 0, 0, 0.62, 2.1, D, sh(col, -0.04), { deco });
  }

  /* tikri virtuvės produktai: pagal tipą – stalviršis, durys / fasadas, spintelė, baldų komplektas (spalva – produkto) */
  function virtuvesTikras(ctx, S, rec) {
    const col = rec.vizualas.spalva || '#d9d6cf', T = String(rec.tipas || '').toLowerCase(), u = S / 7, I = mkIso(ctx, S, S * 0.5, S * 0.66, u), box = I.box, P = I.P;
    const dim = (rec.matmenys && rec.matmenys.mm) || [];
    if (/stalvir/.test(T)) { const L = Math.max(1.5, Math.min(3.6, (Math.max(dim[0] || 2000, dim[1] || 600) / 1000) * 1.2)); box(0, 0.8, 0.2, L, 0.12, 1.2, col, { top: sh(col, 0.12) }); [0.1, L - 0.2].forEach((x) => box(x, 0, 0.3, 0.1, 0.8, 1.0, '#8a857d', { line: false })); }
    else if (/fasad|durys/.test(T)) { box(1, 0, 1, 1.1, 1.7, 0.08, col, { deco: (f, q) => { const a = bl(q, 0.12, 0.1), b = bl(q, 0.88, 0.9); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; if (f === 'Z') ctx.strokeRect(a[0], a[1] < b[1] ? a[1] : b[1], b[0] - a[0], Math.abs(b[1] - a[1])); line(ctx, bl(q, 0.85, 0.35), bl(q, 0.85, 0.5), '#555', 2); } }); }
    else if (/spintel/.test(T)) { box(1, 0, 0.8, 1.2, 0.9, 0.62, col, { deco: (f, q) => { for (let i = 0; i < 2; i++) { const s0 = i / 2 + 0.03, s1 = (i + 1) / 2 - 0.03; ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); [bl(q, s0, 0.06), bl(q, s1, 0.06), bl(q, s1, 0.94), bl(q, s0, 0.94)].forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath(); ctx.stroke(); line(ctx, bl(q, s1 - 0.08, 0.2), bl(q, s1 - 0.08, 0.32), '#555', 1.6); } } }); box(0.99, 0.9, 0.79, 1.22, 0.05, 0.64, '#ecebe6', { top: '#f3f2ee' }); }
    else { const n = Math.max(2, Math.min(5, Math.round(Math.max(dim[0] || 2400, dim[1] || 0) / 700))); for (let i = 0; i < n; i++) box(i * 0.82, 0, 0.3, 0.8, 0.9, 0.62, col, { deco: (f, q) => { ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); [bl(q, 0.06, 0.06), bl(q, 0.94, 0.06), bl(q, 0.94, 0.94), bl(q, 0.06, 0.94)].forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath(); ctx.stroke(); line(ctx, bl(q, 0.82, 0.2), bl(q, 0.82, 0.32), '#555', 1.6); } }); box(-0.01, 0.9, 0.29, n * 0.82 + 0.02, 0.05, 0.64, '#ecebe6', { top: '#f3f2ee' }); if (n >= 3) for (let i = 0; i < n - 1; i++) box(i * 0.82 + 0.05, 1.5, 0.3, 0.75, 0.7, 0.36, col, { line: true }); }
  }

  /* virtuvės technika (šaldytuvas, orkaitė, indaplovė, kaitlentė) – pagal tipą / pavadinimą, spalvą ir plotį */
  function technika(ctx, S, rec) {
    const T = String((rec.tipas || '') + ' ' + (rec.pavadinimas || '')).toLowerCase(), dm = (rec.matmenys && rec.matmenys.mm) || [];
    const wcm = Math.max(45, Math.min(95, (dm.find((x) => x >= 400 && x <= 1000) || 600) / 10)) / 60;
    const kind = /šaldytuv|saldytuv|fridge/.test(T) ? 'fridge' : /orkait|mikrobang|oven/.test(T) ? 'oven' : /indaplov/.test(T) ? 'dish' : /kaitlent|hob/.test(T) ? 'hob' : 'fridge';
    const col = rec.vizualas.spalva || { fridge: '#c9cbcd', oven: '#2e3033', dish: '#c4c6c8', hob: '#1f2124' }[kind];
    const u = S / 6, I = mkIso(ctx, S, S * 0.5, S * 0.7, u), box = I.box, P = I.P, W = 1.1 * wcm;
    const brand = String(rec.gamintojas || '').slice(0, 9).toUpperCase(); // gamintojo pavadinimas ant priekio (tikras faktas) – kortelės skiriasi ir ženklu
    const mark = (f, q, a, b) => { if (f === 'Z' && brand) { const c = bl(q, a, b); ctx.fillStyle = 'rgba(30,30,30,.75)'; ctx.font = 'bold ' + Math.round(S / 22) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(brand, c[0], c[1]); } };
    const handle = (f, q, a, b) => { if (f === 'Z') line(ctx, bl(q, a, b), bl(q, a, b + 0.18), '#444', 2.2); };
    if (kind === 'fridge') {
      const side = /side|dvid|dviej/.test(T), w = side ? 1.7 : W, h = /integruo|įmontuo|178|194/.test(T) ? 2.9 : 3.1;
      box(0, 0, 0, w, h, 1.1, col, { deco: (f, q) => { if (f !== 'Z') return; line(ctx, bl(q, 0, 0.62), bl(q, 1, 0.62), 'rgba(0,0,0,.4)', 1.2); if (side) line(ctx, bl(q, 0.5, 0), bl(q, 0.5, 1), 'rgba(0,0,0,.4)', 1.2); handle(f, q, side ? 0.46 : 0.9, 0.3); handle(f, q, side ? 0.54 : 0.9, 0.7); mark(f, q, 0.5, 0.52); } });
    } else if (kind === 'oven') {
      box(0, 0, 0, 1.7 * wcm, 1.7, 1.1, col, { deco: (f, q) => { if (f !== 'Z') return; I.poly([bl(q, 0.1, 0.4), bl(q, 0.9, 0.4), bl(q, 0.9, 0.88), bl(q, 0.1, 0.88)], 'rgba(150,190,210,.35)', 'rgba(255,255,255,.4)'); for (let i = 0; i < 4; i++) { const c = bl(q, 0.2 + i * 0.2, 0.2); ctx.beginPath(); ctx.arc(c[0], c[1], 2.2, 0, 7); ctx.fillStyle = '#cfd1d3'; ctx.fill(); } line(ctx, bl(q, 0.1, 0.33), bl(q, 0.9, 0.33), '#aaa', 1.6); ctx.fillStyle = '#ddd'; mark(f, q, 0.5, 0.1); } });
    } else if (kind === 'dish') {
      box(0, 0, 0, 1.6 * wcm, 2.0, 1.1, col, { deco: (f, q) => { if (f !== 'Z') return; line(ctx, bl(q, 0.05, 0.16), bl(q, 0.95, 0.16), 'rgba(0,0,0,.35)', 1.2); handle(f, q, 0.5, 0.05); mark(f, q, 0.5, 0.6); for (let i = 0; i < 3; i++) { const c = bl(q, 0.2 + i * 0.12, 0.08); ctx.beginPath(); ctx.arc(c[0], c[1], 1.6, 0, 7); ctx.fillStyle = '#999'; ctx.fill(); } } });
    } else {
      box(0, 0, 0, 2.2 * wcm, 0.12, 1.8, col, { top: sh(col, 0.08) });
      const induct = /indukc/.test(T);
      [[0.3, 0.3], [0.3, 1.05], [1.1 * wcm, 0.3], [1.1 * wcm, 1.05]].forEach(([x, z]) => { if (induct) { box(x, 0.12, z, 0.7, 0.01, 0.7, '#444', { line: false }); } else { const a = P(x + 0.35, 0.13, z + 0.35); ctx.beginPath(); ctx.ellipse(a[0], a[1], 0.42 * C30 * u, 0.42 * S30 * u, 0, 0, 7); ctx.fillStyle = '#3b3d40'; ctx.fill(); ctx.strokeStyle = '#999'; ctx.stroke(); } });
    }
  }

  /* ============================ ARKINIAI LANGAI IR DURYS (fasado vaizdas) ============================ */
  function arkinis(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, col = rec.vizualas.spalva || '#f2f1ed', door = rec.kategorija === 'durys';
    const wcm = p.w || (door ? 100 : 120), hcm = p.h || (door ? 220 : 180), k = Math.min((S * 0.62) / wcm, (S * 0.74) / hcm), w = wcm * k, h = hcm * k, x0 = (S - w) / 2, y1 = S * 0.9, y0 = y1 - h, r = w / 2, fw = Math.max(3, S * (door ? 0.035 : 0.03));
    ctx.fillStyle = '#ece8df'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#d9d4c8'; ctx.fillRect(0, y1, S, S - y1);
    const arch = (x, y, wd, hd, inset) => { const rr = wd / 2 - inset; ctx.beginPath(); ctx.moveTo(x + inset, y + hd); ctx.lineTo(x + inset, y + rr + inset); ctx.arc(x + wd / 2, y + rr + inset, rr, Math.PI, 0); ctx.lineTo(x + wd - inset, y + hd); ctx.closePath(); };
    // anga ir šešėlis
    ctx.save(); arch(x0 - 3, y0 - 3, w + 6, h + 3, 0); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill(); ctx.restore();
    arch(x0, y0, w, h, 0); ctx.fillStyle = col; ctx.fill();                                        // rėmas
    const gx = x0 + fw, gw = w - 2 * fw, gy = y0 + fw, gh = h - 2 * fw - (door ? 0 : 0);
    if (door && !p.glazing) { // durys: skydeliai
      arch(x0, y0, w, h, fw); ctx.fillStyle = sh(col, -0.08); ctx.fill();
      [[0.14, 0.12, 0.72, 0.30], [0.14, 0.5, 0.72, 0.4]].forEach(([a, b, c, d]) => { ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.4; ctx.strokeRect(x0 + w * a, y0 + h * (b + 0.12), w * c, h * d - h * 0.12); });
      ctx.beginPath(); ctx.arc(x0 + w * 0.84, y0 + h * 0.62, S * 0.014, 0, 7); ctx.fillStyle = '#b8a066'; ctx.fill();
    } else {
      arch(x0, y0, w, h, fw); const g = ctx.createLinearGradient(x0, y0, x0 + w, y1); g.addColorStop(0, '#cfe6ee'); g.addColorStop(1, '#8fb4c6'); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = sh(col, -0.3); ctx.lineWidth = 1.2;
      const n = p.sashes >= 2 ? 2 : 1; if (n === 2) line(ctx, [x0 + w / 2, y0 + r * 0.55], [x0 + w / 2, y1], sh(col, -0.1), fw * 0.7);
      ctx.save(); arch(x0, y0, w, h, fw); ctx.clip(); ctx.beginPath(); ctx.moveTo(x0, y0 + r); ctx.lineTo(x0 + w, y0 + r); ctx.strokeStyle = sh(col, -0.1); ctx.lineWidth = fw * 0.6; ctx.stroke(); ctx.restore();
      line(ctx, [x0 + fw, y0 + r + fw * 0.3], [x0 + w * 0.42, y0 + fw * 1.2], 'rgba(255,255,255,.55)', 2);
    }
    arch(x0, y0, w, h, 0); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.3; ctx.stroke();
    arch(x0, y0, w, h, fw); ctx.stroke();
    if (!door) { ctx.fillStyle = sh(col, -0.12); ctx.fillRect(x0 - fw * 0.5, y1, w + fw, fw * 0.6); } // palangė
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.font = Math.round(S / 14) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(wcm) + '×' + Math.round(hcm), S / 2, S * 0.07 + 2);
  }

  /* ============================ BASEINAI (vaizdas iš viršaus) ============================ */
  function baseinas(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, w = p.w || 800, h = p.h || 400, k = Math.min((S * 0.78) / w, (S * 0.5) / h), W = w * k, H = h * k, x0 = (S - W) / 2, y0 = S * 0.30, rim = rec.vizualas.spalva || '#e9e4da';
    const conc = /concrete/.test(p.type) && !/karkas/i.test(rec.pavadinimas), frame = /karkas/i.test(rec.pavadinimas);
    ctx.fillStyle = '#cfe0bf'; ctx.fillRect(0, 0, S, S);                                     // veja
    ctx.fillStyle = '#d9d3c4'; ctx.fillRect(x0 - S * 0.07, y0 - S * 0.07, W + S * 0.14, H + S * 0.14); // terasa aplink
    ctx.fillStyle = rim; ctx.fillRect(x0 - S * 0.02, y0 - S * 0.02, W + S * 0.04, H + S * 0.04);
    const g = ctx.createLinearGradient(x0, y0, x0 + W, y0 + H); g.addColorStop(0, frame ? '#66a8c8' : conc ? '#4aa7d1' : '#5cc0dc'); g.addColorStop(1, frame ? '#3f7fa3' : conc ? '#2a7fae' : '#3a9fc2'); ctx.fillStyle = g; ctx.fillRect(x0, y0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x0 + 4, y0 + (H * i) / 5); ctx.bezierCurveTo(x0 + W * 0.3, y0 + (H * i) / 5 - 4, x0 + W * 0.6, y0 + (H * i) / 5 + 4, x0 + W - 4, y0 + (H * i) / 5); ctx.stroke(); }
    if (frame) { ctx.fillStyle = '#6f7479'; [[x0, y0], [x0 + W, y0], [x0, y0 + H], [x0 + W, y0 + H]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, S * 0.018, 0, 7); ctx.fill(); }); line(ctx, [x0 + W, y0 + H * 0.3], [x0 + W + S * 0.05, y0 + H * 0.3], '#9aa0a5', 3); }
    else line(ctx, [x0 + W * 0.9, y0], [x0 + W * 0.9, y0 + H], 'rgba(255,255,255,.4)', 1); // pakopos
    if (p.heat) { ctx.strokeStyle = '#e0643c'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S * 0.82 + i * 6, S * 0.88); ctx.bezierCurveTo(S * 0.82 + i * 6 - 4, S * 0.84, S * 0.82 + i * 6 + 4, S * 0.8, S * 0.82 + i * 6, S * 0.76); ctx.stroke(); } }
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.font = Math.round(S / 12) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText((w / 100) + ' × ' + (h / 100) + ' m', S / 2, S * 0.14);
    ctx.font = Math.round(S / 15) + 'px sans-serif'; ctx.fillText(frame ? 'karkasinis' : conc ? 'betoninis' : 'kompozitinis', S / 2, S * 0.93);
  }

  /* ============================ VONIOS ============================ */
  function vonios(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, tap = rec.vizualas.spalva || '#c9cacc';
    const u = S / 7.6, I = mkIso(ctx, S, S * 0.5, S * 0.7, u), box = I.box, P = I.P;
    I.poly([P(-0.2, 0, -0.2), P(4.2, 0, -0.2), P(4.2, 0, 3.4), P(-0.2, 0, 3.4)], '#dcd8cf', 'rgba(0,0,0,.12)');
    I.poly([P(-0.2, 0, -0.2), P(4.2, 0, -0.2), P(4.2, 2.6, -0.2), P(-0.2, 2.6, -0.2)], '#f1efe9', 'rgba(0,0,0,.1)');
    I.poly([P(-0.2, 0, -0.2), P(-0.2, 0, 3.4), P(-0.2, 2.6, 3.4), P(-0.2, 2.6, -0.2)], '#e6e3db', 'rgba(0,0,0,.1)');
    const wcWhite = '#f7f7f5';
    // unitazas (+ bidė)
    const wc = (x) => { box(x, 0.18, 0.02, 0.5, 0.36, 0.62, wcWhite); box(x + 0.04, 0.5, 0.02, 0.42, 0.55, 0.18, wcWhite); box(x + 0.15, 1.0, 0.0, 0.2, 0.02, 0.1, tap, { line: false }); };
    wc(0.2); if (p.wc === 'wall-hung-bidet') { box(0.85, 0.18, 0.02, 0.4, 0.3, 0.55, wcWhite); box(0.99, 0.5, 0.05, 0.1, 0.12, 0.1, tap, { line: false }); }
    // praustuvas
    const bx = 1.7;
    if (p.basin === 'tall') { box(bx + 1.0, 0, 0.0, 0.4, 2.0, 0.4, '#a98f70'); }
    box(bx, 0.35, 0.0, 0.95, 0.5, 0.5, '#b89a78'); box(bx - 0.01, 0.85, -0.01, 0.97, 0.06, 0.52, '#f4f2ee'); box(bx + 0.28, 0.91, 0.12, 0.4, 0.06, 0.3, '#fbfbfa');
    box(bx + 0.45, 0.97, 0.05, 0.05, 0.32, 0.05, tap, { line: false }); box(bx + 0.45, 1.27, 0.05, 0.05, 0.05, 0.22, tap, { line: false });
    // veidrodis su armatūros spalvos rėmu ir rankšluosčių džiovintuvas
    const mir = [P(bx + 0.1, 1.15, -0.19), P(bx + 0.85, 1.15, -0.19), P(bx + 0.85, 2.0, -0.19), P(bx + 0.1, 2.0, -0.19)];
    I.poly(mir, 'rgba(190,215,225,.7)'); ctx.beginPath(); mir.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.strokeStyle = tap; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 4; i++) line(ctx, P(0.2, 1.3 + i * 0.18, -0.15), P(1.0, 1.3 + i * 0.18, -0.15), tap, 2.2);
    // dušas / vonia
    const dk = p.shower;
    if (dk === 'freestanding') { ctx.save(); I.poly([P(0.4, 0.0, 1.4), P(2.6, 0.0, 1.4), P(2.6, 0.0, 2.7), P(0.4, 0.0, 2.7)], 'rgba(0,0,0,.0)'); ctx.restore(); ellipseIso(ctx, P, 1.5, 0.28, 2.05, 1.1, 0.62, '#f7f7f5'); ellipseIso(ctx, P, 1.5, 0.56, 2.05, 0.95, 0.5, '#dfe7ea'); box(2.75, 0, 1.9, 0.06, 0.8, 0.06, tap, { line: false }); }
    else if (dk === 'bath' || dk === 'both') { box(0.4, 0, 1.5, 2.4, 0.58, 0.95, '#f7f7f5'); box(0.5, 0.52, 1.58, 2.2, 0.08, 0.8, '#dfe7ea', { line: false }); box(2.65, 0.58, 1.9, 0.05, 0.22, 0.05, tap, { line: false }); }
    if (dk === 'walk-in' || dk === 'walk-in-black' || dk === 'both') {
      const sx = dk === 'both' ? 3.1 : 2.9, fr = dk === 'walk-in-black' ? '#1d1f22' : '#9aa2a8';
      box(sx, 0, 0.2, 1.0, 0.06, 1.0, '#e8e8e6'); box(sx - 0.02, 0, 1.2, 0.04, 2.0, 0.04, fr, { line: false });
      const g = [P(sx, 0.06, 1.2), P(sx + 1.0, 0.06, 1.2), P(sx + 1.0, 2.0, 1.2), P(sx, 2.0, 1.2)];
      ctx.beginPath(); g.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = 'rgba(150,205,225,.34)'; ctx.fill(); ctx.strokeStyle = fr; ctx.lineWidth = dk === 'walk-in-black' ? 2.4 : 1.2; ctx.stroke();
      box(sx + 0.45, 1.85, 0.05, 0.05, 0.05, 0.4, tap, { line: false }); box(sx + 0.4, 1.3, 0.04, 0.15, 0.05, 0.05, tap, { line: false });
    }
  }
  function ellipseIso(ctx, P, cx, y, cz, rx, rz, col) {
    ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, q = P(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz * 1.2); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.8; ctx.stroke();
  }

  /* ============================ STOGAI ============================ */
  function stogai(ctx, S, rec) {
    const p = rec.vizualas.parametrai || {}, col = rec.vizualas.spalva || '#8e3b2a', shape = p.shape || 'gable', cov = String(p.cover || '') + ' ' + String(p.covering || '');
    const x0 = S * 0.16, x1 = S * 0.84, wy = S * 0.84, ey = S * 0.55, cx = S * 0.5;
    // namas
    ctx.fillStyle = '#efece5'; ctx.fillRect(x0 + 6, ey, x1 - x0 - 12, wy - ey); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.strokeRect(x0 + 6, ey, x1 - x0 - 12, wy - ey);
    ctx.fillStyle = 'rgba(120,170,200,.55)'; ctx.fillRect(x0 + 18, ey + 14, 26, 24); ctx.fillRect(x1 - 44, ey + 14, 26, 24); ctx.fillStyle = '#6b4a33'; ctx.fillRect(cx - 9, wy - 34, 18, 34);
    let poly;
    const L = x0, R = x1;
    const sh2 = { gable: [[L, ey], [cx, S * 0.2], [R, ey]], hip: [[L, ey], [cx - S * 0.18, S * 0.24], [cx + S * 0.18, S * 0.24], [R, ey]], shed: [[L, ey], [L, S * 0.3], [R, ey]], barn: [[L + 8, ey], [L + 8, S * 0.42], [cx, S * 0.16], [R - 8, S * 0.42], [R - 8, ey]], butterfly: [[L, S * 0.3], [cx, S * 0.46], [R, S * 0.3], [R, S * 0.4], [cx, S * 0.56], [L, S * 0.4]], mansard: [[L, ey], [L + S * 0.07, S * 0.3], [cx - S * 0.14, S * 0.2], [cx + S * 0.14, S * 0.2], [R - S * 0.07, S * 0.3], [R, ey]] };
    if (sh2[shape]) poly = sh2[shape];
    else { const y = S * 0.5; poly = [[L - 6, y], [R + 6, y], [R + 6, ey - 2], [L - 6, ey - 2]]; }
    if (shape === 'butterfly') { ctx.fillStyle = '#efece5'; }
    const clip = new Path2D(); poly.forEach((q, i) => (i ? clip.lineTo(q[0], q[1]) : clip.moveTo(q[0], q[1]))); clip.closePath();
    ctx.save(); ctx.clip(clip); ctx.fillStyle = col; ctx.fillRect(0, 0, S, S);
    const light = lum(col) > 0.55, ln = light ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.22)', dk = 'rgba(0,0,0,.25)';
    if (/seam/.test(cov)) for (let x = L; x < R; x += 9) line(ctx, [x, 0], [x, S], dk, 1);
    else if (/profile|trapez/.test(cov)) for (let x = L; x < R; x += 7) { line(ctx, [x, 0], [x, S], dk, 2); line(ctx, [x + 2, 0], [x + 2, S], ln, 1); }
    else if (/shingle/.test(cov)) for (let y = 0; y < S; y += 6) for (let x = L - (y % 12 ? 5 : 0); x < R; x += 10) { ctx.strokeStyle = dk; ctx.strokeRect(x, y, 10, 6); }
    else if (/green|sedum/.test(cov)) { for (let i = 0; i < 70; i++) { ctx.fillStyle = i % 3 ? '#8fb56a' : '#c7d98f'; ctx.beginPath(); ctx.arc(L + ((i * 53) % (R - L)), S * 0.46 + ((i * 29) % 40) * 0.2, 2.2, 0, 7); ctx.fill(); } }
    else if (/gravel/.test(cov)) for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? '#cfc7b8' : '#968f82'; ctx.fillRect(L + ((i * 41) % (R - L)), S * 0.46 + ((i * 17) % 10), 2, 2); }
    else if (/deck/.test(cov)) for (let y = S * 0.46; y < S * 0.52; y += 3) line(ctx, [L, y], [R, y], dk, 1);
    else if (/slate/.test(cov)) for (let y = 0; y < S; y += 8) for (let x = L - ((y / 8) % 2 ? 6 : 0); x < R; x += 12) { ctx.strokeStyle = dk; ctx.strokeRect(x, y, 12, 8); }
    else if (/bitumen|pvc|membrane/.test(cov)) { /* lygi membrana */ }
    else for (let y = 0; y < S; y += 7) for (let x = L - ((y / 7) % 2 ? 6 : 0); x < R; x += 12) { ctx.beginPath(); ctx.arc(x + 6, y, 6, 0, Math.PI); ctx.strokeStyle = dk; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); ctx.stroke(clip); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.4; ctx.stroke(clip);
    if (shape === 'terrace') { line(ctx, [L - 6, S * 0.5 - 14], [R + 6, S * 0.5 - 14], '#2d2f33', 1.4); for (let x = L - 6; x <= R + 6; x += 10) line(ctx, [x, S * 0.5], [x, S * 0.5 - 14], '#2d2f33', 1); }
    shadow(ctx, S, S * 0.5, S * 0.9, S * 0.4);
  }

  /* ============ PBR miniatiūros iš TOS PAČIOS 3D medžiagos (N._matOf: spalva + normalės + šiurkštumas) ============
     Programoje (view3d įkeltas) medžiagų variantų (grindys, sienos, lubos, fasadai, stogų dangos) miniatiūra – ta pati medžiaga ant
     pasuktos plokštumos su šonine šviesa: matosi tekstūra ir reljefas, vidutinė spalva = 3D medžiagos spalva. */
  let GL = null;
  function glRig(S) {
    const T = window.THREE;
    if (GL && GL.S === S) return GL;
    if (GL) { GL.r.dispose(); GL = null; }
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, alpha: false });
    r.setSize(S, S, false); if (T.SRGBColorSpace) r.outputColorSpace = T.SRGBColorSpace;
    const sc = new T.Scene(); sc.background = new T.Color('#e9e7e2');
    sc.add(new T.AmbientLight(0xffffff, 2.1)); const d = new T.DirectionalLight(0xffffff, 0.8); d.position.set(-2.4, 1.8, 2.6); sc.add(d);
    const cam = new T.PerspectiveCamera(28, 1, 0.1, 20); cam.position.set(0, 0, 3.0);
    const plane = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshStandardMaterial()); plane.rotation.x = -0.28; plane.rotation.y = 0.22; sc.add(plane);
    GL = { S, r, sc, cam, plane };
    return GL;
  }
  VV.matId = (rec) => { const t = rec.taikymas; return t && (t.objektas === 'medziaga' || (t.objektas === 'kiemas' && /^(paving|deck)$/.test(t.laukai && t.laukai.how))) && t.laukai && t.laukai.mat ? t.laukai.mat : null; };
  VV.matThumb = (rec, canvas, size) => {
    const N_ = window.N, T = window.THREE, id = VV.matId(rec), m = id && N_.MAT && N_.MAT[id];
    if (!m || !T || !N_._matOf) return false;
    try {
      const g = glRig(size), mat = N_._matOf(m);
      const tex = mat.map; if (tex) { const rp = m.tile ? Math.max(1, Math.round(1.9 / ((m.tile || 40) / 100))) : 2; tex.wrapS = tex.wrapT = T.RepeatWrapping; }
      g.plane.material = mat.clone(); const mm = g.plane.material; if (mm.normalScale) mm.normalScale.set(2.2, 2.2); if (mm.bumpScale) mm.bumpScale *= 3; if (mm.map) { mm.map = mm.map.clone(); mm.map.needsUpdate = true; mm.map.repeat.set(1, 1); mm.map.wrapS = mm.map.wrapT = T.RepeatWrapping; } ['normalMap', 'roughnessMap', 'bumpMap'].forEach((k) => { if (mm[k]) { mm[k] = mm[k].clone(); mm[k].needsUpdate = true; mm[k].repeat.set(1, 1); mm[k].wrapS = mm[k].wrapT = T.RepeatWrapping; } });
      g.r.render(g.sc, g.cam);
      canvas.width = canvas.height = size; canvas.getContext('2d').drawImage(g.r.domElement, 0, 0, size, size);
      ['map', 'normalMap', 'roughnessMap', 'bumpMap'].forEach((k) => { if (mm[k] && mm[k] !== mat[k]) mm[k].dispose(); }); mm.dispose();
      /* PBR tekstūros generuojamos / kraunamos palaipsniui (4×4 pakaitalas → pilna procedūrinė ar jpg) – kol nėra pilnos, miniatiūra perpiešiama */
      const im = mat.map && mat.map.image, tiny = im && ((im.width || 0) < 32 || im.complete === false);
      if (tiny && (canvas._vkRetry || 0) < 90) { canvas._vkRetry = (canvas._vkRetry || 0) + 1; setTimeout(() => { try { VV.draw(rec, canvas, size); } catch (e) { /* */ } }, 500); }
      return true;
    } catch (e) { return false; }
  };

  VV.KATEGORIJOS = ['laiptai', 'virtuves', 'vonios', 'stogai', 'virtuves-priedai', 'langai', 'durys', 'kiemas'];
  /** Nupiešia procedūrinio varianto miniatiūrą; true – nupiešta. */
  VV.draw = (rec, canvas, size) => {
    if (rec && VV.matId(rec) && VV.matThumb(rec, canvas, size || canvas.width || 160)) {
      if (rec.saltinis && rec.saltinis.tipas === 'informatorius') { // tikras gaminys: ta pati 3D medžiaga + gamintojo / dydžio juostelė (faktai), kad skirtingi gaminiai nesusilietų
        const S = size || canvas.width || 160, x = canvas.getContext('2d'), t1 = String(rec.gamintojas || '').slice(0, 14), t2 = rec.matmenys && rec.matmenys.raw ? String(rec.matmenys.raw).slice(0, 16) : '';
        x.fillStyle = 'rgba(255,255,255,.80)'; x.fillRect(0, S * 0.8, S, S * 0.2); x.fillStyle = '#222'; x.textAlign = 'center'; x.font = 'bold ' + Math.round(S / 12) + 'px sans-serif'; x.fillText(t1, S / 2, S * 0.89); x.font = Math.round(S / 14) + 'px sans-serif'; x.fillText(t2, S / 2, S * 0.97);
      }
      return true;
    }
    if (!rec || !rec.saltinis || !VV.KATEGORIJOS.includes(rec.kategorija) || (rec.saltinis.tipas !== 'procedurinis' && !(rec.saltinis.tipas === 'informatorius' && /^virtuves/.test(rec.kategorija)))) return false;
    const pp = (rec.vizualas && rec.vizualas.parametrai) || {};
    if (rec.kategorija === 'vonios' && !pp.wc) return false;      // pavieniai daiktai – N.KatGfx
    if (rec.kategorija === 'laiptai' && !pp.type) return false;
    if (rec.kategorija === 'kiemas' && pp.kind !== 'pool') return false;
    if ((rec.kategorija === 'langai' || rec.kategorija === 'durys') && !pp.arch) return false; // tik arkiniai – kiti per N.KatGfx
    const S = size || canvas.width || 160;
    canvas.width = S; canvas.height = S;
    const ctx = canvas.getContext('2d');
    ctx.save(); bg(ctx, S);
    const fn = rec.kategorija === 'kiemas' ? baseinas : (rec.kategorija === 'langai' || rec.kategorija === 'durys') ? arkinis : rec.kategorija === 'virtuves-priedai' ? technika : rec.saltinis.tipas === 'informatorius' ? virtuvesTikras : { laiptai, virtuves, vonios, stogai }[rec.kategorija];
    try {
      if ((rec.kategorija === 'stogai' && rec.saltinis.tipas !== 'informatorius') || rec.kategorija === 'langai' || rec.kategorija === 'durys' || rec.kategorija === 'kiemas') fn(ctx, S, rec);
      else { // izometrinė scena: piešiama į permatomą drobę ir centruojama pagal turinio ribas
        const T = 2 * S, tmp = document.createElement('canvas'); tmp.width = T; tmp.height = T;
        const tc = tmp.getContext('2d'); fn(tc, T, rec);
        const d = tc.getImageData(0, 0, T, T).data; let x0 = T, y0 = T, x1 = 0, y1 = 0;
        for (let y = 0; y < T; y += 2) for (let x = 0; x < T; x += 2) if (d[(y * T + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const bw = Math.max(8, x1 - x0), bh = Math.max(8, y1 - y0), k = Math.min((S * 0.9) / bw, (S * 0.9) / bh);
        ctx.drawImage(tmp, x0, y0, bw, bh, (S - bw * k) / 2, (S - bh * k) / 2, bw * k, bh * k);
      }
    } catch (e) { ctx.restore(); return false; }
    ctx.restore();
    return true;
  };
})();
