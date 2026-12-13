/* Namo konfigūratorius — DXF skaitymas braižymo fonui.
   Palaikoma: LINE, LWPOLYLINE, POLYLINE/VERTEX, CIRCLE, ARC, ELLIPSE (apytiksliai), TEXT, MTEXT, INSERT (blokai).
   Grąžina SVG fragmentą (y apverstas) ir mastelį iš $INSUNITS. */
(function () {
  const N = (window.N = window.N || {});
  const UNITS = { 1: [2.54, 'coliai'], 2: [30.48, 'pėdos'], 4: [0.1, 'mm'], 5: [1, 'cm'], 6: [100, 'm'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function pairs(txt) {
    const L = txt.split(/\r?\n/);
    const out = [];
    for (let i = 0; i + 1 < L.length; i += 2) out.push([parseInt(L[i], 10), L[i + 1].trim()]);
    return out;
  }

  // Suskaido į objektus: {type, codes: [[c,v],...]}
  function entitiesOf(P, from, to) {
    const list = [];
    let cur = null;
    for (let i = from; i < to; i++) {
      const [c, v] = P[i];
      if (c === 0) { cur = { type: v, g: [] }; list.push(cur); }
      else if (cur) cur.g.push([c, v]);
    }
    return list;
  }
  const num = (e, c, d = 0) => { const f = e.g.find((x) => x[0] === c); return f ? parseFloat(f[1]) : d; };
  const str = (e, c, d = '') => { const f = e.g.find((x) => x[0] === c); return f ? f[1] : d; };
  const all = (e, c) => e.g.filter((x) => x[0] === c).map((x) => parseFloat(x[1]));

  N.parseDXF = (txt) => {
    const P = pairs(txt);
    // sekcijos
    const sec = {};
    for (let i = 0; i < P.length; i++) {
      if (P[i][0] === 0 && P[i][1] === 'SECTION' && P[i + 1] && P[i + 1][0] === 2) {
        const name = P[i + 1][1];
        let j = i + 2;
        while (j < P.length && !(P[j][0] === 0 && P[j][1] === 'ENDSEC')) j++;
        sec[name] = [i + 2, j];
        i = j;
      }
    }
    // vienetai
    let ins = 0;
    if (sec.HEADER) {
      for (let i = sec.HEADER[0]; i < sec.HEADER[1]; i++) {
        if (P[i][0] === 9 && P[i][1] === '$INSUNITS') { ins = parseInt(P[i + 1][1], 10) || 0; break; }
      }
    }
    // blokai
    const blocks = {};
    if (sec.BLOCKS) {
      const ents = entitiesOf(P, sec.BLOCKS[0], sec.BLOCKS[1]);
      let cur = null;
      ents.forEach((e) => {
        if (e.type === 'BLOCK') { cur = { name: str(e, 2), bx: num(e, 10), by: num(e, 20), ents: [] }; blocks[cur.name] = cur; }
        else if (e.type === 'ENDBLK') cur = null;
        else if (cur) cur.ents.push(e);
      });
    }
    const top = sec.ENTITIES ? entitiesOf(P, sec.ENTITIES[0], sec.ENTITIES[1]) : entitiesOf(P, 0, P.length);

    const paths = []; // [{pts:[[x,y]..], closed}] arba {circle}, {text}
    const xs = [], ys = [];
    let count = 0;
    const I = [1, 0, 0, 1, 0, 0]; // a b c d e f: x' = a x + c y + e
    const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const scaleOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    const push = (pts, closed) => {
      if (pts.length < 2) return;
      paths.push({ pts, closed });
      pts.forEach((p) => { xs.push(p[0]); ys.push(p[1]); });
      count++;
    };
    const arcPts = (m, cx, cy, r, a0, a1) => {
      if (a1 <= a0) a1 += 360;
      const n = Math.max(6, Math.ceil((a1 - a0) / 10));
      const out = [];
      for (let k = 0; k <= n; k++) {
        const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
        out.push(ap(m, cx + r * Math.cos(a), cy + r * Math.sin(a)));
      }
      return out;
    };
    // išlinkimas (bulge) tarp dviejų taškų
    const bulgePts = (m, p0, p1, b) => {
      if (!b) return [ap(m, p1[0], p1[1])];
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
      const c = Math.hypot(dx, dy);
      const th = 4 * Math.atan(b);
      const r = c / (2 * Math.sin(th / 2));
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      const h = r * Math.cos(th / 2);
      const cx = mx - (h * dy) / c, cy = my + (h * dx) / c;
      const a0 = Math.atan2(p0[1] - cy, p0[0] - cx);
      const n = Math.max(4, Math.ceil(Math.abs(th) / 0.2));
      const out = [];
      for (let k = 1; k <= n; k++) {
        const a = a0 + (th * k) / n;
        out.push(ap(m, cx + Math.abs(r) * Math.cos(a), cy + Math.abs(r) * Math.sin(a)));
      }
      return out;
    };

    function walk(ents, m, depth) {
      if (depth > 6) return;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        if (str(e, 67) === '1') continue; // popieriaus erdvė
        switch (e.type) {
          case 'LINE': push([ap(m, num(e, 10), num(e, 20)), ap(m, num(e, 11), num(e, 21))], false); break;
          case 'LWPOLYLINE': {
            const X = all(e, 10), Y = all(e, 20);
            // bulge reikšmės eina po atitinkamo taško
            const B = [];
            let vi = -1;
            e.g.forEach(([c, v]) => { if (c === 10) { vi++; B[vi] = 0; } else if (c === 42 && vi >= 0) B[vi] = parseFloat(v); });
            const closed = (num(e, 70) & 1) === 1;
            const raw = X.map((x, k) => [x, Y[k]]);
            if (!raw.length) break;
            const pts = [ap(m, raw[0][0], raw[0][1])];
            const nseg = closed ? raw.length : raw.length - 1;
            for (let k = 0; k < nseg; k++) pts.push(...bulgePts(m, raw[k], raw[(k + 1) % raw.length], B[k] || 0));
            push(pts, false);
            break;
          }
          case 'POLYLINE': {
            const closed = (num(e, 70) & 1) === 1;
            const raw = [];
            const B = [];
            let j = i + 1;
            while (j < ents.length && ents[j].type === 'VERTEX') { raw.push([num(ents[j], 10), num(ents[j], 20)]); B.push(num(ents[j], 42)); j++; }
            if (j < ents.length && ents[j].type === 'SEQEND') j++;
            i = j - 1;
            if (!raw.length) break;
            const pts = [ap(m, raw[0][0], raw[0][1])];
            const nseg = closed ? raw.length : raw.length - 1;
            for (let k = 0; k < nseg; k++) pts.push(...bulgePts(m, raw[k], raw[(k + 1) % raw.length], B[k] || 0));
            push(pts, false);
            break;
          }
          case 'CIRCLE': push(arcPts(m, num(e, 10), num(e, 20), num(e, 40), 0, 360), true); break;
          case 'ARC': push(arcPts(m, num(e, 10), num(e, 20), num(e, 40), num(e, 50), num(e, 51)), false); break;
          case 'ELLIPSE': {
            const cx = num(e, 10), cy = num(e, 20), mx = num(e, 11), my = num(e, 21), ratio = num(e, 40, 1);
            let t0 = num(e, 41, 0), t1 = num(e, 42, Math.PI * 2);
            if (t1 <= t0) t1 += Math.PI * 2;
            const n = 36, out = [];
            for (let k = 0; k <= n; k++) {
              const t = t0 + ((t1 - t0) * k) / n;
              const x = cx + mx * Math.cos(t) - my * ratio * Math.sin(t);
              const y = cy + my * Math.cos(t) + mx * ratio * Math.sin(t);
              out.push(ap(m, x, y));
            }
            push(out, false);
            break;
          }
          case 'TEXT':
          case 'MTEXT': {
            let t = e.g.filter((x) => x[0] === 1 || x[0] === 3).map((x) => x[1]).join('');
            if (e.type === 'MTEXT') t = t.replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '');
            t = t.replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').trim();
            if (!t) break;
            const [x, y] = ap(m, num(e, 10), num(e, 20));
            const h = num(e, 40, 250) * scaleOf(m);
            paths.push({ text: t, x, y, h, rot: num(e, 50, 0) });
            xs.push(x); ys.push(y);
            count++;
            break;
          }
          case 'INSERT': {
            const b = blocks[str(e, 2)];
            if (!b) break;
            const sx = num(e, 41, 1), sy = num(e, 42, 1), rot = (num(e, 50, 0) * Math.PI) / 180;
            const cs = Math.cos(rot), sn = Math.sin(rot);
            // T(ins) * R * S * T(-base)
            let M = [1, 0, 0, 1, num(e, 10), num(e, 20)];
            M = mul(M, [cs, sn, -sn, cs, 0, 0]);
            M = mul(M, [sx, 0, 0, sy, 0, 0]);
            M = mul(M, [1, 0, 0, 1, -b.bx, -b.by]);
            walk(b.ents, mul(m, M), depth + 1);
            break;
          }
        }
      }
    }
    walk(top, I, 0);
    if (!count) return { count: 0 };

    // atsparios ribos: atmetame pavienius toli esančius elementus
    const q = (arr, f) => { const a = arr.slice().sort((u, v) => u - v); return a[Math.min(a.length - 1, Math.max(0, Math.floor(f * (a.length - 1))))]; };
    let x0 = q(xs, 0.005), x1 = q(xs, 0.995), y0 = q(ys, 0.005), y1 = q(ys, 0.995);
    if (x1 - x0 < 1e-6) { x0 -= 1; x1 += 1; }
    if (y1 - y0 < 1e-6) { y0 -= 1; y1 += 1; }
    let u = UNITS[ins];
    if (!u) {
      const ext = Math.max(x1 - x0, y1 - y0);
      u = ext > 4000 ? [0.1, 'mm (spėta)'] : ext < 150 ? [100, 'm (spėta)'] : [1, 'cm (spėta)'];
    }
    const f = (v) => +v.toFixed(2);
    let svg = '';
    paths.forEach((pa) => {
      if (pa.text) {
        svg += `<text x="${f(pa.x)}" y="${f(-pa.y)}" font-size="${f(pa.h)}" font-family="Arial,sans-serif" fill="#1b1d22" stroke="none"${pa.rot ? ` transform="rotate(${f(-pa.rot)} ${f(pa.x)} ${f(-pa.y)})"` : ''}>${esc(pa.text)}</text>`;
      } else {
        svg += `<path d="M${pa.pts.map((p) => f(p[0]) + ' ' + f(-p[1])).join('L')}${pa.closed ? 'Z' : ''}"/>`;
      }
    });
    // atkarpos prisitraukimui kalibruojant mastelį (SVG koordinatės: y apverstas), iki 20 000 atkarpų
    const segs = [];
    for (const pa of paths) {
      if (pa.text || !pa.pts) continue;
      const P = pa.closed ? pa.pts.concat([pa.pts[0]]) : pa.pts;
      for (let i = 1; i < P.length && segs.length < 80000; i++) segs.push(f(P[i - 1][0]), f(-P[i - 1][1]), f(P[i][0]), f(-P[i][1]));
    }
    return { count, svg, segs, x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cmPerUnit: u[0], unitName: u[1] };
  };
})();
