/* V2-E8 / Modulis B (agentas S4): laisvi aplinkos objektai (core/site.js, p.site.objects be ref) plane – tas pats šaltinis kaip sąmata, 3D ir PP sklypo planas;
   skydelis „Sklypo sodas ir vanduo“ (laiko slankiklis 0–20 m., sezonas, kiekiai, vandens nubėgimas su „Pataisyti“) ir vandens sluoksnis plane.
   Susieti v1 objektai (tvora, lauko zonos, lauko daiktai) plane jau piešiami įprastai – čia nedubliuojami.
   N.Site2D.svg(p, s) → SVG fragmentas (plano cm); planas jį prideda po kiekvieno perpiešimo pirmame antžeminiame aukšte. */
(function () {
  const N = window.N, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!N.Core || !N.Core.site) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FILL = { lawn: '#cfe8bf', bed: '#e7d3b5', paving: '#dcd7cd', deck: '#e9d4b2', pool: '#bfe3f5' };
  const pts = (a) => a.map((v) => v[0] + ',' + v[1]).join(' ');
  /** Aplinkos kiekiai – iš bendro D (core/derive.js D.site), jei jis yra; kitaip tiesiai iš core/site.js. */
  const siteD = (p) => { try { const D = N.Core.derive ? N.Core.derive(p) : null; if (D && D.site) return D.site; } catch (e) { /* be derive */ } return N.Core.site.derive(p); };
  function svg(p, s) {
    const D = siteD(p), w = 1.2 / (s || 1);
    let h = '';
    D.objs.filter((o) => !o.linked).forEach((o) => {
      const P = o.geom.pts, q = o.q || {}, t = esc((N.Core.site.KINDS[o.kind] || {}).name || o.kind);
      if (o.geom.t === 'polygon') h += `<polygon data-site="${esc(o.id)}" points="${pts(P)}" fill="${FILL[o.kind] || '#eee'}" fill-opacity=".75" stroke="#6b7280" stroke-width="${w}"><title>${t} ${N.fmtN ? N.fmtN(q.area || 0, 1) : q.area} m²</title></polygon>`;
      else if (o.geom.t === 'line') {
        const col = o.kind === 'hedge' ? '#4f7a3a' : o.kind === 'wall' ? '#5d4037' : '#37474f', sw = o.kind === 'hedge' ? 50 : o.kind === 'wall' ? 20 : 4;
        h += `<polyline data-site="${esc(o.id)}" points="${pts(o.geom.closed ? P.concat([P[0]]) : P)}" fill="none" stroke="${col}" stroke-opacity="${o.kind === 'hedge' ? 0.6 : 1}" stroke-width="${sw}"${o.kind === 'fence' ? ` stroke-dasharray="${30} ${12}"` : ''}><title>${t}</title></polyline>`;
        if (o.kind === 'fence') (q.postsAt || []).forEach((v) => (h += `<circle cx="${v[0]}" cy="${v[1]}" r="${Math.max(6, 3 / (s || 1))}" fill="#37474f"/>`));
      } else {
        const v = P[0], c = (N.ITEMS || {})[o.cfg.cat] || {}, r = o.kind === 'plant' ? Math.max(30, N.Core.site.plantDims(p, o).w / 2) : 20; // laja pagal rodomus metus
        h += `<circle data-site="${esc(o.id)}" cx="${v[0]}" cy="${v[1]}" r="${r}" fill="${o.kind === 'plant' ? '#9fcf8a' : o.kind === 'light' ? '#ffd54f' : '#cfd8dc'}" fill-opacity=".8" stroke="#4b5563" stroke-width="${w}"><title>${esc(c.name || t)}</title></circle>`;
      }
    });
    return h ? `<g class="site-objs" pointer-events="none">${h}</g>` : '';
  }
  /* ---------- Vanduo plane (Modulis B): nubėgimo rodyklės, balos, srautas į pamatą ---------- */
  const W = { key: null, res: null };
  const waterOf = (p) => {
    const k = (p._rev || 0) + '|' + JSON.stringify((p.site && p.site.time) || {}) + '|' + (p.rooms || []).length;
    if (W.key !== k || W.p !== p) { W.key = k; W.p = p; W.res = N.Core.site.water(p); }
    return W.res;
  };
  function waterSvg(p, s) {
    const R = waterOf(p), w = 1 / (s || 1);
    let h = '';
    R.arrows.forEach((a) => { h += `<line x1="${a.a[0]}" y1="${a.a[1]}" x2="${a.b[0]}" y2="${a.b[1]}" stroke="#1565c0" stroke-width="${1.4 * w}" marker-end="url(#site-arr)" opacity=".75"/>`; });
    R.ponds.forEach((pd) => { h += `<circle cx="${pd.x}" cy="${pd.y}" r="${Math.max(40, Math.sqrt(pd.area) * 60)}" fill="#42a5f5" fill-opacity=".35" stroke="#0d47a1" stroke-width="${2 * w}"><title>${esc(N.t ? N.t('Galima bala') : 'Galima bala')}</title></circle>`; });
    R.findings.filter((f) => f.code === 'foundation').forEach((f) => { h += `<circle cx="${f.at[0]}" cy="${f.at[1]}" r="${12 * w}" fill="#c62828"><title>${esc(f.text)}</title></circle>`; });
    R.downpipes.forEach((d) => { h += `<rect x="${d.x - 6 * w}" y="${d.y - 6 * w}" width="${12 * w}" height="${12 * w}" fill="#455a64"><title>lietvamzdis</title></rect>`; });
    return `<g class="site-water" pointer-events="none"><defs><marker id="site-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker></defs>${h}</g>`;
  }

  /* ---------- Skydelis „Sklypo sodas ir vanduo“ (Išorė ir aplinka → Sklypas) ---------- */
  const nf = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : (+v).toFixed(d));
  const YEARS = [[null, 'Kaip nubraižyta'], [0, 'Sodinimas'], [3, '3 m.'], [5, '5 m.'], [10, '10 m.'], [20, '20 m.']];
  const SEASONS = [['spring', 'Pavasaris'], ['summer', 'Vasara'], ['autumn', 'Ruduo'], ['winter', 'Žiema']];
  function panel(app) {
    const p = app.p, S = N.Core.site, y = S.yearOf(p), se = S.seasonOf(p);
    let h = `<div class="site-garden"><h2>Sklypo sodas ir vanduo</h2><p class="mu">Augalai auga per 0–20 metų (3D, planas, šešėliai ir saulės valandos), vanduo teka pagal reljefą.</p>`;
    h += `<div class="chips">${YEARS.map(([v, t]) => `<button class="chip${y === v ? ' on' : ''}" data-sitey="${v == null ? '' : v}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="chips">${SEASONS.map(([v, t]) => `<button class="chip${se === v ? ' on' : ''}" data-sites="${v}">${esc(t)}</button>`).join('')}</div>`;
    const D = siteD(p), Q = {};
    D.objs.forEach((o) => { const q = o.q || {}; if (o.kind === 'fence') { Q.fence = (Q.fence || 0) + (q.fence || 0); Q.posts = (Q.posts || 0) + (q.posts || 0); } if (o.kind === 'paving') { Q.pav = (Q.pav || 0) + (q.area || 0); Q.base = (Q.base || 0) + (q.gravel || 0) + (q.sand || 0); } if (o.kind === 'lawn') Q.lawn = (Q.lawn || 0) + (q.area || 0); if (o.kind === 'plant') Q.plants = (Q.plants || 0) + 1; });
    const cost = D.lines.reduce((t, l) => { const pr = N.PRICES[l.code]; return t + (pr ? (pr.m + pr.d) * (l.mult || 1) * l.qty : 0); }, 0);
    h += `<p class="mu">Kiekiai: tvora ${nf(Q.fence || 0)} m (${Q.posts || 0} stulpų), dangos ${nf(Q.pav || 0)} m² (pagrindas ${nf(Q.base || 0)} m³), veja ${nf(Q.lawn || 0, 0)} m², augalų ${Q.plants || 0}. Aplinka sąmatoje ≈ ${N.fmtT ? N.fmtT(cost) : Math.round(cost)}.</p>`;
    // GRK-27: augalų įspėjimai (brandi laja prie namo / ribos, šaknys prie pamato)
    const PF = S.plantFindings ? S.plantFindings(p) : [];
    if (PF.length) h += `<ul class="site-wf site-pf">${PF.slice(0, 6).map((f, i) => `<li><b>${esc(f.text)}</b> <button class="btn sm" data-siteplant="${i}">Pataisyti: perkelti toliau</button></li>`).join('')}</ul>${PF.length > 6 ? `<p class="mu">Ir dar ${PF.length - 6}.</p>` : ''}`;
    h += `<label class="f"><span><input type="checkbox" id="f-sitewater" ${app.siteWater ? 'checked' : ''}> Rodyti vandens nubėgimą ir balas</span></label>`;
    if (app.siteWater) {
      const R = waterOf(p);
      h += R.findings.length ? `<ul class="site-wf">${R.findings.slice(0, 6).map((f, i) => `<li><b>${esc(f.text)}</b><br><span class="mu">Galima: ${esc(f.fixes.join(', '))}</span> <button class="btn sm" data-sitefix="${i}">Pataisyti: lietaus talpa</button></li>`).join('')}</ul>` : `<p class="mu">Balų ir srauto į pamatą nerasta.</p>`;
      h += `<table class="atab sm"><thead><tr><th>Paviršius</th><th>A, m²</th><th>C</th><th>Q, l/s</th></tr></thead><tbody>${R.catchments.slice(0, 10).map((c) => `<tr><td>${esc(c.name || c.kind)}</td><td>${nf(c.A)}</td><td>${nf(c.C, 2)}</td><td>${nf(c.Q, 2)}</td></tr>`).join('')}</tbody></table>`;
      h += `<p class="mu">Q = C × i × A, i = ${R.i} l/(s·ha) (projektinis lietus – prielaida, tikslinama); iš viso ${nf(R.Qtotal, 2)} l/s. Lietvamzdžiai: ${R.downpipes.length} (${R.downpipesFrom === 'facade' ? 'iš fasado modulio' : 'namo kampuose – prielaida'}).</p>`;
    }
    return h + '</div>';
  }
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const A = N.App;
  const setTime = (app, patch) => {
    const p = app.p;
    p.site = p.site || {};
    p.site.time = Object.assign({}, p.site.time || {}, patch);
    if (app.v3 && N.Site3D) N.Site3D.setTime(app.v3);
    if (app.save) app.save();
    app.renderPanel(); app.plan.render();
  };
  if (A) {
    wrap(A, 'panelExt', function (orig) { const h = orig.call(this); if (this.plan && this.plan.tool === 'road') return h; return h + panel(this); });
    wrap(A, 'panelInput', function (orig, e, live) {
      if (e.target.id !== 'f-sitewater') return orig.call(this, e, live);
      this.siteWater = e.target.checked; this.renderPanel(); this.plan.render();
    });
    wrap(A, 'panelClick', function (orig, e) {
      const b = e.target.closest && e.target.closest('button');
      const d = b ? b.dataset : {};
      if (b && 'sitey' in d) return setTime(this, { year: d.sitey === '' ? null : +d.sitey });
      if (b && d.sites) return setTime(this, { season: d.sites });
      if (b && d.siteplant != null) {
        if (this.locked) return this.lockedToast && this.lockedToast();
        const f = N.Core.site.plantFindings(this.p)[+d.siteplant];
        if (!f) return;
        const p = this.p, q = f.at;
        let to = null;
        if (f.code === 'crown-boundary') {
          const c = N.G.centroid(N.sitePolygon(p)), dd = Math.hypot(c[0] - q[0], c[1] - q[1]) || 1, k = (f.need - f.dist + 30) / dd;
          to = [q[0] + (c[0] - q[0]) * k, q[1] + (c[1] - q[1]) * k];
        } else {
          let best = null;
          p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => r.pts.forEach((a, i) => { const pr = N.G.proj(a, r.pts[(i + 1) % r.pts.length], q); if (!best || pr.d < best.d) best = { d: pr.d, pt: [a[0] + (r.pts[(i + 1) % r.pts.length][0] - a[0]) * pr.tc, a[1] + (r.pts[(i + 1) % r.pts.length][1] - a[1]) * pr.tc] }; }));
          if (best) { const dx = q[0] - best.pt[0], dy = q[1] - best.pt[1], L = Math.hypot(dx, dy) || 1; to = [best.pt[0] + (dx / L) * (f.need + 30), best.pt[1] + (dy / L) * (f.need + 30)]; }
        }
        if (!to) return;
        if (f.item) { const it = p.items.find((x) => x.id === f.item); if (it) { it.x = Math.round(to[0]); it.y = Math.round(to[1]); } }
        else { const o = (p.site.objects || []).find((x) => x.id === f.id); if (o && o.geom) o.geom.pts[0] = [Math.round(to[0]), Math.round(to[1])]; }
        this.toast && this.toast('Augalas perkeltas: ' + f.text.split(':')[0] + '.');
        return this.commit();
      }
      if (b && d.sitefix != null) {
        if (this.locked) return this.lockedToast && this.lockedToast();
        const f = waterOf(this.p).findings[+d.sitefix];
        if (!f) return;
        const hb = N.houseBBox(this.p), at = f.code === 'foundation' ? [f.at[0] + Math.sign(f.at[0] - (hb.x0 + hb.x1) / 2 || 1) * 300, f.at[1] + Math.sign(f.at[1] - (hb.y0 + hb.y1) / 2 || 1) * 300] : f.at;
        this.p.items.push({ id: N.uid('i'), level: 0, cat: 'rain-tank', x: Math.round(at[0]), y: Math.round(at[1]), rot: 0 });
        this.toast && this.toast('Pridėta požeminė lietaus vandens talpa (APL-50) – sąmatoje etape „Aplinka“.');
        return this.commit();
      }
      return orig.call(this, e);
    });
  }
  N.Site2D = { svg, waterSvg, water: waterOf, panel };
  if (!P2) return;
  const o0 = P2.render;
  P2.render = function (...a) {
    const r = o0.apply(this, a);
    try {
      const p = this.p, g = this.svg && this.svg.querySelector(':scope > g');
      const g0 = N.groundLevels ? N.groundLevels(p)[0] : 0;
      if (p && g && (this.li == null || this.li === (g0 == null ? 0 : g0))) {
        const h = svg(p, this.view && this.view.s); if (h) g.insertAdjacentHTML('afterbegin', h);
        if (this.app && this.app.siteWater && this.app.step === 'ext') g.insertAdjacentHTML('beforeend', waterSvg(p, this.view && this.view.s));
      }
    } catch (e) { console.error('Plano aplinkos objektai', e); }
    return r;
  };
})();
