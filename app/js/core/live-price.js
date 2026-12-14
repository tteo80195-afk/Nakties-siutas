/* ARCHITEKTURA-v2 c dalis „Kaina realiu laiku“, Modulis A (agentas MA).
   Viso namo suma = Σ elementų eilučių: pakeitus vieną elementą perskaičiuojamas tik jis (resolve / itemQuote / taškai), likusi sąmata – iš talpyklos.
   N.Core.Live.base(p) → {total, subtotal, lines, byEl: Map('item:<id>' | 'room:<id>' → eilutės), byElement: {raktas: €}} – pilna sąmata vieną kartą (_rev, kainų versija).
   N.Core.Live.change(p, {before: {items, points}, after: {items, points}}) → {delta, subtotal, total} – elemento pokytis per ms (be pilnos sąmatos):
     delta = Σ itemQuote(after.items) − Σ itemQuote(before.items) + taškų eilutės(after) − taškų eilutės(before).
   N.Core.Live.pointLines(points) – inžinerinių taškų vieneto eilutės (PriceBook): rozetė ELE-02 (dviguba × 1,5) + ELE-48, galios išvadas ELE-47 + ELE-48,
     vandens ir nuotekų taškas prietaisui INZ-65 (vienas prietaisui). Kabelių ir vamzdžių ilgiai perskaičiuojami po pakeitimo (pilnas inžinerijos planas).
   N.Core.Live.roomFinish(p, r, pal) → € – patalpos apdailos (grindys, sienos, lubos) pokytis iš tų pačių sąmatos kiekių (eilučių su b.el patalpa),
     arba null, jei kiekio sąmatoje nėra (tada kviečiantis skaičiuoja pilną sąmatą).
   Pastaba: sąmatos priedai pagal statybų grafiką (etapas „extras“, core/price-summary.js) priklauso nuo visos sąmatos ir perskaičiuojami po pakeitimo;
   gyvas pokytis – tiesioginių sąmatos eilučių (tarpinės sumos) pokytis. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const memo = new WeakMap();

  function base(p) {
    const key = [p._rev || 0, N.PRICES_REV || 0, (p.items || []).length].join('|');
    const c = memo.get(p);
    if (c && c.key === key) return c.B;
    const e = N.App && N.App.p === p && N.App.est ? N.App.est() : N.estimate(p);
    const byEl = new Map(), byElement = {};
    e.lines.forEach((l) => ((l.b && l.b.el) || []).forEach((x) => {
      if (x.k !== 'item' && x.k !== 'room') return;
      const k = x.k + ':' + x.id;
      if (!byEl.has(k)) byEl.set(k, []);
      byEl.get(k).push(l);
      byElement[k] = (byElement[k] || 0) + l.t;
    }));
    const B = { total: e.total, subtotal: e.subtotal != null ? e.subtotal : e.total, lines: e.lines, byEl, byElement, est: e };
    memo.set(p, { key, B });
    return B;
  }

  const unit = (code, mult = 1, qty = 1) => {
    const pr = C.PriceBook.get(code);
    return pr ? (pr.m + pr.d) * mult * qty : 0;
  };
  /** Taškų vieneto eilutės. */
  function pointLines(pts) {
    const out = [];
    const L = (code, qty, mult, name) => { if (qty > 0) out.push({ code, qty, mult, name, t: unit(code, mult, qty) }); };
    let s1 = 0, s2 = 0, ded = 0, el = 0;
    const fx = new Set();
    (pts || []).forEach((q) => {
      if (q.t === 'socket') { if ((q.n || 1) >= 2) s2++; else s1++; el++; }
      else if (q.t === 'ded') { ded++; el++; }
      else if (q.fix) fx.add(q.item + '|' + q.fix);
    });
    L('ELE-02', s1, 1, 'Rozetės viengubos');
    L('ELE-02', s2, 1.5, 'Rozetės dvigubos');
    L('ELE-47', ded, 1, 'Galios išvadai prietaisams');
    L('ELE-48', el, 1, 'Elektros taškų montavimas');
    L('INZ-65', fx.size, 1, 'Vandens ir nuotekų taškai prietaisams');
    return out;
  }
  const pointsCost = (pts) => pointLines(pts).reduce((s, l) => s + l.t, 0);
  const itemsCost = (p, items) => (items || []).reduce((s, it) => s + C.itemQuote(p, it), 0);

  /** Elemento pokytis ir nauja suma (be pilnos sąmatos). */
  function change(p, before, after) {
    const B = base(p);
    const delta = itemsCost(p, after.items) - itemsCost(p, before.items) + pointsCost(after.points) - pointsCost(before.points);
    return { delta, subtotal: B.subtotal + delta, total: B.total + delta };
  }

  /** Patalpos apdailos pokytis iš sąmatos kiekių. pal = {floor?, wall?, ceil?} (N.MAT id). */
  function roomFinish(p, r, pal) {
    const B = base(p);
    const ls = B.byEl.get('room:' + r.id) || [];
    const T = (N.ROOM_TYPES && N.ROOM_TYPES[r.type]) || (N.ROOM_TYPES && N.ROOM_TYPES.room) || {};
    const nm = r.name || T.name;
    const suf = ' – ' + nm;
    const M = (id) => (id && N.MAT && N.MAT[id]) || null;
    const lineOf = (m, extra) => m && m.price && ls.find((l) => l.id === m.price && l.name === m.name + (extra || '') + suf);
    const cost = (m, qty) => (m && m.price && qty > 0 ? C.Products.priceLine({ code: m.price, qty, mult: m.mult }).t : 0);
    const base0 = ls.find((l) => l.id === 'GRI-01');
    const area = base0 ? base0.qty : null;
    let d = 0;
    // grindys ir grindjuostės
    const f0 = M(r.floor || T.floor), f1 = pal.floor ? M(pal.floor) : f0;
    if (f1 !== f0) {
      if (area == null) return null;
      d += cost(f1, area) - cost(f0, area);
      // grindjuostės (kaip sąmatoje: tik kai grindų danga turi kainą; KAT grindjuostės arba GRI-09, jei danga ne plytelės / akmuo)
      const sk = N.katSkirting && N.katSkirting(r);
      const per = +(C.takeoff && C.takeoff.roomEdges ? C.takeoff.roomEdges(p, r).skirt : N.G.perimeter(r.pts) / 100).toFixed(1); // kaip sąmatoje (TK-103)
      const skCost = (m) => (!m || !m.price ? 0 : sk ? C.Products.priceLine({ code: sk.id, qty: per }).t : m.tex === 'tile' || m.tex === 'marble' || m.tex === 'stone' ? 0 : C.Products.priceLine({ code: 'GRI-09', qty: per }).t);
      d += skCost(f1) - skCost(f0);
    }
    // sienos
    const w0 = M(r.wall || T.wall), w1 = pal.wall ? M(pal.wall) : w0;
    if (w1 !== w0) {
      const lw0 = lineOf(w0);
      if (!lw0) return null;
      d += cost(w1, lw0.qty) - lw0.t;
    }
    // lubos (pastogėje – su nuožulniomis)
    const c0 = M(r.ceil || 'ceil-gk-white'), c1 = pal.ceil ? M(pal.ceil) : c0;
    if (c1 !== c0 && !T.garage) {
      const lc0 = c0 && c0.price && ls.find((l) => l.id === c0.price && l.name.indexOf(c0.name) === 0 && l.name.slice(-suf.length) === suf);
      if (!lc0) return null;
      d += cost(c1, lc0.qty) - lc0.t;
    }
    return d;
  }

  C.Live = { base, pointLines, pointsCost, itemsCost, change, roomFinish };
})();
