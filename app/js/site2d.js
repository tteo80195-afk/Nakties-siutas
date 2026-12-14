/* V2-E8 (agentas S4): laisvi aplinkos objektai (core/site.js, p.site.objects be ref) plane – tas pats šaltinis kaip sąmata, 3D ir PP sklypo planas.
   Susieti v1 objektai (tvora, lauko zonos, lauko daiktai) plane jau piešiami įprastai – čia nedubliuojami.
   N.Site2D.svg(p, s) → SVG fragmentas (plano cm); planas jį prideda po kiekvieno perpiešimo pirmame antžeminiame aukšte. */
(function () {
  const N = window.N, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!N.Core || !N.Core.site) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FILL = { lawn: '#cfe8bf', bed: '#e7d3b5', paving: '#dcd7cd', deck: '#e9d4b2', pool: '#bfe3f5' };
  const pts = (a) => a.map((v) => v[0] + ',' + v[1]).join(' ');
  function svg(p, s) {
    const D = N.Core.site.derive(p), w = 1.2 / (s || 1);
    let h = '';
    D.objs.filter((o) => !o.linked).forEach((o) => {
      const P = o.geom.pts, q = o.q || {}, t = esc((N.Core.site.KINDS[o.kind] || {}).name || o.kind);
      if (o.geom.t === 'polygon') h += `<polygon data-site="${esc(o.id)}" points="${pts(P)}" fill="${FILL[o.kind] || '#eee'}" fill-opacity=".75" stroke="#6b7280" stroke-width="${w}"><title>${t} ${N.fmtN ? N.fmtN(q.area || 0, 1) : q.area} m²</title></polygon>`;
      else if (o.geom.t === 'line') {
        const col = o.kind === 'hedge' ? '#4f7a3a' : o.kind === 'wall' ? '#5d4037' : '#37474f', sw = o.kind === 'hedge' ? 50 : o.kind === 'wall' ? 20 : 4;
        h += `<polyline data-site="${esc(o.id)}" points="${pts(o.geom.closed ? P.concat([P[0]]) : P)}" fill="none" stroke="${col}" stroke-opacity="${o.kind === 'hedge' ? 0.6 : 1}" stroke-width="${sw}"${o.kind === 'fence' ? ` stroke-dasharray="${30} ${12}"` : ''}><title>${t}</title></polyline>`;
        if (o.kind === 'fence') (q.postsAt || []).forEach((v) => (h += `<circle cx="${v[0]}" cy="${v[1]}" r="${Math.max(6, 3 / (s || 1))}" fill="#37474f"/>`));
      } else {
        const v = P[0], c = (N.ITEMS || {})[o.cfg.cat] || {}, r = o.kind === 'plant' ? Math.max(30, (o.cfg.w || c.w || 200) / 2) : 20;
        h += `<circle data-site="${esc(o.id)}" cx="${v[0]}" cy="${v[1]}" r="${r}" fill="${o.kind === 'plant' ? '#9fcf8a' : o.kind === 'light' ? '#ffd54f' : '#cfd8dc'}" fill-opacity=".8" stroke="#4b5563" stroke-width="${w}"><title>${esc(c.name || t)}</title></circle>`;
      }
    });
    return h ? `<g class="site-objs" pointer-events="none">${h}</g>` : '';
  }
  N.Site2D = { svg };
  if (!P2) return;
  const o0 = P2.render;
  P2.render = function (...a) {
    const r = o0.apply(this, a);
    try {
      const p = this.p, g = this.svg && this.svg.querySelector(':scope > g');
      const g0 = N.groundLevels ? N.groundLevels(p)[0] : 0;
      if (p && g && (this.li == null || this.li === (g0 == null ? 0 : g0))) { const h = svg(p, this.view && this.view.s); if (h) g.insertAdjacentHTML('afterbegin', h); }
    } catch (e) { console.error('Plano aplinkos objektai', e); }
    return r;
  };
})();
