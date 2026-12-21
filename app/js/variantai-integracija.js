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
    ['[data-facade]', [['fasadai', 'Visi fasado variantai'], ['turekliai', 'Visi išorinių turėklų variantai', null, { objektai: ['turekliai'] }]], 'div'],
    ['[data-fence]', [['aplinka', 'Visi tvorų variantai', null, { objektai: ['tvora'], tipas: 'Tvora' }]], 'div'],
    ['[data-ap-slot]', [['grindys', 'Visi grindų variantai', 'floor'], ['sienos', 'Visi sienų variantai', 'wall'], ['lubos', 'Visi lubų variantai', 'ceil']], '.tabs'],
    ['[data-kmgo]', [['virtuves', 'Visi virtuvių variantai']], 'div'],
  ];
  const LIGHTS = ['ceiling-light', 'pendant', 'spotlight', 'wall-light', 'track-light', 'chandelier', 'lamp-floor'];
  const BATH = ['toilet', 'toilet-floor', 'bidet', 'sink', 'sink2', 'shower', 'shower-walkin', 'bathtub', 'bath-free', 'bath-corner'];
  /* pažymėto daikto skydelis: kokių kategorijų variantai tinka [kat, užrašas, slot, extra] */
  const itemTargets = () => {
    const a = N.App, s = a && a.sel; if (!a || !a.p || !s || s.kind !== 'item') return [];
    const it = a.p.items.find((q) => q.id === s.id), d = it && N.ITEMS[it.cat]; if (!d) return [];
    if (d.stairs) return [['laiptai', 'Visi laiptų variantai', null, { objektai: ['laiptai'] }], ['turekliai', 'Visi išorinių turėklų variantai', null, { objektai: ['turekliai'] }]];
    if (LIGHTS.includes(it.cat)) return [['sviestuvai', 'Visi šviestuvų variantai', null, { objektai: ['daiktas'] }]];
    if (BATH.includes(it.cat)) return [['vonios', 'Visi vonios įrangos variantai', null, { objektai: ['daiktas'] }]];
    if (['Svetainė', 'Valgomasis', 'Miegamasis', 'Prieškambaris', 'Kabinetas', 'Vaikų kambarys'].includes(d.grp) && !/^KAT-/.test(it.cat)) return [['baldai', 'Visi „' + d.grp.toLowerCase() + '“ baldų variantai', null, { objektai: ['daiktas'], cats: Object.keys(N.ITEMS).filter((k) => N.ITEMS[k].grp === d.grp) }]];
    if (d.grp === 'Virtuvė' && (/^(fridge|fridge-side|wine-cooler)$/.test(it.cat) || /^KAT-VIR-0(39|4\d|5\d)$/.test(it.cat))) return [['virtuves-priedai', 'Visi virtuvės technikos variantai', null, { objektai: ['daiktas'] }]];
    if (d.grp === 'Dekoras' || it.cat === 'rug') return [['dekoras', 'Visi dekoro variantai', null, { objektai: ['daiktas'], cats: ['rug', 'rug-runner', 'curtain', 'mirror-floor', 'plant-small', 'art', 'art-wide', 'art-set', 'shelf-deco'] }]];
    return [];
  };
  I.mygtukai = [];

  function sk(kat, extra) { const V = N.Variantai; return V && V.all(kat).length ? V.filter(kat, Object.assign({ unikalus: true, taikomas: true }, extra || {})).length : null; }
  function mygtukas(kat, txt, slot, extra) {
    const w = document.createElement('span'); w.className = 'vk-inj1'; w.dataset.vk = kat + (slot || '');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.vkOpen = kat; if (slot) b.dataset.vkSlot = slot; if (extra) b.dataset.vkExtra = JSON.stringify(extra);
    const upd = () => { const n = sk(kat, extra); b.textContent = txt + (n ? ' (' + n + ')' : '') + '…'; };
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
      need.forEach(([kat, txt, slot, extra]) => wrap.appendChild(mygtukas(kat, txt, slot, extra)));
      (blk.parentElement || pb).insertBefore(wrap, blk.nextSibling);
    });
    const rs = N.App && N.App.sel && N.App.sel.kind === 'room' && N.App.p ? N.App.p.rooms.find((q) => q.id === N.App.sel.id) : null;
    const extra = rs && /^(bath|wc)$/.test(rs.type || '') ? [['vonios', 'Visi vonios komplektai', 'komplektas', { objektai: ['vonia'] }]] : [];
    const it = itemTargets().concat(extra).filter(([kat, , slot]) => !pb.querySelector('[data-vk="' + kat + (slot || '') + '"]'));
    if (it.length) { const w = document.createElement('div'); w.className = 'vk-inj'; w.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'; it.forEach(([kat, txt, slot, extra]) => w.appendChild(mygtukas(kat, txt, slot, extra))); pb.insertBefore(w, pb.firstChild); }
  }
  I.scan = scan;
  I.atidaryk = (kat, slot, extra) => {
    const ctx = { app: N.App, slot: slot || null };
    const go = () => N.VariantaiUI.dialog(Object.assign({ kategorija: kat, ctx }, extra || {}));
    return I.libs().then((ok) => { if (!ok) throw new Error('libs'); return N.Variantai.ikelk([kat]); }).then(go).catch(() => { if (N.App && N.App.toast) N.App.toast('Nepavyko įkelti variantų katalogo.'); });
  };
  I.start = () => {
    const pb = document.getElementById('pb'); if (!pb) return false;
    let t = 0;
    new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; scan(); }); }).observe(pb, { childList: true });
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-vk-open]'); if (!b) return; e.preventDefault(); e.stopPropagation(); I.atidaryk(b.dataset.vkOpen, b.dataset.vkSlot, b.dataset.vkExtra ? JSON.parse(b.dataset.vkExtra) : null); }, true);
    /* kategorijų duomenis užkrauname iš anksto tyliai (kad mygtukuose rodytųsi skaičius) – tik kai skydelis pirmą kartą pasirodo */
    scan();
    if (window.requestIdleCallback) window.requestIdleCallback(() => I.libs(), { timeout: 4000 }); else setTimeout(() => I.libs(), 2500);
    return true;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => I.start()); else I.start();
})();
