/* Katalogo ir stiliaus skydelių dalys: paieška, filtrai, dažniausi, dydžiai, stalviršiai, dažų tonai, spalvų derinimas, stiliai.
   Naudojama iš app.js per N.CatUI (siauri kabliai), kad nereikėtų perrašyti didelių app.js funkcijų. */
(function () {
  const N = (window.N = window.N || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RECENT_KEY = 'nk-recent-items';
  const PRICE_F = [['', 'Visos kainos'], ['0-300', 'iki 300 €'], ['300-1000', '300–1000 €'], ['1000-3000', '1–3 tūkst. €'], ['3000-', 'virš 3 tūkst. €']];
  const WIDTH_F = [['', 'Bet koks plotis'], ['0-60', 'iki 60 cm'], ['60-120', '60–120 cm'], ['120-200', '120–200 cm'], ['200-', 'virš 2 m']];
  // S5 (paieška ir filtrai): gylis, spalvos tonas, rūšis (tikra prekė / parametrinis), parduotuvė, rikiavimas
  const DEPTH_F = [['', 'Bet koks gylis'], ['0-40', 'iki 40 cm'], ['40-70', '40–70 cm'], ['70-100', '70–100 cm'], ['100-', 'virš 1 m']];
  const KIND_F = [['', 'Prekės ir parametriniai'], ['real', 'Tik tikros prekės (su šaltiniu)'], ['param', 'Tik parametriniai baldai']];
  const SORT_F = [['', 'Rikiuoti: tinkamiausi'], ['pa', 'Pigiausi pirma'], ['pd', 'Brangiausi pirma'], ['name', 'Pavadinimas A–Ž']];
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  /** Paieškos indeksas katalogo įrašams (kuriamas vieną kartą įrašų sąrašui): tekstas (pavadinimas, grupė, pogrupis, medžiaga, raktažodžiai,
      parduotuvė – gamintojas ir serija yra pavadinime, pvz. „IKEA KIVIK“), spalvos tonas, parduotuvė, grupė. */
  let IDX = null;
  const trim1 = (v) => { const x = String(v || '').split(/\s*[,/]\s*/)[0].trim(); return x ? x[0].toUpperCase() + x.slice(1).toLowerCase() : ''; };
  const indexOf = (E) => {
    if (IDX && IDX.E === E) return IDX;
    const m = new Map(), shops = new Set();
    E.forEach((e) => {
      const it = N.ITEMS[e.cat] || {}, r = e.kat && N.KAT && N.KAT.byId ? N.KAT.byId[e.kat] : null;
      const shop = e.source && e.source.real ? e.source.label || '' : '';
      if (shop) shop.split(', ').forEach((x) => shops.add(x));
      const col = e.color || (it.colors && it.colors[0] && it.colors[0][0]) || it.color || '';
      const mat = trim1((r && r.mat) || ''), brand = (r && r.brand) || (it.ik && it.ik.brand) || '';
      m.set(e, { text: norm([e.name, it.name, it.grp, it.kw, r && r.sub, r && r.mat, r && r.color, shop].join(' ')), tone: col && N.toneOf ? N.toneOf(col) : '', shop, grp: it.grp || '', sub: it.sub || (r && r.sub) || '', mat, brand });
    });
    IDX = { E, m, shops: [...shops].sort() };
    return IDX;
  };
  const inRange = (v, r) => { if (!r) return true; const [a, b] = r.split('-'); return v >= (+a || 0) && (b === '' || b == null || v <= +b); };

  const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((k) => N.ITEMS[k]); } catch (e) { return []; } };
  const pushRecent = (k) => { try { const r = [k, ...recent().filter((x) => x !== k)].slice(0, 10); localStorage.setItem(RECENT_KEY, JSON.stringify(r)); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } };
  // kortelės kaina – ta pati kaip sąmatoje (catalog-variants.js N.catalogQuote → N.Core.itemQuote, kai S2 jį apibrės; ARCHITEKTURA-v2 E1)
  const itemPrice = (it) => (!it.price ? 0 : N.catalogQuote ? N.catalogQuote(it.id) : N.unitPrice(it.price, it.mult).t);
  /** T37: kortelės šaltinio eilutė – parduotuvė / kainų lentelė, data ir nuoroda (jei duomenyse yra) arba „šaltinio nėra“. */
  /** Tooltip šaltinis: paprastoje versijoje – be lentelių kodų ir „rev“ (jie tik statybininko versijoje). */
  const isBuilder = () => !!(document.body && document.body.classList.contains('v-builder'));
  const srcTip = (S) => (S.kind === 'sheet' && !isBuilder() ? 'orientacinė kaina' : S.full || S.text);
  const srcHTML = (S) => {
    if (!S) return '';
    const L = S.links && S.links[0];
    const txt = S.kind === 'sheet' ? 'orientacinė kaina' + (S.full ? `<span class="builder-only"> · ${esc(S.full)}</span>` : '') : S.date && S.label ? `${esc(S.label)} · <span class="nw">${esc(S.date)}</span>` : esc(S.text);
    return `<span class="cu-src ${S.real ? 'real' : S.kind === 'sheet' ? 'sheet' : 'none'}">${txt}${L ? ` <a href="${esc(L.url)}" target="_blank" rel="noopener noreferrer" data-ext="1" title="${esc('Ieškoti: ' + L.label)}">${esc(L.label === S.label ? 'nuoroda' : L.label)} ↗</a>` : ''}</span>`;
  };
  /* „Pakeisti kitu“ – interjeras-skydelis.js (N.ItemPanel dalis) */
  const KIND_TAG = { product: ['ok', 'tikra prekė'], variant: ['ok', 'tikra prekė'], generic: ['gen', 'parametrinis'], option: ['gen', 'parametrinis'], size: ['approx', 'parametrinis dydis'] };
  const KIND_RANK = { product: 0, variant: 0, generic: 1, option: 1, size: 2 };

  // Stiliaus kainos skirtumai skaičiuojami vieną kartą projekto versijai.
  let deltaCache = { rev: null, id: null, v: {} };
  const styleDelta = (p, k) => {
    if (deltaCache.rev !== p._rev || deltaCache.id !== p.id) deltaCache = { rev: p._rev, id: p.id, v: {}, base: null };
    if (!(k in deltaCache.v)) {
      if (deltaCache.base == null && N.estimate) deltaCache.base = N.estimate(p).total; // dabartinė sąmata – vieną kartą visiems stiliams
      deltaCache.v[k] = N.styleDelta ? N.styleDelta(p, k, deltaCache.base) : null;
    }
    return deltaCache.v[k];
  };
  const fmtDelta = (v) => (v == null ? '' : Math.abs(v) < 50 ? 'kaina beveik nesikeičia' : (v > 0 ? '+' : '−') + N.fmtT(Math.abs(v)).replace(/^[−-]/, ''));

  /** Stiliaus miniatiūra (SVG): kairėje – kambarys (grindys, sienos, akcentas, virtuvė, sofa, durys), dešinėje – namo išorė (fasadas, stogas, rėmai, durys, cokolis). */
  const THUMB = {};
  const styleThumb = (k) => {
    if (THUMB[k]) return THUMB[k];
    const S = N.STYLES[k];
    if (!S) return '';
    const col = (id, fb) => (id && N.MAT[id] ? N.MAT[id].color : fb);
    const fl = N.MAT[S.floor.day] || {}, fc = fl.color || '#c9a27a', ft = fl.tex || 'wood';
    const wc = col(S.wall, '#f2f2ef'), ac = col(S.accent, wc), cc = col(S.ceil, '#f7f7f5'), tc = col(S.worktop, '#ddd');
    const facc = col(S.facade, '#eee'), upc = col(S.upper, facc), rc = col(S.roofPitched, '#444');
    const id = 'st' + k;
    // grindų raštas pagal tekstūrą
    const pat = ft === 'herring' ? `<path d="M0 6 l6 -6 M6 12 l6 -6 M0 6 l6 6 M6 0 l6 6" stroke="rgba(0,0,0,.16)" stroke-width=".7" fill="none"/>`
      : ft === 'tile' || ft === 'marble' || ft === 'stone' ? `<path d="M0 0 h12 M0 0 v12" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>`
      : ft === 'concrete' ? `<circle cx="3" cy="4" r=".5" fill="rgba(0,0,0,.08)"/><circle cx="9" cy="9" r=".6" fill="rgba(0,0,0,.06)"/>`
      : `<path d="M0 3 h12 M0 9 h12 M4 3 v6 M10 9 v3 M10 0 v3" stroke="rgba(0,0,0,.14)" stroke-width=".6"/>`;
    const svg = `<svg class="cu-thumb" viewBox="0 0 168 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(S.name)}: vidus ir išorė">
<defs><pattern id="${id}f" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-35) scale(.8 .5)"><rect width="12" height="12" fill="${fc}"/>${pat}</pattern>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3f3"/><stop offset="1" stop-color="#eef5fb"/></linearGradient></defs>
<rect x="0" y="0" width="82" height="64" fill="${cc}"/>
<polygon points="0,6 58,6 58,40 0,40" fill="${wc}"/><polygon points="58,6 82,0 82,50 58,40" fill="${ac}"/>
<polygon points="0,40 58,40 82,50 82,64 0,64" fill="url(#${id}f)"/>
<rect x="6" y="14" width="13" height="26" fill="${S.door}" stroke="rgba(0,0,0,.15)" stroke-width=".5"/><circle cx="17" cy="28" r=".9" fill="#888"/>
<rect x="24" y="22" width="30" height="16" fill="${S.kitchen}" stroke="rgba(0,0,0,.12)" stroke-width=".5"/><rect x="23.5" y="20.5" width="31" height="2" fill="${tc}"/>
<path d="M39 22 v16" stroke="rgba(0,0,0,.15)" stroke-width=".5"/><rect x="24" y="9" width="30" height="7" fill="${S.kitchen}" stroke="rgba(0,0,0,.12)" stroke-width=".5"/>
<rect x="44" y="46" width="30" height="8" rx="2" fill="${S.fabric}"/><rect x="44" y="41" width="30" height="6" rx="2" fill="${S.fabric}" style="filter:brightness(.88)"/>
<rect x="56" y="55" width="12" height="3" fill="${S.wood}"/>
<rect x="86" y="0" width="82" height="64" fill="url(#${id}s)"/><rect x="86" y="52" width="82" height="12" fill="#86a865"/>
<polygon points="98,30 127,12 156,30 156,52 98,52" fill="${facc}"/><polygon points="106,30 127,17 148,30" fill="${upc}"/>
<polygon points="93,31 127,9 161,31 158,33 127,13 96,33" fill="${rc}"/>
<rect x="98" y="48" width="58" height="4" fill="${S.plinth || '#666'}"/>
<g fill="#bcd4e6" stroke="${S.frame}" stroke-width="1.4"><rect x="103" y="34" width="12" height="9"/><rect x="138" y="34" width="12" height="9"/><rect x="123" y="22" width="8" height="6"/></g>
<rect x="121" y="36" width="10" height="16" fill="${S.extDoorColor}"/>
</svg>`;
    return (THUMB[k] = svg);
  };
  N.styleThumb = styleThumb;

  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 9 && (b < 12 || b > 19) ? few : many; };
  const baldai = (n) => n + ' ' + plural(n, 'baldas', 'baldai', 'baldų');
  const missText = (list) => { const u = [...new Set(list)]; return u.length ? ` Netilpo: ${u.slice(0, 4).join(', ').toLowerCase()}${u.length > 4 ? ' ir kt.' : ''}.` : ''; };

  const UI = {
    /** Pridedant daiktą: įsimename paskutinius naudotus. */
    onAdd(o, c) { pushRecent(o.cat); },

    /** Visas katalogo skydelis (baldai, aplinka, laiptai). */
    catalog(app) {
      const mode = app.catMode;
      const all = Object.values(N.ITEMS).filter((it) => !it.hidden && (mode === 'stairs' ? it.stairs : mode === 'outdoor' ? it.outdoor && !it.stairs : !it.outdoor && !it.stairs));
      const base = mode === 'stairs' ? ['Laiptai'] : mode === 'outdoor' ? ['Aplinka'] : N.ITEM_GROUPS.filter((g) => g !== 'Aplinka' && g !== 'Laiptai' && all.some((it) => it.grp === g));
      const groups = mode === 'stairs' ? base : ['__pop', ...base];
      const g = groups.includes(app.catGroup) ? app.catGroup : groups[0];
      const q = (app.catQuery || '').trim();
      const pf = app.catPrice || '', wf = app.catWidth || '';
      let items;
      if (q) items = all.filter((it) => (N.itemMatches ? N.itemMatches(it, q) : it.name.toLowerCase().includes(q.toLowerCase())));
      else if (g === '__pop') {
        const rec = recent().map((k) => N.ITEMS[k]).filter((it) => all.includes(it));
        const pop = all.filter((it) => it.pop && !rec.includes(it)).sort((a, b) => b.pop - a.pop);
        items = [...rec, ...pop].slice(0, 24);
        if (items.length < 12) items = [...items, ...all.filter((it) => !items.includes(it))].slice(0, 12);
      } else items = all.filter((it) => it.grp === g).sort((a, b) => (b.pop || 0) - (a.pop || 0));
      if (mode === 'stairs' && N.stairsOffer) items = N.stairsOffer(items, app.p); // P (aruodas 3–5): vidaus laiptai pirmi, lauko į stogo terasą – tik su terasa, gale
      const sf = app.catSrc || '';
      const df = app.catDepth || '', tf = app.catTone || '', kf = app.catKind || '', shf = app.catShop || '', so = app.catSort || '';
      app._catG = g;
      const subOk = app.catSubG === g && !q ? app.catSub || '' : '', mf = app.catMat || '', bf = app.catBrand || '';
      const extra = !!(df || tf || kf || shf || so || subOk || mf || bf); // S5: papildomi filtrai ir rikiavimas – per katalogo įrašus (tikros prekės, variantai, parametriniai)
      items = items.filter((it) => inRange(itemPrice(it), pf) && inRange(it.w || 0, wf) && (!sf || (sf === 'kat') === !!it.kat));
      const recSet = new Set(recent());
      const title = mode === 'stairs' ? 'Laiptai' : mode === 'outdoor' ? 'Aplinka' : 'Baldai ir įranga';
      const allSetH = new Set(all.map((it) => it.id));
      let h = `<div><h2>${title}</h2><label class="f"><input id="f-cq" type="text" placeholder="${mode === 'outdoor' ? 'Ieškoti, pvz., kubilas' : mode === 'stairs' ? 'Ieškoti, pvz., tiesūs laiptai' : 'Ieškoti, pvz., lova, spinta'}" value="${esc(app.catQuery || '')}"></label>`;
      if (groups.length > 1 && !q) h += `<div class="chips">${groups.map((x) => `<button class="chip${x === g ? ' on' : ''}" data-cg="${x}">${x === '__pop' ? '★ Dažniausi' : x}</button>`).join('')}</div>`;
      if (mode !== 'stairs') {
        h += `<div class="cu-flt"><select data-cuf="price" aria-label="Kaina">${PRICE_F.map(([v, t]) => `<option value="${v}" ${pf === v ? 'selected' : ''}>${t}</option>`).join('')}</select><select data-cuf="width" aria-label="Plotis">${WIDTH_F.map(([v, t]) => `<option value="${v}" ${wf === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${N.KAT ? `<select data-cuf="src" aria-label="Šaltinis">${[['', 'Visi baldai'], ['kat', 'Kainų katalogas (LT kainos)'], ['own', 'Be kainų katalogo']].map(([v, t]) => `<option value="${v}" ${sf === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}`;
        const opt = (L, cur) => L.map(([v, t]) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
        const SH = N.catalogEntries ? indexOf(N.catalogEntries()).shops : [];
        h += `<select data-cuf="depth" aria-label="Gylis">${opt(DEPTH_F, df)}</select>`
          + (N.TONES ? `<select data-cuf="tone" aria-label="Spalva">${opt([['', 'Bet kokia spalva']].concat(N.TONES.map((x) => [x, x[0].toUpperCase() + x.slice(1)])), tf)}</select>` : '')
          + `<select data-cuf="kind" aria-label="Rūšis">${opt(KIND_F, kf)}</select>`
          + (SH.length ? `<select data-cuf="shop" aria-label="Parduotuvė">${opt([['', 'Visos parduotuvės']].concat(SH.map((x) => [x, x])), shf)}</select>` : '')
          + (() => {
            if (!N.catalogEntries) return '';
            const E0 = N.catalogEntries(), X0 = indexOf(E0), inG = (e) => q || g === '__pop' || X0.m.get(e).grp === g, ok = (e) => allSetH.has(e.cat) && inG(e) && (!kf || (kf === 'real' ? e.real : !e.real)); // pasirinkimai tik tie, kurie turi įrašų pagal rūšies filtrą
            const uniq = (k) => { const c = new Map(); E0.forEach((e) => { if (!ok(e)) return; const v = X0.m.get(e)[k]; if (v) c.set(v, (c.get(v) || 0) + 1); }); return [...c.keys()].sort((a, b) => a.localeCompare(b, 'lt')); };
            const subs = q ? [] : uniq('sub'), mats = uniq('mat'), brands = uniq('brand');
            return (subs.length > 1 ? `<select data-cuf="sub" aria-label="Tipas">${opt([['', 'Visi tipai']].concat(subs.map((x) => [x, x])), subOk)}</select>` : '')
              + (mats.length > 1 ? `<select data-cuf="mat" aria-label="Medžiaga">${opt([['', 'Bet kokia medžiaga']].concat(mats.map((x) => [x, x])), mf)}</select>` : '')
              + (brands.length > 1 ? `<select data-cuf="brand" aria-label="Gamintojas">${opt([['', 'Visi gamintojai']].concat(brands.map((x) => [x, x])), bf)}</select>` : '');
          })()
          + `<select data-cuf="sort" aria-label="Rikiavimas">${opt(SORT_F, so)}</select></div>`;
      }
      // paieška – per katalogo įrašus (catalog-variants.js). T37: pirma tikros prekės (su šaltiniu), tada parametriniai baldai;
      // parametriniai dydžiai (apytikslė kaina) – tik jei užklausoje yra skaičius („lova 140“), kitaip jų nerodome.
      if ((q || extra) && N.catalogEntries) {
        const t0 = performance.now();
        const allSet = new Set(all.map((it) => it.id));
        const withNum = /\d/.test(q) || !!(wf || df); // parametriniai dydžiai – tik su skaičiumi užklausoje arba matmenų filtru
        const E = N.catalogEntries(), X = indexOf(E), toks = norm(q).split(/\s+/).filter(Boolean);
        const grpOk = (e) => q || g === '__pop' || X.m.get(e).grp === g; // be užklausos – pasirinkta grupė
        const txtOk = (e) => !toks.length || toks.every((tk) => X.m.get(e).text.includes(tk)) || N.entryMatches(e, q);
        const kindOk = (e) => !kf || (kf === 'real' ? e.real : !e.real);
        let ents = E.filter((e) => allSet.has(e.cat) && (e.kind !== 'size' || withNum) && grpOk(e) && inRange(e.price, pf) && inRange(e.w || 0, wf) && inRange(e.d || 0, df)
          && (!sf || (sf === 'kat') === (e.src === 'kat')) && kindOk(e) && (!tf || X.m.get(e).tone === tf) && (!subOk || X.m.get(e).sub === subOk) && (!mf || X.m.get(e).mat === mf) && (!bf || X.m.get(e).brand === bf) && (!shf || X.m.get(e).shop.split(', ').includes(shf)) && txtOk(e))
          .map((e, i) => [e, i]);
        const cmp = so === 'pa' ? (a, b) => (a[0].price || 1e12) - (b[0].price || 1e12) : so === 'pd' ? (a, b) => (b[0].price || 0) - (a[0].price || 0)
          : so === 'name' ? (a, b) => a[0].name.localeCompare(b[0].name, 'lt') : (a, b) => KIND_RANK[a[0].kind] - KIND_RANK[b[0].kind] || a[1] - b[1];
        ents = ents.sort((a, b) => cmp(a, b) || a[1] - b[1]).map((x) => x[0]);
        if (mode === 'stairs' && N.stairsOffer) ents = N.stairsOffer(ents, app.p, (e) => N.ITEMS[e.cat]); // P (aruodas 3–5)
        UI.lastFilterMs = performance.now() - t0;
        const MAXE = 120;
        const nReal = ents.filter((e) => e.real).length, nSize = ents.filter((e) => e.kind === 'size').length, nGen = ents.length - nReal - nSize;
        h += `<p class="mu">Rasta: ${ents.length}${ents.length ? ` – su šaltiniu ${nReal}, parametriniai baldai ${nGen}${nSize ? `, parametriniai dydžiai ${nSize} (apytikslė kaina)` : ''}` : ''}${ents.length > MAXE ? ` – rodoma ${MAXE}, patikslinkite paiešką (pvz., „lova 140“)` : ''}${ents.length ? '' : q ? '. Pabandykite kitą žodį, pvz., „spinta“, „kubilas“, „šviestuvas“.' : '. Pakeiskite arba išvalykite filtrus.'}</p>`;
        h += `<div class="cat">${ents.slice(0, MAXE).map((e) => {
          const it = N.ITEMS[e.cat], vb = Math.max(e.w, e.d) * 0.6 + 10;
          const [tc, tt] = KIND_TAG[e.kind] || ['gen', ''];
          return `<button class="ci ci-${e.kind}" data-cat="${e.cat}" data-kind="${e.kind}"${e.size ? ` data-isz="${esc(e.size)}"` : ''}${e.color ? ` data-icol="${esc(e.color)}"` : ''} title="${esc(e.name)} · ${e.w}×${e.d} cm · ${esc(srcTip(e.source))}${e.approx ? ' · apytikslė kaina' : ''}"><i class="kat-b ${tc}">${tt}</i>${e.color ? `<i class="cu-tag" style="background:${esc(e.color)};color:transparent;width:12px;height:12px;padding:0;border:1px solid #0003">·</i>` : ''}<span class="cu-pic"><svg viewBox="${-vb} ${-vb} ${vb * 2} ${vb * 2}">${N.itemSymbol(it.sym, e.w, e.d)}</svg>${N.itemThumb && !it.stairs ? `<img data-thumb="${e.cat}"${e.color ? ` data-tcol="${esc(e.color)}"` : ''} alt="">` : ''}</span>${esc(e.name)}<em>${e.price ? (e.approx ? '≈ ' : '') + N.fmtT(e.price) : ''}</em>${e.approx ? '<i class="cu-approx">apytikslė kaina</i>' : ''}${N.UI ? (!e.price ? N.UI.badge('noprice') : e.source && e.source.real ? N.UI.badge('shop') : e.approx ? N.UI.badge('assume', 'apytikslė kaina') : '') : ''}${srcHTML(e.source)}</button>`;
        }).join('')}</div></div>`;
        return h + `<div class="note">Kataloge: ${esc(N.catalogCountLine())}. Parametriniai dydžiai (${N.catalogStats().sizes}) – to paties modelio kiti matmenys su apytiksle kaina, prekėmis neskaičiuojami.</div>`;
      }
      if (q) h += `<p class="mu">Rasta: ${items.length}${items.length ? '' : '. Pabandykite kitą žodį, pvz., „spinta“, „kubilas“, „šviestuvas“.'}</p>`;
      h += `<div class="cat">${items.map((it) => {
        const pr = itemPrice(it);
        const vb = Math.max(it.w, it.d) * 0.6 + 10;
        const tag = it.sizes ? `<i class="cu-tag" title="Parametriniai dydžiai: tas pats modelis, kaina apytikslė">${it.sizes.length} dydž.</i>` : recSet.has(it.id) && g === '__pop' && !q ? '<i class="cu-tag">neseniai</i>' : '';
        return `<button class="ci${app.plan.toolOpt.cat === it.id ? ' on' : ''}" data-cat="${it.id}" title="${esc(it.name)}${it.w ? ` · ${it.w}×${it.d} cm` : ''}${it.kat && N.KAT ? esc(N.KAT.cardTitle(it)) : N.priceSource ? ' · ' + esc(srcTip(N.priceSource(it))) : ''}">${tag}${it.kat && N.KAT ? N.KAT.cardExtra(it) : N.priceSource && !it.stairs ? '<i class="kat-b gen">parametrinis</i>' : ''}<span class="cu-pic"><svg viewBox="${-vb} ${-vb} ${vb * 2} ${vb * 2}">${N.itemSymbol(it.sym, it.w, it.d)}</svg>${N.itemThumb && !it.stairs ? `<img data-thumb="${it.id}" alt="">` : ''}</span>${esc(it.name)}<em>${pr ? N.fmtT(pr) : ''}</em>${N.priceSource ? srcHTML(N.priceSource(it)) : ''}</button>`;
      }).join('')}</div></div>`;
      if (mode === 'stairs') h += `<div class="note">Laiptai dedami apatiniame aukšte ir veda į aukštą virš jo. Viršuje automatiškai paliekama anga.</div>`;
      else h += (N.catalogCountLine ? `<p class="mu cu-count" style="margin-top:6px">Kataloge: ${esc(N.catalogCountLine())}. Parametriniai dydžiai prekėmis neskaičiuojami. Paieška, pvz., „lova 140“.</p>` : '') + `<div class="note">Rozetės skaičiuojamos kartu su baldais: prie lovos, virtuvės, TV ir darbo stalo jos pridedamos automatiškai.</div>`;
      return h;
    },

    /** Daikto skydelio priedai: dydžių šeima ir stalviršis. */
    itemExtra(app, o, c) {
      let h = c.kat && N.KAT ? N.KAT.itemBlock(o, c) : '';
      if (N.estDelta && c.price && app.p && (app.p.items || []).some((x) => x.id === o.id)) { // R48: jei visa sąmata keičiasi kitaip nei daikto eilutės – pasakoma
        const d = N.estDelta(app.p, o.id), sum = N.catalogQuote ? N.catalogQuote(o.cat, o) : null;
        if (d != null && sum != null && Math.abs(d - sum) > 1) h = `<p class="mu cu-kh">${esc(N.t('Namo sąmatoje: {x} (su susijusiomis eilutėmis: priemonės, techninė dėžė ir pan.)', { x: (d >= 0 ? '+' : '−') + N.fmtT(Math.abs(d)) }))}</p>` + h;
      }
      if (!c.kat && c.price && !c.noPrice) h += `<div class="cu-srcblk"><p class="mu">Kaina apytikslė (pagal vidutines rinkos kainas) – tikslinama pasirinkus konkrečią prekę.</p></div>`;
      if (c.sizes) {
        const cur = N.itemSize(o);
        const anyApprox = c.sizes.some((s) => s.approx);
        h += `<div><h2>Parametrinis dydis</h2>${anyApprox ? '<p class="mu">Tas pats modelis kitais matmenimis. Kaina su „≈“ – apytikslė (bazinė kaina × dydžio daugiklis), ne parduotuvės kaina.</p>' : ''}<div class="chips">${c.sizes.map((s) => {
          const on = cur ? cur.k === s.k : s.w === (o.w || c.w) && s.d === (o.d || c.d);
          const pr = !c.price ? 0 : N.catalogQuote ? N.catalogQuote(c.id, Object.assign({}, o, { size: s.k, w: s.w, d: s.d, h: s.h || o.h })) : N.unitPrice(c.price, (c.mult || 1) * (s.mult != null ? s.mult : 1)).t * (c.perM ? s.w / 100 : c.perM2 ? (s.w * s.d) / 1e4 : 1);
          const ap = !!s.approx;
          return `<button class="chip${on ? ' on' : ''}" data-isize="${esc(s.k)}" title="${s.w}×${s.d} cm${ap ? ' · apytikslė kaina' : ''}">${esc(s.name)}${pr ? ` · ${ap ? '≈ ' : ''}${N.fmtT(pr)}` : ''}</button>`;
        }).join('')}</div></div>`;
      }
      if (c.worktop) {
        const cur = o.top || '';
        h += `<div><h2>Stalviršis</h2><div class="sw"><button class="swb${!cur ? ' on' : ''}" data-itop="-"><span class="cu-auto">Auto</span>Pagal fasadus<em style="font-style:normal;color:var(--mut)">įskaičiuota</em></button>${N.matsOf('worktop').map((m) => `<button class="swb${cur === m.id ? ' on' : ''}" data-itop="${m.id}" title="${esc(m.name)}"><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}<em style="font-style:normal;color:var(--mut)">+${N.fmtT(N.unitPrice(m.price, m.mult).t)}/m</em></button>`).join('')}</div></div>`;
      }
      return h;
    },

    /** Sienų blokas apdailos žingsnyje: dažai pagal tonus, kitos dangos, derančios spalvos, akcentinė siena. */
    wallBlock(app, r, sw) {
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      const cur = r.wall || T.wall;
      const tone = app.cuTone || (N.MAT[cur] && N.MAT[cur].paint ? N.toneOf(N.MAT[cur].color) : 'balti');
      const paints = N.matsOf('wall').filter((m) => m.paint);
      const inTone = paints.filter((m) => N.toneOf(m.color) === tone);
      const dot = (m, attr, on) => `<button class="col${on ? ' on' : ''}" style="background:${m.color}" title="${esc((m.code ? m.code + ' – ' : '') + m.short)}" data-${attr}="${m.id}"></button>`;
      let h = `<div><h2>Sienos</h2><p class="mu">Dažai (${paints.length} spalvų, RAL ir dizainerių paletė):</p>`;
      h += `<div class="chips cu-tones">${N.TONES.map((t) => { const n = paints.filter((m) => N.toneOf(m.color) === t).length; return n ? `<button class="chip${t === tone ? ' on' : ''}" data-cutone="${t}">${t} <span class="mu">${n}</span></button>` : ''; }).join('')}</div>`;
      h += `<div class="cols">${inTone.map((m) => dot(m, 'setwall', cur === m.id)).join('')}</div>`;
      const cm = N.MAT[cur];
      if (cm) h += `<p class="mu" style="margin-top:6px">Pasirinkta: <b style="font-weight:500">${esc(cm.code && !cm.name.includes(cm.code) ? cm.code + ' ' + cm.name : cm.name)}</b></p>`;
      const harm = cm && cm.paint && N.harmony ? N.harmony(cur) : [];
      if (harm.length) {
        h += `<div class="cu-harm"><span class="mu">Derančios spalvos:</span>${harm.map((x) => `<button class="cu-hb" data-setwall="${x.mat.id}" title="Taikyti sienoms"><i style="background:${x.mat.color}"></i><b>${esc(x.label)}</b><span>${esc(x.mat.code || x.mat.short)}</span></button>`).join('')}</div>`;
      }
      const clash = N.colorClash ? N.colorClash(r.floor || T.floor, cur) : null;
      if (clash) h += `<div class="warn">${esc(clash)}</div>`;
      if (r.type === 'living' || r.type === 'bedroom' || r.type === 'kids' || r.type === 'office' || r.type === 'dining') {
        const acc = r.accent || '';
        const sugg = harm.find((x) => x.label.startsWith('Akcent'));
        h += `<p class="mu" style="margin-top:10px">Akcentinė siena (ilgiausia siena be langų):</p><div class="cols"><button class="col cu-none${!acc ? ' on' : ''}" title="Be akcentinės sienos" data-accent="-">✕</button>${sugg ? dot(sugg.mat, 'accent', acc === sugg.mat.id) : ''}${inTone.slice(0, 10).filter((m) => m.id !== cur && (!sugg || m.id !== sugg.mat.id)).map((m) => dot(m, 'accent', acc === m.id)).join('')}${N.matsOf('wall').filter((m) => !m.paint && /^(wp-|deco-|wood-panel|acoustic|stone-panel|clinker)/.test(m.id)).slice(0, 8).map((m) => `<button class="col${acc === m.id ? ' on' : ''}" title="${esc(m.short)}" data-accent="${m.id}"><canvas data-sw="${m.id}" width="28" height="28" style="width:100%;height:100%;border-radius:50%"></canvas></button>`).join('')}</div>`;
      }
      h += `<p class="mu" style="margin-top:10px">Kitos sienų dangos:</p>${sw('wall', cur, 'setwall', (m) => !m.paint)}</div>`;
      return h;
    },

    /** Kambario skydelio mygtukas „Apstatyti kambarį“ (ir klausimas, jei kambaryje jau yra baldų). */
    furnishBlock(app, r) {
      if (!N.canFurnish || !N.canFurnish(r) || app.locked) return '';
      const items = N.roomItems(app.p, r);
      const user = items.filter((it) => !it.auto).length, auto = items.length - user;
      if (app._cuAsk === r.id) {
        return `<div class="cu-ask"><b>Kambaryje jau yra ${baldai(user)}.</b><span class="mu">Pakeisti juos automatiniu rinkiniu ar tik papildyti trūkstamais?</span><div class="row"><button class="btn sm pri" data-furnish="add">Papildyti</button><button class="btn sm" data-furnish="replace">Pakeisti visus</button><button class="btn sm" data-furnish="cancel">Atšaukti</button></div></div>`;
      }
      return `<label class="cu-chk"><input type="checkbox" class="cu-fdecor" ${app._cuDecor ? 'checked' : ''}> Dekoras: paveikslai, augalai, kilimai, užuolaidos, pagalvėlės</label>` + `<div class="row"><button class="btn" data-furnish="room" title="Sustato baldus pagal patalpos tipą: palieka praėjimus prie durų, aukštų baldų nestato prieš langus">${auto ? 'Apstatyti iš naujo' : 'Apstatyti kambarį'}</button></div>${auto ? `<p class="mu">Automatiškai sudėti baldai (${auto}) bus perstatyti, jūsų sudėti – paliekami.</p>` : ''}`;
    },
    /** „Apstatyti visą namą“ blokas apdailos žingsnyje. */
    houseBlock(app) {
      if (!N.furnishHouse || app.locked) return '';
      const p = app.p;
      const rooms = p.rooms.filter((r) => N.canFurnish(r));
      const withUser = rooms.filter((r) => N.roomItems(p, r).some((it) => !it.auto)).length;
      const st = p.style && N.STYLES && N.STYLES[p.style];
      const useSt = app._cuFStyle !== false;
      let h = `<div><h2>Baldai</h2><p class="mu">Vienu paspaudimu sustato baldus visose patalpose pagal jų paskirtį: virtuvė, sofa prieš TV, lovos galvūgaliu į sieną, praėjimai prie durų lieka laisvi.${withUser ? ` ${withUser} ${plural(withUser, 'patalpoje', 'patalpose', 'patalpų')} jau yra jūsų sudėtų baldų – jos paliekamos, nebent pasirinksite „Viską iš naujo“.` : ''}</p>`;
      if (st) h += `<label class="cu-chk"><input type="checkbox" id="cu-fstyle" ${useSt ? 'checked' : ''}> Baldų spalvos pagal stilių „${esc(st.name)}“</label>`;
      h += `<label class="cu-chk"><input type="checkbox" class="cu-fdecor" ${app._cuDecor ? 'checked' : ''}> Dekoras: paveikslai, augalai, kilimai, užuolaidos, pagalvėlės</label>`;
      h += `<div class="row"><button class="btn pri" data-furnish="house">Apstatyti visą namą</button>${withUser ? '<button class="btn" data-furnish="house-replace">Viską iš naujo</button>' : ''}</div></div>`;
      return h;
    },

    /** Stiliaus blokas apdailos žingsnyje. */
    styleBlock(app) {
      if (!N.STYLES) return '';
      const p = app.p;
      const cur = p.style;
      let h = UI.houseBlock(app) + `<div><h2>Stilius</h2><p class="mu">Vienu paspaudimu pakeičia visų patalpų grindis, sienas, plyteles, virtuvę, duris, fasadą, langų rėmus ir stogą. Atšaukti – Ctrl+Z.</p><div class="cu-styles">`;
      for (const [k, s] of Object.entries(N.STYLES)) {
        const dv = styleDelta(p, k);
        h += `<div class="cu-st${cur === k ? ' on' : ''}" title="${esc(s.note || '')}">${styleThumb(k)}<div class="cu-sws">${s.swatch.map((c) => `<i style="background:${c}"></i>`).join('')}</div><b>${esc(s.name)}</b><em class="${dv > 0 ? 'up' : dv < 0 ? 'dn' : ''}">${fmtDelta(dv)}</em><button class="btn sm${cur === k ? '' : ' pri'}" data-style="${k}">${cur === k ? 'Pritaikytas ✓' : 'Taikyti'}</button></div>`;
      }
      h += `</div></div>`;
      return h;
    },

    /** Paspaudimai mūsų skydelio dalyse. Grąžina true, jei apdorota. */
    click(app, b) {
      const d = b.dataset, p = app.p;
      const o = app.selObj && app.selObj();
      if (d.cutone) { app.cuTone = d.cutone; app.renderPanel(); return true; }
      if (d.furnish) {
        if (app.locked) { app.lockedToast(); return true; }
        const f = d.furnish;
        if (f === 'cancel') { app._cuAsk = null; app.renderPanel(); return true; }
        const style = p.style && app._cuFStyle !== false ? p.style : null;
        if (f === 'house' || f === 'house-replace') {
          const r = N.furnishHouse(p, { userItems: f === 'house-replace' ? 'replace' : 'keep', style, decor: !!app._cuDecor });
          p._rev = (p._rev || 0) + 1;
          app.toast(r.added ? `Apstatyta patalpų: ${r.rooms}, sudėta: ${baldai(r.added)}.${missText(r.missing.map((m) => m.split(': ')[1]))}` : 'Nėra ką apstatyti: visose patalpose jau yra jūsų baldų.');
          app.commit();
          return true;
        }
        const r = o && app.sel && app.sel.kind === 'room' ? o : null;
        if (!r) return true;
        const user = N.roomItems(p, r).filter((it) => !it.auto).length;
        if (f === 'room' && user) { app._cuAsk = r.id; app.renderPanel(); return true; }
        app._cuAsk = null;
        const res = N.furnishRoom(p, r, { mode: f === 'replace' ? 'replace' : f === 'add' ? 'add' : 'auto', style, decor: !!app._cuDecor });
        p._rev = (p._rev || 0) + 1;
        app.toast(res.added.length ? `Apstatyta: ${baldai(res.added.length)}.${missText(res.missing.map((m) => (N.ITEMS[m] || {}).name || m))} Atšaukti – Ctrl+Z.` : 'Naujiems baldams vietos nerasta.');
        app.commit();
        return true;
      }
      if (d.style) {
        if (app.locked) { app.lockedToast(); return true; }
        const s = N.STYLES[d.style];
        const dv = styleDelta(p, d.style);
        // T30: prieš stilių – versija „Prieš stilių“ (atkurti galima skiltyje „Versijos“)
        if (N.Store && N.Store.saveVersion) { try { N.Store.saveVersion(p, 'Prieš stilių „' + s.name + '“', false); } catch (e) { console.warn(e); } }
        N.applyStyle(p, d.style);
        p._rev = (p._rev || 0) + 1;
        app.toast(`Pritaikytas stilius „${s.name}“${dv != null && Math.abs(dv) >= 50 ? ', sąmata ' + fmtDelta(dv) : ''}.`);
        app.commit();
        return true;
      }
      if (o && app.sel && app.sel.kind === 'room' && d.accent) {
        if (app.locked) { app.lockedToast(); return true; }
        if (d.accent === '-') delete o.accent; else o.accent = d.accent;
        app.commit();
        return true;
      }
      if (o && app.sel && app.sel.kind === 'item') {
        const c = N.ITEMS[o.cat] || {};
        if (d.isize && c.sizes) {
          if (app.locked) { app.lockedToast(); return true; }
          const s = c.sizes.find((x) => x.k === d.isize);
          if (s) { o.size = s.k; o.w = s.w; o.d = s.d; if (s.h) o.h = s.h; else delete o.h; app.commit(); }
          return true;
        }
        if (d.itop && c.worktop) {
          if (app.locked) { app.lockedToast(); return true; }
          if (d.itop === '-') delete o.top; else o.top = d.itop;
          app.commit();
          return true;
        }
      }
      return false;
    },

    /** Filtrų pasirinkimas (change įvykis). */
    input(app, el) {
      if (el.id === 'cu-fstyle') { app._cuFStyle = el.checked; return true; }
      if (el.classList && el.classList.contains('cu-fdecor')) { app._cuDecor = el.checked; return true; }
      if (el.dataset && el.dataset.cuf) {
        const K = { price: 'catPrice', src: 'catSrc', width: 'catWidth', depth: 'catDepth', tone: 'catTone', kind: 'catKind', shop: 'catShop', sort: 'catSort', sub: 'catSub', mat: 'catMat', brand: 'catBrand' }[el.dataset.cuf];
        if (K) app[K] = el.value;
        if (el.dataset.cuf === 'sub') app.catSubG = app._catG;
        app.renderPanel();
        return true;
      }
      return false;
    },

    /** Po skydelio atnaujinimo: nuorodos kortelėse neperima kortelės paspaudimo; 3D miniatiūros (mūsų atvaizdavimas, d-furn.js N.itemThumb –
        talpykla atmintyje) piešiamos tingiai – tik matomos kortelės, po truputį, kad sąsaja neužstrigtų. */
    after(pb) {
      pb.querySelectorAll('.ci a[data-ext]').forEach((a) => a.addEventListener('click', (e) => e.stopPropagation()));
      if (!N.itemThumb) return;
      const imgs = [...pb.querySelectorAll('img[data-thumb]')];
      if (!imgs.length) return;
      const queue = [];
      let busy = false;
      const load = (im) => {
        if (!im.isConnected || im.dataset.done) return;
        im.dataset.done = '1';
        const url = N.itemThumb(im.dataset.thumb, im.dataset.tcol || undefined);
        if (url) { im.src = url; im.parentNode.classList.add('has3d'); }
      };
      const step = () => {
        const t0 = performance.now();
        while (queue.length && performance.now() - t0 < 12) load(queue.shift());
        if (queue.length) setTimeout(step, 16); else busy = false;
      };
      const push = (im) => { queue.push(im); if (!busy) { busy = true; setTimeout(step, 30); } };
      if (typeof IntersectionObserver === 'undefined') { imgs.forEach(push); return; }
      if (UI._thumbIO) UI._thumbIO.disconnect(); // ankstesnio skydelio kortelės jau pašalintos
      const io = (UI._thumbIO = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); push(en.target); } }), { rootMargin: '200px' }));
      imgs.forEach((im) => io.observe(im));
    },
  };
  N.CatUI = UI;
})();
