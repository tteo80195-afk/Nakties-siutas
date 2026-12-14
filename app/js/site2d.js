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
  /* ---------- Sodo objektų braižymas (įrankis „Sodo objektai“): takas / danga, terasa, gyvatvorė, gėlynas, augalų grupė ----------
     Spustelėjimai – taškai; Enter, dvigubas spustelėjimas arba pirmasis taškas – baigti; vienas objektas = vienas atšaukimas (commit). */
  const DRAW = {
    paving: { name: 'Takas / danga', geom: 'polygon', cfg: (d) => ({ mat: d.mat || 'out-paving', base: 'foot' }) },
    deck: { name: 'Terasa', geom: 'polygon', cfg: () => ({ mat: 'out-deck' }) },
    hedge: { name: 'Gyvatvorė', geom: 'line', cfg: (d) => (d.species ? { species: d.species } : {}) },
    bed: { name: 'Gėlynas', geom: 'polygon', cfg: () => ({ mulch: true }) },
    plants: { name: 'Augalų grupė', geom: 'polygon', cfg: () => ({}) },
  };
  const DRAW_DEF = { kind: 'paving', species: 'AUG-K01', hedgeSpecies: 'AUG-S07', mat: 'out-paving' };
  const sheetPlants = () => (Array.isArray(window.SHEET_PLANTS) ? window.SHEET_PLANTS : []);
  /** Sodinimo žingsnis (cm) iš lapo „Sodinimo atstumas“: „1,5 m“, „2–3 m“, „≥ 8 m“, „gyvatvorei 50–70 cm“; nėra – 150 cm. */
  const spacingOf = (id) => {
    const r = sheetPlants().find((x) => x.id === id), t = String((r && r.spacing) || '');
    let m = /([\d,.]+)\s*(?:[–-]\s*[\d,.]+)?\s*cm/.exec(t);
    if (m) return parseFloat(m[1].replace(',', '.'));
    m = /([\d,.]+)\s*(?:[–-]\s*[\d,.]+)?\s*m\b/.exec(t);
    if (m) return parseFloat(m[1].replace(',', '.')) * 100;
    return 150;
  };
  /** Augalų taškai poligone kas žingsnį (tinklelis nuo poligono centro), ne daugiau 300. */
  function plantGrid(poly, step) {
    const bb = N.G.bbox(poly), c = N.G.centroid(poly), out = [];
    const x0 = c[0] - Math.ceil((c[0] - bb.x0) / step) * step, y0 = c[1] - Math.ceil((c[1] - bb.y0) / step) * step;
    for (let x = x0; x <= bb.x1; x += step) for (let y = y0; y <= bb.y1; y += step) if (N.G.inPoly([x, y], poly) && out.length < 300) out.push([Math.round(x), Math.round(y)]);
    if (!out.length) out.push([Math.round(c[0]), Math.round(c[1])]);
    return out;
  }
  function drawPanel(app) {
    const d = (app.siteDraw = Object.assign({}, DRAW_DEF, app.siteDraw || {}));
    let h = `<div class="site-draw"><h2>Sklypo sodo objektai</h2><p class="mu">Spustelėkite taškus plane. Enter, dvigubas spustelėjimas arba pirmasis taškas – baigti; Backspace – atšaukti tašką, Esc – nutraukti. Kiekis ir kaina sąmatoje atsinaujina iškart, atšaukti – Ctrl+Z.</p>`;
    h += `<div class="chips">${Object.entries(DRAW).map(([k, v]) => `<button class="chip${d.kind === k ? ' on' : ''}" data-sitedraw="${k}">${esc(v.name)}</button>`).join('')}</div>`;
    if (d.kind === 'paving') h += `<label class="f">Danga<select id="f-sitemat">${(N.matsOf ? N.matsOf('out') : []).filter((m) => m.price && !/water|grass/.test(m.id)).map((m) => `<option value="${esc(m.id)}" ${d.mat === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`;
    if (d.kind === 'plants' || d.kind === 'hedge') {
      const list = sheetPlants().filter((r) => d.kind === 'plants' || /gyvatvor|bordiūr/i.test((r.group || '') + ' ' + (r.spacing || '')));
      const cur = d.kind === 'hedge' ? d.hedgeSpecies : d.species;
      h += `<label class="f">Rūšis (lapas „Augalų augimas“)<select id="f-sitesp">${list.map((r) => `<option value="${esc(r.id)}" ${cur === r.id ? 'selected' : ''}>${esc(r.name)} – ${esc(r.id)}</option>`).join('')}</select></label>`;
      if (d.kind === 'plants') h += `<p class="mu">Augalai sodinami kas ${N.fmtN ? N.fmtN(spacingOf(cur) / 100, 2) : spacingOf(cur) / 100} m (lapo „Sodinimo atstumas“).</p>`;
    }
    const dr = app.plan && app.plan.siteDraft;
    if (dr && dr.pts.length) h += `<p class="mu">Taškų: ${dr.pts.length}.</p>`;
    return h + '</div>';
  }
  /** Baigti brėžinį: sukuria objektą (ar augalų grupę) ir vienu commit įrašo istorijoje. */
  function finishDraw(app) {
    const pl = app.plan, dr = pl && pl.siteDraft, d = Object.assign({}, DRAW_DEF, app.siteDraw || {}), D = DRAW[d.kind];
    if (!dr || !D) return false;
    const pts = dr.pts.slice();
    pl.siteDraft = null;
    if (D.geom === 'polygon' ? pts.length < 3 : pts.length < 2) { pl.render(); return false; }
    if (app.locked) { app.lockedToast && app.lockedToast(); return false; }
    const p = app.p, S = N.Core.site;
    let made = 0;
    if (d.kind === 'plants') { plantGrid(pts, spacingOf(d.species)).forEach((q) => { S.add(p, { kind: 'plant', geom: { t: 'point', pts: [q] }, cfg: { species: d.species } }); made++; }); }
    else { S.add(p, { kind: d.kind, geom: { t: D.geom, pts }, cfg: d.kind === 'hedge' ? { species: d.hedgeSpecies } : D.cfg(d) }); made = 1; }
    app.toast && app.toast(`${D.name}: pridėta ${made === 1 ? '1 objektas' : made + ' augalų'} – sąmata atnaujinta. Atšaukti – Ctrl+Z.`);
    app.commit();
    return true;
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
    wrap(A, 'panelExt', function (orig) { if (this.plan && this.plan.tool === 'siteobj') return drawPanel(this); const h = orig.call(this); if (this.plan && this.plan.tool === 'road') return h; return h + panel(this); });
    wrap(A, 'panelInput', function (orig, e, live) {
      if (e.target.id === 'f-sitesp' || e.target.id === 'f-sitemat') { const cur = Object.assign({}, DRAW_DEF, this.siteDraw || {}); this.siteDraw = Object.assign(cur, e.target.id === 'f-sitemat' ? { mat: e.target.value } : cur.kind === 'hedge' ? { hedgeSpecies: e.target.value } : { species: e.target.value }); this.renderPanel(); return; }
      if (e.target.id !== 'f-sitewater') return orig.call(this, e, live);
      this.siteWater = e.target.checked; this.renderPanel(); this.plan.render();
    });
    wrap(A, 'panelClick', function (orig, e) {
      const b = e.target.closest && e.target.closest('button');
      const d = b ? b.dataset : {};
      if (b && d.sitedraw) { this.siteDraw = Object.assign({}, DRAW_DEF, this.siteDraw || {}, { kind: d.sitedraw }); if (this.plan) this.plan.siteDraft = null; this.renderPanel(); this.plan.render(); return; }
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
        const dr = this.tool === 'siteobj' && this.siteDraft;
        if (dr && dr.pts.length) {
          const sc = this.view && this.view.s || 1, Q = dr.pts.concat(this.cursor ? [this.cursor] : []);
          g.insertAdjacentHTML('beforeend', `<g class="site-draft" pointer-events="none"><polyline points="${pts(Q)}" fill="${(DRAW[(this.app.siteDraw || {}).kind] || {}).geom === 'polygon' ? 'rgba(45,127,249,.12)' : 'none'}" stroke="#2d7ff9" stroke-width="${2 / sc}" stroke-dasharray="${6 / sc} ${4 / sc}"/>${dr.pts.map((v) => `<circle cx="${v[0]}" cy="${v[1]}" r="${4 / sc}" fill="#2d7ff9"/>`).join('')}</g>`);
        }
      }
    } catch (e) { console.error('Plano aplinkos objektai', e); }
    return r;
  };
  const wrapP = (name, fn) => { const o = P2[name]; P2[name] = function (...a) { return fn.call(this, o, ...a); }; };
  wrapP('down', function (orig, e) {
    if (this.tool !== 'siteobj' || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    if (this.app && this.app.locked) { this.app.lockedToast && this.app.lockedToast(); return; }
    const w = this.toWorld(e), q = e.altKey ? [Math.round(w[0]), Math.round(w[1])] : [Math.round(w[0] / 10) * 10, Math.round(w[1] / 10) * 10];
    const dr = (this.siteDraft = this.siteDraft || { pts: [] });
    const kind = DRAW[((this.app && this.app.siteDraw) || DRAW_DEF).kind] || DRAW.paving;
    if (kind.geom === 'polygon' && dr.pts.length >= 3 && N.G.dist(dr.pts[0], q) < 12 / ((this.view && this.view.s) || 1)) { finishDraw(this.app); return; }
    const last = dr.pts[dr.pts.length - 1];
    if (!last || N.G.dist(last, q) > 5) dr.pts.push(q);
    this.render();
    if (this.app) this.app.renderPanel();
  });
  wrapP('move', function (orig, e) {
    const r = orig.call(this, e);
    if (this.tool === 'siteobj' && this.siteDraft) { this.cursor = this.toWorld(e); this.renderSoon ? this.renderSoon() : this.render(); }
    return r;
  });
  wrapP('dbl', function (orig, e) { if (this.tool === 'siteobj') { if (this.siteDraft) finishDraw(this.app); return; } return orig.call(this, e); });
  wrapP('key', function (orig, e) {
    if (this.tool === 'siteobj' && this.siteDraft) {
      if (e.key === 'Enter') { finishDraw(this.app); return true; }
      if (e.key === 'Escape') { this.siteDraft = null; this.render(); return true; }
      if (e.key === 'Backspace') { this.siteDraft.pts.pop(); if (!this.siteDraft.pts.length) this.siteDraft = null; this.render(); return true; }
    }
    return orig.call(this, e);
  });
  N.Site2D.draw = { DRAW, finish: finishDraw, spacingOf, plantGrid };
})();
