/* APDAILA (A): apdailos pirkinių sąrašas (BOM) – grynos funkcijos be DOM; K gali sujungti su N.BOM (quantities.js).
   N.Apdaila.bom(p) → [{ group, id, name, qty, unit, buy: { qty, unit, per?, note }, price, total, src: { shop, url, date } }], sugrupuota pagal gaminį:
     grindys / sienų gaminiai / lubos – kambario plotas × 1,10 atliekoms (tik tikri gaminiai su šaltiniu `m.src`, bendri tipai – be pirkimo nuorodos),
     grindjuostės, karnizai (lazdos pagal gaminio ilgį), palangės, laiptų apdaila, plytelių zonos + listeliai, langai ir durys (vnt. pagal rėmą / tipą ir dydį).
   N.Apdaila.finishLines(p) – tos pačios sąmatos eilutės be pirkimo suvestinės (žr. apdaila-trims.js). */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.Apdaila = N.Apdaila || {});
  const WASTE = 1.1, r2 = (v) => Math.round(v * 100) / 100;
  const polyA = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2 / 1e4; };
  const perim = (pts) => pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0) / 100;
  const unitP = (m) => { const PB = N.Core && N.Core.PriceBook; return m && m.price && PB ? PB.unit(m.price, m.mult || 1).t : 0; };

  A.bom = (p) => {
    const acc = new Map(), add = (o) => { const k = o.group + '|' + o.id; const e = acc.get(k); if (e) { e.qty += o.qty; e.total += o.total; } else acc.set(k, Object.assign({}, o)); };
    const rooms = (p.rooms || []).filter((r) => r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
    const mat = (id) => (id && N.MAT[String(id).split('~')[0]]) || null;
    for (const r of rooms) {
      const H = ((N.getLevel && N.getLevel(p, r.level || 0)) || {}).height || 280, area = polyA(r.pts);
      let wallA = perim(r.pts) * (H / 100);
      (p.openings || []).forEach((o) => { if ((o.level || 0) === (r.level || 0) && o.x != null && r.pts.some((a, i) => { const b = r.pts[(i + 1) % r.pts.length]; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, k = L2 ? Math.max(0, Math.min(1, ((o.x - a[0]) * dx + (o.y - a[1]) * dy) / L2)) : 0; return Math.hypot(o.x - a[0] - dx * k, o.y - a[1] - dy * k) < 24; })) wallA -= ((o.w || 0) * (o.h || 0)) / 1e4; });
      for (const [grp, id, a] of [['Grindys', r.floor, area], ['Sienos', r.wall, Math.max(0, wallA)], ['Lubos', r.ceil, area]]) {
        const m = mat(id);
        if (!m || !m.src) continue; // tik tikri gaminiai su šaltiniu
        const q = r2(a * WASTE), up = r2(unitP(m));
        add({ group: grp, id: m.id, name: m.name, qty: q, unit: 'm²', buy: { qty: Math.ceil(q * 10) / 10, unit: 'm²', note: 'su 10 % atliekų' }, price: up, total: r2(q * up), src: { shop: m.src.shop, url: m.src.url, date: m.src.date } });
      }
    }
    const fl = A.finishLines ? A.finishLines(p) : [];
    for (const l of fl) {
      const grp = /^skirting/.test(l.kind) ? 'Grindjuostės' : /^cornice/.test(l.kind) ? 'Karnizai' : /^sill/.test(l.kind) ? 'Palangės' : /^stair/.test(l.kind) ? 'Laiptų apdaila' : /^roofwin/.test(l.kind) ? 'Stoglangių apdaila' : 'Plytelių zonos';
      const pr = (D => D && (D.trims || []).concat(D.sills || []).find((x) => x.id === l.id))(N.APDAILA);
      const buy = pr && pr.len && l.unit === 'm' ? { qty: Math.ceil(l.qty / pr.len), unit: 'vnt. (' + String(pr.len).replace('.', ',') + ' m)', note: 'lazdomis' } : { qty: Math.ceil(l.qty * 10) / 10, unit: l.unit, note: '' };
      add({ group: grp, id: l.id + (l.kind === 'tile-border' ? '-listelis' : ''), name: l.name, qty: l.qty, unit: l.unit, buy, price: l.price, total: l.total, src: l.src ? { shop: l.src.maker || '', url: l.src.url || '', date: l.src.date || l.src.dt || '' } : null });
    }
    const cost = N.Core && N.Core.openingCost;
    for (const o of p.openings || []) {
      if (!cost) break;
      const win = o.kind === 'window', id = (win ? o.frame + '|' + o.style : o.type) + '|' + o.w + 'x' + o.h, nm = (win ? 'Langas ' : 'Durys ') + o.w * 10 + '×' + o.h * 10 + ' mm, ' + (win ? (N.WIN_FRAMES[o.frame] || {}).name || o.frame : (N.DOOR_TYPES[o.type] || {}).name || o.type);
      add({ group: win ? 'Langai' : 'Durys', id, name: nm, qty: 1, unit: 'vnt.', buy: { qty: 1, unit: 'vnt.', note: '' }, price: r2(cost(o)), total: r2(cost(o)), src: null });
    }
    return [...acc.values()].map((e) => Object.assign(e, { qty: r2(e.qty), total: r2(e.total), buy: Object.assign({}, e.buy, e.group.match(/Langai|Durys/) ? { qty: e.qty } : {}) }));
  };
})();
