/* Namo konfigūratorius — katalogo variantai (parametriniai dydžiai ir spalvos), įrašai paieškai ir parduotuvių nuorodos.
   – Mūsų baldams be dydžių šeimos priskiriama standartinė dydžių eilė (plotis, skersmuo ar aukštis) – tas pats 3D modelis
     su kitais matmenimis, kaina = bazinė × dydžio daugiklis (už m ir m² – kiekis keičiasi pats). Kainų katalogo (KAT) daiktai –
     tikri gaminiai, jų matmenys nekeičiami: variantai – spalvos (kiekviena – atskira KAT eilutė su savo kaina ir šaltiniu).
   – N.catalogEntries() → [{key, cat, size?, color?, name, w, d, price, src, srcName}] – visi katalogo įrašai (daiktas × dydis arba KAT spalva).
     src: 'sheet' (kainų lentelė), 'kat' (baldų katalogas su LT kainomis), 'est' (įvertinimas prices.js), 'none' (kaina neskaičiuojama, noPrice – kodėl).
   – N.applyVariant(it, {size, color}) – deda daiktą pasirinkto dydžio ir spalvos.
   – N.shopLinks(src, query) – nuorodos į LT parduotuves pagal kainos šaltinį (tik žinomoms parduotuvėms).
   Kraunamas po catalog-plus.js ir kat-import.js. */
(function () {
  const N = window.N;
  const F = N && N.ITEMS;
  if (!F) return;
  const r10 = (v) => Math.max(10, Math.round(v / 10) * 10);
  const r5 = (v) => Math.max(5, Math.round(v / 5) * 5);
  const NO_PRICE = { car: 'automobilis – ne statybų dalis', motorcycle: 'transporto priemonė – ne statybų dalis', bikes: 'dviračiai – ne statybų dalis', 'heatpump-out': 'kaina – šildymo sistemoje (inžinerija)', mailbox: 'smulkus priedas – į sąmatą neįtraukiamas' };
  Object.entries(NO_PRICE).forEach(([k, why]) => { if (F[k] && !F[k].price) F[k].noPrice = why; });

  /* ---------- Dydžių eilės ---------- */
  const SKIP_GRP = new Set(['Laiptai', 'Techninė']);
  const fixedSym = new Set(['washer', 'toilet', 'fridge', 'smoke', 'stairs', 'stairsL', 'stairsU', 'stairsSpiral', 'bikes', 'armchair', 'treadmill', 'shower', 'sink', 'kitchen', 'kitchenL', 'kitchenCorner', 'island', 'car']);
  const name = (w, d, both) => (both ? `${w}×${d} cm` : `${w} cm`);
  const mk = (it, list, both, multOf) => {
    const seen = new Set(), out = [];
    list.forEach(([w, d, h]) => {
      const k = w + 'x' + d + (h ? 'x' + h : '');
      if (seen.has(k) || w < 10 || d < 2) return;
      seen.add(k);
      const s = { k, name: h ? `~${h} cm aukščio` : name(w, d, both), w, d };
      if (h) s.h = h;
      const m = multOf(w, d, h);
      if (Math.abs(m - 1) > 0.001) s.mult = Math.round(m * 100) / 100;
      out.push(s);
    });
    return out.length >= 2 ? out : null;
  };
  function family(it) {
    if (it.sizes || it.kat || it.stairs || it.hidden || SKIP_GRP.has(it.grp) || fixedSym.has(it.sym) || it.noSizes) return null;
    if (/^kit-|^kat/.test(it.id) || /^kitchen|^kat/i.test(it.model || '')) return null;
    if (it.grp === 'Elektra' && it.sym !== 'light') return null;
    const w0 = it.w, d0 = it.d, h0 = it.h, A0 = w0 * d0;
    const area = (w, d) => Math.pow((w * d) / A0, 0.75);
    if (it.perM) return mk(it, [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((f) => [r10(w0 * f), d0]), false, () => 1);
    if (it.perM2) return mk(it, [0.6, 0.8, 1, 1.2, 1.4, 1.6].map((f) => [r10(w0 * f), r10(d0 * f)]), true, () => 1);
    if (['tree', 'conifer', 'bush', 'plant', 'hedge'].includes(it.sym)) return mk(it, [0.4, 0.6, 0.8, 1, 1.3, 1.7].map((f) => [r5(w0 * Math.pow(f, 0.7)), r5(d0 * Math.pow(f, 0.7)), r10(h0 * f)]), true, (w, d, h) => Math.pow(h / h0, 1.2));
    if (it.sym === 'light') return mk(it, [0.6, 0.8, 1, 1.25, 1.5].map((f) => [r5(w0 * f), r5(d0 * f)]), w0 !== d0, (w) => Math.pow(w / w0, 0.8));
    if (it.sym === 'circle' || /apval|Ø/i.test(it.name)) return mk(it, [0.7, 0.85, 1, 1.2, 1.4].map((f) => [r5(w0 * f), r5(d0 * f)]), w0 !== d0, (w, d) => area(w, d));
    if (it.sym === 'bed' && /kūdik|lovyt|vystym/i.test(it.name)) return null; // kūdikio lovytės – standartinio dydžio
    if (it.sym === 'bed') {
      const ws = w0 <= 120 ? [80, 90, 120, 140] : [140, 160, 180, 200];
      const frame = w0 - (w0 <= 120 ? 90 : 160);
      const S = mk(it, [].concat(...ws.map((m) => [[r5(m + Math.max(5, frame)), d0], [r5(m + Math.max(5, frame)), d0 + 10]])), true, (w, d) => Math.pow(w / w0, 0.8) * (d > d0 ? 1.08 : 1));
      if (S) S.forEach((x) => { const m = ws.find((q) => r5(q + Math.max(5, frame)) === x.w); if (m) x.name = `čiužinys ${m}×${x.d > d0 ? 210 : 200}`; });
      return S;
    }
    if (it.sym === 'rug') return mk(it, [[80, 150], [120, 170], [160, 230], [200, 300], [240, 340], [300, 400]].map(([a, b]) => (w0 > d0 ? [b, a] : [a, b])), true, (w, d) => (w * d) / A0);
    if (['shed', 'carport', 'pergola', 'greenhouse', 'pond', 'hottub', 'parasol'].includes(it.sym) || it.outdoor) return mk(it, [0.6, 0.8, 1, 1.25, 1.5, 2].map((f) => [r10(w0 * f), r10(d0 * f)]), true, (w, d) => Math.pow((w * d) / A0, 0.8));
    if (['wardrobe', 'shelf', 'sideboard'].includes(it.sym) || /spint|lentyn|komod|indauj|vitrin|suolel/i.test(it.name)) return mk(it, [0.4, 0.5, 0.75, 1, 1.25, 1.5, 2].map((f) => [r10(w0 * f), d0]), false, (w) => Math.pow(w / w0, 0.85));
    if (['sofa', 'desk', 'deskL', 'tv', 'fireplace', 'thin', 'curtain'].includes(it.sym) || /stal|sofa|suol|televiz|veidrod|paveiksl/i.test(it.name)) {
      const ds = (f) => r5(d0 * (1 + (f - 1) * 0.25));
      return mk(it, [0.6, 0.75, 1, 1.25, 1.5, 1.75].map((f) => [r10(w0 * f), ds(f)]), true, (w, d) => area(w, d));
    }
    if (w0 >= 40 && d0 >= 30) return mk(it, [0.6, 0.8, 1, 1.25, 1.5].map((f) => [r10(w0 * f), r5(d0 * (1 + (f - 1) * 0.3))]), true, (w, d) => area(w, d));
    return null;
  }
  let added = 0;
  Object.values(F).forEach((it) => { const s = family(it); if (s) { it.sizes = s; it.autoSizes = true; added++; } });

  /* ---------- Įrašai ---------- */
  const srcOf = (id) => { const p = id && N.PRICES && N.PRICES[id]; return p ? (p.src === 'sheet' ? 'sheet' : p.src === 'kat' ? 'kat' : 'est') : null; };
  const SRC_NAME = { sheet: 'kainų lentelė', kat: 'baldų katalogas (LT kainos)', est: 'įvertinimas', none: 'kaina neskaičiuojama' };
  /** Įrašo pavadinimas: jei daikto pavadinime yra matmenys (pvz., „Dvigulė lova 160×200“) – jie pakeičiami dydžio pavadinimu. */
  const entryName = (it, s) => {
    const dimRe = /\s*\d{2,3}\s*×\s*\d{2,3}(\s*cm)?/;
    const sn = s.name.replace(/^čiužinys /, '');
    if (dimRe.test(it.name) && /^\d{2,3}×\d{2,3}/.test(sn)) return it.name.replace(dimRe, ' ' + sn);
    return it.name + ' – ' + s.name;
  };
  let CACHE = null;
  N.catalogEntries = () => {
    if (CACHE) return CACHE;
    const out = [];
    Object.values(F).forEach((it) => {
      if (it.hidden) return;
      const base = it.price ? N.unitPrice(it.price, it.mult != null ? it.mult : 1).t : 0;
      const src = it.price ? srcOf(it.price) : 'none';
      const q = (s) => (it.perM ? (s ? s.w : it.w) / 100 : it.perM2 ? ((s ? s.w : it.w) * (s ? s.d : it.d)) / 1e4 : 1);
      if (it.kat && it.kat.vars && it.kat.vars.length) {
        it.kat.vars.forEach((v) => {
          const P = N.PRICES[v.id] || {};
          out.push({ key: it.id + '#' + v.id, cat: it.id, color: v.hex, name: P.name || it.name, w: it.w, d: it.d, price: (v.price != null ? v.price : P.m || 0) * q(), src: 'kat', srcName: SRC_NAME.kat, shop: P.source || '', note: '' });
        });
      } else if (it.sizes) {
        it.sizes.forEach((s) => out.push({ key: it.id + '@' + s.k, cat: it.id, size: s.k, name: entryName(it, s), w: s.w, d: s.d, price: base * (s.mult != null ? s.mult : 1) * q(s), src, srcName: SRC_NAME[src] }));
      } else out.push({ key: it.id, cat: it.id, name: it.name, w: it.w, d: it.d, price: base * q(), src, srcName: SRC_NAME[src] + (it.noPrice ? ': ' + it.noPrice : '') });
    });
    CACHE = out;
    return out;
  };
  N.catalogEntries.reset = () => { CACHE = null; };
  N.catalogStats = () => {
    const E = N.catalogEntries(), by = {};
    E.forEach((e) => (by[e.src] = (by[e.src] || 0) + 1));
    const vis = Object.values(F).filter((it) => !it.hidden);
    return { entries: E.length, items: vis.length, autoSized: added, bySrc: by, sku: vis.reduce((s, it) => s + (it.kat ? it.kat.vars.length : (it.sizes ? it.sizes.length : 1) * (it.colors ? it.colors.length : 1)), 0), mats: N.MAT ? Object.keys(N.MAT).length : 0 };
  };
  /** Paieška įrašuose (pavadinimas su dydžiu, daikto raktažodžiai). */
  N.entryMatches = (e, q) => {
    if (!N.itemMatches) return e.name.toLowerCase().includes(q.toLowerCase());
    return N.itemMatches({ id: '§' + e.key, name: e.name + ' ' + (e.w || '') + ' ' + (e.w && e.d ? e.w + 'x' + e.d : ''), grp: (F[e.cat] || {}).grp || '', kw: (F[e.cat] || {}).kw || '' }, q);
  };
  N.applyVariant = (it, o) => {
    if (!o) return it;
    const c = F[it.cat] || {};
    if (o.size && c.sizes) { const s = c.sizes.find((x) => x.k === o.size); if (s) { it.size = s.k; it.w = s.w; it.d = s.d; if (s.h) it.h = s.h; } }
    if (o.color) it.color = o.color;
    return it;
  };

  /* ---------- Parduotuvių nuorodos ---------- */
  const SHOPS = [
    [/ikea\.com\/lt/i, 'ikea.com/lt', (q) => 'https://www.ikea.com/lt/lt/search/?q=' + encodeURIComponent(q)],
    [/senukai\.lt/i, 'senukai.lt', (q) => 'https://www.senukai.lt/paieska/?q=' + encodeURIComponent(q)],
    [/varle\.lt/i, 'varle.lt', (q) => 'https://www.varle.lt/search/?q=' + encodeURIComponent(q)],
    [/ermitazas\.lt/i, 'ermitazas.lt', () => 'https://www.ermitazas.lt/'],
    [/kaina24\.lt/i, 'kaina24.lt', () => 'https://www.kaina24.lt/'],
    [/kainos\.lt/i, 'kainos.lt', () => 'https://www.kainos.lt/'],
    [/pigu\.lt/i, 'pigu.lt', () => 'https://pigu.lt/'],
    [/topocentras\.lt/i, 'topocentras.lt', () => 'https://www.topocentras.lt/'],
    [/bigbox/i, 'bigbox.lt', () => 'https://bigbox.lt/'],
  ];
  /** Nuorodos pagal šaltinio tekstą (pvz., „ikea.com/lt paieška; senukai.lt“). query – gaminio pavadinimas (iš pastabų – „IKEA VALNÄS“ ir pan.). */
  N.shopLinks = (src, query, note) => {
    if (!src) return [];
    let q = query || '';
    const m = /\bIKEA\s+([A-ZÅÄÖÜ][A-ZÅÄÖÜ-]{2,})/.exec(note || '');
    const out = [];
    SHOPS.forEach(([re, label, url]) => { if (re.test(src)) out.push({ label, url: url(label === 'ikea.com/lt' && m ? m[1] : q.replace(/,\s*[^,]*$/, '').replace(/\s*\d+\s*[×x]\s*\d+.*$/, '')) }); });
    return out;
  };
})();
