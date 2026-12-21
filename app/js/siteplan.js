/* Namo konfigūratorius — sklypo planas: laisvos formos sklypo riba, įvažiavimo įrankis, šiaurės rodyklė ir šešėlių studija.
   Įkeliama po siteui.js; praplečia N.App ir N.Plan2D metodus.
   Modelis:
     p.site.poly  = [[x, y], ...]   neprivaloma sklypo riba (plano cm); x, y, w, d laikomi lygūs jos gaubiančiam stačiakampiui
     p.site.north = laipsniai       šiaurės kryptis pagal laikrodžio rodyklę nuo plano viršaus (jau naudoja 3D ir norms.js)
     room.path, room.pw             įvažiavimo / tako ašis ir plotis (sukuria „Įvažiavimas“ įrankis; pts – jų kontūras)
   Šešėlių studijos būsena (data, valanda) – tik sąsajoje, į projektą nerašoma. */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype, T = N.Terrain, G = N.G, esc = N.esc;
  if (!A || !P2 || !T || !N.sitePolygon) return;
  const f1 = (v) => N.fmtN(v, 1);
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const site = (p) => (p.site = p.site || {});
  const MAX_SLOPE = 12; // %, įvažiavimo nuolydis, nuo kurio įspėjama

  const css = `
  .sp-hit{fill:none;stroke:transparent;stroke-width:12px;vector-effect:non-scaling-stroke;pointer-events:stroke;cursor:pointer}
  .sp-on{fill:none;stroke:#2d7ff9;stroke-width:2.5px;vector-effect:non-scaling-stroke;pointer-events:none}
  .sp-v{fill:#fff;stroke:#2d7ff9;stroke-width:2px;vector-effect:non-scaling-stroke;cursor:move}
  .sp-v.on{fill:#2d7ff9}
  .sp-m{fill:light-dark(rgba(255,255,255,.85),rgba(30,32,36,.85));stroke:#2d7ff9;stroke-width:1.2px;vector-effect:non-scaling-stroke;cursor:copy}
  .sp-mp{stroke:#2d7ff9;stroke-width:1.2px;vector-effect:non-scaling-stroke;pointer-events:none}
  .sp-len{fill:#2d7ff9;font-weight:600;pointer-events:none;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round}
  .rd-prev{fill:rgba(160,160,160,.35);stroke:#555;stroke-width:1px;stroke-dasharray:5 3;vector-effect:non-scaling-stroke;pointer-events:none}
  .rd-axis{fill:none;stroke:#555;stroke-width:1px;stroke-dasharray:2 3;vector-effect:non-scaling-stroke;pointer-events:none}
  .rd-lab{fill:light-dark(#333,#ddd);font-weight:700;pointer-events:none;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round}
  .rd-lab.bad{fill:#d33}
  .sh-g{pointer-events:none}
  .sh-g path{fill:light-dark(#2b3440,#000)}
  .sp-attr{pointer-events:none;font-size:10px;fill:light-dark(#555,#aaa)}
  .sp-north{pointer-events:none}
  .sp-north circle{fill:light-dark(rgba(255,255,255,.9),rgba(30,32,36,.9));stroke:light-dark(#bbb,#555);stroke-width:1px}
  .sp-north path.n{fill:#d33}
  .sp-north path.s{fill:light-dark(#999,#777)}
  .sp-north text{fill:light-dark(#222,#eee);font-size:12px;font-weight:700;text-anchor:middle}
  .sp-sun{stroke:#f2a516;stroke-width:2px;fill:#ffd257}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Saulė ---------- */
  const D2R = Math.PI / 180;
  const SUN_DAYS = { mar: { doy: 80, name: 'kovo 21 d.', month: 3 }, jun: { doy: 172, name: 'birželio 21 d.', month: 6 }, dec: { doy: 355, name: 'gruodžio 21 d.', month: 12 } };
  /** Saulės padėtis Lietuvoje (vasaros laikas – kovo pabaiga–spalio pabaiga): {alt, az} laipsniais, az nuo šiaurės pagal laikrodį. */
  function sunAt(doy, hour, lat = 55) {
    if (N.Sun) { const g = N.Sun.site(N.App && N.App.p); return N.Sun.pos(doy, hour, g.lat, g.lon); } // tikslus (sun.js)
    const dec = 23.44 * Math.sin((2 * Math.PI * (284 + doy)) / 365) * D2R;
    const dst = doy >= 87 && doy <= 300;
    const H = (hour - (dst ? 1.4 : 0.4) - 12) * 15 * D2R, phi = lat * D2R;
    const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
    return { alt: alt / D2R, az: ((az / D2R + 540) % 360) };
  }
  N.sunAt = sunAt;
  N.SUN_DAYS = SUN_DAYS;
  A.sun = { on: false, day: 'mar', hour: 12 };
  const northOf = (p) => +((p.site || {}).north) || 0;
  /** Namo šešėlio daugiakampiai plane (cm) duotai saulės padėčiai. */
  function shadowShapes(p, sp) {
    if (sp.alt <= 2) return [];
    const b = (sp.az + northOf(p)) * D2R;
    const sx = Math.sin(b), sy = -Math.cos(b), t = Math.tan(sp.alt * D2R);
    const base = -45;
    const off = (h) => [(-sx * Math.max(0, h - base)) / t, (-sy * Math.max(0, h - base)) / t];
    const mv = (v, h) => { const o = off(h); return [v[0] + o[0], v[1] + o[1]]; };
    const out = [];
    const prism = (poly, h1) => {
      out.push(poly);
      out.push(poly.map((v) => mv(v, h1)));
      for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length]; out.push([a, c, mv(c, h1), mv(a, h1)]); }
    };
    const lv = N.groundLevels(p);
    lv.forEach((i, k) => {
      const L = N.getLevel(p, i) || { height: 270, slab: 30 };
      const z1 = k < lv.length - 1 ? N.levelZ(p, lv[k + 1]) : N.levelZ(p, i) + L.height;
      N.levelPolys(p, i).forEach((q) => prism(q, z1));
    });
    const fit = N.getRoofPlanes(p);
    if (fit && fit.planes && fit.planes.some((q) => q.z)) {
      fit.planes.forEach((pl) => { if (pl.z) out.push(pl.poly.map((v, i) => mv(v, pl.z[i]))); });
      // nuo sienų viršaus iki stogo krašto (karnizai, frontonai)
      fit.planes.forEach((pl) => { if (!pl.z) return; for (let i = 0; i < pl.poly.length; i++) { const j = (i + 1) % pl.poly.length; out.push([pl.poly[i], pl.poly[j], mv(pl.poly[j], pl.z[j]), mv(pl.poly[i], pl.z[i])]); } });
    } else if (lv.length) {
      const top = lv[lv.length - 1], L = N.getLevel(p, top) || { height: 270 };
      const rt = N.ROOF_TYPES[(p.roof || {}).type] || {};
      const zr = N.levelZ(p, top) + L.height + (rt.pitched ? 280 : 40);
      N.levelPolys(p, top).forEach((q) => prism(q, zr));
    }
    // medžiai ir lauko objektai (aukštis – nuo žemės ties objektu)
    const mvr = (v, h) => [v[0] + (-sx * Math.max(0, h)) / t, v[1] + (-sy * Math.max(0, h)) / t];
    const ring = (c, r, n = 10) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * 2 * Math.PI) * r, c[1] + Math.sin((i / n) * 2 * Math.PI) * r]);
    const lift = (poly, h0, h1) => {
      const A = poly.map((v) => mvr(v, h0)), B = poly.map((v) => mvr(v, h1));
      out.push(A, B);
      for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; out.push([A[i], A[j], B[j], B[i]]); }
    };
    // V2-E8 (Modulis B): augalų šešėliai pagal rodomus metus (core/site.js plantDims); laisvi augalai (p.site.objects) – kaip daiktai
    const SITE = N.Core && N.Core.site;
    const plantObjs = SITE ? SITE.objects(p).filter((o) => o.kind === 'plant') : [];
    const byItem = new Map(plantObjs.filter((o) => o.item).map((o) => [o.item.id, o]));
    const casters = (p.items || []).slice();
    plantObjs.filter((o) => !o.linked).forEach((o) => casters.push({ id: o.id, cat: o.cfg.cat || 'tree', x: o.geom.pts[0][0], y: o.geom.pts[0][1], level: 0, _site: o }));
    casters.forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c || !c.outdoor || (it.level || 0) !== 0) return;
      let d = N.itemDims(it);
      const so = it._site || byItem.get(it.id);
      if (so && SITE) { const g = SITE.plantDims(p, so); d = { w: g.w, d: g.w, h: g.h }; }
      if (d.h < 35) return;
      const ctr = [it.x, it.y], r = Math.max(d.w, d.d) / 2;
      const model = c.model || '';
      if (/^(tree|birch|pine)$/.test(model)) {
        const hc = d.h * (model === 'pine' ? 0.5 : 0.38);
        lift([[it.x - 12, it.y - 12], [it.x + 12, it.y - 12], [it.x + 12, it.y + 12], [it.x - 12, it.y + 12]], 0, hc);
        lift(ring(ctr, r * 0.92), hc, d.h * 0.97);
      } else if (/^(conifer|thuja)$/.test(model)) {
        const base = ring(ctr, r * 0.95), b0 = base.map((v) => mvr(v, d.h * 0.08)), apex = mvr(ctr, d.h);
        out.push(b0);
        for (let i = 0; i < b0.length; i++) out.push([b0[i], b0[(i + 1) % b0.length], apex]);
      } else {
        const foot = G.itemPts ? G.itemPts(it, d.w, d.d) : G.rectPts(it.x - d.w / 2, it.y - d.d / 2, d.w, d.d);
        lift(foot, 0, d.h);
      }
    });
    return out;
  }

  /* ---------- Įvažiavimas ---------- */
  /** Juosta aplink ašį (plotis w), grąžina kontūrą. */
  function buffer(path, w) {
    const h = w / 2, n = path.length, L = [], R = [];
    const nrm = (a, b) => { const d = G.dist(a, b) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; };
    for (let i = 0; i < n; i++) {
      const n1 = i > 0 ? nrm(path[i - 1], path[i]) : null, n2 = i < n - 1 ? nrm(path[i], path[i + 1]) : null;
      let m = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : n1 || n2;
      const ml = Math.hypot(m[0], m[1]) || 1;
      m = [m[0] / ml, m[1] / ml];
      const k = Math.min(3, 1 / Math.max(0.2, m[0] * (n1 || n2)[0] + m[1] * (n1 || n2)[1]));
      L.push([path[i][0] + m[0] * h * k, path[i][1] + m[1] * h * k]);
      R.push([path[i][0] - m[0] * h * k, path[i][1] - m[1] * h * k]);
    }
    return L.concat(R.reverse()).map((v) => [Math.round(v[0]), Math.round(v[1])]);
  }
  /** Nuolydžiai: [{a, b, pct}] – ašies atkarpos (įvažiavimas su path) arba ilgoji ašis. */
  function slopesOf(p, r) {
    let path = r.path;
    if (Array.isArray(path) && path.length >= 2 && r.pw) {
      const bf = buffer(path, r.pw);
      if (bf.length === r.pts.length) {
        const dx = r.pts[0][0] - bf[0][0], dy = r.pts[0][1] - bf[0][1];
        const ok = bf.every((v, i) => Math.abs(v[0] + dx - r.pts[i][0]) < 3 && Math.abs(v[1] + dy - r.pts[i][1]) < 3);
        if (ok) { if (dx || dy) r.path = path = path.map((v) => [v[0] + dx, v[1] + dy]); }
        else {
          // pakeistas kampas: ašį atkuriame iš kontūro porų (i ↔ 2n−1−i), plotį – iš galų
          const n = path.length, P = r.pts;
          path = path.map((_, i) => [Math.round((P[i][0] + P[2 * n - 1 - i][0]) / 2), Math.round((P[i][1] + P[2 * n - 1 - i][1]) / 2)]);
          const w = (G.dist(P[0], P[2 * n - 1]) + G.dist(P[n - 1], P[n])) / 2;
          if (path.every((v, i) => i === 0 || G.dist(v, path[i - 1]) > 20) && w > 40) { r.path = path; r.pw = Math.round(w); }
          else path = null;
        }
      } else path = null;
    } else path = null;
    if (!path) {
      // ilgiausia kraštinė – kryptis; matuojama per centrą
      let best = null;
      for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], d = G.dist(a, b); if (!best || d > best.d) best = { a, b, d }; }
      if (!best || best.d < 100) return [];
      const u = [(best.b[0] - best.a[0]) / best.d, (best.b[1] - best.a[1]) / best.d];
      const c = G.centroid(r.pts);
      let t0 = Infinity, t1 = -Infinity;
      r.pts.forEach((v) => { const t = (v[0] - c[0]) * u[0] + (v[1] - c[1]) * u[1]; t0 = Math.min(t0, t); t1 = Math.max(t1, t); });
      path = [[c[0] + u[0] * (t0 + 30), c[1] + u[1] * (t0 + 30)], [c[0] + u[0] * (t1 - 30), c[1] + u[1] * (t1 - 30)]];
    }
    const out = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], d = G.dist(a, b);
      if (d < 50) continue;
      out.push({ a, b, pct: ((T.ground(p, b[0], b[1]) - T.ground(p, a[0], a[1])) / d) * 100 });
    }
    return out;
  }
  N.drivewaySlopes = (p, r) => slopesOf(p, r);
  A.roadKind = 'driveway';
  A.roadW = 0;
  const roadWidth = (app) => app.roadW || (app.roadKind === 'driveway' ? 300 : 120);
  A.finishRoad = function () {
    const pl = this.plan, d = pl.roadDraft;
    pl.roadDraft = null;
    if (!d || d.pts.length < 2) { pl.render(); return; }
    const pw = roadWidth(this), type = this.roadKind === 'driveway' ? 'driveway' : 'patio';
    const path = d.pts.map((v) => [Math.round(v[0]), Math.round(v[1])]);
    const r = { id: N.uid('r'), level: 0, type, name: this.uniqueName(type === 'driveway' ? 'Įvažiavimas' : 'Takas', 0), pts: buffer(path, pw), path, pw };
    this.p.rooms.push(r);
    this.commit();
    this.setTool('select');
    this.select({ kind: 'room', id: r.id });
    const mx = Math.max(0, ...slopesOf(this.p, r).map((s) => Math.abs(s.pct)));
    if (mx > MAX_SLOPE) this.toast(`Įvažiavimo nuolydis ${Math.round(mx)} % – per status (rekomenduojama iki ${MAX_SLOPE} %). Pratęskite kelią vingiu arba pakeiskite reljefą.`);
  };

  /* ---------- Plano įvykiai ---------- */
  wrap(P2, 'hit', function (orig, e) {
    const el = e.target.closest && e.target.closest('[data-k]');
    if (el) {
      const k = el.dataset.k;
      if (k === 'site') return { kind: 'site' };
      if (k === 'sv') return { kind: 'svert', i: +el.dataset.i };
      if (k === 'sm') return { kind: 'smid', i: +el.dataset.i };
    }
    return orig.call(this, e);
  });
  const ensurePoly = (p) => { const s = site(p); if (!N.siteIsPoly(p)) s.poly = N.sitePolygon(p).map((v) => [Math.round(v[0]), Math.round(v[1])]); return s.poly; };
  wrap(P2, 'downSelect', function (orig, e, w) {
    const h = this.hit(e);
    if (!h || !['site', 'svert', 'smid'].includes(h.kind)) return orig.call(this, e, w);
    const p = this.p;
    if (this.app.locked) return;
    if (h.kind === 'site') { this.app.select({ kind: 'site' }); this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y }; return; }
    const poly = ensurePoly(p);
    let i = h.i;
    if (h.kind === 'svert' && e.altKey) {
      if (poly.length <= 3) { this.app.toast('Sklypas turi turėti bent 3 kampus.'); return; }
      poly.splice(i, 1); N.siteSync(p); this.app.sel = { kind: 'site' }; this.app.commit(); return;
    }
    if (h.kind === 'smid') {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      poly.splice(i + 1, 0, [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]);
      i = i + 1;
    }
    this.app.sel = { kind: 'site', vi: i };
    this.drag = { type: 'sitev', i, start: w, orig: poly[i].slice(), moved: h.kind === 'smid' };
    this.app.changed(true);
  });
  wrap(P2, 'down', function (orig, e) {
    if (this.tool !== 'road' || this.app.locked || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    this.svg.setPointerCapture(e.pointerId);
    const w = this.toWorld(e);
    const q = e.altKey ? w : [Math.round(w[0] / 10) * 10, Math.round(w[1] / 10) * 10];
    const d = (this.roadDraft = this.roadDraft || { pts: [] });
    const last = d.pts[d.pts.length - 1];
    if (!last || G.dist(last, q) > 20) d.pts.push(q);
    this.render();
  });
  wrap(P2, 'move', function (orig, e) {
    const d = this.drag;
    if (d && d.type === 'sitev') {
      const w = this.toWorld(e);
      this.cursor = w;
      const poly = site(this.p).poly;
      if (!poly || !poly[d.i]) return;
      let x = d.orig[0] + w[0] - d.start[0], y = d.orig[1] + w[1] - d.start[1];
      if (!e.altKey) {
        x = Math.round(x / 10) * 10; y = Math.round(y / 10) * 10;
        // lygiuoti su kaimyniniais kampais
        const tol = 8 / this.view.s;
        [poly[(d.i + poly.length - 1) % poly.length], poly[(d.i + 1) % poly.length]].forEach((v) => { if (Math.abs(v[0] - x) < tol) x = v[0]; if (Math.abs(v[1] - y) < tol) y = v[1]; });
      }
      if (x === poly[d.i][0] && y === poly[d.i][1]) return;
      poly[d.i] = [Math.round(x), Math.round(y)];
      d.moved = true;
      N.siteSync(this.p);
      this.app.changed(true);
      return;
    }
    const r = orig.call(this, e);
    if (!d && this.tool === 'road') { this.cursor = this.toWorld(e); this.renderSoon(); }
    return r;
  });
  wrap(P2, 'up', function (orig, e) {
    const d = this.drag;
    if (!d || d.type !== 'sitev') return orig.call(this, e);
    this.drag = null;
    if (d.moved) this.app.commit(); else this.render();
  });
  wrap(P2, 'dbl', function (orig, e) {
    if (this.tool === 'road') { if (this.roadDraft) this.app.finishRoad(); return; }
    return orig.call(this, e);
  });
  wrap(P2, 'key', function (orig, e) {
    if (this.tool === 'road' && this.roadDraft) {
      if (e.key === 'Enter') { this.app.finishRoad(); return true; }
      if (e.key === 'Escape') { this.roadDraft = null; this.render(); return true; }
      if (e.key === 'Backspace') { this.roadDraft.pts.pop(); if (!this.roadDraft.pts.length) this.roadDraft = null; this.render(); return true; }
    }
    return orig.call(this, e);
  });

  /* ---------- Plano sluoksnis ---------- */
  const pstr = (q) => q.map((v) => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ');
  function slopeLabels(p, r, s) {
    let h = '';
    slopesOf(p, r).forEach((sg) => {
      const m = [(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2];
      const bad = Math.abs(sg.pct) > MAX_SLOPE;
      h += `<text class="rd-lab${bad ? ' bad' : ''}" x="${m[0].toFixed(0)}" y="${m[1].toFixed(0)}" text-anchor="middle" style="font-size:${(11 / s).toFixed(1)}px">${sg.pct >= 0 ? '↗' : '↘'} ${N.fmtN(Math.abs(sg.pct), 0)} %${bad ? ' !' : ''}</text>`;
    });
    return h;
  }
  N.shadowShapes = (p, sp) => shadowShapes(p, sp); // saulės valandų žemėlapiui (sunhours.js)
  function layer(pl) {
    const p = pl.p, app = pl.app, s = pl.view.s, ext = app.step === 'ext';
    let under = '', over = '';
    if (pl.li !== 0) return { under, over };
    const poly = N.sitePolygon(p);
    // šešėliai
    if (ext && app.sun.on) {
      const D = SUN_DAYS[app.sun.day];
      const sh = shadowShapes(p, sunAt(D.doy, app.sun.hour));
      // visi kontūrai viena kryptimi – „nonzero“ užpildas tada sujungia juos be skylių
      sh.forEach((q) => { let a = 0; for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; a += u[0] * w[1] - w[0] * u[1]; } if (a < 0) q.reverse(); });
      if (sh.length) under += `<g class="sh-g" opacity="0.26"><path fill-rule="nonzero" d="${sh.map((q) => 'M' + q.map((v) => v[0].toFixed(0) + ' ' + v[1].toFixed(0)).join('L') + 'Z').join('')}"/></g>`;
    }
    if (N.siteIsPoly(p)) under += `<polygon class="site" points="${pstr(poly)}"/>`;
    if (ext) {
      // įvažiavimų nuolydžiai
      p.rooms.forEach((r) => { if (r.level === 0 && (r.type === 'driveway' || (r.path && r.pw))) over += slopeLabels(p, r, s); });
      // sklypo riba – pasirinkimas ir kampai
      const sel = app.sel && app.sel.kind === 'site' ? app.sel : null;
      over += `<polygon class="sp-hit" data-k="site" points="${pstr(poly)}"/>`;
      if (sel) {
        over += `<polygon class="sp-on" points="${pstr(poly)}"/>`;
        const c = G.centroid(poly);
        poly.forEach((a, i) => {
          const b = poly[(i + 1) % poly.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const L = G.dist(a, b);
          if (L > 60 / s) {
            const nn = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
            const sg = (m[0] - c[0]) * nn[0] + (m[1] - c[1]) * nn[1] > 0 ? 1 : -1;
            const lp = [m[0] + nn[0] * sg * 16 / s, m[1] + nn[1] * sg * 16 / s];
            over += `<text class="sp-len" x="${lp[0].toFixed(0)}" y="${(lp[1] + 4 / s).toFixed(0)}" text-anchor="middle" style="font-size:${(11 / s).toFixed(1)}px">${N.fmtN(L / 100, 2)} m</text>`;
            const r = 6 / s;
            over += `<g data-k="sm" data-i="${i}"><circle class="sp-m" cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="${r.toFixed(2)}"/><path class="sp-mp" d="M${(m[0] - r * 0.55).toFixed(1)} ${m[1].toFixed(1)}H${(m[0] + r * 0.55).toFixed(1)}M${m[0].toFixed(1)} ${(m[1] - r * 0.55).toFixed(1)}V${(m[1] + r * 0.55).toFixed(1)}"/></g>`;
          }
        });
        poly.forEach((a, i) => { over += `<circle class="sp-v${sel.vi === i ? ' on' : ''}" data-k="sv" data-i="${i}" cx="${a[0]}" cy="${a[1]}" r="${(7 / s).toFixed(2)}"/>`; });
      }
      // kelio juodraštis
      const d = pl.roadDraft;
      if (pl.tool === 'road' && (d || pl.cursor)) {
        const pts = (d ? d.pts : []).concat(pl.cursor ? [pl.cursor] : []);
        if (pts.length >= 2) {
          const pw = roadWidth(app);
          over += `<polygon class="rd-prev" points="${pstr(buffer(pts, pw))}"/><polyline class="rd-axis" points="${pstr(pts)}"/>`;
          over += slopeLabels(p, { pts: buffer(pts, pw), path: pts, pw }, s);
        }
      }
    }
    return { under, over };
  }
  function northArrow(pl) {
    const p = pl.p, app = pl.app;
    const W = pl.svg.clientWidth || 600;
    const ins = app.insets || { r: 70, t: 40 };
    const cx = W - Math.max(ins.r, 20) - 40, cy = Math.max(ins.t, 10) + 46;
    let h = `<g class="sp-north" transform="translate(${cx} ${cy})"><circle r="22"/>`;
    if (app.step === 'ext' && app.sun.on) {
      const D = SUN_DAYS[app.sun.day], sp = sunAt(D.doy, app.sun.hour);
      if (sp.alt > 0) { const b = (sp.az + northOf(p)) * D2R; h += `<line x1="0" y1="0" x2="${(Math.sin(b) * 34).toFixed(1)}" y2="${(-Math.cos(b) * 34).toFixed(1)}" stroke="#f2a516" stroke-width="2"/><circle class="sp-sun" cx="${(Math.sin(b) * 34).toFixed(1)}" cy="${(-Math.cos(b) * 34).toFixed(1)}" r="6"/>`; }
    }
    h += `<g transform="rotate(${northOf(p)})"><path class="n" d="M0 -17L6 0H-6Z"/><path class="s" d="M0 17L6 0H-6Z"/><text y="-24" transform="rotate(${-northOf(p)} 0 -28)" dy="0">Š</text></g></g>`;
    return h;
  }
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    if (!this.p) return;
    let L;
    try { L = layer(this); } catch (e) { console.error('siteplan layer', e); return; }
    const g = this.svg.querySelector(':scope > g');
    if (!g) return;
    if (N.siteIsPoly(this.p)) { const r = g.querySelector('rect.site'); if (r) r.remove(); }
    if (L.under) g.insertAdjacentHTML('afterbegin', L.under);
    if (L.over) g.insertAdjacentHTML('beforeend', L.over);
    if (this.app.step !== 'cost' && this.app.step !== 'build') this.svg.insertAdjacentHTML('beforeend', northArrow(this));
    const cd = (this.p.site || {}).cadastre; // CC BY 4.0: šaltinio nuoroda matoma ten, kur rodoma kadastro riba
    if (cd && cd.att && this.app.step === 'ext') this.svg.insertAdjacentHTML('beforeend', `<text class="sp-attr" x="8" y="${(this.svg.clientHeight || 400) - 8}">${esc(cd.att)}</text>`);
  });

  /* ---------- Skydelis ---------- */
  wrap(A, 'selObj', function (orig) {
    if (this.sel && this.sel.kind === 'site') return site(this.p);
    return orig.call(this);
  });
  wrap(A, 'deleteSel', function (orig) {
    const s = this.sel;
    if (!s || s.kind !== 'site') return orig.call(this);
    if (this.locked) return this.lockedToast();
    const poly = site(this.p).poly;
    if (s.vi == null || !poly) { this.toast('Sklypo ištrinti negalima. Galite grąžinti stačiakampę formą.'); return; }
    if (poly.length <= 3) { this.toast('Sklypas turi turėti bent 3 kampus.'); return; }
    poly.splice(s.vi, 1);
    N.siteSync(this.p);
    this.sel = { kind: 'site' };
    this.commit();
  });
  function distNote(p) {
    const d = N.siteBoundaryDist(p);
    if (d == null) return '';
    if (d < 0) return `<div class="warn">Namas išeina už sklypo ribos.</div>`;
    if (d < 300) {
      // SCN-07: tie patys du pasiūlymai, kaip normų skydelyje – vienu paspaudimu
      const f = N.Norms && N.Norms.check(p).find((x) => x.code === 'boundary');
      const can = f && f.fx && N.Norms.fixLabel(p, f);
      if (f && f.severity !== 'klaida') return `<div class="note">Iki sklypo ribos ${f1(d / 100)} m – kaimyno sutikimas pažymėtas.</div>`;
      return `<div class="warn">Iki sklypo ribos tik ${f1(d / 100)} m. Arčiau nei 3 m reikia kaimyno sutikimo (STR 2.02.12:2026 10 p.).${f ? `<div class="row" style="margin-top:8px">${can ? '<button class="btn sm acc" data-sfit="1">Pastumti iki normos</button>' : ''}<button class="btn sm" data-sconsent="1">Bus kaimyno sutikimas</button></div>` : ''}</div>`;
    }
    return `<p class="mu">Mažiausias atstumas nuo namo iki ribos – ${f1(d / 100)} m.</p>`;
  }
  function panelSite(app) {
    const p = app.p, poly = N.sitePolygon(p), a = N.siteArea(p);
    let per = 0;
    poly.forEach((v, i) => (per += G.dist(v, poly[(i + 1) % poly.length])));
    let h = `<div><h2>Sklypo riba</h2><div class="kpi"><div class="hi"><b>${f1(a / 100)} a</b><span>${Math.round(a).toLocaleString('lt-LT')} m²</span></div><div><b>${f1(per / 100)} m</b><span>perimetras</span></div><div><b>${poly.length}</b><span>kampai</span></div></div>`;
    h += distNote(p);
    h += `<p class="mu">Tempkite kampus. „+“ kraštinės viduryje – naujas kampas. Alt + spustelėti kampą arba Delete – pašalinti kampą.</p></div>`;
    h += `<div class="row">${N.siteIsPoly(p) ? '<button class="btn" data-srect="1">Grąžinti stačiakampį</button>' : ''}<button class="btn" data-cad="1">Sklypo riba pagal kadastro Nr.</button><button class="btn" data-sedit="1">Įvesti ribas ilgiais ir kampais</button><button class="btn builder-only" data-survey="1">Importuoti geodeziją (DXF)</button><button class="btn builder-only" data-lks="1">Ribų taškai LKS-94</button></div>`;
    return h;
  }

  /* ---------- Sklypo ribų įvedimas be kadastro: kraštinės ilgiais ir kampais arba taškais (m) ----------
     N.SiteEdit.fromEdges(tekstas) – eilutė „ilgis_m  vidinis_kampas_°“ (kampas – kraštinės pabaigoje; paskutinėje neprivalomas); pirma kraštinė – į dešinę,
       vidus – dešinėje judėjimo krypties; neužsidarymas ≤ max(0,5 m; 2 % perimetro) išskirstomas proporcingai ilgiams (Bowditch), daugiau – klaida.
     N.SiteEdit.fromPoints(tekstas) – eilutė „x y“ (m, y žemyn kaip plane).
     N.SiteEdit.apply(app, pts) – ribos taškai (plano cm, centruojami ties dabartiniu sklypu), vienas atšaukimo žingsnis.
     Rezultatas: { ok, pts (cm), area (m²), per (m), gap (m), n, msg }. */
  const nums = (l) => String(l).replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g) || [];
  function finish(pts, gap, extra) {
    const per = pts.reduce((t, v, i) => t + G.dist(v, pts[(i + 1) % pts.length]), 0) / 100;
    let a = 0; pts.forEach((v, i) => { const w = pts[(i + 1) % pts.length]; a += v[0] * w[1] - w[0] * v[1]; });
    a = Math.abs(a) / 2 / 1e4;
    // savaiminis susikirtimas: ne-gretimų kraštinių sankirta
    const X = (a1, a2, b1, b2) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a1, a2, b1) * o(a1, a2, b2) < 0 && o(b1, b2, a1) * o(b1, b2, a2) < 0; };
    const n = pts.length; let cross = false;
    for (let i = 0; i < n && !cross; i++) for (let j = i + 2; j < n && !cross; j++) { if (i === 0 && j === n - 1) continue; if (X(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) cross = true; }
    if (cross) return { ok: false, msg: 'Kraštinės kertasi – patikrinkite kampus (vidinis kampas – sklypo viduje, ne išorėje).', gap };
    return Object.assign({ ok: true, pts, area: Math.round(a * 10) / 10, per: Math.round(per * 100) / 100, gap, n }, extra || {});
  }
  function fromEdges(txt) {
    const rows = String(txt || '').split(/\n/).map(nums).filter((r) => r.length >= 1);
    if (rows.length < 3) return { ok: false, msg: 'Reikia bent 3 kraštinių (eilutė: ilgis m, kampas °).' };
    const L = rows.map((r) => +r[0]), A = rows.map((r) => (r[1] != null ? +r[1] : null));
    if (L.some((v) => !(v > 0.2 && v < 2000))) return { ok: false, msg: 'Kraštinės ilgis turi būti 0,2–2000 m.' };
    if (A.slice(0, -1).some((v) => v == null || !(v > 5 && v < 355))) return { ok: false, msg: 'Kiekvienos kraštinės (išskyrus paskutinę) pabaigoje reikia vidinio kampo 5–355°.' };
    let x = 0, y = 0, ang = 0;
    const raw = [[0, 0]];
    for (let i = 0; i < L.length; i++) {
      x += Math.cos((ang * Math.PI) / 180) * L[i] * 100; y += Math.sin((ang * Math.PI) / 180) * L[i] * 100;
      raw.push([x, y]);
      if (i < L.length - 1) ang += 180 - A[i];
    }
    const gapV = [raw[raw.length - 1][0], raw[raw.length - 1][1]], gap = Math.hypot(gapV[0], gapV[1]) / 100, per = L.reduce((t, v) => t + v, 0);
    if (gap > Math.max(0.5, 0.02 * per)) return { ok: false, msg: `Kontūras neužsidaro: tarpas ${f1(gap)} m (leidžiama ${f1(Math.max(0.5, 0.02 * per))} m). Patikrinkite ilgius ir kampus.`, gap };
    // Bowditch: tarpas išskirstomas proporcingai nueitam keliui
    let run = 0; const adj = raw.slice(0, -1).map((v, i) => { if (i) run += L[i - 1]; const k = run / per; return [v[0] - gapV[0] * k, v[1] - gapV[1] * k]; });
    return finish(adj, gap);
  }
  function fromPoints(txt) {
    const rows = String(txt || '').split(/\n/).map(nums).filter((r) => r.length >= 2).map((r) => [+r[r.length - 2] * 100, +r[r.length - 1] * 100]);
    if (rows.length < 3) return { ok: false, msg: 'Reikia bent 3 taškų (eilutė: x y metrais).' };
    return finish(rows, 0);
  }
  /** Centruoja ties dabartiniu sklypu (namas lieka toje pačioje vietoje sklypo vidurio atžvilgiu) ir įrašo p.site.poly. */
  function applyPoly(app, res, hold) {
    if (!res || !res.ok) return false;
    if (app.locked) { app.lockedToast && app.lockedToast(); return false; }
    const p = app.p, s = site(p), c = N.sitePolygon(p), cb = G.bbox(c), nb = G.bbox(res.pts);
    const dx = (cb.x0 + cb.x1) / 2 - (nb.x0 + nb.x1) / 2, dy = (cb.y0 + cb.y1) / 2 - (nb.y0 + nb.y1) / 2;
    s.poly = res.pts.map((v) => [Math.round(v[0] + dx), Math.round(v[1] + dy)]);
    N.siteSync(p); p._rev = (p._rev || 0) + 1;
    if (!hold) app.commit(); // hold – kvietėjas pats įrašo likusius laukus ir daro vieną commit (vienas atšaukimo žingsnis)
    return true;
  }
  N.SiteEdit = { fromEdges, fromPoints, apply: applyPoly };
  function openEdit(app) {
    const exE = '30   90\n20   90\n30   90\n20', exP = '0 0\n30 0\n30 20\n0 20';
    app.dialog(`<h3>Sklypo ribos be kadastro</h3><p class="mu">Įveskite sklypo kontūrą iš matavimų. Pirmoji kraštinė brėžiama į dešinę, kontūras eina pagal laikrodžio rodyklę.</p>
      <div class="chips"><button type="button" class="chip on" data-sem="e">Kraštinės ir kampai</button><button type="button" class="chip" data-sem="p">Taškai (x, y m)</button></div>
      <textarea id="se-t" rows="8" style="width:100%;font-family:monospace" placeholder="${exE}"></textarea>
      <p class="mu" id="se-h">Eilutė – viena kraštinė: <b>ilgis m</b>, tarpas, <b>vidinis kampas °</b> kraštinės pabaigoje (paskutinei kampo nereikia).</p>
      <div class="note" id="se-r">Įveskite bent 3 kraštines.</div>
      <div class="row"><button class="btn" value="cancel">Atšaukti</button><button class="btn pri" value="ok" id="se-ok" disabled>Taikyti sklypui</button></div>`, (v, f) => {
      if (v !== 'ok') return;
      const R = f.dataset.mode === 'p' ? fromPoints(f.querySelector('#se-t').value) : fromEdges(f.querySelector('#se-t').value);
      if (applyPoly(app, R)) app.toast(`Sklypo riba pakeista: ${f1(R.area / 100)} a (${R.area} m²), ${R.n} kampai. Atšaukti – Ctrl+Z.`);
    });
    const f = document.getElementById('dlgf'), t = f.querySelector('#se-t'), r = f.querySelector('#se-r'), ok = f.querySelector('#se-ok'), hint = f.querySelector('#se-h');
    f.dataset.mode = 'e';
    const upd = () => {
      const R = f.dataset.mode === 'p' ? fromPoints(t.value) : fromEdges(t.value);
      ok.disabled = !R.ok;
      r.className = R.ok ? 'note' : 'warn';
      r.textContent = R.ok ? `Plotas ${R.area} m² (${f1(R.area / 100)} a), perimetras ${R.per} m, ${R.n} kampai${R.gap > 0.005 ? `; neužsidarymas ${f1(R.gap)} m išskirstytas` : ''}.` : (t.value.trim() ? R.msg : (f.dataset.mode === 'p' ? 'Įveskite bent 3 taškus.' : 'Įveskite bent 3 kraštines.'));
    };
    t.addEventListener('input', upd);
    f.querySelectorAll('[data-sem]').forEach((b) => b.addEventListener('click', () => {
      f.dataset.mode = b.dataset.sem;
      f.querySelectorAll('[data-sem]').forEach((x) => x.classList.toggle('on', x === b));
      t.placeholder = b.dataset.sem === 'p' ? exP : exE;
      hint.innerHTML = b.dataset.sem === 'p' ? 'Eilutė – vienas kampas: <b>x y</b> metrais (y – žemyn, kaip plane), eilės tvarka aplink sklypą.' : 'Eilutė – viena kraštinė: <b>ilgis m</b>, tarpas, <b>vidinis kampas °</b> kraštinės pabaigoje (paskutinei kampo nereikia).';
      upd();
    }));
  }
  N.SiteEdit.open = openEdit;

  /* ===== Sklypo riba pagal kadastro numerį (geoportal.lt / INSPIRE WFS, CC BY 4.0) =====
     Šaltinis: VĮ Registrų centras, Nekilnojamojo turto kadastro atviri duomenys (CC BY 4.0), INSPIRE rinkinys „Cadastral Parcels“
     (Statybos sektoriaus plėtros agentūra): https://www.inspire-geoportal.lt/geoserver/cp/wfs, sluoksnis cp:CP.CadastralParcel, laukas label = kadastro Nr.
     Naršyklė tiesiogiai kreiptis gali tik jei serveris leidžia CORS (2026-12-20 neleidžia) – tada: nuoroda + įklijavimas arba failas (GeoJSON, EPSG:3346),
     arba `node tools/kadastras.js <Nr.>`. Reljefas iš šio šaltinio NEkraunamas (aukščių duomenų su aiškia licencija nėra – žr. aplinka.md). */
  const CAD = {
    WFS: 'https://www.inspire-geoportal.lt/geoserver/cp/wfs',
    ATTR: 'Sklypo riba: © VĮ Registrų centras, NTK atviri duomenys, CC BY 4.0 (INSPIRE WFS, geoportal.lt); perprojektuota į plano koordinates.',
    LIC: 'https://creativecommons.org/licenses/by/4.0/',
  };
  /** „5350/0005:0163“ (taip pat tarpai, brūkšneliai, trumpesni numeriai) → kanoninis kadastro Nr. arba null. */
  CAD.normalize = (t) => {
    const m = String(t || '').trim().match(/^(\d{4})\s*[\/\\]\s*(\d{4})\s*[:;.]\s*(\d{1,4})$/);
    return m ? `${m[1]}/${m[2]}:${m[3].padStart(4, '0')}` : null;
  };
  CAD.url = (nr) => `${CAD.WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=cp:CP.CadastralParcel&outputFormat=application/json&srsName=EPSG:3346&cql_filter=${encodeURIComponent(`label='${nr}'`)}`;
  const inLKS = (E, Nn) => E > 2e5 && E < 7.5e5 && Nn > 5.8e6 && Nn < 6.3e6;
  /** GeoJSON tekstas (WFS atsakymas ar failas) → { ok, parcels: [{ nr, area, ring: [[E, N], …] }], msg }. Koordinatės – LKS-94 (EPSG:3346): [Y rytai, X šiaurė]. */
  CAD.parse = (txt) => {
    let J;
    try { J = typeof txt === 'string' ? JSON.parse(txt) : txt; } catch (e) { return { ok: false, msg: 'Failas nėra GeoJSON (JSON) – parsisiųskite atsakymą nuoroda „Atidaryti atsakymą“ ir įklijuokite visą tekstą.' }; }
    const fs = !J ? [] : J.type === 'FeatureCollection' ? J.features || [] : J.type === 'Feature' ? [J] : J.coordinates ? [{ geometry: J, properties: {} }] : [];
    const out = [];
    let multi = false, skew = false;
    fs.forEach((ft) => {
      const g = ft && ft.geometry; if (!g) return;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      if (polys.length > 1) multi = true;
      polys.forEach((pl) => {
        let ring = (pl[0] || []).map((c) => [+c[0], +c[1]]);
        if (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring = ring.slice(0, -1);
        if (ring.length < 3 || ring.some((c) => !isFinite(c[0]) || !isFinite(c[1]))) return;
        if (!ring.every((c) => inLKS(c[0], c[1]))) { skew = true; return; }
        const pr = ft.properties || {};
        out.push({ nr: pr.label || null, area: +pr.areavalue || null, use: pr.description || '', ver: pr.versionid || '', ring });
      });
    });
    if (!out.length) return { ok: false, msg: skew ? 'Koordinatės ne LKS-94 (EPSG:3346): parsisiųskite su srsName=EPSG:3346 (nuoroda programoje tokia pati).' : 'Sklypo kontūro faile nerasta (tuščias atsakymas – patikrinkite kadastro numerį).' };
    out.sort((a, b) => G.absArea(b.ring) - G.absArea(a.ring));
    return { ok: true, parcels: out, multi };
  };
  /** Kontūras plano cm: x = rytai, y = −šiaurė (plano viršus – šiaurė), centruota; + LKS taškai ir platuma/ilguma. */
  CAD.toPlan = (par) => {
    const r = par.ring, E0 = r.reduce((t, c) => t + c[0], 0) / r.length, N0 = r.reduce((t, c) => t + c[1], 0) / r.length;
    const pts = r.map((c) => [Math.round((c[0] - E0) * 100), Math.round(-(c[1] - N0) * 100)]);
    const geo = N.Sun && N.Sun.lks2wgs ? N.Sun.lks2wgs(N0, E0) : null; // lks2wgs(X šiaurė, Y rytai)
    return { pts, E0, N0, geo, area: Math.round(G.absArea(pts) / 100) / 100 };
  };
  /** Įrašo kontūrą į p.site (vienas atšaukimo žingsnis): poly centruotas ties dabartiniu sklypu, lks taškai, platuma/ilguma, šiaurė 0°, šaltinio žyma. */
  CAD.apply = (app, par) => {
    if (app.locked) { app.lockedToast && app.lockedToast(); return false; }
    const T = CAD.toPlan(par);
    if (!applyPoly(app, { ok: true, pts: T.pts }, true)) return false;
    const p = app.p, s = site(p), poly = s.poly;
    // poly centruotas pagal dabartinį sklypą – LKS taškai su ta pačia plano padėtimi
    s.lks = { pts: poly.map((q, i) => ({ x: q[0], y: q[1], X: +par.ring[i][1].toFixed(2), Y: +par.ring[i][0].toFixed(2) })) };
    if (T.geo) s.geo = { lat: +T.geo.lat.toFixed(6), lon: +T.geo.lon.toFixed(6) };
    s.north = 0; // kadastro kontūras orientuotas šiaurės atžvilgiu (plano viršus – šiaurė)
    s.ntrSrc = 'kadastras';
    s.cadastre = { nr: par.nr || null, area: par.area || null, use: par.use || '', ver: par.ver ? String(par.ver).slice(0, 10) : '', src: 'VĮ Registrų centras, NTK atviri duomenys', lic: 'CC BY 4.0', att: CAD.ATTR };
    N.siteSync(p); p._rev = (p._rev || 0) + 1; app.commit();
    return true;
  };
  /** Tiesioginis kreipimasis (veikia tik jei serveris leidžia CORS ar programa pasiekiama per tarpinį serverį). */
  CAD.fetch = async (nr, ms) => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = ctl ? setTimeout(() => ctl.abort(), ms || 8000) : 0;
    try {
      const r = await fetch(CAD.url(nr), ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } finally { clearTimeout(tm); }
  };
  N.Cadastre = CAD;
  function openCadastre(app) {
    const cur = (site(app.p).cadastre || {}).nr || '';
    app.dialog(`<h3>Sklypo riba pagal kadastro numerį</h3>
      <p class="mu">Įveskite sklypo kadastro numerį (pvz., 5350/0005:0163) – ribos kontūras bus paimtas iš atvirų Registrų centro duomenų (geoportal.lt). Aukščių (reljefo) šis šaltinis neduoda – juos įveskite pasirinkdami šabloną ar importuodami geodeziją.</p>
      <label class="f">Kadastro Nr.<input id="cd-nr" value="${cur}" placeholder="5350/0005:0163" autocomplete="off"></label>
      <div class="row"><button type="button" class="btn" id="cd-go">Rasti sklypą</button> <a id="cd-open" class="btn" target="_blank" rel="noopener" style="display:none">Atidaryti atsakymą</a></div>
      <div id="cd-paste" style="display:none"><p class="mu">Naršyklė negali pati paimti duomenų iš serverio. Spustelėkite „Atidaryti atsakymą“, nukopijuokite visą tekstą ir įklijuokite čia (arba pasirinkite išsaugotą failą).</p>
        <textarea id="cd-t" rows="5" style="width:100%;font-family:monospace" placeholder='{"type":"FeatureCollection", …}'></textarea>
        <label class="f">Arba failas (.json, .geojson)<input type="file" id="cd-f" accept=".json,.geojson,application/json"></label></div>
      <div class="note" id="cd-r">Įveskite kadastro numerį.</div>
      <p class="mu" style="font-size:12px">${CAD.ATTR} Licencija: <a href="${CAD.LIC}" target="_blank" rel="noopener">CC BY 4.0</a>. Matininko ribos ženklinimas ir sklypo plano tikslumas – matininko atsakomybė.</p>
      <div class="row"><button class="btn" value="cancel">Atšaukti</button><button class="btn pri" value="ok" id="cd-ok" disabled>Taikyti sklypui</button></div>`, (v) => {
      if (v !== 'ok' || !st.par) return;
      if (CAD.apply(app, st.par)) app.toast(`Sklypo riba pakeista pagal kadastrą ${st.par.nr || ''}: ${f1(N.siteArea(app.p) / 100)} a. Atšaukti – Ctrl+Z.`);
    });
    const st = { par: null };
    const F = document.getElementById('dlgf'), q = (s) => F.querySelector(s), nrI = q('#cd-nr'), R = q('#cd-r'), ok = q('#cd-ok');
    const show = (res, nr) => {
      st.par = null; ok.disabled = true;
      if (!res.ok) { R.className = 'warn'; R.textContent = res.msg; return; }
      const want = nr ? res.parcels.find((x) => x.nr === nr) : null, par = want || res.parcels[0];
      if (nr && !want && res.parcels.length > 1) { R.className = 'warn'; R.textContent = `Faile ${res.parcels.length} sklypai, bet ${nr} tarp jų nėra.`; return; }
      const T = CAD.toPlan(par), dev = par.area ? Math.abs(T.area - par.area) / par.area : 0;
      st.par = par; ok.disabled = false;
      R.className = dev > 0.03 ? 'warn' : 'note';
      R.textContent = `Sklypas ${par.nr || ''}: kontūro plotas ${T.area} m² (${f1(T.area / 100)} a), ${par.ring.length} kampų${par.area ? `; registro plotas ${par.area} m²${dev > 0.03 ? ' – skiriasi daugiau nei 3 %, patikrinkite' : ''}` : ''}.${res.multi ? ' Daugiadalis sklypas – imama didžiausia dalis.' : ''}`;
    };
    const manual = (nr) => { q('#cd-paste').style.display = ''; const a = q('#cd-open'); a.style.display = ''; a.href = CAD.url(nr); };
    q('#cd-go').addEventListener('click', async () => {
      const nr = CAD.normalize(nrI.value);
      if (!nr) { R.className = 'warn'; R.textContent = 'Numerio formatas: 4 skaitmenys / 4 skaitmenys : sklypo Nr., pvz. 5350/0005:0163.'; return; }
      nrI.value = nr; R.className = 'note'; R.textContent = 'Ieškoma…';
      try { show(CAD.parse(await CAD.fetch(nr)), nr); } catch (e) { manual(nr); R.className = 'note'; R.textContent = 'Tiesioginis kreipimasis neįmanomas (serveris neleidžia naršyklei) – naudokite nuorodą ir įklijavimą.'; }
    });
    q('#cd-t').addEventListener('input', (e) => show(CAD.parse(e.target.value), CAD.normalize(nrI.value)));
    q('#cd-f').addEventListener('change', (e) => { const fl = e.target.files && e.target.files[0]; if (!fl) return; const rd = new FileReader(); rd.onload = () => show(CAD.parse(String(rd.result)), CAD.normalize(nrI.value)); rd.readAsText(fl); });
  }
  CAD.open = openCadastre;
  function panelRoadTool(app) {
    const ws = app.roadKind === 'driveway' ? [250, 300, 350, 400] : [90, 120, 150, 200];
    let h = `<div><h2>Įrankis</h2><h3>Įvažiavimas ar takas</h3><p class="mu">Spustelėkite kelio taškus nuo gatvės iki namo. Kelias seka reljefą; nuolydis rodomas kiekvienoje atkarpoje, virš ${MAX_SLOPE} % – raudonai.</p></div>`;
    h += `<div><h2>Tipas</h2><div class="chips"><button class="chip${app.roadKind === 'driveway' ? ' on' : ''}" data-rdk="driveway">Įvažiavimas (trinkelės)</button><button class="chip${app.roadKind === 'path' ? ' on' : ''}" data-rdk="path">Pėsčiųjų takas</button></div>`;
    h += `<h2 style="margin-top:12px">Plotis</h2><div class="chips">${ws.map((w) => `<button class="chip${roadWidth(app) === w ? ' on' : ''}" data-rdw="${w}">${N.fmtN(w / 100, 1)} m</button>`).join('')}</div></div>`;
    h += `<div class="row">${app.plan.roadDraft && app.plan.roadDraft.pts.length >= 2 ? '<button class="btn pri" data-rdend="1">Baigti kelią (Enter)</button>' : ''}<button class="btn" data-act="tool-select">Atšaukti (Esc)</button></div>`;
    return h;
  }
  function panelSun(app) {
    const p = app.p, S = app.sun, D = SUN_DAYS[S.day], sp = sunAt(D.doy, S.hour);
    let h = `<div><h2>Saulė ir šešėliai</h2><label class="f"><span><input type="checkbox" id="f-sunon" ${S.on ? 'checked' : ''}> Rodyti namo šešėlį plane</span></label>`;
    h += `<div class="chips">${Object.entries(SUN_DAYS).map(([k, v]) => `<button class="chip${S.day === k ? ' on' : ''}" data-sunday="${k}">${v.name.replace(' d.', '')}</button>`).join('')}</div>`;
    h += `<div class="chips">${[9, 12, 15, 18].map((x) => `<button class="chip${S.hour === x ? ' on' : ''}" data-sunh="${x}">${x}:00</button>`).join('')}</div>`;
    h += sp.alt > 0 ? `<p class="mu">${esc(D.name)} ${S.hour}:00 saulė ${Math.round(sp.alt)}° virš horizonto, ${azName(sp.az)}. Šešėlis ~${N.fmtN(1 / Math.tan(sp.alt * D2R), 1)} karto ilgesnis už aukštį.</p>` : `<p class="mu">${esc(D.name)} ${S.hour}:00 saulė jau nusileidusi.</p>`;
    h += `<label class="f">Šiaurės kryptis, ° (pagal laikrodžio rodyklę nuo plano viršaus)<input id="f-north" type="number" min="-180" max="360" step="5" value="${Math.round(northOf(p))}"></label></div>`;
    return h;
  }
  const azName = (az) => { const n = ['šiaurėje', 'šiaurės rytuose', 'rytuose', 'pietryčiuose', 'pietuose', 'pietvakariuose', 'vakaruose', 'šiaurės vakaruose']; return n[Math.round(az / 45) % 8]; };
  wrap(A, 'panelSel', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'site') return panelSite(this);
    let h = orig.call(this);
    if (s && s.kind === 'room') {
      const r = this.selObj();
      if (r && r.level === 0 && (r.type === 'driveway' || r.path)) {
        const sl = slopesOf(this.p, r);
        if (sl.length) {
          const mx = Math.max(...sl.map((q) => Math.abs(q.pct)));
          h += mx > MAX_SLOPE ? `<div class="warn">Didžiausias nuolydis ${N.fmtN(mx, 0)} % – automobiliui per status (rekomenduojama iki ${MAX_SLOPE} %, žiemą – iki 8 %). Pratęskite kelią vingiu arba pakeiskite reljefą.</div>`
            : `<div class="note">Didžiausias nuolydis ${N.fmtN(mx, 0)} % – tinka${mx > 8 ? ', bet žiemą gali būti slidu' : ''}.</div>`;
        }
      }
    }
    return h;
  });
  wrap(A, 'panelExt', function (orig) {
    if (this.plan.tool === 'road') return panelRoadTool(this);
    let h = orig.call(this);
    const p = this.p;
    if (N.siteIsPoly(p)) {
      h = h.replace(/<div class="g2"><label class="f">Plotis, m<input id="f-sw"[\s\S]*?<\/p>/, `<p class="mu">Laisvos formos sklypas: ${f1(N.siteArea(p) / 100)} a (${Math.round(N.siteArea(p)).toLocaleString('lt-LT')} m²), ${N.sitePolygon(p).length} kampai.</p>`);
    }
    // sklypo ribos veiksmai – po tvoros mygtukais
    const extra = `<div class="row"><button class="btn" data-ssel="1">Keisti sklypo ribas</button><button class="btn" data-cad="1">Sklypo riba pagal kadastro Nr.</button><button class="btn" data-sedit="1">Įvesti ribas ilgiais ir kampais</button><button class="btn builder-only" data-survey="1">Importuoti geodeziją (DXF)</button><button class="btn builder-only" data-lks="1">Ribų taškai LKS-94</button></div>${distNote(p)}`;
    const k = h.indexOf('<div class="row"><button class="btn" data-act="tool-zone">');
    h = k >= 0 ? h.slice(0, k) + extra + h.slice(k) : h + extra;
    return h + panelSun(this);
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    if (d.sfit || d.sconsent) {
      if (this.locked) return this.lockedToast();
      const f = N.Norms.check(this.p).find((x) => x.code === 'boundary');
      if (f) N.Norms.applyFix(this, d.sfit ? f : Object.assign({}, f, { fx: f.fx2 }));
      return;
    }
    if (d.cad) return openCadastre(this);
    if (d.sedit) return openEdit(this);
    if (!(d.ssel || d.srect || d.survey || d.rdk || d.rdw || d.rdend || d.sunday || d.sunh)) return orig.call(this, e);
    const p = this.p;
    if (d.sunday || d.sunh) {
      if (d.sunday) this.sun.day = d.sunday;
      if (d.sunh) this.sun.hour = +d.sunh;
      this.sun.on = true;
      if (this.v3 && this.v3.setDaylight) this.v3.setDaylight({ hour: this.sun.hour, month: SUN_DAYS[this.sun.day].month });
      this.renderPanel(); this.plan.render();
      return;
    }
    if (d.ssel) return this.select({ kind: 'site' });
    if (d.survey) return N.Survey ? N.Survey.open(this) : this.toast('Geodezijos importas neįkeltas.');
    if (d.rdk) { this.roadKind = d.rdk; this.roadW = 0; this.renderPanel(); this.plan.render(); return; }
    if (d.rdw) { this.roadW = +d.rdw; this.renderPanel(); this.plan.render(); return; }
    if (d.rdend) return this.finishRoad();
    if (this.locked) return this.lockedToast();
    if (d.srect) { const s = site(p); N.siteSync(p); delete s.poly; this.sel = { kind: 'site' }; return this.commit(); }
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target, id = el.id;
    if (id !== 'f-sunon' && id !== 'f-north') return orig.call(this, e, live);
    if (id === 'f-sunon') {
      this.sun.on = el.checked;
      if (el.checked && this.v3 && this.v3.setDaylight) this.v3.setDaylight({ hour: this.sun.hour, month: SUN_DAYS[this.sun.day].month });
      this.renderPanel(); this.plan.render(); return;
    }
    if (live) return;
    if (this.locked) return this.lockedToast();
    const v = parseFloat(String(el.value).replace(',', '.'));
    if (isFinite(v)) { site(this.p).north = ((Math.round(v) % 360) + 360) % 360; this.commit(); }
  });
  wrap(A, 'setTool', function (orig, t, opt) {
    if (this.plan && t !== 'road') this.plan.roadDraft = null;
    if (t === 'road' && this.sel) { this.sel = null; if (this.v3) this.v3.select(null); }
    return orig.call(this, t, opt);
  });
  // įrankio skydelis kelio piešimo metu atnaujinamas, kad atsirastų „Baigti“
  wrap(A, 'onRender', function (orig, step) {
    const d = this.plan && this.plan.roadDraft, n = d ? d.pts.length : 0;
    if (this.plan && this.plan.tool === 'road' && n !== this._rdN) { this._rdN = n; clearTimeout(this._rdT); this._rdT = setTimeout(() => this.renderPanel(), 0); }
    return orig ? orig.call(this, step) : undefined;
  });
})();
