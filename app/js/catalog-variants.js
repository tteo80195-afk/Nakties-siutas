/* Namo konfigūratorius — katalogo variantai (parametriniai dydžiai ir spalvos), įrašai paieškai ir parduotuvių nuorodos.
   – Mūsų baldams be dydžių šeimos priskiriama standartinė dydžių eilė (plotis, skersmuo ar aukštis) – tas pats 3D modelis
     su kitais matmenimis, kaina = bazinė × dydžio daugiklis (už m ir m² – kiekis keičiasi pats). Kainų katalogo (KAT) daiktai –
     tikri gaminiai, jų matmenys nekeičiami: variantai – spalvos (kiekviena – atskira KAT eilutė su savo kaina ir šaltiniu).
   – N.catalogEntries() → [{key, cat, size?, color?, name, w, d, price, src, srcName, kind, real, approx, source}] – visi katalogo įrašai.
     src: 'sheet' (kainų lentelė), 'kat' (baldų katalogas su LT kainomis), 'est' (įvertinimas prices.js), 'none' (kaina neskaičiuojama, noPrice – kodėl).
     kind (T37): 'product' tikra prekė (KAT eilutė su parduotuve ir data), 'variant' tos prekės kita spalva su šaltiniu, 'generic' parametrinis baldas,
     'option' bendrinio baldo spalva be šaltinio, 'size' parametrinis dydis (apytikslė kaina, ne prekė). N.catalogCountLine() – skaičiai atskirai.
   – N.priceSource(it, katId?) – kortelės šaltinis, data ir nuorodos (arba „šaltinio nėra“).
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

  /* ---------- Įrašai (T37: tikros prekės atskirai nuo variantų ir parametrinių baldų) ----------
     Įrašo rūšis (kind):
       'product' – tikra prekė: KAT eilutė su šaltiniu (parduotuvė) ir data; viena kortelė vienai prekei (pirmoji tokia daikto eilutė);
       'variant' – kita tos pačios prekės spalva / dydis, kurį šaltinis tikrai parduoda (atskira KAT eilutė su savo kaina, šaltiniu ir data);
       'generic' – parametrinis (bendrinis) baldas: mūsų 3D modelis su kainų lentelės pozicija (pvz., BAL-25 „Kėdė“) arba KAT eilutė be šaltinio;
       'option'  – bendrinio baldo spalva be šaltinio (KAT eilutė be parduotuvės ir datos);
       'size'    – parametrinis dydis: tas pats modelis kitais matmenimis, kaina apytikslė (bazinė × dydžio daugiklis) – ne prekė.
     Prekėmis skaičiuojamos tik 'product'; 'variant' ir 'generic' – atskirai; 'option' ir 'size' į prekių skaičių neįeina. */
  const srcOf = (id) => { const p = id && N.PRICES && N.PRICES[id]; return p ? (p.src === 'sheet' ? 'sheet' : p.src === 'kat' ? 'kat' : 'est') : null; };
  const SRC_NAME = { sheet: 'kainų lentelė', kat: 'baldų katalogas (LT kainos)', est: 'įvertinimas', none: 'kaina neskaičiuojama' };
  const SHEET = window.SHEET_PRICES_META || {};
  const katRow = (id) => (N.KAT && N.KAT.byId ? N.KAT.byId[id] : null);
  /** Ar KAT eilutė – tikra prekė: yra šaltinis (parduotuvė), data ir kaina. */
  const katReal = (r) => !!(r && String(r.src || '').trim() && String(r.date || '').trim() && r.price > 0);
  /** Trumpas šaltinio pavadinimas kortelei: žinomos parduotuvės iš šaltinio teksto (iki 2), kitaip – šaltinio tekstas be skliaustų. */
  const shopLabel = (src) => {
    const L = [];
    SHOPS.forEach(([re, label]) => { if (re.test(src) && L.length < 2) L.push(label); });
    if (L.length) return L.join(', ');
    const s = String(src || '').replace(/\s*\([^)]*\)/g, '').trim();
    return s.length > 40 ? s.slice(0, 38) + '…' : s;
  };
  /** Kainos šaltinis: daiktui (it) arba konkrečiai KAT eilutei (varId).
      → { real, kind: 'shop'|'sheet'|'est'|'none', label, date, links: [{label, url}], text } – text: kortelės eilutė („ikea.com/lt · 2026-12-13“ arba „šaltinio nėra“). */
  N.priceSource = (it, varId) => {
    if (!it) return { real: false, kind: 'none', label: '', date: '', links: [], text: 'šaltinio nėra' };
    if (it.kat) {
      const r = varId ? katRow(varId) : it.kat.vars.map((v) => katRow(v.id)).find(katReal) || katRow((it.kat.vars[0] || {}).id); // daiktui – pirmoji eilutė su šaltiniu
      if (katReal(r)) {
        const label = shopLabel(r.src);
        return { real: true, kind: 'shop', label, full: r.src, date: r.date, status: r.status, links: N.shopLinks(r.src, r.name, r.note), text: label + ' · ' + r.date };
      }
      return { real: false, kind: 'none', label: '', date: '', status: r && r.status, links: [], text: 'šaltinio nėra', note: 'baldų katalogo eilutė be šaltinio – kaina prielaida, tikslinama' };
    }
    const s = it.price ? srcOf(it.price) : null;
    if (s === 'sheet') {
      const label = 'Kainų lentelė ' + it.price;
      return { real: false, kind: 'sheet', label, rev: SHEET.rev || null, full: label + (SHEET.rev ? ' (rev ' + SHEET.rev + ')' : '') + (SHEET.date ? ' · ' + SHEET.date : ''), date: SHEET.date || '', links: [], text: label + (SHEET.date ? ' · ' + SHEET.date : '') };
    }
    if (s === 'est') return { real: false, kind: 'est', label: '', date: '', links: [], text: 'šaltinio nėra', note: 'kaina – įvertinimas' };
    return { real: false, kind: 'none', label: '', date: '', links: [], text: it.noPrice ? 'be kainos: ' + it.noPrice : 'šaltinio nėra' };
  };
  /* ---------- Duomenų laukai (T37; būsimas data/products, ARCHITEKTURA-v2 E6) ----------
     Įkeliant pažymima pačiuose duomenyse, ne sąsajoje:
       KAT variantas v.real – eilutė su šaltiniu, data ir kaina; daiktas it.real – bent vienas toks variantas;
       it.productKind – 'product' (tikra prekė) arba 'generic' (parametrinis baldas);
       dydis s.param = true (parametrinis), s.approx – kaina apytikslė (dydžio daugiklis ≠ 1, ne iš šaltinio). */
  Object.values(F).forEach((it) => {
    if (it.kat && it.kat.vars) { it.kat.vars.forEach((v) => (v.real = katReal(katRow(v.id)))); it.real = it.kat.vars.some((v) => v.real); } else it.real = false;
    it.productKind = it.real ? 'product' : 'generic';
    if (it.sizes) it.sizes.forEach((sz) => { sz.param = true; sz.approx = sz.mult != null && Math.abs(sz.mult - 1) > 0.001; });
  });

  /* ---------- Kortelės kaina = sąmatos kaina (ARCHITEKTURA-v2 E1: viena daikto kaina) ----------
     N.catalogQuote(cat, opt) – daikto (su dydžiu / spalva / stalviršiu iš opt) kaina, tokia pati kaip sąmatoje.
     TODO(S2, E1): kai app/js/core/takeoff-items.js apibrės N.Core.itemQuote(p, it), naudojamas tik jis; laikinas tempQuote
     (estimate.js baldų šakos kopija: unitPrice × N.itemMult × kiekis + stalviršis) tada ištrinamas. */
  const tempQuote = (it) => {
    const c = F[it.cat];
    if (!c || !c.price || c.stairs) return 0;
    const dm = N.itemDims ? N.itemDims(it) : { w: it.w || c.w, d: it.d || c.d };
    const q = c.perM ? dm.w / 100 : c.perM2 ? (dm.w * dm.d) / 1e4 : 1;
    let t = N.unitPrice(c.price, N.itemMult ? N.itemMult(it) : c.mult || 1).t * +q.toFixed(2);
    const tm = it.top && N.MAT && N.MAT[it.top];
    if (tm && tm.price) t += N.unitPrice(tm.price, tm.mult || 1).t * +((c.model === 'kitchenL' ? dm.w + dm.d : dm.w) / 100).toFixed(2);
    return t;
  };
  N.catalogQuote = (cat, opt) => {
    const it = Object.assign({ id: '§quote', level: 0, x: 0, y: 0, rot: 0 }, opt || {}, { cat });
    if (N.Core && typeof N.Core.itemQuote === 'function') {
      const r = N.Core.itemQuote((N.App && N.App.p) || null, it);
      const v = typeof r === 'number' ? r : r && (r.t != null ? r.t : r.total);
      if (typeof v === 'number' && isFinite(v)) return v;
    }
    return tempQuote(it);
  };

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
      const src = it.price ? srcOf(it.price) : 'none';
      if (it.kat && it.kat.vars && it.kat.vars.length) {
        // tikros eilutės (v.real: su šaltiniu ir data) – pirmos; pirmoji tikra – prekė, kitos tikros – variantai
        let first = true;
        it.kat.vars.filter((v) => v.real).concat(it.kat.vars.filter((v) => !v.real)).forEach((v) => {
          const P = N.PRICES[v.id] || {};
          const kind = v.real ? (first ? 'product' : 'variant') : !it.real && first ? 'generic' : 'option';
          first = false;
          out.push({ key: it.id + '#' + v.id, cat: it.id, kat: v.id, color: v.hex, name: P.name || it.name, w: it.w, d: it.d, price: N.catalogQuote(it.id, { color: v.hex }), src: 'kat', srcName: SRC_NAME.kat, shop: P.source || '', kind, real: !!v.real, approx: false, source: N.priceSource(it, v.id) });
        });
        return;
      }
      // mūsų baldas: viena parametrinio baldo kortelė (numatytasis dydis, kaina – kainų lentelės pozicija)
      const S = N.priceSource(it);
      out.push({ key: it.id, cat: it.id, name: it.name, w: it.w, d: it.d, price: N.catalogQuote(it.id), src, srcName: SRC_NAME[src] + (it.noPrice ? ': ' + it.noPrice : ''), kind: 'generic', real: false, approx: false, source: S });
      if (it.sizes) {
        it.sizes.forEach((s) => {
          if (s.w === it.w && s.d === it.d && !s.approx) return; // numatytasis dydis – jau parametrinio baldo kortelė
          const approx = !!s.approx;
          out.push({ key: it.id + '@' + s.k, cat: it.id, size: s.k, name: entryName(it, s), w: s.w, d: s.d, price: N.catalogQuote(it.id, Object.assign({ size: s.k, w: s.w, d: s.d }, s.h ? { h: s.h } : {})), src, srcName: SRC_NAME[src] + (approx ? ' × dydžio daugiklis (apytikslė kaina)' : ''), kind: 'size', real: false, approx, auto: !!it.autoSizes, source: S });
        });
      }
    });
    CACHE = out;
    return out;
  };
  N.catalogEntries.reset = () => { CACHE = null; };
  N.catalogStats = () => {
    const E = N.catalogEntries(), by = {}, kinds = { product: 0, variant: 0, generic: 0, option: 0, size: 0 };
    E.forEach((e) => { by[e.src] = (by[e.src] || 0) + 1; kinds[e.kind]++; });
    const vis = Object.values(F).filter((it) => !it.hidden);
    return {
      // T37: prekės, variantai ir parametriniai baldai – atskirai (entries – visų įrašų suma, prekių skaičiumi nerodoma)
      products: kinds.product, variants: kinds.variant, generic: kinds.generic, options: kinds.option, sizes: kinds.size,
      sizesApprox: E.filter((e) => e.kind === 'size' && e.approx).length,
      genericSheet: E.filter((e) => e.kind === 'generic' && e.source.kind === 'sheet').length,
      entries: E.length, items: vis.length, autoSized: added, bySrc: by,
      sku: vis.reduce((s, it) => s + (it.kat ? it.kat.vars.length : (it.sizes ? it.sizes.length : 1) * (it.colors ? it.colors.length : 1)), 0), mats: N.MAT ? Object.keys(N.MAT).length : 0,
    };
  };
  const pl = (n, a, b, c) => (N.plural ? N.plural(n, a, b, c) : c);
  /** Skaičių eilutė visur, kur rodomas katalogo dydis: „N tikrų prekių (su šaltiniu) · M variantų · K parametrinių baldų“. */
  N.catalogCountLine = () => {
    const S = N.catalogStats();
    return `${S.products} ${pl(S.products, 'tikra prekė', 'tikros prekės', 'tikrų prekių')} (su šaltiniu) · ${S.variants} ${pl(S.variants, 'variantas', 'variantai', 'variantų')} · ${S.generic} ${pl(S.generic, 'parametrinis baldas', 'parametriniai baldai', 'parametrinių baldų')}`;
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
