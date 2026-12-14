/* Namo konfigūratorius — „Išorė ir aplinka“ skydelio skirtukai (T20): Sklypas, Reljefas, Stogas, Fasadas, Inžinerija.
   Įkeliama po visų A.panelExt praplėtimų (siteui, siteplan, reglamentas, sunhours, roofui): skydelio blokai suskirstomi pagal
   pirmą antraštę, rodomas tik pasirinkto skirtuko turinys. Neatpažinti blokai rodomi visada. Skirtukas – app.extTab;
   kai vedlys (mission.js) pereina į sklypo, stogo ar apdailos žingsnį, skirtukas perjungiamas vieną kartą. */
(function () {
  const N = window.N, A = N && N.App;
  if (!A || typeof document === 'undefined') return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const TABS = [
    ['site', 'Sklypas', /^(Sklypas|Sklypo|Tvora|Saulė|Saulės)/],
    ['relief', 'Reljefas', /^(Reljefas|Reljefo|Gatvė|Pamatai ir įšalas|Aukščio)/],
    ['roof', 'Stogas', /^(Stogas|Stogo|Atskiri stogai|Danga)/],
    ['fac', 'Fasadas', /^(Fasadas|Konstrukcija|Cokolis|Langų rėmų)/],
    ['eng', 'Inžinerija', /^(Inžinerija|Šiltinimas|Šildymas|Pamatų palyginimas|Energ|Vėdinim)/],
  ];
  const MS_TAB = { site: 'site', roof: 'roof', finish: 'fac' };
  const css = document.createElement('style');
  css.textContent = `.extnav{position:sticky;top:-1px;z-index:5;display:flex;flex-wrap:nowrap;gap:3px;padding:6px 0 8px;margin:0 0 4px;background:var(--panel,light-dark(#fff,#1d1f22));border-bottom:1px solid var(--line,#e3e5e8)}
  .extnav button{flex:1 1 auto;min-width:0;padding:6px 3px;overflow:hidden;text-overflow:ellipsis;border:1px solid var(--line,#d5d8dd);border-radius:999px;background:none;color:inherit;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
  .extnav button.on{background:var(--acc,#2340ff);border-color:var(--acc,#2340ff);color:#fff}
  .extnav button i{font-style:normal;opacity:.7;margin-left:3px;font-size:11px}`;
  document.head.appendChild(css);

  const headOf = (el) => { const h = el.querySelector('h2'); return h ? h.textContent.trim() : ''; };
  const tabOf = (txt) => { for (const [k, , re] of TABS) if (re.test(txt)) return k; return null; };
  function missionTab(app) {
    try {
      const st = JSON.parse(localStorage.getItem((N.Mission && N.Mission.KEY) || 'nk-mission') || 'null');
      if (!st || !st.on || !N.Mission) return null;
      const s = N.Mission.STEPS[st.i];
      return s ? s.id : null;
    } catch (e) { return null; }
  }
  /** Suskirsto HTML į skirtukus; grąžina pakeistą HTML arba pradinį, jei atpažinta mažiau nei 3 skirtukai. */
  function tabify(app, h) {
    const t = document.createElement('template');
    t.innerHTML = h;
    const kids = [...t.content.children];
    const by = {};
    kids.forEach((el) => { const k = tabOf(headOf(el)); if (k) { el.dataset.extg = k; by[k] = (by[k] || 0) + 1; } });
    if (Object.keys(by).length < 3) return h;
    const ms = missionTab(app);
    if (ms && ms !== app._extMs) { app._extMs = ms; if (MS_TAB[ms]) app.extTab = MS_TAB[ms]; }
    let cur = app.extTab && by[app.extTab] ? app.extTab : by.site ? 'site' : TABS.find(([k]) => by[k])[0];
    kids.forEach((el) => { if (el.dataset.extg && el.dataset.extg !== cur) el.hidden = true; });
    const nav = `<div class="extnav" role="tablist">${TABS.filter(([k]) => by[k]).map(([k, n]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-extab="${k}">${n}</button>`).join('')}</div>`;
    const box = document.createElement('div');
    box.appendChild(t.content);
    return nav + box.innerHTML;
  }
  wrap(A, 'panelExt', function (orig) {
    const h = orig.call(this);
    try { return tabify(this, h); } catch (e) { console.error('extnav', e); return h; }
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    if (!b || !b.dataset.extab) return orig.call(this, e);
    this.extTab = b.dataset.extab;
    this.renderPanel();
    const pb = document.querySelector('#pb');
    if (pb) pb.scrollTop = 0;
  });
  // vedlio žingsnis pasikeitė, kol atidarytas „Išorė“ – perpiešti, kad paryškinamas valdiklis būtų matomas
  setInterval(() => {
    const app = N.App;
    if (!app || app.step !== 'ext') return;
    const ms = missionTab(app);
    if (ms && ms !== app._extMs && MS_TAB[ms] && MS_TAB[ms] !== app.extTab) app.renderPanel();
  }, 400);
  N.ExtNav = { TABS, tabify };
})();
