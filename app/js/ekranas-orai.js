/* EKRANAS – orai, paros laikas, „Gyvas namas“ ir „Statybos eiga 3D“ sąsajoje (sritis EKRANAS – tik sąsaja; logika kitų sričių).
   – Orai ir saulėlydis – GRAFIKA LAUKAS: N.GL.weather.set({ sky, snow }), .sunset(), .get(), .OPTIONS (parts3d/i2-gl-h-orai.js).
   – Gyvas namas (gyventojai, augintinis, automobilis; numatyta išjungta) – ĖJIMAS: N.Ejimas.lifeOn(bool) (matomi vaikščiojant).
   – Statybos eiga 3D – STATYBININKAS: N.Statyb.eiga.open(app) (tik statybininko versijoje).
   Sąsaja: 3D vaizde mygtukas „Orai“ (rodo dabartinius orus) virš paros laiko slankiklio (telefone – po 3D juosta) su langu:
   Giedra / Apsiniaukę / Lietus, Sniegas, Saulėlydis / Diena, Gyvas namas; prie slankiklio – „Saulėlydis“;
   meniu „Projektas“ – „Statybos eiga 3D“ (builder-only, telefone irgi). API: N.EkOrai.open(), .close(), .sync(). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = () => (N.GL && N.GL.weather) || null;
  const LIFE = () => (N.Ejimas && N.Ejimas.lifeOn) || null;
  const ICON = { giedra: '☀', debesuota: '☁', lietus: '🌧' };
  const phone = () => (N.Screens && N.Screens.phone ? N.Screens.phone() : innerWidth <= 700);
  const O = (N.EkOrai = {});
  let btn = null, pop = null;

  const cur = () => { const w = W(); const g = w && w.get ? w.get() : { sky: 'giedra', snow: false }; return { sky: g.sky || 'giedra', snow: !!g.snow }; };
  const skyName = (k) => { const w = W(), o = w && w.OPTIONS && (w.OPTIONS.sky || []).find((x) => x[0] === k); return t(o ? o[1] : k); };
  function label() {
    const c = cur();
    return `<span aria-hidden="true">${c.snow ? '❄' : ICON[c.sky] || '☀'}</span><span>${esc(c.snow ? t('Sniegas') : skyName(c.sky))}</span>`;
  }
  function popHTML() {
    const w = W(), c = cur(), sky = (w && w.OPTIONS && w.OPTIONS.sky) || [['giedra', 'Giedra'], ['debesuota', 'Apsiniaukę'], ['lietus', 'Lietus']];
    const L = LIFE(), life = L ? !!L() : false;
    return `<h3>${esc(t('Orai'))}</h3><div class="ek-wxrow" role="group" aria-label="${esc(t('Orai'))}">${sky.map(([k, n]) => `<button type="button" class="chip${c.sky === k && !c.snow ? ' on' : ''}" data-wx="${k}" aria-pressed="${c.sky === k && !c.snow}">${ICON[k] || ''} ${esc(t(n))}</button>`).join('')}<button type="button" class="chip${c.snow ? ' on' : ''}" data-wxsnow="1" aria-pressed="${c.snow}">❄ ${esc(t('Sniegas'))}</button></div>` +
      `<h3>${esc(t('Paros laikas'))}</h3><div class="ek-wxrow"><button type="button" class="chip" data-wxsun="1">🌅 ${esc(t('Saulėlydis'))}</button><button type="button" class="chip" data-wxday="14">☀ ${esc(t('Diena (14:00)'))}</button><button type="button" class="chip" data-wxday="21.5">🌙 ${esc(t('Vakaras (21:30)'))}</button></div>` +
      (L ? `<h3>${esc(t('Gyvas namas'))}</h3><label class="ek-wxsw"><input type="checkbox" data-wxlife="1"${life ? ' checked' : ''}><span><b>${esc(t('Gyventojai, augintinis ir automobilis'))}</b><small class="mu">${esc(t('Matomi vaikščiojant („Trečiu“ ar „Pirmu asmeniu“); žemoje grafikos kokybėje – išjungta.'))}</small></span></label>${life ? `<button type="button" class="btn sm" data-wxwalk="1">${esc(t('Eiti pasižiūrėti'))}</button>` : ''}` : '');
  }
  function place() {
    if (!btn) return;
    const v3 = $('#v3'), clk = $('#v3clock'), bar = $('#v3 .v3bar');
    if (!v3) return;
    const V = v3.getBoundingClientRect();
    if (phone()) { const B = bar && bar.getBoundingClientRect(); Object.assign(btn.style, { left: '8px', right: 'auto', bottom: 'auto', top: Math.round((B && B.height ? B.bottom - V.top : 48) + 6) + 'px' }); }
    else { const C = clk && !clk.hidden && clk.offsetParent ? clk.getBoundingClientRect() : null; Object.assign(btn.style, { left: 'auto', top: 'auto', right: '10px', bottom: Math.round(C && C.height ? V.bottom - C.top + 6 : 10) + 'px' }); }
    if (pop && !pop.hidden) {
      const Bb = btn.getBoundingClientRect();
      if (phone()) Object.assign(pop.style, { left: '8px', right: 'auto', top: Math.round(Bb.bottom - V.top + 6) + 'px', bottom: 'auto' });
      else Object.assign(pop.style, { left: 'auto', right: '10px', top: 'auto', bottom: Math.round(V.bottom - Bb.top + 6) + 'px' });
    }
  }
  O.sync = function () {
    const v3 = $('#v3');
    if (!v3 || !W()) return;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'ekWx'; btn.className = 'ek-wx';
      btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
      btn.title = t('Orai, saulėlydis ir „Gyvas namas“');
      btn.addEventListener('click', (e) => { e.stopPropagation(); if (pop && !pop.hidden) O.close(); else O.open(); });
      ['pointerdown', 'wheel'].forEach((ev) => btn.addEventListener(ev, (e) => e.stopPropagation()));
      v3.appendChild(btn);
    }
    btn.innerHTML = label();
    const a = N.App, show = !!(a && a.p) && !document.body.classList.contains('p-norooms');
    btn.hidden = !show;
    // „Saulėlydis“ prie paros laiko slankiklio
    const clk = $('#v3clock');
    if (clk && !clk.querySelector('.ek-sunset')) {
      const s = document.createElement('button');
      s.type = 'button'; s.className = 'ek-sunset'; s.textContent = '🌅'; s.title = t('Saulėlydis'); s.setAttribute('aria-label', t('Saulėlydis'));
      s.addEventListener('click', (e) => { e.stopPropagation(); const w = W(); if (w && w.sunset) w.sunset(); O.sync(); });
      clk.appendChild(s);
    }
    place();
  };
  O.open = function () {
    if (!btn || !W()) return;
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ekWxPop'; pop.className = 'card ek-wxpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t('Orai ir paros laikas'));
      ['pointerdown', 'wheel', 'keydown'].forEach((ev) => pop.addEventListener(ev, (e) => e.stopPropagation()));
      pop.addEventListener('click', (e) => {
        e.stopPropagation();
        const w = W(), b = e.target.closest('button');
        if (!b || !w) return;
        if (b.dataset.wx) w.set({ sky: b.dataset.wx, snow: false });
        else if (b.dataset.wxsnow) { const c = cur(); w.set({ snow: !c.snow }); }
        else if (b.dataset.wxsun) w.sunset();
        else if (b.dataset.wxday) { const v = N.App && N.App.v3; if (v && v.setUserHour) v.setUserHour(+b.dataset.wxday); }
        else if (b.dataset.wxwalk) { O.close(); if (N.App && N.App.setCamType) N.App.setCamType('third'); return; }
        render();
      });
      pop.addEventListener('change', (e) => { const c = e.target.closest('[data-wxlife]'); if (c && LIFE()) { LIFE()(c.checked); if (N.App && N.App.toast) N.App.toast(c.checked ? t('Gyvas namas įjungtas – šeima, augintinis ir automobilis matomi vaikščiojant.') : t('Gyvas namas išjungtas.')); render(); } });
      $('#v3').appendChild(pop);
    }
    render();
    pop.hidden = false; btn.setAttribute('aria-expanded', 'true');
    place();
  };
  function render() { if (pop) pop.innerHTML = popHTML(); if (btn) btn.innerHTML = label(); }
  O.close = function () { if (pop) pop.hidden = true; if (btn) btn.setAttribute('aria-expanded', 'false'); };

  /* ---------- meniu „Projektas“: Statybos eiga 3D (statybininkams) ---------- */
  function menuEiga() {
    const m = $('#menu');
    if (!m || m.querySelector('[data-ekm="eiga"]') || !(N.Statyb && N.Statyb.eiga && N.Statyb.eiga.open)) return;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.ekm = 'eiga'; b.className = 'builder-only';
    b.textContent = t('Statybos eiga 3D'); b.title = t('3D namas statomas etapais pagal grafiką: sluoksniai, brigada, medžiagos ir kaina iki dienos');
    b.addEventListener('click', (e) => { e.stopPropagation(); m.hidden = true; const mb = $('#mbtn'); if (mb) mb.setAttribute('aria-expanded', 'false'); if (N.App && N.App.p) N.Statyb.eiga.open(N.App); });
    const after = m.querySelector('[data-m="statyb"]') || m.querySelector('[data-m="pro"]');
    if (after && after.nextSibling) m.insertBefore(b, after.nextSibling); else m.appendChild(b);
  }

  function init() { // „Orai“ slepiamas pradžios ekrane, be kambarių ir statybos eigos metu (jos laiko juosta užima 3D apačią)
    let n = 0;
    const iv = setInterval(() => { O.sync(); menuEiga(); if ((btn && $('#v3clock .ek-sunset') && $('#menu [data-ekm="eiga"]')) || ++n > 60) clearInterval(iv); }, 500);
    setInterval(() => { if (btn) { const a = N.App, eiga = !!(N.Statyb && N.Statyb.eiga && N.Statyb.eiga.state && N.Statyb.eiga.state().open), show = !!(a && a.p) && !eiga && !document.body.classList.contains('p-norooms') && !(document.querySelector('#start') && !document.querySelector('#start').hidden); btn.hidden = !show; if (!show) O.close(); place(); } }, 800);
    document.addEventListener('click', (e) => { if (pop && !pop.hidden && !e.target.closest('#ekWxPop,#ekWx')) O.close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop && !pop.hidden) O.close(); });
    window.addEventListener('resize', place);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
