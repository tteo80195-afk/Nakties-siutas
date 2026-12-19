/* Namo konfigūratorius — GRK-09: sklypo planas leidimui iš kadastro (NTR) plano PDF ar nuotraukos.
   Vedlys skiltyje „Išorė ir aplinka“:
     1) kadastro plano PDF ar nuotrauka įkeliama kaip fonas (tie patys app.traceImage / tracePDF);
     2) spustelėjus sklypo viduje riba atsekama pusiau automatiškai: užliejimas iki tamsių ar raudonų linijų → išorinis kontūras →
        Douglas–Peucker → kiekvienai kraštinei tiesė mažiausiųjų kvadratų metodu, perkelta į linijos vidurį (tamsumo svorio centras) →
        kampai – gretimų tiesių sankirtos (subpikselinis tikslumas);
     3) mastelis 2 taškais (įprastas „calib“ įrankis; taškai prisitraukia prie atsektų kampų);
     4) LKS-94 koordinatės (neprivaloma) turi pirmumą: riba imama iš jų, atsekta riba tik palyginama (nuokrypis cm), fonas pritaikomas prie jų;
     5) atstumai nuo namo iki kiekvienos ribos (N.siteEdgeDims) tikrinami pagal normų taisyklę „boundary“ (STR 2.02.12:2026 10 p.);
     6) lapas „Sklypo planas M 1:500“ (PDF ir DXF) – sklypo-lapas.js.
   API: N.NTR.trace(imageData, x, y) – grynas atpažinimas (testams); N.siteEdgeDims(p). */
(function () {
  const N = window.N, G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const f2 = (v) => N.fmtN(v, 2);

  /* ================= 1. Vaizdo analizė (be DOM) ================= */
  /** Tamsumas (0–255) ir vietinis popieriaus šviesumas → rašalo kaukė. Nuotraukoms su netolygiu apšvietimu – pagal 32 px blokų foną. */
  function inkMap(img) {
    const W = img.width, H = img.height, d = img.data, n = W * H;
    const L = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const r = d[j], g = d[j + 1], b = d[j + 2];
      let l = 0.299 * r + 0.587 * g + 0.114 * b;
      if (r - Math.max(g, b) > 50) l = Math.min(l, 255 - (r - Math.max(g, b)) * 1.6); // raudona riba – kaip tamsi linija
      L[i] = l;
    }
    const B = 32, bw = Math.ceil(W / B), bh = Math.ceil(H / B), bm = new Float32Array(bw * bh);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      let m = 0;
      for (let y = by * B; y < Math.min(H, by * B + B); y += 2) for (let x = bx * B; x < Math.min(W, bx * B + B); x += 2) { const v = L[y * W + x]; if (v > m) m = v; }
      bm[by * bw + bx] = m;
    }
    const bg = new Float32Array(bw * bh); // 3×3 blokų maksimumas – storos linijos neužgožia popieriaus
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = bx + dx, y = by + dy; if (x >= 0 && y >= 0 && x < bw && y < bh) m = Math.max(m, bm[y * bw + x]); }
      bg[by * bw + bx] = m;
    }
    const dark = new Float32Array(n), ink = new Uint8Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, p = bg[((y / B) | 0) * bw + ((x / B) | 0)];
      const dk = Math.max(0, p - L[i]);
      dark[i] = dk;
      ink[i] = dk > Math.max(45, p * 0.3) ? 1 : 0;
    }
    return { W, H, dark, ink };
  }
  function dilate(m, W, H) {
    const o = new Uint8Array(m.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!m[y * W + x]) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) o[Y * W + X] = 1; }
    }
    return o;
  }
  /** Užliejimas per ne rašalo pikselius. Grąžina sritį arba null, jei ištekėjo pro vaizdo kraštą (riba neuždara). */
  function flood(block, W, H, sx, sy) {
    const reg = new Uint8Array(W * H), st = [sx + sy * W];
    reg[st[0]] = 1;
    let n = 0, leak = false;
    while (st.length) {
      const i = st.pop(); n++;
      const x = i % W, y = (i / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { leak = true; break; }
      for (const j of [i - 1, i + 1, i - W, i + W]) if (!reg[j] && !block[j]) { reg[j] = 1; st.push(j); }
    }
    return leak ? null : { reg, n };
  }
  /** Išorinis srities kontūras (Moore kaimynų sekimas), pikselių centrai. */
  function contour(reg, W, H) {
    let s = -1;
    for (let i = 0; i < reg.length; i++) if (reg[i]) { s = i; break; }
    if (s < 0) return [];
    const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && reg[y * W + x];
    let x = s % W, y = (s / W) | 0, dir = 0, second = null;
    const out = [[x + 0.5, y + 0.5]], x0 = x, y0 = y;
    for (let guard = Math.min(4 * reg.length, 4e6); guard > 0; guard--) {
      let d = -1;
      for (let k = 0; k < 8; k++) { const dd = (dir + 6 + k) % 8; if (at(x + D[dd][0], y + D[dd][1])) { d = dd; break; } }
      if (d < 0) break; // pavienis pikselis
      const nx = x + D[d][0], ny = y + D[d][1];
      if (x === x0 && y === y0 && second && nx === second[0] && ny === second[1]) break; // grįžta tuo pačiu keliu – kontūras uždaras
      if (!second) second = [nx, ny];
      x = nx; y = ny; dir = d;
      out.push([x + 0.5, y + 0.5]);
    }
    if (out.length > 1 && out[out.length - 1][0] === out[0][0] && out[out.length - 1][1] === out[0][1]) out.pop();
    return out;
  }
  function dp(pts, eps) {
    if (pts.length < 3) return pts.map((_, i) => i);
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, b] = st.pop();
      let md = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = G.lineDist(pts[a], pts[b], pts[i]); if (d > md) { md = d; mi = i; } }
      if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    const r = []; keep.forEach((k, i) => k && r.push(i));
    return r;
  }
  /** Tiesė per taškus (pagrindinė kryptis), atmetant nutolusius > tol px (2 kartai). */
  function fitLine(P, tol) {
    let pts = P;
    let L = null;
    for (let it = 0; it < 3 && pts.length >= 2; it++) {
      let mx = 0, my = 0; pts.forEach((q) => { mx += q[0]; my += q[1]; }); mx /= pts.length; my /= pts.length;
      let sxx = 0, syy = 0, sxy = 0; pts.forEach((q) => { const dx = q[0] - mx, dy = q[1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      L = { m: [mx, my], u: [Math.cos(th), Math.sin(th)] };
      const nx = -L.u[1], ny = L.u[0];
      const keep = P.filter((q) => Math.abs((q[0] - mx) * nx + (q[1] - my) * ny) <= tol);
      if (keep.length < 2 || keep.length === pts.length) break;
      pts = keep;
    }
    return L;
  }
  const inter = (A, B) => { // tiesių m + s·u sankirta
    const d = A.u[0] * B.u[1] - A.u[1] * B.u[0];
    if (Math.abs(d) < 0.05) return null; // beveik lygiagrečios (< ~3°)
    const s = ((B.m[0] - A.m[0]) * B.u[1] - (B.m[1] - A.m[1]) * B.u[0]) / d;
    return [A.m[0] + A.u[0] * s, A.m[1] + A.u[1] * s];
  };
  function sample(M, W, H, x, y) { // bilinijinis
    if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return 0;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * W + x0;
    return M[i] * (1 - fx) * (1 - fy) + M[i + 1] * fx * (1 - fy) + M[i + W] * (1 - fx) * fy + M[i + W + 1] * fx * fy;
  }
  /**
   * Sklypo ribos atsekimas nuo taško (x, y) sklypo viduje. img – ImageData.
   * Grąžina { ok, poly: [[x,y]…] (px, linijos vidurys), lineW (px), n, ms } arba { ok:false, why }.
   */
  function trace(img, sx, sy, opt = {}) {
    const t0 = performance.now();
    const M = inkMap(img), W = M.W, H = M.H;
    sx = Math.round(sx); sy = Math.round(sy);
    if (sx < 1 || sy < 1 || sx >= W - 1 || sy >= H - 1) return { ok: false, why: 'out' };
    const block = dilate(M.ink, W, H);
    if (block[sy * W + sx]) { // spustelėta ant linijos ar užrašo – artimiausias laisvas taškas
      let best = null;
      for (let r = 1; r < 25 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = sx + dx, Y = sy + dy; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && !block[Y * W + X]) { best = [X, Y]; } }
      if (!best) return { ok: false, why: 'ink' };
      [sx, sy] = best;
    }
    const F = flood(block, W, H, sx, sy);
    if (!F) return { ok: false, why: 'leak' };
    if (F.n < 400) return { ok: false, why: 'small' };
    const C = contour(F.reg, W, H);
    if (C.length < 12) return { ok: false, why: 'small' };
    // uždaras DP: pradžia ir tolimiausias taškas
    let far = 0, fd = -1;
    C.forEach((q, i) => { const d = G.dist(q, C[0]); if (d > fd) { fd = d; far = i; } });
    const eps = opt.eps || 2.5;
    const h1 = dp(C.slice(0, far + 1), eps), h2 = dp(C.slice(far).concat([C[0]]), eps).map((i) => i + far);
    let idx = h1.concat(h2.slice(1, -1));
    // per trumpos kraštinės (< minLen px: ribos taško apskritimas, užrašas prie linijos) – abu galai sujungiami į vieną kampą
    // (gretimų kraštinių sankirtą); taip ribos taško žymė (apskritimas su balta vidurio dalimi) nesukuria netikrų kampų
    const minLen = opt.minLen || 18;
    let V = idx.map((i) => ({ q: C[i], i }));
    for (let guard = 0; guard < 200 && V.length > 3; guard++) {
      let k = -1, ml = minLen;
      V.forEach((v, j) => { const d = G.dist(v.q, V[(j + 1) % V.length].q); if (d < ml) { ml = d; k = j; } });
      if (k < 0) break;
      const n = V.length, a = V[(k - 1 + n) % n], b = V[k], c = V[(k + 1) % n], d = V[(k + 2) % n];
      const la = { m: a.q, u: [b.q[0] - a.q[0], b.q[1] - a.q[1]] }, lb = { m: d.q, u: [c.q[0] - d.q[0], c.q[1] - d.q[1]] };
      const nl = (L) => { const l = Math.hypot(L.u[0], L.u[1]) || 1; L.u = [L.u[0] / l, L.u[1] / l]; return L; };
      const q = inter(nl(la), nl(lb)) || [(b.q[0] + c.q[0]) / 2, (b.q[1] + c.q[1]) / 2];
      const keep = G.dist(q, b.q) < G.dist(q, c.q) ? b : c;
      const nv = { q: G.dist(q, keep.q) < minLen * 2 ? q : keep.q, i: keep.i };
      if ((k + 1) % n > k) V.splice(k, 2, nv); else { V.splice(k, 1, nv); V.splice(0, 1); }
    }
    idx = V.map((v) => v.i);
    const Vq = V.map((v) => v.q);
    if (idx.length < 3) return { ok: false, why: 'shape' };
    const area = G.area(Vq);
    const widths = [];
    function fitAll(idx, Vq) {
      const lines = [];
      for (let k = 0; k < idx.length; k++) {
        const i0 = idx[k], i1 = idx[(k + 1) % idx.length];
        const seg = [];
        const nn = i1 > i0 ? i1 - i0 : C.length - i0 + i1;
        const a = Vq[k], b = Vq[(k + 1) % Vq.length], len = G.dist(a, b);
        const cut = Math.min(nn * 0.2, Math.max(3, 0.12 * len));
        for (let j = 0; j <= nn; j++) if (j >= cut && j <= nn - cut) seg.push(C[(i0 + j) % C.length]);
        const Lf = seg.length >= 3 ? fitLine(seg, 1.2) : { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u: [(b[0] - a[0]) / (len || 1), (b[1] - a[1]) / (len || 1)] };
        // kryptis kaip kraštinės a→b; normalė į išorę (y žemyn: teigiamas plotas – pagal laikrodžio rodyklę ekrane)
        if (Lf.u[0] * (b[0] - a[0]) + Lf.u[1] * (b[1] - a[1]) < 0) Lf.u = [-Lf.u[0], -Lf.u[1]];
        let n = [-Lf.u[1], Lf.u[0]];
        if (area > 0) n = [-n[0], -n[1]];
        { const inR = (q) => { const xi = Math.round(q[0] - 0.5), yi = Math.round(q[1] - 0.5); return xi >= 0 && yi >= 0 && xi < W && yi < H && !!F.reg[yi * W + xi]; };
          if (inR([Lf.m[0] + n[0] * 3, Lf.m[1] + n[1] * 3]) && !inR([Lf.m[0] - n[0] * 3, Lf.m[1] - n[1] * 3])) n = [-n[0], -n[1]]; }
        // linijos vidurys: tamsumo svorio centras pirmoje rašalo juostoje už vidinio krašto (popieriaus lygis – sklypo viduje, nuotraukų triukšmui)
        const offs = [];
        const NS = Math.max(5, Math.min(25, Math.floor(len / 6)));
        for (let s = 1; s < NS; s++) {
          const tt = (s / NS - 0.5) * len * 0.8;
          const o = [Lf.m[0] + Lf.u[0] * tt, Lf.m[1] + Lf.u[1] * tt];
          const base = [];
          for (let q = -8; q <= -3; q += 1) base.push(sample(M.dark, W, H, o[0] + n[0] * q, o[1] + n[1] * q));
          base.sort((x, y) => x - y);
          const b0 = base[base.length >> 1];
          let pk = 0;
          const prof = [];
          for (let q = -0.5; q <= 30; q += 0.25) { const v = sample(M.dark, W, H, o[0] + n[0] * q, o[1] + n[1] * q); prof.push([q, v]); if (q <= 12 && v > pk) pk = v; }
          if (pk - b0 < 25) continue;
          const th = b0 + (pk - b0) * 0.45;
          let sw = 0, sq = 0, on = false, q0 = null, q1 = null;
          for (const [q, v] of prof) {
            if (v >= th) { if (!on && q > 12) break; on = true; if (q0 == null) q0 = q; q1 = q; sw += v - th; sq += (v - th) * q; } else if (on) break;
          }
          if (sw > 0) { offs.push(sq / sw); widths.push(q1 - q0 + 0.25); }
        }
        offs.sort((x, y) => x - y);
        const off = offs.length ? offs[offs.length >> 1] : 1.5;
        lines.push({ m: [Lf.m[0] + n[0] * off, Lf.m[1] + n[1] * off], u: Lf.u, dp: a });
      }
      // kampai; beveik lygiagrečių kraštinių sandūra – kraštinės sujungiamos (taškas nemetamas, jei DP jį išlaikė dėl lūžio)
      const poly = [];
      for (let k = 0; k < lines.length; k++) {
        const A = lines[(k - 1 + lines.length) % lines.length], B = lines[k];
        let q = inter(A, B);
        if (!q || G.dist(q, B.dp) > 6 * minLen) { const pr = G.proj(B.m, [B.m[0] + B.u[0], B.m[1] + B.u[1]], B.dp); q = [B.m[0] + B.u[0] * (pr.t), B.m[1] + B.u[1] * (pr.t)]; }
        poly.push(q);
      }
      return { lines, poly };
    }
    // kraštinių tiesės; beveik kolinearios gretimos kraštinės (< ~3°: netikras taškas ant tiesios ribos) ir per arti esantys kampai sujungiami
    let I = idx.slice(), Q = Vq.slice(), R0 = fitAll(I, Q);
    for (let it = 0; it < 40 && I.length > 3; it++) {
      const n = I.length;
      let rm = -1;
      for (let k = 0; k < n && rm < 0; k++) { const A = R0.lines[(k - 1 + n) % n], B = R0.lines[k]; if (Math.abs(A.u[0] * B.u[1] - A.u[1] * B.u[0]) < 0.05) rm = k; }
      for (let k = 0; k < n && rm < 0; k++) if (G.dist(R0.poly[k], R0.poly[(k + 1) % n]) < minLen) rm = (k + 1) % n;
      if (rm < 0) break;
      I.splice(rm, 1); Q.splice(rm, 1);
      widths.length = 0;
      R0 = fitAll(I, Q);
    }
    const poly = R0.poly;
    widths.sort((x, y) => x - y);
    return { ok: true, poly, n: poly.length, dbg: opt.debug ? { I, Q, lines: R0.lines, C: I.map((i) => C[i]) } : undefined, lineW: widths.length ? widths[widths.length >> 1] : null, region: F.n, ms: Math.round(performance.now() - t0) };
  }

  /** LKS-94 koordinačių eilutės → [{n, X, Y}] įvedimo tvarka. X – šiaurė (~6 mln.), Y – rytai; sukeista tvarka atpažįstama. */
  function parseLKS(txt) {
    const out = [];
    String(txt || '').split(/\r?\n/).forEach((line, k) => {
      const nums = (line.replace(/(\d),(\d)/g, '$1.$2').match(/[+-]?\d+(?:\.\d+)?/g) || []).map(Number);
      const big = nums.filter((v) => Math.abs(v) > 1000);
      if (big.length < 2) return;
      const nr = nums.length && Math.abs(nums[0]) < 1000 && Number.isInteger(nums[0]) ? nums[0] : out.length + 1;
      const a = big[0], b = big[1];
      out.push({ n: nr, X: Math.max(a, b), Y: Math.min(a, b), k });
    });
    return out;
  }
  /** Atitikmuo tarp atsektų kampų (cm) ir koordinačių (cm, x – rytai, y – žemyn): ciklinis poslinkis ir kryptis su mažiausia paklaida po poslinkio. */
  function matchPolys(tr, co) {
    if (tr.length !== co.length) {
      // kitas taškų skaičius (pvz., koordinatėse yra taškų ant tiesios ribos): sulyginami ploto centrai,
      // nuokrypis – nuo kiekvieno koordinačių taško iki atsektos ribos
      const ct = G.centroid(tr), cc = G.centroid(co);
      const sh = tr.map((q) => [q[0] - ct[0] + cc[0], q[1] - ct[1] + cc[1]]);
      const dev = co.map((q) => Math.min(...sh.map((a, i) => G.proj(a, sh[(i + 1) % sh.length], q).d)));
      return { map: null, dev, rms: Math.sqrt(dev.reduce((a, d) => a + d * d, 0) / dev.length), max: Math.max(...dev), shift: 0, rev: false, partial: true };
    }
    const n = tr.length, c2 = G.centroid(co);
    let best = null;
    for (const rev of [false, true]) for (let s = 0; s < n; s++) {
      const map = co.map((_, i) => tr[rev ? (s - i + 2 * n) % n : (s + i) % n]);
      // tik poslinkis (be pasukimo ir mastelio): taip tikrinamas ir mastelis, ir šiaurė
      const mt = G.centroid(map);
      const dev = co.map((q, i) => Math.hypot(map[i][0] - mt[0] - (q[0] - c2[0]), map[i][1] - mt[1] - (q[1] - c2[1])));
      const rms = Math.sqrt(dev.reduce((a, d) => a + d * d, 0) / n);
      if (!best || rms < best.rms) best = { map, dev, rms, max: Math.max(...dev), shift: s, rev };
    }
    return best;
  }

  N.NTR = { trace, inkMap, parseLKS, matchPolys };

  /* ================= 2. Atstumai iki kiekvienos ribos ================= */
  function outerPoly(q, e) {
    const sg = G.area(q) > 0 ? 1 : -1;
    const nrm = (u, w) => { const l = G.dist(u, w) || 1; return [(sg * (w[1] - u[1])) / l, (-sg * (w[0] - u[0])) / l]; };
    return q.map((v, k) => {
      const w = q[(k + 1) % q.length], u = q[(k + q.length - 1) % q.length];
      const n1 = nrm(u, v), n2 = nrm(v, w), k12 = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      return k12 > 0.2 ? [v[0] + (e * (n1[0] + n2[0])) / k12, v[1] + (e * (n1[1] + n2[1])) / k12] : v.slice();
    });
  }
  /** Kiekvienai sklypo kraštinei: artimiausias namo išorinio paviršiaus taškas A, taškas ant ribos B, atstumas d (m, kaip N.Norms.siteReg),
   *  reikalaujamas atstumas need (m) pagal normų taisyklę „boundary“ ir ar tenkinama. */
  N.siteEdgeDims = (p) => {
    if (!N.Norms || !N.Norms.siteReg || !p.site) return [];
    const SR = N.Norms.siteReg(p), site = N.sitePolygon(p);
    const e = ((p.settings && p.settings.extWall) || 40) / 2;
    const verts = N.groundLevels(p).flatMap((li) => N.levelPolys(p, li).map((q) => outerPoly(q, e))).flat();
    if (!verts.length || !SR.edges) return [];
    const R = N.Norms.RULES || {}, hb = N.Norms.buildingHeight ? N.Norms.buildingHeight(p) : 0;
    const need = ((R.siteDist || 300) + Math.max(0, hb - (R.heightTip || 850)) * (R.siteDistK || 0.5)) / 100;
    const consent = !!p.site.consent;
    return SR.edges.map((ed) => {
      const a = site[ed.i], b = site[(ed.i + 1) % site.length];
      let best = null;
      verts.forEach((v) => { const pr = G.proj(a, b, v); if (!best || pr.d < best.d) best = { A: v, B: pr.q, d: pr.d }; });
      return { i: ed.i, a, b, A: best.A, B: best.B, d: ed.d, need, ok: ed.d != null && ed.d >= need - 0.005, consent, street: !!ed.street, dir: ed.dir, len: ed.len };
    });
  };

  /* ================= 3. Vedlys (UI) ================= */
  const A = N.App, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!A || !P2) return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const esc = N.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const site = (p) => (p.site = p.site || {});
  const houseCenter = (p) => { const r = N.Terrain && N.Terrain.houseRect(p); return r ? [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2] : null; };

  let imgCache = { url: null, data: null };
  function bgImage(bg) {
    if (imgCache.url === bg.url && imgCache.data) return Promise.resolve(imgCache.data);
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = bg.w; c.height = bg.h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        imgCache = { url: bg.url, data: x.getImageData(0, 0, c.width, c.height) };
        res(imgCache.data);
      };
      im.onerror = () => rej(new Error('fonas'));
      im.src = bg.url;
    });
  }
  const pxToCm = (bg, q) => [bg.x + q[0] * bg.cmPerPx, bg.y + q[1] * bg.cmPerPx];
  const cmToPx = (bg, w) => [(w[0] - bg.x) / bg.cmPerPx, (w[1] - bg.y) / bg.cmPerPx];
  const isScaled = (bg) => !!bg && (bg._cal0 != null && Math.abs(bg.cmPerPx - bg._cal0) > 1e-9 || !!bg.ntrScale);

  /** Sklypo riba iš atsekto kontūro (arba LKS-94 koordinačių – pirmenybė) ir fono vieta: sklypo centras – ties namu (su poslinkiu). */
  A.ntrApply = function (quiet) {
    const app = this, p = app.p, W = app.ntr, bg = app.plan.bg;
    if (!W || !bg) return;
    const hc = houseCenter(p) || [0, 0], off = W.off || [0, 0];
    const target = [hc[0] - off[0], hc[1] - off[1]];
    let poly;
    if (W.lks && W.lks.length >= 3) {
      const X0 = W.lks.reduce((s, q) => s + q.X, 0) / W.lks.length, Y0 = W.lks.reduce((s, q) => s + q.Y, 0) / W.lks.length;
      const rel = W.lks.map((q) => [(q.Y - Y0) * 100, -(q.X - X0) * 100]);
      const c = G.centroid(rel);
      poly = rel.map((q) => [q[0] - c[0] + target[0], q[1] - c[1] + target[1]]);
      W.dev = null;
      if (W.px) {
        // atitikmuo kampų ↔ koordinačių; fonas pritaikomas prie koordinačių (mastelis + poslinkis, mažiausi kvadratai);
        // nuokrypis skaičiuojamas su naudotojo nustatytu masteliu (2 taškai ar PDF mastelis), be jo – tik formos (su pritaikytu masteliu)
        const m0 = matchPolys(W.px.map((q) => [q[0] * bg.cmPerPx, q[1] * bg.cmPerPx]), poly);
        if (m0 && m0.partial) { // be taškų atitikmens: mastelis – iš plotų santykio, padėtis – iš ploto centrų
          const kFit = bg.cmPerPx * Math.sqrt(G.absArea(poly) / Math.max(1e-9, G.absArea(W.px.map((q) => [q[0] * bg.cmPerPx, q[1] * bg.cmPerPx]))));
          const k = W.calCm || kFit, tr = W.px.map((q) => [q[0] * k, q[1] * k]), m1 = matchPolys(tr, poly);
          W.dev = { max: m1.max, rms: m1.rms, list: m1.dev, scaled: !!W.calCm, partial: true };
          const pc = G.centroid(W.px), qc = G.centroid(poly);
          bg.cmPerPx = kFit; bg.ntrScale = true; bg.x = qc[0] - pc[0] * kFit; bg.y = qc[1] - pc[1] * kFit;
        } else if (m0) {
          const pxs = poly.map((_, i) => W.px[m0.rev ? (m0.shift - i + 2 * poly.length) % poly.length : (m0.shift + i) % poly.length]);
          const pc = G.centroid(pxs), qc = G.centroid(poly);
          let sn = 0, sd = 0; pxs.forEach((q, i) => { const a = [q[0] - pc[0], q[1] - pc[1]], b = [poly[i][0] - qc[0], poly[i][1] - qc[1]]; sn += a[0] * b[0] + a[1] * b[1]; sd += a[0] * a[0] + a[1] * a[1]; });
          const kFit = sd > 0 ? sn / sd : bg.cmPerPx, k = W.calCm || kFit;
          const tc = G.centroid(pxs.map((q) => [q[0] * k, q[1] * k]));
          const dev = pxs.map((q, i) => Math.hypot(q[0] * k - tc[0] - (poly[i][0] - qc[0]), q[1] * k - tc[1] - (poly[i][1] - qc[1])));
          W.dev = { max: Math.max(...dev), rms: Math.sqrt(dev.reduce((a, d) => a + d * d, 0) / dev.length), list: dev, scaled: !!W.calCm, order: pxs.map((q) => W.px.indexOf(q)) };
          bg.cmPerPx = kFit; bg.ntrScale = true; bg.x = qc[0] - pc[0] * kFit; bg.y = qc[1] - pc[1] * kFit;
        }
      }
      site(p).lks = { pts: poly.map((q, i) => ({ x: Math.round(q[0] * 10) / 10, y: Math.round(q[1] * 10) / 10, X: W.lks[i].X, Y: W.lks[i].Y })) };
      site(p).ntrSrc = 'lks';
    } else if (W.px) {
      const rel = W.px.map((q) => [q[0] * bg.cmPerPx, q[1] * bg.cmPerPx]), c = G.centroid(rel);
      bg.x = target[0] - c[0]; bg.y = target[1] - c[1];
      poly = W.px.map((q) => pxToCm(bg, q));
      if (site(p).lks) delete site(p).lks;
      site(p).ntrSrc = isScaled(bg) ? 'trace' : 'trace-unscaled';
    } else return;
    const s = site(p);
    s.poly = poly.map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]);
    if (s.north == null) s.north = 0; // kadastro planai – šiaurė viršuje
    N.siteSync(p);
    W.last = s.poly.map((q) => q.slice());
    try { N.LS.set('nk-bg-' + p.id, bg); } catch (e) { /* saugykla pilna – fonas lieka tik atmintyje */ }
    app.commit();
    if (!quiet) app.ntrFit();
  };

  wrap(A, 'setProject', function (orig, ...a) { this.ntr = null; return orig.apply(this, a); });
  /** Vaizdas – sklypui ir namui (ne visam kadastro plano lapui). */
  A.ntrFit = function () { const bg = this.plan.bg; this.plan.bg = null; try { this.plan.fit(250); } finally { this.plan.bg = bg; } this.plan.render(); };
  A.ntrStart = function () {
    if (this.locked) return this.lockedToast();
    this.ntr = { step: 'load', off: [0, 0], t0: Date.now() };
    let inp = document.getElementById('ntr-file');
    if (!inp) {
      inp = document.createElement('input'); inp.type = 'file'; inp.id = 'ntr-file'; inp.accept = '.pdf,image/*'; inp.hidden = true;
      document.body.appendChild(inp);
      inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; if (f) { this.ntr = this.ntr || { step: 'load', off: [0, 0] }; this.ntr.step = 'load'; this.ntr.file = f.name; this.plan.bg = null; this.traceImage(f); } inp.value = ''; });
    }
    this.renderPanel();
    inp.click();
  };
  A.ntrPick = async function (w) {
    const bg = this.plan.bg;
    if (!bg || !this.ntr) return;
    const q = cmToPx(bg, w);
    let R;
    try { R = trace(await bgImage(bg), q[0], q[1]); } catch (e) { R = { ok: false, why: 'img' }; }
    if (!R.ok) {
      const why = { leak: t('Riba neuždara – užliejimas ištekėjo iki plano krašto. Spustelėkite kitoje sklypo vietoje arba patikrinkite, ar ribos linija ištisinė.'), small: t('Rasta per maža sritis – spustelėkite toliau nuo užrašų, sklypo viduje.'), ink: t('Spustelėkite tuščioje sklypo vietoje, ne ant linijos ar užrašo.') }[R.why] || t('Ribos atsekti nepavyko – spustelėkite sklypo viduje.');
      this.ntr.err = why;
      this.toast(why);
      this.renderPanel();
      return;
    }
    this.ntr.err = null;
    this.ntr.px = R.poly; this.ntr.lineW = R.lineW; this.ntr.ms = R.ms;
    const scaled = isScaled(bg);
    this.ntr.step = scaled ? 'check' : 'scale';
    this.ntrApply();
    if (scaled) { this.setTool('select'); this.toast(t('Riba atsekta: {n} kampai. Mastelis jau nustatytas.', { n: R.n })); }
    else { this.setTool('calib'); this.toast(t('Riba atsekta: {n} kampai. Dabar mastelis: spustelėkite du ribos kampus ir įveskite atstumą tarp jų iš plano.', { n: R.n })); }
  };
  A.ntrSetLKS = function (txt) {
    const L = parseLKS(txt);
    if (L.length < 3) { this.toast(t('Reikia bent 3 taškų su X ir Y koordinatėmis.')); return false; }
    this.ntr = this.ntr || { step: 'check', off: [0, 0] };
    this.ntr.lks = L; this.ntr.lksTxt = txt;
    if (!this.plan.bg) { // be fono – riba tiesiog iš koordinačių
      const p = this.p, hc = houseCenter(p) || [0, 0];
      const X0 = L.reduce((s, q) => s + q.X, 0) / L.length, Y0 = L.reduce((s, q) => s + q.Y, 0) / L.length;
      const rel = L.map((q) => [(q.Y - Y0) * 100, -(q.X - X0) * 100]), c = G.centroid(rel);
      const s = site(p); s.poly = rel.map((q) => [Math.round((q[0] - c[0] + hc[0]) * 10) / 10, Math.round((q[1] - c[1] + hc[1]) * 10) / 10]);
      s.lks = { pts: s.poly.map((q, i) => ({ x: q[0], y: q[1], X: L[i].X, Y: L[i].Y })) }; s.ntrSrc = 'lks'; if (s.north == null) s.north = 0;
      N.siteSync(p); this.commit();
    } else this.ntrApply();
    this.ntr.step = 'check';
    return true;
  };

  // įkėlus foną vedlio metu: vietoje kalibravimo – ribos atsekimas
  wrap(A, 'setTool', function (orig, tl, opt) {
    const W = this.ntr, bg = this.plan && this.plan.bg;
    if (W && W.step === 'load' && tl === 'calib' && bg) {
      W.step = 'trace';
      if (bg.src === 'pdf' && bg.pdf100 == null) bg.pdf100 = bg.cmPerPx;
      orig.call(this, 'ntrpick', opt);
      this.setHint(t('Spustelėkite sklypo viduje – riba bus atsekta automatiškai.'), false);
      setTimeout(() => this.toast(t('Spustelėkite sklypo viduje – riba bus atsekta automatiškai.')), 600);
      return;
    }
    if (W && W.step === 'scale' && tl === 'room' && isScaled(bg)) { // mastelis ką tik nustatytas
      W.step = 'check'; W.calCm = bg.cmPerPx;
      orig.call(this, 'select', opt);
      this.ntrApply(true);
      setTimeout(() => this.ntrFit(), 0); // calibrate() po setTool dar kviečia plan.fit() su visu fonu
      setTimeout(() => this.toast(t('Mastelis nustatytas. Sklypas {a} m² – patikrinkite atstumus iki ribų.', { a: N.fmtN(N.siteArea(this.p), 1) })), 50);
      return;
    }
    const r = orig.call(this, tl, opt);
    if (tl === 'ntrpick') this.setHint(t('Spustelėkite sklypo viduje – riba bus atsekta automatiškai.'), false);
    return r;
  });
  // kalibravimo taškai prisitraukia prie atsektų kampų
  wrap(P2, 'calibPt', function (orig, w, e) {
    const r = orig.call(this, w, e);
    const W = this.app.ntr, bg = this.bg;
    if (!W || !W.px || !bg || (e && e.altKey) || this.calibSnap) return r;
    let best = null;
    W.px.forEach((q) => { const c = pxToCm(bg, q), d = G.dist(c, w); if (d < 16 / this.view.s && (!best || d < best.d)) best = { c, d }; });
    if (best) { this.calibSnap = { q: best.c, k: 'end' }; return best.c.slice(); }
    return r;
  });
  wrap(P2, 'down', function (orig, e) {
    if (this.tool === 'ntrpick' && e.button === 0 && !this.spaceDown) { this.app.ntrPick(this.toWorld(e)); return; }
    return orig.call(this, e);
  });
  // „Pastumti iki normos“ ir pan. paslinkus visą sklypą – fonas slenka kartu
  wrap(A, 'onRender', function (orig, step) {
    const W = this.ntr, bg = this.plan && this.plan.bg, s = this.p && this.p.site;
    if (W && W.last && bg && s && Array.isArray(s.poly) && s.poly.length === W.last.length) {
      const dx = s.poly[0][0] - W.last[0][0], dy = s.poly[0][1] - W.last[0][1];
      if ((Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) && s.poly.every((q, i) => Math.abs(q[0] - W.last[i][0] - dx) < 0.2 && Math.abs(q[1] - W.last[i][1] - dy) < 0.2)) {
        bg.x += dx; bg.y += dy; W.off = [W.off[0] - dx, W.off[1] - dy];
        if (s.lks && s.lks.pts) s.lks.pts.forEach((q) => { q.x += dx; q.y += dy; });
      }
      W.last = s.poly.map((q) => q.slice());
    }
    return orig ? orig.call(this, step) : undefined;
  });

  /* --- skydelis --- */
  function panel(app) {
    const W = app.ntr, p = app.p, bg = app.plan.bg;
    const st = W.step, ok = (b) => (b ? '<b style="color:#2a8a3e">✓</b> ' : '<b style="color:#8a8f98">○</b> ');
    const has = { load: !!bg && st !== 'load', trace: !!W.px || !!W.lks, scale: isScaled(bg) || !!W.lks };
    let h = `<div><h2>${t('Sklypas iš kadastro plano')}</h2><p class="mu">${t('Kadastro (NTR) plano PDF ar nuotrauka → sklypo riba → atstumai iki ribų → lapas „Sklypo planas M 1:500“.')}</p>`;
    h += `<ol class="ntr-steps" style="padding-left:18px;margin:6px 0">`;
    h += `<li>${ok(has.load)}${t('Įkelti plano PDF ar nuotrauką')}${W.file ? ` <span class="mu">(${esc(W.file)})</span>` : ''} <button class="btn sm" data-ntrfile="1">${has.load ? t('Kitas failas') : t('Pasirinkti failą')}</button></li>`;
    h += `<li>${ok(has.trace)}${t('Spustelėti sklypo viduje – riba atsekama')}${W.px ? ` <span class="mu">(${t('{n} kampai', { n: W.px.length })})</span> <button class="btn sm" data-ntrre="1">${t('Atsekti iš naujo')}</button>` : st === 'trace' ? ` <b>← ${t('dabar')}</b>` : ''}</li>`;
    h += `<li>${ok(has.scale)}${t('Mastelis: 2 kampai ir atstumas tarp jų iš plano')}${st === 'scale' ? ` <b>← ${t('dabar')}</b>` : ''}`;
    if (bg && bg.src === 'pdf' && bg.pdf100 && !W.lks) h += `<div class="chips" style="margin-top:4px">${[500, 1000, 2000].map((S) => `<button class="chip" data-ntrsc="${S}">${t('PDF mastelis')} 1:${S}</button>`).join('')}</div>`;
    if (has.trace && !W.lks) h += ` <button class="btn sm" data-ntrcal="1">${t('Nustatyti mastelį')}</button>`;
    h += `</li>`;
    h += `<li class="builder-only">${ok(!!W.lks)}${t('LKS-94 koordinatės iš išrašo (neprivaloma, turi pirmumą)')}<textarea id="ntr-lks" rows="4" style="width:100%;font-family:monospace;margin-top:4px" placeholder="1  6061234.56  581234.12">${esc(W.lksTxt || '')}</textarea><button class="btn sm" data-ntrlks="1">${t('Taikyti koordinates')}</button></li>`;
    h += `</ol>`;
    if (W.err) h += `<div class="warn">${esc(W.err)}</div>`;
    if (W.dev) {
      const good = W.dev.max <= 10;
      h += `<div class="${good ? 'note' : 'warn'}">${t('Riba paimta iš LKS-94 koordinačių. Atsektos ribos nuokrypis nuo jų: didžiausias {m} cm, vidutinis {r} cm', { m: N.fmtN(W.dev.max, 1), r: N.fmtN(W.dev.rms, 1) })}${good ? '' : ' – ' + t('daugiau nei 10 cm: patikrinkite mastelį ar taškų tvarką')}${W.dev.scaled ? '' : ' (' + t('mastelis nenustatytas – lyginama tik forma') + ')'}.</div>`;
    } else if (W.lks) h += `<div class="note">${t('Riba paimta iš LKS-94 koordinačių.')}</div>`;
    if (has.trace && (has.scale)) {
      const D = N.siteEdgeDims(p), SR = N.Norms.siteReg(p), L = SR.lim;
      if (D.length) {
        h += `<h3 style="margin-top:10px">${t('Atstumai nuo namo iki ribų')}</h3><table class="cmp"><tr><th>${t('Riba')}</th><th>${t('Atstumas')}</th><th>${t('Reikia')}</th></tr>`;
        const n = N.sitePolygon(p).length;
        D.forEach((d) => { h += `<tr><td>${d.i + 1}–${((d.i + 1) % n) + 1}${d.street ? ' (' + t('gatvė') + ')' : ''}</td><td><b style="color:${d.ok ? '#2a8a3e' : d.consent ? '#c27a00' : '#d62828'}">${d.d == null ? '—' : f2(d.d) + ' m'}</b></td><td>≥ ${N.fmtN(d.need, 1)} m ${d.ok ? '✓' : '✕'}</td></tr>`; });
        h += `</table><p class="mu">${t('Pagal STR 2.02.12:2026 10 p.: iki 8,5 m aukščio namui – ne mažiau kaip 3 m; arčiau – tik su kaimyno sutikimu.')}</p>`;
      }
      const okC = SR.cover <= L.cover.v / 100 + 1e-9, okI = SR.intens <= L.intens.v + 1e-9;
      h += `<table class="cmp"><tr><td>${t('Sklypo plotas')}</td><td><b>${N.fmtN(SR.plot, 1)} m²</b></td></tr><tr><td>${t('Užstatymo tankis')}</td><td><b>${N.fmtN(SR.cover * 100, 1)} %</b> (≤ ${N.fmtN(L.cover.v, 0)} %) ${okC ? '✓' : '✕'}</td></tr><tr class="builder-only"><td>${t('Užstatymo intensyvumas')}</td><td><b>${f2(SR.intens)}</b> (≤ ${f2(L.intens.v)}) ${okI ? '✓' : '✕'}</td></tr></table>`;
      h += `<div class="g2"><label class="f">${t('Namą pastumti į dešinę, m')}<input id="ntr-dx" type="number" step="0.1" value="${N.fmtN(-(W.off[0] || 0) / 100, 2).replace(',', '.')}"></label><label class="f">${t('Namą pastumti žemyn, m')}<input id="ntr-dy" type="number" step="0.1" value="${N.fmtN(-(W.off[1] || 0) / 100, 2).replace(',', '.')}"></label></div>`;
      h += `<div class="row"><button class="btn pri" data-ntrpdf="1">${t('Lapas M 1:500 (PDF)')}</button><button class="btn" data-ntrdxf="1">DXF</button><button class="btn" data-ntrend="1">${t('Baigti')}</button></div>`;
    } else h += `<div class="row"><button class="btn" data-ntrend="1">${t('Atšaukti')}</button></div>`;
    return h + '</div>';
  }
  wrap(A, 'panelExt', function (orig) {
    if (this.ntr && this.plan.tool !== 'road') return panel(this);
    let h = orig.call(this);
    const btn = `<div class="row"><button class="btn" data-ntr="1">${t('Sklypas iš kadastro plano (PDF, nuotrauka)')}</button></div>`;
    const k = h.indexOf('<button class="btn" data-ssel="1">');
    if (k >= 0) { const r0 = h.lastIndexOf('<div class="row">', k); h = h.slice(0, r0) + btn + h.slice(r0); } else h += btn;
    return h;
  });
  wrap(A, 'panelSel', function (orig) {
    let h = orig.call(this);
    if (this.sel && this.sel.kind === 'site' && typeof h === 'string') h = h.replace('<button class="btn" data-lks="1">', `<button class="btn" data-ntr="1">${t('Iš kadastro plano')}</button><button class="btn" data-lks="1">`);
    return h;
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button'), d = b ? b.dataset : {};
    if (!(d.ntr || d.ntrfile || d.ntrre || d.ntrsc || d.ntrcal || d.ntrlks || d.ntrpdf || d.ntrdxf || d.ntrend)) return orig.call(this, e);
    if (d.ntr) { if (this.step !== 'ext' && this.setStep) this.setStep('ext'); return this.ntrStart(); }
    if (d.ntrend) { this.ntr = null; this.setTool('select'); return this.renderPanel(); }
    if (this.locked) return this.lockedToast();
    const W = this.ntr, bg = this.plan.bg;
    if (d.ntrfile) return this.ntrStart();
    if (d.ntrre) { W.step = 'trace'; return this.setTool('ntrpick'); }
    if (d.ntrcal) { W.step = 'scale'; return this.setTool('calib'); }
    if (d.ntrsc && bg && bg.pdf100) {
      bg.cmPerPx = (bg.pdf100 * +d.ntrsc) / 100; bg.ntrScale = true; W.calCm = bg.cmPerPx;
      if (W.px) { W.step = 'check'; this.setTool('select'); this.ntrApply(); } else this.renderPanel();
      return;
    }
    if (d.ntrlks) { const ta = document.getElementById('ntr-lks'); if (this.ntrSetLKS(ta ? ta.value : '')) { this.setTool('select'); this.renderPanel(); } return; }
    if (d.ntrpdf || d.ntrdxf) return N.SitePlanSheet ? N.SitePlanSheet.download(this, d.ntrpdf ? 'pdf' : 'dxf', b) : this.toast(t('Lapo modulis neįkeltas.'));
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target, id = el.id;
    if (id !== 'ntr-dx' && id !== 'ntr-dy' && id !== 'ntr-lks') return orig.call(this, e, live);
    if (live || id === 'ntr-lks') return;
    const v = parseFloat(String(el.value).replace(',', '.'));
    if (!isFinite(v) || !this.ntr) return;
    if (id === 'ntr-dx') this.ntr.off[0] = -v * 100; else this.ntr.off[1] = -v * 100;
    this.ntrApply(true);
  });
  // plane: atsektų kampų numeriai (kaip kadastro plane – kad būtų lengva sutapatinti)
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    const W = this.app && this.app.ntr, p = this.p;
    if (!W || !p || this.li !== 0 || !(W.px || W.lks)) return;
    const g = this.svg.querySelector(':scope > g'); if (!g) return;
    const poly = N.sitePolygon(p), s = this.view.s, fs = 12 / s;
    let h = '<g class="ntr-num" pointer-events="none">';
    const c = G.centroid(poly);
    poly.forEach((v, i) => {
      const dd = G.dist(v, c) || 1, o = [v[0] + ((v[0] - c[0]) / dd) * 16 / s, v[1] + ((v[1] - c[1]) / dd) * 16 / s];
      h += `<circle cx="${v[0]}" cy="${v[1]}" r="${4 / s}" fill="#c62828"/><text x="${o[0]}" y="${o[1]}" text-anchor="middle" dominant-baseline="middle" fill="#c62828" style="font-size:${fs}px;font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:${3 / s}px">${i + 1}</text>`;
    });
    g.insertAdjacentHTML('beforeend', h + '</g>');
  });
})();
