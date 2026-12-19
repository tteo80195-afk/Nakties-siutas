/* APDAILA (A): apdailos sąrašų paieška ir filtrai (tipas, spalva, kaina, gamintojas) – grynos funkcijos be DOM; skydelis (apdaila-skydelis.js) tik piešia.
   N.Apdaila.search:
     slots                        → { floor, wall, ceil, tile } → N.MAT grupė
     list(slot, opts)             → [{ id, m (N.MAT įrašas), name, type, colour, maker, price (€/m², su įrengimu), unit }] pagal filtrus
        opts: q (tekstas: pavadinimas, gamintojas, spalva, serija; be diakritikų), type (tipo žodis), colour (spalvos grupės id),
              maker, min, max (€/m²), sort ('price' | 'price-' | 'name'), limit
     facets(slot)                 → { types:[{id,name,n}], colours:[{id,name,n}], makers:[{id,name,n}], price:{min,max}, n }
     colourOf(hex) → { id, name }  – spalvos grupė iš hex (HSL)
   Kaina – (m + d) × mult iš kainyno, t. y. tas pats skaičius kaip sąmatoje (PriceBook). */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.Apdaila = N.Apdaila || {});
  const S = (A.search = {});

  S.slots = { floor: 'floor', wall: 'wall', ceil: 'ceil', tile: 'tile' };

  const fold = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const COLOURS = [['balta', 'Balta'], ['pilka', 'Pilka'], ['juoda', 'Juoda / grafitas'], ['smelio', 'Smėlio / kreminė'], ['ruda', 'Ruda / medžio'], ['raudona', 'Raudona / oranžinė'],
    ['geltona', 'Geltona'], ['zalia', 'Žalia'], ['melyna', 'Mėlyna'], ['violetine', 'Violetinė / rožinė']];
  const CNAME = {}; COLOURS.forEach(([id, n]) => (CNAME[id] = n));

  /** Hex → spalvos grupė (HSL slenksčiai; pilkos ir rudos atskirtos pagal sodrumą / šviesumą). */
  S.colourOf = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return { id: 'pilka', name: CNAME.pilka };
    const v = parseInt(m[1], 16), r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    let id;
    if (l > 0.9) id = 'balta';
    else if (l < 0.16) id = 'juoda';
    else if (s < 0.1) id = l > 0.78 ? 'balta' : 'pilka';
    else if (h < 15 || h >= 345) id = l > 0.62 && s < 0.5 ? 'smelio' : s > 0.55 && l > 0.3 ? 'raudona' : 'ruda';
    else if (h < 45) id = s < 0.34 && l > 0.6 ? 'smelio' : l > 0.7 ? 'smelio' : l < 0.58 ? 'ruda' : s > 0.6 ? 'raudona' : 'smelio';
    else if (h < 70) id = l > 0.7 ? 'smelio' : 'geltona';
    else if (h < 165) id = 'zalia';
    else if (h < 260) id = 'melyna';
    else id = 'violetine';
    return { id, name: CNAME[id] };
  };

  /** Tipas (filtrui): žinomi tipai pagal šeimos pavadinimą, kitaip – pirmas žodis. */
  const TYPES = [[/laminat/, 'Laminatas'], [/vinil|spc|hibrid|lvt/, 'Vinilas / SPC'], [/parket|trisluoks|masyv|lenta|dail/, 'Parketas / lentos'], [/mikrocement|epoksid|betono|liet/, 'Mikrocementas / liejamos'],
    [/tapet/, 'Tapetai'], [/plytel|keramik|akmens|mozaik|cement|metro|terakot/, 'Plytelės'], [/tinkas|tink/, 'Dekoratyvinis tinkas'], [/3d|plokšt|plokst|panel|lamel|dryž|dryz/, 'Plokštės / raštai'],
    [/akmuo|akmen|marmur|granit/, 'Akmuo'], [/kilim|kamšt|kamst|gum|kobr/, 'Kilimai / kamštis / guma'], [/lubo|lubų|gk |gipso|įtemp|itemp|akustin/, 'Lubų sistemos'], [/daz|dažas|dažai/, 'Dažai']];
  const WALLT = [[/tapet/, 'Tapetai'], [/\bdaz|dažai|dažas|dazai/, 'Dažai'], [/mikrocement|betono|epoksid/, 'Mikrocementas / betono efektas'], [/tink/, 'Dekoratyvinis tinkas'], [/plytel|keramik|mozaik|metro|zellige|terac/, 'Plytelės'],
    [/akmu|akmen|marmur|travert|plytų|plytu/, 'Akmens imitacija'], [/3d|plokšt|plokst|panel|lamel|dryž|dryz|romb|bang/, '3D / medinės plokštės ir raštai']];
  const CEILT = [[/sablon|šablon/, 'Lubų šablonai (parametriniai)'], [/akustin/, 'Akustinės'], [/įtemp|itemp/, 'Įtempiamos'], [/lamel|medin|dail|sij/, 'Medinės / sijos'], [/niš|nis|led|šešėl|sesel|gk|gipso/, 'GK su niša / LED'], [/plokšt|plokst|panel|kasetin/, 'Plokštės']];
  const typeOf = (m, slot) => {
    const fn = fold([m.famName, m.name].join(' '));
    if (slot === 'tile') return m.lay ? { offset: 'Perstumtos (1/2)', third: 'Perstumtos (1/3)', diag: 'Įstrižos', herring: 'Eglutė' }[m.lay] || 'Plytelės' : 'Tiesiai';
    const list = slot === 'wall' ? WALLT : slot === 'ceil' ? CEILT : TYPES;
    for (const [re, name] of list) if (re.test(fn)) return name;
    return slot === 'floor' ? 'Kita' : 'Kita';
  };
  const priceOf = (m) => {
    const PB = N.Core && N.Core.PriceBook;
    if (!PB || !m.price || !N.PRICES || !N.PRICES[m.price]) return null;
    return Math.round(PB.unit(m.price, m.mult || 1).t * 100) / 100;
  };
  const makerOf = (m) => m.maker || (m.src ? '' : 'Bendras (be gamintojo)');

  function rec(m, slot) {
    const c = S.colourOf(m.color);
    return { id: m.id, m, name: m.name, type: typeOf(m, slot), colour: c.id, maker: makerOf(m), price: priceOf(m), unit: 'm²' };
  }
  const all = (slot) => (N.MAT ? Object.values(N.MAT).filter((m) => m.group === S.slots[slot]) : []);

  S.list = (slot, o) => {
    o = o || {};
    const q = fold(o.q).split(/\s+/).filter(Boolean);
    let L = all(slot).map((m) => rec(m, slot));
    if (o.type) L = L.filter((r) => r.type === o.type);
    if (o.colour) L = L.filter((r) => r.colour === o.colour);
    if (o.maker) L = L.filter((r) => r.maker === o.maker);
    if (o.min != null && o.min !== '') L = L.filter((r) => r.price != null && r.price >= +o.min);
    if (o.max != null && o.max !== '') L = L.filter((r) => r.price != null && r.price <= +o.max);
    if (q.length) L = L.filter((r) => { const h = fold([r.m.name, r.maker, r.m.colName, r.m.famName, r.type].join(' ')); return q.every((w) => h.includes(w)); });
    const by = o.sort;
    if (by === 'price') L.sort((a, b) => (a.price == null) - (b.price == null) || a.price - b.price || a.name.localeCompare(b.name, 'lt'));
    else if (by === 'price-') L.sort((a, b) => (a.price == null) - (b.price == null) || b.price - a.price);
    else if (by === 'name') L.sort((a, b) => a.name.localeCompare(b.name, 'lt'));
    return o.limit ? L.slice(0, o.limit) : L;
  };

  S.facets = (slot) => {
    const L = all(slot).map((m) => rec(m, slot)), T = new Map(), C = new Map(), K = new Map();
    let lo = Infinity, hi = -Infinity;
    for (const r of L) {
      T.set(r.type, (T.get(r.type) || 0) + 1);
      C.set(r.colour, (C.get(r.colour) || 0) + 1);
      if (r.maker) K.set(r.maker, (K.get(r.maker) || 0) + 1);
      if (r.price != null) { lo = Math.min(lo, r.price); hi = Math.max(hi, r.price); }
    }
    const arr = (mp, nm) => [...mp.entries()].map(([id, n]) => ({ id, name: nm ? nm(id) : id, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'lt'));
    return {
      n: L.length, types: arr(T), makers: arr(K),
      colours: COLOURS.filter(([id]) => C.has(id)).map(([id, n]) => ({ id, name: n, n: C.get(id) })),
      price: { min: lo === Infinity ? 0 : Math.floor(lo), max: hi === -Infinity ? 0 : Math.ceil(hi) },
    };
  };
})();
