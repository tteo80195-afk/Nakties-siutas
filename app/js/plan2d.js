/* 2D aukšto plano redaktorius (SVG). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  N.esc = esc;
  const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
  const P = (pts) => pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  /* ---------- Simboliai (vietinėse koordinatėse, centras 0,0, nugara -y) ---------- */
  function sym(kind, w, d, c) {
    const x0 = -w / 2, y0 = -d / 2;
    const R = (x, y, ww, hh, rx = 0, cls = 'fs') => `<rect class="${cls}" x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${rx}"/>`;
    const L = (a, b, e, f, cls = 'fl2') => `<line class="${cls}" x1="${a}" y1="${b}" x2="${e}" y2="${f}"/>`;
    const C = (x, y, r, cls = 'fs') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
    const E = (x, y, rx, ry, cls = 'fs') => `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
    const m = Math.min(w, d);
    switch (kind) {
      case 'sofa': {
        const b = d * 0.25, a = Math.min(22, w * 0.12);
        let s = R(x0, y0, w, d, 6) + R(x0, y0, w, b, 4) + R(x0, y0, a, d, 4) + R(w / 2 - a, y0, a, d, 4);
        const n = w > 190 ? 3 : 2, cw = (w - 2 * a) / n;
        for (let i = 1; i < n; i++) s += L(x0 + a + cw * i, y0 + b, x0 + a + cw * i, d / 2 - 4);
        return s;
      }
      case 'sofaL': {
        const b = 25, sd = 95;
        return `<path class="fs" d="M${x0} ${y0}H${w / 2}V${d / 2}H${w / 2 - sd}V${y0 + sd}H${x0}Z"/>` +
          R(x0, y0, w, b, 4) + R(w / 2 - b, y0, b, d, 4) + L(x0 + (w - sd) / 2, y0 + b, x0 + (w - sd) / 2, y0 + sd) + L(w / 2 - sd, y0 + sd, w / 2 - b, y0 + sd);
      }
      case 'sofaU': {
        const b = 25, sd = 95;
        return `<path class="fs" d="M${x0} ${d / 2}V${y0}H${w / 2}V${d / 2}H${w / 2 - sd}V${y0 + sd}H${x0 + sd}V${d / 2}Z"/>` +
          R(x0, y0, w, b, 4) + R(x0, y0, b, d, 4) + R(w / 2 - b, y0, b, d, 4);
      }
      case 'armchair':
        return R(x0, y0, w, d, 8) + R(x0, y0, w, d * 0.28, 6) + R(x0, y0, w * 0.18, d, 6) + R(w / 2 - w * 0.18, y0, w * 0.18, d, 6);
      case 'bed': {
        const pw = w > 120 ? (w - 30) / 2 : w - 20;
        let s = R(x0, y0, w, d, 4) + R(x0, y0, w, 8, 2);
        s += R(x0 + 10, y0 + 14, pw, 30, 8);
        if (w > 120) s += R(x0 + 20 + pw, y0 + 14, pw, 30, 8);
        s += R(x0 + 4, y0 + 58, w - 8, d - 62, 4) + L(x0 + 4, y0 + 76, w / 2 - 4, y0 + 76);
        return s;
      }
      case 'wardrobe':
        return R(x0, y0, w, d) + L(x0, d / 2 - 4, w / 2, d / 2 - 4) + L(x0, y0, w / 2, d / 2 - 4) + L(w / 2, y0, x0, d / 2 - 4);
      case 'kitchen': {
        let s = R(x0, y0, w, d) + L(x0, d / 2 - 4, w / 2, d / 2 - 4);
        const fx = c && c.fx;
        const hob = (hx) => C(hx - 11, -6, 8, 'fl2') + C(hx - 11, 14, 6, 'fl2') + C(hx + 11, -6, 6, 'fl2') + C(hx + 11, 14, 8, 'fl2');
        if (fx === 'sink') s += R(-22, -14, 45, 32, 6, 'fl2');
        else if (fx === 'hob') s += hob(0);
        else if (fx !== 'none' && w >= 120) s += hob(x0 + 41) + R(w / 2 - 70, -14, 45, 32, 6, 'fl2');
        return s;
      }
      case 'kitchenCorner': { const k = Math.min(62, d * 0.68); return `<path class="fs" d="M${x0} ${y0}H${w / 2}V${d / 2}H${w / 2 - k}V${y0 + k}H${x0}Z"/>` + L(w / 2 - k, y0 + k, w / 2, y0); }
      case 'curtain': { let s = L(x0, y0 + 2, w / 2, y0 + 2, 'fl2'); const pw = Math.min(45, w * 0.22); for (const sx of [x0 + 3, w / 2 - 3 - pw]) { let pth = `M${sx} ${y0 + 4}`; for (let i = 1; i <= 6; i++) pth += ` Q${sx + (pw * (i - 0.5)) / 6} ${i % 2 ? d / 2 + 2 : y0 + 3} ${sx + (pw * i) / 6} ${y0 + 4}`; s += `<path class="fl2" fill="none" d="${pth}"/>`; } return s; }
      case 'island':
        return R(x0, y0, w, d, 3) + R(x0 + 8, y0 + 8, w - 16, d - 16, 2, 'fl2');
      case 'fridge':
        return R(x0, y0, w, d, 3) + L(x0, d / 2 - 6, w / 2, d / 2 - 6) + L(x0 + 6, y0 + 6, w / 2 - 6, y0 + 6);
      case 'dining': case 'diningRound': {
        const round = kind === 'diningRound';
        let s = '';
        const seats = Math.max(2, Math.round(w / 60) * 2);
        const tw = round ? m * 0.62 : w - 50, td = round ? m * 0.62 : d - 50;
        if (round) {
          const n = 4 + (m > 150 ? 2 : 0);
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; s += R(Math.cos(a) * m * 0.4 - 20, Math.sin(a) * m * 0.4 - 20, 40, 40, 6); }
          s += C(0, 0, tw / 2);
        } else {
          const per = Math.max(1, Math.round(tw / 65));
          for (let i = 0; i < per; i++) {
            const cx = -tw / 2 + (tw / per) * (i + 0.5);
            s += R(cx - 20, y0, 40, 34, 6) + R(cx - 20, d / 2 - 34, 40, 34, 6);
          }
          if (seats > 4) s += R(x0, -20, 32, 40, 6) + R(w / 2 - 32, -20, 32, 40, 6);
          s += R(-tw / 2, -td / 2, tw, td, 3);
        }
        return s;
      }
      case 'chair': return R(x0, y0, w, d, 6) + R(x0, y0, w, 8, 3);
      case 'desk': return R(x0, y0, w, d, 2) + R(-25, d / 2 - 10, 50, 45, 10);
      case 'deskL': return `<path class="fs" d="M${x0} ${y0}H${w / 2}V${d / 2}H${w / 2 - 70}V${y0 + 70}H${x0}Z"/>`;
      case 'toilet': return R(x0 + 2, y0, w - 4, 16, 3) + E(0, y0 + 16 + (d - 16) / 2, w / 2 - 2, (d - 16) / 2);
      case 'sink': return R(x0, y0, w, d, 3) + E(0, 2, w * 0.32, d * 0.3, 'fl2') + C(0, y0 + 7, 2, 'fl2');
      case 'sink2': return R(x0, y0, w, d, 3) + E(-w / 4, 2, w * 0.16, d * 0.3, 'fl2') + E(w / 4, 2, w * 0.16, d * 0.3, 'fl2');
      case 'shower': return R(x0, y0, w, d) + L(x0, y0, w / 2, d / 2) + L(w / 2, y0, x0, d / 2) + C(0, 0, 5) + L(x0, d / 2, w / 2, d / 2, 'gl2');
      case 'bathtub': return R(x0, y0, w, d, 8) + R(x0 + 7, y0 + 7, w - 14, d - 14, 22, 'fl2') + C(w / 2 - 22, 0, 3, 'fl2');
      case 'bathtubOval': return E(0, 0, w / 2, d / 2) + E(0, 0, w / 2 - 8, d / 2 - 8, 'fl2');
      case 'washer': return R(x0, y0, w, d, 4) + C(0, 4, m * 0.32, 'fl2');
      case 'tv': return R(x0, y0, w, d, 2) + L(x0 + w * 0.15, y0 + 4, w / 2 - w * 0.15, y0 + 4, 'lf');
      case 'fireplace': return R(x0, y0, w, d, 2) + R(-w * 0.3, y0, w * 0.6, d * 0.7, 2, 'fl2');
      case 'thin': return R(x0, y0, w, Math.max(d, 4), 1);
      case 'rug': return R(x0, y0, w, d, 2, 'rug');
      case 'plant': return C(0, 0, m * 0.45) + C(0, 0, m * 0.2, 'fl2');
      case 'tree': return C(0, 0, m * 0.48, 'tree') + C(-m * 0.15, -m * 0.1, m * 0.2, 'tree2') + C(m * 0.12, m * 0.12, m * 0.18, 'tree2') + C(0, 0, 6, 'fl2');
      case 'conifer': {
        let s = C(0, 0, m * 0.48, 'tree');
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += L(0, 0, Math.cos(a) * m * 0.46, Math.sin(a) * m * 0.46, 'tl'); }
        return s;
      }
      case 'bush': return C(0, 0, m * 0.48, 'tree') + C(m * 0.1, -m * 0.1, m * 0.25, 'tree2');
      case 'hedge': return R(x0, y0, w, d, d / 2, 'tree');
      case 'car': return R(x0, y0, w, d, 30) + R(x0 + 15, y0 + d * 0.22, w - 30, d * 0.2, 10, 'fl2') + R(x0 + 15, y0 + d * 0.62, w - 30, d * 0.14, 10, 'fl2');
      case 'stairs': case 'stairsL': case 'stairsU': case 'stairsSpiral': return stairsSym(kind, w, d);
      case 'stairsLw': case 'stairsUw': return winderSym(kind === 'stairsLw' ? 'Lw' : 'Uw', w, d, c);
      case 'socket': return C(0, 0, 6, 'el') + L(-3, -1, -3, 3, 'elw') + L(3, -1, 3, 3, 'elw');
      case 'switch': return C(0, 0, 5, 'el') + L(0, 0, 9, -9, 'elw');
      case 'light': return C(0, 0, Math.max(8, m * 0.35), 'lt') + L(-m * 0.25, -m * 0.25, m * 0.25, m * 0.25, 'fl2') + L(m * 0.25, -m * 0.25, -m * 0.25, m * 0.25, 'fl2');
      case 'circle': return C(0, 0, m / 2);
      case 'gazebo': case 'carport': case 'shed': return R(x0, y0, w, d, 2, 'roofs') + L(x0, y0, w / 2, d / 2) + L(w / 2, y0, x0, d / 2);
      case 'kitchenL': { const k = Math.min(62, d * 0.6); return `<path class="fs" d="M${x0} ${y0}H${w / 2}V${d / 2}H${w / 2 - k}V${y0 + k}H${x0}Z"/>` + L(x0, y0 + k - 4, w / 2 - k + 4, y0 + k - 4) + L(w / 2 - k + 4, y0 + k - 4, w / 2 - k + 4, d / 2) + R(x0 + 30, y0 + 10, 45, k - 22, 6, 'fl2') + C(w / 2 - k / 2, d / 2 - 40, 8, 'fl2') + C(w / 2 - k / 2, d / 2 - 64, 6, 'fl2'); }
      case 'sink2': return R(x0, y0, w, d, 3) + E(-w / 4, 2, w * 0.16, d * 0.3, 'fl2') + E(w / 4, 2, w * 0.16, d * 0.3, 'fl2') + C(-w / 4, y0 + 7, 2, 'fl2') + C(w / 4, y0 + 7, 2, 'fl2');
      case 'tent': return `<path class="fs" d="M0 ${y0}L${w / 2} ${d / 2}H${x0}Z"/>` + L(0, y0, 0, d / 2);
      case 'bathCorner': return `<path class="fs" d="M${x0} ${y0}H${w / 2}V${y0 + d * 0.35}Q${w / 2} ${d / 2} ${x0 + w * 0.35} ${d / 2}H${x0}Z"/>` + `<path class="fl2" d="M${x0 + 8} ${y0 + 8}H${w / 2 - 8}V${y0 + d * 0.33}Q${w / 2 - 8} ${d / 2 - 8} ${x0 + w * 0.33} ${d / 2 - 8}H${x0 + 8}Z"/>`;
      case 'hottub': return (Math.abs(w - d) < 5 ? C(0, 0, m / 2) + C(0, 0, m / 2 - 9, 'fl2') : R(x0, y0, w, d, 14) + R(x0 + 9, y0 + 9, w - 18, d - 18, 10, 'fl2'));
      case 'treadmill': return R(x0, y0, w, d, 6) + R(x0 + w * 0.15, y0 + 18, w * 0.7, d - 26, 3, 'fl2') + L(x0, y0 + 10, w / 2, y0 + 10);
      case 'bikes': { const n = Math.max(1, Math.round(w / 55)); let s = R(x0, y0, w, d, 4, 'fl2'); for (let i = 0; i < n; i++) { const x = x0 + (w / n) * (i + 0.5); s += L(x, y0 + 6, x, d / 2 - 6, 'fs') + C(x, y0 + 30, 4) + C(x, d / 2 - 30, 4); } return s; }
      case 'smoke': return C(0, 0, 6, 'el') + C(0, 0, 2.5, 'elw');
      case 'greenhouse': { let s = R(x0, y0, w, d, 2) + R(x0 + 3, y0 + 3, w - 6, d - 6, 2, 'fl2'); for (let i = 1; i < Math.round(w / 60); i++) s += L(x0 + (w / Math.round(w / 60)) * i, y0, x0 + (w / Math.round(w / 60)) * i, d / 2); return s + L(x0, 0, w / 2, 0, 'fs'); }
      case 'boulder': return `<path class="fs" d="M${x0 * 0.9} ${y0 * 0.3}Q${x0 * 0.6} ${y0} 0 ${y0 * 0.95}Q${w * 0.45} ${y0 * 0.8} ${w / 2} 0Q${w * 0.4} ${d / 2} 0 ${d * 0.45}Q${x0} ${d / 2} ${x0 * 0.9} ${y0 * 0.3}Z"/>`;
      case 'pergola': { let s = R(x0, y0, w, d, 0, 'fl2'); const n = Math.max(3, Math.round(w / 40)); for (let i = 0; i <= n; i++) s += L(x0 + (w / n) * i, y0, x0 + (w / n) * i, d / 2); return s + R(x0, y0, 10, 10) + R(w / 2 - 10, y0, 10, 10) + R(x0, d / 2 - 10, 10, 10) + R(w / 2 - 10, d / 2 - 10, 10, 10); }
      case 'firepit': return C(0, 0, m / 2) + C(0, 0, m * 0.3, 'fl2') + L(-m * 0.15, 0, m * 0.15, 0) + L(0, -m * 0.15, 0, m * 0.15);
      case 'parasol': { let s = C(0, 0, m / 2, 'fl2'); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += L(0, 0, Math.cos(a) * m / 2, Math.sin(a) * m / 2); } return s + C(0, 0, 4); }
      case 'pond': return `<path class="fs" d="M${x0} 0Q${x0} ${y0} ${-w * 0.1} ${y0}Q${w / 2} ${y0 * 1.05} ${w / 2} ${d * 0.1}Q${w * 0.45} ${d / 2} 0 ${d / 2}Q${x0} ${d / 2} ${x0} 0Z"/>` + C(-w * 0.15, -d * 0.1, m * 0.08, 'fl2');
      default: return R(x0, y0, w, d, 3) + L(x0 + 3, y0 + 5, w / 2 - 3, y0 + 5);
    }
  }
  function stairsSym(kind, w, d) {
    let s = '';
    const R = (x, y, ww, hh) => `<rect class="fs" x="${x}" y="${y}" width="${ww}" height="${hh}"/>`;
    const L = (a, b, e, f) => `<line class="fl2" x1="${a}" y1="${b}" x2="${e}" y2="${f}"/>`;
    const x0 = -w / 2, y0 = -d / 2;
    if (kind === 'stairs') {
      s += R(x0, y0, w, d);
      const n = Math.max(6, Math.round(d / 26));
      for (let i = 1; i < n; i++) s += L(x0, y0 + (d / n) * i, w / 2, y0 + (d / n) * i);
      s += `<path class="arr" d="M0 ${d / 2 - 12}V${y0 + 18}m-8 12l8-12 8 12"/>`;
    } else if (kind === 'stairsL') {
      const fw = Math.min(110, w / 2);
      s += `<path class="fs" d="M${x0} ${d / 2}V${y0}H${w / 2}V${y0 + fw}H${x0 + fw}V${d / 2}Z"/>`;
      const n1 = Math.max(4, Math.round((d - fw) / 26)), n2 = Math.max(4, Math.round((w - fw) / 26));
      for (let i = 1; i <= n1; i++) s += L(x0, y0 + fw + ((d - fw) / n1) * (i - 1), x0 + fw, y0 + fw + ((d - fw) / n1) * (i - 1));
      for (let i = 1; i <= n2; i++) s += L(x0 + fw + ((w - fw) / n2) * i, y0, x0 + fw + ((w - fw) / n2) * i, y0 + fw);
      s += `<path class="arr" d="M${x0 + fw / 2} ${d / 2 - 10}V${y0 + fw / 2}H${w / 2 - 14}m-10-8l10 8-10 8"/>`;
    } else if (kind === 'stairsU') {
      const fw = w / 2 - 5, land = Math.min(100, d * 0.35);
      s += R(x0, y0, w, d) + L(0, y0 + land, 0, d / 2);
      const n = Math.max(5, Math.round((d - land) / 26));
      for (let i = 0; i < n; i++) { const yy = y0 + land + ((d - land) / n) * i; s += L(x0, yy, w / 2, yy); }
      s += L(x0, y0 + land, w / 2, y0 + land);
      s += `<path class="arr" d="M${-fw / 2} ${d / 2 - 10}V${y0 + land / 2}H${fw / 2}V${d / 2 - 14}m-8-12l8 12 8-12"/>`;
    } else {
      const r = Math.min(w, d) / 2;
      s += `<circle class="fs" cx="0" cy="0" r="${r}"/><circle class="fl2" cx="0" cy="0" r="${r * 0.12}"/>`;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s += L(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, Math.cos(a) * r, Math.sin(a) * r); }
    }
    return s;
  }
  /** Laiptai su pasukamomis pakopomis: kontūras, pakopų ribos (posūkyje – spinduliuojančios, kintamo pločio) ir ėjimo linija su rodykle. */
  function winderSym(kind, w, d, it) {
    const Wl = N.stairWinder(kind, w, d, it && it.cat && N.stairN ? N.stairN(Object.assign({}, it, { w, d })) : 16);
    const f = (v) => Math.round(v * 10) / 10;
    // U: tarpas tarp maršų – ne kambarys: spustelėjus laiptų vidurį pažymimi laiptai (e1228; anksčiau pataikoma į kambarį po jais)
    let s = (kind === 'Uw' ? `<rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d)}" fill="none" stroke="none" pointer-events="all"/>` : '') + `<path class="fs" d="M${Wl.outline.map((q) => f(q[0]) + ' ' + f(q[1])).join('L')}Z"/>`;
    for (let j = 1; j < Wl.bnd.length - 1; j++) { const b = Wl.bnd[j]; s += `<line class="fl2" x1="${f(b.I[0])}" y1="${f(b.I[1])}" x2="${f(b.O[0])}" y2="${f(b.O[1])}"/>`; }
    const P = Wl.path, e = P[P.length - 1], q = P[P.length - 2], L = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / L, uy = (e[1] - q[1]) / L;
    const tip = [e[0] - ux * 12, e[1] - uy * 12];
    const pts = P.slice(0, -1).map((v, i) => (i ? 'L' : 'M') + f(v[0]) + ' ' + f(i ? v[1] : v[1] - 10)).join('') + `L${f(tip[0])} ${f(tip[1])}`;
    s += `<path class="arr" d="${pts}m${f(-ux * 10 - uy * 8)} ${f(-uy * 10 + ux * 8)}l${f(ux * 10 + uy * 8)} ${f(uy * 10 - ux * 8)} ${f(-ux * 10 + uy * 8)} ${f(-uy * 10 - ux * 8)}"/>`;
    return s;
  }
  N.itemSymbol = sym;

  /* ---------- Atidarymų geometrija ---------- */
  N.openingFrame = (x) => {
    const w = x.wall, o = x.o;
    const L = G.dist(w.a, w.b) || 1;
    const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
    const n = [-u[1], u[0]];
    const c = [w.a[0] + u[0] * x.along, w.a[1] + u[1] * x.along];
    return { u, n, c, t: w.t, L };
  };
  function doorGeom(x) {
    const { u, n, c } = N.openingFrame(x);
    const o = x.o;
    const s = o.flip ? -1 : 1;
    const sv = [n[0] * s, n[1] * s];
    const f = [-sv[0], -sv[1]];
    const right = [-f[1], f[0]], left = [f[1], -f[0]];
    const hv = o.hinge === 'r' ? right : left;
    const hinge = [c[0] + hv[0] * (o.w / 2), c[1] + hv[1] * (o.w / 2)];
    const other = [c[0] - hv[0] * (o.w / 2), c[1] - hv[1] * (o.w / 2)];
    return { u, n, c, sv, hinge, other };
  }

  /* ---------- Lygio piešimas (naudoja ir miniatiūros, PDF) ---------- */
  N.drawLevel = (p, li, o = {}) => {
    const s = o.scale || 1; // px per cm
    const fs = (px) => (px / s).toFixed(2);
    const g = N.levelGeom(p, li);
    let out = '';
    // apatinio aukšto kontūras
    if (o.ghost) {
      const below = p.levels.map((l) => l.idx).filter((i) => i < li).sort((a, b) => b - a)[0];
      if (below != null) {
        const gb = N.levelGeom(p, below);
        gb.walls.forEach((w) => (out += `<line class="ghost" x1="${w.a[0]}" y1="${w.a[1]}" x2="${w.b[0]}" y2="${w.b[1]}" stroke-width="${w.t}"/>`));
      }
    }
    // lauko zonos
    const rooms = p.rooms.filter((r) => r.level === li);
    rooms.filter((r) => N.isOutdoor(r)).forEach((r) => {
      const T = N.ROOM_TYPES[r.type];
      out += `<polygon data-k="r" data-id="${r.id}" class="zone${o.sel && o.sel.id === r.id ? ' selr' : ''}" points="${P(r.pts)}" style="fill:${T.c}"/>`;
    });
    // kambariai
    rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => {
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      out += `<polygon data-k="r" data-id="${r.id}" class="room${o.sel && o.sel.id === r.id ? ' selr' : ''}${o.flag && o.flag.has(r.id) ? ' nflag' : ''}" points="${P(r.pts)}" style="fill:${o.mono ? '#fff' : T.c}"/>`;
    });
    // sienos
    g.walls.forEach((w) => {
      const L = G.dist(w.a, w.b);
      if (L < 1) return;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
      const e = w.t / 2, h = w.t / 2;
      const a = [w.a[0] - u[0] * e, w.a[1] - u[1] * e], b = [w.b[0] + u[0] * e, w.b[1] + u[1] * e];
      const pts = [[a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h]];
      const cls = w.ext ? 'wl we' : 'wl wi';
      const sel = o.sel && o.sel.kind === 'wall' && o.sel.key && wallKey(w) === o.sel.key;
      out += `<polygon data-k="w" data-key="${wallKey(w)}" class="${cls}${sel ? ' selw' : ''}" points="${P(pts)}"/>`;
    });
    // angos
    g.openings.forEach((x) => {
      if (!x.wall) {
        out += `<circle data-k="o" data-id="${x.o.id}" class="orph" cx="${x.o.x}" cy="${x.o.y}" r="${fs(7)}"/>`;
        return;
      }
      const { u, n, c, t } = N.openingFrame(x);
      const ow = x.o.w, h = t / 2 + 0.6;
      const a = [c[0] - u[0] * ow / 2, c[1] - u[1] * ow / 2], b = [c[0] + u[0] * ow / 2, c[1] + u[1] * ow / 2];
      const cut = [[a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h]];
      const sel = o.sel && o.sel.id === x.o.id ? ' selo' : '';
      let s = `<g data-k="o" data-id="${x.o.id}" class="op${sel}"><polygon class="cut" points="${P(cut)}"/>`;
      if (x.o.kind === 'window') {
        const q = t * 0.18;
        s += `<polygon class="ol" points="${P(cut)}"/>`;
        s += `<line class="og2" x1="${a[0] + n[0] * q}" y1="${a[1] + n[1] * q}" x2="${b[0] + n[0] * q}" y2="${b[1] + n[1] * q}"/>`;
        s += `<line class="og2" x1="${a[0] - n[0] * q}" y1="${a[1] - n[1] * q}" x2="${b[0] - n[0] * q}" y2="${b[1] - n[1] * q}"/>`;
        const st = N.WIN_STYLES[x.o.style] || {};
        for (let i = 1; i < (st.cols || 1); i++) {
          const m = [a[0] + u[0] * (ow * i) / st.cols, a[1] + u[1] * (ow * i) / st.cols];
          s += `<line class="ol" x1="${m[0] + n[0] * h}" y1="${m[1] + n[1] * h}" x2="${m[0] - n[0] * h}" y2="${m[1] - n[1] * h}"/>`;
        }
        if (N.Arch && N.Arch.on(x.o)) s += N.Arch.planSvg(a, b, n, ow * 0.5); // P: arkinis langas
      } else {
        const dt = N.DOOR_TYPES[x.o.type] || {};
        const d = doorGeom(x);
        if (dt.style === 'opening') {
          s += `<line class="ol oa" x1="${a[0] + n[0] * h}" y1="${a[1] + n[1] * h}" x2="${b[0] + n[0] * h}" y2="${b[1] + n[1] * h}"/><line class="ol oa" x1="${a[0] - n[0] * h}" y1="${a[1] - n[1] * h}" x2="${b[0] - n[0] * h}" y2="${b[1] - n[1] * h}"/>`;
          if (N.Arch && N.Arch.on(x.o)) s += N.Arch.planSvg(a, b, n, ow); // P: arka – brūkšninis lankas (p-architektura-formos.js)
        } else if (dt.style === 'sliding' || dt.style === 'garage') {
          const q = dt.style === 'garage' ? 0 : t / 2 + 4;
          s += `<line class="ol lf${dt.style === 'garage' ? ' oa' : ''}" x1="${a[0] + d.sv[0] * q - u[0] * (dt.style === 'garage' ? 0 : ow * 0.3)}" y1="${a[1] + d.sv[1] * q - u[1] * (dt.style === 'garage' ? 0 : ow * 0.3)}" x2="${b[0] + d.sv[0] * q - u[0] * (dt.style === 'garage' ? 0 : ow * 0.3)}" y2="${b[1] + d.sv[1] * q - u[1] * (dt.style === 'garage' ? 0 : ow * 0.3)}"/>`;
        } else if (dt.style === 'double') {
          const L2 = ow / 2;
          [[a, 1], [b, -1]].forEach(([hp]) => {
            const tip = [hp[0] + d.sv[0] * L2, hp[1] + d.sv[1] * L2];
            const mid = [c[0], c[1]];
            s += `<line class="ol lf" x1="${hp[0]}" y1="${hp[1]}" x2="${tip[0]}" y2="${tip[1]}"/>`;
            s += `<path class="oa" d="M${tip[0]} ${tip[1]}A${L2} ${L2} 0 0 ${arcSweep(hp, tip, mid)} ${mid[0]} ${mid[1]}"/>`;
          });
        } else {
          const tip = [d.hinge[0] + d.sv[0] * ow, d.hinge[1] + d.sv[1] * ow];
          s += `<line class="ol lf" x1="${d.hinge[0]}" y1="${d.hinge[1]}" x2="${tip[0]}" y2="${tip[1]}"/>`;
          s += `<path class="oa" d="M${tip[0]} ${tip[1]}A${ow} ${ow} 0 0 ${arcSweep(d.hinge, tip, d.other)} ${d.other[0]} ${d.other[1]}"/>`;
        }
      }
      out += s + '</g>';
    });
    // pusės aukšto lygiai: pakopos prie durų (p-architektura.js)
    if (N.Arch && N.Arch.flights) N.Arch.flights(p, li).forEach((f) => {
      const q = N.Arch.flightPts(f), P = (al, ac) => [f.c[0] + f.u[0] * al + f.n[0] * ac, f.c[1] + f.u[1] * al + f.n[1] * ac];
      let g = `<polygon points="${q.map((v) => v.join(',')).join(' ')}" style="fill:#f4efe6;stroke:#6b6b6b;stroke-width:1;vector-effect:non-scaling-stroke"/>`;
      for (let k = 1; k < f.steps; k++) { const A1 = P(-f.w / 2, f.t / 2 + k * f.tread), B1 = P(f.w / 2, f.t / 2 + k * f.tread); g += `<line x1="${A1[0]}" y1="${A1[1]}" x2="${B1[0]}" y2="${B1[1]}" style="stroke:#6b6b6b;stroke-width:1;vector-effect:non-scaling-stroke"/>`; }
      out += `<g class="arch-steps" data-steps="${f.steps}">${g}</g>`;
    });
    // daiktai
    const items = p.items.filter((it) => it.level === li);
    items.sort((a, b) => (N.ITEMS[a.cat] && N.ITEMS[a.cat].model === 'rug' ? -1 : 0) - (N.ITEMS[b.cat] && N.ITEMS[b.cat].model === 'rug' ? -1 : 0));
    items.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c) return;
      if (o.noFurniture && !c.stairs) return;
      const dm = N.itemDims(it);
      const sel = o.sel && o.sel.id === it.id ? ' seli' : '';
      out += `<g data-k="i" data-id="${it.id}" class="it${sel}${c.outdoor ? ' out' : ''}" transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})">${sym(c.sym, dm.w, dm.d, it)}</g>`;
    });
    if (o.fcheck && N.FurnCheck) out += N.FurnCheck.svg(p, li); // baldų patikra (furncheck.js)
    // laiptai iš apačios (anga šiame aukšte)
    p.items.filter((it) => it.level === li - 1 && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs).forEach((it) => {
      const dm = N.itemDims(it);
      out += `<g class="void" transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})"><rect x="${-dm.w / 2}" y="${-dm.d / 2}" width="${dm.w}" height="${dm.d}"/><line x1="${-dm.w / 2}" y1="${-dm.d / 2}" x2="${dm.w / 2}" y2="${dm.d / 2}"/></g>`;
    });
    // P: lifto šachta iš apatinio aukšto (N.Lift, p-architektura-formos.js) – kontūras su įstrižainėmis ir užrašu
    if (N.Lift) N.Lift.list(p).filter((it) => li > (it.level || 0) && li <= +it.liftTo).forEach((it) => {
      const q = N.Lift.foot(it), c = G.centroid(q);
      out += `<g class="void liftshaft" data-lift="${it.id}"><polygon points="${P(q)}"/><line x1="${q[0][0]}" y1="${q[0][1]}" x2="${q[2][0]}" y2="${q[2][1]}"/><line x1="${q[1][0]}" y1="${q[1][1]}" x2="${q[3][0]}" y2="${q[3][1]}"/><text class="lb" x="${c[0]}" y="${c[1]}" style="font-size:${fs(11)}px;text-anchor:middle">${N.t ? N.t('Liftas') : 'Liftas'}</text></g>`;
    });
    // etiketės
    if (o.labels !== false) {
      rooms.forEach((r) => {
        const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
        let c = labelPoint(r.pts);
        const bb = G.bbox(r.pts);
        const minSide = Math.min(bb.w, bb.h);
        let k = N.clamp(minSide * s / 7, 9, 15);
        // GRK-13 (agentas B2): užraše – tas pats plotas kaip plotų lentelėje ir PDF patalpų žiniaraštyje (mansardoje be dalies, žemesnės nei 1,6 m)
        const area = N.Norms && N.Norms.roomArea ? N.Norms.roomArea(p, r) : N.roomNetArea(p, r);
        if (minSide * s < 30) return;
        const avail = bb.w * s - 14;
        let name = r.name || T.name;
        const tw = (t, kk) => t.length * 0.58 * kk;
        // ilgas pavadinimas – pirmiausia į dvi eilutes ties tarpu (ne nukirpti „Tėvų miegam…“), jei patalpa pakankamai aukšta
        let name2 = '';
        if (tw(name, k) > avail && / /.test(name.trim()) && bb.h * s > k * 4.4) {
          const ws = name.trim().split(/\s+/);
          let best = null;
          for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(a.length, b.length); if (!best || m < best.m) best = { a, b, m }; }
          if (best) { const k2 = Math.max(8.5, Math.min(k, avail / (best.m * 0.58))); if (tw(best.a, k2) <= avail && tw(best.b, k2) <= avail) { name = best.a; name2 = best.b; k = k2; } }
        }
        if (!name2 && tw(name, k) > avail) k = Math.max(8.5, avail / (name.length * 0.58));
        while (!name2 && name.length > 4 && tw(name, k) > avail) name = name.slice(0, -2).replace(/\s+$/, '') + '…';
        if (!name2 && name.length <= 4 && tw(name, k) > avail) return;
        const showArea = bb.h * s > k * (name2 ? 4.3 : 3);
        // P4 (I prašymas): etiketė – į laisvą nuo baldų vietą (N.labelSpot, autofurnish.js), kad nelįstų ant baldų ir laiptų
        if (N.labelSpot) { const twp = Math.max(tw(name, k), name2 ? tw(name2, k) : 0, 6 * 0.58 * k), thp = k * ((name2 ? 3.4 : 2.4) + (showArea ? 1.2 : 0)); const q = N.labelSpot(p, r, twp / s, thp / s); if (q) c = q; }
        out += `<text class="lb" x="${c[0]}" y="${c[1] - (name2 ? fs(k * 0.6) : 0)}" style="font-size:${fs(k)}px"><tspan x="${c[0]}" font-weight="600">${esc(name)}</tspan>${name2 ? `<tspan x="${c[0]}" dy="${fs(k * 1.15)}" font-weight="600">${esc(name2)}</tspan>` : ''}${showArea ? `<tspan x="${c[0]}" dy="${fs(k * 1.25)}" class="mu2">${f1(area)} m²${N.Arch && r.floorOff && N.Arch.floorOff(p, r) ? ' · ' + (N.Arch.floorOff(p, r) > 0 ? '+' : '−') + (Math.abs(N.Arch.floorOff(p, r)) / 100).toFixed(2).replace('.', ',') + ' m' : ''}</tspan>` : ''}</text>`;
      });
    }
    return out;
  };
  function arcSweep(center, from, to) {
    const a1 = Math.atan2(from[1] - center[1], from[0] - center[0]);
    const a2 = Math.atan2(to[1] - center[1], to[0] - center[0]);
    let d = a2 - a1;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d > 0 ? 1 : 0;
  }
  /** Taškas etiketei: centroidas, jei viduje, kitaip bbox centras / artimiausias vidinis. */
  function labelPoint(pts) {
    const c = G.centroid(pts);
    if (G.inPoly(c, pts)) return c;
    const bb = G.bbox(pts);
    for (let i = 1; i < 10; i++)
      for (let j = 1; j < 10; j++) {
        const q = [bb.x0 + (bb.w * i) / 10, bb.y0 + (bb.h * j) / 10];
        if (G.inPoly(q, pts)) return q;
      }
    return c;
  }
  N.labelPoint = labelPoint;
  const wallKey = (w) => [w.a[0], w.a[1], w.b[0], w.b[1]].map(Math.round).join('_');
  N.wallKey = wallKey;

  /** Miniatiūros SVG (šablonams, projektų sąrašui). */
  N.thumbSVG = (p, li = 0, size = 220) => {
    const pts = [];
    p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
    if (!pts.length) p.rooms.filter((r) => r.level === li).forEach((r) => r.pts.forEach((v) => pts.push(v)));
    if (!pts.length) return `<svg viewBox="0 0 100 70" class="thumb"></svg>`;
    const bb = G.bbox(pts);
    const pad = Math.max(bb.w, bb.h) * 0.12;
    const vb = [bb.x0 - pad, bb.y0 - pad, bb.w + 2 * pad, bb.h + 2 * pad];
    const sc = size / Math.max(vb[2], vb[3]);
    // Apkarpoma iki viewBox, kad sklypo medžiai ir tvoros nelįstų į kortelės kraštus.
    const cid = 'thc' + (N._thc = (N._thc || 0) + 1);
    return `<svg class="thumb" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="${cid}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}"/></clipPath></defs><g clip-path="url(#${cid})">${N.drawLevel(p, li, { scale: sc, labels: false, noFurniture: false })}</g></svg>`;
  };

  /* ---------- E1.4 judinimo režimas (KELIONE 6): vienu paspaudimu niekas nejuda ----------
     Vienas paspaudimas tik pažymi; tempimas ant daikto ar tuščioje vietoje – stumdo vaizdą (2D) ar suka kamerą (3D).
     Daiktas (baldas, augalas, sodo objektas, anga, siena, kambarys, sija) judinamas tik po dvigubo paspaudimo –
     tada jis „aktyvus“: galima tempti pele, rodyklėmis ir keisti skaičiais skydelyje. Pažymėjus kitą daiktą ar Esc – režimas baigiasi.
     Bendra 2D (plan2d.js) ir 3D (parts3d/e-view.js, f-edit.js). */
  const MM = (N.MoveMode = {
    key: null,
    k(sel) { return sel && sel.kind ? sel.kind + ':' + (sel.id != null ? sel.id : sel.key != null ? sel.key : '') : null; },
    /** Ar šis pažymėjimas (numatytai – dabartinis N.App.sel) yra judinimo režime. */
    is(sel) { if (sel === undefined) sel = N.App && N.App.sel; const k = this.k(sel); return !!k && k === this.key; },
    on(sel) {
      const k = this.k(sel);
      if (!k || k === this.key) return;
      this.key = k;
      this.changed();
    },
    off() { if (this.key == null) return; this.key = null; this.changed(); },
    /** Pažymėjimas pasikeitė ne į aktyvų daiktą – režimas baigiamas. */
    sync(sel) { if (sel === undefined) sel = N.App && N.App.sel; if (this.key != null && this.k(sel) !== this.key) this.off(); },
    changed() {
      const A = N.App;
      if (!A || !A.plan) return;
      A.plan.svg.classList.toggle('movemode', this.key != null);
      A.plan.render();
      if (A.renderPanel && A.sel) A.renderPanel();
    },
    /** Dvigubas paspaudimas: tas pats daiktas paspaustas antrą kartą per 450 ms netoli pirmo paspaudimo. */
    last: null,
    press(sel, x, y) {
      const k = this.k(sel), t = performance.now(), L = this.last;
      this.last = { k, x, y, t };
      if (k && L && L.k === k && t - L.t < 450 && Math.hypot(x - L.x, y - L.y) < 8) { this.last = null; this.on(sel); return true; }
      return false;
    },
  });
  /* E1 (kritikas 1): apsauga nuo užstrigimo – nerealaus dydžio kambarys (pvz. 50 × 40 m) neįdedamas, rodomas aiškus pranešimas.
     Ribos laikinos (tikslūs ribotuvai – E12): kraštinė iki 50 m, plotas iki 1 000 m². */
  N.SIZE_MAX = { side: 5000, area: 1000 * 1e4 };
  /** Matmuo metrais su kableliu: 500 cm → „5“, 455 cm → „4,55“. */
  N.fmtM = (cm) => String(Math.round(cm) / 100).replace('.', ',');
  /** „4,5“, „4.5“, „4,5 m“, „-2“ → 450, 450, 450, −200 (cm); netinkamas – null. */
  N.parseM = (str) => { const t = String(str == null ? '' : str).replace(/\s|m$/g, '').replace(',', '.'); const v = Number(t); return t !== '' && isFinite(v) ? Math.round(v * 100) : null; };
  N.roomSizeErr = (pts) => {
    if (!pts || pts.length < 3 || pts.some((v) => !isFinite(v[0]) || !isFinite(v[1]))) return N.t ? N.t('Netinkami matmenys.') : 'Netinkami matmenys.';
    const bb = G.bbox(pts), A = G.absArea(pts), M = N.SIZE_MAX;
    if (bb.w <= M.side && bb.h <= M.side && A <= M.area) return null;
    const m = (v) => (N.fmtN ? N.fmtN(v / 100, 1) : (v / 100).toFixed(1));
    // kritikas P2: tekstas – tikroji riba (N.Apsaugos.LIM: kambarys iki 150 m², garažas iki 250 m²), ne techninis 1 000 m² saugiklis
    const L = (N.Apsaugos && N.Apsaugos.LIM) || { roomMax: 150e4, garageMax: 250e4 };
    const msg = 'Per didelis kambarys: {w} × {h} m. Kraštinė – iki {s} m, plotas – iki {a} m² (virš {r} m² – tik įspėjimas).';
    const vars = { w: m(bb.w), h: m(bb.h), s: M.side / 100, a: M.area / 1e4, r: (L.roomWarn || 150e4) / 1e4 };
    return N.t ? N.t(msg, vars) : msg.replace(/\{(\w)\}/g, (x, k) => vars[k]);
  };
  // tempimo tipai, kurie vartuose (gateDown) nepaverčiami vaizdo stumdymu: daikto nejudina (vaizdas, piešimas, matavimas,
  // kelių daiktų rėmelis) arba judina tik per aiškią kelių daiktų rankenėlę (ui-kelios.js)
  const NOMOVE = new Set(['pan', 'rect', 'measure', 'box', 'multimove']);
  // K1: tempimai, kurie keičia kambarių formą ar padėtį – sustoja ties sklypo riba (limitDrag)
  const SITE_DRAG = new Set(['moveroom', 'vertex', 'edge', 'movewall']);
  const tr = (x, v) => (N.t ? N.t(x, v) : x);

  /* ---------- Redaktorius ---------- */
  N.Plan2D = class {
    constructor(svg, app) {
      this.svg = svg;
      this.app = app;
      this.view = { x: 0, y: 0, s: 0.6 };
      this.tool = 'select';
      this.toolOpt = {};
      this.drag = null;
      this.hover = null;
      this.cursor = [0, 0];
      this.guides = [];
      this.draft = null; // piešiamas daugiakampis / siena
      this.bg = null; // {url,x,y,cmPerPx,w,h,opacity}
      this.walker = null;
      this.measure = null;
      this.grid = 10;
      this.bind();
    }
    get p() { return this.app.p; }
    get li() { return this.app.level; }

    /* --- koordinatės --- */
    /** Kalibravimo taškas: be tinklelio (tikslus), prisitraukia prie DXF fono galų ir linijų (Alt – be prisitraukimo). */
    calibPt(w, e) {
      this.calibSnap = null;
      const b = this.bg;
      if (!b || !b.segs || (e && e.altKey) || b.level !== this.li) return [w[0], w[1]];
      const k = b.cmPerPx, X = (x) => b.x + (x - b.vx) * k, Y = (y) => b.y + (y - b.vy) * k;
      const tolE = 12 / this.view.s, tolL = 8 / this.view.s;
      let be = null, bl = null;
      const S = b.segs;
      for (let i = 0; i + 3 < S.length; i += 4) {
        const A = [X(S[i]), Y(S[i + 1])], B = [X(S[i + 2]), Y(S[i + 3])];
        for (const q of [A, B]) { const dd = G.dist(q, w); if (dd < tolE && (!be || dd < be.d)) be = { q, d: dd }; }
        const pr = G.proj(A, B, w);
        if (pr.t >= 0 && pr.t <= 1 && pr.d < tolL && (!bl || pr.d < bl.d)) bl = { q: pr.q, d: pr.d };
      }
      if (be) { this.calibSnap = { q: be.q, k: 'end' }; return [be.q[0], be.q[1]]; }
      if (bl) { this.calibSnap = { q: bl.q, k: 'line' }; return [bl.q[0], bl.q[1]]; }
      return [w[0], w[1]];
    }
    toWorld(e) {
      const r = this.svg.getBoundingClientRect();
      return [(e.clientX - r.left - this.view.x) / this.view.s, (e.clientY - r.top - this.view.y) / this.view.s];
    }
    fit(pad = 120) {
      const r = this.svg.getBoundingClientRect();
      const pts = [];
      const ext = this.app.step === 'ext';
      this.p.rooms.filter((q) => (q.level === this.li && !N.isOutdoor(q)) || (ext && N.isOutdoor(q))).forEach((q) => q.pts.forEach((v) => pts.push(v)));
      if (ext && this.p.site) { const S = this.p.site; pts.push([S.x, S.y], [S.x + S.w, S.y + S.d]); }
      if (!pts.length) this.p.rooms.filter((q) => !N.isOutdoor(q)).forEach((q) => q.pts.forEach((v) => pts.push(v)));
      if (!pts.length) this.p.rooms.forEach((q) => q.pts.forEach((v) => pts.push(v)));
      if (!pts.length && this.p.site) { const S = this.p.site; pts.push([S.x, S.y], [S.x + S.w, S.y + S.d]); } // kritika 31 N7: tuščiame lape matoma visa sklypo riba
      if (this.bg) pts.push([this.bg.x, this.bg.y], [this.bg.x + this.bg.w * this.bg.cmPerPx, this.bg.y + this.bg.h * this.bg.cmPerPx]);
      const bb = pts.length ? G.bbox(pts) : { x0: 0, y0: 0, w: 1200, h: 900 };
      const W = Math.max(200, r.width - this.app.insets.l - this.app.insets.r), H = Math.max(200, r.height - this.app.insets.t - this.app.insets.b);
      const s = Math.min(W / (bb.w + 2 * pad), H / (bb.h + 2 * pad), 2.5);
      this.view.s = s;
      this.view.x = this.app.insets.l + (W - bb.w * s) / 2 - bb.x0 * s;
      this.view.y = this.app.insets.t + (H - bb.h * s) / 2 - bb.y0 * s;
      this.render();
    }
    zoom(f, cx, cy) {
      const r = this.svg.getBoundingClientRect();
      if (cx == null) { cx = r.width / 2; cy = r.height / 2; }
      const s2 = N.clamp(this.view.s * f, 0.05, 6);
      const k = s2 / this.view.s;
      this.view.x = cx - (cx - this.view.x) * k;
      this.view.y = cy - (cy - this.view.y) * k;
      this.view.s = s2;
      // greitas atsakas: keičiama tik transformacija, pilnas perpiešimas (šriftai, linijų storiai) – kai sustoja
      this.viewOnly();
      clearTimeout(this._zt);
      if (!this._heavy) this._zt = setTimeout(() => this.render(), 140);
    }

    /* --- prisitraukimas --- */
    snap(pt, opts = {}) {
      // spindulys – ~9 px ekrane, bet ne daugiau 30 cm: mažame mastelyje 12 px buvo ~70 cm (3,5 m garažas „prilipdavo“ prie 4 m)
      const tol = Math.min(9 / this.view.s, 8); // Aruodas (±10 cm): ne daugiau 8 cm (37: 10 cm nuokrypiai; buvo 12, anksčiau 30)
      this.guides = [];
      this.snapInfo = null; // {q, k: end|mid|perp|edge|angle|align|grid} – rodomas žymeklis (braizymas)
      if (opts.free) return [Math.round(pt[0]), Math.round(pt[1])];
      // Shift – kampas kas 15° nuo paskutinio taško, ilgis – tinkleliu
      if (opts.angle && opts.from) {
        const dx = pt[0] - opts.from[0], dy = pt[1] - opts.from[1], L0 = Math.hypot(dx, dy);
        if (L0 > 1) {
          const st = Math.PI / 12, a0 = Math.atan2(dy, dx), a = Math.round(a0 / st) * st;
          const L = Math.max(this.grid, N.round(L0 * Math.cos(a0 - a), this.grid));
          const q = [Math.round(opts.from[0] + Math.cos(a) * L), Math.round(opts.from[1] + Math.sin(a) * L)];
          this.snapInfo = { q, k: 'angle', deg: ((Math.round((-a * 180) / Math.PI) % 360) + 360) % 360, from: opts.from };
          return q;
        }
      }
      const verts = [];
      this.p.rooms.filter((r) => r.level === this.li && r.id !== opts.except).forEach((r) => r.pts.forEach((v) => { if (!opts.skip || !opts.skip.has(v)) verts.push(v); }));
      this.p.walls.filter((w) => w.level === this.li).forEach((w) => verts.push(w.a, w.b));
      if (this.draft && this.draft.pts) this.draft.pts.forEach((v) => verts.push(v));
      // apatinio aukšto kampai
      const below = this.li - 1;
      if (this.li > N.LEVEL_RANGE.min) this.p.rooms.filter((r) => r.level === below && !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => verts.push(v)));
      let best = null;
      for (const v of verts) { const d = G.dist(v, pt); if (d < tol && (!best || d < best.d)) best = { v, d }; }
      if (best) { this.snapInfo = { q: [best.v[0], best.v[1]], k: 'end' }; return [best.v[0], best.v[1]]; }
      // braižant: sienų vidurio taškai ir statmuo iš paskutinio taško į sieną
      if (opts.draw && !opts.noEdge) {
        const g = N.levelGeom(this.p, this.li);
        let bm = null;
        const segs = g.walls.map((w) => [w.a, w.b]); // sujungtos sienos ir kiekvieno kambario kraštinės (vidurys – kambario sienos vidurys)
        this.p.rooms.filter((r) => r.level === this.li && r.id !== opts.except).forEach((r) => r.pts.forEach((v, i) => segs.push([v, r.pts[(i + 1) % r.pts.length]])));
        for (const [a, b] of segs) {
          const m = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)], d = G.dist(m, pt);
          if (d < tol * 0.85 && (!bm || d < bm.d)) bm = { q: m, d };
        }
        if (bm) { this.snapInfo = { q: bm.q, k: 'mid' }; return bm.q; }
        if (opts.from) {
          let bp = null;
          for (const w of g.walls) {
            const pr = G.proj(w.a, w.b, opts.from);
            if (pr.t <= 0.001 || pr.t >= 0.999 || pr.d < 5) continue;
            const q = [Math.round(pr.q[0]), Math.round(pr.q[1])], d = G.dist(q, pt);
            if (d < tol && (!bp || d < bp.d)) bp = { q, d, w };
          }
          if (bp) { this.snapInfo = { q: bp.q, k: 'perp', w: bp.w, from: opts.from }; return bp.q; }
        }
      }
      // ant kraštinių
      if (!opts.noEdge) {
        const g = N.levelGeom(this.p, this.li);
        for (const w of g.walls) {
          const pr = G.proj(w.a, w.b, pt);
          if (pr.t > 0 && pr.t < 1 && pr.d < tol * 0.7) {
            const q = [Math.round(pr.q[0]), Math.round(pr.q[1])];
            if (Math.abs(w.a[0] - w.b[0]) < 0.5) q[1] = N.round(q[1], this.grid);
            else if (Math.abs(w.a[1] - w.b[1]) < 0.5) q[0] = N.round(q[0], this.grid);
            this.snapInfo = { q, k: 'edge' };
            return q;
          }
        }
      }
      let x = N.round(pt[0], this.grid), y = N.round(pt[1], this.grid);
      let bx = null, by = null;
      // e1228: apvalaus kambario daugiakampio tarpiniai kampai nelygiuoja (45 kampai „traukė“ žymeklį iki 8 cm bet kur) – tik kraštiniai taškai
      const mid = new Set();
      this.p.rooms.forEach((r) => {
        if (r.pts.length < 16 || (r.level !== this.li && r.level !== this.li - 1)) return;
        const xs = r.pts.map((v) => v[0]), ys = r.pts.map((v) => v[1]), X = [Math.min(...xs), Math.max(...xs)], Y = [Math.min(...ys), Math.max(...ys)];
        r.pts.forEach((v) => { if (!X.includes(v[0]) && !Y.includes(v[1])) mid.add(v); });
      });
      for (const v of verts) {
        if (mid.has(v)) continue;
        if (Math.abs(v[0] - pt[0]) < tol && (!bx || Math.abs(v[0] - pt[0]) < Math.abs(bx[0] - pt[0]))) bx = v;
        if (Math.abs(v[1] - pt[1]) < tol && (!by || Math.abs(v[1] - pt[1]) < Math.abs(by[1] - pt[1]))) by = v;
      }
      if (bx) { x = bx[0]; this.guides.push(['v', x, bx]); }
      if (by) { y = by[1]; this.guides.push(['h', y, by]); }
      if (opts.ortho && opts.from) {
        // Aruodas (13): ortogonalus pritraukimas tik iki ~6° (buvo ~14° – apskritimo / erkerio 16 kraštinių po 11° visos „ištiesinamos“)
        if (Math.abs(x - opts.from[0]) < Math.abs(y - opts.from[1]) * 0.1) x = opts.from[0];
        else if (Math.abs(y - opts.from[1]) < Math.abs(x - opts.from[0]) * 0.1) y = opts.from[1];
      }
      this.snapInfo = { q: [x, y], k: bx || by ? 'align' : 'grid' };
      return [x, y];
    }

    /* --- įvykiai --- */
    bind() {
      const svg = this.svg;
      svg.addEventListener('pointerdown', (e) => this.gateDown(e));
      svg.addEventListener('pointermove', (e) => this.move(e));
      svg.addEventListener('pointerup', (e) => this.up(e));
      svg.addEventListener('pointercancel', (e) => this.up(e));
      svg.addEventListener('dblclick', (e0) => {
        const e = this.evAt(e0);
        this.dbl(e);
        if (this.tool !== 'select' || this.draft) return;
        this.dblSelect(e);
        if (this.app.sel) MM.on(this.app.sel);
      });
      svg.addEventListener('contextmenu', (e) => e.preventDefault());
      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = svg.getBoundingClientRect();
        if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
        else { this.view.x -= e.deltaX; this.viewSoon(); }
      }, { passive: false });
    }
    /** E1.4: paspaudimas per visą apgaubtų down() grandinę (kitų modulių tempimai – sodo objektai, virtuvė, sijos…),
        po jo – vartai: įrankiu „Žymėti“ daiktas tempiamas tik judinimo režime (dukart paspaudus), kitaip – stumdomas vaizdas. */
    gateDown(e) {
      const A = this.app;
      // J6: ėjimo režime paspaudimas mini plane – nueiti / persikelti (ne žymėti, matmenų nerodyti); tempiant – plano slinkimas
      if (A.walking && e.button === 0 && !this.spaceDown && A.walkToPlan) {
        try { this.svg.setPointerCapture(e.pointerId); } catch (_) { /* neprivaloma */ }
        this._walkDown = { x: e.clientX, y: e.clientY, w: this.toWorld(e) };
        this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, click: false, gated: true, walkTap: true };
        return;
      }
      if (this.tool !== 'select' || e.button !== 0 || this.spaceDown || A.locked || A.engPlace) return this.down(e);
      MM.sync(); // pažymėjimas pasikeitė kitur (sąrašas, Esc) – ankstesnis aktyvus daiktas nebeaktyvus
      this.down(e);
      const moving = this.siteDrag || (this.drag && !NOMOVE.has(this.drag.type));
      if (MM.press(A.sel, e.clientX, e.clientY)) { // antras greitas paspaudimas – aktyvuota, tempimas leidžiamas iškart
        if (this.dblSelect(this.evAt(e))) { this.siteDrag = null; this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, click: false, gated: true }; }
        return;
      }
      MM.sync();
      if (!moving || MM.is(A.sel)) return;
      // neaktyvus daiktas: niekas nejuda – tempimas stumdo planą, pažymėjimas lieka
      this.siteDrag = null;
      this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, click: false, gated: true };
    }
    /** Įvykis su tikruoju elementu po žymekliu: su rodyklės fiksavimu (setPointerCapture) click / dblclick taikinys – visas SVG;
        rankenėlės, atsiradusios po antro paspaudimo, praleidžiamos. */
    evAt(e0) {
      const svg = this.svg;
      const tg = (document.elementsFromPoint ? document.elementsFromPoint(e0.clientX, e0.clientY) : [document.elementFromPoint(e0.clientX, e0.clientY)]).find((x) => x && svg.contains(x) && !(x.closest && x.closest('[data-k="h"]')));
      return { target: tg || e0.target, clientX: e0.clientX, clientY: e0.clientY, shiftKey: e0.shiftKey, altKey: e0.altKey, preventDefault: () => e0.preventDefault && e0.preventDefault() };
    }
    /** Dukart paspaustas lubinis šviestuvas (vienu paspaudimu jis „praleidžiamas“) – pažymimas jis pats. true – pažymėjimas pakeistas. */
    dblSelect(e) {
      this._ceilOk = true;
      const h = this.hit(e);
      this._ceilOk = false;
      if (!(h && h.kind === 'item' && this.isCeil(e.target && e.target.closest && e.target.closest('[data-k]')) && MM.k(h) !== MM.k(this.app.sel))) return false;
      this.app.select(h);
      MM.on(h);
      return true;
    }
    hit(e) {
      let el = e.target && e.target.closest ? e.target.closest('[data-k]') : null;
      if (!el) return null;
      // E1 (kritikas 8): lubinis šviestuvas ar detektorius vienu paspaudimu nepažymimas – paspaudimas „praeina“ į tai, kas po juo
      // (kambarys, baldas); pats šviestuvas pažymimas dukart paspaudus (dbl → this._ceilOk)
      if (!this._ceilOk && this.isCeil(el) && e.clientX != null && document.elementsFromPoint) {
        el = document.elementsFromPoint(e.clientX, e.clientY).map((x) => (x.closest ? x.closest('[data-k]') : null)).find((x) => x && this.svg.contains(x) && !this.isCeil(x)) || null;
        if (!el) return null;
      }
      const k = el.dataset.k;
      if (k === 'w') return { kind: 'wall', key: el.dataset.key };
      if (k === 'h') return { kind: 'handle', h: el.dataset.h, i: +el.dataset.i };
      if (k === 'e') return { kind: 'eng', id: el.dataset.id };
      if (k === 'sup') return { kind: 'support', id: el.dataset.id }; // V2-E5: sija ar kolona (tarpatramis.js)
      if (k === 'x') return { kind: el.dataset.kind, id: el.dataset.id, level: this.li }; // E3.4: papildomi objektai (plan-ext.js; nuovaža)
      return { kind: { r: 'room', i: 'item', o: 'opening' }[k], id: el.dataset.id };
    }
    isCeil(el) {
      if (!el || el.dataset.k !== 'i') return false;
      const it = this.p && this.p.items.find((q) => q.id === el.dataset.id), c = it && N.ITEMS[it.cat];
      return !!(c && c.ceiling);
    }
    down(e) {
      if (this.app.locked) return;
      this.svg.setPointerCapture(e.pointerId);
      const w = this.toWorld(e);
      this.cursor = w;
      const btn = e.button;
      if (btn === 1 || btn === 2 || this.spaceDown) {
        this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y };
        return;
      }
      const t = this.tool;
      if (t === 'select') return this.downSelect(e, w);
      if (N.PlanExt && N.PlanExt.down && N.PlanExt.down(this, t, w, e)) return; // E3.3 / E3.4: slaptas kambarys, nuovaža (plan-ext.js)
      if (t === 'room' || t === 'zone') {
        const a = this.snap(w, { free: e.altKey, draw: true });
        this.drag = { type: 'rect', a, b: a };
        return;
      }
      if (t === 'poly' || t === 'zonepoly') return this.clickPoly(w, e);
      if (t === 'wall') return this.clickWall(w, e);
      if (t === 'door' || t === 'window') return this.placeOpening(w);
      if (t === 'place') return this.placeItem(w, e);
      if (t === 'calib') {
        // mastelis dviem taškais: spustelėti du taškus (arba tempti liniją); taškai – be tinklelio, prisitraukia prie DXF linijų
        const a = this.calibPt(w, e);
        if (this.calibA) {
          const A = this.calibA;
          this.calibA = null; this.measure = { a: A, b: a };
          this.render();
          if (G.dist(A, a) > 5) this.app.calibrate(A, a);
          return;
        }
        this.drag = { type: 'measure', a, b: a };
        this.measure = { a, b: a };
        return;
      }
      if (t === 'measure') {
        const a = this.snap(w, { free: e.altKey });
        this.drag = { type: 'measure', a, b: a };
        this.measure = { a, b: a };
        return;
      }
      if (t === 'walkpin') { this.app.startWalkAt(w); return; }
      if ((t === 'beam' || t === 'column') && N.Span) { N.Span.toolClick(this.app, t, w, e.shiftKey); return; } // V2-E5: sija / kolona ranka
    }
    nearWall(w) {
      const g = N.levelGeom(this.p, this.li);
      let best = null, bd = Infinity;
      for (const wl of g.walls) {
        const d = G.proj(wl.a, wl.b, w).d;
        const tol = wl.t / 2 + 6 / this.view.s;
        if (d < tol && d < bd) { bd = d; best = wl; }
      }
      return best;
    }
    downSelect(e, w) {
      if (this.app.engPlace && N.Eng) { N.Eng.placeAt(this.app, w, e.altKey); return; }
      let h = this.hit(e);
      const p = this.p;
      if ((!h || h.kind === 'room') && !e.altKey) {
        const wl = this.nearWall(w);
        if (wl) h = { kind: 'wall', key: N.wallKey(wl) };
      }
      if (h && h.kind === 'handle') {
        const sel = this.app.sel;
        if (h.h === 'v') this.drag = { type: 'vertex', room: sel.id, i: h.i, start: w, orig: N.clone(p.rooms), origO: N.clone(p.openings) };
        else if (h.h === 'e') this.drag = { type: 'edge', room: sel.id, i: h.i, start: w, orig: N.clone(p.rooms), origO: N.clone(p.openings), origI: N.clone(p.items) };
        else if (h.h === 'rot') this.drag = { type: 'rotate', id: sel.id, start: w };
        else if (h.h === 'ow') this.drag = { type: 'owidth', id: sel.id, side: h.i, start: w };
        else if (h.h === 'iw') this.drag = { type: 'iresize', id: sel.id, side: h.i, start: w, orig: N.clone(p.items.find((q) => q.id === sel.id)) };
        else if (h.h === 'fw') this.drag = { type: 'fwall', id: sel.id, end: h.i, start: w, orig: N.clone(p.walls.find((q) => q.id === sel.id)) };
        return;
      }
      if (!h) {
        this.app.select(null);
        this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, click: true };
        return;
      }
      if (h.kind === 'eng') {
        const q = N.Eng && N.Eng.find(p, h.id);
        this.app.select(h);
        if (q) this.drag = { type: 'moveeng', id: h.id, start: w, orig: [q.x, q.y] };
        return;
      }
      if (h.kind === 'wall') {
        const g = N.levelGeom(p, this.li);
        const wl = g.walls.find((q) => N.wallKey(q) === h.key);
        if (!wl) return;
        if (!wl.derived) {
          this.app.select({ kind: 'fwall', id: wl.id });
          this.drag = { type: 'movefw', id: wl.id, start: w, orig: N.clone(p.walls.find((q) => q.id === wl.id)) };
        } else {
          this.app.select({ kind: 'wall', key: h.key, wall: wl });
          this.drag = { type: 'movewall', wall: wl, start: w, orig: N.clone(p.rooms), origO: N.clone(p.openings), origI: N.clone(p.items) };
        }
        return;
      }
      this.app.select(h);
      if (h.kind === 'support' && N.Span && !this.app.locked) { this.drag = N.Span.dragStart(p, h.id, w); return; } // V2-E5: sijos / kolonos tempimas
      if (h.kind === 'room') {
        const r = p.rooms.find((q) => q.id === h.id);
        const inside = p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts)).map((it) => it.id);
        const g = N.levelGeom(p, r.level);
        const ops = g.openings.filter((x) => x.wall && x.wall.rooms && x.wall.rooms.length === 1 && x.wall.rooms[0] === r.id).map((x) => x.o.id);
        this.drag = { type: 'moveroom', id: h.id, start: w, orig: N.clone(r), inside, ops, origI: N.clone(p.items), origO: N.clone(p.openings) };
      } else if (h.kind === 'item') {
        const it = p.items.find((q) => q.id === h.id);
        this.drag = { type: 'moveitem', id: h.id, start: w, orig: N.clone(it) };
      } else if (h.kind === 'opening') {
        this.drag = { type: 'moveopen', id: h.id, start: w };
      }
    }
    move(e) { return this.moveAt(e, this.toWorld(e)); }
    /** Žymeklio judesys pasaulio taške w; inner – bandomasis žingsnis iš limitDrag (be ribos tikrinimo). Kiti moduliai apgaubia move(e), ne šį. */
    moveAt(e, w, inner) {
      this.cursor = w;
      this.shift = e.shiftKey; this.alt = e.altKey; // braizymas: Shift – kampas kas 15°, Alt – be prisitraukimo
      if (this.typed) this.renderType();
      this.app.onCursor(w);
      const d = this.drag;
      const p = this.p;
      if (!d && this.tool === 'calib') {
        const q = this.calibPt(w, e);
        if (this.calibA) this.measure = { a: this.calibA, b: q };
        return this.renderSoon();
      }
      if (!d) {
        if (this.tool === 'beam' || this.tool === 'column' || this.tool === 'door' || this.tool === 'window' || this.tool === 'place' || this.draft || this.tool === 'room' || this.tool === 'zone' || this.tool === 'poly' || this.tool === 'zonepoly' || this.tool === 'wall' || this.app.engPlace) this.renderSoon();
        return;
      }
      const dx = w[0] - (d.start ? d.start[0] : 0), dy = w[1] - (d.start ? d.start[1] : 0);
      const lim = !inner && SITE_DRAG.has(d.type) && d.start && N.Apsaugos && N.Apsaugos.shapeBad;
      if (lim && !d.info) d.info = N.Apsaugos.shapeInfo(p, this.li); // tempimo pradžios būsena (dar nepajudinta)
      switch (d.type) {
        case 'pan':
          this.view.x = d.vx + e.clientX - d.sx; this.view.y = d.vy + e.clientY - d.sy;
          if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 3) d.click = false;
          return this.viewSoon(); // tik transformacija – plano turinys nesikeičia
        case 'rect': case 'measure':
          d.b = this.tool === 'calib' ? this.calibPt(w, e) : this.snap(w, { free: e.altKey, draw: true });
          if (d.type === 'measure') this.measure = { a: d.a, b: d.b };
          break;
        case 'moveroom': {
          const r = p.rooms.find((q) => q.id === d.id);
          // prisitraukimas pagal pirmą viršūnę
          const first = [d.orig.pts[0][0] + dx, d.orig.pts[0][1] + dy];
          const sn = e.altKey ? [Math.round(first[0]), Math.round(first[1])] : this.snap(first, { except: d.id, noEdge: true });
          let ddx = sn[0] - d.orig.pts[0][0], ddy = sn[1] - d.orig.pts[0][1];
          // bandome prisitraukti ir kitomis viršūnėmis
          if (!e.altKey) {
            const tol = 12 / this.view.s;
            let bestx = null, besty = null;
            const verts = [];
            p.rooms.filter((q) => q.level === r.level && q.id !== r.id).forEach((q) => q.pts.forEach((v) => verts.push(v)));
            d.orig.pts.forEach((v) => {
              const q = [v[0] + dx, v[1] + dy];
              verts.forEach((t) => {
                if (Math.abs(t[0] - q[0]) < tol && (!bestx || Math.abs(t[0] - q[0]) < Math.abs(bestx))) bestx = t[0] - v[0] - dx;
                if (Math.abs(t[1] - q[1]) < tol && (!besty || Math.abs(t[1] - q[1]) < Math.abs(besty))) besty = t[1] - v[1] - dy;
              });
            });
            ddx = bestx != null ? dx + bestx : N.round(dx, this.grid);
            ddy = besty != null ? dy + besty : N.round(dy, this.grid);
          }
          r.pts = d.orig.pts.map((v) => [Math.round(v[0] + ddx), Math.round(v[1] + ddy)]);
          d.inside.forEach((id) => { const it = p.items.find((q) => q.id === id), o = d.origI.find((q) => q.id === id); if (it && o) { it.x = o.x + ddx; it.y = o.y + ddy; } });
          d.ops.forEach((id) => { const it = p.openings.find((q) => q.id === id), o = d.origO.find((q) => q.id === id); if (it && o) { it.x = o.x + ddx; it.y = o.y + ddy; } });
          this.app.changed(true);
          break;
        }
        case 'vertex': {
          const r0 = d.orig.find((q) => q.id === d.room);
          const v0 = r0.pts[d.i];
          const v1 = this.snap([v0[0] + dx, v0[1] + dy], { free: e.altKey, except: d.room });
          // perkeliame sutampančias kitų kambarių viršūnes
          p.rooms.forEach((q, qi) => {
            if (q.level !== this.li) return;
            const o = d.orig[qi];
            q.pts = o.pts.map((v) => (Math.abs(v[0] - v0[0]) < 0.5 && Math.abs(v[1] - v0[1]) < 0.5 ? [v1[0], v1[1]] : v.slice()));
          });
          this.app.changed(true);
          break;
        }
        case 'edge': {
          const r0 = d.orig.find((q) => q.id === d.room);
          const A = r0.pts[d.i], B = r0.pts[(d.i + 1) % r0.pts.length];
          this.moveSegment(d, A, B, dx, dy, e);
          break;
        }
        case 'movewall':
          this.moveSegment(d, d.wall.a, d.wall.b, dx, dy, e);
          break;
        case 'movesup':
          if (N.Span && N.Span.dragTo(p, d, w)) this.app.changed(true);
          break;
        case 'moveeng':
          if (Math.abs(dx) + Math.abs(dy) < 2 / this.view.s && !d.moved) break;
          d.moved = true;
          N.Eng.dragTo(p, d, w, e.altKey);
          this.app.changed(true);
          break;
        case 'moveitem': {
          const it = p.items.find((q) => q.id === d.id);
          let x = d.orig.x + dx, y = d.orig.y + dy;
          const c = N.ITEMS[it.cat];
          const r = this.snapItem(it, [x, y], e.altKey);
          it.x = r.x; it.y = r.y; if (r.rot != null) it.rot = r.rot;
          this.app.changed(true);
          break;
        }
        case 'moveopen': {
          const o = p.openings.find((q) => q.id === d.id);
          const sn = this.nearestWall(w, o.w);
          if (sn) { o.x = sn.c[0]; o.y = sn.c[1]; }
          this.app.changed(true);
          break;
        }
        case 'owidth': {
          const o = p.openings.find((q) => q.id === d.id);
          const x = N.levelGeom(p, this.li).openings.find((q) => q.o.id === o.id);
          if (!x || !x.wall) break;
          const fr = N.openingFrame(x);
          const t = (w[0] - fr.c[0]) * fr.u[0] + (w[1] - fr.c[1]) * fr.u[1];
          const nw = N.clamp(N.round(Math.abs(t) * 2, 5), 30, o.kind === 'window' ? N.WIN_MAX.w : 600);
          o.w = Math.min(nw, x.L - 10);
          this.app.changed(true);
          break;
        }
        case 'rotate': {
          const it = p.items.find((q) => q.id === d.id);
          let a = (Math.atan2(w[1] - it.y, w[0] - it.x) * 180) / Math.PI + 90;
          if (!e.altKey) a = N.round(a, 15);
          it.rot = ((a % 360) + 360) % 360;
          this.app.changed(true);
          break;
        }
        case 'iresize': {
          const it = p.items.find((q) => q.id === d.id);
          const o = d.orig;
          const a = ((o.rot || 0) * Math.PI) / 180;
          const lv = G.rot([w[0] - o.x, w[1] - o.y], -a);
          const dm = N.itemDims(o);
          if (d.side === 0) it.w = N.clamp(N.round(Math.abs(lv[0]) * 2, 5), 20, 2000);
          else it.d = N.clamp(N.round(Math.abs(lv[1]) * 2, 5), 20, 2000);
          this.app.changed(true);
          break;
        }
        case 'movefw': {
          const wl = p.walls.find((q) => q.id === d.id);
          const ddx = N.round(dx, this.grid), ddy = N.round(dy, this.grid);
          wl.a = [d.orig.a[0] + ddx, d.orig.a[1] + ddy]; wl.b = [d.orig.b[0] + ddx, d.orig.b[1] + ddy];
          this.app.changed(true);
          break;
        }
        case 'fwall': {
          const wl = p.walls.find((q) => q.id === d.id);
          const other = d.end === 0 ? wl.b : wl.a;
          const q = this.snap(w, { free: e.altKey, ortho: !e.shiftKey, from: other });
          if (d.end === 0) wl.a = q; else wl.b = q;
          this.app.changed(true);
          break;
        }
      }
      if (lim) this.limitDrag(e, w, d);
      this.renderSoon();
    }
    /** K1 / P2: tempimas sustoja ties sklypo riba (ir kraštinių santykio / koridoriaus ilgio riba) – didžiausia leistina tempimo dalis
        (dvejetainė paieška tarp pradžios ir žymeklio), plane – užrašas „Toliau – sklypo riba“. */
    limitDrag(e, w, d) {
      const A = N.Apsaugos, p = this.p;
      const bad = A.shapeBad(p, this.li, d.info);
      if (!bad) { d.stop = null; return; }
      const s0 = d.start, at = (t) => [s0[0] + (w[0] - s0[0]) * t, s0[1] + (w[1] - s0[1]) * t];
      const app = this.app, ch = app.changed;
      app.changed = () => {};
      let lo = 0;
      try {
        let hi = 1;
        for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; this.moveAt(e, at(m), true); if (A.shapeBad(p, this.li, d.info)) hi = m; else lo = m; }
        this.moveAt(e, at(lo), true);
        if (A.shapeBad(p, this.li, d.info)) this.moveAt(e, at(0), true);
      } finally { app.changed = ch; }
      this.cursor = w;
      d.stop = { why: bad.why, at: w.slice(), r: bad.r.id };
      app.changed(true);
    }
    /** E3.2: sienos atkarpos A–B pastūmimas statmenai (tempiant sieną arba skaičiumi „Pastumti statmenai“).
        Keičiami tik kambariai, kurių kraštinė guli ant šios atkarpos (bendra siena – abu): vienas mažėja, kitas didėja.
        Ilgesnė kraštinė (9 m siena prie 1 m sienos) padalijama ties atkarpos galais – susidaro laiptelis (koridorius).
        Galai slysta kaimyninėmis kraštinėmis (penkiakampio nuožulni siena lieka tiesi); jei kraštinės nesutampa – statmenai.
        Kambarys neapverčiamas ir nesutraukiamas (< 0,5 m²) – tada lieka paskutinė gera padėtis; grąžina false. */
    moveSegment(d, A, B, dx, dy, e) {
      const p = this.p;
      const L = G.dist(A, B) || 1;
      const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]];
      let k = dx * n[0] + dy * n[1];
      const tol = 0.6;
      const onLine = (v) => Math.abs((v[0] - A[0]) * n[0] + (v[1] - A[1]) * n[1]) < tol;
      const tOf = (v) => (v[0] - A[0]) * u[0] + (v[1] - A[1]) * u[1];
      const onSeg = (v) => onLine(v) && tOf(v) > -tol && tOf(v) < L + tol;
      const same = (a, b) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;
      // kambariai su kraštine ant atkarpos (persidengimas > 1 cm)
      const owners = new Set();
      p.rooms.forEach((q, qi) => {
        const o = d.orig[qi];
        if (!o || q.level !== this.li || !o.pts || o.pts.length < 3) return;
        o.pts.forEach((a, i) => {
          const b = o.pts[(i + 1) % o.pts.length];
          if (!onLine(a) || !onLine(b)) return;
          const t0 = Math.min(tOf(a), tOf(b)), t1 = Math.max(tOf(a), tOf(b));
          if (Math.min(t1, L) - Math.max(t0, 0) > 1) owners.add(qi);
        });
      });
      if (!e.altKey) {
        // prisitraukimas prie kitų linijų (be pačių judinamų taškų)
        const skip = new Set();
        p.rooms.forEach((q, qi) => { const o = d.orig[qi]; if (!o || q.level !== this.li) return; o.pts.forEach((v, vi) => { if (onSeg(v) && q.pts[vi]) skip.add(q.pts[vi]); }); });
        const mid = [(A[0] + B[0]) / 2 + n[0] * k, (A[1] + B[1]) / 2 + n[1] * k];
        const sn = this.snap(mid, { noEdge: true, skip });
        const k2 = (sn[0] - (A[0] + B[0]) / 2) * n[0] + (sn[1] - (A[1] + B[1]) / 2) * n[1];
        k = this.guides.length ? k2 : N.round(k, this.grid);
      }
      const mv = [n[0] * k, n[1] * k];
      // savininkų poligonai su įterptais atkarpos galais (jei galas – kraštinės viduje)
      const polys = new Map();
      owners.forEach((qi) => {
        const src = d.orig[qi].pts, out = [];
        src.forEach((a, i) => {
          const b = src[(i + 1) % src.length];
          out.push(a.slice());
          if (!onLine(a) || !onLine(b)) return;
          const ta = tOf(a), tb = tOf(b), ins = [A, B].filter((P) => { const tp = tOf(P); return tp > Math.min(ta, tb) + tol && tp < Math.max(ta, tb) - tol; });
          ins.sort((P, Q) => Math.abs(tOf(P) - ta) - Math.abs(tOf(Q) - ta)).forEach((P) => out.push(P.slice()));
        });
        polys.set(qi, out);
      });
      // galo P nauja vieta: slysta kampo kraštinėmis (ne ant atkarpos tiesės), jei jos visos lygiagrečios
      const endPos = (P) => {
        const dirs = [];
        polys.forEach((pts) => pts.forEach((v, i) => {
          if (!same(v, P)) return;
          [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]].forEach((w) => {
            if (onLine(w)) return;
            const l = G.dist(P, w); if (l > 0.5) dirs.push([(w[0] - P[0]) / l, (w[1] - P[1]) / l]);
          });
        }));
        const d0 = dirs[0];
        if (d0 && dirs.every((q) => Math.abs(q[0] * d0[1] - q[1] * d0[0]) < 0.02)) {
          const dn = d0[0] * n[0] + d0[1] * n[1];
          if (Math.abs(dn) > 0.2) return [P[0] + d0[0] * (k / dn), P[1] + d0[1] * (k / dn)];
        }
        return [P[0] + mv[0], P[1] + mv[1]];
      };
      const PA = endPos(A), PB = endPos(B);
      const moved = (v) => (same(v, A) ? PA : same(v, B) ? PB : [v[0] + mv[0], v[1] + mv[1]]);
      const R = (v) => [Math.round(v[0]), Math.round(v[1])];
      const next = new Map();
      polys.forEach((pts, qi) => {
        if (!k) { next.set(qi, d.orig[qi].pts.map((v) => v.slice())); return; }
        const res = [], m = pts.length;
        pts.forEach((v, i) => {
          if (!onSeg(v)) { res.push(v.slice()); return; }
          // galas, už kurio kraštinė tęsiasi ta pačia tiese – lieka ir nejudantis taškas (laiptelis)
          const pv = pts[(i + m - 1) % m], nx = pts[(i + 1) % m];
          const outP = onLine(pv) && !onSeg(pv), outN = onLine(nx) && !onSeg(nx);
          if (outP) res.push(v.slice());
          res.push(R(moved(v)));
          if (outN) res.push(v.slice());
        });
        // be pasikartojančių taškų
        next.set(qi, res.filter((v, i) => !same(v, res[(i + 1) % res.length])));
      });
      // apsauga: kambarys neapsiverčia ir nesusitraukia
      for (const [qi, pts] of next) {
        const a0 = G.area(d.orig[qi].pts), a1 = G.area(pts);
        if (pts.length < 3 || Math.sign(a0) !== Math.sign(a1) || Math.abs(a1) < 0.5e4) return false;
      }
      p.rooms.forEach((q, qi) => {
        if (q.level !== this.li || !d.orig[qi]) return;
        q.pts = next.has(qi) ? next.get(qi) : d.orig[qi].pts.map((v) => v.slice());
      });
      p.openings.forEach((q, qi) => {
        const o = d.origO[qi];
        if (!o || q.level !== this.li) return;
        const pr = G.proj(A, B, [o.x, o.y]);
        if (pr.d < 30 && pr.t > 0 && pr.t < 1) { q.x = o.x + mv[0]; q.y = o.y + mv[1]; } else { q.x = o.x; q.y = o.y; }
      });
      if (d.origI) p.items.forEach((q, qi) => {
        const o = d.origI[qi];
        const c = N.ITEMS[q.cat];
        if (!o || q.level !== this.li || !c || !c.wall) return;
        const dm = N.itemDims(o);
        const pr = G.proj(A, B, [o.x, o.y]);
        if (pr.d < dm.d / 2 + 30 && pr.t > 0 && pr.t < 1) { q.x = o.x + mv[0]; q.y = o.y + mv[1]; }
      });
      d.moved = !!k;
      d.mid2 = [(PA[0] + PB[0]) / 2, (PA[1] + PB[1]) / 2];
      this.app.changed(true);
      return true;
    }
    /** E3.2: pastumtos bendros sienos naujas raktas (siena per tašką mid lygiagreti u) – pažymėjimas ir judinimo režimas išlieka. */
    reselWall(mid, u) {
      const A = this.app, g = N.levelGeom(this.p, this.li);
      const nw = g.walls.find((q) => { if (!q.derived) return false; const L = G.dist(q.a, q.b) || 1, c = Math.abs(((q.b[0] - q.a[0]) * u[1] - (q.b[1] - q.a[1]) * u[0]) / L); return c < 0.02 && G.proj(q.a, q.b, mid).d < 1.5; });
      if (!nw) return null;
      const was = MM.is(A.sel);
      A.sel = { kind: 'wall', key: N.wallKey(nw), wall: nw };
      if (was) MM.key = MM.k(A.sel);
      return nw;
    }
    up(e) {
      const d = this.drag;
      this.drag = null;
      this.guides = [];
      if (!d) return;
      if (d.type === 'pan' && d.walkTap) { // J6: neištempus (< 6 px) – eiti į paspaustą tašką šio plano aukšte
        const wd = this._walkDown; this._walkDown = null;
        if (wd && e && Math.hypot(e.clientX - wd.x, e.clientY - wd.y) < 6) this.app.walkToPlan(wd.w, this.li);
        else this.viewOnly();
        return;
      }
      if (d.type === 'pan') { if (d.click) this.app.select(null); else this.viewOnly(); return; }
      if (d.type === 'rect') {
        const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), x1 = Math.max(d.a[0], d.b[0]), y1 = Math.max(d.a[1], d.b[1]);
        const shp = this.tool === 'room' && this.toolOpt.shape && N.ArchShapes ? this.toolOpt.shape : null; // P: formos (p-architektura-formos.js)
        if (x1 - x0 >= 50 && y1 - y0 >= 50) this.app.addRoom(shp ? N.ArchShapes.pts(shp, x0, y0, x1, y1, this.p, this.li) : G.rectPts(x0, y0, x1 - x0, y1 - y0), this.tool === 'zone');
        else if (this.toolOpt.preset) {
          const [pw, ph] = this.toolOpt.preset;
          this.app.addRoom(G.rectPts(d.a[0], d.a[1], pw, ph), this.tool === 'zone');
        }
        this.render();
        return;
      }
      if (d.type === 'measure') {
        if (this.tool === 'calib' && G.dist(d.a, d.b) > 5) this.app.calibrate(d.a, d.b);
        else if (this.tool === 'calib') { this.calibA = d.a; this.app.toast(N.t ? N.t('Dabar spustelėkite antrą tašką.') : 'Dabar spustelėkite antrą tašką.'); }
        this.render();
        return;
      }
      // T40: pertvaros neišstumiame už namo ribų – grąžiname, kur buvo (jei ji buvo viduje)
      if ((d.type === 'movefw' || d.type === 'fwall') && d.orig && N.partitionOutside) {
        const wl = this.p.walls.find((q) => q.id === d.id), out = wl ? N.partitionOutside(this.p, wl) : 0;
        if (out > 5 && N.partitionOutside(this.p, d.orig) <= 5) {
          wl.a = d.orig.a.slice(); wl.b = d.orig.b.slice();
          this.app.changed(true);
          this.app.toast(this.app.outsideMsg(out));
          this.render();
          return;
        }
      }
      if (d.type === 'movesup' && N.Span && N.Span.dragEnd(this.app, d)) { this.app.commit(); this.render(); return; } // V2-E5
      if (d.type === 'movewall' && d.mid2) { const L = G.dist(d.wall.a, d.wall.b) || 1; this.reselWall(d.mid2, [(d.wall.b[0] - d.wall.a[0]) / L, (d.wall.b[1] - d.wall.a[1]) / L]); }
      if (d.stop && d.stop.why === 'site') { const rr = this.p.rooms.find((q) => q.id === d.stop.r); this.app.toast(tr('„{n}“ sustabdytas ties sklypo riba – už sklypo statyti negalima.', { n: rr ? N.roomLabel ? N.roomLabel(rr, this.p) : rr.name : '' })); }
      if (['moveroom', 'vertex', 'edge', 'movewall', 'moveitem', 'moveopen', 'owidth', 'rotate', 'iresize', 'movefw', 'fwall'].includes(d.type) || (d.type === 'moveeng' && d.moved)) {
        this.app.commit();
      }
      this.render();
    }
    dbl(e) {
      if (this.draft && (this.tool === 'poly' || this.tool === 'zonepoly')) { this.finishPoly(); return; }
      if (this.draft && this.tool === 'wall') { this.draft = null; this.render(); return; }
      const h = this.hit(e);
      if (h && h.kind === 'room') this.app.focusName();
    }
    key(e) {
      if (e.key === 'Shift' && (this.draft || this.typeMode())) { this.shift = true; this.renderSoon(); }
      if (this.typeKey(e)) return true;
      if (e.key === 'Escape') {
        if (this.draft) { this.draft = null; this.render(); return true; }
        if (this.tool !== 'select') { this.app.setTool('select'); return true; }
        if (MM.key != null) { MM.off(); return true; } // E1.4: pirmas Esc baigia judinimo režimą, antras – nuima pažymėjimą
        this.app.select(null); return true;
      }
      if (e.key === 'Enter' && this.draft && (this.tool === 'poly' || this.tool === 'zonepoly')) { this.finishPoly(); return true; }
      if (e.key === 'Backspace' && this.draft && this.draft.pts.length) { this.draft.pts.pop(); if (!this.draft.pts.length) this.draft = null; this.render(); return true; }
      return false;
    }

    /* --- skaičiai klaviatūra (agentas F, braizymas) ---
       Braižant sieną ar daugiakampį: surinkus skaičių ir Enter – kitas taškas tuo ilgiu žymeklio kryptimi.
       Kambario įrankiu: „5x4“ ir Enter – kambarys 5 × 4 m nuo žymeklio (arba nuo tempimo pradžios).
       Visada metrais (kaip pagalboje): „5x4“ – 5 × 4 m, „4,5“ – 4,5 m (E1, kritikas: „50x40“ nebesuprantamas kaip cm).
       Nerealūs dydžiai atmetami su pranešimu (N.roomSizeErr). Esc – atšaukti įvestį. */
    typeMode() {
      const t = this.tool;
      if ((t === 'poly' || t === 'zonepoly' || t === 'wall') && this.draft && this.draft.pts.length) return 'len';
      if (t === 'room' || t === 'zone') return 'size';
      return null;
    }
    typeKey(e) {
      const tm = this.typeMode();
      if (!tm || e.ctrlKey || e.metaKey || e.altKey) { if (this.typed) { this.typed = ''; this.renderType(); } return false; }
      const k = e.key;
      // Aruodas (P): „4,5<37“ arba „4,5/37“ – ilgis ir kampas laipsniais (0° – į dešinę, prieš laikrodžio rodyklę), bet koks kampas
      if (tm === 'len' && this.typed && /^[<\/]$/.test(k) && !/</.test(this.typed)) { this.typed += '<'; this.renderType(); this.renderSoon(); return true; }
      if (tm === 'len' && /<$/.test(this.typed || '') && k === '-') { this.typed += '-'; this.renderType(); this.renderSoon(); return true; }
      if (/^[0-9]$/.test(k) || ((k === ',' || k === '.') && !/[.,]\d*$/.test(this.typed || '')) || (tm === 'size' && this.typed && /^[xX×*]$/.test(k) && !/[x×*]/i.test(this.typed))) {
        this.typed = (this.typed || '') + (/^[xX×*]$/.test(k) ? '×' : k);
        this.renderType(); this.renderSoon();
        return true;
      }
      if (!this.typed) return false;
      if (k === 'Backspace') { this.typed = this.typed.slice(0, -1); this.renderType(); this.renderSoon(); return true; }
      if (k === 'Escape') { this.typed = ''; this.renderType(); this.renderSoon(); return true; }
      if (k === 'Enter') { this.applyTyped(); return true; }
      return false;
    }
    /** „4,5“ → 450 cm; „450“ → 450 cm; „5“ → 500 cm. */
    typedCm(str) {
      const t = String(str || '').trim();
      if (!t) return null;
      const v = parseFloat(t.replace(',', '.'));
      if (!(v > 0) || !isFinite(v)) return null;
      return Math.round(v * 100);
    }
    typedSize() {
      const parts = String(this.typed || '').split(/[×xX*]/);
      const w = this.typedCm(parts[0]), h = parts.length > 1 ? this.typedCm(parts[1]) : w;
      return w && h ? [w, h] : null;
    }
    /** Kryptis nuo paskutinio taško į žymeklį (su tomis pačiomis taisyklėmis kaip peržiūra) ir taškas surinktu ilgiu. */
    /** Kampas laipsniais iš „ilgis<kampas“ arba null. */
    typedAng() {
      const m = String(this.typed || '').split('<');
      if (m.length < 2 || m[1] === '' || m[1] === '-') return null;
      const a = parseFloat(m[1].replace(',', '.'));
      return isFinite(a) ? a : null;
    }
    typedPoint() {
      const pts = this.draft && this.draft.pts;
      const L = this.typedCm(String(this.typed || '').split('<')[0]);
      if (!pts || !pts.length || !L) return null;
      const last = pts[pts.length - 1];
      const ang = this.typedAng();
      if (ang != null) { const r = (ang * Math.PI) / 180; return [Math.round(last[0] + Math.cos(r) * L), Math.round(last[1] - Math.sin(r) * L)]; } // plane y žemyn – kampas prieš laikrodžio rodyklę
      const cur = this.snap(this.cursor, { ortho: !this.shift, angle: !!this.shift, from: last, draw: true });
      let dx = cur[0] - last[0], dy = cur[1] - last[1], d = Math.hypot(dx, dy);
      if (d < 1) { dx = 1; dy = 0; d = 1; }
      return [Math.round(last[0] + (dx / d) * L), Math.round(last[1] + (dy / d) * L)];
    }
    typedRect() {
      const sz = this.typedSize();
      if (!sz) return null;
      const [w, h] = sz;
      const dr = this.drag && this.drag.type === 'rect' ? this.drag : null;
      const a = dr ? dr.a : this.snap(this.cursor, { free: this.alt, draw: true });
      const sx = dr && dr.b[0] < dr.a[0] ? -1 : 1, sy = dr && dr.b[1] < dr.a[1] ? -1 : 1;
      return { x0: sx > 0 ? a[0] : a[0] - w, y0: sy > 0 ? a[1] : a[1] - h, w, h };
    }
    applyTyped() {
      const tm = this.typeMode();
      if (tm === 'len') {
        const Lt = this.typedCm(String(this.typed || '').split('<')[0]);
        if (Lt > N.SIZE_MAX.side) { this.typed = ''; this.renderType(); this.app.toast(tr('Per ilga: {a} m. Didžiausias ilgis – {b} m.', { a: N.fmtN ? N.fmtN(Lt / 100, 1) : Lt / 100, b: N.SIZE_MAX.side / 100 })); return; }
        const q = this.typedPoint();
        this.typed = ''; this.renderType();
        if (!q) return;
        const pts = this.draft.pts, last = pts[pts.length - 1];
        if (this.tool === 'wall') { this.app.addWall(last, q, this.toolOpt.wallKind || 'wall'); this.draft = { pts: [q] }; this.render(); return; }
        if (pts.length >= 3 && G.dist(q, pts[0]) < 2) { this.finishPoly(); return; }
        pts.push(q);
        this.render();
        return;
      }
      if (tm === 'size') {
        const r = this.typedRect();
        this.typed = ''; this.renderType();
        if (!r) return;
        this.drag = null; // tempimas baigtas skaičiais – atleidus pelę antro kambario nebus
        this.app.addRoom(G.rectPts(r.x0, r.y0, r.w, r.h), this.tool === 'zone');
        this.render();
      }
    }
    /** Įvesties langelis prie žymeklio. */
    renderType() {
      let el = this._typeEl;
      const tm = this.typeMode();
      if (!this.typed || !tm) { if (el) el.hidden = true; if (!tm) this.typed = ''; return; }
      if (!el) {
        el = this._typeEl = document.createElement('div');
        el.className = 'plantype';
        el.style.cssText = 'position:fixed;z-index:40;pointer-events:none;background:var(--ink,#111);color:var(--paper,#fff);border-radius:8px;padding:4px 9px;font:600 13px Inter,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap';
        document.body.appendChild(el);
      }
      const r = this.svg.getBoundingClientRect();
      el.style.left = Math.round(r.left + this.cursor[0] * this.view.s + this.view.x + 18) + 'px';
      el.style.top = Math.round(r.top + this.cursor[1] * this.view.s + this.view.y + 18) + 'px';
      const tt = (x) => (N.t ? N.t(x) : x);
      let val = '';
      if (tm === 'len') { const L = this.typedCm(String(this.typed).split('<')[0]), A = this.typedAng(); val = L ? ' = ' + N.fmtN(L / 100, 2) + ' m' + (A != null ? ', ' + N.fmtN(A, 1) + '°' : '') : ''; }
      else { const sz = this.typedSize(); val = sz ? ' = ' + N.fmtN(sz[0] / 100, 2) + ' × ' + N.fmtN(sz[1] / 100, 2) + ' m' : ''; }
      el.innerHTML = `<span class="pt-v"></span><span style="opacity:.75;font-weight:500"></span><div style="opacity:.65;font-weight:500;font-size:11px"></div>`;
      el.children[0].textContent = this.typed;
      el.children[1].textContent = val;
      el.children[2].textContent = tt(tm === 'len' ? 'Ilgis metrais (pvz. 4,5) arba ilgis ir kampas (4,5<37 – 37°): Enter – patvirtinti, Esc – atšaukti' : 'Dydis metrais (pvz. 5x4 arba 4,5x3): Enter – patvirtinti, Esc – atšaukti');
      el.hidden = false;
    }

    /* --- daugiakampis --- */
    clickPoly(w, e) {
      const free = e.altKey;
      const last = this.draft && this.draft.pts[this.draft.pts.length - 1];
      let q = this.snap(w, { free, ortho: !e.shiftKey && !!last, angle: e.shiftKey && !!last, from: last, draw: true });
      if (!this.draft) { this.draft = { pts: [q] }; this.render(); return; }
      const first = this.draft.pts[0];
      if (G.dist(q, first) < Math.min(14 / this.view.s, 30) && this.draft.pts.length >= 3) { this.finishPoly(); return; } // Aruodas (13): uždaro tik ≤ 30 cm nuo pirmo taško (nutolinus 14 px buvo iki 85 cm – apskritimo 16-as taškas uždarydavo)
      if (G.dist(q, last) < 1) return;
      this.draft.pts.push(q);
      this.render();
    }
    finishPoly() {
      const pts = this.draft && this.draft.pts;
      this.draft = null;
      if (pts && pts.length >= 3 && G.absArea(pts) > 2500) this.app.addRoom(N.simplify(G.ccw(pts)), this.tool === 'zonepoly');
      this.render();
    }
    /* --- laisva siena --- */
    clickWall(w, e) {
      const last = this.draft && this.draft.pts[this.draft.pts.length - 1];
      const q = this.snap(w, { free: e.altKey, ortho: !e.shiftKey && !!last, angle: e.shiftKey && !!last, from: last, draw: true });
      if (!this.draft) { this.draft = { pts: [q] }; this.render(); return; }
      if (G.dist(q, last) < 10) { this.draft = null; this.render(); return; }
      this.app.addWall(last, q, this.toolOpt.wallKind || 'wall');
      this.draft = { pts: [q] };
      this.render();
    }
    /* --- angos --- */
    nearestWall(w, ow) {
      const g = N.levelGeom(this.p, this.li);
      let best = null;
      for (const wl of g.walls) {
        if (wl.kind === 'fence') continue;
        const pr = G.proj(wl.a, wl.b, w);
        const tol = Math.max(wl.t, 50 / this.view.s);
        if (pr.d > tol) continue;
        if (pr.L < (ow || 60) + 10) continue;
        if (!best || pr.d < best.pr.d) best = { wl, pr };
      }
      if (!best) return null;
      const L = best.pr.L;
      let along = N.clamp(best.pr.t * L, (ow || 60) / 2 + 5, L - (ow || 60) / 2 - 5);
      along = N.round(along, 5);
      const u = [(best.wl.b[0] - best.wl.a[0]) / L, (best.wl.b[1] - best.wl.a[1]) / L];
      return { wall: best.wl, along, c: [best.wl.a[0] + u[0] * along, best.wl.a[1] + u[1] * along], L };
    }
    placeOpening(w) {
      const o = this.toolOpt;
      const ow = o.w || 90;
      const sn = this.nearestWall(w, ow);
      if (!sn) { this.app.toast('Durys ir langai dedami ant sienos. Spustelėkite ant sienos.'); return; }
      this.app.addOpening(this.tool, sn.c, sn.wall);
    }
    /* --- baldai --- */
    snapItem(it, pt, free) {
      const c = N.ITEMS[it.cat] || {};
      const dm = N.itemDims(it);
      let x = pt[0], y = pt[1], rot = null;
      if (free) return { x: Math.round(x), y: Math.round(y) };
      x = N.round(x, 5); y = N.round(y, 5);
      // laiptai: išilgai laisviausios krypties, šonu prie sienos, nekertant sienų (stairs.js)
      if (c.stairs && N.stairPlace) {
        const sp = N.stairPlace(this.p, this.li, it, pt, it.rot || 0);
        if (!it.id && c.stairs !== 'spiral') it.d = sp.d;
        return { x: sp.x, y: sp.y, rot: sp.rot, clash: sp.clash };
      }
      if (c.wall || c.stairs) {
        const g = N.levelGeom(this.p, this.li);
        let best = null;
        for (const wl of g.walls) {
          const pr = G.proj(wl.a, wl.b, pt);
          if (pr.t < 0 || pr.t > 1) continue;
          const lim = wl.t / 2 + dm.d / 2 + 40;
          if (pr.d > lim) continue;
          if (!best || pr.d < best.pr.d) best = { wl, pr };
        }
        if (best) {
          const wl = best.wl, L = best.pr.L;
          const u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L];
          let n = [-u[1], u[0]];
          const side = (pt[0] - best.pr.q[0]) * n[0] + (pt[1] - best.pr.q[1]) * n[1];
          if (side < 0) n = [-n[0], -n[1]];
          const off = wl.t / 2 + dm.d / 2 + (c.model === 'socket' ? 0 : 1);
          let along = best.pr.t * L;
          along = N.clamp(along, dm.w / 2, L - dm.w / 2);
          // prisitraukimas prie kampų
          if (along - dm.w / 2 < 25) along = dm.w / 2 + wl.t / 2 * 0 ;
          if (L - along - dm.w / 2 < 25) along = L - dm.w / 2;
          const q = [wl.a[0] + u[0] * along, wl.a[1] + u[1] * along];
          x = q[0] + n[0] * off; y = q[1] + n[1] * off;
          // nugara į sieną: lokali -y kryptis turi sutapti su -n
          rot = ((Math.atan2(n[1], n[0]) * 180) / Math.PI - 90 + 360) % 360;
          rot = Math.round(rot * 100) / 100;
        }
      }
      else if (!c.outdoor) {
        const r = this.snapFree(it, x, y, dm);
        x = r[0]; y = r[1];
      }
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, rot };
    }
    /** Laisvai statomas baldas: prisiglaudžia prie artimos sienos (iki 25 cm), nekerta sienų, prilimpa prie kitų baldų kraštų. */
    snapFree(it, x, y, dm) {
      const g = N.levelGeom(this.p, this.li);
      const a = ((it.rot || 0) * Math.PI) / 180;
      const ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
      const hw = dm.w / 2, hd = dm.d / 2;
      const ext = (n) => Math.abs(hw * (ux[0] * n[0] + ux[1] * n[1])) + Math.abs(hd * (uy[0] * n[0] + uy[1] * n[1]));
      // prilipimas prie kitų baldų (tik tos pačios krypties, ašiniai)
      const axis = Math.abs(Math.round((it.rot || 0) / 90) * 90 - (it.rot || 0)) < 0.5;
      if (axis) {
        const ex = ((it.rot || 0) / 90) % 2 ? [hd, hw] : [hw, hd];
        let sx = null, sy = null;
        for (const o of this.p.items) {
          if (o === it || o.id === it.id || (o.level || 0) !== this.li) continue;
          const oc = N.ITEMS[o.cat]; if (!oc || oc.ceiling || oc.outdoor) continue;
          if (Math.abs(Math.round((o.rot || 0) / 90) * 90 - (o.rot || 0)) > 0.5) continue;
          const od = N.itemDims(o), oe = ((o.rot || 0) / 90) % 2 ? [od.d / 2, od.w / 2] : [od.w / 2, od.d / 2];
          const ovY = Math.min(y + ex[1], o.y + oe[1]) - Math.max(y - ex[1], o.y - oe[1]);
          const ovX = Math.min(x + ex[0], o.x + oe[0]) - Math.max(x - ex[0], o.x - oe[0]);
          if (ovY > 0) { // šalia vienas kito horizontaliai
            for (const tx of [o.x + oe[0] + ex[0], o.x - oe[0] - ex[0]]) if (Math.abs(tx - x) < 12 && (!sx || Math.abs(tx - x) < Math.abs(sx - x))) sx = tx;
          }
          if (ovX > 0) {
            for (const ty of [o.y + oe[1] + ex[1], o.y - oe[1] - ex[1]]) if (Math.abs(ty - y) < 12 && (!sy || Math.abs(ty - y) < Math.abs(sy - y))) sy = ty;
          }
          // lygiavimas pagal kraštą (šalia esantys baldai)
          if (ovY > 0 || Math.abs(o.y - y) < oe[1] + ex[1] + 60) {
            for (const tx of [o.x - oe[0] + ex[0], o.x + oe[0] - ex[0]]) if (sx == null && Math.abs(tx - x) < 6) sx = tx;
          }
          if (ovX > 0 || Math.abs(o.x - x) < oe[0] + ex[0] + 60) {
            for (const ty of [o.y - oe[1] + ex[1], o.y + oe[1] - ex[1]]) if (sy == null && Math.abs(ty - y) < 6) sy = ty;
          }
        }
        if (sx != null) x = sx;
        if (sy != null) y = sy;
      }
      const used = [];
      for (let pass = 0; pass < 2; pass++) {
        let best = null;
        for (const wl of g.walls) {
          if (wl.kind === 'fence') continue;
          const L = G.dist(wl.a, wl.b); if (L < 1) continue;
          const u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L];
          if (used.some((v) => Math.abs(v[0] * u[0] + v[1] * u[1]) > 0.98)) continue; // ta pati kryptis jau pritraukta
          const n = [-u[1], u[0]];
          // tik lygiagrečiai pastatytam baldui (±3°)
          const cs = Math.abs(ux[0] * u[0] + ux[1] * u[1]);
          if (!(cs > 0.9986 || cs < 0.0523)) continue;
          const rx = x - wl.a[0], ry = y - wl.a[1];
          const along = rx * u[0] + ry * u[1], dist = rx * n[0] + ry * n[1];
          const e = ext(n), ea = ext(u);
          if (along + ea < 5 || along - ea > L - 5) continue; // baldas ne prie šios sienos atkarpos
          const gap = Math.abs(dist) - wl.t / 2 - e;
          if (gap > 25 || gap < -e) continue; // per toli arba centras už sienos
          if (!best || Math.abs(gap) < Math.abs(best.gap)) best = { gap, n, u, sgn: dist >= 0 ? 1 : -1 };
        }
        if (!best) break;
        x -= best.n[0] * best.sgn * best.gap; y -= best.n[1] * best.sgn * best.gap;
        used.push(best.u);
      }
      return [x, y];
    }
    placeItem(w, e) {
      const cat = this.toolOpt.cat;
      if (!cat) return;
      const it = { cat, x: w[0], y: w[1], rot: this.toolOpt.rot || 0 };
      if (N.applyVariant && (this.toolOpt.size || this.toolOpt.color)) N.applyVariant(it, this.toolOpt); // katalogo variantas
      const r = this.snapItem(it, w, e.altKey);
      it.x = r.x; it.y = r.y; if (r.rot != null) it.rot = r.rot;
      this.app.addItem(it, !e.shiftKey);
      if (r.clash) this.app.toast('Laiptai kerta sieną ar kitą patalpą – palikti ten, kur spustelėjote. Jei tai ne pusaukščio laiptai pro angą, perkelkite juos į erdvesnę vietą arba rinkitės L ar U formos laiptus.');
    }

    /* --- piešimas --- */
    viewSoon() {
      if (this._vraf) return;
      this._vraf = requestAnimationFrame(() => { this._vraf = null; this.viewOnly(); });
    }
    /** Atnaujina tik vaizdo poslinkį/mastelį ir tinklelį, neperstatant SVG turinio. */
    viewOnly() {
      const g = this.svg.querySelector(':scope > g.world');
      if (!g || this._raf) return this.render();
      const v = this.view, s = v.s;
      if (this._heavy && this._rv) {
        // didelis planas: visas SVG perstumiamas CSS transformacija (komponuoja GPU, neperpiešiama), sutvarkoma sustojus
        const k = s / this._rv.s;
        this.svg.style.transformOrigin = '0 0';
        this.svg.style.transform = `matrix(${k},0,0,${k},${v.x - this._rv.x * k},${v.y - this._rv.y * k})`;
        clearTimeout(this._st);
        this._st = setTimeout(() => { this.svg.style.transform = ''; if (Math.abs(k - 1) > 1e-6) this.render(); else { this._rv = { x: v.x, y: v.y, s }; this._heavy = false; this.viewOnly(); this._heavy = true; } }, 160);
        return;
      }
      g.setAttribute('transform', `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${s})`);
      const step = this.gridStep(), big = step * 5;
      const pat = (id, st) => {
        const el = this.svg.querySelector('#' + id);
        if (!el) return;
        const w = st * s;
        el.setAttribute('width', w); el.setAttribute('height', w);
        el.setAttribute('x', ((v.x % w) + w) % w); el.setAttribute('y', ((v.y % w) + w) % w);
        const ph = el.firstElementChild; if (ph) ph.setAttribute('d', `M${w} 0H0V${w}`);
      };
      pat('g1', step); pat('g2', big);
      this.app.onRender && this.app.onRender(step);
    }
    renderSoon() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
    }
    render() {
      const p = this.p;
      if (!p) return;
      if (MM.key != null && MM.k(this.app.sel) !== MM.key) MM.key = null; // pažymėjimas pasikeitė be select() – judinimo režimas baigtas
      const v = this.view, s = v.s;
      const fs = (px) => (px / s).toFixed(2);
      const sel = this.app.sel;
      let world = '';
      // fonas: plano nuotrauka
      if (this.bg && this.bg.level === this.li) {
        const b = this.bg;
        world += `<image href="${b.url}" x="${b.x}" y="${b.y}" width="${b.w * b.cmPerPx}" height="${b.h * b.cmPerPx}" opacity="${b.opacity}" preserveAspectRatio="none" style="pointer-events:none"/>`;
      }
      // sklypas
      // kritika 31 N7: sklypo riba (tikras kontūras) – visuose aukštuose; viršutiniuose ir rūsiuose – tik blanki punktyrinė linija
      // (1 aukšte – kaip anksčiau rect.site: laisvos formos sklypą piešia siteplan.js)
      if (this.li === 0 && p.site) {
        world += `<rect class="site" x="${p.site.x}" y="${p.site.y}" width="${p.site.w}" height="${p.site.d}"/>`;
      } else if (p.site) {
        const SP = N.sitePolygon ? N.sitePolygon(p) : null, sp = SP && SP.length >= 3 ? SP : G.rectPts(p.site.x, p.site.y, p.site.w, p.site.d);
        world += `<polygon class="site site-up" points="${sp.map((v) => v[0] + ',' + v[1]).join(' ')}" style="fill:none;opacity:.55"/>`;
      }
      world += N.drawLevel(p, this.li, { scale: s, sel, ghost: true, flag: this.flag, fcheck: !this.drag });
      // normos gyvai: pažeidimų kontūrai ir ⚠, mansardoje – 1,6 m riba (norms.js)
      if (N.Norms && N.Norms.planOverlay) try { world += N.Norms.planOverlay(p, this.li, s, { live: this.app.normsLive !== false }); } catch (e) { console.warn('Normų sluoksnis', e); }
      if (N.Span && N.Span.planOverlay) try { world += N.Span.planOverlay(p, this.li, s); } catch (e) { console.warn('T34 sluoksnis', e); } // laikančios vidinės sienos, sijos, kolonos, paryškintas laukas
      if (this.app.engOn && N.Eng) world += N.Eng.drawSVG(p, this.li, this.app.engLayers, { scale: s, sel, interactive: this.tool === 'select' && !this.app.engPlace, ghost: this.app.engPlace ? { k: this.app.engPlace, w: this.cursor } : null });
      if (N.PlanExt && N.PlanExt.draw) world += N.PlanExt.draw(this, p, this.li, s); // E3.3 / E3.4: slapti kambariai, nuovažos (plan-ext.js)
      // matmenys
      world += this.dims();
      // rankenėlės
      world += this.handles();
      // piešimo peržiūros
      world += this.previews();
      // gidai
      this.guides.forEach((g) => {
        const big = 1e6;
        world += g[0] === 'v' ? `<line class="gd" x1="${g[1]}" y1="${-big}" x2="${g[1]}" y2="${big}"/>` : `<line class="gd" x1="${-big}" y1="${g[1]}" x2="${big}" y2="${g[1]}"/>`;
      });
      if (this.drag && this.drag.stop) { // K1: tempimas sustabdytas – priežastis prie žymeklio
        const st = this.drag.stop, A = N.Apsaugos, rr = p.rooms.find((q) => q.id === st.r);
        const t = st.why === 'site' ? tr('Toliau – sklypo riba') : (A && A.whyText ? A.whyText(st.why, rr || {}) : '');
        if (t) world += `<g class="sitestop" transform="translate(${st.at[0]} ${st.at[1]})"><text class="lb" x="${fs(14)}" y="${fs(-14)}" style="font-size:${fs(13)}px;font-weight:600;fill:#b42318;paint-order:stroke;stroke:#fff;stroke-width:${fs(4)}px;text-anchor:start">${esc(t)}</text></g>`;
      }
      if (N.QBasis && this.app.step === 'cost') try { world += N.QBasis.planOverlay(p, this.li, s, this.app); } catch (e) { console.warn('Kiekių pagrindimo sluoksnis', e); } // GRK-13
      // GRK-16 pastabos ir klausimai (rfi.js): žymekliai prie elementų – virš užrašų ir matmenų
      if (N.RFI && N.RFI.planOverlay) try { world += N.RFI.planOverlay(p, this.li, s); } catch (e) { console.warn('RFI sluoksnis', e); }
      // vaikščiotojas
      if (this.walker && this.walker.level === this.li) {
        const wk = this.walker;
        const a = wk.yaw;
        const r = 40;
        world += `<g class="walker" transform="translate(${wk.x} ${wk.y})"><path d="M0 0L${Math.cos(a - 0.5) * 160} ${Math.sin(a - 0.5) * 160}A160 160 0 0 1 ${Math.cos(a + 0.5) * 160} ${Math.sin(a + 0.5) * 160}Z" class="cone"/><circle r="${fs(8)}" class="dot"/></g>`;
      }
      const step = this.gridStep();
      const gx = ((v.x % (step * s)) + step * s) % (step * s), gy = ((v.y % (step * s)) + step * s) % (step * s);
      const big = step * 5;
      const gx2 = ((v.x % (big * s)) + big * s) % (big * s), gy2 = ((v.y % (big * s)) + big * s) % (big * s);
      this.svg.dataset.tool = this.tool;
      clearTimeout(this._st); this.svg.style.transform = '';
      this._rv = { x: v.x, y: v.y, s };
      this._heavy = p.items.length + p.rooms.length * 4 > 800;
      this.svg.style.willChange = this._heavy ? 'transform' : '';
      this.svg.innerHTML =
        `<defs><pattern id="g1" width="${step * s}" height="${step * s}" patternUnits="userSpaceOnUse" x="${gx}" y="${gy}"><path d="M${step * s} 0H0V${step * s}" fill="none" class="gr1"/></pattern>` +
        `<pattern id="g2" width="${big * s}" height="${big * s}" patternUnits="userSpaceOnUse" x="${gx2}" y="${gy2}"><path d="M${big * s} 0H0V${big * s}" fill="none" class="gr2"/></pattern></defs>` +
        `<rect width="100%" height="100%" fill="url(#g1)"/><rect width="100%" height="100%" fill="url(#g2)"/>` +
        `<g class="world" transform="translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${s})" style="--fs:${fs(12)}px">${world}</g>`;
      this.app.onRender && this.app.onRender(step);
    }
    gridStep() {
      const s = this.view.s;
      const steps = [10, 20, 50, 100, 200, 500, 1000];
      return steps.find((q) => q * s >= 14) || 1000;
    }
    /** Išorės matmenų grandinės (kaip darbo brėžiniuose): angos, sienų sankirtos, visas ilgis – visose 4 pusėse. */
    dimChains(g, bb, e, dimLine) {
      const p = this.p, s = this.view.s;
      const rooms = new Map(g.rooms.map((r) => [r.id, r]));
      const sides = { N: [], S: [], W: [], E: [] };
      g.raw.filter((w) => w.ext).forEach((w) => {
        const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1];
        const L = Math.hypot(dx, dy);
        if (L < 1) return;
        const hor = Math.abs(dy) < 0.5, ver = Math.abs(dx) < 0.5;
        if (!hor && !ver) return;
        const r = rooms.get(w.rooms[0]);
        if (!r) return;
        const n = [-dy / L, dx / L];
        const m = [(w.a[0] + w.b[0]) / 2 + n[0] * 5, (w.a[1] + w.b[1]) / 2 + n[1] * 5];
        const inside = G.inPoly(m, r.pts);
        const out = inside ? [-n[0], -n[1]] : n;
        const side = hor ? (out[1] < 0 ? 'N' : 'S') : out[0] < 0 ? 'W' : 'E';
        sides[side].push(w);
      });
      // angos išorinėse sienose
      const ops = { N: [], S: [], W: [], E: [] };
      g.openings.forEach((x) => {
        if (!x.wall || !x.wall.ext) return;
        const fr = N.openingFrame(x);
        const hor = Math.abs(fr.u[1]) < 0.01, ver = Math.abs(fr.u[0]) < 0.01;
        if (!hor && !ver) return;
        const c = fr.c, h = x.o.w / 2;
        for (const sd of hor ? ['N', 'S'] : ['W', 'E']) {
          if (sides[sd].some((w) => G.proj(w.a, w.b, c).d < x.wall.t / 2 + 2)) ops[sd].push(hor ? [c[0] - h, c[0] + h] : [c[1] - h, c[1] + h]);
        }
      });
      let o = '';
      const uniq = (arr) => arr.sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > 1);
      const lab = (a, b) => String(Math.round(Math.abs(b - a)));
      const chain = (sd, vals, off) => {
        const v = uniq(vals);
        for (let i = 0; i < v.length - 1; i++) {
          const a = v[i], b = v[i + 1];
          if (sd === 'N') o += dimLine([a, bb.y0 - e], [b, bb.y0 - e], off, 'dla', lab(a, b));
          if (sd === 'S') o += dimLine([b, bb.y1 + e], [a, bb.y1 + e], off, 'dla', lab(a, b));
          if (sd === 'W') o += dimLine([bb.x0 - e, b], [bb.x0 - e, a], off, 'dla', lab(a, b));
          if (sd === 'E') o += dimLine([bb.x1 + e, a], [bb.x1 + e, b], off, 'dla', lab(a, b));
        }
      };
      for (const sd of ['N', 'S', 'W', 'E']) {
        if (!sides[sd].length) continue;
        const hor = sd === 'N' || sd === 'S';
        const lo = hor ? bb.x0 - e : bb.y0 - e, hi = hor ? bb.x1 + e : bb.y1 + e;
        const walls = [lo, hi];
        sides[sd].forEach((w) => { const a = hor ? w.a[0] : w.a[1], b = hor ? w.b[0] : w.b[1]; if (a > lo + e + 1 && a < hi - e - 1) walls.push(a); if (b > lo + e + 1 && b < hi - e - 1) walls.push(b); });
        chain(sd, walls, -(46 / s));
        if (ops[sd].length) chain(sd, [lo, hi, ...ops[sd].flat()], -(22 / s));
      }
      return o;
    }
    dims() {
      const p = this.p, s = this.view.s;
      const fs = (px) => (px / s).toFixed(2);
      let o = '';
      // užrašų vietos (T13): kiekvienas matmens užrašas užregistruojamas – kambario matmenys dedami ten, kur nesidengia
      const boxes = [];
      const dimGeom = (a, b, off, txt) => {
        const L = G.dist(a, b);
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]];
        const A = [a[0] + n[0] * off, a[1] + n[1] * off], B = [b[0] + n[0] * off, b[1] + n[1] * off];
        const sg = off < 0 ? -1 : 1; // užrašas – toliau nuo kraštinės (išorėje – išorėje, viduje – viduje)
        const m = [(A[0] + B[0]) / 2 + n[0] * sg * (9 / s), (A[1] + B[1]) / 2 + n[1] * sg * (9 / s)];
        const t = txt || f1(L / 100).replace(',0', '') + ' m';
        const hl = (String(t).length * 6.6 + 6) / 2 / s, hh = 8 / s;
        const ex = Math.abs(u[0]) * hl + Math.abs(n[0]) * hh, ey = Math.abs(u[1]) * hl + Math.abs(n[1]) * hh;
        return { L, u, n, A, B, m, t, box: { x0: m[0] - ex, x1: m[0] + ex, y0: m[1] - ey, y1: m[1] + ey } };
      };
      const boxFree = (bx) => !boxes.some((q) => bx.x0 < q.x1 && q.x0 < bx.x1 && bx.y0 < q.y1 && q.y0 < bx.y1);
      const dimLine = (a, b, off, cls = 'dl', txt) => {
        const L = G.dist(a, b);
        if (L * s < 28) return '';
        const { u, n, A, B, m, t, box } = dimGeom(a, b, off, txt);
        let ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
        if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        const tk = 5 / s;
        boxes.push(box);
        return `<line class="${cls}" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>` +
          `<line class="${cls}" x1="${A[0] - n[0] * tk}" y1="${A[1] - n[1] * tk}" x2="${A[0] + n[0] * tk}" y2="${A[1] + n[1] * tk}"/>` +
          `<line class="${cls}" x1="${B[0] - n[0] * tk}" y1="${B[1] - n[1] * tk}" x2="${B[0] + n[0] * tk}" y2="${B[1] + n[1] * tk}"/>` +
          (txt === false ? '' : `<text class="lb dm" x="${m[0]}" y="${m[1]}" dominant-baseline="middle" transform="rotate(${ang} ${m[0]} ${m[1]})" style="font-size:${fs(12)}px">${t}</text>`);
      };
      const g = N.levelGeom(p, this.li);
      // bendri matmenys
      if (this.app.showDims && g.loops.length) {
        const bb = G.bbox(g.loops[0]);
        const e = p.settings.extWall / 2;
        const det = !!this.app.dimDetail;
        const oo = det ? -(70 / s) : -(26 / s);
        o += dimLine([bb.x0 - e, bb.y0 - e], [bb.x1 + e, bb.y0 - e], oo, 'dl', f1((bb.w + 2 * e) / 100) + ' m');
        o += dimLine([bb.x0 - e, bb.y1 + e], [bb.x0 - e, bb.y0 - e], oo, 'dl', f1((bb.h + 2 * e) / 100) + ' m');
        if (det) o += this.dimChains(g, bb, e, dimLine);
      }
      const sel = this.app.sel;
      if (sel && sel.kind === 'room') {
        const r = p.rooms.find((q) => q.id === sel.id);
        if (r) {
          const pts = G.ccw(r.pts);
          // kraštinės matmenys (sienų ašimis): už patalpos, jei ten nėra kitos patalpos ir užrašas nesidengia su kitais;
          // kitaip – patalpos viduje (T13: linija nekerta kaimyninės patalpos, užrašai nesidengia)
          const others = g.rooms.filter((q) => q.id !== r.id).concat(p.rooms.filter((q) => q.level === this.li && q.id !== r.id && N.isOutdoor(q)));
          const clearOut = (G2) => { for (let k = 0; k <= 6; k++) { const q = [G2.A[0] + (G2.B[0] - G2.A[0]) * k / 6, G2.A[1] + (G2.B[1] - G2.A[1]) * k / 6]; if (others.some((x) => G.inPoly(q, x.pts))) return false; } return !others.some((x) => G.inPoly(G2.m, x.pts)); };
          const clearIn = (G2) => { for (let k = 1; k <= 5; k++) { const q = [G2.A[0] + (G2.B[0] - G2.A[0]) * k / 6, G2.A[1] + (G2.B[1] - G2.A[1]) * k / 6]; if (!G.inPoly(q, r.pts)) return false; } return G.inPoly(G2.m, r.pts); };
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i], b = pts[(i + 1) % pts.length];
            if (G.dist(a, b) * s < 28) continue;
            const wt = (G.dist(a, b) > 0 && g.walls.find((w) => G.proj(w.a, w.b, a).d < 1 && G.proj(w.a, w.b, b).d < 1)) || null;
            const t2 = (wt ? wt.t : p.settings.intWall) / 2;
            const cands = [-(t2 + 18 / s), t2 + 22 / s, -(t2 + 44 / s), t2 + 46 / s];
            let pick = null;
            for (const off of cands) {
              const G2 = dimGeom(a, b, off);
              if (!(off < 0 ? clearOut(G2) : clearIn(G2))) continue;
              if (!boxFree(G2.box)) continue;
              pick = off; break;
            }
            if (pick != null) o += dimLine(a, b, pick, 'dla');
            else { const off = cands.find((c) => c > 0 && clearIn(dimGeom(a, b, c))); if (off != null) o += dimLine(a, b, off, 'dla', false); }
          }
        }
      }
      if (sel && sel.kind === 'wall' && sel.wall) o += dimLine(sel.wall.a, sel.wall.b, sel.wall.t / 2 + 22 / s, 'dla');
      if (sel && sel.kind === 'opening') {
        const x = g.openings.find((q) => q.o.id === sel.id);
        if (x && x.wall) {
          const fr = N.openingFrame(x);
          const a = [fr.c[0] - fr.u[0] * x.o.w / 2, fr.c[1] - fr.u[1] * x.o.w / 2], b = [fr.c[0] + fr.u[0] * x.o.w / 2, fr.c[1] + fr.u[1] * x.o.w / 2];
          o += dimLine(x.wall.a, a, x.wall.t / 2 + 20 / s, 'dla');
          o += dimLine(a, b, x.wall.t / 2 + 20 / s, 'dla', x.o.w + '');
          o += dimLine(b, x.wall.b, x.wall.t / 2 + 20 / s, 'dla');
        }
      }
      if (this.measure && (this.tool === 'measure' || this.tool === 'calib')) o += dimLine(this.measure.a, this.measure.b, 0, 'dla');
      if (this.tool === 'calib') {
        const r = (5 / s).toFixed(2), m = (q, c) => `<rect x="${q[0] - r}" y="${q[1] - r}" width="${2 * r}" height="${2 * r}" fill="none" stroke="${c}" stroke-width="${(1.6 / s).toFixed(2)}"/>`;
        if (this.calibA) o += m(this.calibA, '#ff5a1f');
        if (this.calibSnap) o += `<g class="calsnap">${m(this.calibSnap.q, this.calibSnap.k === 'end' ? '#2340ff' : '#2a9d55')}</g>`;
      }
      return o;
    }
    handles() {
      const p = this.p, s = this.view.s, sel = this.app.sel;
      if (!sel || this.tool !== 'select') return '';
      const r8 = (7 / s).toFixed(2);
      let o = '';
      const act = MM.is(sel); // E1.4: rankenėlės – tik judinimo režime (dukart paspaudus); vienas paspaudimas tik pažymi
      if (sel.kind === 'room' && act) {
        const r = p.rooms.find((q) => q.id === sel.id);
        if (!r) return '';
        const n = r.pts.length;
        for (let i = 0; i < n; i++) {
          const a = r.pts[i], b = r.pts[(i + 1) % n];
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          if (G.dist(a, b) * s > 40) o += `<rect data-k="h" data-h="e" data-i="${i}" class="hd he" x="${m[0] - 5 / s}" y="${m[1] - 5 / s}" width="${10 / s}" height="${10 / s}" rx="${2 / s}"/>`;
        }
        r.pts.forEach((v, i) => (o += `<circle data-k="h" data-h="v" data-i="${i}" class="hd" cx="${v[0]}" cy="${v[1]}" r="${r8}"/>`));
      }
      if (sel.kind === 'item') {
        const it = p.items.find((q) => q.id === sel.id);
        if (!it) return '';
        const dm = N.itemDims(it);
        const a = ((it.rot || 0) * Math.PI) / 180;
        const pts = G.itemPts(it, dm.w, dm.d);
        o += `<polygon class="selbox" points="${P(pts)}"/>`;
        const top = G.rot([0, -dm.d / 2 - 30 / s], a);
        if (act) o += `<line class="selbox" x1="${it.x}" y1="${it.y}" x2="${it.x + top[0]}" y2="${it.y + top[1]}"/>`;
        if (act) o += `<circle data-k="h" data-h="rot" class="hd hr" cx="${it.x + top[0]}" cy="${it.y + top[1]}" r="${r8}"/>`;
        const c = N.ITEMS[it.cat];
        if (act && c && !['socket', 'switch'].includes(c.model)) {
          const rx = G.rot([dm.w / 2, 0], a), ry = G.rot([0, dm.d / 2], a);
          o += `<rect data-k="h" data-h="iw" data-i="0" class="hd he" x="${it.x + rx[0] - 5 / s}" y="${it.y + rx[1] - 5 / s}" width="${10 / s}" height="${10 / s}"/>`;
          o += `<rect data-k="h" data-h="iw" data-i="1" class="hd he" x="${it.x + ry[0] - 5 / s}" y="${it.y + ry[1] - 5 / s}" width="${10 / s}" height="${10 / s}"/>`;
        }
      }
      if (sel.kind === 'opening' && act) {
        const x = N.levelGeom(p, this.li).openings.find((q) => q.o.id === sel.id);
        if (x && x.wall) {
          const fr = N.openingFrame(x);
          [-1, 1].forEach((k) => {
            const q = [fr.c[0] + fr.u[0] * k * x.o.w / 2, fr.c[1] + fr.u[1] * k * x.o.w / 2];
            o += `<circle data-k="h" data-h="ow" data-i="${k}" class="hd" cx="${q[0]}" cy="${q[1]}" r="${r8}"/>`;
          });
        }
      }
      if (sel.kind === 'fwall' && act) {
        const w = p.walls.find((q) => q.id === sel.id);
        if (w) [w.a, w.b].forEach((v, i) => (o += `<circle data-k="h" data-h="fw" data-i="${i}" class="hd" cx="${v[0]}" cy="${v[1]}" r="${r8}"/>`));
      }
      return o;
    }
    previews() {
      const s = this.view.s, p = this.p;
      const fs = (px) => (px / s).toFixed(2);
      let o = '';
      if ((this.tool === 'beam' || this.tool === 'column') && this.cursor && N.Span && N.Span.toolPreview) o += N.Span.toolPreview(p, this.li, this.cursor, this.tool, this.shift, s); // V2-E5
      const d = this.drag;
      const lbl = (x, y, t) => `<g transform="translate(${x} ${y})"><rect class="tipb" x="${-34 / s}" y="${-11 / s}" width="${68 / s}" height="${20 / s}" rx="${10 / s}"/><text class="lb tipt" y="${4 / s}" style="font-size:${fs(12)}px">${t}</text></g>`;
      if (d && d.type === 'rect') {
        const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), w = Math.abs(d.b[0] - d.a[0]), h = Math.abs(d.b[1] - d.a[1]);
        const shp = this.tool === 'room' && this.toolOpt.shape && N.ArchShapes ? this.toolOpt.shape : null; // P: formos peržiūra
        if (shp && w >= 20 && h >= 20) o += `<polygon class="pv" points="${N.ArchShapes.pts(shp, x0, y0, x0 + w, y0 + h, p, this.li).map((q) => q.join(',')).join(' ')}"/>`;
        else o += `<rect class="pv" x="${x0}" y="${y0}" width="${w}" height="${h}"/>`;
        // užrašai už stačiakampio ir nesidengia (T13): plotis – viršuje ne arčiau kampo nei 40 px, aukštis – kairėje,
        // plotas – viduje, o mažam stačiakampiui – po juo
        o += lbl(Math.max(x0 + w / 2, x0 + 40 / s), y0 - 18 / s, f1(w / 100) + ' m') + lbl(x0 - 40 / s, y0 + h / 2, f1(h / 100) + ' m');
        const small = w * s < 90 || h * s < 34;
        o += lbl(small ? Math.max(x0 + w / 2, x0 + 40 / s) : x0 + w / 2, small ? y0 + h + 18 / s : y0 + h / 2, f1((shp ? N.ArchShapes.exactArea(shp, w, h) : w * h) / 1e4) + ' m²');
      }
      const drawTool = ['poly', 'zonepoly', 'wall', 'room', 'zone', 'measure'].includes(this.tool);
      if (drawTool && !this.draft && !d) this.snap(this.cursor, { free: this.alt, draw: true }); // žymeklis prieš pirmą tašką
      if (this.typed && (this.tool === 'room' || this.tool === 'zone')) {
        const r = this.typedRect();
        if (r) o += `<rect class="pv" x="${r.x0}" y="${r.y0}" width="${r.w}" height="${r.h}"/>` + lbl(r.x0 + r.w / 2, r.y0 + r.h / 2, f1((r.w * r.h) / 1e4) + ' m²');
      }
      if (this.draft && this.draft.pts.length && (this.tool === 'poly' || this.tool === 'zonepoly' || this.tool === 'wall')) {
        const pts = this.draft.pts;
        const last = pts[pts.length - 1];
        const cur = (this.typed && this.typedPoint()) || this.snap(this.cursor, { free: this.alt, ortho: !this.shift, angle: !!this.shift, from: last, draw: true });
        const all = pts.concat([cur]);
        o += `<polyline class="pvl" points="${P(all)}"/>`;
        pts.forEach((v) => (o += `<circle class="hd" cx="${v[0]}" cy="${v[1]}" r="${(4 / s).toFixed(2)}"/>`));
        const L = G.dist(last, cur);
        if (L > 1) o += lbl((last[0] + cur[0]) / 2, (last[1] + cur[1]) / 2 - 16 / s, f1(L / 100) + ' m');
      }
      // prisitraukimo žymeklis: galas – kvadratas, vidurys – trikampis, statmuo – stačiojo kampo ženklas, siena – kryžiukas, kampas – laipsniai
      const si = this.snapInfo;
      if (si && (drawTool || (d && (d.type === 'rect' || d.type === 'measure'))) && si.k !== 'grid' && !this.alt) {
        const [x, y] = si.q, r = 6 / s, st = `style="fill:none;stroke:var(--acc,#ff5a1f);stroke-width:2px;vector-effect:non-scaling-stroke;pointer-events:none"`;
        if (si.k === 'end') o += `<rect class="snapm" data-snap="end" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" ${st}/>`;
        else if (si.k === 'mid') o += `<path class="snapm" data-snap="mid" d="M${x} ${y - r * 1.2}L${x + r * 1.1} ${y + r * 0.8}L${x - r * 1.1} ${y + r * 0.8}Z" ${st}/>`;
        else if (si.k === 'perp') {
          const w = si.w, L = Math.max(1, G.dist(w.a, w.b)), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], f = si.from;
          const dn = Math.hypot(f[0] - x, f[1] - y) || 1, n = [(f[0] - x) / dn, (f[1] - y) / dn], k = 9 / s;
          o += `<path class="snapm" data-snap="perp" d="M${x + u[0] * k} ${y + u[1] * k}L${x + u[0] * k + n[0] * k} ${y + u[1] * k + n[1] * k}L${x + n[0] * k} ${y + n[1] * k}" ${st}/>`;
        } else if (si.k === 'edge') o += `<path class="snapm" data-snap="edge" d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}" ${st}/>`;
        else if (si.k === 'angle') o += `<circle class="snapm" data-snap="angle" cx="${x}" cy="${y}" r="${r}" ${st}/>` + lbl(x + 40 / s, y - 22 / s, si.deg + '°');
        else if (si.k === 'align') o += `<circle class="snapm" data-snap="align" cx="${x}" cy="${y}" r="${r * 0.6}" ${st}/>`;
      }
      if ((this.tool === 'door' || this.tool === 'window') && !d) {
        const ow = this.toolOpt.w || 90;
        const sn = this.nearestWall(this.cursor, ow);
        if (sn) {
          const L = sn.L, u = [(sn.wall.b[0] - sn.wall.a[0]) / L, (sn.wall.b[1] - sn.wall.a[1]) / L], n = [-u[1], u[0]];
          const h = sn.wall.t / 2 + 2;
          const a = [sn.c[0] - u[0] * ow / 2, sn.c[1] - u[1] * ow / 2], b = [sn.c[0] + u[0] * ow / 2, sn.c[1] + u[1] * ow / 2];
          o += `<polygon class="pvo" points="${P([[a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h]])}"/>`;
          o += lbl(sn.c[0], sn.c[1] - sn.wall.t / 2 - 18 / s, ow + ' cm');
        }
      }
      if (this.tool === 'place' && this.toolOpt.cat && !d) {
        const it = { cat: this.toolOpt.cat, x: this.cursor[0], y: this.cursor[1], rot: this.toolOpt.rot || 0, level: this.li };
        if (N.applyVariant && (this.toolOpt.size || this.toolOpt.color)) N.applyVariant(it, this.toolOpt);
        const r = this.snapItem(it, this.cursor, false);
        const c = N.ITEMS[it.cat];
        const dm = N.itemDims(it);
        o += `<g class="it ghost-it" transform="translate(${r.x} ${r.y}) rotate(${r.rot != null ? r.rot : it.rot})">${sym(c.sym, dm.w, dm.d)}</g>`;
        if (c.stairs && N.stairGeom) {
          const sg = N.stairGeom(Object.assign({}, it, { x: r.x, y: r.y }), this.p);
          if (sg) o += lbl(r.x, r.y, r.clash ? 'Netelpa – kerta sieną' : `${sg.n} pak. · h ${String(sg.h).replace('.', ',')} · b ${String(sg.b).replace('.', ',')} cm`);
        }
      }
      return o;
    }
  };
  /** Gryna baldo prisitraukimo funkcija (ta pati kaip 2D plane) – naudoja ir 3D redagavimas. Grąžina { x, y, rot|null }. */
  N.snapItemAt = (p, li, it, pt, free) => N.Plan2D.prototype.snapItem.call({ p, li, snapFree: N.Plan2D.prototype.snapFree }, it, pt, free);
})();
