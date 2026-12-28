/* V2-E7 (agentas MM): medžiagų parinkiklis savybių skydelyje (grindys, sienos, plytelės, lubos, fasadas, stogas, lauko dangos).
   Variantai imami pagal lizdą iš N.Core.materials (core/materials.js): kiekvienam – peržiūra (N.swatch drobė data-sw), tikras dydis
   iš medžiagos rašto (plytelė, lenta, dailylentė, eglutė…), €/m² iš kainyno (N.Core.materials.pricePerM2 → PriceBook) ir licencija
   (CC0 – ambientCG, savas – procedūrinė). Parduotuvės apdaila (MAT-APD-*, lapas „Apdaila“) – ženkliukas „parduotuvė“, šaltinis ir pakuotė. Mygtukai turi tuos pačius data-* atributus kaip anksčiau (setfloor, setwall, settile, setceil,
   facade, upper, cover), todėl pasirinkimas eina per tą patį app.js veiksmą → N.App.commit() → 3D ir sąmata atnaujinami.
   N.MatPicker.html(group, cur, attr, filter, extraAttr) – vietoje app.js sw() / swF() / dangos sąrašo (app.js kviečia, jei modulis yra);
   N.MatPicker.details(key, pavadinimas, …) – tas pats, suskleistas į <details> (Išorė: fasadas ir stogo danga – skirtuko aukštis, T14). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cm = (mm) => (Math.round(mm) / 10).toString().replace('.', ','); // mm → cm, kablelis
  const m1 = (mm) => (Math.round(mm / 100) / 10).toString().replace('.', ','); // mm → m
  /** N.MAT grupė → lizdai (data/materials/slots.json). */
  const SLOTS = { floor: ['floor'], wall: ['wall.in'], tile: ['wall.in'], ceil: ['ceiling'], facade: ['facade'], roof: ['roof.cover'], out: ['paving', 'deck', 'lawn', 'water'], worktop: ['top'] };
  const M = () => N.Core && N.Core.materials;

  /** Grupės variantai: lizdų medžiagos iš N.Core.materials (tik turinčios N.MAT atitikmenį – projektas saugo N.MAT id), N.MAT tvarka. */
  function options(group, filter) {
    const C = M();
    if (!C) return N.matsOf(group).filter(filter || (() => true));
    const ids = new Set();
    for (const s of SLOTS[group] || []) for (const r of C.forSlot(s, { group })) if (r.legacyId) ids.add(r.legacyId);
    return N.matsOf(group).filter((m) => ids.has(m.id) && (!filter || filter(m)));
  }
  /** Tikras dydis iš medžiagos rašto: „60×60 cm, siūlė 2 mm“, „lenta 18×180 cm“, „tekstūra 2×2 m“. */
  function sizeLabel(p) {
    if (!p) return '';
    const P = p.pattern;
    if (P && P.w) {
      switch (P.type) {
        case 'tiles': return t('{w}×{h} cm, siūlė {j} mm', { w: cm(P.w), h: cm(P.h || P.w), j: String(P.joint != null ? P.joint : 3).replace('.', ',') });
        case 'boards': return P.h ? t('lenta {w}×{h} cm', { w: cm(P.w), h: cm(P.h) }) : t('lenta {w} cm', { w: cm(P.w) });
        case 'siding': return t('dailylentė {w} cm', { w: cm(P.w) });
        case 'herringbone': return t('eglutė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'bricks': return P.h ? t('plyta {w}×{h} cm', { w: cm(P.w), h: cm(P.h) }) : '';
        case 'rooftiles': return t('čerpė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'panels': return t('plokštė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'seam': case 'corrugated': return t('žingsnis {w} cm', { w: cm(P.w) });
        default: break;
      }
    }
    if (p.realSizeMM) return t('tekstūra {w}×{h} m', { w: m1(p.realSizeMM[0]), h: m1(p.realSizeMM[1]) });
    return '';
  }
  const licLabel = (p) => (!p ? '' : p.license === 'CC0' ? 'CC0 · ambientCG' : p.license === 'own' ? t('savas raštas') : p.license);
  /** Kortelės duomenys N.MAT objektui: {rec, pbr, size, lic, price (€/vnt), unit, code}. */
  function info(m) {
    const C = M(), rec = C && C.ofLegacy(m.id);
    if (!rec) return { rec: null, size: '', lic: '', price: m.price ? N.unitPrice(m.price, m.mult).t : null, unit: 'm²', code: m.price || null };
    const p = C.pbr(rec.id), pb = rec.build.price && N.Core.PriceBook && N.Core.PriceBook.get(rec.build.price.code);
    return { rec, pbr: p, size: sizeLabel(p), lic: licLabel(p), price: C.pricePerM2(rec.id), unit: (pb && pb.u) || rec.build.unit || 'm²', code: rec.build.price ? rec.build.price.code : null, mult: rec.build.price ? rec.build.price.mult : 1, shop: rec.shop || null };
  }
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  /** Mygtukų tinklelis (tas pats .sw / .swb išdėstymas ir data-* atributai kaip anksčiau). */
  function html(group, cur, attr, filter, extraAttr) {
    css();
    const list = options(group, filter);
    const selR = attr === 'setwall' && N.App && N.App.sel && N.App.sel.kind === 'room' && N.App.p ? N.App.p.rooms.find((r) => r.id === N.App.sel.id) : null;
    const extra = (attr === 'setwall' || attr === 'setceil' ? paintBlock(attr, cur) : '') + (attr === 'setfloor' || attr === 'settile' ? jointBlock(attr, cur) + wetNote(attr) : '') + (FIELD[attr] ? bulkBar(attr) : '') + (selR ? sideList(selR) : '');
    return `<div class="sw mp" data-mp-group="${esc(group)}">${list.map((m) => {
      const I = info(m);
      const price = I.price != null ? money(I.price) + '/' + I.unit : '';
      const S = I.shop, dec = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
      const shopTip = S ? [t('Parduotuvėje: {p} €/{u}', { p: dec(S.price), u: S.unit }) + (S.loyalty ? ' (' + t('lojalumo {p} €', { p: dec(S.loyalty) }) + ')' : ''),
        S.pack && S.pack.m2 ? t('Pakuotė: {m} m²', { m: dec(S.pack.m2) }) + (S.pack.unit === 'l' ? ' (' + dec(S.pack.qty) + ' l)' : '') : '', t('Šaltinis: {s}, {d}', { s: S.source, d: S.date }) + (S.assumption ? ' – ' + t('prielaida – tikslinama') : '')].filter(Boolean) : [];
      const tip = [t(m.name), m.src ? t('Šaltinis: {s} ({c}), {d}; gaminys {p} €/m² (be įrengimo; prielaida – tikslinama)', { s: m.src.shop, c: m.src.country, d: m.src.date, p: String(m.src.eur).replace('.', ',') }) : '', I.size, I.code ? `${price} (${I.code}${I.mult && I.mult !== 1 ? ' × ' + String(I.mult).replace('.', ',') : ''})` : '', ...shopTip, I.lic ? t('Licencija: {l}', { l: I.rec && I.rec.source ? I.rec.source.license + ' – ' + I.rec.source.name : I.lic }) : ''].filter(Boolean).join('\n');
      const shopLine = S ? `<small class="mp-i mp-src">${esc(S.source.split('/')[0] + (S.pack && S.pack.m2 ? ' · ' + t('pak. {m} m²', { m: dec(S.pack.m2) }) : ''))}</small>` : '';
      return `<button class="swb mp-b${String(cur).replace(/\^[0-9a-f]{6}$/, '') === m.id ? ' on' : ''}" data-${attr}="${esc(m.id)}"${extraAttr ? extraAttr(m) : ''} title="${esc(tip)}" data-mp-id="${esc(I.rec ? I.rec.id : '')}"><canvas data-sw="${esc(m.id)}" width="80" height="44"></canvas>${esc(m.short)}` +
        `<em style="font-style:normal;color:var(--mut)">${esc(price)}</em>${S ? (N.UI ? N.UI.badge('shop', null, 'mp-shop') : `<span class="mp-shop">${esc(t('parduotuvė'))}</span>`) : ''}${N.UI && I.price == null ? N.UI.badge('noprice') : ''}${I.size || I.lic ? `<small class="mp-i">${esc([I.size, I.lic].filter(Boolean).join(' · '))}</small>` : ''}${shopLine}</button>`;
    }).join('')}</div>${extra}`;
  }
  let cssDone = false;
  function css() {
    if (cssDone || typeof document === 'undefined') return;
    cssDone = true;
    const s = document.createElement('style');
    s.textContent = '.mp .mp-i{display:block;font-size:10px;line-height:1.25;color:var(--mut)}.mp .swb{min-height:96px}' +
      '.mp-pal .col,.mp-rec .col{width:22px;height:22px}.mp-hexrow{margin-top:6px;gap:6px}.mp-hex{width:96px;font:inherit;padding:3px 6px}.mp-note{font-size:10.5px}' +
      '.mp-confirm{margin-top:6px;padding:8px;border:1px solid var(--acc);border-radius:8px}.mp-confirm p{margin:0 0 6px}.mp-bulk{margin-top:6px;flex-wrap:wrap;gap:6px}' +
      '.mp .mp-shop{align-self:flex-start}'; // tik išdėstymas – spalva ir forma iš bendro ženkliuko N.UI.badge (.bdg-shop, ui-kit.js)
    document.head.appendChild(s);
  }
  /** Suskleidžiamas parinkiklis (kaip Modulio C „Viršutinių aukštų fasadas“): <details> numatytai uždarytas, santraukoje – dabartinis
      pasirinkimas (pavadinimas, €/m²). Atvėrimo būsena prisimenama perpiešiant skydelį (open[key]). */
  const open = {};
  function details(key, title, group, cur, attr, filter, extraAttr) {
    const m = N.MAT && N.MAT[cur], I = m ? info(m) : null;
    const curTxt = m ? m.short + (I && I.price != null ? ' · ' + money(I.price) + '/' + I.unit : '') : '–';
    return `<details id="mp-${esc(key)}" class="mp-d"${open[key] ? ' open' : ''} ontoggle="N.MatPicker.open['${esc(key)}'] = this.open" style="margin-top:14px">` +
      `<summary><b>${esc(t(title))}</b>: ${esc(curTxt)}</summary>${html(group, cur, attr, filter, extraAttr)}</details>`;
  }
  /* ================= Atspalviai: dažų paletė (~60 spalvų), savas HEX, naudotos neseniai ================= */
  // Atspalvis = „<N.MAT id>~rrggbb“: N.MAT kopija su kita spalva (kaina, kodas, tekstūra – bazės), N.Core.materials.tintId.
  const FIELD = { setfloor: 'floor', setwall: 'wall', setceil: 'ceil', settile: 'tile' };
  const roomDefault = (r, f) => (f === 'ceil' ? 'ceil-gk-white' : f === 'tile' ? 'tile-white-big' : (N.ROOM_TYPES[r.type] || {})[f]);
  const curOf = (r, f) => (f === 'tile' ? (r.tile && r.tile.mat) || roomDefault(r, f) : r[f] || roomDefault(r, f));
  const setOf = (r, f, id) => { if (f === 'tile') r.tile = Object.assign({ h: r.type === 'bath' ? 'full' : 120 }, r.tile || {}, { mat: id }); else r[f] = id; };
  /** Užregistruoja N.MAT atspalvį (jei dar nėra). Grąžina id arba null. */
  function ensureId(id) {
    if (!id || !N.MAT) return null;
    if (N.MAT[id]) return id;
    const jm = /^(.+)\^([0-9a-f]{6})$/.exec(id); // siūlių spalva: „<id>^rrggbb“
    if (jm) {
      const bid = ensureId(jm[1]), b = bid && N.MAT[bid];
      if (!b) return null;
      N.MAT[id] = Object.assign({}, b, { id, joint: '#' + jm[2], name: b.name + ' – ' + t('siūlės') + ' #' + jm[2].toUpperCase(), dyn: true, jointOf: jm[1] });
      return id;
    }
    const C = M(), base = C && C.tintBase(id), b = base && N.MAT[base], hex = String(id).split('~')[1];
    if (!b || !/^[0-9a-f]{6}$/.test(hex || '')) return null;
    const c = C.paintByHex('#' + hex), nm = c ? c.name : '#' + hex.toUpperCase();
    N.MAT[id] = Object.assign({}, b, { id, color: '#' + hex, name: b.name + ' – ' + nm + (c ? ' (' + c.ref + ')' : ''), short: nm, code: c ? c.ref : '#' + hex.toUpperCase(), dyn: true, tintOf: base, paint: false });
    return id;
  }
  /** Projekto atspalviai → N.MAT (kviečiama įkeliant projektą ir atšaukiant). */
  function ensure(p) {
    if (!p || !p.rooms) return 0;
    let n = 0;
    for (const r of p.rooms) for (const v of [r.floor, r.wall, r.ceil, r.accent, r.tile && r.tile.mat].concat(r.sideMat ? Object.values(r.sideMat) : [])) if (v && /[~^][0-9a-f]{6}$/.test(v) && !N.MAT[v] && ensureId(v)) n++;
    return n;
  }
  /* ================= APDAILOS PILNUMAS =================
     Techninės patalpos, sandėliukai ir garažai – ne plikas betonas, o epoksidas (GRI-17, kaip stiliaus „techninė“ grindys); tuštuma / pastogė (neįrengta) lieka betono. */
  // (techninių patalpų / sandėliukų / garažų numatytosios grindys 'fl-epoxy-grey' nustatytos šaltinyje: catalog.js, styles.js, templates.js)
  /** Apdailos pilnumo patikra: kiekvienam vidaus kambariui – grindys, sienos (dažai / plytelės), lubos, grindjuostės: medžiaga yra ir yra sąmatos eilutė.
      Grąžina [{room, name, type, gaps: ['grindų eilutė', …]}] – tuščias sąrašas = pilna. */
  N.Apdaila = N.Apdaila || {};
  N.Apdaila.completeness = (p) => {
    const D = N.Core.derive(p), lines = (D.takeoff && D.takeoff.lines) || [], out = [], TR = N.Apdaila.trims;
    for (const r of p.rooms || []) {
      if ((N.isOutdoor && N.isOutdoor(r)) || (N.isVoid && N.isVoid(r)) || (N.ROOM_TYPES[r.type] || {}).space) continue;
      if (r.finish === 'none') continue; // tyčia be apdailos
      if (N.Core.areas.roomNetArea(p, r) < 0.3) continue; // kambarys kito kambario viduje (sala, sala) – atskirų eilučių neturi
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room, nm = r.name || T.name, gaps = [];
      const mine = lines.filter((l) => String(l.name).endsWith('– ' + nm) || String(l.name).includes('– ' + nm + ' ('));
      const has = (re) => mine.some((l) => re.test(l.code + ' ' + l.name));
      const fm = N.MAT[r.floor || T.floor], wm = N.MAT[r.wall || T.wall];
      if (!fm || fm.price == null || /fl-concrete/.test(fm.id)) gaps.push('grindų danga'); else if (!has(/^(GRI|KAT)/)) gaps.push('grindų eilutė');
      if (!wm && !r.tile) gaps.push('sienų danga');
      if (!has(/SAP-0[1-9]|SAP-1/)) gaps.push('sienų eilutė');
      const openAbove = N.voidOver && N.Core.areas.roomNetArea(p, r) > 0 && N.voidOver(p, r) >= N.Core.areas.roomNetArea(p, r) * 0.9; // dvigubas aukštis / antresolė virš visos patalpos – lubų nėra
      if (!T.garage && !openAbove && !has(/LUB/)) gaps.push('lubų eilutė');
      const tileFloor = fm && (fm.tex === 'tile' || fm.tex === 'marble' || fm.tex === 'stone');
      const skirt = TR && TR.of ? TR.of(r, 'skirting') : null;
      if (!(T.wet && tileFloor) && r.skirting !== 'none' && !skirt) gaps.push('grindjuostė (3D)');
      if (skirt && !has(/GRI-09|KAT-|rindjuost/i)) gaps.push('grindjuostė (sąmata)');
      if (gaps.length) out.push({ room: r.id, name: nm, type: r.type, gaps });
    }
    return out;
  };
  // medinės lubų dailylentės – tik svetainėje, miegamuosiuose, kabinete, pirtyje (ir pastogėje); šlapiose, ūkinėse, praėjimų patalpose – baltos GK (kritika S6)
  const WOOD_OK = new Set(['living', 'dining', 'bedroom', 'kids', 'office', 'sauna', 'kitchen', 'gym', 'cinema']);
  const fixCeil = (p) => { let n = 0; for (const r of (p && p.rooms) || []) { if (r.ceil && /^ceil-wood/.test(r.ceil) && !WOOD_OK.has(r.type) && !(N.isOutdoor && N.isOutdoor(r))) { r.ceil = 'ceil-gk-white'; n++; } } return n; };
  N.Apdaila = N.Apdaila || {}; N.Apdaila.fixCeilings = fixCeil;
  // (N.applyStyle neapvyniojamas – testas materials lygina su paletės keliu; šablonų numatytieji lubų tipai taisomi templates.js)
  /* ---------- „Be apdailos“ būsena (kritika / savininkas: kubo stogo antstatas 33 m² be apdailos): tvarkingas tinkuotas / betoninis paviršius, ne klaida ---------- */
  /** r.finish === 'none': kambarys be apdailos – 3D tvarkingas tinkuotas / betoninis paviršius; sąmatoje apdailos darbų (danga, dažai, lubos, grindjuostė) nėra, grindų pagrindas (GRI-01) ir tinkas (SAP-01) – yra, plotas įskaičiuojamas. */
  N.Apdaila = N.Apdaila || {};
  N.Apdaila.isUnfinished = (r) => !!(r && r.finish === 'none');
  N.Apdaila.unfinished = (r) => { if (!r) return r; r.finish = 'none'; r.floor = 'fl-raw-screed'; r.wall = 'wall-raw-plaster'; r.ceil = 'ceil-raw-plaster'; r.tile = null; r.skirting = 'none'; r.cornice = 'none'; delete r.accent; delete r.sideMat; return r; };
  N.Apdaila.finished = (r, dflt) => { if (r && r.finish === 'none') { delete r.finish; const T = N.ROOM_TYPES[r.type] || {}; r.floor = (dflt && dflt.floor) || T.floor; r.wall = (dflt && dflt.wall) || T.wall; r.ceil = (dflt && dflt.ceil) || 'ceil-gk-white'; delete r.tile; delete r.skirting; delete r.cornice; } return r; };
  /** Konsolės (kabančio kubo) apačios medžiaga – kaip fasadas (tinkas / termomediena): N.MAT id → matOf(id) (parts3d/b-build.js ~577 vietoj matOf('raw-slab') kai li > 0 ir apačioje nėra kambario). */
  N.Apdaila.consoleUnder = (p) => { const e = (p && p.exterior) || {}, id = e.facade; return id && N.MAT[id] && N.MAT[id].group === 'facade' ? id : 'fac-plaster-white'; };
  /* ---------- Kambario apdailos rinkinys – vienu paspaudimu VISAM kambariui (savininkas 2026-12-24: „apdailos pasirinkimai turi pavykti“) ----------
     N.Apdaila.roomSets – rinkiniai; roomSet(p, roomId, setId, scope='room') uždeda sienas, grindis, lubas, šlapioms – sienų plyteles, grindjuostę ir karnizą,
     nuima akcentinę / atskirų sienų medžiagą ir būseną „be apdailos“ (angokraščiai 3D imami iš kambario sienos medžiagos). roomSetQuote – tas pats be pakeitimų (sąmatos skirtumas). */
  const SETS = {
    klasikinis: { name: 'Klasikinis', dry: { floor: 'fl-oak-natural', wall: 'paint-warm-white', ceil: 'ceil-gk-white' }, hall: { floor: 'fl-tile-light', wall: 'paint-warm-white' }, wet: { floor: 'fl-tile-grey', tile: 'tile-white-big', wall: 'paint-white' } },
    sviesus: { name: 'Šviesus', dry: { floor: 'fl-oak-white', wall: 'paint-white', ceil: 'ceil-gk-white' }, hall: { floor: 'fl-tile-light', wall: 'paint-white' }, wet: { floor: 'fl-tile-light', tile: 'tile-white-big', wall: 'paint-white' } },
    modernus: { name: 'Modernus pilkas', dry: { floor: 'fl-ash-grey', wall: 'paint-light-grey', ceil: 'ceil-gk-white' }, hall: { floor: 'fl-tile-grey', wall: 'paint-light-grey' }, wet: { floor: 'fl-tile-grey', tile: 'tile-grey-big', wall: 'paint-light-grey' } },
    siltas: { name: 'Šiltas', dry: { floor: 'fl-herring-oak', wall: 'paint-sand', ceil: 'ceil-gk-warm' }, hall: { floor: 'fl-tile-beige', wall: 'paint-sand' }, wet: { floor: 'fl-tile-beige', tile: 'tile-white-big', wall: 'paint-warm-white' } },
  };
  const HALLISH = new Set(['hall', 'corridor', 'kitchen', 'tech', 'storage', 'utility', 'laundry', 'garage', 'boiler']);
  const pick = (id, alt) => (N.MAT[id] ? id : alt);
  /** Rinkinio laukai konkrečiam kambariui (pagal tipą: sausas / praėjimų-ūkinis / šlapias). */
  function setFields(r, id) {
    const S = SETS[id], T = N.ROOM_TYPES[r.type] || {};
    if (!S) return null;
    if (r.type === 'sauna') return { wall: pick('wood-panel-oak', null), floor: pick('fl-tile-dark', null), ceil: pick('ceil-wood-light', 'ceil-gk-white'), tile: null, sauna: true }; // pirtis: mediniai sienos ir lubos, be plytelių
    const k = T.wet ? S.wet : HALLISH.has(r.type) ? Object.assign({}, S.dry, S.hall) : S.dry, o = { wall: pick(k.wall, null), floor: pick(k.floor, null), ceil: pick(S.dry.ceil, 'ceil-gk-white') }; // viena lubų spalva visame name (kritika #10)
    if (r.type === 'tech' || r.type === 'garage') { o.floor = r.floor && !/raw-screed/.test(r.floor) ? r.floor : o.floor; }
    if (T.wet) { const h = r.type === 'wc' || r.type === 'utility' ? 120 : 'full'; o.tile = { mat: pick(k.tile, 'tile-white-big'), h: r.tile && r.tile.h != null ? r.tile.h : h }; }
    return o;
  }
  function applySet(r, id) {
    const o = setFields(r, id); if (!o) return false;
    delete r.finish; delete r.accent; delete r.sideMat;
    if (o.wall) r.wall = o.wall; if (o.floor) r.floor = o.floor; r.ceil = o.ceil;
    if (o.tile) r.tile = o.tile; else if (r.tile && (o.sauna || !(N.ROOM_TYPES[r.type] || {}).wet)) r.tile = null; // prieškambaris / miegamasis / pirtis – dažytos (mediena) sienos, ne vonios plytelės
    if (r.skirting === 'none' && !((N.ROOM_TYPES[r.type] || {}).wet)) delete r.skirting;
    return true;
  }
  N.Apdaila = N.Apdaila || {};
  /** Būtini įrenginiai šlapioms patalpoms, virtuvei ir pirčiai (unitazas, praustuvas, dušas / vonia, virtuvės baldai, pirties gultai ir krosnelė): esamas „apstatymas“ (autofurnish.js, mode 'add' – esamų daiktų nekartoja). */
  const FIXT_TYPES = new Set(['bath', 'wc', 'kitchen', 'sauna', 'laundry']);
  N.Apdaila.fixtures = (p, rooms) => { const out = []; if (!N.furnishRoom || !N.canFurnish) return out; (rooms || p.rooms).forEach((r) => { if (!FIXT_TYPES.has(r.type) || !N.canFurnish(r)) return; try {
      const o = N.furnishRoom(p, r, { mode: 'add', decor: false }); (o.added || []).forEach((it) => out.push(r.id + ':' + it.cat));
      if (r.type === 'sauna' && !p.items.some((it) => it.cat === 'sauna-bench' && it.level === r.level && N.G.inPoly([it.x, it.y], r.pts))) { // siaura pirtis (< 2 m): standartiniai 200 cm gultai netelpa – siauresni (paties daikto plotis it.w)
        const D = N.ITEMS['sauna-bench'], w0 = D.w;
        try { for (const w of [180, 160, 140, 120]) { D.w = w; const o2 = N.furnishRoom(p, r, { mode: 'add', decor: false, lights: false, noCheck: true }); const b = (o2.added || []).find((it) => it.cat === 'sauna-bench'); if (b) { b.w = w; out.push(r.id + ':sauna-bench'); break; } } } finally { D.w = w0; }
      }
    } catch (e) { console.error('Įrenginiai', r.type, e); } }); return out; };
  N.Apdaila.roomSets = Object.keys(SETS).map((k) => ({ id: k, name: SETS[k].name }));
  N.Apdaila.roomSetFields = (r, id) => setFields(r, id);
  const rsRooms = (p, roomId, scope) => { const r0 = p.rooms.find((r) => r.id === roomId); if (!r0 || (N.isOutdoor && N.isOutdoor(r0))) return []; const L = scope === 'all' ? indoor(p) : scope === 'type' ? indoor(p).filter((r) => r.type === r0.type) : [r0]; return L; };
  N.Apdaila.roomSetQuote = (p, roomId, id, scope) => {
    if (!SETS[id]) return { ok: false, reason: 'Nežinomas rinkinys „' + id + '“' };
    const L = rsRooms(p, roomId, scope || 'room'); if (!L.length) return { ok: false, reason: 'Kambarys nerastas arba lauko zona' };
    const q = N.clone(p); q._rev = (p._rev || 0) + 500000 + Math.floor(Math.random() * 1e6);
    const ids = new Set(L.map((r) => r.id)); q.rooms.forEach((r) => { if (ids.has(r.id)) applySet(r, id); });
    const before = totalOf(p), after = totalOf(q);
    return { ok: true, rooms: L.map((r) => r.id), names: L.map((r) => r.name), delta: Math.round((after - before) * 100) / 100, before, after };
  };
  N.Apdaila.roomSet = (p, roomId, id, scope) => {
    const qt = N.Apdaila.roomSetQuote(p, roomId, id, scope); if (!qt.ok) return qt;
    const ids = new Set(qt.rooms); p.rooms.forEach((r) => { if (ids.has(r.id)) applySet(r, id); });
    qt.fixtures = N.Apdaila.fixtures(p, p.rooms.filter((r) => ids.has(r.id)));
    if (p._rev != null) p._rev++;
    return qt;
  };
  /** Skydelio blokas „Apdailos rinkinys“ – mygtukai uždeda VISĄ kambario apdailą vienu veiksmu (vienas atšaukimo žingsnis). */
  N.Apdaila.roomSetHtml = (r) => {
    if (!r || (N.isOutdoor && N.isOutdoor(r))) return '';
    return `<div><h2>${t('Apdailos rinkinys')}</h2><p class="note">${t('Vienu paspaudimu: sienos, grindys, lubos, plytelės, grindjuostė ir angokraščiai.')}</p><div class="chips">` + N.Apdaila.roomSets.map((x) => `<button class="chip" data-mproomset="${x.id}">${t(x.name)}</button>`).join('') + '</div></div>';
  };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-mproomset]'), A = N.App;
    if (!b || !A || !A.p || A.locked) return;
    const sel = A.sel, r0 = sel && sel.kind === 'room' && A.p.rooms.find((r) => r.id === sel.id); if (!r0) return;
    const res = N.Apdaila.roomSet(A.p, r0.id, b.dataset.mproomset, 'room');
    if (res.ok && A.toast) A.toast(t('Apdaila pritaikyta visam kambariui. Atšaukti – Ctrl+Z.'));
    if (res.ok) A.commit();
  });
  // rinkinio blokas kambario apdailos skydelyje (App.finishBlock – P; apgaubiama čia, kad nereikėtų liesti app.js)
  (function hook(n) { const A = N.App; if (A && typeof A.finishBlock === 'function') { if (!A.finishBlock._mpSet) { const base = A.finishBlock; A.finishBlock = function (r, compact) { const h = base.call(this, r, compact); return compact ? h : N.Apdaila.roomSetHtml(r) + h; }; A.finishBlock._mpSet = true; } return; } if (n < 200) setTimeout(() => hook(n + 1), 100); })(0);
  /** Sausų patalpų (prieškambaris, koridorius, miegamasis, svetainė ir pan.) sienų plytelės – klaida (kopijuotojas dažnai uždeda vonios plytelių ir prieškambariui, kritika #6): nuimamos, sienos lieka dažytos. Virtuvė (prijuostė) ir šlapios patalpos – neliečiamos. */
  const DRY_TILE_OK = new Set(['kitchen', 'sauna', 'garage', 'tech', 'storage', 'utility', 'laundry', 'boiler']);
  N.Apdaila.fixDryTiles = (p) => { let n = 0; for (const r of (p && p.rooms) || []) { if (!r.tile || (N.isOutdoor && N.isOutdoor(r))) continue; const T = N.ROOM_TYPES[r.type] || {}; if (T.wet || DRY_TILE_OK.has(r.type)) continue; r.tile = null; n++; } if (n && p._rev != null) p._rev++; return n; };
  // „Apstatyti visą namą“ prieš tai sutvarko sausų patalpų plyteles (furnishHouse – autofurnish.js; apgaubiama čia)
  (function hookFH(n) { if (N.furnishHouse && !N.furnishHouse._mpFix) { const base = N.furnishHouse; N.furnishHouse = function (p, o) { try { N.Apdaila.fixDryTiles(p); } catch (e) { console.error(e); } return base.call(this, p, o); }; N.furnishHouse._mpFix = true; return; } if (n < 200) setTimeout(() => hookFH(n + 1), 100); })(0);
  // atspalviai nerodomi kaip atskiri katalogo variantai (N.matsOf – visiems sąrašams), tik kaip pasirinkta reikšmė
  // techninės medžiagos (tech: true – senieji epoksidai tik techninėms patalpoms; naujus žr. FABLE epoksidus) pasirinkimo sąraše nerodomos, bet N.MAT lieka (stiliai, projektai, sąmata)
  ['fl-epoxy-grey', 'fl-epoxy-beige'].forEach((id) => { if (N.MAT && N.MAT[id]) N.MAT[id].tech = true; });
  if (N.matsOf && !N.matsOf._mp) { const base = N.matsOf; N.matsOf = (g) => base(g).filter((m) => !m.dyn && !m.tech); N.matsOf._mp = true; }
  const RECENT_KEY = 'nk-paint-recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((h) => /^#[0-9a-f]{6}$/.test(h)).slice(0, 8); } catch (e) { return []; } };
  const pushRecent = (hex) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([hex].concat(recent().filter((h) => h !== hex)).slice(0, 8))); } catch (e) { /* localStorage gali būti išjungtas – neseniai naudotos spalvos tik šioje sesijoje */ } };
  /** Dažų spalvos pasirinkimas lizdui (sienos / lubos): paletė, savas HEX, naudotos neseniai. Medžiaga ir kaina nesikeičia. */
  /** Siūlių (glaisto) spalva plytelėms: id „<plytelė>^rrggbb“ – ta pati plytelė ir kaina, kita siūlių spalva (3D – a-pbr.js, skenuotas rinkinys išjungiamas). */
  const GROUTS = [['#f2f1ec', 'Balta'], ['#d9d7d0', 'Šviesiai pilka'], ['#a9a8a3', 'Pilka'], ['#6d6e70', 'Tamsiai pilka'], ['#2d2e30', 'Antracitas'], ['#c8b79c', 'Smėlio'], ['#8a6a4f', 'Ruda'], ['#1b1b1c', 'Juoda']];
  const isTileMat = (m) => m && (m.tex === 'tile' || m.tex === 'marble' || (m.group === 'tile' && m.tex === 'brick')) && !m.fable;
  function jointBlock(attr, cur) {
    const m = N.MAT[cur];
    if (!isTileMat(m)) return '';
    const curHex = (m.joint || '').toLowerCase();
    const dot = (hex, title) => `<button class="col mp-pc${curHex === hex ? ' on' : ''}" style="background:${hex}" title="${esc(title)}" data-mpjoint="${attr}|${hex}"></button>`;
    return `<div class="mp-paint" data-mp-joint="${attr}"><p class="mu" style="margin-top:10px">${esc(t('Siūlių spalva (plytelė ir kaina nesikeičia):'))}</p><div class="cols mp-pal">${GROUTS.map(([h, n]) => dot(h, t(n))).join('')}<button class="btn s" data-mpjoint="${attr}|auto" title="${esc(t('Pagal plytelę'))}">${esc(t('Pagal plytelę'))}</button></div></div>`;
  }
  const jointId = (id, hex) => { const b = String(id).replace(/\^[0-9a-f]{6}$/, ''); return hex ? b + '^' + hex.replace('#', '').toLowerCase() : b; };
  /** Šlapios patalpos pastaba: hidroizoliacija įskaičiuota atskira sąmatos eilute (core/takeoff.js VON-06: grindų plotas + 30 cm sienų apačioje). */
  function wetNote(attr) {
    const A = N.App, r = A && A.sel && A.sel.kind === 'room' && A.p && A.p.rooms.find((x) => x.id === A.sel.id);
    if (!r || !(attr === 'setfloor' || attr === 'settile') || !((N.ROOM_TYPES[r.type] || {}).wet)) return '';
    let u = null; try { u = N.Core.PriceBook.unit('VON-06', 1); } catch (e) { /* be kainos */ }
    return `<p class="mu mp-note">${esc(t('Šlapia patalpa: hidroizoliacija (grindys ir 30 cm sienų apačioje) įskaičiuota atskira sąmatos eilute') + (u && u.t != null ? ' – ' + money(u.t) + '/m²' : '') + ' (' + t('prielaida – tikslinama') + ').')}</p>`;
  }
  function paintBlock(attr, cur) {
    const C = M();
    if (!C || !C.paints().length) return '';
    const curHex = ((N.MAT[cur] && N.MAT[cur].color) || '').toLowerCase();
    const dot = (hex, title) => `<button class="col mp-pc${curHex === hex ? ' on' : ''}" style="background:${hex}" title="${esc(title)}" data-mppaint="${attr}|${hex}"></button>`;
    const R = recent();
    let h = `<div class="mp-paint" data-mp-paint="${attr}"><p class="mu" style="margin-top:10px">${esc(t('Spalva (medžiaga ir kaina nesikeičia):'))}</p>`;
    h += `<div class="cols mp-pal">${C.paints().map((c) => dot(c.hex, c.name + ' · ' + c.ref + ' (' + t('apytiksliai') + ')')).join('')}</div>`;
    if (R.length) h += `<p class="mu" style="margin-top:6px">${esc(t('Naudotos neseniai:'))}</p><div class="cols mp-rec">${R.map((x) => { const c = C.paintByHex(x); return dot(x, c ? c.name : x.toUpperCase()); }).join('')}</div>`;
    const own = curHex && !C.paintByHex(curHex) && N.MAT[cur] && N.MAT[cur].dyn ? curHex.toUpperCase() : '';
    h += `<div class="row mp-hexrow"><input class="mp-hex" data-mphexin="${attr}" maxlength="7" placeholder="#RRGGBB" aria-label="${esc(t('Sava spalva HEX'))}" value="${esc(own)}"><button class="btn sm" data-mphex="${attr}">${esc(t('Taikyti spalvą'))}</button></div>`;
    h += `<p class="mu mp-note">${esc(t('NCS / RAL atitikmenys apytiksliai – prielaida, tikslinama.'))}</p></div>`;
    return h;
  }
  /* ================= Taikyti visiems kambariams / to paties tipo / šlapioms – vienas atšaukimo žingsnis ================= */
  const indoor = (p) => p.rooms.filter((r) => !(N.isOutdoor && N.isOutdoor(r)));
  const wetOf = (r) => !!(N.ROOM_TYPES[r.type] || {}).wet;
  /** Kambariai pagal apimtį: all – visi vidaus, type – to paties tipo, wet – šlapios patalpos. Plytelės – tik šlapioms. */
  function scopeRooms(p, r0, f, scope) {
    let L = indoor(p).filter((r) => r.id !== r0.id);
    if (f === 'tile') L = L.filter(wetOf);
    if (f !== 'floor') L = L.filter((r) => r.type !== 'sauna');
    if (scope === 'type') L = L.filter((r) => r.type === r0.type);
    if (scope === 'wet') L = L.filter(wetOf);
    return L;
  }
  const totalOf = (q) => { try { return N.Core && N.Core.derive ? N.Core.derive(q).cost.total : N.estimate(q).total; } catch (e) { return N.estimate(q).total; } };
  /** Sąmatos pokytis prieš patvirtinant: klonas su pritaikyta medžiaga (D = N.Core.derive). */
  function preview(p, r0, f, scope, id) {
    const L = scopeRooms(p, r0, f, scope).filter((r) => curOf(r, f) !== id);
    const q = N.clone(p);
    q._rev = (p._rev || 0) + 500000 + Math.floor(Math.random() * 1e6);
    const ids = new Set(L.map((r) => r.id));
    q.rooms.forEach((r) => { if (ids.has(r.id)) setOf(r, f, id); });
    return { rooms: L.map((r) => r.id), names: L.map((r) => r.name), delta: L.length ? totalOf(q) - totalOf(p) : 0 };
  }
  /* ================= Gryna apdailos taikymo API (be DOM): N.Apdaila.finish – paruošta prijungti prie P daikto skydelio =================
     slot: floor | wall | ceil | tile (kambario laukai r.floor / r.wall / r.ceil / r.tile.mat); scope: room (tik šis kambarys) | type (to paties tipo) |
     wet (šlapios patalpos) | all (visi vidaus kambariai). Plytelės – tik šlapioms patalpoms, sienos / lubos – be pirties (kaip scopeRooms).
     scopeOf(p, roomId, slot, scope) → [kambariai]; quote(...) → { ok, rooms, names, delta (€ sąmatoje), before, after } projekto nekeičia;
     apply(...) → keičia p ir grąžina tą patį (+ p._rev++); skydelis kviečia N.App.commit() = vienas atšaukimo žingsnis.
     applySide(p, roomId, sideIdx, matId|null) – viena siena (akcentinė, r.sideMat); sideQuote – jos kaina. Mat id gali būti atspalvis „id~rrggbb“. */
  const SLOT = { floor: 'floor', wall: 'wall', ceil: 'ceil', tile: 'tile' };
  function scopeOf(p, r0, f, scope) {
    if (!r0 || (N.isOutdoor && N.isOutdoor(r0))) return [];
    if (scope === 'room') return [r0];
    // pats pasirinktas kambarys įeina tik jei patenka į apimtį (plytelės / „wet“ – tik šlapios; sienos ir lubos – ne pirtis)
    const self = (f === 'tile' || scope === 'wet' ? wetOf(r0) : true) && (f === 'floor' || r0.type !== 'sauna');
    return (self ? [r0] : []).concat(scopeRooms(p, r0, f, scope));
  }
  function finishArgs(p, roomId, slot, scope, id) {
    const f = SLOT[slot], r0 = p && p.rooms && p.rooms.find((r) => r.id === roomId);
    if (!f) return { ok: false, reason: 'Nežinomas lizdas „' + slot + '“ (floor | wall | ceil | tile)' };
    if (!r0) return { ok: false, reason: 'Kambarys nerastas' };
    if (N.isOutdoor && N.isOutdoor(r0)) return { ok: false, reason: 'Lauko zonai vidaus apdaila netaikoma' };
    if (!['room', 'type', 'wet', 'all'].includes(scope)) return { ok: false, reason: 'Nežinoma apimtis „' + scope + '“ (room | type | wet | all)' };
    if (id && !N.MAT[id] && !ensureId(id)) return { ok: false, reason: 'Nežinoma medžiaga „' + id + '“' };
    if (f === 'tile' && scope === 'room' && !wetOf(r0)) return { ok: false, reason: 'Sienų plytelės taikomos šlapioms patalpoms' };
    return { ok: true, f, r0 };
  }
  function finishQuote(p, roomId, slot, scope, id) {
    const a = finishArgs(p, roomId, slot, scope, id);
    if (!a.ok) return a;
    const L = scopeOf(p, a.r0, a.f, scope).filter((r) => curOf(r, a.f) !== id);
    if (!L.length) return { ok: true, rooms: [], names: [], delta: 0, before: totalOf(p), after: totalOf(p) };
    const q = N.clone(p);
    q._rev = (p._rev || 0) + 500000 + Math.floor(Math.random() * 1e6);
    const ids = new Set(L.map((r) => r.id));
    q.rooms.forEach((r) => { if (ids.has(r.id)) setOf(r, a.f, id); });
    const before = totalOf(p), after = totalOf(q);
    return { ok: true, rooms: L.map((r) => r.id), names: L.map((r) => r.name), delta: Math.round((after - before) * 100) / 100, before, after };
  }
  function finishApply(p, roomId, slot, scope, id) {
    const a = finishArgs(p, roomId, slot, scope, id);
    if (!a.ok) return a;
    const r = finishQuote(p, roomId, slot, scope, id);
    if (!r.ok || !r.rooms.length) return r;
    const ids = new Set(r.rooms);
    p.rooms.forEach((x) => { if (ids.has(x.id)) setOf(x, a.f, id); });
    if (p._rev != null) p._rev++;
    return r;
  }
  function sideArgs(p, roomId, i, id) {
    const r = p && p.rooms && p.rooms.find((x) => x.id === roomId);
    if (!r) return { ok: false, reason: 'Kambarys nerastas' };
    if (N.isOutdoor && N.isOutdoor(r)) return { ok: false, reason: 'Lauko zonai vidaus apdaila netaikoma' };
    if (!(i >= 0 && i < r.pts.length)) return { ok: false, reason: 'Nėra sienos nr. ' + i };
    if (id && id !== '-' && !N.MAT[id] && !ensureId(id)) return { ok: false, reason: 'Nežinoma medžiaga „' + id + '“' };
    return { ok: true, r };
  }
  function sideQuote(p, roomId, i, id) {
    const a = sideArgs(p, roomId, i, id);
    if (!a.ok) return a;
    const q = N.clone(p);
    q._rev = (p._rev || 0) + 500000 + Math.floor(Math.random() * 1e6);
    setSide({ p: q }, roomId, i, id);
    const before = totalOf(p), after = totalOf(q);
    return { ok: true, rooms: [roomId], side: i, delta: Math.round((after - before) * 100) / 100, before, after };
  }
  function sideApply(p, roomId, i, id) {
    const a = sideArgs(p, roomId, i, id);
    if (!a.ok) return a;
    const r = sideQuote(p, roomId, i, id);
    setSide({ p }, roomId, i, id);
    if (p._rev != null) p._rev++;
    return r;
  }
  N.Apdaila = N.Apdaila || {};
  N.Apdaila.finish = { slots: Object.keys(SLOT), scopes: ['room', 'type', 'wet', 'all'], scopeOf: (p, roomId, slot, scope) => scopeOf(p, p.rooms.find((r) => r.id === roomId), SLOT[slot], scope), quote: finishQuote, apply: finishApply, sideQuote, applySide: sideApply };

  let pending = null;
  function bulkBar(attr) {
    const A = N.App, sel = A && A.sel, f = FIELD[attr];
    if (!f || !sel || sel.kind !== 'room' || !A.p) return '';
    const p = A.p, r0 = p.rooms.find((r) => r.id === sel.id);
    if (!r0 || (N.isOutdoor && N.isOutdoor(r0))) return '';
    const T = N.ROOM_TYPES[r0.type] || {};
    const sc = [['all', t('Visiems kambariams')], ['type', t('Visiems „{t}“', { t: T.name || r0.type })]].concat(f !== 'ceil' ? [['wet', t('Visoms šlapioms patalpoms')]] : []);
    const btn = sc.map(([k, label]) => { const n = scopeRooms(p, r0, f, k).length; return n ? `<button class="btn sm" data-mpbulk="${attr}|${k}">${esc(label)} (${n})</button>` : ''; }).join('');
    let h = btn ? `<div class="row mp-bulk" data-mp-bulk="${attr}">${btn}</div>` : '';
    if (pending && pending.attr === attr && pending.room === r0.id) {
      const m = N.MAT[pending.id], d = pending.delta;
      const n = pending.rooms.length, F = ['Pritaikyti „{m}“ {n} patalpai?', 'Pritaikyti „{m}“ {n} patalpoms?', 'Pritaikyti „{m}“ {n} patalpų?'];
      const q = N.tp ? N.tp(n, F, { m: m ? m.short || m.name : pending.id, n }) : t(F[1], { m: m ? m.short || m.name : pending.id, n });
      h += `<div class="mp-confirm" data-mp-confirm="${attr}"><p>${esc(q)} <b class="mp-delta">${esc(t('Sąmatos pokytis: {d}', { d: (d > 0.5 ? '+' : d < -0.5 ? '−' : '±') + money(Math.abs(d)) }))}</b></p>` +
        `<div class="row"><button class="btn sm pri" data-mpbulkok="1">${esc(t('Taikyti'))}</button><button class="btn sm" data-mpbulkno="1">${esc(t('Atšaukti'))}</button></div></div>`;
    }
    return h;
  }
  /** Spustelėjimai (savi data-mp* atributai; app.js jų neliečia). Kiekvienas pakeitimas – vienas N.App.commit() = vienas atšaukimo žingsnis. */
  function onClick(e) {
    const A = N.App, b = e.target && e.target.closest && e.target.closest('[data-mppaint],[data-mphex],[data-mpbulk],[data-mpbulkok],[data-mpbulkno],[data-mpjoint]');
    if (!A || !b || !A.p) return;
    const sel = A.sel, r0 = sel && sel.kind === 'room' && A.p.rooms.find((r) => r.id === sel.id);
    const d = b.dataset;
    if (d.mpbulkno) { pending = null; return A.renderPanel(); }
    if (d.mpbulkok) {
      if (!pending || !r0) return;
      const f = FIELD[pending.attr], ids = new Set(pending.rooms), n = pending.rooms.length;
      A.p.rooms.forEach((r) => { if (ids.has(r.id)) setOf(r, f, pending.id); });
      pending = null;
      const F = ['Pritaikyta {n} patalpai. Atšaukti – Ctrl+Z.', 'Pritaikyta {n} patalpoms. Atšaukti – Ctrl+Z.', 'Pritaikyta {n} patalpų. Atšaukti – Ctrl+Z.'];
      if (A.toast) A.toast(N.tp ? N.tp(n, F, { n }) : t(F[1], { n }));
      return A.commit();
    }
    if (!r0 || A.locked) return;
    if (d.mpbulk) {
      const [attr, scope] = d.mpbulk.split('|'), f = FIELD[attr], id = curOf(r0, f);
      pending = Object.assign({ attr, scope, id, room: r0.id }, preview(A.p, r0, f, scope, id));
      return A.renderPanel();
    }
    if (d.mpjoint) { // siūlių spalva
      const [jattr, jhex] = d.mpjoint.split('|'), jf = FIELD[jattr];
      if (!jf) return;
      const jid = jointId(curOf(r0, jf), jhex === 'auto' ? '' : jhex);
      if (!ensureId(jid)) return;
      setOf(r0, jf, jid); pending = null;
      return A.commit();
    }
    let attr = null, hex = null;
    if (d.mppaint) [attr, hex] = d.mppaint.split('|');
    else if (d.mphex) {
      attr = d.mphex;
      const inp = b.parentNode && b.parentNode.querySelector('[data-mphexin]'), v = inp ? inp.value.trim() : '';
      hex = /^#?[0-9a-fA-F]{6}$/.test(v) ? '#' + v.replace('#', '').toLowerCase() : null;
      if (!hex) { if (A.toast) A.toast(t('Įveskite spalvą formatu #RRGGBB.')); return; }
    }
    const f = FIELD[attr], C = M();
    if (!f || !hex || !C) return;
    const id = C.tintId(curOf(r0, f), hex);
    if (!id || !ensureId(id)) return;
    setOf(r0, f, id);
    pushRecent(hex);
    pending = null;
    return A.commit();
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', onClick);

  /* ================= Akcentinė siena: viena kambario siena kita medžiaga / spalva (r.sideMat) ================= */
  // r.sideMat = { [kambario kraštinės indeksas]: N.MAT id } (styles.js N.roomSideIdx / N.roomSideMat; 3D – b-build.js, kiekiai – core/takeoff.js:
  // tik tos sienos m², likusios – kambario medžiaga). Pasirenkama: plane spustelėjus sieną (sienos skydelis) arba kambario skydelyje „Viena siena“.
  const sideCur = (r, i) => (r.sideMat && r.sideMat[i]) || r.wall || (N.ROOM_TYPES[r.type] || {}).wall;
  /** Kambario sienos (kraštinės) su plano sienomis: [{i, len, wall}] – wall = N.levelGeom siena, kurią galima pažymėti plane. */
  function roomSides(p, r) {
    const g = N.levelGeom ? N.levelGeom(p, r.level) : null, out = [];
    for (let i = 0; i < r.pts.length; i++) {
      const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], len = N.G.dist(a, b);
      if (len < 30) continue;
      const w = g && g.walls.find((x) => (x.rooms || []).includes(r.id) && N.roomSideIdx(r, x.a, x.b) === i);
      out.push({ i, len, wall: w || null });
    }
    return out;
  }
  /** Kambario skydelyje: „Viena siena“ – sienų mygtukai (pažymi sieną plane → sienos skydelyje medžiaga tik jai). */
  function sideList(r) {
    const A = N.App;
    if (!A || !A.p || !r || (N.isOutdoor && N.isOutdoor(r))) return '';
    const S = roomSides(A.p, r).filter((s) => s.wall);
    if (!S.length) return '';
    return `<div class="mp-sides"><p class="mu" style="margin-top:10px">${esc(t('Akcentinė siena – pasirinkite vieną sieną (arba spustelėkite ją plane):'))}</p><div class="row mp-sidebtns">${S.map((s) => {
      const on = r.sideMat && r.sideMat[s.i], m = on && N.MAT[r.sideMat[s.i]];
      return `<button class="btn sm${on ? ' on' : ''}" data-mpgoside="${esc(r.id)}|${s.i}" title="${esc(m ? m.name : '')}">${esc(t('Siena {n}', { n: s.i + 1 }))} · ${esc(String(Math.round(s.len) / 100).replace('.', ','))} m${m ? ' · ' + esc(m.short || m.name) : ''}</button>`;
    }).join('')}</div></div>`;
  }
  /** Sienos skydelyje (plane pažymėta siena): kiekvienam besiribojančiam kambariui – tos pusės medžiaga ir spalva. Kaina – tik tos sienos m². */
  function sideBlock(app, w) {
    if (!app || !app.p || !w) return '';
    const rooms = (w.rooms || []).map((id) => app.p.rooms.find((r) => r.id === id)).filter((r) => r && !(N.isOutdoor && N.isOutdoor(r)));
    let h = '';
    for (const r of rooms) {
      const i = N.roomSideIdx(r, w.a, w.b);
      if (i < 0) continue;
      const cur = sideCur(r, i), own = !!(r.sideMat && r.sideMat[i]), m = N.MAT[cur];
      const key = esc(r.id) + '|' + i;
      h += `<div class="mp-side" data-mp-side="${key}"><h2 style="margin-top:14px">${esc(t('Akcentinė siena – „{r}“', { r: r.name }))}</h2>` +
        `<p class="mu">${esc(own ? t('Ši siena: {m}. Kitos kambario sienos – {b}.', { m: m ? m.name : cur, b: (N.MAT[r.wall || (N.ROOM_TYPES[r.type] || {}).wall] || {}).name || '' }) : t('Dabar kaip visos kambario sienos: {m}.', { m: m ? m.name : cur }))} ${esc(t('Sąmatoje – tik šios sienos plotas.'))}</p>` +
        (own ? `<div class="row"><button class="btn sm" data-mpsideset="${key}|-">${esc(t('Kaip kitos sienos'))}</button></div>` : '');
      // spalva (atspalvis tos sienos medžiagai, kaina nesikeičia) ir kitos dangos
      const C = M();
      if (C && C.paints().length) {
        const ch = ((m && m.color) || '').toLowerCase();
        h += `<div class="cols mp-pal">${C.paints().map((c) => `<button class="col mp-pc${ch === c.hex ? ' on' : ''}" style="background:${c.hex}" title="${esc(c.name + ' · ' + c.ref + ' (' + t('apytiksliai') + ')')}" data-mpsidepaint="${key}|${c.hex}"></button>`).join('')}</div>`;
      }
      h += html('wall', cur, 'mpsidemat', (x) => !x.paint);
      h += '</div>';
    }
    return h;
  }
  /** Vienos sienos medžiaga: id = null / '-' / sutampa su kambario siena → grąžinama kambario medžiaga. Vienas N.App.commit(). */
  function setSide(A, rid, i, id) {
    const r = A.p.rooms.find((x) => x.id === rid);
    if (!r || i < 0) return false;
    const base = r.wall || (N.ROOM_TYPES[r.type] || {}).wall, sm = Object.assign({}, r.sideMat || {});
    if (!id || id === '-' || id === base) delete sm[i]; else sm[i] = id;
    if (Object.keys(sm).length) r.sideMat = sm; else delete r.sideMat;
    return true;
  }
  function onSideClick(e) {
    const A = N.App, b = e.target && e.target.closest && e.target.closest('[data-mpsidemat],[data-mpsidepaint],[data-mpsideset],[data-mpgoside]');
    if (!A || !b || !A.p || A.locked) return;
    const d = b.dataset;
    if (d.mpgoside) {
      const [rid, si] = d.mpgoside.split('|'), r = A.p.rooms.find((x) => x.id === rid), s = r && roomSides(A.p, r).find((x) => x.i === +si);
      if (s && s.wall) A.select({ kind: 'wall', key: N.wallKey ? N.wallKey(s.wall) : null, wall: s.wall });
      return;
    }
    const box = b.closest('[data-mp-side]');
    let rid, i, id;
    if (d.mpsideset) { const q = d.mpsideset.split('|'); rid = q[0]; i = +q[1]; id = q[2]; }
    else if (box) {
      const q = box.dataset.mpSide.split('|'); rid = q[0]; i = +q[1];
      if (d.mpsidemat) id = d.mpsidemat;
      else if (d.mpsidepaint) { const r = A.p.rooms.find((x) => x.id === rid), C = M(); id = r && C ? C.tintId(sideCur(r, i), d.mpsidepaint.split('|')[2]) : null; if (id && !ensureId(id)) id = null; if (id) pushRecent('#' + id.split('~')[1]); }
    }
    if (rid == null || !(i >= 0) || id == null) return;
    e.stopPropagation();
    if (setSide(A, rid, i, id)) A.commit();
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', onSideClick, true);

  N.MatPicker = { SLOTS, options, info, sizeLabel, html, details, open, paintBlock, jointBlock, jointId, GROUTS, bulkBar, ensure, ensureId, preview, scopeRooms, recent, sideBlock, sideList, roomSides, setSide, get pending() { return pending; } };
})();
