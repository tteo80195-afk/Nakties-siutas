/* EKRANAS – „Architektūra“: patogus įrankis Išorės architektūriniams bruožams (sritis EKRANAS – tik sąsaja).
   Duomenys, 3D ir kaina – IŠORĖ (core/isore-arch.js N.IsoreArch: balkonas, prancūziškas balkonas, erkeris, prieangis su stogeliu,
   pergolė, stoginė, žiemos sodas, kampinis / panoraminis langas; parts3d/isore-arch.js; sąmata – KAINOS kodai); stoglangis – plano įrankis „roofwin“.
   Langas: tipų kortelės (peržiūra, variantas, namo pusė, „+X €“ = K sąmatos skirtumas), „Pridėti“ → N.IsoreArch.add; žemiau – pridėti elementai
   (perkelti į kitą pusę, pašalinti). Visi pakeitimai per A.commit (atšaukti / pakartoti veikia).
   Įėjimas: Išorės skydelio viršuje „Architektūra“ (ir 3D meniu „Daugiau“ nekeičiamas). API: N.EkArch.open(), N.EkArch.add(type, variant, side). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const A = () => N.App;
  const X = () => N.IsoreArch;
  const SIDES = [['S', 'Pietūs'], ['W', 'Vakarai'], ['E', 'Rytai'], ['N', 'Šiaurė']];
  const ORDER = ['bay', 'balcony', 'juliet', 'porch', 'colonnade', 'arcade', 'pergola', 'carport', 'conservatory', 'cornerwin']; // + kolonada / arkada (portikas)

  /* ---------- peržiūros (SVG): fasadas su elementu ---------- */
  const SV = (inner) => `<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="8" fill="#e8eef3"/><rect x="0" y="66" width="120" height="14" fill="#cfdcc4"/>${inner}</svg>`;
  const WALL = '<rect x="22" y="18" width="76" height="48" fill="#efe9df" stroke="#b9b1a4"/><path d="M16 20L60 4L104 20Z" fill="#8a5a44"/>';
  const PV = {
    colonnade: () => SV(WALL + '<rect x="34" y="34" width="52" height="5" fill="#d9d4c8"/><path d="M30 34L60 22L90 34Z" fill="#ece7dc" stroke="#9a9488"/><path d="M40 39V66M53 39V66M67 39V66M80 39V66" stroke="#f6f4ee" stroke-width="4"/>'),
    arcade: () => SV(WALL + '<path d="M32 66V40H88V66H80V50A6 6 0 0 0 68 50V66H66V50A6 6 0 0 0 54 50V66H52V50A6 6 0 0 0 40 50V66Z" fill="#e4ddd0" stroke="#9a9488"/>'),
    bay: () => SV(WALL + '<path d="M44 66V40L52 34H68L76 40V66Z" fill="#dfe8ef" stroke="#6b7480"/><path d="M52 34V66M68 34V66" stroke="#6b7480"/><path d="M42 40L52 30H68L78 40Z" fill="#3a3d41"/>'),
    balcony: () => SV(WALL + '<rect x="50" y="24" width="18" height="16" fill="#9fb4c4"/><rect x="40" y="40" width="40" height="4" fill="#9a9a96"/><path d="M40 40V32H80V40" fill="none" stroke="#5b6670" stroke-width="2"/><path d="M45 32V40M50 32V40M55 32V40M60 32V40M65 32V40M70 32V40M75 32V40" stroke="#5b6670"/>'),
    juliet: () => SV(WALL + '<rect x="50" y="24" width="20" height="22" fill="#9fb4c4"/><path d="M48 36H72V46H48Z" fill="none" stroke="#2f3338" stroke-width="2"/><path d="M54 36V46M60 36V46M66 36V46" stroke="#2f3338"/>'),
    porch: () => SV(WALL + '<rect x="54" y="44" width="12" height="22" fill="#6b4a34"/><path d="M42 42L60 34L78 42Z" fill="#3a3d41"/><path d="M44 42V66M76 42V66" stroke="#6b4a34" stroke-width="2"/><rect x="46" y="64" width="28" height="3" fill="#a9a49a"/>'),
    pergola: () => SV(WALL + '<path d="M78 40H112M78 46H112" stroke="#6b4a34" stroke-width="2"/><path d="M84 38V66M106 38V66" stroke="#6b4a34" stroke-width="3"/><path d="M82 38L84 36M88 38L90 36M94 38L96 36M100 38L102 36M106 38L108 36" stroke="#6b4a34" stroke-width="2"/>'),
    carport: () => SV(WALL + '<path d="M76 36H116V40H76Z" fill="#3a3d41"/><path d="M110 40V66" stroke="#3a3d41" stroke-width="3"/><rect x="82" y="54" width="24" height="10" rx="3" fill="#4f7fbf"/>'),
    conservatory: () => SV(WALL + '<path d="M76 66V40L98 32V66Z" fill="#cfe2ec" stroke="#6b7480"/><path d="M76 40L98 32L116 40V66H98" fill="#dbeaf2" stroke="#6b7480"/><path d="M86 36V66M106 36V66" stroke="#6b7480"/>'),
    cornerwin: () => SV(WALL + '<path d="M80 30H98V54H80Z" fill="#9fb4c4" stroke="#2f3338"/><path d="M98 30L104 33V57L98 54Z" fill="#86a1b4" stroke="#2f3338"/>'),
    roofwin: () => SV(WALL + '<rect x="50" y="10" width="14" height="8" fill="#9fb4c4" stroke="#2f3338" transform="rotate(-20 57 14)"/>'),
    dormer: () => SV(WALL + '<path d="M52 18V12H70V18Z" fill="#efe9df" stroke="#b9b1a4"/><path d="M50 12L61 6L72 12Z" fill="#8a5a44"/><rect x="56" y="13" width="10" height="5" fill="#9fb4c4"/>'),
  };

  /* ---------- kaina (K sąmatos skirtumas) ---------- */
  const total = (p) => { try { return N.estimate(p).total; } catch (e) { return null; } };
  const PC = new Map();
  function delta(type, variant, side) {
    const p = A().p, key = [p.id, p._rev || 0, N.PRICES_REV || 0, type, variant, side].join('|');
    if (PC.has(key)) return PC.get(key);
    let d = null;
    try { const q = JSON.parse(JSON.stringify(p)), b = total(q), r = X().add(q, { type, variant, side }); if (r && r.ok && b != null) { const a = total(q); d = a != null ? a - b : null; } else d = r && !r.ok ? { why: r.why } : null; } catch (e) { d = null; }
    PC.set(key, d);
    return d;
  }

  /* ---------- būsena ir langas ---------- */
  const E = (N.EkArch = { pick: {} }); // pick[type] = { variant, side }
  let dlg = null;
  const pickOf = (type) => { const T = X().TYPES[type]; return E.pick[type] || (E.pick[type] = { variant: T.variants[0].id, side: type === 'cornerwin' ? 'S' : 'S' }); };
  function shell() {
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'ekArch'; dlg.className = 'ek-kdlg'; dlg.hidden = true;
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', t('Architektūra'));
    dlg.innerHTML = `<div class="ek-kbox"><div class="ek-khead"><h2>${esc(t('Architektūra'))}</h2><span class="ek-kpr" id="ekAPrice"></span><button type="button" class="btn ek-kx" aria-label="${esc(t('Uždaryti'))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>${esc(t('Uždaryti'))}</span></button></div><div class="ek-kdone" hidden role="status"></div><p class="mu ek-knote">${esc(t('Pasirinkite variantą ir namo pusę – elementas pridedamas prie tos pusės sienos (prie durų ar lango, jei tinka) ir iškart matomas 3D bei sąmatoje. Vėliau galite perkelti į kitą pusę ar pašalinti.'))}</p><div class="ek-kgrid" id="ekAGrid"></div><h3 class="ek-ksec">${esc(t('Pridėta prie namo'))}</h3><div id="ekAList"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) E.close(); });
    dlg.querySelector('.ek-kx').addEventListener('click', () => E.close());
    dlg.addEventListener('change', (e) => {
      const s = e.target.closest('[data-avar]'); if (s) { pickOf(s.dataset.avar).variant = s.value; render(); return; }
      const dm = e.target.closest('[data-adimk]'); if (dm) { const v = parseFloat(String(dm.value).replace(',', '.')); if (isFinite(v)) E.setDim(dm.dataset.id, dm.dataset.adimk, Math.round(v)); }
    });
    dlg.addEventListener('click', (e) => {
      const sd = e.target.closest('[data-aside]'); if (sd) { const [ty, sv] = sd.dataset.aside.split(':'); pickOf(ty).side = sv; render(); return; }
      // pridėjus langas užveriamas (Aruodo kopijuotojas: likęs atviras uždengdavo skydelį – reikėdavo Esc); kitam – „Architektūra“ dar kartą
      const ad = e.target.closest('[data-aadd]'); if (ad) { const pk = pickOf(ad.dataset.aadd), r = E.add(ad.dataset.aadd, pk.variant, pk.side); if (r && r.ok) E.close(); return; }
      const rw = e.target.closest('[data-aroof]'); if (rw) { E.close(); const a = A(); if (a.setStep && document.body.dataset.zone !== 'out') a.setStep('out'); a.setTool('roofwin'); a.toast(t('Stoglangis: spustelėkite stogą 2D plane ten, kur jis turi būti.')); return; }
      const mv = e.target.closest('[data-amove]'); if (mv) { const [id, sv] = mv.dataset.amove.split(':'); E.move(id, sv); return; }
      const dmb = e.target.closest('[data-adim]'); if (dmb) { E._dim = E._dim === dmb.dataset.adim ? null : dmb.dataset.adim; render(); const f = dlg.querySelector('[data-adimf] input'); if (f) f.focus({ preventScroll: true }); return; }
      const rm = e.target.closest('[data-arm]'); if (rm) { E.remove(rm.dataset.arm); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg && !dlg.hidden) { e.stopPropagation(); E.close(); } }, true);
    return dlg;
  }
  const sideName = (s) => t((SIDES.find((x) => x[0] === s) || [, s])[1]);
  function card(type) {
    const T = X().TYPES[type], pk = pickOf(type), d = delta(type, pk.variant, pk.side);
    const pr = d == null ? `<span class="ek-kp mu">${esc(t('kaina – sąmatoje'))}</span>` : typeof d === 'object' ? `<span class="ek-kp mu">${esc(t('šioje pusėje netelpa'))}</span>` : `<span class="ek-kp">+${esc(money(d))}</span>`;
    return `<div class="ek-kc ek-ac" data-atype="${type}"><div class="ek-kpv">${(PV[type] || PV.bay)()}</div><b>${esc(t(T.name))}</b>` +
      `<label class="ek-asel"><span class="mu">${esc(t('Variantas'))}</span><select data-avar="${type}" aria-label="${esc(t(T.name) + ' – ' + t('variantas'))}">${T.variants.map((v) => `<option value="${esc(v.id)}"${v.id === pk.variant ? ' selected' : ''}>${esc(t(v.name))}</option>`).join('')}</select></label>` +
      `<div class="ek-aside" role="group" aria-label="${esc(t('Namo pusė'))}">${SIDES.map(([k, n]) => `<button type="button" class="chip sm${pk.side === k ? ' on' : ''}" data-aside="${type}:${k}" aria-pressed="${pk.side === k}" title="${esc(t(n))}">${esc(t(n).slice(0, 1))}</button>`).join('')}<span class="mu">${esc(sideName(pk.side))}</span></div>` +
      `<div class="ek-kfoot">${pr}<button type="button" class="btn sm pri" data-aadd="${type}"${typeof d === 'object' && d ? ' disabled' : ''}>${esc(t('Pridėti'))}</button></div></div>`;
  }
  function roofCards() {
    return `<div class="ek-kc ek-ac"><div class="ek-kpv">${PV.roofwin()}</div><b>${esc(t('Stoglangis'))}</b><small class="mu">${esc(t('Dedamas plane ant stogo – Išorės įrankis „Stoglangis“ (kaina – sąmatoje)'))}</small><div class="ek-kfoot"><span class="ek-kp mu">${esc(t('pagal dydį'))}</span><button type="button" class="btn sm pri" data-aroof="1">${esc(t('Dėti plane'))}</button></div></div>`;
  }
  function render() {
    const d = shell(), p = A().p;
    const pr = N.Shell && N.Shell.price ? N.Shell.price().total : null;
    d.querySelector('#ekAPrice').textContent = pr != null ? t('Namo kaina: {v}', { v: money(pr) }) : '';
    const bn = d.querySelector('.ek-kdone'), L = E.last;
    if (L && L.after != null) { const dd = L.before != null ? L.after - L.before : null; bn.hidden = false; bn.innerHTML = `<span>✓ ${esc(L.msg)}</span><b>${esc(t('Namo kaina: {v}', { v: money(L.after) }))}${dd != null && Math.abs(dd) >= 1 ? ` <em>(${dd > 0 ? '+' : '−'}${esc(money(Math.abs(dd)))})</em>` : ''}</b>`; } else bn.hidden = true;
    d.querySelector('#ekAGrid').innerHTML = ORDER.filter((k) => X().TYPES[k]).map(card).join('') + roofCards();
    const list = X().list(p);
    d.querySelector('#ekAList').innerHTML = list.length ? `<div class="ek-alist">${list.map((r) => { const T = X().TYPES[r.type] || {}, v = (T.variants || []).find((q) => q.id === r.variant) || {}; const side = r.n ? (Math.abs(r.n[0]) > Math.abs(r.n[1]) ? (r.n[0] > 0 ? 'E' : 'W') : (r.n[1] > 0 ? 'S' : 'N')) : ''; return `<div class="ek-ali"><span class="ek-kic">${(PV[r.type] || PV.bay)()}</span><span><b>${esc(t(T.name || r.type))}</b><small class="mu">${esc(t(v.name || ''))} · ${esc(sideName(side))}${r.level ? ' · ' + esc(N.levelName ? N.levelName(r.level) : r.level + 1 + ' a.') : ''}</small></span><span class="ek-aside">${SIDES.map(([k, n]) => `<button type="button" class="chip sm${side === k ? ' on' : ''}" data-amove="${esc(r.id)}:${k}" title="${esc(t('Perkelti: {s}', { s: t(n) }))}" aria-label="${esc(t('Perkelti: {s}', { s: t(n) }))}">${esc(t(n).slice(0, 1))}</button>`).join('')}</span><button type="button" class="btn sm" data-adim="${esc(r.id)}" aria-expanded="${E._dim === r.id}">${esc(t('Matmenys'))}</button><button type="button" class="btn sm" data-arm="${esc(r.id)}">${esc(t('Pašalinti'))}</button></div>` + (E._dim === r.id ? dimForm(r) : ''); }).join('')}</div>` : `<p class="mu">${esc(t('Dar nieko nepridėta.'))}</p>`;
  }
  /* tikslūs matmenys pridėtam elementui (balkonas, prieangis, kolonada / portikas…) – be stogo žymėjimo 3D: Išorė → Architektūra → Matmenys */
  const DIMS = [['w', 'Plotis, cm'], ['d', 'Gylis (išsikišimas), cm'], ['h', 'Aukštis, cm'], ['y', 'Aukštis nuo grindų, cm']];
  function dimForm(r) {
    const real = ((A().p.exterior || {}).arch || []).find((q) => q.id === r.id) || r;
    return `<div class="ek-adim g2" data-adimf="${esc(r.id)}">` + DIMS.filter(([k]) => k !== 'y' || real.y != null || r.y != null || r.type === 'balcony' || r.type === 'juliet').map(([k, n]) => { const v = real[k] != null ? real[k] : r[k]; return `<label class="f">${esc(t(n))}<input type="number" inputmode="numeric" step="1" data-adimk="${k}" data-id="${esc(r.id)}" value="${v != null ? Math.round(v) : ''}"></label>`; }).join('') + '</div>';
  }
  E.setDim = function (id, k, v) {
    const a = A(), p = a && a.p; if (!p || !X() || !(v >= 0)) return false;
    const before = total(p);
    if (!X().update(p, id, { [k]: v })) return false;
    done(t('Pakeista: {k} = {v} cm', { k: t((DIMS.find((d) => d[0] === k) || [k, k])[1]).replace(/, cm$/, ''), v }), before);
    return true;
  };
  E.open = function () { if (!A() || !A().p || !X()) return; E.last = null; const d = shell(); render(); d.hidden = false; d.style.display = ''; const f = d.querySelector('.ek-kx'); if (f) f.focus({ preventScroll: true }); };
  E.close = function () { if (dlg) { dlg.hidden = true; dlg.style.display = 'none'; } };
  function done(msg, before) { const a = A(); a.commit(); E.last = { msg, before, after: total(a.p) }; PC.clear(); a.toast(msg); if (dlg && !dlg.hidden) setTimeout(render, 30); }
  E.add = function (type, variant, side) {
    const a = A(), p = a && a.p; if (!p || !X()) return null;
    const before = total(p), r = X().add(p, { type, variant, side });
    if (!r || !r.ok) { a.toast(t('Nepavyko pridėti: {w}', { w: (r && r.why) || '' })); return r; }
    done(t('Pridėta: {n} ({s})', { n: t(X().TYPES[type].name), s: sideName(side) }), before);
    return r;
  };
  E.move = function (id, side) { // perkelti = pašalinti ir pridėti tą patį variantą kitoje pusėje (vienas veiksmas – vienas atšaukimas)
    const a = A(), p = a && a.p; const r = p && X().list(p).find((q) => q.id === id); if (!r) return null;
    const before = total(p), q = JSON.parse(JSON.stringify(p));
    X().remove(q, id); const res = X().add(q, { type: r.type, variant: r.variant, side });
    if (!res || !res.ok) { a.toast(t('Šioje pusėje netelpa: {w}', { w: (res && res.why) || '' })); return null; }
    X().remove(p, id); X().add(p, { type: r.type, variant: r.variant, side });
    done(t('Perkelta: {n} ({s})', { n: t(X().TYPES[r.type].name), s: sideName(side) }), before);
    return true;
  };
  E.remove = function (id) { const a = A(), p = a && a.p; if (!p) return; const before = total(p); if (X().remove(p, id) !== undefined) done(t('Pašalinta'), before); };

  /* ---------- KRITIKA 1330 #7: priestatai fasado brėžinyje (PDF ir programa) ----------
     N.Drawings.faceHooks: kiekvienam N.IsoreArch įrašui – 3D paviršiai (kolonos, sija / frontonas, stogelis, balkono plokštė ir turėklas,
     erkerio sienos), piešiami kartu su sienomis pagal gylį. Įrašas: a – pradžia ant sienos, u – kryptis, n – į lauką, w, d, h, level, y (cm). */
  function archFaces(p, F) {
    const X0 = X(); if (!X0 || !p.exterior || !p.exterior.arch || !p.exterior.arch.length) return;
    const lz = (li) => (N.levelZ ? N.levelZ(p, li || 0) : 0);
    X0.list(p).forEach((r) => {
      if (!r || !r.a || !r.u || !r.n || !(r.w > 0)) return;
      const v = X0.variantOf(r.type, r.variant) || { p: {} }, vp = v.p || {}, d = r.d || 60, h = r.h || 250;
      const P = (al, out) => [r.a[0] + r.u[0] * al + r.n[0] * out, r.a[1] + r.u[1] * al + r.n[1] * out];
      const z0 = lz(r.level) + (r.y || 0);
      const face = (al0, al1, out, za, zb, kind, fill, op) => { const A2 = P(al0, out), B2 = P(al1, out); F.push({ P: [[A2[0], A2[1], za], [B2[0], B2[1], za], [B2[0], B2[1], zb], [A2[0], A2[1], zb]], n: [r.n[0], r.n[1], 0], kind: 'arch', st: 'view', L: 'FASADAI', f: fill, op, li: r.level || 0, base: false, arch: r.type }); };
      const side = (al, o0, o1, za, zb, fill, sg) => { const A2 = P(al, o0), B2 = P(al, o1); F.push({ P: [[A2[0], A2[1], za], [B2[0], B2[1], za], [B2[0], B2[1], zb], [A2[0], A2[1], zb]], n: [r.u[0] * sg, r.u[1] * sg, 0], kind: 'arch', st: 'view', L: 'FASADAI', f: fill, li: r.level || 0, base: false, arch: r.type }); };
      const W = r.w, light = vp.rc || '#f1f0ea';
      if (r.type === 'colonnade' || r.type === 'arcade') { // portikas: kolonos per visą aukštį, sija, frontonas (jei yra)
        const n = Math.max(2, r.cols || vp.n || Math.max(2, Math.round(W / 150) + 1)), cw = Math.min(40, W / (n * 2.2)), top = z0 + h, beam = 35;
        face(0, W, d, top - beam, top, null, '#e7e3d8');
        for (let i = 0; i < n; i++) { const c = (W - cw) * (n === 1 ? 0.5 : i / (n - 1)); face(c, c + cw, d - cw / 2, z0, top - beam, null, light); }
        if (vp.pediment || vp.fronton || r.pediment) { const A2 = P(0, d), B2 = P(W, d), M2 = P(W / 2, d); F.push({ P: [[A2[0], A2[1], top], [B2[0], B2[1], top], [M2[0], M2[1], top + Math.min(160, W * 0.18)]], n: [r.n[0], r.n[1], 0], kind: 'arch', st: 'view', L: 'FASADAI', f: '#ece7dc', li: r.level || 0, base: false, arch: r.type }); }
      } else if (r.type === 'balcony' || r.type === 'juliet') { // plokštė + turėklas
        const slab = 18, rail = 105, dd = r.type === 'juliet' ? 20 : d, glass = vp.rail === 'glass';
        face(0, W, dd, z0 - slab, z0, null, '#9a9a96');
        face(0, W, dd, z0, z0 + rail, null, glass ? '#bcd7ea' : vp.rail === 'solid' ? '#d9d6cf' : '#5b6670', glass ? 0.45 : vp.rail === 'solid' ? 1 : 0.35);
        if (dd > 30) { side(0, 0, dd, z0, z0 + rail, glass ? '#bcd7ea' : '#5b6670', -1); side(W, 0, dd, z0, z0 + rail, glass ? '#bcd7ea' : '#5b6670', 1); }
      } else if (r.type === 'porch' || r.type === 'carport' || r.type === 'pergola') { // stogelis (+ stulpai, jei ne kronšteinai)
        const top = z0 + h, th = r.type === 'pergola' ? 20 : 16;
        face(0, W, d, top - th, top, null, r.type === 'pergola' ? '#8a6a4f' : '#3a3d41');
        if (vp.sup !== 'brackets') [8, W - 22].forEach((c) => face(c, c + 14, d - 10, lz(r.level), top - th, null, r.type === 'porch' ? light : '#6f5a46'));
        else [10, W - 40].forEach((c) => face(c, c + 30, 4, top - th - 45, top - th, null, '#3a3d41'));
      } else if (r.type === 'bay' || r.type === 'conservatory') { // erkeris / žiemos sodas – iškyšos sienos ir stogelis
        const glass = r.type === 'conservatory';
        face(0, W, d, z0, z0 + h, null, glass ? '#bcd3e3' : '#efe9df', glass ? 0.6 : 1);
        side(0, 0, d, z0, z0 + h, glass ? '#bcd3e3' : '#e4ddd0', -1); side(W, 0, d, z0, z0 + h, glass ? '#bcd3e3' : '#e4ddd0', 1);
        face(-10, W + 10, d + 10, z0 + h, z0 + h + 18, null, '#3a3d41');
      }
    });
  }
  function hookFaces() { const DR = N.Drawings; if (!DR) return false; DR.faceHooks = DR.faceHooks || []; if (!DR.faceHooks.includes(archFaces)) DR.faceHooks.push(archFaces); return true; }
  E.archFaces = archFaces;

  /* ---------- įėjimas Išorės skydelyje ---------- */
  function entry() {
    const pb = $('#pb'), a = A();
    if (!pb || !a || !a.p || !X() || document.body.dataset.drawer) return;
    const want = document.body.dataset.zone === 'out';
    const cur = pb.querySelector(':scope > .ek-aent');
    if (!want) { if (cur) cur.remove(); return; }
    if (cur) return;
    const el = document.createElement('div');
    el.className = 'ek-kent ek-aent';
    el.innerHTML = `<button type="button" class="ek-kbtn" data-aopen="1"><span class="ek-kic">${PV.bay()}</span><span><b>${esc(t('Architektūra'))}</b><small>${esc(t('Erkeris, balkonas, prieangis, pergolė, stoginė, žiemos sodas, stoglangis – su kaina'))}</small></span></button>`;
    el.addEventListener('click', (e) => { if (e.target.closest('[data-aopen]')) E.open(); });
    pb.prepend(el);
  }
  function init() {
    hookFaces();
    const pb = $('#pb');
    if (!pb) return;
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; entry(); }); }).observe(pb, { childList: true });
    new MutationObserver(entry).observe(document.body, { attributes: true, attributeFilter: ['data-zone', 'data-drawer'] });
    entry();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
