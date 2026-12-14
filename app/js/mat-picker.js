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
    const extra = (attr === 'setwall' || attr === 'setceil' ? paintBlock(attr, cur) : '') + (FIELD[attr] ? bulkBar(attr) : '');
    return `<div class="sw mp" data-mp-group="${esc(group)}">${list.map((m) => {
      const I = info(m);
      const price = I.price != null ? money(I.price) + '/' + I.unit : '';
      const S = I.shop, dec = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
      const shopTip = S ? [t('Parduotuvėje: {p} €/{u}', { p: dec(S.price), u: S.unit }) + (S.loyalty ? ' (' + t('lojalumo {p} €', { p: dec(S.loyalty) }) + ')' : ''),
        S.pack && S.pack.m2 ? t('Pakuotė: {m} m²', { m: dec(S.pack.m2) }) + (S.pack.unit === 'l' ? ' (' + dec(S.pack.qty) + ' l)' : '') : '', t('Šaltinis: {s}, {d}', { s: S.source, d: S.date }) + (S.assumption ? ' – ' + t('prielaida – tikslinama') : '')].filter(Boolean) : [];
      const tip = [m.name, I.size, I.code ? `${price} (${I.code}${I.mult && I.mult !== 1 ? ' × ' + String(I.mult).replace('.', ',') : ''})` : '', ...shopTip, I.lic ? t('Licencija: {l}', { l: I.rec && I.rec.source ? I.rec.source.license + ' – ' + I.rec.source.name : I.lic }) : ''].filter(Boolean).join('\n');
      const shopLine = S ? `<small class="mp-i mp-src">${esc(S.source.split('/')[0] + (S.pack && S.pack.m2 ? ' · ' + t('pak. {m} m²', { m: dec(S.pack.m2) }) : ''))}</small>` : '';
      return `<button class="swb mp-b${cur === m.id ? ' on' : ''}" data-${attr}="${esc(m.id)}"${extraAttr ? extraAttr(m) : ''} title="${esc(tip)}" data-mp-id="${esc(I.rec ? I.rec.id : '')}"><canvas data-sw="${esc(m.id)}" width="80" height="44"></canvas>${esc(m.short)}` +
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
    for (const r of p.rooms) for (const v of [r.floor, r.wall, r.ceil, r.accent, r.tile && r.tile.mat].concat(r.sideMat ? Object.values(r.sideMat) : [])) if (v && /~[0-9a-f]{6}$/.test(v) && !N.MAT[v] && ensureId(v)) n++;
    return n;
  }
  // atspalviai nerodomi kaip atskiri katalogo variantai (N.matsOf – visiems sąrašams), tik kaip pasirinkta reikšmė
  if (N.matsOf && !N.matsOf._mp) { const base = N.matsOf; N.matsOf = (g) => base(g).filter((m) => !m.dyn); N.matsOf._mp = true; }
  const RECENT_KEY = 'nk-paint-recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((h) => /^#[0-9a-f]{6}$/.test(h)).slice(0, 8); } catch (e) { return []; } };
  const pushRecent = (hex) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([hex].concat(recent().filter((h) => h !== hex)).slice(0, 8))); } catch (e) {} };
  /** Dažų spalvos pasirinkimas lizdui (sienos / lubos): paletė, savas HEX, naudotos neseniai. Medžiaga ir kaina nesikeičia. */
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
    const A = N.App, b = e.target && e.target.closest && e.target.closest('[data-mppaint],[data-mphex],[data-mpbulk],[data-mpbulkok],[data-mpbulkno]');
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

  N.MatPicker = { SLOTS, options, info, sizeLabel, html, details, open, paintBlock, bulkBar, ensure, ensureId, preview, scopeRooms, recent, get pending() { return pending; } };
})();
