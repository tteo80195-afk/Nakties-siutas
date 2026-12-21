/* P: VARIANTAI katalogas programoje (savininko prašymas). Pažymėto lango, durų, laiptų, kambario grindų / sienų / lubų,
   virtuvės, vonios, stogo ar fasado skydelyje – mygtukai „Rinktis iš katalogo“; atsidaro VARIANTAI skydelis
   (N.VariantaiUI.mount, app/js/variantai-ui.js) su filtrais ir 3D peržiūra. Pasirinkus – keičiamas modelis (3D) ir kainyno kodas:
     langai  → o.frame (N.WIN_FRAMES pagal profilį → LAN-xx), o.style (varčių skaičius), o.color;
     durys   → o.type (N.DOOR_TYPES su tuo pačiu kainyno kodu, ta pati vidaus / lauko grupė), o.color;
     grindys / sienos / lubos / stogas / fasadas → medžiagos id (data/materials → N.MAT legacyId), kaina pagal medžiagą;
     laiptai, virtuvės, vonios, turėklai → spalva ir it.variant / r.variant (kaina pagal katalogo kainyno kodus – K).
   Visada įrašoma x.variant = { id, name, lvl, eur, unit, codes } – sąmatai ir pasirinkimų sąrašui.
   Katalogo skriptai ir duomenys (app/data/katalogas/, sinchronizuojama `node tools/katalogas-sync.js`) įkeliami tik paspaudus. */
(function () {
  const N = (window.N = window.N || {}), A = N.App;
  if (!A) return;
  const t = (s, o) => (N.t ? N.t(s, o) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = 'data/katalogas/';
  const SCRIPTS = ['vendor/three.min.js', 'js/katgfx/core.js', 'js/katgfx/draw.js', 'js/katgfx/g3d-baldai.js', 'js/katgfx/g3d-dangos.js', 'js/katgfx/g3d-laiptai.js', 'js/katgfx/g3d-langai.js',
    'js/katgfx/lights-art.js', 'js/katgfx/paint-templates.js', 'js/katgfx/tiles.js', 'js/variantai-vaizdai.js', 'js/variantai-katalogas.js', 'js/variantai-ui.js', 'js/variantai-taikymas.js'];
  let loading = null;
  /** Katalogo skriptai – vienas po kito (eilė svarbi), jau įkelti praleidžiami. */
  function load() {
    if (loading) return loading;
    const have = new Set([...document.scripts].map((s) => (s.getAttribute('src') || '').replace(/^\.\//, '')));
    loading = SCRIPTS.reduce((pr, src) => pr.then(() => {
      if (have.has(src) || (src === 'vendor/three.min.js' && window.THREE)) return null;
      return new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src)); document.head.appendChild(s); });
    }), Promise.resolve()).then(() => { if (!N.Variantai || !N.VariantaiUI) throw new Error('katalogas'); return N.Variantai.count().viso ? null : N.Variantai.load(BASE); });
    loading.catch(() => { loading = null; });
    return loading;
  }

  /* ---------- kas pažymėta → kokios katalogo kategorijos ---------- */
  const isKitchenCat = (c) => /^(km|kit-)/.test(c || '');
  const BATH = /^(bath|wc)$/;
  function targetsOf(sel, p) {
    if (!sel || !p) return [];
    if (sel.kind === 'opening') {
      const o = p.openings.find((q) => q.id === sel.id);
      if (!o || /secret/.test(o.type || '')) return [];
      return [{ kat: o.kind === 'window' ? 'langai' : 'durys', label: o.kind === 'window' ? t('Langas') : t('Durys'), obj: o, how: o.kind }];
    }
    if (sel.kind === 'item') {
      const it = p.items.find((q) => q.id === sel.id), d = it && N.ITEMS[it.cat];
      if (!d) return [];
      if (d.stairs) return [{ kat: 'laiptai', label: t('Laiptai'), obj: it, how: 'color' }, { kat: 'turekliai', label: t('Turėklai'), obj: it, how: 'rail' }];
      if (isKitchenCat(it.cat) || d.grp === 'Virtuvė') return [{ kat: 'virtuves', label: t('Virtuvė'), obj: it, how: 'kitchen' }];
      // VARIANTAI: šviestuvai, dekoras, įranga, lauko daiktai, baldai – kiekvienas daiktas turi savo katalogo skydelį
      if (d.lamp || d.sym === 'light' || /light|lamp|pendant|sconce|šviest/i.test(it.cat)) return [{ kat: 'sviestuvai', label: t('Šviestuvas'), obj: it, how: 'item' }];
      if (d.grp === 'Elektra') return [];
      if (d.grp === 'Dekoras') return [{ kat: 'dekoras', label: t('Dekoras'), obj: it, how: 'item' }];
      if (d.outdoor || d.grp === 'Aplinka') return [{ kat: 'aplinka', label: t('Aplinka'), obj: it, how: 'item' }];
      if (d.fable || /^(Techninė|Sportas|Pirtis|Pramogos|SPA|Šildymas)/.test(d.grp || '')) return [{ kat: 'iranga', label: t('Įranga'), obj: it, how: 'item' }];
      if (BATH.test(it.cat) || d.grp === 'Vonia') return [{ kat: 'vonios', label: t('Vonia'), obj: it, how: 'item' }];
      return [{ kat: 'baldai', label: t('Baldai'), obj: it, how: 'item' }];
    }
    if (sel.kind === 'room') {
      const r = p.rooms.find((q) => q.id === sel.id);
      if (!r || !r.pts || N.isOutdoor(r)) return [];
      const out = [{ kat: 'grindys', label: t('Grindys'), obj: r, how: 'floor' }, { kat: 'sienos', label: t('Sienos'), obj: r, how: 'wall' }, { kat: 'lubos', label: t('Lubos'), obj: r, how: 'ceil' }];
      if (r.type === 'kitchen' || r.kitchen) out.push({ kat: 'virtuves', label: t('Virtuvė'), obj: r, how: 'kitchen' });
      if (BATH.test(r.type || '')) out.push({ kat: 'vonios', label: t('Vonia'), obj: r, how: 'bath' });
      return out;
    }
    if (sel.kind === 'roof' || sel.kind === 'roofpart') return p.roof ? [{ kat: 'stogai', label: t('Stogo danga'), obj: p.roof, how: 'roof' }] : [];
    if (sel.kind === 'wall' || sel.kind === 'facade') { const w = sel.wall; if (sel.kind === 'wall' && w && !w.ext) return []; return p.exterior ? [{ kat: 'fasadai', label: t('Fasadas'), obj: p.exterior, how: 'facade' }] : []; }
    if (sel.kind === 'house' || sel.kind === 'exterior') return [].concat(p.roof ? [{ kat: 'stogai', label: t('Stogo danga'), obj: p.roof, how: 'roof' }] : [], p.exterior ? [{ kat: 'fasadai', label: t('Fasadas'), obj: p.exterior, how: 'facade' }] : []);
    return [];
  }

  /* ---------- pasirinkimo taikymas ---------- */
  const legacyOf = (id) => { const M = N.Core && N.Core.materials; let r = null; try { r = M && M.get ? M.get(id) : null; } catch (e) { r = null; } return (r && r.legacyId && N.MAT && N.MAT[r.legacyId] ? r.legacyId : N.MAT && N.MAT[id] ? id : null); };
  const variantOf = (rec) => ({ id: rec.id, name: rec.pavadinimas, lvl: rec.kainosLygis || null, eur: rec.kaina && rec.kaina.eur != null ? rec.kaina.eur : null, unit: (rec.kaina && rec.kaina.vienetas) || null,
    codes: ((rec.kaina && rec.kaina.sudetis) || []).map((x) => ({ code: x.kodas, k: x.koef == null ? 1 : x.koef })) });
  const FRAME = { pvc: 'pvc', pvclam: 'pvcl', pvcl: 'pvcl', 'pvc-lam': 'pvcl', wood: 'wood', mediena: 'wood', medinis: 'wood', woodal: 'woodal', 'wood-alu': 'woodal', alu: 'alu', aliuminis: 'alu' };
  /** Įrašas → projekto pakeitimai. Grąžina trumpą aprašą (pranešimui). */
  function apply(p, tg, rec) {
    const viz = rec.vizualas || {}, vp = viz.parametrai || {}, pp = (rec.variantai && rec.variantai.parametrai) || {}, col = viz.spalva || vp.color || null;
    const V = variantOf(rec), code = V.codes[0] && V.codes[0].code;
    const mat = viz.medziaga || pp.medziaga ? legacyOf(viz.medziaga || pp.medziaga) : null;
    const o = tg.obj;
    // VARIANTAI: įrašas su taikymu (rec.taikymas = { objektas, laukai }) – tiksliai tie modelio laukai
    const TK = rec.taikymas, LK = (TK && TK.laukai) || {};
    /* VARIANTAI (variantai-taikymas.js): virtuvė (planuotojo perkūrimas), vonios įranga, laiptai, turėklai, tvora, daiktai – keičia 3D ir kainą, ne tik spalvą */
    const VT = N.VariantaiTaikymas, VC = { app: A, sel: A.sel, nocommit: true };
    if (TK && VT && /^(virtuve|vonia|daiktas|laiptai|turekliai|tvora)$/.test(TK.objektas) && VT.tinka(rec, VC).ok && VT.taikyk(rec, VC).ok) { if (o && !o.pts) o.variant = V; else if (o) o.variant = V; return V; }
    if (TK && TK.objektas === 'langas' && tg.how === 'window') { if (N.WIN_FRAMES[LK.frame]) o.frame = LK.frame; if (N.WIN_STYLES[LK.style]) o.style = LK.style; if (LK.color) o.color = LK.color; o.variant = V; return V; }
    if (TK && VT && TK.objektas === 'durys' && tg.how === 'door' && VT.tinka(rec, VC).ok && VT.taikyk(rec, VC).ok) { o.variant = V; return V; }
    if (TK && TK.objektas === 'durys' && tg.how === 'door') { const d = N.DOOR_TYPES[LK.type]; if (d && !!d.ext === !!(N.DOOR_TYPES[o.type] || {}).ext) o.type = LK.type; if (LK.color) o.color = LK.color; o.variant = V; return V; }
    if (TK && TK.objektas === 'stogas' && tg.how === 'roof' && p.roof) { if (N.ROOF_TYPES[LK.type]) p.roof.type = LK.type; if (N.MAT[LK.cover]) p.roof.cover = LK.cover; p.roof.variant = V; return V; }
    if (TK && TK.objektas === 'medziaga' && LK.mat && N.MAT[LK.mat] && /^(floor|wall|ceil|roof|facade)$/.test(tg.how)) {
      if (tg.how === 'floor') o.floor = LK.mat; else if (tg.how === 'wall') o.wall = LK.mat; else if (tg.how === 'ceil') o.ceil = LK.mat; else if (tg.how === 'roof' && p.roof) p.roof.cover = LK.mat; else if (tg.how === 'facade' && p.exterior) p.exterior.facade = LK.mat;
    } else if (TK && TK.objektas === 'virtuve' && tg.how === 'kitchen' && o.pts) { o.kitchen = Object.assign({}, o.kitchen || {}, LK.front ? { front: LK.front } : {}, LK.top ? { top: LK.top } : {}); }
    else switch (tg.how) {
      case 'window': {
        const fr = FRAME[pp.profilis] || FRAME[vp.frame] || Object.keys(N.WIN_FRAMES || {}).find((k) => N.WIN_FRAMES[k].price === code) || o.frame;
        if (fr && N.WIN_FRAMES[fr]) o.frame = fr;
        const sh = +vp.sashes || 0, st = vp.transom ? 'transom' : sh >= 3 ? 'triple' : sh === 2 ? 'double' : sh === 1 ? (vp.opening === 'fiksuotas' ? 'fixed' : 'single') : null;
        if (st && N.WIN_STYLES[st] && !(N.WIN_STYLES[o.style] || {}).floor) o.style = st;
        if (col) o.color = col;
        break;
      }
      case 'door': {
        const ext = !!(N.DOOR_TYPES[o.type] || {}).ext;
        const ty = Object.keys(N.DOOR_TYPES || {}).find((k) => N.DOOR_TYPES[k].price === code && !!N.DOOR_TYPES[k].ext === ext && !N.DOOR_TYPES[k].secret);
        if (ty) o.type = ty;
        if (col) o.color = col;
        break;
      }
      case 'floor': if (mat) o.floor = mat; break;
      case 'wall': if (mat) o.wall = mat; break;
      case 'ceil': if (mat) o.ceil = mat; break;
      case 'roof': if (mat && p.roof) p.roof.cover = mat; break;
      case 'facade': if (mat && p.exterior) p.exterior.facade = mat; break;
      case 'rail': if (col) o.railColor = col; break;
      case 'kitchen': {
        const its = o.pts ? p.items.filter((it) => it.level === o.level && (isKitchenCat(it.cat) || (N.ITEMS[it.cat] || {}).grp === 'Virtuvė') && N.G.inPoly([it.x, it.y], o.pts)) : [o];
        its.forEach((it) => { if (col) it.color = col; it.variant = V; });
        break;
      }
      default: if (col) o.color = col;
    }
    const key = tg.how === 'rail' ? 'railVariant' : tg.how === 'floor' || tg.how === 'wall' || tg.how === 'ceil' ? tg.how + 'Variant' : 'variant';
    if (o && tg.how !== 'roof' && tg.how !== 'facade') o[key] = V;
    else if (tg.how === 'roof' && p.roof) p.roof.variant = V;
    else if (tg.how === 'facade' && p.exterior) p.exterior.facadeVariant = V;
    return V;
  }

  /* ---------- langas ---------- */
  let dlg = null, ui = null;
  function close() { if (ui && ui.destroy) try { ui.destroy(); } catch (e) { /* */ } ui = null; if (dlg) { dlg.hidden = true; dlg.style.display = 'none'; } } // eilutinis display:flex nugalėdavo hidden – sluoksnis likdavo
  function open(tg) {
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'vkdlg';
      dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
      dlg.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(17,19,23,.45);display:flex;align-items:flex-start;justify-content:center;padding:3vh 2vw;overflow:auto';
      dlg.innerHTML = '<div class="vkbox" style="background:var(--bg,#fff);border-radius:16px;max-width:1180px;width:100%;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.25)"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px"><h2 class="vkh" style="margin:0;font-size:18px"></h2><button type="button" class="btn vkx" aria-label="' + esc(t('Uždaryti')) + '">✕</button></div><div class="vkhost"><p class="mu">' + esc(t('Įkeliamas katalogas…')) + '</p></div></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('.vkx').onclick = close;
      dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg && !dlg.hidden) close(); });
    }
    dlg.hidden = false; dlg.style.display = 'flex';
    dlg.querySelector('.vkh').textContent = t('Katalogas') + ' – ' + tg.label;
    const host = dlg.querySelector('.vkhost');
    host.innerHTML = '<p class="mu">' + esc(t('Įkeliamas katalogas…')) + '</p>';
    load().then(() => {
      ui = N.VariantaiUI.mount(host, {
        kategorija: tg.kat, kategorijos: [tg.kat], base: BASE,
        onPick: (rec) => {
          const sel = A.sel;
          const cur = targetsOf(sel, A.p).find((x) => x.kat === tg.kat && x.how === tg.how) || tg;
          const tot = () => { try { const D = N.Core.derive(A.p); return (D.price && D.price.total) || (D.cost && D.cost.total) || null; } catch (e) { return null; } }, before = tot();
          const V = apply(A.p, cur, rec);
          A.commit();
          close();
          const after = tot();
          const d = before != null && after != null ? after - before : null;
          A.toast(t('Pasirinkta: {n}', { n: V.name }) + (d != null && Math.abs(d) >= 1 ? ' (' + (d > 0 ? '+' : '−') + N.fmtMoney(Math.abs(d)) + ')' : '') + '.');
        },
      });
    }).catch((e) => { console.warn('katalogas', e); host.innerHTML = '<p class="mu">' + esc(t('Katalogo įkelti nepavyko. Patikrinkite ryšį ir pabandykite dar kartą.')) + '</p>'; });
  }

  /* ---------- skydelio dalis ---------- */
  let counts = null;
  const cnt = (k) => (counts && counts[k] != null ? ' (' + counts[k] + ')' : '');
  fetch(BASE + 'indeksas.json').then((r) => r.json()).then((ix) => { counts = {}; (ix.failai || []).forEach((f) => { counts[f.kategorija] = (counts[f.kategorija] || 0) + (f.rodoma != null ? f.rodoma : f.irasai || 0); }); }).catch(() => { counts = null; });
  if (N.ItemPanel) {
    N.ItemPanel.register('p-variantai', {
      kinds: ['opening', 'item', 'room', 'roof', 'roofpart', 'wall', 'facade', 'house', 'exterior'], order: 12, title: t('Katalogas'),
      render(s, p) {
        const tg = targetsOf(s, p);
        if (!tg.length) return '';
        const cur = tg.map((x) => { const v = x.how === 'floor' || x.how === 'wall' || x.how === 'ceil' ? x.obj && x.obj[x.how + 'Variant'] : x.how === 'rail' ? x.obj && x.obj.railVariant : x.how === 'roof' ? p.roof && p.roof.variant : x.how === 'facade' ? p.exterior && p.exterior.facadeVariant : x.obj && x.obj.variant; return v ? `<p class="mu" style="margin:2px 0">${esc(x.label)}: <b style="font-weight:500">${esc(v.name)}</b></p>` : ''; }).join('');
        return `<div class="vkpan"><h2>${esc(t('Rinktis iš katalogo'))}</h2>${cur}<div class="row" style="flex-wrap:wrap;gap:6px">${tg.map((x, i) => `<button class="btn sm" data-vk="${i}">${esc(x.label)}${esc(cnt(x.kat))}</button>`).join('')}</div></div>`;
      },
      onClick(e, s, p) {
        const b = e.target.closest && e.target.closest('[data-vk]');
        if (!b) return false;
        const tg = targetsOf(s, p)[+b.dataset.vk];
        if (tg) open(tg);
        return true;
      },
    });
  }
  N.VariantaiP = { targetsOf, apply, open, close, load };
})();
