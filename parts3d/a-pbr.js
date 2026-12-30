
  /* ================= PBR procedūrinės tekstūros: spalva + normalės + šiurkštumas =================
     Kiekvienam paviršiaus tipui sugeneruojamas besiūlis „detalių“ laukas (šviesumo daugiklis, siūlių kaukė,
     atspalvio poslinkis, aukštis, šiurkštumas). Normalių ir šiurkštumo žemėlapiai bendri visoms spalvoms,
     spalvos žemėlapis perskaičiuojamas pigiai pagal medžiagos spalvą. Visa tai kešuojama. */
  const PBR_FIELDS = new Map();
  const PBR_SETS = new Map();
  function ph2(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1440662683)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // besiūlis vertės triukšmas: periodas Px × Py gardelės langelių
  function pn(x, y, Px, Py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % Px) + Px) % Px, x1 = (x0 + 1) % Px, y0 = ((yi % Py) + Py) % Py, y1 = (y0 + 1) % Py;
    const a = ph2(x0, y0, s), b = ph2(x1, y0, s), c = ph2(x0, y1, s), d = ph2(x1, y1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  // fbm u,v ∈ [0,1): bazinis dažnis Px × Py (sveikieji – kad tekstūra būtų besiūlė)
  function pf(u, v, Px, Py, oct, s) {
    let a = 0.5, f = 1, t = 0, n = 0;
    for (let i = 0; i < oct; i++) { t += a * pn(u * Px * f, v * Py * f, Px * f, Py * f, s + i * 31); n += a; a *= 0.5; f *= 2; }
    return t / n;
  }
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fract = (x) => x - Math.floor(x);

  /* Lentos (grindys, terasa): eilės išilgai u, kiekvienoje 1–2 sandūros; atspalvis ir rievės skiriasi kiekvienai lentai. */
  function plankRows(rows, seed, minParts, maxParts) {
    const r = rng(seed), out = [];
    for (let i = 0; i < rows; i++) {
      const n = minParts + Math.floor(r() * (maxParts - minParts + 1));
      const off = r();
      const cuts = [];
      for (let k = 0; k < n; k++) cuts.push(fract(off + k / n + (k ? (r() - 0.5) * 0.18 / n : 0)));
      cuts.sort((a, b) => a - b);
      out.push(cuts);
    }
    return out;
  }
  function woodGrain(o, along, across, seed, strength) {
    // rievės: banguojančios linijos išilgai lentos + smulkūs pluoštai
    const w = pf(along * 0.3, across * 0.6, 2, 1, 3, seed);
    const f = across * 11 + w * 2.4 + (seed % 13);
    const ring = 0.5 + 0.5 * Math.sin(f * Math.PI * 2);
    const late = Math.pow(ring, 8) * (0.6 + 0.4 * pn(along * 3, across * 4, 3, 4, seed + 2));
    const fib = pn(along * 260, across * 34, 260, 34, seed + 7) - 0.5;
    const knot = 0;
    o.m *= 1 - late * 0.13 * strength + fib * 0.07 * strength + knot;
    o.h += -late * 0.25 + fib * 0.35;
    o.r += late * 0.06 + fib * 0.05;
  }
  const PBR_GEN = {
    planks(spec) {
      const { rows, minParts, maxParts, gapPx, seed, groove, strength } = spec;
      const R = plankRows(rows, seed, minParts, maxParts);
      return (u, v, o, S) => {
        const rv = v * rows, row = Math.floor(rv), lv = rv - row;
        const cuts = R[row % rows];
        let idx = 0;
        while (idx < cuts.length && u >= cuts[idx]) idx++;
        const start = idx === 0 ? cuts[cuts.length - 1] - 1 : cuts[idx - 1];
        const end = idx === cuts.length ? cuts[0] + 1 : cuts[idx];
        const pid = ph2(row, Math.round(fract(start) * 997), seed);
        const along = (u - start) * 3.1 + pid * 17;
        o.m = 1 + (pid - 0.5) * 0.23;
        o.hs = (ph2(row, Math.round(fract(start) * 997), seed + 1) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along, lv + pid * 3, (pid * 1e4) | 0, strength);
        // siūlės
        const ph = S / rows;
        const dEdge = Math.min(lv, 1 - lv) * ph;
        const dEnd = Math.min(u - start, end - u) * S;
        const d = Math.min(dEdge, dEnd);
        const g = gapPx * 0.5;
        const e = sstep(g, g + 1.6, d);
        o.h = o.h * e + (1 - e) * (groove ? -1.2 : 0.1);
        o.m *= groove ? 0.18 + 0.82 * e : 0.62 + 0.38 * e;
        o.r += (1 - e) * 0.25;
      };
    },
    herring(spec) {
      // eglutė: lentos L×W (L = spec.L·W, numatyta 4; E7 – iš medžiagos rašto, pvz. 110×660 → L = 6), tinklelio vektoriai (1,1) ir (L,−L);
      // tekstūra = P·W, P = 2L (mažiausias periodas išilgai u ir v)
      const L = spec.L || 4, P = 2 * L, seed = spec.seed;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const m0 = Math.floor((x - y) / (2 * L));
        let found = null;
        for (let dm = -1; dm <= 2 && !found; dm++) {
          const m = m0 + dm, xp = x - m * L, yp = y + m * L;
          let k = Math.floor(yp);
          if (xp >= k && xp < k + L) { found = { hz: true, a: xp - k, b: yp - k, cx: k + L / 2 + m * L, cy: k + 0.5 - m * L }; break; }
          k = Math.floor(xp - L);
          if (yp >= k - L + 1 && yp < k + 1) { found = { hz: false, a: yp - (k - L + 1), b: xp - (k + L), cx: k + L + 0.5 + m * L, cy: k - L / 2 + 1 - m * L }; break; }
        }
        if (!found) { o.m = 1; o.h = 0.8; o.r = 0; o.hs = 0; return; }
        const cx = ((found.cx % P) + P) % P, cy = ((found.cy % P) + P) % P;
        const pid = ph2(Math.round(cx * 2), Math.round(cy * 2), seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(Math.round(cx * 2), Math.round(cy * 2), seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, found.a * 0.8 + pid * 9, found.b + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P;
        const d = Math.min(found.b, 1 - found.b, found.a, L - found.a) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    chevron(spec) {
      // prancūziška eglutė (APDAILA): lentos pjautos 45° kampu, galai sueina į vertikalią ašį (V formos), kitaip nei eglutėje.
      // Vienetas – lentos plotis W. Lentos ilgis L·W; stulpelio plotis A = L/√2; tekstūra = 2A × 2A (L lentų pločių per y), besiūlė.
      const L = spec.L || 6, seed = spec.seed, A = L / Math.SQRT2, P2 = 2 * A, R2 = Math.SQRT2;
      return (u, v, o, S) => {
        const x = u * P2, y = v * P2;
        const k = Math.floor(x / A), xl = x - k * A, odd = k % 2;
        const s = odd ? y + xl - A : y - xl; // koordinata skersai lentų (45°)
        const sj = s / R2, j = Math.floor(sj), across = sj - j;
        const along = ((odd ? -xl : xl) + y) / R2;
        const jj = ((j % L) + L) % L;
        const pid = ph2(jj, odd, seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(jj, odd + 7, seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along * 0.8 + pid * 9, across + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P2;
        const d = Math.min(across, 1 - across, xl, A - xl) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    squares(spec) {
      // kvadratų parketas (APDAILA): kvadratinės plokštės iš n juostelių, kaimyninių plokščių juostelės statmenos (šachmatų tvarka).
      // Vienetas – juostelės plotis W; plokštė n × n; tekstūra 2 × 2 plokštės, besiūlė.
      const n = spec.n || 4, seed = spec.seed, P = 2 * n;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const pi = Math.floor(x / n), pj = Math.floor(y / n), xl = x - pi * n, yl = y - pj * n;
        const hz = (pi + pj) % 2 === 0, pos = hz ? yl : xl, along = hz ? xl : yl;
        const si = Math.floor(pos), across = pos - si;
        const pid = ph2(si + (pi % 2) * 16, (hz ? 0 : 40) + (pj % 2) * 9, seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(si, pi % 2 + 2 * (pj % 2), seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along * 0.7 + pid * 9, across + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P;
        const d = Math.min(across, 1 - across, along, n - along) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    woodfine(spec) {
      const seed = spec.seed;
      return (u, v, o) => {
        o.m = 1; o.hs = (pf(u, v, 2, 2, 2, seed + 5) - 0.5) * 0.8; o.h = 0.5; o.r = 0;
        woodGrain(o, u * 2.2, v * 3, seed, 0.85);
      };
    },
    tiles(spec) {
      // n, tileMM – skaičius arba [u, v] (stačiakampės plytelės, pvz. 60×120 – REN-04)
      // APDAILA – išdėstymas (spec.layout): offset (perstumtos per pusę), third (per trečdalį), diag (įstrižai 45°; tik kvadratinės, periodas P = 2·s·√2)
      const { groutMM, marble, seed, layout } = spec;
      const [nu, nv] = [].concat(spec.n, spec.n), [tw, th] = [].concat(spec.tileMM, spec.tileMM);
      const R2 = Math.SQRT2, DK = 2, mod = (a, m) => ((a % m) + m) % m;
      return (u, v, o, S) => {
        let fu, fv, tid, W = tw, H = th, pxmm = Math.max(tw * nu, th * nv) / S;
        if (layout === 'diag') {
          const P = tw * R2 * DK, x = u * P, y = v * P, a = (x + y) / R2 / tw, b = (y - x) / R2 / tw, ia = Math.floor(a), ib = Math.floor(b);
          fu = a - ia; fv = b - ib; W = H = tw; pxmm = P / S;
          tid = ph2(mod(ia, DK), mod(ib, DK), seed);
        } else {
          let cu = u * nu; const cv = v * nv, iv = Math.floor(cv);
          if (layout === 'offset') cu += mod(iv, 2) * 0.5; else if (layout === 'third') cu += mod(iv, 3) / 3;
          const iu = Math.floor(cu);
          fu = cu - iu; fv = cv - iv;
          tid = ph2(mod(iu, nu), mod(iv, nv), seed);
        }
        const d = Math.min(Math.min(fu, 1 - fu) * W, Math.min(fv, 1 - fv) * H); // mm iki plytelės krašto
        const g = groutMM / 2;
        const body = sstep(g, g + Math.max(0.8, pxmm * 1.2), d);
        const bev = sstep(g, g + 1.5 + pxmm, d);
        o.m = 1 + (tid - 0.5) * (spec.tvar || (marble ? 0.04 : 0.05)) + (pn(u * 96, v * 96, 96, 96, seed + 2) - 0.5) * (spec.tvar ? 0.06 : 0.025);
        o.hs = 0; o.r = (1 - body) * 0.6 + (tid - 0.5) * 0.04; // siūlė – matinė (šiurkšti), plytelė – blizgi su nežymiu skirtumu tarp plytelių
        if (marble) {
          const t = pf(u, v, 3, 3, 5, seed + 9) * 7;
          const vein = Math.pow(1 - Math.abs(Math.sin((u * 2 + v * 1.3 + tid) * Math.PI * 2 + t)), 10);
          const vein2 = Math.pow(1 - Math.abs(Math.sin((u * 5 - v * 3.1) * Math.PI * 2 + t * 1.7)), 24);
          o.m *= 1 - vein * 0.28 - vein2 * 0.12;
          o.m += (pf(u, v, 6, 6, 3, seed + 4) - 0.5) * 0.06;
        }
        if (spec.terrazzo) { // teraco drožlės: skirtingų tonų nelygios dėmės ~ 3–14 mm, periodiškai pagal plytelių langelį
          const WU = nu * tw, WV = nv * th, cs = 11, ncx = Math.max(4, Math.round(WU / cs)), ncy = Math.max(4, Math.round(WV / cs)), gx = u * ncx, gy = v * ncy, cx = Math.floor(gx), cy = Math.floor(gy);
          let chip = 0, tone = 1;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const ix = mod(cx + dx, ncx), iy = mod(cy + dy, ncy), h1 = ph2(ix, iy, seed + 21);
            if (h1 > 0.62) continue;
            const px = cx + dx + 0.2 + 0.6 * ph2(ix, iy, seed + 22), py = cy + dy + 0.2 + 0.6 * ph2(ix, iy, seed + 23), rr = 0.16 + 0.34 * ph2(ix, iy, seed + 24), ex = (gx - px) * 1, ey = (gy - py) * (0.7 + 0.6 * ph2(ix, iy, seed + 25));
            const d2 = Math.hypot(ex, ey);
            if (d2 < rr) { chip = 1; const q = ph2(ix, iy, seed + 26); tone = q < 0.25 ? 0.45 : q < 0.5 ? 0.72 : q < 0.8 ? 1.12 : 1.22; }
          }
          if (chip) o.m *= tone;
        }
        if (spec.look === 'wood') o.m *= 1 + (pn(u * 2, v * 70, 2, 70, seed + 41) - 0.5) * 0.16 + (pn(u * 9, v * 140, 9, 140, seed + 42) - 0.5) * 0.08;
        if (spec.look === 'concrete') o.m *= 1 + (pf(u, v, 3, 3, 4, seed + 43) - 0.5) * 0.14 + (ph2(Math.floor(u * 400), Math.floor(v * 400), seed + 44) - 0.5) * 0.03;
        if (spec.look === 'slate') o.m *= 1 + (pf(u, v, 4, 12, 4, seed + 45) - 0.5) * 0.26;
        if (spec.look === 'granite') o.m *= 1 + (ph2(Math.floor(u * 420), Math.floor(v * 420), seed + 46) - 0.5) * 0.3;
        if (spec.look === 'limestone') o.m *= 1 + (pf(u, v, 3, 3, 4, seed + 47) - 0.5) * 0.1;
        if (spec.travertine) o.m += (pn(u * 5, v * 70, 5, 70, seed + 31) - 0.5) * 0.09 + (pf(u, v, 3, 3, 3, seed + 32) - 0.5) * 0.08 - (ph2(Math.floor(u * 140), Math.floor(v * 90), seed + 33) < 0.012 ? 0.1 : 0);
        o.k = 1 - body;
        o.h = bev * (0.85 + 0.15 * pn(u * 40, v * 40, 40, 40, seed + 5)) - (1 - body) * 0.3;
        // rievėtos plytelės: vertikalios rievės kas 40 mm (žingsnis – prielaida – tikslinama)
        if (spec.look === 'fluted') { const rib = Math.abs(Math.sin((u * nu * tw / 40) * Math.PI)); o.h = o.h * (0.3 + 0.7 * rib); o.m *= 0.88 + 0.14 * rib; }
        o.r = (1 - body) * 0.65;
      };
    },
    hexTiles(spec) {
      // šešiakampės plytelės (APDAILA): Wmm – tarp lygiagrečių kraštinių; kartojimo langelis 2 plytelės × 2 eilės (viršūnėmis į viršų); siūlė – skiedinys
      const { Wmm, groutMM, seed } = spec, s = Wmm / Math.sqrt(3), U = 2 * Wmm, V = 3 * s, a = Wmm / 2, mod = (x, m) => ((x % m) + m) % m, R3 = Math.sqrt(3);
      return (u, v, o, S) => {
        const x = u * U, y = v * V, pxmm = U / S;
        const qf = ((R3 / 3) * x - y / 3) / s, rf = ((2 / 3) * y) / s, sf = -qf - rf;
        let q = Math.round(qf), r = Math.round(rf); const sr = Math.round(sf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(sr - sf);
        if (dq > dr && dq > ds) q = -r - sr; else if (dr > ds) r = -q - sr;
        const px = x - s * R3 * (q + r / 2), py = y - s * 1.5 * r;
        const d = a - Math.max(Math.abs(px), Math.abs(px * 0.5 + py * (R3 / 2)), Math.abs(px * 0.5 - py * (R3 / 2)));
        const ra = mod(r, 2), tid = ph2(ra, mod(q + (r - ra) / 2, 2), seed);
        const g = groutMM / 2, body = sstep(g, g + Math.max(0.8, pxmm * 1.2), d), bev = sstep(g, g + 1.5 + pxmm, d);
        o.m = 1 + (tid - 0.5) * (spec.tvar || 0.06) + (pn(u * 96, v * 96, 96, 96, seed + 2) - 0.5) * 0.03;
        o.hs = 0; o.k = 1 - body; o.h = bev * (0.85 + 0.15 * pn(u * 40, v * 40, 40, 40, seed + 5)) - (1 - body) * 0.3; o.r = (1 - body) * 0.65 + (tid - 0.5) * 0.04;
      };
    },
    tileHerring(spec) {
      // plytelių eglutė (APDAILA): stačiakampės plytelės L × W (L = spec.L·W), geometrija kaip herring (tinklelio vektoriai (1,1) ir (L,−L)), siūlė – skiedinys
      const L = spec.L || 3, P = 2 * L, seed = spec.seed, W = spec.Wmm, groutMM = spec.groutMM;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const m0 = Math.floor((x - y) / (2 * L));
        let f = null;
        for (let dm = -1; dm <= 2 && !f; dm++) {
          const m = m0 + dm, xp = x - m * L, yp = y + m * L;
          let k = Math.floor(yp);
          if (xp >= k && xp < k + L) { f = { a: xp - k, b: yp - k, cx: k + L / 2 + m * L, cy: k + 0.5 - m * L, hz: 1 }; break; }
          k = Math.floor(xp - L);
          if (yp >= k - L + 1 && yp < k + 1) { f = { a: yp - (k - L + 1), b: xp - (k + L), cx: k + L + 0.5 + m * L, cy: k - L / 2 + 1 - m * L, hz: 0 }; break; }
        }
        if (!f) { o.m = 1; o.k = 1; o.h = -0.3; o.r = 0.65; o.hs = 0; return; }
        const cx = ((f.cx % P) + P) % P, cy = ((f.cy % P) + P) % P, tid = ph2(Math.round(cx * 2), Math.round(cy * 2), seed);
        const pxmm = (P * W) / S, d = Math.min(f.b, 1 - f.b, f.a, L - f.a) * W, g = groutMM / 2;
        const body = sstep(g, g + Math.max(0.8, pxmm * 1.2), d), bev = sstep(g, g + 1.5 + pxmm, d);
        o.m = 1 + (tid - 0.5) * 0.05 + (pn(u * 96, v * 96, 96, 96, seed + 2) - 0.5) * 0.025;
        o.hs = 0;
        o.k = 1 - body;
        o.h = bev * (0.85 + 0.15 * pn(u * 40, v * 40, 40, 40, seed + 5)) - (1 - body) * 0.3;
        o.r = (1 - body) * 0.65;
      };
    },
    wallpat(spec) {
      // sienų raštai (APDAILA), tikras mastelis: stripes (vertikalūs dryžiai, plotis U), slats (medinės lamelės U su tarpu gapF), diamond (3D rombai, pusįstrižainė U),
      // waves (3D bangos, bangos ilgis U). Visi besiūliai (sveikas pakartojimų skaičius).
      const { kind, nU, gapF, seed } = spec, TAU = Math.PI * 2;
      return (u, v, o, S) => {
        o.m = 1; o.hs = 0; o.h = 0; o.r = 0; o.k = 0;
        if (kind === 'stripes') {
          const x = u * nU * 2, i = Math.floor(x), f = x - i;
          o.m = (i & 1 ? 0.92 : 1.04) + (pn(u * 64, v * 64, 64, 64, seed) - 0.5) * 0.03;
          o.h = 0.15 * sstep(0, 0.04, Math.min(f, 1 - f)); o.r = (i & 1 ? 0.08 : 0);
        } else if (kind === 'slats') {
          const x = u * nU, i = Math.floor(x), f = x - i, lam = f < 1 - gapF;
          if (!lam) { o.k = 0.85; o.m = 0.55; o.h = -0.5; o.r = 0.2; return; }
          const pid = ph2(i % nU, 3, seed);
          o.m = 1 + (pid - 0.5) * 0.16; o.hs = (pid - 0.5) * 1.2; o.h = 0.8;
          woodGrain(o, v * 6 + pid * 9, (f / (1 - gapF)) + pid * 5, (pid * 1e4) | 0, 1);
          const e = sstep(0, 0.06, Math.min(f, 1 - gapF - f));
          o.h *= 0.5 + 0.5 * e; o.m *= 0.8 + 0.2 * e;
        } else if (kind === 'diamond') {
          const x = u * nU, y = v * nU, a = (x + y) / 2, b = (y - x) / 2, fa = a - Math.floor(a), fb = b - Math.floor(b);
          const h = 1 - Math.max(Math.abs(fa - 0.5), Math.abs(fb - 0.5)) * 2;
          o.h = h; o.m = [1.06, 0.98, 0.93, 1.01][(fa > 0.5 ? 1 : 0) + (fb > 0.5 ? 2 : 0)];
        } else { // waves
          const x = u * nU, ph = (x + 0.12 * Math.sin(v * TAU * 2)) * TAU, h = 0.5 + 0.5 * Math.sin(ph);
          o.h = h; o.m = 0.9 + 0.2 * h;
        }
      };
    },
    bricks(spec) {
      const { block, seed, mortarPx, glaze } = spec;
      const cols = 4, bw = 1 / cols, bh0 = block ? bw / 2 : bw / (spec.aspect || 3.3);
      const rows = Math.round(1 / bh0), bh = 1 / rows;
      return (u, v, o, S) => {
        const row = Math.floor(v / bh), lv = v / bh - row;
        const off = (row % 2) * 0.5;
        const cu = u / bw + off, col = Math.floor(cu), lu = cu - col;
        const dpx = Math.min(lu * bw * S, (1 - lu) * bw * S, lv * bh * S, (1 - lv) * bh * S);
        const g = mortarPx / 2;
        const body = sstep(g, g + (glaze ? 0.7 : 1.5), dpx);
        const bid = ph2(((col % cols) + cols) % cols, row % rows, seed);
        const sp = pn(u * 180, v * 180, 180, 180, seed + 3);
        o.m = 1 + (bid - 0.5) * (block ? 0.06 : glaze ? 0.05 : 0.3) + (sp - 0.5) * (block ? 0.06 : glaze ? 0.02 : 0.12);
        o.hs = block || glaze ? 0 : (ph2(col, row, seed + 1) - 0.5) * 1.2;
        // kraštai šiek tiek tamsesni (degimas), paviršius su įdubimais
        o.m *= block || glaze ? 1 : 0.92 + 0.08 * sstep(0, 6, dpx - g);
        const rough = pf(u, v, 24, 24, 3, seed + 11);
        o.h = glaze ? body * (0.7 + 0.3 * sstep(g, g + 1.4, dpx)) - (1 - body) * 0.3 : body * (0.75 + 0.25 * sstep(g, g + 3, dpx)) + body * (rough - 0.5) * 0.35 + (1 - body) * (sp - 0.5) * 0.2;
        o.k = 1 - body;
        o.r = glaze ? (1 - body) * 0.65 : (1 - body) * 0.08 + (sp - 0.5) * 0.05;
      };
    },
    plaster(spec) {
      const { concrete, seed, smooth } = spec;
      return (u, v, o) => {
        const lo = pf(u, v, 3, 3, 3, seed);
        if (smooth) { // dažai: beveik lygus, šviesumo svyravimas < 1 %, reljefas – vos juntamas tinko grūdėtumas
          const g1 = pn(u * 128, v * 128, 128, 128, seed + 8);
          o.m = 1 + (lo - 0.5) * 0.016 + (g1 - 0.5) * 0.007; o.hs = 0; o.h = (g1 - 0.5) * 0.35; o.r = (g1 - 0.5) * 0.02;
          return;
        }
        const mid = pf(u, v, 16, 16, 2, seed + 4);
        const gr = pn(u * 220, v * 220, 220, 220, seed + 8);
        const gr2 = pn(u * 110, v * 110, 110, 110, seed + 9);
        o.hs = 0;
        if (concrete) {
          o.m = 1 + (lo - 0.5) * 0.12 + (mid - 0.5) * 0.06 + (gr - 0.5) * 0.06;
          const cell = ph2(Math.floor(u * 256), Math.floor(v * 256), seed + 12);
          const pore = cell < 0.025 ? 0.6 + 8 * (0.025 - cell) : 0;
          o.m *= 1 - pore * 0.2;
          o.h = (mid - 0.5) * 0.3 + (gr - 0.5) * 0.4 - pore * 0.8;
          o.r = (gr - 0.5) * 0.08 + pore * 0.1;
        } else {
          // smulkus tinko grūdėtumas
          // smulkus grūdėtumas + švelnūs dideli atspalvių netolygumai (tikras fasadas nėra vienspalvis)
          // kritikas 4c9a: tinkas dėmėtas kaip debesys → žemo dažnio dėmės beveik pašalintos, lieka labai švelnus smulkus grūdėtumas
          o.m = 1 + (lo - 0.5) * 0.008 + (mid - 0.5) * 0.008 + (gr - 0.5) * 0.026 + (gr2 - 0.5) * 0.012;
          o.h = (gr - 0.5) * 0.5 + (gr2 - 0.5) * 0.3 + (mid - 0.5) * 0.05;
          o.r = (gr - 0.5) * 0.04;
        }
      };
    },
    siding(spec) {
      const { vertical, seed, calm } = spec;
      const n = calm ? 10 : 8; // lubų / sienų dailylentės (calm): ~12 cm lentos, tolygus tonas be geltonai žalių dryžių
      return (u0, v0, o, S) => {
        const u = vertical ? v0 : u0, v = vertical ? 1 - u0 : v0;
        const row = Math.floor(v * n), lv = v * n - row;
        const bid = ph2(row, 3, seed);
        o.m = 1 + (bid - 0.5) * (calm ? 0.04 : 0.1);
        o.hs = calm ? 0 : (bid - 0.5) * 0.6;
        o.h = 0; o.r = 0;
        woodGrain(o, u * 3 + bid * 7, lv * 0.9 + bid, (bid * 1e4) | 0, calm ? 0.22 : 0.5);
        // perdengimas: lenta storėja žemyn, apačioje – šešėlio pakopa
        const hpx = S / n;
        const step = sstep(1 - 2.5 / hpx, 1, lv);
        o.h += lv * 2.2 * (1 - step) + 0.0;
        o.m *= (0.82 + 0.18 * sstep(0, 0.3, lv)) * (1 - step * 0.55);
        o.r += step * 0.1;
      };
    },
    rooftile(spec) {
      const { seed } = spec;
      const cols = 4, rows = 4;
      return (u, v, o, S) => {
        const cu = u * cols, cv = v * rows, ic = Math.floor(cu), ir = Math.floor(cv);
        const lx = cu - ic, ly = cv - ir;
        const tid = ph2(ic % cols, ir % rows, seed);
        const wave = Math.pow(Math.sin(Math.PI * lx), 0.8);
        const hpx = S / rows;
        const drop = sstep(1 - 3 / hpx, 1, ly);
        o.h = (wave * 1.4 + ly * 1.6) * (1 - drop);
        o.m = (1 + (tid - 0.5) * 0.12) * (0.78 + 0.22 * wave) * (1 - drop * 0.5) * (0.93 + 0.07 * sstep(0, 0.2, ly));
        o.m *= 1 + (pf(u, v, 8, 8, 3, seed + 3) - 0.5) * 0.1;
        o.hs = (tid - 0.5) * 0.8;
        o.r = (1 - wave) * 0.08 + (pn(u * 120, v * 120, 120, 120, seed + 5) - 0.5) * 0.06;
      };
    },
    seam(spec) {
      const { seed } = spec;
      const n = 2;
      return (u, v, o, S) => {
        const cu = u * n, lx = cu - Math.floor(cu);
        const wpx = S / n;
        const xpx = lx * wpx;
        const rib = Math.max(0, 1 - Math.abs(xpx - 5) / 5);
        const minor = Math.max(0, 1 - Math.abs(lx - 0.33) * wpx / 2) + Math.max(0, 1 - Math.abs(lx - 0.66) * wpx / 2);
        const streak = pn(u * 64, v * 3, 64, 3, seed);
        o.h = Math.sqrt(rib) * 3 + minor * 0.12;
        o.m = 1 + (streak - 0.5) * 0.05 - rib * 0.06;
        o.hs = 0;
        o.r = (streak - 0.5) * 0.12;
      };
    },
    grass(spec) {
      const { seed } = spec;
      return (u, v, o) => {
        const lo = pf(u, v, 3, 3, 4, seed);
        const mid = pf(u, v, 14, 14, 2, seed + 3);
        const bl = pn(u * 300, v * 300, 300, 300, seed + 6);
        const bl2 = pn(u * 520, v * 170, 520, 170, seed + 7);
        const dry = sstep(0.6, 0.8, mid) * 0.5;
        o.m = 1 + (mid - 0.5) * 0.14 + (bl - 0.5) * 0.2 + (bl2 - 0.5) * 0.1 + (lo - 0.5) * 0.03;
        o.hs = dry * 1.2 - 0.1;
        o.h = bl * 0.8 + bl2 * 0.4;
        o.r = 0;
      };
    },
    paving(spec) {
      const { seed } = spec;
      const w = 1 / 5, h = 1 / 10;
      if (spec.herring) return (u, v, o, S) => { // FABLE-B (Aruodo 10): „eglutė“ – tas pats 8 × 8 tinklelis kaip a-core.js drawTex
        const x = u * 8, y = v * 8, i = Math.floor(x), j = Math.floor(y), k = (((i - j) % 4) + 4) % 4, c = S / 8;
        let bx, by, lx, ly, L, W;
        if (k < 2) { bx = i - k; by = j; lx = x - bx; ly = y - by; L = 2; W = 1; }
        else { bx = i; by = k === 2 ? j - 1 : j; lx = x - bx; ly = y - by; L = 1; W = 2; }
        const dpx = Math.min(lx, L - lx, ly, W - ly) * c;
        const body = sstep(1.5, 3, dpx), bev = sstep(1.5, 6, dpx);
        const pid = ph2(((bx % 8) + 8) % 8, ((by % 8) + 8) % 8, seed);
        const sp = pn(u * 200, v * 200, 200, 200, seed + 2);
        o.m = (1 + (pid - 0.5) * 0.18 + (sp - 0.5) * 0.14) * (0.45 + 0.55 * body);
        o.hs = (pid - 0.5) * 0.5;
        o.h = bev + body * (sp - 0.5) * 0.2;
        o.k = 0;
        o.r = (1 - body) * 0.1;
      };
      return (u, v, o, S) => {
        const row = Math.floor(v / h), lv = v / h - row;
        const cu = u / w + (row % 2) * 0.5, col = Math.floor(cu), lu = cu - col;
        const dpx = Math.min(lu * w * S, (1 - lu) * w * S, lv * h * S, (1 - lv) * h * S);
        const body = sstep(1.5, 3, dpx), bev = sstep(1.5, 6, dpx);
        const pid = ph2(((col % 5) + 5) % 5, row % 10, seed);
        const sp = pn(u * 200, v * 200, 200, 200, seed + 2);
        o.m = (1 + (pid - 0.5) * 0.18 + (sp - 0.5) * 0.14) * (0.45 + 0.55 * body);
        o.hs = (pid - 0.5) * 0.5;
        o.h = bev + body * (sp - 0.5) * 0.2;
        o.k = 0;
        o.r = (1 - body) * 0.1;
      };
    },
    gravel(spec) {
      const { seed } = spec;
      const P = 36;
      return (u, v, o) => {
        const x = u * P, y = v * P, ix = Math.floor(x), iy = Math.floor(y);
        let d1 = 9, d2 = 9, id = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const cx = ix + i, cy = iy + j, wx = ((cx % P) + P) % P, wy = ((cy % P) + P) % P;
          const px = cx + ph2(wx, wy, seed), py = cy + ph2(wx, wy, seed + 1);
          const d = Math.hypot(px - x, py - y);
          if (d < d1) { d2 = d1; d1 = d; id = ph2(wx, wy, seed + 2); } else if (d < d2) d2 = d;
        }
        const edge = d2 - d1;
        const stone = sstep(0.02, 0.18, edge);
        o.h = stone * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - d1 * d1)));
        o.m = (1 + (id - 0.5) * 0.55) * (0.35 + 0.65 * stone);
        o.hs = (ph2(ix, iy, seed + 5) - 0.5) * 0.8;
        o.r = (1 - stone) * 0.05;
      };
    },
  };

  // tipas → generatorius, pasaulio dydis (m), raiška, reljefo gylis (mm), bazinis šiurkštumas
  /** APDAILA: blizgesys – mat.gloss ('matt' | 'semi' | 'gloss') arba iš pavadinimo žodžių (blizgi / poliruota → blizgus; matinė → matinis); perrašo šiurkštumą. */
  function glossOf(mat) {
    if (mat.gloss) return mat.gloss;
    const n = String(mat.name || '');
    if (/blizg|poliruot|lakuot|glossy|\bgloss/i.test(n)) return 'gloss';
    if (/pusiau\s*mat|satin|semi/i.test(n)) return 'semi';
    if (/\bmat(in|t)|matin/i.test(n)) return 'matt';
    return null;
  }
  const GLOSS_R = { matt: 0.78, semi: 0.4, gloss: 0.1 };
  /** Procedūrinių tekstūrų didžiausias dydis (px): Žema 256, Vidutinė / Aukšta 512 (N.PBR_MAXS gali nustatyti kokybės lygis prieš perstatant sceną). */
  function pbrCap() { return Math.min(512, Math.max(128, (N.PBR_MAXS | 0) || 512)); }
  /** APDAILA: blizgių grindų profiliai (ne FABLE medžiagoms) – ta pati atspindžių sistema (clearcoat + GV zondas + planarinis atspindys Aukštoje):
      rough – bazinis šiurkštumas, la – skaidrus lakas, K – planarinio atspindžio stiprumas, R – kaip stipriai šiurkštumas jį slopina, cr – lako šiurkštumas, depth – reljefas. null = matinės. */
  function floorGloss(mat) {
    if (!mat || mat.fable || mat.gloss === 'matt' || (mat.group !== 'floor' && mat.group !== 'wall' && mat.group !== 'tile' && mat.group !== 'worktop')) return null;
    const id = String(mat.id || ''), n = String(mat.name || ''), tex = mat.tex, g = glossOf(mat);
    if (mat.look && mat.look !== 'metro') return null; // betono / akmens / teraco išvaizdos plytelės – matinės, be glazūros
    if (mat.group === 'wall' || mat.group === 'tile') return (tex === 'tile' || tex === 'marble' || (mat.group === 'tile' && tex === 'brick')) ? (g === 'semi' ? { kind: 'walltile', rough: 0.34, la: 0.35, K: 0, cr: 0.15 } : { kind: 'walltile', rough: tex === 'marble' ? 0.14 : 0.18, la: 0.42, K: 0, cr: 0.08 }) : null; // vonios / virtuvės sienų plytelės: glazūra atspindi lempas ir langus (GV zondas)
    if (mat.group === 'worktop') return (tex === 'stone' || tex === 'marble') && !/laminuot/i.test(n) ? { kind: 'worktop', rough: tex === 'marble' ? 0.12 : 0.16, la: 0.6, K: 0, cr: 0.06, depth: 0.3 } : /laminuot|kompakt|hpl/i.test(n) ? { kind: 'worktop-lam', rough: 0.42, la: 0, K: 0 } : null; // stalviršiai: kvarcas / granitas / keramika blizga, laminatas pusiau matinis
    if (/vinyl|vinil|-lam-|laminat|pvc/i.test(id + ' ' + n)) return null;
    if (/(^|-)epoxy|epoksid/i.test(id + ' ' + n)) return { kind: 'epoxy', rough: 0.1, la: 1, K: 0.8, R: 2.5, cr: 0.03, depth: 0.2 };
    if (/poliruot|lakuot/i.test(n) && /concrete|betonas/i.test(id + ' ' + n)) return { kind: 'polbeton', rough: 0.22, la: 0.7, K: 0.7, R: 1.6, cr: 0.08, depth: 0.3 };
    if (tex === 'concrete') return /micro|mikrocement/i.test(id + ' ' + n) ? { kind: 'microcement', rough: 0.36, la: 0.4, K: 0.38, R: 1.1, cr: 0.16, depth: 0.45 } : null;
    if (tex === 'marble') return { kind: 'marble', rough: g === 'semi' ? 0.3 : 0.12, la: 0.8, K: 0.8, R: 1.8, cr: 0.05 };
    if (tex === 'tile') return g === 'semi' ? { kind: 'tile', rough: 0.34, la: 0.4, K: 0.35, R: 1.1, cr: 0.15 } : { kind: 'tile', rough: 0.2, la: 0.6, K: 0.6, R: 1.6, cr: 0.08 };
    if (tex === 'wood' || tex === 'herring') return /ištepta|aliej|oiled|laminat|vinil|\bmat/i.test(n) && g !== 'gloss' ? null : { kind: 'parquet', rough: g === 'gloss' ? 0.22 : 0.36, la: g === 'gloss' ? 0.4 : 0.3, K: g === 'gloss' ? 0.32 : 0.2, R: 0.7, cr: 0.2 };
    return null;
  }
  N.apFloorGloss = floorGloss;
  /** Dažniausi RAL atspalviai (apytikslės sRGB reikšmės – prielaida, tikslinama pagal gamintojo bandinį). */
  const RAL = { 1013: '#e3d9c6', 1015: '#e6d2b5', 3000: '#a72920', 3009: '#6b2d27', 3011: '#781f19', 3016: '#a63d2f', 5010: '#1b4b7a', 6005: '#1e3d2f', 6020: '#37422f', 7006: '#756f61', 7015: '#4e5358', 7016: '#383e42', 7021: '#2f3234', 7022: '#4a4a44', 7024: '#474a51', 7035: '#cbd0cc', 7039: '#6b665e', 8004: '#8e402a', 8012: '#592321', 8014: '#463323', 8016: '#4c2f26', 8017: '#45322e', 9002: '#d7d5cb', 9003: '#f4f4f4', 9005: '#0e0e10', 9006: '#a5a8a6', 9007: '#8f8f8c', 9010: '#f1ede1', 9016: '#f6f6f6' };
  N.apRAL = (code) => RAL[String(code).replace(/\D/g, '')] || null;
  /** Registruoja parametrinę fasado / stogo medžiagą: N.apParamMat({ id, group: 'facade'|'roof', kind: 'brick'|'plaster'|'siding'|'rooftile'|'seam', color | ral, joint (siūlės spalva), brick: [ilgis, aukštis] mm,
      jointMM, rough, normal, name, price, mult }) → grąžina N.MAT id (tą patį id galima kviesti pakartotinai – atnaujina). Spalva / šiurkštumas / reljefas / plytų dydis keičia 3D tekstūrą be kitų pakeitimų. */
  N.apParamMat = (o) => {
    if (!o || !o.id) return null;
    const color = o.color || (o.ral && N.apRAL(o.ral)) || '#b0aaa0';
    const grp = o.group === 'roof' ? 'roof' : 'facade', tex = { brick: 'brick', plaster: 'plaster', siding: 'sidingH', sidingV: 'sidingV', rooftile: 'rooftile', seam: 'seam' }[o.kind] || (grp === 'roof' ? 'rooftile' : 'plaster');
    const m = { id: o.id, group: grp, name: o.name || o.id, short: o.short || o.name || o.id, tex, color, price: o.price || (grp === 'roof' ? (tex === 'seam' ? 'STD-03' : 'STD-01') : tex === 'brick' ? 'FAS-03' : tex === 'sidingH' || tex === 'sidingV' ? 'FAS-02' : 'FAS-01'), mult: o.mult || 1, param: { rough: o.rough, normal: o.normal, brick: o.brick, joint: o.jointMM } };
    if (grp === 'roof') m.flat = false;
    if (o.joint) m.joint = o.joint;
    if (o.tile) m.tile = o.tile;
    Object.keys(m.param).forEach((k) => m.param[k] == null && delete m.param[k]);
    N.MAT[o.id] = m;
    return o.id;
  };

  /** Lietaus profilis: kc – spalvos daugiklis šlapiam (tamsėja), kr – šiurkštumo daugiklis (blizgėja). null – nesušlampa (vidus, žolė, vanduo, stiklas). */
  function wetClass(mm) {
    if (!mm || mm.fable) return null;
    const g = mm.group, t = mm.tex;
    if (t === 'grass' || t === 'water' || t === 'glass') return null;
    if (g === 'out' || (g === 'floor' && t === 'deck')) return t === 'gravel' ? { kc: 0.66, kr: 0.65 } : t === 'deck' ? { kc: 0.7, kr: 0.55 } : { kc: 0.6, kr: 0.4 };
    if (g === 'roof') return t === 'rooftile' ? { kc: 0.68, kr: 0.45 } : t === 'seam' ? { kc: 0.86, kr: 0.4 } : t === 'grass' ? null : t === 'gravel' ? { kc: 0.66, kr: 0.65 } : { kc: 0.74, kr: 0.5 };
    if (g === 'facade') return t === 'brick' || t === 'stone' ? { kc: 0.72, kr: 0.8, ke: 0.8 } : t === 'seam' ? { kc: 0.86, kr: 0.5 } : { kc: 0.8, kr: 0.92, ke: 0.7 };
    return null;
  }
  N.apWetClass = wetClass;
  /** Kitoms sritims (pvz. Aplinkos plokščios dangos, plain()): N.apWetTag(medžiaga, 'paving'|'deck'|'gravel'|'roof'|'facade') – pažymi, kad lietaus metu tamsėtų ir blizgėtų. */
  N.apWetTag = (m, kind) => { if (m && m.userData && m.userData.apWet === undefined) m.userData.apWet = wetClass({ group: kind === 'roof' || kind === 'facade' ? kind : 'out', tex: kind === 'roof' || kind === 'facade' ? 'plaster' : kind }); return m; };
  /** Stalviršio PBR medžiaga pagal N.MAT id (wt-…): tekstūra + normalė + šiurkštumas + skaidrus lakas; naudoja virtuvės / vonios baldai (→ I / GRAFIKA-V: d-furn.js topMat). */
  N.apWorktop = (id) => (typeof matOf === 'function' && N.MAT[id] ? matOf(id) : null);
  /** PARAMETRINĖ fasado / stogo medžiaga (VARIANTAI → N.apParamMat): mat.param = { rough, normal (reljefo daugiklis), brick: [ilgis, aukštis] mm, joint (siūlė mm) }. */
  function paramSpec(mat, sp) {
    const P = mat.param, cl = (x, a, b) => Math.min(b, Math.max(a, x));
    if (P.rough != null) sp.rough = cl(+P.rough, 0.05, 1);
    if (P.normal != null) sp.depth = Math.max(0, sp.depth * cl(+P.normal, 0, 4));
    if (sp.gen === 'bricks' && !sp.block && P.brick) {
      const L = cl(+P.brick[0] || 215, 100, 600), H = cl(+P.brick[1] || 65, 30, 300), j = cl(P.joint != null ? +P.joint : 10, 2, 25);
      const aspect = (L + j) / (H + j), rows = Math.max(2, Math.round(4 * aspect));
      sp.aspect = aspect; sp.world = (4 * (L + j)) / 1000; sp.worldV = (rows * (H + j)) / 1000; sp.mortarPx = (j / (sp.world * 1000)) * sp.S;
    } else if (sp.gen === 'bricks' && P.joint != null) sp.mortarPx = (cl(+P.joint, 2, 25) / (sp.world * 1000)) * sp.S;
    return sp;
  }
  const isHexMat = (mat) => (mat.tex === 'tile' || mat.tex === 'marble') && (mat.lay === 'hex' || /šešiakamp|hexag|\bhex\b|-hex/i.test(String(mat.name || '') + ' ' + String(mat.id || '')));
  // šešiakampių plytelių skenuoto (kvadratinių plytelių) rinkinio nėra – naudojama procedūrinė šešiakampė tekstūra
  if (typeof matHook === 'function') { const mh0 = matHook; matHook = function (name, m) { if (name === 'scanOf' && m && (isHexMat(m) || m.joint || m.look || (m.group === 'tile' && (m.tex === 'brick' || m.tex === 'stone')))) return null; return mh0.apply(this, arguments); }; }
  /** Papildomi tekstūros talpyklos raktai (a-core.js getTexture): parametrai, šešiakampis raštas – kad medžiagos su ta pačia spalva / dydžiu nesidalytų tekstūra. */
  function pbrKeyExtra(mat) { return (mat.param ? '|p' + JSON.stringify(mat.param) : '') + (isHexMat(mat) ? '|hex' : '') + (mat.look ? '|' + mat.look + (mat.tileWH ? mat.tileWH.join('x') : '') : '') + ((mat.group === 'ceil' || mat.group === 'wall') && /siding/.test(mat.tex) ? '|calm' : '') + (mat.group === 'tile' && (mat.tex === 'stone' || mat.tex === 'brick' || mat.tex === 'wood' || mat.tex === 'concrete') ? '|' + mat.id : ''); }
  function pbrSpec(mat) {
    const sp = pbrSpec0(mat);
    if (sp && sp.S > pbrCap()) { const f = sp.S / pbrCap(); sp.S = pbrCap(); if (sp.gapPx) sp.gapPx /= f; if (sp.mortarPx) sp.mortarPx /= f; }
    if (sp && ['tile', 'marble', 'brick', 'herring', 'plaster', 'stone', 'wood'].includes(mat.tex)) { const g = glossOf(mat); if (g) sp.rough = GLOSS_R[g]; }
    if (sp && mat.param) paramSpec(mat, sp);
    const fg = sp && floorGloss(mat); // grindys / sienų plytelės / stalviršiai
    if (fg) { sp.rough = fg.rough; if (fg.depth != null) sp.depth = Math.min(sp.depth, fg.depth); }
    return sp;
  }
  function pbrSpec0(mat) {
    if (mat.group === 'tile' && ['wood', 'concrete'].includes(mat.tex)) { // medžio / betono imitacijos plytelės – plytelių išdėstymas su siūle, ne lentų / tinko generatorius
      const nm = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(mat.name || ''), td = nm ? [parseFloat(nm[1].replace(',', '.')), parseFloat(nm[2].replace(',', '.'))] : [60, 60], g = tileGrid(td, Math.min(td[0], td[1]) >= 50 ? 2 : Math.min(td[0], td[1]) >= 20 ? 3 : 4);
      return { gen: 'tiles', world: (g[0] * td[0]) / 100, worldV: (g[1] * td[1]) / 100, S: 512, depth: 1.0, rough: 0.35, n: g, groutMM: 2, tileMM: [td[0] * 10, td[1] * 10], tvar: 0.09, look: mat.tex };
    }
    const t = mat.look === 'metro' && mat.group === 'tile' ? 'brick' : mat.tex; // „metro“ – glazūruotų plytelių generatorius
    const tileCm = mat.tile || 60;
    switch (t) {
      // lentos: tikras plotis iš medžiagos rašto (E7, 180 mm → 12 eilių = 2,16 m), kitaip 200 mm
      case 'wood': {
        // APDAILA: kvadratų parketas (mat.pat === 'squares'; patN juostelių plokštėje, patW juostelės plotis mm)
        if (mat.pat === 'squares') { const n = mat.patN || 4, W = mat.patW || 75; return { gen: 'squares', world: (2 * n * W) / 1000, S: 512, depth: 0.5, rough: 0.5, n }; }
        return { gen: 'planks', world: boardMM(mat) ? (12 * boardMM(mat)) / 1000 : 2.4, S: 512, depth: 0.5, rough: 0.5, rows: 12, minParts: 1, maxParts: 2, gapPx: 1.2, strength: 1 };
      }
      case 'deck': return { gen: 'planks', world: boardMM(mat) ? (10 * boardMM(mat)) / 1000 : 1.4, S: 512, depth: 2.2, rough: 0.72, rows: 10, minParts: 1, maxParts: 1, gapPx: 3, groove: true, strength: 1.4 };
      case 'woodfine': return { gen: 'woodfine', world: 0.8, S: 512, depth: 0.25, rough: 0.5 };
      case 'herring': {
        if (mat.pat === 'chevron') { const L = mat.patL || 6, W = mat.patW || 110; return { gen: 'chevron', world: (L * Math.SQRT2 * W) / 1000, S: 512, depth: 0.5, rough: 0.5, L }; } // APDAILA: prancūziška eglutė
        const hb = matHook('herringMM', mat); // E7: lentos plotis × ilgis mm iš medžiagos rašto, kitaip 150 × 600
        const L = hb ? Math.max(2, Math.round(hb[1] / hb[0])) : 4;
        return { gen: 'herring', world: hb ? (2 * L * hb[0]) / 1000 : 1.2, S: 512, depth: 0.5, rough: 0.5, L };
      }
      case 'tile': case 'marble': {
        // tikras plytelės dydis (REN-04): 60×120 → 4×2 plytelių tekstūroje, 2,4 × 2,4 m
        const td = tileDims(mat), mb = t === 'marble', g = tileGrid(td, mb ? 2 : 4), lay = mat.lay;
        let grout = matHook('jointMM', mat) || (mb ? 2 : 3);
        { const big = Math.max(td[0], td[1]); if (big >= 100) grout = Math.min(grout, 1.5); } // didelio formato (rektifikuotos) plytelės – siauros siūlės
        if (lay === 'herring') { // APDAILA: plytelių eglutė – plytelė L × W (L = ilgis ÷ plotis, ≥ 2)
          const Wc = Math.min(td[0], td[1]), Lc = Math.max(td[0], td[1]), L = Math.max(2, Math.round(Lc / Wc));
          return { gen: 'tileHerring', world: (2 * L * Wc) / 100, S: 512, depth: 1.6, rough: 0.2, L, Wmm: Wc * 10, groutMM: grout };
        }
        if (lay === 'diag') { // įstrižai: kvadratinė plytelė (min kraštinė), periodas 2·s·√2
          const sc = Math.min(td[0], td[1]), P = (sc * 2 * Math.SQRT2) / 100;
          return { gen: 'tiles', world: P, worldV: P, S: 512, depth: 1.6, rough: 0.2, n: 1, groutMM: grout, tileMM: [sc * 10, sc * 10], marble: mb, layout: 'diag' };
        }
        if (isHexMat(mat)) { // šešiakampės: plotis tarp kraštinių = pusė nurodyto dydžio (min. 8, maks. 25 cm)
          const Wc = Math.max(8, Math.min(25, Math.min(td[0], td[1]) / (td[0] >= 30 ? 2 : 1))) * 10;
          return { gen: 'hexTiles', world: (2 * Wc) / 1000, worldV: (3 * Wc) / Math.sqrt(3) / 1000, S: 512, depth: 1.6, rough: 0.2, Wmm: Wc, groutMM: grout, tvar: mat.tvar };
        }
        const gg = g.slice();
        if (lay === 'offset' && gg[1] % 2) gg[1] *= 2;
        if (lay === 'third' && gg[1] % 3) gg[1] *= 3;
        const LK = { concrete: { rough: 0.45, depth: 1.0, tvar: 0.09 }, travertine: { rough: 0.55, depth: 1.2 }, terrazzo: { rough: 0.3, depth: 1.2 }, slate: { rough: 0.75, depth: 2.2, tvar: 0.14 }, fluted: { rough: 0.2, depth: 3 } }[mat.look] || {};
        return Object.assign({ gen: 'tiles', world: (gg[0] * td[0]) / 100, worldV: (gg[1] * td[1]) / 100, S: 512, depth: mb ? 1.2 : 1.6, rough: mb ? 0.14 : 0.2, n: gg, groutMM: grout, tileMM: [td[0] * 10, td[1] * 10], marble: mb, layout: lay, tvar: mat.tvar, look: mat.look, terrazzo: mat.look === 'terrazzo', travertine: mat.look === 'travertine' }, LK);
      }
      case 'brick':
        if (mat.group === 'tile') { // „metro“ plytelės – glazūruotos, tikro dydžio (iš pavadinimo „10×30“ / tileWH), siūlė 2,5 mm, ne klinkeris
          const nm = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(mat.name || ''), dm = mat.tileWH ? mat.tileWH.map(Number) : nm ? [parseFloat(nm[1].replace(',', '.')), parseFloat(nm[2].replace(',', '.'))] : [mat.tile || 30, (mat.tile || 30) / 3];
          const Lm = Math.max(dm[0], dm[1]) * 10, Hm = Math.min(dm[0], dm[1]) * 10, j = Math.min(4, matHook('jointMM', mat) || 2.5), asp = (Lm + j) / (Hm + j), rows = Math.max(2, Math.round(4 * asp)), world = (4 * (Lm + j)) / 1000;
          return { gen: 'bricks', world, worldV: (rows * (Hm + j)) / 1000, S: 512, depth: 1.8, rough: 0.2, mortarPx: (j / (world * 1000)) * 512, aspect: asp, glaze: true, groutMM: j, tileMM: [Lm, Hm] };
        }
        return { gen: 'bricks', world: mat.tile ? (4 * mat.tile) / 100 : 1.0, S: 512, depth: 6, rough: 0.88, mortarPx: 5 };
      case 'block': return { gen: 'bricks', world: 2.0, S: 512, depth: 2, rough: 0.92, block: true, mortarPx: 2.5 };
      // E7: procedūrinės tekstūros pakartojimas iš medžiagos įrašo (pbr.realSize, kai skenuoto rinkinio nėra), kitaip numatytasis
      case 'plaster': {
        // APDAILA: sienų raštai (mat.pat: stripes | slats | diamond | waves; patW – modulis mm)
        const WP = { stripes: [50, 8, 0.6, 0.15], slats: [40, 10, 0.9, 6], diamond: [62.5, 8, 0.75, 8], waves: [125, 4, 0.7, 6] };
        if (WP[mat.pat]) { const [U0, nU, rough, depth] = WP[mat.pat], U = mat.patW || U0; return { gen: 'wallpat', kind: mat.pat, nU, gapF: mat.patGap || 0.3, world: (nU * U * (mat.pat === 'stripes' ? 2 : 1)) / 1000, S: 512, depth, rough }; }
        // GTA lygis: vidaus sienų / lubų dažai – lygūs, be dėmių ir triukšmo, tik labai švelnus reljefas (fasado tinkas – kaip buvo)
        if ((mat.group === 'wall' || mat.group === 'ceil') && !mat.pat && !matHook('scanOf', mat)) return { gen: 'plaster', smooth: true, world: procWorld(mat, 1.0), S: 256, depth: 0.1, rough: 0.86 };
        return { gen: 'plaster', world: procWorld(mat, 1.0), S: 512, depth: 0.7, rough: 0.92 };
      }
      case 'concrete': return { gen: 'plaster', world: procWorld(mat, 2.0), S: 512, depth: 0.8, rough: 0.82, concrete: true };
      case 'carpet': return { gen: 'plaster', world: procWorld(mat, 0.5), S: 512, depth: 0.35, rough: 0.98 }; // E7: kilimas – smulkus pūkas (anksčiau be PBR)
      case 'stone': case 'panel': {
        if (t === 'stone' && mat.group === 'tile') { // teraco / travertinas plytelės: didelio formato plytelė su 2,5 mm siūle (ne „pilies akmenys“)
          const nm = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(mat.name || ''), td = nm ? [parseFloat(nm[1].replace(',', '.')), parseFloat(nm[2].replace(',', '.'))] : [60, 60], g = tileGrid(td, Math.min(td[0], td[1]) >= 50 ? 2 : 4), terr = /teraco|terrazzo/i.test(String(mat.name) + mat.id);
          return { gen: 'tiles', world: (g[0] * td[0]) / 100, worldV: (g[1] * td[1]) / 100, S: 512, depth: 1.2, rough: terr ? 0.3 : 0.55, n: g, groutMM: 2.5, tileMM: [td[0] * 10, td[1] * 10], terrazzo: terr, travertine: !terr, tvar: 0.05 };
        }
        // E7: skalūnas, fibrocemento plokštės – plytelių generatorius su tikru rašto dydžiu ir siūle (tik medžiagoms su raštu; kitaip be PBR)
        const P = matHook('patternOf', mat);
        if (P && (P.type === 'tiles' || P.type === 'panels') && P.w && P.h) {
          const td = [P.w / 10, P.h / 10], g = tileGrid(td, P.type === 'panels' ? 1 : 4);
          return { gen: 'tiles', world: (g[0] * td[0]) / 100, worldV: (g[1] * td[1]) / 100, S: 512, depth: t === 'stone' ? 2.5 : 1.2, rough: t === 'stone' ? 0.8 : 0.7, n: g, groutMM: P.joint != null ? P.joint : 3, tileMM: [P.w, P.h] };
        }
        // tapetai su skenuotu rinkiniu (Wallpaper001A): procedūrinis pagrindas, kol skenuotas neįkeltas
        if (t === 'panel' && matHook('scanOf', mat)) return { gen: 'plaster', world: 1.0, S: 512, depth: 0.4, rough: 0.9 };
        return null;
      }
      case 'sidingH': return { gen: 'siding', world: boardMM(mat) ? (8 * boardMM(mat)) / 1000 : 1.2, S: 512, depth: mat.group === 'ceil' || mat.group === 'wall' ? 2.5 : 6, rough: 0.72, calm: mat.group === 'ceil' || mat.group === 'wall' };
      case 'sidingV': return { gen: 'siding', world: boardMM(mat) ? (8 * boardMM(mat)) / 1000 : 1.2, S: 512, depth: mat.group === 'ceil' || mat.group === 'wall' ? 2.5 : 6, rough: 0.72, vertical: true, calm: mat.group === 'ceil' || mat.group === 'wall' };
      case 'rooftile': return { gen: 'rooftile', world: 1.2, S: 512, depth: 14, rough: 0.62 };
      case 'seam': { const P = matHook('patternOf', mat); return { gen: 'seam', world: P && P.type === 'seam' && P.w ? (2 * P.w) / 1000 : 1.0, S: 512, depth: 9, rough: 0.38 }; } // 2 falcai tekstūroje
      case 'grass': return { gen: 'grass', world: 3.0, S: 512, depth: 3, rough: 0.96 };
      case 'paving': return { gen: 'paving', world: 1.0, S: 512, depth: 5, rough: 0.86, herring: mat.pat === 'herring' };
      case 'gravel': return { gen: 'gravel', world: procWorld(mat, 1.0), S: 512, depth: 9, rough: 0.95 };
      default: return null;
    }
  }
  /* ---- Generavimas dalimis (agentas F, docs/reports/greitis-sablonas.md) ----
     Tekstūros sukuriamos iš karto su mažu vienspalviu pakaitalu (tie patys Texture objektai – medžiagų keisti nereikia),
     o tikras vaizdas skaičiuojamas fone ~12 ms gabalais. Baigus vaizdas pakeičiamas ir PBR_V padidinamas – View3D perpiešia.
     Ne pagrindinio ciklo atvaizdavimas (nuotrauka, PDF, vaizdo įrašas, spindulių sekimas, miniatiūros) prieš piešdamas
     užbaigia visus darbus (pbrFlush), todėl eksportuojama visada su pilnomis tekstūromis. N.View3D.pbrSync = true – senas būdas. */
  // programinė 2D drobė: įkeliant į WebGL nereikia laukti GPU (su GPU drobe texImage2D lauktų visų GPU darbų)
  const PBR_2D = { willReadFrequently: true };
  let PBR_V = 0, PBR_LOOP = false, PBR_MAIN = null, pbrTimer = 0;
  const PBR_Q = [];
  const pbrNow = () => performance.now();
  const pbrLazy = () => !(N.View3D && N.View3D.pbrSync);
  const PBR_LOG = (N.v3PrepLog = []);
  function pbrLog(e) { if (PBR_LOG.length < 300) PBR_LOG.push(Object.assign({ t: Math.round(pbrNow()) }, e)); }
  function pbrPump() {
    pbrTimer = 0;
    const t0 = pbrNow(), end = t0 + 12;
    while (PBR_Q.length && pbrNow() < end) { if (PBR_Q[0].step(end)) PBR_Q.shift(); }
    if (pbrNow() - t0 > 50) pbrLog({ k: 'tex', ms: Math.round(pbrNow() - t0) });
    if (PBR_Q.length) pbrTimer = setTimeout(pbrPump, 0);
  }
  function pbrQueue(job) { PBR_Q.push(job); if (!pbrTimer) pbrTimer = setTimeout(pbrPump, 0); }
  function pbrFlush() { while (PBR_Q.length) { const j = PBR_Q.shift(); while (!j.step(Infinity)); } }
  function pbrSwap(t, canvas) {
    if (t.userData.scan) return; // jau pakeista skenuota tekstūra (a-scan.js) – procedūrinė nebereikalinga
    t.image = canvas;
    t.dispose(); // kitas dydis – GPU tekstūra kuriama iš naujo
    t.needsUpdate = true;
    PBR_UP.push(t);
    pbrUpload();
  }
  // Baigtos tekstūros įkeliamos į GPU atskirame žingsnyje ir palaukiama (be blokavimo), kol GPU baigs (su mipmap'ais);
  // tik tada vaizdas perpiešiamas – kitaip kadras lauktų visų įkėlimų (programiniame GPU – sekundės).
  const PBR_UP = [];
  let pbrUpBusy = false;
  function pbrUpload() {
    if (pbrUpBusy || !PBR_UP.length) return;
    const r = PBR_MAIN;
    if (!r || PBR_LOOP) { PBR_UP.length = 0; PBR_V++; return; }
    pbrUpBusy = true;
    setTimeout(() => {
      const list = PBR_UP.splice(0);
      try { list.forEach((t) => r.initTexture(t)); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      pbrFence(r, () => { pbrUpBusy = false; PBR_V++; pbrUpload(); });
    }, 0);
  }
  /** GPU laukiama be blokavimo: WebGL2 fenceSync + getSyncParameter (tikrinama kas 16 ms); WebGL1 – iškart. */
  function pbrFence(r, next, alive) {
    const gl = r.getContext();
    if (!gl.fenceSync) return setTimeout(next, 0);
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const t0 = pbrNow();
    const poll = () => {
      if (alive && !alive()) { gl.deleteSync(f); return; }
      if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED || pbrNow() - t0 > 20000) { gl.deleteSync(f); next(); } else setTimeout(poll, 16);
    };
    setTimeout(poll, 16);
  }
  /** Ar 3D vaizdas dar ruošiamas (foninės tekstūros ar šešėliuoklės) – kad miniatiūros ir pan. palauktų. */
  N.v3Preparing = (v) => PBR_Q.length > 0 || !!(v && v._compiling);
  function pbrPlaceholder(css) { const c = makeCanvas(4), x = c.getContext('2d', PBR_2D); x.fillStyle = css; x.fillRect(0, 0, 4, 4); return c; }
  /** Atvaizduoklio apgaubimas: ne pagrindinio ciklo render() prieš piešdamas užbaigia tekstūras. main – pagrindinis vaizdas. */
  function pbrHookRenderer(r, main) {
    if (!r || r._pbrHook) return r;
    r._pbrHook = true;
    if (main) PBR_MAIN = r;
    try { r.capabilities.getMaxAnisotropy(); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ } // sinchroninė užklausa dabar, kol GPU laisvas (vėliau ji lauktų visų GPU darbų)
    const orig = r.render;
    r.render = function (scene, cam) {
      const t0 = pbrNow();
      if (!PBR_LOOP && PBR_Q.length && !(scene.userData && scene.userData.bePBR)) pbrFlush();
      const t1 = pbrNow();
      const res = orig.call(this, scene, cam);
      const t2 = pbrNow();
      if (t2 - t0 > 50) pbrLog({ k: 'render', ms: Math.round(t2 - t0), flush: Math.round(t1 - t0), loop: PBR_LOOP, main: !!main, rt: !!this.getRenderTarget() });
      return res;
    };
    return r;
  }
  /** Po scenos sukūrimo: naujų medžiagų šešėliuoklės kompiliuojamos po vieną (~30 ms gabalais), kol jos ruošiamos,
      pagrindinis ciklas nepiešia (lieka ankstesnis kadras) ir rodoma eiga. Su KHR_parallel_shader_compile (tikra GPU) –
      renderer.compileAsync. N.View3D.syncCompile = true – senas būdas. */
  const PBR_WARM = new WeakSet();
  function pbrAfterBuild(v) {
    if ((N.View3D && N.View3D.syncCompile) || !v || !v.renderer || !v.renderer.compile) return;
    // e1230: ruošiama kitame žingsnyje – kai visi sluoksniai (medžiai, žolė, lauko šviesos: vėlesni rebuild apvalkalai) jau sukurti ir kamera pastatyta
    const tk = (v._pbrTok = (v._pbrTok || 0) + 1);
    v._compiling = true;
    setTimeout(() => { if (v._pbrTok !== tk) return; v._compiling = false; if (v.scene) pbrPrepare(v); }, 0);
  }
  /* ---- Juodraštinis kadras (e1230) ----
     Kol ruošiamos tikros medžiagos (programiniame GPU ~8 s, tikrame – 1–5 s), namas parodomas iškart: visa scena piešiama paprastomis Lamberto
     medžiagomis – spalva iš medžiagos (vidutinė tekstūros spalva), be šešėlių ir atspindžių. Tai 5–8 mažos programos vietoj ~50. */
  const DRAFT = new WeakMap(), DRAFT_AVG = new WeakMap();
  let draftCx = null;
  function draftAvg(map) { // vidutinė tekstūros spalva (sRGB → tiesinė); null – paveikslo dar nėra
    if (DRAFT_AVG.has(map)) return DRAFT_AVG.get(map);
    const im = map.image; let c = null;
    if (!im || im.data || !(im.width > 0) || (im.tagName === 'IMG' && !im.complete)) return null;
    try {
      if (!draftCx) draftCx = makeCanvas(4).getContext('2d', PBR_2D);
      draftCx.clearRect(0, 0, 4, 4); draftCx.drawImage(im, 0, 0, 4, 4);
      const d = draftCx.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0, a = 0;
      for (let i = 0; i < 64; i += 4) { const w = d[i + 3]; r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; a += w; }
      if (a > 0) c = new T.Color().setRGB(r / a / 255, g / a / 255, b / a / 255, T.SRGBColorSpace);
    } catch (e) { /* svetimas ar tuščias paveikslas – lieka medžiagos spalva */ }
    DRAFT_AVG.set(map, c); return c;
  }
  function draftMat(m) {
    let d = DRAFT.get(m);
    if (d !== undefined) return d;
    d = null;
    const vis = m.visible && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial);
    const glass = m.transmission > 0, op = glass ? 0.35 : m.transparent ? m.opacity : 1, cut = m.alphaTest > 0 && m.map;
    if (vis && op > 0.05 && m.colorWrite !== false && m.blending === T.NormalBlending && !(m.transparent && (m.map || m.alphaMap) && !cut)) {
      d = new T.MeshLambertMaterial({ side: m.side, transparent: op < 1, opacity: op, vertexColors: m.vertexColors, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
      if (m.color) d.color.copy(m.color);
      if (cut) { d.map = m.map; d.alphaTest = m.alphaTest; } else if (m.map) { const c = draftAvg(m.map); if (c) d.color.multiply(c); }
      if (m.clippingPlanes) d.clippingPlanes = m.clippingPlanes;
    }
    DRAFT.set(m, d); return d;
  }
  /** Nupiešia dabartinę sceną juodraščio medžiagomis tiesiai į ekraną; scena, šviesos ir atvaizduoklio būsena grąžinama. */
  function pbrDraft(v) {
    const r = v.renderer, back = [], sm = r.shadowMap, a0 = sm.autoUpdate, n0 = sm.needsUpdate, rt0 = r.getRenderTarget(), fog0 = v.scene.fog;
    const ts = pbrNow();
    v.scene.traverseVisible((o) => {
      if (o.isLight) { if ((o.isPointLight || o.isSpotLight)) back.push(o, 'visible', true); else if (o.castShadow) back.push(o, 'castShadow', true); return; } // aplinkos atspindžių (scene.environment) Lamberto medžiaga neturi – vietoj jų stipresnė dangaus šviesa
      if (!o.material || o === v.sky) return;
      const ms = o.material, one = Array.isArray(ms) ? ms : [ms];
      if (one.every((m) => PBR_WARM.has(m)) && !o.isMesh) return;
      const dm = o.isMesh ? one.map(draftMat) : [null];
      if (dm.every((d) => !d)) back.push(o, 'visible', true); else { back.push(o, 'material', ms); o._dm = Array.isArray(ms) ? dm.map((d) => d || DRAFT_NONE) : dm[0]; }
    });
    for (let i = 0; i < back.length; i += 3) back[i][back[i + 1]] = back[i + 1] === 'material' ? back[i]._dm : false;
    const loop0 = PBR_LOOP, h0 = v.hemi ? v.hemi.intensity : 0;
    if (v.hemi) v.hemi.intensity = h0 + 2.2;
    try {
      PBR_LOOP = true; sm.autoUpdate = false; sm.needsUpdate = false;
      if (v.sky) v.sky.position.copy(v.cam.position);
      r.setRenderTarget(null); r.render(v.scene, v.cam);
    } catch (e) { /* juodraštis neprivalomas – tikras kadras bus nupieštas paruošus medžiagas */ } finally {
      for (let i = 0; i < back.length; i += 3) { back[i][back[i + 1]] = back[i + 2]; delete back[i]._dm; }
      if (v.hemi) v.hemi.intensity = h0;
      PBR_LOOP = loop0; sm.autoUpdate = a0; sm.needsUpdate = n0; r.setRenderTarget(rt0); v.scene.fog = fog0;
    }
    v._draftAt = pbrNow(); v._draftCtx = v.ctx;
    pbrLog({ k: 'draft', ms: Math.round(pbrNow() - ts) });
  }
  const DRAFT_NONE = new T.MeshBasicMaterial({ visible: false });
  function pbrPrepare(v) {
    const r = v.renderer, props = r.properties;
    // e1230: ruošiama TOMIS PAČIOMIS sąlygomis, kuriomis bus piešiamas kadras: „Žema“ išjungia šešėlius ir taškines šviesas, kitos kokybės piešia
    // į tarpinį buferį. Anksčiau tai įvykdavo tik pirmame kadre – visos programos būdavo kompiliuojamos antrą kartą (34 → 68, + 4,5 s).
    if (v._prepScene) { try { v._prepScene(); } catch (e) { /* neprivaloma – kadras tai padarys pats */ } }
    const mainRT = () => { try { return v._mainRT ? v._mainRT() : null; } catch (e) { return null; } };
    const reps = [], seen = new Set();
    v.scene.traverse((o) => {
      const ms = o.material;
      if (!ms) return;
      const one = Array.isArray(ms) ? ms : [ms];
      const k = one.map((m) => m.uuid).join(',') + (o.isInstancedMesh ? 'i' : '') + (o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 's' : '');
      if (seen.has(k)) return;
      seen.add(k);
      if (one.every((m) => PBR_WARM.has(m))) return; // jau paruošta (ir GPU „apšildyta“) – taip pat ir nutraukto paruošimo likutis
      reps.push(o);
    });
    if (!reps.length) return;
    // paprastesnės medžiagos pirma – programinio GPU paruošimo darbai pasiskirsto po kelis žingsnius
    const cx = (o) => [].concat(o.material).reduce((a, m) => a + (m.map ? 1 : 0) + (m.normalMap ? 2 : 0) + (m.roughnessMap ? 1 : 0) + (m.transparent ? 1 : 0), 0);
    reps.sort((a, b) => cx(a) - cx(b));
    const tok = (v._pbrTok = (v._pbrTok || 0) + 1);
    const t0 = pbrNow();
    v._compiling = true;
    const finish = () => { if (v._pbrTok !== tok) return; if (par || (N.View3D && N.View3D.noWarm)) reps.forEach((o) => [].concat(o.material).forEach((m) => PBR_WARM.add(m))); v._compiling = false; v._draft = null; v.dirty = true; v.compileMs = pbrNow() - t0; pbrProgress(v, 1); };
    // daug naujų medžiagų (atidarytas namas, ne vienas pakeistas daiktas) – iškart juodraštis; kol ruošiama, juo rodomas ir kameros judėjimas (e-view.js _tick)
    v._draft = reps.length >= 8 && v.mode === 'orbit' ? () => pbrDraft(v) : null;
    if (v._draft) v._draft();
    const par = r.extensions && r.extensions.has && r.extensions.has('KHR_parallel_shader_compile'); // has() – be įspėjimo konsolėje
    if (par && r.compileAsync) {
      pbrProgress(v, 0);
      const rt0 = r.getRenderTarget(); r.setRenderTarget(mainRT());
      let pr; try { pr = r.compileAsync(v.scene, v.cam); } finally { r.setRenderTarget(rt0); }
      pr.then(finish, finish);
      setTimeout(finish, 15000);
      return;
    }
    const tmp = new T.Object3D();
    let i = 0;
    // 2 etapas – „apšilimas“: kiekvienas objektas nupiešiamas į 1 taško (scissor) sritį ir palaukiama GPU (readPixels),
    // nes programinis GPU (SwiftShader) tikrąjį šešėliuoklės kompiliavimą atlieka per pirmą piešimą – kitaip visa tai
    // susikauptų į vieną pirmą kadrą (kelios sekundės).
    const warm = new T.Scene();
    warm.matrixWorldAutoUpdate = true;
    const lights = [];
    let w = 0;
    const warmed = new Set();
    const px = new Uint8Array(4);
    // GPU laukiama be blokavimo: WebGL2 fenceSync + getSyncParameter (tikrinama kas 16 ms); WebGL1 – readPixels iš mažo buferio
    let syncRT = null;
    // Sinchronizuojama nuskaitant 1 tašką iš mažo atskiro buferio: tik taip programinis GPU (ANGLE/SwiftShader) iš tikrųjų
    // įvykdo (ir sukompiliuoja) šį piešimą dabar, šiame trumpame žingsnyje; „fence“ jo neprivertė – darbas susikaupdavo į pirmą kadrą.
    const gpuWait = (next) => {
      try {
        if (!syncRT) { syncRT = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }); r.setRenderTarget(syncRT); r.clear(); r.setRenderTarget(null); }
        const ts = pbrNow();
        r.readRenderTargetPixels(syncRT, 0, 0, 1, 1, px);
        if (pbrNow() - ts > 50) pbrLog({ k: 'sync', ms: Math.round(pbrNow() - ts), w });
      } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      setTimeout(next, 0);
    };
    // vienas objektas į 1 taško (scissor) sritį, be šešėlių žemėlapio atnaujinimo (jį nupieš galutinis kadras)
    const drawOne = (o, shadow) => {
      const sm = r.shadowMap, smNeeds = sm.needsUpdate, smAuto = sm.autoUpdate;
      const sc = new T.Vector4(), vp = new T.Vector4();
      r.getScissor(sc); r.getViewport(vp);
      const scT = r.getScissorTest(), fc = o.frustumCulled, rt0 = r.getRenderTarget();
      try {
        r.setRenderTarget(mainRT());
        warm.fog = v.scene.fog; warm.environment = v.scene.environment; warm.background = null;
        r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
        o.frustumCulled = false;
        warm.children = lights.concat([o]);
        sm.autoUpdate = false; sm.needsUpdate = shadow !== false; // šešėlių pasas tik šiam objektui – jo „gylio“ šešėliuoklė irgi paruošiama
        PBR_LOOP = true; // ne eksportas – tekstūrų neužbaiginėti
        r.render(warm, v.cam);
      } finally {
        PBR_LOOP = false; o.frustumCulled = fc; warm.children = []; r.setRenderTarget(rt0);
        r.setScissorTest(scT); r.setScissor(sc); r.setViewport(vp);
        sm.autoUpdate = smAuto; sm.needsUpdate = smNeeds;
      }
    };
    const warmStep = () => {
      if (v._pbrTok !== tok) return;
      // kol kuriamas vaizdas (spindulių sekimas, nuotrauka, video) – palaukti: medžiagos tuo metu laikinai pakeistos
      // (pvz. stiklas su „transmission“ rastrui nesikompiliuoja), be to, neatimame procesoriaus laiko (C1)
      if (v._busy) { setTimeout(warmStep, 250); return; }
      if (w >= reps.length) { if (syncRT) syncRT.dispose(); r.shadowMap.needsUpdate = true; return finish(); }
      // ta pati programa ir ta pati piešimo būsena – GPU jau paruošta: pakanka vieno pavyzdžio (216 → ~40 žingsnių)
      let o = reps[w++];
      for (; o; o = w < reps.length ? reps[w++] : null) {
        const k = [].concat(o.material).map((m) => { const pr = props.get(m).currentProgram; return pr ? [pr.id, m.side, m.transparent, m.blending, m.depthWrite, m.depthTest, m.polygonOffset].join() : m.uuid; }).join('|') + (o.isInstancedMesh ? 'i' : o.isLine ? 'l' : o.isPoints ? 'p' : '') + (o.castShadow && r.shadowMap.enabled ? 's' : '') + Object.keys((o.geometry && o.geometry.attributes) || {}).join();
        if (!warmed.has(k)) { warmed.add(k); break; }
        [].concat(o.material).forEach((m) => PBR_WARM.add(m));
      }
      if (!o) return setTimeout(warmStep, 0);
      const ts = pbrNow();
      try { drawOne(o); [].concat(o.material).forEach((m) => PBR_WARM.add(m)); } catch (e) { w = reps.length; }
      const dt = pbrNow() - ts;
      if (dt > 50) pbrLog({ k: 'warm', ms: Math.round(dt), o: o.name || o.type });
      pbrProgress(v, 0.5 + (0.5 * w) / reps.length);
      gpuWait(warmStep);
    };
    // paskutinis žingsnis: visa scena su šešėlių žemėlapiu į 1 tašką – šešėlių šešėliuoklės ir viršūnių darbas atskirai nuo pirmo kadro
    const fullWarm = () => {
      if (v._pbrTok !== tok) return;
      if (v._busy) { setTimeout(fullWarm, 250); return; }
      const ts = pbrNow(), sc = new T.Vector4(), vp = new T.Vector4(), scT = r.getScissorTest(), rt0 = r.getRenderTarget();
      r.getScissor(sc); r.getViewport(vp);
      try {
        r.setRenderTarget(mainRT());
        r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
        r.shadowMap.needsUpdate = true;
        PBR_LOOP = true;
        r.render(v.scene, v.cam);
      } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ } finally { PBR_LOOP = false; r.setRenderTarget(rt0); r.setScissorTest(scT); r.setScissor(sc); r.setViewport(vp); }
      pbrLog({ k: 'full', ms: Math.round(pbrNow() - ts) });
      gpuWait(() => { r.shadowMap.needsUpdate = true; finish(); });
    };
    const startWarm = () => {
      v.scene.updateMatrixWorld();
      v.scene.traverse((o) => { if (o.isLight) lights.push(o); });
      if (r._pbrPrimed) return warmStep();
      // pradžia: paprasčiausias objektas – GPU paruošimas (kadro buferiai, JIT) neužsikrauna ant pirmos medžiagos
      r._pbrPrimed = true;
      const pm = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), new T.MeshBasicMaterial());
      try { drawOne(pm, false); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      gpuWait(() => {
        pm.material.dispose();
        pm.material = new T.MeshStandardMaterial();
        try { drawOne(pm, false); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
        gpuWait(() => { pm.geometry.dispose(); pm.material.dispose(); warmStep(); });
      });
    };
    const step = () => {
      if (v._pbrTok !== tok) return;
      const end = pbrNow() + 30;
      try {
        while (i < reps.length && pbrNow() < end) {
          const o = reps[i++], ts = pbrNow();
          tmp.children = [o];
          const rt0 = r.getRenderTarget(); r.setRenderTarget(mainRT());
          let cm; try { cm = r.compile(tmp, v.cam, v.scene); } finally { r.setRenderTarget(rt0); }
          cm.forEach((m) => { const pr = props.get(m).currentProgram; if (pr) pr.getUniforms(); });
          const dt = pbrNow() - ts;
          if (dt > 50) pbrLog({ k: 'compile', ms: Math.round(dt), o: o.name || o.type, m: [].concat(o.material).map((m) => m.type + (m.name ? ':' + m.name : '')).join(',') });
        }
      } catch (e) { i = reps.length; }
      tmp.children = [];
      if (i < reps.length) { pbrProgress(v, (0.5 * i) / reps.length); setTimeout(step, 0); } else if (N.View3D && N.View3D.noWarm) finish(); else startWarm();
    };
    pbrProgress(v, 0);
    setTimeout(step, 0);
  }
  function pbrProgress(v, x) {
    if (!v.el) return;
    let el = v._prepEl;
    if (x >= 1) { if (el) { el.remove(); v._prepEl = null; } return; }
    if (!el) {
      el = v._prepEl = document.createElement('div');
      el.className = 'v3prep';
      el.style.cssText = 'position:absolute;left:12px;bottom:12px;z-index:6;font:600 12px Inter,sans-serif;background:rgba(17,19,23,.72);color:#fff;border-radius:8px;padding:5px 9px;pointer-events:none';
      if (getComputedStyle(v.el).position === 'static') v.el.style.position = 'relative';
      v.el.appendChild(el);
    }
    const tr = N.t ? N.t('Ruošiamas 3D vaizdas…') : 'Ruošiamas 3D vaizdas…';
    el.textContent = tr + ' ' + Math.round(x * 100) + ' %';
  }
  function pbrField(mat, sp) {
    const key = mat.tex + '|' + tileKey(mat) + (mat.pat ? '|' + mat.pat + (mat.patN || mat.patL || '') + (mat.patW || '') : '') + (mat.joint ? '|j' + mat.joint : '') + (glossOf(mat) ? '|g' + glossOf(mat) : '') + ((mat.group === 'wall' || mat.group === 'ceil') && mat.tex === 'plaster' && !mat.pat && !matHook('scanOf', mat) ? '|sm' : '') + (mat.lay ? '|' + mat.lay : '') + pbrKeyExtra(mat);
    if (PBR_FIELDS.has(key)) return PBR_FIELDS.get(key);
    const S = sp.S, n = S * S;
    const spec = Object.assign({ seed: hashStr('pbr' + key) % 100000 }, sp);
    const fn = PBR_GEN[sp.gen](spec);
    const m = new Float32Array(n), k = new Float32Array(n), hs = new Float32Array(n), h = new Float32Array(n), ro = new Float32Array(n);
    const o = { m: 1, k: 0, hs: 0, h: 0, r: 0 };
    const mk = (c) => {
      const t = new T.CanvasTexture(c);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.colorSpace = T.NoColorSpace;
      t.anisotropy = 8;
      t.repeat.set(1 / sp.world, 1 / (sp.worldV || sp.world));
      return t;
    };
    const r0 = Math.round(Math.min(1, Math.max(0.03, sp.rough)) * 255);
    const f = { S, m, k, hs, normal: mk(pbrPlaceholder('rgb(128,128,255)')), rough: mk(pbrPlaceholder(`rgb(${r0},${r0},${r0})`)), world: sp.world, worldV: sp.worldV || sp.world, ready: false };
    let phase = 0, y = 0, nc, nctx, nimg, nd, rc, rctx, rimg, rd;
    const pxmm = (sp.world * 1000) / S;
    const kk = sp.depth / pxmm / 2;
    f.job = {
      step(end) {
        if (f.ready) return true;
        // 1) detalių laukas
        while (phase === 0 && y < S) {
          const v = (y + 0.5) / S;
          for (let x = 0; x < S; x++) {
            o.m = 1; o.k = 0; o.hs = 0; o.h = 0; o.r = 0;
            fn((x + 0.5) / S, v, o, S);
            const i = y * S + x;
            m[i] = o.m; k[i] = o.k; hs[i] = o.hs; h[i] = o.h; ro[i] = o.r;
          }
          y++;
          if (pbrNow() > end) return false;
        }
        if (phase === 0) {
          phase = 1; y = 0;
          nc = makeCanvas(S); nctx = nc.getContext('2d', PBR_2D); nimg = nctx.createImageData(S, S); nd = nimg.data;
          rc = makeCanvas(S); rctx = rc.getContext('2d', PBR_2D); rimg = rctx.createImageData(S, S); rd = rimg.data;
        }
        // 2) normalės (drobės y žemyn = tekstūros v žemyn) ir šiurkštumas
        while (y < S) {
          const yu = ((y - 1 + S) % S) * S, yd = ((y + 1) % S) * S, yr = y * S;
          for (let x = 0; x < S; x++) {
            const xl = (x - 1 + S) % S, xr = (x + 1) % S;
            const dx = (h[yr + xr] - h[yr + xl]) * kk;
            const dy = (h[yd + x] - h[yu + x]) * kk;
            const nx = -dx, ny = dy, inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
            const j = (yr + x) * 4;
            nd[j] = (nx * inv * 0.5 + 0.5) * 255; nd[j + 1] = (ny * inv * 0.5 + 0.5) * 255; nd[j + 2] = (inv * 0.5 + 0.5) * 255; nd[j + 3] = 255;
            const r = Math.min(1, Math.max(0.03, sp.rough + ro[yr + x])) * 255;
            rd[j] = r; rd[j + 1] = r; rd[j + 2] = r; rd[j + 3] = 255;
          }
          y++;
          if (y < S && pbrNow() > end) return false;
        }
        nctx.putImageData(nimg, 0, 0);
        rctx.putImageData(rimg, 0, 0);
        f.ready = true;
        pbrSwap(f.normal, nc);
        pbrSwap(f.rough, rc);
        return true;
      },
    };
    PBR_FIELDS.set(key, f);
    if (pbrLazy()) pbrQueue(f.job); else f.job.step(Infinity);
    return f;
  }
  function jointColor(mat) {
    if (mat.joint) return mat.joint; // APDAILA: pasirinkta siūlių spalva
    const col = mat.color || '#999999';
    switch (mat.look === 'metro' ? 'brick' : mat.tex) {
      case 'tile': case 'marble': {
        const [cr, cg, cb] = hexToRgb(col), sat = Math.max(cr, cg, cb) - Math.min(cr, cg, cb);
        if (sat > 45) return 'rgb(' + Math.round(cr * 0.25 + 226 * 0.75) + ',' + Math.round(cg * 0.25 + 223 * 0.75) + ',' + Math.round(cb * 0.25 + 216 * 0.75) + ')'; // spalvotos plytelės – šviesus glaistas (matoma siūlė)
        return lum(col) > 0.9 ? shade(col, -0.11) : lum(col) > 0.45 ? shade(col, -0.22) : shade(col, 0.38); // šviesioms plytelėms – šviesiai pilkas glaistas (ne „blokų“ siūlė)
      }
      case 'brick': return lum(col) > 0.6 ? shade(col, -0.2) : shade(col, 0.45);
      case 'block': return shade(col, -0.12);
      default: return shade(col, -0.35);
    }
  }
  function rgbOf(css) {
    if (css[0] === '#') return hexToRgb(css);
    const m = css.match(/\d+/g);
    return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  /** Grąžina {map, normalMap, roughnessMap} arba null (tada naudojama paprasta tekstūra). Tekstūros iš karto – su pakaitalu, žr. pbrField. */
  function pbrSet(mat) {
    if (N.View3D && N.View3D.noPBR) return null;
    if (mat.tex === 'fable') return pbrFable(mat);
    if (N.apMicroLegacy && isMicroLegacy(mat)) return pbrFable(Object.assign({}, mat, { fable: { r: 'mikrocementas-sen', c2: null, ro: 0.42, me: 0, la: 0, seed: hashStr('mc' + (mat.id || mat.color)) % 9000 + 1 } }));
    const sp = pbrSpec(mat);
    if (!sp) return null;
    const key = mat.tex + '|' + mat.color + '|' + tileKey(mat) + (mat.pat ? '|' + mat.pat + (mat.patN || mat.patL || '') + (mat.patW || '') : '') + (mat.joint ? '|j' + mat.joint : '') + (glossOf(mat) ? '|g' + glossOf(mat) : '') + ((mat.group === 'wall' || mat.group === 'ceil') && mat.tex === 'plaster' && !mat.pat && !matHook('scanOf', mat) ? '|sm' : '') + (mat.lay ? '|' + mat.lay : '') + pbrKeyExtra(mat);
    if (PBR_SETS.has(key)) return PBR_SETS.get(key);
    const f = pbrField(mat, sp);
    const map = new T.CanvasTexture(pbrPlaceholder(mat.color || '#999999'));
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    map.repeat.set(1 / f.world, 1 / f.worldV);
    const set = { map, normalMap: f.normal, roughnessMap: f.rough, mat, smooth: !!sp.smooth };
    PBR_SETS.set(key, set);
    const job = {
      done: false,
      step(end) {
        if (job.done) return true;
        if (!f.ready && !f.job.step(end)) return false;
        const S = f.S, c = makeCanvas(S), ctx = c.getContext('2d', PBR_2D), img = ctx.createImageData(S, S), d = img.data;
        const [br, bg, bb] = hexToRgb(mat.color || '#999999');
        const [jr, jg, jb] = rgbOf(jointColor(mat));
        for (let i = 0, n = S * S; i < n; i++) {
          const m = f.m[i], hs = f.hs[i], k = f.k[i];
          let r = br * m * (1 + hs * 0.05), g = bg * m * (1 + hs * 0.012), b = bb * m * (1 - hs * 0.07);
          if (k > 0) { const jm = 0.9 + 0.2 * (m - 1) + 0.1; r = r * (1 - k) + jr * jm * k; g = g * (1 - k) + jg * jm * k; b = b * (1 - k) + jb * jm * k; }
          const j = i * 4;
          d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        job.done = true;
        pbrSwap(map, c);
        return true;
      },
    };
    if (pbrLazy()) pbrQueue(job); else job.step(Infinity);
    return set;
  }
  /** FABLE „Viskas namuose“ paviršiai (mat.tex === 'fable', mat.fable = {r: raštas, c2, ro: šiurkštumas, me: metališkumas, la: lako blizgesys, seed}):
      spalvos tekstūra – FableTekstura.drobe (app/js/fable-tekstura.js, ≤ 512 px pagal kokybės lygį), normalės ir šiurkštumas – iš jos šviesumo (iškilumas pagal raštą). */
  /** Fototapetai (procedūriniai, be išorinių paveikslų): fb.r === 'mural', fb.m – scena. Drobė S × S = 3,0 m × 2,6 m, horizontaliai besiūlė (formos piešiamos ir ±W). */
  function fabMural(id, S, seed) {
    const c = makeCanvas(S), x = c.getContext('2d'), R = rng(seed * 977 + 5);
    const W = S, H = S, put = (fn) => { for (const dx of [-W, 0, W]) { x.save(); x.translate(dx, 0); fn(); x.restore(); } };
    const grad = (stops, y0 = 0, y1 = H) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, col]) => g.addColorStop(t, col)); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0); };
    const ridge = (base, amp, col, p1, p2, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 4) { const u = (i / W) * Math.PI * 2; x.lineTo(i, base - amp * (0.55 * Math.sin(u * p1 + ph) + 0.3 * Math.sin(u * p2 + ph * 2.3) + 0.15 * Math.sin(u * (p2 * 3) + ph * 0.7))); } x.lineTo(W, H); x.closePath(); x.fill(); };
    const SC = {
      kalnai() { grad([[0, '#9cc4e4'], [0.6, '#e9f0f4']]); ridge(H * 0.55, 90, '#b9c8d6', 2, 5, 0.4); ridge(H * 0.65, 80, '#8aa2b8', 3, 7, 1.7); ridge(H * 0.78, 60, '#4f6b6a', 2, 6, 2.9); ridge(H * 0.9, 40, '#2f4a43', 4, 9, 0.9); },
      saulelydis() { grad([[0, '#2b2f6b'], [0.45, '#e0627a'], [0.62, '#ffb35c'], [0.63, '#2a4d78'], [1, '#12284a']]); x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(W * 0.5, H * 0.58, 46, Math.PI, 0); x.fill(); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,200,120,' + (0.5 - i * 0.01) + ')'; x.fillRect(W * 0.5 - 40 + R() * 80 - i, H * 0.63 + i * 8, 80 - i, 2); } },
      miskas() { grad([[0, '#d6e6dc'], [1, '#f3f1e6']]); [['#a9c4b0', 0.55, 30, 11], ['#6f9c80', 0.7, 42, 9], ['#3f6e57', 0.85, 58, 7], ['#1f4a3a', 1.0, 76, 6]].forEach(([col, by, h, n]) => { for (let i = 0; i < n * 2; i++) { const px = (i / (n * 2)) * W + R() * 14, hh = h * (1.2 + R() * 0.7); put(() => { x.fillStyle = col; x.beginPath(); x.moveTo(px, H * by - hh); x.lineTo(px - hh * 0.32, H * by); x.lineTo(px + hh * 0.32, H * by); x.closePath(); x.fill(); }); } x.fillStyle = col; x.fillRect(0, H * by - 2, W, H); }); },
      tropikai() { grad([[0, '#0f4a3a'], [1, '#2f8a5a']]); for (let i = 0; i < 26; i++) { const px = R() * W, py = R() * H, a = R() * Math.PI, l = 70 + R() * 90, w = 22 + R() * 26, col = ['#1e7a4c', '#3fa56a', '#0d5a3a', '#6cc58a'][i % 4]; put(() => { x.translate(px, py); x.rotate(a); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, l, w, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(0,40,20,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); }); } },
      miestas() { grad([[0, '#1d2a4a'], [0.7, '#e08a6a'], [1, '#f2c18a']]); for (let k = 0; k < 3; k++) { const col = ['#46506e', '#2e3652', '#161b2e'][k]; let px = 0; while (px < W) { const bw = 26 + R() * 40, bh = 80 + k * 30 + R() * 150; put(() => { x.fillStyle = col; x.fillRect(px, H - bh, bw, bh); x.fillStyle = k === 2 ? '#ffd98a' : 'rgba(255,225,150,.5)'; for (let wy = H - bh + 8; wy < H - 8; wy += 14) for (let wx = px + 5; wx < px + bw - 5; wx += 10) if (R() < 0.45) x.fillRect(wx, wy, 4, 6); }); px += bw + 2; } } },
      zvaigzdes() { grad([[0, '#060a1c'], [1, '#1f2b5a']]); for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,240,' + (0.3 + R() * 0.7) + ')'; const r = R() < 0.1 ? 2 : 1; x.fillRect(R() * W, R() * H, r, r); } const g = x.createRadialGradient(W * 0.3, H * 0.4, 5, W * 0.3, H * 0.4, 200); g.addColorStop(0, 'rgba(160,120,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); put(() => { x.fillStyle = g; x.fillRect(0, 0, W, H); }); },
      akvarele() { x.fillStyle = '#f6efe6'; x.fillRect(0, 0, W, H); for (let i = 0; i < 18; i++) { const px = R() * W, py = R() * H, r = 50 + R() * 110, col = ['rgba(120,170,210,.35)', 'rgba(230,150,160,.35)', 'rgba(240,200,120,.35)', 'rgba(150,200,170,.35)'][i % 4]; put(() => { const g = x.createRadialGradient(px, py, 4, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }); } },
      geometrija() { x.fillStyle = '#f2ead8'; x.fillRect(0, 0, W, H); const cols = ['#d96b4a', '#2f5d6b', '#e8b64a', '#8aa88a']; for (let i = 0; i < 32; i++) { const px = R() * W, py = R() * H, s = 30 + R() * 50, col = cols[i % 4], t = i % 3; put(() => { x.fillStyle = col; x.beginPath(); if (t === 0) x.arc(px, py, s * 0.5, 0, Math.PI * 2); else if (t === 1) { x.moveTo(px, py - s * 0.6); x.lineTo(px - s * 0.55, py + s * 0.4); x.lineTo(px + s * 0.55, py + s * 0.4); x.closePath(); } else x.rect(px - s * 0.4, py - s * 0.4, s * 0.8, s * 0.8); x.fill(); }); } },
      pieva() { grad([[0, '#bfe0f2'], [0.5, '#e8f4e0'], [0.52, '#7fb35a'], [1, '#3f7a3a']]); for (let i = 0; i < 160; i++) { const px = R() * W, py = H * 0.55 + R() * H * 0.45, r = 3 + (py / H - 0.5) * 9, col = ['#ffffff', '#f6d44a', '#e86a8a', '#b58ae8'][i % 4]; put(() => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); }); } },
      marmuras() { x.fillStyle = '#eceae6'; x.fillRect(0, 0, W, H); for (let k = 0; k < 7; k++) { x.strokeStyle = 'rgba(' + (60 + k * 12) + ',' + (60 + k * 12) + ',' + (70 + k * 10) + ',' + (0.15 + R() * 0.25) + ')'; x.lineWidth = 1 + R() * 2.5; const ph = R() * 6, a = 8 + R() * 22; x.beginPath(); for (let i = 0; i <= W; i += 3) { const u = (i / W) * Math.PI * 2, y = H * (0.1 + 0.13 * k) + a * Math.sin(u * 2 + ph) + a * 0.6 * Math.sin(u * 5 + ph * 2) + H * 0.12 * Math.sin(u + ph * 0.5); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); } },
      bangos() { grad([[0, '#e8f3f6'], [1, '#bcdbe6']]); for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(' + (40 + k * 6) + ',' + (110 + k * 4) + ',' + (150 + k * 3) + ',.55)'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= W; i += 3) { const u = (i / W) * Math.PI * 2, y = H * (0.15 + k * 0.06) + 14 * Math.sin(u * 4 + k * 0.7) + 6 * Math.sin(u * 9 + k); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); } },
    };
    (SC[id] || SC.akvarele)();
    // pagražinimas (be išorinių paveikslų): švelnus suliejimas (nebelieka kietų vektorinių kraštų – laikoma besiūlė horizontaliai), vertikalus šviesos perėjimas, popieriaus / drobės grūdėtumas
    try {
      const t = makeCanvas(S), tx = t.getContext('2d');
      tx.filter = 'blur(' + Math.max(0.9, S / 360).toFixed(2) + 'px)'; for (const dx of [-W, 0, W]) tx.drawImage(c, dx, 0);
      x.clearRect(0, 0, W, H); x.drawImage(t, 0, 0);
      const gl = x.createLinearGradient(0, 0, 0, H); gl.addColorStop(0, 'rgba(10,14,24,.16)'); gl.addColorStop(0.35, 'rgba(255,250,236,.05)'); gl.addColorStop(1, 'rgba(20,16,10,.16)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
      const im = x.getImageData(0, 0, W, H), dd = im.data;
      for (let i = 0; i < W * H; i++) { const n = (ph2(i % W, (i / W) | 0, seed + 3) - 0.5) * 9 + (pn((i % W) / W * 200, ((i / W) | 0) / H * 200, 200, 200, seed + 4) - 0.5) * 7; dd[i * 4] += n; dd[i * 4 + 1] += n; dd[i * 4 + 2] += n; }
      x.putImageData(im, 0, 0);
    } catch (e) { /* be pagražinimo */ }
    return c;
  }
  const FAB_DEPTH = { plokste: 0.3, 'akmens-lukstas': 5, 'mikrocementas-sen': 0.35, mural: 0.05, lygus: 0.6, metalikas: 0.7, dribsniai: 0.3, teracas: 0.25, betonas: 0.6, mikrocementas: 0.35, kamstis: 0.8, guma: 0.5, tinkas: 0.5, kilimas: 0.9, lentos: 0.6, lentjuostes: 1.0, plytos: 2.0, kasetes: 3.0 }; // mm
  /** Akmens lukštas (ledgestone): eilės skirtingo aukščio akmenų, tankios tamsios siūlės, kiekvienas akmuo savo tono, nelygus paviršius (reljefas iš šviesumo). Besiūlė S × S, 1,2 × 1,2 m. */
  function fabStone(S, c1, c2, seed) {
    const c = makeCanvas(S), x = c.getContext('2d', PBR_2D), R = rng(seed * 733 + 11), [r1, g1, b1] = hexToRgb(c1), [r2, g2, b2] = rgbOf(c2 || shade(c1, -0.25));
    x.fillStyle = shade(c1, -0.55); x.fillRect(0, 0, S, S);
    const rows = 13 + Math.floor(R() * 3); let hs = []; let tot = 0; for (let i = 0; i < rows; i++) { const h = 0.7 + R() * 0.7; hs.push(h); tot += h; }
    let y = 0;
    for (let i = 0; i < rows; i++) {
      const h = (hs[i] / tot) * S, y0 = Math.round(y), y1 = Math.round(y + h); y += h;
      const n = 4 + Math.floor(R() * 4); const ls = []; let lt = 0; for (let k = 0; k < n; k++) { const l = 0.55 + R() * 0.9; ls.push(l); lt += l; }
      let xx = R() * S;
      for (let k = 0; k < n; k++) {
        const w = (ls[k] / lt) * S, xa = xx, xb = xx + w; xx = xb;
        const t = R(), sh = 0.82 + R() * 0.36, cr = (r1 + (r2 - r1) * t) * sh, cg = (g1 + (g2 - g1) * t) * sh, cb = (b1 + (b2 - b1) * t) * sh;
        for (const dx of [-S, 0, S]) {
          const X0 = xa + dx + 1.6, X1 = xb + dx - 1.6, Y0 = y0 + 1.6, Y1 = y1 - 1.6;
          if (X1 < 0 || X0 > S) continue;
          const gr = x.createLinearGradient(0, Y0, 0, Y1); gr.addColorStop(0, `rgb(${Math.min(255, cr * 1.12)},${Math.min(255, cg * 1.12)},${Math.min(255, cb * 1.12)})`); gr.addColorStop(0.5, `rgb(${cr},${cg},${cb})`); gr.addColorStop(1, `rgb(${cr * 0.8},${cg * 0.8},${cb * 0.8})`);
          x.fillStyle = gr; x.beginPath(); const rd = 3 + R() * 3; x.roundRect ? x.roundRect(X0, Y0, X1 - X0, Y1 - Y0, rd) : x.rect(X0, Y0, X1 - X0, Y1 - Y0); x.fill();
        }
      }
    }
    // paviršiaus grūdėtumas / dėmės
    const id = x.getImageData(0, 0, S, S), d = id.data;
    for (let i = 0; i < S * S; i++) { const xx2 = i % S, yy = (i / S) | 0, nn = (ph2(xx2, yy, seed) - 0.5) * 9 + (pn(xx2 / S * 40, yy / S * 40, 40, 40, seed + 4) - 0.5) * 34; d[i * 4] += nn; d[i * 4 + 1] += nn; d[i * 4 + 2] += nn; }
    x.putImageData(id, 0, 0);
    c.kartojimas_m = 1.2; c.kartojimas_v = 1.2;
    return c;
  }
  /** Mikrocementas: mentės brūkšniai (persidengiantys, skirtingų krypčių lopai), debesuotas tonas, smulkios poros, švelnus blizgesys – ne vienodai pilka dėmė. Besiūlė S × S, ~1,6 × 1,6 m. */
  function fabMicro(S, c1, c2, seed) {
    const c = makeCanvas(S), x = c.getContext('2d', PBR_2D), id = x.createImageData(S, S), d = id.data;
    const [r1, g1, b1] = hexToRgb(c1), [r2, g2, b2] = rgbOf(c2 || shade(c1, -0.18));
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
      const u = xx / S, v = yy / S;
      const cloud = pf(u, v, 2, 2, 4, seed), mid = pf(u, v, 7, 7, 3, seed + 1), pick = pf(u, v, 3, 3, 2, seed + 2);
      // mentės brūkšniai: du statmeni lopų rinkiniai (horizontalūs / vertikalūs), pasirenkami pagal lopą; ilgi ir plonai kintantys
      const sh = pn(u * 3, v * 46, 3, 46, seed + 5) * 0.6 + pn(u * 6, v * 90, 6, 90, seed + 6) * 0.4, sv = pn(u * 46, v * 3, 46, 3, seed + 7) * 0.6 + pn(u * 90, v * 6, 90, 6, seed + 8) * 0.4;
      const st = (pick > 0.5 ? sh : sv) - 0.5, st2 = (pick > 0.5 ? sv : sh) - 0.5;
      let m = 1 + (cloud - 0.5) * 0.16 + (mid - 0.5) * 0.06 + st * 0.055 + st2 * 0.018 + (ph2(xx, yy, seed) - 0.5) * 0.022;
      const pore = ph2(xx * 3 + 1, yy * 7 + 5, seed + 9) < 0.0018 ? 0.78 : 1; m *= pore;
      const t = Math.min(1, Math.max(0, (cloud - 0.35) * 2.2));
      const i = (yy * S + xx) * 4;
      d[i] = (r1 + (r2 - r1) * t) * m; d[i + 1] = (g1 + (g2 - g1) * t) * m; d[i + 2] = (b1 + (b2 - b1) * t) * m; d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0); c.kartojimas_m = 1.6; c.kartojimas_v = 1.6;
    return c;
  }
  const isMicroLegacy = (m) => m && !m.fable && (m.tex === 'concrete') && /micro|mikrocement/i.test(String(m.id || '') + ' ' + String(m.name || '')) && (m.group === 'floor' || m.group === 'wall');
  /** Šlapių patalpų sienų plokštės (PVC / kompozitas / HPL): didelės besiūlės plokštės 1,2 × 2,4 m su siaura siūle; marmuro gyslos arba skalūno sluoksniai. */
  function fabSlab(S, kind, c1, c2, seed) {
    const c = makeCanvas(S), x = c.getContext('2d', PBR_2D), id = x.createImageData(S, S), d = id.data;
    const [r1, g1, b1] = rgbOf(c1), [r2, g2, b2] = rgbOf(c2 || shade(c1, -0.3));
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
      const u = xx / S, v = yy / S, cl = pf(u, v, 2, 2, 4, seed), t = pf(u, v, 3, 3, 5, seed + 9) * 7;
      let k = 0, m = 1;
      if (kind === 'marmuras') {
        const vein = Math.pow(1 - Math.abs(Math.sin((u * 2 + v * 0.9) * Math.PI * 2 + t)), 12), vein2 = Math.pow(1 - Math.abs(Math.sin((u * 5 - v * 1.7) * Math.PI * 2 + t * 1.7)), 28);
        k = Math.min(1, vein * 0.8 + vein2 * 0.45); m = 1 + (cl - 0.5) * 0.06;
      } else { // skalūnas: horizontalūs sluoksniai (ištempti pagal v – plokštė 1,2 × 2,4 m, juostos išilgai)
        const ly = pn(u * 2, v * 38, 2, 38, seed + 3) * 0.6 + pn(u * 4, v * 90, 4, 90, seed + 4) * 0.4;
        const strata = Math.pow(1 - Math.abs(Math.sin(v * Math.PI * 2 * 22 + pf(u, v, 2, 3, 3, seed + 6) * 5)), 14);
        k = 0.4 + (ly - 0.5) * 0.9 + strata * 0.3 + (cl - 0.5) * 0.35; m = 1 + (ly - 0.5) * 0.1 + (ph2(xx, yy, seed) - 0.5) * 0.035;
      }
      const i = (yy * S + xx) * 4; k = Math.min(1, Math.max(0, k));
      d[i] = (r1 + (r2 - r1) * k) * m; d[i + 1] = (g1 + (g2 - g1) * k) * m; d[i + 2] = (b1 + (b2 - b1) * k) * m; d[i + 3] = 255;
      if (xx < 2) { d[i] *= 0.55; d[i + 1] *= 0.55; d[i + 2] *= 0.55; } // plokščių siūlė (kas 1,2 m)
    }
    x.putImageData(id, 0, 0); c.kartojimas_m = 1.2; c.kartojimas_v = 2.4;
    return c;
  }
  function pbrFable(mat) {
    const fb = mat.fable;
    if (!fb) return null;
    const rr = fb.r === 'akmens-lukstas' || mat.fam === 'fb-sienos-lankstus-akmuo' ? 'akmens-lukstas' : fb.r;
    const cap = pbrCap(), S0 = fb.r === 'metalikas' && cap >= 512 ? 1024 : Math.min(512, cap), key = 'fable|' + (mat.id || fb.r + mat.color) + '|' + S0;
    if (PBR_SETS.has(key)) return PBR_SETS.get(key);
    const mk = (css, srgb) => { const t = new T.CanvasTexture(pbrPlaceholder(css)); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; return t; };
    const r0 = Math.round(Math.min(1, Math.max(0.03, fb.ro == null ? 0.7 : fb.ro)) * 255);
    const set = { map: mk(mat.color || '#999999', true), normalMap: mk('rgb(128,128,255)', false), roughnessMap: mk(`rgb(${r0},${r0},${r0})`, false), mat, smooth: true };
    PBR_SETS.set(key, set);
    let tries = 0;
    const job = {
      done: false,
      step(end) {
        if (job.done) return true;
        if (!job.c) { // 1 žingsnis: spalvos raštas (iki ~120 ms) – po jo, jei laikas baigėsi, normalės skaičiuojamos kitame žingsnyje
          const FT = window.FableTekstura;
          if (!FT && fb.r !== 'mural') { if (++tries < 400) return false; job.done = true; return true; } // raštų biblioteka neįkelta – lieka vienspalvė
          if (fb.r === 'mural') { job.c = fabMural(fb.m, S0, fb.seed || 1); job.c.kartojimas_m = 3.0; job.c.kartojimas_v = 2.6; }
          else if (fb.r === 'plokste' && (fb.m === 'marmuras' || fb.m === 'skalunas')) job.c = fabSlab(S0, fb.m, mat.color || '#cccccc', fb.c2, fb.seed || 1);
          else if (fb.r === 'plokste') job.c = FT.drobe(fb.m || 'lygus', { spalva: mat.color, spalva2: fb.c2 || undefined }, S0, fb.seed || 1);
          else if (fb.r === 'mikrocementas' || fb.r === 'mikrocementas-sen') job.c = fabMicro(S0, mat.color || '#a9a7a2', fb.c2, fb.seed || 1);
          else if (fb.r === 'akmens-lukstas' || mat.fam === 'fb-sienos-lankstus-akmuo') job.c = fabStone(S0, mat.color || '#777777', fb.c2, fb.seed || 1);
          else job.c = FT.drobe(fb.r, { spalva: mat.color, spalva2: fb.c2 || undefined }, S0, fb.seed || 1);
          if (fb.r === 'dribsniai') { // mažiau kontrastingi dribsniai (iš toli nemirga): 45 % link pagrindo spalvos
            const cx = job.c.getContext('2d', PBR_2D), id = cx.getImageData(0, 0, job.c.width, job.c.height), d = id.data, b0 = hexToRgb(mat.color || '#888888');
            for (let i = 0; i < d.length; i += 4) { d[i] += (b0[0] - d[i]) * 0.45; d[i + 1] += (b0[1] - d[i + 1]) * 0.45; d[i + 2] += (b0[2] - d[i + 2]) * 0.45; }
            cx.putImageData(id, 0, 0);
          }
          if (end != null && end !== Infinity && pbrNow() > end) return false;
        }
        const c = job.c, S = c.width, kart = c.kartojimas_m || 1;
        const px = c.getContext('2d', PBR_2D).getImageData(0, 0, S, S).data;
        const h = new Float32Array(S * S);
        const gloss = (fb.la || 0) >= 0.5, fine = ['betonas', 'mikrocementas', 'mikrocementas-sen', 'teracas', 'tinkas'].includes(rr), sd = fb.seed || 1;
        for (let i = 0; i < S * S; i++) {
          let v = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
          const xx = i % S, yy = (i / S) | 0;
          if (gloss && (fb.r === 'lygus' || fb.r === 'metalikas')) v += (pf(xx / S, yy / S, 3, 3, 3, sd) - 0.5) * 1.4; // lengvas gylis: lako banguotumas atspindžiuose
          if (fine) v += (ph2(xx, yy, sd) - 0.5) * 0.1 + (pn(xx / S * 96, yy / S * 96, 96, 96, sd + 3) - 0.5) * 0.12; // smulkus grūdėtumas – stambiam planui
          h[i] = v;
        }
        const kk = (FAB_DEPTH[rr] || 0.4) / ((kart * 1000) / S) / 2 * 3; // jautrumas: šviesumo skirtumas 0–1 → iškilumas
        const nc = makeCanvas(S), nctx = nc.getContext('2d', PBR_2D), nimg = nctx.createImageData(S, S), nd = nimg.data;
        const rc = makeCanvas(S), rctx = rc.getContext('2d', PBR_2D), rimg = rctx.createImageData(S, S), rd = rimg.data;
        const base = Math.min(1, Math.max(0.03, (fb.ro == null ? 0.7 : fb.ro) * (1 - 0.35 * (fb.la || 0))));
        for (let y = 0; y < S; y++) {
          const yu = ((y - 1 + S) % S) * S, yd = ((y + 1) % S) * S, yr = y * S;
          for (let x = 0; x < S; x++) {
            const xl = (x - 1 + S) % S, xr = (x + 1) % S, i = yr + x;
            const dx = (h[yr + xr] - h[yr + xl]) * kk, dy = (h[yd + x] - h[yu + x]) * kk, inv = 1 / Math.sqrt(dx * dx + dy * dy + 1), j = i * 4;
            nd[j] = (-dx * inv * 0.5 + 0.5) * 255; nd[j + 1] = (dy * inv * 0.5 + 0.5) * 255; nd[j + 2] = (inv * 0.5 + 0.5) * 255; nd[j + 3] = 255;
            const r = Math.min(1, Math.max(0.03, base + (0.5 - h[i]) * ((fb.la || 0) >= 0.8 ? 0.04 : 0.14))) * 255; // tamsesnės įdubos / siūlės šiurkštesnės
            rd[j] = rd[j + 1] = rd[j + 2] = r; rd[j + 3] = 255;
          }
        }
        nctx.putImageData(nimg, 0, 0); rctx.putImageData(rimg, 0, 0);
        const kv = c.kartojimas_v || kart, kr = rr === 'dribsniai' ? 0.28 : rr === 'metalikas' ? 0.7 : rr === 'betonas' || rr === 'mikrocementas' || rr === 'mikrocementas-sen' ? 0.7 : 1; // dribsniai – smulkesni (mažas mastelis)
        for (const t of [set.map, set.normalMap, set.roughnessMap]) t.repeat.set(1 / (kart * kr), 1 / (kv * kr));
        job.done = true;
        pbrSwap(set.map, c); pbrSwap(set.normalMap, nc); pbrSwap(set.roughnessMap, rc);
        return true;
      },
    };
    if (pbrLazy()) pbrQueue(job); else job.step(Infinity);
    return set;
  }
  /** Žolė: didelio mastelio dėmės be pasikartojančio raštelio (ta pati tekstūra, dvigubai atrinkta kitu masteliu). */
  function pbrGrassMacro(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec3 gm1 = texture2D(map, vMapUv * 0.093 + vec2(0.31, 0.17)).rgb;
          vec3 gm2 = texture2D(map, vMapUv * 0.027 + vec2(0.71, 0.43)).rgb;
          float gv = (gm1.g - gm2.g) / max(0.02, gm2.g);
          diffuseColor.rgb *= 1.0 + clamp(gv, -0.5, 0.5) * 0.55;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.06, 0.62), smoothstep(0.03, 0.12, (gm2.g - gm1.g) / max(0.02, gm2.g)) * 0.22);
        #endif`);
    };
    mat.customProgramCacheKey = () => 'grassMacro';
  }
  /** Stiklas su Frenelio atspindžiu: dangus atsispindi stipriau žiūrint įstrižai, pro stiklą matosi vidus.
      Spalva = atspindys + praleista šviesa · (1 − α); maišymas ONE / ONE_MINUS_SRC_ALPHA. */
  /** Oro sąlygų bendri uniformai (parts3d/apdaila-3d5.js): šerkšnas ant stiklo kraštų. */
  const AP_WX = (N.apWx = N.apWx || { frost: { value: 0 }, light: { value: 0.8 }, rain: { value: 0 } });
  if (!AP_WX.rain) AP_WX.rain = { value: 0 };
  function pbrGlass(mat) {
    mat.color.set('#1e262c');
    mat.metalness = 0;
    mat.roughness = 0.03;
    mat.envMapIntensity = 1.25;
    mat.blending = T.CustomBlending;
    mat.blendSrc = T.OneFactor;
    mat.blendDst = T.OneMinusSrcAlphaFactor;
    mat.blendEquation = T.AddEquation;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.apFrost = AP_WX.frost; sh.uniforms.apFrostL = AP_WX.light;
      sh.uniforms.apDropK = mat.userData.apDropK || AP_WX.rain;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vApGU; varying vec3 vApGP; varying vec3 vApGN;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vApGU = uv; vApGP = (modelMatrix * vec4(transformed, 1.0)).xyz; vApGN = normalize(mat3(modelMatrix) * normal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vApGU; varying vec3 vApGP; varying vec3 vApGN; uniform float apFrost; uniform float apFrostL; uniform float apDropK;\n'
        + 'float apH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n'
        + 'float apN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(apH(i), apH(i + vec2(1.0, 0.0)), f.x), mix(apH(i + vec2(0.0, 1.0)), apH(i + vec2(1.0, 1.0)), f.x), f.y); }\n'
        + 'vec3 apDrops(vec2 q, float k) { // x – lašo šerdis, y – kraštas (blyksnis), z – dulkė / rūkas; q – metrai\n'
        + '  float core = 0.0, rim = 0.0, mist = 0.0;\n'
        + '  for (int L = 0; L < 2; L++) {\n'
        + '    float cell = L == 0 ? 0.062 : 0.021; vec2 g = q / cell; vec2 id = floor(g), f = fract(g);\n'
        + '    float on = step(L == 0 ? 0.55 : 0.5, apH(id + float(L) * 17.0)) * k;\n'
        + '    vec2 c = vec2(0.28 + 0.44 * apH(id + 7.3), 0.28 + 0.44 * apH(id + 3.1));\n'
        + '    float rad = (L == 0 ? 0.13 : 0.1) + 0.2 * apH(id + 11.7);\n'
        + '    vec2 e = (f - c); e.y *= 0.8 + 0.5 * apH(id + 1.7); float d = length(e);\n'
        + '    float m = on * (1.0 - smoothstep(rad * 0.82, rad, d));\n'
        + '    float r = on * smoothstep(rad * 0.35, rad * 0.95, d) * (1.0 - smoothstep(rad * 0.95, rad * 1.02, d));\n'
        + '    if (L == 0) { core = m; rim = r * (0.6 + 0.4 * smoothstep(0.0, 0.8, e.y / rad * -1.0 + 0.5)); } else { mist = max(mist, m * 0.7); }\n'
        + '  }\n'
        + '  float st = smoothstep(0.80, 0.86, apN(vec2(q.x * 46.0, q.y * 2.4 + apH(floor(vec2(q.x * 46.0, 0.0))) * 9.0))) * 0.5 * k; // vertikalūs nuvarvėjimai\n'
        + '  return vec3(max(core, st * 0.6), rim, mist + st * 0.3);\n'
        + '}')
      .replace('#include <opaque_fragment>', `
        float gNV = abs(dot(normalize(normal), normalize(vViewPosition)));
        float gF = 0.04 + 0.96 * pow(1.0 - gNV, 5.0);
        float gA = clamp(1.0 - (1.0 - gF) * 0.8, 0.0, 1.0) * clamp(opacity / 0.28, 0.0, 3.0);
        // ŠERKŠNAS: ledo sluoksnis stiklo kraštuose (atstumas iki krašto metrais – iš uv ir pasaulio koordinačių išvestinių), nelygus kraštas, kristalų struktūra
        float apFm = 0.0;
        if (apFrost > 0.01) {
          vec3 Px = dFdx(vApGP), Py = dFdy(vApGP); vec2 ux = dFdx(vApGU), uy = dFdy(vApGU);
          float det = ux.x * uy.y - uy.x * ux.y;
          if (abs(det) > 1e-10) {
            vec3 Pu = (uy.y * Px - ux.y * Py) / det, Pv = (-uy.x * Px + ux.x * Py) / det;
            vec2 sz = vec2(length(Pu), length(Pv));
            vec2 e = min(vApGU, 1.0 - vApGU) * sz;
            float dm = min(e.x, e.y);
            vec2 q = vApGU * sz;
            float nz = apN(q * 14.0) * 0.5 + apN(q * 38.0) * 0.3 + apN(q * 90.0) * 0.2;
            float w = 0.03 + 0.07 * apFrost;
            apFm = (1.0 - smoothstep(0.0, w, dm + (nz - 0.5) * w * 1.1)) * smoothstep(0.0, 0.5, apFrost);
            float cr = apN(vec2(q.x * 60.0 + q.y * 25.0, q.y * 60.0 - q.x * 20.0));
            vec3 fc = mix(vec3(0.70, 0.80, 0.90), vec3(0.97, 0.99, 1.0), cr * 0.8 + nz * 0.2) * (0.3 + 0.7 * apFrostL);
            outgoingLight = mix(outgoingLight, fc, apFm * 0.9);
            gA = mix(gA, 0.93, apFm);
          }
        }
        if (apDropK > 0.01) { // LAŠAI (dušas / lietus): lašų šerdis šiek tiek matinė ir šviesi, kraštas – ryškus blyksnis, smulkus rūkas
          vec3 wn = normalize(vApGN); vec2 tq = vec2(dot(vApGP.xz, vec2(-wn.z, wn.x)), vApGP.y);
          vec3 dp = apDrops(tq, apDropK);
          outgoingLight += vec3(0.55, 0.6, 0.65) * dp.y * 1.1 + vec3(0.12, 0.14, 0.16) * dp.x + vec3(0.1) * dp.z;
          gA = max(gA, clamp(dp.x * 0.42 + dp.y * 0.85 + dp.z * 0.12, 0.0, 0.92));
        }
        gl_FragColor = vec4(outgoingLight, clamp(gA, 0.0, 1.0));`);
    };
    mat.customProgramCacheKey = () => 'fresnelGlass3';
  }
  /** Šlapias stiklas (dušo sienelės): tas pats Frenelio stiklas, bet nuolat su lašais ir nuvarvėjimais. */
  let WET_GLASS = null;
  N.apWetGlass = () => {
    if (WET_GLASS) return WET_GLASS;
    const g = new T.MeshStandardMaterial({ color: '#cfe4f2', roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 1.6 });
    g.userData.apDropK = { value: 1 }; g.userData.cached = true; g.userData.apWetGlass = true;
    pbrGlass(g);
    return (WET_GLASS = g);
  };
  N.pbrSet = pbrSet;
  /** Blizgūs FABLE paviršiai (epoksidas, lakuotas betonas, teracas, įtempiamos lubos): MeshPhysicalMaterial su skaidriu laku (clearcoat) – aplinkos atspindžiai
      (scene.environment / atspindžių zondas); metalizuotos – perlamutrinis atspalvis, kintantis pagal žiūrėjimo kampą (iridescence). */
  /** Planarinio atspindžio bendri uniformai (parts3d/apdaila-3d4.js piešia atspindžio tekstūrą): epoksidinės grindys atspindi langus, šviestuvus, baldus. */
  const AP_REFL = (N.apRefl = N.apRefl || { tex: { value: null }, dbg: { value: 0 }, dep: { value: null }, e10: { value: 0 }, e14: { value: 0 }, mat: { value: new T.Matrix4() }, on: { value: 0 }, y: { value: 0 }, str: { value: 1 } });
  function apMirrorShader(ph) {
    const repU = { value: 1 }; ph.userData.apRepU = repU;
    ph.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { apRT: AP_REFL.tex, apRM: AP_REFL.mat, apOn: AP_REFL.on, apY: AP_REFL.y, apStr: AP_REFL.str, apRep: repU, apRD: AP_REFL.dep, apE10: AP_REFL.e10, apE14: AP_REFL.e14, apDbg: AP_REFL.dbg });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vApR; varying vec3 vApW; uniform mat4 apRM;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 apWp = modelMatrix * vec4(transformed, 1.0); vApW = apWp.xyz; vApR = apRM * apWp;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vApR; varying vec3 vApW; uniform sampler2D apRT; uniform float apOn; uniform float apY; uniform float apStr; uniform float apRep; uniform sampler2D apRD; uniform float apE10; uniform float apE14; uniform float apDbg;')
        // gylis: spalvos sluoksnis „po“ skaidriu laku (1,6 cm) – paralaksas pagal žiūrėjimo kryptį (metalizuotam)
        .replace('#include <map_fragment>', ph.userData.apDepth ? `#ifdef USE_MAP
          vec3 apV = normalize(cameraPosition - vApW);
          vec2 apUv = vMapUv - (apV.xz / max(apV.y, 0.2)) * ${ph.userData.apDepth.toFixed(4)} * apRep;
          vec4 sampledDiffuseColor = texture2D(map, apUv);
          diffuseColor *= sampledDiffuseColor;
        #endif` : '#include <map_fragment>')
        .replace('#include <opaque_fragment>', `
        #define APK ${(ph.userData.apK || 1).toFixed(2)}
        #define APR ${(ph.userData.apR || 2.5).toFixed(2)}
        if (apOn > 0.5 && abs(vApW.y - apY) < 0.06) {
          float apNV = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          vec2 apUV = vApR.xy / vApR.w + normal.xy * 0.03 * (1.0 - 0.5 * apNV);
          float apDc = length(vViewPosition);                                 // atstumas nuo akies iki grindų taško, m
          float apHit = apDc;
          float apLod = clamp(1.3 + apDc * 0.32 + roughnessFactor * 10.0, 0.0, 6.0); // toliau – labiau suliejas (epoksidas ne veidrodis); lygus, be staigių ribų
          vec3 apRC = textureLod(apRT, apUV, apLod).rgb;
          float apF = 0.36 + 0.64 * pow(1.0 - apNV, 3.0);
          float apFade = exp(-apDc * 0.11);                                  // silpnėjimas su atstumu                                 // silpnėjimas su atstumu
          vec2 apE = smoothstep(vec2(0.0), vec2(0.07), apUV) * smoothstep(vec2(0.0), vec2(0.07), 1.0 - apUV); // be staigios ribos
          float apK = clamp(apF * apStr * APK * apFade * apE.x * apE.y * (1.0 - roughnessFactor * APR), 0.0, 0.92);
          outgoingLight = mix(outgoingLight, apRC, apK);
          if (apDbg > 0.5) outgoingLight = vec3(clamp(apHit * 0.2, 0.0, 1.0), apLod / 6.0, apK);
        }
        #include <opaque_fragment>`);
    };
    ph.onBeforeCompile.apMirror = true;
    const apKey = 'apMirror' + (ph.userData.apK || 1) + '|' + (ph.userData.apR || 2.5) + '|' + (ph.userData.apDepth || 0); ph.customProgramCacheKey = () => apKey;
  }
  N.apMirrorShader = apMirrorShader;
  const FAB_PHYS = new Map();
  function fabPhysical(mat, fb) {
    if (mat.userData.apPhysical) return mat;
    let ph = FAB_PHYS.get(mat);
    if (ph) return ph;
    const la = fb.la || 0, metallic = fb.r === 'metalikas';
    if ((la < 0.3 && !metallic) || N.PBR_MAXS === 256) return mat; // Žema kokybė – paprasta medžiaga (FPS)
    ph = new T.MeshPhysicalMaterial({ color: mat.color.clone(), map: mat.map, normalMap: mat.normalMap, roughnessMap: mat.roughnessMap, roughness: mat.roughness, metalness: mat.metalness, envMapIntensity: 1.05, side: mat.side });
    if (mat.emissiveMap) { ph.emissive = mat.emissive.clone(); ph.emissiveMap = mat.emissiveMap; ph.emissiveIntensity = mat.emissiveIntensity; }
    if (fb.rough != null && !mat.roughnessMap) ph.roughness = fb.rough;
    ph.clearcoat = Math.min(1, la + (metallic ? 0.3 : 0)); ph.clearcoatRoughness = fb.cr != null ? fb.cr : Math.max(0.02, 0.25 - 0.23 * la);
    if (fb.cr != null && mat.roughnessMap && ['tile', 'walltile', 'marble', 'parquet', 'polbeton'].includes(fb.r)) { ph.clearcoatRoughnessMap = mat.roughnessMap; ph.clearcoatRoughness = 0.6; } // glazūra / lakas – tik ant plytelės; siūlė lieka matinė
    if (metallic) { ph.iridescence = 0.75; ph.iridescenceIOR = 1.55; ph.iridescenceThicknessRange = [160, 460]; ph.sheen = 0.3; ph.sheenColor = new T.Color('#dfe6ff'); ph.sheenRoughness = 0.4; }
    ph.userData = { cached: true, apFab: true, apPhysical: true, apCeil: mat.userData.apCeil };
    ph.name = mat.name;
    if (fb.K != null ? fb.K > 0 : (la >= 0.8 && fb.g === 'floor' && fb.r !== 'mural')) { ph.userData.apMirror = true; if (metallic) ph.userData.apDepth = 0.016; ph.userData.apK = fb.K != null ? fb.K : metallic ? 0.5 : fb.r === 'dribsniai' ? 0.8 : 1; ph.userData.apR = fb.R || 2.5; apMirrorShader(ph); }
    FAB_PHYS.set(mat, ph);
    return ph;
  }
  // FABLE paviršių metališkumas ir blizgių dangų aplinkos atspindys (a-core.js matOf nežino mat.fable)
  if (typeof matOf === 'function') {
    const matOf0 = matOf;
    matOf = function (m) {
      const mat = matOf0.apply(this, arguments), mm = typeof m === 'string' ? N.MAT[m] : m;
      // senos epoksidinės grindys (fl-epoxy-*, be FABLE aprašo) – blizgios (lakuotas paviršius), kaip FABLE epoksidas (BAIGTA 32 E1)
      if (mm && !mm.fable && mm.group === 'floor' && /epox|epoks/i.test(mm.id || '') && mat && !mat.userData.pEpox && N.PBR_MAXS !== 256) { mat.userData.pEpox = true; mat.roughness = 0.22; mat.roughnessMap = null; mat.envMapIntensity = Math.max(mat.envMapIntensity || 1, 1.2); mat.needsUpdate = true; }
      if (mm && mat && mat.userData && mat.userData.apWet === undefined) mat.userData.apWet = N.apWetClass ? N.apWetClass(mm) : null; // drėgmė (lietus): lauko dangos / stogas / fasadas
      if (mm && mm.fable && mat && !mat.userData.apFab) { mat.userData.apFab = true; mat.metalness = mm.fable.me || 0; if ((mm.fable.la || 0) > 0.7) mat.envMapIntensity = 1.4; }
      // lubos (žiūrimos iš apačios) gauna tik pusrutulio „žemės“ (rudą) šviesą – nedidelis savaiminis švytėjimas = jų pačių spalva / tekstūra, kad baltos lubos neatrodytų rudos
      if (mm && mm.group === 'ceil' && mat && !mat.userData.apCeil && !mat.userData.apFab0) {
        mat.userData.apCeil = true;
        if (mat.map && !mat.emissiveMap && (mat.side === T.BackSide || mat.side === T.DoubleSide)) { mat.emissive = new T.Color('#ffffff'); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.16; }
      }
      if (mm && mm.fable && mat && mm.fable.r !== 'mural') return fabPhysical(mat, Object.assign({ g: mm.group }, mm.fable));
      if (mm && !mm.fable && mat && !mat.userData.apFab && !mat.userData.apPhysical) { const fg = floorGloss(mm); if (fg && fg.la) { return fabPhysical(mat, { g: mm.group, rough: fg.rough, la: fg.la, K: fg.K, R: fg.R, cr: fg.cr, r: fg.kind }); } }
      return mat;
    };
  }
  /* Kokybės lygiai (e3-grafika.js _applyLevel): Žema – procedūrinės tekstūros ≤ 256 px, Vidutinė / Aukšta – ≤ 512 px (mipmaps + anizotropija 8 visada).
     Lygis nustatomas prieš kuriant medžiagas (pradinis lygis parenkamas prieš pirmą sceną); jau sugeneruotos tekstūros nekeičiamos. */
  window.addEventListener('load', () => {
    const P = N.View3D && N.View3D.prototype;
    if (!P || typeof P._applyLevel !== 'function' || P._apPbrWrapped) return;
    const o = P._applyLevel;
    P._apPbrWrapped = true;
    P._applyLevel = function (lv) { N.PBR_MAXS = lv === 'low' ? 256 : 512; return o.apply(this, arguments); };
  });
