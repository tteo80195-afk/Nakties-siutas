/* ARCHITEKTURA-v2 E1 (agentas S2). Viena daikto kaina: baldų, įrangos ir lauko daiktų kiekių ištrauka.
   N.Core.itemLines(p, it) → [{stage, id, qty, mult, name, level, unit, b, m, d, t, h, src}] – sąmatos eilutės vienam daiktui
   (perkelta iš estimate.js baldų šakos): pagrindinė eilutė (vnt / m / m² pagal katalogą, kaina × N.itemMult) ir, jei pasirinktas,
   stalviršis (m). Kiekiai – pilnu tikslumu (apvalinama tik rodant, N.Core.money).
   N.Core.itemQuote(p, it) → € – Σ eilučių. Tą pačią sumą rodo katalogo kortelė (catalog-variants.js N.catalogQuote),
   virtuvės planuotojas (kitchen.js summary) ir sąmata (estimate.js). Elektros taškai (rozetės, jungikliai, šviestuvai ELE-02/03/04)
   sąmatoje sumuojami bendroje eilutėje – itemLines jiems grąžina [], itemQuote – vieno taško kainą.
   Projekto lygio išimtys (rekuperatorius / šilumos siurblys, jau esantys inžinerinių sistemų eilutėje) – estimate.js.
   Kraunamas prieš model.js; N.ITEMS, N.MAT, N.PRICES skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const ELE = { 'ELE-02': 1, 'ELE-03': 1, 'ELE-04': 1 };
  const nf = (v) => (N.fmtN ? N.fmtN(v, 2) : String(+v.toFixed(2)));
  const priced = (l) => {
    if (!(l.qty > 0)) return null;
    const pr = C.PriceBook.get(l.id) || C.PriceBook.missing(l.id, l.name); // kainos nėra – eilutė lieka (0 €, src 'missing')
    const mult = l.mult == null ? 1 : l.mult;
    const m = pr.m * mult * l.qty, d = pr.d * mult * l.qty;
    return Object.assign(l, { m, d, t: m + d, h: pr.h * l.qty, src: pr.src, unit: l.unit || pr.u, name: l.name || pr.name });
  };

  function itemLines(p, it) {
    const c = N.ITEMS && N.ITEMS[it.cat];
    if (!c || c.stairs || !c.price || ELE[c.price]) return [];
    const dm = N.itemDims ? N.itemDims(it) : { w: it.w || c.w, d: it.d || c.d };
    const el = [{ k: 'item', id: it.id }];
    const out = [];
    const q = c.perM ? dm.w / 100 : c.perM2 ? (dm.w * dm.d) / 1e4 : 1;
    out.push(priced({
      stage: c.outdoor ? 'landscape' : 'furniture', id: c.price, qty: q, mult: N.itemMult ? N.itemMult(it) : c.mult,
      name: N.itemName ? N.itemName(it) : c.name, level: it.level, unit: c.perM ? 'm' : c.perM2 ? 'm²' : 'vnt',
      b: { f: c.perM ? `ilgis ${nf(dm.w / 100)} m` : c.perM2 ? `${nf(dm.w / 100)} × ${nf(dm.d / 100)} m` : '1 vnt.', el },
    }));
    // stalviršis virtuvės baldams (pasirinkta medžiaga)
    const tm = it.top && N.MAT && N.MAT[it.top];
    if (tm && tm.price) {
      const len = c.model === 'kitchenL' ? (dm.w + dm.d) / 100 : dm.w / 100;
      out.push(priced({ stage: 'furniture', id: tm.price, qty: len, mult: tm.mult, name: tm.name, level: it.level, unit: 'm', b: { f: `stalviršio ilgis ${nf(len)} m`, el } }));
    }
    return out.filter(Boolean);
  }

  function itemQuote(p, it) {
    const c = N.ITEMS && N.ITEMS[it.cat];
    if (c && c.price && ELE[c.price] && !c.stairs) return (C.PriceBook ? C.PriceBook.unit(c.price, c.price === 'ELE-04' ? c.mult || 1 : 1) : N.unitPrice(c.price)).t;
    return itemLines(p, it).reduce((s, l) => s + l.t, 0);
  }

  C.itemLines = itemLines;
  C.itemQuote = itemQuote;
})();
