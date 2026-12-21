/* VARIANTAI: prijungimas prie programos skydelių BE app.js keitimų. Šoniniame skydelyje (#pb) pasirodžius lango, durų, laiptų, stogo, fasado,
   patalpos apdailos (grindys / sienos / lubos) ar virtuvės blokui, šalia įterpiamas mygtukas „Visi … variantai (N)“ – jis atidaro
   N.VariantaiUI.dialog; pasirinkus variantą N.VariantaiTaikymas įrašo laukus į modelį ir kviečia N.App.commit() (3D ir kaina atsinaujina).
   P gali vietoj šio stebėtojo kviesti N.VariantaiUI.dialog(...) tiesiai iš savo skydelių – žr. docs/komanda/variantai.md.
   Reikia: variantai-katalogas.js, variantai-vaizdai.js, variantai-ui.js, variantai-taikymas.js + katgfx/*. Duomenys kraunasi tingiai (js/variantai-data/<kat>.js). */
(function () {
  const N = (window.N = window.N || {});
  const I = (N.VariantaiIntegracija = N.VariantaiIntegracija || {});
  const BASE = (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^/]*$/, '') : 'js/');
  /* Visi kiti VARIANTAI ir N.KatGfx failai kraunami tingiai, nuosekliai – į index.html reikia tik šio failo. */
  const LIBS = ['katgfx/core.js', 'katgfx/draw.js', 'katgfx/g3d-baldai.js', 'katgfx/g3d-dangos.js', 'katgfx/g3d-laiptai.js', 'katgfx/g3d-langai.js', 'katgfx/lights-art.js', 'katgfx/tiles.js', 'katgfx/paint-templates.js', 'variantai-vaizdai.js', 'variantai-katalogas.js', 'variantai-ui.js', 'variantai-taikymas.js'];
  let libP = null;
  I.libs = () => libP || (libP = LIBS.reduce((p, f) => p.then(() => (document.querySelector('script[data-vk-lib="' + f + '"]') ? null : new Promise((res) => {
    const sc = document.createElement('script'); sc.src = BASE + f; sc.dataset.vkLib = f; sc.onload = res; sc.onerror = () => { sc.remove(); res(); }; document.head.appendChild(sc);
  }))), Promise.resolve()).then(() => !!(N.Variantai && N.VariantaiUI && N.VariantaiTaikymas)));
  /* [selektorius skydelyje, [[kategorija, užrašas, slot?], …], kur įterpti: 'div' – po artimiausio bloko, arba CSS selektorius (artimiausias protėvis)] */
  const RULES = [
    ['[data-wframe]', [['langai', 'Visi langų variantai']], 'div'],
    ['[data-dtype]', [['durys', 'Visi durų variantai']], 'div'],
    ['[data-roof]', [['stogai', 'Visi stogų variantai (forma + danga)']], 'div'],
    ['[data-facade]', [['fasadai', 'Visi fasado variantai']], 'div'],
    ['[data-ap-slot]', [['grindys', 'Visi grindų variantai', 'floor'], ['sienos', 'Visi sienų variantai', 'wall'], ['lubos', 'Visi lubų variantai', 'ceil']], '.tabs'],
    ['[data-kmgo]', [['virtuves', 'Visi virtuvių variantai']], 'div'],
  ];
  const isStairs = () => { const a = N.App, s = a && a.sel; if (!a || !a.p || !s || s.kind !== 'item') return false; const it = a.p.items.find((q) => q.id === s.id); return !!(it && (N.ITEMS[it.cat] || {}).stairs); };
  I.mygtukai = [];

  function sk(kat) { const V = N.Variantai; return V && V.all(kat).length ? V.filter(kat, { unikalus: true, taikomas: true }).length : null; }
  function mygtukas(kat, txt, slot) {
    const w = document.createElement('span'); w.className = 'vk-inj1'; w.dataset.vk = kat + (slot || '');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.vkOpen = kat; if (slot) b.dataset.vkSlot = slot;
    const upd = () => { const n = sk(kat); b.textContent = txt + (n ? ' (' + n + ')' : '') + '…'; };
    upd();
    if (!(N.Variantai && N.Variantai.all(kat).length)) I.libs().then((ok) => ok && N.Variantai.ikelk([kat])).then(upd).catch(() => {});
    w.appendChild(b); return w;
  }
  function scan() {
    const pb = document.getElementById('pb'); if (!pb) return;
    RULES.forEach(([sel, btns, host]) => {
      const el = pb.querySelector(sel); if (!el) return;
      const need = btns.filter(([kat, , slot]) => !pb.querySelector('[data-vk="' + kat + (slot || '') + '"]'));
      if (!need.length) return;
      const blk = el.closest(host === 'div' ? 'div:not(.chips):not(.cols):not(.sw):not(.rt):not(.seg):not(.kmsw):not(.row)' : host) || el.parentElement;
      const wrap = document.createElement('div'); wrap.className = 'vk-inj'; wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
      need.forEach(([kat, txt, slot]) => wrap.appendChild(mygtukas(kat, txt, slot)));
      (blk.parentElement || pb).insertBefore(wrap, blk.nextSibling);
    });
    if (isStairs() && !pb.querySelector('[data-vk="laiptai"]')) { const w = document.createElement('div'); w.className = 'vk-inj'; w.style.margin = '8px 0'; w.appendChild(mygtukas('laiptai', 'Visi laiptų variantai')); pb.insertBefore(w, pb.firstChild); }
  }
  I.scan = scan;
  I.atidaryk = (kat, slot) => {
    const ctx = { app: N.App, slot: slot || null };
    const go = () => N.VariantaiUI.dialog({ kategorija: kat, ctx });
    return I.libs().then((ok) => { if (!ok) throw new Error('libs'); return N.Variantai.ikelk([kat]); }).then(go).catch(() => { if (N.App && N.App.toast) N.App.toast('Nepavyko įkelti variantų katalogo.'); });
  };
  I.start = () => {
    const pb = document.getElementById('pb'); if (!pb) return false;
    let t = 0;
    new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; scan(); }); }).observe(pb, { childList: true });
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-vk-open]'); if (!b) return; e.preventDefault(); e.stopPropagation(); I.atidaryk(b.dataset.vkOpen, b.dataset.vkSlot); }, true);
    /* kategorijų duomenis užkrauname iš anksto tyliai (kad mygtukuose rodytųsi skaičius) – tik kai skydelis pirmą kartą pasirodo */
    scan();
    if (window.requestIdleCallback) window.requestIdleCallback(() => I.libs(), { timeout: 4000 }); else setTimeout(() => I.libs(), 2500);
    return true;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => I.start()); else I.start();
})();
