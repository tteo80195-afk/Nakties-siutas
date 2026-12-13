/* Namo konfigūratorius — plano atpažinimas iš paveikslėlio (CED-30), naršyklėje, be serverio.
   N.PlanRec.recognize(imageData, opts) → { walls, openings, rooms, cmPerPx, theta, ... }
   Eiga: pilka → Otsu dvejetainis → uždarymas (užpildo štrichuotas sienas) → atvėrimas pagal storį
   (atstumo transformacija: plonos linijos – durų lankai, langų linijos, tekstas – atmetamos) → sienų kaukė →
   kiekvienam pikseliui ilgiausia atkarpa 4 kryptimis (0°, 45°, 90°, 135°) → jungiosios sritys → atkarpos (PCA) →
   bendras posūkis (dominuojanti kryptis) → kampai pritraukiami prie 0/45/90/135 → mastelis (žinomas arba iš išorės
   sienos storio) → kolinearių sujungimas, tarpai = angos → sandūros (galai ant kitos sienos ašies) → kambariai
   iš uždarų kontūrų (plokščio grafo veidai). Angos: tarpe ≥ 2 lygiagrečios plonos linijos – langas, kitaip – durys.
   Koordinatės: paveikslėlio cm, pasukta apie paveikslėlio centrą kampu −theta (rezultatas visada ašinis). */
(function () {
  const N = (window.N = window.N || {});
  const DIRS = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]]; // H, V, D1, D2 (vienetiniai)
  const STEP = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const PERP = [1, 0, 3, 2];
  const DEF = { extCm: 40, minOpenCm: 30, maxOpenCm: 260, maxWinCm: 620, snapCm: 15, closeR: 2, openR: 1.8, minRoomM2: 1.5 };

  /* ---------- vaizdas ---------- */
  function grayOf(img) {
    const { width: w, height: h, data } = img, g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) {
      const a = data[j + 3] / 255;
      g[i] = Math.round((0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]) * a + 255 * (1 - a));
    }
    return g;
  }
  function otsu(g) {
    const hist = new Float64Array(256);
    for (let i = 0; i < g.length; i++) hist[g[i]]++;
    const tot = g.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = tot - wB; if (!wF) break;
      sB += t * hist[t];
      const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; thr = t; }
    }
    return Math.min(thr, 200);
  }
  /** Atstumas (px) nuo kiekvieno m=1 pikselio iki artimiausio m=0 (chamfer 1/√2; už vaizdo – 0). */
  function dist(m, w, h) {
    const d = new Float32Array(w * h), INF = 1e9, D2 = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = m[i] ? INF : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, x > 0 ? d[i - 1] + 1 : 1, y > 0 ? d[i - w] + 1 : 1, x > 0 && y > 0 ? d[i - w - 1] + D2 : D2, x < w - 1 && y > 0 ? d[i - w + 1] + D2 : D2);
      d[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, x < w - 1 ? d[i + 1] + 1 : 1, y < h - 1 ? d[i + w] + 1 : 1, x < w - 1 && y < h - 1 ? d[i + w + 1] + D2 : D2, x > 0 && y < h - 1 ? d[i + w - 1] + D2 : D2);
      d[i] = v;
    }
    return d;
  }
  const notM = (m) => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] ? 0 : 1; return o; };
  function dilate(m, w, h, r) { const d = dist(notM(m), w, h), o = new Uint8Array(m.length); for (let i = 0; i < o.length; i++) o[i] = d[i] <= r + 0.01 ? 1 : 0; return o; }
  function erode(m, w, h, r) { const d = dist(m, w, h), o = new Uint8Array(m.length); for (let i = 0; i < o.length; i++) o[i] = d[i] > r + 0.01 ? 1 : 0; return o; }

  /* ---------- atkarpos ---------- */
  function runs(m, w, h) {
    const R = [0, 1, 2, 3].map(() => new Float32Array(w * h));
    for (let k = 0; k < 4; k++) {
      const [sx, sy] = STEP[k], len = Math.hypot(sx, sy), out = R[k];
      const starts = [];
      if (k === 0) for (let y = 0; y < h; y++) starts.push([0, y]);
      else if (k === 1) for (let x = 0; x < w; x++) starts.push([x, 0]);
      else if (k === 2) { for (let x = 0; x < w; x++) starts.push([x, 0]); for (let y = 1; y < h; y++) starts.push([0, y]); }
      else { for (let x = 0; x < w; x++) starts.push([x, h - 1]); for (let y = 0; y < h - 1; y++) starts.push([0, y]); }
      for (const [x0, y0] of starts) {
        let x = x0, y = y0, run = [];
        while (x >= 0 && y >= 0 && x < w && y < h) {
          const i = y * w + x;
          if (m[i]) run.push(i);
          else if (run.length) { const L = run.length * len; run.forEach((j) => (out[j] = L)); run = []; }
          x += sx; y += sy;
        }
        if (run.length) { const L = run.length * len; run.forEach((j) => (out[j] = L)); }
      }
    }
    return R;
  }
  function segments(wall, w, h, o, dark) {
    const R = runs(wall, w, h);
    const lab = new Int8Array(w * h).fill(-1);
    for (let i = 0; i < lab.length; i++) {
      if (!wall[i]) continue;
      let best = 0;
      for (let k = 1; k < 4; k++) if (R[k][i] > R[best][i]) best = k;
      if (R[best][i] >= 1.8 * R[PERP[best]][i]) lab[i] = best;
    }
    const seen = new Uint8Array(w * h), segs = [], q = new Int32Array(w * h);
    for (let i0 = 0; i0 < lab.length; i0++) {
      if (lab[i0] < 0 || seen[i0]) continue;
      const k = lab[i0];
      let qh = 0, qt = 0; q[qt++] = i0; seen[i0] = 1;
      let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      const thick = [];
      while (qh < qt) {
        const i = q[qh++], x = i % w, y = (i - x) / w;
        n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
        if ((n & 7) === 0) thick.push(R[PERP[k]][i]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!seen[j] && lab[j] === k) { seen[j] = 1; q[qt++] = j; }
        }
      }
      if (n < 12) continue;
      const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
      const phi = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
      const u = [Math.cos(phi), Math.sin(phi)];
      // ilgis iš dispersijos (tolygus pasiskirstymas: L = √(12·var))
      const varU = cxx * u[0] * u[0] + 2 * cxy * u[0] * u[1] + cyy * u[1] * u[1];
      const L = Math.sqrt(12 * Math.max(0, varU));
      thick.sort((a, b) => a - b);
      const tMed = thick.length ? thick[thick.length >> 1] : n / Math.max(1, L);
      const t = Math.min(tMed, n / Math.max(1, L)) || tMed;
      if (L < Math.max((k >= 2 ? 3 : 1.5) * t, 8) || t < 2 * o.openR) continue;
      // tikrinimas originale: užpildyta siena tamsi per vidurį, štrichuota – turi ištisinius kraštus; tekstas ir
      // kiti uždarymo „sulipdyti“ ženklai neturi nei vieno, nei kito
      if (dark) {
        const nv = [-u[1], u[0]], at = (x, y) => { const xi = Math.round(x), yi = Math.round(y); return xi >= 0 && yi >= 0 && xi < w && yi < h && dark[yi * w + xi]; };
        let nS = 0, fc = 0, fe1 = 0, fe2 = 0;
        for (let a = -L / 2 + t / 2; a <= L / 2 - t / 2; a += 1) {
          const x0 = mx + u[0] * a, y0 = my + u[1] * a;
          nS++;
          if (at(x0, y0)) fc++;
          let e1 = false, e2 = false;
          for (const dd of [0.5, 1, 1.5, 2]) { const off = t / 2 - dd; if (off < 0) continue; if (at(x0 + nv[0] * off, y0 + nv[1] * off)) e1 = true; if (at(x0 - nv[0] * off, y0 - nv[1] * off)) e2 = true; }
          if (e1) fe1++; if (e2) fe2++;
        }
        if (nS >= 3 && !(fc / nS >= 0.75 || (fe1 / nS >= 0.75 && fe2 / nS >= 0.75))) continue;
      }
      segs.push({ cx: mx, cy: my, phi, L, t, n });
    }
    return segs;
  }

  /** Posūkio patikslinimas: kampas, kuriam sienų pikselių projekcijos (eilutėmis ir stulpeliais) ryškiausios. */
  function sharpen(m, w, h, th0) {
    const xs = [], ys = [];
    let n = 0;
    for (let i = 0; i < m.length; i++) if (m[i]) n++;
    const stepI = Math.max(1, Math.floor(n / 150000));
    let c = 0;
    for (let i = 0; i < m.length; i++) if (m[i] && (c++ % stepI) === 0) { xs.push(i % w); ys.push((i / w) | 0); }
    const D = Math.ceil(Math.hypot(w, h)) + 4, hu = new Float32Array(2 * D + 1), hv = new Float32Array(2 * D + 1);
    const score = (a) => {
      hu.fill(0); hv.fill(0);
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k < xs.length; k++) { const x = xs[k] - w / 2, y = ys[k] - h / 2; hu[Math.round(x * ca + y * sa) + D]++; hv[Math.round(-x * sa + y * ca) + D]++; }
      let s = 0; for (let k = 0; k < hu.length; k++) s += hu[k] * hu[k] + hv[k] * hv[k];
      return s;
    };
    let best = th0, bs = score(th0);
    for (const [span, st] of [[1.2, 0.1], [0.12, 0.02]]) {
      const c0 = best;
      for (let d = -span; d <= span + 1e-9; d += st) { const a = c0 + (d * Math.PI) / 180, v = score(a); if (v > bs) { bs = v; best = a; } }
    }
    return best;
  }

  /* ---------- geometrija cm erdvėje ---------- */
  const ORI = [0, 45, 90, 135];
  const uOf = (oi) => [Math.cos((ORI[oi] * Math.PI) / 180), Math.sin((ORI[oi] * Math.PI) / 180)];
  const nOf = (oi) => { const u = uOf(oi); return [-u[1], u[0]]; };
  const pt = (W, s) => { const u = uOf(W.o), n = nOf(W.o); return [u[0] * s + n[0] * W.c, u[1] * s + n[1] * W.c]; };
  const sOf = (W, q) => { const u = uOf(W.o); return q[0] * u[0] + q[1] * u[1]; };
  const cOf = (W, q) => { const n = nOf(W.o); return q[0] * n[0] + q[1] * n[1]; };
  /** Dviejų sienų ašių susikirtimas (null – lygiagrečios). */
  function cross(A, B) {
    const na = nOf(A.o), nb = nOf(B.o), det = na[0] * nb[1] - na[1] * nb[0];
    if (Math.abs(det) < 1e-6) return null;
    return [(A.c * nb[1] - na[1] * B.c) / det, (na[0] * B.c - A.c * nb[0]) / det];
  }

  function recognize(img, opts) {
    const o = Object.assign({}, DEF, opts || {});
    const w = img.width, h = img.height, t0 = performance.now();
    const g = o._gray || grayOf(img), thr = otsu(g);
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < dark.length; i++) dark[i] = g[i] < thr ? 1 : 0;
    // uždarymas → atvėrimas pagal storį
    const closed = o.closeR > 0 ? erode(dilate(dark, w, h, o.closeR), w, h, o.closeR) : dark;
    const core = erode(closed, w, h, o.openR);
    const wallM = dilate(core, w, h, o.openR + 0.5);
    for (let i = 0; i < wallM.length; i++) wallM[i] = wallM[i] && closed[i] ? 1 : 0;
    let segs = segments(wallM, w, h, o, dark);
    if (!segs.length) return { walls: [], openings: [], rooms: [], cmPerPx: o.cmPerPx || 1, theta: 0, w, h, ms: performance.now() - t0, msg: 'Sienų nerasta' };
    // posūkis: dominuojanti kryptis (mod 90°)
    let cs = 0, sn = 0;
    segs.forEach((s) => { cs += s.L * Math.cos(4 * s.phi); sn += s.L * Math.sin(4 * s.phi); });
    let theta = o.theta != null ? o.theta : Math.atan2(sn, cs) / 4;
    // patikslinimas: tik beveik ašinės atkarpos, svoris L² (ilgos atkarpos kampą rodo tiksliausiai)
    if (o.theta == null) for (let it = 0; it < 3; it++) {
      let sw = 0, sd = 0;
      segs.forEach((q) => {
        let d = q.phi - theta; d = d - Math.round(d / (Math.PI / 2)) * (Math.PI / 2);
        if (Math.abs(d) < (5 * Math.PI) / 180) { const wq = q.L * q.L; sw += wq; sd += wq * d; }
      });
      if (sw) theta += sd / sw;
    }
    if (o.theta == null) theta = sharpen(wallM, w, h, theta);
    // pastebimai pasuktas planas: paveikslėlį ištiesiname ir atpažįstame dar kartą (ašinės sienos atpažįstamos tiksliausiai)
    if (o.theta == null && !o._inner && Math.abs(theta) > (1.5 * Math.PI) / 180) {
      const ca = Math.cos(theta), sa = Math.sin(theta);
      const w2 = Math.ceil(Math.abs(w * ca) + Math.abs(h * sa)), h2 = Math.ceil(Math.abs(w * sa) + Math.abs(h * ca));
      const g2 = new Uint8Array(w2 * h2), cx2 = w2 / 2, cy2 = h2 / 2;
      for (let Y = 0; Y < h2; Y++) for (let X = 0; X < w2; X++) {
        const dx = X + 0.5 - cx2, dy = Y + 0.5 - cy2, x = w / 2 + dx * ca - dy * sa - 0.5, y = h / 2 + dx * sa + dy * ca - 0.5;
        const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
        const G = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 255 : g[yy * w + xx]);
        g2[Y * w2 + X] = Math.round(G(x0, y0) * (1 - fx) * (1 - fy) + G(x0 + 1, y0) * fx * (1 - fy) + G(x0, y0 + 1) * (1 - fx) * fy + G(x0 + 1, y0 + 1) * fx * fy);
      }
      const R = recognize({ width: w2, height: h2 }, Object.assign({}, opts, { theta: 0, _gray: g2, _inner: true }));
      const K2 = R.cmPerPx, ox = ((w2 - w) / 2) * K2, oy = ((h2 - h) / 2) * K2;
      const sh = (q) => [q[0] - ox, q[1] - oy];
      R.walls.forEach((Wq) => { Wq.a = sh(Wq.a); Wq.b = sh(Wq.b); });
      const shifted = new Set();
      R.walls.forEach((Wq) => { const A = Wq._A; if (shifted.has(A)) return; shifted.add(A); const u = uOf(A.o), n = nOf(A.o); A.c -= n[0] * ox + n[1] * oy; A.s0 -= u[0] * ox + u[1] * oy; A.s1 -= u[0] * ox + u[1] * oy; Wq.c = A.c; Wq.s0 = A.s0; Wq.s1 = A.s1; });
      R.openings.forEach((q) => { const v = sh([q.x, q.y]); q.x = v[0]; q.y = v[1]; });
      R.rooms.forEach((r) => { r.pts = r.pts.map((q) => sh(q).map(Math.round)); });
      if (R.outer) R.outer = R.outer.map(sh);
      R.theta = theta; R.w = w; R.h = h; R.ms = Math.round(performance.now() - t0);
      R.toPx = (q) => { const x = q[0] / K2 - w / 2, y = q[1] / K2 - h / 2; return [w / 2 + x * ca - y * sa, h / 2 + x * sa + y * ca]; };
      return R;
    }
    const cx0 = w / 2, cy0 = h / 2, ct = Math.cos(-theta), st = Math.sin(-theta);
    const rot = (x, y) => [cx0 + (x - cx0) * ct - (y - cy0) * st, cy0 + (x - cx0) * st + (y - cy0) * ct];
    // mastelis
    let cmPerPx = o.cmPerPx, scaleSrc = 'given';
    const arr = segs.map((s) => [s.t, s.L]).sort((a, b) => a[0] - b[0]);
    const tot = arr.reduce((a, q) => a + q[1], 0);
    let acc = 0, t90 = arr[arr.length - 1][0];
    for (const [t, L] of arr) { acc += L; if (acc >= 0.9 * tot) { t90 = t; break; } }
    if (!(cmPerPx > 0)) { cmPerPx = o.extCm / t90; scaleSrc = 'wall'; }
    const K = cmPerPx, tExt = t90 * K; // tipinis išorės sienos storis, cm
    // atkarpos → sienos (ašinės / 45°)
    let W = [];
    segs.forEach((s) => {
      let a = ((((s.phi - theta) * 180) / Math.PI) % 180 + 180) % 180;
      let oi = -1;
      for (let k = 0; k < 4; k++) { const d = Math.min(Math.abs(a - ORI[k]), 180 - Math.abs(a - ORI[k])); if (d <= 8) oi = k; }
      if (oi < 0) return;
      const c = rot(s.cx, s.cy).map((v) => v * K);
      const Wt = { o: oi, t: s.t * K, c: 0, s0: 0, s1: 0, L: s.L * K };
      Wt.c = cOf(Wt, c);
      const sc = sOf(Wt, c);
      Wt.s0 = sc - (s.L * K) / 2; Wt.s1 = sc + (s.L * K) / 2;
      W.push(Wt);
    });
    // tikrinimas originale (dvejetainis paveikslėlis be morfologijos)
    const toPx = (q) => { const x = q[0] / K, y = q[1] / K; return [cx0 + (x - cx0) * Math.cos(theta) - (y - cy0) * Math.sin(theta), cy0 + (x - cx0) * Math.sin(theta) + (y - cy0) * Math.cos(theta)]; };
    const darkAt = (q) => { const p2 = toPx(q), x = Math.round(p2[0]), y = Math.round(p2[1]); return x >= 0 && y >= 0 && x < w && y < h && dark[y * w + x]; };
    // ištisinė siena tikrinama uždarytoje kaukėje (štrichuotos sienos tampa vientisos)
    const solidAt = (q) => { const p2 = toPx(q), x = Math.round(p2[0]), y = Math.round(p2[1]); return x >= 0 && y >= 0 && x < w && y < h && closed[y * w + x]; };
    /** Tarpas sienoje [g0, g1] → angos (tarpas dalijamas ties ištisai tamsiais ruožais – trumpomis sienų atkarpomis).
        Langas – ≥ 2 lygiagrečios plonos linijos; durys – tuščias tarpas (dažnai su varčios lanku). Platesni nei maxOpenCm
        tarpai priimami tik su aiškiu langu ar durų lanku. */
    function probe(A, g0, g1, split) {
      const step = Math.max(K * 0.7, 1), band = [];
      for (let c = -A.t / 2 + K; c <= A.t / 2 - K + 1e-6; c += step) band.push(c);
      if (!band.length) band.push(0);
      // ištisai tamsūs stulpeliai
      const subs = [];
      if (split) {
        let cur = g0, solid = 0, s0 = null;
        for (let s2 = g0; s2 <= g1 + 1e-6; s2 += step) {
          let dk = 0; band.forEach((c) => { if (solidAt(pt({ o: A.o, c: A.c + c }, s2))) dk++; });
          const isS = dk / band.length > 0.85;
          if (isS) { if (s0 == null) s0 = s2; solid++; }
          if ((!isS || s2 + step > g1 + 1e-6) && s0 != null) {
            const e = isS ? s2 : s2 - step;
            if (e - s0 >= Math.max(10, 4 * K)) { if (s0 - cur >= o.minOpenCm) subs.push([cur, s0]); cur = e; }
            s0 = null;
          }
        }
        if (g1 - cur >= o.minOpenCm) subs.push([cur, g1]);
      } else subs.push([g0, g1]);
      const res = [];
      subs.forEach(([a0, a1]) => {
        const lines = [];
        const hb = Math.max(A.t, 0.8 * tExt) / 2 + K; // langas gali būti ir sienoje, kurios storis įvertintas per mažas
        for (let c = -hb; c <= hb + 1e-6; c += step) {
          let dk = 0, n = 0;
          for (let s2 = a0 + 3 * K; s2 <= a1 - 3 * K; s2 += step) { n++; if (darkAt(pt({ o: A.o, c: A.c + c }, s2))) dk++; }
          lines.push(n && dk / n > 0.4 ? 1 : 0);
        }
        let groups = 0;
        lines.forEach((v, i) => { if (v && !lines[i - 1]) groups++; });
        const kind = groups >= 2 ? 'window' : 'door';
        let swing = null;
        if (kind === 'door') {
          const r = a1 - a0, cnt = {};
          for (const sd of [-1, 1]) for (const hg of [0, 1]) {
            let k2 = 0, n2 = 0;
            for (let a2 = 0.1; a2 < 1.48; a2 += 0.05) {
              n2++;
              const hs = hg ? a1 : a0, ss = hs + (hg ? -1 : 1) * r * Math.cos(a2), cc = A.c + sd * (A.t / 2 + r * Math.sin(a2));
              if (darkAt(pt({ o: A.o, c: cc }, ss)) || darkAt(pt({ o: A.o, c: cc + K }, ss)) || darkAt(pt({ o: A.o, c: cc - K }, ss))) k2++;
            }
            cnt[sd + ':' + hg] = k2 / n2;
          }
          const bk = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
          if (cnt[bk] >= 0.6) swing = { side: +bk.split(':')[0], hinge: +bk.split(':')[1] };
        }
        if (a1 - a0 > o.maxOpenCm && kind === 'door' && !swing) return;
        res.push({ kind, g0: a0, g1: a1, swing });
      });
      return res;
    }
    /** Ar ruožas [lo, hi] sienos A tęsinyje – ta pati siena (yra ištisai tamsių atkarpų ar langų, tuščių tarpų be lanko nėra)?
        Grąžina ruožo angas arba null. */
    function stretch(A, lo, hi) {
      const step = Math.max(K * 0.7, 1), band = [];
      for (let c = -A.t / 2 + K; c <= A.t / 2 - K + 1e-6; c += step) band.push(c);
      if (!band.length) return null;
      let solid = 0;
      const m = Math.max(4, 2 * K); // galuose – skersinių sienų paviršiai, jų neskaičiuojame
      for (let s2 = lo + m; s2 <= hi - m; s2 += step) { let dk = 0; band.forEach((c) => { if (solidAt(pt({ o: A.o, c: A.c + c }, s2))) dk++; }); if (dk / band.length > 0.85) solid += step; }
      const subs = probe(A, lo, hi, true);
      const hasWin = subs.some((q) => q.kind === 'window');
      if (solid < Math.max(10, 3 * K) && !hasWin) return null;
      if (subs.some((q) => q.kind === 'door' && !q.swing && q.g1 - q.g0 > 120)) return null;
      return subs;
    }
    // sujungiame kolinearias; tarpai → angų kandidatai
    const gaps = [];
    const merged = [];
    for (let oi = 0; oi < 4; oi++) {
      const list = W.filter((q) => q.o === oi).sort((a, b) => a.c - b.c);
      const clusters = [];
      list.forEach((q) => {
        const cl = clusters.find((C) => Math.abs(C.c - q.c) <= Math.max(6, 0.5 * Math.max(C.t, q.t)) && Math.max(C.t, q.t) / Math.min(C.t, q.t) < 1.8);
        if (cl) { cl.items.push(q); const L = cl.L + q.L; cl.c = (cl.c * cl.L + q.c * q.L) / L; cl.t = (cl.t * cl.L + q.t * q.L) / L; cl.L = L; } else clusters.push({ c: q.c, t: q.t, L: q.L, items: [q] });
      });
      clusters.forEach((C) => {
        C.items.sort((a, b) => a.s0 - b.s0);
        let cur = null;
        C.items.forEach((q) => {
          const gp0 = cur ? q.s0 - cur.s1 : Infinity;
          if (cur && (gp0 <= o.maxOpenCm || (gp0 <= o.maxWinCm && probe({ o: oi, c: C.c, t: C.t }, cur.s1, q.s0, false).length))) {
            const gp = q.s0 - cur.s1;
            if (gp >= o.minOpenCm) cur.gaps.push([cur.s1, q.s0]);
            cur.s1 = Math.max(cur.s1, q.s1);
          } else { cur = { o: oi, c: C.c, t: C.t, s0: q.s0, s1: q.s1, gaps: [] }; merged.push(cur); }
        });
      });
    }
    W = merged.filter((q) => q.s1 - q.s0 >= Math.max(20, q.t));
    // sandūros: galai ant kitos sienos ašies; laisvas galas iki sienos ≤ maxOpen → anga
    const ends = [];
    W.forEach((A) => {
      for (const side of [0, 1]) {
        const E = side ? A.s1 : A.s0, dirOut = side ? 1 : -1;
        let best = null;
        W.forEach((B) => {
          if (B === A || B.o === A.o) return;
          const X = cross(A, B); if (!X) return;
          const sb = sOf(B, X); if (sb < B.s0 - B.t / 2 - o.snapCm || sb > B.s1 + B.t / 2 + o.snapCm) return;
          const d = (sOf(A, X) - E) * dirOut; // + – už galo
          const near = d >= -(B.t / 2 + A.t + o.snapCm) && d <= B.t / 2 + o.snapCm;
          const far = d > B.t / 2 + o.snapCm && d - B.t / 2 <= o.maxWinCm && (d - B.t / 2 <= o.maxOpenCm || probe(A, E + (dirOut > 0 ? 0 : -(d - B.t / 2)), E + (dirOut > 0 ? d - B.t / 2 : 0), false).length);
          if (near && (!best || best.far || Math.abs(d) < Math.abs(best.d))) best = { B, X, d, far: false };
          else if (far && (!best || (best.far && d < best.d))) best = { B, X, d, far: true };
        });
        if (best) {
          const sx = sOf(A, best.X);
          if (best.far) { const g0 = E, g1 = sx - dirOut * (best.B.t / 2); if (Math.abs(g1 - g0) >= o.minOpenCm) A.gaps.push(side ? [g0, g1] : [g1, g0]); }
          if (side) A.s1 = sx; else A.s0 = sx;
          ends.push({ A, side, B: best.B });
          // tęsinys už T sandūros: jei už skersinės sienos ta pati siena tęsiasi (trumpos atkarpos, angos), pratęsiame iki kitos
          let Bc = best.B, Ec = sx, guard = A.o % 2 ? 99 : 0; // įstrižų sienų nepratęsiame
          while (guard++ < 12) {
            let nx = null;
            W.forEach((B2) => {
              if (B2 === A || B2 === Bc || B2.o === A.o) return;
              const X = cross(A, B2); if (!X) return;
              const sb = sOf(B2, X); if (sb < B2.s0 - B2.t / 2 - o.snapCm || sb > B2.s1 + B2.t / 2 + o.snapCm) return;
              const d = (sOf(A, X) - Ec) * dirOut;
              if (d > Bc.t / 2 + B2.t / 2 + o.minOpenCm * 0.5 && d <= o.maxWinCm && (!nx || d < nx.d)) nx = { B: B2, X, d };
            });
            if (!nx) break;
            const a0 = Ec + dirOut * (Bc.t / 2), a1 = Ec + dirOut * (nx.d - nx.B.t / 2), lo = Math.min(a0, a1), hi = Math.max(a0, a1);
            const ev = stretch(A, lo, hi);
            if (!ev) break;
            ev.forEach((q) => A.gaps.push([q.g0, q.g1]));
            Ec = sOf(A, nx.X); Bc = nx.B;
            if (side) A.s1 = Ec; else A.s0 = Ec;
          }
        }
      }
    });
    // po pratęsimų kolinearios sienos gali persidengti – sujungiame, angų tarpus suliejame be pasikartojimų
    for (let chg = true, it = 0; chg && it < 20; it++) { chg = false; for (let i = 0; i < W.length; i++) for (let j = W.length - 1; j > i; j--) {
      const P = W[i], Q = W[j];
      if (P.o !== Q.o || Math.abs(P.c - Q.c) > Math.max(6, 0.5 * Math.max(P.t, Q.t)) || Q.s0 > P.s1 + 1 || Q.s1 < P.s0 - 1) continue;
      const L1 = P.s1 - P.s0, L2 = Q.s1 - Q.s0;
      P.c = (P.c * L1 + Q.c * L2) / (L1 + L2); P.t = Math.max(P.t, Q.t);
      P.s0 = Math.min(P.s0, Q.s0); P.s1 = Math.max(P.s1, Q.s1); P.gaps = P.gaps.concat(Q.gaps);
      ends.forEach((e) => { if (e.A === Q) e.A = P; if (e.B === Q) e.B = P; });
      W.splice(j, 1); chg = true;
    } }
    W.forEach((A) => {
      const out = [];
      A.gaps.slice().sort((a, b) => (a[1] - a[0]) - (b[1] - b[0])).forEach((g2) => {
        if (!out.some((q) => Math.min(q[1], g2[1]) - Math.max(q[0], g2[0]) > 0.3 * Math.min(q[1] - q[0], g2[1] - g2[0]))) out.push(g2);
      });
      A.gaps = out;
    });
    W = W.filter((q) => q.s1 - q.s0 >= Math.max(15, 0.5 * q.t));
    const openings = [];
    W.forEach((A) => A.gaps.forEach(([g0, g1]) => {
      probe(A, g0, g1, true).forEach((q) => { const mid = pt(A, (q.g0 + q.g1) / 2); openings.push({ kind: q.kind, x: mid[0], y: mid[1], w: q.g1 - q.g0, wall: A, s: (q.g0 + q.g1) / 2, swing: q.swing }); });
    }));
    // sienos su koordinatėmis
    const walls = W.map((A) => ({ a: pt(A, A.s0), b: pt(A, A.s1), t: A.t, o: ORI[A.o], c: A.c, s0: A.s0, s1: A.s1, _A: A }));
    const rooms = roomsOf(walls, o);
    // išorinės sienos – ribojasi su išoriniu veidu
    const res = { walls, openings, rooms: rooms.rooms, outer: rooms.outer, cmPerPx: K, scaleSrc, theta, w, h, thr, ms: Math.round(performance.now() - t0) };
    const ext = walls.filter((q) => q.ext), int = walls.filter((q) => !q.ext);
    const med = (arr) => { if (!arr.length) return null; const v = arr.map((q) => q.t).sort((a, b) => a - b); return v[v.length >> 1]; };
    res.extT = med(ext); res.intT = med(int);
    res.toPx = toPx;
    return res;
  }

  /* ---------- kambariai: plokščio grafo veidai ---------- */
  function roomsOf(walls, o) {
    const nodes = [], key = (q) => { for (let i = 0; i < nodes.length; i++) if (Math.abs(nodes[i][0] - q[0]) < 4 && Math.abs(nodes[i][1] - q[1]) < 4) return i; nodes.push([q[0], q[1]]); return nodes.length - 1; };
    const edges = new Map();
    walls.forEach((W) => {
      const A = W._A, pts = [{ s: A.s0 }, { s: A.s1 }];
      walls.forEach((V) => {
        if (V === W || V._A.o === A.o) return;
        const X = cross(A, V._A); if (!X) return;
        const sa = sOf(A, X), sv = sOf(V._A, X);
        if (sa >= A.s0 - 3 && sa <= A.s1 + 3 && sv >= V._A.s0 - 3 && sv <= V._A.s1 + 3) pts.push({ s: Math.max(A.s0, Math.min(A.s1, sa)) });
      });
      pts.sort((a, b) => a.s - b.s);
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i + 1].s - pts[i].s < 3) continue;
        const a = key(pt(A, pts[i].s)), b = key(pt(A, pts[i + 1].s));
        if (a === b) continue;
        const k = a < b ? a + ',' + b : b + ',' + a;
        if (!edges.has(k)) edges.set(k, { a, b, W });
      }
    });
    const adj = nodes.map(() => []);
    edges.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
    const ang = (i, j) => Math.atan2(nodes[j][1] - nodes[i][1], nodes[j][0] - nodes[i][0]);
    adj.forEach((l, i) => l.sort((a, b) => ang(i, a) - ang(i, b)));
    const used = new Set(), faces = [];
    edges.forEach((e) => {
      for (const [u0, v0] of [[e.a, e.b], [e.b, e.a]]) {
        if (used.has(u0 + '>' + v0)) continue;
        const cyc = [];
        let u = u0, v = v0, guard = 0;
        while (guard++ < 2000) {
          used.add(u + '>' + v); cyc.push(u);
          const l = adj[v], k = l.indexOf(u);
          const nx = l[(k - 1 + l.length) % l.length]; // kitas pagal laikrodžio rodyklę
          u = v; v = nx;
          if (u === u0 && v === v0) break;
        }
        faces.push(cyc);
      }
    });
    const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
    const clean = (cyc) => {
      // pašaliname „spyglius“ (a→b→a) ir kolinearias viršūnes
      let c = cyc.slice(), ch = true;
      while (ch && c.length > 2) {
        ch = false;
        for (let i = 0; i < c.length; i++) { if (c[(i + 2) % c.length] === c[i]) { c.splice((i + 1) % c.length, 1); c.splice(i % c.length, 1); ch = true; break; } }
      }
      let P = c.map((i) => nodes[i]);
      for (let i = 0; i < P.length && P.length > 3; ) {
        const a = P[(i - 1 + P.length) % P.length], b = P[i], d = P[(i + 1) % P.length];
        const cr = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]);
        if (Math.abs(cr) < 1e-3 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - b[0], d[1] - b[1]) + 0.5) P.splice(i, 1); else i++;
      }
      return P;
    };
    const polys = faces.map((cyc) => ({ cyc, P: clean(cyc) })).map((f) => Object.assign(f, { A: area(f.P) }));
    // išorinis veidas – didžiausias pagal modulį su priešingu ženklu
    let outer = null;
    polys.forEach((f) => { if (!outer || Math.abs(f.A) > Math.abs(outer.A)) outer = f; });
    const sg = outer ? -Math.sign(outer.A) : 1;
    const rooms = polys.filter((f) => f !== outer && Math.sign(f.A) === sg && Math.abs(f.A) / 1e4 >= o.minRoomM2 && f.P.length >= 3).map((f) => ({ pts: f.P.map((q) => [Math.round(q[0]), Math.round(q[1])]), area: Math.abs(f.A) / 1e4 }));
    // išorinės sienos: briaunos išorinio veido cikle
    if (outer) {
      const oc = outer.cyc;
      for (let i = 0; i < oc.length; i++) {
        const a = oc[i], b = oc[(i + 1) % oc.length], e = edges.get(a < b ? a + ',' + b : b + ',' + a);
        if (e) e.W.ext = true;
      }
    }
    return { rooms, outer: outer ? outer.P : null };
  }

  /** Atpažinimo rezultatas → projekto aukštas (pakeičia to aukšto kambarius, angas ir laisvas sienas). */
  function apply(p, li, R, off) {
    const ox = (off && off.x) || 0, oy = (off && off.y) || 0;
    const T = (q) => [Math.round(q[0] + ox), Math.round(q[1] + oy)];
    // senų patalpų baldai ir įranga nebetenka prasmės – pašaliname tai, kas stovėjo pakeičiamose patalpose
    const old = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r));
    if (p.items) p.items = p.items.filter((it) => it.level !== li || !old.some((r) => N.G.inPoly([it.x, it.y], r.pts)));
    p.rooms = p.rooms.filter((r) => r.level !== li || N.isOutdoor(r));
    p.openings = p.openings.filter((x) => x.level !== li);
    p.walls = (p.walls || []).filter((x) => x.level !== li);
    R.rooms.forEach((r, i) => p.rooms.push({ id: N.uid('r'), level: li, type: 'room', name: 'Patalpa ' + (i + 1), pts: r.pts.map(T) }));
    // sienos, nepriklausančios jokiam kambario kontūrui – laisvos sienos
    const nearEdge = (x) => R.rooms.some((r) => r.pts.some((q, k) => N.G.proj(q, r.pts[(k + 1) % r.pts.length], x).d < 4));
    const onRoom = (a, b) => [0.02, 0.25, 0.5, 0.75, 0.98].every((f) => nearEdge([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]));
    R.walls.forEach((W) => { if (!onRoom(W.a, W.b) && N.G.dist(W.a, W.b) > 30) p.walls.push({ id: N.uid('w'), level: li, a: T(W.a), b: T(W.b), t: Math.round(W.t), kind: 'wall' }); });
    if (R.extT) p.settings.extWall = Math.max(15, Math.min(60, Math.round(R.extT / 5) * 5));
    if (R.intT) p.settings.intWall = Math.max(8, Math.min(25, Math.round(R.intT)));
    const wp = N.WIN_PRESETS[1];
    R.openings.forEach((q) => {
      const c = T([q.x, q.y]);
      if (q.kind === 'window') p.openings.push({ id: N.uid('o'), level: li, kind: 'window', x: c[0], y: c[1], w: Math.round(q.w), h: wp.h, sill: wp.sill, style: q.w > 200 ? 'triple' : q.w > 120 ? 'double' : 'single', frame: 'pvc' });
      else {
        const ext = q.wall && q.wall.ext;
        const n = nOf(q.wall.o), sw = q.swing;
        p.openings.push({ id: N.uid('o'), level: li, kind: 'door', type: ext ? 'ext-classic' : 'int-flat', x: c[0], y: c[1], w: Math.round(q.w), h: 210, sill: 0, hinge: sw && sw.hinge ? 'r' : 'l', flip: !!(sw && sw.side * (n[0] + n[1]) < 0) });
      }
    });
  }

  N.PlanRec = { recognize, apply, otsu, DEF };
})();
