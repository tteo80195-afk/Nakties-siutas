/* [INTERJERAS] Daikto skydelio dalis „Pakeisti kitu“ – prijungta per P skydelio API (N.ItemPanel.register, žr. docs/komanda/p.md).
   Baldams, šviestuvams ir dekoracijoms: ta pati prekė kita spalva / dydis, o žemiau – to paties tipo kitos prekės su paieška ir filtrais
   (kaina, medžiaga, gamintojas, rikiavimas). Vartotojui – tik pavadinimas, matmenys, spalva, kaina. */
(function () {
  'use strict';
  const N = window.N;
  if (!N) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => (N.IK && N.IK.norm ? N.IK.norm(s) : String(s || '').toLowerCase());
  const ID = 'interjeras-keitimas';
  const PAGE = 10;
  /* Naršymo būsena – laikoma, kol pažymėtas tas pats daiktas */
  let ST = { id: null, q: '', mat: '', brand: '', price: '', sort: '', n: PAGE };
  const reset = (id) => { ST = { id, q: '', mat: '', brand: '', price: '', sort: '', n: PAGE }; };
  const money = (v) => N.fmtT ? N.fmtT(v) : v.toFixed(2) + ' €';
  const delta = (v) => (Math.abs(v) < 0.5 ? '±0 €' : (v > 0 ? '+' : '−') + money(Math.abs(v)).replace(/^[-−]/, ''));
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const trim = (x) => String(x || '').trim();

  const itemOf = (sel, p) => (sel && sel.kind === 'item' && p ? (p.items || []).find((o) => o.id === sel.id) : null);
  const eligible = (o) => {
    const c = N.ITEMS[o.cat];
    return !!(c && N.IK && N.IK.swapCandidates && !c.stairs && !c.hidden && (c.ik || c.kat || c.sizes || c.colors));
  };
  const pool = (o) => N.IK.swapCandidates(o, { limit: 100000 });
  const dimTxt = (x) => `${Math.round(x.w)}×${Math.round(x.d)}${x.h ? '×' + Math.round(x.h) : ''} cm`;

  const lampLine = (o) => {
    const L = N.IK && N.IK.lampOf ? N.IK.lampOf(o) : null;
    if (!L) return '';
    const parts = [L.lm ? L.lm + ' lm' : '', L.K ? (L.K <= 3200 ? 'šilta ' : L.K >= 4500 ? 'šalta ' : 'neutrali ') + L.K + ' K' : '', L.W ? L.W + ' W' : ''].filter(Boolean);
    return parts.length ? `<p class="mu">Šviesa: ${esc(parts.join(' · '))}</p>` : '';
  };

  const options = (list, cur, any) => `<option value="">${esc(any)}</option>` + list.map((v) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');

  function view(o) {
    const all = pool(o);
    const same = all.filter((x) => x.same);
    const others = all.filter((x) => !x.same);
    const curPrice = N.catalogQuote ? N.catalogQuote(o.cat, { color: o.color, size: o.size, w: o.w, d: o.d, h: o.h }) : 0;
    /* filtrų reikšmės – iš visų tipo kandidatų */
    const mats = [...new Set(others.map((x) => trim(x.mat).split(/\s*,\s*/)[0]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'lt'));
    const brands = [...new Set(others.map((x) => trim(x.brand)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'lt'));
    const toks = norm(ST.q).split(/\s+/).filter(Boolean);
    let R = others.filter((x) => {
      if (ST.mat && !new RegExp('(^|,\\s*)' + ST.mat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s*,|$)', 'i').test(trim(x.mat))) return false;
      if (ST.brand && x.brand !== ST.brand) return false;
      if (ST.price === 'lower' && !(x.price < curPrice - 0.5)) return false;
      if (ST.price === 'near' && !(Math.abs(x.price - curPrice) <= Math.max(10, curPrice * 0.2))) return false;
      if (ST.price === 'higher' && !(x.price > curPrice + 0.5)) return false;
      if (toks.length) { const hay = norm(x.name + ' ' + x.mat + ' ' + x.brand + ' ' + x.colorName + ' ' + x.kw); if (!toks.every((t) => hay.includes(t))) return false; }
      return true;
    });
    if (ST.sort === 'cheap') R = R.slice().sort((a, b) => a.price - b.price);
    else if (ST.sort === 'dear') R = R.slice().sort((a, b) => b.price - a.price);
    return { same, R, mats, brands, curPrice, total: others.length };
  }

  function render(sel, p) {
    const o = itemOf(sel, p);
    if (!o) return '';
    if (ST.id !== sel.id) reset(sel.id);
    if (!eligible(o)) return '';
    const c = N.ITEMS[o.cat];
    const V = view(o);
    if (!V.same.length && !V.total) return '';
    let h = lampLine(o);
    const colours = V.same.filter((x) => x.color && !x.size);
    const sizes = V.same.filter((x) => x.size);
    if (colours.length) {
      h += `<h3>Kita spalva</h3><div class="cols">${colours.slice(0, 24).map((x) => `<button class="col${(o.color || '') === x.color ? ' on' : ''}" style="background:${esc(x.color)}" data-iswap="${esc(x.key)}" title="${esc((x.colorName ? x.colorName + ' · ' : '') + money(x.price) + (x.delta ? ' (' + delta(x.delta) + ')' : ''))}" aria-label="${esc(x.colorName || 'Spalva')}"></button>`).join('')}</div>`;
    }
    if (sizes.length) {
      h += `<h3>Kitas dydis</h3><div class="chips">${sizes.slice(0, 12).map((x) => `<button class="chip" data-iswap="${esc(x.key)}" title="${esc(dimTxt(x))}">${esc(dimTxt(x))} · ${esc(delta(x.delta))}</button>`).join('')}</div>`;
    }
    if (V.total) {
      h += `<h3>Kitos prekės (${V.R.length}${V.R.length !== V.total ? ' iš ' + V.total : ''})</h3>`;
      h += `<div class="cu-flt"><input type="search" data-ik="q" placeholder="Ieškoti pagal pavadinimą, medžiagą…" value="${esc(ST.q)}" aria-label="Ieškoti">`
        + `<select data-ik="price" aria-label="Kaina">${[['', 'Bet kokia kaina'], ['lower', 'Pigiau nei dabar'], ['near', 'Panaši kaina (±20 %)'], ['higher', 'Brangiau nei dabar']].map(([v, t]) => `<option value="${v}" ${ST.price === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`
        + (V.mats.length > 1 ? `<select data-ik="mat" aria-label="Medžiaga">${options(V.mats, ST.mat, 'Bet kokia medžiaga')}</select>` : '')
        + (V.brands.length > 1 ? `<select data-ik="brand" aria-label="Gamintojas">${options(V.brands, ST.brand, 'Visi gamintojai')}</select>` : '')
        + `<select data-ik="sort" aria-label="Rikiavimas">${[['', 'Artimiausias dydis'], ['cheap', 'Pigiausi pirmi'], ['dear', 'Brangiausi pirmi']].map(([v, t]) => `<option value="${v}" ${ST.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
      if (!V.R.length) h += '<p class="mu">Pagal šiuos filtrus nieko nerasta – pakeiskite paiešką.</p>';
      else {
        h += `<div class="chips ik-others">${V.R.slice(0, ST.n).map((x) => `<button class="chip" data-iswap="${esc(x.key)}" title="${esc(x.name + ' · ' + dimTxt(x) + ' · ' + money(x.price))}">${esc(cut(x.name, 34))} · ${esc(delta(x.delta))}</button>`).join('')}</div>`;
        if (V.R.length > ST.n) h += `<div class="row"><button class="btn" data-ikmore="1">Rodyti daugiau (${V.R.length - ST.n})</button></div>`;
      }
    }
    return h;
  }

  function doSwap(key, sel, p) {
    const A = N.App;
    if (A.locked) { if (A.lockedToast) A.lockedToast(); return true; }
    const o = itemOf(sel, p);
    if (!o) return true;
    const cand = pool(o).find((x) => x.key === key);
    if (cand) { N.IK.swap(o, cand); A.commit(); if (A.toast) A.toast('Pakeista: ' + cand.name + '. Atšaukti – Ctrl+Z.'); }
    return true;
  }

  function register() {
    if (!N.ItemPanel || !N.ItemPanel.register) return;
    N.ItemPanel.register(ID, {
      kinds: ['item'], order: 40, title: 'Pakeisti kitu',
      render,
      onClick(e, sel, p) {
        const b = e.target.closest('[data-iswap]');
        if (b) return doSwap(b.getAttribute('data-iswap'), sel, p);
        if (e.target.closest('[data-ikmore]')) { ST.n += PAGE; N.ItemPanel.refresh(); return true; }
        return false;
      },
      onInput(e) {
        const el = e.target, k = el && el.getAttribute && el.getAttribute('data-ik');
        if (!k || !(k in ST)) return false;
        ST[k] = el.value; ST.n = PAGE;
        N.ItemPanel.refresh();
        return true;
      },
      quote(sel, p, patch) {
        const o = itemOf(sel, p);
        const cand = o && patch && patch.key ? pool(o).find((x) => x.key === patch.key) : null;
        return cand ? { delta: cand.delta } : null;
      },
    });
  }
  /* ui-item.js įkeliamas po šio failo – registruojame, kai puslapis įkeltas */
  if (N.ItemPanel) register();
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', register);
  else register();
  N.IKPanel = { reset, view };
})();
