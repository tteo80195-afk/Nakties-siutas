/* APDAILA (A): daikto skydelio dalys (N.ItemPanel, P – docs/komanda/p.md „Daikto skydelio API“), dukart paspaudus kambarį ar langą / duris:
   • kambarys – „Apdaila“: grindų / sienų / plytelių / lubų (+ 16 lubų šablonų) sąrašas su paieška ir filtrais (tipas, spalva, kaina, gamintojas),
     taikymas: šiam kambariui | visiems panašiems (to paties tipo) | šlapioms patalpoms | visiems – su kainos pokyčiu prieš patvirtinimą (N.Apdaila.finish.quote);
     grindjuostė ir karnizas (N.Apdaila.trims) su tuo pačiu taikymu.
   • anga – „Langas / durys“: dydis, rėmas, varstymas, spalva, durų gaminys su kaina (N.Apdaila.openings.quote) ir „Taikyti visiems panašiems“
     (tos pačios rūšies ir to paties dydžio / rėmo / tipo angos).
   Visa logika – gryni moduliai (apdaila-paieska.js, mat-picker.js finish, apdaila-trims.js, apdaila-angos.js); čia tik HTML ir įvykiai. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : (Math.round(v * 100) / 100).toString().replace('.', ',') + ' €');
  const sgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v));

  const en = ((N.I18N = N.I18N || {}).en = N.I18N.en || {});
  Object.assign(en, {
    'Apdaila': 'Finishes', 'Grindys': 'Floor', 'Sienos': 'Walls', 'Plytelės': 'Tiles', 'Lubos': 'Ceiling', 'Paieška': 'Search', 'Visi tipai': 'All types', 'Visos spalvos': 'All colours',
    'Visi gamintojai': 'All makers', 'Kaina nuo': 'Price from', 'iki': 'to', 'Pigiausi': 'Cheapest', 'Brangiausi': 'Most expensive', 'Pagal pavadinimą': 'By name',
    'Šis kambarys': 'This room', 'Visiems panašiems (to paties tipo)': 'All similar (same room type)', 'Šlapioms patalpoms': 'Wet rooms', 'Visiems kambariams': 'All rooms',
    'Stoglangių angokraščių apdaila': 'Roof-window reveal and light-well finish', 'kaip sienos': 'same as walls', 'Stoglangių / frontonėlių: {n}': 'Roof windows / dormers: {n}',
    'apdailos plotas {a} m² (prielaida – tikslinama)': 'finish area {a} m² (assumption – to be refined)',
    'Karnizai': 'Cornices', 'Palangės': 'Window sills', 'Plytelių zonos': 'Tile zones', 'Stoglangių apdaila': 'Roof-window finish', 'Grindjuostės': 'Skirting boards',
    'Kosourų, balustrų ir stulpų kainos – ES gamintojų / parduotuvių (LT šaltiniai neprieinami); prielaida – tikslinama': 'Stringer, baluster and post prices – EU makers / shops (LT sources unavailable); assumption – to be refined',
    'Balustrai': 'Balusters', 'Stulpai': 'Posts', 'Kosouras (šoninė sija)': 'Stringer (side beam)', 'šaltinis': 'source',
    'Gatavi sraigtiniai laiptai (kainų orientyrai)': 'Ready-made spiral staircases (price guides)', 'Gatavi moduliniai laiptai (kainų orientyrai)': 'Ready-made modular staircases (price guides)',
    'Kainos iš ES parduotuvių, visos su 21 % PVM (šaltinio kainos be PVM perskaičiuotos × 1,21); prielaida – tikslinama': 'Prices from EU shops, all incl. 21 % VAT (source prices excl. VAT converted × 1.21); assumption – to be refined',
    'Atidaryti knygų lentyną': 'Open the bookcase', 'Uždaryti knygų lentyną': 'Close the bookcase', 'Slaptų durų lentyna sukasi apie vyrį': 'The secret-door bookcase swings on its hinge',
    'Taikyti': 'Apply', 'Grindjuostė': 'Skirting board', 'Karnizas': 'Cornice', 'be': 'none', 'Rodoma {n} iš {m}': 'Showing {n} of {m}', 'Nieko nerasta – keiskite filtrus': 'Nothing found – change the filters',
    'Dydis': 'Size', 'Rėmas': 'Frame', 'Varstymas': 'Opening type', 'Durų gaminys': 'Door product', 'Kaina': 'Price', 'Taikyti visiems panašiems': 'Apply to all similar',
    'Langas': 'Window', 'Durys': 'Door', 'Plotis, cm': 'Width, cm', 'Aukštis, cm': 'Height, cm', 'Pokytis': 'Change', 'Pasirinkta: ': 'Selected: ', 'Gamintojas': 'Maker', 'Kambarių: {n}': 'Rooms: {n}', 'Langas / durys': 'Window / door', 'Plytelių zona': 'Tile zone', 'Apvadas': 'Border (listello)', 'Išvalyti zonas': 'Clear zones', '(į bendrą namo sumą dar neįskaičiuota)': '(not yet included in the house total)', 'Plytelių zonos šiame kambaryje: ≈ {x}. Į bendrą namo sumą dar neįskaičiuota.': 'Tile zones in this room: ≈ {x}. Not yet included in the house total.', 'Plytelių zonos į bendrą namo sumą dar neįskaičiuojamos.': 'Tile zones are not yet included in the house total.', 'Skirtuke „Plytelės“ pasirinkite plytelę': 'Pick a tile on the Tiles tab', 'Virtuvės prijuostė': 'Kitchen backsplash', 'Dušo zona': 'Shower area', 'Vonios sienos iki 120 cm': 'Bath walls up to 120 cm', 'Sienos iki lubų': 'Walls to ceiling', 'be apvado': 'no border', 'auksinis': 'gold', 'juodas': 'black', 'baltas': 'white', 'sidabrinis': 'silver', 'žalias': 'green', 'Vidaus palangė': 'Interior sill', 'Išorės palangė': 'Exterior sill', 'Laiptų apdaila': 'Stair finish', 'Pakopos': 'Treads', 'Pakopų danga / profiliai': 'Tread covering / profiles', 'Turėklas': 'Handrail', 'Pakopų: {n}': 'Steps: {n}',
  });

  const S = { slot: 'floor', q: '', type: '', colour: '', maker: '', min: '', max: '', sort: 'price', cand: null, scope: 'room', trim: { skirting: '', cornice: '' }, scopeT: 'room', dq: '', zone: '', zb: '' };
  // Naujokas R29: virtuvėje iš anksto – prijuostė, ne vonios sienos; pasirinkta zona išlieka
  const zoneOf = (r) => S.zone || (r.kitchen || r.type === 'kitchen' || /virtuv/i.test(r.name || '') ? 'splash' : 'surround');
  const SLOTS = [['floor', 'Grindys'], ['wall', 'Sienos'], ['tile', 'Plytelės'], ['ceil', 'Lubos']];
  const SCOPES = [['room', 'Šis kambarys'], ['type', 'Visiems panašiems (to paties tipo)'], ['wet', 'Šlapioms patalpoms'], ['all', 'Visiems kambariams']];
  const LIMIT = 24;

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = '.apd .row{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.apd .row>*{flex:1 1 90px;min-width:0}.apd .tabs button{flex:1;padding:4px 2px}.apd .tabs .on{background:var(--acc,#2c6e49);color:#fff}' +
      '.apd .res{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:5px;max-height:280px;overflow:auto;margin:6px 0}.apd .res button{display:block;text-align:left;padding:3px;border:1px solid #ccc;border-radius:4px;background:#fff;color:inherit;cursor:pointer}' +
      '.apd .res button.on{outline:2px solid var(--acc,#2c6e49)}.apd .res i{display:block;height:26px;border-radius:3px;margin-bottom:2px}.apd .res b{display:block;font-size:11px;font-weight:600;line-height:1.2;max-height:2.4em;overflow:hidden}.apd .res small{font-size:11px;opacity:.75}' +
      '.apd .q{margin:6px 0;padding:5px;border-radius:4px;background:rgba(44,110,73,.1);font-size:12px}.apd label{display:block;font-size:12px}.apd select,.apd input{width:100%;box-sizing:border-box}';
    document.head.appendChild(s);
  }
  const cur = (r, slot) => (slot === 'tile' ? (r.tile && r.tile.mat) || r.tile : slot === 'ceil' ? r.ceil : r[slot]);

  /* ================= kambarys ================= */
  function renderRoom(sel, p) {
    css();
    const r = p.rooms.find((x) => x.id === sel.id);
    if (!r || (N.isOutdoor && N.isOutdoor(r)) || !N.Apdaila || !N.Apdaila.search) return '';
    const Se = N.Apdaila.search, F = Se.facets(S.slot);
    const L = Se.list(S.slot, { q: S.q, type: S.type, colour: S.colour, maker: S.maker, min: S.min, max: S.max, sort: S.sort });
    const opt = (list, v, all) => `<option value="">${esc(t(all))}</option>` + list.map((x) => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.name)} (${x.n})</option>`).join('');
    let h = `<div class="apd"><div class="row tabs">${SLOTS.map(([k, n]) => `<button class="btn${S.slot === k ? ' on' : ''}" data-ap-slot="${k}">${esc(t(n))}</button>`).join('')}</div>`;
    const c = cur(r, S.slot), cm = c && N.MAT[c];
    if (cm) h += `<div class="mu">${esc(t('Pasirinkta: '))}${esc(t(cm.name))}</div>`;
    h += `<input type="search" data-ap="q" placeholder="${esc(t('Paieška'))}" value="${esc(S.q)}">` +
      `<div class="row"><select data-ap="type">${opt(F.types, S.type, 'Visi tipai')}</select><select data-ap="colour">${opt(F.colours, S.colour, 'Visos spalvos')}</select></div>` +
      `<div class="row"><select data-ap="maker">${opt(F.makers.slice(0, 80), S.maker, 'Visi gamintojai')}</select>` +
      `<select data-ap="sort"><option value="price"${S.sort === 'price' ? ' selected' : ''}>${esc(t('Pigiausi'))}</option><option value="price-"${S.sort === 'price-' ? ' selected' : ''}>${esc(t('Brangiausi'))}</option><option value="name"${S.sort === 'name' ? ' selected' : ''}>${esc(t('Pagal pavadinimą'))}</option></select></div>` +
      `<div class="row"><input type="number" min="0" step="1" data-ap="min" placeholder="${esc(t('Kaina nuo'))} (${F.price.min} €/m²)" value="${esc(S.min)}"><input type="number" min="0" step="1" data-ap="max" placeholder="${esc(t('iki'))} (${F.price.max} €/m²)" value="${esc(S.max)}"></div>`;
    h += L.length ? `<div class="mu">${esc(t('Rodoma {n} iš {m}', { n: Math.min(LIMIT, L.length), m: L.length }))}</div><div class="res">${L.slice(0, LIMIT).map((x) =>
      `<button data-ap-pick="${esc(x.id)}" class="${S.cand === x.id ? 'on' : ''}" title="${esc(t(x.name))}"><i style="background:${esc(x.m.color || '#ccc')}"></i><b>${esc(t(x.m.colName || x.m.short || x.name))}</b><small>${x.price != null ? money(x.price) + '/m²' : ''}</small></button>`).join('')}</div>`
      : `<div class="mu">${esc(t('Nieko nerasta – keiskite filtrus'))}</div>`;
    if (S.cand && N.MAT[S.cand] && N.MAT[S.cand].group === Se.slots[S.slot]) {
      const q = N.Apdaila.finish.quote(p, r.id, S.slot, S.scope, S.cand);
      h += `<label>${esc(t('Taikyti'))}: <select data-ap="scope">${SCOPES.map(([k, n]) => `<option value="${k}"${S.scope === k ? ' selected' : ''}>${esc(t(n))}</option>`).join('')}</select></label>` +
        `<div class="q">${q.ok ? esc(t('Kambarių: {n}', { n: q.rooms.length })) + ' · ' + esc(t('Pokytis')) + ': <b>' + sgn(q.delta) + '</b>' : esc(q.reason)}</div>` +
        `<button class="btn" data-ap-apply="1"${q.ok && q.rooms.length ? '' : ' disabled'}>${esc(t('Taikyti'))}</button>`;
    }
    // grindjuostė ir karnizas
    const T = N.Apdaila.trims;
    if (T && N.APDAILA && N.APDAILA.trims) {
      h += '<hr>' + ['skirting', 'cornice'].map((kind) => {
        const lst = T.list(kind), v = S.trim[kind] || (T.of(r, kind) || {}).id || '';
        const q = T.quote(p, r.id, kind, v || 'none', S.scopeT);
        return `<label>${esc(t(kind === 'skirting' ? 'Grindjuostė' : 'Karnizas'))}<select data-ap-trim="${kind}"><option value="none">${esc(t('be'))}</option>${lst.map((x) => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.n.slice(0, 60))} – ${money(x.eurM)}/m</option>`).join('')}</select></label>` +
          (v && q.ok && q.delta ? `<div class="q">${esc(t('Pokytis'))}: <b>${sgn(q.delta)}</b> <span class="mu">${esc(t('(į bendrą namo sumą dar neįskaičiuota)'))}</span></div>` : '');
      }).join('') + `<label>${esc(t('Taikyti'))}: <select data-ap="scopeT">${SCOPES.map(([k, n]) => `<option value="${k}"${S.scopeT === k ? ' selected' : ''}>${esc(t(n))}</option>`).join('')}</select></label>` +
        `<button class="btn" data-ap-trimapply="1">${esc(t('Taikyti'))}</button>`;
    }
    // sienų plytelių zonos (prijuostė, dušas, vonios sienos) su apvadu
    const Zn = N.Apdaila.zones;
    if (Zn) {
      const tileCand = S.cand && N.MAT[S.cand] && N.MAT[S.cand].group === 'tile' ? S.cand : null;
      const qz = tileCand ? Zn.quote(p, r.id, zoneOf(r), { mat: tileCand, border: S.zb ? { col: S.zb } : null }) : null;
      h += '<hr>' + `<label>${esc(t('Plytelių zona'))}<select data-ap="zone">${Zn.presets.map((x) => `<option value="${x.id}"${zoneOf(r) === x.id ? ' selected' : ''}>${esc(t(x.name))}</option>`).join('')}</select></label>` +
        `<label>${esc(t('Apvadas'))}<select data-ap="zb">${Zn.borders.map((x) => `<option value="${esc(x.id)}"${S.zb === x.id ? ' selected' : ''}>${esc(t(x.name))}</option>`).join('')}</select></label>` +
        (tileCand ? `<div class="q">${esc(t('Pasirinkta: '))}${esc(t(N.MAT[tileCand].colName || N.MAT[tileCand].name))} · ${qz && qz.ok ? esc(t('Pokytis')) + ': <b>' + sgn(qz.delta) + '</b> (' + String(Math.round(qz.area * 10) / 10).replace('.', ',') + ' m²)' : esc(qz ? qz.reason : '')}</div>` : `<div class="mu">${esc(t('Skirtuke „Plytelės“ pasirinkite plytelę'))}</div>`) +
        `<button class="btn" data-ap-zone="apply"${tileCand && qz && qz.ok ? '' : ' disabled'}>${esc(t('Taikyti'))}</button> <button class="btn" data-ap-zone="clear"${(r.tileZones || []).length ? '' : ' disabled'}>${esc(t('Išvalyti zonas'))}</button>`;
      // bendra namo suma zonų eilučių dar neapima (estimate.js) – pasakoma atvirai, kad „Pokytis: 0 €“ neklaidintų
      const zs = Zn.lines(p).filter((l) => l.room === r.id).reduce((n, l) => n + l.total, 0);
      if (tileCand || zs > 0) h += `<div class="mu ap-neiskaiciuota">${esc(zs > 0 ? t('Plytelių zonos šiame kambaryje: ≈ {x}. Į bendrą namo sumą dar neįskaičiuota.', { x: money(Math.round(zs)) }) : t('Plytelių zonos į bendrą namo sumą dar neįskaičiuojamos.'))}</div>`;
    }
    const RW = N.Apdaila.roofWin;
    if (RW && RW.wins(p, r).length) {
      const paints = Se.list('wall', { type: 'Dažai', sort: 'price', limit: 40 });
      h += '<hr>' + `<label>${esc(t('Stoglangių angokraščių apdaila'))}<select data-ap-rw="1"><option value="">${esc(t('kaip sienos'))}</option>${paints.map((x) => `<option value="${esc(x.id)}"${RW.of(r) === x.id ? ' selected' : ''}>${esc(t(x.name))} · ${money(x.price)}/m²</option>`).join('')}</select></label>` +
        `<div class="q">${esc(t('Stoglangių / frontonėlių: {n}', { n: RW.wins(p, r).length }))} · ${esc(t('apdailos plotas {a} m² (prielaida – tikslinama)', { a: String(RW.total(p, r)).replace('.', ',') }))}</div>`;
    }
    return h + '</div>';
  }

  function onRoomInput(e, sel, p) {
    const el = e.target, k = el.dataset && el.dataset.ap;
    if (el.dataset && el.dataset.apRw) { const r0 = p.rooms.find((x) => x.id === sel.id); if (r0) { if (el.value) r0.rwLining = el.value; else delete r0.rwLining; N.App.commit(); } return true; }
    if (el.dataset && el.dataset.apTrim) { S.trim[el.dataset.apTrim] = el.value; N.ItemPanel.refresh(); return true; }
    if (!k) return false;
    S[k] = el.value;
    if (['type', 'colour', 'maker', 'q', 'min', 'max', 'sort'].includes(k) && S.cand) S.cand = null;
    N.ItemPanel.refresh();
    return true;
  }
  function onRoomClick(e, sel, p) {
    const b = e.target.closest('button');
    if (!b) return false;
    const d = b.dataset;
    if (d.apSlot) { S.slot = d.apSlot; S.cand = null; S.type = S.maker = S.colour = ''; N.ItemPanel.refresh(); return true; }
    if (d.apPick) { S.cand = d.apPick; N.ItemPanel.refresh(); return true; }
    if (d.apApply && S.cand) { const r = N.Apdaila.finish.apply(p, sel.id, S.slot, S.scope, S.cand); if (r.ok) N.App.commit(); return true; }
    if (d.apZone) {
      const room = p.rooms.find((x) => x.id === sel.id);
      if (d.apZone === 'clear') { N.Apdaila.zones.clear(p, room.id, null); N.App.commit(); return true; }
      if (S.cand) { const r = N.Apdaila.zones.apply(p, room.id, zoneOf(room), { mat: S.cand, border: S.zb ? { col: S.zb } : null }); if (r.ok) N.App.commit(); }
      return true;
    }
    if (d.apTrimapply) {
      for (const kind of ['skirting', 'cornice']) {
        const room = p.rooms.find((x) => x.id === sel.id);
        const v = S.trim[kind] || (N.Apdaila.trims.of(room, kind) || {}).id || 'none';
        N.Apdaila.trims.apply(p, sel.id, kind, v, S.scopeT);
      }
      N.App.commit();
      return true;
    }
    return false;
  }

  /* ================= langas / durys ================= */
  const WIN = {};
  const sameKind = (o, a) => o.kind === a.kind && o.w === a.w && o.h === a.h && (a.kind === 'window' ? o.frame === a.frame && o.style === a.style : o.type === a.type);
  function renderOpening(sel, p) {
    css();
    const o = N.Apdaila && N.Apdaila.openings && N.Apdaila.openings.get(p, sel.id);
    if (!o) return '';
    const O = N.Apdaila.openings, win = o.kind === 'window';
    const sizes = O.sizes(o.kind, o);
    const sz = sizes.map((s) => `<option value="${s.w}x${s.h}"${s.w === o.w && s.h === o.h ? ' selected' : ''}>${s.name} mm</option>`).join('') + (sizes.some((s) => s.w === o.w && s.h === o.h) ? '' : `<option value="${o.w}x${o.h}" selected>${o.w * 10}×${o.h * 10} mm</option>`);
    let h = `<div class="apd"><label>${esc(t('Dydis'))}<select data-ap-o="size">${sz}</select></label>` +
      `<div class="row"><label>${esc(t('Plotis, cm'))}<input type="number" data-ap-o="w" value="${o.w}"></label><label>${esc(t('Aukštis, cm'))}<input type="number" data-ap-o="h" value="${o.h}"></label></div>`;
    if (win) {
      h += `<label>${esc(t('Rėmas'))}<select data-ap-o="frame">${Object.keys(N.WIN_FRAMES).map((k) => `<option value="${esc(k)}"${k === o.frame ? ' selected' : ''}>${esc(t(N.WIN_FRAMES[k].name || k))}</option>`).join('')}</select></label>` +
        `<label>${esc(t('Varstymas'))}<select data-ap-o="style">${Object.keys(N.WIN_STYLES).map((k) => `<option value="${esc(k)}"${k === o.style ? ' selected' : ''}>${esc(t(N.WIN_STYLES[k].name || k))}</option>`).join('')}</select></label>`;
      const SLm = N.Apdaila.sills, sm = SLm ? SLm.of(o) : { in: null, out: null };
      if (SLm && N.APDAILA && N.APDAILA.sills) {
        const so = (side) => `<select data-ap-o="sill-${side}"><option value="">${esc(t('be'))}</option>${SLm.list(side).map((x) => `<option value="${esc(x.id)}"${x.id === sm[side] ? ' selected' : ''}>${esc(x.n.slice(0, 48))}${x.d ? ' ' + x.d + ' mm' : ''} – ${money(x.eurM)}/m</option>`).join('')}</select>`;
        h += `<label>${esc(t('Vidaus palangė'))}${so('in')}</label><label>${esc(t('Išorės palangė'))}${so('out')}</label>`;
      }
    } else {
      const q = String(WIN.dq || '').toLowerCase();
      const ext = (N.DOOR_TYPES[o.type] || {}).ext;
      const L = Object.keys(N.DOOR_TYPES).filter((k) => !!(N.DOOR_TYPES[k].ext) === !!ext && (!q || (N.DOOR_TYPES[k].name || k).toLowerCase().includes(q))).slice(0, 80);
      if (!L.includes(o.type)) L.unshift(o.type);
      h += `<label>${esc(t('Durų gaminys'))}<input type="search" data-ap-o="dq" placeholder="${esc(t('Paieška'))}" value="${esc(WIN.dq || '')}"><select data-ap-o="type">${L.map((k) => `<option value="${esc(k)}"${k === o.type ? ' selected' : ''}>${esc(t((N.DOOR_TYPES[k] || {}).name || k))}</option>`).join('')}</select></label>`;
    }
    const cand = WIN.cand && WIN.cand.id === o.id ? WIN.cand.patch : null;
    const quote = cand ? O.quote(o, cand, p) : O.quote(o, {}, p);
    h += `<div class="q">${esc(t('Kaina'))}: <b>${money(quote.ok ? quote.cost : quote.before || 0)}</b>${cand && quote.ok ? ' · ' + esc(t('Pokytis')) + ': <b>' + sgn(quote.delta) + '</b>' : ''}${quote.ok ? '' : ' · ' + esc(quote.reason)}</div>`;
    if (cand) {
      const dry = N.clone(p), m = O.applyMany(dry, (x) => sameKind(x, o), cand);
      h += `<button class="btn" data-ap-oapply="one"${quote.ok ? '' : ' disabled'}>${esc(t('Taikyti'))}</button> <button class="btn" data-ap-oapply="many"${m.ok ? '' : ' disabled'}>${esc(t('Taikyti visiems panašiems'))}${m.ok ? ' (' + m.count + ', ' + sgn(m.delta) + ')' : ''}</button>`;
    }
    const dt = N.DOOR_TYPES[o.type] || {};
    if (o.kind === 'door' && dt.secret === 'bookcase') h += `<div class="q"><button class="btn" data-ap-oswing="1">${esc(t((o.open || 0) > 0 ? 'Uždaryti knygų lentyną' : 'Atidaryti knygų lentyną'))}</button> <span class="mu">${esc(t('Slaptų durų lentyna sukasi apie vyrį'))}</span></div>`;
    return h + '</div>';
  }
  function onOpeningInput(e, sel, p) {
    const k = e.target.dataset && e.target.dataset.apO;
    if (!k) return false;
    const o = N.Apdaila.openings.get(p, sel.id);
    if (!o) return true;
    if (k === 'sill-in' || k === 'sill-out') {
      const cur = N.Apdaila.sills.of(o), side = k.slice(5), nx = { in: cur.in, out: cur.out };
      nx[side] = e.target.value || null;
      if (nx.in || nx.out) o.sillMat = nx; else delete o.sillMat;
      N.App.commit();
      return true;
    }
    if (k === 'dq') { WIN.dq = e.target.value; N.ItemPanel.refresh(); return true; }
    const patch = Object.assign({}, WIN.cand && WIN.cand.id === o.id ? WIN.cand.patch : {});
    if (k === 'size') { const [w, h] = e.target.value.split('x').map(Number); patch.w = w; patch.h = h; }
    else if (k === 'w' || k === 'h') patch[k] = +e.target.value;
    else patch[k] = e.target.value;
    WIN.cand = { id: o.id, patch };
    N.ItemPanel.refresh();
    return true;
  }
  function onOpeningClick(e, sel, p) {
    const sw = e.target.closest('[data-ap-oswing]');
    if (sw) { const o0 = N.Apdaila.openings.get(p, sel.id); if (o0) { o0.open = (o0.open || 0) > 0 ? 0 : 80; N.App.commit(); } return true; }
    const b = e.target.closest('[data-ap-oapply]');
    if (!b || !WIN.cand) return false;
    const o = N.Apdaila.openings.get(p, sel.id), patch = WIN.cand.patch;
    const r = b.dataset.apOapply === 'many' ? N.Apdaila.openings.applyMany(p, (x) => sameKind(x, o), patch) : N.Apdaila.openings.apply(p, sel.id, patch);
    if (r.ok) { WIN.cand = null; N.App.commit(); } else N.ItemPanel.refresh();
    return true;
  }

  /* ================= laiptai ================= */
  function renderStairs(sel, p) {
    css();
    const it = p.items.find((x) => x.id === sel.id), ST = N.Apdaila.stairs;
    if (!it || !ST || !ST.isStairs(it) || !N.APDAILA || !N.APDAILA.stairFinish) return '';
    const f = ST.of(it), n = ST.steps(p, it);
    const so = (slot, kind, lbl) => `<label>${esc(t(lbl))}<select data-ap-st="${slot}"><option value="">${esc(t('be'))}</option>${ST.list(kind).map((x) => `<option value="${esc(x.id)}"${x.id === f[slot] ? ' selected' : ''}>${esc(x.n.slice(0, 52))} – ${money(x.eur)}/${x.per}</option>`).join('')}</select></label>`;
    const tot = ST.lines(p).filter((l) => l.item === it.id).reduce((a, l) => a + l.total, 0);
    return `<div class="apd">${so('tread', 'pakopa', 'Pakopos')}${so('riser', 'danga', 'Pakopų danga / profiliai')}${so('rail', 'tureklas', 'Turėklas')}${so('baluster', 'balustras', 'Balustrai')}${so('post', 'stulpas', 'Stulpai')}${so('stringer', 'kosouras', 'Kosouras (šoninė sija)')}${f.baluster || f.stringer || f.post ? `<div class="mu">${esc(t('Kosourų, balustrų ir stulpų kainos – ES gamintojų / parduotuvių (LT šaltiniai neprieinami); prielaida – tikslinama'))}</div>` : ''}<div class="q">${esc(t('Pakopų: {n}', { n: n }))} · ${esc(t('Kaina'))}: <b>${money(tot)}</b></div>${kitsHtml(it)}</div>`;
  }
  /** Gatavų laiptų komplektų orientyrai (sraigtiniams – sraigtiniai, kitiems – moduliniai); tik informacija, į sąmatą nededama. */
  function kitsHtml(it) {
    const ST = N.Apdaila.stairs, spiral = ((N.ITEMS[it.cat] || {}).stairs) === 'spiral', ks = ST.kits(spiral ? 'sraigtiniai' : 'komplektas').slice().sort((a, b) => a.eur - b.eur).slice(0, 6);
    if (!ks.length) return '';
    return `<details class="q"><summary>${esc(t(spiral ? 'Gatavi sraigtiniai laiptai (kainų orientyrai)' : 'Gatavi moduliniai laiptai (kainų orientyrai)'))}</summary>${ks.map((k) => `<div>${esc(k.n)} – ${money(k.eur)} <a href="${esc(k.u)}" target="_blank" rel="noopener">${esc(k.g || t('šaltinis'))}</a></div>`).join('')}<div class="mu">${esc(t('Kainos iš ES parduotuvių, visos su 21 % PVM (šaltinio kainos be PVM perskaičiuotos × 1,21); prielaida – tikslinama'))}</div></details>`;
  }
  function onStairsInput(e, sel, p) {
    const slot = e.target.dataset && e.target.dataset.apSt;
    if (!slot) return false;
    const it = p.items.find((x) => x.id === sel.id), f = Object.assign({}, N.Apdaila.stairs.of(it));
    f[slot] = e.target.value || null;
    Object.keys(f).forEach((k) => !f[k] && delete f[k]);
    if (Object.keys(f).length) it.finish = f; else delete it.finish;
    N.App.commit();
    return true;
  }

  function register() {
    if (!N.ItemPanel || !N.ItemPanel.register) return false;
    N.ItemPanel.register('apdaila-apdaila', { kinds: ['room'], order: 30, title: t('Apdaila'), render: renderRoom, onInput: onRoomInput, onClick: onRoomClick });
    N.ItemPanel.register('apdaila-laiptai', { kinds: ['item'], order: 30, title: t('Laiptų apdaila'), render: renderStairs, onInput: onStairsInput });
    N.ItemPanel.register('apdaila-angos', { kinds: ['opening'], order: 30, title: t('Langas / durys'), render: renderOpening, onInput: onOpeningInput, onClick: onOpeningClick });
    return true;
  }
  N.Apdaila = N.Apdaila || {};
  N.Apdaila.panel = { register, state: S };
  if (!register()) document.addEventListener('DOMContentLoaded', register);

  /* ================= „N tikrinti“: kiekvienos eilutės mygtukas tikrai sutvarko ================= */
  // Priežastis: zonos sąrašo mygtukai tik nuvesdavo į įrankį („Atidaryti inžineriją“, „Įvesti sklypo dydį“), o trūko kitų duomenų.
  const btn = (fix, label, extra) => `<button class="btn sm pri" data-apfix="${fix}"${extra || ''}>${esc(t(label))}</button>`;
  const ROW = {
    lux: () => btn('eng', 'Sugeneruoti inžinerinius planus'),
    'str-mep': () => btn('eng', 'Sugeneruoti inžinerinius planus'),
    fire: () => `<span class="zi-miss">${esc(t('Kaimyninių namų vieta – prielaida: pasitikrinkite, ar tikri kaimynai ne arčiau.'))}</span>` + btn('neighbors', 'Rodyti kaimyninius namus'),
    height8: () => btn('reg', 'Įvesti aukščio ribą', ' data-zfocus="f-rg-hRidge"'),
  };
  const RUN = {
    eng(app) {
      const p = app.p, g = N.Eng && N.Eng.regen(p);
      if (!g) return app.toast(t('Pirmiausia nubraižykite kambarius.'));
      p.eng = g; p._rev = (p._rev || 0) + 1;
      (N.Eng.lux(p, p.eng) || []).filter((x) => !x.ok).forEach((x) => N.Eng.fixLux(p, x.room)); // kur šviesos trūksta – pridedama
      app.commit();
      app.toast(t('Inžineriniai planai sugeneruoti – apšvieta ir vamzdžių trasos patikrintos.'));
    },
    neighbors(app) {
      app.p.site.neighbors = true; app.p._rev = (app.p._rev || 0) + 1;
      app.commit();
      app.toast(t('Kaimyniniai namai parodyti – atstumai iki jų patikrinti (jų vieta – prielaida).'));
    },
  };
  function hookRows() {
    const A = N.App;
    if (!A || typeof A.zoneNormRow !== 'function') return false;
    if (A._apfix) return true;
    A._apfix = true;
    const orig = A.zoneNormRow;
    A.zoneNormRow = function (c, T) {
      const h = orig.call(this, c, T), f = ROW[(c.codes || [])[0]];
      // mygtuko vieta (data-zigo / data-zfocus) lieka: programa po pataisymo nuveda ten, kur matyti rezultatas
      return f ? h.replace(/<button [^>]*?(data-z(?:igo|focus)="[^"]*")[^>]*>[\s\S]*?<\/button>/, (m, go) => { const x = f(); return /data-zfocus=/.test(x) ? x : x.replace('<button ', `<button ${go} `); }) : h;
    };
    // prieš programos paspaudimo apdorojimą (capture): aukščio ribos skiltis turi būti išskleista, kai į ją nukeliama
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('[data-apfix]');
      if (!b) return;
      if (b.dataset.apfix === 'reg') {
        A._regOpen = true;
        // p-ekranai.js perjungus žingsnį atstato skydelio slinktį į viršų – lauką parodome po to
        setTimeout(() => { const el = document.getElementById(b.dataset.zfocus); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 80);
        return;
      }
      if (A.locked) { if (A.lockedToast) A.lockedToast(); return; }
      if (RUN[b.dataset.apfix]) RUN[b.dataset.apfix](A);
    }, true);
    return true;
  }
  if (!hookRows()) document.addEventListener('DOMContentLoaded', hookRows);
})();
