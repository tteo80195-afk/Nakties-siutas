/* P (Aruodas 10, dvibutis): vidinė bendra (priešgaisrinė) siena tarp butų.
   Pažymėjus vidinę sieną – skydelyje „Bendra siena tarp butų“: 25 cm mūrinė siena (wallProps: ASM-INT-SIL175, šerdis 220 mm,
   laikanti), be angų (esamos durys / langai joje pašalinami su paaiškinimu); visuose aukštuose ta pačia linija. Nuimant – grąžinama pertvara. */
(function () {
  'use strict';
  const N = (window.N = window.N || {}), t = (s, v) => (N.t ? N.t(s, v) : s);
  const PROPS = () => ({ asm: 'ASM-INT-SIL175', set: { core: 220 }, bearing: true, partyInt: true });
  const keysOf = (w) => (w && (w.keys || (w.key ? [w.key] : []))) || [];
  const isOn = (p, w) => keysOf(w).some((k) => p.wallProps && p.wallProps[k] && p.wallProps[k].partyInt);
  /** Ta pati linija visuose aukštuose: vidinės sienos, kurių abu galai ant w linijos (±12 cm). */
  const sameLine = (p, w) => {
    const out = [];
    (p.levels || []).forEach((L) => N.levelGeom(p, L.idx).walls.forEach((q) => {
      if (q.ext || q.kind === 'fence') return;
      const on = (pt) => N.G.proj(w.a, w.b, pt).d <= 12;
      if (on(q.a) && on(q.b)) out.push({ li: L.idx, w: q });
    }));
    return out;
  };
  function set(app, w, on) {
    const p = app.p, Wl = sameLine(p, w);
    let removed = 0;
    Wl.forEach(({ li, w: q }) => {
      keysOf(q).forEach((k) => { try {
        const cur = p.wallProps && p.wallProps[k];
        if (on) { if (!(cur && cur.partyInt)) N.Core.walls.setProps(p, k, Object.assign(PROPS(), cur ? { prev: JSON.parse(JSON.stringify(cur)) } : {})); }
        else if (cur && cur.partyInt) N.Core.walls.setProps(p, k, cur.prev || null); // grąžinamos ankstesnės savybės (pvz. laikanti mūrinė)
      } catch (e) { /* rankinė siena be rakto */ } });
      if (on) {
        const ids = new Set(N.levelGeom(p, li).openings.filter((at) => at.wall === q || (at.wall && keysOf(at.wall).some((k) => keysOf(q).includes(k)))).map((at) => at.o.id));
        const n0 = p.openings.length; p.openings = p.openings.filter((o) => !ids.has(o.id)); removed += n0 - p.openings.length;
      }
    });
    app.commit();
    if (app.toast) app.toast(on ? (removed ? t('Bendra siena tarp butų (25 cm, be angų) – pašalinta angų: {n}.', { n: removed }) : t('Bendra siena tarp butų – 25 cm mūrinė, be angų.')) : t('Siena vėl paprasta pertvara.'));
  }
  N.PartyInt = { isOn, set, sameLine };
  const reg = () => {
    if (!N.ItemPanel || !N.ItemPanel.register || N.__partyInt) return !!N.__partyInt;
    N.__partyInt = true;
    N.ItemPanel.register('p-bendra-siena', { kinds: ['wall'], order: 21, title: t('Bendra siena tarp butų'),
      render(sel, p) {
        const w = sel && sel.wall; if (!w || w.ext || w.kind === 'fence') return '';
        return `<div><h3>${t('Dvibutis / sublokuotas')}</h3><label class="f" style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" data-pbs="1"${isOn(p, w) ? ' checked' : ''}> ${t('Bendra (priešgaisrinė) siena tarp butų – 25 cm, be angų')}</label></div>`;
      },
      onInput(e, sel) { if (!e.target || !e.target.dataset || !e.target.dataset.pbs) return false; const app = N.App; if (!sel || !sel.wall || app.locked) return true; set(app, sel.wall, e.target.checked); return true; },
    });
    return true;
  };
  if (!reg()) { const iv = setInterval(() => { if (reg()) clearInterval(iv); }, 300); setTimeout(() => clearInterval(iv), 20000); }
})();
